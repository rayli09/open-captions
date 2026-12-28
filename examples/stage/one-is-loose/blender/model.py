# A wind turbine, its hub with a ring of bolts, a gull, the sea. The hub faces -y, its middle is at the origin of the turbine; one unit is a metre and a half.
from lib import *
from mathutils import noise
HERE = os.path.dirname(os.path.abspath(__file__)); R = random.Random(4)
RED = "#ff3d1f"; WHITE = "#f4f3ee"; YEL = "#ffc21a"
_m = {}
def M(k):
    if k in _m and _m[k][1] == id(bpy.context.scene) and _m[k][2] in D.materials: return D.materials[_m[k][2]]
    make = dict(white=lambda: mat("white", WHITE, .28, coat=.5), body=lambda: mat("body", "#e9ebe9", .35, coat=.3), red=lambda: mat("red", RED, .3, coat=.6), steel=lambda: mat("steel", "#aeb6bd", .26, 1., bump=.12, bscale=90), dark=lambda: mat("dark", "#2a3038", .4, .6), zinc=lambda: mat("zinc", "#c9cfd3", .3, 1., color2="#a9b1b8", scale=5, rvar=.12), yellow=lambda: mat("yellow", YEL, .35, coat=.5), rubber=lambda: mat("rubber", "#1c2026", .7), brass=lambda: mat("brass", "#d9a441", .25, 1.), blue=lambda: mat("blue", "#1f6bff", .3, coat=.6))[k]()
    _m[k] = (0, id(bpy.context.scene), make.name); return make
def blade(m=None, length=15., n=26, sides=28):
    v, f = [], []
    for i in range(n):
        p = i / (n - 1); z = length * p; root = soft((p - .04) / .16); ch = mix(.62, 1.55, root) * (1 - .82 * max(0, (p - .2) / .8) ** .9) if p > .04 else .62; th = mix(.62, .30 * ch, root); tw = mix(.0, .42, root) * (1 - p) ; off = -.22 * ch * root
        if i == n - 1: ch *= .35; th *= .35
        for j in range(sides):
            a = j * math.tau / sides; x = math.cos(a) * ch / 1.0 + off; y = math.sin(a) * th / 1.0 * (1 if root < .5 else (1 - .55 * (math.cos(a) * -1 + 1) / 2 * root)); X = x * math.cos(tw) - y * math.sin(tw); Y = x * math.sin(tw) + y * math.cos(tw) - .9 * p * p; v.append((X, Y, z))
    for i in range(n - 1): f += [(i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j) for j in range(sides)]
    f.append(tuple(range((n - 1) * sides, n * sides))); f.append(tuple(range(sides))[::-1]); return mesh(v, f, m)
def hexa(r, h, m, at=(0, 0, 0), bevel=.02, **k): return lathe([(r * .9, 0), (r, h * .12), (r, h * .86), (r * .86, h)], m, at, (0, 0, 0), 6, smooth=False, bevel=bevel, **k)
def thread(r, h, m, turns, parent=None):
    q = []; n = 20
    for i in range(int(turns * n)): a = i * math.tau / n; q.append((r * math.cos(a), r * math.sin(a), h * i / (turns * n)))
    return tube(q, h / turns * .42, m, res=2, parent=parent)
def bolt(m=None, out=0., s=1., washer=True, fine=True):   # points along +z, its washer lies on z = 0
    e = empty(); head = m or M("zinc")
    if washer: lathe([(.17, 0), (.40, 0), (.42, .03), (.42, .06), (.40, .08), (.17, .08), (.17, 0)], M("steel"), n=48, parent=e)
    b = empty(); b.parent = e; b.location.z = out; b.name = "turn"; hexa(.30, .26, head, (0, 0, .08), .025, parent=b); lathe([(.0, .335), (.2, .345), (.215, .33)], head, n=40, parent=b); cyl((0, 0, -.55), .165, 1.2, M("steel"), parent=b, bevel=0)
    if fine and out > .05: thread(.17, 1.1, M("steel"), 13, b).location.z = -1.05
    e.scale = (s,) * 3; return e
