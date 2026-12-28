"""Aloha 'Oe (Queen Lili'uokalani, 1878, public domain): its chorus as surf rock at 180 beats a minute, chopped off before the last line, which a
ukulele and a steel guitar play once the man is left in peace. Written out here, played by FluidR3 GM (MIT) through fluidsynth; water, film rattle,
keys and the bell are made of noise and sines. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, OFF, SR, END = 1 / 3, .25, 48000, 19.4
PROG = {0: 27, 1: 26, 2: 33, 3: 29, 4: 24, 5: 26, 6: 32, 7: 16}; ev = []; R = np.random.default_rng(3)
def n(ch, p, t, l, v): ev.append((t, ch, int(p), int(max(1, min(127, v))), 1)); ev.append((t + l, ch, int(p), 0, 0))
at = lambda b: OFF + b * BEAT
def hit(p, b, v): n(9, p, at(b), .1, v)
TUNE = [(-1, 62, 1), (0, 64, 1), (1, 67, 1), (2, 72, 1.5), (3.5, 64, .5), (4, 62, 1), (5, 67, 1), (6, 71, 1.5), (7.5, 67, .5), (8, 66, .75), (8.75, 64, .25), (9, 66, .5), (9.5, 67, .5), (10, 66, .5), (10.5, 69, .5), (11, 71, .5), (11.5, 72, .5),
        (12, 71, 2), (14, 67, 1.5), (15.5, 62, .5), (16, 64, 1), (17, 67, 1), (18, 72, 1.5), (19.5, 64, .5), (20, 62, 1), (21, 67, 1), (22, 71, 1.5), (23.5, 67, .5), (24, 66, 1.5), (25.5, 67, .5), (26, 71, 1)]
CHORD = [(0, 'C'), (4, 'G'), (8, 'D'), (12, 'G'), (16, 'C'), (20, 'G'), (24, 'D')]; T = {'C': (48, 52, 55), 'G': (43, 47, 50), 'D': (50, 54, 57)}
chord = lambda b: [c for s, c in CHORD if s <= b][-1]
# the chase: tremolo lead low on the neck, chopped chords, eighths in the bass, a surf beat
for b, p, l in TUNE:
    if b < 0: continue
    for k in range(round(l * 4)): a = b + k / 4; v = 122 if k == 0 else 96 + 8 * (k % 2 == 0); n(0, p - 12, at(a), .075, v); n(1, p, at(a), .075, v * .62)
for h in range(54):
    b = h / 2; c = T[chord(b)]; r = c[0] - 12; n(2, r + (0, 0, 7, 0, 12, 7, 0, 4)[h % 8], at(b), .15, 112)
    if h % 2: [n(3, x + 12, at(b), .07, 70) for x in c]
for b in range(27):
    hit(36, b, 120); hit(51 if b >= 16 else 42, b, 86); hit(51 if b >= 16 else 42, b + .5, 70)
    if b % 2: hit(38, b, 116)
    elif b % 4 == 2: hit(38, b + .5, 104)
for b in (0, 2, 6, 11, 16, 24): hit(49, b, 112)
for k in range(8): hit((38, 48, 47, 45)[k // 2], 14 + k / 4, 92 + 4 * k)
for k in range(12): hit((38, 50, 48, 47, 45, 41)[k // 2], 24 + k / 4, 88 + 3 * k)
[n(c, p, at(27), .35, 124) for c, p in ((0, 50), (1, 62), (3, 57), (3, 62), (2, 38))]; hit(49, 27, 124); hit(36, 27, 127)       # stops dead: the news
for t, p in ((9.47, 38), (9.77, 38), (10.03, 43)): n(2, p, t, .3, 118); n(6, p, t, .4, 120)                                      # Only. Martin. knows.
# the screen: a plucked bass and a lot of air
for k, p in enumerate((43, 47, 50, 47, 48, 52, 55, 52, 50, 54, 57, 54)): n(6, p, 11.05 + k * BEAT, .25, 92); n(9, 42, 11.05 + (k + .5) * BEAT, .1, 50)
# the last line, in peace
S = 15.7; [n(4, p, S - .02 + i * .035, 1.1, 78) for i, p in enumerate((55, 59, 62, 67))]
q = .36
for b, p, l in ((1, 67, .5), (1.5, 66, 1.5), (3, 67, .5), (3.5, 71, .75), (4.25, 69, .25), (4.5, 66, .5), (5, 67, 4)): n(5, p, S + b * q, l * q * .98, 104); n(5, p - 5 if p != 66 else 62, S + b * q, l * q * .9, 62)
for b, c in ((1.5, (57, 60, 62, 66)), (2.5, (57, 60, 62, 66)), (3.5, (57, 60, 62, 66)), (5, (55, 59, 62, 67)), (6, (55, 59, 62, 67)), (7, (55, 59, 62, 71))): [n(4, p, S + b * q + i * .02, .5, 74) for i, p in enumerate(c)]
n(6, 38, S + 1.5 * q, .9, 84); n(6, 43, S + 5 * q, 1.6, 88)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol, rev in ((0, 50, 120, 90), (1, 92, 84, 90), (2, 64, 116, 10), (3, 30, 70, 50), (4, 40, 112, 60), (5, 78, 108, 96), (6, 64, 118, 30), (9, 64, 112, 34)): [tr.append(mido.Message('control_change', channel=ch, control=c, value=v)) for c, v in ((10, pan), (7, vol), (91, rev))]
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768
tt = np.arange(L) / SR; g = np.ones(L)
for a, b, want in ((0, 9.3, .17), (9.3, 11, .10), (11, 15.65, .055), (15.65, END, .085)): i, j = int(a * SR), int(b * SR); g[i:j] = want / np.sqrt((x[i:j] ** 2).mean())
w = int(.02 * SR); g = np.convolve(np.pad(g, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= g[:, None]
band = lambda s, a, b: sosfilt(butter(2, [a, b], 'band', fs=SR, output='sos'), s)
def put(t, s, v, pan=.5): i = int(t * SR); k = min(len(s), L - i); x[i:i + k, 0] += s[:k] * v * (1 - pan) * 2; x[i:i + k, 1] += s[:k] * v * pan * 2
no = lambda d: R.standard_normal(int(d * SR)); ar = lambda d, a, r: np.minimum(np.arange(int(d * SR)) / SR / a, 1) * np.exp(-np.arange(int(d * SR)) / SR / r)
for t, d, v in ((.0, .7, .25), (.63, .7, .32), (1.3, 1.1, .2)): put(t, band(no(d), 500, 6000) * ar(d, .05, d / 3), v)                      # water
for f in list(range(102, 123)) + [204, 205, 206] + list(range(238, 244)): put(f / 30, band(no(.03), 1500, 7000) * ar(.03, .001, .008), .42)     # film in the gate
for f in (77, 86, 91, 98, 102, 162, 164, 199, 202, 215, 219): put(f / 30, band(no(.09), 1200, 9000) * ar(.09, .001, .02), .32)                 # shutter
for f in (72, 121, 243): d = .35; put(f / 30 - .3, band(no(d), 600, 7000) * np.linspace(0, 1, int(d * SR)) ** 3, .3)
hum = no(11 - 8.1); put(8.1, band(hum, 300, 1100) * (.5 + .5 * np.sin(2 * np.pi * 4.3 * np.arange(len(hum)) / SR)) * .5, .07)                    # the television mumbles
for i in range(27): put(11.4 + i * .044 + R.uniform(-.008, .008), band(no(.03), 1800, 6000) * ar(.03, .001, .006), .2 + .1 * R.random())         # keys
put(12.7, band(no(.05), 700, 4000) * ar(.05, .001, .012), .6)
tb = np.arange(int(1.2 * SR)) / SR
for f, t in ((1568, 12.85), (2093, 12.95)): put(t, np.sin(2 * np.pi * f * tb) * np.exp(-tb / .28), .07)
sea = no(END - 15.6); put(15.6, band(sea, 250, 2600) * (.55 + .45 * np.sin(2 * np.pi * .42 * np.arange(len(sea)) / SR + 1)) * np.minimum(np.arange(len(sea)) / SR / .3, 1), .055)
x = np.tanh(x * 1.25) * .93; x[-int(.5 * SR):] *= np.linspace(1, 0, int(.5 * SR))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
