# The kitchen, seen straight on: closed, and with the fridge open; then the cat, the yogurt and the mug, each cut out.
#   python kitchen.py OUT [NAME ...]      (needs `pip install bpy`; WIDE, SPP)
# Everything is in metres. The picture of the kitchen is 4.8 m wide; its middle is 1.27 m above the floor. The fridge's front lies in the plane y = 0.
import bpy, math, os, sys, json
from mathutils import Vector, noise
OUT = sys.argv[1]; ONLY = sys.argv[2:]; D = bpy.data; WIDE = int(os.environ.get("WIDE", 3840))
def srgb(h): h = h.lstrip("#"); return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 3294.6 for i in (0, 2, 4)) + (1,)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def fresh(clear=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.samples = int(os.environ.get("SPP", 48)); s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .05; s.cycles.max_bounces = 6
    s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"; s.view_settings.exposure = .35; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA" if clear else "RGB"; s.render.film_transparent = clear
    w = D.worlds.new("w"); s.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = srgb("#fff1de"); w.node_tree.nodes["Background"].inputs[1].default_value = .55
    for at, size, power, to, c in (((-3.2, -3.6, 3.4), 1.3, 210, (0, 0, 1.1), "#ffe2b8"), ((3.4, -4, 2.2), 2.4, 70, (0, 0, 1.2), "#dfeaff")):
        l = D.lights.new("a", "AREA"); l.energy = power; l.size = size; l.color = srgb(c)[:3]; o = link(D.objects.new("a", l)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    return s
def mat(c, rough=.35, metal=0., coat=0., bump=0., scale=30., sss=0., c2=None, stretch=(1, 1, 1), sheen=0.):
    m = D.materials.new("m"); m.use_nodes = True; t = m.node_tree; n = t.nodes["Principled BSDF"]; b = n.inputs; b["Base Color"].default_value = srgb(c); b["Roughness"].default_value = rough; b["Metallic"].default_value = metal; b["Coat Weight"].default_value = coat; b["Coat Roughness"].default_value = .06; b["Sheen Weight"].default_value = sheen
    if sss: b["Subsurface Weight"].default_value = sss; b["Subsurface Scale"].default_value = .02
    if bump or c2:
        q = t.nodes.new("ShaderNodeTexCoord"); p = t.nodes.new("ShaderNodeMapping"); p.inputs["Scale"].default_value = stretch; t.links.new(q.outputs["Object"], p.inputs[0]); x = t.nodes.new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = scale; x.inputs["Detail"].default_value = 6; t.links.new(p.outputs[0], x.inputs[0])
        if bump: q = t.nodes.new("ShaderNodeBump"); q.inputs["Strength"].default_value = bump; q.inputs["Distance"].default_value = .004; t.links.new(x.outputs[0], q.inputs["Height"]); t.links.new(q.outputs[0], b["Normal"])
        if c2: r = t.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .4; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = srgb(c); r.color_ramp.elements[1].color = srgb(c2); t.links.new(x.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b["Base Color"])
    return m
def done(o, m, bevel=0., smooth=True, seg=5):
    o.data.materials.append(m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new("w", "WEIGHTED_NORMAL")
    return o
def mesh(v, f, m, **k): me = D.meshes.new("m"); me.from_pydata(v, [], f); me.validate(); me.update(); return done(link(D.objects.new("m", me)), m, **k)
def box(at, size, m, rot=(0, 0, 0), bevel=.01, seg=5): x, y, z = (q / 2 for q in size); o = mesh([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel, seg=seg); o.location = at; o.rotation_euler = rot; return o
def lathe(P, m, at=(0, 0, 0), rot=(0, 0, 0), n=72, **k):
    v = [(r * math.cos(a * math.tau / n), r * math.sin(a * math.tau / n), z) for r, z in P for a in range(n)]; f = [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for i in range(len(P) - 1) for a in range(n)] + [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]
    o = mesh(v, f, m, **k); o.location = at; o.rotation_euler = rot; return o
def ball(at, r, m, scale=(1, 1, 1), rot=(0, 0, 0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=r, location=at, rotation=rot); o = bpy.context.object; o.scale = scale; return done(o, m)
def tube(P, r, m, radii=None): c = D.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True; s = c.splines.new("NURBS"); s.points.add(len(P) - 1); [(setattr(s.points[i], "co", (*p, 1)), setattr(s.points[i], "radius", radii[i] if radii else 1)) for i, p in enumerate(P)]; s.order_u = min(4, len(P)); s.use_endpoint_u = True; o = link(D.objects.new("c", c)); c.materials.append(m); return o
def camera(x, z, wide, tall, far=14.):
    s = bpy.context.scene; c = D.cameras.new("c"); o = link(D.objects.new("c", c)); s.camera = o; o.location = (x, -far, z); o.rotation_euler = (math.pi / 2, 0, 0); c.sensor_width = 36; c.sensor_fit = "HORIZONTAL"; c.lens = 36 * far / wide; ppm = WIDE / 4.8; s.render.resolution_x = round(wide * ppm); s.render.resolution_y = round(tall * ppm)
CREAM = "#f3e6cb"; FW, FH, FD = 1.24, 2.0, .62   # the fridge
def pot(at, k=1., lid="#d8416a"): lathe([(.036, 0), (.04, .004), (.05, .1), (.054, .1), (.054, .106), (.02, .107)], mat("#fbf7f0", .35, coat=.3), at, bevel=.001); lathe([(.056, .106), (.057, .109), (.02, .11)], mat(lid, .25, .5), at); return at
def kitchen(open_=False):
    fresh(); wall = mat("#2c7a70", .75, bump=.25, scale=60); box((0, .72, 1.6), (9, .1, 4), wall, bevel=0); box((0, .64, .06), (9, .06, .16), mat("#e9dcc2", .5), bevel=.01)
    for i in range(-14, 14):     # the floor
        for j in range(-6, 3): box((i * .36 + .18, j * .36, -.02), (.355, .355, .04), mat("#e8d9bb" if (i + j) % 2 else "#b4502f", .3, coat=.3), bevel=.004, seg=2)
    wood = mat("#b0713c", .45, c2="#8f5526", scale=5, stretch=(1, 9, 9), coat=.2); front = mat("#e7c25a", .5)
    for s, x0, w in ((-1, -1.66, 1.7), (1, 1.72, 1.8)):   # cupboards at both sides
        box((x0, .36, .92), (w, .64, .05), wood, bevel=.008); box((x0, .4, .46), (w - .04, .5, .82), mat("#d9b24b", .55), bevel=.005); n = 3
        for i in range(n): X = x0 - w / 2 + (i + .5) * w / n; box((X, .13, .5), (w / n - .03, .03, .72), front, bevel=.008); lathe([(.016, 0), (.016, .03), (.02, .035), (.005, .04)], mat("#d9a441", .2, 1.), (X + (w / n / 2 - .07) * (1 if i % 2 else -1), .115, .74), (math.pi / 2, 0, 0))
    # on the left a kettle, a plant; on the right dishes that nobody washed
    red = mat("#d9432f", .2, coat=.6); st = mat("#d5d8dc", .2, 1.); lathe([(.1, 0), (.115, .02), (.12, .09), (.09, .17), (.04, .2), (.035, .21), (.01, .23)], red, (-1.45, .32, .945)); tube([(-1.55, .32, 1.1), (-1.55, .32, 1.24), (-1.45, .32, 1.29), (-1.35, .32, 1.24), (-1.35, .32, 1.1)], .011, mat("#2a2420", .4)); tube([(-1.35, .32, 1.0), (-1.27, .32, 1.04), (-1.24, .32, 1.12)], .018, red)
    lathe([(.07, 0), (.095, .13), (.1, .14), (.085, .14)], mat("#e9dcc2", .6), (-2.05, .36, .945)); leaf = mat("#3f8f45", .45, c2="#2c6f38", scale=12)
    for i in range(15): a = i * 2.4; r = .1 + .012 * i; h = .3 + .19 * math.sin(i * 1.7); o = ball((-2.05 + math.cos(a) * r, .36 + math.sin(a) * r * .6, 1.08 + h * .6), .075, leaf, (1, .22, .55), (0, -math.cos(a) * .9, a)); 
    z = .945; cols = ["#f3ead8", "#d8e6ef", "#f3ead8", "#e9b7a0", "#f3ead8", "#cfe0c8", "#f3ead8", "#d8e6ef", "#f3ead8"]
    for i, c in enumerate([] if open_ else cols): r = .15 - .012 * (i % 3) - .004 * i; lathe([(r * .55, 0), (r, .018), (r + .004, .024), (r * .6, .014)], mat(c, .2, coat=.6), (1.25 + .016 * math.sin(i * 2.3), .34, z), (.04 * math.sin(i * 3.1), .05 * math.sin(i * 1.9), 0)); z += .021
    if not open_: lathe([(.045, 0), (.05, .01), (.05, .1), (.045, .1), (.04, .02)], mat("#4a7fd0", .25, coat=.5), (1.25, .34, z + .005), (0, .12, 0))
    z = .945
    for i, (x, c) in enumerate(((1.62, "#e8a33a"), (1.77, "#e9dcc2"), (2.12, "#d9432f"))): lathe([(.042, 0), (.048, .01), (.05, .11), (.044, .11), (.04, .02)], mat(c, .25, coat=.5), (x, .3 + .05 * (i % 2), .945)); o = tube([(x + .045, .3 + .05 * (i % 2), 1.03), (x + .085, .3 + .05 * (i % 2), 1.03), (x + .085, .3 + .05 * (i % 2), .975), (x + .045, .3 + .05 * (i % 2), .97)], .008, mat(c, .25, coat=.5))
    if not open_: lathe([(.1, 0), (.15, .02), (.16, .13), (.165, .135), (.15, .135), (.145, .03)], st, (1.95, .36, .945)); [tube([(1.9 + .05 * i, .36, 1.0), (1.86 + .09 * i, .34, 1.22 + .03 * i)], .006, st) for i in range(3)]
    # the fridge
    cream = mat(CREAM, .22, coat=.8); box((0, .02 + FD / 2, FH / 2 + .05), (FW, FD - .02, FH), cream, bevel=.09, seg=10); chrome = mat("#e2e4e8", .12, 1.); [lathe([(.03, 0), (.03, .06)], mat("#2a2420", .5), (x, .15, 0)) for x in (-.5, .5)]
    gap = 1.44; doors = [(gap + .012, FH + .03, "up")] + ([] if open_ else [(.09, gap - .012, "low")])
    for lo, hi, _ in doors: box((0, -.0 + .012, (lo + hi) / 2), (FW - .02, .07, hi - lo), cream, bevel=.03, seg=8)
    for lo, hi in ([(1.5, 1.72)] + ([] if open_ else [(1.0, 1.38)])): tube([(-.52, -.02, lo), (-.52, -.075, lo + .02), (-.52, -.075, hi - .02), (-.52, -.02, hi)], .014, chrome)
    if open_:
        inn = mat("#f6f8fa", .35); b = box((0, .1, .76), (FW - .16, .5, 1.24), inn, bevel=.02); b.hide_render = True; w, h = FW - .16, 1.24
        for at, size in (((0, .325, .76), (w, .02, h)), ((-w / 2, .17, .76), (.02, .38, h)), ((w / 2, .17, .76), (.02, .38, h)), ((0, .17, .76 + h / 2), (w, .38, .02)), ((0, .17, .76 - h / 2), (w, .38, .02))): box(at, size, inn, bevel=.002)
        body = [q for q in bpy.context.scene.collection.objects if q.type == "MESH" and abs(q.dimensions.z - FH) < .01][0]; m = body.modifiers.new("x", "BOOLEAN"); m.object = b
        glass = mat("#cfe6ea", .1, coat=1.); [box((0, .2, h), (FW - .17, .34, .012), glass, bevel=.003) for h in (.42, .74, 1.06)]
        l = D.lights.new("a", "AREA"); l.energy = 5; l.size = .7; l.color = (1, .97, .88); o = link(D.objects.new("a", l)); o.location = (0, -.25, 1.3); o.rotation_euler = (.75, 0, 0)
        box((FW / 2 + .03, -.33, .76), (.075, .64, 1.33), cream, bevel=.03, seg=8)
        # what is in it: vegetables, milk, cheese, and one shelf with a single yogurt
        for x, c in ((-.42, "#e2632d"), (-.3, "#e2632d"), (-.18, "#e2632d")): lathe([(.004, 0), (.03, .16), (.034, .19), (.01, .2)], mat(c, .5), (x, .14, .235), (0, 1.5, .1 + x))
        ball((.12, .16, .2), .09, mat("#5f9f3f", .5, bump=1., scale=20)); ball((.34, .16, .185), .07, mat("#d5202c", .2, coat=.6)); box((-.4, .16, .86), (.09, .09, .22), mat("#f7f7f2", .5), bevel=.01); box((-.4, .16, .98), (.09, .05, .05), mat("#3a6fd0", .5), bevel=.01); lathe([(.045, 0), (.045, .13), (.02, .18), (.02, .21)], mat("#e8a33a", .2, coat=.8), (-.25, .16, .746)); box((.02, .16, .78), (.2, .12, .07), mat("#f0b938", .45), bevel=.008); lathe([(.05, 0), (.05, .09), (.052, .095), (.052, .115)], mat("#b4302a", .2, coat=.8), (.3, .16, .746))
        for x, c in ((-.38, "#f2efe6"), (-.26, "#e6d3b0"), (-.14, "#f2efe6")): ball((x, .16, .47), .036, mat(c, .4), (1, 1, 1.28))
        box((.22, .16, .49), (.36, .2, .1), mat("#79b8c9", .4), bevel=.02)
    camera(0, 1.27, 4.8, 2.7)
def cat():
    fresh(True); fur = mat("#e58b36", .85, c2="#c76a1f", scale=9, stretch=(.6, 1, 3.4), sheen=.5, bump=.7); pale = mat("#fbe9d2", .85, sheen=.5); pink = mat("#e58a86", .5)
    ball((0, .12, .13), .15, fur, (1.42, .95, .9)); ball((0, -.02, .12), .1, pale, (.8, .5, .95)); ball((-.02, -.04, .315), .14, fur, (1.1, .9, .9)); ball((-.02, -.145, .275), .05, pale, (1.15, .7, .8)); ball((-.02, -.182, .294), .012, pink, (1.3, .7, .9))
    for s in (-1, 1): o = lathe([(.05, 0), (.03, .05), (.003, .1)], fur, (-.02 + s * .09, -.03, .4), (.1, s * .32, 0), n=40); o.scale = (1, .5, 1); o = lathe([(.03, 0), (.018, .035), (.002, .066)], pink, (-.02 + s * .089, -.055, .408), (.1, s * .32, 0), n=40); o.scale = (1, .3, 1); ball((s * .085, -.07, .03), .042, pale, (1, 1.3, .7))
    tube([(.18, .1, .06), (.29, .02, .05), (.31, -.06, .0), (.29, -.09, -.12), (.31, -.09, -.22), (.36, -.09, -.25)], .03, fur, [1, 1.1, 1.05, 1, .95, .6])
    w = mat("#ffffff", .4)
    for s in (-1, 1):
        for i in range(3): tube([(-.02 + s * .045, -.178, .272 - i * .008), (-.02 + s * .12, -.18, .285 - i * .02), (-.02 + s * .19, -.15, .28 - i * .03)], .0012, w)
    camera(0, .1, 1.0, .9)
def yogurt(): fresh(True); pot((0, 0, 0)); camera(0, .05, .2, .2)
def mug():
    fresh(True); m = mat("#4a7fd0", .25, coat=.6); lathe([(.05, 0), (.056, .008), (.058, .13), (.052, .13), (.047, .02)], m, bevel=.002); tube([(.054, 0, .11), (.105, 0, .105), (.105, 0, .035), (.054, 0, .03)], .009, m); camera(0, .065, .3, .2)
SCENES = dict(closed=kitchen, open=lambda: kitchen(True), cat=cat, yogurt=yogurt, mug=mug)
for k, f in SCENES.items():
    if ONLY and k not in ONLY: continue
    if k in ("yogurt", "mug"): W0 = WIDE; WIDE = W0 * 3
    f(); 
    if k in ("yogurt", "mug"): WIDE = W0
    s = bpy.context.scene; s.render.filepath = os.path.join(OUT, k + ".png"); bpy.ops.render.render(write_still=True); print("DONE", k, flush=True)
