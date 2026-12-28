"""The pictures a little brighter, small, as WebP.   (in the folder with `out`, where kitchen.py wrote them)"""
import os
import numpy as np
from PIL import Image
os.makedirs('page/assets/pics', exist_ok=True)
for k in ('closed', 'open', 'cat', 'yogurt'):
    if not os.path.exists(f'out/{k}.png'): continue
    i = np.array(Image.open(f'out/{k}.png')).astype(np.float32) / 255; c = i[..., :3] ** .84; m = c.mean(-1, keepdims=True); i[..., :3] = np.clip(m + (c - m) * 1.12, 0, 1); Image.fromarray((i * 255 + .5).astype(np.uint8)).save(f'page/assets/pics/{k}.webp', quality=94, method=6)
