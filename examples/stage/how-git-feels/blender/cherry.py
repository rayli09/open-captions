from lib import *
fresh(); world("#0f5a66", .6); R = random.Random(8)
red = mat("cherry", "#b30a1e", .12, coat=1., color2="#7d0414", scale=2.2, sss=.15); stem = mat("stem", "#7f9a35", .5, color2="#5c6d25", scale=6); chrome = mat("chrome", "#dfe4ea", .1, 1, rvar=.04); pink = mat("pink", "#ff6f91", .5); teal = mat("teal", "#1d8f96", .55); cream = mat("cream", "#fbe7cf", .5, coat=.5)
box((0, 3.4, 3), (14, .2, 12), teal, bevel=0)
for i in range(-9, 10): box((i * .72, 3.25, 3), (.34, .06, 12), mat("stripe", "#28a5a8", .55) if i == -9 else D.materials["stripe"], bevel=.01)
for i in range(-8, 9): ball((i * .85, 3.0, 5.1), .13, D.materials.get("bulb") or mat("bulb", "#ffd58a", glow=9.))
def cherry(p, r, tilt, seed):
    n = 24; prof = [(r * math.sin(a) * (1.02 - .04 * math.cos(a)), -r * .95 * math.cos(a) - (.26 * r * math.exp(-((math.pi - a) / .34) ** 2))) for a in [math.pi * i / n for i in range(n + 1)]]; prof[0] = (0, prof[0][1]); prof[-1] = (0, prof[-1][1]); prof = [(max(0, a), b) for a, b in prof]; prof[-1] = (0, prof[-1][1])
    o = lathe(prof, red, p, tilt, 48); return o
heap = []
for lay, (nx, ny, z) in enumerate([(11, 6, .3), (10, 5, .74), (7, 4, 1.12)]):
    for i in range(nx):
        for j in range(ny):
            x = (i - (nx - 1) / 2) * .74 + (.2 if j % 2 else -.12) + R.uniform(-.08, .08); y = (j - (ny - 1) / 2) * .70 + R.uniform(-.08, .08)
            if lay == 2 and abs(x) < .8 and y < .4: continue
            t = (R.uniform(-.6, .6), R.uniform(-.6, .6), R.uniform(0, 6)); p = Vector((x, y, z + R.uniform(-.06, .06))); cherry(p, .40, t, i)
            if R.random() < .55: up = Euler(t).to_matrix() @ Vector((0, 0, 1)); a = R.uniform(0, 6.3); tube([p + up * .24, p + up * .6, p + up * .95 + Vector((.12 * math.cos(a), .12 * math.sin(a), 0)), p + up * 1.25 + Vector((.35 * math.cos(a), .35 * math.sin(a), -.05))], .022, stem, [1, .9, .9, 1.5])
# the one it picks, and all that hang on it
N = 6; REST = [Vector((0, -.45, 1.35)), Vector((.62, -.75, 1.22)), Vector((-.55, -.85, 1.20)), Vector((-1.15, -.5, 1.22)), Vector((1.2, -.9, 1.15)), Vector((.1, -1.3, 1.02))]
chain = [cherry(REST[0], .42, (0, 0, 0), i) for i in range(N)]; links = [tube([(0, 0, 0)] * 4, .026, stem, [1.4, 1, 1, 1.4]) for _ in range(N)]
claw = empty(); P = lambda o: (setattr(o, "parent", claw), o)[1]; P(cyl((0, 0, 4.4), .07, 7, chrome)); P(lathe([(.10, .95), (.34, .90), (.42, .70), (.42, .45), (.30, .36), (.12, .34)], cream, bevel=.02)); P(cyl((0, 0, .66), .43, .10, pink, bevel=.02)); P(ball((0, 0, .32), .16, chrome)); arms = []
for k in range(3):
    piv = empty((0, 0, .46)); piv.parent = claw; piv.rotation_euler = (0, 0, k * math.tau / 3 + math.pi / 2 + .2); h = empty((.26, 0, 0)); h.parent = piv; o = tube([(0, 0, 0), (.35, 0, -.05), (.62, 0, -.42), (.60, 0, -.85), (.34, 0, -1.18), (.22, 0, -1.22)], .062, chrome, [1, 1, 1, 1, .9, .6]); o.parent = h; arms.append(h); o = cyl((0, 0, 0), .09, .16, pink, rot=(math.pi / 2, 0, 0)); o.parent = h
def pose(f):
    s = f / FPS; down = soft(s / .62); grab = soft((s - .62) / .16); up = soft((s - .86) / 1.35) ; z = mix(4.3, 1.42, down) + 2.55 * up; return z, grab, up
def move(f):
    z, grab, up = pose(f); sw = .10 * math.sin(f * .33) * up; claw.location = (sw, -.45, z + .38); claw.rotation_euler = (0, 0, .15 * math.sin(f * .2)); r = [claw]
    for h in arms: h.rotation_euler = (0, mix(-.62, .10, grab), 0); r.append(h)
    dz = 2.55 * up; 
    for i, c in enumerate(chain):
        hang = Vector((sw * (1 - i * .5) + (.24 if i % 2 else -.24) * (i > 0) , -.45 - .05 * i, z - .08 - .74 * i)); need = REST[i].z + .05; k = soft((hang.z - need + .7) / .9) * soft((s_ := f / FPS - .80) / .25) if i else 1; q = Vector((0, 0, 0)); p = REST[i].lerp(hang, k) if i else Vector((sw * grab, -.45, REST[0].z + dz)); c.location = p; c.rotation_euler = (.2 * math.sin(i * 2 + f * .2) * k, (.35 if i % 2 else -.35) * k * (i > 0) + .1 * math.sin(f * .3 + i) * k, i); r.append(c)
    return r
every((0, 60), move)
def before(f):
    move(f); ps = [c.location.copy() for c in chain]
    for i, l in enumerate(links):
        a = ps[i] + Vector((0, 0, .30)); b = (ps[i - 1] + Vector((0, 0, .30))) if i else a + Vector((.1, 0, .75)); m = (a + b) / 2 + Vector((0, 0, .42 if i else .1))
        for j, q in enumerate([a, a.lerp(m, .7), b.lerp(m, .7), b]): l.data.splines[0].points[j].co = (*q, 1)
area((-4, -5, 7), (0, 0, 1.5), 2.2, 800, "#fff2dd"); area((5, -3, 4), (0, 0, 1.5), 2, 420, "#ff8fb0"); area((0, 2.6, 6), (0, 0, 1), 3, 260, "#aef4ff")
camera((0, -8.6, 3.3), (0, 0, 2.28), 42, 2.0, focus=(0, -.8, 1.8))
q = REST[0]; ring = lambda p, r: [(p.x + r * math.cos(a), p.y, p.z + r * math.sin(a)) for a in [math.pi / 2 + k * math.tau / 48 for k in range(49)]]
shoot("cherry", {"rope": [(0, -.45, 7), (0, -.45, q.z + .47)], "one": ring(q, .47), "others": [(p.x, p.y, p.z) for p in REST[1:]], "node": [tuple(q)]}, before=before)
