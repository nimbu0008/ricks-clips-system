#!/usr/bin/env python3
"""
Agent 11 — Visual Logic & Surface Realism Automated Audit (`logic_audit.py`)
Spec: agents/11_visual_logic_readability_agent.md (Engine 5) &
      agents/SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md

Checks every rendered test still (`still_*.png`) for:
1. Monochrome Wash Collapse: >45% of non-sky pixels within a ±18° (36°) hue band.
2. Flat-Paper Patch Detection: Contiguous wall/ground region >12% of frame area with local σ_L < 0.025.
3. Adjacent Region Contrast Failure: Hero bbox vs. immediate ground/wall backdrop ΔL < 0.16.
4. Daylight Window-Glow Contradiction: High-luma yellow pixels (H ∈ [35°, 60°], L > 0.78) in distant
   background silhouettes during `day` mode.

Usage:
  python scripts/logic_audit.py <still_or_glob>... [--mode day|golden|night] [--hero-box x1,y1,x2,y2] [--json]
"""

import argparse
import glob
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image


def rgb_to_hsv_and_luma(rgb: np.ndarray):
    """rgb: float32 [H, W, 3] in [0, 1]. Returns hue_deg [0, 360), sat [0, 1], val [0, 1], luma [0, 1]."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    luma = 0.2126 * r + 0.7152 * g + 0.0722 * b

    mx = np.max(rgb, axis=-1)
    mn = np.min(rgb, axis=-1)
    diff = mx - mn

    sat = np.where(mx > 1e-6, diff / np.maximum(mx, 1e-6), 0.0)
    val = mx

    hue = np.zeros_like(mx)
    mask = diff > 1e-6
    r_eq = mask & (mx == r)
    g_eq = mask & (mx == g) & ~r_eq
    b_eq = mask & ~r_eq & ~g_eq

    hue[r_eq] = (60.0 * ((g[r_eq] - b[r_eq]) / diff[r_eq])) % 360.0
    hue[g_eq] = (60.0 * ((b[g_eq] - r[g_eq]) / diff[g_eq]) + 120.0) % 360.0
    hue[b_eq] = (60.0 * ((r[b_eq] - g[b_eq]) / diff[b_eq]) + 240.0) % 360.0

    return hue, sat, val, luma


def check_monochrome_collapse(hue: np.ndarray, sat: np.ndarray, val: np.ndarray, luma: np.ndarray):
    """
    > 45% of non-sky pixels fall within a narrow ±18° (36° total) hue band.
    Non-sky heuristic: lower 70% of frame OR upper 30% pixels that are not bright/sky-blue gradient.
    Only chromatic pixels (sat > 0.06, 0.04 < val < 0.96) are binned by hue, measured against non-sky area.
    """
    h, w = luma.shape
    y_idx = np.linspace(0.0, 1.0, h)[:, None]
    # Exclude top 30% sky-like region (high luma or blue-cyan sky hue)
    is_sky_hue = (hue >= 185.0) & (hue <= 245.0) & (luma > 0.35)
    non_sky_mask = (y_idx >= 0.30) | (~is_sky_hue & (luma < 0.75))

    non_sky_count = int(non_sky_mask.sum())
    if non_sky_count == 0:
        return {"pass": True, "max_band_pct": 0.0, "peak_hue_deg": 0.0}

    chromatic = non_sky_mask & (sat > 0.06) & (val > 0.04) & (val < 0.96)
    chrom_hues = hue[chromatic]
    if chrom_hues.size == 0:
        return {"pass": True, "max_band_pct": 0.0, "peak_hue_deg": 0.0}

    # 1-degree histogram with circular 36-degree (±18°) sliding sum
    hist, _ = np.histogram(chrom_hues, bins=360, range=(0.0, 360.0))
    hist_pad = np.concatenate([hist, hist[:35]])
    window_sums = np.convolve(hist_pad, np.ones(36, dtype=np.int64), mode="valid")[:360]

    best_start = int(np.argmax(window_sums))
    best_count = int(window_sums[best_start])
    pct = 100.0 * best_count / non_sky_count
    peak_center = (best_start + 18) % 360

    return {
        "pass": pct <= 45.0,
        "max_band_pct": round(pct, 2),
        "peak_hue_deg": peak_center,
        "threshold_pct": 45.0,
    }


def check_flat_paper_patches(luma: np.ndarray):
    """
    Any large contiguous wall or ground region (> 12% of frame area) has local σ_L < 0.025.
    Computes block-level σ_L on a 36x64 grid (excluding top 25% pure sky if bright/uniform).
    """
    h, w = luma.shape
    grid_h, grid_w = 36, 64
    bh = max(4, h // grid_h)
    bw = max(4, w // grid_w)
    gh = h // bh
    gw = w // bw
    cropped = luma[: gh * bh, : gw * bw]
    blocks = cropped.reshape(gh, bh, gw, bw).transpose(0, 2, 1, 3)

    block_std = blocks.std(axis=(2, 3))
    block_mean = blocks.mean(axis=(2, 3))

    # Flat non-clipped blocks (exclude pure white sky/highlight > 0.94 or pure black < 0.02)
    flat = (block_std < 0.025) & (block_mean > 0.02) & (block_mean < 0.94)
    # Exclude top 25% sky band from wall/ground flat-paper check
    flat[: max(1, int(gh * 0.25)), :] = False

    visited = np.zeros_like(flat, dtype=bool)
    max_comp = 0
    total_blocks = gh * gw

    for r in range(gh):
        for c in range(gw):
            if flat[r, c] and not visited[r, c]:
                q = deque([(r, c)])
                visited[r, c] = True
                comp = 0
                base_l = block_mean[r, c]
                while q:
                    cr, cc = q.popleft()
                    comp += 1
                    for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        nr, nc = cr + dr, cc + dc
                        if 0 <= nr < gh and 0 <= nc < gw and not visited[nr, nc] and flat[nr, nc]:
                            # Group contiguous region with similar tone (within ±0.06 luma)
                            if abs(float(block_mean[nr, nc]) - float(base_l)) < 0.06:
                                visited[nr, nc] = True
                                q.append((nr, nc))
                if comp > max_comp:
                    max_comp = comp

    max_pct = 100.0 * max_comp / max(1, total_blocks)
    return {
        "pass": max_pct <= 12.0,
        "max_flat_patch_pct": round(max_pct, 2),
        "threshold_pct": 12.0,
        "sigma_threshold": 0.025,
    }


def check_adjacent_contrast(luma: np.ndarray, hero_box=None):
    """
    Mean luminance delta between hero vehicle/character bounding box and its immediate ground/wall
    backdrop must be ΔL >= 0.16.
    If hero_box is not provided, compares center-subject band (p85 in middle) vs lower ground median.
    """
    h, w = luma.shape
    if hero_box is not None:
        x1, y1, x2, y2 = hero_box
        if max(x1, y1, x2, y2) <= 1.0:
            x1, x2 = int(x1 * w), int(x2 * w)
            y1, y2 = int(y1 * h), int(y2 * h)
        else:
            x1, y1, x2, y2 = int(x1), int(y1), int(x2), int(y2)
        x1, x2 = max(0, x1), min(w, x2)
        y1, y2 = max(0, y1), min(h, y2)

        pad_x = max(8, int((x2 - x1) * 0.25))
        pad_y = max(8, int((y2 - y1) * 0.25))
        ox1, ox2 = max(0, x1 - pad_x), min(w, x2 + pad_x)
        oy1, oy2 = max(0, y1 - pad_y), min(h, y2 + pad_y)

        mask_outer = np.zeros((h, w), dtype=bool)
        mask_outer[oy1:oy2, ox1:ox2] = True
        mask_outer[y1:y2, x1:x2] = False

        hero_l = float(luma[y1:y2, x1:x2].mean())
        bg_l = float(luma[mask_outer].mean()) if mask_outer.any() else float(luma.mean())
        delta_l = abs(hero_l - bg_l)
        return {
            "pass": delta_l >= 0.16,
            "delta_L": round(delta_l, 4),
            "hero_L": round(hero_l, 4),
            "backdrop_L": round(bg_l, 4),
            "threshold": 0.16,
            "mode": "explicit_bbox",
        }

    # Heuristic fallback when no bbox is supplied: center-subject top quartile vs lower ground median
    center = luma[int(h * 0.30) : int(h * 0.72), int(w * 0.18) : int(w * 0.82)]
    ground = luma[int(h * 0.65) : int(h * 0.95), :]
    subj_l = float(np.percentile(center, 85))
    ground_l = float(np.median(ground))
    delta_l = abs(subj_l - ground_l)
    return {
        "pass": delta_l >= 0.16,
        "delta_L": round(delta_l, 4),
        "subject_p85_L": round(subj_l, 4),
        "ground_p50_L": round(ground_l, 4),
        "threshold": 0.16,
        "mode": "heuristic_center_vs_ground",
    }


def check_daylight_window_glow(hue: np.ndarray, sat: np.ndarray, luma: np.ndarray, mode: str):
    """
    Daylight Window-Glow Contradiction:
    High-luminance yellow pixels (H ∈ [35°, 60°], L > 0.78) detected inside distant background
    building silhouettes during a `day` shot.
    """
    if mode != "day":
        return {"pass": True, "skipped": True, "reason": f"mode={mode}"}

    h, w = luma.shape
    # Distant background horizon/skyline band: y ∈ [0.18, 0.65]
    bg_band = slice(int(h * 0.18), int(h * 0.65))
    bh = hue[bg_band, :]
    bs = sat[bg_band, :]
    bl = luma[bg_band, :]

    yellow_glow = (bh >= 35.0) & (bh <= 60.0) & (bl > 0.78) & (bs > 0.25)
    glow_pct = 100.0 * float(yellow_glow.sum()) / max(1, bh.size)
    # Trigger fail if >0.05% of the background band has glowing yellow window pixels
    return {
        "pass": glow_pct <= 0.05,
        "yellow_glow_pct": round(glow_pct, 4),
        "pixel_count": int(yellow_glow.sum()),
        "threshold_pct": 0.05,
    }


def audit_image(path: str, mode: str, hero_box=None):
    img = Image.open(path).convert("RGB")
    # Downsample large stills to max 540px wide for fast, consistent block stats
    w, h = img.size
    if w > 540:
        nh = max(1, int(round(h * (540.0 / w))))
        img = img.resize((540, nh), Image.Resampling.BILINEAR)

    rgb = np.asarray(img, dtype=np.float32) / 255.0
    hue, sat, val, luma = rgb_to_hsv_and_luma(rgb)

    c_mono = check_monochrome_collapse(hue, sat, val, luma)
    c_flat = check_flat_paper_patches(luma)
    c_cont = check_adjacent_contrast(luma, hero_box=hero_box)
    c_glow = check_daylight_window_glow(hue, sat, luma, mode=mode)

    all_pass = c_mono["pass"] and c_flat["pass"] and c_cont["pass"] and c_glow["pass"]
    return {
        "file": path,
        "mode": mode,
        "pass": all_pass,
        "checks": {
            "monochrome_collapse": c_mono,
            "flat_paper_patches": c_flat,
            "adjacent_contrast": c_cont,
            "daylight_window_glow": c_glow,
        },
    }


def parse_hero_box(raw: str):
    if not raw:
        return None
    parts = [float(x.strip()) for x in raw.split(",")]
    if len(parts) != 4:
        raise ValueError("--hero-box must be x1,y1,x2,y2")
    return tuple(parts)


def main():
    parser = argparse.ArgumentParser(description="Agent 11 Visual Logic & Surface Realism Audit")
    parser.add_argument("inputs", nargs="+", help="Image paths or glob patterns (e.g. out/emas41s/still_*.png)")
    parser.add_argument("--mode", choices=["day", "golden", "night"], default="day", help="Lighting mode for window-glow check")
    parser.add_argument("--hero-box", default=None, help="Optional hero bbox x1,y1,x2,y2 (normalized 0..1 or px)")
    parser.add_argument("--json", action="store_true", help="Output machine-readable JSON")
    args = parser.parse_args()

    files = []
    for pat in args.inputs:
        matched = sorted(glob.glob(pat))
        files.extend(matched if matched else [pat])

    missing = [f for f in files if not os.path.isfile(f)]
    if missing:
        print(f"ERROR: Missing file(s): {missing}", file=sys.stderr)
        sys.exit(2)

    hero_box = parse_hero_box(args.hero_box)
    results = [audit_image(f, mode=args.mode, hero_box=hero_box) for f in files]

    if args.json:
        print(json.dumps(results, indent=2))
    else:
        for r in results:
            status = "PASS" if r["pass"] else "FAIL"
            ch = r["checks"]
            print(
                f"[{status}] {os.path.basename(r['file'])} ({r['mode']}) | "
                f"mono={ch['monochrome_collapse']['max_band_pct']}% (<=45%) | "
                f"flat={ch['flat_paper_patches']['max_flat_patch_pct']}% (<=12%) | "
                f"deltaL={ch['adjacent_contrast']['delta_L']} (>=0.16) | "
                f"dayGlow={ch['daylight_window_glow'].get('yellow_glow_pct', 'skip')}"
            )

    sys.exit(0 if all(r["pass"] for r in results) else 1)


if __name__ == "__main__":
    main()
