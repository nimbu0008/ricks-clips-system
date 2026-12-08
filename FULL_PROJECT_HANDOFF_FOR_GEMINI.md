# Full Technical Handoff & 1:1 Gap Audit — Multi-Agent 2D-in-3D Animated Shorts Pipeline

> **Document Type:** Pure-text, self-contained technical handoff (no embedded images).  
> **Purpose:** Give another Gemini instance 100% of our architecture, measured reference data, agent roster, test-render history, and every bug/fix discovered so far—so it does **not** repeat what we already built, and can diagnose **what is still missing** to jump from ~3–6/10 to a true **10/10 1:1 match** with the reference videos.

---

## 1. Project Goal & Visual Target
We are building an automated **Three.js + Remotion** pipeline that generates **40–70 s vertical (`1080×1920`, `30 fps`, 2K export `1440×2560 --scale 1.3333`)** animated story shorts in the exact style of the reference channel (**2D jointed cartoon characters inside a detailed 3D toon/ink world**), governed by the `claude-animated-shorts` (`cartoon-3d-short`) skill.

### Source Reference Videos Analyzed (`1080×1920`, native `30 fps`, `10,005` total frames)
1. `Your Brain's Secret Idea Zone_1080p.mp4` — `39.07 s` (`1,172 frames`)
2. `Why Sailors Carried Storm Oil_1080p.mp4` — `64.57 s` (`1,937 frames`)
3. `What the Grave Bell Really Meant_1080p.mp4` — `59.50 s` (`1,785 frames`)
4. `The Window That Breaks Japan's Gambling Law_1080p.mp4` — `45.03 s` (`1,351 frames`)
5. `The Job Nobody Wants in Japan_1080p.mp4` — `60.50 s` (`1,815 frames`)
6. `The Ancient Jar That Warned an Empire_1080p.mp4` — `64.83 s` (`1,945 frames`)

### Core Visual & Technical Findings From the Reference Videos
- **Environments & Hero Props = Real 3D Geometry + Painted Textures + Two-Tone Cel Shading + World Ink:**
  - Curved ship decks, extruded wall clocks, balconies, and buildings cast **real-time directional shadows**, use `1024–2048 px` painted textures with dark seams, two-tone cel shading, and thin near-black (`#030303–#0b0a0c`) world ink outlines on silhouettes, depth jumps (`≥ 1%`), and normal creases (`≥ 35°`).
- **Characters & 2D FX = Flat 2D Layered Cutouts on `NOINK`:**
  - Characters sit on `NOINK` so the 3D world `InkPass` never double-outlines them. They carry their own variable-width dark plum ink (`#201628–#2f1d28`, `2.9–3.5×` thick/thin taper).
- **Camera Grammar (`references/reports/motion.md` + our optical-flow pass):**
  - Symmetric `smootherstep` glides (`18–40 f`, `~23 f` median, peak `14–16 px/f` at `720p`, max `≤ 25 px/f`), `0.14–0.35%/f` creeping push-in holds (zero dead-still holds), `35–50 mm` (`38–45°` FOV) default lens, `1.2–2.4 s` Average Shot Length (`1.93 s` measured median), `0–1` hard cuts in 4 of 6 videos (continuous Z-fly-throughs, whip-zooms, pupil match-cuts, object-locked tracking, crane reveals).

---

## 2. Measured Reference Micro-Dataset (`REF_MICRO_DATASET/`)
We extracted **`204` representative `540×960` PNGs** (`34` per video) into `reference_pngs/` and generated **10 deep micro-data `.json` files + 12 `INSTRUCTIONS.md` files** across 12 subfolders (`11_audio_and_pacing` left empty for a future audio pass):

