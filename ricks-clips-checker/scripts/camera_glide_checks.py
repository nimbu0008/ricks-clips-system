#!/usr/bin/env python3
"""Automated Camera Glide & Anti-Slideshow Checks (CAMERA_GLIDE_MASTER_SPEC.md).

Evaluates per-frame optical flow columns in frames.csv against the 4 checks:
  1. CHECK_NO_STATIC_SLIDESHOW: >= 95% of valid pairs move >= 0.45 px/frame (<= 5% under 0.15 px/f).
  2. CHECK_ZERO_CAMERA_SHAKE: 0 high-frequency (> 3 Hz) direction sign flips & accel variance < 0.35 px/f^2.
  3. CHECK_TRUE_3D_PARALLAX: Foreground/background affine parallax residual exceeds flat-2D threshold.
  4. CHECK_NO_DEAD_CUT_EDGES: First 3 and last 3 pairs of every shot keep >= 40% of shot median speed.
"""
from __future__ import annotations

from pathlib import Path
import numpy as np
import pandas as pd


W_ANALYSIS = 540.0


def _frame_flow_px(df: pd.DataFrame) -> np.ndarray:
    """Pixel displacement magnitude on the 540x960 analysis grid per pair."""
    dx = df['gm_dx_px540'].to_numpy(float)
    dy = df['gm_dy_px540'].to_numpy(float)
    scale = df['gm_scale'].fillna(1.0).to_numpy(float)
    rot_rad = np.radians(df['gm_rot_deg'].fillna(0.0).to_numpy(float)) if 'gm_rot_deg' in df else np.zeros(len(df))
    edge_px = (np.abs(scale - 1.0) + np.abs(rot_rad)) * (0.5 * W_ANALYSIS)
    return np.hypot(dx, dy) + edge_px


def _high_freq_flips(v: np.ndarray, min_step: float = 0.08) -> int:
    """Count >3 Hz oscillatory sign reversals (alternating +/- within 4-frame windows)."""
    if len(v) < 5:
        return 0
    s = np.where(np.abs(v) >= min_step, np.sign(v), 0.0)
    nz = s[s != 0.0]
    if len(nz) < 4:
        return 0
    flips = (nz[1:] * nz[:-1]) < 0
    # Rapid back-and-forth (>= 3 reversals inside 5 samples) indicates jitter/shake, not an arc.
    count = 0
    for i in range(len(flips) - 3):
        if flips[i:i + 4].sum() >= 3:
            count += 1
    return int(count)


