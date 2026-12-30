"""Synthesize epic Persian underscore + SFX, mix under the narration (ducked), master to -14 LUFS.
usage: python build_audio.py <voice_48k.wav> <out_mix.wav>
"""
import sys, wave, math
import numpy as np

SR = 48000
DUR = 67.81
N = int(DUR * SR)
rng = np.random.default_rng(7)

def env_adsr(n, a=0.02, d=0.2, s=0.7, r=0.3):
    e = np.ones(n) * s
    na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    na = min(na, n); nd = min(nd, max(0, n - na)); nr = min(nr, max(0, n - na - nd))
    if na: e[:na] = np.linspace(0, 1, na)
    if nd: e[na:na + nd] = np.linspace(1, s, nd)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e

def place(buf, t0, sig, gain=1.0):
    i0 = int(t0 * SR)
    if i0 >= len(buf): return
    i1 = min(len(buf), i0 + len(sig))
    buf[i0:i1] += sig[:i1 - i0] * gain

def lowpass(x, cutoff):
    # simple one-pole
    a = math.exp(-2 * math.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc; y[i] = acc
    return y

def lowpass_fast(x, cutoff):
    # FFT brick-ish lowpass (smooth rolloff)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 / (1.0 + (f / cutoff) ** 4)
    return np.fft.irfft(X * H, len(x))

def bandpass_fast(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = (1.0 / (1.0 + (f / hi) ** 6)) * (1.0 - 1.0 / (1.0 + (f / max(lo, 1)) ** 6))
    return np.fft.irfft(X * H, len(x))

def highpass_fast(x, lo):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    H = 1.0 - 1.0 / (1.0 + (f / lo) ** 6)
    return np.fft.irfft(X * H, len(x))

# ---------- instruments ----------
def kamancheh(freq, dur, vib=5.5, vdepth=0.012, bend=0.0, bright=1.0, amp=1.0):
    """bowed string: sawtooth-ish additive + vibrato + bow noise, with envelope"""
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * freq * t
    # slide-in bend (portamento) at start
    if bend != 0:
        ph = ph + 2 * np.pi * freq * bend * (1 - np.exp(-t * 9)) / 9 * 0
    vibm = 1 + vdepth * np.sin(2 * np.pi * vib * t + 0.4) * np.clip(t / 0.25, 0, 1)
    phase = np.cumsum(2 * np.pi * freq * vibm / SR)
    sig = np.zeros(n)
    for h in range(1, 14):
        sig += np.sin(h * phase + 0.1 * h) * (1.0 / (h ** (1.15 / bright))) * (1.0 if h % 2 else 0.7)
    # bow noise
    nz = bandpass_fast(rng.standard_normal(n), freq * 2, freq * 6) * 0.06
    sig = sig * 0.32 + nz
    env = env_adsr(n, min(0.09, dur * 0.2), 0.15, 0.78, min(0.22, dur * 0.3))
    return sig * env * amp

def daf_hit(strong=True):
    """daf (frame drum): low thump + membrane noise burst"""
    n = int(0.5 * SR); t = np.arange(n) / SR
    f0 = 62.0 if strong else 84.0
    f = f0 * (1 + 0.6 * np.exp(-t * 38))
    ph = np.cumsum(2 * np.pi * f / SR)
    body = np.sin(ph) * np.exp(-t * (7.5 if strong else 12))
    slap = bandpass_fast(rng.standard_normal(n), 900, 3200) * np.exp(-t * 55) * (0.55 if strong else 0.4)
    sig = body * 0.95 + slap * 0.55
    return sig

def tombak_tek():
    n = int(0.14 * SR); t = np.arange(n) / SR
    return (bandpass_fast(rng.standard_normal(n), 1800, 6500) * np.exp(-t * 70) * 0.5 + np.sin(2 * np.pi * 520 * t) * np.exp(-t * 60) * 0.25)

def davul_hit(strong=True):
    """big bass drum"""
    n = int(0.9 * SR); t = np.arange(n) / SR
    f = (42 if strong else 58) * (1 + 1.1 * np.exp(-t * 30))
    ph = np.cumsum(2 * np.pi * f / SR)
    body = np.sin(ph) * np.exp(-t * (3.2 if strong else 6.5))
    thwack = lowpass_fast(rng.standard_normal(n), 900) * np.exp(-t * 34) * 0.45
    return body + thwack

def whoosh(dur=0.7, lo=300, hi=3500, rising=True, amp=0.6):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    # time-varying bandpass via moving window: approximate with two band signals crossfaded
    a = bandpass_fast(nz, lo, (lo + hi) / 2); b = bandpass_fast(nz, (lo + hi) / 2, hi)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** (1.5 if rising else 1.0)
    w = np.clip(t / dur, 0, 1)
    return (a * (1 - w) + b * w) * e * amp

def wing_flap(big=True):
    """feather wing beat: deep air thump + soft feather rustle"""
    n = int(0.55 * SR); t = np.arange(n) / SR
    body = lowpass_fast(rng.standard_normal(n), 140 if big else 220) * np.exp(-t * 9) * 2.4
    rustle = bandpass_fast(rng.standard_normal(n), 2200, 7000) * np.exp(-np.abs(t - 0.08) * 26) * 0.5
    return body + rustle

def paper_sound(dur=0.16, bright=1.0, amp=0.6):
    """paper slap / rustle (for sticker pop & peel)"""
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    # crackly: gate the noise with random grain
    g = (rng.random(n) > 0.55).astype(np.float64)
    g = lowpass_fast(g, 700) * 2.2
    s = bandpass_fast(nz, 1400 * bright, 7500 * bright) * g
    env = np.exp(-t * (26 / dur * 0.16))
    env *= np.clip(t / 0.004, 0, 1)
    return s * env * amp

def paper_peel(dur=0.28, amp=0.6):
    """longer peel (sticky tape)"""
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    g = (rng.random(n) > 0.62).astype(np.float64)
    g = lowpass_fast(g, 1200) * 2.4
    s = bandpass_fast(nz, 2000, 8000) * g
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return s * env * amp

def baby_cry(dur=1.4, base=430, amp=0.5):
    """soft newborn wail: gliding tone with harmonic + vibrato and breath noise"""
    n = int(dur * SR); t = np.arange(n) / SR
    f = base * (1 + 0.10 * np.sin(2 * np.pi * 1.7 * t + 0.3) + 0.05 * np.sin(2 * np.pi * 5.2 * t) - 0.06 * np.clip(t / dur, 0, 1))
    ph = np.cumsum(2 * np.pi * f / SR)
    sig = np.sin(ph) * 0.6 + np.sin(2 * ph + 0.3) * 0.34 + np.sin(3 * ph) * 0.14 + np.sin(4 * ph) * 0.06
    breath = bandpass_fast(rng.standard_normal(n), 900, 3200) * 0.14
    env = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7
    return (sig + breath) * env * amp

def fire_crackle(dur=4.0, amp=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    roar = lowpass_fast(rng.standard_normal(n), 420) * 1.3 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.7 * t))
    # crackles: sparse impulses
    imp = np.zeros(n)
    k = rng.integers(0, n, int(dur * 28))
    imp[k] = rng.random(len(k)) * 2 - 1
    cr = highpass_fast(imp, 1800) * 1.5
    cr = np.convolve(np.abs(cr), np.exp(-np.arange(240) / 60.0), mode='same') * 0.5
    return (roar * 0.35 + cr) * amp

def wind(dur, amp=0.4, f_lo=180, f_hi=900):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    mod = 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t + 1.0) * np.sin(2 * np.pi * 0.07 * t)
    s = bandpass_fast(nz, f_lo, f_hi) * mod
    env = np.clip(t / 0.8, 0, 1) * np.clip((dur - t) / 0.8, 0, 1)
    return s * env * amp

