"""A small set to start from: a red train passes a signal among little houses. Writes model.glb and film.json.

    python3 make.py && player --size 640x360 --scale 1 --stills look --at f0,f45,f89

Needs numpy only. Metres, y is up. Change the shapes, the ways and the camera; the player stays the same.
"""
import json, math, struct, sys
import numpy as np

FPS, LONG = 30, 3.0
N = int(FPS * LONG)


def srgb(h):
    return [((int(h[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]


class Model:
    """Collects flat-sided shapes and writes them as one GLB. A node is called "thing:material" when it moves,
    "material" when it stands still; film.json refers to both names."""

    def __init__(self):
        self.bin, self.views, self.acc, self.mats, self.meshes, self.nodes = bytearray(), [], [], [], [], []
        self.names, self.heaps = {}, {}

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
        for (thing, material), heap in self.heaps.items():
            q = np.concatenate(heap)
            n = np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])
            n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            i = (np.arange(len(q))[:, None] * 4 + np.array([0, 1, 2, 0, 2, 3])).ravel().astype(np.uint32)
            prim = dict(attributes=dict(POSITION=self._put(q.reshape(-1, 3), "VEC3", True), NORMAL=self._put(np.repeat(n, 4, 0).astype(np.float32), "VEC3")), indices=self._put(i, "SCALAR"), material=self.names[material])
            self.meshes.append(dict(primitives=[prim]))
            self.nodes.append(dict(name=f"{thing}:{material}" if thing else material, mesh=len(self.meshes) - 1))
        doc = dict(asset=dict(version="2.0"), buffers=[dict(byteLength=len(self.bin))], bufferViews=self.views, accessors=self.acc, materials=self.mats, meshes=self.meshes, nodes=self.nodes, scenes=[dict(nodes=list(range(len(self.nodes))))], scene=0)
        j = json.dumps(doc).encode()
        j += b" " * (-len(j) % 4)
        b = bytes(self.bin) + b"\0" * (-len(self.bin) % 4)
        with open(path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(b)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(b), b"BIN\0") + b)


def main():
    m, r = Model(), np.random.default_rng(4)
    for name, color, *how in (
        ("grass", "#7f9a4e", 1.), ("stone", "#cdc2b0", .8), ("wall", "#e6dccb", .85), ("brick", "#d6a88a", .85), ("roof", "#8d8479", .8),
        ("glass", "#1c2830", .08), ("red", "#f0582c", .35, 0., .7), ("pale", "#e4e2da", .4), ("dark", "#1b1b1f", .6), ("steel", "#b9b6b0", .28, 1.),
        ("stop", "#2a0a06", .4), ("start", "#06240f", .4)):
        m.material(name, color, *how)

    m.quads("grass", [[(-90, 0, 90), (90, 0, 90), (90, 0, -90), (-90, 0, -90)]])
    m.box("stone", (0, 0, 0), (90, .35, 2.4))
    for z in (-.5, .5):
        m.box("steel", (0, .35, z), (90, .08, .06), cut=.01)
    for x in np.arange(-45, 45, .6):
        m.box("dark", (x, .33, 0), (.2, .06, 1.7), cut=.01)
    for x in np.arange(-40, 40, 5.):
        for z in (-7, -13, -19):
            w, h, d = 3 + r.random(), 2.5 + 4 * r.random(), 3 + r.random()
            at = (x + r.random(), 0, z)
            m.box("wall" if r.random() < .6 else "brick", at, (w, h, d))
            m.box("roof", (at[0], h, z), (w + .3, .2, d + .3))
            for wx in np.arange(-w / 2 + .5, w / 2 - .3, .8):
                for y in np.arange(.7, h - .8, 1.1):
                    m.box("glass", (at[0] + wx, y, z + d / 2), (.45, .6, .04), cut=.005)

    for i in range(3):  # carriages, around their own middle
        t = f"car{i}"
        m.box("dark", (0, .1, 0), (3.6, .3, 1.1), t)
        m.box("red", (0, .35, 0), (4, .65, 1.4), t, .1)
        m.box("pale", (0, .98, 0), (3.96, .6, 1.36), t)
        m.box("red", (0, 1.55, 0), (4, .3, 1.4), t, .12)
        for x in np.arange(-1.6, 1.7, .4):
            m.box("glass", (x, 1.05, 0), (.28, .42, 1.4), t, .01)

    m.box("dark", (4.5, 0, 2.2), (.12, 2.2, .12))
    m.box("dark", (4.5, 2.1, 2.2), (.5, 1.2, .3), cut=.05)
    m.box("stop", (4.5, 2.8, 2.36), (.3, .3, .06), cut=.02)
    m.box("start", (4.5, 2.3, 2.36), (.3, .3, .06), cut=.02)
    m.write("model.glb")

    go = N // 3  # the light turns green, and the train sets off
    along = [0 if f < go else 2.4 * ((f - go) / FPS) ** 2 for f in range(N)]
    film = dict(
        title="A small set", fps=FPS,
        shots=[dict(eye=[9 - 2 * f / N, 6.5, 11 - 1.5 * f / N], at=[1.5 + 1.0 * f / N, 1.2, 0], fov=34, lens=.004) for f in range(N)],
        ways=[dict(name=f"car{i}", at=[[1.6 - 4.15 * i + a, .42, 0, 0] for a in along]) for i in range(3)],
        looks=dict(
            grass=dict(mottle=.4, micro_bump=.35, scale=.6, rich=1.05), stone=dict(mottle=.35, micro_bump=.15, scale=1.6, streaks=.14, grime=.3),
            wall=dict(mottle=.35, micro_bump=.1, scale=1.2, streaks=.2), brick=dict(mottle=.35, micro_bump=.1, scale=1.2, streaks=.2), red=dict(mottle=.12, scale=3, roughness_breakup=.3),
            stop=dict(glow=[1, .023, .009], glow_at=[14 if f < go else 0 for f in range(N)]), start=dict(glow=[.01, .8, .18], glow_at=[0 if f < go else 14 for f in range(N)])),
        haze=dict(density=.01, start=15, most=.3, color=[.8, .72, .58]))
    json.dump(film, open("film.json", "w"))
    print(f"{N} pictures, {len(m.nodes)} parts")


main()
