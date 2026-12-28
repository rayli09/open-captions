"""What the shops sell, modelled and photographed.  python goods.py OUTDIR SIZE SAMPLES thing:frame[,frame]|all ...
A thing is a function of a pose: squash, lean, arms, lids, mouth, look. Frames 0-15 are its dance, 16 and up its acting."""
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

FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'fonts', 'anton.ttf')
def sock(p, s=-1):       # s: where the toes point. -1 is a left one
    a, b, c = '#fff4e0', '#2456d6', '#ffc52e'; g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn'], x=-s * .22); k = mat('sockline', b, .8)
    balls = [ball(mat('w', a), (0, 0, .5 + .1 * i), (.43, .36, .3)) for i in range(15)] + [ball(mat('w', a), (s * .1 * i, -.02 - .012 * i, .38 - .008 * i), (.38, .38, .33 - .006 * i)) for i in range(9)]
    o = melt(balls, mat('w', a), .028, 8); o.data.name = 'sock'
    def colour(x, y, z):
        if x * s > .72 or (x * s < -.12 and z < .62): return c
        if z > 1.86: return b
        return b if z > .78 and (z - .78) % .36 > .2 else a
    o = paint(o, 'sock%d' % s, colour, ribs=7); o.parent = g
    lathe([(.40, 1.9), (.47, 1.88), (.49, 1.96), (.49, 2.1), (.46, 2.17), (.41, 2.17), (.36, 2.1), (.34, 1.9), (0, 1.86)], mat('cuff', b, .85, sheen=.6, bump=.3), g).scale = (1, .86, 1)
    for q in (-1, 1): eye((q * .165, -.34, 1.5), .155 * p.get('big', 1), mat('socklid', b, .8), p['lid'], p['look'], p['low'], g)
    mouth((0, -.40, 1.2), .13, p['smile'], g, p['open'], .024)
    if p.get('blush'): [ball(mat('blush', '#ff7f9d', .8), (q * .28, -.33, 1.27), (.075, .03, .05), 24, rot=(0, 0, q * .6), parent=g) for q in (-1, 1)]
    u, v = p['arms'], p.get('arm2', p['arms']); arm(k, (.38, -.06, 1.12), (.74 - .05 * u, -.22, .8 + .9 * u), (.14, -.05, -.06), .055, g); arm(k, (-.38, -.06, 1.12), (-.74 + .05 * v, -.22, .8 + .9 * v), (-.14, -.05, -.06), .055, g)
def hole(p):             # a doughnut: the hole is what is sold, and it does the talking
    d = mat('dough', '#e3a55c', .75, bump=.2, scale=20, sss=.1); m = mat('glaze', '#ff6fa5', .25, coat=.8); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn']); r = random.Random(5); e = D.objects.new('ring', None); C.collection.objects.link(e); e.parent = g; e.location = (0, 0, 1.2); e.rotation_euler = (math.pi / 2, 0, 0); o_ = p['open']
    R = .62 + .05 * o_
    for mm, rr, z in ((d, .33, -.06), (m, .335, .05)):
        bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=rr, major_segments=96, minor_segments=40); o = C.object; smooth(o); o.data.materials.append(mm); o.parent = e; o.location = (0, 0, z)
        if mm is m:
            for v in o.data.vertices:
                x, y, q = v.co; a = math.atan2(y, x); f = math.hypot(x, y); 
                if q < .02 + .06 * math.sin(a * 7) + .04 * math.sin(a * 11 + 1): v.co = (x / f * (R + (f - R) * .9), y / f * (R + (f - R) * .9), min(q, -.0) * .3 - .02)
    for i in range(70):
        a = r.uniform(0, math.tau); b = r.uniform(-1.0, 1.0); x = R + .345 * math.sin(b); q = Vector((x * math.cos(a), x * math.sin(a), .05 + .345 * math.cos(b)))
        if abs(q.x) < .52 and q.y > .22: continue
        t = r.uniform(0, 3.14); w = Vector((math.cos(t), math.sin(t), 0)) * .045; tube(mat('sp%d' % (i % 4), ('#ffe14a', '#ffffff', '#3fd0c9', '#7a4fd0')[i % 4], .4, coat=.4), [tuple(q - w), tuple(q + w)], .017, e)
    for q in (-1, 1): eye((q * .22, -.36, 1.9), .175, m, p['lid'], p['look'], p['low'], g)
    k = mat('armh', '#d18f45', .7); u, v = p['arms'], p.get('arm2', p['arms']); arm(k, (.88, -.06, 1.05), (1.2, -.2, .72 + 1.0 * u), (.14, -.05, -.08), .06, g); arm(k, (-.88, -.06, 1.05), (-1.2, -.2, .72 + 1.0 * v), (-.14, -.05, -.08), .06, g); legs(k, .26, .42, p['step'], .07, parent=g)
