# Stepwise, the pictures: a flat box becomes a marble run. Stop motion, 12.5 pictures a second, 125 beats a minute, so 6 pictures to a beat.
# python main.py [picture numbers, or beats such as 12.5b]   env: WIDE=1920 SPP=48 KIND=WEBP OUT=folder
import sys, os, math, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); PER = 6
S = fresh(); S.render.use_motion_blur = False; S.view_settings.exposure = .55; S.view_settings.look = "AgX - Punchy"; S.cycles.max_bounces = 5
try: S.cycles.denoising_use_gpu = S.cycles.device == "GPU"
except Exception: pass
R = random.Random(7); V = Vector; TAU = math.tau
RED, BLUE, OCHRE, GREEN, PINK, WHITE = "#d8371f", "#2350b8", "#f2a71b", "#2f8a57", "#f08fa0", "#f4efe2"

# ---------------------------------------------------------------- stuff
def wood(name, a, b, stretch=(1, 9, 9), rough=.5): return mat(name, a, rough, color2=b, scale=2.2, stretch=stretch, bump=.12, bscale=9, detail=8)
beech = wood("beech", "#d9a86c", "#e8c08a"); paints = {k: mat(k, c, .42, coat=.08, bump=.05, bscale=30) for k, c in dict(red=RED, blue=BLUE, ochre=OCHRE, green=GREEN, pink=PINK, white=WHITE).items()}
card = mat("card", "#c39a66", .85, color2="#b98f5c", scale=14, bump=.1, bscale=120); card_in = mat("card_in", "#a87f50", .9); tape = mat("tape", "#e9dcc0", .25, coat=.4); steel = mat("steel", "#d8d8dc", .18, metal=1.); brass = mat("brass", "#e8b04a", .2, metal=1.); black = mat("black", "#17171a", .35, coat=.5)
def picture(name, file, glow=0., rough=.7, alpha=False):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{file}.png"); t.extension = "EXTEND"; b.inputs["Roughness"].default_value = rough
    if alpha:
        x = n.nodes.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[6].default_value = srgb("#c39a66"); n.links.new(t.outputs[0], x.inputs[7]); n.links.new(t.outputs[1], x.inputs[0]); n.links.new(x.outputs[2], b.inputs["Base Color"])
    else: n.links.new(t.outputs[0], b.inputs["Base Color"])
    if glow: n.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = glow
    return m
def sheet(w, d, m, z=0, parent=None):
    o = mesh([(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)], [(0, 1, 2, 3)], m, smooth=False, parent=parent); uv = o.data.uv_layers.new(); 
    for i, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]): uv.data[i].uv = c
    return o

# ---------------------------------------------------------------- the room: old floorboards, a rug's edge, the sun through a window
def floor():
    m = D.materials.new("floor"); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; L = n.links.new; tc = n.nodes.new("ShaderNodeTexCoord")
    br = n.nodes.new("ShaderNodeTexBrick"); br.offset = .37; br.inputs["Scale"].default_value = 1; br.inputs["Brick Width"].default_value = 6.5; br.inputs["Row Height"].default_value = 1.05; br.inputs["Mortar Size"].default_value = .012; br.inputs["Mortar Smooth"].default_value = .1
    br.inputs["Color1"].default_value = (0, 0, 0, 1); br.inputs["Color2"].default_value = (1, 1, 1, 1); br.inputs["Mortar"].default_value = (.5, .5, .5, 1); L(tc.outputs["Object"], br.inputs["Vector"])
    mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.35, 3.2, 1); add = n.nodes.new("ShaderNodeVectorMath"); L(tc.outputs["Object"], mp.inputs[0]); L(mp.outputs[0], add.inputs[0]); sc = n.nodes.new("ShaderNodeVectorMath"); sc.operation = "SCALE"; sc.inputs[3].default_value = 13; L(br.outputs["Color"], sc.inputs[0]); L(sc.outputs[0], add.inputs[1])
    g = n.nodes.new("ShaderNodeTexNoise"); g.inputs["Scale"].default_value = 2.1; g.inputs["Detail"].default_value = 9; g.inputs["Distortion"].default_value = .8; L(add.outputs[0], g.inputs["Vector"])
    r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = srgb("#7d9196"); r.color_ramp.elements[1].position = .72; r.color_ramp.elements[1].color = srgb("#a9b8b6"); L(g.outputs[0], r.inputs[0])
    tone = n.nodes.new("ShaderNodeMix"); tone.data_type = "RGBA"; tone.blend_type = "MULTIPLY"; tone.inputs[0].default_value = .22; L(r.outputs[0], tone.inputs[6]); L(br.outputs["Color"], tone.inputs[7])
    gap = n.nodes.new("ShaderNodeMix"); gap.data_type = "RGBA"; L(br.outputs["Fac"], gap.inputs[0]); L(tone.outputs[2], gap.inputs[6]); gap.inputs[7].default_value = srgb("#2d3638"); L(gap.outputs[2], b.inputs["Base Color"])
    bp = n.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .25; bp.inputs["Distance"].default_value = .03; ma = n.nodes.new("ShaderNodeMath"); ma.operation = "SUBTRACT"; L(g.outputs[0], ma.inputs[0]); L(br.outputs["Fac"], ma.inputs[1]); L(ma.outputs[0], bp.inputs["Height"]); L(bp.outputs[0], b.inputs["Normal"]); b.inputs["Roughness"].default_value = .42
    o = sheet(60, 60, m); return o
