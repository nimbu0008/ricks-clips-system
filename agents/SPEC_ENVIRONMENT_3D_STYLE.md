# 1:1 Environment, 3D Geometry, Texture & Lighting Specification

> **Purpose:** Self-contained, zero-ambiguity specification for **any chat or agent** (especially Agent 03 & Agent 04) building 3D environments and props in the `cartoon-3d-short` style.  
> **Core Rule:** Our story topic changes every video (bridge → oil barrel → leaning tower → train crash), so **story objects change, but 3D craftsmanship, texture density, lighting ratios, shadow hues, and ink crispness MUST match the reference `.mp4`s and `references/frames/` 1:1 — neither over-lit nor under-lit, never flat or "cringe".**

---

## 1. Why the Reference Looks Like a 2D Illustration Inside a Real 3D World

Inspected reference videos (*Why Sailors Carried Storm Oil*, *The Job Nobody Wants in Japan*, *The Ancient Jar That Warned an Empire*) prove the environment is **NOT** flat 2D trickery — it is **real 3D Three.js geometry** combined with a 4-layer stylized pipeline:

1. **Real 3D Extruded & Beveled Geometry (`build.ts`):** Curved ship decks, extruded wall clocks, railings with real thickness, recessed windows, roof overhangs, plinths, and cornices cast **real-time directional shadows** across floors and walls.
2. **HD Painted / AI-Generated Textures (`paint.ts` + `assets/`):** Every large surface has wood planks, stone courses, brick mortar, tile seams, or metal rivets painted in as dark tints — never flat solid colors.
3. **Unified Two-Tone Cel/Toon Lighting (`shade.ts` + `lights.ts`):** Every world mesh passes through `twoTone()`, flattening smooth 3D shading into crisp lit/shade bands with cool blue/violet shadows.
4. **World Ink Pass (`ink.ts`):** Near-black outlines (`#030303–#0b0a0c`) trace silhouettes, depth jumps (`≥ 1%`), and normal creases (`≥ 35°`), locking the 3D geometry into a cohesive comic-book illustration.

---

## 2. Non-Negotiable Anti-Cringe / Anti-Primitive Ban List

**NEVER** ship any of the following:
- **No raw untextured primitives:** Never drop plain `BoxGeometry`, `CylinderGeometry`, or `SphereGeometry` with solid flat colors or blurry procedural noise.
- **No plain-cube buildings or flat windows:** Every building MUST have **3D recessed window frames, plinths, cornices, window sills, shutters, door steps, roof overhangs, and chimneys + pots** (`7 / 8.4 / 9.8 m`).
- **No bare neon-green horizon gaps:** Never leave an empty flat green strip between buildings — always populate distant silhouettes (trees, fences, rooftops, hills, atmospheric haze).
- **No blown-out white patches:** Curved metal/props under `twoTone()` must never clip to harsh pure-white specular blobs.
- **No bare hero props:** A hero prop (e.g., oil barrel, cart, crane, bell, jar) MUST have **structural bands, rivets, caps, trim, and silhouette breakups** so `InkPass` draws crisp, believable lines around it.
- **No default teal Kenney props:** Kenney CC0 nature-kit assets are teal by default — **always recolor every Kenney material by material name** in `build.ts`.
- **No unreadable dark signs:** Painted signs and text boards MUST use **unlit materials** so side-sun never turns them grey-blue.
- **No crushed blacks or neon albedos:** Never use pure `#000000` shadows, neon lemon yellows, or lavender lit faces.

---

## 3. Texture & Material Rules (`paint.ts` + `assets/`)

- **Canvas2D Painted Textures (`paint.ts`):**
  - Minimum `1024–2048 px` resolution.
  - Paint **dark-tint seams** between planks, stones, bricks, and metal plates, plus subtle grain/weathering.
- **AI-Generated Textures / Cutouts (`assets/`):**
  - When a hero surface requires intricate organic detail that Canvas2D cannot paint cleanly (e.g., hammered/embossed metal, tree bark, ornate carpet, carved stone), **pause before coding `build.ts`** and output an **Asset Shopping List** with copy-pasteable image-gen prompts (specifying *seamless tileable texture* vs. *transparent cutout PNG*).
  - Wrap via `CanvasTexture` / UV mapping and pass through `twoTone()` so the asset adopts the scene's exact light and shadow hue.
