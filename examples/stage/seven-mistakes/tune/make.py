"""When Johnny Comes Marching Home (Louis Lambert, 1863), as a slinking tune for a detective: a trombone asks, a clarinet answers.
The pencil, the paper, the tape and the duck are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 13 / 30, 48000, 88; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
# ---- the tune, in thirds of a beat: (note, start, length). In G minor
P1 = [(62, -1, 1), (67, 0, 1), (67, 1, 1), (67, 2, 1), (67, 3, 2), (69, 5, 1), (70, 6, 2), (69, 8, 1), (70, 9, 2), (67, 11, 1), (65, 12, 4), (62, 17, 1), (65, 18, 4)]
P2 = [(67, -1, 1)] + P1[1:9] + [(72, 11, 1), (74, 12, 4), (70, 17, 1), (74, 18, 4)]
P3 = [(70, -2, 1), (72, -1, 1), (74, 0, 1), (74, 1, 1), (74, 2, 1), (74, 3, 1), (72, 4, 1), (70, 5, 1), (72, 6, 1), (72, 7, 1), (72, 8, 1), (72, 9, 2), (69, 11, 1), (70, 12, 1), (70, 13, 1), (70, 14, 1), (70, 15, 1), (69, 16, 1), (67, 17, 1), (69, 18, 3), (66, 21, 1)]
P4 = [(67, -2, 1), (69, -1, 1), (70, 0, 3), (69, 3, 3), (67, 6, 3), (65, 9, 2), (62, 11, 1), (67, 12, 2), (67, 14, 1), (67, 15, 2), (65, 17, 1), (67, 18, 5)]
TUNE = [(p, s + 24 * i, l) for i, P in enumerate((P1, P2, P3, P4)) for p, s, l in P]
def play(chs, at, L, v, up=0, short=.85, lo=-9, hi=999, major=0): [n(c, p + up + (major and p % 12 in (10, 3)), at + s / 3, l / 3 * short, v) for p, s, l in L if lo <= s < hi for c in chs]
GM, BB, FF, EB, DD, GJ, CC = (43, 58, 62, 65, 69), (46, 58, 62, 65, 67), (41, 57, 60, 65, 67), (39, 58, 60, 63, 67), (38, 57, 60, 66, 69), (43, 59, 62, 64, 69), (36, 60, 64, 67, 69)
CH = [GM] * 4 + [FF, FF, BB, DD] + [GM] * 4 + [BB, BB, BB, DD] + [BB, BB, FF, FF, GM, GM, DD, DD] + [GM, FF, EB, DD, GM, DD, GM, GM]
CJ = [GJ, DD, CC, DD, GJ, DD, GJ, GJ, GJ, DD, GJ, GJ]
def walk(at, cs, v=108, full=0, comp=1):                        # a bass on tiptoe, brushes, and a piano that only nods
    for i, c in enumerate(cs):
        nx = cs[(i + 1) % len(cs)][0]; third = c[2] - 12 if c[2] - 12 > c[0] else c[2]; n(10, c[0] if i % 2 == 0 else (c[0] + 7 if nx == c[0] else nx + (1 if nx < c[0] else -1)), at + i, .8, v + (6 if i % 2 == 0 else 0)); i % 4 == 3 and n(10, third, at + i + 2 / 3, .3, v - 18)
        hit(36, at + i, 58 + 34 * full); hit(51 if full else 42, at + i, 74); hit(51 if full else 42, at + i + 2 / 3, 60); i % 2 and hit(38, at + i, 84 + 22 * full)
        if comp and i % 2 == 0: [n(0, p, at + i + 2 / 3, .16, 76 + 14 * full) for p in c[1:]]
        if full and i % 2: [n(ch, p + 12, at + i + 2 / 3, .14, 92) for ch in (2, 3) for p in c[1:4]]
def stab(b, c=GM, v=116, l=.25): [n(ch, p + u, b, l, v) for ch, u in ((0, 0), (2, 12), (3, 0), (4, 12)) for p in c[1:]]; n(10, c[0], b, l, 122); hit(36, b, 118); hit(38, b, 100); hit(49, b, 80)
def scratch(b, l=.38, v=.4):                                     # a red pencil goes round
    t = T(l); k = .55 + .45 * np.sin(2 * np.pi * t / l * 1.1 - 1); put(F(R.standard_normal(len(t)), 1800, 7000) * k * (.7 + .3 * np.sign(np.sin(2 * np.pi * 95 * t))) * np.minimum(1, np.minimum(t * 60, (l - t) * 30)), b, v, .2)
def quack(b, v=.5, f=310, l=.17): t = T(l); put(F(np.tanh(voice(f * (1 - .25 * t / l) * np.ones(len(t)), ((900, 1), (1500, 1), (2700, .5)), t) * 5), 600, 4200) * np.minimum(1, np.minimum(t * 120, (l - t) * 30)), b, v, .1)
def tick(b, v=.16, hi=0): t = T(.05); put((np.sin(2 * np.pi * (2100 + 500 * hi) * t) + .5 * np.sin(2 * np.pi * 5200 * t)) * np.exp(-t * 130), b, v, .3)
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
# 0: the office, and a tune on tiptoe
stab(0, GM, 104, .9); walk(0, CH[:27], 104); play((4,), 0, TUNE, 100, 12, .7, 0, 17); play((11,), 0, TUNE, 74, 12, .7, 0, 17); thud(.7, .5)
play((3,), 0, TUNE, 116, -12, .9, 17, 29); play((5,), 0, TUNE, 112, 0, .95, 29, 38); play((3,), 0, TUNE, 114, -12, .8, 38, 47); play((5,), 0, TUNE, 112, 0, .95, 47, 56); play((3, 2), 0, TUNE, 116, -12, .8, 56, 71); play((5,), 0, TUNE, 114, 0, .95, 71, 80)
[stab(b, CH[b], 78, .12) for b in (6, 10, 13, 16, 19, 24)]
# 27: nobody says a word
[tick(27 + i / 2, .2, i % 2) for i in range(10)]; n(10, 43, 27, .8, 100); n(4, 67, 27, .7, 88); n(10, 38, 29, .8, 92); quack(30.9, .42); n(3, 43, 31.4, .5, 84)
# 32: how many did you see? (the tape runs back: at the end of this file)
[n(11, p, 34, 1.6, 78) for p in (62, 65, 69, 74)]; [hit(38, 35 + k / 6, 40 + 9 * k) for k in range(6)]
# 36: seven of them
walk(36, CH[16:32], 112, 1); play((2, 4), 36, P3, 112, 0, .8); play((6,), 36, P3, 88, 12, .6); play((2, 4), 44, P4, 114, 0, .85); play((6,), 44, P4, 90, 12, .7)
for b in (37, 39, 41, 43, 45, 47, 50): stab(b, CH[16 + b - 36], 118); scratch(b, .3, .5); n(15, 43, b, .5, 118)
quack(47.35, .6); quack(47.75, .5, 270); quack(48.3, .35, 330)
# 52: now your contract
for b, k in ((52, 0), (56, 1)): whoosh(b - .5, b + .05, .35, 600, 6000); paper(b, .22, .5); thud(b + .12, .55); [n(10, p, b + i, .85, 108) for i, p in enumerate((43, 41, 39, 38))]; [n(1, p, b, 3.6, 66 + 12 * k) for p in ((55, 58, 62) if not k else (55, 58, 61, 64))]; scratch(b + 1.7, .4, .6); stab(b + 1.7, GM if not k else (37, 55, 58, 61, 64), 92, .2); [tick(b + i / 2, .12, i % 2) for i in range(8)]
[n(4, p, b, .3, 88) for b, p in ((52.67, 67), (53, 67), (54.67, 69), (55, 70), (56.67, 67), (57, 67), (58.67, 69), (59, 70))]
# 60: you signed it
[n(3, p, b, l, v) for b, p, l, v in ((60.45, 58, .5, 112), (61.1, 57, .5, 112), (61.75, 56, .5, 114), (62.4, 55, 1.3, 118))]; [n(3, p - 7, b, l, v - 20) for b, p, l, v in ((60.45, 58, .5, 112), (61.1, 57, .5, 112), (61.75, 56, .5, 114), (62.4, 55, 1.3, 118))]
# 64: everything twice, so everybody plays in pairs
walk(64, [GM, GM, GM, GM, BB], 112, 1); play((4,), 64, P2, 108, 0, .8, -1, 15); play((4,), 64, P2, 100, 12, .8, -1, 15); play((2,), 64.5, P2, 86, 0, .6, -1, 12); ding(65.7, .10, 2093); ding(66.0, .10, 2093)
scratch(69.05, .16, .6); stab(69, DD, 110, .2); scratch(69.6, .3, .45); ding(69.75, .22); [n(c, p, 70, 1.6, 100) for c in (1, 0, 2) for p in (59, 62, 67, 71)]; n(10, 43, 70, 1.4, 116)
# 72: fine
play((5,), 72, [(67, 0, 2), (65, 2, 1), (62, 3, 4), (58, 7, 1), (55, 8, 3)], 108, 0, .95); n(10, 43, 72, .8, 96); n(10, 38, 74, .8, 96); [hit(38, 75 + k / 6, 50 + 9 * k) for k in range(6)]
# 76: the whole band, in major
walk(76, CJ[:8], 116, 1); play((2, 4), 76, P4, 118, 0, .9, -2, 99, 1); play((6,), 76, P4, 98, 12, .8, -2, 99, 1); play((3,), 76, P4, 100, -12, .8, 0, 99, 1); stab(76, GJ, 122, .4)
quack(83.1, .55); quack(83.5, .4, 280); [n(0, p, b, .14, 90) for b in (84, 84.67) for p in GJ[1:]]; [n(10, p, 84 + i, .7, 112) for i, p in enumerate((43, 38, 43))]; [n(2, p, 85 + i / 3, .28, 112) for i, p in enumerate((67, 71, 74))]; stab(86, GJ, 126, .9); ding(86, .12, 1568)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 0, 96, 50), (1, 48, 92, 64), (2, 59, 104, 46), (3, 57, 116, 40), (4, 11, 96, 80), (5, 71, 122, 86), (6, 73, 88, 74), (9, 40, 122, 64), (10, 32, 127, 62), (11, 12, 80, 72), (15, 47, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/dy-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; x = x[:N]
q = int(32 * BEAT * SR); m = int(2.0 * BEAT * SR); g = x[int(12 * BEAT * SR):int(24 * BEAT * SR)][::-1]; k = np.linspace(0, 1, m) ** 1.4 * (len(g) - 2); i0 = k.astype(int); w = np.sin(np.pi * np.clip(np.arange(m) / m, 0, 1)) ** .4; x[q:q + m] = g[i0] * w[:, None] * .5
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.1)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
