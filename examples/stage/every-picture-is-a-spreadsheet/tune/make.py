"""The prelude from Bach's first cello suite (about 1720) over a dance beat: one bar for every picture.
Beat, clicks, keys and wind are made from numbers here. Notes: Mutopia Project (public domain). Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 14 / 30, 48000, 84; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def click(b, v=.3, f=2400, pan=0.): t = T(.05); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + F(R.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 240) * .8, b, v, pan)
def key(b, v=.2, pan=0.): click(b, v, 1500 + 900 * R.random(), pan); thud(b, v * .16, pan)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v); KICKS.append(b)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def hat(b, v=.12, l=.05, pan=.2): t = T(l * 3); put(F(R.standard_normal(len(t)), 7000, 16000) * np.exp(-t / l * 1.4), b, v, pan)
def cells(b, l=.45, v=.07, up=1): [click(b + l * (k / 26) ** .8 / BEAT, v * (1 - k / 40), 900 + 90 * (k if up else 26 - k) + 200 * R.random(), (R.random() - .5) * 1.6) for k in range(26)]
KICKS = []
# ---- Bach, sixteen notes to a bar
BACH = {0: [43, 50, 59, 57, 59, 50, 59, 50, 43, 50, 59, 57, 59, 50, 59, 50],
  1: [43, 52, 60, 59, 60, 52, 60, 52, 43, 52, 60, 59, 60, 52, 60, 52],
  2: [43, 54, 60, 59, 60, 54, 60, 54, 43, 54, 60, 59, 60, 54, 60, 54],
  3: [43, 55, 59, 57, 59, 55, 59, 55, 43, 55, 59, 57, 59, 55, 59, 54],
  4: [43, 52, 59, 57, 59, 55, 54, 55, 52, 55, 54, 55, 47, 50, 49, 47],
  6: [54, 57, 62, 61, 62, 57, 55, 57, 54, 57, 55, 57, 50, 54, 52, 50],
  7: [40, 47, 55, 54, 55, 47, 55, 47, 40, 47, 55, 54, 55, 47, 55, 47],
  11: [48, 52, 57, 59, 60, 57, 52, 50, 48, 52, 57, 59, 60, 57, 54, 52],
  12: [51, 54, 51, 54, 57, 54, 57, 54, 51, 54, 51, 54, 57, 54, 57, 54],
  14: [42, 48, 50, 48, 50, 48, 50, 48, 42, 48, 50, 48, 50, 48, 50, 48],
  18: [43, 50, 59, 57, 59, 55, 54, 52, 50, 48, 47, 45, 43, 42, 40, 38],
  30: [45, 55, 54, 52, 54, 57, 50, 57, 52, 57, 54, 57, 55, 57, 52, 57],
  36: [54, 57, 50, 52, 53, 50, 54, 50, 55, 50, 56, 50, 57, 50, 58, 50],
  37: [59, 50, 60, 50, 61, 50, 62, 50, 63, 50, 64, 50, 65, 50, 66, 50],
  38: [67, 59, 50, 59, 67, 59, 67, 59, 67, 59, 50, 59, 67, 59, 67, 59],
  40: [66, 60, 50, 60, 66, 60, 66, 60, 66, 60, 50, 60, 66, 60, 66, 60]}
def cello(at, k, v=100, chs=((0, 0, 1), (1, 0, .9), (2, 12, .8)), a=0, z=16, short=1.): [n(c, p + up, (at * 4) + i / 4, .25 * short, v * w * (1.12 if i % 8 == 0 else 1.04 if i % 4 == 0 else .92)) for i, p in enumerate(BACH[k]) if a <= i < z for c, up, w in chs]
def pad(at, ps, l=1., v=70, chs=(4,)): [n(c, p, at * 4, l * 4 - .1, v) for p in ps for c in chs]
def bass(at, root, v=112, l=1.): [n(10, root + (12 if s % 2 and s > 2 else 0), at * 4 + s / 2 + .0, .38, v * (.72 if s % 2 == 0 else 1)) for s in range(int(8 * l))]
def beat(at, l=1., v=1., hats=1): [kick(at * 4 + i, .95 * v) for i in range(int(4 * l))]; [clap(at * 4 + i, .42 * v) for i in range(int(4 * l)) if i % 2]; hats and [hat(at * 4 + i / 4, (.05, .035, .13, .04)[i % 4] * v * 1.2, .09 if i % 4 == 2 else .03, .3 * (-1) ** i) for i in range(int(16 * l))]
FULL = ((0, 0, 1), (1, 0, .9), (2, 12, .85), (3, 12, .9))
# 0 to 5: this is a whale
for at, k, root, ch in ((0, 0, 31, (55, 59, 62)), (1, 1, 31, (55, 60, 64)), (2, 2, 31, (54, 60, 62)), (3, 3, 31, (55, 59, 62)), (4, 4, 28, (55, 59, 64))): cello(at, k, 104, FULL if at else ((0, 0, 1), (1, 0, .9), (2, 12, .8))); bass(at, root); beat(at, 1, 1); pad(at, ch, 1, 58 + 6 * at)
for b in (1, 2, 3, 3.5, 4, 4.5, 5): cells(b * 4, .45 if b < 3 or b == 5 else .28, .16); whoosh(b * 4 - .6, b * 4, .16, 500, 7000)
[hit(49, b * 4, 92) for b in (0, 3)]; [n(5, p, b * 4, .4, 92) for b, p in ((3, 79), (3.5, 83), (4, 79), (4.5, 76))]
cello(5, 6, 104, ((0, 0, 1), (1, 0, .9)), 0, 5); kick(20, .95); n(10, 26, 20, .8, 110); pad(5, (54, 57, 62), .3, 70)
# 5.25: one cell. Then nearer, until nobody can see an owl
click(21, .8, 2100); key(21.02, .5); w0 = 22.4; whoosh(w0, 26, .5, 160, 3600); [click(22.6 + 3.2 * (k / 40) ** .55, .10 + .10 * k / 40, 700 + 40 * k, (-1) ** k * .5) for k in range(40)]
t = T(3.6); put(np.sin(2 * np.pi * 36.7 * t) * np.sin(np.pi * t / 3.6) ** .4 + .4 * np.sin(2 * np.pi * 73.4 * t) * np.sin(np.pi * t / 3.6), 21.2, .34); [n(8, p, 24.9 + i * .5, l, 78) for i, (p, l) in enumerate(((43, .5), (50, .5), (59, 1.4)))]
[key(25 + i * .19, .22, (R.random() - .5)) for i in range(17)]; whoosh(26.6, 28.2, .55, 200, 8000); [hit(38, 27 + i / 8, 30 + 8 * i) for i in range(9)]
# 7: every one of them
for at, k, root, ch in ((7, 0, 31, (55, 59, 62, 67)), (8, 2, 31, (54, 60, 62, 69))): cello(at, k, 112, ((0, 0, 1), (0, 12, .8), (1, 0, .9), (2, 24, .8), (3, 12, 1))); bass(at, root, 118); beat(at, 1, 1.06); pad(at, ch, 1, 86, (4, 6)); pad(at, ch, 1, 74, (7,))
hit(49, 28, 116); hit(57, 28, 100); [n(5, p, 28 + i, .9, 90) for i, p in enumerate((79, 83, 86, 91, 90, 86, 84, 81))]
# 9: a blank one
cello(9, 18, 96, ((0, 0, 1), (1, 0, .9))); kick(36, .8); whoosh(36, 38.6, .3, 300, 5000); [hit(38, 38 + i / 6, 44 + 6 * i) for i in range(12)]; whoosh(38.4, 40, .4, 400, 9000)
# 10 to 15: yours
for at, k, root, ch in ((10, 7, 28, (55, 59, 64)), (11, 11, 33, (57, 60, 64)), (12, 14, 26, (54, 60, 62)), (13, 3, 31, (55, 59, 62)), (14, 12, 27, (57, 60, 66))): cello(at, k, 110, FULL + (((0, 12, .7),) if at in (11, 13) else ())); bass(at, root, 116); beat(at, 1, 1.05); pad(at, ch, 1, 78); cells(at * 4, .45, .18); whoosh(at * 4 - .6, at * 4, .18, 500, 7000); n(5, ch[2] + 24, at * 4, .6, 92); n(5, ch[0] + 24, at * 4 + 1.5, .5, 84)
hit(49, 40, 112); rum = T(1.7); put(F(R.standard_normal(len(rum)), 50, 260) * np.sin(np.pi * rum / 1.7) ** .5, 44, .7)
drip = lambda b, v=.2: (lambda t: put(np.sin(2 * np.pi * np.cumsum(620 * (1 + 5 * t)) / SR) * np.exp(-t * 34), b, v, .5))(T(.13)); [drip(56 + i * .37, .24) for i in range(24)]
# 15 to 18: it finds the hole, and closes it
cello(15, 30, 92, ((0, 0, 1), (1, 0, .8))); [kick(60 + i, .7) for i in (0, 2)]; pad(15, (57, 61, 64), 1, 56); [hat(60 + i / 2, .07) for i in range(8)]; click(61.6, .8, 2100); key(61.62, .5); [key(63.1 + i * .115, .16, (R.random() - .5)) for i in range(26)]
cello(16, 36, 100, ((0, 0, 1), (1, 0, .9), (3, 12, .7))); beat(16, 1, .85, 1); bass(16, 26, 100); pad(16, (54, 57, 62), 1, 66); thud(67, 1.3); knock(67, .8, 300); click(67.02, .6, 1500)
cello(17, 37, 112, FULL + ((0, 12, .7),)); beat(17, 1, 1); bass(17, 26, 112); pad(17, (54, 57, 60, 62), 1, 80, (4, 6)); t = T(1.7); put(np.sin(2 * np.pi * np.cumsum(260 + 520 * (t / 1.7) ** 1.5 + 30 * np.sin(2 * np.pi * 13 * t)) / SR) * np.sin(np.pi * t / 1.7) * .5 + F(R.standard_normal(len(t)), 500, 3000) * np.sin(np.pi * t / 1.7) * .6, 67.3, .16, .3); [hit(38, 71 + i / 8, 60 + 7 * i) for i in range(8)]; whoosh(70.4, 72, .4, 400, 9000)
# 18: the name
for at, k, root, ch in ((18, 38, 31, (55, 59, 62, 67)), (19, 40, 26, (54, 57, 60, 66))): cello(at, k, 114, ((0, 0, 1), (1, 0, .9), (2, 12, .9), (3, 0, 1), (0, -12, .6))); bass(at, root, 118); beat(at, 1, 1.05); pad(at, ch, 1, 88, (4, 6)); pad(at, ch, 1, 78, (7,))
hit(49, 72, 118); hit(57, 72, 100); cells(72, .8, .2); [n(5, p, 72 + i, .9, 92) for i, p in enumerate((91, 86, 83, 86, 90, 86, 84, 81))]; [key(75 + i * .10, .13, (R.random() - .5)) for i in range(20)]
[n(c, p, 80, 2.6, v) for c, p, v in ((0, 43, 120), (0, 50, 110), (0, 59, 110), (0, 67, 112), (8, 43, 120), (4, 55, 90), (4, 59, 90), (4, 62, 90), (4, 67, 92), (2, 79, 100), (5, 91, 96), (10, 31, 120))]; kick(80, 1.); hit(49, 80, 118); click(82, .7, 2100); key(82.02, .4)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 42, 127, 58), (1, 45, 112, 74), (2, 12, 100, 44), (3, 81, 62, 84), (4, 48, 110, 64), (5, 9, 127, 76), (6, 48, 104, 50), (7, 52, 92, 64), (8, 42, 127, 64), (10, 38, 118, 64), (9, 0, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/vis-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); q = np.arange(len(x)) / SR / BEAT; duck = np.ones(len(x))
for b in KICKS: d = q - b; w = (d >= 0) & (d < .8); duck[w] = np.minimum(duck[w], .5 + .5 * np.clip(d[w] / .55, 0, 1))
x *= .8; x[:L] += y[:L] * duck[:L, None] * 1.5; x = x[:N]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else .66)) * .84; f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
