# VISUAL_BRIEF.md — Round 0 (Agent 01: Reference & Visual Oracle)

## Matched Reference Frames (for Agent 08 SBS Verification)
1. `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\short02_0180.jpg` (Character proportions, plum ink weight, sweat/reaction clarity, grounded shadows)
2. `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\short05_0060.jpg` (Outdoor building seams, violet-blue shadow tint `#444380`, concrete/cobble cracks, world ink crispness)

## Exact Numerical Visual Targets
- **Daylight (`0.0–3.5 s`, f 0–105):** Sun `az 75° / el 48°`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`, sky `#3e7fd2 → #b8d0ec`, median luma `~0.57`, non-ink p5 `~0.23`, `C* p90 ~55`.
- **Golden Hour (`3.5–10.0 s`, f 105–300):** Backlit `az 6° / el 7°`, key `#FFB36B × 1.5`, **violet-blue shadows (`#444380`, never brown)**, sky `#ffc47c → #8a6f8a`, peach fog `#efb489` past `50 m`, sun disc `#ffcf9e` + HDR bloom.
- **World Ink (`ink.ts`):** `#030303–#0b0a0c`, `5.1 px` near → `3.3 px` far (`1080p`), depth jump `≥ 1%`, crease `≥ 35°`.
- **Character Rig (`SPEC_CHARACTER_RIG_AND_FX.md`):** Jointed `CharacterRoot` (`3.5 HH`, bean head `h/w 0.935`, plum ink `#241726` on `NOINK`, eyes `0.26 W`, no blush/catchlights, `cardShade` + inner-only golden rim, cap `3f` lag, 4f blink).
- **DOF (`lensblur.ts`):** `cInf = 0` on wide setup (`f 0–55`), `cInf = 10` on golden escalation (`f 105–205`), `cInf = 14 px` on payoff CU (`f 205–300`).
- **Camera (`SPEC_CAMERA_AND_MOTION_GRAMMAR.md`):** `smootherstep` `24 f` glides, `0.25%/f` creeping push-ins (zero static holds), `4°` roll on escalation, `7f` `KICKS` at `f = 219` (`0–3 f` before `"crushed"` at `7.366 s` = `f 221`).
