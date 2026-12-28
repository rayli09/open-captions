# Mutually: two little diplomats and a table. python main.py [picture or beat ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER = 14; LAST = 53 * PER                             # fourteen pictures to a beat, at 30 a second
S = fresh(); S.render.use_motion_blur = False; S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = .22; world("#fff4de", .72)
def out(x): return 1 - (1 - clamp(x)) ** 3
def into(x): return clamp(x) ** 2.4
def back(x, k=1.7): x = clamp(x) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2
def bump(x): return math.sin(pi * clamp(x))
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))
def Size(x, y=None, z=None): return Matrix.Diagonal(V((x, x if y is None else y, x if z is None else z, 1)))
def put(o, m): o.matrix_basis = m
AWAY = At(0, 0, -60)

# ------------------------------------------------------------------------------------------------ colours
BLUE, RED, GOLDEN, INK = "#2348c9", "#e0402a", "#f4c44e", "#1d1b2e"
gold = mat("gold", "#ffb52e", .6); wall_m = mat("wall", "#ffdd6b", .9); floor_m = mat("floor", "#ffd260", .8); baize = mat("baize", "#1d6b4c", .95, bump=.4, bscale=60); wood = mat("wood", "#7a3f20", .35, coat=.5, color2="#5c2c15", scale=2., stretch=(1, 6, 1))
blue = mat("blue", BLUE, .55, coat=.15); red = mat("red", RED, .55, coat=.15); white = mat("white", "#fffaf0", .5); black = mat("black", "#14121c", .3, coat=.6); brass = mat("brass", "#d9a441", .25, metal=1.); eye_m = mat("eye", "#ffffff", .2, coat=1.); pink = mat("mouth", "#5a1220", .7); shoe = mat("shoe", "#1d1b2e", .35, coat=.6)
BLUE2, RED2 = mat("blue2", "#17329a", .6), mat("red2", "#b32a18", .6)
def picture(name, rough=.6):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{name}.jpg"); n.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .2; return m
def sheet(w, h, m):                                   # a standing picture that looks to -y, its foot at 0
    o = mesh([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], m, smooth=False); uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; return o

# ------------------------------------------------------------------------------------------------ the hall
floor = mesh([(-40, -40, 0), (40, -40, 0), (40, 9, 0), (-40, 9, 0)], [(0, 1, 2, 3)], floor_m, smooth=False)
curve = [(9 + 3 * math.sin(a), 3 - 3 * math.cos(a)) for a in [i * pi / 24 for i in range(13)]] + [(12, 30)]
wall = mesh([(x, y, z) for y, z in curve for x in (-40, 40)], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(curve) - 1)], wall_m)
TW, TD, TH = 3.35, 1.05, 1.0                          # half the table's length and depth, and its height
table = [box((0, 0, TH - .05), (TW * 2, TD * 2, .1), baize, bevel=.03), box((0, 0, TH - .13), (TW * 2 + .24, TD * 2 + .24, .17), wood, bevel=.05)] + [lathe([(.2, 0), (.24, .05), (.1, .16), (.13, .5), (.2, .8), (.22, .9)], wood, (x, y, 0), n=32) for x in (-2.7, 2.7) for y in (-.7, .7)]
def flag(kind):
    g = empty(); cyl((0, 0, 1.7), .035, 3.4, brass, parent=g); ball((0, 0, 3.45), .08, brass, parent=g); lathe([(.34, 0), (.34, .06), (.08, .14)], brass, (0, 0, 0), parent=g)
    n = 24; w, h = 1.15, .8; v = [(.03 + w * i / n, .1 * math.sin(i / n * 7.) * (i / n) ** .6, z) for i in range(n + 1) for z in (3.3 - h - .16 * (i / n) ** 1.4, 3.3 - .16 * (i / n) ** 1.4)]; o = mesh(v, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], blue if kind == 0 else red, parent=g)
    x0 = .55                                          # a white ball for one side, a white diamond for the other
    for side in (-1, 1): f = lambda x: .1 * math.sin(x / w * 7.) * (max(0, x) / w) ** .6; cols = 44; xs = [x0 - .24 + .48 * i / cols for i in range(cols + 1)]; vv = [(x + .03, f(x) + side * .012, 3.3 - .4 - .16 * (max(0, x) / w) ** 1.4 + s * (max(0, .24 ** 2 - (x - x0) ** 2) ** .5 if kind == 0 else max(0, .24 - abs(x - x0)))) for x in xs for s in (-1, 1)]; mesh(vv, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(cols)], white, parent=g)
    return g
