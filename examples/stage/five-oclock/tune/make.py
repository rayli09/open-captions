"""The theme of Paganini's Caprice No. 24 (published 1820) at 144 beats a minute: first plucked and on a harpsichord over a ticking watch, then a string orchestra. At one minute to five only the
ticking is left. The bell strikes, and the same tune goes home in major. Ticks, typing, the spring under the boss, the door and the bell are made from numbers here. Instruments: FluidR3 GM (MIT), fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 144, 48000, 88; N = int(END * BEAT * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BEAT * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune: a bar is two beats. (note, start and length in quarters of a beat)
A4, B4, C5, D5, E5, F5, G5, A5, Bb, Fs, Gs, E4, Ds5 = 69, 71, 72, 74, 76, 77, 79, 81, 82, 66, 68, 64, 75
fig = lambda a, b, c, d, e, f: [(a, 0, 1.6), (b, 3, .8), (c, 4, .9), (d, 5, .9), (e, 6, .9), (f, 7, .9)]
A = [fig(A4, A4, A4, C5, B4, A4), fig(E5, E4, E4, Gs, Fs, E4), fig(A4, A4, A4, C5, B4, A4), [(E5, 0, 3.6), (E4, 4, 1.6)]]
B = [fig(A5, A5, A5, Bb, A5, G5), fig(F5, D5, D5, F5, E5, D5), fig(G5, G5, G5, A5, G5, F5), fig(E5, C5, C5, E5, D5, C5), fig(F5, B4, B4, D5, C5, B4), fig(E5, A4, A4, C5, B4, A4), fig(F5, Ds5, E4, E5, D5, B4), [(A4, 0, 3.6), (A4, 4, 1.6)]]
MAJ = [[({72: 73, 77: 78, 79: 80}.get(p, p), s, l) for p, s, l in bar] for bar in A]
Am, E7, A7, Dm, G7, C, FM, AM = (45, 57, 60, 64), (40, 56, 59, 62), (45, 57, 61, 67), (38, 57, 62, 65), (43, 59, 62, 65), (48, 60, 64, 67), (41, 57, 60, 63), (45, 57, 61, 64)
CA, CB, CM = [Am, E7, Am, E7], [A7, Dm, G7, C, E7, Am, FM, Am], [AM, E7, AM, E7]
def tune(ch, b, bars, v, up=0, short=1.):
    for i, bar in enumerate(bars): [n(ch, p + up, b + i * 2 + s / 4, l / 4 * short, v * (1.12 if s in (0, 4) else .94)) for p, s, l in bar]
def comp(b, ch, bars, v=1, bass=2, eight=False):
    for i, q in enumerate(bars):
        for t in (0, 1): n(bass, q[0] if t == 0 else q[1] - 12, b + i * 2 + t, .5, 104 * v); [n(ch, p, b + i * 2 + t + k, .2, 78 * v) for p in q[1:] for k in ((.25, .5, .75) if eight else (.5,))]
def pad(b, bars, v, up=0): [n(13, p + up, b + i * 2, 1.95, v) for i, q in enumerate(bars) for p in q[1:]]
def roll(ch, p, b, l, a, z): [n(ch, p, b + i / 8, .12, a + (z - a) * i / (l * 8)) for i in range(int(l * 8))]
# 0 plucked strings, 1 harpsichord, 2 double bass plucked, 3 violins short, 4 glockenspiel, 5 solo violin, 6 piccolo, 7 harp, 8 horns, 10 bassoon, 11 timpani, 12 tubular bells, 13 strings, 14 cellos
tune(0, 0, A, 112); tune(1, 0, A, 78); comp(0, 0, CA, .62)
tune(5, 8, A, 108); tune(0, 8, A, 90); tune(4, 8, A, 60, 12, .6); comp(8, 1, CA, .85); pad(8, CA, 50); tune(14, 8, A, 78, -12)
n(11, 45, 13, .5, 120); hit(49, 13, 96); [n(8, p, 13, .9, 96) for p in (52, 56, 59)]; roll(11, 40, 14.5, 1.5, 40, 110)
hit(49, 16, 100); tune(3, 16, B, 110); tune(5, 16, B, 96); tune(1, 16, B, 74); comp(16, 3, CB, .9, eight=True); pad(16, CB, 66); tune(14, 16, B[:4], 88, -12)
tune(6, 24, B[4:], 74, 12, .7); tune(4, 24, B[4:], 74, 12, .6); [n(8, p, 24 + i * 2, 1.6, 84) for i, q in enumerate(CB[4:]) for p in q[1:3]]
for i in range(8): n(11, (45, 38, 43, 48, 40, 45, 41, 45)[i], 16 + i * 2, .5, 104); hit(42, 16 + i * 2 + .5, 50); hit(42, 16 + i * 2 + 1.5, 50)
for k, b in enumerate((26, 28)): hit(49, b, 84)
# one minute to five: a watch, a typist, a spring, a bassoon
tune(10, 36.5, [A[0], A[1]], 116, -12, .6); [n(2, p, 36.5 + t, .4, 90) for t, p in enumerate((45, 40, 45, 40))]; n(10, 57, 40.5, .3, 96); n(10, 56, 41, .8, 90)
[n(13, p, 43, 2.9, 34 + 14 * i) for i, p in enumerate((52, 64, 71))]; roll(13, 76, 43, 3, 30, 104); roll(11, 40, 43.5, 2.5, 30, 120)
# five
hit(49, 46, 110); [n(12, p, 46, 5, 120) for p in (57, 69)]; [n(8, p, 46, 1.4, 96) for p in (57, 61, 64)]; n(11, 45, 46, .6, 124)
tune(3, 46, MAJ, 108); tune(6, 46, MAJ, 84, 12, .7); tune(1, 46, MAJ, 72); comp(46, 0, CM, .95); pad(46, CM, 52); tune(4, 46, MAJ, 70, 12, .6)
tune(5, 54, MAJ, 110); tune(3, 54, MAJ, 100); tune(14, 54, MAJ, 92, -12); tune(4, 54, MAJ, 74, 12, .6); comp(54, 1, CM, 1); pad(54, CM, 66, 12); [n(7, 57 + p, 51.3 + i / 12, .6, 60 + 3 * i) for i, p in enumerate((0, 4, 7, 12, 16, 19, 24, 28, 31, 36, 40, 43))]
for b in range(46, 62): hit(42, b + .5, 60); hit(36, b, 70) if b % 2 == 0 else hit(38, b, 44)
hit(49, 54, 84); hit(49, 59, 90)
# the boss once more, in minor and out of breath
tune(10, 62.5, [A[0], A[1]], 120, -12, .6); [n(2, p, 62.5 + t, .4, 96) for t, p in enumerate((45, 40, 45, 40))]
# round goes the sky
SC = (57, 59, 60, 62, 64, 66, 68, 69, 71, 72, 74, 76, 78, 80, 81, 83, 84, 86, 88, 90)
[(n(3, SC[i], 67 + i / 4, .22, 70 + 2 * i), n(0, SC[i] - 12, 67 + i / 4, .22, 74 + 2 * i), n(4, SC[i] + 12, 67 + i / 4, .2, 60)) for i in range(20)]; pad(67, [E7, E7], 66); n(11, 40, 67, .5, 110); roll(11, 40, 69, 3, 40, 122); n(2, 40, 67, 2, 100); n(2, 40, 69, 2.8, 100)
# all of it
hit(49, 72, 112); tune(3, 72, B, 114); tune(5, 72, B, 104); tune(1, 72, B, 80); tune(6, 72, B, 80, 12, .7); tune(4, 72, B, 72, 12, .6); tune(14, 72, B, 92, -12); comp(72, 3, CB, 1, eight=True); pad(72, CB, 76); [n(8, p, 72 + i * 2, 1.7, 92) for i, q in enumerate(CB) for p in q[1:3]]
for i in range(7): n(11, (45, 38, 43, 48, 40, 45, 41)[i], 72 + i * 2, .5, 112); hit(36, 72 + i * 2, 84); hit(38, 73 + i * 2, 50)
hit(49, 78, 108); hit(49, 86, 116); [n(ch, p, 86, .8, 112) for ch in (3, 8, 13, 0) for p in (57, 60, 64, 69)]; n(11, 45, 86, .5, 124); [n(ch, p, 87, .9, 114) for ch in (3, 8, 13) for p in (45, 57, 69)]; n(11, 45, 87, .5, 124); n(12, 69, 87, 1, 110)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 45, 118, 50), (1, 6, 84, 84), (2, 32, 112, 64), (3, 48, 104, 44), (4, 9, 74, 92), (5, 40, 104, 70), (6, 72, 78, 50), (7, 46, 110, 40), (8, 60, 88, 80), (10, 70, 122, 60), (11, 47, 116, 64), (12, 14, 104, 64), (13, 48, 84, 74), (14, 42, 96, 84)): t.append(mido.Message('program_change', channel=ch, program=prog)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    m.save('/tmp/pt.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/pt.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/pt.mid'], check=True, capture_output=True); return wavfile.read('/tmp/pt.wav')[1][:N + SR * 4] / 32768
# ---- what you see also makes a noise
def whoosh(b0, b1, v=.5, lo=250, hi=5200):       # loudest at b1
    s = (b1 - b0) * BEAT + .35; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .35), 0, 1); out = np.zeros(len(t))
    for i in range(10): c = lo * (hi / lo) ** (i / 9); out += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 9) * 5) ** 2)
    e = k ** 2 * np.where(t > s - .35, np.exp(-(t - s + .35) * 14), 1); put(out * e, b0, v)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put((np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5), b, v, pan)      # wood on wood
def bell(f, b, v=.25, s=1.6, d=3.4): t = T(s); put(sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d * k ** .5) for k, a in ((1, 1), (2, .4), (3.01, .25), (5.4, .1))), b, v)
def thud(b, v=1.): t = T(.5); put(np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 22) + 48) / SR) * np.exp(-t * 11) + F(R.standard_normal(len(t)), 200, 3500) * np.exp(-t * 38) * .8, b, v)
def slide(b, l, f0, f1, v): t = T(l * BEAT); put(np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / t[-1])) / SR) * np.minimum(1, np.minimum(t * 40, (t[-1] - t) * 20)), b, v)
def tick(b, v=.5, hi=True): knock(b, v, 2600 if hi else 2050, .25 if hi else -.25); knock(b + .03, v * .5, 1250 if hi else 980, .1)      # a watch
[tick(i / 2, .20 if i % 2 else .30, i % 2 == 0) for i in range(64)]
[tick(32 + i, .85, i % 2 == 0) for i in range(14)]; [tick(43 + i / 2, .5, i % 2 == 0) for i in range(6)]
[knock(32.3 + i / 4 + R.uniform(-.03, .03), R.uniform(.12, .24), R.uniform(1500, 2300), -.35) for i in range(24) if i % 7 != 5]                                                             # typing
def spring(b, v=.3, l=.8): t = T(l); put(np.sin(2 * np.pi * np.cumsum(170 + 120 * np.sin(2 * np.pi * 13 * t) * np.exp(-t * 5) + 90 * t) / SR) * np.exp(-t * 4.5), b, v, -.3)
spring(37, .42); thud(37.1, .5); spring(62.4, .42); thud(62.5, .5)
whoosh(12.4, 13, .35); whoosh(17.2, 18.4, .4); [knock(18.5 + i * .3, .5, 700 + 60 * i) for i in range(6)]; [knock(20.2 + i * .16, .35, 1500) for i in range(5)]; [knock(b, .4, 1800) for b in (26, 28)]
bell(880, 46, .5, 3.5, 1.1); bell(440, 46, .35, 3.5, .9); knock(46.5, .5, 900); knock(46.55, .4, 500)                                             # five, and the lamp goes out
slide(9.9, .8, 300, 420, .05); whoosh(9.6, 10.8, .25); knock(48.5, .55, 520); knock(48.75, .4, 700); [knock(49 + i * .7, .42, 330 + 40 * (i % 2), .1 + i * .06) for i in range(7)]          # the hat, the bag, six steps
whoosh(51.1, 52.2, .4); thud(55.95, 1.3); knock(55.95, .9, 210); knock(56.05, .5, 900); whoosh(58.6, 59, .3); bell(2100, 59.4, .12, .8, 6)
[knock(67 + i / 4, .25 + .01 * i, 2000 + 30 * i, .4 if i % 2 else -.4) for i in range(20)]; whoosh(70.4, 72, .5); whoosh(74.3, 75, .5); thud(75, .7); bell(1568, 75.1, .2); [tick(78 + i, .3, i % 2 == 0) for i in range(8)]
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.7 + x * .42; y = np.tanh(y * 1.25) * .7; y = y[:N]; f = int(.35 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (y * 32767).astype(np.int16))
