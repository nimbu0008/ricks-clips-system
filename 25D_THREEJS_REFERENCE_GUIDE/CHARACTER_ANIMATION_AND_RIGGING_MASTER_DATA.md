# Master Handoff Data File: 2D Character Rigging, Separated Layers & Mascot Bounce Animation

> **Purpose:** Complete, self-contained technical specification for any new chat or agent to accurately build and animate 2D flat cartoon characters inside a 3D Three.js + Remotion world.  
> **Primary GitHub Repo:** `https://github.com/rossark0/rossark-motion-skill` (Local: `c:\Users\Acer\Desktop\laber market test\rossark-motion-skill`)  
> **Specialist Agent:** `c:\Users\Acer\Desktop\laber market test\.agents\agents\rossark-motion-agent.md`  
> **Skill & Rigging References:**
> - `c:\Users\Acer\Desktop\laber market test\.agents\skills\claude-animated-shorts\SKILL.md`
> - `c:\Users\Acer\Desktop\laber market test\.agents\skills\claude-animated-shorts\references\CHARACTER_BOUNCE_AND_MODULAR_RIGGING_GUIDE.md`

---

## 1. Core Rules Taught by the User (Non-Negotiable)

1. **Every Character Part MUST Be a Separate Layer (NEVER One Flat Image/Plane):**
   - Never draw or bake a character onto one single `PlaneGeometry` or static image.
   - Legs, torso/costume, arms/hands, props, head, 14-expression face, hair/wig, and hat MUST be **separate Three.js `Group` / `Mesh` layers**, each with its own pivot joint and Z-depth.
   - Because they are separated, **every layer animates simultaneously** with synchronized timing (`rossark-motion-skill`) without limb/head/hat mismatch.
2. **Subtle "Squizzy" Bounce — NEVER Frantic Pogo-Stick Hopping:**
   - Bad animation: high-frequency up-and-down jumping where feet float off the ground.
   - Correct animation: **feet stay firmly planted on the ground (`y = 0`)**, while the body uses low-frequency idle breathing (`±1.6%`), subtle volume-preserving squash-and-stretch (`±4%` reaction squidge on story beats), and **1–3 frame secondary follow-through lag** on head, hair, and hat.
3. **2D Flatness in a 3D Painted World:**
   - Characters remain crisp 2D flat cartoon cutouts (bean head, stick limbs, plum ink outlines) lit by the 3D scene (`cardShade`), standing inside a richly detailed pure-Three.js 3D environment with depth-of-field (`LensBlur`) and continuous drone camera motion (`onetake`).
4. **Never Reuse Reference Characters or Costumes:**
   - Study the reference videos/images for **rigging, proportions, bounce timing, and lighting only**. Always create original characters, costumes, hats, and stories for new videos.

---

## 2. The Separated-Layer Character Object List (Exact Hierarchy)

```text
CharacterRoot (THREE.Group, anchored at floor y = 0)
│
├── contactShadowMesh       (Tight dark blob under feet + sun-direction tail)
│
├── legsGroup               (Pivot: y = 0, FEET PLANTED ON GROUND)
│   ├── leftLegMesh         (Stick limb, width ~0.055 * headWidth)
│   ├── rightLegMesh        (Stick limb, width ~0.055 * headWidth)
│   └── boots/feetMesh      (Grounded soles; walk stride 0.8m)
│
├── torsoGroup              (Pivot: hip/waist; leads squash-and-stretch at time t)
│   ├── costumeMesh         (Apron, waistcoat, suit coat, overalls — transparent layer or coded)
│   └── belt/collar/tie     (Secondary costume details)
│
├── leftArmGroup            (Pivot: left shoulder joint)
│   ├── upperArm + forearm
│   └── handMesh            (Ink-dot hand)
│
├── rightArmGroup           (Pivot: right shoulder joint)
│   ├── upperArm + forearm
│   ├── handMesh            (Ink-dot hand)
│   └── propMesh            (Handheld tool: torch, tablet, lantern, quill — pivots with wrist)
│
└── headGroup               (Pivot: neck joint; follows torso with 1-frame lag: t - 1f)
    ├── headBaseMesh        (Bean head shape: h/w ~0.93–0.94, narrower chin, pointier crown)
    ├── faceMesh            (Code-drawn 2D transparent CanvasTexture with 14 facial expressions + blinks)
    ├── hairMesh            (Separate layer; follows head with 1–2 frame lag)
    └── hatMesh             (Separate layer; follows with 2–3 frame lag + rotational tilt)
```

---

## 3. Reference Videos & Extracted Frame Examples