def pad(freqs, dur, amp=0.25, bright=0.35, attack=1.2, release=1.5):
    """warm sustained drone chord"""
    n = int(dur * SR); t = np.arange(n) / SR
    sig = np.zeros(n)
    for i, f in enumerate(freqs):
        det = 1 + (i - len(freqs) / 2) * 0.002
        for h in range(1, 7):
            sig += np.sin(2 * np.pi * f * det * h * t + i * 0.7 + h) * (1.0 / (h ** (1.4 / bright)))
    env = np.clip(t / attack, 0, 1) * np.clip((dur - t) / release, 0, 1)
    return sig * env * amp / len(freqs)

def riser(dur=1.2, amp=0.5):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    # rising filter: crossfade bands
    w = (t / dur) ** 2
    lo = bandpass_fast(nz, 200, 800); mid = bandpass_fast(nz, 700, 2400); hi = bandpass_fast(nz, 2000, 7000)
    s = lo * np.clip(1 - w * 2, 0, 1) + mid * np.clip(1 - np.abs(w - 0.5) * 2, 0, 1) + hi * np.clip(w * 2 - 1, 0, 1)
    tone = np.sin(np.cumsum(2 * np.pi * (110 + 240 * w) / SR)) * 0.25
    env = np.clip(t / dur, 0, 1) ** 1.5
    return (s + tone) * env * amp

