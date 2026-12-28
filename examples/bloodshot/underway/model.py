"""Underway's city as a built model on a table. Writes city.glb and tracks.json.   python model.py plaster|dusk|toy OUT_DIR
Needs numpy only; scene.json.gz holds the film's lines, trains and camera, second by second."""
import gzip, json, math, os, struct, sys, zlib
import numpy as np
STYLE, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(gzip.open(f"{HERE}/scene.json.gz"))
R = np.random.default_rng(11)
X0, X1, Z0, Z1, DOWN = -68., 88., -58., 63., -3.2   # the edges of the model, and how thick its base is
HALF = 6.2                                            # half the river
def river(z): return 26 + 7 * np.sin(z / 34)

# ------------------------------------------------------------------ a GLB out of quads
class Mesh:
    def __init__(s): s.q, s.uv = {}, {}
    def add(s, mat, q, at=(0, 0, 0), turn=0., uv=None):
        q = np.asarray(q, float).reshape(-1, 4, 3); c, k = math.cos(turn), math.sin(turn)
        if uv is None: # each face takes its own piece of the board, its grain along the longer side
            e, f = q[:, 1] - q[:, 0], q[:, 3] - q[:, 0]; le, lf = np.linalg.norm(e, axis=1), np.linalg.norm(f, axis=1); le2 = np.maximum(le, 1e-6); lf2 = np.maximum(lf, 1e-6)
            z = np.zeros(len(q)); d2 = q[:, 2] - q[:, 0]; a = np.stack([z, le, (d2 * e).sum(1) / le2, z], 1); b = np.stack([z, z, lf, lf], 1); w = (lf > le)[:, None]; u, v = np.where(w, b, a), np.where(w, a, b); o = R.random(2) * 40; uv = np.stack([u + o[0], v + o[1]], -1) / 16
        p = np.stack([at[0] + q[..., 0] * c - q[..., 2] * k, at[1] + q[..., 1], at[2] + q[..., 0] * k + q[..., 2] * c], -1)
        s.q.setdefault(mat, []).append(p); s.uv.setdefault(mat, []).append(uv)
    def box(s, mat, at, size, turn=0., cut=.04, taper=1.):
        x, h, z = size[0] / 2, size[1], size[2] / 2; c = min(cut, x / 3, h / 3, z / 3); rings = []
        for y, k, t in ((0, 0, 1), (h - c, 0, taper), (h, c, taper)):
            a, b = x * t - k, z * t - k; r = c; rings.append([(a - r, y, b), (a, y, b - r), (a, y, r - b), (a - r, y, -b), (r - a, y, -b), (-a, y, r - b), (-a, y, b - r), (r - a, y, b)])
        q = [[lo[i], lo[(i + 1) % 8], hi[(i + 1) % 8], hi[i]] for lo, hi in zip(rings, rings[1:]) for i in range(8)]; t = rings[-1]; q += [[t[0], t[1], t[2], t[3]], [t[7], t[0], t[3], t[4]], [t[6], t[7], t[4], t[5]]]; s.add(mat, q, at, turn)
    def turned(s, mat, at, profile, n=20): # a shape from the lathe: (radius, height) pairs
        a = np.arange(n + 1) * math.tau / n; q = []
        for (r0, y0), (r1, y1) in zip(profile, profile[1:]):
            for i in range(n): q.append([(r0 * math.cos(a[i + 1]), y0, r0 * math.sin(a[i + 1])), (r0 * math.cos(a[i]), y0, r0 * math.sin(a[i])), (r1 * math.cos(a[i]), y1, r1 * math.sin(a[i])), (r1 * math.cos(a[i + 1]), y1, r1 * math.sin(a[i + 1]))])
        s.add(mat, q, at)
def png(a):
    h, w, _ = a.shape; raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, -1)], 1).tobytes(); part = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))
    return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + part(b"IDAT", zlib.compress(raw, 6)) + part(b"IEND", b"")
def grain(seed, side=1024): # wood along u: stretched noise that bends the rings, fine pores; repeats without a seam. Only light and dark, the colour comes from the look
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((side, side))); ky, kx = np.meshgrid(np.fft.fftfreq(side) * side, np.fft.fftfreq(side) * side, indexing="ij")
    def field(sx, sy): z = np.fft.ifft2(f * np.exp(-(kx / sx) ** 2 - (ky / sy) ** 2)).real; return z / z.std()
    y = np.arange(side)[:, None] / side; rings = .5 + .5 * np.sin(math.tau * (14 * y + .55 * field(2.2, 5))); v = .80 + .13 * rings ** 2 + .035 * field(9, 260) + .03 * field(3, 7); v = np.clip(v, .3, 1); g = np.stack([v, v ** 1.25, v ** 1.6], -1); return np.round(np.clip(g, 0, 1) * 255).astype(np.uint8)
