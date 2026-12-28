"""An ostrich made of swept tubes, in 16 steps of one run, photographed in several ways.
  python bird.py OUT WIDTH PASS FIRST LAST        PASS: normal real wire bones facets"""
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
out, W, PASS, A, B = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
STEPS = 16; H = W * 9 // 10; COARSE = PASS == 'wire'
tau = 2 * math.pi
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))

def spline(P, n):
    P = np.array(P, float); P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); R = []
    for i in range(1, len(P) - 2):
        for t in np.linspace(0, 1, n, endpoint=False):
            a, b, c, d = P[i - 1:i + 3]; R.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(R + [P[-2]])

def tube(name, pts, mat, n=6, around=24, y=0, squash=None):
    """pts: x, z, half width across (y), half height, optional y"""
    if COARSE: n, around = (3 if name == 'spine' else 2), (16 if name == 'spine' else 8)
    P = spline([list(p) + [y] * (5 - len(p)) for p in pts], n); V, F = [], []
    if not COARSE:  # rounded ends, never an open pipe
        for end, into in ((0, 1), (-1, -2)):
            for w in (.72, .06):
                e = P[end].copy(); e[:2] += (P[end][:2] - P[into][:2]) / (np.linalg.norm(P[end][:2] - P[into][:2]) + 1e-9) * P[end][3] * (.45 if w > .5 else .35); e[2:4] *= w; P = np.vstack([e, P]) if end == 0 else np.vstack([P, e])
    m = len(P)
    T = np.gradient(P[:, :2], axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9
    for i, (x, z, ry, rz, yy) in enumerate(P):
        nx, nz = -T[i][1], T[i][0]
        for k in range(around):
            a = tau * k / around; c, s = math.cos(a), math.sin(a); V.append((x + nx * rz * c, yy + max(ry, .001) * s, z + nz * rz * c))
    for i in range(m - 1):
        for k in range(around): F.append((i * around + k, i * around + (k + 1) % around, (i + 1) * around + (k + 1) % around, (i + 1) * around + k))
    F += [tuple(range(around)), tuple((m - 1) * around + k for k in range(around))[::-1]]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(mat); return o

def leg(ph):
    """hip, knee, ankle, toes for one leg at phase ph"""
    ph %= 1; st = .36
    if ph < st: q = ph / st; fx, fz, pitch = .62 - 1.2 * q, .05 + .10 * ss(.75, 1, q), -.9 * ss(.7, 1, q)
    else:
        q = (ph - st) / (1 - st); e = ss(0, 1, q); fx = -.58 + 1.2 * e + .10 * math.sin(math.pi * q); fz = .10 + .62 * math.sin(math.pi * min(1, q * 1.05)) ** 1.1 * (1 - .42 * q); pitch = -.9 - .7 * math.sin(math.pi * min(1, q * 1.6)) * (q < .625) + 1.2 * ss(.35, .95, q)
    return fx, fz, pitch

def pose(i):
    f = i / STEPS; bob = .055 * math.cos(tau * 2 * (f - .06)); tilt = .035 * math.sin(tau * 2 * f); return f, bob, tilt

def body(i, fluffy):
    f, bob, tilt = pose(i); z0 = 1.30 + bob; sw = .075 * math.sin(tau * 2 * f + .8)
    # tail, rump, back, chest, neck, head, beak: one tube
    spine = [(-.86, .22, .05, .07), (-.72, .17, .15, .15), (-.50, .06, .29, .28), (-.20, .0, .35, .36), (.12, -.02, .33, .35), (.38, .02, .22, .25), (.52, .14, .115, .13), (.60, .32, .072, .078), (.62, .56, .055, .058), (.64 + sw * .5, .80, .049, .05), (.70 + sw, 1.0, .05, .052), (.78 + sw, 1.10, .082, .090), (.87 + sw, 1.115, .082, .082), (.96 + sw, 1.08, .062, .044), (1.08 + sw, 1.045, .042, .026), (1.14 + sw, 1.028, .014, .012)]
    return [(x * math.cos(tilt) - z * math.sin(tilt) * .4, z0 + z + x * tilt, a, b) for x, z, a, b in spine], z0, sw, tilt

def limbs(i, z0):
    f, _, _ = pose(i); R = []
    for side, y in ((0, -.17), (1, .17)):
        fx, fz, pitch = leg(f + side * .5); foot = np.array([fx + .02, fz + .06]); hip = np.array([-.04, z0 - .06])
        knee = hip + np.array([.20 + .10 * fx, -.20 + .05 * abs(fx)]); L1, L2 = .56, .60
        d = foot - knee; D = np.linalg.norm(d); m = min(D, (L1 + L2) * .995); 
        if D > m: foot = knee + d / D * m; D = m; d = foot - knee
        a = math.acos(max(-1, min(1, (L1 ** 2 + D * D - L2 ** 2) / (2 * L1 * D)))); base = math.atan2(d[1], d[0]); ankle = knee + L1 * np.array([math.cos(base - a), math.sin(base - a)])
        toe = foot + .21 * np.array([math.cos(pitch), math.sin(pitch)]); R.append((y, hip, knee, ankle, foot, toe, pitch))
    return R

def clear():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for m in list(bpy.data.meshes): bpy.data.meshes.remove(m)

def mat(name, rgb, rough=.7, emit=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    if emit == 'normal':
        g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeVectorTransform'); v.vector_type = 'NORMAL'; v.convert_from = 'WORLD'; v.convert_to = 'CAMERA'; t.links.new(g.outputs['Normal'], v.inputs[0])
        u = t.nodes.new('ShaderNodeVectorMath'); u.operation = 'MULTIPLY_ADD'; u.inputs[1].default_value = (.5, .5, -.5); u.inputs[2].default_value = (.5, .5, .5); t.links.new(v.outputs[0], u.inputs[0])
        e = t.nodes.new('ShaderNodeEmission'); t.links.new(u.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0])
    elif emit:
        e = t.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*emit, 1); t.links.new(e.outputs[0], t.nodes['Material Output'].inputs[0])
    return m