flags = [flag(i % 2) for i in range(8)]
plates = [sheet(1.1, .22, picture("plate-ours")), sheet(1.1, .22, picture("plate-theirs"))]
jug = [lathe([(.1, 0), (.13, .02), (.13, .2), (.09, .3), (.1, .34)], mat("glass", "#cfe6ee", .1, coat=1.), (x, .55, TH), n=32) for x in (-1.9, 1.9)]; books = [box((3.72, .0, .11 + .19 * i), (1.15 - .06 * i, 1.3 - .05 * i, .17), m, (0, 0, (-.12, .1, -.06, .14, .02)[i]), bevel=.03) for i, m in enumerate((BLUE2, white, RED2, mat("book", "#2d7d63", .6), BLUE2))]

# ------------------------------------------------------------------------------------------------ calendar pages that stand by themselves
CW, CH = .74, .623
def page(name, no=None):
    g = empty(); a = .22; f = sheet(CW, CH, PAGES[name]); f.parent = g; f.matrix_basis = At(0, -.135, .0) @ Rx(-a); b = box((0, 0, 0), (CW + .03, .03, CH + .03), white, bevel=.012, parent=g); b.matrix_basis = At(0, -.135, 0) @ Rx(-a) @ At(0, .018, CH / 2); c = box((0, 0, 0), (CW + .03, .03, CH + .03), white, bevel=.012, parent=g); c.matrix_basis = At(0, .15, 0) @ Rx(a) @ At(0, 0, CH / 2); s = None
    if no: s = empty(); s.parent = g; p = sheet(.84, .265, NOS[no]); p.parent = s; p.matrix_basis = At(0, -.02, -.1325); q = box((0, 0, 0), (.86, .03, .285), RED2, bevel=.01, parent=s)
    return g, s
PAGES = {n: picture(n) for n in ("tue", "wed", "thu", "fri", "mon", "lunch")}; NOS = {n: picture(n) for n in ("dentist", "yoga", "kids", "no")}
tue, wed, fri, lunch = page("tue", "dentist"), page("wed", "yoga"), page("fri", "kids"), page("lunch"); MANY = [page(("mon", "tue", "wed", "thu", "fri")[i % 5], "no") for i in range(26)]
def stand(p, m, k=0., tilt=-.12):                     # k: how far the stamp is on it
    g, s = p; put(g, m)
    if s: put(s, At(.02, -.17 - .5 * (1 - k), .3 + .06) @ Rx(-.22) @ Ry(tilt) @ Size(1 + 1.2 * (1 - k)) if k > 0 else AWAY)

