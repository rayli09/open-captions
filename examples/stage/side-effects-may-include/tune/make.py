"""A sentimental tune for a medicine: Dvorak's Humoresque No. 7 (1894), first in minor for one sad clarinet, then with harp, guitar and strings when the colour comes, then plucked and quick under the side effects.
The tune is in the public domain; the notes are written out here by hand. Keys, pops, typing, wings and sighs are made from numbers, the voices are in assets/sounds/voice. Instruments: FluidR3 GM (MIT).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm. Run it where `page` is:      python3 page/tune/make.py OUT.wav [no-name]"""
import os, re, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 132, 48000, 72; N = int(round(END * BEAT * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def cymbal(b, v=.3): t = T(1.6); put(F(R.standard_normal(len(t)), 3800, 16000) * (np.exp(-t * 3.2) + .8 * np.exp(-t * 22)), b, v, -.2)
def roll(a, z, v=.16):
    for i in np.arange(a, z, 1 / 8): t = T(.07); k = (i - a) / (z - a); put(F(R.standard_normal(len(t)), 1400, 9000) * np.exp(-t * 50), i, v * (.25 + .75 * k), .15)
def voice(b, l, f0, f1, forms, v=.5, rough=0.):   # a throat: a buzz through three narrow bands
    t = T(l); k = t / l; f = f0 + (f1 - f0) * k; f *= 1 + rough * np.sin(2 * np.pi * 33 * t); ph = np.cumsum(f) / SR; s = sum(np.sin(2 * np.pi * h * ph) / h ** .6 for h in range(1, 22)) + .5 * R.standard_normal(len(t)); o = sum(F(s, c * .82, c * 1.2) * g for c, g in forms); put(np.tanh(o * 1.5) * np.minimum(1, k * 14) * (1 - k) ** .45, b, v)
def pop(b, v=.3, f=500, pan=0.): t = T(.11); put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.6 * (t / .11) ** 1.6)) / SR) * np.exp(-t * 26), b, v, pan)
def boing(b, v=.2, f=180): t = T(.5); k = t / .5; put(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.2 * k + .22 * np.sin(2 * np.pi * 17 * t) * (1 - k))) / SR) * np.exp(-t * 6), b, v)
def chirp(b, v=.14, f=2500, pan=0.): t = T(.10); k = t / .10; put(np.sin(2 * np.pi * np.cumsum(f * (1 + .45 * np.sin(np.pi * k) + .1 * k)) / SR) * np.sin(np.pi * k) ** .8, b, v, pan)
def low(b, l, p=26, v=.5): t = T(l * BEAT); f = 440 * 2 ** ((p - 69) / 12); put(np.tanh(2.2 * (np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * 1.003 * t))) * np.minimum(1, t * 90) * np.exp(-t * 1.1 / (l * BEAT)) * np.minimum(1, (t[-1] - t) * 60), b, v)
# ---- the tune, in G: pairs of a long and a short note, eight to a bar. 0 is a rest
A1 = (67, 69, 67, 69, 71, 74, 76, 74); A2 = (79, 78, 81, 79, 78, 81, 79, 76); A3 = (74, 74, 76, 74, 79, 76, 74, 71); A4 = (69, 0, 0, 0, 74, 0, 72, 0); B3 = (74, 79, 67, 69, 71, 0, 69, 0); B4 = (67, 0, 0, 0, 0, 0, 0, 0)
MIN = {71: 70, 76: 75, 78: 78}
def tune(b, bar, chs, v=96, hold=.92, k=8, swing=.68, minor=False, tr=0):
    for i, p in enumerate(bar[:k]):
        if not p: continue
        j = 1
        while i + j < len(bar) and not bar[i + j]: j += 1
        at = b + i // 2 + (swing if i % 2 else 0); l = (swing if i % 2 == 0 else 1 - swing) + (j - 1) * .5; q = (MIN.get(p, p) if minor else p) + tr
        [n(c, q + u, at, l * hold, v * w * (1.06 if i % 4 == 0 else .95)) for c, u, w in chs]
