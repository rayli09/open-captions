"""Caprice no. 24 by Paganini (1817): a tune that is itself made of one small figure, changed again and again, as the words are. A family of words, a set of instruments. 160 beats a minute.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = 60 / 160, 48000, 82
PIZZ, XYLO, CLAR, FID, ACC, TRUMP, BASS, HARP, STR, TROM, FLUTE, BRASS, GUIT, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14
PROG = {PIZZ: 45, XYLO: 13, CLAR: 71, FID: 40, ACC: 21, TRUMP: 59, BASS: 32, HARP: 46, STR: 48, TROM: 57, FLUTE: 73, BRASS: 61, GUIT: 25, TIMP: 47}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
FIG = lambda top, a, b, c: [(0, top, .55), (.75, a, .2), (1, a, .22), (1.25, b, .22), (1.5, c, .22), (1.75, a, .22)]
# the theme, bar by bar: its notes, its chord (bass, then three above)
T = [(FIG(69, 69, 72, 71), (45, 57, 60, 64)), (FIG(76, 64, 68, 66), (40, 56, 59, 64)), (FIG(69, 69, 72, 71), (45, 57, 60, 64)), (FIG(76, 64, 68, 66), (40, 56, 59, 64)),
     (FIG(69, 69, 73, 71), (45, 57, 61, 67)), (FIG(74, 62, 65, 64), (38, 57, 62, 65)), (FIG(67, 67, 71, 69), (43, 55, 59, 65)), (FIG(72, 60, 64, 62), (36, 55, 60, 64)),
     (FIG(77, 71, 74, 72), (47, 57, 62, 65)), (FIG(76, 69, 72, 71), (45, 57, 60, 64)), ([(0, 77, .9), (1, 75, .45), (1.5, 76, .45)], (41, 57, 60, 65)), ([(0, 69, .7), (1, 57, .5)], (45, 57, 60, 64))]
def tune(b, bar, who, major=0):
    for t, p, l in T[bar][0]:
        if major and p % 12 in (0, 7): p += 1
        for ch, up, v in who: n(ch, p + up, b + t, l, v * (1.12 if t in (0, 1) else .94))
def band(b, bar, v=1., pluck=PIZZ, kit=1, major=0):
    c = T[bar][1]; [n(BASS, c[0] + (12 if c[0] < 38 else 0) + (7 if i and bar != 9 else 0), b + i, .45, 108 * v) for i in range(2)]
    for i in range(2): [n(pluck, p + (1 if major and p % 12 == 0 else 0), b + i + .5, .2, 84 * v) for p in c[1:]]
    if kit: hit(36, b, 104 * v); hit(38 if kit > 1 else 37, b + 1, 100 * v); [hit(42, b + k / 2, (70 if k % 2 else 50) * v) for k in range(4)]
    if kit > 2: [hit(39, b + 1, 96 * v), hit(36, b + 1.5, 84 * v)]
def run(b, bars, who, v=1., **k): [(tune(b + 2 * i, x, who, k.get('major', 0)), band(b + 2 * i, x, v, **k)) for i, x in enumerate(bars)]
run(0, [0], [(PIZZ, 12, 112)], .55, kit=0); run(2, [1], [(PIZZ, 12, 114), (XYLO, 12, 84)], .75, kit=1); run(4, [2], [(PIZZ, 12, 116), (HARP, 24, 100), (XYLO, 12, 92)], .85)          # pea, pear, pearl
run(6, [3, 0, 1, 2], [(ACC, 12, 112), (GUIT, 0, 100)], 1, kit=2, pluck=GUIT); hit(49, 7, 84)                                    # car, carp, carpet
run(14, [4, 5, 6], [(XYLO, 12, 122), (FLUTE, 12, 104)], 1, kit=2); run(20, [7, 8, 9], [(FID, 12, 108), (CLAR, 0, 112)], 1.02, kit=2, pluck=PIZZ)   # pin; bee
run(26, [10], [(TRUMP, 0, 112), (XYLO, 12, 100)], 1.02, kit=2); run(28, [0, 1], [(TRUMP, 0, 120), (HARP, 24, 104), (FID, 12, 100)], 1.08, kit=3); hit(49, 28.5, 108); [n(HARP, 69 + k, 28 + i * .06, .5, 84) for i, k in enumerate((0, 3, 7, 12, 15, 19, 24, 27))]
n(PIZZ, 69, 32, .3, 100); n(PIZZ, 57, 32, .3, 100); [hit(76 if k % 2 else 77, 32.5 + k * .5, 62) for k in range(4)]             # it waits
run(35, [4, 5], [(CLAR, 12, 114), (FLUTE, 12, 108), (PIZZ, 12, 92)], 1.05, kit=2); run(39, [6, 7], [(TROM, -12, 122), (TRUMP, 0, 110)], 1.05, kit=2)
run(43, [0, 1], [(CLAR, 12, 116), (XYLO, 12, 92)], .9, kit=1, major=1); run(47, [2], [(CLAR, 12, 112), (GUIT, 0, 96)], .85, kit=1, major=1); [n(PIZZ, p, 49 + i / 2, .3, 104) for i, p in enumerate((64, 68))]
[n(ch, p, 50, 1.6, 126) for ch, p in ((BRASS, 45), (BRASS, 51), (BRASS, 57), (TROM, 39), (TIMP, 45))]; hit(49, 50, 104)           # in a pan
for k in range(6): n(PIZZ, 45 if k % 2 == 0 else 46, 51.5 + k, .3, 92 + 3 * k); n(TIMP, 45, 51.5 + k, .2, 58 + 6 * k); n(TIMP, 45, 51.8 + k, .2, 44 + 6 * k)
for i, p in enumerate((57, 58, 60, 61, 63, 64)): n(STR, p, 52 + i, 1.1, 48 + 9 * i); n(STR, p + 6, 52 + i, 1.1, 42 + 9 * i)
for k in range(24): hit(38, 57 + k / 8, 34 + 3.6 * k)
for i in range(12): n(FID, 64 + i, 57 + i / 4, .24, 72 + 4 * i); n(CLAR, 64 + i, 57 + i / 4, .24, 72 + 4 * i)
ALL = [(TRUMP, 0, 118), (BRASS, 12, 100), (FID, 12, 108), (XYLO, 12, 104), (CLAR, 12, 100)]
run(60, [0, 1, 2, 3], ALL, 1.2, kit=3); [hit(49, b, 116) for b in (60, 64)]; hit(57, 66, 112)
for i, x in enumerate((0, 1, 2, 3)): c = T[x][1]; [n(BRASS, c[1 + j] , 60 + 2 * i + t, .3, 104) for t in (.5, 1.5) for j in range(3)]; n(TROM, c[0], 60 + 2 * i, .8, 118); n(TROM, c[0] + 7, 61 + 2 * i, .8, 112)
run(68, [8, 9], [(FLUTE, 12, 108), (FID, 12, 104), (XYLO, 12, 92)], 1.05, kit=2)
[n(ch, p, 72, .8, 120) for ch, p in ((BRASS, 65), (BRASS, 69), (TRUMP, 77), (TROM, 41))]; [n(ch, p, 73, .8, 122) for ch, p in ((BRASS, 64), (BRASS, 68), (TRUMP, 76), (TROM, 40))]; [hit(36, b, 110) for b in (72, 73, 74)]; [hit(38, 73.5 + k / 8, 70 + 8 * k) for k in range(4)]
[n(ch, p, 74, .7, 124) for ch, p in ((BRASS, 57), (BRASS, 60), (BRASS, 64), (TRUMP, 69), (TRUMP, 81), (TROM, 45), (XYLO, 81), (TIMP, 45))]; hit(49, 74, 116)
for b, p in ((78, 69), (78, 76), (78, 81)): n(PIZZ, p, b, .3, 112); n(XYLO, p + 12, b, .3, 84)
[n(PIZZ, p, 79 + i * .25, .2, 96) for i, p in enumerate((69, 69, 72, 71))]; [n(ch, p, 80, .6, 116) for ch, p in ((PIZZ, 57), (PIZZ, 64), (PIZZ, 69), (XYLO, 81), (TROM, 45))]

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((PIZZ, 56, 118), (XYLO, 84, 98), (CLAR, 46, 112), (FID, 40, 100), (ACC, 72, 104), (TRUMP, 60, 108), (BASS, 64, 118), (HARP, 90, 112), (STR, 64, 100), (TROM, 76, 108), (FLUTE, 80, 108), (BRASS, 70, 96), (GUIT, 34, 112), (TIMP, 64, 118)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
env = np.ones(L)
for a, b, want in ((0, 2, .075), (2, 6, .1), (6, 14, .125), (14, 28, .13), (28, 32, .145), (32, 35, .03), (35, 43, .13), (43, 50, .105), (50, 51.5, .12), (51.5, 57, .055), (57, 60, .1), (60, 68, .165), (68, 72, .12), (72, 75, .15), (75, 78, 0), (78, 82, .09)):
    g = want / loud(a, b) if want else 0; print(a, round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.03 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]; x = np.tanh(x * 1.35) * .92
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
