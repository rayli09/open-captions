# The film's pictures, 25 a second, named by their place in the film. python film.py open|cuts|last|all [picture numbers]
from worlds import *
import time
FPS_ = 25; S16 = 3; CUTS0 = 120; LAST0 = 288; PRESS = 336; END = 360
# place, hand, length in sixteenths, sideways, forward, turn in degrees, height. Bright ones first, then darker, then night, then the sun comes up.
SHOTS = [
 ("sofa","paw",1,0,-.4,0,1.5),("sofa","mitt",1,.4,.3,8,1.1),("kitchen","mitt",2,0,-.2,0,1.6),("kitchen","rubber",1,-.5,.4,-8,1.5),("sink","rubber",2,0,-.5,0,1.6),("sink","claw",1,-.5,-.2,-6,1.5),
 ("slope","knit",1,0,0,0,1.6),("slope","sticks",1,-1.2,3,-10,1.7),("slope","knit",2,1.,8,6,1.6),("desert","mummy",1,0,0,0,1.6),("desert","bones",1,2.,4,12,1.7),("desert","mummy",2,-2,8,-10,1.6),("deck","hook",2,0,-1,0,1.6),("deck","tentacle",1,-.9,1.5,-8,1.6),("deck","hook",1,1.,3,10,1.5),
 ("jungle","dino",2,0,0,0,1.6),("jungle","human",1,1.2,3,-14,1.5),("jungle","dino",1,-1,6,12,1.8),("reef","claw",1,0,0,0,1.6),("reef","diver",2,-1,2,-10,1.7),("reef","tentacle",1,1.4,3,10,1.5),("reef","diver",1,.4,5,0,2.),
 ("factory","robot",2,0,0,0,1.7),("factory","catcher",1,.6,5,8,1.7),("factory","robot",1,-.7,9,-8,2.),
 ("ring","boxing",2,0,-.6,0,1.6),("ring","mitt",1,-1.2,0,-12,1.6),("ring","boxing",1,1.,.4,-10,1.5),("yard","sticks",2,0,0,0,1.6),("yard","knit",1,-1.,1.5,-12,1.6),("yard","paw",1,.5,2.2,12,1.),
 ("stadium","catcher",2,0,0,0,1.7),("stadium","boxing",1,2,5,14,1.7),("moon","space",2,0,0,0,1.6),("moon","dino",1,1.,4,-12,1.7),("moon","space",1,-1.2,3,10,1.6),
 ("graves","bones",2,0,0,0,1.6),("graves","mummy",1,1.,3,-10,1.5),("camp","human",1,0,0,0,1.6),("graves","bones",1,-1.2,6,10,1.7),("camp","paw",1,.8,1.2,-8,.8),("deck","diver",1,0,-1,0,1.6),("city","knit",1,-1.5,0,-6,1.6)]
assert sum(s[2] for s in SHOTS) * S16 == LAST0 - CUTS0, sum(s[2] for s in SHOTS)
def setup():
    s = bpy.context.scene; w = int(os.environ.get("WIDE", 1280)); s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 14)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.image_settings.file_format = "PNG"; s.render.fps = FPS_; return s
def draw(s, i, f):
    p = f"{OUT}/f/{i:03d}.png"
    if os.path.exists(p) and not os.environ.get("AGAIN"): return
    t = time.time(); s.frame_set(f); s.render.filepath = p; bpy.ops.render.render(write_still=True); print("picture", i, round(time.time() - t, 1), "s", flush=True)
def walk(c, k, x, y, turn, z, speed=2.4):
    a = math.radians(turn); near = k in ("kitchen", "sink", "sofa", "ring")
    def go(f): t = f / FPS_; d = speed * (.45 if near else 1) * t; c.location = (x - math.sin(a) * d, y + math.cos(a) * d, z + .025 * math.sin(t * 11)); c.rotation_euler = (math.radians(88), .008 * math.sin(t * 5.5), a); return [c]
    return go
