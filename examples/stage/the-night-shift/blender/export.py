# Writes a film made with a Blender script as model.glb.gz, film.json.gz and moves.bin.gz, which js/rooms.js draws in the page. Blender draws nothing here.
#   python export.py SCRIPT.py OUT_FOLDER FIRST LAST [--skip NAME ...]      (needs `pip install bpy`)
# The script has a function scene(k) that sets the scene for picture k. It may keep frame 1 as "now" and frame 2 as "one picture later"; without that,
# give the film's cuts as CUTS_AT, a list of pictures (it may be empty). --skip turns off a function of the script that only helps Blender.
# What is under z = -20 counts as put away; UNDER = -200 moves that down. HEAVEN = True shows the world's colour behind everything and in what shines.
# FAR is how far one sees (400), AROUND how much beyond the picture throws shadows into it (5): less for small things, so that shadows are sharp.
# TIMED = True for a script that wrote its moves down as Blender's own keyframes. BENDING = names of curves whose shape changes.
# Very many copies of one thing: MANY = {object's name: [(x, y, z), ...]}. The object stands and moves at the origin, and each copy is that much away.
import sys, os, json, gzip, struct, math, hashlib
import bpy, numpy as np
from mathutils import Matrix

argv = sys.argv[1:]; skip = argv[argv.index("--skip") + 1:] if "--skip" in argv else []; path, target, first, last = argv[:4]; first, last = int(first), int(last)
sys.argv = [path]; sys.path.insert(0, os.path.dirname(os.path.abspath(path)))
film = __import__(os.path.basename(path)[:-3])
for name in skip: setattr(film, name, lambda *a, **k: None)
S = bpy.context.scene; W, H = 16, 9
TURN = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1]], float); BACK = TURN.T      # Blender's z is up, the page's y is
def turned(m): return TURN @ np.array(m) @ BACK
def way(v): return [float(v[0]), float(v[2]), -float(v[1])]
def r(x, n=4): return [round(float(v), n) + 0.0 for v in x]

# ---------------------------------------------------------------- materials
pictures, picture_at = [], {}
def picture(im):
    if im.name not in picture_at:
        path = bpy.path.abspath(im.filepath, library=im.library); data = open(path, "rb").read() if im.filepath and os.path.exists(path) else None
        if not data: im.filepath_raw = os.path.join(target, "tmp.png"); im.file_format = "PNG"; im.save(); data = open(im.filepath_raw, "rb").read(); os.remove(im.filepath_raw)
        picture_at[im.name] = len(pictures); pictures.append(data)
    return picture_at[im.name]
def source(socket, kind, depth=0):      # the nearest node of a kind that feeds a socket
    for l in socket.links:
        if l.from_node.type == kind: return l.from_node
        if depth < 6:
            for s in l.from_node.inputs:
                n = source(s, kind, depth + 1)
                if n: return n
