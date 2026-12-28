# The city of city.py as one GLB that Bloodshot reads, with everything the camera sees between two pictures, and the
# carriages' and the camera's places in tracks.json beside it.   python glb.py 0 DIR/city.glb 685   (2 minutes)
import sys, os, struct, json
import numpy as np
F, OUTF = int(sys.argv[1]), sys.argv[2]; LAST = int(sys.argv[3]) if len(sys.argv) > 3 else F; sys.argv = ["city.py"]; src = os.path.abspath(os.path.dirname(__file__)) + "/city.py"; __file__ = src; text = open(src).read(); text = text.replace("deep = .05 if FULL else 0", "deep = .05 if near_enough(x, z) else 0")
_S = json.load(__import__("gzip").open(os.path.dirname(src) + "/scene.json.gz")); _E = np.array([f["cam"]["eye"] for f in _S["frames"]])
def near_enough(x, z): return np.linalg.norm(_E - (x, 1.5, z), axis=1).min() < 55
exec(compile(text, src, "exec")); s.frame_set(F); before(F)
bin_, views, acc, mats, meshes, nodes = bytearray(), [], [], [], [], []; mkey, skey = {}, {}
def buf(a, typ, mm=False):
    a = np.ascontiguousarray(a); 
    while len(bin_) % 4: bin_.append(0)
    views.append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes)); bin_.extend(a.tobytes()); d = dict(bufferView=len(views) - 1, componentType={"f": 5126, "u": 5125}[a.dtype.kind] if a.dtype != np.uint8 else 5121, count=len(a), type=typ)
    if mm: d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
    if a.dtype == np.uint8: d["normalized"] = True
    acc.append(d); return len(acc) - 1
def material(name, color):
    k = (name, color and tuple(round(v, 3) for v in color))
    if k in mkey: return mkey[k]
    b = M[name].node_tree.nodes["Principled BSDF"].inputs; col = color or (tuple(b["Base Color"].default_value) if name not in ("wall", "roof") else (1, 1, 1, 1)); e = b["Emission Strength"].default_value
    m = dict(name=name, doubleSided=True, pbrMetallicRoughness=dict(baseColorFactor=[min(1, float(v)) for v in col[:3]] + [1], metallicFactor=float(b["Metallic"].default_value), roughnessFactor=float(b["Roughness"].default_value)))
    if name in ("ground", "lawn"): m["pbrMetallicRoughness"]["baseColorFactor"] = list(srgb("#87955a" if name == "ground" else "#869e55"))
    c = float(b["Coat Weight"].default_value); m["extensions"] = {}
    if c: m["extensions"]["KHR_materials_clearcoat"] = dict(clearcoatFactor=c, clearcoatRoughnessFactor=.06)
    if e: m["emissiveFactor"] = [float(v) for v in b["Emission Color"].default_value[:3]]; m["extensions"]["KHR_materials_emissive_strength"] = dict(emissiveStrength=float(e))
    mats.append(m); mkey[k] = len(mats) - 1; return mkey[k]
def streams(me):
    if me.name in skey: return skey[me.name]
    me.calc_loop_triangles(); n = len(me.loop_triangles); lo = np.empty(n * 3, int); me.loop_triangles.foreach_get("loops", lo); mi = np.empty(n, int); me.loop_triangles.foreach_get("material_index", mi); pi = np.empty(n, int); me.loop_triangles.foreach_get("polygon_index", pi)
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get("co", co); vi = np.empty(len(me.loops), int); me.loops.foreach_get("vertex_index", vi); nr = np.empty(len(me.loops) * 3, np.float32); me.corner_normals.foreach_get("vector", nr); tint = None
    if "tint" in me.attributes and len(me.attributes["tint"].data) == len(me.polygons): tint = np.empty(len(me.polygons) * 4, np.float32); me.attributes["tint"].data.foreach_get("color", tint); tint = tint.reshape(-1, 4)
    g = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1).astype(np.float32); co, nr = g(co.reshape(-1, 3)), g(nr.reshape(-1, 3)); out = []
    for k in np.unique(mi):
        sel = mi == k; L = lo.reshape(-1, 3)[sel].ravel(); p, q = co[vi[L]], nr[L]; t = p.reshape(-1, 3, 3); area = np.linalg.norm(np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]), axis=1) > 1e-9; keep = np.repeat(area, 3)
        if near is not None and len(area) > 50000: c_ = t.mean(1); keep = np.repeat(area & near(c_), 3)
        p, q = p[keep], q[keep]; name = me.materials[k].name.split(".")[0]
        if not len(p): continue
        q = (q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)).astype(np.float32); cl = tint is not None and name in ("wall", "roof"); tb = np.round(np.repeat(tint[pi[sel]], 3, 0)[keep] * 255).astype(np.uint8) if cl else None
        row = np.concatenate([np.round(p * 2000).astype(np.int32), np.round(q * 100).astype(np.int32)] + ([tb.astype(np.int32)] if cl else []), 1); row = np.ascontiguousarray(row); vw = row.view(np.dtype((np.void, row.dtype.itemsize * row.shape[1]))).ravel(); _, first, inv = np.unique(vw, return_index=True, return_inverse=True)
        a = dict(POSITION=buf(p[first], "VEC3", True), NORMAL=buf(q[first], "VEC3"))
        if cl: a["COLOR_0"] = buf(tb[first], "VEC4")
        a["idx"] = buf(inv.ravel().astype(np.uint32), "SCALAR"); out.append((name, a))
    skey[me.name] = out; return out