def cuts(want):
    at = CUTS0
    for k, h, n, x, y, turn, z in SHOTS:
        me = [i for i in range(at, at + n * S16) if want(i)]
        if me and any(not os.path.exists(f"{OUT}/f/{i:03d}.png") for i in me) or me and os.environ.get("AGAIN"):
            random.seed(1); R.seed(7); fresh(); s = setup(); WORLDS[k](); c = eye(held(h)); keylight(c, k); every((0, n * S16), walk(c, k, x, y, turn, z)); [draw(s, i, i - at) for i in me]
        at += n * S16
def last(want):
    if not any(want(i) for i in range(LAST0, END)): return
    R.seed(7); fresh(); s = setup(); city(); rig = held("human"); glass = next(o for o in D.objects if o.type == "MESH" and o.data.materials and o.data.materials[0].name.startswith("glass")); im = next(n for n in glass.data.materials[0].node_tree.nodes if n.type == "TEX_IMAGE"); ask, aye = im.image, D.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), "aye.png")); before = set(D.objects); import lib; lib.FINE = .1; m = mat("skin2", "#d99a74", .5, sss=.25, bump=.12, bscale=60)
    # the other hand: a fist with one finger out
    o = melt([tube([(0, 0, 0), (.10, .03, -.34), (.26, -.02, -.66)], 1, None, [.105, .118, .135]), ball((0, 0, .0), .105), ball((.44, -.10, -.98), .36, scale=(1, .8, 1.05)), *[tube([(.30 + i * .17, -.12, -.72 - i * .03), (.26 + i * .17, -.36, -.80 - i * .03), (.36 + i * .15, -.34, -1.05)], 1, None, [.12, .115, .11]) for i in range(3)], *[ball((.26 + i * .17, -.36, -.80 - i * .03), .118) for i in range(3)], tube([(.24, -.1, -1.1), (.12, -.34, -.96), (.30, -.44, -.84)], 1, None, [.13, .12, .105]), tube([(.44, -.1, -1.0), (.72, -.2, -1.5), (1.2, -.5, -2.4)], 1, None, [.27, .24, .25])], m); a, b = Vector((.62, -.17, -1.32)), Vector((1.7, -.75, -3.4)); sl = [tube([a, a.lerp(b, .4), b], 1, mat("cl2", "#5c7fb8", .9, sheen=.4), [.33, .37, .45])]; bpy.ops.mesh.primitive_torus_add(major_radius=.335, minor_radius=.065, location=a, rotation=(b - a).to_track_quat("Z", "Y").to_euler()); sl.append(done(bpy.context.object, mat("cu2", "#f2ece0", .9))); lib.FINE = 1.
    e = empty(); 
    for q in (o, *sl): q.parent = e
    e.parent = rig; c = eye(rig); keylight(c, "city"); go = walk(c, "city", 0, 0, 0, 1.6, .5); P = PRESS - LAST0; way = lambda f: 1 - soft((f - 14) / (P - 20)) if f < P - 6 else .0
    def move(f):
        r = go(f); far = way(f); tap = .10 * (1 - soft((f - (P - 5)) / 4)) if f < P + 1 else .10 * soft((f - P - 1) / 5); e.location = (.02 + 1.5 * far, -.14 - .25 * far - tap, -.41 - 1.7 * far); e.rotation_euler = (0, .25 * far, 0); return [*r, e]
    every((0, END - LAST0), move)
    for i in range(LAST0, END):
        if want(i): im.image = aye if i >= PRESS - 1 else ask; draw(s, i, i - LAST0)
