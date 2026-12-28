# Formerly: a computer from 1996 is switched on again.   python main.py [picture or beat ("12.5b") ...]   env: WIDE=960 SPP=24 OUT=folder
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import json, glob
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
PER, END = 11, 95; LAST = END * PER                   # a beat is 11 pictures, at 30 a second. The computer looks to -y, z is up, the floor is 0
S = fresh(); S.render.use_motion_blur = False; S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = .1; world("#ffffff", 1.); BG = S.world.node_tree.nodes["Background"]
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
def glow(m, v): m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = v
def picture(name, rough=.7, shine=0.):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{name}.jpg"); n.links.new(t.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; b.inputs["Specular IOR Level"].default_value = .2
    if shine: n.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = shine
    return m
def sheet(w, h, m, u0=0., u1=1., parent=None):         # a picture that stands and looks to -y, its foot at 0
    o = mesh([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [(0, 1, 2, 3)], m, smooth=False, parent=parent); uv = o.data.uv_layers.new(); [setattr(uv.data[i], "uv", c) for i, c in enumerate(((u0, 0), (u1, 0), (u1, 1), (u0, 1)))]; return o

# ------------------------------------------------------------------------------------------------ colours: the room, and the words in it
PAIR = dict(mint=("#8ed8c0", "#f2452b"), pink=("#ff9fb8", "#7a1030"), night=("#3a2a78", "#ff5fae"), sun=("#ffc62e", "#5a2fd0"), sky=("#7cc4f5", "#e8341f"), lilac=("#c9b2f2", "#24206a"), green=("#2f9e6a", "#ffe45c"), red=("#d5301f", "#ffd9c2"))
def bow(r=3.2, n=14): return [(-30, 0)] + [(5.2 + r * math.sin(a), r - r * math.cos(a)) for a in (pi / 2 * i / n for i in range(n + 1))] + [(5.2 + r, 30)]
def cove(m): p = bow(); return mesh([(x, y, z) for x in (-40, 40) for y, z in p], [(i, i + len(p), i + 1 + len(p), i + 1) for i in range(len(p) - 1)], m)
ROOM = {k: cove(mat("room_" + k, a, .95)) for k, (a, b) in PAIR.items()}; INK = {k: mat("ink_" + k, b, .45, coat=.2) for k, (a, b) in PAIR.items()}
beige = mat("beige", "#e9dcbc", .55); beige2 = mat("beige2", "#d8c79f", .6); grey = mat("grey", "#8f8775", .6); dark = mat("dark", "#24222b", .5); steel = mat("steel", "#c9ced6", .3, metal=1.); led = mat("led", "#35ff6a", .3, glow=1.); ledoff = mat("ledoff", "#23402c", .3); red = mat("red", "#f2452b", .4, coat=.3); cream = mat("cream", "#fff6e4", .6)
# ------------------------------------------------------------------------------------------------ the computer: a case, a head that turns on its neck, a keyboard
pc = empty(); head = empty(); head.parent = pc
box((0, 0, .36), (2.7, 2.3, .56), beige, bevel=.09, seg=5, parent=pc); box((0, -1.16, .36), (2.5, .04, .42), beige2, bevel=.02, parent=pc); [box((x, y, .04), (.4, .4, .1), dark, bevel=.03, parent=pc) for x in (-1, 1) for y in (-.8, .8)]
box((.62, -1.185, .42), (1.0, .03, .13), dark, bevel=.01, parent=pc); box((.62, -1.2, .27), (1.0, .03, .06), grey, bevel=.01, parent=pc); eject = box((1.02, -1.21, .27), (.14, .06, .07), red, bevel=.015, parent=pc)
power = box((-1.0, -1.2, .36), (.24, .1, .2), cream, bevel=.04, parent=pc); lamp1 = ball((-.72, -1.19, .36), .045, led, parent=pc); lamp0 = ball((-.72, -1.19, .36), .045, ledoff, parent=pc)
for i, c in enumerate(("#f2452b", "#ffb81f", "#21a86b", "#2456d6")): box((-.42 + .11 * i, -1.185, .36), (.075, .03, .2), mat(f"stripe{i}", c, .5), bevel=.01, parent=pc)
cyl((0, .1, .7), .62, .16, beige2, bevel=.03, parent=pc); NECK = At(0, .1, .76)
def ring(w, h, r, y, n=8): return [(sx * (w / 2 - r) + r * math.cos(a), y, 1.02 + sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for a in (a0 + pi / 2 * i / n for i in range(n + 1))]
def loft(rs, m, cap=(1, 1), **k):
    n = len(rs[0]); f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(rs) - 1) for i in range(n)]
    if cap[0]: f.append(tuple(range(n))[::-1])
    if cap[1]: f.append(tuple(range((len(rs) - 1) * n, len(rs) * n)))
    return mesh([p for r_ in rs for p in r_], f, m, **k)
