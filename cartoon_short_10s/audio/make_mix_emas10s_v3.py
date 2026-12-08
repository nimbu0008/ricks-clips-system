"""Fresh v3 audio mix & mastering script for emas10s_v3 (300 frames @ 30 fps).

Targets (per Agent 07 spec):
- Voice: audio/voice_emas10s_v3.wav (48 kHz mono, 10.000 s, unchanged)
- Word timings: audio/words_emas10s_v3.json (speech-span ducking)
- Music: +3 dB relative bed, auto-ducked under speech spans
- SFX: -6 dB relative events, frame-locked to Agent 05 shot cuts & physics
- Output: audio/emas_10s_v3_mix.wav mastered to -15.0 LUFS integrated, <= -1.0 dBTP true peak
"""
import json
import os
import re
import subprocess
import wave
import numpy as np

SR = 48000
DUR = 10.0
N = int(SR * DUR)
FPS = 30.0
HERE = os.path.dirname(os.path.abspath(__file__))

# Update these frame indices once Agent 05 locks exact shot timings for emas10s_v3:
# Shot 1: 0..cut1 | Shot 2: cut1..cut2 | Shot 3: cut2..cut3 | Shot 4: cut3..300
SHOT_CUT_FRAMES = [77, 128, 198]
KICK_FRAMES = [31, 228]


def read_mono_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(w.getnframes())
    assert sr == SR, f"Expected {SR} Hz, got {sr} Hz"
    dtype = np.int16 if sw == 2 else np.int32
    scale = 32768.0 if sw == 2 else 2147483648.0
    x = np.frombuffer(raw, dtype=dtype).astype(np.float64) / scale
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    out = np.zeros(N, dtype=np.float64)
    out[: min(N, len(x))] = x[:N]
    return out


