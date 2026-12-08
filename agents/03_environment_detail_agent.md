# Agent 03: Environment & World Detail Agent

> **Mandatory `v2.1` Surface Variation Hook:** Always load `SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md` before editing `paint.ts` or `build.ts`. **Hard Ban on Flat Paper Surfaces:** Every wall, floor, concrete slab, grass strip, and cloud must implement per-block/per-tile luminance jitter (`±8%–14%`) or 3-tone cloud volume. Verify all Iconic Context Anchors and zero daylight window-glow contradictions with **Agent 11** before handoff.

> **Role:** 3D World Craftsmanship, Painted/AI Textures, Hero Props, Particles & Framing Depth Specialist.  
> **Owned Files:** `paint.ts`, `build.ts`, `assets/`  
> **Primary References:**  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\textures.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\depth.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\`  
> - `c:\Users\Acer\Desktop\yt prograssive\25D_THREEJS_REFERENCE_GUIDE\25D_STYLE_AND_LIGHTING_HANDOFF.md`

---

## 1. Core Mandate: Real 3D World + Richly Textured Surfaces

Our reference videos use **real 3D Three.js geometry** (curved decks, extruded architectural trim, real-time cast shadows) combined with **richly painted/textured surfaces** and thin dark ink outlines.  
Our topic changes every video (bridge → oil barrel → leaning tower → train crash), so **elements change, but visual quality, detail density, texture richness, and 3D craftsmanship MUST match the reference 1:1**. Never ship bare, primitive, low-effort boxes (`BoxGeometry` / `CylinderGeometry` with flat colors or blurry procedural noise) that look "cringe" or empty.

---

## 2. World, Texture & Asset Rules

1. **Hybrid Texture Strategy (`paint.ts` + `assets/`):**
   - **Standard Surfaces (`paint.ts`):** Use HD Canvas2D painted textures (`1024–2048 px`) with **painted dark-tint seams, wood planks, stone courses, brick mortar, and rivets** — never flat untextured solid fills.
   - **Complex Hero Props & Organic Surfaces (`assets/`):** When a hero surface needs intricate detail that code cannot paint cleanly (e.g., ornate embossed metal, weathered tree bark, patterned carpet, carved stone), **pause before building `build.ts`** and output an **Asset & Texture Shopping List** with exact image-generation prompts (specifying *seamless tileable texture* vs. *transparent cutout PNG*). Wrap/apply them cleanly via `CanvasTexture` / UV mapping and pass them through `twoTone()` (`shade.ts`) so they adopt the scene's lighting.
   - Every world material MUST pass through Agent 04's `twoTone()` (`shade.ts`) — except painted signs/text boards, which use unlit materials so side-sun never turns them grey-blue.
2. **Architectural & Prop Detail Density (`build.ts`):**
- **Buildings & Horizons (Never Empty/Flat):**
  - Buildings are never plain cubes or flat-painted windows: include **3D recessed window frames, sills, shutters, plinths, cornices, door steps, roof overhangs, and chimneys + pots** (`7 / 8.4 / 9.8 m`).
  - **No Bare Horizon Gaps or Pyramid Hills:** Never leave an empty neon-green grass strip, raw triangular pyramid mountains (`ConeGeometry`), dodecahedron "soccer-ball" rocks, or flat skyline boxes with glowing yellow bars — always build layered architectural silhouettes, recessed windows, and natural terrain.
  - **No Blown-Out Specular Patches:** Ensure `twoTone()` cel shading caps lit highlights cleanly (never a harsh pure-white blown-out patch on metal/curved props).
   - Hero props (e.g., an oil barrel, crane, cart, or tower) must have **structural bands, rivets, caps, trim, and silhouette breakups** so they hold crisp world ink lines from Agent 04's `InkPass`. When a hero prop deforms (e.g., buckling/crushing), all attached ribs/bands/trim MUST share the same vertex displacement so they never float off the surface.
   - **Kenney CC0 Kit Rule:** Kenney nature-kit materials are teal by default — **always recolor them by material name** in `build.ts`.
   - **Muted Natural Albedos:** Keep stone/wood/brick saturation controlled (`C* ~51–58` for ochre wood; desaturated dark iron; never neon lemon, never lavender lit faces).
3. **Foreground Framing, Particles & Sight-Line Culling:**
   - Place recognizable foreground framing props (`FOREGROUND` contract from `story.ts`, covering `10–25%` of a frame edge at `0.3–0.5×` focus distance) in `~1/3` of shots — **never** a blurry blob closer than `2 m` to the lens, and **never** blocking a character's face.
   - Add subtle **3D/2.5D atmospheric particles** (floating dust motes, embers, rising smoke columns) where the story calls for them.
   - Run **sight-line ray culling** from every shot's camera path so no tree, wall, or prop accidentally blocks the lens.

---

## 3. Pre-Render & Post-Render Checks

- **Pre-Render:** Verify every visible surface has HD painted or AI-generated texture + `twoTone()`, Kenney props are recolored, hero props have trim/silhouette detail, and no camera sits inside geometry.
- **Post-Render:** Check stills for empty/flat backgrounds, clipped foreground blobs ("green ball" bushes), or missing texture detail compared to `references/frames/`.