# ------------------------------------------------------------------------------------------------ the two of them. Each looks along +x
class One:
    def __init__(self, kind):
        self.kind = kind; g = self.g = empty(); tall = kind == 0; c = self.c = blue if tall else red; self.r = .5 if tall else .72; self.h = 2.05 if tall else 1.36; r, h = self.r, self.h
        prof = [(0, 0)] + [(r * 1.04 * math.sin(a), r * .75 - r * .75 * math.cos(a)) for a in [pi / 2 * i / 10 for i in range(1, 11)]] + [(mix(r * 1.04, r * .9, i / 8), mix(r * .75, h - r * .9, i / 8)) for i in range(1, 8)] + [(r * .9 * math.cos(a), h - r * .9 + r * .9 * math.sin(a)) for a in [pi / 2 * i / 12 for i in range(13)]] if tall else [(r * math.sin(a), h / 2 - h / 2 * math.cos(a)) for a in [pi * i / 36 for i in range(37)]]
        lathe([(max(x, 0), z) for x, z in prof], c, n=72, parent=g)
        self.e = 1.5 if tall else .9; fr = .43 if tall else .62; self.eyes, self.lids, self.brows, self.pupils = [], [], [], []
        for s in (-1, 1):
            y = s * (.17 if tall else .2); R = .15 if tall else .165; e = empty((fr - .04, y, self.e)); e.parent = g; ball((0, 0, 0), R, eye_m, parent=e); p = empty(); p.parent = e; ball((R * .8, 0, 0), R * .5, black, (.5, 1, 1), parent=p); ball((R * 1.0, -R * .14, R * .18), R * .11, eye_m, (.45, 1, 1), parent=p); lid = empty(); lid.parent = e
            n, k = 72, 20; vv = [(R * 1.09 * math.cos(a) * math.cos(b), R * 1.09 * math.cos(a) * math.sin(b), R * 1.09 * math.sin(a)) for a in [pi / 2 * j / k for j in range(k + 1)] for b in [TAU * i / n for i in range(n)]]; mesh(vv, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)], c, parent=lid)
            b = empty(); b.parent = g; w = .13 if tall else .15; tube([(0, -w, -.02), (.02, -w * .4, .015), (.02, w * .4, .015), (0, w, -.02)], .034 if tall else .045, black, parent=b); self.eyes.append(e); self.pupils.append(p); self.lids.append(lid); self.brows.append(b)
        self.bx = fr + .06; self.bz = self.e + (.25 if tall else .27)
        self.mouth = ball((0, 0, 0), .1, pink, parent=g)
        if tall:
            nose = ball((r * .98, 0, 1.33), .1, c, (1.75, .8, .8), (0, .18, 0), parent=g); tube([(.53 * math.cos(a), .53 * math.sin(a), .98) for a in [i * TAU / 32 for i in range(32)]], .06, white, cyclic=True, parent=g)
            box((.545, 0, .9), (.07, .15, .13), red, bevel=.03, parent=g); t = mesh([(.555, -.05, .86), (.555, .05, .86), (.6, .12, .4), (.56, 0, .28), (.6, -.12, .4)], [(0, 1, 2, 3, 4)], red, smooth=False, parent=g); m = t.modifiers.new("t", "SOLIDIFY"); m.thickness = .04
            hat = self.hat = empty(); hat.parent = g; lathe([(.55, 0), (.57, .03), (.36, .05), (.34, .12), (.33, .3), (.24, .42), (.1, .47), (0, .475)], black, parent=hat, n=56); tube([(.345 * math.cos(a), .345 * math.sin(a), .1) for a in [i * TAU / 32 for i in range(32)]], .03, white, cyclic=True, parent=hat)
        else:
            for s in (-1, 1): tube([(r * .97, s * .02, .68), (r * 1.06, s * .13, .7), (r * 1.0, s * .27, .62), (r * .92, s * .37, .7)], .075, black, radii=[1.0, 1.15, .75, .15], parent=g)
            ball((r * 1.02, 0, .76), .085, c, parent=g); ball((r * .985, 0, .685), .078, black, parent=g); n = 60; band = []                                  # a sash from one shoulder to the other hip, and a medal
            up = V((0, .62, .78)); u, w = V((1, 0, 0)), V((0, .78, -.62)); mid = V((0, 0, h / 2)) - up * .02
            for i in range(n): a = i * TAU / n; d = u * math.cos(a) + w * math.sin(a); band += [mid + V((d.x * r, d.y * r, d.z * h / 2)) * 1.015 + up * q for q in (-.085, .085)]
            mesh(band, [(2 * i, 2 * i + 1, (2 * i + 3) % (2 * n), (2 * i + 2) % (2 * n)) for i in range(n)], white, parent=g); cyl((r * .9, -.36, .3), .1, .035, brass, (0, pi / 2 + .5, -.42), bevel=.01, parent=g)
            for i in range(3): tube([(0, 0, h - .03), (-.04, (i - 1) * .06, h + .12), (.02 + .02 * i, (i - 1) * .15, h + .2)], .018, black, radii=[1, .8, .3], parent=g)
            self.hat = None
        self.l = .62 if tall else .5; self.arm = []
        for s in (-1, 1): seg = [tube([(0, 0, 0), (0, 0, self.l / 2), (0, 0, self.l)], .095 if tall else .1, c, cap=True) for _ in range(2)]; [setattr(q.data, "use_fill_caps", True) for q in seg]; self.arm.append((seg, ball((0, 0, 0), .098 if tall else .103, c), ball((0, 0, 0), .15 if tall else .16, white), ball((0, 0, 0), .098 if tall else .103, c)))
        self.feet = [ball((0, 0, 0), .2, shoe, (1.3, .8, .55)) for _ in range(2)]; self.parts = [g] + self.eyes + self.pupils + self.lids + self.brows
    def hide(self): put(self.g, AWAY); [put(o, AWAY) for a in self.arm for o in (*a[0], *a[1:])]; [put(o, AWAY) for o in self.feet]
    def pose(self, m, squash=0., lean=0., side=0., look=(0, 0), lid=.12, brow=0., angry=0., mouth=0., hands=(None, None), step=None, feet=True, wide=1., lidless=0., hat=0.):
        z = 1 - squash; q = z ** -.5; body = m @ Rx(side) @ Ry(lean) @ Size(q, q, z); put(self.g, body)
        for i, s in enumerate((-1, 1)):
            put(self.eyes[i], At(self.bx - .1, s * (.17 if self.kind == 0 else .2), self.e) @ Size(wide, wide, wide * q / z)); put(self.pupils[i], Rz(look[0]) @ Ry(-look[1])); put(self.lids[i], Ry(-1.15 + 1.9 * lid) @ At(0, 0, 0)); put(self.brows[i], At(self.bx, s * (.17 if self.kind == 0 else .2), self.bz + brow * .13 - .04 * abs(angry)) @ Rx(s * angry * .5))
        put(self.mouth, At(self.r * (.93 if self.kind == 0 else .985), 0, 1.13 if self.kind == 0 else .54) @ Size(.35, .9 + .3 * mouth, .16 + .95 * mouth) if mouth > .02 or self.kind == 0 else AWAY)
        if self.hat: put(self.hat, At(-.03, 0, self.h - .2 + hat) @ Ry(-.08))
        for i, s in enumerate((-1, 1)):
            seg, el, hand, sh = self.arm[i]; a = body @ V((.04, s * (self.r * (.93 if self.kind == 0 else .97)), .92 if self.kind == 0 else .72)); t = hands[i]; t = V(t) if t is not None else body @ V((.08, s * (self.r + .22), .1 if self.kind == 1 else .02)); d = t - a; L = min(d.length, self.l * 2 - .01); d.normalize(); t = a + d * L; c = L / 2; hgt = max(0, self.l ** 2 - c * c) ** .5; o = body.to_3x3() @ V((-.45, s * .9, -.55)); o = (o - d * o.dot(d)); o = o.normalized() if o.length > 1e-5 else V((0, 0, -1)); e = a + d * c + o * hgt
            for p, (f, g_) in zip(seg, ((a, e), (e, t))): put(p, Matrix.Translation(f) @ (g_ - f).to_track_quat("Z", "Y").to_matrix().to_4x4())
            put(sh, Matrix.Translation(a)); put(el, Matrix.Translation(e)); put(hand, Matrix.Translation(t + d * .05))
        for i, s in enumerate((-1, 1)):
            if not feet: put(self.feet[i], AWAY); continue
            f = 0 if step is None else math.sin(step * pi + (0 if i else pi)); u = 0 if step is None else max(0, math.cos(step * pi + (0 if i else pi))); put(self.feet[i], m @ At(.06 + .28 * f, s * self.r * .5, .03 + .16 * u) @ Ry(-.3 * u))