def jar(p):              # nothing is in it
    g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn']); m = mat('glass', '#d9fff4', .02, coat=0); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.35
    lathe([(0, .16), (.56, .16), (.68, .26), (.70, .5), (.70, 1.35), (.62, 1.56), (.5, 1.66), (.5, 1.76), (.45, 1.76), (.45, 1.64), (.57, 1.53), (.645, 1.33), (.645, .5), (.62, .3), (.5, .23), (0, .23)], m, g)
    z = 1.66 + p.get('lift', 0); lathe([(0, z + .3), (.5, z + .3), (.56, z + .27), (.58, z + .2), (.58, z), (.52, z), (.52, z + .2), (0, z + .2)], mat('lid', '#ffb51f', .3, metal=.0, coat=.7), g)
    paper = mat('label', '#fff8ea', .8); n = 40; vs = [(.712 * math.sin(t), -.712 * math.cos(t), h) for h in (.34, .8) for t in [-.92 + 1.84 * i / n for i in range(n + 1)]]; e = D.meshes.new('lb'); e.from_pydata(vs, [], [(i, i + 1, i + n + 2, i + n + 1) for i in range(n)]); o = D.objects.new('lb', e); C.collection.objects.link(o); smooth(o); e.materials.append(paper); o.parent = g
    t = words('SILENCE', INK(), (0, -.7145, .61), .225, FONT, g); t.data.size = .22; w = words('340 g', INK(), (0, -.7145, .43), .12, FONT, g)
    for q in (-1, 1): eye((q * .2, -.66, 1.26), .16, mat('jl', '#8fdcc6', .6), p['lid'], p['look'], p['low'], g)
    mouth((0, -.725, 1.0), .09, p['smile'], g, p['open'], .024); k = mat('jarm', '#ffb51f', .5, coat=.3); h = p.get('shh', 0)
    arm(k, (.68, -.1, .95), (.98 - .88 * h, -.3 - .56 * h, .62 + .28 * h + .2 * p['arms'] * (1 - h)), (.2, -.1, -.16), .055, g); arm(k, (-.68, -.1, .95), (-.98, -.2, .62 + .3 * p['arms']), (-.14, -.05, -.08), .055, g)
    if h > .6: tube(k, [(.09, -.88, .92), (.03, -.89, 1.0), (.0, -.88, 1.08)], .042, g)
    legs(k, .26, .25, p['step'], .07, parent=g)
