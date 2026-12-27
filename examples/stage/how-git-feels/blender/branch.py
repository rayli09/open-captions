from lib import *
fresh(); world("#4a7fb0", .8, "#0d2348"); R = random.Random(4)
bark = mat("bark", "#3b2a20", .85, color2="#1d140f", scale=7, stretch=(.6, 3, 3), bump=1.6, bscale=16); leaf = mat("leaf", "#4d6b3a", .5, color2="#2c4427", scale=4, sss=.2); eyeb = mat("eye", "#050505", .08, coat=1); beak = mat("beak", "#e09a24", .35); leg = mat("leg", "#8a5a30", .6)
# the branch, in points along x; bend(x) is how far it goes down
BASE = [(-6.4 + i * .5, 0, -.35 + 1.05 * soft(i / 22) + .05 * math.sin(i * 1.7)) for i in range(23)]; RAD = [mix(.34, .055, (i / 22) ** .8) for i in range(23)]
LAND = [9, 17, 25, 33, 41]; SEAT = [1.35, 2.35, .35, 3.25, -.6]; KG = [.32, .46, .26, .62, .30]
def load(f):
    y = 0
    for a, k in zip(LAND, KG):
        s = (f - a) / FPS
        if s > 0: y += k * (1 - math.exp(-4.2 * s) * math.cos(15 * s))
    return y
def bend(x, l): u = clamp((x + 6.4) / 11, 0, 1.2); return -l * u ** 2.2
def zat(x): 
    i = clamp((x + 6.4) / .5, 0, 21.999); k = int(i); return mix(BASE[k][2], BASE[k + 1][2], i - k)
limb = tube(BASE, 1, bark, RAD, res=8); twigs = []
for k, (i, up, n) in enumerate([(8, .7, 6), (12, -.5, 5), (15, .75, 6), (18, .55, 5), (20, -.45, 4), (21, .5, 5)]):
    p = Vector(BASE[i]); pts = [p + Vector((.28 * j, (.16 * j) * (1 if k % 2 else -1) * .8 + .3 * j * .3, up * .26 * j - .012 * j * j)) for j in range(n)]; o = tube(pts, 1, bark, [RAD[i] * .55 * (1 - j / n) + .012 for j in range(n)], res=4); twigs.append((o, [Vector(q) for q in pts])); 
    for j in range(1, n):
        for s in (-1, 1):
            l = .30 + .12 * R.random(); v = []; fc = []
            for a in range(7):
                u = a / 6; w = .115 * math.sin(u * math.pi) ** .8; v += [(u * l, -w, .03 * math.sin(u * 3)), (u * l, 0, -.02), (u * l, w, .03 * math.sin(u * 3))]
            for a in range(6): fc += [(a * 3, a * 3 + 3, a * 3 + 4, a * 3 + 1), (a * 3 + 1, a * 3 + 4, a * 3 + 5, a * 3 + 2)]
            o = mesh(v, fc, leaf, sub=1); o.rotation_euler = (R.uniform(-.8, .8), R.uniform(-.2, 1.1), s * R.uniform(.4, 1.3)); o["base"] = list(pts[j]); twigs.append((o, None))
def bird(c1, c2, size, look):
    e = empty(); body = mat("b", c1, .75, color2=c1, sheen=.6, bump=.5, bscale=22, scale=6); belly = mat("c", c2, .8, sheen=.6, bump=.5, bscale=22); P = lambda o: (setattr(o, "parent", e), o)[1]
    P(ball((0, 0, .36), .34, body, (1.05, .92, 1))); P(ball((.07, -.10, .32), .30, belly, (.98, .86, .95))); P(ball((.12, 0, .70), .235, body)); P(ball((.20, -.05, .64), .17, belly, (.9, 1, .8)))
    for y in (-1, 1): P(ball((.255, y * .125, .76), .043, eyeb)); P(ball((.285, y * .14 - .008, .778), .010, mat("w", "#ffffff", glow=2.)))
    P(lathe([(.062, 0), (.045, .08), (.0, .17)], beak, (.325, 0, .70), (0, math.pi / 2 + .1, 0), 24)); P(box((-.42, 0, .30), (.42, .17, .035), body, (0, .38, 0), bevel=.015))
    for y in (-.09, .09): P(cyl((.02, y, .03), .018, .16, leg, bevel=0)); P(cyl((.06, y, -.02), .017, .16, leg, rot=(0, math.pi / 2, 0), bevel=0))
    w = []
    for y in (-1, 1): h = empty((-.02, y * .28, .46)); h.parent = e; o = ball((-.06, y * .03, -.06), .26, body, (1.15, .22, .72), (0, .35, 0)); o.parent = h; w.append(h)
    e.scale = (size,) * 3; e.rotation_euler = (0, 0, look); return e, w
