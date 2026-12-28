# The real-world pictures: one button, eight places, and the notebook. python film.py [names]
from lib import *
import time
HERE = os.path.dirname(os.path.abspath(__file__)); R = random.Random(3)
F = lambda: D.fonts.load(os.path.join(HERE, "f800.ttf"), check_existing=True)
def slab(at, w, h, depth, r, m, round_=.02, parent=None, rot=(0, 0, 0)):   # a plate with round corners, facing us
    c = D.curves.new("slab", "CURVE"); c.dimensions = "2D"; c.fill_mode = "BOTH"; s = c.splines.new("POLY"); p = []; r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    for cx, cz, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)): p += [(cx + (r - round_) * math.cos(math.radians(a + i * 7.5)), cz + (r - round_) * math.sin(math.radians(a + i * 7.5))) for i in range(13)] if r > round_ else [(cx + r - round_ if a in (0, 270) else cx - r + round_, cz + r - round_ if a < 180 else cz - r + round_)]
    s.points.add(len(p) - 1); [setattr(s.points[i], "co", (x, z, 0, 1)) for i, (x, z) in enumerate(p)]; s.use_cyclic_u = True; c.extrude = max(.0005, depth / 2 - round_); c.bevel_depth = round_; c.bevel_resolution = 5; c.materials.append(m)
    o = link(D.objects.new("slab", c)); o.location = at; o.rotation_euler = (math.pi / 2 + rot[0], rot[1], rot[2]); return o
def text(s, at, size, m, depth=.004, align="CENTER", rot=(0, 0, 0)):
    c = D.curves.new("t", "FONT"); c.body = s; c.font = F(); c.size = size; c.align_x = align; c.align_y = "CENTER"; c.extrude = depth; c.bevel_depth = min(.002, depth / 2); c.materials.append(m); o = link(D.objects.new("t", c)); o.location = at; o.rotation_euler = (math.pi / 2 + rot[0], rot[1], rot[2]); return o
def disc(at, r, h, m, bevel=.02): return cyl(at, r, h, m, (math.pi / 2, 0, 0), bevel)
GREEN = "#009a44"
def go(y=0, glow=0., coat=.6, rough=.3, depth=.16, color=GREEN, ink="#ffffff", inkglow=0.):   # the button: 1 wide, .5 high
    slab((0, y, 0), 1, .5, depth, .13, mat("go", color, rough, coat=coat, glow=glow), .035); text("Go", (0, y - depth / 2 - .003, -.012), .34, mat("ink", ink, .4, glow=inkglow), .004)
def cam(d=9.2, x=0, z=0, f=4.): return camera((x, -d, z), (0, 0, 0), 85, f, (0, -.05, 0))

def lift():
    world("#8a93a0", .5); st = mat("steel", "#aeb4ba", .28, 1., bump=.05, bscale=6, stretch=(1, 1, 90)); box((0, .3, 0), (6, .3, 5), st, bevel=.0); rim = mat("rim", "#dfe3e7", .15, 1.)
    slab((0, .13, 0), 1.16, .66, .08, .2, rim, .03); go(.02, glow=.9, inkglow=1.2)
    lit = mat("lit", "#ffe9b0", .4, glow=3.); wh = mat("wh", "#f3f1ea", .4, coat=.3); bk = mat("bk", "#22262b", .5)
    for i, n in enumerate(("4", "5", "6", "1", "2", "3")):
        x, z = (i % 3 - 1) * .74, .8 if i < 3 else -.8; disc((x, .11, z), .27, .09, rim); disc((x, .07, z), .215, .1, wh); text(n, (x, .012, z), .24, bk); [ball((x + .34 + k * .03, .145, z + j * .03), .009, rim) for k in range(2) for j in range(3) if (i + k + j) % 3]
    area((-2.5, -3, 3), (0, 0, 0), 2, 160, "#fff1dc"); area((3, -2.5, -.5), (0, 0, 0), .8, 60, "#cfe2ff"); area((0, -5, 4), (0, 0, 0), 4, 90); cam()
