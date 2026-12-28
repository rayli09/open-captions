"""Everything that is typed, modelled and photographed.  python things.py OUTDIR SIZE SAMPLES thing:frame[,frame]|all ...
A thing is a function of a picture number i of n: most turn a little, the animals move, the hamster acts by a few numbers."""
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

def lathe(prof, m, parent=None, n=72):
    vs = [(r * math.cos(math.tau * j / n), r * math.sin(math.tau * j / n), z) for r, z in prof for j in range(n)]
    e = D.meshes.new('l'); e.from_pydata(vs, [], [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]); o = D.objects.new('l', e); C.collection.objects.link(o); smooth(o); e.materials.append(m); o.parent = parent; return o
def box(m, at, size, bevel=.06, parent=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=rot); o = C.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 5; smooth(o); o.data.materials.append(m); o.parent = parent; return o
def words(t, m, at, size, font, parent=None, rot=(math.pi / 2, 0, 0)):
    c = D.curves.new('t', 'FONT'); c.body = t; c.size = size; c.align_x = c.align_y = 'CENTER'; c.extrude = .0015; c.font = D.fonts.load(font); o = D.objects.new('t', c); C.collection.objects.link(o); c.materials.append(m); o.location = at; o.rotation_euler = rot; o.parent = parent; return o
def paint(o, name, colour, rough=.85, ribs=0, sheen=.6):   # a colour for every point, by where it is
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); C.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o = C.object
    a = o.data.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for v, d in zip(o.data.vertices, a.data): d.color = lin(colour(*v.co))
    m = mat(name, '#ffffff', rough, sheen=sheen); n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; t = n.new('ShaderNodeVertexColor'); t.layer_name = 'c'; l.new(t.outputs[0], b.inputs['Base Color'])
    if ribs:
        c = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = ribs; w.inputs['Distortion'].default_value = .6; w.inputs['Detail'].default_value = 3; u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .03
        l.new(c.outputs['Object'], w.inputs['Vector']); l.new(w.outputs['Fac'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    o.data.materials.clear(); o.data.materials.append(m); smooth(o); return o

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'fonts', 'caveat-brush.ttf')

def empty(at=(0, 0, 0), rot=(0, 0, 0), parent=None, scale=1):
    e = D.objects.new('e', None); C.collection.objects.link(e); e.location = at; e.rotation_euler = rot; e.scale = (scale,) * 3; e.parent = parent; return e
def bead(at, r, parent, shut=0, wide=0):
    if shut: tube(INK(), [(at[0] + x * r * 1.1, at[1] - .02, at[2] + (1 - x * x) * r * .55 * shut) for x in (-1, -.5, 0, .5, 1)], r * .2, parent); return
    if wide: ball(WHITE(), at, r * (1.35 + .25 * wide), 32, parent=parent); at = (at[0], at[1] - r * (.75 + .3 * wide), at[2]); r *= .72
    ball(INK(), at, r, 32, parent=parent); ball(mat('glint', '#ffffff', .2), (at[0] - r * .32, at[1] - r * .82, at[2] + r * .42), r * .27, 16, parent=parent); ball(mat('glint', '#ffffff', .2), (at[0] + r * .3, at[1] - r * .9, at[2] - r * .25), r * .13, 16, parent=parent)
def mesh(vs, fs, m, parent=None, thick=0, sm=1):
    e = D.meshes.new('m'); e.from_pydata(vs, [], fs); o = D.objects.new('m', e); C.collection.objects.link(o); e.materials.append(m); o.parent = parent
    if sm: smooth(o)
    if thick: q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 0; q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1
    return o
def sheet(f, nu, nv, m, parent=None, thick=.02): return mesh([f(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)], [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)], m, parent, thick)
def leaf(m, base, tip, wide, parent=None, bend=(0, 0, 0), cup=.25, thick=.015):   # a blade from base to tip, bent and cupped
    a, b, c = Vector(base), Vector(tip), Vector(bend); d = (b - a).normalized(); side = d.cross(Vector((0, -1, 0)) if abs(d.y) < .9 else Vector((0, 0, 1))).normalized(); up = side.cross(d)
    def f(u, v): p = a.lerp(b, v) + c * (4 * v * (1 - v)); w = wide * math.sin(math.pi * min(1, .08 + v * .92)) ** .7 * (1 - .25 * v); x = (u - .5) * 2; return tuple(p + side * x * w + up * cup * w * x * x)
    return sheet(f, 8, 14, m, parent, thick)
def turned(i, n, a=.5, base=0): return empty(rot=(0, 0, base + a * math.sin(math.tau * i / n)))
def ramp(*st):
    def f(k):
        k = max(0, min(1, k))
        for (a, x), (b, y) in zip(st, st[1:]):
            if k <= b: q = (k - a) / (b - a + 1e-9); return '#%02x%02x%02x' % tuple(round(int(x[j:j + 2], 16) * (1 - q) + int(y[j:j + 2], 16) * q) for j in (1, 3, 5))
        return st[-1][1]
    return f

def pea(i, n): g = turned(i, n); ball(mat('pea', '#7fc72e', .32, coat=.5, bump=.12, scale=9, sss=.2), (0, 0, .3), .3, parent=g); ball(mat('nub', '#4f8f1c', .5), (.12, -.27, .37), (.05, .03, .05), parent=g)
def round_(prof, k=60):     # the same outline without corners
    q = []
    for j in range(k + 1):
        t = j / k * (len(prof) - 1); a = min(int(t), len(prof) - 2); u = t - a; P = lambda x: prof[max(0, min(len(prof) - 1, x))]
        q.append(tuple(max(0, .5 * (2 * P(a)[c] + (P(a + 1)[c] - P(a - 1)[c]) * u + (2 * P(a - 1)[c] - 5 * P(a)[c] + 4 * P(a + 1)[c] - P(a + 2)[c]) * u * u + (3 * P(a)[c] - P(a - 1)[c] - 3 * P(a + 1)[c] + P(a + 2)[c]) * u ** 3)) for c in (0, 1)))
    return q