def dog(p):              # it sells sticks
    f = mat('fur', '#d98a3d', .85, sheen=.7, bump=.35, scale=45); c = mat('furc', '#fff0d8', .85, sheen=.7, bump=.35, scale=45); d = mat('furd', '#8a4a1e', .85, sheen=.6, bump=.35, scale=45); g = group(p['sq'], p['lean'], z=p.get('hop', 0)); t = p['step']
    tube(f, [(.42, .2, .5), (.78, .22, .7), (.95 + .16 * t, .2, 1.08), (.9 + .34 * t, .16, 1.36)], .085, g, [1, 1, .9, .7]); o = melt([ball(f, (0, .05, .62), (.55, .48, .56)), ball(f, (0, 0, .95), (.42, .38, .42)), ball(f, (-.42, -.1, .3), (.24, .34, .26)), ball(f, (.42, -.1, .3), (.24, .34, .26))], f, .035, 8); o.parent = g
    ball(c, (0, -.3, .72), (.3, .2, .38), parent=g)
    for q in (-1, 1): tube(f, [(q * .22, -.34, .7), (q * .23, -.42, .4), (q * .23, -.46, .12)], .1, g); ball(c, (q * .23, -.52, .1), (.14, .19, .1), 28, parent=g); ball(c, (q * .5, -.42, .1), (.13, .19, .1), 28, parent=g)
    h = D.objects.new('h', None); C.collection.objects.link(h); h.parent = g; h.location = (0, -.12, 1.42); h.rotation_euler = (p.get('nod', 0), p.get('tilt', 0), p['turn'])
    o = melt([ball(f, (0, 0, .1), (.5, .44, .43)), ball(f, (0, -.1, -.08), (.42, .4, .3))], f, .035, 6); o.parent = h; ball(c, (0, -.42, -.12), (.27, .24, .19), parent=h); ball(INK(), (0, -.66, -.02), (.09, .06, .065), parent=h); tube(c, [(0, -.3, .5), (0, -.44, .28), (0, -.5, .05)], .06, h, [.5, 1, 1])
    for q in (-1, 1): tube(d, [(q * .34, 0, .4), (q * .56, -.05, .3), (q * .62, -.1, -.05 + .06 * t * q), (q * .56, -.12, -.22 + .1 * t * q)], .15, h, [.7, 1, 1.1, .7]); eye((q * .19, -.36, .19), .13, f, p['lid'], p['look'], p['low'], h)
    if p['open']: ball(mat('gum', '#5b1420', .5), (0, -.52, -.27), (.17, .1, .11), parent=h); ball(mat('tongue', '#e8606a', .5), (.04, -.6, -.36), (.09, .06, .13), parent=h)
    if p.get('stick', 1):
        w = mat('bark', '#7b5236', .9, bump=.9, scale=14); a = D.objects.new('s', None); C.collection.objects.link(a); a.parent = h; a.location = (0, -.6, -.26); a.rotation_euler = (0, .07, .06)
        tube(w, [(-1.02, 0, .03), (-.5, .02, -.04), (0, -.02, 0), (.5, .02, .05), (1.02, 0, 0)], .065, a, [.8, 1, 1.05, 1, .75]); tube(w, [(.5, 0, .05), (.66, -.03, .2), (.72, -.03, .34)], .035, a); ball(mat('leaf', '#4fae3c', .6), (.76, -.03, .43), (.06, .02, .12), 24, rot=(0, .4, 0), parent=a); tube(w, [(-.55, 0, 0), (-.66, -.02, -.14)], .035, a)
