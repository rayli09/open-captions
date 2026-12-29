"""Portraits, frames and wall for the page, from the Cleveland Museum of Art's free pictures (CC0) in full/, with the face points of mesh.json."""
import json, numpy as np
from PIL import Image, ImageFilter
M = json.load(open('mesh.json')); O = 'page/assets/art/'; OUT = {}
# name: museum number, frame, height of the picture in faces, where the face stands in it (x, y)
CAST = dict(lotto=('127571', 'a', 0, 0, 0), ruff=('125895', 'a', 2.95, .5, .40), dutch=('160885', 'b', 3.3, .5, .36), watch=('302194', 'c', 3.7, .5, .36), specs=('155822', 'b', 3.1, .5, .42),
  bored=('124080', 'c', 3.2, .5, .42), officer=('96263', 'a', 3.4, .5, .38), bonnet=('149769', 'b', 2.75, .5, .46), hood=('97176', 'a', 3.1, .5, .42), novice=('148850', 'b', 2.7, .45, .42),
  sailor=('95195', 'a', 3.1, .5, .46), blue=('122158', 'a', 2.75, .5, .44), girl=('150851', 'a', 2.7, .5, .42), hat=('119701', 'b', 2.6, .5, .45), merchant=('150016', 'b', 3.1, .5, .38), pearl=('95286', 'c', 2.7, .5, .44), redhat=('147447', 'c', 3.0, .5, .42), scribe=('163350', 'b', 3.4, .5, .36), hurd=('94979', 'a', 3.1, .5, .42))
ASP = dict(a=.828, b=.744, c=.822)
def crop(im, x0, y0, w, h):
    W, H = im.size; x0 = min(max(x0, W * .012), W * .988 - w) if w < W * .976 else (W - w) / 2; y0 = min(max(y0, H * .01), H * .99 - h) if h < H * .98 else (H - h) / 2
    return x0, y0
for k, (i, fr, z, fx, fy) in CAST.items():
    im = Image.open(f'full/{i}.jpg').convert('RGB'); W, H = im.size; P = np.array(M[i]); f = P[:468]; c = (f.min(0) + f.max(0)) / 2; s = np.ptp(f[:, 1])
    if k == 'lotto': asp = .9; h = H * .97; w = h * asp; x0, y0 = W - w - W * .012, H * .012
    else:
        asp = ASP[fr]; h = z * s * 1.12; w = h * asp
        q = min(1, W * .976 / w, H * .98 / h); w *= q; h *= q; x0, y0 = crop(im, c[0] - fx * w, c[1] - fy * h, w, h)
    hh = 1300 if k in ('lotto', 'girl') else 1080; a = im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((int(hh * asp), hh), Image.LANCZOS)
    g = np.asarray(a).astype(float); m = np.percentile(g.max(2), 97); a = Image.fromarray(np.clip(g * min(1.5, 238 / m), 0, 255).astype(np.uint8)); a.save(O + k + '.webp', quality=84, method=6)
    q = lambda *n: [round(float(v), 5) for v in ((P[list(n)].mean(0) - (x0, y0)) / h)]
    OUT[k] = dict(asp=asp, frame=fr, L=q(61), R=q(291), lip=q(13, 14), chin=q(152), nose=q(1), eyes=[[q(33), q(133), q(159), q(145), q(468)], [q(362), q(263), q(386), q(374), q(473)]], face=[round(float(v), 5) for v in ((c - (x0, y0)) / h)], size=round(float(s / h), 5))
json.dump(OUT, open('page/js/cast.json', 'w'))
# frames: cut out, with the picture's place open
def frame(i, sc, out, inn, name, oval=0, hh=1300):
    im = Image.open(f'full/{i}.jpg').convert('RGB'); a = np.asarray(im.crop([int(v * sc) for v in out])); h, w = a.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; r = [(inn[0] - out[0]) * sc, (inn[1] - out[1]) * sc, (inn[2] - out[0]) * sc, (inn[3] - out[1]) * sc]
    if oval: cx, cy, rx, ry = (r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2; al = np.clip((np.hypot((X - cx) / rx, (Y - cy) / ry) - 1) * rx / 2 + .5, 0, 1)
    else: al = 1 - ((X > r[0]) & (X < r[2]) & (Y > r[1]) & (Y < r[3]))
    b = np.dstack([a.astype(float) * 1.12, al * 255]).clip(0, 255).astype(np.uint8); g = Image.fromarray(b).resize((int(hh * w / h), hh), Image.LANCZOS); g.save(O + name + '.webp', quality=86, method=6); print(name, w / h, [round(r[0] / w, 4), round(r[1] / h, 4), round(r[2] / w, 4), round(r[3] / h, 4)]); g.save(name + '.png')
frame('155819', 2889 / 660, (47.5, 51, 608, 699), (113.5, 119, 538, 631.5), 'frame-a'); frame('169651', 2767 / 660, (29.5, 29, 625, 774), (113, 111.5, 543.5, 690.5), 'frame-b'); frame('122344', 3070 / 660, (59.5, 41.5, 599.5, 660), (150.5, 133.5, 508.5, 567), 'frame-c', 1)
im = Image.open('full/151298.jpg').convert('RGB'); W, H = im.size; h = H * .97; w = h / .744; w = min(w, W * .98); x = (W - w) / 2; im.crop((int(x), int(H * .015), int(x + w), int(H * .015 + w * .744))).resize((1700, int(1700 * .744)), Image.LANCZOS).save(O + 'lot.webp', quality=84, method=6)
im = Image.open('full/163456.jpg').convert('RGB'); W, H = im.size; h = H * .96; w = h / .744; im.crop((int(W - w - W * .02), int(H * .02), int(W * .98), int(H * .02 + h))).resize((1300, int(1300 * .744)), Image.LANCZOS).save(O + 'lot-next.webp', quality=84, method=6)
d = Image.open('full/130777.jpg').convert('L'); a = np.asarray(d.resize((1222, 1700), Image.LANCZOS)).astype(float); a = a - np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(120))).astype(float)
x0, x1, y0, y1 = 88, 600, 700, 1440; a = a[y0:y1, x0:x1]; a = (a - a.mean()) / a.std() * 34 + 128; t = np.hstack([a, a[:, ::-1]]); t = np.vstack([t, t[::-1]]); Image.fromarray(t.clip(0, 255).astype(np.uint8)).resize((1024, 1480), Image.LANCZOS).save(O + 'damask.webp', quality=70)
