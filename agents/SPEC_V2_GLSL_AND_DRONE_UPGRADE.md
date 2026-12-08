# `v2` Production Upgrade Spec — GLSL Shaders, `DroneRig` Splines & Acting

> **Purpose:** Permanent architectural upgrade closing the final visual gap from `~3–6/10` to `10/10` across `ink.ts`, `shade.ts`, `grade.ts`, `cardshade.ts`, `Bridge.tsx`, `story.ts`, `build.ts`, and `cast.ts`.

---

## 1. Agent 04 — Post-Processing & GLSL Shaders (`ink.ts`, `shade.ts`, `grade.ts`, `Bridge.tsx`)

### Strict `EffectComposer` Order (`multisampling={4}`, `frameBufferType={THREE.HalfFloatType}`)
1. **Pre-Pass Masks:** Render `NormalPass` + an offscreen `NOINK` mask `WebGLRenderTarget` (`uNoInkMask`) before the composer so `DepthFadedInkEffect` never double-inks characters, carpets, or Contact AO decals.
2. `RenderPass` (main 3D + `NOINK` scene)
3. `DepthFadedInkEffect` (`ink.ts`): Roberts Cross 4-tap, normal crease threshold `~58°` (`0.47`), depth fade `15 m → 45 m`, shadow-tinted ink (`mix(input * 0.25, uShadowTint * 0.45, 0.60)`), skips `uNoInkMask`.
4. `HorizonHeightFogEffect` (`grade.ts`): Exponential height-fog tinted to glowing horizon + sun in-scattering (`fogEffect.syncCamera(camera)` every frame).
5. `LensBlur` (`lensblur.ts`): `cInf = clamp(mapLinear(focusDist, 2.5, 11.0, 6.5, 0.5), 0.5, 6.5)` — **MS & Wides stay crisp (`0.5–2.0 px`)**, tight CUs `5.0–6.5 px`.
6. `BloomEffect`: `luminanceThreshold: 0.92`, `intensity: 0.5`, `mipmapBlur: true`, `radius: 0.65`. Set practical bulbs/beacons/signage to `emissiveIntensity: 3.0+` with `toneMapped: false`.
7. `ToneMappingEffect` (`ToneMappingMode.NEUTRAL`)
8. `SplitToneGradeEffect` (`grade.ts`): Indigo-plum shadow lift (`vec3(0.025, 0.015, 0.055)`), warm highlight gain (`vec3(1.04, 1.01, 0.96)`), S-curve (`1.12`), saturation (`1.16`), soft 9:16 vignette (`0.24`).

### Surface Lighting & Shadows (`shade.ts`, `lights.ts`)
- **Soft Shadows + Contact AO:** Use `PCFSoftShadowMap` (`shadow.radius = 4–6`) + multiplicative radial Contact AO decals (`0.01 m` above ground, **`NOINK` layer + `depthWrite: false` + `polygonOffset`**) under every wheel, foot, cone, and block.
- **Wet Tarmac & Vertical Reflections (`createWetTarmacMaterial`):** Procedural fBm puddle mask + animated rain ripples + Fresnel sky sheen + **actively sync `uLightCount`, `uLightPos`, `uLightColor`, and `uLightRadius` every frame** from up to 8 storm beacons/landing lights so vertical reflection streaks appear.
- **Additive Volumetric Light Cones:** Attach Fresnel-faded cones (`AdditiveBlending`, `depthWrite: false`) to jet landing lights, hangar bays, and beacons.
- **Sky-to-Ground Bounce Coupling:** Drive `HemisphereLight` & shader `lit` tint from active sky dome gradient so warm sunsets warm up asphalt and fuselages.

---

## 2. Agent 02 + 09 — Character Rim-Light & Acting (`cardshade.ts`, `cast.ts`)

- **2D Directional Rim-Light Shader (`createCharacterCardMaterial` + `updateCharacterRimLight`):** Project nearest active 3D light into `uLightDir2D` every frame to paint a crisp inner warm rim along the lit alpha edge + cool `#6b79b0` bounce on the shadow side while protecting dark plum ink (`luma < 0.22`).
- **2-Bone Arms + 6-Pose Hands:** Quadratic Bezier `shoulder → elbow → wrist` arms ending in a 6-pose hand sprite bank (`open`, `point`, `fist`, `grip`, `palmUp`, `wave`).
- **Dynamic Acting & Visemes:** Spine lean (`torsoPitch` / `torsoTilt`), 3-frame anticipation dip before laughs/points/recoils, `10–12 Hz` mouth shapes (`closed`, `smallO`, `wideA`, `teethGrin`, `frown`) driven by `words.json`, and **Peer Asymmetry** (distinct head heights, opposite 3/4 facing toward *each other*, `+4–8 f` pose offset).

---

## 3. Agent 03 — 3-Scale Environment & Terrain (`build.ts`, `paint.ts`)

- **60–30–10 Color Harmonies:** Kill dead neutral grey (`#888`); warm-tint lit planes (`#f5efe6`) and hue-shift shadows toward violet/cobalt (`#444380` / `#25345c`).
- **No Pyramid Cliffs / Dodecahedrons / Glow-Bar Boxes:** Use `64×64` Simplex-noise heightfields (or `NOINK` 2.5D matte cards) for cliffs/ridges, beveled `ExtrudeGeometry` foam chunks, dense silhouette skyline towers with `100+` tiny window dots (`NOINK`), and `.glb` kitbashing (or smooth-normal beveled meshes) for complex hero vehicles.
- **3-Scale Detail Stacking:** Macro (runway/hangar/tower) + Meso (taxiway signs, tire skid marks, caged edge lights, chain-link fence, control tower glass cab, windsock, hangar trusses/tool chests) + Micro (surface cracks, hazard stripes, `27L` markings, foam-dust sprites).

---

## 4. Agent 05 + 08 — `DroneRig` Splines & Automated Pre-Render Validator (`story.ts`, `short_qa.py`)

- **`DroneSequence` + `sampleDroneCamera`:** Replace disconnected `17 XFADE`s with **4–5 continuous `CatmullRomCurve3` sequences** (`'centripetal'`, `0.5`) using `evaluateBeatProgress` (`22%` linear velocity floor + `78%` `smootherstep` surges — **never stalls at 0**), FPV turn-bank roll (`±0.04 rad`), organic breath, and smooth FOV breathing (`42° → 28° → 52°`).
- **Minimum Displacement Rule:** Camera must travel `≥ 1.2 m` OR orbit `≥ 12°` over any `2.0 s` window (zero boring Ken Burns creeps).
- **180° Shutter Motion Blur:** Manually accumulate and average `3–5` temporal sub-samples across `[t - 0.25/30, t + 0.25/30]` inside the single-frame render pass when camera velocity exceeds `12 px/f`.
- **Headless Pre-Pass Validator (`Agent 08`):** Sample every 3rd frame of `story.ts` before rendering and **hard-fail** if:
  1. `camera.position` is `< 1.8 m` from any mesh `Box3`,
  2. `Raycaster(camPos → lookAt)` hits any non-`FOREGROUND` mesh **before** reaching the target (`hit.distance < distToTarget - 0.5`, excluding the target entity itself), or
  3. Hero subject projected 2D box `< 12%` of frame or outside `Y = 15%–70%`.
