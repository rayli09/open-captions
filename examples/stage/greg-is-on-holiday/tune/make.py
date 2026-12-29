"""The Ride of the Valkyries (Wagner, 1856) on a mail cart: a surf band in a hurry, one guest for every office, and an empty road in the middle.
Rattle, brakes, paper, crowd and wind are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 11 / 30, 48000, 102; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def voice(f, shape, t):                                      # a throat: a buzz through three resonances
    s = 2 * ((np.cumsum(f) / SR) % 1) - 1; return sum(F(s, c * .86, c * 1.16) * a for c, a in shape)
AH, EH, OH, MM = ((750, 1), (1200, .7), (2600, .25)), ((560, 1), (1850, .7), (2600, .35)), ((480, 1), (820, .7), (2500, .12)), ((280, 1), (900, .15), (2200, .05))
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
# ---- the tune: a dotted figure and two notes in every bar of three beats
fig = lambda b, a, c, d: [(a, b, .5), (c, b + .5, .17), (d, b + .667, .333)]
bar = lambda b, a, c, d, e=0: fig(b, a, c, a) + ([(d, b + 1, 1), (e, b + 2, 1)] if e else [(d, b + 1, 1.9)])
MINOR = [(54, -.333, .333)] + bar(0, 59, 54, 62, 59) + bar(3, 62, 59, 66, 62) + bar(6, 66, 62, 69, 57) + bar(9, 62, 57, 66)
MAJOR = [(54, -.333, .333)] + bar(0, 59, 54, 63, 59) + bar(3, 63, 59, 66, 63) + bar(6, 66, 63, 71, 66) + bar(9, 66, 63, 71)
LAST = [(66, -.333, .333)] + bar(0, 71, 66, 75, 71) + bar(3, 75, 71, 78, 75) + bar(6, 78, 73, 76, 73)
def play(chs, at, tune, v, up=0, lo=-1, hi=99, short=.9): [n(c, p + up + u, at * 3 + s, l * short, v * w) for p, s, l in tune if lo <= s < hi for c, u, w in chs]
Bm, D, B, Fs, E = (47, 50, 54), (50, 54, 57), (47, 51, 54), (42, 46, 49), (52, 56, 59)
def band(b0, cs, up=0, v=1., drums=1, guitar=1, strings=1):
    for i, c in enumerate(cs):
        for q in range(3):
            b = (b0 + i) * 3 + q; r = c[0] + up - 12; r += 12 if r < 29 else 0; n(10, r, b, .3, 116 * v); n(10, r + (0 if q < 2 else 7), b + .5, .15, 96 * v); n(10, r, b + .667, .3, 108 * v)
            if guitar: [n(1, p + up, b + o, l, w * v) for p in (c[0], c[0] + 7) for o, l, w in ((0, .3, 84), (.5, .12, 70), (.667, .26, 80))]
            if strings: [n(4, p + up + 12, b + k / 3, .3, (92 if k == 0 else 74) * v) for k in range(3) for p in (c[k % 3], c[(k + 1) % 3])]
            if drums: hit(36, b, 116 * v); hit(38, b + .667, 104 * v); [hit(42, b + o, w * v) for o, w in ((0, 74), (.333, 56), (.667, 70))]; q == 2 and hit(38, b + .333, 60 * v)
fill = lambda b, k=6: [hit((38, 38, 48, 48, 45, 41)[i * 6 // k], b + i / 6, 84 + 6 * i) for i in range(k)]
def rattle(b0, b1, v=.05): s = (b1 - b0) * 3 * BEAT; t = T(s); w = F(R.standard_normal(len(t)), 1800, 7000) * (np.abs(F(R.standard_normal(len(t)), 12, 60)) * 9) + F(R.standard_normal(len(t)), 90, 420) * .9; put(w * np.minimum(1, np.minimum(t * 12, (s - t) * 20)), b0 * 3, v)
def cheer(b, l, v=.2): t = T(l); o = sum(voice(f * (1 + .05 * np.sin(2 * np.pi * (3 + i * .4) * t + i)) * (1 + .12 * np.sin(np.pi * t / l)), AH if i % 2 else EH, t) * (.6 + .4 * np.sin(2 * np.pi * (.9 + .23 * i) * t + i * 2)) for i, f in enumerate((210, 236, 288, 322, 371, 418, 452, 520))); put((o * .12 + F(R.standard_normal(len(t)), 900, 5200) * .5) * np.sin(np.pi * np.clip(t / l, 0, 1)) ** .5, b * 3, v)
def squeak(b, f=2600, v=.2, l=.12): t = T(l); put(np.sin(2 * np.pi * np.cumsum(f * (1 + .45 * np.sin(np.pi * t / l))) / SR) * np.sin(np.pi * t / l) ** .6, b * 3, v)
CUTS = (3, 5, 7, 10, 12, 14, 17)
# 0 to 14: through the company. The trombones have the tune, every office has a guest
TB = ((0, 0, 1), (2, 0, .85), (3, 12, .8)); hit(49, 0, 116)
band(0, [Bm, Bm, D, D]); play(TB + ((1, 0, .9),), 0, MINOR, 112, 0, -1, 9); play(TB + ((11, 24, .8), (12, 12, 1.)), 3, [(p, s - 9, l) for p, s, l in MINOR], 112, 0, 0, 3)
band(4, [Bm, Bm, D, D], 2); play(TB + ((12, 12, 1.),), 4, MINOR, 112, 2, -1, 3); play(TB + ((13, 24, 1.), (13, 12, 1.)), 4, MINOR, 112, 2, 3, 9); play(TB + ((7, 12, 1.),), 4, MINOR, 112, 2, 9)
band(8, [Bm, Bm, D, D], 3); play(TB + ((7, 12, 1.), (7, 0, 1.)), 8, MINOR, 114, 3, -1, 6); play(TB + ((11, 24, 1.), (8, 12, 1.)), 8, MINOR, 112, 3, 6)
band(12, [Bm, Bm, D], 5); play(TB + ((5, 24, .9), (1, 12, .9)), 12, MINOR, 116, 5, -1, 9)
for c in CUTS: hit(49, c * 3, 100); whoosh(c * 3 - .9, c * 3, .2, 500, 6500); fill(c * 3 - 1)
rattle(0, 14.8); [ding(b * 3, .10, f) for b, f in ((3.05, 1318), (5.05, 1568), (7.05, 1760))]; squeak(.35, 2500); squeak(.45, 3000)
[squeak(5.6 + i * .12, 2300, .12) for i in range(2)]; [paper((10 + (4 + 3.4 * i) / 12.5 / 1.1) * 3 - .3, .28, .30) for i in range(7)]; [thud((7.45 + i * .62) * 3, .5) for i in range(4)]
# 14.9 to 16.7: in the air
[n(c, p, 45, 5.1, 104) for c, p in ((4, 71), (4, 74), (4, 78), (4, 83), (7, 66), (7, 71), (7, 74), (3, 78), (0, 59))]; [hit(59, 45 + i / 3, 46 + 3 * i) for i in range(15)]; t = T(2.0); put(np.sin(2 * np.pi * np.cumsum(620 + 900 * np.sin(np.pi * t / 2.0) ** .8) / SR) * np.sin(np.pi * t / 2.0) ** .3, 44.9, .10); w = F(R.standard_normal(len(t)), 300, 1800); put(w * np.sin(np.pi * t / 2.0), 44.7, .28); squeak(15.3, 2900, .22, .5)
thud(50.2, 1.4); hit(49, 50.2, 122); hit(36, 50.2, 124); squeak(16.8, 2400, .2); rattle(16.75, 18.7, .06)
# 17: a street at night, on tiptoe
play(((8, 0, 1.), (8, 12, 1.), (6, 0, .7)), 17, MINOR, 112, 5, 0, 3); [n(10, p, 51 + i, .3, 100) for i, p in enumerate((40, 35, 40))]; [hit(42, 51 + i / 3, 60) for i in range(9)]; band(18, [Fs], 0, .95); play(TB, 18, [(66, 0, .5), (61, .5, .17), (66, .667, .333), (70, 1, .5), (73, 1.5, .5)], 112)
t = T(.8); put(np.sin(2 * np.pi * np.cumsum(2100 - 700 * t + 160 * np.sign(np.sin(2 * np.pi * 47 * t))) / SR) * F(R.standard_normal(len(t)), 40, 900) * 3 * np.exp(-t * 1.5) * np.minimum(1, t * 30), 54.4, .32); thud(56.2, .7); [knock(56.3 + i * .22, .2 - .03 * i, 900) for i in range(5)]
# 19: nothing. A bassoon remembers how it went, slowly. Four seasons
[n(6, p, b, l, 84) for p, b, l in ((47, 58.6, .85), (42, 59.45, .3), (47, 59.75, .55), (50, 60.3, 1.1), (47, 61.4, .9), (45, 62.3, .8), (42, 63.1, 2.2))]; [squeak(19.05 + i * .13, 3300 + 300 * (i % 3), .07, .09) for i in range(4)]; [paper(57.2 + i * .33, .07, .22) for i in range(26)]
t = T(3.2); put(F(R.standard_normal(len(t)), 350, 1100) * (1 + .5 * np.sin(2 * np.pi * .6 * t)) * np.sin(np.pi * t / 3.2) ** 1.5, 58.6, .22); [ding(61.5 + i * .5, .05, 2093 + 200 * (i * 3 % 4)) for i in range(5)]; [squeak(21.35 + i * .1, 3700 + 400 * (i % 2), .08, .07) for i in range(3)]; fill(65); hit(49, 66, 124)
# 22: the short way, in major
AL = TB + ((1, 0, .9), (7, 12, 1.), (5, 24, .8)); band(22, [B, B, E, B], 0, 1.05); play(AL, 22, MAJOR, 116); band(26, [B, B, Fs], 0, 1.05); play(AL, 26, LAST, 116)
rattle(22, 28.5); [(ding(b * 3, .30, f), ding(b * 3 + .12, .22, f * 1.26), cheer(b, .9, .20), knock(b * 3, .5, 300)) for b, f in ((23.18, 988), (24.69, 1109), (26.2, 1318))]; cheer(22.2, 6.6, .10); cheer(27.8, 2.6, .34); hit(49, 83.6, 120); [knock(83.6 + i * .1, .22, 500 + 140 * i) for i in range(6)]
band(29, [B, B], 0, 1.); play(AL, 29, [(71, 0, .5), (66, .5, .17), (71, .667, .333), (75, 1, 1), (78, 2, 1), (83, 3, 1.4), (78, 4.5, .5), (80, 5, .5), (82, 5.5, .5)], 114); ding(28.75 * 3, .2, 1568); [ding(29.1 * 3 + i * .33, .16, f) for i, f in enumerate((988, 1245, 1480, 1976))]
# 31: the name
hit(49, 93, 124); band(31, [B, Fs], 0, 1.); play(AL, 31, [(83, 0, .5), (78, .5, .17), (83, .667, .333), (87, 1, 1), (83, 2, 1), (82, 3, .5), (78, 3.5, .17), (82, 3.667, .333), (85, 4, 1), (82, 5, 1)], 116, -12)
[n(c, p, 99, 1.4, 122) for c, p in ((0, 47), (0, 59), (2, 63), (3, 71), (3, 78), (4, 71), (4, 83), (7, 66), (7, 71), (7, 75), (1, 47), (1, 54), (10, 35), (5, 95))]; hit(49, 99, 124); hit(36, 99, 124); hit(38, 99, 110); squeak(33.45, 2600, .22); squeak(33.56, 3200, .22); rattle(31, 32.2, .05)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 57, 112, 54), (1, 30, 92, 76), (2, 60, 96, 40), (3, 56, 96, 70), (4, 48, 92, 60), (5, 72, 88, 82), (6, 70, 112, 60), (7, 52, 104, 64), (8, 45, 108, 44), (9, 0, 120, 64), (10, 34, 124, 62), (11, 13, 104, 84), (12, 65, 100, 50), (13, 6, 104, 74)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/bre-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; x = x[:N]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else .93)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
