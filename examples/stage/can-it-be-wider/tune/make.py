"""Bach's Badinerie (from the second orchestral suite, about 1738), resized: wide on a trombone at half speed, tall on a bassoon and a piccolo
three octaves apart, small on a music box, round and round on an accordion, odd on whatever is left. A fast kit underneath.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
B, SR = .4, 48000; S = B / 4
b, cs, d, e, fs, gs, a, as_ = 71, 73, 74, 76, 78, 80, 81, 70
# sixteenths: (note, length). A is the head of the tune, eight beats; C is what follows it.
A = [(83, 2), (86, 1), (83, 1), (78, 2), (83, 1), (78, 1), (74, 2), (78, 1), (74, 1), (71, 4), (66, 1), (71, 1), (74, 1), (71, 1), (73, 1), (71, 1), (73, 1), (71, 1), (70, 1), (73, 1), (76, 1), (73, 1), (74, 2), (71, 2)]
C = [(74, 2), (74, 2), (74, 2), (74, 2), (83, 2), (74, 2), (74, 1), (73, 1), (73, 2), (73, 2), (73, 2), (81, 2), (73, 2), (73, 1), (71, 1), (71, 2), (71, 1), (74, 1), (73, 1), (71, 1), (70, 1), (73, 1), (78, 1), (70, 1)]
HA, HC = "Bm Bm Bm Bm Bm F#7 F#7 Bm".split(), "Bm Bm G Em A A Bm F#7".split()
CH = {"Bm": (35, (62, 66, 71)), "F#7": (42, (61, 64, 70)), "G": (43, (62, 67, 71)), "Em": (40, (64, 67, 71)), "A": (45, (61, 64, 69)), "B": (35, (63, 66, 71))}
PROG = {0: 73, 1: 72, 2: 57, 3: 70, 4: 33, 5: 45, 6: 10, 7: 21, 8: 6, 10: 13, 11: 47, 12: 58, 13: 48, 14: 105, 15: 78}
ev = []
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(min(127, v)), 1)); ev.append((t + l, ch, int(p), 0, 0))
def hit(p, t, v): ev.append((t, 9, p, int(min(127, v)), 1))
def play(tune, k, *who, speed=1, short=.86, till=1e9):
    t = k * B
    for p, l in tune:
        if t >= till * B - .001: break
        for ch, v, o in who: n(ch, p + o, t, l * S * speed * short, v)
        t += l * S * speed
def kit(k, beats, v=1., busy=True):
    """Drum and bass: kick, snare on the off beat, sixteenth hats, ghosts."""
    for i in range(beats):
        q = (k + i) * B
        for s in range(4): hit(42, q + s * S, (74, 44, 62, 48)[s] * v)
        if i % 2 == 0: hit(36, q, 118 * v); hit(36, q + 2.5 * S if i % 4 == 0 else q + 3 * S, 88 * v)
        else: hit(40, q, 114 * v); hit(39, q, 70 * v)
        if busy: hit(38, q + 3 * S, 42 * v); hit(70, q + S, 50 * v); hit(70, q + 3 * S, 56 * v)
def band(k, chords, v=1., pluck=True):
    for i, name in enumerate(chords):
        r, ch = CH[name]; q = (k + i) * B
        for s, o in ((0, 0), (1.5, 12), (2, 0), (3, 7 if r < 42 else -5)): n(4, r + o, q + s * S, S * 1.1, (116 if s == 0 else 92) * v)
        if pluck:
            for s in (1, 2, 3): [n(5, p + 12 * (s == 3), q + s * S, S * .8, 88 * v) for p in ch]
        for p in ch: n(8, p, q + 2 * S, S * 1.2, 66 * v)
# 0 to 8: the ad opens; flute alone over the kit, then with the clarinet's shadow
hit(49, 0, 110); hit(36, 0, 122); n(11, 35, 0, .6, 118)
play(A, 0, (0, 122, 0), (6, 70, 12)); band(0, HA, .9); kit(0, 8, .8, False)
for s in range(8): hit(38, (7 + s / 8) * B, 50 + 8 * s)
def fill(k):
    for s in range(6): hit((50, 48, 47, 45, 43, 41)[s], (k + s / 6) * B, 88 + 5 * s)
# each question: two beats in which the band makes room; then the tune in its new size
def question(k): hit(49, k * B, 96); hit(36, k * B, 116); hit(39, (k + 1) * B, 90); [hit(42, (k + s / 4) * B, 50) for s in range(8)]
# 8 to 16 wider: a trombone slides open, then the tune at half speed, low, flute keeps running above it
question(8); n(2, 42, 8 * B, 1.7 * B, 116); n(12, 30, 8.5 * B, 1.4 * B, 118); n(13, 54, 8.5 * B, 1.4 * B, 90)
play(A, 10, (2, 124, -24), (12, 108, -36), speed=2, till=16); play(A, 10, (0, 92, 0), till=16); band(10, HA[:6], .95); kit(10, 6); fill(15)
# 16 to 24 taller: bassoon at the bottom, piccolo at the top, nothing between
question(16)
for i, p in enumerate((35, 47, 59, 71, 83, 95)): n(3 if p < 60 else 1, p, (16.4 + i * .25) * B, .24 * B, 112)
play(C, 18, (3, 124, -36), (1, 108, 12), till=24); band(18, HC[:6], .85, False); kit(18, 6); fill(23)
# 24 to 32 smaller: a music box
question(24)
for i, p in enumerate((59, 66, 71, 78, 83, 90, 95)): n(6, p + 0, (24.3 + i * .22) * B, .3, 120 - 9 * i)
play(A, 26, (6, 126, 12), (10, 76, 12), till=32)
for i in range(6): r, ch = CH[HA[i]]; n(5, r + 12, (26 + i) * B, S, 88); [n(5, p, (26 + i + .5) * B, S, 70) for p in ch]; hit(42, (26 + i) * B, 50); hit(42, (26.5 + i) * B, 62); hit(37, (26 + i) * B, 92 if i % 2 else 50); hit(36, (26 + i) * B, 80 if i % 2 == 0 else 1)
fill(31)
# 32 to 40 rounder: an accordion turns
question(32)
for i in range(8): n(7, (71, 74, 78, 83, 78, 74, 71, 66)[i], (32 + i / 4) * B, S, 112)
play(C, 34, (7, 122, 0), (7, 96, 12), till=40); band(34, HC[:6], .95); kit(34, 6); fill(39)
# 40 to 48 odder: every few notes somebody else
question(40)
for i, (ch, p) in enumerate(((12, 35), (15, 90), (14, 66), (3, 42), (10, 95), (2, 47))): n(ch, p, (40.35 + i * .13 * 2) * B, .2, 118)
t = 42 * B
for i, (p, l) in enumerate(A):
    if t >= 48 * B - .001: break
    ch, o = ((14, 0), (15, 0), (12, -36), (10, 12), (2, -24), (3, -24))[(i // 4) % 6]; n(ch, p + o, t, l * S * .86, 122); t += l * S
band(42, HA[:6], .95); kit(42, 6); fill(47)
# 48 to 56: everybody, and a last chord that doesn't come
hit(49, 48 * B, 122); play(A, 48, (0, 122, 0), (1, 100, 12), (2, 104, -12), (3, 100, -24), (7, 92, 0), (6, 84, 12)); band(48, HA, 1.05); kit(48, 8)
for i in range(8): n(13, (59, 59, 59, 59, 59, 58, 58, 59)[i], (48 + i) * B, B * .8, 92)
for s in range(8): hit(38, (55 + s / 8) * B, 66 + 7 * s)
# 56 to 62: somebody asks. One pizzicato, much later another
n(5, 47, 57.2 * B, .4, 92); n(5, 54, 60.4 * B, .4, 96); n(5, 58, 61 * B, .4, 100)
# 62: yes
for ch, p in ((2, 59), (12, 35), (3, 47), (13, 63), (13, 66), (0, 90), (7, 75), (4, 35)): n(ch, p, 62 * B, 1.5 * B, 120)
hit(49, 62 * B, 122); hit(36, 62 * B, 124); fill(63)
# 64 to 72: the head in major, all at once
M = [(p + (1 if p in (74, 86, 62) else 0), l) for p, l in A]
hit(49, 64 * B, 122); play(M, 64, (0, 122, 0), (1, 98, 12), (2, 100, -12), (6, 84, 12), (7, 88, 0)); band(64, ["B", "B", "B", "B", "B", "F#7", "F#7", "B"], 1.); kit(64, 7)
# 72 to 76: long and lazy, the legs go out
for ch, p in ((2, 47), (13, 63), (13, 66), (13, 71), (4, 35), (0, 78)): n(ch, p, 72 * B, 2.3 * B, 100)
hit(49, 72 * B, 104); hit(36, 72 * B, 112)
for i, p in enumerate((71, 75, 78, 83, 87, 90)): n(6, p, (72.4 + i * .3) * B, .6, 100 - 5 * i)
n(5, 59, 74.5 * B, .3, 104); n(4, 35, 74.5 * B, .3, 110); n(0, 83, 74.5 * B, .16, 104); hit(36, 74.5 * B, 100)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 54, 112), (1, 84, 92), (2, 44, 110), (3, 76, 118), (4, 64, 108), (5, 36, 92), (6, 78, 118), (7, 50, 100), (8, 96, 70), (9, 64, 108), (10, 90, 100), (11, 64, 112), (12, 60, 112), (13, 64, 78), (14, 30, 110), (15, 92, 92)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(76 * B * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
i, k, z = int(56 * B * SR), int(.05 * SR), int(57.1 * B * SR); x[i:i + k] *= np.linspace(1, 0, k)[:, None]; x[i + k:z] = 0   # it stops dead
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; x = np.tanh(x / np.abs(x).max() * 1.7) * .9; wavfile.write(out, SR, (x * 32767).astype(np.int16))
