# Accidentally: a robot vacuum, a very old vase. python main.py [picture or second ("4.2s") ...]   env: WIDE=1280 SPP=40 KIND=WEBP OUT=folder STEP=1
import sys, os, math, time
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); V = Vector; TAU = math.tau; pi = math.pi
BEAT = .4451; B = lambda n: round(n * BEAT * 24) / 24
T1, T2, T3 = B(6), B(9), B(15); NUDGE, HIT = B(11), B(19); T4, T5 = B(25), B(29); LAST = round(18.5 * 24)
S = fresh(); S.cycles.device == "GPU" and setattr(S.cycles, "denoising_use_gpu", True); S.view_settings.view_transform = "AgX"; S.view_settings.look = "AgX - Medium High Contrast"; S.view_settings.exposure = float(os.environ.get("EXP", .35))
def out(x): return 1 - (1 - clamp(x)) ** 3
def rnd(n): x = math.sin(n * 127.1 + 311.7) * 43758.5453; return x - math.floor(x)
def Rx(a): return Matrix.Rotation(a, 4, "X")
def Ry(a): return Matrix.Rotation(a, 4, "Y")
def Rz(a): return Matrix.Rotation(a, 4, "Z")
def At(x, y=0, z=0): return Matrix.Translation(V((x, y, z)))
MOVE = []
def mover(at=(0, 0, 0)): o = empty(at); o.rotation_mode = "QUATERNION"; MOVE.append(o); return o
def put(o, m): o.location, o.rotation_quaternion, o.scale = m.decompose()

# ---------------------------------------------------------------- the room: floor z 0, the back wall at y 3.6, windows on the left at x -4.6
def picture(name, file, rough, coat=0., scale=None, spec=.5):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(f"{HERE}/tex/{file}"); b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .06; n.links.new(t.outputs[0], b.inputs["Base Color"])
    if scale: tc = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale,) * 3; mp.inputs["Rotation"].default_value = (0, 0, pi / 4); n.links.new(tc.outputs["Object"], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs[0])
    return m
WALL, TRIM = mat("wall", "#7fb3ab", .7), mat("trim", "#f3efe4", .55); GOLD = mat("gold", "#d9a441", .28, metal=1.); MARBLE = mat("marble", "#f1eee8", .22, coat=.4, color2="#cfcac3", scale=3.5, detail=12, stretch=(1, 1, .35)); OAK = picture("oak", "oak.png", .3, .25, .62)
floor = mesh([(-9, -9, 0), (12, -9, 0), (12, 3.6, 0), (-9, 3.6, 0)], [(0, 1, 2, 3)], OAK, smooth=False)
box((0, 3.75, 2.4), (24, .3, 4.8), WALL, bevel=0); box((0, 3.57, .17), (24, .07, .34), TRIM, bevel=.02); box((0, 3.56, 1.0), (24, .06, .07), TRIM, bevel=.02); box((0, 3.5, 4.5), (24, .3, .3), TRIM, bevel=.08); box((0, 3.45, 4.28), (24, .16, .06), GOLD, bevel=.02)
def frame(x, z, w, h, t=.06, y=3.585, m=TRIM, d=.05):
    for a, b, c, e in ((x, z - h / 2, w + t, t), (x, z + h / 2, w + t, t), (x - w / 2, z, t, h + t), (x + w / 2, z, t, h + t)): box((a, y, b), (c, d, e), m, bevel=.014)
