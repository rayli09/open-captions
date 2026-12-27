from lib import *
from mathutils import noise
fresh(); world("#4a2410", .5); R = random.Random(12)
past = mat("pasta", "#efc878", .36, coat=.35, sss=.25, color2="#e6b862", scale=5); sauce = mat("sauce", "#a81f0c", .22, coat=.8, bump=1.2, bscale=9, color2="#7e1206", scale=5, rvar=.08); meat = mat("meat", "#6a3018", .55, bump=1.6, bscale=12, color2="#451b0c", scale=7, coat=.35); leaf = mat("basil", "#3f7a2a", .4, color2="#2b5c1c", scale=5, sss=.2); plate = mat("plate", "#e9e2d6", .18, coat=.6); steel = mat("steel", "#d4d6da", .13, 1, rvar=.05); wood = mat("wood", "#3a1c0d", .45, color2="#27110a", scale=2, stretch=(.6, 9, 1), bump=.3, bscale=14, coat=.2, rvar=.1); cheese = mat("cheese", "#f7e7bd", .6, sss=.3)
box((0, 0, -.2), (30, 20, .4), wood, bevel=0); lathe([(0, .02), (1.9, .02), (2.3, .06), (3.2, .34), (3.75, .46), (3.78, .52), (3.2, .42), (2.3, .15), (0, .10)], plate, n=128)
def hill(x, y): d = math.hypot(x, y) / 2.75; return .16 + 1.42 * max(0, 1 - d * d) ** .8
def strand(i, tw):
    a = R.uniform(0, math.tau); r = 2.5 * math.sqrt(R.random()); x, y = r * math.cos(a), r * math.sin(a); d = R.uniform(0, math.tau); depth = R.uniform(-.28, .05); p = []; turn = R.uniform(-.35, .35)
    for k in range(34):
        turn = clamp(turn + R.uniform(-.16, .16), -.55, .55); d += turn; x += .20 * math.cos(d); y += .20 * math.sin(d); q = math.hypot(x, y)
        if q > 2.62: d += .9 * (1 if x * math.sin(d) - y * math.cos(d) < 0 else -1) * -1; x *= 2.62 / q; y *= 2.62 / q
        p.append((x, y, max(.16, hill(x, y) + depth + .09 * math.sin(k * .9 + i))))
    return tube(p, .058, past, res=4)
for i in range(150): strand(i, 0)
# sauce and what lies on it
n = 60; v = []
for i in range(n + 1):
    for j in range(n + 1): x, y = (i / n - .5) * 3.6, (j / n - .5) * 3.6; e = math.hypot(x, y) / (1.32 + .38 * noise.noise(Vector((math.atan2(y, x) * 1.4, 0, 3)))); v.append((x, y, hill(x, y) + .07 - .62 * soft((e - .75) / .4) + .10 * noise.noise(Vector((x * 2.6, y * 2.6, 0)))))
mesh(v, [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(n) for j in range(n)], sauce)
for i, (x, y, r) in enumerate([(-1.15, -.75, .44), (1.25, -.55, .47), (-.35, -1.35, .40), (1.0, .8, .42), (-1.2, .55, .42)]): ball((x, y, hill(x, y) + r * .55), r, meat, lumps=.16, seed=i)
for x, y, a in ((.55, -1.25, .6), (.85, -1.45, 2.4), (.35, -1.6, 4.2)):
    vv, ff = [], []
    for k in range(13): u = k / 12; w = .24 * math.sin(math.pi * u ** .85) ** .8; c = .16 * math.sin(math.pi * u); vv += [(u * .72, -w, c * .4 - .05), (u * .72, -w * .5, c + .02), (u * .72, 0, c * .85), (u * .72, w * .5, c + .02), (u * .72, w, c * .4 - .05)]
    for k in range(12): ff += [(k * 5 + j, k * 5 + 5 + j, k * 5 + 6 + j, k * 5 + 1 + j) for j in range(4)]
    o = mesh(vv, ff, leaf, sub=1); o.location = (x, y, hill(x, y) + .16); o.rotation_euler = (.1, -.2, a)
for i in range(120): a, r = R.random() * 6.3, R.random() ** .5 * 1.9; x, y = r * math.cos(a), r * math.sin(a) - .3; box((x, y, hill(x, y) + .15 + .05 * R.random()), (.10, .02, .02), cheese, rot=(R.random() * 3, R.random(), R.random() * 6), bevel=0)
box((0, 9, 4), (40, .2, 20), mat('wall', '#8a4a20', .8, color2='#7a3e18', scale=.8, bump=.3, bscale=20), bevel=0)
# a fork that turns and turns
half = [(.0, 0), (.10, 0), (.13, .5), (.10, 1.4), (.075, 2.4), (.10, 3.0), (.30, 3.35), (.42, 3.75), (.44, 4.3), (.42, 5.35), (.385, 5.45), (.34, 5.35), (.325, 4.35), (.27, 4.22), (.215, 4.35), (.20, 5.40), (.165, 5.50), (.12, 5.40), (.105, 4.35), (.05, 4.22), (0, 4.20)]
fk = empty((0, -.15, 0)); c = D.curves.new("f", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = .025; c.bevel_depth = .03; c.bevel_resolution = 4; s = c.splines.new("POLY"); pts = half + [(-x, y) for x, y in half[::-1][1:-1]]; s.points.add(len(pts) - 1); s.use_cyclic_u = True
for i, (x, y) in enumerate(pts): s.points[i].co = (x, y, 0, 1)
o = link(D.objects.new("fork", c)); c.materials.append(steel); o.rotation_euler = (-math.pi / 2, 0, 0); o.location = (0, 0, 6.55); o.parent = fk
nest = empty((0, -.15, 0))
for i in range(26):
    h0 = R.uniform(1.45, 2.05); rr = R.uniform(.30, .52); a0 = R.uniform(0, 6.3); p = []
    for k in range(40): a = a0 + k * .42; q = k / 39; r = rr * (1 + .25 * math.sin(k * .5 + i)) * (1 + 1.6 * soft((q - .78) / .22)); z = h0 + .16 * math.sin(k * .35 + i * 2) - 1.0 * soft((q - .72) / .28); p.append((r * math.cos(a), r * math.sin(a), z))
    tube(p, .058, past, res=4).parent = nest
def move(f): a = f / FPS * 2.1 + .25; fk.rotation_euler = (.05 * math.sin(a), .10 + .04 * math.cos(a), a); nest.rotation_euler = (0, 0, a); return [fk, nest]
every((0, 72), move)
cam = camera((0, -8.4, 4.9), (0, 0, 2.05), 40, 2.2, focus=(0, -1.3, 1.3))
def cm(f): q = f / 61; cam.location = (0, -8.8 + .7 * q, 5.0 - .15 * q); return [cam]
every((0, 72), cm)
area((-1.5, -7.5, 2.4), (0, 0, 3.6), 2.5, 150, "#fff2dc"); area((0, 5.5, 8.5), (0, 9, 3.5), 2.5, 520, "#ffc07a"); area((-3.5, -6.5, 6.5), (0, 0, 3), 3, 260, "#ffe2b8"); area((-5, 5, 6), (0, 0, 1), 2, 900, "#ffd9a0"); area((5, -3, 6), (0, 0, 1), 2.5, 330, "#ffc58a"); area((1, 6, 3), (0, 0, 1.2), 2, 380, "#ffe9c9")
shoot("title", {"node": [(0, 0, 0)]}, last=61)
