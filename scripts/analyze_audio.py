import wave, sys, json
import numpy as np

SRC = sys.argv[1]
OUT = sys.argv[2]

w = wave.open(SRC, 'rb')
sr = w.getframerate()
n = w.getnframes()
d = np.frombuffer(w.readframes(n), dtype=np.int16).astype(np.float32) / 32768.0
dur = n / sr
print('dur', round(dur, 4), 'sr', sr)

# 10ms frames RMS in dB
fr = int(0.010 * sr)
m = len(d) // fr
e = np.sqrt(np.mean(d[:m * fr].reshape(m, fr) ** 2, axis=1) + 1e-12)
db = 20 * np.log10(e + 1e-9)
times = np.arange(m) * 0.010

# histogram for threshold picking
hist, edges = np.histogram(db, bins=40, range=(-90, 0))
print('DB HIST')
for h, a, b in zip(hist, edges[:-1], edges[1:]):
    if h > 0:
        print(f'  {a:6.1f} .. {b:6.1f} : {h}')

# adaptive threshold between noise floor and speech
p20 = np.percentile(db, 20)
p70 = np.percentile(db, 70)
thr = (p20 + p70) / 2
print('p20', round(float(p20), 2), 'p70', round(float(p70), 2), 'thr', round(float(thr), 2))

# smooth 50ms
k = 5
sm = np.convolve(db, np.ones(k) / k, mode='same')

active = sm > thr
# silence gaps >= 120ms -> phrase boundaries
gaps = []
i = 0
while i < m:
    if not active[i]:
        j = i
        while j < m and not active[j]:
            j += 1
        if (j - i) * 0.010 >= 0.12 and i > 0 and j < m:
            gaps.append((round(i * 0.010, 2), round(j * 0.010, 2), round((j - i) * 0.010, 2)))
        i = j
    else:
        i += 1
print('PHRASE GAPS (>=120ms, mid-speech):')
for g in gaps:
    print(' ', g)

# speech segments
segs = []
in_s = False
for i in range(m):
    if active[i] and not in_s:
        s = i; in_s = True
    elif not active[i] and in_s:
        in_s = False
        segs.append((s * 0.010, i * 0.010))
if in_s:
    segs.append((s * 0.010, m * 0.010))
# merge closely spaced
merged = []
for s, e_ in segs:
    if merged and s - merged[-1][1] < 0.10:
        merged[-1] = (merged[-1][0], e_)
    else:
        merged.append((s, e_))
merged = [(a, b) for a, b in merged if b - a >= 0.08]
print('SPEECH SEGMENTS:')
for s, e_ in merged:
    print(f'  {s:6.2f} -> {e_:6.2f}  ({e_ - s:5.2f}s)')

json.dump({
    'dur': dur, 'sr': sr,
    'gaps': gaps,
    'segments': [(round(a, 3), round(b, 3)) for a, b in merged],
    'db': [round(float(x), 2) for x in db],
}, open(OUT, 'w'))