def impact(amp=0.8):
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = 46 * (1 + 1.4 * np.exp(-t * 22))
    body = np.sin(np.cumsum(2 * np.pi * f / SR)) * np.exp(-t * 2.6)
    boom = lowpass_fast(rng.standard_normal(n), 260) * np.exp(-t * 6) * 1.2
    # metallic shimmer
    shim = np.zeros(n)
    for fq in [1240, 1860, 2480, 3720]: shim += np.sin(2 * np.pi * fq * t + fq) * np.exp(-t * 5.5) * 0.04
    return (body + boom + shim) * amp

def paper_flip_card(amp=0.5):
    """cardboard 'pop' when a sticker lands: paper slap + low pop"""
    n = int(0.22 * SR); t = np.arange(n) / SR
    popf = 190 * (1 + 0.9 * np.exp(-t * 50))
    pop = np.sin(np.cumsum(2 * np.pi * popf / SR)) * np.exp(-t * 26) * 0.8
    slap = paper_sound(0.12, 1.0, 0.9)[:n] if n <= int(0.12 * SR) else np.pad(paper_sound(0.12, 1.0, 0.9), (0, n - int(0.12 * SR)))
    return pop + slap * 0.8

# ---------- build stems ----------
music = np.zeros(N)    # epic underscore
sfx = np.zeros(N)      # ambience + effects
paper = np.zeros(N)    # paper/stop-motion sticker sounds

# --- Music: Persian dastgah-ish (D minor / Shur-like): D2, A2, D3, F3, G3, A3, C4, D4 ---
D2, A2, D3, Eb3, F3, G3, A3, C4, D4, E4, F4, G4, A4, C5, D5 = 73.42, 110.0, 146.83, 155.56, 174.61, 196.0, 220.0, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25, 587.33

# Act structure (seconds): A cold birth 0-24.9 (sparse kamancheh + daf heartbeat); B simurgh 24.9-40.66 (majestic, turq: D major-ish lift, daf + tombak); C time/dream 40.66-50.4 (dreamy pad, kamancheh high); D gift 50.4-58.58 (warm); E fire/simurgh 58.58-63.92 (triumphant build); F finale 63.92-67.81 (big hit, resolve).
# pads
place(music, 0.0, pad([D2, A2, D3, F3], 12.0, 0.20, 0.3), 1.0)
place(music, 5.5, pad([D2, A2, F3, C4], 7.0, 0.18, 0.3), 1.0)
place(music, 11.0, pad([D2, G3, A3, Eb3], 7.0, 0.20, 0.3), 1.0)
place(music, 17.6, pad([D2, A2, D3, F3], 7.2, 0.21, 0.32), 1.0)
place(music, 24.5, pad([D2, A2, D3, A3, D4], 8.0, 0.24, 0.38, 0.5, 1.2), 1.0)
place(music, 30.6, pad([F2 if False else G3, A3, D4, F4], 6.0, 0.2, 0.36, 0.6, 1.2), 1.0)
place(music, 36.6, pad([D3, A3, D4, F4, A4], 4.6, 0.22, 0.34, 0.6, 1.0), 1.0)
place(music, 41.1, pad([D3, A3, C4, F4], 5.0, 0.2, 0.3, 0.8, 1.2), 1.0)
place(music, 45.4, pad([D3, G3, A3, Eb3], 5.2, 0.22, 0.3, 0.6, 1.0), 1.0)
place(music, 50.0, pad([D3, A3, D4, F4, A4], 4.8, 0.24, 0.36, 0.6, 1.0), 1.0)
place(music, 54.0, pad([D3, A3, D4, G4], 4.8, 0.22, 0.32, 0.5, 1.0), 1.0)
place(music, 58.4, pad([D3, A3, D4, F4, A4, D5], 5.8, 0.26, 0.4, 0.5, 1.0), 1.0)
place(music, 63.9, pad([D2, D3, A3, D4, F4, A4, D5], 3.9, 0.28, 0.42, 0.15, 0.6), 1.0)
# low drone throughout (bass)
low = np.zeros(N); tt = np.arange(N) / SR
low = (np.sin(2 * np.pi * D2 * tt) * 0.5 + np.sin(2 * np.pi * A2 * tt) * 0.3) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * tt))
low *= np.clip(tt / 2.0, 0, 1) * np.clip((DUR - tt) / 1.0, 0, 1) * 0.16
music += low

