"""Frame-locked audio mix & mastering script for emas41s (1,242 frames @ 30 fps).

Targets (per Agent 07 spec):
- Voice: audio/voice_emas41s.wav (48 kHz mono, 41.380292 s, unchanged)
- Word timings: audio/words_emas41s.json (speech-span ducking)
- Music: +3 dB relative bed, auto-ducked under speech spans
- SFX: -6 dB relative events, frame-locked to src/videos/emas41s/emas41Story.ts
- Output: audio/emas_41s_mix.wav (48 kHz stereo, exact voice duration, -15.0 LUFS / <= -1.0 dBTP)
"""
import json
import os
import re
import subprocess
import wave
import numpy as np

SR = 48000
FPS = 30.0
HERE = os.path.dirname(os.path.abspath(__file__))

# Locked timings from src/videos/emas41s/emas41Story.ts
FLASH_AT = [77, 451, 793]
KEY_XFADE = [128, 198, 337, 651, 1064]
KICK_SKID = 490
KICK_SINK = 836
KICK_SHATTER = 921


def read_mono_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch, sw, nframes = w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()
        raw = w.readframes(nframes)
    assert sr == SR, f"Expected {SR} Hz, got {sr} Hz"
    dtype = np.int16 if sw == 2 else np.int32
    scale = 32768.0 if sw == 2 else 2147483648.0
    x = np.frombuffer(raw, dtype=dtype).astype(np.float64) / scale
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    return x


def write_stereo_wav(path, L, R):
    n = len(L)
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-9)
    if peak > 0.95:
        g = 0.95 / peak
        L, R = L * g, R * g
    inter = np.empty(n * 2, dtype=np.int16)
    inter[0::2] = np.clip(L * 32767.0, -32767, 32767).astype(np.int16)
    inter[1::2] = np.clip(R * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(inter.tobytes())


def add_at(buf, t0, sig):
    n = len(buf)
    i0 = int(round(t0 * SR))
    if i0 >= n or i0 + len(sig) <= 0:
        return
    a = max(0, -i0)
    b = min(len(sig), n - i0)
    buf[i0 + a : i0 + b] += sig[a:b]


def words_duck_env(words, n, duck_db=-7.5, pad_pre=0.05, pad_post=0.14):
    active = np.zeros(n, dtype=np.float64)
    for w in words:
        i0 = max(0, int(round((w["start"] - pad_pre) * SR)))
        i1 = min(n, int(round((w["end"] + pad_post) * SR)))
        active[i0:i1] = 1.0
    smooth_k = int(0.06 * SR)
    held = np.convolve(active, np.ones(smooth_k) / smooth_k, mode="same")
    held = np.clip(held, 0.0, 1.0)
    duck_gain = 10.0 ** (duck_db / 20.0)
    return 1.0 - (1.0 - duck_gain) * held


def synth_whoosh(dur=0.22, amp=0.22, seed=19):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = np.random.default_rng(seed).normal(0, 1, n)
    lp = np.convolve(noise, np.ones(26) / 26, mode="same")
    hp = lp - np.convolve(lp, np.ones(120) / 120, mode="same")
    env = np.sin(np.pi * t) ** 1.8
    return amp * hp * env


def synth_tarmac_ambience(dur, amp=0.028, seed=101):
    n = int(round(dur * SR))
    noise = np.random.default_rng(seed).normal(0, 1, n)
    lp = np.convolve(noise, np.ones(95) / 95, mode="same")
    t = np.arange(n) / SR
    fade = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.25)
    return amp * lp * fade


