"""Beethoven's Moonlight Sonata, 160 beats a minute: the slow first movement while the product is a secret, the last movement once work goes off. Its two hard chords after each
run are the switch. Written out here, played by FluidR3 GM (MIT) through fluidsynth; the lamp's hum, the crickets and the low hits are made from numbers.
Needs numpy, scipy, mido, fluidsynth, fluid-soundfont-gm.      python3 make.py FOLDER_WITH_SOUNDS OUT.wav      (switch-heavy.ogg, by rubberduck, and ui-click.ogg, by Kenney, both CC0)"""
import subprocess, sys, os, mido, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
BEAT, SR, END = .375, 48000, 87; N = int(END * BEAT * SR); R = np.random.default_rng(6)
PIANO, STR, TREM, BASS, CEL, BRASS, TIMP, SOFT = 0, 1, 2, 3, 4, 5, 6, 7
PROG = {PIANO: 0, STR: 48, TREM: 44, BASS: 38, CEL: 8, BRASS: 61, TIMP: 47, SOFT: 0}; ev = []
def n(ch, p, b, l, v): v = int(max(1, min(127, v))); ev.append((b * BEAT, ch, int(p), v, 1)); ev.append(((b + l) * BEAT, ch, int(p), 0, 0))
def hit(p, b, v): ev.append((b * BEAT, 9, p, int(max(1, min(127, v))), 1))
# ---- the first movement, three notes on one and a half beats
SLOW = [((56, 61, 64), (37, 49)), ((56, 61, 64), (35, 47)), ((57, 61, 64), (33, 45)), ((57, 62, 66), (30, 42)), ((56, 60, 66), (32, 44))]
def slow(b0, bars, v, ch=SOFT, bass=True, up=0):
    b = b0
    for i, long in bars:
        c, low = SLOW[i]
        for k in range(int(long * 2)): n(ch, c[k % 3] + up, b + k * .5, 1.6, v * (1.08 if k % 3 == 0 else .92))
        if bass: [n(ch, p, b, long, v * 1.12) for p in low]; n(STR, low[1], b, long, v * .55)
        b += long
