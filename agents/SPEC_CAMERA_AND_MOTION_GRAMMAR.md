# 1:1 Camera, Motion Grammar & Physics Specification

> **Purpose:** Self-contained, zero-ambiguity specification for **any chat or agent** (especially Agent 05) writing `story.ts` (`SHOTS`, `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `DOF`/`dofAt`, `FOREGROUND`).  
> **Source of Truth:** `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\motion.md` (measured across 20 reference shorts / 32,337 frames) + `SKILL.md`.

---

## 1. The True Measured Camera Grammar (`motion.md`)

> **CRITICAL CORRECTION:** `STYLE_BIBLE.md` originally claimed the reference used "ease-out bursts." `motion.md` proved that was an integer measurement artifact. **The true reference camera grammar is symmetric ease-in-out (`smootherstep`) glides with continuous subtle push-ins.**

| Parameter | Exact Reference Target | Hard Ban / Anti-Pattern |
|---|---|---|
| **Move Curve** | **Symmetric `smootherstep`** (`18–40 frames`, median `~23 f`: `~10 f` in / `~10 f` out) | **NEVER** use 3-frame snaps (`115+ px/f`) |
| **Peak Move Speed** | Median `14–16 px/f` at 720p (hard cap `≤ 25 px/f` at 720p) | Never whip so fast the eye loses the subject |
| **Quiet Holds** | **Creeping push-in `0.14–0.35%/frame`** (`~0.6%/f` on punch words) | **NEVER** a dead-still static hold `≥ 4 frames` (triggers `short_qa.py` frozen-span failure) |
| **Camera Cuts** | Hard cut **ONLY** on big reframes (`> 50%` frame width or `> 40%` zoom) | Use continuous glides, object-follows, `4 f` white `FLASH_AT` (post-hook), or `6–8 f` `XFADE` (place/time change) |
| **Impact Kicks (`KICKS`)** | `6–7 frame` decaying sign-flipping shake: `amp * (-1)^n * (1 - n/7)^1.5` | **ZERO** continuous hand-held float/wobble |
| **Dutch Rolls** | `4–5°` (`~0.07 rad`) over `≥ 18 frames` on emphasis/drama beats | Never snap roll angles in 1–3 frames |

---

## 2. Physics & Cause-and-Effect Rules

1. **Real-World Math:** Gravity (`u²` freefall acceleration, `g = 9.81 m/s²`), pendulum/resonance arcs, momentum transfer, recoil, and fluid arcs MUST be mathematically consistent across cuts.
2. **Word-Sync (`words.json`):** Every visual reaction, impact, cut, flash, and expression flip lands **`0–3 frames` BEFORE its trigger word** in `words.json` so the eye sees the cause right as the ear hears the word.
3. **No Teleporting / Weightless Motion:** Objects accelerate into falls and trigger `KICKS` + dust/impact FX cards on contact.

---

## 3. Depth of Field (`dofAt`) & Foreground Contracts

- **DOF Screen Time:** Active on `~1/3` of total runtime (close-ups, medium shots, inserts); **wides and aerials stay sharp (`cInf = 0`)**.
- **`cInf` Values (at `1080p` baseline — scaled by `outputHeight / 1920`):**
  - Hook / River Close-Up: `15–16 px`
  - Standard Close-Up: `12–14 px`
  - Medium Shot (MS): `10–12 px`
  - Park / Soft Wide: `5–7 px`
  - Wide / Aerial: `0 px`
- **Focus Plane:** Always lock focus distance onto the **front-row character's eyes** (or hero prop's front face).

---

## 4. Readability-Trap Checklist (Verify Every Shot in `story.ts`)

- [ ] **2 m Lens Clearance:** No prop, tree, hat, or particle sits closer than `2 m` to any moving camera path.
- [ ] **Rail Height:** Camera sits `~2.5 m` up when shooting past balconies/railings so rails cross **legs**, never torsos or faces.
- [ ] **Unambiguous Silhouettes:** Swings always have **two ropes + A-frame** (never one rope behind a kid, which reads as a hanging).
- [ ] **Recognizable Foreground (`FOREGROUND`):** Every foreground prop (`10–25%` edge, `0.3–0.5×` focus distance) has an identifiable silhouette — never a blurry "green ball" bush.
- [ ] **Zero Frozen Spans:** Every hold creeps in `0.14–0.35%/f` so `short_qa.py` reports **0 frozen spans (`≥ 12 f`)**.
