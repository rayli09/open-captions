"""Ludwig van Beethoven's Fifth (1808), as a boogie at 150 beats a minute: its four notes say "no, no, no, no", so a small choir sings them. The end is its last
movement. Written out here, played by FluidR3 GM (MIT) through fluidsynth; the choir is made of numbers.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, lfilter
BEAT, SR, END = .4, 48000, 92; T = 1 / 3              # T is an eighth of the symphony: three in a beat
C3, D3, Eb3, F3, G3, Ab3, Bb3, B3 = 48, 50, 51, 53, 55, 56, 58, 59; C, D, Eb, F, G, Ab, Bb, B = 60, 62, 63, 65, 67, 68, 70, 71; E = 64
PROG = {0: 0, 1: 56, 2: 32, 3: 48, 4: 45, 5: 57, 6: 61, 7: 71, 8: 58, 10: 47, 11: 10, 12: 68}; ev = []; choir = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(min(127, v)), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(min(127, v)), 1))
def nono(b, p, q, who, long=.9, sing=0., gap=T, v=1.):  # no, no, no, NO: three on the way, the fourth on beat b
    for i in (3, 2, 1): [n(ch, p + o, b - i * gap, gap * .72, (92 + 6 * (3 - i)) * a * v) for ch, o, a in who]
    [n(ch, q + o, b, long, 120 * a * v) for ch, o, a in who]
    if sing: [choir.append((p, b - i * gap, gap * .8, sing * .85)) for i in (3, 2, 1)]; choir.append((q, b, long, sing))
CH = {"Cm": (36, (60, 63, 67)), "G7": (43, (59, 62, 65)), "Eb": (39, (58, 63, 67)), "Bb7": (46, (58, 62, 68)), "Fm": (41, (60, 65, 68)), "CM": (36, (60, 64, 67)), "GM": (43, (59, 62, 67)), "FM": (41, (60, 65, 69))}
WALK = {"Cm": (0, 3, 7, 10), "G7": (0, 4, 7, 10), "Fm": (0, 3, 7, 9), "Eb": (0, 4, 7, 9), "Bb7": (0, 4, 7, 10), "CM": (0, 4, 7, 9), "GM": (0, 4, 7, 9), "FM": (0, 4, 7, 9)}
def boogie(b, chords, v=1., big=1):                    # a chord for each two beats: walking bass, shuffle, the piano off the beat
    for i, c in enumerate(chords):
        r, ch = CH[c]
        for j in range(2):
            k = b + 2 * i + j; w = WALK[c][(2 * i + j) % 4]; n(2, r + w, k, .5, 118 * v); n(2, r + w, k + 2 * T, .25, 88 * v); hit(36, k, 104 * v); hit(42, k, 66 * v); hit(42, k + 2 * T, 84 * v); [n(0, p, k + 2 * T, .2, 94 * v) for p in ch]
            if j: hit(38, k, 114 * v); hit(39, k, 84 * v * big)
        if big: [n(6, p, b + 2 * i + 1 + 2 * T, .2, 78 * v) for p in ch]
def stab(b, c, l=.35, v=118): r, ch = CH[c]; [n(k, p, b, l, v) for k, p in [(2, r), (8, r)] + [(6, p) for p in ch] + [(0, p + 12) for p in ch] + [(1, ch[2] + 12)]]; hit(49, b, v - 10); hit(36, b, 124); hit(38, b, 112)
def line(t, b, who):
    for p, l in t:
        if p: [n(ch, p + o, b, l * .88, v) for ch, o, v in who]
        b += l
FULL = [(3, 0, .95), (3, -12, .95), (6, 0, .9), (1, 0, .95), (8, -24, .9), (10, -24, .8)]; BAND = [(1, 0, 1.), (5, -12, .9), (3, 0, .8)]
# 0 to 15: would you like one? The three who think are the first three notes
[n(4, p, b, .3, 84) for b, p in ((.5, G), (1, C + 12), (1.5, Eb + 12), (2, G + 12), (2.5, G))]
nono(5, G, Eb, FULL, 1.9, 1., gap=.5); hit(49, 5, 96); [n(4, p, b, .3, 80) for b, p in ((7.2, D), (7.7, G), (8.2, B))]
nono(11, F, D, FULL, .9, 1.1, gap=.5); hit(49, 11, 104)
for i, (p, q, ch) in enumerate(((G, Eb, 4), (Ab, G, 4), (Eb + 12, C + 12, 4))): nono(12.33 + i, p, q, [(ch, 0, .8), (3, 0, .5 + .12 * i)], .3)
[hit(38, 14 + i / 6, 40 + 11 * i) for i in range(6)]; [n(10, 43, 14 + i / 6, .15, 60 + 9 * i) for i in range(6)]
# 15 to 49: the boogie, a "no" for every one of them, on the beat on which somebody new comes on
boogie(15, ["Cm", "Cm", "Cm", "G7", "G7", "Cm"]); hit(49, 15, 116)
for b, p, q in ((15, G, Eb), (17, Ab, G), (19, Eb + 12, C + 12), (21, G, D)): nono(b, p, q, BAND, .9, .8)
nono(23, Ab, G, FULL, .6, 1.); hit(49, 23, 110); nono(25, F + 12, D + 12, FULL, .5, .9); line([(G + 12, T * 2), (F + 12, T), (Eb + 12, T * 2), (D + 12, T)], 25.67, [(1, 0, 104), (3, 0, 96)])
boogie(27, ["Cm", "Fm", "G7", "Cm", "G7"])
for b, p, q in ((27, G, Eb), (29, Ab, F), (31, G, D)): nono(b, p, q, [(7, 12, 1.), (12, 0, .9), (3, 0, .7)], .8, .7)                     # in Britain it is said with an oboe
nono(33, Eb + 12, C + 12, FULL, .6, 1.); hit(49, 33, 110); nono(35, F + 12, D + 12, FULL, .5, .9); line([(G + 12, T * 2), (F + 12, T), (Eb + 12, T * 2), (D + 12, T)], 35.67, [(1, 0, 104), (3, 0, 96)])
boogie(37, ["Cm", "Fm", "Cm", "G7"], .74, 0)                                                                              # without a word: nobody sings, it is plucked
for b, p, q in ((37, G, Eb), (39, Ab, G), (41, Eb + 12, C + 12), (43, G, D)): nono(b, p, q, [(4, 0, 1.2), (4, 12, 1.), (11, 12, .8)], .5)
boogie(45, ["Cm", "G7"]); nono(45, Ab, G, FULL, .6, 1.); hit(49, 45, 110); nono(47, F + 12, D + 12, FULL, .5, .9); line([(G + 12, T * 2), (F + 12, T), (Eb + 12, T * 2), (D + 12, T)], 47.67, [(1, 0, 104), (3, 0, 96)])
# 49 to 56: cats have the tender second tune
nono(49, Bb, Eb, [(6, 0, .9), (6, -12, .9)], .5); boogie(49, ["Eb", "Bb7", "Eb"], .7, 0); line([(Bb, .67), (Eb + 12, .67), (D + 12, .66), (Eb + 12, .67), (F + 12, .67), (C + 12, .66), (C + 12, .67), (Bb, 1.33)], 49, [(7, 0, 112), (3, 0, 74)])
nono(53, Bb, Eb + 12, FULL, .5, .8); boogie(53, ["Eb"]); hit(49, 53, 108); line([(D + 12, T), (Eb + 12, T), (F + 12, T), (G + 12, 1)], 53.67, [(1, 0, 104), (7, 0, 90)]); boogie(55, ["G7"], .9, 0)
# 56 to 61: under fives know one way, on a music box; then all of them
nono(56, G, Eb, [(11, 12, 1.2)], .5); nono(57, G, Eb, [(11, 12, 1.2)], .5, .9)
for i in range(3): nono(58 + i, G, Eb, FULL, .5, 1.15); hit(49, 58 + i, 100); hit(36, 58 + i, 120); hit(38, 58.5 + i, 100)
# 61 to 66: Dave
nono(61.0, G, Eb, [(8, -24, 1.2), (8, -12, .9)], 1.4, gap=.33); boogie(63, ["Cm"]); nono(63, Ab, G, BAND + [(8, -24, 1.)], .6, 1.); hit(49, 63, 108); [stab(b, c, .25) for b, c in ((65, "G7"), (65.33, "G7"), (65.67, "G7"))]
# 66 to 70: the last movement, in major
def finale(b, v=1.): line([(C, .67), (E, .67), (G, 1.0), (F, T), (E, T), (D, T), (C, T), (D, T), (C, .67)], b, [(1, 12, 120 * v), (5, 0, 112 * v), (3, 12, 104 * v), (6, 0, 104 * v), (8, -24, 104 * v)])
finale(66); boogie(66, ["CM", "GM"]); stab(66, "CM", .6); hit(57, 66, 112)
# 70 to 78: which one did I get?
[n(4, p, b, .3, 84) for b, p in ((70, G), (70.5, C + 12), (71, Eb + 12), (71.5, D + 12), (72, B))]; [hit(75, 73.5 + .75 * i, 92) for i in range(3)]
line([(G + 12, T), (G + 12, T), (G + 12, T), (Eb + 12, .9)], 73, [(12, 0, 104)]); boogie(74, ["Cm", "G7"], .6, 0); line([(Ab, T), (Ab, T), (Ab, T), (G, .8)], 75, [(12, 0, 100)]); [hit(38, 77 + i / 6, 44 + 10 * i) for i in range(6)]
# 78 to 85: the name; 85 to 92: March
finale(78, 1.05); boogie(78, ["CM", "GM"], 1.05); stab(78, "CM", .6); hit(57, 78, 116); [stab(b, c, .22, 122) for b, c in ((82, "CM"), (82.67, "GM"), (83, "CM"), (83.67, "GM"), (84, "CM"))]
[n(4, p, b, .3, 84) for b, p in ((85, E), (85.5, G), (86, C + 12), (86.5, E + 12), (87, G + 12), (88.2, D), (88.7, G), (89.2, B))]
nono(91, G, C, [(4, 0, 1.1), (4, 12, 1.), (11, 12, .8), (3, 0, .5)], .8, .8); hit(36, 91, 90)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 46, 100), (1, 80, 104), (2, 64, 122), (3, 44, 112), (4, 74, 118), (5, 88, 98), (6, 34, 98), (7, 56, 112), (8, 66, 108), (10, 64, 104), (11, 84, 112), (12, 50, 110)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=max(1, v) if on else 0, time=max(0, k - now))); now = max(now, k)
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768; x /= np.abs(x).max(); x *= .8
# four people who sing "no": a buzz through the shape of a mouth, closed for the n, then open for the o
rng = np.random.default_rng(7); y = np.zeros((L + SR, 2))
def reson(s, f, q): w = 2 * np.pi * f / SR; r = np.exp(-np.pi * f / q / SR); return lfilter([(1 - r * r) * .5, 0, -(1 - r * r) * .5], [1, -2 * r * np.cos(w), r * r], s)
def sing(p, b, l, v):
    s = int(b * BEAT * SR); k = int(l * BEAT * SR) + 2400; t = np.arange(k) / SR
    for j, (o, pan) in enumerate(((0, .3), (0, .7), (-12, .42), (-12, .6))):
        f = 440 * 2 ** ((p + o - 69 + rng.normal(0, .06)) / 12) * (1 + .009 * np.sin(2 * np.pi * (5.2 + .4 * j) * t + j) * np.clip(t * 5, 0, 1) - .03 * np.exp(-t * 45)); ph = np.cumsum(f) / SR; src = 2 * (ph % 1) - 1 + .04 * rng.normal(0, 1, k)
        nn = reson(src, 260, 5) * 1.1; oo = reson(src, 470, 6) * 1.5 + reson(src, 830, 8) * 1.1 + reson(src, 2500, 12) * .22 + reson(src, 3300, 12) * .1; a = np.clip((t - .035) / .03, 0, 1); z = nn * (1 - a) * .7 + oo * a; z *= np.clip(t / .008, 0, 1) * np.clip((k / SR - t) / .05, 0, 1) * (.75 + .25 * np.exp(-t * 6)) * v
        y[s:s + k, 0] += (z * (1 - pan))[:len(y) - s]; y[s:s + k, 1] += (z * pan)[:len(y) - s]
for c in choir: sing(*c)
y = y[:L]; y /= np.abs(y).max(); x += .4 * y
x = np.tanh(x / np.abs(x).max() * 1.7) * .9; x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