def synth_hangar_murmur(dur, amp=0.045, seed=202):
    """Hangar bay air + subtle low office/bosses chuckle murmur (Beat 2)."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    air = np.convolve(rng.normal(0, 1, n), np.ones(110) / 110, mode="same") * 0.55
    # Gentle vocal-band-avoiding chuckle pulses (130-190 Hz)
    pulse = np.zeros(n, dtype=np.float64)
    for tc in [0.55, 0.85, 1.15, 1.75, 2.05, 2.35, 2.95]:
        if tc + 0.2 < dur:
            i0 = int(tc * SR)
            m = int(0.14 * SR)
            tm = np.arange(m) / SR
            c = (np.sin(2 * np.pi * 155 * tm) + 0.5 * np.sin(2 * np.pi * 235 * tm)) * np.sin(np.pi * tm / 0.14) ** 2
            pulse[i0 : i0 + m] += c * 0.45
    fade = np.minimum(1.0, t / 0.2) * np.minimum(1.0, (dur - t) / 0.2)
    return amp * (air + pulse) * fade


def synth_foam_step(amp=0.17, seed=47):
    t = np.arange(int(0.15 * SR)) / SR
    rng = np.random.default_rng(seed)
    puff = np.sin(2 * np.pi * (82 * np.exp(-t * 20) + 42) * t) * np.exp(-t * 24) * 0.45
    crunch_raw = rng.normal(0, 0.5, len(t)) * np.exp(-t * 36)
    crunch = crunch_raw - np.convolve(crunch_raw, np.ones(18) / 18, mode="same")
    return amp * (puff + crunch * 0.8)


def synth_storm_rain(dur, amp=0.085, seed=303):
    """Storm wind howl + rain hiss (Beat 3 & Beat 4)."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    raw = rng.normal(0, 1, n)
    wind = np.convolve(raw, np.ones(85) / 85, mode="same") * (0.7 + 0.3 * np.sin(2 * np.pi * 0.35 * t))
    rain = (raw - np.convolve(raw, np.ones(14) / 14, mode="same")) * 0.32
    fade = np.minimum(1.0, t / 0.25) * np.minimum(1.0, (dur - t) / 0.25)
    return amp * (wind + rain) * fade


def synth_tire_skid(dur=4.8, amp=0.14, seed=404):
    """Icy tire skid screech + wet slush spray starting at KICK f=490."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    wobble = 620.0 + 90.0 * np.sin(2 * np.pi * 1.9 * t)
    phase = 2 * np.pi * np.cumsum(wobble) / SR
    screech = (0.35 * np.sin(phase) + 0.20 * np.sin(2.03 * phase))
    spray = np.convolve(rng.normal(0, 0.6, n), np.ones(20) / 20, mode="same")
    env = np.minimum(1.0, t / 0.08) * np.minimum(1.0, (dur - t) / 0.35)
    return amp * (screech * 0.55 + spray * 0.65) * env


def synth_ocean_surf(dur, amp=0.095, seed=505):
    """Crashing ocean surf + tense low rumble (Beat 4)."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    surf = np.convolve(rng.normal(0, 1, n), np.ones(45) / 45, mode="same")
    wave_mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.42 * t)
    rumble = 0.35 * np.sin(2 * np.pi * 48.0 * t) + 0.20 * np.sin(2 * np.pi * 72.0 * t)
    fade = np.minimum(1.0, t / 0.2) * np.minimum(1.0, (dur - t) / 0.25)
    return amp * (surf * wave_mod + rumble) * fade


def synth_gear_thud(amp=0.34, seed=606):
    """Heavy landing gear sink thud at f=836."""
    t = np.arange(int(0.45 * SR)) / SR
    rng = np.random.default_rng(seed)
    sub = np.sin(2 * np.pi * (110.0 * np.exp(-t * 16.0) + 34.0) * t) * np.exp(-t * 10.0)
    crush = np.convolve(rng.normal(0, 0.45, len(t)), np.ones(16) / 16, mode="same") * np.exp(-t * 14.0)
    return amp * (sub * 0.85 + crush * 0.55)


