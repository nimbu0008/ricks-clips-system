#!/usr/bin/env python3
"""2.5D Illusion Environment & Character Checker Gates (RICKS_CLIPS_25D_ILLUSION_ENVIRONMENT_AND_CHARACTER_BLUEPRINT.md)."""
from __future__ import annotations
import cv2
import numpy as np


def generate_25d_depth_and_normal_maps(
    rgba_png_path: str,
    depth_out_path: str,
    normal_out_path: str,
    normal_strength: float = 2.5,
) -> dict:
    """Smack Studio 2D-to-2.5D Asset Generator: Distance-Transform Depth + Normal Map."""
    img = cv2.imread(rgba_png_path, cv2.IMREAD_UNCHANGED)
    if img is None or img.shape[2] < 4:
        raise ValueError(f"Expected RGBA PNG with alpha channel: {rgba_png_path}")

    alpha = (img[:, :, 3] > 127).astype(np.uint8)
    dist = cv2.distanceTransform(alpha, cv2.DIST_L2, 5)
    if dist.max() > 0:
        dist = dist / dist.max()

    depth = np.sqrt(np.clip(dist, 0.0, 1.0))
    depth = cv2.GaussianBlur(depth.astype(np.float32), (9, 9), 0)
    depth_u8 = np.clip(depth * 255.0, 0, 255).astype(np.uint8)
    cv2.imwrite(depth_out_path, depth_u8)

    gx = cv2.Sobel(depth, cv2.CV_32F, 1, 0, ksize=3) * normal_strength
    gy = cv2.Sobel(depth, cv2.CV_32F, 0, 1, ksize=3) * normal_strength
    nz = np.ones_like(depth, dtype=np.float32)

    norm = np.sqrt(gx * gx + gy * gy + nz * nz) + 1e-6
    nx, ny, nz = -gx / norm, -gy / norm, nz / norm
    normal_rgb = np.stack([
        ((nx * 0.5 + 0.5) * 255.0),
        ((ny * 0.5 + 0.5) * 255.0),
        ((nz * 0.5 + 0.5) * 255.0),
    ], axis=-1).astype(np.uint8)
    cv2.imwrite(normal_out_path, cv2.cvtColor(normal_rgb, cv2.COLOR_RGB2BGR))
    return {"depth_map": depth_out_path, "normal_map": normal_out_path, "status": "OK"}


def check_projection_envelope_no_stretch(
    projector_forward: np.ndarray,
    render_cam_forwards: np.ndarray,
    max_angle_deg: float = 25.0,
) -> dict:
    p_fwd = projector_forward / (np.linalg.norm(projector_forward) + 1e-8)
    r_fwds = render_cam_forwards / (np.linalg.norm(render_cam_forwards, axis=1, keepdims=True) + 1e-8)
    dots = np.clip(r_fwds @ p_fwd, -1.0, 1.0)
    angles_deg = np.degrees(np.arccos(dots))
    worst_angle = float(np.max(angles_deg)) if len(angles_deg) else 0.0
    return {
        "check": "CHECK_PROJECTION_ENVELOPE_NO_STRETCH",
        "max_angle_deg_measured": round(worst_angle, 2),
        "allowed_max_deg": max_angle_deg,
        "passed": bool(worst_angle <= max_angle_deg),
    }


def check_character_grounded_no_float(
    char_foot_y: np.ndarray,
    ground_y: np.ndarray,
    max_gap_m: float = 0.03,
) -> dict:
    gaps = np.abs(char_foot_y - ground_y)
    worst_gap = float(np.max(gaps)) if len(gaps) else 0.0
    return {
        "check": "CHECK_CHARACTER_GROUNDED_NO_FLOAT",
        "max_foot_gap_m": round(worst_gap, 4),
        "allowed_max_gap_m": max_gap_m,
        "passed": bool(worst_gap <= max_gap_m),
    }


def check_25d_layer_parallax_depth(layer_z_positions: list[float], min_layers: int = 3) -> dict:
    unique_buckets = sorted({round(z, 1) for z in layer_z_positions})
    return {
        "check": "CHECK_25D_LAYER_PARALLAX_DEPTH",
        "distinct_z_layers": len(unique_buckets),
        "required_min_layers": min_layers,
        "passed": bool(len(unique_buckets) >= min_layers),
    }