def doorbell():
    world("#cfe0ee", .8); br = [mat(f"b{i}", c, .9, bump=.7, bscale=26, color2=d, scale=5) for i, (c, d) in enumerate((("#a8492f", "#8d3a26"), ("#b85a3a", "#93452c"), ("#8f3d2a", "#7a3020"), ("#c06b48", "#a4543a")))]; box((0, .5, 0), (9, .3, 7), mat("mortar", "#b9ad9b", .95, bump=.5, bscale=60), bevel=0)
    for r in range(-6, 7):
        for c in range(-5, 6): box((c * 1.02 + (r % 2) * .51, .33 + R.uniform(-.012, .012), r * .37), (.96, .2, .31), R.choice(br), (0, R.uniform(-.008, .008), 0), bevel=.03)
    ba = mat("brass", "#d9a441", .22, 1., rvar=.12, scale=5); slab((0, .19, 0), 1.5, 1.0, .1, .22, ba, .04); slab((0, .13, 0), 1.12, .62, .06, .18, mat("dark", "#4a3510", .4, 1.), .02); go(.05); [disc((x, .13, z), .05, .04, ba, .01) for x in (-.65, .65) for z in (-.4, .4)]; [box((x, .105, z), (.07, .01, .012), mat("sl", "#4a3510", .6), (0, .6, 0), bevel=0) for x in (-.65, .65) for z in (-.4, .4)]
    lf = [mat(f"l{i}", c, .55, sss=.1) for i, c in enumerate(("#3f7d3a", "#57984a", "#2f6a38"))]; vine = [(-2.9 + i * .3, .12, 1.15 + .25 * math.sin(i * .9)) for i in range(22)]; tube(vine, .025, mat("vine", "#5d4a30", .9))
    for i in range(150):
        k = R.random() * 21; j = int(k); p = Vector(vine[j]).lerp(Vector(vine[min(21, j + 1)]), k - j) + Vector((R.uniform(-.2, .2), R.uniform(-.14, .06), R.uniform(-.28, .5))); ball(p, .15, R.choice(lf), (1, .14, .8), (R.uniform(-.5, .5), R.uniform(0, 6), R.uniform(-.6, .6)))
    sun((.5, .75, -.6), 4.2, "#fff0d8", .03); cam()
def arcade():
    world("#1a1030", .5); box((0, .45, 0), (8, .3, 6), mat("panel", "#2b2a6b", .3, coat=.7), bevel=0)
    for i, c in enumerate(("#ff4f8b", "#ffb627", "#35d0ff")): tube([(-4, .29, -1.5 + i * .17), (-1.6, .29, -1.5 + i * .17), (0, .29, -1.02 + i * .17), (1.6, .29, -1.5 + i * .17), (4, .29, -1.5 + i * .17)], .055, mat(f"st{i}", c, .4, glow=.6))
    slab((0, .24, 0), 1.2, .7, .16, .2, mat("bez", "#101014", .25, coat=.8), .05); go(.06, glow=.7, inkglow=.8)
    for x, z, c in ((1.35, .55, "#ff3b4e"), (1.95, .35, "#ffd21f"), (1.4, -.35, "#2f8cff"), (2.0, -.55, "#ffffff")): disc((x, .24, z), .27, .16, mat("ring" + c, "#101014", .3, coat=.6), .05); disc((x, .13, z), .2, .2, mat("p" + c, c, .2, coat=1., glow=.25), .06)
    disc((-1.55, .24, .1), .42, .12, mat("dust", "#15151a", .35, coat=.5), .05); cyl((-1.55, -.15, .1), .055, .7, mat("chrome", "#e6e8ec", .1, 1.), (math.pi / 2, 0, 0)); ball((-1.55, -.52, .1), .23, mat("knob", "#ff3b4e", .15, coat=1.))
    area((-2.5, -3, 2.5), (0, 0, 0), 1.6, 130, "#ff9ad5"); area((3, -3, 2), (0, 0, 0), 1.6, 130, "#8fd0ff"); area((0, -3, -3), (0, 0, 0), 2, 40); cam()
