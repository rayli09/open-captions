# Surely: the card table. python main.py [picture or beat ("12.5b") ...]   env: WIDE=1280 SPP=40 KIND=WEBP OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER = 12; LAST = int(39.5 * PER)                     # twelve pictures to a beat, at 24 a second; after beat 39.5 nothing moves
W, L, T, N = 1.0, 1.4, .014, 44                       # a card, its thickness, and how many
S = fresh(); S.cycles.device == "GPU" and setattr(S.cycles, "denoising_use_gpu", True); S.view_settings.look = "AgX - Punchy"; S.view_settings.exposure = .42; world("#0a0508", .25)
def out(x): return 1 - (1 - clamp(x)) ** 3
def into(x): return clamp(x) ** 2.4
def back(x): x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))

# ------------------------------------------------------------------------------------------------ the table
felt = mat("felt", "#8f0f22", .95, sheen=.1, bump=.7, bscale=55, color2="#7c0c1c", scale=3.); wood = mat("wood", "#3a1c10", .35, coat=.5, color2="#1f0d07", scale=2., stretch=(1, 6, 1)); leather = mat("leather", "#1d1214", .42, coat=.25, bump=.35, bscale=30); brass = mat("brass", "#d9a441", .25, metal=1.)
table = mesh([(math.cos(i * TAU / 160), math.sin(i * TAU / 160), 0) for i in range(160)], [tuple(range(160))], felt, smooth=False); table.scale = (7.4, 4.5, 1); table.location.z = -.002
ring = lambda a, z: [((7.4 + a) * math.cos(i * TAU / 96), (4.5 + a) * math.sin(i * TAU / 96), z) for i in range(96)]
rim = [tube(ring(.42, .1), .42, leather, cyclic=True, res=10), tube(ring(-.02, .015), .03, brass, cyclic=True), tube(ring(.75, -.35), .4, wood, cyclic=True)]
shade = lathe([(.22, 1.1), (.3, 1.05), (1.5, .1), (1.52, 0), (1.46, .02), (.28, .98)], mat("shade", "#0f3b2c", .25, coat=.8), (0, .4, 4.3), n=96); bulb = ball((0, .4, 4.55), .34, mat("bulb", "#ffd9a0", glow=14.)); rod = cyl((0, .4, 7), .03, 4, brass); lamp = [shade, bulb, rod]
key_ = area((0, .3, 5.2), (0, 0, 0), 2.4, 620, "#ffd9ae"); rim_ = area((0, 7, 3.4), (0, 0, .8), 5, 260, "#7f9dff"); fill = area((0, -7, 4), (0, 0, .8), 4, 70, "#ffb9a0"); face_ = area((0, 0, 4), (0, 0, 0), 1.2, 0, "#fff0d8")

# ------------------------------------------------------------------------------------------------ cards: the back looks up (+z), the face down
def picture(name, rough=.35, coat=.25):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{name}.jpg"); n.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = coat; b.inputs["Specular IOR Level"].default_value = .5 if coat else .15; return m
BACK, EDGE = picture("back"), mat("edge", "#24468f", .45); FACES = {n: picture(n, .7, 0) for n in ["chat", "logo", "rust"] + [f"x{i}" for i in range(8)] + ["csv"]}
class Card:
    def __init__(self, face):
        r = .075; ys = sorted({round(y, 4) for y in [-L / 2 + r * (1 - math.cos(i * pi / 10)) for i in range(6)] + [L / 2 - r * (1 - math.cos(i * pi / 10)) for i in range(6)] + [mix(-L / 2 + r, L / 2 - r, i / 14) for i in range(15)]}); xs = [mix(-1, 1, i / 8) for i in range(9)]; v, f, m = [], [], []; nx, ny = len(xs), len(ys)
        for side in (1, -1):
            for y in ys: d = max(0, abs(y) - (L / 2 - r)); half = W / 2 - r + max(0, r * r - d * d) ** .5; v += [(x * half, y, side * T / 2) for x in xs]
        q = nx * ny
        for j in range(ny - 1):
            for i in range(nx - 1): a = j * nx + i; f += [(a, a + 1, a + nx + 1, a + nx), (q + a, q + a + nx, q + a + nx + 1, q + a + 1)]; m += [0, 1]
        loop = [i for i in range(nx)] + [j * nx + nx - 1 for j in range(1, ny)] + [(ny - 1) * nx + i for i in range(nx - 2, -1, -1)] + [j * nx for j in range(ny - 2, 0, -1)]
        for a, b in zip(loop, loop[1:] + loop[:1]): f.append((a, q + a, q + b, b)); m.append(2)
        me = D.meshes.new("card"); me.from_pydata(v, [], f); [me.materials.append(x) for x in (BACK, FACES[face], EDGE)]; uv = me.uv_layers.new()
        for p in me.polygons:
            p.material_index = m[p.index]; p.use_smooth = m[p.index] < 2
            for l in p.loop_indices: c = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = (.5 + (c.x if m[p.index] == 0 else -c.x) / W, .5 + c.y / L)
        me.update(); self.ob = link(D.objects.new("card", me)); self.ob.rotation_mode = "QUATERNION"; self.flat = [tuple(c) for c in v]; self.bent = False
    def bend(self, fn=None):
        if not fn and not self.bent: return
        self.bent = bool(fn); self.ob.data.vertices.foreach_set("co", [c for p in self.flat for c in (fn(*p) if fn else p)]); self.ob.data.update()
