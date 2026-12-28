"""The seven days, modelled and photographed.  python days.py OUTDIR SIZE SAMPLES day:frame[,frame] ...
A day is a function of a pose: squash, lean, arms, lids, mouth, look. Frames 0-15 are its dance, 16 and up its acting."""
import bpy, math, sys, os, random
from mathutils import Vector
OUT, SIZE, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); os.makedirs(OUT, exist_ok=True)
C = bpy.context; D = bpy.data
def lin(h): 
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
MATS = {}
def mat(name, hexa, rough=.75, sheen=.0, bump=.0, scale=60, metal=0, coat=0, sss=0):
    if name in MATS: return MATS[name]
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(hexa); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Sheen Weight'].default_value = sheen; b.inputs['Coat Weight'].default_value = coat
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.2, .1, .06); b.inputs['Subsurface Scale'].default_value = .3
    if bump:
        c = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 6
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .02
        l.new(c.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    MATS[name] = m; return m
def smooth(o):
    for p in o.data.polygons: p.use_smooth = True
def ball(m, at, r, seg=48, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=at, rotation=rot); o = C.object
    o.scale = r if isinstance(r, (tuple, list)) else (r, r, r); smooth(o); o.data.materials.append(m)
    if parent: o.parent = parent
    return o
def tube(m, pts, r, parent=None, taper=None):
    c = D.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 8; c.use_fill_caps = True; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = taper[i] if taper else 1
    s.use_endpoint_u = True; s.order_u = min(4, len(pts)); s.resolution_u = 16; o = D.objects.new('t', c); C.collection.objects.link(o); c.materials.append(m)
    if parent: o.parent = parent
    for p in (pts[0], pts[-1]): ball(m, p, r * (taper[0 if p is pts[0] else -1] if taper else 1), 20, parent=parent)
    return o
def melt(objs, m, voxel=.035, soft=10):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = C.object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True
    s = o.modifiers.new('s', 'SMOOTH'); s.factor = .6; s.iterations = soft
    o.data.materials.clear(); o.data.materials.append(m); return o
INK = lambda: mat('ink', '#17120f', .25, coat=.6); WHITE = lambda: mat('white', '#fbf7ef', .3, coat=.4)
def eye(at, r, lidmat, lid=0, look=(0, 0), low=0, parent=None, tilt=0):
    """One eye: a white ball, a pupil that looks, an upper lid that closes from 0 to 1."""
    e = D.objects.new('eye', None); C.collection.objects.link(e); e.location = at; e.rotation_euler = (0, tilt, 0)
    if parent: e.parent = parent
    if lid >= 1:      # shut: a lid all over, and a line where it closes
        ball(lidmat, (0, 0, 0), r * 1.06, 40, parent=e); tube(INK(), [(x * r * .86, -r * math.sqrt(max(0, 1.1 - x * x * .74 - .06)) - .004, -r * .3 + r * .24 * x * x) for x in (-1, -.6, -.2, .2, .6, 1)], r * .085, e); return e
    ball(WHITE(), (0, 0, 0), r, 40, parent=e); a, b = look[0] * .55, look[1] * .5
    d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))); ball(INK(), d * r * .56, r * .55, 32, parent=e)
    ball(mat('glint', '#ffffff', .2), d * r * 1.03 + Vector((-r * .16, -.0, r * .2)), r * .12, 16, parent=e)
    for amount, sign in ((lid, 1), (low, -1)):
        if amount <= 0: continue
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20); o = C.object; smooth(o); o.data.materials.append(lidmat); o.scale = (r * 1.1,) * 3; o.parent = e
        for v in o.data.vertices:
            if v.co.z < 0: v.co.z *= .04
        # half a shell, turned forward over the ball
        o.rotation_euler = (math.radians(-78 + 100 * amount) if sign > 0 else math.radians(180 + 78 - 100 * amount), 0, 0)
    return e
