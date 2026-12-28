# Underway's model city, drawn with Blender. scene.json.gz holds the page's own houses, rails, trains and camera for each frame.
#   python city.py 36 195 | all      WIDE=1920 SPP=16 MODE=full|plain (plain: the page's own shapes and colours, only the light is Blender's)
import bpy, math, json, gzip, sys, os, time, random
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get("OUT") or f"{HERE}/out"; FULL = os.environ.get("MODE", "full") == "full"
S = json.load(gzip.open(f"{HERE}/scene.json.gz")); D = bpy.data; R = random.Random(7); N = len(S["frames"])
HAZE = "#ddd3c0"
def srgb(h): return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)) + (1,)
def river(z): return 26 + 7 * np.sin(z / 34)
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; col = s.collection
s.render.engine = "CYCLES"; c = s.cycles; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"; c.denoising_use_gpu = True; c.use_adaptive_sampling = True; c.adaptive_threshold = .04; c.samples = int(os.environ.get("SPP", 16)); c.max_bounces = 5; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False
try:
    p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
    for d in p.devices: d.use = d.type == "METAL"
    if any(d.use for d in p.devices): c.device = "GPU"
except Exception: pass
w = int(os.environ.get("WIDE", 1920)); s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.render.fps = 30; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.render.use_persistent_data = True
s.view_settings.view_transform = "Khronos PBR Neutral"; s.view_settings.exposure = float(os.environ.get("EXPO", .1))

# ---------------------------------------------------------------- materials
def mat(name, color=None, rough=.6, metal=0., coat=0., attr=None, dirt=0., dscale=1.5, bump=0., bscale=30., haze=.5, glow=0., spec=.5, color2=None):
    m = D.materials.new(name); m.use_nodes = True; t = m.node_tree; L = t.links.new; b = t.nodes["Principled BSDF"]; i = b.inputs; new = t.nodes.new
    i["Roughness"].default_value = rough; i["Metallic"].default_value = metal; i["Coat Weight"].default_value = coat; i["Coat Roughness"].default_value = .06; i["Specular IOR Level"].default_value = spec
    if color: i["Base Color"].default_value = srgb(color)
    src = None
    if attr == "object": n = new("ShaderNodeObjectInfo"); src = n.outputs["Color"]
    elif attr: n = new("ShaderNodeAttribute"); n.attribute_name = attr; src = n.outputs["Color"]
    geo = new("ShaderNodeNewGeometry")
    if attr == "object" or name in ("paint", "roofgrey"): geo_out = new("ShaderNodeTexCoord").outputs["Object"]
    else: geo_out = geo.outputs["Position"]
    def noise(sc, det=6): x = new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = sc; x.inputs["Detail"].default_value = det; L(geo_out, x.inputs["Vector"]); return x.outputs[0]
    if FULL and dirt:
        mx = new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MIX" if color2 else "MULTIPLY"; r = new("ShaderNodeMapRange"); r.inputs[1].default_value = .35; r.inputs[2].default_value = .68; r.inputs[4].default_value = dirt; L(noise(dscale), r.inputs[0]); L(r.outputs[0], mx.inputs[0])
        if src: L(src, mx.inputs[6])
        else: mx.inputs[6].default_value = srgb(color)
        mx.inputs[7].default_value = srgb(color2 or "#8a7c6a"); src = mx.outputs[2]
    if src: L(src, i["Base Color"])
    if FULL and bump: q = new("ShaderNodeBump"); q.inputs["Strength"].default_value = bump; q.inputs["Distance"].default_value = .03; L(noise(bscale, 4), q.inputs["Height"]); L(q.outputs[0], i["Normal"])
    if glow: i["Emission Color"].default_value = srgb(color); i["Emission Strength"].default_value = glow
    if haze: # far things pale towards the paper, as in the page, so that the coloured lines stand out
        lp, cd, r, a, e, x = [new(k) for k in ("ShaderNodeLightPath", "ShaderNodeCameraData", "ShaderNodeMapRange", "ShaderNodeMath", "ShaderNodeEmission", "ShaderNodeMixShader")]
        r.interpolation_type = "SMOOTHSTEP"; r.inputs[1].default_value = 18; r.inputs[2].default_value = 90; r.inputs[4].default_value = haze; L(cd.outputs["View Distance"], r.inputs[0]); a.operation = "MULTIPLY"; L(r.outputs[0], a.inputs[0]); L(lp.outputs["Is Camera Ray"], a.inputs[1])
        e.inputs[0].default_value = srgb(HAZE); e.inputs[1].default_value = .92; L(a.outputs[0], x.inputs[0]); L(b.outputs[0], x.inputs[1]); L(e.outputs[0], x.inputs[2]); L(x.outputs[0], t.nodes["Material Output"].inputs["Surface"])
    return m