# kamancheh melody phrases (time, freq, dur, amp)
K = [
    # Act A: cold, sparse, lament
    (5.8, A3, 1.1, 0.33), (6.95, C4, 0.8, 0.30), (7.8, A3, 1.3, 0.32), (9.2, G3, 0.7, 0.27), (9.95, F3, 1.2, 0.30),
    (11.7, D3, 0.9, 0.30), (12.65, F3, 0.7, 0.28), (13.4, A3, 1.2, 0.32), (14.7, C4, 0.9, 0.33), (15.65, A3, 0.8, 0.28), (16.5, G3, 0.7, 0.26),
    (18.1, A3, 1.0, 0.32), (19.2, C4, 0.7, 0.3), (19.95, Eb3 + 73.42, 1.4, 0.34),  # tension on "ترسید"
    (21.1, D3, 1.4, 0.28), (22.6, F3, 0.8, 0.26), (23.5, D3, 1.3, 0.24),
    # Act B: simurgh — higher, more ornamented
    (25.1, A3, 0.8, 0.3), (25.95, D4, 1.1, 0.34), (27.1, C4, 0.6, 0.3), (27.75, A3, 1.0, 0.32), (28.85, G3, 0.5, 0.28), (29.5, D4, 0.9, 0.4), (30.45, D5, 1.3, 0.45),
    (31.4, A4, 0.8, 0.36), (32.25, F4, 0.7, 0.33), (33.0, D4, 0.8, 0.33), (33.85, F4, 0.6, 0.33), (34.5, A4, 0.9, 0.36),
    (35.55, G4, 0.9, 0.34), (36.5, F4, 0.6, 0.32), (37.15, D4, 0.9, 0.34), (38.1, A4, 0.8, 0.36), (38.95, G4, 0.6, 0.32), (39.6, F4, 0.6, 0.32), (40.25, D4, 0.9, 0.3),
    # Act C: dreamy
    (41.8, A3, 1.4, 0.32), (43.4, D4, 1.2, 0.34), (44.7, C4, 0.9, 0.3), (45.65, A3, 0.8, 0.28),
    # gallop
    (46.7, A3, 0.6, 0.34), (47.35, C4, 0.55, 0.34), (47.95, D4, 0.6, 0.36), (48.6, F4, 0.5, 0.36), (49.15, D4, 0.5, 0.34), (49.7, C4, 0.7, 0.32),
    # gift: warm
    (50.5, D4, 0.9, 0.36), (51.45, F4, 0.8, 0.36), (52.3, A4, 1.1, 0.38), (53.45, G4, 0.5, 0.34), (53.98, F4, 0.5, 0.34),
    # fire quote
    (54.35, A3, 0.8, 0.32), (55.2, C4, 0.8, 0.32), (56.05, D4, 0.8, 0.34), (56.9, F4, 0.6, 0.34), (57.55, D4, 0.9, 0.34),
    # smoke/simurgh rise
    (58.7, F4, 0.7, 0.36), (59.35, A4, 0.9, 0.42), (60.3, D5, 1.2, 0.46), (61.5, C5, 0.8, 0.4), (62.35, A4, 0.8, 0.38), (63.2, D5, 0.7, 0.42),
    # finale
    (64.0, D5, 1.6, 0.46), (65.65, A4, 0.8, 0.4), (66.45, D5, 2.0, 0.44),
]
for (t0, fq, du, am) in K:
    sig = kamancheh(fq, du, vib=5.2 + 0.5 * math.sin(t0), vdepth=0.011, bright=1.0, amp=am)
    place(music, t0, sig)