for x in (-3.75, -2.2, 2.2, 3.75, 5.3, 6.85): frame(x, 2.55, 1.1, 2.7); frame(x, 2.55, .94, 2.54, .018, m=GOLD); frame(x, .66, 1.1, .4)
# double door with an arch in the middle
DOOR = mat("door", "#f3efe4", .4, coat=.2); arch = [(1.02 * math.cos(a), 2.55 + 1.02 * math.sin(a)) for a in [pi * i / 32 for i in range(33)]]
tube([(1.02, 3.57, 0)] + [(x, 3.57, z) for x, z in arch] + [(-1.02, 3.57, 0)], .07, TRIM); tube([(1.12, 3.56, 0)] + [(x * 1.1, 3.56, 2.55 + (z - 2.55) * 1.1) for x, z in arch] + [(-1.12, 3.56, 0)], .018, GOLD)
for sx in (-1, 1):
    box((sx * .49, 3.56, 1.27), (.96, .06, 2.54), DOOR, bevel=.01); [(frame(sx * .49, z, .66, h, .035, 3.525, DOOR, .03), frame(sx * .49, z, .56, h - .1, .01, 3.52, GOLD, .02)) for z, h in ((.5, .62), (1.65, 1.3))]; ball((sx * .1, 3.47, 1.05), .035, GOLD)
mesh([(0, 3.56, 2.56)] + [(x * .96, 3.56, 2.56 + (z - 2.55) * .95) for x, z in arch], [(0, i, i + 1) for i in range(1, 33)], mat("fan", "#ffe9b8", .3, glow=.55), smooth=False)
for a in range(1, 6): tube([(0, 3.54, 2.57), (.97 * math.cos(pi * a / 6), 3.54, 2.57 + .95 * math.sin(pi * a / 6))], .018, TRIM)
def sconce(x):
    box((x, 3.55, 2.5), (.12, .06, .34), GOLD, bevel=.03)
    for s in (-1, 1): tube([(x, 3.5, 2.42), (x + s * .1, 3.42, 2.36), (x + s * .17, 3.4, 2.44), (x + s * .17, 3.4, 2.5)], .013, GOLD); cyl((x + s * .17, 3.4, 2.59), .018, .17, TRIM); ball((x + s * .17, 3.4, 2.71), .022, mat("flame", "#ffc877", .5, glow=14), (1, 1, 1.9))
for x in (-1.42, 1.42, 4.53): sconce(x)
# windows on the left: only their light and their bars matter
box((-4.75, 3.2, 2.4), (.3, 1.1, 4.8), WALL, bevel=0); box((-4.75, -.05, 2.4), (.3, .7, 4.8), WALL, bevel=0); box((-4.75, -4.6, 2.4), (.3, 4.6, 4.8), WALL, bevel=0)
for y in (1.5, -1.3):
    box((-4.76, y, .3), (.3, 2.6, .6), WALL, bevel=0); box((-4.76, y, 4.5), (.3, 2.6, .6), WALL, bevel=0)
    for z in (1.4, 2.3, 3.2): box((-4.7, y, z), (.06, 2.5, .05), TRIM, bevel=0)
    for q in (-.55, 0, .55): box((-4.7, y + q, 2.4), (.06, .07 if q else .12, 3.8), TRIM, bevel=0)
sun((.86, .2, -.56), 7.5, "#ffe2b4", .012); world("#cfe2ff", .62); area((-4.3, -.2, 2.6), (0, 0, .8), 3, 130, "#e6f0ff"); area((2.6, -4.5, 3.4), (0, .5, .8), 3, 105, "#fff1df")

# ---------------------------------------------------------------- the plinth with its plate
PH = .56; PR = .2
def plinth(x, y): g = empty((x, y, 0)); box((0, 0, .04), (.5, .5, .08), MARBLE, bevel=.012, parent=g); box((0, 0, PH / 2), (.4, .4, PH - .1), MARBLE, bevel=.01, parent=g); box((0, 0, PH - .03), (.47, .47, .06), MARBLE, bevel=.015, parent=g); return g
PL = mover(); [setattr(o, "parent", PL) for o in plinth(0, 0).children]
FONT = D.fonts.load(HERE + "/plate.ttf")
def text(s, size, m, at, rot, parent):
    c = D.curves.new("t", "FONT"); c.body = s; c.font = FONT; c.size = size; c.align_x = "CENTER"; c.align_y = "CENTER"; c.space_line = 1.0; c.materials.append(m); t = link(D.objects.new("t", c)); bpy.context.view_layer.update(); o = link(D.objects.new("t", D.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())))); D.objects.remove(t); o.location = at; o.rotation_euler = rot; o.parent = parent; return o
