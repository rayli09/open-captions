# Probably: 412 ways to say no.   python main.py [picture or beat ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER, END = 12, 92; LAST = END * PER                   # a beat is 12 pictures, at 30 a second. People look to -y, z is up, the floor is 0
S = fresh(); S.render.use_motion_blur = False; S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = .1; world("#ffffff", 1.); BG = S.world.node_tree.nodes["Background"]
def out(x): return 1 - (1 - clamp(x)) ** 3
def back(x, k=1.7): x = clamp(x) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2
def bump(x): return math.sin(pi * clamp(x))
def hop(x): return abs(math.sin(pi * x))
def wave(x): return math.sin(TAU * x)
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))
def Size(x, y=None, z=None): return Matrix.Diagonal(V((x, x if y is None else y, x if z is None else z, 1)))
def put(o, m): o.matrix_basis = m
AWAY = At(0, 0, -60); I = Matrix()
def picture(name, rough=.9):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{name}.jpg"); n.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; return m
_mats = {}
def M(c, rough=.55, coat=.12):
    if c not in _mats: _mats[c] = mat("c" + c.strip("#"), c, rough, coat=coat)
    return _mats[c]

# ------------------------------------------------------------------------------------------------ a kit: round shapes put together to one thing with many colours
def spin(profile, n=20):
    v, f = [], []
    for r, z in profile: v += [(r * math.cos(a * TAU / n), r * math.sin(a * TAU / n), z) for a in range(n)]
    for i in range(len(profile) - 1): f += [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for a in range(n)]
    f.append(tuple(range(n))[::-1]); f.append(tuple(range(len(v) - n, len(v)))); return v, f
