# Ideally: Derek would like a house. He changes his mind.   python main.py [picture or beat ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER, END = 12, 66; LAST = END * PER                   # a beat is 12 pictures, at 30 a second. People look to -y, z is up, the floor is 0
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
    if hat == "hard": h.add(spin([(.001, .2), (.12, .19), (.25, .12), (.325, .0), (.4, -.02), (.4, -.045), (.001, -.045)], n + 6), M("#ffc531", .35, .5), c @ At(0, .0, .15) @ Rx(-.1)); h.add(brick(.07, .5, .05, .02), M("#ffc531", .35, .5), c @ At(0, .0, .33) @ Rx(-.1))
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

# ------------------------------------------------------------------------------------------------ Derek, his chair and the eight who build
DEREK = dict(skin="#ffd2ae", hair="#8a4b2a", top="#5a3fd6", pants="#3b2f4a", style=3, specs=True); derek = Person("derek", n=24, **DEREK); derek_o = Person("dereko", n=24, mouth="o", **DEREK); derek_s = Person("dereks", n=24, mouth="smile", **DEREK)
G_ = M("#1f7a5c", .8, 0.); chair = Kit().add(brick(1.15, 1.0, .34, .12), G_, At(0, 0, .3)).add(brick(1.15, .3, 1.35, .14), G_, At(0, .42, .82) @ Rx(-.1)).add(brick(.26, 1.0, .5, .12), G_, At(-.52, -.02, .55)).add(brick(.26, 1.0, .5, .12), G_, At(.52, -.02, .55))
[chair.add(pill(.045, .1, 10), M("#6b4326"), At(x, y, .14)) for x in (-.45, .45) for y in (-.38, .38)]; chair = chair.make("chair")
LOOKS = [dict(skin=SKIN[i % 6], hair=HAIR[(i * 3) % 7], top="#ff7a1f", pants="#2f5fb8", style=(0, 2, 0, 5, 2, 0)[i % 6], hat="hard") for i in range(6)]
BUILD = [Person(f"b{i}", n=14, **k) for i, k in enumerate(LOOKS)]; BUILDO = [Person(f"bo{i}", n=14, mouth="o", **k) for i, k in enumerate(LOOKS)]
plank = Kit().add(brick(1.5, .16, .05, .015), M("#e0a96a", .7, 0.)).make("plank"); drops = [Kit().add(orb(10), M("#7fd6ff", .1, .8), Size(.03, .03, .045)).make(f"drop{i}") for i in range(6)]

# ------------------------------------------------------------------------------------------------ the houses: each one is what he said last
WOOD = "#8a5a34"; GLASS = "#bfeaff"
def roof(k, w, d, h, c, z, n=5):                       # a gable with rows of tiles
    s = math.hypot(w / 2, h); a = math.atan2(h, w / 2)
    for side in (-1, 1):
        for i in range(n): u = (i + .5) / n; k.add(brick(s / n * 1.25, d, .07, .02), M(c, .7, 0.), At(side * (w / 2 * (1 - u)), 0, z + h * u) @ Ry(side * (a + .1)))
    v = [(-w / 2 + .12, y, z) for y in (-d / 2 + .1, d / 2 - .1)] + [(w / 2 - .12, y, z) for y in (-d / 2 + .1, d / 2 - .1)] + [(0, y, z + h - .1) for y in (-d / 2 + .1, d / 2 - .1)]; return (v, [(0, 2, 4), (1, 5, 3), (0, 4, 5, 1), (2, 3, 5, 4)])