def look(m):
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.node_tree else None
    if not b: return dict(color=[.5, .5, .5], rough=.8, metal=0, coat=0)
    i = b.inputs; o = dict(color=r(i["Base Color"].default_value[:3]), rough=round(i["Roughness"].default_value, 3), metal=round(i["Metallic"].default_value, 3), coat=round(i["Coat Weight"].default_value, 3))
    if i["Transmission Weight"].default_value > 0: o["through"] = round(i["Transmission Weight"].default_value, 3)
    if i["Subsurface Weight"].default_value > 0: o["soft"] = round(i["Subsurface Weight"].default_value, 3)
    if max(i["Emission Color"].default_value[:3]) > 0: o["glow"] = r(i["Emission Color"].default_value[:3])
    ramp, im, noise = source(i["Base Color"], "VALTORGB"), source(i["Base Color"], "TEX_IMAGE"), source(i["Base Color"], "TEX_NOISE")
    if im and im.image:
        o["skin"] = picture(im.image); mp = source(im.inputs["Vector"], "MAPPING")
        if mp and source(im.inputs["Vector"], "TEX_COORD"): s, l, a = mp.inputs["Scale"].default_value, mp.inputs["Location"].default_value, mp.inputs["Rotation"].default_value[2]; o["flat"] = [s[0] * math.cos(a), -s[1] * math.sin(a), s[0] * math.sin(a), s[1] * math.cos(a), l[0], l[1]]
    if source(i["Emission Color"], "TEX_IMAGE"): o["skin"] = picture(source(i["Emission Color"], "TEX_IMAGE").image); o["shines"] = 2 if im and im.image else 1
    bump = next((n for n in m.node_tree.nodes if n.type == "BUMP"), None); n2 = source(bump.inputs["Height"], "TEX_NOISE") if bump else None
    if n2: o["bump"] = [round(bump.inputs["Strength"].default_value, 3), round(n2.inputs["Scale"].default_value, 2)]
    if ramp and noise:
        e = ramp.color_ramp.elements; o["color"], o["color2"] = r(e[0].color[:3]), r(e[-1].color[:3]); mp = source(noise.inputs["Vector"], "MAPPING"); s = mp.inputs["Scale"].default_value if mp else (1, 1, 1); k = noise.inputs["Scale"].default_value; o["grain"] = r([s[0] * k, s[2] * k, s[1] * k], 3)
    mixed = source(i["Base Color"], "MIX")
    if mixed and source(i["Base Color"], "NEW_GEOMETRY"): c = [x for x in mixed.inputs if x.type == "RGBA" and not x.is_linked]; o["back"] = r(c[0].default_value[:3]) + ([2] if c[0].name == "A" else [])
    return o
def changes(m):      # what of a material may change from picture to picture
    b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None) if m and m.node_tree else None
    if not b: return (0, None)
    im = source(b.inputs["Emission Color"], "TEX_IMAGE") or source(b.inputs["Base Color"], "TEX_IMAGE"); return (round(b.inputs["Emission Strength"].default_value, 3), picture(im.image) if im and im.image else None)

# ---------------------------------------------------------------- what is there in every picture
SOLID = {"MESH", "CURVE", "SURFACE", "FONT", "META"}
def far(m): return m[2][3] < getattr(film, "UNDER", -20)
class Thing:
    def __init__(self, ob): self.ob, self.at, self.shape, self.bends, self.uv = ob, {}, None, {}, {}
things, mats, shots, lamps, skies, cuts, field, nextcam = {}, {}, [], [], [], [], [], None
def points(ev):
    me = ev.data; a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", a); return a.reshape(-1, 3)
def corners(ev):
    u = ev.data.uv_layers.active
    if not u: return None
    a = np.empty(len(ev.data.loops) * 2, np.float32); u.data.foreach_get("uv", a); return a.reshape(-1, 2)
def camera():
    c = S.camera.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = np.array(c.matrix_world); d = c.data; f = d.dof.focus_distance if d.dof.use_dof else 5
    if d.dof.use_dof and d.dof.focus_object: f = float(np.linalg.norm(np.array(d.dof.focus_object.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world)[:3, 3] - m[:3, 3]))
    eye, z, up = m[:3, 3], -m[:3, 2], m[:3, 1]; z = z / np.linalg.norm(z); return dict(eye=r(way(eye)), at=r(way(eye + z * f)), to=r(way(z)), up=r(way(up)), fov=round(math.degrees(2 * math.atan(d.sensor_width / 2 * H / W / d.lens)), 3), lens=round(d.lens / 2000 / d.dof.aperture_fstop / f, 6) if d.dof.use_dof else 0)
