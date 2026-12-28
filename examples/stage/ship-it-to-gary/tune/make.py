"""Ravel's Bolero (1928) at 120 for a release that grows: one flute and a snare drum for one person, more players for more people, everybody
for everybody. The theme is written in quarters of a beat, three beats to a bar. Played by FluidR3 GM through fluidsynth. Needs mido,
fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .5                                  # a beat, as in js/words.js
FLUTE, CLAR, SAX, HORN, TRUMP, STR, PIZZ, BASS, BASSOON = 0, 1, 2, 3, 4, 5, 6, 7, 8
TROMB, HARP = 10, 11
ev = []
def n(ch, p, b, d, v): ev.append((b * B, ch, p, v, 1)); ev.append(((b + d) * B, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * B, 9, p, v, 1))


THEME = [(0, 72, 6), (6, 71, 1), (7, 72, 1), (8, 74, 1), (9, 72, 1), (10, 71, 1), (11, 69, 1), (12, 72, 2), (14, 72, 1), (15, 69, 1), (16, 72, 6),
         (22, 71, 1), (23, 72, 1), (24, 69, 1), (25, 67, 1), (26, 64, 1), (27, 65, 1), (28, 67, 9), (37, 65, 1), (38, 64, 1), (39, 62, 1),
         (40, 64, 1), (41, 65, 1), (42, 67, 1), (43, 69, 1), (44, 67, 9), (53, 69, 1), (54, 71, 1), (55, 69, 1), (56, 67, 1), (57, 65, 1), (58, 64, 1), (59, 62, 1),
         (60, 64, 1), (61, 62, 1), (62, 60, 4), (66, 60, 1), (67, 62, 1), (68, 64, 1.5), (70, 65, 1.5), (72, 62, 4), (76, 67, 18),
         (96, 74, 7), (103, 72, 1), (104, 71, 1), (105, 69, 1), (106, 71, 1), (107, 72, 1), (108, 74, 1), (109, 72, 1), (110, 71, 3), (113, 72, 1), (114, 71, 1), (115, 69, 1),
         (116, 72, 1), (117, 71, 1), (118, 69, 1), (119, 65, 2.7), (122, 65, .7), (123, 65, .7), (124, 65, .7), (126, 69, .7), (128, 72, 1), (129, 69, 1), (130, 71, 1), (131, 67, 1),
         (132, 65, 1.5), (134, 65, .7), (135, 65, .7), (136, 65, .7), (138, 69, .7), (140, 71, 1), (141, 67, 1), (142, 69, 1), (143, 65, 1)]
SNARE = [0, 2, 2.67, 3.33, 4, 6, 6.67, 7.33, 8, 10, 12, 14, 14.67, 15.33, 16, 18, 18.67, 19.33, 20, 20.67, 21.33, 22, 22.67, 23.33]


def tune(ch, first, last, at, v, up=0, short=1):
    """The theme from quarter FIRST to LAST, put at beat AT."""
    for s, p, d in THEME:
        if first <= s < last: n(ch, p + up, at + (s - first) / 4, min(d, last - s) / 4 * .96 * short, v + (7 if s % 4 == 0 else 0))


def drums(a, z, v, big=0):
    for i in range(int((z - a) / 6) + 1):
        for s in SNARE:
            b = a + i * 6 + s / 4
            if b < z - .01: hit(38, b, v + (16 if s % 4 == 0 else 0)); hit(75 if s % 4 else 85, b, v - 6)
    for i in range(int((z - a) / 3)):
        b = a + i * 3
        if big: hit(36, b, 104); hit(41 if i % 2 else 43, b + 2, 92); hit(39, b + 1, 78); hit(39, b + 2, 78)


def floor(a, z, v, chord=(60, 64, 67), full=0):
    b = a
    while b < z - .01:
        k = (b - a) % 3; n(BASS, 36 if k == 0 else 43 if k == 1 else 31, b, .7, v + 12); n(PIZZ, 48 if k == 0 else 55, b, .4, v)
        if k: [n(PIZZ, p, b, .3, v - 6) for p in chord]; [n(HARP, p + 12, b, .4, v - 14) for p in chord]
        if full: [n(HORN, p, b + x, .2, v - 8) for p in chord for x in ((0,) if k == 0 else (0, .5))]; n(TROMB, 48 if k == 0 else 43, b, .5, v + 4)
        b += 1


# one button for everybody, and nobody dares; then one person
drums(0, 18, 58); floor(0, 18, 88); tune(FLUTE, 0, 72, 0, 112); tune(CLAR, 0, 24, 0, 84, -12); tune(HARP, 0, 72, 0, 88)
# more people, more players
drums(18, 30, 70, 1); floor(18, 30, 96); n(CLAR, 62, 18, 1, 112); n(FLUTE, 74, 18, 1, 112)
for ch, v, up in ((CLAR, 116, 0), (FLUTE, 98, 12)): tune(ch, 0, 48, 18, v, up)
tune(SAX, 16, 48, 22, 104); tune(TRUMP, 28, 48, 25, 92); tune(STR, 28, 48, 25, 90, 12)
# it goes wrong
[n(ch, p, 30, .2, 124) for ch, ps in ((PIZZ, (48, 54, 60)), (BASS, (30,)), (TROMB, (42, 48)), (STR, (66, 72))) for p in ps]; hit(38, 30, 112); hit(36, 30, 112)
for b, p, d in ((31, 43, .3), (32, 42, .35), (33, 41, .3), (33.25, 41, .2), (33.5, 41, .2), (33.75, 41, .2), (34.5, 40, .5), (35, 39, .4)): n(BASSOON, p, b, d, 122); n(TROMB, p, b, d, 96)
# one country waits, the others go on
hit(49, 36, 74); drums(36, 48, 74, 1); floor(36, 48, 100, (62, 65, 69), 1)
for ch, v, up in ((SAX, 112, 0), (CLAR, 104, 0), (STR, 100, 12), (FLUTE, 100, 12)): tune(ch, 96, 144, 36, v, up)
tune(TRUMP, 128, 144, 44, 112)
for i in range(16): hit(38, 47 + i / 16, 50 + 4 * i)
# everybody
hit(49, 48, 112); hit(57, 51, 92); hit(49, 54, 100); drums(48, 57, 92, 1); floor(48, 57, 112, (60, 64, 67), 1)
for ch, v, up in ((TRUMP, 118, 0), (TRUMP, 100, 7), (TRUMP, 96, 4), (STR, 116, 12), (STR, 100, 0), (FLUTE, 118, 24), (CLAR, 112, 12), (SAX, 116, 0), (HORN, 112, 0)): tune(ch, 0, 36, 48, v, up)
# the slide at the very end of the Bolero, and its last chord
FALL = [(0, 89, .5), (.5, 85, 1.0), (1.5, 82, .17), (1.67, 80, .17), (1.83, 79, .17), (2, 77, .17), (2.17, 75, .17), (2.33, 73, .17)]
for b, p, d in FALL:
    for ch, up in ((STR, 0), (TRUMP, -12), (TRUMP, -17), (FLUTE, 0), (HORN, -24), (TROMB, -36)): n(ch, p + up, 57 + b, d, 118)
hit(49, 57, 100); [hit(43 - i % 2 * 2, 57 + i / 6, 74 + 2 * i) for i in range(15)]
for ch, ps in ((STR, (60, 64, 67, 72, 84)), (TRUMP, (60, 64, 67)), (HORN, (48, 55, 60)), (TROMB, (36, 48)), (BASS, (24, 36)), (FLUTE, (84,)), (BASSOON, (36,)), (PIZZ, (36, 48))): [n(ch, p, 59.5, .4, 127) for p in ps]
for p in (49, 52, 36, 38, 41): hit(p, 59.5, 116)
# one flute again, for one person
n(FLUTE, 67, 62, .22, 104); n(FLUTE, 64, 62.5, .22, 104); n(BASSOON, 48, 63.5, .5, 110); n(PIZZ, 36, 63.5, .5, 110); hit(38, 63.5, 60)

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000)); tr.append(mido.Message("program_change", channel=9, program=48))
for ch, pr, vol, pan in ((FLUTE, 73, 120, 58), (CLAR, 71, 112, 72), (SAX, 65, 100, 84), (HORN, 60, 84, 40), (TRUMP, 56, 92, 78), (STR, 48, 88, 50), (PIZZ, 45, 104, 56), (BASS, 32, 116, 64), (BASSOON, 70, 124, 64), (TROMB, 57, 88, 88), (HARP, 46, 96, 44)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol), mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=36)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=int(p), velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]; mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".4", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.4", "-o", "synth.reverb.level=.4", "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
