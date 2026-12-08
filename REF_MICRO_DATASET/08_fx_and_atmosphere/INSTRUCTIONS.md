# INSTRUCTIONS — `08_fx_and_atmosphere/` (Bloom, Haze & 2D Cartoon FX Oracle)

> **Used By:** **Agent 02** (2D FX Cards on `NOINK`), **Agent 03** (Atmospheric Particles), & **Agent 04** (Bloom/Fog)  
> **Strict Non-Interference:** Owns **HDR bloom thresholds, soft glow halos, atmospheric haze, dust/embers/rain, and 2D cartoon FX sprites ONLY**.

---

## 1. Purpose of This Folder (PNGs + `fx_atmosphere_data.json`)

- **Why the 12 PNGs exist:** Show how subtle **HDR window/sun bloom, soft glow halos, dust motes, rain, and 2D cartoon FX** (sweat drops, speed lines, dust puffs, impact stars) bring scenes to life without washing out the frame.
- **Why `fx_atmosphere_data.json` exists:** Quantifies `bloom_92_pct` (`~0.67%` median), `bloom_96_pct`, `halo_80_92_pct`, and `haze_sat_drop`, plus exact bloom parameters (`threshold 1.0`, `intensity 0.5`, `6 levels`, `radius 0.6`, `film_grain OFF`).

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Lock `BloomEffect` to `threshold = 1.0` so **only** HDR emissives (sun disc, lamps, neon/window shafts) bloom—never regular sunlit walls or characters.
2. **During Writing:**
   - Place all 2D cartoon FX (`sweat_drop`, `speed_lines`, `dust_puff`, `impact_stars`, `sparkles`, `splash`) on the `NOINK` layer and time them `0–3 frames` before their trigger word.
   - Never use opaque white discs that block hero props.
3. **After Writing (QA Check):**
   - Verify bloom stays tight (`~0.5–1.5%` of frame area) and film grain remains **OFF**.
