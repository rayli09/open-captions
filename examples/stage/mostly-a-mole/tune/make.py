"""Old MacDonald Had a Farm (traditional) at 168 beats a minute, for a brass band that is in a hurry. Every animal plays its own four beats of the tune on its own instrument. The band stops for Dave,
a bassoon asks E-I-E-I, and the O is him. Written out here, played by FluidR3 GM (MIT) through fluidsynth; the crow, the gobble, the drill and the snap are made from numbers, the ticket machine
and the elephant are recordings. Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py FOLDER_WITH_SOUNDS OUT.wav"""
import glob, os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 168, 48000, 110; N = int(END * BEAT * SR); R = np.random.default_rng(5)
LEAD, TUBA, HORN, PIZZ, TPT, CLAR, TBN, BSN, BANJO, XYL = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
PROG = {LEAD: 58, TUBA: 58, HORN: 61, PIZZ: 45, TPT: 56, CLAR: 71, TBN: 57, BSN: 70, BANJO: 105, XYL: 13}; ev, pc = [], []
def n(ch, p, b, l, v): v = int(max(1, min(127, v))); ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
G, D, E, B, A = 67, 62, 64, 71, 69
VERSE = [(G, 1), (G, 1), (G, 1), (D, 1), (E, 1), (E, 1), (D, 2), (B, 1), (B, 1), (A, 1), (A, 1), (G, 3), (D, 1)]
HERE = [(G, 1), (G, 1), (G, 1), (D, .5), (D, .5), (G, 1), (G, 1), (G, 2), (G, .5), (G, .5), (G, 1), (G, .5), (G, .5), (G, 1), (G, .5), (G, .5), (G, .5), (G, .5), (G, 1), (G, 1)]
TUNE = VERSE[:-1] + [(D, 1)] + VERSE[:-1] + [(D, .5), (D, .5)] + HERE + VERSE; I, IV, V = (43, 59, 62, 67), (48, 60, 64, 67), (50, 60, 66, 69)
line = [I, I, IV, I, I, V, I, I]; CH = line + line + [I, I, I, I, IV, IV, V, V] + line                      # one chord for two beats
def tune(b0, l, voices, up=0, start=0, cut=.86):
    b = 0
    for p, d in TUNE:
        if start <= b < start + l - 1e-6:
            for ch, o, v in voices: n(ch, p + up + o, b0 + b - start, .3 if ch in (PIZZ, XYL, BANJO) else d * cut, v)
        b += d