heaven = None; TIMED = getattr(film, "TIMED", False); shutters = []
for k in range(first, last):
    film.scene(k); S.frame_set(k if TIMED else 1); dg = bpy.context.evaluated_depsgraph_get(); now = camera()
    if nextcam and not hasattr(film, "CUTS_AT") and (max(abs(a - b) for a, b in zip(nextcam["eye"] + nextcam["to"], now["eye"] + now["to"])) > .02): cuts.append(k - first)
    if k - first in getattr(film, "CUTS_AT", []): cuts.append(k - first)
    shutters.append(round(S.render.motion_blur_shutter, 3)); shots.append({n: v for n, v in now.items() if n != "to"}); mine = []
    for ob in S.objects:
        if ob.type == "LIGHT" and not ob.hide_render and ob.data.energy > 1e-3:
            m = np.array(ob.evaluated_get(dg).matrix_world); l = ob.data; c = [x * l.energy for x in l.color]; size = l.size if l.type == "AREA" else l.angle if l.type == "SUN" else l.shadow_soft_size * 2
            mine.append([{"AREA": 0, "POINT": 1, "SPOT": 1, "SUN": 2}[l.type], *r(way(m[:3, 3])), *r(way(-m[:3, 2] / np.linalg.norm(m[:3, 2]))), round(size, 3), round(l.size_y if l.type == "AREA" and l.shape in ("RECTANGLE", "ELLIPSE") else size, 3), *r(c, 3)])
        if ob.type not in SOLID or ob.hide_render: continue
        ev = ob.evaluated_get(dg); m = np.array(ev.matrix_world)
        if far(m) or abs(np.linalg.det(m[:3, :3])) < 1e-12: continue
        t = things.get(ob.name) or things.setdefault(ob.name, Thing(ob)); t.at[k - first] = m
        if ob.name in getattr(film, "BENDING", ()):
            me = bpy.data.meshes.new_from_object(ev, depsgraph=dg); p = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", p); p = p.reshape(-1, 3)
            if t.shape is None: t.shape = me; t.p0, t.u0 = p, None
            else: bpy.data.meshes.remove(me)
            if len(p) == len(t.p0) and np.abs(p - t.p0).max(initial=0) > 1e-5: t.bends[k - first] = p
            continue
        if ob.type != "MESH":
            if t.shape is None: t.shape = bpy.data.meshes.new_from_object(ev, depsgraph=dg)
            continue
        p = points(ev); u = corners(ev)
        if t.shape is None: t.shape = bpy.data.meshes.new_from_object(ev, depsgraph=dg); t.p0, t.u0 = p, u
        same = len(p) == len(t.p0) and np.abs(p - t.p0).max(initial=0) < 1e-5
        if not same and len(p) == len(t.p0): t.bends[k - first] = p
        if u is not None and np.abs(u - t.u0).max(initial=0) > 1e-5: t.uv[k - first] = u
    lamps.append(sorted(mine, key=lambda l: -max(l[9:])))      # the player takes the six strongest
    for m in sorted({s.material for t in things.values() if k - first in t.at for s in t.ob.material_slots if s.material}, key=lambda m: m.name): mats.setdefault(m.name, {})[k - first] = changes(m)
    bg = next((n for n in S.world.node_tree.nodes if n.type == "BACKGROUND"), None); field.append(next((round(n.inputs[1].default_value, 4) for n in S.world.node_tree.nodes if n.type == "BACKGROUND" and n != bg), None)); ramp = source(bg.inputs[0], "VALTORGB"); low = ramp.color_ramp.elements[0] if ramp else None; skies.append(r([c * bg.inputs[1].default_value for c in (low.color if low else bg.inputs[0].default_value)[:3]]))
    if low: high = ramp.color_ramp.elements[-1]; heaven = [*skies[-1], *r([c * bg.inputs[1].default_value for c in high.color[:3]]), round(high.position, 3)]
    if not TIMED: S.frame_set(2); nextcam = camera(); S.frame_set(1)
    if k % 50 == 0: print("picture", k, "things", len(things), flush=True)
N = last - first

# ---------------------------------------------------------------- shapes: things that always move together become one
doc = dict(asset=dict(version="2.0"), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], materials=[], accessors=[], bufferViews=[], images=[], textures=[]); blob = bytearray()
def store(a, kind, comp, box=False):
    while len(blob) % 4: blob.append(0)
    doc["bufferViews"].append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)); blob.extend(a.tobytes()); o = dict(bufferView=len(doc["bufferViews"]) - 1, componentType=comp, count=len(a) if kind != "SCALAR" else a.size, type=kind)
    if box: o["min"], o["max"] = r(a.min(0)), r(a.max(0))
    doc["accessors"].append(o); return len(doc["accessors"]) - 1
