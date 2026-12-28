"""Johannes Brahms's Hungarian Dance no. 5 (1869) at 150 beats a minute, for a small band with a dulcimer: it stops, runs and sighs as Derek does.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = .4, 48000, 66
PROG = {0: 40, 1: 48, 2: 32, 3: 15, 4: 21, 5: 71, 6: 45, 7: 58, 8: 47, 10: 46, 11: 70, 12: 55}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(min(127, v)), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(min(127, v)), 1))
Cs, D, E, Es, Fs, Gs, A, B = 61, 62, 64, 65, 66, 68, 69, 71                                 # F sharp minor
THEME = [(Cs, 1.5), (Fs, .5), (A, 1.5), (Fs, .5), (Es, 1.5), (Fs, .25), (Gs, .25), (Fs, 2), (D + 0, 1.5), (E, .25), (Fs, .25), (D, 1), (D, 1), (Cs + 12, .5), (B, .5), (A, .5), (Gs, .5), (Fs, 2)]
def tune(b, who, till=999, t=THEME, speed=1., up=0, short=.92):
    for p, l in t:
        l *= speed
        if b >= till - .01: break
        l = min(l, till - b)
        if p: [n(ch, p + o + up, b, l * short, v) for ch, o, v in who]
        b += l
CH = {"i": (42, (57, 61, 66)), "V": (37, (56, 59, 65)), "iv": (47, (59, 62, 66)), "VI": (38, (57, 62, 66)), "III": (45, (57, 61, 64)), "I": (42, (58, 61, 66))}
def oom(b, chords, v=1., big=1):                       # two beats each
    for i, c in enumerate(chords):
        r, ch = CH[c]; k = b + 2 * i
        for j in range(2): n(2, r + (0 if not j else 7 if r < 42 else -5), k + j, .4, 116 * v); n(7, r - (0 if r < 40 else 12), k + j, .3, 92 * v * big); hit(36, k + j, 100 * v); hit(54, k + j + .5, 74 * v); [n(3, p, k + j + .5, .2, 92 * v) for p in ch]; [n(4, p, k + j + .5, .22, 74 * v) for p in ch]
        if big: hit(38, k + 1.5, 96 * v); hit(42, k + .25, 60 * v); hit(42, k + 1.25, 60 * v)
FORM = ["i", "i", "V", "i", "VI", "iv", "V", "i"]
def pop(b, c="i", v=1., up=0): r, ch = CH[c]; [n(6, p + 12 + up, b, .25, 118 * v) for p in ch]; n(8, r, b, .4, 112 * v); hit(49, b, 88 * v); hit(36, b, 122 * v); n(12, ch[2] + up, b, .25, 74 * v)
def roll(a, b, p=42): k = a; [(n(8, p, a + i * .125, .12, 50 + 60 * i / max(1, (b - a) * 8)), hit(38, a + i * .125, 30 + 60 * i / max(1, (b - a) * 8))) for i in range(int((b - a) * 8))]
TUTTI = [(0, 12, 118), (1, 12, 106), (5, 0, 98), (3, 12, 90)]; SOLO = [(0, 0, 116), (5, 0, 70)]
# 0 to 18: one wish after the other. A stroke for each of them
n(0, Cs, .3, .9, 104); n(0, Fs, 1.2, .9, 112); [n(6, p, 1.2 + i * .25, .2, 88) for i, p in enumerate((54, 57, 61, 66))]; roll(2, 2.5); pop(2.5)
tune(4, [(0, 0, 118), (0, 12, 100), (1, 0, 92), (5, 0, 84)], 11.5); oom(4, FORM[:4], 1., 1); [pop(b, c, .95) for b, c in ((4.7, "i"), (6, "i"), (7.5, "i"), (9, "V"), (10.5, "i"))]
n(11, Cs - 12, 11.6, .5, 110); n(11, Fs - 12, 12.1, .3, 110)
tune(12.5, TUTTI, 20, THEME[8:]); oom(12.5, FORM[4:7], 1.02); [pop(b, c, 1.) for b, c in ((13, "VI"), (14.6, "iv"), (16.6, "V"), (18.6, "i"))]; oom(18.5, ["i"], .9)
# 20 to 26: up, and down
[n(10, p, 20.8 + i * .125, .5, 72 + i) for i, p in enumerate((42, 45, 49, 54, 57, 61, 66, 69, 73, 78, 81, 85, 81, 78, 81, 85, 90))]; [n(0, p + 12, b, l, 108) for p, b, l in ((Cs, 20.9, .75), (Fs, 21.65, .35), (A, 22, .9), (Cs + 12, 22.9, .6))]; [n(1, p, 20.8, 2.6, 78) for p in (54, 61, 66, 69)]
[n(1, 85 - i, 24.2 + i * .06, .1, 96) for i in range(18)]; pop(25.3, "V", 1.1); hit(57, 25.3, 118); hit(41, 25.45, 110)
# 26 to 32.5: DEREK, louder each time
for i, (b, c, v) in enumerate(((26.7, "i", .92), (28.1, "iv", 1.04), (29.4, "V", 1.2))): pop(b, c, v, 2 * i); hit(57, b, 90 + 14 * i); [n(ch, p + o, b + j * .33, .26, (92 + 8 * i)) for ch, o in ((7, -12), (1, 0), (0, 12)) for j, p in enumerate((CH[c][1][2], CH[c][1][2], CH[c][1][1]))]; roll(b - .5, b)
[n(11, p, b, .45, 112) for p, b in ((Cs - 12, 30.6), (Es - 12, 31.1), (Fs - 12, 31.6), (Cs - 24, 32.05))]; [hit(76, 30.6 + i * .5, 80) for i in range(4)]
# 32.5 to 43: the cat, serious, blue, green, dots: twice as fast
tune(32.5, [(5, 0, 104), (6, 12, 100)], 33.8); oom(33.5, ["i"], .7, 0); pop(33.8, "i", 1.05); tune(33.8, TUTTI, 38.5, THEME[2:]); oom(34.5, ["i", "V"], 1.05); pop(36.4, "V")
tune(38.5, [(0, 12, 124), (1, 12, 116), (5, 12, 104), (3, 12, 104), (4, 0, 96)], 43, THEME, .5); oom(38.5, ["i", "V"], 1.1)
for i in range(9): hit(38, 38.75 + i * .5, 92); hit(54, 38.5 + i * .5, 92)
[pop(b, c, 1.1) for b, c in ((38.85, "i"), (40.1, "V"), (41.35, "i"))]
# 43 to 54.5: ideally
[hit(76, 43.1 + i * .4, 58) for i in range(2)]; n(0, Cs + 12, 43.9, 1.0, 104); n(0, Es, 45.2, 1.6, 78); [n(8, 42, 45.2 + i * .5, .3, 74 - 6 * i) for i in range(4)]
n(5, Cs, 47.1, .6, 100); n(5, Fs, 47.7, .6, 104); pop(48.4, "I", .8); tune(48.4, [(0, 0, 100), (6, 0, 90)], 50.5, [(A + 1, .5), (Fs, .5), (Cs, .5), (Fs, .5)])
[(n(8, 42 - i, 50.75 + .12 * i, .3, 104), hit(41, 50.75 + .12 * i, 104)) for i in range(6)]; n(11, Fs - 24, 51.6, .8, 108); [n(6, p, 52.6 + .25 * i, .3, 96) for i, p in enumerate((66, 70, 73, 78))]; roll(53.75, 54.5)
# 54.5 to 62: everything he ever said, then a last question
hit(49, 54.5, 118); hit(57, 54.5, 110); tune(54.5, TUTTI + [(4, 0, 90)], 60.5, [(Cs + 12, .5), (Cs + 12, .5), (B, .25), (A, .25), (Gs, .25), (A, .25), (Fs, 1.), (D + 0, .75), (E, .125), (Fs, .125), (D + 0, .5), (D + 0, .5), (Cs + 12, .25), (B, .25), (A, .25), (Gs, .25)]); oom(54.5, ["i", "iv", "V"], 1.1)
[pop(b, c, 1.15) for b, c in ((60.5, "i"), (61, "V"), (61.5, "I"))]
n(0, Cs, 62.3, .5, 100); n(0, Fs, 62.8, .9, 100); n(11, Es - 12, 63.5, .5, 100); n(11, Fs - 24, 64.85, .9, 116); hit(41, 64.85, 116); hit(36, 64.85, 110)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 54, 120), (1, 40, 104), (2, 64, 124), (3, 88, 110), (4, 30, 90), (5, 76, 108), (6, 46, 116), (7, 66, 98), (8, 64, 108), (10, 90, 104), (11, 58, 120), (12, 64, 84)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=max(1, v) if on else 0, time=max(0, k - now))); now = max(now, k)
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
x = np.tanh(x / np.abs(x).max() * 2.1) * .9; x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
