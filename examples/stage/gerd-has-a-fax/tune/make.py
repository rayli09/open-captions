"""Pop Goes the Weasel (traditional) as an old video game would play it: two square waves, a triangle for the bass, and noise. A beat is .4 s and
holds three quavers. One verse is 16 beats, and Pop! falls on the 13th, so the film lets somebody fall there. Needs numpy.

    python3 make.py OUT.wav
"""
import sys, wave
import numpy as np

R, B, Q = 48000, .4, .4 / 3             # samples a second, a beat, a quaver
END = 76
mixd = np.zeros((int(R * (END * B + 1)), 2)); rng = np.random.default_rng(4)
hz = lambda p: 440 * 2 ** ((p - 69) / 12)
def put(t, x, vol, pan=0):
    i = int(t * R); x = x[:max(0, len(mixd) - i)]; mixd[i:i + len(x), 0] += x * vol * min(1, 1 - pan); mixd[i:i + len(x), 1] += x * vol * min(1, 1 + pan)
def env(n, long, tail=.02): e = np.ones(n); k = int(R * tail); e[-k:] = np.linspace(1, 0, k); e[:60] = np.linspace(0, 1, 60); return e * np.exp(-np.arange(n) / R / long)
def square(p, d, duty=.5, long=.35, wob=0, slide=0):
    n = int(R * d); t = np.arange(n) / R; f = hz(p) * (1 + wob * .008 * np.sin(2 * np.pi * 6 * t)) * 2 ** (slide * t / 12); ph = np.cumsum(f) / R % 1; return (np.where(ph < duty, 1., -1.) - (2 * duty - 1)) * env(n, long)
