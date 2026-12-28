import json, math, struct
import numpy as np


def srgb(h):
    return [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]


class Model:
    """Collects flat-sided shapes and writes them as one GLB. A node is called "thing:material" when it moves,
    "material" when it stands still; film.json refers to both names."""

    def __init__(self):
        self.bin, self.views, self.acc, self.mats, self.meshes, self.nodes = bytearray(), [], [], [], [], []
        self.names, self.heaps = {}, {}
        self.smooth, self.calls = {}, {}

    def material(self, name, color, rough=.7, metal=0., coat=0.):
        m = dict(name=name, doubleSided=True, pbrMetallicRoughness=dict(baseColorFactor=[*srgb(color), 1], metallicFactor=metal, roughnessFactor=rough))
        if coat:
            m["extensions"] = dict(KHR_materials_clearcoat=dict(clearcoatFactor=coat, clearcoatRoughnessFactor=.06))
        self.names[name] = len(self.mats)
        self.mats.append(m)

    def quads(self, material, q, thing=""):
        self.heaps.setdefault((thing, material), []).append(np.asarray(q, np.float32).reshape(-1, 4, 3))

    def box(self, material, at, size, thing="", cut=.03):
        """A box standing on `at`, its edges cut off by `cut`: sharp edges look like plastic."""
        x, h, z = size[0] / 2, size[1], size[2] / 2
        c = min(cut, x / 3, h / 3, z / 3)
        rings = []
        for y, k in ((0, c), (c, 0), (h - c, 0), (h, c)):
            a, b, r = x - k, z - k, c if k == 0 else c * .6
            rings.append([(a - r, y, b), (a, y, b - r), (a, y, r - b), (a - r, y, -b), (r - a, y, -b), (-a, y, r - b), (-a, y, b - r), (r - a, y, b)])
        q = []
        for lo, hi in zip(rings, rings[1:]):
            for i in range(8):
                q.append([lo[i], lo[(i + 1) % 8], hi[(i + 1) % 8], hi[i]])
        t = rings[-1]
        q += [[t[0], t[1], t[2], t[3]], [t[0], t[3], t[4], t[7]], [t[4], t[5], t[6], t[7]]]
        self.quads(material, np.array(q) + np.array(at), thing)

    def lathe(self, material, at, profile, thing="", n=28, squash=1.):
        """A round thing from (radius, height) pairs, with soft shading."""
        p = np.array(profile, float)
        a = np.linspace(0, 2 * math.pi, n + 1)
        g = np.stack([p[:, None, 0] * np.cos(a), np.repeat(p[:, None, 1], n + 1, 1), p[:, None, 0] * np.sin(a) * squash], -1)
        d = np.gradient(p, axis=0)
        k = np.stack([d[:, None, 1] * np.cos(a), np.repeat(-d[:, None, 0], n + 1, 1), d[:, None, 1] * np.sin(a)], -1)
        k /= np.maximum(np.linalg.norm(k, axis=-1, keepdims=True), 1e-9)
        f = lambda v: np.stack([v[:-1, :-1], v[1:, :-1], v[1:, 1:], v[:-1, 1:]], 2).reshape(-1, 4, 3)
        q, e = f(g) + np.array(at, float), f(k)
        self.smooth.setdefault((thing, material), []).append((q.astype(np.float32), e.astype(np.float32)))

    def ball(self, material, at, r, thing="", sy=1., n=24):
        t = np.linspace(-math.pi / 2, math.pi / 2, n // 2 + 1)
        self.lathe(material, at, [(max(r * math.cos(x), 1e-4), r * sy * math.sin(x)) for x in t], thing, n)

    def again(self, proto, *things):
        """The same shape for more things: they share its mesh."""
        self.calls.setdefault(proto, []).extend(things)

    def _put(self, a, kind, ends=False):
        while len(self.bin) % 4:
            self.bin.append(0)
        self.views.append(dict(buffer=0, byteOffset=len(self.bin), byteLength=a.nbytes))
        self.bin.extend(a.tobytes())
        d = dict(bufferView=len(self.views) - 1, componentType=5126 if a.dtype == np.float32 else 5125, count=len(a), type=kind)
        if ends:
            d["min"], d["max"] = a.min(0).tolist(), a.max(0).tolist()
        self.acc.append(d)
        return len(self.acc) - 1

    def write(self, path):
        for key in dict.fromkeys([*self.heaps, *self.smooth]):
            thing, material = key
            qs, ns = [], []
            if key in self.heaps:
                q = np.concatenate(self.heaps[key])
                n = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])
                n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
                qs.append(q), ns.append(np.repeat(n[:, None], 4, 1))
            for q, n in self.smooth.get(key, []):
                qs.append(q), ns.append(n)
            q, n = np.concatenate(qs), np.concatenate(ns).astype(np.float32)
            i = (np.arange(len(q))[:, None] * 4 + np.array([0, 1, 2, 0, 2, 3])).ravel().astype(np.uint32)
            prim = dict(attributes=dict(POSITION=self._put(q.reshape(-1, 3).astype(np.float32), "VEC3", True), NORMAL=self._put(n.reshape(-1, 3), "VEC3")), indices=self._put(i, "SCALAR"), material=self.names[material])
            self.meshes.append(dict(primitives=[prim]))
            for t in self.calls.get(thing, [thing]) if thing else [""]:
                self.nodes.append(dict(name=f"{t}:{material}" if t else material, mesh=len(self.meshes) - 1))
        doc = dict(asset=dict(version="2.0"), buffers=[dict(byteLength=len(self.bin))], bufferViews=self.views, accessors=self.acc, materials=self.mats, meshes=self.meshes, nodes=self.nodes, scenes=[dict(nodes=list(range(len(self.nodes))))], scene=0)
        j = json.dumps(doc).encode()
        j += b" " * (-len(j) % 4)
        b = bytes(self.bin) + b"\0" * (-len(self.bin) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(b), b"BIN\0") + b)