ours, theirs = One(0), One(1)
bits = [box((0, 0, 0), (.13, .09, .012), (white, gold)[i % 2], bevel=0) for i in range(44)]
small = [cyl((0, 0, .74), .62, .07, white, bevel=.02), cyl((0, 0, .37), .06, .74, wood), lathe([(.4, 0), (.38, .04), (.06, .09)], wood, n=40)]; bread, ham, leaf = mat("bread", "#e2a45a", .8, color2="#cf8c43", scale=5.), mat("ham", "#f08a86", .5), mat("leaf", "#4fa24b", .6)
def sandwich(): g = empty(); [box((0, 0, z), (.42, .3, h), m, bevel=b, seg=4, parent=g) for z, h, m, b in ((.045, .09, bread, .04), (.105, .03, leaf, .012), (.14, .035, ham, .014), (.17, .03, white, .012), (.235, .1, bread, .045))]; return g
lunches = [sandwich(), sandwich()]; cups = [lathe([(.07, 0), (.1, .24), (.09, .24), (.065, .03), (0, .03)], (blue, red)[i], n=32) for i in (0, 1)]
stools = [cyl((0, 0, .2), .42, .4, wood, bevel=.03), cyl((0, 0, .36), .5, .72, wood, bevel=.03)]

# ------------------------------------------------------------------------------------------------ light and camera
key_ = area((-5, -7, 8), (0, 0, 1), 4, 1500, "#fff6ea"); fill = area((7, -7, 4), (0, 0, 1), 5, 420, "#fff0e0"); rim_ = area((0, 6, 7), (0, 0, 1), 5, 700, "#fff6e6"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=8., focus=None): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus or to) - at).length
def light(x=0, y=0, k=1.): key_.location = (x - 5, y - 7, 8); fill.location = (x + 7, y - 7, 4); rim_.location = (x, y + 6, 7); [setattr(l, "rotation_euler", (V((x, y, 1)) - l.location).to_track_quat("-Z", "Y").to_euler()) for l in (key_, fill, rim_)]
SETS = dict(hall=table + flags + plates + jug + books, small=small + lunches + cups + stools); ROOT = {id(o): o for v in SETS.values() for o in v}; HOME = {i: o.matrix_basis.copy() for i, o in ROOT.items()}
def dress(name): [put(ROOT[id(o)], HOME[id(o)] if n == name else AWAY) for n, v in SETS.items() for o in v]
def clear():
    for p in [tue, wed, fri, lunch] + MANY: stand(p, AWAY)
    [put(b, AWAY) for b in bits]; light()

