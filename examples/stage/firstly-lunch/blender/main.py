# Firstly: a desk printer that prints one thing. python main.py [picture or second ("4.2s") ...]   env: WIDE=1280 SPP=40 KIND=WEBP OUT=folder
import sys, os, math, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
BEAT = 60 / 91; CUTS = [round(b * BEAT * 24) / 24 for b in (0, 1.5, 3, 4, 7, 9.5, 13.5, 20, 25)]; LAST = round(CUTS[-1] * 24)   # the cuts, on the band's beats
BLUE, SUN_, SHELL, DECK, KEY = "#1f49e6", "#ffbc00", "#f7f2e8", "#202228", "#efebe2"
S = fresh(); S.cycles.device == "GPU" and setattr(S.cycles, "denoising_use_gpu", True); S.view_settings.view_transform = "Khronos PBR Neutral"; S.view_settings.look = "None"; S.view_settings.exposure = float(os.environ.get("EXP", 0))
def out(x): return 1 - (1 - clamp(x)) ** 3
def into(x): return clamp(x) ** 2.4
def back(x): x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))

# ---------------------------------------------------------------- behind everything: a field from blue to nearly white, seen by the camera only
wn = S.world.node_tree; nd, lk = wn.nodes, wn.links; tc = nd.new("ShaderNodeTexCoord"); mp = nd.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (0, 0, .75); mp.inputs["Location"].default_value = (.36, -.3, 0); gr = nd.new("ShaderNodeSeparateXYZ"); rp = nd.new("ShaderNodeValToRGB")
lk.new(tc.outputs["Window"], mp.inputs[0]); lk.new(mp.outputs[0], gr.inputs[0]); lk.new(gr.outputs[0], rp.inputs[0]); e = rp.color_ramp.elements; e[0].position, e[0].color = .12, srgb("#2a5cff"); e[1].position, e[1].color = .85, srgb("#f3f6ff"); m_ = e.new(.45); m_.color = srgb("#9dbaff")
seen, light_ = nd.new("ShaderNodeBackground"), nd["Background"]; lk.new(rp.outputs[0], seen.inputs[0]); light_.inputs[0].default_value = srgb("#dfe7ff"); sw, lp = nd.new("ShaderNodeMixShader"), nd.new("ShaderNodeLightPath"); lk.new(lp.outputs["Is Camera Ray"], sw.inputs[0]); lk.new(light_.outputs[0], sw.inputs[1]); lk.new(seen.outputs[0], sw.inputs[2]); lk.new(sw.outputs[0], nd["World Output"].inputs[0])
def field(on, ambient): seen.inputs[1].default_value = 1.0 if on else .0; light_.inputs[1].default_value = ambient

# ---------------------------------------------------------------- shapes
def round_rect(w, d, r, n=10): return [(sx * (w / 2 - r) + r * math.cos(a0 + pi / 2 * i / n), sy * (d / 2 - r) + r * math.sin(a0 + pi / 2 * i / n)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(n + 1)]
def slab(w, d, z0, z1, r, m, bevel=.03, top=1., parent=None, seg=4):
    a = round_rect(w, d, r); n = len(a); v = [(x, y, z0) for x, y in a] + [(x * top, y * top, z1) for x, y in a]; return mesh(v, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bevel=bevel, seg=seg, parent=parent)
def tray(w, d, z0, z1, r, t, m, open_="up", parent=None):   # a box without its lid
    a, b = round_rect(w, d, r), round_rect(w - 2 * t, d - 2 * t, max(.02, r - t)); n = len(a); lo, hi = (z0, z1) if open_ == "up" else (z1, z0); q = t if open_ == "up" else -t
    v = [(x, y, lo) for x, y in a] + [(x, y, hi) for x, y in a] + [(x, y, hi) for x, y in b] + [(x, y, lo + q) for x, y in b]; f = [tuple(range(n)), tuple(range(3 * n, 4 * n))]
    for k in range(3): f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    o = mesh(v, f, m, bevel=.022, seg=3, parent=parent); import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
FONT = D.fonts.load(HERE + "/unbounded.ttf")
def text(s, size, m, at, rot=(0, 0, 0), parent=None):
    c = D.curves.new("t", "FONT"); c.body = s; c.font = FONT; c.size = size; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = .0015; c.materials.append(m); t = link(D.objects.new("t", c)); bpy.context.view_layer.update()
    # a mesh of its own: in a long run Blender once showed one text in the place of another
    o = link(D.objects.new("t", D.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())))); D.objects.remove(t); o.location = at; o.rotation_euler = rot; o.parent = parent; return o