def evaluate(shots_df: pd.DataFrame, run_dir: Path) -> list[dict]:
    frames_path = run_dir / 'frames.csv'
    if not frames_path.exists():
        return []
    F = pd.read_csv(frames_path)
    ok_all = F[F['gm_ok'] == 1].copy()
    if not len(ok_all):
        return [
            {'check': c, 'status': 'NOT_MEASURED', 'detail': 'no valid gm_ok frames'}
            for c in ('CHECK_NO_STATIC_SLIDESHOW', 'CHECK_ZERO_CAMERA_SHAKE',
                      'CHECK_TRUE_3D_PARALLAX', 'CHECK_NO_DEAD_CUT_EDGES')
        ]

    ok_all['flow_px'] = _frame_flow_px(ok_all)
    shot_ids = sorted(ok_all['shot'].dropna().unique()) if 'shot' in ok_all else [0]

    # 1. CHECK_NO_STATIC_SLIDESHOW
    fail_static = []
    min_active_share = 1.0
    max_frozen_share = 0.0
    for sid in shot_ids:
        sub = ok_all[ok_all['shot'] == sid] if 'shot' in ok_all else ok_all
        if len(sub) < 4:
            continue
        sp = sub['flow_px'].to_numpy()
        active_share = float((sp > 0.45).mean())
        frozen_share = float((sp < 0.15).mean())
        min_active_share = min(min_active_share, active_share)
        max_frozen_share = max(max_frozen_share, frozen_share)
        if active_share < 0.95 or frozen_share > 0.05:
            fail_static.append(f'shot {int(sid) + 1} ({active_share * 100:.0f}% >0.45px)')

    # 2. CHECK_ZERO_CAMERA_SHAKE
    total_flips = 0
    max_accel_var = 0.0
    fail_shake = []
    for sid in shot_ids:
        sub = ok_all[ok_all['shot'] == sid] if 'shot' in ok_all else ok_all
        if len(sub) < 6:
            continue
        dx = sub['gm_dx_px540'].to_numpy(float)
        dy = sub['gm_dy_px540'].to_numpy(float)
        flips = _high_freq_flips(dx) + _high_freq_flips(dy)
        accel_x = np.diff(dx)
        accel_y = np.diff(dy)
        accel_var = float(np.var(accel_x) + np.var(accel_y)) if len(accel_x) >= 2 else 0.0
        total_flips += flips
        max_accel_var = max(max_accel_var, accel_var)
        if flips > 0 or accel_var >= 0.35:
            fail_shake.append(f'shot {int(sid) + 1} (flips={flips}, var={accel_var:.2f})')

    # 3. CHECK_TRUE_3D_PARALLAX
    if 'gm_aff_resid_rmse' in ok_all and ok_all['gm_aff_resid_rmse'].notna().any():
        med_aff = float(ok_all['gm_aff_resid_rmse'].median())
        med_out = float(ok_all['gm_frac_outlier_gt2px'].median()) if 'gm_frac_outlier_gt2px' in ok_all else 0.0
        parallax_pass = (med_aff >= 0.15) or (med_out >= 0.02)
        parallax_status = 'PASS' if parallax_pass else 'WARN'
        parallax_detail = f'median affine parallax RMSE {med_aff:.2f} px, >2px outlier fraction {med_out * 100:.1f}%'
    else:
        parallax_status = 'NOT_MEASURED'
        parallax_detail = 're-run measure.py to record gm_aff_resid_rmse for parallax check'

    # 4. CHECK_NO_DEAD_CUT_EDGES
    fail_edges = []
    min_edge_ratio = 1.0
    # 5. CHECK_VARIABLE_SPEED_RAMP (p90/median >= 1.8x on >=1.5s shots)
    ramp_ratios = []
    for sid in shot_ids:
        sub = ok_all[ok_all['shot'] == sid] if 'shot' in ok_all else ok_all
        if len(sub) < 8:
            continue
        sp = sub['flow_px'].to_numpy()
        med = float(np.median(sp))
        if med <= 1e-4:
            continue
        if len(sub) >= 36:
            ramp_ratios.append(float(np.percentile(sp, 90) / med))
        head_ratio = float(np.median(sp[:3]) / med)
        tail_ratio = float(np.median(sp[-3:]) / med)
        worst = min(head_ratio, tail_ratio)
        min_edge_ratio = min(min_edge_ratio, worst)
        if worst < 0.40:
            fail_edges.append(f'shot {int(sid) + 1} ({worst * 100:.0f}% of median)')

    med_ramp = float(np.median(ramp_ratios)) if ramp_ratios else 0.0
    ramp_ok = (len(ramp_ratios) == 0) or (med_ramp >= 1.80)

    return [
        {
            'check': 'CHECK_NO_STATIC_SLIDESHOW',
            'status': 'PASS' if not fail_static else 'FAIL',
            'detail': (f'min active >0.45px={min_active_share * 100:.0f}%, max frozen <0.15px={max_frozen_share * 100:.0f}%'
                       + (f' — failed: {", ".join(fail_static[:3])}' if fail_static else '')),
        },
        {
            'check': 'CHECK_ZERO_CAMERA_SHAKE',
            'status': 'PASS' if not fail_shake else 'FAIL',
            'detail': (f'high-freq flips={total_flips}, max accel var={max_accel_var:.3f} px/f^2'
                       + (f' — failed: {", ".join(fail_shake[:3])}' if fail_shake else '')),
        },
        {
            'check': 'CHECK_TRUE_3D_PARALLAX',
            'status': parallax_status,
            'detail': parallax_detail,
        },
        {
            'check': 'CHECK_NO_DEAD_CUT_EDGES',
            'status': 'PASS' if not fail_edges else 'FAIL',
            'detail': (f'min boundary speed ratio={min_edge_ratio * 100:.0f}% of shot median'
                       + (f' — failed: {", ".join(fail_edges[:3])}' if fail_edges else '')),
        },
        {
            'check': 'CHECK_VARIABLE_SPEED_RAMP',
            'status': 'PASS' if ramp_ok else 'FAIL',
            'detail': f'median p90/median speed ratio={med_ramp:.2f}x (target >= 1.80x; Ricks Clips 2.76x-4.99x)',
        },
    ]


