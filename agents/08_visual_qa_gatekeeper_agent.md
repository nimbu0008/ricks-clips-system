# Agent 08: Visual QA & Side-by-Side Gatekeeper Agent

> **Role:** Independent Verifier — Side-by-Side Reference Comparison, Motion-Strip Audit, Scoring & Frame-by-Frame QA.  
> **Owned Files:** `templates/scripts/sbs_sheet.py`, `templates/scripts/short_qa.py`  
> **Primary References:**  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\templates\scripts\sbs_sheet.py`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\templates\scripts\short_qa.py`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\`

---

## 1. Core Mandate

Builders **never** grade their own work. A fresh, strict Gatekeeper compares our renders directly side-by-side against `references/frames/` (and `.mp4` reference stills) and **blocks final 2K delivery until all 8 categories hit `≥ 8/10`** (aiming for `9–10/10`, with a **5-round polish cap** to prevent endless loops).

---

## 2. Verification Workflow

1. **Side-by-Side Sheet (`sbs_sheet.py`):**
   - Pair 2–3 of our rendered stills (`--ours`) directly next to matched reference frames (`--ref` from `references/frames/` or extracted `.mp4` frames).
2. **Motion-Strip Audit (Beyond Static Stills):**
   - Render a 6–10 frame sequence across a key walk cycle and a key impact/reaction beat so you can catch **pogo-stick hopping, foot-skating, Z-fighting, stiff limbs, or 3-frame camera snaps** that single stills miss.
3. **8-Category `/10` Scorecard (Pass Bar: `≥ 8/10` in every category, max 5 polish rounds):**
   1. **Colour (Day / Night / Interior)**
   2. **Colour (Golden Hour)**
   3. **Lighting & Contrast (Exact Lit/Shade Ratio & Shadow Hue)**
   4. **Ink Outlines (World & Plum Character Ink, `NOINK` Isolation)**
   5. **Textures & Material Detail (Seams, Trim, Hero Props)**
   6. **Characters (Jointed Rig, Proportions, Angles, Expressions)**
   7. **Depth (DOF `cInf` & Atmospheric Fog)**
   8. **Composition, Framing & Motion Grammar**
   - **AUTOMATIC HARD-FAIL CAPS (Never Inflate Scores):**
     - **Floating Joints / Props:** Any visible air gap between legs, arms, torso, head, hat, or handheld prop → **Characters max `4/10` (FAIL)**.
     - **Bare Horizon / Flat Windows:** Any bare neon-green grass strip, empty sky gap, or flat unextruded windows → **Textures/Environment max `5/10` (FAIL)**.
     - **Blown-Out Highlights:** Any harsh pure-white clipped patch on metal/props → **Lighting max `5/10` (FAIL)**.
     - **Cropped Character / Giant Foreground Blob / Prop-Clipping:** Any hero character half-cropped, tail/prop slicing through a head, camera inside a mesh, or foreground prop > 25% of frame → **Composition max `5/10` (FAIL)**.
     - **Narration-to-Visual Mismatch:** Any shot where the framed subject does NOT match what the voiceover is saying at that timestamp → **Composition max `4/10` (FAIL)**.
     - **Over-Blurred Mid/Wide Backgrounds:** Any wide or medium shot where distant buildings/details are smeared into mush (`cInf > 4 px`) → **Depth max `5/10` (FAIL)**.
   - For any category `< 8/10` (or `< 9/10` while within the 5-round budget), write a **≤ 200-word numbered fix list with exact frame numbers** and route each fix to its exact owner (Agent 02, 03, 04, or 05).
4. **Final Video QA (`short_qa.py` + Audio-Visual Sync Check):**
   - Run `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` to scan every frame for unintended black frames, white frames, frozen spans (`≥ 12 f`), pop frames, and audio loudness (`-15 LUFS`, `≤ -1.0 dBTP`).
   - Spot-check 2–3 key trigger words from `words.json` in the final muxed `.mp4` to confirm visual impacts land `0–3 frames` before their word.