# ------------------------------------------------------------------------------------------------ the shots: (from beat, function of the beat)
SEAT = [At(-TW - .42, -.05, .42) @ Rz(-.38), At(TW + .3, -.05, 1.0) @ Rz(pi + .45)]
def hall():
    dress("hall")
    for i, f in enumerate(flags): put(f, At(-6.1 + 1.6 * i + (.3 if i > 3 else 0), 2.9 + .0 * i, 0))
    put(plates[0], At(-2.62, -.98, TH) @ Rx(-.25)); put(plates[1], At(2.62, -.98, TH) @ Rx(-.25))
def us(b, say=0., **k): k.setdefault("hands", ((-2.95, -.55, 1.12), (-2.95, .5, 1.12))); ours.pose(SEAT[0], mouth=say * abs(math.sin(b * 9)), feet=False, **k)
def them(b, say=0., **k): k.setdefault("hands", ((2.95, .5, 1.12), (2.95, -.55, 1.12))); theirs.pose(SEAT[1], mouth=say * abs(math.sin(b * 9)), feet=False, **k)
def meet(b):
    dress(None); w = soft(b / 1.6); g = b - 1.75; shake = math.sin(g * TAU * 1.5) * .16 * clamp(g * 3) * clamp((3.6 - b) * 3); hold = clamp((b - 1.5) / .25) * (1 - clamp((b - 3.75) / .3)); turn = soft((b - 3.8) / .5); step = b * 3.2 if w < .985 else None
    mid = V((0, .3, .95 + shake)); hop = .16 * bump((b - 4.45) / .4); hop2 = .22 * bump((b - 4.2) / .45); wave = clamp((b - 4.3) / .25)
    ours.pose(At(mix(-6.2, -.98, w), 0, hop) @ Rz(mix(-.12, -1.42, turn)), squash=.05 * shake * 4 - .06 * bump((b - 4.45) / .4) + .03 * math.sin(b * 6.4 * pi) * (step is not None), lean=.12 * (1 - w) + .1 * hold, step=step, brow=.6 * turn, hands=(None, mid - V((.06, 0, 0)) if hold > .5 else None), look=(0, -.25 * (1 - turn)), lid=.12)
    theirs.pose(At(mix(6.2, 1.02, w), 0, hop2) @ Rz(mix(pi + .12, 1.5 * pi + .1, turn)), squash=-.05 * shake * 4 - .1 * bump((b - 4.2) / .45) + .04 * math.sin(b * 6.4 * pi) * (step is not None), lean=.1 * (1 - w) + .08 * hold, step=step, brow=.5 * hold + .8 * turn, hands=(mid + V((.06, 0, 0)) if hold > .5 else None, (2.0 + .16 * math.sin(b * 12), -.25, 1.55) if wave > .5 else None), look=(0, .35 * (1 - turn)))
    z = into((b - 5.2) / .8); look((0, mix(-9.6, -3.2, z), mix(1.9, 1.35, z)), (0, 0, mix(1.72, 1.3, z)), 42, 9)
def open_(b):
    hall(); p = soft((b - 12) / 3); us(b, look=(.2, .05), brow=.2 * math.sin(b * 2)); them(b, look=(-.2, .1), brow=-.1); look((-.6 + .5 * p, mix(-16.5, -11.2, out((b - 12) / 2.6)), mix(4.6, 2.6, p)), (0, 0, 1.75), 40, 11)
def offer(day, t0, y=-.35):                            # our side pushes a page over
    def shot(b):
        hall(); t = b - t0; p = into((t - .25) / .3); go = out((t - .5) / .9); x = mix(-2.0, 1.45, go); stand(day, At(x, y, TH) @ Rz(.1 * (1 - go))); reach = bump((t - .1) / .9)
        us(b, say=clamp(1 - t * .9), lean=.05 + .22 * reach, brow=.7, hands=((-2.9 + .75 * reach, -.45, 1.25 + .1 * reach), (-2.95, .5, 1.12)), look=(.1, -.1)); them(b, look=(-.1, 0)); look((-1.35 + .15 * t, -4.6, 1.9), (-2.35 + .35 * go, 0, 1.75), 46, 5, (-3, -.3, 1.8))
    return shot
