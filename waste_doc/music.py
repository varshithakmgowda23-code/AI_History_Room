"""Synthesise a soft, cinematic ambient underscore (180 s, 44.1 kHz stereo)."""
import numpy as np, wave, os

SR = 44100
DUR = 180.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)

def midi(m):
    return 440.0 * 2 ** ((m - 69) / 12)

# Gentle, hopeful progression (D major): Dmaj9 - Bm7 - Gmaj7 - A(add9) ; 8 s per chord
chords = [
    [50, 57, 62, 66, 69, 76],   # D  A  D  F# A  E
    [47, 54, 62, 66, 69, 73],   # B  F# D  F# A  C#
    [43, 50, 59, 62, 66, 71],   # G  D  B  D  F# B
    [45, 52, 61, 64, 69, 71],   # A  E  C# E  A  B
]
CH = 8.0
L = np.zeros(N); R = np.zeros(N)

# --- Pad: detuned soft tones with slow crossfading chord envelopes ---
for ci in range(int(DUR / CH) + 1):
    notes = chords[ci % 4]
    s0 = ci * CH - 1.5
    a, b = max(0, int(s0 * SR)), min(N, int((s0 + CH + 3.0) * SR))
    if a >= b:
        continue
    tt = t[a:b] - s0
    env = np.clip(tt / 2.5, 0, 1) * np.clip((CH + 3.0 - tt) / 2.5, 0, 1)
    env = env ** 1.5
    for j, m in enumerate(notes):
        f = midi(m)
        for det, pan in ((-0.12, 0.3), (0.12, 0.7)):
            ff = f * 2 ** (det / 12)
            ph = rng.uniform(0, 2 * np.pi)
            tone = np.sin(2 * np.pi * ff * tt + ph) + 0.18 * np.sin(4 * np.pi * ff * tt + ph)
            amp = 0.05 if j else 0.07
            L[a:b] += tone * env * amp * (1 - pan)
            R[a:b] += tone * env * amp * pan

# --- Soft piano-like arpeggio (sparse) ---
step = 0.5
pattern = [0, 2, 3, 4, 3, 2, 5, 3]
for k in range(int(DUR / step)):
    st = k * step
    if st < 6 or st > DUR - 6:
        continue
    if k % 2 == 1 and rng.random() < 0.55:
        continue
    notes = chords[int(st // CH) % 4]
    m = notes[pattern[k % 8]] + 12
    f = midi(m)
    a = int(st * SR); b = min(N, a + int(3.0 * SR))
    tt = t[a:b] - st
    env = np.exp(-tt * 2.2) * np.clip(tt / 0.005, 0, 1)
    tone = (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(4 * np.pi * f * tt) * np.exp(-tt * 3)
            + 0.12 * np.sin(6 * np.pi * f * tt) * np.exp(-tt * 5))
    pan = 0.35 + 0.3 * rng.random()
    vel = 0.045 + 0.02 * rng.random()
    L[a:b] += tone * env * vel * (1 - pan)
    R[a:b] += tone * env * vel * pan

# --- Low sub swell on each chord root ---
for ci in range(int(DUR / CH) + 1):
    f = midi(chords[ci % 4][0] - 12)
    s0 = ci * CH
    a, b = int(s0 * SR), min(N, int((s0 + CH) * SR))
    if a >= b:
        continue
    tt = t[a:b] - s0
    env = np.sin(np.pi * tt / CH) ** 2
    L[a:b] += np.sin(2 * np.pi * f * tt) * env * 0.05
    R[a:b] += np.sin(2 * np.pi * f * tt) * env * 0.05

# --- Simple stereo reverb (feedback comb + allpass) ---
def reverb(x, delays, fb=0.72, mix=0.35):
    out = np.zeros_like(x)
    for d in delays:
        n = int(d * SR)
        y = x.copy()
        for i in range(1, 8):
            sh = n * i
            if sh >= len(x):
                break
            y[sh:] += x[:-sh] * fb ** i
        out += y
    out /= len(delays)
    return x * (1 - mix) + out * mix
L = reverb(L, [0.0297, 0.0371, 0.0411, 0.0437])
R = reverb(R, [0.0311, 0.0353, 0.0423, 0.0451])

# Master fade in/out and gentle intensity arc (lift for finale)
master = np.clip(t / 4.0, 0, 1) * np.clip((DUR - t) / 5.0, 0, 1)
master *= 0.85 + 0.15 * np.clip((t - 160) / 8, 0, 1)
L *= master; R *= master
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.8, R / peak * 0.8

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio", "music.wav")
data = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open(out, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(data.tobytes())
print("wrote", out)
