"""The first bars of Mozart's Symphony no. 40 (1788) at 160 beats a minute: a tune in a hurry that never gets anywhere, which is what a Monday is. Every game plays the next piece of it on
its own machine: a coin machine, a battle with trumpets, a harp on the lake, a choir with guitars for the printer, one single beeper for the queue. In G minor all day, in G major at five.
The game sounds and the simple voices are made from numbers here; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 160, 48000, 109; N = int(END * BEAT * SR); R = np.random.default_rng(3); x = np.zeros((N + SR * 4, 2)); G = {}
T = lambda s: np.arange(int(s * SR)) / SR
def F(a, lo, hi): return sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
hz = lambda p: 440 * 2 ** ((p - 69) / 12)
cut = lambda b: b - 2 if b >= 7.9 else b       # the first picture lasts six beats; all numbers below are written for eight
def put(a, b, v=1., pan=0.):
    b = cut(b); i = int(b * BEAT * SR); k = len(a); a = np.asarray(a); l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    if i < len(x): k = min(k, len(x) - i); x[i:i + k, 0] += a[:k] * v * l; x[i:i + k, 1] += a[:k] * v * r
# ---- voices of old machines
def wave(ph, kind): f = ph % 1; return {'p5': np.where(f < .5, 1., -1.), 'p25': np.where(f < .25, 1.3, -.7), 'p12': np.where(f < .125, 1.5, -.5), 'tri': np.round((4 * np.abs(f - .5) - 1) * 7) / 7 * 1.5, 'saw': 2 * f - 1}[kind]
def beep(p, s, kind='p25', vib=0, slide=0, dec=2.2): t = T(s); f = hz(p + slide * np.minimum(1, t / s)) * (1 + vib * .008 * np.sin(2 * np.pi * 6 * t) * np.minimum(1, t * 6)); a = wave(np.cumsum(f) / SR, kind); return a * np.exp(-t * dec) * np.minimum(1, t * 900) * np.minimum(1, (s - t) * 300)
def hiss(s, lo=1500, hi=12000, d=30): t = T(s); return F(R.standard_normal(len(t)), lo, hi) * np.exp(-t * d)
def thump(f=120, s=.16, d=22): t = T(s); return np.sin(2 * np.pi * np.cumsum(f * np.exp(-t * 26) + 42) / SR) * np.exp(-t * d)
def boom(s=.6, d=8): t = T(s); return np.round(F(R.standard_normal(len(t)), 60, 1400) * 5) / 5 * np.exp(-t * d) + .8 * thump(160, s, d)
def bell(f, s=1.2, d=4, parts=((1, 1), (2.76, .5), (5.4, .25), (8.9, .1))): t = T(s); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * d * (1 + k * .3)) for k, a in parts)
key = lambda: hiss(.025, 1200, 5000, 200) * 1.6 + thump(300, .025, 160) * .5
# ---- the tune: 32 beats, note and length; 0 is a rest
S = [(75, .5), (74, .5), (74, 1)] * 2 + [(75, .5), (74, .5), (74, 1), (82, 1), (0, 1)] + [(82, .5), (81, .5), (79, 1), (79, .5), (77, .5), (75, 1), (75, .5), (74, .5), (72, 1), (72, 1), (0, 1)] \
  + [(74, .5), (72, .5), (72, 1)] * 2 + [(74, .5), (72, .5), (72, 1), (81, 1), (0, 1)] + [(81, .5), (79, .5), (78, 1), (78, .5), (75, .5), (74, 1), (74, .5), (72, .5), (70, 1), (70, 1), (0, 1)]
GM_, CM, D7, EB = (55, 58, 62), (55, 60, 63), (54, 60, 62), (55, 58, 63); CH = [GM_] * 4 + [GM_, EB, CM, CM] + [D7] * 4 + [D7, D7, GM_, GM_]   # one for every two beats
major = lambda p: p + 1 if p % 12 in (10, 3) else p
def notes(a, b, song=S):
    t = 0
    for p, l in song:
        if a <= t < b and p: yield p, t - a, min(l, b - t)
        t += l
chord = lambda t: CH[int(t // 2) % 16]
ev, pc = [], []
def n(ch, p, b, l, v): b = cut(b); v = int(max(1, min(127, v))); ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((cut(b) * BEAT, 9, p, int(max(1, min(127, v))), 1))
def voice(ch, b, p): pc.append((max(0, cut(b) * BEAT - .012), ch, p))
def chip(b0, a, b, kind='p25', up=0, v=.16, f=lambda p: p, **k): [put(beep(f(p) + up, l * BEAT * .86, kind, vib=1 if l >= 1 else 0, **k), b0 + t, v) for p, t, l in notes(a, b)]
def low(b0, a, b, kind='tri', v=.26, step=.5, jump=12, f=lambda p: p):
    for k in range(int((b - a) / step)): c = chord(a + k * step); put(beep(f(c[0]) - 24 + (jump if k % 2 else 0) + (12 if c[0] < 55 and 0 else 0), step * BEAT * .8, kind, dec=3), b0 + k * step, v)
def arp(b0, a, b, kind='p12', v=.055, up=12, f=lambda p: p): [put(beep(f(chord(a + k / 4)[k % 3]) + up, BEAT / 4 * .9, kind), b0 + k / 4, v, (-1) ** k * .5) for k in range(int((b - a) * 4))]
def kit(b0, l, v=1, snare=True): [(put(thump(), b0 + k, .55 * v), put(hiss(.02, 6000, 14000, 160), b0 + k + .5, .30 * v), put(hiss(.11, 900, 9000, 34), b0 + k, .34 * v) if snare and k % 2 else None) for k in range(int(l))]; [put(hiss(.015, 7000, 15000, 220), b0 + k / 4, .16 * v) for k in range(int(l * 4))]
def drums(b0, l, v=1, four=True):
    for k in range(int(l)): hit(36, b0 + k, 118 * v) if four or not k % 2 else None; hit(38, b0 + k, 104 * v) if k % 2 else None; [hit(42, b0 + k + q, (74 if q == .5 else 48) * v) for q in (0, .25, .5, .75)]
def gm(ch, b0, a, b, up=0, v=100, f=lambda p: p, tight=.9): [n(ch, f(p) + up, b0 + t, l * tight, v) for p, t, l in notes(a, b)]
def pads(ch, b0, a, b, up=0, v=70, each=2., l=.95, f=lambda p: p): [[n(ch, f(p) + up, b0 + k * each, each * l, v) for p in chord(a + k * each)] for k in range(int((b - a) / each))]

# 0 the coin machine waits: only the restless notes under the tune
def waits(b0, l, v=.10): [put(beep((55, 58)[k % 2], BEAT / 2 * .9, 'p5', dec=5), b0 + k / 2, v, (-1) ** k * .3) for k in range(int(l * 2))]; [put(beep(31 if k % 2 == 0 else 43, .16, 'tri', dec=4), b0 + k, .2) for k in range(int(l))]
def cupin(b): t = T(.40); put(np.sin(2 * np.pi * np.cumsum(1400 * np.exp(-t * 3.2)) / SR) * .5 * np.minimum(1, t * 20), b - 1.07, .16); put(boom(.18, 26), b, .34); put(hiss(.3, 400, 3000, 12), b + .05, .10); [put(beep(p, .30 if i == 3 else .07, 'p25', dec=5), b + .28 + i * .16, .17) for i, p in enumerate((76, 81, 85, 88))]
waits(0, 6); put(boom(.4, 10), 0, .35); [put(beep(p, .5, 'p25', dec=4), 0, .10) for p in (67, 70, 74)]; cupin(3); [put(beep(55 + k * 1.5, .06, 'p25'), 4.4 + k / 10, .05 + k * .006) for k in range(16)]
# 8 emails
chip(8, 0, 4, 'p25', 0, .17); chip(8, 0, 4, 'p5', -12, .08); kit(8, 4, .9); [put(beep(p, .14, 'tri', dec=6), 8 + k / 2, .42) for k, p in enumerate((43, 41, 39, 38, 43, 41, 39, 38))]
for k in range(6): put(beep(96, .11, 'p12', slide=-26), 8.05 + k * .42, .10, k / 3 - .8); put(hiss(.12, 500, 7000, 28), 8.39 + k * .42, .32)
put(beep(72, .08), 10.72, .16); put(beep(79, .12), 10.9, .16); [put(boom(.32, 11), 11.2 + i * .1, .28, i / 2 - .8) for i in range(4)]
# 12 the meeting: trumpets
voice(0, 12, 56); voice(1, 12, 48); voice(2, 12, 34); gm(0, 12, 4, 12, 0, 118); gm(0, 12, 4, 12, -12, 90); [n(1, p + 12, 12 + k / 2, .3, 84) for k in range(16) for p in chord(4 + k / 2)]; [n(2, chord(4 + k / 2)[0] - 24 + (0, 0, 12, 0)[k % 4], 12 + k / 2, .4, 112) for k in range(16)]; drums(12, 8, .95); hit(49, 12, 112)
[put(beep(84, .03, 'p25'), b, .10) for b in (14.9, 15.35, 15.8)]; [put(beep(p, .07, 'p25'), 16.7 + i * .12, .12) for i, p in enumerate((79, 86))]; [put(key(), 12.6 + k * .11, .10) for k in range(16)]; [put(key(), 17 + k * .11, .10) for k in range(20)]; put(beep(60, .5, 'p25', slide=-30), 18.4, .15); put(boom(.4, 9), 18.35, .42)
# 20 don't touch the button
chip(20, 12, 16, 'p12', 12, .13); chip(20, 12, 16, 'p25', 0, .13); low(20, 12, 16); kit(20, 4, .8); [put(beep(60, .26, 'p25', slide=24, dec=3), 20 + t, .12) for t in (.55, 2.05)]; [put(beep(88, .05, 'p25'), 20 + t, .11) or put(beep(93, .20, 'p25', dec=8), 20 + t + .13, .11) for t in (.9, 1.2, 1.5, 2.4, 2.72, 3.05)]; [put(boom(.08, 50), 20 + t, .2) for t in (1.8, 3.4)]
# 24 the lake
voice(0, 24, 46); voice(1, 24, 11); voice(2, 24, 32); gm(0, 24, 16, 20, 0, 118, tight=1.6); gm(1, 24, 16, 20, 0, 92, tight=1.5); [n(0, chord(16)[k % 3] - 12 + 12 * (k // 3 % 2), 24 + k / 2, 1, 66) for k in range(8)]; [n(2, 38, 24 + k, .8, 92) for k in range(4)]; [hit(70, 24 + k / 2, 60 + 20 * (k % 2)) for k in range(8)]
sea = F(R.standard_normal(int(4 * BEAT * SR)), 200, 1400) * (.5 + .5 * np.sin(2 * np.pi * T(4 * BEAT) * .8)); put(sea[:len(T(4 * BEAT))], 24, .035); put(hiss(.3, 500, 4000, 14), 25.05, .30); [put(hiss(.018, 2500, 7000, 200), 25.45 + k * .09, .4) for k in range(8)]; [put(bell(hz(p), .8, 5), 26.2 + i * .15, .10) for i, p in enumerate((74, 78, 81, 86))]
# 28 the last boss
voice(0, 28, 30); voice(1, 28, 52); voice(2, 28, 34); voice(3, 28, 57); gm(1, 28, 20, 25, 0, 122, tight=1.1); gm(3, 28, 20, 25, -12, 112); gm(0, 28, 20, 25, -12, 92)
for k in range(18): r = 38; n(0, r, 28 + k / 4, .2, 104); n(0, r + 7, 28 + k / 4, .2, 100); n(2, r - 12, 28 + k / 4, .2, 118); hit(36, 28 + k / 4, 104); k % 4 == 2 and hit(38, 28 + k / 4, 122)
hit(49, 28, 122); hit(57, 30.5, 118); t = T(.55); roar = np.tanh(4 * sum(wave(np.cumsum(52 * k * (1 + .10 * np.sin(2 * np.pi * 23 * t)) * (1 - .3 * t)) / SR, 'saw') for k in (1, 1.51, 2.02)) / 3) * np.sin(np.pi * t / .55) ** .6
[put(F(roar, 60, 2200), 28 + b, .42) for b in (1, 2.5, 4)]; [put(hiss(.09, 1500, 9000, 30), 28 + b + i * .13, .34, i / 3 - .8) for b in (1, 2.5, 4) for i in range(5)]
put(boom(1.6, 3), 32.6, .6); put(bell(hz(38), 2.2, 1.1), 32.7, .55); voice(1, 32.65, 52); [n(1, p, 32.75, 2.7, 96) for p in (38, 45, 50, 53)]; put(beep(40, .3, 'p5', dec=2), 35.25, .16); put(beep(36, .3, 'p5', dec=2), 35.25, .12)
# 36 Legal
voice(0, 36, 7); voice(1, 36, 62); voice(2, 36, 37); gm(0, 36, 28, 32, 0, 120); gm(1, 36, 28, 32, 0, 88); [n(2, (31, 43, 31, 41, 34, 43, 31, 38)[k], 36 + k / 2, .3, 118) for k in range(8)]; drums(36, 4, .95); [put(bell(hz(p), .7, 6), 36.12 + i * .47, .24, i / 4 - .8) or put(thump(400, .06, 60), 36.12 + i * .47, .5) for i, p in enumerate((79, 82, 79, 84, 82, 86, 84))]; [put(beep(p, .09, 'p25'), 39.55 + i * .09, .13) for i, p in enumerate((74, 79, 82, 86))]
# 40 the all-hands
voice(0, 40, 81); voice(1, 40, 90); voice(2, 40, 38); gm(0, 40, 0, 4, 0, 106); gm(0, 40, 0, 4, 12, 78); [[n(1, p + 12, 40.5 + k, .4, 96) for p in GM_] for k in range(4)]; [n(2, 31, 40.25 + k / 4 , .2, 116) for k in range(15) if k % 4 != 3]; drums(40, 4, 1); [hit(39, 40 + k, 110) for k in (1, 3)]; [put(beep(p, .06, 'tri', dec=8), 40 + k / 2, .20) for k, p in enumerate((74, 82, 77, 86, 74, 79, 84, 86))]
# 44 the basement: a music box a little out of tune, a heart, and Greg
drone = sum(np.sin(2 * np.pi * f * T(4.5 * BEAT)) for f in (49, 73.8, 51.9)) * np.minimum(1, T(4.5 * BEAT) * 2); put(drone, 44, .07); [put(bell(hz(p + .18 * (-1) ** i), .9, 4, ((1, 1), (4.1, .25))), 44 + i * .5, .15, .4) for i, p in enumerate((87, 86, 86, 0, 94)) if p]; [put(thump(70, .2, 18), 44 + b, .75) for b in (0, .3, 1, 1.3, 2, 2.3, 3, 3.3, 4)]; put(hiss(.35, 200, 900, 9) * .8, 46.6, .3, -.7); put(F(R.standard_normal(int(.5 * SR)), 300, 1200) * np.linspace(0, 1, int(.5 * SR)) ** 3, 47.1, .5)
voice(1, 48.4, 48); [n(1, p, 48.5, 1.1, 127) for p in (68, 69, 74, 75, 80, 81, 86, 87)]; put(boom(.7, 6), 48.5, .75); put(bell(1870, .5, 8), 48.5, .14); voice(0, 49.9, 70); [n(0, p, b, l, 108) for p, b, l in ((51, 50, .42), (50, 50.5, .42), (50, 51, .8))]
# 52 the queue: one beeper, nothing else
[put(beep(p + 12, l * BEAT * .8, 'p5', dec=.6), 52 + t, .15) for p, t, l in notes(12, 16)]; [put(beep(91, .05, 'p5'), 52 + t, .13) or put(beep(98, .07, 'p5'), 52 + t + .14, .13) for t in (.7, 1.5, 2.3, 3.1)]; [put(hiss(.012, 1500, 5000, 200), 52 + k / 4, .22) for k in range(16)]
# 56 a room
voice(0, 56, 12); voice(1, 56, 108); voice(2, 56, 33); gm(0, 56, 16, 20, 0, 124); gm(1, 56, 16, 20, 12, 96); [n(2, (38, 50)[k % 2], 56 + k / 2, .3, 112) for k in range(8)]; drums(56, 4, .85); [put(thump(200, .05, 60), 56 + .15 * k, .3) for k in range(9)]; [put(boom(.12, 34), 56 + b, .4) for b in (1.2, 2.85)]; [[put(beep(p, .10, 'p25'), 56 + b + i * .1, .11) for i, p in enumerate(q)] for b, q in ((1.55, (74, 78, 81)), (3.05, (78, 81, 86, 90)))]
# 60 no music: a fan, keys, and a bad line
hum = sum(np.sin(2 * np.pi * f * T(8 * BEAT)) / k for k, f in enumerate((60, 120, 180, 240), 1)) + .25 * F(R.standard_normal(len(T(8 * BEAT))), 200, 1200); put(hum * np.minimum(1, (8 * BEAT - T(8 * BEAT)) * 8), 60, .028)
[put(beep(98 + (k % 3) * .3, .012, 'p5'), 60 + k * .045, .045) for k in range(18)]; [put(key(), 61.3 + k * .11, .42) for k in range(7)]; [put(beep(98, .012, 'p5'), 62.35 + k * .045, .045) for k in range(16)]; [put(key(), 63.7 + k * .072 + .02 * (k % 3), .42) for k in range(19)]; put(key(), 65.15, .7)
[put(beep(p, l * BEAT * .8, 'tri', dec=3), 60 + b, .20) for p, b, l in ((74, 65.5 - 60, .4), (78, 65.8 - 60, .4), (81, 66.1 - 60, .6))]; put(np.round(F(R.standard_normal(int(.5 * SR)), 400, 6000) * 2) / 2 * (np.sin(2 * np.pi * 31 * T(.5)) > 0), 66.4, .13); put(beep(50, .16, 'p5', slide=-14), 66.4, .14)
# 68 expenses
voice(0, 68, 9); voice(1, 68, 10); voice(2, 68, 35); voice(3, 68, 45); gm(0, 68, 28, 32, 12, 112); gm(1, 68, 28, 32, 0, 118); gm(3, 68, 28, 32, 0, 104); [[n(3, p, 68.5 + k, .3, 90) for p in chord(28 + k)] for k in range(4)]; [n(2, (38, 45, 38, 42, 43, 50, 43, 38)[k], 68 + k / 2, .3, 116) for k in range(8)]; drums(68, 4, .85); put(hiss(.12, 800, 4000, 18), 68.35, .24); [[put(beep(p, .10, 'tri', dec=5), 68 + b + i * .11, .30) for i, p in enumerate(q)] for b, q in ((1.0, (74, 78, 81, 86)), (1.95, (79, 83, 86, 91)))]; put(bell(2100, .9, 4), 70.75, .20); put(bell(2640, .9, 4), 70.85, .20)
# 72 the corridor
voice(0, 72, 81); voice(1, 72, 90); voice(2, 72, 38); gm(0, 72, 0, 4, 0, 112); gm(0, 72, 0, 4, -12, 84); pads(1, 72, 0, 4, 12, 82); [n(2, (31, 31, 43, 31)[k % 4], 72 + k / 4, .2, 118) for k in range(16)]; drums(72, 4, .95); [hit(40, 72 + k, 122) for k in (1, 3)]
t = T(.6); sq = F(R.standard_normal(len(t)), 900, 1500) + np.sin(2 * np.pi * np.cumsum(1150 + 60 * np.sin(2 * np.pi * 9 * t)) / SR) * .8; [put(sq * np.sin(np.pi * t / .6), 72 + b, .10, p) for b, p in ((.5, -.5), (2.4, .5))]; roll = F(R.standard_normal(int(4 * BEAT * SR)), 90, 420) * (1 + .4 * np.sin(2 * np.pi * 15 * T(4 * BEAT)))[:int(4 * BEAT * SR)]; put(roll, 72, .10)
# 76 home: everybody, higher and higher
up = lambda k: (0, 0, 2, 4)[min(3, int(k // 2))]
for p, t_, l in notes(4, 12): put(beep(p + 0, l * BEAT * .85, 'p25'), 76 + t_, .15) if t_ < 6.0 else None; put(beep(p - 12, l * BEAT * .85, 'p5'), 76 + t_, .08) if t_ < 6 else None
voice(0, 76, 61); voice(1, 76, 48); [n(0, p, 76 + t_, l * .85, 104) for p, t_, l in notes(4, 12) if t_ < 6]; low(76, 4, 10, 'tri', .28); arp(76, 4, 10); kit(76, 6, .9); [hit(38, 80 + k / 4, 50 + 8 * k) for k in range(8)]; [put(beep(74 + 2 * k, .07, 'p25', slide=5), 76.55 + k * 1.2, .12) for k in range(5)]
put(bell(880, 1, 4), 81.5, .22); put(bell(1108, 1.2, 4), 81.68, .22); [put(beep(p, .30 if i == 5 else .09, 'p25', dec=2), 82.5 + i * .15, .15) or put(beep(p - 12, .30 if i == 5 else .09, 'p5', dec=2), 82.5 + i * .15, .08) for i, p in enumerate((67, 71, 74, 79, 83, 86))]; hit(49, 83.25, 110)
# 84 in major: the wall, and fourteen ticks
voice(0, 84, 56); voice(1, 84, 48); voice(2, 84, 34); voice(3, 84, 61); gm(0, 84, 0, 8, 0, 116, major); gm(3, 84, 0, 8, -12, 104, major); gm(1, 84, 0, 8, 12, 90, major); chip(84, 0, 8, 'p25', 0, .09, major); GMAJ, CMAJ, DMAJ = (55, 59, 62), (55, 60, 64), (54, 60, 62)
def band(b0, cs, v=1.): [([n(2, c[0] - 24 + (12 if q % 2 else 0) + (0 if c is not CMAJ else 5), b0 + i * 2 + q / 2, .4, 112 * v) for q in range(4)], [[n(1, p, b0 + i * 2 + q + .5, .35, 88 * v) for p in c] for q in range(2)]) for i, c in enumerate(cs)]
band(84, (GMAJ, GMAJ, CMAJ, GMAJ)); drums(84, 8, 1); hit(49, 84, 118); hit(49, 88, 104)
[put(beep(74 + i, .06, 'p25', dec=6), 88.9 + i * .11, .13, i / 7 - .9) for i in range(14) if i != 4]; put(beep(38, .16, 'p5'), 88.9 + 4 * .11, .16)
# 92 same list. now you win
gm(0, 92, 8, 12, 0, 118, major); gm(3, 92, 8, 12, -12, 108, major); band(92, (GMAJ, CMAJ)); drums(92, 4, 1); hit(49, 92, 100); hit(49, 93, 112); [put(beep(p, .07, 'p25'), 93 + i * .1, .12) for i, p in enumerate((79, 83, 86, 91))]
# 96 the name: the end of the tune
for p, b, l in ((78, 0, .5), (79, .5, .5), (81, 1, .5), (78, 1.5, .5), (79, 2, .5), (74, 2.5, .5), (71, 3, .5), (74, 3.5, .5), (79, 4, 1)): n(0, p, 96 + b, l * .85, 118); n(3, p - 12, 96 + b, l * .85, 108); put(beep(p, l * BEAT * .85, 'p25'), 96 + b, .10)
band(96, (DMAJ, GMAJ), 1); drums(96, 4, 1); hit(49, 96, 118); [n(1, p, 100, 1.4, 104) for p in (43, 55, 59, 62, 67, 71)]; hit(49, 100, 118); hit(36, 100, 124); [put(beep(p, .22, 'p25', dec=6), 96.9 + i * .3, .15) for i, p in enumerate((83, 86, 91))]
[put(beep(p, .10 if i < 3 else .4, 'p12', dec=3), 101.5 + i * .25, .10) for i, p in enumerate((74, 79, 83, 86))]
# 104 Tuesday
waits(104, 7, .10); put(boom(.4, 10), 104, .35); [put(beep(p, .5, 'p25', dec=4), 104, .10) for p in (67, 70, 74)]; t = T(.40); put(np.sin(2 * np.pi * np.cumsum(1400 * np.exp(-t * 3.2)) / SR) * .5 * np.minimum(1, t * 20), 105.93, .16); put(boom(.18, 26), 107, .34); [put(beep(p, .20, 'p5', dec=1.5), 107.7 + i * .55, .17) or put(beep(p - .5, .20, 'saw', dec=1.5), 107.7 + i * .55, .10) for i, p in enumerate((43, 39))]
# ---- a tick after every game, a buzz after one
START = [8, 12, 20, 24, 28, 36, 40, 44, 52, 56, 60, 68, 72, 76]; LONG = [4, 8, 4, 4, 8, 4, 4, 8, 4, 4, 8, 4, 4, 8]
for i, (a, l) in enumerate(zip(START, LONG)): i != 4 and (put(bell(1568, .35, 12, ((1, 1), (2, .4))), a + l - .75, .14), put(bell(2093, .4, 10, ((1, 1), (2, .4))), a + l - .56, .14))

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, pan, vol in ((0, 60, 112), (1, 76, 92), (2, 64, 108), (3, 48, 92), (9, 64, 104)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted([*ev, *((t, ch, p, 0, 2) for t, ch, p in pc)], key=lambda q: (q[0], q[4] == 1, q[4])):
    k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('program_change', channel=ch, program=p, time=k - now) if on == 2 else mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
o = sys.argv[1]; m.save(o + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.45', '-R', '1', '-C', '0', '-F', o, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), o + '.mid'], check=True)
_, y = wavfile.read(o); y = np.pad(y, ((0, max(0, N - len(y))), (0, 0)))[:N].astype(float) / 32768; x = x[:N] + y * 1.5
# every part as loud as it should be
at = lambda b: int(b * BEAT * SR); env = np.ones(N); LOUD = [(0, 8, .085), (8, 12, .15), (12, 20, .155), (20, 24, .145), (24, 28, .105), (28, 32.6, .175), (32.6, 36, .10), (36, 40, .15), (40, 44, .165), (44, 48.45, .075), (48.45, 50, .15), (50, 52, .08), (52, 56, .10), (56, 60, .15), (60, 68, .05), (68, 72, .15), (72, 76, .165), (76, 82, .16), (82, 84, .13), (84, 96, .17), (96, 101, .17), (101, 104, .09), (104, 111, .085)]
for a, b, want in [(cut(a), cut(b), w) for a, b, w in LOUD]: g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); print(a, round(g, 2), end='  '); env[at(a):at(b)] = min(g, 7)
w = int(.012 * SR); x *= np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N][:, None]
fade = int(.35 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None]
x = np.tanh(x * 1.7) / 1.7; x *= .72 / np.abs(x).max(); wavfile.write(o, SR, (x * 32767).astype(np.int16)); print()
