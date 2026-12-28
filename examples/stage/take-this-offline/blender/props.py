# The ball and what it meets, each photographed alone on a white floor with its shadow, all from the same place and in the same light.
#   python props.py OUT [NAME ...]      (needs `pip install bpy`; WIDE, SPP)
# Writes NAME.png and places.json: where the point (0, 0, 0) of the floor is in the picture and how many pixels a metre is. The ball's radius is 1 m.
import bpy, math, os, sys, json
from mathutils import Vector, noise
OUT = sys.argv[1]; ONLY = sys.argv[2:]; D = bpy.data
def srgb(h): h = h.lstrip("#"); return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294.6 for i in (0, 2, 4)) + (1,)
def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = int(os.environ.get("SPP", 48)); s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .05
    s.cycles.max_bounces = 5; s.render.film_transparent = True; s.view_settings.view_transform = "Standard"; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.use_persistent_data = True
    w = D.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#eef0f6"); w.node_tree.nodes["Background"].inputs[1].default_value = .62
    for at, size, power, to in (((-7, -7, 11), 6, 1000, (0, 0, 1)), ((9, -5, 7), 7, 260, (0, 0, 1)), ((0, 8, 7), 5, 150, (0, 0, 2))):
        l = D.lights.new("a", "AREA"); l.energy = power; l.size = size; o = link(D.objects.new("a", l)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.mesh.primitive_plane_add(size=80); f = bpy.context.object; f.is_shadow_catcher = True; f.name = "floor"
    return s
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mat(c, rough=.35, metal=0., coat=0., trans=0., bump=0., scale=30., sss=0.):
    m = D.materials.new("m"); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"].inputs; b["Base Color"].default_value = srgb(c); b["Roughness"].default_value = rough; b["Metallic"].default_value = metal; b["Coat Weight"].default_value = coat; b["Coat Roughness"].default_value = .05; b["Transmission Weight"].default_value = trans
    if sss: b["Subsurface Weight"].default_value = sss; b["Subsurface Radius"].default_value = (.3, .15, .1); b["Subsurface Scale"].default_value = .3
    if bump: n = m.node_tree; t = n.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; q = n.nodes.new("ShaderNodeBump"); q.inputs["Strength"].default_value = bump; q.inputs["Distance"].default_value = .03; n.links.new(t.outputs[0], q.inputs["Height"]); n.links.new(q.outputs[0], n.nodes["Principled BSDF"].inputs["Normal"])
    return m
def done(o, m, bevel=0., smooth=True, sub=0):
    o.data.materials.append(m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = 4; b.limit_method = "ANGLE"
    if sub: o.modifiers.new("s", "SUBSURF").render_levels = sub
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o
def mesh(v, f, m, **k): me = D.meshes.new("m"); me.from_pydata(v, [], f); me.validate(); me.update(); return done(link(D.objects.new("m", me)), m, **k)
def box(at, size, m, rot=(0, 0, 0), bevel=.03): x, y, z = (q / 2 for q in size); o = mesh([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel); o.location = at; o.rotation_euler = rot; return o
def lathe(P, m, at=(0, 0, 0), rot=(0, 0, 0), n=96, **k):
    v = [(r * math.cos(a * math.tau / n), r * math.sin(a * math.tau / n), z) for r, z in P for a in range(n)]; f = [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for i in range(len(P) - 1) for a in range(n)]
    f += [tuple(range(n))[::-1], tuple(range(len(v) - n, len(v)))]; o = mesh(v, f, m, **k); o.location = at; o.rotation_euler = rot; return o
def ball(at, r, m, scale=(1, 1, 1), bump=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=48, radius=r, location=at); o = bpy.context.object; o.scale = scale
    if bump:
        for v in o.data.vertices: v.co = bump(v.co.copy())
    return done(o, m)
def tube(P, r, m): c = D.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True; s = c.splines.new("NURBS"); s.points.add(len(P) - 1); [setattr(s.points[i], "co", (*p, 1)) for i, p in enumerate(P)]; s.order_u = min(4, len(P)); s.use_endpoint_u = True; o = link(D.objects.new("c", c)); c.materials.append(m); return o

WHITE = lambda: mat("#f4f4f6", .22, coat=.6)
def the_ball(): ball((0, 0, 1), 1, mat("#ffbe1f", .3, coat=.55, sss=.12))
def greg(): ball((0, 0, 1), 1, mat("#5fb9a6", .3, coat=.55, sss=.12))
def balloon():
    m = mat("#e8283c", .12, coat=.8, sss=.25); ball((0, 0, 3.0), 1.35, m, bump=lambda c: Vector((c.x * (1 + .16 * min(0, c.z / 1.35) * abs(c.z / 1.35) * 1.4), c.y * (1 + .16 * min(0, c.z / 1.35) * abs(c.z / 1.35) * 1.4), c.z * (1.0 if c.z > 0 else 1.22)))); lathe([(.02, 1.42), (.1, 1.34), (.17, 1.24), (.12, 1.23), (.02, 1.3)], m)
def pole(): g = mat("#d9a441", .22, 1.); s = mat("#dfe2e8", .3, .9); lathe([(1.0, 0), (1.0, .14), (.62, .3), (.2, .38), (.16, .5)], mat("#3b3f4a", .4), bevel=.03); lathe([(.1, .4), (.075, 8.2)], s); ball((0, 0, 8.38), .24, g); box((.17, 0, 7.9), (.3, .08, .1), g, bevel=.02)
def gauge():
    face = mat("#fbfbfd", .4); rim = mat("#2c303b", .35, coat=.4); n = 72
    def fan(r0, r1, a0, a1, y, m, d=.12, bevel=.0): k = max(6, int((a1 - a0) * 24)); v = []; [v.extend([(r * math.cos(math.pi - a), q, r * math.sin(math.pi - a) + .55) for q in (y, y + d) for r in (r0, r1)]) for a in [a0 + (a1 - a0) * i / k for i in range(k + 1)]]; f = [t for i in range(k) for t in ((4*i, 4*i+4, 4*i+5, 4*i+1), (4*i+1, 4*i+5, 4*i+7, 4*i+3), (4*i+3, 4*i+7, 4*i+6, 4*i+2), (4*i+2, 4*i+6, 4*i+4, 4*i))] + [(0, 1, 3, 2), (4*k, 4*k+2, 4*k+3, 4*k+1)]; return mesh(v, f, m, bevel=bevel, smooth=False)
    fan(.0, 3.5, 0, math.pi, .1, rim, .5); fan(.0, 3.3, 0, math.pi, .02, face, .1)
    for i, c in enumerate(("#e2483d", "#f08a3c", "#f3c63f", "#a9c94a", "#4fae5b")): fan(2.35, 3.05, math.pi * (.03 + i * .19), math.pi * (.03 + i * .19 + .175), -.04, mat(c, .35, coat=.3), .08)
    box((0, .32, .3), (7.1, .7, .6), rim, bevel=.08)
def needle(): m = mat("#1d2130", .3, coat=.5); mesh([(-.16, -.2, 0), (.16, -.2, 0), (.035, -.2, 2.75), (-.035, -.2, 2.75), (-.16, -.12, 0), (.16, -.12, 0), (.035, -.12, 2.75), (-.035, -.12, 2.75)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], m, smooth=False); lathe([(.32, -.1), (.32, .1)], mat("#e2483d", .3, coat=.5), (0, -.22, 0), (math.pi / 2, 0, 0), bevel=.04)
CARD = lambda: mat("#c8955c", .85, bump=.12, scale=60)
def carton(front, back):
    m = CARD(); inn = mat("#a87743", .9); w, d, h, t = 3.4, 2.6, 1.9, .07
    if back: box((0, d / 2, h / 2), (w, t, h), m, bevel=.01); box((-w / 2, 0, h / 2), (t, d, h), m, bevel=.01); box((w / 2, 0, h / 2), (t, d, h), m, bevel=.01); box((0, 0, t), (w, d, t), inn, bevel=.01); box((-w / 2 - .42, 0, h - .32), (1.05, d, t), m, (0, -.72, 0), .01); box((w / 2 + .42, 0, h - .32), (1.05, d, t), m, (0, .72, 0), .01); box((0, d / 2 + .3, h + .3), (w, 1.0, t), m, (.8, 0, 0), .01)
    if front: box((0, -d / 2, h / 2), (w, t, h), m, bevel=.01); box((0, -d / 2 - .34, h - .36), (w, 1.0, t), m, (.86, 0, 0), .01); box((0, -d / 2 - .045, h * .3), (.5, .01, h * .6), mat("#dcb682", .5), bevel=0)
def boxback(): carton(False, True)
def boxfront(): carton(True, False)
def pin(): m = mat("#2f6df0", .18, coat=.7); lathe([(.02, 0), (.055, .5), (.06, 1.7)], mat("#d7dbe2", .2, 1.)); lathe([(.95, 1.7), (1.0, 1.78), (.95, 1.9), (.5, 2.05), (.42, 2.4), (.46, 2.9), (.78, 3.2), (.82, 3.32), (.76, 3.42), (.02, 3.46)], m, bevel=.03)
def plug():      # lies on its side, the pins to the left; the cable starts at x = 1.6
    m = mat("#2a2e39", .4, coat=.3); s = mat("#d7dbe2", .18, 1.); lathe([(.05, 0), (.78, 0), (.82, .12), (.8, .8), (.5, 1.2), (.3, 1.6), (.24, 1.75), (.02, 1.75)], m, (0, 0, .85), (0, math.pi / 2, 0), bevel=.03)
    for y in (-.36, .36): lathe([(.02, 0), (.12, .06), (.13, .15), (.13, 1.0), (.02, 1.0)], s, (-.95, y, .85), (0, math.pi / 2, 0))
def socket(): m = mat("#f4f4f6", .3, coat=.5); box((0, 0, 1.3), (.7, 2.4, 2.6), m, bevel=.16); lathe([(.86, 0), (.86, .06), (.8, .06), (.78, -.02), (.02, -.02)], mat("#dcdee5", .4), (.35, 0, 1.3), (0, math.pi / 2, 0))
def pot(): s = mat("#cfd4dc", .22, 1.); lathe([(1.9, .0), (2.0, .1), (2.0, 1.95), (2.12, 2.02), (2.1, 2.1), (1.92, 2.08), (1.88, 1.2), (.02, 1.2)], s, (0, 0, .35), bevel=.02); [box((q * 2.3, 0, 1.75), (.62, .7, .12), mat("#2a2e39", .4), bevel=.05) for q in (-1, 1)]; lathe([(2.35, 0), (2.35, .3), (2.2, .36), (.02, .36)], mat("#2a2e39", .5), bevel=.04)
def boat(): h = mat("#e8433a", .3, coat=.5); mesh([(-.8, -.3, .4), (.9, 0, .5), (-.8, .3, .4), (-.62, -.18, 0), (.5, 0, 0), (-.62, .18, 0)], [(0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5), (3, 4, 5), (0, 2, 1)], h, bevel=.04, smooth=False); lathe([(.035, .4), (.03, 2.0)], mat("#8a5a3a", .6)); mesh([(.08, 0, .6), (.86, 0, .66), (.08, 0, 1.95), (.08, .03, .6), (.86, .03, .66), (.08, .03, 1.95)], [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], mat("#ffce3a", .6), smooth=False)
#        name: (function, width of the picture in metres, height, how far down the floor's point lies, shadow)
PROPS = dict(ball=(the_ball, 2.4, 2.4, .92, 0), greg=(greg, 2.4, 2.4, .92, 0), balloon=(balloon, 3.2, 5.0, .95, 0), pole=(pole, 6.4, 11.0, .87, 1), gauge=(gauge, 11.4, 6.2, .78, 1), needle=(needle, 1.6, 6.4, .5, 0), boxback=(boxback, 9.0, 5.6, .72, 1), boxfront=(boxfront, 7.4, 4.6, .77, 0), pin=(pin, 2.4, 4.0, .9, 0), plug=(plug, 4.4, 2.4, .85, 0), socket=(socket, 6.6, 5.0, .74, 1), pot=(pot, 9.0, 5.6, .72, 1), boat=(boat, 2.8, 2.8, .85, 0))
places = {}; path = os.path.join(OUT, "places.json")
if os.path.exists(path): places = json.load(open(path))
for name, (make, w, h, down, shade) in PROPS.items():
    if ONLY and name not in ONLY: continue
    s = fresh(); make(); wide = int(float(os.environ.get("PPM", 170)) * w); s.render.resolution_x = wide; s.render.resolution_y = round(wide * h / w)
    if not shade: bpy.data.objects["floor"].hide_render = True
    c = D.cameras.new("c"); o = link(D.objects.new("c", c)); s.camera = o; far = 26; tilt = math.radians(9); o.rotation_euler = (math.pi / 2 - tilt, 0, 0); o.location = (0, -far * math.cos(tilt), far * math.sin(tilt)); c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.lens = 36 * far / w; c.shift_y = (down - .5) * h / w; s.render.filepath = os.path.join(OUT, name + ".png"); bpy.ops.render.render(write_still=True)
    places[name] = [wide // 2, round(s.render.resolution_y * down), wide / w]; json.dump(places, open(path, "w")); print(name, flush=True)
