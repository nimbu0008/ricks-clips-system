# INSTRUCTIONS — `05_camera_motion/` (Deterministic Camera & Continuity Oracle)

> **Used By:** **Agent 05** (Kinematics, Camera & Story Logic)  
> **Data File:** [camera_motion_data.json](./camera_motion_data.json) (`3,538 bytes`, measured across all 6 reference `.mp4`s)  
> **Strict Non-Interference:** Owns **camera lenses, `smootherstep` glides, creeping holds, vector alternation, `KICKS`, and signature moves (`story.ts`) ONLY**. Never edits character rigs (`cast.ts`) or world textures (`paint.ts`).

---

## 1. Purpose of `camera_motion_data.json`

Eliminates robotic, jittery, or static AI camera work by locking **exact lens, easing, speed, and continuity rules** measured from all 6 reference `.mp4` videos (`median_active_motion_pct = 58.9%` in optical flow, `p95 speed = 7.53 px/f`, `max = 25.05 px/f` at 720p).

---

## 2. Deterministic Camera Rules (Before → During → After Coding)

1. **Lens & Safe-Zone:**
   - Default **`35–50 mm` (`40 mm` / `38–45°` vertical FOV)** in `9:16` (`24 mm` only for brief crane/speed reveals).
   - Keep focal subjects/faces inside **`Y = 15%–60%`, `X = 15%–85%`**, with **cylindrical billboarding** (yaw-only) on 2D cast so crane tilts never flatten characters.
2. **Motion & Easing:**
   - **Glides:** Symmetric `smootherstep` (`18–40 f`, `~23 f` median, peak `14–16 px/f` at 720p, hard cap `≤ 25 px/f`).
   - **Whip-Zooms:** Exponential ease-out peaking within `±1 f` of stressed word.
   - **No Static Holds:** Every hold creeps in `0.14–0.35%/f` (`~0.6%/f` on punch words) — **NEVER** copy `onetake`'s dead-still UI holds.
   - **Vector Alternation:** Never chain two identical camera axes back-to-back (`Z push` → `X dolly` → `Y crane` → `Orbit`).
   - **Impact Shakes:** Damped sine wave over `6–8 f`, max `±1.5°` roll, zero Z-jitter.
3. **Signature Moves & `onetake` Carry Rule:**
   - Every shot boundary MUST name the **physical object, zoom path, or Z-portal** carrying Shot A → Shot B (Z-axis fly-throughs through doorways/windows, pupil/circular match-cuts, object-locked tracking, sub-surface cutaways, diegetic reflections, crane scale reveals).