def pear(i, n):
    g = turned(i, n); prof = [(0, .04), (.3, .03), (.62, .16), (.8, .45), (.8, .75), (.66, 1.08), (.48, 1.36), (.39, 1.6), (.33, 1.8), (.2, 1.93), (0, 1.92)]
    q = round_(prof)
    o = lathe(q, mat('x', '#ffffff'), None); r = ramp((0, '#c9b62a'), (.4, '#d8cf3c'), (1, '#9dc13a')); o = paint(o, 'pearskin', lambda x, y, z: r(z / 1.9), .4, sheen=.1); o.parent = g
    tube(mat('stem', '#6b4423', .8), [(0, 0, 1.86), (.02, 0, 2.04), (.12, 0, 2.24)], .035, g, [.8, .8, 1.3]); leaf(mat('green', '#4e9a2b', .5), (.05, 0, 2.08), (.72, -.1, 2.2), .17, g, (0, 0, .14))
def pearl(i, n):
    g = turned(i, n, .35); s = mat('shell', '#f1a9b4', .35, coat=.6); inn = mat('nacre', '#ffe9ef', .2, coat=.8)
    def half(rot, z, m1):
        e = empty((0, .35, z), rot, g)
        def f(u, v): a = math.pi * (u - .5) * 1.12; r = v * (1.06 + .035 * math.cos(a * 20)); return (r * math.sin(a), -r * math.cos(a) * .95, -.34 * math.sin(math.pi * min(1, v * .93) * .5 + .0) ** 1 * (1 - v * v) * 1.6 + .035 * v * math.cos(a * 20))
        sheet(f, 120, 16, m1, e, .045); return e
    half((0, 0, 0), .42, s); half((math.radians(-112), 0, 0), .5, s)
    b = mat('pearl', '#fbf3ec', .3, coat=.35, sheen=.3); ball(b, (0, -.22, .72), .43, 64, parent=g)
def car(i, n):
    g = turned(i, n, .3, -.6); r = mat('red', '#e8302a', .22, coat=1); d = mat('glassd', '#1b2733', .08, coat=1); c = mat('chrome', '#d8dde4', .15, metal=1); k = mat('tyre', '#1c1b1d', .7)
    box(r, (0, 0, .55), (2.3, 1.05, .44), .17, g); box(r, (-.1, 0, .92), (1.3, .92, .5), .2, g); box(d, (-.1, 0, .94), (1.36, .72, .3), .1, g); box(d, (-.42, 0, .94), (.46, .96, .28), .07, g); box(d, (.2, 0, .94), (.46, .96, .28), .07, g)
    for x in (-.68, .7):
        for y in (-.5, .5):
            for m, R, h in ((k, .27, .2), (c, .15, .22)): bpy.ops.mesh.primitive_cylinder_add(radius=R, depth=h, location=(x, y, .28), rotation=(math.pi / 2, 0, 0), vertices=64); o = C.object; q = o.modifiers.new('b', 'BEVEL'); q.width = .035; q.segments = 4; smooth(o); o.data.materials.append(m); o.parent = g
    for y in (-.34, .34): ball(mat('lamp', '#fff6c9', .1, coat=1), (1.13, y, .62), (.07, .13, .11), parent=g); ball(mat('rear', '#8c0f12', .2, coat=1), (-1.13, y, .62), (.05, .12, .08), parent=g); ball(mat('rear', '#8c0f12', .2, coat=1), (-1.13, -y, .62), (.05, .12, .08), parent=g)
    box(c, (1.13, 0, .44), (.12, .98, .09), .04, g); box(c, (-1.13, 0, .44), (.12, .98, .09), .04, g)
def carp(i, n):
    a = math.tau * i / n; g = empty((0, 0, 1.1 + .12 * math.sin(a)), (0, .16 * math.sin(a), -.25)); w = lambda x: .22 * math.sin(a * 2 + x * 1.5) * max(0, .25 - x) ** 1.2
    prof = lambda x: max(0, 1 - abs((x - .25) / 1.15) ** 2.1) ** .62 if x > .25 else .16 + .84 * max(0, 1 - ((.25 - x) / 1.35) ** 1.7)
    vs = []; N, K = 60, 40
    for j in range(N + 1):
        x = -1.1 + 2.5 * j / N; r = prof(x)
        for k in range(K): t = math.tau * k / K; vs.append((x, .3 * r * math.cos(t) + w(x), .47 * r * math.sin(t)))
    o = mesh(vs, [(j * K + k, j * K + (k + 1) % K, (j + 1) * K + (k + 1) % K, (j + 1) * K + k) for j in range(N) for k in range(K)], mat('x', '#ffffff'))
    def col(x, y, z): s = math.sin(x * 3.1 + 1.2) + .7 * math.sin(z * 6 + x * 2.3) + .5 * math.sin(x * 7.1 - z * 3); return '#f26a1b' if s + z * 1.2 > .15 else '#fff7ec'
    o = paint(o, 'koi', col, .25, sheen=0); o.parent = g; o.active_material.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = .8; f = mat('fin', '#ffb98a', .35, coat=.4)
    y0 = w(-1.05); s = .5 * math.sin(a * 2 - 1.6); [leaf(f, (-1.0, y0, 0), (-1.78, y0 + s * .5, q * .55), .2, g, (0, 0, -.05 * q), .1, .03) for q in (-1, 1)]; leaf(f, (.55, 0, .4), (-.45, w(-.4), .72), .2, g, (0, 0, .16), 0, .03)
    for q in (-1, 1): leaf(f, (.65, q * .2, -.25), (.1, q * .62, -.66 + .12 * math.sin(a * 2)), .15, g, thick=.03); bead((1.02, q * .2, .1), .075, empty((0, 0, 0), (0, 0, 0), g)) if q < 0 else None
    tube(mat('lip', '#ffd9bd', .4), [(1.36, -.09, -.06), (1.42, 0, -.03), (1.36, .09, -.06)], .05, g); [tube(mat('lip', '#ffd9bd', .4), [(1.3, -.12, -.12), (1.34, -.2, -.25), (1.26, -.22, -.36)], .018, g, [1, .8, .3])]
