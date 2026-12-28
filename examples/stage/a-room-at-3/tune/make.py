"""The Sailor's Hornpipe (traditional) for a fast brass band: 160 beats a minute, four to a bar. Each time the pointer climbs, the band climbs a
step too. It stops for the bird, stops dead at the top, falls with the pointer, and comes back light, then whole. A beat is .375 s, as in
js/words.js. Played by FluidR3 GM through fluidsynth. Needs mido, numpy, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys, tempfile, os
import mido

B = .375
TRUMP, CLAR, BONE, TUBA, HORNS, PICC, XYLO, PIZZ, CELES, FLUTE = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
PROGRAMS = {TRUMP: 56, CLAR: 71, BONE: 57, TUBA: 58, HORNS: 61, PICC: 72, XYLO: 13, PIZZ: 45, CELES: 8, FLUTE: 73}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, ch, p, min(127, int(v)))); ev.append(((b + d) * B, 0, ch, p, 0))
def hit(p, b, v): n(9, p, b, .2, v)
def bend(ch, b, x): ev.append((b * B, 2, ch, int(x * 8191), 0))
# D major, from the D above middle C. A number is a note, _ lengthens the one before; eighths
N = {"D": 62, "E": 64, "F": 66, "G": 67, "A": 69, "B": 71, "c": 73, "d": 74, "e": 76, "f": 78, "g": 79, "g#": 80, "a": 81, "b": 83}
BAR = {1: "d _ D _ D _ A G", 2: "F A d c d e f d", 3: "e _ E _ E _ e d", 4: "c e a g# a _ f _", 5: "g f g a b a g f", 6: "g f e c d c B A", 7: "B d c e d f e g", 8: "f _ d _ d _ _ _", 11: "F A d A F A d A", 12: "B _ G _ G _ G F"}
CHORD = {1: "DD", 2: "DD", 3: "AA", 4: "AD", 5: "GD", 6: "AD", 7: "GA", 8: "DD", 11: "DD", 12: "GG"}
ROOT = {"D": (38, (62, 66, 69)), "A": (33, (61, 64, 69)), "G": (43, (62, 67, 71))}
def tune(b, bar, up, chans, short=.8):
    s = BAR[bar].split(); i = 0
    while i < len(s):
        j = i + 1
        while j < len(s) and s[j] == "_": j += 1
        if s[i] != "_":
            for ch, o, v in chans: n(ch, N[s[i]] + up + o, b + i / 2, min(j - i, 2) / 2 * short, v + (8 if i % 4 == 0 else 0))
        i = j
def oom(b, bar, up, v=1.0, drums=True, horns=True):
    for half, c in enumerate(CHORD[bar]):
        root, ch = ROOT[c]; t = b + 2 * half; n(TUBA, root + up, t, .45, 122 * v); n(TUBA, root + up + (7 if root < 40 else -5), t + 1, .45, 112 * v)
        for k in range(2):
            if horns: [n(HORNS, p + up, t + k + .5, .28, 92 * v) for p in ch]
            if drums: hit(36, t + k, 118 * v); hit(38, t + k + .5, 96 * v); hit(42, t + k, 70 * v); hit(42, t + k + .25, 44 * v); hit(42, t + k + .5, 74 * v); hit(42, t + k + .75, 44 * v)
LEAD = ((TRUMP, 0, 112), (CLAR, 0, 96), (PICC, 12, 84)); SMALL = ((CLAR, 0, 116), (XYLO, 12, 84)); FULL = LEAD + ((BONE, -12, 100), (XYLO, 12, 80))
# it's only a room: three notes and a click
for b, p in ((.5, 50), (1, 57), (1.5, 50)): n(TUBA, p - 12, b, .4, 108); hit(42, b, 50)
n(PIZZ, 62, 2.4, .5, 118); n(PIZZ, 74, 2.4, .5, 118); [hit(38, 3 + i / 4, 56 + 14 * i) for i in range(4)]
# up
for k in (1, 2): tune(4 * k, k, 0, SMALL + ((TRUMP, 0, 60 + 30 * (k > 1)),)); oom(4 * k, k, 0, .85 + .1 * k)
for ch, o in ((TUBA, -24), (TRUMP, 0), (CLAR, 0), (BONE, -12)): n(ch, 74 + o, 12, .5, 118)
hit(49, 12, 80); hit(36, 12, 118); [n(PIZZ, p, 14.5 + i / 4, .2, 100) for i, p in enumerate((62, 66))]; [hit(38, 15 + i / 4, 70 + 14 * i) for i in range(4)]; n(TUBA, 40, 15.4, .4, 120)
for k in (3, 4): tune(4 + 4 * k, k, 2, LEAD); oom(4 + 4 * k, k, 2)
hit(49, 16, 90)
# through the sky: the same run, higher and higher
for k, up in enumerate((4, 6, 7, 9, 11, 12)):
    s = BAR[5].split()[:6] if k < 5 else BAR[5].split()[:4]
    for i, m in enumerate(s): [n(ch, N[m] + up + o, 24 + 1.5 * k + i / 4, .22, v) for ch, o, v in LEAD]
for i in range(9): n(TUBA, 43 - 12 + 2 + i, 24 + i, .4, 124); hit(36, 24 + i, 118); [n(HORNS, p + 2 + i, 24.5 + i, .28, 100) for p in (62, 67, 71)]; hit(38, 24.5 + i, 104)
for i in range(28): hit(38, 26 + i / 4, 40 + 2.8 * i)
hit(49, 25.7, 116); [n(ch, p, 33, .5, 124) for ch, p in ((TUBA, 38), (BONE, 62), (TRUMP, 74), (TRUMP, 78), (PICC, 98))]; hit(36, 33, 122); hit(49, 33, 100)
# up there it's quiet
for b, p in ((34, 86), (34.5, 81), (35.5, 78)): n(CELES, p, b, 1.4, 88)
n(BONE, 54, 37.6, .55, 108); n(BONE, 50, 38.2, 1.5, 112); n(TUBA, 38, 38.2, 1.5, 104); n(CELES, 86, 40, 1.2, 70)
n(BONE, 74, 41, 2.9, 118); n(TRUMP, 74, 41, 2.9, 88)
for ch in (BONE, TRUMP): [bend(ch, 41.1 + i * .1, -(i / 27) ** 1.5) for i in range(28)]; bend(ch, 44.05, 0)
n(TUBA, 26, 44, .6, 127); hit(36, 44, 124); hit(41, 44, 110)
# one sentence
for i in range(6): hit(42, 46.5 + i * .5, 44 + 4 * i); n(PIZZ, (50, 57, 54, 57, 50, 45)[i], 46.5 + i * .5, .3, 92)
tune(48, 7, 0, ((FLUTE, 12, 104), (PIZZ, 0, 92))); oom(48, 7, 0, .6, False, False)
[n(ch, p, 49.3, .4, 118) for ch, p in ((TRUMP, 74), (TRUMP, 78), (CLAR, 81), (TUBA, 38))]; hit(49, 49.3, 80)
# timber
n(BONE, 62, 52, 3.2, 112); n(TUBA, 38, 52, 3.2, 104); [bend(ch, 52.2 + i * .1, -(i / 31) ** 2) for i in range(32) for ch in (BONE, TUBA)]; [bend(ch, 55.35, 0) for ch in (BONE, TUBA)]
for i in range(26): hit(38, 52.2 + i / 8, 30 + 3 * i)
for p, v in ((36, 127), (49, 122), (57, 116), (41, 118)): hit(p, 55.4, v)
n(TUBA, 26, 55.4, .5, 127)
# the whole band
for b, k in ((56, 11), (60, 12), (64, 7)): tune(b, k, 0, FULL); oom(b, k, 0, 1.05); hit(49, b, 96)
for b, p in ((68, 78), (69, 74), (70, 74)): [n(ch, p + o, b, .45, 122) for ch, o in ((TRUMP, 0), (CLAR, 0), (PICC, 12), (BONE, -12), (XYLO, 12))]; n(TUBA, 38 if b != 69 else 45, b, .45, 124); hit(36, b, 120); hit(38, b, 100)
hit(49, 70, 112); [n(PIZZ, p, b, .5, 116) for b, p in ((72.4, 57), (72.8, 50), (72.8, 62))]; n(TUBA, 38, 72.8, .6, 112)

mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000)); PAN = {TRUMP: 50, CLAR: 84, BONE: 40, TUBA: 64, HORNS: 96, PICC: 76, XYLO: 30, PIZZ: 60, CELES: 70, FLUTE: 70}
for ch, p in PROGRAMS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=10, value=PAN[ch])); tr.append(mido.Message("control_change", channel=ch, control=101, value=0)); tr.append(mido.Message("control_change", channel=ch, control=100, value=0)); tr.append(mido.Message("control_change", channel=ch, control=6, value=24))
now = 0
for t, kind, ch, p, v in sorted(ev, key=lambda e: (e[0], e[1])):
    tick = round(t * 960); d = tick - now; now = tick
    tr.append(mido.Message("pitchwheel", channel=ch, pitch=p, time=d) if kind == 2 else mido.Message("note_on", channel=ch, note=p, velocity=v if kind else 0, time=d))
with tempfile.TemporaryDirectory() as where:
    m = os.path.join(where, "t.mid"); mid.save(m); subprocess.run(["fluidsynth", "-ni", "-g", ".6", "-r", "48000", "-F", sys.argv[1], "/usr/share/sounds/sf2/FluidR3_GM.sf2", m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
