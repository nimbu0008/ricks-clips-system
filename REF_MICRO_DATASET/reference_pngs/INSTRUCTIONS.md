# INSTRUCTIONS — `reference_pngs/` (Master 204-Frame Visual Bank)

> **Used By:** **Agent 01** (Reference Oracle) & **Agent 08** (Visual QA Gatekeeper)  
> **Strict Non-Interference:** **READ-ONLY visual archive.** Never delete, overwrite, or modify these `204` PNGs during production runs.

---

## 1. What This Folder Is & How It Connects to the `.json` Files

- **What's inside:** `204` crisp `540×960` PNG frames (`34` evenly spaced frames per video across all 6 reference `.mp4`s: `idea_zone`, `storm_oil`, `grave_bell`, `gambling_law`, `japan_job`, `ancient_jar`).
- **How the PNGs and `.json` files work together:**
  - Every `*_data.json` file in folders `01`–`04` and `06`–`09` references exact filenames in this folder (`"file": "gambling_law_f0450.png"`).
  - **For Builders (Agents 02–05):** Read the **`.json` numbers** (`global_stats`, `per_mood_stats`, `measured_reference_specs`) to write exact code without guessing, and look at the top-ranked PNGs in `01`–`09` to match the visual feel.
  - **For QA (Agent 08):** Pick `2–3` matching mood/shot PNGs from here (or `01`–`09`) to feed into `sbs_sheet.py` (`--ref`) when grading our rendered stills.

---

## 2. Preserve & Never Break

- Keep all `204` filenames (`<video>_f<frame>.png`) unchanged so every `all_frames` entry in `01`–`09` `.json` files remains 100% valid.
