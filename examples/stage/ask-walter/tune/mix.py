"""Voice, tune and noises into one file.      python3 mix.py TUNE.wav VOICE.wav FOLDER_WITH_SOUNDS OUT.wav
The sounds with a file come from CC0 collections or are ours; the telephone, the train, the jet, the dial and the typewriters are made here from numbers."""
import sys, subprocess, numpy as np
from scipy.signal import butter, sosfilt, resample_poly
BEAT, SR, END = .4, 48000, 93.75; N = int(END * BEAT * SR); R = np.random.default_rng(4)
def load(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(float)
tune = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", sys.argv[1], "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True).stdout, np.float32).astype(float).reshape(-1, 2)[:N].copy()
voice = load(sys.argv[2])[:N]; voice = np.pad(voice, (0, N - len(voice))); fx = np.zeros((N, 2))
def put(a, b, v=1., pan=0.):
    k = int(b * BEAT * SR); a = a[:max(0, N - k)]; a = a / (np.abs(a).max() + 1e-9) * v; fx[k:k + len(a), 0] += a * min(1, 1 - pan); fx[k:k + len(a), 1] += a * min(1, 1 + pan)
S = lambda name: load([f"{sys.argv[3]}/{name}.{e}" for e in ("ogg", "flac") if __import__("os").path.exists(f"{sys.argv[3]}/{name}.{e}")][0])
T = lambda s: np.arange(int(s * SR)) / SR
band = lambda a, lo, hi: sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), a)
def key(heavy=1.): t = T(.07); return band(R.normal(size=len(t)), 900 + 500 * R.random(), 6500) * np.exp(-t * 95) + heavy * np.sin(2 * np.pi * (190 + 40 * R.random()) * t) * np.exp(-t * 70) * .9
def ring(s): t = T(s); return sum(np.sin(2 * np.pi * f * t) * a for f, a in ((1270, 1), (1590, .8), (2540, .35), (3390, .25))) * (.35 + .65 * (np.sin(2 * np.pi * 21 * t) > 0)) * np.minimum(1, (s - t) * 12)
def train(s): t = T(s); return (sum(np.sin(2 * np.pi * f * (1 - .03 * np.exp(-t * 9)) * t + .3 * np.sin(2 * np.pi * 5 * t)) for f in (466, 554, 659, 831)) + band(R.normal(size=len(t)), 500, 3500) * .9) * np.minimum(1, t * 14) * np.minimum(1, (s - t) * 9)
def jet(s): t = T(s); a = band(R.normal(size=len(t)), 120, 1500) * 1.4 + band(R.normal(size=len(t)), 1800, 5200) * .5; return a * np.exp(-((t - s * .45) / (s * .22)) ** 2)
def fall(s): t = T(s); f = 1900 * np.exp(-t * 1.9 / s) + 200; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t * 40) * .8
def chuff(): t = T(.16); return band(R.normal(size=len(t)), 250, 2600) * np.exp(-t * 26)
# the projector runs under everything old
for b in np.arange(0, 75, 1 / (24 * BEAT)): put(key(.2), b, .010 + .004 * R.random())
for b in np.arange(81, 88.4, 1 / (24 * BEAT)): put(key(.2), b, .010)
scratch, pop, thump = S("pencil-scribble"), S("pop"), S("book-put-down")
for b, v in ((.55, .30), (1.4, .2), (4, .34), (10.9, .3), (14.5, .3), (23.3, .36), (27, .36), (32.5, .32), (34, .32), (35.25, .34), (48.3, .32), (49.45, .38), (57.1, .2), (82.3, .28), (86, .38), (86.7, .3)): put(scratch[:int(.55 * SR)] * np.linspace(1, .0, min(len(scratch), int(.55 * SR)))[:len(scratch[:int(.55 * SR)])], b, v, R.random() * .5 - .25)
for b in (2.65, 2.9, 17.1, 17.25, 17.4, 17.55, 17.7, 17.85, 18, 18.35, 19.1, 19.85, 20, 20.13, 20.26, 29.05, 30.1, 31.05, 31.8, 45.6, 46.85, 47.15, 47.45, 50.8, 51.8, 52.8): put(pop, b, .17 + .05 * R.random(), R.random() - .5)
for i in range(3): put(thump, 8.1 + i * .5, .3)
for i in range(13): put(key(.1), 12.5 + i * .09 + i * i * .0008, .26)                                             # the dial runs back
put(ring(.42), 13.75, .15); put(ring(.4), 15.1, .10)
for b in np.arange(20.75, 24.4, .19): put(key(), b + R.random() * .05, .24 * (.6 + .4 * R.random()), R.random() * 1.2 - .6)
put(S("bell"), 23.1, .12)
for b in (24.7, 25.2, 25.7): put(S("rubber-stamp"), b, .55)
for b in (27, 27.35): put(S("wood-knock"), b, .5)
put(train(.62), 36.5, .24); put(train(.3), 38.1, .2)
for k in range(14): put(chuff(), 36.6 + k * .28, .20 * (1 if k % 4 == 0 else .6))
put(jet(1.3), 41.6, .55, -.3); put(jet(1.2), 43.3, .5, .4)
put(S("switch-heavy"), 50.75, .4); put(S("switch-heavy"), 53.5, .4)
for i, b in enumerate(np.arange(54.6, 59.4, .25)): f = (880, 1175, 1318, 1760, 988, 1480)[(i * 7) % 6]; t = T(.06); put(np.sin(2 * np.pi * f * t) * np.minimum(1, (.06 - t) * 90), b, .05, (-1) ** i * .5)
fire = S("rocket-fire"); put(fire[:int(1.5 * SR)] * np.minimum(1, (1.5 - np.arange(min(len(fire), int(1.5 * SR))) / SR) * 3) , 60.6, .75)
for b in np.arange(62.8, 64.0, .13): put(key(), b, .22, .3)
put(S("bell"), 64.05, .2)
for b in (.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3): put(key(1.6), 64.5 + b, .75 if b != 1 else .5)       # ASK WALTER.
put(fall(.42), 70.2, .16); put(S("book-put-down"), 71.23, .8); put(S("wood-knock"), 71.25, .4)
for b in np.linspace(77.35, 78.95, 21): put(S("ui-click"), b, .12 + .05 * R.random())
put(S("switch-heavy"), 79.5, .3)
for b in np.linspace(91.05, 92.5, 23): put(S("ui-click"), b, .12 + .05 * R.random())
# the tune steps back while he speaks
e = np.convolve(np.abs(voice), np.ones(4800) / 4800, "same") > .004; duck = np.convolve(np.where(e, .34, 1.), np.ones(6000) / 6000, "same")
x = tune * duck[:, None] * 1.0 + fx * (.55 + .45 * duck[:, None]) + voice[:, None] * 1.75
x = np.tanh(x * 1.15) * .93; x[-int(.15 * SR):] *= np.linspace(1, 0, int(.15 * SR))[:, None]
import wave
with wave.open(sys.argv[4], "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
