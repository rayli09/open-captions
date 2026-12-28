"""Ode to Joy (Beethoven, 1824) for an office with one slow coffee machine. A thumb piano picks out four notes while somebody types, a small lounge
band plays on through the floors and stops on the long note of the third line. Drips. From beat 48 on a gospel choir with an organ, a piano, brass
and claps. The next morning the thumb piano tries once more, lower and lower. A beat is .4 s, as in js/words.js. Played by FluidR3 GM through
fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .4
KAL, VIB, BASS, ORG, AAH, OOH, PNO, BRASS, BONE = 0, 1, 2, 3, 4, 5, 6, 7, 8
SOUNDS = {KAL: 108, VIB: 11, BASS: 32, ORG: 16, AAH: 52, OOH: 53, PNO: 1, BRASS: 61, BONE: 57}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, mido.Message("note_on", channel=ch, note=p, velocity=max(1, min(127, int(v)))))); ev.append(((b + d) * B - .003, 0, mido.Message("note_off", channel=ch, note=p)))
def hit(p, b, v): ev.append((b * B, 1, mido.Message("note_on", channel=9, note=p, velocity=max(1, min(127, int(v))))))
def bend(ch, b, k): ev.append((b * B, 0, mido.Message("pitchwheel", channel=ch, pitch=int(max(-8191, min(8191, k * 4096))))))
K = 65   # F: the scale's first note
S = {1: 0, 2: 2, 3: 4, 4: 5, 5: 7, -5: -5}
ONE = [(3, 1), (3, 1), (4, 1), (5, 1), (5, 1), (4, 1), (3, 1), (2, 1), (1, 1), (1, 1), (2, 1), (3, 1)]
A1 = ONE + [(3, 1.5), (2, .5), (2, 2)]; A2 = ONE + [(2, 1.5), (1, .5), (1, 2)]
MID = [(2, 1), (2, 1), (3, 1), (1, 1), (2, 1), (3, .5), (4, .5), (3, 1), (1, 1), (2, 1), (3, .5), (4, .5), (3, 1), (2, 1)]   # and then 1, 2 and the low 5, which waits
I, IV, V, VI, II = (0, 4, 7, 9), (5, 9, 12, 14), (7, 11, 14, 17), (9, 12, 16, 19), (2, 5, 9, 12)

# typing
for b, d in ((.9, 3), (1.9, 3), (2.9, 4), (3.9, 5)): n(KAL, K + 12 + S[d], b, 1, 108); n(KAL, K + 24 + S[d], b, 1, 62)
for b in (1.4, 2.4, 3.4, 4.4): hit(76, b, 46)
n(KAL, K + 24, 5.1, 1, 110)

# the lounge
def lounge(start, tune, chords, lead, vel=100):
    at = start
    for d, long in tune:
        n(lead, K + 12 + S[d], at + (.04 if at % 1 == 0 else 0), long * .95, vel); n(KAL, K + 24 + S[d], at, .6, 70); at += long
    for i, c in enumerate(chords):
        b = start + i * 2; n(BASS, K - 24 + c[0] - (12 if c[0] > 7 else 0), b, .95, 112); n(BASS, K - 24 + c[2] - 12, b + 1, .6, 98); n(BASS, K - 24 + c[1] - 12, b + 1.66, .3, 84)
        for t in (.66, 1.66): [n(PNO, K + x, b + t, .22, 66) for x in c[1:]]
        for t, v in ((0, 74), (.66, 52), (1, 84), (1.66, 58)): hit(51, b + t, v)
        hit(37, b + 1, 82); hit(44, b + 1, 78); hit(36, b, 92)
        for t in (.33, 1.33): hit(76 if i % 2 else 77, b + t, 44)
lounge(6, A1, [I, I, V, V, VI, II, I, V], VIB); lounge(22, MID[:10], [V, I, V, VI][:4], VIB, 106)
at = 31
for d, long in ((3, .25), (4, .25), (3, .5), (2, .5), (1, .25), (2, .25)): n(VIB, K + 12 + S[d], at, long, 112); n(KAL, K + 24 + S[d], at, long, 84); at += long   # hurries, like the counter
n(BASS, K - 17, 31, .9, 104); n(BASS, K - 17, 32, .9, 104)
# the counter on floor 1 runs up to 214 on the long note
for i in range(12): hit(76, 26 + i * .5, 60 + 4 * i)
n(VIB, K + 7, 33, 3, 116); n(KAL, K + 19, 33, 2, 96); n(BASS, K - 17, 33, 2, 112); hit(49, 33, 58)

# it takes 4 minutes: drips, and somebody thinks
for i, b in enumerate((34, 35.5, 36.6, 38, 39.5, 41)): n(KAL, K + 24 + (0, 7, 4, 7, 9, 7)[i], b, .5, 76)
for b, p in ((36.6, 0), (37.6, -5), (38.6, 0), (39.6, -5), (40.6, 2), (41.6, -5), (42.6, 5), (43.6, 5), (44.6, 7), (45.6, 7), (46.6, 7)): n(BASS, K - 24 + p, b, .7, 100); hit(37, b + .5, 60)
n(BONE, K - 5, 43.8, .5, 88); n(BONE, K - 6, 44.3, .9, 92)   # no
for i, p in enumerate((7, 11, 14, 17)): n(ORG, K - 12 + p, 45.4 + i * .3, 2.5 - i * .3, 84 + 6 * i)
for i in range(12): hit(38, 46.4 + i * .125, 50 + 5 * i)
hit(39, 47, 110)

# and now everybody
def gospel(start, tune, chords, first):
    at = start
    for d, long in tune:
        p = K + S[d]
        for ch, up, v in ((AAH, 12, 122), (AAH, 0, 112), (BRASS, 0, 104), (PNO, 12, 104), (OOH, 12, 108), (ORG, 12, 82)): n(ch, p + up, at, long * .93, v)
        c = chords[min(7, int((at - start) // 2))]; under = [x for x in (K + y - 12 * k for y in c for k in (0, 1)) if x < p]
        for x in sorted(under)[-2:]: n(AAH, x + 12, at, long * .93, 100)
        at += long
    for i, c in enumerate(chords):
        b = start + i * 2; root = K - 24 + c[0] - (12 if c[0] > 7 else 0)
        for t, p, v in ((0, 0, 122), (.75, 0, 104), (1, 12, 112), (1.5, 7, 108), (1.75, 9, 100)): n(BASS, root + p, b + t, .24 if t else .6, v)
        for x in c: n(ORG, K + x - 12, b, 1.9, 74)
        for t in (0, .5, .75, 1.25, 1.5): [n(PNO, K + x, b + t, .2, 98 if t in (.75, 1.5) else 82) for x in c]
        for t in (.75, 1.5): [n(BRASS, K + x, b + t, .18, 96) for x in c[1:]]
        hit(36, b, 124); hit(36, b + .75, 100); hit(36, b + 1, 110); hit(38, b + .5, 108); hit(38, b + 1.5, 112); hit(39, b + .5, 122); hit(39, b + 1.5, 122)
        for t in range(8): hit(54, b + t * .25, 92 if t % 2 else 62)
        if i % 4 == 0: hit(49 if i else 57, b, 116)
    for t in range(6): hit((48, 48, 45, 45, 41, 41)[t], start + 15.2 + t * .125, 88 + 6 * t)
gospel(48, A2, [I, IV, V, V, VI, II, V, I], True)
for p in (-24, -12, 0, 4, 7, 12, 16): n(ORG, K + p, 64, 4.6, 78); n(AAH, K + p + 12 if p >= 0 else K + p + 24, 64, 4.4, 104)
n(BASS, K - 24, 64, 4, 118); hit(49, 64, 122); hit(36, 64, 124)
for i, d in enumerate((3, 3, 4, 5)): n(KAL, K + 24 + S[d], 65.4 + i * .5, 1, 96)
for i, p in enumerate((5, 4, 0)): n(ORG, K + p, 66.4, .01, 1)

# Tuesday
n(KAL, K + 31, 72, .4, 116); n(KAL, K + 36, 72.3, .8, 116)
for i, (b, d, low) in enumerate(((75.6, 3, 1), (76.5, 3, 1), (77.5, 4, 1), (78.6, 2, 1))): n(KAL, K + 12 + S[d] - low, b, 1.4, 108 - 6 * i); n(BONE, K - 12 + S[d] - low, b, .8, 76)
for i in range(14): bend(BONE, 78.6 + i * .06, -.1 * i)
hit(76, 80.4, 70)

out = sys.argv[1]; mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
tr.append(mido.Message("program_change", channel=9, program=40)); ev.append((47.9 * B - .6, 0, mido.Message("program_change", channel=9, program=0))) 
for ch, p in SOUNDS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=91, value=60 if ch in (AAH, OOH, VIB) else 26))
for ch, side in ((KAL, 80), (VIB, 50), (ORG, 40), (PNO, 86), (BRASS, 76), (BONE, 52)): tr.append(mido.Message("control_change", channel=ch, control=10, value=side))
now = 0
for t, _, m in sorted(ev, key=lambda e: (max(0, e[0]), e[1])): k = round(max(0, t) * 960); m.time = k - now; now = k; tr.append(m)
mid.save(out + ".mid"); subprocess.run(["fluidsynth", "-ni", "-g", ".5", "-r", "48000", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True, stdout=subprocess.DEVNULL)