M = dict(
    wall=mat("wall", attr="tint", rough=.85, dirt=.35, dscale=.9, bump=.25, bscale=28),
    glass=mat("glass", "#1c2830" if FULL else "#c4b8a2", rough=.08 if FULL else .8, haze=.62, spec=.8),
    roof=mat("roof", attr="tint", rough=.8, dirt=.4, dscale=2.2, bump=.5, bscale=22),
    ground=mat("ground", "#8f877c", rough=.95) if not FULL else mat("ground", "#7d9150", color2="#a39a66", dirt=1., dscale=.35, rough=1., bump=.9, bscale=14),
    road=mat("road", "#6f6b66", rough=.9, dirt=.35, dscale=1.2, bump=.5, bscale=45), kerb=mat("kerb", "#b9ae9d" if FULL else "#a89c8a", rough=.85, dirt=.3, bump=.3, bscale=18), line=mat("line", "#e8e2d4", rough=.8, dirt=.3, dscale=6), lawn=mat("lawn", "#7f9a4e" if FULL else "#93a86b", color2="#93a862", dirt=1., dscale=1.4, rough=1., bump=1., bscale=30),
    water=mat("water", "#1b86a3" if FULL else "#4f86a0", rough=.05 if FULL else .4, bump=.35, bscale=1.6, haze=.25, spec=.6), quay=mat("quay", "#b3a792", rough=.85, dirt=.5, bump=.4, bscale=9),
    concrete=mat("concrete", "#cdc2b0", rough=.8, dirt=.45, dscale=1.1, bump=.3, bscale=20, haze=.3), deck=mat("deck", "#4a4a52", rough=.9, haze=.15), ballast=mat("ballast", "#57524c", color2="#7a7268", dirt=1., dscale=16, rough=1., bump=1., bscale=26, haze=.15), sleeper=mat("sleeper", "#6d6257", rough=.9, dirt=.4, haze=.15), steel=mat("steel", "#b9b6b0", rough=.28, metal=1., haze=.15),
    paint=mat("paint", attr="object", rough=.35, coat=.7 if FULL else 0, dirt=.18, dscale=3., haze=0), pale=mat("pale", "#e4e2da", rough=.4, coat=.4 if FULL else 0, haze=0), window=mat("window", "#0d1318", rough=.04, spec=.9, haze=0), dark=mat("dark", "#1b1b1f", rough=.6, haze=0), roofgrey=mat("roofgrey", "#a9a8a4", rough=.6, dirt=.4, haze=0), lamp=mat("lamp", "#fff1d0", glow=9., haze=0),
    leaf=mat("leaf", attr="object", rough=.9, haze=.45), trunk=mat("trunk", "#6b5340", rough=.9), car=mat("car", attr="object", rough=.3, coat=.6, haze=.4), yellow=mat("yellow", "#e0b23a", rough=.7, haze=.3),
    red=mat("red", "#ff2a18", glow=14., haze=0), green=mat("green", "#1fe07a", glow=0., haze=0))
KEYS = list(M)

# ---------------------------------------------------------------- shapes: heaps of quads, each with a material and a tint
class Heap:
    def __init__(s): s.q, s.m, s.t = [], [], []
    def add(s, quads, m, tint=(1, 1, 1)): quads = np.asarray(quads, float).reshape(-1, 4, 3); s.q.append(quads); s.m.append(np.full(len(quads), KEYS.index(m))); s.t.append(np.tile(np.asarray(tint, float)[:3], (len(quads), 1)))
    def box(s, at, size, m, tint=(1, 1, 1), turn=0., bottom=False, taper=1.):
        x, h, z = size[0] / 2, size[1], size[2] / 2; a, b = x * taper, z * taper; v = [(-x, 0, z), (x, 0, z), (x, 0, -z), (-x, 0, -z), (-a, h, b), (a, h, b), (a, h, -b), (-a, h, -b)]; f = [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)] + ([(3, 2, 1, 0)] if bottom else []); s.add(place(np.array([[v[i] for i in q] for q in f]), at, turn), m, tint)
    def mesh(s, name, smooth=None):
        q = np.concatenate(s.q); mi = np.concatenate(s.m); n = len(q); v = np.stack([q[..., 0], -q[..., 2], q[..., 1]], -1).reshape(-1, 3); me = D.meshes.new(name); me.vertices.add(n * 4); me.vertices.foreach_set("co", v.ravel()); me.loops.add(n * 4); me.loops.foreach_set("vertex_index", np.arange(n * 4)); me.polygons.add(n); me.polygons.foreach_set("loop_start", np.arange(n) * 4)
        used = sorted(set(mi)); [me.materials.append(M[KEYS[k]]) for k in used]; me.polygons.foreach_set("material_index", np.searchsorted(used, mi)); a = me.attributes.new("tint", "FLOAT_COLOR", "FACE"); a.data.foreach_set("color", np.concatenate([np.concatenate(s.t), np.ones((n, 1))], 1).ravel()); me.update(calc_edges=True)
        if smooth:
            import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); b.to_mesh(me); b.free(); me.polygons.foreach_set("use_smooth", np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=smooth)
        else: me.polygons.foreach_set("use_smooth", np.zeros(n, bool))
        return me