# percussion: daf (frame drum) & tombak patterns per act
def daf_groove(t0, t1, bpm, strongAmp=0.5, lightAmp=0.22, pattern=None):
    beat = 60.0 / bpm; t = t0; i = 0
    pat = pattern or ['S', 'l', 'l', 'S', 'l', 'S', 'l', 'l']
    while t < t1:
        p = pat[i % len(pat)]
        if p == 'S': place(music, t, daf_hit(True), strongAmp)
        elif p == 'l': place(music, t, daf_hit(False), lightAmp)
        elif p == 't': place(music, t, tombak_tek(), lightAmp * 1.3)
        t += beat / 2; i += 1

def davul(t0, t1, bpm, amp=0.6, pattern=None):
    beat = 60.0 / bpm; t = t0; i = 0
    pat = pattern or ['D', '.', '.', 'd', '.', '.', 'D', '.', 'D', '.', '.', 'd', '.', '.', 'd', '.']
    while t < t1:
        p = pat[i % len(pat)]
        if p == 'D': place(music, t, davul_hit(True), amp)
        elif p == 'd': place(music, t, davul_hit(False), amp * 0.5)
        t += beat / 4; i += 1

# A: heartbeat daf (slow), no davul; starts after 5.5s
daf_groove(5.9, 17.0, 64, 0.34, 0.16, ['S', '.', '.', '.', 'l', '.', '.', '.'])
daf_groove(18.0, 24.7, 70, 0.4, 0.18, ['S', '.', '.', 'l', '.', '.', 'l', '.'])
# B: simurgh majestic: daf faster + tombak; davul enters at burst 29.44
daf_groove(24.9, 29.4, 84, 0.3, 0.16, ['S', '.', 'l', '.', 'l', '.', 'l', '.'])
daf_groove(29.44, 40.66, 96, 0.5, 0.24, ['S', 't', 'l', 't', 'S', 'l', 't', 'l'])
davul(29.44, 40.66, 72, 0.5, ['D', '.', '.', 'd', '.', '.', 'D', '.', 'D', '.', '.', 'd', '.', '.', 'd', '.'])
# C: dream - soft daf
daf_groove(41.7, 45.3, 56, 0.22, 0.12, ['S', '.', '.', '.', '.', '.', 'l', '.'])
# gallop: horse rhythm (fast davul + daf)
davul(45.95, 50.3, 138, 0.46, ['D', '.', 'd', '.', 'D', '.', 'd', '.', 'D', '.', 'd', '.', 'D', '.', 'd', 'd'])
daf_groove(45.95, 50.3, 126, 0.34, 0.2, ['S', 'l', 't', 'l', 'S', 'l', 't', 'l'])
# gift: gentle heroic
daf_groove(50.45, 54.2, 76, 0.3, 0.16, ['S', '.', '.', 'l', '.', '.', 'l', '.'])
davul(50.45, 54.2, 76, 0.3, ['D', '.', '.', '.', '.', '.', 'd', '.', 'D', '.', '.', '.', '.', '.', 'd', '.'])
# fire quote: building
daf_groove(54.3, 58.5, 88, 0.3, 0.18, ['S', '.', 'l', 'l', 'S', '.', 'l', 'l'])
davul(56.0, 58.5, 76, 0.36, ['D', '.', '.', '.', '.', '.', 'd', '.', 'D', '.', '.', '.', 'd', '.', 'd', '.'])
# smoke/simurgh: triumphant
daf_groove(58.7, 63.9, 100, 0.44, 0.22, ['S', 't', 'l', 't', 'S', 'l', 't', 'l'])
davul(58.7, 63.9, 80, 0.48, ['D', '.', '.', 'd', '.', '.', 'D', '.', 'D', '.', '.', 'd', '.', '.', 'd', '.'])
# finale: big
daf_groove(63.92, 67.5, 104, 0.5, 0.24, ['S', 't', 'l', 't', 'S', 'l', 't', 't'])
davul(63.92, 67.4, 84, 0.56, ['D', '.', 'd', '.', 'D', '.', 'd', '.', 'D', 'd', '.', 'd', 'D', '.', 'd', 'd'])

# ---------- SFX ----------
# ambience: mountain wind (cold scenes) 5.75-24.9, 45.9-50.4; light wind in nest/others
place(sfx, 5.75, wind(19.15, 0.30, 160, 780), 1.0)
place(sfx, 45.9, wind(4.5, 0.26, 180, 900), 1.0)
place(sfx, 0.0, wind(5.7, 0.12, 300, 1400), 1.0)
place(sfx, 24.9, wind(6.4, 0.2, 220, 1100), 1.0)
# snow gusts
for (t0, d, a) in [(13.0, 1.6, 0.22), (22.6, 1.4, 0.24), (9.8, 1.2, 0.16), (48.2, 1.2, 0.18)]:
    place(sfx, t0, wind(d, a, 500, 2400), 1.0)