def mouth(at, w, bend, parent=None, open_=0, r=.028, turn=0):
    m = D.objects.new('mouth', None); C.collection.objects.link(m); m.location = at; m.rotation_euler = (0, turn, 0)
    if parent: m.parent = parent
    if open_ > 0 and bend > .5:   # a laugh: flat above, round below, teeth and tongue in it
        o = ball(mat('gum', '#5b1420', .5), (0, 0, 0), (1, 1, 1), 48, parent=m); h = open_ * w * 1.5
        for v in o.data.vertices: x, y, z = v.co; v.co = (x * w * .95, y * .06, z * (h if z < 0 else h * .16) + abs(x) ** 2 * .02)
        ball(mat('tongue', '#e8606a', .5), (0, -.03, -h * .62), (w * .5, .045, h * .3), 24, parent=m); ball(WHITE(), (0, -.035, -h * .03), (w * .6, .04, h * .12), 24, parent=m)
    elif open_ > 0:
        ball(mat('gum', '#5b1420', .5), (0, 0, 0), (w * .62, .05, max(.03, open_ * w * .7)), 32, parent=m); ball(mat('tongue', '#e8606a', .5), (0, -.02, -open_ * w * .34), (w * .36, .045, open_ * w * .3), 24, parent=m)
    else: tube(INK(), [(w * x, abs(x) * .03, bend * w * (x * x * 1.6 - .5)) for x in (-1, -.6, -.2, .2, .6, 1)], r, parent=m)
def arm(m, a, b, bend, r=.075, parent=None):
    mid = [(a[i] + b[i]) / 2 + bend[i] for i in range(3)]; tube(m, [a, mid, mid, b], r, parent=parent); ball(m, b, r * 1.45, 24, parent=parent)
def legs(m, w, z, step, r=.08, foot=None, parent=None, y=0):
    for s in (-1, 1):
        lift = max(0, step * s) * .16; tube(m, [(s * w, y, z), (s * w, y - .01, z * .55 + lift * .6), (s * w, y, .09 + lift)], r, parent=parent)
        ball(foot or m, (s * w, y - .07, .075 + lift), (r * 1.35, r * 1.9, .075), 28, parent=parent)
def group(sq=1, lean=0, x=0, z=0, turn=0):
    e = D.objects.new('body', None); C.collection.objects.link(e); k = 1 / math.sqrt(sq); e.scale = (k, k, sq); e.rotation_euler = (0, lean, turn); e.location = (x, 0, z); return e

def mon(p):
    m = mat('mon', '#6f7f95', .85, bump=.55, scale=9); g = group(p['sq'], p['lean'], turn=p['turn'])
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, location=(0, 0, .86)); o = C.object; o.scale = (1.02, .8, .84); smooth(o); o.data.materials.append(m)
    t = D.textures.get('stone') or D.textures.new('stone', 'CLOUDS'); t.noise_scale = .75; t.noise_depth = 1; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = .24; q.mid_level = .5; o.parent = g
    ball(mat('moss', '#7fb25a', .95, sheen=.6, bump=.8, scale=30), (-.42, -.02, 1.52), (.34, .3, .13), rot=(0, -.42, 0), parent=g)
    lm = mat('monlid', '#5d6c81', .8)
    for s in (-1, 1): eye((s * .27, -.72, 1.02), .2, lm, p['lid'], p['look'], p['low'], g, tilt=s * p.get('brow', 0))
    mouth((0, -.835, .68), .2, p['smile'], g, p['open'])
    if p.get('mug', 1):
        h = p.get('sip', 0); hx, hy, hz = .62 - .5 * h, -.86 - .1 * h, .52 + .3 * h
        arm(lm, (.86, -.35, .72), (hx + .16, hy, hz), (.16, -.14, -.12), .085, g); arm(lm, (-.86, -.35, .7), (-.82, -.6, .3), (-.12, -.1, .0), .085, g)
        c = mat('mug', '#f2eee4', .35, coat=.5); bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.17, depth=.34, location=(hx - .02, hy - .06, hz + .02)); u = C.object; b = u.modifiers.new('b', 'BEVEL'); b.width = .03; b.segments = 4; smooth(u); u.data.materials.append(c); u.parent = g; u.rotation_euler = (.5 * h, 0, 0)
        ball(mat('coffee', '#3a2114', .2), (hx - .02, hy - .06, hz + .185), (.135, .135, .012), parent=g)
        bpy.ops.mesh.primitive_torus_add(major_radius=.09, minor_radius=.028, location=(hx - .21, hy - .06, hz + .02), rotation=(math.pi / 2, 0, 0)); u = C.object; smooth(u); u.data.materials.append(c); u.parent = g
    else:
        a = p['arms']
        for s in (-1, 1): arm(lm, (s * .86, -.3, .8), (s * (1.05 + .1 * a) * (1 if p['sq'] > .68 else .87), -.45 if p['sq'] > .68 else -.75, .5 + .95 * a), (s * .16, 0, -.1), .085, g)
