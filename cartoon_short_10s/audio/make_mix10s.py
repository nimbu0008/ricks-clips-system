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
        sr = w.getframerate()
        ch = w.getnchannels()
        sw = w.getsampwidth()
        raw = w.readframes(w.getnframes())
    assert sr == SR, f"Expected {SR}, got {sr}"
    dtype = np.int16 if sw == 2 else np.int32
    x = np.frombuffer(raw, dtype=dtype).astype(np.float64) / (32768.0 if sw == 2 else 2147483648.0)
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
    interleaved = np.empty(N * 2, dtype=np.int16)
    interleaved[0::2] = np.clip(L * 32767.0, -32767, 32767).astype(np.int16)
    interleaved[1::2] = np.clip(R * 32767.0, -32767, 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(interleaved.tobytes())

def add_at(buf, t0, sig):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 + len(sig) <= 0:
        return
    a = max(0, -i0)
    b = min(len(sig), N - i0)
    buf[i0 + a:i0 + b] += sig[a:b]

def synth_boot(amp=1.0):
    t = np.arange(int(0.14 * SR)) / SR
    thump = np.sin(2 * np.pi * (110 * np.exp(-t * 28) + 45) * t) * np.exp(-t * 26)
    wood = np.sin(2 * np.pi * 240 * t) * np.exp(-t * 45) * 0.45
    grit = np.random.default_rng(7).normal(0, 0.2, len(t)) * np.exp(-t * 55)
    return amp * 0.35 * (thump + wood + grit)

def synth_whoosh(dur=0.35, amp=0.35):
    n = int(dur * SR)
    t = np.linspace(0, 1, n)
    rng = np.random.default_rng(19)
    noise = rng.normal(0, 1, n)
    # simple moving average lowpass
    k = 24
    lp = np.convolve(noise, np.ones(k) / k, mode="same")
    env = np.sin(np.pi * t) ** 1.6
    return amp * lp * env

def synth_snap():
    t = np.arange(int(0.55 * SR)) / SR
    rng = np.random.default_rng(42)
    crack = rng.normal(0, 1.0, len(t)) * np.exp(-t * 45)
    ring1 = np.sin(2 * np.pi * 620 * t) * np.exp(-t * 14) * 0.5
    ring2 = np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 20) * 0.35
    boom = np.sin(2 * np.pi * (140 * np.exp(-t * 12) + 40) * t) * np.exp(-t * 10) * 0.8
    return 0.55 * (crack + ring1 + ring2 + boom)

def synth_splash():
    t = np.arange(int(1.2 * SR)) / SR
    rng = np.random.default_rng(99)
    noise = rng.normal(0, 1, len(t))
    lp = np.convolve(noise, np.ones(14) / 14, mode="same")
    env = (1 - np.exp(-t * 40)) * np.exp(-t * 3.2)
    low = np.sin(2 * np.pi * (95 * np.exp(-t * 6) + 32) * t) * np.exp(-t * 4.5) * 0.7
    return 0.55 * (lp * env + low)

