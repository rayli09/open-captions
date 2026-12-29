"""Vivaldi's "Spring" (The Four Seasons, first movement, 1725), three times: as a hymn for a ship in space, as the hold music everybody knows (a small bossa in a small loudspeaker, half as fast), and at 160 when they are free.
It stops in the middle of a tune when the last card says that they can hang up. The gong, the announcer's voice, the snores, breaths, cards, receivers, pillows and the crowd are made from numbers here.
The notes were checked against a score on mutopiaproject.org. Instruments: FluidR3 GM (MIT). Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = .375, 48000, 101; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = [[], []]; x = np.zeros((N + SR * 4, 2)); small = np.zeros_like(x)
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi, k=2: sosfilt(butter(k, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a, axis=0)
def put(a, b, v=1., pan=0., to=None):
    o = x if to is None else to; i = max(0, int(b * BEAT * SR)); a = np.asarray(a); k = min(len(a), len(o) - i); o[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; o[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v, w=1): ev[w].append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev[w].append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v, w=1): ev[w].append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune in quarter notes, the second fiddles under it, and the chords from each strong beat (half a beat after the start)
U1 = [(0, 76), (.5, 80), (1, 80), (1.5, 80), (2, 78), (2.25, 76), (2.5, 83)]; U2 = [(0, 83), (.25, 81), (.5, 80), (1, 80), (1.5, 80), (2, 78), (2.25, 76), (2.5, 83)]; U3 = [(0, 83), (.25, 81), (.5, 80), (1, 81), (1.25, 83), (1.5, 81), (2, 80), (2.5, 78), (3, 75), (3.5, 71)]
W1 = [(0, 76), (.5, 83), (1, 81), (1.25, 80), (1.5, 81), (2, 83), (2.5, 85), (3, 83)]; W3 = [(0, 76), (.5, 85), (1, 83), (2, 81), (2.5, 80), (3, 78), (3.25, 76), (3.5, 78)]
L1 = [(0, 71), (.5, 76), (1, 76), (1.5, 76), (2, 75), (2.25, 73), (2.5, 80)]; L2 = [(0, 80), (.25, 78), (.5, 76), (1, 76), (1.5, 76), (2, 75), (2.25, 73), (2.5, 80)]; L3 = [(0, 80), (.25, 78), (.5, 76), (1, 78), (1.25, 80), (1.5, 78), (2, 76), (2.5, 75), (3, 71), (3.5, 66)]
M1 = [(0, 71), (.5, 80), (1, 78), (1.25, 76), (1.5, 78), (2, 80), (2.5, 81), (3, 80)]; M3 = [(0, 71), (.5, 81), (1, 80), (2, 78), (2.5, 76), (3, 75), (3.25, 73), (3.5, 75)]
UNITS = [(U1, L1, 'EEEE'), (U2, L2, 'EEEE'), (U3, L3, 'EABB'), (W1, M1, 'EbAE'), (W1, M1, 'EbAE'), (W3, M3, 'AEEB')]
Q = dict(E=(40, 64, 68, 71), A=(45, 64, 69, 73), B=(47, 63, 66, 71), b=(47, 63, 66, 69))
def lens(L): return [(s, p, (L[i + 1][0] if i + 1 < len(L) else 4) - s) for i, (s, p) in enumerate(L)]
def tune(chs, at, units, k, v, up=0, short=.92, part=0, w=1, stop=999):       # at: the film beat of the first strong beat; k: film beats in a quarter
    for u, i in enumerate(units):
        for s, p, l in lens(UNITS[i][part]):
            b = at + (u * 4 + s - .5) * k
            if 0 <= b < stop: [n(c, p + up, b, min(l, 1.5) * k * short, v * (1.08 if s % 1 == .5 else .94), w) for c in chs]
def chords(at, units, k):
    for u, i in enumerate(units):
        for j, c in enumerate(UNITS[i][2]): yield at + (u * 4 + j) * k, Q[c]
# 0: a hymn. Horns, strings and drums, half as fast
tune((8, 10), 0, [0], 2, 112, -12, 1.); tune((3,), 0, [0], 2, 96, 0, 1.); tune((3,), 0, [0], 2, 80, 0, 1., 1)
[n(c, p, 0, 6.9, v) for c, p, v in ((13, 52, 90), (13, 59, 84), (13, 64, 76), (14, 28, 112), (14, 40, 112), (12, 52, 76), (12, 59, 70))]; hit(49, 0, 96); [n(11, p, b, .5, v) for p, b, v in ((40, 0, 122), (47, 2, 92), (40, 4, 112), (40, 5, 96), (47, 6, 104), (47, 6.5, 96))]
# 7: the same tune in the loudspeaker. Bossa: guitar, bass, brushes, vibraphone and a flute
H = [1, 2, 3, 4, 5, 0, 1]
tune((0,), 8, H, 2, 96, 0, .8, 0, 0, 59); tune((1,), 24, H[2:], 2, 78, 0, .95, 0, 0, 59)
for b, q in chords(8, H, 2):
    if b >= 59: break
    n(2, q[0], b, .8, 104, 0); n(2, q[0] + 7 if q[0] < 45 else q[0] - 5, b + 1.5, .5, 92, 0); [n(3, p, b + t, .28, v, 0) for t, v in ((0, 74), (1, 66), (1.5, 74)) for p in q[1:] if b + t < 59]; [hit(70, b + t / 2, 54 if t % 2 else 38, 0) for t in range(4) if b + t / 2 < 59]; hit(37, b + (0 if int(b) % 4 == 0 else 1), 62, 0)
hit(37, 7, 66, 0); n(2, 40, 7, .8, 96, 0)
# from the first card on something grows outside the loudspeaker: plucked strings, a drum, then low strings
for b, q in chords(8, H, 2):
    if b < 30 or b >= 59: continue
    g = (b - 30) / 29; [n(5, p, b + t, .25, 60 + 44 * g) for t in (0, 1) for p in (q[1], q[3])]; n(5, q[0], b, .3, 82 + 30 * g); hit(36, b, 48 + 44 * g); hit(36, b + 1, 30 + 44 * g)
    if b >= 41: [n(14, q[0], b + t / 2, .3, 56 + 46 * g) for t in range(4) if b + t / 2 < 59]; [hit(42, b + t / 2, 30 + 34 * g) for t in range(4) if b + t / 2 < 59]
    if b >= 50: [n(13, p, b, 1.9 if b < 57 else .9, 40 + 50 * g) for p in q[1:]]; [hit(38, b + t / 4, 24 + 40 * g) for t in range(8) if b + t / 4 < 59]
# 63: free. Everybody plays
P = [0, 1, 2, 3, 4, 5, 0, 1, 2]; hit(49, 63, 124); hit(57, 63, 112); [n(3, 64 + i * 1 + (i > 3), 62 + i / 9, .1, 70 + 5 * i) for i in range(9)]; [hit(38, 62 + i / 6, 60 + 10 * i) for i in range(6)]
tune((3, 6), 63, P, 1, 118); tune((3,), 63, P, 1, 104, 0, .9, 1); tune((10,), 63, P, 1, 96, 0); tune((4,), 63, P, 1, 74, 12, .5); tune((7,), 75, P[3:], 1, 92, 12)
for b, q in chords(63, P, 1):
    j = int(b - 63); n(2, q[0], b, .42, 122); n(2, q[0] + 12, b + .5, .3, 92); n(14, q[0], b, .45, 108); n(14, q[0] + 12, b + .5, .3, 86); [n(13, p, b, .95, 78) for p in q[1:]]; [n(8, p, b + .5, .3, 88) for p in q[1:]]
    hit(36, b, 112); hit(38, b + .5, 92); hit(42, b, 60); hit(46, b + .5, 62); hit(54, b + .5, 66); [hit(42, b + .25 + t / 2, 42) for t in (0, 1)]
    if j % 12 == 0 and j: hit(49, b, 112)
    if j % 12 == 11: [hit(45 - t, b + t / 4, 92 + 6 * t) for t in range(4)]
    if j % 4 == 0: n(11, 40, b, .4, 108)
for b, l in ((99, .4), (100, .9)): hit(49, b, 122); hit(36, b, 118); n(11, 40, b, .5, 124); [n(c, p, b, l, 116) for c in (3, 8, 10, 13) for p in (64, 68, 71, 76)]; [n(c, p, b, l, 120) for c, p in ((2, 40), (14, 28), (14, 40))]
def instruments(e, name):
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    prog = ((0, 11, 118, 64), (1, 73, 96, 64), (2, 32, 112, 64), (3, 24, 104, 64)) if name == 'small' else ((2, 32, 112, 64), (3, 48, 108, 46), (4, 9, 74, 92), (5, 45, 112, 74), (6, 40, 100, 60), (7, 72, 92, 90), (8, 61, 88, 76), (10, 56, 86, 82), (11, 47, 116, 64), (12, 19, 84, 64), (13, 49, 84, 64), (14, 43, 104, 74))
    for ch, p, vol, pan in prog: t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=20 if name == 'small' else 46))
    now = 0
    for s, ch, p, v, on in sorted(e, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    f = f'/tmp/pa-{name}'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- what you see also makes a noise
def whoosh(b0, b1, v=.5, lo=250, hi=5200, pan=0.):
    s = (b1 - b0) * BEAT + .3; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .3), 0, 1); o = np.zeros(len(t))
    for i in range(8): c = lo * (hi / lo) ** (i / 7); o += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 7) * 4) ** 2)
    put(o * k ** 2 * np.where(t > s - .3, np.exp(-(t - s + .3) * 16), 1), b0, v, pan)
def knock(b, v=.5, f=420, pan=0.): t = T(.16); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 55) + .6 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90) + F(R.standard_normal(len(t)), 900, 5000) * np.exp(-t * 160) * .5, b, v, pan)
def thud(b, v=1., pan=0.): t = T(.45); put(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 22) + 52) / SR) * np.exp(-t * 13) + F(R.standard_normal(len(t)), 150, 1600) * np.exp(-t * 26) * .9, b, v, pan)
def paper(b, l=.3, v=.4): t = T(l); e = np.sin(np.pi * np.clip(t / l, 0, 1)) ** .7; g = .4 + .6 * np.abs(F(R.standard_normal(len(t)), 8, 40)) / .06; put(F(R.standard_normal(len(t)), 1200, 9000) * e * np.clip(g, 0, 2.2), b, v)
def gong(b, v=.3):
    for i, f in enumerate((659.3, 523.3, 392.)): t = T(1.1); put(sum(a * np.sin(2 * np.pi * f * h * t) * np.exp(-t * (3 + 2 * h)) for h, a in ((1, 1), (2, .4), (3, .22), (4.1, .1))) * np.minimum(1, t * 300), b + i * .5, v, to=small)
def voice(f, shape, t):                                    # a throat: a buzz through three resonances
    s = 2 * ((np.cumsum(f) / SR) % 1) - 1; return sum(F(s, c * .86, c * 1.16) * a for c, a in shape)
AH, EH, OH, MM = ((750, 1), (1200, .7), (2600, .25)), ((560, 1), (1850, .7), (2600, .35)), ((480, 1), (820, .7), (2500, .12)), ((280, 1), (900, .15), (2200, .05))
def speak(b0, syl, v=.5, step=.42):                         # the announcer through a loudspeaker: not words, only their tune
    for i, (p, sh, l) in enumerate(syl):
        t = T(l * BEAT); f = 225 * 2 ** (p / 12) * (1 + .012 * np.sin(2 * np.pi * 5.5 * t)) * (1 - .06 * t / t[-1]); put(voice(f, sh, t) * np.sin(np.pi * np.clip(t / t[-1], 0, 1)) ** .45, b0 + i * step, v, to=small)
def snore(b, v=.12, pan=0.):
    t = T(.62); g = .5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t)); put(F(R.standard_normal(len(t)) * g, 160, 900) * np.sin(np.pi * t / .62) ** 1.5, b, v * 2.2, pan); u = T(.4); put(F(R.standard_normal(len(u)), 900, 2600) * np.sin(np.pi * u / .4) ** 2, b + 1.9, v * .6, pan)
def gasp(b, v=.4, m=1):
    for i in range(m): t = T(.34); put(F(R.standard_normal(len(t)), 700 + 90 * i, 2600 + 200 * i) * (t / .34) ** 1.4 * np.where(t > .3, (.34 - t) / .04, 1), b + R.uniform(0, .25) * (m > 1), v * (1.4 / m ** .5), R.uniform(-.6, .6) * (m > 1)); u = T(.3); put(voice(R.uniform(270, 520) * (1 + .5 * u), EH if i % 2 else AH, u) * np.exp(-u * 9) * np.minimum(1, u * 60), b + .85, v * .5 / m ** .5, R.uniform(-.6, .6) * (m > 1))
def crowd(b0, b1, v):                                      # sixty throats that shout "yeah"
    for i in range(60): l = R.uniform(.5, 1.3); t = T(l); f0 = R.choice([170, 220, 300, 360, 440]) * R.uniform(.9, 1.1); f = f0 * (1 + .35 * np.sin(np.pi * np.clip(t / l * 1.1, 0, 1))); b = b0 + (0 if i < 24 else R.uniform(0, b1 - b0)) + R.uniform(0, .2); put(voice(f, (EH, AH, OH)[i % 3], t) * np.minimum(1, t * 25) * np.minimum(1, (l - t) * 5) * (1 - .5 * (b - b0) / (b1 - b0)), b, v / 6, R.uniform(-.9, .9))
def receiver(b, v=.3, pan=0.): t = T(.12); put((np.sin(2 * np.pi * 610 * t) + .7 * np.sin(2 * np.pi * 1330 * t)) * np.exp(-t * 60) + F(R.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 150), b, v, pan)
t = T(7 * BEAT); put(F(R.standard_normal(len(t)), 40, 130, 1) * np.minimum(1, t * 2) * 1.2, 0, 1.); whoosh(5.9, 7, .4)
gong(7.1, .20); speak(8.6, [(4, OH, .42), (2, AH, .5), (0, EH, .4)], .8); speak(9.95, [(2, MM, .3), (5, OH, .5), (1, AH, .4), (0, OH, .4), (-3, OH, .75)], .8, .5)
speak(15.5, [(2, OH, .38), (0, AH, .38), (4, AH, .38), (2, EH, .38), (5, OH, .38), (3, EH, .38), (4, AH, .38), (2, EH, .38), (0, EH, .38), (-3, AH, .75)], .7, .45)
[snore(b, v, p) for b, v, p in ((15.6, .16, -.5), (18, .13, .5), (20, .10, 0), (21.3, .22, -.1), (24, .20, -.1), (26.2, .18, .2), (31, .10, .4), (42, .10, -.5), (51.4, .12, .1))]
for b in (15, 21, 26, 30, 41, 51): whoosh(b - .5, b, .16)
for b0, s in ((30, .9), (41, .9), (51, 1.1)): whoosh(b0 + .1, b0 + s, .26, 400, 3000, .3); paper(b0 + 1.2, .22, .32)
for b in (38, 48, 56): paper(b, .16, .30); whoosh(b - .4, b, .24)
gasp(33, .30); knock(34.95, .4, 330, -.2); put(F(R.standard_normal(int(.05 * SR)), 1000, 7000) * np.exp(-T(.05) * 80), 34.9, .5, -.2); gasp(36, .5)
gasp(43.4, .3); [gasp(44.1 + i * .28, .34) for i in range(4)]; gasp(54, .36)
receiver(59.02, .55); [receiver(59.5 + i * .16 + R.uniform(0, .08), .10, R.uniform(-.7, .7)) for i in range(9)]; gasp(61.7, .7, 7)
crowd(63.05, 71.5, .7); [whoosh(63.1 + i * .3, 64.2 + i * .3, .14, 500, 4200, R.uniform(-.8, .8)) for i in range(6)]
[thud(b, v, p) for b, v, p in ((65.4, .4, -.5), (67.6, .4, .5), (69.9, .4, 0))]; crowd(72.2, 83, .34)
speak(72.8, [(2, AH, .4), (3, OH, .4), (1, OH, .4), (0, OH, .5), (-3, MM, .75)], .8, .5); speak(78.4, [(0, OH, .4), (-1, OH, .4), (-2, EH, .3), (0, EH, .3), (-2, OH, .4), (-5, MM, .7)], .8, .38)
whoosh(80.6, 81.5, .4, 300, 4200, .5); thud(81.5, 1.5, .15); whoosh(83.3, 84, .3); w = T(6 * BEAT); put(F(R.standard_normal(len(w)), 60, 700) * np.exp(-w * 1.1) * np.minimum(1, w * 9), 84, .8); whoosh(90.4, 91, .3)
y = instruments(ev[1], 'big')[:len(x)]; x[:len(y)] += y * 1.0
s = instruments(ev[0], 'small')[:len(small)]; cut = int(59 * BEAT * SR); s[cut:] = 0; small[:len(s)] += s * 1.5
# the loudspeaker: one narrow channel that bends when it is loud, and a big room behind it
m = small.mean(1); m = F(m, 330, 3300, 3); m = np.tanh(m * 2.6) / 2.2; m = F(m, 300, 4200, 2); room = np.stack([sum(np.concatenate([np.zeros(int(d * SR)), m])[:len(m)] * g for d, g in zip(ds, (.34, .26, .2, .15, .1))) for ds in ((.031, .057, .089, .131, .19), (.037, .063, .097, .143, .21))], 1); x += np.stack([m, m], 1) * .95 + room * .7
# when she speaks the party steps back a little
def duck(b0, b1, g): i, j, r = int(b0 * BEAT * SR), int(b1 * BEAT * SR), int(.08 * SR); e = np.ones(len(x)); e[i:j] = g; k = np.ones(r) / r; return np.convolve(e, k, 'same')[:, None]
x = x[:N]; x *= duck(72, 84, .74)[:N] if len(x) <= N else 1
import json; X = np.sqrt((x ** 2).mean()); x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.25)) * .92; f = int(.35 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
