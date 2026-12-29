"""The Irish Washerwoman (traditional jig, 18th century) at 152 beats a minute, three notes a beat, in G: a tune that turns like a crank. Every step of the machine brings one more instrument.
It stops dead when the session has expired. Clicks of the gears, knocks, crunches, the bell and the whooshes are made from numbers here. Instruments: FluidR3 GM (MIT), fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 152, 48000, 98; N = int(END * BEAT * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BEAT * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune: a bar is two beats, six notes
P = dict(D=62, E=64, F=66, G=67, A=69, B=71, c=72, d=74, e=76, f=78, g=79, a=81, b=83)
A8 = 'BGGDGG BGBdcB cAAEAA cAcedc BGGDGG BGBdcB cBcAdc BGGG'.split()
B8 = 'gdggdg gdgbag fdffdf fdfagf eggdgg cggBgg cBcAdc BGGG'.split()
G, Am, D, C = (43, 59, 62, 67), (45, 60, 64, 69), (38, 60, 62, 66), (48, 60, 64, 67)
CA, CB = [G, G, Am, Am, G, G, D, G], [G, G, D, D, C, G, D, G]
def tune(ch, b, bars, v, up=0, short=.85):
    for i, bar in enumerate(bars):
        for j, c in enumerate(bar): l = 1 if len(bar) == 4 and j == 3 else 1 / 3; n(ch, P[c] + up, b + i * 2 + j / 3, l * short, v * (1.12 if j % 3 == 0 else .92))
def oom(b, chords, v=1, bass=2, chop=1):
    for i, q in enumerate(chords):
        for t in (0, 1): n(bass, q[0] if t == 0 else (q[1] - 12 if q[0] < 45 else q[0] - 5), b + i * 2 + t, .55, 104 * v); [n(1, p, b + i * 2 + t + k, .22, 74 * v * chop) for p in q[1:] for k in (1 / 3, 2 / 3)]
def drums(b, l, v=1):
    for t in range(int(l)): hit(36, b + t, 106 * v); hit(42, b + t + 1 / 3, 60 * v); hit(42, b + t + 2 / 3, 78 * v); (hit(38, b + t, 88 * v), hit(39, b + t, 60 * v)) if t % 2 else None
def roll(b, l, v=1): [hit(38, b + i / 6, v * (30 + 80 * i / (l * 6))) for i in range(int(l * 6))]
# 0 street organ, 1 accordion chords, 2 tuba, 3 music box, 4 xylophone, 5 fiddle, 6 piccolo, 7 banjo, 8 brass, 10 bassoon, 11 timpani, 12 glockenspiel, 13 strings
[n(3, P[c] + 12, t, .9, 96) for t, c in zip((0, .5, 1, 2, 2.5, 3), 'BGGDGG')]; [n(3, P[c] + 12, 4 + i / 3, .4, 90) for i, c in enumerate('BGBdcB')]
tune(3, 6, ['cBcAdc', 'BGGddc'], 104, 12); tune(4, 6, ['cBcAdc', 'BGGddc'], 84, 12); oom(6, [D, G], .7, chop=.6); roll(8.5, 1.5, .8); hit(49, 6, 70)
tune(4, 10, A8, 112, 12, .6); tune(0, 10, A8, 90); oom(10, CA, .9); drums(10, 32, .85); hit(49, 10, 90)
tune(6, 14, A8[2:], 74, 12); tune(5, 22, A8[6:], 98)
tune(5, 26, B8, 106); tune(0, 26, B8, 96); tune(4, 26, B8, 84, 0, .6); oom(26, CB, 1); hit(49, 26, 96); tune(7, 30, B8[2:], 100, 0); tune(6, 34, B8[4:], 84, 12); tune(12, 34, B8[4:], 60, 12)
for i in range(8): hit(49 if i % 2 == 0 else 57, 34 + i, 62)
# nobody knows what this one does
tune(10, 42, ['BGGDGG', 'BGBdcB', 'cBcAdc'], 118, -12, .6); [n(2, p, 42 + t, .5, 96) for t, p in enumerate((43, 38, 43, 38, 38, 38))]; [hit(76 if i % 2 == 0 else 77, 42 + i / 2, 88) for i in range(12)]; roll(46.5, 1.5, .9)
# all of it
for ch, v, up in ((5, 110, 0), (0, 108, 0), (6, 92, 12), (8, 84, 0), (4, 92, 12), (12, 66, 12)): tune(ch, 48, B8[:5], v, up)
oom(48, CB[:5], 1.1); drums(48, 10, 1.1); hit(49, 48, 110); hit(57, 49.5, 104); hit(57, 51, 116); [n(13, p, 48, 9.8, 66) for p in (55, 62, 67, 71)]
for i in range(12): n(5, 74 + i // 2, 58 + i / 3, .28, 84 + i * 3); n(0, 62 + i // 2, 58 + i / 3, .28, 80 + i * 3); n(13, 74 + i // 2, 58 + i / 3, .3, 70 + i * 3)
[n(11, 38, 58 + i / 6, .15, 40 + 3 * i) for i in range(24)]; roll(58, 4, 1)
[hit(p, 62, 118) for p in (36, 41)]; [n(ch, p, 62, .25, 118) for ch in (0, 8) for p in (43, 50, 56, 61)]
[n(10, p, b, .4, 100) for p, b in ((55, 67), (50, 67.5), (47, 68), (43, 69))]
# it goes the way it came: forty small pops, down the scale
SC = [67, 69, 71, 72, 74, 76, 78]
for i in range(40): b = 70.4 + 3.3 * i / 40; p = SC[(39 - i) % 7] + 12 * ((39 - i) // 14); n(4, p, b, .2, 104); n(3, p, b, .3, 84)
[n(11, 43, 73.8 + i / 6, .15, 40 + 4 * i) for i in range(12)]; roll(74, 2, .8)
# one turn
[n(3, P[c] + 12, 76.95 + i * .29, .4, 104) for i, c in enumerate('DGABde')]
[n(ch, p, 78.9, 2.8, v) for ch, v in ((0, 104), (8, 92), (5, 92), (13, 80)) for p in (59, 62, 67, 71)]; [n(12, p, 78.9 + i / 8, 2, 92) for i, p in enumerate((79, 83, 86, 91))]; n(2, 43, 78.9, 1, 118); n(2, 43, 80, .5, 100); n(2, 38, 81, .5, 100); hit(49, 78.9, 118); hit(36, 78.9, 118); tune(5, 81, ['dcA'], 100)
tune(7, 82, ['BGGDGG', 'BGBdcB', 'cBcAdc'], 116); tune(10, 82, ['BGGDGG', 'BGBdcB', 'cBcAdc'], 96, -12, .6); oom(82, [G, G, D], .95); drums(82, 6, .8)
for ch, v, up in ((5, 112, 0), (0, 110, 0), (6, 96, 12), (8, 88, 0), (4, 96, 12), (7, 90, 0), (12, 70, 12)): tune(ch, 88, ['eggdgg', 'cggBgg', 'cBcAdc'], v, up); [n(ch, p + up, 94 + t, l, v) for t, l in ((0, .4), (.67, .3), (1, 2.6)) for p in (67, 71)]
oom(88, [C, G, D], 1.1); drums(88, 6, 1.1); hit(49, 88, 112); [(hit(36, 94 + t, 116), hit(49, 94 + t, 100), n(2, 43, 94 + t, .5, 116)) for t in (0, 1)]; [n(12, p, 95 + i / 6, 2, 88) for i, p in enumerate((79, 83, 86, 91))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 20, 100, 60), (1, 21, 78, 84), (2, 58, 112, 64), (3, 10, 127, 64), (4, 13, 112, 44), (5, 40, 108, 76), (6, 72, 80, 50), (7, 105, 108, 40), (8, 61, 96, 70), (10, 70, 118, 60), (11, 47, 112, 64), (12, 9, 80, 90), (13, 48, 84, 40)): t.append(mido.Message('program_change', channel=ch, program=prog)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    m.save('/tmp/rl.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/rl.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/rl.mid'], check=True, capture_output=True); return wavfile.read('/tmp/rl.wav')[1][:N + SR * 4] / 32768
# ---- what you see also makes a noise
def whoosh(b0, b1, v=.5, lo=250, hi=5200):       # loudest at b1
    s = (b1 - b0) * BEAT + .35; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .35), 0, 1); out = np.zeros(len(t))
    for i in range(10): c = lo * (hi / lo) ** (i / 9); out += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 9) * 5) ** 2)
    e = k ** 2 * np.where(t > s - .35, np.exp(-(t - s + .35) * 14), 1); put(out * e, b0, v)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put((np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5), b, v, pan)      # wood on wood
def bell(f, b, v=.25, s=1.6, d=3.4): t = T(s); put(sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d * k ** .5) for k, a in ((1, 1), (2, .4), (3.01, .25), (5.4, .1))), b, v)
def thud(b, v=1.): t = T(.5); put(np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 22) + 48) / SR) * np.exp(-t * 11) + F(R.standard_normal(len(t)), 200, 3500) * np.exp(-t * 38) * .8, b, v)
def slide(b, l, f0, f1, v): t = T(l * BEAT); put(np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / t[-1])) / SR) * np.minimum(1, np.minimum(t * 40, (t[-1] - t) * 20)), b, v)
for i in range(6 * 3, 62 * 3): knock(i / 3, .07 if i % 3 else .11, 900 + 260 * (i % 2), .3 if i % 2 else -.3)       # teeth: twelve in four beats
for b in (6, 14, 18, 22, 26, 30): whoosh(b - .3, b + .5, .3); thud(b + .7, .55)
for i in range(8): knock(34 + i, .5, 300 + 45 * i)
for i in range(4): [knock(10.2 + i, .4, 1500), knock(18 + i + .1, .95, 560), knock(18 + i + .16, .4, 760)]            # typing, the woodpecker
for i in range(2): put(F(R.standard_normal(int(.18 * SR)), 1200, 7000) * (R.random(int(.18 * SR)) > .9) * np.exp(-T(.18) * 12), 23.4 + 2 * i, 1.6)      # the bear
bell(1900, 36.2, .3); bell(1900, 36.45, .2)
thud(62, 1.4); knock(62.05, 1, 180); knock(62.35, .8, 230); knock(62.66, 1, 200); thud(62.66, .8); knock(63.29, .7, 220); knock(63.9, .4, 240); slide(64.6, .95, 420, 2300, .16); knock(66.3, .25, 1200); knock(66.5, .25, 1200)
for i in range(40): knock(70.4 + 3.3 * i / 40, .38, 1100 - 18 * i, R.uniform(-.7, .7))
whoosh(73.6, 75.4, .4, 400, 4000); [thud(b, .8) for b in (48, 49.5, 51)]
for i in range(12): knock(76.95 + i * .155, .4, 700 + 40 * i)
bell(1568, 78.85, .3); bell(2349, 78.95, .22); thud(78.8, .8); whoosh(81.4, 82.1, .35); [put(F(R.standard_normal(int(.14 * SR)), 300, 1800) * np.hanning(int(.14 * SR)), 82 + i * 1 + .5, .5) for i in range(15)]; whoosh(87.2, 88, .4)
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.5 + x * .42; y = np.tanh(y * 1.25) * .7; y = y[:N]; f = int(.7 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (y * 32767).astype(np.int16))