INK = mat("ink", "#2a1a08", .6); box((0, -.206, .31), (.3, .012, .2), GOLD, bevel=.004, parent=PL); text("VASE, 1340", .042, INK, (0, -.2135, .365), (pi / 2, 0, 0), PL); text("Survived nine wars.", .026, INK, (0, -.2135, .312), (pi / 2, 0, 0), PL); text("Please do not touch.", .026, INK, (0, -.2135, .272), (pi / 2, 0, 0), PL)
for sx in (-1, 1):
    for sz in (-1, 1): ball((sx * .135, -.2125, .31 + sz * .085), .006, INK, parent=PL)

# ---------------------------------------------------------------- the vase: whole, and in pieces
PRO = [(.105, 0), (.112, .012), (.1, .035), (.098, .06), (.118, .13), (.155, .23), (.192, .34), (.213, .44), (.214, .52), (.196, .59), (.155, .64), (.108, .672), (.083, .705), (.078, .75), (.084, .80), (.102, .835), (.124, .855)]
def curve(p, n):   # an even walk along a smooth profile
    q = []
    for i in range(len(p) - 1):
        a, b, c, d = (V((*p[max(0, min(len(p) - 1, j))], 0)) for j in (i - 1, i, i + 1, i + 2))
        for k in range(12): t = k / 12; q.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    q.append(V((*p[-1], 0))); L = [0]
    for i in range(1, len(q)): L.append(L[-1] + (q[i] - q[i - 1]).length)
    r = []; j = 0
    for i in range(n + 1):
        w = L[-1] * i / n
        while j < len(L) - 2 and L[j + 1] < w: j += 1
        f = (w - L[j]) / max(1e-9, L[j + 1] - L[j]); r.append(q[j].lerp(q[j + 1], clamp(f)))
    return [(v.x, v.y) for v in r]
VH = .855; NA, NR = 120, 72; ring = curve(PRO, NR)
def vase_material(name, hue=None):
    m = picture(name, "vase.png", .12, .8); n = m.node_tree
    if hue: b = n.nodes["Principled BSDF"]; t = [x for x in n.nodes if x.type == "TEX_IMAGE"][0]; r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].color = srgb(hue[0]); r.color_ramp.elements[0].position = .1; r.color_ramp.elements[1].color = srgb(hue[1]); r.color_ramp.elements[1].position = .85; n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs["Base Color"])
    return m
ALL = [(i, a) for i in range(NR) for a in range(NA)]
CLAY = mat("clay", "#efe6d8", .7)
def shell(faces, m, center=V((0, 0, 0)), thick=.011):
    idx, v, f, uv = {}, [], [], []
    def vert(i, a):
        k = (i, a % NA)
        if k not in idx: idx[k] = len(v); r, z = ring[i]; v.append(V((r * math.cos(k[1] * TAU / NA), r * math.sin(k[1] * TAU / NA), z)) - center)
        return idx[k]
    for i, a in faces: f.append((vert(i, a), vert(i, a + 1), vert(i + 1, a + 1), vert(i + 1, a))); uv.append([(a / NA, i / NR), ((a + 1) / NA, i / NR), ((a + 1) / NA, (i + 1) / NR), (a / NA, (i + 1) / NR)])
    cnt = {}
    for q in f:
        for k in range(4): e = tuple(sorted((q[k], q[(k + 1) % 4]))); cnt[e] = cnt.get(e, 0) + 1
    if len(faces) < len(ALL):   # break lines, not stairs
        nb = {}; [(nb.setdefault(a, []).append(b), nb.setdefault(b, []).append(a)) for (a, b), c in cnt.items() if c == 1]
        for _ in range(5): new = {a: v[a] * .4 + sum((v[b] for b in q), V((0, 0, 0))) * (.6 / len(q)) for a, q in nb.items()}; [v.__setitem__(a, x) for a, x in new.items()]
    me = D.meshes.new("vase"); me.from_pydata([tuple(x) for x in v], [], f); u = me.uv_layers.new()
    for p, c in zip(me.polygons, uv):
        p.use_smooth = True
        for l, q in zip(p.loop_indices, c): u.data[l].uv = q
    me.materials.append(m); me.materials.append(CLAY); o = link(D.objects.new("vase", me)); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = thick; s.offset = -1; s.material_offset = 1; s.material_offset_rim = 1; s.use_even_offset = False; return o, v
