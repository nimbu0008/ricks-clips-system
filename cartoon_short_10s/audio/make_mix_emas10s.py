import os
import wave
import numpy as np

SR = 48000
DUR = 10.0
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))


def read_mono_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
        raw = w.readframes(w.getnframes())
    assert sr == SR, f"Expected {SR}, got {sr}"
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


def speech_duck_env(voice, duck_db=-6.5, thresh=0.015):
    """Compute smooth ducking envelope from voice RMS so SFX/music never mask speech."""
    win = int(0.04 * SR)
    sq = voice ** 2
    rms = np.sqrt(np.convolve(sq, np.ones(win) / win, mode="same") + 1e-12)
    active = (rms > thresh).astype(np.float64)
    # Asymmetric-style smoothing via 80ms box filter + 180ms tail hold
    hold = int(0.16 * SR)
    held = np.maximum.accumulate(active) if False else np.convolve(active, np.ones(hold), mode="same")
    held = np.clip(held, 0.0, 1.0)
    smooth_k = int(0.08 * SR)
    held = np.convolve(held, np.ones(smooth_k) / smooth_k, mode="same")
    duck_gain = 10.0 ** (duck_db / 20.0)
    return 1.0 - (1.0 - duck_gain) * held


def synth_whoosh(dur=0.26, amp=0.20, seed=19):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = np.random.default_rng(seed).normal(0, 1, n)
    lp = np.convolve(noise, np.ones(28) / 28, mode="same")
    hp = lp - np.convolve(lp, np.ones(120) / 120, mode="same")
    env = np.sin(np.pi * t) ** 1.8
    return amp * hp * env


def synth_concrete_rubble(amp=0.22, seed=31):
    """Dull concrete chunk settle + gravel grit for torn runway rubble (Shot 2)."""
    t = np.arange(int(0.18 * SR)) / SR
    rng = np.random.default_rng(seed)
    thud = np.sin(2 * np.pi * (95 * np.exp(-t * 24) + 38) * t) * np.exp(-t * 28) * 0.65
    grit = rng.normal(0, 0.35, len(t)) * np.exp(-t * 42)
    grit = np.convolve(grit, np.ones(8) / 8, mode="same")
    return amp * (thud + grit)


def synth_foam_step(amp=0.18, seed=47):
    """Crushable cellular-concrete / EMAS foam footstep (Shot 3)."""
    t = np.arange(int(0.16 * SR)) / SR
    rng = np.random.default_rng(seed)
    puff = np.sin(2 * np.pi * (82 * np.exp(-t * 20) + 42) * t) * np.exp(-t * 24) * 0.45
    crunch_raw = rng.normal(0, 0.5, len(t)) * np.exp(-t * 36)
    crunch = crunch_raw - np.convolve(crunch_raw, np.ones(18) / 18, mode="same")
    return amp * (puff + crunch * 0.8)


def synth_tarmac_ambience(dur=10.0):
    """Very subtle airport wind/tarmac air bed, band-limited away from voice presence."""
    n = int(dur * SR)
    rng = np.random.default_rng(101)
    noise = rng.normal(0, 1, n)
    lp = np.convolve(noise, np.ones(90) / 90, mode="same")
    # Gentle fade in/out
    t = np.arange(n) / SR
    fade = np.minimum(1.0, t / 0.3) * np.minimum(1.0, (dur - t) / 0.3)
    return 0.035 * lp * fade


def synth_compressor_hum(dur=2.2):
    """Subtle machinery cart hum for Shot 2 (f=65..135)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = (
        0.55 * np.sin(2 * np.pi * 62.0 * t)
        + 0.30 * np.sin(2 * np.pi * 124.0 * t)
        + 0.15 * np.sin(2 * np.pi * 186.0 * t)
    )
    pulse = 0.85 + 0.15 * np.sin(2 * np.pi * 6.0 * t)
    env = np.minimum(1.0, t / 0.15) * np.minimum(1.0, (dur - t) / 0.2)
    return 0.032 * sig * pulse * env


def synth_jet_approach(dur=3.15):
    """Subtle approaching $300M jet rumble + soft turbine whine for Shot 4 (f=205..300)."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    rng = np.random.default_rng(88)
    rumble = np.convolve(rng.normal(0, 1, n), np.ones(65) / 65, mode="same")
    # Gentle Doppler turbine pitch sweep
    f_turb = 340.0 + 95.0 * u - 40.0 * (u ** 2)
    phase = 2 * np.pi * np.cumsum(f_turb) / SR
    turbine = 0.18 * np.sin(phase) + 0.07 * np.sin(2 * phase)
    swell = (0.25 + 0.75 * (u ** 1.3)) * np.minimum(1.0, (dur - t) / 0.25)
    return 0.11 * (rumble * 0.85 + turbine) * swell


