# SPEC: Color Separation, Surface Realism & Albedo Preservation

> **Target Consumers:** Agent 01 (`Reference Oracle`), Agent 03 (`Environment & Paint`), Agent 04 (`Light, Shaders & Grade`), Agent 11 (`Visual Logic & Readability`).  
> **Goal:** Permanently eliminate "purple/blue color soup," flat single-tone paper walls, plastic unshaded clouds, and low-contrast vehicle-vs-ground merging.

---

## 1. The 5-Layer Color & Value Separation Matrix

Every touching or overlapping pair in a frame **must** obey these minimum separation thresholds:

| Layer Pair | Mandatory Luminance Gap (`ΔL`) | Hue / Temperature Rule | Finish & Texture Rule |
| :--- | :--- | :--- | :--- |
| **Wall ↔ Floor** | `≥ 0.18` | Contrasting temperature or distinct hue family (e.g., sage/cream wall vs. warm slate floor) | Wall: multi-shade bricks/panels (`±10%` jitter). Floor: larger slab grid + subtle specular sheen + baseboard trim. |
| **Hero Vehicle ↔ Runway/Ground** | `≥ 0.35` (for light vehicles) | Bright neutral/warm painted metal vs. darker mineral concrete/asphalt | Vehicle: clean satin aluminum + top specular highlight band. Ground: rougher aggregate grain + tire skids + crisp painted markings. |
| **Midground Platform ↔ Background Horizon** | `≥ 0.15` | Background desaturates and shifts toward horizon sky hue via height-fog | Foreground/Midground crisp with micro-detail; Background soft, zero black ink (`NOINK`). |
| **2D Character ↔ Backdrop Wall** | `≥ 0.22` | Character face (`#fef9f6`) & outfit hue must never match wall hue | Protected dark plum ink (`#201628`) + directional rim light (`cardshade.ts`). |
| **Clouds ↔ Sky** | `≥ 0.12` (lit rim) | 3-tone cloud volume (warm lit top, neutral mid, cool lavender belly) | Multi-stop, variable-opacity sky gradient; never a flat 1-color cloud cutout. |

---

## 2. Albedo Preservation Under Mood Lighting (Fixing the Purple Wash)

The `#1` shader bug causing color soup is allowing `uShadeCol` and `uShadowLift` to overwrite local material albedo at `100%` strength. Agent 04 **must** enforce these shader rules in `shade.ts`, `lights.ts`, and `grade.ts`:

1. **Cap Global Shadow-Tint Strength:**
   - Never replace a shaded surface's color with pure `#444380` or `#25345c`.
   - Blend the shadow tint multiplicatively while preserving local hue:
     ```glsl
     // Preserve 65-70% of local material albedo; tint only the shadow falloff
     vec3 preservedShadow = mix(albedo * 0.52, albedo * uShadeCol, 0.32);
     ```
2. **Protect White & Warm Albedos (Airplanes, Wood, Cream Walls, Signage):**
   - In `day` and `golden` presets, white painted aluminum (`#f4f6f9`) in shadow must read as **cool off-white / light silver-blue (`luma ≥ 0.58`)**, never dark lavender-purple (`luma ~0.35`).
   - In `night` / `storm` presets, use **lighter, breathable ambient fill** (`hemiI ≥ 0.55`) and **variable-opacity mood tinting** so wooden hulls stay brown, red/yellow hazard stripes stay punchy, and white fuselages stay unmistakably white.
3. **Material Finish Separation (Metal vs. Concrete):**
   - **Painted Aircraft Metal:** Add a tight directional Fresnel/specular highlight band (`pow(ndh, 36.0) * 0.35`) along the upper fuselage spine so it reads as glossy/satin painted metal.
   - **Runway Concrete / Asphalt:** Keep base albedo darker (`#383e48` to `#4a505c`), add per-slab value jitter, and restrict specular sheen to **tire-rubber tracks and wet puddles** so the runway reads as real mineral concrete.

---

## 3. Procedural Surface Recipes (`paint.ts` — Agent 03)

Every texture generated in `paint.ts` must follow these **Per-Block / Per-Tile Variation** recipes:

