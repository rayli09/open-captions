"""The Bridal Chorus (Richard Wagner, 1850), "here comes the bride", for kazoos, claps and a bass drum: 143 beats a minute, everything made here
from numbers. The horse sings a verse alone. It lifts off with the wedding, stops for "actually", and gallops at the end.
A beat is .42 s, as in js/words.js. Needs numpy.

    python3 make.py OUT.wav
"""
import sys, wave
import numpy as np

B, SR, END = .42, 48000, 72
N = int((END + .5) * B * SR); dry, wet, drums = (np.zeros((N, 2)) for _ in range(3)); rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(bus, b, x, v, side=0.0):
    i = int(b * B * SR)
    if i >= N: return
    x = x[:N - i]; bus[i:i + len(x), 0] += x * v * np.cos((side + 1) * np.pi / 4); bus[i:i + len(x), 1] += x * v * np.sin((side + 1) * np.pi / 4)
def voice(m, long, peaks, buzz, vib, rate, scoop, slide=0.0, seed=0):   # somebody hums (peaks: what the mouth lets through), and a skin buzzes
    t = np.arange(int(long * SR)) / SR; bend = -scoop * np.exp(-t * 22) + vib * np.sin(2 * np.pi * rate * t + seed) * np.minimum(1, t / .18) + slide * (t / long) ** 1.5
    ph = 2 * np.pi * np.cumsum(hz(m) * 2 ** (bend / 12)) / SR; x = np.zeros(len(t)); f = hz(m); k = 1
    while f * k < 9000 and k < 44: x += (sum(a * np.exp(-((f * k - c) / w) ** 2) for c, w, a in peaks) + .12 / k) * np.sin(k * ph + k * .7 + seed); k += 1
    x /= np.abs(x).max() + 1e-9
    if buzz: y = np.tanh(3.2 * x) - .55 * np.abs(np.tanh(2 * x)); y -= y.mean(); x = (1 - buzz) * x + buzz * y / np.abs(y).max()
    return x * np.minimum(1, t / .012) * np.minimum(1, (long - t) / .03)
KAZOO = [(650, 320, 1), (1500, 420, .75), (2900, 700, .5)]; LOW = [(260, 200, 1), (700, 300, .7), (1700, 500, .3)]; HORSE = [(430, 160, 1), (820, 200, .85), (2500, 380, .4)]
seen = {}
def kazoo(b, m, d, v=.2, side=0.0, slide=0.0):
    for i, (tune, s) in enumerate(((0, -.35), (.09, .4))):
        key = (m, d, i, slide)
        if key not in seen: seen[key] = voice(m + tune, d * B, KAZOO, .62, .22, 5.6 + i * .5, 1.2, slide, i * 1.7)
        add(dry, b + i * .012, seen[key], v, side + s); add(wet, b, seen[key], v * .5, side - s)
def bass(b, m, d=.42, v=.34):
    key = ("b", m, d); seen.setdefault(key, voice(m, d * B, LOW, .4, 0, 5, 2.5) + .5 * np.sin(2 * np.pi * hz(m) * np.arange(int(d * B * SR)) / SR) * np.exp(-np.arange(int(d * B * SR)) / SR * 6)); add(dry, b, seen[key], v)
def horse(b, m, d, v=.42): add(dry, b, voice(m, d * B, HORSE, .16, .75, 6.4, 3.5), v, .1); add(wet, b, voice(m, d * B, HORSE, .16, .75, 6.4, 3.5), v * .8, .3)
def kick(b, v=.8): t = np.arange(int(.28 * SR)) / SR; add(drums, b, np.sin(2 * np.pi * (52 * t + 4.2 * (1 - np.exp(-t * 34)))) * np.exp(-t * 11), v)
def noise(b, long, fall, lo, hi, v, side=0.0): n = int(long * SR); f = np.fft.rfft(rng.standard_normal(n)); q = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(f / (1 + (lo / np.maximum(q, 1)) ** 6) / (1 + (q / hi) ** 6), n); add(drums, b, x * np.exp(-np.arange(n) / SR * fall), v, side)
def clap(b, v=.5): [noise(b + k, .13, 34 if k > .03 else 100, 900, 5200, v, s) for k, s in ((0, -.3), (.018, .4), (.036, 0))]
tick = lambda b, v=.12: noise(b, .05, 90, 6500, 16000, v, .3)
def clop(b, v=.3, m=84): t = np.arange(int(.05 * SR)) / SR; add(drums, b, np.sin(2 * np.pi * hz(m) * t) * np.exp(-t * 90), v, .15)
def crash(b, v=.35): noise(b, 1.5, 3.2, 3200, 15000, v)

F = 65   # the F above middle C. (beat, steps above F, how long)
A1 = [(0, -5, .9), (1, 0, .72), (1.75, 0, .24), (2, 0, 1.8)]; A2 = [(4, -5, .9), (5, 2, .72), (5.75, -1, .24), (6, 0, 1.8)]; A = A1 + A2
Bb = [(0, -5, .9), (1, 0, .72), (1.75, 5, .24), (2, 5, .95), (3, 4, .45), (3.5, 2, .45), (4, 0, .95), (5, -1, .72), (5.75, 0, .24), (6, 2, 1.8)]
def sing(b, notes, up=0, v=.2, third=0, fast=1, cut=99):
    for t, s, d in notes:
        if t >= cut: continue
        kazoo(b + t / fast, F + 12 + s + up, d / fast, v)
        if third: kazoo(b + t / fast, F + 12 + up + {-5: -8, 0: -3, 2: -2, -1: -5, 5: 2, 4: 0}[s], d / fast, v * .6 * third, .3)
