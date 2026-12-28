# Draws the pictures the room needs: the parquet and the painting on the vase. python3 tex.py
import math, random, os
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
O = os.path.dirname(os.path.abspath(__file__)) + "/tex"; R = random.Random(4)
# herringbone oak: one picture that repeats every 4 board widths by 4
W, L, S = 128, 512, 2048; im = Image.new("RGB", (S, S)); d = ImageDraw.Draw(im); h = Image.new("L", (S, S), 200); dh = ImageDraw.Draw(h); BO = {}
def board(x, y, hor, k):
    if k not in BO: BO[k] = (R.uniform(.72, 1.06), R.uniform(-8, 8), R.randrange(9999))
    l, t, s = BO[k]; w, hh = (L, W) if hor else (W, L); r = np.random.RandomState(s); n = r.rand(W, 9); a = np.zeros((W, L, 3), np.float32); xs = np.arange(L) / L
    g = sum((r.rand() * .5 + .3) * np.sin((np.arange(W)[:, None] / W * r.uniform(4, 34) + r.uniform(.2, 1.4) * np.sin(xs[None] * r.uniform(1, 5) + r.rand() * 6)) * 2 + r.rand() * 6) for _ in range(5)) / 3
    c = np.array([176 + t, 120, 68 - t * .5]); a[:] = c * l; a *= (1 + .085 * g + .03 * (r.rand(W, 1) - .5))[:, :, None]; a[:2] *= .42; a[-2:] *= .42; a[:, :2] *= .42; a[:, -2:] *= .42
    p = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)); p = p if hor else p.transpose(Image.ROTATE_90)
    for ox in (-S, 0, S):
        for oy in (-S, 0, S): im.paste(p, (x + ox, y + oy))
for j in range(16):
    for m in range(2): board((j + 8 * m) % 16 * W, j * W, True, ("h", j, m)); board(j * W, (j - 7 + 8 * m) % 16 * W, False, ("v", j, m))
im.save(O + "/oak.png")
# the vase: cobalt on white, round once from left to right, foot at the bottom
w, H = 3072, 2048; v = Image.new("RGB", (w, H), "#f4f5f2"); d = ImageDraw.Draw(v); C1, C2, C3 = "#16308f", "#3f63c8", "#9db4ea"
def band(y0, y1, c): d.rectangle((0, y0, w, y1), fill=c)
def petal(x, y, r, a, l, c): d.polygon([(x + math.cos(a) * r + math.cos(a + t) * l * k * .5, y + math.sin(a) * r + math.sin(a + t) * l * k * .5) for t, k in [(2 * math.pi * i / 16, .55 + .45 * abs(math.cos(math.pi * i / 16))) for i in range(16)]], fill=c)
def flower(x, y, r):
    for ring, n, c in ((1, 14, C1), (.72, 12, C2), (.45, 9, C3)):
        for i in range(n): petal(x, y, r * ring * .66, i * math.tau / n + ring, r * .5 * ring + 8, c)
    d.ellipse((x - r * .2, y - r * .2, x + r * .2, y + r * .2), fill="#f4f5f2"); d.ellipse((x - r * .12, y - r * .12, x + r * .12, y + r * .12), fill=C1)
def leaf(x, y, a, l, c=C1): p = [(x + math.cos(a) * l * t - math.sin(a) * s * l * .22 * math.sin(math.pi * t), y + math.sin(a) * l * t + math.cos(a) * s * l * .22 * math.sin(math.pi * t)) for s in (1, -1) for t in ([i / 10 for i in range(11)] if s == 1 else [1 - i / 10 for i in range(11)])]; d.polygon(p, fill=c); d.line([(x, y), (x + math.cos(a) * l, y + math.sin(a) * l)], fill="#f4f5f2", width=3)
def beetle(x, y, s):   # a bug hides among the flowers
    for i in (-1, 0, 1):
        for q in (-1, 1): d.line([(x, y + i * s * .5), (x + q * s * 1.0, y + i * s * .7 - s * .2), (x + q * s * 1.25, y + i * s * .95 + s * .1)], fill=C1, width=int(s * .13))
    d.ellipse((x - s * .7, y - s, x + s * .7, y + s), fill=C1); d.ellipse((x - s * .38, y - s * 1.35, x + s * .38, y - s * .75), fill=C1); d.line((x, y - s * .75, x, y + s), fill="#f4f5f2", width=int(s * .1)); [d.ellipse((x + a * s - s * .13, y + b * s - s * .13, x + a * s + s * .13, y + b * s + s * .13), fill="#f4f5f2") for a, b in ((-.35, -.3), (.35, -.3), (-.35, .35), (.35, .35))]
for y0, y1 in ((40, 70), (250, 262), (1900, 1960), (1660, 1674), (560, 584), (596, 604)): band(y0, y1, C1)
for i in range(24):   # lotus petals at the foot, cloud heads at the shoulder, key pattern at the neck
    x = (i + .5) * w / 24; d.polygon([(x - 58, 1895), (x - 58, 1770), (x, 1685), (x + 58, 1770), (x + 58, 1895)], outline=C1, width=9); d.polygon([(x - 34, 1895), (x - 34, 1785), (x, 1735), (x + 34, 1785), (x + 34, 1895)], fill=C2)
    d.pieslice((x - 62, 540 - 150, x + 62, 540 - 20), 180, 360, fill=C1); d.pieslice((x - 36, 540 - 124, x + 36, 540 - 46), 180, 360, fill=C3); d.rectangle((x - 62, 455, x + 62, 470), fill=C1); leaf(x, 110, math.pi / 2, 130, C1); leaf(x + 64, 245, -math.pi / 2, 110, C2)
N = 6
for k in range(-1, N + 1):   # a vine with great flowers right round the belly
    x0 = k * w / N; pts = [(x0 + t * w / N, 1130 + 190 * math.sin(t * math.tau)) for t in [i / 60 for i in range(61)]]; d.line(pts, fill=C1, width=16, joint="curve")
    for i in range(3, 60, 5):
        x, y = pts[i]; s = 1 if i % 2 else -1; leaf(x, y, s * (1.1 + .4 * math.sin(i)), 135 + 30 * math.sin(i * 2), C1 if i % 3 else C2)
    flower(x0 + w / N * .25, 1000, 190); flower(x0 + w / N * .75, 1290, 170)
    x = x0 + w / N * .27; [petal(x + dx, 1520 + dy, 20, a, 60, C2) for dx, dy in ((0, 0),) for a in [i * math.tau / 7 for i in range(7)]]; beetle(x0 + w / N * .74, 800, 62); leaf(x0 + w / N * .5, 700, .4, 120, C3); leaf(x0 + w / N * .02, 720, 2.4, 120, C3); leaf(x0 + w / N * .5, 1560, -.4, 130, C3); leaf(x0 + w / N * .02, 1600, -2.6, 120, C3)
v = v.filter(ImageFilter.GaussianBlur(1.2)); v.save(O + "/vase.png")
