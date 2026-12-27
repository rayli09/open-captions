from lib import *
fresh(); world("#8a8f98", .22); R = random.Random(3)
lea = mat("leather", "#17171a", .42, coat=0., bump=1.0, bscale=26, color2="#1f1f23", scale=2, detail=9, rvar=.12); tape = mat("tape", "#0c0c0e", .9, bump=.6, bscale=120); brass = mat("tooth", "#d6d8dc", .18, 1, rvar=.08); red = mat("thread", "#b01020", .6)
PITCH = .17; N = 62; Y0 = -5.2
def gap(y, ys): u = max(0, y - ys); return .05 + 1.9 * (u / 4.5) ** 1.45 if u > 0 else .05
teeth = []
for i in range(N):
    for side in (-1, 1): e = empty(); 
    
teeth = []
for i in range(N):
    for side in (-1, 1):
        e = empty(); a = box((side * .10, 0, .05), (.26, .105, .10), brass, bevel=.022); b = box((side * -.045, 0, .065), (.11, .125, .13), brass, bevel=.035); a.parent = b.parent = e; teeth.append((e, side, Y0 + i * PITCH + (0 if side < 0 else PITCH / 2)))
M = 90; COLS = [0, .12, .30, .34, .40, .50, .62, .9, 1.4, 2.2, 3.4, 6]; HGT = [0, 0, 0, .10, .17, .18, .15, .13, .16, .14, .16, .12]
def cloth(side): 
    n = len(COLS); f = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1)[::side] for i in range(M - 1) for j in range(n - 1)]; o = mesh([(0, 0, 0)] * (M * n), [], None) if 0 else None; me = D.meshes.new("cloth"); me.from_pydata([(side * COLS[j], -6 + 14 * i / (M - 1), HGT[j]) for i in range(M) for j in range(n)], [], f); o = done(link(D.objects.new("cloth", me)), lea, sub=2); me.materials.append(tape)
    for k, p in enumerate(me.polygons): p.material_index = 1 if k % (n - 1) < 3 else 0
    return o
cl = [cloth(-1), cloth(1)]; stitches = []
for side in (-1, 1):
    for i in range(46): stitches.append((box((0, 0, 0), (.035, .17, .03), mat("st", "#77777c", .7), bevel=.012), side, -5.4 + i * .25))
sl = empty(); P = lambda o: (setattr(o, "parent", sl), o)[1]
c = [(-.20, -.52), (.20, -.52), (.34, .05), (.40, .42), (.12, .56), (0, .40), (-.12, .56), (-.40, .42), (-.34, .05)]; cu = D.curves.new("s", "CURVE"); cu.dimensions = "2D"; cu.fill_mode = "BOTH"; cu.extrude = .05; cu.bevel_depth = .04; cu.bevel_resolution = 4; s = cu.splines.new("POLY"); s.points.add(len(c) - 1); s.use_cyclic_u = True
for i, (x, y) in enumerate(c): s.points[i].co = (x, y, 0, 1)
o = link(D.objects.new("slider", cu)); cu.materials.append(brass); o.location = (0, 0, .28); o.parent = sl; P(box((0, -.02, .44), (.13, .52, .10), brass, bevel=.04))
pull = empty((0, .16, .50)); pull.parent = sl; ring = tube([(.12 * math.cos(a), -.12 + .14 * math.sin(a), 0) for a in [k * math.tau / 12 for k in range(12)]], .03, brass, cyclic=True); ring.parent = pull
o = box((0, -.78, 0), (.36, 1.12, .07), brass, bevel=.03, seg=4); o.parent = pull; o = box((0, -.86, .036), (.22, .78, .03), mat("in", "#8d9096", .3, 1), bevel=.012); o.parent = pull
def ys(f):
    s = f / FPS; go = -3.6 + 4.5 * soft(s / .95) ** 1.0; 
    for a in (1.30, 1.62, 1.90): t = s - a; go += .16 * math.sin(clamp(t / .22) * math.pi) if t > 0 else 0
    return go
def move(f):
    y = ys(f); r = []
    for e, side, ty in teeth: g = gap(ty, y); d = (gap(ty + .05, y) - gap(ty - .05, y)) / .1; e.location = (side * g, ty, 0); e.rotation_euler = (0, 0, -side * math.atan(d) * .8); r.append(e)
    for o, side, ty in stitches: g = gap(ty, y) - .05; d = (gap(ty + .05, y) - gap(ty - .05, y)) / .1; o.location = (side * (g + .56), ty, .19); o.rotation_euler = (0, 0, -side * math.atan(d)); r.append(o)
    sl.location = (0, y, 0); v = ys(f + 1) - ys(f - 1); pull.rotation_euler = (.12 + clamp(v * .8, 0, .45) + .05 * math.sin(f), 0, .10 * math.sin(f * .9) * (1 if f < 26 else 2.2)); return r + [sl, pull]
every((0, 60), move); base = [[Vector(v.co) for v in o.data.vertices] for o in cl]
def before(f):
    y = ys(f)
    for o, b, side in zip(cl, base, (-1, 1)):
        for v, q in zip(o.data.vertices, b): g = gap(q.y, y) - .05; v.co = (q.x + side * g * max(0, 1 - max(0, abs(q.x) - .9) / 9), q.y, q.z + .05 * math.sin(q.y * 1.3 + abs(q.x) * 2) * min(1, abs(q.x)))
        o.data.update()
box((0, 0, -.6), (20, 20, .2), mat("shirt", "#c9cbd0", .95, bump=.5, bscale=50), bevel=0)
area((-5, 4, 4.5), (0, 0, 0), 1.6, 620, "#ffffff"); area((5, -2, 3), (0, 0, 0), 1.2, 170, "#dfe6ff"); area((0, 6, 7), (0, 0, 0), 5, 160, "#ffffff")
camera((0, -4.6, 7.4), (0, .15, .1), 50, 2.8, focus=(0, .2, .3))
E1 = lambda side: [(side * gap(y, ys(0)) , y, .12) for y in [ys(0) + i * .35 for i in range(28)]]
shoot("merge", {"left": E1(-1), "right": E1(1), "one": [(0, ys(0) - i * .3, .12) for i in range(12)], "node": [(0, ys(0), .2)], "end": [(0, ys(30), .2)]}, before=before)
