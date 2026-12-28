"""Johann Pachelbel's Canon in D (about 1690), first by a polite string quartet, then by a punk band, 180 beats a minute.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = 1 / 3, 48000, 77
PROG = {0: 40, 1: 41, 2: 42, 3: 45, 4: 30, 5: 29, 6: 33, 7: 61, 8: 52, 10: 6, 11: 48}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
ROOT = [50, 45, 47, 42, 43, 38, 43, 45]; MINOR = [0, 0, 1, 1, 0, 0, 0, 0]                      # D A Bm F#m G D G A
HIGH = [78, 76, 74, 73, 71, 69, 71, 73]; LOW = [74, 73, 71, 69, 67, 66, 67, 64]
RUN = [[(81, 2), (78, 1), (79, 1), (81, 2), (78, 1), (79, 1)], [(p, 1) for p in (81, 69, 71, 73, 74, 76, 78, 79)], [(78, 2), (74, 1), (76, 1), (78, 2), (66, 1), (67, 1)], [(p, 1) for p in (69, 71, 69, 67, 69, 66, 67, 69)],
       [(67, 2), (71, 1), (69, 1), (67, 2), (66, 1), (64, 1)], [(p, 1) for p in (66, 64, 62, 64, 66, 67, 69, 71)], [(67, 2), (71, 1), (69, 1), (71, 2), (73, 1), (74, 1)], [(p, 1) for p in (69, 71, 73, 74, 76, 78, 79, 81)]]
def chord(i, lo=57): r = ROOT[i]; return sorted((x - lo) % 12 + lo for x in (r, r + 4 - MINOR[i], r + 7))
def quartet(b, i, long, parts="bplr", v=1.):            # b bass, p plucked, h high tune, l second voice, r run
    if "b" in parts: n(2, ROOT[i], b, long * .92, 104 * v)
    if "p" in parts:
        c = chord(i, 57); [n(3, c[(0, 1, 2, 1)[k % 4]] + 12 * (k % 4 == 0 and k > 0), b + k * long / 4, .3, 96 * v) for k in range(4)]
    if "h" in parts: n(0, HIGH[i], b, long * .95, 104 * v)
    if "l" in parts: n(1, LOW[i], b, long * .95, 88 * v)
    if "r" in parts:
        k = b
        for p, l in RUN[i]: q = l * long / 8; n(0, p, k, q * .9, 108 * v); k += q
def polite(b, i, long, parts, v=1., clap=0):
    quartet(b, i, long, parts, v)
    for k in range(int(long)): hit(42, b + k + .5, 46 + clap); hit(37, b + k, (58 if k % 2 else 40) + clap) if clap else None
def punk(b, i, long, lead="r", v=1.):                   # power chords on every half beat, the run on top, drums
    r = ROOT[i] - (12 if ROOT[i] > 46 else 0)
    for k in range(int(long * 2)): a = b + k / 2; acc = 1.1 if k % 4 == 0 else .92; [n(4, r + 12 + x, a, .42, 104 * v * acc) for x in (0, 7, 12)]; n(5, r + 12, a, .42, 92 * v); n(5, r + 19, a, .42, 88 * v); n(6, r, a, .42, 124 * v)
    for k in range(int(long)): hit(36, b + k, 124); hit(38, b + k + .5, 122); hit(46 if v > .9 else 42, b + k, 92); hit(46 if v > .9 else 42, b + k + .5, 84)
    hit(36, b + long - .25, 104)
    if lead == "r":
        k = b
        for p, l in RUN[i]: q = l * long / 8; n(7, p, k, q * .9, 100); n(0, p + 12, k, q * .9, 104); n(11, p, k, q * .9, 92); k += q
    if lead == "h": n(8, HIGH[i], b, long * .95, 122); n(8, HIGH[i] - 12, b, long * .95, 118); n(7, HIGH[i], b, long * .9, 104); n(0, HIGH[i] + 12, b, long * .9, 96)
# 0 to 16: one round, a chord for each two beats; every rule brings somebody new. Then louder
for i in range(8): polite(i * 2, i, 2, ("bp", "bph", "bphl", "bplr")[min(3, i // 2)], .95 + .02 * i, 0 if i < 4 else 14)
for i in range(6): polite(16 + i * 2, i, 2, "bplr", 1.1, 22 + 6 * i); [hit(36, 16 + i * 2 + k, 78 + 6 * i) for k in range(2)]
[(hit(38, 28 + i * .25, 40 + 5 * i), n(1, 57 + (i % 2) * 7, 28 + i * .25, .2, 80 + 2 * i), n(0, 69 + (i % 3) * 4, 28 + i * .25, .2, 84 + 2 * i)) for i in range(16)]; [n(11, p, 28, 4, 88) for p in (57, 61, 64, 69)]
for a in (29.9, 30.6, 31.3): n(3, 57, a, .5, 120); n(2, 45, a, .5, 120); hit(76, a, 118)
[hit(x, 32.25 + k * .25, 118) for k, x in enumerate((50, 48, 45))]
# 33 to 57: the band
for i in range(4): punk(33 + i, i, 1, None); hit(49, 33 + i, 116)
for i in range(10): punk(37 + i * 2, (4 + i) % 8, 2, "r" if i < 2 or 4 <= i < 6 else "h", 1.06 if i >= 4 else 1.); (i in (0, 4, 7)) and hit(49, 37 + i * 2, 120)
[n(ch, p, 57, .5, 124) for ch, p in ((4, 50), (4, 57), (4, 62), (5, 50), (6, 38), (7, 74), (0, 86))]; hit(49, 57, 122); hit(36, 57, 127)
# 58.4 on: the quartet again, as if nothing had happened
n(3, 74, 58.4, .3, 104); n(3, 78, 59, .3, 104); [n(ch, p, 60, .6, 122) for ch, p in ((4, 50), (4, 57), (5, 50), (6, 38), (7, 66), (0, 81))]; hit(49, 60, 116); hit(36, 60, 124)
for i in range(4): quartet(60.5 + i * 1.7, i, 1.7, "bplr", 1.1); [hit(42, 60.5 + i * 1.7 + k * .425, 54) for k in range(4)]
n(3, 69, 67.6, .3, 100); n(3, 74, 68.2, .3, 100); n(3, 78, 68.8, .3, 100); n(2, 45, 69.4, .5, 120); [n(3, 81 - i * 2, 70.6 + i * .2, .2, 88) for i in range(6)]
for i, c in enumerate((4, 5, 6, 7)): punk(72 + i * .75, c, .75, None)
[n(ch, p, 75, 1.9, 124) for ch, p in ((4, 50), (4, 57), (4, 62), (5, 50), (6, 38), (7, 74), (0, 86), (0, 78), (11, 66), (8, 74))]; hit(49, 75, 127); hit(36, 75, 127)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 44, 112), (1, 78, 108), (2, 70, 112), (3, 54, 118), (4, 22, 98), (5, 106, 98), (6, 64, 118), (7, 56, 100), (8, 72, 110), (11, 64, 96)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
env = np.ones(L)
for a, b, want in ((0, 14, .078), (14, 32.2, .095), (32.2, 58, .15), (58, 59.9, .08), (59.9, 67.4, .105), (67.4, 71.9, .085), (71.9, 77, .14)): g = want / loud(a, b); print(a, round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.03 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]; x = np.tanh(x * 1.35) * .92
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
