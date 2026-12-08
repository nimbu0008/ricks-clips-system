# INSTRUCTIONS — `03_environment/` (3D World Density, DOF & Haze Oracle)

> **Used By:** **Agent 03** (Environment & World Detail) & **Agent 04** (DOF/Fog)  
> **Strict Non-Interference:** Owns **3D architectural density, horizon layering, DOF separation, and atmospheric haze ONLY**. Never modifies character rigs (`cast.ts`) or camera timing (`story.ts`).

---

## 1. Purpose of This Folder (PNGs + `environment_data.json`)

- **Why the 12 PNGs exist:** Visual benchmark for **how packed, detailed, and 3D-extruded** every world must look (recessed windows, shutters, cornices, street clutter, layered distant skylines/hills, and smooth background DOF).
- **Why `environment_data.json` exists:** Quantifies `edge_density` (`~0.0464` median), the **5-band vertical DOF sharpness profile** (`lap_bands_top_to_bot`), sharp hero vs. blurred background (`dof_ratio ≈ 6.42×`), and `haze_sat_drop`.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Read `environment_data.json → measured_reference_specs` (`cInf`: CU `12–16 px`, MS `10–12 px`, soft wide `5–7 px`, wide/aerial `0 px`; fog `25→300 m` day, `50→360 m` golden).
   - Plan 3D extruded geometry + `1024–2048 px` painted/AI textures with dark seams (or output an Asset Shopping List for complex hero surfaces).
2. **During Writing:**
   - **Never** ship plain cubes, flat painted windows, bare neon-green horizon gaps, or floating deformed prop ribs (share `deformPoint()`).
   - Populate mid-ground and background with storytelling clutter and distant silhouettes so `edge_density` matches `~0.046`.
3. **After Writing (QA Check):**
   - Compare rendered wide/medium frames against the 12 PNGs here; verify background blurs smoothly (`dof_ratio`) while hero subjects stay razor-sharp.
