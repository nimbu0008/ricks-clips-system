# VISUAL_BRIEF.md — `emas10s_v2` (Round 0 Visual & Numerical Oracle)

> **Author:** Agent 01 (Reference & Visual Oracle — Read-Only)  
> **Format:** `1080×1920` (9:16), `30 fps`, `300 frames` (`10.0 s`), **NO CAPTIONS** (`SKILL.md` override).  
> **Source of Truth:** `REF_MICRO_DATASET/reference.md` and `01_lights`–`10_shot_pacing` `.json` / `INSTRUCTIONS.md` (measured across 204 frames from 6 reference `.mp4`s).

---

## 1. Global Measured Targets (`REF_MICRO_DATASET` Baseline)

| Domain | Metric | Measured Median / Target | Hard Guardrails |
|---|---|---|---|
| **Lights (`01_lights`)** | `luma_p5` / `luma_med` / `luma_p95` | `0.089` / `0.321` / `0.778` | Never crush `p5 < 0.05`; never clip curved metal `p95` to `1.0` |
| **Contrast (`01_lights`)** | `contrast_95_5` / `lit_shade_ratio` / `DR` | `8.135×` / `2.34×` / `3.025 stops` | Cool blue-violet shadows: `shadow_rgb = [0.155, 0.109, 0.203]` (`B > R`) |
| **Colors (`02_colors`)** | `sat_p50` / `sat_p90` / `sky_hor_top_ratio` | `0.506` / `0.782` / `1.32–1.38×` | Horizon `1.28–1.38×` brighter than zenith; fog matches horizon |
| **Environment (`03_env`)** | `edge_density` / `lap_mid_hero` / `dof_ratio` | `0.0484` (`~0.0464`) / `1680.9` / `12.845×` (`≥ 6.42×`) | `haze_sat_drop = 0.0682`; zero plain cubes or bare horizon gaps |
| **Characters (`04_char`)** | `ink_pct` / `face_cand_luma` / `ink_hex` | `5.38%` / `0.9029` / `#201628–#2f1d28` | Superellipse only (`ctx.ellipse` banned); `2.9–3.5×` ink taper |
| **Shadows & AO (`06_ao`)** | `deep_ao_pct` / `shadow_area_pct` / `edge_grad` | `2.95%` / `25.0%` / `21.63` | Contact blob radius `~0.5` + sun tail; zero pure `#000000` |
| **Materials (`07_mat`)** | `micro_texture_var` / `specular_glint_pct` | `480.04` / `0.971%` | `1024–2048 px` Canvas2D/AI textures with dark-tint painted seams |
| **FX & Bloom (`08_fx`)** | `bloom_92_pct` / `bloom_96_pct` / `halo_80_92` | `0.675%` / `0.450%` / `2.575%` | Bloom `threshold 1.0`, `intensity 0.5`, `levels 6`, `radius 0.6`; **film grain OFF** |
| **Camera (`05_cam`)** | `median_active_motion_pct` / `p95 speed` | `58.9%` / `7.53 px/f` (720p) | `40 mm` default (`38–45°` vFOV); `smootherstep 18–40 f` (`~23 f` med, cap `≤ 25 px/f`) |
| **Pacing (`10_pacing`)** | `target_asl_s` / `word_sync` | `1.2–2.4 s` (`1.93 s` med) | Cuts/peaks land `0–3 f` BEFORE trigger word; **NO CAPTIONS** |

---

## 2. Beat-by-Beat Visual & Lighting Breakdown (`300 frames @ 30 fps`)

### Beat 1 — Daylight Wide Establishing (`f000–f074`, `2.50 s`, `~75 f`)
- **Scene:** Airport runway, `$300M` commercial jet, EMAS foam bed, engineer, hangar & control tower, ocean & skyline.
- **Lighting (`daylight_or_bright`):**
  - Sun: `az = 75°`, `el = 48°` (camera-relative, frozen per shot).
  - Linear RGB: `lit = [1.58, 1.50, 1.33]`, `shade = [0.30, 0.29, 0.36]`, `lift = [0.05, 0.06, 0.11]`.
  - Targets: `luma_p5 = 0.107`, `luma_p50 = 0.372`, `luma_p95 = 0.808`, `contrast_95_5 = 6.94×`, `lit_shade_ratio = 2.30×`, `DR = 2.80 stops`.
  - Saturation & Sky: `sat_p50 ≈ 0.506`, `sat_p90 ≈ 0.782`, `sky_hor_top_ratio = 1.32–1.38×`, `bloom_92_pct = 0.90%`.
- **DOF & Fog:** `cInf = 0–5 px` (`wide_aerial = 0 px`, `soft_wide = 5–7 px`), `fog = 25 → 300 m` matching horizon color.
- **Composition:** Camera `~2.5 m` up so runway barriers/rails cross legs, never torsos/faces (`Y = 15%–60%`, `X = 15%–85%`).

