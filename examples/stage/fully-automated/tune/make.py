"""She'll Be Coming Round the Mountain (traditional), first from a small loudspeaker, then by everybody in the workshop, then by a car that means it.
Thunder, plank, snoring, engine and horn are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 12 / 30, 48000, 87; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
# ---- the tune: (note, beat, length). In G
TUNE = [(62, -1, .5), (64, -.5, .5)] + [(67, i / 2, .5) for i in range(4)] + [(64, 2, .5), (62, 2.5, .5), (59, 3, .5), (62, 3.5, .5), (67, 4, 2.6), (67, 7, .5), (69, 7.5, .5)] + [(71, 8 + i / 2, .5) for i in range(4)] + [(74, 10, .5), (71, 10.5, .5), (69, 11, .5), (67, 11.5, .5), (69, 12, 2.6), (74, 15, .5), (72, 15.5, .5)] + [(71, 16 + i / 2, .5) for i in range(4)] + [(69, 18, .5), (67, 18.5, .5), (67, 19, .5), (67, 19.5, .5)] + [(64, 20 + i / 2, .5) for i in range(4)] + [(69, 22, .5), (67, 22.5, .5), (67, 23, .5), (67, 23.5, .5)] + [(66, 24 + i / 2, .5) for i in range(4)] + [(64, 26, .5), (62, 26.5, .5), (64, 27, .5), (66, 27.5, .5), (67, 28, 3)]
G, D, C = (43, 59, 62, 67), (38, 57, 60, 66), (36, 60, 64, 67); CH = [G] * 12 + [D] * 4 + [G] * 4 + [C] * 4 + [D] * 4 + [G] * 4
def play(chs, at, v, up=0, lo=-9, hi=99, short=.82): [n(c, p + up, at + s, l * short, v) for p, s, l in TUNE if lo <= s < hi for c in chs]
def band(at, cs, v=1., banjo=1, drums=1, piano=1):
    for i, c in enumerate(cs):
        b = at + i; n(10, c[0] if i % 2 == 0 else c[0] + (7 if c is not C else -5), b, .55, 118 * v)
        if banjo: [n(1, p + 12 * (k % 2), b + k / 4, .3, (104 if k % 2 == 0 else 88) * v) for k, p in enumerate((c[1], c[3], c[2], c[3]))]
        if piano: [n(0, p, b + .5, .16, 96 * v) for p in c[1:]]
        if drums: hit(36, b, 104 * v); hit(38, b + .5, 96 * v); [hit(69, b + k / 4, (74 if k % 2 else 58) * v) for k in range(4)]; i % 8 == 7 and [hit(38, b + k / 4, 80 + 10 * k) for k in range(4)]
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def boing(b, v=.4, f=170, l=.5): t = T(l); put(np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * t / l) * (1 + .16 * np.sin(2 * np.pi * 19 * t))) / SR) * np.exp(-t * 6) + .4 * np.sin(2 * np.pi * np.cumsum(f * 2.7 * (1 + .1 * np.sin(2 * np.pi * 19 * t))) / SR) * np.exp(-t * 11), b, v, -.4)
def thunder(b, v=.5, l=1.5): t = T(l); w = F(R.standard_normal(len(t)), 70, 900) * (.55 + .45 * np.sin(2 * np.pi * 9 * t + 2 * np.sin(5 * t))); put(np.tanh(w * 5) * np.minimum(1, t * 30) * np.exp(-t * 2.6), b, v, -.3)
def drip(b, v=.25, f=900, pan=0.): t = T(.12); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 6 * t)) / SR) * np.exp(-t * 38), b, v, pan)
def toot(b, l=.22, v=.3): t = T(l); put(np.tanh(sum(np.sin(2 * np.pi * f * k * t) / k for f in (392, 494) for k in (1, 2, 3, 4))) * np.minimum(1, np.minimum(t * 90, (l - t) * 40)), b, v)
def motor(b0, b1, f0, f1, v=.2): s = (b1 - b0) * BEAT; t = T(s); f = f0 + (f1 - f0) * (t / s) ** 1.3; ph = np.cumsum(f) / SR; put(F(np.tanh((np.exp(-(ph % 1) * 7) - .15) * 3 + R.standard_normal(len(t)) * .12), 60, 1500) * np.minimum(1, np.minimum(t * 20, (s - t) * 12)), b0, v)
def snore(b, v=.3): t = T(.62); put(F(R.standard_normal(len(t)), 180, 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 31 * t))) * np.sin(np.pi * t / .62) ** 1.4, b, v, .3)
# 0: a small loudspeaker in a dashboard (squeezed at the end of this file)
band(0, CH[:12], .9, 1, 1, 1); play((4,), 0, 112, 0, -1, 7); play((3,), 0, 96, 12, -1, 7); play((4,), 0, 112, 0, 7, 11); play((3,), 0, 100, 12, 7, 11)
whoosh(8.7, 12, .5); hit(49, 12, 100)
# 12: the whole workshop plays
band(12, CH); play((3,), 12, 116, 12); play((4,), 12, 96, 0); play((5,), 12, 84, 12, 8, 24); [n(6, p, 12 + b, 1.8, 74) for b in range(0, 32, 2) for p in CH[b][1:]]
for b in (20, 24, 28, 32, 36, 40): whoosh(b - .45, b, .22, 500, 6000)
[knock(20.1 + i * .75, .26, 260) for i in range(5)]; [drip(24.4 + i * .23, .3, 700 + 130 * (i * 5 % 7), .2) for i in range(15)]; thunder(28.4, .75, .9); thunder(29.9, .75, .9); [(boing(b, .55), thud(b, .7)) for b in (32.9, 34.9)]; snore(36.4, .75); snore(38.2, .75); ding(42.6, .16, 1318)
# 44: nobody at the crank
band(44, CH[:3] + [G]); play((3,), 44, 116, 12, 0, 3.6); play((4,), 44, 96, 0, 0, 3.6); [knock(46.6 + 1.15 * (1 - (1 - k / 16) ** .6), .4, 700) for k in range(16)]
t = T(1.15 * BEAT); put(np.sin(2 * np.pi * np.cumsum(1700 * (1 - .72 * (t / t[-1]) ** 1.4)) / SR) * np.minimum(1, t * 30), 46.6, .26)
thud(47.75, 1.5); boing(47.78, .7, 120, .9); hit(49, 47.75, 122); hit(36, 47.75, 127); [n(0, p, 47.75, .5, 118) for p in (36, 37, 42, 43, 49)]; [thud(47.95 + i * .27, .55 - .05 * i, (-1) ** i * .5) for i in range(6)]; t = T(1.6); put(np.sin(2 * np.pi * 7.5 * t ** .8) * F(R.standard_normal(len(t)), 900, 4000) * np.exp(-t * 2.2), 49.6, .5, .4)
[drip(50.3 + i * 1.07, .4, 760 + 210 * (i % 3), (i % 3 - 1) * .4) for i in range(6)]; n(3, 79, 52.6, .3, 70); n(3, 78, 53.1, .3, 70); n(3, 77, 53.6, .3, 70); n(3, 76, 54.1, 1.1, 74)
# 56: and then the engine
[motor(b, b + .42, 24, 16, .5) for b in (57, 57.6)]; motor(58.2, 61, 30, 44, .55); motor(61, 65.4, 44, 120, .5); toot(59.2, .14, .34); toot(59.6, .3, .34)
for i in range(6): b = 59 + i; n(10, D[0] if i % 2 == 0 else D[0] + 7, b, .5, 100 + 4 * i); hit(36, b, 84 + 6 * i); hit(42, b + .5, 80); [n(1, p + 12 * (k % 2), b + k / 4, .3, 80 + 7 * i) for k, p in enumerate((D[1], D[3], D[2], D[3]))]
[hit(38, 62 + k / 4, 40 + 5 * k) for k in range(15)]; [n(3, 62 + 12 + i, 62 + i / 2, .5, 84 + 5 * i) for i in range(8)]; n(3, 74, 65, .45, 116); n(3, 72, 65.5, .4, 116)
thud(62.4, 1.1); boing(62.42, .35, 150, .4); whoosh(61, 62.3, .25); whoosh(63.4, 65.8, .55, 300, 7000)
# 65.8: through the sky
t = T(.7); put(F(R.standard_normal(len(t)), 900, 9000) * np.exp(-t * 7) * (.5 + .5 * np.abs(F(R.standard_normal(len(t)), 20, 90)) * 14), 65.8, .75); thud(65.85, .9); hit(49, 66, 124); hit(57, 66, 110)
band(66, CH[16:], 1.06); play((3,), 50, 120, 12, 16); play((4, 2), 50, 112, 0, 16); play((5,), 50, 100, 12, 16); play((6,), 50, 96, 0, 16); [n(7, p + 12, 66 + b, 1.8, 90) for b in range(0, 16, 2) for p in CH[16 + b][1:]]; toot(68.3, .12, .3); toot(68.7, .26, .3); hit(49, 74, 118)
band(82, [D, D], 1.06); [n(c, p + u, 82 + i / 2, .42, 116) for i, p in enumerate((64, 62, 64, 66)) for c, u in ((3, 12), (4, 0), (2, 0), (5, 12))]; [n(c, p + u, 84, .5, 122) for p in G[1:] for c, u in ((0, 0), (1, 0), (3, 12), (4, 0), (2, 0))]; n(10, 43, 84, .5, 124); hit(49, 84, 120); hit(36, 84, 124); toot(85, .1, .3); toot(85.5, .24, .3)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 3, 92, 48), (1, 105, 112, 40), (2, 56, 84, 74), (3, 110, 112, 84), (4, 22, 104, 58), (5, 72, 88, 76), (6, 21, 84, 66), (7, 48, 76, 64), (9, 0, 118, 64), (10, 32, 127, 62)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/truly-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]; x = x[:N]
k = int(12 * BEAT * SR); t = np.arange(k) / SR / BEAT; o = np.clip((t - 8.6) / 3.2, 0, 1)[:, None] ** 1.5; r = F(np.tanh(np.repeat(x[:k].mean(1)[:, None], 2, 1) * 2.2), 420, 2600) * 1.05; x[:k] = r * (1 - o) + x[:k] * o
w = F(R.standard_normal((N, 2)), 1500, 9500, 1); b = np.arange(N) / SR / BEAT; x[:N] += w * np.interp(b, [0, .3, 8.6, 12, 47.7, 49, 52, 56, 57], [0, .055, .055, .018, .018, .03, .022, .012, 0])[:, None]
x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.1)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