def carpet(i, n):
    a = math.tau * i / n; g = empty((0, 0, 1.15 + .07 * math.sin(a)), (.62, .05 * math.sin(a), .28), scale=.78); H = lambda x, y: .11 * math.sin(x * 2.6 - a) + .05 * math.sin(y * 3 + a)
    N, M = 200, 130; X, Y = 1.5, .95; vs = [(x, y, H(x, y)) for j in range(M + 1) for i_ in range(N + 1) for x, y in ((-X + 2 * X * i_ / N, -Y + 2 * Y * j / M),)]
    o = mesh(vs, [(j * (N + 1) + k, j * (N + 1) + k + 1, (j + 1) * (N + 1) + k + 1, (j + 1) * (N + 1) + k) for j in range(M) for k in range(N)], mat('x', '#ffffff'))
    def col(x, y, z):
        u, v = abs(x), abs(y); e = min(X - u, Y - v)
        if e < .05: return '#1f2f63'
        if e < .1: return '#f3dfb0'
        if e < .28: k = (math.floor(u / .14) + math.floor(v / .14)) % 2; return '#1f2f63' if k else '#c8342b'
        if e < .33: return '#f3dfb0'
        d = u / .95 + v / .5
        if d < .22: return '#f3dfb0'
        if d < .45: return '#c8342b'
        if d < .6: return '#e9a53a'
        if d < .92: return '#1f2f63'
        if d < 1.0: return '#f3dfb0'
        return '#e9a53a' if (abs((u * 5) % 1 - .5) + abs((v * 5) % 1 - .5)) < .24 else '#a82323'
    o = paint(o, 'rug', col, .95, sheen=.5); o.parent = g; q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .05
    m = mat('fringe', '#f3dfb0', .9)
    for s in (-1, 1): [tube(m, [(s * X, y, H(s * X, y)), (s * (X + .1), y, H(s * X, y) - .02), (s * (X + .2), y + .01, H(s * X, y) - .09)], .014, g) for y in [(-.93 + 1.86 * k / 26) for k in range(27)]]
def pin(i, n):
    g = empty((0, 0, .0), (0, .32, 0)); g2 = empty((.0, 0, 0), (0, 0, .4 * math.sin(math.tau * i / n)), g); r = mat('pinr', '#ff3d5a', .2, coat=1); lathe([(0, .0), (.012, .05), (.03, .75), (0, .75)], mat('steel', '#cfd5dd', .2, metal=1), g2)
    lathe([(0, .7), (.36, .7), (.42, .76), (.4, .83), (.22, .9), (.17, 1.0), (.2, 1.35), (.27, 1.46), (.38, 1.5), (.41, 1.57), (.36, 1.64), (0, 1.66)], r, g2)
def pine(i, n):
    g = turned(i, n, .3); lathe([(0, 0), (.2, 0), (.15, .4), (0, .5)], mat('trunk', '#7a4b2a', .9, bump=.6, scale=20), g); m = [mat('p%d' % k, h, .75, bump=.35, scale=30) for k, h in enumerate(('#1f6b3c', '#257a45', '#2c8a4e'))]
    for k in range(6):
        z = .32 + k * .32; R = .98 - k * .15; P = 13 - k; K = P * 8; rows = 7; vs = []
        for j in range(rows + 1):
            v = j / rows
            for q in range(K): t = math.tau * q / K; w = R * (1 - v) ** .9 * (1 + (.2 * (1 - v)) * (abs(((q / 8 + k * .5) % 1) - .5) * 2 - .5)); vs.append((w * math.cos(t), w * math.sin(t), z + .56 * v - .1 * (1 - v) ** 3 * (abs(((q / 8 + k * .5) % 1) - .5) * 2)))
        mesh(vs, [(j * K + q, j * K + (q + 1) % K, (j + 1) * K + (q + 1) % K, (j + 1) * K + q) for j in range(rows) for q in range(K)], m[k % 3], g)
def pineapple(i, n):
    g = turned(i, n, .35); a = mat('pa1', '#e59a1f', .45, coat=.3); b = mat('pa2', '#b86a14', .6); ball(b, (0, 0, .82), (.6, .6, .78), parent=g)
    for k in range(150):
        z = 1 - 2 * (k + .5) / 150; t = k * 2.39996; r = math.sqrt(1 - z * z); p = Vector((r * math.cos(t) * .61, r * math.sin(t) * .61, z * .79)); o = ball(a, tuple(p + Vector((0, 0, .82))), (.098, .098, .06), 12, rot=p.to_track_quat('Z', 'Y').to_euler(), parent=g); ball(b, tuple(p * 1.09 + Vector((0, 0, .82))), .02, 8, parent=g)
    l = [mat('pl%d' % k, h, .5) for k, h in enumerate(('#2f7d3b', '#3f9649', '#59ad4f'))]
    for k in range(26): t = k * 2.39996; q = k / 26; leaf(l[k % 3], (.1 * math.cos(t), .1 * math.sin(t), 1.5 + .1 * q), ((.62 - .5 * q) * math.cos(t), (.62 - .5 * q) * math.sin(t), 1.95 + .5 * q), .085, g, (.06 * math.cos(t), .06 * math.sin(t), .12), .3)
