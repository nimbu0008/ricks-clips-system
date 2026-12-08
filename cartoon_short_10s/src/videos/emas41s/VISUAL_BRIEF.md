# VISUAL_BRIEF.md — `emas41s` (Round 0 Visual & Numerical Oracle)

> **Author:** Agent 01 (Reference & Visual Oracle — Read-Only)  
> **Format:** `1080×1920` (9:16), `30 fps`, `~1,230 frames` (`41.0 s`), **NO CAPTIONS** (`SKILL.md` override).  
> **Source of Truth:** `REF_MICRO_DATASET/reference.md` and `01_lights`–`10_shot_pacing` `.json` / `INSTRUCTIONS.md` (measured across 204 frames from 6 reference `.mp4`s).

---

## 1. Global & Per-Mood Measured Targets (`REF_MICRO_DATASET`)

| Metric | Global Median | Daylight (`daylight_or_bright`) | Golden / Warm Pool (`golden_or_warm_pool`) | Night-Blue / Storm (`night_or_dark_interior`) |
|---|---|---|---|---|
| **`luma_p5` / `p50` / `p95`** | `0.089` / `0.321` / `0.778` | `0.107` / `0.372` / `0.808` | `0.106` / `0.535` / `0.788` | `0.057` / `0.176` / `0.659` |
| **`contrast_95_5` / `lit_shade_ratio`** | `8.135×` / `2.34×` | `6.94×` / `2.30×` | `7.66×` / `2.07×` | `12.15×` / `2.82×` |
| **`dynamic_range_stops`** | `3.025 stops` | `2.795 stops` | `2.94 stops` | `3.60 stops` |
| **`sat_p50` / `sat_p90`** | `0.506` / `0.782` | `0.506` / `0.782` | `0.404` / `0.702` | `0.620` / `0.828` |
| **`sky_hor_top_ratio`** | `1.32–1.38×` | `1.32–1.38×` | `1.31×` | `1.63×` |
| **`edge_density` / `dof_ratio`** | `0.0484` / `12.85×` | `0.0532` / `11.51×` | `0.0476` / `10.76×` | `0.0359` / `32.61×` |
| **`micro_texture_var` / `spec_glint%`** | `480.0` / `0.971%` | `579.5` / `1.575%` | `577.0` / `0.743%` | `366.4` / `0.661%` |
| **`bloom_92_pct` / `halo_80_92_pct`** | `0.675%` / `2.575%` | `0.900%` / `—` | `0.418%` / `3.213%` | `0.578%` / `0.904%` |
| **`deep_ao_pct` / `shadow_area_pct`** | `2.95%` / `25.0%` | `1.51%` / `25.0%` | `1.05%` / `25.0%` | `11.57%` / `24.99%` |
| **`ink_pct` / `face_cand_luma`** | `5.38%` / `0.903` | `2.475%` / `0.902` | `2.38%` / `0.872` | `16.07%` / `0.907` |

**Hard Lighting Guardrails:**
- Cool blue-violet shadows everywhere (`B > R`, global `[0.155, 0.109, 0.203]`; never muddy brown or pure `#000000`).
- Never crush `luma_p5 < 0.05`; never clip curved metal `p95` to `1.0`.
- Pipeline order locked: `InkPass → LensBlur → Bloom → NEUTRAL ToneMap → Grade` (**film grain OFF**).

---

## 2. Six-Beat Visual & Lighting Breakdown (`1,230 frames @ 30 fps`, `41.0 s`)

