# Quietly: twelve things on a desk that do the small jobs at night.   python main.py [picture or bar ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER, END = 27, 39; LAST = END * PER                   # a bar of the waltz is 27 pictures, at 30 a second. Everything looks to -y, z is up, the desk's top is 0
S = fresh(); S.render.use_motion_blur = False; S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = .15; world("#ffffff", 1.); BG = S.world.node_tree.nodes["Background"]
def out(x): return 1 - (1 - clamp(x)) ** 3
def into(x): return clamp(x) ** 2.4
def back(x, k=1.7): x = clamp(x) - 1; return 1 + (k + 1) * x ** 3 + k * x ** 2
def bump(x): return math.sin(pi * clamp(x))
def hop(x): return abs(math.sin(pi * x))
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))
def Size(x, y=None, z=None): return Matrix.Diagonal(V((x, x if y is None else y, x if z is None else z, 1)))
def put(o, m): o.matrix_basis = m
AWAY = At(0, 0, -60)

# ------------------------------------------------------------------------------------------------ colours
C_ = dict(mug="#e2432d", stapler="#2456d6", tape="#1f9a6c", calc="#f3e4c4", scissors="#e8453c", pencil="#ffb81f", duck="#ffd21f", punch="#7a4fd0", cactus="#3f9d57", lamp="#ff8a3c", rubber="#ff8fa8", clock="#35b3a6")
wall_m = mat("wall", "#3d6f8c", .95); desk_m = mat("desk", "#8a4a26", .62, coat=.0, color2="#6b3519", scale=1.6, stretch=(1, 7, 1)); eye_m = mat("eye", "#ffffff", .25, coat=1., glow=.01); black = mat("black", "#14121c", .3, coat=.6); steel = mat("steel", "#c9ced6", .25, metal=1.); cream = mat("cream", "#fff3da", .6); dark = mat("dark", "#2a2733", .5); white = mat("white", "#fffaf0", .6)
M = {k: mat(k, v, .38, coat=.35) for k, v in C_.items()}; M["cactus"] = mat("cactus", C_["cactus"], .7); M["rubber"] = mat("rubber", C_["rubber"], .75); clay = mat("clay", "#c8623a", .8); orange = mat("orange", "#ff7a1f", .4, coat=.3); wood = mat("wood", "#e9bd86", .7); pinkm = mat("pinkm", "#ff7f9e", .6); blue2 = mat("blue2", "#4a8fe8", .75); shade = mat("shade", "#ff9b4a", .5, glow=.01); coffee = mat("coffee", "#4a2412", .15, coat=1.); keys = mat("keys", "#3c3a47", .5); shell = mat("shell", "#d9dde4", .35, metal=.4)
def glow(m, v): m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v
def picture(name, rough=.7, shine=0.):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{name}.jpg"); n.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .2
    if shine: n.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = shine
    return m
def sheet(w, h, m, u0=0., u1=1., parent=None):         # a picture that stands and looks to -y, its foot at 0
    o = mesh([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], m, smooth=False, parent=parent); uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((u0, 0), (u1, 0), (u1, 1), (u0, 1)))]; return o

# ------------------------------------------------------------------------------------------------ the desk, the wall, the window, the list
WALL = 2.7; desk = box((0, .1, -.2), (24, 5.2, .4), desk_m, bevel=.06); box((0, .2, -2.4), (23.6, 4.8, 4), mat("front", "#4a2413", .85), bevel=.04); wall = mesh([(-30, WALL, -8), (30, WALL, -8), (30, WALL, 16), (-30, WALL, 16)], [(0, 1, 2, 3)], wall_m, smooth=False)
WX, WZ, WW, WH = -5.1, 1.75, 3.3, 3.5; [box((WX + x, WALL - .1, WZ + z), (w, .22, h), cream, bevel=.03) for x, z, w, h in ((0, -.1, WW + .5, .2), (0, WH + .1, WW + .5, .2), (-WW / 2 - .1, WH / 2, .19, WH + .1), (WW / 2 + .1, WH / 2, .19, WH + .1), (0, WH / 2, .1, WH), (0, WH / 2, WW, .1))]; box((WX, WALL - .22, WZ - .22), (WW + .8, .5, .12), cream, bevel=.03)
SKY = {k: sheet(WW, WH, picture(k, .9, s)) for k, s in (("evening", .9), ("night", .55), ("morning", 1.1))}
LX, LZ, LW, LH = 1.05, 1.95, 2.55, 3.4; board = box((LX, WALL - .035, LZ + LH / 2), (LW + .06, .05, LH + .06), cream, bevel=.01); pins = [ball((LX + x, WALL - .1, LZ + LH - .12), .075, M["scissors"]) for x in (0,)]; LIST = [sheet(LW, LH, picture(f"list{i}")) for i in range(9)]
cup = lathe([(0, .02), (.36, 0), (.4, .06), (.42, .95), (.37, .95), (.35, .08), (0, .08)], mat("cup", "#f0e2cc", .5), n=48)

# ------------------------------------------------------------------------------------------------ the twelve. Each has a body, eyes that look, lids that close
class Toy:
    def __init__(self, r, at, skin, on=None, wide=1.):
        self.g = empty(); self.r = r; self.on = on; self.at = at; self.eyes, self.pupils, self.lids = [], [], []; self.skin = skin
    def see(self):
        r = self.r; n, k = 40, 12; q = [(r * 1.07 * math.cos(a) * math.cos(b), r * 1.07 * math.cos(a) * math.sin(b), r * 1.07 * math.sin(a)) for a in [pi / 2 * j / k for j in range(k + 1)] for b in [TAU * i / n for i in range(n)]]
        for i in range(2):
            e = empty(); e.parent = self.on[i] if self.on else self.g; ball((0, 0, 0), r, eye_m, parent=e); p = empty(); p.parent = e; ball((0, -r * .74, 0), r * .52, black, (1, .55, 1), parent=p); ball((-r * .17, -r * 1.0, r * .2), r * .13, eye_m, (1, .5, 1), parent=p); l = empty(); l.parent = e
            mesh(q, [(j * n + i_, j * n + (i_ + 1) % n, (j + 1) * n + (i_ + 1) % n, (j + 1) * n + i_) for j in range(k) for i_ in range(n)], self.skin, parent=l); self.eyes.append(e); self.pupils.append(p); self.lids.append(l)
        return self
    def pose(self, m, squash=0., lean=0., side=0., look=(0, 0), lid=.12, wide=1., turn=0.):
        z = 1 - squash; q = z ** -.5; put(self.g, m @ Rz(turn) @ Rx(-lean) @ Ry(side) @ Size(q, q, z))
        for i in range(2): put(self.eyes[i], At(*self.at[i]) @ Size(max(.001, wide * clamp((1 - lid) / .12))) if lid < .999 else AWAY); put(self.pupils[i], Rz(look[0]) @ Rx(-look[1])); put(self.lids[i], Rx(mix(-1.05, pi / 2 + .12, lid)))
