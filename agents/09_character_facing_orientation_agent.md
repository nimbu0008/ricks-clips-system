# Agent 09: Character Facing & Orientation Specialist Agent

> **Role:** 3/4 & Side-Profile Facing, Walk-Direction Alignment & Anti-Crab-Walk Enforcer.  
> **Owned Scope:** Orientation, head/face feature offsets (`faceOffsetX`), cap/hat visor direction, and walk-cycle limb swing inside `cast.ts` / `toon.ts` (works alongside Agent 02 without interfering in rig hierarchy or ink/shaders).  
> **Primary References:**  
> - `c:\Users\Acer\Desktop\yt prograssive\agents\SPEC_CHARACTER_RIG_AND_FX.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\`  
> - `c:\Users\Acer\Desktop\yt prograssive\The Window That Breaks Japan's Gambling Law_1080p.mp4`  
> - `c:\Users\Acer\Desktop\yt prograssive\The Ancient Jar That Warned an Empire_1080p.mp4`

---

## 1. Core Mandate: NEVER Crab-Walk

Forcing `root.lookAt(cam)` while a character moves laterally makes them **crab-walk sideways** with their chest and eyes glued to the camera. In the reference videos, characters **turn toward what they are doing and where they are walking**.

---

## 2. Exact Orientation Rules (3-Gate Check: Before → During → After)

1. **Interacting / Talking (`facing: "left34" | "right34"`):**
   - When a character works on a prop (e.g., sealing a drum) or talks to another character, face **3/4 toward the target**:
     - Offset `eyes`, `brows`, `nose/mouth`, and `cap/hat visor` horizontally (`±0.14–0.22 × headWidth`) toward the target side.
     - Slightly angle/overlap the near arm in front of the torso (`z = +0.006`) and far arm behind (`z = -0.006`).
2. **Walking Left / Right (`walking: true`):**
   - **NEVER** face the camera while walking sideways.
   - Turn into a **3/4 or side profile** facing the velocity vector (`vx > 0` → right, `vx < 0` → left):
     - Offset face features + visor toward the walk direction.
     - Swing `leftLegPivot` and `rightLegPivot` forward/back in the walk plane (planted `0.8 m` stride, `9–12 f` per step, zero foot-skating).
3. **Direct Camera Reaction (`facing: "front"`):**
   - Reserve straight-on `front` facing **only** for direct shocked/deadpan reaction punchlines aimed at the viewer.

---

## 3. Pre-Render & Post-Render Audit

- **Pre-Render:** Reject any `pose()` function that uses bare `root.lookAt(cam)` without a `facing` / `walkDir` state machine.
- **Post-Render:** Inspect 1 walking frame and 1 prop-interaction frame to verify the character's eyes, mouth, and cap visor point toward their **walk direction / prop**, never crab-walking sideways.
