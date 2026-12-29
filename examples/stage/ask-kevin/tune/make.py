"""What Shall We Do with the Drunken Sailor (traditional) at 168 beats a minute: a tune that goes round and round, like the invoice. In D minor all the way, in D major once Kevin has
said yes. Accordion, tuba, plucked strings, brass; alone at the camp fire. The whooshes, waves, clicks and the stamp are made from numbers here. Instruments: FluidR3 GM (MIT), fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 168, 48000, 123; N = int(END * BEAT * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BEAT * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune: line by line, eight beats each: (note, beat, length)
def line(k, chorus=False, major=False):
    f = (lambda p: p + 1 if major and p % 12 in (5, 0) else p); a, tail = {1: (69, (69, 62, 65, 69)), 2: (67, (67, 60, 64, 67)), 3: (69, (69, 71, 72, 74))}.get(k, (0, ()))
    if k == 4: return [(f(p), t, l) for p, t, l in ((72, 0, 1), (69, 1, 1), (67, 2, 1), (64, 3, 1), (62, 4, 2), (62, 6, 2))]
    head = ((0, 2), (2, 1.5), (3.5, .5)) if chorus else ((0, 1), (1, .5), (1.5, .5), (2, 1), (3, .5), (3.5, .5))
    return [(f(a), t, l) for t, l in head] + [(f(p), 4 + i, 1) for i, p in enumerate(tail)]
DM, CM, DD, AM = (50, 57, 62, 65), (48, 55, 60, 64), (50, 57, 62, 66), (45, 57, 60, 64)
def play(ch, b, notes, v, up=0, short=.8): [n(ch, p + up, b + t, l * short, v * (1.08 if t % 2 == 0 else .95)) for p, t, l in notes]
def chords(k, major): return {1: [DD if major else DM] * 8, 2: [CM] * 8, 3: [DD if major else DM] * 6 + [CM] * 2, 4: [AM] * 4 + [DD if major else DM] * 4}[k]
def oom(b, k, v=1, major=False, chop=1, to=8):
    c = chords(k, major)
    for t in range(to): q = c[t]; n(2, (q[0] if t % 2 == 0 else q[1]) - 12, b + t, .55, 88 * v); n(4, (q[0] if t % 2 == 0 else q[1]) - 12, b + t, .5, 84 * v); [n(1, p, b + t + .5, .28, 66 * v * chop) for p in q[1:]]
def drums(b, l, v=1, clap=True):
    for t in range(int(l)): hit(36, b + t, 108 * v); hit(42, b + t + .5, 74 * v); hit(70, b + t + .25, 46 * v); hit(70, b + t + .75, 50 * v); (hit(38, b + t, 92 * v), hit(39, b + t, 66 * v)) if t % 2 and clap else None
def roll(b, l, v=1): [hit(38, b + i / 4, v * (30 + 80 * i / (l * 4))) for i in range(int(l * 4))]
# 0 accordion, 1 accordion chords, 2 tuba, 3 plucked strings, 4 plucked bass, 5 brass, 6 piccolo, 7 glockenspiel, 8 strings, 10 clarinet, 11 timpani, 12 harmonica, 13 orchestra hit
play(3, 0, line(1), 104); play(7, 0, line(1), 60, 12); oom(0, 1, .7, chop=.55); drums(0, 4, .55, False); drums(4, 4, .8, False); roll(6.5, 2, .8); hit(49, 8.5, 90)
play(0, 8, line(2), 104); play(3, 8, line(2), 92); oom(8, 2); drums(8.0, 8)
play(0, 16, line(3), 106); play(6, 16, line(3), 84, 12); oom(16, 3); drums(16, 8); play(0, 24, line(4), 108); play(5, 24, line(4), 84); oom(24, 4); drums(24, 8); [hit(p, b, 100) for b in (28, 30) for p in (41, 49)]; [n(11, 38, b, .8, 110) for b in (28, 30)]
play(5, 32, line(1, True), 92); play(0, 32, line(1, True), 90); play(8, 32, line(1, True), 70, 12, 1); oom(32, 1); drums(32, 8); hit(49, 32, 90)
play(10, 40, line(2, True), 104); play(3, 40, line(2, True), 88, 12); oom(40, 2, .92); drums(40, 8, .9); [n(10, p, 47 + i / 3, .3, 96) for i, p in enumerate((67, 68, 71))]
play(3, 48, line(3), 108, 12); play(6, 48, line(3), 88, 12); oom(48, 3); drums(48, 8); [n(3, (62, 65, 69, 74)[i % 4], 48 + i / 2, .3, 58) for i in range(16)]
play(0, 56, line(4), 104); play(8, 56, line(4), 80, 0, 1); oom(56, 4, .9, to=4); drums(56, 4, .9); [n(11, 38, b, .8, 112) for b in (60, 62)]; hit(41, 60, 90); hit(41, 62, 90)
# alone at the fire
play(12, 64, [(69, 0, 2), (69, 2, 1), (69, 3, .9), (69, 4, 1), (62, 5, 1), (65, 6, 1), (64, 7, 1)], 92, 0, .98); [n(8, p, 64, 7.6, 44) for p in (50, 57, 65)]; [n(3, p, 64 + t, .4, 46) for t, p in ((0, 50), (2, 57), (4, 50), (6, 45))]
# everybody says no
for b in (72, 73.5, 75, 76.5): [n(5, p, b, .5, 112) for p in (50, 57, 62, 65)]; [n(13, p, b, .5, 86) for p in (50, 62)]; hit(36, b, 118); hit(49, b, 74); hit(38, b, 104); [n(3, 62 + i % 2 * 3, b + .5 + i / 4, .2, 70) for i in range(3)]
drums(72, 12, .85); play(6, 76.5, [(74, 0, .5), (77, .5, .5), (81, 1, .5), (77, 1.5, .5), (74, 2, .5), (72, 2.5, .5), (69, 3, .4)], 96, 12); [hit(39, 77 + i / 2, 80) for i in range(6)]
for b, p in zip((80, 81, 82, 83), (69, 71, 72, 74)): [n(5, p + q, b, .7, 116) for q in (0, -12)]; n(0, p, b, .8, 110); n(2, p - 36, b, .6, 104); [n(13, p - 12, b, .5, 90)]; hit(49, b, 70)
# who is he
[n(3, (62, 57)[i % 2], 84 + i / 2, .3, 60 + i * 2.4) for i in range(16)]; [n(8, p, 84, 7.8, 60) for p in (62, 69, 74)]; [hit(42, 84 + i / 2, 50 + 2 * i) for i in range(16)]; roll(88, 3.8, .95); [n(11, 45, 88 + i / 4, .2, 30 + 5 * i) for i in range(15)]
[n(14, p, 92 + t, 1.2, 74) for t, p in ((0, 50), (.5, 57), (1, 62), (1.5, 66), (2, 69), (2.5, 66), (3, 62))]
# yes
for b, k in ((96, 1), (104, 2)): play(5, b, line(k, True, True), 108); play(0, b, line(k, True, True), 108); play(8, b, line(k, True, True), 92, 12, 1); play(6, b, line(k, True, True), 90, 12); oom(b, k, 1.05, True); drums(b, 8, 1.05); hit(49, b, 112)
last = line(4, False, True); play(5, 112, last[:4], 108); play(0, 112, last[:4], 108); play(8, 112, last[:4], 92, 12, 1); play(6, 112, last[:4], 88, 12); oom(112, 4, 1.05, True, to=4); drums(112, 4, 1.05); roll(114, 2, .9)
for b, l in ((116, .6), (117, .6), (118, 4)): [n(ch, p, b, l, 112) for ch in (0, 5, 8) for p in (62, 66, 69, 74)]; n(2, 38, b, l, 112); n(11, 38, b, l, 112); hit(36, b, 118); hit(49, b, 104)
[n(7, p, 118 + i / 4, 1.5, 84) for i, p in enumerate((86, 90, 93, 98))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 21, 104, 56), (1, 21, 78, 84), (2, 58, 112, 64), (3, 45, 118, 44), (4, 45, 112, 64), (5, 61, 100, 76), (6, 72, 84, 50), (7, 9, 82, 90), (8, 48, 86, 40), (10, 71, 108, 52), (11, 47, 112, 64), (12, 22, 116, 64), (13, 55, 78, 64), (14, 24, 112, 58)): t.append(mido.Message('program_change', channel=ch, program=prog)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    m.save('/tmp/el.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/el.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/el.mid'], check=True, capture_output=True); return wavfile.read('/tmp/el.wav')[1][:N + SR * 4] / 32768
# ---- what you see also makes a noise
def whoosh(b0, b1, v=.5, lo=250, hi=5200):       # loudest at b1
    s = (b1 - b0) * BEAT + .35; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .35), 0, 1); out = np.zeros(len(t))
    for i in range(10): c = lo * (hi / lo) ** (i / 9); out += F(w, c * .7, min(c * 1.4, 20000)) * np.exp(-((k - i / 9) * 5) ** 2)
    e = k ** 2 * np.where(t > s - .35, np.exp(-(t - s + .35) * 14), 1); return put(out * e, b0, v)
pop = lambda b, v=.4, f=520: put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * np.minimum(1, T(.12) * 22))) / SR) * np.exp(-T(.12) * 34), b, v)
click = lambda b, v=.3: put(F(R.standard_normal(int(.03 * SR)), 1400, 7000) * np.exp(-T(.03) * 170), b, v, R.uniform(-.2, .2))
def bell(f, b, v=.25, s=1.6, d=3.4): t = T(s); put(sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d * k ** .5) for k, a in ((1, 1), (2, .4), (3.01, .25), (5.4, .1))), b, v)
def thud(b, v=1.): t = T(.5); put(np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 22) + 48) / SR) * np.exp(-t * 11) + F(R.standard_normal(len(t)), 200, 3500) * np.exp(-t * 38) * .8, b, v)
def waves(b0, b1, v): t = T((b1 - b0) * BEAT); put(F(R.standard_normal(len(t)), 300, 2600) * (.45 + .55 * np.sin(2 * np.pi * t * .42) ** 2) * np.minimum(1, np.minimum(t * 3, (t[-1] - t) * 3)), b0, v)
for text, b0 in (('Where’s my invoice?', .4), ('Who’s Kevin?', 84.4)): [click(b0 + i * .085 * 1.0, .34) for i in range(len(text))]
whoosh(3.8, 8.4, .6); whoosh(21.4, 24, .42); whoosh(31.6, 34, .5); whoosh(39.4, 40.3, .35); whoosh(47.4, 48.2, .35); whoosh(55.4, 56.3, .35); whoosh(88, 91.6, .62); whoosh(104.5, 109.5, .5, 5200, 250)
for b in (9, 26, 35, 42.8, 49.8, 57.6, 92.5): pop(b)
for b in (72, 73.5, 75, 76.5): pop(b, .3, 420)
for b in (80, 81, 82, 83): pop(b, .3, 620)
waves(16, 22, .16); waves(64, 72, .05); waves(92, 106, .15); thud(28.4, .7); click(60, 1.2); click(62, 1.2)
t = T(8 * BEAT); put(F(R.standard_normal(len(t)), 500, 5000) * (R.random(len(t)) > .9985) * 5 + F(R.standard_normal(len(t)), 80, 500) * .05, 64, .5)     # the fire
for i in range(9): put(np.sin(2 * np.pi * 4300 * T(.16)) * (np.sin(2 * np.pi * 34 * T(.16)) > 0) * np.hanning(int(.16 * SR)), 64.4 + i * .85, .035, .6)              # crickets
thud(96, 1.5); put(F(R.standard_normal(int(.2 * SR)), 900, 6000) * np.exp(-T(.2) * 40), 96, .7); [bell(f, 113.7 + i * .22, .16) for i, f in enumerate((1318.5, 1975.5))]; [bell(784 * 2 ** (k / 12), 112 + i / 8, .09) for i, k in enumerate((0, 4, 7, 12))]
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.5 + x * .42; y = np.tanh(y * 1.25) * .86; y = y[:N]; f = int(.7 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (y * 32767).astype(np.int16))