# baby cry: 11.9-13.4 (کودک که به دنیا آمد) ; 16.2-17.0 ; 21.3-22.2 (left alone) ; 25.9-26.6 ; 32.3-33.1 (in talon)
for (t0, d, b, a) in [(12.0, 1.3, 440, 0.20), (15.0, 0.7, 470, 0.15), (21.6, 1.5, 430, 0.2), (25.9, 0.6, 460, 0.14), (32.4, 0.9, 450, 0.16), (38.9, 0.6, 500, 0.1)]:
    place(sfx, t0, baby_cry(d, b, a), 1.0)
# simurgh: giant wing beats + whoosh at burst 29.44; hover flaps 50.4-54.3; burst again 59.2; 61-63 gentle flaps
place(sfx, 29.44, wing_flap(True), 0.9)
place(sfx, 29.9, wing_flap(True), 0.6)
place(sfx, 29.0, riser(0.5, 0.36), 1.0)
place(sfx, 29.44, impact(0.45), 1.0)
for t0 in [50.5, 51.3, 52.1, 52.9, 53.6]:
    place(sfx, t0, wing_flap(False), 0.32)
place(sfx, 59.2, wing_flap(True), 0.7)
place(sfx, 59.2, impact(0.36), 1.0)
place(sfx, 59.0, riser(0.5, 0.3), 1.0)
for t0 in [60.3, 61.2, 62.1, 63.0]:
    place(sfx, t0, wing_flap(False), 0.26)
# fire: 54.3-58.58 (small brazier), 58.58-63.92 (pyre), 63.92-67.81 (great pyre)
place(sfx, 54.2, fire_crackle(4.4, 0.36), 1.0)
place(sfx, 58.5, fire_crackle(5.5, 0.4), 1.0)
place(sfx, 63.9, fire_crackle(3.9, 0.55), 1.0)
# fire whoosh when feather drops: 54.26+3.5=57.76
place(sfx, 57.7, whoosh(0.8, 200, 2600, True, 0.42), 1.0)
place(sfx, 57.8, impact(0.28), 1.0)
# dream swirl 43.5-45.4
place(sfx, 43.5, whoosh(1.6, 250, 1800, True, 0.2), 1.0)
# gallop hoofbeats 45.95-50.3 (rhythmic, accelerating feel) — encode as low thuds
ht = 45.95; k = 0
while ht < 50.35:
    place(sfx, ht, lowpass_fast(rng.standard_normal(int(0.09 * SR)), 180) * np.exp(-np.arange(int(0.09 * SR)) / SR * 34) * 1.4, 0.5)
    ht += 0.215; k += 1
# transitions: whooshes at each cut (with feather wipe) + special: ink dissolve 45.9, burst hits
for tcut in [2.16, 5.75, 11.2, 24.9, 31.32, 34.9, 40.66, 45.9, 49.52, 54.26, 58.58, 63.92]:
    place(sfx, tcut - 0.2, whoosh(0.55, 380, 3200, True, 0.26), 1.0)
place(sfx, 31.32, impact(0.32), 1.0)   # talon grab / cut
place(sfx, 45.9, impact(0.3), 1.0)     # dream -> gallop
place(sfx, 49.52, impact(0.28), 1.0)   # arrival
# march/impact accents
place(sfx, 63.95, impact(0.62), 1.0)   # finale hit
place(sfx, 66.1, impact(0.4), 1.0)     # "رستم" engraved
place(sfx, 66.14, riser(0.5, 0.3), 1.0)

# ---------- paper / stop-motion sounds ----------
# sticker pops at beat starts and key sticker entries + paper rustle every ~0.33s through sticker beats (12fps stop-motion feel)
def pop_sfx(t0, amp=0.34, bright=1.0):
    place(paper, t0, paper_flip_card(amp * bright), 1.0)
