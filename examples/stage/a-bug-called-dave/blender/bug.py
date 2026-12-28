# Dave, a small round beetle who looks like whatever he sits on. He walks towards +x; his feet are on z = 0.
from lib import *
HERE = os.path.dirname(os.path.abspath(__file__)); R = random.Random(3); _F = {}; ALT = [0]   # ALT: the second picture of a scene, in which he has taken a step
def F(n):
    if n not in _F or _F[n].name not in D.fonts: _F[n] = D.fonts.load(f"{HERE}/fonts/{n}.ttf")
    return _F[n]
def T(s, at, size, m, font="f800", depth=.01, rot=(0, 0, 0), align="CENTER", bevel=.002, space=1., parent=None, flat=False, line=1.):   # words, standing up and facing us, or lying flat
    c = D.curves.new("t", "FONT"); c.body = s; c.font = F(font); c.size = size; c.align_x = align; c.align_y = "CENTER"; c.extrude = depth; c.bevel_depth = bevel; c.space_character = space; c.space_line = line; c.materials.append(m); o = link(D.objects.new("t", c)); o.location = at; o.rotation_euler = (rot[0] + (0 if flat else math.pi / 2), rot[1], rot[2])
    if parent: o.parent = parent
    return o
def solid(o):   # a word as a mesh, in the world's coordinates
    C.view_layer.update(); [x.select_set(False) for x in C.selected_objects]; C.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target="MESH"); o = C.object; o.data.transform(o.matrix_world); o.matrix_world = Matrix(); return o
def fine(o, n=4): C.view_layer.objects.active = o; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=n); bpy.ops.object.mode_set(mode="OBJECT"); return o
def wrap(o, r, cone=0.):   # bends a standing word round an upright cylinder at the origin (its radius r at z = 0, growing by cone)
    o = solid(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.subdivide(number_cuts=2); bpy.ops.object.mode_set(mode="OBJECT")
    for v in o.data.vertices: q = r + cone * v.co.z - v.co.y; a = v.co.x / r; v.co = (q * math.sin(a), -q * math.cos(a), v.co.z)
    return o
def pat(kind, a, b, scale=6, rough=.5, coat=0.):
    m = D.materials.new("pat"); m.use_nodes = True; n = m.node_tree; p = n.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = rough; p.inputs["Coat Weight"].default_value = coat; tc = n.nodes.new("ShaderNodeTexCoord"); r = n.nodes.new("ShaderNodeValToRGB"); r.color_ramp.interpolation = "CONSTANT"; r.color_ramp.elements[0].color = srgb(a); r.color_ramp.elements[1].color = srgb(b); r.color_ramp.elements[1].position = .5
    if kind == "check": t = n.nodes.new("ShaderNodeTexChecker"); t.inputs["Color1"].default_value = srgb(a); t.inputs["Color2"].default_value = srgb(b); t.inputs["Scale"].default_value = scale; n.links.new(tc.outputs["Object"], t.inputs["Vector"]); n.links.new(t.outputs[0], p.inputs["Base Color"]); return m
    t = n.nodes.new("ShaderNodeTexWave"); t.bands_direction = {"d": "DIAGONAL", "x": "X", "y": "Y", "z": "Z"}[kind]; t.inputs["Scale"].default_value = scale * .3; n.links.new(tc.outputs["Object"], t.inputs["Vector"]); n.links.new(t.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], p.inputs["Base Color"]); return m
A_, B_, C_, Z_ = .64, .54, .46, .36   # the shell
def on(o, a, b, r, m, flat=.25, long=1., turn=0.):   # a spot on the shell: a round him, b up
    n = Vector((math.cos(a) * math.cos(b) / A_, math.sin(a) * math.cos(b) / B_, math.sin(b) / C_)).normalized(); p = (A_ * math.cos(a) * math.cos(b), B_ * math.sin(a) * math.cos(b), Z_ + C_ * math.sin(b)); q = ball(p, r, m, (long, 1, flat)); q.rotation_euler = (n.to_track_quat("Z", "X") @ Euler((0, 0, turn)).to_quaternion()).to_euler(); q.parent = o; return q
