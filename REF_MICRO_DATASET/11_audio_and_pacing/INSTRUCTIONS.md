# INSTRUCTIONS — `11_audio_and_pacing/` (Voice Rate, Ducking & SFX Sync — Pending)

> **Used By:** **Agent 07** (Audio, Voice & Foley Engineer)  
> **Status:** **Intentionally empty of extracted audio data** until your separate audio-analysis command is run.  
> **Strict Non-Interference:** Owns **narration pacing, `words.json` alignment, synthesized SFX, ducked score, and `-15 LUFS` mastering ONLY**.

---

## 1. Purpose & Current Source of Truth

- Until audio stems are extracted separately from the reference `.mp4`s, Agent 07 MUST follow `../agents/07_audio_foley_engineer_agent.md` and `SKILL.md`:
  - Voice: clean, steady-toned English narration (`48 kHz`), starting at `frame 1–4`, pace `3.5–4.1 words/s` (gaps `> 0.25 s` totaling `< 1 s`).
  - Standard mix: music `+3 dB` (auto-ducked under `words.json` speech spans), SFX `-6 dB` (frame-locked to physics), voice unchanged.
  - Master to **`-15 LUFS` integrated**, **`≤ -1.0 dBTP` true peak**, and mux with `ffmpeg -map 0:v:0 -map 1:a:0`.
