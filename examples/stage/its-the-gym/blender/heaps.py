# Draws the pictures that lie under the glass. python heaps.py OUT WHICH SIZE SAMPLES
import bpy, sys, math, random
from mathutils import Vector, Euler, noise
OUT, WHICH, SIZE, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
R = random.Random(sum(map(ord, WHICH)) + 5)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene

def lin(h): h = h.lstrip('#'); return tuple((int(h[i:i+2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
def mat(name, col, rough=.4, metal=0, coat=0, sss=0, col2=None, scale=6, lo=.45, hi=.6, bump=0, bscale=30):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (.1, .06, .03)
    c = n.nodes.new('ShaderNodeTexCoord')
    if col2:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 5; r = n.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi; r.color_ramp.elements[0].color = lin(col); r.color_ramp.elements[1].color = lin(col2)
        n.links.new(c.outputs['Object'], t.inputs['Vector']); n.links.new(t.outputs['Fac'], r.inputs['Fac']); n.links.new(r.outputs['Color'], b.inputs['Base Color'])
    if bump:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 6; k = n.nodes.new('ShaderNodeBump'); k.inputs['Strength'].default_value = bump; k.inputs['Distance'].default_value = .03
        n.links.new(c.outputs['Object'], t.inputs['Vector']); n.links.new(t.outputs['Fac'], k.inputs['Height']); n.links.new(k.outputs['Normal'], b.inputs['Normal'])
    return m
def mesh(name, verts, faces, mats, which=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata(verts, [], faces); [m.materials.append(x) for x in mats]
    for i, p in enumerate(m.polygons): p.use_smooth = smooth; p.material_index = which[i] if which else 0
    m.update(); return m
def put(m, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    o = bpy.data.objects.new(m.name, m); S.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; o.scale = (s,) * 3 if isinstance(s, (int, float)) else s; return o
def ball(f, mats, seg=48, ring=28, which=None):
    """A sphere pushed about by f(unit vector) -> vector."""
    v = [f(Vector((0, 0, 1)))]
    for i in range(1, ring):
        a = math.pi * i / ring; v += [f(Vector((math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)))) for b in (2 * math.pi * j / seg for j in range(seg))]
    v.append(f(Vector((0, 0, -1)))); q = lambda i, j: 1 + (i - 1) * seg + j % seg; fs = []
    fs += [(0, q(1, j), q(1, j + 1)) for j in range(seg)]
    fs += [(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)) for i in range(1, ring - 1) for j in range(seg)]
    fs += [(len(v) - 1, q(ring - 1, j + 1), q(ring - 1, j)) for j in range(seg)]
    w = None
    if which: w = [which(sum((Vector(v[i]) for i in f_), Vector()) / len(f_)) for f_ in fs]
    return mesh('ball', v, fs, mats, w)
def lathe(profile, mats, seg=96, which=None):
    v = [(r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg), z) for r, z in profile for j in range(seg)]; n = len(profile)
    fs = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    return mesh('lathe', v, fs, mats, [which(i) for i in range(n - 1) for j in range(seg)] if which else None)
def heap(kinds, step, layers, tilt=9, s=(.9, 1.1), lift=.5, gap=0):
    n = int(6.6 / step)
    for l in range(layers):
        for i in range(-n // 2 - 1, n // 2 + 2):
            for j in range(-n // 2 - 1, n // 2 + 2):
                if R.random() < gap: continue
                x = (i + (j % 2) * .5 + (l % 2) * .5 + R.uniform(-.28, .28)) * step; y = (j * .87 + (l % 2) * .4 + R.uniform(-.28, .28)) * step
                put(R.choice(kinds), (x, y, l * step * lift + R.uniform(0, .25) * step), (R.uniform(-tilt, tilt), R.uniform(-tilt, tilt), R.uniform(0, 6.3)), R.uniform(*s))
def ground(m, z=-.2): put(mesh('g', [(-9, -9, z), (9, -9, z), (9, 9, z), (-9, 9, z)], [(0, 1, 2, 3)], [m]))
def light(loc, size, power, col=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
def sky(c, k): b = W.node_tree.nodes['Background']; b.inputs[0].default_value = lin(c); b.inputs[1].default_value = k
sky('#dfe8ff', .35); view = 4.6

if WHICH == 'popcorn':
    ms = [mat('pop', '#fff3cf', .75, sss=.25, col2='#f4b72e', scale=2.6, lo=.5, hi=.74, bump=.25, bscale=9)]
    kinds = []
    for k in range(7):
        lob = [(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(), R.uniform(.55, 1)) for _ in range(12)]
        def f(d, lob=lob, k=k):
            r = .2 + sum(a * math.exp(-(1 - d.dot(c)) * 17) for c, a in lob) * .4; return d * r * (1 + .14 * noise.noise(d * 5 + Vector((k, 0, 0))))
        kinds.append(ball(f, ms, 72, 44))
    ground(mat('g', '#7a1010')); heap(kinds, .74, 2, 3.1, lift=.4); light((-4, 3, 3.4), 1.2, 420, (1, .93, .8)); light((4, -2, 3), 2, 120, (1, .7, .5))
if WHICH == 'coffee':
    ms = [mat('c', '#4a2411', .32, coat=.25, col2='#2a1208', scale=5, bump=.12, bscale=25), mat('in', '#8a5a34', .8)]
    def f(d):
        x, y, z = d.x * .5, d.y * .36, d.z * .24
        if z > 0: z *= .32; g = math.exp(-((y - .035 * math.sin(x * 7)) / .035) ** 2); z -= .1 * g * (1 - (abs(x) / .5) ** 6)
        return Vector((x, y, z))
    b = ball(f, ms, 90, 60, lambda c: int(c.z > -.2 and c.z < .012 and abs(c.y - .035 * math.sin(c.x * 7)) < .03 and abs(c.x) < .42))
    ground(mat('g', '#160a05')); heap([b], .62, 3, 1.0); light((-3, 3, 4.5), 1.6, 520, (1, .9, .78)); light((4, 1, 3), 2, 200, (1, .75, .55)); view = 4.4
if WHICH == 'pills':
    pal = [('#e8203a', '#fff6ea'), ('#0f8f8a', '#ffd23c'), ('#2743c9', '#ff7fb0'), ('#ff7a1a', '#fff6ea')]; kinds = []
    for a, b in pal:
        m = [mat(a, a, .12, coat=1), mat(b, b, .12, coat=1)]; r = .23; p = [(max(.001, r * math.sin(t)), -.3 - r * math.cos(t)) for t in (i / 14 * math.pi / 2 for i in range(15))] + [(r, .02), (r * 1.06, .02), (r * 1.06, .3)] + [(max(.001, r * 1.06 * math.cos(t)), .3 + r * 1.06 * math.sin(t)) for t in (i / 14 * math.pi / 2 for i in range(1, 15))]
        kinds.append(lathe(p, m, 64, lambda i: int(i > 15)))
    tm = mat('t', '#fff6ea', .5); kinds.append(lathe([(.001, -.1), (.24, -.1), (.29, -.05), (.29, .05), (.24, .1), (.03, .1), (.02, .07), (.001, .07)], [tm]))
    ground(mat('g', '#0d5c5a')); n = 0
    for l in range(3):
        for i in range(-6, 7):
            for j in range(-8, 9):
                put(R.choice(kinds[:4] * 2 + kinds[4:]), ((i + (j % 2) * .5 + R.uniform(-.25, .25)) * .74, (j + R.uniform(-.2, .2)) * .52, l * .3 + R.uniform(0, .12)), (math.pi / 2 + R.uniform(-.35, .35), 0, R.uniform(0, 6.3)))
    light((-3, 3, 5), 1.6, 480); light((4, -1, 3), 2, 170, (.8, .9, 1)); view = 4.4
if WHICH == 'kibble':
    def fish(x):  # half height of a fish along its length
        return .24 * math.sqrt(max(0, 1 - ((x - .1) / .42) ** 2)) if x > -.24 else .06 + (-.24 - x) * .95
    xs = [-.46 + .98 * i / 40 for i in range(41)]; kinds = []
    for a, b in [('#c4581c', '#8a3210'), ('#e39a2f', '#b86a16'), ('#7f9a2c', '#52701a')]:
        m = mat(a, a, .8, col2=b, scale=7, bump=.5, bscale=26); ol = [(x, fish(x)) for x in xs] + [(x, -fish(x)) for x in reversed(xs)]; n = len(ol); v = []; fs = []
        for z, k in ((-.13, .8), (-.09, 1), (.09, 1), (.13, .8)): v += [(x * (.5 + k / 2), y * k, z) for x, y in ol]
        for l in range(3): fs += [(l * n + i, l * n + (i + 1) % n, (l + 1) * n + (i + 1) % n, (l + 1) * n + i) for i in range(n)]
        fs += [tuple(range(3 * n, 4 * n)), tuple(reversed(range(n)))]; kinds.append(mesh('fish', v, fs, [m]))
    ground(mat('g', '#5b1a6b')); heap(kinds, .72, 2, .4, (.95, 1.1), .35, .12); light((-3, 3, 4), 1.4, 420, (1, .93, .84)); light((4, 1, 3), 2, 150, (.9, .8, 1)); view = 4.3
if WHICH == 'candy':
    kinds = []
    for a in ['#ff2f6d', '#19b5ff', '#7bd321', '#ffb000', '#8d3cf0']:
        w = mat('w', '#fffaf2', .1, coat=1); c = mat(a, a, .1, coat=1)
        def f(d): r = math.hypot(d.x, d.y); k = 1 / (abs(d.x) ** 3 + abs(d.y) ** 3 + abs(d.z) ** 3 * 1) ** (1 / 3); return Vector((d.x * .36 * k, d.y * .36 * k, d.z * .2 * k))
        kinds.append(ball(f, [w, c], 420, 90, lambda q: int((math.atan2(q.y, q.x) + 2.6 * math.hypot(q.x, q.y) / .36 * .8) / (2 * math.pi) * 7 % 1 < .5)))
    ground(mat('g', '#3a1060')); heap(kinds, .74, 2, .35, (.95, 1.08), .4); light((-3, 3, 4.5), 1.8, 420); light((4, -1, 3), 2, 160, (1, .8, .95)); view = 4.6
if WHICH == 'coins':
    g = mat('gold', '#f0b13a', .22, 1, bump=.05, bscale=40); p = [(.001, .05), (.38, .05), (.4, .085), (.46, .085), (.47, .07), (.47, -.07), (.46, -.085), (.001, -.085)]; c = lathe(p, [g], 140)
    for i, q in enumerate(c.vertices):
        r = math.hypot(q.co.x, q.co.y)
        if r > .465: k = 1 - .018 * (i % 2); q.co.x *= k; q.co.y *= k
    # On each coin the same arrow that goes round and comes back.
    def ring(r0, r1, a0, a1, z, n=60): v = []; [v.extend([(r * math.cos(a), r * math.sin(a), h) for r, h in ((r0, .04), (r0 + .012, z), (r1 - .012, z), (r1, .04))]) for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))]; return v, [(i * 4 + k, (i + 1) * 4 + k, (i + 1) * 4 + k + 1, i * 4 + k + 1) for i in range(n) for k in range(3)] + [(0, 1, 2, 3), (n * 4 + 3, n * 4 + 2, n * 4 + 1, n * 4)]
    v, f = ring(.17, .27, .5, 5.6, .1); a = mesh('a', v, f, [g], smooth=False); t = [(.12, 0), (.31, 0), (.215, .16)]; h = mesh('h', [(x, y, .04) for x, y in t] + [(x, y, .088) for x, y in t], [(3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], [g], smooth=False)
    ground(mat('g', '#070d24', .95), -.12); spots = []
    while len(spots) < 46:
        q = (R.uniform(-3.2, 3.2), R.uniform(-3.2, 3.2))
        if all(math.dist(q, o) > .72 for o in spots) and not (.1 < math.hypot(q[0] - .2, q[1]) < .5): spots.append(q)
    for x, y in spots:
        z = R.uniform(0, 1); r = (R.uniform(-.3, .3), R.uniform(-.3, .3), R.uniform(0, 6.3)); k = R.uniform(.62, .8)
        for m in (c, a, h): put(m, (x, y, z * .3), r, k)
    sky('#6f8cff', .25); light((-3, 3, 4), 3.4, 420, (1, .93, .8)); light((3, -3, 3), 2, 160, (.45, .6, 1)); view = 5
if WHICH == 'gym':
    # A dumbbell that nobody has touched for a long time. Only its right half is used: the mirrors make it whole.
    y0 = .55; rub = mat('rub', '#f2b705', .55, col2='#dda000', scale=3, bump=.12, bscale=60); steel = mat('steel', '#c9ced6', .28, 1, bump=.05, bscale=50); dust = None
    def cyl(p, m, seg=96, tw=0): return lathe(p, [m], seg)
    # head: eight flat sides with soft corners
    def prof(r, a): k = math.pi / 4; x = (a + k / 2) % k - k / 2; return r * min(1 / math.cos(x), 1.045)
    zs = [(.0, .001), (.0, .5), (.03, .72), (.07, .78), (.5, .78), (.54, .74), (.56, .56), (.52, .52), (.52, .3), (.55, .27), (.55, .001)]; seg = 128
    for sx in (1, -1):
        v = [(sx * (1.02 + z), prof(r, 2 * math.pi * j / seg + .3927) * math.cos(2 * math.pi * j / seg), prof(r, 2 * math.pi * j / seg + .3927) * math.sin(2 * math.pi * j / seg)) for z, r in zs for j in range(seg)]
        f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j)[::sx] for i in range(len(zs) - 1) for j in range(seg)]
        o = put(mesh('head', v, f, [rub]), (0, y0, .72)); b = o.modifiers.new('b', 'BEVEL'); b.width = .02; b.segments = 3
        put(cyl([(.001, 0), (.27, 0), (.27, .09), (.2, .13), (.001, .13)], steel), (sx * 1.02, y0, .72), (0, -sx * math.pi / 2, 0))
    # grip with a knurl, thicker in the middle
    n, m_ = 420, 200; v = []; f = []
    for i in range(n + 1):
        x = -.95 + 1.9 * i / n; r = .15 + .035 * (1 - (x / .95) ** 2)
        for j in range(m_):
            a = 2 * math.pi * j / m_; k = abs(math.sin(a * 14 + x * 34)) * abs(math.sin(a * 14 - x * 34)) if abs(x) < .84 else .3; q = r + .016 * k; v.append((x, q * math.cos(a), q * math.sin(a)))
    f = [(i * m_ + j, (i + 1) * m_ + j, (i + 1) * m_ + (j + 1) % m_, i * m_ + (j + 1) % m_) for i in range(n) for j in range(m_)]; put(mesh('grip', v, f, [steel]), (0, y0, .72))
    # the spider's web, from head to head over the grip and out to the floor, with dew on it
    silk = mat('silk', '#ffffff', .3); b = silk.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = .35
    dew = mat('dew', '#ffffff', .02); dew.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 1; dew.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.33
    cv = bpy.data.curves.new('web', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .0034; cv.materials.append(silk); drop = ball(lambda d: d * 1, [dew], 12, 8)
    def line(ps, k=1):
        s = cv.splines.new('POLY'); s.points.add(len(ps) - 1)
        for p, q in zip(s.points, ps): p.co = (*q, 1); p.radius = k
    hub = Vector((0, y0 - .02, 1.5)); far = []
    for i in range(16):
        a = math.pi * 2 * (i + .5) / 16; d = 1.18 + .1 * math.cos(2 * a) + .1 * abs(noise.noise(Vector((abs(math.cos(a)) * 2, math.sin(a) * 2, 1)))); far.append(Vector((math.cos(a) * d, y0 + math.sin(a) * d * 1.02, 1.5 + .06 * math.cos(2 * a)))); line([hub.lerp(far[-1], t / 8) for t in range(9)], .9)
    for ringn in range(2, 13):
        t = ringn / 13; ps = []
        for i in range(17):
            a, b_ = hub.lerp(far[i % 16], t), hub.lerp(far[(i + 1) % 16], t)
            for k in range(8): s = k / 8; q = a.lerp(b_, s); q = q.lerp(hub, .055 * 4 * s * (1 - s) * (1 + .3 * math.sin(i))); ps.append(q); (R.random() < .42) and put(drop, q - Vector((0, 0, .006)), (0, 0, 0), R.uniform(.008, .019))
        line(ps, .75)
    put(cv)
    ground(mat('floor', '#0b6f78', .9, col2='#0e8089', scale=1.5, bump=.6, bscale=70), 0)
    pal = [mat('f' + c, c, .9) for c in ('#f6efe0', '#ff5a4d', '#0a2d3a')]; chip = [mesh('chip', [(math.cos(a) * R.uniform(.6, 1.2), math.sin(a) * R.uniform(.6, 1.2), .15) for a in (k * 1.047 for k in range(6))], [tuple(range(6))], [p]) for p in pal for _ in range(3)]
    for _ in range(3600): put(R.choice(chip), (R.uniform(-3.4, 3.4), R.uniform(-3.4, 3.4), .002), (0, 0, R.uniform(0, 6)), R.uniform(.008, .034))
    light((-.6, 4, 5), 1.6, 520, (1, .95, .86)); light((3.5, -2, 3), 2, 150, (.7, .85, 1)); sky('#bfe6ff', .3); view = 4.7

if WHICH == 'flowers':
    kinds = []; mid = [mat('mid', '#f7b500', .8, col2='#c46a00', scale=30, bump=.8, bscale=40)]
    for a, b in (('#ff4f8b', '#d61f63'), ('#ff8a1f', '#f0501a'), ('#fff3e6', '#ffd9c7'), ('#c23bd6', '#8a1fa8')):
        m = [mat(a, a, .5, sss=.15, col2=b, scale=3, bump=.2, bscale=14)]; v = []; f = []
        for ring, (n, L, up) in enumerate(((13, .56, .02), (12, .46, .1), (10, .34, .17))):
            for k in range(n):
                q = 2 * math.pi * (k + ring * .5) / n + R.uniform(-.06, .06); base = len(v); tilt = up + R.uniform(-.02, .03)
                for i in range(11):
                    t = i / 10; w = .085 * (L / .5) * math.sin(math.pi * min(1, t * .86 + .1)) ** .7 * 1.25
                    for j in range(5): y = (j - 2) / 2; r = .1 + L * t; z = tilt + .16 * t * (1 - t) * 2 + .05 * y * y - .1 * t * t + .012 * math.cos(y * 6); v.append((r * math.cos(q) - y * w * math.sin(q), r * math.sin(q) + y * w * math.cos(q), z))
                f += [(base + i * 5 + j, base + (i + 1) * 5 + j, base + (i + 1) * 5 + j + 1, base + i * 5 + j + 1) for i in range(10) for j in range(4)]
        kinds.append((mesh('petals', v, f, m), ball(lambda d: Vector((d.x * .15, d.y * .15, d.z * .08 + .2)), mid, 32, 20)))
    ground(mat('g', '#0d3b22', .9)); n = 6
    for i in range(-n, n + 1):
        for j in range(-n, n + 1):
            loc = ((i + (j % 2) * .5 + R.uniform(-.12, .12)) * .92, (j * .87 + R.uniform(-.12, .12)) * .92, R.uniform(0, .25)); rot = (R.uniform(-.25, .25), R.uniform(-.25, .25), R.uniform(0, 6)); k = R.uniform(.85, 1.08)
            for m in R.choice(kinds): put(m, loc, rot, k)
    light((-3, 3, 4), 1.4, 420, (1, .95, .88)); light((4, -1, 3), 2, 110, (.8, .85, 1)); view = 4.2
if WHICH == 'eggs':
    kinds = [ball(lambda d: Vector((d.x * .4 * (1 - .16 * d.z), d.y * .4 * (1 - .16 * d.z), d.z * .52)), [mat(a, a, .45, sss=.1, col2=b, scale=16, lo=.62, hi=.68)], 64, 40) for a, b in (('#f3e3cf', '#b98a5c'), ('#d99a6c', '#8f5231'), ('#a9d3cf', '#4d7f86'), ('#fbf6ee', '#e8d9c2'))]
    ground(mat('g', '#1d3f6e', .9)); heap(kinds, .86, 2, 1.2, (.95, 1.05), .4); light((-3, 3, 4), 1.6, 420, (1, .95, .88)); light((4, -1, 3), 2, 120, (.7, .85, 1)); view = 4.3
if WHICH.startswith('spider'):
    # Six steps of its walk, seen from above, head up, with nothing behind it.
    k = int(WHICH[6:]) / 6; fur = mat('fur', '#2b1a16', .7, col2='#5b3626', scale=8, bump=.6, bscale=40); eye = mat('eye', '#050505', .05, coat=1)
    put(ball(lambda d: Vector((d.x * .3, d.y * .38 * (1 - .12 * d.y), d.z * .28)), [fur]), (0, -.38, .3)); put(ball(lambda d: Vector((d.x * .2, d.y * .22, d.z * .17)), [fur]), (0, .1, .26))
    for x in (-.09, -.032, .032, .09): put(ball(lambda d: d * .03, [eye], 16, 10), (x, .27 - abs(x) * .3, .36))
    cv = bpy.data.curves.new('legs', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .03; cv.materials.append(fur)
    for side in (1, -1):
        for i, a in enumerate((1.05, .42, -.25, -.95)):
            ph = (k + ((i + (side < 0)) % 2) * .5) % 1; sw = (.5 - ph / .6 if ph < .6 else -.5 + (ph - .6) / .4) * .34; a += sw; d = Vector((side * math.cos(a), math.sin(a), 0)); o = Vector((side * .13, .1 + .05 * (1.5 - i), .26)); L = (1.0, .84, .8, 1.05)[i]
            s = cv.splines.new('POLY'); pts = [o, o + d * L * .42 + Vector((0, 0, .34)), o + d * L * .78 + Vector((0, 0, .1)), o + d * L * 1.02 + Vector((0, .05, -.24))]; s.points.add(3)
            for p, q, w in zip(s.points, pts, (1, .95, .65, .3)): p.co = (*q, 1); p.radius = w
    put(cv); S.render.film_transparent = True; light((-2, 3, 5), 1.5, 260); light((3, -1, 3), 2, 90, (.7, .85, 1)); view = 2.4

cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); S.camera = co; cam.lens = 85; cam.sensor_width = 36; dist = view * 85 / 36; co.location = (0, 0, dist)
r = S.render; r.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 7; r.resolution_x = r.resolution_y = SIZE; r.image_settings.file_format = 'PNG'; r.filepath = OUT; S.view_settings.view_transform = 'Khronos PBR Neutral'
bpy.ops.render.render(write_still=True)
