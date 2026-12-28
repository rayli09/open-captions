# All other pictures: python scenes.py window:0 finger:3 goose:crown ... ; "all" draws every one.
from goose import *
import time
R = random.Random(3)
def sky(low, high, k=1., stars=0):
    n = C.scene.world.node_tree; [n.nodes.remove(x) for x in list(n.nodes) if x.type not in ("BACKGROUND", "OUTPUT_WORLD")]; world(low, k, high)
def hill(at, size, m, seed=0, h=1., n=90, ridge=False):
    from mathutils import noise
    v = [(-size[0] / 2 + size[0] * i / n, -size[1] / 2 + size[1] * j / n, h * ((1 - abs(noise.noise((i / n * size[0] * .16 + seed, j / n * size[1] * .16, seed))) * 2.) if ridge else noise.noise((i / n * size[0] * .12 + seed, j / n * size[1] * .12, seed)) + .25) * math.sin(math.pi * j / n) ** .7 - .02) for j in range(n + 1) for i in range(n + 1)]; o = mesh(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], m); o.location = at; return o
def stars(n, y, w, h, z=0): m = mat("st", "#ffffff", .5, glow=6); [ball((R.uniform(-w, w), y, z + R.uniform(-h, h)), R.uniform(.012, .035) * y / 12, m) for _ in range(n)]
def towers(y, x0, x1, base, hs, body, win, k, lit=.3, seed=2):
    q = random.Random(seed); m = mat("tw", body, .9); l = mat("tl", win, .5, glow=k); x = x0
    while x < x1:
        w = q.uniform(.5, 1.1) * hs * .35; h = hs * q.uniform(.4, 1.); box((x + w / 2, y + q.uniform(0, 2), base + h / 2), (w, .6, h), m, bevel=0)
        for a in range(int(w / (.09 * hs))):
            for b in range(int(h / (.11 * hs))):
                if q.random() < lit: box((x + .04 * hs + a * .09 * hs, y - .32, base + .06 * hs + b * .11 * hs), (.04 * hs, .02, .055 * hs), l, bevel=0)
        x += w * q.uniform(.85, 1.15)
