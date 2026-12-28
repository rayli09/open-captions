"""The scene by the lake from Swan Lake (Pyotr Ilyich Tchaikovsky, 1876) as a guessing game, 172 beats a minute: four bars for each desk, led by another instrument each time
and a step higher, over fast broken drums. The drums hold their breath for the real password. Olga gets a music box, then the whole orchestra in major. Clicks, chips and stamps are
put where they are seen. Played by FluidR3 GM through fluidsynth. Needs mido, numpy, fluidsynth, fluid-soundfont-gm.

    python3 make.py OUT.wav
"""
import subprocess, sys, tempfile, os, wave
import mido, numpy as np
B = 60 / 172; SR = 48000
OBOE, BASS, CLAR, CEL, TUBA, BOX, STR, BRASS, HARP, PIZZ, PICC, TIMP = 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12
PROGRAMS = {OBOE: 68, BASS: 38, CLAR: 21, CEL: 8, TUBA: 58, BOX: 10, STR: 48, BRASS: 61, HARP: 46, PIZZ: 45, PICC: 72, TIMP: 47}
PAN = {OBOE: 60, BASS: 64, CLAR: 74, CEL: 50, TUBA: 64, BOX: 64, STR: 40, BRASS: 88, HARP: 84, PIZZ: 40, PICC: 80, TIMP: 64}
ev = []
def n(ch, p, b, d, v): ev.append((b * B, 1, ch, int(p), min(127, int(v)))); ev.append(((b + d) * B, 0, ch, int(p), 0))
def hit(p, b, v): n(9, p, b, .2, v)
# a minor, four bars of four: beat, step above a, length
MINOR = dict(e=7, a=0, b=2, c=3, d=5, f=-4, E=19 - 12)
TUNE = [(0, 7, 2), (2, 0, .5), (2.5, 2, .5), (3, 3, .5), (3.5, 5, .5), (4, 7, 1.5), (5.5, 3, .5), (6, 7, 1.5), (7.5, 3, .5), (8, 7, 1.5), (9.5, 0, .5), (10, 3, .5), (10.5, 0, .5), (11, -4, .5), (11.5, 3, .5), (12, 0, 3)]
MAJ = {3: 4, -4: -3}
def tune(at, chans, up=0, major=False, first=0, last=16, short=.92):
    for b, p, d in TUNE:
        if first <= b < last:
            q = MAJ.get(p, p) if major else p
            for ch, o, v in chans: n(ch, 69 + q + up + o, at + b - first, d * short, v + (6 if b % 4 == 0 else 0))