def spot(i, a): r, z = ring[min(NR, i)]; return V((r * math.cos(a * TAU / NA), r * math.sin(a * TAU / NA), z))
def shatter(m, n, seed):   # pieces are what lies nearest to a scatter of points
    r = random.Random(seed); pts = [spot(r.randrange(NR), r.randrange(NA)) for _ in range(n)]; P = np.array(pts); Q = np.array([spot(i + .5 if 0 else i, a) for i, a in ALL]); ow = np.argmin(((Q[:, None] - P[None]) ** 2).sum(2), 1); R = []
    for k in range(n):
        fs = [ALL[j] for j in np.nonzero(ow == k)[0]]
        if not fs: continue
        c = sum((spot(i, a) for i, a in fs), V((0, 0, 0))) / len(fs); o, v = shell(fs, m, c); nrm = V((c.x, c.y, 0)).normalized() if c.z > .02 else V((0, 0, -1)); e = mover(); o.parent = e; R.append(dict(e=e, c=c, v=np.array(v), n=nrm, k=k, size=max(x.length for x in v)))
    return R
BLUE = vase_material("blue"); vase = mover(); shell(ALL, BLUE)[0].parent = vase; cap = lathe([(0, .004), (.1, .004)], CLAY, n=48, parent=vase)
PIECES = shatter(BLUE, 74, 3)
PINK = vase_material("pink", ("#b3262e", "#fbf0dc")); PIECES2 = shatter(PINK, 40, 9)

# the piece that everything was for: the painter hid a beetle on it
bi, ba = 44, 14.8; near = [(i, a) for i, a in ALL if (abs(i - bi) / 7.5) ** 2 + (abs(a - ba) / 7.5) ** 2 < 1 + .55 * (rnd(int(math.atan2(i - bi, a - ba) * 2.2) + 50) - .5)]; bc = sum((spot(i, a) for i, a in near), V((0, 0, 0))) / len(near); BUGO, _ = shell(near, BLUE, bc); BUG = mover(); BUGO.parent = BUG; bn = V((bc.x, bc.y, 0)).normalized()
def fly(P, M0, vel, t, floor_t0=0, spread=1.6, up=1.5, seed=0):
    """where each piece is, t seconds after the vase M0 hit the floor"""
    r = []
    for p in P:
        k = p["k"] + seed; c0 = M0 @ p["c"]; mid = M0 @ V((0, 0, .42)); d = c0 - mid; d.z *= .3; d = d + V((rnd(k) - .5, rnd(k + 40) - .5, 0)) * .25; v0 = vel * .55 + d.normalized() * spread * (.25 + rnd(k + 7)) * (1.25 - .7 * clamp(p["size"] / .2)); vz = up * (.15 + rnd(k + 3)) * (1.2 - .6 * clamp(p["size"] / .2)) * (.5 + c0.z); g = 9.8
        z0 = max(.01, c0.z); tl = (vz + math.sqrt(vz * vz + 2 * g * z0)) / g; vi = .28 * (g * tl - vz); tb = 2 * vi / g; end = tl + tb
        if t < tl: z = z0 + vz * t - g * t * t / 2
        elif t < end: q = t - tl; z = vi * q - g * q * q / 2
        else: z = 0
        tt = t if t < tl else tl + (1 - math.exp(-5 * (t - tl))) / 5 * .8; x, y = c0.x + v0.x * tt, c0.y + v0.y * tt
        R0 = M0.to_3x3(); n0 = (R0 @ p["n"]); down = V((0, 0, 1 if (n0.z > -.2 or rnd(k + 11) > .45) else -1)); rest = n0.rotation_difference(down).to_matrix() @ R0; rest = Matrix.Rotation(rnd(k + 5) * 5 - 2.5, 3, "Z") @ rest
        ax = V((rnd(k + 20) - .5, rnd(k + 21) - .5, rnd(k + 22) - .5)).normalized(); w = (5 + 9 * rnd(k + 23)); f = soft(t / end); q0, q1 = R0.to_quaternion(), rest.to_quaternion(); left = max(0, end - t); q = q0.slerp(q1, f); spin = Matrix.Rotation(-w * left * min(1, t * 9) * soft(left / .12) if left else 0, 3, ax); Rm = spin @ q.to_matrix(); a = np.array(Rm); low = (p["v"] @ a[2]).min()
        r.append((p, V((x, y, max(z + .0, 0) - low * soft(t / .1) if t >= tl else max(z, -low + .004) if t > .04 else c0.z)), Rm))
    return r