T = {}
t = T["mug"] = Toy(.15, [(-.17, -.47, .68), (.17, -.47, .68)], M["mug"]); lathe([(0, 0), (.44, 0), (.5, .06), (.52, .3), (.52, 1.08), (.46, 1.08), (.46, .85), (0, .85)], M["mug"], parent=t.g, n=64); lathe([(0, .9), (.455, .9)], coffee, parent=t.g, n=48); tube([(.5, 0, .85), (.78, 0, .88), (.9, 0, .56), (.78, 0, .26), (.5, 0, .28)], .075, M["mug"], parent=t.g); t.see()
t = T["stapler"] = Toy(.15, [(-.15, -.62, .3), (.15, -.62, .3)], M["stapler"]); box((0, 0, .06), (.46, 1.9, .12), dark, bevel=.05, parent=t.g); jaw = t.jaw = empty(); jaw.parent = t.g; box((0, -.86, .1), (.42, 1.86, .26), M["stapler"], bevel=.11, seg=5, parent=jaw); box((0, -.86, -.06), (.3, 1.7, .08), steel, bevel=.01, parent=jaw); box((0, 0, .2), (.38, .3, .32), M["stapler"], bevel=.08, parent=t.g).location = (0, .78, .2); box((0, -.84, .125), (.26, .12, .03), steel, bevel=.01, parent=t.g); t.on = [jaw, jaw]; t.at = [(-.13, -1.32, .27), (.13, -1.32, .27)]; t.see()
t = T["tape"] = Toy(.16, [(-.17, -.66, .56), (.17, -.66, .56)], M["tape"]); prof = [(-.95, 0), (.75, 0), (.85, .5), (.62, .62), (.1, .45), (-.4, .42), (-.62, .62), (-.95, .55)]; mesh([(x, y, z) for x in (-.36, .36) for y, z in prof], [tuple(range(8))[::-1], tuple(range(8, 16))] + [(i, (i + 1) % 8, (i + 1) % 8 + 8, i + 8) for i in range(8)], M["tape"], bevel=.07, parent=t.g); w_ = lathe([(.24, -.14), (.52, -.14), (.52, .14), (.24, .14), (.24, -.14)], mat("roll", "#f4dfa8", .3, coat=.6), (0, .12, .72), (0, pi / 2, 0), n=56, parent=t.g); cyl((0, .12, .72), .23, .4, white, (0, pi / 2, 0), parent=t.g); box((0, -.93, .58), (.5, .05, .1), steel, bevel=0, parent=t.g); t.see()
t = T["calc"] = Toy(.17, [(-.27, -.1, 1.72), (.27, -.1, 1.72)], M["calc"]); box((0, 0, .85), (1.2, .26, 1.7), M["calc"], bevel=.09, seg=4, parent=t.g); NUM = []
for i in range(5): o = sheet(.96, .36, picture(f"num{i}", .4, .25)); o.parent = t.g; NUM.append(o)
KEY = [];
for i in range(16): o = box((0, 0, 0), (.2, .09, .17), orange if i % 4 == 3 else keys, bevel=.035, parent=t.g); KEY.append((o, (-.36 + .24 * (i % 4), -.14, .9 - .22 * (i // 4))))
t.see()
t = T["scissors"] = Toy(.17, [(0, -.05, 0), (0, -.05, 0)], M["scissors"]); t.half = []
for s in (-1, 1):
    h = empty(); h.parent = t.g; mesh([(x, y + .035 * s, z) for y in (-.03, .03) for x, z in ((-s * .13, .1), (s * .02, -1.25), (s * .1, -1.0), (s * .13, .1))], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], steel, bevel=.012, parent=h); tube([(s * .0, .035 * s, .05), (s * .12, 0, .28), (s * .2, 0, .42)], .085, M["scissors"], parent=h); tube([(s * .3 + .25 * math.cos(a), 0, .68 + .29 * math.sin(a)) for a in [TAU * i / 24 for i in range(24)]], .075, M["scissors"], cyclic=True, parent=h); t.half.append(h)
cyl((0, 0, 0), .06, .2, steel, (pi / 2, 0, 0), bevel=.01, parent=t.g); t.on = t.half; t.at = [(-.3, -.03, .68), (.3, -.03, .68)]; t.see()
t = T["pencil"] = Toy(.12, [(-.12, -.15, 1.55), (.12, -.15, 1.55)], M["pencil"]); lathe([(0, 0), (.045, .13)], black, n=6, parent=t.g, smooth=False); lathe([(.045, .13), (.18, .5)], wood, n=6, parent=t.g, smooth=False); lathe([(.18, .5), (.18, 1.95)], M["pencil"], n=6, parent=t.g, smooth=False); lathe([(.185, 1.95), (.185, 2.12)], steel, n=32, parent=t.g); lathe([(.175, 2.12), (.175, 2.32), (.12, 2.4), (0, 2.41)], pinkm, n=32, parent=t.g); t.see()
t = T["duck"] = Toy(.125, [(-.15, -.62, 1.03), (.15, -.62, 1.03)], M["duck"]); ball((0, .05, .4), .52, M["duck"], (.92, 1.12, .78), parent=t.g); ball((0, -.3, .98), .37, M["duck"], parent=t.g); ball((0, -.68, .86), .16, orange, (1.15, 1.0, .42), parent=t.g); tube([(0, .5, .5), (0, .66, .66), (0, .72, .86)], .15, M["duck"], radii=[1.2, .8, .15], parent=t.g); [ball((s * .45, .1, .45), .26, M["duck"], (.35, 1.2, .75), (0, 0, s * .12), parent=t.g) for s in (-1, 1)]; t.see()
t = T["punch"] = Toy(.17, [(0, 0, 0), (0, 0, 0)], M["punch"]); box((0, 0, .09), (1.15, .95, .18), dark, bevel=.05, parent=t.g); box((0, .3, .32), (1.0, .3, .36), M["punch"], bevel=.07, parent=t.g); jaw = t.jaw = empty(); jaw.parent = t.g; box((0, -.52, .06), (1.1, 1.15, .2), M["punch"], bevel=.09, seg=4, parent=jaw); [cyl((s * .33, -.3, -.12), .07, .24, steel, parent=jaw) for s in (-1, 1)]; t.on = [jaw, jaw]; t.at = [(-.22, -.78, .24), (.22, -.78, .24)]; t.see()
t = T["cactus"] = Toy(.14, [(-.17, -.33, 1.3), (.17, -.33, 1.3)], M["cactus"]); lathe([(0, 0), (.36, 0), (.46, .5), (.52, .5), (.52, .66), (.44, .66), (.42, .58), (0, .58)], clay, n=48, parent=t.g); R = .38; lathe([(R * .8, .55), (R, .8), (R, 1.45)] + [(R * math.cos(a), 1.45 + R * math.sin(a)) for a in [pi / 2 * i / 8 for i in range(1, 9)]], M["cactus"], n=48, parent=t.g); tube([(.3, 0, 1.0), (.62, 0, 1.0), (.66, 0, 1.2), (.66, 0, 1.45)], .13, M["cactus"], parent=t.g); ball((.66, 0, 1.45), .13, M["cactus"], parent=t.g); tube([(-.3, 0, 1.2), (-.58, 0, 1.2), (-.6, 0, 1.4), (-.6, 0, 1.55)], .11, M["cactus"], parent=t.g); ball((-.6, 0, 1.55), .11, M["cactus"], parent=t.g); [ball((.08 * math.cos(a), .08 * math.sin(a), 1.87), .07, pinkm, parent=t.g) for a in [TAU * i / 5 for i in range(5)]]; ball((0, 0, 1.9), .05, M["duck"], parent=t.g)
for i in range(34):
    a, z = i * 2.4, .75 + .031 * i; r = R if z < 1.45 else max(.001, R * R - (z - 1.45) ** 2) ** .5
    if not (abs(z - 1.3) < .22 and math.sin(a) < -.55): lathe([(.011, 0), (.002, .1)], cream, (r * math.cos(a), r * math.sin(a), z), (0, pi / 2, a), n=5, parent=t.g)
t.see()
t = T["lamp"] = Toy(.15, [(-.17, -.24, .85), (.17, -.24, .85)], M["lamp"]); lathe([(0, 0), (.62, 0), (.64, .08), (.5, .16), (.26, .34), (.22, .7), (.2, 1.5)], M["lamp"], n=64, parent=t.g); lathe([(1.0, 1.42), (.98, 1.62), (.8, 1.95), (.45, 2.18), (0, 2.26)], shade, n=72, parent=t.g); lathe([(.96, 1.44), (.93, 1.6), (.76, 1.9), (.42, 2.1), (0, 2.18)], shade, n=72, parent=t.g); tube([(.42, -.2, 1.75), (.42, -.2, 1.0)], .014, cream, parent=t.g); ball((.42, -.2, .98), .05, cream, parent=t.g); t.see()
t = T["rubber"] = Toy(.13, [(-.2, -.22, .46), (.2, -.22, .46)], M["rubber"]); box((-.22, 0, .22), (.66, .52, .44), M["rubber"], bevel=.07, seg=4, parent=t.g); box((.33, 0, .22), (.46, .5, .42), blue2, bevel=.07, seg=4, parent=t.g); t.see()
t = T["clock"] = Toy(.17, [(-.24, -.24, 1.12), (.24, -.24, 1.12)], M["clock"]); cyl((0, 0, .95), .8, .36, M["clock"], (pi / 2, 0, 0), bevel=.06, parent=t.g); f_ = sheet(1.36, 1.36, picture("face"), parent=t.g); f_.location = (0, -.19, .27); [(ball((s * .5, 0, 1.78), .27, steel, (1, 1, .8), (0, s * .6, 0), parent=t.g), tube([(s * .4, 0, .3), (s * .55, 0, .0)], .06, dark, parent=t.g)) for s in (-1, 1)]; tube([(0, 0, 1.7), (0, 0, 1.98)], .035, dark, parent=t.g); t.ham = ball((0, 0, 2.0), .1, dark, parent=t.g); t.hands = []
for l, w in ((.36, .06), (.55, .045)): h = empty(); h.parent = t.g; box((0, 0, l / 2), (w, .03, l), black, bevel=.008, parent=h); t.hands.append(h)
t.see()
# where they live: x, y, turn
HOME = dict(lamp=(-5.1, .8, .3), tape=(-3.75, -.7, .55), punch=(-2.4, .1, .25), stapler=(-1.15, -.9, .75), pencil=(3.0, 1.1, 0), scissors=(2.7, 1.12, .1), duck=(2.4, -.65, -.25), mug=(.05, -.75, .1), calc=(3.95, .45, -.18), rubber=(1.25, -1.35, -.15), clock=(5.35, .55, -.25), cactus=(6.6, .4, -.35)); CUP = (2.85, 1.12)
def home(n): x, y, a = HOME[n]; return At(x, y, {"pencil": .1, "scissors": 1.33}.get(n, 0)) @ Rz(a) @ (Ry(.1) if n == "pencil" else Ry(-.07) if n == "scissors" else Matrix())

# ------------------------------------------------------------------------------------------------ other things
lap = empty(); box((0, 0, .06), (2.9, 1.9, .12), shell, bevel=.05, parent=lap); scr = empty(); scr.parent = lap; box((0, .05, .96), (2.9, .1, 1.92), shell, bevel=.05, parent=scr); MAIL = []
for i in range(5): o = sheet(2.7, 1.74, picture(f"mail{i}", .4, .8)); o.parent = scr; MAIL.append(o)
LK = [box((-1.17 + .26 * (i % 10), -.45 + .27 * (i // 10) + .02, .14), (.22, .22, .06), keys, bevel=.03, parent=lap) for i in range(40)]
def laptop(m, n=0): put(lap, m); put(scr, At(0, .92, .1) @ Rx(-.16)); [put(o, At(0, -.012, .09) if i == n else AWAY) for i, o in enumerate(MAIL)]
class Paper:                                          # a sheet that stands with a bend, and can turn over to another picture
    def __init__(self, names, w, h): self.g = empty(); self.f = [sheet(w, h, picture(n), parent=self.g) for n in names]; self.b = sheet(w, h, cream, parent=self.g); self.b.matrix_basis = At(0, .012, 0) @ Rz(pi)
    def put(self, m, n=0): put(self.g, m); [put(o, Matrix() if i == n else AWAY) for i, o in enumerate(self.f)]
bill = Paper(["invoice", "paid"], 1.25, 1.61); drafts = [Paper([f"draft{i % 3 + 1}"], 1.1, 1.41) for i in range(3)]; N = 26; old, new = [sheet(5.6 / N, .97, m, i / N, (i + 1) / N) for m in (picture("file0"),) for i in range(N)], [sheet(5.6 / N, .97, m, i / N, (i + 1) / N) for m in (picture("file1"),) for i in range(N)]; card = box((0, 0, 0), (5.7, .06, 1.05), cream, bevel=.02)
short, long_ = box((0, 0, 0), (1.5, .1, .99), M["tape"], bevel=.02), box((0, 0, 0), (4.5, .1, .99), M["scissors"], bevel=.02); shortf, longf = sheet(1.5, .99, picture("short")), sheet(4.5, .99, picture("long"))
bits = [cyl((0, 0, 0), .055, .008, (white, pinkm, M["pencil"], M["clock"])[i % 4], n=12, bevel=0) for i in range(60)]; crumb = [cyl((0, 0, 0), .06, .03, pinkm, n=8, bevel=0) for i in range(40)]; staple = box((0, 0, 0), (.2, .03, .04), steel, bevel=0)
def ring(cut=0): return tube([(.5 * math.cos(a) * 1.0, 0, .34 * math.sin(a)) for a in ([TAU * i / 32 for i in range(32)] if not cut else [pi / 2 + cut * mix(.06, pi - .06, i / 24) for i in range(25)])], .1, steel, cyclic=not cut)
chain = [ring(), ring(), ring(1), ring(-1), ring(), ring()]; band = [box((0, 0, 0), (.3, .27, .27), mat("sticky", "#f4dfa8", .3, coat=.6), bevel=.05) for _ in (0, 1)]
book = box((0, 0, 0), (2.1, 1.5, .6), M['clock'], bevel=.05)
drop = [ball((0, 0, 0), .09, coffee) for _ in range(9)]

# ------------------------------------------------------------------------------------------------ light and camera
moon = area((-5, -5, 9), (0, 0, 0), 2.5, 100, "#7fa6ff"); ceil = area((0, -5, 9), (0, 0, 0), 6, 100, "#ffe2b8"); door = area((14, -3, 3), (0, 0, 1), .8, 1, "#ffdca0"); bulb = D.lights.new("bulb", "POINT"); bulb.color = srgb("#ffb260")[:3]; bulb.shadow_soft_size = .16; bulb_ = link(D.objects.new("bulb", bulb)); torch = area((0, -8, 4), (0, 0, 1), 1.2, 1, "#fff0cc"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=8., focus=None): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus or to) - at).length
def aim(l, at, to): l.location = at; l.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler()
def light(kind, on=1., eye=.01):                       # evening, dark, lamp, morning
    k = dict(evening=("#ffd9a8", .5, 0, 1500, 0), dark=("#31509e", .10, 110, 0, 0), lamp=("#5a68a8", .3, 170, 1000, 1), morning=("#eef0ea", .85, 0, 0, 0))[kind]; BG.inputs[0].default_value = srgb(k[0]); BG.inputs[1].default_value = k[1]; moon.data.color = srgb("#7fa6ff" if kind != "morning" else "#ffdca6")[:3]; moon.data.energy = k[2] if kind != "morning" else 2600; aim(moon, (-7, -7, 9) if kind != "morning" else (-12, -6, 8), (0, 0, 0)); moon.data.size = 2.5 if kind != "morning" else .6; ceil.data.energy = k[3] * (on if k[4] else 1); ceil.data.color = srgb('#ffb066' if k[4] else '#ffe2b8')[:3]; ceil.data.size = .8 if k[4] else 6; aim(ceil, (-6, -7, 6) if k[4] else (0, -5, 9), (0, 0, .5)); bulb.energy = 800 * on if k[4] else 0; glow(shade, 1.0 * on if k[4] else .01); glow(eye_m, eye); door.data.energy = torch.data.energy = 0
    for n, o in SKY.items(): put(o, At(WX, WALL - .04, WZ) if n == {"evening": "evening", "morning": "morning"}.get(kind, "night") else AWAY)
def lampat(m): put(bulb_, m @ At(0, -.5, 1.3))
def tick(n): [put(o, At(LX, WALL - .065, LZ) if i == n else AWAY) for i, o in enumerate(LIST)]
def number(i): [put(o, At(0, -.137, 1.16) if j == i else AWAY) for j, o in enumerate(NUM)]
def press(k=None): [put(o, At(x, y + (.04 if j == k else 0), z)) for j, (o, (x, y, z)) in enumerate(KEY)]
def clockat(h): put(T["clock"].hands[0], At(0, -.21, .95) @ Ry(h / 12 * TAU)); put(T["clock"].hands[1], At(0, -.225, .95) @ Ry(h * TAU))
def snip(a): [put(h, Ry(s * a)) for s, h in zip((-1, 1), T["scissors"].half)]
def jaws(s=0., p=0.): put(T["stapler"].jaw, At(0, .82, .28) @ Rx(-.02 - s)); put(T["punch"].jaw, At(0, .36, .48) @ Rx(-.16 - p))
PROPS = [book, bill.g, card, short, long_, shortf, longf, staple, lap, *old, *new, *[d.g for d in drafts], *bits, *crumb, *chain, *band, *drop]
def clear(h=0., lid=1.):                               # everybody at home, with their eyes shut
    for o in PROPS: put(o, AWAY)
    put(cup, At(*CUP)); snip(.0); jaws(); number(0); press(); clockat(h); put(T["clock"].ham, At(0, 0, 0)); lampat(home("lamp"))
    for n, o in T.items(): o.pose(home(n), lid=lid)
def off(*names): [T[n].pose(AWAY) for n in names]
def only(*names): put(cup, AWAY); off(*[n for n in T if n not in names])
def confetti(t, at, n=60, up=3.2, wide=1.6, first=0):
    for i in range(first, first + n):
        s = t - .25 * rnd(i + 5)
        if s > 0: a = rnd(i) * TAU; r = wide * (.25 + rnd(i + 9)) * s; z = at[2] + up * (.6 + .6 * rnd(i + 20)) * s - 3.6 * s * s; put(bits[i], At(at[0] + r * math.cos(a), at[1] + r * math.sin(a) * .7, max(z, .01)) @ Rz(a) @ (Rx(s * 9 + a) if z > .01 else Matrix()))

# ------------------------------------------------------------------------------------------------ the shots, by the bar
ORDER = ["clock", "cactus", "duck", "mug", "stapler", "calc", "lamp", "rubber", "punch", "tape", "scissors", "pencil"]
WIDE_ = ((.2, -15.2, 3.7), (.2, 0, 2.05), 36.5, 14)
def evening(b): clear(18.0); light("evening"); tick(0); z = soft(b / 3); look((mix(.4, .6, z), mix(-13.6, -14.6, z), 3.4), (mix(.8, .65, z), 0, mix(2.5, 2.2, z)), 36.5, 14)
def strokes(b):                                       # with every stroke of twelve somebody opens their eyes
    clear(12.0); light("dark", eye=1.1); tick(0); t = (b - 3) * 3; z = clamp((b - 2.5) / 4.5); put(T["clock"].ham, At(.12 * math.sin(t * TAU) * (t > 0), 0, 0))
    for i, n in enumerate(ORDER):
        k = t - i
        if k > 0: T[n].pose(home(n) @ At(0, 0, .12 * bump(k / .7)), lid=mix(1, .05, clamp(k / .25)) if not 5 < (t * .7 + i * 1.7) % 7 < 5.25 else 1, squash=.12 * bump(k / .4) - .1 * bump((k - .3) / .5), look=(.45 * math.sin(i * 2.4 + math.floor(t / 2) * 1.9), .1), wide=1 + .15 * bump(k / .6))
    if b < 5: s = (b - 2.5) / 2.5; look((mix(4.6, 4.3, s), mix(-6.4, -7.4, s), 1.9), (mix(4.9, 4.4, s), .3, 1.15), 40, 9)
    else: s = (b - 5) / 2; look((.7, mix(-14.6, -13.6, s), 3.0), (.7, 0, 1.9), 36.5, 14)
def wake(b):                                          # the lamp pulls its own cord
    clear(12.02); t = b - 7; on = 1 if t > .33 else 0; light("lamp" if on else "dark", back((t - .33) / .3) if on else 0, .25 if on else 1.1); tick(0); g = soft((t - .9) / .25)
    for i, n in enumerate(ORDER): x = HOME[n][0]; T[n].pose(home(n) @ At(0, 0, .22 * bump((t - .33 - .02 * abs(x + 6)) / .35)), lid=mix(.05, .1, on), look=(mix(-.6 if x > -5 else 0, clamp((LX - x) * .12, -.7, .7), g), mix(0, .75, g)), wide=1 + .15 * bump((t - .33) / .5), lean=-.12 * g if n not in ("pencil", "scissors") else 0)
    T["lamp"].pose(home("lamp"), squash=.14 * bump((t - .1) / .4) - .08 * bump((t - .45) / .4), lid=.05, look=(.6 * g, .3 * g)); lampat(home("lamp")); look((mix(-1.6, .7, soft(t / 1.8)), mix(-13.4, -14.2, soft(t / 1.8)), 3.0), (mix(-1.2, .7, soft(t / 1.8)), 0, mix(1.9, 2.35, g)), 36.5, 14)
def stagelight(x, y=1.1, z=0, p=1.): T["lamp"].pose(At(x, y, z) @ Rz(.3 if x < 0 else -.3), look=(-.5 if x > 0 else .5, .0), lid=.15); lampat(At(x, y, z)); bulb.energy = 800 * p; aim(ceil, (x * 1.5, -7, 6), (0, 0, .5))
def invoice(b):                                       # the stapler chases it
    clear(12.3); light("lamp", 1, .12); tick(0); t = b - 9; only("stapler", "lamp", "cactus", "tape", "clock"); stagelight(-3.9, 1.3); T["tape"].pose(At(-6.0, .9) @ Rz(.5), look=(.5, 0)); T["clock"].pose(At(5.6, 1.4) @ Rz(-.2), look=(-.5 + .6 * t, 0)); T["cactus"].pose(At(7.2, .9) @ Rz(-.2), look=(-.6, 0))
    run = min(t, 1.33) / 1.33; x = mix(-2.2, 3.1, run); j = t * 6; caught = t > 1.33; f = t - 1.33
    if not caught: bill.put(At(x + .9 + .25 * math.sin(t * 7), -.5, .05 + .42 * hop(j * .5 + .3)) @ Rz(.35) @ Ry(.16 * math.sin(j * pi)) @ Rx(-.1), 0)
    else: bill.put(At(4.0, -.5, .06 + .25 * bump(f / .25)) @ Rz(.12) @ Rx(-.12 + .1 * math.exp(-6 * f) * math.sin(f * 40)), 1)
    sx = mix(-3.9, 1.95, run) if not caught else mix(1.95, 2.35, out(f / .12)); bite = hop(j * .5) if not caught else (1 - into(f / .1)); T["stapler"].pose(At(sx, -.62, .3 * hop(j * .5) if not caught else .16 * bump((f - .2) / .3)) @ Rz(pi / 2 - .28), lean=-.16 * math.cos(j * pi) if not caught else 0, look=(.0, -.05), lid=.02 if not caught else .35, wide=1.05); jaws(.12 + .5 * bite if not caught else .5 * bite)
    cx = mix(-.7, 2.6, soft(t / 1.5)); look((cx, -7.4, 1.75), (cx + .2, 0, .95), 40, 6, (cx, -.55, .9))
def hello(b):                                         # 0.7734, head over heels
    clear(12.6); light("lamp", 1, .12); tick(1); t = b - 11; only("calc", "lamp", "pencil", "rubber", "duck"); stagelight(-2.5, 1.2); beat = int(t * 6); n = min(4, max(0, int(t * 6 - .4))); number(n); down = t * 6 - .4 - n; press((7, 0, 0, 10, 4)[n] if down < .5 and t < .95 else None)
    f = clamp((t - .98) / .34); a = pi * soft(f); q = soft((t - 1.4) / .2)
    m = At(0, -.5, .0 + 1.25 * bump(f) + (1.95 if f >= 1 else 0) * 1 if f >= 1 else 0) if f >= 1 else None
    c = At(0, -.5, mix(.86, 1.27, f) + 1.0 * bump(f)) @ Rx(-.08) @ Ry(a) @ At(0, 0, -.86); T["calc"].pose(c, squash=.0 if f < 1 else .1 * math.exp(-8 * (t - 1.32)) * math.cos((t - 1.32) * 40), look=(0, .1 - .6 * (t < .9)), lid=.05, wide=1 + .15 * (f >= 1))
    p = bump(down / .9) if t < .95 else 0; T["pencil"].pose(AWAY); T["rubber"].pose(At(1.75, -.3, .25 * hop(t * 3) * (t > 1.35)) @ Rz(-.4), look=(-.5, .4)); T["duck"].pose(At(-1.55, -.75, .3 * hop(t * 3 + .3) * (t > 1.35)) @ Rz(.7), look=(.4, .3), lid=.08)
    look((mix(-.3, .1, t / 2), mix(-7.3, -6.6, soft(t / 1.6)), 1.6), (0, 0, mix(.92, .98, soft(t / 1.6))), 44, 5, (0, -.6, 1))
def name(b):                                          # the rubber takes away what is too much
    clear(1.0); light("lamp", 1, .12); tick(2); t = b - 13; only("rubber", "lamp", "stapler", "mug"); stagelight(-4.2, 1.3); put(card, At(0, .045, .02) @ Rx(-.06) @ At(0, 0, .53)); x0 = 2.9 - 4.1 * soft((t - .25) / 1.05); go = 0 < t - .25 < 1.05
    for i in range(N): x = -2.8 + 5.6 * (i + .5) / N; hid = x > x0 - .1 and t > .25; m = At(x, .0, .05) @ Rx(-.06); put(old[i], AWAY if hid else m); put(new[i], m if hid else AWAY)
    done_ = t > 1.35; T["rubber"].pose((At(x0, -.36, .3 + .12 * math.sin(t * 26) * go) @ Rz(.12)) if not done_ else At(mix(-1.2, .9, soft((t - 1.35) / .35)), -.75, .5 * bump((t - 1.35) / .35)) @ Rz(.05), side=.16 * math.sin(t * 26 + 1) * go, look=(-.5 if go else 0, .1), lid=.12, wide=1.1); T["mug"].pose(At(4.0, .4) @ Rz(-.4), look=(-.6, .05)); T["stapler"].pose(At(-4.0, -.7) @ Rz(.95), look=(.3, 0)); jaws(.05)
    for i in range(40):                               # crumbs
        s = t - .3 - i * .026
        if 0 < s and go or done_ and s > 0: xx = 2.9 - 4.1 * soft((i * .026 + .05) / 1.05); put(crumb[i], At(xx + (rnd(i) - .5) * .5, -.45 - .3 * rnd(i + 3), max(.02, .45 + .8 * s - 5 * s * s)) @ Rx(s * 5))
    look((mix(.35, -.35, soft(t / 1.6)), -7.0, 1.35), (mix(.25, -.25, soft(t / 1.6)), 0, .72), 40, 6, (0, -.1, .6))
def mails(b):                                         # the duck answers
    clear(2.0); light("lamp", 1, .12); tick(3); t = b - 15; only("duck", "lamp", "tape", "punch"); stagelight(-3.6, 1.0); n = min(4, int(t * 2.4 + .15)) if t > .1 else 0; laptop(At(.35, .25) @ Rz(-.06), n); h = hop(t * 2.4); k = t * 2.4; side = [.72, 1.12, .78, 1.15, .8, .8][min(5, int(k))]; nx = [1.12, .78, 1.15, .8, .8, .8][min(5, int(k))]; u = k % 1; x = mix(side, nx, soft(u)) if t < 1.67 else .8; T["duck"].pose(At(.35 + x, -.5, .16 + .42 * h * (t < 1.67)) @ Rz(pi - .45 + .2 * math.sin(k * 2)) if t < 1.62 else At(1.15, -.5, .16) @ Rz(mix(pi - .45, .15, soft((t - 1.62) / .2))), squash=.2 * math.exp(-9 * u) * (t < 1.67) - .1 * h, look=(.0, .1), lid=.1 if t < 1.7 else .3)
    T["tape"].pose(At(-2.3, -.9) @ Rz(1.0), look=(.2, .2)); T["punch"].pose(At(3.0, -.5) @ Rz(-.8), look=(-.2, .2)); look((mix(1.3, .9, t / 2), -6.0, 2.35), (.3, .4, .8), 42, 6, (.35, .3, 1.))
def bin_(b):                                          # the punch eats
    clear(3.0); light("lamp", 1, .12); tick(4); t = b - 17; only("punch", "lamp", "calc", "clock"); stagelight(2.6, 1.2); k = t * 2; i = int(k); u = k % 1; chew = abs(math.sin(k * pi)); T["punch"].pose(At(0, 0) @ Rz(.12), squash=.08 * chew, look=(-.35 * (1 - u), -.2), lid=.15 + .2 * chew, wide=1.05); jaws(0, .5 * (1 - chew))
    for j in range(2): v = k - j; drafts[j].put(At(mix(-3.4, -.15, soft(v / .55)), mix(-.9, -.55, v), .35 + .5 * bump(v / .55)) @ Rz(.1) @ Rx(-pi / 2 + .25) @ Size(1, 1, 1 - clamp((v - .5) / .45) * .97) if 0 < v < .97 else AWAY)
    confetti(t - .3, (.1, .5, .8), 26, 3.0, 3.4); T["calc"].pose(At(-2.6, 1.0) @ Rz(.4), look=(.5, 0)); T["clock"].pose(At(4.6, 1.2) @ Rz(-.4), look=(-.5, 0)); look((-.2 + .2 * t, -5.8, 1.7), (0, 0, .95), 42, 6, (0, -.6, .6))
def link_(b):                                         # tape
    clear(3.5); light("lamp", 1, .12); tick(5); t = b - 18; only("tape", "lamp", "mug", "scissors"); stagelight(-2.9, 1.3); g = .55 * (1 - out((t - .2) / .3)); z = .55 + .03 * math.sin(t * 9)
    z = .5; put(book, At(0, .75, .3))
    for i, (c, x) in enumerate(zip(chain, (-1.6 - g, -.8 - g, -g, g, .8 + g, 1.6 + g))): put(c, At(x, -.45, z) @ Rx((0, pi / 2, 0, 0, pi / 2, 0)[i] + .1) @ Ry((0, 0, -g * .4, g * .4, 0, 0)[i]))
    for s, o in zip((1, -1), band): d = .5 + (0 if s > 0 else .14); k = back((t - d) / .12); put(o, At(0, -.45 - .034 * s, z + .34 * s) @ Size(max(k, .01)) if t > d else AWAY)
    T["tape"].pose(At(.0, .75, .6 + .5 * bump((t - .05) / .4) + .12 * bump((t - .62) / .3)) @ Rz(0), look=(0, .1), lid=.0, squash=.12 * bump((t - .4) / .2), lean=-.3); T["mug"].pose(At(2.7, .7) @ Rz(-.5), look=(-.4, -.1)); T["scissors"].pose(At(-4.4, 1.3, 1.3), look=(.5, -.1)); snip(.12); look((.4 - .2 * t, -5.5, 1.75), (0, 0, .78), 42, 5.5, (0, -.35, .55))
def meeting(b):                                       # the scissors
    clear(4.0); light("lamp", 1, .12); tick(6); t = b - 19; only("scissors", "lamp", "duck", "clock"); stagelight(-4.3, 1.2); cut = t - 1.0; f = max(0, cut); step = t * 3 if t < .95 else 2.85; x = mix(3.4, -1.23, soft(t / .9)); fall = clamp(f / .42) ** 2 * 1.48; p = At(-1.2, 0, .0) if True else 0
    put(short, At(-2.0, 0, .5 + .22 * bump((f - .1) / .3))); put(shortf, At(-2.0, -.056, .005 + .22 * bump((f - .1) / .3))); lm = At(-1.22, 0, 0) @ At(.6 * clamp(f / .4), 0, 0) @ Rx(fall); put(long_, lm @ At(2.25, 0, .5)); put(longf, lm @ At(2.25, -.056, .005)); op = .42 * abs(math.sin(step * pi)) if t < .9 else mix(.5, .0, into((t - .9) / .1)) if t < 1.05 else .12
    T["scissors"].pose(At(x, -.42 if t < .85 else mix(-.42, -.1, soft((t - .85) / .1)), 1.26 + .18 * abs(math.sin(step * pi)) if t < .85 else 1.26 + .75 * bump((t - .85) / .3) if t < 1.15 else 1.26 + .16 * bump((t - 1.4) / .3)) @ Rz(.0), look=(-.4 if t < .8 else 0, -.3), lid=.1 if t < 1.3 else .35, side=-.1 * math.sin(step * TAU) * (t < .9)); snip(op); T["duck"].pose(At(-4.0, -.6) @ Rz(.7), look=(.4, 0)); T["clock"].pose(At(4.4, 1.4) @ Rz(-.3), look=(-.5, 0)); look((.35 - .3 * t, -7.2, 1.75), (-.05, 0, .95), 40, 6, (0, -.2, .8))
def water(b):                                         # the mug means well
    clear(4.6); light("lamp", 1, .12); tick(7); t = b - 21; only("mug", "cactus", "lamp", "pencil"); stagelight(-2.7, 1.2); tip = soft((t - .15) / .25) * (1 - soft((t - .95) / .12)); T["pencil"].pose(AWAY)
    T["mug"].pose(At(-.75, -.35, 1.45 * soft(t / .22)) @ Ry(1.15 * tip), look=(.3, -.3), lid=.25); T["cactus"].pose(At(.85, -.1) @ Rz(-.12), look=(-.3, .5), lid=.1 if t < .75 else 0, wide=1 + .5 * back((t - .78) / .15) * (t > .78), side=.05 * math.sin(t * 60) * (t > .8))
    for i, o in enumerate(drop): u = (t - .3 - i * .055); put(o, At(.02 + .28 * clamp(u / .25), -.3, 1.75 - 9 * max(0, u) ** 2) @ Size(1, 1, 1.5) if 0 < u < .33 else AWAY)
    look((.15, -5.3 + .5 * t, 1.75), (.25, 0, 1.3), 42, 5.5, (.5, -.4, 1.4))
def whirl(b):                                         # all of them, and their shadows
    clear(5.0); light("lamp", 1, .1); tick(7); t = b - 22; put(cup, AWAY); names = [n for n in ORDER if n != "lamp"]; T["lamp"].pose(At(0, -.3, .12 * hop(t * 1.5)), look=(.5 * math.sin(t * 6), .0), lid=.1, squash=.08 * math.cos(t * 3 * pi)); lampat(At(0, -.3, .12 * hop(t * 1.5))); bulb.energy = 2600; ceil.data.energy = 330
    for i, (n, x, y, base) in enumerate((("cactus", -5.3, 1.2, 0), ("mug", -4.2, -.9, 0), ("scissors", -3.4, 1.3, 1.3), ("stapler", -2.35, -1.0, 0), ("duck", -1.75, .9, 0), ("rubber", 1.35, -1.5, 0), ("calc", 1.9, 1.2, 0), ("punch", 2.95, -.8, 0), ("clock", 3.75, 1.3, 0), ("tape", 4.7, -.7, 0), ("pencil", 5.4, 1.2, .1))):
        k = hop(t * 1.5 + i * .5); T[n].pose(At(x + .28 * math.sin(t * 1.5 * pi + i * pi), y, base + .42 * k) @ Rz(.45 * math.sin(t * 1.5 * pi + i) + (.7 if n == "stapler" else 0)), side=.2 * math.sin(t * 1.5 * pi + i * pi), squash=.1 - .2 * k, look=(.4 * math.sin(t * 4 + i), .1), lid=.05)
    snip(.3 * hop(t * 1.5)); jaws(.45 * hop(t * 1.5 + .5), .4 * hop(t * 1.5)); confetti((t * .5) % 1.2, (0, -.4, 2.3), 22, 1.5, 3.2); look((mix(-.8, .8, t / 2), mix(-12.9, -12.1, t / 2), 2.7), (0, 0, 1.75), 38, 12)
TOWER = ["punch", "tape", "calc", "mug", "rubber", "duck"]; HIGH = dict(punch=.62, tape=1.18, calc=.3, mug=1.08, rubber=.45, duck=1.28)
def tower(t, wob=0., lid=.1, up=1., tock=0.):          # one on top of the other, up to the last line of the list
    z = 0; X, Y = -1.3, 1.35
    for i, n in enumerate(TOWER):
        k = back((t - i * .17) / .3, 1.1) if up < 1 or t < 9 else 1; y = z; side = wob * .05 * (i + 1); lie = At(0, 0, .15) @ Rx(-pi / 2) @ At(0, 0, -.85) if n == "calc" else Matrix(); start = At((-3.5, 3.2)[i % 2], -.6, 0)
        T[n].pose(At(mix((-3.0, 1.6, -3.9, 4.0, -2.0, 5.0)[i], X + side * .9, clamp(k)), mix(-.8, Y, clamp(k)), mix(0, z, clamp(k)) + .8 * bump(k) * (k < 1)) @ Rz((.25, -.2, .1, -.15, .2, .55)[i]) @ lie, lid=lid, look=(.25, .45 if n != "duck" else .2), side=side * .4) if t - i * .17 > 0 else T[n].pose(At((-3.0, 1.6, -3.9, 4.0, -2.0, 5.0)[i], -.8) @ Rz((.4, -.4)[i % 2]), lid=lid, look=((.4, -.4)[i % 2], .4)); z += HIGH[n]
    p = back((t - 6 * .17) / .3, .8) if t < 9 else 1; T["pencil"].pose(At(X + wob * .3 + .12, Y - .1, mix(.2, 0, clamp(p))) if False else AWAY)
    return X, Y, z
def pile(b, t, wob, lid, n, press_=0.):
    clear(5.6); light("lamp", 1, .12); tick(n); put(cup, AWAY); X, Y, z = tower(t, wob, lid); stagelight(-5.1, .6); T["lamp"].pose(At(-5.1, .6) @ Rz(.5), lid=lid, look=(.5, .5)); aim(ceil, (5, -8, 6), (0, 0, 2)); ceil.data.energy = 1500; bulb.energy = 600
    T["pencil"].pose(At(X - .62 + .1 * wob, Y + .1, mix(z - 6, 0, 0) + z - 2.9 + 1.1 * a - .2 * press_) @ Ry(0) if False else (At(.03 + .12 * wob, WALL - .28, 2.17 + .1 * abs(wob)) @ Rz(-.12) @ Ry(-1.12) if t > 1.0 else At(2.85, -1.3)), lid=lid, look=(0, .3))
    for n_, x, y, r in (("stapler", 5.6, -1.0, -.9), ("scissors", 4.1, .3, -.3), ("clock", 5.7, .6, -.4), ("cactus", 7.0, .4, -.4)): T[n_].pose(At(x, y, 1.3 if n_ == "scissors" else 0) @ Rz(r), lid=lid if n_ != "cactus" else min(lid, .0 if lid < .5 else 1), look=(-.5, .5), wide=1.25 if n_ == "cactus" and lid < .5 else 1)
    snip(.15)
def build(b): t = (b - 24) * 1.0; pile(b, t, .25 * math.sin(b * 9) * clamp(t), .08, 7); look((.5, mix(-11.4, -9.6, soft(t / 2)), 2.6), (.6, 0, 2.3), 40, 12)
def freeze(b):                                        # somebody at the door
    t = b - 26; pile(b, 99, .55 * math.sin(t * 5.2) * math.exp(-.35 * t), 1, 7); light("dark", eye=.01); o = soft((t - .12) / .25) * (1 - soft((t - 2.5) / .25)); aim(door, (13, -7, 3.6), (0, .5, 1.6)); door.data.energy = 5200 * o
    peek = clamp((t - 1.55) / .06) * (1 - clamp((t - 1.95) / .06)); T["duck"].pose(T["duck"].g.matrix_basis.copy(), lid=1 - .75 * peek, look=(.75, 0)); look((.7, -10.4 + .25 * t, 2.6), (.7, 0, 2.3), 40, 12)
def finish(b):                                        # the last tick, the cock, and home
    t = b - 29; hit = t > .0
    if t < .75: pile(b, 99, .5 * math.sin(t * 24) * clamp(t * 2), .02, 8, 1); look((.75, mix(-7.6, -6.6, out(t)), 2.9), (.75, 0, 3.0 - .3 * t), 40, 9)
    else:
        clear(6.0); u = (t - .75) / 1.1; light("lamp", 1 - .0 * u, .1); tick(8); bulb.energy = 1150 * (1 - soft((u - .75) / .2)); glow(shade, max(.01, 2.6 * (1 - soft((u - .75) / .2)))); g = soft((u - .3) / .6); BG.inputs[0].default_value = tuple(mix(a, c, g) for a, c in zip(srgb("#3a57a6"), srgb("#ffc9a0"))); BG.inputs[1].default_value = mix(.16, .5, g)
        for i, n in enumerate(ORDER):
            if n == "lamp": T[n].pose(home(n) @ At(0, 0, .3 * hop(u * 2) * (u < .75)), lid=.1 if u < .85 else 1, look=(.4, 0)); lampat(home(n)); continue
            k = clamp((u - .012 * i) / .72); h = home(n); x0 = ((i * 5) % 11 - 5) * 1.05; e = soft(k); p = h.translation; base = 1.3 if n == "scissors" else 0; m = At(mix(x0, p.x, e), mix(-1.2 + .3 * (i % 3), p.y, e), mix(base, p.z, e) + .5 * hop(k * 3) * (k < 1) + (.9 * bump((k - .7) / .3) if n in ("pencil", "scissors") else 0)); T[n].pose(m @ (h.to_3x3().to_4x4()), side=.18 * math.sin(k * 3 * pi) * (k < 1), lid=.05 if u < .85 else 1, look=(.4 if p.x > x0 else -.4, 0), squash=.12 * math.exp(-10 * max(0, u - .74)) * (u > .74))
        look((.7, -14.2, 3.2), (.7, 0, 2.1), 36.5, 14)
def morning(b):                                       # nobody did anything
    t = b - 31; clear(8.5); light("morning"); tick(8); z = soft(t / 3)
    if t > 1.9:
        for i, n in enumerate(ORDER): k = clamp((t - 1.9 - (0 if n == "duck" else .12 + .02 * i)) / .08); T[n].pose(home(n), lid=1 - .92 * k, look=(clamp((2.75 - HOME[n][0]) * .3, -.7, .7) if n != "duck" else -.6 * math.sin((t - 2.1) * 5), .0), wide=1)
    look((mix(.9, .7, z), mix(-13.0, -14.2, z), 3.0), (mix(1.0, .7, z), 0, mix(2.4, 2.15, z)), 36.5, 14)
def title(b): t = b - 34; clear(8.6); light("morning"); tick(8); [T[n].pose(home(n), lid=.12 if n != "cactus" else 0, look=(-.1, .75), wide=1 if n != "cactus" else 1.25) for n in T]; [T[n].pose(home(n) @ At(0, 0, .16 * bump((t - .05 * i) / .3)), lid=.12, look=(clamp((0 - HOME[n][0]) * .1, -.6, .6), .75)) for i, n in enumerate(ORDER) if n not in ("pencil", "scissors")]; [put(o, AWAY) for o in LIST]; put(board, AWAY); put(pins[0], AWAY); look((.7, -15.2 + .3 * t, 3.2), (.7, 0, 2.75), 36.5, 14)
def jitter(b):
    t = b - 37; clear(8.7); light("morning"); tick(8); w = .035 * math.sin(b * 182.6); T["cactus"].pose(At(HOME["cactus"][0] + w, HOME["cactus"][1]) @ Rz(-.2), wide=1.55, lid=0, look=(.1 * math.sin(b * 37), .1 * math.cos(b * 29)), side=w * 1.6); T["clock"].pose(home("clock"), look=(.75, 0), lid=.2); T["calc"].pose(home("calc"), look=(.75, 0), lid=.2); x = HOME["cactus"][0]; look((x - .55, -4.6 + .35 * t, 1.7), (x - .55, .4, 1.25), 44, 6, (x, 0, 1.3))
BOARD, PIN = board.matrix_basis.copy(), pins[0].matrix_basis.copy()
SHOTS = [(0, evening), (2.5, strokes), (7, wake), (9, invoice), (11, hello), (13, name), (15, mails), (17, bin_), (18, link_), (19, meeting), (21, water), (22, whirl), (24, build), (26, freeze), (29, finish), (31, morning), (34, title), (37, jitter)]
CUTS_AT = [math.ceil(a * PER - 1e-6) for a, _ in SHOTS] + [5 * PER, math.ceil(29.75 * PER)]; CUTS_AT.sort(); AROUND, FAR = 6, 60
def scene(k): b = k / PER; put(board, BOARD); put(pins[0], PIN); [f for a, f in SHOTS if b >= a - 1e-6][-1](b); bpy.context.view_layer.update()
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:04d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