class Glb:
    def __init__(s): s.b = bytearray(); s.v, s.a, s.m, s.me, s.n, s.im = [], [], [], [], [], []; s.names = {}; s.shared = {}
    def raw(s, b):
        s.b.extend(b"\0" * (-len(s.b) % 4)); s.v.append(dict(buffer=0, byteOffset=len(s.b), byteLength=len(b))); s.b.extend(b); return len(s.v) - 1
    def put(s, a, kind, ends=False):
        d = dict(bufferView=s.raw(a.tobytes()), componentType=5126 if a.dtype == np.float32 else 5125, count=len(a), type=kind)
        if ends: d.update(min=a.min(0).tolist(), max=a.max(0).tolist())
        s.a.append(d); return len(s.a) - 1
    def mat(s, name):
        if name not in s.names:
            m = dict(name=name, doubleSided=True, pbrMetallicRoughness=dict(baseColorFactor=[.7, .7, .7, 1], metallicFactor=0., roughnessFactor=.7))
            if name in WOOD:
                k = WOOD[name]; s.im.append(dict(bufferView=s.raw(png(grain(k))), mimeType="image/png")); m["pbrMetallicRoughness"]["baseColorTexture"] = dict(index=len(s.im) - 1)
            s.names[name] = len(s.m); s.m.append(m)
        return s.names[name]
    def parts(s, mesh, smooth=()):
        out = []
        for name, q in mesh.q.items():
            q, uv = np.concatenate(q), np.concatenate(mesh.uv[name]); n = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); nn = np.repeat(n, 4, 0)
            if name in smooth: # neighbouring faces that bend little share their normals
                key = {}; p = np.round(q.reshape(-1, 3) * 4000).astype(int); [key.setdefault(tuple(v), []).append(i // 4) for i, v in enumerate(p)]; keep = n.copy()
                for i, v in enumerate(p): f = np.array(key[tuple(v)]); g = n[f]; m = g[(g @ n[i // 4]) > .72].sum(0); nn[i] = m / max(np.linalg.norm(m), 1e-9)
            tri = [0, 1, 2, 0, 2, 3]; i = (np.arange(len(q))[:, None] * 4 + np.array(tri)).ravel().astype(np.uint32); at = dict(POSITION=s.put(q.reshape(-1, 3).astype(np.float32), "VEC3", True), NORMAL=s.put(nn.astype(np.float32), "VEC3"))
            if name in WOOD: at["TEXCOORD_0"] = s.put(uv.reshape(-1, 2).astype(np.float32), "VEC2")
            s.me.append(dict(primitives=[dict(attributes=at, indices=s.put(i, "SCALAR"), material=s.mat(name))])); out.append((name, len(s.me) - 1))
        return out
    def node(s, parts, prefix="", matrix=None, call=None):
        for name, me in parts:
            nm = (call or {}).get(name, name)
            if nm != name: # the same shape in another paint
                k = (me, nm)
                if k not in s.shared: s.me.append(dict(primitives=[dict(s.me[me]["primitives"][0], material=s.mat(nm))])); s.shared[k] = len(s.me) - 1
                me = s.shared[k]
            d = dict(name=prefix + nm, mesh=me)
            if matrix is not None: d["matrix"] = [float(v) for v in np.asarray(matrix).T.ravel()]
            s.n.append(d)
    def write(s, path):
        doc = dict(asset=dict(version="2.0"), buffers=[dict(byteLength=len(s.b))], bufferViews=s.v, accessors=s.a, materials=s.m, meshes=s.me, nodes=s.n, scenes=[dict(nodes=list(range(len(s.n))))], scene=0)
        if s.im: doc.update(images=s.im, textures=[dict(source=i, sampler=0) for i in range(len(s.im))], samplers=[dict(wrapS=10497, wrapT=10497)])
        j = json.dumps(doc).encode(); j += b" " * (-len(j) % 4); b = bytes(s.b) + b"\0" * (-len(s.b) % 4); open(path, "wb").write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(b), b"BIN\0") + b); print(path, round(len(b) / 1e6), "MB,", len(s.n), "parts")
WOOD = dict(base=1, edge=2, wood=4, walnut=5, timber=6)
if STYLE == "toy": WOOD.update(plaster=7, slab=8)
g, city = Glb(), Mesh()

# ------------------------------------------------------------------ base, river, table
zs = np.linspace(Z0, Z1, 90); a, b = zs[:-1], zs[1:]; L = lambda *p: np.stack([np.stack([np.broadcast_to(x, a.shape), np.broadcast_to(y, a.shape), z], -1) for x, y, z in p], 1)
for side in (-1, 1):
    edge = X0 if side < 0 else X1; bank = lambda z: river(z) + side * HALF; q = L((edge, 0, a), (edge, 0, b), (bank(b), 0, b), (bank(a), 0, a)); city.add("base", q, uv=np.stack([q[..., 0], q[..., 2]], -1) / 26)
    city.add("edge", L((bank(a), 0, a), (bank(b), 0, b), (bank(b), -1.2, b), (bank(a), -1.2, a)))
    for k, (y0, y1, o) in enumerate(((0, -.9, 0), (-.9, -1.0, -.05), (-1.0, -1.9, 0), (-1.9, -2.0, -.05), (-2.0, DOWN, 0))): city.add("edge" if k % 2 == 0 else "walnut", [[(edge + side * o, y0, Z0), (edge + side * o, y0, Z1), (edge + side * o, y1, Z1), (edge + side * o, y1, Z0)]])
    for z, m in ((Z0, 1), (Z1, -1)):
        for k, (y0, y1, o) in enumerate(((0, -.9, 0), (-.9, -1.0, .05), (-1.0, -1.9, 0), (-1.9, -2.0, .05), (-2.0, DOWN, 0))): zz = z + m * o; city.add("edge" if k % 2 == 0 else "walnut", [[(edge, y0, zz), (river(z) + side * HALF, y0, zz), (river(z) + side * HALF, y1, zz), (edge, y1, zz)]])
city.add("water", L((river(a) - HALF, -.42, a), (river(b) - HALF, -.42, b), (river(b) + HALF, -.42, b), (river(a) + HALF, -.42, a)))
for z in (Z0, Z1): city.add("water", [[(river(z) - HALF, -.42, z), (river(z) + HALF, -.42, z), (river(z) + HALF, DOWN, z), (river(z) - HALF, DOWN, z)]])
T = 420; q = np.array([[(-T, DOWN, T), (T, DOWN, T), (T, DOWN, -T), (-T, DOWN, -T)]], float); city.add("table", q)

# ------------------------------------------------------------------ where a house may stand, and how high it may be
lin = [np.array(l["pts"]) for l in S["lines"]]; allp = np.concatenate([l[::2, :2] for l in lin]); inside = lambda x, z, m=0.: (x > X0 + m) & (x < X1 - m) & (z > Z0 + m) & (z < Z1 - m); allp = allp[inside(allp[:, 0], allp[:, 1], -3)]
plat = [(x, z, turn) for x, y, z, turn, wd, *_ in np.array(S["deck"]).reshape(-1, 12) if abs(wd - 9) < 1e-6]
sight = []
for f in S["frames"][::4]:
    e, t = np.array(f["cam"]["eye"]), np.array(f["cam"]["at"]); far = np.linalg.norm(t - e)
    for k in np.linspace(0, .92, 16): p = e + (t - e) * k; sight.append((*p, 1.6 + .11 * far * k))
sight = np.array(sight)
def lid(x, z): # houses stay out of the way between lens and train
    d = np.hypot(sight[:, 0] - x, sight[:, 2] - z); n = d < sight[:, 3] + 1.; return min(30., (sight[n, 1] - 1.).min()) if n.any() else 30.
def clear(x, z, w, d, turn, room):
    u, v = np.meshgrid(np.linspace(-w / 2, w / 2, 5), np.linspace(-d / 2, d / 2, 5)); c, k = math.cos(turn), math.sin(turn); X, Z = x + u * c - v * k, z + u * k + v * c
    if not inside(X, Z, 1.1).all() or (np.abs(X - river(Z)) < HALF + .9).any(): return False
    return ((allp[:, None, 0] - X.ravel()) ** 2 + (allp[:, None, 1] - Z.ravel()) ** 2).min() > room ** 2
eyes = np.array([f["cam"]["eye"] for f in S["frames"]][::3])
def lens(x, z): return np.linalg.norm(eyes - (x, 1.5, z), axis=1).min()

def house(x, z, w, h, d, turn, mat="plaster", roof="flat", y=.12, cut=.045, rows=None, q=None):
    """A block with bevelled edges and, near the lens, windows cut into it. In the dusk look the cuts are glazed and some of them lit."""
    q = R.random() if q is None else q; at = (x, y, z)
    if STYLE == "toy": R.random(3)
    if STYLE == "toy" or lens(x, z) > (75 if STYLE == "plaster" else 400): city.box(mat, at, (w, h, d), turn, cut * (1.6 if STYLE == "toy" else 1))
    else:
        c = cut; m = Mesh(); X, Z = w / 2, d / 2
        for a, b in ((1, 1), (1, -1), (-1, -1), (-1, 1)): city.add(mat, [[(a * X, 0, b * (Z - c)), (a * (X - c), 0, b * Z), (a * (X - c), h - c, b * Z), (a * X, h - c, b * (Z - c))]], at, turn)
        P = lambda k, y_: [(X - c - k, y_, Z - k), (X - k, y_, Z - c - k), (X - k, y_, k + c - Z), (X - c - k, y_, k - Z), (c + k - X, y_, k - Z), (k - X, y_, k + c - Z), (k - X, y_, Z - c - k), (c + k - X, y_, Z - k)]; lo, hi = P(0, h - c), P(c, h); city.add(mat, [[lo[i], lo[(i + 1) % 8], hi[(i + 1) % 8], hi[i]] for i in range(8)] + [[hi[0], hi[1], hi[2], hi[3]], [hi[7], hi[0], hi[3], hi[4]], [hi[6], hi[7], hi[4], hi[5]]], at, turn)
        rows_ = rows or max(1, round((h - .3) / .52)); y0, y1 = .24, h - .14; ch = (y1 - y0) / rows_; tall = q > .6; a0, a1 = ((.12, .88) if q > .85 else (.3, .7) if tall else (.26, .74)); v0, v1 = ((.14, .9) if tall else (.24, .8)); e = -.07
        for s_, (W, D) in enumerate(((w, Z), (w, Z), (d, X), (d, X))):
            W -= 2 * c; n = max(1, round(W / (.62 if q <= .85 else 1.1))); cw = W / n; put = [lambda p, D=D: np.stack([p[..., 0], p[..., 1], D + p[..., 2]], -1), lambda p, D=D: np.stack([-p[..., 0], p[..., 1], -D - p[..., 2]], -1), lambda p, D=D: np.stack([D + p[..., 2], p[..., 1], -p[..., 0]], -1), lambda p, D=D: np.stack([-D - p[..., 2], p[..., 1], p[..., 0]], -1)][s_]
            for r0, r1 in ((0, y0), (y1, h - c)): city.add(mat, put(np.array([[(-W / 2, r0, 0), (W / 2, r0, 0), (W / 2, r1, 0), (-W / 2, r1, 0)]], float)), at, turn)
            GX, GY = [v.ravel() for v in np.meshgrid(-W / 2 + np.arange(n) * cw, y0 + np.arange(rows_) * ch)]; Q = lambda *p: np.stack([np.stack([GX + a * cw, GY + b * ch, np.full(len(GX), k)], -1) for a, b, k in p], 1)
            fr = [Q((0, 0, 0), (1, 0, 0), (a1, v0, 0), (a0, v0, 0)), Q((1, 0, 0), (1, 1, 0), (a1, v1, 0), (a1, v0, 0)), Q((1, 1, 0), (0, 1, 0), (a0, v1, 0), (a1, v1, 0)), Q((0, 1, 0), (0, 0, 0), (a0, v0, 0), (a0, v1, 0)), Q((a0, v0, 0), (a1, v0, 0), (a1, v0, e), (a0, v0, e)), Q((a1, v0, 0), (a1, v1, 0), (a1, v1, e), (a1, v0, e)), Q((a1, v1, 0), (a0, v1, 0), (a0, v1, e), (a1, v1, e)), Q((a0, v1, 0), (a0, v0, 0), (a0, v0, e), (a0, v1, e))]; city.add(mat, put(np.concatenate(fr)), at, turn); pane = put(Q((a0, v0, e), (a1, v0, e), (a1, v1, e), (a0, v1, e)))
            if STYLE == "dusk":
                on = R.random(len(pane)); share = .26 + .3 * (q > .5); [city.add(k, pane[w_], at, turn) for k, w_ in (("lit", on < share * .7), ("lit2", (on >= share * .7) & (on < share)), ("pane", on >= share)) if w_.any()]
            else: city.add("slot", pane, at, turn)
    if roof == "gable": # a folded card roof along d
        e, t = .09, w * (.42 + .16 * q); X, Z = w / 2 + e, d / 2 + e; th = .06; r = [[(X, h - e * .8, Z), (X, h - e * .8, -Z), (0, h + t, -Z), (0, h + t, Z)], [(-X, h - e * .8, -Z), (-X, h - e * .8, Z), (0, h + t, Z), (0, h + t, -Z)]]; r += [[(X, h - e * .8 - th, Z), (X, h - e * .8 - th, -Z), (X, h - e * .8, -Z), (X, h - e * .8, Z)], [(-X, h - e * .8 - th, -Z), (-X, h - e * .8 - th, Z), (-X, h - e * .8, Z), (-X, h - e * .8, -Z)]]
        for m in (-1, 1): r += [[(X, h - e * .8 - th, m * Z), (X, h - e * .8, m * Z), (0, h + t, m * Z), (0, h + t - th, m * Z)], [(-X, h - e * .8, m * Z), (-X, h - e * .8 - th, m * Z), (0, h + t - th, m * Z), (0, h + t, m * Z)]]
        city.add("roof", r, at, turn); G = [[(w / 2, h - .05, m * d / 2), (-w / 2, h - .05, m * d / 2), (0, h + t - .05, m * d / 2), (0, h + t - .05, m * d / 2)] for m in (-1, 1)]; city.add(mat, G, at, turn)
    elif w > 1.2 and d > 1.2 and STYLE != "toy": # a set-back lid, so that no roof is a bare square
        c, k = math.cos(turn), math.sin(turn); px, pz = (q - .5) * w * .3, (R.random() - .5) * d * .3; city.box(mat, (x + px * c - pz * k, y + h, z + px * k + pz * c), (w * .42, .16 + .2 * q, d * .34), turn, .03)

# ------------------------------------------------------------------ blocks in groups: old town, courtyards, slabs, towers, parks, squares
def wave(x, z, k): return math.sin(x / 17 + k) * math.cos(z / 13 + 2.1 * k) + .6 * math.sin((x + z) / 23 + 3 * k)
DOWNTOWN = np.array((4., -36.)); trees, count, slabs, built = [], {}, [], []
for i in range(-20, 21):
    for j in range(-12, 13):
        gx, gz = i * 7.4, j * 11.6; east = gx > 26; t = .42 if east else -.12; c, k = math.cos(t), math.sin(t); at = lambda u, v: (gx * c - gz * k + u * c - v * k, gx * k + gz * c + u * k + v * c); bx, bz = at(0, 0)
        if (bx > river(bz)) != east: continue
        rand, w1 = R.random(), wave(bx, bz, .7); near = math.exp(-((bx - DOWNTOWN[0]) ** 2 + (bz - DOWNTOWN[1]) ** 2) / 2 / 17 ** 2)
        kind = "tower" if near > .33 else "park" if w1 < -.62 else "square" if rand < .07 else "court" if w1 > .35 else "row" if wave(bx, bz, 2.4) > -.1 else "slabs"
        whole = clear(bx, bz, 6., 10.2, t, 0.) if inside(bx, bz) else False; pieces = [(0, 0, 6., 10.2)] if whole else [(u, v, 2.92, 3.32) for u in (-1.54, 1.54) for v in (-3.44, 0, 3.44)]; laid = []
        for u, v, w, d in pieces:
            p = at(u, v)
            if clear(*p, w, d, t, 0.): city.box("green" if kind == "park" else "slab", (p[0], 0, p[1]), (w, .12, d), t, .035); laid.append((u, v))
        if not laid: continue
        if whole: slabs.append((bx, bz, t))
        count[kind] = count.get(kind, 0) + 1
        def put(u, v, w, h, d, turn=0., room=2.1, **kw):
            p = at(u, v); top = lid(*p)
            if not clear(*p, w, d, t + turn, room): return False
            if not any(abs(u - a_) < 3.1 and abs(v - b_) < 5.2 for a_, b_ in laid): return False
            if kw.get("roof") == "gable": top -= w * .5
            if top < .7: return False
            house(*p, w, min(h, top), d, t + turn, **kw); built.append(p); return True
        mat = "wood" if R.random() < .13 else "plaster"
        if kind == "row": # terraces of narrow gabled houses, shoulder to shoulder
            for u in (-1.75, 1.75):
                v = -4.7; base = 1.0 + .7 * R.random()
                while v < 4.2:
                    d = 1.15 + .5 * R.random(); h = base + .55 * R.random()
                    if v + d > 4.8: break
                    put(u, v + d / 2, d - .02, h, 1.9 + .25 * R.random(), turn=math.pi / 2, roof="gable", mat="wood" if R.random() < .1 else "plaster"); v += d
        elif kind == "court":
            h = 1.6 + 1.1 * R.random(); [put(u, v, w, h + dh, d, mat=mat) for u, v, w, d, dh in ((-2.05, 0, 1.5, 9.4, 0), (2.05, 0, 1.5, 9.4, .0), (0, -3.95, 2.56, 1.5, .5), (0, 3.95, 2.56, 1.5, -.4))]
            [trees.append((*at(R.normal(0, .45), R.normal(0, 1.4)), .75 + .4 * R.random())) for _ in range(3)]
        elif kind == "slabs":
            h = 1.8 + 1.6 * R.random(); [put(o, v, 4.6, h * f, 1.5, mat=mat) for o, v, f in ((-.3, -3.4, 1), (.3, 0, .8), (-.3, 3.4, .62))]; [trees.append((*at((R.random() - .5) * 5, v + (R.random() - .5) * .6), .6 + .4 * R.random())) for v in (-1.7, 1.7) for _ in range(3)]
        elif kind == "tower":
            h = (3.2 + 8.2 * near * (.55 + .75 * R.random())); put(0, 0, 5.2, .9, 8.6, mat=mat); u, v = (R.random() - .5) * 1.4, (R.random() - .5) * 3.; w, d = 2.3 + .7 * R.random(), 2.4 + 1.2 * R.random()
            if put(u, v, w, h, d, mat=mat) and h > 7 and lid(*at(u, v)) > h + 3: put(u, v, w * .62, h + 1.7, d * .62, mat=mat)
            if R.random() < .6: put(-u, v + (4 if v < 0 else -4), 2.1, h * .5, 2.2, mat="plaster")
        elif kind == "square":
            if R.random() < .5: put(0, 0, 2.2, 1.5, 4.4, roof="gable", mat="walnut", q=.95) and put(0, 2.9, 1.3, 3.6, 1.3, mat="walnut", q=.2)
            [trees.append((*at(u, v), .8)) for u in (-2.3, 2.3) for v in (-4, -2, 0, 2, 4)]
        else: # a park: trees in clumps round a clearing
            for _ in range(4):
                u, v = (R.random() - .5) * 4.4, (R.random() - .5) * 8; [trees.append((*at(u + R.normal(0, .6), v + R.normal(0, .8)), .6 + .75 * R.random())) for _ in range(5)]
        if whole and lens(bx, bz) < 40 and kind != "park":
            for _ in range(14):
                p = at((R.random() - .5) * 5, (R.random() - .5) * 9)
                if all(math.hypot(p[0] - a_, p[1] - b_) > 1.9 for a_, b_ in built[-40:]): trees.append((*p, .7 + .5 * R.random()))
print(count)
def tree(kind):
    m = Mesh(); m.turned("pin", (0, 0, 0), [(.035, 0), (.035, .55)], 8)
    if kind == 0: r = .34; m.turned("leaf", (0, 0, 0), [(r * math.sin(a), .72 - r * math.cos(a)) for a in np.linspace(0, math.pi, 13)], 22)
    if kind == 1: r = .3; m.turned("leaf", (0, 0, 0), [(r * math.sin(a), .78 - .46 * math.cos(a)) for a in np.linspace(0, math.pi, 13)], 22)
    if kind == 2: m.turned("leaf2", (0, 0, 0), [(0, .28), (.27, .28), (.29, .31), (.27, .37), (.02, 1.3), (0, 1.32)], 22)
    return g.parts(m, ("leaf", "leaf2", "pin"))
TREE = [tree(k) for k in range(3)]; done = []
for x, z, h in trees:
    if not clear(x, z, .6, .6, 0, 1.35) or any((x - a) ** 2 + (z - b) ** 2 < .3 for a, b in done[-60:]): continue
    done.append((x, z)); k = 2 if wave(x, z, 5.) > .5 else int(R.random() < .35); h = min(h, max(.3, lid(x, z) - .5)); g.node(TREE[k], "", np.array([[h, 0, 0, x], [0, h, 0, .1], [0, 0, h, z], [0, 0, 0, 1.]]))
print("trees", len(done))

# ------------------------------------------------------------------ the lines, the portals at the model's edge
NAME = {"#ee4e34": "red", "#2f6fe0": "blue", "#1f9d62": "green", "#f2b01e": "yellow", "#8a4fd0": "purple"}
for l, p in zip(S["lines"], lin):
    y = l["high"]; ok = inside(p[:, 0], p[:, 1], 1.7); e = np.flatnonzero(np.diff(ok.astype(int))); runs = np.split(np.arange(len(p)), e + 1)
    for run in runs:
        if not ok[run[0]] or len(run) < 4: continue
        q = p[run]; x, z, dx, dz = q.T
        def sweep(profile, m):
            for (a_, b_), (c_, d_) in zip(profile, profile[1:]):
                A = np.stack([x - dz * a_, np.full(len(x), y + b_), z + dx * a_], -1); B = np.stack([x - dz * c_, np.full(len(x), y + d_), z + dx * c_], -1); city.add(m, np.stack([A[:-1], A[1:], B[1:], B[:-1]], 1))
        sweep([(.80, 0), (.80, .09), (.84, .11), (.92, .11), (.96, .08), (.96, -.2), (.7, -.34), (-.7, -.34), (-.96, -.2), (-.96, .08), (-.92, .11), (-.84, .11), (-.80, .09), (-.80, 0)], "deck"); sweep([(.8, 0), (-.8, 0)], "bed"); c_ = "line_" + NAME[l["colour"]]
        for m in (-1, 1): sweep([(m * .925, .112), (m * .835, .112)] if m > 0 else [(m * .835, .112), (m * .925, .112)], c_); sweep([(m * .962, -.02), (m * .962, -.15)], c_)
        for m in (-.65, -.3, .3, .65): sweep([(m + .024, 0), (m + .024, .05), (m - .024, .05), (m - .024, 0)], "rail")
        s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(z)))])
        for k in np.arange(.2, s[-1], .32):
            X, Z, U, V = (np.interp(k, s, c) for c in (x, z, dx, dz)); [city.box("timber", (X - V * m, y - .015, Z + U * m), (.12, .035, .54), math.atan2(V, U), .008) for m in (-.475, .475)]
        for n in (0, -1):
            X, Z, U, V = q[n]; t = math.atan2(V, U); m = 1 if n else -1; city.box("walnut", (X, 0, Z), (3.3, y + 1.75, 2.7), t, .07); w = 1.68; city.add("dark", [[(-m * w, y - .02, -.82), (-m * w, y - .02, .82), (-m * w, y + 1.2, .82), (-m * w, y + 1.2, -.82)]], (X, 0, Z), t); 
