# ONETAKE + CINEMATIC-SKILLS — Extracted Camera, Carry & Verification Knowledge

> **Sources Combined:**
> 1. `feitangyuan/onetake` (`SKILL.md`, `onetake-nocut-agent.md`, `lib/motion.js`, `looks/`, `references/`, `scripts/`, `templates/`)
> 2. `cinematic-skills-main` (`skills/shot-director/`, `skills/still-to-film/`)
> 3. `CAMERA_GLIDE_MASTER_SPEC.md` (`CinematicGlideCamera` + 4 anti-slideshow/anti-shake checks)

---

## 1. Core `onetake` Engineering Rules to Keep (And What to Override for Ricks Clips)

### KEEP From `onetake`
1. **Beat Boundary "Carry" Rule:** Every beat must physically grow out of or carry into the next beat (element transformation, scale zoom, Z-portal fly-through, or physical cause/chain reaction) instead of replacing one slide with another (`「PPT 式一个一个展示」`).
2. **Decoupled Camera Chase:** With a static camera a sequence feels dead; with a camera that chases, lags, leans, and settles onto what each beat frames, motion feels alive.
3. **Automated Continuity Oracle (`probe.py` / `frame_diff.py` / `verify_promo.py`):** Check frame boundaries, shot duration variance, shutter motion blur (`render.py` / stepped `window.__seek(t)`), and audio-word alignment (`vo_tools.py`).
4. **6 Measured Look Palettes (`looks/looks.json`) & Typography (`looks/fonts/`):** Reference-measured color palettes (`paper`, `dusk`, `tabletop`, `ultramarine`, `riso`, `ember`) and `3d.md` / `composition.md` / `rhythm.md` / `sound.md` guides.

### OVERRIDE for Ricks Clips (Crucial Difference!)
- **`onetake` pauses dead-still on UI text (`34%` dead-still in `motion-web`):** For Ricks Clips **narration**, NEVER park the camera at `0` velocity! Use `CAMERA_GLIDE_MASTER_SPEC.md`'s **`CinematicGlideCamera`** (`80%` linear + `20%` smoothstep, `t ∈ [0.08, 0.92]`) so the camera is already gliding on Frame 0 and still gliding on the final frame.
- **License Note:** `onetake` uses the **PolyForm Noncommercial 1.0.0** license (`onetake_skill/LICENSE`). Study and borrow its architectural verification patterns and math, while keeping commercial Ricks Clips renders in our own MIT-licensed Three.js/Remotion code (`CinematicGlideCamera`).

---

## 2. Core `shot-director` & `still-to-film` Rules Extracted (`cinematic-skills/`)

1. **6-Layer Shot Spec (`foundations.md`):** Every shot defines `(1) Subject & action, (2) Shot size, (3) Angle & height, (4) Lens & focus, (5) Camera move, (6) Pace & limits`.
2. **Look-Alike Move Discipline (`moves.md`):** Never confuse `pan` vs. `truck`, `tilt` vs. `pedestal`, or `zoom` vs. `dolly` (only mix zoom + dolly in opposite directions for a dolly-zoom).
3. **Vertical `9:16` Framing (`SKILL.md`):** In vertical `9:16`, **tilts, pedestals, cranes, and Z-depth glides** carry the frame cleanly while wide horizontal pans read narrow. Keep `Frame 0` as a composed poster frame (never open on black).
4. **3 Clocks & Time/Space (`time-and-space.md`):** Align screen cuts/peaks to the voice/music beat grid, maintain consistent screen direction, establish geography before action, and shrink shot lengths slightly toward the climax.
5. **Sealing Every Move (`instructions.md`):** Every move must specify a start, an end, a speed, and what stays still—never a vague `"pan right"`.

---

## 3. Contents Packaged Inside `onetake_extracted_skill.zip`

All folders and root files from `onetake` + previous continuity reports/specs:
- Root files: `.gitignore`, `LICENSE`, `README.md`, `SKILL.md`
- All `onetake` folders: `gallery/`, `lib/` (`motion.js`, `ui_kit.js`), `looks/` (`looks.json`, `fonts/*`), `references/` (`3d.md`, `composition.md`, `motion-library.md`, `product-demo.md`, `reference-deconstruction.md`, `rhythm.md`, `sound.md`), `scripts/` (`analyze_ref.py`, `frame_diff.py`, `gallery.py`, `look.py`, `probe.py`, `record_footage.py`, `render.py`, `sfx_palette.py`, `stills.py`, `test_motion.js`, `verify_promo.py`, `vo_tools.py`), `templates/`
- Previous continuity & camera specs: `onetake-nocut-agent.md`, `CAMERA_GLIDE_MASTER_SPEC.md`, `SPEC_CAMERA_AND_MOTION_GRAMMAR.md`, `ONETAKE_AND_CINEMATIC_KNOWLEDGE_EXTRACTED.md`