### Beat 1 — Setup (`0–10 s`, `f000–f299`, sub-shots at `1.2–2.4 s` ASL)
- **Scene:** Airport runway, `$300M` commercial jet, EMAS foam bed, Hangar 04, engineer.
- **Lighting (`daylight_or_bright`):** `az 75° / el 48°`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`. `contrast_95_5 = 6.94×`, `luma_p50 = 0.372`, `sat_p50 = 0.506`, `sky_hor_top_ratio = 1.32–1.38×`.
- **DOF & Fog:** `cInf = 0–5 px` (wide establishing `0 px`, soft wide `5–7 px`), `fog = 25 → 300 m`.
- **Note:** Split `10 s` across `4–5` sub-shots (`~2.0 s` ASL) alternating camera vectors (`Y crane` → `Z push` → `X dolly`) so no hold exceeds `4 f` static.

### Beat 2 — Mockery (`10–14 s`, `f300–f419`, `4.0 s`, `2` sub-shots)
- **Scene:** Airport bosses laughing `3/4` toward each other in `"styrofoam pavement"` mockery (warm/dusk Hangar 04 apron or bright office/apron contrast).
- **Lighting (`golden_or_warm_pool`):** `az 6° / el 7°`, key `#FFB36B × 1.5`, shade `#444380`, warm practical light pool from Hangar 04 / office window contrasting cool blue-violet shadows (`luma_p50 = 0.535`, `contrast_95_5 = 7.66×`, `halo_80_92 = 3.21%`).
- **DOF & Characters:** `cInf = 10–12 px` (MS). Bosses face `right34` and `left34` toward each other with `facing_shift_W = 0.08`, crisp `#fef9f6` faces (`face_cand_luma = 0.872`), zero air gaps at shoulders/hips.

### Beat 3 — Escalation (`14–21 s`, `f420–f629`, `7.0 s`, `3–4` sub-shots)
- **Scene:** Stormy / Night-Blue icy runway, passenger jet skidding at `80 mph`.
- **Lighting (`night_or_dark_interior`):** Key `#cde8ff` cold storm/moonlight + jet landing lights, shade `#25345c`–`#6c8cc7` / `#444380` cool blue-violet shadows (`luma_p5 = 0.057`, `luma_p50 = 0.176`, `luma_p95 = 0.659`, `contrast_95_5 = 12.15×`, `lit_shade_ratio = 2.82×`).
- **Materials & FX:** Icy runway specular reflections (`specular_glint_pct ≈ 0.66–1.58%`, wet dark seams), 2D `NOINK` rain/sleet streaks & tire spray (`bloom_92_pct = 0.58%`).
- **DOF & Fog:** `cInf = 8–12 px`, `fog = 40 → 260 m` cool storm blue, `sky_hor_top_ratio = 1.63×`.

### Beat 4 — Stakes (`21–25 s`, `f630–f749`, `4.0 s`, `2` sub-shots)
- **Scene:** Ocean cliff edge at the end of solid concrete runway (dramatic drop-off).
- **Lighting (`night_or_dark_interior` → pre-dawn edge):** `#cde8ff` key, `#25345c–#6c8cc7` cliff/ocean shadows, `deep_ao_pct ≈ 11.57%` in cliff rock crevices.
- **DOF & Framing:** `cInf = 10–16 px` (`MS 10–12 px`, `CU 12–16 px` on runway lip & crashing surf below), foreground concrete lip `10–25%` coverage (`focus_mult = 0.3–0.5×`, `min_lens_dist_m ≥ 2.0 m`).

### Beat 5 — Snap & Payoff (`25–35 s`, `f750–f1049`, `10.0 s`, `4–5` sub-shots)
- **Scene:** Jet wheels sinking `2 feet` deep, EMAS blocks shattering like dry foam (`deformPoint()` trench + foam chunks + `7 f` `KICKS` impact), plane stopping dead in `300 ft`.
- **Lighting (`golden_or_warm_pool` — Dramatic Dawn Payoff):** `az 6° / el 7°`, `#FFB36B × 1.5` warm dawn rim breaking through storm, `#444380` cool shadows (`luma_p50 = 0.535`, `contrast_95_5 = 7.66×`).
- **Physics & FX:**
  - `7 f` `KICKS` damped sine shake (`max ±1.5°` roll, zero Z-jitter) on wheel-entry impact.
  - Shared `deformPoint()` for 2-ft wheel trench + crushed EMAS blocks (zero floating ribs) + 2D `NOINK` `dust_puff` & `impact_stars` / foam chunk cards.
- **DOF:** `cInf = 10–14 px` on sinking bogie/foam shatter, `8–10 px` on `300 ft` full-stop reveal.

