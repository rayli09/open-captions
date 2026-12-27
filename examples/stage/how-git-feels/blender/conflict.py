from lib import *
fresh(); world("#30060a", .5)
red = mat("red", "#c4101c", .35, coat=.6, rvar=.08); green = mat("cream", "#f0e2c0", .32, coat=.7, rvar=.1, color2="#e2d0a8", scale=3); blue = mat("blue", "#123a8c", .32, coat=.7, rvar=.1); brass = mat("brass", "#d9a441", .22, 1, rvar=.1); black = mat("black", "#16120f", .4, coat=.4, rvar=.1); steel = mat("steel", "#9a9ea6", .28, 1, rvar=.12); wood = mat("wood", "#5a2f18", .5, color2="#38190b", scale=3, stretch=(1, 9, 1), bump=.25, bscale=20); lamp = mat("lamp", "#ffd890", glow=30.); wall = mat("wall", "#a30d18", .75, color2="#8c0a14", scale=1.2, bump=.35, bscale=60)
box((0, 0, -.1), (30, 14, .2), mat("table", "#7d0912", .45, color2="#6a0810", scale=2, bump=.1, bscale=30, rvar=.1), bevel=0); box((0, 5, 5), (30, .2, 14), wall, bevel=0)
for y in (-.42, .42): box((0, y, .19), (30, .05, .10), steel, bevel=.012); box((0, y, .145), (30, .12, .03), steel, bevel=.006)
for i in range(-26, 27): box((i * .55, 0, .06), (.24, 1.5, .12), wood, bevel=.02, rot=(0, 0, random.Random(i).uniform(-.03, .03)))
def train(paint, side):
    e = empty(); s = 1
    def P(o): o.parent = e; return o
    # it looks along +x; the nose is at x = 0
    P(cyl((-1.35, 0, 1.05), .50, 1.9, paint, rot=(0, math.pi / 2, 0), bevel=.03)); P(cyl((-.40, 0, 1.05), .53, .10, brass, rot=(0, math.pi / 2, 0), bevel=.03)); P(cyl((-.34, 0, 1.05), .44, .08, black, rot=(0, math.pi / 2, 0), bevel=.03))
    for x in (-.95, -1.55, -2.1): P(cyl((x, 0, 1.05), .515, .05, brass, rot=(0, math.pi / 2, 0), bevel=.012))
    P(lathe([(.13, 0), (.13, .35), (.17, .42), (.25, .58), (.25, .64), (.20, .64), (.15, .45)], black, (-.80, 0, 1.48), bevel=.01)); P(lathe([(.0, .36), (.10, .34), (.19, .22), (.21, .0)][::-1], brass, (-1.55, 0, 1.50)))
    P(box((-1.45, 0, .48), (2.9, .84, .16), black, bevel=.03)); P(box((-2.72, 0, 1.28), (1.0, 1.16, 1.45), paint, bevel=.05)); P(box((-2.72, 0, 2.06), (1.25, 1.36, .10), black, bevel=.04))
    for y in (-1, 1): P(box((-2.72, y * .582, 1.55), (.56, .02, .46), mat("dark", "#241208", .15, coat=1), bevel=.02)); P(box((-2.72, y * .575, 1.55), (.66, .02, .56), brass, bevel=.02)); P(box((-2.72, y * .59, .92), (.72, .02, .30), brass, bevel=.01)); P(box((-2.72, y * .597, .92), (.66, .02, .24), paint, bevel=.01))
    P(cyl((-.24, 0, 1.36), .15, .24, brass, rot=(0, math.pi / 2, 0), bevel=.02)); P(cyl((-.115, 0, 1.36), .12, .02, lamp, rot=(0, math.pi / 2, 0), bevel=0)); P(box((-.12, 0, .55), (.12, 1.1, .20), red, bevel=.02))
    for y in (-.33, .33): P(cyl((.0, y, .55), .05, .2, steel, rot=(0, math.pi / 2, 0), bevel=.01)); P(cyl((.10, y, .55), .13, .05, steel, rot=(0, math.pi / 2, 0), bevel=.02))
    wheels = []
    for x, r in ((-.62, .25), (-1.25, .36), (-1.98, .36), (-2.72, .36)):
        w = empty((x, 0, .24 + r)); w.parent = e; wheels.append((w, r))
        for y in (-.46, .46):
            o = cyl((0, y, 0), r, .10, paint if r < .3 else red, rot=(math.pi / 2, 0, 0), bevel=.02); o.parent = w; o = cyl((0, y * 1.12, 0), r * 1.04, .03, steel, rot=(math.pi / 2, 0, 0), bevel=.01); o.parent = w; o = cyl((0, y * 1.2, 0), r * .82, .04, red, rot=(math.pi / 2, 0, 0), bevel=.01); o.parent = w; o = cyl((0, y * 1.28, 0), .07, .08, brass, rot=(math.pi / 2, 0, 0), bevel=.02); o.parent = w; o = cyl((r * .55, y * 1.32, 0), .04, .10, steel, rot=(math.pi / 2, 0, 0), bevel=.01); o.parent = w
            for k in range(8): o = box((0, y * 1.24, 0), (r * 1.6, .03, .05), brass, bevel=.008, rot=(0, k * math.pi / 8, 0)) if k < 4 else None; 
            for o in [o for o in D.objects if o.type == "MESH" and o.parent is None and abs(o.location.x) < 1e-6 and abs(o.location.y - y * 1.24) < 1e-6 and abs(o.location.z) < 1e-6]: o.parent = w
    for y in (-.62, .62): P(box((-1.98, y, .52), (1.56, .04, .07), steel, bevel=.01))
    # a wind-up key on its back
    k = empty((-3.22, 0, 1.1)); k.parent = e; o = cyl((-.12, 0, 0), .05, .3, brass, rot=(0, math.pi / 2, 0)); o.parent = k
    for y in (-1, 1):
        o = tube([(-.3, y * (.19 + .17 * math.cos(a)), .15 * math.sin(a)) for a in [j * math.tau / 14 for j in range(14)]], .04, brass, cyclic=True); o.parent = k
    return e, wheels, k
