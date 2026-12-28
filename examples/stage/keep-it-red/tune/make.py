"""Flight of the Bumblebee (Rimsky-Korsakov, 1900) for a heap of paper: a clarinet with two gypsy guitars, an upright bass and brushes. It is
written in quarters of a beat, and on every one of them a scrap lands. Played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth,
fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .4                                  # a beat, as in js/words.js
CLAR, GUIT, GUI2, BASS, PIZZ = 0, 1, 2, 3, 4
ev = []
def n(ch, p, b, d, v): ev.append((b * B, ch, p, v, 1)); ev.append(((b + d) * B, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * B, 9, p, v, 1))
def run(notes, b, v=104, chs=(CLAR,), up=0, d=.23):
    for i, p in enumerate(notes): [n(c, p + up, b + i / 4, d, v + (12 if i % 4 == 0 else 0)) for c in chs]


E, DS, D, CS, C, BB, F, AA = 76, 75, 74, 73, 72, 71, 77, 69
THEME = [[E, DS, D, CS, D, CS, C, BB], [C, CS, D, DS, E, F, E, DS], [E, DS, D, CS, D, CS, C, BB], [C, CS, D, DS, E, DS, D, CS],
         [E, DS, D, CS, C, F, E, DS], [E, DS, D, CS, C, CS, D, DS], [E, DS, D, CS, C, F, E, DS], [E, DS, D, CS, C, CS, D, DS]]
AM, E7, DM, A7 = (57, 60, 64, 69), (56, 59, 62, 64), (57, 62, 65, 69), (55, 57, 61, 64)


def pompe(b, beats, chord, v=92, walk=None):
    """The gypsy guitars: a dry stroke on the beat, a harder one after it, and a bass that walks."""
    for i in range(beats):
        c = chord(b + i); [n(GUIT, p, b + i + k * .012, .16 if i % 2 else .3, v + (14 if i % 2 else 0)) for k, p in enumerate(c)]; [n(GUI2, p + 12, b + i + .5 + k * .01, .1, v - 26) for k, p in enumerate(c[1:])]
        root = {AM: 45, E7: 40, DM: 38, A7: 45}[c]; w = (0, 7, 12, 7) if walk is None else walk; n(BASS, root + w[i % 4], b + i, .82, 122); hit(38 if i % 2 else 36, b + i, 78 if i % 2 else 60); hit(42, b + i + .5, 58); hit(40, b + i + .75, 34)


# nobody knows
[n(ch, p, 0, .5, 118) for ch, ps in ((GUIT, (57, 60, 64, 69, 72)), (BASS, (45,)), (PIZZ, (57, 69))) for p in ps]; hit(38, 0, 96)
for b, p in ((1, 40), (1.5, 44)): n(BASS, p, b, .4, 104)
for i, (b, p) in enumerate(((2.5, 45), (3.5, 43), (4.5, 41), (5.5, 40))): n(BASS, p, b, .7, 122); n(CLAR, (69, 67, 65, 64)[i] - 12, b + .5, .14, 92); n(CLAR, (72, 70, 68, 67)[i] - 12, b + .66, .2, 98); [n(PIZZ, x, b, .2, 92) for x in (p + 12, p + 19)]; hit(37, b, 70)
n(BASS, 33, 6.5, .9, 116)
# the shredder, and down it all comes: the opening of the Bumblebee, two octaves and more
run([88 - i for i in range(8)], 7, 92); run([80 + (0, -1, -2, -3, -2, -3, -4, -5)[i % 8] - 5 * (i // 8) + 4 for i in range(24)], 9, 100)
[n(ch, p, 8, .5, 122) for ch, ps in ((GUIT, (56, 59, 64, 68)), (BASS, (40,)), (PIZZ, (52, 64, 76))) for p in ps]; hit(49, 8, 78)
for i in range(20): hit(40, 8 + i / 4, 36 + 3 * i)
for i in range(5): n(BASS, 40 + i, 8 + i, .8, 112)
run([64, 65, 66, 67, 68, 69, 70, 71], 11, 96)
# the scraps find their places
harm = lambda b: AM if (b - 13) % 4 < 2 else E7
pompe(13, 17, harm); [run(t, 13 + 2 * i, 108) for i, t in enumerate(THEME)]; run([C, CS, D, DS], 29, 116)
for b in (17.25, 22, 24.5): [n(PIZZ, p, b, .3, 116) for p in (57, 64, 69, 76)]; hit(49, b, 62)
for b in (24.75, 26, 27.25, 28.5): [n(PIZZ, p + 3 * ((b * 4) % 5) // 2, b + .75, .2, 104) for p in (64, 69)]
# higher, for the napkin
high = lambda b: DM if (b - 30) % 4 < 2 else A7
pompe(30, 5, high, 100); [run(t, 30 + 2 * i, 114, (CLAR, PIZZ), 5) for i, t in enumerate(THEME[:2])]; run([81, 82, 83, 84], 34, 120, (CLAR, PIZZ), 0)
[n(ch, p, 35, .16, 127) for ch, ps in ((GUIT, (57, 62, 65, 69, 74)), (BASS, (38,)), (PIZZ, (62, 74, 86)), (CLAR, (86,))) for p in ps]; hit(38, 35, 120); hit(36, 35, 110)
# nobody breathes. Three letters
n(CLAR, 57, 36.0, .12, 60); n(CLAR, 57, 36.5, .12, 66)
for b, p in ((37, 57), (38, 60), (39, 63)): n(CLAR, p, b, .5, 118); n(BASS, p - 24, b, .9, 127); [n(GUIT, x, b, .25, 112) for x in (p, p + 3, p + 6)]; hit(36, b, 112); hit(38, b, 84)
run([64, 65, 66, 67, 68, 69, 70, 71], 39.75, 104); n(CLAR, 72, 41.75, .2, 118); [n(GUIT, p, 41.75, .2, 112) for p in AM]; n(BASS, 45, 41.75, .6, 122); hit(38, 41.75, 92)
# the answer: the same guitars, at ease
pompe(43, 7, lambda b: AM if b < 45 else DM if b < 47 else E7 if b < 49 else AM, 88)
for b, p, d, v in ((43.66, 76, .5, 104), (44.33, 72, .3, 96), (44.66, 69, .5, 100), (45.33, 77, .5, 108), (46, 74, .3, 96), (46.33, 69, .5, 100), (47, 76, .25, 104), (47.33, 74, .25, 100), (47.66, 71, .25, 100), (48, 68, .4, 106), (48.66, 69, .6, 110)): n(CLAR, p, b, d, v)
# the name, a column to each note
run([64 + i for i in range(12)], 50, 116, (CLAR, PIZZ)); pompe(50, 3, lambda b: E7, 104)
[n(ch, p, 53, .9, 124) for ch, ps in ((GUIT, (57, 60, 64, 69, 72)), (BASS, (33, 45)), (PIZZ, (57, 69, 81)), (CLAR, (81,))) for p in ps]; hit(49, 53, 92); hit(36, 53, 112)
for b, p in ((54, 45), (54.5, 40), (55, 33)): n(BASS, p, b, .4, 116); hit(42, b, 56)
# Kevin
n(CLAR, 64, 57.5, .14, 100); n(CLAR, 63, 57.75, .14, 100); n(CLAR, 62, 58, .14, 100); n(CLAR, 61, 58.25, .14, 100); n(CLAR, 57, 58.75, .3, 112); n(BASS, 33, 58.75, .8, 124); [n(GUIT, p, 58.75, .2, 112) for p in AM]; hit(38, 58.75, 100)

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000)); tr.append(mido.Message("program_change", channel=9, program=40))
for ch, pr, vol, pan in ((CLAR, 71, 124, 66), (GUIT, 25, 88, 40), (GUI2, 24, 76, 92), (BASS, 32, 122, 64), (PIZZ, 45, 84, 78)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol), mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=30)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=int(p), velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]; mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".45", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.3", "-o", "synth.reverb.level=.4", "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