def band(b0, l, up=0, start=0, v=1.):
    for k in range(int(l)):
        c = CH[(k + start) // 2 % len(CH)]; low = c[0] if k % 2 == 0 else c[0] - 5; n(TUBA, low - 12 + up, b0 + k, .5, 118 * v); n(PIZZ, low + up, b0 + k, .3, 88 * v)
        for p in c[1:]: n(HORN, p + up, b0 + k + .5, .2, 88 * v); n(BANJO, p + up + 12, b0 + k + .5, .2, 82 * v); n(BANJO, p + up + 12, b0 + k + .75, .15, 50 * v)
def drums(b0, l, v=1.):
    for k in range(int(l)):
        hit(36, b0 + k, 116 * v); hit(38, b0 + k + .5, 100 * v); hit(38, b0 + k + .75, 50 * v); k % 2 and hit(38, b0 + k + .25, 46 * v)
        for q in range(4): hit(42, b0 + k + q / 4, (78, 40, 66, 40)[q] * v)
        hit(54, b0 + k + .5, 58 * v)
def roll(b0, l, a=40, z=116):
    for k in range(int(l * 8)): hit(38, b0 + k / 8, a + (z - a) * k / (l * 8))
def blow(b, chord=(67, 71, 74, 79), v=118, l=.8):
    for p in chord: n(TPT, p, b, l, v); n(HORN, p - 12, b, l, v); n(TBN, p - 12, b, l, v * .9)
    n(TUBA, chord[0] - 36, b, l, 120); hit(36, b, 124); hit(49, b, 104)
full = ((TPT, 0, 118), (TPT, 12, 92), (CLAR, 12, 100), (TBN, -12, 112), (HORN, 0, 96))

# 0 the machine prints: bass and a woodblock, then the band sings E-I-E-I- and the O is the first animal
for k in range(4): n(TUBA, (31, 38, 31, 38)[k], k, .45, 108); n(PIZZ, (43, 50, 43, 50)[k], k + .5, .3, 92); hit(76, k + .5, 88); hit(77, k + .75, 70); hit(36, k, 104)
tune(4, 4, full, start=8); band(4, 4, start=8); drums(4, 3, .9); roll(7, 1)
# 8 fifteen animals, four beats each and then two: (instrument, octave)
WHO = [(58, -24), (72, 12), (71, 0), (56, 0), (70, -12), (40, 12), (12, 12), (57, -12), (13, 12), (75, 12), (21, 0), (68, 12), (11, 12), (70, -12), (58, -12)]
GO = [8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 50, 52, 54, 56, 60]
for i, (pr, o) in enumerate(WHO):
    b, l = GO[i], GO[i + 1] - GO[i]; pc.append((b * BEAT - .012, LEAD, pr)); tune(b, l, ((LEAD, o, 124), (LEAD, o + 12 if o < 0 else o - 12, 96)), start=b - 8, cut=.7); band(b, l, start=b - 8, v=.95); drums(b, l, .72 + .02 * i); hit((57, 55)[i % 2], b, 80)
    for k, p in enumerate((55, 59, 62)): i and n(TBN, p, b, .3, 100)
roll(59, 1, 60, 120)
# 60 nobody: 63 the bassoon asks, 65 the O
blow(60, (55, 59, 62, 67), 110, .3)
for k, p in enumerate((B, B, A, A)): n(BSN, p - 12, 62 + k * .72, .5, 116); n(PIZZ, p - 24, 62 + k * .72, .3, 92)
blow(65, (67, 71, 74, 79), 124, 1.2); tune(66, 3, ((TBN, -12, 118), (TUBA, -24, 118), (CLAR, 12, 100)), start=9); band(66, 3, start=9); drums(66, 3); roll(68, 1, 60, 122)
# 69 the parade: everybody, a fourth higher; 81 the questions on tiptoe; 91 the name
tune(69, 12, full + ((XYL, 12, 96),), up=5); band(69, 12, 5, v=1.05); drums(69, 12, 1.1); hit(49, 69, 118); hit(57, 75, 108)
for k in range(48): n(XYL, (84, 88, 91, 96, 91, 88)[k % 6], 69 + k / 4, .12, 44)
tune(81, 10, ((CLAR, 0, 112), (PIZZ, 12, 112), (XYL, 12, 96)), start=16); band(81, 10, start=16, v=.8); drums(81, 10, .7); roll(90, 1, 50, 120)
tune(91, 5, full + ((XYL, 24, 100),), start=8); band(91, 8, start=8, v=1.05); drums(91, 8, 1.12); hit(49, 91, 122); hit(49, 95, 116)
for k, p in enumerate((79, 83, 86, 83, 79, 74, 71)): n(TPT, p - 12, 95.5 + k * .5, .3, 106); n(CLAR, p, 95.5 + k * .5, .3, 104)
# 99 you: bass and woodblock again; 105 E-I-E-I-O, sorry
blow(99, (55, 59, 62, 67), 112, .3)
for k in range(3): n(TUBA, (31, 38, 31)[k], 99 + k, .45, 104); n(PIZZ, (43, 50, 43)[k], 99.5 + k, .3, 92); hit(76, 99.5 + k, 88)
blow(102, (60, 64, 67, 72), 118, .5)
for k, p in enumerate((B, B, A, A)): n(BSN, p - 12, 104 + k * .5, .35, 112); n(PIZZ, p - 24, 104 + k * .5, .3, 92)
n(TUBA, 31, 106, 1.2, 112); n(BSN, 43, 106, 1.2, 112); blow(108, (67, 71, 74, 79), 116, .35); hit(55, 108, 110)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((LEAD, 64, 122), (TUBA, 60, 112), (HORN, 44, 88), (PIZZ, 78, 96), (TPT, 74, 100), (CLAR, 86, 96), (TBN, 50, 100), (BSN, 64, 118), (BANJO, 96, 82), (XYL, 32, 88), (9, 64, 104)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev + [(t, ch, p, 0, .5) for t, ch, p in pc], key=lambda x: (x[0], x[4])):
    k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('program_change', channel=ch, program=p, time=k - now) if on == .5 else mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[2]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True)
