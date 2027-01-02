"""A choir, two claps and an organ: gospel for an inbox, with the Hallelujah of Handel's Messiah (1741) where somebody says thank you.
The song is our own; Handel's four notes are in the public domain and written out by hand. Instruments: FluidR3 GM (MIT). Claps, stamps, the kettle and the spoon are made from numbers.
The singing is in choir.ogg and solo.ogg (the same on la la la: choir-la.ogg, solo-la.ogg), made by sung.py from Kokoro's speaking voices (Apache 2.0).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm. Run it where `page` is:      python3 page/tune/make.py OUT.wav [-la]"""
import subprocess, sys, os, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
BAR, SR, END = .4, 48000, 122; N = int(round(END * BAR * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))   # BAR is one beat here
T = lambda s: np.arange(int(s * SR)) / SR
F = lambda a, lo, hi, k=2: sosfilt(butter(k, [lo, min(hi, 22000)], 'band', fs=SR, output='sos'), a, axis=0)
def put(a, b, v=1., pan=0.):
    o = x; i = max(0, int(b * BAR * SR)); a = np.asarray(a); k = min(len(a), len(o) - i); o[i:i + k, 0] += a[:k] * v * np.cos((pan + 1) * np.pi / 4) * 1.414; o[i:i + k, 1] += a[:k] * v * np.sin((pan + 1) * np.pi / 4) * 1.414
def whoosh(b0, b1, v=.5, lo=250, hi=5200, pan=0.):
    s = (b1 - b0) * BAR + .3; t = T(s); w = R.standard_normal(len(t)); k = np.clip(t / (s - .3), 0, 1); o = np.zeros(len(t))
    for i in range(8): c = lo * (hi / lo) ** (i / 7); o += F(w, c * .7, c * 1.4) * np.exp(-((k - i / 7) * 4) ** 2)
    put(o * k ** 2 * np.where(t > s - .3, np.exp(-(t - s + .3) * 16), 1), b0, v, pan)
def thud(b, v=1., pan=0.): t = T(.45); put(np.sin(2 * np.pi * np.cumsum(120 * np.exp(-t * 22) + 52) / SR) * np.exp(-t * 13) + F(R.standard_normal(len(t)), 150, 1600) * np.exp(-t * 26) * .9, b, v, pan)
def paper(b, l=.3, v=.4): t = T(l); e = np.sin(np.pi * np.clip(t / l, 0, 1)) ** .7; g = .4 + .6 * np.abs(F(R.standard_normal(len(t)), 8, 40)) / .06; put(F(R.standard_normal(len(t)), 1200, 9000) * e * np.clip(g, 0, 2.2), b, v)
def n(ch, p, b, l, v): ev.append((b * BAR, ch, p, int(max(1, min(127, v))), 1)); ev.append(((b + l) * BAR, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * BAR, 9, p, int(max(1, min(127, v))), 1))
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def timp(b, p=46, v=112): n(8, p, b, .8, v)
def cymbal(b, v=.3): t = T(1.6); put(F(R.standard_normal(len(t)), 3800, 16000) * (np.exp(-t * 3.2) + .8 * np.exp(-t * 22)), b, v, -.2)
def roll(a, z, v=.16):
    for i in np.arange(a, z, 1 / 8): t = T(.07); k = (i - a) / (z - a); put(F(R.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 50), i, v * (.15 + .85 * k), .15)
def pop(b, v=.3, f=500, pan=0.): t = T(.11); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * (t / .11) ** 1.6)) / SR) * np.exp(-t * 26), b, v, pan)
def boing(b, v=.2, f=180): t = T(.5); k = t / .5; put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * k + .22 * np.sin(2 * np.pi * 17 * t) * (1 - k))) / SR) * np.exp(-t * 6), b, v)
def crickets(a, z, v=.03):
    for c, (f, pan) in enumerate(((4300, -.6), (4650, .5), (3900, .1))):
        for b in np.arange(a + .05 * c, z - .12, .30 + .04 * c): t = T(.20); put(np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 26 * t) > 0) * np.sin(np.pi * t / .2), b, v, pan)