for x, y, z, turn, wd, h, dp, *_ in np.array(S["deck"]).reshape(-1, 12):
    if not inside(x, z, 2.6): continue
    if abs(wd - .32) < 1e-6:
        wet = abs(x - river(z)) < HALF; city.turned("pier", (x, -.42 if wet else 0, z), [(.34, 0), (.34, .1), (.3, .13), (.2, .2), (.17, h - .75), (.2, h - .6), (.3, h - .45)], 24); city.box("pier", (x, h - .46, z), (.5, .3, 1.5), turn, .05); city.turned("pier", (x, 0, z), [(.34, .1), (.0, .1)], 12)
    elif abs(wd - 9) < 1e-6: city.box("deck", (x, y - .12, z), (wd, h + .1, dp), turn, .05); city.box("wood", (x, y + h - .02, z), (wd - .1, .03, dp - .16), turn, .01)
def figure(k):
    m = Mesh(); m.turned("peg%d" % k, (0, 0, 0), [(.0, 0), (.085, 0), (.09, .02), (.075, .2), (.05, .33), (.035, .355)] + [(.068 * math.sin(a), .42 - .068 * math.cos(a)) for a in np.linspace(.5, math.pi, 8)], 14); return g.parts(m, ("peg%d" % k,))
PEG = [figure(k) for k in range(3)]; folk = 0
def stand(x, y, z):
    global folk
    k = .92 + .2 * R.random(); g.node(PEG[int(R.random() * 3)], "", np.array([[k, 0, 0, x], [0, k, 0, y], [0, 0, k, z], [0, 0, 0, 1.]])); folk += 1
