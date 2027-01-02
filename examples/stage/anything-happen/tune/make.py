"""Nothing disturbs the minuet: the one in G that Christian Petzold wrote, from the notebook of Anna Magdalena Bach (1725), in a lounge. Whenever something happens, the same bars come in minor and in a terrible hurry, and then it goes on where it stopped.
Public domain, the notes are written out here by hand and arranged for this film. Barks, growls, the horn, fire, water and steps are made from numbers. Instruments: FluidR3 GM (MIT). The question is spoken by Kokoro (Apache 2.0).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm. Run it where `page` is:      python3 page/tune/make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BAR, SR, END = 1., 48000, 41; N = int(round(END * BAR * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi, k=2: sosfilt(butter(k, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a, axis=0)
def put(a, b, v=1., pan=0.):
    o = x; i = max(0, int(b * BAR * SR)); a = np.asarray(a); k = min(len(a), len(o) - i); o[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; o[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def whoosh(b0, b1, v=.5, lo=250, hi=5200, pan=0.):
    s = (b1 - b0) * BAR + .3; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .3), 0, 1); o = np.zeros(len(t))
    for i in range(8): c = lo * (hi / lo) ** (i / 7); o += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 7) * 4) ** 2)
    put(o * k ** 2 * np.where(t > s - .3, np.exp(-(t - s + .3) * 16), 1), b0, v, pan)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5, b, v, pan)
def thud(b, v=1., pan=0.): t = T(.45); put(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 22) + 52) / SR) * np.exp(-t * 13) + F(R.standard_normal(len(t)), 150, 1600) * np.exp(-t * 26) * .9, b, v, pan)
def paper(b, l=.3, v=.4): t = T(l); e = np.sin(np.pi * np.clip(t / l, 0, 1)) ** .7; g = .4 + .6 * np.abs(F(R.standard_normal(len(t)), 8, 40)) / .06; put(F(R.standard_normal(len(t)), 1200, 9000) * e * np.clip(g, 0, 2.2), b, v)
def n(ch, p, b, l, v): ev.append((b * BAR, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BAR, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BAR, 9, p, int(max(1, min(127, v))), 1))
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def click(b, v=.3, f=2400, pan=0.): t = T(.05); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + F(R.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 240) * .8, b, v, pan)
def key(b, v=.2, pan=0.): click(b, v, 1500 + 900 * R.random(), pan); thud(b, v * .16, pan)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v); KICKS.append(b)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def hat(b, v=.12, l=.05, pan=.2): t = T(l * 3); put(F(R.standard_normal(len(t)), 7000, 16000) * np.exp(-t / l * 1.4), b, v, pan)
KICKS = []
def timp(b, p=46, v=112): n(8, p, b, .8, v)
def plink(b, notes, v=84, ch=6, d=.25): [n(ch, p, b + i * d, .4, v) for i, p in enumerate(notes)]
def cymbal(b, v=.3): t = T(1.6); put(F(R.standard_normal(len(t)), 3800, 16000) * (np.exp(-t * 3.2) + .8 * np.exp(-t * 22)), b, v, -.2)
def roll(a, z, v=.16):
    for i in np.arange(a, z, 1 / 32): t = T(.07); k = (i - a) / (z - a); put(F(R.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 50), i, v * (.15 + .85 * k), .15)
def voice(b, l, f0, f1, forms, v=.5, rough=0.):   # a throat: a buzz through three narrow bands
    t = T(l); k = t / l; f = f0 + (f1 - f0) * k; f *= 1 + rough * np.sin(2 * np.pi * 33 * t); ph = np.cumsum(f) / SR; s = sum(np.sin(2 * np.pi * h * ph) / h ** .6 for h in range(1, 22)) + .5 * R.standard_normal(len(t)); o = sum(F(s, c * .82, c * 1.2) * g for c, g in forms); put(np.tanh(o * 1.5) * np.minimum(1, k * 14) * (1 - k) ** .45, b, v)
def pop(b, v=.3, f=500, pan=0.): t = T(.11); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * (t / .11) ** 1.6)) / SR) * np.exp(-t * 26), b, v, pan)
def boing(b, v=.2, f=180): t = T(.5); k = t / .5; put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * k + .22 * np.sin(2 * np.pi * 17 * t) * (1 - k))) / SR) * np.exp(-t * 6), b, v)
def chirp(b, v=.14, f=2500, pan=0.): t = T(.10); k = t / .10; put(np.sin(2 * np.pi * np.cumsum(f * (1 + .45 * np.sin(np.pi * k) + .1 * k)) / SR) * np.sin(np.pi * k) ** .8, b, v, pan)
def low(b, l, p=26, v=.5): t = T(l * BAR); f = 440 * 2 ** ((p - 69) / 12); put(np.tanh(2.2 * (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * 1.003 * t))) * np.minimum(1, t * 90) * np.exp(-t * 1.1 / (l * BAR)) * np.minimum(1, (t[-1] - t) * 60), b, v)


# ---- everything is in bars of one second, three beats each. Channels: 0 trombones, 1 trumpets, 2 vibraphone, 3 guitar, 4 strings, 5 trembling strings, 6 horns, 7 plucked bass, 8 timpani, 10 flute, 11 clarinet, 12 bassoon, 13 marimba
GMS = ((0, 57, 112, 76), (1, 56, 104, 46), (2, 11, 122, 74), (3, 24, 112, 46), (4, 48, 112, 60), (5, 44, 118, 44), (6, 60, 112, 50), (7, 32, 124, 64), (8, 47, 124, 64), (10, 73, 108, 76), (11, 71, 118, 56), (12, 70, 118, 70), (13, 12, 116, 84), (9, 0, 104, 64))
q = 1 / 3
def bark(b, v=.5, f0=430):
    t = T(.17); k = t / t[-1]; f = f0 * (1 + .75 * np.sin(np.pi * np.clip(k * 1.25, 0, 1))) * (1 - .25 * k); ph = np.cumsum(f) / SR; s = sum(np.sin(2 * np.pi * h * ph) / h ** .7 for h in range(1, 14)) + .9 * R.standard_normal(len(t)); o = F(s, 600, 1300) + F(s, 1500, 2600) * .7 + F(s, 250, 600) * .5; put(o * np.sin(np.pi * k ** .55) ** 1.2 * .5, b, v)
def mumble(b, l, f=250, v=.10, q=5):
    for i in range(q): voice(b + i * l / q, l / q * BAR * .9, f * (1 + .10 * np.sin(i * 2.1)), f * (1 + .10 * np.sin(i * 2.1 + 1) + (.35 if i == q - 1 else 0)), ((650 - 90 * (i % 3), 1.), (1500 + 250 * (i % 2), .5), (2700, .2)), v)
def wind(a, z, v=.1, f=500): t = T((z - a) * BAR); k = t / t[-1]; w = R.standard_normal(len(t)); put((F(w, f * .7, f * 1.3) * (1 + np.sin(2 * np.pi * .7 * t)) / 2 + F(w, f * 1.3, f * 2.2) * (1 - np.sin(2 * np.pi * .7 * t)) / 2) * np.minimum(1, k * 6) * np.minimum(1, (1 - k) * 6), a, v)
def crickets(a, z, v=.03):
    for c, (f, pan) in enumerate(((4300, -.6), (4650, .5), (3900, .1))):
        for b in np.arange(a + .05 * c, z - .12, .30 + .04 * c): t = T(.20); put(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 26 * t) > 0) * np.sin(np.pi * t / .2), b, v, pan)
def swell(a, z, v=.3, lo=120, hi=3000): t = T((z - a) * BAR); k = t / t[-1]; put(F(R.standard_normal(len(t)), lo, hi) * k ** 2.6, a, v)
def honk(b, v=.5): t = T(.24); f = 330 * (1 + .10 * np.sin(np.pi * np.clip(t / .24, 0, 1)) - .25 * np.clip((t - .17) / .07, 0, 1)); ph = np.cumsum(f) / SR; s = sum(np.sin(2 * np.pi * h * ph) / h ** .35 for h in range(1, 16)); put(F(np.tanh(s * .6), 380, 3800) * np.minimum(1, t * 120) * np.minimum(1, (.24 - t) * 30) * .5, b, v, -.4)
def squeak(b, l, f0, f1, v=.1, pan=0.): t = T(l); k = t / l; f = f0 + (f1 - f0) * k; put(np.sin(2 * np.pi * np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * 31 * t))) / SR) * np.sin(np.pi * k) * (.6 + .4 * np.sin(2 * np.pi * 57 * t)), b, v, pan)
def crackle(a, z, v=.12):
    t = T(z - a); put(F(R.standard_normal(len(t)), 90, 700) * np.minimum(1, t * 6) * np.minimum(1, (z - a - t) * 4) * .6, a, v, .4)
    for _ in range(int((z - a) * 26)): click(a + R.random() * (z - a), v * (.3 + R.random()), 900 + 2600 * R.random(), .2 + .5 * R.random())
def squirt(b, l, v=.3): t = T(l); k = t / l; put(F(R.standard_normal(len(t)), 2200, 9000) * np.minimum(1, t * 50) * (1 - k) ** .5, b, v, .2)
def hiss(b, l, v=.25): t = T(l); put(F(R.standard_normal(len(t)), 3000, 14000) * np.exp(-t * 3.4 / l) * np.minimum(1, t * 60), b, v, .4)
def boom(b, v=.9): t = T(.8); put(np.sin(2 * np.pi * np.cumsum(34 + 60 * np.exp(-t * 16)) / SR) * np.exp(-t * 6) * 1.2 + F(R.standard_normal(len(t)), 60, 500) * np.exp(-t * 12) * 1.2, b, v)
def motor(a, z, v=.07): t = T(z - a); k = np.minimum(1, t / .5) * np.minimum(1, (z - a - t) / .5); f = 40 + 75 * k; ph = np.cumsum(f) / SR; put((sum(np.sin(2 * np.pi * h * ph) / h for h in range(1, 9)) * .4 + F(R.standard_normal(len(t)), 300, 2600) * .8) * k, a, v, .4)
def growl(b, l, v=.4, f=52): voice(b, l, f, f * .8, ((300, 1.), (700, .6), (1500, .25)), v, .5)
def steps(a, z, d, v=.1, pan=0.):
    for i in range(int((z - a) / d)): thud(a + i * d, v * (.8 + .4 * R.random()), pan); click(a + i * d, v * .2, 900, pan)
# the minuet, bar by bar: (note, beat, length)
MIN = {1: ((74, 0, 1), (67, 1, .5), (69, 1.5, .5), (71, 2, .5), (72, 2.5, .5)), 2: ((74, 0, 1), (67, 1, .8), (67, 2, .8)), 3: ((76, 0, 1), (72, 1, .5), (74, 1.5, .5), (76, 2, .5), (78, 2.5, .5)), 4: ((79, 0, 1), (67, 1, .8), (67, 2, .8)),
  5: ((72, 0, 1), (74, 1, .5), (72, 1.5, .5), (71, 2, .5), (69, 2.5, .5)), 6: ((71, 0, 1), (72, 1, .5), (71, 1.5, .5), (69, 2, .5), (67, 2.5, .5)), 7: ((66, 0, 1), (67, 1, .5), (69, 1.5, .5), (71, 2, .5), (67, 2.5, .5)), 8: ((71, 0, .25), (69, .25, 2.5)), 15: ((71, 0, 1), (69, 1, 1 / 2), (71, 1.5, .0), (67, 2, .5), (66, 2.5, .5)), 16: ((67, 0, 2.8),)}
CH = {1: (43, (59, 62, 67)), 2: (47, (59, 62, 67)), 3: (48, (60, 64, 67)), 4: (47, (59, 62, 67)), 5: (45, (60, 64, 69)), 6: (43, (59, 62, 67)), 7: (38, (60, 62, 66)), 8: (38, (57, 62, 66)), 15: (38, (57, 60, 66)), 16: (43, (59, 62, 67))}
MIN[15] = ((69, 0, 1), (71, 1, .5), (69, 1.5, .5), (67, 2, .5), (66, 2.5, .5))
dark = lambda p: p - 1 if p % 12 in (11, 4) else p
def calm(b, m, v=1., band=0, cut=3.):   # the lounge: vibraphone, guitar, bass, brushes, as if nothing had happened
    for p, d, l in MIN[m]:
        if d < cut and l: n(2, p, b + d * q, l * q * 1.3, 104 * v); n(11, p, b + d * q, l * q * .95, 84 * v); band and [n(c, p + o, b + d * q, l * q * .95, w * v) for c, o, w in ((4, 0, 92), (10, 12, 92), (1, 0, 74))]
    r, c = CH[m]; n(7, r, b, .30, 108 * v)
    if cut > 2: n(7, r + 7 if m not in (7, 8, 15) else r + 7, b + 2 * q, .2, 84 * v)
    for i in (1, 2):
        if i < cut: [n(3, p, b + i * q + .008 * j, .16, 82 * v) for j, p in enumerate(c)]; hat(b + i * q, .11 * v, .05); clap(b + i * q, .05 * v)
        if i < cut and band: [n(6, p, b + i * q, .2, 78 * v) for p in c]
    kick(b, .42 * v); hat(b + q * .5, .04, .03); hat(b + q * 1.66, .05, .03); hat(b + q * 2.5, .05, .03)
def panic(b, m, chs, v=1., drums=1, up=0):   # the same bar in a terrible hurry, in minor: every note twice
    for p, d, l in MIN[m]:
        for i in range(max(1, int(round(l * 2)))):
            for c, o, w in chs: n(c, dark(p) + o + up, b + (d + i * .5) * q, .5 * q * .85, w * v)
    r, c = CH[m]
    for i in range(6): n(7, r + up + (12 if i % 2 else 0), b + i * q / 2, .12, 116 * v)
    [n(5, dark(p) + up + o, b, .97, 92 * v) for p in c for o in (0, 12)]
    if drums: [kick(b + i * q, .7) for i in range(3)]; [hit(38, b + (i + .5) * q, 92) for i in range(3)]; [hat(b + i * q / 4, .07, .03) for i in range(12)]
# 0: lunch
for i in range(4): calm(i, i + 1, 1., 0, 3 if i < 3 else 2.9)
chirp(.55, .05, 2600, .6); chirp(.68, .05, 2900, .6); chirp(2.4, .04, 2700, -.6); chirp(2.52, .04, 2500, -.6); steps(1.7, 3.3, .25, .09, .3)
# 4: the news
cymbal(4, .26); n(8, 43, 4, .3, 120)
for i in range(3): panic(4 + i, 1 + i, ((1, 0, 112), (0, -12, 104), (4, 12, 104)))
steps(4, 5.3, .07, .16, 0); [mumble(4.5 + i * .31, .5, f, .11, 4) for i, f in enumerate((310, 190, 270, 220, 340, 180, 260))]
honk(7.0); honk(7.30); calm(7, 5, .8, 0, 3); calm(8, 6); steps(7.15, 7.95, .09, .12)
# 9: on tiptoe. Somebody is at the door
for i in range(3):
    for j, p in enumerate((55, 58, 54, 57, 53, 56) if i % 2 == 0 else (52, 55, 51, 54, 50, 54)): n(12, p - 12, 9 + i + j * q / 2, .12, 118); n(13, p + 12, 9 + i + j * q / 2, .1, 108); click(9 + i + j * q / 2, .10, 1700 if j % 2 else 2200)
    [n(5, p, 9 + i, .97, 84 + i * 8) for p in ((55, 58, 62), (54, 57, 63), (54, 60, 63))[i]]; n(7, (43, 42, 38)[i], 9 + i, .9, 110); kick(9 + i, .6); kick(9 + i + 2 * q, .4)
[squeak(9.2 + i * .30, .16, 900 + 120 * i, 1300 + 90 * i, .07, (-.6, -.3, .3, .6)[i]) for i in range(4)]; [knock(10.3 + i * .17, .22, 300, (i % 3 - 1) * .5) for i in range(7)]
whoosh(11.95, 12.35, .5, 300, 3600, -.3); [squeak(12.06 + i * .08, .30, 1500 - 120 * i, 520, .09, -.3 - .2 * i) for i in range(4)]; squeak(12.66, .45, 520, 700, .04, .2); calm(12, 7, .9); calm(13, 8); [thud(12.72 + i * .07, .22, -.8) for i in range(4)]
# 14: fire
cymbal(14, .26); crackle(14, 17.6, .16); whoosh(13.85, 14.2, .5, 200, 2400, .5)
for i in range(3):
    panic(14 + i, (5, 6, 7)[i], ((10, 12, 112), (13, 12, 108), (1, 0, 92)), 1, 1, 2)
    voice(14.15 + i * .9, .62, 620, 800 + 60 * i, ((900, 1.), (1900, .6), (3000, .3)), .09, .12)
steps(14, 17.3, .11, .08, .4); squirt(17.0, .26, .40); squirt(17.33, .42, .46); hiss(17.35, 1.1, .30); calm(17, 1, .85); calm(18, 2); [pop(18.2 + i * .23, .10, 900 + 300 * (i % 2), .4) for i in range(3)]
# 19: the cloud
squeak(18.92, .50, 1900, 420, .10, -.4); boom(19.42, .55); pop(19.44, .3, 180, -.4); hiss(19.44, .5, .12)
for i in range(3): [n(0, p - o, 19.42 + i, .5, 104 - i * 8) for o in (0, 12) for p in ((55, 54, 53)[i],)]; [n(5, p, 19.42 + i * 1.0, .9, 88) for p in ((58, 62, 67), (57, 60, 66), (56, 59, 65))[i]]; n(7, (43, 42, 41)[i], 19.42 + i, .8, 110); kick(19.42 + i, .5); [n(12, p, 19.42 + i + .34 + k * .17, .14, 104) for k, p in enumerate(((55, 54, 53), (54, 53, 52), (53, 52, 50))[i])] if i < 2 else 0
voice(20.3, .55, 420, 300, ((600, 1.), (1100, .5)), .07, .1); click(22.0, .35, 1500, .4); motor(22.02, 24.0, .10); wind(22.3, 23.9, .10, 700); calm(22, 3, .9); calm(23, 4); [n(2, 79 + p, 22.6 + i * .11, .3, 80) for i, p in enumerate((0, 2, 4, 7, 9, 12, 14))]
# 24: three steps, then the glass is full
for i, b in enumerate((24.15, 24.6, 25.05)): boom(b, .8 + .1 * i); n(8, 38, b, .5, 124); [n(0, p, b, .30, 116) for p in (38, 45)]; n(6, 50, b, .3, 108)
growl(25.2, 1.2, .5, 50); growl(26.7, 1.1, .5, 46); swell(24, 25.05, .25)
for i, c in enumerate(((50, 54, 57, 60, 63), (51, 55, 58, 61, 64), (52, 56, 59, 62, 65))):
    b = 25.05 + i; [n(5, p + 12, b, .96, 92 + 8 * i) for p in c]; [n(0, p - 12, b, .9, 108) for p in c[:2]]; [n(8, 38 + i, b + j * q / 2, .1, 88 + 5 * j) for j in range(6)]; [n(7, 38 + i, b + j * q / 2, .12, 112) for j in range(6)]; [n(1, c[3] + 12 + (1 if j % 2 else 0), b + j * q / 2, .12, 88 + i * 8) for j in range(6)]; kick(b, .8); kick(b + 2 * q, .5)
# 28: one word
bark(28.02, .85); bark(28.35, .6, 400); voice(28.16, .5, 300, 700, ((700, 1.), (1500, .6)), .16, .2); [boom(28.45 + i * .22, .35) for i in range(3)]; boom(29.2, 1.1); [n(8, p, 29.2, .5, 120) for p in (43, 31)]; [thud(29.5 + i * .01, .12, (i % 3 - 1) * .6) for i in range(9)]
calm(29.33 - q, 5, .0001); calm(30, 7, .9); [hit(54, 29.34 + i * .2, 30) for i in range(0)]
for i in range(7): t0 = T(.11); put(F(R.standard_normal(len(t0)), 700, 3200) * np.sin(np.pi * t0 / .11), 29.7 + i * .205, .07, .2)
# 31: back from lunch
calm(31, 8, .85); calm(32, 1, .55, 0, 1); steps(31, 32.1, .25, .12, -.4)
n(7, 43, 34.2, .5, 110); [n(3, p, 34.2 + .012 * i, .5, 92) for i, p in enumerate((55, 59, 62, 67))]; [n(2, p, 34.2, .9, 92) for p in (67, 71, 74)]; kick(34.2, .5)
calm(35, 7, .75); calm(36, 8, .9); roll(36.4, 37, .10); whoosh(36.55, 37, .24, 300, 3000)
# 37: the name, with everybody
cymbal(37, .22); n(8, 43, 37, .3, 110)
for i, m in enumerate((1, 2, 15)): calm(37 + i, m, 1.06, 1)
[n(c, p, 40, .95, v) for c, p, v in ((7, 43, 110), (2, 67, 104), (2, 71, 96), (2, 79, 100), (4, 59, 84), (4, 62, 84), (4, 67, 92), (10, 79, 88), (6, 55, 76), (6, 59, 76), (11, 67, 88))]; kick(40, .5); cymbal(40, .12)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in GMS: t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=96))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/placidly-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.42', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x *= .62; x[:L] += y[:L] * 1.5
def duck(a, z, k): i0, i1, f = int(a * SR), int(z * SR), int(.06 * SR); x[i0:i1] *= k; x[i0 - f:i0] *= np.linspace(1, k, f)[:, None]; x[i1:i1 + f] *= np.linspace(k, 1, f)[:, None]
duck(33.9, 34.17, .05)
e = np.sqrt(np.convolve((x ** 2).mean(1)[::480], np.hanning(41) / np.hanning(41).sum(), 'same') + 1e-7); g = np.clip(.15 / np.maximum(e, .03), .45, 1.9) ** .6; x *= np.interp(np.arange(len(x)), np.arange(len(g)) * 480, g)[:, None]
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', __file__.replace('tune/make.py', 'assets/sounds/ask.mp3'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32); i = int(32.6 * SR); x[i - 2400:i + len(a) + 2400] *= .35; x[i:i + len(a)] += (a / np.abs(a).max() * .62)[:, None]
x = x[:N]; x = np.tanh(x * 1.85) * .70; f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
