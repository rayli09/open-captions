"""Elgar's Pomp and Circumstance March no. 1 (1901), the tune of its trio, at 160 beats a minute: slow and dark for the old heroes, plucked for the statues, a whole band for the coins.
Written out here, with an answer to the tune and a band of our own, played by FluidR3 GM (MIT) through fluidsynth. Every blow of the hammer falls where a coin is struck; the anvil and the
spinning coin are made from numbers. Needs numpy, scipy, mido, ffmpeg, fluidsynth, fluid-soundfont-gm.      python3 make.py FOLDER_WITH_SOUNDS OUT.wav      (the sounds: Kenney, CC0)"""
import glob, os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 160, 48000, 91; N = int(END * BEAT * SR); R = np.random.default_rng(3)
HORN, PIZZ, BASS, GLOCK, BSN, STR, BRASS, FL, TIMP, LOW = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
PROG = {HORN: 60, PIZZ: 45, BASS: 43, GLOCK: 9, BSN: 70, STR: 48, BRASS: 61, FL: 73, TIMP: 47, LOW: 58}; ev = []
def n(ch, p, b, l, v): v = int(max(1, min(127, v))); ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): v > 0 and ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the tune: note, beats (16 beats), then our answer (16 more)
TUNE = [(79, 2), (78, .5), (79, .5), (81, 1), (76, 2), (74, 2), (72, 2), (71, .5), (72, .5), (74, 1), (69, 4), (71, 2), (69, .5), (71, .5), (72, 1), (67, 2), (76, 2), (74, 2), (72, .5), (71, .5), (69, 1), (67, 4)]
CH = [(43, 59, 62, 67)] * 2 + [(48, 60, 64, 67), (50, 59, 62, 67), (45, 60, 64, 69), (45, 60, 64, 69), (50, 60, 66, 69), (50, 60, 66, 69), (43, 59, 62, 67), (43, 59, 62, 67), (40, 59, 64, 67), (48, 60, 64, 67), (45, 60, 64, 69), (50, 60, 66, 69), (43, 59, 62, 67), (43, 59, 62, 67)]
def tune(b0, l, voices, up=0, start=0, speed=1, minor=False, cut=.94):
    b = 0
    for p, d in TUNE:
        if start <= b < start + l / speed:
            q = p - (1 if minor and p % 12 in (4, 11, 9) else 0)
            for ch, o, v in voices: n(ch, q + up + o, b0 + (b - start) * speed, (.45 if ch in (PIZZ, GLOCK) else d * cut * speed), v)
        b += d
