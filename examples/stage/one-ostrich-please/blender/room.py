"""The warehouse: a screen on a trolley and one very tall box.
  python room.py OUT.png WIDTH SAMPLES INSIDE FALL [x0 x1 y0 y1]     INSIDE none|duck|ostrich|nobox  FALL 0..1, or several with commas and %d in OUT
  LOOK=0..1 in the environment: how far the ostrich turns its head. The models (Poly Haven, CC0) are expected in models/NAME/m.gltf"""
import sys, math, os
ARG = sys.argv[:]; OUT, W, SAMPLES, INSIDE, FALL = ARG[1], int(ARG[2]), int(ARG[3]), ARG[4], [float(v) for v in ARG[5].split(',')]; CROP = [float(v) for v in ARG[6:10]]
sys.argv = ['x', '.', '320', 'real', '0', '0']
import bpy, bmesh, numpy as np
from mathutils import Vector
import bird as BIRD
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
def pm(name, rgb, rough=.8, noise=0, scale=6, bump=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough
    if noise or bump:
        c = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 8; t.links.new(c.outputs['Object'], n.inputs['Vector'])
        r = t.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = .3; r.inputs[2].default_value = .7; r.inputs[3].default_value = 1 - noise; r.inputs[4].default_value = 1 + noise * .4; t.links.new(n.outputs[0], r.inputs[0])
        x = t.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs[0].default_value = rgb; t.links.new(r.outputs[0], x.inputs['Scale']); t.links.new(x.outputs[0], b.inputs['Base Color'])
        if bump: u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .02; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def slab(name, lo, hi, m, bevel=.0):
    me = bpy.data.meshes.new(name); b = bmesh.new(); bmesh.ops.create_cube(b, size=1); b.to_mesh(me); b.free(); o = bpy.data.objects.new(name, me); col.objects.link(o); lo, hi = map(np.array, (lo, hi)); o.location = (lo + hi) / 2; o.scale = hi - lo; me.materials.append(m)
    if bevel: bpy.context.view_layer.update(); me.transform(__import__('mathutils').Matrix.Diagonal((*(hi - lo), 1))); o.scale = (1, 1, 1); q = o.modifiers.new('b', 'BEVEL'); q.width = bevel; q.segments = 3
    return o
def prop(n, at, turn=0, size=1, only=None):
    was = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'models/{n}/m.gltf'); new = [o for o in bpy.data.objects if o not in was]; r = bpy.data.objects.new('r', None); col.objects.link(r)
    if only:
        for o in [o for o in new if o.type == 'MESH' and only not in o.name]: bpy.data.objects.remove(o); 
        new = [o for o in bpy.data.objects if o not in was and o is not r]
    for o in new:
        if o.parent is None: o.parent = r
    r.location = at; r.rotation_euler = (0, 0, math.radians(turn)); r.scale = (size,) * 3; bpy.context.view_layer.update(); return r, new
def words(s, at, size, m, parent=None, rot=(math.pi / 2, 0, 0), font=os.environ.get('FONT', 'SairaStencilOne-Regular.ttf')):
    c = bpy.data.curves.new('t', 'FONT'); c.body = s; c.size = size; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.font = bpy.data.fonts.load(font, check_existing=True); c.materials.append(m); o = bpy.data.objects.new('t', c); col.objects.link(o); o.location = at; o.rotation_euler = rot; o.parent = parent; return o
