"""Frère Jacques (France, about 1780), a round: it is only whole when a second voice comes in, as the second sock does. An instrument for each shop. 168 beats a minute.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = 60 / 168, 48000, 83
PROG = {0: 10, 1: 45, 2: 71, 3: 12, 4: 58, 5: 22, 6: 32, 7: 8, 8: 65, 10: 57, 11: 61, 12: 21, 13: 27, 14: 40}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
ONE = [(60, 1), (62, 1), (64, 1), (60, 1)]; TWO = [(64, 1), (65, 1), (67, 2)]; THREE = [(67, .5), (69, .5), (67, .5), (65, .5), (64, 1), (60, 1)]; FOUR = [(60, 1), (55, 1), (60, 2)]
def sing(line, ch, b, v=100, up=0, short=.86, slow=1., minor=0):
    for p, l in line: q = p - (1 if minor and p in (64, 69) else 0); n(ch, q + up, b, l * short * slow, v * (1.06 if l >= 1 else .96)); b += l * slow
def oom(b, beats, root=(48, 43), ch=6, pluck=1, v=1., minor=0, kit=1, up=0):  # bass on the beat, chord after it. The tune needs only C and G
    for k in range(beats): r = root[k % len(root)] + up; [n(pluck, x + up, b + k + .5, .2, 82 * v) for x in (60, 63 if minor else 64, 67)]; n(ch, r - 12, b + k, .45, 108 * v); (hit(36, b + k, 92 * v) if k % 2 == 0 else hit(38 if kit > 1 else 37, b + k, 96 * v), hit(42, b + k, 48 * v), hit(42, b + k + .5, 62 * v)) if kit else None
# 0 to 28: one voice in a box, then more of them
sing(ONE, 0, 0, 98, 12); sing(ONE, 0, 4, 104, 12); oom(4, 4, v=.7, kit=0); [n(7, p, 4.0, 1.5, 96) for p in (72, 76, 79, 84)]
sing(TWO, 1, 8, 118, 0); sing(TWO, 0, 8, 90, 12); oom(8, 4, v=.82); n(3, 84, 8, .4, 112)
sing(THREE, 1, 12, 116); sing(THREE, 3, 12, 92, 12); oom(12, 4, v=.88); sing(THREE, 2, 16, 104); sing(THREE, 1, 16, 108, 12); oom(16, 4, v=.95)
sing(FOUR, 2, 20, 108); sing(FOUR, 14, 20, 104, 12); sing([(72, .5), (67, .5)] * 4, 1, 20, 104); oom(20, 4, v=1.02); [hit(38, 22 + i / 4, 48 + 8 * i) for i in range(8)]
for ch, o, v in ((11, 0, 118), (14, 12, 110), (2, 12, 104)): sing(ONE, ch, 24, v, o)
oom(24, 4, v=1.1, kit=2); hit(49, 24, 110)
# 28 to 52: six shops
sing(ONE, 2, 28, 124); sing(ONE, 1, 28, 112, 12); sing([(72, .5), (76, .5), (79, .5), (76, .5)] * 2, 0, 28, 74); oom(28, 4, kit=2, v=1.05)
sing(TWO, 3, 32, 124); sing(TWO, 3, 32, 116, 12); sing(TWO, 12, 32, 94); sing([(79, .25), (76, .25)] * 8, 3, 32, 74); oom(32, 4, kit=2, v=1.08); hit(49, 32, 100)
n(7, 79, 36, 1, 70); n(7, 84, 39, 1, 52); [hit(75, 37 + k, 40) for k in range(2)]                  # silence, 340 g
sing(THREE, 5, 40, 124, 5); sing(THREE, 14, 40, 112, 17); sing(THREE, 13, 40, 88, 5); oom(40, 4, kit=2, v=1.12, up=5); hit(49, 40, 108); [hit(39, 40.5 + k, 104) for k in range(4)]
sing(ONE, 10, 44, 118, -3, minor=1); sing(ONE, 4, 44, 104, -15, minor=1); oom(44, 4, minor=1, v=.9, kit=1, up=-3)   # in minor, like Mahler's funeral march
sing(THREE, 8, 48, 124, 7); sing(THREE, 11, 48, 114, 7); sing(THREE, 8, 48, 100, -5); oom(48, 4, kit=2, v=1.18, up=7); hit(49, 48, 116)
# 52 to 60: anything
sing(FOUR, 0, 52, 104, 12); sing(FOUR, 1, 52, 104); oom(52, 4, v=.8, kit=0); sing(FOUR, 1, 56, 108, 0); sing(FOUR, 7, 56, 96, 12); [n(14, p, 56, 3.4, 66) for p in (60, 64, 67)]; n(6, 36, 56, 1.5, 96); n(6, 36, 58, 1.5, 96)
# 60: one voice again, alone, and thin. At 72 the second one comes in with the beginning, and it fits
sing(ONE, 0, 60, 100, 12); sing(ONE, 0, 64, 90, 12); oom(60, 7, v=.62, kit=0); sing(ONE, 2, 68, 96, -3, minor=1, short=.98); [hit(38, 70.5 + i / 4, 40 + 9 * i) for i in range(6)]
sing(TWO, 2, 72, 114); sing(ONE, 14, 72, 116, 12); sing(ONE, 0, 72, 90, 24); oom(72, 4, v=.92, kit=1); hit(49, 72, 92)
for ch, o, v in ((11, 0, 122), (2, 12, 116), (8, 0, 112), (3, 12, 108)): sing(THREE, ch, 76, v, o)
sing(TWO, 14, 76, 120, 12); sing(ONE, 0, 76, 96, 24); sing(ONE, 10, 76, 104, 0); oom(76, 4, v=1.2, kit=2); hit(49, 76, 122); [hit(39, 76.5 + k, 108) for k in range(4)]
[n(ch, p, 80, .5, 122) for ch, p in ((11, 60), (11, 64), (11, 67), (8, 72), (14, 76), (6, 36), (1, 72))]; hit(49, 80, 116); hit(36, 80, 124); [n(0, p, 81 + i, .9, 94) for i, p in enumerate((79, 84))]

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 72, 116), (1, 46, 118), (2, 54, 112), (3, 82, 120), (4, 50, 116), (5, 74, 114), (6, 64, 118), (7, 40, 112), (8, 58, 108), (10, 70, 116), (11, 84, 100), (12, 44, 90), (13, 30, 96), (14, 92, 100)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
env = np.ones(L)
for a, b, want in ((0, 8, .08), (8, 24, .1), (24, 36, .135), (36, 40, .034), (40, 52, .14), (52, 60, .1), (60, 72, .078), (72, 76, .115), (76, 83, .15)): g = want / loud(a, b); print(a, round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.03 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]; x = np.tanh(x * 1.35) * .92
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