def feather(name, root, tip, width, m, bend=(0, 0, 0), n=10):
    root, tip, bend = map(np.array, (root, tip, bend)); d = tip - root; side = np.cross(d, (0, 1, .15)); side = side / (np.linalg.norm(side) + 1e-9); V, F = [], []
    for k in range(n + 1):
        t = k / n; c = root + d * t + bend * math.sin(math.pi * t) + np.array((0, 0, -.12)) * np.linalg.norm(d) * t * t; w = width * math.sin(math.pi * (.12 + .84 * t)) ** .7
        V += [c - side * w, c + np.array((0, -.012 if root[1] < 0 else .012, 0)), c + side * w]
    for k in range(n): F += [(3 * k, 3 * k + 1, 3 * k + 4, 3 * k + 3), (3 * k + 1, 3 * k + 2, 3 * k + 5, 3 * k + 4)]
    me = bpy.data.meshes.new(name); me.from_pydata(V, [], F); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth = True
    return o

def bird(i, M):
    sp, z0, sw, tilt = body(i, False); f, bob, _ = pose(i); obs = []
    o = tube('spine', sp, M['black'], 8, 32); obs.append(o)
    if M['black'] is not M['skin']:
        o.data.materials.append(M['skin']); o.data.materials.append(M['beak'])
        for p in o.data.polygons:
            r = (min(p.vertices) // (16 if COARSE else 32) - (0 if COARSE else 2)) / (3 if COARSE else 8); p.material_index = 0 if r < 6.3 else 1 if r < 12.7 else 2
    for y, hip, knee, ankle, foot, toe, pitch in limbs(i, z0):
        s = .8 if y > 0 else 1
        obs.append(tube('thigh', [(*(hip + (-.06, .02)), .10, .14), (*(hip * .45 + knee * .55), .125, .17), (*(knee + (ankle - knee) * .12), .105, .125), (*(knee * .5 + ankle * .5), .062, .068), (*(knee * .1 + ankle * .9), .036, .04), (*ankle, .042, .046)], M['skin'], 6, 24, y))
        obs.append(tube('knob', [(*(ankle + (0, .045)), .012, .012), (*(ankle + (0, .028)), .040, .040), (*(ankle - (0, .004)), .049, .052), (*(ankle - (0, .036)), .038, .038), (*(ankle - (0, .052)), .012, .012)], M['skin'], 5, 18, y))
        obs.append(tube('shank', [(*ankle, .040, .045), (*(ankle * .85 + foot * .15), .033, .035), (*(ankle * .4 + foot * .6), .027, .029), (*foot, .036, .036), (*(foot + (toe - foot) * .2), .034, .03)], M['skin'], 6, 20, y))
        n = np.array([-math.sin(pitch), math.cos(pitch)])
        obs.append(tube('toe', [(*(foot - (toe - foot) * .1), .03, .028), (*(foot * .6 + toe * .4 - n * .004), .042, .032), (*(foot * .25 + toe * .75 - n * .012), .038, .026), (*(toe - n * .02), .012, .01)], M['skin'], 6, 18, y - .01))
        obs.append(tube('toe2', [(*foot, .02, .024), (*(foot * .55 + toe * .45 - n * .012), .024, .02), (*(foot * .4 + toe * .6 - n * .022), .008, .008)], M['skin'], 6, 14, y + .055))
    fl = .5 + .5 * math.sin(tau * 2 * f + 2.1)
    for s in (-1, 1):
        yy = s * .33; r = np.random.RandomState(5 if s < 0 else 6)
        obs.append(tube('wing', [(.27, z0 + .06, .004, .03), (.14, z0 + .11, .055, .14), (-.12, z0 + .10 + .03 * fl, .075, .19), (-.36, z0 + .08 + .07 * fl, .05, .15), (-.52, z0 + .09 + .10 * fl, .02, .07)], M['black'], 6, 24, yy))
        for k in range(13):
            t = k / 12; root = (.10 - .55 * t, yy * 1.12, z0 + .0 + .10 * fl * t + .10 * t); tip = (root[0] - .24 - .16 * t - r.rand() * .06, yy * 1.18 + s * .04 * r.rand(), root[2] - .30 + .32 * t + .13 * fl + r.rand() * .05)
            obs.append(feather('plume', root, tip, .075, M['white'], (0, s * .03, .03)))
    r = np.random.RandomState(9)
    for k in range(15):
        a = (k / 14 - .5) * 2; base = sp[0]; obs.append(feather('tail', (base[0] + .16, a * .13, base[1] - .03), (base[0] - .24 - r.rand() * .08, a * .24, base[1] + .06 + .16 * (1 - abs(a)) + r.rand() * .08 + .04 * fl), .07, M['white'], (0, 0, .05)))
    hx, hz = sp[11][0], sp[11][1]; ahead = float(os.environ.get('LOOK', 0)) > 0; hx += .052 if ahead else 0
    for s in (-1, 1):
        for r_, m_, off in ((.046 if ahead else .036, M['eye'], .050 if ahead else .060), (.010, M['white'], .087 if ahead else .093)):
            if ahead and s > 0 and r_ < .02: continue
            me = bpy.data.meshes.new('eye'); import bmesh; b = bmesh.new(); bmesh.ops.create_uvsphere(b, u_segments=20, v_segments=12, radius=r_); b.to_mesh(me); b.free(); e = bpy.data.objects.new('eye', me); bpy.context.collection.objects.link(e); me.materials.append(m_); e.location = (hx + .035 + ((.022 if ahead else .008) if r_ < .02 else 0), s * off, hz + .018 + (.01 if r_ < .02 else 0)); obs.append(e)
    return obs, sp, z0

def fluff(o, m_index, count, length, group=None, rough=.02, seed=1, thick=.0035, droop=.0, out_=.012):
    """feathers: soft hairs that lie back along the bird"""
    if group:
        g = o.vertex_groups.new(name='f'); 
        for v in o.data.vertices: g.add([v.index], group(v), 'REPLACE')
    q = o.modifiers.new('h', 'PARTICLE_SYSTEM'); ps = q.particle_system; st = ps.settings; ps.seed = seed; st.type = 'HAIR'; st.count = count; st.hair_length = length; st.hair_step = 4; st.render_step = 4; st.display_step = 4
    st.child_type = 'INTERPOLATED'; st.rendered_child_count = 12; st.child_percent = 12; st.clump_factor = .35; st.roughness_2 = rough; st.root_radius = 1; st.tip_radius = .1; st.radius_scale = thick; st.material = m_index + 1
    st.use_advanced_hair = True; st.normal_factor = out_; st.object_align_factor = (-.03, 0, -.018 - droop); st.brownian_factor = .006
    if group: ps.vertex_group_density = 'f'; ps.vertex_group_length = 'f'

def bones(i, m):
    sp, z0, sw, tilt = body(i, False); P = spline([list(p) for p in sp], 10); obs = []; S = lambda pts, n=4, a=10, y=0: obs.append(tube('b', pts, m, n, a, y))
    for k in range(14, 122, 4):  # the spine, a knob a joint
        x, z = P[k][:2]; r = .024 if k < 60 else .019; up = .10 if k < 50 else .04 * (1 - ss(50, 62, k)); T = P[k + 1][:2] - P[k - 1][:2]; T /= np.linalg.norm(T); c = np.array((x, z)) + np.array((-T[1], T[0])) * up
        S([(*(c - T * .022), r * .6, r * .6), (*c, r, r), (*(c + T * .022), r * .6, r * .6)])
    for k in range(20, 48, 4):  # ribs
        x, z, ry, rz = P[k]
        for s in (-1, 1):
            pts = [(x + .05 * math.sin(a), z + rz * .72 * math.cos(a) + .02, .011, .013, s * ry * .75 * math.sin(a)) for a in np.linspace(.15, 2.6, 7)]; S(pts, 4, 8)
    S([(.40, z0 - .02, .02, .03), (.25, z0 - .24, .02, .035), (.02, z0 - .30, .02, .03), (-.22, z0 - .24, .012, .014)])
    S([(-.10, z0 + .12, .02, .05), (-.36, z0 + .10, .02, .055), (-.62, z0 + .13, .015, .025)])
    x, z = sp[11][:2]; S([(x - .06, z + .0, .03, .03), (x, z + .012, .055, .06), (x + .07, z + .01, .045, .05), (x + .13, z - .012, .02, .018), (x + .30, z - .055, .008, .008)]); S([(x + .0, z - .045, .02, .012), (x + .14, z - .05, .014, .010), (x + .29, z - .075, .006, .006)])
    for y, hip, knee, ankle, foot, toe, pitch in limbs(i, z0):
        def bone(a, b, r): d = b - a; S([(*a, r * 1.5, r * 1.6), (*(a + d * .07), r * 1.5, r * 1.5), (*(a + d * .2), r * .8, r * .8), (*(a + d * .8), r * .75, r * .75), (*(a + d * .93), r * 1.4, r * 1.4), (*b, r * 1.3, r * 1.3)], 4, 12, y)
        bone(hip, knee, .03); bone(knee, ankle, .026); bone(ankle, foot, .022); bone(foot, foot * .5 + toe * .5, .018); bone(foot * .5 + toe * .5, toe, .013)
    return obs

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.95; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    d = Vector((.0, -6, .5)); co.location = Vector((.10, 0, 1.31)) + d; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Raw'; sc.cycles.samples = 12; sc.cycles.max_bounces = 2
    camdata = (co, cam)
    for i in range(A, B):
        for o in [o for o in bpy.data.objects if o is not co]: bpy.data.objects.remove(o)
        if PASS in ('normal', 'facets'):
            m = mat('n', (1, 1, 1), emit='normal'); M = dict.fromkeys(('black', 'white', 'skin', 'beak', 'eye'), m); obs, *_ = bird(i, M)
            if PASS == 'facets':
                for o in obs:
                    if o.name.startswith('eye'): bpy.data.objects.remove(o); continue
                    if len(o.data.polygons) > 200: q = o.modifiers.new('d', 'DECIMATE'); q.ratio = .10 if 'spine' in o.name else .07
                    for p in o.data.polygons: p.use_smooth = False
        elif PASS == 'wire':
            k = mat('k', (0, 0, 0), emit=(0, 0, 0)); w = mat('w', (1, 1, 1), emit=(1, 1, 1)); M = dict.fromkeys(('black', 'white', 'skin', 'beak', 'eye'), k); obs, *_ = bird(i, M)
            for o in obs:
                if o.name.startswith('eye'): continue
                o.data.materials.clear(); o.data.materials.append(k); o.data.materials.append(w); q = o.modifiers.new('w', 'WIREFRAME'); q.thickness = .012; q.use_replace = False; q.material_offset = 1; q.use_even_offset = False; q.offset = 0
        elif PASS == 'bones': m = mat('b', (1, 1, 1), emit='normal'); bones(i, m)
        elif PASS == 'real':
            sc.view_settings.view_transform = 'Standard'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
            M = dict(black=mat('k', (.018, .016, .018), .75), white=mat('w', (.86, .84, .80), .8), skin=mat('s', (.62, .36, .30), .6), beak=mat('q', (.50, .24, .14), .4), eye=mat('e', (.01, .008, .006), .08)); obs, sp, z0 = bird(i, M)
            for o in obs:
                if o.name.startswith('spine'): fluff(o, 0, 5000, .075, lambda v: 1. if v.index // 32 / 8 < 6.1 else 0., out_=.024)
                elif o.name.startswith('wing'): fluff(o, 0, 1800, .06, out_=.012)
                elif o.name.startswith(('plume', 'tail')): fluff(o, 0, 260, .055, thick=.003, droop=.01)
            for where, size, power in (((-3, -4, 5), 2, 420), ((4, -3, 2), 3, 120), ((2, 3, 4), 2, 300)):
                l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; q = bpy.data.objects.new('l', l); sc.collection.objects.link(q); q.location = where; q.rotation_euler = (Vector((0, 0, 1.2)) - Vector(where)).to_track_quat('-Z', 'Y').to_euler()
            sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[1].default_value = .5
        sc.render.filepath = f'{out}/{PASS}{i:02d}.png'; bpy.ops.render.render(write_still=True)
