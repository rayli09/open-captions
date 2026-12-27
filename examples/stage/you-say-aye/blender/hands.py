# One phone that never moves, and everybody who ever held it. The phone stands in the xz plane at the origin; we look along +y.
from lib import *
PW, PH = .74, 1.54
def rounded(w, h, r, n=8): return [(sx * (w / 2 - r) + r * math.cos(a), sz * (h / 2 - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in (math.radians(a0 + 90 * i / n) for i in range(n + 1))]
def slab(w, h, r, t, m, y=0, bevel=.02): p = rounded(w, h, r); n = len(p); o = mesh([(x, -t / 2, z) for x, z in p] + [(x, t / 2, z) for x, z in p], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], m, bevel=bevel); o.location = (0, y, 0); return o
def picture(file, glow):
    m = D.materials.new("glass"); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"].inputs; t = n.nodes.new("ShaderNodeTexImage"); t.image = D.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), file)); t.extension = "EXTEND"; tc = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Rotation"].default_value = (-math.pi / 2, 0, 0); mp.inputs["Scale"].default_value = (1 / (PW - .05), 1, 1 / (PH - .05)); mp.inputs["Location"].default_value = (.5, .5, 0)
    n.links.new(tc.outputs["Object"], mp.inputs[0]); n.links.new(mp.outputs[0], t.inputs[0]); n.links.new(t.outputs[0], b["Base Color"]); n.links.new(t.outputs[0], b["Emission Color"]); b["Emission Strength"].default_value = glow; b["Roughness"].default_value = .5; b["Specular IOR Level"].default_value = .15; return m
def phone(color="#ff4b1f", glow=.7):
    e = empty(); body = slab(PW, PH, .13, .085, mat("body", "#17181b", .3, .6, coat=.6)); glass = slab(PW - .05, PH - .05, .108, .006, picture("ask.png", glow), y=-.044, bevel=0)
    for o in (body, glass): o.parent = e
    return e, glass
def melt(parts, m, voxel=.022, smooth=8, extra=None):
    """many shapes become one skin"""
    bpy.ops.object.select_all(action="DESELECT")
    parts = [o for p in parts for o in (p if isinstance(p, tuple) else (p,))]
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.object; r = o.modifiers.new("r", "REMESH"); r.mode = "VOXEL"; r.voxel_size = voxel; s = o.modifiers.new("s", "SMOOTH"); s.factor = .5; s.iterations = smooth; bpy.ops.object.convert(target="MESH"); return done(bpy.context.object, m)
FZ = [.20, -.05, -.29, -.51]
def finger(z, r, reach=.0, tip=1.): ball((.33 - reach, -.055 - r, z + .04), r * .8 * tip); a = bpy.context.object; return a, tube([(-.15, .26, z - .06), (.18, .27, z - .02), (.42 + r * .5, .20, z), (.44 + r, .03, z + .02), (.43 + r * .3, -.045 - r, z + .035), (.33 - reach, -.055 - r, z + .04)], 1, None, [r * 1.1, r * 1.08, r * 1.04, r, r * .95 * tip, r * .8 * tip])
def thumb(r, up=.22): ball((-.40 - r * .55, -.09, up), r * .85); a = bpy.context.object; return a, tube([(-.18, .22, -.85), (-.40, .16, -.62), (-.43 - r * .75, .02, -.30), (-.42 - r * .72, -.05, .02), (-.40 - r * .55, -.09, up)], 1, None, [r * 1.5, r * 1.45, r * 1.15, r, r * .85])
def palm(k=1.): return [ball((-.12, .29 + .06 * k, -.34), .5, scale=(.92 * k, .36 * k, 1.12 * k)), tube([(-.14, .36, -.5), (-.25, .42, -.95), (-.48, .32, -1.38), (-.88, -.02, -2.0)], 1, None, [.36 * k, .30 * k, .235 * k, .24 * k])]
ARM = [(-.38, .40, -1.20), (-.60, .24, -1.56), (-1.0, -.14, -2.2), (-1.7, -.85, -3.3)]
def sleeve(m, r=.34, cuff=None, flare=1.25, start=0., cr=.045):
    a = Vector(ARM[0]); d = (Vector(ARM[1]) - a); a = a + d * start; out = [tube([a, *ARM[1:]], 1, m, [r, r * 1.08, r * flare, r * flare * 1.25])]
    if cuff: q = d.to_track_quat("Z", "Y").to_euler(); bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.02, minor_radius=cr * 1.5, location=a + d * .03, rotation=q, major_segments=64); out.append(done(bpy.context.object, cuff)); out[-1].scale = (1, 1, 1.5)
    return out
