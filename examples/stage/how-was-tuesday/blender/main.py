# Variously, the six things that jump out of the pages. python main.py [name [picture ...]]   env: WIDE=900 SPP=32 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); N = 30; V = Vector; TAU = math.tau
def start():
    s = fresh(); s.render.use_motion_blur = False; s.render.film_transparent = True; s.view_settings.look = "AgX - Punchy"; s.view_settings.exposure = .35; world("#ffffff", .75)
    area((-4, -5, 7), (0, 0, 1), 4, 900, "#fff3e0"); area((6, -2, 3), (0, 0, 1), 3, 260, "#dfeaff"); area((1, 6, 5), (0, 0, 1), 3, 420); camera((0, -9.2, 3.6), (0, 0, 1.25), 50, 22); return s
def plastic(n, c, rough=.22, coat=.6): return mat(n, c, rough, coat=coat)
def phone(m):   # a red desk telephone; the receiver jumps when it rings
    red, dark, cream, steel = plastic("red", "#d8261c"), plastic("dark", "#1c1a1d"), plastic("cream", "#fff3dc"), mat("st", "#dddde2", .15, metal=1.); r = m
    v = [(-1.25, -1.0, 0), (1.25, -1.0, 0), (1.25, .9, 0), (-1.25, .9, 0), (-.95, -.55, .75), (.95, -.55, .75), (.8, .6, 1.25), (-.8, .6, 1.25)]; mesh(v, [(3, 2, 1, 0), (0, 1, 5, 4), (4, 5, 6, 7), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], red, bevel=.22, seg=6, parent=r)
    d = empty((0, -.12, 1.02)); d.parent = r; d.rotation_euler = (.42, 0, 0); cyl((0, 0, .02), .62, .1, cream, bevel=.03, parent=d); cyl((0, 0, .1), .56, .06, steel, bevel=.02, parent=d); cyl((0, 0, .15), .22, .04, red, bevel=.015, parent=d)
    for i in range(10): a = -.6 - i * .5; cyl((.4 * math.cos(a), .4 * math.sin(a), .135), .075, .02, dark, bevel=.004, parent=d, n=24)
    for s in (-1, 1): box((s * .72, .52, 1.35), (.16, .42, .4), red, bevel=.06, parent=r)
    h = empty((0, .5, 1.72)); h.parent = r; tube([(-1.25, 0, -.12), (-1.0, 0, .14), (-.5, 0, .27), (0, 0, .3), (.5, 0, .27), (1.0, 0, .14), (1.25, 0, -.12)], .17, red, parent=h)
    for s in (-1, 1): lathe([(.0, .1), (.28, .08), (.36, -.1), (.36, -.26), (.0, -.28)], red, (s * 1.2, 0, -.1), (0, s * -.25, 0), n=48, parent=h, bevel=.02)
    tube([(-1.32 + .09 * math.cos(i * 1.25) - .35 * math.sin(i / 89 * math.pi), .45 + .09 * math.sin(i * 1.25), 1.4 - i * .0135) for i in range(90)], .035, dark, parent=r, res=3)
    def move(k): q = k % 8; h.location = (0, .5, 1.72 + (.2 if q < 4 else 0) * (1 - k / 40)); h.rotation_euler = (0, .1 * math.sin(k * 2.3) * (q < 4), 0)
    return move
def buoy(m):   # a lifebuoy with a rope
    w, r, rope = plastic("w", "#fffaf0", .35, .3), plastic("r", "#f04a1d", .35, .3), mat("rope", "#d9b071", .9, bump=.6, bscale=30); g = empty((0, 0, 1.35)); g.parent = m; g.rotation_euler = (math.pi / 2, 0, 0)
    for i in range(8):
        a0, a1 = i * TAU / 8 + .39, (i + 1) * TAU / 8 + .39; red = i % 2; pts = [((1.0) * math.cos(mix(a0, a1, t / 16)), (1.0) * math.sin(mix(a0, a1, t / 16))) for t in range(17)]; vv, ff, n = [], [], 32
        for x, y in pts: vv += [((1 + (.38 + .015 * red) * math.cos(b * TAU / n)) * x, (1 + (.38 + .015 * red) * math.cos(b * TAU / n)) * y, (.38 + .015 * red) * math.sin(b * TAU / n)) for b in range(n)]
        for t in range(16): ff += [(t * n + b, t * n + (b + 1) % n, (t + 1) * n + (b + 1) % n, (t + 1) * n + b) for b in range(n)]
        mesh(vv, ff, r if red else w, parent=g)
    for i in range(4): a = i * TAU / 4 + .39 + TAU / 16; tube([((1.42 + .2 * math.sin(math.pi * t / 8)) * math.cos(a + t / 8 * TAU / 4), (1.42 + .2 * math.sin(math.pi * t / 8)) * math.sin(a + t / 8 * TAU / 4), 0) for t in range(9)], .045, rope, parent=g)
    return lambda k: None
