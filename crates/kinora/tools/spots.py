# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""spots.py PART NAME [how many]: where a picture of a proof differs most from Chrome's: place, ours, Chrome's. And both, with the difference, in work/side.png."""
import re, sys
from pathlib import Path
import numpy as np
from PIL import Image
part, name, n = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 12
key = max(Path("work/keys").glob(f"{part}-*"), key=lambda p: p.stat().st_mtime)
stem = name if name.isdigit() else next(l.split()[0] for l in Path(f"work/proof/{part}.txt").read_text().splitlines() if l.split()[1] == name)
a, b = (np.asarray(Image.open(p / f"{stem}.png").convert("RGB")).astype(int) for p in (Path("work/proof/ours") / part, key))
off = np.abs(a - b).max(2); order = np.argsort(-off, axis=None)[:4000]; seen = []
for i in order:
    y, x = np.unravel_index(i, off.shape)
    if len(seen) >= n or not off[y, x]: break
    if all(abs(x - u) + abs(y - v) > 12 for u, v in seen): seen.append((x, y)); print((int(x), int(y)), a[y, x], b[y, x])
Image.fromarray(np.hstack([a, b, np.minimum(np.abs(a - b) * 4, 255)]).astype("uint8")).save("work/side.png")