def tri(p, d, long=.6): n = int(R * d); ph = np.arange(n) / R * hz(p) % 1; return np.round((4 * np.abs(ph - .5) - 1) * 8) / 8 * env(n, long)
def noise(d, long, hold=1): n = int(R * d); x = np.repeat(rng.uniform(-1, 1, n // hold + 1), hold)[:n]; return x * env(n, long)
def lead(p, b, d, vol=.2, duty=.25, up=12): put(b * B, square(p + up, d * B * .92, duty, .5, 1), vol, -.12); put(b * B + .1, square(p + up, d * B * .8, duty, .3), vol * .25, .5)
def arp(ps, b, beats, vol=.075, up=12, step=1 / 6):
    for i in range(round(beats / step)): put((b + i * step) * B, square(ps[i % len(ps)] + up, step * B * .95, .125, .12), vol, .35)
def bass(p, b, d=.6, vol=.42): put(b * B, tri(p, d * B), vol)
def kick(b, v=.6): n = int(R * .13); t = np.arange(n) / R; put(b * B, np.sin(2 * np.pi * (45 * t + 22 * (1 - np.exp(-t * 34)) / 4)) * env(n, .07), v)
def snare(b, v=.2): put(b * B, noise(.12, .045, 3), v, .05)
def hat(b, v=.06): put(b * B, noise(.03, .012), v, .2)
def pop(b, v=.36):
    n = int(R * .11); t = np.arange(n) / R; f = 260 * np.exp(t * 17); put(b * B, np.where(np.cumsum(f) / R % 1 < .5, 1., -1.) * env(n, .09), v); put(b * B, noise(.16, .06, 2), .3); kick(b, .75)

C, D, E, F, G, A = 60, 62, 64, 65, 67, 69
t3 = 1 / 3
def verse(b, play, minor=False, last=True):
    """The whole tune from beat b. play(note, beat, length)."""
    e, a = (E - 1, A - 1) if minor else (E, A)
    for k in (0, 4, 8):
        for p, at, d in ((C, 0, 2 * t3), (C, 2 * t3, t3), (D, 1, 2 * t3), (D, 1 + 2 * t3, t3)): play(p, b + k + at, d)
        if k == 4: play(e, b + k + 2, 1); play(C, b + k + 3, 2 * t3); play(55, b + k + 3 + 2 * t3, t3)
        else: [play(p, b + k + 2 + i * t3, t3) for i, p in enumerate((e, G, e))]; play(C, b + k + 3, 2 * t3); play(55, b + k + 3 + 2 * t3, t3)
    if last: play(a, b + 12, .9); play(D, b + 13, 2 * t3); play(F, b + 13 + 2 * t3, t3); play(e, b + 14, 1); play(C, b + 15, .9)
CH = {"C": (60, 64, 67), "G": (59, 62, 67), "F": (60, 65, 69), "Cm": (60, 63, 67), "Fm": (60, 65, 68), "Dm": (62, 65, 69)}; LOW = {"C": 36, "G": 43, "F": 41, "Cm": 36, "Fm": 41, "Dm": 38}
def band(b, chords, drums=1, ar=.075, stop=999):
    for i, c in enumerate(chords):
        at = b + i
        if at >= stop: break
        bass(LOW[c], at, .55); bass(LOW[c] + 12, at + 2 * t3, .3, .3); arp(CH[c], at, 1, ar)
        if drums: kick(at) if i % 2 == 0 else snare(at); hat(at + t3); hat(at + 2 * t3, .09)
        if drums > 1: snare(at + 2 * t3, .1); hat(at + .5); kick(at + 2 * t3, .35)
MAJ = ["C", "G", "C", "C"]; ENDC = ["F", "G", "C", "C"]

# a chart, a click, a way into it
verse(0, lambda p, b, d: lead(p, b, d, .17)); band(0, MAJ, 0, .05); band(4, MAJ + MAJ, 1); pop(12); band(13, ["G", "C", "C"], 1)
for i in range(10): put((12.3 + i * .3) * B, square(84 - 3 * i, .09, .5, .06, 0, -90), .09, (i % 3 - 1) * .5)   # they fall
# nobody has a fax: in minor, lower, waiting
band(16, ["Cm", "G", "Cm", "Cm"], 1, .06); verse(16, lambda p, b, d: lead(p, b, d, .16, .5, 0) if b < 24 or b >= 27.6 else None, True)
for i in range(4): bass(36, 20 + i, .3); hat(20 + i, .1); hat(20 + i + 2 * t3, .07); arp(CH["Cm"], 20 + i, .34, .05, 0)
for i in range(4): bass(36 if i % 2 == 0 else 35, 24 + i, .16, .36); hat(24 + i, .12); hat(24.5 + i, .06)
pop(28); band(29, ["G", "Cm", "Cm"], 1, .06); [put((28.2 + i * .27) * B, square(80 - 3 * i, .09, .5, .06, 0, -90), .09) for i in range(4)]
for b in (29.4, 30.2, 30.9, 31.5): put(b * B, square(76, .1, .5, .07, 0, -110), .12)
# Gerd: a tuba, more or less
for k, c in enumerate(("C", "C", "F", "C", "G", "G", "C", "C")): bass(LOW[c], 32 + k, .4, .5); [put((32 + k + 2 * t3) * B, square(p, .06, .5, .05), .06) for p in CH[c]]; hat(32 + k + 2 * t3, .08)
verse(32, lambda p, b, d: lead(p - 24, b, d, .24, .5, 12) if b < 40 else None, False, False)
def tone(t, f, d, v): n = int(R * d); x = np.arange(n) / R; put(t, np.sign(np.sin(2 * np.pi * f * x)) * .5 * env(n, 9) + np.sin(2 * np.pi * f * 1.5 * x) * .3 * env(n, 9), v, .3)
for i, f in enumerate((1100, 2100, 1650, 1850, 1650, 1300, 2300, 1700, 2100, 1200, 1850)): tone((37.5 + i * .16) * B, f, .055, .09)
# off with it
band(40, ["C", "G", "C", "C"], 2, .07); verse(32, lambda p, b, d: lead(p, b, d, .18) if b >= 40 else None)
for i in range(12): snare(43 + i / 12, .06 + .015 * i)
pop(44, .44); band(45, ["G", "C", "C"], 2, .09); [put((44.1 + i * .1) * B, square(60 + 2 * i, .07, .25, .05), .1) for i in range(14)]
def high(p, b, d): lead(p, b, d, .19); lead(p - 5 if p != D else p - 3, b, d, .09, .5)
band(48, MAJ * 3, 2, .1); verse(48, high)
pop(60, .46); band(61, ["G", "C"], 2, .1); [put(63 * B, square(p, 1.2 * B, .25, .5), .12) for p in (60, 64, 67, 72)]; bass(36, 63, 1.4); kick(63); snare(63, .25)
# the row at the end, a short one
for i, p in enumerate((C, C, D, D, E, G, E, C)): b = 65 + (0, 2 * t3, 1, 1 + 2 * t3, 2, 2 + t3, 2 + 2 * t3, 3)[i]; lead(p, b, .3, .13)
for k in range(5): bass(36 if k % 2 == 0 else 43, 65 + k, .3, .3); hat(65 + k + 2 * t3, .06)
for i, f in enumerate((1100, 2100, 1650, 1850, 1300, 2300, 1700, 1100)): tone((71.6 + i * .2) * B, f, .06, .08)
for p, at in ((A, 74), (C, 75)): lead(p, at, .5, .14)
bass(36, 75, .6)
x = mixd[:int(R * END * B)]; x = np.tanh(x * 1.15); x *= .86 / np.abs(x).max()
with wave.open(sys.argv[1], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x * 32767).astype("<i2").tobytes())
