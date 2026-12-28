"""Mozart's Piano Sonata no. 16 in C (K. 545), first movement, at 168 beats a minute: the tune while a thing lies there, the running scales while the pen draws. Written out here,
played by FluidR3 GM (MIT) through fluidsynth. Every thud is where a thing lands, every scratch where the pen draws; the croaks, boings and the duck are made from numbers.
Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py FOLDER_WITH_SOUNDS OUT.wav      (the sounds: rubberduck and Kenney, CC0, and our own)"""
import glob, os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 168, 48000, 118.5; N = int(END * BEAT * SR); R = np.random.default_rng(5); PRE = .5   # everything lands half a beat after the cut
PIANO, PIZZ, BASS, GLOCK, BSN, STR, BRASS, FL, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8
PROG = {PIANO: 0, PIZZ: 45, BASS: 32, GLOCK: 9, BSN: 70, STR: 48, BRASS: 61, FL: 73, TIMP: 47}; ev = []
def n(ch, p, b, l, v): v = int(max(1, min(127, v))); b += PRE; ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append(((b + PRE) * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune: note, beats
TUNE = [(72, 2), (76, 1), (79, 1), (71, 1.5), (72, .25), (74, .25), (72, 2), (81, 2), (79, 1), (84, 1), (79, 1), (77, .5), (76, .25), (77, .25), (76, 2)]
CH = [(48, 55, 52, 55)] * 2 + [(50, 55, 53, 55), (48, 55, 52, 55)] + [(48, 57, 53, 57), (48, 55, 52, 55), (47, 55, 50, 55), (48, 55, 52, 55)]
WHITE = [0, 2, 4, 5, 7, 9, 11]
def tune(b0, up=0, voices=((PIANO, 0, 100),), minor=False, upto=16, start=0, speed=1):
    b = 0
    for p, l in TUNE:
        if start <= b < upto:
            q = p - (1 if minor and p % 12 in (4, 9, 11) and p % 12 != 11 else 0)
            for ch, o, v in voices: n(ch, q + up + o, b0 + (b - start) * speed, min(l, .9 if ch == PIZZ else l) * .92 * speed, v)
        b += l
def alberti(b0, beats, up=0, v=70, minor=False, start=0, chords=CH, ch=PIANO):
    for k in range(int(beats * 2)):
        c = chords[int((k / 2 + start) // 2) % len(chords)]; p = c[k % 4]; p -= 1 if minor and p % 12 in (4, 9) else 0; n(ch, p + up, b0 + k / 2, .45, v * (1.1 if k % 4 == 0 else .92))
def low(b0, beats, up=0, v=96, start=0, chords=CH):
    for k in range(int(beats)): c = chords[int((k + start) // 2) % len(chords)]; p = c[0] if k % 2 == 0 else c[1] - 12; n(BASS, p + up - 12, b0 + k, .7, v)
def drums(b0, beats, v=1, busy=False, back=True):
    for k in range(int(beats)):
        hit(36, b0 + k, 104 * v if k % 2 == 0 or busy else 0); (hit(38, b0 + k, 86 * v) if k % 2 and back else None)
        for x in (0, .25, .5, .75): hit(42, b0 + k + x, (62 if x == .5 else 34) * v)
def scale(b0, first, beats=4, up=0, v=92, voices=((PIANO, 0), (PIZZ, 0))):   # one bar of the running scales: an eighth, then sixteenths up and down
    o, d = divmod(first, 12); i = min(range(7), key=lambda k: abs(WHITE[k] - d)) + 7 * o; steps = [0] + list(range(1, 8)) + list(range(6, -1, -1)); t = 0
    for k, s in enumerate(steps):
        if t >= beats: break
        j = i + s; p = WHITE[j % 7] + 12 * (j // 7) + up
        for ch, a in voices: n(ch, p + a, b0 + t, .24 if k else .45, v + (8 if k == 7 else 0))
        t += .5 if k == 0 else .25
def blow(b, chord, v=112, short=.4):
    for p in chord: n(STR, p, b, short, v); n(BRASS, p - 12, b, short, v * .86); n(PIANO, p, b, short, v)
    n(TIMP, chord[0] - 24 if chord[0] > 60 else chord[0] - 12, b, .5, v); hit(36, b, 122); hit(49, b, 84)

# 0 the crocodile: the tune, as in every piano lesson; at 6 it bites
tune(0, voices=((PIANO, 0, 104), (PIZZ, 0, 70)), upto=8); alberti(0, 8, v=72); low(0, 8, v=80); drums(2, 6, .7, back=False); 
tune(8, voices=((PIANO, 0, 106), (BSN, -24, 96)), start=8, upto=12); alberti(8, 4, start=8); low(8, 4, start=8); drums(8, 4, .95)
# 12 the bicycle, 20 the balloon, 28 the kiwi: the scales, one bar lower each time, while the pen runs
for i, (b, first) in enumerate(((12, 69), (16, 67), (20, 65), (24, 64))): scale(b, first, voices=((PIANO, 0), (PIZZ, 0), (FL, 12 if i > 1 else 0))); low(b, 4, chords=[[(53, 57, 60), (52, 55, 60), (50, 53, 57), (48, 52, 55)][i]] * 9, up=0); drums(b, 4, .95); [n(STR, p, b, 3.8, 58) for p in [(65, 69, 72), (64, 67, 72), (62, 65, 69), (60, 64, 67)][i]]
scale(28, 62, voices=((BSN, -12), (PIZZ, 0)), v=100); low(28, 4, chords=[(50, 57, 53)] * 4); drums(28, 4, .8, back=False)
for k, p in enumerate((69, 71, 72, 71, 69, 67, 65, 64, 65, 67, 69, 67, 65, 64, 62, 60)): n(PIANO, p + 12, 32 + k / 4, .24, 98); n(PIZZ, p, 32 + k / 4, .24, 84)
low(32, 4, chords=[(41, 48, 45), (43, 50, 47)]); drums(32, 4, 1)
# 36 the elephant: the tune in the bassoon and brass, low; 42 the snail that runs: flutes, late
tune(36, -24, voices=((BSN, 0, 116), (BRASS, 0, 92), (PIANO, 12, 80)), upto=6); low(36, 6); drums(36, 6, 1); [n(PIZZ, p, 36.5 + k, .3, 84) for k in range(6) for p in (60, 64, 67)]
for k in range(12): p = (79, 76, 72, 76, 74, 71, 67, 71, 74, 77, 81, 83)[k]; n(FL, p + 12, 42 + k / 2, .4, 96); n(GLOCK, p + 12, 42 + k / 2, .4, 74); n(PIZZ, p, 42 + k / 2, .4, 88)
low(42, 6, chords=[(48, 55, 52), (43, 50, 47), (43, 50, 47)]); drums(42, 6, 1); [hit(76 + k % 2, 45 + k / 2, 88) for k in range(6)]
# 48 crab, 54 submarine, 60 dolphin, 64 penguin, 68 Dave: a key higher every time, the band gets larger
for b, up, l, minor, vo in ((48, 5, 6, False, ((PIANO, 0, 106), (PIZZ, 0, 90))), (54, 0, 6, True, ((BSN, -12, 112), (PIANO, 0, 92))), (60, 2, 4, False, ((PIANO, 0, 108), (FL, 12, 84))), (64, 4, 4, False, ((PIANO, 0, 110), (STR, 0, 84), (GLOCK, 12, 70))), (68, 5, 4, False, ((PIANO, 0, 112), (BRASS, -12, 88), (FL, 12, 88)))):
    tune(b, up, vo, minor, upto=l * 2, speed=.5); alberti(b, l, up, 66, minor); low(b, l, up, 104); drums(b, l, 1.05, busy=b >= 60)
    for k in range(4): hit(38, b + l - 1 + k / 4, 40 + 16 * k)
# 72 the duck: one bassoon, and nothing
blow(72, (72, 76, 79), 96)
for p, b, l in ((60, 73, .8), (64, 74, .4), (67, 74.5, .4)): n(BSN, p - 12, b, l, 94)
n(PIZZ, 59, 75.25, .3, 80); n(PIZZ, 60, 76, .3, 88)
for k, p in enumerate((72, 76, 79, 84)): n(PIANO, p, 77.5 + k / 4, .4, 84)
blow(78.5, (72, 76, 79, 84), 104); n(PIZZ, 48, 79, .3, 90)
# 80 the napkin: the scales over one low note, until the building stands
for i, first in enumerate((67, 69)): scale(80 + 4 * i, first, v=98 + 6 * i, voices=((PIANO, 0), (PIZZ, 0), (STR, 0)))
for k in range(16): n(BASS, 43 - 12 * (k % 2), 80 + k / 2, .4, 96 + k)
drums(80, 8, 1, busy=True); [n(STR, p, 80, 7.8, 60) for p in (55, 62, 65, 71)]; [hit(38, 87 + k / 8, 44 + 9 * k) for k in range(8)]; [n(TIMP, 31, 86 + k / 4, .3, 70 + 6 * k) for k in range(8)]
# 88 what have you got: a note for every thing that falls; 93 all of it finds its place; 94.5 the pen; 97.5 the pilot; 100 it flies
for b, p in ((0, 60), (.5, 64), (.75, 67), (1, 72), (1.5, 74), (2, 76), (2.5, 67), (3, 79), (3.25, 81), (3.5, 83), (4, 84)): n(PIANO, p, 88 + b, .4, 108); n(PIZZ, p - 12, 88 + b, .4, 108); n(BASS, p - 24 if p < 70 else p - 36, 88 + b, .4, 100)
for k in range(8): p = (84, 83, 81, 79, 77, 76, 74, 72)[k]; n(GLOCK, p + 12, 92 + k / 4, .3, 78); n(FL, p + 12, 92 + k / 4, .3, 84)
for i, (b, f) in enumerate(((94, 65), (96, 67))): scale(b, f, 2, v=104, voices=((PIANO, 0), (PIZZ, 0), (STR, 12)))
low(94, 6, chords=[(41, 48, 45), (43, 50, 47), (43, 50, 47)]); drums(94, 3.5, 1.05, busy=True); blow(97.5, (67, 71, 74, 77), 104)
for k in range(16): n(STR, (67, 71, 74, 77)[k % 4] + 12 * (k // 8), 98 + k / 8, .2, 74 + 3 * k); hit(38, 98 + k / 8, 40 + 5 * k); n(TIMP, 43, 98 + k / 8, .2, 60 + 4 * k)
tune(100, 0, ((PIANO, 12, 116), (STR, 0, 112), (STR, 12, 104), (BRASS, 0, 108), (GLOCK, 12, 88), (FL, 12, 96)), upto=8); alberti(100, 8, v=88); low(100, 8, v=112); drums(100, 8, 1.15, busy=True); hit(49, 100, 118); hit(49, 104, 100)
for k in range(32): n(PIZZ, (72, 76, 79, 84, 79, 76)[k % 6], 100 + k / 4, .24, 74)
# 108 the name; the crocodile comes back on the last bar of the tune
tune(108, 0, ((PIANO, 0, 114), (STR, 0, 100), (GLOCK, 12, 80)), start=8, upto=12); alberti(108, 4, start=8, v=80); low(108, 4, start=8, v=108); drums(108, 3.3, 1.05, busy=True); hit(49, 108, 104)
for k in range(5): n(BSN, (43, 42, 43, 42, 43)[k], 111.3 + k * .3, .25, 104)
blow(113.25, (67, 71, 74, 77), 108); blow(114.5, (72, 76, 79, 84), 118, 1.6); [n(PIANO, p, 114.5, 2.5, 96) for p in (36, 48)]

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((PIANO, 58, 112), (PIZZ, 80, 108), (BASS, 64, 100), (GLOCK, 88, 84), (BSN, 44, 112), (STR, 72, 84), (BRASS, 40, 88), (FL, 84, 92), (TIMP, 64, 108), (9, 64, 92)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[2]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True)
_, x = wavfile.read(out); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float) / 32768
at = lambda b: int((b + PRE) * BEAT * SR); env = np.ones(N); env[:at(0)] = 0
for a, b, want in ((0, 6, .10), (6, 12, .115), (12, 36, .12), (36, 48, .125), (48, 60, .13), (60, 72, .14), (72, 80, .07), (80, 88, .13), (88, 94, .11), (94, 100, .13), (100, 108, .155), (108, 114.4, .135), (114.4, 118, .10)):
    g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); print(a, round(g, 2), end='  '); env[at(a):at(b)] = min(g, 6)
w = int(.02 * SR); x *= np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N][:, None]
# ---- what is seen is heard
T = lambda s: np.arange(int(s * SR)) / SR
def load(name): a = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", glob.glob(f"{sys.argv[1]}/{name}.*")[0], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); a = a[np.argmax(np.abs(a) > .02 * np.abs(a).max()):]; return a / np.abs(a).max()
def put(a, b, v, pan=0): k = at(b); a = a[:max(0, N - k)]; x[k:k + len(a), 0] += a * v * (1 - max(0, pan)); x[k:k + len(a), 1] += a * v * (1 + min(0, pan))
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
low_ = lambda f=70, s=.3: np.sin(2 * np.pi * (f * T(s) + f * .9 * (1 - np.exp(-T(s) * 40)) / 40)) * np.exp(-T(s) * 13)
def scratch(b, l, v=.2):                                          # the marker: short strokes of filtered noise with a little squeak
    a = F(R.standard_normal(int(l * BEAT * SR)), 1800, 6500); t = np.arange(len(a)) / SR; g = np.abs(np.sin(np.pi * t / (BEAT / 4) + .6 * np.sin(t * 9))) ** .7; sq = .10 * np.sin(2 * np.pi * np.cumsum(2300 + 500 * np.sin(t * 23) + 260 * np.sin(t * 61)) / SR) * (np.sin(t * 7.3) > .55); put((a / np.abs(a).max() * .55 + sq) * g * np.minimum(1, np.minimum(t, t[-1] - t) * 60), b, v)
def boing(f0, f1, s=.3): t = T(s); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / s + 18 * np.sin(t * 90)) / SR) * np.exp(-t * 7)
def quack(f=420, s=.17): t = T(s); a = sum(np.sin(2 * np.pi * np.cumsum(f * (1 - .25 * t / s) * h * np.ones(len(t))) / SR) / h ** .6 for h in range(1, 14)); a = F(a, 700, 2600); return a / np.abs(a).max() * np.sin(np.pi * np.minimum(1, t / s)) ** .5
LAND = [(0, 'metal-hit', .5), (12, 'glass-clink', .55), (20, 'glass-knock', .55), (28, 'book-put-down', .5), (36, 'metal-hit-other', .5), (42, 'metal-latch', .5), (48, 'card-place', .6), (54, 'book-put-down', .5), (60, 'card-place', .6), (64, 'wood-block', .3), (68, 'metal-hit', .45), (72, 'two-short-squeaks-of-rubber-like', .42), (80, 'paper-handled', .5)]
for b, s, v in LAND: put(load(s)[:int(.7 * SR)], b, v); put(low_(), b, .42)
for k, (b, s) in enumerate(((0, 'card-place'), (.5, 'glass-clink'), (.75, 'book-put-down'), (1, 'card-place'), (1.5, 'metal-latch'), (2, 'metal-hit-other'), (2.5, 'wood-block'), (3, 'book-put-down'), (3.25, 'wood-block'), (3.5, 'card-place'), (4, 'glass-knock'))): put(load(s)[:int(.4 * SR)], 88 + b, .36, (-1) ** k * .4); put(low_(90, .2), 88 + b, .3)
for b, l in ((1.6, 3.8), (5.5, 1.1), (12.9, 2.7), (15.75, 1.1), (20.9, 2.6), (23.6, 1.1), (28.9, 2.8), (31.8, 1.1), (36.6, 2.4), (39.1, 1.1), (42.6, 2.2), (44.9, 1.1), (48.5, 1.8), (50.4, 1.1), (54.5, 1.8), (56.4, 1.1), (60.35, 1.25), (61.7, .75), (64.35, 1.25), (65.7, .75), (68.35, 1.25), (69.7, .75), (76, 1.1), (80.5, 2.9), (83.4, 1.1), (94.5, 2.4), (98.6, .5), (98.8, 1.1), (101.6, 1.4), (108.2, 2)): scratch(b, l)
clack, latch, plop, pop, splash, bell = load('metal-click'), load('metal-latch'), load('plop'), load('pop'), load('splash'), load('bell-other')
for k in range(5): b = 6.55 + k; put(clack, b, .5); put(latch[:int(.12 * SR)], b, .4); put(low_(120, .12), b, .3)                       # the jaws
put(bell[:int(.5 * SR)], 16, .22); put(bell[:int(.5 * SR)], 16.35, .22); put(load('whoosh-past'), 19, .4)
put(boing(300, 620, .5), 24, .22)
for b in (31.95 + .33, 32.6): put(load('wood-block'), b + .1, .35)
for k in range(8): put(load('wood-block'), 34 + k / 4, .18 + .02 * (k % 2))
trump = lambda: F(sum(np.sign(np.sin(2 * np.pi * np.cumsum((330 + 230 * np.minimum(1, T(.62) * 6) + 9 * np.sin(T(.62) * 60)) * h) / SR)) / h for h in (1, 2)), 500, 3200) * np.sin(np.pi * np.linspace(0, 1, len(T(.62)))) ** .4
put(trump() * .5, 39.3, .34); put(load('splash-other'), 39.6, .4)
for k in range(12): put(load('wood-block')[:int(.05 * SR)], 45 + k / 4, .16)
for k in range(8): put(clack, 50.6 + k * .42, .3, (-1) ** k * .5)
for k in range(9): put(plop if k % 2 else pop, 56.5 + k * .37, .26, .4)
for k in range(3): put(boing(260, 200, .12), 65.9 + k * .7, .24)
put(load('whoosh-past'), 61.6, .3); put(splash, 63.2, .4)
for k in range(4): put(load('wood-block'), 69.9 + k * .5, .24)
put(quack(), 77.6, .5); put(quack(470, .13), 78, .5)
for k in range(5): put(pop, 83.4 + k * .45, .3)
put(load('whoosh-past'), 92.7, .4); put(load('two-short-squeaks-of-rubber-like')[:int(.4 * SR)], 97.5, .4); put(low_(), 97.5, .4); put(quack(), 99.2, .5); put(quack(500, .12), 99.6, .45)
t = T(9.4 * BEAT); f = np.minimum(26, 5 + t * 16); prop = F(R.standard_normal(len(t)), 120, 900) * (.5 + .5 * np.sin(2 * np.pi * np.cumsum(f) / SR)) ** 3 + .3 * np.sin(2 * np.pi * np.cumsum(f * 4) / SR); put(prop * np.minimum(1, t) * np.minimum(1, (t[-1] - t) * 1.4), 98.4, .13)
put(quack(), 105.6, .4)
for k in range(3): put(clack, 111.75 + k * .71, .42); put(low_(120, .12), 111.75 + k * .71, .22)
put(clack, 113.35, .7); put(latch[:int(.2 * SR)], 113.35, .6); put(low_(80, .3), 113.35, .5); put(load('whoosh-past'), 114.2, .4)
fade = int(.7 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
x = np.tanh(x * 1.5) / 1.5; x *= .70 / np.abs(x).max(); wavfile.write(out, SR, (x * 32767).astype(np.int16)); print("\n", round(20 * np.log10(np.abs(x).max()), 1))
