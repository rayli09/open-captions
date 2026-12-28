"""The Habanera from Bizet's Carmen (1875) for a summit: a bassoon speaks for one side, a muted trumpet for the other, and when they agree
everybody plays it in major. Written out for this film, played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = 14 / 30                             # a beat, as in js/words.js; a bar has two
T3 = 1 / 3
# the tune after its first rest, fifteen beats: (note, beats)
TUNE = [(74, .5), (73, .5), (72, T3), (72, T3), (72, T3), (71, .5), (70, .5), (69, .5), (69, .25), (69, .25), (68, .5), (67, .5),
        (65, .5 / 3), (67, .5 / 3), (65, .5 / 3), (64, .25), (65, .25), (67, .5), (65, .5), (64, 1),
        (74, .5), (73, .5), (72, T3), (72, T3), (72, T3), (71, .5), (70, .5), (69, .25), (69, .5), (69, .25), (67, .5), (65, .5),
        (64, .5 / 3), (65, .5 / 3), (64, .5 / 3), (62, .25), (64, .25), (65, .5), (64, .5), (62, 1)]
BASSOON, TRUMPET, PIZZ, BASS, STRINGS, TUBA, FLUTE, TIMP, HARP = 0, 1, 2, 3, 4, 5, 6, 7, 8
MINOR, SEVEN, MAJOR = (62, 65, 69), (61, 64, 67, 69), (62, 66, 69)
ev = []
def n(ch, p, b, d, v): ev.append((b * B, ch, p, v, 1)); ev.append(((b + d) * B, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * B, 9, p, v, 1))


def tune(b, first, last, play, major=False):
    """The tune from its beat `first` to `last`, starting at beat b. play(ch list by beat)"""
    at = 0.
    for p, l in TUNE:
        if first - 1e-6 <= at < last - 1e-6:
            for ch, up, v in play(b + at - first): n(ch, (p + 1 if major and p in (65,) else p) + up, b + at - first, l * .86, v)
        at += l


def ground(b, bars, chord, loud=1., full=False):
    """The bass that never stops: long, short, even, even."""
    for i in range(bars):
        c = chord(b + 2 * i); root = 38 if c is not SEVEN else 33
        for d, p, v in ((0, root, 118), (.75, root + 7, 88), (1, root + 12, 104), (1.5, root + 7, 92)):
            q = b + 2 * i + d; n(BASS, p, q, .4, v * loud)
            if d: [n(PIZZ, x, q, .3, 72 * loud) for x in c]
            if full: n(TUBA, p, q, .35, 96 * loud); [n(STRINGS, x, q, .28, 84 * loud) for x in c]
            hit(76 if d in (0, 1) else 77, q, 88 * loud)
        for k in range(8): hit(54 if full else 70, b + 2 * i + k / 4, (70 if k % 4 == 0 else 40) * loud)
        if full: hit(36, b + 2 * i, 112); hit(38, b + 2 * i + 1, 88); hit(38, b + 2 * i + 1.5, 60)


def chord(b, notes, chs, d=.4, v=118, drum=True):
    for ch in chs: [n(ch, p, b, d, v) for p in notes]
    if drum: hit(36, b, 124); hit(49, b, 84); n(TIMP, 38, b, .8, 118)


side = lambda b: BASSOON if b < 16.5 or 18 <= b < 19.5 or 20.75 <= b < 22 else TRUMPET
# they meet, and the phone asks
chord(0, (50, 57, 62, 65), (PIZZ, STRINGS), .3, 104)
ground(0, 6, lambda b: MINOR if b < 6 else SEVEN if b < 10 else MINOR)
tune(1, 0, 11, lambda b: [(BASSOON, -12, 116)] if b < 3.6 or 6 <= b < 9 else [(TRUMPET, 0, 96)] if b < 6 or 10 <= b < 12 else [(BASSOON, -12, 116)])
# the hall
for i, c in enumerate(((50, 57, 62, 65, 69), (50, 57, 62, 65, 69), (49, 57, 61, 64, 69))): chord(12 + i, c, (STRINGS, TUBA) if i != 1 else (STRINGS,), .5, 112)
for k in range(4): hit(38, 14.5 + k / 8, 60 + 14 * k)
# an offer, a no
ground(15, 4, lambda b: MINOR if b < 21 else SEVEN)
tune(15, 0, 8, lambda b: [(side(b), -12 if side(b) == BASSOON else 0, 120 if side(b) == BASSOON else 104)])
for b in (17.02, 20.02, 22.52): n(TIMP, 38, b, .4, 124); hit(36, b, 118)
# no, no, no, no
for i in range(4):
    b = 23 + i / 2; low = i % 2 == 0; [n(BASSOON if low else TRUMPET, p, b, .3, 124) for p in ((38 + i, 50 + i) if low else (69 + i, 75 + i))]; hit(38, b, 100); n(TIMP, 38 + i, b, .4, 110); [n(STRINGS, p + i, b, .25, 100) for p in (50, 56, 62)]
for k in range(16):                                             # everybody at once, upwards
    b = 25 + k / 8; n(STRINGS, 57 + k, b, .12, 80 + 2 * k); n(STRINGS, 63 + k, b, .12, 80 + 2 * k); n(BASSOON if k % 2 == 0 else TRUMPET, (45 if k % 2 == 0 else 69) + k // 2, b, .14, 112); hit(38, b, 46 + 5 * k)
    if k % 4 == 0: hit(36, b, 118); n(TIMP, 40 + k // 4, b, .3, 118)
chord(27, (38, 50, 56, 62, 68), (STRINGS, TUBA, PIZZ), .12, 127)
# silence. A page falls out of the heap. One pair of eyes, the other
n(BASSOON, 45, 27.8, .5, 52); n(TRUMPET, 64, 28.4, .3, 44)
n(HARP, 81, 29.56, .6, 104); n(HARP, 86, 29.6, .6, 104)
for b, p in ((30.12, 57), (30.62, 69)): n(PIZZ, p, b, .3, 118); n(PIZZ, p + 5, b + .14, .3, 118)
# a deal: major, and everybody
chord(31, (38, 50, 57, 62, 66, 69, 74), (STRINGS,), .4, 118)
ground(31, 4, lambda b: MAJOR if b < 36 else SEVEN, 1., True)
tune(31, 0, 7.5, lambda b: [(TRUMPET, 0, 122), (STRINGS, 0, 112), (FLUTE, 12, 104), (BASSOON, -12, 112)], True)
chord(38.5, (45, 57, 61, 64, 69), (STRINGS, TUBA), .35, 116); chord(39.5, (50, 57, 62, 66, 74), (STRINGS, TUBA), .35, 122)
for k in range(4): n(HARP, (62, 66, 69, 74)[k], 40.2 + k / 5, .5, 92)
# lunch: the two instruments, friends now
ground(41, 2, lambda b: SEVEN if b < 43 else MAJOR, .8); tune(41, 10, 13.5, lambda b: [(BASSOON, -12, 108), (TRUMPET, 0, 84)], True)
n(BASSOON, 57, 44.35, .22, 112); n(BASSOON, 58, 44.6, .22, 112); n(BASSOON, 59, 44.85, .22, 112); n(BASSOON, 62, 45.15, .5, 118)     # shall we?
n(TRUMPET, 65, 46.02, .22, 118); n(TRUMPET, 62, 46.3, .7, 118); hit(38, 46.02, 80)                                                     # no
for b, c in ((47.5, (45, 57, 61, 64, 67)), (48, (38, 50, 57, 62, 66, 74))): chord(b, c, (STRINGS, TUBA, PIZZ), .3, 120)

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000))
for ch, pr, vol, pan in ((BASSOON, 70, 127, 34), (TRUMPET, 59, 118, 96), (PIZZ, 45, 96, 54), (BASS, 45, 112, 64), (STRINGS, 48, 92, 70), (TUBA, 58, 92, 56), (FLUTE, 73, 84, 80), (TIMP, 47, 104, 64), (HARP, 46, 112, 64)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol), mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=42)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=p, velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]; mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".45", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.45", "-o", "synth.reverb.level=.5", "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