- **Extracted Frame Examples (`C:\Users\Acer\.gemini\antigravity\brain\62743e04-4002-4dab-b6ef-012c37b49489\char_ref_frames\`):**
  - `ref_separated_layers_ui.png` — Separated costumes, wig, and hat on transparent backgrounds (head, limbs, hands, 14 faces drawn in code).
  - `ref_jar_5s.jpg` (from `The Ancient Jar That Warned an Empire_1080p.mp4`) — Bean-head with plum ink outline, stick pointing arm, separate hair + pin layer, DOF 3D temple.
  - `ref_japan_5s.jpg` (from `The Job Nobody Wants in Japan_1080p.mp4`) — Dual 2D characters with stick legs, separated hair, suit/tie/lanyard costume details, contrasting expressions.
  - `ref_da5e_2s.jpg` (from `da5e14e7-d2b0-48d2-9a1f-18ab26aa36b2.mp4`) — 3D storm ship & continuous drone camera style.
- **Full Reference Videos (`c:\Users\Acer\Desktop\yt prograssive\`):**
  - `The Ancient Jar That Warned an Empire_1080p.mp4`
  - `The Job Nobody Wants in Japan_1080p.mp4`
  - `The Window That Breaks Japan's Gambling Law_1080p.mp4`
  - `What the Grave Bell Really Meant_1080p.mp4`
  - `Why Sailors Carried Storm Oil_1080p.mp4`
  - `Your Brain's Secret Idea Zone_1080p.mp4`
  - `da5e14e7-d2b0-48d2-9a1f-18ab26aa36b2.mp4`

---

## 4. Exact Proportions, Ink & Shading Specs (`toon.ts` / `cardshade.ts`)

| Property | Exact Target Value | Notes |
| :--- | :--- | :--- |
| **Design Canvas** | `600 × 1000` px | Soles planted at `y = 975` |
| **Character Height** | `~3.5` head-heights (HH) | Legs = `1.4 HH` |
| **Bean Head Ratio** | `h / w ≈ 0.93 – 0.94` | Narrower chin, slightly pointier crown |
| **Eye Spacing** | `0.26 W` apart | No blush, clean flat face |
| **Face Brightness** | `~0.93` | Readable in both day and golden light |
| **Stick Limbs** | `~0.055 × headWidth` | Ink-dot hands at ends |
| **Character Ink** | `#201628 – #2f1d28` (dark plum) | Thicker on bottom/shadow side; placed on `NOINK` layer |
| **Card Lighting (`cardShade`)** | `uCharTint`, `uCharShade`, `uSideTint`, `uBodyGrad` | Lit by scene sun/shadow |
| **Contact Shadow** | `~0.5` radius blob under feet | Plus sun-direction shadow tail |

---

## 5. Exact Bounce, Squash-and-Stretch & Follow-Through Math (`rossark-motion-skill`)

```ts
// Volume-preserving squash & stretch + 1-3 frame secondary follow-through
const breath = Math.sin(t * 2.4) * 0.016;
const reactEnv = Math.exp(-Math.pow((t - beatTime) / 0.18, 2)); // 0..3 frames before trigger word
const sy = 1.0 + breath - reactEnv * 0.045;
const sx = 1.0 / Math.sqrt(sy);

torsoGroup.scale.set(sx, sy, sx);
torsoGroup.position.y = baseHipY + (sy - 1.0) * 0.15;

// Head follows 1 frame behind (t - 1/30)
const headSy = evalBounce(t - 1 / 30);
headGroup.position.y = baseNeckY + (headSy - 1.0) * 0.25;
headGroup.rotation.z = Math.sin((t - 1 / 30) * 2.2) * 0.025;

// Hair follows 1-2 frames behind (t - 2/30)
const hairSy = evalBounce(t - 2 / 30);
hairMesh.position.y = (hairSy - 1.0) * 0.30;

// Hat follows 2-3 frames behind (t - 3/30) + velocity-based rotational tilt
const hatSy = evalBounce(t - 3 / 30);
const velY = (sy - prevSy) * 30;
hatMesh.position.y = (hatSy - 1.0) * 0.36;
hatMesh.rotation.z = -velY * 0.08 + Math.sin((t - 3 / 30) * 2.2) * 0.035;
```

- **Walk Cycle:** `walk bob = 3–7%`, `forward lean = 1–7°`, `planted stride = 0.8 m`.
- **Blinks:** Every `0.5 – 2.3 s`, lasting `4 frames` (`0.133 s`).
- **Word Sync:** Visual reactions land **0–3 frames before** their trigger word in `words.json`.