- **`01_lights/lights_data.json` (`175,660 bytes`):** `luma_p5 = 0.089`, `luma_med = 0.321`, `luma_p95 = 0.778`, **`contrast_95_5 = 8.13×`**, **`shadow_rgb = [0.155, 0.109, 0.203]`** (blue channel highest = cool blue-violet shadows). Presets: Day (`az 75 / el 48`, `lit [1.58,1.50,1.33]`, `shade [0.30,0.29,0.36]`, `lift [0.05,0.06,0.11]`), Golden (`az 6 / el 7`, `#FFB36B × 1.5`, `#444380` violet-blue shade), Night-Blue (`#cde8ff` key, `#25345c–#6c8cc7` shade), Warm Interior light pools.
- **`02_colors/colors_data.json` (`205,806 bytes`):** `sat_p50 = 0.506`, `sat_p90 = 0.782`, **`sky_hor_top_ratio = 1.38×`** brighter at horizon, plus 6-color K-means dominant palettes per frame.
- **`03_environment/environment_data.json` (`85,498 bytes`):** `edge_density = 0.0464`, sharp mid-hero (`lap_mid_hero = 1708.7`) vs. blurred top background (`lap_top = 264.1`) = **`6.42×` DOF separation**.
- **`04_characters_ink/characters_ink_data.json` (`89,183 bytes`):** Superellipse head (`h/w = 0.93`, `n_top = 1.70`, `n_bot = 2.26`, `egg = -0.125`, `asym = ±0.10`, `1% W` wobble), `2.9–3.5×` plum ink taper, `0.26 W` eye spacing shifted `+0.08 W` toward facing side, `#fef9f6` face (`luma ~0.93`) with soft lavender shadow crescent (`0.6→0.8R`), no blush, no catchlights.
- **`05_camera_motion/camera_motion_data.json` (`3,538 bytes`):** Optical-flow active motion `58.9%` median (`66.8%` *Grave Bell*, `65.1%` *Ancient Jar*), `p95` speed `7.53 px/f`, `max = 25.05 px/f` at `720p`. Includes `onetake`-inspired **Carry Rule** (without `onetake`'s dead-still UI holds) and alternating vector rule.
- **`06_shadows_and_ao/shadows_ao_data.json` (`76,918 bytes`):** `deep_ao_pct`, `shadow_area_pct`, `shadow_edge_grad`.
- **`07_materials_and_surface_finish/materials_data.json` (`55,372 bytes`):** `micro_texture_var`, `specular_glint_pct`, `1024–2048 px` seamed textures.
- **`08_fx_and_atmosphere/fx_atmosphere_data.json` (`61,311 bytes`):** `bloom_92_pct = 0.67%`, `BloomEffect` (`threshold 1.0`, `intensity 0.5`, `6 levels`, `radius 0.6`), film grain **OFF**.
- **`09_composition_and_framing/composition_data.json` (`89,091 bytes`):** `thirds_edge_density`, `fg_edge_occupancy`, `FOREGROUND` (`10–25%` edge, `≥ 2 m` from lens), camera `~2.5 m` up near rails.
- **`10_shot_pacing_and_transitions/shot_pacing_data.json` (`4,519 bytes`):** **`median_shot_duration_s = 1.93 s`**, `0–1` hard cuts in 4 of 6 videos, `4 f` `FLASH_AT`, `3–8 f` `XFADE`, `0–3 f` pre-word sync to `words.json`, **NO captions**.

---

## 3. Multi-Agent Architecture (`10` Specialized Agents + `3` `SPEC_*.md` Files)
We split production into **10 strict-ownership agents** + **3 standalone specs** (`SPEC_ENVIRONMENT_3D_STYLE.md`, `SPEC_CHARACTER_RIG_AND_FX.md`, `SPEC_CAMERA_AND_MOTION_GRAMMAR.md`), with **Strict Non-Interference**, **3-Gate Activation (Before → During → After)**, and **real `invoke_subagent` isolation** (`7` independent subagent brains + Coordinator):

- **Agent 01 (`01_reference_oracle_agent.md`):** Read-only Round 0 analyst; outputs numerical `VISUAL_BRIEF.md`.
- **Agent 02 (`02_character_rig_architect_agent.md`):** Owns `toon.ts`, `cast.ts`, `cardshade.ts` (jointed `CharacterRoot` hierarchy, superellipse heads, `3.1×` tapered plum ink on `NOINK`, 2D FX cards).
- **Agent 03 (`03_environment_detail_agent.md`):** Owns `paint.ts`, `build.ts`, `assets/` (3D extruded buildings/windows, seamed textures, deforming hero-prop trim, Kenney recolors, sight-line culling).
- **Agent 04 (`04_light_color_grade_agent.md`):** Owns `lights.ts`, `shade.ts`, `grade.ts`, `ink.ts`, `lensblur.ts`, `world.ts`, `Bridge.tsx` (`InkPass → LensBlur → Bloom → NEUTRAL → Grade`, MSAA 4, grain OFF).
- **Agent 05 (`05_physics_motion_director_agent.md`):** Owns `story.ts` (physics, `CAMS`, `KICKS`, `DOF`, `FOREGROUND`, `XFADE`, `FLASH_AT`, `words.json` sync).
- **Agent 06 (`06_skill_orchestrator_agent.md`):** Coordinator ONLY; owns `SCRIPT.md`, `index.tsx`, `src/Root.tsx`, `world.ts` interface contracts, chunked `--concurrency=1` renders.
- **Agent 07 (`07_audio_foley_engineer_agent.md`):** Owns `voice.wav`, `words.json`, `templates/audio/*`, `-15 LUFS / ≤ -1.0 dBTP` mastering, `ffmpeg -map 0:v:0 -map 1:a:0` muxing.
- **Agent 08 (`08_visual_qa_gatekeeper_agent.md`):** Independent verifier (`sbs_sheet.py`, `short_qa.py`, Shot-Boundary Continuity Report `0.00–1.00`, Automatic Hard-Fail Caps).
- **Agent 09 (`09_character_facing_orientation_agent.md`):** Enforces `facing: "right34" | "left34" | "front"` + visor flip + walk-plane limb swing (bans `root.lookAt(cam)` crab-walking).
- **Agent 10 (`10_regression_guard_agent.md`):** Blocks all historical bugs documented in `MISTAKES_AND_FIXES_POSTMORTEM.md` (stored inside portable `BACKUP_ANIMATED_SHORTS_v1.zip`, `39,033,736` bytes, `153` files).

### Already-Solved Infrastructure (Do NOT Re-Suggest These)
- **Audio & Sync:** `48 kHz` TTS + hand-verified `words.json` (`0–3 f` pre-word lead), synthesized SFX (`-6 dB`), ducked score (`+3 dB`), `-15 LUFS / ≤ -1.0 dBTP`, `ffmpeg -map 0:v:0 -map 1:a:0`.
- **Technical Render QA (`short_qa.py`):** Chunked `60-frame` `--concurrency=1 --gl=angle` renders, `0` black/white/frozen frames, `sbs_sheet.py` side-by-side sheets.
- **2.5D AI-Texture Option (`25D_STYLE_AND_LIGHTING_HANDOFF.md`):** We already have an Asset Shopping List workflow for AI-generated PNG textures/cutouts wrapped onto Three.js meshes (`twoTone()` + `multiply` relighting).
- **Key Paradox:** `emas_41s.mp4` **passed** every technical `short_qa.py` metric (`-14.9 LUFS`, `0%` held frames) yet still looked `~3/10` visually—proving the remaining gap is **purely visual craft, shader/lighting realism, camera choreography, and character acting**.

---

## 4. Production Test History & Every Mistake Found So Far

### Test 1: `drum10s` (10s Oil Drum Implosion, Rounds 1–3)
- **Bugs Caught & Fixed:** Floating limbs/head/cap/wrench → tucked `0.03–0.05 m` behind parent (`legs` at `x = ±0.062, y = 0.82`); crab-walking → `facing` state machine + Agent 09; geometric `ctx.ellipse()` + uniform `lineWidth` → `superellipsePts()` + `3.1×` tapered plum ink + lavender crescent; cap covering eyes → raised above eyebrows; floating deformed drum ribs → shared `deformPoint()`; bare neon grass → muted sage + trees.

### Test 2: `emas10s` & `emas10s_v2` (10s Airport EMAS Runway, 300 frames)
- **Bugs Caught & Fixed:** Single-chat shortcutting → enforced `invoke_subagent` (`7` independent subagents); blank cylinder jet/hangar → fuselage seams, windows, turbofans, landing gear, corrugated `"HANGAR 04"` bay; crotch clipboard → chest-height hand grip; 4-word captions → removed per `SKILL.md`. `emas_10s_v2.mp4` passed technical QA (`-15.0 LUFS`, `0` frozen frames).

### Test 3: `emas41s` (`emas_41s.mp4`, 41.4s / 1,242 frames — Currently ~3/10 Visually!)
Despite passing technical `short_qa.py` (`0` black/frozen frames, `-14.9 LUFS`), visual inspection of 14 frames (`2s..38s`) revealed **major quality, camera, acting, and lighting failures**:
1. **Fake "No-Cut" Camera Flow:** Used `17 XFADE`s + `3 FLASH_AT`s—teleporting every ~1.9 s instead of smooth continuous 3D drone/crane/tracking traversal.
2. **Severe Narration-to-Frame Mismatches & Clipping:**
   - `22s` (*"slide straight into the ocean"*): Camera aimed straight down at a **blurry orange cone on a dark floor** (no jet, no ocean).
   - `28s–30s` (*"wheels sank two feet deep"*): Camera sat **jammed underneath the jet's belly/wing** (`< 1.5 m`), showing a blurry grey wall instead of wheels crushing foam.
   - `38s`: Jet tail stabilizer **sliced straight through the engineer's head**.
3. **Over-Blurred Mid/Wide Backgrounds:** `cInf = 10.5–11.5 px` on Medium Shots smeared the hangar and skyline into mush, whereas reference videos keep far-away buildings, windows, and escalators crisp (`cInf = 0–3 px` on MS/Wides).
4. **Lifeless Character Acting & X-Legs:** At `12s–14s`, Boss A & Boss B stared at the camera with stiff hanging arms and frozen open mouths across 60 frames instead of turning 3/4 toward each other and gesturing; at `6s`, the engineer's legs crossed into an `X`.
5. **Cheap Low-Poly Environment Primitives:** Coastal cliffs were raw 4-sided blue pyramids (`ConeGeometry`), rubble was dodecahedron soccer balls, and skyline buildings were flat grey boxes with 3 glowing yellow bars.
6. **Flat Lighting & Broken Color Palettes:** Daylight jet/sky looked washed-out grey; Hangar (`12s–14s`) had muddy brown shadows + a flat yellow polygon shaft; Storm (`16s–25s`) was flat murky navy with **zero warm landing-light beams, wet asphalt reflections, or beacon pools**.

---

## 5. Deep Questions for Gemini (Diagnose What We Are STILL Missing for True 10/10)

Please do **not** repeat rules we already have above. Based on this complete technical state, research and answer **every gap that still separates our Three.js + Canvas2D output (`~3–6/10`) from the reference channel's `10/10` look**:

1. **Blender-Style 3D Craftsmanship vs. Procedural Three.js Primitives:** The reference channel appears to use pre-modeled/sculpted 3D environments (likely Blender or detailed kitbashed assets) with baked AO, beveled edges, and hand-painted UV textures. In pure Three.js code (`build.ts` + `paint.ts`), what specific **geometry, UV, bevel, and texture-baking techniques** (or hybrid GLB/AI-texture workflows) are we missing so buildings, cliffs, vehicles, and props stop looking like procedural code boxes/cylinders?
2. **Why Doesn't Our Light "Talk" on Surfaces?** Even with `twoTone()` + `InkPass`, our storm and interior scenes look flat compared to the reference's glossy wet streets, warm window light pools, volumetric light shafts, and subtle rim/bounce lighting. What exact **Three.js shader/material upgrades** (e.g., dual-lobe specular/roughness masks on wet/icy tarmac, real projective spotlight/window-pool shaders, screen-space or baked corner AO, custom toon ramp) are missing?
3. **2D Character Rig Expressiveness & Acting:** Even with `superellipsePts()` and `3.1×` plum ink, our Canvas2D characters still look stiffer than the reference's vector/Flash-style cast. What are we missing in **elbow/knee joint articulation, hand/finger poses, mouth-shape lip-sync (`visemes`), squash-and-stretch anticipation, and dynamic eye/brow acting**?
4. **True `onetake`-Style Drone Camera Continuity in Three.js:** How should `story.ts` mathematically structure a **continuous 3D spline / multi-beat camera rig** (using Catmull-Rom / cubic Bezier camera + lookAt splines, `40 mm` → `24 mm` dynamic FOV breathing, and real Z-portal fly-throughs) so a 41-second short flows in **3–5 long continuous drone sequences** instead of 20 disconnected `XFADE` teleports?
5. **Post-Processing & Color Grading Gap:** Why do our renders still look slightly sterile/digital compared to the rich, punchy `8.13×` contrast and `sat_p90 = 0.782` harmony of the reference `.mp4`s? What specific **tone-mapping, shadow-tint lift, bloom halation, or vignette/chromatic/depth-haze passes** are missing in `Bridge.tsx` / `grade.ts`?
