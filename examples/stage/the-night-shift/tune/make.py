"""Saint-Saens' Danse macabre (1874): Death tunes a fiddle at midnight and everybody dances until the cock crows. Here it is a stapler and a duck.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BAR, SR, END = .9, 48000, 39.; E = BAR / 6          # a bar of three quarters, E an eighth
#       0 violin, 1 flute, 2 oboe, 3 clarinet, 4 xylophone, 5 pizzicato, 6 strings, 7 harp, 8 bell, 10 bass, 11 celesta, 12 trumpets, 13 trombones, 14 piccolo, 15 timpani
PROG = {0: 40, 1: 73, 2: 68, 3: 71, 4: 13, 5: 45, 6: 48, 7: 46, 8: 14, 10: 43, 11: 8, 12: 56, 13: 57, 14: 72, 15: 47}
ev = []
def n(ch, p, b, l, v): ev.append((b * BAR, ch, int(p), int(min(127, max(1, v))), 1)); ev.append(((b + l) * BAR, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BAR, 9, p, int(min(127, v)), 1))
G, A, Bb, B, C, D, Eb, F, Ab = 67, 69, 70, 71, 72, 74, 75, 77, 68
# the dance: (note, eighths); 0 is a rest. Two bars that say it, two that answer
T1 = [(G, 1), (0, 2), (Bb, 1), (G, 1), (A, 1), (Bb, 1), (0, 1), (A, 1), (G, 1), (Bb, 1), (A, 1)] * 2
T2 = [(Ab, 1), (0, 2), (C, 1), (Ab, 1), (Bb, 1), (C, 1), (0, 1), (Bb, 1), (Ab, 1), (C, 1), (Bb, 1)] * 2
T3 = [(G, 1), (0, 2), (B, 1), (G, 1), (A, 1), (B, 1), (0, 1), (A, 1), (G, 1), (B, 1), (A, 1)] * 2
def play(tune, b, *who, short=.8, till=99):
    for p, l in tune:
        if b >= till - .001: break
        if p: [n(ch, p + o, b, l / 6 * short, v * (1.06 if (b * 2) % 1 < .01 else .94)) for ch, v, o in who]
        b += l / 6
CH = {"Gm": (43, (58, 62, 67)), "Fm": (41, (56, 60, 65)), "G": (43, (59, 62, 67)), "D": (38, (57, 62, 66)), "Cm": (36, (60, 63, 67)), "Eb": (39, (58, 63, 67)), "Ddim": (38, (56, 59, 65))}
def oom(b, chords, v=1., big=0):                      # bass, chord, chord
    for i, c in enumerate(chords):
        r, ch = CH[c]; n(10, r - (12 if r > 40 and big else 0), b + i, .28, 122 * v); n(5, r, b + i, .2, 120 * v); hit(36, b + i, 70 * v + 34 * big)
        for s in (1, 2): [n(5, p, b + i + s / 3, .16, 104 * v) for p in ch]; hit(37 if not big else 38, b + i + s / 3, 60 * v + 10 * big); hit(42, b + i + s / 3, 40 * v)
        if big: hit(54, b + i + 1 / 3, 78); hit(54, b + i + 2 / 3, 70); [n(13, p - 12, b + i, .2, 104 * v) for p in ch[:2]]; n(15, r, b + i, .3, 104 * v); [n(6, p, b + i, .3, 92 * v) for p in ch]
# 0 to 2.5: the evening
[n(6, p, 0, 2.45, 66) for p in (43, 55, 59, 62)]; play([(D, 2), (B, 2), (G, 2), (A, 3), (G, 3), (62, 3)], 0, (3, 88, 0), short=.98); [n(7, p, i / 3, .5, 74) for i, p in enumerate((55, 59, 62, 67, 62, 59, 55))]
# 3 to 7: twelve strokes
[n(6, p, 3, 3.95, 44 + 6 * i) for i, p in enumerate((38, 50))]; n(10, 26, 3, 2, 70)
for i in range(12): b = 3 + i / 3; [n(8, p, b, 1.2, 100 + i) for p in (62, 74)]; n(7, 74, b, .8, 96); n(7, 62, b, .8, 92); hit(38, b + 1 / 6, 12 + 3 * i) if i > 5 else None
[n(6, p, 5 + i * .5, .5, 40 + 10 * i) for i, p in enumerate((51, 53, 54, 56))]
# 7 to 9: the fiddle, tuned wrong
for b, l in ((7.33, .3), (7.67, .14), (7.83, .14), (8, .3), (8.33, .14), (8.5, .14), (8.67, .3)): [n(0, p, b, l * .95, 122) for p in (69, 75)]; n(5, 38, b, .2, 104)
hit(38, 8.83, 70); hit(38, 8.92, 86)
# 9 to 17: they work
play(T1, 9, (1, 122, 12), (5, 96, 12)); oom(9, ["Gm"] * 4, .86); play(T2, 13, (1, 124, 12), (3, 108, 0), (5, 96, 12)); oom(13, ["Fm"] * 4, .92)
for b in (11, 13, 15): hit(76, b, 100); [n(0, p, b - 1 / 3, .14, 108) for p in (69, 75)]
# 17 to 22: bones
play(T3, 17, (4, 124, 12), (1, 108, 12), (0, 92, 0)); oom(17, ["G", "G", "D", "G"], 1.); 
for i in range(6): n(0, 79 - i, 21 + i / 6, .15, 112); n(3, 67 - i, 21 + i / 6, .15, 108); n(6, 55 - i, 21 + i / 6, .16, 96)
n(15, 38, 21, .3, 110); [hit(38, 21.5 + i / 24, 40 + 6 * i) for i in range(12)]
# 22 to 24: everybody
hit(49, 22, 120); play(T1, 22, (0, 124, 12), (12, 108, 0), (14, 104, 12), (4, 122, 12), (6, 108, 0), till=24); oom(22, ["Gm", "Gm"], 1.1, 1)
# 24 to 26: up and up, a step for each storey
hit(49, 24, 108)
for j in range(4):
    up = j * 2; b = 24 + j / 2; [n(c, p + up + o, b + i / 6, .13, v + 3 * j) for i, p in enumerate((G, Bb, A)) for c, o, v in ((0, 12, 124), (4, 12, 124), (12, 0, 114), (6, 0, 118), (14, 12, 106), (3, 0, 110))]
    n(10, 31 + up, b, .3, 122); n(13, 43 + up, b, .3, 108); n(15, 43 + up, b, .3, 108); hit(36, b, 112); hit(54, b + 1 / 6, 70); hit(54, b + 1 / 3, 76)
[hit(38, 25 + i / 24, 36 + 3.6 * i) for i in range(24)]
# 26 to 29: nobody moves. 28.3: a very small fiddle
n(6, 38, 26.4, 2.5, 30); n(6, 86, 26.4, 2.5, 34); [n(5, 38, b, .2, 84 + i) for i, b in enumerate((27, 27.17, 28, 28.17))]
# 29: the last tick. Then the cock
[n(c, p, 29, .22, 126) for c, p in ((0, 79), (12, 67), (12, 74), (13, 55), (6, 71), (4, 91), (10, 31), (15, 43))]; hit(49, 29, 124); hit(36, 29, 124)
play([(D, .5), (G + 12, .5), (0, .3), (G + 12, .5), (F, .5), (D, 1.6)], 29.4, (2, 126, 12), short=.95)
run = [G + 12, F, Eb, D, C, Bb, A, G, F - 12, Eb - 12, D - 12, C - 12, Bb - 12, A - 12, G - 12]
[n(c, p + o, 30 + i * .058, .06, 116) for i, p in enumerate(run) for c, o in ((0, 12), (1, 12), (6, 0), (4, 12))]; [hit(38, 30 + i / 24, 60 + 2 * (i % 3)) for i in range(21)]
[n(c, p, 30.92, .06, 112) for c, p in ((5, 43), (5, 55), (10, 31))]
# 31 to 34: morning
[n(6, p, 31.1, 2.8, 62) for p in (43, 50, 59, 62, 67)]; play([(G, 3), (B, 1.5), (A, 1.5), (B, 3), (A, 1.5), (G, 1.5)], 31.1, (3, 98, 0), (11, 112, 12), short=.98); [n(7, p, 31 + i / 3, .6, 78) for i, p in enumerate((55, 59, 62, 67, 71, 74))]
n(5, 74, 33, .2, 116); [n(5, p, 33.2 + i * .07, .2, 100 + 3 * i) for i, p in enumerate((55, 59, 62, 67, 71))]; [n(0, p, 33.67, .28, 100) for p in (62, 66)]
# 34 to 37: the name, and the dance once more, in the sun
hit(49, 34, 92); play(T3, 34, (1, 124, 12), (0, 104, 0), (4, 116, 12), (11, 104, 12), till=36); oom(34, ["G", "D"], 1.05); [n(6, p, 34, 1.9, 70) for p in (59, 62, 67)]
[n(c, p, 36, l, 122) for c, p, l in ((1, 91, .3), (0, 79, .3), (4, 91, .3), (6, 59, .7), (6, 67, .7), (6, 74, .7), (10, 31, .4), (15, 43, .4), (12, 71, .25), (12, 74, .25))]; hit(36, 36, 110)
# 37 to 39: the cactus
for i in range(26): n(4, (93, 87)[i % 2], 37.05 + i * .05, .045, 74 + (i % 4) * 6); n(6, (81, 75)[i % 2], 37.05 + i * .05, .05, 60)
[n(c, p, 38.5, .12, 120) for c, p in ((5, 43), (5, 55), (5, 67), (10, 31), (4, 79))]

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 40, 108), (1, 74, 118), (2, 60, 122), (3, 84, 112), (4, 92, 108), (5, 56, 122), (6, 50, 92), (7, 30, 104), (8, 66, 116), (10, 74, 120), (11, 58, 112), (12, 86, 92), (13, 94, 96), (14, 70, 82), (15, 62, 112)):
    tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BAR * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
t = np.arange(L) / SR / BAR; x *= (1 - .96 * np.clip((t - 26.02) / .1, 0, 1) * (t < 26.4))[:, None]          # stops dead, the hall as well
x = np.tanh(x / np.abs(x).max() * 1.5) * .9; x[-int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