wall = pm('wall', (.70, .66, .54), .85, .12, 2.5, .15); low = pm('low', (.07, .24, .21), .6, .14, 3, .12); floor = pm('floor', (.30, .29, .27), .42, .28, 1.6, .06); tape = pm('tape', (.85, .52, .02), .6, .25, 14); card = pm('card', (.56, .35, .17), .9, .07, 3, .05); inner = pm('inner', (.50, .32, .17), .95, .06, 3); ink = pm('ink', (.02, .018, .018), .7, .4, 60)
Y = 2.3
slab('wall', (-6, Y, 1.22), (6, Y + .2, 5), wall); slab('low', (-6, Y - .012, 0), (6, Y + .2, 1.2), low); slab('rail', (-6, Y - .03, 1.2), (6, Y + .1, 1.235), pm('rail', (.03, .10, .09), .5)); slab('floor', (-7, -8, -.1), (7, 3, 0), floor)
BX, BY, BW, BD, BH = 1.36, .55, 1.62, 1.15, 2.52
for a, b in (((BX - 1.12, BY - 1.0), (BX + 1.12, BY - .9)), ((BX - 1.12, BY + .85), (BX + 1.12, BY + .95)), ((BX - 1.12, BY - 1.0), (BX - 1.02, BY + .95)), ((BX + 1.02, BY - 1.0), (BX + 1.12, BY + .95))): slab('tape', (*a, 0), (*b, .003), tape)
rs = np.random.RandomState(4)
def crate(x, y, z, w, d, h, turn=0): o = slab('c', (x - w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z + h), card, .008); o.rotation_euler = (0, 0, math.radians(turn)); k = slab('tp', (x - .03, y - d / 2 - .002, z + .001), (x + .03, y + d / 2 + .002, z + h + .002), pm('tp', (.62, .47, .27), .35)); k.rotation_euler = o.rotation_euler; return o
TVY = -.15; r, cart = prop('industrial_storage_cart', (-1.42, TVY, 0), 0, .74); 
c = [o.matrix_world @ Vector(q) for o in cart if o.type == 'MESH' for q in o.bound_box]; top = max(p.z for p in c); print('CART', [round(f(p[i] for p in c), 3) for i in range(3) for f in (min, max)])
TOP = float(os.environ.get('TOP', top)); tv, tvm = prop('television_02', (-1.42, TVY, TOP), 0, 2.35); c = [o.matrix_world @ Vector(q) for o in tvm if o.type == 'MESH' for q in o.bound_box]; print('TV', [round(f(p[i] for p in c), 3) for i in range(3) for f in (min, max)], [o.name for o in tvm])
if INSIDE != 'nobox':
    x0, x1, y0, y1 = BX - BW / 2, BX + BW / 2, BY - BD / 2, BY + BD / 2; t = .022
    slab('left', (x0, y0, 0), (x0 + t, y1, BH), card); slab('right', (x1 - t, y0, 0), (x1, y1, BH), card); slab('back', (x0, y1 - t, 0), (x1, y1, BH), inner); slab('top', (x0, y0, BH - t), (x1, y1, BH), card); slab('bottom', (x0, y0, 0), (x1, y1, t), inner)
    h = bpy.data.objects.new('hinge', None); col.objects.link(h); f = slab('front', (x0, y0 - t, .004), (x1, y0, BH), card); bpy.context.view_layer.update(); L = [f]
    sx, sz = (x0 + x1) / 2, BH
    L.append(words('1 OSTRICH', (sx, y0 - t - .002, 1.62), .27, ink)); L.append(words('THIS WAY UP', (sx, y0 - t - .002, 1.30), .125, ink)); L.append(words('DIRECT TO CUSTOMER', (sx, y0 - t - .002, .22), .075, ink))
    for k in (-1, 1):
        for a, b, p, q in ((-.022, .022, .62, .92),): L.append(slab('arrow', (sx + k * .30 + a, y0 - t - .003, p), (sx + k * .30 + b, y0 - t - .001, q), ink))
        me = bpy.data.meshes.new('tri'); cx = sx + k * .30; yy = y0 - t - .003; me.from_pydata([(cx - .10, yy, .90), (cx + .10, yy, .90), (cx, yy, 1.08)], [], [(0, 1, 2)]); me.materials.append(ink); o = bpy.data.objects.new('tri', me); col.objects.link(o); L.append(o)
    L.append(slab('bar', (sx - .46, y0 - t - .003, .52), (sx + .46, y0 - t - .001, .56), ink))
    h.location = (sx, y0, .004); bpy.context.view_layer.update()
    for o in L: m = o.matrix_world.copy(); o.parent = h; o.matrix_parent_inverse = h.matrix_world.inverted(); o.matrix_world = m
    h.rotation_euler = (math.radians(90) * FALL[0], 0, 0)