def crossing():
    world("#a9cbe8", .9, "#e8f2fa"); ye = mat("yel", "#f5b81c", .4, coat=.4, bump=.12, bscale=30); cyl((0, .75, 0), .34, 9, mat("pole", "#6f7a80", .4, .8)); slab((0, .28, .1), 1.5, 2.5, .5, .16, ye, .06); slab((0, .02, 0), 1.16, .66, .06, .19, mat("bz", "#17181b", .4, coat=.3), .025); go(-.05)
    w = mat("w", "#ffffff", .5); slab((0, .02, 0.79), 1.1, .62, .04, .06, mat("sg", "#1d2126", .5), .01); ball((-.02, -.03, 1.01), .055, w, (1, .4, 1)); tube([(-.02, -.02, 0.93), (-.03, -.02, 0.73)], .045, w); tube([(-.03, -.02, 0.75), (-.14, -.02, 0.57)], .03, w); tube([(-.03, -.02, 0.75), (.08, -.02, 0.65), (.1, -.02, 0.55)], .03, w); tube([(-.02, -.02, 0.90), (.12, -.02, 0.80)], .024, w); tube([(-.02, -.02, 0.90), (-.13, -.02, 0.79)], .024, w)
    [disc((x, .02, z), .045, .05, mat("bolt", "#c9ced2", .25, 1.), .01) for x in (-.62, .62) for z in (-1.02,)]; tube([(-.42, .01, -.62), (.42, .01, -.62)], .03, w); 
    box((0, 26, -3.2), (80, 50, .1), mat("road", "#4a4f55", .9), bevel=0); [box((x, 9, -3.1), (.9, 7, .02), w, bevel=0) for x in (-7, -5, -3, 3, 5, 7)]
    for x, c in ((-13, "#d86a4a"), (-7.5, "#e9c98f"), (-1, "#8fb0c4"), (6, "#c65b4e"), (12, "#e8dcc4")):
        box((x, 26, 3), (6, 4, 13 + (x % 5)), mat("bl", c, .8), bevel=0); [box((x + i * 1.5 - 1.5, 23.95, j * 2 - 2), (.8, .1, 1.2), mat("gl", "#bfe0f2", .2), bevel=0) for i in range(3) for j in range(5)]
    for x, c in ((-4.6, "#2f7fd6"), (4.9, "#e0453a")): box((x, 15, -2.2), (3.6, 1.6, 1.), mat("car", c, .2, coat=1.), bevel=.3); box((x, 15, -1.4), (2, 1.4, .8), mat("cg", "#20303a", .1), bevel=.25)
    sun((.45, .8, -.6), 4., "#fff2dc"); cam(f=2.2)
def oven():
    world("#e9e4da", .7); wh = mat("enam", "#f1ede4", .25, coat=.8); box((0, .45, 0), (9, .3, 7), wh, bevel=0); slab((0, .24, 0), 1.18, .68, .1, .19, mat("ch", "#d8dbde", .12, 1.), .035); go(.12)
    ch = mat("chrome", "#e3e6e9", .12, 1.); 
    for x in (-1.5, 1.5):
        disc((x, .22, .0), .44, .1, ch, .04); disc((x, .08, .0), .34, .3, mat("dial", "#26282c", .35, coat=.4), .06); box((x, -.09, .0), (.09, .05, .6), wh, (0, .5 * x, 0), bevel=.02)
        for i in range(11): a = math.radians(-60 + i * 30); box((x + .57 * math.sin(a), .295, .57 * math.cos(a)), (.02, .01, .07), mat("tick", "#33363a", .6), (0, a, 0), bevel=0)
    slab((0, .24, 1.0), 1.5, .5, .1, .08, mat("disp", "#0f1412", .1, coat=1.), .02); text("0:30", (0, .18, 1.0), .34, mat("led", "#7dffb0", .5, glow=5.)); disc((0, .3, -2.55), 1.9, .2, ch, .06); disc((0, .22, -2.55), 1.62, .2, mat("glass", "#2b1c12", .05, coat=1., glow=.0), .1)
    area((-3, -4, 3.5), (0, 0, 0), 2.4, 200, "#fff4e2"); area((3.5, -3, .5), (0, 0, 0), 1.2, 60, "#dcebff"); cam()
def keyboard():
    world("#c9c4ea", .7); box((0, .55, 0), (9, .3, 7), mat("case", "#5a4fcf", .45, coat=.3), bevel=0); keys = [mat(f"k{i}", c, .5, coat=.15) for i, c in enumerate(("#f4f0ff", "#ded6ff", "#ffcf5c", "#ff8fb0"))]; bk = mat("leg", "#4a3fa6", .5); go(.14, depth=.34, coat=.2, rough=.45)
    rows = [("QWERTYUI", .0), ("ASDFGHJK", .0), ("ZXCVBNM", .0)]
    def cap(x, z, w, s, m): slab((x, .24, z), w, .5, .3, .09, m, .05); slab((x, .07, z + .015), w - .12, .39, .02, .08, m, .008); s and text(s, (x - w / 2 + .17, .055, z + .1), .15, bk, .002)
    for r, z in ((2, 1.12), (1, .56), (-1, -.56), (-2, -1.12)):
        x = -3.4 + .14 * r
        for i, s in enumerate({2: "123456789012", 1: "QWERTYUIOPAS", -1: "ZXCVBNM,.!?/", -2: "@#$%&*()+=-_"}[r]): cap(x + i * .56, z, .5, s, keys[2 if (i + r) % 7 == 0 else 1 if (i * 3 + r) % 5 == 0 else 0])
    for i, s in enumerate("FDSA"): cap(-.78 - i * .56, 0, .5, s, keys[0]); cap(.78 + i * .56, 0, .5, "JKL;"[i], keys[3 if i == 1 else 0])
    area((-3, -4, 3.5), (0, 0, 0), 2., 220, "#fff1e0"); area((3, -3, -2), (0, 0, 0), 2, 70, "#c9d8ff"); cam()