slow(0, [(0, 6), (1, 5), (2, 3), (3, 3), (4, 4.4)], 72)
for b in (4, 7.5, 11, 14, 17): n(TIMP, 37, b, 1, 62)
for k, b in enumerate((9.5, 12, 14.5, 17)): n(STR, 68 + (0, 1, 2, 4)[k], b, 2.4, 54 + 5 * k)
# ---- the last movement: up the chord, and two blows
def run(b0, long, chord, ends, v=100, drums=1, top=0):
    tones = sorted(p + 12 * o for p in chord for o in range(-1, 7)); lo = min(i for i, p in enumerate(tones) if p >= 44); m = int(round(long * 4)); up = 12; seq = []
    for k in range(m): j = k % (2 * up); seq.append(tones[lo + (j if j <= up else 2 * up - j) + (k // (2 * up)) * 2])
    for k, p in enumerate(seq): g = k / m; n(PIANO, p, b0 + k / 4, .32, v * (.74 + .3 * g) * (1.1 if k % 4 == 0 else .95)); n(TREM, p, b0 + k / 4, .3, v * (.4 + .3 * g))
    root = chord[0]; low = root - 12 if root > 44 else root
    for k in range(int(long * 2)): n(BASS, low - (0 if k % 2 == 0 else 0), b0 + k / 2, .4, 112 if k % 2 == 0 else 86); n(PIANO, low + (12 if k % 2 else 0), b0 + k / 2, .4, 88)
    if drums:
        for k in range(int(long)): hit(36, b0 + k, 116); hit(42, b0 + k + .5, 70); [hit(42, b0 + k + x, 44) for x in (.25, .75)]; (hit(38, b0 + k, 92) if k % 2 else None)
        for k in range(4): hit(38, b0 + long - 1 + k / 4, 50 + 16 * k)
    for i, e in enumerate(ends):
        high = [p for p in tones if 66 <= p + top <= 84][-4:]
        for p in high: n(PIANO, p, e, .3, 124); n(BRASS, p - 12, e, .28, 112); n(STR, p, e, .3, 116)
        n(TIMP, low, e, .4, 122); n(BASS, low, e, .35, 124); n(PIANO, low, e, .3, 122); hit(36, e, 126); hit(38, e, 122); hit(49, e, 92 if i else 74)
Cm, G7, C7, Fm, Dn, A7 = (37, 40, 44), (36, 39, 42, 44), (37, 41, 44, 47), (42, 45, 49), (38, 42, 45), (45, 49, 52, 43)
run(29, 3, Cm, (32, 32.5)); run(33, 3, G7, (36, 36.5)); run(37, 3, C7, (40, 40.5)); run(41, 5, Fm, (46, 46.5), 104); run(47, 4.5, Dn, (51.5, 52), 106); run(53, 2.5, G7, (55.5, 56), 110); run(57.5, 2.5, Cm, (60, 60.5), 112)
# ---- night: the first movement again, on a celesta, for the one who is still in
slow(62, [(0, 3), (2, 2.8)], 60, CEL, False, 12); n(STR, 49, 62, 5.6, 46); n(STR, 44, 62, 5.6, 42)
n(CEL, 80, 68.3, 1.4, 62); n(CEL, 76, 68.8, 1.4, 56); n(CEL, 73, 69.3, 2, 50)
# ---- the product, in major, and the name
Cj, Gj, Fj = (37, 41, 44), (44, 48, 51), (42, 46, 49)
run(70, 1.5, Cj, (71.5, 72, 72.5), 98); run(73, 2, Gj, (75,), 104)
for b0, c in ((75.05, Cj), (77, Fj), (78.5, Gj)):
    d = {75.05: 1.95, 77: 1.5, 78.5: 1.5}[b0]; [n(STR, p + o, b0, d, 96) for p in c for o in (24, 12)]; n(BASS, c[0], b0, d, 100)
    for k in range(int(d * 4)): t = sorted(p + 12 * o for p in c for o in (2, 3)); n(PIANO, t[(0, 2, 1, 3, 2, 4, 3, 5)[k % 8]], b0 + k / 4, .4, 96 + (10 if k % 4 == 0 else 0))
    for k in range(int(d)): hit(36, int(b0 + .5) + k, 108); hit(38, int(b0 + .5) + k + .5, 74)
[n(ch, p, 80, .4, 122) for ch, p in ((PIANO, 61), (PIANO, 65), (PIANO, 68), (PIANO, 73), (PIANO, 37), (TIMP, 37), (BASS, 37), (STR, 73), (BRASS, 61))]; hit(49, 80, 80); hit(36, 80, 124)
slow(80.6, [(0, 1.4)], 40, CEL, False, 12)
for k, p in enumerate((85, 89, 92, 97)): n(CEL, p, 84.9 + k * .25, 1.6, 74)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000))
for ch, p in PROG.items(): tr.append(mido.Message('program_change', channel=ch, program=p))
for ch, pan, vol in ((PIANO, 60, 118), (STR, 74, 88), (TREM, 46, 74), (BASS, 64, 92), (CEL, 70, 118), (BRASS, 78, 96), (TIMP, 64, 118), (SOFT, 60, 124), (9, 64, 98)): tr.append(mido.Message('control_change', channel=ch, control=10, value=pan)); tr.append(mido.Message('control_change', channel=ch, control=7, value=vol))
now = 0
for t, ch, p, v, on in sorted(ev, key=lambda x: (x[0], x[4])): k = max(now, round(max(0, t) * 1920)); tr.append(mido.Message('note_on' if on else 'note_off', channel=ch, note=p, velocity=v if on else 0, time=k - now)); now = k
out = sys.argv[2]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.4', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True)
_, x = wavfile.read(out); x = np.pad(x, ((0, max(0, N - len(x))), (0, 0)))[:N].astype(float) / 32768
at = lambda b: int(b * BEAT * SR); env = np.ones(N)
for a, b, want in ((0, 21.9, .055), (21.9, 29, 0), (29, 33, .15), (33, 37, .15), (37, 41, .15), (41, 47, .16), (47, 53, .165), (53, 57.5, .17), (57.5, 62, .17), (62, 67.75, .05), (67.75, 70, .035), (70, 75, .15), (75, 80.5, .17), (80.5, 84.5, .03), (84.5, 87, .06)):
    g = want / max(np.sqrt((x[at(a):at(b)] ** 2).mean()), 1e-4); print(a, round(g, 2), end='  '); env[at(a):at(b)] = min(g, 9)
w = int(.02 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w][:N]; x *= env[:, None]
# ---- the clicks: all of them the same switch, with a low blow under the big ones. And what is left when it is quiet.
T = lambda s: np.arange(int(s * SR)) / SR
def load(p): return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f"{sys.argv[1]}/{p}.ogg", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
click, tick = load("switch-heavy"), load("ui-click"); click /= np.abs(click).max(); tick /= np.abs(tick).max()
def put(a, b, v): k = at(b); a = a[:max(0, N - k)]; x[k:k + len(a)] += a[:, None] * v
low = lambda s=.9, f=46: np.sin(2 * np.pi * (f * T(s) + 26 * (1 - np.exp(-T(s) * 22)) / 22)) * np.exp(-T(s) * 5)
def hum(s): t = T(s); return (sum(np.sin(2 * np.pi * 100 * k * t + k) / k for k in (1, 2, 3, 5, 7)) * .5 + R.normal(size=len(t)) * .12) * np.minimum(1, t * 30) * np.minimum(1, (s - t) * 200)
def crickets(s): t = T(s); a = np.sin(2 * np.pi * 4350 * t) * (np.sin(2 * np.pi * 31 * t) > 0) * ((t * 1.45) % 1 < .42) + .6 * np.sin(2 * np.pi * 3900 * t) * (np.sin(2 * np.pi * 27 * t) > .1) * ((t * 1.13 + .4) % 1 < .36); return sosfilt(butter(2, [2500, 7000], "band", fs=SR, output="sos"), a) * np.minimum(1, t * 3) * np.minimum(1, (s - t) * 5)
for b in (4, 7.5, 11, 14, 17): put(low(1.6, 34), b, .20)
put(low(2.4, 30) * np.minimum(1, T(2.4) * 1), 20, .16)
for b, v in ((21.95, .9), (28.5, .9), (32, .55), (34.75, .5), (36.5, .55), (40, .55), (46, .5), (51.5, .5), (55.5, .6), (60, .6), (67.8, .75), (71.5, .4), (72, .4), (72.5, .4), (80, .7), (84, .85)): put(click, b - .02, v)
for b in (32, 36.5, 40, 46, 51.5, 55.5, 60, 80): put(low(.8, 40), b, .38)
put(hum(6.5 * BEAT), 22, .030); put(hum(3 * BEAT), 84.03, .030)
put(crickets(7.6 * BEAT), 62.2, .035); put(crickets(3.4 * BEAT), 80.5, .035); put(crickets(1.3 * BEAT), 60.8, .03)
for k in range(16): put(tick, 29 + k * .18, .10)
for i in range(10): put(tick, 37 + i * .3, .22)
x = np.tanh(x * 1.25) * .9; x[-at(.5):] *= np.linspace(1, 0, at(.5))[:, None]; wavfile.write(out, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); print()
