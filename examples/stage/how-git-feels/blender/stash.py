from lib import *
fresh(); world("#355f45", .55); R = random.Random(6)
wall = mat("wall", "#2f6b4a", .7, bump=.15, bscale=40); cream = mat("cream", "#efe5d0", .5, coat=.2); 
box((0, 4.6, 4), (30, .2, 8), wall, bevel=0); box((0, 4.44, .42), (30, .12, .84), cream, bevel=.04); box((0, 4.40, 2.9), (30, .10, .10), cream, bevel=.03)
for i in range(-7, 8): box((i * 2.05, 4.46, 1.85), (1.6, .05, 1.55), cream, bevel=.02); box((i * 2.05, 4.44, 1.85), (1.44, .06, 1.39), wall, bevel=.03)
woods = [mat(f"o{i}", c, .32, coat=.3, color2=d, scale=2.5, stretch=(.5, 7, 1), rvar=.08) for i, (c, d) in enumerate([("#a5672f", "#8a5224"), ("#b57538", "#9a5f2b"), ("#96592a", "#7c481f")])]
for j in range(-8, 9):
    x = -10 + R.uniform(-1, 1)
    while x < 10: l = R.uniform(2, 3.4); box((x + l / 2, j * .52, -.05), (l - .015, .505, .1), R.choice(woods), bevel=.008); x += l
# the rug
X0, X1, Y0, Y1 = -1.9, 5.2, -2.1, 2.1; NX, NY = 230, 136; pal = [mat("r0", "#a3202b", .95, sheen=.5, bump=1.2, bscale=90), mat("r1", "#f1dfba", .95, sheen=.5, bump=1.2, bscale=90), mat("r2", "#1e3a5f", .95, sheen=.5, bump=1.2, bscale=90), mat("r3", "#d99a34", .95, sheen=.5, bump=1.2, bscale=90)]
def pattern(i, j):
    e = min(i, NX - 1 - i, j, NY - 1 - j)
    if e < 5: return 2
    if e < 7: return 3
    if e < 17: k = (i + j) % 12 if 1 else 0; return 1 if abs((i if j < 17 or j > NY - 18 else j) % 12 - 6) + abs(e - 12) < 6 else 0
    if e < 19: return 3
    if e < 21: return 2
    a, b = (i - 21) % 36 - 18, (j - 21) % 47 - 23; d = abs(a) / 17 + abs(b) / 22
    return 3 if d < .22 else 0 if d < .42 else 1 if d < .56 else 2 if d < .95 else 0
v = [(X0 + (X1 - X0) * i / NX, Y0 + (Y1 - Y0) * j / NY, .02) for i in range(NX + 1) for j in range(NY + 1)]; me = D.meshes.new("rug"); me.from_pydata(v, [], [(i * (NY + 1) + j, (i + 1) * (NY + 1) + j, (i + 1) * (NY + 1) + j + 1, i * (NY + 1) + j + 1) for i in range(NX) for j in range(NY)]); rug = link(D.objects.new("rug", me)); [me.materials.append(m) for m in pal]
for i in range(NX):
    for j in range(NY): p = me.polygons[i * NY + j]; p.material_index = pattern(i, j); p.use_smooth = True
so = rug.modifiers.new("t", "SOLIDIFY"); so.thickness = .035; so.offset = -1
fr = [tube([(X0, Y0 + (Y1 - Y0) * (k + .5) / 60, .02), (X0 - .08, 0, .02), (X0 - .16, 0, .015), (X0 - .24, 0, .012)], .014, D.materials["r1"], [1.6, 1, 1, .8]) for k in range(60)]
# the mess
junk = []
kinds = ["ball", "sock", "box", "can", "ball", "box", "brick", "can", "ball", "duck", "box", "ball"]
cols = ["#e8e4da", "#d8402f", "#f0b429", "#3a78b5", "#e8e4da", "#7a4fa0", "#d8402f", "#2f9a6a", "#e8e4da", "#f0b429", "#c98a4a", "#e8e4da"]
for i, (k, c) in enumerate(zip(kinds, cols)):
    m = mat(f"j{i}", c, .6 if k in ("ball", "sock") else .3, coat=0 if k in ("ball", "sock") else .4); r = .17 + .05 * R.random()
    if k == "ball": o = ball((0, 0, 0), r * 1.1, m, lumps=.7, seed=i); o.data.polygons.foreach_set("use_smooth", [False] * len(o.data.polygons))
    elif k == "box": o = box((0, 0, 0), (.34, .30, .30), m, bevel=.02)
    elif k == "can": o = cyl((0, 0, 0), .13, .36, m, bevel=.02)
    elif k == "brick": o = box((0, 0, 0), (.44, .24, .16), m, bevel=.012); [setattr(cyl((x, y, .10), .045, .05, m, bevel=.01), "parent", o) for x in (-.15, -.05, .05, .15) for y in (-.055, .055)]
    elif k == "duck": o = ball((0, 0, 0), .17, m, (1.2, .9, .8)); h = ball((.12, 0, .20), .11, m); h.parent = o; b = ball((.24, 0, .19), .05, mat("bk", "#e8641c", .4), (1.2, 1.2, .5)); b.parent = o
    else: o = tube([(0, 0, .28), (0, 0, .08), (.02, 0, -.08), (.12, 0, -.12), (.30, 0, -.12)], .085, m, [1, 1, 1.05, 1.05, .9])
    junk.append((o, R.uniform(-1.1, .8), R.uniform(-.75, .75), R.random() * 6, .15))