NAMES = list(FACES)[:-1]; deck = [Card(NAMES[(j * 5 + 4) % 11]) for j in range(N)]; chat, logo, rust, csv = (Card(n) for n in ("chat", "logo", "rust", "csv"))

# ------------------------------------------------------------------------------------------------ chips
def chip(color, spot="#fff6e4", r=.42, h=.1):
    a, b, g = mat("chip", color, .45, coat=.3), mat("spot", spot, .45, coat=.3), mat("gold", "#d9a441", .3, metal=.8); n = 72; prof = [(0, h / 2 - .008, 2), (r * .5, h / 2 - .008, 2), (r * .52, h / 2, 0), (r * .66, h / 2, 1), (r * .7, h / 2, 0), (r * .97, h / 2, 3), (r, h / 2 - .012, 3), (r, -h / 2 + .012, 3), (r * .97, -h / 2, 3), (r * .7, -h / 2, 0), (r * .66, -h / 2, 1), (r * .52, -h / 2, 0), (r * .5, -h / 2 + .008, 2), (0, -h / 2 + .008, 2)]; v, f, m = [], [], []
    for x, z, _ in prof: v += [(x * math.cos(i * TAU / n), x * math.sin(i * TAU / n), z) for i in range(n)]
    for j in range(len(prof) - 1):
        for i in range(n): k = max(prof[j][2], prof[j + 1][2]) if 3 in (prof[j][2], prof[j + 1][2]) else prof[j][2]; f.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n)); m.append((1 if i % 12 < 4 else 0) if k == 3 else k)
    me = D.meshes.new("chip"); me.from_pydata(v, [], f); [me.materials.append(x) for x in (a, b, g)]
    for p in me.polygons: p.material_index = m[p.index]
    me.update(); return me