floor()
rug = mat("rug", "#e0573a", .95, sheen=.6, bump=.9, bscale=70, color2="#cf4a30", scale=30); box((-1, 8.75, .03), (17, 4.2, .08), rug, bevel=.03)
for i in range(86): box((-9.3 + i * .195, 6.57, .02), (.045, .3, .03), paints["white"], (0, 0, R.uniform(-.25, .25)), bevel=0)
world("#cfe0ee", .42); SUN = sun((.62, -.42, -.78), 6.4, "#ffe2b8", .012)
# the window: bars the sun comes through, far off to the upper left
W0 = V((-.62, .42, .78)); up = V((0, 0, 1)); sx = W0.cross(up).normalized(); sy = sx.cross(W0).normalized(); wall = mat("wall", "#888888", 1)
def bar(u, v, w, h): 
    o = box(W0 * 26 + sx * u + sy * v, (w, h, .05), wall, bevel=0); o.rotation_euler = Matrix((sx, sy, W0)).transposed().to_euler(); o.visible_camera = False; return o
for u in (-8.4, -2.8, 2.8, 8.4): bar(u, 0, .55 if abs(u) < 5 else 1.6, 40)
for v in (-5.6, -.4, 4.8): bar(0, v, 40, .5)
# leaves that throw a shadow on the right
for i in range(13): a = -.9 + i * .2; bar(6.6 + 2.2 * math.cos(a * 2.3), 1 + 2.4 * math.sin(a * 3), .55, 1.5).rotation_euler.rotate_axis("Z", a * 2)

# ---------------------------------------------------------------- the flat boxes
BOXES = [("LOGIN", 4.6, 2.9, .5, .5), ("WEBHOOKS", 6.6, 3.0, .45, -.18), ("TAX", 3.6, 3.6, .7, .22), ("BILLING", 6.9, 3.2, .4, -.55), ("ROLES", 4.0, 3.0, .6, .08), ("MIGRATION", 8.4, 4.3, .8, -.07), ("SEARCH", 4.8, 2.6, .5, .35), ("REFUNDS", 6.0, 3.4, .5, -.3), ("EMAILS", 4.4, 2.6, .35, .16), ("EXPORT", 5.6, 3.0, .6, -.12)]
boxes = []
for n, w, d, h, a in BOXES:
    o = box((-.3, .1, h / 2), (w, d, h), card, (0, 0, a), bevel=.03); s = sheet(d * .93 * 1.4 if d * .93 * 1.4 < w * .93 else w * .93, min(d * .93, w * .93 / 1.4), picture("l" + n, n, alpha=True, rough=.85), h / 2 + .004, o); s.location.x = -(w * .96 - s.dimensions.x) / 2 if w > d * 1.5 else 0
    t = box((w * .5 - .5, 0, h / 2 - .1 if w > d * 1.5 else -9), (.34, d + .02, .22), tape, bevel=.005, parent=o); boxes.append((o, s, t))
