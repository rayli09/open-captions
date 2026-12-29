"""Verdi's "Libiamo ne' lieti calici" (La Traviata, 1853), a drinking song about love, at 100 bars a minute: plucked and shy under a grey mail, then a fiddle, an accordion and a small orchestra.
Typing, clicks, paper, stamps, the telephone, the car and the blow are made from numbers here. The notes were checked against the public domain score on mutopiaproject.org. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BAR, SR, END = .6, 48000, 58; N = int(END * BAR * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BAR * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BAR, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BAR, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BAR, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune, bar by bar: (note, start, length) in eighths, three to a bar
F4, G4, Gs, A4, Bb, B4, C5, Cs, D5, Eb, F5, G5 = 65, 67, 68, 69, 70, 71, 72, 73, 74, 75, 77, 79
run = lambda a, b, c, d: [(a, 0, .9), (a, 1, .5), (b, 1.5, .5), (c, 2, .5), (d, 2.5, .5)]
def a(end): return [[(D5, 0, 4)], [(F4, 1, .5), (D5, 2, .5)], [(D5, 0, .5), (F4, 1, .5), (D5, 2, .5)], [(D5, 0, .6), (Eb, .67, .3), (Cs, 1, .9), (D5, 2, .9)], [(F5, 0, 4)], [(Eb, 1, .9), (D5, 2, .9)], run(C5, B4, C5, D5), run(C5, B4, C5, D5)] + end
A1 = a([[(C5, 0, 2), (Bb, 2, .9)], [(F4, 0, .8), (F4, 2, .6)]]); A2 = a([[(Bb, 0, 1.8)], [(Bb, 2, .7)]])
B = [[(Eb, 0, 1.9), (Eb, 2, .8)], run(Eb, D5, Eb, F5), [(Eb, 0, 2), (D5, 2, .9)], [(D5, 0, 1.9), (F4, 2, .9)], [(C5, 0, 1.9), (C5, 2, .8)], run(C5, B4, C5, D5), [(C5, 0, 2.9)], [(Bb, 0, .9), (Bb, 2, .7)],
     [(Eb, 0, 1.9), (Eb, 2, .8)], run(Eb, D5, Eb, F5), [(Eb, 0, 2.9)], [(D5, 0, 1.9), (F5, 2, .9)], [(A4, 0, 1.9), (A4, 2, .8)], run(A4, Gs, A4, Bb), [(A4, 0, 4)], [(C5, 1, .9), (F4, 2, .9)]]
C = a([])[:4] + [[(G5, 0, 4)], [(F5, 1, .9), (Eb, 2, .9)], run(D5, Cs, D5, Eb), run(C5, B4, C5, D5), [(Bb, 0, 1)], []]
TUNE = A1 + A2 + B + C                                    # bar 1 of the tune is bar 9 of the film
Q = dict(I=(46, 62, 65, 70), V=(41, 63, 69, 72), IV=(39, 63, 67, 70), E=(43, 63, 67, 70), D=(45, 62, 65, 69), A=(45, 61, 64, 69), d=(50, 62, 65, 69), v=(48, 63, 65, 69), f=(41, 62, 65, 70))
HARM = ("I I I I I I V V I I  I I I I I I V V I I  IV IV I I V V I I  E E D D A A d v  I I I I f f f V I I").split()
def tune(ch, i0, i1, v, up=0, short=1., at=8):
    for i in range(i0, i1):
        for p, s, l in TUNE[i - 1]: n(ch, p + up, at + i + s / 3, l / 3 * short, v * (1.1 if s == 0 else .93))
def comp(i0, i1, ch, v, bass=2, at=8):
    for i in range(i0, i1):
        q = Q[HARM[i - 1]]; n(bass, q[0] if i % 2 else (q[0] - 5 if q[0] - 5 >= 38 else q[0] + 7) if HARM[i - 1] == 'I' else q[0], at + i, .4, 112 * v); [n(ch, p, at + i + t / 3, .2, 82 * v) for t in (1, 2) for p in q[1:]]
def pad(i0, i1, v, up=0, at=8): [n(13, p + up, at + i, .98, v) for i in range(i0, i1) for p in Q[HARM[i - 1]][1:]]
def drums(b0, b1, v=1.):
    for b in range(b0, b1): hit(36, b, 84 * v); [hit(38 if t == 2 else 42, b + t / 3, 46 * v) for t in (1, 2)]; hit(54, b + 2 / 3, 44 * v)
# 0 plucked strings, 1 accordion, 2 double bass plucked, 3 violins, 4 glockenspiel, 5 solo violin, 6 mandolin-like, 7 harp, 8 horns, 11 timpani, 13 strings, 14 cellos
for b in range(0, 9): q = Q['I' if b < 6 else 'V']; n(2, q[0], b, .3, 84 if b < 4 else 100); [n(0, p, b + t / 3, .2, (46 if b < 4 else 62)) for t in (1, 2) for p in q[1:]]
[n(0, p, b, .25, 82) for p, b in ((F4, 3.67), (D5, 4), (F4, 5.33), (D5, 5.67), (D5, 6), (F4, 6.33), (D5, 6.67), (C5, 7), (B4, 7.33), (C5, 7.67))]; [n(13, p, 7.9, 1.05, 40) for p in (63, 65, 69)]; [n(3, 65 + i, 8.45 + i / 22, .06, 50 + 5 * i) for i in range(12)]; n(5, F4, 8.67, .3, 100)
hit(49, 9, 112); n(11, 46, 9, .5, 120)
tune(5, 1, 11, 116); tune(3, 1, 11, 84); tune(6, 1, 11, 78); tune(14, 1, 11, 82, -12); comp(1, 11, 1, 1); pad(1, 11, 46); drums(9, 19)
# people read it: the accordion alone, then the orchestra again when the page has turned
tune(1, 11, 15, 108); tune(0, 11, 15, 104); comp(11, 15, 0, .85); hit(49, 19, 70)
hit(49, 23, 108); tune(5, 15, 21, 118); tune(3, 15, 21, 96); tune(4, 15, 21, 64, 12, .6); comp(15, 21, 1, 1); pad(15, 21, 54); drums(23, 29); tune(14, 15, 21, 84, -12)
tune(3, 21, 25, 110); tune(5, 21, 25, 110, 12); tune(1, 21, 25, 84); comp(21, 25, 1, 1); pad(21, 25, 62); drums(29, 33); [n(8, p, 8 + i, .9, 80) for i in range(21, 25) for p in Q[HARM[i - 1]][1:3]]
tune(1, 25, 29, 106); tune(0, 25, 29, 104); comp(25, 29, 0, .85)
hit(49, 37, 110); tune(3, 29, 37, 114); tune(5, 29, 37, 112); tune(14, 29, 37, 96, -12); tune(1, 29, 37, 80); comp(29, 37, 1, 1.05); pad(29, 37, 66); drums(37, 45, 1.1); [n(8, p, 8 + i, .9, 88) for i in range(29, 37) for p in Q[HARM[i - 1]][1:3]]; [n(11, 45, 41 + t / 6, .15, 50 + 8 * t) for t in range(9)]
hit(49, 45, 112); tune(5, 37, 46, 122); tune(3, 37, 46, 112, 12); tune(3, 37, 46, 100); tune(1, 37, 46, 88); tune(4, 37, 46, 70, 12, .6); tune(14, 37, 46, 96, -12); comp(37, 45, 1, 1.1); pad(37, 45, 72); drums(45, 53, 1.15); [n(8, p, 8 + i, .9, 92) for i in range(37, 45) for p in Q[HARM[i - 1]][1:3]]; hit(49, 49, 104)
# the end: bar 53 is home. A last whirl, and two chords
for b in (53, 55):
    n(2, 46, b, .3, 118); hit(36, b, 90); [n(ch, p, b + .333, .55, 112) for ch in (3, 5) for p in (74, 82)]; [n(8, p, b + .333, .5, 92) for p in (62, 65)]; hit(49, b + .333, 72)
    [(n(3, p, b + 1 + s / 3, l / 3, 110), n(5, p, b + 1 + s / 3, l / 3, 112), n(1, p, b + 1 + s / 3, l / 3, 84)) for p, s, l in run(D5, Cs, D5, Eb)]; q = Q['f' if b == 53 else 'V']; n(2, 41, b + 1, .3, 112); [n(1, p, b + 1 + t / 3, .2, 86) for t in (1, 2) for p in q[1:]]; drums(b + 1, b + 2)
[(n(3, p + 12, 56.67 + i * .083, .07, 104), n(4, p + 12, 56.67 + i * .083, .1, 72)) for i, p in enumerate((65, 67, 69, 70))]
for b, l in ((57, .25), (57.333, .6)): hit(49, b, 118); n(11, 46, b, .3, 124); [n(ch, p, b, l, 116) for ch in (3, 5, 13, 1, 8) for p in (62, 65, 70, 74)]; n(2, 46, b, l, 120); n(14, 46, b, l, 118)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 45, 118, 50), (1, 21, 84, 84), (2, 32, 118, 64), (3, 48, 100, 44), (4, 9, 72, 92), (5, 40, 110, 66), (6, 25, 88, 40), (7, 46, 110, 40), (8, 60, 84, 80), (9, 0, 100, 64), (11, 47, 112, 64), (13, 49, 84, 64), (14, 42, 92, 78)):
        if ch != 9: t.append(mido.Message('program_change', channel=ch, program=prog))
        t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=46))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    m.save('/tmp/cb.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/cb.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/cb.mid'], check=True, capture_output=True); return wavfile.read('/tmp/cb.wav')[1].astype(float) / 32768
# ---- what you see also makes a noise
def whoosh(b0, b1, v=.5, lo=250, hi=5200):
    s = (b1 - b0) * BAR + .3; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .3), 0, 1); o = np.zeros(len(t))
    for i in range(8): c = lo * (hi / lo) ** (i / 7); o += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 7) * 4) ** 2)
    put(o * k ** 2 * np.where(t > s - .3, np.exp(-(t - s + .3) * 16), 1), b0, v)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5, b, v, pan)
def thud(b, v=1.): t = T(.5); put(np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 22) + 48) / SR) * np.exp(-t * 11) + F(R.standard_normal(len(t)), 200, 3500) * np.exp(-t * 38) * .8, b, v)
def paper(b, l=.55, v=.5): t = T(l); e = np.sin(np.pi * np.clip(t / l, 0, 1)) ** .7; g = .4 + .6 * np.abs(F(R.standard_normal(len(t)), 8, 40)) / .06; put(F(R.standard_normal(len(t)), 1200, 9000) * e * np.clip(g, 0, 2.2), b, v)
def ring(b, l=.8, v=.2): t = T(l); put((np.sin(2 * np.pi * 1180 * t) + np.sin(2 * np.pi * 1490 * t) + .5 * np.sin(2 * np.pi * 2960 * t)) * (.55 + .45 * np.sign(np.sin(2 * np.pi * 22 * t))) * np.minimum(1, (l - t) * 9), b, v)
def keys(b0, b1, m): [knock(b0 + (b1 - b0) * (i + R.uniform(-.2, .2)) / m, R.uniform(.10, .2), R.uniform(1500, 2300), -.2) for i in range(1, m)]
def smack(b, v=.5): t = T(.14); put(np.sin(2 * np.pi * np.cumsum(900 + 1500 * (t / .14) ** 2) / SR) * np.sin(np.pi * t / .14) ** 2 + F(R.standard_normal(len(t)), 2000, 6000) * np.exp(-((t - .11) * 120) ** 2) * 1.5, b, v)
whoosh(0, .5, .2); knock(1.8, .5, 900); whoosh(3.6, 4.1, .25); knock(6.6, .45, 700); knock(8.15, .9, 1500); knock(8.25, .5, 900); whoosh(8.4, 9, .5); thud(9, .8)
for b in (12, 14.5, 17, 19, 24.35, 26.2, 28.2, 30.2, 32.4, 37.45, 39.3, 40.9, 42.7, 45.4, 47.8): whoosh(b - .45, b, .30)
for b in (19.6, 32.9, 48.35): thud(b, 1.25); knock(b, .6, 240)
for b0 in (21.25, 34.35): keys(b0, b0 + 1.1, 17)
for b in (20.9, 33.95): whoosh(b - .1, b + .25, .22)
for b in (22.95, 36.05): paper(b, .62, .45); whoosh(b, b + .8, .28)
ring(23.6, .45, .13); ring(24.4, .3, .08); knock(25.0, .5, 520)
t = T(1.1); put(F(np.sign(np.sin(2 * np.pi * np.cumsum(62 + 40 * t) / SR)) + .5 * R.standard_normal(len(t)), 60, 900) * np.minimum(1, t * 8) * np.exp(-t * 1.6), 26.3, .22, -.2)
smack(30.6, .6); thud(39.35, 1.7); knock(39.35, 1., 180); put(F(R.standard_normal(int(.25 * SR)), 400, 6000) * np.exp(-T(.25) * 26), 39.35, 1.); whoosh(39, 39.35, .5)
whoosh(49.6, 50.3, .5); thud(50.5, .8); knock(51.35, .5, 620)
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.7 + x * .42; y = np.tanh(y * 1.25) * .7; y = y[:N]; f = int(.35 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (np.clip(y, -1, 1) * 32767).astype('<i2'))
