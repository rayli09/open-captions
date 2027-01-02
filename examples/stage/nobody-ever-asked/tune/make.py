"""March of the Wooden Soldiers from Tchaikovsky's Album for the Young, Op. 39 No. 5 (1878), for a small band that sneaks about a house at night and then marches out of it.
The creaks, crickets, keys, bubbles, the clock and the drum kit are made from numbers here. Tchaikovsky's notes are in the public domain; RIGHT and LEFT are the two hands as in the Mutopia Project's public domain edition. Instruments: FluidR3 GM (MIT). Voices: Kokoro 82M (Apache 2.0).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav [no-name]"""
import os, re, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt
BEAT, SR, END = .40, 48000, 108; N = int(round(END * BEAT * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def click(b, v=.3, f=2400, pan=0.): t = T(.05); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + F(R.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 240) * .8, b, v, pan)
def key(b, v=.2, pan=0.): click(b, v, 1500 + 900 * R.random(), pan); thud(b, v * .16, pan)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v); KICKS.append(b)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def hat(b, v=.12, l=.05, pan=.2): t = T(l * 3); put(F(R.standard_normal(len(t)), 7000, 16000) * np.exp(-t / l * 1.4), b, v, pan)
KICKS = []
def timp(b, p=46, v=112): n(8, p, b, .8, v)
def plink(b, notes, v=84, ch=6, d=.25): [n(ch, p, b + i * d, .4, v) for i, p in enumerate(notes)]
# ---- Tchaikovsky: (beat, note, length), one list for each hand. 0-16 the march, 32-48 its darker middle
RIGHT = [(0, 69, 0.5), (0, 74, 0.5), (1, 74, 0.5), (2, 71, 0.75), (2.75, 70, 0.25), (3, 71, 0.5), (3.75, 73, 0.25), (4, 69, 0.5), (4, 74, 0.5), (5, 74, 0.5), (6, 71, 0.75), (6.75, 70, 0.25), (7, 71, 0.5), (7.75, 73, 0.25), (8, 69, 0.5), (8, 74, 0.5), (9, 73, 0.5), (9, 76, 0.5), (10, 78, 0.5), (11, 74, 0.5), (11, 78, 0.5), (12, 76, 0.5), (12, 79, 0.5), (12.75, 74, 0.25), (12.75, 78, 0.25), (13, 73, 0.5), (13, 76, 0.5), (13.75, 71, 0.25), (13.75, 74, 0.25), (14, 73, 0.5), (14, 76, 0.5), (16, 69, 0.5), (16, 74, 0.5), (17, 74, 0.5), (18, 71, 0.75), (18.75, 70, 0.25), (19, 71, 0.5), (19.75, 73, 0.25), (20, 69, 0.5), (20, 74, 0.5), (21, 74, 0.5), (22, 71, 0.75), (22.75, 70, 0.25), (23, 71, 0.5), (23.75, 73, 0.25), (24, 69, 0.5), (24, 74, 0.5), (25, 73, 0.5), (25, 76, 0.5), (26, 78, 0.5), (27, 74, 0.5), (27, 78, 0.5), (28, 73, 0.5), (28, 76, 0.5), (28.75, 71, 0.25), (28.75, 74, 0.25), (29, 69, 0.5), (29, 73, 0.5), (29.75, 68, 0.25), (29.75, 71, 0.25), (30, 69, 0.5), (32, 64, 0.5), (32, 69, 0.5), (33, 69, 0.5), (34, 70, 0.75), (34.75, 69, 0.25), (35, 70, 0.5), (35.75, 68, 0.25), (36, 69, 0.5), (37, 69, 0.5), (38, 70, 0.75), (38.75, 69, 0.25), (39, 70, 0.5), (39.75, 68, 0.25), (40, 69, 0.5), (41, 71, 0.5), (42, 68, 0.5), (42, 73, 0.5), (43, 69, 0.5), (43, 73, 0.5), (44, 71, 0.5), (44, 74, 0.5), (44.75, 73, 0.25), (45, 71, 0.5), (45.75, 69, 0.25), (46, 68, 0.5)]
LEFT = [(0, 62, 0.5), (0, 66, 0.5), (2, 62, 0.75), (2, 67, 0.75), (2.75, 66, 0.25), (3, 67, 0.5), (3.75, 64, 0.25), (4, 62, 0.5), (4, 66, 0.5), (6, 62, 0.75), (6, 67, 0.75), (6.75, 66, 0.25), (7, 67, 0.5), (7.75, 64, 0.25), (8, 62, 0.5), (8, 66, 0.5), (9, 69, 0.5), (10, 74, 0.5), (12, 62, 0.5), (12, 69, 0.5), (14, 69, 0.5), (14.5, 69, 0.25), (14.75, 69, 0.25), (15, 69, 0.5), (15.5, 69, 0.5), (16, 62, 0.5), (16, 66, 0.5), (18, 62, 0.75), (18, 67, 0.75), (18.75, 66, 0.25), (19, 67, 0.5), (19.75, 64, 0.25), (20, 62, 0.5), (20, 66, 0.5), (22, 62, 0.75), (22, 67, 0.75), (22.75, 66, 0.25), (23, 67, 0.5), (23.75, 64, 0.25), (24, 62, 0.5), (24, 66, 0.5), (25, 69, 0.5), (26, 74, 0.5), (27, 62, 0.5), (28, 64, 2), (30, 57, 0.5), (30.5, 57, 0.25), (30.75, 57, 0.25), (31, 57, 0.5), (31.5, 57, 0.5), (32, 57, 0.5), (32, 61, 0.5), (34, 57, 2), (34, 62, 2), (34, 65, 2), (36, 57, 0.5), (36, 61, 0.5), (36, 64, 0.5), (38, 57, 2), (38, 62, 2), (38, 65, 2), (40, 57, 0.5), (40, 61, 0.5), (40, 64, 0.5), (41, 64, 0.5), (41, 68, 0.5), (42, 61, 0.5), (42, 65, 0.5), (43, 66, 0.5), (44, 59, 0.5), (44, 66, 0.5), (46, 64, 0.5), (46.75, 62, 0.25), (47, 61, 0.5), (47.75, 59, 0.25)]
def march(at, a, z, right=((3, 0, 1),), left=((3, 0, .8),), v=100, short=.8):
    for part, chs in ((RIGHT, right), (LEFT, left)): [n(c, p + u, at + s - a, max(.18, l * short), v * w * (1.08 if s % 4 == 0 else 1)) for s, p, l in part if a <= s < z for c, u, w in chs]
