# Every shot: a function that builds the scene once and gives back a function of the picture's number.
from model import *
def day(k=1.): world("#c4e6fb", 1.0 * k, "#2f93e6"); sun((.55, .62, -.62), 4.4 * k, "#fff0d8", .03)
def studio(c="#f3f1ec", k=1.): world(c, .85 * k); area((-5, -6, 7), (0, 0, 0), 4, 900 * k, "#fff3e2"); area((6, -4, 3), (0, 0, 0), 3, 330 * k, "#dbe9ff"); area((1, 6, 6), (0, 0, 0), 3, 420 * k)
def aim(c, at, to, lens=None, focus=None, f=None):
    c.location = at; c.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); c.data.dof.focus_distance = max(.05, (Vector(focus if focus is not None else to) - Vector(at)).length)
    if lens: c.data.lens = lens
    if f: c.data.dof.aperture_fstop = f
def glass():
    m = D.materials.new("air"); m.use_nodes = True; n = m.node_tree; t = n.nodes.new("ShaderNodeBsdfTransparent"); x = n.nodes.new("ShaderNodeMixShader"); l = n.nodes.new("ShaderNodeLayerWeight"); l.inputs[0].default_value = .22; e = n.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = srgb("#7cc4ff"); e.inputs[1].default_value = 1.1; n.links.new(l.outputs[1], x.inputs[0]); n.links.new(t.outputs[0], x.inputs[1]); n.links.new(e.outputs[0], x.inputs[2]); n.links.new(x.outputs[0], n.nodes["Material Output"].inputs[0]); return m
def hide(o, h): o.hide_render = h; [hide(c, h) for c in o.children]
MANY = {}
def crowd(o, spots, phases=1):
    """copies of one thing, as (object, phase): one for each spot, or for export.py one for each phase, and the page makes the rest"""
    if "SHOT" not in os.environ: return [(copy(o, p), i % phases) for i, p in enumerate(spots)]
    all_ = [(copy(o, (0, 0, 0)), i) for i in range(phases)]
    for c, i in all_: MANY[c.name] = spots[i::phases]
    return all_
def lerp(keys, x):   # keys: (time, value), eased between
    if x <= keys[0][0]: return keys[0][1]
    for (a, u), (b, v) in zip(keys, keys[1:]):
        if x <= b: return mix(u, v, soft((x - a) / (b - a)))
    return keys[-1][1]