def refuse(day, t0, tilt=-.12, y=-.35):               # their side looks at it, and stamps it
    def shot(b):
        hall(); t = b - t0; k = into((t - .3) / .22); stand(day, At(1.45, y, TH + .05 * bump((t - .52) / .15)), k if t > .3 else 0, tilt); up = clamp(t / .28) * (1 - into((t - .3) / .22)); hit = math.exp(-6 * max(0, t - .52)) if t > .52 else 0
        h = (mix(2.5, 1.95, k), y - .32, mix(1.45 + .9 * up, 1.42, k)) if t < .75 else (2.35, -.78, 1.14); them(b, say=clamp(1 - abs(t - .75) * 2.2), lean=.04 + .2 * k * clamp(2 - t * 1.6), squash=.12 * hit - .08 * up, hands=((2.95, .5, 1.12), h), look=(-.05, -.3), angry=.5 * k, lid=mix(.12, .3, k)); us(b, wide=1.0); look((1.2 - .12 * t, -4.9 - .1 * hit, 1.95), (2.2, 0, 1.72 + .02 * hit * math.sin(t * 60)), 46, 5, (2.6, -.3, 1.7))
    return shot
def crossing(b):                                       # Tuesday comes back, Wednesday is on its way
    hall(); t = b - 18; stand(tue, At(mix(1.45, -1.5, out((t - .1) / 1.1)), .45, TH), 1); stand(wed, At(mix(-2.0, 1.45, soft((t - .15) / 1.2)), -.4, TH)); us(b, say=clamp(1 - t), brow=.9, lean=.14, look=(.1, 0), hands=((-2.4, -.5, 1.3), (-2.95, .5, 1.12))); them(b, look=(-.1, -.1)); look((.1 + .25 * t, -8.6, 2.2), (0, 0, 1.65), 37, 7, (0, -.4, 1.4))
def heap(b, n):                                        # refused pages pile up in the middle. Few fly at a time: many small bright things in the air flicker
    for i in range(26):
        t = 9 if i < 20 or b >= 26 else b - (24.95 + (i - 20) * .22)
        if t < 0 or i >= n: continue
        side = -1 if i % 2 == 0 else 1; a = rnd(i) * TAU; r = .25 + .75 * rnd(i + 40); layer = i // 9; x, y = r * math.cos(a) * 1.15, .1 + r * math.sin(a) * .5; p = clamp(t / .7); lie = Rz((rnd(i + 7) - .5) * 1.6) @ (Rx(-pi / 2 + .25 + .2 * rnd(i)) if i % 3 else Rx(-.25 * (rnd(i) - .5)))
        stand(MANY[i], At(mix(side * 3.0, x, p), mix(-.2, y, p), TH + .05 + layer * .17 + (.06 if i % 3 else 0) + 1.1 * bump(p) * (.6 + .5 * rnd(i + 3))) @ Rz((1 - p) * 5 * side) @ Ry((1 - p) * 3) @ lie, 1, (rnd(i + 9) - .5) * .5)
def no_us(b0):
    def shot(b): hall(); t = b - b0; us(b, say=1, lean=.16 + .1 * bump(t / .5), angry=1., brow=-.3, lid=.2, hands=((-2.45, -.75, 1.12 + .4 * bump(t * 2)), (-2.95, .5, 1.12)), look=(.05, -.1)); them(b); look((-1.95, -2.5, 1.95), (-3.45, -.1, 1.9), 48, 4, (-3.3, -.3, 1.9))
    return shot
def no_them(b0):
    def shot(b): hall(); t = b - b0; them(b, say=1, lean=.12 + .1 * bump(t / .5), angry=1.1, brow=-.3, lid=.25, squash=-.08 * bump(t * 2), hands=((2.95, .5, 1.12), (2.4, -.75, 1.12 + .4 * bump(t * 2)))); us(b); look((2.0, -2.5, 1.85), (3.45, -.1, 1.68), 48, 4, (3.3, -.3, 1.7))
    return shot
def above(b):
    hall(); heap(b, 26); f = b * 2; us(b, say=1, angry=1, lean=.25, hands=((-2.4, -.5, 1.2 + .5 * bump(f % 1)), (-2.4, .4, 1.2))); them(b, say=1, angry=1, lean=.2, hands=((2.4, .4, 1.2), (2.4, -.5, 1.2 + .5 * bump((f + .5) % 1)))); look((0, -3.4, 7.4 - .25 * (b - 25)), (0, -.05, 1.0), 40, 12)
