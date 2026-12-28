"""The tune of "Twinkle, twinkle" (Ah! vous dirai-je, maman, about 1761) at 164 beats a minute, one phrase for each voice, each played as that voice would.
Written out here, played by FluidR3 GM (MIT) through fluidsynth. Needs mido, numpy, scipy, fluidsynth, fluid-soundfont-gm.      python3 make.py OUT.wav
"""
import subprocess, sys, os
import mido, numpy as np
from scipy.io import wavfile
BEAT, SR, END = 11 / 30, 48000, 96
ev, used = [], {}
def ch(prog, pan=64, vol=112):                         # a channel for each instrument, as they come; the oldest is given up when all are taken
    if prog in used: return used[prog][0]
    free = [c for c in range(16) if c != 9 and c not in [v[0] for v in used.values()]]
    c = free[0] if free else used.pop(min(used, key=lambda k: used[k][1]))[0]; used[prog] = [c, 0]; return c
def n(prog, p, b, l, v): c = ch(prog); used[prog][1] = max(used[prog][1], b + l); ev.append((b * BEAT, 0, 'p', c, prog)); ev.append((b * BEAT, 2, 'on', c, int(p), int(max(1, min(127, v))))); ev.append(((b + l) * BEAT, 1, 'off', c, int(p)))
def hit(p, b, v): ev.append((b * BEAT, 2, 'on', 9, p, int(max(1, min(127, v))))); ev.append(((b + .2) * BEAT, 1, 'off', 9, p))
C, D, E, F, G, A = 60, 62, 64, 65, 67, 69
P = {"A": [C, C, G, G, A, A, G], "B": [F, F, E, E, D, D, C], "M": [G, G, F, F, E, E, D]}      # the three phrases
CHORD = {"A": [(48, (52, 55, 60)), (48, (52, 55, 60)), (53, (53, 57, 60)), (48, (52, 55, 60))], "B": [(53, (53, 57, 60)), (48, (52, 55, 60)), (55, (53, 55, 59)), (48, (52, 55, 60))], "M": [(48, (52, 55, 60)), (53, (53, 57, 60)), (48, (52, 55, 60)), (55, (55, 59, 62))]}
def tune(prog, b, ph, v=108, up=0, short=.85, third=None, step=.5, minor=False, last=2, swing=0.):
    for i, p in enumerate(P[ph]):
        q = p - (1 if minor and p in (E, A) else 0); l = step * (last if i == 6 else 1); at = b + i * step + (swing if i % 2 else 0)
        n(prog, q + up, at, l * short, v * (1.06 if i % 2 == 0 else .94))
        if third: n(prog, q + up + third, at, l * short, v * .86)
def bass(b, ph, prog=32, v=112, each=1., up=-12, off=None, offv=80, minor=False):
    for i, (r, c) in enumerate(CHORD[ph]):
        n(prog, r + up, b + i, .45 * each, v)
        if off is not None: [n(off, p - (1 if minor and p in (52, 57) else 0), b + i + .5, .25, offv) for p in c]
def kit(b, l=4, v=1., k=36, s=38, h=42):
    for i in range(int(l * 2)):
        if i % 2 == 0: hit(k, b + i / 2, 112 * v)
        else: hit(s if i % 4 == 3 else h, b + i / 2, (100 if i % 4 == 3 else 78) * v)
        hit(h, b + i / 2 + .25, 46 * v)