def bee(i, n):
    a = math.tau * i / n; g = empty((0, 0, 1.15 + .1 * math.sin(a)), (0, .08 * math.sin(a), -.42)); y, k = '#ffc21f', '#231a14'
    o = ball(mat('x', '#ffffff'), (0, 0, 0), (1, 1, 1), 200, (0, math.pi / 2, 0)); bpy.ops.object.transform_apply(rotation=True)
    for v in o.data.vertices: v.co = (v.co.x * .78, v.co.y * .5, v.co.z * .52)
    o = paint(o, 'beeb', lambda x, y_, z: k if (-.66 < x < .3 and int((x + 2) / .19) % 2) or x < -.7 else y, .8, sheen=1); o.parent = g
    w = mat('wing', '#e8f4ff', .1, coat=.6); w.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .55; s = .35 * (1 if i % 2 else -1)
    for q in (-1, 1): e = empty((.05, q * .12, .45), (q * (-.55 + s), 0, .1 * q), g); ball(w, (-.12, q * .1, .5), (.3, .03, .52), parent=e, rot=(0, -.25, 0)); ball(w, (-.4, q * .1, .3), (.2, .03, .34), parent=e, rot=(0, -.6, 0))
    bead((.62, -.3, .1), .11, g); bead((.72, .12, .1), .11, g); tube(INK(), [(.72, -.18, -.12), (.76, -.12, -.16), (.79, -.03, -.13)], .018, g)
    for q in (-1, 1): tube(INK(), [(.58, q * .12, .38), (.72, q * .16, .62), (.9, q * .2, .72)], .025, g); ball(INK(), (.92, q * .2, .73), .055, 16, parent=g)
    for q in (-.25, 0, .25): tube(INK(), [(q, -.25, -.4), (q + .04, -.3, -.55), (q - .02, -.3, -.66)], .025, g)
def beet(i, n):
    g = turned(i, n, .4); m = mat('beet', '#8f1746', .45, coat=.25, bump=.25, scale=14); lathe(round_([(0, .0), (.03, .06), (.05, .2), (.14, .34), (.46, .5), (.68, .78), (.7, 1.02), (.55, 1.26), (.26, 1.4), (0, 1.42)]), m, g)
    s = mat('bs', '#d0255f', .4); l = mat('bl', '#3f8f36', .55, bump=.3, scale=12)
    for k in range(7): t = k * 2.4 + .4; r = .16 + .3 * (k % 3) / 2; x, y = math.cos(t), math.sin(t); top = (r * x, r * y, 1.95 + .1 * (k % 2)); tube(s, [(.08 * x, .08 * y, 1.36), (.12 * x, .12 * y, 1.65), top], .035, g); leaf(l, (r * .8 * x, r * .8 * y, 1.78), (r * 2.1 * x, r * 2.1 * y, 2.42 - .1 * (k % 3)), .2, g, (.08 * x, .08 * y, .1), .35, .02)
def beetle(i, n):
    a = math.tau * i / n; g = empty((0, 0, 0), (0, 0, -.55 + .1 * math.sin(a))); m = mat('btl', '#0f8a5f', .12, metal=.55, coat=1); h = mat('bth', '#3a2a78', .15, metal=.5, coat=1)
    o = ball(m, (-.25, 0, .55), (.88, .68, .52), 64, parent=g); tube(mat('seam', '#06281c', .4), [(-1.1, 0, .62), (-.8, 0, .95), (-.25, 0, 1.075), (.3, 0, .97), (.55, 0, .8)], .02, g); ball(h, (.62, 0, .5), (.36, .5, .38), parent=g); ball(h, (.95, 0, .46), (.25, .33, .26), parent=g)
    for q in (-1, 1):
        for k, x in enumerate((-.7, -.15, .4)): l = .09 * max(0, math.sin(a * 2 + k * 2.1 + q)); tube(h, [(x, q * .5, .4), (x + (k - 1) * .1, q * .85, .52 + l), (x + (k - 1) * .22, q * 1.05, .04 + l)], .045, g, [1, 1, .6])
        tube(h, [(1.08, q * .15, .62), (1.3, q * .3, .85), (1.45, q * .5, .9 + .05 * math.sin(a * 2))], .025, g); ball(h, (1.45, q * .5, .9 + .05 * math.sin(a * 2)), .06, 16, parent=g)
        for x, z, r in ((-.1, .92, .1), (-.55, .82, .12), (-.35, .62, .1)): o = ball(mat('spot', '#ffd23f', .15, coat=1), (x, q * (.3 if z > .7 else .6), z + .02), (r, r, .05), 20, rot=(-q * (.5 if z > .7 else 1.2), 0, 0), parent=g)
        bead((1.06, q * .22, .58), .085, g)
def corn(i, n):
    g = turned(i, n, .35); K = [mat('k%d' % k, h, .3, coat=.5, sss=.15) for k, h in enumerate(('#ffcf2e', '#ffc21a', '#ffdc58'))]; r = random.Random(3); ball(K[1], (0, 0, 1.3), (.36, .36, .95), parent=g)
    for j in range(22):
        z = .5 + j * .083; R = .43 * max(.05, 1 - ((z - 1.05) / 1.28) ** 2 * (1 if z > 1.05 else .3)) ** .5
        for q in range(16): t = math.tau * (q + .5 * (j % 2) * 0) / 16; ball(K[r.randrange(3)], (R * math.cos(t), R * math.sin(t), z), (.075 * max(.5, R / .43), .085 * max(.5, R / .43), .052), 10, rot=(0, 0, t), parent=g)
    h = mat('husk', '#8dc152', .6, bump=.2, scale=8); h2 = mat('husk2', '#6fa83c', .6, bump=.2, scale=8)
    for k in range(7): t = k * math.tau / 7 + .25; x, y = math.cos(t), math.sin(t); leaf(h if k % 2 else h2, (.1 * x, .1 * y, .0), ((.75 + .12 * (k % 3)) * x, (.75 + .12 * (k % 3)) * y, 1.25 + .3 * (k % 2)), .34, g, (.12 * x, .12 * y, -.1), .55, .02)
