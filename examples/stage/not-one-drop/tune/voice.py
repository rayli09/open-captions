"""The storyteller, said by Kokoro (Apache 2.0) on your own machine: free, no account.     python voice.py OUT.wav
Needs `pip install kokoro-onnx soundfile`, and kokoro-v1.0.onnx and voices-v1.0.bin beside this file (github.com/thewh1teagle/kokoro-onnx, release model-files-v1.0).
The times are those in js/words.js: a line, its beat (.3 s)."""
import sys, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
HERE = os.path.dirname(os.path.abspath(__file__)); K = Kokoro(HERE + "/kokoro-v1.0.onnx", HERE + "/voices-v1.0.bin"); BEAT, SR, END = .3, 24000, 126
L = [(.6, "How do you carry a coffee without spilling it?"), (8.6, "Well, you walk slowly."), (13.2, "But that takes all day."), (17.7, "So, you put it on springs."), (23.6, "But now it bounces."), (29.2, "So, you hang it in a gyroscope."), (35.6, "But that needs both hands."),
     (41.2, "So, you give it wheels."), (46.2, "But wheels find every crumb."), (52.2, "So, you lay some rails."), (57.2, "But the rails go through Dave."), (63.2, "So, you move Dave."), (68.4, "But the floor isn't level."), (73.2, "So, you tilt the building."), (79.3, "But the Earth is spinning."),
     (84.2, "So, you stop the Earth."), (94.2, "And there it is. Not one drop."), (102, "It's cold."), (105.6, "Or... you use a lid."), (111.9, "Obviously."), (114.9, "The simple way first."), (121.6, "But what about milk?")]
out = np.zeros(int(END * BEAT * SR))
for b, text in L:
    a, _ = K.create(text, voice="am_puck" if text == "It's cold." else "af_heart", speed=1 if text == "It's cold." else 1.12, lang="en-us"); i = np.where(np.abs(a) > .012)[0]; a = a[max(0, i[0] - 300):i[-1] + 1200]; a = a / np.sqrt((a ** 2)[np.abs(a) > .02].mean()) * .16; k = int(b * BEAT * SR); out[k:k + len(a)] += a[:len(out) - k]; print(b, text, round(len(a) / SR, 2))
sf.write(sys.argv[1], np.tanh(out * 1.1), SR)