def rings(points, radii, m, minor=.03):   # rings threaded on a line, each square to it
    for i, (p, r) in enumerate(zip(points, radii)):
        a, b = Vector(points[max(0, i - 1)]), Vector(points[min(len(points) - 1, i + 1)]); bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=minor, location=p, rotation=(b - a).to_track_quat("Z", "Y").to_euler()); done(bpy.context.object, m)
def hand(m, r=.105, n=4, k=1., tr=None, **q): z = FZ if n == 4 else [.14, -.16, -.46] if n == 3 else [.05, -.38]; return melt([*palm(k), thumb(tr or r * 1.12), *[finger(a, r * (1.05 if i == 1 else .92 if i == 3 else 1)) for i, a in enumerate(z)]], m, **q)

def human(skin="#d99a74", cloth="#5c7fb8", cloth2="#f2ece0"): hand(mat("skin", skin, .5, sss=.25, bump=.12, bscale=60)); sleeve(mat("cloth", cloth, .9, sheen=.4, bump=.3, bscale=70), cuff=mat("cuff", cloth2, .9)); nails(mat("nail", "#f0c3a8", .3, coat=.4))
def nails(m):
    pass
def mitt():   # an oven mitt: one big lobe and a thumb, quilted
    m = mat("mitt", "#e23b33", .85, sheen=.5, bump=.5, bscale=24, color2="#ca2a28", scale=3); melt([*palm(1.08), thumb(.19, .16), *[finger(z, .19) for z in (.12, -.05, -.22, -.38)]], m, smooth=14); c = mat("trim", "#fff3dc", .9); sleeve(mat("arm", "#d99a74", .5, sss=.2), .22, flare=1.3, start=.15); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); rings([a, a + d * .25, a + d * .5], [.33, .345, .35], c, .055)
def boxing():
    m = mat("glove", "#c8161d", .22, coat=1., bump=.15, bscale=12); melt([*palm(1.12), thumb(.21, .12), *[finger(z, .245) for z in (.10, -.12, -.34)]], m, smooth=16); w = mat("tape", "#f6f1e6", .7, bump=.3); sleeve(mat("arm", "#8a5638", .45, sss=.2), .23, flare=1.3, start=.5); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); rings([a + d * (i * .16 - .1) for i in range(5)], [.33] * 5, w, .06)
def space():
    m = mat("suit", "#eceae4", .7, bump=.35, bscale=18); hand(m, .135, k=1.06, tr=.15); g = mat("grip", "#6b7077", .6); o = mat("ring", "#e8622a", .35, coat=.5); [rings([(.44 + .135, .03, z + .02)], [.142], g, .022) for z in FZ]; sleeve(m, .36, flare=1.15); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); rings([a, a + d * .3, a + d * .6, a + d * .95], [.37, .38, .38, .39], o, .05); rings([a + d * .15, a + d * .45, a + d * .78], [.36] * 3, mat("steel", "#c9ced4", .25, 1.), .05)
def rubber():
    m = mat("rubber", "#ffd21f", .28, coat=.7, sss=.1); hand(m, .122, k=1.03); sleeve(m, .30, flare=1.2, start=-.2); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); rings([a + d * 1.1], [.36], m, .05); w = mat("foam", "#ffffff", .3, sss=.3, coat=.5); R = random.Random(4)
    for i in range(46): z = R.choice(FZ); t = R.random(); p = Vector((.50 + .08 * R.random(), -.12 - .08 * R.random(), z + R.uniform(-.08, .12))) if t < .45 else Vector((-.56 + R.uniform(-.05, .05), -.10 + R.uniform(-.04, .02), R.uniform(-.5, .25))) if t < .75 else a + Vector((R.uniform(-.3, .15), -.30, R.uniform(-.2, .35))); ball(p, R.uniform(.02, .065), w)
