"""Bach's "Little" Fugue in G minor (BWV 578), or rather its subject: one harpsichord for one person, then everybody who joins the document brings
the tune in again on another instrument, over a hard beat, until it is far too much. It stops dead. Then the same tune in major, short and clear.
A beat is .3 s, 200 to the minute. Played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys
import mido

B = .3                                  # a beat, as in js/words.js
HARP, TRUMP, VIOL, BSN, XYL, ORG, CHOIR, BASS, TIMP, PIZZ = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
ev = []
def n(ch, p, b, d, v): ev.append((b * B, ch, p, v, 1)); ev.append(((b + d) * B, ch, p, 0, 0))
def hit(p, b, v): ev.append((b * B, 9, p, v, 1))

# the subject, five bars of four beats, from G4: (note, length)
G, D, A = 67, 74, 69
SUBJECT = [(67, 1), (74, 1), (70, 1.5), (69, .5), (67, .5), (70, .5), (69, .5), (67, .5), (66, .5), (69, .5), (62, 1),
           (67, .5), (62, .5), (69, .5), (62, .5), (70, .5), (69, .25), (67, .25), (69, .5), (62, .5), (67, .5), (62, .25), (67, .25), (69, .5), (62, .25), (69, .25), (70, .5), (69, .25), (67, .25), (69, .25), (62, .25), (74, .25), (72, .25)]
MAJOR = {70: 71, 63: 64, 75: 76, 77: 78}
def line(ch, start, first, last, up=0, v=104, major=False, stop=999):
    """The subject from beat `first` to beat `last` of itself, played at `start`."""
    at = 0
    for p, d in SUBJECT:
        if first <= at < last and start + at - first < stop:
            q = MAJOR.get(p, p) if major else p
            n(ch, q + up, start + at - first, d * .86, v + (8 if (at % 1) == 0 else 0))
        at += d
def runs(ch, start, long, tones, up, v, step=.25):
    for i in range(round(long / step)): c = tones[int(i * step) // 2 % len(tones)]; n(ch, c[(0, 1, 2, 3, 2, 1, 3, 2)[i % 8]] + up, start + i * step, step * .8, v + (12 if i % 4 == 0 else 0))
GM, DM = (67, 70, 74, 79), (66, 69, 74, 78)
def drums(a, z, busy=1):
    b = a
    while b < z:
        k = (b - a) % 8
        if k in (0, 2.5, 4, 6.5) or (busy > 1 and k in (3, 7)): hit(36, b, 122)
        if k % 2 == 1: hit(40, b, 112); hit(39, b, 84)
        hit(42, b, 72 if k % 1 else 92)
        if busy > 1: hit(42, b + .25, 58)
        if busy > 2 and k % 1 == .5: hit(54, b, 74)
        b += .5
def low(a, z, ch=BASS, v=112):
    for b in range(a, z):
        k = (b - a) % 8; p = 31 if k < 6 else 38 if k == 6 else 26
        n(ch, p + 12, b, .4, v); n(ch, p + 24, b + .5, .3, v - 22)

# one person writes one sentence
line(HARP, 0, 0, 8, 0, 112); n(HARP, 43, 0, 3, 88); n(HARP, 50, 4, 1.8, 84); n(HARP, 38, 6, 2, 88)
[n(HARP, p, 8, 1.4, 104) for p in (43, 55, 62, 67)]
for i in range(5): hit(42, 9.5 + i * .5, 58 + 9 * i)
for i in range(4): hit(38, 11 + i * .25, 80 + 12 * i)
# Tom, Priya, Ken, Zoe, the CEO: the tune comes in again each time
hit(49, 12, 96); drums(12, 28); low(12, 47)
line(TRUMP, 12, 0, 8, 0, 118); line(HARP, 12, 8, 16, 0, 100); runs(VIOL, 16, 4, [GM, DM], 0, 84)
line(BSN, 20, 0, 8, -24, 124); line(BSN, 20, 0, 8, -12, 112); line(VIOL, 20, 8, 16, 12, 100); runs(XYL, 24, 4, [GM, DM], 12, 96)
hit(49, 28, 116); hit(57, 28, 100); drums(28, 36, 2)
for up in (-24, -12, 0, 12): line(ORG, 28, 0, 8, up, 116)
line(VIOL, 28, 8, 16, 12, 108); runs(HARP, 28, 8, [GM, GM, GM, DM], 0, 92)
for b in (28, 29, 32, 34, 35): n(TIMP, 43 if b != 34 else 38, b, .8, 122)
# everybody else, all at once
hit(49, 36, 120); drums(36, 47, 3)
for up in (0, 12): line(TRUMP, 36, 0, 8, up, 118); line(CHOIR, 36, 0, 8, up, 122)
line(ORG, 36, 8, 16, -12, 110); line(XYL, 36, 8, 16, 12, 112); line(BSN, 36, 0, 8, -24, 120); runs(VIOL, 36, 8, [GM, GM, GM, DM], 12, 100)
for i in range(14):                     # and up, each on a note of its own
    b = 44 + i * .25; p = 62 + i
    for ch, up in ((VIOL, 12), (TRUMP, 0), (XYL, 24), (ORG, -12), (ORG, -5), (CHOIR, 0)): n(ch, p + up, b, .24, 100 + 2 * i)
    hit(38, b, 70 + 4 * i)
# 47.5: dead. A screw falls. Then somebody goes back
for i in range(10): hit(42, 54.7 + i * .2, 40 + 8 * i)
def chord(b, d, root=55, v=112):
    for p in (root - 12, root, root + 4, root + 7, root + 12): n(HARP, p, b, d, v)
    n(BASS, root - 12, b, d, 116)
chord(56, 1.4); hit(36, 56, 116); hit(49, 56, 84)
for p, b, d in ((79, 57.5, .5), (78, 58, .5), (74, 58.5, .5), (71, 59, .5), (69, 59.5, .5)): n(HARP, p, b, d, 100)
# four times: a long one, in four beats, and what it meant, in one
for i, up in enumerate((0, 2, 4, 7)):
    s = 60 + 6 * i; line(TRUMP, s, 0, 4, up, 116, True); line(PIZZ, s, 0, 4, up, 122, True); runs(HARP, s, 3.75, [(67, 71, 74, 79)], up, 92)
    for b in range(4): hit(36, s + b, 118); hit(42, s + b + .5, 88); n(BASS, 43 + up, s + b, .4, 112); n(BASS, 55 + up, s + b + .5, .3, 92)
    hit(40, s + 1, 108); hit(40, s + 3, 108); hit(39, s + 3, 90)
    chord(s + 4, .8, 55 + up, 122); [n(ORG, p + up, s + 4, .7, 110) for p in (55, 62, 67, 71)]; [n(TRUMP, p + up, s + 4, .7, 122) for p in (71, 79)]; hit(36, s + 4, 124); hit(40, s + 4, 118); hit(49, s + 4, 96)
    hit(37, s + 5, 96); hit(37, s + 5.5, 80)
# the name
line(HARP, 84, 0, 3.4, 0, 108, True)
chord(88, 1.8, 55, 124); [n(ch, p, 88, 1.8, 122) for ch, p in ((ORG, 55), (ORG, 67), (ORG, 71), (ORG, 74), (TRUMP, 79), (TIMP, 43), (CHOIR, 74), (CHOIR, 79))]; hit(49, 88, 116); hit(36, 88, 122)
drums(90, 94, 1); line(PIZZ, 90, 4, 8, 0, 118, True); line(HARP, 90, 4, 8, 12, 96, True); low(90, 94)
chord(95, 1.8, 55, 118); hit(36, 95, 120); hit(40, 95, 112); [n(ORG, p, 95, 1.6, 104) for p in (55, 62, 67, 71)]
# Ken is back, in minor
line(BSN, 97.4, 0, 6.6, -12, 118); [hit(42, 97.5 + i * .5, 54) for i in range(13)]
[n(ch, p, 104, .5, 122) for ch, p in ((HARP, 43), (HARP, 55), (HARP, 59), (HARP, 62), (HARP, 67), (TIMP, 43), (TRUMP, 67))]; hit(36, 104, 120); hit(40, 104, 112)

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000)); tr.append(mido.Message("program_change", channel=9, program=16))
for ch, pr, vol, pan in ((HARP, 6, 112, 58), (TRUMP, 56, 96, 44), (VIOL, 48, 88, 92), (BSN, 70, 116, 40), (XYL, 13, 92, 100), (ORG, 19, 92, 64), (CHOIR, 52, 92, 64), (BASS, 38, 108, 64), (TIMP, 47, 112, 74), (PIZZ, 45, 112, 82)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol), mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=24)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=int(p), velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]; mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".45", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.25", "-o", "synth.reverb.level=.25", "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