def monday(p):           # used, barely
    w = mat('pg', '#fffaf0', .8); r = mat('red', '#e5392f', .45, coat=.3); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn'])
    box(mat('pgs', '#e2d8c4', .9), (.03, .05, 1.02), (1.42, .22, 1.5), .04, g, (0, .03, 0)); box(w, (0, 0, 1.0), (1.42, .2, 1.52), .05, g); box(r, (0, -.02, 1.66), (1.46, .26, .42), .07, g); words('MONDAY', w, (0, -.16, 1.655), .3, FONT, g)
    for q in (-1, 1): tube(mat('steel', '#c9ced6', .25, metal=1), [(q * .42, -.13, 1.78), (q * .42, -.14, 1.98), (q * .42, .06, 2.0), (q * .42, .1, 1.8)], .035, g); eye((q * .24, -.1, 1.17), .185, w, p['lid'], p['look'], p['low'], g); tube(mat('bag', '#c9b7c9', .8), [(q * .24 + x * .15, -.14 - .02 * (1 - x * x), .95 - .03 * (1 - x * x)) for x in (-1, -.4, .4, 1)], .014, g)
    mouth((0, -.12, .7), .17, p['smile'], g, p['open']); b = mat('plaster', '#f1b98d', .7); e = box(b, (.5, -.12, .5), (.44, .03, .14), .014, g, (0, .6, 0)); box(mat('pad', '#d99b6c', .8), (.5, -.135, .5), (.15, .03, .13), .01, g, (0, .6, 0))
    k = r; h = p.get('sip', 0); arm(k, (.72, -.02, .95), (.72, -.6, .8 + .1 * h), (.3, -.1, -.1), .06, g); arm(k, (-.72, -.02, .95), (-.96, -.2, .6 + .5 * p['arms']), (-.14, -.05, -.06), .06, g)
    c = mat('cup', '#2456d6', .35, coat=.6); lathe([(0, .0), (.17, 0), (.19, .04), (.2, .36), (.17, .36), (.16, .3), (0, .3)], c, g).location = (.56, -.7, .66 + .1 * h); [tube(mat('steam', '#ffffff', 1), [(.52 + q * .08 + .03 * math.sin(i * 1.4 + p.get('ph', 0) + q), -.7, 1.1 + .07 * i + .1 * h) for i in range(5)], .012, g, [.3, 1, 1, .8, .2]) for q in (0, 1)]
    legs(r, .34, .32, p['step'], .075, parent=g)
def pigeon(p):           # bad advice
    a = mat('pg1', '#8d9bb5', .75, sheen=.5, bump=.3, scale=40); b = mat('pg2', '#5b6788', .75, sheen=.5, bump=.3); n = mat('neck', '#1f8f7a', .3, metal=.5, coat=.6, bump=.3); f = mat('foot', '#ff6b4a', .6); g = group(p['sq'], p['lean'], z=p.get('hop', 0), turn=p['turn']); t = p['step']
    o = melt([ball(a, (0, .05, .86), (.6, .56, .56)), ball(a, (0, .02, 1.18), (.42, .4, .42))], a, .035, 8); o.parent = g; ball(mat('belly', '#c4cddd', .8, sheen=.5, bump=.3), (0, -.24, .82), (.42, .34, .46), parent=g)
    h = D.objects.new('h', None); C.collection.objects.link(h); h.parent = g; h.location = (0, -.04 - p.get('peck', 0), 1.74); h.rotation_euler = (p.get('nod', 0), p.get('tilt', 0), 0)
    tube(n, [(0, .06, -.62), (0, .03, -.36), (0, 0, -.12)], .33, h, [1.12, 1, .9]); ball(a, (0, 0, .1), (.37, .35, .34), parent=h); tube(mat('beak', '#3a3f52', .4), [(0, -.3, .06), (0, -.46, .02), (0, -.6, -.07)], .085, h, [1.15, .85, .3]); ball(WHITE(), (0, -.36, .13), (.1, .07, .06), parent=h)
    if p['open']: tube(mat('beak', '#3a3f52', .4), [(0, -.28, -.04), (0, -.42, -.14 - .1 * p['open'])], .06, h, [1, .4])
    for q in (-1, 1): eye((q * .19, -.25, .2), .135, a, p['lid'], p['look'], p['low'], h)
    if p.get('tie', 1): m = mat('tie', '#ffc52e', .6, sheen=.3); ball(m, (0, -.45, 1.22), (.09, .07, .075), parent=g); o = tube(m, [(0, -.47, 1.16), (0, -.62, .9), (0, -.66, .62), (0, -.62, .5)], .1, g, [.55, .9, 1.25, .2]); o.scale = (1, .55, 1); o.location = (0, -.27, 0)
    u, v = p['arms'], p.get('arm2', 0)
    for q, k in ((1, u), (-1, v)):
        for i in range(4): j = i / 3; c = (q * .5, -.02, 1.12 - .05 * i); d = Vector((q * (.12 + .78 * k), -.12 - .1 * k, -.62 + k * (1.12 - .32 * i) + .12 * i)); tube(b if i % 2 else a, [c, tuple(Vector(c) + d * .55 + Vector((q * .1, -.02, .03))), tuple(Vector(c) + d)], .12, g, [1, 1, .55])
    for q in (-1, 1):
        l = max(0, t * q) * .13; tube(f, [(q * .22, -.05, .42), (q * .22, -.08, .08 + l)], .04, g); [tube(f, [(q * .22, -.08, .05 + l), (q * .22 + x, -.32 + abs(x) * .4, .035 + l)], .035, g, [1, .7]) for x in (-.12, 0, .12)]

