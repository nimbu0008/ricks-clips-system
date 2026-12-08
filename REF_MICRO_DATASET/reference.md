# `REF_MICRO_DATASET` — Master Reference Index (`204` Frames)

> **Purpose:** Complete, measured visual & numerical reference bank extracted from your 6 reference `.mp4` videos (`30 fps`, `540×960` PNGs + deep micro `.json` files).  
> **Rule for All Agents:** Always read **both** the `INSTRUCTIONS.md` (how to interpret & what not to break) and the `*_data.json` (exact measured numbers) in your domain folder before writing code. Never guess values.

---

## 1. Folder & Agent Map

| Folder | Instruction File | Data File | Visual PNGs | Owning Agents |
|---|---|---|---|---|
| `01_lights/` | [INSTRUCTIONS.md](./01_lights/INSTRUCTIONS.md) | [lights_data.json](./01_lights/lights_data.json) | 12 PNGs | Agent 01, Agent 04 |
| `02_colors/` | [INSTRUCTIONS.md](./02_colors/INSTRUCTIONS.md) | [colors_data.json](./02_colors/colors_data.json) | 12 PNGs | Agent 01, Agent 03, Agent 04 |
| `03_environment/` | [INSTRUCTIONS.md](./03_environment/INSTRUCTIONS.md) | [environment_data.json](./03_environment/environment_data.json) | 12 PNGs | Agent 03, Agent 04 |
| `04_characters_ink/` | [INSTRUCTIONS.md](./04_characters_ink/INSTRUCTIONS.md) | [characters_ink_data.json](./04_characters_ink/characters_ink_data.json) | 12 PNGs | Agent 02, Agent 09 |
| `05_camera_motion/` | [INSTRUCTIONS.md](./05_camera_motion/INSTRUCTIONS.md) | [camera_motion_data.json](./05_camera_motion/camera_motion_data.json) | 0 PNGs | Agent 05 |
| `06_shadows_and_ao/` | [INSTRUCTIONS.md](./06_shadows_and_ao/INSTRUCTIONS.md) | [shadows_ao_data.json](./06_shadows_and_ao/shadows_ao_data.json) | 12 PNGs | Agent 02, Agent 03, Agent 04 |
| `07_materials_and_surface_finish/` | [INSTRUCTIONS.md](./07_materials_and_surface_finish/INSTRUCTIONS.md) | [materials_data.json](./07_materials_and_surface_finish/materials_data.json) | 12 PNGs | Agent 03, Agent 04 |
| `08_fx_and_atmosphere/` | [INSTRUCTIONS.md](./08_fx_and_atmosphere/INSTRUCTIONS.md) | [fx_atmosphere_data.json](./08_fx_and_atmosphere/fx_atmosphere_data.json) | 12 PNGs | Agent 02, Agent 03, Agent 04 |
| `09_composition_and_framing/` | [INSTRUCTIONS.md](./09_composition_and_framing/INSTRUCTIONS.md) | [composition_data.json](./09_composition_and_framing/composition_data.json) | 12 PNGs | Agent 05, Agent 08 |
| `10_shot_pacing_and_transitions/` | [INSTRUCTIONS.md](./10_shot_pacing_and_transitions/INSTRUCTIONS.md) | [shot_pacing_data.json](./10_shot_pacing_and_transitions/shot_pacing_data.json) | 0 PNGs | Agent 05, Agent 06 |
| `11_audio_and_pacing/` | [INSTRUCTIONS.md](./11_audio_and_pacing/INSTRUCTIONS.md) | *(Pending separate pass)* | 0 PNGs | Agent 07 |
| `reference_pngs/` | [INSTRUCTIONS.md](./reference_pngs/INSTRUCTIONS.md) | *(204 master frames)* | 204 PNGs | Agent 01, Agent 08 |

---

## 2. Measured Global Targets (Median Across `204` Frames)

- **Lights (`01_lights/`):** `luma_p5 = 0.089`, `luma_med = 0.321`, `luma_p95 = 0.778`, `contrast_95_5 = 8.13×`, `shadow_rgb = [0.155, 0.109, 0.203]` (blue channel highest = cool blue-violet shadows).
- **Colors (`02_colors/`):** `sat_p50 = 0.506`, `sat_p90 = 0.782`, `sky_hor_top_ratio = 1.38×`.
- **Environment & DOF (`03_environment/`):** `edge_density = 0.0464`, `lap_mid_hero (sharp) = 1708.7`, `lap_top (blurred bg) = 264.1`, `dof_ratio = 6.42×`.
- **FX & Bloom (`08_fx_and_atmosphere/`):** `bloom_92_pct (>0.92 luma) = 0.67%`.
- **Camera & Pacing (`05_camera_motion/` + `10_shot_pacing_and_transitions/`):** `median_shot_duration = 1.93 s`, `max_speed_720p = 25.05 px/f`, `0–1` hard cuts in 4/6 videos, `40 mm` (`38–45°` FOV) lens, alternating vectors, `onetake` Carry Rule, and zero static holds.