# ---- a window in space: the goose looks out, only the view changes
def window(k):
    k = int(k); world("#05060a", .3); sh = mat("hull", "#d8dbe0", .45, bump=.05, bscale=20); dk = mat("hull2", "#3a3f4b", .4, .6); or_ = mat("or", "#ff6a2b", .4)
    X, Z = 2.3, 1.2   # half the window
    for s in (-1, 1): box((s * (X + 2), 0, 0), (4, .5, 9), sh, bevel=.12); box((0, 0, s * (Z + 2)), (2 * X + .3, .5, 4), sh, bevel=.12)
    ring = [(sx * (X - .32) + .32 * math.cos(a) , -.28, sz * (Z - .32) + .32 * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in [math.pi / 2 * (a0 + i / 8) for i in range(9)]]; tube(ring, .13, dk, cyclic=True, kind="POLY")
    for i in range(16): x = -2.55 + i * .34; [cyl((x, -.27, s * 1.62), .035, .06, dk, (math.pi / 2, 0, 0), bevel=.01) for s in (-1, 1)]
    for j in range(5): box((3.25, -.28, -1.2 + j * .5), (.9, .06, .36), dk, bevel=.03); [cyl((2.98 + i * .18, -.33, -1.2 + j * .5), .05, .05, mat("bt" + str(i + j), ("#ff4d3d", "#ffd21f", "#3ddc84", "#58a6ff")[(i + j * 3) % 4], .4, glow=2.2), (math.pi / 2, 0, 0), bevel=.01) for i in range(4)]
    box((-3.3, -.28, 0), (.8, .06, 2.4), or_, bevel=.05); [box((-3.3, -.33, -.9 + i * .3), (.6, .04, .12), dk, bevel=.02) for i in range(7)]
    g, h = goose((-1.85, -1.7, -2.05), .25, 1., down=9000); box((-1.6, -1.7, -2.6), (1.6, 1.4, .8), or_, bevel=.2)
    gl = mat("glass", "#000000", .02); gl.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = .16; q = ball((.98, 0, 1.95), .66, gl, parent=h); q.visible_shadow = False; o = lathe([(.30, 0), (.36, .02), (.36, .10), (.30, .12)], or_, parent=h); o.location = (.74, 0, 1.40)
    if k == 0: stars(260, 30, 16, 9); p = ball((3.3, 26, 1.2), 4.1, mat("pl", "#e8a35c", .9, color2="#b5563a", scale=.45, stretch=(.2, .2, 3.4))); o = lathe([(5.0, 0), (5.7, .0), (5.75, .01), (6.6, .01), (6.7, 0), (7.6, 0)], mat("ri", "#f2d3a0", .9, color2="#a8764d", scale=2.5), at=(3.3, 26, 1.2), rot=(.32, .30, 0), n=128); sun((.6, .75, -.35), 4.5, "#fff0dc")
    if k == 1: sky("#f7b267", "#c8553d", 1.1); ro = mat("ro", "#b5482a", .95, color2="#7f2f1f", scale=.6, stretch=(1, 1, 5), bump=.6, bscale=2); hill((0, 16, -3.4), (40, 22), ro, 3, 1.); [lathe([(r * 1.25, 0), (r, h * .3), (r * .92, h), (0, h)], ro, at=(x, y, -3.4), n=9, smooth=False) for x, y, r, h in ((4.5, 18, 1.6, 5), (.6, 24, 1.3, 6.4), (8.5, 24, 2.4, 5.5), (-6, 22, 2.2, 5))]; ball((2.0, 40, 6), 1.4, mat("mo", "#fff1d6", .8, glow=1.2)); ball((6.0, 40, 7.4), .6, mat("mo2", "#fff1d6", .8, glow=1.)); sun((-.6, .5, -.4), 3.5, "#ffd2a0")
    if k == 2: stars(260, 30, 16, 9); ye = mat("dk", "#ffd21f", .22, coat=1., sss=.1); d = empty((3.1, 17, -.7)); d.rotation_euler = (.1, -.12, -.35); d.scale = (1.7,) * 3; ball((0, 0, 0), 1.35, ye, (1.3, 1, .8), parent=d); ball((.95, 0, 1.45), .82, ye, parent=d); ball((1.75, 0, 1.35), .36, mat("db", "#ff7a1a", .3, coat=.6), (1.3, 1.1, .5), parent=d); [ball((1.42, s * .48, 1.75), .13, mat("de", "#111111", .1, coat=1.), parent=d) for s in (-1, 1)]; ball((-1.6, 0, .5), .5, ye, (1.2, .8, .7), (0, .7, 0), parent=d); ball((-.1, -1.0, .15), .6, ye, (1.2, .35, .7), parent=d); sun((.6, .75, -.35), 4.5, "#fff0dc")
    if k == 3: sky("#0c5f8a", "#29b6d8", .9); fi = mat("wh", "#3f78a8", .5, color2="#2f5f8c", scale=1.); w = empty((3, 17, .2)); w.rotation_euler = (0, .12, .35); w.scale = (2.6,) * 3; sweep([(-2.6, .35, .03, .03), (-2.0, .2, .16, .16), (-1., .05, .45, .5), (.2, 0, .68, .72), (1.2, 0, .55, .58), (1.75, -.02, .25, .28), (1.85, -.02, .05, .05)], fi, parent=w); sweep([(-.9, -.25, .2, .15), (.2, -.32, .5, .47), (1.15, -.25, .42, .4), (1.6, -.18, .2, .2)], mat("be", "#dfe9ee", .6), parent=w); [ball((-2.65, s * .4, .42), .4, fi, (.6, 1.1, .12), (0, 0, s * .6), parent=w) for s in (-1, 1)]; [ball((.5, s * .9, -.4), .5, fi, (.45, 1.1, .1), (s * .5, 0, s * -.5), parent=w) for s in (-1, 1)]; ball((1.3, -.5, .02), .045, mat("we", "#0b0908", .1), parent=w); bu = mat("bu", "#d8f6ff", .1, glow=.5); [ball((R.uniform(-3, 8), 12, R.uniform(-3, 4)), R.uniform(.03, .13), bu) for _ in range(50)]; sun((.1, .3, -1), 4, "#c8f4ff")
    if k == 4: sky("#ffb199", "#6a5acd", 1.); cl = mat("cl", "#ffe3dc", 1., sss=.2); [ball((R.uniform(-14, 16), R.uniform(18, 34), -4.4 + R.uniform(-.8, .6)), R.uniform(1.2, 2.6), cl, (1.4, 1, .8), lumps=.25, seed=i) for i in range(60)]; b = empty((3.2, 17, .7)); lathe([(.0, -1.75), (.30, -1.6), (1.1, -.5), (1.45, .3), (1.25, 1.1), (.7, 1.55), (0, 1.7)], mat("ba", "#e8324e", .5), parent=b); [tube([(r * 1.012 * math.cos(a), r * 1.012 * math.sin(a), z) for r, z in ((.30, -1.6), (1.1, -.5), (1.47, .3), (1.27, 1.1), (.72, 1.55), (.05, 1.7))], .09, mat("bs", "#fff3d8", .5), parent=b) for a in [i * math.tau / 10 for i in range(10)]]; box((0, 0, -2.45), (.5, .5, .42), mat("bk", "#8a5a36", .8), bevel=.05, parent=b); [tube([(sx * .22, sy * .22, -2.25), (sx * .3, sy * .3, -1.6)], .015, dk, parent=b) for sx in (-1, 1) for sy in (-1, 1)]; sun((-.7, .5, -.3), 3.2, "#ffc9a0")
    area((-2.2, -4.2, 2.6), (-.5, -1, -.4), 2., 130, "#ffd9b8"); area((3.4, -4, 0), (1, 0, 0), 2, 40, "#9fc4ff"); area((2.6, -1.2, .8), (-1, -1.8, 0), 1.2, 60, ("#ffd9b0", "#ffb070", "#fff0b0", "#7fe0ff", "#ffb8c8")[k]); camera((0, -7.6, 0), (0, 0, 0), 46, 4.5, focus=(-.7, -1.8, 0))
# ---- one finger, six things to touch
def finger(k):
    k = int(k); bg = ("#ffd9e6", "#f2c14e", "#16171c", "#0f3d3e", "#f7f4ee", "#e9d3b5")[k]; world(bg, .55); F = mat("bg", bg, .9); mesh([(-9, 5, -1.2), (9, 5, -1.2), (9, 5, 9), (-9, 5, 9)], [(0, 1, 2, 3)], F); 
    if k != 4: box((0, 0, -1.3), (20, 12, .2), F, bevel=0)
    T = Vector((.0, 0, (.62, .52, .28, .30, .0, .16)[k]))
    if k == 0:
        j = mat("jelly", "#ff2f6d", .04, coat=1., trans=.85, sss=0); j.node_tree.nodes["Principled BSDF"].inputs["IOR"].default_value = 1.28; pr = [(0, -1.15), (1.55, -1.15), (1.62, -1.05), (1.35, -.1), (1.15, .45), (1.0, .60), (.75, .68), (.42, .60), (.2, .46), (0, .40)]; o = lathe(pr, j, n=96, sub=1)
        for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y); e = 1 + .055 * math.cos(a * 10) * clamp((r - .5) * 3) ; v.co.x *= e; v.co.y *= e
        cyl((0, 0, -1.19), 2.2, .07, mat("pl", "#ffffff", .15, coat=1.), bevel=.03); T.z = .44
    if k == 1:
        c = mat("ca", "#3f9a55", .5, color2="#2f8446", scale=2, sss=.1); o = lathe([(0, -1.2), (.75, -1.15), (1.02, -.7), (1.0, -.1), (.72, .32), (.35, .5), (0, .52)], c, n=160)
        for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); e = 1 + .07 * math.cos(a * 14); v.co.x *= e; v.co.y *= e
        sp = mat("sp", "#fff3d0", .5)
        for a in range(14):
            for z, r in ((-.9, .90), (-.6, 1.03), (-.3, 1.04), (0, .96), (.24, .8), (.42, .52)):
                t = a * math.tau / 14; p = Vector((r * 1.07 * math.cos(t), r * 1.07 * math.sin(t), z)); [tube([p, p + (Vector((math.cos(t + d), math.sin(t + d), e + (.8 if z > .2 else 0)))).normalized() * .22], .010, sp, radii=[1, .1], kind="POLY", res=2) for d, e in ((0, .3), (.5, .1), (-.5, .1), (.1, -.4))]
        [ball((.17 * math.cos(q) - .62, .17 * math.sin(q) - .1, .52), .09, mat("fl", "#ff4f8b", .5), (1.3, .8, .4), (0, 0, q)) for q in [i * 1.047 for i in range(6)]]; ball((-.62, -.1, .55), .07, mat("fc", "#ffd21f", .7)); T.z = .54; T.x = .05
    if k == 2:
        for i in range(-9, 10): dn = i == 0; o = box((i * .46, -.3, -.12 - (.0 if not dn else .07)), (.435, 3.0, .5), mat("iv", "#fbf7ee", .12, coat=1.), bevel=.035); o.rotation_euler = (.03 if dn else 0, 0, 0)
        for i in range(-9, 9):
            if i % 7 not in (2, 6): box((i * .46 + .23, .65, .30), (.25, 1.7, .36), mat("eb", "#101114", .18, coat=1.), bevel=.05)
        box((0, 1.75, .3), (12, .5, 1.3), mat("wo", "#5a1420", .15, coat=1.), bevel=.05); T = Vector((0, -1.0, .10))
    if k == 3: 
        cyl((0, 0, -.4), 1.7, 1.2, mat("dr", "#e23b2e", .3, coat=.7), bevel=.02, n=96); cyl((0, 0, .22), 1.66, .06, mat("sk", "#f3e6cd", .7, color2="#ecdcbd", scale=2), n=96); [tube([(1.73 * math.cos(a), 1.73 * math.sin(a), z) for a in [i * math.tau / 64 for i in range(64)]], .07, mat("go", "#e0b040", .2, 1.), cyclic=True, kind="POLY") for z in (.23, -.98)]
        [tube([(1.76 * math.cos(a), 1.76 * math.sin(a), .2), (1.76 * math.cos(a + .2), 1.76 * math.sin(a + .2), -.95), (1.76 * math.cos(a + .4), 1.76 * math.sin(a + .4), .2)], .03, mat("ro", "#fff3d8", .8), kind="POLY") for a in [i * math.tau / 15 for i in range(15)]]; [tube([(r * math.cos(a), r * math.sin(a), .256) for a in [i * math.tau / 64 for i in range(64)]], .008, mat("ri", "#c9a873", .7), cyclic=True, kind="POLY") for r in (.35, .62, .95)]; T.z = .27
    if k in (4, 5):
        from mathutils import noise
        n = 180; v = []
        for j in range(n + 1):
            for i in range(n + 1):
                x, y = -5 + 10 * i / n, -4 + 8 * j / n; r = math.hypot(x, y)
                if k == 4: s = clamp(1 - math.hypot(min(0, x), y + .12 * math.sin(max(0, x) * 1.3)) / .42); z = -.16 * soft(s) + .10 * math.exp(-((s - .12) / .13) ** 2) * (s > 0) + .02 * noise.noise((x * 1.1, y * 3, 0))
                else: z = -.62 * math.exp(-(r / .42) ** 2) + .12 * math.exp(-((r - .75) / .3) ** 2) + .16 * noise.noise((x * .7, y * .7, 4)) - .05 * r * r
                v.append((x, y, z))
        mesh(v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], mat("pa", "#2f5bff", .12, coat=1.) if k == 4 else mat("do", "#f1dcb8", .8, bump=.12, bscale=16, sss=.3)); T.z = -.10 if k == 4 else -.45
        if k == 5: [ball((R.uniform(-3, 3), R.uniform(-2.5, 2.5), .15), .015, mat("fl", "#ffffff", 1.)) for _ in range(160)]
    # the finger, from the upper right
    me = mat("me", "#eceef2", .28, .15, coat=.8); jt = mat("jt", "#23262d", .35, .5); ti = mat("ti", "#ff6a2b", .45, sss=.05); d = Vector((.62, -.30, .95)).normalized(); e = empty(T); e.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    lathe([(0, 0), (.09, .012), (.17, .06), (.215, .15), (.225, .3), (.225, .46)], ti, parent=e); lathe([(.235, .44), (.26, .47), (.27, .9), (.24, .98), (.0, .99)], me, parent=e); 
    e2 = empty((0, 0, 1.1)); e2.parent = e; e2.rotation_euler = (0, .32, 0); cyl((0, 0, 0), .2, .60, jt, (math.pi / 2, 0, 0), parent=e2); cyl((0, 0, 0), .12, .66, ti, (math.pi / 2, 0, 0), parent=e2); lathe([(0, .13), (.24, .14), (.29, .2), (.31, .95), (.27, 1.05), (0, 1.06)], me, parent=e2)
    e3 = empty((0, 0, 1.2)); e3.parent = e2; e3.rotation_euler = (0, .38, 0); cyl((0, 0, 0), .23, .68, jt, (math.pi / 2, 0, 0), parent=e3); cyl((0, 0, 0), .13, .74, ti, (math.pi / 2, 0, 0), parent=e3); lathe([(0, .15), (.28, .16), (.34, .24), (.38, 1.4), (.6, 1.8), (.7, 3.4), (0, 3.4)], me, parent=e3); [tube([(.2, s * .2, .9), (.42, s * .2, 1.1), (.40, s * .2, 1.5)], .03, jt, parent=e2) for s in (-1, 1)]
    area((-3, -3.4, 4.4), (0, 0, 0), 2.2, 330, "#ffffff"); area((4, 1.5, 3.2), (0, 0, .4), 2, 190, ("#ffd0e4", "#fff0c8", "#ff9f6b", "#ffd9a0", "#dfe6ff", "#fff0dc")[k]); area((0, 3.5, 1), (0, 0, 0), 3, 60, "#ffffff"); camera((-.5, -7.6, 3.1), (.22, 0, .42), 48, 3.2, focus=tuple(T))