def unicorn(i, n):
    a = math.tau * i / n; s = math.sin(a); g = empty((-.1, 0, .1 * abs(s)), (0, .06 * s, -.55)); w = mat('uni', '#fffaf5', .6, sheen=.4); H = ['#ff6fa0', '#ffb347', '#ffe14a', '#6fdc9a', '#5fb8ff', '#b07cff']
    legs_ = [tube(w, [(x, q * .2, .85), (x + .02, q * .21, .5), (x + .16 * s * k, q * .21, .16 + .08 * max(0, s * k))], .13, g, [1.15, .9, .95]) for x, k in ((-.5, 1), (.4, -1)) for q, k in ((-1, k), (1, -k))]
    for x, k in ((-.5, 1), (.4, -1)):
        for q, kk in ((-1, k), (1, -k)): lathe([(0, 0), (.16, 0), (.135, .15), (0, .16)], mat('hoof', '#c79bff', .3, coat=.5), g).location = (x + .16 * s * kk, q * .21, .08 * max(0, s * kk))
    o = melt([ball(w, (-.35, 0, 1.0), (.48, .4, .42)), ball(w, (.2, 0, 1.0), (.46, .37, .4)), ball(w, (.55, 0, 1.35), (.26, .24, .4), rot=(0, .5, 0)), ball(w, (.72, 0, 1.78), (.4, .33, .36)), ball(w, (1.05, 0, 1.64), (.26, .23, .21))], w, .035, 8); o.parent = g
    def horn(j, k): t = j / 60 * math.tau * 4; return 0
    e = empty((.86, 0, 2.08), (0, .45, 0), g); lathe([(.105 * (1 - j / 48) * (1 + .12 * math.sin(j * 1.3)), .62 * j / 48) for j in range(49)], mat('horn', '#ffc93c', .2, metal=.7, coat=1), e)
    for q in (-1, 1): bead((.93, q * .3, 1.84), .085, g); o = ball(w, (.55, q * .2, 2.13), (.07, .09, .17), 24, rot=(q * -.3, -.2, 0), parent=g); ball(mat('nos', '#ffb9c9', .7), (1.27, q * .09, 1.66), .03, 12, parent=g); ball(mat('cheek', '#ffb9c9', .8), (1.0, q * .29, 1.64), (.07, .04, .05), 16, parent=g)
    for k, h in enumerate(H): t = k / 5; m = mat('h%d' % k, h, .5, sheen=.4); b = .06 * math.sin(a + k); tube(m, [(.72 - .42 * t, -.02, 2.14 - .42 * t), (.42 - .36 * t, -.22, 2.12 - .5 * t), (.3 - .36 * t + b, -.3, 1.8 - .5 * t), (.34 - .36 * t + b, -.32, 1.5 - .4 * t)], .1, g, [.9, 1.2, 1, .3]); tube(m, [(-.75, 0, 1.15), (-1.05, -.05 + .04 * k, 1.35 - .04 * k), (-1.25 - .02 * k + b, .02 * k, .95 - .02 * k), (-1.15 - .1 * k * .5 + b, 0, .5 + .03 * k)], .075, g, [1, 1.2, 1.1, .3])
def sign(i, n):
    a = math.sin(math.tau * i / n); g = empty((0, 0, 0), (0, .03 * a, .1 * a)); w = mat('plank', '#d9a566', .8, bump=.4, scale=6); box(mat('post', '#a8743c', .85, bump=.4, scale=8), (0, .06, .6), (.16, .12, 1.2), .03, g); box(w, (0, -.03, 1.45), (2.1, .1, .92), .05, g, (0, -.03, 0)); words("I’ll wait.", INK(), (0, -.1, 1.45), .5, FONT, g, (math.pi / 2, .03, 0))
def butter(i, n):
    g = turned(i, n, .3, .45); p = mat('dish', '#ffffff', .15, coat=1); b = mat('butter', '#ffd84d', .38, sss=.35); lathe([(0, .02), (.9, .02), (1.18, .1), (1.2, .14), (.92, .1), (0, .08)], p, g).scale = (1.15, .82, 1)
    box(b, (-.18, 0, .48), (1.35, .72, .72), .07, g); box(b, (.72, 0, .17), (.2, .72, .72), .06, g, (0, 1.35, 0)); 
    e = empty((-.1, -.02, .88), (0, .1, .3), g); o = tube(b, [(-.2, 0, 0), (0, 0, .05), (.15, 0, .14), (.05, 0, .24), (-.08, 0, .17)], .06, e); o.scale = (1.3, 3.2, 1)
