"""The Promenade from Mussorgsky's Pictures at an Exhibition (1874), the tune of somebody walking through a museum, set in four, and every voice in its place.
The beat, wheels, birds, the crunch and the flying numbers are made from numbers here. Mussorgsky's notes are in the public domain and written out by hand below (P and LOWS), checked against the Mutopia Project's edition; none of its files is used. Instruments: FluidR3 GM (MIT). Voices: Kokoro 82M (Apache 2.0).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav [no-name]"""
import os, re, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt
BEAT, SR, END = .45, 48000, 96; N = int(round(END * BEAT * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
# ---- Mussorgsky: (beat, note, length)
P = [(0, 67, 1), (1, 65, 1), (2, 70, 1), (3, 72, .5), (3.5, 77, .5), (4, 74, 1), (5, 72, .5), (5.5, 77, .5), (6, 74, 1), (7, 70, 1), (8, 72, 1), (9, 67, 1), (10, 65, 1.6)]
LOWS = [43, 45, 43, 41, 38, 41, 46, 43, 45, 48, 41]                          # one low note a beat, as the left hand has it
FULL = ((0, 0, 1), (0, -12, .85), (1, -5, .7), (2, -12, .95), (1, 0, .75))
def tune(at, a=0, z=11, v=108, chs=FULL, short=.88, up=0): [n(c, p + u + up, at + s - a, l * short, v * w * (1.06 if s % 2 == 0 else .94)) for s, p, l in P if a <= s < z for c, u, w in chs]
def tuba(at, a=0, z=11, v=112, off=0): [n(10, LOWS[i % 11] - 0 + off, at + i - a, .62, v) for i in range(a, z)]
def oom(at, beats, v=78, r=(46, 41)): [n(10, r[i // 2 % len(r)], at + i, .45, v) if i % 2 == 0 else [n(3, p, at + i, .3, v * .72) for p in (58, 62, 65)] for i in range(int(beats))]
def beat(at, l=4, v=1.): [kick(at + i, .86 * v) for i in range(int(l))]; [clap(at + i, .36 * v) for i in range(int(l)) if i % 2]; [hat(at + i / 4, (.045, .03, .12, .035)[i % 4] * v, .09 if i % 4 == 2 else .03, .3 * (-1) ** i) for i in range(int(4 * l))]
def tick(at, l, v=.10): [click(at + i / 2, v * (1 if i % 2 == 0 else .6), 2100 if i % 2 == 0 else 1700, .2 * (-1) ** i) for i in range(int(2 * l))]
def timp(b, p=46, v=112): n(8, p, b, .8, v)
def wheels(b, l, v=.12): t = T(l * BEAT); put(F(R.standard_normal(len(t)), 140, 900) * np.sin(np.pi * t / t[-1]) ** .7 * (.75 + .25 * np.sin(2 * np.pi * 13 * t)), b, v)
def bird(b, v=.05, f=3300, pan=0.): [put(np.sin(2 * np.pi * np.cumsum(f + 700 * np.sin(2 * np.pi * 9 * T(.09) + i)) / SR) * np.sin(np.pi * T(.09) / .09), b + i * .26, v, pan) for i in range(3)]
def plink(b, notes, v=84, ch=6, d=.25): [n(ch, p, b + i * d, .4, v) for i, p in enumerate(notes)]
def slide(b0, b1, v=.07, lo=420, hi=1250, pan=0.): t = T((b1 - b0) * BEAT); k = t / t[-1]; put(np.sin(2 * np.pi * np.cumsum(lo * (hi / lo) ** np.sin(k * np.pi * .5)) / SR) * np.sin(np.pi * k) ** .6, b0, v, pan)
def crunch(b, v=.5): [put(F(R.standard_normal(int(.03 * SR)), 1400, 9000) * np.exp(-T(.03) * 130), b + R.random() * .28, v * (.4 + R.random())) for _ in range(12)]
# 0: the class rolls in
hit(49, 0, 104); tune(0, 0, 4, 116); tuba(0, 0, 4, 118); beat(0, 4); [timp(i, p) for i, p in ((0, 46), (2, 41), (3, 46), (3.5, 41))]; wheels(0, 4, .16); [n(4, p, 0, 3.8, 74) for p in (50, 58, 62, 65)]
# 1: welcome; 2.15: the first exhibit
[n(c, p, 4, .6, v) for c, p, v in ((0, 74, 100), (1, 65, 92), (2, 58, 96))]; oom(4, 8); tick(4, 8, .07); tune(8.6, 4, 7, 74, ((7, 0, 1), (6, 12, .6))); whoosh(8.2, 8.65, .18, 300, 5000)
# 3: what is it doing? A number, step by step, from this box to that box
plink(13.25, (65, 70, 74), 74); oom(14, 6, 74, (43, 41)); tick(14, 6, .09); slide(15.6, 19.1, .05, 330, 760); [n(6, p, 15.75 + i * .5, .3, 82) for i, p in enumerate((67, 65, 70, 72, 77, 74, 72))]; knock(19.3, .5, 520, .4)
# 5: why? 5.5: we don't know
plink(20, (70, 74, 77), 80); n(10, 46, 22, .8, 100); n(10, 45, 23, .8, 92); n(10, 41, 24, .9, 88)
# 6.25: and again, and again, a little older each time
for i, (up, v) in enumerate(((0, 104), (-3, 98), (-7, 92), (-12, 88))): whoosh(25 + i * 1.5 - .45, 25 + i * 1.5, .20, 300, 5000) if i else None; [n(c, p + up, 25 + i * 1.5 + s * .25, .22, v) for s, p in ((0, 67), (1, 65), (2, 70), (3, 72)) for c in (6, 7)]; n(10, 43 + up // 2, 25 + i * 1.5, .5, 108); knock(25.95 + i * 1.5, .36, 520 - 60 * i, .4); kick(25 + i * 1.5, .6)
# 7.875: punished? 8.75: no, promoted
[n(4, p, 31.5, 3.3, 66) for p in (43, 50, 55, 58)]; n(11, 43, 31.5, 1, 90); whoosh(34.7, 35.05, .18, 300, 5000); thud(36.25, .9); knock(36.25, .5, 300); [n(c, p, 36.25 + s, l, 100) for s, l, p in ((0, .2, 65), (.33, .2, 65), (.66, .2, 65), (1, 1.1, 70)) for c in (0, 2)]; [n(1, p, 37.25, 1.1, 88) for p in (62, 65)]; ding(37.25, .12, 1864.7); n(10, 46, 37.25, 1, 104); [n(10, p, 38.5 + i * .4, .35, 92) for i, p in enumerate((45, 44, 43))]
# 9.95: nine of them
whoosh(39.4, 39.85, .2, 300, 5000); tick(40, 5.6, .15); [n(4, p, 40, 5.6, 54) for p in (43, 50, 55, 58)]; tune(40, 0, 6, 82, ((7, -24, 1), (11, -24, .8)), .5); plink(45.8, (74, 70, 72), 80)
# 11.98: no.
[thud(48 + i * .5, .5) for i in (0, 1, 2)]; [timp(48 + i * .5, 41, 92) for i in (0, 1, 2)]
# 12.65: then one day
whoosh(50, 50.65, .24, 300, 7000); [n(4, p, 50.6, 3.4, 60 + i * 2) for i, p in enumerate((53, 60, 65, 69))]; [n(5, p, 50.75 + i * .5, .6, 54 + i * 4) for i, p in enumerate((77, 81, 84, 89, 84, 89))]; [hit(38, 53 + i / 8, 26 + 7 * i) for i in range(8)]; whoosh(52.4, 54, .4, 220, 9000)
hit(49, 54, 112); tune(54, 0, 6, 114); tuba(54, 0, 6, 114); beat(54, 6); [n(4, p, 54, 3, 78) for p in (50, 58, 62, 65)]; [n(4, p, 57, 2.9, 78) for p in (50, 57, 62, 69)]; [(slide(54 + i * .69, 55.7 + i * .69, .035, 500 + 40 * i, 1500 + 60 * i, .3 * (-1) ** i), ding(55.8 + i * .69, .07, 1864.7 + 200 * (i % 3))) for i in range(5)]
# 14.95: and the humans?
plink(59.8, (70, 72, 77), 80); [n(4, p, 60, 2, 46) for p in (53, 57, 60)]
# 15.55: outside. The same tune, taking its time
whoosh(61.8, 62.25, .22, 400, 8000); tune(62.2, 0, 6, 96, ((12, 12, 1), (4, 0, .8), (4, -12, .7)), .98); [n(4, p, 62.2 + i * 2, 2, 62) for i, c in enumerate(((46, 53, 62), (43, 50, 58), (41, 53, 60))) for p in c]; [hat(62.2 + i / 2, .05 + .05 * (i % 2), .04) for i in range(12)]; [kick(62.2 + i, .5) for i in range(0, 6, 2)]; [n(3, p, 62.2 + i, .4, 78) for i, p in enumerate((46, 53, 43, 50, 41, 48))]; [bird(b, .05, f, p) for b, f, p in ((63.1, 3300, -.6), (65.6, 3900, .6), (75.0, 3500, -.5), (78, 3900, .5), (81.3, 3300, -.6), (84.6, 3700, .6))]
plink(68.5, (69, 72, 74), 78); [n(4, p, 72, 3.8, 52) for p in (46, 53, 62)]; plink(74.1, (77, 82), 74, 5, .5)
# 18.98: come along. They leave with their tune
oom(76, 5, 82); tune(77, 0, 4, 84, ((7, -12, 1), (6, 0, .7))); wheels(78.2, 3.4, .15)
# 20.25: one stays. A bite, a wink
crunch(81 + .95, .30); [crunch(82.75 + i * .5, .09) for i in range(4)]; ding(83.35, .26, 2093); [n(c, p, 84.18, .5, 104) for c, p in ((0, 70), (1, 74), (2, 65), (5, 89))]; timp(84.18); plink(85, (70, 74, 77, 82), 90, 6, .25); whoosh(86, 87.05, .4, 250, 9000)
# 21.75: the name
hit(49, 87, 118); tune(87, 0, 6, 118); tuba(87, 0, 6, 118); beat(87, 6, 1.05); [timp(87 + i, p) for i, p in ((0, 46), (1, 41), (2, 46), (3, 41), (4, 46), (5, 41), (5.5, 41))]; [n(4, p, 87, 5.9, 84) for p in (50, 58, 62, 65)]; [n(5, p, 87 + i * .5, .5, 72) for i, p in enumerate((82, 86, 89, 94, 89, 86, 82, 86, 89, 94, 96, 98))]
hit(49, 93, 114); kick(93, 1.); timp(93, 46, 122); [n(c, p, 93, 1.8, v) for c, p, v in ((0, 74, 118), (0, 70, 108), (1, 65, 112), (1, 62, 108), (2, 58, 106), (4, 46, 96), (4, 70, 90), (10, 34, 122))]
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 56, 112, 58), (1, 61, 108, 74), (2, 60, 104, 44), (3, 45, 118, 50), (4, 48, 104, 64), (5, 9, 112, 80), (6, 13, 118, 54), (7, 70, 116, 60), (8, 47, 127, 64), (10, 58, 124, 64), (11, 32, 122, 60), (12, 73, 118, 70), (9, 0, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/museum-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- the voices: every line of js/words.js, from assets/sounds/voice. The music steps back while somebody talks
here = os.path.dirname(os.path.abspath(__file__)); words = open(os.path.join(here, '../js/words.js')).read(); words = words[words.index('export const SAID'):]; words = words.replace('"g8"', '"g0"') if 'no-name' in sys.argv else words; VO = np.zeros(len(x)); LOW = np.ones(len(x)); GAIN = {'guide': 1., 'pip': 1., 'bolt': 1.05, 'dot': 1.}
for id_, who, bar in re.findall(r'\["(\w+)", "(\w+)", ([\d.]+), "', words):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(here, '../assets/sounds/voice', id_ + '.mp3'), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout; a = np.frombuffer(raw, np.float32).astype(float)
    a = F(a, 95, 12000); a = np.tanh(a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * .42) * .62 * GAIN.get(who, 1); i = int(float(bar) * 4 * BEAT * SR); VO[i:i + len(a)] += a; LOW[max(0, i - 4800):i + len(a) + 2400] = .70 if id_ in ('g4', 'g5', 'g7', 'h2') else 1
smooth = lambda a, k: uniform_filter1d(a, int(k), mode='constant'); env = smooth((np.abs(VO) > .02).astype(float), .22 * SR); env = np.clip(env * 2.4, 0, 1); env = smooth(env, .06 * SR)
y = instruments(); L = min(len(y), len(x)); q = np.arange(len(x)) / SR / BEAT; duck = np.ones(len(x))
for b in KICKS: d = q - b; w = (d >= 0) & (d < .8); duck[w] = np.minimum(duck[w], .5 + .5 * np.clip(d[w] / .55, 0, 1))
x *= .8; x[:L] += y[:L] * duck[:L, None] * 1.5; LOW = uniform_filter1d(LOW, 4800); x *= ((1 - .62 * env) * LOW)[:, None]; x += VO[:, None] * 1.12; x = x[:N]
x = np.tanh(x * (1.0)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
