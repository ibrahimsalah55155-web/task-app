"""Procedural cinematic score + mechanical SFX, locked to the 7-scene timeline.
Writes music.wav and sfx.wav (48 kHz stereo, exactly 60 s)."""
import os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

HERE = os.path.dirname(os.path.abspath(__file__))
SR, DUR = 48000, 60.0
N = int(SR * DUR); t = np.arange(N) / SR
rng = np.random.default_rng(7)
CUTS = [8, 16, 24, 34, 45, 54]

def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def env(a, d, length):
    n = int(length * SR); e = np.exp(-np.arange(n) / (d * SR))
    k = int(a * SR); e[:k] *= np.linspace(0, 1, k) if k else 1
    return e
def place(buf, x, at, gain=1.0, pan=0.0):
    i = int(at * SR); j = min(N, i + len(x)); x = x[:j - i] * gain
    buf[0, i:j] += x * np.sqrt(0.5 * (1 - pan)) * 1.414
    buf[1, i:j] += x * np.sqrt(0.5 * (1 + pan)) * 1.414
def curve(points):  # piecewise-linear automation over the whole minute
    xs, ys = zip(*points); return np.interp(t, xs, ys)
def saw(f, ph=0.0): return 2 * ((f * t + ph) % 1) - 1

# ---------- music ----------
mus = np.zeros((2, N))
# D minor world: drone on D, pad chord moves per scene
D1 = 36.71
chords = [  # (start, freqs) — Dm, Bb, Gm, F/A, Dm(add9), Bb(#11) tension, Dm -> D (resolve)
    (0, [73.42, 110.0, 146.83, 174.61]), (8, [58.27, 116.54, 146.83, 174.61]),
    (16, [49.0, 98.0, 146.83, 116.54]), (24, [55.0, 87.31, 130.81, 174.61]),
    (34, [73.42, 110.0, 164.81, 174.61]), (45, [58.27, 116.54, 164.81, 146.83]),
    (54, [73.42, 110.0, 146.83, 185.0])]
pad = np.zeros(N)
for idx, (s0, fs) in enumerate(chords):
    s1 = chords[idx + 1][0] if idx + 1 < len(chords) else DUR
    g = np.clip((t - s0 + 0.8) / 1.6, 0, 1) * np.clip((s1 + 0.8 - t) / 1.6, 0, 1)
    for f in fs:
        for det in (-0.12, 0.0, 0.11):
            pad += g * saw(f * (1 + det / 100 * 12), rng.random()) * 0.05
pad = lp(pad, 900) * curve([(0, .35), (8, .6), (24, .7), (34, .85), (44, 1), (45, .45), (53, .8), (54, .6), (58, .7), (60, 0)])
lfo = 0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t)
mus[0] += pad * (0.8 + 0.2 * lfo); mus[1] += pad * (0.8 + 0.2 * (1 - lfo))
drone = lp(saw(D1) + 0.5 * saw(D1 * 1.003), 160) * 0.35 * curve([(0, 0), (1.5, 1), (58, 1), (60, 0)])
mus += drone
# heartbeat pulse (sub thump), enters at scene 2, intensifies through scene 5, drops for 6
bpm = 84; beat = 60 / bpm
k = np.sin(2 * np.pi * np.cumsum(np.exp(-np.arange(int(.35 * SR)) / (.05 * SR)) * 90 + 42) / SR) * env(0.002, 0.12, .35)
for n in range(int(DUR / beat)):
    tb = 8 + n * beat
    if tb > 59: break
    if 45 <= tb < 49.5: continue
    g = 0.55 if tb < 34 else 0.8
    place(mus, k, tb, g); 
    if tb >= 24 and tb < 45: place(mus, k, tb + beat * 0.5, g * 0.35)
# ticking-clock arpeggio (soft plucks), "investigation" motif, scenes 3-5 and 7
notes = [146.83, 174.61, 220.0, 261.63, 220.0, 174.61, 293.66, 220.0]
for n in range(int(DUR / (beat / 2))):
    tb = n * beat / 2
    if not (16 <= tb < 45 or 54.5 <= tb < 58.5): continue
    f = notes[n % len(notes)] * (2 if tb >= 34 else 1)
    L = int(.6 * SR); tt = np.arange(L) / SR
    pl = (np.sin(2 * np.pi * f * tt) + .3 * np.sin(2 * np.pi * 2 * f * tt)) * np.exp(-tt / .18)
    place(mus, pl, tb, 0.08 if tb < 34 else 0.06, pan=0.5 * np.sin(n))
# riser into scene 5 and into the ending
for a, b in [(31.5, 34), (51.5, 54)]:
    L = int((b - a) * SR); x = rng.standard_normal(L); w = np.linspace(0, 1, L) ** 2
    x = bp(x, 400, 6000) * w * 0.25
    place(mus, x, a, 1.0)
