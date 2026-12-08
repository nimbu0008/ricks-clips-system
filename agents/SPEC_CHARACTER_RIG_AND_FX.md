# 1:1 Character Rig, Articulation, Lighting & 2D FX Specification

> **Purpose:** Self-contained, zero-ambiguity specification for **any chat or agent** (especially Agent 02) building and animating 2D cartoon characters inside the 3D Three.js world.  
> **Core Rule:** Characters MUST match the reference `.mp4`s and `references/frames/` **1:1 in proportions, jointed movement, plum ink weight, camera-matched angles, and expression clarity** — while always using **original outfits, hats, and characters** for our story.

---

## 1. Non-Negotiable Rule: Jointed `CharacterRoot` Layers (NEVER One Flat Image)

> **WARNING:** `templates/bridge/toon.ts` & `cast.ts` draw a single flat `600×1000` billboard. You **MUST** build every hero/speaking character as a **separated-layer jointed `THREE.Group` hierarchy** so legs, torso, arms, hands, props, head, face, hair, and hat animate independently with natural follow-through:

```text
CharacterRoot (THREE.Group, anchored at floor y = 0)
├── contactShadowMesh       (Tight dark blob ~0.5 r under feet + sun-direction shadow tail)
├── legsGroup               (Pivot: y = 0 — FEET STAY PLANTED ON GROUND, ZERO POGO HOPPING)
│   ├── leftLegMesh / rightLegMesh (Stick limbs ~0.055 * headWidth)
│   └── boots/feetMesh      (Soles at y = 975 in 600x1000 design space; 0.8 m planted stride)
├── torsoGroup              (Pivot: hip/waist — leads squash-and-stretch at time t, z = +0.002 m)
│   ├── costumeMesh         (Coat, apron, suit, sash, buttons — original to our story)
│   └── secondaryDetails    (Collar, belt, tie, badge, z = +0.004 m)
├── leftArmGroup / rightArmGroup (Pivot: shoulder -> elbow -> wrist joints, z = ±0.006 m)
│   ├── upperArm + forearm
│   ├── handMesh            (Ink-dot hands)
│   └── propMesh            (Handheld tools/objects — pivot with wrist)
└── headGroup               (Pivot: neck joint — 1-frame lag: t - 1/30, z = +0.008 m)
    ├── headBaseMesh        (Bean head: h/w ~0.93-0.94, narrower chin, pointier crown)
    ├── faceMesh            (14-expression CanvasTexture + 4-frame blinks, z = +0.010 m)
    ├── hairMesh            (Separate layer — 1-2 frame lag: t - 2/30, z = +0.012 m)
    └── hatMesh             (Separate layer — 2-3 frame lag: t - 3/30 + velocity tilt, z = +0.014 m)
```

- **Z-Fighting & Floating-Joint Prevention (CRITICAL):**
  - Keep `0.002–0.004 m` local Z-separation between layers (`polygonOffset` / `depthWrite: false`).
  - **ZERO FLOATING JOINTS:** Tuck legs (`z = -0.002`) and arms (`z = -0.004`) `0.03–0.05 m` **behind** the torso edge (shoulders inside torso width, never floating in mid-air); seat `headGroup` `0.03 m` into the neck; seat `hatMesh` `0.03 m` onto the crown; center handheld props directly inside the ink-dot hand.
  - **Reference Skin & Silhouette:** Face MUST be bright cream-white (`#f5efe6`, brightness `~0.93`, never dark tan); bean head (`h/w ~0.935`, narrower chin); flat-bottomed pill/coat torso (never an egg oval).

---

## 2. Exact Proportions, Ink & Face Specs (`characters.md`)

