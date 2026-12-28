"""Harry Dacre's Daisy Bell (1892), the first song a computer ever sang (1961), played here by three floppy disk drives and a small band.
A bar of the waltz lasts two beats, so it swings. The drives are made of numbers, the band is FluidR3 GM (MIT) through fluidsynth.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 11 / 30, 48000, 95; Q = 2 / 3          # Q is a quarter of the waltz, in beats
D4, E4, Fs, G, A, B, C, D = 62, 64, 66, 67, 69, 71, 72, 74
ONE = [(D, 3), (B, 3), (G, 3), (D4, 3), (E4, 1), (Fs, 1), (G, 1), (E4, 2), (G, 1), (D4, 6)]                                   # Daisy, Daisy, give me your answer do
TWO = [(E4, 1), (Fs, 1), (G, 1), (A, 2), (B, 1), (A, 5), (0, 1)]                                                              # all for the love of you
LAST = [(D4, 1), (G, 2), (B, 1), (A, 2), (D4, 1), (G, 2), (B, 1), (A, 1), (B, .5), (C, .5), (D, 1), (B, 1), (G, 1), (A, 2), (D4, 1), (G, 5)]   # but you'll look sweet upon the seat of a bicycle built for two
PROG = {0: 71, 1: 59, 2: 32, 3: 24, 4: 13, 5: 57, 6: 21, 7: 72, 8: 45, 10: 58}; ev = []; drives = []
def n(ch, p, b, l, v): ev.append((b * BEAT, ch, int(p), int(min(127, v)), 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(min(127, v)), 1))
def tune(t, b, who, drive=0., up=0, till=999, short=.9):
    for p, l in t:
        if b >= till - .01: break
        if p:
            for ch, o, v in who: n(ch, p + o + up, b, l * Q * short, v)
            if drive: drives.append((p + up, b, l * Q * short, drive))
        b += l * Q
CH = {"G": (43, (59, 62, 67)), "C": (36, (60, 64, 67)), "D": (38, (60, 62, 66)), "A": (45, (61, 64, 67)), "Em": (40, (59, 64, 67)), "x": (37, (55, 61, 66))}
def oom(b, bars, v=1., big=1):                         # two beats a bar: bass, then two light ones that swing
    for i, c in enumerate(bars):
        r, ch = CH[c]; k = b + 2 * i; n(2, r, k, .5, 122 * v); n(2, r + (7 if r < 43 else -5), k + 1, .4, 104 * v); hit(36, k, 104 * v); hit(42, k + Q, 60 * v); hit(42, k + 2 * Q, 74 * v)
        for s in (Q, 2 * Q): [n(3, p, k + s, .22, 92 * v) for p in ch]
        if big: hit(38, k + 1, 108 * v); hit(46, k + 1 + Q, 64 * v); hit(36, k + 1.67, 84 * v); n(10, r, k, .4, 100 * v); [n(6, p, k + s, .25, 70 * v) for p in ch for s in (Q, 2 * Q)]
        else: hit(37, k + 1, 88 * v)
def stab(b, c, l=.4, v=118): r, ch = CH[c]; [n(k, p, b, l, v) for k, p in ((10, r), (2, r), (5, ch[0] - 12 + 12), (5, ch[1]), (1, ch[2] + 12), (0, ch[1] + 12))]; hit(49, b, v - 8); hit(36, b, 124); hit(38, b, 110)
# 1 to 33: they get to know each other. One drive tries out the tune
stab(4, "G"); oom(4, ["G", "G"], .72, 0); tune(ONE, 5.5, [(8, 0, 88)], .34, till=9.5); stab(8, "C", .3); oom(8, ["C", "G", "G"], .72, 0); tune(ONE[4:], 9.5, [(8, 0, 88)], .34, till=14)
stab(12.5, "Em", .3, 104); oom(14, ["D"], .66, 0); [hit(75, 15.5 + i * Q, 78) for i in range(3)]; stab(17.5, "x", .5, 124); tune([(D4, 1), (G, 1), (B, 1), (D, 3)], 19.3, [(8, 0, 86)], .32); oom(19.5, ["G"], .6, 0)
for i, c in enumerate(("G", "C", "D", "G")): stab(22 + i, c, .35, 100 + 5 * i); hit(38, 22.67 + i, 60); hit(38, 22.83 + i, 74)
tune(TWO, 26.5, [(8, 0, 90)], .3, till=28); [stab(b, c, .3, 112) for b, c in ((28, "Em"), (28.75, "A"), (29.5, "D"))]; [hit(38, 31 + i / 6, 44 + 6 * i) for i in range(12)]; [n(5, 50 + i, 31 + i * .22, .2, 76 + 4 * i) for i in range(9)]
# 33 to 57: six files, everybody
hit(49, 33, 118); lead = [(0, 12, 112), (1, 0, 92)]; tune(ONE, 33, lead, .62); oom(33, ["G", "G", "C", "G", "Em", "C", "G", "G"]); hit(49, 41, 108); hit(49, 49, 116); tune(TWO, 49, [(0, 12, 116), (1, 0, 104), (5, -12, 92)], .66); oom(49, ["A", "A", "D", "D"], 1.06)
for b in (35, 39, 43, 47, 51): [n(4, p, b + i * Q / 2, .15, 104) for i, p in enumerate((79, 83, 86))]
[hit(38, 56 + i / 6, 60 + 9 * i) for i in range(6)]
# 57 to 64: nothing opens these now
for i, c in enumerate(("x", "x", "x", "x")): stab(57 + i, c, .3, 112 + 3 * i); n(10, 37 - i, 57 + i, .6, 120)
[n(1, p, 60.5 + i * .33, .4, 108 - 8 * i) for i, p in enumerate((66, 65, 64, 63))]
# 64 to 70: it does
stab(64, "C", 1.2, 116); stab(66, "D", 1.2, 124); [hit(38, 68 + i / 6, 40 + 6.5 * i) for i in range(12)]; [n(4, 67 + i, 68 + i / 6, .12, 76 + 3 * i) for i in range(12)]; [n(5, 55 + i, 68 + i / 3, .3, 80 + 6 * i) for i in range(6)]
# 70 to 84: everything opens
hit(49, 70, 124); hit(57, 70, 118); tune(LAST, 70 - Q, [(0, 12, 122), (1, 0, 108), (7, 12, 92), (5, -12, 100), (4, 12, 104)], .72); oom(70, ["G", "D", "G", "D", "G", "D", "G"], 1.1); hit(49, 78, 116); [stab(b, c, .25, 122) for b, c in ((82, "G"), (83, "D"), (83.34, "G"))]
# 84 to 95: good night
oom(84, ["G"], .6, 0); stab(86.5, "C", .4, 104); tune([(B, .5), (C, .5), (D, 1), (B, 1), (G, 1), (A, 2), (D4, 1), (G, 4)], 88.6, [(8, 0, 84)], .34, short=.8)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((0, 44, 104), (1, 84, 100), (2, 64, 122), (3, 30, 104), (4, 92, 100), (5, 76, 104), (6, 100, 74), (7, 52, 82), (8, 60, 108), (10, 64, 104)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = round(max(0, t) * 1920); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768; x /= np.abs(x).max(); x *= .8
# a disk drive that sings: its motor steps as often a second as the note asks for, and the case rings along
rng = np.random.default_rng(4); y = np.zeros((L, 2))
def drive(p, b, l, v, pan):
    f = 440 * 2 ** ((p - 69) / 12); s = int(b * BEAT * SR); k = int(l * BEAT * SR); t = np.arange(k) / SR; ph = (t * f / 2 + .0008 * np.sin(t * 37)) % 1; o = np.zeros(k)
    for h in range(1, int(9000 / f) + 1): o += np.sin(2 * np.pi * h * f * t + .25 * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t * 6)) * (1 / h if h % 2 else .55 / h)
    o += .35 * np.sin(2 * np.pi * f / 2 * t) + .5 * rng.normal(0, 1, k) * np.exp(-(ph * 14)) * .5; e = np.minimum(1, t / .004) * np.minimum(1, (k / SR - t) / .012).clip(0); o *= e * (1 + .5 * np.exp(-t * 40)); a = .5 + pan / 2; y[s:s + k, 0] += (o * v * (1 - a))[:L - s]; y[s:s + k, 1] += (o * v * a)[:L - s]
for p, b, l, v in drives: drive(p, b, l, v * .30, -.15); drive(p + 12, b + .012, l * .8, v * .11, .45); drive(p - 12, b, l * .9, v * .22, -.5)
y = sosfilt(butter(2, [170, 5200], 'band', fs=SR, output='sos'), y, axis=0) + .5 * sosfilt(butter(2, [900, 1500], 'band', fs=SR, output='sos'), y, axis=0); x += y
b = np.arange(L) / SR / BEAT; x *= np.where((b > 18.15) & (b < 19.2), .12, 1)[:, None]                       # after "No." nobody says anything
x = np.tanh(x / np.abs(x).max() * 1.6) * .9; x[-int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