def end(b, prog=45): n(prog, C, b, .3, 118); n(prog, C - 12, b, .3, 118)
# 0: it falls, it lands, it says it
[n(12, 96 - 3 * i, .05 + i * .06, .05, 70) for i in range(8)]; hit(41, .55, 118); hit(36, .55, 118); tune(45, 1., "A", 116, 0); tune(12, 1., "A", 92, 12); bass(1, "A", off=45, offv=66)
# 4 customer service: music on hold, a bossa nova
tune(4, 4.5, "B", 92, 0); tune(75, 4.5, "B", 84, 12); bass(4.5, "B", 33, 92, off=24, offv=56); [hit(37, 4.5 + x, 66) for x in (0, .75, 1.5, 2.5, 3.25)]; [hit(70, 4.5 + i * .25, 42) for i in range(16)]
for i, x in enumerate((8.7, 9.2, 9.7, 10.7)): n(57, (55, 54, 53, 48)[i], x, .45 if i < 3 else 1.1, 104)                               # nobody talks like that
[hit(38, 11 + i * .125, 40 + 9 * i) for i in range(8)]
# 12 pirate: a squeeze box on deck
tune(21, 12, "A", 116, 12, third=-5); tune(40, 12, "A", 96, 12); bass(12, "A", 58, 112, off=21, offv=80); [hit(x, 12 + i / 2, 100) for i, x in enumerate((36, 39, 36, 39, 36, 39, 36, 39))]; [hit(54, 12.25 + i / 2, 60) for i in range(8)]
# 16 lawyer: a harpsichord with trills
for i, p in enumerate(P["A"]): q = p + 12; b = 16 + i / 2; [n(6, q + d, b + j * .125, .12, 112) for j, d in enumerate((0, 2, 0, -1) if i < 6 else (0, 2, 0, 2, 0, 2, 0, 0))]
bass(16, "A", 6, 108, off=6, offv=92); bass(16, "A", 43, 92); [hit(37, 16 + i, 84) for i in range(4)]
# 20 mum: clarinet and a kettle; 24 poet: harp and flute
tune(71, 20, "M", 116, 0); tune(68, 20, "M", 88, 12); bass(20, "M", 70, 104, off=45, offv=88); kit(20, 4, .8, h=69)
[n(46, p + o, 24 + i + j * .125, .6, 92) for i, (r, c) in enumerate(CHORD["M"]) for j, (p, o) in enumerate(((c[0], 0), (c[1], 0), (c[2], 0), (c[0], 12), (c[1], 12), (c[2], 12), (c[0], 24), (c[1], 24)))]; tune(73, 24, "M", 116, 12, 1.); bass(24, "M", 42, 100, 2.); tune(48, 24, "M", 72, 0, 1.)
# 28 detective: minor, a muted trumpet
tune(59, 28, "A", 118, 0, .8, minor=True, swing=.12); [n(32, p, 28 + i / 2 + (.12 if i % 2 else 0), .42, 118) for i, p in enumerate((36, 39, 43, 44, 45, 44, 43, 39))]; [hit(x, 28 + b, v) for x, b, v in ((51, 0, 84), (51, 1, 90), (51, 1.62, 70), (51, 2, 84), (51, 3, 90), (51, 3.62, 70), (39, 1, 84), (39, 3, 84))]; [n(26, p, 28 + x, .3, 78) for x in (1.62, 3.62) for p in (51, 58, 62)]
# 32 teenager: eight bits
tune(80, 32, "B", 104, 12, .6); [n(80, c[j % 3] + 12, 32 + i + j * .25, .12, 62) for i, (r, c) in enumerate(CHORD["B"]) for j in range(4)]; [n(38, CHORD["B"][i // 2][0] - 12, 32 + i / 2, .3, 118) for i in range(8)]; kit(32, 4, 1.1, s=40, h=44)
# 36 satnav: exactly on time
tune(98, 36, "A", 112, 12, .5); tune(11, 36, "A", 112, 12, .5); [n(39, 36, 36 + i / 2, .2, 108) for i in range(8)]; [hit(76, 36 + i / 2, 84) for i in range(8)]; [hit(36, 36 + i, 104) for i in range(4)]; [n(98, x, 39.5 + j * .25, .15, 92) for j, x in enumerate((84, 91))]
# 40 viking
tune(61, 40, "A", 127, -12, third=-12); tune(60, 40, "A", 116, 0); tune(52, 40, "A", 116, 0, 1.); bass(40, "A", 58, 122); [hit(41, 40 + x, 122) for x in (0, .5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75)]; [hit(36, 40 + i, 122) for i in range(4)]; hit(49, 40, 112)
# 44 wine critic: a cello that thinks well of itself; 48 horoscope
tune(42, 44, "B", 118, 0, 1.); [n(0, p, 44 + i + .5, .3, 70) for i, (r, c) in enumerate(CHORD["B"]) for p in (c[0] + 12, c[1] + 11, c[2] + 14)]; bass(44, "B", 32, 104); [hit(51, 44 + i / 2, 60) for i in range(8)]; [hit(42, 45 + 2 * i, 70) for i in range(2)]; n(15, 96, 47.6, .5, 92)
tune(8, 48, "M", 118, 12, .9); tune(8, 48.12, "M", 60, 24, .9); [n(89, p, 48, 4, 82) for p in (48, 54, 60, 66)]; [n(14, p, 48 + 2 * i, 1.5, 78) for i, p in enumerate((60, 66))]; [n(46, 60 + 2 * i, 48 + i * .25, .3, 66) for i in range(16)]; bass(48, "M", 43, 100); [hit(81, 48 + i, 60) for i in range(4)]; [hit(36, 48 + i, 96) for i in range(4)]
# 52 commentator: a brass band
tune(56, 52, "A", 124, 12, .7); tune(56, 52, "A", 108, 7, .7); tune(57, 52, "A", 112, 0, .7); bass(52, "A", 58, 122, off=61, offv=98); [hit(38, 52 + i * .25, (104, 60, 84, 66)[i % 4]) for i in range(16)]; [hit(36, 52 + i, 118) for i in range(4)]; [hit(49, 52 + 2 * i, 108) for i in range(2)]; [n(126, 60, 52, 4, 96)]
# 56 grandpa: an old piano; 60 founder: up and to the right
tune(3, 56, "B", 118, 12, third=-3); bass(56, "B", 3, 108, off=3, offv=92); tune(105, 56, "B", 100, 0, .5); [n(105, c[j % 3] + 12, 56 + i + .25 + j * .25, .15, 72) for i, (r, c) in enumerate(CHORD["B"]) for j in range(3)]; [hit(76 + i % 2, 56 + i / 2, 84) for i in range(8)]
tune(81, 60, "A", 104, 12, .8, third=-5); [n(38, CHORD["A"][i // 4][0] - 12, 60 + i / 4, .18, 116) for i in range(16) if i % 4]; [hit(36, 60 + i, 124) for i in range(4)]; [hit(46, 60.5 + i, 92) for i in range(4)]; [hit(39, 61 + 2 * i, 104) for i in range(2)]; [n(90, p, 60 + i, .9, 74) for i, (r, c) in enumerate(CHORD["A"]) for p in c]
# 64 toddler: a toy piano, and pots
tune(10, 64, "B", 122, 12, .8); tune(108, 64, "B", 100, 12, .8); tune(78, 64, "B", 70, 12, .8); bass(64, "B", 70, 104); [hit(x, b, 112) for x, b in ((56, 64.4), (56, 65.2), (56, 66), (54, 64.9), (54, 65.7), (54, 66.5), (49, 67))]; [hit(36, 64 + i, 104) for i in range(4)]
# 68 cat: hardly any effort
[n(45, p, 68 + i, .4, 112) for i, p in enumerate((48, 48, 55, 55))]; [n(70, p, 68 + i, .5, 104) for i, p in enumerate((48, 48, 55, 55))]; [hit(37, 68.5 + i, 66) for i in range(4)]; [hit(38, 72 + i * .125, 44 + 9 * i) for i in range(8)]; n(57, 43, 72, .8, 88)
# 73 to 79.4: eight of them, .8 of a beat each
for i, (prog, p, up) in enumerate(zip((98, 71, 42, 56, 80, 61, 8, 73), P["A"] + [72], (12, 12, 0, 12, 12, 0, 24, 12))): b = 73 + i * .8; n(prog, p + up, b, .7, 122); n(prog, p + up - 12 if prog != 8 else p + 12, b, .7, 100); n(45, p, b, .3, 100); n(32, (48, 48, 52, 52, 53, 53, 55, 55)[i] - 12, b, .6, 118); hit(36, b, 118); hit(39, b + .4, 92); hit(42, b + .2, 60); hit(42, b + .6, 60)
[hit(38, 78.5 + i * .125, 60 + 8 * i) for i in range(8)]
# 79.5: together
used.clear(); hit(49, 79.5, 120); hit(57, 79.5, 104)
for k, ph in ((79.5, "A"), (83.5, "B")): [tune(*x) for x in ((56, k, ph, 112, 12, .8), (48, k, ph, 104, 12, .95), (71, k, ph, 100, 0), (11, k, ph, 100, 24, .6), (61, k, ph, 104, 0, .8))]; bass(k, ph, 58, 118, off=21, offv=84); bass(k, ph, 32, 118); kit(k, 4, 1.1)
end(87.2); end(87.2, 56)
# 88: once more, and the cow
tune(45, 88.3, "A", 112, 0, step=.4); n(58, 36, 91.5, .4, 122); hit(56, 91.6, 118); hit(56, 91.85, 104); [n(58, p, b, l, 120) for p, b, l in ((43, 92, .4), (41, 92.5, .4), (40, 93, .4), (38, 93.5, .4), (36, 94, 1.2))]; [hit(56, 92 + i / 2, 96) for i in range(4)]; [n(56, p, 94, .5, 104) for p in (60, 64, 67)]; hit(36, 94, 118); hit(49, 94, 96); hit(56, 95, 110)

m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); now, prog = 0, {}
for e in sorted(ev, key=lambda x: (x[0], x[1])):
    k = max(now, round(max(0, e[0]) * 1920))
    if e[2] == 'p':
        if prog.get(e[3]) == e[4]: continue
        prog[e[3]] = e[4]; msg = mido.Message('program_change', channel=e[3], program=e[4])
    elif e[2] == 'on': msg = mido.Message('note_on', channel=e[3], note=e[4], velocity=e[5])
    else: msg = mido.Message('note_off', channel=e[3], note=e[4], velocity=0)
    msg.time = k - now; now = k; tr.append(msg)
out = sys.argv[1]; m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-r', str(SR), '-g', '.5', '-R', '1', '-C', '0', '-F', out, os.environ.get('SF2', '/usr/share/sounds/sf2/FluidR3_GM.sf2'), out + '.mid'], check=True); os.remove(out + '.mid')
_, x = wavfile.read(out); L = int(END * BEAT * SR); x = np.pad(x, ((0, max(0, L - len(x))), (0, 0)))[:L].astype(float) / 32768; mono = np.abs(x).max(1)
def loud(a, b): s = x[int(a * BEAT * SR):int(b * BEAT * SR)]; return np.sqrt((s ** 2).mean())
cuts = [0, 4.5, 8.5, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 68, 73, 79.5, 88, 91.5, 96]; aim = np.median([loud(a, b) for a, b in zip(cuts, cuts[1:])]); env = np.ones(L)  # each voice about as loud as the next
for a, b in zip(cuts, cuts[1:]): g = np.clip((aim / loud(a, b)) ** .75, .45, 2.6) * (1.12 if a == 79.5 else .8 if a in (4.5, 68, 88) else 1); print(a, round(20 * np.log10(loud(a, b)), 1), round(g, 2)); env[int(a * BEAT * SR):int(b * BEAT * SR)] = g
w = int(.02 * SR); env = np.convolve(np.pad(env, w, mode='edge'), np.ones(w) / w, 'same')[w:-w]; x *= env[:, None]
x = np.tanh(x / np.percentile(np.abs(x), 99.9) * .85) * .95; x[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]; wavfile.write(out, SR, (x * 32767).astype(np.int16))
