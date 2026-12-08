import json
import os
import wave
import numpy as np

SR = 48000
DUR = 10.0
N = int(SR * DUR)
HERE = os.path.dirname(os.path.abspath(__file__))

def read_mono_wav(path):
    with wave.open(path, "rb") as w:
        sr, ch = w.getframerate(), w.getnchannels()
        raw = w.readframes(w.getnframes())
    assert sr == SR
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0
    if ch > 1:
        x = x.reshape(-1, ch).mean(axis=1)
    out = np.zeros(N, dtype=np.float64)
    out[:min(N, len(x))] = x[:N]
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
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(inter.tobytes())

def add_at(buf, t0, sig):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 + len(sig) <= 0: return
    a, b = max(0, -i0), min(len(sig), N - i0)
    buf[i0 + a:i0 + b] += sig[a:b]

def synth_steam(dur=3.2):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = np.random.default_rng(31).normal(0, 1, n)
    hp = noise - np.convolve(noise, np.ones(18) / 18, mode="same")
    env = np.sin(np.pi * t) ** 0.7 * (1 - 0.55 * t)
    return 0.14 * hp * env

def synth_wrench_clink():
    t = np.arange(int(0.25 * SR)) / SR
    return 0.25 * (np.sin(2 * np.pi * 1650 * t) * np.exp(-t * 28) + np.sin(2 * np.pi * 2480 * t) * np.exp(-t * 34) * 0.5)

def synth_creak():
    t = np.arange(int(0.35 * SR)) / SR
    f = 180 + 90 * np.sin(2 * np.pi * 14 * t)
    return 0.22 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.35)

def synth_crunch():
    t = np.arange(int(0.95 * SR)) / SR
    rng = np.random.default_rng(88)
    boom = np.sin(2 * np.pi * (135 * np.exp(-t * 16) + 36) * t) * np.exp(-t * 7.5) * 0.95
    metal1 = np.sin(2 * np.pi * 410 * t) * np.exp(-t * 14) * 0.45
    metal2 = np.sin(2 * np.pi * 920 * t) * np.exp(-t * 22) * 0.35
    crack = rng.normal(0, 0.9, len(t)) * np.exp(-t * 32)
    return 0.72 * (boom + metal1 + metal2 + crack)

def synth_music():
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)
    mel = [
        (0.0, 0.45, 261.63), (0.5, 0.45, 311.13), (1.0, 0.45, 349.23), (1.5, 0.45, 392.00),
        (2.0, 0.45, 349.23), (2.5, 0.45, 311.13), (3.0, 0.45, 261.63),
        (3.5, 0.55, 233.08), (4.2, 0.55, 261.63), (4.9, 0.55, 293.66), (5.6, 0.55, 311.13), (6.3, 0.55, 349.23),
        (7.8, 0.45, 392.00), (8.3, 0.45, 466.16), (8.8, 1.1, 523.25),
    ]
    for t0, dur, f in mel:
        tm = np.arange(int(dur * SR)) / SR
        env = np.minimum(1.0, tm / 0.02) * np.exp(-tm * (1.8 if dur < 0.8 else 1.2))
        sig = (0.65 * np.sin(2 * np.pi * f * tm) + 0.25 * np.sin(4 * np.pi * f * tm) + 0.1 * np.sin(6 * np.pi * f * tm)) * env * 0.13
        add_at(L, t0, sig * 0.92); add_at(R, t0, sig * 1.08)
    return L, R

def main():
    voice = read_mono_wav(os.path.join(HERE, "voice_drum.wav"))
    with open(os.path.join(HERE, "words_drum.json"), "r", encoding="utf-8-sig") as f:
        words = json.load(f)

    env = np.ones(N, dtype=np.float64)
    for w in words:
        a = max(0, int((w["start"] - 0.08) * SR))
        b = min(N, int((w["end"] + 0.28) * SR))
        env[a:b] = 0.62
    k = int(0.06 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")

    mL, mR = synth_music()
    mL *= env * 0.60; mR *= env * 0.60

    sfxL = np.zeros(N, dtype=np.float64)
    sfxR = np.zeros(N, dtype=np.float64)

    # Steam hiss (0..3.2s)
    st = synth_steam(3.2)
    add_at(sfxL, 0.1, st); add_at(sfxR, 0.1, st)

    # Wrench clinks while sealing (0.5s, 1.1s)
    cl = synth_wrench_clink()
    add_at(sfxL, 0.52, cl); add_at(sfxR, 0.52, cl)
    add_at(sfxL, 1.05, cl); add_at(sfxR, 1.05, cl)

    # Cooling creaks (4.6s, 6.2s)
    cr = synth_creak()
    add_at(sfxL, 4.6, cr); add_at(sfxR, 4.6, cr)
    add_at(sfxL, 6.2, cr); add_at(sfxR, 6.2, cr)

    # Metallic implosion crunch at 7.30s (f=219, 2f before "crushed")
    imp = synth_crunch()
    add_at(sfxL, 7.30, imp * 1.05); add_at(sfxR, 7.30, imp * 0.95)

    mixL = voice * 0.95 + mL + sfxL * 0.55
    mixR = voice * 0.95 + mR + sfxR * 0.55
    write_stereo_wav(os.path.join(HERE, "mix_drum_raw.wav"), mixL, mixR)
    print("Wrote mix_drum_raw.wav")

if __name__ == "__main__":
    main()
