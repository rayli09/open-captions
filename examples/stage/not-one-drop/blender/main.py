# Obviously: how to carry a coffee without spilling it. Every answer needs a bigger machine.   python main.py [picture or beat ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER, END = 9, 126; LAST = END * PER                   # a beat is 9 pictures, at 30 a second; three beats are a bar of the waltz. People look to -y, z is up, the floor is 0
S = fresh(); S.render.use_motion_blur = False; S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = .1; world("#8fa8dc", .55); BG = S.world.node_tree.nodes["Background"]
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
def orb(n=20): n = max(n, 18); return spin([(max(1e-3, math.sin(pi * i / (n // 2))), -math.cos(pi * i / (n // 2))) for i in range(n // 2 + 1)], n)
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
    if mouth in ("smile", "sad"): [h.add(orb(10), M("#7a2b2b", .7, 0.), c @ At(x, -.291 + .9 * x * x, (-.13 + 5.2 * x * x) if mouth == "smile" else (-.1 - 5.2 * x * x)) @ Size(.0125)) for x in (-.085 + .0034 * i for i in range(51))]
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


# ------------------------------------------------------------------------------------------------ what lights up: blue is the answer, red is what is wrong with it, green is when it works
BLUE, RED, GREEN = "#1f7bff", "#ff2d22", "#19d27c"
def lit(name, color, by, rough=.4, metal=0.): m = mat(name, color, rough, metal, .2); b = m.node_tree.nodes["Principled BSDF"].inputs; b["Emission Color"].default_value = srgb(by); b["Emission Strength"].default_value = 0; return m
def shine(m, k): m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = max(0, k)
BLUEB = "#2a7dff"; WALLC, FLOORC = "#f3cba0", "#dba576"; GL = {n: lit("g_" + n, c, by, r, me) for n, c, by, r, me in (("spring", BLUEB, BLUE, .3, .0), ("ring", BLUEB, BLUE, .3, .0), ("wheel", BLUEB, BLUE, .3, .0), ("rail", BLUEB, BLUE, .3, .0), ("crane", BLUEB, BLUE, .3, .0), ("jack", BLUEB, BLUE, .3, .0), ("brake", BLUEB, BLUE, .3, .0), ("crumb", "#e09a4a", RED, .8, 0.), ("nose", "#ffb08a", RED, .5, 0.), ("cup", "#ffffff", GREEN, .25, 0.), ("lid", "#2a2f3d", BLUE, .35, 0.), ("arrow", RED, RED, .5, 0.), ("floor", FLOORC, RED, .8, 0.), ("spill", "#8a4a22", RED, .15, 0.))}
def coil(R, r, h, turns, n=12, m=6):
    v, f = [], []; N = int(turns * n)
    for i in range(N + 1):
        a = TAU * i / n; c = V((R * math.cos(a), R * math.sin(a), h * i / N)); o = V((math.cos(a), math.sin(a), 0)); v += [tuple(c + o * r * math.cos(TAU * j / m) + V((0, 0, r * math.sin(TAU * j / m)))) for j in range(m)]
    return v, [(i * m + j, (i + 1) * m + j, (i + 1) * m + (j + 1) % m, i * m + (j + 1) % m) for i in range(N) for j in range(m)]
def disc(r, h, n=28, b=.008): return spin([(.001, 0), (r - b, 0), (r, b), (r, h - b), (r - b, h), (.001, h)], n)

# ------------------------------------------------------------------------------------------------ the coffee and what it stands in
CUP = Kit().add(spin([(.001, .0), (.088, .0), (.1, .012), (.128, .12), (.15, .25), (.156, .262), (.148, .264), (.138, .25), (.12, .13), (.09, .03), (.001, .025)], 36), GL["cup"]).add(spin([(.1135, .07), (.1325, .13), (.1345, .13), (.116, .07)], 36), M("#ff6a3d", .4, .4)).add(hoop(.062, .016, 22, 8), GL["cup"], At(-.178, 0, .15) @ Rx(pi / 2) @ Size(1, 1.15, 1)).make("cup")
COFFEE = Kit().add(spin([(.001, -.004), (.139, -.004), (.139, .003), (.001, .003)], 36), M("#4a2413", .3, .15)).make("coffee"); STEAM = [Kit().add(orb(10), M("#cfd9ee", .9, 0.)).make(f"steam{i}") for i in range(3)]
SPILL = [Kit().add(spin([(.001, -.034), (.026, -.022), (.034, 0), (.026, .024), (.01, .05), (.001, .07)], 14), GL["spill"]).make(f"spill{i}") for i in range(10)]
LID = Kit().add(spin([(.001, .03), (.12, .03), (.13, .044), (.142, .042), (.15, .02), (.166, .016), (.168, -.014), (.158, -.018), (.001, -.01)], 36), GL["lid"]).add(brick(.05, .018, .008, .003), M("#0f1219"), At(.1, 0, .046) @ Rz(pi / 2)).make("lid")
def cup(m, slosh=0., side=0., lid=False):
    put(CUP, m); put(COFFEE, m @ At(0, 0, .232) @ Ry(slosh) @ Rx(side))
    if lid: put(LID, m @ At(0, 0, .262))
def spills(t, m, n=6, wide=.25, up=1.5, seed=0):       # drops that jump out of the cup and fall
    for i in range(n):
        q = t - .05 * rnd(i + seed); a = TAU * rnd(i * 3 + seed + 1); s = wide * (.6 + rnd(i + seed + 7))
        if q > 0: p = m @ V((.11 * math.cos(a), .11 * math.sin(a), .27)); vz = up * (.7 + .5 * rnd(i + 2 + seed)); z = p.z + vz * q - 3.2 * q * q; o = V((s * math.cos(a), s * math.sin(a), vz - 6.4 * q)); put(SPILL[i % 10], Matrix.Translation((p.x + s * q * math.cos(a), p.y + s * q * math.sin(a), z)) @ V((0, 0, 1)).rotation_difference(o).to_matrix().to_4x4() @ Size(.6 + .7 * rnd(i + seed + 4))) if z > .02 else None
G = GL["spring"]; PLATE = [Kit().add(disc(.2, .024), M("#f2f5fa", .3, .4)).make(f"plate{i}") for i in range(2)]; COILS = [Kit().add(coil(.036, .009, .16, 4.5), G).make(f"coil{i}") for i in range(4)]
def sprung(m, h=.16, tilt=0., slosh=0., side=0., pop=1.):         # four springs between two plates, the cup on top. h: how long they are now
    put(PLATE[0], m); [put(o, m @ At(.13 * math.cos(a), .13 * math.sin(a), .022) @ Size(1, 1, max(.05, h / .16 * pop))) for o, a in zip(COILS, (.785, 2.356, 3.927, 5.498))]; u = m @ At(0, 0, .02 + h * pop) @ Ry(tilt); put(PLATE[1], u); cup(u @ At(0, 0, .024), slosh, side); return u @ At(0, 0, .024)
RINGS = [Kit().add(hoop(R, .022, 56, 10), GL["ring"]).add(orb(12), M("#1f2a44", .4), At(R, 0, 0) @ Size(.036)).add(orb(12), M("#1f2a44", .4), At(-R, 0, 0) @ Size(.036)).make(f"ring{i}") for i, R in enumerate((.6, .53, .46))]
def gyro(m, a, k=1., wob=1., **kw):                    # three rings, each turning in the one around it; what is inside stays upright
    for i, o in enumerate(RINGS): put(o, m @ (Rx(pi / 2) if i == 0 else Rx(pi / 2) @ Rz(a * (.8 if i == 1 else -1.1)) @ Rx(.9 * math.sin(a * (1 + i * .3)) + a * .6)) @ Size(k))
    return sprung(m @ At(0, 0, -.25), **kw)
WHEELS = [Kit().add(spin([(.001, -.05), (.15, -.05), (.19, -.03), (.19, .03), (.15, .05), (.001, .05)], 28), M("#20242f", .7, 0.), Rx(pi / 2)).add(spin([(.001, -.056), (.12, -.056), (.12, .056), (.001, .056)], 24), GL["wheel"], Rx(pi / 2)).add(spin([(.001, -.06), (.035, -.06), (.035, .06), (.001, .06)], 16), M("#fff3e6"), Rx(pi / 2)).add(brick(.05, .1176, .05, .006), M("#7db0ff"), At(.078, 0, 0)).make(f"wheel{i}") for i in range(4)]
k = Kit(); [k.add(brick(1.24, .07, .07, .02), M("#eef2f8", .35, .4), At(0, y, 0)) for y in (-.36, .36)]; [k.add(brick(.07, .8, .07, .02), M("#eef2f8", .35, .4), At(x, 0, 0)) for x in (-.56, 0, .56)]
for x in (-.64, .64): k.add(brick(.06, .1, .74, .02), M("#eef2f8", .35, .4), At(x, 0, .36)); k.add(orb(14), M("#1f2a44", .4), At(x * .985, 0, .74) @ Size(.055))
FRAME = k.make("frame")
def cart(m, turn=0., pop=1., a=0., **kw):              # wheels, a frame, and all of the above
    [put(w, m @ At(x, y, .19) @ Ry(turn) @ Size(pop)) for w, (x, y) in zip(WHEELS, ((-.46, -.44), (.46, -.44), (-.46, .44), (.46, .44)))]; put(FRAME, m @ At(0, 0, .3)); return gyro(m @ At(0, 0, 1.04), a, **kw)
RAILS = [Kit().add(brick(1.0, .05, .07, .012), GL["rail"], At(0, -.44, .06)).add(brick(1.0, .05, .07, .012), GL["rail"], At(0, .44, .06)).add(brick(.16, 1.2, .05, .015), M("#a8764a", .8, 0.), At(-.25, 0, .02)).add(brick(.16, 1.2, .05, .015), M("#a8764a", .8, 0.), At(.25, 0, .02)).make(f"rail{i}") for i in range(16)]
def rails(x0, n, t=9., step=.12): [put(o, At(x0 + i + .5, 0, .5 * (1 - back((t - i * step) / .8))) @ Size(1, 1, 1) if t - i * step > 0 else AWAY) for i, o in enumerate(RAILS[:n])]
UP = .075                                              # how much the rails lift the cart

# ------------------------------------------------------------------------------------------------ people
YOU = dict(skin="#c98258", hair="#241816", top="#ffc531", pants="#26355c", style=1); you, you_o, you_s = (Person("you" + m, n=38, mouth=m, **YOU) for m in ("flat", "o", "smile"))
DAVE = dict(skin="#ffd2ae", hair="#a5552c", top="#f4efe6", pants="#4a5568", style=0, tie="#e5484d", specs=True); dave, dave_o, dave_s = (Person("dave" + m, n=34, mouth=m, **DAVE) for m in ("flat", "o", "sad"))
_red = lit("dave_red", "#ff5a4d", RED, .5)
class Red(Person):
    def __init__(s): s.o = {}; [s.o.__setitem__(p, s.dye(kit, p)) for p, kit in make_parts(n=34, **DAVE).items()]
    def dye(s, kit, p):                                # everything red but the eyes and the glasses
        old = kit.mats; kit.mats = [x for x in old if x.name in ("c17141f", "cffffff")] + [_red]; kit.m = [kit.mats.index(old[i]) if old[i] in kit.mats else len(kit.mats) - 1 for i in kit.m]; return kit.make("daver_" + p)
dave_r = Red(); STAFF = [Person(f"s{i}", n=24, skin=SKIN[(i * 2 + 1) % 6], hair=HAIR[(i * 3 + 1) % 7], top=("#ff6a3d", "#33c3d6", "#ff8fc0", "#7a53e0")[i], pants=PANTS[i], style=(2, 5, 4, 3)[i], mouth="o" if i % 2 else "flat") for i in range(4)]; NOSE = Kit().add(orb(12), GL["nose"], Size(.06, .066, .055)).make("nose")
def hand(at, who, side, **k): return at @ joints(**k)["fa" + side] @ V((0, 0, -.27))
def between(at, **k): return (hand(at, 0, "L", **k) + hand(at, 0, "R", **k)) / 2

# ------------------------------------------------------------------------------------------------ the office
WOODC = "#c98d57"
def desk_kit(c): k = Kit(); k.add(brick(1.3, .66, .06, .02), M(c, .5, .1), At(0, 0, .62)); [k.add(brick(.06, .06, .6, .01), M("#e8edf5", .4), At(x, y, .3)) for x in (-.58, .58) for y in (-.26, .26)]; return k
def screen_kit(c): return Kit().add(brick(.62, .05, .42, .02), M("#1c2233", .3, .5), At(0, 0, .36)).add(brick(.56, .054, .36, .01), M(c, .4, .3), At(0, 0, .36)).add(brick(.06, .05, .2, .01), M("#1c2233"), At(0, .02, .1)).add(disc(.13, .02), M("#1c2233"), At(0, .02, 0))
def chair_kit(c): k = Kit(); k.add(brick(.5, .48, .09, .04), M(c, .8, 0.), At(0, 0, .3)); k.add(brick(.48, .08, .56, .04), M(c, .8, 0.), At(0, .24, .66)); k.add(pill(.03, .1, 10), M("#1c2233"), At(0, 0, .27)); [k.add(brick(.24, .05, .035, .01), M("#1c2233"), Rz(a) @ At(.12, 0, .06)) for a in (0, 1.257, 2.513, 3.77, 5.027)]; return k
def plant_kit(): k = Kit().add(spin([(.001, 0), (.13, 0), (.17, .3), (.15, .3), (.001, .27)], 20), M("#ff6a3d", .6)); [k.add(orb(10), M(("#23a566", "#1b8a55", "#38c07a")[i % 3], .7, 0.), At(0, 0, .3) @ Rz(i * 2.4) @ Rx(.35 + .5 * rnd(i)) @ At(0, 0, .3) @ Size(.075, .03, .32)) for i in range(11)]; return k
DESKS = [desk_kit(c).make(f"desk{i}") for i, c in enumerate((WOODC, "#e3b27d", WOODC, "#e3b27d", WOODC))]; SCREENS = [screen_kit(c).make(f"screen{i}") for i, c in enumerate(("#5aa9ff", "#7fe0b8", "#ffd36b", "#ff9db3", "#b9a4ff"))]; CHAIRS = [chair_kit(c).make(f"chair{i}") for i, c in enumerate(("#ff6a3d", "#33c3d6", "#ff6a3d", "#33c3d6", "#7a53e0"))]; PLANTS = [plant_kit().make(f"plant{i}") for i in range(3)]
PAPERS = [Kit().add(brick(.21, .29, .006, .002), M("#ffffff", .8, 0.)).make(f"paper{i}") for i in range(10)]; PENS = [Kit().add(pill(.014, .16, 8), M(c, .4)).make(f"pen{i}") for i, c in enumerate(("#ff2d22", "#1f7bff", "#19d27c", "#ffc531"))]; PHONE = Kit().add(brick(.2, .16, .07, .02), M("#1c2233"), At(0, 0, .035)).add(brick(.26, .06, .05, .02), M("#1c2233"), At(0, 0, .1)).make("phone")
FLOOR = Kit().add(brick(70, 24, .1, .02), GL["floor"], At(0, 0, -.05)).make("floor"); GL["floor"].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0; WALL = Kit().add(brick(70, .1, 7, .01), M(WALLC, .9, 0.), At(0, 0, 3.5)); [WALL.add(brick(1.9, .06, 1.8, .02), M("#f1f5fc", .5), At(x, -.05, 2.2)).add(brick(1.74, .08, 1.64, .01), M("#d9ecfb", .4, .3), At(x, -.055, 2.2)).add(brick(.05, .1, 1.64, .004), M("#f1f5fc"), At(x, -.06, 2.2)) for x in [3 * i - 13.5 for i in range(10)]]; WALL = WALL.make("wall")
def work(i, x, y, w=0., extra=I): m = extra @ At(x, y) @ Rz(w); put(DESKS[i], m); put(SCREENS[i], m @ At(.1, .02, .65) @ Rz(pi)); put(CHAIRS[i], m @ At(0, .68)); return m
SIT = dict(ll=1.4, lr=1.4, L=(1.05, .05, .55), R=(1.05, .05, .55))
def office(b, x0=0., staff=True):                      # four desks at the back and front, and those who look on
    put(FLOOR, I); put(WALL, At(0, 4.2, 0))
    for i, x in enumerate((-4.6, -1.6, 1.5, 4.5)):
        m = work(i, x + x0, 2.35, 0)
        if staff: STAFF[i].pose(m @ At(0, .62, .1), hn=-.02, ht=.2 * wave(b * .08 + i * .3), **SIT)
    put(PLANTS[0], At(-3.1 + x0, 2.9)); put(PLANTS[1], At(3.1 + x0, 3.1) @ Size(1.2))

# ------------------------------------------------------------------------------------------------ the building and the Earth
def block(k, lights=True):
    k.add(brick(3, 2, 3.7, .05), M("#e9ded0", .8, 0.), At(0, 0, 1.95)); k.add(brick(3.2, 2.2, .14, .03), M("#ff6a3d", .6), At(0, 0, 3.85)); k.add(brick(3.1, 2.1, .16, .02), M("#5b6b8f", .8, 0.), At(0, 0, .09)); k.add(brick(.6, .5, .4, .03), M("#aab6cf"), At(-.7, .2, 4.1)); k.add(brick(.5, .06, .62, .02), M("#1c2a4a", .2, .8), At(0, -1.01, .46))
    for f in range(5):
        for i in range(5): k.add(brick(.4, .05, .44, .02), M(("#ffd98f", "#ffd98f", "#9a8f86", "#ffe9bd")[int(4 * rnd(f * 7 + i * 3))], .3, .5), At(-1.12 + .56 * i, -1.005, .58 + .7 * f)) if f or i not in (2,) else None
        for y in (-.55, 0, .55): [k.add(brick(.05, .36, .44, .02), M("#ffd98f" if (f + int(y * 2)) % 2 else "#9a8f86", .3, .5), At(s * 1.505, y, .58 + .7 * f)) for s in (-1, 1)]
    return k
BLOCK = block(Kit()).make("block"); JACKS = [Kit().add(disc(.3, .1), M("#1f2a44"), I).add(spin([(.001, .1), (.2, .1), (.13, .42), (.001, .42)], 20), GL["jack"]).make(f"jack{i}") for i in range(2)]; SCREWS = [Kit().add(disc(.07, .8, 14), GL["jack"]).add(disc(.17, .06), GL["jack"], At(0, 0, .8)).make(f"screw{i}") for i in range(2)]
TREES = [Kit().add(pill(.05, .3, 8), M("#7a4a2c"), At(0, 0, .4)).add(orb(32), M("#23a566", .8, 0.), At(0, 0, .8) @ Size(.38, .38, .46)).make(f"tree{i}") for i in range(5)]; CAR = Kit().add(brick(1., .46, .24, .08), M("#e5484d", .3, .6), At(0, 0, .22)).add(brick(.52, .4, .22, .08), M("#bfe0ff", .1, .8), At(-.04, 0, .42)); [CAR.add(spin([(.001, -.05), (.11, -.05), (.11, .05), (.001, .05)], 14), M("#1c2233"), At(x, y, .11) @ Rx(pi / 2)) for x in (-.3, .3) for y in (-.22, .22)]; CAR = CAR.make("car")
from mathutils import noise as _n
def globe(n=150):                                      # two balls, the sea and the land. Where the land's ball is the larger one, there is land, so that coasts are smooth
    k = Kit(); N = n // 2
    def high(p): return _n.noise(p * 1.35 + V((3.1, .4, 7.7))) + .45 * _n.noise(p * 3.1 + V((1., 5., 2.)))
    for sea in (True, False):
        v = []
        for i in range(N + 1):
            for j in range(n): t = pi * i / N; a = TAU * j / n; p = V((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t))); v.append(tuple(p * (2. if sea else 2. + clamp((high(p) - .06) * .5, -.06, .045))))
        f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(N) for j in range(n)]; cold = lambda i: not 7 <= i // n < N - 7
        k.add((v, [q for q in f if not cold(q[0])]), M("#2f86e8", .3, .4) if sea else M("#3fbf73", .8, 0.)); k.add((v, [q for q in f if cold(q[0])]), M("#ffffff", .7, 0.))
    for i in range(16): a = rnd(i) * TAU; z = (rnd(i + 40) - .5) * 2.4; r = math.sqrt(2.2 ** 2 - z * z); m = At(r * math.cos(a), r * math.sin(a), z) @ Rz(a); [k.add(orb(12), M("#ffffff", .9, 0.), m @ At(0, (j - 1) * .17, .03 * (j % 2)) @ Size(.07, .17, .1 + .04 * (j % 2))) for j in range(3)]
    return k
EARTH = globe(); BLOCK_AT = Rz(-.25) @ Ry(.86) @ At(0, 0, 2.02) @ Rz(1.3) @ Size(.16); EARTH.join(block(Kit()), BLOCK_AT); EARTH = EARTH.make("earth")
def band(R, w, a0, a1, m, n=60):                       # an arrow that lies around it
    k = Kit(); v = []; f = []
    for i in range(n + 1): a = mix(a0, a1, i / n); v += [(r * math.cos(a), r * math.sin(a), z) for r, z in ((R, -w), (R, w), (R + .05, w), (R + .05, -w))]
    for i in range(n): f += [(i * 4 + j, i * 4 + 4 + j, i * 4 + 4 + (j + 1) % 4, i * 4 + (j + 1) % 4) for j in range(4)]
    k.add((v, f), m); p = lambda a, r, z: (r * math.cos(a), r * math.sin(a), z); t = a1 + .32; k.add(([p(a1, R - .01, -w * 2.6), p(a1, R - .01, w * 2.6), p(t, R - .01, 0), p(a1, R + .06, -w * 2.6), p(a1, R + .06, w * 2.6), p(t, R + .06, 0)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]), m); return k
ARROW = band(2.42, .07, -2.5, -.75, GL["arrow"]).make("arrow")
PADS = [Kit().add(brick(.62, .9, .5, .1), GL["brake"]).add(brick(.12, .8, .42, .04), M("#20242f", .9, 0.), At(-.34, 0, 0)).make(f"pad{i}") for i in range(2)]; YOKE = Kit().add(brick(.3, .5, 1.0, .08), M("#eef2f8", .35, .4), At(.45, 0, 0)).add(brick(2.6, .34, .34, .08), M("#eef2f8", .35, .4), At(1.8, 0, 0)).make("yoke"); SPARKS = [Kit().add(brick(.12, .025, .025, .006), lit(f"spark{i}", "#ffd23a", "#ffb020")).make(f"spark{i}") for i in range(14)]
STARS = Kit(); [STARS.add(orb(6), M("#ffffff", .9, 0.), At(*(V((rnd(i) - .5, 0, rnd(i + 200) - .5)) * 34 + V((0, 13, 0)))) @ Size(.02 + .04 * rnd(i + 99))) for i in range(150)]; STARS = STARS.make("stars"); SPACE = Kit().add(brick(80, .1, 50, .01), M("#22315c", .95, 0.), At(0, 15, 0)).make("space")
LEVER = Kit().add(pill(.05, 1.1, 14), M("#eef2f8", .3, .5), Rx(pi) @ At(0, 0, 0)).add(orb(20), GL["brake"], At(0, 0, 1.18) @ Size(.14)).make("lever"); BOXL = Kit().add(brick(.8, .7, .5, .06), M("#1f2a44", .4, .3), At(0, 0, .25)).add(brick(.12, .5, .04, .01), M("#0d1220"), At(0, 0, .51)).make("leverbox")
SNAIL = Kit().add(orb(16), M("#e8b877", .5, .3), At(-.02, 0, .035) @ Size(.24, .07, .045)).add(orb(14), M("#e8b877", .5, .3), At(.2, 0, .1) @ Size(.055, .05, .085)).add(orb(20), M("#b0563a", .4, .5), At(-.05, 0, .17) @ Size(.155, .1, .15)); [SNAIL.add(hoop(r, .012, 24), M("#ffd9a0"), At(-.05, s * (.105 - r * .2), .17) @ Rx(pi / 2)) for r in (.1, .06, .025) for s in (-1, 1)]; [SNAIL.add(pill(.008, .09, 6), M("#e8b877"), At(.22, s * .025, .26) @ Rx(s * .2)).add(orb(8), M(INK), At(.22, s * .04, .27) @ Size(.017)) for s in (-1, 1)]; SNAIL = SNAIL.make("snail")
CRUMB = Kit(); [CRUMB.add(orb(24), GL["crumb"], At(.035 * math.cos(i * 2.1), .035 * math.sin(i * 2.1), .035 + .02 * (i % 3)) @ Size(.04 + .012 * (i % 2), .035, .032)) for i in range(7)]; CRUMB = CRUMB.make("crumb"); HOOK = Kit().add(brick(.7, .16, .2, .04), GL["crane"], At(0, 0, .1)).add(pill(.022, 5, 8), M("#1f2a44"), At(0, 0, 5.2)); [HOOK.add(pill(.014, .74, 6), M("#1f2a44"), At(s * .28, 0, .04) @ Ry(-s * .02)) for s in (-1, 1)]; HOOK = HOOK.make("hook")

# ------------------------------------------------------------------------------------------------ light and camera
keyl = area((-6, -8, 9), (0, 0, .6), 3, 1500, "#fff0d8"); fill = area((8, -7, 4), (0, 0, 1), 4, 320, "#c9d8ff"); rim = area((4, 5, 7), (0, 0, 1), 2, 420, "#ffffff"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=14., focus=None): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus or to) - at).length
ALL_P = [you, you_o, you_s, dave, dave_o, dave_s, dave_r] + STAFF; ALL_T = [o for o in D.objects if o.type == "MESH" and not any(o in p.o.values() for p in ALL_P)]; LABELS = {}
def clear(big=1., at=(0, 0, 0)):
    [p.away() for p in ALL_P]; [put(o, AWAY) for o in ALL_T]; [shine(m, 0) for m in GL.values()]; shine(_red, .55); LABELS.clear(); a = V(at)
    for l, p, e, s in ((keyl, (-4, -7, 8), 1150, 2.4), (fill, (7, -6, 4), 260, 4), (rim, (4, 5, 7), 420, 2)): l.location = V(p) * big + a; l.rotation_euler = (a + V((0, 0, .8 * big)) - l.location).to_track_quat("-Z", "Y").to_euler(); l.data.energy = e * big * big; l.data.size = s * big
def label(text, at, side=(0, 1), color="blue"): LABELS[text] = (V(at), side, color)       # a word that hangs on a point; js/labels.js gets it from here
def glow(t, k=1.1, on=.25, till=99.): return k * clamp(t / on) * (.75 + .25 * math.cos(t * TAU / 3)) * (1 - .8 * soft((t - till) / 1.))

# ------------------------------------------------------------------------------------------------ the shots, by the beat
CARRY = dict(L=(.75, -.12, .95), R=(.75, -.12, .95))
def step(b, k=.5, rate=1.): s = math.sin(pi * b * rate); return dict(ll=k * s, lr=-k * s, low=-.03 * abs(math.cos(pi * b * rate)))
def carrying(at, who=None, up=0., **k): j = {**CARRY, **k}; (who or you).pose(at, **j); return Matrix.Translation(between(at, **j) + V((0, 0, up)))
def ask(b):                                            # the coffee, very full
    clear(1.); office(b); t = b; p = carrying(At(0, 0) @ Rz(.25), ht=.0, hn=.2 + .03 * wave(t * .3), hr=.05 * wave(t * .2)); s = .1 * wave(t * .5); c = p @ At(0, 0, -.02); cup(c, s, .06 * wave(t * .37)); q = t - 3.6; spills(q, c, 3, .12, .7); look((.55 - .05 * t, -2.05 - .02 * t, 1.42), (.02, -.35, .93), 44, 5.6, (.05, -.5, .9)); label("FULL", c @ V((.03, -.03, .24)), (1.25, .55), "red")
def ask2(b): clear(); office(b); t = b - 4.5; m = At(-1.1 + .1 * t, 0) @ Rz(pi / 2); p = carrying(m, you_o if t > 2.2 else you, hn=.25, **step(b, .12, .25)); cup(p, .1 * wave(t * .5)); spills(t - 1.6, p, 4, .2, .9); look((.0, -5.4, 1.5), (-.2, 0, .92), 40, 9)
def slow(b):
    clear(); office(b); t = b - 8.5; x = -.9 + .11 * t; s = .35 * wave(t * .16); p = carrying(At(x, 0) @ Rz(pi / 2), you, hn=.3, hr=.04 * wave(t * .3), lean=.1, ll=s, lr=-s, low=.03); cup(p, .03 * wave(t * .4)); look((-.1, -4.2, .8), (.0, 0, .85), 42, 9); label("YOU 0.04 KM/H", (x + .29, -.1, 1.3), (.8, .3), "red")
def snail(b):
    clear(); office(b); t = b - 12.5; x = -.6 + .1 * t; s = .35 * wave(t * .16 + .3); p = carrying(At(x, .1) @ Rz(pi / 2), you_o, ht=-.5, hn=.35, lean=.1, ll=s, lr=-s, low=.03); cup(p); sx = -1.05 + .42 * t; put(SNAIL, At(sx, -1.1) @ Size(1.35 * (1 + .1 * wave(t * .5)), 1.35, 1.35)); look((.1, -3.6, .42), (0, 0, .5), 33, 7, (sx, -1.1, .2)); label("SNAIL 0.05 KM/H", (sx + .05, -1.1, .42), (.25, .3), "red")
def springs(b):
    clear(); office(b); t = b - 17.5; shine(G, glow(t, 1.2)); pop = back((t - .1) / 1.2, 2.4); a = At(0, 0) @ Rz(.35); p = carrying(a, you_s if t > 1.5 else you, up=-.02, hn=.12, L=(.98, -.12, .3), R=(.98, -.12, .3)); sprung(p, .16, pop=max(.08, pop)); look((1.15 - .1 * t, -1.95, 1.62), (.1, -.32, .94), 33, 6.3, (.05, -.5, 1.)); label("4 SPRINGS", p @ V((.13, -.16, .1)), (.95, -.02))
def bounce(b):
    clear(); office(b); t = b - 23.; m = At(-1.7 + .5 * t, 0) @ Rz(pi / 2); w = abs(wave(b * .5)); h = .1 + .3 * w; p = carrying(m, you_o, up=-.02, hn=.1 - .3 * w, L=(.95, -.12, .75), R=(.95, -.12, .75), **{k: v for k, v in step(b, .5, 1).items()}); c = sprung(p, h, .25 * wave(b * .5 + .1), .3 * wave(b * .5)); shine(GL["spill"], .5); spills((b % 2.) - .05, c, 5, .5, 1.6); look((.0, -4.6, 1.35), (-.1, 0, .9), 39, 9)
def gyr(b):
    clear(); office(b); t = b - 29.; shine(GL["ring"], glow(t, .9)); a = At(-.0, .0) @ Rz(.0); k = back((t - .1) / 1.2); c = V((0, -.72, 1.05)); you_s.pose(a, L=(1.2, .75, .35), R=(1.2, .75, .35), hn=-.02, hr=.08 * wave(t * .16)); gyro(Matrix.Translation(c), .5 + b * .42, max(.05, k)); look((2.5 - .2 * t, -3.7, 1.75), (.05, -.4, .95), 42, 8); label("3 RINGS", c + V((.45, 0, .42)), (.5, .4))
def itch(b):
    clear(); office(b); t = b - 35.; a = At(-.0, .0); c = V((0, -.72, 1.05)); w = wave(b * .5); you.pose(a, L=(1.2, .75, .35), R=(1.2, .75, .35), hn=-.12, hr=.22 * w, ht=.14 * wave(b * .5 + .2)); gyro(Matrix.Translation(c), 15.6 + .12 * wave(b * .12)); n = a @ joints(hn=-.12, hr=.22 * w, ht=.14 * wave(b * .5 + .2))["head"] @ V((0, -.31, .26)); put(NOSE, Matrix.Translation(n)); shine(GL["nose"], .9 + .5 * wave(b * .5)); look((.95, -2.2, 2.3), (.03, -.25, 1.2), 42, 8, (0, -.3, 1.25)); label("ITCHY NOSE", n + V((.05, 0, .02)), (1.25, .35), "red")
def wheel(b):
    clear(); office(b); t = b - 41.; shine(GL["wheel"], glow(t, 1.1)); x = -.45 + .36 * soft((t - 1.6) / 3.8); cart(At(x, 0), x / .19, back((t - .1) / 1.1, 2.4), .5 + b * .06); you_s.pose(At(x - 1.12, 0) @ Rz(pi / 2), L=(1.25, .15, .2), R=(1.25, .15, .2), **step(b, .25 if t > 2 else 0, .6)); look((.35, -4.7, 1.05), (-.25, 0, .82), 42, 9); label("4 WHEELS", (x + .46, -.5, .19), (.55, .2))
def crumb(b):
    clear(); office(b, 0); t = b - 46.; x = -1.02 + .2 * t; z = .07 * bump((t - 2.1) / .9); cart(At(x, 0, z) @ Ry(-.06 * bump((t - 2.1) / 1.)), x / .19, a=.5 + b * .06, slosh=.3 * bump((t - 2.2) / 1.5)); put(CRUMB, At(0, -.44) @ Size(1.25)); shine(GL["crumb"], glow(t, .8)); look((.62, -2.05, .3), (-.12, -.3, .33), 34, 5.6, (0, -.44, .1)); label("1 CRUMB", (.0, -.5, .1), (.4, .28), "red")
def spill2(b): clear(); office(b); t = b - 49.; x = -.2 + .12 * t; m = At(x, 0, .05 * bump(t / .8)) @ Ry(-.16 * bump(t / 1.2)); c = cart(m, x / .19, a=.5 + b * .06, slosh=.4 * bump(t / 1.6), h=.16 + .1 * bump(t / .8)); spills(t, c, 10, .6, 1.9); shine(GL["spill"], .5); you_o.pose(At(x - 1.12, 0) @ Rz(pi / 2), L=(1.25, .15, .2), R=(1.25, .15, .2), lean=.2 * bump(t / 1.)); look((.9, -2.7, 1.75), (-.1, 0, 1.15), 40, 8)
def dave_at(m, who=None, t=0., **k): put(DESKS[4], m); put(SCREENS[4], m @ At(-.05, -.12, .65) @ Rz(pi)); put(CHAIRS[4], m @ At(0, .68)); (who or dave).pose(m @ At(0, .62, .1), **{**SIT, **dict(L=(1.05, .05, .55 + .12 * wave(t * .9)), R=(1.05, .05, .55 + .12 * wave(t * .9 + .5))), **k})
def lay(b):
    clear(1.2); office(b); t = b - 52.; shine(GL["rail"], glow(t, 1.)); rails(-7, 14, t + .6, .22); x = -4.6 + .28 * t; cart(At(x, 0, UP), x / .19, a=b * .08); you_s.pose(At(x - 1.12, 0, UP) @ Rz(pi / 2), L=(1.25, .15, .2), R=(1.25, .15, .2), **step(b, .4)); look((-6.6 + .25 * t, -3.6, 2.5), (-1.6 + .3 * t, .5, .35), 30, 10); label("40 M OF RAILS", (-1.5, -.44, .12), (.3, .42))
def through(b): clear(1.2); office(b); t = b - 57.; rails(-7, 14); shine(_red, .55 + .25 * wave(b * .5)); shine(GL["rail"], .0); cart(At(-4.2 + .3 * t, 0, UP), t, a=b * .08); dave_at(At(2.2, -.35, .06), dave_r, b); look((1.0, -5.4 + .12 * t, 6.6), (.9, .1, .1), 38, 14); label("DAVE", (2.35, .3, 1.7), (.5, .3), "red")
def nose2nose(b): clear(1.); office(b); t = b - 60.; rails(-7, 14); x = .55 + .02 * t; cart(At(x - .15, 0, UP), 2, a=b * .08); w = Rz(-.0); dave_at(At(2.2, -.35, .06), dave_r, b, ht=-.9 * soft((t - .8) / .5)); shine(_red, .55); look((1.6, -3.7, 1.35), (1.45, 0, .85), 36, 9)
def move(b):
    clear(1.2); office(b); t = b - 63.; rails(-7, 14); z = 1.75 * soft((t - .4) / 2.4); sw = .1 * wave(t * .22) * clamp(t - .5); shine(GL["crane"], glow(t, .9)); m = At(2.2 + 1.1 * soft((t - 1.6) / 2.4), -.35, .06 + z) @ Ry(sw); dave_at(m, dave_o if t < 2 else dave, b, ht=.3 * wave(t * .2)); put(HOOK, m @ At(0, .1, 2.1)); cart(At(.55 + 1.1 * soft((t - 1.8) / 2.6), 0, UP), t, a=b * .08); look((1.5, -6.9, 1.7 + .1 * t), (1.6, 0, 1.35 + .35 * soft(t / 3)), 34, 11); label("DAVE", m @ V((.66, 0, .7)), (.4, .25))
def level(b):
    clear(1.9); t = b - 68.; put(FLOOR, At(0, 0) @ Size(2)); lean = .075; put(BLOCK, At(-1.5, 0) @ Ry(lean) @ At(1.5, 0)); [put(o, At(x, y) @ Size(1.2)) for o, (x, y) in zip(TREES, ((-3.4, .8), (3.6, 1.4), (-4.6, 2.2), (4.9, .2), (2.6, 3.)))]; put(CAR, At(-3.4 + .15 * t, -1.9)); look((.8, -9.6 + .1 * t, 2.7), (.0, 0, 1.7), 37, 16); label("0.3° OFF", (1.62, -1, 3.6), (.35, .25), "red")
def tilt(b):
    clear(1.9); t = b - 73.; q = soft((t - .6) / 2.4); put(FLOOR, At(0, 0) @ Size(2)); lean = .075 * (1 - q); m = At(-1.5, 0, .5 * back(t / .7)) @ Ry(lean) @ At(1.5, 0); put(BLOCK, m); shine(GL["jack"], glow(t, 1.))
    for s, o, w in zip((-1, 1), JACKS, SCREWS): p = m @ V((s * 1.25, -.72, 0)); put(o, At(p.x, p.y - .25)); put(w, At(p.x, p.y - .25, max(-.8, p.z - .86)) @ Rz(t * 3))
    [put(o, At(x, y) @ Size(1.2)) for o, (x, y) in zip(TREES, ((-3.4, .8), (3.6, 1.4), (-4.6, 2.2), (4.9, .2), (2.6, 3.)))]; put(CAR, At(-2.4 + .15 * t, -1.9)); look((-1.6 + .1 * t, -8.6, .9), (.1, 0, 1.35), 32, 16); label("2 JACKS", (m @ V((1.25, -1.1, 0))) + V((.05, 0, -.2)), (.35, .3))
SPIN = 1.15                                            # how fast it turns: radians a beat
def space(): put(STARS, I); put(SPACE, I)
def earth(b):
    clear(2.1); space(); t = b - 79.; put(EARTH, Ry(.3) @ Rz(SPIN * (b - 79) - 2.4)); put(ARROW, Ry(.3) @ Rz(.16 * wave(t * .5))); shine(GL["arrow"], .5); look((-.3, -10.8 + .25 * t, 1.2), (0, 0, 0.05), 46, 20); label("1,670 KM/H", Ry(.3) @ V((1.8, -1.7, .1)), (.42, .32), "red")
def pull(b):                                           # the lever points to where the hands are
    clear(); office(b); t = b - 84.; q = soft((t - .5) / .7); p = V((.42, -.1, .4)); m = At(-.12 + .1 * q, -.1) @ Rz(pi / 2); j = dict(L=(mix(2.0, 1.2, q), -.2, .1), R=(mix(2.0, 1.2, q), -.2, .1), lean=mix(-.05, .3, q)); (you_o if q > .3 else you).pose(m, **j); h = between(m, **j); a = math.atan2(h.x - p.x, h.z - p.z)
    put(BOXL, At(p.x, p.y) @ Size(.6, .8, .85)); put(LEVER, Matrix.Translation(p) @ Ry(a) @ Size(.8)); shine(GL["brake"], glow(t, .7)); look((.5, -3.3, 1.15), (.3, 0, .9), 40, 9); label("BRAKE", Matrix.Translation(p) @ Ry(a) @ V((.05, 0, .95)), (.7, .3))
def stop(b):
    clear(2.1); space(); t = b - 86.; T = 3.4; q = clamp(t / T); a = SPIN * T * (q - q * q / 2) * .95; j = .03 * math.sin(t * 40) * (0 < t < T) * (1 - q); put(EARTH, At(j, 0, 0) @ Ry(.3) @ Rz(-1.9 + a + (.05 * math.sin((t - T) * 9) * math.exp(-(t - T) * 3) if t > T else 0))); g = back(t / .5, 1.2); d = 2.38 + .9 * (1 - g); shine(GL["brake"], glow(t, .8)); m = Ry(.3)
    [put(o, m @ Rz(w) @ At(d + j, 0, 0)) for i, (o, w) in enumerate(zip(PADS, (0., pi)))]; put(YOKE, m @ At(d + j, 0, 0))
    for i, o in enumerate(SPARKS):
        u = (t * 1.6 + rnd(i)) % 1; w = 0 if i % 2 else pi
        if .3 < t < T: e = m @ Rz(w) @ At(2.12, -.42, .3 * (rnd(i + 9) - .5)); v = V((.9 + rnd(i + 3), -1.2 - rnd(i + 5), 1.2 * (rnd(i + 7) - .5))); v = (m @ Rz(w)).to_3x3() @ v; put(o, Matrix.Translation(e.translation + v * u) @ V((1, 0, 0)).rotation_difference(v).to_matrix().to_4x4() @ Size(1.4 * (1 - u))); shine(o.data.materials[0], 2.)
    look((.9, -10.4 + .25 * t, 1.1), (.35, 0, .05), 46, 20); label("1 BRAKE", m @ V((d + .1, -.4, .25)), (.12, .5))
def drift(b, t0, i, p, k=1.): t = max(0, b - t0); a = soft(t / 2.5) * k; r = lambda n: rnd(i * 7 + n) - .5; return At(p[0] + r(1) * .22 * t * k, p[1] + r(2) * .1 * t * k, p[2] + (1.1 + .9 * rnd(i * 7 + 3)) * (1 - math.exp(-t * .28)) * k) @ Matrix.Rotation((.13 + .1 * rnd(i * 7 + 4)) * t * k, 4, V((r(5), r(6), r(7) + .01)).normalized())
F0 = 90.                                               # from here on nothing holds anything down
def floating(b):
    put(FLOOR, I); put(WALL, At(0, 4.2, 0)); rails(-7, 14)
    for i, x in enumerate((-4.6, -1.6, 1.5, 4.5)): put(DESKS[i], drift(b, F0, i, (x, 2.35, 0))); put(SCREENS[i], drift(b, F0, i + 10, (x + .1, 2.3, .65)) @ Rz(pi)); put(CHAIRS[i], drift(b, F0, i + 20, (x, 3.0, 0))); STAFF[i].pose(drift(b, F0, i + 30, (x, 2.97, .1)) , L=(1.9, .7 + .2 * wave(b * .1 + i), .3), R=(2.1, .8, .3), ll=.5, lr=.1)
    put(PLANTS[0], drift(b, F0, 41, (-3.1, 2.2, 0))); put(PLANTS[1], drift(b, F0, 42, (3.1, 2.4, 0))); [put(o, drift(b, F0, 50 + i, (-3.2 + 6.4 * rnd(i), -.6 + 2.6 * rnd(i + 70), .7 + .6 * rnd(i + 30)))) for i, o in enumerate(PAPERS)]; [put(o, drift(b, F0, 70 + i, (-2 + 4 * rnd(i + 11), -.5, 1.0))) for i, o in enumerate(PENS)]
def weightless(b): clear(1.2); floating(b); t = b - 90.; cart(At(0, 0, UP), 2, a=38, h=.16); you_o.pose(drift(b, F0, 3, (-1.75, -.1, .08), .7) @ Rz(pi / 2), L=(2.0, .7, .3), R=(1.7, .8, .3), ll=.5 + .2 * wave(b * .1), lr=-.2, ht=.4); dave_at(drift(b, F0 - 3, 5, (2.9, -.5, .5), .8), dave_o, b, L=(2.4, .6, .3), R=(2.2, .7, .3)); shine(GL["cup"], .16 * soft((t - 2) / 1.)); look((.3 + .09 * t, -6.4 + .12 * t, 1.9), (.1, 0, 1.45), 34, 12)
def nodrop(b): clear(); floating(b); t = b - 96.; c = cart(At(0, 0, UP), 2, a=38, h=.16); shine(GL["cup"], .3 * soft(t / .8)); look((.75 - .06 * t, -2.35, 1.95), (0, 0, 1.18), 46, 6.3, (0, -.1, 1.15)); label("0 DROPS", c @ V((.15, -.05, .22)), (.85, .35), "green")
def cold(b):                                           # Dave comes by, upside down, and drinks
    clear(); floating(b); t = b - 100.; c = cart(At(0, 0, UP), 2, a=38, h=.16); w = dave_s if t > 1.9 else dave; h = V((.33 + .5 * (1 - soft(t / 1.6)) + .05 * max(0, t - 2.), -.12, 1.55 + .35 * (1 - soft(t / 1.6)) + .05 * max(0, t - 2.))); m = Matrix.Translation(h) @ Ry(pi - .5) @ Rz(-.5) @ At(0, 0, -1.2); w.pose(m, L=(1.9, .9, .4), R=(1.8, .8, .4), ll=.4, lr=.1, ht=.25 * soft((t - 1.9) / .4), hr=.15 * bump((t - 2) / 1.5)); look((.35, -2.5, 1.6), (.2, 0, 1.38), 42, 7, (.2, -.2, 1.4))
def lidded(b, t0, on):                                 # the lid
    clear(); office(b); t = b - t0; m = At(0, -.75, 0); put(DESKS[4], m); d = soft(t / on) if t < on else 1; pr = clamp((t - on) / .15) - soft((t - on - .5) / .5); q = d
    c = At(.0, -.8, .65) @ Size(1.25); cup(c @ Size(1 + .05 * pr, 1 + .05 * pr, 1 - .07 * pr)); z = mix(.52, 0, d); sx = mix(.2, 0, d); put(LID, c @ At(-sx, 0, .262 - .018 * pr + z) @ Ry(.5 * (1 - d))); shine(GL["lid"], .75 * (1 - .6 * soft((t - on) / 2.))); r = mixa((1.75, -.12, .55), (1.32, -.3, .42), d); r = mixa(r, (1.3, .3, .6), soft((t - on - .8) / .6)); (you if t < on else you_s).pose(At(.26, -.12), R=r, L=(.35, .2, .4), hn=.2, ht=.05); return c, t
def mixa(p, q, k): return tuple(mix(u, v, k) for u, v in zip(p, q))
def lid(b): c, t = lidded(b, 105., 4.); look((.5 - .05 * t, -2.75, 1.3), (.08, -.6, 1.05), 44, 7, (0, -.75, .9)); label("1 LID", c @ V((.16, -.02, .28)), (.7, .1)) if t > 4.2 else None
def title(b):                                          # and off it goes, swinging; the Earth starts again and everything comes down
    clear(1.2); t = b - 111.; put(FLOOR, I); put(WALL, At(0, 4.2, 0)); x = -3.5 + .56 * t; s = step(b, .6, 1); sw = .55 * wave(b * .5); j = dict(R=(sw, .3, .5), L=(-sw * .6, .15, .3), hr=.06 * wave(b * .5), **s); m = At(x, -.6) @ Rz(pi / 2); you_s.pose(m, **j); h = m @ joints(**j)["faR"]; cup(h @ At(0, 0, -.27) @ Rx(.6) @ At(0, 0, -.12), lid=True)
    def lands(a, x, y, z=0., hop_=.16): f = clamp((t - a) / .9) ** 2; q = t - a - .9; return At(x, y, z + 7.5 * (1 - f) + hop_ * bump(q / .7)) if t > a else AWAY
    for o, a, x, y, z, turn in ((DESKS[0], 1.2, -3.0, 1.8, 0, Rz(.12)), (DESKS[1], 3., 3.1, 1.9, 0, Rz(-.15)), (CHAIRS[0], 2.1, -1.55, 1.3, .96, Rz(.5) @ Rx(pi)), (CHAIRS[1], 3.4, 1.9, 2.4, .96, Rz(-.4) @ Rx(pi)), (SCREENS[0], 2.6, -4.05, 1.3, .3, Ry(1.57) @ Rz(pi)), (PLANTS[0], 1.8, 4.3, 1.4, 0, I)): put(o, lands(a, x, y, z) @ turn)
    for i, (a, x, y, w) in enumerate(((2.4, -3.0, 1.75, .15), (3.7, 3.1, 1.85, -.2))): q = t - a - .9; up = q < .5; STAFF[i + 1].pose(lands(a, x, y, .44) @ Rz(w), ll=1.4, lr=1.4, L=(2.4 if up else .7, .4, .3), R=(2.2 if up else .7, .4, .3), hr=.12 * wave(q * .4) * (q > 0))       # on their desks, not behind them
    a = 5.; f = clamp((t - a) / .9) ** 2; q = t - a - .9; m = At(.7, 1.3, .12 + 7.5 * (1 - f) + .3 * bump(q / .8)) if t > a else AWAY; put(CHAIRS[4], m @ At(0, .06, -.12)); (dave_o if q < .9 else dave).pose(m, ll=1.4, lr=1.4, L=(2.4 if q < .9 else 1., .5, .3), R=(2.2 if q < .9 else 1., .5, .3), ht=-.55 * soft((q - 1.2) / .5) + .55 * soft((t - 10.9) / .4), hr=.16 * soft((t - 11.8) / .4)); look((0, -8.2, 2.1), (0, 0, 1.72), 36, 12)
SHOTS = [(0, ask), (4.5, ask2), (8.5, slow), (12.5, snail), (17.5, springs), (23, bounce), (29, gyr), (35, itch), (41, wheel), (46, crumb), (49, spill2), (52, lay), (57, through), (60, nose2nose), (63, move), (68, level), (73, tilt), (79, earth), (84, pull), (86, stop), (90, weightless), (96, nodrop), (100, cold), (105, lid), (111, title)]
CUTS_AT = sorted({math.ceil(a * PER - 1e-6) for a, _ in SHOTS}); AROUND, FAR, HEAVEN = 6, 140, True
def scene(k): b = k / PER; a, f = [q for q in SHOTS if b >= q[0] - 1e-6][-1]; f(b); bpy.context.view_layer.update()
def labels():                                          # where each word hangs in each picture: js/labels.js
    out = {}; S.render.resolution_x, S.render.resolution_y = 1920, 1080
    for k in range(LAST):
        scene(k)
        for w, (p, side, c) in LABELS.items(): q = world_to_camera_view(S, cam, p); out.setdefault(w + "|" + c + "|" + str(CUTS_AT.index([x for x in CUTS_AT if x <= k][-1])), dict(from_=k, side=side, at=[]))["at"] += [round(q.x * 1920), round((1 - q.y) * 1080)]
    import json; open(HERE + "/../js/labels.js", "w").write("// Written by `python main.py labels`: word, colour and shot; its first picture, where the word stands from the point, and the point in each picture.\nconst CUTS = " + str(CUTS_AT) + ";\nconst LABELS = {\n" + ",\n".join(f"  {json.dumps(n, ensure_ascii=False)}: {json.dumps([o['from_'], *o['side'], o['at']], separators=(',', ':'))}" for n, o in out.items()) + "\n};\n")
if __name__ == "__main__":
    if sys.argv[1:] == ["labels"]: labels(); sys.exit()
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:04d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