def hoop(R, r, n=20, m=6): return [((R + r * math.cos(TAU * j / m)) * math.cos(TAU * i / n), (R + r * math.cos(TAU * j / m)) * math.sin(TAU * i / n), r * math.sin(TAU * j / m)) for i in range(n) for j in range(m)], [(i * m + j, (i + 1) % n * m + j, (i + 1) % n * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(n) for j in range(m)]
def orb(n=20): return spin([(max(1e-3, math.sin(pi * i / (n // 2))), -math.cos(pi * i / (n // 2))) for i in range(n // 2 + 1)], n)
def pill(r, l, n=14): return spin([(r * math.sin(pi / 2 * i / 4) + 1e-4, -l - r * math.cos(pi / 2 * i / 4)) for i in range(5)] + [(r * math.cos(pi / 2 * i / 4) + 1e-4, r * math.sin(pi / 2 * i / 4)) for i in range(5)], n)     # hangs down from its joint
def brick(x, y, z, b=.03):                             # a box with soft edges
    v, f = [], []; n = 3; xs = [(-1, a) for a in range(n + 1)]
    import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.); bmesh.ops.scale(bm, vec=(x, y, z), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:] + bm.verts[:], offset=b, segments=3, profile=.5, affect="EDGES"); bm.verts.ensure_lookup_table(); v = [tuple(q.co) for q in bm.verts]; f = [tuple(q.index for q in p.verts) for p in bm.faces]; bm.free(); return v, f
class Kit:
    def __init__(s): s.v, s.f, s.m, s.mats = [], [], [], []
    def add(s, shape, m, at=I):
        if m not in s.mats: s.mats.append(m)
        k = len(s.v); v, f = shape; s.v += [tuple(at @ V(p)) for p in v]; s.f += [tuple(i + k for i in q) for q in f]; s.m += [s.mats.index(m)] * len(f); return s
    def join(s, kit, at=I):
        for m in kit.mats:
            if m not in s.mats: s.mats.append(m)
        k = len(s.v); s.v += [tuple(at @ V(p)) for p in kit.v]; s.f += [tuple(i + k for i in q) for q in kit.f]; s.m += [s.mats.index(kit.mats[i]) for i in kit.m]
    def make(s, name):
        me = D.meshes.new(name); me.from_pydata(s.v, [], s.f); [me.materials.append(m) for m in s.mats]; me.polygons.foreach_set("material_index", s.m); me.polygons.foreach_set("use_smooth", [True] * len(s.f)); me.update(); o = link(D.objects.new(name, me)); o.name = name; put(o, AWAY); return o

# ------------------------------------------------------------------------------------------------ people
SKIN = ("#ffd2ae", "#f0b48a", "#c98258", "#8d5535", "#5f3824", "#ffc49c"); HAIR = ("#2a1c1a", "#6b3a1e", "#e0a23a", "#b7472a", "#d9d4cf", "#3d2b52", "#141218"); TOP = ("#f4efe6", "#ff5a4d", "#ffc531", "#2f6bff", "#18b07b", "#ff8fc0", "#7a53e0", "#1f2340", "#ff8a2b", "#33c3d6"); PANTS = ("#1f2340", "#3b4a78", "#5b4636", "#2c2c36", "#7b8794")
INK = "#17141f"; WHITE = "#ffffff"
def ortho(x, y, z): return At(x, y, z)
def make_parts(skin, hair, top, pants, style=0, hat=None, tie=None, n=18, mouth="flat", specs=False):
    P = {}; k = Kit(); k.add(spin([(.001, .3), (.19, .3), (.255, .36), (.27, .46), (.25, .62), (.215, .78), (.15, .89), (.07, .935), (.001, .94)], n), M(top)); k.add(spin([(.001, .27), (.17, .275), (.262, .33), (.268, .42)], n), M(pants)); k.add(spin([(.075, .88), (.07, 1.02)], 12), M(skin))
    if tie: k.add(brick(.075, .02, .3, .009), M(tie), At(0, -.232, .7) @ Rx(-.14)); k.add(orb(10), M(tie), At(0, -.165, .885) @ Size(.045, .035, .035))
    P["body"] = k; h = Kit(); c = At(0, 0, .29); h.add(orb(n + 4), M(skin), c @ Size(.31, .295, .31)); h.add(orb(10), M(skin), c @ At(0, -.3, -.03) @ Size(.045, .05, .04)); [h.add(orb(10), M(skin), c @ At(s * .305, .01, -.02) @ Size(.05, .06, .07)) for s in (-1, 1)]
    for s in (-1, 1):
        h.add(orb(12), M(INK, .3, .6), c @ At(s * .108, -.272, .045) @ Size(.037, .022, .05)); h.add(orb(8), M(WHITE), c @ At(s * .108 + .012, -.291, .063) @ Size(.011, .008, .012))
        h.add(brick(.1, .02, .022, .008), M(hair if hair != "#d9d4cf" else "#8f8a86"), c @ At(s * .112, -.268, .137) @ Rx(-.45) @ Ry(s * (.12 if mouth != "sad" else -.32)))
        if specs: h.add(hoop(.084, .011), M(INK), c @ At(s * .108, -.297, .04) @ Rx(pi / 2 - .08))
    if mouth == "flat": h.add(brick(.1, .018, .018, .007), M("#7a2b2b"), c @ At(0, -.286, -.115))
    if mouth == "smile": [h.add(brick(.045, .018, .02, .007), M("#7a2b2b"), c @ At(x, -.284, -.12 + abs(x) * .45) @ Ry(-x * 9)) for x in (-.066, -.03, .0, .03, .066)]
    if mouth == "sad": [h.add(brick(.045, .018, .02, .007), M("#7a2b2b"), c @ At(x, -.284, -.105 - abs(x) * .4) @ Ry(x * 8)) for x in (-.05, -.018, .018, .05)]
    if mouth == "o": h.add(orb(12), M("#5a1f22"), c @ At(0, -.278, -.12) @ Size(.04, .02, .05))
    H = M(hair, .7, 0.); cap = [(1.04 * math.sin(pi * i / 16), 1.04 * math.cos(pi * i / 16)) for i in range(0, 9)][::-1]; cap[-1] = (.001, 1.04)
    if style != 5 or hat: h.add(spin([(r * .31, z * .31) for r, z in cap], n + 4), H, c @ At(0, .02, .02) @ Rx(-.42))
    if style == 1: h.add(orb(14), H, c @ At(0, .1, .37) @ Size(.13))                                         # bun
    if style == 2: h.add(orb(16), H, c @ At(0, .1, -.06) @ Size(.335, .25, .33))                              # bob
    if style == 3: [h.add(orb(12), H, c @ At(.24 * math.cos(a), .03 + .2 * math.sin(a), .2 + .06 * math.sin(a)) @ Size(.13)) for a in (0, .7, 1.4, 2.1, 2.8, 3.5, 5.8)]; h.add(orb(12), H, c @ At(0, .02, .31) @ Size(.16))   # curls
    if style == 4: [h.add(orb(12), H, c @ At(s * .33, .08, .1) @ Size(.11)) for s in (-1, 1)]                 # two bunches
    if style == 6: h.add(orb(14), H, c @ At(.05, -.13, .27) @ Rx(.3) @ Size(.2, .16, .09))                    # quiff
    if hat == "bowler": h.add(spin([(.001, .0), (.4, .0), (.42, .02), (.4, .035), (.27, .04), (.27, .16), (.2, .25), (.001, .28)], 24), M("#1b1a24", .6), c @ At(0, .03, .2) @ Rx(-.12))
    if hat == "cap": h.add(spin([(.001, .2), (.12, .19), (.25, .11), (.315, .0), (.315, -.03), (.001, -.03)], 24), M("#ff5a4d"), c @ At(0, .02, .14)); h.add(orb(16), M("#ff5a4d"), c @ At(0, -.3, .14) @ Size(.2, .16, .02))
    if hat == "party": h.add(spin([(.13, 0), (.001, .32)], 18), M("#ffc531"), c @ At(0, .02, .29))
    P["head"] = h
    for s in ("L", "R"): a = Kit().add(pill(.068, .21, 12), M(top)); P["ua" + s] = a; a = Kit().add(pill(.062, .13, 12), M(top)); a.add(orb(12), M(skin), At(0, 0, -.25) @ Size(.08, .075, .085)); P["fa" + s] = a; a = Kit().add(pill(.085, .16, 12), M(pants)); a.add(orb(12), M(INK), At(0, -.05, -.24) @ Size(.095, .15, .065)); P["leg" + s] = a
    return P
# where the parts are: yaw, lean (forward), roll of the whole; head turned, nodding, tilted; an arm is (forward, out, elbow, turn); legs forward; low = how far it sinks
def joints(yaw=0., lean=0., roll=0., ht=0., hn=0., hr=0., L=(0, .12, .15), R=(0, .12, .15), ll=0., lr=0., low=0., squash=0.):
    W = Rz(yaw) @ At(0, 0, -low) @ Size(1 + squash * .5, 1 + squash * .5, 1 - squash); up = W @ At(0, 0, .3) @ Rx(lean) @ Ry(roll) @ At(0, 0, -.3); J = dict(body=up, head=up @ At(0, 0, .95) @ Rz(ht) @ Rx(hn) @ Ry(hr))
    for s, (f, o, e, *t), leg in (("L", L, ll), ("R", R, lr)): d = 1 if s == "L" else -1; u = up @ At(d * .225, 0, .82) @ Rx(-f) @ Ry(-d * o) @ Rz(-d * (t[0] if t else 0)); J["ua" + s] = u; J["fa" + s] = u @ At(0, 0, -.22) @ Rx(-e); J["leg" + s] = W @ At(d * .115, 0, .3) @ Rx(-leg)
    return J
class Person:
    def __init__(s, name, **k): s.o = {p: kit.make(f"{name}_{p}") for p, kit in make_parts(**k).items()}
    def pose(s, at=I, **k):
        for p, m in joints(**k).items(): put(s.o[p], at @ m)
    def away(s): [put(o, AWAY) for o in s.o.values()]
def looks_of(i, kid=False): return dict(skin=SKIN[int(rnd(i) * 6)], hair=HAIR[int(rnd(i + 40) * 7)], top=TOP[int(rnd(i + 80) * 10)], pants=PANTS[int(rnd(i + 120) * 5)], style=int(rnd(i + 160) * 7), tie=("#ff5a4d", "#2f6bff", "#ffc531", None, None)[int(rnd(i + 200) * 5)], hat="bowler" if i % 11 == 4 else None, specs=i % 5 == 2)
POOL = [Person(f"p{i}", n=14, **looks_of(i)) for i in range(36)]
NINA = dict(skin="#c98258", hair="#2a1c1a", top="#ffc531", pants="#1f2340", style=1); DAVE = dict(skin="#ffd2ae", hair="#b7472a", top="#9fb0bd", pants="#5b4636", style=6, specs=True, tie="#5b4636"); BOSS = dict(skin="#f0b48a", hair="#d9d4cf", top="#1f2340", pants="#2c2c36", style=0, tie="#ff5a4d")
nina = Person("nina", mouth="smile", **NINA); nina_o = Person("ninao", mouth="o", **NINA); boss = Person("boss", **BOSS); boss2 = Person("bossb", mouth="smile", **BOSS); dave = Person("dave", **DAVE)
CAST = {k: Person(k, **v) for k, v in dict(cfo=dict(skin="#8d5535", hair="#141218", top="#18b07b", pants="#1f2340", style=2, specs=True), fan=dict(skin="#ffd2ae", hair="#e0a23a", top="#ff8fc0", pants="#3b4a78", style=4, mouth="smile"), lord=dict(skin="#ffc49c", hair="#d9d4cf", top="#7b2b3b", pants="#2c2c36", style=0, hat="bowler", tie="#ffc531"), lady=dict(skin="#ffd2ae", hair="#6b3a1e", top="#7a53e0", pants="#1f2340", style=2, mouth="smile"),
    punk=dict(skin="#5f3824", hair="#ff5a4d", top="#1f2340", pants="#5b4636", style=3), shy=dict(skin="#ffd2ae", hair="#2a1c1a", top="#33c3d6", pants="#2c2c36", style=2), cool=dict(skin="#8d5535", hair="#141218", top="#f4efe6", pants="#141218", style=0, hat="cap"), suit=dict(skin="#f0b48a", hair="#6b3a1e", top="#2f6bff", pants="#1f2340", style=6, tie="#ffc531"), kid=dict(skin="#ffd2ae", hair="#e0a23a", top="#ff5a4d", pants="#2f6bff", style=4, mouth="o")).items()}
MD = Person("mdave", n=12, **DAVE); MK = [Person("mkida", n=12, skin="#ffd2ae", hair="#e0a23a", top="#ff5a4d", pants="#2f6bff", style=4, mouth="o"), Person("mkidb", n=12, skin="#8d5535", hair="#141218", top="#ffc531", pants="#18b07b", style=3, mouth="o")]

# ------------------------------------------------------------------------------------------------ cats
class Cat:
    def __init__(s, name, c, c2, n=18):
        b = Kit(); b.add(orb(n), M(c), At(0, .12, .3) @ Size(.25, .3, .3)); b.add(orb(n), M(c2), At(0, -.03, .34) @ Size(.17, .2, .22)); [b.add(pill(.07, .3, 12), M(c), At(x, -.12, .38)) for x in (-.1,)]; b.add(orb(12), M(c2), At(-.1, -.15, .05) @ Size(.08, .11, .06)); [b.add(orb(12), M(c), At(x, .02, .07) @ Size(.13, .2, .08)) for x in (-.2, .2)]
        h = Kit(); h.add(orb(n), M(c), At(0, 0, .17) @ Size(.25, .22, .2)); h.add(orb(12), M(c2), At(0, -.17, .11) @ Size(.1, .07, .065)); h.add(orb(8), M("#ff8fa0"), At(0, -.235, .14) @ Size(.025, .02, .018))
        for d in (-1, 1): h.add(spin([(.1, 0), (.055, .1), (.004, .19)], 12), M(c), At(d * .15, .02, .29) @ Ry(d * .28) @ Size(1, .6, 1)); h.add(orb(12), M("#ffe45c", .25, .5), At(d * .1, -.185, .2) @ Size(.052, .03, .052)); h.add(orb(10), M(INK), At(d * .1, -.209, .2) @ Size(.018, .014, .044)); [h.add(brick(.17, .006, .007, .002), M(WHITE), At(d * .19, -.19, .1 + j * .03) @ Ry(d * (.1 - j * .16))) for j in (0, 1)]
        t = Kit(); [t.add(orb(12), M(c if i < 17 else c2), At(0, .0275 * i, .003 * i * i * .55) @ Size(.055)) for i in range(21)]
        p = Kit().add(pill(.066, .24, 12), M(c)); p.add(orb(12), M(c2), At(0, -.02, -.3) @ Size(.08, .1, .065)); s.o = dict(body=b.make(name + "_body"), head=h.make(name + "_head"), tail=t.make(name + "_tail"), paw=p.make(name + "_paw"))
    def pose(s, at=I, ht=0., hn=0., hr=0., tail=0., paw=0., side=0.): put(s.o["body"], at); put(s.o["head"], at @ At(0, -.06, .54) @ Rz(ht) @ Rx(hn) @ Ry(hr)); put(s.o["tail"], at @ At(0, .36, .1) @ Rz(tail)); put(s.o["paw"], at @ At(.1, -.12, .38) @ Rz(side) @ Rx(-paw))
    def away(s): [put(o, AWAY) for o in s.o.values()]
cat = Cat("cat", "#ff9a3c", "#fff1dc", 24); CATS = [Cat("mcata", "#ff9a3c", "#fff1dc", 14), Cat("mcatb", "#2a2733", "#f4efe6", 14), Cat("mcatc", "#9aa3b2", "#ffffff", 14)]

# ------------------------------------------------------------------------------------------------ things
parcel = Kit().add(brick(.5, .4, .34, .03), M("#ff5a4d")).add(brick(.09, .41, .35, .01), M(WHITE)).add(brick(.51, .09, .35, .01), M(WHITE)).add(orb(12), M(WHITE), At(-.07, 0, .2) @ Ry(.6) @ Size(.1, .05, .05)).add(orb(12), M(WHITE), At(.07, 0, .2) @ Ry(-.6) @ Size(.1, .05, .05)).make("parcel")
teacup = Kit().add(spin([(.03, 0), (.055, .02), (.075, .1), (.066, .1), (.05, .03), (.001, .02)], 20), M(WHITE, .3, .6)).add(spin([(.001, -.01), (.11, .0), (.12, .015), (.001, .005)], 20), M("#33c3d6", .3, .6)).make("teacup")
plant = Kit().add(spin([(.001, 0), (.24, 0), (.31, .4), (.34, .4), (.34, .48), (.28, .48), (.28, .43), (.001, .43)], 28), M("#e2693a", .8, 0.))
for i in range(26): a = i * 2.4; l = .55 + .45 * rnd(i); plant.add(orb(10), M(("#2f9e57", "#1f7a45", "#58c06a")[i % 3], .6), At(.1 * math.cos(a), .1 * math.sin(a), .36 + .1 * rnd(i + 9)) @ Rz(a) @ Ry(.25 + .8 * rnd(i + 5)) @ At(0, 0, .28 * l) @ Size(.1, .045, .42 * l))
plant = plant.make("plant")
banana = Kit(); [banana.add(orb(12), M("#ffd92e" if 0 < i < 10 else "#5b4636"), At(0, -.12 * math.sin((i - 5) * .17 + pi / 2) + .1, .22 * math.sin((i - 5) * .24)) @ Size(.052 * (1 if 1 < i < 9 else .6))) for i in range(11)]; banana = banana.make("banana")
table = Kit().add(brick(2.0, .95, .08, .03), M("#fff3dc")); [table.add(brick(.09, .09, .72, .02), M("#d9b48a"), At(x, y, -.38)) for x in (-.88, .88) for y in (-.36, .36)]; table = table.make("table")
paper = Kit().add(brick(.46, .6, .025, .006), M(WHITE, .8, 0.)); [paper.add(brick(.34 if j else .2, .035, .004, .001), M("#17141f" if j == 0 else "#b9bcc8"), At(0 if j else -.07, .2 - j * .085, .0145)) for j in range(5)]; paper.add(brick(.18, .03, .004, .001), M("#2f6bff"), At(.08, -.22, .0145)); paper = paper.make("paper")

# ------------------------------------------------------------------------------------------------ the rooms and their boards
TONE = dict(cream="#ffe9c9", black="#1b1826", work="#2f6bff", britain="#e23a3a", silent="#f39a1d", cats="#12a08a", kids="#ff7fb0", dave="#7b8a99"); BOARDS = ("work", "britain", "silent", "cats", "kids", "dave")
def cove(m, r=4., n=14): p = [(-40, 0)] + [(9 + r * math.sin(a), r - r * math.cos(a)) for a in (pi / 2 * i / n for i in range(n + 1))] + [(9 + r, 40)]; return mesh([(x, y, z) for x in (-60, 60) for y, z in p], [(i, i + len(p), i + 1 + len(p), i + 1) for i in range(len(p) - 1)], m)
ROOM = {k: cove(mat("room_" + k, a, .95)) for k, a in TONE.items()}
PITCH = 1.55; NX, NY = 9, 4; SPOT = [((c - 4) * PITCH, (r - 1.5) * PITCH) for r in range(NY) for c in range(NX)]      # from the front row, left to right
def flat(w, d, m, z=.012): o = mesh([(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)], [(0, 1, 2, 3)], m, smooth=False); uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; return o
BM = {k: picture("board_" + k) for k in BOARDS}; BOARD = {k: flat(NX * PITCH, NY * PITCH, BM[k]) for k in BOARDS}
MANY = {o.name: [(x, y, 0) for x, y in SPOT] for o in MD.o.values()}
for j, K in enumerate(MK): MANY |= {o.name: [(x, y, 0) for i, (x, y) in enumerate(SPOT) if (i + i // 9) % 2 == j] for o in K.o.values()}
for j, K in enumerate(CATS): MANY |= {o.name: [(x, y, 0) for i, (x, y) in enumerate(SPOT) if (i * 2 + i // 9) % 3 == j] for o in K.o.values()}

def act(i, b, kind):                                   # what somebody on a board does: slow enough not to flicker
    t = b * .5 + rnd(i + 7); w = wave(t); a = (i * 7 + dict(work=0, britain=3, silent=5).get(kind, 0)) % 12; e = .35 * wave(b * .25 + rnd(i))
    if a == 0: return dict(ht=.55 * w)
    if a == 1: return dict(L=(.5, .7 + .15 * w, 1.5), R=(.5, .7 + .15 * w, 1.5), hr=.2 * w, squash=-.03 * abs(w))
    if a == 2: return dict(L=(.75, -.1, 1.75, .7), R=(.75, -.1, 1.75, .7), ht=e, hn=-.12)
    if a == 3: return dict(yaw=2.6, ll=.6 * w, lr=-.6 * w, L=(-.6 * w, .12, .4), R=(.6 * w, .12, .4), lean=.1)
    if a == 4: return dict(R=(1.1, .5, 2.2), hr=.15, ht=.3 + e, L=(.2, .3, .3 + .4 * abs(w)))
    if a == 5: return dict(L=(1.5, -.25, 1.25), R=(1.5, -.25, 1.25), hn=.3, ht=.25 * w)
    if a == 6: return dict(R=(.1, 1.5, .1), ht=-.7 + .2 * w, L=(0, .2, .3))
    if a == 7: return dict(R=(1.55, .0, .12), L=(-.2, .2, .2), lean=-.12, ht=.4 * w, hn=-.1)
    if a == 8: return dict(L=(.9, -.05, 1.35), hn=.42, ht=.25, R=(0, .15, .2))
    if a == 9: return dict(lean=.2 + .05 * w, hn=.5, hr=.25, L=(.2, .05, .1), R=(.2, .05, .1), low=.02)
    if a == 10: return dict(ll=.5 * w, lr=-.5 * w, lean=.14, yaw=-1.5, L=(.5 * w, .1, .5), R=(-.5 * w, .1, .5))
    return dict(L=(2.7, .35 + .3 * w, .3), hr=-.12, ht=.15)
# everybody at once, for the end: one thing for each board, standing still
def crowd(kind):
    k = Kit(); parts = {}
    def one(key, spec, m, j):
        if key not in parts: parts[key] = make_parts(n=8, **spec)
        [k.join(parts[key][p], m @ q) for p, q in j.items() if p in parts[key]]
    for i, (x, y) in enumerate(SPOT):
        if kind == "cats": c = TOP[8] if i % 3 == 0 else "#2a2733" if i % 3 == 1 else "#9aa3b2"; k.add(orb(10), M(c), At(x, y, .3) @ Size(.25, .3, .3)); k.add(orb(10), M(c), At(x, y - .08, .7) @ Size(.25, .22, .2)); [k.add(spin([(.09, 0), (.004, .19)], 6), M(c), At(x + d * .15, y - .06, .83)) for d in (-1, 1)]
        elif kind == "dave": one("d", DAVE, At(x, y), joints())
        elif kind == "kids": one("k", dict(skin="#ffd2ae", hair="#e0a23a", top="#ff5a4d", pants="#2f6bff", style=4, mouth="o"), At(x, y) @ Size(.62), joints(L=(2.6, .5, .2), R=(2.6, .5, .2)))
        else: q = i % 12; one(q, looks_of(q), At(x, y), joints(**act(i, 1, kind)))
    return k.make("crowd_" + kind)
CROWD = {k: crowd(k) for k in BOARDS}; SMALL = {k: flat(NX * PITCH, NY * PITCH, BM[k], .06) for k in BOARDS}
SLAB = {k: Kit().add(brick(NX * PITCH + .5, NY * PITCH + .5, .1, .04), M(TONE[k], .9, 0.)).make("slab_" + k) for k in BOARDS}

# ------------------------------------------------------------------------------------------------ light, camera
keyl = area((-6, -8, 9), (0, 0, .6), 3, 1500, "#fff0d8"); fill = area((8, -7, 4), (0, 0, 1), 4, 320, "#dfe8ff"); rim = area((4, 5, 7), (0, 0, 1), 2, 420, "#ffffff"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=11., focus=(0, 0, .9)): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus) - at).length
ALL = POOL + [nina, nina_o, boss, boss2, dave, MD, cat] + MK + CATS + list(CAST.values()); THINGS = [parcel, teacup, plant, banana, table, paper] + list(CROWD.values()) + list(SMALL.values()) + list(SLAB.values()) + list(ROOM.values()) + list(BOARD.values())
def clear(big=1.):
    [p.away() for p in ALL]; [put(o, AWAY) for o in THINGS]
    for l, at, e, s in ((keyl, (-6, -8, 9), 1500, 3), (fill, (8, -7, 4), 320, 4), (rim, (4, 5, 7), 420, 2)): l.location = V(at) * big; l.data.energy = e * big * big; l.data.size = s * big
def room(k): put(ROOM[k], I)
def near(t, x=0., d=5.2, z=1.0, h=1.25): look((x * .4, -d + .08 * t, h), (x, 0, z), 46, 11)
def rise(t): return .16 * bump(t / .45)                   # a small hop when somebody comes on
# ------------------------------------------------------------------------------------------------ the shots, by the beat
def ask(b): clear(); room("cream"); t = b; h = back(t / .6); nina.pose(At(0, 0, rise(t)), hn=-.32, hr=.1 * wave(t * .25), L=(1.05, -.12, .75), R=(1.05, -.12, .75), squash=.08 * bump((t - .4) / .4)); put(parcel, At(0, -.52, .86 + rise(t)) @ Rz(.06 * wave(t * .5)) @ Size(1.05 * h)); look((0, -3.9 + .06 * t, 2.1), (0, -.1, .98), 42, 11, (0, -.2, 1))
def hmm(b):                                            # three who think about it
    i = min(2, int((b - 3.5) / .5 + 1e-6)) if b >= 3.5 else 0; clear(); room("cream"); p = [CAST["cfo"], CAST["suit"], CAST["lady"]][i]; t = b - (3.5 + .5 * i); p.pose(I, hr=(.2, -.2, .15)[i], hn=(.1, -.1, .1)[i], ht=(.3, -.35, .2)[i] + .2 * t, R=((1.6, -.1, 1.7), (0, .1, .2), (.9, .7, 1.6))[i], L=((0, .1, .2), (1.2, -.3, 1.9), (.9, .7, 1.6))[i]); look((0, -2.9, 1.3), (0, 0, 1.12), 50, 11)
def circle(b, a=5.0):                                  # "Let's circle back." He does
    clear(); room("cream" if b < 9 else "work"); t = b - a; an = (t - .75) * 2.5 - pi / 2; r = .72; (boss).pose(At(r * math.cos(an), r * math.sin(an) + .3), yaw=an + pi, ll=.6 * wave(t * 1.3), lr=-.6 * wave(t * 1.3), L=(-.55 * wave(t * 1.3), .12, .5), R=(.55 * wave(t * 1.3), .12, .5), roll=.1, ht=-.4); look((0, -5.6, 2.0), (0, 0, .82), 46, 11)
def isit(b): clear(); room("cream"); t = b - 7; nina_o.pose(I, hr=.22 * soft(t * 2), hn=-.2, L=(.95, -.12, .85), R=(.95, -.12, .85)); put(parcel, At(0, -.52, .84)); look((0, -3.6, 1.9), (0, -.1, 1.02), 42, 11, (0, -.2, 1))
def nono(b):                                           # no, no, no
    i = max(0, min(2, int((b - 9.5) / .5 + 1e-6))); clear(); room(("work", "britain", "silent")[i]); p = [CAST["cfo"], CAST["lord"], CAST["punk"]][i]; t = b - 9.5 - .5 * i; p.pose(I, ht=(-1) ** i * (.45 - 1.4 * t), hn=-.05, R=((0, .1, .2), (1.55, 0, .1), (.75, -.1, 1.75, .7))[i], L=((0, .1, .2), (0, .1, .2), (.75, -.1, 1.75, .7))[i]); look((0, -2.9, 1.25), (0, 0, 1.1), 50, 11)
def lineup(b):                                         # there are 412 ways to say no
    clear(); room("black"); t = b - 11
    for i, (p, k) in enumerate(((CAST["cfo"], dict(ht=.45 * wave(b * .5))), (CAST["cool"], dict(L=(.75, -.1, 1.75, .7), R=(.75, -.1, 1.75, .7), hn=-.1)), (CAST["lord"], dict(R=(1.55, 0, .1), lean=-.1)), (CAST["punk"], dict(L=(.5, .75, 1.5), R=(.5, .75, 1.5), hr=.2 * wave(b * .5))), (CAST["fan"], dict(L=(2.7, .35 + .25 * wave(b * .5), .3))), (dave, dict(ht=.3 * wave(b * .5 + .3))))): q = t - i * .12; x = (i - 3) * 1.12; p.pose(At(x + (.0 if i < 4 else 1.12), 0, .0 if q > .5 else -1.8 * (1 - back(q / .5))), **k)
    q = t - .5; cat.pose(At(1.12, -.1, 0 if q > .5 else -1.2 * (1 - back(q / .5))), ht=.4 * wave(b * .25), tail=.5 * wave(b * .5)); look((0, -10. + .06 * t, 1.7), (0, 0, 1.72), 46, 16)
def loop(b):                                           # "I'll loop in Dave."
    clear(); room("work"); t = b - 17; CAST["suit"].pose(At(-.38, 0, rise(t)), ht=-.6 * soft(t * 2), R=(.1, 1.35 * 0, .2), L=(.35, 1.45 * back(t / .5), .1)); q = back((t - .55) / .5); dave.pose(At(.8, .1, -1.7 * (1 - q)) , ht=.5 * wave((t - 1.05) * .9) * (t > 1.05)); near(t)
def quarter(b): clear(); room("work"); t = b - 19; CAST["cfo"].pose(At(0, 0, rise(t)), L=(.5, .8 * back(t / .4), 1.5), R=(.5, .8 * back(t / .4), 1.5), ht=.4 * wave(t * .6), squash=-.05 * bump(t / .6)); near(t, d=4.6)
def love(b): clear(); room("work"); t = b - 21; y = 6.5 * soft((t - .5) / 1.7) ; CAST["fan"].pose(At(0, y, rise(t)), R=(1.45, .1, .9), L=(1.45, .1, .9), ll=.5 * wave(t * 1.2), lr=-.5 * wave(t * 1.2), hr=.1 * wave(t)); near(t, d=4.6)
def interesting(b): clear(); room("britain"); t = b - 27; e = .5 + .5 * math.cos(t * pi); CAST["lord"].pose(At(0, 0, rise(t)), hn=-.12 + .2 * soft(t - .4), R=(.95, -.1, 1.35), L=(.55, .0, 1.0)); put(teacup, At(0, 0, rise(t)) @ joints(R=(.95, -.1, 1.35), hn=0)['faR'] @ At(0, -.1, -.27) @ Rx(2.3) @ At(0, 0, .02) @ Size(1.2)); near(t, d=4.2, z=1.05)
def lunch(b): clear(); room("britain"); t = b - 29; a = soft((t - .7) / .35); w = wave(t * 1.1); CAST["lady"].pose(At(1.9 * (t - 1.) ** 1.5 if t > 1. else 0, 0, rise(t)), yaw=1.5 * a, L=mixa((2.7, .4 + .3 * wave(t * .8), .3), (-.5 * w, .1, .5), a), R=mixa((0, .1, .2), (.5 * w, .1, .5), a), ll=.6 * w * a, lr=-.6 * w * a); near(t, d=4.6)
def mixa(p, q, k): return tuple(mix(u, v, k) for u, v in zip(p, q))
def quite(b): clear(); room("britain"); t = b - 31; a = back((t - .25) / .5); boss.pose(At(0, 0, rise(t)), yaw=0, hn=-.42 * a, ht=.7 * a, L=(.75, -.1, 1.75, .7), R=(.75, -.1, 1.75, .7), lean=-.08 * a); near(t, d=4.2, z=1.05)
def asleep(b): clear(); room("silent"); t = b - 37; a = clamp((t - .35) / .5) ** 2; a = a if a < 1 else 1 - .06 * bump((t - .85) / .25); CAST["punk"].pose(At(.35, 0, .24 * a + rise(t)) @ Ry(-pi / 2 * a) , L=(0, .1 + .4 * a, .1), R=(0, .1, .1), hr=.1 * a); near(t, d=5., z=.75)
def behind(b): clear(); room("silent"); t = b - 39; put(plant, At(0, -.55, 0) @ Size(1.02)); u = back((t - .5) / .35) - clamp((t - 1.35) / .15); CAST["shy"].pose(At(.62 * u, .1, -.1), roll=.35 * u, low=.18, hr=.1 * u); near(t, d=4.8, z=.85)
def moonwalk(b): clear(); room("silent"); t = b - 41; w = wave(t * .9); CAST["cool"].pose(At(.6 - .42 * t, 0), yaw=1.45, lean=.16, ll=.45 * w, lr=-.45 * w, L=(.35 * w, .1, .7), R=(-.35 * w, .1, .7), hn=.12); near(t, d=5.)
def phone(b): clear(); room("silent"); t = b - 43; e = joints(R=(1.25, .62, 2.25), hr=.16, ht=.35, L=(.6, .6, 1.4 + .3 * wave(t * .5))); CAST["suit"].pose(At(0, 0, rise(t)), R=(1.25, .62, 2.25), hr=.16 + .05 * wave(t * .5), ht=.35, L=(.6, .6, 1.4 + .3 * wave(t * .5))); put(banana, At(0, 0, rise(t)) @ e["faR"] @ At(0, -.03, -.29) @ Rx(1.2) @ Rz(1.2) @ Size(1.25)); near(t, d=4., z=1.08)
def gravity(b):                                        # the contract goes over the edge
    clear(); room("cats"); t = b - 49; put(table, At(0, 0, .74)); p = .9 * bump((t - .35) / .5) + 1.0 * soft((t - 1.) / .25); x = .42 + .2 * soft((t - .45) / .3); f = clamp((t - 1.15) / .5); x += .75 * soft((t - 1.0) / .3)
    put(paper, At(x, -.12, .8 - 1.1 * f * f) @ Ry(1.1 * f)); cat.pose(At(-.18, .05, .78), ht=(-.1 if t < 1.55 else 0) + .55 * soft((t - .2) / .3) * (t < 1.6), hn=.25 * (t < 1.6) - .1, tail=.4 * wave(t * .5), paw=p, side=.9); look((0, -4.6, 1.75), (.15, 0, 1.0), 46, 11, (0, 0, 1))
def sits(b): clear(); room("cats"); t = b - 51; put(table, At(0, 0, .74)); put(paper, At(0, -.2, .8) @ Rz(.05)); q = back(t / .4); cat.pose(At(0, -.1, .8 + .5 * (1 - clamp(t / .3)) ** 2), hn=-.1, ht=.0, tail=.6 * wave(t * .5), hr=.15 * soft(t - .7)); look((0, -4.1, 1.7), (0, 0, 1.12), 46, 11, (0, 0, 1))
def kidno(b, at=I, p=None, b0=56): t = b - b0; w = wave(b * .75); (p or CAST["kid"]).pose(at @ At(0, 0, .25) @ Rz(-.5) @ At(0, .35, 0) @ Rx(pi / 2) @ Size(.72), ll=.55 * w, lr=-.55 * w, L=(2.6 + .35 * w, .4, .2), R=(2.6 - .35 * w, .4, .2), hn=-1.2, ht=.3 * wave(b * .5))
def kid(b): clear(); room("kids"); kidno(b); look((0, -3.4 + .05 * (b - 56), .72), (0, 0, .46), 46, 11, (0, -.3, .5))
def daves(b): clear(); room("dave"); t = b - 61; dave.pose(At(0, 0, rise(t)), ht=.5 * wave((t - .8) * .7) * (t > .8)); near(t, d=4.2, z=1.05)
def board(kind, a):
    def f(b):
        clear(1.9); room(kind); t = b - a; put(BOARD[kind], I)
        for i, (x, y) in enumerate(SPOT):
            if kind in ("work", "britain", "silent"): j = (i * 5 + dict(work=0, britain=11, silent=23)[kind]) % 36; POOL[j].pose(At(x, y, .22 * bump((t - .05 * (i % 9) - .06 * (i // 9)) / .5)), **act(i, b, kind))
        if kind == "cats": CATS[0].pose(ht=.4 * wave(b * .25), tail=.5 * wave(b * .5), paw=.7 + .6 * wave(b * .5)); CATS[1].pose(Rz(2.7), tail=.6 * wave(b * .5 + .3), ht=.2 * wave(b * .25)); CATS[2].pose(Rz(-.5), hn=-.25, ht=.3 * wave(b * .25 + .5), tail=.4 * wave(b * .5 + .6))
        if kind == "kids": [kidno(b + .4 * j, I, K) for j, K in enumerate(MK)]
        if kind == "dave": MD.pose(At(0, 0, .15 * bump(t / .4)), ht=.55 * wave((t - .3) * .6))
        w = .55 if kind == "dave" else 1.; x = w * (-1.6 + 3.2 * (t / 4)); look((x, -12., 8.3), (x * .8, .1, 1.05), 44, 16, (0, 0, .8))
    return f
WHERE = {k: At((i % 3 - 1) * 15., 4 - (i // 3) * 7.4) for i, k in enumerate(BOARDS)}
def everybody(b, rate=1.):
    for i, k in enumerate(BOARDS): h = .35 * bump((b - 66 - .16 * i) / .5); m = WHERE[k] @ At(0, 0, h); put(SMALL[k], m); put(SLAB[k], m); put(CROWD[k], m @ At(0, 0, .06))
def allof(b): clear(3.2); room("cream"); t = b - 66; everybody(b); p = mix(.55, 1, soft(t / 3.6)); look((0, mix(-18, -41, p), mix(14, 43, p)), (0, mix(2, 3.6, p), 0), 46, 22, (0, 0, 0))
def which(b): clear(); room("cream"); t = b - 70; nina_o.pose(I, hr=-.2 + .1 * wave(t * .4), hn=-.15, ht=.35 * wave(t * .33), L=(.95, -.12, .85), R=(.95, -.12, .85)); put(parcel, At(0, -.52, .84)); look((0, -3.6 + .05 * t, 1.8), (0, -.1, 1.02), 42, 11, (0, -.2, 1))
def found(b):                                          # number 1: he still circles
    clear(); room("work"); t = b - 73; an = (t - 1.1) * 1.25 - pi / 2; r = .6; boss.pose(At(1.15 + r * math.cos(an), .35 + r * math.sin(an)), yaw=an + pi, ll=.5 * wave(t * .8), lr=-.5 * wave(t * .8), L=(-.45 * wave(t * .8), .12, .5), R=(.45 * wave(t * .8), .12, .5), roll=.1, ht=-.4); look((0, -5.4, 1.9), (0, 0, .95), 46, 11)
def title(b): clear(); room("cream"); t = b - 78; nina.pose(At(1.35, 0, rise(t) + .12 * hop(t * .5) * (t < 4)), yaw=-.2, hn=-.05, hr=.12 * wave(t * .25), L=(1.05, -.12, .75), R=(1.05, -.12, .75)); put(parcel, At(1.35, 0, 0) @ Rz(-.2) @ At(0, -.52, .86 + rise(t) + .12 * hop(t * .5) * (t < 4))); look((0, -5.2, 1.4), (0, 0, .98), 46, 11, (1.3, 0, 1))
def march(b): clear(); room("cream"); t = b - 85; boss2.pose(At(0, 0, rise(t)), L=(.5, .7 * back(t / .4), 1.5), R=(.5, .7 * back(t / .4), 1.5), hr=.16, hn=.05 * wave(t * .5)); near(t, d=4.2, z=1.05)
def again(b):
    clear(); room("cream"); t = b - 88; yes = b >= 90; u = .1 * bump((t - 2.) / .6) + .07 * bump((t - 3.) / .5); (nina if yes else nina_o).pose(At(0, 0, u), hr=(.24 if not yes else -.12) * soft(t * 2), hn=-.22, L=(.95, -.12, .85), R=(.95, -.12, .85)); put(parcel, At(0, -.52, .84 + u)); look((0, -3.6 + .1 * t, 1.9), (0, -.1, 1.02), 42, 11, (0, -.2, 1))
SHOTS = [(0, ask), (3, hmm), (5, circle), (7, isit), (9, nono), (11, lineup), (15, lambda b: circle(b, 15)), (17, loop), (19, quarter), (21, love), (23, board("work", 23)), (27, interesting), (29, lunch), (31, quite), (33, board("britain", 33)), (37, asleep), (39, behind), (41, moonwalk), (43, phone), (45, board("silent", 45)), (49, gravity), (51, sits), (53, board("cats", 53)), (56, kid), (58, board("kids", 58)), (61, daves), (63, board("dave", 63)), (66, allof), (70, which), (73, found), (78, title), (85, march), (88, again)]
CUTS_AT = sorted({round(a * PER) for a, _ in SHOTS} | {48, 54, 120, 126, 1080}); AROUND, FAR = 6, 140
MIDDLE = (11, 23, 33, 45, 53, 58, 63, 66, 73, 78)       # in all other shots the words stand on the left, so somebody stands on the right
def scene(k): b = k / PER; a, f = [q for q in SHOTS if b >= q[0] - 1e-6][-1]; f(b); cam.location.x -= 0 if a in MIDDLE else .19 * -cam.location.y * {17: .72, 39: .55, 37: 1.12}.get(a, 1.); bpy.context.view_layer.update()
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:04d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