def place(q, at, turn): c, k = math.cos(turn), math.sin(turn); return np.stack([at[0] + q[..., 0] * c - q[..., 2] * k, at[1] + q[..., 1], at[2] + q[..., 0] * k + q[..., 2] * c], -1)
def obj(me, name="o"): o = D.objects.new(name, me); col.objects.link(o); return o
def facade(width, y0, y1, cols, rows, u, v, deep):
    """A wall in its own plane (u across, v up, w outwards) with sunk windows: frame quads, reveal quads, glass quads."""
    cw, ch = width / cols, (y1 - y0) / rows; X, Y = np.meshgrid(-width / 2 + np.arange(cols) * cw, y0 + np.arange(rows) * ch); X, Y = X.ravel(), Y.ravel(); q = lambda *p: np.stack([np.stack([X + a * cw, Y + b * ch, np.full(len(X), w)], -1) for a, b, w in p], 1)
    a, b = u; c, d = v; frame = [q((0, 0, 0), (1, 0, 0), (b, c, 0), (a, c, 0)), q((1, 0, 0), (1, 1, 0), (b, d, 0), (b, c, 0)), q((1, 1, 0), (0, 1, 0), (a, d, 0), (b, d, 0)), q((0, 1, 0), (0, 0, 0), (a, c, 0), (a, d, 0))]
    e = -deep; rev = [q((a, c, 0), (b, c, 0), (b, c, e), (a, c, e)), q((b, c, 0), (b, d, 0), (b, d, e), (b, c, e)), q((b, d, 0), (a, d, 0), (a, d, e), (b, d, e)), q((a, d, 0), (a, c, 0), (a, c, e), (a, d, e))]; return np.concatenate(frame + (rev if deep else [])), q((a, c, e), (b, c, e), (b, d, e), (a, d, e))
SIDE = [lambda q, w, d: np.stack([q[..., 0], q[..., 1], d / 2 + q[..., 2]], -1), lambda q, w, d: np.stack([-q[..., 0], q[..., 1], -d / 2 - q[..., 2]], -1), lambda q, w, d: np.stack([w / 2 + q[..., 2], q[..., 1], -q[..., 0]], -1), lambda q, w, d: np.stack([-w / 2 - q[..., 2], q[..., 1], q[..., 0]], -1)]
strip = lambda w, a, b, z=0: np.array([[(-w / 2, a, z), (w / 2, a, z), (w / 2, b, z), (-w / 2, b, z)]])

