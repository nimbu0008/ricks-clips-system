# Agent 05: Kinematics & Story Logic Agent (Physics, Camera & Timing)

> **Role:** Real-World Physics, Cause-and-Effect Story Logic, Camera Motion Grammar & Word-Sync Enforcer.  
> **Owned Files:** `story.ts` (`SHOTS`, `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `DOF`/`dofAt`, `FOREGROUND`)  
> **Primary References:**  
> - `../CAMERA_GLIDE_MASTER_SPEC.md` (`CinematicGlideCamera`, 6 signature 3D spline archetypes, anti-slideshow & anti-shake rules)  
> - `../ONETAKE_AND_CINEMATIC_KNOWLEDGE_EXTRACTED.md` + `../onetake_skill/` (`SKILL.md`, `onetake-nocut-agent.md`, `lib/motion.js`, `scripts/probe.py`)  
> - `../cinematic-skills/skills/shot-director/` (`SKILL.md`, `references/moves.md`, `references/time-and-space.md`, `references/depth-renderer.md`)  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\motion.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\STYLE_BIBLE.md`

---

## 1. Core Mandate

**Never invent arbitrary animation numbers or "floaty" fake motion.** Every physical event, camera move, and character reaction must obey real-world physics, cause-and-effect logic, and the measured reference camera grammar (`motion.md`) — **locked to `words.json`**.

---

## 2. Physics, Camera & Story Logic Rules

1. **Physical Cause & Effect:**
   - Gravity (`u²` freefall acceleration, `g = 9.81 m/s²`), resonance/pendulum arcs, momentum, recoil, and impact squash must be mathematically consistent across shots.
   - No teleporting objects, no weightless drops, no linear-speed falls.
2. **Word-Sync (`words.json`):**
   - Every visual reaction, cut, impact, or expression flip lands **`0–3 frames` BEFORE its trigger word** so the eye sees the cause right as the ear hears the word.
3. **True Measured Camera Grammar (From `motion.md`):**
   - *Note:* `motion.md` proved `STYLE_BIBLE.md`'s "ease-out burst" was an integer measurement artifact; the true reference grammar is **symmetric ease-in-out glides**.
   - **Hard cuts** only on big reframes (`> 50%` frame width or `> 40%` zoom); otherwise use continuous moves, object-follows, 4-frame white flashes (`FLASH_AT` after the hook), or 6–8 frame crossfades (`XFADE`) on place/time changes.
   - **Glides:** Symmetric `smootherstep` moves of `18–40 frames` (`~23 f` median, `~10 f` in / `~10 f` out, median peak `14–16 px/f` at 720p, max `≤ 25 px/f`). Never use 3-frame snaps.
   - **No Static Holds:** Every hold (`≥ 4 frames`) creeps in at `0.14–0.35%/frame` (`~0.6%/frame` on punch words) so QA never flags a frozen span.
   - **Impact Kicks (`KICKS`):** `6–7 frame` decaying sign-flipping shake (`(1 - n/7)^1.5`) on physical slams/snaps; **zero** hand-held float.
   - **Rolls:** `4–5°` (`~0.07 rad`) over `≥ 18 frames` on emphasis beats.
4. **Narration-to-Frame Lock & Readability-Trap Prevention:**
   - **Exact Subject-to-Narration Match:** Every shot MUST clearly frame the **exact subject named in `words.json` at that timestamp** (e.g., if VO says *"jet slides into the ocean"*, both the jet AND ocean cliff must be framed in a wide/drone view — never a random cone or underside wall).
   - **Wide/Drone Scale Shots:** Use elevated drone/crane angles for large vehicles/environments so the whole subject + surroundings read cleanly without cropping.
   - **No Camera-Inside-Mesh or Prop-Through-Head:** Keep `≥ 2 m` clearance from all props/fuselages and **never** let a prop (wing, tail, sign) intersect a character's head/body.
   - **No chest-height rails** cutting across character torsos (place lens `~2.5 m` up so rails cross legs).
   - **No ambiguous silhouettes** (e.g., a swing must have **two ropes + A-frame**, never one rope behind a kid).

---

## 3. Pre-Render & Post-Render Checks

- **Pre-Render:** Audit `story.ts` timeline against `words.json` timestamps, verify zero static holds (`≥ 4 f`), verify physical equations, and check camera-to-prop clearances (`≥ 2 m`).
- **Post-Render:** Verify `short_qa.py` reports **0 frozen spans** (`≥ 12 f`), **0 unintended black/white frames**, and crisp impact-kick alignment.
