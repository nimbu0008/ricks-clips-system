# Antigravity Handoff: Lucid Gym Hero 2.5D Illusion Character Rig

## Folder Contents
- `source_images/`: All 4 original high-resolution generated attire/equipment PNGs (`torso_source.png`, `legs_source.png`, `head_source.png`, `arms_source.png`).
- `parts/`: 11 cleanly background-removed, split, joint-overlapped transparent PNGs ready for skeletal animation.
- `depth_maps/`: Matching grayscale 2.5D dome depth maps for every part (for lightweight `PlaneGeometry` + `displacementMap` / `bumpMap` 3D illusion).
- `rig_manifest.json`: Exact bounding boxes, pixel-to-meter scale (`1050 px/m`), parent-child bone hierarchy, hidden-joint Z offsets, and local UV pivots.
- `Lucid25DIllusionRig.js`: Production Three.js loader with cylindrical Y-axis camera tracking, walk cycle, arm aiming, and hand `PropSocket`s.
- `character_assembled_v3.png`: Verified full-body transparent reference composite (connected components = 1, zero floating joints).

## Exact Task for Antigravity
1. Extract this folder into `C:\Users\Acer\Desktop\ricks-clips-system\assets\lucid_gym_rig\`.
2. Copy `Lucid25DIllusionRig.js` into `test_25d_threejs/lib/Lucid25DIllusionRig.js`.
3. DO NOT use heavy `THREE.ExtrudeGeometry` or sculpted 3D meshes. Keep the lightweight `PlaneGeometry` + grayscale `displacementMap` / `bumpMap` 2.5D illusion so renders stay fast.
4. Keep shoulder and hip pivots tucked behind the torso/shorts (`z = -0.020` to `-0.026`) so limbs bend cleanly with zero visible ball joints or detachment.
5. Render a fast 4-second `540x960` verification clip on an empty/transparent background (NO heavy city environment) showing:
   - Smooth 3/4 camera orbit proving 2.5D depth-map lighting & cylindrical Y-axis tracking
   - Walk cycle + right hand aiming/reaching toward a simple 3D prop
6. Verify zero floating parts or joint gaps, then commit and push to `origin main`.
