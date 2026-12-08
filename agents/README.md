# Multi-Agent Animated Shorts Production Team (8 Specialists)

This folder defines an **8-agent specialized workflow** for producing 10/10 vertical 2D-in-3D animated shorts (`claude-animated-shorts` / `cartoon-3d-short` style) where **no single agent is overloaded** and **every file in the repo has one strict owner**.

---

## 1. Full Agent Roster & Complete File-Ownership Matrix

| # | Agent File | Agent Name | Strict File & Repo Ownership |
|---|---|---|---|
| **01** | [01_reference_oracle_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/01_reference_oracle_agent.md) | **Reference & Visual Oracle Agent** | **Read-only.** Owns `references/frames/`, `references/sheets/`, `references/reports/*.md`, `STYLE_BIBLE.md`, and local reference `.mp4`s. Outputs `VISUAL_BRIEF.md`. |
| **02** | [02_character_rig_architect_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/02_character_rig_architect_agent.md) | **Character Rig & Articulation Agent** | Owns `toon.ts`, `cast.ts`, `cardshade.ts` (including 2D effect cards & `CharacterRoot` jointed rigs). |
| **03** | [03_environment_detail_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/03_environment_detail_agent.md) | **Environment & World Detail Agent** | Owns `paint.ts`, `build.ts`, and `assets/` (HD painted / AI-textured props, buildings, Kenney recolors, particles, sight-line culling). |
| **04** | [04_light_color_grade_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/04_light_color_grade_agent.md) | **Light, Color & Post-Grade Agent** | Owns `lights.ts`, `shade.ts`, `grade.ts`, `ink.ts`, `lensblur.ts`, `world.ts`, `Bridge.tsx` (sun, sky, fog, day/golden/night/interior presets, `InkPass`, DOF, bloom, composer). |
| **05** | [05_physics_motion_director_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/05_physics_motion_director_agent.md) | **Kinematics & Story Logic Agent** | Owns `story.ts` (`SHOTS`, `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `DOF`/`dofAt`, `FOREGROUND`, physics equations, `words.json` frame sync). |
| **06** | [06_skill_orchestrator_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/06_skill_orchestrator_agent.md) | **Skill-Keeper & Pipeline Director Agent** | Owns `SKILL.md` compliance, `SCRIPT.md`, `index.tsx`, `src/Root.tsx`, sandboxes (`bridge_merge.py`, `bridge_shots.py`, `bridge-stills.mjs`), `tsc`, and disk/temp hygiene. |
| **07** | [07_audio_foley_engineer_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/07_audio_foley_engineer_agent.md) | **Audio, Voice & Foley Engineer Agent** | Owns `voice.wav`, `words.json`, and `templates/audio/*` (`timeline.py`, `sfx_gen.py`, `sfx.py`, `music.py`, `instruments.py`, `dsp.py`, `mix.py`, `cues.md`), plus `ffmpeg` muxing. |
| **08** | [08_visual_qa_gatekeeper_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/08_visual_qa_gatekeeper_agent.md) | **Visual QA & Side-by-Side Gatekeeper Agent** | Owns `sbs_sheet.py` and `short_qa.py`. Grades stills & motion strips `/10` against `references/frames/` and blocks render until all 8 areas hit `≥ 8/10` (aiming for `9–10/10`, max 5 polish rounds). |
| **09** | [09_character_facing_orientation_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/09_character_facing_orientation_agent.md) | **Character Facing & Orientation Agent** | Enforces 3/4 & side-profile facing toward props/walk direction (`faceOffsetX`, visor direction, walk stride) — **never crab-walking** with bare `root.lookAt(cam)`. |
| **11** | [11_visual_logic_readability_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/11_visual_logic_readability_agent.md) | **Visual Logic & Readability Director** | **Read-only Veto Gate.** Owns `LOGIC_SIGN_OFF.md` & `logic_audit.py`. Enforces Per-Block wall/ground variation, 1-Second Mute Test, time-of-day plausibility, and zero color-soup separation at Gate 1 (Pre-Build) and Gate 2 (Pre-Render Stills). |
| **12** | [12_visual_fidelity_judge_agent.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/12_visual_fidelity_judge_agent.md) | **Perceptual Visual Fidelity & 1:1 Form Judge** | **Live During-Build & Post-Clip Judge (`ricks-clips-checker`).** Owns `LIVE_VISUAL_DIFF.md`, `sbs_fidelity_sheet.png`, `judged.md`. Runs 1-block-at-a-time SBS visual diffing (Blocks 1–4 on 1f stills; full `measure.py` + `compare.py` on `.mp4`s) and bans "92% checklist excuses." |

---

## 1.5 Standalone 1:1 Specification Files (Load Directly in Any Chat or Agent)

- [SPEC_ENVIRONMENT_3D_STYLE.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/SPEC_ENVIRONMENT_3D_STYLE.md) — Complete 1:1 spec for 3D geometry, HD painted/AI textures, anti-primitive bans, Day/Golden/Night/Interior lighting ratios, `InkPass`, and sight-line culling.
- [SPEC_CHARACTER_RIG_AND_FX.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/SPEC_CHARACTER_RIG_AND_FX.md) — Complete 1:1 spec for jointed `CharacterRoot` rigs, `0.002–0.004 m` Z-spacing, plum ink on `NOINK`, camera-matched angles, 14 expressions, `cardShade`, and 2D FX cards.
- [SPEC_CAMERA_AND_MOTION_GRAMMAR.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/SPEC_CAMERA_AND_MOTION_GRAMMAR.md) — Complete 1:1 spec for `motion.md` symmetric `smootherstep` glides, creeping holds, 6–7f impact kicks, `4–5°` rolls, `dofAt`, `words.json` sync, and readability-trap checks.
- [SPEC_V2_GLSL_AND_DRONE_UPGRADE.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/SPEC_V2_GLSL_AND_DRONE_UPGRADE.md) — **`v2` Production Upgrade:** Depth-faded `InkPass`, wet-tarmac puddle/streak shader, `HorizonHeightFogEffect`, `SplitToneGradeEffect`, 2D character rim-light shader, 2-bone arms + 6-pose hands, 60–30–10 palettes, and continuous `CatmullRomCurve3` `DroneRig` + raycast clearance validator.
- [SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md](file:///c:/Users/Acer/Desktop/yt%20prograssive/agents/SPEC_COLOR_SEPARATION_AND_SURFACE_LOGIC.md) — **Color, Texture & Shading Bible:** 5-Layer Color/Value Separation Matrix (`ΔL ≥ 0.18`), shader albedo-protection cap (`shadowTintStrength ≤ 0.32`), per-block wall/concrete/cloud recipes, and pre-validated non-bleeding scene palettes.

---

## 1.6 Strict Non-Interference & 3-Gate Activation Contract

1. **Zero Cross-Interference:** Each agent owns ONLY its allotted task and files. For example, when **Agent 05 (Camera & Kinematics)** is active, **Agent 01 (Reference Oracle)** and all other agents do NOT interfere or override its code.
2. **3-Gate Live Check (Before → During → After):** Whenever the main coding agent works on a domain, ONLY that domain's specialist agent activates and enforces:
   - **Before Writing:** Load its `.md` + `SPEC_*.md` and lock the exact numerical targets.
   - **During Writing:** Monitor code in real time to block flat/cringe shortcuts, wrong camera curves, unjointed characters, or wrong lighting ratios.
   - **After Writing:** Audit the code and rendered stills/motion strips 1:1 against the reference before handoff.

---

## 2. Production Flow

```text
Agent 01 (Reference Oracle) ──► VISUAL_BRIEF.md ──┐
Agent 06 (Director)         ──► SCRIPT.md       ──┼──► Agent 07 (Audio: voice.wav + words.json)
                                                  │
   ┌──────────────────────────────────────────────┘
   ▼ (Optional Asset Gate: Agent 03 lists any required AI-generated PNG textures/cutouts)
Parallel Build in Sandboxes (Strict File Ownership):
  ├── Agent 02 (Characters: jointed CharacterRoot rigs, angles, 14 expressions, FX cards)
  ├── Agent 03 (Environment: HD textures, architectural trim, hero props, culling)
  ├── Agent 04 (Light/Color/Post: day/golden/night/interior, world.ts, ink, DOF, grade)
  └── Agent 05 (Physics/Motion: gravity/momentum, smootherstep glides, kicks, word sync)
   │
   ▼
Agent 06 merges (bridge_merge.py) & typechecks (tsc) ──► Stills + Motion Strip
   ▲                                                         │
   └────────── Route numbered fixes to exact owners ◄────────┘ Agent 08 (Gatekeeper: ≥ 8/10, aim 9–10/10, max 5 rounds)
   │
   ▼ (Re-sync sandboxes after every merge)
Final 2K Render (1440×2560, --scale 1.3333) ──► Agent 07 (SFX + Music + Mux) ──► Agent 08 (short_qa.py) ──► Deliver
```
