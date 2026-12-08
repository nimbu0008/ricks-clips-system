# Agent 04: Light, Color & Post-Grade Agent

> **Mandatory `v2.1` Albedo Protection Hook:** Always load `SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md` before editing `shade.ts`, `lights.ts`, or `grade.ts`. **Hard Ban on Purple/Navy Color Soup:** Cap global shadow-tint blending (`shadowTintStrength ≤ 0.32`) so white vehicles, warm wood, and concrete runways preserve their true local albedo and finish contrast (satin metal specular vs. matte mineral concrete) across all lighting presets.

> **Role:** Exact Lighting Ratios, Atmospheric Color, World Sky/Fog & Ink/DOF/Bloom/Grade Pipeline Owner.  
> **Owned Files:** `lights.ts`, `shade.ts`, `grade.ts`, `ink.ts`, `lensblur.ts`, `world.ts`, `Bridge.tsx`  
> **Primary References:**  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\lighting.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\grade.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\outlines.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\depth.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\`

---

## 1. Core Mandate

Achieve **exact 1:1 lighting and color parity** with the reference `.mp4`s and `references/frames/` — **neither over-exposed nor under-lit, with the exact same lit-to-shade ratio, shadow hue, sky gradient, fog curve, and display grade**. (Do not settle for `templates/bridge/`'s `5–7/10` baseline; match the reference videos' full richness.)

---

## 2. Exact Measured Lighting Presets (`lights.ts` + `world.ts`)

Sun direction is **camera-relative and frozen per shot**:

1. **Daylight Preset:**
   - `az = 75°`, `el = 48°`.
   - Linear multipliers: `lit = [1.58, 1.50, 1.33]`, `shade = [0.30, 0.29, 0.36]`, `lift = [0.05, 0.06, 0.11]` (**cool tint ONLY in shade**).
   - Sky: top `#3e7fd2` → horizon `#b8d0ec` (`1.28×` brighter at horizon); Fog = horizon colour (`25 → 300 m`); `uSat = 1.08`.
   - Screen targets: **median luma `~0.57`**, **non-ink p5 `~0.23`** (zero crushed blacks), **lit chroma `C* p90 ~55`**.
2. **Golden Hour Preset:**
   - Backlit low sun: `az = 6°`, `el = 7°`, key toward `#FFB36B × 1.5`.
   - **Violet-blue shadows** (facade shade `≈ #444380`, **NEVER brown**).
   - Sky `#ffc47c → #8a6f8a`, peach fog (`#efb489`) only past `50 m`, sun disc `#ffcf9e` + HDR bloom.
3. **Night-Blue Preset (Explanation / Moonlit Beats):**
   - High/back-left moon key: cool pale-blue/silver highlight (`#cde8ff`) + deep indigo-blue ambient/shade (`#25345c – #6c8cc7`), starry sky gradient, moon disc + soft HDR bloom, fog matching night horizon (`20 → 300 m`).
4. **Warm Interior / Window Light Pool Preset:**
   - Cool-slate/green-tinted room ambient with warm golden directional light shafts/pools (`#ffd28a`) from windows or lamps that tint both floor geometry and characters stepping through the pool.

---

## 3. World Outlines, DOF, Post & Shared Contracts

- **World Ink Pass (`ink.ts`):** Near-black `#030303–#0b0a0c`, `5.1 px` near (`6 m`) → `3.3 px` far (`90 m`) at `1080` wide, silhouettes + depth jumps (`≥ 1%`) + normal creases (`≥ 35°`). **No** lines on flat wall/floor joins or the horizon. Export `NOINK` layer for Agent 02's characters and 2D FX cards.
- **Depth of Field (`lensblur.ts` + `dofAt`):** Active ONLY on tight Close-Ups (`~1/4` of screen time, `cInf 10–14 px`); **Medium Shots (`cInf 0–4 px`) and Wides/Drone/Establishing Shots (`cInf = 0 px`) MUST keep distant buildings, windows, and horizons crisp and readable** (never smear mid-shots or wides into blurry mush). Focus locked on **front-row eyes**.
- **Post-Processing Composer Order (`Bridge.tsx`):**
  - **Strict Order (MSAA 4):** `InkPass` → `LensBlur.pre` → `LensBlur.main` → `BloomEffect` (`threshold 1.0`, `intensity 0.5`, `6 levels`, `radius 0.6`) → `ToneMappingEffect(NEUTRAL)` → `GradeEffect`.
  - **Never** merge `InkPass` after DOF (lines must blur with what they belong to).
  - Keep **film grain OFF** (reference has no grain; grain quadruples file size).
  - Scale all pixel parameters with `outputHeight / 1920`.
- **Shared Uniform Contract (`shade.ts` + `cardShade`):** Export `twoTone()` for Agent 03 and sync `uCharTint`, `uCharShade`, `uSideTint`, `uBodyGrad` with Agent 02 so characters and world share one unified light rig.

---

## 4. Verification Protocol

1. Compare rendered day, golden, night, and interior stills against `references/frames/` and `.mp4` scratch stills using `sbs_sheet.py`.
2. Verify shadow hue (cool blue-violet in shade, never muddy brown or crushed black), median luma, and DOF blur radius match 1:1.