def strum(b, ps, v=70, ch=6, up=0): [n(ch, p, b + i * .018, .8, v * (.9 + .03 * i)) for i, p in enumerate(ps[::-1] if up else ps)]
G7, C7, D7, E7, GM = (55, 59, 62, 67), (52, 60, 64, 67), (54, 57, 60, 62), (52, 55, 59, 64), (55, 58, 62, 67)
def band(b, ch, root, l=4, v=1.): [n(7, root if i % 2 == 0 else root + (7 if root < 40 else -5), b + i, .7, 96 * v) for i in range(int(l))]; [strum(b + i + .5, ch, 62 * v, 6, i % 2) for i in range(int(l))]
def plucks(b, ch, root, l=4, v=1.): [n(3, root + 12 if i % 2 == 0 else root + 19, b + i, .3, 104 * v) for i in range(int(l))]; [[n(3, p + 12, b + i + .5, .25, 74 * v) for p in ch[1:]] for i in range(int(l))]; [(kick(b + i, .55 * v), hat(b + i + .5, .07 * v, .04)) for i in range(int(l))]; [clap(b + i, .10 * v) for i in range(int(l)) if i % 2]
def pad(b, ch, l, v=60): [n(4, p, b, l, v) for p in ch]
def harp(a, z, ps, v=70): [n(10, p, a + (z - a) * i / len(ps), .9, v + 30 * i / len(ps)) for i, p in enumerate(ps)]
def wrong(b, v=.16): t = T(.16); put(np.tanh(3 * (np.sin(2 * np.pi * 196 * t) + np.sin(2 * np.pi * 207 * t))) * np.exp(-t * 7) * np.minimum(1, t * 300), b, v); put(np.tanh(3 * (np.sin(2 * np.pi * 155 * t) + np.sin(2 * np.pi * 164 * t))) * np.exp(-t * 7), b + .38, v)
def sigh(b, l=.9, v=.12): t = T(l); k = t / l; w = R.standard_normal(len(t)); put(sum(F(w, c * (1 - .0), c * 1.5) * np.exp(-((k - q) * 2.6) ** 2) for c, q in ((1400, .1), (900, .45), (520, .8))) * np.sin(np.pi * k ** .6), b, v, .1)
def whine(b, v=.06): t = T(.55); k = t / .55; f = 900 - 330 * k ** 1.3; put(np.sin(2 * np.pi * np.cumsum(f) / SR + .3 * np.sin(2 * np.pi * 6 * t)) * np.sin(np.pi * k) ** .6, b, v, .2)
# 0: grey. Typing, the wrong password, a clarinet alone
[key(.2 + i * .28 + .05 * (i % 3), .13, -.1) for i in range(11)]; key(3.35, .22); wrong(3.55); tune(0, A1, ((2, -12, 1),), 82, .95, 8, .66, True); tune(4, A2, ((2, -12, 1),), 82, .95, 4, .66, True); [n(3, p, i * 2, .5, 62) for i, p in enumerate((43, 46, 39))]
# 6: the dog. 10: everybody
[n(0, p, 6 + d, l, 86) for p, d, l in ((50, 0, .4), (43, .68, .9))]; whine(8.5); n(0, 42, 8.7, 1.1, 74); tune(10, A3, ((2, -12, 1), (0, -24, .7)), 80, .95, 8, .66, True); [n(3, p, 10 + i, .5, 66) for i, p in enumerate((43, 50, 46, 50))]; knock(11.2, .10, 300); chirp(12.9, .07, 1900, .1)
# 14: Kevin, a long breath, and on 16.9 the colour comes
pad(14, (50, 57, 60, 66), 2.9, 56); [n(4, p, 14, 2.9, 50) for p in (38,)]; whoosh(14, 14.6, .16, 400, 1800); roll(15.6, 16.9, .09); harp(15.9, 16.9, (50, 54, 57, 60, 62, 66, 69, 72, 74, 78, 81, 84, 86), 62)
cymbal(16.9, .26); whoosh(16.5, 17.2, .30, 300, 6500); harp(16.95, 17.8, (55, 59, 62, 67, 71, 74, 79, 83, 86, 91), 84); pad(16.9, (43, 55, 59, 62, 67, 71), 3.0, 84); n(7, 31, 16.9, 2.6, 104); [n(5, p, 17 + i * .25, .8, 86) for i, p in enumerate((91, 95, 98, 103))]; tune(18, (74, 76, 78, 81), ((4, 0, 1), (12, 12, .8)), 92, .95, 4)
# 20: the capsule. Strings, guitar, bells, and ninety keys fly
STR = ((4, 0, 1), (4, 12, .62), (12, 12, .75)); pop(20.55, .30, 300); thud(20.6, .35); [ding(20.9 + i * .22 + .1 * rnd, .035, 1500 + 260 * ((i * 5) % 7)) for i, rnd in zip(range(20), R.random(20))]; [put(F(R.standard_normal(int(.05 * SR)), 700, 3000) * np.hanning(int(.05 * SR)), 20.8 + i * .13, .05, np.sin(i)) for i in range(38)]
tune(20, A1, STR, 100); band(20, G7, 43); pad(20, G7, 4, 52); tune(24, A2, STR, 100, .92, 4); band(24, C7, 36, 2); pad(24, C7, 2, 52); [kick(20 + i, .5) for i in range(6)]
# 26: the side effects, as fast as they can be read
Q = ((3, 0, 1), (1, 0, .72), (5, 12, .35)); L1 = ((1, 0, .8), (11, 0, .62))
def quick(b, l, seq):
    for i, (bar, ch, root) in enumerate(seq): k = min(4, l - i * 4); tune(b + i * 4, bar, Q, 98, .8, int(k * 2)); plucks(b + i * 4, ch, root, k)