def synth_foam_shatter(dur=1.4, amp=0.26, seed=707):
    """Crisp dry-foam shattering crunch burst at f=921."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    crisp = rng.normal(0, 1, n)
    bp = np.convolve(crisp, np.ones(8) / 8, mode="same") - np.convolve(crisp, np.ones(42) / 42, mode="same")
    crackles = (np.abs(rng.normal(0, 1, n)) > 2.1).astype(np.float64) * rng.normal(0, 1.5, n)
    env = np.minimum(1.0, t / 0.02) * np.exp(-t * 2.2)
    return amp * (bp * 0.75 + crackles * 0.55) * env


def synth_turbine_spooldown(dur=1.75, amp=0.14, seed=808):
    """Jet turbine spool-down to dead stop (f=1011..1063)."""
    n = int(round(dur * SR))
    t = np.arange(n) / SR
    u = t / dur
    f_turb = 460.0 * (1.0 - 0.82 * (u ** 0.85))
    phase = 2 * np.pi * np.cumsum(f_turb) / SR
    whine = 0.55 * np.sin(phase) + 0.25 * np.sin(2.0 * phase)
    air = np.convolve(np.random.default_rng(seed).normal(0, 0.35, n), np.ones(55) / 55, mode="same")
    env = np.minimum(1.0, t / 0.08) * np.maximum(0.0, 1.0 - (u ** 1.4))
    return amp * (whine + air) * env


def synth_music(n, dur):
    """6-beat documentary score across 41.38 s (D Mixolydian -> tense minor -> resolving D major)."""
    L = np.zeros(n, dtype=np.float64)
    R = np.zeros(n, dtype=np.float64)

    # 120 BPM (0.5 s beat)
    beat_idx = 0
    t = 0.0
    while t < dur - 1.5:
        if t < 11.23:  # Beat 1: Setup (D Mixolydian)
            seq = [293.66, 369.99, 440.00, 369.99, 329.63, 392.00, 440.00, 392.00]
            amp = 0.085
        elif t < 15.03:  # Beat 2: Mockery (lighter bounce)
            seq = [392.00, 440.00, 523.25, 440.00]
            amp = 0.075
        elif t < 26.43:  # Beats 3-4: Escalation & Stakes (D minor tension)
            seq = [293.66, 349.23, 440.00, 349.23, 261.63, 349.23, 440.00, 329.63]
            amp = 0.095
        elif t < 35.47:  # Beat 5: Snap & Payoff (decisive lift)
            seq = [293.66, 369.99, 440.00, 587.33, 440.00, 523.25, 587.33, 440.00]
            amp = 0.100
        else:  # Beat 6: Consequence
            seq = [293.66, 369.99, 440.00, 369.99]
            amp = 0.085

        f = seq[beat_idx % len(seq)]
        tm = np.arange(int(0.38 * SR)) / SR
        env = np.minimum(1.0, tm / 0.012) * np.exp(-tm * 3.2)
        sig = (0.78 * np.sin(2 * np.pi * f * tm) + 0.18 * np.sin(2 * np.pi * 2 * f * tm)) * env * amp
        pan = 0.90 if beat_idx % 2 == 0 else 1.10
        add_at(L, t, sig * (2.0 - pan))
        add_at(R, t, sig * pan)

        # Soft bass pulse
        tk = np.arange(int(0.18 * SR)) / SR
        if beat_idx % 2 == 0:
            bass_f = 73.42 if 15.03 <= t < 26.43 else 82.41
            d = np.sin(2 * np.pi * (bass_f * np.exp(-tk * 18) + 42.0) * tk) * np.exp(-tk * 14) * 0.14
        else:
            d = np.sin(2 * np.pi * 110.0 * tk) * np.exp(-tk * 22) * 0.05
        add_at(L, t, d)
        add_at(R, t, d)

        t += 0.5
        beat_idx += 1

    # Resolving D-major documentary chord tail at end of Beat 6
    t_tail = max(0.0, dur - 2.4)
    tt = np.arange(int((dur - t_tail) * SR)) / SR
    tail_env = np.minimum(1.0, tt / 0.08) * np.exp(-tt * 1.15)
    chord = (
        0.45 * np.sin(2 * np.pi * 146.83 * tt)
        + 0.30 * np.sin(2 * np.pi * 220.00 * tt)
        + 0.25 * np.sin(2 * np.pi * 293.66 * tt)
        + 0.18 * np.sin(2 * np.pi * 369.99 * tt)
    ) * tail_env * 0.10
    add_at(L, t_tail, chord * 0.96)
    add_at(R, t_tail, chord * 1.04)

    return L, R


def master_loudnorm(raw_path, out_path):
    """Master to -15.0 LUFS integrated, <= -1.0 dBTP true peak via 2-pass ffmpeg loudnorm."""
    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_path,
            "-af", "loudnorm=I=-15.0:TP=-1.0:LRA=7.0:print_format=json",
            "-f", "null", "NUL",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if m:
        stats = json.loads(m.group(0))
        af = (
            f"loudnorm=I=-15.0:TP=-1.0:LRA=7.0:linear=true"
            f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
            f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
            f":offset={stats['target_offset']}"
        )
    else:
        af = "loudnorm=I=-15.0:TP=-1.0:LRA=7.0"
    subprocess.run(
        ["ffmpeg", "-y", "-i", raw_path, "-af", af, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", out_path],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    p2 = subprocess.run(
        ["ffmpeg", "-i", out_path, "-af", "ebur128=peak=true", "-f", "null", "NUL"],
        capture_output=True, text=True, check=True,
    )
    i_matches = re.findall(r"I:\s*([-\d.]+)\s*LUFS", p2.stderr)
    tp_matches = re.findall(r"Peak:\s*([-\d.]+)\s*dBFS", p2.stderr)
    print(f"Mastered {out_path}: I={i_matches[-1] if i_matches else '?'} LUFS, TP={tp_matches[-1] if tp_matches else '?'} dBTP")


def main():
    voice_path = os.path.join(HERE, "voice_emas41s.wav")
    words_path = os.path.join(HERE, "words_emas41s.json")
    voice = read_mono_wav(voice_path)
    n = len(voice)
    dur = n / SR

    with open(words_path, "r", encoding="utf-8") as f:
        words = json.load(f)

    duck = words_duck_env(words, n, duck_db=-7.5)

    # Music bed (+3 dB relative standard) ducked under speech
    mL, mR = synth_music(n, dur)
    music_gain = 10.0 ** (3.0 / 20.0) * 0.50
    mL *= duck * music_gain
    mR *= duck * music_gain

    # SFX events (-6 dB relative standard) frame-locked to emas41Story.ts
    sfxL = np.zeros(n, dtype=np.float64)
    sfxR = np.zeros(n, dtype=np.float64)
    sfx_gain = 10.0 ** (-6.0 / 20.0)

    # Scene-cut whooshes on FLASH_AT & key XFADE transitions
    for idx, f_cut in enumerate(FLASH_AT + KEY_XFADE):
        amp = 0.24 if f_cut in FLASH_AT else 0.18
        w = synth_whoosh(dur=0.22, amp=amp, seed=19 + idx * 5)
        add_at(sfxL, max(0.0, f_cut / FPS - 0.08), w)
        add_at(sfxR, max(0.0, f_cut / FPS - 0.08), w)

    # Beat 1 (0..336): tarmac/hangar ambience + subtle EMAS footsteps (f=135..197)
    amb1 = synth_tarmac_ambience(337 / FPS, amp=0.030, seed=101)
    add_at(sfxL, 0.0, amb1)
    add_at(sfxR, 0.0, amb1)
    for i, f_step in enumerate([135, 149, 163, 177, 191]):
        step = synth_foam_step(amp=0.18, seed=47 + i)
        pan_r = 1.15 - i * 0.07
        add_at(sfxL, f_step / FPS, step * (2.0 - pan_r))
        add_at(sfxR, f_step / FPS, step * pan_r)

    # Beat 2 (337..450): hangar bay ambience + chuckle/office murmur
    murmur = synth_hangar_murmur((451 - 337) / FPS, amp=0.055, seed=202)
    add_at(sfxL, 337 / FPS, murmur * 1.08)
    add_at(sfxR, 337 / FPS, murmur * 0.92)

    # Beat 3 (451..650): storm wind + rain + icy tire skid screech at KICKS f=490
    storm3 = synth_storm_rain((651 - 451) / FPS, amp=0.095, seed=303)
    add_at(sfxL, 451 / FPS, storm3)
    add_at(sfxR, 451 / FPS, storm3)
    skid = synth_tire_skid(dur=(648 - KICK_SKID) / FPS, amp=0.16, seed=404)
    add_at(sfxL, KICK_SKID / FPS, skid * 0.94)
    add_at(sfxR, KICK_SKID / FPS, skid * 1.06)

    # Beat 4 (651..792): ocean surf + storm wind + tense low rumble
    surf4 = synth_ocean_surf((793 - 651) / FPS, amp=0.105, seed=505)
    add_at(sfxL, 651 / FPS, surf4 * 1.06)
    add_at(sfxR, 651 / FPS, surf4 * 0.94)

    # Beat 5 (793..1063): heavy gear thud f=836, dry-foam shatter f=921, turbine spool-down f=1011..1063
    thud = synth_gear_thud(amp=0.38, seed=606)
    add_at(sfxL, KICK_SINK / FPS, thud)
    add_at(sfxR, KICK_SINK / FPS, thud)

    shatter = synth_foam_shatter(dur=1.5, amp=0.28, seed=707)
    add_at(sfxL, KICK_SHATTER / FPS, shatter * 1.08)
    add_at(sfxR, KICK_SHATTER / FPS, shatter * 0.92)

    spool = synth_turbine_spooldown(dur=(1064 - 1011) / FPS, amp=0.14, seed=808)
    add_at(sfxL, 1011 / FPS, spool * 0.95)
    add_at(sfxR, 1011 / FPS, spool * 1.05)

    # Beat 6 (1064..1241): clean tarmac ambience
    amb6 = synth_tarmac_ambience(dur - (1064 / FPS), amp=0.028, seed=909)
    add_at(sfxL, 1064 / FPS, amb6)
    add_at(sfxR, 1064 / FPS, amb6)

    sfxL *= duck * sfx_gain
    sfxR *= duck * sfx_gain

    mixL = voice + mL + sfxL
    mixR = voice + mR + sfxR

    raw_path = os.path.join(HERE, "emas_41s_mix_raw.wav")
    out_path = os.path.join(HERE, "emas_41s_mix.wav")
    write_stereo_wav(raw_path, mixL, mixR)
    master_loudnorm(raw_path, out_path)


if __name__ == "__main__":
    main()