def opening(want):
    if not any(want(i) for i in range(0, CUTS0)): return
    import lib; fresh(); s = setup(); world("#1b2240", .35); wa = mat("wall", "#2f3b66", .8); fl = mat("floor", "#6b4a35", .5, color2="#5c3f2e", scale=2, stretch=(5, .3, 1)); box((0, 2, -.05), (8, 12, .1), fl, bevel=0)
    DX, DW = .55, 1.0   # the door in the far wall
    box((DX - DW / 2 - 2, 4.2, 1.4), (4, .14, 2.9), wa, bevel=0); box((DX + DW / 2 + 2, 4.2, 1.4), (4, .14, 2.9), wa, bevel=0); box((DX, 4.2, 2.55), (DW, .14, .6), wa, bevel=0); fr = mat("frame", "#e8dfcf", .5); [box((DX + a * (DW / 2 + .04), 4.12, 1.12), (.09, .12, 2.25), fr) for a in (-1, 1)]; box((DX, 4.12, 2.27), (DW + .2, .12, .09), fr); hinge = empty((DX - DW / 2, 4.15, 0)); dr = box((DW / 2, 0, 1.12), (DW, .06, 2.22), mat("door", "#d9543a", .4, coat=.4), parent=hinge); [box((DW / 2, -.04, z), (DW * .66, .03, h), mat("panel", "#c9472f", .4), parent=hinge) for z, h in ((.62, .8), (1.62, .85))]; ball((DW - .09, -.09, 1.05), .045, mat("knob", "#d9a441", .2, 1.), parent=hinge)
    # outside: morning
    g = mat("lawn", "#6dbb4c", .9); box((0, 30, -.06), (80, 51, .1), g, bevel=0); box((DX, 14, -.02), (1.5, 19.6, .08), mat("path", "#efe0c0", .9), bevel=0); sky = mat("sky", "#aee3ff", 1, glow=2.2); box((0, 60, 15), (160, .2, 60), sky, bevel=0); R.seed(3); many(16, (-14, 14), (8, 32), lambda x, y, k: (cyl((x, y, .7 * k), .14 * k, 1.4 * k, mat("tr", "#7a5233", .9), n=14), ball((x, y, 2.1 * k), 1.0 * k, mat("tree", R.choice(("#3f9b4a", "#59b04b", "#2f8a4d")), .8), lumps=.3, seed=x)), clear=2.4); [house(x, y, 4, 3, 4, mat("hw", c, .8), mat("hr", d, .8), mat("hl", "#dff3ff", .3)) for x, y, c, d in ((-6, 24, "#f7d9b0", "#c9523a"), (7, 27, "#bfe0e6", "#3c5f8a"))]; sun((-.45, .55, -.7), 4.5, "#fff0d6")
    # the bedside: table, lamp, clock, glass
    t = mat("table", "#a56a3c", .45, color2="#94592f", scale=3, stretch=(3, .4, 1)); box((-.05, .62, .60), (1.0, .62, .05), t, bevel=.02); box((-.05, .66, .34), (.9, .5, .45), t, bevel=.02); ck = mat("clock", "#f1ede2", .3, coat=.6); box((-.36, .76, .70), (.24, .1, .14), ck, bevel=.03); r7 = mat("led", "#ff4a2a", .5, glow=14); face = mat("face", "#141318", .2); box((-.36, .707, .70), (.20, .006, .09), face, bevel=0)
    SEG = {"a": (0, 1, 1), "b": (.5, .5, 0), "c": (.5, -.5, 0), "d": (0, -1, 1), "e": (-.5, -.5, 0), "f": (-.5, .5, 0), "g": (0, 0, 1)}; DIG = {"3": "abgcd", "1": "bc", "2": "abged"}
    for i, ch in ((-1, "3"), (.35, "1"), (1.35, "2")): [box((-.36 + i * .042 + sx * .026, .702, .70 + sz * .026), (.024 if fl_ else .006, .004, .006 if fl_ else .022), r7, bevel=0) for sx, sz, fl_ in (SEG[q] for q in DIG[ch])]
    [box((-.36 - .012, .702, .70 + z), (.006, .004, .006), r7, bevel=0) for z in (-.013, .013)]; cyl((.34, .74, .70), .045, .15, mat("water", "#cfe9ff", .05, trans=.95)); cyl((-.08, .84, .68), .07, .1, mat("lampb", "#2f8f7a", .3, coat=.6)); lathe([(.13, 0), (.08, .15)], mat("lsh", "#f7e6c0", .8), (-.08, .84, .75))
    area((-2.5, 1, 2.6), (0, 1, .6), 1.4, 26, "#8fa6ff"); area((1.6, -1.2, 2.2), (0, .7, .7), 1., 7, "#a9b8ff")
    lib.FINE = .1; before = set(D.objects); ph, glass = phone("#ff4b1f", .9); mid = set(D.objects); KINDS["human"](); more = tube([(-1.35, -.49, -2.75), (-1.7, -.85, -3.3), (-2.9, -2.1, -5.2), (-4.6, -3.9, -8.)], 1, D.materials["cloth"], [.44, .47, .56, .7]); hd = empty(); 
    for o in set(D.objects) - mid - {hd}:
        if o.parent is None: o.parent = hd
    lib.FINE = 1.; rig = empty(); ph.parent = rig; hd.parent = rig; rig.scale = (.1,) * 3; rig.rotation_mode = "QUATERNION"; gl = D.lights.new("gl", "AREA"); gl.size = .07; gl.size_y = .15; gl.shape = "RECTANGLE"; gl.color = srgb("#ff6a3a")[:3]; gl.energy = .55; go_ = link(D.objects.new("gl", gl)); go_.parent = rig; go_.location = (0, -.6, 0); go_.rotation_euler = (-math.pi / 2, 0, 0)
    c = D.cameras.new("c"); c.lens = 40; c.clip_start = .02; c.clip_end = 500; cam = link(D.objects.new("cam", c)); s.camera = cam; c.dof.use_dof = True; c.dof.aperture_fstop = 9; foc = empty(); foc.parent = rig; c.dof.focus_object = foc
    from mathutils import Quaternion
    lie = Matrix.Translation((.08, .60, .632)) @ Euler((-math.pi / 2, 0, .28)).to_matrix().to_4x4()
    def move(f):
        t = f / FPS_; up = soft((t - 1.36) / .95); lift = soft((t - 1.26) / .42); w = max(0, t - 2.1); y = 1.05 * w + .75 * max(0, t - 3.1) ** 1.6; x = .55 * soft((t - 1.9) / 1.7); look = Vector((mix(-.05, x, up), mix(.60, 6 + y, up), mix(.62, 1.42, up))); at = Vector((mix(-.07, x, up), mix(-.20, y - .1, up), mix(1.14, 1.55, up) + .018 * math.sin(w * 9) * soft(w))); q = (look - at).to_track_quat("-Z", "Y"); cam.location = at; cam.rotation_euler = q.to_euler()
        view = Matrix.LocRotScale(at, q, None) @ Matrix.Translation((0, -.012, -.6)) @ Euler((-math.pi / 2, 0, 0)).to_matrix().to_4x4(); a, qa, _ = lie.decompose(); b, qb, _ = view.decompose(); buzz = (math.sin(f * 2.6) * .10 if (f // 9) % 2 == 0 and t < .95 else 0); rig.location = a.lerp(b, lift); rig.rotation_quaternion = (qa @ Quaternion((0, 1, 0), buzz * .35)).slerp(qb, lift); rig.keyframe_insert("rotation_quaternion", frame=f)
        come = 1 - soft((t - .72) / .5); hd.location = (-9 * come, -2.6 * math.sin(come * math.pi) + 0, -9 * come); hinge.rotation_euler = (0, 0, -1.9 * soft((t - 3.35) / .75) if False else 1.75 * soft((t - 3.3) / .8)); return [cam, rig, hd, hinge]
    every((0, CUTS0), move); [draw(s, i, i) for i in range(0, CUTS0) if want(i)]
if __name__ == "__main__":
    a = sys.argv[1:] or ["all"]; nums = {int(n) for n in a[1:]}; want = (lambda i: i in nums) if nums else (lambda i: True); os.makedirs(f"{OUT}/f", exist_ok=True)
    for n, fn in (("open", opening), ("cuts", cuts), ("last", last)):
        if a[0] in (n, "all"): fn(want)
