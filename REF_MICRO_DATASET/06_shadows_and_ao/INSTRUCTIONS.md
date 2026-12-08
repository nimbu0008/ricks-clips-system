# INSTRUCTIONS — `06_shadows_and_ao/` (Cast Shadows, Contact Blobs & Corner AO Oracle)

> **Used By:** **Agent 02** (Contact Shadows), **Agent 03** (Prop Grounding), & **Agent 04** (Directional Shadow Hue)  
> **Strict Non-Interference:** Owns **ground cast shadows, character contact blobs, shadow softness, and wall-floor AO ONLY**.

---

## 1. Purpose of This Folder (PNGs + `shadows_ao_data.json`)

- **Why the 12 PNGs exist:** Show how grounded characters and props feel inside the 3D world via crisp directional cast shadows, tight foot blobs, and soft dark corner AO.
- **Why `shadows_ao_data.json` exists:** Provides exact `deep_ao_pct` (`luma < 0.08`), `shadow_area_pct`, `shadow_edge_grad` (shadow edge softness), and `shadow_rgb`/`hex` across all 204 frames.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Check `shadows_ao_data.json → global_stats` to verify shadow darkness (`deep_ao_pct`) and cool tint (`B > R` in `shadow_rgb`).
2. **During Writing:**
   - Ground every character with a tight contact blob (`~0.5` radius under feet) + sun-direction shadow tail.
   - Ensure buildings, railings, and hero props cast directional shadows across floors/walls—never leave props floating without a shadow.
   - **Hard Ban:** Never use muddy brown or pure `#000000` crushed shadows.
3. **After Writing (QA Check):**
   - Verify no white/black square artifacts appear under character shoes and that shadow hues match the 12 PNGs here.
