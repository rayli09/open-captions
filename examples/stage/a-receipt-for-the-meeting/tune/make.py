"""My Grandfather's Clock (Henry Clay Work, 1876) at 168 beats a minute: a song about a clock, for a meeting that costs money by the minute. It stops short, never to go again, when the
total is out; it stops again when the next meeting is cancelled. Honky-tonk piano, clarinet, tuba, brass, wood blocks that go tick, tock. The printer hums the tune too: every line it
prints is a motor on the note that the tune has just then. All noises are made from numbers here. Instruments: FluidR3 GM (MIT), fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 168, 48000, 89; N = int(END * BEAT * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []; TUNE = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BEAT * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the song in G: (note, beat, length)
G, A, B, C, D, E, FS = 67, 69, 71, 72, 74, 64, 66; Dl = 62
Q = lambda *a: [(p, t, l) for p, t, l in a]
A1 = Q((G, 0, 1), (FS, 1, .5), (G, 1.5, .5), (A, 2, 1), (G, 3, .5), (A, 3.5, .5), (B, 4, 1), (C, 5, .5), (B, 5.5, .5), (E, 6, 1), (A, 7, .5), (A, 7.5, .5), (G, 8, 1), (G, 9, .5), (G, 9.5, .5), (FS, 10, 1), (E, 11, .5), (FS, 11.5, .5), (G, 12, 2.6))
CH = Q((G, -1, .5), (B, -.5, .5), (D, 0, 1), (B, 1, .5), (A, 1.5, .5), (G, 2, 1), (FS, 3, .5), (G, 3.5, .5), (A, 4, .5), (G, 4.5, .5), (FS, 5, .5), (E, 5.5, .5), (Dl, 6, 1), (G, 7, .5), (B, 7.5, .5), (D, 8, 1), (B, 9, .5), (A, 9.5, .5), (G, 10, 1), (FS, 11, .5), (G, 11.5, .5), (A, 12, 3))
RE = Q((Dl, -1, .5), (Dl, -.5, .5), (G, 0, 1), (Dl, 1, .5), (Dl, 1.5, .5), (E, 2, 1), (Dl, 3, .5), (Dl, 3.5, .5), (59, 4, 1), (Dl, 5, 1), (59, 6, 1), (Dl, 7, .6))
EN = Q((B, 0, 1), (C, 1, .5), (B, 1.5, .5), (E, 2, 1), (A, 3, .5), (A, 3.5, .5), (G, 4, 2), (FS, 6, 2), (G, 8, 3))
g, d, c, am = (43, 59, 62, 67), (38, 60, 62, 66), (36, 60, 64, 67), (45, 60, 64, 69)
HA = [g, g, d, d, g, g, c, am, d, d, d, d, g, g, g, g]; HC = [g, g, g, d, d, d, g, g, g, g, g, g, d, d, d, d]; HR = [g, g, c, g, g, g, g, g]; HE = [g, g, c, am, g, g, d, d, g]
def play(ch, b, notes, v, up=0, short=.86, hum=True):
    for p, t, l in notes: n(ch, p + up, b + t, l * short, v * (1.08 if t % 2 == 0 else .95)); hum and TUNE.append((b + t, p))
def oom(b, H, v=1, chop=1):
    for t, q in enumerate(H):
        n(2, q[0] if t % 2 == 0 else q[0] + (7 if q[0] < 43 else -5), b + t, .55, 92 * v); [n(1, p, b + t + .5, .26, 70 * v * chop) for p in q[1:]]
        if t % 2 == 0: n(1, q[0] + 12, b + t, .3, 66 * v * chop)
def tick(b, l, v=1): [hit(76 if t % 2 == 0 else 77, b + t, 104 * v) for t in range(l)]
def drums(b, l, v=1):
    for t in range(int(l)): hit(36, b + t, 106 * v); hit(42, b + t + .5, 74 * v); [hit(70, b + t + k, 48 * v) for k in (.25, .75)]; (hit(38, b + t, 90 * v), hit(39, b + t, 52 * v)) if t % 2 else None
def roll(b, l, v=1): [hit(38, b + i / 4, v * (30 + 80 * i / (l * 4))) for i in range(int(l * 4))]
# 0 clarinet, 1 honky-tonk chords, 2 tuba, 3 honky-tonk tune, 4 plucked strings, 5 brass, 6 piccolo, 7 glockenspiel, 8 strings, 10 banjo, 11 timpani, 13 orchestra hit
play(3, 0, A1, 108); play(3, 0, A1, 84, 12); play(4, 0, A1, 96); oom(0, HA, .92); tick(0, 16, .8); drums(4, 12, .82); hit(49, 0, 70); roll(14, 2, .8)
play(0, 16, A1, 112); play(3, 16, A1, 84, 12); play(10, 16, A1, 88, 0); oom(16, HA); drums(16, 14); tick(16, 16, .7); hit(49, 16, 96); [n(6, p, 28 + i / 2, .3, 92) for i, p in enumerate((79, 83, 86, 91, 86, 83, 79))]
# nobody knows whose dog it is
tick(32, 4, 1.15); [n(4, p, 33 + i, .4, 96) for i, p in enumerate((62, 59, 55))]; roll(34.5, 1.5, .8)
play(5, 36, CH, 104, 0); play(0, 36, CH, 104, 12); play(8, 36, CH, 92, 12, 1); play(3, 36, CH, 84, 12); oom(36, HC, 1.05); drums(36, 12, 1.05); tick(36, 12, .8); hit(49, 36, 112); [n(10, (67, 71, 74, 79)[i % 4], 36 + i / 2, .3, 64) for i in range(24)]
[n(8, p, 48, 3.6, 92) for p in (54, 60, 66, 69, 72)]; roll(48, 3.8, 1); [n(11, 38, 48 + i / 4, .2, 40 + 5 * i) for i in range(15)]; hit(49, 48, 104)
# it stopped, short
for b, P in ((52, (55, 62, 67, 71, 74)), (54, (57, 60, 66, 69, 74))): [n(q, p, b, .5, 116) for p in P for q in (5, 8, 3)]; n(13, P[0], b, .5, 92); n(2, P[0] - 12, b, .5, 116); n(11, 43, b, .8, 116); hit(36, b, 120); hit(49, b, 80); hit(38, b, 104)
tick(55, 3, .55)
# what it is called
[n(ch, p, 58, 1.6, 104) for ch in (5, 8) for p in (55, 62, 67, 71, 74)]; hit(49, 58, 108); play(3, 58, RE, 104, 12); play(7, 58, RE, 92, 12); play(4, 58, RE, 104); oom(58, HR, .86); drums(58, 8, .8); tick(62, 4, 1.1)
play(0, 66, RE, 112); play(3, 66, RE, 92, 12); play(4, 66, RE, 96); oom(66, HR, .95); drums(66, 8, .95); tick(70, 4, 1.1); [n(7, p, 68 + i / 4, .8, 100) for i, p in enumerate((79, 83, 86, 91))]; roll(72, 2, .9)
for b, P in ((74, (55, 62, 67, 71, 74)), (76, (57, 60, 66, 69, 74))): [n(q, p, b, .9, 116) for p in P for q in (5, 8, 3)]; n(2, P[0] - 12, b, .6, 116); n(11, 43, b, .8, 116); hit(36, b, 120); hit(49, b, 96); hit(38, b, 104)
play(5, 78, EN, 108); play(0, 78, EN, 108, 12); play(8, 78, EN, 92, 12, 1); play(6, 78, EN, 88, 12); play(3, 78, EN, 88, 12); oom(78, HE[:8], 1.05); drums(78, 8, 1.05); hit(49, 78, 112); roll(84, 2, .9)
[n(ch, p, 86, 2, 112) for ch in (5, 8, 3) for p in (55, 62, 67, 71, 74, 79)]; n(2, 31, 86, 1.4, 116); hit(36, 86, 120); hit(49, 86, 110); n(11, 43, 86, 1.5, 116); [n(7, p, 86 + i / 4, 1.4, 92) for i, p in enumerate((79, 83, 86, 91))]; [n(q, p, 87.5, .3, 118) for q in (5, 3) for p in (55, 62, 67, 71, 79)]; hit(36, 87.5, 118); hit(38, 87.5, 100)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 71, 112, 52), (1, 3, 84, 82), (2, 58, 112, 64), (3, 3, 104, 72), (4, 45, 112, 44), (5, 61, 100, 76), (6, 72, 84, 50), (7, 9, 86, 90), (8, 48, 80, 40), (10, 105, 92, 36), (11, 47, 112, 64), (13, 55, 80, 64)): t.append(mido.Message('program_change', channel=ch, program=prog)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): k = max(0, z(max(0, s)) - now); now += k; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=k))
    m.save('/tmp/de.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/de.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/de.mid'], check=True, capture_output=True); return wavfile.read('/tmp/de.wav')[1][:N + SR * 4] / 32768
# ---- the printer: on these beats a line comes out (the page's own list, `JERKS` in js/film.js)
LINES = [0.4,1,2,3,4,4.5,7,10,13,17,17.5,21,21.5,24,28,28.5,30.5,31,33,36,36.9,37.8,38.7,39.6,40.5,41.4,42.3,43.2,44.1,45,45.9,47,48,49,52,54,57,58,60,63.5,64,66,74,76,78]
TUNE.sort(); note = lambda b: next((p for t, p in reversed(TUNE) if t <= b + .01), 67)
def zip_(b, v=1.):
    s = .34 * BEAT * 1.15; t = T(s); f = 440 * 2 ** ((note(b) - 12 - 69) / 12); e = np.minimum(1, t * 220) * np.minimum(1, (s - t) * 60)
    w = np.tanh(2.2 * np.sin(2 * np.pi * f * t)) * .5 + np.tanh(3 * np.sin(2 * np.pi * 2.003 * f * t)) * .24; head = F(R.standard_normal(len(t)), 1500, 6500) * (np.sin(2 * np.pi * 62 * t) > .1) * .9
    put((F(w, 160, 4200) + head) * e, b, .34 * v, R.uniform(-.1, .1)); k = T(.03); put(F(R.standard_normal(len(k)), 700, 5000) * np.exp(-k * 190), b + .34, .5 * v)
for b in LINES: zip_(b, 1.15 if b in (48, 49, 54, 58, 74, 76) else .85)
def rustle(b0, b1, v): t = T((b1 - b0) * BEAT); put(F(R.standard_normal(len(t)), 900, 7000) * (.5 + .5 * np.sin(2 * np.pi * t / BEAT * 2) ** 2) * np.minimum(1, np.minimum(t * 6, (t[-1] - t) * 6)), b0, v)
def thump(b, v=1.): t = T(.4); put(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 22) + 46) / SR) * np.exp(-t * 13) + F(R.standard_normal(len(t)), 200, 3000) * np.exp(-t * 34) * .8, b, v)
rustle(36, 47, .16); [thump(43 + i, .3) for i in range(4)]; thump(.05, .5); thump(48, .5); thump(49, .8); thump(54, .8); thump(74, .5); thump(76, .8)
for b, l in ((68, .28), (68.45, .6)): t = T(l * BEAT); put(F(R.standard_normal(len(t)), 1800, 8000) * np.abs(np.sin(np.pi * t / t[-1])) ** .6 * (.7 + .3 * np.sin(2 * np.pi * 70 * t)), b, .62)      # the pen
def bird(b, f, k, v=.09, pan=.4):
    for i in range(k): t = T(.085); put(np.sin(2 * np.pi * np.cumsum(f * (1 + .22 * np.sin(np.pi * t / .085 + i))) / SR) * np.hanning(len(t)), b + i * .27, v, pan)
bird(77.3, 3300, 3); bird(80.4, 4100, 4, .07, -.5); bird(83.1, 3500, 3, .08, .2); bird(55.2, 3300, 3, .05); bird(86.4, 3700, 5, .07, .5)
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.5 + x * .42; y = np.tanh(y * 1.02) * .78; y = y[:N]; f = int(.5 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (y * 32767).astype(np.int16))
