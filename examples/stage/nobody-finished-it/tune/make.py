"""The report arrives like the day of judgement, after the Dies irae of Verdi's Requiem (1874), and leaves like a walk in the country, the first theme of Beethoven's Sixth (1808).
Both are in the public domain; the notes are written out here by hand and arranged for this film. Blows, wind, crickets, paper and mumbling are made from numbers. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm. Run it where `page` is:      python3 page/tune/make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BAR, SR, END = 240 / 168, 48000, 27.5; N = int(round(END * BAR * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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

# ---- everything is in bars. Channels: 0 trombones and tuba, 1 trumpets, 2 choir, 3 plucked, 4 strings, 5 quick strings, 6 horns, 7 basses, 8 timpani, 10 flute, 11 clarinet, 12 bells
def drum(b, v=1.): t = T(1.1); put(np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t * 26)) / SR) * np.exp(-t * 4.2) * 1.1 + F(R.standard_normal(len(t)), 60, 420) * np.exp(-t * 15) * 1.5 + F(R.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 90) * .3, b, v)
GM = (55, 58, 62, 67)
def smash(b, ch=GM, l=.30, v=1., root=31):
    drum(b, .62 * v); cymbal(b, .22 * v); n(8, root + 12, b, .3, 122 * v); [n(7, root + k, b, l, 120 * v) for k in (0, 12)]; [n(0, p - 12, b, l, 118 * v) for p in ch]; [n(1, p + 12, b, l, 116 * v) for p in ch[1:]]; [n(6, p, b, l, 112 * v) for p in ch]; [n(4, p + o, b, l, 116 * v) for p in ch for o in (0, 12)]; [n(2, p + 12, b, l * 1.3, 112 * v) for p in ch]
def swirl(b, l, top, v=92, down=True):   # strings that run, sixteen notes to a bar
    S0 = (0, -1, -3, -4, -5, -7, -9, -10) if down else (-12, -10, -9, -7, -5, -4, -2, 0)
    for i in range(int(round(l * 16))): p = top + S0[i % 8] - (12 if (i // 8) % 2 and down else 0) + (12 if (i // 8) % 2 and not down else 0); n(5, p, b + i / 16, 1 / 15, v * (1.1 if i % 4 == 0 else .9)); n(5, p - 12, b + i / 16, 1 / 15, v * .8)
def wrath(b, seq, v=1.):   # the cry: each note as choir, trumpets and horns
    for p, d, l in seq: [n(2, p + o, b + d, l, 120 * v) for o in (0, -12)]; n(2, p - 5, b + d, l, 84 * v); n(1, p, b + d, l * .92, 104 * v); n(6, p - 12, b + d, l * .95, 104 * v); n(0, p - 24, b + d, l * .9, 100 * v)
def off(b, l, v=.5):       # the great drum between the beats
    for i in range(int(l * 2)): drum(b + i / 2 + .25, v); n(8, 43 if i % 2 else 38, b + i / 2 + .25, .2, 112)
def pulse(b, l, root, v=96): [n(7, root + (12 if i % 2 else 0), b + i / 8, .10, v) for i in range(int(l * 8))]
def swell(a, z, v=.3, lo=120, hi=3000): t = T((z - a) * BAR); k = t / t[-1]; put(F(R.standard_normal(len(t)), lo, hi) * k ** 2.6, a, v)
def zap(b, v=.5): t = T(.5); k = t / .5; put(np.tanh(3 * np.sin(2 * np.pi * np.cumsum(1800 * np.exp(-k * 4) + 90 + 500 * (R.random(len(t)) > .5)) / SR)) * np.exp(-k * 6) + F(R.standard_normal(len(t)), 2500, 15000) * np.exp(-k * 9) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 57 * t))), b, v)
def wind(a, z, v=.1, f=500): t = T((z - a) * BAR); k = t / t[-1]; w = R.standard_normal(len(t)); put((F(w, f * .7, f * 1.3) * (1 + np.sin(2 * np.pi * .7 * t)) / 2 + F(w, f * 1.3, f * 2.2) * (1 - np.sin(2 * np.pi * .7 * t)) / 2) * np.minimum(1, k * 6) * np.minimum(1, (1 - k) * 6), a, v)
def crickets(a, z, v=.03):
    for c, (f, pan) in enumerate(((4300, -.6), (4650, .5), (3900, .1))):
        for b in np.arange(a + .05 * c, z - .12, .30 + .04 * c): t = T(.20); put(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 26 * t) > 0) * np.sin(np.pi * t / .2), b, v, pan)
def mumble(b, l, f=250, v=.10, q=5):
    for i in range(q): voice(b + i * l / q, l / q * BAR * .9, f * (1 + .10 * np.sin(i * 2.1)), f * (1 + .10 * np.sin(i * 2.1 + 1) + (.35 if i == q - 1 else 0)), ((650 - 90 * (i % 3), 1.), (1500 + 250 * (i % 2), .5), (2700, .2)), v)
def harp(a, z, ps, v=70): [n(12, p, a + (z - a) * i / len(ps), .5, v + 30 * i / len(ps)) for i, p in enumerate(ps)]
# 0: dawn. One low note that grows
[n(7, p, 0, 2.95, 74) for p in (31, 43)]; [n(0, p, .0, 2.9, 60) for p in (31, 38)]; [n(2, p, 1.25, 1.7, 74) for p in (55, 62)]; [n(4, p, 1.25, 1.7, 66) for p in (67, 70)]; [n(8, 31 + 12, 1.25 + i / 24, .05, 30 + i * 2) for i in range(41)]; drum(0, .35); drum(1.25, .45); swell(1.6, 3, .55); roll(2.1, 3, .12); [n(5, 55 + k, 2.5 + i / 16, .06, 60 + i * 6) for i, k in enumerate((0, 2, 3, 5, 7, 8, 11, 12))]
# 3: four blows, four landscapes
for i, c in enumerate((GM, GM, (55, 60, 63, 67), (54, 57, 62, 66))): smash(3 + i * .5, c, .34, 1., 31 if i < 2 else 36 if i == 2 else 38)
wind(3.5, 4, .10, 420); wind(4, 4.5, .12, 900); swell(4.5, 5.0, .30, 200, 1400)
# 5: they all come. The cry, strings that run, the drum between the beats
smash(5, GM, .2); wrath(5, ((79, 0, .72), (79, .75, .22), (79, 1, .47), (78, 1.5, .47))); swirl(5, 2, 91); off(5, 2, .42); pulse(5, 2, 31)
wrath(7, ((77, 0, .47), (76, .5, .47), (75, 1, .47), (74, 1.5, .47), (74, 2, .22), (75, 2.25, .22), (74, 2.5, .47))); swirl(7, 1, 89); swirl(8, 1, 87); swirl(9, 1, 86, 92, False); off(7, 3, .42); pulse(7, 1, 34); pulse(8, 1, 36); pulse(9, 1, 38); [smash(b, c, .12, .8, q) for b, c, q in ((7, (53, 58, 62, 65), 34), (8, (55, 60, 63, 67), 36), (9, (54, 57, 62, 66), 38))]
[ding(7.1 + i * .07, .035, 1900 if i % 2 else 2300) for i in range(8)]; [click(8 + i / 16, .07, 1500 + 200 * (i * 5 % 4), .4 * np.sin(i * 2)) for i in range(15)]; swell(9, 9.9, .34, 150, 1300)
# 10: on tiptoe to the slab. 10.75: do not
[n(5, p, 10 + i / 24, .05, 40 + i * 3) for i in range(18) for p in (62, 66, 69)]; [n(3, p, 10 + i * .125, .1, 92) for i, p in enumerate((50, 51, 50, 51, 54, 57))]; zap(10.75, .42); smash(10.75, (54, 60, 63, 69), .16, 1.05, 38); voice(10.80, .55, 520, 330, ((900, 1.), (1500, .7), (2800, .3)), .16, .1); thud(11.16, .4); knock(11.22, .1)
# 11.5: everybody thinks so. Bassoon and plucked strings say the cry very politely
[n(11, p, 11.5 + d, l, 104) for p, d, l in ((67, 0, .2), (67, .25, .1), (67, .375, .1), (66, .5, .2), (65, .75, .2), (64, 1, .2), (63, 1.25, .2))]; [n(3, p, 11.5 + i * .25, .1, 104) for i, p in enumerate((43, 50, 43, 50, 43, 48))]; [n(3, p, 11.625 + i * .25, .1, 74) for i in range(6) for p in (58, 62)]; [voice(12.08 + k * .004, .5, f, f * .9, ((420, 1.), (900, .4)), .07) for k, f in enumerate((118, 142, 205, 96))]; [kick(11.5 + i * .25, .34) for i in range(6)]
# 13: Colin, a clock, three seasons
[click(13 + i / 8, .13 if i % 2 == 0 else .09, 1900 if i % 2 == 0 else 1400, .2) for i in range(16)]; [n(3, p, 13 + i * .25, .1, 100) for i, p in enumerate((43, 46, 50, 46, 41, 45, 50, 45))]; [n(4, p, 13 + d, .97, 62) for d, c in ((0, (62, 67, 70)), (1, (60, 66, 69))) for p in c]; [n(11, p, 13 + d, l, 92) for p, d, l in ((79, 0, .45), (78, .5, .22), (77, .75, .22), (76, 1, .45), (75, 1.5, .22), (74, 1.75, .22))]; chirp(13.7, .09, 2600, .3); chirp(13.78, .09, 2900, .3); chirp(14.3, .07, 2700, .3); wind(13.9, 15, .16, 800); [kick(13 + i * .25, .30) for i in range(8)]; roll(14.5, 15, .12); [n(5, 62 + k, 14.5 + i / 16, .06, 66 + i * 6) for i, k in enumerate((0, 1, 4, 5, 7, 8, 11, 12))]
# 15: nobody. Everything they have, and then nothing
smash(15, GM, .3); wrath(15, ((79, 0, .47), (82, .5, .47), (81, 1, .22), (79, 1.25, .22), (78, 1.5, .44))); swirl(15, 1, 91); swirl(16, .94, 86, 100, False); off(15, 1.5, .44); pulse(15, 1, 31); pulse(16, .9, 38); smash(16, (54, 57, 62, 66), .2, 1., 38); swell(15.9, 16.97, .85, 200, 7000)
# 17: crickets
crickets(17.12, 19.45); wind(17, 19.5, .035, 420); mumble(17.56, .92, 262, .13); click(18.9, .05, 800)
# 19.5: it folds, and every fold is a step up into the morning
for i, (q, c, r0) in enumerate(((0, GM, 31), (1.5, (55, 60, 63, 67), 36), (3, (57, 60, 65, 69), 41), (4, (58, 62, 65, 70), 34), (5, (60, 64, 67, 72), 36))): b = 19.5 + q / 4; whoosh(b, b + .13, .30, 300, 2600); paper(b, .25, .3); smash(b + .17, c, .14, .66 + .05 * i, r0)
[n(4, p, 20.75, .74, 76) for p in (60, 64, 67, 72)]; harp(20.95, 21.5, (60, 64, 67, 70, 72, 76, 79, 82, 84, 88), 74); ding(21.08, .16, 2093); ding(21.14, .10, 3136); pop(21.3, .18, 700)
# 21.5: the country, and everything is light
T0 = ((69, .125, .11), (70, .25, .11), (74, .375, .11), (72, .5, .11), (70, .625, .06), (69, .6875, .06), (67, .75, .11), (72, .875, .11), (65, 1, .11), (67, 1.125, .11), (69, 1.25, .11), (70, 1.375, .06), (69, 1.4375, .06), (67, 1.5, .45))
def country(b, chs, v=100): [n(c, p + u, b + d, l * 1.05, v * w) for p, d, l in T0 for c, u, w in chs]
FM, C7 = (53, 57, 60, 65), (52, 55, 58, 60)
def walkb(b, ch, root, l=1, v=1.): [n(3, root + (12 if i % 2 else 0), b + i / 4, .15, 100 * v) for i in range(int(l * 4))]; [n(3, p + 12, b + i / 4 + .125, .1, 70 * v) for i in range(int(l * 4)) for p in ch[1:]]
country(21.5, ((4, 0, 1), (10, 12, .8))); [n(7, p, 21.5, 1.95, 74) for p in (41, 48)]; [n(4, p, 21.5, 1.95, 52) for p in (53, 60)]; walkb(21.5, FM, 41, 1); walkb(22.5, C7, 36, 1); [chirp(21.9 + i * .37, .04, 2500 + 250 * (i % 3), (i % 3 - 1) * .6) for i in range(5)]; [voice(22.34 + k * .01, .55, f, f * 1.25, ((560, 1.), (1000, .5)), .06) for k, f in enumerate((150, 230, 128))]; harp(23.5, 24, (60, 64, 67, 70, 72, 76, 79, 82), 82); roll(23.5, 24, .10); [n(6, p, 23.5, .45, 76) for p in (60, 64, 67)]
# 24: the name, with everybody, and a full stop. Colin turns the page
cymbal(24, .2); drum(24, .4); country(24, ((4, 0, 1), (4, 12, .8), (10, 12, .8), (1, 0, .62), (6, -12, .7)), 112); [n(7, p, 24, 1.95, 92) for p in (41, 29)]; [n(6, p, 24 + d, .95, 76) for d, c in ((0, FM), (1, C7)) for p in c]; walkb(24, FM, 41, 1, 1.1); walkb(25, C7, 36, 1, 1.1); [kick(24 + i / 4, .42) for i in range(8)]; [n(c, p, 26, 1.1, v) for c, p, v in ((7, 29, 96), (7, 41, 96), (4, 65, 84), (4, 69, 84), (4, 72, 84), (4, 77, 88), (6, 53, 72), (6, 57, 72), (10, 89, 74), (12, 89, 70))]; n(8, 41, 26, .4, 104); paper(26.45, .35, .42); chirp(26.8, .08, 2700, -.5); chirp(26.88, .08, 3000, -.5)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 57, 112, 76), (1, 56, 100, 74), (2, 52, 127, 64), (3, 45, 122, 54), (4, 48, 112, 60), (5, 48, 108, 44), (6, 60, 112, 50), (7, 43, 116, 72), (8, 47, 124, 64), (10, 73, 104, 70), (11, 71, 112, 58), (12, 46, 112, 80), (9, 0, 100, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=96))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/shortly-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.42', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x *= .62; i0, i1 = int(17 * BAR * SR), int(17.5 * BAR * SR); y[i0:i1] *= np.exp(-np.arange(i1 - i0) / SR * 9)[:, None]; x[:L] += y[:L] * 1.5
# loud and quiet places nearer to each other, then the top rounded off
e = np.sqrt(np.convolve((x ** 2).mean(1)[::480], np.hanning(41) / np.hanning(41).sum(), 'same') + 1e-7); g = np.clip(.15 / np.maximum(e, .03), .45, 1.9) ** .6; x *= np.interp(np.arange(len(x)), np.arange(len(g)) * 480, g)[:, None]
x = x[:N]; x = np.tanh(x * 1.5) * .68; f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