def top(at, a, z, chs, v=100, short=.8): best = {s: max(p for q, p, _ in RIGHT if q == s) for s, _, _ in RIGHT}; [n(c, best[s] + u, at + s - a, max(.18, l * short), v * w) for s, p, l in RIGHT if a <= s < z and p == best[s] for c, u, w in chs]
BASS = [38, 45, 43, 45]
def oom(at, l, v=96, ch=10, r=BASS): [n(ch, r[int(i) % len(r)], at + i, .42, v) for i in range(int(l))]
def snare(at, l, v=.16, roll=True):
    for i in range(int(l * 4)):
        if i % 4 in (0, 2, 3): t = T(.12); put(F(R.standard_normal(len(t)), 1300, 9000) * np.exp(-t * (30 if i % 4 == 0 else 48)) + .5 * np.sin(2 * np.pi * 196 * t) * np.exp(-t * 45), at + i / 4, v * (1 if i % 4 == 0 else .55), .15)
def roll(a, z, v=.16):
    for i in np.arange(a, z, 1 / 8): t = T(.07); k = (i - a) / (z - a); put(F(R.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 50), i, v * (.25 + .75 * k), .15)
def cymbal(b, v=.3): t = T(1.6); put(F(R.standard_normal(len(t)), 3800, 16000) * (np.exp(-t * 3.2) + .8 * np.exp(-t * 22)), b, v, -.2)
def beat(at, l=4, v=1.): [kick(at + i, .80 * v) for i in range(int(l))]; [clap(at + i, .26 * v) for i in range(int(l)) if i % 2]; [hat(at + i / 2, (.04, .10)[i % 2] * v, .04 + .04 * (i % 2)) for i in range(int(2 * l))]
def tock(b, v=.16): click(b, v, 1250 if int(b) % 2 else 1600, -.1)
def jingle(b, v=.10, pan=0.): t = T(.5); put(sum(np.sin(2 * np.pi * f * (1 + .02 * R.random()) * t) * np.exp(-t * d) for f, d in ((3100, 9), (4270, 13), (5630, 16), (7010, 22))) + F(R.standard_normal(len(t)), 5000, 14000) * np.exp(-t * 60), b, v, pan)
def creak(a, z, v=.10, lo=190, hi=420): t = T((z - a) * BEAT); k = t / t[-1]; f = lo + (hi - lo) * np.sin(np.pi * k) ** 2; saw = (np.cumsum(f) / SR) % 1 - .5; put(F(saw * (np.sin(2 * np.pi * 37 * t * (1 + k)) > -.2), 300, 3500) * np.sin(np.pi * k) ** .5, a, v)
def crickets(a, z, v=.022):
    for b in np.arange(a, z, 1.5): t = T(.34); put(np.sin(2 * np.pi * 4350 * t) * (np.sin(2 * np.pi * 26 * t) > 0) * np.sin(np.pi * t / .34), b, v, .5 if int(b * 2) % 2 else -.6)
