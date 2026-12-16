import cv2
import numpy as np


def run_character_visual_parity_audit(
    rendered_rgba_path: str,
    reference_rgba_path: str | None = None,
) -> dict:
    """
    Anti-False-Positive Visual Parity Audit for Ricks Clips Characters.
    Rejects characters that merely 'have an outline' or 'have limbs' unless they
    mathematically match Ricks Clips silhouette connectivity, stroke-width ratio,
    head-to-body proportion, and anti-copy novelty.
    """
    img = cv2.imread(rendered_rgba_path, cv2.IMREAD_UNCHANGED)
    if img is None or img.shape[2] < 4:
        raise ValueError(f"Expected RGBA PNG on empty background: {rendered_rgba_path}")

    alpha = (img[:, :, 3] > 127).astype(np.uint8)
    bgr = img[:, :, :3]
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # 1. CHECK_UNIFIED_SILHOUETTE_NO_FLOATING_PARTS
    # Rejects detached floating hands, legs, or head gaps
    num_labels, _, stats, _ = cv2.connectedComponentsWithStats(alpha, connectivity=8)
    significant_parts = [i for i in range(1, num_labels) if stats[i, cv2.CC_STAT_AREA] > 80]
    unified_pass = len(significant_parts) == 1

    # Bounding box of character silhouette
    ys, xs = np.where(alpha > 0)
    if len(ys) == 0:
        return {"all_passed": False, "error": "EMPTY_CHARACTER_FRAME"}
    y_min, y_max = int(ys.min()), int(ys.max())
    total_h = max(1, y_max - y_min)

    # Estimate head width from upper 30% of silhouette
    head_band = alpha[y_min:y_min + int(total_h * 0.30), :]
    head_xs = np.where(head_band > 0)[1]
    head_w = max(1, int(head_xs.max() - head_xs.min())) if len(head_xs) else 1

    # 2. CHECK_STROKE_WIDTH_RATIO_PARITY (Fixes "both have black outline" false positive)
    ink_mask = ((gray < 55) & (alpha > 0)).astype(np.uint8)
    dist_ink = cv2.distanceTransform(ink_mask, cv2.DIST_L2, 5)
    ink_vals = dist_ink[ink_mask > 0]
    est_stroke_px = float(np.percentile(ink_vals, 85) * 2.0) if len(ink_vals) else 0.0
    stroke_ratio = est_stroke_px / float(head_w)
    stroke_pass = 0.020 <= stroke_ratio <= 0.042

    # 3. CHECK_HEAD_TO_BODY_PROPORTION
    # Measure neck pinch row (narrowest horizontal width between 24% and 38% from top)
    row_widths = [int(np.sum(alpha[r, :])) for r in range(y_min + int(total_h * 0.24), y_min + int(total_h * 0.38))]
    neck_offset = int(np.argmin(row_widths)) if row_widths else int(total_h * 0.06)
    head_h = int(total_h * 0.24) + neck_offset
    head_ratio = head_h / float(total_h)
    head_pass = 0.25 <= head_ratio <= 0.36

    # 4. CHECK_NO_COPIED_REFERENCE_PIXELS ("No Chalaki" Anti-Cheat Gate)
    anti_copy_pass = True
    mean_diff = 1.0
    if reference_rgba_path:
        ref = cv2.imread(reference_rgba_path, cv2.IMREAD_UNCHANGED)
        if ref is not None:
            ref_resized = cv2.resize(ref[:, :, :3], (bgr.shape[1], bgr.shape[0]))
            mean_diff = float(np.mean(np.abs(bgr.astype(np.float32) - ref_resized.astype(np.float32))) / 255.0)
            anti_copy_pass = mean_diff >= 0.05

    results = {
        "CHECK_UNIFIED_SILHOUETTE_NO_FLOATING_PARTS": {
            "connected_components": len(significant_parts),
            "passed": bool(unified_pass),
        },
        "CHECK_STROKE_WIDTH_RATIO_PARITY": {
            "est_stroke_px": round(est_stroke_px, 2),
            "head_width_px": head_w,
            "stroke_to_head_ratio": round(stroke_ratio, 4),
            "target_range": [0.020, 0.042],
            "passed": bool(stroke_pass),
        },
        "CHECK_HEAD_TO_BODY_PROPORTION": {
            "head_to_total_height_ratio": round(head_ratio, 3),
            "target_range": [0.25, 0.36],
            "passed": bool(head_pass),
        },
        "CHECK_NO_COPIED_REFERENCE_PIXELS": {
            "mean_pixel_novelty_diff": round(mean_diff, 4),
            "passed": bool(anti_copy_pass),
        },
    }
    results["all_passed"] = all(v["passed"] for v in results.values())
    return results
