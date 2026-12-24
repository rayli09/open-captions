# /// script
# dependencies = ["numpy", "pillow"]
# ///
"""side.py OURS CHROME OUT.png [NAME...]: ours, Chrome's and four times the difference, side by side, one row for each picture."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
ours, chrome, out, *names = sys.argv[1:]
rows = []
for n in names or [p.stem for p in sorted(Path(chrome).glob("*.png"))][:8]:
    a, b = (np.asarray(Image.open(Path(d) / f"{n}.png").convert("RGB")).astype(int) for d in (ours, chrome))
    rows.append(np.hstack([a, b, np.minimum(np.abs(a - b) * 4, 255)]))
Image.fromarray(np.vstack(rows).astype("uint8")).save(out)