def flat(w, d, m, at, parent=None): o = mesh([(-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0)], [(0, 1, 2, 3)], m, smooth=False, parent=parent); o.location = at; u = o.data.uv_layers.new(); [setattr(u.data[i], "uv", c) for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; return o
def shown(name, glow=1.):   # a material that shows a picture
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = PIC["blank"]; b.inputs["Base Color"].default_value = (.002, .002, .003, 1); b.inputs["Roughness"].default_value = .3; b.inputs["Coat Weight"].default_value = .6; b.inputs["Coat Roughness"].default_value = .05; n.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = glow; return m, t, b
PIC = {f[:-4]: D.images.load(f"{HERE}/tex/{f}") for f in sorted(os.listdir(HERE + "/tex")) if f.endswith(".jpg")}

# ---------------------------------------------------------------- the printer: its deck lies at z 0, x to the right, y to the back
deckm, keym, ink, sunm, steel, dark = mat("deck", DECK, .42, coat=.2, bump=.12, bscale=260), mat("key", KEY, .42, coat=.25), mat("ink", "#1b1c20", .5), mat("sun", SUN_, .32, coat=.5), mat("steel", "#b9bcc2", .28, metal=.9), mat("dark", "#050506", .3)
glowm = mat("glow", SUN_, .5, glow=0.); glowm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = srgb("#17181c"); glowm.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = srgb("#ffb300"); glow_ = glowm.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
KEYS = [("LATER", -1.2, .1, 1, 0), ("NOT ME", -.62, .1, 1, 0), ("WHY?", -.04, .1, 1, 0), ("DONE", -.91, -.5, 2, 1), ("LUNCH", -.04, -.5, 1, 0)]
class Printer:
    def __init__(self, shell="#efe9dc", keys=True):
        self.g = g = empty(); g.rotation_mode = "QUATERNION"; sh = mat("shell", shell, .38, coat=.3, bump=.05, bscale=300); self.shell = tray(3.2, 2.1, -.62, .07, .3, .07, sh, parent=g); self.deck = slab(3.05, 1.95, -.3, 0, .24, deckm, .012, parent=g); self.keys = []
        for name, x, y, wide_, hot in KEYS:
            k = empty((x, y, 0)); k.parent = g; w = .5 if wide_ == 1 else 1.08; slab(w, .52, .0, .17, .11, sunm if hot else keym, .045, .88, parent=k, seg=5); text(name, .15 if hot else (.092 if len(name) > 5 else .105), ink, (0, 0, .1735), parent=k); self.keys.append(k); f = flat(w + .07, .59, glowm, (x, y, .004), parent=g)
        slab(1.08, .72, -.05, .035, .12, dark, .02, parent=g).location = (.93, .43, 0); self.m, self.t, self.b = shown("screen", 1.6); flat(.98, .6076, self.m, (.93, .43, .037), parent=g)
        self.knob = empty((1.12, -.42, 0)); self.knob.parent = g; k = lathe([(.27, 0), (.27, .05), (.245, .07), (.235, .3), (.21, .335), (0, .335)], sunm, n=96, parent=self.knob); [box((.24 * math.cos(i * TAU / 28), .24 * math.sin(i * TAU / 28), .18), (.02, .02, .2), sunm, (0, 0, i * TAU / 28), bevel=.006, parent=self.knob) for i in range(28)]; box((0, .15, .337), (.03, .12, .01), ink, bevel=.004, parent=self.knob); cyl((1.12, -.42, .01), .31, .02, steel, parent=g); cyl((.6, -.42, .03), .09, .06, mat("red", "#ff4b2e", .3, coat=.5), parent=g, bevel=.02)
        slab(1.62, .2, -.02, .04, .09, steel, .02, parent=g).location = (-.6, .72, 0); slab(1.5, .07, .0, .045, .034, dark, .004, parent=g).location = (-.6, .72, 0); text("FIRSTLY", .15, ink, (-.95, -1.0515, -.28), (pi / 2, 0, 0), parent=g)
    def show(self, name, glow=1.6): self.t.image = PIC[name]; self.b.inputs["Emission Strength"].default_value = glow
def tree(o): return [o] + [c for x in o.children for c in tree(x)]
A, B2, C2 = Printer(), Printer("#2f5bff"), Printer("#ff6a4a"); PRN = [A, B2, C2]
lid = empty(); lid.rotation_mode = "QUATERNION"; lidm = mat("lid", SHELL, .4, coat=.25); tray(3.34, 2.24, -.5, .5, .32, .05, lidm, "down", lid); text("Firstly", .52, ink, (0, 0, .502), parent=lid); text("one thing at a time", .115, ink, (0, -.42, .502), parent=lid); text("Firstly", .3, ink, (0, -1.1215, .0), (pi / 2, 0, 0), parent=lid)
base = empty(); base.rotation_mode = "QUATERNION"; tray(3.34, 2.24, -.3, .3, .32, .05, mat("base", SUN_, .4, coat=.3), "up", base)

# ---------------------------------------------------------------- paper: a strip that follows a line; it can move between two pictures
class Paper:
    N = 150
    def __init__(self, width=1.4, back_="#ffd84a", pic="paper"):
        self.w = width; n = self.N; m = D.materials.new("paper"); m.use_nodes = True; t = m.node_tree; b = t.nodes["Principled BSDF"]; im = t.nodes.new("ShaderNodeTexImage"); im.image = PIC[pic]; self.pic = im; self.across = pic != "paper"; geo = t.nodes.new("ShaderNodeNewGeometry"); mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[7 if pic == "paper" else 6].default_value = srgb(back_); t.links.new(geo.outputs["Backfacing"], mx.inputs[0]); t.links.new(im.outputs[0], mx.inputs[6 if pic == "paper" else 7]); t.links.new(mx.outputs[2], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .6; b.inputs["Emission Strength"].default_value = .12; t.links.new(mx.outputs[2], b.inputs["Emission Color"])
        self.o = mesh([(i, j, 0) for i in range(n) for j in range(2)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n - 1)], m); self.u = self.o.data.uv_layers.new(); self.o.shape_key_add(name="now"); self.k = self.o.shape_key_add(name="next"); self.o.rotation_mode = "QUATERNION"
    def lay(self, line, side, shift, length, which):
        """line(s) and side(s) give the middle and the width's direction, s from 0 at the slot to 1 at the free end; shift: where the words begin"""
        co = []
        for i in range(self.N): s = i / (self.N - 1); p, q = V(line(s)), V(side(s)).normalized() * self.w / 2; co += [*(p - q), *(p + q)]
        (self.o.data.shape_keys.key_blocks[which]).data.foreach_set("co", co)
        if which == 0:
            self.o.data.vertices.foreach_set("co", co); per = self.w * (20 if not self.across else self.pic.image.size[1] / self.pic.image.size[0])   # how long the picture is
            for p in self.o.data.polygons:
                for l in p.loop_indices: vi = self.o.data.loops[l].vertex_index; s = (vi // 2) / (self.N - 1); self.u.data[l].uv = (shift + s * length / per, vi % 2) if not self.across else (vi % 2, 1 - (1 - s) * length / per)
        self.o.data.update()
papers = [Paper(1.4, pic="list"), Paper(.62), Paper(.62, "#7fa0ff"), Paper(1.36, pic="note"), Paper(1.36, pic="mum"), Paper(1.36, pic="ship")]

# ---------------------------------------------------------------- the room: a desk, and far too many notes
woodm = mat("wood", "#8a5a34", .5, coat=.2, color2="#6b4124", scale=1.6, stretch=(1, 9, 1), bump=.1); wallm = mat("wall", "#4b6a78", .85, color2="#425e6b", scale=2.); room = [box((0, 0, -.72), (9.5, 3.6, .18), woodm), box((0, 3.4, 2), (18, .2, 9), wallm, bevel=0)] + [box((x, -.1, -2.4), (.2, 3, 3.2), woodm) for x in (-4.2, 4.2)]
arm = mat("arm", "#e9e4d8", .35, metal=.2, coat=.4); room += [cyl((-3.4, .7, -.58), .45, .1, arm), tube([(-3.4, .7, -.55), (-3.75, .8, 1.3), (-3.8, .8, 1.4), (-2.6, .6, 2.75), (-2.3, .5, 2.8)], .045, arm, kind="POLY")]; hood = lathe([(.1, .55), (.2, .5), (.55, 0), (.53, .0), (.17, .46)], sunm, (-2.1, .45, 2.35), (0, -.35, 0), n=48); bulb = ball((-2.08, .45, 2.45), .17, mat("bulb", "#ffe3ad", glow=30.)); room += [hood, bulb]
potm, leafm = mat("pot", "#d9603b", .6), mat("leaf", "#3f8a4d", .5, coat=.2, color2="#2c6a3c", scale=4); room.append(lathe([(.22, -.63), (.34, -.05), (.3, -.05), (.28, -.12), (0, -.12)], potm, (3.5, .9, 0), n=48))
for i in range(15): a = i * 2.4; r = .5 + .5 * rnd(i); h = 1.2 + 1.0 * rnd(i + 7); l = ball((3.5 + math.cos(a) * r * .55, .9 + math.sin(a) * r * .4, h * .5 - .1), .5, leafm, (.13, .03, h), (0, 0, 0)); l.rotation_euler = Euler((-math.sin(a) * r * .75, math.cos(a) * r * .75, a)); room.append(l)
mug = lathe([(0, -.63), (.2, -.63), (.22, -.6), (.22, -.12), (.19, -.12), (.19, -.55), (0, -.55)], mat("mug", "#ffffff", .2, coat=.8), (2.4, -.5, 0), n=48); room.append(mug)
NOTE = [mat("n" + str(i), c, .75) for i, c in enumerate(("#ffd84a", "#ff8fa3", "#8fe0b0", "#8fb8ff", "#ffb066"))]; pen = mat("pen", "#2a2c33", .7); notes = []
def note(i, m4, s=.34):
    o = empty(); o.rotation_mode = "QUATERNION"; o.location, o.rotation_quaternion, o.scale = m4.decompose(); n = 7; c = .05 + .1 * rnd(i + 3); mesh([((x / n - .5) * s, (y / n - .5) * s, c * (1 - y / n) ** 2 * s) for y in range(n + 1) for x in range(n + 1)], [(y * (n + 1) + x, y * (n + 1) + x + 1, (y + 1) * (n + 1) + x + 1, (y + 1) * (n + 1) + x) for y in range(n) for x in range(n)], NOTE[int(rnd(i) * 5)], parent=o)
    for j in range(3): w = s * (.35 + .4 * rnd(i * 3 + j)); box((-s * .38 + w / 2, s * (.22 - .2 * j), .012 + c * s * (.28 + .2 * j) ** 2), (w, .018, .004), pen, bevel=0, parent=o)
    return o
for i in range(120): x, z = -5.6 + 11.2 * rnd(i * 1.7 + 1), .0 + 4.0 * rnd(i * 2.3 + 5); notes.append(note(i, At(x, 3.28 - .01 * rnd(i + 30), z) @ Rx(pi / 2) @ Rz((rnd(i + 60) - .5) * .5), .46))
loose = [note(i + 200, At(-3 + 6 * rnd(i + 11), -1.3 + 2.6 * rnd(i + 31), -.62 + .004 * i) @ Rz(rnd(i + 5) * 6)) for i in range(46)]; home = [o.matrix_basis.copy() for o in loose]
shelfs = []

# ---------------------------------------------------------------- light, camera, and who is on
K = area((3, -4, 6), (0, 0, 0), 3, 900); R = area((-5, 4, 3), (0, 0, 0), 4, 500, "#9db8ff"); F = area((0, -6, 2), (0, 0, 0), 5, 120); LAMP = area((-2.05, .42, 2.25), (-.6, -.1, -.6), .45, 0, "#ffd79a"); Lp = D.lights.new("p", "POINT"); Lp.energy = 0; Lp.shadow_soft_size = .15; bl = link(D.objects.new("p", Lp)); bl.location = (-2.05, .42, 2.2); Lp.color = srgb("#ffcf8a")[:3]
SUNL = sun((.5, .8, -.7), 0, "#ffe2b8", .05)
def aim(l, at, to, power, color=None, size=None): l.location = at; l.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler(); l.data.energy = power; color and setattr(l.data, "color", srgb(color)[:3]); size and setattr(l.data, "size", size)
def lights(k=900, r=500, f=120, lamp=0, sun_=0): K.data.energy, R.data.energy, F.data.energy, LAMP.data.energy, Lp.energy, SUNL.data.energy = k, r, f, lamp, lamp * .5, sun_
def studio(): aim(K, (3.2, -2.6, 5.4), (0, 0, 0), 560, "#ffffff", 2.6); aim(R, (-5, 3.5, 2.4), (0, 0, 0), 420, "#7f9dff", 4); aim(F, (-2, -6, 3), (0, 0, 0), 170, "#ffffff", 5); LAMP.data.energy = Lp.energy = SUNL.data.energy = 0
cam = camera((0, -9, 4), (0, 0, 0), 50, 8); cam.rotation_mode = "QUATERNION"; SETS = dict(a=tree(A.g), b=tree(B2.g), c=tree(C2.g), lid=tree(lid), base=tree(base), room=room + [c for o in notes for c in tree(o)] + [c for o in loose for c in tree(o)], p0=[papers[0].o], p1=[papers[1].o], p2=[papers[2].o], p3=[papers[3].o], p4=[papers[4].o], p5=[papers[5].o])
def who(*n): on = {id(o) for k in n for o in SETS[k]}; [setattr(o, "hide_render", id(o) not in on) for g in SETS.values() for o in g]
def put(o, m): o.location, o.rotation_quaternion, o.scale = m.decompose()
def look(at, to, lens=50, f=8., focus=None, roll=0.): at, to = V(at), V(to); cam.location = at; cam.rotation_quaternion = (to - at).to_track_quat("-Z", "Y") @ Matrix.Rotation(roll, 3, "Z").to_quaternion(); cam.data.lens = lens; cam.data.dof.aperture_fstop = f; cam.data.dof.focus_distance = (V(focus or to) - at).length
def rest(p, down=(), turn=0.): [setattr(k, "location", (KEYS[i][1], KEYS[i][2], -(down[i] if i < len(down) else 0))) for i, k in enumerate(p.keys)]; p.knob.rotation_euler = (0, 0, turn)
MOVE = [A.g, B2.g, C2.g, lid, base, cam] + loose; EULER = [k for p in PRN for k in p.keys + [p.knob]]
LENGTH = [3.]
def print_out(i, line, side, shift, length, d): papers[i].lay(line, side, shift, length, 1 if d else 0)

# ---------------------------------------------------------------- the shots: t is the time since the shot's own start
def desk(t, d):
    who("lid", "base", "room"); field(False, .22); aim(K, (5, -5, 5), (0, 0, 0), 150, "#ffd9ac", 3); aim(R, (-6, 0, 5), (0, 1, 0), 160, "#6f93ff", 4); aim(F, (0, -7, 2), (0, 0, 0), 55, "#ffffff", 5); LAMP.data.energy, Lp.energy, SUNL.data.energy = 130, 60, 0
    p = soft((t - .1) / 1.0); m = At(0, -.15, -.33 + 1.25 * p) @ Rz(-.12 - .2 * p) @ Rx(.12 * p) @ Ry(.1 * p); put(base, m); put(lid, m @ At(0, 0, .8 * .56 + .04)); 
    for i, o in enumerate(loose): q = max(0, t - .12 - .25 * rnd(i + 90)); h = home[i]; put(o, At(h.translation.x * (1 + .7 * q), h.translation.y * (1 + .5 * q) - .3 * q, h.translation.z + (2.4 + 1.2 * rnd(i)) * q * q + .5 * q) @ h.to_3x3().to_4x4() @ Rx(q * 3 * (rnd(i + 1) - .3)) @ Ry(q * 3 * (rnd(i + 2) - .5)))
    look((.25 + .1 * t, -8.6 + .5 * t, 1.25), (.0, .3, .75), 38, 5, (0, -1.2, .2))
def lift(t, d):
    who("a", "lid"); field(True, .5); studio(); p = into((t + .42) / 1.25); A.show("n0", 1.4); rest(A, turn=t); put(A.g, Matrix()); put(lid, At(-.35 * p, -.1 * p, .52 + 2.2 * p) @ Ry(-.22 * p)); aim(K, (4, -1.5, 3.2), (0, 0, 0), 560, "#fff4e0", 1.6)
    look((2.75 - .2 * t, -2.0 + .25 * t, .95 + .12 * t), (.75, .15, .1 + .1 * p), 50, 2.2, (.95, .3, .05), .22)
def knob(t, d):
    who("a"); field(True, .5); studio(); A.show("n0"); rest(A, turn=-3.4 * soft(t / .75)); put(A.g, Matrix()); aim(K, (2.6, 1.2, 2.6), (1, -.4, 0), 330, "#fff4e0", 1.0); look((2.25 - .15 * t, -1.75, .72 + .1 * t), (.98, -.28, .1), 62, 2., (1.12, -.5, .25), -.16)
LIST = np.empty(4 * 1000 * 5000, np.float32); PIC["list"].pixels.foreach_get(LIST); LIST = LIST.reshape(5000, 1000, 4)
def smear(px):   # the words move over the strip as a picture, which gets no motion blur: without this they flicker
    n = max(1, int(px)); c = np.cumsum(np.pad(LIST, ((n // 2 + 1, n - n // 2 - 1), (0, 0), (0, 0)), "edge"), 0, dtype=np.float64); c = np.concatenate([(c[n:] - c[:-n]) / n, LIST[:0]]) if n > 1 else LIST
    out_ = LIST.copy(); out_[:len(c)] = c[:5000]; im = D.images.new("smear", 1000, 5000); im.pixels.foreach_set(out_.astype(np.float32).ravel()); im.update(); old = papers[0].pic.image; papers[0].pic.image = im; old.name.startswith("smear") and D.images.remove(old)   # a new picture each time: Blender keeps an old one's pixels
def hero(t, d):
    who("a", "p0"); field(True, .75); studio(); n = clamp((t - .55) / 1.35); idx = min(6, int(n * 7)); A.show(f"n{idx}"); rest(A, turn=t * 2); a = mix(-.42, .3, soft(t / 2.2)) + .1 * t; put(A.g, Rz(a) @ Rx(.05 * math.sin(t * 2))); g = out(t / 1.7); L = .3 + 5 * g
    if d == 0: smear(.9 * 5 * (out((t + 1 / 24) / 1.7) - g) / 7 * 5000)
    def line(s):   # up out of the slot, over the back, and round behind it
        u = s * L; th = .55 * max(0, u - .5); r = 1.9; x = -.6; return (Rz(a) @ V((x + .5 * max(0, u - 1.2) * .55 , .72 + (.12 * u if u < .5 else .06 + r * math.sin(min(th, 1.2)) + max(0, th - 1.2) * 1.1), min(u, .5) + (r * (1 - math.cos(min(th, 1.2))) * .35 - max(0, u - .5) * .42 if u > .5 else 0))))
    print_out(0, line, lambda s: (Rz(a) @ V((1, -.32 * clamp((s * L - .8) / 2), .28 * math.sin(s * L * .9)))), .1 - g * .3, L, d); look((.1, -1.35, 8.1 - .35 * t), (.02, .33, 0), 56, 9, (0, 0, 0))
def press(t, d):
    who("a"); field(True, .55); studio(); A.show("n7"); w = [0] * 5
    for i, at in enumerate((.12, .24, .36, 1.0, .48)): w[i] = .105 * math.sin(pi * clamp((t - at) / .34))
    glow_.default_value = 1.3 * math.exp(-5 * max(0, t - .1)) * (t > .02) + 1.8 * math.exp(-3.2 * max(0, t - 1.05)) * (t > 1.02); rest(A, w); put(A.g, Matrix()); aim(K, (-3, -.5, 3.4), (-.5, 0, 0), 420, "#ffffff", 1.4); look((.75 - .5 * t, -2.75 + .12 * t, 1.55), (-.5 - .12 * t, -.12, .05), 50, 3., (-.6, -.35, .15), .2)
def number(t, d):
    who("a"); field(True, .5); studio(); steps = [7, 8, 9, 10, 11]; i = min(4, int(max(0, t - .3) / .26)); night = soft((t - 1.72) / .25); A.show(f"n{steps[i]}" if t < 1.72 else "first", 1.6 if t < 1.72 else mix(.2, 2.1, out((t - 1.75) / .3))); rest(A, turn=-1.1 * out((t - .3) / 1.3)); put(A.g, Matrix())
    glow_.default_value = 1.1 * night; seen.inputs[1].default_value = 1.0 * (1 - .985 * night); light_.inputs[1].default_value = mix(.5, .03, night); aim(K, (3.6, 1.2, 2.8), (.8, .2, 0), mix(420, 10, night), "#fff4e0", 1.2); R.data.energy = mix(420, 45, night); F.data.energy = mix(170, 4, night)
    p = soft(t / 2.4); look((mix(1.5, 1.25, p), mix(-2.3, -1.35, p), mix(1.9, 1.75, p)), (mix(.78, .85, p), mix(.12, .3, p), .03), 50, 3.4, (.9, .35, .03), mix(.3, .12, p))
def rise(t, d):
    up = out(t / 1.0); day = soft((t - .85) / .7); fan = soft((t - 1.7) / 1.0); who(*(["a", "p3"] + (["b", "c", "p4", "p5"] if t > 1.6 else []))); field(True, mix(.05, .7, day)); seen.inputs[1].default_value = mix(.01, 1.0, day); studio(); K.data.energy, F.data.energy, R.data.energy = mix(40, 560, day), mix(3, 170, day), mix(120, 420, day); [p.show(n, 2.) for p, n in ((A, "first"), (B2, "firstmum"), (C2, "firstship"))]; glow_.default_value = 1.1 * (1 - day); [rest(p, turn=-.6 * soft((t - .7 - i * .8) / 1.5)) for i, p in enumerate(PRN)]
    m = At(.1, 0, -3.3 + 3.0 * up - .25 * fan) @ Rz(-.5 + .32 * up + .11 * t * fan) @ Rx(1.05 - .24 * day)
    for i, (p, side) in enumerate(((A, 0), (B2, -1), (C2, 1))):
        q = At(side * 3.15 * fan, abs(side) * (.75 + .9 * fan), abs(side) * .42 * fan) @ m @ Rz(-.16 * side * fan); put(p.g, q); L = .05 + 1.75 * soft((t - (.7, 1.9, 2.3)[i]) / 1.4) + .14 * max(0, t - 2 - .5 * i)
        print_out(3 + i, lambda s, L=L, q=q: q @ V((-.6, .72 + .62 * s * L, .03 + .78 * s * L - .1 * (s * L) ** 2)), lambda s, q=q: q.to_3x3() @ V((1, 0, 0)), 0, L, d)
    look((.5 - .22 * t, mix(-8.3, -12.4, fan) - .1 * t, 1.0), (.0, 0, mix(.55, .62, fan)), 50, 7, (0, -.6, .2))
def apart(t, d):
    who("a", "lid", "base", "p1", "p2"); field(True, .75); studio(); A.show("first", 2.); glow_.default_value = 0; rest(A, turn=t); p = out((t + .12) / .9); q = t * .11; tilt = Rx(.72) @ Rz(-.42 + q)
    put(A.g, At(.15, 0, -.1) @ tilt); put(lid, At(-1.15 * p + .1, -.5, 1.12 * p + .2 + .05 * math.sin(t * 1.6) + .05 * t) @ Rx(.8) @ Rz(-.34 + .25 * q) @ Ry(-.42 * p)); put(base, At(1.35 * p + .1, .8 * p, -1.05 * p - .35) @ Rx(.66) @ Rz(-.5 + q) @ Ry(.38 * p)); papers[1].w = .62
    def swirl(a0, r, h, sp, ln, z0):   # a loop in the air, drawn from one end
        def f(s): a = a0 + sp * s * ln; return (r * math.cos(a), .35 + .75 * r * math.sin(a) * .8, z0 + h * (s * ln - .5) + .35 * math.sin(a * 1.6))
        return f
    g1, g2 = out(t / 1.6), out((t - .5) / 1.8); up = lambda s: (.25 * math.sin(s * 5), .35, 1); print_out(1, swirl(-.35, 3.0, 1.5, 3.9, max(.02, g1), .35), up, .08 + .035 * t, 11 * g1, d); print_out(2, swirl(2.7, 2.7, -1.9, 3.7, max(.02, g2), -.1), up, .4 + .035 * t, 10 * g2, d); look((.9 - .5 * t, -11.4 + .4 * t, 1.5 - .15 * t), (.1, 0, .2), 50, 9, (0, -.5, 0))
SHOTS = list(zip(CUTS, (desk, lift, knob, hero, press, number, rise, apart)))
def scene(k):   # the state now and one picture later, so that quick things blur
    now = k / 24 + 1e-6; at, fn = [s for s in SHOTS if now >= s[0]][-1]; last = {}
    for d in (1, 0):
        glow_.default_value = 0; fn(now - at + d / 24, d)
        for o in MOVE:
            q = o.rotation_quaternion
            if d == 0 and o in last and q.dot(last[o]) < 0: o.rotation_quaternion = -q
            last[o] = o.rotation_quaternion.copy()
            for p in ("location", "rotation_quaternion", "scale"): o.keyframe_insert(p, frame=1 + d)
        for o in EULER: o.keyframe_insert("location", frame=1 + d); o.keyframe_insert("rotation_euler", frame=1 + d)
        for p in papers: p.k.value = d; p.k.keyframe_insert("value", frame=1 + d)
    for o in MOVE + EULER: linear(o)
    S.frame_set(1); S.render.motion_blur_position = "START"
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 1280)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.render.threads_mode = "FIXED" if os.environ.get("THREADS") else "AUTO"; S.render.threads = int(os.environ.get("THREADS", 4)); S.cycles.samples = int(os.environ.get("SPP", 40)); kind = os.environ.get("KIND", "WEBP"); S.render.image_settings.file_format = kind; S.render.image_settings.quality = 90; ext = {"WEBP": "webp", "JPEG": "jpg", "PNG": "png"}[kind]; step = int(os.environ.get("STEP", 1))
    todo = [int(a) if "s" not in a else round(float(a.strip("s")) * 24) for a in sys.argv[1:]] or range(0, LAST, step)
    for k in todo:
        p = f"{OUTD}/{k:03d}.{ext}"
        if os.path.exists(p) and len(sys.argv) < 2: continue
        t = time.time(); scene(k); S.render.filepath = p; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
