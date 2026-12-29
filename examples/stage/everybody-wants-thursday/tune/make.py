"""Korobeiniki ("The Pedlars", Russian folk song, words from 1861: two people haggle over a price), at 172 beats a minute, for an auction. Every bidder has an instrument that also is
their voice; it stops dead for a small girl, who has one note. Gavel, paddles, paper and the murmuring crowd are made from numbers here. Instruments: FluidR3 GM (MIT), fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 172, 48000, 92; N = int(END * BEAT * SR); R = np.random.default_rng(5); x = np.zeros((N + SR * 4, 2)); ev = []; TUNE = []
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
def put(a, b, v=1., pan=0.):
    i = int(b * BEAT * SR); a = np.asarray(a); k = min(len(a), len(x) - i); x[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; x[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
TUNE = []
# ---- the song in A minor: (note, beat, length)
A = [(76, 0, 1), (71, 1, .5), (72, 1.5, .5), (74, 2, 1), (72, 3, .5), (71, 3.5, .5), (69, 4, 1), (69, 5, .5), (72, 5.5, .5), (76, 6, 1), (74, 7, .5), (72, 7.5, .5), (71, 8, 1.5), (72, 9.5, .5), (74, 10, 1), (76, 11, 1), (72, 12, 1), (69, 13, 1), (69, 14, 2)]
B = [(74, 0, 1.5), (77, 1.5, .5), (81, 2, 1), (79, 3, .5), (77, 3.5, .5), (76, 4, 1.5), (72, 5.5, .5), (76, 6, 1), (74, 7, .5), (72, 7.5, .5), (71, 8, 1), (71, 9, .5), (72, 9.5, .5), (74, 10, 1), (76, 11, 1), (72, 12, 1), (69, 13, 1), (69, 14, 2)]
E7, AM, DM, CC = (40, 56, 59, 62, 64), (45, 57, 60, 64), (38, 57, 62, 65), (36, 55, 60, 64); HA, HB = [E7, AM, E7, AM], [DM, CC, E7, AM]
MAJ = lambda s: [({72: 73, 77: 78, 79: 80, 60: 61, 65: 66, 55: 56}.get(p, p), t, l) for p, t, l in s]
def play(ch, b, notes, v, up=0, short=.82, a=0, z=99):
    for p, t, l in notes:
        if a <= t < z: n(ch, p + up, b + t - a, min(l, z - t) * short, v * (1.1 if t % 2 == 0 else .94))
def oom(b, H, v=1, beats=None, major=0):
    for t in range(beats or len(H) * 4):
        q = H[t // 4 % len(H)]; q = [p + (1 if major and p % 12 in (0, 5, 7) and p > 50 else 0) for p in q]; n(2, q[0] if t % 2 == 0 else q[0] + (7 if q[0] < 43 else -5), b + t, .5, 100 * v); [n(1, p, b + t + .5, .24, 74 * v) for p in q[1:]]
def drums(b, l, v=1):
    for t in range(int(l)): hit(36, b + t, 110 * v); hit(42, b + t + .5, 78 * v); [hit(70, b + t + k, 50 * v) for k in (.25, .75)]; (hit(38, b + t, 94 * v), hit(39, b + t, 56 * v)) if t % 2 else None
def roll(b, l, v=1): [hit(38, b + i / 4, v * (30 + 80 * i / (l * 4))) for i in range(int(l * 4))]
def chord(b, P, l, v, chs=(5, 8, 3)): [n(c, p, b, l, v) for p in P for c in chs]; n(2, P[0] - 12, b, min(l, 1.4), v); n(11, P[0] - 12 if P[0] > 50 else P[0], b, .8, v)
# 0 clarinet, 1 accordion chords, 2 tuba, 3 harpsichord, 4 plucked strings, 5 brass, 6 piccolo, 7 glockenspiel, 8 strings, 10 bassoon, 11 timpani, 12 muted trumpet, 13 oboe, 14 violin, 15 xylophone
oom(0, [AM, E7, AM], .8, 12); play(3, 0, A, 104, 0, a=0, z=12); play(4, 0, A, 100, 0, z=12); drums(2, 10, .8); hit(49, 0, 84); roll(10.5, 1.5, .9); [n(7, p, 2 + i / 4, 1, 84) for i, p in enumerate((81, 84, 88, 93))]
# every bid on its own instrument
oom(12, HA, 1); drums(12, 21, 1); hit(49, 12, 104); play(8, 12, A, 76, -12); play(3, 12, A, 84, 0)
for ch, a, z, up, v in ((14, 0, 2, 0, 118), (5, 2, 4, -12, 118), (10, 4, 7, -12, 124), (15, 7, 9, 0, 122), (12, 9, 10.5, 0, 112), (13, 10.5, 12.5, 0, 118), (5, 12.5, 14.5, 0, 118), (0, 14.5, 16, 0, 118)): play(ch, 12, A, v, up, a=a, z=z)
oom(28, HB, 1, 5); play(10, 28, B, 122, -12, a=0, z=2.5); play(6, 28, B, 112, 0, a=2.5, z=5); play(3, 28, B, 86, 0, z=5); play(8, 28, B, 80, -12, z=5)
# the slips fall on the afternoon, up and up
for i in range(16): n(3, 64 + [0, 4, 7, 10][i % 4] + 3 * (i // 4), 33 + i / 4, .22, 100); n(15, 76 + [0, 4, 7, 10][i % 4] + 3 * (i // 4), 33 + i / 4, .2, 84)
[n(8, p, 33, 3.8, 84) for p in (52, 56, 62, 64)]; [n(2, 40, 33 + i, .5, 104) for i in range(4)]; roll(33, 4, 1); hit(49, 33, 90)
# all hands
oom(37, HB, 1.1, 11); drums(37, 11, 1.1); hit(49, 37, 118); hit(57, 41, 90); [play(c, 37, B, v, u, z=11) for c, v, u in ((5, 116, 0), (14, 112, 0), (0, 104, 12), (6, 92, 12), (8, 98, 0), (3, 84, 0), (15, 92, 12))]; hit(49, 45, 96)
# going once, going twice
chord(48, (57, 60, 64, 69), .4, 118); hit(36, 48, 118); hit(38, 48, 96); [n(11, 45, 48.5 + i / 4, .2, 36 + 3 * i) for i in range(17)]; [n(8, p, 48.5, 2, 58) for p in (57, 64)]; [n(8, p, 50.5, 2.3, 70) for p in (56, 64, 71)]
chord(50.5, (52, 56, 62, 68), .3, 96, (8, 3)); [n(4, p, 52 + i * .25, .2, 80) for i, p in enumerate((64, 62, 59))]
# nobody breathes; one plucked note for every pair of eyes
for b, p in ((54.1, 52), (55.3, 53)): n(4, p, b, .4, 104); n(4, p + 12, b, .4, 84)
n(8, 76, 56.5, 2, 30); n(8, 83, 56.5, 2, 26)
[n(c, 81, 58.55, .6, v) for c, v in ((7, 112), (13, 84), (4, 96))]                       # No.
n(10, 45, 62.1, .3, 112); n(10, 50, 62.5, .5, 118)                                        # ...no?
[n(c, 81, 64.05, .8, v) for c, v in ((7, 124), (13, 104), (4, 112))]; n(8, 69, 64.05, 1.8, 40)   # No.
# sold! the same song in major
chord(66, (57, 61, 64, 69, 73), 1.3, 124); hit(49, 66, 127); hit(57, 66, 110); hit(36, 66, 127); hit(38, 66, 118); [n(7, p, 67 + i / 4, .8, 104) for i, p in enumerate((81, 85, 88, 93))]; [n(6, p, 68 + i / 4, .22, 104) for i, p in enumerate((81, 80, 81, 83, 85, 86, 87, 88))]; roll(68.5, 1.5, 1)
oom(70, HA, 1.05, 10, 1); drums(70, 18, 1.05); hit(49, 70, 118); [play(c, 70, MAJ(A), v, u, z=10) for c, v, u in ((14, 116, 0), (0, 108, 0), (3, 92, 0), (15, 84, 12), (8, 88, -12))]
hit(49, 80, 118); oom(80, [AM, CC], 1.1, 8, 1); [play(c, 80, MAJ(B), v, u, a=0, z=5) for c, v, u in ((5, 118, 0), (14, 108, 12), (8, 100, 0), (6, 92, 12))]; [n(7, p, 80 + i / 4, 1.2, 104) for i, p in enumerate((81, 85, 88, 93))]
for i in range(12): [n(c, 69 + [0, 3, 6, 9][i % 4] + 2 * (i // 4), 85 + i / 4, .22, 96 + i) for c in (3, 14, 15)]
roll(85, 3, 1.1)
chord(88, (57, 61, 64, 69, 73, 76), .5, 127); hit(49, 88, 127); hit(36, 88, 127); [n(c, 81, 88.02, 1.4, v) for c, v in ((7, 124), (13, 100))]; [n(c, p, 90, .35, 116) for c in (4, 3, 5) for p in (57, 64, 69)]; n(2, 33, 90, .5, 118); hit(36, 90, 118)
# ---- they talk: on their own instrument, two notes a beat, as the mouths move
R2 = np.random.default_rng(9)
def babble(ch, b0, b1, base, v): i = 0; b = b0; S = (0, 3, 5, 7, 10, 7, 3); [n(ch, base + S[R2.integers(0, 7)], b0 + k * .495, .3, v * (.8 + .3 * R2.random())) for k in range(int((b1 - b0) / .495))]
babble(12, 7.7, 10.6, 57, 104); babble(12, 21, 22.3, 60, 108); babble(12, 48.1, 49.7, 55, 108); babble(12, 50.6, 52.3, 58, 112)
for ch, b0, b1, base in ((14, 12.4, 13.8, 69), (5, 14.4, 15.8, 50), (10, 16.4, 18.8, 45), (15, 19.4, 20.8, 64), (13, 22.9, 24.3, 69), (5, 24.9, 26.3, 57), (0, 26.9, 28.3, 74), (10, 28.9, 30.3, 40), (6, 30.9, 32.8, 76)): babble(ch, b0, b1, base, 92)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, prog, vol, pan in ((0, 71, 108, 50), (1, 21, 78, 84), (2, 58, 112, 64), (3, 6, 104, 74), (4, 45, 116, 44), (5, 61, 98, 78), (6, 72, 82, 50), (7, 9, 90, 88), (8, 48, 82, 40), (10, 70, 112, 60), (11, 47, 112, 64), (12, 59, 96, 58), (13, 68, 92, 70), (14, 40, 100, 46), (15, 13, 92, 82)): t.append(mido.Message('program_change', channel=ch, program=prog)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): k = max(0, z(max(0, s)) - now); now += k; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=k))
    m.save('/tmp/fm.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', '/tmp/fm.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', '/tmp/fm.mid'], check=True, capture_output=True); return wavfile.read('/tmp/fm.wav')[1][:N + SR * 4] / 32768
# ---- noises
def gavel(b, v=1.): t = T(.45); put(sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((420, .9, 38), (980, .6, 60), (1730, .4, 85), (2900, .2, 120))) + np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 26) + 58) / SR) * np.exp(-t * 15) * .9 + F(R.standard_normal(len(t)), 700, 6000) * np.exp(-t * 90) * .7, b, v)
def whoosh(b, l, v=.3, pan=0): t = T(l * BEAT); e = np.sin(np.pi * t / t[-1]) ** 2; put(F(R.standard_normal(len(t)), 350, 2600) * e, b, v, pan)
def pop(b, v=.3, pan=0): t = T(.09); put(np.sin(2 * np.pi * np.cumsum(260 + 5200 * t) / SR) * np.exp(-t * 42) + F(R.standard_normal(len(t)), 1500, 7000) * np.exp(-t * 80) * .5, b, v, pan)
def slap(b, v=.4, pan=0): t = T(.12); put(F(R.standard_normal(len(t)), 500, 5200) * np.exp(-t * 52) + np.sin(2 * np.pi * 170 * t) * np.exp(-t * 40) * .8, b, v, pan)
for b, v in ((0, 1.), (.5, .8), (66, 1.25), (90, .9)): gavel(b, v)
for b in (7, 12, 14, 16, 19, 22.5, 26.5, 28.5): whoosh(b, .6)
whoosh(56.5, 2.2, .14); whoosh(70, .9)
for b in (12.4, 14.4, 16.4, 19.4, 22.9, 24.9, 26.9, 28.9, 30.9, 58.3): pop(b)
pop(17.6, .3)
for i in range(9): slap(33 + i * .36 + .28, .55, (i % 3 - 1) * .5)
for i in range(17): pop(37.2 + R.random() * 1.6, .16, R.uniform(-.8, .8)); pop(68.4 + R.random() * 3, .1, R.uniform(-.8, .8))
for i in range(9): whoosh(66.05 + i * .03, .9, .13, (i % 3 - 1) * .7)
for i in range(11): pop(85.2 + R.random() * .9, .2, R.uniform(-.8, .8)); pop(88.2 + R.random() * .5, .1, R.uniform(-.8, .8))
def crowd(b0, b1, v): # many mouths, no words
    for _ in range(int((b1 - b0) * 13)):
        l = R.uniform(.08, .2); t = T(l); f = R.choice((105, 120, 140, 190, 215, 240)) * R.uniform(.92, 1.1); s = np.sign(np.sin(2 * np.pi * np.cumsum(f * (1 + .15 * np.sin(np.pi * t / l))) / SR)); c = R.choice((480, 650, 800)); put((F(s, c * .8, c * 1.25) + .6 * F(s, 1100, 1800)) * np.hanning(len(t)), R.uniform(b0, b1 - .4), v, R.uniform(-.9, .9))
crowd(37, 48, .16); crowd(33, 37, .06); crowd(7, 33, .02); crowd(85, 88, .1)
def room(b0, b1, v): t = T((b1 - b0) * BEAT); put(F(R.standard_normal(len(t)), 90, 700) * np.minimum(1, np.minimum(t * 5, (t[-1] - t) * 5)), b0, v)
room(52.8, 66, .02); room(0, 3, .02)
m = instruments(); m = m[:len(x)]; m = np.pad(m, ((0, len(x) - len(m)), (0, 0))); y = m * 1.35 + x * .5; y = np.tanh(y * 1.02) * .78; y = y[:N]; f = int(.35 * SR); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.4; wavfile.write(sys.argv[1], SR, (y * 32767).astype(np.int16))