# ---------------------------------------------------------------- the robot: a disc that looks where it is going (its front is +x)
bot = mover(); RR = .2; SHELL, DARK, CORAL = mat("shell", "#f4f3ef", .25, coat=.6), mat("dark", "#0b0c0f", .18, coat=.8), mat("coral", "#ff5a36", .4, coat=.3)
lathe([(0, .012), (RR - .012, .012), (RR, .02), (RR, .095), (RR - .008, .104), (RR - .02, .108), (0, .110)], SHELL, n=128, parent=bot); lathe([(0, .1095), (.1, .1105), (.1, .114), (.092, .118), (0, .119)], CORAL, n=96, parent=bot); lathe([(.028, .119), (.03, .1215), (.0, .1225)], SHELL, n=48, parent=bot)
def shield(r, z0, z1, a, m, t=.012, n=48):
    v, f = [], []
    for i in range(n + 1): q = -a + 2 * a * i / n; e = min(1, min(i, n - i) / 3 + .4); [v.append((R_ * math.cos(q), R_ * math.sin(q), z)) for R_, z in ((r - t, z0), (r, z0 + .004), (r, z1 - .004), (r - t, z1))]
    for i in range(n): f += [(i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + k + 1, i * 4 + k + 1) for k in range(3)]
    return mesh(v, f + [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)], m, parent=bot)
bump_ = [shield(RR + .012, .018, .052, 1.35, CORAL), shield(RR + .008, .056, .098, .62, DARK)]
EYE = mat("eye", "#bff4ff", .3, glow=9.); eyes = []
for s in (-1, 1): e = mover(); e.parent = bot; eyes.append(e); q = s * .2; o = ball((0, 0, 0), .0125, EYE, (.25, 1, 1), parent=e); e.location = ((RR + .009) * math.cos(q), (RR + .009) * math.sin(q), .077); e.rotation_quaternion = Euler((0, 0, q)).to_quaternion()
brush = mover(); brush.parent = bot; brush.location = (.13, .13, .012)
for i in range(3): box((.045 * math.cos(i * TAU / 3), .045 * math.sin(i * TAU / 3), 0), (.09, .008, .004), DARK, (0, 0, i * TAU / 3), bevel=0, parent=brush)
for s in (-1, 1): cyl((-.02, s * .15, .03), .03, .025, DARK, (pi / 2, 0, 0), parent=bot)

# ---------------------------------------------------------------- what happens
def path(keys, t):   # x, y, heading, eased between moments
    for (a, p), (b, q) in zip(keys, keys[1:]):
        if t < b: f = soft((t - a) / (b - a)); return [mix(u, w, f) for u, w in zip(p, q)]
    return list(keys[-1][1])
def drive(x, y, a, tilt=0): put(bot, At(x, y, 0) @ Rz(a) @ Ry(tilt)); brush.rotation_quaternion = Euler((0, 0, 40 * NOW)).to_quaternion()
def look_eyes(open_=1., side=0.):
    for i, e in enumerate(eyes): q = (-1, 1)[i] * .2 + side; e.location = ((RR + .009) * math.cos(q), (RR + .009) * math.sin(q), .077); e.rotation_quaternion = Euler((0, 0, q)).to_quaternion(); e.scale = (1, 1, max(.12, open_))
