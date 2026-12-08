# INSTRUCTIONS — `07_materials_and_surface_finish/` (Texture Scale, Seams & Specular Oracle)

> **Used By:** **Agent 03** (`paint.ts` / `build.ts` / `assets/`) & **Agent 04** (`shade.ts`)  
> **Strict Non-Interference:** Owns **surface micro-texture variance, plank/brick seam scale, and matte-vs-specular glint balance ONLY**.

---

## 1. Purpose of This Folder (PNGs + `materials_data.json`)

- **Why the 12 PNGs exist:** Demonstrate the exact **hand-painted micro-grain, plank/brick seam frequency, and subtle specular glints** (on water, metal, leather, glass) that prevent 3D geometry from looking like plastic toys.
- **Why `materials_data.json` exists:** Measures `micro_texture_var` (interior surface texture energy outside ink edges), `specular_glint_pct`, and `edge_density` across all 204 frames.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Read `materials_data.json → global_stats` & `measured_reference_specs` (`1024–2048 px` Canvas2D or AI-generated PNG textures).
2. **During Writing:**
   - Paint **dark-tint seams** into every wood plank, stone course, brick wall, tarmac slab, and metal fuselage panel.
   - Keep `twoTone()` cel highlights controlled so specular glints stay tiny (`specular_glint_pct`) and **never** clip into huge pure-white patches.
3. **After Writing (QA Check):**
   - Compare close-up prop/wall surfaces against the 12 PNGs here; reject any flat solid-color box or blurry procedural noise.