number, looks = {}, {}
def material(m):
    name = m.name if m else "none"
    if name not in number:
        l = look(m); number[name] = len(doc["materials"]); doc["materials"].append(dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*l["color"], 1], roughnessFactor=l["rough"], metallicFactor=l["metal"]), extensions=dict(KHR_materials_clearcoat=dict(clearcoatFactor=l["coat"]))))
        extra = {k: l[k] for k in ("color2", "grain", "through", "soft", "glow", "skin", "shines", "back", "bump") if k in l}; at = mats.get(name, {}); g = [at.get(k, (0, None))[0] for k in range(N)]; s = [at.get(k, (0, None))[1] for k in range(N)]
        if any(g):
            extra.setdefault("glow", l.get("glow", [1, 1, 1]))
            on = [g[k] for k in range(N) if k in at]
            if max(on) - min(on) < 1e-3: extra["glow"] = r([c * on[0] for c in extra["glow"]])
            else: extra["glow_at"] = g
        else: extra.pop("glow", None)
        if len({x for x in s if x is not None}) > 1: extra["skin_at"] = [x if x is not None else 0 for x in s]
        looks[name] = extra
    return number[name]
def cut(me, m4=None, keep=None):      # triangles for each material, corners split where the normal or the picture's place differs
    me.calc_loop_triangles(); n = len(me.loops); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); co = co0 = co.reshape(-1, 3); vi = np.empty(n, np.int32); me.loops.foreach_get("vertex_index", vi); no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get("loops", t); mi = np.empty(len(me.loop_triangles), np.int32); me.loop_triangles.foreach_get("material_index", mi); t = t.reshape(-1, 3)
    uv = np.zeros((n, 2), np.float32); u = me.uv_layers.active
    if u: a = np.empty(n * 2, np.float32); u.data.foreach_get("uv", a); uv = a.reshape(-1, 2)
    if m4 is not None:
        co = co @ m4[:3, :3].T + m4[:3, 3]; no = no @ np.linalg.inv(m4[:3, :3]); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
        if np.linalg.det(m4[:3, :3]) < 0: t = t[:, ::-1]
    out = {}
    for s in np.unique(mi):
        m = me.materials[s] if s < len(me.materials) else None; c = t[mi == s].ravel(); textured = m and "skin" in look(m)
        f = look(m).get("flat") if m else None
        if f: q = co0[vi]; uv = np.stack([q[:, 0] * f[0] + q[:, 1] * f[1] + f[4], q[:, 0] * f[2] + q[:, 1] * f[3] + f[5]], 1).astype(np.float32)
        key = np.concatenate([vi[c, None].astype(np.float32), np.round(no[c], 2), np.round(uv[c], 4) if textured else np.zeros((len(c), 2), np.float32)], 1); _, one, back = np.unique(key, axis=0, return_index=True, return_inverse=True); v = c[one]
        out[m.name if m else "none"] = (m, co[vi[v]], no[v], np.stack([uv[v, 0], 1 - uv[v, 1]], 1) if textured else None, back.reshape(-1).astype(np.uint32), vi[v], v)
    return out
def sharp(a): return np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1).astype(np.float32)
def coarse(a, step): return (np.round(a / step) * step).astype(np.float32)      # numbers that end early take half the room in the packed file
def mesh(m, p, n, uv, idx):
    step = 2. ** math.floor(math.log2(max(1e-6, float(np.ptp(p, 0).max(initial=0))) / 16384)); at = dict(POSITION=store(coarse(sharp(p), step), "VEC3", 5126, True), NORMAL=store(coarse(sharp(n), 1 / 64), "VEC3", 5126))
    if uv is not None: at["TEXCOORD_0"] = store(uv.astype(np.float32), "VEC2", 5126)
    small = len(p) < 65536; doc["meshes"].append(dict(primitives=[dict(attributes=at, indices=store(idx.astype(np.uint16 if small else np.uint32), "SCALAR", 5123 if small else 5125), material=material(m))])); return len(doc["meshes"]) - 1
