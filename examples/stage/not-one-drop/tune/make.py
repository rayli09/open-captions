"""The Blue Danube by Johann Strauss II (1867), first waltz: it begins with two instruments and gets a new one with every part of the machine. When the Earth stops, it floats. 200 beats a minute.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = .3, 48000, 126
PIZZ, XYLO, CLAR, FID, ACC, TRUMP, BASS, HARP, STR, TROM, FLUTE, BRASS, GUIT, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14
PROG = {PIZZ: 45, XYLO: 13, CLAR: 71, FID: 40, ACC: 21, TRUMP: 56, BASS: 58, HARP: 46, STR: 48, TROM: 57, FLUTE: 73, BRASS: 61, GUIT: 9, TIMP: 47}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# the waltz, bar by bar: the tune (beat, note, length), the two high notes that answer it, the chord (bass, then three above)
D, A7, G, EM = (50, 62, 66, 69), (45, 61, 64, 67), (43, 59, 62, 67), (52, 59, 64, 67)
RISE = lambda a, b, c: [(0, a, .9), (1, b, .9), (2, c, .9)]
def four(up, top, first, second, c1, c2, to=None): return [(RISE(*up), [], c1), ([(0, top, 1.9)], [(2, first, .35)], c1), ([], [(0, first, .5), (2, second, .35)], c2), ([(2, to, .8)], [(0, second, .5)], c2)]
T = four((62, 66, 69), 69, 81, 78, D, D, 62) + four((62, 66, 69), 69, 81, 79, D, A7, 61) + four((61, 64, 71), 71, 83, 79, A7, A7, 61) + four((61, 64, 71), 71, 83, 78, A7, D, 62) + four((62, 66, 69), 74, 86, 81, D, D, 62) + four((62, 66, 69), 74, 86, 83, D, G, 64) + [
    (RISE(64, 67, 71), [], EM), ([(0, 71, 2.8)], [], EM), ([(0, 71, .9), (1, 68, .9), (2, 69, .9)], [], A7), ([(0, 78, 2.9)], [], D), ([(0, 78, 1.9), (2, 74, .9)], [], D), ([(0, 66, 1.9), (2, 66, .9)], [], A7)]
def play(b, bars, who, answer, v=1., pluck=(PIZZ,), kit=0, bass=PIZZ):
    for i, x in enumerate(bars):
        t0 = b + 3 * i; tune, high, c = T[x]
        for t, p, l in tune: [n(ch, p + up, t0 + t, l, vol * (1.08 if t == 0 else .97)) for ch, up, vol in who if p]
        for t, p, l in high: [n(ch, p + up + k, t0 + t, l, vol) for ch, up, vol in answer for k in ((0, -3 if p != 79 else -3))]
        n(bass, c[0] - (12 if bass == BASS and c[0] > 46 else 0), t0, .8, 112 * v)
        for k in (1, 2): [n(ch, p, t0 + k + (.0 if k == 1 else .02), .35, 78 * v) for ch in pluck for p in c[1:]]
        if kit: hit(36, t0, 96 * v); [hit(42 if kit < 3 else 38, t0 + k, (58 if kit < 3 else 70) * v) for k in (1, 2)]
        if kit > 1: [hit(76 if k % 2 else 77, t0 + k / 2, 56 * v) for k in range(6)]
n(CLAR, 62, 0, .4, 0)
play(0, range(0, 6), [(PIZZ, 12, 112), (CLAR, 0, 92)], [(XYLO, 0, 96)])                                                                        # one cup, a snail
play(18, range(6, 10), [(CLAR, 12, 112), (PIZZ, 12, 100)], [(XYLO, 0, 108), (GUIT, 0, 70)], 1, kit=1); [n(PIZZ, 50 + 7 * k + o, 23 + k * .5, .2, 90) for k in range(4) for o in (0, 12)]    # springs
play(30, range(10, 14), [(FID, 12, 108), (CLAR, 12, 100)], [(XYLO, 0, 108), (FLUTE, 0, 100)], 1, kit=1)                                          # rings
play(42, range(14, 17), [(ACC, 12, 112), (FID, 12, 104)], [(XYLO, 0, 112), (FLUTE, 0, 104)], 1.02, (PIZZ, ACC), 1)                             # wheels, a crumb
play(51, range(17, 23), [(ACC, 12, 108), (TRUMP, 0, 108), (FID, 12, 100)], [(XYLO, 0, 112), (GUIT, 0, 84)], 1.05, (PIZZ, ACC), 2)                # rails, Dave
play(69, range(23, 26), [(TRUMP, 0, 114), (TROM, -12, 104), (FID, 12, 104)], [(XYLO, 0, 112), (FLUTE, 0, 110)], 1.08, (PIZZ, BRASS), 2, BASS)    # the building
play(78, range(26, 30), [(TRUMP, 0, 122), (BRASS, 0, 112), (FID, 12, 112), (FLUTE, 12, 108)], [], 1.12, (BRASS, STR), 3, BASS); hit(49, 78, 110); hit(49, 87, 100)
for k in range(24): hit(38, 84 + k / 4, 40 + 2.6 * k); n(TIMP, 45, 84 + k / 4, .2, 50 + 2.4 * k)
[n(TIMP, p, 90, 2, 124) for p in (38, 45)]; hit(57, 90, 90)
for b, p in ((91, 62), (93, 62), (95, 66), (97, 69), (99, 69)): n(STR, p + 12, b, 2.6 if p != 69 else 4, 84); n(HARP, p + 24, b, 2.5, 78); n(FLUTE, p + 12, b, 1.9, 60)       # nothing holds it any more
[n(STR, p, 91, 9, 50) for p in (50, 57, 62)]; [n(GUIT, p, b, .8, 60) for b, p in ((101, 93), (102, 93), (103, 90), (104, 90))]
FULL = [(TRUMP, 0, 124), (BRASS, 12, 104), (FID, 12, 114), (XYLO, 12, 104), (CLAR, 12, 104)]
play(111, (27, 28), FULL, [], 1.15, (BRASS, STR), 3, BASS); hit(49, 111, 122); T[29] = ([(0, 66, 1.9), (2, 64, .9)], [], A7); play(117, (29,), FULL, [], 1.12, (BRASS, STR), 3, BASS)
[n(ch, p, 120, 1.6, 122) for ch, p in ((TRUMP, 62), (TRUMP, 74), (BRASS, 62), (BRASS, 66), (BRASS, 69), (FID, 86), (XYLO, 86), (TROM, 50), (BASS, 38), (TIMP, 38))]; hit(49, 120, 118); hit(36, 120, 120)
[n(ch, p, 125, .3, 116) for ch, p in ((PIZZ, 50), (PIZZ, 62), (XYLO, 86), (BASS, 38))]

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((PIZZ, 56, 118), (XYLO, 84, 98), (CLAR, 46, 112), (FID, 40, 100), (ACC, 72, 104), (TRUMP, 60, 108), (BASS, 64, 118), (HARP, 90, 112), (STR, 64, 100), (TROM, 76, 108), (FLUTE, 80, 108), (BRASS, 70, 96), (GUIT, 34, 112), (TIMP, 64, 118)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
env = np.ones(L)
for a, b, want in ((0, 17, .085), (17, 41, .105), (41, 68, .13), (68, 78, .14), (78, 90, .165), (90, 94, .1), (94, 105, .06), (105, 111, 0), (111, 126, .16)):
    g = want / loud(a, b) if want else 0; print(a, round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.03 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]; x = np.tanh(x * 1.35) * .92
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
