# The white kitchen: python kitchen.py NAME... ; a name is what has its colour, such as table, or all, none, chairs1..4, plant1..3
from lib import *
import time
R = random.Random(5); ON = set(); SEAT = PLANT = 0
WHITE = None
def M(what, name, *a, **k):   # the real colour of a thing, or white like plaster
    return mat(name, *a, **k) if what in ON or "all" in ON else WHITE
def pattern(kind, a, b, c=None, scale=6):
    m = D.materials.new("pat"); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = .8; p.inputs["Sheen Weight"].default_value = .3; tc = n.nodes.new("ShaderNodeTexCoord"); L = n.links.new
    if kind == "check": t = n.nodes.new("ShaderNodeTexChecker"); t.inputs["Scale"].default_value = scale; t.inputs[1].default_value = srgb(a); t.inputs[2].default_value = srgb(b); L(tc.outputs["Object"], t.inputs[0]); L(t.outputs[0], p.inputs["Base Color"]); return m
    r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; r.color_ramp.elements[0].color = srgb(a); r.color_ramp.elements[1].color = srgb(b)
    if kind == "dots": t = n.nodes.new("ShaderNodeTexVoronoi"); t.inputs["Scale"].default_value = scale; t.inputs["Randomness"].default_value = .25; r.color_ramp.elements[1].position = .33
    elif kind == "zebra": t = n.nodes.new("ShaderNodeTexWave"); t.inputs["Scale"].default_value = scale; t.inputs["Distortion"].default_value = 9; t.inputs["Detail Scale"].default_value = .8; r.color_ramp.elements[1].position = .5
    else: t = n.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = scale; r.color_ramp.elements[1].position = .47; e = r.color_ramp.elements.new(.56); e.color = srgb(c)
    L(tc.outputs["Object"], t.inputs["Vector"]); L(t.outputs["Distance" if kind == "dots" else 1 if kind == "zebra" else 0], r.inputs[0]); L(r.outputs[0], p.inputs["Base Color"]); return m
SEATS = {1: (("flower", "#ff8a1f", "#ffe3b0", "#d92f5b"), ("zebra", "#1f1b2e", "#8f6bff")), 2: (("zebra", "#111111", "#fff6e6"), ("dots", "#ffffff", "#e8324e")), 3: (("dots", "#ffd21f", "#1450c8"), ("check", "#ff5fa0", "#3a0f3f")), 4: (("check", "#111111", "#ffffff"), ("flower", "#0e7a5c", "#b6f25a", "#ff6a3d"))}
def seat(x, side, i):
    if SEAT: k = SEATS[SEAT][i]; m = pattern(*k, scale=dict(check=5, dots=5.5, zebra=2.6, flower=5)[k[0]])
    else: m = M("chairs", "seat", "#d9764a", .8, bump=.3, bscale=90, sheen=.5)
    g = empty((x, -3.15, 0)); g.rotation_euler = (0, 0, side * .95 if side < 0 else .95 ); g.scale = (.84, .84, .84)
    lathe([(0, .16), (.60, .16), (.70, .24), (.72, .40), (.66, .50), (.4, .54), (0, .55)], m, parent=g, n=96)
    pts = [(.70 * math.cos(a), .70 * math.sin(a), .56 + .16 * math.cos((a - math.pi / 2) * 1.0) ** 2) for a in [math.radians(-28 + 236 * j / 14) for j in range(15)]]
    tube([(p[0], p[1], p[2] - .1) for p in pts], .21, m, parent=g, radii=[.8] + [1] * 13 + [.8]); tube(pts, .20, m, parent=g, radii=[.75] + [1] * 13 + [.75])
    [ball((*pts[j][:2], pts[j][2] - d), .155, m, parent=g) for j in (0, -1) for d in (0, .1)]
    for a in (45, 135, 225, 315): cyl((.5 * math.cos(math.radians(a)), .5 * math.sin(math.radians(a)), .08), .035, .18, M("chairs", "leg", "#5b3a22", .5), parent=g)