def synth_music():
    L = np.zeros(N, dtype=np.float64)
    R = np.zeros(N, dtype=np.float64)
    rng = np.random.default_rng(123)
    beat = 0.5  # 120 BPM
    # Snare + bass drum march 0..5.1s and 7.1..9.5s
    for k in range(20):
        t0 = k * beat
        if 5.0 < t0 < 7.0 or t0 > 9.5:
            continue
        # Kick on 1 & 3, snare on 2 & 4
        if k % 2 == 0:
            tk = np.arange(int(0.2 * SR)) / SR
            kick = np.sin(2 * np.pi * (100 * np.exp(-tk * 22) + 44) * tk) * np.exp(-tk * 14) * 0.35
            add_at(L, t0, kick)
            add_at(R, t0, kick)
        else:
            ts = np.arange(int(0.16 * SR)) / SR
            sn = (rng.normal(0, 0.25, len(ts)) * np.exp(-ts * 32) +
                  np.sin(2 * np.pi * 195 * ts) * np.exp(-ts * 24) * 0.2)
            add_at(L, t0, sn * 0.9)
            add_at(R, t0, sn * 1.1)

    # Simple cheerful-to-dramatic brass/woodwind melody
    melody = [
        (0.0, 0.45, 293.66), (0.5, 0.45, 329.63), (1.0, 0.45, 369.99), (1.5, 0.45, 440.00),
        (2.0, 0.45, 440.00), (2.5, 0.45, 392.00), (3.0, 0.45, 369.99), (3.5, 0.45, 329.63),
        (4.0, 0.45, 293.66), (4.5, 0.45, 369.99),
        # golden resolution
        (7.2, 0.45, 293.66), (7.7, 0.45, 369.99), (8.2, 0.45, 440.00), (8.7, 1.1, 587.33),
    ]
    for t0, dur, freq in melody:
        tm = np.arange(int(dur * SR)) / SR
        env = np.minimum(1.0, tm / 0.025) * np.exp(-tm * (1.8 if dur < 0.8 else 1.2))
        wave_sig = (0.65 * np.sin(2 * np.pi * freq * tm) +
                    0.25 * np.sin(2 * np.pi * freq * 2 * tm) +
                    0.10 * np.sin(2 * np.pi * freq * 3 * tm)) * env * 0.14
        add_at(L, t0, wave_sig * 0.92)
        add_at(R, t0, wave_sig * 1.08)
    return L, R

def main():
    voice = read_mono_wav(os.path.join(HERE, "voice.wav"))
    with open(os.path.join(HERE, "words.json"), "r", encoding="utf-8-sig") as f:
        words = json.load(f)

    # Ducking envelope (-4 dB when voice speaks)
    env = np.ones(N, dtype=np.float64)
    for w in words:
        a = max(0, int((w["start"] - 0.08) * SR))
        b = min(N, int((w["end"] + 0.35) * SR))
        env[a:b] = 0.63  # ~ -4 dB
    # Smooth envelope
    k = int(0.06 * SR)
    env = np.convolve(env, np.ones(k) / k, mode="same")

    mL, mR = synth_music()
    mL *= env * 0.55
    mR *= env * 0.55

    sfxL = np.zeros(N, dtype=np.float64)
    sfxR = np.zeros(N, dtype=np.float64)

    # Marching boots (0.0 to 4.5s, 2 steps/s)
    for k_step in range(10):
        t0 = k_step * 0.5
        boot = synth_boot(amp=0.65 + 0.05 * k_step)
        pan = 0.85 if k_step % 2 == 0 else 1.15
        add_at(sfxL, t0, boot * (2.0 - pan))
        add_at(sfxR, t0, boot * pan)

    # Hook flash whoosh at f=88 (2.93s)
    w1 = synth_whoosh(0.32, 0.35)
    add_at(sfxL, 2.77, w1)
    add_at(sfxR, 2.77, w1)

    # Bolt snap at 5.206s (f=156)
    sn = synth_snap()
    add_at(sfxL, 5.206, sn * 1.1)
    add_at(sfxR, 5.206, sn * 0.9)

    # River splash at 6.10s (f=183)
    sp = synth_splash()
    add_at(sfxL, 6.10, sp * 0.95)
    add_at(sfxR, 6.10, sp * 1.05)

    # Golden transition whoosh at 7.17s (f=215)
    w2 = synth_whoosh(0.4, 0.3)
    add_at(sfxL, 7.0, w2)
    add_at(sfxR, 7.0, w2)

    # Final mix: voice center + music + sfx
    mixL = voice * 0.95 + mL + sfxL * 0.55
    mixR = voice * 0.95 + mR + sfxR * 0.55

    raw_path = os.path.join(HERE, "mix_raw.wav")
    write_stereo_wav(raw_path, mixL, mixR)
    print("Wrote", raw_path)

if __name__ == "__main__":
    main()