def band(b0, l, up=0, start=0, v=1., march=True):                  # bass on the beat, chords after it
    for k in range(int(l)):
        c = CH[int((k + start) // 2) % 16]; n(BASS, c[0] - 12 + up if k % 2 == 0 else c[0] - 5 + up - 12, b0 + k, .6, 112 * v); n(LOW, c[0] + up if k % 2 == 0 else c[0] - 5 + up, b0 + k, .45, 86 * v)
        for p in c[1:]: n(PIZZ, p + up, b0 + k + .5, .3, 84 * v); march and n(HORN, p + up, b0 + k + .5, .25, 72 * v)
def drums(b0, l, v=1., snare=True, busy=True):
    for k in range(int(l)):
        hit(36, b0 + k, 112 * v); hit(42, b0 + k + .5, 70 * v)
        if snare: hit(38, b0 + k + .5, 92 * v); hit(38, b0 + k + .75, 52 * v); k % 2 and hit(38, b0 + k + .25, 46 * v)
        if busy: hit(42, b0 + k + .25, 40 * v); hit(42, b0 + k + .75, 40 * v)
def roll(b0, l, a=36, z=112):
    for k in range(int(l * 8)): hit(38, b0 + k / 8, a + (z - a) * k / (l * 8))
def blow(b, chord, v=116, l=.8):
    for p in chord: n(BRASS, p, b, l, v); n(HORN, p - 12, b, l, v * .9); n(STR, p, b, l, v * .9)
    n(LOW, chord[0] - 24, b, l, v); n(TIMP, chord[0] - 24 if chord[0] - 24 >= 38 else chord[0] - 12, b, .8, 122); hit(36, b, 124); hit(49, b, 96)

# 0 the old heroes: the tune twice as slow, low and dark, over a pulse
tune(0, 10, ((HORN, -24, 116), (LOW, -24, 104), (STR, -12, 88)), speed=2, minor=True)
for k in range(20): n(BASS, 31 if k < 14 else 36, k / 2, .3, 86 + k); n(PIZZ, 43 if k < 14 else 48, k / 2, .3, 78 + k); k % 2 == 0 and hit(41, k / 2, 66 + 2 * k)
for b in (0, 4, 7): n(TIMP, 43, b, 1, 118); hit(36, b, 118)
roll(9, 1, 30, 90)
# 10 this year: the same tune, plucked, on tiptoe; every statue goes one bar on, then the drum and the blow
tune(10, 9, ((PIZZ, 0, 118), (FL, 0, 88), (GLOCK, 12, 60))); band(10, 9, v=.78, march=False); drums(10, 9, .55, snare=False)
for i, (b, ch) in enumerate(((20, (67, 71, 74, 79)), (26, (69, 72, 76, 81)), (32, (72, 76, 79, 84)))):
    roll(b - 1, 1, 40, 118); blow(b, ch, 118, .9); n(BASS, ch[0] - 36, b, 1.6, 118); up = (0, 2, 5)[i]
    for k, p in enumerate((79, 78, 79)): n(BRASS, p + up - 12, b + 1 + k / 4 * 1.0, .22, 104); n(HORN, p + up - 12, b + 1 + k / 4, .22, 96)
    hit(36, b + 1, 104); hit(38, b + 1.5, 92); hit(38, b + 1.75, 80)
for b, up in ((22, 2), (28, 5)): tune(b, 3, ((PIZZ, 0, 118), (FL, 0, 92), (GLOCK, 12, 66)), up=up); band(b, 3, up, v=.85, march=False); drums(b, 3, .65, snare=False)
# 34 a coin every two beats: the whole band; 50 all of them: a fourth higher
full = ((BRASS, 0, 116), (STR, 0, 104), (STR, 12, 92), (HORN, -12, 100), (FL, 12, 90))
tune(34, 16, full); band(34, 16); drums(34, 16, 1.05)
for k in range(8): hit(49 if k % 4 == 0 else 57, 34 + 2 * k, 92); n(TIMP, CH[k][0] if CH[k][0] < 48 else CH[k][0] - 12, 34 + 2 * k, .6, 112)
roll(49, 1, 60, 118); tune(50, 6, full + ((GLOCK, 12, 90),), up=5); band(50, 6, 5); drums(50, 6, 1.1); hit(49, 50, 116)
for k in range(24): n(GLOCK, (84, 88, 91, 96)[k % 4], 50 + k / 4, .2, 62)
# 56 nobody noticed: a bassoon, alone; 59 one did
for p, b, l in ((60, 56, .9), (59, 57, .45), (57, 57.5, .45), (55, 58, .7)): n(BSN, p, b, l, 104)
n(PIZZ, 48, 56, .3, 70); n(PIZZ, 43, 57, .3, 70)
blow(59, (67, 71, 74, 79), 122, 1.4)
for k, (p, b, l) in enumerate(((74, 60.5, .22), (74, 60.75, .22), (79, 61, .8), (78, 62, .4), (81, 62.5, .45))): n(BRASS, p, b, l, 112); n(HORN, p - 12, b, l, 100); n(STR, p, b, l, 92)
drums(60, 3, .9); band(60, 3, v=.9)
# 63 the list: light again, but the band stays; 71 the name: everybody
tune(63, 8, ((PIZZ, 0, 118), (FL, 0, 96), (STR, 0, 72), (GLOCK, 12, 70))); band(63, 8, v=.95); drums(63, 8, .85); roll(70, 1, 50, 120)
tune(71, 6, full + ((LOW, -12, 110), (GLOCK, 12, 92)), start=0); band(71, 6); drums(71, 6, 1.12); hit(49, 71, 122); hit(49, 75, 100)
# 77 the last coin: nothing but plucked strings and a drum that waits; 86 it lies down
for k in range(16): n(PIZZ, (55, 62, 59, 62)[k % 4] if k < 8 else (57, 62, 60, 66)[k % 4], 78 + k / 2, .3, 60 + 2 * k); k % 2 == 0 and n(BASS, 31 if k < 8 else 38, 78 + k / 2, .4, 74 + 2 * k)
roll(81.6, 4, 16, 84)
blow(86, (67, 71, 74, 79), 120, 1.3); tune(87, 3, ((FL, 0, 92), (PIZZ, 0, 110), (GLOCK, 12, 80)), speed=.5, start=0)
blow(89.5, (67, 71, 74, 79), 110, .9)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((HORN, 46, 96), (PIZZ, 78, 112), (BASS, 64, 108), (GLOCK, 90, 84), (BSN, 58, 116), (STR, 74, 92), (BRASS, 50, 104), (FL, 84, 90), (TIMP, 64, 112), (LOW, 60, 92), (9, 64, 100)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[2]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True)
_, x = wavfile.read(out); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float) / 32768
at = lambda b: int(b * BEAT * SR); env = np.ones(N)
for a, b, want in ((0, 10, .11), (10, 19, .10), (19, 22, .13), (22, 25, .11), (25, 28, .135), (28, 31, .115), (31, 34, .14), (34, 50, .145), (50, 56, .155), (56, 59, .06), (59, 63, .14), (63, 71, .125), (71, 77, .16), (77, 85.6, .05), (85.6, 91, .11)):
    g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); print(a, round(g, 2), end='  '); env[at(a):at(b)] = min(g, 6)