# from the glass outwards, over the rim, and back to the narrow end
loft([ring(1.86, 1.42, .1, -.93), ring(1.96, 1.52, .13, -1.06), ring(2.02, 1.58, .15, -1.1), ring(2.34, 1.92, .2, -1.1), ring(2.42, 2.0, .24, -1.02), ring(2.42, 2.0, .24, -.2), ring(2.3, 1.88, .24, -.12), ring(1.75, 1.45, .24, .95), ring(1.6, 1.3, .24, 1.0)], beige, cap=(0, 1), parent=head)
[box((x, .35, 1.86), (.1, .9, .05), beige2, bevel=.01, parent=head) for x in (-.5, -.25, 0, .25, .5)]; [cyl((.72 + .2 * i, -1.1, .15), .05, .05, grey, rot=(pi / 2, 0, 0), bevel=.01, n=24, parent=head) for i in range(2)]; box((-.8, -1.1, .15), (.36, .03, .09), dark, bevel=.01, parent=head)
glass_m = D.materials.new("glass"); glass_m.use_nodes = True; _n = glass_m.node_tree; _b = _n.nodes["Principled BSDF"]; IM = _n.nodes.new("ShaderNodeTexImage"); PICS = {os.path.basename(p)[:-4]: D.images.load(p) for p in sorted(glob.glob(HERE + "/tex/*.jpg"))}; IM.image = PICS["off"]
_n.links.new(IM.outputs[0], _b.inputs["Base Color"]); _n.links.new(IM.outputs[0], _b.inputs["Emission Color"]); _b.inputs["Emission Strength"].default_value = .75; _b.inputs["Roughness"].default_value = .25; _b.inputs["Specular IOR Level"].default_value = .3
def bulge(nx=16, ny=12):
    v = [(1.9 * (i / nx - .5), -.93 - .1 * (1 - (2 * i / nx - 1) ** 2) * (1 - (2 * j / ny - 1) ** 2), 1.02 + 1.44 * (j / ny - .5)) for j in range(ny + 1) for i in range(nx + 1)]; f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    o = mesh(v, f, glass_m, parent=head); uv = o.data.uv_layers.new()
    for l in o.data.loops: i, j = l.vertex_index % (nx + 1), l.vertex_index // (nx + 1); uv.data[l.index].uv = (i / nx, j / ny)
    return o
glass = bulge()
def show(name, k=.75): IM.image = PICS[name]; glow(glass_m, k)
board = empty(); box((0, 0, .09), (2.7, .95, .14), beige, bevel=.04, parent=board); KEY = []
for r_, (n, w) in enumerate(((13, .17), (13, .17), (12, .17), (11, .17))): KEY += [box((-(n - 1) * .1 + .2 * i, .3 - .19 * r_, .19), (w, .16, .1), beige2 if 0 < i < n - 1 else grey, bevel=.025, seg=2, parent=board) for i in range(n)]
KEY.append(box((0, -.43, .19), (1.1, .14, .1), beige2, bevel=.025, parent=board)); KEYAT = [o.location.copy() for o in KEY]
# ------------------------------------------------------------------------------------------------ words of letters that stand, disks, windows
FONT = D.fonts.load(HERE + "/../assets/fonts/BagelFatOne-Regular.ttf"); WORD = {}
def word(text, room, wide=8., tall=2.2):
    if (text, room) not in WORD:
        c = D.curves.new("w", "FONT"); c.body = text; c.font = FONT; c.align_x = "CENTER"; c.extrude = .1; c.bevel_depth = .018; c.bevel_resolution = 1; c.resolution_u = 5; c.materials.append(INK[room]); o = link(D.objects.new(f"word_{text}_{room}", c)); bpy.context.view_layer.update(); d = o.dimensions; k = min(wide / d.x, tall / .72); WORD[(text, room)] = (o, k)
    return WORD[(text, room)]
