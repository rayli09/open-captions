"""The newsreel man, said by Kokoro (Apache 2.0) on your own machine: free, no account.     python voice.py OUT.wav
Needs `pip install kokoro-onnx soundfile scipy`, and kokoro-v1.0.onnx and voices-v1.0.bin beside this file (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0).
The beats are those in js/words.js."""
import sys, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from kokoro_onnx import Kokoro
HERE = os.environ.get("KOKORO", os.path.dirname(os.path.abspath(__file__))); K = Kokoro(HERE + "/kokoro-v1.0.onnx", HERE + "/voices-v1.0.bin"); BEAT, SR, END = .4, 24000, 93.75
L = [(.5, "This is Walter. Walter has a question."), (6, "Where is the stapler?"), (10.2, "So he asks Carol."), (13.6, "Carol asks Frank."), (16.6, "Frank asks everybody."), (20.9, "Everybody writes it down."), (24.6, "In triplicate."), (27.2, "A meeting is called."),
     (32.6, "Then, a meeting about the meeting."), (36.7, "Head office sends a train."), (40.7, "The Air Force takes a look."), (45.7, "The finest minds are consulted."), (50.9, "A computer is built."), (54.8, "It thinks for nine days."), (60.7, "And at last, an answer!"),
     (67.7, "Ask Walter."), (75.4, "Normally."), (77.4, "One question. One answer."), (82.1, "It's under your elbow, Walter."), (89.8, "Somebody already knows.")]
out = np.zeros(int(END * BEAT * SR)); tube = butter(2, [170, 5600], "band", fs=SR, output="sos")
for b, text in L:
    slow = b in (6, 67.7, 82.1)
    a, _ = K.create(text, voice="am_fenrir", speed=1.0 if slow else 1.1, lang="en-us"); i = np.where(np.abs(a) > .012)[0]; a = a[max(0, i[0] - 200):i[-1] + 1200]; a = a / np.sqrt((a ** 2)[np.abs(a) > .02].mean()) * .16
    if b < 75: a = np.tanh(sosfilt(tube, a) * 2.4) * .52                     # the old film's own loudspeaker; the product speaks without it
    k = int(b * BEAT * SR); out[k:k + len(a)] += a[:len(out) - k]; print(b, text, round(len(a) / SR, 2), "until", round(b + len(a) / SR / BEAT, 1))
sf.write(sys.argv[1], np.clip(out, -1, 1), SR)
