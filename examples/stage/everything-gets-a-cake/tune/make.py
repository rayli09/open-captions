"""Für Elise (Ludwig van Beethoven, 1810) as dark, fast electronic music: 133 beats a minute, four to a bar, everything made here from numbers.
It begins alone, gets a bass when the agent comes, a kick when the cake lands, and all of it when everybody complains. Then it stops dead for Dave.
A beat is .45 s, as in js/words.js. Needs numpy.

    python3 make.py OUT.wav
"""
import sys, wave
import numpy as np

B, SR, END = .45, 48000, 78.4
N = int(END * B * SR); dry, wet, low, drums = (np.zeros((N, 2)) for _ in range(4)); kicks = []
rng = np.random.default_rng(4)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def add(bus, b, x, v, side=0.0):
    i = int(b * B * SR); x = x[:max(0, N - i)]; bus[i:i + len(x), 0] += x * v * np.cos((side + 1) * np.pi / 4); bus[i:i + len(x), 1] += x * v * np.sin((side + 1) * np.pi / 4)
def notes(f, long, open_, close, fall, odd=False, wide=0.0, hold=None):   # a saw (or a square) made of its overtones, which die away one after another
    t = np.arange(int(long * SR)) / SR; x = np.zeros(len(t)); k = 1
    while f * k < 15000 and k < 60:
        cut = close + (open_ - close) * np.exp(-t * fall); g = 1 / (1 + (f * k / cut) ** 4) / k; x += g * np.sin(2 * np.pi * f * k * (1 + wide) * t + k * wide * 900); k += 2 if odd else 1
    e = np.minimum(1, t / .003) * np.minimum(1, (long - t) / .02); return x * e * (np.exp(-t * hold) if hold else 1)
seen = {}
def pluck(b, m, v=.3, side=0.0, bright=5200, long=.5):
    key = ("p", m, bright, long); seen.setdefault(key, notes(hz(m), long, bright, 300, 11, hold=5.5) + .5 * notes(hz(m), long, bright, 300, 11, odd=True, wide=.004, hold=5.5)); add(dry, b, seen[key], v, side); add(wet, b, seen[key], v * .55, -side)
def lead(b, m, d, v=.16):
    key = ("l", m, d)
    if key not in seen: seen[key] = [notes(hz(m), d * B + .05, 7000, 2600, 5, wide=w, hold=1.6) for w in (-.006, .005, .0008)]
    for x, s in zip(seen[key], (-.7, .7, 0)): add(dry, b, x, v, s); add(wet, b, x, v * .3, -s)
def bass(b, m, d=.42, v=.42, bright=900):
    key = ("b", m, d, bright); seen.setdefault(key, notes(hz(m), d * B, bright, 160, 14) + .9 * np.sin(2 * np.pi * hz(m) * np.arange(int(d * B * SR)) / SR) * np.minimum(1, (d * B - np.arange(int(d * B * SR)) / SR) / .02)); add(low, b, seen[key], v)
def pad(b, ms, d, v=.035):
    for i, m in enumerate(ms):
        t = np.arange(int(d * B * SR)) / SR; e = np.minimum(1, t / .3) * np.minimum(1, (d * B - t) / .25)
        for s, w in ((-.8, -.004), (.8, .004)): add(wet, b, notes(hz(m), d * B, 1500, 900, 1, wide=w) * e, v, s)
def kick(b, v=.95):
    t = np.arange(int(.32 * SR)) / SR; add(drums, b, np.sin(2 * np.pi * (46 * t + 26 * (1 - np.exp(-t * 34)) / 6.5)) * np.exp(-t * 9) + .25 * rng.standard_normal(len(t)) * np.exp(-t * 400), v); kicks.append(b)
def noise(b, long, fall, hp, v, side=0.0):
    n = int(long * SR); x = rng.standard_normal(n); f = np.fft.rfft(x); q = np.fft.rfftfreq(n, 1 / SR); f *= 1 / (1 + (hp / np.maximum(q, 1)) ** 6); add(drums, b, np.fft.irfft(f, n) * np.exp(-np.arange(n) / SR * fall), v, side)