# final impact + tail
L = int(5 * SR); tt = np.arange(L) / SR
boom = (np.sin(2 * np.pi * (40 + 40 * np.exp(-tt / .1)) * tt) * np.exp(-tt / 1.2) + lp(rng.standard_normal(L), 300) * np.exp(-tt / .4) * .6)
place(mus, boom, 54.0, 0.5)
# soft reverb-ish wash: a few delayed, low-passed copies
wet = np.zeros_like(mus)
for d, g in [(.113, .35), (.241, .28), (.389, .2), (.577, .14)]:
    s = int(d * SR); wet[:, s:] += mus[:, :N - s] * g
mus = mus + lp(wet, 3500) * 0.6
mus *= curve([(0, 0), (0.6, 1), (59.0, 1), (60, 0)])
mus = mus / np.max(np.abs(mus)) * 0.7

# ---------- mechanical SFX ----------
sfx = np.zeros((2, N))
def whoosh(length=1.0, lo=200, hi=4000):
    L = int(length * SR); x = rng.standard_normal(L)
    e = np.sin(np.pi * np.linspace(0, 1, L)) ** 2
    return bp(x, lo, hi) * e
def clunk():  # heavy mechanical latch: low thump + metallic ring + click
    L = int(.9 * SR); tt = np.arange(L) / SR
    thump = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt / .08)
    ring = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt / d) for f, d in [(1230, .12), (1877, .08), (2645, .05)]) * .25
    click = hp(rng.standard_normal(L), 3000) * np.exp(-tt / .006)
    return thump + ring + click * .8
def servo(length=.7, f0=180, f1=420):  # motor whir
    L = int(length * SR); tt = np.arange(L) / SR
    f = np.linspace(f0, f1, L); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * .3 + np.sin(2 * ph) * .3
    return lp(x, 2500) * np.sin(np.pi * tt / length) ** .5 * .5
def tick():
    L = int(.05 * SR); tt = np.arange(L) / SR
    return hp(rng.standard_normal(L), 2500) * np.exp(-tt / .004) + np.sin(2 * np.pi * 3200 * tt) * np.exp(-tt / .01) * .4
def shutter():
    a = tick() * 1.4; b = tick() * 1.0; out = np.zeros(int(.12 * SR)); out[:len(a)] += a; out[int(.07 * SR):int(.07 * SR) + len(b)] += b; return out
def beep(f=1800, length=.09):
    L = int(length * SR); tt = np.arange(L) / SR; return np.sin(2 * np.pi * f * tt) * np.minimum(1, (length - tt) * 60) * np.minimum(1, tt * 400)
def glitch(length=.35):
    L = int(length * SR); x = rng.standard_normal(L); x = np.repeat(x[::120], 120)[:L]
    return bp(x, 300, 5000) * (rng.random(L // 800 + 1).repeat(800)[:L] > .45)

for c in CUTS:  # every scene transition: whoosh into a clunk
    place(sfx, whoosh(.9), c - .75, .5, pan=-.3); place(sfx, clunk(), c, .55)
place(sfx, servo(1.2, 120, 300), 0.2, .35)                         # S1 photo slides in
for x in (1.1, 3.0, 4.6): place(sfx, beep(900, .12), x, .12)       # S1 empty metadata fields
for i in range(5): place(sfx, clunk() * .5, 8.4 + i * .28, .35, pan=-.6 + .3 * i)   # S2 letters lock in
place(sfx, servo(2.0, 90, 260), 12.0, .3)                          # S2 globe spins up
for i in range(10): place(sfx, tick(), 16.4 + i * .52, .35, pan=.4 * np.sin(i))  # S3 rewinding through copies
place(sfx, beep(1500, .15), 21.6, .18); place(sfx, beep(2000, .2), 21.8, .18)    # S3 source found
for x in (26.3, 27.4, 28.5, 29.6): place(sfx, shutter(), x, .45); place(sfx, servo(.4, 300, 600), x - .35, .2)  # S4 reticles
for i in range(14): place(sfx, tick(), 35 + i * .3, .25, pan=.5 * np.cos(i))       # S5 map scan
for x in (40.9, 41.5): place(sfx, beep(1760, .12), x, .2)          # S5 matches
place(sfx, beep(330, .3), 42.6, .22)                               # S5 mismatch
for x in (48.3, 49.6, 51.3, 52.2): place(sfx, glitch(), x, .3)     # S6 doubt glitches
place(sfx, servo(1.5, 400, 120), 55.0, .25)                         # S7 settle
sfx = sfx / np.max(np.abs(sfx)) * 0.7

sf.write(os.path.join(HERE, 'music.wav'), mus.T.astype(np.float32), SR, subtype='PCM_24')
sf.write(os.path.join(HERE, 'sfx.wav'), sfx.T.astype(np.float32), SR, subtype='PCM_24')
print('ok', mus.shape, sfx.shape)