| Property | Exact Target | Hard Rules |
|---|---|---|
| **Design Canvas** | `600 × 1000 px` | Soles planted at `y = 975` |
| **Total Height** | `~3.5` head-heights (HH) | Legs = `1.4 HH` |
| **Bean Head** | `h / w ≈ 0.93 – 0.94` | **NEVER a plain ellipse!** Use `characters.md` superellipse (`n_top 1.70` crown, `n_bot 2.26` fuller jaw, `egg -0.125` narrower chin, `asym ±0.10` cheek bulge toward facing side, `1% W` hand-drawn wobble) |
| **Stick Limbs** | `~0.055 × headWidth` | Ink-dot hands at wrist ends; **natural slight curve/elbow bend** (never stiff straight rods) |
| **Eyes & Face** | Eyes `0.26 W` apart | Shifted `+0.08 W` toward facing side; bold clean ink-dot / lidded comic eyes (never tiny target circles); **NO blush, NO eye catchlights**; white/cream fill `#fef9f6–#fffcfc` (`luma ~0.93`) with **soft lavender shadow crescent** (`0.6→0.8R` falloff to `0.88×`, tint `×(0.92,0.90,0.96)`) |
| **Character Ink** | Plum `#201628 – #2f1d28` | **2.9–3.5× thick/thin variable taper** (thin `0.65×` top/lit side → thick `1.11–1.5×` bottom/shadow side `50–90°`), NEVER uniform `lineWidth` |
| **Layer Isolation** | `NOINK` layer (from `ink.ts`) | **Mandatory** on all character & FX meshes so 3D `InkPass` never double-outlines them |

---

## 3. Facing Direction & Camera-Matched Angles (NEVER Crab-Walk)

- **NEVER** lock `root.lookAt(cam)` during lateral movement — forcing a front-facing rig to slide left/right makes the character **crab-walk sideways** staring at the camera.
- **Walking:** When moving left/right, switch to a **3/4 or side-profile pose** facing the direction of travel (legs/feet stepping forward-back, torso turned, cap visor & eyes/mouth offset toward the walk direction).
- **Interacting / Talking:** Face **3/4 toward the prop or other character** (offsetting eyes/mouth/nose/visor toward that side, just like the reference characters), turning front-on only for direct camera reaction beats.
- Keep rails/balconies crossing **legs**, never torsos or faces (coordinate camera height `~2.5 m` with Agent 05).

---

## 4. Articulation, Bounce, Walk & Blink Math

- **Idle Breathing & Reaction Squash (Volume-Preserving):**
  - Low-frequency breathing (`±1.6%`: `Math.sin(t * 2.4) * 0.016`) + beat reaction (`-4.5%` Gaussian envelope `0–3 frames` before trigger word in `words.json`), with `sx = 1 / Math.sqrt(sy)`.
  - **Follow-Through Lag:** `headGroup` lags `1 frame` (`t - 1/30`), `hairMesh` lags `2 frames` (`t - 2/30`), `hatMesh` lags `3 frames` (`t - 3/30`) + velocity-based rotational tilt (`-velY * 0.08`).
- **Walk Cycle:**
  - Walk bob `3–7%` of height, forward lean `1–7°`, planted `0.8 m` stride (`9–12 frames` per step).
  - Stance foot MUST stick to the ground (`0%` foot-skating).
- **Blinks & Expressions:**
  - **4-frame shaped blink** (`half / shut / shut / half`) every `0.5–2.3 s`, plus an automatic blink on **every expression swap**.
  - Swap across the **14-expression library** + mouth shapes on acting beats (`0–3 frames` before the trigger word in `words.json`).

---

## 5. Character Lighting (`cardShade`) & 2D Effect Cards

- **Scene-Lit Cards (`cardshade.ts`):** Every character mesh uses `cardShade` (`uCharTint`, `uCharShade`, `uSideTint`, `uBodyGrad`) driven by Agent 04's sun/shadow — **never pure emissive** (characters must visibly darken in shade and tint warm inside window light pools).
- **Rim Light:** Golden/moonlight rim MUST be **inner-only** on head/torso — **never** an offset outer duplicate mesh (which turns hats into picture frames).
- **2D Effect Cards (`cast.ts` on `NOINK`):** Sweat drops, speed lines, dust puffs, impact stars, sparkles, muzzle fire, and splash sprites are flat 2D cartoon planes composited in 3D space and timed `0–3 frames` before their trigger word.