_, x = wavfile.read(out); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float) / 32768
at = lambda b: int(b * BEAT * SR); env = np.ones(N)
for a, b, want in ((0, 4, .09), (4, 8, .13), *((8 + 4 * i, 12 + 4 * i, .125 + .0015 * i) for i in range(13)), (60, 65, .05), (65, 69, .14), (69, 81, .155), (81, 91, .125), (91, 99, .16), (99, 110, .085)):
    g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); env[at(a):at(b)] = min(g, 6)
w = int(.02 * SR); x *= np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N][:, None]
# ---- what is seen is heard
T = lambda s: np.arange(int(s * SR)) / SR
def load(name): a = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", glob.glob(f"{sys.argv[1]}/{name}.*")[0], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); a = a[np.argmax(np.abs(a) > .02 * np.abs(a).max()):]; return a / np.abs(a).max()
def put(a, b, v, pan=0): k = at(b); a = a[:max(0, N - k)]; x[k:k + len(a), 0] += a * v * (1 - max(0, pan)); x[k:k + len(a), 1] += a * v * (1 + min(0, pan))
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a); one = lambda a: a / np.abs(a).max()
def voice(f, amp, forms=((900, .5), (1500, 1), (2900, .5))): ph = 2 * np.pi * np.cumsum(f) / SR; s = 2 * ((ph / 2 / np.pi) % 1) - 1 + .15 * R.standard_normal(len(f)); return one(sum(g * F(s, c * .8, c * 1.25) for c, g in forms) * amp)
def notes(pts, s): t = T(s); return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])
def crow(): s = 1.0; t = T(s); return voice(notes([(0, 420), (.09, 640), (.13, 480), (.2, 700), (.25, 560), (.36, 860), (.62, 820), (1, 430)], s) * (1 + .02 * np.sin(2 * np.pi * 34 * t)), notes([(0, 0), (.02, 1), (.09, .8), (.12, .1), (.15, 1), (.22, .15), (.26, 1), (.7, .9), (1, 0)], s))
def gobble(): s = .8; t = T(s); return voice(notes([(0, 620), (.15, 760), (.8, 380)], s) * (1 + .22 * np.sin(2 * np.pi * 15 * t)), (.5 + .5 * np.sin(2 * np.pi * 15 * t - 1)) ** 1.5 * notes([(0, 0), (.03, 1), (.6, .8), (.8, 0)], s), ((700, 1), (1200, .8), (2400, .3)))
def snore(): s = .62; t = T(s); return one(F(R.standard_normal(len(t)), 120, 900) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 27 * t))) * np.sin(np.pi * t / s) ** 1.2)
def drill(s): t = T(s); return one((np.sin(2 * np.pi * 95 * t) > .3) * R.standard_normal(len(t)) * .5 + np.sin(2 * np.pi * 95 * t) + .6 * np.sign(np.sin(2 * np.pi * 47 * t))) * np.minimum(1, np.minimum(t, s - t) * 60)
def pop(f=500, s=.09): t = T(s); return np.sin(2 * np.pi * np.cumsum(f + 900 * t / s) / SR) * np.exp(-t * 38)
def squeak(): t = T(.13); return np.sin(2 * np.pi * np.cumsum(1500 + 900 * np.sin(np.pi * t / .13)) / SR) * np.sin(np.pi * t / .13) ** .6
def twang(f): t = T(.3); return sum(np.sin(2 * np.pi * f * h * t * (1 + .04 * np.exp(-t * 20))) / h for h in (1, 2, 3, 5)) * np.exp(-t * 16)
def slam(): t = T(.4); return one(R.standard_normal(len(t)) * np.exp(-t * 70) + 1.5 * np.sin(2 * np.pi * (70 * t + 3 * (1 - np.exp(-t * 40)))) * np.exp(-t * 12))
def step(): t = T(.09); return F(R.standard_normal(len(t)), 300, 1800) * np.exp(-t * 60) * 2
def zip_(): t = T(BEAT * .22); return one(F(np.sign(np.sin(2 * np.pi * 210 * t)) + .5 * R.standard_normal(len(t)), 700, 5000)) * np.minimum(1, np.minimum(t, t[-1] - t) * 300)
def prints(b, l, v=.12, every=.25):                                      # one line of the ticket for every pull of the paper
    for k in range(int(l / every)): put(zip_(), b + k * every, v, .1)