# 0 to 47: the whole Earth, then down to the North Sea
def earth():
    fresh(); world("#0b1430", .35, "#070b1d"); sun((.55, .72, -.42), 4.6, "#fff2dc", .02); area((-6, -7, 3), (0, 0, 0), 5, 200, "#8fb8ff").visible_glossy = False; im = D.images.load(f"{HERE}/land.png"); px = list(im.pixels)[0::im.channels]; W_, H_ = im.size
    lat0, lon0 = math.radians(55.6), math.radians(3.2); up = Matrix.Rotation(lat0, 3, "X"); v, f, land = [], [], []; NU, NV = 800, 400
    def at(u, vv):      # between four points of the picture, so that coasts are smooth
        x, y = u * W_ - .5, clamp(vv * H_ - .5, 0, H_ - 1.001); i, j = math.floor(x), int(y); a, b = x - i, y - j; q = lambda i, j: px[j * W_ + i % W_]
        return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b)
    def P(lon, lat, r): a = lon - lon0; return up @ Vector((r * math.cos(lat) * math.sin(a), -r * math.cos(lat) * math.cos(a), r * math.sin(lat)))
    for j in range(NV + 1):
        for i in range(NU): h = at(i / NU, j / NV); n = noise.noise(Vector((i / 34 * 1400 / NU, j / 34 * 1400 / NU, 0))); land.append(h); v.append(P(i / NU * math.tau - math.pi, j / NV * math.pi - math.pi / 2, 1.98 + soft((h - .30) / .45) * (.040 + .016 * max(0, n))))
    A = [q for j in range(NV) for i in range(NU) for q in [(j * NU + i, j * NU + (i + 1) % NU, (j + 1) * NU + (i + 1) % NU, (j + 1) * NU + i)] if max(land[x] for x in q) > .2]
    root = empty(); mesh(v, A, mat("land", "#6cc03f", .8, color2="#ecca62", scale=1.4, bump=.4, bscale=14), parent=root); ball((0, 0, 0), 2.0, mat("ocean", "#2b9be6", .12, coat=1., color2="#1f86d8", scale=1.2, bump=.12, bscale=16), parent=root, fine=200)
    body, rot = small(); body.hide_render = rot.hide_render = True; q = random.Random(2); n = 0; near_ = 0; rots = []
    while n < 135:
        if near_ < 60: lon, lat = math.radians(q.uniform(-4, 9)), math.radians(q.uniform(51, 61)); z = .0016
        else: lon, lat = math.radians(q.uniform(-75, 80)), math.radians(q.uniform(-5, 75)); z = .0052 * q.uniform(.8, 1.25)
        near_ += 1; u = (lon + math.pi) / math.tau; w = (lat + math.pi / 2) / math.pi
        if at(u, w) > .3 and (q.random() > .3 or z < .002): continue
        if z > .002 and abs(lon - lon0) < .22 and abs(lat - lat0) < .14: continue
        p = P(lon, lat, 2.0); g = empty(p); g.parent = root; g.rotation_euler = p.normalized().to_track_quat("Z", "Y").to_euler()
        for o, r in ((body, 0), (rot, q.uniform(0, 2))):
            c = copy(o, (0, 0, 36 * z), (0, r, 0), z); c.parent = g
            if o is rot: rots.append((c, r))
        n += 1
    for i in range(17):
        lon, lat = math.radians(q.uniform(-75, 85)), math.radians(q.uniform(-30, 78))
        if abs(lon - lon0) > .42 or abs(lat - lat0) > .26: [setattr(c, "parent", root) for c in cloud(P(lon, lat, 2.18), .10, i)]
    st = mat("star", "#ffffff", .5, glow=6); [ball(Vector((q.uniform(-1, 1), .9, q.uniform(-.6, .6))) * 40, q.uniform(.02, .06), st, fine=8) for _ in range(160)]; cam = camera((0, -9.2, 0), (0, 0, 0), 62, 22)
    def go(n):
        x = n / 44; p = clamp((x - .06) / .94) ** 1.55; d = 6.9 * (.16 / 6.9) ** p - .02 * soft(x * 2.4) * 8 * (1 - p); root.rotation_euler = (0, 0, 0); root.rotation_euler = (up @ Vector((0, 0, 1))).to_track_quat("Z", "Y").to_euler() if 0 else Euler((0, 0, 0))
        a = mix(-.24, 0, soft(x / .62)); m = Matrix.Rotation(a, 4, up @ Vector((0, 0, 1))); root.matrix_world = m; aim(cam, (0, -2.03 - d, 0), (0, 0, 0), f=22, focus=(0, -2.03, 0)); [setattr(c, "rotation_euler", (0, r + n * .16, 0)) for c, r in rots]
    return go