for x, y, z, turn, wd, h, dp, *_ in np.array(S["deck"]).reshape(-1, 12): # people wait on the platforms, in twos and threes
    if abs(wd - 9) > 1e-6 or not inside(x, z, 6): continue
    c, k = math.cos(turn), math.sin(turn)
    for _ in range(7):
        u0 = (R.random() - .5) * 8
        for _ in range(int(1 + R.random() * 3)): u, v = np.clip(u0 + R.normal(0, .3), -4.3, 4.3), (R.random() - .5) * dp * .6; stand(x + u * c - v * k, y + h + .01, z + u * k + v * c)
for x, z, t in slabs: # and in the streets and squares, where the lens comes close
    if lens(x, z) > 26: continue
    c, k = math.cos(t), math.sin(t)
    for _ in range(3):
        u0, v0 = (R.random() - .5) * 5.4, (R.random() - .5) * 9.4
        for _ in range(int(1 + R.random() * 3)):
            u, v = u0 + R.normal(0, .3), v0 + R.normal(0, .3); X, Z = x + u * c - v * k, z + u * k + v * c
            if abs(u) < 2.9 and abs(v) < 5 and clear(X, Z, .2, .2, 0, 1.2) and all(abs(X - a) > 1.7 or abs(Z - b) > 1.7 for a, b in built) and all(abs(X - a) + abs(Z - b) > .5 for a, b in done): stand(X, .12, Z)
