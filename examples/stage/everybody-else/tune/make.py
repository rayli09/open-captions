"""Oranges and Lemons (traditional, printed about 1744), a jig for a shop full of vegetables: every customer gets three beats on an instrument of its own.
The chili, the crickets, the hops and the plops are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 14 / 30, 48000, 81; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
# ---- Oranges and Lemons, in thirds of a beat: (note, start, length). In C
P1 = [(67, 0, 2), (64, 2, 1), (67, 3, 2), (64, 5, 1), (60, 6, 3)]; P2 = [(62, -2, 1), (64, -1, 1), (65, 0, 2), (62, 2, 1), (67, 3, 2), (64, 5, 1), (60, 6, 3)]; P = P1 + [(a, b + 12, c) for a, b, c in P2]
def play(chs, at, L, v, up=0, short=.8, minor=0): [n(c, p + up - (minor and p % 12 in (4, 9, 11)), at + s / 3, l / 3 * short, v) for p, s, l in L for c in chs]
C, D, E_, FF, GG, AM = (36, 60, 64, 67), (38, 62, 65, 69), (40, 59, 64, 67), (41, 60, 65, 69), (43, 59, 62, 67), (33, 60, 64, 69)
MC, MG = (36, 60, 63, 67), (43, 59, 62, 65)
def oom(b, c, v=78, up=0, full=0):                              # one beat of a jig: bass, and two short chords
    n(10, c[0] + up, b, .30, v + 22); [n(ch, p + up, b + t, .16, v * k) for t, k in ((1 / 3, .8), (2 / 3, .95)) for p in c[1:] for ch in ((0, 13) if full else (0,))]
def kit(b, v=80, full=0): hit(36, b, v + 14); hit(42, b + 1 / 3, v * .55); hit(42, b + 2 / 3, v * .75); full and hit(38, b + 2 / 3, v * .7); full and hit(46, b + 1 / 3, v * .5)
def run(at, k, cs, v=74, up=0, full=0): [(oom(at + i, cs[i % len(cs)], v, up, full), kit(at + i, v + 6, full)) for i in range(k)]
def tutti(at, L, v=104, up=0): play((1, 2), at, L, v, up + 12); play((6, 8), at, L, v - 8, up + 24, .6); play((3,), at, [q for q in L], v - 16, up - 24, .7); play((14,), at, L, v - 6, up + 12, .95)
def shout(b, f0=330, v=.5, l=.42, small=0):                      # the chili in its megaphone: a throat, squeezed through a horn
    t = T(l); f = f0 * (1 + .28 * np.exp(-t * 16) - .22 * t / l) * (1 + .02 * np.sin(2 * np.pi * 34 * t)); k = R.integers(0, 3); a = voice(f, (AH, EH, OH)[k], t); a = F(np.tanh(a * 7), 520, 3300) * np.minimum(1, np.minimum(t * 90, (l - t) * 16)); put(a, b, v * (.35 if small else 1), -.15); small or put(a, b + .33, v * .10, .6)
def boing(b, v=.3, f=260, pan=0.): t = T(.34); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.3 * np.clip(t / .16, 0, 1) ** .7)) / SR) * np.exp(-t * 11), b, v, pan)
def plop(b, v=.4, f=300, pan=0.): t = T(.12); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 2.6 * (t / .12) ** 2)) / SR) * np.exp(-t * 26), b, v, pan)
def cricket(b, v=.10, pan=0.): t = T(.42); put(np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 26 * t) > .1) * np.sin(np.pi * t / .42), b, v, pan)
def snore(b, v=.3): t = T(.5); g = .5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t)); put(F(R.standard_normal(len(t)) * g, 160, 900) * np.sin(np.pi * t / .5) ** 1.5, b, v)
def crack(b, v=.5): t = T(.1); put(F(R.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 90), b, v); put(F(R.standard_normal(len(t)), 2500, 9000) * np.exp(-t * 120), b + .06, v * .6)
def slide(b, l, f0, f1, v): t = T(l * BEAT); put(np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / t[-1])) / SR) * np.minimum(1, np.minimum(t * 40, (t[-1] - t) * 20)), b, v)
def bang(b, c=C, v=122, l=.5): [n(ch, p + u, b, l, v) for ch, u in ((1, 0), (1, 12), (2, 12), (3, -12), (14, 12)) for p in c[1:]]; n(10, c[0], b, l, 126); n(15, 36, b, l, 120); hit(49, b, 118); hit(36, b, 126); hit(38, b, 104)
# 0: one customer, who writes every day
for i in range(7): shout(.15 + i * .55, (330, 400, 350, 300, 340, 430, 520)[i], .5, .24 if i < 5 else .34)
for i in range(5): n(3, (36, 43, 36, 43, 47)[i] , i, .5, 116); kit(i, 88, 1); [n(0, p, i + k / 3, .15, 84) for k in (1, 2) for p in (60, 64, 67)]
play((3, 12), 5, P1, 112, -12); play((2,), 5, P1, 88, 0, .4); run(5, 4, (C, C, C, GG), 86, 0, 1); [shout(5.5 + i * .5, 300 + 60 * (i % 3), .24, .16) for i in range(6)]
# 9: and 119 others. The camera flies back, and nobody says a word
whoosh(9, 11.2, .7, 200, 4200); [n(1, p, 9, 2.2, 74) for p in (48, 55, 60, 64, 67)]; [n(11, 60 + (0, 4, 7, 12, 16, 19, 24, 28)[k % 8] , 9 + k / 4, .4, 80) for k in range(8)]; bang(11.4, C, 100, .3)
[cricket(b, .13, q) for b, q in ((12.2, .5), (13.0, -.5), (14.0, .4), (15.0, -.3))]; [n(0, p, b, .2, 66) for b, p in ((12, 48), (12.67, 55), (13, 48), (13.67, 55), (14, 48), (14.67, 55))]; n(7, 43, 15, .3, 92); n(7, 36, 15.5, .3, 96)
# 16: nine of them, three beats each, each on an instrument of its own
def bed(k, cs, v=74, full=0, up=0): run(16 + 3 * k, 3, cs, v, up, full); thud(16.2 + 3 * k, .55)
bed(0, (MC, MC, MC)); play((4,), 16, P1, 112, 12, .95, 1); [plop(16.9 + i * .26, .13, 900 - 60 * i, (-1) ** i * .5) for i in range(8)]
bed(1, (GG, GG, C), 58); play((7,), 19, P2, 116, -12, .95); snore(19.9, .5); slide(20.9, .7, 500, 900, .05)
bed(2, (C, C, C), 76); play((8,), 22, P1[:4], 116, 12, .5); n(8, 72, 24, .3, 112); n(8, 73, 24, .5, 118); n(5, 61, 24, .8, 96)
bed(3, (GG, GG, C), 80, 1); [n(6, p + 12 + (3 if i % 2 else 0), 25 + s / 3, .22, 112) for i, (p, s, l) in enumerate(P2)]; [plop(25.1 + i * .5, .16, 420 + 90 * (i % 4), (i % 4 - 1.5) * .4) for i in range(6)]
bed(4, (GG, GG, GG), 72); play((5,), 28, P1, 104, 7, .6); [n(5, p, 30.4 + i / 4, .2, 76) for i, p in enumerate((66, 65))]
bed(5, (D, D, GG), 70); play((1, 14), 31, P2, 106, 7, 1.05); [n(11, 67 + (0, 4, 7, 12, 16, 19)[k % 6], 31 + k / 6, .5, 88) for k in range(16)]
bed(6, (C, C, C), 88, 1); play((12, 3), 34, P1, 122, -12, .8); bang(35, C, 104, .2); play((2,), 35.6, [(67, 0, 1), (70, 1, 1), (72, 2, 1)], 110, 0, .6)
bed(7, (GG, GG, C), 82); [n(8, 72 + k, 37 + k / 4, .16, 92 + 2 * k) for k in range(12)]; [n(1, 60 + k // 2, 37 + k / 4, .16, 70 + 4 * k) for k in range(12)]; [crack(37 + b, v) for b, v in ((.8, .4), (1.3, .5), (1.7, .55), (2.0, .7))]
bed(8, (MC, MC, MC), 58); boing(40.5, .22, 240, -.3); boing(41.05, .20, 300, .4); play((7,), 40, P1[:4], 104, 0, .9, 1); n(7, 60, 42, .9, 92); n(1, 63, 42, .9, 60)
# 43: they don't complain. They leave: a player goes home with every beat
play((5, 6), 43, P1, 92, 12, .6); run(43, 2, (C, C), 74); run(45, 3, (C, GG, GG), 70); play((5,), 45.9, P2, 88, 0, .6); [n(0, p, 48 + i * .67, .2, 74 - 8 * i) for i, p in enumerate((60, 55, 48, 43))]
for i in range(119): t = 2.2 + R.random() * 3.4; i % 3 or boing(43 + t, .07, 220 + 260 * R.random(), R.uniform(-.8, .8)); i % 4 or boing(43.7 + t, .05, 260 + 200 * R.random(), R.uniform(-1, 1))
# 51: an empty shop
for i in range(3): shout(51.15 + i * .55, (380, 330, 480)[i], .5, .24 if i < 2 else .5); shout(51.65 + i * .55, (380, 330, 480)[i], .10, .3)
# 54: then somebody asks everybody
[hit(38, 54 + k / 6, 44 + 3 * k) for k in range(20)]; [n(15, 43, 54 + k / 6, .2, 60 + 3 * k) for k in range(20)]; [n(c, p + k, 54 + k / 3, .3, 74 + 4 * k) for c, u in ((1, 0), (6, 24)) for k in range(10) for p in (55 + u,)]
for i in range(119): t = 1.4 + R.random() * 2.6; i % 2 or plop(54 + t, .10, 260 + 420 * R.random(), R.uniform(-.8, .8)); i % 3 or hit(76 + i % 2, 54 + t, 60)
tutti(57, P1, 104); run(57, 4, (C, C, C, GG), 88, 0, 1); [n(2, p, 60 + i / 3, .28, 108) for i, p in enumerate((67, 69, 71))]
# 61: and everybody says the same thing
up = [(a + 0, b, c) for a, b, c in P]; tutti(61, up, 112); run(61, 6, (C, C, C, GG, GG, C), 94, 0, 1); [plop(61.15 + k * .055 + R.random() * .4, .09, 500 + 600 * R.random(), R.uniform(-.8, .8)) for k in range(40)]; bang(61, C, 108, .4); bang(67, C, 122, .6)
# 68: except one
[n(0, p, b, .2, 70) for b, p in ((68, 48), (68.67, 55), (69, 48), (69.67, 55), (70, 48), (70.67, 55), (71, 43))]; [shout(68.8 + i * .32, (300, 290, 250)[i], .5, .2, 1) for i in range(3)]; n(7, 48, 70.6, .3, 90); n(7, 43, 71.2, .5, 94)
# 72: the whole shop
tutti(72, [(a, b, c) for a, b, c in P if b < 18], 116); run(72, 7, (C, C, C, GG, GG, C, C), 98, 0, 1); [n(c, p, 78 + s / 3, .3, 116) for c in (1, 2, 14) for s, p in ((0, 72), (2, 71), (3, 74), (5, 71))]; bang(80, C, 126, .7); bang(72, C, 110, .4)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 45, 112, 50), (1, 48, 98, 64), (2, 56, 98, 44), (3, 58, 118, 60), (4, 68, 108, 74), (5, 71, 112, 52), (6, 73, 100, 80), (7, 70, 116, 60), (8, 13, 112, 72), (10, 32, 120, 62), (11, 46, 112, 40), (12, 66, 108, 84), (13, 21, 100, 48), (14, 52, 104, 64), (15, 47, 118, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/au-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; x = x[:N]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.1)) * .92; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