things = np.array(S["still"]).reshape(-1, 12); lin = [np.array(l["pts"]) for l in S["lines"]]; allp = np.concatenate([l[::2, :2] for l in lin])
def far(x, z): return np.sqrt(((allp - (x, z)) ** 2).sum(1).min())
city = Heap(); homes = []
WALLS = ["#e6dccb", "#d8cbb6", "#efe7d9", "#dcc4a8", "#d9cfc4", "#e3d2bd", "#c9bba9", "#d6b99f"]; ROOFS = ["#8d8479", "#9a8f83", "#756f6a", "#a3907c"]
for i, (x, y, z, turn, wd, h, dp, kind, r, g, b, _) in enumerate(things):
    if wd > 100 or kind == 4: continue
    if abs(h - .09) < 1e-6: # a block's pavement
        park = g > r * 1.05
        if FULL: city.box((x, 0, z), (wd, .07, dp), "kerb", turn=turn); city.box((x, .07, z), (wd - .5, .025, dp - .5), "lawn" if park else "kerb", turn=turn)
        else: city.box((x, 0, z), (wd, h, dp), "lawn" if park else "kerb", turn=turn)
    elif kind == 0:
        homes.append((x, z)); q = R.random(); tint = srgb(WALLS[int(R.random() * 8)])[:3] if FULL else (r, g, b); roof = srgb(ROOFS[int(R.random() * 4)])[:3] if FULL else tint
        gable = FULL and h < 2.1 and q < .5; top = h if gable or not FULL else h + .1; rows = max(1, round((h - .12) / (.5 if q > .25 else .42))); deep = .05 if FULL else 0
        ribbon = FULL and h > 2.6 and q > .6; u = (.04, .96) if ribbon else (.24 + .06 * q, .76 - .06 * q); v = (.28, .8) if FULL else (.25, .72)
        for k, f in enumerate(SIDE):
            L = wd if k < 2 else dp; fr, gl = facade(L, .12, h - .06, max(2, round(L / (.6 if not ribbon else .9))), rows, u, v, deep); go = lambda a: place(f(a, wd, dp), (x, y, z), turn); city.add(go(fr), "wall", tint); city.add(go(gl), "glass"); city.add(go(strip(L, 0, .12)), "wall", np.array(tint) * (.72 if FULL else .85)); city.add(go(strip(L, h - .06, top)), "wall", tint)
        a, b = wd / 2, dp / 2
        if gable: # a pitched roof with eaves
            e, t = .1, .5 + .25 * q; A, B = a + e, b + e; lo, hi = h - .03, h + t; rf = [[(-A, lo, B), (A, lo, B), (A, hi, 0), (-A, hi, 0)], [(A, lo, -B), (-A, lo, -B), (-A, hi, 0), (A, hi, 0)], [(-A, lo - .05, B), (A, lo - .05, B), (A, lo, B), (-A, lo, B)], [(A, lo - .05, -B), (-A, lo - .05, -B), (-A, lo, -B), (A, lo, -B)]]; city.add(place(np.array(rf), (x, y, z), turn), "roof", roof); ga = [[(a, h, b), (a, h, -b), (a, hi - .06, 0), (a, hi - .06, 0)], [(-a, h, -b), (-a, h, b), (-a, hi - .06, 0), (-a, hi - .06, 0)]]
            for gq in ga: city.add(place(np.array([gq]) + np.array([0, 0, 0]), (x, y, z), turn), "wall", tint)
            city.box((x, y + h + t * .3, z), (.22, t * .7 + .2, .3), "wall", np.array(tint) * .7, turn)
        elif FULL: # a flat roof behind a low wall, with machines on it
            n = .1; P = lambda A, B, Y: [(-A, Y, B), (A, Y, B), (A, Y, -B), (-A, Y, -B)]; o, inn, dn = P(a, b, top), P(a - n, b - n, top), P(a - n, b - n, h - .06); rim = [[o[j], o[(j + 1) % 4], inn[(j + 1) % 4], inn[j]] for j in range(4)] + [[inn[j], inn[(j + 1) % 4], dn[(j + 1) % 4], dn[j]] for j in range(4)]; city.add(place(np.array(rim), (x, y, z), turn), "wall", np.array(tint) * .95); city.add(place(np.array([dn]), (x, y, z), turn), "roof", roof)
            for _ in range(1 + int(q * 4)): px, pz = (R.random() - .5) * (wd - 1), (R.random() - .5) * (dp - 1); cx, kx = math.cos(turn), math.sin(turn); sz = .18 + R.random() * .35; city.box((x + px * cx - pz * kx, y + h - .06, z + px * kx + pz * cx), (sz, .1 + R.random() * .2, .18 + R.random() * .3), "roofgrey", turn=turn)
        else: city.add(place(np.array([[(-a, h, b), (a, h, b), (a, h, -b), (-a, h, -b)]]), (x, y, z), turn), "wall", tint)
    elif abs(wd - .7) < 1e-6 and not FULL: city.box((x, y, z), (wd, h, dp), "wall", (r, g, b), turn)
homes = np.array(homes); trees = [(x, z, h) for x, y, z, t, wd, h, dp, k, *_ in things if abs(wd - .6) < 1e-6 and abs(dp - .6) < 1e-6]