def tue(p):
    m = mat('tue', '#e9d3b0', .7, sheen=.5, bump=.25, scale=70, sss=.1); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn'])
    o = melt([ball(m, (0, 0, .8 + .06 * i), (.56, .48, .56)) for i in range(11)], m, .035, 10); o.parent = g
    for s in (-1, 1): eye((s * .2, -.42, 1.4), .15 * p.get('big', 1), m, p['lid'], p['look'], p['low'], g)
    mouth((0, -.5, 1.13), .13, p['smile'], g, p['open'])
    for s in (-1, 1): ball(mat('cheek', '#f0a98f', .8), (s * .36, -.36, 1.2), (.09, .03, .06), 24, rot=(0, 0, s * .6), parent=g)
    a, b = p['arms'], p.get('arm2', 0); arm(m, (.52, -.06, 1.05), (.82 - .05 * a, -.2, .75 + 1.0 * a), (.14, -.05, -.06), .065, g); arm(m, (-.52, -.06, 1.05), (-.82 + .05 * b, -.2, .75 + 1.0 * b), (-.14, -.05, -.06), .065, g)
    legs(m, .22, .4, p['step'], .075, parent=g)
def wed(p):
    m = mat('wed', '#d9973f', .8, sheen=.6, bump=.35, scale=55); d = mat('wedd', '#8d5626', .8, bump=.3); g = group(p['sq'], p['lean'], turn=-.62 + p['turn'])
    parts = [ball(m, (.1, 0, .98), (.72, .42, .42)), ball(m, (.18, 0, 1.36), (.36, .33, .42)), ball(m, (-.52, 0, 1.12), (.3, .26, .3)), ball(m, (-.74, 0, 1.36), (.2, .18, .28)), ball(m, (-.8, 0, 1.62), (.17, .16, .26))]
    o = melt(parts, m, .04, 8); o.parent = g; n = p.get('nod', 0)
    h = D.objects.new('h', None); C.collection.objects.link(h); h.parent = g; h.location = (-.86, 0, 1.92); h.rotation_euler = (0, n, .95)
    ball(m, (0, 0, 0), (.27, .23, .23), parent=h); ball(m, (-.24, 0, -.09), (.23, .19, .16), parent=h)
    for s in (-1, 1):
        ball(m, (.17, s * .19, .2), (.05, .08, .13), 24, rot=(s * -.5, 0, 0), parent=h); ball(d, (-.42, s * .07, -.05), (.02, .025, .03), 16, parent=h)
    e = D.objects.new('hh', None); C.collection.objects.link(e); e.parent = h; e.rotation_euler = (0, 0, -.95)
    for s in (-1, 1): eye((-.11 + s * .135, -.19 - .05 * s, .13), .125, m, p['lid'], p['look'], p['low'], e)
    mouth((-.3, -.165, -.14), .12, p['smile'], h, p['open'], .02, turn=0)
    st = p['step']
    for i, (x, y) in enumerate(((-.42, -.22), (-.38, .22), (.55, -.22), (.6, .22))):
        l = max(0, st * (1 if i in (0, 3) else -1)) * .14; tube(m, [(x, y, .85), (x - .02, y, .5 + l * .5), (x, y, .1 + l)], .085, g, [1.35, .85, .95]); ball(d, (x - .03, y, .07 + l), (.13, .115, .075), 28, parent=g)
    tube(m, [(.8, 0, 1.1), (.98, 0, 1.0), (1.02, -.02 + .1 * st, .72)], .035, g); ball(d, (1.02, -.02 + .1 * st, .66), (.06, .06, .1), 20, parent=g)
