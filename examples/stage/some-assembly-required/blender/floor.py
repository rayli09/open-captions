# python floor.py: the old floorboards as a picture, tex/floor.webp, that repeats every 26 by 16.8 (needs numpy and pillow)
import os, numpy as np
from PIL import Image
W, H, WIDE, DEEP = 3328, 2150, 26., 16.8; LONG, BROAD, GAP = 6.5, 1.05, .007; rng = np.random.default_rng(4)
y, x = np.mgrid[0:H, 0:W].astype(np.float32); x *= WIDE / W; y *= DEEP / H
def grain(along, across, rough):      # noise that fits itself at the edges, long along the boards
    fy, fx = np.fft.fftfreq(H, DEEP / H)[:, None], np.fft.rfftfreq(W, WIDE / W)[None]; f = np.sqrt((fx / along) ** 2 + (fy / across) ** 2) + 1.
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((H, W))) * f ** -rough, s=(H, W)); return (a / a.std()).astype(np.float32)
row = np.floor(y / BROAD).astype(int); along = (x + (row % 2) * .37 * LONG) % WIDE; board = np.floor(along / LONG).astype(int); one = row * 4 + board
wavy = grain(.5, 4.5, 2.3); fine = grain(1.5, 30, 1.6); shift = rng.integers(0, W, 64); tone = rng.uniform(0, 1, 64).astype(np.float32)
cols = (np.arange(W)[None] + shift[one]) % W; g = np.take_along_axis(wavy, cols, 1) * .8 + np.take_along_axis(fine, cols, 1) * .45
def linear(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
p = np.clip(.5 + g * .3, 0, 1)[..., None]; c = linear("#879b9f") * (1 - p) + linear("#b4c2c0") * p; c *= 1 - .22 * (1 - tone[one])[..., None]
edge = np.minimum(np.minimum(y % BROAD, BROAD - y % BROAD), np.minimum(along % LONG, LONG - along % LONG)); q = np.clip((edge - GAP) / .012, 0, 1)[..., None]
c = c * q + linear("#2d3638") * (1 - q); c = np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, c * 12.92)
os.makedirs(os.path.dirname(os.path.abspath(__file__)) + "/tex", exist_ok=True); Image.fromarray((c.clip(0, 1) * 255 + .5).astype(np.uint8)).save(os.path.dirname(os.path.abspath(__file__)) + "/tex/floor.webp", quality=72, method=6)
