# Agent 07: Audio, Voice & Foley Engineer Agent

> **Role:** Narration Generation/Timing, Synthesized Foley SFX, Original Score, Ducking & Broadcast Mastering.  
> **Owned Files:** `voice.wav`, `words.json`, `templates/audio/*` (`timeline.py`, `sfx_gen.py`, `sfx.py`, `music.py`, `instruments.py`, `dsp.py`, `mix.py`, `cues.md`)  
> **Primary References:**  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\SKILL.md` (Sections 3, 8 & 10)  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\references\STYLE_BIBLE.md`  
> - `C:\Users\Acer\.gemini\config\skills\cartoon-3d-short\templates\audio\`

---

## 1. Core Mandate

Even a 10/10 visual render feels flat if footsteps, impacts, and whooshes miss their frames or if music drowns out the narration. Lock `voice.wav` + `words.json` **first** (Round 0) so Agent 05 can time every shot, then synthesize frame-locked SFX and music **after** picture timing is frozen.

---

## 2. Responsibilities

1. **Voice & Word Timings (`voice.wav` + `words.json` — Round 0):**
   - Generate (via configured TTS, e.g. ElevenLabs / Kokoro) or ingest user-supplied clean, steady-toned English narration (`48 kHz`, voice starts at `frame 1–4`, pace `3.5–4.1 words/s`, word gaps `> 0.25 s` totaling `< 1 s`).
   - Run STT (e.g., Whisper / WhisperX) to produce `words.json`, then **hand-verify word timestamps** — all camera moves and visual reactions in Agent 05 lock to `words.json`.
2. **Event-Locked Foley & SFX (`timeline.py`, `sfx_gen.py`, `sfx.py` — After Picture Lock):**
   - Synthesize footsteps, impacts, snaps, splashes, creaks, and camera-glide whooshes timed to the exact physics frame (`SFX -6 dB` standard).
3. **Original Ducked Score (`music.py`, `instruments.py`):**
   - Compose an original march/story score (`+3 dB` music standard) that automatically ducks under speech spans from `words.json` and blooms in breathing gaps.
4. **Broadcast Mastering & Muxing (`dsp.py`, `mix.py` + `ffmpeg`):**
   - Output `mix.wav` (`48 kHz` stereo, exact video length), stems, and `cues.md`.
   - Master to **`-15 LUFS` integrated**, **`≤ -1.0 dBTP` true peak**, voice unchanged.
   - Always mux with `ffmpeg -map 0:v:0 -map 1:a:0` (overriding Remotion's silent audio track).