# SYNC can be opened: a tray, two lids with half the label each
BW, BD, BH = 6.2, 4.2, .75; tray = empty((-.3, .1, 0))
box((0, 0, .03), (BW, BD, .06), card_in, bevel=0, parent=tray)
for s in (-1, 1): box((s * BW / 2, 0, BH / 2), (.06, BD, BH), card, bevel=.01, parent=tray); box((0, s * BD / 2, BH / 2), (BW, .06, BH), card, bevel=.01, parent=tray)
lids = []
for s in (-1, 1):
    hinge = empty((0, s * BD / 2, BH)); hinge.parent = tray; box((0, -s * BD / 4, .03), (BW, BD / 2 - .01, .05), card, bevel=.01, parent=hinge); l = sheet(BD * .97 * 1.4, BD / 2 - .02, picture("lsync%d" % s, "SYNC", alpha=True, rough=.85), .058, hinge); l.location.y = -s * BD / 4
    for i, c in enumerate([(0, 0), (1, 0), (1, .5), (0, .5)]): l.data.uv_layers[0].data[i].uv = (c[0], c[1] + (.5 if s > 0 else 0))
    lids.append((hinge, s))
strip = box((0, 0, BH + .065), (BW + .02, .3, .012), tape, bevel=0, parent=tray)
# the manual
manual = box((0, 0, .06), (1.75, 2.45, .05), paints["white"], bevel=.01); sheet(1.75, 2.45, picture("man", "manual"), .03, manual)
# the tablet
tab = box((0, 0, .09), (2.5, 3.42, .14), black, bevel=.06, seg=5); TX = [picture("s%d" % i, "s%d" % i, glow=.95, rough=.25) for i in range(8)]; glass = sheet(2.24, 3.136, TX[0], .074, tab)

# ---------------------------------------------------------------- the pieces, each built where it belongs (home) and remembered with its size when it lies flat
P = []   # dicts: o, home (loc, rot), step, flat (w, d, z, rot), group
def piece(o, step, flat, group): P.append(dict(o=o, home=(o.location.copy(), o.rotation_euler.copy()), step=step, flat=flat, group=group)); return o
def cyl_between(a, b, r, m): a, b = V(a), V(b); o = cyl((a + b) / 2, r, (b - a).length, m, bevel=.015, n=24); o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler(); return o
def channel(a, b, m, w=.46, h=.26):
    a, b = V(a), V(b); n = (b - a).length; prof = [(-w / 2, -h * .5), (w / 2, -h * .5), (w / 2, h * .5)] + [(math.cos(t * math.pi / 10) * (w / 2 - .06), h * .5 - math.sin(t * math.pi / 10) * (h - .07)) for t in range(11)] + [(-w / 2, h * .5)]
    v = [(x, y, z) for x in (-n / 2, n / 2) for y, z in prof]; k = len(prof); f = [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)] + [tuple(range(k))[::-1], tuple(range(k, 2 * k))]; o = mesh(v, f, m, bevel=.012); o.location = (a + b) / 2
    d = (b - a).normalized(); s = V((0, 0, 1)).cross(d).normalized(); o.rotation_euler = Matrix((d, s, d.cross(s))).transposed().to_euler(); return o, n
