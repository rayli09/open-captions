"""Offenbach's Infernal Galop (1858) for a steel band, and, where nothing gets approved, the same tune a sixth as fast on one tuba.
Written out for this film, played by FluidR3 GM through fluidsynth. Needs mido, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav        also writes OUT.json: when every note of the tune starts
"""
import json, subprocess, sys
import mido

B = .4                                  # a beat; a bar has two, as in make.py of the picture
BAR = 2 * B
G = 67
# the tune, sixteen bars: (note, beats)
TUNE = [(67, 2), (69, .5), (72, .5), (71, .5), (69, .5), (74, 1), (74, 1), (74, .5), (76, .5), (71, .5), (72, .5), (69, 1), (69, 1),
        (69, .5), (72, .5), (71, .5), (69, .5), (67, .5), (79, .5), (78, .5), (76, .5), (74, .5), (72, .5), (71, .5), (69, .5),
        (67, 2), (69, .5), (72, .5), (71, .5), (69, .5), (74, 1), (74, 1), (74, .5), (76, .5), (71, .5), (72, .5), (69, 1), (69, 1),
        (69, .5), (72, .5), (71, .5), (69, .5), (67, .5), (74, .5), (69, .5), (71, .5), (67, 1), (67, 1)]
CHORDS = "G D G G D D G D G D G G D D D G".split()
NOTES = dict(G=(43, (59, 62, 67)), D=(38, (60, 62, 66)), C=(36, (60, 64, 67)))
ev, starts = [], []


def n(ch, p, t, d, v):
    ev.append((t, ch, p, v, 1)); ev.append((t + d, ch, p, 0, 0))


def hit(p, t, v): ev.append((t, 9, p, v, 1))


def band(t, first, bars, up=0, full=1):
    """Bars `first` to `first + bars` of the tune, starting at t."""
    at = 0.
    for p, l in TUNE:
        if first * 2 <= at < (first + bars) * 2:
            s = t + (at - first * 2) * B
            starts.append(round(s, 3))
            n(0, p + up, s, l * B * .9, 118)                       # steel drums
            if l >= 2:                                             # they hold a note by rolling it
                for k in range(1, 8): n(0, p + up, s + k * B / 4, B / 4, 74 + 5 * k)
            n(1, p + up + 12, s, l * B * .8, 84)                   # marimba above
            if full > 1: n(2, p + up, s, l * B * .75, 104); n(2, p + up - 5 if p not in (71, 66) else p + up - 4, s, l * B * .75, 74)   # trumpets
            if full > 2: n(5, p + up + 12, s, l * B * .8, 100)     # piccolo
        at += l
    for b in range(bars):
        root, ch = NOTES[CHORDS[(first + b) % 16]]
        for k in range(2):
            q = t + (b * 2 + k) * B
            n(3, root + up + (0 if k == 0 else 7 if root < 43 else -5), q, B * .5, 116)
            for c in ch: n(4, c + up, q + B / 2, B * .32, 82)
            hit(36, q, 118); hit(38, q + B / 2, 96 if full > 1 else 72)
            for x in range(4): hit(70, q + x * B / 4, 62 if x % 2 else 84)     # shaker
            hit(56 if full > 1 else 75, q, 52); hit(56 if full > 1 else 75, q + B * .75, 44)
    hit(49, t, 104)


def alone(t, notes, slow=.62, v=92):
    """One tuba, in no hurry."""
    for p, l in notes:
        starts.append(round(t, 3)); n(6, p - 24, t, l * slow * .8, v); t += l * slow
    return t


# 0 to 3.2 s: things land on the beats, the band tunes up
for k, p in enumerate((55, 59, 62, 67)):
    n(3, p - 12, k * B, .2, 110); n(1, p + 12, k * B, .3, 96); hit(36, k * B, 104)
for k in range(8):
    hit(70, 1.6 + k * B / 2, 60 + 3 * k)
for c in (50, 62, 66, 69, 72, 74): n(4, c, 1.6, .5, 100)
hit(49, 1.6, 96); hit(36, 1.6, 120)
for k in range(8): hit(38, 3.2 + k * B / 4, 50 + 8 * k)            # a roll while three people say yes
for k in range(3): n(1, 74 + (0, 4, 7)[k], 2.8 + k * .3, .3, 100)
band(4.0, 0, 2)
alone(5.6, [(67, 1.), (69, .5), (72, .5), (71, .5)], .64)
band(7.2, 4, 3); band(9.6, 7, 4, 2, 2)
alone(12.8, [(69, .5), (74, 1), (74, 1), (74, .5), (76, .5)], .66)
band(15.2, 9, 2, 2, 3)                                             # the pool arrives
for c in (50, 57, 62, 65, 68): n(4, c, 16.8, .25, 118); n(2, c + 12, 16.8, .22, 110)   # no
hit(49, 16.8, 70); hit(36, 16.8, 127)
band(17.2, 11, 1, 2, 1)
alone(18.4 + .1, [(71, .5), (72, .5), (69, 1), (69, 1)], .42, 104)  # it comes
alone(18.4 + 2.35, [(68, .5), (67, .5), (66, 1.)], .4, 96)         # and goes
band(21.6, 12, 4, 2, 3)
for p in (43, 55, 59, 62, 67, 71, 74, 79):
    for ch in (0, 2, 4): n(ch, p + 2 if p > 50 else p + 2, 24.8, .3, 112)
hit(49, 24.8, 120); hit(36, 24.8, 124)
n(6, 33 + 0, 25.22, .3, 100)                                       # the tuba has the last word

mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000))
for ch, pr, vol, pan in ((0, 114, 122, 58), (1, 12, 84, 84), (2, 56, 84, 44), (3, 33, 108, 64), (4, 25, 78, 34), (5, 72, 70, 92), (6, 58, 127, 60)):
    tr += [mido.Message("program_change", channel=ch, program=pr), mido.Message("control_change", channel=ch, control=7, value=vol),
           mido.Message("control_change", channel=ch, control=10, value=pan), mido.Message("control_change", channel=ch, control=91, value=30)]
last = 0
for t, ch, p, v, on in sorted(ev, key=lambda e: (e[0], e[4])):
    k = round(t * 1000)
    tr.append(mido.Message("note_on" if on else "note_off", channel=ch, note=p, velocity=int(max(1, min(127, v))) if on else 0, time=max(0, k - last))); last = max(k, last)
out = sys.argv[1]
mf.save(out + ".mid")
subprocess.run(["fluidsynth", "-q", "-ni", "-g", ".6", "-r", "48000", "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=.35", "-o", "synth.reverb.level=.45",
                "-o", "synth.chorus.active=0", "-F", out, "/usr/share/sounds/sf2/FluidR3_GM.sf2", out + ".mid"], check=True)
json.dump(sorted(starts), open(out.replace(".wav", ".json"), "w"))
print(len(starts), "notes")