N = 20; RING = 1.12; ONE = 3      # bolts on the ring, how far out, which one is loose
def hubangle(i): return math.tau * i / N + .16
def hub(out=.5, turn=0., only=True, m=None):
    """the front of the hub: a plate, its ring of bolts, three collars for the blades"""
    h = empty(); w = M("white"); ax = (math.pi / 2, 0, 0)
    lathe([(0, 0), (1.55, 0), (1.62, .06), (1.62, .35), (1.42, .60), (1.42, 1.9), (0, 1.9)], w, rot=(-math.pi / 2, 0, 0), n=128, bevel=.03, parent=h); lathe([(.57, .04), (.58, -.02), (.62, -.10), (.70, -.10), (.74, -.02), (.75, .04), (.57, .04)], M("red"), rot=(-math.pi / 2, 0, 0), n=96, parent=h); lathe([(0, -.42), (.18, -.40), (.36, -.30), (.50, -.14), (.55, .02)], w, rot=(-math.pi / 2, 0, 0), n=96, parent=h)
    bolts = []
    for i in range(N):
        a = hubangle(i); b = bolt(M("red") if i == ONE else None, out if i == ONE else 0, .37); b.parent = h; b.location = (RING * math.cos(a), 0, RING * math.sin(a)); b.rotation_euler = (math.pi / 2, 0, 0); b.children[-1].rotation_euler.z = turn if i == ONE else R.uniform(0, 1.); bolts.append(b)
    for i in range(3):
        a = math.tau * i / 3; c = empty(); c.parent = h; c.rotation_euler = (0, a, 0); lathe([(.70, 1.15), (.70, 1.42), (.80, 1.46), (.80, 1.75), (.74, 1.82), (.66, 1.82)], M("steel"), n=64, parent=c).location.y = 1.22
    return h, bolts
def rotor(out=.5, turn=0.):
    h, bolts = hub(out, turn)
    for i in range(3): c = empty(); c.parent = h; c.rotation_euler = (0, math.tau * i / 3, 0); b = blade(M("white")); b.parent = c; b.location = (0, 1.22, 1.7); t = blade(M("red")); t.parent = c; t.location = (0, 1.22, 1.7); cutto(t, 12.6, 14.1)
    return h, bolts
def cutto(o, a, b):   # keeps a band of a blade and lifts it off the white one
    me = o.data; import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, a), plane_no=(0, 0, 1), clear_inner=True); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, b), plane_no=(0, 0, 1), clear_outer=True); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    x = o.modifiers.new("s", "SOLIDIFY"); x.thickness = .03; x.offset = 1; return o
def tower(parent=None): 
    e = empty(); 
    if parent: e.parent = parent
    lathe([(1.35, -34), (1.30, -31), (.85, -1.6), (.85, -1.2)], M("white"), n=64, parent=e).location.y = 3.6; lathe([(1.7, -36), (1.7, -33), (1.6, -32.8), (1.36, -32.8)], M("yellow"), n=64, parent=e).location.y = 3.6; box((0, 4.55, .15), (2.3, 5.4, 2.5), M("body"), bevel=.5, seg=6, parent=e); box((0, 6.4, 1.6), (.5, .5, .7), M("dark"), bevel=.06, parent=e); [cyl((s * .5, 6.6, 1.9), .03, 1.2, M("dark"), parent=e) for s in (-1, 1)]; box((0, 4.4, 1.42), (1.5, 3.2, .05), M("red"), bevel=.02, parent=e); return e