def hook():
    s = mat("steel", "#d7dce0", .16, 1., rvar=.1, scale=4); w = mat("wood", "#6e4425", .5, color2="#8d5a32", scale=5, stretch=(1, 1, .2), coat=.3)
    tube([(-.38, .40, -1.20), (-.26, .24, -.98), (.05, .24, -.92), (.50, .20, -.72), (.56, .12, -.35), (.55, -.04, -.12), (.47, -.13, -.06), (.36, -.13, -.10)], 1, s, [.09, .09, .088, .085, .08, .07, .05, .012]); tube([(-.38, .40, -1.20), (-.50, .16, -.9), (-.52, .06, -.5), (-.50, -.08, -.2), (-.40, -.11, -.16)], 1, s, [.07, .07, .06, .045, .012]); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); q = d.to_track_quat("Z", "Y").to_euler(); lathe([(.10, -.12), (.24, -.06), (.30, .06), (.31, .3)], w, a, q, bevel=.02); rings([a + d * .4], [.33], mat("brass", "#d3a13c", .25, 1.), .045); sleeve(mat("coat", "#5a1420", .8, sheen=.6), .36, cuff=mat("gold", "#d3a13c", .35, 1.), start=.7, flare=1.3)
def claw():
    m = mat("shell", "#d8331c", .3, coat=.8, color2="#ef5a2b", scale=5, bump=.4, bscale=22); t = mat("tooth", "#ffe7c9", .4)
    big = melt([ball((-.05, .42, -.56), .5, scale=(1.05, .42, .95)), tube([(.12, .42, -.62), (.62, .34, -.42), (.74, .12, .0), (.58, -.06, .28), (.36, -.12, .34)], 1, None, [.36, .29, .22, .13, .03]), tube([(-.3, .42, -.62), (-.64, .30, -.3), (-.66, .06, .05), (-.52, -.08, .26), (-.36, -.12, .28)], 1, None, [.32, .24, .17, .10, .03])], m, smooth=10); [ball(p, .045, t, scale=(1, .8, 1)) for p in ((.47, -.06, -.16), (.46, -.08, .0), (.45, -.1, .14), (-.46, -.06, -.1), (-.45, -.08, .06))]
    prev = [ball(Vector(ARM[0]).lerp(Vector(ARM[2]), i * .42) + Vector((0, 0, .1 - .05 * i)), .30, m, scale=(1, 1, 1.15), rot=(.5, .6, 0)) for i in range(4)]
def robot():
    s = mat("arm", "#f2b51e", .35, coat=.6); g = mat("dark", "#2a2d33", .5, .4); c = mat("chrome", "#dfe3e7", .18, 1.); pad = mat("pad", "#1a1b1e", .8)
    box((-.05, .33, -.45), (.66, .22, .62), s, bevel=.06)
    for z in (.16, -.30):
        for a, b, w in (((.22, .33, z), (.60, .30, z + .02), .16), ((.60, .30, z + .02), (.60, -.06, z + .03), .14), ((.60, -.06, z + .03), (.42, -.12, z + .03), .11)): a, b = Vector(a), Vector(b); o = box((a + b) / 2, (w, w, (b - a).length + .02), s if w > .12 else pad, bevel=.03); o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
        for p in ((.60, .30, z + .02), (.60, -.06, z + .03)): cyl(p, .095, .22, c)
    for a, b, w in (((-.28, .33, -.6), (-.60, .24, -.35), .17), ((-.60, .24, -.35), (-.57, -.04, -.02), .14), ((-.57, -.04, -.02), (-.42, -.12, .10), .11)): a, b = Vector(a), Vector(b); o = box((a + b) / 2, (w, w, (b - a).length + .02), s if w > .12 else pad, bevel=.03); o.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()
    cyl((-.60, .24, -.35), .1, .24, c); cyl((-.57, -.04, -.02), .085, .2, c); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); q = d.to_track_quat("Z", "Y").to_euler(); cyl(a + Vector((.08, .08, .18)), .22, .5, g, q); rings([a + d * i * .13 for i in range(12)], [.24] * 12, g, .045); tube([a, *ARM[1:]], .22, g)
def paw():
    f = mat("fur", "#f09a3e", .95, sheen=.8, bump=.9, bscale=90, color2="#f7b566", scale=3.5, stretch=(1, 1, 4)); w = mat("sock", "#fff6e8", .95, sheen=.8, bump=.8, bscale=90); melt([*palm(1.1), thumb(.17, .05), *[finger(z, .185, reach=-.02, tip=1.12) for z in (.06, -.22, -.50)]], w, smooth=9); sleeve(f, .33, flare=1.2, start=-.15)
    pink = mat("bean", "#f28f94", .6, sss=.2); [ball((.42, -.24, z + .035), .06, pink, scale=(1, .5, 1.1)) for z in (.06, -.22, -.50)]