def build():
    global WHITE
    allon = "all" in ON; fresh(); WHITE = mat("plaster", "#e9e8e6", .62); world("#ffffff" if not allon else "#ffd9b0", 1.0 if not allon else .26)
    # the room
    box((0, 0, -.05), (14, 14, .1), M("floor", "floor", "#8a5a36", .35, color2="#6f4526", scale=3, stretch=(1, 9, 1), coat=.3), bevel=0); 
    for i in range(25): box((-3.6 + i * .3, -3, .0008), (.006, 9, .0016), M("floor", "gap", "#3a2212", .8) if ("floor" in ON or allon) else mat("gw", "#cfcecb", .8), bevel=0)
    wall = M("walls", "wall", "#1f5f57", .75, bump=.1, bscale=70); box((0, .1, 1.7), (8, .1, 3.5), wall, bevel=0); [box((s * 3.75, -2.5, 1.7), (.1, 5.4, 3.5), wall, bevel=0) for s in (-1, 1)]; box((0, -2.2, 3.3), (8, 5, .1), mat("ceil", "#e9e8e6" if not allon else "#e8d9c2", .8), bevel=0); box((0, .03, 3.12), (7.5, .1, .16), M("walls", "trim", "#e9dcc0", .5), bevel=.03)
    # tiles behind the counter
    t1, t2 = M("tiles", "t1", "#f4c542", .12, coat=1.), M("tiles", "t2", "#fff3d8", .12, coat=1.)
    for r in range(4):
        for c in range(30): box((-2.175 + c * .15, .035, .99 + r * .15), (.142, .03, .142), t1 if (r + c) % 2 else t2, bevel=.008)
    # the counter, its doors, the stove in the middle
    cab = M("cupboards", "cab", "#e2583e", .4, coat=.35); top = M("cupboards", "top", "#f2e3c9", .3, color2="#d9c4a0", scale=14); br = M("cupboards", "br", "#d9a441", .22, 1.)
    for s in (-1, 1):
        box((s * 1.33, -.32, .45), (1.72, .6, .82), cab, bevel=.01); box((s * 1.33, -.34, .885), (1.78, .68, .05), top, bevel=.012)
        for i in range(3): x = s * 1.33 + (i - 1) * .565; box((x, -.63, .43), (.53, .03, .7), cab, bevel=.012); box((x, -.648, .43), (.40, .012, .56), cab, bevel=.02); ball((x + .2, -.675, .62), .022, br)
    st = M("stove", "stove", "#2a6fb0", .25, coat=.8); blk = M("stove", "blk", "#17181b", .3, coat=.5); box((0, -.34, .46), (.86, .66, .86), st, bevel=.03); box((0, -.69, .38), (.66, .03, .46), blk, bevel=.02); cyl((0, -.73, .66), .016, .6, M("stove", "bar", "#e6e8ec", .12, 1.), (0, math.pi / 2, 0)); [disc_((-.3 + i * .15, -.69, .80), .04, M("stove", "kn", "#f2efe6", .3, coat=.5)) for i in range(5)]
    [cyl((x, y, .905), .13, .03, blk) for x in (-.21, .21) for y in (-.2, -.48)]; box((0, -.03, 1.02), (.86, .05, .26), st, bevel=.02)
    # hood
    v = [(-.45, -.55, 2.0), (.45, -.55, 2.0), (.45, 0, 2.0), (-.45, 0, 2.0), (-.2, -.32, 2.45), (.2, -.32, 2.45), (.2, 0, 2.45), (-.2, 0, 2.45)]; hd = M("hood", "hood", "#c77b3b", .2, 1., rvar=.1, scale=4); mesh(v, [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (3, 2, 6, 7), (0, 3, 7, 4)], hd, bevel=.02); box((0, -.55, 1.97), (.94, .04, .08), hd, bevel=.01); box((0, -.16, 2.8), (.4, .32, .75), hd, bevel=.01)
    # kettle
    ke = M("kettle", "kettle", "#e8324e", .15, coat=1.); lathe([(0, .92), (.13, .92), (.145, .96), (.125, 1.06), (.07, 1.12), (.03, 1.13), (0, 1.13)], ke, at=(.21, -.48, 0)); ball((.21, -.48, 1.15), .022, M("kettle", "kk", "#17181b", .4)); tube([(.32, -.48, 1.0), (.40, -.48, 1.03), (.43, -.48, 1.10)], .02, ke, radii=[1.3, 1, .7]); tube([(.10, -.48, 1.07), (.10, -.48, 1.22), (.21, -.48, 1.26), (.32, -.48, 1.22), (.32, -.48, 1.07)], .012, M("kettle", "kh", "#17181b", .4))
    # shelves: plates to the left, jars to the right
    wd = M("shelves", "wd", "#8a5a36", .5, color2="#6f4526", scale=4, stretch=(1, 12, 12)); pc = ("#2f8cff", "#ffb627", "#ff5d73", "#23b38a", "#f4efe4", "#8f6bff")
    for s in (-1, 1):
        for z in (1.72, 2.2): box((s * 1.4, -.12, z), (1.55, .28, .04), wd, bevel=.006)
    for z in (1.74, 2.22):
        for i in range(6): c = pc[(i + int(z)) % 6]; x = -2.02 + i * .25; o = lathe([(0, 0), (.07, 0), (.155, .022), (.16, .03), (.07, .014), (0, .012)], M("plates", "pl" + c, c, .15, coat=.9), at=(x, -.07, z + .16), rot=(1.35, 0, 0)); 
    for z in (1.74, 2.22):
        for i in range(6):
            x = .78 + i * .25; h = (.2, .26, .17, .24, .2, .22)[i]; c = ("#d98a2b", "#7a3b1d", "#5e8c3a", "#e8c34a", "#b5382b", "#e9dcc0")[(i + (z > 2) * 2) % 6]; cyl((x, -.12, z + h / 2), .075, h, M("jars", "jr" + c, c, .35, coat=.8), bevel=.015); cyl((x, -.12, z + h + .02), .06, .04, M("jars", "lid", "#c08a52", .6), bevel=.008)
    # bread, radio
    ra = M("radio", "ra", "#23b38a", .35, coat=.5); box((-1.75, -.35, 1.04), (.46, .2, .27), ra, bevel=.05); [box((-1.83, -.455, .97 + i * .035), (.22, .012, .012), M("radio", "gr", "#fff3d8", .5), bevel=0) for i in range(5)]; disc_((-1.61, -.455, 1.08), .055, M("radio", "di", "#fff3d8", .3, glow=.5)); disc_((-1.61, -.455, .96), .028, M("radio", "dk", "#17181b", .4)); tube([(-1.92, -.35, 1.17), (-1.92, -.35, 1.27), (-1.58, -.35, 1.27), (-1.58, -.35, 1.17)], .012, M("radio", "hn", "#17181b", .4))
    # cat, asleep to all this, sits on the counter
    ca = M("cat", "cat", "#e8862e", .9, color2="#c9621a", scale=9, stretch=(1, 1, 3), sheen=.6); cw = M("cat", "cw", "#fff3e0", .9); g = empty((1.72, -.36, .91)); g.rotation_euler = (0, 0, .25)
    lathe([(0, 0), (.13, 0), (.15, .06), (.135, .18), (.09, .28), (.05, .33), (0, .34)], ca, parent=g); ball((0, -.03, .40), .092, ca, (1.08, .95, .92), parent=g); ball((0, -.115, .375), .035, cw, (1.2, .6, .8), parent=g); ball((0, -.10, .16), .075, cw, (.9, .8, 1.5), parent=g)
    for s in (-1, 1): e = lathe([(.036, 0), (0, .075)], ca, parent=g, n=4); e.location = (s * .055, -.02, .465); e.rotation_euler = (0, s * .28, .78); ball((s * .038, -.108, .415), .013, M("cat", "ey", "#1b1410", .1, coat=1.), parent=g); ball((s * .06, -.12, .02), .04, cw, (1, 1.4, .7), parent=g)
    tube([(.1, .05, .03), (.24, -.02, .03), (.26, -.16, .03), (.14, -.24, .03)], .026, ca, parent=g); ball((0, -.142, .385), .009, M("cat", "ns", "#d9596b", .4), parent=g)
    # fridge and dresser
    fr = M("fridge", "fr", "#8fd3c8", .2, coat=1.); box((2.98, -.42, .98), (.82, .76, 1.86), fr, bevel=.12, seg=8); box((2.98, -.81, 1.38), (.76, .05, .95), fr, bevel=.08, seg=6); box((2.98, -.81, .46), (.76, .05, .8), fr, bevel=.08, seg=6); [tube([(2.67, -.84, z), (2.67, -.90, z + .03), (2.67, -.90, z + .25), (2.67, -.84, z + .28)], .016, M("fridge", "fh", "#e6e8ec", .12, 1.)) for z in (1.05, .5)]
    [box((x, -.845, z), (.13, .01, .16), M("fridge", "nt" + c, c, .8), (0, r, 0), bevel=0) for x, z, c, r in ((2.98, 1.55, "#ffd21f", .1), (3.16, 1.42, "#ff8fb0", -.12), (3.02, 1.3, "#ffffff", .03))]
    dr = M("dresser", "dr", "#5b4bb5", .45, coat=.3); box((-2.98, -.32, 1.05), (.86, .56, 2.1), dr, bevel=.02); [box((-2.98 + s * .205, -.61, 1.36), (.38, .03, 1.3), dr, bevel=.015) for s in (-1, 1)]; [box((-2.98, -.61, .2 + i * .22), (.79, .03, .2), dr, bevel=.015) for i in range(3)]; [ball((-2.98 + x, -.64, z), .02, br if ("dresser" in ON or allon) else WHITE) for x, z in ((-.05, 1.3), (.05, 1.3), (0, .2), (0, .42), (0, .64))]
    # table and rug
    rug = M("rug", "rug", "#d92f5b", .95, bump=.8, bscale=140); cyl((0, -3.0, .011), 1.75, .022, rug, bevel=.008, n=128); [cyl((0, -3.0, .0125 + i * .001), r, .022, M("rug", "rg" + str(r), c, .95), bevel=0, n=128) for i, (r, c) in enumerate(((1.55, "#ffd9a0"), (1.42, "#d92f5b"), (1.1, "#ffb627"), (.98, "#8f2456")))]
    tb = M("table", "tb", "#b97a45", .35, color2="#99602f", scale=3, stretch=(1, 10, 1), coat=.4); lathe([(0, .68), (.74, .68), (.78, .70), (.78, .73), (.76, .745), (0, .745)], tb, at=(0, -2.9, 0), n=128); lathe([(0, .02), (.36, .02), (.36, .05), (.10, .11), (.07, .3), (.09, .6), (.2, .68)], tb, at=(0, -2.9, 0))
    # on it: bowl, mug, book
    bw = M("bowl", "bw", "#2f6fe0", .15, coat=1.); lathe([(0, .75), (.09, .75), (.10, .765), (.2, .84), (.235, .90), (.225, .90), (.18, .845), (.08, .785), (0, .78)], bw, at=(.26, -3.0, 0)); le = M("bowl", "le", "#ffd21f", .45, bump=.3, bscale=60); [ball((.26 + x, -3.0 + y, z), .062, le, (1.25, 1, 1), (0, r, r * 2)) for x, y, z, r in ((-.09, 0, .87, .2), (.06, -.07, .88, .9), (.07, .08, .88, -.6), (-.02, .09, .89, .4), (-.01, -.02, .95, -.2))]
    mg = M("mug", "mg", "#ff6a3d", .2, coat=.9); lathe([(0, .75), (.055, .75), (.062, .76), (.062, .87), (.054, .87), (.054, .77), (0, .765)], mg, at=(-.36, -3.18, 0)); cyl((-.36, -3.18, .85), .053, .004, M("mug", "cf", "#4a2613", .2), bevel=0); tube([(-.42, -3.18, .85), (-.47, -3.18, .84), (-.47, -3.18, .79), (-.42, -3.18, .775)], .011, mg)
    # the plant
    plant()
    # lamp over the table
    la = M("lamp", "la", "#ffb627", .3, coat=.6); lathe([(.05, 2.36), (.09, 2.33), (.32, 2.14), (.43, 2.02), (.425, 2.015), (.31, 2.125), (.05, 2.33)], la, at=(0, -2.9, 0), n=96); tube([(0, -2.9, 2.35), (0, -2.9, 3.3)], .01, M("lamp", "co", "#17181b", .5)); ball((0, -2.9, 2.10), .09, mat("bulb", "#fff0cf", .3, glow=30 if allon or "lamp" in ON else .6))
    if allon or "lamp" in ON: l = D.lights.new("p", "POINT"); l.energy = 95 if allon else 30; l.color = srgb("#ffd59a")[:3]; l.shadow_soft_size = .1; o = link(D.objects.new("p", l)); o.location = (0, -2.9, 1.98)
    seat(-1.72, 1, 0); seat(1.72, -1, 1)
    if allon:
        area((0, -.25, 1.66), (0, -.2, .9), 3.6, 34, "#ffcf94", .1); area((-3.0, -6.5, 3.1), (0, -1, .8), 1.6, 120, "#ffdcb4"); area((3.2, -5.2, 2.8), (0, -1, 1), 1.4, 60, "#c9d8ff"); area((0, -.1, 3.0), (0, .1, 2.2), 5, 30, "#ffbf80", .1)
    else: area((-2.4, -6.8, 3.2), (0, -1, .8), 3.2, 280, "#ffffff"); area((3, -6, 3.2), (0, -1, 1), 3, 90, "#f4f6ff"); area((0, -2.4, 3.2), (0, -2.4, 0), 3, 60)
    camera((0, -8.1, 1.52), (0, -1, 1.28), 38, 5.6, focus=(0, -1.6, 1.2))