# ---- the portrait: only what it wears changes
HATS = ("none", "party", "straw", "beanie", "bowler", "swim", "crown")
def portrait(k):
    world("#24362c", .35); W = mat("wall", "#3d5a48", .95, color2="#2f4a3a", scale=.7, bump=.15, bscale=30); mesh([(-9, 2.2, -3), (9, 2.2, -3), (9, 2.2, 8), (-9, 2.2, 8)], [(0, 1, 2, 3)], W); g, h = goose((-.55, 0, 0), 0, 1., down=26000)
    t = empty((.885, 0, 2.145)); t.parent = h; t.rotation_euler = (0, -.16, 0)
    if k == "party":
        lathe([(.21, -.03), (.0, .62)], pat("stripe", "#ff3d7f", "#ffd21f", 9), parent=t); ball((0, 0, .64), .07, mat("pp", "#ffffff", .9), lumps=.4, parent=t); tube([(.0, -.2, -.02), (.02, -.19, -.25), (.02, 0, -.36), (.02, .19, -.25), (0, .2, -.02)], .006, mat("el", "#ffffff", .5), parent=t); specs(h, "star", "#ffd21f", "#ff3d7f")
    if k == "straw": lathe([(.62, -.05), (.60, -.02), (.24, .02), (.225, .16), (.19, .24), (0, .26)], mat("sw", "#e6c06a", .85, color2="#cfa04a", scale=30, bump=.6, bscale=60, stretch=(1, 1, 6)), parent=t); lathe([(.238, .02), (.235, .10)], mat("rb", "#d92f3f", .6), parent=t); specs(h, "round", "#1b3a8a", "#0d1a30")
    if k == "beanie": o = lathe([(.225, -.10), (.245, -.06), (.245, .03), (.225, .05), (.21, .16), (.15, .28), (.05, .34), (0, .345)], mat("bn", "#2f6fe0", .95, bump=1., bscale=30, stretch=(3, 3, .5)), parent=t); lathe([(.24, -.10), (.262, -.06), (.262, .03), (.24, .055)], mat("bn2", "#ff8a1f", .95, bump=1., bscale=30, stretch=(3, 3, .5)), parent=t); p = ball((0, 0, .40), .11, mat("po", "#fff3d8", .95), lumps=.3, parent=t); specs(h, "square", "#e8324e", "#ffd9e6")
    if k == "bowler": lathe([(.36, .02), (.375, .04), (.35, .03), (.22, -.01), (.222, .13), (.19, .24), (.10, .29), (0, .30)], mat("bo", "#0d0e11", .6), parent=t); lathe([(.226, .0), (.227, .06)], mat("bb", "#5b1f2a", .4), parent=t); specs(h, "round", "#e0b040"); sweep([(1.10, 1.83, .19, .012), (1.17, 1.845, .13, .03), (1.22, 1.86, .06, .028)], mat("mu", "#17120e", .9), parent=h)
    if k == "swim": ball((0, 0, -.06), .235, mat("sc", "#ff5fa0", .25, coat=.6), (1, .92, .95), parent=t); [ball((.21 * math.sin(p) * math.cos(a), .20 * math.sin(p) * math.sin(a), -.05 + .215 * math.cos(p)), .055, mat("fl" + str(i % 3), ("#ffffff", "#ffd21f", "#7fe0ff")[i % 3], .5), (1, 1, .5), (0, p, a), parent=t) for i, (p, a) in enumerate([(p, q * 1.05 + p) for p in (.45, 1.0) for q in range(6)])]; specs(h, "square", "#17c3b2", "#0a5a7a")
    if k == "crown":
        go = mat("gd", "#f0b93a", .18, 1.); lathe([(.215, -.05), (.225, -.05), (.24, .10), (.23, .10), (.215, -.05)], go, parent=t); n = 8
        for i in range(n): a = i * math.tau / n; p = Vector((.235 * math.cos(a), .235 * math.sin(a), .08)); tube([p, p + Vector((.05 * math.cos(a), .05 * math.sin(a), .24))], .045, go, radii=[1.4, .25], kind="POLY", parent=t); ball(p + Vector((.055 * math.cos(a), .055 * math.sin(a), .27)), .034, go, parent=t); ball((.245 * math.cos(a), .245 * math.sin(a), .03), .034, mat("je" + str(i % 2), ("#d9103a", "#1f6fe0")[i % 2], .05, coat=1.), (1, 1, 1.2), parent=t)
        ball((0, 0, .06), .20, mat("ve", "#7a1024", .9, sheen=1.), (1, 1, .9), parent=t); ve = mat("vl", "#7a0a22", .85, sheen=.12, bump=.2, bscale=5); o = sweep([(-1.9, -.4, .9, .9), (-1.0, .1, .85, .85), (-.1, .32, .78, .74), (.42, .56, .62, .62), (.60, .82, .44, .40)], ve, parent=g)
        col = tube([(.62 + .36 * math.cos(a), .43 * math.sin(a), .88 - .20 * math.cos(a)) for a in [i * math.tau / 24 for i in range(24)]], .15, mat("er", "#fbf8f0", .95), cyclic=True, parent=g); C.view_layer.objects.active = col; col.select_set(True); bpy.ops.object.convert(target="MESH"); col = C.object; fur(col, 5000, .07, mat("erf", "#fffdf6", .9), 14, .2, .03); [ball((.62 + .37 * math.cos(a) * 1.0 + .09 * math.cos(a) * b, (.43 + .11 * b) * math.sin(a), .88 - .20 * math.cos(a) + .13 * c), .036, mat("sp", "#0d0c0c", .9), (.7, .7, 1.7), parent=g) for i, a in enumerate([j * math.tau / 11 for j in range(11)]) for b, c in ((1.75, .62), (2.1, -.25)) if (i + (b > 1.6)) % 2]
        ball((1.03, -.33, .62), .075, mat("br", "#1fa35c", .05, coat=1.), (.7, .7, 1), parent=g); ball((1.02, -.32, .62), .098, go, (.6, .6, 1), parent=g)
    area((2.6, -3.2, 3.6), (.2, 0, 1.4), 1.5, 420, "#fff1dc"); area((-3.2, -1.6, 2.6), (0, 0, 1.4), 1.6, 130, "#cfe8e0"); area((-1.6, 1.8, 3.4), (.2, 0, 1.6), 1., 120, "#ffe0b8"); camera((.05, -7.4, 1.72), (.05, 0, 1.60), 65, 4, focus=(.3, -.2, 1.9))