def oom(b, roots, up=0, v=1.0, fast=False):
    for i, r in enumerate(roots):
        t = b + i; bass(t, 41 + r + up, .42, .36 * v); kick(t, .72 * v); clap(t + .5, .36 * v); tick(t + .25, .08 * v); tick(t + .75, .1 * v)
        for p in ((0, 4, 7) if r in (0, -5 + 5) else (-1, 2, 7) if r in (-5, 7) else (0, 5, 9)): kazoo(t + .5, F + p + up, .26, .055 * v, .5)
RA, RB = (0, 0, 0, 0, -5, -5, 0, 0), (0, 0, 5, 5, 0, -5, -5, -5)
# you two
for t, s, d in A1: kazoo(t + .2, F + 12 + s, d * .9, .2)
[clap(b, .3) for b in (3.4, 3.7)]; kick(3.9, .9); crash(3.9, .2)
sing(4, A2 and [(t - 4, s, d) for t, s, d in A2], 0, .21, 1); oom(4, (-5, -5, 0), 0, .9)
[bass(7.4 + i * .5, 41, .3, .22) for i in range(5)]; [tick(7.5 + i / 4, .06 + .01 * i) for i in range(10)]; [clap(9.5 + i / 8, .1 + .08 * i) for i in range(4)]
# 200 guests, and a horse
crash(10, .3); sing(10, A, 0, .2, 1, 1, 5); oom(10, RA[:5]); kazoo(15, F + 12, .5, .24); kick(15, 1); crash(15, .25); oom(16, (0, 0)); sing(16, [(0, 0, .45), (.5, 2, .45), (1, 4, .45), (1.5, 5, .45), (2, 7, .4)], 0, .19, 0)
# it can
kazoo(18.9, F + 7, .2, .12); [tick(19 + i / 2, .1) for i in range(2)]
for t, s, d in A: horse(20 + t / 2, 53 + s, d / 2 * 1.04, .5)
[bass(20 + i, 41 + (0 if i != 2 else -5), .4, .22) for i in range(4)]; [clap(23 + i / 4, .12 + .1 * i) for i in range(4)]
# and more, and more
crash(24, .32); sing(24, Bb, 0, .2, 1); oom(24, RB); [clap(31.5 + i / 8, .12 + .08 * i) for i in range(4)]
# up
crash(32, .35); sing(32, A, 2, .2, 1.1); [(bass(32 + i, 43 + RA[i], .42, .34 - .02 * i), kick(32 + i, .7 - .07 * i), clap(32.5 + i, .34 - .04 * i)) for i in range(8)]
for m in (55, 62, 67, 71): add(wet, 34, voice(m, 6.4 * B, KAZOO, .1, .15, 4.6, 0) * np.hanning(int(6.4 * B * SR)), .09, (m - 63) / 12)
# actually
[tick(40.7 + i * .5, .06) for i in range(3)]; kazoo(42.7, F, 1.1, .07, 0, -.5); kick(43.9, .6)
# everything flies off
for i in range(20): noise(45 + i * .15, .06, 60, 1500, 9000, .12 + .008 * i)
kazoo(46.4, F + 19, 3.5, .15, 0, -22); kick(50, 1); crash(50, .3); kazoo(50.5, F, .3, .16); kazoo(51, F + 4, .3, .16); kazoo(51.5, F + 7, .5, .18)
# away
def gallop(b, n, v=.3): [clop(b + i + k, v * w, m) for i in range(n) for k, w, m in ((0, 1, 82), (.33, .6, 86), (.5, .8, 79))]
gallop(53, 10); gallop(63, 8, .26); [clap(53 + i / 2, .12 + .03 * i) for i in range(6)]; sing(53, [(0, -5, .4), (.5, -1, .4), (1, 2, .4), (1.5, 5, .4), (2, 7, .45), (2.5, 9, .45)], 0, .17)
crash(56, .36); sing(56, A, 0, .22, 1.2); oom(56, RA, 0, 1.05); sing(56.5, [(0, 7, .24), (.5, 9, .24), (1, 12, .4)], 0, .1)
[bass(64 + i, 41 + (0, 0, 5)[i], .4, .28) for i in range(3)]; sing(64, Bb, 0, .13, 0, 1, 3)
kazoo(67.4, F + 4, .5, .2, 0, -1); kazoo(68.1, F, 1.1, .2, 0, -2.5)
for t, s, d in ((69, -5, .45), (69.5, -1, .45), (70, 0, 1.2)): horse(t, 53 + s, d, .5); kazoo(t, F + 12 + s, d, .13)
kick(70, 1); crash(70, .22); bass(70, 41, .8, .36); kick(71.2, .8); clap(71.2, .4)

d = int(.11 * SR); room = np.zeros_like(wet)
for k, g in enumerate((.5, .36, .27, .19, .13, .09), 1): room[d * k:] += (wet[:-d * k] if k % 2 else wet[:-d * k, ::-1]) * g
out = np.tanh(1.5 * (dry + .5 * room + .25 * wet + drums)); out *= .84 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out[:int(END * B * SR)] * 32767).astype("<i2").tobytes())
