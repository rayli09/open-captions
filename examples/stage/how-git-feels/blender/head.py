from lib import *
fresh(); world("#1c2f5e", .55, "#0a1230"); R = random.Random(9)
snow = mat("snow", "#f2f6ff", .75, sss=.6, bump=.9, bscale=30, color2="#dfe8f8", scale=5); coal = mat("coal", "#15151a", .45, bump=.6, bscale=20); car = mat("carrot", "#ec6a1a", .5, bump=.5, bscale=14, color2="#d85a10"); stick = mat("stick", "#4a3020", .85, bump=1, bscale=20); felt = mat("felt", "#1b1c24", .85, sheen=.5); red = mat("red", "#c21f2e", .9, sheen=.6, bump=1., bscale=60)
from mathutils import noise
n = 110; v = [(-14 + 28 * i / n, -8 + 30 * j / n, 0) for i in range(n + 1) for j in range(n + 1)]; v = [(x, y, .22 * noise.noise(Vector((x * .35, y * .35, 0))) + .05 * noise.noise(Vector((x * 1.4, y * 1.4, 3))) + .10 * max(0, y - 2) * .35 + .22 * math.exp(-(x * x + y * y) / 2.2)) for x, y, _ in v]; mesh(v, [(i * (n + 1) + j, (i + 1) * (n + 1) + j, (i + 1) * (n + 1) + j + 1, i * (n + 1) + j + 1) for i in range(n) for j in range(n)], snow)
ball((0, 0, .95), 1.12, snow, lumps=.05, seed=1); ball((0, 0, 2.42), .80, snow, lumps=.05, seed=2)
for z, y in ((2.75, -.73), (2.42, -.80), (2.10, -.73)): ball((0, y, z), .075, coal, lumps=.4, seed=z)
sc = [(.60 * math.cos(a), .60 * math.sin(a), 3.10 - .06 * math.sin(a)) for a in [k * math.tau / 16 for k in range(16)]]; tube(sc, .155, red, cyclic=True); tube([(.28, -.56, 3.08), (.36, -.76, 2.9), (.40, -.86, 2.5), (.44, -.90, 2.05), (.46, -.93, 1.8)], .13, red, [1, .9, 1, 1.15, 1.1])
arms = []
for s in (-1, 1):
    h = empty((s * .70, 0, 2.62)); arms.append(h)
    for pts, r in (([(0, 0, 0), (s * .5, 0, .10), (s * 1.0, -.05, .34), (s * 1.45, -.10, .50)], [1.3, 1.1, .9, .6]), ([(s * 1.0, -.05, .32), (s * 1.2, -.1, .56), (s * 1.28, -.1, .80)], [.8, .6, .4]), ([(s * 1.1, -.06, .38), (s * 1.36, -.1, .34), (s * 1.62, -.12, .22)], [.7, .5, .35])): o = tube(pts, .055, stick, r, res=3); o.parent = h
