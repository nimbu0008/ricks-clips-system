# VISUAL_BRIEF.md — Round 0 (Agent 01: Reference & Visual Oracle)

## Matched Reference Frames (Agent 08 SBS)
1. `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\short02_0180.jpg` (Character proportions, plum ink taper, lavender crescent, bold comic eyes)
2. `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\short05_0060.jpg` (3D architectural seams, violet-blue & night-blue shadow hues, world ink crispness)

## 3-Mode Lighting & Camera Targets
- **Daylight (`0.0–9.0 s`, f 0–270):** `az 75° / el 48°`, `lit [1.58, 1.50, 1.33]`, `shade [0.30, 0.29, 0.36]`, `lift [0.05, 0.06, 0.11]`, sky `#3e7fd2 → #b8d0ec`.
- **Golden Hour (`9.0–17.5 s`, f 270–525):** `az 6° / el 7°`, `lit [1.45, 0.68, 0.25]`, `#444380` violet-blue shade, peach fog `#efb489` past `50 m`, sun disc + HDR bloom.
- **Night-Blue (`17.5–20.0 s`, f 525–600):** Moonlit `az 12° / el 28°`, `lit [0.42, 0.56, 0.88]`, `#25345c` deep night-blue shade, `#cde8ff` inner moonlit rim, starry night sky `#0d1833 → #2c4478`.
- **Characters:** `superellipsePts()` (`nTop 1.70, nBot 2.26, egg -0.125, asym ±0.10, 1% wobble`), `3.1×` tapered `#241726` plum ink, `#fef9f6 → #e8e2f2` lavender crescent, `x = ±0.062, y = 0.82` tucked legs, `facing: "right34" | "left34" | "front"`.
- **DOF:** `0 px` wide/crane, `12 px` object-follow drop, `15 px` shocked scholar CU.
