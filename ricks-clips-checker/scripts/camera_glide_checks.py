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
    for sid in shot_ids:
        sub = ok_all[ok_all['shot'] == sid] if 'shot' in ok_all else ok_all
        if len(sub) < 8:
            continue
        sp = sub['flow_px'].to_numpy()
        med = float(np.median(sp))
        if med <= 1e-4:
            continue
        head_ratio = float(np.median(sp[:3]) / med)
        tail_ratio = float(np.median(sp[-3:]) / med)
        worst = min(head_ratio, tail_ratio)
        min_edge_ratio = min(min_edge_ratio, worst)
        if worst < 0.40:
            fail_edges.append(f'shot {int(sid) + 1} ({worst * 100:.0f}% of median)')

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
    ]
