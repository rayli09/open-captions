"""La Cucaracha, a Mexican song older than anyone's calendar, for trumpets in thirds, a tuba, an organ on the off beat and a drum kit.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
B, SR = 60 / 144, 48000; Q = B / 2
c, d, e, f, g, a, bb, C, D = 60, 62, 64, 65, 67, 69, 70, 72, 74
# bars of eight eighths; the pick-up belongs to the bar it is written in
TUNE = [[(c, 1), (c, 1), (c, 1), (f, 3), (a, 2)], [(c, 1), (c, 1), (c, 1), (f, 3), (a, 2)], [(f, 2), (f, 1), (e, 1), (e, 1), (d, 1), (d, 1), (c, 1)],
        [(c, 1), (c, 1), (c, 1), (e, 3), (g, 2)], [(c, 1), (c, 1), (c, 1), (e, 3), (g, 2)], [(C, 2), (D, 1), (C, 1), (bb, 1), (a, 1), (g, 1), (e, 1)], [(f, 3), (a, 1), (C, 1), (a, 1), (f, 2)]]
BACK = "F F F C C C F".split(); CH = dict(F=(41, (65, 69, 72)), C=(36, (64, 67, 70)), Bb=(46, (65, 70, 74)), Fm=(41, (65, 68, 72)))
UNDER = {60: 57, 62: 58, 64: 60, 65: 60, 67: 64, 69: 65, 70: 67, 72: 69, 74: 70}   # the second trumpet
PROG = {0: 56, 1: 56, 2: 58, 3: 17, 4: 34, 5: 66, 6: 12, 7: 25, 8: 47, 10: 57, 11: 70, 12: 78, 13: 61, 14: 45}
ev = []
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(min(127, v)), 1)); ev.append((t + l, ch, int(p), 0, 0))
def hit(p, t, v): ev.append((t, 9, p, int(min(127, v)), 1))
def play(bar, t, *who, up=0, short=.78):
    for p, l in bar:
        for ch, v, o, low in who: n(ch, (UNDER[p] if low else p) + up + o, t, l * Q * short, v)
        t += l * Q
def band(t, chords, up=0, v=1., full=True, half=False):
    """One bar for each chord: tuba and bass on the beat, organ and guitar between the beats, a kit that pushes."""
    for i, name in enumerate(chords):
        r, ch = CH[name]
        for k in range(4):
            q = t + (i * 4 + k) * B; lo = r + up + (0 if k % 2 == 0 else (7 if r < 40 else -5)); n(2, lo, q, Q * .9, 112 * v); n(4, lo, q, Q * .9, 104 * v)
            for p in ch: n(3, p + up, q + Q, Q * .5, 78 * v); n(7, p + up, q + Q, Q * .5, 92 * v)
            hit(36, q, 112 * v); hit(42, q, 54 * v); hit(46 if full else 42, q + Q, 72 * v); hit(69, q + Q, 60 * v); hit(69, q + Q * 1.5, 44 * v)
            if k % 2 and not half: hit(38, q, 110 * v); hit(39, q, 70 * v)
            if full: hit(56, q, 58 * v); hit(63, q + Q * 1.5, 66 * v); hit(62, q + Q, 60 * v)
def bar(k): return k * B
# 0 to 4: the page falls in, someone looks out of it
hit(49, 0, 104); hit(36, 0, 120); n(2, 29, 0, B, 116); n(8, 41, 0, .5, 110)
for k in (1, 2, 3): hit(36, k * B, 92); hit(42, k * B + Q, 66); n(2, (29, 36, 29)[k - 1], k * B, Q, 100)
for i in range(6): hit(38, bar(3) + i * Q / 3 + Q, 50 + i * 11)
n(14, 65, bar(1.4), .1, 100); n(14, 69, bar(1.4) + .09, .1, 104); n(14, 72, bar(1.4) + .18, .14, 110)
# 4 to 32: a bar of the tune for each day, each led by something else; the band stays
LEAD = [((11, 124, -12, 0), (11, 96, 0, 0)), ((6, 122, 12, 0), (14, 104, 12, 1)), ((5, 116, 0, 0), (5, 96, 0, 1)), ((0, 118, 0, 0), (1, 108, 0, 1), (0, 88, 12, 0)), ((0, 116, 12, 0), (1, 110, 12, 1), (13, 96, 0, 0)), ((12, 118, 12, 0), (14, 92, 0, 0)), ((0, 112, 0, 0), (1, 104, 0, 1), (5, 88, 0, 0), (12, 96, 12, 0))]
for i in range(7): play(TUNE[i], bar(4 + 4 * i), *LEAD[i]); hit(49, bar(4 + 4 * i), 78)
band(bar(4), BACK, v=.86, full=False)
# 32 to 36: up the stairs, a year goes by
for i, p in enumerate([65, 67, 69, 70, 72, 74, 76, 77]): n(0, p, bar(32) + i * Q * .75, Q * .7, 104 + 2 * i); n(1, p - 4, bar(32) + i * Q * .75, Q * .7, 100); n(6, p + 12, bar(32) + i * Q * .75, Q, 96)
for ch in (0, 1, 13, 10): n(ch, {0: 77, 1: 72, 13: 69, 10: 53}[ch], bar(35), B * .8, 116)
band(bar(32), ["Bb"], v=.9); hit(49, bar(35), 112)
# 36 to 48: a meeting lands, the tune climbs half a step and hurries
LANDS = [36.5, 38, 39.5, 40.5, 41.5, 42.5, 43.25, 44, 44.75, 45.5, 46.25, 47]
for i, k in enumerate(LANDS):
    for ch, o in ((10, 0), (2, -12), (13, 12)): n(ch, 41 + i + o, bar(k), B * .55, 112)
    for ch in (0, 1): n(ch, 65 + i + (0 if ch == 0 else -4), bar(k), B * .4, 92 + 2 * i)
    hit(43 if i % 2 else 41, bar(k), 118); hit(36, bar(k), 122); n(8, 36 + i, bar(k), .3, 110)
for k in range(24): hit(42, bar(36) + k * Q, 40 + k * 2.4); n(4, 29 + k // 4, bar(36) + k * Q, Q * .7, 92)
for k in range(12): hit(38, bar(45) + k * B / 4, 40 + 6 * k)
# 48 to 50: nothing; one more, very small
n(14, 89, bar(49.25), .12, 104); n(11, 36, bar(49.55), .3, 96); n(11, 35, bar(49.55) + .16, .3, 86)
# 50 to 52: a question
for i, p in enumerate((65, 69, 72, 77)): n(7, p, bar(50) + i * Q, .5, 104); n(14, p + 12, bar(50) + i * Q, .3, 88)
for i in range(4): hit(39, bar(50) + i * B / 2, 60 + 8 * i); hit(42, bar(50) + i * B / 2, 60)
# 52 to 68: the tune again, everybody, while the meetings are handed on; the band leaves a hole for Friday's shutter
FULL = ((0, 114, 0, 0), (1, 106, 0, 1), (5, 92, 0, 0), (12, 90, 24, 0))
for i, q in enumerate((0, 2, 3, 6)): play(TUNE[q], bar(52 + 4 * i), *FULL); hit(49, bar(52 + 4 * i), 92)
band(bar(52), ["F", "F", "C", "F"], v=.92)
# 68 to 72: Monday, softly, and up
for i, (p, l) in enumerate([(c, 1), (c, 1), (c, 1), (f, 3), (a, 2)]):
    s = sum(x[1] for x in [(c, 1), (c, 1), (c, 1), (f, 3), (a, 2)][:i]); n(11, p, bar(68) + s * Q, l * Q * .9, 118); n(6, p + 12, bar(68) + s * Q, l * Q, 84)
band(bar(68), ["F"], v=.66, full=False, half=True)
for i in range(8): hit(38, bar(71) + i * B / 8, 48 + 9 * i)
# 72 to 82: a whole tone higher, all of them
ALL = ((0, 120, 2, 0), (1, 112, 2, 1), (0, 96, 14, 0), (13, 100, -10, 0), (5, 96, 2, 0), (6, 92, 14, 0), (12, 88, 26, 0))
for i, q in enumerate((0, 1)): play(TUNE[q], bar(72 + 4 * i), *ALL); hit(49, bar(72 + 4 * i), 116)
for p, l, s in [(C, 1, 0), (D, 1, 1), (C, 1, 2), (e, 1, 3)]: play([(p, l)], bar(80) + s * Q, *ALL)
band(bar(72), ["F", "F"], up=2)
for k in range(2):
    q = bar(80 + k); n(2, 38, q, Q, 118); hit(36, q, 116); hit(38, q, 112)
for i in range(6): hit(38, bar(81) + i * B / 6, 70 + 9 * i)
# 82 to 90: the name, then ta-da-da, daa
for ch, p in ((0, 79), (1, 74), (13, 71), (10, 55), (5, 67), (2, 31), (4, 31), (6, 91)): n(ch, p, bar(82), B * .9, 122)
hit(49, bar(82), 122); hit(36, bar(82), 124)
for k in range(1, 6): hit(42, bar(82 + k), 60); hit(42, bar(82 + k) + Q, 50); n(2, 31 if k % 2 else 26, bar(82 + k), Q, 96); hit(36, bar(82 + k), 80); [n(7, p, bar(82 + k) + Q, Q * .5, 84) for p in (67, 71, 74)]
for s, p in ((0, 67), (1, 67), (2, 67), (3, 71)): n(11, p, bar(84) + s * Q, Q * .8, 108)
for s, p in ((0, 74), (.5, 74), (1, 76), (2, 74)): n(0, p, bar(86) + s * B, Q * .7, 92); n(1, p - 3, bar(86) + s * B, Q * .7, 86)
for ch, p in ((0, 79), (1, 74), (13, 71), (10, 55), (2, 31), (8, 43)): n(ch, p, bar(88.5), B * .5, 120)
hit(49, bar(88.5), 110); hit(36, bar(88.5), 122)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 48, 104), (1, 82, 96), (2, 60, 118), (3, 30, 80), (4, 64, 100), (5, 92, 88), (6, 100, 92), (7, 36, 92), (8, 64, 110), (9, 64, 112), (10, 78, 104), (11, 56, 118), (12, 26, 92), (13, 34, 98), (14, 88, 96)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); x = x[:int(37.5 * SR)].astype(float) / 32768
i = int(bar(48) * SR); k = int(.05 * SR); z = int(bar(49.2) * SR); x[i:i + k] *= np.linspace(1, 0, k)[:, None]; x[i + k:z] = 0   # it stops dead
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; x = np.tanh(x / np.abs(x).max() * 1.7) * .9; wavfile.write(out, SR, (x * 32767).astype(np.int16))