def pat(kind, a, b, scale=6):
    m = D.materials.new("pat"); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = .55; tc = n.nodes.new("ShaderNodeTexCoord"); r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; r.color_ramp.elements[0].color = srgb(a); r.color_ramp.elements[1].color = srgb(b); r.color_ramp.elements[1].position = .5; t = n.nodes.new("ShaderNodeTexWave"); t.bands_direction = "DIAGONAL" if kind == "stripe" else "Z"; t.inputs["Scale"].default_value = scale * .3; n.links.new(tc.outputs["Object"], t.inputs["Vector"]); n.links.new(t.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], p.inputs["Base Color"]); return m
# ---- a house at night: sky, one lamp, one floor
def house(k):
    dawn = k in ("sky1", "sky2"); moon = k == "moon"
    if k == "sky1": sky("#ff7eb0", "#4a2a86", 1.)
    elif k == "sky2": sky("#ffb35c", "#c96a4a", 1.1)
    else: sky("#7f9cc4", "#2c4470", .55) if not moon else sky("#2a3a66", "#0a1026", .6)
    towers(16, -13, 6, -5, 4.2, "#1a2636" if not dawn else "#3a2140", "#ffc870", 2.4, .10 if not moon else .4, 4); towers(24, -18, 9, -5, 7.5, "#40567a" if not dawn else "#6b3a66", "#ffc870", 1.6, .06 if not moon else .3, 8)
    [ball((R.uniform(-9, .6), R.uniform(7, 10), -3.3 + R.uniform(-.7, .3)), R.uniform(.6, 1.2), mat("tr", "#0d1a17" if not dawn else "#241629", 1.), lumps=.5, seed=i) for i in range(26)]
    if moon: ball((-3.4, 30, 6.2), .9, mat("mo", "#fff6da", .8, glow=4)); stars(120, 34, 14, 6, 6)
    br = mat("wall", "#5a4038", .95, color2="#44302a", scale=3, bump=.6, bscale=6); X0, X1, H, W = 1.25, 5.2, 1.45, 2.3; cx = 2.75
    box((1.22, 1.15, 0), (.66, 2.7, 12), br, bevel=0); zs = (2.05, 0, -2.05)
    for i, z in enumerate(zs): box((cx + W / 2 + 1.0, 0, z), (2.0, .3, 2.2), br, bevel=0); box((cx - W / 2 - .15, 0, z), (.5, .3, 2.2), br, bevel=0); box((cx, 0, z + 1.03), (W + .6, .3, .62), br, bevel=0); box((cx, -.2, z - H / 2 - .05), (W + .2, .3, .08), mat("sill", "#6a5a50", .8), bevel=.01)
    for i, z in enumerate(zs):
        one = k.startswith("lamp") or dawn; on = not moon and (i == 1 or not one); pu = k == "purple" + str(i); c = "#b04dff" if pu else "#ffb560"; fr = mat("fr", "#4a3a30", .6)
        [box((cx + s * W / 2, -.05, z), (.06, .12, H), fr, bevel=.01) for s in (-1, 0, 1)]; [box((cx, -.05, z + s * H / 2), (W, .12, .06), fr, bevel=.01) for s in (-1, 1)]
        wa = mat("wa" + str(i), ("#7a5a3a", "#8a4a2c", "#5a6a4a")[i], .9); box((cx, 2.4, z), (4, .1, 2.0), wa, bevel=0); [box((cx + s * 1.75, 1.3, z), (.1, 2.4, 2.0), wa, bevel=0) for s in (-1, 1)]; box((cx, 1.3, z - .93), (3.6, 2.4, .1), mat("fl", "#5a3a22", .6), bevel=0); box((cx, 1.3, z + .95), (3.6, 2.4, .1), wa, bevel=0)
        if on: l = D.lights.new("l", "POINT"); l.energy = 85 if pu else 60; l.color = srgb(c)[:3]; l.shadow_soft_size = .15; o = link(D.objects.new("l", l)); o.location = (cx + (.55 if i == 1 else -.3), 1.0, z + .25)
        room(i, cx, z, int(k[-1]) if k.startswith("lamp") else 1, on, c)
    if not moon: area((-5, -4, 4), (2.7, 0, 0), 3, 170, "#8fb0ff" if not dawn else "#ffb0c0")
    else: area((-5, -4, 4), (2.7, 0, 0), 3, 130, "#8fb0ff")
    camera((.62, -9.2, 0), (.62, 0, 0), 48, 8, focus=(2.7, .8, 0))
LINE = [f"line:{i}" for i in range(4)]
def line(k):   # flat colours for every side of every thing; ink.py turns their borders into drawn lines
    k = int(k); scooter(0) if k == 3 else house("all"); s = C.scene; s.view_settings.view_transform = "Raw"; s.view_settings.look = "None"; m = D.materials.new("n"); m.use_nodes = True; n = m.node_tree; L = n.links.new; ge = n.nodes.new("ShaderNodeNewGeometry"); ob = n.nodes.new("ShaderNodeObjectInfo"); e = n.nodes.new("ShaderNodeEmission"); q = n.nodes.new("ShaderNodeVectorMath"); q.operation = "MULTIPLY_ADD"; q.inputs[1].default_value = (.3, .3, .3); q.inputs[2].default_value = (.3, .3, .3); L(ge.outputs["Normal"], q.inputs[0]); w = n.nodes.new("ShaderNodeCombineXYZ"); a = n.nodes.new("ShaderNodeVectorMath"); L(ob.outputs["Random"], w.inputs[0]); L(ob.outputs["Random"], w.inputs[2]); z = n.nodes.new("ShaderNodeVectorMath"); z.operation = "SCALE"; z.inputs[3].default_value = .4; L(w.outputs[0], z.inputs[0]); L(q.outputs[0], a.inputs[0]); L(z.outputs[0], a.inputs[1]); L(a.outputs[0], e.inputs[0]); L(e.outputs[0], n.nodes["Material Output"].inputs[0]); C.view_layer.material_override = m; world("#000000", 0); s.cycles.use_denoising = False
    if k == 1: camera((1.7, -9.2, 0), (1.7, 0, 0), 80, 100)
    if k == 2: camera((2.75, -9.2, 0), (2.75, 0, 0), 135, 100)
