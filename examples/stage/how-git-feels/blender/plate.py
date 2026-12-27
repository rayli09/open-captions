from lib import *
from mathutils import noise
fresh(); world("#4a2410", .5); R = random.Random(12)
past = mat("pasta", "#efc878", .36, coat=.35, sss=.25, color2="#e6b862", scale=5); sauce = mat("sauce", "#a81f0c", .22, coat=.8, bump=1.2, bscale=9, color2="#7e1206", scale=5, rvar=.08); meat = mat("meat", "#6a3018", .55, bump=1.6, bscale=12, color2="#451b0c", scale=7, coat=.35); leaf = mat("basil", "#3f7a2a", .4, color2="#2b5c1c", scale=5, sss=.2); plate = mat("plate", "#e9e2d6", .18, coat=.6); steel = mat("steel", "#d4d6da", .13, 1, rvar=.05); wood = mat("wood", "#3a1c0d", .45, color2="#27110a", scale=2, stretch=(.6, 9, 1), bump=.3, bscale=14, coat=.2, rvar=.1); cheese = mat("cheese", "#f7e7bd", .6, sss=.3)
box((0, 0, -.2), (30, 20, .4), wood, bevel=0); lathe([(0, .02), (1.9, .02), (2.3, .06), (3.2, .34), (3.75, .46), (3.78, .52), (3.2, .42), (2.3, .15), (0, .10)], plate, n=128)
def smear(cx, cy, w, h, m, seed, up=.10):
    n = 56; v = []
    for i in range(n + 1):
        for j in range(n + 1): u, q = i / n - .5, j / n - .5; e = math.hypot(u, q) * 2 / (.62 + .42 * noise.noise(Vector((u / (math.hypot(u, q) + 1e-6) * 1.15, q / (math.hypot(u, q) + 1e-6) * 1.15, seed))) + .10 * noise.noise(Vector((u * 14, q * 14, seed)))); v.append((cx + u * w, cy + q * h, up + .055 - .11 * soft((e - .82) / .3) + .012 * noise.noise(Vector((u * 12, q * 12, seed)))))
    mesh(v, [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(n) for j in range(n)], m)
smear(-.5, .25, 3.1, 2.3, sauce, 4); smear(.9, -.75, 1.5, 1.0, sauce, 9)
for i in range(9): a, r = i * 2.4, .7 + 1.1 * R.random(); smear(r * math.cos(a), r * math.sin(a), .22, .18, sauce, i + 20)
tube([(-1.5, -.9, .16), (-1.1, -1.25, .17), (-.6, -1.1, .17), (-.3, -1.35, .17), (.1, -1.15, .17), (.15, -.85, .17)], .058, past)
vv, ff = [], []
for k in range(13): u = k / 12; w = .24 * math.sin(math.pi * u ** .85) ** .8; c = .16 * math.sin(math.pi * u); vv += [(u * .72, -w, c * .4 - .03), (u * .72, -w * .5, c + .02), (u * .72, 0, c * .85), (u * .72, w * .5, c + .02), (u * .72, w, c * .4 - .03)]
for k in range(12): ff += [(k * 5 + j, k * 5 + 5 + j, k * 5 + 6 + j, k * 5 + 1 + j) for j in range(4)]
o = mesh(vv, ff, leaf, sub=1); o.location = (-1.2, .1, .17); o.rotation_euler = (.1, 0, .7)
box((0, 9, 4), (40, .2, 20), mat('wall', '#8a4a20', .8, color2='#7a3e18', scale=.8, bump=.3, bscale=20), bevel=0)
# a fork that turns and turns
half = [(.0, 0), (.10, 0), (.13, .5), (.10, 1.4), (.075, 2.4), (.10, 3.0), (.30, 3.35), (.42, 3.75), (.44, 4.3), (.42, 5.35), (.385, 5.45), (.34, 5.35), (.325, 4.35), (.27, 4.22), (.215, 4.35), (.20, 5.40), (.165, 5.50), (.12, 5.40), (.105, 4.35), (.05, 4.22), (0, 4.20)]
fk = empty((0, -.15, 0)); c = D.curves.new("f", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = .025; c.bevel_depth = .03; c.bevel_resolution = 4; s = c.splines.new("POLY"); pts = half + [(-x, y) for x, y in half[::-1][1:-1]]; s.points.add(len(pts) - 1); s.use_cyclic_u = True
for i, (x, y) in enumerate(pts): s.points[i].co = (x, y, 0, 1)
o = link(D.objects.new("fork", c)); c.materials.append(steel); o.rotation_euler = (-math.pi / 2, 0, 0); o.location = (0, 0, 6.55); o.parent = fk
nest = empty((0, 0, 0))
# the fork is laid down: its tines on the plate, its handle over the edge
o.parent = None; o.location = (3.25, -2.55, .72); o.rotation_euler = (.10, 0, .92); fk.location = (0, 0, 0)
cam = camera((0, -8.4, 4.9), (0, 0, 2.05), 40, 2.2, focus=(0, -1.3, 1.3))
def cm(f): q = f / 61; cam.location = (0, -8.8 + .7 * q, 5.0 - .15 * q); return [cam]
every((0, 72), cm)
area((-1.5, -7.5, 2.4), (0, 0, 3.6), 2.5, 150, "#fff2dc"); area((0, 5.5, 8.5), (0, 9, 3.5), 2.5, 520, "#ffc07a"); area((-3.5, -6.5, 6.5), (0, 0, 3), 3, 260, "#ffe2b8"); area((-5, 5, 6), (0, 0, 1), 2, 900, "#ffd9a0"); area((5, -3, 6), (0, 0, 1), 2.5, 330, "#ffc58a"); area((1, 6, 3), (0, 0, 1.2), 2, 380, "#ffe9c9")
shoot("plate", {"node": [(0, 0, 0)]}, last=61)