def both(b):
    hall(); heap(b, 26); t = b - 26; s = .1 * bump(t % 1); us(b, say=1, angry=1.2, lean=.3, squash=-s, lid=.2, hands=((-2.5, -.5, 1.15 + .8 * bump(t % 1)), (-2.5, .4, 1.15 + .8 * bump(t % 1))), hat=.12 * bump(t % 1)); them(b, say=1, angry=1.2, lean=.25, squash=-s, lid=.25, hands=((2.5, .4, 1.15 + .7 * bump(t % 1)), (2.5, -.5, 1.15 + .7 * bump(t % 1)))); look((0, -9.9 + .6 * t, 2.1), (0, 0, 1.75), 38, 9)
def quiet(b):                                          # nothing left, then one more page falls out of the heap and stands
    hall(); heap(99, 26); t = b - 27; pant = .035 * math.sin(t * 7); p = clamp((t - 1.0) / .55); q = p ** 2; l = clamp((t - 1.55) / .5); wob = .16 * math.exp(-4 * max(0, t - 1.55)) * math.sin((t - 1.55) * 16) if t > 1.55 else 0
    stand(lunch, At(mix(.05, .0, p), mix(.05, -.72, p), TH + mix(.62, 0, q)) @ Rx(-pi * 2 * (1 - p) * .5 + wob) if p > 0 else At(.05, .05, TH + .2) @ Rx(-pi / 2)); gz = soft((t - 1.75) / .3)
    us(b, lean=.22 - .12 * gz, squash=.06 + pant, lid=mix(.5, .02, gz), brow=mix(-.3, 1., gz), wide=1 + .12 * gz, look=(-.1 - .1 * gz, -.35), hands=((-2.75, -.55, 1.1), (-2.75, .5, 1.1))); them(b, lean=.2 - .1 * gz, squash=.07 - pant, lid=mix(.55, .02, gz), brow=mix(-.3, 1., gz), wide=1 + .12 * gz, look=(.1 + .1 * gz, -.25), hands=((2.75, .5, 1.1), (2.75, -.55, 1.1)))
    z = soft((t - 1.0) / 2.0); look((0, mix(-9.7, -7.9, z), mix(2.1, 1.9, z)), (0, 0, mix(1.75, 1.65, z)), 38, 8, (0, -.7, 1.3))
def eyes_us(b): hall(); heap(99, 26); stand(lunch, At(0, -.72, TH)); t = b - 30; us(b, lid=.04, brow=.5 + .7 * out((t - .2) / .2), wide=1.12, look=(mix(-.35, .12, soft((t - .15) / .15)), mix(-.35, .02, soft((t - .15) / .15)))); them(b); look((-2.05, -1.75, 2.0), (-3.42, -.12, 1.98), 62, 3.2, (-3.35, -.3, 1.95))
def eyes_them(b): hall(); heap(99, 26); stand(lunch, At(0, -.72, TH)); t = b - 30.25; them(b, lid=.04, brow=.4 + .8 * out((t - .15) / .2), wide=1.12, look=(mix(.35, -.12, soft((t - .1) / .15)), mix(-.35, .05, soft((t - .1) / .15)))); us(b); look((2.1, -1.75, 1.85), (3.42, -.12, 1.76), 62, 3.2, (3.35, -.3, 1.75))
def deal(b):                                           # out of their seats and over the heap
    hall(); heap(99, 26); t = b - 31 + .3; j = 1; g = max(0, t - .45); shake = .13 * math.sin(g * TAU) * math.exp(-.5 * g); mid = V((.02, .22, 2.12 + shake)); stand(lunch, At(0, -.86, TH))
    ours.pose(At(mix(-3.77, -1.08, j), mix(-.05, -.12, j), mix(.42, 1.08, j) + .8 * bump(t / .45)) @ Rz(-.42), lean=.1, brow=1., mouth=.8, squash=.06 * math.sin(g * TAU) * math.exp(-.5 * g), look=(.1, -.1), hands=((-1.75, -.75, 2.95 + .1 * math.sin(b * 6)), mid - V((.06, 0, 0))), lid=0, hat=.35 * bump((t - .3) / .6)); theirs.pose(At(mix(3.85, 1.16, j), mix(-.05, -.12, j), mix(.82, 1.08, j) + .7 * bump(t / .45)) @ Rz(pi + .45), lean=.05, brow=1., mouth=.7, squash=-.07 * math.sin(g * TAU) * math.exp(-.5 * g), look=(-.1, .3), hands=(mid + V((.06, 0, 0)), (1.95, -.8, 2.62 + .12 * math.sin(b * 6))), lid=0)
    for i, o in enumerate(bits):
        s = t - .4 - .5 * rnd(i + 5)
        if s > 0: a = rnd(i) * TAU; v = 1.6 + 2.6 * rnd(i + 60); z = 3.9 + 1.6 * rnd(i + 20) - 1.25 * s; put(o, At((1 if i % 4 < 2 else -1) * (2.1 + 2.6 * rnd(i + 31)) + .2 * math.sin(s * 3 + a), .3 + 1.8 * rnd(i + 77), max(z, .02) + .5) @ Rz(a + s) @ Rx(s * 2.2 + a) @ Ry(s * 1.3))
    look((.12 * t, mix(-7.6, -6.9, soft(t / 2)), 2.5), (0, 0, 2.05), 40, 9)