def room(i, x, z, lamp, on, c):
    f = z - .88; gw = 5 if on else 0
    if i == 1:   # the goose reads by the lamp
        g, h = goose((x - .75, 1.25, f + .30), 0, .42, neck=(.05, -.12)); box((x - .62, 1.3, f + .22), (.85, .7, .26), mat("ch", "#2f7a6a", .8), bevel=.08); box((x - 1.05, 1.3, f + .5), (.18, .7, .75), mat("ch", "#2f7a6a", .8), bevel=.08); [box((x - .05, 1.12 + s * .10, f + .85), (.02, .2, .28), mat("bk", "#fff3e0", .7), (0, .3, s * .5), bevel=.004) for s in (-1, 1)]; sh = mat("lt", c, .6, glow=gw); st = mat("ls", "#3a2a20", .5, .4); lx, ly = x + .62, 1.25
        if lamp == 1: cyl((lx, ly, f + .45), .018, .9, st); lathe([(.24, .88), (.15, 1.2)], sh, at=(lx, ly, f)); cyl((lx, ly, f + .02), .14, .03, st)
        if lamp == 2: tube([(lx + .25, ly, f), (lx + .28, ly, f + .8), (lx + .1, ly, f + 1.4), (lx - .25, ly, f + 1.25)], .018, st); ball((lx - .27, ly, f + 1.12), .16, sh); cyl((lx + .25, ly, f + .02), .16, .03, st)
        if lamp == 3: [ball((lx, ly, f + .22 + j * .32), .2 - j * .02, sh, (1, 1, .85)) for j in range(4)]
        if lamp == 4: box((lx, ly, f + .25), (.4, .4, .5), mat("sd", "#8a5a36", .6), bevel=.02); ball((lx, ly, f + .82), .20, sh, (1.25, .8, .8)); ball((lx + .24, ly, f + 1.02), .12, sh); ball((lx + .37, ly, f + 1.01), .05, mat("ob", "#ff7a1a", .5, glow=gw * .4), (1.2, .8, .5)); ball((lx + .27, ly - .10, f + 1.05), .015, st)
        if lamp == 5: cyl((lx, ly, f + .7), .012, 1.4, st); [ball((lx + .26 * math.cos(a), ly + .1 * math.sin(a), f + 1.15 + .22 * math.sin(a * 1.5)), .085, mat("lm" + str(j), ("#ffb560", "#ff6f91", "#7fe0b0", "#8fc0ff", "#ffe27a", "#ff9a5a")[j], .5, glow=gw)) for j, a in enumerate([q * 1.047 for q in range(6)])]; cyl((lx, ly, f + .02), .16, .03, st)
        [box((x - .2 + j * .42, 2.32, f + 1.25), (.32, .03, .4), mat("pi" + str(j), ("#e8c07a", "#7aa0c0")[j], .7), bevel=.01) for j in range(2)]
    if i == 0: box((x, 1.7, f + .3), (1.8, .9, .3), mat("bd", "#b0c0d8", .9), bevel=.1); box((x - .75, 1.7, f + .5), (.4, .7, .2), mat("pw", "#ffffff", .9), bevel=.08); box((x - .97, 1.7, f + .5), (.08, 1.0, .9), mat("hb", "#6a4a30", .6), bevel=.02); lathe([(.16, .8), (.08, 1.0)], mat("ls0", c, .6, glow=gw), at=(x + 1.15, 1.7, f)); cyl((x + 1.15, 1.7, f + .4), .16, .75, mat("bt", "#6a4a30", .6)); box((x + .3, 2.32, f + 1.2), (.7, .03, .45), mat("pc", "#c86a5a", .7), bevel=.01)
    if i == 2: [box((x - .55, 2.2, f + .3 + j * .42), (1.4, .3, .03), mat("sf", "#4a3220", .7), bevel=0) for j in range(4)]; q = random.Random(4); [box((x - 1.18 + a * .085, 2.12, f + .3 + j * .42 + .15), (.06, .2, q.uniform(.22, .32)), mat("b%d" % (a % 6), ("#c0503a", "#d9a441", "#3a7a6a", "#e8dcc0", "#3a5a9a", "#7a3a5a")[a % 6], .8), bevel=.004) for j in range(4) for a in range(15) if q.random() < .9]; box((x + .85, 1.6, f + .45), (.7, .5, .9), mat("pn", "#2a1a14", .3, coat=.6), bevel=.02); lathe([(.15, 1.05), (.09, 1.25)], mat("ls2", c, .6, glow=gw), at=(x + .85, 1.6, f)); cyl((x + .85, 1.6, f + .98), .02, .2, mat("lp", "#e0b040", .3, 1.))