ways, bends, moves = [], [], bytearray()
def node(name, me): doc["scenes"][0]["nodes"].append(len(doc["nodes"])); doc["nodes"].append(dict(mesh=me, name=name)); return len(doc["nodes"]) - 1
def lane(at):      # twelve numbers a picture, 0 for "as before", null for "not there"
    o, old = [], None
    for k in range(N):
        v = r(turned(at[k])[:3].T.ravel(), 4) if k in at else None; o.append(None if v is None else 0 if v == old else v); old = v
    ways.append(dict(name=f"w{len(ways)}", at=o)); return ways[-1]["name"]
groups, seen, shared = {}, {}, {}
for t in things.values(): shared[t.ob.data.name] = shared.get(t.ob.data.name, 0) + 1
for t in things.values():
    ks = sorted(t.at); grained = any({"grain", "bump"} & set(look(s.material)) for s in t.ob.material_slots if s.material)
    if t.bends or t.uv:      # it changes its shape: a place for every point in every picture where it is seen
        name = lane(t.at); allp = np.stack([t.bends.get(k, t.p0) for k in ks]); lo, hi = allp.min((0, 1)), allp.max((0, 1)); span = np.maximum(hi - lo, 1e-6)
        for m, p, n, uv, idx, vi, li in cut(t.shape).values():
            i = node(name + ":", mesh(m, p, n, uv, idx)); q = np.round((sharp(allp[:, vi].reshape(-1, 3)) - way(lo)) / 1.0, 6); a, b = q.min(0), q.max(0); size = np.maximum(b - a, 1e-6); q = np.round((q - a) / size * 65535).astype(np.int64).reshape(len(ks), len(vi), 3); base = r(np.array(way(lo)) + a, 6)
            q = np.diff(q, axis=0, prepend=np.zeros_like(q[:1])).astype(np.uint16); entry = dict(node=i, pictures=ks, points=len(vi), low=base, size=r(size, 6), start=len(moves)); moves.extend(q.transpose(0, 2, 1).tobytes())
            if t.uv and uv is not None:
                us = np.stack([t.uv.get(k, t.u0)[li] for k in ks]); us[..., 1] = 1 - us[..., 1]; a, b = us.min((0, 1)), us.max((0, 1)); size = np.maximum(b - a, 1e-6); q = np.round((us - a) / size * 65535).astype(np.int64); entry["uv"] = dict(low=r(a, 6), size=r(size, 6), start=len(moves)); moves.extend(np.diff(q, axis=0, prepend=np.zeros_like(q[:1])).astype(np.uint16).transpose(0, 2, 1).tobytes())
            bends.append(entry)
        continue
    if t.ob.name in getattr(film, "MANY", {}):
        name = lane(t.at); ways[-1]["copies"] = [r(way(p), 3) for p in film.MANY[t.ob.name]]
        if t.ob.data.name not in seen: seen[t.ob.data.name] = [mesh(m, p, n, uv, idx) for m, p, n, uv, idx, *_ in cut(t.shape).values()]
        [node(name + ":", i) for i in seen[t.ob.data.name]]; continue
    if grained or shared[t.ob.data.name] > 2:
        if t.ob.data.name not in seen: seen[t.ob.data.name] = [mesh(m, p, n, uv, idx) for m, p, n, uv, idx, *_ in cut(t.shape).values()]
        name = lane(t.at); [node(name + ":", i) for i in seen[t.ob.data.name]]; continue
    first_ = t.at[ks[0]]; back = np.linalg.inv(first_); sign = hashlib.md5(np.stack([np.round(t.at[k] @ back, 3) + 0.0 for k in ks]).tobytes() + bytes(str(ks), "ascii")).hexdigest(); groups.setdefault(sign, []).append(t)
