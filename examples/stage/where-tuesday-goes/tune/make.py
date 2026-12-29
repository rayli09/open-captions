"""The Minute Waltz (Chopin, Op. 64 No. 1, 1847), at the speed it was named for: a piano, marbles, and a guest for every part of the day.
The notes in waltz.json come from the Mutopia Project's edition (public domain). Marbles, rolling and wind are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import json, os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 18 / 30, 48000, 63; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
W = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'waltz.json')))          # (hand, note, start, length) in quarters
def waltz(b0, b1, src, right, left, v=100, up=0):                # bars b0 to b1 of the film play the waltz from its bar src
    for h, p, s, l in W:
        b = b0 + s / 3 - src
        if not (b0 - 1e-6 <= b < b1 - 1e-6): continue
        first = s % 3 < .02
        if h == 0: [n(c, p + u + up, b, max(.12, l / 3 * .95), v * g + 8 * first) for c, u, g in right]
        else: [n(c, p + u, b, l / 3 * .8, (v - 10) * g + 10 * first) for c, u, g in left]
def click(b, v=.2, f=3600, pan=0.): t = T(.09); put((np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.593 * t)) * np.exp(-t * 95) + F(R.standard_normal(len(t)), 2500, 9000) * np.exp(-t * 420) * .8, b, v, pan)
def clicks(b0, l, k, v=.07, p0=0., p1=0.): [click(b0 + l * u, v * (.5 + .7 * R.random()), 2800 + 2600 * R.random(), p0 + (p1 - p0) * u) for u in np.sort(R.random(k))]
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def roll(b0, b1, v=.12, p0=0., p1=.8): s = (b1 - b0) * BEAT; t = T(s); w = F(R.standard_normal(len(t)), 300, 1500) * (.65 + .35 * np.sin(2 * np.pi * np.cumsum(9 + 8 * t / s) / SR)) * np.sin(np.pi * t / s) ** .6; h = len(t) // 8; [put(w[i * h:(i + 1) * h], b0 + (b1 - b0) * i / 8, v, p0 + (p1 - p0) * i / 7) for i in range(8)]
# 0: one marble, and a piano that turns around one note
waltz(0, 5, 0, ((0, 0, .9),), ((0, 0, .8),), 96)
for b, v in ((.7, .5), (1.7, .4), (2.4, .28), (2.85, .2), (3.1, .14)): click(b, v, 2300); knock(b, v * .7, 520)
# 5: four hundred and seventy-nine more
clicks(5.9, 2.4, 230, .10, -.5, .5); whoosh(5, 6.2, .3)
P, X, B2 = (0, 0, 1.0), (1, 0, .92), ((2, 0, 1.05), (0, 0, .7))
def drums(b0, b1, v=1.): 
    for b in range(b0, b1): n(10, BASS[b], b, .3, 116 * v); hit(36, b, 92 * v); [hit(42 if v < .9 else 69, b + k / 3, 72 * v) for k in (1, 2)]; hit(37, b + 1 / 3, 60 * v); hit(37, b + 2 / 3, 60 * v)
BASS = {}
for h, p, s, l in W:
    if h == 1 and s % 3 < .02:
        for src, off in ((0, 0), (128, -77)):
            if s / 3 >= src and s / 3 + off < 63: q = int(round(s / 3 + off)); BASS[q] = min(BASS.get(q, 99), (p - 1) % 12 + 37 if (p - 1) % 12 < 8 else (p - 1) % 12 + 25)
for b in range(63): BASS.setdefault(b, BASS.get(b - 1, 37))
waltz(5, 11, 5, (P, X), B2, 104); drums(5, 11, .85); whoosh(10, 11, .3); clicks(10.4, 1.0, 120, .07, -.7, .7)
# 11 to 44: where the day goes; every part has its own player beside the piano
COLOUR = [(11, 16, ((8, -12, .92),)), (16, 20, ((8, -12, .8), (4, 12, .9))), (20, 24, ((7, 12, .85),)), (24, 28, ((3, 12, .9),)), (28, 32, ((4, 0, 1.0),)), (32, 35, ((1, 12, .9),)), (35, 38, ((5, 12, .95),)), (38, 41, ()), (41, 44, ((5, 0, .9), (4, 0, .9)))]
for a, b, c in COLOUR: waltz(a, b, a, (P, X) + c, B2, 108); drums(a, b, 1. if (a, b) != (38, 41) else .7); hit(49, a, 70); clicks(a - .25, .8, 46, .09, -.4, .5); whoosh(a - .5, a + .1, .2, 500, 5000)
[click(24.8 + i * .09, .10, 3000 + 60 * i, .4) for i in range(30)]; [knock(35 + i / 4, .2, 900) for i in (1, 2, 5, 6, 9, 10)]; [click(32 + i / 3, .16, 1900 + 300 * (i % 3), .4) for i in range(9)]
# 44: work
waltz(44, 44.2, 44, (P,), B2, 100); [(n(7, p, 44.4 + i * .16, .5, 84), click(44.8 + i * .16, .2, 2600 + 90 * i)) for i, p in enumerate((68, 70, 72, 73, 75, 77, 78, 80, 82, 84, 85))]; [hit(76, 46 + i / 3, 40) for i in range(9)]; [n(3, p, 47, 1.8, 74) for p in (61, 65, 68)]
ding(49.05, .26, 1760); ding(49.2, .2, 1318); roll(49.6, 51, .3); click(50.1, .3, 2100, .6)
# 51: the others
waltz(51, 62.9, 128, (P, X, (6, 0, .7), (5, 12, .8)), B2, 112); drums(51, 62, 1.05); clicks(51.2, 1.4, 200, .10, .7, -.7); whoosh(51, 53.2, .45); clicks(53, 2.6, 260, .09, -.7, .7); hit(49, 53, 110)
roll(58.3, 60.3, .3, .9, .5); click(60.35, .35, 2400, .5); ding(62, .10, 1108)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 0, 118, 54), (1, 13, 104, 80), (2, 45, 112, 44), (3, 8, 112, 70), (4, 71, 92, 84), (5, 73, 84, 40), (6, 48, 84, 64), (7, 9, 90, 74), (8, 58, 96, 56), (9, 0, 104, 64), (10, 32, 122, 62)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/lei-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; x = x[:N]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.1)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