def rock(a, heading):   # the vase leans by a, over the edge of its foot, towards heading
    e = .1 * (1 if a >= 0 else -1); return At(0, 0, PH) @ Rz(heading) @ At(e) @ Ry(a) @ At(-e) @ Rz(-heading)
# the fall, worked out once: slowly, then all at once
FALL, HEAD = [], pi + .75; th, w, dt = .05, .16, 1 / 480; M = None; pos = vel = None; t = 0
while True:
    if pos is None:
        w += 11.5 * math.sin(th) * dt; th += w * dt; M = rock(th, HEAD)
        if th > 1.15: c = V((0, 0, .42)); pos = M @ c; vel = (pos - rock(th - w * dt, HEAD) @ c) / dt
    else: vel.z -= 9.8 * dt; pos = pos + vel * dt; th += w * .8 * dt; Mr = Rz(HEAD) @ Ry(th) @ Rz(-HEAD); M = At(*pos) @ Mr @ At(0, 0, -.42)
    FALL.append(M.copy()); t += dt
    if pos is not None and min((M @ V((r * math.cos(a), r * math.sin(a), z))).z for r, z in PRO for a in (0, 1, 2, 3, 4, 5, 6)) < .002: break
CRASH = HIT + len(FALL) * dt; SPOT = FALL[-1] @ V((0, 0, .42)); print("hit", HIT, "crash", round(CRASH, 2), "at", [round(x, 2) for x in SPOT], flush=True)
ROB3 = [(T3, (-.42, -.1, .1)), (T3 + 1.25, (-1.75, -.24, .1)), (HIT - .42, (-1.8, -.245, .1)), (HIT, (-.415, -.1, .1))]
SWEEP = T5
def robot3(t):
    if t < HIT - .42: x, y, a = path(ROB3, t); return x, y, a, 0
    if t < HIT: q = (t - HIT + .42) / .42; return mix(-1.8, -.415, q ** 1.7), mix(-.245, -.1, q ** 1.7), .1, -.03
    q = t - HIT
    if t < SWEEP: turn = soft((t - CRASH - .55) / .5); return -.415 - .95 * out(q / .8), -.1 - .1 * out(q / .8), .1 - 1.45 * turn, .1 * math.exp(-9 * q) * math.sin(q * 30)
    k = [(SWEEP - .1, (-1.0, -.42, -1.45)), (SWEEP + .5, (-1.02, -.62, -.25)), (SWEEP + 1.4, (.0, -.78, .02)), (SWEEP + 2.5, (3.6, -.86, .0))]; x, y, a = path(k, t); return x, y, a, 0
cam = camera((0, -4, 1), (0, 0, 1), 35, 4); 
def look(at, to, lens, fstop, focus): cam.location = at; cam.rotation_euler = (V(to) - V(at)).to_track_quat("-Z", "Y").to_euler(); cam.data.lens = lens; cam.data.dof.aperture_fstop = fstop; cam.data.dof.focus_distance = (V(focus) - V(at)).length
FAR = At(0, 0, -50)
def hide_pieces(P):
    for p in P: put(p["e"], FAR)
def one(t, d):   # it comes in, low behind it
    t *= 1.32; p = out(t / 3.9); y = mix(-3.2, -.95, .55 * soft(t / 4.6) + .45 * clamp(t / 4.2)); x = mix(.42, .0, soft(t / 2.6)); drive(x + .05 * math.sin(t * 2.2), y, pi / 2 + .16 * math.cos(t * 2.2) - .1 * (1 - p)); look_eyes(); put(vase, rock(0, 0)); put(PL, Matrix())
    look((.0 + .1 * t, y - 1.75 + .1 * t, .55 + .02 * t), (0, 0, .52 - .015 * t), 27, 3.6, (x, y, .1))