w = int(.02 * SR); x *= np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N][:, None]
# ---- what is seen is heard
T = lambda s: np.arange(int(s * SR)) / SR
def load(name): a = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", glob.glob(f"{sys.argv[1]}/{name}.*")[0], "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32); a = a[np.argmax(np.abs(a) > .02 * np.abs(a).max()):]; return a / np.abs(a).max()
def put(a, b, v, pan=0): k = at(b); a = a[:max(0, N - k)]; x[k:k + len(a), 0] += a * v * (1 - max(0, pan)); x[k:k + len(a), 1] += a * v * (1 + min(0, pan))
F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
def ring(f, s=1., fade=5., parts=((1, 1), (2.76, .6), (5.40, .35), (8.93, .18))): t = T(s); return sum(v * np.sin(2 * np.pi * f * h * t) * np.exp(-t * fade * h ** .6) for h, v in parts)
def anvil(f=880): a = ring(f, .9, 6) * .6 + ring(f * 1.503, .9, 9) * .3; c = F(R.standard_normal(len(a)), 2000, 9000) * np.exp(-T(.9) * 90) * .5; d = np.sin(2 * np.pi * (62 * T(.9) + 2.4 * (1 - np.exp(-T(.9) * 45)))) * np.exp(-T(.9) * 11); return a * .5 + c + d
def clink(f=2900, s=.35): return ring(f, s, 14, ((1, 1), (1.34, .7), (2.1, .5), (3.2, .3)))
for i, b in enumerate((20, 26, 32, *range(34, 50, 2), 59)): put(anvil((784, 880, 1047, 784, 784, 1047, 1175, 880, 880, 1175, 1175, 784)[i]), b, .50 if i < 3 or i > 10 else .40); put(load('metal-hit')[:int(.4 * SR)], b, .28)
for b in (19, 25, 31): put(load('whoosh-past')[:int(BEAT * SR)], b + .35, .22)
for i in range(12): put(clink(2400 + 90 * i), 50 + (i + 5.5) * .06, .10, (i % 6 - 2.5) / 3)
for i in range(4): put(clink(2500 + 220 * i), 63.4 + i * 1.5, .26, .4); put(load('metal-click')[:int(.2 * SR)], 63.4 + i * 1.5, .2, .4)
for b in (16, 22.4, 28.4): put(ring(1318, .5, 7), b, .16); put(ring(1760, .6, 7), b + .22, .16)                # the card
# the coin on the table: it hits, hops, spins with a thin ring, then wobbles faster and faster
for b, v in ((77.8, .62), (79.0, .34), (80.2, .18)): put(clink(2300, .5), b, v * .7); put(load('metal-hit-other')[:int(.3 * SR)], b, v * .6); put(load('book-put-down')[:int(.2 * SR)], b, v * .5)
L = (85.6 - 79.2) * BEAT; t = T(L); k = t / L; rate = 1.6 + 3 * k ** 3 + 24 * k ** 8; ph = 2 * np.pi * np.cumsum(rate) / SR; amp = (.25 + .75 * k ** 1.5) * np.minimum(1, t * 6)
a = (np.sin(ph) * .5 + .5) ** 6 * (F(R.standard_normal(len(t)), 1800, 6000) * 1.2 + .5 * np.sin(2 * np.pi * 2300 * t) + .35 * np.sin(2 * np.pi * 3080 * t) + .22 * np.sin(2 * np.pi * 900 * t)); put(a / np.abs(a).max() * amp, 79.2, .34)
put(load('book-put-down')[:int(.25 * SR)], 85.6, .5); put(clink(2300, .4), 85.6, .3)
fade = int(.5 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
x = np.tanh(x * 1.5) / 1.5; x *= .70 / np.abs(x).max(); wavfile.write(out, SR, (x * 32767).astype(np.int16)); print("\n", round(20 * np.log10(np.abs(x).max()), 1))