hat = lambda b, v=.12: noise(b, .06, 70, 7500, v, .25)
openhat = lambda b, v=.14: noise(b, .2, 16, 6500, v, -.2)
def clap(b, v=.34):
    for k in (0, .022, .045): noise(b + k, .16, 26 if k > .04 else 90, 1100, v)
def rise(b, d, v=.2):
    n = int(d * B * SR); t = np.linspace(0, 1, n); x = rng.standard_normal(n); f = np.fft.rfft(x); q = np.fft.rfftfreq(n, 1 / SR); x = np.fft.irfft(f / (1 + (2500 / np.maximum(q, 1)) ** 4), n); add(drums, b, x * t ** 2.5, v)
def boom(b, v=.9):
    t = np.arange(int(1.6 * SR)) / SR; add(drums, b, np.sin(2 * np.pi * (34 * t + 3.2 * (1 - np.exp(-t * 9)))) * np.exp(-t * 2.6), v); noise(b, 1.2, 4, 900, v * .22)

E5, D5s, B4, D5, C5, A4, C4, E4, G4s = 76, 75, 71, 74, 72, 69, 60, 64, 68
TURN = [E5, D5s, E5, D5s, E5, B4, D5, C5]
ELISE = [TURN + [A4, 0, 0, C4, E4, A4, 0, 0], [B4, 0, 0, E4, G4s, B4, 0, 0, C5, 0, 0, E4, 0, 0, 0, 0], TURN + [A4, 0, 0, C4, E4, A4, 0, 0], [B4, 0, 0, E4, C5, B4, 0, 0, A4, 0, 0, 0, 0, 0, 0, 0]]
MAJOR = [[76, 0, 0, 67, 77, 76, 0, 0, 74, 0, 0, 65, 76, 74, 0, 0], [72, 0, 0, 64, 74, 72, 0, 0, 71, 0, 64, 76, 64, 76, 88, 87]]
ROOTS = [[45, 45], [40, 45], [45, 45], [40, 45]]; ROOTSM = [[48, 43], [45, 40]]
def tune(b, bar, how, up=0, v=1.0):
    bar = bar + [0] * (16 - len(bar))
    for i, m in enumerate(bar):
        if not m: continue
        d = 1
        while i + d < 16 and not bar[i + d]: d += 1
        how(b + i / 4, m + up, min(d, 4) / 4, v)