LOOSE = Vector((.55, 0, .75))
# 0 to 119: out of the clouds, over the farm, to one turbine, its hub, one bolt. "gulls" is the same place at the end: a gull on every one.
def dive(gulls=False):
    fresh(); day(); sea(5200); t, r, bolts = turbine(.0 if gulls else .5); body, rot = small(); body.hide_render = rot.hide_render = True; q = random.Random(7); turn = hubangle(ONE) - .60; r.rotation_euler = (0, turn if gulls is False else math.pi, 0); rots = []
    if gulls:
        g, hd = gull((0, 1.2, 0), size=1.); kids = [o for o in g.children_recursive if o.type in ("MESH", "CURVE")]; bpy.context.view_layer.update(); [o.select_set(False) for o in bpy.context.selected_objects]; [o.select_set(True) for o in kids]; bpy.context.view_layer.objects.active = kids[0]; bpy.ops.object.convert(target="MESH")
        for o in list(bpy.context.selected_objects): mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.join(); one = bpy.context.object; thin = one.modifiers.new("thin", "DECIMATE"); thin.ratio = .06; bpy.ops.object.modifier_apply(modifier="thin"); one.data.transform(Matrix.Translation((0, -1.2, 0))); one.hide_render = True; gulls = []
    m = D.materials.get("cloud") or mat("cloud", "#ffffff", .9, glow=.16); [cloud((q.uniform(-900, 900), q.uniform(500, 2300), q.uniform(70, 170)), q.uniform(18, 40), i) for i in range(26)]
    if gulls is False: [cloud((x, y, z), s, 40 + i) for i, (x, y, z, s) in enumerate([(-60, -400, 250, 26), (70, -420, 240, 30), (-40, -350, 190, 14), (95, -330, 180, 20), (-120, -300, 170, 24)])]
    spots = []
    for j in range(-5, 40):
        for i in range(-17, 18):
            if (i, j) == (0, 0): continue
            x, y = i * 52 + (j % 2) * 26, j * 58
            if j < 0 and abs(x) < 40 + 0 * j: continue
            spots.append((x, y, 0))
    q.shuffle(spots); crowd(body, spots); rots = [(c, i * .175) for c, i in crowd(rot, spots, 12)]
    if gulls is not False: gulls = [(c, i * .5) for c, i in crowd(one, [(x, y + 4.0, 1.45) for x, y, _ in spots], 12)]
    B_ = bolts[ONE]; bpy.context.view_layer.update(); target = B_.matrix_world.translation.copy(); cam = camera((0, -50, 0), (0, 0, 0), 45, 4)
    sh = [(ship((-60, 90, -35), .6), .5), (ship((120, 260, -35), -2.6), -.5), (ship((-190, 330, -35), .2), .5)]
    if gulls is not False: g_main, hd = gull((0, 3.2, 1.45), -math.pi / 2, size=2.0)
    def go(n):
        for c, a in rots: c.rotation_euler = (0, a + n * (.075 if gulls is False else .03), 0)
        for s, v in sh: s.location.x += 0; s.location = s.location
        if gulls is False:
            p = lerp([(0, -.12), (16, .10), (32, .16), (44, .47), (62, .52), (74, .80), (90, .835), (104, 1.0), (119, 1.02)], n); d = 420 * (2.5 / 420) ** p; hi = mix(.62, .10, soft(p * 1.1)); side = mix(-.42, .50, soft(p)); at = target + Vector((math.sin(side) * math.cos(hi), -math.cos(side) * math.cos(hi), math.sin(hi))) * d; aim(cam, at, target + Vector((-.35, 0, -.9)) * mix(14, 0, soft(p * 1.25)), focus=target, f=4 if p > .7 else 22)
            o = lerp([(88, .10), (119, .95)], n); w = B_.children[-1]; w.location.z = o; w.rotation_euler.z = -o * 13
        else:
            p = lerp([(0, 0), (2, .0), (66, .98), (83, 1.03)], n); d = 11 * (84 / 11) ** p; hi = mix(.06, .22, soft(p)); side = mix(.10, .02, soft(p)); to = Vector((0, 3.0, mix(2.7, 8, soft(p * 1.1)))); at = to + Vector((math.sin(side) * math.cos(hi), -math.cos(side) * math.cos(hi), math.sin(hi))) * d; aim(cam, at, to, f=22 if p > .25 else 5.6, focus=(0, 4, 3))
            grow = lerp([(14, 1), (54, 1.8)], n); g_main.scale = (2.0 * lerp([(14, 1), (54, 3.6)], n),) * 3; [setattr(c, "scale", (6.2 * grow,) * 3) for c, a in gulls]
            for c, a in gulls: c.rotation_euler.z = -math.pi / 2 + (.95 * math.sin(a + (n // 15) * 1.3) if n < 60 else clamp((n - 60) / 4) * -.10 + (1 - clamp((n - 60) / 4)) * .95 * math.sin(a + 3.9))
            hd.rotation_euler = (0, .0, .55 if n < 6 else -.45 if n < 60 else 0)
    return go
def ship(at, turn):
    e = empty(at); e.rotation_euler = (0, 0, turn); e.scale = (1.4,) * 3; mesh([(-6, -2, 0), (6, -2, 0), (9, 0, 2.6), (6, 2, 0), (-6, 2, 0), (-6.4, -2.4, 2.4), (6, -2.6, 2.6), (6, 2.6, 2.6), (-6.4, 2.4, 2.4)], [(0, 1, 6, 5), (1, 2, 6), (1, 3, 2), (3, 7, 2), (3, 4, 8, 7), (0, 5, 8, 4), (5, 6, 2, 7, 8), (0, 4, 3, 1)], M("red"), parent=e, smooth=False); box((-3, 0, 4), (4, 3, 3), M("white"), bevel=.2, parent=e); cyl((-3.6, 0, 6.4), .5, 2, M("yellow"), parent=e); return e

# 16 single pictures: the app looks at one turbine after another
def scan():
    fresh(); w = D.worlds["w"]; h, bolts = hub(0); h.rotation_euler = (0, 0, 0); s1 = sun((.55, .62, -.62), 4.4, "#fff0d8", .03); bg = w.node_tree.nodes["Background"]; bg.inputs[1].default_value = .95; sm = box((0, 0, -60), (4000, 4000, 2), mat("sea", "#1689b8", .16, coat=.6, color2="#0b5f95", scale=.05, bump=.6, bscale=.4), bevel=0)
    for i in range(3): c = empty(); c.parent = h; c.rotation_euler = (0, math.tau * i / 3, 0); b = blade(M("white")); b.parent = c; b.location = (0, 1.22, 1.7)
    tower(); cam = camera((0, -5, 0), (0, 0, 0), 50, 5.6); sky = [("#cfe9f7", 4.4, "#fff0d8", .95), ("#ffd9b8", 3.6, "#ffb46b", .8), ("#b9c6cf", 1.2, "#ffffff", 1.1), ("#f7c4c9", 3.2, "#ffc9a0", .9), ("#9ed3ff", 5, "#ffffff", 1.), ("#c9d9c8", 2.4, "#fff6d8", 1.)]
    loose = bolt(M("red"), .5, .37); loose.parent = h; loose.location = bolts[ONE].location; loose.rotation_euler = bolts[ONE].rotation_euler      # the one that is found, in place of a tight one
    for o in bolts[ONE].children_recursive:
        if o.type == "MESH" and o.data.materials[0] == M("red"): o.data.materials[0] = M("zinc")
    def go(n):
        q = random.Random(n + 5); c, k, sc, amb = sky[n % 6]; bg.inputs[0].default_value = srgb(c); bg.inputs[1].default_value = amb; s1.data.energy = k; s1.data.color = srgb(sc)[:3]; h.rotation_euler = (0, q.uniform(0, 2), 0); a = q.uniform(-.7, .7); e = q.uniform(-.25, .5); d = (3.6, 5.2, 4.2, 6.4)[n % 4]; aim(cam, (d * math.sin(a) * math.cos(e), -d * math.cos(a) * math.cos(e), d * math.sin(e)), (q.uniform(-.3, .3), 0, q.uniform(-.2, .2)))
        hide(bolts[ONE], n == 15); hide(loose, n != 15)
        if n == 15: bg.inputs[0].default_value = srgb(sky[0][0]); bg.inputs[1].default_value = sky[0][3]; s1.data.energy = 4.4; s1.data.color = srgb(sky[0][2])[:3]; h.rotation_euler = (0, hubangle(ONE) - .9, 0); aim(cam, (.9, -4.2, .7), (.25, 0, .3))
    return go

# 0 to 179: the hub comes together; a part lands on the long and the short note of the jig (a beat is 15 pictures); it turns all the while
def build():
    fresh(); world("#ffe9df", .75); area((-5, -6, 7), (0, 0, 0), 4, 900, "#fff3e2"); area((6, -5, 3), (0, 0, 0), 3, 420, "#ffffff"); area((1, 7, 5), (0, 0, 0), 3, 500); base_ = mat("floor", "#ffc21a", 1., glow=.55); fl = box((0, 30, 0), (300, .2, 300), base_, bevel=0)
    top = empty(); w = M("white"); ax = -math.pi / 2; parts = []
    def add(objs, beat, frm, spin=0.): e = empty(); e.parent = top; [setattr(o, "parent", e) for o in objs]; parts.append((e, beat, Vector(frm), spin)); return e
    add([lathe([(0, 1.0), (1.02, 1.0), (1.02, 2.6), (.7, 2.7), (0, 2.7)], M("dark"), rot=(ax, 0, 0), n=96, bevel=.05)] + [cyl((.8 * math.cos(a), 2.75, .8 * math.sin(a)), .09, .25, M("brass"), (math.pi / 2, 0, 0)) for a in [i * math.tau / 10 for i in range(10)]], .33, (0, 9, 0))
    gear = [lathe([(.72, .62), (.98, .62), (.98, .95), (.72, .95), (.72, .62)], M("brass"), rot=(ax, 0, 0), n=96, bevel=.02)] + [box((1.02 * math.cos(a), .785, 1.02 * math.sin(a)), (.13, .30, .11), M("brass"), (0, -a, 0), bevel=.02) for a in [i * math.tau / 32 for i in range(32)]]; add(gear, 1, (-9, 0, 0), 5)
    for i in range(3): a = math.tau * i / 3 + .5; add([lathe([(.0, .66), (.24, .66), (.27, .70), (.27, .95), (0, .95)], M("blue"), (.40 * math.cos(a), 0, .40 * math.sin(a)), (ax, 0, 0), 12, bevel=.02), lathe([(0, .60), (.09, .60), (.09, .7), (0, .7)], M("brass"), (.40 * math.cos(a), 0, .40 * math.sin(a)), (ax, 0, 0), 32)], (1.667, 2, 2.333)[i], (5 * math.cos(a), -7, 5 * math.sin(a)))
    add([lathe([(1.30, .30), (1.50, .30), (1.42, .60), (1.42, 1.9), (1.22, 1.9), (1.22, .5), (1.30, .30)], w, rot=(ax, 0, 0), n=128, bevel=.03)], 3, (0, 9, 0))
    for i in range(3): a = math.tau * i / 3; c = empty(); c.rotation_euler = (0, a, 0); lathe([(.70, 1.15), (.70, 1.42), (.80, 1.46), (.80, 1.75), (.74, 1.82), (.66, 1.82)], M("steel"), n=64, parent=c).location.y = 1.22; add([c], (3.667, 4, 4.333)[i], (9 * math.sin(a), 0, 9 * math.cos(a)))
    add([lathe([(0, 0), (1.55, 0), (1.62, .06), (1.62, .35), (0, .35)], w, rot=(ax, 0, 0), n=128, bevel=.03)], 5, (0, -8, 0), 3)
    add([lathe([(.57, .04), (.58, -.02), (.62, -.10), (.70, -.10), (.74, -.02), (.75, .04), (.57, .04)], M("red"), rot=(ax, 0, 0), n=96)], 5.667, (0, -8, 0), 4); add([lathe([(0, -.42), (.18, -.40), (.36, -.30), (.50, -.14), (.55, .02)], w, rot=(ax, 0, 0), n=96)], 6, (0, -8, 0))
    screws = []
    for i in range(N): a = hubangle(i); b = bolt(M("red") if i == ONE else None, .5 if i == ONE else 0, .37); b.location = (RING * math.cos(a), 0, RING * math.sin(a)); b.rotation_euler = (math.pi / 2, 0, 0); o = (i - ONE - 1) % N; e = add([b], 6.667 + (o / 9 if i != ONE else 2.333), (.6 * math.cos(a), -8, .6 * math.sin(a))); screws.append(b)
    for i in range(3): a = math.tau * i / 3; c = empty(); c.rotation_euler = (0, a, 0); b = blade(w); b.parent = c; b.location = (0, 1.22, 1.7); add([c], (9.667, 10, 10.333)[i], (20 * math.sin(a), 0, 20 * math.cos(a)))
    cam = camera((0, -9, 0), (0, 0, 0), 60, 11); cam.data.shift_x = -.13; B_ = screws[ONE].children[-1]
    def go(n):
        for e, beat, frm, spin in parts:
            p = clamp((n / 15 - beat + .42) / .44); z = 1 - (1 - p) ** 3; over = math.sin(clamp((p - .55) / .45) * math.pi) * -.02; e.location = frm * ((1 - p) ** 1.6 + over); e.rotation_euler = (0, spin * (1 - p) ** 1.6, 0); hid = p <= 0; [setattr(o, "hide_render", hid) for o in e.children_recursive]
        top.rotation_euler = (0, 3.2 * (max(0, n - 158) / 22) ** 2, 0); yaw = lerp([(0, -.95), (75, -.30), (125, .30), (179, .62)], n); q = lerp([(0, 8.2), (60, 9.4), (90, 9.2), (130, 9.6), (156, 13.6), (179, 15.5)], n); tl = lerp([(0, .32), (179, .10)], n); y0 = lerp([(0, 1.7), (62, .8), (100, .3)], n); to = Vector((0, y0, 0)); aim(cam, to + Vector((math.sin(yaw) * math.cos(tl), -math.cos(yaw) * math.cos(tl), math.sin(tl))) * q, to, focus=(0, 0, 0)); fl.location = Vector((0, y0, 0)) - (cam.location - to).normalized() * 30; fl.rotation_euler = (tl * -1, 0, yaw); 
        B_.rotation_euler.z = -max(0, n - 135) * .10; B_.location.z = lerp([(135, .5), (179, .72)], n)
    return go

# 0 to 47: the loose bolt is turned back in, a quarter on every half beat
def fix():
    fresh(); world("#e6f0ff", .85); area((-4, -5, 6), (0, 0, 0), 3, 620, "#fff3e2"); area((5, -5, 1), (0, 0, 0), 2.5, 260, "#dbe9ff"); pl = box((0, .6, 0), (60, 1.2, 60), mat("plate", "#2f6bff", .35, coat=.5), bevel=0)
    for i in range(-3, 4):
        if i: b = bolt(None, 0, 1.); b.location = (i * 1.75, 0, -.06 * i * i); b.rotation_euler = (math.pi / 2, 0, 0); b.children[-1].rotation_euler.z = i * .4
    b = bolt(M("red"), .8, 1.); b.rotation_euler = (math.pi / 2, 0, 0); s = spanner(); s.parent = b; cam = camera((1.9, -5.0, 1.9), (.1, -.3, 0), 50, 8); w = b.children[-1] if b.children[-1].name.startswith("turn") else [c for c in b.children if c.name.startswith("turn")][0]
    def go(n):
        ts = (0, 10, 15, 25, 30); p = sum(soft((n - t) / 5) for t in ts); o = max(0, .8 * (1 - p / 5)); w.location.z = o; w.rotation_euler.z = -p * 1.25; s.location.z = o + .21; s.rotation_euler = (0, 0, 2.6 - p * 1.25); aim(cam, (mix(2.3, 1.6, n / 44), -5.2, mix(2.1, 1.7, n / 44)), (.05, -.3, .0), focus=(0, -.4, 0))
    return go

# 0 to 59: who did it. A gull on the hub, a small spanner in its beak. It looks at the turbine, at us, and away.
def who():
    fresh(); day(); sea(3000); t, r, bolts = turbine(0); r.rotation_euler = (0, math.pi, 0); body, rot = small(); body.hide_render = rot.hide_render = True; q = random.Random(3); spots = []
    for j in range(1, 24):
        for i in range(-12, 13): spots.append((i * 52 + (j % 2) * 26, j * 62, 0))
    q.shuffle(spots); crowd(body, spots); rots = [(c, i * .175) for c, i in crowd(rot, spots, 12)]
    g, h = gull((.1, 2.8, 1.42), -math.pi / 2 + .75, size=1.55); s = spanner(M("steel"), 1.7); s.parent = h; s.scale = (.42,) * 3; s.location = (.50, .42, -.045); s.rotation_euler = (0, 0, -math.pi / 2); cam = camera((0, -8, 3), (0, 0, 2), 66, 5.6); [cloud((x, 700, z), s_, i) for i, (x, z, s_) in enumerate([(-190, 90, 34), (160, 130, 40), (40, 60, 22)])]
    def go(n):
        look = lerp([(0, .75), (14, .75), (18, -.62), (38, -.62), (42, -1.5), (59, -1.5)], n); h.rotation_euler = (0, .10 * math.sin(clamp((n - 18) / 8) * math.pi) + (.16 if 26 < n < 31 else 0), look); [setattr(c, "rotation_euler", (0, a + n * .07, 0)) for c, a in rots]; aim(cam, (mix(1.5, 1.1, n / 59), -4.6, 3.6), (.15, 2.8, 2.95), focus=(.1, 2.4, 3.2))
    return go
SHOTS = dict(earth=(earth, 45), dive=(dive, 120), scan=(scan, 16), build=(build, 180), fix=(fix, 45), who=(who, 60), gulls=(lambda: dive(True), 84))
# 4 pictures without a background: the gull on the last card. Looks aside, at us, nods, looks away.
def cut():
    fresh(); world("#ffffff", .8); sun((.5, .62, -.6), 3.4, "#fff0d8", .05); bpy.context.scene.render.film_transparent = True; g, h = gull((0, 0, 0), -math.pi / 2 + .62); s = spanner(M("steel"), 1.7); s.parent = h; s.scale = (.42,) * 3; s.location = (.50, .42, -.045); s.rotation_euler = (0, 0, -math.pi / 2); camera((0, -9, 1.5), (0, 0, .80), 106, 22)
    def go(n): h.rotation_euler = (0, .26 if n == 2 else 0, (.75, -.55, -.55, -1.5)[n])
    return go
SHOTS["cut"] = (cut, 4)
