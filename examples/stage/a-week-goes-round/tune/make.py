"""Row, Row, Row Your Boat (1852, this tune 1881), a round, because a week is one. A music box begins, every day another player comes in with the same tune, it winds itself up and stops with Otto.
When everybody leaves the drum the tune gets a band and new chords. The crank, the stamp, steps, voices, paper, a clock and the jumps are made from numbers here. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = .4, 48000, 97; N = int(END * BEAT * SR); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi, k=2: sosfilt(butter(k, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a, axis=0)
def put(a, b, v=1., pan=0.):
    o = x; i = max(0, int(b * BEAT * SR)); a = np.asarray(a); k = min(len(a), len(o) - i); o[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; o[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the round: four lines of four beats, in eighths (three to a beat)
ROW = [[(60, 0, 3), (60, 3, 3), (60, 6, 2), (62, 8, 1), (64, 9, 3)], [(64, 0, 2), (62, 2, 1), (64, 3, 2), (65, 5, 1), (67, 6, 6)], [(p, i * 3 + j, 1) for i, p in enumerate((72, 67, 64, 60)) for j in range(3)], [(67, 0, 2), (65, 2, 1), (64, 3, 2), (62, 5, 1), (60, 6, 6)]]
def row(chs, at, k, v, up=0, short=.85, stop=999): [n(c, p + up, at + s / 3, l / 3 * short, v * (1.1 if s % 3 == 0 else .9)) for p, s, l in ROW[k % 4] if at + s / 3 < stop for c in chs]
D = 2                                                       # everything is in D
# 0 music box, 1 clarinet, 2 tuba, 3 plucked strings, 4 bassoon, 5 piccolo, 6 accordion, 7 xylophone, 8 trumpets, 10 trombones, 11 strings, 12 glockenspiel
row((0,), 2, 0, 88, 12 + D); row((0,), 6, 1, 96, 12 + D); [n(0, p + D, b, .4, 60) for b, p in ((2, 48), (3, 55), (4, 48), (5, 55), (6, 48), (7, 55), (8, 48), (9, 55))]
for k in range(12): row((0, 1), 10 + 4 * k, k, 100, 12 + D, stop=57.9); 
for k in range(10): row((3, 7), 18 + 4 * k, k, 98, 12 + D, stop=57.9)
for k in range(7): row((4,), 30 + 4 * k, k, 112, -12 + D, stop=57.9)
for k in range(5): row((5, 12), 38 + 4 * k, k, 84, 24 + D, .7, stop=57.9)
for b in range(10, 58):
    g = (b - 10) / 48; q = b % 2; n(2, (36 if not q else 31) + D, b, .5, 88 + 26 * g); [n(3 if b < 26 else 6, p + D, b + t, .22, 50 + 30 * g) for t in (1 / 3, 2 / 3) for p in (55, 60, 64)]
    if b >= 18: hit(42, b + 2 / 3, 40 + 30 * g); hit(76, b, 46 + 20 * g)
    if b >= 26: hit(36, b, 70 + 30 * g); hit(38, b + 2 / 3, 40 + 30 * g)
    if b >= 34: hit(38, b + 1 / 3, 26 + 30 * g); hit(54, b, 50 + 20 * g)
    if b >= 46: [n(11, p + D + (b - 46) // 2 * (b >= 50), b + t / 3, .3, 50 + 4 * (b - 46)) for t in range(3) for p in (60, 64, 67)]; [hit(38, b + t / 6, 34 + 5 * (b - 46)) for t in range(6)]
for b in (18, 26, 34, 40, 46): hit(49, b, 80 if b < 46 else 108)
[n(c, 62 + i + D, 54 + i / 3, .3, 74 + 4 * i) for i in range(12) for c in (11, 1, 8)]
# he stops at 58.8: the box runs down
[n(0, p + D, b, .3, v) for p, b, v in ((72, 58, 90), (72, 58.4, 80), (67, 59.1, 60), (64, 60.3, 46))]
# 64: everybody leaves, with a band and new chords
CH = dict(C=(36, 60, 64, 67), A=(33, 60, 64, 69), F=(41, 60, 65, 69), G=(43, 59, 65, 67)); HARM = ["CAFC", "AFGG", "CCAF", "GGCC"]; hit(49, 64, 122); hit(57, 64, 100)
for k in range(8):
    at = 64 + 4 * k; loud = 0 if 74 <= at < 80 else 1; row((8, 1), at, k, 116, 12 + D); row((5, 12, 0), at, k, 88, 24 + D, .7); row((11,), at, k, 88, 12 + D); row((10,), at, k + 2, 92, D)
    for j, c in enumerate(HARM[k % 4]):
        q = CH[c]; b = at + j; n(2, q[0] + D, b, .5, 122); n(2, q[0] + D + (7 if q[0] < 40 else -5), b + 2 / 3, .28, 96); [n(6, p + D, b + t, .24, 84) for t in (1 / 3, 2 / 3) for p in q[1:]]; [n(11, p + D, b, .95, 64) for p in q[1:]]; hit(36, b, 108); hit(38, b + 2 / 3, 88); hit(42, b + 1 / 3, 60); hit(42, b, 60); hit(54, b + 2 / 3, 70); j % 4 == 3 and [hit(38, b + t / 6, 60 + 8 * t) for t in range(6)]
    k and hit(49, at, 96 if k != 4 else 116)
hit(49, 96, 122); hit(36, 96, 118); [n(c, p + D, 96, .7, 118) for c, p in ((2, 36), (10, 48), (10, 55), (8, 72), (8, 76), (11, 60), (11, 67), (6, 64), (12, 96), (0, 84), (1, 79))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 10, 118, 64), (1, 71, 96, 50), (2, 58, 108, 64), (3, 45, 108, 80), (4, 70, 112, 40), (5, 72, 80, 90), (6, 21, 72, 84), (7, 13, 92, 84), (8, 56, 88, 46), (10, 57, 90, 80), (11, 48, 84, 64), (12, 9, 66, 92)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=42))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(s) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=p, velocity=v, time=d))
    f = '/tmp/rp-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- what you see also makes a noise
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
def mumble(b, p, v, pan): t = T(.16); put(voice(p * (1 + .1 * np.sin(t * 40)), (AH, OH, EH)[int(b * 7) % 3], t) * np.sin(np.pi * t / .16), b, v, pan)
def stamp(b, v=1.): thud(b, 1.0 * v); knock(b, .45 * v, 260)
for i in range(30): knock(.1 + i * .33, .10, 2400 + 300 * (i % 2), -.2)                     # the crank
for b in range(11, 18, 2): stamp(b, .9); paper(b + .5, .16, .22)
for b in range(18, 26): knock(b, .22, 300, -.2); knock(b + .5, .16, 260, .1)
for b in (19.3, 21.3, 23.3, 25.3): whoosh(b - .5, b + .1, .12, 300, 2400, .4)
[mumble(26 + i * .34, 150 if i % 2 else 210, .10, .6 if i % 2 else -.6) for i in range(22)]; [snore(b, .16) for b in (26.8, 28.8, 30.8, 32.8 - .4)]
for i in range(14): whoosh(34 + i * .43 - .2, 34 + i * .43 + .15, .10, 900, 5200, .7 if i % 2 else -.7)
for b in (40, 42, 44): t = T(.75); put(F(R.standard_normal(len(t)), 60, 320) * np.sin(np.pi * t / .75), b, .7); mumble(b + .3, 120, .2, -.2)
for b in (10, 18, 26, 34, 40, 46, 52, 53, 54, 55, 56, 57): whoosh(b - .45, b + .05, .22)
stamp(58.95, 1.3)
for i in range(5): knock(60 + i * .75, .26 - .02 * i, 1500 if i % 2 else 1900)                 # a clock
t = T(.5); put(np.sin(2 * np.pi * np.cumsum(330 + 240 * t / .5) / SR) * np.exp(-t * 6), 62.2, .16)
for i, b in enumerate((64.3, 66.15, 68, 69.85)): t = T(.12); put(np.sin(2 * np.pi * np.cumsum(420 + 2600 * t + 60 * i) / SR) * np.sin(np.pi * t / .12), b, .3, -.2); whoosh(b + 1.7, b + 2.6, .18, 300, 2600); knock(b + 2.6, .5, 340, 0); thud(b + 2.6, .4)
for b in range(75, 82, 2): stamp(b, .8)
whoosh(73.5, 74, .25); whoosh(81.5, 82, .25); whoosh(87.4, 88, .3)
y = instruments(); L = min(len(y), len(x)); x[:L] += y[:L]
x = x[:N]; k = np.ones(N); k[:int(10 * BEAT * SR)] = 1.9; x *= np.convolve(k, np.ones(4800) / 4800, 'same')[:, None]; x = np.tanh(x * (float(sys.argv[2]) if len(sys.argv) > 2 else 1.0)) * .92; f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
