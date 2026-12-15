# CAMERA_GLIDE_MASTER_SPEC.md
## Ricks Clips 3D Cinematography, Continuous Glide & Anti-Slideshow Specification

> **CRITICAL RULE FOR AI CODING AGENTS:**
> Ricks Clips NEVER looks like a PowerPoint slideshow, NEVER uses 2D Ken Burns zoom/pan, and NEVER uses handheld camera shake. Every single shot is filmed by a **weightless, zero-jitter 3D Cinema Drone / Steadicam Gimbal** moving continuously along a smooth 3D mathematical curve (`CatmullRomCurve3`) through a true 3D environment with real depth parallax.

---

## 1. THE TWO FORBIDDEN FAILURE MODES (STRICTLY BANNED)

### ❌ FAILURE MODE A: The "Static Slideshow" (Ken Burns / Dead Camera)
- **What it looks like:** The camera sits still for 70–80% of the shot, or only changes `camera.fov` (zoom) or translates linearly along a single axis (`camera.position.x += 0.01`).
- **Rule:** Camera velocity `|v(t)|` MUST NEVER hit `0` during a shot. Even on a "slow" emotional beat, the camera is still gliding smoothly through 3D space.

### ❌ FAILURE MODE B: The "Jitter / Handheld Shake" (Fake Motion)
- **What it looks like:** Adding `Math.sin(t * 8) * 0.05`, Perlin noise, or random offsets to `camera.position` or `camera.rotation` to simulate "movement."
- **Rule:** ZERO procedural shake, ZERO Perlin noise on rotation, ZERO sinusoidal jitter. Acceleration and jerk (3rd derivative of position) must be near zero.

---

## 2. WHAT "BUTTER-SMOOTH GLIDE" ACTUALLY MEANS (THE PHYSICS)

