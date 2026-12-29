"""The Surprise Symphony (Haydn, no. 94, second movement, 1791). The heap is on tiptoe, and every answer is the loud chord. For the cat there is no chord at all.
The shredder, the paper and the thumps are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = .34, 48000, 113; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def snore(b, v=.12, pan=0.):
    t = T(.62); g = .5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t)); put(F(R.standard_normal(len(t)) * g, 160, 900) * np.sin(np.pi * t / .62) ** 1.5, b, v * 2.2, pan); u = T(.4); put(F(R.standard_normal(len(u)), 900, 2600) * np.sin(np.pi * u / .4) ** 2, b + 1.9, v * .6, pan)
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune, in halves of a beat. (note, start, length)
A = [(60, 0, 1), (60, 1, 1), (64, 2, 1), (64, 3, 1), (67, 4, 1), (67, 5, 1), (64, 6, 2), (65, 8, 1), (65, 9, 1), (62, 10, 1), (62, 11, 1), (59, 12, 1), (59, 13, 1), (55, 14, 2)]
Z = [(60, 0, 1), (60, 1, 1), (64, 2, 1), (64, 3, 1), (67, 4, 1), (67, 5, 1), (64, 6, 2), (72, 8, 1), (72, 9, 1), (66, 10, 1), (66, 11, 1), (67, 12, 1)]
CA, CZ = [(48, 52, 55), (48, 52, 55), (43, 53, 59), (43, 50, 55)], [(48, 52, 55), (48, 52, 55), (45, 48, 54), (43, 47, 50)]     # a chord for every two beats
def play(chs, at, L, v, up=0, short=.5, grow=0): [n(c, p + up, at + s / 2, l / 2 * short, v + grow * s / 16) for p, s, l in L for c in chs]
def under(at, C, v, up=0, busy=0, end=8):
    for i, q in enumerate(C):
        for k in range(2):
            b = at + i * 2 + k
            if b - at < end: n(10, q[0] - 12 * (q[0] > 45) + up, b, .4, v + 14); [n(0, p + up, b + .5, .25, v) for p in q[1:]]; busy and [n(1, p + up, b + j / 4, .2, v * .8) for j in range(4) for p in q[1:]]
def bang(b, l=.8, v=124, root=43): [n(c, p, b, l, v) for c, ps in ((1, (55, 59, 62, 67, 71, 74, 79)), (2, (67, 71, 74)), (3, (62, 67)), (4, (55, 59, 62)), (11, (43, 50)), (10, (31, 43)), (5, (43,))) for p in ps]; hit(49, b, v); hit(57, b, 90); hit(36, b, 127); hit(38, b, 90)
def tutti(at, L, C, v=104, end=8): play((2, 1), at, L, v, 12, .8); play((6, 12), at, L, v - 14, 24, .5); play((4,), at, L, v - 14, 0, .8); under(at, C, v - 22, 0, 1, end); [hit(36, at + b, 100) or hit(38, at + b + .5, 72) or [hit(42, at + b + k / 4, 44) for k in range(4)] for b in range(end)]; [n(11, C[b // 2][0], at + b, .4, v - 6) for b in range(end)]
# 0: the shredder eats. on tiptoe
play((0,), 0, A, 96); under(0, CA, 62); play((0, 8), 8, Z, 100); under(8, CZ, 70, 0, 0, 7); [hit(37, b, 44) for b in range(16)]; play((8,), 0, A, 70, -12, .4); [n(5, 43, 12 + k / 4, .2, 30 + 6 * k) for k in range(12)]; bang(15)
# 16: the heap
play((6, 0), 16, Z, 92, 12); under(16, CZ, 66, 0, 0, 7); [hit(42, 16 + k / 4, 30 + k) for k in range(28)]; bang(23, .8, 112)
# 24: the first question. quiet, quiet, quiet
play((0,), 24, A, 84); under(24, CA, 54); play((0, 7), 32, Z, 92); under(32, CZ, 60, 0, 0, 7); [n(5, 43, 37 + k / 4, .2, 22 + 5 * k) for k in range(8)]; bang(39, 1.2, 127); tutti(40, [(p, s, l) for p, s, l in Z if s < 6], CA[:2], 96, 3)
# 43: the second
[n(5, p, b, .4, 84) for p, b in ((43, 43), (43, 43.5), (48, 44))]; play((8, 0), 45, Z, 104, -12); under(45, CZ, 74, 0, 0, 7); play((6,), 45, Z, 74, 12, .4); [hit(37, 45 + b, 60) for b in range(7)]; bang(52, 1.2, 127); tutti(53, [(p, s, l) for p, s, l in Z if s < 6], CA[:2], 98, 3)
# 56: the third, with everybody pushing
play((14, 7), 56, Z, 100, 12, .5); play((0,), 56, Z, 104); under(56, CZ, 82, 0, 1, 7); [hit(42, 56 + k / 4, 52) for k in range(28)]; [hit(36, 56 + b, 92) for b in range(7)]; bang(63, 1.2, 127); tutti(64, [(p, s, l) for p, s, l in Z if s < 6], CA[:2], 102, 3)
# 67: three at once
[n(c, p, 67 + i / 4, .22, 84 + 2 * i) for c in (1, 6) for i, p in enumerate((60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 77, 76, 74, 72, 71, 72, 74, 76))]; [n(10, p, 67 + b, .5, 104) for b, p in enumerate((36, 40, 41, 43, 43))]; [hit(36, 67 + b, 100) or hit(38, 67.5 + b, 76) for b in range(5)]
for b, up in ((72, 0), (73, 2), (74, 5)): [n(c, p + up, b, .5, 124) for c, ps in ((1, (60, 64, 67, 72)), (2, (67, 72, 76)), (4, (55, 60)), (11, (36, 48)), (10, (36,))) for p in ps]; hit(49, b, 118); hit(36, b, 126); hit(38, b, 100)
[n(c, p, 75 + i / 2, .35, 112) for c in (1, 2) for i, p in enumerate((79, 77, 76, 74, 72))]; [n(10, p, 75 + i / 2, .35, 112) for i, p in enumerate((43, 43, 43, 43, 36))]; hit(38, 77, 110); hit(36, 77, 120)
# 78: something else is in there. No chord this time: a muted trumpet
play((8,), 80, Z, 108, -12, .7); under(80, CZ, 58, 0, 0, 7); [hit(37, 80 + b, 40) for b in range(7)]; [n(0, p, 78 + i / 2, .3, 70) for i, p in enumerate((48, 52, 55, 52))]
n(13, 67, 87, .5, 104); n(13, 71, 87.3, 1.5, 112); n(13, 70, 88.7, .4, 90); n(13, 69, 89, .3, 70); [n(12, p, 90 + i / 4, .4, 74) for i, p in enumerate((84, 88, 91, 96))]
# 92: everything goes back
tutti(92, A, CA, 112); [n(c, p, 92 + i / 4, .22, 88) for c in (6,) for i, p in enumerate((72, 74, 76, 77, 79, 81, 83, 84) * 4)]; bang(100, .9, 124)
# 101: the name
tutti(101, Z, CZ, 106, 7); bang(108, .6, 118); [n(c, p, 109 + i / 2, .4, 112) for c in (1, 2) for i, p in enumerate((71, 74, 77, 74))]; [n(10, 43, 109 + i / 2, .4, 108) for i in range(4)]
[n(c, p, 111, 1.2, 124) for c, ps in ((1, (60, 64, 67, 72, 76)), (2, (67, 72, 76)), (3, (64, 72)), (4, (55, 60)), (11, (36, 48)), (10, (24, 36)), (5, (36, 48)), (6, (84,)))  for p in ps]; hit(49, 111, 124); hit(36, 111, 127)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 45, 116, 58), (1, 48, 100, 64), (2, 56, 96, 44), (3, 57, 96, 84), (4, 60, 92, 54), (5, 47, 118, 66), (6, 73, 96, 78), (7, 68, 108, 50), (8, 70, 110, 74), (10, 32, 118, 62), (11, 58, 100, 70), (12, 14, 96, 80), (13, 59, 112, 60), (14, 40, 92, 48)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/wh-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- what you see also makes a noise: a motor that works harder with paper in it, strips that rustle, and a page that is whole
IN = [(-1.2, 6.2), (4.4, 4.2), (8, 3.6), (11.1, 2.3), (12.2, 1.9), (13.0, 1.7), (13.6, 1.5), (14.0, 1.4)]
t = T(16 * BEAT + .5); load = sum(np.clip(np.minimum((t / BEAT - a) * 2, (a + d - t / BEAT) * 2), 0, 1) for a, d in IN); f0 = 96 - 9 * np.clip(load, 0, 2); ph = np.cumsum(f0) / SR * 2 * np.pi; motor = np.tanh(1.6 * (np.sin(ph) + .5 * np.sin(2 * ph + 1) + .35 * np.sin(5 * ph))) * .5; motor = F(motor, 70, 1800) * np.clip((t[-1] - t) / .5, 0, 1) * np.clip(t / .1, 0, 1); put(motor, 0, .11, .25)
put(F(R.standard_normal(len(t)), 1400, 7000) * np.clip(load, 0, 1.6) * (.7 + .3 * np.sin(2 * np.pi * 31 * t)) * np.clip((t[-1] - t) / .4, 0, 1), 0, .10, .25)
def rustle(a, b, k, v, lo=2200, hi=9000): [put(F(R.standard_normal(int(SR * .05)), lo, hi) * np.exp(-T(.05) * R.uniform(50, 110)), R.uniform(a, b), v * R.uniform(.4, 1), R.uniform(-.6, .7)) for _ in range(k)]
rustle(16.4, 22.6, 260, .16); rustle(26, 39, 170, .20); rustle(45, 52, 160, .20); rustle(58, 63, 160, .20); rustle(68.5, 74, 380, .16); rustle(80.5, 87, 170, .20); rustle(92.4, 98.5, 500, .13)
for b in (23, 39, 52, 63, 72, 73, 74): thud(b, 1.1)
thud(87, .5); rustle(105.0, 105.4, 6, .3)
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; g = np.ones(N); g[int(75 * BEAT * SR):] = 1.0; x = x[:N]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.1)) * .92; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