# ---- the delivery: one goose, one scooter, nine places
def scooter(k):
    k = int(k); S = lambda *a: sweep(*a); C0 = ("#ff5a3c", "#2f6fe0", "#17a589", "#ffb627", "#e23b6d", "#8f6bff", "#ff5a3c", "#e8203e", "#17c3b2")[k]
    gr, lo, hi, wk, su, sc, sd = (("#6fb544", "#a4d4ff", "#1f78e0", 1.2, 4., "#fff4dc", (.4, .6, -.7)), ("#e8b64a", "#ffd48a", "#2f9ae0", 1.2, 4., "#ffe8c0", (.5, .5, -.6)), ("#f4f7fb", "#a8d4ff", "#2f80e8", 1.1, 2.6, "#fff6ea", (.5, .6, -.5)), ("#5a6a2a", "#ffcf7a", "#c97a2a", .9, 4.5, "#ffc060", (.2, -.9, -.45)), ("#1a1430", "#e0526a", "#2a1650", .8, .0, "#ffffff", (0, 1, -1)), ("#2a3a48", "#4a5a80", "#10162a", .7, .0, "#ffffff", (0, 1, -1)), ("#c9a24a", "#ffe0c0", "#3a86e0", 1.1, 3.5, "#fff0d8", (.6, .5, -.5)), ("#cfe2ea", "#ffd0c0", "#6fb8e8", 1.1, 1.6, "#fff4ea", (.3, .7, -.6)), ("#a8bd4a", "#8a97a8", "#4a5668", .8, 3.4, "#fff0c0", (.7, .6, -.4)))[k]
    sky(lo, hi, wk); G = mat("gr", gr, .95 if k != 7 else .05, color2=None if k in (2, 7) else {0: "#5a9a38", 1: "#d09a34", 3: "#3f4a1c", 4: "#120d24", 5: "#1f2c38", 6: "#a8843a", 8: "#8aa03a"}[k], scale=1.2, stretch=(.35, 1.6, 1), bump=.5 if k != 7 else .25, bscale=3 if k == 7 else 9); mesh([(-60, -8, 0), (60, -8, 0), (60, 90, 0), (-60, 90, 0)], [(0, 1, 2, 3)], G)
    if k == 0: hill((-8, 26, -.8), (60, 30), G, 2, 4.2); hill((14, 40, -.5), (80, 30), mat("g2", "#86c556", .95), 7, 6.)
    if k in (0, 1): cw = mat("cw", "#ffffff", 1., glow=.35); [ball((x + j * 1.3, 48, z + (.7 if j % 2 else 0)), 1.2 + .5 * (j % 2), cw, (1.3, .6, .8), lumps=.25, seed=j + x) for x, z in ((-19, 9.5), (1, 11.5), (13, 9)) for j in range(4)]
    if k == 1: [ball((R.uniform(-22, 22), R.uniform(9, 30), 0), R.uniform(.5, 1.1), mat("hay", "#d9a036", .95, bump=.6, bscale=12), (1.3, 1, .9)) for _ in range(16)]; hill((0, 46, -.5), (110, 20), mat("g2", "#d9a840", .95), 3, 3.)
    if k == 2: hill((0, 40, -1), (100, 40), G, 5, 9., ridge=True); fi = mat("fi", "#e8f0f4", .9); [lathe([(1., 0), (.5, 1.2), (.62, 1.2), (.3, 2.3), (.4, 2.3), (0, 3.6)], fi, at=(R.uniform(-20, 20), R.uniform(10, 24), 0), n=9) for _ in range(26)]; [ball((R.uniform(-6, 6), R.uniform(-4, 4), R.uniform(0, 5)), .03, mat("sn", "#ffffff", 1., glow=.6)) for _ in range(120)]
    if k == 3: tk = mat("tk", "#3a2414", .95, bump=1., bscale=8); [cyl((x, y, 5), R.uniform(.2, .42), 12, tk) for x, y in [(R.uniform(-16, 16), R.uniform(4.5, 24)) for _ in range(46)]]; [ball((R.uniform(-16, 16), R.uniform(5, 22), R.uniform(6.2, 9)), R.uniform(1., 2.2), mat("lv", "#c98a1f", .9), lumps=.5, seed=i) for i in range(50)]; haze(.012, "#ffd9a0", (0, 10, 5), (50, 40, 12), .6)
    if k == 4: towers(34, -30, 30, 0, 9, "#140c26", "#ff6fb0", 2.5, .22, 5); [tube([(x, 12, 0), (x, 12, 3.6), (x + .9, 12, 3.6)], .05, mat("po", "#241a38", .6)) for x in range(-15, 16, 5)]; [ball((x + .95, 12, 3.5), .13, mat("la", "#ffd9a0", .5, glow=16)) for x in range(-15, 16, 5)]
    if k == 5:
        hill((0, 34, -.5), (90, 20), mat("g2", "#141d28", .95), 6, 3.5); q = random.Random(9); p = Vector((4.6, 30, 15)); bolt = [p]
        while p.z > 1: p = p + Vector((q.uniform(-1.3, .9), 0, -q.uniform(.6, 1.2))); bolt.append(p)
        lg = mat("lg", "#dfe6ff", .5, glow=32); tube(bolt, .07, lg, kind="POLY"); tube([bolt[5]] + [bolt[5] + Vector((j * .8 + q.uniform(-.3, .3), 0, -j * .8)) for j in range(1, 7)], .04, lg, kind="POLY"); [ball((R.uniform(-24, 24), 32, R.uniform(10, 13)), R.uniform(2, 4), mat("cd", "#2c3652", 1.), (1.6, 1, .6), lumps=.4, seed=i) for i in range(30)]; [tube([(x, y, z), (x - .06, y, z - .42)], .004, mat("ra", "#c8d8f0", .3, glow=.6), kind="POLY", res=1) for x, y, z in [(R.uniform(-4.5, 4.5), R.uniform(-2, 3), R.uniform(0, 4)) for _ in range(150)]]
    if k == 6: lathe([(17, 0), (11, 4), (6, 8.5), (3.2, 12), (1.8, 13.6), (0, 14)], mat("mt", "#5f7392", .95, color2="#4b5d7a", scale=.3, bump=1., bscale=1.), at=(4, 52, -.5), n=40); lathe([(5.0, 9.55), (3.35, 12.05), (1.9, 13.75), (0, 14.2)], mat("sn", "#ffffff", .9), at=(4, 52, -.5), n=40); [lathe([(1., 0), (0, 4.4)], mat("fi", "#24402f", .95), at=(R.uniform(-26, 26), R.uniform(20, 30), 0), n=8) for _ in range(60)]
    if k == 7: [ball((x, y, .02), .22, mat("sp", "#ffffff", .05, trans=.6), (1.4, .5, .35), lumps=.7, seed=j) for j, (x, y) in enumerate([(-1.7 - .28 * j, R.uniform(-.25, .25)) for j in range(9)])]; [ball((-1.2 - R.random() * 2.2, R.uniform(-.5, .5), R.random() * .7), R.uniform(.012, .04), mat("dr", "#ffffff", .03, trans=.5)) for _ in range(90)]; hill((0, 60, -1), (140, 14), mat("g2", "#c4d2de", .95), 2, 4.)
    if k == 8:
        hill((0, 34, -.5), (90, 24), G, 8, 5.)
        for j, c in enumerate(("#ff4b4b", "#ff9a3c", "#ffe14b", "#4bd07a", "#4b9aff", "#9a5aff")): m = mat("rb" + str(j), c, .9, glow=.55); r = 15 - j * .55; tube([(-3 + r * math.cos(a), 44, r * math.sin(a)) for a in [math.pi * q / 48 for q in range(49)]], .28, m, kind="POLY")
        [ball((R.uniform(-9, 9), R.uniform(2.5, 9), .12), .07, mat("fw" + str(j % 3), ("#ffffff", "#ff8fb0", "#ffd21f")[j % 3], .8)) for j in range(90)]
    e = empty((-.1, 0, (.04, .16, .03, .1, .0, .05, .22, .0, .09)[k])); e.rotation_euler = (0, (0, -.09, .02, -.05, 0, .03, -.12, 0, -.04)[k], 0); neon = k == 4; b = mat("bd", C0, .18, coat=1., glow=.0 if not neon else 1.6); ch = mat("ch", "#e6e8ec", .1, 1.); ty = mat("ty", "#17181b", .8); se = mat("se", "#5b3a22", .5)
    for x in (-.92, 1.0): lathe([(.22, -.10), (.34, -.10), (.38, -.05), (.38, .05), (.34, .10), (.22, .10)], ty, parent=e, rot=(math.pi / 2, 0, 0)).location = (x, 0, .38); cyl((x, 0, .38), .23, .23, mat("hu", "#fff3d8", .3, coat=.6), (math.pi / 2, 0, 0), parent=e); cyl((x, 0, .38), .08, .27, ch, (math.pi / 2, 0, 0), parent=e)
    sweep([(-1.45, .55, .05, .06), (-1.25, .66, .20, .17), (-.92, .72, .26, .26), (-.55, .66, .24, .27), (-.30, .45, .20, .16), (-.05, .34, .22, .07), (.35, .33, .22, .06), (.58, .42, .22, .07), (.72, .75, .26, .06), (.80, 1.12, .22, .05), (.83, 1.25, .10, .04)], b, parent=e); sweep([(.68, .70, .05, .05), (.88, .80, .14, .07), (1.10, .78, .15, .09), (1.32, .62, .13, .05), (1.40, .50, .04, .02)], b, parent=e); tube([(.86, 0, 1.25), (.95, 0, .85), (1.0, 0, .40)], .045, ch, parent=e); ball((.93, 0, 1.24), .11, b, (1, 1.1, .9), parent=e); ball((1.01, 0, 1.24), .085, mat("hl", "#fff3c8", .1, glow=9 if k in (4, 5) else 1.5), (.5, 1, 1), parent=e); tube([(.78, -.36, 1.34), (.84, -.2, 1.35), (.86, 0, 1.28), (.84, .2, 1.35), (.78, .36, 1.34)], .028, ch, parent=e); [cyl((.76, s * .36, 1.34), .04, .15, ty, (math.pi / 2, 0, 0), parent=e) for s in (-1, 1)]
    box((-.58, 0, .96), (.85, .36, .13), se, bevel=.06, parent=e); box((-1.32, 0, 1.28), (.62, .62, .62), mat("bx", "#ffb400" if k not in (1, 3) else "#ff4a2c", .45, coat=.3), bevel=.05, parent=e); box((-1.32, 0, 1.56), (.66, .66, .08), mat("bl", "#17181b", .5), bevel=.03, parent=e); ball((-1.32, -.315, 1.26), .15, mat("eg", "#ffffff", .5), (.8, .06, 1), parent=e)
    g, h = goose((-.55, 0, .82), 0, .62, neck=(.06, -.10), wings=True); g.parent = e; ball((.90, 0, 2.05), .235, mat("he", C0, .15, coat=1.), (1, .95, .95), parent=h).location.z = 2.07; lathe([(.238, 0), (.245, .03)], ch, parent=h, at=(.90, 0, 2.05)); specs(h, "round", "#5b3a22", "#a8d8f0")
    q = mat("scarf", "#e8324e" if k not in (0, 6) else "#1f5fe0", .85, sheen=.4); tube([(.72 + .19 * math.cos(a), .19 * math.sin(a), 1.42) for a in [i * math.tau / 12 for i in range(12)]], .06, q, cyclic=True, parent=g); n = 24; v = [(.55 - i * .062, y + .05 * math.sin(i * .5 + k), 1.44 + .10 * math.sin(i * .42 + k * 1.3) * (i / 10) + (.10 if y > 0 else -.10)) for i in range(n) for y in (-.03, .03)]; mesh(v, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n - 1)], q, parent=g).modifiers.new("t", "SOLIDIFY").thickness = .02
    if su: sun(sd, su, sc)
    if k == 4: area((2, -3.5, 3), (0, 0, 1), 1.5, 120, "#ff9ac8"); area((-3, -2, 2), (0, 0, 1), 1.5, 90, "#7f8fff")
    elif k == 5: area((3, 3, 5), (0, 0, 1), 1., 330, "#cfdcff"); area((-1, -5, 3), (0, 0, 1), 2, 90, "#8fa8e0")
    elif k == 3: area((-1.5, -5, 3), (0, 0, 1), 2.5, 420, "#ffe0b0")
    else: area((-2, -6, 4), (0, 0, 1), 4, 130, "#ffffff")
    camera((0, -7.5, 1.35), (0, 0, 1.42), 46, 4, focus=(0, -.2, 1.2))