BASE = dict(sq=1, lean=0, turn=0, lid=.12, low=0, look=(0, 0), smile=.5, open=0, arms=0, step=0)
def dance(d, i):         # 16 pictures, two beats: down on the beat, up between
    a = math.tau * i / 16; s = math.sin(a); down = math.cos(2 * a); p = dict(BASE, sq=1 - .055 * down, lean=.085 * s, turn=.14 * s, step=s, look=(.25 * s, .1), lid=.12 if i != 3 else 1)
    if d in ('left', 'right'): p.update(arms=.5 + .4 * s, arm2=.5 - .4 * s, smile=.7, hop=.07 * max(0, -down))
    if d == 'hole': p.update(open=.5 - .5 * down, arms=.8 + .2 * down, smile=.8, hop=.06 * max(0, -down))
    if d == 'jar': p.update(lid=.45 if i not in (3, 4) else 1, smile=.1, shh=1, lean=.03 * s, turn=.06 * s, sq=1 - .015 * down, step=0)
    if d == 'dog': p.update(tilt=.13 * s, lid=0 if i != 3 else 1, step=math.sin(2 * a), lean=.03 * s, look=(0, .15), hop=.05 * max(0, -down))
    if d == 'monday': p.update(lid=.55 if i != 3 else 1, smile=-.35, lean=.035 * s, turn=.06 * s, sq=1 - .02 * down, look=(.1 * s, -.1), ph=a, sip=.5 + .5 * s, step=0)
    if d == 'pigeon': p.update(peck=.12 * max(0, down), arms=.75 + .25 * down, tilt=.1 * s, open=.5 - .5 * math.cos(4 * a), lid=.3 if i != 3 else 1, lean=.04 * s, turn=-.12 + .05 * s)
    return p
# the socks when they meet: one alone, hears something, looks over, a big look, shy, close and happy
MEET = lambda s: [dict(look=(0, .3), lid=.45, smile=-.3, sq=.96), dict(look=(-s * 1, 0), lid=.05, smile=0), dict(look=(-s * 1, 0), lid=0, big=1.18, open=.45, smile=.1, sq=1.06, hop=.04), dict(look=(-s * .9, .2), lid=.35, smile=.7, blush=1, lean=s * .04), dict(lid=1, smile=.95, blush=1, lean=-s * .1), dict(lid=1, smile=.95, blush=1, lean=-s * .14, sq=.95), dict(look=(0, 0), lid=.05, smile=.9, blush=1, lean=-s * .08, open=.5)]
ACT = dict(left=MEET(-1), right=MEET(1), hole=[], jar=[], dog=[dict(stick=0, open=1, lid=0, tilt=.2, step=1)], monday=[], pigeon=[])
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
MAKE = dict(left=lambda p: sock(p, -1), right=lambda p: sock(p, 1), hole=hole, jar=jar, dog=dog, monday=monday, pigeon=pigeon)
for job in sys.argv[4:]:
    d, f = job.split(':'); f = range(16 + len(ACT[d])) if f == 'all' else [int(x) for x in f.split(',')]
    for i in f:
        path = f'{OUT}/{d}{i:02d}.png'
        if os.path.exists(path): continue
        clear(); stage(); C.scene.cycles.film_transparent_glass = True; p = dance(d, i) if i < 16 else dict(BASE, **ACT[d][i - 16]); MAKE[d](p); C.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