P = lambda b, m, d, v: pluck(b, m, .3 * v, .3 * np.sin(b * 7))
L = lambda b, m, d, v: (lead(b, m, d, .15 * v), lead(b, m - 12, d, .08 * v), pluck(b, m, .2 * v, .4))
def groove(b, roots, full=1.0, clapped=True):
    for i in range(4): kick(b + i, .92)
    for i in range(16):
        r = roots[i // 8]
        if i % 4: bass(b + i / 4, r - (0 if i % 4 != 3 else -12), .24, .36 * full)
        hat(b + i / 4, .05 + .06 * (i % 4 == 2) * 2)
    for i in range(4): openhat(b + i + .5, .1 * full)
    if clapped: clap(b + 1); clap(b + 3)

# you, alone
for i, m in enumerate(TURN): pluck(1 + i / 4, m, .26, .2)
pluck(3, A4, .3); pluck(3, 45, .3, 0, 1500, 1.2); [pluck(3.75 + i / 4, m, .22, -.2) for i, m in enumerate((C4, E4, A4))]
pluck(5, B4, .3); pluck(5, 40, .3, 0, 1500, 1.2); [pluck(5.75 + i / 4, m, .22, -.2) for i, m in enumerate((E4, G4s, B4))]; pluck(7, C5, .3); pluck(7, 45, .3, 0, 1500, 1.2)
# the agent comes
tune(8, ELISE[2], P); [bass(8 + i / 2, 45, .4, .2 + .02 * i, 500 + 90 * i) for i in range(7)]; [hat(8 + i / 2, .06) for i in range(8)]; rise(9.6, 2.4, .22); [clap(11 + i / 4, .1 + .06 * i) for i in range(4)]
boom(12, .7); tune(12, ELISE[3], P); groove(12, ROOTS[3], .8, False)
for k in range(4): groove(16 + 4 * k, ROOTS[k], .95, k > 0); tune(16 + 4 * k, ELISE[k], P if k < 2 else L, 0, 1.0)
# it goes round
for k in range(2): groove(32 + 4 * k, ROOTSM[k], 1); tune(32 + 4 * k, MAJOR[k], L)
rise(37, 3.6, .3); [clap(39 + i / 8, .06 + .035 * i) for i in range(8)]
boom(41, .8)
for k, bar in enumerate((ELISE[0], ELISE[1])): groove(40 + 4 * k, ROOTS[k]) if k == 0 else [(kick(44 + i), bass(44.25 + i, 40), bass(44.5 + i, 40), clap(44 + i + .5, .3), openhat(44.5 + i)) for i in range(2)]
tune(40, ELISE[0], L, 0, 1.15); tune(40, ELISE[0], P, 12, .7); tune(44, ELISE[1][:8], L, 0, 1.15); tune(44, ELISE[1][:8], P, 12, .7)
# Dave
for b, m in ((46.5, 45), (47.5, 45), (48.5, 40), (49, 45)): bass(b, m, .3, .4, 420)
for k in range(2): [(bass(49.5 + 4 * k + i, (45, 45, 40, 45)[i], .3, .42, 520), hat(50 + 4 * k + i, .09)) for i in range(4)]
tune(49.6, TURN + [A4] + [0] * 7, P, -12, .9); boom(52.2, .5); tune(53.6, [B4, 0, 0, E4, C5, B4, 0, 0, A4, 0, 0, 0, 0, 0, 0, 0], P, -12, .9); boom(55.6, .4); pluck(57.6, 45, .3, 0, 1200, 1.4); pluck(57.6, 57, .25, 0, 1200, 1.4)
# the name
rise(58.2, 1.8, .3); boom(60, .9)
for k in range(2): groove(60 + 4 * k, ROOTSM[k]); tune(60 + 4 * k, MAJOR[k][:16] if k == 0 else MAJOR[1][:9] + [0] * 7, L, 0, 1.15); pad(60 + 4 * k, [(60, 64, 67), (57, 60, 64)][k], 4, .03)
boom(68, .5)
# and again
for b, m in ((68.4, 88), (68.9, 87), (69.4, 88), (69.9, 87), (70.4, 88), (70.9, 83), (71.4, 86), (71.9, 84)): pluck(b, m, .17, .2, 3800, .9)
boom(73, .35); [pluck(73.5 + i * .09, m, .24, .15 * i, 4200, 2.2) for i, m in enumerate((45, 57, 61, 64, 69, 73, 81))]; pluck(75.5, 93, .1, .4, 4000, 2)

pump = np.ones(N); t = np.arange(int(.3 * SR)) / SR; dip = 1 - .72 * np.exp(-t * 12)
for b in kicks: i = int(b * B * SR); n = min(len(dip), N - i); pump[i:i + n] = np.minimum(pump[i:i + n], dip[:n])
d = int(.75 * B * SR); echo = np.zeros_like(wet); src = wet.copy()
for k in range(1, 6): echo[d * k:] += (src[:-d * k] if k % 2 else src[:-d * k, ::-1]) * .5 ** k
out = 1.3 * (dry + .55 * echo + .35 * wet) * (.35 + .65 * pump)[:, None] + .8 * low * pump[:, None] + drums; out = np.tanh(out * 1.25); out *= .89 / np.abs(out).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
