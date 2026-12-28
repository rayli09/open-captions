"""Brahms' Lullaby (Wiegenlied, 1868) for a room that falls asleep. First four pompous notes from Also sprach Zarathustra (Richard Strauss, 1896), then the
lullaby on a music box, with fewer players in every bar, until it runs down. A stop. From beat 45 on the same lullaby in four, as a dance.
A beat is .4 s, as in js/words.js. Played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .4
BOX, HARP, STR, ORG, TRUMP, TIMP, BASS, LEAD, GLOCK, PIZZ, SAX = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11
SOUNDS = {BOX: 10, HARP: 46, STR: 48, ORG: 19, TRUMP: 61, TIMP: 47, BASS: 38, LEAD: 80, GLOCK: 9, PIZZ: 45, SAX: 21}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, mido.Message("note_on", channel=ch, note=p, velocity=min(127, int(v))))); ev.append(((b + d) * B - .003, 0, mido.Message("note_off", channel=ch, note=p)))
def hit(p, b, v): ev.append((b * B, 1, mido.Message("note_on", channel=9, note=p, velocity=min(127, int(v)))))
def bend(ch, b, k): ev.append((b * B, 0, mido.Message("pitchwheel", channel=ch, pitch=int(max(-8191, min(8191, k * 4096))))))
A, Bb, C, D, E, F5, G, F = 69, 70, 72, 74, 76, 77, 67, 65
BARS = [[(C, 1.5), (A, .5), (A, 1)], [(C, 2), (A, .5), (C, .5)], [(F5, 1), (E, 1.5), (D, .5)], [(D, 1), (C, 1), (G, .5), (A, .5)], [(Bb, 1), (G, 1), (G, .5), (A, .5)], [(Bb, 2), (G, .5), (Bb, .5)], [(E, .5), (D, .5), (C, 1), (E, 1)], [(F5, 2), (F, .5), (F, .5)],
        [(F5, 2), (D, .5), (Bb, .5)], [(C, 2), (A, .5), (F, .5)], [(Bb, 1), (C, 1), (D, 1)], [(C, 2), (F, .5), (F, .5)], [(F5, 2), (D, .5), (Bb, .5)]]
ROOT = [41, 41, 41, 41, 36, 36, 36, 41, 34, 41, 36, 41, 34]     # F, C and B flat
CHORD = {41: (53, 57, 60), 36: (52, 55, 58), 34: (53, 58, 62)}

# the founder walks on stage
n(ORG, 24, 1.6, 6, 112); n(ORG, 36, 1.6, 6, 100); [hit(38, 1.6 + i * .125, 22 + i * 1.6) for i in range(46)]
for p, b, d in ((60, 2.6, 1.2), (67, 3.8, 1.2), (72, 5, 1.6)): n(TRUMP, p, b, d, 104); n(TRUMP, p - 12, b, d, 92); n(STR, p, b, d, 92)
for b, tones in ((6.6, (60, 64, 67, 76)), (7.1, (60, 63, 67, 75))): [n(TRUMP, p, b, .45, 112) for p in tones]
for b in (7.6, 8.1, 8.6, 9.1): n(TIMP, 41 if b % 1 > .3 else 48, b, .5, 116)
hit(49, 7.6, 104); [n(TRUMP, p, 7.6, 1.6, 112) for p in (53, 60, 65, 69)]; [n(ORG, p, 7.6, 3, 84) for p in (41, 53, 60)]; [n(STR, p, 7.6, 3.6, 82) for p in (65, 69, 72, 77)]

# they fall asleep: bars of three from beat 12, one player less in every other bar
def box(p, b, d, v): n(BOX, p + 12, b, d, v); n(BOX, p + 24, b, d, v - 34)
box(A, 11, .5, 104); box(A, 11.5, .5, 104)
for i in range(8):
    b, r = 12 + i * 3, ROOT[i]; at = b
    for p, d in BARS[i]:
        if i == 7 and p == F: break
        box(p, at + (.09 * (i - 5) if i > 5 else 0), d, 116 - 3 * i); 
        if i < 3: n(STR, p, at, d, 74)
        at += d
    n(PIZZ, r + 12, b, .8, 100 - 4 * i)
    if i < 7: [n(HARP, c + 12, b + 1 + k, .8, 78 - 3 * i) for k in (0, 1) for c in CHORD[r][k:]]
    if i < 5: hit(36, b, 104 - 6 * i); hit(37, b + 1.5, 76 - 6 * i); [hit(42, b + k * .5, 54 - 4 * i) for k in range(6)]
    if i < 4: n(BASS, r, b, 1.4, 92 - 6 * i); n(BASS, r + 12, b + 1.5, .8, 74 - 6 * i)
for i in range(12): bend(BOX, 33.4 + i * .1, -.09 * i); bend(BOX, 35.5, 0)

# somebody asks
for p, b in ((60, 37), (64, 37.42), (67, 37.84), (70, 38.26)): n(PIZZ, p, b, .4, 96)
for p, b in ((60, 42), (62, 43), (64, 44)): n(PIZZ, p, b, .4, 104); n(PIZZ, p + 12, b, .4, 96); n(TIMP, 36, b, .4, 70 + 14 * (b - 42))
for i in range(8): hit(38, 44 + i * .125, 56 + 8 * i)

# and they are awake: two beats for a bar, the first note a little longer
def dance(start, first, last, full=0):
    for j, i in enumerate(range(first, last)):
        b, r = start + j * 2, ROOT[i]; at = b
        for k, (p, d) in enumerate(BARS[i]):
            d = (d + (1 if k == 0 else 0)) * .5
            for ch, up, v in ((LEAD, 12, 84), (LEAD, 0, 74), (TRUMP, 0, 112), (GLOCK, 24, 86), (SAX, 12, 92), (BOX, 24, 92)) + (((STR, 12, 104),) if full or i > 3 else ()): n(ch, p + up, at, d * .88, v)
            at += d
        for k in range(4): n(BASS, r + 12 * (k % 2), b + k * .5, .4, 116); [n(SAX, c, b + k * .5 + .25, .18, 84) for c in CHORD[r]]
        for k in range(2): hit(36, b + k, 124); hit(46, b + k + .5, 88); hit(39, b + k, 104) if k else None; hit(38, b + k, 100) if k else None
        [hit(42, b + k * .25, 62 + 14 * (k % 2)) for k in range(8)]
        if j % 4 == 0: hit(49, b, 112)
        if j % 4 == 3: [hit(38, b + 1.5 + k * .125, 76 + 10 * k) for k in range(4)]
dance(45, 0, 12, 0)
for b, d in ((69, .45), (69.75, .45), (70.5, 1.1)): [n(TRUMP, p, b, d, 116) for p in (53, 60, 65, 69)]; [n(STR, p, b, d, 108) for p in (72, 77, 81)]; n(LEAD, 77, b, d, 90); n(BASS, 41, b, d, 120); n(BASS, 29, b, d, 116); hit(49, b, 114); hit(36, b, 124); hit(38, b, 108); n(GLOCK, 89, b, 1, 100)
# but one is still asleep
at = 72
for p, d in ((A, .5), (A, .5), (C, 1.0)): box(p, at, d, 108); at += d
for i, p in enumerate((60, 64, 67, 70)): n(PIZZ, p + 12, 73.8 + i * .42, .4, 100)
n(PIZZ, 72, 76, .4, 100); [n(PIZZ, p, 77.4, .6, 108) for p in (53, 65)]; hit(37, 78.2, 96); hit(37, 78.6, 96); n(BOX, 101, 79, 1, 100)

out = sys.argv[1]; mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
for ch, p in SOUNDS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=91, value=40 if ch in (BOX, HARP) else 26))
for ch, side in ((HARP, 90), (GLOCK, 82), (TRUMP, 54), (SAX, 40), (PIZZ, 74), (LEAD, 68)): tr.append(mido.Message("control_change", channel=ch, control=10, value=side))
tr.append(mido.Message("control_change", channel=LEAD, control=7, value=72)); now = 0
for t, _, m in sorted(ev, key=lambda e: (max(0, e[0]), e[1])): k = round(max(0, t) * 960); m.time = k - now; now = k; tr.append(m)
mid.save(out + ".mid"); subprocess.run(["fluidsynth", "-ni", "-g", ".5", "-r", "48000", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True, stdout=subprocess.DEVNULL)