def thu(p):
    m = mat('thu', '#7a4fd0', .7, sheen=.6, bump=.3, scale=60); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn'])
    o = melt([ball(m, (0, 0, .78), (.72, .6, .58)), ball(m, (0, 0, 1.3), (.47, .42, .5))], m, .04, 14); o.parent = g
    for s in (-1, 1): eye((s * .19, -.36, 1.4), .165, m, p['lid'], p['look'], p['low'], g)
    mouth((0, -.5, 1.08), .19, p['smile'], g, p['open'])
    k = D.objects.new('hat', None); C.collection.objects.link(k); k.parent = g; k.location = (.12, 0, 1.76); k.rotation_euler = (0, .3 + p.get('hat', 0), 0)
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=.25, radius2=.01, depth=.62, location=(0, 0, .26)); o = C.object; smooth(o); o.parent = k
    o.data.materials.append(mat('hatA', '#ffd23f', .5)); o.data.materials.append(mat('hatB', '#ff4f6d', .5))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.subdivide(number_cuts=9, smoothness=0); bpy.ops.object.mode_set(mode='OBJECT')
    for f in o.data.polygons: f.material_index = int((math.atan2(f.center.y, f.center.x) + f.center.z * 7) / math.tau * 6 + 60) % 2; f.use_smooth = True
    for i in range(14): ball(mat('pom', '#ffffff', .9), (random.Random(i).uniform(-.05, .05), random.Random(i + 50).uniform(-.05, .05), .57 + random.Random(i + 9).uniform(-.05, .05)), .045, 12, parent=k)
    a, b = p['arms'], p.get('arm2', p['arms']); arm(m, (.6, -.08, .95), (.92, -.22, .62 + 1.05 * a), (.16, -.05, -.05), .07, g); arm(m, (-.6, -.08, .95), (-.92, -.22, .62 + 1.05 * b), (-.16, -.05, -.05), .07, g)
    if p.get('horn'):
        tube(mat('hornA', '#ffd23f', .4), [(0, -.5, 1.08), (-.14, -.66, 1.1), (-.36, -.8, 1.16), (-.62, -.9, 1.24)], .04, g, [.7, .8, 1.2, 2.2])
    legs(m, .3, .35, p['step'], .085, parent=g)
def fri(p):
    m = mat('mirror', '#e9edf2', .06, metal=1); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=0); k = mat('friend', '#ff5a36', .55, coat=.2)
    n = 17; q = D.objects.new('ball', None); C.collection.objects.link(q); q.parent = g; q.location = (0, 0, 1.06); q.rotation_euler = (0, 0, p['turn'] + p.get('spin', 0))
    ball(mat('grout', '#5a5866', .5), (0, 0, 0), .705, 64, parent=q); vs, fs = [], []
    for i in range(n):
        a0, a1 = -math.pi / 2 + math.pi * (i + .06) / n, -math.pi / 2 + math.pi * (i + .94) / n; c = max(5, round(2 * n * math.cos((a0 + a1) / 2)))
        for j in range(c):
            b0, b1 = math.tau * (j + .05) / c, math.tau * (j + .95) / c; w = random.Random(i * 99 + j); dz = .728
            mid = Vector((math.cos((a0+a1)/2) * math.cos((b0+b1)/2), math.cos((a0+a1)/2) * math.sin((b0+b1)/2), math.sin((a0+a1)/2))); tw = Vector((w.uniform(-1, 1), w.uniform(-1, 1), w.uniform(-1, 1))) * .05
            for a, b in ((a0, b0), (a0, b1), (a1, b1), (a1, b0)):
                v = Vector((math.cos(a) * math.cos(b), math.cos(a) * math.sin(b), math.sin(a))); vs.append(v * dz + mid * (v - mid).dot(tw) * .6)
            fs.append(tuple(range(len(vs) - 4, len(vs))))
    e = D.meshes.new('mir'); e.from_pydata(vs, [], fs); o = D.objects.new('mir', e); C.collection.objects.link(o); e.materials.append(m); o.parent = q
    for s in (-1, 1):
        z = 1.22; ball(mat('shade', '#120d16', .08, coat=1), (s * .23, -.70, z), (.215, .06, .155), 40, rot=(0, 0, s * .28), parent=g)
        bpy.ops.mesh.primitive_torus_add(major_radius=.2, minor_radius=.028, location=(s * .23, -.71, z), rotation=(math.pi / 2, 0, s * .28)); o = C.object; o.scale = (1.06, .78, 1); smooth(o); o.data.materials.append(k); o.parent = g
        tube(k, [(s * .43, -.62, z + .03), (s * .6, -.42, z + .04), (s * .7, -.1, z + .05)], .022, g)
    tube(k, [(-.06, -.77, z + .03), (0, -.785, z + .05), (.06, -.77, z + .03)], .022, g)
    if p['open']: mouth((0, -.72, .88), .2, 0, g, p['open'])
    else: mouth((.04, -.735, .86), .19, p['smile'], g, r=.034, turn=-.12)
    a, b = p['arms'], p.get('arm2', p['arms']); arm(k, (.68, -.05, 1.0), (1.0, -.2, .7 + 1.0 * a), (.16, -.05, -.05), .065, g); arm(k, (-.68, -.05, 1.0), (-1.0, -.2, .7 + 1.0 * b), (-.16, -.05, -.05), .065, g)
    legs(k, .24, .42, p['step'], .07, parent=g, foot=mat('shoe', '#ffffff', .4, coat=.4))
