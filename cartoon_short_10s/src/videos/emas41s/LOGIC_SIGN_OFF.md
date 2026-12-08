# LOGIC_SIGN_OFF.md — `emas41s` (Gate 1: Color Separation & Surface Logic)

> **Prepared By:** Agent 01 (Reference & Visual Oracle)  
> **Gatekeeper:** Agent 11 (Visual Logic, Surface Realism & Readability Director)  
> **Spec:** `agents/SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md` | **Brief:** `VISUAL_BRIEF.md` (`v2.1`)

---

## 1. Gate 1 Color & Luminance Separation Matrix (`L` = sRGB Relative Luminance)

| Layer Pair | Light Surface (`Hex`, `L`) | Dark / Backdrop Surface (`Hex`, `L`) | Computed `ΔL` | Required `ΔL` | Status |
|---|---|---|---|---|---|
| **Wall ↔ Floor (Hangar 04 Sage)** | `#82968b` (`0.284`) | `#3a404a` (`0.051`) | **`0.234`** | `≥ 0.18` | **PASS** |
| **Wall ↔ Floor (Hangar 04 Slate)** | `#7d8a96` (`0.247`) | `#3a404a` (`0.051`) | **`0.197`** | `≥ 0.18` | **PASS** |
| **Wall ↔ Floor (Control Tower)** | `#9ea6b0` (`0.377`) | `#3a404a` (`0.051`) | **`0.326`** | `≥ 0.18` | **PASS** |
| **Hero Jet ↔ Runway (Daylight)** | `#f4f6fa` (`0.920`) | `#3b414c` (`0.052`) | **`0.868`** | `≥ 0.35` | **PASS** |
| **Hero Jet ↔ Runway (Golden)** | `#fff5e8` (`0.924`) | `#4c4852` (`0.068`) | **`0.856`** | `≥ 0.35` | **PASS** |
| **Hero Jet ↔ Runway (Night Storm)** | `#cdd8eb` (`0.681`) | `#1e2c4f` (`0.026`) | **`0.654`** | `≥ 0.35` | **PASS** |
| **EMAS Platform ↔ Day Ocean** | `#d9d4c7` (`0.660`) | `#2b5d8f` (`0.103`) | **`0.556`** | `≥ 0.15` | **PASS** |
| **EMAS Platform ↔ Coastal Hills** | `#d9d4c7` (`0.660`) | `#56748c` (`0.164`) | **`0.496`** | `≥ 0.15` | **PASS** |
| **Night Seawall/Cliff ↔ Storm Ocean** | `#858b94` (`0.256`) | `#14284d` (`0.022`) | **`0.234`** | `≥ 0.15` | **PASS** |
| **Day Cloud Rim ↔ Day Sky Mid** | `#ffffff` (`1.000`) | `#6ea8e5` (`0.370`) | **`0.630`** | `≥ 0.12` | **PASS** |
| **Golden Cloud Rim ↔ Golden Sky** | `#fff2cc` (`0.891`) | `#4b568a` (`0.100`) | **`0.791`** | `≥ 0.12` | **PASS** |

---

## 2. 3-Tone Volumetric Clouds (`NOINK`)

- **Daylight Cloud Layers:**
  1. Sunlit Top Rim: `#ffffff` (`L = 1.000`)
  2. Mid-Body: `#eef4fc` (`L = 0.899`)
  3. Cool Shadow Belly: `#b4c4de` (`L = 0.545`)
- **Golden Sunset Cloud Layers:**
  1. Sunlit Top Rim: `#fff2cc` (`L = 0.891`)
  2. Mid-Body: `#f7d8b5` (`L = 0.722`)
  3. Cool Shadow Belly: `#8f8ab0` (`L = 0.272`)
- **Rule:** Zero flat 1-color cloud cutouts; every cloud card uses 3 clipped tonal layers.

---

## 3. Iconic Context Anchors & Time-of-Day Consistency (1-Second Mute Test)

- **Airport Runway Anchors:** Wide mineral concrete tarmac (`#3b414c`), painted `27L` threshold bars, centerline dashes (`#f4f6f8`), yellow blast-pad chevrons (`#f5b82e`), runway edge lights, rubber tire-skid tracks, Hangar 04 with corrugated multi-shade panels, Control Tower with 3D cab/radar, `$300M` jet with smooth tapered tailcone (`LatheGeometry`), and EMAS crushable foam blocks (`#d9d4c7`) with shared `deformPoint()` trench.
- **Daylight Window Rule (`lightMode === "day"`):** **ZERO** glowing yellow night windows (`H ∈ [35°, 60°], L > 0.78`) on distant skyline, Hangar 04, or Control Tower. Recessed glass uses `#2e455c–#466682` (`L = 0.05–0.12`).
- **Albedo Preservation Shader Lock (Agent 04):**
  - `vec3 preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32);`
  - White fuselage shadow `luma ≥ 0.58` (day/golden); night/storm `hemiI ≥ 0.55`; fuselage Fresnel spine `pow(ndh, 36.0) * 0.35`.

---

## 4. Gate 1 Sign-Off (Agent 11)

- **Palette & Separation Audit:** **GATE 1 SIGNED OFF — APPROVED** *(Independently verified all 11 matrix pairs, 2D Character Face `#fef9f6` vs. backdrop walls `ΔL = 0.578–0.707 ≥ 0.22`, 3-tone volumetric cloud tiers, Iconic Context Anchors, and daylight window rule against `SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md`.)*
- **Agent 11 Sign-Off:** `[x] APPROVED  /  [ ] REJECTED` — *Notes:* Gate 1 cleared for build/polish. `scripts/logic_audit.py` is ready for Gate 2 pre-render still verification (`still_*.png` + `sbs_compare.jpg`) alongside Agent 08. Enforce `±8%–14%` per-block/per-panel luminance jitter on Hangar 04 walls and runway concrete slabs in `emas41Paint.ts` to prevent flat-paper patches (`σ_L < 0.025`).
