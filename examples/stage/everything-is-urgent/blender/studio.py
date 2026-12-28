"""Photographs free 3D models so that a page can give them any colour afterwards.

  python studio.py MODELS OUT WIDTH SAMPLES NAME[:TURN[:HOW]] ...

Every model stands in a small studio. What takes the colour is red, the wall behind it is blue, metal and plain parts are
grey. Light adds up, so red minus green is how much of the object's colour a point shows, blue minus green how much of the
wall's, and green is the plain light. The three go side by side into one grey picture: plain, object, wall.
HOW: a (its coloured parts take the colour), all (everything does), none (it stays plain)."""
import bpy, sys, os, math, re
import numpy as np
from mathutils import Vector

models, out, W, samples = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
H = W * 5 // 4
KEEP = {'tea_set_01': 'teapot', 'rubber_boots': 'boots_[lr]$', 'vintage_suitcase': '_01_', 'football': 'inflated', 'chess_set': 'knight_white_01$', 'vintage_stapler': 'top|base',
        'hamburger_buns': '_01$', 'vintage_radio_transceiver': 'transceiver$|dial|speaker$|microphone$'}  # of a set, only this


def link(t, a, b): t.links.new(a, b)


def tint(mat, how):
    t = mat.node_tree; n = next((x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'), None)
    if not n: return
    s = n.inputs['Base Color']; src = s.links[0].from_socket if s.links else None
    mean = .3
    if src:
        img = next((x.image for x in t.nodes if x.type == 'TEX_IMAGE' and x.image and x.image.colorspace_settings.name == 'sRGB'), None)
        if img:
            p = np.empty(len(img.pixels), np.float32); img.pixels.foreach_get(p); p = p.reshape(-1, 4)[::7, :3]
            mean = float(np.percentile(p.max(1), 75)) ** 2.2
    else:
        src = t.nodes.new('ShaderNodeRGB'); src.outputs[0].default_value = s.default_value; src = src.outputs[0]; mean = max(s.default_value[:3])
    hsv = t.nodes.new('ShaderNodeSeparateColor'); hsv.mode = 'HSV'; link(t, src, hsv.inputs[0])
    lift = t.nodes.new('ShaderNodeMath'); lift.operation = 'MULTIPLY'; lift.use_clamp = True; lift.inputs[1].default_value = min(4, .62 / max(.03, mean)); link(t, hsv.outputs[2], lift.inputs[0])
    red = t.nodes.new('ShaderNodeCombineColor'); link(t, lift.outputs[0], red.inputs[0])
    grey = t.nodes.new('ShaderNodeCombineColor')
    for i in range(3): link(t, hsv.outputs[2], grey.inputs[i])
    f = t.nodes.new('ShaderNodeMapRange'); f.inputs[1].default_value = .12; f.inputs[2].default_value = .4; link(t, hsv.outputs[1], f.inputs[0])
    m = t.nodes.new('ShaderNodeMix'); m.data_type = 'RGBA'
    if how == 'all': m.inputs[0].default_value = 1
    elif how == 'none': m.inputs[0].default_value = 0
    else: link(t, f.outputs[0], m.inputs[0])
    link(t, grey.outputs[0], m.inputs[6]); link(t, red.outputs[0], m.inputs[7]); link(t, m.outputs[2], s)


def light(where, size, power, at=(0, 0, .5)):
    l = bpy.data.lights.new('l', 'AREA'); l.size = size; l.energy = power; o = bpy.data.objects.new('l', l)
    bpy.context.collection.objects.link(o); o.location = where; o.rotation_euler = (Vector(at) - Vector(where)).to_track_quat('-Z', 'Y').to_euler()


for job in sys.argv[5:]:
    name, turn, how = (job.split(':') + ['30', 'a'])[:3] if job.count(':') < 2 else job.split(':')[:3]
    if job.count(':') == 1: name, turn = job.split(':'); how = 'a'
    if os.path.exists(f'{out}/{name}.webp'): continue
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=f'{models}/{name}/m.gltf')
    for o in [o for o in sc.objects if o.type == 'MESH' and name in KEEP and not re.search(KEEP[name], o.name.split('.')[0])]: bpy.data.objects.remove(o)
    obs = [o for o in sc.objects if o.type == 'MESH']
    for m in {s.material for o in obs for s in o.material_slots if s.material}:
        if any(w in m.name.lower().replace(name.lower(), '') for w in ('glass', 'lense', 'flap')):  # a thin clear sheet: hardly there, but it shines
            n = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
            for i, v in (('Base Color', (1, 1, 1, 1)), ('Alpha', .1), ('Roughness', .04), ('Transmission Weight', 0), ('Metallic', 0)):
                for l in list(n.inputs[i].links): m.node_tree.links.remove(l)
                n.inputs[i].default_value = v
        else: tint(m, how)
    bpy.context.view_layer.update()
    pts = np.array([(o.matrix_world @ v.co)[:] for o in obs for v in o.data.vertices]); lo, hi = pts.min(0), pts.max(0); mid = (lo + hi) / 2
    r = np.linalg.norm(pts - mid, axis=1).max(); k = 1 / r
    root = bpy.data.objects.new('r', None); sc.collection.objects.link(root)
    for o in sc.objects:
        if o.parent is None and o is not root: o.parent = root
    a = math.radians(float(turn)); root.scale = (k,) * 3; root.rotation_euler = (0, 0, a)
    c, s = math.cos(a), math.sin(a); mx, my = mid[0] * k, mid[1] * k
    root.location = (-(c * mx - s * my), -(s * mx + c * my), -lo[2] * k)
    # the wall: a floor that bends up
    prof = [(-6, 0), (1.6, 0)] + [(1.6 + 1.4 * math.sin(x), 1.4 - 1.4 * math.cos(x)) for x in np.linspace(0, math.pi / 2, 20)[1:]] + [(3, 9)]
    me = bpy.data.meshes.new('w'); me.from_pydata([(x, y, z) for y, z in prof for x in (-12, 12)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)])
    w = bpy.data.objects.new('w', me); sc.collection.objects.link(w)
    for p in me.polygons: p.use_smooth = True
    wm = bpy.data.materials.new('w'); wm.use_nodes = True; b = wm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, .8, 1); b.inputs['Roughness'].default_value = .75; me.materials.append(wm)
    b.inputs['Specular IOR Level'].default_value = .15
    light((-3.2, -2.6, 4.2), 1.6, 330); light((3.6, -1.6, 2.2), 2.6, 70); light((1.2, 2.2, 4.4), 1, 170); light((0, 0, 6), 5, 60)
    sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .5, .5, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .35
    cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 30; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    eye = Vector((.0, -6.2, 2.55)).normalized()
    q = (-eye).to_track_quat('-Z', 'Y'); R = np.array(q.to_matrix()); bpy.context.view_layer.update()
    P = np.array(root.matrix_world) if False else None
    world = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]); V = (pts * k) @ world.T + np.array(root.location)
    X = V @ R; x0, x1, y0, y1 = X[:, 0].min(), X[:, 0].max(), X[:, 1].min(), X[:, 1].max()
    tv = 15 / 85; th = tv * W / H; fill = .8
    d = max((x1 - x0) / 2 / th, (y1 - y0) / 2 / tv) / fill + X[:, 2].max()
    ctr = R @ np.array([(x0 + x1) / 2, (y0 + y1) / 2 + .02, 0]); co.location = Vector(ctr) + eye * d; co.rotation_euler = q.to_euler()
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = samples; cy.use_denoising = True; cy.max_bounces = 6; cy.caustics_reflective = cy.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; sc.render.filepath = f'{out}/{name}.exr'
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(sc.render.filepath); p = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(H, W, 4)[::-1]
    pl = p[..., 1]; o3 = np.hstack([pl, p[..., 0] - pl, p[..., 2] - pl]).clip(0, 4); o3 = (o3 / (1 + o3 * .25)).clip(0, 1) ** (1 / 2.2)
    from PIL import Image
    Image.fromarray((o3 * 255 + .5).astype(np.uint8)).save(f'{out}/{name}.webp', quality=88, method=6); os.remove(sc.render.filepath); print('done', name, round(float((x1 - x0) / (y1 - y0)), 3), flush=True)