def window(k, x, z, y=-.8, s=.36): k.add(brick(s + .1, .08, s + .1, .02), M(WHITE), At(x, y, z)); k.add(brick(s, .1, s, .015), M(GLASS, .1, .8), At(x, y - .005, z)); k.add(brick(.03, .12, s, .005), M(WHITE), At(x, y - .01, z)); k.add(brick(s, .12, .03, .005), M(WHITE), At(x, y - .01, z))
def door(k, x=0., y=-.8, c=WOOD, h=.72): k.add(brick(.44, .08, h, .03), M(c), At(x, y - .02, h / 2)); k.add(orb(10), M("#ffd92e", .3, .5), At(x + .14, y - .08, h * .48) @ Size(.035))
def base(wall, tiles, w=2., z=1.2, chim=True, doorc=WOOD, kit=None):
    k = kit or Kit(); k.add(brick(w, 1.6, z, .04), M(wall, .8, 0.), At(0, 0, z / 2)); g = roof(k, w + .3, 1.9, .85, tiles, z - .02); k.add(g, M(wall, .8, 0.)); door(k, 0, c=doorc); [window(k, x, .78) for x in (-.62, .62)]; k.add(hoop(.17, .035, 18), M(WHITE), At(0, -.88, z + .32) @ Rx(pi / 2)); k.add(spin([(.001, -.02), (.16, -.02), (.16, .02), (.001, .02)], 18), M(GLASS, .1, .8), At(0, -.875, z + .32) @ Rx(pi / 2))
    if chim: k.add(brick(.24, .24, .6, .02), M(tiles, .8, 0.), At(.6, .3, z + .72)); k.add(brick(.32, .32, .08, .02), M(wall), At(.6, .3, z + 1.02))
    return k
def tower(k, x, wall, cone, h=2.1, r=.42): k.add(spin([(r, 0), (r, h), (r + .06, h), (r + .06, h + .08), (.001, h + .08)], 24), M(wall, .8, 0.), At(x, -.25)); k.add(spin([(r + .16, h + .06), (.001, h + 1.0)], 24), M(cone, .6), At(x, -.25)); k.add(pill(.018, .4, 8), M(WHITE), At(x, -.25, h + 1.35)); k.add(brick(.3, .02, .18, .005), M("#ffc531"), At(x + .16, -.25, h + 1.27)); window(k, x, h * .72, -.25 - r + .01, .26)
def modern(k=None):
    k = k or Kit(); w = M("#ffffff", .6, 0.); k.add(brick(2.1, 1.5, .95, .02), w, At(-.1, .05, .475)); k.add(brick(2.5, 1.5, .84, .02), w, At(.45, -.2, 1.36)); k.add(brick(1.3, .06, .66, .01), M("#23384a", .08, 1.), At(-.25, -.72, .5)); k.add(brick(1.95, .06, .52, .01), M("#23384a", .08, 1.), At(.5, -.96, 1.4)); [k.add(brick(.03, .08, .52, .005), w, At(.5 + x, -.97, 1.4)) for x in (-.32, .32)]; k.add(brick(1.0, .7, .5, .02), M("#ff5a4d"), At(-.55, .2, 2.0)); [k.add(brick(.05, .05, 1.0, .01), M("#23384a"), At(x, -.8, .5)) for x in (1.55,)]; return k