def butterfly(i, n):
    a = math.tau * i / n; f = .25 + .75 * (.5 + .5 * math.cos(a)); g = empty((0, 0, 1.2 - .12 * math.cos(a)), (-.25, 0, .15)); b = mat('bfb', '#2a1c3a', .7, sheen=.6); tube(b, [(0, 0, -.5), (0, -.03, -.1), (0, -.04, .3)], .085, g, [.5, 1, 1.1]); ball(b, (0, -.05, .48), .14, 32, parent=g); [bead((q * .075, -.16, .52), .05, g) for q in (-1, 1)]
    for q in (-1, 1):
        tube(b, [(q * .04, -.05, .58), (q * .15, -.08, .85), (q * .33, -.1, .98)], .015, g); ball(b, (q * .33, -.1, .98), .04, 12, parent=g)
        for up in (1, 0):
            R = 1.32 if up else .92; A0, A1 = (-.12, 1.3) if up else (-1.35, -.05); e = empty((q * .05, 0, .12 if up else 0), (0, 0, -q * (1 - f) * 1.25), g); N, K = 40, 40; vs = []
            for j in range(N + 1):
                for k in range(K + 1): t = A0 + (A1 - A0) * k / K; s = k / K; r = R * j / N * math.sin(math.pi * (.1 + .8 * s)) ** .55 * (1 + .03 * math.sin(s * 28)); vs.append((q * r * math.cos(t), -.02 * j / N, r * math.sin(t)))
            o = mesh(vs, [(j * (K + 1) + k, j * (K + 1) + k + 1, (j + 1) * (K + 1) + k + 1, (j + 1) * (K + 1) + k) for j in range(N) for k in range(K)], mat('x', '#ffffff')); 
            def col(x, y, z, R=R, A0=A0, A1=A1):
                r = math.hypot(x, z) / R; t = (math.atan2(z, abs(x)) - A0) / (A1 - A0); m = math.sin(math.pi * (.1 + .8 * max(0, min(1, t)))) ** .55; k = r / max(.05, m)
                if k > .86: return '#fff3c4' if (t * 9) % 1 > .35 and .9 < k < .96 else '#2a1c3a'
                if abs((t * 4) % 1 - .5) > .455: return '#2a1c3a'
                return '#ffd23f' if k > .55 else '#ff9a2e'
            o = paint(o, 'wg%d%d' % (up, q), col, .5, sheen=.3); o.parent = e; s_ = o.modifiers.new('t', 'SOLIDIFY'); s_.thickness = .015
def ham(i, n):
    g = turned(i, n, .35, -.55); e = empty((.05, 0, .72), (0, 1.35, 0), g); lathe([(0, -.85), (.55, -.85), (.66, -.78), (.7, -.5), (.68, -.1), (.55, .35), (.34, .7), (.2, .85), (0, .88)], mat('rind', '#c9702f', .3, coat=.6, bump=.25, scale=10), e); lathe([(0, -.875), (.6, -.875), (.6, -.85), (0, -.85)], mat('fat', '#ffe3d3', .45, coat=.3), e); lathe([(0, -.89), (.52, -.89), (.52, -.86), (0, -.86)], mat('meat', '#f08c8c', .4, coat=.4, bump=.15, scale=6), e)
    lathe([(0, -.91), (.13, -.91), (.13, -.88), (0, -.88)], mat('bone', '#fff4de', .4), e); lathe([(.06, -.915), (0, -.915)], mat('marrow', '#c96a5a', .6), e); lathe([(0, .8), (.09, .8), (.085, 1.2), (0, 1.2)], mat('bone', '#fff4de', .4), e); [ball(mat('bone', '#fff4de', .4), (q * .07, 0, 1.24), .1, 24, parent=e) for q in (-1, 1)]
    for j in range(5):
        for k in range(12): t = math.tau * (k + .5 * (j % 2)) / 12; z = -.6 + j * .23; r = .7 - max(0, z + .1) ** 1.3 * .55; ball(mat('clove', '#4a2412', .7), (r * math.cos(t), r * math.sin(t), z), .035, 10, parent=e)