A, wa, ka = train(blue, -1); B, wb, kb = train(green, 1); B.rotation_euler = (0, 0, math.pi)
puffs = [ball((0, 0, 0), .2, mat("steam", "#ffffff", 1., sss=.6), lumps=.5, seed=i) for i in range(16)]
HIT = 21
def where(f):  # how far each nose is from the middle
    s = (f - HIT) / FPS
    if s < 0: return .13 + 3.3 * -s
    d = .13
    for hop, start, long in ((.42, 0, .30), (.17, .40, .22), (.06, .70, .16)):
        if start < s < start + long: d += hop * 4 * ((s - start) / long) * (1 - (s - start) / long)
    return d + .02 * abs(math.sin(s * 40)) * (s < 1.6)
def move(f):
    d, s = where(f), (f - HIT) / FPS; kick = max(0, math.exp(-5 * s) * math.sin(26 * s)) * .10 if s > 0 else 0; jump = .0
    A.location = (-d, 0, jump); B.location = (d, 0, jump); A.rotation_euler = (0, -kick, 0); B.rotation_euler = (0, -kick, math.pi)
    for ws in (wa, wb):
        for w, r in ws: w.rotation_euler = (0, -(d if s < 0 else .13 - 2.4 * s) / r, 0)
    for k in (ka, kb): k.rotation_euler = (f * .22, 0, 0)
    for i, p in enumerate(puffs):
        side, j = (-1, 1)[i % 2], i // 2; t = (s - j * .11 + .55) if j < 8 else -1; t = t % 1.0 if s < 1.6 and t > 0 else t; p.location = (side * (d + .80) + side * t * .35, 0, 2.15 + t * 1.5); k = clamp(t * 4) * (1 - clamp(t)) * 1.5 + .001 if t > 0 else .001; p.scale = (k, k, k); p.rotation_euler = (i, t, i * 2)
    return [A, B, ka, kb, *[w for w, _ in wa + wb], *puffs]
every((0, 60), move)
area((-5, -5, 7), (0, 0, 1), 3, 900, "#ffe0bc"); area((6, -2, 5), (0, 0, 1), 2, 500, "#ffb080"); area((0, 4, 7), (0, 0, 1), 5, 260, "#ff5040"); 
camera((0, -9.6, 1.7), (0, 0, 1.42), 46, 2.2, focus=(0, -.6, 1.3))
shoot("conflict", {"left": [(-7, -.66, .24), (-.13, -.66, .24)], "right": [(7, -.66, .24), (.13, -.66, .24)], "node": [(0, -.66, 1.36)], "rail": [(-9, -.42, .24), (9, -.42, .24)]})