### Beat 6 — Consequence (`35–41 s`, `f1050–f1229`, `6.0 s`, `2–3` sub-shots)
- **Scene:** Major airports hiding crushable traps at runway ends today (high crane reveal).
- **Lighting (`daylight_or_bright` or `golden_or_warm_pool`):** Clean daylight (`az 75 / el 48`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`) or golden dawn (`az 6 / el 7`), `luma_p50 = 0.372–0.535`.
- **Camera & DOF:** `24 mm` brief crane rise reveal → `40 mm` settle; `cInf = 0–5 px` (`wide_aerial = 0 px`, `soft_wide = 5–7 px`), `fog = 25 → 300 m`.

---

## 3. Exact Per-Agent Targets

### Agent 04 — Lighting, Color, DOF & Post-Grade (`lights.ts`, `world.ts`, post)
- **Post Pipeline:** `InkPass → LensBlur → Bloom → NEUTRAL ToneMap → Grade` (**film grain OFF**).
- **Bloom:** `threshold = 1.0`, `intensity = 0.5`, `levels = 6`, `radius = 0.6`.
- **3 Mood Presets Locked:**
  - *Daylight (Beats 1, 6):* `az 75 / el 48`, `lit [1.58,1.50,1.33]`, `shade [0.30,0.29,0.36]`, `lift [0.05,0.06,0.11]`, `fog 25→300 m`.
  - *Golden / Warm Pool (Beats 2, 5):* `az 6 / el 7`, `#FFB36B × 1.5` key, `#444380` shade, `fog 50→360 m`.
  - *Night-Blue / Storm (Beats 3, 4):* `#cde8ff` key, `#25345c–#6c8cc7` shade, `luma_p50 ≈ 0.176`, `contrast_95_5 ≈ 12.15×`, `deep_ao_pct ≈ 11.57%`.
- **Shadows:** Contact blob `radius ~0.5` + sun tail; cool blue-violet (`B > R`); zero `#000000`.

### Agent 02 + Agent 09 — Character Rig, Plum Ink & 3/4 Facing (`cast.ts`)
- **Superellipse Head (`ctx.ellipse` BANNED):** `h_w = 0.93`, `n_top = 1.70`, `n_bot = 2.26`, `egg = -0.125`, `asym = ±0.10`, `wobble_pct = 1.0%`.
- **Plum Ink (`#201628–#2f1d28`):** `taper_ratio = 2.9–3.5×`, `thickest_angle_deg = 50–90°` (uniform `ctx.lineWidth` BANNED); all character & FX planes on `NOINK` layer.
- **Face & Eyes:** `#fef9f6` face (`face_cand_luma = 0.872–0.907`), soft lavender shade crescent (never lavender lit faces), `spacing_W = 0.26`, `facing_shift_W = 0.08`, `blush = false`, `catchlights = false`, hats strictly above eyebrows.
- **Tucked Joints:** `legsGroup` (`x = ±0.062, y = 0.82, z = -0.002`), `armGroups` (`x = ±0.11, z = -0.004`), `0.055 W` limbs — zero air gaps.
- **Facing (Agent 09):** Yaw-only cylindrical billboarding; Beat 2 bosses strictly `right34` vs. `left34` toward each other; engineer full-body inside `9:16` safe-zone (`Y = 15%–60%` head/torso).

### Agent 03 — Environment, Textures, Props & Trench (`build.ts`, `paint.ts`)
- **Textures:** `1024–2048 px` Canvas2D/AI (`micro_texture_var ≈ 366–580`) with **dark-tint seams** on concrete slabs, hangar panels, icy runway cracks, and EMAS blocks.
- **Albedos:** Muted stone/concrete (`-35%` saturation vs. storybook), desaturated dark iron, ochre wood `C* 51–58`. **Hard Bans:** no neon-green grass, no neon-lemon walls, no plain cubes.
- **Geometry & Trench:** `edge_density = 0.036` (night) to `0.053` (day). Beat 5 EMAS trench & crushed foam blocks MUST share `deformPoint()` (zero floating ribs). Beat 4 cliff edge has layered rock strata + ocean surf + `>2.0 m` lens clearance.

### Agent 05 — Camera, Motion, Transitions & Pacing (`story.ts`)
- **Lens & Safe-Zone:** `40 mm` default (`35–50 mm`, `38–45°` vFOV; `24 mm` for Beat 6 crane rise & Beat 3 skid speed). Focal subjects in `Y = 15%–60%, X = 15%–85%`.
- **ASL & `words.json` Sync:** Target `1.2–2.4 s` ASL (`1.93 s` median; split any `> 4 s` beat into `2+` distinct camera angles/vectors). Cuts, reactions, and whip-zoom peaks land `0–3 f` BEFORE trigger word. **NO CAPTIONS**.
- **Motion & `KICKS`:** `smootherstep` (`18–40 f`, `~23 f` med, cap `≤ 25 px/f` @ 720p); creeping holds `0.14–0.35%/f` (`0.6%/f` punch) — **NEVER** dead-still holds `≥ 4 f`; Beat 5 impact `KICKS` = `7 f` damped sine (`6–8 f` spec, `±1.5°` roll max, zero Z-jitter).
- **Vector Alternation & `onetake` Carry:** Never repeat the same camera axis consecutively (`Y crane` → `Z push` → `X dolly` → `Orbit` → `Z track`); every `XFADE` (`3–8 f`) / `FLASH_AT` (`4 f`) / `>50%` reframe cut names the physical object or Z-portal carrying Shot A → Shot B.

---

## 4. Reference PNG Paths for Agent 08 (`sbs_sheet.py --ref`)

1. **Daylight Wide Airport / Horizon & 3/4 Character (Beats 1 & 6):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\storm_oil_f0015.png`
2. **Warm Light Pool + Cool Blue-Violet Shadow + 3/4 Characters (Beat 2 Mockery):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\japan_job_f0393.png`
3. **Stormy Night-Blue Rain, `#25345c–#6c8cc7` Cool Shadows & `#cde8ff` Key (Beats 3 & 4):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\storm_oil_f0881.png`
4. **Golden / Dramatic Dawn Horizon, Cool Shadows & Layered Depth (Beat 5 Payoff):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\grave_bell_f0174.png`

---

## 5. Fix Addendum — `still_735.png` (Beat 4) & `still_1185.png` (Beat 6)

> **Inspected:** `out/emas41s/still_735.png` vs. `storm_oil_f0881.png`; `out/emas41s/still_1185.png` vs. `storm_oil_f0015.png`.

### A. Beat 4 (`still_735.png` — Stakes: Cliff Edge + Skidding Jet)
- **Agent 05 (Camera & Storytelling):** Never show an empty blue slab. Frame a **3/4 cliff-edge angle** (`35–40 mm`) with the **runway threshold + yellow blast-pad chevrons** in the foreground/midground, the **skidding `$300M` jet** hurtling toward the drop-off (landing-light cones + rain mist), and the **sheer ocean cliff + crashing surf** below (`min_lens_dist_m ≥ 2.0 m`).
- **Agent 03 (Cliff & Ocean):** Replace flat 1D horizontal water stripes with **sculpted 3D wave swells + white foam caps** (matching `storm_oil_f0881.png` layered `#0b1c47 → #25345c → #5488d8`) and **3D faceted/stepped cliff rock strata** with dark crevices (`deep_ao_pct ≈ 11.57%`) + `NOINK` rain streaks.
- **Agent 04 (Night-Blue Contrast):** Restore `contrast_95_5 ≈ 12.15×` and `lit_shade_ratio ≈ 2.82×` via `#cde8ff` rim highlights on the cliff lip, wave crests, and jet nose/fuselage + `bloom_92_pct ≈ 0.58%` on landing lights.

### B. Beat 6 (`still_1185.png` — Consequence: Heroic 3/4 Crane Panorama)
- **Agent 03 (Smooth Tapered Jet Tail — Kill the Grey Circle):** Replace the blunt flat cylindrical rear bulkhead with a **smoothly tapered aerodynamic tailcone (`LatheGeometry` / tapered fuselage rings)**, **swept horizontal + vertical stabilizers**, and recessed **APU exhaust** — zero flat grey endcap discs.
- **Agent 05 (Heroic 3/4 Crane Panorama):** Never park dead-rear (`0°` yaw). Use a **30–45° yaw 3/4 elevated crane reveal (`24 mm` → `40 mm` settle)** showing the full jet profile stopped in the crushed EMAS trench, Hangar 04, control tower, and coastline.
- **Agent 04 (Deep Cobalt Sky, Clouds & Daylight Pop):** Fix the washed-out pale grey-blue sky to match `storm_oil_f0015.png` (**rich cobalt zenith `#1557c0–#2878e0` → bright horizon `#6fb6f5`**, `sky_hor_top_ratio = 1.32–1.38×`, `sat_p50 = 0.506`) + **painted/inked cumulus clouds** with soft lavender undersides. Lock `Daylight` (`az 75 / el 48`, `lit [1.58,1.50,1.33]`, `shade [0.30,0.29,0.36]`, `contrast_95_5 = 6.94×`).
- **Agent 03 (3D Extruded Skyline, Trees & Detailed Runway):** Replace flat grey skyline boxes with **3D extruded roofs/setbacks, recessed window bays, radar/control tower cab, and coastal tree clusters** (`edge_density = 0.0532`). Upgrade runway to **threshold bars, centerline stripes, yellow blast-pad chevrons, edge lights, rubber skid marks, and weathered slab seams** (`micro_texture_var ≈ 580`).

---

## 6. `v2.1` Color Separation & Surface Logic Locks (Gate 1)

> **Spec:** `agents/SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md` | **Companion:** `LOGIC_SIGN_OFF.md`

### A. Mandatory Surface Separation (`L` = sRGB relative luminance)
- **Wall ↔ Floor (`ΔL ≥ 0.18`):**
  - Hangar 04 Wall (`#82968b`, `L = 0.284`, `±12%` per-panel jitter + `±5°` hue shift + `2–3 px` dark seams) vs. Apron Floor (`#3a404a`, `L = 0.051`) → **`ΔL = 0.234`** (also `#7d8a96`, `L = 0.247` → `ΔL = 0.197`).
  - Control Tower Concrete (`#9ea6b0`, `L = 0.377`, `±10%` panel jitter) vs. Apron (`#3a404a`, `L = 0.051`) → **`ΔL = 0.326`**.
- **Hero Vehicle ↔ Runway (`ΔL ≥ 0.35`):**
  - **Daylight:** Satin aluminum jet (`#f4f6fa`, `L = 0.920`, Fresnel spine `pow(ndh, 36.0) * 0.35`) vs. Mineral Concrete Runway (`#3b414c`, `L = 0.052`, `±7%` slab jitter + tire skids) → **`ΔL = 0.868`**.
  - **Golden:** Cream-lit jet (`#fff5e8`, `L = 0.924`, shadow `#7c82a3`) vs. Warm-lit Concrete (`#4c4852`, `L = 0.068`) → **`ΔL = 0.856`**.
  - **Night Storm:** Readable silver-white jet (`#cdd8eb`, `L = 0.681`, `hemiI ≥ 0.55`) vs. Wet Night Tarmac (`#1e2c4f`, `L = 0.026`) → **`ΔL = 0.654`**.
- **Platform ↔ Horizon (`ΔL ≥ 0.15`):**
  - **Daylight:** EMAS Platform (`#d9d4c7`, `L = 0.660`) vs. Ocean (`#2b5d8f`, `L = 0.103`, **`ΔL = 0.556`**) & Hazy Coastal Hills (`#56748c`, `L = 0.164`, **`ΔL = 0.496`**).
  - **Night Cliff (Beat 4):** Moonlit Seawall/Cliff Rim (`#858b94`, `L = 0.256`) vs. Storm Ocean (`#14284d`, `L = 0.022`) → **`ΔL = 0.234`** (+ `#d8e6f5` surf foam caps).

### B. 3-Tone Volumetric Clouds (`NOINK`, `Clouds ↔ Sky ΔL ≥ 0.12`)
- **Daylight:** Sunlit top rim `#ffffff` (`L = 1.000`), Mid-body `#eef4fc` (`L = 0.899`), Cool shadow belly `#b4c4de` (`L = 0.545`) vs. Sky `#1557c0 → #6ea8e5 → #cfe6fa` (`ΔL = 0.630`).
- **Golden Sunset:** Sunlit top rim `#fff2cc` (`L = 0.891`), Mid-body `#f7d8b5` (`L = 0.722`), Cool shadow belly `#8f8ab0` (`L = 0.272`) vs. Sky `#4b568a → #f29f6d → #ffe1a8` (`ΔL = 0.791`).

### C. Daylight Window & Albedo Preservation Rules
- **Daylight Window Rule (`lightMode === "day"`):** **ZERO** glowing yellow night windows (`H ∈ [35°, 60°], L > 0.78`) in distant skyline, Hangar 04, or Control Tower. Use recessed sky-tinted glass (`#2e455c–#466682`, `L = 0.05–0.12`).
- **Shader Albedo Preservation (Agent 04):** `vec3 preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32);` — keep white fuselage shadow luma `≥ 0.58` in day/golden, and `hemiI ≥ 0.55` in night/storm.