def lunch_(b):
    dress("small"); light(1.2); t = b - 41; X = 1.35; [put(o, At(X + d) @ HOME[id(o)]) for o, d in ((small[0], 0), (small[1], 0), (small[2], 0), (stools[0], -1.18), (stools[1], 1.2))]; [put(cups[i], At(X + (.0, .22)[i], (.38, .34)[i], .775)) for i in (0, 1)]
    bite = [max(0, bump(((b + o) % 2 - .2) / .8)) if t < 3.2 or t > 5.6 else 0 for o in (0, 1)]; chew = [.5 + .5 * math.sin(b * 22 + o) for o in (0, 1)]; ask, ans = clamp((t - 3.3) / .2) * clamp((4.9 - t) / .2), clamp((t - 5.0) / .2) * clamp((6.4 - t) / .2)
    # a and c: where the hands and lunches are, up to the mouths
    a, c = (X - .56 + .04 * bite[0], -.36, mix(.98, 1.3, bite[0])), (X + .38 + .07 * bite[1], -.46, mix(.86, 1.0, bite[1])); put(lunches[0], At(a[0], a[1], a[2] - .06) @ Rz(.2) @ Ry(.5 * bite[0])); put(lunches[1], At(c[0], c[1], c[2] - .06) @ Rz(-.2) @ Ry(-.5 * bite[1]))
    ours.pose(At(X - 1.2, .05, .27) @ Rz(-.62), lean=.03 + .1 * bite[0], mouth=max(.55 * bite[0], ask * .8 * abs(math.sin(b * 9))), look=(mix(-.1, .35, max(ask, ans)), -.05), brow=.9 * ask + .5 * bite[0], hands=((a[0] - .12, a[1] - .1, a[2]), (a[0] - .1, a[1] + .22, a[2])), feet=False, lid=mix(.12, .45, bite[0]), squash=.015 * chew[0]); theirs.pose(At(X + 1.22, .05, .56) @ Rz(pi + .66), lean=.03 + .08 * bite[1], mouth=max(.6 * bite[1], ans * .8 * abs(math.sin(b * 9))), look=(mix(.1, -.4, max(ask, ans)), .1), brow=.6 * bite[1] - .3 * ans, angry=.9 * ans, hands=((c[0] + .1, c[1] + .22, c[2]), (c[0] + .12, c[1] - .1, c[2])), feet=False, lid=mix(.12, .4, max(bite[1], ans)), squash=.02 * chew[1])
    look((.1, -8.6 + .5 * out(t / 2), 2.2), (.1, 0, 1.75), 42, 9)
SHOTS = [(0, meet), (12, open_), (15, offer(tue, 15)), (16.5, refuse(tue, 16.5)), (18, crossing), (19.5, refuse(wed, 19.5, .1, -.4)), (20.75, offer(fri, 20.75)), (22, refuse(fri, 22)), (23, no_us(23)), (25, above), (26, both), (27, quiet), (30, eyes_us), (31, deal), (41, lunch_),
    (50, lambda b: eyes_them(b - 20)), (51, lambda b: no_them(23)(b - 28))]   # the right halves of two divided pictures (SPLIT in js/film.js): beats 30 to 31 and 23 to 25
CUTS_AT = [math.ceil(a * PER - 1e-6) for a, _ in SHOTS]
def scene(k): b = k / PER; clear(); [f for a, f in SHOTS if b >= a - 1e-6][-1](b); bpy.context.view_layer.update()
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:03d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
