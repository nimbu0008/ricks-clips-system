# MISTAKES_AND_CAMERA_RULES.md
## Permanent Camera, Onetake & GPU Prevention Log (Ricks Clips System)

> **SELF-RULE FOR ALL FUTURE SESSIONS & AGENTS:**
> Read this file **before** writing any `story.ts`, `CinematicGlideCamera` path, or render script. Never repeat any of the 5 solved mistakes below.

---

### Mistake 1: Constant Linear Velocity (`p90 / median ≈ 1.0×`)
- **What went wrong:** Using uniform spline easing (`0.80 * u + 0.20 * smoothstep(u)`) made the camera glide at a robotic constant speed (`35.6–37.4 % width/s` = `1.03×` flat). As a result, narration passed by before the visual arrived.
- **Why it happened:** Treating "smooth" as "constant speed" instead of **narrative-paced variable speed**.
- **Exact Solution:**
  - Use `REF_MICRO_DATASET/05_camera_motion/camera_velocity_curves.json` (164 real Ricks Clips shots: `median = 26.4 %/s`, **`p90 = 98.0 %/s` (`2.76×–4.99×`)**, **`max = 159–356 %/s`**).
  - **Creep (`5–14 %/s`)** while the narrator explains a detail.
  - **Whip-Arrive (`110–310 %/s`)** `0–3` frames **before or on** the narration keyword for the next element.
  - **Settle (`2–7.1 %/s`)** on the final `12` frames (`P027` / `P142`).
- **Prevention:** `ricks-clips-checker/scripts/camera_glide_checks.py` enforces `CHECK_VARIABLE_SPEED_RAMP` (`p90 / median >= 1.80×`).

---

