"""The Toreador Song from Carmen (Georges Bizet, 1875) for a calendar: 160 beats a minute. Plucked strings while somebody types, a bassoon for Tom, a clarinet
for Tom's chair, and a brass band that is worth the money only once the company charges for something. A beat is .375 s, as in js/words.js.
Played by FluidR3 GM through fluidsynth. Needs mido, numpy, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys, tempfile, os
import mido

B = .375
PIZZ, BASS, FAG, CLAR, TRUMP, TROMB, HORNS, TUBA, PICC, STR = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
PROGRAMS = {PIZZ: 45, BASS: 33, FAG: 70, CLAR: 71, TRUMP: 56, TROMB: 57, HORNS: 61, TUBA: 58, PICC: 72, STR: 48}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, ch, p, min(127, int(v)))); ev.append(((b + d) * B, 0, ch, p, 0))
def hit(p, b, v): n(9, p, b, .2, v)
# F major. Four bars of four: (beat, note, length)
C5, D5, A4, G4, Bb4, F4, D4, C4 = 72, 74, 69, 67, 70, 65, 62, 60
TUNE = [(0, C5, 1), (1, D5, .75), (1.75, C5, .25), (2, A4, 1), (3, A4, 1), (4, A4, .75), (4.75, G4, .25), (5, A4, .75), (5.75, Bb4, .25), (6, A4, 1.6),
        (8, Bb4, 1), (9, G4, .75), (9.75, C5, .25), (10, A4, 1.6), (12, F4, 1), (13, D4, .75), (13.75, G4, .25), (14, C4, 1.6)]
CH = {"F": (41, (60, 65, 69)), "C": (36, (60, 64, 67)), "c": (43, (58, 64, 67)), "d": (38, (62, 65, 69)), "G": (43, (59, 65, 67)), "B": (46, (62, 65, 70)), "D": (38, (60, 66, 69))}
HARM = ["F", "F", "F", "F", "F", "F", "F", "F", "c", "C", "F", "F", "d", "G", "C", "C"]
def tune(at, first, last, chans, up=0, short=.8):
    for b, p, d in TUNE:
        if first <= b < last:
            for ch, o, v in chans: n(ch, p + up + o, at + b - first, d * short, v + (8 if b % 2 == 0 else 0))
def oom(at, first, last, v=1.0, drums=1, up=0, tuba=False, plucks=True):
    for k in range(int(last - first)):
        root, ch = CH[HARM[int(first + k) % 16]]; t = at + k; r = root - (5 if k % 2 and root > 38 else 0)
        n(BASS, r + up, t, .42, 118 * v); n(BASS, r + 12 + up, t + .5, .3, 92 * v)
        if tuba: n(TUBA, r + up, t, .45, 112 * v)
        if plucks: [n(PIZZ, p + up, t + .5, .3, 92 * v) for p in ch]
        if drums: hit(36, t, 112 * v); hit(42, t + .5, 82 * v); hit(42, t + .25, 40 * v); hit(42, t + .75, 44 * v)
        if drums > 1 and k % 2: hit(38, t, 100 * v); hit(39, t, 70 * v)
        if drums > 2: hit(46, t + .5, 80 * v); [n(HORNS, p + up, t + .5, .28, 92 * v) for p in ch]
def stab(b, notes, d=.4, v=124, low=41):
    for p in notes: n(TRUMP, p, b, d, v); n(TROMB, p - 12, b, d, v)
    n(TUBA, low, b, d, v); hit(49, b, 112); hit(36, b, 124)
SOFT = ((PIZZ, 0, 112), (PIZZ, 12, 84)); BRASS = ((TRUMP, 0, 118), (TROMB, -12, 108), (CLAR, 12, 84)); FULL = ((TRUMP, 0, 122), (TRUMP, 12, 92), (TROMB, -12, 114), (PICC, 12, 92), (STR, 12, 84), (STR, 0, 88))
# how long does it last? The pages run to 14 March
tune(0, 0, 7, SOFT); oom(0, 0, 7, .95); [hit(38, 3 + i / 4, 34 + 5 * i) for i in range(16)]; [n(PIZZ, 60 + i, 3 + i / 4, .2, 80 + 2 * i) for i in range(16)]
stab(7, (69, 72, 77), low=41); oom(8, 6, 8, .9)
# Tom, a bassoon; back go the pages
tune(10, 0, 4, ((FAG, -12, 122), (PIZZ, 0, 84)), short=.6); oom(10, 0, 8, .95, 2); [n(CLAR, 84 - i, 13 + i / 5, .16, 92) for i in range(11)]; tune(15.5, 13, 16, ((FAG, -12, 118),), short=.6)
# a chair for Tom, a tone higher
tune(18, 0, 4, ((CLAR, 0, 116), (PIZZ, 12, 88)), 2, .6); oom(18, 0, 6, .95, 2, 2); [n(PICC, 74 + i * 2, 20.4 + i / 8, .12, 90) for i in range(5)]; [n(ch, p, 21.4, .8, 108) for ch in (STR, HORNS) for p in (67, 71, 74, 79)]; tune(22, 4, 6, ((CLAR, 0, 112), (FAG, -12, 104)), 2, .6)
# the band arrives
oom(24, 0, 3, .9, 1); [hit(38, 24 + i / 4, 40 + 5 * i) for i in range(15)]; tune(24, 8, 11, ((PIZZ, 0, 108),))
tune(27.75, 1.75, 8, BRASS); oom(28, 2, 8, 1.05, 3, tuba=True); hit(49, 28, 118); stab(31, (69, 72, 77)); 
# one song only: three bars, and it is over
tune(34, 8, 10, SOFT); oom(34, 8, 10, .85); tune(36, 10, 12, BRASS); tune(38, 12, 14, BRASS); oom(36, 10, 13, 1, 3, tuba=True); stab(39, (67, 72, 76), .25, low=36)
# the table: ping, pong, and nobody
for i in range(8): hit(76 if i % 2 else 77, 41 + i / 2, 112)
tune(41, 8, 11, ((FAG, -12, 114),), short=.5); oom(41, 8, 13, .85, 1, plucks=False); [n(TROMB, p, b, d, 120) for b, p, d in ((46, 58, .5), (46.6, 57, .5), (47.2, 56, .5), (47.8, 55, 1))]
# nothing while the last question is typed. Then it pays
[hit(38, 53.6 + i / 8, 30 + 9 * i) for i in range(9)]
tune(55, 0, 8, FULL); oom(55, 0, 8, 1.1, 3, tuba=True); hit(49, 55, 120); hit(49, 59, 110); [hit(38, 61 + i / 8, 44 + 3.4 * i) for i in range(24)]; [n(c, 60 + i, 61 + i / 8, .13, 84 + 1.6 * i) for i in range(24) for c in (PICC, STR)]
stab(64, (69, 72, 77, 81), .5)
# the name
tune(67, 0, 7, FULL); oom(67, 0, 7, 1.1, 3, tuba=True); hit(49, 67, 122); [hit(49, 71, 90)]
# five chairs, and the end
for i, ch in enumerate(((58, 62, 65), (59, 62, 67), (60, 65, 69), (62, 65, 70), (64, 67, 70))): t = 74.35 + i * .5; [n(c, p, t, .25, 116) for p in ch for c in (TRUMP, HORNS)]; n(TUBA, ch[0] - 24, t, .3, 118); hit(36, t, 120); hit(38, t, 92)
stab(77, (69, 72, 77, 81), .6); hit(38, 77, 110)

mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000)); PAN = {PIZZ: 44, BASS: 64, FAG: 76, CLAR: 86, TRUMP: 56, TROMB: 78, HORNS: 94, TUBA: 64, PICC: 40, STR: 34}
for ch, p in PROGRAMS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=10, value=PAN[ch]))
now = 0
for t, kind, ch, p, v in sorted(ev, key=lambda e: (e[0], e[1])):
    tick = round(t * 960); d = tick - now; now = tick; tr.append(mido.Message("note_on", channel=ch, note=p, velocity=v if kind else 0, time=d))
with tempfile.TemporaryDirectory() as where:
    m = os.path.join(where, "t.mid"); mid.save(m); subprocess.run(["fluidsynth", "-ni", "-g", ".6", "-r", "48000", "-F", sys.argv[1], "/usr/share/sounds/sf2/FluidR3_GM.sf2", m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