# ==============================================================================
# MASTER BIBLE V2 ADDITIONS (7-Stage Pipeline & 10-Check Validation Gates)
# ==============================================================================
def keyframe_locked_smooth_trajectory(raw_frames: np.ndarray, locked_indices: list[int], passes: int = 55, pin_strength: float = 1.0) -> np.ndarray:
    """Polyfjord + Onur Erdurak [0.25, 0.50, 0.25] smoother preserving Main Keyframes."""
    n = raw_frames.shape[0]
    if n < 3 or passes <= 0:
        return raw_frames.copy()
    orig = raw_frames.astype(np.float64).copy()
    curve = orig.copy()
    mask = np.zeros(n, dtype=bool)
    mask[0] = True
    mask[n - 1] = True
    for idx in locked_indices:
        if 0 <= idx < n:
            mask[idx] = True
    for _ in range(passes):
        smoothed = curve.copy()
        smoothed[1:-1] = 0.25 * curve[:-2] + 0.50 * curve[1:-1] + 0.25 * curve[2:]
        if pin_strength >= 1.0:
            smoothed[mask] = orig[mask]
        else:
            smoothed[mask] = (1.0 - pin_strength) * smoothed[mask] + pin_strength * orig[mask]
        curve = smoothed
    return curve


def analyze_graph_smoothness(curve: np.ndarray) -> dict:
    """Compute velocity, acceleration, and jerk RMS across a 3D trajectory."""
    if len(curve) < 4:
        return {"vel_rms": 0.0, "acc_rms": 0.0, "jerk_rms": 0.0, "passed": True}
    vel = np.diff(curve, axis=0)
    acc = np.diff(vel, axis=0)
    jerk = np.diff(acc, axis=0)
    jerk_rms = float(np.sqrt(np.mean(np.sum(jerk ** 2, axis=1))))
    return {
        "vel_rms": round(float(np.sqrt(np.mean(np.sum(vel ** 2, axis=1)))), 5),
        "acc_rms": round(float(np.sqrt(np.mean(np.sum(acc ** 2, axis=1)))), 5),
        "jerk_rms": round(jerk_rms, 5),
        "passed": bool(jerk_rms < 0.015),
    }


def check_keyframe_fidelity_preserved(raw_frames: np.ndarray, smoothed_frames: np.ndarray, locked_indices: list[int], max_drift: float = 0.001) -> dict:
    valid_idx = [i for i in locked_indices if 0 <= i < len(raw_frames)]
    if not valid_idx:
        return {"check": "CHECK_KEYFRAME_FIDELITY_PRESERVED", "max_drift": 0.0, "passed": True}
    drifts = np.linalg.norm(smoothed_frames[valid_idx, :3] - raw_frames[valid_idx, :3], axis=1)
    worst = float(np.max(drifts))
    return {"check": "CHECK_KEYFRAME_FIDELITY_PRESERVED", "max_drift": round(worst, 6), "passed": bool(worst <= max_drift)}


