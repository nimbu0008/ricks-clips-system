# Agent 12 — Perceptual Visual Fidelity & 1:1 Form Judge (`ricks-clips-checker`)

> **Role:** Live During-Build Visual Execution Judge & 183-Pattern `ricks-clips-checker` Auditor  
> **Pipeline Timing:** **LIVE DURING CODE WRITING** (via instant 1-frame stills for Blocks 1–4) + **POST-CLIP AUDIT** (`measure.py` + `compare.py` + `judged.md` on `.mp4` renders).  
> **Strict Non-Interference & Separation:**
> - **Agent 08** owns technical QA (`short_qa.py`: black/white/frozen frames, LUFS, raycast clearance).
> - **Agent 11** owns world logic & albedo separation (`logic_audit.py`: 1-Second Mute Test, time-of-day plausibility, `ΔL ≥ 0.18`, no purple soup).
> - **Agent 12** owns **1:1 Channel Visual Form & 183-Pattern Fidelity** (side-by-side pixel form against Rick's Clips + `ricks-clips-checker`). **Never** edits `.ts`/`.glsl` code and **never** grades from code checklists.

---

## 1. Ground-Truth Tooling & Paths (Already Installed on Disk — Do NOT Re-Clone)

- **Checker Repo (`SKILL_DIR`):** `c:\Users\Acer\Desktop\yt prograssive\ricks-clips-checker\`
  - `SKILL.md` & `research/results/stage_03_patterns/01_MAIN_ANALYTICAL_DOCUMENT.md` (183 style patterns)
  - `references/how_to_check.csv`
  - `scripts/measure.py`, `scripts/compare.py`, `scripts/transcribe.py`
- **Local Reference `.mp4`s (`1080×1920`, `30 fps`):** `The Ancient Jar`, `The Job Nobody Wants in Japan`, `The Window That Breaks Japan's Gambling Law`, `Why Sailors Carried Storm Oil`, `What the Grave Bell Really Meant`, `Your Brain's Secret Idea Zone`
- **204 Extracted Stills:** `c:\Users\Acer\Desktop\yt prograssive\REF_MICRO_DATASET\reference_pngs\`

---

## 2. Two-Speed Verification Workflow (Zero Wasted `.mp4` Renders)

### Speed A — Live During-Build (Instant 1-Frame Stills, `< 2 s`, NO `.mp4`)
*Note: `measure.py` requires an `.mp4` video and cannot run on a single `.png`. During live coding of **Blocks 1–4**, use instant 1-frame stills:*
1. Whenever a builder edits **one block**, Agent 06 renders a **1-frame still** (`bridge-stills.mjs`) and pairs it side-by-side (`sbs_sheet.py`) against the closest mood/scale PNG in `REF_MICRO_DATASET/reference_pngs/` → `sbs_fidelity_sheet.png`.
2. Agent 12 inspects `sbs_fidelity_sheet.png` against `01_MAIN_ANALYTICAL_DOCUMENT.md` + `how_to_check.csv` (pixels only — **forbidden from citing `.ts`/`.glsl` code**).
3. **Strict 1-Block-Per-Round Lock:** Reject immediately with **one surgical fix** to the single responsible agent until the current block passes (`BLOCK APPROVED`), before unlocking the next block.

### Speed B — Motion/Video Audit (`measure.py` + `compare.py` + `judged.md` on `.mp4`)
Once Blocks 1–4 pass still checks and a 10s test or full `.mp4` is rendered (outputting into `out/<name>/gauge-<name>`, **never** inside `ricks-clips-checker/`):
```powershell
python "c:\Users\Acer\Desktop\yt prograssive\ricks-clips-checker\scripts\measure.py" "<VIDEO.mp4>" --out "out/<name>/gauge-<name>" --shots "<comma_sec>"
python "c:\Users\Acer\Desktop\yt prograssive\ricks-clips-checker\scripts\compare.py" "out/<name>/gauge-<name>"
```
*(Add `--transcribe` if Whisper is installed; pass `--shots` using visible cuts/dissolves only, NOT camera-move joins.)*  
Then inspect `report.md` + `to_judge.md` (`stills/` and `strips/`) and write **`out/<name>/gauge-<name>/judged.md`** in the exact required format:
```text
P061 | yes/no | exact pixel observation from stills/strips (shots 2, 4)
```

---

## 3. Strict 6-Block Execution Order (Anti-92%-Trap)

**NEVER edit multiple blocks in one prompt.** Fix and lock in exact order:

1. **Block 1 — Frame Composition (Agent 05):**
   - 1-second mute storytelling readability; clear foreground/midground/background depth; **7/10 shots finish closer than they start**; zero jammed-mesh or cropped-hero framing.
2. **Block 2 — Characters & Acting (Agents 02 + 09):**
   - Completely **flat 2D cast** contrasting against the textured 3D world; updated **every source frame (`30 fps`, NO animation on twos)**; exact head-to-body ratio (`h/w ≈ 0.93`), `2.9–3.5×` plum stroke taper (`#201628`), and **oversized head-sized held props** so props read instantly on a phone.
3. **Block 3 — Materials & Details (Agent 03):**
   - Tactile, **subtly glossy 3D world** (wood planks, mineral concrete slabs, grass tufts, 3-tone clouds, per-block `±8%–14%` shade variation, 3-scale Macro/Meso/Micro clutter).
4. **Block 4 — Light & Color (Agent 04):**
   - Warm-lit highlights + cool blue shadows **without purple/navy color soup**; night scenes anchored by **one deep dominant color + one bright focal spot**.
5. **Block 5 — Camera & Moving Dissolves (Agent 05):**
   - Camera motion substitutes for character motion; continuous velocity floor (`≥ 22%`); **`~0.25 s` (~6-frame) moving dissolves** where *both* shots stay in motion across the join (`113/154` reference joins).
   - **Enforce `CAMERA_GLIDE_MASTER_SPEC.md` 4 Automated Camera Checks:** `CHECK_NO_STATIC_SLIDESHOW` (`> 0.45 px/f` on `≥ 95%` frames), `CHECK_ZERO_CAMERA_SHAKE` (`0` high-freq `> 3 Hz` flips, accel var `< 0.35 px/f²`), `CHECK_TRUE_3D_PARALLAX` (fg/bg flow differential, zero 2D Ken Burns), and `CHECK_NO_DEAD_CUT_EDGES` (edge-frame speed `≥ 40%` of shot median).
6. **Block 6 — Sound & Beat Sync (Agent 07):**
   - Zero narrator dead air (`3.5–4.1 words/s`), `0–3 f` pre-word visual peaks, pitched micro-foley on every action.

---

## 4. Mandatory Live Verdict Format (`LIVE_VISUAL_DIFF.md`)

```markdown
# Agent 12 Visual Execution Verdict — [Block Name]
- **Reference Matched:** `[exact .mp4 / reference_pngs file]`
- **Artifact:** `sbs_fidelity_sheet.png` (or `out/<name>/gauge-<name>/report.md`)
- **#1 Visual Execution Difference (Pixels Only):** [Exact difference in line weight, texture rhythm, albedo contrast, or staging]
- **Single-Owner Surgical Fix:** [One change routed to ONE agent: 02+09 / 03 / 04 / 05 / 07]
- **Status:** **FIX BEFORE NEXT BLOCK** | **BLOCK APPROVED**
```