SPOTS = [(-.55, .55), (.62, .62), (-2.5, .55), (2.5, .55), (-1.35, .28), (1.35, .28), (-1.5, 1.0), (1.5, 1.0)]
def cover(o, n, r, m, flat=.25, long=1., spin=False, low=.0, seed=1):
    q = random.Random(seed)
    for i in range(n): b = math.asin(low + (1 - low) * (i + .5) / n); on(o, i * 2.399963, b, r, m, flat, long, q.uniform(0, 3) if spin else 0)
def dave(skin, at=(0, 0, 0), turn=-.62, size=1., pose=0, face=None, limb="#1b1614", spots=None, spot=.115, seam="#1b1614", look=(.0, -.35, .0), lid=0., smile=1., lean=(0, 0), wing=0.):
    if ALT[0]: pose = 2 if pose in (0, 1) else 1; lean = (lean[0] - .05, lean[1] + .10)
    o = empty(at); o.rotation_euler = (0, lean[0], turn); o.scale = (size,) * 3; li = mat("limb", limb, .35, coat=.4) if isinstance(limb, str) else limb; fa = face or li
    if isinstance(fa, str): fa = mat("face", fa, .4, coat=.4)
    ball((0, 0, Z_), 1, skin, (A_, B_, C_), parent=o); ball((0, 0, .27), 1, li, (.58, .48, .24), parent=o)
    if seam: s = mat("seam", seam, .5); tube([(A_ * 1.004 * math.cos(a), 0, Z_ + C_ * 1.004 * math.sin(a)) for a in [math.radians(12 + i * 8) for i in range(20)]], .011, s, parent=o); tube([(A_ * .80 * 1.01, B_ * .60 * math.sin(a) * 1.012, Z_ + C_ * .60 * 1.012 * math.cos(a)) for a in [math.radians(-100 + i * 10) for i in range(21)]], .010, s, parent=o)
    if spots: m = mat("spot", spots, .35, coat=.5) if isinstance(spots, str) else spots; [on(o, a, b, spot, m) for a, b in SPOTS]
    for i in range(3):
        for s in (-1, 1): ph = [0, 1, -1][(i + (s > 0) + pose) % 3] if pose else 0; x = .34 - .34 * i; fx = x + (.16, .0, -.16)[i] + ph * .11; up = .10 if ph == 1 else 0; tube([(x, s * .36, .24), (x + (.06, 0, -.06)[i], s * .60, .36 + up), (fx, s * .74, .10 + up), (fx + .05, s * .82, .025 + up)], .042, li, radii=[1.2, 1.1, .8, .7], parent=o)
    h = empty((.60, 0, .40)); h.parent = o; h.rotation_euler = (0, lean[1], 0); ball((0, 0, 0), 1, fa, (.25, .27, .25), parent=h); wh = mat("white", "#ffffff", .08, coat=1., glow=.12); bl = mat("pupil", "#0a0909", .04, coat=1.)
    for s in (-1, 1):
        e = Vector((.115, s * .145, .16)); ball(e, .155, wh, parent=h); d = Vector((1, s * .02 + look[1] * 0 + look[0], look[2] + .02)); d = Vector((1., -.42 * (turn > -1.2) * 1. + look[0], look[2])).normalized(); ball(e + d * .082, .088, bl, parent=h); ball(e + d * .150 + Vector((.0, -.03, .045)), .021, mat("glint", "#ffffff", .2, glow=3), parent=h)
        if lid: ball(e + Vector((-.012, 0, .012)), .160, fa, parent=h, name="lid").modifiers.new("cut", "BOOLEAN")
        tube([(.02, s * .09, .22), (.06, s * .16, .42), (.16, s * .23, .56), (.30, s * .26, .60)], .017, li, parent=h); ball((.32, s * .262, .605), .042, li, parent=h)
    if smile: tube([(.235 * math.cos(a) * .98 + .012, .255 * math.sin(a), -.075 + .06 * abs(math.sin(a) / .7) ** 2 * smile) for a in [-.62 + i * .124 for i in range(11)]], .012, mat("mouth", "#f7efe2" if isinstance(limb, str) and not face else "#1b1614", .5), parent=h)
    return o, h
LADY = dict(spots="#17110f")
def red(): return mat("lady", "#e02a17", .16, coat=1.)