### Beat 2 — Golden/Dusk Hangar Apron (`f075–f149`, `2.50 s`, `~75 f`)
- **Scene:** Engineer beside compressor cart & torn concrete rubble with warm `"HANGAR 04"` light pool & cool blue-violet shadows.
- **Lighting (`golden_or_warm_pool`):**
  - Sun: `az = 6°`, `el = 7°` (low grazing golden key).
  - Key & Shade: `#FFB36B × 1.5` warm key + `#FFB36B` warm `"HANGAR 04"` practical light pool; cool blue-violet shade `#444380` (`B > R`).
  - Targets: `luma_p5 = 0.106`, `luma_p50 = 0.535`, `luma_p95 = 0.788`, `contrast_95_5 = 7.66×`, `lit_shade_ratio = 2.07×`, `DR = 2.94 stops`.
  - Saturation & FX: `sat_p50 = 0.404`, `sat_p90 = 0.702`, `sky_hor_top_ratio = 1.31×`, `bloom_92_pct = 0.42%`, `halo_80_92 = 3.21%`.
- **DOF & Fog:** `cInf = 10–12 px` (MS), `fog = 50 → 360 m`, `dof_ratio ≈ 10.76×`.

### Beat 3 — Golden Hour Low-Angle Walk (`f150–f224`, `2.50 s`, `~75 f`)
- **Scene:** Engineer walking past beveled/crushed EMAS foam blocks (`cInf` MS/CU).
- **Lighting (`golden_or_warm_pool`):**
  - Sun: `az = 6°`, `el = 7°`, key `#FFB36B × 1.5`, shade `#444380`.
  - Targets: `luma_p5 = 0.106`, `luma_p50 = 0.535`, `luma_p95 = 0.788`, `contrast_95_5 = 7.66×`, `lit_shade_ratio = 2.07×`.
- **DOF & Fog:** `cInf = 10–14 px` (MS `10–12 px`, CU `12–16 px`), foreground EMAS foam block edge `coverage = 10–25%`, `focus_mult = 0.3–0.5×`, `min_lens_dist_m ≥ 2.0 m`.
- **Articulation:** Engineer walk cycle with tucked `legsGroup` (`x = ±0.062, y = 0.82, z = -0.002`) & `armGroups` (`x = ±0.11, z = -0.004`) — zero air gaps during walk bounce.

### Beat 4 — Golden Hour Reverse 3/4 (`f225–f299`, `2.50 s`, `~75 f`)
- **Scene:** Foreground engineer (`both arms + gripping clipboard + full body inside 9:16`) with `$300M` jet behind (`cInf = 8–10 px`).
- **Lighting (`golden_or_warm_pool`):**
  - Sun: `az = 6°`, `el = 7°`, key `#FFB36B × 1.5`, shade `#444380`.
  - Targets: `luma_p5 = 0.106`, `luma_p50 = 0.535`, `luma_p95 = 0.788`, `contrast_95_5 = 7.66×`, `face_cand_luma = 0.872` (never lavender lit faces).
- **DOF & Framing:** `cInf = 8–10 px` (keeps `$300M` jet readable in background while separating foreground engineer). **Full body** (headgear to boots) strictly inside `1080×1920` safe-zone (`Y = 15%–60%` for head/torso, feet above bottom margin), **both arms visible** with right/left hand gripping clipboard.

---

## 3. Exact Per-Agent Targets

### Agent 04 — Lighting, Color, DOF & Post-Grade (`lights.ts`, `world.ts`, post)
- **Pipeline Order (Locked):** `InkPass → LensBlur → Bloom → NEUTRAL ToneMap → Grade` (**film grain OFF**).
- **Bloom:** `threshold = 1.0`, `intensity = 0.5`, `levels = 6`, `radius = 0.6` (`bloom_92_pct`: `0.90%` day, `0.42%` golden).
- **Daylight Preset (Beat 1):** `az 75 / el 48`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`, `fog 25→300 m`.
- **Golden Preset (Beats 2–4):** `az 6 / el 7`, key `#FFB36B × 1.5`, shade `#444380`, `fog 50→360 m`, warm `"HANGAR 04"` pool in Beat 2.
- **Shadows & AO:** Cool blue-violet shadows (`B > R`, global `[0.155, 0.109, 0.203]`), `shadow_area_pct ≈ 25.0%`, `deep_ao_pct ≈ 1.05–1.51%`, contact blob `radius ~0.5` + sun tail.
- **DOF (`cInf` @ 1080p):** Beat 1 `0–5 px`, Beat 2 `10–12 px`, Beat 3 `10–14 px`, Beat 4 `8–10 px`.

