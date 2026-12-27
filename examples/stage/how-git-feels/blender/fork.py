from lib import *
fresh(); world("#ff9c33", 1.0, "#3a90d0"); R = random.Random(2)
sand = mat("sand", "#d9974e", .95, color2="#b9723a", scale=.35, bump=1.2, bscale=5); tar = mat("tar", "#3a3634", .8, color2="#2b2827", scale=2, bump=.6, bscale=60); white = mat("white", "#f5ead2", .7); steel = mat("steel", "#c9ccd2", .16, 1, rvar=.05)
g = 80; n = 90; v = [(x, y, z) for i in range(n) for j in range(n) for x, y in [((i / (n - 1) - .5) * 2 * g, (j / (n - 1)) * 1.5 * g - 20)] for z in [0]]
from mathutils import noise
v = [(x, y, (0 if y < 26 else (1 - math.exp(-(y - 26) / 30)) * 7 * (.35 + abs(noise.noise(Vector((x * .045, y * .045, 0)))) * 2.2)) - .02) for x, y, _ in v]; mesh(v, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(n - 1) for j in range(n - 1)], sand)
def way(s, side): return Vector((0, s, 0)) if s < 0 else Vector((side * (.055 * s ** 1.75), s * .93, 0))
def ribbon(side, off, w, z, m, a, b, step=.4):
    v, f, s = [], [], a
    while s <= b: p, q = way(s, side), way(s + .05, side); t = (q - p).normalized(); r = Vector((t.y, -t.x, 0)); v += [p + r * (off - w) + Vector((0, 0, z)), p + r * (off + w) + Vector((0, 0, z))]; s += step
    k = len(v) // 2; mesh(v, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(k - 1)], m)
for side in (-1, 1):
    ribbon(side, 0, 1.15, .015 + .002 * side, tar, -14, 34); 
    for off in (-1.02, 1.02):
        if off * side > 0: ribbon(side, off, .035, .025, white, -14, 34)
        else: ribbon(side, off, .035, .025, white, 5.9, 34)
    for k in range(0, 26): 
        a = -13.4 + k * 1.8
        if a < -1.0 and side > 0 or a > 2.4: ribbon(side, 0, .04, .027, white, a, a + .9, .3)
# the fork
half = [(.0, 0), (.10, 0), (.13, .5), (.10, 1.4), (.075, 2.4), (.10, 3.0), (.30, 3.35), (.42, 3.75), (.44, 4.3), (.42, 5.35), (.385, 5.45), (.34, 5.35), (.325, 4.35), (.27, 4.22), (.215, 4.35), (.20, 5.40), (.165, 5.50), (.12, 5.40), (.105, 4.35), (.05, 4.22), (0, 4.20)]
c = D.curves.new("f", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; c.extrude = .025; c.bevel_depth = .03; c.bevel_resolution = 4; s = c.splines.new("POLY"); pts = half + [(-x, y) for x, y in half[::-1][1:-1]]; s.points.add(len(pts) - 1)
for i, (x, y) in enumerate(pts): s.points[i].co = (x, y, 0, 1)
s.use_cyclic_u = True; o = link(D.objects.new("fork", c)); c.materials.append(steel); o.rotation_euler = (math.pi / 2 - .03, 0, 0); FY = 3.1; o.location = (0, FY, -.5); o.scale = (1.15, .92, 1.1)
for i in range(70): a, r = R.random() * 6.28, R.random() ** .6 * .8; ball((math.cos(a) * r, FY + math.sin(a) * r * .8, .0), .05 + .12 * R.random(), sand, lumps=.5, seed=i)
cac = mat("cactus", "#4b7a3f", .7, color2="#36602f", bump=.6, bscale=12)
for x, y, h in ((-5.2, 5.5, 1.6), (6.3, 9, 2.3), (-10, 17, 2.4), (3.9, 1.0, .9), (12, 15, 2)):
    tube([(x, y, -.1), (x, y, h * .5), (x, y, h * .9), (x, y, h)], .15 * h ** .5, cac)
    for d, z in ((-1, .38), (1, .55)): tube([(x, y, h * z), (x + d * .28 * h, y, h * z), (x + d * .32 * h, y, h * (z + .1)), (x + d * .32 * h, y, h * (z + .34))], .10 * h ** .5, cac)
# a small car
car = empty(); P = lambda o: (setattr(o, "parent", car), o)[1]; red = mat("red", "#c3202a", .25, coat=1.); glass = mat("glass", "#16222c", .08, coat=1); chrome = mat("chrome", "#dddddd", .12, 1); stop = mat("stop", "#ff2a18", .3, glow=6.); rubber = mat("rubber", "#141414", .8)
P(box((0, 0, .36), (.84, 1.72, .30), red, bevel=.11, seg=5)); P(box((0, .02, .60), (.68, .92, .32), glass, bevel=.12, seg=5)); P(box((0, .02, .735), (.60, .72, .07), red, bevel=.03)); P(box((0, -.84, .25), (.80, .10, .09), chrome, bevel=.03)); 
for x in (-.3, .3): P(cyl((x, -.862, .40), .07, .03, stop, rot=(math.pi / 2, 0, 0), bevel=.01))
for x in (-.40, .40):
    for y in (-.55, .55): P(cyl((x, y, .19), .19, .13, rubber, rot=(0, math.pi / 2, 0), bevel=.03)); P(cyl((x * 1.17, y, .19), .10, .02, chrome, rot=(0, math.pi / 2, 0), bevel=.01))
for x, c1, l in ((-.16, "#7a4a28", .5), (.18, "#a87440", .34)): P(box((x, .02, .84), (.27, l, .15), mat("bag", c1, .7), bevel=.03))
car.scale = (1.15,) * 3
def move(f):
    s = f / FPS; stop_ = .75
    if s < stop_: y = -.9 - 5.2 * (1 - s / stop_) ** 1.7; turn = 0
    else: t = s - stop_; y = -.9 - (2.6 * soft((t - 1.0) / .75) ** 1.2 if t > 1.0 else 0); turn = .42 * math.sin(t * 2 * math.pi / .5) * (t < 1.0) * (1 if t < .5 else .9)
    x = -math.sin(turn) * .35; nose = .10 * math.exp(-6 * (s - stop_)) * math.sin(18 * (s - stop_)) if s > stop_ else 0
    car.location = (x, y + .6, 0); car.rotation_euler = (-nose, 0, turn); return [car]
every((0, 60), move)
sun((.75, -.42, -.36), 5.5, "#ffc27a", .015); area((0, -10, 8), (0, 2, 0), 6, 300, "#9fc0ff")
camera((0, -9.0, 3.4), (0, 3.0, 1.95), 32, 5.6, focus=(0, 1, .6))
shoot("fork", {"stem": [(0, -8 + i, .03) for i in range(9)], "left": [way(i * .8, -1) for i in range(24)], "right": [way(i * .8, 1) for i in range(24)], "node": [(0, 0, .03)]})