def bones():
    b = mat("bone", "#f1e6cc", .55, sss=.15, bump=.2, bscale=20); 
    def bone(a, c, r): a, c = Vector(a), Vector(c); d = (c - a).normalized() * r; tube([a + d, (a + c) / 2, c - d], 1, b, [r, r * .62, r]); [ball(p, r * 1.22, b) for p in (a + d, c - d)]
    for i, z in enumerate(FZ): p = [(-.1 - .03 * i, .2, -.62 - .04 * i), (.22, .24, z - .02), (.53, .19, z), (.55, -.03, z + .02), (.40, -.12, z + .04)]; [bone(p[j], p[j + 1], .062) for j in range(4)]
    p = [(-.2, .18, -.80), (-.42, .12, -.52), (-.52, -.02, -.16), (-.46, -.10, .16)]; [bone(p[j], p[j + 1], .07) for j in range(3)]; [ball((x, .2, z), .085, b) for x, z in ((-.08, -.74), (-.2, -.86), (-.3, -.98), (-.1, -.92))]; a = Vector(ARM[0]); [bone(a + Vector((s, 0, .1)), Vector(ARM[2]) + Vector((s, 0, 0)), .075) for s in (-.1, .1)]; sleeve(mat("rag", "#2a2433", .95, sheen=.4, bump=.6, bscale=30), .38, start=.75, flare=1.3)
def mummy():
    m = mat("wrap", "#e7d8b4", .9, bump=.6, bscale=36, color2="#cdb98d", scale=6); hand(m, .122, k=1.04); R = random.Random(2)
    for z in FZ: rings([(.36, .26, z), (.50, .19, z), (.565, .10, z + .01), (.565, .0, z + .02), (.52, -.10, z + .03)], [.127] * 5, m, .022)
    a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); sleeve(m, .27, flare=1.2, start=-.3); rings([a + d * (i * .14 - .3) for i in range(22)], [.285 + .0025 * i for i in range(22)], m, .042); tube([(-.4, .02, -1.4), (-.3, -.1, -1.6), (-.2, -.12, -1.9), (-.25, -.1, -2.2)], 1, m, [.05, .05, .05, .03])
def knit():
    m = mat("wool", "#2f7d5b", .95, sheen=.9, bump=1.6, bscale=30, stretch=(1.6, 1.6, .7)); melt([*palm(1.06), thumb(.17, .12), *[finger(z, .17) for z in (.14, -.03, -.20, -.36, -.5)]], m, smooth=14); c = mat("wool2", "#f4ead6", .95, sheen=.9, bump=1.2, bscale=30); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); rings([a + d * (i * .11 - .15) for i in range(6)], [.32] * 6, c, .055); sleeve(mat("puffer", "#e0452f", .35, coat=.4), .42, start=.65, flare=1.1); rings([a + d * (.95 + i * .42) for i in range(5)], [.45 + .03 * i for i in range(5)], mat("puff", "#e0452f", .4, coat=.4), .13)
def dino():
    m = mat("scale", "#5fae3c", .5, color2="#3f8a33", scale=7, bump=1.3, bscale=17, coat=.2); hand(m, .15, n=3, k=1.12, tr=.16); t = mat("nail", "#fbf0d2", .3, coat=.6)
    for z in (.14, -.16, -.46): lathe([(.09, 0), (.075, .08), (.012, .22)], t, (.27, -.20, z + .035), (0, -math.pi / 2, .2), bevel=.0)
    lathe([(.09, 0), (.075, .08), (.012, .22)], t, (-.49, -.10, .30), (-.1, .25, 0)); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); sleeve(m, .33, flare=1.35, start=-.2); q = mat("spike", "#e98b2d", .5)
    for i in range(5): lathe([(.13, 0), (.07, .13), (.01, .27)], q, a + d * (.0 + i * .5) + Vector((-.28 - .03 * i, 0, .16)), (0, -.9, 0))
def diver():
    m = mat("brassy", "#c98b3a", .3, 1., rvar=.15, scale=3); c = mat("canvas", "#c9b27e", .9, bump=.5, bscale=40); hand(mat("leather", "#7a4a26", .5, bump=.3, bscale=22, coat=.2), .13, k=1.05); a, d = Vector(ARM[0]), Vector(ARM[1]) - Vector(ARM[0]); sleeve(c, .36, flare=1.25, start=.1); rings([a, a + d * .22], [.34, .37], m, .07)