def plate(t, d):
    drive(.0, -.62, pi / 2); put(vase, rock(0, 0)); put(PL, Matrix()); look((.16 - .1 * t, -.98 + .03 * t, .36), (.0, -.2, .312 + .012 * t), 50, 2.8, (0, -.21, .31))
def nudge(t, d):   # it comes from the left and bumps, the vase rocks and stays
    q = NOW - NUDGE
    if q < 0: x = mix(-.95, -.415, clamp(t / (NUDGE - T2)) ** 1.15); tilt = 0
    else: x = -.415 - .13 * out(q / .35) + .06 * soft((q - .5) / .5); tilt = .1 * math.exp(-9 * q) * math.sin(q * 30)
    drive(x, -.1, .1, tilt); up = soft((q - .3) / .3); look_eyes(1 + .35 * up - (1.3 if 1.02 < q < 1.12 else 0)); put(PL, At(.012 * out(max(0, q) / .08) if q > 0 else 0)); a = .15 * math.exp(-1.35 * q) * math.sin(q * TAU / (2 * BEAT)) * clamp(q / .04) if q > 0 else 0; put(vase, At(.012 if q > 0 else 0) @ rock(a, .35) @ Rz(.5 * out(max(0, q) / 1.6)))
    look((-1.22 + .06 * t, -2.2 + .07 * t, .5), (-.2, -.02, .66), 29, 3.6, (-.12, -.2, .4))
def fall(t, d):
    x, y, a, tilt = robot3(NOW); drive(x, y, a, tilt); q = NOW - HIT; e = NOW - CRASH; blink = any(b < e < b + .09 for b in (1.0, 1.3, 2.35)); look_eyes(.12 if blink else (1.3 if 0 < e < 2.9 else 1)); put(PL, At(.012 + (.02 * out(q / .08) if q > 0 else 0))); base = At(.012) @ rock(.02 * math.exp(-4 * t) * math.sin(t * 7), .35) @ Rz(.5)
    if e >= 0: put(vase, FAR)
    elif q > 0: put(vase, At(.012) @ FALL[min(len(FALL) - 1, int(q / dt))] @ Rz(.5))
    else: put(vase, base)
    if e >= 0:
        for p, at, R_ in fly(PIECES, At(.012) @ FALL[-1] @ Rz(.5), vel, e):
            k = 1.0
            if NOW > SWEEP:   # what it has driven over is gone
                for i in range(int((NOW - SWEEP) * 24) + 1):
                    bx, by, _, _ = robot3(SWEEP + i / 24)
                    if (bx - at.x) ** 2 + (by - at.y) ** 2 < .19 ** 2: k = 0; break
            put(p["e"], At(*at) @ R_.to_4x4() if k else FAR)
    e2 = NOW - CRASH2
    if e2 >= 0: [put(p["e"], At(*at) @ R_.to_4x4()) for p, at, R_ in fly(PIECES2, At(2.3, -.8, .12) @ Ry(-1.5), V((-3.6, .1, 0)), e2, spread=2.2, up=2.2, seed=300)]
    sh = (.022 * math.exp(-7 * e) * math.sin(e * 60) if e > 0 else 0) + (.02 * math.exp(-6 * e2) * math.sin(e2 * 60) if e2 > 0 else 0); p = soft((NOW - T3) / 3.2); s = soft((e - .5) / 1.6); NOW > T5 - .02 and put(PL, At(.03))
    look((mix(-.6, -.5, p), mix(-3.9, -3.35, p) - .1 * s, mix(.6, .62, p)), (mix(-.55, -.45, p), 0, mix(.7, .74, p) + .1 * s + sh), 32, 5.6, (-.4, -.35, .4))