CHORD = [(-12, (0, 3, 7)), (-12, (0, 3, 7)), (-16, (-4, 0, 3)), (-12, (0, 3, 7))]; MCHORD = [(-12, (0, 4, 7)), (-12, (0, 4, 7)), (-15, (-3, 1, 4)), (-12, (0, 4, 7))]
def band(at, beats, up=0, level=1.0, major=False, chop=PIZZ, drums=2, start=0):
    for k in range(int(beats)):
        t = at + k; root, ch = (MCHORD if major else CHORD)[((k + start) // 4) % 4]; r = 45 + 12 + root + up; q = (k + start) % 4
        for h, v in ((0, 118), (.5, 78)): n(BASS, r - 12 + (12 if h else 0), t + h, .4, v * level)
        for p in ch: n(chop, 57 + p + up + 12, t + .5, .28, 74 * level)
        if drums:
            hit(42, t, 62 * level); hit(42, t + .5, 78 * level); hit(42, t + .25, 30 * level); hit(42, t + .75, 34 * level)
            if q == 0: hit(36, t, 122 * level)
            if q == 2: hit(36, t + .5, 118 * level); hit(38, t + .75, 34 * level)
            if q in (1, 3): hit(38, t, 112 * level); hit(40, t, 60 * level)
            if q == 1 and drums > 1: hit(38, t + .75, 40 * level); hit(36, t + .5, 80 * level)
def stab(b, up=0, major=False, v=120, d=.45):
    for p in (0, 4 if major else 3, 7, 12): n(BRASS, 57 + p + up, b, d, v); n(STR, 69 + p + up, b, d, v - 16)
    n(TUBA, 33 + up, b, d, v); n(TIMP, 45 + up, b, .5, v); hit(36, b, 126); hit(49, b, 104)
# four beats of nothing but the question
for i in range(5): stab(i / 2, 0, False, 96 + 5 * i, .22)
for i in range(8): n(PIZZ, 57 + (0, 7, 3, 7)[i % 4], i / 2, .3, 86 + 3 * i); n(BASS, 33, i / 2, .3, 84 + 3 * i); hit(42, i / 2, 60 + 5 * i)
hit(49, 0, 96); hit(36, 0, 120); hit(36, 1.4, 118); [hit(38, 3 + i / 4, 60 + 14 * i) for i in range(4)]
LEAD = [((OBOE, 0, 124), (STR, -12, 72)), ((CLAR, 0, 116), (PICC, 12, 70)), ((CEL, 12, 127), (HARP, 0, 104), (BOX, 12, 90)), ((TUBA, -24, 127), (BRASS, -12, 104), (PIZZ, 0, 96)), ((BOX, 12, 127), (CEL, 0, 104))]
for i, lead in enumerate(LEAD):
    at, up = 4 + 16 * i, (0, 1, 2, 3, 5)[i]; olga = i == 4
    tune(at, lead, up, last=12); band(at, 10, up, .62 if olga else .92 + .04 * i, drums=1 if olga else 2)
    for k in range(10): n(PIZZ, 69 + up + (0, 3, 7, 12, 15)[k % 5], at + 10 + k * .16, .15, 84 + 3 * k); hit(37, at + 10 + k * .16, 62 + 4 * k)     # ten guesses
    n(BASS, 33 + up, at + 10, 1.8, 96); [hit(38, at + 11.5 + k / 8, 40 + 16 * k) for k in range(4)]
    hit(36, at + 12, 122); n(TIMP, 45 + up, at + 12, .8, 118)                                                                                        # the truth
    if not olga: stab(at + 13, up); tune(at + 14, lead, up + 0, first=12, last=16, short=.5) if 0 else None; [n(STR, 69 + up + p, at + 14.5 + k * .25, .22, 92) for k, p in enumerate((0, 2, 3, 5, 7, 8))]; [hit(38, at + 15 + k / 4, 62 + 12 * k) for k in range(4)]
# Olga: it has no idea, in major
o = 4 + 64; [n(CEL, 69 + 5 + p, o + 13 + k * .25, .5, 110) for k, p in enumerate((0, 4, 7, 12, 16, 19))]; stab(o + 16, 5, True, 124); tune(o + 16, ((STR, 0, 116), (STR, 12, 96), (BRASS, -12, 100)), 5, True, last=4); band(o + 16, 4, 5, 1, True)
# the score: four stabs, and a bell
S = 88; [stab(S + i * .5, 0, False, 104 + 5 * i, .3) for i in range(4)]; [n(CEL, 81 + p, S + 2, 1.6, 112) for p in (0, 4, 7)]; band(S + 3, 3, 0, .7, True, drums=1); [hit(38, S + 6 + k / 4, 54 + 16 * k) for k in range(4)]
# the product: strings, then Keith
A = 95; tune(A, ((PIZZ, 0, 118), (HARP, 12, 84), (CEL, 0, 90)), 0, True, last=9, short=.6); band(A, 9, 0, .85, True); hit(49, A, 96)
[n(TUBA, 45 - k, A + 9.7 + k * .55, .5, 122) for k in range(3)]; n(TUBA, 40, A + 11.35, 1.2, 126); band(A + 12, 3, 0, .8, True, drums=1); [hit(38, A + 14 + k / 4, 60 + 14 * k) for k in range(4)]
# the name
Z = 110; stab(Z, 0, True, 126); tune(Z, ((STR, 0, 118), (STR, 12, 104), (BRASS, 0, 108), (PICC, 12, 84), (OBOE, 0, 96)), 0, True, last=4); band(Z, 4, 0, 1.08, True)
n(BASS, 33, Z + 4, .5, 100); [n(BOX, 81 + p, Z + 4 + k * .5, .8, 108) for k, p in enumerate((7, 4, 7, 4))]; stab(Z + 7, 0, True, 118, .5)

mid = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mid.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=500000))
for ch, p in PROGRAMS.items(): tr.append(mido.Message("program_change", channel=ch, program=p)); tr.append(mido.Message("control_change", channel=ch, control=10, value=PAN[ch]))
now = 0
for t, kind, ch, p, v in sorted(ev, key=lambda e: (e[0], e[1])):
    tick = round(t * 960); d = tick - now; now = tick; tr.append(mido.Message("note_on", channel=ch, note=max(0, p), velocity=v if kind else 0, time=d))
with tempfile.TemporaryDirectory() as where:
    m = os.path.join(where, "t.mid"); mid.save(m); w = os.path.join(where, "t.wav")
    subprocess.run(["fluidsynth", "-ni", "-g", ".6", "-r", str(SR), "-F", w, "/usr/share/sounds/sf2/FluidR3_GM.sf2", m], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    f = wave.open(w); x = np.frombuffer(f.readframes(f.getnframes()), np.int16).reshape(-1, 2) / 32768
L = int(119.5 * B * SR); y = np.zeros((L, 2)); y[:min(L, len(x))] = x[:L]; y /= np.abs(y).max(); R = np.random.default_rng(4)
def put(s, b, v, pan=0): i = int(b * B * SR); s = s[:max(0, L - i)]; y[i:i + len(s), 0] += s * v * (1 - max(0, pan)); y[i:i + len(s), 1] += s * v * (1 + min(0, pan))
T = lambda s: np.arange(int(s * SR)) / SR
def tone(a, b, s): t = T(s); return np.sin(2 * np.pi * np.cumsum(a * (b / a) ** (t / s)) / SR) * np.exp(-t * 5 / s)
def click(s=.02): t = T(s); return np.diff(R.standard_normal(len(t) + 1)) * .4 * np.exp(-t * 260)
def shutter(): z = np.zeros(int(.09 * SR)); a = click(.03); z[:len(a)] += a; z[int(.045 * SR):int(.045 * SR) + len(a)] += a * .8; return z
for i in range(5):
    at = 4 + 16 * i
    for k in range(3): put(shutter(), at + 4 + 2 * k, .5); put(tone(1500, 1900, .06), at + 4.2 + 2 * k, .10, .3); put(tone(300, 640 + 90 * k, .09), at + 4.5 + 2 * k, .34, .4)      # the picture, the corners, the chip
    put(tone(150, 44, .3), at + 13, .5)
    if i < 4: put(click(.05), at + 13, .6)
for k in range(5): put(shutter(), k * .5, .5)
for k in range(12): put(click(), A + 6.6 + k * .2, .34, .3)
put(tone(420, 110, .35), A + 9.7, .3, .3); put(tone(500, 900, .08), Z + 4.1, .3, .3)
fade = int(.5 * SR); y[-fade:] *= np.linspace(1, 0, fade)[:, None]; y = np.tanh(y * 1.7) / 1.7; y *= .8 / np.abs(y).max()
f = wave.open(sys.argv[1], "wb"); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((y * 32767).astype(np.int16).tobytes())
