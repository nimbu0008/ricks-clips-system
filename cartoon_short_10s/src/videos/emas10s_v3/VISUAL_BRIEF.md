# VISUAL_BRIEF.md — `emas10s_v3` (Round 0 + `v2` GLSL / `DroneRig` / Color Separation)

> **Author:** Agent 01 (Reference & Visual Oracle — Read-Only)  
> **Format:** `1080×1920` (9:16), `30 fps`, `300 frames` (`10.00 s`), **NO CAPTIONS** (`SKILL.md` override).  
> **Specs Locked:** `REF_MICRO_DATASET/reference.md`, `SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md`, `SPEC_V2_GLSL_AND_DRONE_UPGRADE.md`.

---

## 1. Global & Per-Mood Measured Targets (`REF_MICRO_DATASET`)

| Metric | Daylight (`2s`, `f=60`) | Golden / Warm Pool (`5s`, `f=150`) | Golden Dawn (`8.5s`, `f=255`) |
|---|---|---|---|
| **`luma_p5` / `p50` / `p95`** | `0.107` / `0.372` / `0.808` | `0.106` / `0.535` / `0.788` | `0.106` / `0.535` / `0.788` |
| **`contrast_95_5` / `lit_shade_ratio`** | `6.94×` / `2.30×` | `7.66×` / `2.07×` | `7.66×` / `2.07×` |
| **`sat_p50` / `sat_p90` / `sky_hor_top`** | `0.506` / `0.782` / `1.32–1.38×` | `0.404` / `0.702` / `1.31×` | `0.404` / `0.702` / `1.31×` |
| **`edge_density` / `dof_ratio`** | `0.0532` / `11.51×` | `0.0476` / `10.76×` | `0.0476` / `10.76×` |
| **`bloom_92_pct` / `cInf` (LensBlur)** | `0.900%` / `0.5–2.0 px` (wide/MS) | `0.418%` / `1.5–4.5 px` | `0.418%` / `1.5–5.5 px` |

---

## 2. Three Key Beats / Test Still Targets (`300 frames @ 30 fps`)

### Still 1 — `2.0 s` (`f = 60`, Daylight Runway Establishing)
- **Scene:** Daylight Runway (`27L` markings, mineral concrete `#3b414c`, `±7%` per-slab tonal jitter + tire skids) + `$300M` Satin Aluminum Jet (`#f4f6fa`, smooth tapered `LatheGeometry` tailcone, Fresnel spine `pow(ndh, 36.0) * 0.35`) + Engineer + Open Horizon (`#4e5e4a` olive coastal hills, `#2b5d8f` ocean, 3-tone `NOINK` clouds).
- **Lighting (`daylight_or_bright`):** `az 75° / el 48°`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`. Sky `#1557c0 → #6ea8e5 → #cfe6fa` (`sky_hor_top_ratio = 1.32–1.38×`).
- **Daylight Window Rule:** **ZERO** glowing yellow night windows on distant skyline, Hangar 04, or Control Tower (`#2e455c–#466682` recessed glass only).

### Still 2 — `5.0 s` (`f = 150`, Golden / Warm Hangar 04 Apron)
- **Scene:** Hangar 04 multi-shade sage/slate corrugated walls (`#82968b` / `#7d8a96`, `±12%` per-panel jitter + `±5°` hue shift + `2–3 px` dark seams) + warm `"HANGAR 04"` apron light pool (`#ffd082`, `emissiveIntensity: 3.0+`, `toneMapped: false`) + darker apron concrete floor (`#3a404a`) + Engineer beside torn concrete rubble & compressor cart.
- **Lighting (`golden_or_warm_pool`):** `az 6° / el 7°`, key `#FFB36B × 1.5`, cool blue-violet shadow tint `#444380` blended via `preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32)` (zero purple soup).

### Still 3 — `8.5 s` (`f = 255`, Golden Dawn EMAS Payoff)
- **Scene:** `$300M` Jet (`#fff5e8` cream-lit satin aluminum, `#7c82a3` cool-slate shadow, `luma ≥ 0.58`) + engineered crushable concrete EMAS bed (`#d9d4c7` with shared `deformPoint()` trench + beveled `ExtrudeGeometry` foam chunks + `#f5b82e`/`#201628` yellow/black hazard trim) + Engineer (`both arms + gripping clipboard + full body inside 9:16`).
- **Lighting (`golden_or_warm_pool`):** Multi-stop sky `#4b568a → #f29f6d → #ffe1a8`, 3-tone clouds (`#fff2cc` / `#f7d8b5` / `#8f8ab0`), `delta_L >= 0.35` between jet and warm-lit runway (`#4c4852`), **zero purple soup**.