def hamster(sq=1, lean=0, turn=0, hop=0, arms=.35, arm2=None, shut=0, wide=0, open_=0, step=0, tilt=0, hat=0, pan=0, suit=0, sweat=0, look=0, flame=0, smile=.5, up=0):
    if pan:
        k = mat('iron', '#2b2d33', .35, metal=.6, coat=.3, bump=.1, scale=40); e = empty((0, 0, .66)); lathe([(0, .0), (.98, 0), (1.18, .34), (1.22, .36), (1.24, .33), (1.03, -.07), (0, -.07)], k, e); tube(k, [(1.15, -.1, .28), (1.42, -.18, .36), (1.78, -.3, .42)], .085, e, [1, .9, 1.1]); r = random.Random(flame)
        lathe([(0, .0), (.62, 0), (.66, .04), (.66, .13), (.6, .18), (.4, .2), (0, .2)], mat('burner', '#4a4d55', .4, metal=.7)); [box(k, (.92 * math.cos(t), .92 * math.sin(t), .27), (.62, .07, .5), .03, rot=(0, 0, t)) for t in (.25, math.pi - .25, math.pi + .9, -.9)]
        for j in range(18):
            t = math.tau * (j + .5) / 18; x, y = .64 * math.cos(t), .64 * math.sin(t); h = r.uniform(.42, .62)
            for c, s, w in (('#1f6dff', 1, .085), ('#ffa52e', .62, .045), ('#ffe9a8', .36, .03)):
                m = mat('fl' + c, c, 1); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = 1.2; d = .05 * (1 - s) * 2; ox, oy = x * (1 + d), y * (1 + d) - d; tube(m, [(ox, oy, .1), (ox * 1.12, oy * 1.12, .12 + h * .3 * s), (ox * 1.32, oy * 1.32, .12 + h * .65 * s), (ox * 1.36, oy * 1.36, .12 + h * s)], w, taper=[.5, 1.2, .7, .03])
        z0 = .68
    else: z0 = 0
    f = mat('hf', '#e2994a', .85, sheen=.9, bump=.4, scale=55); c = mat('hc', '#fff6e8', .85, sheen=.9, bump=.4, scale=55); p = mat('hp', '#ffb3b0', .6, sss=.2); K = mat('pk', '#26242b', .85, sheen=.9, bump=.4, scale=55); Wt = mat('pw', '#fbfaf7', .85, sheen=.9, bump=.4, scale=55)
    g = empty((0, 0, z0 + hop), (0, lean, turn)); q_ = 1 / math.sqrt(sq); g.scale = (q_, q_, sq); body = Wt if suit else f
    o = melt([ball(body, (0, .04, .62), (.66, .58, .6)), ball(body, (0, 0, .95), (.56, .5, .5))], body, .035, 6); o.parent = g
    if suit: tube(K, [(-.56, -.02, 1.02), (-.3, -.4, 1.04), (0, -.5, 1.0), (.3, -.4, 1.04), (.56, -.02, 1.02)], .13, g)
    ball(Wt if suit else c, (0, -.26, .55), (.44, .36, .42), parent=g)
    h = empty((0, -.04, 1.42), (.0, tilt, look * .5), g); hb = Wt if suit else f; o = melt([ball(hb, (0, 0, .06), (.62, .5, .5)), ball(hb, (.3, -.08, -.1), (.34, .34, .3)), ball(hb, (-.3, -.08, -.1), (.34, .34, .3))], hb, .035, 6); o.parent = h
    if suit: ball(f, (0, -.2, -.02), (.5, .37, .4), parent=h)
    ball(c, (0, -.36, -.12), (.28, .22, .2), parent=h)
    for q in (-1, 1):
        ball(c, (q * .3, -.27, -.17), (.24, .24, .2), parent=h); ball(mat('hb', '#ff9d9d', .8), (q * .4, -.47, -.13), (.075, .04, .05), 20, parent=h); bead((q * .235, -.5 if not wide else -.44, .1), .092, h, shut, wide)
        if suit: ball(K, (q * .47, .02, .5), (.2, .13, .2), parent=h); ball(K, (q * .28, -.36, .44), (.15, .07, .11), 28, rot=(-.7, q * .5, 0), parent=h)
        else: ball(f, (q * .45, .02, .46), (.18, .08, .19), parent=h, rot=(0, q * .4, 0)); ball(p, (q * .45, -.05, .45), (.12, .05, .13), parent=h, rot=(0, q * .4, 0))
        [tube(mat('wh', '#8a6a4a', .8), [(q * .2, -.57, -.1 - .04 * j), (q * .5, -.6, -.06 - .08 * j), (q * .74, -.52, -.04 - .12 * j)], .006, h) for j in range(3)]
    ball(p, (0, -.6, .0), (.06, .045, .045), 20, parent=h)
    if open_: ball(mat('gum', '#5b1420', .5), (0, -.54, -.2 - .03 * open_), (.1, .06, .03 + .1 * open_), parent=h); ball(WHITE(), (0, -.6, -.13), (.05, .02, .045), 16, parent=h)
    else: tube(INK(), [(-.12, -.56, -.1 - .05 * (smile < 0)), (-.06, -.58, -.1 - .06 * smile), (0, -.585, -.075), (.06, -.58, -.1 - .06 * smile), (.12, -.56, -.1 - .05 * (smile < 0))], .014, h)
    m = K if suit else f; u, v = arms, arms if arm2 is None else arm2
    for q, a_ in ((1, u), (-1, v)): tube(m, [(q * .5, -.12, 1.0), (q * (.62 + .1 * a_), -.32, .92 + .28 * a_), (q * (.42 + .42 * a_), -.52 + .2 * a_, .84 + .85 * a_)], .125, g, [1.1, 1, .9]); ball(K if suit else p, (q * (.42 + .42 * a_), -.54 + .2 * a_, .85 + .87 * a_), .115, 24, parent=g)
    if not pan or up:
        for q in (-1, 1): l = max(0, step * q) * .2; ball(K if suit else p, (q * .3, -.3, .1 + l), (.19, .3, .12), 28, parent=g); (tube(K, [(q * .3, -.05, .45), (q * .3, -.12, .2 + l)], .2, g) if suit else None)
    if sweat: [ball(mat('drop', '#8fd6ff', .05, coat=1), (x, -.42, z - .12 * sweat * j), (.05, .04, .075), 20, parent=h) for j, (x, z) in enumerate(((.56, .34), (-.58, .24), (.66, .1)))]
    if hat: e = empty((0, .0, .5), (0, .16, 0), h); lathe([(0, 0), (.44, 0), (.45, .04), (.27, .05), (.25, .1), (.27, .5), (0, .51)], mat('hat', '#1d1b26', .5, sheen=.5), e); lathe([(.262, .06), (.262, .16), (.255, .165)], mat('band', '#e8302a', .5), e)
def endive(i, n):
    g = turned(i, n, .4); r = ramp((0, '#fffdf0'), (.55, '#fbf7d8'), (.85, '#efe48a'), (1, '#c9d65a')); lathe([(0, 0), (.22, 0), (.26, .06), (.24, .18), (0, .2)], mat('root', '#efe3c6', .7), g)
    for k in range(16):
        t = k * 2.39996; q = 1 - k / 16; R = .2 + .34 * q; H = 2.25 - .42 * q
        def f(u, v, t=t, R=R, H=H): x = (u - .5) * 2; w = 1.15 * (1 - v ** 3 * .92); a = t + x * w; rr = R * (math.sin(math.pi * (.16 + .8 * v)) ** .8) + .015; return (rr * math.cos(a), rr * math.sin(a), .08 + (H - .08) * v)
        o = sheet(f, 16, 24, mat('x', '#ffffff'), None, 0); o = paint(o, 'en%d' % k, lambda x, y, z: r(z / 2.2), .4, sheen=.1); o.parent = g; s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .035

