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
        sr, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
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

def synth_whoosh(dur=0.35, amp=0.3):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    noise = np.random.default_rng(11).normal(0, 1, n)
    lp = np.convolve(noise, np.ones(22) / 22, mode="same")
    return amp * lp * (np.sin(np.pi * t) ** 1.6)

def synth_fall_whistle(dur=2.6):
    t = np.arange(int(dur * SR)) / SR
    u = t / dur
    freq = 720 * np.exp(-1.15 * u)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.sin(np.pi * u) ** 0.8 * (0.25 + 0.75 * u)
    return 0.14 * np.sin(phase) * env

def synth_slam():
    t = np.arange(int(0.65 * SR)) / SR
    rng = np.random.default_rng(77)
    boom = np.sin(2 * np.pi * (120 * np.exp(-t * 18) + 38) * t) * np.exp(-t * 9) * 0.9
    crack = rng.normal(0, 0.8, len(t)) * np.exp(-t * 42)
    stone = np.sin(2 * np.pi * 190 * t) * np.exp(-t * 28) * 0.45
    return 0.65 * (boom + crack + stone)

def synth_music():
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)
    rng = np.random.default_rng(55)
    # Light baroque-march pizzicato + brass
    notes = [
        (0.0, 0.35, 392.00), (0.4, 0.35, 493.88), (0.8, 0.35, 587.33), (1.2, 0.35, 493.88),
        (1.6, 0.35, 523.25), (2.0, 0.35, 587.33), (2.4, 0.35, 659.25),
        (2.8, 0.35, 587.33), (3.2, 0.35, 523.25), (3.6, 0.35, 493.88), (4.0, 0.35, 440.00),
        (4.4, 0.35, 392.00), (4.8, 0.35, 440.00), (5.2, 0.35, 493.88),
        # Golden resolution
        (7.4, 0.4, 392.00), (7.8, 0.4, 493.88), (8.2, 0.4, 587.33), (8.6, 1.2, 783.99),
    ]
    for t0, dur, f in notes:
        tm = np.arange(int(dur * SR)) / SR
        env = np.minimum(1.0, tm / 0.015) * np.exp(-tm * (2.6 if dur < 0.8 else 1.2))
        sig = (0.7 * np.sin(2 * np.pi * f * tm) + 0.22 * np.sin(4 * np.pi * f * tm) + 0.08 * np.sin(6 * np.pi * f * tm)) * env * 0.13
        add_at(L, t0, sig * 0.92); add_at(R, t0, sig * 1.08)
    for k in range(18):
        t0 = k * 0.4
        if 5.5 < t0 < 7.3 or t0 > 9.4: continue
        tk = np.arange(int(0.14 * SR)) / SR
        if k % 2 == 0:
            d = np.sin(2 * np.pi * (90 * np.exp(-tk * 24) + 42) * tk) * np.exp(-tk * 16) * 0.25
        else:
            d = rng.normal(0, 0.14, len(tk)) * np.exp(-tk * 38)
        add_at(L, t0, d); add_at(R, t0, d)
    return L, R

def main():
    voice = read_mono_wav(os.path.join(HERE, "voice_pisa.wav"))
    with open(os.path.join(HERE, "words_pisa.json"), "r", encoding="utf-8-sig") as f:
        words = json.load(f)

    env = np.ones(N, dtype=np.float64)
    for w in words:
        a = max(0, int((w["start"] - 0.08) * SR))
        b = min(N, int((w["end"] + 0.30) * SR))
        env[a:b] = 0.62
    k = int(0.06 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")

    mL, mR = synth_music()
    mL *= env * 0.55; mR *= env * 0.55

    sfxL = np.zeros(N, dtype=np.float64)
    sfxR = np.zeros(N, dtype=np.float64)

    w1 = synth_whoosh(0.3, 0.28)
    add_at(sfxL, 2.35, w1); add_at(sfxR, 2.35, w1)

    wh = synth_fall_whistle(2.6)
    add_at(sfxL, 3.45, wh); add_at(sfxR, 3.45, wh)

    sl = synth_slam()
    add_at(sfxL, 6.06, sl * 1.05); add_at(sfxR, 6.06, sl * 0.95)

    w2 = synth_whoosh(0.38, 0.28)
    add_at(sfxL, 7.25, w2); add_at(sfxR, 7.25, w2)

    mixL = voice * 0.95 + mL + sfxL * 0.6
    mixR = voice * 0.95 + mR + sfxR * 0.6
    write_stereo_wav(os.path.join(HERE, "mix_pisa_raw.wav"), mixL, mixR)
    print("Wrote mix_pisa_raw.wav")

if __name__ == "__main__":
    main()
