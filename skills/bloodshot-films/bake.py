"""Puts the wear of film.json's looks into picture tiles inside the model, for machines whose graphics card can't work it out.

    python3 bake.py model.glb film.json OUT_DIR        writes OUT_DIR/model.glb and OUT_DIR/film.json

Bloodshot works out wear while it draws on a Mac and on a processor, but not on a graphics card under Linux: there a film
with `mottle` or `micro_bump` falls back to the processor. Tiles work everywhere. Streaks, grime and dark corners are left
out. Needs numpy only.
"""
import json, os, struct, sys, zlib
import numpy as np

SIDE, CYCLES = 1024, 16  # a tile's pixels, and how many of the noise's cycles it holds


def png(a):
    h, w, _ = a.shape
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, -1)], 1).tobytes()
    part = lambda k, d: struct.pack(">I", len(d)) + k + d + struct.pack(">I", zlib.crc32(k + d))
    return b"\x89PNG\r\n\x1a\n" + part(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + part(b"IDAT", zlib.compress(raw, 6)) + part(b"IEND", b"")


def noise(seed):
    """Smooth noise in three octaves that repeats without a seam, from -1 to 1."""
    r, out = np.random.default_rng(seed), np.zeros((SIDE, SIDE), np.float32)
    for o in range(3):
        n = CYCLES << o
        g = r.uniform(-1, 1, (n, n)).astype(np.float32)
        x = np.arange(SIDE) * n / SIDE
        i = x.astype(int)
        f = x - i
        f = (f * f * (3 - 2 * f)).astype(np.float32)
        j = (i + 1) % n
        rows = g[i] * (1 - f)[:, None] + g[j] * f[:, None]
        out += (rows[:, i] * (1 - f) + rows[:, j] * f) * .5 ** o
    return out / 1.75


def main(glb, film_path, out):
    data = open(glb, "rb").read()
    n = struct.unpack_from("<I", data, 12)[0]
    doc, film, blob = json.loads(data[20:20 + n]), json.load(open(film_path)), bytearray(data[28 + n:])
    looks = film.get("looks") or {}
    doc.setdefault("images", []), doc.setdefault("textures", []), doc.setdefault("samplers", [dict(wrapS=10497, wrapT=10497)])

    def put(b):
        while len(blob) % 4:
            blob.append(0)
        doc["bufferViews"].append(dict(buffer=0, byteOffset=len(blob), byteLength=len(b)))
        blob.extend(b)
        return len(doc["bufferViews"]) - 1

    def picture(a):
        doc["images"].append(dict(bufferView=put(png(a)), mimeType="image/png"))
        doc["textures"].append(dict(source=len(doc["images"]) - 1, sampler=0))
        return dict(index=len(doc["textures"]) - 1)

    def read(k):
        a = doc["accessors"][k]
        v = doc["bufferViews"][a["bufferView"]]
        return np.frombuffer(blob, np.float32, a["count"] * 3, v.get("byteOffset", 0) + a.get("byteOffset", 0)).reshape(-1, 3).copy()

    tile, worn = {}, 0
    for i, m in enumerate(doc["materials"]):
        k = looks.get(m["name"], {})
        if not (k.get("mottle") or k.get("micro_bump")):
            continue
        h, scale = noise(i + 1), k.get("scale", 1.)
        size = CYCLES / scale  # metres that a tile covers
        light = np.clip(1 - k.get("mottle", 0) * .45 * (.5 + h), 0, 1)
        warm = np.stack([light, light * (1 - .04 * k.get("mottle", 0)), light * (1 - .1 * k.get("mottle", 0))], -1)
        srgb = np.where(warm <= .0031308, warm * 12.92, 1.055 * np.maximum(warm, 1e-6) ** (1 / 2.4) - .055)
        p = m.setdefault("pbrMetallicRoughness", {})
        p["baseColorTexture"] = picture(np.round(srgb * 255).astype(np.uint8))
        if k.get("micro_bump"):
            fine = noise(i + 101)
            dx, dy = ((np.roll(fine, -1, a) - np.roll(fine, 1, a)) * k["micro_bump"] * 2.5 for a in (1, 0))
            v = np.stack([-dx, dy, np.ones_like(dx)], -1)
            v /= np.linalg.norm(v, axis=-1, keepdims=True)
            m["normalTexture"] = picture(np.round((v * .5 + .5) * 255).astype(np.uint8))
        tile[i] = size
        worn += 1

    done = {}
    for mesh in doc["meshes"]:
        for prim in mesh["primitives"]:
            size, a = tile.get(prim.get("material")), prim["attributes"]
            if not size:
                continue
            key = (a["POSITION"], a["NORMAL"], size)
            if key not in done:  # laid on from the side that each face looks to
                p, q = read(a["POSITION"]), np.abs(read(a["NORMAL"]))
                side = q.argmax(1)
                uv = np.where((side == 1)[:, None], p[:, [0, 2]], np.where((side == 0)[:, None], p[:, [2, 1]], p[:, [0, 1]])) / size
                uv = uv.astype(np.float32)
                doc["accessors"].append(dict(bufferView=put(uv.tobytes()), componentType=5126, count=len(uv), type="VEC2"))
                done[key] = len(doc["accessors"]) - 1
            a["TEXCOORD_0"] = done[key]
    for k in looks.values():
        for name in ("mottle", "micro_bump", "roughness_breakup", "streaks", "grime", "corners"):
            k.pop(name, None)

    while len(blob) % 4:
        blob.append(0)
    doc["buffers"][0]["byteLength"] = len(blob)
    j = json.dumps(doc).encode()
    j += b" " * (-len(j) % 4)
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "model.glb"), "wb") as f:
        f.write(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(blob)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(blob), b"BIN\0") + blob)
    json.dump(film, open(os.path.join(out, "film.json"), "w"))
    print(f"{worn} materials worn, {len(blob) / 1e6:.0f} MB")


main(*sys.argv[1:4])