def sat(p):
    w = mat('eggw', '#fffaf0', .35, coat=.5, sss=.25); y = mat('yolk', '#ffb511', .22, coat=.8, sss=.15); s = p['sq']; g = group(1, p['lean'], z=p.get('hop', 0), turn=p['turn'])
    # an egg that stands up like a duvet: a white with a wavy edge, leaning back
    e = D.objects.new('pan', None); C.collection.objects.link(e); e.parent = g; e.location = (0, .1, 1.0); e.rotation_euler = (math.radians(74 + p.get('tip', 0)), 0, 0); ph = p.get('wob', 0)
    vs, fs, R, N = [(0, 0, .12)], [], 14, 120
    for i in range(1, R + 1):
        for j in range(N):
            a = math.tau * j / N; edge = 1.0 + .1 * math.sin(3 * a + .6) + .07 * math.sin(5 * a + 2 + ph) + .04 * math.sin(8 * a - ph); u = i / R; r = u * edge
            vs.append((r * math.cos(a) * 1.04, r * math.sin(a) * .94 * s, .13 * (1 - u ** 3.2) + .035 * math.sin(4 * a + 6 * u) * u * (1 - u)))
    for j in range(N): fs.append((0, 1 + j, 1 + (j + 1) % N))
    for i in range(R - 1):
        for j in range(N): a = 1 + i * N; fs.append((a + j, a + N + j, a + N + (j + 1) % N, a + (j + 1) % N))
    d = D.meshes.new('egg'); d.from_pydata(vs, [], fs); o = D.objects.new('egg', d); C.collection.objects.link(o); smooth(o); d.materials.append(w); o.parent = e
    q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .12; q.offset = -1; b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 5; b.limit_method = 'ANGLE'
    ball(y, (0, .04, .16), (.5, .5 * s, .33), 64, parent=e)
    f = D.objects.new('f', None); C.collection.objects.link(f); f.parent = g; f.location = (0, -.38, 1.16)
    if p['lid'] >= 1:
        for k in (-1, 1): tube(INK(), [(k * .17 + x * .085, -.02 + abs(x) * .012, .03 + .05 * (x * x - .5) ) for x in (-1, -.4, .4, 1)], .02, f)
    else:
        for k in (-1, 1): eye((k * .17, .03, .04), .11, y, p['lid'], p['look'], 0, f)
    mouth((0, -.02, -.14), .09, p['smile'], f, p['open'], .02)
