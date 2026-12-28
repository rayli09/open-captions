# From the drawn PNGs to the page's pictures: python calm.py FOLDER_OF_PNGS PICTURES
# How much of the light above and below a middle is kept: strong contrast that moves counts as flashing.
import os, sys
import numpy as np
from PIL import Image, ImageFilter
CALM = dict(gym=(.42, 1, .6), pills=(.45, .6, .5), popcorn=(.5, .8, .6), eggs=(.55, 1, .55))    # the middle, what is kept below it, and above it
for file in sorted(os.listdir(sys.argv[1])):
    name = file[:-4]; im = Image.open(os.path.join(sys.argv[1], file))
    if name.startswith("spider"): im.save(os.path.join(sys.argv[2], name + ".webp"), quality=80); continue
    im = im.convert("RGB")
    if name in CALM:
        mid, low, high = CALM[name]; a = np.asarray(im).astype(np.float32) / 255; light = (a @ np.array([.3, .59, .11], np.float32))[..., None]
        kept = np.where(light > mid, mid + (light - mid) * high, mid + (light - mid) * low); im = Image.fromarray((a * kept / np.maximum(light, 1e-3) * 255).clip(0, 255).astype(np.uint8))
    if name == "candy": im = im.filter(ImageFilter.GaussianBlur(1.3))
    im.save(os.path.join(sys.argv[2], name + ".webp"), quality=76 if name == "gym" else 70)
