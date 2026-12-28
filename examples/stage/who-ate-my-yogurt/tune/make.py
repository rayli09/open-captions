"""Scott Joplin's The Entertainer (1902) as a quarrel: each housemate has an instrument, Ines the clarinet, Tom the bassoon, Mo the tuba, and they answer
one another until everybody plays at once. Then the notes fall, and it goes on politely.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
B, SR, END = .4, 48000, 71; S = B / 4
# (note, sixteenths). Four phrases of the first strain; each begins with its two notes of pickup
P1 = [(62, 1), (63, 1), (64, 1), (72, 2), (64, 1), (72, 2), (64, 1), (72, 5), (0, 2)]          # 16
P2 = [(72, 1), (74, 1), (75, 1), (76, 1), (72, 1), (74, 1), (76, 2), (71, 1), (74, 2), (72, 4), (0, 1)]   # 16
P3 = [(69, 1), (67, 1), (66, 1), (69, 1), (72, 1), (76, 2), (74, 1), (72, 1), (69, 1), (74, 4), (0, 2)]   # 16
P4 = [(72, 1), (74, 1), (75, 1), (76, 1), (72, 1), (74, 1), (76, 2), (71, 1), (74, 2), (72, 5)]           # 16
CH = {"C": (36, (60, 64, 67)), "F": (41, (57, 60, 65)), "G7": (43, (59, 62, 65)), "D7": (38, (57, 60, 66)), "Am": (33, (57, 60, 64)), "A7": (33, (55, 61, 64))}
#       0 clarinet, 1 bassoon, 2 tuba, 3 banjo, 4 muted trumpet, 5 piccolo, 6 xylophone, 7 honky-tonk piano, 8 pizzicato, 10 trombone, 11 celesta, 12 accordion
PROG = {0: 71, 1: 70, 2: 58, 3: 105, 4: 59, 5: 72, 6: 13, 7: 3, 8: 45, 10: 57, 11: 8, 12: 21}
ev = []
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(min(127, v)), 1)); ev.append((t + l, ch, int(p), 0, 0))
def hit(p, k, v): ev.append((k * B, 9, p, int(min(127, v)), 1))
def play(tune, k, *who, till=1e9, short=.84, speed=1):
    t = k * B
    for p, l in tune:
        if t >= till * B - .001: break
        if p: [n(ch, p + o, t, l * S * speed * short, v) for ch, v, o in who]
        t += l * S * speed
def vamp(k, chords, v=1., banjo=True, drums=1):
    for i, c in enumerate(chords):   # one chord a beat: bass on it, chord after it
        r, ch = CH[c]; n(2, r + (0 if i % 2 == 0 else (7 if r < 41 else -5)), (k + i) * B, .3 * B, 112 * v)
        for s in (2, 3): [n(3 if banjo else 8, p, (k + i + s / 4) * B, .15 * B, (96 if s == 2 else 58) * v) for p in ch]
        if drums: hit(36, k + i, 96 * v); hit(38, k + i + .5, 84 * v); hit(42, k + i + .25, 44 * v); hit(42, k + i + .75, 56 * v)
        if drums > 1: hit(40, k + i + .5, 100 * v); hit(54, k + i + .5, 74 * v); hit(42, k + i, 70 * v); hit(70, k + i + .25, 50); hit(70, k + i + .75, 56)
def slap(k, v=1.): hit(39, k, 118 * v); hit(36, k, 122 * v); hit(37, k, 100 * v)
# 0 to 27: a polite question, and answers
slap(.5); play(P1, .5, (0, 118, 12)); vamp(.5, ["C"] * 3, .85, False, 0)
slap(3.5); play(P2, 3.5, (1, 124, -12), till=6); vamp(3.5, ["C", "F"], .85)
slap(6); play(P1, 6, (0, 120, 12), till=9); vamp(6, ["C", "C", "C"], .9)
slap(9); play(P3, 9, (1, 124, -12), till=12.5); vamp(9, ["F", "D7", "G7"], .9); [hit(75, 12 + i * .25, 90) for i in (0, 1)]
slap(12.5, 1.1); play(P1, 12.5, (0, 126, 12), (5, 104, 24), till=15); vamp(12.5, ["C", "C"], 1.)
slap(15); play(P4, 15, (1, 124, -12), till=17); vamp(15, ["C", "G7"], .9)
slap(17, 1.15); play(P1, 17, (2, 127, -24), (10, 118, -12), till=19.5); vamp(17, ["C", "C"], 1.)
slap(19.5); play(P2, 19.5, (1, 124, -12), till=21.5); vamp(19.5, ["C", "G7"], .95)
slap(21.5); play(P3, 21.5, (0, 122, 12), (4, 84, 0), till=24.5); vamp(21.5, ["F", "D7", "G7"], 1.)
slap(24.5); play(P4, 24.5, (1, 126, -12), till=27); vamp(24.5, ["C", "G7"], 1.)
# 27 to 37: everybody at once, a tone up each time
for j, (k, up) in enumerate(((27, 0), (31, 2), (34, 4))):
    long = 4 if j == 0 else 3; w = ((0, 118, 12), (1, 118, -12), (12, 92, 0), (7, 100, 0)) + (((4, 100, 12), (5, 96, 24)) if j else ()) + (((10, 112, -12), (6, 104, 12)) if j > 1 else ())
    hit(49, k, 100 + 8 * j); play([(p + up if p else 0, l) for p, l in P1], k, *w, till=k + long, short=.7)
    if long == 4: pass
    vamp(k, [["C", "C", "C", "G7"], ["D7", "D7", "D7"], ["A7", "A7", "A7"]][j], 1.05, True, 2)
    for i in range(int(long * 2)): hit(39, k + i / 2, 84 + 3 * i); hit(75, k + i / 2 + .25, 70)
for i in range(16): hit(38, 35 + i / 8, 60 + 4 * i)
[n(c, p, 37 * B, .5 * B, 122) for c, p in ((10, 55), (0, 79), (4, 74), (5, 89), (1, 47), (2, 31), (12, 65))]; hit(49, 37, 122); hit(36, 37, 124)
# 37 to 42.5: the cat. Then they fall
n(8, 60, 38 * B, .3, 92); n(8, 66, 38.75 * B, .3, 92)
for i in range(22): n(6, 96 - i * 2 + (i % 3), (39.6 + i * .11) * B, .1, 88 - i); 
n(2, 28, 42.2 * B, .4, 110)
# 43 to 52: the app, politely
play(P1, 43.5, (11, 124, 12), (8, 112, 0)); vamp(44, ["C", "C", "C"], .8, False, 1); play(P2, 47.5, (11, 124, 12), (0, 92, 0), till=50.6); vamp(47, ["C", "F", "G7"], .85, False, 1)
[hit(76, k, 112) for k in (45.25, 46.75, 48.25, 49.75)]
n(8, 67, 50 * B, .3, 104); n(8, 71, 50.5 * B, .3, 108); n(8, 74, 51 * B, .3, 112); hit(38, 51.0, 60); [hit(38, 51.0 + i / 8, 60 + 7 * i) for i in range(8)]
# 52 to 62: the fridge opens, everybody together, in time
hit(49, 52.0, 116); play(P1, 52.0, (0, 118, 12), (1, 116, -12), (4, 88, 0), (11, 104, 12)); vamp(52.0, ["C", "C", "C", "C"], 1.05, True, 2)
hit(49, 56.0, 120); [n(c, p + (0, 0, 4, 4, 7, 12)[i], (56 + i * .5) * B, .4 * B, 118) for i in range(6) for c, p in ((0, 72), (10, 48), (7, 60))]; [hit(39, 56.0 + i * .5, 112) for i in range(6)]; [hit(36, 56.0 + i, 118) for i in range(4)]
play([(76, 1), (72, 1), (74, 1), (76, 2), (71, 1), (74, 2), (72, 4)], 59.25, (0, 118, 12), (1, 118, -12), (4, 92, 0), (11, 100, 12), (10, 96, -12)); vamp(59.0, ["G7", "G7", "C"], 1.05, True, 2)
[n(c, p, 62 * B, .3 * B, 120) for c, p in ((2, 36), (10, 52), (0, 84), (7, 67))]; hit(49, 62.0, 100)
# 63 to 71: once more
slap(63.5, 1.1); play(P1, 63.5, (0, 112, 12), till=66.2); n(1, 48, 67 * B, .5, 100); n(1, 47, 67.75 * B, .5, 104); n(1, 46, 68.5 * B, .8, 108)
[n(c, p, 70 * B, .4, 118) for c, p in ((1, 48), (2, 36), (8, 60), (8, 67), (3, 64))]; hit(76, 70.0, 100)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 40, 116), (1, 88, 122), (2, 64, 112), (3, 76, 90), (4, 30, 88), (5, 52, 88), (6, 90, 96), (7, 58, 98), (8, 48, 112), (10, 70, 104), (11, 64, 122), (12, 100, 90)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * B * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
x = np.tanh(x / np.abs(x).max() * 1.3) * .9; x[-int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
