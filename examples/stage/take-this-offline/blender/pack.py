"""Shadows that run out of the picture fade at its edges; everything small and as WebP.   (in the folder with `out`, where props.py wrote its pictures)"""
import json, os, shutil
from PIL import Image; import numpy as np
os.makedirs('page/assets/props', exist_ok=True); P = json.load(open('out/places.json')); FADE = {'gauge', 'boxback', 'pole', 'pot', 'socket'}
for k in P:
    i = np.array(Image.open(f'out/{k}.png').convert('RGBA')).astype(np.float32); h, w = i.shape[:2]
    if k in FADE:
        m = int(w * .13); x = np.minimum(1, np.minimum(np.arange(w), w - 1 - np.arange(w)) / m); y = np.minimum(1, (h - 1 - np.arange(h)) / (h * .12)); s = lambda q: q * q * (3 - 2 * q); i[..., 3] *= s(y)[:, None] * s(x)[None]
    if k in ('ball', 'greg'): i[..., :3] = np.clip(255 * (i[..., :3] / 255) ** .78, 0, 255)   # BRIGHT
    i[..., 3] = np.clip((i[..., 3] - 9) * 255 / 246, 0, 255)   # HAZE
    Image.fromarray(i.astype(np.uint8)).save(f'page/assets/props/{k}.webp', quality=92, alpha_quality=95, method=6)
shutil.copy('out/places.json', 'page/assets/props/places.json')
