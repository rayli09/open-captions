# Shared by all pictures: materials, light, camera, and the points the white lines are drawn through.
import bpy, math, json, sys, os, random
from mathutils import Vector, Matrix, Euler
from bpy_extras.object_utils import world_to_camera_view
OUT = os.environ.get("OUT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"); D = bpy.data; C = bpy.context; FPS = 24
def srgb(h): h = h.lstrip("#"); return tuple(((int(h[i:i+2], 16) / 255 + .055) / 1.055) ** 2.4 if int(h[i:i+2], 16) > 10 else int(h[i:i+2], 16) / 255 / 12.92 for i in (0, 2, 4)) + (1,)
FINE = 1.
def clamp(x, a=0, b=1): return max(a, min(b, x))
def soft(x): x = clamp(x); return x * x * (3 - 2 * x)
def mix(a, b, p): return a + (b - a) * p

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.use_denoising = True; s.cycles.denoiser = "OPENIMAGEDENOISE"; s.cycles.denoising_use_gpu = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .06
    s.cycles.device = "CPU"
    try:   # a Mac's graphics chip, where there is one
        p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "METAL"; p.get_devices()
        for d in p.devices: d.use = d.type == "METAL"
        if any(d.use for d in p.devices): s.cycles.device = "GPU"
    except Exception: pass
    s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 3; s.cycles.glossy_bounces = 3; s.cycles.transmission_bounces = 5; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 4
    s.render.use_persistent_data = True; s.render.fps = FPS; s.render.use_motion_blur = True; s.render.motion_blur_shutter = .5; s.view_settings.view_transform = "Khronos PBR Neutral"; s.view_settings.exposure = float(os.environ.get("EXPO", -.35)); w = D.worlds.new("w"); s.world = w; w.use_nodes = True; return s
def world(color, k=1., top=None):
    n = bpy.context.scene.world.node_tree; bg = n.nodes["Background"]; bg.inputs[1].default_value = k
    if not top: bg.inputs[0].default_value = srgb(color); return
    tc = n.nodes.new("ShaderNodeTexCoord"); sep = n.nodes.new("ShaderNodeSeparateXYZ"); r = n.nodes.new("ShaderNodeValToRGB"); n.links.new(tc.outputs["Generated"], sep.inputs[0]); n.links.new(sep.outputs[2], r.inputs[0]); r.color_ramp.elements[0].position = .0; r.color_ramp.elements[0].color = srgb(color); r.color_ramp.elements[1].position = .45; r.color_ramp.elements[1].color = srgb(top); n.links.new(r.outputs[0], bg.inputs[0])

def mat(name, color, rough=.5, metal=0., coat=0., color2=None, scale=8., bump=0., bscale=40., sss=0., detail=6., stretch=None, glow=0., trans=0., sheen=0., rvar=0.):
    m = D.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes["Principled BSDF"]; i = b.inputs
    i["Base Color"].default_value = srgb(color); i["Roughness"].default_value = rough; i["Metallic"].default_value = metal; i["Coat Weight"].default_value = coat; i["Coat Roughness"].default_value = .08; i["Transmission Weight"].default_value = trans; i["Sheen Weight"].default_value = sheen
    if sss: i["Subsurface Weight"].default_value = sss; i["Subsurface Radius"].default_value = (.4, .15, .08); i["Subsurface Scale"].default_value = .1
    if glow: i["Emission Color"].default_value = srgb(color); i["Emission Strength"].default_value = glow
    if color2 or bump or rvar:
        tc = n.nodes.new("ShaderNodeTexCoord"); mp = n.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = stretch or (1, 1, 1); n.links.new(tc.outputs["Object"], mp.inputs[0])
        def noise(s): x = n.nodes.new("ShaderNodeTexNoise"); x.inputs["Scale"].default_value = s; x.inputs["Detail"].default_value = detail; n.links.new(mp.outputs[0], x.inputs["Vector"]); return x
        if color2: x = noise(scale); r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .35; r.color_ramp.elements[1].position = .65; r.color_ramp.elements[0].color = srgb(color); r.color_ramp.elements[1].color = srgb(color2); n.links.new(x.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], i["Base Color"])
        if rvar: x = noise(scale * 1.7); q = n.nodes.new("ShaderNodeMapRange"); q.inputs[3].default_value = max(0, rough - rvar); q.inputs[4].default_value = min(1, rough + rvar); q.inputs[1].default_value = .3; q.inputs[2].default_value = .7; n.links.new(x.outputs[0], q.inputs[0]); n.links.new(q.outputs[0], i["Roughness"])
        if bump: x = noise(bscale); bp = n.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = min(1, bump); bp.inputs["Distance"].default_value = FINE * .02 * max(1, bump); n.links.new(x.outputs[0], bp.inputs["Height"]); n.links.new(bp.outputs[0], i["Normal"])
    return m
