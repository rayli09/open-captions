"""Bach on a Monday: the Toccata and Fugue in D minor (BWV 565) for organ, harpsichord and a dance beat, and his Jesu, Joy of Man's Desiring (BWV 147) when the rare card turns over.
Both tunes are from the 1700s and in the public domain; the notes are written out here by hand. Shouts, pops, typing, shutters, stamps and chirps are made from numbers. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import os, re, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt
BEAT, SR, END = .40, 48000, 88; N = int(round(END * BEAT * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi, k=2: sosfilt(butter(k, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a, axis=0)
def put(a, b, v=1., pan=0.):
    o = x; i = max(0, int(b * BEAT * SR)); a = np.asarray(a); k = min(len(a), len(o) - i); o[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; o[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def whoosh(b0, b1, v=.5, lo=250, hi=5200, pan=0.):
    s = (b1 - b0) * BEAT + .3; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .3), 0, 1); o = np.zeros(len(t))
    for i in range(8): c = lo * (hi / lo) ** (i / 7); o += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 7) * 4) ** 2)
    put(o * k ** 2 * np.where(t > s - .3, np.exp(-(t - s + .3) * 16), 1), b0, v, pan)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5, b, v, pan)
def thud(b, v=1., pan=0.): t = T(.45); put(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 22) + 52) / SR) * np.exp(-t * 13) + F(R.standard_normal(len(t)), 150, 1600) * np.exp(-t * 26) * .9, b, v, pan)
def paper(b, l=.3, v=.4): t = T(l); e = np.sin(np.pi * np.clip(t / l, 0, 1)) ** .7; g = .4 + .6 * np.abs(F(R.standard_normal(len(t)), 8, 40)) / .06; put(F(R.standard_normal(len(t)), 1200, 9000) * e * np.clip(g, 0, 2.2), b, v)
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def click(b, v=.3, f=2400, pan=0.): t = T(.05); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + F(R.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 240) * .8, b, v, pan)
def key(b, v=.2, pan=0.): click(b, v, 1500 + 900 * R.random(), pan); thud(b, v * .16, pan)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v); KICKS.append(b)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def hat(b, v=.12, l=.05, pan=.2): t = T(l * 3); put(F(R.standard_normal(len(t)), 7000, 16000) * np.exp(-t / l * 1.4), b, v, pan)
KICKS = []
def timp(b, p=46, v=112): n(8, p, b, .8, v)
def plink(b, notes, v=84, ch=6, d=.25): [n(ch, p, b + i * d, .4, v) for i, p in enumerate(notes)]# ---- small sounds
def cymbal(b, v=.3): t = T(1.6); put(F(R.standard_normal(len(t)), 3800, 16000) * (np.exp(-t * 3.2) + .8 * np.exp(-t * 22)), b, v, -.2)
def roll(a, z, v=.16):
    for i in np.arange(a, z, 1 / 8): t = T(.07); k = (i - a) / (z - a); put(F(R.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 50), i, v * (.25 + .75 * k), .15)
def beat(at, l=4, v=1.): [kick(at + i, .85 * v) for i in range(int(l))]; [clap(at + i, .26 * v) for i in range(int(l)) if i % 2]; [hat(at + i / 4, (.07, .03, .12, .03)[i % 4] * v, .04 + .05 * (i % 4 == 2)) for i in range(int(4 * l))]
def voice(b, l, f0, f1, forms, v=.5, rough=0.):   # a throat: a buzz through three narrow bands
    t = T(l); k = t / l; f = f0 + (f1 - f0) * k; f *= 1 + rough * np.sin(2 * np.pi * 33 * t); ph = np.cumsum(f) / SR; s = sum(np.sin(2 * np.pi * h * ph) / h ** .6 for h in range(1, 22)) + .5 * R.standard_normal(len(t)); o = sum(F(s, c * .82, c * 1.2) * g for c, g in forms); put(np.tanh(o * 1.5) * np.minimum(1, k * 14) * (1 - k) ** .45, b, v)
def shout(b, f=250, v=.40): voice(b, .30, f * 1.25, f * .82, ((780, 1), (1250, .8), (2700, .45)), v, .12)
def pop(b, v=.3, f=500, pan=0.): t = T(.11); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * (t / .11) ** 1.6)) / SR) * np.exp(-t * 26), b, v, pan)
def boing(b, v=.2, f=180): t = T(.5); k = t / .5; put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * k + .22 * np.sin(2 * np.pi * 17 * t) * (1 - k))) / SR) * np.exp(-t * 6), b, v)
def shutter(b, v=.3): [put(F(R.standard_normal(int(.03 * SR)), 1800, 9000) * np.exp(-T(.03) * 120), b + d / BEAT, v * g, .1) for d, g in ((0, 1), (.055, .7), (.075, .5))]
def chirp(b, v=.14, f=2500, pan=0.): t = T(.10); k = t / .10; put(np.sin(2 * np.pi * np.cumsum(f * (1 + .45 * np.sin(np.pi * k) + .1 * k)) / SR) * np.sin(np.pi * k) ** .8, b, v, pan)
def slash(b, v=.5): t = T(.5); k = t / .5; w = R.standard_normal(len(t)); put(sum(F(w, c, c * 1.5) * np.exp(-((k - q) * 7) ** 2) for c, q in ((8000, .05), (5000, .18), (2800, .33), (1500, .5))) * 1.2, b, v)
def low(b, l, p=26, v=.5): t = T(l * BEAT); f = 440 * 2 ** ((p - 69) / 12); put(np.tanh(2.2 * (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * 1.003 * t))) * np.minimum(1, t * 90) * np.exp(-t * 1.1 / (l * BEAT)) * np.minimum(1, (t[-1] - t) * 60), b, v)
def chord(b, ps, l, chs, v=100): [n(c, p + u, b, l, v * w) for p in ps for c, u, w in chs]
def run(b, ps, d, chs, v=104, hold=.9): [n(c, p + u, b + i * d, d * hold, v * w) for i, p in enumerate(ps) for c, u, w in chs if p]
ORG = ((0, 0, 1), (0, 12, .8), (1, 0, .9)); 
# ---- 0: the famous beginning. The pack falls, and lands on the long note
whoosh(0, 1.2, .45, 5000, 300); run(1., (81, 79), .125, ORG, 118); [n(c, 81 + u, 1.25, 1.2, 120 * w) for c, u, w in ORG]; thud(1.25, 1.1); kick(1.25, 1.); cymbal(1.25, .26); low(1.25, 1.6, 26, .30)
run(2.75, (79, 77, 76, 74, 73), .125, ORG, 112); [n(c, 74 + u, 3.375, .8, 116 * w) for c, u, w in ORG]; kick(3.375, .8); pop(2, .16, 420); pop(3, .16, 520)
run(4.25, (69, 67), .125, ORG, 116); [n(c, 69 + u, 4.5, .6, 118 * w) for c, u, w in ORG]; run(5.2, (64, 65, 61), .25, ORG, 112); [n(c, 62 + u, 5.95, .5, 114 * w) for c, u, w in ORG]
for i, p in enumerate((37, 49, 52, 55, 58, 61, 64)): [n(c, p + u, 6.1 + i * .27, 1.9 - i * .27, 92 + i * 4) for c, u in ((0, 0), (4, 12))]
roll(5.5, 8, .17); [click(5.5 + i * .16, .10 + .012 * i, 1200 + 90 * i) for i in range(15)]; slash(8, .62); cymbal(8, .3); kick(8, 1.); chord(8.35, (38, 50, 57, 62, 66, 69, 74), 2.6, ((0, 0, .8), (4, 0, .8), (12, 0, .6))); [pop(8.9 + i * .16, .16, 420 + 110 * i, (i - 2) / 3) for i in range(5)]; whoosh(10.5, 12, .4, 300, 7000); roll(10, 12, .12)
# ---- the fugue: one note that stays and a tune that goes around it
def fugue(b, line, peg, chs, v=100): [run(b + i * .5, (m, peg), .25, chs, v * (1.1 if i % 2 == 0 else .95), .8) for i, m in enumerate(line)]
def bass(b, ps, v=112, ch=7): [(n(ch, p, b + i, .42, v), n(ch, p + 12, b + i + .5, .3, v * .8)) for i, p in enumerate(ps)]
H = ((1, 0, 1), (0, 0, .62)); 
# 12: the one that shouts. A word on every beat
fugue(12, (67, 65, 64, 62, 61, 62, 64, 65, 57, 59, 61, 62, 64, 65, 67, 64), 69, H, 106); bass(12, (38, 38, 33, 33, 38, 38, 33, 33)); beat(12, 8); cymbal(12, .3); low(12, 1, 26, .2); [shout(13.25 + i, 250 + 26 * i) for i in range(4)]; [chord(13.25 + i, (50, 57, 62, 65), .4, ((2, 0, .9),), 112) for i in range(4)]; [shout(17.3 + i, 215, .2) for i in range(2)]; whoosh(19.2, 20, .3)
# 20: the one that looks over the edge, nine times
fugue(20, (67, 65, 64, 62, 61, 62, 64, 65), 69, ((3, 0, 1), (6, 12, .8)), 104); fugue(24, (70, 69, 67, 65, 64, 65, 67, 64), 73, ((3, 0, 1), (6, 0, .8)), 104); bass(20, (43, 43, 38, 38, 45, 45, 33, 33), 100, 11); [kick(20 + i, .7) for i in range(8)]; [hat(20.5 + i, .11, .08) for i in range(8)]; boing(21.3, .22); [pop(21.55 + i * .3333, .26, 480 * 2 ** (k / 12), (-1) ** i * .4) for i, k in enumerate((0, 2, 3, 5, 7, 8, 11, 12, 14))]; [clap(b, .22) for b in (25, 27)]; chord(25, (57, 61, 64), .4, ((2, 0, .8),)); chord(25.5, (57, 61, 67), .4, ((2, 0, .8),)); whoosh(27.2, 28, .3)
# 28: the one that writes. Up and down and up again, and a typewriter
up = (62, 64, 65, 67, 69, 70, 72, 74, 76, 74, 72, 70, 69, 67, 65, 64); run(28, up, .25, ((1, 0, 1), (4, 0, .8)), 102); run(32, tuple(p - 2 if p not in (64, 76) else p - 3 for p in up[:12]) + (69, 71, 73, 76), .25, ((1, 0, 1), (4, 0, .8), (5, 12, .4)), 106); bass(28, (38, 41, 34, 38, 36, 40, 33, 33)); beat(28, 8, .95); cymbal(28, .2); [key(29.3 + i * .125, .10 + .05 * R.random(), R.random() - .5) for i in range(48)]; ding(33.3, .12, 2093); ding(35.1, .12, 2093); whoosh(35.2, 36, .3)
# 36: the one that takes photos of screens
fugue(36, (74, 73, 74, 69, 70, 69, 67, 65), 62, H, 104); fugue(40, (64, 65, 67, 69, 70, 67, 64, 61), 69, H, 108); bass(36, (38, 38, 43, 43, 45, 45, 33, 33)); beat(36, 7, 1.); [shutter(b, .42) for b in (37.5, 38.5, 39.5, 40.5, 41.5, 42.5)]; roll(41, 44, .17); whoosh(42.4, 44, .35)
# 44: everything stops. One card has its back to us
cymbal(44, .22); thud(44, .9); low(44, 5, 26, .30); [n(4, p, 44, 5, 46) for p in (38, 45, 50)]; [n(8, 38, 45 + i * .125, .2, 30 + i * 2.6) for i in range(30)]; [(thud(b, .55), thud(b + .32, .35)) for b in (45, 46, 47, 48)]; whoosh(46.8, 49, .4, 200, 7000); run(48, (69, 71, 73, 76), .25, ((15, 0, .7),), 84)
JOY = (62, 64, 66, 69, 67, 67, 71, 69, 69, 74, 73, 74, 69, 66, 62, 64, 66, 67, 69, 71, 69, 67, 66, 64, 66, 62, 61, 62)
def joy(b, chs, k=28, v=100): [n(c, p + u, b + i / 3, .42, v * w * (1.12 if i % 3 == 0 else .92)) for i, p in enumerate(JOY[:k]) for c, u, w in chs]
HARM = ((38, 62, 66), (38, 62, 67), (43, 59, 62), (38, 66, 69), (35, 62, 66), (40, 59, 64), (42, 62, 69), (45, 61, 64), (38, 62, 66))
# 49: it says thank you
chord(49, (38, 50, 57, 62, 66, 69, 74, 78), 1.4, ((4, 0, .9), (12, 0, .9), (2, 0, .7)), 112); cymbal(49, .42); kick(49, .9); joy(49, ((14, 12, 1), (15, 12, .7), (3, 0, .6))); [[n(4, p, 49 + i, 1., 62) for p in h] + [n(11, h[0], 49 + i, .8, 96)] for i, h in enumerate(HARM)]; [ding(49 + i * .12, .07, 1175 * 2 ** (k / 12)) for i, k in enumerate((0, 4, 7, 12, 16, 19))]; [chirp(b, .12, f) for b, f in ((51.2, 2400), (51.45, 2800), (51.7, 2600), (53.6, 2500), (53.85, 3000))]; whoosh(56.9, 58, .3); roll(56, 58, .12)
# 58: four answers, four stamps
run(58, (74, 76, 78, 81), .25, ((1, 0, 1), (0, 0, .6)), 104); fugue(59, (67, 66, 64, 62), 69, H, 100); cymbal(58, .24); beat(58, 10, 1.); bass(58, (38, 38, 43, 43, 45, 45, 38, 38, 33, 33))
for i, h in enumerate(((50, 57, 62, 66), (55, 59, 62, 67), (57, 61, 64, 69), (50, 62, 66, 74))): b = 61 + i; thud(b, 1.1); knock(b, .45, 210); click(b, .3, 900); chord(b, h, .55, ((0, 0, .9), (2, 0, .9), (1, 12, .8)), 116)
run(65, (69, 71, 73, 74, 76, 78, 79, 81, 83, 81, 79, 76), .25, ((1, 0, 1), (4, 0, .8)), 104); whoosh(67, 68, .35)
# 68: a whole hand of them
joy(68, ((15, 12, 1), (0, 0, .8), (4, 12, .7), (5, 24, .35))); [[n(4, p, 68 + i, 1., 74) for p in h] for i, h in enumerate(HARM)]; bass(68, [h[0] for h in HARM], 112); beat(68, 9, 1.); cymbal(68, .36); [pop(68.9 + i * .25, .15, 520 * 2 ** (k / 12), (i - 4) / 5) for i, k in enumerate((0, 2, 4, 5, 7, 9, 11, 12, 14))]; [chirp(70 + i * .5, .07, 2300 + 180 * (i % 4), (-1) ** i * .5) for i in range(12)]; whoosh(76.1, 77, .25)
# 77: the name, and the famous beginning once more, as small as it can be
thud(77.2, .5); chord(78.25, (38, 50, 57, 62, 66, 69), 3.4, ((4, 0, .8), (12, 0, .8), (0, 0, .5)), 104); kick(78.25, .9); cymbal(78.25, .3); [ding(78.25 + i * .1, .05, 1175 * 2 ** (k / 12)) for i, k in enumerate((0, 4, 7, 12))]; pop(79.5, .2, 600)
run(81., (93, 91), .125, ((14, 0, 1), (15, 0, .8)), 104); [n(c, 93, 81.25, .9, 108) for c in (14, 15)]; run(82.5, (91, 90, 88, 86, 85), .16, ((14, 0, 1), (15, 0, .8)), 98); chord(83.4, (38, 50, 57, 66, 74, 86), 4, ((14, 0, 1), (4, 0, .6), (15, 0, .8)), 96); chirp(84.6, .12, 2500); chirp(84.9, .12, 3000)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 19, 104, 64), (1, 6, 112, 78), (2, 61, 112, 50), (3, 45, 122, 48), (4, 48, 104, 62), (5, 9, 112, 80), (6, 12, 120, 54), (7, 38, 112, 64), (8, 47, 127, 64), (10, 58, 116, 64), (11, 33, 122, 62), (12, 52, 104, 64), (14, 10, 127, 58), (15, 8, 124, 72), (9, 0, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/graciously-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); q = np.arange(len(x)) / SR / BEAT; duck = np.ones(len(x))
for b in KICKS: d = q - b; w = (d >= 0) & (d < .8); duck[w] = np.minimum(duck[w], .5 + .5 * np.clip(d[w] / .55, 0, 1))
x *= .8; x[:L] += y[:L] * duck[:L, None] * 1.5; x = x[:N]
x = np.tanh(x * 1.0) * .72; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))