YEAR = "2027"                                            # the answer to "WHAT YEAR IS IT?": change it when a new year starts
LINES = [(4, "Morning.", "mint", 5.9), (8, YEAR + ".", "mint", 5.9), (12.5, "Really.", "mint", 5.9), (17.5, "No.", "mint", 5.9), (22, "We", "pink", 1), (23, "need", "pink", 1), (24, "your", "pink", 1), (25, "files.", "pink", 1.5), (28, "All", "pink", .75), (28.75, "of", "pink", .75), (29.5, "them.", "pink", 1.5),
         (57, "Nothing", "red", 1), (58, "opens", "red", 1), (59, "these", "red", 1), (60, "now.", "red", 1.5), (64, "Formerly", "mint", 2), (66, "does.", "mint", 2), (86.5, "No, thanks.", "mint", 2)]
ITEMS = [(33, "Novel.", "pink"), (37, "Band.", "night"), (41, "Website.", "sun"), (45, "Photos.", "sky"), (49, "Diary.", "lilac"), (53, "High scores.", "green")]
for a, t_, r_ in ITEMS: LINES.append((a, t_, r_, 1.5))
for a, t_, r_, l in LINES: word(t_, r_)
LAB = [picture(f"label{i}", .7) for i in range(6)]; DCOL = [mat(f"disk{i}", c, .45) for i, c in enumerate(("#2b2a35", "#2456d6", "#e0402a", "#2b2a35", "#21a86b", "#7a4fd0"))]
def disk(i):
    g = empty(); box((0, 0, 0), (.9, .06, .94), DCOL[i % 6], bevel=.02, seg=2, parent=g); box((.04, -.035, -.33), (.5, .02, .26), steel, bevel=.004, seg=1, parent=g); box((.14, -.045, -.33), (.12, .012, .18), dark, bevel=0, parent=g); l = sheet(.7, .5, LAB[i % 6], parent=g); l.matrix_basis = At(0, -.034, -.09); return g
