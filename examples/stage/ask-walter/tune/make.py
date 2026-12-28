"""Yankee Doodle, 150 beats a minute, for a question that grows: a piccolo and a snare, then an instrument or two for everybody who hears it, up a key for the train and
again for the Air Force, a music box while the computer thinks, all of it for the answer, and nothing at all for "Ask Walter."
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = .4, 48000, 93.75
PIC, XYLO, CLAR, FID, ACC, TRUMP, TUBA, PIZZ, BOX, TROM, BRASS, STR, TIMP, BASSO = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 13, 14
PROG = {PIC: 72, XYLO: 13, CLAR: 71, FID: 40, ACC: 21, TRUMP: 56, TUBA: 58, PIZZ: 45, BOX: 10, TROM: 57, BRASS: 61, STR: 48, TIMP: 47, BASSO: 70}; ev = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(max(1, min(127, v))), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# the tune in half beats: note, length. A is the verse, B the chorus. Chords by the beat (root, kind)
A = [(72, 1), (72, 1), (74, 1), (76, 1), (72, 1), (76, 1), (74, 1), (67, 1), (72, 1), (72, 1), (74, 1), (76, 1), (72, 2), (71, 2), (72, 1), (72, 1), (74, 1), (76, 1), (77, 1), (76, 1), (74, 1), (72, 1), (71, 1), (67, 1), (69, 1), (71, 1), (72, 2), (72, 2)]
B = [(69, 1.5), (71, .5), (69, 1), (67, 1), (69, 1), (71, 1), (72, 2), (67, 1.5), (69, .5), (67, 1), (65, 1), (64, 2), (67, 2), (69, 1.5), (71, .5), (69, 1), (67, 1), (69, 1), (71, 1), (72, 1), (69, 1), (67, 1), (72, 1), (71, 1), (74, 1), (72, 2), (72, 2)]
C, G, FF = (48, 64, 67, 72), (43, 62, 65, 71), (41, 65, 69, 72)
CA, CB = [C, C, C, G, C, C, C, G, C, C, FF, FF, G, G, C, C], [FF, FF, FF, C, C, G, C, C, FF, FF, FF, FF, C, G, C, C]
def play(b0, tune, chords, who, frm=0, to=16, up=0, v=1., comp=(PIZZ,), bass=PIZZ, kit=0, start=0):
    t = 0
    for p, l in tune:
        if frm <= t / 2 < to: [n(ch, p + up + o, b0 + t / 2 - frm, l / 2 * (.8 if l < 2 else .7), vol * v * (1.1 if t % 4 == 0 else .95)) for ch, o, vol in who]
        t += l
    for i in range(frm, to):
        c, b = chords[i], b0 + i - frm
        n(bass, c[0] + up - (12 if bass == TUBA and c[0] + up > 45 else 0) + (7 if i % 2 and chords[i] == chords[i - 1] and c is not G else 0), b, .42, 112 * v)
        [n(ch, p + up, b + .5, .3, 74 * v) for ch in comp for p in c[1:]]
        if kit: hit(36, b, 90 * v); hit(38, b + .5, 72 * v); [hit(38, b + x, 40 * v) for x in (.25, .75)] if i % 2 and kit > 1 else None
        if kit > 2: hit(42, b + .5, 60); hit(49, b, 84) if i % 8 == 0 else None
n(PIC, 60, 0, .1, 0)
for k in range(4): hit(38, .02 + k * .125, 45 + k * 12)
play(.5 - .5, A, CA, [(PIC, 12, 92), (PIZZ, 0, 96)], 0, 10, v=.95)                                              # Walter
n(BASSO, 48, 10, .4, 110); n(BASSO, 43, 10.5, .3, 96)
play(10, A, CA, [(CLAR, 0, 112), (PIZZ, 0, 90)], 8, 14, kit=1)                                                    # Carol, Frank
play(16, B, CB, [(FID, 12, 104), (CLAR, 0, 104), (XYLO, 12, 92)], 0, 8, kit=2, bass=BASSO)                          # everybody
play(24, A, CA, [(XYLO, 12, 108), (CLAR, 0, 100)], 12, 15, kit=1, bass=BASSO)                                      # one, two, three copies
play(27, B, CB, [(TROM, -12, 116), (ACC, 0, 104), (BASSO, -12, 108)], 0, 9, comp=(ACC,), bass=TUBA, kit=2)      # the meeting, and the one about it
[n(ch, p, 36, .4, 104) for ch, p in ((TUBA, 38), (ACC, 66), (ACC, 69), (TROM, 57), (ACC, 60))]; [hit(38, 36 + k / 8, 50 + 9 * k) for k in range(4)]
play(36.5, A, CA, [(TRUMP, 0, 110), (FID, 12, 106), (PIC, 12, 84)], 0, 4, up=2, comp=(ACC, PIZZ), bass=TUBA, kit=3)             # the train
play(40.5, B, CB, [(TRUMP, 0, 118), (BRASS, 0, 108), (PIC, 12, 100), (XYLO, 12, 96)], 0, 5, up=5, comp=(BRASS,), bass=TUBA, kit=3)  # the Air Force
play(45.5, A, CA, [(BASSO, -24, 118), (PIZZ, 0, 108), (XYLO, 12, 90)], 0, 5, up=5, comp=(PIZZ,), bass=BASSO, kit=1)                     # the finest minds
play(50.5, A, CA, [(XYLO, 12, 112), (CLAR, 12, 96), (TRUMP, 0, 96)], 8, 12, up=5, comp=(ACC, PIZZ), bass=TUBA, kit=2)                   # a computer
t = 0
for p, l in A[:14]: n(BOX, p + 17, 54.6 + t * .375, 1.4, 92 - t * 1.5); t += l                                                    # it thinks
[n(PIZZ, 53 + (k % 2) * 7, 54.6 + k * .75, .3, 62) for k in range(7)]
[hit(38, 59.5 + k / 8, 34 + 9 * k) for k in range(8)]; [n(TIMP, 48, 59.5 + k / 8, .12, 46 + 9 * k) for k in range(8)]
ALL = [(TRUMP, 0, 124), (BRASS, 0, 112), (FID, 12, 112), (PIC, 12, 108), (XYLO, 12, 96), (TROM, -12, 112)]
play(60.5, B, CB, ALL, 12, 16, up=7, v=1.05, comp=(BRASS, STR), bass=TUBA, kit=3); hit(49, 60.5, 118); [n(ch, p, 64.05, .3, 120) for ch, p in ((TRUMP, 79), (BRASS, 67), (BRASS, 71), (TUBA, 31), (TIMP, 43))]; hit(49, 64.05, 100)
for k, (p, l) in enumerate(((55, .8), (54, .8), (53, .8), (52, 2.2))): n(TROM, p, 71.9 + k * .82, l, 108 - k * 4); n(BASSO, p - 12, 71.9 + k * .82, l, 90)       # Walter gets it back
play(75, A, CA, [(PIC, 12, 96), (FID, 12, 100), (CLAR, 0, 108), (XYLO, 12, 84)], 0, 6, comp=(PIZZ, ACC), bass=TUBA, kit=2)                     # Normally
play(81, A, CA, [(CLAR, 0, 104), (PIZZ, 0, 96)], 6, 11, comp=(PIZZ,), bass=PIZZ, kit=1)
[n(ch, p, 86, .5, 118) for ch, p in ((XYLO, 91), (XYLO, 84), (PIZZ, 60), (TUBA, 36), (TRUMP, 76), (TRUMP, 72))]; hit(49, 86, 90)
play(88.5, A, CA, ALL, 12, 16, comp=(BRASS, STR), bass=TUBA, kit=3); [n(ch, p, 92.75, .3, 120) for ch, p in ((TRUMP, 72), (TRUMP, 76), (BRASS, 67), (TUBA, 36), (PIC, 96), (TIMP, 48), (XYLO, 96))]; hit(49, 92.75, 70); hit(36, 92.75, 120)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((PIC, 80, 92), (XYLO, 86, 92), (CLAR, 48, 112), (FID, 38, 100), (ACC, 74, 96), (TRUMP, 58, 106), (TUBA, 64, 120), (PIZZ, 56, 116), (BOX, 70, 120), (TROM, 78, 110), (BRASS, 70, 94), (STR, 60, 84), (TIMP, 64, 116), (BASSO, 50, 116)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
env = np.ones(L)
for a, b, want in ((0, 10, .09), (10, 16, .1), (16, 27, .12), (27, 36.5, .13), (36.5, 45.5, .155), (45.5, 50.5, .125), (50.5, 54.5, .135), (54.5, 59.5, .06), (59.5, 64.6, .17), (64.6, 71.8, .0), (71.8, 75, .1), (75, 81, .13), (81, 86, .1), (86, 88.5, .1), (88.5, 93.75, .16)):
    g = want / max(loud(a, b), 1e-4) if want else (.6 if a == 64.6 else 0); print(a, round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.03 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]; x = np.tanh(x * 1.35) * .92
x[-int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