def sun(p):
    c = p.get('worry', 0); m = mat('sun%d' % round(c * 10), '#ffb3c7' if c < .5 else '#9fb4dc', .8, sheen=.7, bump=.25, scale=30, sss=.2); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn']); r = random.Random(4)
    puffs = [(0, 0, .95, .62), (-.55, 0, .82, .43), (.56, 0, .8, .44), (-.32, .05, 1.36, .4), (.28, .05, 1.42, .44), (-.85, 0, .7, .25), (.88, 0, .68, .26), (-.25, -.05, .6, .4), (.28, -.05, .58, .4), (0, .1, 1.62, .27)]
    o = melt([ball(m, (x, y, z), (q, q * .85, q)) for x, y, z, q in puffs], m, .035, 5); o.parent = g
    for s in (-1, 1): eye((s * .21, -.5, 1.06), .155, m, p['lid'], p['look'], p['low'], g)
    if c:
        for s in (-1, 1): tube(INK(), [(s * .1, -.66, 1.33), (s * .2, -.66, 1.3), (s * .32, -.6, 1.24)], .022, g)
        ball(mat('drop', '#e6f4ff', .1, coat=1), (.5, -.46, 1.36), (.05, .04, .08), parent=g)
    mouth((0, -.6, .8), .15, p['smile'], g, p['open'])
    for s in (-1, 1): ball(mat('cheek2', '#ff7f9d', .8), (s * .4, -.5, .88), (.09, .03, .055), 24, rot=(0, 0, s * .5), parent=g)
    legs(m, .22, .35, p['step'], .07, parent=g)

BASE = dict(sq=1, lean=0, turn=0, lid=.12, low=0, look=(0, 0), smile=.5, open=0, arms=0, step=0)
def dance(d, i):
    """16 pictures, two beats: down on the beat, up between; the head goes left, then right."""
    a = math.tau * i / 16; s = math.sin(a); down = math.cos(2 * a); p = dict(BASE, sq=1 - .055 * down, lean=.085 * s, turn=.12 * s, step=s, look=(.25 * s, .1), lid=.12 if i not in (3,) else 1)
    if d == 'mon': p.update(lid=.5 if i != 3 else 1, smile=-.12, lean=.03 * s, turn=.05 * s, sq=1 - .02 * down, look=(.1 * s, -.1))
    if d == 'tue': p.update(arms=.75 + .25 * math.sin(2 * a), smile=.6, lid=0 if i != 3 else 1, hop=.05 * max(0, -down))
    if d == 'wed': p.update(nod=.12 * down, smile=.3, lid=.35 if i != 3 else 1, lean=.03 * s, turn=.06 * s)
    if d == 'thu': p.update(arms=.6 + .4 * s, arm2=.6 - .4 * s, open=.62, smile=.9, hat=.1 * s)
    if d == 'fri': p.update(arms=.5 + .5 * s, arm2=.5 - .5 * s, smile=.5, hop=.05 * max(0, -down))
    if d == 'sat': p.update(lid=1, wob=a, smile=.45, lean=.06 * s, turn=.05 * s)
    if d == 'sun': p.update(smile=.6, hop=.05 * max(0, -down))
    return p