def cosy():
    k = modern(); [k.add(orb(12), M(("#e0b062", "#cf9a4a", "#efc57c")[i % 3], .95, 0.), At(-.72 + 2.35 * rnd(i), -.85 + 1.3 * rnd(i + 50), 1.86 + .12 * rnd(i + 90)) @ Rz(6 * rnd(i + 20)) @ Size(.34, .2, .13)) for i in range(70)]
    for i in range(24): a = i / 24 * TAU; k.add(orb(10), M(("#ff5a4d", "#fff1dc")[i // 2 % 2], .95, 0.), At(.45 + 1.3 * math.cos(a), -.2 + .82 * math.sin(a), 1.02 + .02 * math.sin(3 * a)) @ Size(.19, .14, .11))
    k.add(brick(.24, .24, .7, .02), M("#b5533a", .8, 0.), At(1.1, .2, 2.2)); return k
def round_():                                          # a ball to live in, with a small ball on either side
    k = Kit(); W_ = M("#ffb3cf", .75, 0.); P_ = M("#8a4fe0", .6)
    for x, y, q in ((0, 0, 1.12), (-1.28, .1, .62), (1.28, .1, .62)):
        k.add(orb(36), W_, At(x, y, q * .82) @ Size(q)); k.add(spin([(q * 1.03 * math.cos(a), q * 1.03 * math.sin(a)) for a in (pi / 2 * i / 8 for i in range(3, 9))], 36), P_, At(x, y, q * .84)); k.add(hoop(q * .955, .05, 40), M(WHITE), At(x, y, q * .84 + q * .57 - .17 * q))
        z = q * .62; v = 1 if x else 0
        if v: k.add(orb(20), M(WHITE), At(x, y - q * .93, q * .85) @ Size(.2, .09, .2)); k.add(orb(20), M(GLASS, .1, .8), At(x, y - q * .97, q * .85) @ Size(.15, .08, .15))
    k.add(orb(24), M(WOOD), At(0, -.98, .4) @ Size(.27, .14, .42)); k.add(orb(10), M("#ffd92e", .3, .5), At(.12, -1.11, .4) @ Size(.035)); [k.add(orb(20), M(WHITE), At(x, -.95, 1.02) @ Size(.2, .1, .2)) or k.add(orb(20), M(GLASS, .1, .8), At(x, -1., 1.02) @ Size(.15, .08, .15)) for x in (-.48, .48)]; return k
def cat(c, c2, serious=False, spots=None):
    k = Kit(); k.add(brick(2.1, 1.6, 1.5, .28), M(c, .8, 0.), At(0, 0, .8)); [k.add(spin([(.42, 0), (.24, .42), (.02, .82)], 20), M(c, .8, 0.), At(d * .68, 0, 1.48) @ Ry(d * .16) @ Size(1, .55, 1)) or k.add(spin([(.24, 0), (.13, .24), (.01, .48)], 16), M(c2, .8, 0.), At(d * .68, -.17, 1.54) @ Ry(d * .16) @ Size(1, .3, 1)) for d in (-1, 1)]
    for d in (-1, 1): k.add(orb(24), M(WHITE), At(d * .5, -.79, 1.08) @ Size(.27, .08, .3)); k.add(orb(20), M(INK, .2, .8), At(d * .5, -.86, 1.08) @ Size(.09, .04, .23)); [k.add(brick(.75, .02, .025, .006), M(INK), At(d * 1.12, -.8, .72 + .13 * j) @ Ry(d * (.12 - .16 * j))) for j in range(3)]
    k.add(orb(20), M(c2, .8, 0.), At(0, -.78, .74) @ Size(.36, .14, .22)); k.add(orb(16), M("#ff5a7a"), At(0, -.92, .84) @ Size(.09, .06, .065)); k.add(orb(20), M(WOOD), At(0, -.8, .26) @ Size(.24, .06, .34)); [k.add(orb(14), M(c, .8, 0.), At(1.15 + .12 * math.sin(i * .35), .45, .15 + i * .12) @ Size(.15)) for i in range(18)]
    if serious: [k.add(hoop(.33, .035, 24), M(INK), At(d * .5, -.93, 1.08) @ Rx(pi / 2)) for d in (-1, 1)]; k.add(brick(.36, .04, .05, .01), M(INK), At(0, -.95, 1.1)); k.add(brick(.62, .05, .28, .02), M(WHITE), At(0, -.86, .5)); k.add(brick(.18, .05, .5, .03), M("#e0402a"), At(0, -.92, .24)); k.add(orb(12), M("#e0402a"), At(0, -.92, .5) @ Size(.12, .05, .09))
    if spots: [k.add(orb(14), M(spots), At(x, -.8, z) @ Size(.13, .05, .13)) for x, z in ((-.88, .5), (-.6, .3), (.62, .3), (.88, .55), (0, 1.42), (-.3, 1.5), (.3, 1.5), (.95, 1.35), (-.95, 1.35))]
    return k
FONT = D.fonts.load(HERE + "/../assets/fonts/lilita.ttf")
def letters(text, high, m, deep=.06):
    c = D.curves.new("w", "FONT"); c.body = text; c.font = FONT; c.align_x = "CENTER"; c.extrude = deep; c.bevel_depth = .012; c.bevel_resolution = 1; c.resolution_u = 5; c.materials.append(m); c.size = high / .7; o = link(D.objects.new("word_" + text, c)); o.name = "word_" + text; put(o, AWAY); return o
def towers(n, wall="#ffb3cf", tiles="#8a4fe0"): k = base(wall, tiles); [tower(k, x, wall, tiles) for x in (1.2, -1.2)[:n]]; return k
def make_all():
    H = dict(first=base("#fff1dc", "#e0502f"), big=base("#fff1dc", "#e0502f"), pink=base("#ff2f8f", "#c0125f", doorc="#7a0c3e"), pale=base("#ffb3cf", "#8a4fe0"), one=towers(1), two=towers(2), round=round_(), modern=modern(), cosy=cosy(), cat=cat("#ff9a3c", "#ffe3bf"), serious=cat("#ff9a3c", "#ffe3bf", True), blue=cat("#2f6bff", "#bcd2ff", True), green=cat("#22a860", "#c4f0c8", True), dots=cat("#ffffff", "#ffd2e2", True, "#ff2f8f"))
    return {k: v.make("h_" + k) for k, v in H.items()}
HOUSE = make_all(); WHEEL = [Kit().add(spin([(.001, -.09), (.3, -.09), (.36, -.05), (.36, .05), (.3, .09), (.001, .09)], 24), M("#1f1c28", .8, 0.), Rx(pi / 2)).add(spin([(.001, -.11), (.16, -.11), (.16, .11), (.001, .11)], 16), M("#ffc531"), Rx(pi / 2)).add(brick(.28, .24, .05, .01), M(WHITE)).make(f"wheel{i}") for i in range(4)]
BALLOON = Kit()
for i in range(9): a = i * 2.4; r = .3 * math.sqrt(i); x, y, z = r * math.cos(a) * 1.5, r * math.sin(a), 1.9 + .5 * math.cos(i * 1.7) - .5 * r; BALLOON.add(orb(22), M(("#ff5a4d", "#ffc531", "#2f6bff", "#ff8fc0", "#18b07b")[i % 5], .3, .6), At(x, y, z) @ Size(.42, .42, .5)); q = V((x, y, z - .5)); BALLOON.add(pill(.012, q.length, 6), M(WHITE), Matrix.Translation(q) @ (V((0, 0, -1)).rotation_difference(-q)).to_matrix().to_4x4())
BALLOON = BALLOON.make("balloons")
SIGN = Kit().add(brick(1.7, .1, .56, .05), M("#1f2340"), At(0, 0, 0)).make("sign"); NAME_ = letters("DEREK", .34, M("#ffc531", .4, .3))
PUFF = [Kit().add(orb(14), M("#fff6e6", .95, 0.)).make(f"puff{i}") for i in range(12)]
# ------------------------------------------------------------------------------------------------ the rooms
TONE = dict(sun="#ffc93c", coral="#ff7d66", sky="#6fc3f7", mint="#7fdcb5", cream="#ffeccb", plum="#4b2f7f")
def cove(m, r=4., n=14): p = [(-40, 0)] + [(9 + r * math.sin(a), r - r * math.cos(a)) for a in (pi / 2 * i / n for i in range(n + 1))] + [(9 + r, 40)]; return mesh([(x, y, z) for x in (-60, 180) for y, z in p], [(i, i + len(p), i + 1 + len(p), i + 1) for i in range(len(p) - 1)], m)
ROOM = {k: cove(mat("room_" + k, a, .95)) for k, a in TONE.items()}
keyl = area((-6, -8, 9), (0, 0, .6), 3, 1500, "#fff0d8"); fill = area((8, -7, 4), (0, 0, 1), 4, 320, "#dfe8ff"); rim = area((4, 5, 7), (0, 0, 1), 2, 420, "#ffffff"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=14., focus=(0, 0, 1)): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus) - at).length
PEOPLE = [derek, derek_o, derek_s] + BUILD + BUILDO; THINGS = [chair, plank, BALLOON, SIGN, NAME_] + drops + list(HOUSE.values()) + WHEEL + PUFF + list(ROOM.values())
def clear(big=1.4):
    [p.away() for p in PEOPLE]; [put(o, AWAY) for o in THINGS]
    for l, at, e, s in ((keyl, (-6, -8, 9), 1500, 3), (fill, (8, -7, 4), 320, 4), (rim, (4, 5, 7), 420, 2)): l.location = V(at) * big; l.data.energy = e * big * big; l.data.size = s * big
HX, HY = 1.55, .7                                      # where the house stands
CHAIR = At(-2.55, -.9) @ Rz(.62)
def sit(who, ht=0., hn=0., hr=0., L=(.95, .1, .5), R=(.95, .1, .5), up=0.): put(chair, CHAIR); who.pose(CHAIR @ At(0, .02, .24 + up), ll=1.35, lr=1.35, ht=ht, hn=hn, hr=hr, L=L, R=R)
POINT = (1.45, .1, .08); CHIN = (1.45, -.35, 2.0); REST = (.95, .1, .5); UPW = (2.6, .3, .2)
def puffs(t, at=(HX, HY, 0), wide=1.5):
    for i, o in enumerate(PUFF):
        a = i / 12 * TAU + .3; q = clamp(t / 1.1)
        if 0 < q < 1: r = wide * (.75 + .75 * out(q)); put(o, At(at[0] + r * math.cos(a), at[1] + .75 * r * math.sin(a), at[2] + .12 + .35 * q * rnd(i)) @ Size(.25 * (1 - q) ** .8 * (.7 + .6 * rnd(i + 4))))
def grow(t): p = back(clamp(t / .5), 2.2); return Size(mix(1.18, 1, p), mix(1.18, 1, p), max(.02, mix(.15, 1, p)))      # it comes up out of the ground with a bounce
def house(name, t, s=1., lift=0., tilt=0., turn=0.): m = At(HX, HY, lift) @ Rz(turn) @ Ry(tilt) @ Size(s) @ grow(t); put(HOUSE[name], m); puffs(t, wide=1.35 * s); return m
RING = [(-.25, -.75, .9), (.55, -1.25, .3), (2.5, -1.2, -.5), (3.2, -.6, -1.0), (3.15, .9, -2.0), (-.45, .8, 1.9)]
def crew(b, t, how="work", s=.62):                     # the six: they jump when he speaks, then they hammer, carry and wave
    for i, (x, y, w) in enumerate(RING):
        j = .3 * bump((t - .06 * i) / .45); q = wave(b * .75 + i * .37); k = dict(yaw=w, L=(.6 + .5 * q, .2, .8), R=(1.7 + .7 * q, .1, .7), hn=-.15)
        if i % 3 == 1: k = dict(yaw=w - .5, L=(2.5, .3 + .2 * q, .2), R=(2.5, .3 - .2 * q, .2), hn=-.3, ht=.2 * q)
        if i % 3 == 2: k = dict(yaw=w, L=(1.4, .0, .3), R=(1.4, .0, .3), ll=.4 * q, lr=-.4 * q, lean=.1)
        if how == "stare": k = dict(yaw=math.atan2(-2.55 - x, -(-.9 - y)) , L=(.1, .1, .1), R=(.1, .1, .1), hn=-.05); j = 0
        if how == "flat": f = clamp((t - .12 * i) / .35) ** 2; BUILD[i].pose(At(x, y, .15 * f) @ Rz(w) @ Size(s) @ Rx(-pi / 2 * f), L=(0, .2 + 1.2 * f, .1), R=(0, .2 + 1.2 * f, .1)); continue
        (BUILDO if how == "stare" else BUILD)[i].pose(At(x, y, j) @ Size(s), **k)
# ------------------------------------------------------------------------------------------------ the shots, by the beat. The words stand at the top left
def A(t, push=.06): look((-.35 + .05 * t, -9.6 + push * t, 2.7), (-.15, 0, 1.62), 44, 16)
def B(t, x=0.): look((HX - 2.9 + x, -7.4 + .08 * t, 1.1), (HX - .75, 0, 1.55), 40, 16)           # low, the house is huge
def C(t): look((-3.5, -6.6, 3.9), (.35, .3, 1.35), 38, 16)                                       # past his chair
def E(t, z=1.62): look((-2.05, -3.9 + .05 * t, z), (-2.86, -.95, 1.42), 42, 12, (-2.55, -1, 1.4))   # his face
def shot(name, a, view, tone, s=1., act=POINT, who=None, pop=.7, before=None, bs=1., extra=None):
    def f(b):
        clear(); put(ROOM[tone], I); t = b - a; q = t - pop
        if q < 0 and before: put(HOUSE[before], At(HX, HY) @ Size(bs) @ Size(1 + .05 * soft(t / pop), 1 + .05 * soft(t / pop), 1 - .12 * soft(t / pop)))
        if q >= 0: house(name, q, s)
        sit(who or (derek_o if t < pop else derek), ht=-.1, hn=-.08 + .06 * wave(t * .5), R=REST if act is UPW else act, L=act if act is UPW else REST, up=.05 * bump(t / .4)); crew(b, t); view(t)
        if extra: extra(b, t, q)
    return f
def please(b):                                         # a house, please
    clear(); put(ROOM["sun"], I); t = b; q = t - 2.5; sit(derek_o if t < 2 else derek, ht=-.1, hr=.08 * wave(t * .25), R=mixa(REST, POINT, soft((t - .2) / .3)), L=REST); crew(b, t if t < 2 else 9, "work"); A(t)
    if q >= 0: house("first", q, .72)
def mixa(p, q, k): return tuple(mix(u, v, k) for u, v in zip(p, q))
def hmm(b, a, tone="sun"): clear(); put(ROOM[tone], I); t = b - a; sit(derek, ht=-.25 + .15 * wave(t * .3), hn=-.12, hr=.18, R=CHIN); E(t)
def wheels(b):
    clear(); put(ROOM["mint"], I); t = b - 18; q = t - .6; d = 1.3 * soft((t - 1.) / .8) - .5 * soft((t - 1.7) / .5) if t > 1 else 0; r = q >= 0; h = .42 * back(q / .4) if r else 0; m = At(HX + d - .4, HY, h) @ Ry(.06 * wave(t * 1.) * (t > 1)) @ Size(.92); put(HOUSE["cosy"], m); puffs(q)
    if r: [put(w, At(HX + d - .4 + x, HY + y, .36) @ Ry(d * 2.7) @ Size(back(q / .4))) for w, (x, y) in zip(WHEEL, ((-.75, -.85), (1.0, -.85), (-.75, .8), (1.0, .8)))]
    sit(derek_o if q < 0 else derek, ht=-.1, R=POINT); crew(b, t); A(t)
def fly(b):                                            # can it fly? It can
    clear(); put(ROOM["mint"], I); t = b - 20; q = t - .8; z = 0 if q < .4 else 2.1 * soft((q - .4) / 2.4) ; m = At(HX + .3, HY, .42 + z) @ Ry(.04 * wave(t * .3)) @ Size(.8); put(HOUSE["cosy"], m); [put(w, m @ At(x, y, -.1) @ Size(1.)) for w, (x, y) in zip(WHEEL, ((-.75, -.85), (1.0, -.85), (-.75, .8), (1.0, .8)))]
    if q >= 0: put(BALLOON, m @ At(.4, 0, 1.75) @ Size(.95 * back(q / .5)))
    sit(derek_o if q < 0 else derek_s, ht=-.1, hn=-.2 - .22 * soft(q / 2), R=mixa(POINT, UPW, soft(q / 1.5))); crew(b, t); z2 = 1.0 * soft((q - .5) / 2.2); look((-.35, -10.4, 2.7 + .4 * z2), (-.1, 0, 1.62 + z2), 42, 16)
def down(b):                                           # and down
    clear(); put(ROOM["coral"], I); t = b - 23.5; f = clamp((t - .75) / .55) ** 2; z = 3.4 * (1 - f); q = t - 1.3; sq = .22 * bump(q / .5); m = At(HX + .3, HY, (.42 + z) if q < 0 else .3) @ Ry(.0 if q < 0 else .07) @ Size(1 + sq, 1 + sq, 1 - sq) @ Size(.8); put(HOUSE["cosy"], m); [put(w, (m @ At(x, y, -.1)) if q < 0 else At(HX + .3 + x * .8 + d * 1.1 * out(q), HY + y - .5 * out(q), .3) @ Rz(d * q) @ Ry(q * 5)) for w, (x, y), d in zip(WHEEL, ((-.75, -.85), (1.0, -.85), (-.75, .8), (1.0, .8)), (-1, 1, -1, 1))]; puffs(q, wide=1.8)
    sit(derek_o if t < .8 else derek, ht=-.1, hn=-.3 * (1 - f), R=REST, up=.1 * bump(q / .4)); crew(b, q if q > 0 else 9); cam_k = .09 * math.exp(-5 * q) * math.sin(q * 30) if q > 0 else 0; A(t); cam.location.z += cam_k
def named(b):                                          # my name on it. Bigger. Bigger
    clear(); put(ROOM["coral"], I); t = b - 26; steps = ((.7, .8), (2.1, 1.55), (3.4, 2.75)); s = 0; q = 9
    for a, k in steps:
        if t >= a: s0 = s; s = k; q = t - a
    house("first", t + .3 if t < .7 else 9, 1.); d = bump(q / .5) * .1 * (s > 1.); put(HOUSE["first"], At(HX, HY) @ Size(1 + d, 1 + d, 1 - d - .1 * (s > 2)))
    if s: z = mix(s0 if s > .8 else 0, s, back(q / .45)); m = At(HX - .1 * z, HY - 1.06, 1.5 + .34 * z - .16 * (z - 1.) * (z > 1.)) @ Rx(-.04) @ Ry(-.05 * z * (1 if q > .4 else q)) @ Size(z); put(SIGN, m); put(NAME_, m @ At(0, -.075, -.165) @ Rx(pi / 2))
    sit(derek_o if (t % 1.35) < .6 else derek, ht=-.1, hr=.05 * wave(t), R=POINT if t < 2 else UPW, up=.12 * bump(((t - .1) % 1.35) / .4)); crew(b, min(q, t)); A(t)
def tired(b):                                          # three of those who build
    clear(); put(ROOM["mint"], I); t = b - 30.5
    for j, i in enumerate((2, 0, 3)): x = (j - 1) * .78; BUILDO[i].pose(At(x, .12 * abs(j - 1), 0), ht=(-.35, .0, .3)[j] * (1 if t < 1 else -1 if j != 1 else 0), hn=-.05, squash=.025 * (1 + wave(b * .75 + j * .2)), L=(.05, .1, .1), R=((.05, .1, .1), (2.3, .1, 1.9), (.05, .1, .1))[j]); [put(drops[j * 2 + n], At(x + (.33 if n else -.3), -.2, 1.42 - .5 * ((t * .8 + .4 * n + .2 * j) % 1) ** 2)) for n in (0, 1)]
    look((0, -3.5 + .05 * t, 1.5), (0, 0, 1.12), 46, 12)
def colours(b):                                        # blue, green, dots
    clear(); put(ROOM["sky" if b < 41 else "sun"], I); a, n = [(a, n) for a, n in ((38.5, "blue"), (39.75, "green"), (41, "dots")) if b >= a][-1]; t = b - a; q = t - .35; prev = dict(blue="serious", green="blue", dots="green")[n]
    if q < 0: put(HOUSE[prev], At(HX, HY) @ Size(1.02))
    else: house(n, q, 1.)
    sit(derek_o if q < 0 else derek, ht=-.1, R=POINT, up=.08 * bump(t / .35)); crew(b, t); (A if n != "green" else B)(t)
def ideally(b): clear(); put(ROOM["plum"], I); t = b - 43; sit(derek_o if t > .9 else derek, ht=-.3 * (1 - soft((t - .6) / .3)), hn=-.2 * (1 - soft((t - .6) / .3)), hr=.12, R=mixa(CHIN, (2.4, .1, .5), soft((t - .8) / .3))); E(t)
def stare(b): clear(); put(ROOM["plum"], I); t = b - 45; house("dots", 9, 1.); sit(derek, ht=-.1, hr=.12, R=(2.4, .1, .5)); crew(b, t, "stare"); look((-3.6 - .02 * t, -3.5, 2.6), (1.45, .4, .62), 33, 16)
def thefirst(b):
    clear(); put(ROOM["cream"], I); t = b - 47; q = t - 1.4; sit(derek_o if t < 1.3 else derek_s, ht=-.1, R=POINT); crew(b, t if q > 0 else 9, "stare" if q < .2 else "work"); A(t)
    house("dots", 9) if q < 0 else house("first", q, .72)
def fall(b): clear(); put(ROOM["cream"], I); t = b - 50.5; house("first", 9, .72); sit(derek_s, ht=-.1, R=REST); crew(b, t - .2, "flat"); look((.2, -9.0, 3.1), (.45, 0, .95), 44, 16)
def perfect(b): clear(); put(ROOM["cream"], I); t = b - 52.5; sit(derek_s, ht=-.05, hr=.12 * wave(t * .4), hn=-.1, L=(.75, -.1, 1.75, .7), R=(.75, -.1, 1.75, .7)); E(t)
ROW = ("first", "big", "pink", "pale", "one", "two", "round", "modern", "cosy", "cat", "serious", "blue", "green", "dots")
def title(b):                                          # everything he ever said, kept in a row
    clear(2.2); put(ROOM["cream"], I); t = b - 54.5
    for i, n in enumerate(ROW):
        q = t - .1 * i; j = .3 * hop(t * .5) * (t < 6)
        if i: a = (i - 7) / 6; put(HOUSE[n], At(a * 5.6, 3.0 - 1.6 * a * a, 0) @ Rz(a * .5) @ Size(.4 * back(q / .5)) if q > 0 else AWAY)
        else: put(HOUSE[n], At(0, -2.9, j) @ Size(.62 * back((t + .15) / .5)))
    look((0, -13.2 + .05 * t, 6.4), (0, 0, 1.5), 40, 22)
def inpink(b):                                         # and then he says it again
    clear(); put(ROOM["cream"], I); t = b - 62.; house("first", 9, .72); sit(derek_o if .3 < t < 2.2 else derek_s, ht=-.1, R=mixa(REST, POINT, soft((t - .2) / .3)), hr=.1); crew(b, 9, "flat"); i = 1; x, y, w = RING[i]; u = soft((t - 1.4) / .35) - clamp((t - 2.7) / .3) ** 2; BUILD[i].pose(At(x, y, .15 * (1 - u)) @ Rz(w) @ Size(.62) @ Rx(-pi / 2 * (1 - u)), L=(0, .2 + 1.2 * (1 - u), .1), R=(0, .2 + 1.2 * (1 - u), .1), ht=-.6 * u); look((-.1, -9.2, 2.7), (.05, 0, 1.4), 44, 16)
SHOTS = [(0, please), (4, shot("big", 4, A, "sun", 1.0, before="first", bs=.72)), (5.5, shot("pink", 5.5, B, "sun", before="big", pop=.5)), (7, shot("pale", 7, A, "sun", before="pink", pop=.5)), (8.5, shot("one", 8.5, C, "sky", before="pale", pop=.5)), (10, shot("two", 10, A, "sky", before="one", pop=.5)), (11.5, lambda b: hmm(b, 11.5, "sky")), (12.5, shot("round", 12.5, A, "sky", before="two", pop=.5)), (14, shot("modern", 14, B, "mint", before="round", pop=.6)), (16, shot("cosy", 16, A, "mint", .92, before="modern", pop=.6)), (18, wheels), (20, fly), (23.5, down), (26, named), (30.5, tired), (32.5, shot("cat", 32.5, A, "sky", before="first", pop=1.3)), (35.5, shot("serious", 35.5, B, "sky", before="cat", pop=.9)), (38.5, colours), (43, ideally), (45, stare), (47, thefirst), (50.5, fall), (52.5, perfect), (54.5, title), (62, inpink)]
CUTS_AT = sorted({round(a * PER) for a, _ in SHOTS} | {math.ceil(x * PER - 1e-6) for x in (4.7, 6, 7.5, 9, 10.5, 13, 14.6, 16.6, 18.6, 33.8, 36.4, 38.85, 39.75, 40.1, 41, 41.35, 48.4)}); AROUND, FAR = 6, 140
def scene(k): b = k / PER; a, f = [q for q in SHOTS if b >= q[0] - 1e-6][-1]; f(b); bpy.context.view_layer.update()
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:04d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
