"""The gallop from Rossini's William Tell (1829), handed from system to system. Each one plays two beats of it in its own way.
Written out for this film; the instruments are FluidR3 GM (MIT) through fluidsynth, the beeper, the fax and the scanner are made here.
Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
B, Q, SR = .4, .2, 48000                 # a beat, half of it: the galloping "DUM", and two of (g, .5) are the "da-da"
g, a, b, c, d, e, f, G = 67, 69, 71, 72, 74, 76, 77, 79
# eight bars of two beats; the da-da before a bar belongs to the bar before it
MAIN = [[(g, 1), (g, .5), (g, .5), (g, 1), (g, .5), (g, .5)], [(c, 1), (d, 1), (e, 1), (g, .5), (g, .5)], [(g, 1), (g, .5), (g, .5), (c, 1), (e, 1)], [(d, 1), (b, 1), (g, 1), (g, .5), (g, .5)],
        [(g, 1), (g, .5), (g, .5), (g, 1), (g, .5), (g, .5)], [(c, 1), (d, 1), (e, 1), (c, .5), (e, .5)], [(G, 2.5), (f, .5), (e, .5), (d, .5)], [(c, 1), (e, 1), (c, 1), (g, .5), (g, .5)]]
UNDER = "C C C G C C G C".split()
MINOR = [[(e, 1), (e, .5), (e, .5), (e, 1), (e, 1)], [(e, 1), (81, 1), (e, 1), (81, 1)], [(e, 1), (81, 1), (e, 1), (d, 1)], [(c, 1), (b, 1), (a, 1), (e, .5), (e, .5)],
         [(e, 1), (e, .5), (e, .5), (e, 1), (e, 1)], [(e, 1), (81, 1), (e, 1), (81, 1)], [(e, 1), (81, 1), (G, 1), (78, 1)], [(G, 3), (g, .5), (g, .5)]]
UNDER2 = "A A A A A A D G".split()
CH = dict(C=(48, (60, 64, 67)), G=(43, (59, 62, 67)), A=(45, (60, 64, 69)), D=(50, (60, 62, 66)))
PROG = {0: 48, 1: 56, 2: 72, 3: 13, 4: 6, 5: 45, 6: 78, 7: 58, 8: 47, 10: 61, 11: 32, 12: 12, 13: 114}
ev, made = [], np.zeros((int(SR * 32), 2))
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(min(127, v)), 1)); ev.append((t + l, ch, int(p), 0, 0))
def hit(p, t, v): ev.append((t, 9, p, int(v), 1))
def play(bar, t, *chs, up=0, short=.8):
    for p, l in bar:
        for ch, v, oct_ in chs: n(ch, p + up + oct_, t, l * Q * short, v * (1 if l >= 1 else .86))
        t += l * Q
def put(w, t, v, x=0.):
    i = int(t * SR); w = w[:max(0, len(made) - i)]; made[i:i + len(w), 0] += w * v * (1 - x) ; made[i:i + len(w), 1] += w * v * (1 + x)
def env(l, k=.004): m = int(l * SR); return np.minimum(1, np.minimum(np.arange(m), np.arange(m)[::-1]) / (k * SR)), np.arange(m) / SR
def beep(bar, t, how, up=0):
    for i, (p, l) in enumerate(bar):
        h = 440 * 2 ** ((p + up - 69) / 12); w, x = env(l * Q * .82)
        if how == 'speaker': s = np.sign(np.sin(2 * np.pi * h * x)) * .5
        elif how == 'game': s = np.where((x * h) % 1 < .25, 1., -1.) * .5 * np.exp(-x * 5) + .25 * np.where((x * h * 2) % 1 < .5, 1., -1.) * np.exp(-x * 9)
        else: s = .5 * np.sin(2 * np.pi * h * x) + .5 * np.sin(2 * np.pi * h * 1.335 * x) + .12 * np.random.RandomState(i).randn(len(x))   # two tones at once, as a telephone does
        put(s * w, t, .17 if how != 'fax' else .2); t += l * Q
def pulse(t, bars, chords, v=1., band=True):
    """what goes on under everything: bass, off beats, a small drum that gallops"""
    for i in range(bars):
        root, ch = CH[chords[i % 8]]
        for k in range(2):
            q = t + (i * 2 + k) * B; n(11, root - 12 if k == 0 else root - 12 + (7 if root < 46 else -5), q, .2, 112 * v)
            for p in ch: n(5, p, q + Q, .16, 84 * v)
            hit(36, q, 104 * v); hit(38, q + Q, 74 * v); hit(38, q + Q * 1.5, 46 * v); hit(42, q, 50 * v); hit(42, q + Q, 58 * v)
            if band:
                hit(38, q + Q, 96 * v); hit(46, q + Q, 60 * v); n(8, root - 12, q, .3, 110 * v)
                for p in ch: n(10, p, q + Q, .15, 88 * v)
# 0 to 8 beats: a drum comes nearer while the order is typed
for i in range(14): n(8, 43, i * Q, .22, 62 + i * 4); hit(38, i * Q + .1, 40 + i * 4); hit(36, i * Q, 60 + i * 3)
for i in range(8): hit(38, 2.8 + i * .05, 56 + i * 8)
n(1, g, 3.0, .09, 100); n(1, g, 3.1, .09, 104); n(0, g, 3.0, .09, 100); n(0, g, 3.1, .09, 104)
# 8 to 30: the first run
t = 8 * B; play(MAIN[0], t, (0, 116, 0), (0, 100, 12), (1, 112, 0), (2, 96, 12)); play(MAIN[1], t + 2 * B, (0, 116, 0), (0, 100, 12), (1, 112, 0), (2, 96, 12)); hit(49, t, 110)
S = lambda k: (12 + 2 * k) * B
play(MAIN[2], S(0), (3, 122, 12), (3, 104, 0)); play(MAIN[3], S(1), (12, 124, 0), (12, 118, 12)); play(MAIN[4], S(2), (4, 120, 0), (4, 112, 12)); beep(MAIN[5], S(3), 'fax'); beep(MAIN[6], S(4), 'speaker', 0)
play(MAIN[7], S(5), (6, 122, 12), short=.92); play(MAIN[4], S(6), (13, 124, 0), (13, 110, 12))
tt = S(7)
for p, l in MAIN[5]:                          # a printer has no tune left, only its rhythm
    m = int(l * Q * .8 * SR); x = np.arange(m) / SR; r = np.random.RandomState(int(tt * 1000) % 9999).randn(m); put(np.convolve(r, [1, -.9], 'same') * (np.sin(2 * np.pi * (110 + 6 * (p - 67)) * x) > 0) * np.exp(-x * 6), tt, .22); hit(37, tt, 110); tt += l * Q
beep(MAIN[6][:1] + [(f - 1, .5), (e - 1, .5), (c + 1, .5)], S(8), 'game')
pulse(8 * B, 2, UNDER); pulse(12 * B, 9, UNDER[2:] + UNDER[4:6], .82, False)
for k in range(9): hit(49 if k in (0, 6) else 55, S(k), 58)
# 38 to 54: the tangle, on tiptoe; from 47 it finds its feet
t = 38 * B
for i in range(8): play(MINOR[i], t + 2 * i * B, (5, 118, 0), (5, 96, -12), *(((0, 84, 0),) if i > 3 else ()), *(((3, 92, 12),) if i in (1, 2, 5, 6) else ()))
pulse(t, 8, UNDER2, .66, False)
for i in range(16): hit(38, 52 * B + i * B / 8, 34 + i * 5)
# 54 to 70: everybody
t = 54 * B; hit(49, t, 122); full = ((0, 122, 0), (0, 112, 12), (1, 122, 0), (10, 108, -12), (2, 110, 12), (3, 92, 12))
for i in range(8): play(MAIN[i], t + 2 * i * B, *full)
pulse(t, 8, UNDER, 1.12)
for i in (2, 4, 6): hit(49, t + 2 * i * B, 104)
# 70 to 78: the end
t = 70 * B
for i, (r_, ch) in enumerate([CH['C'], CH['G']] * 4 + [CH['C']]):
    q = t + i * Q * 1.0 if i < 8 else t + 8 * Q
    for ch_, v, o in full[:4]:
        for p in ch: n(ch_, p + o, q, .15 if i < 8 else .3, v)
    n(11, r_ - 12, q, .16, 118); hit(36, q, 112); hit(38, q, 98)
hit(49, t, 118); hit(49, t + 8 * Q, 124)
for j, q in enumerate((75, 75.5, 76)):
    q *= B
    for ch_, v, o in full:
        for p in (60, 64, 67, 72): n(ch_, p + (o if ch_ != 2 else 12), q, .12 if j < 2 else .55, v)
    n(11, 36, q, .4, 124); n(8, 36, q, .5, 124); hit(36, q, 124); hit(49 if j == 2 else 38, q, 122)
ev.sort(key=lambda x: (x[0], x[4])); mid = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); now = 0
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p, time=0))
for ch, x in ((0, 50), (1, 78), (2, 40), (3, 84), (10, 74), (5, 56), (12, 44)): tr.append(mido.Message('control_change', channel=ch, control=10, value=x, time=0))
for t, ch, p, v, on in ev:
    k = round(t * 1920); tr.append(mido.Message('note_on', channel=ch, note=p, velocity=v if on else 0, time=max(0, k - now))); now = max(now, k)
out = sys.argv[1]; mid.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-g', '.55', '-r', str(SR), '-o', 'synth.reverb.room-size=.35', '-o', 'synth.reverb.level=.5', '-o', 'synth.chorus.active=0', '-F', out + '.raw.wav', '/usr/share/sounds/sf2/FluidR3_GM.sf2', out + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
_, w = wavfile.read(out + '.raw.wav'); w = w.astype(np.float64) / 32768; L = int(31.2 * SR); w = np.vstack([w, np.zeros((L, 2))])[:L]
w[int(30 * B * SR) - int(.012 * SR):int(37.99 * B * SR)] *= 0                 # it stops dead: the box
for a_, z_, v_ in ((0, 8, 1.7), (12, 30, 1.75), (38, 46, 1.6), (46, 54, 1.45)): w[int(a_ * B * SR):int(z_ * B * SR)] *= v_   # small instruments, near the microphone
w = w + made[:L] * 1.25; w *= 1.9 / np.abs(w).max(); w = np.tanh(w * 1.15) * .86; wavfile.write(out, SR, (w * 32767).astype(np.int16)); os.remove(out + '.raw.wav'); os.remove(out + '.mid')