# ground in two halves, quays, water
E = 450; zs = np.arange(-E, E, 2.); half = 6.75
land = [[(-E, 0, b), (river(b) - half, 0, b), (river(a) - half, 0, a), (-E, 0, a)] for a, b in zip(zs, zs + 2)] + [[(river(b) + half, 0, b), (E, 0, b), (E, 0, a), (river(a) + half, 0, a)] for a, b in zip(zs, zs + 2)]; city.add(land, "ground"); lv = -.55 if FULL else -.02; city.add([[(-E, lv, E), (E, lv, E), (E, lv, -E), (-E, lv, -E)]], "water")
if FULL:
    for m in (-1, 1): # a stone wall, a walk along the water
        q = lambda k, Y: [(river(zs + d) + m * k, Y, zs + d) for d in (0, 2)]
        for (k0, y0), (k1, y1) in (((half - .05, -1.), (half - .05, .16)), ((half - .05, .16), (half + .2, .16)), ((half + .2, .16), (half + .2, .05)), ((half + .2, .05), (half + 1.3, .05)), ((half + 1.3, .05), (half + 1.3, 0))): a, b = q(k0, y0), q(k1, y1); V = lambda p: np.stack([p[0], np.full(len(zs), p[1]), p[2]], -1); city.add(np.stack([V(a[0]), V(a[1]), V(b[1]), V(b[0])], 1), "quay")
    # streets between the blocks, with dashes and cars; bushes and trees on what is left
    cars, wild = [], []
    for i in range(-26, 27):
        for j in range(-17, 18):
            X, Z = i * 7.4, j * 11.6; east = X > 26; t = .42 if east else -.12; cc, k = math.cos(t), math.sin(t); W = lambda u, v: (X * cc - Z * k + u * cc - v * k, X * k + Z * cc + u * k + v * cc); bx, bz = W(0, 0)
            if abs(bx - river(bz)) < 9.5 or (bx > river(bz)) != east: continue
            for (u, v, a, b) in ((3.7, 0, 1.4, 11.6), (0, 5.8, 7.4, 1.4)):
                p = W(u, v)
                if abs(p[0] - river(p[1])) < half + 1.3 + max(a, b) / 2: continue
                city.box((p[0], -.02, p[1]), (a, .026 + (.002 if a > b else 0), b), "road", turn=t); n = int(max(a, b) / 1.0)
                for d in range(n):
                    e = (d - (n - 1) / 2) * 1.0; at = W(u + (e if a > b else 0), v + (e if b > a else 0))
                    if abs(e) < max(a, b) / 2 - 1: city.box((at[0], .009, at[1]), (.42, .004, .05) if a > b else (.05, .004, .42), "line", turn=t)
                if R.random() < .55: e = (R.random() - .5) * (max(a, b) - 2.5); m = R.choice((-1, 1)) * .33; at = W(u + (e if a > b else m), v + (e if b > a else m)); cars.append((*at, t + (0 if a > b else math.pi / 2) + (0 if (m > 0) == (a > b) else math.pi)))
            for _ in range(16): p = W((R.random() - .5) * 5.4, (R.random() - .5) * 9.4); wild.append(p)
    for x, z in wild:
        if far(x, z) > 1.75 and np.abs(homes - (x, z)).max(1).min() > 1.75 and abs(x - river(z)) > 8.6: trees.append((x, z, .45 + R.random() ** 2 * .9))
obj(city.mesh("city"), "city"); print("houses", len(homes), "trees", len(trees), flush=True)
def tree(seed):
    r = random.Random(seed); h = Heap(); h.box((0, 0, 0), (.07, .5, .07), "trunk", taper=.7); blobs = [(0, .62, 0, .3)] + [((r.random() - .5) * .34, .5 + r.random() * .34, (r.random() - .5) * .34, .16 + r.random() * .1) for _ in range(5)]; q = []
    for bx, by, bz, rad in blobs:
        for _ in range(int(rad * 1900)):
            d = np.array([r.gauss(0, 1) for _ in range(3)]); d /= np.linalg.norm(d); p = np.array([bx, by, bz]) + d * rad * (.8 + .25 * r.random()); u = np.cross(d, [r.random(), r.random(), r.random()]); u /= np.linalg.norm(u); v = np.cross(d, u) + d * (r.random() - .5); e = .032; q.append([p - u * e - v * e, p + u * e - v * e, p + u * e + v * e, p - u * e + v * e])
    h.add(q, "leaf"); return h.mesh("tree")
if FULL:
    TR = [tree(k) for k in range(5)]
    for x, z, h in trees: o = obj(R.choice(TR)); o.location = (x, -z, .05); k = h * .95; o.scale = (k * (.85 + .4 * R.random()),) * 2 + (k,); o.rotation_euler = (0, 0, R.random() * 6.3); g = R.random(); o.color = (.10 + .10 * g, .19 + .08 * g, .045 + .02 * g, 1)
    h = Heap(); h.box((0, .05, 0), (.56, .1, .25), "car", taper=.96); h.box((-.03, .15, 0), (.34, .085, .22), "window", taper=.78); h.box((-.03, .235, 0), (.25, .008, .165), "car")
    for a in (-.17, .17): h.box((a, 0, 0), (.1, .09, .265), "dark")
    h.box((.278, .09, .08), (.008, .03, .05), "pale"); h.box((.278, .09, -.08), (.008, .03, .05), "pale"); CAR = h.mesh("car"); PAL = ["#e9e6df", "#3b4046", "#8b99a3", "#c9c2b4", "#5e6d78", "#b9a48a", "#22262b"]
    for x, z, t in cars: o = obj(CAR); o.location = (x, -z, .01); o.rotation_euler = (0, 0, -t); o.color = srgb(R.choice(PAL))
