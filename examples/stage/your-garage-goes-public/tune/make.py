"""The Toreador's song from Bizet's Carmen (1875) at 174 beats a minute, because it is a bull market. A harpsichord in 1602, then a dance band in which every thing in the garage plays
two beats of the tune on an instrument of its own, a step higher for every price the horse reaches, nothing at all for the box of cables. Written out here, played by FluidR3 GM (MIT)
through fluidsynth. Bells, cash register, neigh, shutter and pops are made from numbers.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav"""
import os, subprocess, sys, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = 60 / 174, 48000, 113; N = int(END * BEAT * SR); R = np.random.default_rng(3)
LEAD, HARP, BASS, PIZZ, BSN, STR, BRASS, GLOCK, SAW, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10
PROG = {LEAD: 56, HARP: 6, BASS: 38, PIZZ: 45, BSN: 70, STR: 48, BRASS: 61, GLOCK: 9, SAW: 81, TIMP: 47, 11: 21, 12: 58}; ev, pc = [], []
def n(ch, p, b, l, v): v = int(max(1, min(127, v))); ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
def voice(b, p): pc.append((max(0, b * BEAT - .01), LEAD, p))
# ---- the tune: note, beats. Sixteen beats, and another end
SONG = [(72, 1), (74, .75), (72, .25), (69, 1), (69, 1), (69, .75), (67, .25), (69, .75), (70, .25), (69, 2), (70, 1), (67, .75), (72, .25), (69, 2), (65, 1), (62, .75), (67, .25), (60, 2)]
CLOSE = [(70, 1), (67, .75), (72, .25), (69, 2), (74, .5), (72, .5), (70, .5), (67, .5), (65, 2)]
F_, C7, BB, GM = (53, 57, 60), (52, 58, 60), (53, 58, 62), (55, 58, 62); CH = [F_, F_, F_, F_, C7, F_, BB, C7]; CHC = [C7, F_, C7, F_]
def tune(b0, voices, up=0, start=0, upto=16, speed=1, song=SONG, tight=.88):
    b = 0
    for p, l in song:
        if start <= b < upto:
            for ch, o, v in voices: n(ch, p + up + o, b0 + (b - start) * speed, l * speed * tight, v * (1.06 if l >= 1 else .96))
        b += l
