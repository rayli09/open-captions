# python ink.py IN OUT : blue drawn lines on white from line:0..2, and a crayon drawing from line:3 and scooter:0
import sys, os, numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]; rng = np.random.default_rng(4)
def smooth(w, h, cell, amp): return np.asarray(Image.fromarray(rng.random((h // cell + 2, w // cell + 2)).astype(np.float32)).resize((w, h), Image.BICUBIC)) * 2 * amp - amp
def edges(p, W=1920):
    im = Image.open(p).convert('RGB'); w, h = im.size; a = np.asarray(im).astype(np.int16); e = np.maximum(np.abs(np.diff(a, axis=0, prepend=a[:1])).max(2), np.abs(np.diff(a, axis=1, prepend=a[:, :1])).max(2)) > 22
    m = Image.fromarray((e * 255).astype(np.uint8)).resize((W, W * 9 // 16), Image.BILINEAR).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.1)); a = np.asarray(m).astype(np.float32) / 255; H, W = a.shape; y, x = np.mgrid[0:H, 0:W]
    a = a[np.clip(y + smooth(W, H, 60, 3.2), 0, H - 1).astype(int), np.clip(x + smooth(W, H, 60, 3.2), 0, W - 1).astype(int)]; return np.clip(a * 1.9 - .25, 0, 1) * (.78 + smooth(W, H, 7, .22))
def ink(a, base, c): return Image.fromarray((base * (1 - a[..., None]) + np.array(c) * a[..., None]).clip(0, 255).astype(np.uint8))
def find(n): return next(p for p in (f'{src}/{n}.png', f'{src}/{n}.jpg') if os.path.exists(p))
for i in range(3): ink(edges(find(f'line/{i}')), np.full((1080, 1920, 3), 252.), (28, 74, 214)).save(f'{dst}/line{i}.jpg', quality=88)
im = Image.open(find('scooter/0')).convert('RGB').resize((1920, 1080), Image.LANCZOS).filter(ImageFilter.MedianFilter(9)); a = np.asarray(im).astype(np.float32); a = np.round(a / 34) * 34; g = a.mean(2, keepdims=True); a = np.clip(g + (a - g) * 1.7 + 26, 0, 255)
y, x = np.mgrid[0:1080, 0:1920]; st = np.sin((x * .5 + y) * .42 + smooth(1920, 1080, 40, 5)) * .5 + smooth(1920, 1080, 4, .9); k = np.clip(.62 + st * .55, .12, 1)[..., None]; base = 252 * (1 - k) + a * k
ink(edges(find('line/3')), base, (24, 40, 120)).save(f'{dst}/crayon.jpg', quality=88)
