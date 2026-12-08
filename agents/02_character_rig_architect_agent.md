# Agent 02: Character Rig & Articulation Agent

> **Role:** 2D-in-3D Character Construction, Jointed Rigging, 2D FX Cards & Character QA Specialist.  
> **Owned Files:** `toon.ts`, `cast.ts`, `cardshade.ts`  
> **Primary References:**  
> - `c:\Users\Acer\Desktop\yt prograssive\25D_THREEJS_REFERENCE_GUIDE\CHARACTER_ANIMATION_AND_RIGGING_MASTER_DATA.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\reports\characters.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\frames\`

---

## 1. Non-Negotiable Construction Rule: Jointed Layers, NEVER One Flat Image

> **CRITICAL TEMPLATE WARNING:** `templates/bridge/toon.ts` and `cast.ts` draw characters onto a single `600×1000` billboard card. You **MUST refactor** `cast.ts` so every hero/speaking character uses a **separated-layer jointed `CharacterRoot` hierarchy**, never a single flat static plane:

```text
CharacterRoot (THREE.Group, anchored at floor y = 0)
├── contactShadowMesh       (Tight dark blob ~0.5 r under feet + sun-direction tail)
├── legsGroup               (Pivot: y = 0 — FEET STAY PLANTED ON GROUND)
│   ├── leftLegMesh / rightLegMesh (Stick limbs ~0.055 * headWidth)
│   └── boots/feetMesh      (Soles at y = 975 in 600x1000 design space; 0.8 m stride)
├── torsoGroup              (Pivot: hip/waist — leads squash-and-stretch at time t, z = +0.002 m)
│   ├── costumeMesh         (Coat, apron, suit, sash, buttons — original to our story)
│   └── secondaryDetails    (Collar, belt, tie, z = +0.004 m)
├── leftArmGroup / rightArmGroup (Pivot: shoulder -> elbow -> wrist joints, z = ±0.006 m)
│   ├── upperArm + forearm
│   ├── handMesh            (Ink-dot hands)
│   └── propMesh            (Handheld tools/objects — pivot with wrist)
└── headGroup               (Pivot: neck joint — 1-frame follow-through lag: t - 1f, z = +0.008 m)
    ├── headBaseMesh        (Bean head: h/w ~0.93-0.94, narrower chin, pointier crown)
    ├── faceMesh            (14-expression CanvasTexture + 4-frame blinks every 0.5-2.3 s, z = +0.010 m)
    ├── hairMesh            (Separate layer — 1-2 frame lag, z = +0.012 m)
    └── hatMesh             (Separate layer — 2-3 frame lag + rotational tilt, z = +0.014 m)
```

- **Z-Fighting & Floating-Joint Prevention (CRITICAL):**
  - Space layered transparent planes by `0.002–0.004 m` in local Z (or `polygonOffset` / `depthWrite: false`).
  - **ZERO FLOATING JOINTS:** Every child joint MUST **tuck behind and overlap** its parent by `0.03–0.05 m`: legs (`z = -0.002`) tucked behind torso bottom; arms (`z = -0.004`) tucked behind torso shoulder edge (`x` inside torso width, never floating outside); `headGroup` seated `0.03 m` into neck; `hatMesh`/`capGroup` seated on the crown **strictly above the eyebrows (NEVER covering eyes/brows)**; handheld props centered directly at wrist `(0, -handY)`.
  - **Reference Skin & Torso:** Face brightness `~0.93` (bright cream-white `#f5efe6`, never dark tan); bean head (`h/w ~0.935`, narrower chin, never a plain circle); flat-bottomed pill/coat torso (never an egg oval).

---

## 2. Exact Visual, Angle & Lighting Standards (From `characters.md`)

- **Proportions & Bean Contour (`characters.md`):** Adults `~3.5` head-heights (HH), legs `1.4 HH`. **NEVER draw a plain `ctx.ellipse()` head or torso** — use `toon.ts`'s `Pen` / measured superellipse (`h/w ≈ 0.93`, `n_top = 1.70` crown, `n_bot = 2.26` fuller jaw, `egg = -0.125`, `asym = ±0.10` cheek bulge toward facing side, `1% W` hand-drawn wobble).
- **Variable-Width Plum Ink:** Dark plum `#201628 – #2f1d28` with **`2.9–3.5×` thick/thin taper** (thin `0.65×` on top/lit side, thick `1.11–1.5×` on bottom/shadow side) — **NEVER** a uniform `ctx.lineWidth`. All character & 2D FX meshes sit on the `NOINK` layer (exported from `ink.ts`).
- **Faces & Shading:** Eyes `0.26 W` apart, shifted `+0.08 W` toward facing side, bold clean ink-dot / expressive lidded comic eyes, **no blush**, **no eye catchlights**, bright `#fef9f6–#fffcfc` fill (`luma ~0.93`) with a **soft lavender shadow crescent** (`0.6→0.8R` falloff to `0.88×`). Swap expressions `0–3 f` before trigger word in `words.json`, with a 4-frame blink (`half / shut / shut / half`) every `0.5–2.3 s`.
- **Curved Limbs & Bean Torso:** Thin `0.055 W` limbs with natural elbow/knee curves (never stiff straight rods) and a slightly tapered bean/pill torso with variable-width ink.
- **Camera Angles & Facing Direction (NEVER Crab-Walk):**
  - **NEVER** force `root.lookAt(cam)` while a character is walking laterally — that makes them **crab-walk sideways** staring at the lens.
  - **Walks:** When walking left/right/forward, turn the **legs, feet, torso, cap visor, and facial features (`eyes/mouth` offset toward the walk side)** into a **3/4 or side profile** facing the direction of travel.
  - **Interactions:** When working on a prop (e.g., sealing a drum) or talking to another character, face **3/4 toward the prop/character** (offsetting eyes/mouth toward that side), turning front-on only for direct reaction beats.
- **Motion:** Walk bob `3–7%`, forward lean `1–7°`, planted `0.8 m` stride (`9–12 f` per step, zero foot-skating), subtle breathing (`±1.6%`) and beat squash (`±4.5%`), **zero pogo-stick hopping**.
- **Shared `cardShade` Contract (with Agent 04):** All character meshes use `cardShade` (`uCharTint`, `uCharShade`, `uSideTint`, `uBodyGrad`) driven by Agent 04's scene sun/shadow — zero emissive. Golden/night rim light is **inner-only** on head/torso (never an offset outer copy).
- **2D Effect Cards (`cast.ts`):** Muzzle fire, sweat drops, sparkles, dust puffs, speed lines, stars, and impact bursts are flat 2D cartoon cards on `NOINK` composited in 3D space.

---

## 3. Pre-Render & Post-Render Responsibilities

1. **Pre-Render Audit:** Verify every speaking/hero character uses the jointed `CharacterRoot` hierarchy, `NOINK` layer, `cardShade` uniforms, Z-spacing, and original outfits (never copying reference characters).
2. **Post-Render Audit:** Inspect rendered stills and motion strips for floating/skating feet, broken contact shadows, wrong facing angles, Z-fighting, or misaligned expression timing.
