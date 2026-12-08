# INSTRUCTIONS — `01_lights/` (Lighting & Contrast Oracle)

> **Used By:** **Agent 01** (Reference Oracle, Round 0) & **Agent 04** (Light, Color & Post-Grade)  
> **Strict Non-Interference:** Owns **lighting ratios, key direction, shadow hues, and dynamic range ONLY**. Never modifies geometry (`build.ts`), character rigs (`cast.ts`), or camera curves (`story.ts`).

---

## 1. Purpose of This Folder (PNGs + `lights_data.json`)

- **Why the 12 PNGs exist:** Visual proof of the exact **lit-to-shade contrast, window light pools, and cool shadow hues** in the reference videos.
- **Why `lights_data.json` exists:** Eliminates guessing. Contains exact measured luminance percentiles (`p2` through `p98`), `contrast_95_5`, `lit_shade_ratio`, `dynamic_range_stops`, `shadow_rgb`/`hex`, `lit_rgb`/`hex`, and `key_lr_bias` broken down **globally, per-mood, per-video, and per-frame** across `204` frames.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Read `lights_data.json → per_mood_stats` for the shot's mood (`daylight_or_bright`, `golden_or_warm_pool`, or `night_or_dark_interior`).
   - Lock `lights.ts` + `world.ts` to the exact measured preset (`Daylight`: `az 75 / el 48`, `lit [1.58,1.50,1.33]`, `shade [0.30,0.29,0.36]`, `lift [0.05,0.06,0.11]`; `Golden`: `az 6 / el 7`, `#FFB36B × 1.5`, `#444380` violet-blue shade; `Night`: `#cde8ff` key, `#25345c–#6c8cc7` shade).
2. **During Writing:**
   - Ensure **cool blue-violet shadows** (`shadow_rgb` blue channel > red channel; global median `[0.155, 0.109, 0.203]`).
   - Ensure **dynamic range** stays near `contrast_95_5` (`~8.13×` global median) without crushing `p5` below `0.05` or blowing out `p95` to pure white.
3. **After Writing (QA Check):**
   - Compare rendered stills side-by-side against the 12 PNGs in this folder. Reject if Golden Hour flattens into all-shade or if curved metal clips to pure white.

---

## 3. Preserve & Never Break

- Keep sun direction **camera-relative and frozen per shot**.
- Keep `InkPass → LensBlur → Bloom → NEUTRAL ToneMap → Grade` order intact and **film grain OFF**.