def pig(m):   # a piggy bank; a coin drops in
    p, d, gold = plastic("p", "#f58fb0", .16, 1.), plastic("d", "#1c1a1d"), mat("gold", "#f0b030", .22, metal=1.); g = m
    ball((0, 0, 1.2), 1.1, p, (1.22, .95, .92), parent=g); ball((1.12, 0, 1.38), .62, p, (.95, .95, .95), parent=g); cyl((1.68, 0, 1.3), .29, .3, p, (0, math.pi / 2, 0), bevel=.09, parent=g)
    for s in (-1, 1): ball((1.845, s * .1, 1.32), .05, d, (.4, 1, 1.5), parent=g); ball((1.5, s * .36, 1.62), .085, d, parent=g); o = lathe([(.26, 0), (.2, .22), (.06, .42), (0, .45)], p, (.98, s * .38, 1.85), (s * -.35, .35, 0), n=24, parent=g); o.scale.y = .45
    for x in (-.68, .68):
        for y in (-.5, .5): cyl((x, y, .28), .24, .6, p, bevel=.08, parent=g)
    tube([(-1.3 - .02 * t, .13 * math.sin(t * .7), 1.4 + .13 * math.cos(t * .7) + .012 * t) for t in range(16)], .055, p, parent=g); box((0, 0, 2.195), (.72, .1, .05), d, bevel=.02, parent=g)
    coin = cyl((0, 0, 3), .33, .06, gold, (math.pi / 2, 0, 0), bevel=.015, parent=g)
    def move(k): q = (k % 13) / 13; coin.location = (0, 0, 3.3 - 1.35 * q ** 1.6)
    return move
def duck(m):   # a rubber duck
    y, o, d, w = plastic("y", "#ffc917", .2, .8), plastic("o", "#f2681c", .3, .5), plastic("d", "#17161a"), plastic("w", "#ffffff"); g = m
    ball((-.1, 0, .85), 1.1, y, (1.2, .95, .76), parent=g); ball((.62, 0, 1.98), .7, y, parent=g); t = lathe([(.62, 0), (.4, .35), (.14, .72), (0, .8)], y, (-1.05, 0, 1.05), (0, -.95, 0), n=40, parent=g); t.scale.y = .8; cyl((.45, 0, 1.45), .5, .5, y, (0, .3, 0), bevel=.2, parent=g)
    ball((1.32, 0, 1.92), .3, o, (1.15, 1.05, .34), (0, .12, 0), parent=g); ball((1.28, 0, 1.8), .25, o, (1.0, .95, .3), (0, .35, 0), parent=g)
    for s in (-1, 1): ball((1.13, s * .34, 2.2), .125, w, (.6, 1, 1.15), parent=g); ball((1.19, s * .37, 2.21), .075, d, (.6, 1, 1.15), parent=g); ball((-.25, s * .92, 1.0), .62, y, (1.1, .32, .62), (0, -.25, 0), parent=g)
    return lambda k: None