else:
    h = Heap(); [h.box((x, 0, z), (.6, t, .6), "lawn") for x, z, t in trees]; obj(h.mesh("trees"))

# ---------------------------------------------------------------- the lines
rails = Heap()
for l, p in zip(S["lines"], lin):
    y = l["high"]; x, z, dx, dz = p.T; at = lambda side, Y: np.stack([x - dz * side, np.full(len(x), Y), z + dx * side], -1)
    def sweep(profile, m):
        for (a, b), (c_, d) in zip(profile, profile[1:]): A, B = at(a, y + b), at(c_, y + d); rails.add(np.stack([A[:-1], A[1:], B[1:], B[:-1]], 1), m)
    if FULL:
        sweep([(.78, .0), (.78, .07), (.95, .07), (.95, -.16), (.6, -.3), (-.6, -.3), (-.95, -.16), (-.95, .07), (-.78, .07), (-.78, .0)], "concrete"); sweep([(.78, -.005), (.3, .01), (0, -.01), (-.3, .01), (-.78, -.005)], "ballast")
        for m in (-.65, -.3, .3, .65): sweep([(m + .02, 0), (m + .02, .045), (m - .02, .045), (m - .02, 0)], "steel")
        for k in np.arange(.2, l["long"] - .5, .25):
            q = p[int(k * 2)]; f = k * 2 % 1; n = p[int(k * 2) + 1]; X, Z = q[0] + (n[0] - q[0]) * f, q[1] + (n[1] - q[1]) * f
            for m in (-.475, .475): rails.box((X - q[3] * m, y - .01, Z + q[2] * m), (.09, .03, .52), "sleeper", turn=math.atan2(q[3], q[2]))
    else:
        sweep([(.95, 0), (.95, -.22), (-.95, -.22), (-.95, 0)], "concrete"); sweep([(.95, 0), (.88, 0)], "concrete"); sweep([(-.88, 0), (-.95, 0)], "concrete"); sweep([(.88, 0), (-.88, 0)], "deck")
        for m in (-.65, -.3, .3, .65): sweep([(m + .02, .004), (m - .02, .004)], "sleeper")
for x, y, z, turn, wd, h, dp, kind, r, g, b, _ in np.array(S["deck"]).reshape(-1, 12):
    if abs(wd - .32) < 1e-6:
        if FULL: rails.box((x, 0, z), (.34, h - .1, .62), "concrete", turn=turn); rails.box((x, h - .55, z), (.36, .44, 1.5), "concrete", turn=turn, bottom=True); rails.box((x, 0, z), (.6, .14, .95), "concrete", turn=turn)
        else: rails.box((x, 0, z), (wd, h, dp), "concrete", turn=turn)
    elif abs(wd - 9) < 1e-6:
        rails.box((x, y, z), (wd, h, dp), "concrete", turn=turn, bottom=True)
        if FULL: rails.box((x, y + h, z), (wd, .006, .09), "yellow", turn=turn)
obj(rails.mesh("rails"), "rails")