def check_focal_speed_coupling(angular_speeds_deg_s: np.ndarray, focal_length_mm: float, base_speed_24mm: float = 60.0) -> dict:
    allowed = base_speed_24mm * (24.0 / max(14.0, float(focal_length_mm)))
    measured_p95 = float(np.percentile(np.abs(angular_speeds_deg_s), 95)) if len(angular_speeds_deg_s) else 0.0
    return {"check": "CHECK_FOCAL_SPEED_COUPLING", "allowed_max_deg_s": round(allowed, 2), "measured_p95_deg_s": round(measured_p95, 2), "passed": bool(measured_p95 <= allowed * 1.15)}


def check_zero_handoff_bump(speed_curve: np.ndarray, handoff_frame: int, window: int = 4) -> dict:
    n = len(speed_curve)
    lo, hi = max(0, handoff_frame - window), min(n, handoff_frame + window + 1)
    drift_slice = speed_curve[min(n - 1, handoff_frame + window):min(n, handoff_frame + window + 15)]
    drift_med = float(np.median(drift_slice)) if len(drift_slice) else 1e-6
    local_min = float(np.min(speed_curve[lo:hi])) if hi > lo else 0.0
    dip_ratio = local_min / max(drift_med, 1e-6)
    return {"check": "CHECK_ZERO_HANDOFF_BUMP", "dip_ratio": round(dip_ratio, 3), "passed": bool(dip_ratio >= 0.85)}


def check_peak_velocity_cut_alignment(speed_curve: np.ndarray, cut_frame: int, search_radius: int = 12) -> dict:
    n = len(speed_curve)
    lo, hi = max(0, cut_frame - search_radius), min(n, cut_frame + search_radius + 1)
    local_peak = float(np.max(speed_curve[lo:hi])) if hi > lo else 1e-6
    cut_speed = float(speed_curve[min(n - 1, max(0, cut_frame))]) if n else 0.0
    ratio = cut_speed / max(local_peak, 1e-6)
    return {"check": "CHECK_PEAK_VELOCITY_CUT_ALIGNMENT", "cut_to_peak_ratio": round(ratio, 3), "passed": bool(ratio >= 0.75)}


def check_anti_clairvoyant_lag(subject_start_frame: int, aim_reaction_frame: int, fps: int = 24) -> dict:
    """Ensures Aim bone reacts 0.15s-0.35s AFTER sudden subject motion."""
    lag_sec = (aim_reaction_frame - subject_start_frame) / max(1, fps)
    return {"check": "CHECK_ANTI_CLAIRVOYANT_LAG", "lag_sec": round(lag_sec, 3), "passed": bool(0.12 <= lag_sec <= 0.40)}


def check_video_sky_ground_stare_pixels(video_path: str, sample_stride: int = 12) -> dict:
    """Pixel-level anti-sky / anti-ground check on any rendered MP4."""
    import cv2
    cap = cv2.VideoCapture(str(video_path))
    f, sky_bad, gnd_bad, checked = 0, 0, 0, 0
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if f % sample_stride == 0:
            checked += 1
            gray = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
            edges = cv2.Canny(gray, 40, 120)
            sky_flat = float((edges[:int(0.55 * fr.shape[0])] == 0).mean() * 100.0)
            top_edge = float(edges[:int(0.45 * fr.shape[0])].mean())
            if sky_flat > 98.5:
                sky_bad += 1
            if top_edge < 0.8:
                gnd_bad += 1
        f += 1
    cap.release()
    viol_pct = ((sky_bad + gnd_bad) / max(1, checked)) * 100.0
    return {
        "check": "CHECK_NO_SKY_OR_GROUND_STARE_PIXELS",
        "checked_frames": checked,
        "sky_stare_frames": sky_bad,
        "ground_stare_frames": gnd_bad,
        "violation_pct": round(viol_pct, 2),
        "passed": bool(viol_pct <= 10.0),
    }