def block(at, size, m, step, g, rot=0): return piece(box(at, size, m, (0, 0, rot), bevel=.045), step, (size[0], size[1], size[2] / 2, (0, 0, 0)), g)
A, B, K = V((-3.7, 1.75, 0)), V((1.35, 1.55, 0)), V((-3.35, -1.15, 0)); BOOK = V((1.55, -2.35, 0))
# the shop, up high
block(A + V((0, 0, .4)), (1.3, 1.3, .8), paints["blue"], 2, 0); block(A + V((0, 0, 1.2)), (1.3, 1.3, .8), beech, 2, 0); block(A + V((0, 0, 1.95)), (1.1, 1.1, .7), paints["white"], 2, 0)
def prism(at, w, d, h, m): o = mesh([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2, 0, h), (w / 2, 0, h)], [(3, 2, 1, 0), (0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], m, bevel=.03); o.location = at; return o
piece(prism(A + V((0, 0, 2.3)), 1.4, 1.4, .75, paints["red"]), 2, (1.4, 1.4, 0, (0, 0, 0)), 1)
aw = empty(A + V((.72, 0, 2.18))); aw.rotation_euler = (0, .5, 0)
for i in range(5): box((0, -.48 + i * .24, 0), (.5, .24, .06), paints["red" if i % 2 == 0 else "white"], bevel=.01, parent=aw)
piece(aw, 2, (.5, 1.2, .04, (0, 0, 0)), 1)
# the ways down
RA, RB = A + V((.55, 0, 1.92)), B + V((-1.02, 0, 1.52)); o, n = channel(RA, RB, paints["ochre"]); piece(o, 3, (n, .46, .13, (0, 0, 0)), 2)
for f in (.3, .7): q = RA.lerp(RB, f); piece(cyl((q.x, q.y, (q.z - .13) / 2), .13, q.z - .13, beech, bevel=.02, n=32), 3, (q.z - .13, .26, .13, (0, math.pi / 2, 0)), 3)
block(B + V((0, 0, .35)), (1.0, 1.0, .7), paints["green"], 4, 0)
inside = [(.12 + .92 * t, .74 * t ** 1.9) for t in (i / 24 for i in range(25))]; bowl = lathe(inside + [(1.08, .77), (1.12, .72)] + [(r + .07 * (1 - i / 24) + .03, z - .1) for i, (r, z) in enumerate(inside[::-1])] , paints["pink"], B + V((0, 0, .85)), n=160); piece(bowl, 4, (2.2, 2.2, .12, (0, 0, 0)), 4)
RC, RD = B + V((-.15, -.62, .72)), K + V((.55, .35, .5)); o, n = channel(RC, RD, paints["blue"]); piece(o, 4, (n, .46, .13, (0, 0, 0)), 2)
for f in (.35, .72): q = RC.lerp(RD, f); piece(cyl((q.x, q.y, (q.z - .13) / 2), .13, q.z - .13, beech, bevel=.02, n=32), 4, (q.z - .13, .26, .13, (0, math.pi / 2, 0)), 3)
# the turn
def arc(c, r, a0, a1, z0, z1, m, w=.46, h=.26, n=26):
    prof = [(-w / 2, -h * .5), (w / 2, -h * .5), (w / 2, h * .5)] + [(math.cos(t * math.pi / 8) * (w / 2 - .06), h * .5 - math.sin(t * math.pi / 8) * (h - .07)) for t in range(9)] + [(-w / 2, h * .5)]; k = len(prof); v = []
    for i in range(n + 1): a = mix(a0, a1, i / n); v += [((r + x) * math.cos(a), (r + x) * math.sin(a), mix(z0, z1, i / n) + z) for x, z in prof]
    f = [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)] + [tuple(range(k)), tuple(range(n * k, n * k + k))[::-1]]; o = mesh(v, f, m, bevel=.012); o.location = c; return o
KC = K + V((.35, -.33, 0)); piece(arc(KC, .72, math.pi * .42, math.pi * 1.58, .5, .4, paints["red"]), 5, (1.3, 1.9, -.25, (0, 0, 0)), 4); block(K + V((-.36, -.33, .13)), (.5, 1.0, .26), beech, 5, 0)
RE, RF = K + V((.52, -1.02, .38)), BOOK + V((-1.55, .1, .24)); o, n = channel(RE, RF, paints["green"]); piece(o, 5, (n, .46, .13, (0, 0, 0)), 2)
# the books: an open one, with lines the marbles lie on
bk = empty(BOOK); page = mat("page", "#fbf6e9", .8); line = mat("line", "#7fa6d8", .8)
box((0, 0, .04), (3.3, 2.1, .08), paints["blue"], bevel=.03, parent=bk)
for s in (-1, 1): box((s * .8, 0, .13), (1.52, 1.94, .12), page, (0, -s * .03, 0), bevel=.03, parent=bk)
for s in (-1, 1):
    for i in range(5): box((s * .8, .72 - i * .36, .195), (1.34, .025, .01), line, (0, -s * .03, 0), bevel=0, parent=bk)