### Agent 02 + Agent 09 — Character Rig, Plum Ink & 3/4 Facing (`cast.ts`)
- **Superellipse Head (`ctx.ellipse` BANNED):** `h_w = 0.93`, `n_top = 1.70`, `n_bot = 2.26`, `egg = -0.125`, `asym = ±0.10`, `wobble_pct = 1.0%`.
- **Plum Ink (`#201628–#2f1d28`):** `taper_ratio = 2.9–3.5×`, `thickest_angle_deg = 50–90°` (uniform `ctx.lineWidth` BANNED). Place all character & FX planes on `NOINK` layer.
- **Face & Eyes:** Face base `#fef9f6` (`face_cand_luma = 0.872–0.903`) with soft lavender shade crescent (never lavender lit faces); `spacing_W = 0.26`, `facing_shift_W = 0.08`, `blush = false`, `catchlights = false`. Hard hat/cap strictly **above eyebrows**.
- **Joint Tucking (Zero Air Gaps):** `legsGroup` at `x = ±0.062, y = 0.82, z = -0.002`; `armGroups` at `x = ±0.11, z = -0.004`; limb thickness `0.055 W`.
- **Orientation & Beat 4 Framing (Agent 09):** Cylindrical billboarding (yaw-only) so tilts never flatten cast; enforce `facing: "right34" | "left34" | "front"` with `faceOffsetX`; Beat 4 requires **both arms visible + gripping clipboard + full body inside 9:16**.

### Agent 03 — Environment, Textures, Props & Horizon (`build.ts`, `paint.ts`)
- **Texture Density:** `1024–2048 px` Canvas2D/AI textures (`micro_texture_var ≈ 577–580` day/golden) with **dark-tint seams** painted into runway concrete slabs, hangar panels, and beveled/crushed EMAS foam blocks.
- **Albedos:** Muted concrete/stone (`-35%` saturation vs. storybook), desaturated dark iron on compressor cart & hangar trusses, ochre/warm wood `C* 51–58`. **Hard Bans:** no neon-green grass strips, no neon-lemon walls, no plain un-extruded cubes.
- **Geometry & Clutter:** Target `edge_density = 0.0476` (golden) to `0.0532` (day). Recessed hangar doors/windows, `"HANGAR 04"` signage, compressor cart + hoses, torn concrete rubble, beveled/crushed EMAS foam blocks (shared `deformPoint()` so no floating ribs), `$300M` commercial jet, control tower, ocean & layered distant skyline.

### Agent 05 — Camera, Motion, Transitions & Pacing (`story.ts`)
- **Lens & Safe-Zone:** `40 mm` default (`35–50 mm`, `38–45°` vFOV; `24 mm` only for brief crane/speed reveals). Keep focal subjects in `Y = 15%–60%, X = 15%–85%`.
- **ASL & `words.json` Sync:** `4 beats × ~2.5 s` (`75 f` each, within `1.2–2.4 s` / `1.93 s` median rhythm; split/vary internal motion if `> 2.4 s`). Cuts, reactions, and whip-zoom peaks land `0–3 f` BEFORE trigger word. **NO CAPTIONS**.
- **Motion Curves:** Symmetric `smootherstep` (`18–40 f`, `~23 f` median, peak `14–16 px/f`, cap `≤ 25 px/f` at 720p); creeping holds `0.14–0.35%/f` (`0.6%/f` on punch words) — **NEVER** dead-still holds `≥ 4 f`; impact kicks `6–8 f` damped sine (`±1.5°` roll max, zero Z-jitter).
- **Vector Alternation & `onetake` Carry Rule:** Never repeat the same camera axis consecutively:
  - Beat 1 (`Y crane / Z push` wide establishing over runway & jet) → *`XFADE` `4–6 f` or `FLASH_AT` `4 f` carrying along runway/apron line* →
  - Beat 2 (`X dolly` past compressor cart & `"HANGAR 04"` light pool) → *`XFADE` `4–6 f` carrying from torn concrete/EMAS edge* →
  - Beat 3 (`Z push / low-angle track` along beveled/crushed EMAS blocks) → *`>50%` reverse reframe / `180°` orbit carry onto engineer's clipboard* →
  - Beat 4 (`Orbit / slight Z creep` reverse 3/4 on engineer + `$300M` jet behind).

---

## 4. Reference PNG Paths for Agent 08 (`sbs_sheet.py --ref`)

1. **Daylight Outdoor Horizon & 3/4 Character (Beat 1 Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\storm_oil_f0015.png`
2. **Golden / Dusk Horizon, Cool Shadows & Layered Depth (Beats 2–3 Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\grave_bell_f0174.png`
3. **Warm Light Pool + Cool Blue-Violet Shadow + 3/4 Character w/ Prop (Beats 2 & 4 Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\japan_job_f0393.png`