def whistle(a, z, v=.2): t = T((z - a) * BAR); k = t / t[-1]; f = 1500 + 1300 * k ** .5 + 30 * np.sin(2 * np.pi * 11 * t); ph = 2 * np.pi * np.cumsum(f) / SR; put((np.sin(ph) + .5 * np.sin(ph * 1.51) + F(R.standard_normal(len(t)), 2000, 6000) * .5) * k ** 1.5, a, v)
def tamb(b, v=.1): t = T(.12); put(F(R.standard_normal(len(t)), 6000, 15000) * np.exp(-t * 38) * (1 + .6 * np.sin(2 * np.pi * 63 * t)), b, v, .3)
# channels: 0 piano, 1 drawbar organ, 2 bass, 3 church organ, 4 trumpets, 5 trombones, 6 bassoon and tuba, 7 celesta, 8 timpani, 10 strings, 11 accordion for Gerald
D, G, A, Bm, Dm, Bb, A7 = (50, 54, 57, 62), (43, 55, 59, 62), (45, 57, 61, 64), (47, 54, 59, 62), (50, 53, 57, 62), (46, 53, 58, 62), (45, 55, 61, 64)
def groove(b0, ch, v=1., drums=True, brass=False):   # one chord for every beat
    for i, c in enumerate(ch):
        b = b0 + i; r = c[0] - 12 if c[0] > 46 else c[0]; n(2, r, b, .42, 112 * v); n(2, r + (12 if i % 2 else 7), b + .5, .4, 92 * v)
        [n(0, p + 12, b + .5, .22, 88 * v) for p in c[1:]]; [n(0, p + 12, b, .3, 70 * v) for p in c[1:]]; n(0, r + 12, b, .4, 84 * v); [n(1, p, b, .96, 62 * v) for p in c[1:]]
        if drums:
            if i % 2: clap(b, .52 * v); clap(b + .006, .3 * v)
            else: kick(b, .95 * v)
            if i % 4 == 2: kick(b + .5, .6 * v)
            [tamb(b + k / 4, (.10, .05, .13, .05)[k] * v) for k in range(4)]
        if brass and i % 2: [n(4, p + 12, b + .5, .3, 100 * v) for p in c[1:]]; n(5, r + 12, b + .5, .3, 96 * v)
def stab(b, c, l=.4, v=1.): [n(4, p + 12, b, l, 112 * v) for p in c[1:]]; [n(5, p, b, l, 108 * v) for p in c]; n(8, c[0] if c[0] < 50 else c[0] - 12, b, .4, 118 * v); kick(b, .9 * v); cymbal(b, .2 * v)
# 0: one man and an organ
[n(3, p, 0, 5.9, 66) for p in (38, 50, 57, 62)]; [n(3, p, 6, 1.95, 74) for p in (45, 57, 61, 64)]; [clap(b, .22) for b in (1, 3, 5, 7)]; [thud(b, .35) for b in (0, 2, 4, 6)]; roll(7, 8, .12)
groove(8, (D, D, G, G, D, A7)); stab(14, D, .9); [thud(14.5 + k / 4, .45) for k in range(4)]; [clap(15 + k / 4, .3 + .06 * k) for k in range(4)]
# 16: three singers, each higher
groove(16, (D, G, D, G), 1, True, True); groove(20, (D, D, G, D), .85); groove(24, (D, D, G, G), .95); groove(28, (G, A7, A7, A7), 1.); roll(29, 32, .2); [n(4, p, 29.5 + i * .5, .3, 80 + 6 * i) for i, p in enumerate((69, 73, 76, 79, 81))]
groove(32, (D, D, G, G, A7, A7, D, D), 1.1, True, True); cymbal(32, .2); [clap(39 + k / 4, .34) for k in range(4)]
groove(40, (D, G, D, G), 1, True, True)
# 44: a very deep man and a spoon
[n(6, p, b, .3, 104) for b, p in ((44, 38), (45, 45), (46, 38), (47, 45), (48, 38), (49, 33))]; [n(6, p + 24, b + .5, .2, 78) for b, p in ((44, 38), (45, 38), (46, 42), (47, 42), (48, 38), (49, 37))]; paper(44.2, .7, .4); paper(46.2, .5, .3); n(6, 26, 50, 1.5, 118); thud(50, .8); ding(50.55, .3, 1860); ding(50.6, .2, 2790); boing(50.6, .10, 300)
# 52: three in the morning
for i, c in enumerate((Bm, Bm, D, Bm, G, G, D, D, D, G, A, D)): [n(7, c[1 + k % 3] + 24, 52 + i + k / 3, .5, 62 - 6 * (k > 0)) for k in range(3)]; n(10, c[0], 52 + i, 1, 50); n(10, c[2], 52 + i, 1, 44)
crickets(52, 63.5, .018); ding(56, .07, 660); ding(57, .07, 660); ding(58, .07, 660)
# 64: the loudest one
roll(63, 64, .25); groove(64, (A, A, A7, A7), 1.15, True, True); [stab(68 + k, Dm, .3, 1.05) for k in (0, 1, 2)]; stab(71, Bb, .2); stab(71.5, Dm, .2); stab(72, Bb, .9, 1.1); stab(73, A7, 2.2, 1.1); whistle(71.5, 75.4, .26); roll(73, 75.4, .3); [thud(73 + k / 4, .5) for k in range(9)]
# 76: hush. A lamp, a small man
[n(10, p, 76, 7.8, 40) for p in (47, 54)]; n(10, 38, 80, 3.8, 42); [n(11, p, 80 + d, l, 62) for p, d, l in ((62, 0, .9), (66, 0, .9), (57, 1, 1.8), (62, 1, 1.8))]; [n(10, p, 84, 2.9, 46) for p in (45, 52, 57)]; [pop(b, .05, 700 + 90 * i) for i, b in enumerate((78.5, 79.5, 83.5))]
roll(86.5, 88, .34); [n(8, 45, 86.5 + k / 4, .3, 56 + 10 * k) for k in range(6)]
# 88: Handel, with claps
for b, v in ((88, 1.1), (92, 1.15)):
    groove(b, (D, D, G, D), v, True); cymbal(b, .22); [n(4, p, b + d, l, 108) for p, d, l in ((74, 0, 1.4), (69, 1.5, .4), (71, 2, .9), (69, 3, .8))]; [n(4, p, b + d, l, 92) for p, d, l in ((66, 0, 1.4), (62, 1.5, .4), (67, 2, .9), (66, 3, .8))]; [timp(b + d, p, 108) for d, p in ((0, 50), (1.5, 45), (2, 43), (3, 50))]; [n(10, p, b + k / 2, .3, 84) for k in range(8) for p in ((74, 78, 81, 78, 79, 83, 81, 78)[k],)]
