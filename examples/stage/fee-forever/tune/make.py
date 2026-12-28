"""Funeral March of a Marionette (Charles Gounod, 1872) for a crew on tiptoe: 150 beats a minute, two to a bar of six eighths. Plucked strings and a
bassoon look for mistakes, a muted trumpet finds them, and after the email is sent everybody plays in major. A beat is .4 s, as in js/words.js.
Played by FluidR3 GM through fluidsynth. Needs mido, numpy, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys, tempfile, os
import mido

B = .4
PIZZ, BASS, FAG, CLAR, TRUMP, XYLO, HORNS, TUBA, PICC = 0, 1, 2, 3, 4, 5, 6, 7, 8
PROGRAMS = {PIZZ: 45, BASS: 32, FAG: 70, CLAR: 71, TRUMP: 59, XYLO: 13, HORNS: 61, TUBA: 58, PICC: 72}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, ch, p, min(127, int(v)))); ev.append(((b + d) * B, 0, ch, p, 0))
def hit(p, b, v): n(9, p, b, .2, v)

# D minor. A bar is a list of (eighth, note); the grace note stands at 2.75
D4, A4, B4, C5, D5, E5, F5, G5, A5, Bb5, C6, D6, E6 = 62, 69, 71, 73, 74, 76, 77, 79, 81, 82, 84, 86, 88  # C5 is C sharp
BAR = {0: [(0, D4), (2, D5), (2.75, E5), (3, D5), (4, C5), (5, B4)], 1: [(0, C5), (2, D5), (3, E5), (5, A4)], 4: [(0, D4), (2, F5), (3, A5), (5, G5)], 5: [(0, F5), (2, A5), (3, C6), (5, Bb5)],
       6: [(0, A5), (2, C6), (3, E6), (5, D6)], 7: [(0, 85), (1, Bb5), (2, A5), (3, G5), (4, F5), (5, E5)], 12: [(0, D5), (2, A5), (3, C6), (5, Bb5)], 13: [(0, A5), (1, G5), (2, F5), (3, 75), (4, G5), (5, Bb5)],
       14: [(0, D5), (1, C5), (2, D5), (3, E5), (5, F5)], 15: [(0, E5), (3, D5)], 16: [(0, 81), (2, 69), (2.75, 71), (3, 69), (4, 68), (5, 69)], 17: [(0, 73), (2, 71), (3, 69), (5, 68)], 11: [(0, C5), (2, D5), (3, E5), (5, C5)]}
CHORD = {0: "dd", 1: "aa", 4: "dd", 5: "ff", 6: "aa", 7: "aa", 11: "aa", 12: "dg", 13: "de", 14: "da", 15: "ad", 16: "DD", 17: "AA"}
ROOT = {"d": (38, (62, 65, 69)), "a": (33, (61, 64, 69)), "f": (41, (60, 65, 69)), "g": (43, (62, 67, 70)), "e": (39, (63, 67, 70)), "D": (38, (62, 66, 69)), "A": (33, (61, 64, 69))}
def tune(b, bar, chans, up=0):
    s = BAR[bar] + [(6, 0)]
    for (i, p), (j, _) in zip(s, s[1:]):
        for ch, o, v in chans: n(ch, p + up + o, b + i / 3, min(j - i, 1.6) / 3 * .72, v + (10 if i in (0, 3) else 0))
def oom(b, bar, v=1.0, drums=1, horns=True, up=0):
    for h, c in enumerate(CHORD[bar]):
        root, ch = ROOT[c]; t = b + h; n(BASS, root + up, t, .4, 124 * v); n(TUBA, root + up, t, .3, 92 * v)
        if horns: [n(PIZZ, p + up, t + 2 / 3, .22, 88 * v) for p in ch]
        if drums: hit(36, t, 112 * v); hit(42, t + 2 / 3, 78 * v); hit(42, t + 1 / 3, 46 * v)
        if drums > 1: hit(38, t + 2 / 3, 98 * v); hit(42, t, 64 * v)
def play(b, bars, chans, v=1.0, drums=1, up=0):
    for k, bar in enumerate(bars): tune(b + 2 * k, bar, chans, up); oom(b + 2 * k, bar, v, drums, up=up)
TIP = ((FAG, -12, 116), (PIZZ, 0, 92)); LOOK = ((FAG, -12, 112), (CLAR, 0, 100), (PIZZ, 0, 88)); ALL = LOOK + ((XYLO, 12, 74), (TRUMP, 0, 84)); FULL = ((CLAR, 0, 112), (TRUMP, 0, 112), (XYLO, 12, 88), (PICC, 12, 84), (FAG, -12, 108))
oh = lambda b, ps=(68, 74, 77): [n(TRUMP, p, b, .5, 122) for p in ps] + [hit(49, b, 60)]
# march in; "Who is First name?"; up comes Anna
play(0, (0, 1), TIP, .95); play(4, (0, 1), LOOK, 1); oh(1.6)
# costumers: the same two bars, then the two letters climb past each other
play(8, (4,), ALL, 1.05, 2); play(10, (5,), ALL, 1.05, 2); oh(10, (70, 76, 79)); play(12, (6, 7), ALL, 1.1, 2)
play(16, (0,), LOOK, 1, 2)
# FEE?! everything stops; then the R comes at a gallop
for k, b in enumerate((18.4, 18.9, 19.4)): oh(b, (68 + k, 74 + k, 80 + k)); hit(36, b, 118); n(TUBA, 32 + k, b, .3, 120)
for i in range(12): hit(38, 20 + i / 6, 36 + 6 * i)
play(22, (12, 13), FULL, 1.1, 2)
[(n(ch, p, 25.95, .5, 124)) for ch, p in ((TUBA, 38), (TRUMP, 69), (TRUMP, 74), (TRUMP, 78), (CLAR, 86), (PICC, 98))]; hit(49, 25.95, 116); hit(36, 25.95, 124)
play(26, (16,), FULL, 1.05, 2)
# attached what? on tiptoe again; the clip is heavy
play(28, (0, 1), TIP, .9); [n(BASS, 38 + i, 32 + i / 3, .25, 104) for i in range(6)]; [n(FAG, 50 + i, 32 + i / 3, .25, 104) for i in range(6)]; [hit(42, 32 + i / 3, 60 + 6 * i) for i in range(6)]; hit(49, 34, 90); hit(36, 34, 120)
play(34, (15,), ALL, 1, 2)
# June has 30
play(36, (0, 11), LOOK, 1, 2); n(TUBA, 38, 40.2, .4, 120); hit(36, 40.2, 118); play(40, (6, 7), FULL, 1.1, 2)
# to the button: higher and higher, a drum roll, a jump
play(44, (14,), FULL, 1.1, 2); [hit(38, 45.2 + i / 8, 50 + 6 * i) for i in range(11)]; hit(36, 46.62, 127); hit(49, 46.62, 118); [n(ch, p, 46.62, .4, 122) for ch, p in ((TUBA, 33), (TRUMP, 73), (TRUMP, 76), (CLAR, 81))]
for i in range(18): n(PICC, 81 + i, 47.6 + i / 8, .14, 70 + 2 * i); n(CLAR, 69 + i, 47.6 + i / 8, .14, 76 + 2 * i); hit(38, 47.6 + i / 8, 44 + 4 * i)
# in major, everybody
play(50, (16, 17), FULL, 1.12, 2); play(54, (16, 17), FULL + ((HORNS, -12, 88),), 1.15, 2); hit(49, 50, 122); hit(49, 54, 104)
for b, p in ((58, 69), (58 + 2 / 3, 73), (59, 74), (60, 74)): [n(ch, p + o, b, .3, 124) for ch, o in ((TRUMP, 0), (CLAR, 0), (PICC, 12), (FAG, -12), (XYLO, 12))]; n(TUBA, 33 if b < 59 else 38, b, .3, 120); hit(36, b, 116); hit(38, b, 96)
# from my fridge
tune(61 + 1 / 3, 0, ((FAG, -12, 112),)); [n(BASS, p, b, .4, 100) for b, p in ((62, 38), (63, 38), (64, 33), (65, 33))]; tune(63 + 1 / 3, 1, ((FAG, -12, 108),))
n(BASS, 38, 66, .4, 96); [n(PIZZ, p, 67.6, .4, 110) for p in (57, 62, 65)]; [(n(FAG, p, b, .35, 116), n(BASS, p - 12, b, .35, 104)) for b, p in ((69, 57), (69 + 2 / 3, 57), (70, 50))]; [n(PIZZ, p, 70, .5, 112) for p in (62, 66, 69)]; hit(49, 70, 40)

mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000)); PAN = {PIZZ: 40, BASS: 64, FAG: 78, CLAR: 90, TRUMP: 54, XYLO: 34, HORNS: 96, TUBA: 64, PICC: 74}
for ch, p in PROGRAMS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=10, value=PAN[ch]))
now = 0
for t, kind, ch, p, v in sorted(ev, key=lambda e: (e[0], e[1])):
    tick = round(t * 960); d = tick - now; now = tick
    tr.append(mido.Message("pitchwheel", channel=ch, pitch=p, time=d) if kind == 2 else mido.Message("note_on", channel=ch, note=p, velocity=v if kind else 0, time=d))
with tempfile.TemporaryDirectory() as where:
    m = os.path.join(where, "t.mid"); mid.save(m); subprocess.run(["fluidsynth", "-ni", "-g", ".6", "-r", "48000", "-F", sys.argv[1], "/usr/share/sounds/sf2/FluidR3_GM.sf2", m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