def done(o, m=None, smooth=True, bevel=0., seg=3, sub=0, parent=None, name=None):
    if m: o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = seg; b.limit_method = "ANGLE"; b.angle_limit = .6
    if sub: s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = sub
    if smooth and o.type == "MESH":
        for p in o.data.polygons: p.use_smooth = True
        if bevel: o.modifiers.new("w", "WEIGHTED_NORMAL")
    if parent: o.parent = parent
    if name: o.name = name
    return o
def link(o): bpy.context.scene.collection.objects.link(o); return o
def mesh(verts, faces, m=None, **k): me = D.meshes.new("m"); me.from_pydata([tuple(v) for v in verts], [], faces); me.validate(); me.update(); return done(link(D.objects.new("m", me)), m, **k)
def box(at, size, m=None, rot=(0, 0, 0), bevel=.02, **k): x, y, z = (s / 2 for s in size); o = mesh([(a, b, c) for a in (-x, x) for b in (-y, y) for c in (-z, z)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel, **k); o.location = at; o.rotation_euler = rot; return o
def lathe(profile, m=None, at=(0, 0, 0), rot=(0, 0, 0), n=64, **k):
    v, f = [], []
    for r, z in profile: v += [(r * math.cos(a * math.tau / n), r * math.sin(a * math.tau / n), z) for a in range(n)]
    for i in range(len(profile) - 1): f += [(i * n + a, i * n + (a + 1) % n, (i + 1) * n + (a + 1) % n, (i + 1) * n + a) for a in range(n)]
    shut = tuple(profile[0]) == tuple(profile[-1])
    if profile[0][0] > 0 and not shut: f.append(tuple(range(n))[::-1])
    if profile[-1][0] > 0 and not shut: f.append(tuple(range(len(v) - n, len(v))))
    o = mesh(v, f, m, **k); o.location = at; o.rotation_euler = rot; return o
def cyl(at, r, h, m=None, rot=(0, 0, 0), bevel=.02, n=64, **k): return lathe([(r, -h / 2), (r, h / 2)], m, at, rot, n, bevel=bevel, **k)
def ball(at, r, m=None, scale=(1, 1, 1), rot=(0, 0, 0), lumps=0., seed=0, fine=64, **k):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=fine, ring_count=fine // 2, radius=r, location=at, rotation=rot); o = bpy.context.object; o.scale = scale
    if lumps:
        from mathutils import noise
        for v in o.data.vertices: v.co *= 1 + lumps * noise.noise(v.co / r * 1.7 + Vector((seed, seed * 2, 0)))
    return done(o, m, **k)
def tube(points, r, m=None, radii=None, cyclic=False, res=6, kind="NURBS", parent=None, cap=True):
    c = D.curves.new("c", "CURVE"); c.dimensions = "3D"; c.bevel_depth = r; c.bevel_resolution = res; c.use_fill_caps = cap; c.resolution_u = 6; s = c.splines.new(kind if kind != "BEZIER" else "NURBS"); s.points.add(len(points) - 1)
    for i, p in enumerate(points): s.points[i].co = (*p, 1); s.points[i].radius = radii[i] if radii else 1
    if s.type == "NURBS": s.order_u = 4; s.use_endpoint_u = True
    s.use_cyclic_u = cyclic; o = link(D.objects.new("c", c)); 
    if m: c.materials.append(m)
    if parent: o.parent = parent
    return o
def empty(at=(0, 0, 0)): o = link(D.objects.new("e", None)); o.location = at; return o
def area(at, to, size, power, color="#ffffff", size2=None):
    l = D.lights.new("a", "AREA"); l.energy = power; l.color = srgb(color)[:3]; l.size = size
    if size2: l.shape = "RECTANGLE"; l.size_y = size2
    o = link(D.objects.new("a", l)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); return o
def sun(direction, power, color="#ffffff", angle=.02): l = D.lights.new("s", "SUN"); l.energy = power; l.color = srgb(color)[:3]; l.angle = angle; o = link(D.objects.new("s", l)); o.rotation_euler = Vector(direction).to_track_quat("-Z", "Y").to_euler(); return o
def camera(at, to, lens=50, fstop=2.8, focus=None):
    c = D.cameras.new("c"); c.lens = lens; o = link(D.objects.new("cam", c)); o.location = at; o.rotation_euler = (Vector(to) - Vector(at)).to_track_quat("-Z", "Y").to_euler(); bpy.context.scene.camera = o
    c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(focus or to) - Vector(at)).length; return o