def rocket():
    world("#0b1418", .6); box((0, .5, 0), (9, .3, 7), mat("desk", "#4b5a52", .5, .3, bump=.15, bscale=20), bevel=0); ye, bk = mat("hz", "#f2c21a", .5), mat("hb", "#17181a", .5)
    slab((0, .3, 0), 1.9, 1.3, .1, .06, ye, .015); [box((x, .243, z), (.12, .01, .24), bk, (0, .7, 0), bevel=0) for x in [i * .27 - .81 for i in range(7)] for z in (-.545, .545)]; [box((x, .243, z), (.12, .01, .2), bk, (0, .7, 0), bevel=0) for x in (-.86, .86) for z in (-.3, 0, .3)]; slab((0, .22, 0), 1.4, .84, .08, .06, mat("in", "#2a2e31", .4, .6), .02); go(.08, glow=1.1, inkglow=1.3)
    gl = mat("cover", "#ffd9d0", .04, trans=.95); box((0, -.12, .98), (1.5, .75, .05), gl, (.35, 0, 0), bevel=.02); [cyl((x, .16, .66), .05, .2, mat("hin", "#b8bfc4", .3, 1.), (0, math.pi / 2, 0)) for x in (-.6, .6)]
    for i in range(5):
        for s in (-1, 1): x = s * (1.45 + .42 * (i % 2)); z = -1.2 + .55 * i; disc((x, .3, z), .1, .1, mat("mh", "#c0c6ca", .3, 1.), .02); cyl((x, .1, z + .05), .035, .34, mat("tg", "#e4e8ea", .15, 1.), (math.pi / 2 - .5, 0, 0)); ball((x + .22, .3, z + .1), .05, mat(f"lamp{i}{s}", ("#ff4030", "#ffb020", "#40ff80")[(i + s) % 3], .3, glow=6.))
    slab((0, .3, -.87), 1.5, .27, .06, .03, mat("lab", "#d8d4c4", .7), .008); text("NO GOING BACK", (0, .262, -.87), .14, bk)
    area((-2, -3, 3), (0, 0, 0), 1.4, 110, "#ffe6c8"); area((3, -2, 1), (0, 0, 0), .8, 70, "#6fd0ff"); cam()
def roof():
    world("#f08a6a", 1., "#3a4f9c"); k = 1.; bk = mat("fr", "#23262e", .6, .5)
    slab((0, .1, 0), 1.24, .74, .1, .2, mat("bd", "#0f3a26", .4, coat=.5), .02); go(.0, glow=2.2, inkglow=6.)
    for i in range(30):
        t = i / 30 * 4; s = t % 1; x, z = ((-.56 + 1.12 * s, .315), (.565, .31 - .62 * s), (.56 - 1.12 * s, -.315), (-.565, -.31 + .62 * s))[int(t)]; ball((x, .03, z), .017, mat("bulb", "#fff0c0", .4, glow=14.))
    for x in (-.5, 0, .5): tube([(x, .3, -.3), (x, .3, -.95)], .022, bk); tube([(x, .3, -.3), (x, .95, -.95)], .016, bk)
    for z in (-.2, .2): tube([(-.6, .25, z), (.6, .25, z)], .016, bk)
    for a, b in ((-.5, 0), (0, .5)): tube([(a, .3, -.92), (b, .3, -.36)], .01, bk); tube([(b, .3, -.92), (a, .3, -.36)], .01, bk)
    box((0, 1.2, -2.0), (4.2, 2.4, 2.1), mat("brick", "#7a3f3a", .9, bump=.4, bscale=30), bevel=.02); box((0, 1.2, -.93), (4.3, 2.5, .07), mat("cop", "#c9b6a0", .8), bevel=.01); cyl((-1.5, 1., -.55), .28, .6, mat("tank", "#8a5a3c", .8), bevel=.02); lathe([(.32, 0), (.0, .22)], mat("tr", "#4a3a34", .7), (-1.5, 1., -.25)); box((1.45, .9, -.72), (.6, .5, .4), mat("ac", "#aeb4b8", .5, .3), bevel=.02)
    R.seed(5)
    for i in range(46):
        x = R.uniform(-15, 15); y = R.uniform(8, 26); h = R.uniform(2, 7) * (1.25 if abs(x) > 3 else .7); w = R.uniform(1.2, 2.6); m = mat("c", R.choice(("#5a4a78", "#7a4f74", "#41508a", "#96586a", "#34406e")), .8); box((x, y, -5 + h / 2), (w, w, h), m, bevel=0); lm = mat("win", "#ffd98a", .5, glow=2.6)
        for a in range(int(w / .32)):
            for b in range(int(h / .42)):
                if R.random() < .3: box((x - w / 2 + .2 + a * .32, y - w / 2 - .01, -5 + .3 + b * .42), (.14, .02, .2), lm, bevel=0)
    area((-3, -3, 1.5), (0, 0, 0), 2., 45, "#ffb08a"); sun((.6, .5, -.25), 1.6, "#ffa070"); cam(9.6, z=-.5, f=5.)