def turbine(out=.5, turn=0.): t = empty(); tower(t); r, b = rotor(out, turn); r.parent = t; return t, r, b
def small():   # one mesh for the many: tower and three blades apart, joined, so that hundreds cost nothing
    def join(os_): 
        bpy.context.view_layer.update(); [o.select_set(False) for o in bpy.context.selected_objects]; ms = [o for o in os_ if o.type in ("MESH", "CURVE")]
        for o in ms: o.select_set(True)
        bpy.context.view_layer.objects.active = ms[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.object; o.data.transform(o.matrix_world); o.parent = None; o.matrix_world = Matrix(); return o
    a = tower(); body = join(list(a.children)); h = empty(); parts = [ball((0, .4, 0), 1.45, M("white"), (1, 1.1, 1))]
    for i in range(3):
        c = empty(); c.rotation_euler = (0, math.tau * i / 3, 0)
        for m, cut in ((M("white"), None), (M("red"), (12.6, 14.1))): b = blade(m, n=14, sides=12); b.parent = c; b.location = (0, .75, 1.4); cut and cutto(b, *cut); parts.append(b)
    far = join(parts)
    for o, k in ((body, .12), (far, .3)):      # seen from afar, so a tenth of the corners will do
        bpy.context.view_layer.objects.active = o; m = o.modifiers.new("thin", "DECIMATE"); m.ratio = k; bpy.ops.object.modifier_apply(modifier="thin"); print("far turbine", len(o.data.polygons))
    return body, far
def copy(o, at, rot=(0, 0, 0), s=1.): q = D.objects.new("i", o.data); link(q); q.location = at; q.rotation_euler = rot; q.scale = (s,) * 3; return q
def sea(size=1600, z=-35, color="#1689b8", deep="#0b5f95"):
    m = mat("sea", color, .38, coat=.14, color2=deep, scale=.006, bump=.7, bscale=.30, detail=5); m.node_tree.nodes["Bump"].inputs["Distance"].default_value = 1.4; return box((0, 0, z - 1), (size, size, 2), m, bevel=0)
def cloud(at, s, seed=0, m=None):
    q = random.Random(seed); m = m or (D.materials.get("cloud") or mat("cloud", "#ffffff", .9, glow=.16)); return [ball((at[0] + q.uniform(-1.3, 1.3) * s, at[1] + q.uniform(-.5, .5) * s, at[2] + abs(q.gauss(0, .28)) * s), s * q.uniform(.40, .72), m, lumps=.035, seed=i, fine=24) for i in range(11)]
def gull(at=(0, 0, 0), turn=0., nod=0., beak=0., look=0., size=1., wing=0.):
    """stands on z = 0, looks along +x"""
    o = empty(at); o.rotation_euler = (0, 0, turn); o.scale = (size,) * 3; w = D.materials.get("feather") or mat("feather", "#fbfaf6", .75, sheen=.4); gy = D.materials.get("wing") or mat("wing", "#9aa7b4", .7, sheen=.3); g2 = D.materials.get("wing2") or mat("wing2", "#7d8b9a", .7, sheen=.3); bk = M("rubber"); or_ = D.materials.get("beak") or mat("beak", "#ffb01f", .35, coat=.5)
    ball((-.05, 0, .72), 1, w, (.62, .36, .38), (0, -.12, 0), parent=o); ball((-.62, 0, .68), 1, w, (.38, .16, .10), (0, .10, 0), parent=o)
    for s in (-1, 1): [ball((-.10 - i * .20, s * (.31 - i * .035), .80 - i * .035), 1, m_, (.44 - i * .02, .085, .235 - i * .055), (s * .16, .10, s * -.10), parent=o) for i, m_ in enumerate((gy, g2, bk))]; ball((-.80, s * .20, .74), 1, bk, (.30, .05, .09), (0, .08, s * .10), parent=o); tube([(.02, s * .14, .42), (.04, s * .15, .2), (.02, s * .15, .03)], .028, or_, parent=o); box((.10, s * .15, .02), (.26, .20, .03), or_, bevel=.012, parent=o)
    tube([(.30, 0, .86), (.44, 0, 1.05), (.50, 0, 1.22)], .22, w, radii=[1.2, .95, .95], parent=o); h = empty((.52, 0, 1.30)); h.parent = o; h.rotation_euler = (0, nod, look); ball((0, 0, 0), .27, w, (1.08, .92, .95), parent=h)
    up = lathe([(.095, 0), (.10, .06), (.075, .30), (.055, .40), (.0, .46)], or_, (.20, 0, -.02), (0, math.pi / 2 - .04 - beak * .4, 0), 24, parent=h); lo = lathe([(.075, 0), (.07, .1), (.045, .30), (.0, .36)], or_, (.20, 0, -.07), (0, math.pi / 2 + .10 + beak * .6, 0), 24, parent=h); ball((.55, 0, -.055), .035, M("red"), (1, 1, .7), parent=h)
    for s in (-1, 1): ball((.135, s * .185, .07), .075, mat("e", "#ffffff", .1, coat=1.), parent=h); ball((.160, s * .222, .075), .048, mat("p", "#0b0b0d", .05, coat=1.), parent=h); tube([(.05, s * .235, .165), (.15, s * .24, .150), (.24, s * .19, .125)], .018, w if look == 9 else gy, parent=h)
    return o, h
def spanner(m=None, length=5.):   # its ring lies round the origin in the xy plane, the handle along +x
    e = empty(); m = m or M("steel"); lathe([(.33, -.10), (.50, -.11), (.55, -.05), (.55, .05), (.50, .11), (.33, .10), (.33, -.10)], m, n=64, parent=e); box((length / 2 + .45, 0, 0), (length, .30, .13), m, bevel=.05, parent=e); box((length * .62, 0, 0), (length * .62, .42, .24), M("blue"), bevel=.10, seg=5, parent=e); return e