print("figures", folk)
g.node(g.parts(city, ("pier",)))

# ------------------------------------------------------------------ a carriage, lacquered; the signal
def wagon(first):
    h = Mesh(); a, b = .37, 1.1; ring = [(.33, .09), (.355, .105), (a, .14), (a, .70), (a * .985, .79), (a * .93, .87), (a * .8, .93), (a * .5, .967), (0, .975)]; ring += [(-u, v) for u, v in ring[-2::-1]]
    caps = [(b - .10, 1.), (b - .045, .985), (b - .01, .95), (b, .90)]; sec = lambda x, k: [(x, .5 + (v - .5) * k, u * k) for u, v in ring]
    xs = [(-x, k) for x, k in caps[::-1]] + caps; body = [sec(x, k) for x, k in xs]; h.add("paint", [[A[i], B[i], B[i + 1], A[i + 1]] for A, B in zip(body, body[1:]) for i in range(len(ring) - 1)])
    for A in (body[0], body[-1]): h.add("paint", [[A[i], A[i + 1], A[-2 - i], A[-1 - i]] for i in range(len(ring) // 2)])
    for m in (-1, 1): # one long pane with thin posts, a cream band under it, doors
        f = lambda x0, x1, y0, y1, o: [[(x0, y0, m * (a + o)), (x1, y0, m * (a + o)), (x1, y1, m * (a + o)), (x0, y1, m * (a + o))]]; h.add("cream", f(-.99, .99, .33, .72, .002)); 
        for n in range(9):
            c = -.88 + n * .22; h.add("window", f(c - .088, c + .088, .415, .675, .004))
        for d in (-.66, 0, .66): h.add("dark", f(d - .117, d - .109, .16, .72, .005)); h.add("dark", f(d + .109, d + .117, .16, .72, .005))
    for m in (-1, 1): X = m * (b + .003); h.add("window", [[(X, .42, .25), (X, .42, -.25), (X, .76, -.21), (X, .76, .21)]])
    if first:
        for z in (-.19, .19): h.add("lamp", [[(b + .006, .27 + .045 * math.sin(t), z + .045 * math.cos(t)) for t in (q, q + .5, q + 1.05, q + math.pi)] for q in (0, 1.05, 2.1, math.pi, 4.2, 5.2)])
    h.box("dark", (0, .02, 0), (1.9, .09, .5), cut=.01); h.box("dark", (-1.15, .16, 0), (.22, .55, .46), cut=.01)
    for e in (-.62, .62): h.box("paint", (e, .955, 0), (.56, .05, .36), cut=.02)
    for e in (-.9, -.6, .6, .9):
        for z in (-.33, .29): n = 16; h.add("steel", [[(e, .075, z + .04), (e + .075 * math.cos(t), .075 + .075 * math.sin(t), z + .04), (e + .075 * math.cos(t + .4), .075 + .075 * math.sin(t + .4), z + .04), (e, .075, z + .04)] for t in np.arange(n) * math.tau / n] + [[(e, .075, z), (e + .075 * math.cos(t), .075 + .075 * math.sin(t), z), (e + .075 * math.cos(t + .4), .075 + .075 * math.sin(t + .4), z), (e, .075, z)] for t in np.arange(n) * math.tau / n])
    return g.parts(h, ("paint",))
FRONT, REST = wagon(True), wagon(False); cars = []
for t, T in enumerate(S["trains"]):
    for i in range(T["cars"]):
        way = [f["cars"][t][i] for f in S["frames"]]; way = [w if w and inside(w[0], w[2], 1.7) else (0, -40, 0, 0) for w in way]
        if any(w[1] > -10 for w in way): n = len(cars); cars.append(way); g.node(REST if i else FRONT, f"t{n}:", call={"paint": "paint_" + NAME[S["lines"][T["line"]]["colour"]]})
print("carriages", len(cars))
json.dump(dict(first=0, go=S["cut"]["go"], frames=[dict(eye=f["cam"]["eye"], at=f["cam"]["at"], d=f["cam"]["d"], cars=[c[k] for c in cars]) for k, f in enumerate(S["frames"])]), open(f"{OUT}/tracks.json", "w"))
sx, sy, sz, sa = S["sig"]; h = Mesh(); h.turned("rail", (0, 0, 0), [(.12, 0), (.12, .05), (.045, .08), (.045, 1.5)], 14); h.box("dark", (0, 1.42, 0), (.26, 1.1, .5), cut=.06)
for k, y in (("sig_red", 2.23), ("sig_green", 1.72)):
    n = 24; r = .155; h.add(k, [[(.135, y, 0), (.135, y + r * math.sin(t), -r * math.cos(t)), (.135, y + r * math.sin(t + math.tau / n), -r * math.cos(t + math.tau / n)), (.135, y, 0)] for t in np.arange(n) * math.tau / n]); a = np.linspace(-.2, math.pi + .2, 18); h.add("dark", [[(.13, y + .175 * math.sin(p), .175 * math.cos(p)), (.33, y + .175 * math.sin(p), .175 * math.cos(p)), (.33, y + .175 * math.sin(q), .175 * math.cos(q)), (.13, y + .175 * math.sin(q), .175 * math.cos(q))] for p, q in zip(a, a[1:])])
t = math.atan2(-.62, -.78); c, k = math.cos(-t), math.sin(-t); g.node(g.parts(h), "", np.array([[c, 0, -k, sx], [0, 1, 0, sy], [k, 0, c, sz], [0, 0, 0, 1.]]))
g.write(f"{OUT}/city.glb")