1. **Multi-Axis 3D Displacement (Always X + Y + Z):** Combine at least 2–3 axes simultaneously (`Z` push + `X` drift + `Y` rise/drop).
2. **True 3D Parallax (Foreground / Midground / Background Separation):** Always place at least 1 foreground framing element (blurred pillar, foliage, desk edge, doorway, or atmospheric dust) between the camera and the main subject so the glide is visually obvious.
3. **Decoupled Camera Position & LookAt Target (Dual-Spline System):** Move `camera.position` along **Spline A**, and move `cameraTarget` along **Spline B** (`CatmullRomCurve3` `'centripetal'`).
4. **No Dead Starts or Dead Stops (Trimmed Velocity Curve):** Sample `t ∈ [0.06, 0.94]` so the camera enters and exits every cut already gliding.
5. **Variable Speed Ramps (`CREEP` ↔ `WHIP_ARRIVAL` ↔ `SETTLE`):** NEVER run at constant linear speed (`p90/median = 1.0×`). Empirical data across 164 Ricks Clips shots (`REF_MICRO_DATASET/05_camera_motion/camera_velocity_curves.json`) shows `median = 26.4 %/s`, **`p90` bursts = `98.0 %/s` (`2.76×–4.99×`)**, and **`max` whips = `159–356 %/s` (`4.73×–11.79×`)**. Slow down (`5–14 %/s`) during dialogue/explanation so the viewer reads the scene, and speed up (`110–310 %/s` whip/swoop) to arrive on new elements right on the narration keyword.
6. **Zero-Jitter Deterministic Interpolation:** Compute every frame deterministically from `frameIndex / (totalFrames - 1)` — never `Date.now()`.
7. **Same-World No-Cut Drone Rule (`onetake` + `Why Sailors Carried Storm Oil`):**
   - **NEVER use a cut or cross-dissolve between two beats in the SAME 3D location/world.** Use keyed `onetake` camera waypoints (`[pos, target, fov, roll]` at beat timestamps) to **creep slowly (`5–14 %/s`)** on Subject A, then **whip-glide physically (`110–250 %/s`)** across 3D space to Subject B, then **settle/creep** on Subject B.
   - **ONLY use a `~6`-frame moving cross-dissolve** when jumping to a **completely different location/interior** (e.g., open sea → inside captain's cabin).

---

## 3. THE 6 SIGNATURE RICKS CLIPS CAMERA MOVES (THREE.JS TEMPLATES)

| Archetype | 3D Motion Description | Best Used For |
| :--- | :--- | :--- |
| **1. `DRONE_SWEEP_IN`** | High-to-low descending diagonal curve gliding forward toward the subject while slowly pitching up. | Opening hook, establishing locations, historical/world reveals. |
| **2. `ORBIT_ARC_DOLLY`** | Camera glides along a 20°–45° curved arc around the subject while gently pushing closer (`Z`). | Character focus, dramatic tension, object reveal (e.g., jar, grave bell). |
| **3. `LATERAL_PARALLAX_TRACK`** | Smooth sideways trucking glide (`X`) with slight forward push (`Z`) behind a foreground prop. | Storytelling exposition, walking/action beats, showing scale. |
| **4. `CRANE_RISE_REVEAL`** | Camera rises vertically (`Y+`) while pulling back (`Z+`) to reveal the wider environment. | Twist reveals, scale shock, ending beats. |
| **5. `PUSH_THROUGH_PORTAL`** | Continuous forward glide (`Z-`) passing *through* a window, doorway, or between two foreground objects. | Transitions, mystery hooks, "inside the mind/room" moments. |
| **6. `LOW_ANGLE_GLIDE_UP`** | Low-to-ground glide moving forward and subtly orbiting upward toward a towering subject. | Power, intimidation, historical monuments, dramatic climax. |

---

## 4. PRODUCTION-READY THREE.JS CAMERA ENGINE (`CinematicGlideCamera`)

```javascript
import * as THREE from 'three';

/**
 * Ricks Clips Butter-Smooth 3D Spline Camera
 * - Zero shake / zero jitter
 * - Continuous multi-axis 3D glide (never static)
 * - Decoupled position spline + target spline for natural gimbal tracking
 */
export class CinematicGlideCamera {
  constructor(camera, posPoints, targetPoints, options = {}) {
    this.camera = camera;
    this.posCurve = new THREE.CatmullRomCurve3(
      posPoints.map(p => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );
    this.targetCurve = new THREE.CatmullRomCurve3(
      targetPoints.map(p => new THREE.Vector3(...p)),
      false,
      'centripetal',
      0.5
    );

    this.tStart = options.tStart ?? 0.08;
    this.tEnd = options.tEnd ?? 0.92;
    this.fovStart = options.fovStart ?? camera.fov;
    this.fovEnd = options.fovEnd ?? camera.fov;
    this.rollDeg = options.rollDeg ?? 0;
  }

  _glideEase(u) {
    const smooth = u * u * (3 - 2 * u);
    return 0.80 * u + 0.20 * smooth;
  }

  update(frameIndex, totalFrames) {
    const u = Math.min(1, Math.max(0, frameIndex / Math.max(1, totalFrames - 1)));
    const eased = this._glideEase(u);
    const t = this.tStart + (this.tEnd - this.tStart) * eased;

    const pos = this.posCurve.getPointAt(t);
    const lookTarget = this.targetCurve.getPointAt(t);

    this.camera.position.copy(pos);
    this.camera.lookAt(lookTarget);

    if (this.fovStart !== this.fovEnd) {
      this.camera.fov = THREE.MathUtils.lerp(this.fovStart, this.fovEnd, eased);
      this.camera.updateProjectionMatrix();
    }

    if (this.rollDeg !== 0) {
      this.camera.rotation.z += THREE.MathUtils.degToRad(this.rollDeg * eased);
    }
  }
}
```

---

## 5. AUTOMATED CHECKS FOR `ricks-clips-checker`

1. **`CHECK_NO_STATIC_SLIDESHOW`:** Mean optical flow > `0.45 px/frame` on **at least 95%** of frames in every shot (`< 0.15 px/frame` on `> 5%` of frames → FAIL).
2. **`CHECK_ZERO_CAMERA_SHAKE`:** Smooth motion vector direction with **0 high-frequency sign flips** (`> 3 Hz`) and acceleration variance `< 0.35 px/frame²`.
3. **`CHECK_TRUE_3D_PARALLAX`:** Measurable velocity differential between foreground/edge zones and center/background zones (proving real 3D camera translation, not 2D Ken Burns zoom).
4. **`CHECK_NO_DEAD_CUT_EDGES`:** Optical flow on first 3 and last 3 frames of each shot is `≥ 40%` of the shot's median speed.
5. **`CHECK_VARIABLE_SPEED_RAMP`:** Avoid constant-velocity robot motion; across shots `>= 1.5 s`, median within-shot `p90 / median` speed ratio must be `≥ 1.8×` (Ricks Clips target `2.5×–5.0×`).

---

## 6. COMPANION CINEMATOGRAPHY SOURCES IN THIS REPO
- `cinematic-skills/skills/shot-director/` (`SKILL.md`, `references/moves.md`, `references/time-and-space.md`, `references/depth-renderer.md`, `references/cheat-sheets.md`, `references/review.md`)
- `onetake_skill/` (`SKILL.md`, `lib/motion.js`, `scripts/probe.py`, `scripts/analyze_ref.py`, `references/composition.md`, `references/rhythm.md`)
