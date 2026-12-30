"""La Rejouissance from Handel's Royal Fireworks (1749) as the theme of the news, and every voice in its place.
The beat, whooshes, the snore and the light switch are made from numbers here. Notes: Mutopia Project (public domain). Instruments: FluidR3 GM (MIT). Voices: Kokoro 82M (Apache 2.0).
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav [no-name]"""
import os, re, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 14 / 30, 48000, 88; N = int(round(END * BEAT * SR)); R = np.random.default_rng(4); ev = []; x = np.zeros((N + SR * 4, 2))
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
def ding(b, v=.25, f=1568): t = T(1.4); put(sum(np.sin(2 * np.pi * f * k * t) * a * np.exp(-t * d) for k, a, d in ((1, 1, 3), (2.76, .4, 6), (5.4, .2, 10))), b, v)
def click(b, v=.3, f=2400, pan=0.): t = T(.05); put(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + F(R.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 240) * .8, b, v, pan)
def key(b, v=.2, pan=0.): click(b, v, 1500 + 900 * R.random(), pan); thud(b, v * .16, pan)
def kick(b, v=.9): t = T(.32); put(np.sin(2 * np.pi * np.cumsum(46 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 9) + F(R.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 300) * .25, b, v); KICKS.append(b)
def clap(b, v=.4): t = T(.22); w = F(R.standard_normal(len(t)), 900, 7000); put(w * (np.exp(-t * 22) + sum((t > d) * np.exp(-(t - d) * 160) for d in (0, .011, .022)) * .8), b, v)
def hat(b, v=.12, l=.05, pan=.2): t = T(l * 3); put(F(R.standard_normal(len(t)), 7000, 16000) * np.exp(-t / l * 1.4), b, v, pan)
def cells(b, l=.45, v=.07, up=1): [click(b + l * (k / 26) ** .8 / BEAT, v * (1 - k / 40), 900 + 90 * (k if up else 26 - k) + 200 * R.random(), (R.random() - .5) * 1.6) for k in range(26)]
KICKS = []
# ---- Handel: (beat, note, length) in bars of four beats
H = {0: [(3.5, 69, .5)],
  1: [(0, 74, .5), (.5, 74, .5), (1, 74, .5), (1.5, 74, .5), (2, 74, .25), (2.25, 76, .25), (2.5, 78, .25), (2.75, 76, .25), (3, 74, .5), (3.5, 74, .25), (3.75, 76, .25)],
  2: [(0, 78, .5), (.5, 78, .5), (1, 78, .5), (1.5, 78, .5), (2, 78, .25), (2.25, 79, .25), (2.5, 81, .25), (2.75, 79, .25), (3, 78, .5), (3.5, 78, .25), (3.75, 79, .25)],
  3: [(0, 81, .5), (.5, 81, .5), (1, 81, .5), (1.5, 81, .5), (2, 81, 1.4), (3.5, 86, .5)],
  4: [(0, 81, .5), (.5, 78, .5), (1.5, 86, .5), (2, 81, .5), (2.5, 78, .5), (3.5, 81, .5)],
  5: [(0, 81, .5), (.5, 83, .25), (.75, 81, .25), (1, 79, .5), (1.5, 78, .5), (2, 76, 1.4), (3.5, 81, .5)],
  18: [(0, 83, .75), (.75, 79, .25), (1, 81, .75), (1.75, 78, .25), (2, 79, .5), (2.5, 78, .25), (2.75, 76, .25), (3, 81, .5), (3.5, 79, .5)],
  19: [(0, 78, .75), (.75, 76, .25), (1, 76, .75), (1.75, 74, .25), (2, 74, 2.)]}
def tune(at, k, v=108, chs=((0, 0, 1), (1, -12, .9)), a=0, z=4, short=.9, minor=0): [n(c, p + up - (minor if p % 12 in (6, 11, 1) else 0), at * 4 + s, l * short, v * w * (1.08 if s % 1 == 0 else .94)) for s, p, l in H[k] if a <= s < z for c, up, w in chs]
ALL = ((0, 0, 1), (0, -12, .8), (1, -12, 1), (2, -12, .9), (1, 0, .7))
def bass(at, roots, v=108, l=1., ch=10): [n(ch, roots[int(s / 8 / l * len(roots)) % len(roots)] + (12 if s % 4 == 3 else 0), at * 4 + s / 2, .4, v * (1 if s % 2 == 0 else .8)) for s in range(int(8 * l))]
def beat(at, l=1., v=1.): [kick(at * 4 + i, .9 * v) for i in range(int(4 * l))]; [clap(at * 4 + i, .4 * v) for i in range(int(4 * l)) if i % 2]; [hat(at * 4 + i / 4, (.05, .035, .13, .04)[i % 4] * v, .09 if i % 4 == 2 else .03, .3 * (-1) ** i) for i in range(int(16 * l))]
def pulse(at, l=1., notes=(50, 57, 62, 57), v=62): [n(3, notes[i % len(notes)], at * 4 + i / 2, .3, v * (1.15 if i % 4 == 0 else .9)) for i in range(int(round(8 * l)))]; [hat(at * 4 + i / 2, .035 + .03 * (i % 2), .03) for i in range(int(round(8 * l)))]
def timp(b, p=38, v=112): n(8, p, b, .8, v)
def sting(b, top=81):                                         # three short brass notes when the place changes
    whoosh(b - .5, b, .30, 300, 7000); [n(c, p + up, b + s, l, v) for s, p, l, v in ((0, top - 7, .22, 96), (.25, top - 7, .22, 96), (.5, top, .7, 108)) for c, up in ((0, 0), (1, -12), (2, -12))]; timp(b, 38, 100); timp(b + .5, 45, 106); hit(49, b + .5, 62)
# 0: breaking news
tune(0, 1, 118, ALL); bass(0, (38, 38, 38, 45), 116); beat(0, 1, 1.05); hit(49, 0, 118); [timp(i, 38 if i % 2 == 0 else 45) for i in (0, .5, 1, 1.5, 2, 3)]; [n(4, p, 0, 3.8, 84) for p in (50, 57, 62, 66)]; whoosh(3.5, 4.1, .4, 300, 8000)
# 1: good evening
[n(c, p, 4, .5, 108) for c, p in ((0, 78), (1, 66), (2, 62), (8, 38))]; pulse(1, 2.5); [n(11, p, b, .5, 88) for b, p in ((6, 38), (8, 45), (10, 38), (12, 45))]; b0 = 8.15; [n(c, p, b0, l, v) for c, p, l, v in ((1, 50, .3, 92), (1, 57, .3, 92), (8, 38, .8, 108))]; thud(b0, .5)
# 3.625: over to the server
sting(14.5); pulse(3.875, 1.375, (50, 57, 62, 57), 54); hum = T(8.4); HUM = lambda b, s, v=.05: put((np.sin(2 * np.pi * 98 * T(s)) + .5 * np.sin(2 * np.pi * 196.6 * T(s)) + .16 * F(R.standard_normal(int(s * SR)), 300, 2400)) * np.clip(np.minimum(T(s), s - T(s)) * 8, 0, 1), b, v); HUM(14.5, 1.62 * 4 * BEAT); knock(18.9, .4, 900)
# 5.25: and now? Nothing but the server
HUM(21, 1.25 * 4 * BEAT, .09); whoosh(20.7, 21.1, .3, 400, 6000); click(23.2, .22, 1800); [n(3, p, 25.2 + i / 4, .2, 84) for i, p in enumerate((69, 74, 78))]
# 6.5: the witnesses
sting(26, 83); [n(3, p + 12, 27 + s, l * .5, 74) for s, p, l in H[1] if s < 3.4]; [n(11, p, 27 + i, .4, 88) for i, p in enumerate((38, 45, 38))]
# the guard: a cradle song, and a snore
[n(12, p, 30.5 + i * .5, .6, 70) for i, p in enumerate((78, 81, 86, 81, 78, 81, 76))]; [n(6, p, 30.5, 3.6, 46) for p in (62, 66)]
def snore(b, s, v, up): t = T(s); f = (74 + 16 * np.sin(np.pi * t / s)) * up; buzz = (((np.cumsum(f) / SR) % 1) ** 3 - .25) * (.55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(23 + 6 * t) / SR))); put((F(buzz, 180, 1500) * 1.6 + F(R.standard_normal(len(t)), 700, 2600) * .30) * np.sin(np.pi * t / s) ** .8, b, v)
snore(30.75, .92, .62, 1.); snore(33.0, .72, .30, 1.9)
# the expert: the tune, but flat
whoosh(34.2, 34.6, .25, 400, 6000); [n(c, 62 + up, 34.75 + s, l * .5, 74) for s, _, l in H[1] + [(4 + a, b, c) for a, b, c in H[2][:7]] if s < 5.4 for c, up in ((3, 0), (3, 12))]; t = T(1.2); put(np.sin(2 * np.pi * 587.33 * T(2.45)) * np.clip(np.minimum(T(2.45), 2.45 - T(2.45)) * 20, 0, 1), 34.8, .045)
# 10.125: but somebody did try
thud(40.5, .9); timp(40.5, 38, 118); [n(4, p, 40.5, 4, 80) for p in (38, 45, 50, 53)]; [hit(38, 42.6 + i / 8, 20 + 3.4 * i) for i in range(15)]; whoosh(42.6, 44.5, .3, 160, 3400)
# Kevin: the same tune in the dark
hit(49, 44.5, 60); timp(44.5, 38, 100); [n(7, p - 24 - (1 if p % 12 == 6 else 0), 44.75 + s, l * .55, 90) for s, p, l in H[1] + [(4 + a, b, c) for a, b, c in H[2][:7]] if s < 6.4]; [n(11, p, 44.75 + i, .4, 96) for i, p in enumerate((38, 45, 38, 45, 41, 45, 38))]; [hat(45.25 + i, .05) for i in range(7)]; t = T(.9); put(F(R.standard_normal(len(t)), 300, 2200) * np.sin(np.pi * t / .9) ** 1.4 * .8, 50.7, .22)
# 13: so who?
HUM(52, .75 * 4 * BEAT, .07); [n(3, p, 52 + i / 2, .3, 70 + i * 4) for i, p in enumerate((62, 62, 64, 64, 66, 69))]; whoosh(53.6, 55, .35, 200, 7000)
# 13.75: this did
sting(55, 86); pulse(14, .5, (50, 57, 62, 57), 60); [hit(38, 57 + i / 8, 26 + 8 * i) for i in range(10)]; whoosh(57, 58.25, .4, 250, 8000)
hit(49, 58.25, 112); [n(c, p + up, 58.25 + s, l * .9, 114) for s, p, l in H[1][:5] + [(2 + a, b, c) for a, b, c in H[3][:4]] if s < 4.6 for c, up in ((0, 0), (1, -12), (2, -12), (0, -12))]; [kick(58.25 + i, .9) for i in range(5)]; [clap(59.25 + i * 2, .4) for i in range(2)]; [n(10, p, 58.25 + i / 2, .4, 112) for i, p in enumerate((38, 38, 38, 45, 38, 38, 33, 45, 38))]; [click(58.3 + 2.8 * (i / 44) ** 1.5, .10, 1500 + 20 * i, (-1) ** i * .5) for i in range(44)]; ding(61.1, .26, 1174.7); ding(61.6, .22, 1760)
# 15.75: the weather, in a lift
whoosh(62.5, 63.1, .3, 400, 7000); BOS = lambda b0, k: [n(6, p - 0, b0 + s, l, 84) for s, p, l in H[k]]; BOS(63, 5); [n(6, p, 67 + s, l, 80) for s, p, l in H[4] if s < 2.8]
for i, ch in enumerate(((62, 66, 69, 73), (59, 62, 66, 69), (64, 67, 71, 74), (57, 61, 67, 71))): [n(4, p, 63 + i * 1.75, 1.6, 50) for p in ch]
[n(11, p, 63 + i, .8, 92) for i, p in enumerate((38, 45, 35, 42, 40, 45, 38))]; [hat(63 + i / 2, .05 + .04 * (i % 2), .03) for i in range(14)]; [knock(63 + b, .13, 1100, .4) for b in (0, .75, 1.5, 2.5, 3.25, 4, 4.75, 5.5, 6.5)]
# 17.5: in other news
[n(4, p, 70, 3.2, 62) for p in (50, 57, 62, 66)]; pulse(17.5, .8, (50, 57, 62, 57), 52); click(75.2, .15, 1500)
[n(4, p, 75.4, 2.4, 60) for p in (50, 57, 62, 66)]; n(12, 86, 77.2, 1, 62)
thud(78.08, .55); click(78.08, .75, 900); click(78.11, .5, 2100)                    # the light goes out
# 20: the name
for at, k, r in ((20, 1, (38, 38, 38, 45)), (21, 19, (45, 45, 38, 38))): tune(at, k, 116, ALL); bass(at, r, 114, 1 if k == 1 else .5); beat(at, 1 if k == 1 else .5, 1)
whoosh(79.4, 80.05, .4, 300, 8000); hit(49, 80, 118); [timp(80 + i, 38 if i % 2 == 0 else 45) for i in (0, .5, 1, 2, 3, 4, 5, 6)]; [n(4, p, 80, 3.9, 84) for p in (50, 57, 62, 66)]; [n(c, p, 86, 1.9, v) for c, p, v in ((0, 74, 118), (0, 66, 106), (1, 62, 112), (1, 69, 110), (2, 57, 104), (4, 50, 96), (4, 74, 90), (10, 38, 116), (8, 38, 122))]; kick(86, 1.); hit(49, 86, 112); [n(5, p, 80 + i * .5, .5, 74) for i, p in enumerate((86, 90, 93, 98, 93, 90, 86, 81))]
snore(86.7, .5, .22, 1.3)
def instruments():
    m = mido.MidiFile(ticks_per_beat=960); t = mido.MidiTrack(); m.tracks.append(t); t.append(mido.MetaMessage('set_tempo', tempo=500000)); z = lambda s: int(round(s * 1920))
    for ch, p, vol, pan in ((0, 56, 112, 58), (1, 61, 112, 74), (2, 60, 104, 44), (3, 45, 118, 50), (4, 48, 104, 64), (5, 9, 118, 80), (6, 11, 112, 54), (7, 71, 116, 60), (8, 47, 127, 64), (10, 38, 112, 64), (11, 32, 122, 60), (12, 8, 112, 70), (9, 0, 104, 64)): t.append(mido.Message('program_change', channel=ch, program=p)); t.append(mido.Message('control_change', channel=ch, control=7, value=vol)); t.append(mido.Message('control_change', channel=ch, control=10, value=pan)); t.append(mido.Message('control_change', channel=ch, control=91, value=70))
    now = 0
    for s, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])): d = max(0, z(max(0, s)) - now); now += d; t.append(mido.Message('note_on', channel=ch, note=int(p), velocity=v, time=d))
    f = '/tmp/news-tune'; m.save(f + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.6', '-r', str(SR), '-F', f + '.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', f + '.mid'], check=True, capture_output=True); return wavfile.read(f + '.wav')[1].astype(float) / 32768
# ---- the voices: every line of js/words.js, from assets/sounds/voice. The music steps back while somebody talks
here = os.path.dirname(os.path.abspath(__file__)); words = open(os.path.join(here, '../js/words.js')).read(); words = words[words.index('export const SAID'):]; words = words.replace('"d3"', '"d4"') if 'no-name' in sys.argv else words; VO = np.zeros(len(x)); LOW = np.ones(len(x)); GAIN = {'walrus': 1., 'duck': .95, 'sheep': 1.05, 'hippo': 1.08, 'raccoon': 1.15}
for id_, who, bar in re.findall(r'\["(\w+)", "(\w+)", ([\d.]+), "', words):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(here, '../assets/sounds/voice', id_ + '.mp3'), '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout; a = np.frombuffer(raw, np.float32).astype(float)
    a = F(a, 95, 12000); a = np.tanh(a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * .42) * .62 * GAIN.get(who, 1); i = int(float(bar) * 4 * BEAT * SR); VO[i:i + len(a)] += a; LOW[max(0, i - 4800):i + len(a) + 2400] = .70 if id_ in ('a3', 'a7') else 1
env = np.convolve((np.abs(VO) > .02).astype(float), np.ones(int(.22 * SR)) / int(.22 * SR), 'same'); env = np.clip(env * 2.4, 0, 1); env = np.convolve(env, np.ones(int(.06 * SR)) / int(.06 * SR), 'same')
y = instruments(); L = min(len(y), len(x)); q = np.arange(len(x)) / SR / BEAT; duck = np.ones(len(x))
for b in KICKS: d = q - b; w = (d >= 0) & (d < .8); duck[w] = np.minimum(duck[w], .5 + .5 * np.clip(d[w] / .55, 0, 1))
x *= .8; x[:L] += y[:L] * duck[:L, None] * 1.5; LOW = np.convolve(LOW, np.ones(4800) / 4800, 'same'); x *= ((1 - .62 * env) * LOW)[:, None]; x += VO[:, None] * 1.12; x = x[:N]
x = np.tanh(x * (1.0)) * .84; f = int(.25 * SR); x[-f:] *= np.linspace(1, 0, f)[:, None]; wavfile.write(sys.argv[1], SR, (x * 32767).astype(np.int16))