def key(o, path, f, v, ease="LINEAR"):
    if "." in path: setattr(o, *path.split(".")) 
    setattr(o, path, v); o.keyframe_insert(path, frame=f)
def linear(o):
    a = o.animation_data and o.animation_data.action
    if not a: return
    for layer in a.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for k in fc.keyframe_points: k.interpolation = "LINEAR"
def every(frames, fn):
    """fn(f) sets the scene for frame f; each object it returns gets its place, turn and size written down."""
    seen = set()
    for f in range(frames[0] - 1, frames[1] + 2):
        for o in fn(f) or []: 
            for p in ("location", "rotation_euler", "scale"): o.keyframe_insert(p, frame=f)
            seen.add(o)
    for o in seen: linear(o)
def haze(density, color="#ffffff", at=(0, 0, 0), size=(40, 40, 20), g=.3):
    m = D.materials.new("haze"); m.use_nodes = True; n = m.node_tree; n.nodes.remove(n.nodes["Principled BSDF"]); v = n.nodes.new("ShaderNodeVolumePrincipled"); v.inputs["Density"].default_value = density; v.inputs["Color"].default_value = srgb(color); v.inputs["Anisotropy"].default_value = g; n.links.new(v.outputs[0], n.nodes["Material Output"].inputs["Volume"]); o = box(at, size, m, bevel=0); return o
def shoot(name, points, first=0, last=56, before=None):
    """points: f -> {name: [world points]}; written in screen units (0..1, y down) for the first frame."""
    s = bpy.context.scene; args = sys.argv[1:]; w = int(os.environ.get("WIDE", 1280)); s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 48)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4))
    if before: before(first)
    s.frame_set(first); bpy.context.view_layer.update(); lines = {k: [[round(c, 5) for c in (lambda q: (q.x, 1 - q.y))(world_to_camera_view(s, s.camera, Vector(p)))] for p in v] for k, v in points.items()}; json.dump(lines, open(f"{OUT}/{name}.json", "w"))
    frames = [int(a) for a in args] if args and args[0] != "all" else range(first, last + 1); os.makedirs(f"{OUT}/{name}", exist_ok=True); s.render.image_settings.file_format = "PNG"
    import time
    for f in frames:
        p = f"{OUT}/{name}/{f:03d}.png"
        if args and args[0] == "all" and os.path.exists(p): continue
        t = time.time(); before and before(f); s.frame_set(f); s.render.filepath = p; bpy.ops.render.render(write_still=True); print(name, f, round(time.time() - t, 1), "s", flush=True)