piece(bk, 6, (3.3, 2.1, 0, (0, 0, 0)), 5)
bell = empty(BOOK + V((-1.42, .98, 0))); cyl((0, 0, .5), .05, 1.0, beech, parent=bell, n=20); lathe([(.3, 0), (.27, .1), (.2, .28), (.1, .36), (.0, .38)], brass, (0, 0, .92), parent=bell, n=40); ball((0, 0, 1.33), .06, brass, parent=bell); piece(bell, 6, (.6, 1.3, .3, (math.pi / 2, 0, 0)), 1)
# the other 1,180: pegs, cubes, discs, beads. They go into the towers.
kinds = [("peg", 22), ("cube", 16), ("disc", 15), ("bead", 13), ("plank", 10)]; cols = list(paints); masters = {}
for kd, n in kinds:
    for i in range(n):
        c = cols[(i * 6) // n]; m = paints[c] if kd not in ("peg", "plank") else beech
        if (kd, c) not in masters:
            masters[kd, c] = {"peg": lambda: cyl((0, 0, 0), .07, .62, m, n=20), "cube": lambda: box((0, 0, 0), (.32, .32, .32), m, bevel=.03), "disc": lambda: lathe([(.06, -.05), (.2, -.05), (.2, .05), (.06, .05), (.06, -.05)], m, bevel=.012, n=32), "bead": lambda: ball((0, 0, 0), .15, m), "plank": lambda: box((0, 0, 0), (.95, .24, .09), m, bevel=.02)}[kd](); o = masters[kd, c]
        else: o = link(masters[kd, c].copy())
        st = R.choice([2, 3, 4, 4, 5, 5, 6]); to = {2: A, 3: A.lerp(B, R.random()), 4: B, 5: K, 6: BOOK}[st]; o.location = to + V((R.uniform(-.3, .3), R.uniform(-.3, .3), .3))
        P.append(dict(o=o, home=(o.location.copy(), Euler((0, 0, 0))), step=st, flat={"peg": (.62, .14, .07, (0, math.pi / 2, 0)), "cube": (.32, .32, .16, (0, 0, 0)), "disc": (.4, .4, .05, (0, 0, 0)), "bead": (.3, .3, .15, (0, 0, 0)), "plank": (.95, .24, .045, (0, 0, 0))}[kd], group=10 + [k for k, _ in kinds].index(kd), gone=True, col=cols.index(c)))
# in rows: big things on the left and in the middle, small ones in lines below and beside
def rows(L, x0, x1, y, gap=.17):
    x, tall = x0, 0
    for p in L:
        w, d, z, r = p["flat"]
        if x + w > x1: x = x0; y -= tall + gap; tall = 0
        p["row"] = [x + w / 2, y, d]; x += w + gap; tall = max(tall, d)
    return y - tall - gap
def lines(L, x0, x1, y, gap=.17):   # every row centred on its own height
    row, x = [], x0
    def out(y):
        t = max(p["flat"][1] for p in row)
        for p, cx in row: pass
    i = 0
    while i < len(L):
        x, row, t = x0, [], 0
        while i < len(L) and (x + L[i]["flat"][0] <= x1 or not row): w = L[i]["flat"][0]; row.append((L[i], x + w / 2)); x += w + gap; t = max(t, L[i]["flat"][1]); i += 1
        for p, cx in row: p["row"] = (cx, y - t / 2)
        y -= t + gap
    return y
big = sorted([p for p in P if p["group"] < 10], key=lambda p: (-p["flat"][1], -p["flat"][0])); small = sorted([p for p in P if p["group"] >= 10], key=lambda p: (p["group"], p["col"]))
ch = [p for p in big if p["group"] in (2, 3)]; rest = [p for p in big if p["group"] not in (2, 3)]
y = lines(rest[:-2], -3.75, 3.7, 3.4); tiny = [p for p in small if p["group"] in (11, 12, 13)]; y1 = lines(ch, -3.75, 3.7, min(lines(rest[-2:], -3.75, -1.9, y), lines(tiny, -1.9, 3.7, y, .15))); lines([p for p in small if p["group"] in (10, 14)], -5.75, -3.95, 1.75, .13); 
# in a heap: thrown round the box, no two big ones on one spot
spots = []
for p in sorted(P, key=lambda p: -p["flat"][0] * p["flat"][1]):
    w, d, z, r = p["flat"]; rad = max(.16, (w + d) / 5); best = None
    for t in range(60):
        q = (R.uniform(-6.2, 3.3), R.uniform(-3.3, 3.9)); room = min([math.dist(q, s[0]) - rad - s[1] for s in spots] or [9])
        if best is None or room > best[0]: best = (room, q)
        if room > .05: break
    q = best[1]; spots.append((q, rad)); lift = 0 if best[0] > -.1 else .14
    p["heap"] = (V((*q, z + lift + .01)), Euler((r[0] + (R.uniform(-.12, .12) if lift else 0), r[1], R.uniform(0, TAU)))); p["out"] = R.random()
order = sorted(P, key=lambda p: (p["row"][0] + p["row"][1] * -.8))
for i, p in enumerate(order): p["n"] = i / len(P)

# ---------------------------------------------------------------- the marbles' way
way = [A + V((-.1, 0, 2.05)), RA + V((0, 0, .12)), RB + V((0, 0, .12))]
for i in range(1, 61): f = i / 60; a = math.pi - f * TAU * 2.42; r = mix(.92, .14, f ** .8); way.append(B + V((r * math.cos(a), r * math.sin(a), .85 + .72 * (r / 1.02) ** 1.9 + .13)))
way += [B + V((-.02, -.25, .92)), RC + V((0, 0, .12)), RD + V((0, 0, .12))]
for i in range(17): a = mix(math.pi * .42, math.pi * 1.58, i / 16); way.append(KC + V((.72 * math.cos(a), .72 * math.sin(a), mix(.6, .5, i / 16))))
way += [RE + V((0, 0, .12)), RF + V((0, 0, .12))]
cum = [0]
for a, b in zip(way, way[1:]): cum.append(cum[-1] + (b - a).length)
LONG = cum[-1]
def on(s):
    s = clamp(s, 0, LONG - 1e-4); i = next(i for i in range(len(cum) - 1) if cum[i + 1] > s); return way[i].lerp(way[i + 1], (s - cum[i]) / (cum[i + 1] - cum[i]))
def seat(k): side = -1 if k % 50 < 25 else 1; j = k % 25; return BOOK + V((side * .8 - .56 + (j % 5) * .28, .56 - (j // 5) * .36, .33))
MR = .13; marbles = []; mm = [mat("m%d" % i, c, .08, coat=1.) for i, c in enumerate([RED, BLUE, OCHRE, GREEN, WHITE])]
for i in range(50): marbles.append(ball((0, 0, -9), MR, mm[0] if i == 0 else mm[(i * 7 + i // 5) % 5]))
GO = 23.; FAST = 2.4   # beats: the first one leaves; how long one takes
def marble(k, b):
    t0 = GO if k == 0 else 28.4 + (k - 1) * .15; T = 4.9 if k == 0 else FAST; t = (b - t0) / T
    if t < -.05 or (k and t < 0): return V((0, 0, -9))
    if t < 1: return on(LONG * clamp(t) ** 1.15)
    q = seat(k); e = clamp((t - 1) * T / .5); a = on(LONG); return a.lerp(q, e) + V((0, 0, .25 * math.sin(math.pi * e)))

# ---------------------------------------------------------------- the cat
fur = mat("fur", "#1b1a1d", .7, sheen=.5, bump=.6, bscale=60); cat = empty((-6.0, 3.35, 0)); ball((0, 0, .5), 1., fur, (1.15, .86, .62), lumps=.06, parent=cat); head = empty((-.72, -.62, .82)); head.parent = cat
ball((0, 0, 0), .5, fur, (1.08, .92, .82), parent=head)
for s in (-1, 1): e = lathe([(.2, 0), (.12, .2), (.02, .36), (0, .37)], fur, (s * .3, .06, .3), (-.1, s * .3, 0), n=20, parent=head); e.scale.y = .5
eyes = [ball((s * .19, -.36, .17), .105, mat("eye%d" % s, "#f7c531", .1, coat=1., glow=.25), parent=head) for s in (-1, 1)]; pup = [ball((s * .19, -.43, .23), .05, black, (.5, 1, 1), parent=head) for s in (-1, 1)]
ball((0, -.45, -.02), .045, paints["pink"], parent=head); tail = tube([(.9, .35, .35), (1.35, 0, .32), (1.2, -.6, .3), (.6, -.95, .3), (.0, -1.0, .34)], .15, fur, radii=[1.1, 1.1, 1, .9, .7], parent=cat)

# ---------------------------------------------------------------- the camera's places, the end's letters
cam = camera((0, -5.6, 13.4), (.0, .05, 0), 36, 11); HANG = (V((0, -5.6, 13.4)), V((.0, .05, 0)), 36)
letters = []; font = D.fonts.load(f"{HERE}/tex/rubik.ttf"); x = -5.35
for i, c in enumerate("Stepwise"):
    cu = D.curves.new("t", "FONT"); cu.body = c; cu.font = font; cu.size = 2.75; cu.extrude = .16; cu.bevel_depth = .025; cu.align_x = "LEFT"; o = link(D.objects.new("t", cu)); cu.materials.append(paints[["red", "blue", "ochre", "green", "pink", "red", "blue", "ochre"][i]]); bpy.context.view_layer.update(); w = o.dimensions.x; lo = min(v[0] for v in o.bound_box); o.location = (x - lo, 1.35 - i * .36, .19); x += w + .12; letters.append((o, o.location.copy()))
wide = x - .12 + 5.35
for o, l in letters: l.x += 5.35 - wide / 2; 

HID = V((0, 0, -30))
def hide(o, h): o.hide_render = h; [hide(c, h) for c in o.children]
def look(at, to, lens): cam.location = at; cam.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = lens; cam.data.dof.focus_distance = (V(to) - V(at)).length
def arcmove(a, b, e, h, ra, rb): return a.lerp(b, e) + V((0, 0, h * math.sin(math.pi * e))), Euler([mix(x, y, e) for x, y in zip(ra, rb)])

# ---------------------------------------------------------------- picture k
SORT, BUILD = 12.1, {2: 16., 3: 17., 4: 18., 5: 19.5, 6: 21.}
def scene(k):
    b = k / PER; j = random.Random(k); SUN.data.energy = 6.4 * (1 + j.uniform(-.018, .018)); end = b >= 38
    for i, (o, s, t) in enumerate(boxes): hide(o, not (i * .5 <= b < i * .5 + .5)); o.location.x = -.3 + (.12 if k % 3 == 0 else 0); o.location.z = BOXES[i][3] / 2 + (.25 if k % 3 == 0 else 0)
    hide(tray, b < 5 or end); drop = .3 if k == 30 else 0; open_ = clamp((b - 6.1) / .7); away = clamp((b - 11) / .8); tray.location = V((-.3, .1, drop)).lerp(V((-6.0, 3.35, 0)), soft(away)); tray.rotation_euler = (0, 0, mix(.06, .16, away) + (.03 * math.sin(k * 2.2) if 6.6 < b < 9 else 0)); tray.scale = (mix(1, .66, away),) * 3 if away else (1, 1, 1)
    for h, s in lids: h.rotation_euler = (-s * 2.75 * soft(open_) * (1 if b < 7 else 1 + .03 * math.sin(k)), 0, 0)
    strip.location = V((0, 0, BH + .065)) if b < 5.7 else V((BW * clamp((b - 5.7) / .4) * 2.2, 0, 1.2)); strip.hide_render = b < 5 or b > 6.1
    for p in P:
        o = p["o"]; hl, hr = p["heap"]; rl = V((p["row"][0], p["row"][1] + (.62 if o is bell else 0), p["flat"][2] + .004)); rr = Euler(p["flat"][3]); t0 = 6.9 + p["out"] * 1.9; sh = b < t0 or end
        if not sh:
            e = clamp((b - t0) / 1.); s = SORT + p["n"] * 2.1; se = soft((b - s) / .5); q = BUILD[p["step"]] + (p["n"] * .5 if p.get("gone") else .12 * (P.index(p) % 5)); qe = soft((b - q) / .5)
            if b < s: l, r = arcmove(V((-.3, .1, .6)), hl, e, 4.2 + p["out"] * 2.5, Euler((p["out"] * 9, 5, 3)), hr); 
            elif qe <= 0: l, r = arcmove(hl, rl, se, .7, hr, rr)
            else: l, r = arcmove(rl, p["home"][0], qe, 1.1, rr, p["home"][1]); sh = bool(p.get("gone")) and qe >= .98
            if b < s and e < 1 or 0 < se < 1 or 0 < qe < 1: r.z += j.uniform(-.05, .05)
            o.location, o.rotation_euler = l, r
        hide(o, sh)
    if 27.9 <= b < 28.6 or b > 31.5 and k % 4 == 0 and not end: bell.rotation_euler = (0, .28 * math.sin(k * 2.6), 0)
    hide(manual, not 9.6 <= b < 12.4); e = clamp((b - 9.6) / .4); manual.location = (.2, -.3, mix(3, .5, e)); manual.rotation_euler = (0, 0, mix(1.2, -.12, e))
    if b > 11.9: manual.location.x -= (b - 11.9) * 14
    hide(tab, b < 11.2 or end); e = soft((b - 11.2) / .8); tab.location = (mix(9.5, 5.15, e), .1, .09); tab.rotation_euler = (0, 0, mix(-.8, -.07, e)); i = 0 if b < 12 else 1 if b < 16 else 2 if b < 17 else 3 if b < 18 else 4 if b < 19.5 else 5 if b < 21 else 6 if b < 22.3 else 7; glass.data.materials[0] = TX[i]
    for i, m in enumerate(marbles): m.location = marble(i, b) if b >= 22.4 and not end else HID
    if 22.4 <= b < GO: marbles[0].location = A + V((.2, 0, 3.2 - .1 * (k % 2))) if b < 22.8 else on(0)
    c = 34 <= b < 38; hide(cat, not c); cat.location = (-6.0, 3.35, .1 + (.35 if k == 34 * PER else 0)); cat.rotation_euler = (0, 0, .16); cat.scale = (.95,) * 3; blink = 35.6 < b < 35.9; [setattr(o, "scale", (1, 1, .12 if blink else 1)) for o in eyes]; head.rotation_euler = (0, 0, -.25 if b < 35 else .3)
    for i, (o, l) in enumerate(letters): t = 38 + i * .25; o.hide_render = b < t; e = clamp((b - t) / .34); o.location = l + V((0, 0, 1.6 * (1 - e))); o.rotation_euler = (0, 0, .35 * (1 - e) * (1 if i % 2 else -1))
    # where the camera is: it hangs still, until the first order rolls
    f = clamp((b - GO) / 6)
    if b < GO or 28.5 <= b < 34 : look(*HANG)
    elif end: look(V((.1, -5.2, 12.4)), V((.1, -.3, 0)), 36)
    elif b < 24.4: look(A + V((3.4, -3.6, 4.4)), A + V((1.1 + 1.1 * (b - GO), 0, 1.6)), 42)
    elif b < 26.: look(B + V((-.9, -2.7, 4.6)), B + V((0, 0, 1.1)), 40)
    elif b < 27.3: q = marble(0, b); look(q + V((2.2, -2.3, 1.9)), q + V((-.5, 0, 0)), 38)
    elif b < 28.5: look(BOOK + V((-1.2, -3.7, 3.0)), BOOK + V((-.7, .2, .3)), 40)
    else: e = soft((b - 34) / .5); look(V((-5.5, .5, 5.4)), V((-6.0, 3.1, .5)), 38)
LAST = 41 * PER
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 1280)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.render.threads_mode = "FIXED" if os.environ.get("THREADS") else "AUTO"; S.render.threads = int(os.environ.get("THREADS", 4)); S.cycles.samples = int(os.environ.get("SPP", 48)); kind = os.environ.get("KIND", "WEBP"); S.render.image_settings.file_format = kind; S.render.image_settings.quality = 92; ext = {"WEBP": "webp", "JPEG": "jpg", "PNG": "png"}[kind]
    todo = [int(a) if "b" not in a else round(float(a.strip("b")) * PER) for a in sys.argv[1:]] or range(LAST)
    for k in todo:
        p = f"{OUTD}/{k:03d}.{ext}"
        if os.path.exists(p) and len(sys.argv) < 2: continue
        t = time.time(); scene(k); S.render.filepath = p; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