def cactus(m):   # a cactus with a party hat, for the first day
    gr, pot, soil, hat, w, pk = mat("gr", "#2c8a4b", .5, coat=.2), mat("pot", "#e2622f", .7, bump=.1), mat("soil", "#4a3122", .95), plastic("hat", "#2f55d4", .4, .3), mat("sp", "#fff6da", .6), plastic("pk", "#ff6fa3", .4, .3); g = m
    lathe([(0, 0), (.62, 0), (.82, .8), (.92, .8), (.94, 1.05), (.82, 1.05), (.78, .92), (0, .92)], pot, n=64, parent=g, bevel=.02)
    def trunk(at, h, r, rot=(0, 0, 0)):
        n, k, vv, ff = 96, 24, [], []
        for i in range(k + 1): z = h * i / k; q = r * (1 - min(1, max(0, (z - h + r) / r)) ** 2) ** .5 if z > h - r else r; vv += [((q * (1 + .09 * math.cos(9 * a * TAU / n))) * math.cos(a * TAU / n), (q * (1 + .09 * math.cos(9 * a * TAU / n))) * math.sin(a * TAU / n), z) for a in range(n)]
        for i in range(k): ff += [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for a in range(n)]
        o = mesh(vv, ff, gr, parent=g); o.location = at; o.rotation_euler = rot
        for j in range(9):
            for i in range(int(h / .28)):
                a = j * TAU / 9; z = .2 + i * .28
                if z < h - r * .5: c = lathe([(.018, 0), (0, .16)], w, (r * 1.09 * math.cos(a), r * 1.09 * math.sin(a), z), (0, math.pi / 2 - .3, a), n=6, parent=o)
        return o
    trunk((0, 0, .85), 1.75, .46)
    for s, z, h in ((-1, 1.45, .8), (1, 1.75, .62)): tube([(s * .35, 0, z), (s * .72, 0, z + .02), (s * .85, 0, z + .16), (s * .85, 0, z + .3)], .21, gr, parent=g); trunk((s * .85, 0, z + .25), h, .22)
    h = empty((0, 0, 2.52)); h.parent = g; h.rotation_euler = (0, .18, 0); lathe([(.36, 0), (.0, .85)], hat, n=48, parent=h); ball((0, 0, .87), .1, pk, parent=h)
    for i in range(12): a = i * 2.4; z = .12 + i * .052; r = .36 * (1 - z / .85); ball((r * math.cos(a), r * math.sin(a), z), .045, pk if i % 2 else w, parent=h)
    return lambda k: None
def bowl(m):   # the dog's bowl, a bone and a ball
    b, inn, bone, tennis, w = plastic("b", "#2a62dd", .25, .7), mat("inn", "#c9ced6", .2, metal=1.), mat("bone", "#fff3dc", .5, coat=.2), mat("ten", "#d3ea2a", .95, sheen=.8, bump=.8, bscale=50), mat("w", "#ffffff", .8); g = m
    lathe([(0, .0), (1.45, 0), (1.5, .08), (1.18, .82), (1.1, .88)], b, n=96, parent=g); lathe([(1.12, .885), (1.06, .87), (.95, .45), (.8, .3), (0, .28)], inn, n=96, parent=g)
    q = empty((-.1, -.1, 1.25)); q.parent = g; q.rotation_euler = (.35, -.5, .35); cyl((0, 0, 0), .19, 1.5, bone, (0, math.pi / 2, 0), parent=q)
    for s in (-1, 1):
        for u in (-1, 1): ball((s * .8, 0, u * .2), .27, bone, parent=q)
    t = empty((1.25, -1.15, .46)); t.parent = g; ball((0, 0, 0), .46, tennis, parent=t); tube([(.47 * V((math.cos(a), math.sin(a) * .75, .62 * math.sin(2 * a + .4))).normalized())[:] for a in [i * TAU / 40 for i in range(40)]], .025, w, cyclic=True, parent=t)
    def move(k): z = abs(math.sin(k * math.pi / 11)) * .95 * max(0, 1 - k / 36); t.location = (1.25, -1.15, .46 + z); t.rotation_euler = (k * .2, k * .13, 0)
    return move
THINGS = dict(sales=(phone, -.35), support=(buoy, .3), finance=(pig, -.6), engineering=(duck, -.55), newhire=(cactus, .2), dog=(bowl, -.1))
if __name__ == "__main__":
    a = sys.argv[1:]
    for name, (make, turn) in THINGS.items():
        if a and a[0] not in (name, "all"): continue
        s = start(); m = empty(); move = make(m); w = int(os.environ.get("WIDE", 900)); s.render.resolution_x = s.render.resolution_y = w; s.cycles.samples = int(os.environ.get("SPP", 32)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.image_settings.file_format = "WEBP"; s.render.image_settings.color_mode = "RGBA"; s.render.image_settings.quality = 88
        d = os.path.join(os.environ.get("OUT", HERE + "/out"), name); os.makedirs(d, exist_ok=True)
        for k in [int(x) for x in a[1:]] or range(N):
            p = f"{d}/{k:02d}.webp"
            if os.path.exists(p) and len(a) < 2: continue
            t = time.time(); e = 1 - (1 - min(1, k / 9)) ** 3; m.rotation_euler = (0, 0, turn + 1.5 * (e - 1) + .018 * k); move(k); s.render.filepath = p; bpy.ops.render.render(write_still=True); print(name, k, round(time.time() - t, 1), "s", flush=True)
