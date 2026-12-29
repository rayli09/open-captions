"""For He's a Jolly Good Fellow (the French Malbrough, 18th century). While they wait it goes on tiptoe and in minor, and every piece in the hall has its own instrument. A pigeon jumps three times, there is a yes,
and then a band plays it in major while everybody leaves. Lamps, stone on stone, wings and steps are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 1 / 3, 48000, 116; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
# ---- the tune, in eighths, three to a beat. Each line has eight beats and a pickup
A1 = [(64, -1, 1), (64, 0, 2), (64, 2, 1), (64, 3, 1), (62, 4, 1), (64, 5, 1), (65, 6, 3), (64, 9, 2), (64, 11, 1), (62, 12, 2), (62, 14, 1), (62, 15, 1), (60, 16, 1), (62, 17, 1), (64, 18, 3), (60, 21, 2)]
A2 = [(60, -1, 1), (64, 0, 2), (64, 2, 1), (64, 3, 1), (62, 4, 1), (64, 5, 1), (65, 6, 3), (69, 9, 2), (69, 11, 1), (67, 12, 2), (67, 14, 1), (65, 15, 2), (62, 17, 1), (60, 18, 5)]
B1 = [(64, -1, 1), (67, 0, 2), (67, 2, 1), (69, 3, 2), (69, 5, 1), (67, 6, 5), (64, 11, 1), (67, 12, 2), (67, 14, 1), (69, 15, 2), (69, 17, 1), (67, 18, 3), (65, 21, 2)]
DARK = {64: 63, 69: 68, 71: 70}                              # the same tune in minor
def line(chs, at, L, v, up=0, short=.8, minor=0, stop=999): [n(c, (DARK.get(p, p) if minor else p) + up, at + s / 3, l / 3 * short, v * (1.12 if s % 3 == 0 else .9)) for p, s, l in L if at + s / 3 < stop for c in chs]
K = 0                                                       # C
# 0 bassoon, 1 plucked strings, 2 tuba, 3 clarinet, 4 celesta, 5 piccolo, 6 contrabass, 7 xylophone, 8 trumpets, 10 trombones, 11 strings, 12 oboe, 13 accordion, 14 bass clarinet for the bones
[n(6, 36, b, .5, 80) for b in (2, 4, 6, 8)]; [n(1, p, b, .3, 62) for b in (3, 5, 7, 9) for p in (51, 55)]; line((4,), 2, A2[:9], 74, 12, .7, 1)
WHO = [((0,), 10, A1, 116, -12), ((5,), 18, A2, 84, 12), ((14, 0), 26, B1, 108, -24), ((2,), 34, A1, 122, -24), ((3,), 42, A2, 106, 12), ((12,), 50, B1, 112, 12)]
MIN = dict(c=(36, 51, 55, 60), g=(43, 50, 53, 59), f=(41, 53, 56, 60)); H = ["cccgggcc", "ccffggcc", "cfccfccg"]
for j, (chs, at, L, v, up) in enumerate(WHO):
    line(chs, at, L, v, up, .72, 1); hits = H[(0, 1, 2)[j % 3]]
    for b in range(8):
        q = MIN[hits[b]]; n(6, q[0], at + b, .4, 92 + 3 * j); [n(1, p, at + b + 2 / 3, .2, 60 + 4 * j) for p in q[1:]]; j > 1 and hit(42, at + b + 2 / 3, 30 + 4 * j); j > 2 and hit(76, at + b, 40 + 4 * j); j > 3 and [n(11, p, at + b, .9, 34 + 4 * j) for p in q[1:]]
# the bones: xylophone, the whole orchestra under it
line((7, 1), 58, A1, 122, 12, .6, 1); line((14, 0), 58, A1, 104, -12, .7, 1)
for b in range(8): q = MIN[H[0][b]]; n(6, q[0], 58 + b, .45, 112); n(2, q[0], 58 + b, .4, 96); [n(11, p, 58 + b, .95, 66 + 3 * b) for p in q[1:]]; [n(10, p - 12, 58 + b, .5, 62 + 4 * b) for p in q[1:]]; hit(36, 58 + b, 88); hit(42, 58 + b + 2 / 3, 60)
hit(49, 58, 96); n(10, 43, 66, 2.6, 84); n(10, 53, 66, 2.6, 80); n(11, 59, 66, 2.6, 80); n(7, 79, 66, .3, 100); [hit(38, 66 + t / 6, 24 + 3 * t) for t in range(12)]
# 70: the pigeon. 72.2, 73.2, 74.2 are its jumps, 75.2 the button
[n(1, p, b, .2, v) for p, b, v in ((67, 72.2, 92), (69, 73.2, 100), (71, 74.2, 110))]; [n(4, p + 12, b, .2, 84) for p, b in ((67, 72.2), (69, 73.2), (71, 74.2))]
# the yes
[n(c, p, 75.25, 1.2, 112) for c, p in ((4, 84), (4, 88), (11, 60), (11, 64), (11, 67), (6, 36))]; [n(4, 72 + p, 76 + i / 6, .4, 74 + 2 * i) for i, p in enumerate((0, 4, 7, 12, 16, 19, 24, 28, 31, 36))]; [hit(38, 77 + t / 6, 30 + 7 * t) for t in range(12)]; hit(49, 79, 122); hit(57, 79, 96)
MAJ = dict(C=(36, 52, 55, 60), G=(43, 50, 53, 59), F=(41, 53, 57, 60)); HM = ["CCCGGGCC", "CCFFGGCC", "CFCCFCCG"]
[n(c, p, 79, .8, 116) for c, p in ((8, 72), (8, 76), (10, 48), (10, 55), (2, 36), (11, 60), (11, 64))]; [n(8, p + 12, 80 + i / 3, .25, 104) for i, p in enumerate((55, 55, 55, 60, 60, 60, 62, 62, 62))]; [n(2, p, 80 + i, .5, 116) for i, p in enumerate((36, 43, 36, 43))]; [hit(36, 80 + i, 108) or hit(38, 80 + i + 2 / 3, 88) for i in range(4)]; [n(13, p, 80 + i + t, .24, 84) for i in range(4) for t in (1 / 3, 2 / 3) for p in (55, 60, 64)]
for j, (at, L, h) in enumerate(((84, A1, 0), (92, A2, 1), (100, B1, 2))):
    soft = j == 2; line((8, 3) if not soft else (3, 12), at, L, 118 if not soft else 98, 12); line((5, 4), at, L, 88, 24, .7); line((11,), at, L, 92, 12, .9); soft or line((10,), at, L, 90, 0)
    for b in range(8):
        if at + b >= 107: break
        q = MAJ[HM[h][b]]; g = .72 if soft else 1; n(2, q[0], at + b, .5, 122 * g); n(2, q[0] + (7 if q[0] < 40 else -5), at + b + 2 / 3, .28, 96 * g); [n(13, p, at + b + t, .24, 86 * g) for t in (1 / 3, 2 / 3) for p in q[1:]]; [n(11, p + 12, at + b, .95, 60 * g) for p in q[1:]]; hit(36, at + b, 110 * g); hit(38, at + b + 2 / 3, 88 * g); hit(42, at + b, 62 * g); hit(42, at + b + 1 / 3, 60 * g); hit(54, at + b + 2 / 3, 72 * g)
    hit(49, at, 104 if not soft else 60)
# 107: night again, and the last line once more
hit(49, 107, 116); line((8, 5, 11), 107, [(p, s, l) for p, s, l in A2 if s < 0] , 100, 12); [n(c, p + 12, 107 + s / 3, l / 3 * .85, 112) for c in (8, 11, 3) for p, s, l in [(67, 0, 2), (67, 2, 1), (65, 3, 2), (62, 5, 1), (60, 6, 5)]]
for b, h in ((107, "G"), (108, "G"), (109, "C"), (110, "C")): q = MAJ[h]; n(2, q[0], b, .6, 118); [n(13, p, b + t, .24, 84) for t in (1 / 3, 2 / 3) for p in q[1:]]; [n(10, p, b, .8, 88) for p in q[1:]]; hit(36, b, 104); hit(38, b + 2 / 3, 80)
[n(4, p, 111.5 + i / 3, .5, 84) for i, p in enumerate((84, 88, 91, 96))]; hit(49, 114, 120); hit(36, 114, 118); [n(c, p, 114, .9, 118) for c, p in ((2, 36), (10, 48), (10, 55), (8, 72), (8, 76), (11, 60), (11, 67), (13, 64), (4, 96), (5, 84))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 70, 118, 58), (1, 45, 112, 78), (2, 58, 108, 64), (3, 71, 100, 50), (4, 8, 104, 72), (5, 72, 84, 90), (6, 32, 118, 60), (7, 13, 108, 74), (8, 56, 90, 46), (10, 57, 92, 80), (11, 48, 86, 64), (12, 68, 98, 82), (13, 21, 70, 40), (14, 70, 96, 70)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/fi-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- what you see also makes a noise
def lamp(b, v=.5): knock(b, v, 1500); knock(b + .12, v * .5, 420)
def coo(b, v=.3): t = T(.42); put(np.sin(2 * np.pi * np.cumsum(410 + 60 * np.sin(np.pi * t / .42) + 14 * np.sin(2 * np.pi * 24 * t)) / SR) * np.sin(np.pi * t / .42) ** 1.5, b, v, .2)
def flap(b, k=4, v=.2): [whoosh(b + i * .13 - .05, b + i * .13 + .05, v, 500, 2600, .1) for i in range(k)]
lamp(1.0, .7)
for b in (10, 18, 26, 34, 42, 50, 58): lamp(b + .05, .5); whoosh(b - .4, b + .05, .16)
coo(51.2); coo(54.4, .25); [knock(59.5 + i * .16, .25 - .02 * i, 700 + 180 * (i % 3)) for i in range(7)]            # bones
for b in (72.2, 73.2, 74.2): flap(b)
knock(73.05, .5, 520); knock(74.05, .5, 560); thud(75.2, 1.4); knock(75.2, .8, 900); lamp(75.5, .8); whoosh(75.4, 77.4, .3, 300, 3000)
for b in range(79 + 5, 100): thud(b + .82 - .0, .55); knock(b + .82, .24, 240 + 60 * (b % 2), -.2)
[knock(84 + i * .5, .16, 900 + 200 * (i % 3), -.6) for i in range(32)]
t = T(5.2); put(F(R.standard_normal(len(t)), 900, 3200) * (.5 + .5 * np.sin(2 * np.pi * .55 * t)) ** 2, 84, .09, .5)                                       # skates on stone
for b in range(100, 107): knock(b + .8, .4, 520); 
flap(100.0, 3, .1); coo(104.6); lamp(107, .7)
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; g = np.ones(N); g[:int(58 * BEAT * SR)] = 1.2; g[int(79 * BEAT * SR):] = 1.5; x = x[:N] * np.convolve(g, np.ones(4800) / 4800, 'same')[:, None]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)) * .92; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