### Mistake 2: Cross-Dissolving Between Beats in the SAME 3D World
- **What went wrong:** Putting `6`-frame fade/dissolve transitions between beats that sit in the **same** 3D plaza/corridor.
- **Why it happened:** Thinking in "separate edited clips" instead of `onetake` continuous 3D world traversal.
- **Exact Solution (from `Why Sailors Carried Storm Oil_1080p.mp4` `0:00–0:04` & `0:18–0:21` + `onetake_skill/`):**
  - **Inside the SAME 3D world/location: ZERO cuts and ZERO dissolves.** Fly the drone physically from Subject A → across 3D space → to Subject B using keyed `onetake` waypoints (`CREEP` on A → `WHIP` across space → `CREEP` on B).
  - **ONLY use a `~6`-frame moving dissolve** when jumping to a **completely different location/interior** (e.g., open sea → captain's cabin/safe).
- **Prevention:** Verify every dissolve in `story.ts` / `index.html` represents a true location change, never a same-world beat change.

---

### Mistake 3: Parking in Place & Rotating (`Pan` / `Tilt` in Place)
- **What went wrong:** Stopping `camera.position` at one `(x, y, z)` and tilting upward (`TOWER`) or panning left/right to show a tall or wide object.
- **Why it happened:** Rotating `lookAt` without translating the camera body.
- **Exact Solution:**
  - **NEVER park and rotate.** Always translate the drone physically in 3D (`X + Y + Z`) along an arc while framing the tall/wide object.
  - Lead the `lookAt` target slightly (`0.15–0.30 s`) ahead of the drone's curve, and skim past **foreground depth anchors** (pillars, waves, rails, archways) so 3D parallax never stops.
- **Prevention:** `CHECK_NO_STATIC_SLIDESHOW` and `CHECK_TRUE_3D_PARALLAX` in `camera_glide_checks.py`.

---

### Mistake 4: Single-Pass Long Renders Overheating the GPU
- **What went wrong:** Rendering `1260` frames in one continuous burst pushed GPU load/heat too high.
- **Exact Solution:** Always render in **small `150`-frame (`5 s`) chunks** (`chunks/part_01.mp4` .. `part_09.mp4`) with a **`3.0 s` cooldown pause** between chunks before `ffmpeg` concatenation (`test_camera_glide_42s/render_42s.py`).

---

### Mistake 5: Missing Caption Band Corrupting `measure.py` (`restm` Empty)
- **What went wrong:** High-contrast untextured greybox blocks without a localized caption band caused `measure.py` to treat `0–100%` of the frame as captions (`caption_band_pct: [0, 100]`).
- **Exact Solution:** Keep a clean, localized 1-word Ricks Clips-style caption pill in the lower band (`~73%–80%` height) so `measure.py` isolates it cleanly.

---

### Mistake 6: Straight-Line `lerp(a.pos, b.pos)` Between Waypoints (Robotic Path)
- **What went wrong:** Using `THREE.MathUtils.lerp(a.pos[j], b.pos[j], k)` between consecutive waypoints made the camera fly in **straight geometric lines** with sharp corners at each waypoint—looking robotic and cheap even with variable speed.
- **Why it happened:** Speed easing (`k`) was applied to a linear `lerp` instead of a **continuous curved 3D spline**.
- **Exact Solution:**
  - Build a **continuous `THREE.CatmullRomCurve3(..., false, 'centripetal', 0.5)`** through all `pos` waypoints and a **separate `CatmullRomCurve3`** through all `tgt` (`lookAt`) waypoints.
  - Map `tSec` → fractional segment `s = i + k` → `uGlobal = s / (keys.length - 1)` → sample `posCurve.getPointAt(uGlobal)` and `tgtCurve.getPointAt(uGlobal)`.
  - This gives **both** variable speed (`creep` / `whip` / `settle`) **and** living, curved 3D drone arcs around every turn.

---

### Mistake 7: `0%` Motion Blur on Fast Whips & Weak `0.42°/f` Curve (vs. `Astronaut` `14.8%` & `1.63°/f`)
- **What went wrong:** Measuring `This Astronaut Made the Craziest Decision.mp4` proved `14.8%` sharpness drop (motion blur) on fast whip frames and `1.63°/frame` continuous curvature, whereas our render had `0.0%` motion blur and `0.42°/frame` curvature (nearly straight collinear waypoints + zero sub-frame shutter blur).
- **Exact Solution:**
  - **Sub-frame velocity-scaled motion blur (`~15%` on fast whips, `0%` on slow creeps):** Blend `4` sub-frame samples over a `~0.42`-frame shutter whenever camera displacement exceeds slow creep, giving silky fast movement without `30%` over-blur.
  - **Wide curved drone arcs (`~1.5°/f`) + dynamic banking roll (`±2–3.5°`):** Never place collinear `pos` waypoints; offset mid-flight waypoints laterally/vertically so every segment curves continuously, and bank subtly into turns.
- **Reinforcement Verification:** Always run the fast low-poly optical-flow + Laplacian comparison (`blur_pct` & `|d_angle|/f`) against the reference before any heavy textured render.


---

### Mistake 8: Clairvoyant Camera Anticipation & Unpinned Breakdown Smoothing
- **What went wrong:** Camera `Aim` started panning on the exact frame (or before) a subject moved ("clairvoyant"), and global smoothing pulled Main Keyframe hero compositions off-target.
- **Exact Solution (`RICKS_CLIPS_ULTIMATE_CAMERA_MASTER_BIBLE.md`):**
  - Use the **4-Layer Hierarchical Rig** (`Root -> Offset -> ControlCamera` + independent `Aim` with `0.15–0.35 s` human reaction lag).
  - Run **`keyframeLockedSmoothFrames()`** (`34` / `55` / `88` passes) so Main Keyframes stay `0.000` locked while in-betweens become butter-smooth.
  - Enforce `CHECK_KEYFRAME_FIDELITY_PRESERVED`, `CHECK_ANTI_CLAIRVOYANT_LAG`, `CHECK_FOCAL_SPEED_COUPLING`, `CHECK_ZERO_HANDOFF_BUMP`, and `CHECK_PEAK_VELOCITY_CUT_ALIGNMENT`.


---

### Mistake 9: Empty-Sky Stare, Ground-Stare, Terrain Clipping & Gimbal Flips
- **What went wrong:** Even with smooth curves, `onetake_60s_v2.mp4` hit `98.6%–99.1%` empty sky at `7.0–11.5 s` and `0.0` upper-frame detail (ground-stare) at `25.0 s` & `33.0–37.0 s`.
- **Exact Solution (`ANTI_GROUND_SKY_FRAMING_AND_COMPOSITION_GUARDRAILS.md`):**
  - Wrap every camera update with `SpatialFramingGuardrails.enforce(camera, heroObject)` (`test_25d_threejs/lib/SpatialFramingGuardrails.js`):
    1. Terrain clearance clamp (`y >= groundY + 1.20 m`, or `0.35 m` FPV skim).
    2. Pitch clamp (`[-32°, +25°]`) + horizon-locked `up = (0, 1, 0)` (`|dot(forward, up)| <= 0.985`).
    3. CIVAR screen-space dead-zone / soft-zone / hard-limit clamping keeping hero `Box3` above the `9:16` caption pill (`y_ndc >= -0.45`).
    4. Chest/eye-line aim (`0.65 × height`) + `0.12` velocity-driven lead room.
  - Enforce `framing_guardrail_checks.py` + `check_video_sky_ground_stare_pixels()` (`violation_pct <= 10%`).


---

### Mistake 10: High-Poly Background Modeling & Floating 2D Character Stickers
- **What went wrong:** Modeling full 3D interiors/back-walls on background buildings wastes GPU time, and compositing 2D characters flat in post-process makes feet slide/float.
- **Exact Solution (`RICKS_CLIPS_25D_ILLUSION_ENVIRONMENT_AND_CHARACTER_BLUEPRINT.md`):**
  - **3-Tier Asset Budget:**
    - `TIER_1_HERO_PROP`: True 3D geometry ONLY for 1–2 hero interactive objects.
    - `TIER_2_MIDGROUND_SET`: Use `applyCameraProjectionUVs()` or `createReliefFacadeMesh()` (zero interiors).
    - `TIER_3_BACKGROUND_HORIZON`: Anything `> 18 m` uses `placeLayerAlongCameraRay()` 2D depth planes.
  - **Grounded 2D Characters:** Always use `createGrounded2DCharacter()` (bottom-center feet pivot, cylindrical Y-only billboarding, `alphaTest: 0.5` silhouette shadows, and soft ground contact shadow decal).