def disc_(at, r, m): return cyl(at, r, .03, m, (math.pi / 2, 0, 0), bevel=.006)
def plant():
    x, y = -.06, -2.78; k = PLANT
    if k == 0: lathe([(0, .75), (.05, .75), (.085, .80), (.09, .87), (.05, .95), (.035, .99), (.045, 1.01), (.03, 1.0), (.03, .95), (0, .94)], M("vase", "va", "#f4efe4", .2, coat=1.), at=(x, y, 0)); gr = M("vase", "gr", "#4f8a4a", .6); [tube([(x, y, .95), (x + .10 * math.cos(a), y + .1 * math.sin(a), 1.12), (x + .2 * math.cos(a), y + .16 * math.sin(a), 1.24 + .05 * (i % 2))], .006, gr) for i, a in enumerate([j * 1.26 for j in range(5)])]; [ball((x + .2 * math.cos(j * 1.26), y + .16 * math.sin(j * 1.26), 1.25 + .05 * (j % 2)), .055, M("vase", "fl", "#ff8fb0", .6), (1, 1, .8)) for j in range(5)]
    elif k == 1: g = mat("cg", "#3f8f4f", .55, bump=.5, bscale=50); cyl((x, y, .82), .12, .15, mat("pt", "#e2583e", .7), bevel=.02); ball((x, y, 1.13), .12, g, (1, 1, 2.0)); [tube([(x, y, 1.08 + h), (x + s * .2, y, 1.08 + h), (x + s * .22, y, 1.26 + h)], .05, g) for s, h in ((-1, .02), (1, .1))]; ball((x, y, 1.38), .05, mat("cf", "#ff5fa0", .5), (1, 1, .7))
    elif k == 2: cyl((x, y, .82), .13, .15, mat("pt", "#fff3d8", .4, coat=.6), bevel=.02); tube([(x, y, .9), (x + .03, y, 1.15), (x - .02, y, 1.42)], .022, mat("tr", "#8a5a36", .8)); g = mat("pg", "#2f9a5a", .45); [tube([(x - .02, y, 1.42), (x - .02 + .2 * math.cos(a), y + .2 * math.sin(a), 1.60), (x - .02 + .42 * math.cos(a), y + .4 * math.sin(a), 1.44)], .03, g, radii=[.6, 1.2, .2]) for a in [i * .698 for i in range(9)]]
    else: cyl((x, y, .82), .13, .15, mat("pt", "#2f6fe0", .3, coat=.8), bevel=.02); tube([(x, y, .9), (x + .02, y, 1.2), (x, y, 1.45)], .018, mat("st", "#5e9c3a", .6)); pe = mat("pe", "#ffc21f", .55); [ball((x + .165 * math.cos(a), y - .02, 1.52 + .165 * math.sin(a)), .075, pe, (1.25, .22, .5), (0, -a, 0)) for a in [i * math.tau / 14 for i in range(14)]]; o = ball((x, y - .03, 1.52), .12, mat("se", "#4a2613", .9, bump=1, bscale=60), (1, .35, 1)); [ball((x + s * .12, y, 1.15), .07, mat("lf", "#4f9a3a", .6), (1.3, .3, .7), (0, s * .5, 0)) for s in (-1, 1)]
if __name__ == "__main__":
    os.makedirs(f"{OUT}/kitchen", exist_ok=True); w = int(os.environ.get("WIDE", 1920))
    for n in sys.argv[1:]:
        p = f"{OUT}/kitchen/{n}.png"
        if (os.path.exists(p) or os.path.exists(p.replace(".png", ".jpg"))) and not os.environ.get("AGAIN"): continue
        t = time.time(); ON.clear(); SEAT = PLANT = 0
        if n.startswith("chairs") and n[-1].isdigit(): SEAT = int(n[-1])
        elif n.startswith("plant"): PLANT = int(n[-1]); ON.add("all")
        else: ON.add(n)
        build(); s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 80)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.use_motion_blur = False; J = bool(os.environ.get("JPG")) and "line" not in p; s.render.image_settings.file_format = "JPEG" if J else "PNG"; s.render.image_settings.quality = 96; p = p.replace(".png", ".jpg") if J else p; s.render.filepath = p; bpy.ops.render.render(write_still=True); print(n, round(time.time() - t, 1), flush=True)