if INSIDE == 'duck': prop('rubber_duck_toy', (BX, BY - .1, .022), -14, .95)
if INSIDE == 'ostrich':
    BIRD.leg = lambda ph: (-.02 if ph % 1 < .5 else .16, .07, 0); BIRD.pose = lambda i: (0, .0, .0)
    M = dict(black=pm('k', (.018, .016, .018), .75), white=pm('w', (.86, .84, .80), .8), skin=pm('s', (.62, .36, .30), .6), beak=pm('q', (.50, .24, .14), .4), eye=pm('e', (.01, .008, .006), .08)); obs, sp, z0 = BIRD.bird(0, M)
    LOOK = float(os.environ.get('LOOK', 0)); nx, nz = sp[9][0], sp[9][1]
    for o in obs:   # it turns its head, and tilts it a little
        if not o.name.startswith(('spine', 'eye')): continue
        for v in o.data.vertices:
            q = v.co + o.location; k = LOOK * BIRD.ss(nz - .25, nz + .12, q.z)
            if k <= 0 or q.z < nz - .25 or q.x < .3: continue
            q.x -= nx; T = __import__('mathutils').Matrix.Rotation(-math.radians(34) * k, 3, 'Z') @ __import__('mathutils').Matrix.Rotation(math.radians(9) * k, 3, 'X'); q.z -= nz; q = T @ q; q.x += nx; q.z += nz; v.co = q - o.location
    r = bpy.data.objects.new('bird', None); col.objects.link(r)
    for o in obs:
        if o.name.startswith('spine'): BIRD.fluff(o, 0, 5000, .075, lambda v: 1. if v.index // 32 / 8 < 6.1 else 0., out_=.024)
        elif o.name.startswith('wing'): BIRD.fluff(o, 0, 1800, .06, out_=.012)
        elif o.name.startswith(('plume', 'tail')): BIRD.fluff(o, 0, 260, .055, thick=.003, droop=.01)
        o.parent = r
    r.location = (BX + .06, BY + .0, -.018); r.rotation_euler = (0, 0, math.radians(-62)); r.scale = (.965,) * 3
    # light
def light(where, at, size, power, rgb=(1, 1, 1), kind='AREA'):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = rgb
    if kind == 'AREA': l.size = size
    elif kind == 'SPOT': l.spot_size = math.radians(size); l.spot_blend = .55; l.shadow_soft_size = .09
    o = bpy.data.objects.new('l', l); col.objects.link(o); o.location = where; o.rotation_euler = (Vector(at) - Vector(where)).to_track_quat('-Z', 'Y').to_euler()
light((BX - .1, -1.7, 4.6), (BX, .2, .9), 58, 900, (1, .86, .66), 'SPOT'); light((-4.6, -3.2, 3.4), (-.6, 1, .8), 1.6, 130, (.55, .74, 1)); light((-1.42, -.75, top + .5), (-1.3, -3, .4), .5, 9, (.55, 1, .75)); light((-1.5, .9, 3.6), (-1.55, 2, 1.2), 70, 260, (1, .82, .6), 'SPOT')
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .62, .8, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .09
# what stands about
steel = pm('steel', (.05, .055, .06), .5); board = pm('board', (.34, .20, .10), .7, .2, 5)
for x in (-3.3, -.42): 
    for y in (1.55, 2.2): slab('post', (x - .025, y - .025, 0), (x + .025, y + .025, 2.9), steel)
for z in (.35, 1.15, 1.95, 2.72): slab('board', (-3.33, 1.5, z - .035), (-.39, 2.24, z), board); slab('lip', (-3.33, 1.485, z - .06), (-.39, 1.5, z), steel)
x = {}
for z, hh in ((.35, .7), (1.15, .68), (1.95, .66), (2.72, .5)):
    px = -3.2
    while px < -.62:
        w = .26 + .4 * rs.rand(); w = min(w, -.5 - px); h_ = hh * (.45 + .5 * rs.rand())
        if w > .2 and rs.rand() > .14:
            crate(px + w / 2, 1.88, z, w * .95, .5, h_, (rs.rand() - .5) * 7)
            if rs.rand() < .35 and h_ < hh * .7: crate(px + w / 2, 1.88, z + h_, w * .6, .4, (hh - h_) * .75, (rs.rand() - .5) * 16)
        px += w + .02
for k, (x_, w, h_) in enumerate(((2.72, .62, .55), (2.78, .5, .42))): crate(x_, 1.2, .0 if k == 0 else .55, w, .6, h_, (-6, 9)[k])
prop('hand_truck', (.05, 1.65, 0), 8, 1.0)
light((-2.4, -3.4, 3.2), (-1.42, -.3, 1.4), 1.0, 60, (1, .9, .76))
cam = bpy.data.cameras.new('c'); cam.lens = 50; cam.sensor_width = 36; o = bpy.data.objects.new('c', cam); col.objects.link(o); sc.camera = o; o.location = (0, -7.9, 1.45); o.rotation_euler = (math.radians(90), 0, 0); cam.shift_y = -.0
sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SAMPLES; cy.use_denoising = True; cy.max_bounces = 5; cy.caustics_reflective = cy.caustics_refractive = False; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
sc.render.resolution_x, sc.render.resolution_y = W, W * 9 // 16
if CROP: sc.render.use_border = sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = CROP[0], CROP[1], 1 - CROP[3], 1 - CROP[2]
for k, f in enumerate(FALL):
    if INSIDE != 'nobox': h.rotation_euler = (math.radians(90) * f, 0, 0)
    sc.render.filepath = OUT % k if '%' in OUT else OUT; bpy.ops.render.render(write_still=True); print('DONE', k, flush=True)
