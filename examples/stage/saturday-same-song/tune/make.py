"""Eine kleine Nachtmusik (Mozart, 1787), as a house full of neighbours would play it. First everybody has only their own noise: drums, a broom on the
ceiling, drips, a trombone in a bath, a violin that is half learnt. All of them are already in the rhythm of the tune. From beat 64 on they play it
together. A beat is .4 s, 150 to the minute, as in js/words.js. Played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import random, subprocess, sys
import mido

B = .4
LOU, BONE, DRIP, GLOCK, TRUMP, VIOL, BASS, PIZZ, XYL, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
SOUNDS = {LOU: 40, BONE: 57, DRIP: 45, GLOCK: 9, TRUMP: 56, VIOL: 48, BASS: 58, PIZZ: 45, XYL: 13, TIMP: 47}
random.seed(4); ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, mido.Message("note_on", channel=ch, note=p, velocity=min(127, v)))); ev.append(((b + d) * B, 0, mido.Message("note_off", channel=ch, note=p)))
def hit(p, b, v): ev.append((b * B, 1, mido.Message("note_on", channel=9, note=p, velocity=min(127, v))))
def bend(ch, b, k): ev.append((b * B, 0, mido.Message("pitchwheel", channel=ch, pitch=int(max(-8191, min(8191, k * 4096))))))

TUNE = [(0, 67, 1), (1.5, 62, .4), (2, 67, 1), (3.5, 62, .4), (4, 67, .45), (4.5, 62, .45), (5, 67, .45), (5.5, 71, .45), (6, 74, 1.4),
        (8, 72, 1), (9.5, 69, .4), (10, 72, 1), (11.5, 69, .4), (12, 72, .45), (12.5, 69, .45), (13, 66, .45), (13.5, 69, .45), (14, 62, 1.4),
        (16, 67, .4), (16.5, 67, 1.3), (18, 71, .4), (18.5, 69, .4), (19, 67, .4), (19.5, 66, .4), (20, 66, .4), (20.5, 66, 1.3), (22, 69, .4), (22.5, 72, .4), (23, 66, .4), (23.5, 69, .4)]
RHYTHM = [0, 1.5, 2, 3.5, 4, 4.5, 5, 5.5, 6]

def karl(a, z, start, v):
    b = start
    while b < z:
        for i, h in enumerate(RHYTHM):
            if a <= b + h < z: hit((38, 45)[i % 2] if h < 6 else 38, b + h, v); hit(36, b + h, v - 8) if h % 2 == 0 else None
        for h in (6.5, 7, 7.25, 7.5, 7.75):
            if a <= b + h < z: hit(38, b + h, v - 26 + int(h * 2))
        for h in range(8):
            if a <= b + h < z: hit(42, b + h, v - 22)
        if a <= b < z and v > 80: hit(49, b, v - 14)
        b += 8
def broom(a, z, v):
    for b in range(a, z, 2): hit(41, b, v); hit(76, b, v - 24)
def drips(a, z, v, tones=(79, 86, 83, 86)):
    b, i = a, 0
    while b < z: n(DRIP, tones[i % 4] + (12 if i % 3 == 2 else 0), b, .3, v + 14 * (i % 2 == 0)); b += .5 if i % 5 else 1; i += 1
def bone(a, z, v):
    for b in range(a, z, 4):
        for h, p in ((0, 43), (2, 38)):
            if b + h < z: bend(BONE, b + h - .02, -1.6); [bend(BONE, b + h + k * .05, -1.6 + k * .32) for k in range(1, 6)]; n(BONE, p, b + h, 1.2, v)

# the house before Saturday. Karl is heard through the ceiling until his pane opens
karl(3, 11, 4, 72); karl(12, 46, 12, 104); broom(9, 46, 122); drips(22, 46, 80); bone(29, 46, 100)
for start in (36, 44):
    for h, p, d in TUNE[:9]:
        if start + h < 50:
            off = random.uniform(-.75, .75); bend(LOU, start + h - .01, off); bend(LOU, start + h + d * .6, off + random.uniform(-.4, .4)); n(LOU, p + 12, start + h, d * .95, 108)
# everybody at once, and faster than is good for them
karl(46, 50, 46, 118); broom(47, 50, 120); drips(46, 50, 104); bone(46, 50, 122)
for i in range(16): n(TRUMP, (67, 68, 74, 66)[i % 4], 46 + i * .25, .2, 78 + 3 * i); hit(39 if i % 2 else 54, 46 + i * .25, 80 + 2 * i)
# a message to everybody
for i, p in enumerate((55, 62, 59, 62, 55, 62)): n(PIZZ, p, 51 + i, .4, 66 + 3 * i)
for i, p in enumerate((67, 71, 74, 79, 83, 86)): n(GLOCK, p + 5 * 0, 58 + i * .5, .5, 92)
# Saturday
hit(49, 61.6, 100); n(TIMP, 43, 61.6, 1.4, 118); [hit(37, b, 112) for b in (62.5, 63, 63.5)]; [hit(38, 63.5 + i * .125, 70 + 12 * i) for i in range(4)]
def together(a, z):
    bend(LOU, a - .1, 0); bend(BONE, a - .1, 0)
    for h, p, d in TUNE:
        b = a + h
        if b >= z: break
        n(LOU, p + 12, b, d * .95, 116); n(VIOL, p + 12, b, d * .95, 104); n(VIOL, p, b, d * .95, 100); n(TRUMP, p, b, d * .9, 104); n(GLOCK, p + 12, b, d, 88); n(XYL, p + 12, b, d, 98); n(DRIP, p + 24, b, d, 84)
    karl(a, z, a, 112); broom(a + 1, z, 118)
    roots = [43, 43, 43, 43, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 38, 38, 43, 43, 43, 43, 50, 50, 50, 50]
    for i in range(z - a):
        r = roots[i % 24]; n(BASS, r - (12 if r > 45 else 0), a + i, .5, 112); n(BONE, r + 12, a + i + .5, .35, 104); n(BONE, r + 16 if r == 43 else r + 16, a + i + .5, .35, 92); hit(39, a + i, 84) if i % 2 else None
    for i in range(0, z - a, 8): hit(49, a + i, 108)
together(64, 88)
for b, d in ((88, .5), (89, .5), (90, 3)):
    for p in (43, 55): n(BASS, p, b, d, 118)
    for p in (62, 67, 71, 79): n(TRUMP, p, b, d, 108); n(VIOL, p + 12, b, d, 106); n(LOU, p + 12, b, d, 92)
    n(GLOCK, 91, b, 1, 104); n(TIMP, 43, b, .8, 124); hit(49, b, 118); hit(36, b, 122); hit(38, b, 112)
hit(37, 92.6, 90); n(DRIP, 98, 93.1, .4, 100)                # a last drip

out = sys.argv[1]; mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
for ch, p in SOUNDS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=91, value=26))
for ch, side in ((LOU, 34), (BONE, 94), (DRIP, 100), (GLOCK, 78), (TRUMP, 58), (XYL, 44)): tr.append(mido.Message("control_change", channel=ch, control=10, value=side))
now = 0
for t, _, m in sorted(ev, key=lambda e: (max(0, e[0]), e[1])): k = round(max(0, t) * 960); m.time = k - now; now = k; tr.append(m)
mid.save(out + ".mid"); subprocess.run(["fluidsynth", "-ni", "-g", ".5", "-r", "48000", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True, stdout=subprocess.DEVNULL)