---

## 3. Exact `v2` Per-Agent Locks

- **Agent 04 (`ink.ts`, `shade.ts`, `grade.ts`, `lights.ts`, `Bridge.tsx`):**
  - Strict `EffectComposer` order (`multisampling={4}`, `HalfFloatType`): `NormalPass` + `uNoInkMask` → `RenderPass` → `DepthFadedInkEffect` (Roberts Cross, `~58°`/`0.47`, depth fade `15→45 m`, skips `uNoInkMask`) → `HorizonHeightFogEffect` (`syncCamera`) → `LensBlur` (`cInf = clamp(mapLinear(focusDist, 2.5, 11.0, 6.5, 0.5), 0.5, 6.5)`) → `BloomEffect` (`threshold 0.92`, `intensity 0.5`, `mipmapBlur`, `radius 0.65`) → `ToneMappingEffect (NEUTRAL)` → `SplitToneGradeEffect` (indigo-plum lift `[0.025, 0.015, 0.055]`, warm gain `[1.04, 1.01, 0.96]`, S-curve `1.12`, sat `1.16`, vignette `0.24`, **film grain OFF**).
  - `PCFSoftShadowMap` (`radius 4–6`) + multiplicative radial Contact AO decals (`NOINK`, `depthWrite: false`, `polygonOffset`).
  - Albedo preservation: `vec3 preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32);`.
- **Agent 02 + 09 (`cardshade.ts`, `cast.ts`):**
  - `createCharacterCardMaterial` + `updateCharacterRimLight` (`uLightDir2D` warm rim + `#6b79b0` shadow bounce, protecting plum ink `luma < 0.22`).
  - Superellipse head (`h_w 0.93`, `n_top 1.70`, `n_bot 2.26`, `egg -0.125`, `asym ±0.10`, `wobble 1%`), plum ink `#201628–#2f1d28` (`2.9–3.5×` taper), 2-bone Bezier arms + 6-pose hands (`grip` on clipboard at `8.5s`), tucked `legsGroup`/`armGroups`, `NOINK` layer, yaw-only cylindrical billboarding.
- **Agent 03 (`build.ts`, `paint.ts`):**
  - `1024–2048 px` textures (`micro_texture_var ≈ 580`), `edge_density = 0.0476–0.0532`, 3-scale detail stacking (Macro runway/hangar/tower + Meso taxiway signs/tire skids/caged edge lights/chain-link fence/windsock + Micro `27L`/hazard stripes/cracks/foam dust).
  - `64×64` Simplex-noise terrain or `NOINK` 2.5D matte cards for olive coastal hills (`#4e5e4a`), smooth tapered jet tailcone, beveled `ExtrudeGeometry` EMAS blocks + shared `deformPoint()` trench.
- **Agent 05 (`story.ts`):**
  - `DroneSequence` + `sampleDroneCamera` (`CatmullRomCurve3` `'centripetal'`, `0.5`) with `evaluateBeatProgress` (`22%` linear floor + `78%` `smootherstep` surges — **never stalls at 0**), FPV bank roll `±0.04 rad`, FOV breathing (`42° → 28° → 52°`), `≥ 1.2 m` displacement or `≥ 12°` orbit per `2.0 s`, `180°` shutter blur (`3–5` sub-samples when `vel > 12 px/f`), **NO CAPTIONS**.

---

## 4. Reference PNG Paths for Agent 12 (`sbs_fidelity_sheet.png`)

1. **Daylight Runway, Open Horizon & 3/4 Character (`2s` Still Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\storm_oil_f0015.png`
2. **Warm Light Pool + Cool Blue-Violet Shadow + 3/4 Character w/ Prop (`5s` Still Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\japan_job_f0393.png`
3. **Golden Dawn Horizon, Cool Shadows & Layered Depth (`8.5s` Still Anchor):**  
   `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\grave_bell_f0174.png`