- **Controlled Natural Albedos (`references/reports/textures.md`):**
  - Stone/brick: warm grey/beige/muted terracotta (`-35%` saturation from "storybook").
  - Ochre wood decks/planks: chroma `C* ~51–58` with near-black plank seams.
  - Iron/metal: dark and desaturated with crisp specular/rivet trim.

---

## 4. Exact Lighting Presets (`lights.ts` + `world.ts`) — 1:1 Ratios

Sun direction is **camera-relative and frozen per shot**. Pick the preset that matches the beat's mood:

| Preset | Sun Angle (`az / el`) | Key / Lit Multiplier | Shade / Shadow Hue | Sky & Fog | Screen Targets |
|---|---|---|---|---|---|
| **Daylight** | `az 75° / el 48°` | `lit [1.58, 1.50, 1.33]` | `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]` (cool tint **ONLY** in shade) | Sky `#3e7fd2 → #b8d0ec` (`1.28×` brighter at horizon); Fog = horizon (`25 → 300 m`); `uSat 1.08` | Median luma `~0.57`, non-ink p5 `~0.23`, lit `C* p90 ~55` |
| **Golden Hour** | `az 6° / el 7°` (backlit low sun) | `#FFB36B × 1.5` | **Violet-blue shadows** (facade `≈ #444380`, **NEVER brown**) | Sky `#ffc47c → #8a6f8a`, peach fog (`#efb489`) only past `50 m`, sun disc `#ffcf9e` + bloom | Warm rim + cool violet shade |
| **Night-Blue** | Back-left moon key | Cool silver-blue `#cde8ff` | Deep indigo-blue (`#25345c – #6c8cc7`) | Starry night sky + moon disc + HDR bloom, fog matching night horizon (`20 → 300 m`) | Crisp moonlight rim, readable silhouettes |
| **Warm Interior** | Window/lamp directional shafts | Warm golden pool `#ffd28a` | Cool slate/green room ambient | Soft interior atmospheric dust motes | Characters/floor visibly tint warm inside light pools |

---

## 5. Ink, Post-Processing, Foreground & Sight-Line Culling

- **World Ink (`ink.ts`):** `#030303–#0b0a0c`, `5.1 px` near (`6 m`) → `3.3 px` far (`90 m`) at `1080` wide; creases from `35°`, depth jumps from `1%`, fog tint `0.3` far only. **No** lines on wall/floor joins or the horizon.
- **Composer Order (`Bridge.tsx`, MSAA 4):** `InkPass` → `LensBlur.pre` → `LensBlur.main` → `BloomEffect(thr 1.0, int 0.5, 6 levels, rad 0.6)` → `ToneMappingEffect(NEUTRAL)` → `GradeEffect`. Film grain **OFF**. Scale all pixel parameters by `outputHeight / 1920`.
- **Foreground Framing (`FOREGROUND`):** Recognizable framing props (`10–25%` of a frame edge at `0.3–0.5×` focus distance) in `~1/3` of shots. **Never** closer than `2 m` to the lens (prevents blurry "green ball" blobs) and **never** blocking a face.
- **Sight-Line Ray Culling:** Cast rays along every shot's camera path in `build.ts`/`world.ts` and remove/hide any wall, tree, or prop intersecting the lens.

---

## 6. Pre-Render Verification Checklist

- [ ] Every visible surface uses HD Canvas2D (`paint.ts`) or `assets/` texture + `twoTone()` (signs unlit).
- [ ] Buildings have plinths, cornices, sills, overhangs, and chimneys; hero props have bands/rivets/trim.
- [ ] Kenney CC0 props are recolored by material name.
- [ ] Lighting preset matches exact `lit`/`shade`/`lift` ratios and shadow hue (never muddy brown or pure black).
- [ ] Sight-line culler clears every camera path; no prop sits `< 2 m` from a moving lens.