DISKS = [disk(i) for i in range(34)]
def window(i): g = empty(); box((0, .03, .75), (2.12, .05, 1.62), cream, bevel=.02, seg=3, parent=g); sheet(2.0, 1.5, picture(f"w{i}", .6, .25), parent=g); return g
WINS = [window(i) for i in range(6)]
# ------------------------------------------------------------------------------------------------ light and camera
keyl = area((-5, -7, 8), (0, 0, 1), 3, 1200, "#fff0d8"); fill = area((7, -6, 4), (0, 0, 1), 4, 260, "#dfe8ff"); rim = area((4, 4, 7), (0, 0, 2), 2, 300, "#ffffff"); spill = area((0, -1.6, 1.8), (0, -6, .5), 1.4, 1, "#5a78ff"); cam = camera((0, -9, 3), (0, 0, 1), 50, 8); cam.rotation_mode = "QUATERNION"
def look(at, to, lens=50, f=8., focus=(0, -1, 1.8)): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y"); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus) - at).length
def light(k, blue=0.): BG.inputs[0].default_value = srgb("#eef0ff"); BG.inputs[1].default_value = mix(.05, .62, k); keyl.data.energy = 1150 * k; fill.data.energy = 220 * k; rim.data.energy = 260 * k; spill.data.energy = blue
def pose(yaw=0., nod=0., roll=0., squash=0., lift=0., x=0., case=0.): put(pc, At(x, 0, lift) @ Size((1 - case) ** -.5, (1 - case) ** -.5, 1 - case)); put(head, NECK @ Rz(yaw) @ Rx(nod) @ Ry(roll) @ Size((1 - squash) ** -.5, (1 - squash) ** -.5, 1 - squash))
def typing(b, a, z):                                   # which keys are down while it types
    for i, (o, p) in enumerate(zip(KEY, KEYAT)): o.location = p - V((0, 0, .05 if a <= b < z and rnd(int(b * 5.5) * 3.7 + 1) * len(KEY) // 1 == i else 0))
def said(k, b, a, speed=4.5):                         # what it has typed since beat a
    n = 0
    while f"{k}{n + 1}" in PICS: n += 1
    return f"{k}{min(n, max(0, int((b - a) * speed)))}"
def clear():
    for o in ROOM.values(): put(o, AWAY)
    for o, k in WORD.values(): put(o, AWAY)
    for o in DISKS + WINS: put(o, AWAY)
    put(board, At(0, -2.15, 0) @ Rx(.05)); pose(); light(1); put(lamp1, At(-.72, -1.19, .36)); put(lamp0, AWAY); power.location = (-1.0, -1.2, .36); typing(-1, 0, 0)
def room(k): put(ROOM[k], Matrix())
def says(b, dist=11.2):                                # the word that stands behind it at this beat
    a, t_, r_, l = [w for w in sorted(LINES) if w[0] <= b + 1e-6][-1]; o, s = word(t_, r_); k = b - a; p = back(k / .55, 2.2); z = .72 * s; base = 2.62 + max(0, (1.6 - z) * .55)
    put(o, At(0, 1.75, base + .9 * (1 - p)) @ Ry(.05 * math.sin(a * 5) * (1 - clamp(k / .8))) @ Rx(pi / 2) @ Size(s * mix(.7, 1, p))); return a, k, r_
def wide(b, push=.0): t = b; look((.0, -11.4 + push, 2.35), (0, 0, 2.33), 46, 16)
def close(t, side=0.): look((side, -6.4 + .12 * t, 2.0), (side * .25, 0, 1.74), 50, 9)
# ------------------------------------------------------------------------------------------------ the shots, by the beat
def first(b):                                          # the button
    clear(); room("mint"); light(.16); show("off"); p = clamp((b - .55) / .12) * (1 - .6 * clamp((b - .75) / .15)); power.location = (-1.0, -1.2 + .07 * p, .36); on = b > .62; put(lamp1, At(-.72, -1.19, .36) if on else AWAY); put(lamp0, AWAY if on else At(-.72, -1.19, .36)); look((-1.5, -4.0 + .3 * b, .85), (-.72, -1.1, .42), 50, 5, (-.9, -1.2, .36))
def wakes(b):                                          # it stretches and says good morning
    clear(); room("mint"); t = b - 1; k = soft((t - .3) / .8); light(mix(.16, 1, k), 160 * (1 - k) * (t > .1)); show("off" if t < .1 else "line" if t < .3 else said("hi", b, 1.7)); pose(nod=mix(.3, -.04, back((t - .25) / .7)), squash=-.09 * bump((t - .3) / .6) + .05 * bump((t - .85) / .4), roll=.09 * math.sin(t * 9) * math.exp(-t * 1.6) * (t > .4)); typing(b, 1.7, 3.2); close(t)
def reply(b, room_="mint"):
    clear(); a, k, r_ = says(b); room(r_); return a, k
def morning(b): reply(b); t = b - 4; show(said("hi", 99, 0)); pose(nod=-.1 * bump(t / .8), yaw=.1 * math.sin(t * 2)); wide(b, .3 * t)
def year(b): clear(); room("mint"); t = b - 5.5; show(said("year", b, 5.7, 5)); pose(yaw=-.18 * soft(t), roll=.07 * soft(t / .6)); typing(b, 5.7, 7.4); close(t, -.6)
def number(b): reply(b); t = b - 8; show(said("year", 99, 0)); pose(lift=.28 * bump((t - .12) / .4), case=.1 * bump((t - .5) / .3), nod=-.16 * math.exp(-3 * max(0, t - .1)) * (t > .1)); wide(b, .3 * t); shake(t - .1)
def shake(t, k=.05): cam.location.z += k * math.exp(-9 * t) * math.sin(t * 40) if t > 0 else 0
def haha(b): clear(); room("mint"); t = b - 9.5; show(said("ha", b, 9.8, 4)); pose(nod=.06 * math.sin((t - .4) * TAU * .9) * (t > .4) * math.exp(-.35 * t), squash=.04 * bump((t * .9) % 1) * (t < 2.2)); close(t, .5)
def really(b): reply(b); t = b - 12.5; show("ha3" if t < .7 else "wow"); pose(yaw=0, nod=-.1 * soft((t - .6) / .2)); wide(b, .3 * t)
def printer(b): clear(); room("mint"); t = b - 14; show(said("print", b, 14.3, 5.2)); pose(yaw=.14 * math.sin(t * 1.2), nod=.08 * soft(t), roll=-.05); typing(b, 14.3, 17); close(t, .7 - .3 * t)
def nope(b): reply(b); t = b - 17.5; show(said("print", 99, 0)); pose(nod=.06, case=.07 * bump((t - .2) / .3)); wide(b, .5 * t); shake(t - .1, .07)
def home(b): clear(); room("mint"); t = b - 19; show(said("phew", b, 19.4, 4.5)); pose(squash=.07 * soft(t / .5) - .07 * soft((t - 1) / .5), nod=.06 * math.sin(t * 2.4), yaw=.05 * math.sin(t * 3)); typing(b, 19.4, 21); close(t)
def need(b): a, k = reply(b); show(said("phew", 99, 0) if b < 22.5 else "wow"); i = int(b - 22); pose(yaw=(-.22, .22, -.18, 0)[min(i, 3)] * back(k / .4), squash=.07 * bump(k / .35), nod=-.05); wide(b, .45 * i)
def which(b): clear(); room("pink"); t = b - 26.5; show(said("which", b, 26.6, 6)); pose(roll=.09 * soft(t / .5), yaw=-.1); typing(b, 26.6, 27.6); close(t, -.5)
def all_(b): a, k = reply(b); show(said("which", 99, 0) if b < 28.75 else "wow"); pose(nod=-.06, squash=-.06 * bump(k / .4)); wide(b, .4 * (b - 28)); shake(k - .1, .03)
def ohno(b): clear(); room("pink"); t = b - 31; show(said("oh", b, 31.2, 4)); pose(roll=.035 * math.sin(t * 12), squash=.05 * soft(t), nod=.05); close(t * 2)
def shoot_(t, n=8, first=0, up=1.):                     # disks out of the slot
    for i in range(n):
        s = t - i * (.07 if n < 9 else .045)
        if s > 0: a = (1 if (i + first) % 2 else -1) * (.75 + .95 * rnd(i + first + 3)); put(DISKS[(first + i) % 34], At(.62 * (a > 0) - .2 * (a < 0) + 3.4 * a * s, -1.3 - 2.0 * s - .4 * rnd(i), .42 + (3.0 + 1.6 * rnd(i + 9)) * up * s - 2.6 * s * s) @ Rz(s * 3 * a) @ Rx(-1.2 + s * (2 + 3 * rnd(i + 5))) @ Size(.8))
def item(b):                                           # the word, then what it was
    i = [j for j, it in enumerate(ITEMS) if b >= it[0] - 1e-6][-1]; a, t_, r_ = ITEMS[i]; t = b - a
    face = (lambda: f"novel{min(6, max(0, int((t - 1.3) * 3.5)))}", lambda: f"band{int(t * 4) % 6}", lambda: f"site{int(t * 1.6) % 2}", lambda: f"photo{min(8, max(0, int((t - 1.0) * 4)))}", lambda: f"diary{min(4, max(1, int((t - .9) * 2)))}", lambda: f"score{min(4, max(1, int((t - 1.0) * 2.2)))}")[i]
    if t < 1.5: reply(b); pose(yaw=(.0, .16, -.16)[i % 3] * soft(t), squash=.09 * bump(t / .4), lift=.12 * bump((t - .15) / .4)); shoot_(t - .1, 4, i * 5); wide(b, .3 * t)
    else: clear(); room(r_); u = t - 1.5; side = (-.5, .5, 0)[i % 3]; close(u, side - .2 * side * u); pose(yaw=-.04 * side, roll=.05 * math.sin(b * pi) if i == 1 else .02 * math.sin(b * 2), squash=.05 * bump((b * 1.) % 1 * 1.6) if i == 1 else .05 * bump(u / .4))
    show(face())
def nothing(b): a, k = reply(b); show(f"error{min(4, 1 + int(b - 57))}"); pose(roll=(-.12, .12, -.1, 0)[min(3, int(b - 57))] * back(k / .4), squash=.08 * bump(k / .3)); wide(b, .35 * (b - 57)); shake(k - .05, .05)
def sad(b): clear(); room("red"); t = b - 61.5; light(mix(1, .62, soft(t))); show("sad"); pose(nod=.26 * soft(t / 1.4), squash=.06 * soft(t)); close(t, .3)
def does(b): a, k = reply(b); show("sad" if b < 64.5 else "wow" if b < 66 else "glad"); pose(nod=mix(.26, -.12, back((b - 64.1) / .5)), lift=.25 * bump((b - 66.1) / .5), case=.08 * bump((b - 66.6) / .3)); wide(b, .3 * (b - 64)); shake(k - .1, .05)
def loading(b): clear(); room("mint"); t = b - 68; show(f"load{min(10, int(t * 5))}"); pose(roll=.007 * math.sin(t * 40) * soft(t / 2), squash=-.05 * soft(t / 2), nod=-.05); close(t * 2)
FAN = ((-3.05, -.2, .2, .42), (-2.55, .5, 2.55, .22), (3.05, -.2, .2, -.42), (2.55, .5, 2.55, -.22), (-.95, 1.6, 3.55, .06), (1.3, 1.4, 3.65, -.06))
def all_open(b, t, settle=0.):
    for i, (x, y, z, r_) in enumerate(FAN): p = back((t - .12 * i) / .6, 1.3); put(WINS[i], At(mix(0, x, p), mix(-.5, y, p), mix(1.2, z, p) + .06 * math.sin(b * 1.3 + i * 1.7)) @ Rz(r_ + .5 * (1 - clamp(p))) @ Ry(.03 * math.sin(b * .9 + i)) @ Size(max(.01, clamp(p, 0, 2)) * .92) if t > .12 * i else AWAY)
def open_(b): clear(); room("mint"); t = b - 70; show("glad"); shoot_(t, 14, 0, 1.35); all_open(b, t - .1); pose(lift=.2 * hop(t * .5) * (t < 4), case=.07 * bump((t % 2 - .85) * 4), roll=.07 * math.sin(t * pi / 2), nod=-.1); look((mix(-.8, .5, soft(t / 6)), mix(-10.0, -13.0, out(t / 2.5)), 2.4), (0, 0, 2.35), 46, 16); shake(t - .02, .1)
def title(b): clear(); room("mint"); t = b - 76; show("glad"); pose(yaw=.3, nod=-.12 - .03 * math.sin(t * 3), x=0, lift=.1 * hop(t * .5) * (t < 2)); look((-2.0, -10.6 + .1 * t, 2.3), (-2.0, 0, 1.95), 46, 16)
def els(b): clear(); room("mint"); t = b - 84; show(said("else", b, 84.1, 6)); pose(roll=-.08 * soft(t / .5), yaw=.08); typing(b, 84.1, 85.4); close(t, .4)
def thanks(b): a, k = reply(b); show(said("else", 99, 0) if k < 1 else "glad"); pose(nod=.12 * bump((k - .7) / .8)); wide(b, .3 * k)
def safe(b): clear(); room("mint"); t = b - 88.5; o = soft((t - 4.0) / .3); show(said("safe", b, 88.6, 6.5) if t < 4.0 else "line" if t < 4.2 else "dot" if t < 5.2 else "off"); light(mix(1, .3, soft((t - 4.0) / .6)), 40 * bump((t - 4) / .8)); pose(nod=.22 * soft((t - 4.2) / .9), roll=.02 * math.sin(t * 2)); typing(b, 88.6, 91.3); close(t * .7)
SHOTS = [(0, first), (1, wakes), (4, morning), (5.5, year), (8, number), (9.5, haha), (12.5, really), (14, printer), (17.5, nope), (19, home), (22, need), (26.5, which), (28, all_), (31, ohno), (33, item), (57, nothing), (61.5, sad), (64, does), (68, loading), (70, open_), (76, title), (84, els), (86.5, thanks), (88.5, safe)]
CUTS_AT = sorted({math.ceil(a * PER - 1e-6) for a, _ in SHOTS} | {math.ceil((a + d) * PER - 1e-6) for a, _, _ in ITEMS for d in (0, 1.5)}); AROUND, FAR = 6, 60
def scene(k): b = k / PER; [f for a, f in SHOTS if b >= a - 1e-6][-1](b); bpy.context.view_layer.update()
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 960)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.cycles.samples = int(os.environ.get("SPP", 24)); S.render.image_settings.file_format = "JPEG"; S.render.image_settings.quality = 92; S.render.threads_mode = "FIXED"; S.render.threads = int(os.environ.get("THREADS", 4))
    for a in sys.argv[1:]: k = round(float(a.strip("b")) * PER) if "b" in a else int(a); t = time.time(); scene(k); S.render.filepath = f"{OUTD}/{k:04d}.jpg"; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