# ---------------------------------------------------------------- a carriage
def wagon(first):
    h = Heap(); W_, L_ = .74, 2.2 if FULL else 2.36; a, b = W_ / 2, L_ / 2; full = FULL
    for f in SIDE[:2]:
        fr, gl = facade(L_, .40, .73, 9, 1, (.14, .86), (.04, .92), .018 if full else 0); g = lambda q: f(q, L_, W_); h.add(g(fr), "pale"); h.add(g(gl), "window"); h.add(g(strip(L_, .29, .40)), "pale"); h.add(g(strip(L_, .10, .29)), "paint"); h.add(g(strip(L_, .73, .78)), "pale")
        if full:
            for d in (-L_ / 3, 0, L_ / 3):
                for e, wdt in ((-L_ / 9, .012), (0, .016), (L_ / 9, .012)): h.add(g(strip(wdt, .2, .77, .003) + np.array([d + e, 0, 0])), "dark")
            h.add(g(strip(L_, .305, .325, .002)), "paint")
    top = [(a, .78), (a * .99, .83), (a * .93, .89), (a * .8, .935), (a * .5, .97), (0, .98)]; top = top + [(-u, v) for u, v in top[-2::-1]]; ring = [(a * .84, .02 if not full else .08), (a, .10)] + top + [(-a, .10), (-a * .84, .02 if not full else .08)]
    for p, q in zip(top, top[1:]): h.add([[(-b, p[1], p[0]), (b, p[1], p[0]), (b, q[1], q[0]), (-b, q[1], q[0])]], "paint")
    for m in (-1, 1): h.add([[(-b * m, .1, a * m), (-b * m, .08, a * .84 * m), (b * m, .08, a * .84 * m), (b * m, .1, a * m)]], "paint")
    for m in (-1, 1): # ends: rounded in, then flat
        e = .08 if full else 0; k = .9; inner = [(u * k, .5 + (v - .5) * k) for u, v in ring]
        for p, q, p2, q2 in zip(ring, ring[1:], inner, inner[1:]): h.add([[(m * b, p[1], p[0]), (m * b, q[1], q[0]), (m * (b + e), q2[1], q2[0]), (m * (b + e), p2[1], p2[0])]], "paint")
        for i in range(len(inner) // 2): p, q, r, t = inner[i], inner[i + 1], inner[-2 - i], inner[-1 - i]; h.add([[(m * (b + e), v, u) for u, v in (p, q, r, t)]], "paint")
        X = b + e + .004; h.add([[(m * X, .40, .27), (m * X, .40, -.27), (m * X, .80, -.24), (m * X, .80, .24)]], "window")
        if full: h.box((m * X, .1, 0), (.03, .1, .5), "dark")
    if first:
        for z in (-.2, .2): X = b + (.08 if full else 0) + .01; h.add([[(X, .30 + .045 * math.sin(t), z + .045 * math.cos(t)) for t in (q, q + .785, q + 1.57, q + 2.356)] for q in (0, math.pi)], "lamp"); h.add([[(X, .30 + .045 * math.sin(t), z + .045 * math.cos(t)) for t in (0, 2.356, math.pi, 5.5)]], "lamp")
    if full:
        h.box((0, .03, 0), (1.9, .08, .46), "dark"); h.box((-1.25, .14, 0), (.3, .62, .5), "dark")
        for e in (-.75, .75):
            h.box((e, .02, 0), (.52, .09, .5), "dark")
            for d in (-.15, .15):
                for z in (-.18, .18): n = 14; c_ = [(e + d + .07 * math.cos(t * math.tau / n), .075 + .07 * math.sin(t * math.tau / n)) for t in range(n + 1)]; [h.add([[(p[0], p[1], z - .02), (q[0], q[1], z - .02), (q[0], q[1], z + .02), (p[0], p[1], z + .02)]], "steel") for p, q in zip(c_, c_[1:])]
        for e in (-.62, .62):
            h.box((e, .955, 0), (.52, .055, .34), "roofgrey", taper=.94); [h.box((e + d, 1.008, 0), (.05, .006, .26), "dark") for d in (-.16, -.08, 0, .08, .16)]
        for z in (-.24, .24): h.box((0, .925, z), (2.1, .02, .018), "paint")
    return h.mesh("wagon", smooth=.5)
FRONT, REST = wagon(True), wagon(False)
def curve(o, path, i, values, kind=1):
    if not o.animation_data: o.animation_data_create(); o.animation_data.action = D.actions.new("a")
    fc = o.animation_data.action.fcurve_ensure_for_datablock(o, path, index=i); k = fc.keyframe_points; k.add(len(values)); xy = np.empty((len(values), 2)); xy[:, 0] = np.arange(len(values)); xy[:, 1] = values; k.foreach_set("co", xy.ravel()); k.foreach_set("interpolation", np.broadcast_to(np.asarray(kind, int), (len(values),)).copy()); fc.update()
for t, T in enumerate(S["trains"]):
    paint = srgb({"#ee4e34": "#f0582c"}.get(S["lines"][T["line"]]["colour"], S["lines"][T["line"]]["colour"]))
    for i in range(T["cars"]):
        way = [f["cars"][t][i] for f in S["frames"]]; shown = np.array([v is not None for v in way]); v = np.array([v or (0, -40, 0, 0) for v in way]); o = obj(REST if i else FRONT, "wagon"); o.color = paint; jump = np.ones(N, int); mv = np.abs(np.diff(v[:, [0, 2]], axis=0)).max(1) > 4; jump[:-1][mv] = 0; ang = np.unwrap(-v[:, 3])
        for k, val in enumerate((v[:, 0], -v[:, 2], v[:, 1])): curve(o, "location", k, val, jump)
        curve(o, "rotation_euler", 2, ang, jump)

# ---------------------------------------------------------------- the signal, light, camera
sx, sy, sz, sa = S["sig"]; h = Heap(); h.box((0, 0, 0), (.09, 2.1, .09), "dark"); h.box((0, 1.45, 0), (.24, 1.05, .46), "dark", bottom=True); lens = {}
face = math.atan2(-.55, .8)  # towards the camera of that shot, near enough
def disc(r, x, y, m): n = 20; pts = [(x, y + r * math.sin(t * math.tau / n), -r * math.cos(t * math.tau / n)) for t in range(n + 1)]; q = Heap(); q.add([[(x, y, 0), pts[t], pts[t + 1], pts[t + 1]] for t in range(n)], m); return q
for k, y in (("red", 2.24), ("green", 1.72)):
    o = lens[k] = obj(disc(.15, .13, y, k).mesh(k)); o.location = (sx, -sz, sy); hood = Heap(); n = 16
    for t in range(n): a, b = (math.pi * (-.1 + 1.2 * e / n) for e in (t, t + 1)); h.add([[(.12, y + .17 * math.sin(a), .17 * math.cos(a)), (.34, y + .17 * math.sin(a), .17 * math.cos(a)), (.34, y + .17 * math.sin(b), .17 * math.cos(b)), (.12, y + .17 * math.sin(b), .17 * math.cos(b))]], "dark")
sg = obj(h.mesh("signal")); sg.location = (sx, -sz, sy)
for o in (sg, *lens.values()): o.rotation_euler = (0, 0, math.atan2(-.62, -.78))
def lights(f):
    go = f / 30 > S["cut"]["go"]
    for k, on in (("red", not go), ("green", go)): M[k].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 14 if on else .0; M[k].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = srgb("#ff2a18" if k == "red" else "#18e878"); M[k].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = srgb(("#ff2a18" if k == "red" else "#18e878") if on else "#2a1614")
l = D.lights.new("sun", "SUN"); l.energy = float(os.environ.get("SUN", 4.2)); l.color = srgb("#fff0d8")[:3]; l.angle = .03; o = obj(l); o.rotation_euler = Vector((-.62, -.36, .74)).to_track_quat("Z", "Y").to_euler()
W0 = D.worlds.new("w"); s.world = W0; W0.use_nodes = True; t = W0.node_tree; bg = t.nodes["Background"]; bg.inputs[1].default_value = float(os.environ.get("SKY", .75)); tc, sp, r = [t.nodes.new(k) for k in ("ShaderNodeTexCoord", "ShaderNodeSeparateXYZ", "ShaderNodeValToRGB")]; t.links.new(tc.outputs["Generated"], sp.inputs[0]); t.links.new(sp.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].position = .0; e[0].color = srgb("#eadfca"); e[1].position = .5; e[1].color = srgb("#8fb4dc")
cam = D.cameras.new("cam"); C = obj(cam, "cam"); s.camera = C; cam.sensor_fit = "VERTICAL"; cam.angle = math.radians(34); cam.clip_start = .2; cam.clip_end = 1500; C.rotation_mode = "QUATERNION"; eye, rot, last = [], [], None
for f in S["frames"]:
    a, b = f["cam"]["eye"], f["cam"]["at"]; p = Vector((a[0], -a[2], a[1])); q = (Vector((b[0], -b[2], b[1])) - p).to_track_quat("-Z", "Y")
    if last and last.dot(q) < 0: q.negate()
    last = q; eye.append(p); rot.append(q)
for k in range(3): curve(C, "location", k, [p[k] for p in eye])
for k in range(4): curve(C, "rotation_quaternion", k, [q[k] for q in rot])
if FULL: cam.dof.use_dof = True
def before(f): d = S["frames"][f]["cam"]["d"]; cam.dof.focus_distance = d; cam.dof.aperture_fstop = cam.lens / 1000 / (.0045 * float(os.environ.get("BLUR", 1)) * d); lights(f)

args = sys.argv[1:]; frames = range(N) if args[:1] == ["all"] else [f for a in args for f in (range(*map(int, a.split("-"))) if "-" in a else [int(a)])]; os.makedirs(OUT, exist_ok=True); s.render.image_settings.file_format = "PNG"
for f in frames:
    p = f"{OUT}/{f:04d}.png"
    if os.path.exists(p) and not os.environ.get("AGAIN"): continue
    q = time.time(); before(f); s.frame_set(f); s.render.filepath = p; bpy.ops.render.render(write_still=True); print("frame", f, round(time.time() - q, 1), "s", flush=True)