def band(b0, beats, up=0, start=0, chords=CH, v=1, kick=True, pump=True):   # bass that jumps, chords on the off beats
    for k in range(int(beats * 2)):
        c = chords[int((k / 2 + start) // 2) % len(chords)]; r = c[0] - 24 if c[0] > 50 else c[0] - 12; r = {52: 24, 53: 29}.get(c[0], c[0] - 24) if c is not BB else 34
        n(BASS, r + up + 12 * (k % 2), b0 + k / 2, .42, 104 * v)
        if pump and k % 2: [n(PIZZ, p + up + 12, b0 + k / 2, .3, 84 * v) for p in c]; [n(STR, p + up, b0 + k / 2, .36, 66 * v) for p in c]
def drums(b0, beats, v=1, snare=True, hats=True):
    for k in range(int(round(beats))):
        hit(36, b0 + k, 118 * v); (hit(38, b0 + k, 96 * v), hit(39, b0 + k, 74 * v)) if snare and k % 2 else None
        if hats: hit(46, b0 + k + .5, 78 * v); [hit(42, b0 + k + x, 46 * v) for x in (0, .25, .75)]
def roll(b0, beats, a=40, z=112): m = int(beats * 4); [hit(38, b0 + k / 4, a + (z - a) * k / m) for k in range(m)]
def blow(b, chord, l=.5, v=118): [(n(BRASS, p, b, l, v), n(STR, p + 12, b, l, v * .8)) for p in chord]; n(TIMP, chord[0] - 12, b, .6, v); hit(49, b, 100); hit(36, b, 124)

# 0 1602: harpsichord, slowly, as in a painting
tune(0, [(HARP, 0, 104), (HARP, -12, 80)], upto=4, speed=2); [n(HARP, p, b, 1.8, 70) for b, c in ((0, F_), (2, F_), (4, F_), (6, C7)) for p in c]; [hit(75, k, 50) for k in range(8)]
# 8 the years: a ratchet that runs, a drum that comes, one hit when it stops
roll(8, 2.5, 18, 92); [n(STR, 48 + k, 8 + k * .21, .22, 40 + k * 5) for k in range(12)]; blow(10.65, (53, 60, 65, 69))
# 12 you, have a, garage
blow(12, (53, 57, 60)); blow(14, (52, 58, 60)); blow(16, (53, 60, 65, 69)); [hit(36, b, 110) for b in (13, 15, 17)]; [hit(39, b, 90) for b in (13, 15, 17)]; [hit(42, 12 + k / 2, 60) for k in range(12)]; roll(18, 2, 40, 116)
# 20 eight things, two beats each: everybody plays a piece of the same tune
VOICES = [(81, 0, 96), (80, 0, 90), (13, 12, 122), (87, 0, 92), (56, 0, 112), (71, 0, 118), (75, 12, 116), (66, 0, 116)]   # boombox, TV, clock, phone, football, camera, gnome, lamp
for i, (p, o, v) in enumerate(VOICES): voice(20 + 2 * i, p); tune(20 + 2 * i, [(LEAD, o, v), (LEAD, o - 12, v * .7)], start=2 * i, upto=2 * i + 2)
band(20, 16); drums(20, 16); hit(49, 20, 110)
# 36 the board: everybody at once
voice(36, 56); tune(36, [(LEAD, 0, 112), (BRASS, 0, 108), (GLOCK, 12, 90), (SAW, 0, 60)], upto=8); band(36, 8, v=1.05); drums(36, 8, 1.05); hit(49, 36, 112); hit(49, 40, 104); roll(43, 1, 50, 110)
# 44 the product: lighter
tune(44, [(PIZZ, 12, 118), (GLOCK, 12, 84), (12, 0, 74)], start=8, upto=16); tune(52, [(PIZZ, 12, 118), (GLOCK, 12, 84)], upto=2); band(44, 10, start=8, v=.86); drums(44, 10, .82, hats=True); [n(SAW, (65, 69, 72, 77)[k % 4] - (k // 8 % 2), 44 + k / 4, .2, 34) for k in range(40)]
# 54 the bell
[hit(36, b, 104) for b in (54, 55)]; roll(54.5, 1.5, 40, 118)
# 56 the horse: the first four notes, higher for every price
voice(56, 56)
for i, (up, l) in enumerate(((0, 2), (0, 2), (2, 2), (4, 2), (7, 3))):
    b = 56 + 2 * i; s = 2 * (i % 2) if i < 2 else 0; tune(b, [(LEAD, up and up or 0, 112), (BRASS, up - 12, 90 + 6 * i)] + ([(GLOCK, up + 12, 90), (STR, up + 12, 96)] if i > 1 else []), start=s, upto=s + 2); band(b, l, up, v=.94 + .04 * i); drums(b, l, .9 + .05 * i); hit(49, b, 92 + 5 * i)
[n(LEAD, p, 66 + k / 4, .24, 108) for k, p in enumerate((79, 81, 83, 84))]; roll(66, 1, 60, 120)
# 67 bull market, in C, as loud as it gets
for b, c in ((67, (55, 60, 64, 67)), (68, (57, 60, 65, 69)), (69, (55, 59, 65, 71)), (69.5, (60, 64, 67, 72))): blow(b, c, .8 if b < 69 else .42, 122)
tune(67, [(LEAD, 7, 118), (LEAD, -5, 100)], upto=2); [n(LEAD, 84, 69.5, .4, 118)]; drums(67, 3, 1, hats=False)
# 70 it's a horse
n(BSN, 48, 70.5, .4, 116); n(BSN, 43, 71, .7, 116); [hit(p, 71.55 + k / 8, 84) for k, p in enumerate((76, 77, 76))]
# 72 everybody writes: a marimba, more and more of it, faster and faster
voice(72, 12); tune(72, [(LEAD, 0, 118)], upto=8); tune(80, [(LEAD, 0, 120), (PIZZ, 0, 100), (GLOCK, 12, 80)], up=2, upto=2); band(72, 8, v=.8, pump=False); band(80, 2, 2, v=.95); drums(72, 4, .7, snare=False); drums(76, 6, .95); roll(80, 2, 50, 118)
# 82 sell, sell, sell, sell
voice(82, 56)
for i, (up, c) in enumerate(((0, (53, 57, 60)), (1, (54, 58, 61)), (2, (55, 59, 62)), (3, (56, 60, 63)))): blow(82 + i, tuple(p + 3 for p in c), .7, 112 + 4 * i); [n(LEAD, 75 + up + o, 82 + i + x, .22, 112) for x, o in ((0, 0), (.25, 2), (.5, 0), (.75, -3))]; [hit(36, 82 + i + x, 112) for x in (0, .5)]; [hit(38, 82 + i + k / 4, 70 + i * 12) for k in range(4)]
# 86 the box of cables: nobody plays. One bassoon, once
[n(BSN, p - 24, 87.2 + b, l, 84) for p, b, l in ((72, 0, .9), (74, 1, .7), (72, 1.75, .25), (69, 2, 1.6))]; n(BSN, 41, 90.7, 1.6, 96); n(BSN, 48, 92.7, .4, 70); n(BSN, 41, 93.4, .4, 70)
roll(95, 1, 30, 116)
# 96 the name: the band again, and the end of the song
voice(96, 56); tune(96, [(LEAD, 0, 116), (BRASS, 0, 110), (GLOCK, 12, 88), (STR, 12, 84)], song=CLOSE, upto=8, tight=.9); band(96, 6, chords=CHC, v=1.05); drums(96, 6, 1.05); hit(49, 96, 116); blow(102, (53, 60, 65, 69), 1.2, 122)
# 104 sold: on tiptoe, and two notes for the aunt
tune(104.0, [(PIZZ, 0, 108), (BSN, -24, 84)], start=0, upto=4); band(104, 5, v=.7, pump=False); [hit(42, 104 + k / 2, 50) for k in range(10)]
n(BSN, 48, 107.7, .8, 100); blow(109.2, (52, 58, 60, 67), .35, 112); blow(110.2, (53, 60, 65, 69, 77), 1.5, 122)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((LEAD, 60, 116), (HARP, 60, 116), (BASS, 64, 104), (PIZZ, 82, 104), (BSN, 54, 118), (STR, 74, 82), (BRASS, 42, 92), (GLOCK, 88, 80), (SAW, 96, 60), (TIMP, 64, 104), (12, 40, 80), (9, 64, 100)):
    tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted([*ev, *((t, ch, p, 0, 2) for t, ch, p in pc)], key=lambda x: (x[0], x[4] == 1, x[4])):
    k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('program_change', channel=ch, program=p, time=k - now) if on == 2 else mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
o = sys.argv[1]; m.save(o + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', o, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), o + '.mid'], check=True)
_, x = wavfile.read(o); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float) / 32768
at = lambda b: int(b * BEAT * SR); env = np.ones(N)
for a, b, want in ((0, 8, .10), (8, 12, .13), (12, 20, .14), (20, 36, .15), (36, 44, .165), (44, 54, .13), (54, 56, .12), (56, 67, .155), (67, 70, .18), (70, 72, .07), (72, 82, .14), (82, 86, .17), (86, 95, .055), (95, 104, .165), (104, 109, .10), (109, 113, .15)):
    g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); print(a, round(g, 2), end='  '); env[at(a):at(b)] = min(g, 7)
w = int(.02 * SR); x *= np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N][:, None]
x[at(86) - int(.012 * SR):at(86) + int(.35 * SR)] *= np.linspace(1, 0, int(.362 * SR))[:len(x[at(86) - int(.012 * SR):at(86) + int(.35 * SR)]), None] ** 5 if True else 1
# ---- what is seen is heard
T = lambda s: np.arange(int(s * SR)) / SR; F = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), a)
def put(a, b, v, pan=0): k = at(b); a = a[:max(0, N - k)]; x[k:k + len(a), 0] += a * v * (1 - max(0, pan)); x[k:k + len(a), 1] += a * v * (1 + min(0, pan))
low = lambda f=62, s=.35: np.sin(2 * np.pi * (f * T(s) + f * 1.1 * (1 - np.exp(-T(s) * 35)) / 35)) * np.exp(-T(s) * 10)
def bell(f=520, s=1.4, k=3.2): t = T(s); return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k * d) for r, a, d in ((1, .5, 1), (2.01, .35, 1.4), (2.76, .3, 1.9), (5.4, .2, 3.4), (8.9, .12, 6)))
click = lambda f=2600, s=.03: F(R.standard_normal(int(s * SR)), f * .6, f * 1.5) * np.exp(-T(s) * 160)
def pop(f, s=.09): t = T(s); return np.sin(2 * np.pi * (f * t + f * .9 * t * t / s)) * np.exp(-t * 32)
def noise(s, lo, hi): return F(R.standard_normal(int(s * SR)), lo, hi)
def neigh(s=1.15): t = T(s); f = (900 - 420 * (t / s) ** 1.4) * (1 + .11 * np.sin(2 * np.pi * (11 + 3 * t) * t) * np.minimum(1, t * 6)); p = 2 * np.pi * np.cumsum(f) / SR; a = sum(np.sin(p * h) / h ** .8 for h in range(1, 9)); a = F(a, 700, 4200) + .25 * noise(s, 1500, 5000)[:len(t)]; return a / np.abs(a).max() * np.minimum(1, t * 25) * np.minimum(1, (s - t) * 4) ** 1.4
def register(): a = np.zeros(int(1.5 * SR)); k = lambda s: int(s * SR); a[:k(.03)] += click(1800) * 3; a[k(.07):k(.10)] += click(1200) * 3; b = bell(1950, 1.2, 4); a[k(.13):k(.13) + len(b)] += b * .8; d = noise(.16, 300, 1600) * np.exp(-T(.16) * 14); a[k(.16):k(.16) + len(d)] += d * 1.2; return a
sea = noise(8 * BEAT, 120, 700) * (.55 + .45 * np.sin(2 * np.pi * T(8 * BEAT) * .55)); put(sea * np.minimum(1, (8 * BEAT - T(8 * BEAT)) * 5), 0, .05)
for k in range(4): put(low(90, .2), k / 2, .4); put(noise(.08, 300, 2400) * np.exp(-T(.08) * 50), k / 2, .6)   # the year is stamped
b, d = 8, .20
while b < 10.6: put(click(2300, .02), b, .42, .3 * (-1) ** int(b * 9)); b += d; d = max(.055, d * .93) if b < 9.9 else d * 1.35
sh = noise(1.7 * BEAT, 160, 1800) * (.35 + .65 * np.abs(np.sin(np.pi * T(1.7 * BEAT) * 19)) ** 3); put(sh * np.minimum(1, T(1.7 * BEAT) * 12), 17.6, .28); put(low(80, .3), 19.3, .5); put(noise(.12, 200, 2500) * np.exp(-T(.12) * 30), 19.3, .5)
for i in range(8): put(low(58, .22), 20 + 2 * i, .30); put(noise(.2, 900, 5000) * np.sin(np.pi * T(.2) / .2) ** 2, 21.75 + 2 * i, .06)
for k in range(12): put(pop(500 + 60 * k), 36 + k * .11 * .9, .16, (-1) ** k * .5)
for k in range(14): put(click(3000, .02), 40 + k / 4, .34, (-1) ** k * .4)
for k in range(8): put(pop(620 + 45 * k), 44.7 + k * .18, .14, .3)
for k in range(5): put(bell(740, .9, 5), 54 + k * .4, .26, (-1) ** k * .2)
for i in range(3): put(pop(300 + 160 * i, .16), 60 + 2 * i, .34); put(low(70, .3), 60 + 2 * i, .4)
put(neigh(), 70.05, .30)
for k in range(5): put(pop(520 + 70 * (k % 3)), 72 + k / 1.5, .30, -.3)
put(pop(260, .14), 75.35, .42, .5)
for k in range(36): put(pop(500 + 80 * (k * 7 % 5), .06), 77 + 4.4 * ((k + 1) / 36) ** (1 / 1.7), .17, (-1) ** k * .5)
hum = sum(np.sin(2 * np.pi * f * T(8.8 * BEAT)) / f for f in (50, 100, 150)) * 60; put(hum * np.minimum(1, T(8.8 * BEAT) * 3) * np.minimum(1, (8.8 * BEAT - T(8.8 * BEAT)) * 4), 86.6, .006)
put(low(70, .3), 86.8, .45); put(noise(.18, 250, 1800) * np.exp(-T(.18) * 22), 86.8, .3)                    # the box is put down
put(bell(2300, .5, 8), 88.7, .10)
put(noise(.10, 200, 1400) * np.exp(-T(.10) * 45), 104.15, 1.0); put(low(120, .16), 104.15, .9); put(register(), 105.25, .30)
fade = int(.6 * SR); x[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 1.5
x = np.tanh(x * 1.7) / 1.7; x *= .72 / np.abs(x).max(); wavfile.write(o, SR, (x * 32767).astype(np.int16)); print("\n", round(20 * np.log10(np.abs(x).max()), 1))