def note():
    world("#c8c8c8", .5); import subprocess, shutil; os.path.exists(os.path.join(HERE, "sketch.png")) or subprocess.run([shutil.which("python3") or sys.executable, "sketch.py"], cwd=HERE, check=True); im = D.images.load(os.path.join(HERE, "sketch.png")); m = mat("paper", "#ffffff", .85); n = m.node_tree; t = n.nodes.new("ShaderNodeTexImage"); t.image = im; n.links.new(t.outputs[0], n.nodes["Principled BSDF"].inputs["Base Color"]); NX, NY = 60, 40; W, H = 3.0, 2.125; v = []; f = []
    hill = lambda x: .30 * math.exp(-((x + 1.75) / .34) ** 2) + .02 * math.sin(x * 2.1)
    for j in range(NY + 1):
        for i in range(NX + 1): x = -W / 2 + W * i / NX; v.append((x, -hill(x), -H / 2 + H * j / NY))
    for j in range(NY):
        for i in range(NX): a = j * (NX + 1) + i; f.append((a, a + 1, a + NX + 2, a + NX + 1))
    o = mesh(v, f, m); uv = o.data.uv_layers.new(name="uv")
    for l in o.data.loops: q = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((q.x + W / 2) / W, (q.z + H / 2) / H)
    pg = mat("pg", "#e4e4e4", .85); [box((.03 + .008 * i, .05 + .02 * i, -.01 * i), (3.03, .012, 2.14), pg, bevel=.003) for i in range(6)]; tube([(-1.62, -.02, -1.4), (-1.62, -.02, 1.4)], .17, mat("spine", "#d6d6d6", .8)); box((-3.2, .03, 0), (3, .1, 2.3), pg, bevel=.03); box((0, .35, 0), (12, .3, 9), mat("desk", "#3a3a3a", .5, color2="#262626", scale=3, stretch=(.5, 1, 7), bump=.2, bscale=8), bevel=0)
    y = mat("pen", "#e8b22a", .4, coat=.6); a, b = Vector((1.42, -.12, -.98)), Vector((2.25, -.12, .55)); q = (b - a).normalized(); tube([a + q * .28, b], .062, y); tube([a + q * .28, a + q * .08], .05, mat("wood", "#e3c79a", .7), radii=[1, .32]); tube([a + q * .09, a], .018, mat("lead", "#222222", .4), radii=[1, .3])
    area((-3.4, -2.6, 2.6), (0, 0, 0), 1.0, 210, "#ffffff"); area((3, -4, 1), (0, 0, 0), 3, 30); camera((0, -5.6, 0), (0, 0, 0), 46, 5., (0, 0, 0))
ALL = dict(lift=lift, doorbell=doorbell, arcade=arcade, crossing=crossing, oven=oven, keyboard=keyboard, rocket=rocket, roof=roof, note=note)
if __name__ == "__main__":
    os.makedirs(f"{OUT}/f", exist_ok=True); w = int(os.environ.get("WIDE", 1920))
    for n in sys.argv[1:] or ALL:
        p = f"{OUT}/f/{n}.png"
        if os.path.exists(p) and not os.environ.get("AGAIN"): continue
        t = time.time(); fresh(); ALL[n](); s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 64)); s.render.use_motion_blur = False; s.render.image_settings.file_format = "PNG"; s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.filepath = p; bpy.ops.render.render(write_still=True); print("picture", n, round(time.time() - t, 1), flush=True)