s_ = lambda i, n: math.sin(math.tau * i / n)
def dance(i, suit):      # 16 pictures, four beats
    a = math.tau * i / 16; s = math.sin(a); d = math.cos(2 * a); return dict(sq=1 - .06 * d, lean=.12 * s, turn=.18 * s, hop=.14 * max(0, -d), arms=.55 + .45 * s, arm2=.55 - .45 * s, step=s, tilt=-.1 * s, suit=suit, open_=.7 if i % 8 < 4 else 0, shut=1 if i in (6, 7) else 0)
# the hamster: 0 arrives, 1 blinks, 2 looks round, 3-4 with a hat, 5 hat gone, 6 in the pan, 7 looks down, 8 at you, 9 at you and sweats, 10 nods at the keyboard, 11 looks up as it helps
ACTS = [dict(arms=.2, smile=.7), dict(arms=.2, shut=1, smile=.7), dict(arms=.1, look=-.8, tilt=.06), dict(hat=1, arms=.9, arm2=.15, open_=.7, lean=-.05), dict(hat=1, arms=.95, arm2=.15, shut=1, smile=.9, lean=.05), dict(arms=.25, wide=.5, smile=-.4), dict(pan=1, arms=.15, smile=.5, flame=1), dict(pan=1, arms=.1, look=.5, tilt=.2, smile=-.4, flame=2), dict(pan=1, arms=.3, wide=1, smile=-.6, flame=3), dict(pan=1, arms=.35, wide=1, open_=.6, sweat=1, flame=4), dict(pan=1, arms=.95, arm2=.1, wide=.7, open_=1, sweat=1.6, flame=5, lean=-.06), dict(pan=1, arms=.8, wide=1, open_=1, sweat=2, flame=6, sq=1.06, lean=.05), dict(pan=1, arms=.95, arm2=.95, wide=1, open_=1, sweat=1, flame=7, sq=1.08, lean=-.05), dict(suit=1, arms=.1, wide=.6, look=.3), dict(suit=1, arms=.1, look=-.4, tilt=.1), dict(suit=1, arms=1, shut=1, open_=1, sq=1.05)]
def ham_acts(i, n): hamster(**ACTS[i])
def panda(i, n): hamster(**dance(i, 1))
VIEW = [0, 1]   # how much higher the camera is, and how wide it sees
def view(d, i): return [.32, .74] if d == 'hamster' and 6 <= i <= 12 else dict(carp=[0, .82], beetle=[0, .84], butterfly=[.25, .82], carpet=[0, .92], unicorn=[0, .94]).get(d, [0, 1])
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True); MATS.clear(); global C, D; C = bpy.context; D = bpy.data
def stage():
    s = C.scene; s.render.engine = 'CYCLES'; s.cycles.samples = SPP; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = SIZE
    if os.environ.get('GPU'):
        s.cycles.device = 'GPU'; q = C.preferences.addons['cycles'].preferences; q.compute_device_type = 'METAL'; q.get_devices(); [setattr(x, 'use', True) for x in q.devices]; s.cycles.denoising_use_gpu = True
    s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.compression = 15
    c = D.cameras.new('c'); c.lens = 85; o = D.objects.new('c', c); C.collection.objects.link(o); o.location = (0, -8.6, 1.55); o.rotation_euler = (math.radians(86.6), 0, 0); c.sensor_width = 30; s.camera = o; o.location.z += VIEW[0]; c.lens *= VIEW[1]
    def area(at, size, power, col='#ffffff'):
        l = D.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = lin(col)[:3]; a = D.objects.new('a', l); C.collection.objects.link(a); a.location = at; a.rotation_euler = (Vector((0, 0, 1)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    area((-3.2, -4.2, 4.6), 2.6, 420, '#fff3e2'); area((4.2, -3.2, 1.6), 3.5, 90, '#dfe8ff'); area((2.6, 3.2, 4.2), 2.2, 420, '#ffffff'); area((-3.4, 2.6, 2.2), 2, 160, '#ffe0ee')
    w = D.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links; b = n['Background']; t = n.new('ShaderNodeTexSky') if False else None
    # what shiny things see: a bright room
    c = n.new('ShaderNodeTexCoord'); v = n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 5; r = n.new('ShaderNodeValToRGB'); e = r.color_ramp; e.interpolation = 'CONSTANT'
    for i, h in enumerate(['#ffffff', '#b9bfc8', '#f4f1ea', '#ffffff', '#8b929e', '#e9f2fa']):
        k = e.elements[0] if i == 0 else e.elements.new(i / 6); k.color = lin(h)
    e.elements.remove(e.elements[-1])
    p = n.new('ShaderNodeLightPath'); mix = n.new('ShaderNodeMixRGB'); mix.inputs[1].default_value = (.5, .5, .55, 1); l.new(c.outputs['Generated'], v.inputs['Vector']); l.new(v.outputs['Color'], r.inputs['Fac']); l.new(p.outputs['Is Glossy Ray'], mix.inputs[0]); l.new(r.outputs['Color'], mix.inputs[2]); l.new(mix.outputs[0], b.inputs['Color']); b.inputs['Strength'].default_value = .75

MAKE = {k: (globals()[k], n) for k, n in dict(pea=8, pear=8, pearl=8, car=8, carp=12, carpet=12, pin=8, pine=8, pineapple=8, bee=8, beet=8, beetle=8, corn=8, unicorn=12, sign=8, butter=8, butterfly=12, ham=8, panda=16, endive=8).items()}; MAKE['hamster'] = (ham_acts, len(ACTS))
for job in sys.argv[4:]:
    d, f = job.split(':'); fn, n = MAKE[d]; f = range(n) if f == 'all' else [int(x) for x in f.split(',')]
    for i in f:
        path = f'{OUT}/{d}{i:02d}.png'
        if os.path.exists(path): continue
        VIEW[:] = view(d, i); clear(); stage(); fn(i, n); C.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