# ---- a coat for the city
def coat(k):
    if k == "close": pass
    sky("#ff8a5c", "#1c2f7a", .8); mesh([(-40, -9, -1.3), (40, -9, -1.3), (40, 60, -1.3), (-40, 60, -1.3)], [(0, 1, 2, 3)], mat("rd", "#2a2322", .25, coat=.4))
    for s in (-1, 1):
        for j in range(7): y = 6 + j * 5; box((s * (6.2 + (j % 2) * .6), y, 4), (4, 4.4, 9 + j % 3 * 3), mat("bl", "#5a3a34", .9), bevel=0); [box((s * 4.15, y - 1.6 + a * 1.05, -.4 + b * 1.), (.04, .6, .6), mat("wn%d" % ((a * 3 + b) % 4), ("#ffb14a", "#ff5a4a", "#ffe0a0", "#ff8a3c")[(a * 3 + b) % 4], .5, glow=1.7), bevel=0) for a in range(4) for b in range(8) if R.random() < .7]
    ty = mat("tx", "#ffb81f", .3, coat=.8)
    for x, y in ((-2.7, 6), (2.6, 9), (-2.4, 15), (2.9, 4.4)): box((x, y, -.75), (1.5, 3.2, .6), ty, bevel=.18); box((x, y + .2, -.25), (1.3, 1.6, .55), ty, bevel=.2); [ball((x + s * .5, y - 1.6, -.7), .13, mat("hl", "#fff3c8", .2, glow=18)) for s in (-1, 1)]; box((x, y - .62, -.24), (1.08, .06, .36), mat("ws", "#0d1420", .05, coat=1.), (-.12, 0, 0), bevel=.05); [box((x + s * .66, y + .2 + d, -.24), (.03, .62, .34), mat("ws", "#0d1420", .05, coat=1.), bevel=.03) for s in (-1, 1) for d in (-.36, .36)]; [cyl((x + s * .7, y + d, -1.02), .28, .16, mat("wt", "#101114", .7), (0, math.pi / 2, 0), bevel=.04) for s in (-1, 1) for d in (-.95, 1.0)]; box((x, y - 1.60, -.92), (.8, .04, .12), mat("gr2", "#2a1a08", .5), bevel=.02); box((x, y + .1, .08), (.5, .2, .14), mat("sg", "#fff6d8", .3, glow=7), bevel=.02)
    if k in ("street", "taxi"):
        area((2.4, -4, 3), (0, 0, .4), 1.6, 160, "#fff0e0"); camera((0, -5.5, .7), (0, 6, .6), 40, 5, focus=(0, 9, 0)) if k == "street" else camera((-.4, .6, -.35), (-2.4, 5, -.3), 34, 3, focus=(-2.5, 4.6, -.4)); return
    g, h = goose((-.15, 0, -1.15), -.42 if k == "close" else -1.0, 1., down=12000 if k == "close" else 8000, wings=False); specs(h, "cat" if 0 else "square", "#f4f4f6", "#ff9a3c"); [setattr(m.node_tree.nodes["Principled BSDF"].inputs["Metallic"], "default_value", 1.) for m in D.materials if m.name.startswith("lens")]
    cs = [(-1.6, .1, .75, .75), (-.9, .2, .82, .80), (-.2, .30, .80, .76), (.38, .54, .64, .62), (.62, .86, .46, .42), (.70, 1.10, .34, .32)]
    if k in ("blue", "close"): o = sweep(cs, mat("cb", "#0a1a7a", .9), parent=g); fur(o, 5000, .17, mat("cf", "#1c46ff", .55), 16, .5, .07); f = tube([(.72 + .27 * math.cos(a), .27 * math.sin(a), 1.16) for a in [i * math.tau / 16 for i in range(16)]], .10, mat("cb2", "#0a1a7a", .9), cyclic=True, parent=g); C.view_layer.objects.active = f; f.select_set(True); bpy.ops.object.convert(target="MESH"); fur(C.object, 2500, .18, mat("cf", "#1c46ff", .55), 14, .5, .07)
    if k == "pink": o = sweep(cs, mat("cb", "#8a1048", .9), parent=g); fur(o, 5000, .21, mat("cf", "#ff3d94", .55), 16, .55, .07)
    if k in ("puffer", "green"):
        m = mat("pu", "#ffbf00", .25, coat=.7, bump=.1, bscale=7) if k == "puffer" else mat("vl", "#067a48", .7, sheen=.15, bump=.15, bscale=8); s = spline(cs, 8); n = 72; v = []; fa = []
        for i, (x, z, w, hh) in enumerate(s):
            a, b = s[max(0, i - 1)], s[min(len(s) - 1, i + 1)]; tx, tz = b[0] - a[0], b[1] - a[1]; l = math.hypot(tx, tz) or 1; nx, nz = -tz / l, tx / l; bu = 1 + (.10 * abs(math.sin(i * math.pi / 5)) if k == "puffer" else 0)
            for j in range(n): t = j * math.tau / n; e = bu * (1 + (.05 * math.cos(t * 13) if k == "green" else 0)); v.append((x + nx * hh * e * math.sin(t), w * e * math.cos(t), z + nz * hh * e * math.sin(t)))
        for i in range(len(s) - 1): fa += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
        mesh(v, fa, m, parent=g); [tube([(.70 + r * math.cos(a), r * math.sin(a), z) for a in [i * math.tau / 24 for i in range(24)]], t, m if k == "puffer" else mat("wf", "#fff6ea", .9), cyclic=True, parent=g) for r, z, t in (((.32, 1.12, .12), (.30, 1.30, .11)) if k == "puffer" else ((.33, 1.10, .12),))]
        if k == "green": [ball((1.10 - j * .02, 0, .86 - j * .22), .045, mat("bt", "#f0b93a", .2, 1.), parent=g) for j in range(3)]
    area((2.4, -4, 3), (0, 0, .4), 1.6, 230, "#fff0e0"); area((-3, -2.6, 1.6), (0, 0, .4), 1.6, 90, "#8fa8ff"); area((1.5, 2.6, 2.6), (0, 0, .5), 1.4, 220, "#ffb870")
    if k == "close": camera((.70, -5.4, .95), (.70, -.35, .92), 125, 3.5, focus=(.70, -.60, .90))
    else: camera((0, -6.4, .50), (0, 0, .42), 66, 2.4, focus=(.2, -.7, .5))
# ---- seven penguins, one scarf
def penguin(at, pose, scarf=None, face=0., m=None):
    g = empty(at); g.rotation_euler = (0, pose[2], face); bl = mat("bk", "#161a24", .55, sheen=.5); wh = mat("wh", "#f7f5ee", .7, sheen=.3); og = mat("og", "#ff9a1f", .4, coat=.4); lathe([(0, .08), (.30, .10), (.43, .32), (.44, .62), (.34, .98), (.27, 1.14), (.265, 1.28), (.20, 1.44), (.10, 1.52), (0, 1.54)], bl, parent=g, sub=1); ball((0, -.13, .56), .38, wh, (.95, .95, 1.2), parent=g); [ball((s * .095, -.17, 1.29), .115, wh, (1, .8, 1.15), parent=g) for s in (-1, 1)]; [ball((s * .09, -.262, 1.32), .024, mat("ey", "#0b0908", .05, coat=1.), parent=g) for s in (-1, 1)]
    o = lathe([(.06, 0), (.045, .07), (.0, .19)], og, parent=g, rot=(math.pi / 2 + .1, 0, 0)); o.location = (0, -.25, 1.24); [ball((s * .17, -.16, .05), .13, og, (1, 1.4, .4), parent=g) for s in (-1, 1)]
    for s, a in ((-1, pose[0]), (1, pose[1])): e = empty((s * .33, 0, 1.0)); e.parent = g; e.rotation_euler = (0, -s * a, 0); ball((s * .05, 0, -.30), .33, bl, (.24, .5, 1.), parent=e)
    if scarf: q = mat("sf", scarf, .8, sheen=.5, bump=.4, bscale=40); tube([(.29 * math.cos(a), .29 * math.sin(a), 1.08) for a in [i * math.tau / 16 for i in range(16)]], .085, q, cyclic=True, parent=g); box((.17, -.35, .80), (.17, .06, .55), q, (.1, -.12, 0), bevel=.025, parent=g)
    return g