def synth_music():
    """Light, steady documentary marimba/pluck + soft bass pulse (never competing with voice)."""
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)
    # 120 BPM (0.5s beat), D major / Mixolydian light investigative feel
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
        sig = (0.78 * np.sin(2 * np.pi * f * tm) + 0.18 * np.sin(2 * np.pi * 2 * f * tm)) * env * 0.075
        pan = 0.90 if idx % 2 == 0 else 1.10
        add_at(L, t0, sig * (2.0 - pan))
        add_at(R, t0, sig * pan)

    # Soft bass pulse on downbeats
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


def main():
    voice_path = os.path.join(HERE, "voice_emas10s.wav")
    voice = read_mono_wav(voice_path)

    # Smooth speech-driven ducking envelope
    duck = speech_duck_env(voice, duck_db=-6.5, thresh=0.014)

    mL, mR = synth_music()
    mL *= duck
    mR *= duck

    sfxL = np.zeros(N, dtype=np.float64)
    sfxR = np.zeros(N, dtype=np.float64)

    # 1. Airport tarmac ambience across full 10s
    amb = synth_tarmac_ambience(DUR)
    add_at(sfxL, 0.0, amb)
    add_at(sfxR, 0.0, amb)

    # 2. Shot transitions (f=65 -> 2.167s, f=135 -> 4.500s, f=205 -> 6.833s)
    for t_cut, seed in [(2.10, 19), (4.42, 23), (6.75, 29)]:
        w = synth_whoosh(dur=0.24, amp=0.22, seed=seed)
        add_at(sfxL, t_cut, w)
        add_at(sfxR, t_cut, w)

    # 3. Shot 2 (2.17..4.50s): Hangar apron compressor hum + concrete rubble settles
    comp = synth_compressor_hum(2.2)
    add_at(sfxL, 2.20, comp * 1.1)
    add_at(sfxR, 2.20, comp * 0.9)
    for t_rub, s in [(2.67, 31), (3.50, 37)]:
        rub = synth_concrete_rubble(amp=0.20, seed=s)
        add_at(sfxL, t_rub, rub * 1.15)
        add_at(sfxR, t_rub, rub * 0.85)

    # 4. Shot 3 (4.50..6.83s): Engineer walking 3/4 left along crushable EMAS foam blocks
    for i, t_step in enumerate([4.67, 5.13, 5.60, 6.07, 6.53]):
        step = synth_foam_step(amp=0.20, seed=47 + i)
        pan_r = 1.15 - i * 0.07  # subtle right-to-left walk movement
        add_at(sfxL, t_step, step * (2.0 - pan_r))
        add_at(sfxR, t_step, step * pan_r)

    # 5. Shot 4 (6.83..10.00s): Approaching $300M jet rumble & turbine swell
    jet = synth_jet_approach(3.15)
    add_at(sfxL, 6.83, jet * 0.92)
    add_at(sfxR, 6.83, jet * 1.08)

    # Duck SFX slightly under speech so voice is always crystal clear
    sfxL *= duck
    sfxR *= duck

    # Voice centered, clean, prominent; music + SFX supportive underneath
    mixL = voice * 1.0 + mL * 0.65 + sfxL * 0.70
    mixR = voice * 1.0 + mR * 0.65 + sfxR * 0.70

    raw_path = os.path.join(HERE, "emas_10s_mix_raw.wav")
    write_stereo_wav(raw_path, mixL, mixR)
    print("Wrote", raw_path)


if __name__ == "__main__":
    main()