quick(26, 12, ((A1, G7, 43), (A2, C7, 36), (A3, G7, 43))); [chirp(26.3 + i * .5, .05, 2300 + 300 * (i % 3), (i % 3 - 1) * .6) for i in range(4)]; put(np.concatenate([F(R.standard_normal(SR // 2), 160, 700) * np.sin(np.pi * np.arange(SR // 2) / (SR // 2)) ** 1.5]), 28.7, .22)
[click(30 + i * .11, .05, 900 + 60 * (i % 2)) for i in range(17)]; ding(32.1, .14, 1046); ding(32.35, .14, 1568); pop(32.3, .28, 380, -.5); pop(32.42, .24, 460, .5); whoosh(32.2, 33, .12, 1200, 7000); whine(36.7, .07)
# 38: the bank. The band goes on tiptoe, a phone that does not ring. 43.5: calm. 48.5: Kevin
[n(0, p, 38 + d, l, 92) for p, d, l in ((62, 0, .6), (61, .68, .3), (60, 1, .6), (59, 1.68, .3), (57, 2, .6), (55, 2.68, .3), (54, 3, .9), (50, 4, 1.2))]; [n(3, p, 38 + i, .3, 88) for i, p in enumerate((50, 57, 50, 57, 43))]; [click(39.5 + i, .05, 1900) for i in range(4)]; tune(42, (0, 0, 74, 73), Q, 80, .8, 4)
tune(43.5, A1, ((12, 12, 1), (10, 0, .8), (5, 12, .4)), 84, .95); tune(47.5, A2, ((12, 12, 1), (10, 0, .8)), 84, .95, 2); pad(43.5, (55, 59, 62, 66), 4.9, 62); [n(10, p, 43.5 + i * .5, .9, 62) for i, p in enumerate((43, 50, 55, 59, 62, 59, 55, 50, 43))]; [chirp(44.6 + i * 1.3, .04, 2700, .5) for i in range(3)]
[n(3, p, 48.5 + i * .5, .3, 96) for i, p in enumerate((55, 54, 52, 50))]; knock(48.7, .12, 260); knock(49.0, .12, 260); n(0, 49, 50.4, 1.0, 84); n(0, 37, 50.4, 1.0, 76)
# 52: everybody. 56: the morning after
tune(52, B3, STR, 104); band(52, D7, 38, 3); kick(52, .6); kick(53, .5); kick(54, .5); pad(52, (50, 57, 60, 66), 3.4, 62); cymbal(52, .14); [chirp(52.6 + i * .7, .05, 2200 + 200 * i, .5 - i * .3) for i in range(4)]
tune(56, A1, ((5, 0, .8), (10, 0, .7)), 70, .95, 7); [n(10, p, 56 + i, 1, 56) for i, p in enumerate((43, 55, 50))]; click(56.1, .08, 1200); whine(59.9, .05); sigh(60.7); n(0, 50, 60.05, .5, 74); n(0, 43, 60.75, 1.0, 74)
# 62: the name
harp(61.4, 62, (55, 59, 62, 67, 71, 74, 79), 80); cymbal(62, .2); pop(62.15, .18, 420); tune(62, A3, STR, 104); band(62, G7, 43); pad(62, G7, 4, 60); [kick(62 + i, .5) for i in range(4)]; whoosh(62.6, 63.5, .12, 500, 5000)
tune(66, (69, 79, 78, 69, 67, 0, 0, 0), STR, 100); band(66, D7, 38, 2); [n(c, p, 68, 3.4, v) for p, c, v in ((43, 7, 96), (55, 4, 70), (59, 4, 70), (62, 4, 70), (67, 4, 74), (67, 6, 66), (71, 6, 66), (74, 6, 66))]; [n(5, p, 68 + i * .25, 1.2, 80) for i, p in enumerate((91, 95, 98, 103))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 70, 118, 56), (1, 0, 100, 60), (2, 71, 120, 70), (3, 45, 122, 52), (4, 48, 104, 64), (5, 9, 92, 82), (6, 25, 98, 44), (7, 32, 120, 64), (8, 47, 120, 64), (10, 46, 114, 78), (11, 78, 90, 64), (12, 73, 100, 72), (9, 0, 100, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=78))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/serenely-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
y = instruments(); L = min(len(y), len(x)); x *= .8; x[:L] += y[:L] * 1.5
# ---- the voices, and everything else a little lower while somebody speaks
HERE = os.path.dirname(os.path.abspath(__file__)); W = open(HERE + '/../js/words.js').read(); NO = 'no-name' in sys.argv; say = np.zeros(len(x))
for k, b in re.findall(r'\["(\w\d)", "\w+", ([\d.]+), "', W.split('export const SAID')[1]):
    k = {'n4': 'n0', 'f5': 'f0'}.get(k, k) if NO else k; a = np.frombuffer(subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', f'{HERE}/../assets/sounds/voice/{k}.mp3', '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], check=True, capture_output=True).stdout, np.float32).astype(float)
    a = F(a, 90, 15000, 1); a = a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * (.185 if k[0] == 'f' else .165); a = np.tanh(a * 1.6) / 1.6; i = int(float(b) * BEAT * SR); m = min(len(a), len(say) - i); say[i:i + m] += a[:m]
e = uniform_filter1d((np.abs(say) > .012).astype(float), int(.22 * SR)); x *= (1 - .68 * np.clip(e * 1.6, 0, 1))[:, None]; x *= 1.05; x += say[:, None] * 1.15
x = x[:N]; x = np.tanh(x * 1.35) * .80; f = int(.3 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