def bubble(b, v=.09): t = T(.07); f = 500 + 900 * R.random(); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 9 * t)) / SR) * np.sin(np.pi * t / .07), b, v, R.random() - .5)
def gliss(at, l, notes, v=88, ch=15): [n(ch, p, at + i * l / len(notes), .5, v * (.7 + .3 * i / len(notes))) for i, p in enumerate(notes)]
def slurp(b, v=.22): t = T(.34); k = t / t[-1]; put(F(R.standard_normal(len(t)), 500, 4200) * np.sin(np.pi * k) ** .5 * (.5 + .5 * np.sin(2 * np.pi * (30 + 60 * k) * t)) + .18 * np.sin(2 * np.pi * np.cumsum(420 * 3 ** k) / SR) * np.sin(np.pi * k), b, v)
D = [50, 54, 57, 62, 66, 69, 74, 78, 81, 86, 90, 93]
# 0: night. A music box plays the tune, the front of the house swings open
top(0, 0, 4, ((14, 12, 1),), 104); crickets(0, 4); creak(.7, 2.9, .13); whoosh(.8, 3.6, .20, 200, 3000); cymbal(4, .10)
# 1: supper. The band tiptoes: plucked strings and a bassoon
march(4, 0, 16, ((3, 0, 1), (13, 12, .62)), ((3, 0, .9), (7, 0, .62)), 104); oom(4, 16, 84, 11); [hat(4 + i / 2, (.03, .07)[i % 2], .05) for i in range(32)]; [kick(b, .42) for b in range(4, 20, 2)]; [clap(b, .10) for b in range(5, 20, 2)]
# 4.125: a forkful
slurp(18.15); ding(19.2, .05, 1174)
# 5: the key
plink(20, (81, 78, 74, 78, 81, 86), 82, 13, .5); jingle(20.6, .17); jingle(21.5, .09); jingle(22.3, .05); oom(20, 4, 76, 11); [kick(b, .4) for b in (20, 22)]
# 6: the bathroom, for a flute and a wet floor
march(24, 16, 24, ((12, 12, .95), (3, 0, .7)), ((3, 0, .8),), 100); oom(24, 8, 84, 11); [bubble(24 + R.random() * 8) for _ in range(26)]; [hat(24 + i / 2, (.03, .07)[i % 2], .05) for i in range(16)]; [kick(b, .42) for b in range(24, 32, 2)]; plink(27, (86, 90), 70, 5)
# 8: the wardrobe, in the dark middle of the march
march(32, 32, 42, ((7, 0, 1), (3, 0, .85), (1, 0, .5)), ((3, 0, .85), (7, -12, .7)), 104); oom(32, 10, 92, 11, [33, 40, 38, 40]); knock(32, .3, 300); creak(32.6, 34.2, .15, 150, 330); knock(34.1, .34, 260); knock(34.25, .28, 240); [kick(b, .5) for b in range(32, 42)]; [clap(b, .12) for b in range(33, 42, 2)]; snare(36, 6, .05)
# 10.5: bed. The music box again
top(42, 24, 30, ((14, 12, 1),), 92); [n(4, p, 42, 6, 46) for p in (50, 57, 66)]; crickets(42, 53, .016)
# 12: who said that? Only the clock
[tock(b, .13) for b in np.arange(48, 53, 1)]; [n(4, p, 51.1, 1.7, 70) for p in (69, 70, 76)]; whoosh(51.4, 53, .45, 200, 5000); timp(51.2, 38, 60)
# 13.25: the whole house is full of them
march(53, 8, 15, ((0, 0, 1), (1, 0, .8), (12, 12, .8), (5, 12, .6)), ((1, 0, .8), (3, 0, .9)), 116); oom(53, 7, 112); snare(53, 7, .12); beat(53, 7, .9); cymbal(53, .32); timp(53); [click(54.6 + i * .11, .10, 1500 + i * 60) for i in range(17)]; ding(56.6, .13, 1174)
# 15: the invitation
march(60, 0, 8, ((13, 12, .9), (3, 0, .9)), ((3, 0, .8),), 96); oom(60, 8, 84, 11); paper(60, .35, .34); knock(60.8, .16, 220); [click(61.4 + i * .6, .13, 1900) for i in range(4)]; [kick(b, .4) for b in (60, 62, 64, 66)]; click(66.55, .5, 1700); ding(66.6, .12, 1480); roll(66.6, 68, .10)
# 17: forty-one letters
gliss(68, 3.2, D + D[::-1][1:] + D[1:], 96); [paper(68.1 + i * .13, .13, .16) for i in range(24)]; whoosh(68, 70.6, .4, 300, 6000); oom(68, 4, 96); snare(68, 4, .08); beat(68, 4, .7); cymbal(68, .2)
# 18: he reads it
paper(72, .25, .22); plink(72.1, (69, 74), 64, 13, .5); [n(12, p, b, l, 66) for b, p, l in ((76.6, 74, .5), (77.1, 78, .5), (77.5, 81, .5))]
# 19.5: the keys come home, one after the other
[jingle(78 + (.38 + i * .034) / BEAT, .075 + .03 * (i % 6 == 0), (i % 9 - 4) / 6) for i in range(41)]; [n(6, D[3 + i % 8] , 78 + i * .25, .2, 84) for i in range(18)]; roll(78, 83, .20); oom(78, 5, 100); beat(78, 5, .7); ding(82.6, .16, 1174); whoosh(81.4, 83, .3)
# 20.75: they march out, with everything the band has
march(83, 0, 5.4, ((0, 0, 1), (1, 0, .9), (2, -12, .9), (12, 12, .8), (5, 12, .55)), ((1, 0, .9), (2, 0, .8)), 122); oom(83, 5.4, 122); n(10, 38, 88, .4, 118); snare(83, 5.4, .20); beat(83, 5.4, 1.); cymbal(83, .4); timp(83); timp(85, 45); timp(87); [knock(83 + i / 2, .10, 180 + 40 * (i % 3), .3 * (-1) ** i) for i in range(11)]
[put(np.sin(2 * np.pi * 900 * T(.02)) * np.exp(-T(.02) * 200), 83.3 + i * .55, .16) for i in range(8)]
# 22.125: quiet
[tock(b, .10) for b in np.arange(89, 93, 1)]; crickets(89, 93, .014)
# 23.25: the letter slot
creak(93.5, 94.1, .14, 420, 900); knock(94.1, .30, 900); march(94, 0, 1.4, ((3, 0, .8),), ((3, 0, .6),), 70); plink(97.1, (74, 78), 66, 13, .5); ding(98.15, .16, 2093); knock(98.75, .30, 760)
# 24.75: shut. The name
march(99, 8, 14, ((0, 0, 1), (1, 0, .9), (2, -12, .9), (12, 12, .8), (5, 12, .55)), ((1, 0, .9), (2, 0, .8)), 122); oom(99, 6, 120); snare(99, 6, .17); beat(99, 6, 1.); cymbal(99, .4); timp(99); thud(100.5, .8); knock(100.5, .5, 200); [n(c, p, 105, .5, 118) for c, p in ((0, 73), (0, 76), (1, 64), (1, 69), (10, 45), (2, 57))]; kick(105, .8); snare(105, 1, .17); [n(c, p, 106, 1.2, 124) for c, p in ((0, 74), (0, 78), (1, 66), (1, 69), (2, 62), (10, 38), (12, 86), (5, 86))]; kick(106, .9); cymbal(106, .42); timp(106)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 56, 112, 58), (1, 61, 108, 74), (2, 60, 104, 44), (3, 45, 118, 50), (4, 48, 104, 64), (5, 9, 112, 80), (6, 13, 118, 54), (7, 70, 116, 60), (8, 47, 127, 64), (10, 58, 124, 64), (11, 32, 122, 60), (12, 73, 118, 70), (13, 8, 120, 74), (14, 10, 127, 58), (15, 46, 118, 50), (9, 0, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/cordially-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- the voices: every line of js/words.js, from assets/sounds/voice. The music steps back while somebody talks
here = os.path.dirname(os.path.abspath(__file__)); words = open(os.path.join(here, '../js/words.js')).read(); words = words[words.index('export const SAID'):]; words = words.replace('"a8"', '"a0"') if 'no-name' in sys.argv else words; VO = np.zeros(len(x)); LOW = np.ones(len(x)); GAIN = {'ana': 1., 'ben': 1.05, 'gary': 1.05, 'interns': .95}
for id_, who, bar in re.findall(r'\["(\w+)", "(\w+)", ([\d.]+), "', words):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(here, '../assets/sounds/voice', id_ + '.mp3'), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout; a = np.frombuffer(raw, np.float32).astype(float)
    a = F(a, 95, 12000); a = np.tanh(a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * .42) * .62 * GAIN.get(who, 1); i = int(float(bar) * 4 * BEAT * SR); VO[i:i + len(a)] += a; LOW[max(0, i - 4800):i + len(a) + 2400] = .70 if id_ in ('b1', 'b3', 'a2', 'a5', 'a7') else 1
smooth = lambda a, k: uniform_filter1d(a, int(k), mode='constant'); env = smooth((np.abs(VO) > .02).astype(float), .22 * SR); env = np.clip(env * 2.4, 0, 1); env = smooth(env, .06 * SR)
y = instruments(); L = min(len(y), len(x)); q = np.arange(len(x)) / SR / BEAT; duck = np.ones(len(x))
for b in KICKS: d = q - b; w = (d >= 0) & (d < .8); duck[w] = np.minimum(duck[w], .5 + .5 * np.clip(d[w] / .55, 0, 1))
x *= .8; x[:L] += y[:L] * duck[:L, None] * 1.5; LOW = uniform_filter1d(LOW, 4800); x *= ((1 - .62 * env) * LOW)[:, None]; x += VO[:, None] * 1.12; x = x[:N]
x = np.tanh(x * 1.0) * .72; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
