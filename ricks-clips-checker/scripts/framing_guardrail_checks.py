#!/usr/bin/env python3
"""Spatial Framing & Anti-Ground/Anti-Sky Checker Gates (ANTI_GROUND_SKY_FRAMING_AND_COMPOSITION_GUARDRAILS.md)."""
from __future__ import annotations
import numpy as np


def check_no_sky_or_ground_stare(pitch_deg_series: np.ndarray, min_pitch: float = -35.0, max_pitch: float = 30.0) -> dict:
    if len(pitch_deg_series) == 0:
        return {"check": "CHECK_NO_SKY_OR_GROUND_STARE", "passed": True, "violation_pct": 0.0}
    violations = (pitch_deg_series < min_pitch) | (pitch_deg_series > max_pitch)
    violation_pct = float(np.mean(violations) * 100.0)
    return {
        "check": "CHECK_NO_SKY_OR_GROUND_STARE",
        "min_pitch_measured": round(float(np.min(pitch_deg_series)), 2),
        "max_pitch_measured": round(float(np.max(pitch_deg_series)), 2),
        "violation_pct": round(violation_pct, 2),
        "passed": bool(violation_pct <= 10.0),
    }


def check_terrain_clearance(cam_y: np.ndarray, ground_y: np.ndarray, min_clearance_m: float = 0.30) -> dict:
    clearance = cam_y - ground_y
    worst = float(np.min(clearance)) if len(clearance) else min_clearance_m
    return {
        "check": "CHECK_TERRAIN_CLEARANCE",
        "min_clearance_m_measured": round(worst, 3),
        "required_min_m": min_clearance_m,
        "passed": bool(worst >= min_clearance_m),
    }


def check_subject_in_safe_deadzone(hero_ndc_xy: np.ndarray, hard_x: float = 0.72, hard_y_min: float = -0.45, hard_y_max: float = 0.70) -> dict:
    if len(hero_ndc_xy) == 0:
        return {"check": "CHECK_SUBJECT_IN_SAFE_DEADZONE", "passed": True, "in_bounds_pct": 100.0}
    in_x = np.abs(hero_ndc_xy[:, 0]) <= hard_x
    in_y = (hero_ndc_xy[:, 1] >= hard_y_min) & (hero_ndc_xy[:, 1] <= hard_y_max)
    in_bounds_pct = float(np.mean(in_x & in_y) * 100.0)
    return {
        "check": "CHECK_SUBJECT_IN_SAFE_DEADZONE",
        "in_bounds_pct": round(in_bounds_pct, 2),
        "passed": bool(in_bounds_pct >= 95.0),
    }


def check_headroom_margin(hero_top_ndc_y: np.ndarray, min_top: float = 0.45, max_top: float = 0.90) -> dict:
    if len(hero_top_ndc_y) == 0:
        return {"check": "CHECK_HEADROOM_MARGIN", "passed": True, "valid_pct": 100.0}
    valid = (hero_top_ndc_y >= min_top) & (hero_top_ndc_y <= max_top)
    valid_pct = float(np.mean(valid) * 100.0)
    return {
        "check": "CHECK_HEADROOM_MARGIN",
        "valid_headroom_pct": round(valid_pct, 2),
        "passed": bool(valid_pct >= 90.0),
    }


def check_zero_gimbal_flip(camera_up_vectors: np.ndarray) -> dict:
    if len(camera_up_vectors) == 0:
        return {"check": "CHECK_ZERO_GIMBAL_FLIP", "passed": True, "flip_count": 0}
    world_up = np.array([0.0, 1.0, 0.0])
    dots = camera_up_vectors @ world_up
    flips = int(np.sum(dots < 0.5))
    return {
        "check": "CHECK_ZERO_GIMBAL_FLIP",
        "min_up_alignment": round(float(np.min(dots)), 4),
        "flip_count": flips,
        "passed": bool(flips == 0),
    }