CHIPS = [chip("#1b2a5e"), chip("#151317"), chip("#c3122c"), chip("#1f6b46")]
def chips(n, kind=lambda i: i): r = [link(D.objects.new("chip", CHIPS[kind(i) % 4])) for i in range(n)]; [setattr(o, "rotation_mode", "QUATERNION") for o in r]; return r
stacks = [(x, y, chips(k, lambda i, c=c: c)) for x, y, k, c in [(-2.05, -.55, 9, 0), (-1.55, .15, 7, 1), (-2.0, .95, 8, 2), (-1.1, -.6, 5, 3), (-1.05, .85, 6, 0)]]; spill = chips(22, lambda i: i // 6); roller = chips(1, lambda i: 2)[0]; others = [(x, y, chips(k, lambda i, c=c: c)) for x, y, k, c in [(2.3, -.7, 8, 1), (1.7, .1, 6, 3), (2.2, .95, 9, 2)]]; posts = [(x, y, chips(k, lambda i, c=c: c)) for x, y, k, c in [(-1.25, -1.5, 9, 0), (1.3, -1.2, 11, 2), (-1.9, .3, 6, 1), (1.95, .8, 7, 3)]]

# ------------------------------------------------------------------------------------------------ the players
def plastic(n, c, rough=.22, coat=.6): return mat(n, c, rough, coat=coat)
def player(): o = empty(); o.rotation_mode = "QUATERNION"; return o
black = plastic("black", "#0b0a0c", .12, 1.)
def make_duck(g):
    y, o, w = plastic("y", "#ffb800", .2, .8), plastic("o", "#f2561c", .3, .5), plastic("w", "#ffffff")
    ball((-.1, 0, .85), 1.1, y, (1.2, .95, .76), parent=g); ball((.62, 0, 1.98), .7, y, parent=g); t = lathe([(.62, 0), (.4, .35), (.14, .72), (0, .8)], y, (-1.05, 0, 1.05), (0, -.95, 0), n=40, parent=g); t.scale.y = .8; cyl((.45, 0, 1.45), .5, .5, y, (0, .3, 0), bevel=.2, parent=g)
    ball((1.32, 0, 1.92), .3, o, (1.15, 1.05, .34), (0, .12, 0), parent=g); jaw = ball((1.28, 0, 1.8), .25, o, (1.0, .95, .3), (0, .35, 0), parent=g); eyes = []
    for s in (-1, 1): e = empty((1.13, s * .32, 2.2)); e.parent = g; ball((0, 0, 0), .15, w, (.6, 1, 1.15), parent=e); ball((.075, s * .02, .0), .075, black, (.6, 1, 1.15), parent=e); ball((.12, s * .0, .05), .022, w, parent=e); eyes.append(e); ball((-.25, s * .92, 1.0), .62, y, (1.1, .32, .62), (0, -.25, 0), parent=g)
    for s in (-1, 1): lathe([(.05, 0), (.17, .3), (0, .31)], black, (1.0, 0, 1.27), (pi / 2 * -s, 0, 0), n=32, parent=g)
    ball((1.03, 0, 1.27), .075, black, parent=g); sh = empty(); sh.rotation_mode = "QUATERNION"; sh.parent = g; glass = mat("lens", "#050506", .04, coat=1.)
    for s in (-1, 1): box((1.33, s * .3, 2.19), (.07, .46, .32), glass, (0, .08, s * .22), bevel=.09, seg=6, parent=sh); box((1.35, s * .33, 2.335), (.09, .56, .075), black, (s * .1, .08, s * .22), bevel=.03, parent=sh); tube([(1.3, s * .58, 2.32), (1.0, s * .69, 2.31), (.6, s * .73, 2.27)], .03, black, parent=sh)
    box((1.37, 0, 2.3), (.06, .16, .06), black, bevel=.02, parent=sh); return jaw, eyes, sh
def make_pig(g):
    p, green, gold = plastic("p", "#f0709c", .16, 1.), mat("visor", "#1f9d57", .08, coat=1., trans=.6), brass
    ball((0, 0, 1.2), 1.1, p, (1.22, .95, .92), parent=g); ball((1.12, 0, 1.38), .62, p, (.95, .95, .95), parent=g); cyl((1.68, 0, 1.3), .29, .3, p, (0, pi / 2, 0), bevel=.09, parent=g)
    for s in (-1, 1): ball((1.845, s * .1, 1.32), .05, black, (.4, 1, 1.5), parent=g); ball((1.6, s * .27, 1.6), .085, black, parent=g); o = lathe([(.26, 0), (.2, .22), (.06, .42), (0, .45)], p, (.85, s * .42, 1.82), (s * -.5, .1, 0), n=24, parent=g); o.scale.y = .45
    for x in (-.68, .68):
        for y in (-.5, .5): cyl((x, y, .28), .24, .6, p, bevel=.08, parent=g)
    n = 40; vv, ff = [], []
    for r, z in ((.6, 0), (1.12, -.12)): vv += [(r * math.cos(a), r * .95 * math.sin(a), z) for a in [mix(-1.15, 1.15, i / n) for i in range(n + 1)]]
    ff = [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)]; o = mesh(vv, ff, green, parent=g); o.location = (.98, 0, 1.86); o.rotation_euler = (0, .12, 0); m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = .025
    tube([(1.0 + .6 * math.cos(i * TAU / 40), .58 * math.sin(i * TAU / 40), 1.87 - .07 * math.cos(i * TAU / 40)) for i in range(40)], .05, black, cyclic=True, parent=g); box((0, 0, 2.195), (.72, .1, .05), black, bevel=.02, parent=g)
