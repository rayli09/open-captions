"""When the Saints Go Marching In (traditional), twice: a music box alone at night, in minor and never past its first line, then at sunrise the
whole band, in major. A beat is a quarter of a second, two of them make a step. "Oh Lord, I want to be in that number." Played by FluidR3 GM
through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .25                                 # a beat, as in js/words.js
BOX, TRUMP, CLAR, BONE, TUBA, BANJO, PIANO, BASS, CELES = 0, 1, 2, 3, 4, 5, 6, 7, 8
ev = []
def n(ch, p, b, d, v): ev.append((b * B, ch, p, v, 1)); ev.append(((b + d) * B, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * B, 9, p, v, 1))
def box(p, b, d=2, v=100): n(BOX, p + 12, b, d, v); n(CELES, p + 12, b, d, v - 20)


F, Ab, A, Bb, C, G = 65, 68, 69, 70, 72, 67
# the question, and its answer: 1
for b, p in ((1, F), (2, A), (3, Bb)): box(p, b, 1, 112); n(PIANO, p, b, .8, 88)
box(C, 4, 5, 122); [n(PIANO, p, 4, 4, 92) for p in (53, 57, 60, 72)]; n(TUBA, 41, 4, 3, 112); hit(49, 4, 60)
for b in (5, 6, 7, 8): hit(42, b, 54); n(BANJO, 60 if b % 2 else 53, b, .5, 80)
# not counting me: 0
box(Ab, 12, 3, 112); n(TUBA, 36, 12, 1, 122); n(PIANO, 44, 12, 2, 100); n(BONE, 48, 12.9, .5, 108); n(BONE, 47, 13.4, .5, 108); n(BONE, 46, 13.9, 1.6, 112); hit(38, 12, 80)
# a night of questions: the first line again and again, and an answer from the tuba on each tile
for i, (s, notes, end, low) in enumerate(((18, (F, Ab, Bb), C, 41), (24, (F, Ab, Bb), C, 39), (30, (Bb, Ab, F), G, 36), (36, (F, Ab, Bb), C, 37), (42, (C, Ab, F), 60, 34), (47, (C, Ab, F), 60, 32))):
    for k, p in enumerate(notes): box(p, s + k, 1, 104); hit(42, s + k, 52); n(BASS, low + 12, s + k, .5, 84)
    box(end, s + 3, 2, 116); n(TUBA, low, s + 3, .8, 122); [n(PIANO, p, s + 3, 1.2, 92) for p in (low + 12, low + 19, low + 24)]; hit(38, s + 3, 74); hit(37, s + 4, 60)
# nothing. Then one
for b in (52, 53, 54, 55, 56): hit(42, b, 36 + 4 * (b - 52)); n(BASS, 41, b, .3, 62)
box(A, 57, 3, 124); n(PIANO, 77, 57, 3, 84)
box(C, 60, .8, 96); box(C + 2, 61, 1.5, 104)
[n(ch, p, 62.75, .4, 120) for ch, p in ((PIANO, 41), (PIANO, 53), (TUBA, 41), (BANJO, 65))]; hit(38, 62.75, 104)
# and the whole band
TUNE = [(65, F, 1), (66, A, 1), (67, Bb, 1), (68, C, 4.6), (73, F, 1), (74, A, 1), (75, Bb, 1), (76, C, 4.6), (81, F, 1), (82, A, 1), (83, Bb, 1), (84, C, 2), (86, A, 2), (88, F, 2), (90, A, 2), (92, G, 4.4),
        (97, A, 1), (98, A, 1), (99, G, 1), (100, F, 2.8), (103, F, 1), (104, A, 2), (106, C, 1.4), (107.5, C, .5), (108, Bb, 2), (110, A, 1), (111, Bb, 1), (112, C, 2), (114, A, 2), (116, F, 2), (118, G, 2), (120, F, 2.4)]
for b, p, d in TUNE:
    n(TRUMP, p, b, d * .92, 122); n(PIANO, p + 12, b, d * .8, 88)
    if b >= 76: n(BONE, p - 12 + (0 if d < 2 else -3 if p in (C, A) else 0), b, d * .9, 100)
CH = {"F": (53, 57, 60, 65), "C7": (52, 58, 60, 64), "F7": (51, 57, 60, 65), "Bb": (53, 58, 62, 65), "Bbm": (53, 58, 61, 65)}
BARS = ["F", "F", "F", "F", "F", "F", "C7", "C7", "F", "F7", "Bb", "Bbm", "F", "C7", "F"]
LOW = {"F": (41, 36), "C7": (36, 43), "F7": (41, 39), "Bb": (34, 41), "Bbm": (34, 41)}
for i, c in enumerate(BARS):
    b = 64 + 4 * i
    if i == 14: break
    for k in (0, 2): n(TUBA, LOW[c][k // 2], b + k, .9, 122); n(BASS, LOW[c][k // 2] + 12, b + k, .7, 100); hit(36, b + k, 112)
    for k in (1, 3): [n(BANJO, p + 12, b + k + j * .02, .35, 104) for j, p in enumerate(CH[c])]; [n(PIANO, p, b + k, .3, 78) for p in CH[c]]; hit(38, b + k, 104)
    for k in range(4): hit(42 if k % 2 else 51, b + k, 78); hit(40, b + k + .66, 54)
    # the clarinet runs about on top
    if i: c4 = [p + 24 for p in CH[c]]; [n(CLAR, c4[(0, 1, 2, 3, 2, 1, 2, 3)[k] % 4] - (0 if k % 4 else 1), b + k / 2, .42, 92 + 8 * (k % 2 == 0)) for k in range(8)]
hit(49, 68, 112); hit(57, 84, 104); hit(49, 100, 112); hit(57, 112, 112)
for i in range(8): hit(38, 64 + i / 2, 60 + 7 * i)
for i in range(8): hit(38, 118 + i / 4, 70 + 6 * i)
[n(ch, p, 120, 2.4, 126) for ch, ps in ((TRUMP, (F, 77)), (CLAR, (84, 89)), (BONE, (53, 57)), (TUBA, (29, 41)), (PIANO, (41, 53, 57, 60, 65, 77)), (BANJO, (65, 69, 72, 77))) for p in ps]; hit(49, 120, 124); hit(36, 120, 120)
# not counting me, again
box(F, 125, .8, 96); box(A, 126, .8, 96); box(Bb, 127, .8, 100)
[n(ch, p, 128, .5, 122) for ch, p in ((TUBA, 41), (PIANO, 53), (PIANO, 65), (BANJO, 65), (TRUMP, 65))]; box(C, 128, 5, 116); hit(38, 128, 104)

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000)); tr.append(mido.Message("program_change", channel=9, program=32))
for ch, pr, vol, pan in ((BOX, 10, 118, 60), (TRUMP, 56, 108, 60), (CLAR, 71, 78, 92), (BONE, 57, 92, 36), (TUBA, 58, 118, 64), (BANJO, 105, 88, 84), (PIANO, 3, 88, 48), (BASS, 32, 96, 64), (CELES, 8, 84, 76)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol), mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=30)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=int(p), velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]; mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".5", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.3", "-o", "synth.reverb.level=.35", "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