birds = [bird("#c8321e", "#f0d8c0", 1.0, -.7), bird("#e0a21c", "#fbe9b0", 1.12, math.pi + .4), bird("#2f6fb5", "#e8b58a", .92, -.35), bird("#6a4a86", "#d8c4e2", 1.5, math.pi + .45), bird("#2f8a62", "#dff0c8", .86, -1.1)]
def move(f):
    l = load(f); r = []
    for (e, w), a, x in zip(birds, LAND, SEAT):
        s = (a - f) / FPS; up = max(0, s); y = zat(x) + RAD[int((x + 6.4) / .5)] * .9 + bend(x, l) + .02; e.location = (x - up * 2.6, -up * .5, y + 6.2 * up ** 1.15 if s > 0 else y); squash = 1 - .16 * math.exp(-7 * -s) * math.cos(20 * -s) if s <= 0 else 1.05; k = e["k"] if "k" in e else e.scale[0]; e["k"] = k; e.scale = (k * (2 - squash), k * (2 - squash), k * squash); e.rotation_euler[1] = .2 * bend(1, l) * -.4 * (1 if s <= 0 else 0)
        flap = 1.25 * (.5 + .5 * math.sin(f * 1.9)) if s > -.10 else .12 * math.exp(6 * s) ; w[0].rotation_euler = (-flap * 1.3, 0, 0); w[1].rotation_euler = (flap * 1.3, 0, 0); r += [e, *w]
    return r
every((0, 72), move)
def before(f):
    l = load(f); s = limb.data.splines[0]
    for i, p in enumerate(BASE): s.points[i].co = (p[0], p[1], p[2] + bend(p[0], l), 1)
    for o, pts in twigs:
        if pts:
            for i, p in enumerate(pts): o.data.splines[0].points[i].co = (p.x, p.y, p.z + bend(p.x, l), 1)
        else: b = o["base"]; o.location = (b[0], b[1], b[2] + bend(b[0], l))
trunk = tube([(-5.9, .3, -7), (-6.0, .25, -2), (-6.1, .2, 1), (-6.4, .2, 7)], 1, bark, [1.0, .85, .8, .7])
moon = cyl((4.6, 30, 8.2), 4.2, .1, mat("moon", "#dfe9ff", glow=2.2), rot=(math.pi / 2, 0, 0), bevel=0); hill = mat("hill", "#0c1f38", 1)
for i in range(26): x = -17 + i * 1.4; h = R.uniform(4, 8); lathe([(1.6, 0), (1.1, h * .3), (.7, h * .6), (.0, h)], mat("far", "#1b4470" if i % 2 else "#2c5f92", 1.), (x, 16 + 5 * (i % 3), -7.5), n=9, smooth=False)
area((5, 6, 6), (0, 0, 0), 3, 1500, "#a9c8ff"); area((-4, -7, 3), (1, 0, 0), 4, 800, "#ffcf9a"); area((6, -5, -2), (1, 0, 0), 3, 120, "#7fa8ff")
for i in range(90): ball((R.uniform(-24, 24), 40, R.uniform(3, 20)), R.uniform(.02, .055), D.materials.get("star") or mat("star", "#dfe9ff", glow=5.))
camera((.55, -8.8, .9), (.55, 0, .75), 42, 1.6, focus=(1, -.2, 0))
shoot("branch", {"trunk": [(-6.05, 0, -4), (-6.05, 0, 5)], "limb": [(p[0], 0, p[2]) for p in BASE], "nodes": [(x, 0, zat(x)) for x in SEAT]}, last=68, before=before)
