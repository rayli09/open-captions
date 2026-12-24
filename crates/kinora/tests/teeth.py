# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""Do the marks of tools/compare.py bite? Puts small faults into Chrome's own pictures; every one must FAIL.
uv run tests/teeth.py work/key-features"""
import sys
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent.parent / "tools"))
from compare import judge, load

key = Path(sys.argv[1])
names = {n: s for s, n in (l.split() for l in Path("tests/names.txt").read_text().splitlines())}
picture = lambda name: load(key / f"{names[name]}.png")
half = lambda a: ((a.astype(int) + np.roll(a, 1, 1)) / 2).round().astype(np.int16)

def patch(a, y, x, h, w, by):
    a = a.copy(); a[y:y + h, x:x + w] = np.clip(a[y:y + h, x:x + w] + by, 0, 255); return a

faults = {}
for name in ["path-curves", "path-arcs", "clip-path", "text-large", "text-small", "stroke-lines", "stroke-text"]:
    p = picture(name)
    faults[f"{name}: one pixel to the right"] = np.roll(p, 1, 1), p
    faults[f"{name}: half a pixel to the right"] = half(p), p
p = picture("path-arcs"); faults["flat colour off by 2"] = np.where(p == 255, 253, p).astype(np.int16), p
p = picture("path-curves"); faults["a speck of 2 x 2 pixels in a flat place"] = patch(p, 20, 20, 2, 2, -60), p
p = picture("stroke-thin"); gone = p.copy(); gone[258:262] = 255; faults["a thin line missing"] = gone, p
p = picture("path-star-evenodd"); faults["the star's middle filled"] = picture("path-star-nonzero"), p
p = picture("text-joined"); faults["letters joined that should not be"] = np.vstack([p[:80], p[:80], p[160:]]), p
missed = [n for n, (a, b) in faults.items() if judge(a, b)[0] != "FAIL"]
for n, (a, b) in faults.items(): print(judge(a, b)[0], n, {k: round(v, 2) for k, v in judge(a, b)[1].items()})
print(f"{len(faults) - len(missed)} of {len(faults)} faults caught")
sys.exit(bool(missed))