for g in groups.values():
    t0 = g[0]; ks = sorted(t0.at); back = np.linalg.inv(t0.at[ks[0]]); name = lane({k: t0.at[k] @ back for k in ks}); all_ = {}
    for t in g:
        for key, (m, p, n, uv, idx, *_) in cut(t.shape, t.at[ks[0]]).items(): all_.setdefault((key, uv is None), []).append((m, p, n, uv, idx))
    for (key, plain), l in all_.items():
        off = np.cumsum([0] + [len(x[1]) for x in l[:-1]]); node(name + ":", mesh(l[0][0], np.concatenate([x[1] for x in l]), np.concatenate([x[2] for x in l]), None if plain else np.concatenate([x[3] for x in l]), np.concatenate([x[4] + o for x, o in zip(l, off)])))
for data in pictures:
    while len(blob) % 4: blob.append(0)
    doc["bufferViews"].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(data))); blob.extend(data); doc["images"].append(dict(bufferView=len(doc["bufferViews"]) - 1, mimeType="image/png" if data[:4] == b"\x89PNG" else "image/webp" if data[8:12] == b"WEBP" else "image/jpeg")); doc["textures"].append(dict(source=len(doc["images"]) - 1))
while len(blob) % 4: blob.append(0)
doc["buffers"] = [dict(byteLength=len(blob))]; js = json.dumps(doc, separators=(",", ":")).encode(); js += b" " * (-len(js) % 4); glb = struct.pack("<4sII", b"glTF", 2, 28 + len(js) + len(blob)) + struct.pack("<I4s", len(js), b"JSON") + js + struct.pack("<I4s", len(blob), b"BIN\0") + bytes(blob)
# Blender's own way from light to colours, as a table: 33 steps of brightness for each of red, green and blue
SIDE, FROM, TO = 33, -11., 6.; line = 2. ** np.linspace(FROM, TO, SIDE); b_, g_, r_ = np.meshgrid(line, line, line, indexing="ij"); px = np.stack([r_, g_, b_, np.ones_like(r_)], -1).reshape(-1, 4).astype(np.float32)
im = bpy.data.images.new("tones", SIDE * SIDE, SIDE, float_buffer=True, alpha=True); im.pixels.foreach_set(px.ravel()); im.update(); S.render.image_settings.file_format = "PNG"; S.render.image_settings.color_mode = "RGB"; S.render.image_settings.color_depth = "16"; S.render.dither_intensity = 0; os.makedirs(target, exist_ok=True); im.save_render(target + "/tones.png", scene=S)
back_ = bpy.data.images.load(os.path.abspath(target + "/tones.png")); back_.colorspace_settings.name = "Non-Color"; a = np.empty(SIDE ** 3 * 4, np.float32); back_.pixels.foreach_get(a); os.remove(target + "/tones.png"); tones = np.round(a.reshape(-1, 4)[:, :3].clip(0, 1) * 65535).astype(np.uint16)
v = S.view_settings; out = dict(fps=S.render.fps, shutter=shutters if len(set(shutters)) > 1 else shutters[:1], cuts=sorted(set(cuts)), tone=dict(side=SIDE, **{"from": FROM, "to": TO}, view=v.view_transform, look=v.look), looks=looks, shots=shots, lamps=lamps, skies=skies, ways=ways, bends=bends, **({"field": field} if any(field) else {}), **({"heaven": heaven or True} if heaven or getattr(film, "HEAVEN", False) else {}), **{k: getattr(film, k.upper()) for k in ("far", "around") if hasattr(film, k.upper())})
os.makedirs(target, exist_ok=True)
for name, data in (("model.glb.gz", glb), ("film.json.gz", json.dumps(out, separators=(",", ":")).encode()), ("moves.bin.gz", bytes(moves)), ("tone.bin.gz", tones.tobytes())):
    if name != "moves.bin.gz" or moves: open(f"{target}/{name}", "wb").write(gzip.compress(data, 9, mtime=0)); print(name, len(data) // 1000, "kB, packed", os.path.getsize(f"{target}/{name}") // 1000, "kB")
print("things", len(things), "nodes", len(doc["nodes"]), "bending", len(bends), "triangles", sum(doc["accessors"][m["primitives"][0]["indices"]]["count"] for m in doc["meshes"]) // 3, "cuts", out["cuts"], "tone", out["tone"], "most lamps", max(map(len, lamps)))