def bug(t, d):   # it finds what was on it
    put(PL, FAR); put(vase, FAR); c = V((-.9, -.98, .058)); lean = V((.12, -.78, .62)).normalized(); R_ = bn.rotation_difference(lean).to_matrix().to_4x4(); up = R_.to_3x3() @ V((0, 0, 1)); side = lean.cross(V((0, 0, 1))).normalized(); R_ = Matrix.Rotation(math.atan2(up.dot(side), up.dot(side.cross(lean))) * 1.0 - .12, 4, lean) @ R_; put(BUG, At(*c) @ R_)
    for p, at, r3 in fly(PIECES, At(.012) @ FALL[-1] @ Rz(.5), vel, 9): put(p["e"], At(*at) @ r3.to_4x4() if (at.x - c.x) ** 2 + (at.y - c.y) ** 2 > .17 ** 2 and at.y > -1.12 and not (abs(at.x + .64) < .27 and -.75 < at.y) else FAR)
    f = out(t / .75); y = mix(-.0, -.56, f); drive(-.64, y, -pi / 2 - .3 + .22 * math.sin(max(0, t - .6) * 5) * math.exp(-1.2 * max(0, t - .6))); look_eyes(.12 if 1.15 < t < 1.24 or 1.38 < t < 1.46 else 1.25)
    look((-.84 + .04 * t, -1.8 + .06 * t, .33), (-.74, -.8, .14 + .01 * t), 44, 5, (-.8, -.9, .06))
CRASH2 = CRASH + 6.5; SHOTS = [(0, one), (T1, plate), (T2, nudge), (T3, fall), (T4, bug), (T5, fall)]
def scene(k):   # the state now and one picture later, so that quick things blur
    global NOW
    now = k / 24 + 1e-6; at, fn = [s for s in SHOTS if now >= s[0] - 1e-3][-1]; last = {}
    if fn is not fall or now < CRASH: hide_pieces(PIECES)
    put(BUG, FAR)
    if now < CRASH2: hide_pieces(PIECES2)
    for d in (1, 0):
        NOW = now + d / 24
        if (now < CRASH <= NOW) or (now < CRASH2 <= NOW): NOW = now
        fn(NOW - at, d)
        for o in MOVE:
            if d == 0 and abs(o.location.z - (last[o][1].z)) > 20: last[o] = None
            q = o.rotation_quaternion
            if d == 0 and last[o] and q.dot(last[o][0]) < 0: o.rotation_quaternion = -q
            if d == 1: last[o] = (o.rotation_quaternion.copy(), o.location.copy())
            for p in ("location", "rotation_quaternion", "scale"): o.keyframe_insert(p, frame=1 + d); last[o] is None and o.keyframe_insert(p, frame=2)
        for p in ("location", "rotation_euler"): cam.keyframe_insert(p, frame=1 + d)
    for o in MOVE + [cam]: linear(o)
    S.frame_set(1); S.render.motion_blur_position = "START"
if __name__ == "__main__":
    OUTD = os.environ.get("OUT", HERE + "/out"); os.makedirs(OUTD, exist_ok=True); w = int(os.environ.get("WIDE", 1280)); S.render.resolution_x = w; S.render.resolution_y = w * 9 // 16; S.render.threads_mode = "FIXED" if os.environ.get("THREADS") else "AUTO"; S.render.threads = int(os.environ.get("THREADS", 4)); S.cycles.samples = int(os.environ.get("SPP", 40)); kind = os.environ.get("KIND", "WEBP"); S.render.image_settings.file_format = kind; S.render.image_settings.quality = 90; ext = {"WEBP": "webp", "JPEG": "jpg", "PNG": "png"}[kind]; step = int(os.environ.get("STEP", 1)); part = [int(x) for x in os.environ.get("PART", "0/1").split("/")]
    todo = [int(a) if "s" not in a else round(float(a.strip("s")) * 24) for a in sys.argv[1:]] or list(range(0, LAST, step))[part[0]::part[1]]
    for k in todo:
        p = f"{OUTD}/{k:03d}.{ext}"
        if os.path.exists(p) and len(sys.argv) < 2: continue
        t = time.time(); scene(k); S.render.filepath = p; bpy.ops.render.render(write_still=True); print(k, round(time.time() - t, 1), "s", flush=True)