cm = S["frames"][F]["cam"]; looks = []
for k in range(F, LAST + 1, 8): q = S["frames"][k]["cam"]; e_, a_ = np.array(q["eye"]), np.array(q["at"]); looks.append((e_, (a_ - e_) / np.linalg.norm(a_ - e_)))
def near(c, B=400000):
    return np.concatenate([near_(c[i:i + B]) for i in range(0, len(c), B)]) if len(c) else np.zeros(0, bool)
def near_(c): # what the lens can see, plus what throws shadows into it
    out = np.zeros(len(c), bool)
    for e_, fw in looks: v = c - e_; r = np.linalg.norm(v, axis=1); out |= (v @ fw > .52 * r - 6) & (r < 330)
    return out
cars_ = []
if LAST > F: # a moving shot: carriages by number, their places in tracks.json
    wag = iter([o for o in D.objects if o.name.split(".")[0] == "wagon"]); order = []
    for t, T in enumerate(S["trains"]):
        for i in range(T["cars"]): order.append((t, i))
    byname = sorted([o for o in D.objects if o.name.split(".")[0] == "wagon"], key=lambda o: int(o.name.split(".")[1]) if "." in o.name else 0)
    for o, (t, i) in zip(byname, order):
        w_ = [S["frames"][k]["cars"][t][i] for k in range(F, LAST + 1)]
        w_ = [q or (0, -40, 0, 0) for q in w_]
        if near(np.array([p[:3] for p in w_ if p[1] > -10] or [[0, 1e6, 0]])).any(): cars_.append((o.name, w_))
    fr = [dict(eye=S["frames"][k]["cam"]["eye"], at=S["frames"][k]["cam"]["at"], d=S["frames"][k]["cam"]["d"], cars=[c[1][k - F] for c in cars_]) for k in range(F, LAST + 1)]; json.dump(dict(first=F, go=S["cut"]["go"] - F / 30, frames=fr), open(os.path.join(os.path.dirname(OUTF), "tracks.json"), "w")); print("cars", len(cars_))
number = {n: i for i, (n, _) in enumerate(cars_)}
n_obj = 0
for o in D.objects:
    if o.type != "MESH": continue
    wagon_ = LAST > F and o.name.split(".")[0] == "wagon"
    if wagon_ and o.name not in number: continue
    mw = np.array(o.evaluated_get(bpy.context.evaluated_depsgraph_get()).matrix_world) if o.animation_data else np.array(o.matrix_basis if not o.parent else o.matrix_world); c3 = np.array([[mw[0, 3], mw[2, 3], -mw[1, 3]]])
    if not wagon_ and o.name.split(".")[0] not in ("city", "rails") and not near(c3)[0]: continue
    if not wagon_ and mw[2, 3] < -10: continue
    G = np.array([[1, 0, 0, 0], [0, 0, 1, 0], [0, -1, 0, 0], [0, 0, 0, 1.]]); mg = np.eye(4) if wagon_ else G @ mw @ G.T; pr = [dict(attributes={k: v for k, v in a.items() if k != "idx"}, indices=a["idx"], material=material(nm, (tuple(np.round(np.array(o.color) * 60) / 60) if nm == "leaf" else tuple(o.color)) if nm in ("paint", "leaf", "car") else None)) for nm, a in streams(o.data)]
    [(meshes.append(dict(primitives=[q])), nodes.append(dict(name=("t%d:" % number[o.name] if wagon_ else "") + mats[q["material"]]["name"], mesh=len(meshes) - 1, matrix=[float(v) for v in mg.T.ravel()]))) for q in pr]; n_obj += 1
doc = dict(asset=dict(version="2.0"), buffers=[dict(byteLength=len(bin_))], bufferViews=views, accessors=acc, meshes=meshes, materials=mats, nodes=nodes, scenes=[dict(nodes=list(range(len(nodes))))], scene=0)
j = json.dumps(doc).encode(); j += b" " * (-len(j) % 4); bin_ += b"\0" * (-len(bin_) % 4)
open(OUTF, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(bin_)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(bin_), b"BIN\0") + bytes(bin_)); print("objects", n_obj, "MB", len(bin_) / 1e6, "eye", cm, "sig")