duck, pig = player(), player(); jaw, eyes, shades = make_duck(duck); make_pig(pig); K = .72
def tree(o): return [o] + [c for x in o.children for c in tree(x)]
DUCK, PIG = tree(duck), tree(pig); cam = camera((0, -9, 4), (0, 0, 0), 50, 8); cam.rotation_mode = "QUATERNION"
GROUPS = dict(deck=[c.ob for c in deck], hand=[c.ob for c in (chat, logo, rust)], csv=[csv.ob], stacks=[o for s in stacks for o in s[2]], others=[o for s in others for o in s[2]], posts=[o for s in posts for o in s[2]], spill=spill + [roller], duck=DUCK, pig=PIG, lamp=lamp); MOVE = [c.ob for c in deck] + GROUPS["hand"] + GROUPS["csv"] + GROUPS["stacks"] + GROUPS["spill"] + [duck, pig, shades, cam]
def show(*names): on = {id(o) for n in names for o in GROUPS[n]}; [setattr(o, "hide_render", id(o) not in on) for g in GROUPS.values() for o in g]
def put(o, m): o.location, o.rotation_quaternion, o.scale = m.decompose()
def look(at, to, lens=50, f=8., focus=None): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus or to) - at).length
def over(x, y, d, lens=60, turn=0): cam.location = (x, y, d); cam.rotation_quaternion = Matrix.Rotation(turn, 3, "Z").to_quaternion(); cam.data.lens = lens; cam.data.dof.aperture_fstop = 16; cam.data.dof.focus_distance = d
def heap(m, first=0, last=N): [put(deck[j].ob, m @ At((rnd(j) - .5) * .02, (rnd(j + 50) - .5) * .02, T * (j - first + .5))) for j in range(first, last)]
def pile(group, m=Matrix(), lean=0): [put(o, m @ At(x + lean * .012 * i * i + (rnd(i + x) - .5) * .03, y + (rnd(i + y + 9) - .5) * .03, .1 * i + .052) @ Ry(lean * .1) @ Rz(rnd(i) * 6)) for x, y, s in group for i, o in enumerate(s)]
def sit(m=0., lean=0., turn=0., slip=0., wide=1., gape=0.): put(duck, At(-3.55 + m, .2) @ Rz(turn) @ Ry(lean) @ Matrix.Scale(K, 4)); put(shades, At(0, 0, -slip)); [setattr(e, "scale", (1, wide, wide)) for e in eyes]; jaw.location.z = 1.8 - gape
def light(at=None, to=None, power=0, key=620, back_=260, aside=0.): key_.data.energy = key; key_.location = (0, .3 + aside, 5.2); key_.rotation_euler = (V((0, 0, 0)) - V(key_.location)).to_track_quat("-Z", "Y").to_euler(); rim_.data.energy = back_; face_.data.energy = power; at and (setattr(face_, "location", at), setattr(face_, "rotation_euler", (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()))

# ------------------------------------------------------------------------------------------------ the shots: (from beat, function of the beat)
def riffle(b):
    show("deck"); light((-2, -3, 3), (0, 0, .4), 160); half = N // 2; close = soft((b - 2.45) / .45)
    for j in range(N):
        side, i = j % 2, j // 2; k = soft((b - .25 - j * .047) / .24); held = 1 - k; a, z = i * T, j * T
        def fn(x, y, h, side=side, i=i, held=held): s = y / L + .5; return (x, y - held * .3 * s ** 2, h + mix(mix(a, z, s), z, close) + held * (.98 + .006 * i) * s ** 2.3)
        deck[j].bend(fn); put(deck[j].ob, At((1 if side else -1) * mix(.62, 0, close), 0, T / 2) @ Rz(pi / 2 if side else -pi / 2))
    look((.5 - .25 * b, -3.3 + .12 * b, .75), (0, 0, .42), 48, 3.2, (0, -.4, .3))
def cut(b):
    show("deck"); light((2, -3, 3), (0, 0, .4), 88, 338, 144); half = N // 2; p, q = soft((b - 3.05) / .55), soft((b - 3.75) / .55); home = Rz(.35)
    heap(home @ At(0, 0, q * half * T + math.sin(pi * q) * .5) @ Rz(-pi * q), 0, half); heap(home @ At(1.25 * math.sin(pi * clamp((b - 3.05) / 1.25)), 0, mix(half * T, 0, p) + math.sin(pi * p) * .75) @ Rz(pi * p) @ Ry(math.sin(pi * p) * .5), half, N)
    hop = math.sin(pi * clamp((b - 4.4) / .4)) * .12
    if hop: [setattr(c.ob, "location", c.ob.location + V((0, 0, hop * (1 + .6 * j / N)))) for j, c in enumerate(deck)]
    look((1.2 - .5 * (b - 3), -4.1, 1.9), (.15, 0, .35), 52, 4.5)
def ribbon(b):
    show("deck"); light((0, -3, 4), (0, 0, 0), 160); p, q = out((b - 5) / .75), into((b - 7.1) / .85); front = (b - 5.95) / .95 * 1.3
    for j in range(N):
        s = j / (N - 1); x = -2.9 + 5.8 * max(min(s, p), q); r = (x + 2.9) / 5.8; a = pi * soft((front - s) / .24); z = .07 + abs(math.sin(a)) * .5 + T * (N - j if s > p else 0) * .9 + T * (j if q > s else 0)
        put(deck[j].ob, At(x, -.35 + .7 * (1 - (2 * r - 1) ** 2), z) @ Rz(.32 * (1 - 2 * r)) @ Ry(a + .1))
    look((.3 - .1 * (b - 5), -4.4, 4.6), (0, .1, 0), 40, 9)
def wide(b):
    show("deck", "duck", "pig", "stacks", "others", "lamp"); light((0, -5, 4), (0, 0, .8), 260, 1100, 420); heap(At(0, .8) @ Rz(.2), 0, N - 1); pile(stacks); pile(others); sit(); put(pig, At(3.55, .2) @ Rz(pi) @ Matrix.Scale(K, 4)); p = out((b - 8.7) / .7); put(deck[-1].ob, At(mix(0, -2.75, p), mix(.8, -.6, p), .02 + (1 - p) * N * T + math.sin(pi * p) * .25) @ Rz(p * 7))
    look((.35 - .2 * (b - 8), -9.6 + .7 * (b - 8), 3.1 - .15 * (b - 8)), (0, .1, 1.2), 36, 9)
def deal(b):
    show("deck"); light(None, None, 0, 1300, 200, 3.6); heap(At(0, 30))
    for i in range(3): p = out((b - 9.72 - i) / .55); put(deck[i].ob, At(mix(5, -1.25 + 1.25 * i, p), mix(3.4, (rnd(i) - .5) * .12, p), .02 + (1 - p) * 1.2) @ Rz((1 - p) * -8 + (rnd(i + 3) - .5) * .14))
    d = mix(1.25, 0, soft((b - 9.8) / 2.6)); over(-1.25 * clamp(1 - (b - 10.6) / 1.6) if b < 12.2 else 0, 0, 8.2 - .18 * (b - 10), 60)
def stare(b):
    show("duck", "stacks", "lamp"); pile(stacks); sit(); light((-1.4, -1.2, 3.2), (-3.1, .2, 1.4), 130, 330, 420); look((.1 - .25 * (b - 13), -1.3, 1.42), (-3.1, .15, 1.36), 62, 3.5, (-2.65, 0, 1.5))
def rival(b):
    show("pig", "others", "lamp"); pile(others); put(pig, At(3.55, .2) @ Rz(pi + .5 * (1 - soft((b - 14.1) / .3)) - .2) @ Matrix.Scale(K, 4)); light((1.2, -1.4, 3.2), (3.0, .2, 1.1), 130, 330, 420); look((.0 + .25 * (b - 14), -1.35, 1.2), (2.62, .05, 1.02), 58, 3.5, (2.45, 0, 1.0))
def hand(b):
    show("hand", "stacks", "duck", "lamp"); pile(stacks); sit(); light((-.6, -4.8, 3.2), (-.4, -2.2, .9), 270, 420, 300); T0 = (14.85, 17, 19); n = sum(soft((b - t) / .45) for t in T0)
    for i, (c, t) in enumerate(zip((chat, logo, rust), T0)):
        up = out((b - t) / .6); a = (i - (max(1, n) - 1) / 2) * .36; stand = At(-.4, -2.2 - .03 * i, -.95) @ Ry(a) @ At(0, 0, 1.95) @ Rx(pi / 2 - .1) @ Ry(pi); flat = At(-.4 + .9 * i, -1.5, .03) @ Rz(.3); q = flat.to_quaternion().slerp(stand.to_quaternion(), up); put(c.ob, Matrix.Translation(flat.translation.lerp(stand.translation, up) + V((0, -.3 * math.sin(pi * up), .35 * math.sin(pi * up)))) @ q.to_matrix().to_4x4()); c.ob.hide_render = b < t
    look((-.4 + .02 * (b - 15), -6.3 + .06 * (b - 15), 1.25), (-.4, -2.2, 1.0), mix(60, 45, soft((b - 17) / 2.6)), 2.8, (-.4, -2.25, 1))
def smile(b):
    show("duck", "stacks", "lamp"); pile(stacks); s = back((b - 21.9) / .3) if b > 21.9 else 0; sit(lean=.1 * soft((b - 21.2) / .5), slip=.15 * s, turn=-.12 * soft((b - 21.2) / .5)); light((-1.2 - .8 * (b - 21), -1.6, 2.6), (-3.0, .2, 1.45), 150, 300, 420); look((-.65 - .1 * (b - 21), -1.2, 1.4), (-3.0, .12, 1.42), 62, 3.5, (-2.55, 0, 1.5))
def slam(b):
    show("hand", "stacks"); pile(stacks); light((-1, -3.5, 3), (-.6, -1.6, 0), 170); p = into((b - 23) / .28)
    for i, c in enumerate((chat, logo, rust)): put(c.ob, At(-.6 + .16 * (i - 1), -1.6 + .05 * i, .012 + T * 1.3 * i + 1.7 * (1 - p) + .05 * math.sin(pi * clamp((b - 23.28) / .22)) * i) @ Rz(.16 * (i - 1) + (1 - p) * .7) @ Ry((1 - p) * -.9))
    look((-.1, -4.6, 1.15), (-.7, -1.5, .3), 50, 4.5)
def push(b):
    show("duck", "stacks", "lamp"); p = soft((b - 24.45) / 1.6); v = math.sin(pi * clamp((b - 24.45) / 1.6)); pile(stacks, At(1.75 * p), lean=-v); sit(1.75 * p, .16 * v + .05); light((.4, -3.6, 3.2), (-1.8, 0, .6), 150, 520, 380); look((.9 + .12 * (b - 24), -5.1, 1.15), (-1.15 + .55 * p, 0, .78), 42, 5, (-1.2, -.6, .6))
def fall(b):
    show("spill", "lamp"); light((0, -4, 2.8), (0, 0, .2), 190, 520, 420)
    for i, o in enumerate(spill):
        t = clamp((b - 26.75 - i * .035) / .8); e = 1 - (1 - t) ** 2.2; x = 1.95 - i * .185; z = .1 * i + .06; y = (rnd(i) - .5) * .3
        put(o, At(mix(-2.6, x, e), y * e, mix(z, .2, e) + math.sin(pi * e) * .25) @ Ry(mix(0, .42, e) + (1 - e) * e * 6) @ Rz(rnd(i) * 6))
    r = (b - 26.8); x = -2.5 + 2.35 * out(r / 2.4) * 1.25; wob = max(0, b - 28.1); put(roller, At(x, -1.35, .42 * math.cos(.5 * min(1, wob)) + .02) @ Rz(.25 * wob) @ Rx(pi / 2 + .5 * min(1, wob) ** 1.5) @ Rz(-(x + 2.5) / .42)); look((.15, -5.3, .62), (-.1, 0, .42), 46, 4, (0, -.9, .4))
def approach(b): show("csv", "posts", "lamp"); light((0, -2.4, 3), (0, .2, 0), 140, 760, 420); pile(posts); put(csv.ob, At(0, .2, .012)); p = soft((b - 28.8) / 2.6); look((.25 * (1 - p), mix(-3.95, -2.45, p), mix(.3, 1.0, p)), (0, .2, .1), 34, 5, (0, .0, 0))
def turn(b):
    show("csv"); light(None, None, 0, 1300, 200, 3.6); p = clamp((b - 32.35) / .75); e = soft(p); shake = .03 * math.exp(-9 * max(0, b - 33.1)) * math.sin((b - 33.1) * 40) if b > 33.1 else 0; put(csv.ob, At(0, 0, .012 + 1.1 * math.sin(pi * e)) @ Ry(pi * e)); over(shake, 0, mix(4.6, 4.15, soft((b - 31) / 4)), 52)
def gasp(b):
    show("duck", "lamp"); t = max(0, b - 35.35); fall_ = min(1.02, 2.6 * t * t); sit(1.75, -.1 * out(t / .4), 0, 0, 1 + .45 * back(t / .3) if t else 1, .07 * out(t / .3)); bounce = .12 * abs(math.sin((t - .6) * 5)) * math.exp(-3 * (t - .6)) if t > .6 else 0
    put(shades, At(.3 * min(1, t * 2), 0, -fall_ * 1.93 + bounce) @ At(1.33, 0, 2.2) @ Ry(-.22 * min(1, t * 2) + .5 * math.sin(pi * clamp(t / .6))) @ At(-1.33, 0, -2.2)); light((.9, -1.3, 3), (-1.3, .2, 1.3), 170, 330, 420); look((1.75 - .1 * (b - 35), -1.45, 1.35), (-1.25, .1, 1.08), 36, 5, (-.85, 0, 1.4))
def title(b): show("csv"); light(None, None, 0, 1500, 200, 3.6); p = soft((b - 36.95) / .7); put(csv.ob, At(mix(0, .06, p), 0, .012 + .5 * math.sin(pi * p)) @ Rz(TAU * p) @ Ry(pi)); over(0, mix(0, -.55, p), mix(4.15, 9.4, p), 52)
SHOTS = [(0, riffle), (3, cut), (5, ribbon), (8, wide), (10, deal), (13, stare), (14, rival), (15, hand), (21, smile), (23, slam), (24, push), (27, fall), (29, approach), (31, turn), (35, gasp), (37, title)]
def scene(k):   # the state now and one picture later, so that quick things blur
    b = k / PER; fn = [f for a, f in SHOTS if b >= a - 1e-6][-1]
    if fn is not riffle: [c.bend() for c in deck]
    last = {}
    for d in (1, 0):
        fn(b + d / PER)
        for o in MOVE:
            q = o.rotation_quaternion
            if d == 0 and o in last and q.dot(last[o]) < 0: o.rotation_quaternion = -q
            last[o] = o.rotation_quaternion.copy()
            for p in ("location", "rotation_quaternion", "scale"): o.keyframe_insert(p, frame=1 + d)
    for o in MOVE: linear(o)
    S.frame_set(1); S.render.motion_blur_position = "START"
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 1280)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.render.threads_mode = "FIXED" if os.environ.get("THREADS") else "AUTO"; S.render.threads = int(os.environ.get("THREADS", 4)); S.cycles.samples = int(os.environ.get("SPP", 40)); kind = os.environ.get("KIND", "WEBP"); S.render.image_settings.file_format = kind; S.render.image_settings.quality = 90; ext = {"WEBP": "webp", "JPEG": "jpg", "PNG": "png"}[kind]; step = int(os.environ.get("STEP", 1))
    todo = [int(a) if "b" not in a else round(float(a.strip("b")) * PER) for a in sys.argv[1:]] or range(0, LAST, step)
    for k in todo:
        p = f"{OUTD}/{k:03d}.{ext}"
        if os.path.exists(p) and len(sys.argv) < 2: continue
        t = time.time(); scene(k); S.render.filepath = p; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