groove(96, (D, D, A7, A7, D, D, A7, A7), 1.15, True, True); [timp(b, p, 110) for b, p in ((96, 50), (96.5, 50), (97, 50), (97.5, 45), (98, 45), (98.5, 45), (99, 45), (99.5, 45), (101, 50), (103, 45))]; [n(10, p, 96 + k / 4, .2, 80) for k in range(32) for p in ((74, 76, 78, 81)[k % 4] + (2 if 8 <= k < 16 else 0),)]; roll(102, 104, .26)
groove(104, (D, D, D, A7, D, D), 1.1, True, True); cymbal(104, .2); [thud(110 + k / 4, .5) for k in range(6)]; [clap(110.5 + k / 4, .34) for k in range(6)]; roll(110.5, 112, .26)
# 112: amen
cymbal(112, .24); kick(112); [n(3, p, 112, 3.95, 84) for p in (31, 43, 55, 59, 62)]; [n(3, p, 116, 4.3, 84) for p in (38, 50, 57, 62, 66)]; [n(1, p, 112, 3.95, 70) for p in (55, 59, 62)]; [n(1, p, 116, 4.3, 70) for p in (54, 57, 62)]; [n(0, p, 112 + k / 2, .5, 70) for k, p in enumerate((67, 71, 74, 79, 83, 79, 74, 71, 66, 69, 74, 78))]; [timp(b, p, 96) for b, p in ((112, 43), (116, 50))]; cymbal(116, .12); stab(120.25, D, .3, .8); ding(121, .22, 1860); ding(121.03, .14, 2790)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 0, 112, 54), (1, 17, 92, 84), (2, 33, 124, 64), (3, 19, 104, 64), (4, 56, 96, 84), (5, 57, 100, 42), (6, 70, 118, 64), (7, 8, 120, 70), (8, 47, 122, 60), (10, 48, 110, 56), (11, 21, 108, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=80))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/heartily-tune' + LA; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.42', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
LA = sys.argv[2] if len(sys.argv) > 2 else ''; HERE = os.path.dirname(os.path.abspath(__file__)) + '/'
def sung(f, hall, s):   # a voice, and the church it stands in
    a = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', HERE + f + LA + '.ogg', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float); t = np.arange(int(s * SR)) / SR
    w = np.stack([F(R.standard_normal(len(t)) * np.exp(-t * 6.9 / s), 180, 6500) for _ in (0, 1)], 1); w /= np.sqrt((w ** 2).sum(0)); w = np.concatenate([np.zeros((int(.018 * SR), 2)), w]); return F(a, 90, 14000) , np.stack([fftconvolve(a[:, k], w[:, k])[:len(a)] for k in (0, 1)], 1) * hall
L = min(len(x), N + SR); y = instruments(); k = min(len(y), L); band = x[:L] * .55; band[:k] += y[:k] * 1.45
c, ch = sung('choir', .42, 2.0); s, sh = sung('solo', .30, 1.5); vo = np.zeros((L, 2))
for a, v in ((c, 3.0), (ch, 3.0), (s, 2.9), (sh, 2.9)): q = min(len(a), L); vo[:q] += a[:q] * v
e = np.sqrt(np.convolve((vo ** 2).mean(1)[::480], np.hanning(31) / np.hanning(31).sum(), 'same')); duck = 1 - .42 * np.clip(e / .10, 0, 1); band *= np.interp(np.arange(L), np.arange(len(duck)) * 480, duck)[:, None]
if '--parts' in sys.argv: wavfile.write('band.wav', SR, (np.clip(band, -1, 1) * 32767).astype(np.int16)); wavfile.write('vo.wav', SR, (np.clip(vo, -1, 1) * 32767).astype(np.int16))
x = band + vo; e = np.sqrt(np.convolve((x ** 2).mean(1)[::480], np.hanning(61) / np.hanning(61).sum(), 'same') + 1e-7); g = np.clip(.15 / np.maximum(e, .03), .5, 1.8) ** .45; x *= np.interp(np.arange(len(x)), np.arange(len(g)) * 480, g)[:, None]
x = x[:N]; x = np.tanh(x * 1.5) * .70; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