for t0 in [0.0, 2.16, 2.5, 3.1, 5.75, 8.3, 11.2, 12.9, 13.6, 14.4, 15.4, 16.1, 18.1, 19.5, 20.5, 21.0, 22.8, 24.9, 25.5, 27.9, 29.44, 30.2, 31.32, 31.6, 32.2, 34.9, 35.4, 36.0, 38.55, 39.0, 39.2, 40.66, 42.2, 43.44, 43.8, 45.9, 46.3, 47.0, 47.6, 48.2, 48.8, 49.5, 50.4, 50.9, 51.3, 52.84, 53.2, 54.26, 54.6, 56.6, 58.58, 59.2, 59.6, 60.7, 63.92, 64.3, 65.3, 66.14, 66.5]:
    pop_sfx(t0, 0.30, 1.0 if int(t0 * 10) % 2 else 0.85)
# peel sounds before major cuts
for t0 in [1.7, 5.3, 10.8, 24.5, 30.9, 34.5, 40.3, 45.5, 49.1, 53.9, 58.2, 63.5]:
    place(paper, t0, paper_peel(0.3, 0.30), 1.0)
# gentle paper rustle texture during all scenes (low level, LOOPED 12fps steps): small "tick" every 1/12 s with random amplitude
step = 1.0 / 12.0
for k in range(int(DUR / step)):
    tt0 = k * step
    a = 0.035 + 0.045 * rng.random()
    if rng.random() < 0.55:
        place(paper, tt0, paper_sound(0.05, 0.8 + rng.random() * 0.6, a), 1.0)
# page-flip whoosh at transitions
for tcut in [2.16, 5.75, 11.2, 24.9, 31.32, 34.9, 40.66, 45.9, 49.52, 54.26, 58.58, 63.92]:
    place(paper, tcut - 0.25, paper_peel(0.4, 0.34), 1.0)

# ---------- mix: duck music+sfx under voice ----------
w = wave.open(sys.argv[1], 'rb')
assert w.getframerate() == SR, w.getframerate()
voice = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
if w.getnchannels() == 2: voice = voice.reshape(-1, 2).mean(axis=1)
voice = voice[:N] if len(voice) >= N else np.pad(voice, (0, N - len(voice)))
# voice envelope (RMS 40ms) → duck
win = int(0.04 * SR)
env = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, mode='same') + 1e-10)
env_db = 20 * np.log10(env + 1e-9)
active = np.clip((env_db + 42) / 14, 0, 1)  # 1 when speech present
# smooth duck (attack 30ms, release 350ms)
duck = np.empty(N); d = 0.0
att = 1 - math.exp(-1 / (0.03 * SR)); rel = 1 - math.exp(-1 / (0.35 * SR))
for i in range(N):
    tgt = active[i]
    d += (tgt - d) * (att if tgt > d else rel); duck[i] = d
music_gain = 1.0 - 0.52 * duck     # -6.4 dB under voice
sfx_gain = 1.0 - 0.38 * duck
paper_gain = 1.0 - 0.35 * duck

# level balance
music = music / (np.max(np.abs(music)) + 1e-9) * 0.62
sfx = sfx / (np.max(np.abs(sfx)) + 1e-9) * 0.55
paper = paper / (np.max(np.abs(paper)) + 1e-9) * 0.42
voice = voice / (np.max(np.abs(voice)) + 1e-9) * 0.92

mix = voice + music * music_gain * 0.80 + sfx * sfx_gain * 0.85 + paper * paper_gain * 0.9
# gentle soft-clip limiter
mix = np.tanh(mix * 1.05) / 1.05
# fade edges
fade_in = int(0.08 * SR); fade_out = int(0.5 * SR)
mix[:fade_in] *= np.linspace(0, 1, fade_in)
mix[-fade_out:] *= np.linspace(1, 0, fade_out)
# write 48k stereo wav
out = np.stack([mix, mix], axis=1)
pcm = np.clip(out * 32767, -32767, 32767).astype(np.int16)
wf = wave.open(sys.argv[2], 'wb'); wf.setnchannels(2); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(pcm.tobytes()); wf.close()
print('mix written', sys.argv[2], 'len', len(mix) / SR)
# also write stems for inspection
for nm, sig in [('music', music), ('sfx', sfx), ('paper', paper)]:
    pcm = np.clip(sig * 32767, -32767, 32767).astype(np.int16)
    wf = wave.open(sys.argv[2].replace('.wav', f'_{nm}.wav'), 'wb'); wf.setnchannels(1); wf.setsampwidth(2); wf.setframerate(SR); wf.writeframes(pcm.tobytes()); wf.close()