P = load('printer')[:int(1.6 * SR)]; P = P * np.minimum(1, (len(P) - np.arange(len(P))) / 4000)
prints(0, 2.25, .15); put(P[:int(1 * SR)], 0, .22)
for b in (3, 4, 5): put(slam(), b, .42)
S = lambda i: GO[i]
for k in range(6): put(drill(BEAT * .36), S(0) + .95 + k * .5, .22, .4)
for d in (1.5, 2.25, 3): put(squeak(), S(1) + d, .30, -.4); put(slam(), S(1) + d, .16, -.4)
for k in range(12): put(pop(700 + 120 * (k % 3), .05), S(2) + (1.2, 1.8, 2.4, 3)[k // 3 % 4] + (k % 3) * .08, .3, .4)
put(crow(), S(3) + 1.2, .46, .3)
for k in range(5): put(pop(300 + 40 * (k % 2), .1), S(4) + 1 + k * .75, .26, .3)
for d in (1.5, 2.5): put(slam(), S(5) + d, .26, -.4)
for k, d in enumerate((1.5, 2.25, 3)): put(pop(600 + 200 * k, .1), S(6) + d, .42, .3)
put(voice(notes([(0, 90), (.7, 150)], .7), notes([(0, 0), (.1, .5), (.7, 0)], .7) * (np.sin(2 * np.pi * 19 * T(.7)) > 0), ((400, 1), (800, .5))), S(7) + .9, .2, .3); put(slam(), S(7) + 3.15, .62, .3)
for i in range(26): put(twang(330 + 40 * (i * 7 % 9)), S(8) + (1.5 if i % 2 else 2.5) + .012 * i + .42, .085, -.6 + (i % 5) * .2)
for k in range(8): put(step(), S(9) + k / 2, .30, -.5 + k * .13); k > 3 and put(step(), S(9) + k / 2 + .25, .30, .7 - k * .1)
for d in (.8, 1.1): put(pop(240, .12), S(10) + d, .26, .2)
for d in (.4,): put(snore(), S(11) + d, .42, .3)
put(pop(500, .1), S(12) + .8, .3, .3); put(voice(notes([(0, 130), (.3, 90)], .3), notes([(0, 0), (.03, 1), (.3, 0)], .3) * (np.sin(2 * np.pi * 38 * T(.3)) > -.3), ((500, 1), (1100, .7))), S(13) + .8, .42, .3)
put(load('elephant'), S(14) + 1.9, .42, .3)
prints(60, 1.5, .16); put(slam(), 62, .36); put(slam(), 63.44, .26)
for k in range(3): put(pop(500, .06), 64.16 + k * .28, .3)
 put(gobble(), 67, .50, .3)
prints(81, 1, .12); put(slam(), 88, .4, .4)
for b in (83.5, 85, 86.5): put(pop(700, .09), b, .4, .4)
put(slam(), 91, .3); prints(99, 1.5, .15); put(slam(), 101, .26); put(slam(), 102, .45); put(slam(), 106, .36)
fade = int(.4 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
x = np.tanh(x * 1.5) / 1.5; x *= .70 / np.abs(x).max(); wavfile.write(out, SR, (x * 32767).astype(np.int16))