### A. Multi-Shade Architectural Walls (Brick, Tile, Corrugated Hangar Panels)
* Divide wall into discrete bricks/tiles/panels.
* For each individual block `(col, row)`, compute a deterministic hash `h = hash21(col, row)` and apply:
  * **Luminance jitter:** `±8% to ±14%` (e.g., 3–4 distinct shades of sage-green, warm concrete, or industrial grey-blue).
  * **Subtle hue shift:** `±4° to ±6°`.
* Draw crisp `2–3 px` recessed mortar/panel seams (`18%` darker than local block) and a soft vertical grime/AO gradient (`15%` darker near the bottom `12%` of the wall).

### B. Weathered Concrete Runway Slabs
* Base color: Charcoal-slate mineral concrete (`#3b414c`), **not** flat blue or purple.
* Draw concrete expansion-joint grid (`2048×2048`) with **per-slab tonal variation (`±7%`)** so adjacent slabs subtly catch light differently.
* Layer fine aggregate speckle noise (`alpha 0.08`), dark rubber tire-skid streaks along the centerline, subtle hairline cracks, and crisp high-contrast painted markings (`#f4f6f8` white `27L` & dashes, `#f5b82e` hazard stripes).

### C. 3-Tone Volumetric Clouds (`NOINK`)
* Never fill a cloud path with a single flat `#ffffff` or `#fff2d6`.
* Paint every cloud in **3 clipped layers**:
  1. **Base shadow belly:** Soft cool lavender-grey or muted peach-violet (`bottom 35%`).
  2. **Mid-body:** Warm cream/white (`center`).
  3. **Sunlit top rim:** Bright crisp white/gold highlight (`top 20%` facing `sunDir`).

### D. Layered Grass, Soil & Coastal Terrain
* Grass: Base mid-green + scattered darker shadow tufts + lighter sunlit blade clusters (`3` value tiers).
* Distant Hills/Mountains (`NOINK`): Smooth noise-displaced ridges tinted toward horizon haze—never spotted swamp blobs or high-contrast foreground textures.

---

## 4. Pre-Validated Scene Palettes (Approved vs. Banned)

| Scene Mood | Approved 60% / 30% / 10% Palette | BANNED Color-Soup Pairing |
| :--- | :--- | :--- |
| **Daylight Runway** | **60%** luminous sky blue (`#6ea8e5 → #cfe6fa`) + dark mineral concrete (`#3c424d`) • **30%** crisp white fuselage (`#f4f6fa`) + warm sunlit EMAS concrete (`#d9d4c7`) • **10%** safety yellow (`#f5b82e`) & orange cones (`#ff5a26`). | Grey-blue plane + grey-blue runway + dark green-blue hill + glowing yellow night windows. |
| **Hangar / Office Interior** | **60%** multi-shade sage/warm-grey paneled wall (`#6d8278` / `#7d8a96` with `±12%` per-panel jitter) • **30%** darker warm-slate concrete floor (`#3a404a`) + warm golden lamp pool (`#ffd082`) • **10%** red/amber tool chests & signage (`#e04836`). | Flat navy-blue wall + identical flat navy-blue floor + identical navy-blue ladder. |
| **Golden Sunset** | **60%** multi-stop peach-gold-to-indigo sky (`#4b568a → #f29f6d → #ffe1a8`) + warm-lit concrete (`#4c4852`) • **30%** crisp cream-lit white fuselage (`#fff5e8`) with soft cool-slate shadow (`#7c82a3`) • **10%** glowing sun rim & amber hazard stripes (`#ffaa33`). | Flat solid orange sky + flat white sticker cloud + identical lavender-purple plane and runway. |
| **Night Storm** | **60%** deep indigo sky/wet tarmac (`#1e2c4f`) with bright specular puddles • **30%** readable white/silver fuselage (`#cdd8eb`) + warm golden landing-light beams (`#ffdca0`) • **10%** hot amber/red runway beacons (`#ff8c2b`, `#ff3328`) with vertical reflection streaks. | 100% monochrome dark purple/navy wash where plane, ground, and beacons have zero local color contrast. |
