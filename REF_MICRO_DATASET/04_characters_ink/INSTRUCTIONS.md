# INSTRUCTIONS — `04_characters_ink/` (Jointed Rig, Superellipse & Plum Ink Oracle)

> **Used By:** **Agent 02** (Character Rig & Articulation) & **Agent 09** (Character Facing & Orientation)  
> **Strict Non-Interference:** Owns **character proportions, `CharacterRoot` joints, superellipse contours, plum ink taper, and 3/4 facing ONLY**. Never modifies world geometry (`build.ts`) or scene lighting (`lights.ts`).

---

## 1. Purpose of This Folder (PNGs + `characters_ink_data.json`)

- **Why the 12 PNGs exist:** Show exact hand-drawn bean-head silhouettes, clean comic eyes, bright `#fef9f6` faces with soft lavender crescents, tucked `0.055 W` limbs, and 3/4 facing angles.
- **Why `characters_ink_data.json` exists:** Locks exact `ink_pct`, `ink_hex` (`#201628–#2f1d28`), directional `edge_y_pos`/`edge_y_neg` weight, `face_cand_luma`, and the exact `characters.md` superellipse (`n_top 1.70`, `n_bot 2.26`, `egg -0.125`, `asym ±0.10`, `1% W` wobble) and `2.9–3.5×` taper specs.

---

## 2. How Agents Must Read & Use This Data

1. **Before Writing Code:**
   - Load `characters_ink_data.json → measured_reference_specs`. Ban `ctx.ellipse()` for heads/torsos and ban uniform `ctx.lineWidth`.
2. **During Writing:**
   - Tuck `legsGroup` (`x = ±0.062, y = 0.82, z = -0.002`) and `armGroups` (`x = ±0.11, z = -0.004`) deep behind the torso so **zero air gaps** appear during walk bounce.
   - Enforce `facing: "right34" | "left34" | "front"` with `faceOffsetX` and cap/hat strictly **above eyebrows**.
   - Place all character & FX planes on the `NOINK` layer.
3. **After Writing (QA Check):**
   - Zoom-inspect hip-to-leg joints and eye/hat clearance against the 12 PNGs here before approving any render.
