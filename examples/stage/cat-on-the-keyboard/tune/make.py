"""Chopsticks (The Celebrated Chop Waltz, Euphemia Allen, 1877), three beats to a bar. A tidy little band plays it while the app does what it is told.
Then the cat sits down on the piano, and plays the first two notes of it, over and over. The team loves it, so the whole band plays it.
A beat is .27 s, as in js/words.js. Played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .27
PACE = [[0, 0], [6, 5], [18, 14], [30, 23], [36, 28], [37.5, 29.5], [44, 34.5], [54, 42], [72, 60], [81, 67.5], [93, 76.5], [108, 88.5]]  # beat of the story, beat of the tune, as in js/words.js
def heard(b):
    k = next((i for i, p in enumerate(PACE) if b < p[0]), len(PACE) - 1); (a, x), (z, y) = PACE[max(1, k) - 1], PACE[max(1, k)]; return x + (b - a) * (y - x) / (z - a)
STORY = True    # beats are the story's; the band itself counts in the tune's
PNO, CLA, PIZZ, TUBA, BANJO, GLOCK, TRUMP, FLUTE, BASSOON = 0, 1, 2, 3, 4, 5, 6, 7, 8
SOUNDS = {PNO: 3, CLA: 71, PIZZ: 45, TUBA: 58, BANJO: 105, GLOCK: 9, TRUMP: 56, FLUTE: 72, BASSOON: 70}
ev = []
def n(ch, p, b, d, v):
    b = heard(b) if STORY else b; ev.append((b * B, 1, mido.Message("note_on", channel=ch, note=p, velocity=max(1, min(127, int(v)))))); ev.append(((b + d) * B - .003, 0, mido.Message("note_off", channel=ch, note=p)))
def hit(p, b, v):
    b = heard(b) if STORY else b; ev.append((b * B, 1, mido.Message("note_on", channel=9, note=p, velocity=max(1, min(127, int(v))))))
def bend(ch, b, k): ev.append((b * B, 0, mido.Message("pitchwheel", channel=ch, pitch=int(max(-8191, min(8191, k * 4096))))))
FG, EG, DB, EA, CC = (65, 67), (64, 67), (62, 71), (64, 69), (60, 72)
G7, C = (43, 50, 55, 59, 65), (36, 43, 55, 60, 64)     # the two basses, then the chord
TUNE = [([FG] * 3, G7), ([FG] * 3, G7), ([EG] * 3, C), ([EG] * 3, C), ([DB] * 3, G7), ([DB, EA, DB], G7), ([CC] * 3, C), ([CC, DB, EA], C)]
SHORT = [([FG] * 3, G7), ([EG] * 3, C), ([DB, EA, DB], G7), ([CC] * 3, C)]

def tidy(start, bars):      # clarinet and pizzicato
    global STORY; STORY = False
    for i, (three, ch) in enumerate(bars):
        b = start + 3 * i; n(TUBA, ch[i % 2], b, .8, 92); hit(37, b + 1, 52); hit(37, b + 2, 52); hit(36, b, 78)
        for k, (lo, hi) in enumerate(three): n(CLA, lo + 12, b + k, .5, 88); n(CLA, hi + 12, b + k, .5, 96); n(GLOCK, hi + 24, b + k, .4, 66 if k else 84)
        for k in (1, 2): [n(PIZZ, x, b + k, .4, 92) for x in ch[2:]]
def loud(start, bars, top=True):
    global STORY; STORY = False
    for i, (three, ch) in enumerate(bars):
        b = start + 3 * i; n(TUBA, ch[i % 2], b, 1, 124); n(BASSOON, ch[i % 2] + 12, b, 1, 104)
        for k, (lo, hi) in enumerate(three):
            for c, up, v in ((PNO, 0, 118), (PNO, 12, 112), (TRUMP, 0, 104), (CLA, 12, 108), (FLUTE, 24, 84), (GLOCK, 24, 88)): n(c, lo + up, b + k, .55, v - 10); n(c, hi + up, b + k, .55, v)
            if top: n(PNO, hi + 12, b + k + .5, .3, 88); n(PNO, lo + 12, b + k + .5, .3, 82)
        for k in (1, 2): [n(BANJO, x + 12, b + k, .4, 116) for x in ch[2:]]; [n(BANJO, x + 12, b + k + .5, .25, 88) for x in ch[3:]]
        hit(36, b, 124); hit(38, b + 1, 108); hit(38, b + 2, 112); [hit(42, b + k * .5, 84 if k % 2 == 0 else 60) for k in range(6)]
        if i % 2 == 0: hit(49, b, 108)
        if i % 4 == 3: [hit(38, b + 2 + k * .25, 78 + 10 * k) for k in range(4)]

for b, p in ((.6, 67), (3, 65), (3.5, 67)): n(PIZZ, p, b, .4, 104); n(PIZZ, p + 12, b, .4, 84)
for i in range(6): n(CLA, 60 + 2 * i, 5 + i / 6, .16, 72 + 4 * i)
tidy(5, SHORT + SHORT); STORY = True
# something jumps
for i in range(14): n(FLUTE, 74 + i, 36.2 + i * .09, .1, 60 + 4 * i)
for p in (36, 37, 43, 48, 50, 53, 54, 59, 60, 61, 65, 66, 71, 72): n(PNO, p, 37.5, .7, 122)
hit(49, 37.5, 118); hit(36, 37.5, 124); hit(35, 37.5, 124); n(TUBA, 31, 37.5, .5, 120)
for i, b in enumerate((38, 38.5, 39, 39.5, 40, 40.5, 41, 41.33, 41.66, 42, 42.33, 42.66, 43)):
    three = FG if i % 5 else (65, 66, 67); [n(PNO, p, b, .4, 104 + i) for p in three]
[n(PNO, p, 44, 2, 118) for p in (24, 36, 41, 43)]; hit(76, 45, 70)
# what did it write?
n(PIZZ, 67, 46, .5, 96); n(PIZZ, 65, 48, .4, 100); n(PIZZ, 66, 48.5, .6, 104); [n(BASSOON, p, b, .4, 98) for p, b in ((50, 49.5), (49, 50))]
for i in range(6): n(PNO, 65, 51 + i * .16, .12, 92); n(PNO, 67, 51 + i * .16, .12, 92)
for i in range(18): hit(38, 52.2 + i * .1, 34 + 4.6 * i)
# everybody loves it
loud(42, TUNE[:6]); STORY = True
# who was it?
[n(PNO, p, 72, 1.4, 104) for p in (60, 72)]; n(TUBA, 36, 72, 1, 104)
for b, p in ((74.4, 79), (74.7, 83), (75, 86)): n(GLOCK, p, b, 1.4, 100)
for b in (75.5, 76.2, 76.9): n(BASSOON, 43 if b != 76.2 else 50, b, .4, 92)
for i in range(3): [n(PNO, p, 77.6 + i, .4, 100) for p in (CC, DB, EA)[i]]
for i in range(10): hit(38, 79.8 + i * .12, 44 + 7 * i)
loud(67.5, [SHORT[0], SHORT[1], SHORT[3]]); STORY = True
[n(c, p, 93, .6, 118) for c, p in ((TUBA, 36), (PNO, 60), (PNO, 72), (TRUMP, 72), (TRUMP, 64), (CLA, 84))]; hit(49, 93, 110); hit(36, 93, 120)
for b in (93.8, 94.2, 94.6): [n(PNO, p, b, .35, 104) for p in FG]
n(GLOCK, 91, 95.6, .8, 86); n(PIZZ, 65, 99, .4, 96); n(PIZZ, 66, 99.5, .5, 98)
[n(PNO, p, 101, .4, 104) for p in FG]; [n(PNO, p, 101.5, .5, 108) for p in FG]; n(GLOCK, 91, 102, .8, 86)
[n(PNO, p, 104.4, .4, 112) for p in DB]; [n(PNO, p, 105, 1.4, 118) for p in (48, 60, 72)]; n(TUBA, 36, 105, .8, 114); hit(36, 105, 104); hit(49, 105, 84)

out = sys.argv[1]; mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
for ch, p in SOUNDS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=91, value=24))
for ch, side in ((PNO, 70), (CLA, 44), (PIZZ, 84), (BANJO, 92), (GLOCK, 80), (TRUMP, 50), (FLUTE, 36), (BASSOON, 58)): tr.append(mido.Message("control_change", channel=ch, control=10, value=side))
now = 0
for t, _, m in sorted(ev, key=lambda e: (max(0, e[0]), e[1])): k = round(max(0, t) * 960); m.time = k - now; now = k; tr.append(m)
mid.save(out + ".mid"); subprocess.run(["fluidsynth", "-ni", "-g", ".5", "-r", "48000", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True, stdout=subprocess.DEVNULL)
