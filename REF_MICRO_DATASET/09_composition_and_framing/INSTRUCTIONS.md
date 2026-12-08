# INSTRUCTIONS — `09_composition_and_framing/` (Rule of Thirds, Foreground & Eye-Line Oracle)

> **Used By:** **Agent 05** (`story.ts` `CAMS` & `FOREGROUND`) & **Agent 08** (QA Composition Score)  
> **Strict Non-Interference:** Owns **9:16 vertical framing, rule-of-thirds balance, foreground edge props, and camera height clearances ONLY**.

---

## 1. Purpose of This Folder (PNGs + `composition_data.json`)

- **Why the 12 PNGs exist:** Show exact vertical `9:16` framing of Wide, Medium, and Close-Up shots—where characters sit, how foreground props frame the edges, and why no hero character is ever cropped.
- **Why `composition_data.json` exists:** Measures `thirds_edge_density` (`top`, `mid`, `bot`), `fg_edge_occupancy` (`left_15pct`, `right_15pct`), and `subject_com_pct` `(x, y)` across all 204 frames.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Read `composition_data.json → measured_reference_specs`: `FOREGROUND` props in `~1/3` of shots (`10–25%` edge coverage, `0.3–0.5×` focus distance, **`≥ 2.0 m` from lens**).
   - Set camera `~2.5 m` up near railings so rails cross **legs**, never torsos or faces.
2. **During Writing:**
   - Keep full hero characters cleanly inside `9:16` (zero cropped arms/hats) and never place a giant blurry foreground prop covering character legs.
3. **After Writing (QA Check):**
   - Compare test stills against the 12 PNGs here; enforce Agent 08's `Composition max 5/10 (FAIL)` cap on any cropped hero or giant foreground blob.
