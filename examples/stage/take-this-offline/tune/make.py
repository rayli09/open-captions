"""Mozart's Turkish March (1783), which takes every order as literally as Otto does: "circle back" plays backwards, "make it pop" stops for the
pop, inside the box it is muffled, on the flagpole it climbs, and "take this offline" pulls its plug. In plain words it is in major.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
B, SR = 25 / 60, 48000; S = B / 4
def t4(a): return [(a + 2, 1), (a, 1), (a - 1, 1), (a, 1)]
# (note, length in sixteenths). A: the head, sixteen beats. C: what follows it, in the parallel major. M: the march proper, in A major
A = t4(69) + [(72, 2), (0, 2)] + [(74, 1), (72, 1), (71, 1), (72, 1), (76, 2), (0, 2), (77, 1), (76, 1), (75, 1), (76, 1)] + t4(81) + t4(81) + [(84, 4), (81, 2), (84, 2), (83, 2), (81, 2), (79, 2), (81, 2), (83, 2), (81, 2), (79, 2), (81, 2), (83, 2), (81, 2), (79, 2), (78, 2), (76, 4)]
C = [(76, 2), (77, 2), (79, 2), (79, 2), (81, 1), (79, 1), (77, 1), (76, 1), (74, 4), (76, 2), (77, 2), (79, 2), (79, 2), (81, 1), (79, 1), (77, 1), (76, 1), (74, 4)]
M = [(85, 4), (81, 2), (83, 2), (85, 2), (83, 2), (81, 2), (80, 2), (78, 2), (80, 2), (81, 2), (83, 2), (80, 2), (76, 2), (81, 2), (83, 2), (85, 4), (81, 2), (83, 2), (85, 2), (83, 2), (81, 2), (80, 2), (78, 2), (83, 2), (80, 2), (76, 2), (81, 4), (0, 4)]
HA = "Am Am Am Am Am Am Am Am Am Em Em Em Em B7 Em Em".split(); HC = "C C G7 G7 C C G7 G7".split(); HM = "A A A A D D E E A A A A D E A A".split()
CH = {"Am": (33, (57, 60, 64)), "Em": (40, (55, 59, 64)), "B7": (35, (57, 59, 63)), "C": (36, (55, 60, 64)), "G7": (43, (53, 59, 62)), "A": (33, (57, 61, 64)), "D": (38, (57, 62, 66)), "E": (40, (56, 59, 64)), "Dm": (38, (57, 62, 65))}
#       0 clavinet, 1 pizzicato, 2 tuba, 3 flute, 4 slap bass, 5 muted guitar, 6 marimba, 7 bassoon, 8 brass, 10 timpani, 11 steel drum, 12 trumpet, 13 piccolo, 14 square lead, 15 bells
PROG = {0: 7, 1: 45, 2: 58, 3: 73, 4: 36, 5: 28, 6: 12, 7: 70, 8: 61, 10: 47, 11: 114, 12: 56, 13: 72, 14: 80, 15: 9}
ev = []
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(min(127, v)), 1)); ev.append((t + l, ch, int(p), 0, 0))
def hit(p, t, v): ev.append((t, 9, p, int(min(127, v)), 1))
def play(tune, k, *who, till=1e9, short=.82, start=0, lift=None):
    t = (k - start) * B
    for p, l in tune:
        if t >= till * B - .001: break
        if p and t >= k * B - .001:
            for ch, v, o in who: n(ch, p + o + (lift(t / B) if lift else 0), t, l * S * short, v)
        t += l * S
def kit(k, beats, v=1., half=False):
    for i in range(beats):
        q = (k + i) * B
        for s in range(4): hit(42, q + s * S, (76, 44, 66, 50)[s] * v)
        if i % 2 == 0: hit(36, q, 120 * v); hit(36, q + 3 * S, 90 * v)
        else: hit(40, q, 116 * v); hit(39, q, 78 * v); hit(36, q + 2 * S, 84 * v); hit(38, q + 3 * S, 44 * v)
        if not half: hit(54, q + 2 * S, 64 * v); hit(70, q + S, 44 * v)
def band(k, chords, v=1., brass=False):
    for i, name in enumerate(chords):
        r, ch = CH[name]; q = (k + i) * B
        for s, o in ((0, 0), (1.5, 12), (2, 0), (3, 7), (3.5, 12)): n(4, r + o, q + s * S, S * .9, (120 if s == 0 else 92) * v)
        for s in (1, 2, 3): [n(5, p, q + s * S, S * .5, (94 if s == 2 else 62) * v) for p in ch]
        if brass: [n(8, p, q + 2 * S, S * 1.1, 92 * v) for p in ch]
def roll(k, long, a=46, z=112, m=8):
    m = int(m * long)
    for s in range(m): hit(38, (k + long * s / m) * B, a + (z - a) * s / m)
def crash(k, v=118): hit(49, k * B, v); hit(36, k * B, 122)
# 0 to 6: first day. A careful bassoon and pizzicato; then somebody lands
play(A, 0, (7, 116, -12), (1, 116, 0), till=4); [hit(37, k * B, 92) for k in (1, 3)]; [hit(42, k * B / 2, 60) for k in range(8)]; roll(2.8, 1.2)
crash(4); n(10, 33, 4 * B, .7, 122); play(A, 4, (0, 118, 0), (3, 96, 12), start=4, till=6); band(4, HA[4:6]); kit(4, 2)
# 6 to 11: circle back. 6.5 to 10.5 is turned round afterwards
hit(39, 6 * B, 100); n(4, 45, 6 * B, .16, 118)
play(A, 6.5, (0, 118, 0), (6, 112, 0), start=4, till=10.5); band(6.5, HA[4:8], .95); kit(7, 3, .9, True); crash(6.52, 100); roll(10.5, .5, 70, 116)
# 11 to 16: pop. The tune holds its breath at 13.75
crash(11, 104); play(A, 11, (14, 74, 0), (6, 116, 12), (1, 104, 0), till=13.7); band(11, HA[:2], .9); kit(11, 2); roll(13, .7, 50, 118)
for i in range(11): n(1, 57 + i, (13 + i * .065) * B, .05, 90 + 3 * i)
crash(14.5); play(A, 14.5, (0, 118, 0), (3, 104, 12), (8, 86, -12), start=5, till=16); band(14.5, ["Am"], 1.); kit(15, 1)
# 16 to 21: the needle. Three jumps, each a step higher
play(A, 16, (0, 114, 0), (12, 82, 0), start=8, till=18); band(16, HA[8:10], .9); kit(16, 2)
for i, k in enumerate((18, 19, 20)): crash(k, 80 + 14 * i); [n(8, p + (0, 3, 7)[i], k * B, .3, 118) for p in (57, 60, 64, 69)]; n(4, 33 + (0, 3, 7)[i], k * B, .3, 120); roll(k + .4, .5, 50, 100)
[n(15, p, 20 * B, .9, 118) for p in (88, 92, 95)]; n(2, 33, 20.8 * B, .3, 122)
# 21 to 26: in the box (muffled afterwards), out of the box at 23.5
play(A, 21, (0, 118, 0), (3, 90, 12), till=25.9); band(21, HA[:5], 1., True); kit(21, 5); crash(23.5)
# 26 to 30: the ocean, on steel drums
crash(26, 90); play(C, 26, (11, 122, 0), (11, 96, -12), (6, 70, 0), till=30); band(26, HC[:4], .9); kit(26, 4, .85); [n(10, 36 if i % 2 else 31, (26 + i / 2) * B, .3, 96) for i in range(8)]
# 30 to 35: up the pole
play(C, 30, (12, 112, 0), (13, 92, 12), till=32); band(30, HC[:2], .95); roll(30, 2, 60, 84, 8)
for i in range(16): n(12 if i % 2 else 13, 67 + i, (32 + i * .1) * B, .07, 96 + i); n(1, 55 + i, (32 + i * .1) * B, .07, 110)
crash(33.6, 112); [n(12, p, (33.6 + k) * B, l * B, 116) for p, k, l in ((79, 0, .24), (79, .25, .24), (79, .5, .24), (84, .75, .65))]; [n(8, p, 34.35 * B, .6 * B, 104) for p in (60, 64, 67, 72)]; n(2, 36, 34.35 * B, .5 * B, 116)
# 35 to 39: the plug. At 39 the tune dies
crash(35, 100); play(A, 35, (0, 118, 0), (3, 90, 12), (14, 50, 0), till=39.2); band(35, HA[:4], 1., True); kit(35, 4)
for k in (36.5, 37.25, 38): n(2, 33, k * B, .2, 122); n(10, 33, k * B, .3, 116)
# 39 to 44: nothing; from 42.4 somebody hums the tune to themselves
[n(7, p, (42.4 + i * .25) * B, .09, 96) for i, p in enumerate((59, 57, 56, 57))]; n(7, 60, 43.4 * B, .12, 104)
# 44 to 60: plain words, in A major, everybody
crash(44, 124); [n(8, p, 44 * B, .5, 118) for p in (57, 61, 64, 69)]; n(13, 81, 43.5 * B, .16, 92); n(13, 83, 43.75 * B, .16, 100)
play(M, 44, (13, 110, 0), (12, 104, -12), (0, 114, 0), (15, 78, 0)); band(44, HM, 1., True); kit(44, 16)
[n(2, CH[c][0] + (12 if CH[c][0] < 36 else 0) - (7 if i % 2 else 0), (44 + i) * B, .3 * B, 108) for i, c in enumerate(HM)]; crash(52); roll(59, 1, 60, 120)
# 60 to 65: from far away, broad; 65: the name
crash(60, 124); play(M, 60, (13, 112, 0), (12, 112, -12), (0, 114, 0), (8, 96, -12), (15, 84, 0), till=64); band(60, HM[:4], 1., True); kit(60, 4); roll(64, 1, 60, 122)
[n(8, p, 64 * B, .3, 112) for p in (59, 64, 68)]; n(2, 40, 64 * B, .5, 118)
crash(65, 124); play([(85, 2), (81, 2), (83, 2), (80, 2), (81, 4)], 65, (13, 112, 0), (12, 110, -12), (0, 112, 0), (15, 90, 0)); band(65, ["A", "E"], 1., True); kit(65, 2)
[n(8, p, 67 * B, .8 * B, 116) for p in (57, 61, 64, 69, 73)]; n(2, 33, 67 * B, .7 * B, 118); crash(67, 118)
# 70 to 75: per my last email
n(1, 57, 70 * B, .3, 104); n(1, 64, 71 * B, .3, 100); crash(72.5, 124); [n(8, p, 72.5 * B, 1. * B, 122) for p in (45, 57, 61, 64, 69)]; n(2, 33, 72.5 * B, 1. * B, 122)
[n(15, p, (73.75 + i * .25) * B, .4, 96) for i, p in enumerate((81, 85))]; n(1, 57, 74.25 * B, .3, 110); n(4, 45, 74.25 * B, .2, 110)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 58, 112), (1, 46, 116), (2, 64, 108), (3, 84, 96), (4, 64, 112), (5, 92, 84), (6, 40, 116), (7, 60, 116), (8, 72, 88), (10, 64, 110), (11, 50, 118), (12, 48, 98), (13, 80, 100), (14, 64, 88), (15, 90, 92)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(75 * B * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768; x = np.tanh(x / np.abs(x).max() * 1.8)
at = lambda k: int(k * B * SR)
def ease(i, z, k=240): x[i:i + k] *= np.linspace(0, 1, k)[:, None]; x[z - k:z] *= np.linspace(1, 0, k)[:, None]
i, z = at(6.5), at(10.5); x[i:z] = x[i:z][::-1]; ease(i, z)                       # circle back
i = at(13.75); x[i:i + 900] *= np.linspace(1, 0, 900)[:, None]; x[i + 900:at(14.49)] = 0   # before the pop
i, z = at(21), at(23.48); x[i:z] = sosfilt(butter(4, 420, 'low', fs=SR, output='sos'), x[i:z], axis=0) * 1.25; ease(i, z)   # in the box
i, z = at(39), at(39.9); u = np.linspace(0, 1, z - i); src = at(38.2) + np.cumsum((1 - u) ** 1.6); x[i:z] = np.stack([np.interp(src, np.arange(L), x[:, c]) for c in (0, 1)], 1) * (1 - u ** 3)[:, None]; x[z:at(42.3)] = 0   # no power
x[-int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x * .9, -1, 1) * 32767).astype(np.int16))