POSES = ((.5, 2.5, -.12, 0), (2.4, 2.4, 0, .28), (.9, .9, .08, 0), (2.7, 2.7, 0, .42), (.9, .9, -.08, 0), (2.4, 2.4, 0, .28), (2.5, .5, .12, 0))
def dance(k):   # n3 = three of them; p4 = all, the scarf on number four
    n = int(k[1:]) if k[0] == "n" else 7; p = int(k[1:]) if k[0] == "p" else -1; world("#1a120c", .25); box((0, 2, -.1), (14, 9, .2), mat("fl", "#7a4a28", .3, color2="#5e3719", scale=2, stretch=(6, .6, 1), coat=.5), bevel=0); mesh([(-8, 5, 0), (8, 5, 0), (8, 5, 6), (-8, 5, 6)], [(0, 1, 2, 3)], mat("bd", "#2f5a6a", .95, color2="#3f7076", scale=.4)); ball((1.9, 4.9, 3.5), .95, mat("mo", "#fff0c0", .8, glow=.5), (1, .05, 1)); [lathe([(1.5 * s, 0), (0, 2.6 * s)], mat("ice", c, .9), at=(x, 4.6, 0), n=5, smooth=False) for x, s, c in ((-4.4, 1.2, "#bfe3e6"), (-2.4, .8, "#8fc6cf"), (3.6, .9, "#a8d6dc"), (5.4, 1.3, "#8fc6cf"), (.2, .55, "#bfe3e6"))]
    cu = mat("cu", "#8a1224", .8, sheen=.8); 
    for s in (-1, 1): v = [(s * (4.15 + i * .06), .6 + .22 * math.sin(i * 1.15), z) for i in range(70) for z in (0, 6)]; mesh(v, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(69)], cu)
    v = [(-6 + i * .1, .45 + .14 * math.sin(i * 1.3), z + (-.35 * abs(math.cos(i * .1 * math.pi / 2)) if j == 0 else 0)) for i in range(121) for j, z in enumerate((3.75, 5.5))]; mesh(v, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(120)], cu); [ball((x, -1.25, .02), .11, mat("ft", "#ffd9a0", .5, glow=5), (1, .7, .6)) for x in [-3.9 + i * .78 for i in range(11)]]
    for i in range(n): a = POSES[i]; penguin((-3.15 + i * 1.05, .9 + .25 * abs(i - 3) * 0, a[3]), a, "#ff3d8f" if i == p else None)
    area((-3.5, -4, 5.4), (0, .8, .8), 1., 330, "#ffe6c0"); area((3.5, -4, 5.4), (0, .8, .8), 1., 260, "#ffd0b0"); area((0, 3, 5.5), (0, 5, 2), 4, 160, "#cfe8ff"); camera((0, -9.2, 1.75), (0, 0, 1.72), 43, 5, focus=(0, .6, 1))
# ---- the cinema: two geese, one of them moves over
def cinema(k):
    k = int(k); world("#0c1412", .30); m = mat("st", "#1f7a55", .85, sheen=.8, bump=.2, bscale=20); wd = mat("wd", "#3a2417", .5); SX = .95
    for r in range(8):
        y, z = 1.5 * (r - 1), .42 * (r - 1)
        for i in range(-9, 10): x = i * SX + (SX / 2 if r % 2 else 0); box((x, y, z + .55), (.80, .20, 1.0), m, (-.12, 0, 0), bevel=.10, seg=5); box((x + SX / 2, y - .2, z + .42), (.08, .5, .5), wd, bevel=.03)
    def sit(i, r, who):
        x = i * SX + (SX / 2 if r % 2 else 0); y, z = 1.5 * (r - 1) - .10 - .28, .42 * (r - 1)
        if who == "p": penguin((x, y - .1, z + .18), (.3, .3, 0), None).scale = (.85,) * 3; return
        left = who in ("her", "herR"); g, h = goose((x + (-.18 if left else .18), y + .1, z + .22), dict(her=-1.3, him=-2.2, herR=-.62, himL=-2.52)[who], .66, down=4000, body=UP, wings=False)
        if left: b = mat("bow", "#ff4f8b", .5, sheen=.5); [ball((.80, s * .12, 2.2), .11, b, (.6, 1, .75), (s * .5, 0, 0), parent=h) for s in (-1, 1)]; ball((.80, 0, 2.2), .05, b, parent=h)
        else: t = mat("tie", "#1f5fe0", .5); [ball((.92, s * .10, 1.38), .09, t, (.6, 1, .8), (s * .4, 0, 0), parent=h) for s in (-1, 1)]; lathe([(.33, .0), (.34, .02), (.20, .02), (.20, .26), (0, .27)], mat("hat", "#c98a3c", .85), at=(.86, 0, 2.14), rot=(0, -.15, 0), parent=h)
    if k >= 1: sit(-1, 2, "her" if k < 4 else "herR")
    if 2 <= k < 4: sit(2, 2, "him")
    if k == 4: sit(0, 2, "himL")
    if k >= 3: sit(-3, 5, "p"); sit(-2, 5, "p")
    area((0, -9, 5.5), (0, 2, 1.2), 5, 900, "#e6f0ff"); area((-6, 4, 6), (0, 3, 1), 2, 120, "#ffc890"); area((7, 5, 6), (0, 4, 1), 2, 90, "#ffc890"); camera((0, -7.6, 2.9), (0, 1.5, 1.35), 48, 4, focus=(0, 1.2, 1.2))
ALL = [f"window:{i}" for i in range(5)] + [f"finger:{i}" for i in range(6)] + [f"goose:{h}" for h in HATS] + [f"house:{h}" for h in ("sky1", "sky2", "lamp1", "lamp2", "lamp3", "lamp4", "lamp5", "all", "purple2", "purple1", "purple0", "moon")] + [f"scooter:{i}" for i in range(9)] + [f"coat:{c}" for c in ("street", "taxi", "close", "blue", "puffer", "green", "pink")] + [f"dance:n{i}" for i in range(1, 8)] + [f"dance:p{i}" for i in range(7)] + [f"cinema:{i}" for i in range(5)] + LINE
if __name__ == "__main__":
    F = dict(window=window, finger=finger, goose=portrait, house=house, scooter=scooter, coat=coat, dance=dance, cinema=cinema, line=line); w = int(os.environ.get("WIDE", 1920))
    for a in (ALL if sys.argv[1:] == ["all"] else sys.argv[1:]):
        n, k = a.split(":"); os.makedirs(f"{OUT}/{n}", exist_ok=True); p = f"{OUT}/{n}/{k}.png"
        if (os.path.exists(p) or os.path.exists(p.replace(".png", ".jpg"))) and not os.environ.get("AGAIN"): continue
        t = time.time(); s = fresh(); R.seed(3); F[n](k); s = C.scene; s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 80)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.use_motion_blur = False; J = bool(os.environ.get("JPG")) and "line" not in p; s.render.image_settings.file_format = "JPEG" if J else "PNG"; s.render.image_settings.quality = 96; p = p.replace(".png", ".jpg") if J else p; s.render.filepath = p; bpy.ops.render.render(write_still=True); print(a, round(time.time() - t, 1), flush=True)