# the broom
br = empty(); P = lambda o: (setattr(o, "parent", br), o)[1]; hold = mat("hold", "#d8a25a", .35, coat=.5, color2="#c48c44", scale=2, stretch=(6, 6, .5)); P(box((0, 0, .52), (.20, 1.9, .16), mat("head", "#c0262e", .3, coat=.7), bevel=.05)); P(tube([(0, 0, .55), (-.9, 0, 2.2), (-2.2, 0, 4.6), (-3, 0, 6)], .055, hold)); bris = mat("bris", "#e6cf9a", .8)
for i in range(6):
    for k in range(56): y = -.9 + 1.8 * k / 55 + R.uniform(-.01, .01); x = -.07 + .028 * i; P(tube([(x, y, .46), (x * 1.5 + .0, y * 1.01, .25), (x * 2 - .10 + R.uniform(-.02, .02), y * 1.03, .02)], .008, bris, res=1))
def push(f): s = f / FPS; return -5.4 + 2.05 * soft((s - .0) / .55) + 1.35 * soft((s - .62) / .42) - 3.6 * soft((s - 1.18) / .5)
def far(f): return max(push(k) for k in range(0, int(max(0, f)) + 1)) if f == int(f) else push(f)
def heap(f): s = f / FPS; g = soft((s - .72) / .38); w = s - 1.10; return 1.12 * g + (.16 * math.exp(-4 * w) * math.sin(17 * w) if w > 0 else 0) + (.07 * math.exp(-9 * abs(s - 1.75)) + .10 * math.exp(-9 * abs(s - 2.1))) * g
def move(f):
    x = push(f); top = far(f); br.location = (x, 0, .02 + (.5 * soft((f / FPS - 1.18) / .4))); br.rotation_euler = (0, -.05 + .10 * math.sin(f * .5) * .3, 0); r = [br]
    for i, (o, dx, y, a, z) in enumerate(junk):
        at = -2.35 + dx * 1.05; edge = top + .28 + .30 * (i % 4); p = max(at, edge); rolled = (p - at); inn = soft((p + 2.0) / .5); p += 1.5 * soft((top + 2.45) / .55) * (1 if edge > at else 0); o.location = (p, y * (1 - .1 * rolled), z + .03 + .10 * abs(math.sin(rolled * 5)) * (rolled > .02)); o.rotation_euler = (a + rolled * 3, a * 2 + rolled * 4 * .5, a); r.append(o)
    return r
every((0, 60), move)
from mathutils import noise
def rugz(x, y, h, lift): return .035 + h * math.exp(-((x + .1) / .98) ** 4 * .9 - (y / 1.25) ** 4 * .8) * (1 + .10 * noise.noise(Vector((x * 3, y * 3, 0)))) + lift * math.exp(-((x - X0) / .5) ** 2) * math.exp(-(y / 1.3) ** 4) + .012 * math.sin(x * 3 + y)
def before(f):
    h = heap(f); s = f / FPS; lift = .62 * soft((s - .50) / .2) * (1 - soft((s - 1.12) / .25)); me = rug.data
    for q in me.vertices: q.co.z = rugz(q.co.x, q.co.y, h, lift)
    me.update()
    for k, t in enumerate(fr):
        y = Y0 + (Y1 - Y0) * (k + .5) / 60; z = rugz(X0, y, h, lift)
        for a, p in enumerate(t.data.splines[0].points): p.co = (X0 - .08 * a, y + .02 * math.sin(k * 5 + a), max(.02, z - .02 * a - (z - .03) * (a / 3) ** 2 * .6), 1)
area((-5, -5, 6), (0, 0, .5), 2.2, 850, "#ffe6bd"); area((5, -3, 4), (0, 0, .5), 3, 200, "#bfe8d0"); area((3, 3.5, 6), (0, 0, 0), 2, 260, "#fff0d0")
camera((.2, -8.8, 2.5), (.2, 0, 1.15), 41, 2.4, focus=(0, -1.2, .6))
hump = [(x, 0, rugz(x, 0, 1.12, 0)) for x in [X0 + (X1 - X0) * i / 60 for i in range(61)]]
shoot("stash", {"floor": [(-9, 0, .03)] + hump + [(9, 0, .03)], "node": [(-.1, 0, 1.17)]}, before=before)
