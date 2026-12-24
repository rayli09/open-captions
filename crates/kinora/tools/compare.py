# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""compare.py OURS CHROME [--all] [--sheet OUT.png] : how far each picture is from Chrome's.

Each picture gets one of three marks. Colour values run from 0 to 255.
  same   no more than 0.2 % of its pixels are off by more than 16, none by more than 48, no flat area by more than 1.
  edges  not the same, but every difference is one of smoothing: flat areas are off by no more than 1; no pixel has a colour
         that the other picture does not have there or right beside it (give or take 16); and averaged over 5 x 5 pixels,
         which cancels smoothing but not a wrong place, size or colour, nothing is off by more than 20.
         A curve cut into other straight pieces than Chrome's flips a few samples along it; an edge that lies half a
         pixel off reaches 24.
  FAIL   anything else.
tests/teeth.py proves that small faults do fail. Passing is not enough on its own: the pictures are looked at too."""
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image

NEAR, MEAN = 16, 20

def load(path): return np.asarray(Image.open(path).convert("RGB")).astype(np.int16)

def around(a, pick):
    """The least or greatest value of every pixel and its eight neighbours."""
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), "edge")
    p = pick(pick(p[:-2], p[1:-1]), p[2:])
    return pick(pick(p[:, :-2], p[:, 1:-1]), p[:, 2:])

def judge(a, b):
    """a: ours, b: Chrome's. The mark and the numbers behind it."""
    off = np.abs(a - b).max(2)
    low, high = around(b, np.minimum), around(b, np.maximum)
    flat = (low == high).all(2)
    stray = np.maximum(np.maximum(low - a, a - high), np.maximum(around(a, np.minimum) - b, b - around(a, np.maximum))).max()
    s = np.pad((a - b).astype(np.int32), ((3, 2), (3, 2), (0, 0))).cumsum(0).cumsum(1)
    mean = np.abs(s[5:, 5:] - s[:-5, 5:] - s[5:, :-5] + s[:-5, :-5]).max() / 25
    m = dict(far=(off > 16).mean() * 100, most=int(off.max()), flat=int(off[flat].max()) if flat.any() else 0, stray=int(stray), mean=mean)
    if m["far"] <= .2 and m["most"] <= 48 and m["flat"] <= 1: return "same", m
    return ("edges" if m["flat"] <= 1 and stray <= NEAR and mean <= MEAN else "FAIL"), m

def one(pair):
    mine, theirs = pair
    return (theirs.stem, *judge(load(mine), load(theirs))) if mine.exists() else (theirs.stem, "FAIL", None)

if __name__ == "__main__":
    args = sys.argv[1:]
    sheet = args[args.index("--sheet") + 1] if "--sheet" in args else None
    ours, chrome = Path(args[0]), Path(args[1])
    names = dict(l.split() for l in Path("tests/names.txt").read_text().splitlines()) if "features" in chrome.name else {}
    paths, count = sorted(chrome.glob("*.png")), dict(same=0, edges=0, FAIL=0)
    with ProcessPoolExecutor(4) as pool:
        for stem, mark, m in pool.map(one, [(ours / p.name, p) for p in paths], chunksize=4):
            count[mark] += 1
            said = f"off by more than 16: {m['far']:.3f} %  most: {m['most']:3}  flat: {m['flat']}  stray: {m['stray']:3}  5x5: {m['mean']:.1f}" if m else "no picture of ours"
            if names or mark == "FAIL" or "--all" in args: print(f"{mark:5} {stem} {names.get(stem, ''):20} {said}")
    print(f"{len(paths)} pictures: " + ", ".join(f"{n} {mark}" for mark, n in count.items()))
    if sheet:
        pick = [p for p in (paths if len(paths) <= 60 else paths[:: len(paths) // 12]) if (ours / p.name).exists()]
        rows = [(load(ours / p.name), load(p)) for p in pick]
        Image.fromarray(np.vstack([np.hstack([a, b, np.repeat(np.minimum(np.abs(a - b).max(2) * 4, 255)[..., None], 3, 2)]) for a, b in rows]).astype("uint8")).save(sheet)
    sys.exit(count["FAIL"] > 0)