hd = empty(); P = lambda o: (setattr(o, "parent", hd), o)[1]; RH = .60
P(ball((0, 0, 0), RH, snow, lumps=.05, seed=3)); P(lathe([(.115, 0), (.09, .3), (.05, .6), (0, .78)], car, (0, -.54, .02), (math.pi / 2 + .08, 0, 0), 24)); 
eyes = [P(ball((x, -.525, .17), .078, coal, lumps=.3, seed=x)) for x in (-.21, .21)]
for k in range(5): a = -.62 + .31 * k; P(ball((math.sin(a) * .36, -.50 + .03 * abs(k - 2), -.17 - .10 * math.cos(a * 1.3)), .042, coal, lumps=.4, seed=k))
hat = empty((.04, .02, .44)); hat.parent = hd; hat.rotation_euler = (0, .10, 0)
for o in (cyl((0, 0, .03), .66, .05, felt, bevel=.02), lathe([(.42, .04), (.40, .30), (.44, .72), (.42, .75), (0, .75)], felt, bevel=.02), cyl((0, 0, .13), .43, .14, red, bevel=.02)): o.parent = hat
START = Vector((0, 0, 3.58)); GO = 16
def move(f):
    s = (f - GO) / FPS; r = [hd, *arms]
    if s < 0: hd.location = START + Vector((0, 0, .0)); hd.rotation_euler = (.0, .05 * math.sin(f * .7), 0)
    elif s < .42: q = (s / .42) ** 2; a = q * .85; hd.location = START + Vector((math.sin(a) * 1.0, -.25 * q, -(1 - math.cos(a)) * 1.0)); hd.rotation_euler = (0, a * 1.35, 0)
    else:
        t = s - .42; x0, z0 = math.sin(.85), START.z - (1 - math.cos(.85)); vx = 2.0; z = z0 - 1.6 * t - 4.9 * t * t; floor = RH + .06; tf = .46; a0 = .85 * 1.35
        if t < tf: hd.location = (x0 + vx * t, -.25 - 2.6 * t, max(floor, z)); hd.rotation_euler = (0, a0 + (math.pi * 1.0) * t / tf, 0)
        else: u = t - tf; go = 1 - math.exp(-3.2 * u); hop = .30 * max(0, math.sin(clamp(u / .28) * math.pi)); hd.location = (x0 + vx * tf + .55 * go, -.25 - 2.6 * tf - .9 * go, floor + hop - .03); hd.rotation_euler = (0, a0 + math.pi + (math.tau * .955 - a0 - math.pi) * go, .22 * go)
    up = soft((s - .40) / .18); wob = .22 * math.sin(max(0, s - .5) * 16) * math.exp(-1.0 * max(0, s - .5)) * up
    for k, h in zip((-1, 1), arms): h.rotation_euler = (0, -k * (.62 * up + wob * k), 0)
    return r
every((0, 60), move)
pine = mat("pine", "#16314a", .95, bump=1, bscale=9); 
for i in range(15): x = -13 + i * 1.9 + R.uniform(-.5, .5); y = 9 + 4 * R.random(); h = R.uniform(4, 6.5); [lathe([(1.35 * (1 - k * .26) * h / 5, h * (.14 + .22 * k)), (0, h * (.52 + .22 * k))], pine if t == 0 else snow, (x, y, .4 + .10 * t), n=18) for k in range(3) for t in (0,)]
win = mat("win", "#ffb347", glow=5.); hs = mat("hs", "#2a1d22", .9); box((-5.2, 10, 1.9), (3.4, 2.4, 2.6), hs, bevel=.02); box((-5.2, 10, 3.55), (2.9, 3.0, 2.9), snow, rot=(0, math.pi / 4, 0), bevel=.05); [box((-5.2 + d, 8.78, 2.1), (.62, .06, .8), win, bevel=.01) for d in (-.8, .8)]
fl = mat("flake", "#ffffff", .8, glow=.35); flakes = [(ball((0, 0, 0), .022 + .02 * R.random(), fl), R.uniform(-7, 7), R.uniform(-6.5, 6), R.uniform(0, 8), R.uniform(.8, 1.5)) for _ in range(150)]
def fall(f): 
    for i, (o, x, y, z, sp) in enumerate(flakes): o.location = (x + .2 * math.sin(f * .05 + i), y, (z - sp * f / FPS) % 8)
    return [q[0] for q in flakes]
every((0, 60), fall)
for q in flakes: 
    pass
area((5, -4, 7), (0, 0, 2), 1.6, 750, "#bcd0ff"); area((-5, -4, 2.2), (0, 0, 2), 2, 420, "#ffb066"); area((-2, 5, 6), (0, 0, 2.5), 2, 420, "#8fb0ff")
camera((.55, -9.2, 2.2), (.55, 0, 2.2), 39, 2.0, focus=(.2, -1.2, 2))
C_ = lambda z, r: [(r * math.sin(a), 0, z + r * math.cos(a)) for a in [k * math.tau / 60 for k in range(61)]]
shoot("head", {"low": C_(.95, 1.12), "mid": C_(2.42, .80), "head": C_(START.z, .62), "spine": [(0, 0, .95), (0, 0, 2.42)], "node": [(0, 0, START.z)]})
