# INSTRUCTIONS — `02_colors/` (Palette, Saturation & Sky Gradient Oracle)

> **Used By:** **Agent 01** (Reference Oracle, Round 0), **Agent 03** (Albedo Selection), & **Agent 04** (Sky/Grade)  
> **Strict Non-Interference:** Owns **color palettes, saturation ceilings (`C*`), warm/cool balance, and sky/horizon gradients ONLY**. Never alters 3D meshes, character joints, or camera motion.

---

## 1. Purpose of This Folder (PNGs + `colors_data.json`)

- **Why the 12 PNGs exist:** Show the exact **vibrant-yet-controlled** color harmony of the reference videos (saturated skies and accents balanced by muted stone/wood albedos).
- **Why `colors_data.json` exists:** Provides exact `sat_p10–p95` distributions, `warm_pct` vs. `cool_pct`, `sky_top_hex` vs. `sky_hor_hex`, `sky_hor_top_ratio`, and **6-color K-means `dominant_palette` hexes + area %** for every frame.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Check `colors_data.json → global_stats` (`sat_p50 ≈ 0.506`, `sat_p90 ≈ 0.782`, `sky_hor_top_ratio ≈ 1.38×`).
   - Pick building/prop albedos from the measured palettes: ochre wood `C* 51–58`, muted stone/brick `-35%` saturation vs. storybook, desaturated dark iron.
2. **During Writing:**
   - Build sky shaders so the **horizon is `~1.28–1.38×` brighter** than the sky zenith and fog matches the horizon color.
   - **Hard Bans:** Never use neon-green grass strips, neon-lemon walls, or lavender lit faces.
3. **After Writing (QA Check):**
   - Verify rendered frames hit rich saturation in accents/sky while keeping natural ground/wall albedos controlled, matching the 12 PNGs here.