def tentacle():
    m = mat("octo", "#8b4bd1", .3, coat=.7, color2="#a869e6", scale=6, sss=.15); p = mat("sucker", "#f3c3e4", .4, coat=.5); line = [(-1.5, -.7, -3.0), (-.85, .1, -2.0), (-.3, .45, -1.2), (.35, .28, -.75), (.60, .12, -.55), (.52, -.17, -.44), (.0, -.20, -.40)]
    tube([*line[:4], (.62, .16, -.62), (.60, -.12, -.52), (.2, -.17, -.62), (-.45, -.15, -.66), (-.62, .08, -.5), (-.4, .25, -.25), (.35, .25, .1), (.60, .10, .26), (.55, -.13, .34), (.40, -.15, .42), (.36, -.14, .56), (.46, -.13, .62), (.52, -.12, .56)], 1, m, [.5, .42, .34, .27, .22, .19, .17, .155, .14, .13, .115, .1, .085, .07, .055, .04, .02]); [ball((x, -.31 + .02 * abs(i - 3), -.64 + .03 * math.sin(i)), .045, p, scale=(1, .6, 1)) for i, x in enumerate((-.42, -.28, -.14, .0, .14, .28, .42))]
def sticks():
    w = mat("bark", "#6b452a", .9, bump=1., bscale=26, color2="#4c2f1c", scale=9, stretch=(1, 1, .3)); tube([(-1.7, -.85, -3.3), (-.9, .0, -2.1), (-.45, .3, -1.3), (-.2, .25, -.8)], 1, w, [.13, .12, .10, .09])
    for z, r in ((.26, .05), (-.1, .055), (-.5, .05)): tube([(-.2, .25, -.8), (.1, .22, (z - .8) / 2), (.50, .18, z - .06), (.52, -.04, z), (.40, -.10, z + .05)], 1, w, [.075, .065, .055, .045, .025])
    tube([(-.25, .2, -.95), (-.48, .1, -.6), (-.47, -.05, -.2), (-.42, -.09, .12)], 1, w, [.07, .06, .05, .02]); tube([(.50, .18, -.16), (.78, .1, -.02), (.86, .05, .16)], 1, w, [.04, .03, .012]); s = mat("snow", "#ffffff", .8, sss=.3); [ball(p, r, s, lumps=.2, seed=i, scale=(1.3, 1, .6)) for i, (p, r) in enumerate((((-.42, .05, -1.12), .13), ((.5, .16, -.02), .08), ((.52, .1, .33), .07)))]
def catcher():
    m = mat("hide", "#a3622c", .5, bump=.5, bscale=16, color2="#8c4f20", scale=4, coat=.25); melt([*palm(1.2), thumb(.21, .2), *[finger(z, .16, reach=-.06) for z in (.30, .05, -.20, -.44)], ball((-.05, .4, -.2), .62, scale=(1.1, .3, 1.15))], m, smooth=7); l = mat("lace", "#ecd3a0", .7); [tube([(-.62 + i * .0, -.02 - .0 * i, z), (-.5, -.16, z + .02), (-.44, -.14, z + .06)], .022, l) for i, z in enumerate((-.35, -.2, -.05, .1))]; [tube([(.60, .10, z), (.63, -.02, z + .1), (.60, .10, z + .2)], .024, l) for z in (-.38, -.14, .1)]; sleeve(mat("jersey", "#f4f1e8", .85, bump=.2, bscale=60), .3, cuff=mat("stripe", "#1c3c8c", .8), start=.55)
KINDS = dict(human=human, mitt=mitt, boxing=boxing, space=space, rubber=rubber, hook=hook, claw=claw, robot=robot, paw=paw, bones=bones, mummy=mummy, knit=knit, dino=dino, diver=diver, tentacle=tentacle, sticks=sticks, catcher=catcher)
if __name__ == "__main__":
    for k in sys.argv[1:] or KINDS:
        s = fresh(); world("#8a93a3", .7, "#dfe6ee"); phone(); KINDS[k](); area((-3, -4, 4), (0, 0, 0), 3, 260, "#fff0dc"); area((4, -1, 1), (0, 0, 0), 2, 120, "#cfe0ff"); camera((0, -6, .12), (0, 0, .12), 40, 4); s.render.resolution_x = 480; s.render.resolution_y = 270; s.cycles.samples = 10; s.render.use_motion_blur = False; s.render.filepath = f"{OUT}/t-{k}.png"; s.render.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