ACT = {
 # Monday under the bricks, 16 to 23: from tired to flat
 'mon': [dict(sq=1 - .075 * i, lid=.5 + .02 * i, smile=-.2 - .06 * i, look=(0, .8 - .1 * i), mug=0, arms=-.1, brow=.05 * i) for i in range(8)]
      # 24-31: up again, surprised, then a sip and a smile
      + [dict(sq=.7, lid=.2, smile=-.1, mug=0, look=(0, .7)), dict(sq=1.16, lid=0, open=.5, mug=0, arms=1, look=(0, .6)), dict(sq=.95, lid=0, open=.35, mug=0, arms=.8), dict(sq=1.02, lid=.1, smile=.3, mug=0, arms=.4, look=(.5, 0)),
         dict(lid=.35, smile=.35), dict(lid=.5, smile=.3, sip=.5), dict(lid=1, smile=.4, sip=1), dict(lid=.3, smile=.85, low=.25)],
 'tue': [dict(look=(-1, 0), smile=.05, lid=.1), dict(look=(1, 0), smile=0, lid=.1), dict(look=(0, 0), big=1.12, lid=0, open=.3), dict(big=1.18, lid=0, open=.8, smile=.9, arms=1, arm2=1, hop=.22, sq=1.08), dict(sq=.86, arms=1, arm2=1, smile=.9, lid=.5, low=.3), dict(smile=.9, lid=0, arms=1, arm2=1, look=(0, 1))],
 'wed': [dict(look=(.3, 1), lid=.2, smile=.1, nod=.15), dict(sq=.93, lid=.6, smile=0, nod=-.1), dict(sq=1, lid=.35, smile=.4, nod=0), dict(lid=.35, smile=.4, step=1), dict(lid=.35, smile=.4, step=-1)],
 'thu': [dict(arms=1, arm2=1, horn=1, open=.0, smile=0, lid=0), dict(arms=.1, open=.25, lid=0, look=(1, .2)), dict(arms=0, smile=-.4, lid=.3, look=(1, -.2)), dict(arms=1, arm2=1, smile=.4, lid=.2, look=(0, 1)), dict(sq=.92, arms=1, arm2=1, smile=.2, lid=.2, look=(0, 1))],
 'fri': [dict(arms=.95, arm2=0, smile=.2, turn=0), dict(arms=.55, arm2=.55, open=.35), dict(arms=.95, arm2=.1, smile=.6, lean=.12)],
 'sat': [dict(lid=1, smile=.3, wob=0), dict(lid=.55, smile=0, wob=1, look=(0, 1)), dict(lid=1, open=.3, wob=2)],
 'sun': [dict(smile=.6, look=(.6, 0)), dict(smile=0, look=(1, 0), lid=0), dict(worry=1, smile=-.5, lid=0, look=(1, 0)), dict(worry=1, smile=-.7, lid=0, look=(0, 0), sq=.94), dict(smile=.7, lid=.4, low=.2)],
}
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); global C, D; C = bpy.context; D = bpy.data
def stage():
    s = C.scene; s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE
    if os.environ.get('GPU'):
        s.cycles.device = 'GPU'; q = C.preferences.addons['cycles'].preferences; q.compute_device_type = 'METAL'; q.get_devices(); [setattr(x, 'use', True) for x in q.devices]; s.cycles.denoising_use_gpu = True
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.compression = 15
    c = D.cameras.new('c'); c.lens = 85; o = D.objects.new('c', c); C.collection.objects.link(o); o.location = (0, -8.6, 1.55); o.rotation_euler = (math.radians(86.6), 0, 0); c.sensor_width = 30; s.camera = o
    def area(at, size, power, col='#ffffff'):
        l = D.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = lin(col)[:3]; a = D.objects.new('a', l); C.collection.objects.link(a); a.location = at; a.rotation_euler = (Vector((0, 0, 1)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    area((-3.2, -4.2, 4.6), 2.6, 420, '#fff3e2'); area((4.2, -3.2, 1.6), 3.5, 90, '#dfe8ff'); area((2.6, 3.2, 4.2), 2.2, 420, '#ffffff'); area((-3.4, 2.6, 2.2), 2, 160, '#ffe0ee')
    w = D.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; b = n['Background']; t = n.new('ShaderNodeTexSky') if False else None
    # what the mirror ball sees: a bright room with coloured walls
    c = n.new('ShaderNodeTexCoord'); v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 5; r = n.new('ShaderNodeValToRGB'); e = r.color_ramp; e.interpolation = 'CONSTANT'
    for i, h in enumerate(['#ff5c98', '#c9d2de', '#ffd84a', '#ffffff', '#9aa5b8', '#6fdcf0']):
        k = e.elements[0] if i == 0 else e.elements.new(i / 6); k.color = lin(h)
    e.elements.remove(e.elements[-1])
    p = n.new('ShaderNodeLightPath'); mix = n.new('ShaderNodeMixRGB'); mix.inputs[1].default_value = (.5, .5, .55, 1); l.new(c.outputs['Generated'], v.inputs['Vector']); l.new(v.outputs['Color'], r.inputs['Fac']); l.new(p.outputs['Is Glossy Ray'], mix.inputs[0]); l.new(r.outputs['Color'], mix.inputs[2]); l.new(mix.outputs[0], b.inputs['Color']); b.inputs['Strength'].default_value = .75
MAKE = dict(mon=mon, tue=tue, wed=wed, thu=thu, fri=fri, sat=sat, sun=sun)
for job in sys.argv[4:]:
    d, f = job.split(':'); f = range(16 + len(ACT[d])) if f == 'all' else [int(x) for x in f.split(',')]
    for i in f:
        path = f'{OUT}/{d}{i:02d}.png'
        if os.path.exists(path): continue
        clear(); stage(); p = dance(d, i) if i < 16 else dict(BASE, **ACT[d][i - 16]); MAKE[d](p); C.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