def write_stereo_wav(path, L, R):
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-9)
    if peak > 0.95:
        g = 0.95 / peak
        L, R = L * g, R * g
    inter = np.empty(N * 2, dtype=np.int16)
    inter[0::2] = np.clip(L * 32767.0, -32767, 32767).astype(np.int16)
    inter[1::2] = np.clip(R * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(inter.tobytes())


def add_at(buf, t0, sig):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 + len(sig) <= 0:
        return
    a = max(0, -i0)
    b = min(len(sig), N - i0)
    buf[i0 + a : i0 + b] += sig[a:b]


def words_duck_env(words, duck_db=-7.5, pad_pre=0.05, pad_post=0.14):
    """Build smooth ducking envelope from verified words_emas10s_v3.json speech spans."""
    active = np.zeros(N, dtype=np.float64)
    for w in words:
        i0 = max(0, int(round((w["start"] - pad_pre) * SR)))
        i1 = min(N, int(round((w["end"] + pad_post) * SR)))
        active[i0:i1] = 1.0
    smooth_k = int(0.06 * SR)
    held = np.convolve(active, np.ones(smooth_k) / smooth_k, mode="same")
    held = np.clip(held, 0.0, 1.0)
    duck_gain = 10.0 ** (duck_db / 20.0)
    return 1.0 - (1.0 - duck_gain) * held


def synth_kick_impact(amp=0.26, seed=11):
    """Punchy impact/kick accent for locked whip/beat frames."""
    t = np.arange(int(0.18 * SR)) / SR
    rng = np.random.default_rng(seed)
    sub = np.sin(2 * np.pi * (125.0 * np.exp(-t * 28.0) + 42.0) * t) * np.exp(-t * 20.0) * 0.80
    snap = np.convolve(rng.normal(0, 0.35, len(t)), np.ones(6) / 6, mode="same") * np.exp(-t * 55.0)
    return amp * (sub + snap)


def synth_whoosh(dur=0.22, amp=0.18, seed=19):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = np.random.default_rng(seed).normal(0, 1, n)
    lp = np.convolve(noise, np.ones(28) / 28, mode="same")
    hp = lp - np.convolve(lp, np.ones(120) / 120, mode="same")
    env = np.sin(np.pi * t) ** 1.8
    return amp * hp * env


def synth_concrete_rubble(amp=0.18, seed=31):
    t = np.arange(int(0.18 * SR)) / SR
    rng = np.random.default_rng(seed)
    thud = np.sin(2 * np.pi * (95 * np.exp(-t * 24) + 38) * t) * np.exp(-t * 28) * 0.65
    grit = rng.normal(0, 0.35, len(t)) * np.exp(-t * 42)
    grit = np.convolve(grit, np.ones(8) / 8, mode="same")
    return amp * (thud + grit)


def synth_foam_step(amp=0.16, seed=47):
    t = np.arange(int(0.16 * SR)) / SR
    rng = np.random.default_rng(seed)
    puff = np.sin(2 * np.pi * (82 * np.exp(-t * 20) + 42) * t) * np.exp(-t * 24) * 0.45
    crunch_raw = rng.normal(0, 0.5, len(t)) * np.exp(-t * 36)
    crunch = crunch_raw - np.convolve(crunch_raw, np.ones(18) / 18, mode="same")
    return amp * (puff + crunch * 0.8)


def synth_tarmac_ambience(dur=10.0):
    n = int(dur * SR)
    rng = np.random.default_rng(101)
    noise = rng.normal(0, 1, n)
    lp = np.convolve(noise, np.ones(90) / 90, mode="same")
    t = np.arange(n) / SR
    fade = np.minimum(1.0, t / 0.02) * np.minimum(1.0, (dur - t) / 0.02)
    return 0.048 * lp * fade


def synth_compressor_hum(dur=2.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = (
        0.55 * np.sin(2 * np.pi * 62.0 * t)
        + 0.30 * np.sin(2 * np.pi * 124.0 * t)
        + 0.15 * np.sin(2 * np.pi * 186.0 * t)
    )
    pulse = 0.85 + 0.15 * np.sin(2 * np.pi * 6.0 * t)
    env = np.minimum(1.0, t / 0.15) * np.minimum(1.0, (dur - t) / 0.2)
    return 0.030 * sig * pulse * env


def synth_jet_approach(dur=3.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    rng = np.random.default_rng(88)
    rumble = np.convolve(rng.normal(0, 1, n), np.ones(65) / 65, mode="same")
    f_turb = 340.0 + 95.0 * u - 40.0 * (u ** 2)
    phase = 2 * np.pi * np.cumsum(f_turb) / SR
    turbine = 0.18 * np.sin(phase) + 0.07 * np.sin(2 * phase)
    swell = (0.25 + 0.75 * (u ** 1.3)) * np.minimum(1.0, (dur - t) / 0.25)
    return 0.10 * (rumble * 0.85 + turbine) * swell


def synth_music():
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)

    # Continuous warm D-major/Mixolydian pad bed (prevents silent dips below -40 dBFS)
    t_all = np.arange(N) / SR
    pad_fade = np.minimum(1.0, t_all / 0.02) * np.minimum(1.0, (DUR - t_all) / 0.02)
    pad_l = (
        0.48 * np.sin(2 * np.pi * 146.83 * t_all)
        + 0.30 * np.sin(2 * np.pi * 220.00 * t_all)
        + 0.22 * np.sin(2 * np.pi * 293.66 * t_all)
        + 0.12 * np.sin(2 * np.pi * 369.99 * t_all)
    ) * 0.038 * pad_fade
    pad_r = (
        0.48 * np.sin(2 * np.pi * 146.83 * t_all + 0.15)
        + 0.30 * np.sin(2 * np.pi * 220.00 * t_all + 0.25)
        + 0.22 * np.sin(2 * np.pi * 293.66 * t_all + 0.10)
        + 0.12 * np.sin(2 * np.pi * 369.99 * t_all + 0.30)
    ) * 0.038 * pad_fade
    L += pad_l
    R += pad_r

    notes = [
        (0.0, 0.38, 293.66), (0.5, 0.38, 369.99), (1.0, 0.38, 440.00), (1.5, 0.38, 369.99),
        (2.0, 0.38, 329.63), (2.5, 0.38, 392.00), (3.0, 0.38, 440.00), (3.5, 0.38, 392.00),
        (4.0, 0.38, 293.66), (4.5, 0.38, 369.99), (5.0, 0.38, 440.00), (5.5, 0.38, 523.25),
        (6.0, 0.38, 440.00), (6.5, 0.38, 392.00),
        (7.0, 0.42, 329.63), (7.5, 0.42, 392.00), (8.0, 0.42, 440.00), (8.5, 1.30, 587.33),
    ]
    for idx, (t0, dur, f) in enumerate(notes):
        tm = np.arange(int(dur * SR)) / SR
        env = np.minimum(1.0, tm / 0.012) * np.exp(-tm * (3.4 if dur < 0.8 else 1.5))
        sig = (0.78 * np.sin(2 * np.pi * f * tm) + 0.18 * np.sin(2 * np.pi * 2 * f * tm)) * env * 0.08
        pan = 0.90 if idx % 2 == 0 else 1.10
        add_at(L, t0, sig * (2.0 - pan))
        add_at(R, t0, sig * pan)

    for k in range(20):
        t0 = k * 0.5
        if t0 > 9.3:
            continue
        tk = np.arange(int(0.16 * SR)) / SR
        if k % 2 == 0:
            d = np.sin(2 * np.pi * (85 * np.exp(-tk * 22) + 45) * tk) * np.exp(-tk * 16) * 0.14
        else:
            d = np.sin(2 * np.pi * 110 * tk) * np.exp(-tk * 24) * 0.05
        add_at(L, t0, d)
        add_at(R, t0, d)
    return L, R


def master_loudnorm(raw_path, out_path):
    """Master to -15.0 LUFS integrated, -1.5 dBTP true peak (within -2.9..-1.1 dBTP) via 2-pass ffmpeg loudnorm."""
    p1 = subprocess.run(
        [
            "ffmpeg", "-y", "-i", raw_path,
            "-af", "loudnorm=I=-15.0:TP=-1.5:LRA=7.0:print_format=json",
            "-f", "null", "NUL",
        ],
        capture_output=True, text=True, check=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if m:
        stats = json.loads(m.group(0))
        af = (
            f"loudnorm=I=-15.0:TP=-1.5:LRA=7.0:linear=true"
            f":measured_I={stats['input_i']}:measured_TP={stats['input_tp']}"
            f":measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}"
            f":offset={stats['target_offset']}"
        )
    else:
        af = "loudnorm=I=-15.0:TP=-1.5:LRA=7.0"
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
    i_val = i_matches[-1] if i_matches else "?"
    tp_val = tp_matches[-1] if tp_matches else "?"
    print(f"Mastered {out_path}: I={i_val} LUFS, TP={tp_val} dBTP")


def main():
    voice_path = os.path.join(HERE, "voice_emas10s_v3.wav")
    words_path = os.path.join(HERE, "words_emas10s_v3.json")
    voice = read_mono_wav(voice_path)
    with open(words_path, "r", encoding="utf-8") as f:
        words = json.load(f)

    duck = words_duck_env(words, duck_db=-5.5)

    # Music bed (+3 dB relative standard) ducked under speech
    mL, mR = synth_music()
    music_gain = 10.0 ** (3.0 / 20.0) * 0.55
    mL *= duck * music_gain
    mR *= duck * music_gain

    # SFX events (-6 dB relative standard) locked to shot cuts
    sfxL = np.zeros(N, dtype=np.float64)
    sfxR = np.zeros(N, dtype=np.float64)
    sfx_gain = 10.0 ** (-6.0 / 20.0)

    amb = synth_tarmac_ambience(DUR)
    add_at(sfxL, 0.0, amb)
    add_at(sfxR, 0.0, amb)

    cut_times = [f / FPS for f in SHOT_CUT_FRAMES]
    for idx, t_cut in enumerate(cut_times):
        w = synth_whoosh(dur=0.22, amp=0.20, seed=19 + idx * 4)
        add_at(sfxL, max(0.0, t_cut - 0.08), w)
        add_at(sfxR, max(0.0, t_cut - 0.08), w)

    for idx, kf in enumerate(KICK_FRAMES):
        k_sig = synth_kick_impact(amp=0.26, seed=11 + idx * 7)
        add_at(sfxL, kf / FPS, k_sig)
        add_at(sfxR, kf / FPS, k_sig)

    t_s2, t_s3, t_s4 = cut_times
    comp = synth_compressor_hum(max(0.5, t_s3 - t_s2))
    add_at(sfxL, t_s2, comp * 1.1)
    add_at(sfxR, t_s2, comp * 0.9)

    for offset, s in [(0.45, 31), (1.25, 37)]:
        if t_s2 + offset < t_s3:
            rub = synth_concrete_rubble(amp=0.18, seed=s)
            add_at(sfxL, t_s2 + offset, rub * 1.15)
            add_at(sfxR, t_s2 + offset, rub * 0.85)

    step_t = t_s3 + 0.15
    i = 0
    while step_t < t_s4 - 0.10:
        step = synth_foam_step(amp=0.18, seed=47 + i)
        pan_r = max(0.8, 1.15 - i * 0.07)
        add_at(sfxL, step_t, step * (2.0 - pan_r))
        add_at(sfxR, step_t, step * pan_r)
        step_t += 0.46
        i += 1

    jet = synth_jet_approach(max(0.5, DUR - t_s4))
    add_at(sfxL, t_s4, jet * 0.92)
    add_at(sfxR, t_s4, jet * 1.08)

    sfxL *= duck * sfx_gain
    sfxR *= duck * sfx_gain

    mixL = voice + mL + sfxL
    mixR = voice + mR + sfxR

    raw_path = os.path.join(HERE, "emas_10s_v3_mix_raw.wav")
    out_path = os.path.join(HERE, "emas_10s_v3_mix.wav")
    write_stereo_wav(raw_path, mixL, mixR)
    master_loudnorm(raw_path, out_path)


if __name__ == "__main__":
    main()
