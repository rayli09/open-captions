"""The six things that jump out of the pages: writes ../assets/model.glb.gz and film.json.gz, which js/rooms.js draws.

    python make.py            needs numpy, nothing else

A thing is a function that puts shapes together, x to the right, y away from us, z up, about 2.5 across, standing on 0. It gives back
how its loose parts move: a function of the seconds since it came. Each thing has its own SECONDS in one long film, one after the other."""
import gzip, json, math, os
import numpy as np
from glb import Model

FPS, SECONDS, TAU = 30, 3., math.tau
N = round(FPS * SECONDS)
m = Model()


# ---------------------------------------------------------------- places and shapes
def at(p=(0, 0, 0), turn=(0, 0, 0), size=(1, 1, 1)):
    """A place: moved, turned about x, then y, then z, and stretched."""
    (a, b, c), (d, e, f) = np.cos(turn), np.sin(turn)
    r = np.array([[b * c, d * e * c - a * f, a * e * c + d * f], [b * f, d * e * f + a * c, a * e * f - d * c], [-e, d * b, a * b]])
    o = np.eye(4)
    o[:3, :3], o[:3, 3] = r * np.array(size), p
    return o


def surface(paint, points, place=np.eye(4), thing="", flat=None):
    """A net of points, rows by columns, as a soft skin. `flat`: rows after which the skin has an edge."""
    g = np.asarray(points, float) @ place[:3, :3].T + place[:3, 3]
    g = np.stack([g[..., 0], g[..., 2], -g[..., 1]], -1)
    for part in np.split(np.arange(len(g)), [i for i in flat or []]):
        lo, hi = part[0], min(part[-1] + (2 if part[-1] < len(g) - 1 and flat else 1), len(g))
        s = g[lo:hi]
        if len(s) < 2: continue
        du = np.gradient(s, axis=0)
        ring = np.allclose(s[:, 0], s[:, -1])
        w = np.concatenate([s[:, -2:-1], s, s[:, 1:2]], 1) if ring else s
        dv = np.gradient(w, axis=1)
        dv = dv[:, 1:-1] if ring else dv
        n = np.cross(du, dv)
        long = np.linalg.norm(n, axis=-1, keepdims=True)
        n = np.where(long > 1e-9, n / np.maximum(long, 1e-9), 0)
        for i, j in ((0, 1), (-1, -2)):  # where a row is one point, its neighbours say which way it looks
            if np.ptp(s[i], axis=0).max() < 1e-3: n[i] = unit(n[j].mean(0))
        cut = lambda v: np.stack([v[:-1, :-1], v[1:, :-1], v[1:, 1:], v[:-1, 1:]], 2).reshape(-1, 4, 3).astype(np.float32)
        m.smooth.setdefault((thing, paint), []).append((cut(s), cut(n)))


def unit(v): return v / max(np.linalg.norm(v), 1e-9)


def lathe(paint, profile, place=np.eye(4), thing="", n=48, flat=None):
    """A round thing from (radius, height), from below to the top."""
    p, a = np.array(profile, float), np.linspace(0, TAU, n + 1)
    p[:, 0] = np.maximum(p[:, 0], 1e-4)
    surface(paint, np.stack([p[:, :1] * np.cos(a), p[:, :1] * np.sin(a), np.repeat(p[:, 1:], n + 1, 1)], -1), place, thing, flat)


def ball(paint, p, r, size=(1, 1, 1), turn=(0, 0, 0), thing="", n=36, base=np.eye(4)):
    t = np.linspace(-math.pi / 2, math.pi / 2, n // 2 + 1)
    lathe(paint, np.stack([r * np.cos(t), r * np.sin(t)], 1), base @ at(p, turn, size), thing, n)


def disc(paint, p, r, h, turn=(0, 0, 0), cut=.02, thing="", n=48, base=np.eye(4)):
    """A cylinder round its middle, its rims rounded by `cut`."""
    c, a = min(cut, h / 2.01, r / 2), np.linspace(0, math.pi / 2, 6)
    rim = [(r - c + c * math.sin(x), -h / 2 + c - c * math.cos(x)) for x in a]
    half = [(0, -h / 2), (r - c - 1e-3, -h / 2)] + rim
    lathe(paint, half + [(x, -y) for x, y in half[::-1]], base @ at(p, turn), thing, n)


def tube(paint, points, r, thing="", n=14, closed=False, base=np.eye(4)):
    """A rope through these points. Its ends are round."""
    p = np.array(points, float)
    if closed: p = np.concatenate([p, p[:1]])
    d = np.gradient(p, axis=0)
    if closed: d[0] = d[-1] = p[1] - p[-2]
    d /= np.linalg.norm(d, axis=1, keepdims=True)
    side = unit(np.cross(d[0], [.3, .2, 1.])); rings = []
    a = np.linspace(0, TAU, n + 1)[:, None]
    ring = lambda c, d, side, r: c + r * (np.cos(a) * side + np.sin(a) * np.cross(d, side))
    for i, (c, e) in enumerate(zip(p, d)):
        side = unit(side - e * (side @ e))
        if i == 0 and not closed: rings += [ring(c - e * r * math.cos(x), e, side, max(1e-4, r * math.sin(x))) for x in np.linspace(0, 1.4, 5)]
        rings.append(ring(c, e, side, r))
        if i == len(p) - 1 and not closed: rings += [ring(c + e * r * math.cos(x), e, side, max(1e-4, r * math.sin(x))) for x in np.linspace(1.4, 0, 5)]
    surface(paint, np.array(rings), base, thing)


def curve(points, n=40):
    """A soft way through a few points."""
    p = np.array(points, float); p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); o = []
    for t in np.linspace(0, len(p) - 3 - 1e-6, n):
        i, k = int(t), t % 1; a, b, c, d = p[i:i + 4]
        o.append(.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3))
    return o


def pillow(paint, levels, thing="", n=64, power=5., base=np.eye(4)):
    """A soft-edged block from below to the top: each level is (height, half width, half depth, middle along y)."""
    a = np.linspace(0, TAU, n + 1); c, s = np.cos(a), np.sin(a); k = (np.abs(c) ** power + np.abs(s) ** power) ** (-1 / power)
    surface(paint, [np.stack([w * k * c, y + d * k * s, np.full(n + 1, z)], -1) for z, w, d, y in levels], base, thing)


def block(paint, p, size, thing="", cut=.05, base=np.eye(4)):
    x, y, z = (s / 2 for s in size); c = min(cut, x * .9, y * .9, z * .9); q = np.linspace(0, math.pi / 2, 5)
    up = [(-z, 1e-3, 1e-3, 0)] + [(-z + c - c * math.cos(t), x - c + c * math.sin(t), y - c + c * math.sin(t), 0) for t in q]
    pillow(paint, up + [(-h, w, d, o) for h, w, d, o in up[::-1]], thing, 48, 9., base @ at(p))


# ---------------------------------------------------------------- the paints: colour, roughness, metal, lacquer
for name, *how in [("red", "#d8261c", .3, 0, .6), ("dark", "#1c1a1d", .3, 0, .5), ("cream", "#fff3dc", .35, 0, .5), ("steel", "#dddde2", .25, 1.), ("white", "#fffaf0", .4, 0, .3), ("orange", "#f04a1d", .4, 0, .3),
                   ("rope", "#d9b071", .9), ("pink", "#f58fb0", .25, 0, .9), ("gold", "#f7b21c", .3, .25, .8), ("yellow", "#ffc917", .3, 0, .7), ("beak", "#f2681c", .35, 0, .5), ("green", "#2c8a4b", .55, 0, .15),
                   ("pot", "#e2622f", .75), ("soil", "#4a3122", .95), ("hat", "#2f55d4", .45, 0, .3), ("spike", "#fff6da", .6), ("dot", "#ff6fa3", .4, 0, .3), ("blue", "#2a62dd", .3, 0, .7), ("bone", "#fff3dc", .5, 0, .2), ("tennis", "#d3ea2a", .95)]:
    m.material(name, *how)


# ---------------------------------------------------------------- the things
def phone(me):
    """A red desk telephone; the receiver jumps when it rings."""
    q = np.linspace(0, math.pi / 2, 7); c = .16
    foot = [(0, 1e-3, 1e-3, -.05)] + [(c - c * math.cos(t), 1.25 - c + c * math.sin(t), .95 - c + c * math.sin(t), -.05) for t in q]
    side = [(c + (1.02 - c) * k, 1.25 - .37 * k ** .8, .95 - .32 * k ** .8, -.05 + .1 * k) for k in np.linspace(.08, 1, 14)]
    top = [(1.02 + c * math.sin(t), .88 - c + c * math.cos(t), .63 - c + c * math.cos(t), .05) for t in q[1:]] + [(1.18, 1e-3, 1e-3, .05)]
    pillow("red", foot + side + top, me)
    d = at((0, -.68, .9), (.98, 0, 0))
    disc("cream", (0, 0, .02), .62, .12, thing=me, cut=.04, base=d); disc("steel", (0, 0, .1), .56, .06, thing=me, base=d); disc("red", (0, 0, .15), .22, .06, thing=me, base=d)
    for i in range(10):
        a = -.6 - i * .5
        disc("dark", (.4 * math.cos(a), .4 * math.sin(a), .135), .075, .02, thing=me, n=20, cut=.004, base=d)
    for s in (-1, 1): block("red", (s * .72, .3, 1.32), (.17, .42, .5), me, .07)
    e = me + "-ear"
    tube("red", curve([(-1.25, 0, -.12), (-1., 0, .14), (-.5, 0, .27), (0, 0, .3), (.5, 0, .27), (1., 0, .14), (1.25, 0, -.12)]), .17, e, 24)
    for s in (-1, 1): lathe("red", [(0, .12), (.2, .1), (.3, .04), (.36, -.08), (.37, -.2), (.34, -.27), (0, -.28)], at((s * 1.2, 0, -.1), (0, s * -.25, 0)), e)
    tube("dark", [(-1.32 + .09 * math.cos(i * .42) - .35 * math.sin(i / 266 * math.pi), .3 + .09 * math.sin(i * .42), 1.4 - i * .0045) for i in range(267)], .035, me, 8)
    ring = lambda t: (t * 15 % 8) < 4
    return {e: lambda t: at((0, .3, 1.66 + (.2 if ring(t) else 0) * max(0, 1 - t / 2.7)), (0, .1 * math.sin(t * 34.5) * ring(t), 0))}


def buoy(me):
    """A lifebuoy with a rope."""
    g = at((0, 0, 1.35), (math.pi / 2, 0, 0)); b = np.linspace(0, TAU, 33)
    for i in range(8):
        a = np.linspace(i, i + 1, 13) * TAU / 8 + .39; r = .395 if i % 2 else .38
        surface("orange" if i % 2 else "white", [np.stack([(1 + r * np.cos(b)) * math.cos(x), (1 + r * np.cos(b)) * math.sin(x), r * np.sin(b)], -1) for x in a], g, me)
    for i in range(4):
        a = i * TAU / 4 + .39 + TAU / 16
        tube("rope", [((1.42 + .2 * math.sin(math.pi * t)) * math.cos(a + t * TAU / 4), (1.42 + .2 * math.sin(math.pi * t)) * math.sin(a + t * TAU / 4), 0) for t in np.linspace(0, 1, 25)], .045, me, base=g)
    return {}


def pig(me):
    """A piggy bank; a coin drops in."""
    ball("pink", (0, 0, 1.2), 1.1, (1.22, .95, .92), thing=me, n=56); ball("pink", (1.12, 0, 1.38), .62, (.95, .95, .95), thing=me); disc("pink", (1.68, 0, 1.3), .29, .34, (0, math.pi / 2, 0), .1, me)
    for s in (-1, 1):
        ball("dark", (1.845, s * .1, 1.32), .05, (.4, 1, 1.5), thing=me, n=16); ball("dark", (1.5, s * .36, 1.62), .085, thing=me, n=20)
        lathe("pink", [(.26, 0), (.25, .1), (.2, .22), (.13, .34), (.06, .42), (0, .45)], at((.98, s * .38, 1.85), (s * -.35, .35, 0), (1, .45, 1)), me, 24)
        for x in (-.68, .68): disc("pink", (x, s * .5, .3), .24, .6, cut=.09, thing=me)
    tube("pink", [(-1.3 - .0067 * t, .13 * math.sin(t * .233), 1.4 + .13 * math.cos(t * .233) + .004 * t) for t in range(46)], .055, me)
    block("dark", (0, 0, 2.195), (.72, .1, .05), me, .02)
    c = me + "-coin"; disc("gold", (0, 0, 0), .33, .07, (math.pi / 2, 0, 0), .02, c); disc("gold", (0, 0, 0), .25, .085, (math.pi / 2, 0, 0), .02, c)
    return {c: lambda t: at((0, 0, 3.3 - 1.35 * ((t * 15 % 13) / 13) ** 1.6), (0, 0, 0))}


def duck(me):
    """A rubber duck."""
    ball("yellow", (-.1, 0, .85), 1.1, (1.2, .95, .76), thing=me, n=56); ball("yellow", (.62, 0, 1.98), .7, thing=me, n=48)
    lathe("yellow", [(.62, 0), (.53, .17), (.4, .35), (.26, .55), (.14, .72), (.07, .78), (0, .8)], at((-1.05, 0, 1.05), (0, -.95, 0), (1, .8, 1)), me); disc("yellow", (.45, 0, 1.45), .5, .5, (0, .3, 0), .2, me)
    ball("beak", (1.32, 0, 1.92), .3, (1.15, 1.05, .34), (0, .12, 0), me); ball("beak", (1.28, 0, 1.8), .25, (1., .95, .3), (0, .35, 0), me)
    for s in (-1, 1):
        ball("white", (1.13, s * .34, 2.2), .125, (.6, 1, 1.15), thing=me, n=24); ball("dark", (1.19, s * .37, 2.21), .075, (.6, 1, 1.15), thing=me, n=20); ball("yellow", (-.25, s * .92, 1.), .62, (1.1, .32, .62), (0, -.25, 0), me)
    return {}


def cactus(me):
    """A cactus with a party hat, for the first day."""
    lathe("pot", [(0, 0), (.6, 0), (.64, .03), (.81, .78), (.9, .8), (.93, .83), (.94, 1.02), (.92, 1.05), (.84, 1.05), (.81, 1.02), (.78, .9)], thing=me, n=64, flat=[2, 4, 7])
    lathe("soil", [(.8, .92), (.4, .94), (0, .95)], thing=me)
    def trunk(p, h, r):
        a = np.linspace(0, TAU, 109); z = np.concatenate([np.linspace(0, h - r, 10), h - r + r * np.sin(np.linspace(.1, math.pi / 2, 14))]); rows = []
        for y in z:
            q = r * max(1e-4, 1 - max(0, (y - h + r) / r) ** 2) ** .5 * (1 + .09 * np.cos(9 * a)); rows.append(np.stack([q * np.cos(a), q * np.sin(a), np.full(109, y)], -1))
        surface("green", rows, at(p), me)
        for j in range(9):
            for i in range(int(h / .28)):
                b, y = j * TAU / 9, .2 + i * .28
                if y < h - r * .5: lathe("spike", [(.018, 0), (.01, .1), (0, .16)], at(p) @ at((r * 1.09 * math.cos(b), r * 1.09 * math.sin(b), y), (0, math.pi / 2 - .3, b)), me, 6)
    trunk((0, 0, .85), 1.75, .46)
    for s, z, h in ((-1, 1.45, .8), (1, 1.75, .62)):
        tube("green", curve([(s * .35, 0, z), (s * .68, 0, z + .02), (s * .82, 0, z + .12), (s * .85, 0, z + .32)], 20), .21, me, 24); trunk((s * .85, 0, z + .25), h, .22)
    h = at((0, 0, 2.52), (0, .18, 0)); lathe("hat", [(.36, 0), (.18, .425), (0, .85)], h, me); ball("dot", (0, 0, .87), .1, thing=me, n=20, base=h)
    for i in range(12):
        a, z = i * 2.4, .12 + i * .052; r = .36 * (1 - z / .85); ball("dot" if i % 2 else "white", (r * math.cos(a), r * math.sin(a), z), .045, thing=me, n=14, base=h)
    return {}


def bowl(me):
    """The dog's bowl, a bone and a ball."""
    lathe("blue", [(0, 0), (1.42, 0), (1.49, .03), (1.5, .08), (1.47, .16), (1.2, .78), (1.16, .85), (1.1, .88), (1.06, .87)], thing=me, n=96, flat=[1]); lathe("steel", [(1.08, .875), (1.04, .83), (.95, .45), (.9, .36), (.8, .3), (0, .28)], thing=me, n=96)
    q = at((-.1, -.1, 1.25), (.35, -.5, .35)); disc("bone", (0, 0, 0), .19, 1.5, (0, math.pi / 2, 0), thing=me, base=q)
    for s in (-1, 1):
        for u in (-1, 1): ball("bone", (s * .8, 0, u * .2), .27, thing=me, base=q)
    t = me + "-ball"; ball("tennis", (0, 0, 0), .46, thing=t)
    tube("white", [.465 * unit(np.array([math.cos(a), math.sin(a) * .75, .62 * math.sin(2 * a + .4)])) for a in np.arange(80) * TAU / 80], .02, t, 8, True)
    return {t: lambda s: at((1.25, -1.15, .46 + abs(math.sin(s * 15 * math.pi / 11)) * .95 * max(0, 1 - s * 15 / 36)), (s * 3, s * 1.95, 0))}


THINGS = dict(sales=(phone, -.35), support=(buoy, .3), finance=(pig, -.6), engineering=(duck, -.55), newhire=(cactus, .2), dog=(bowl, -.1))  # by the ids in js/words.js; how far each is turned to us


# ---------------------------------------------------------------- the film
def way(o):
    """A place as rooms.js reads it: x, y up, z, a turn as a quaternion, a size."""
    c = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]]); r = c @ o[:3, :3] @ c.T; p = c @ o[:3, 3]
    w = math.sqrt(max(0, 1 + np.trace(r))) / 2
    if w > .01: x, y, z = (r[2, 1] - r[1, 2]) / 4 / w, (r[0, 2] - r[2, 0]) / 4 / w, (r[1, 0] - r[0, 1]) / 4 / w
    else:
        k = int(np.argmax(np.diag(r))); v = r[k] + np.eye(3)[k]; x, y, z = unit(v)
    return [round(float(v), 4) for v in (*p, x, y, z, w, 1)]


if __name__ == "__main__":
    ways = {}
    for n, (name, (make, turn)) in enumerate(THINGS.items()):
        loose = make(name)
        for part, move in {name: lambda t: np.eye(4), **loose}.items():
            path = [[0, -100, 0, 0, 0, 0, 1, 1]] * (N * len(THINGS))
            for i in range(N):
                t = i / FPS; e = 1 - (1 - min(1, t / .4)) ** 3           # it swings in, then goes on turning slowly
                path[n * N + i] = way(at((0, 0, 0), (0, 0, turn + 1.5 * (e - 1) + .2 * t)) @ move(t))
            ways[part] = path
    here = os.path.dirname(os.path.abspath(__file__)); m.write(here + "/model.glb")
    with open(here + "/model.glb", "rb") as f, open(here + "/../assets/model.glb.gz", "wb") as g: g.write(gzip.compress(f.read(), 9, mtime=0))
    os.remove(here + "/model.glb")
    shot = dict(eye=[0, 3.6, 9.2], at=[0, 1.25, 0], fov=39.6, lens=.0004)
    film = dict(title="Things", fps=FPS, shots=[shot] * (N * len(THINGS)), ways=[dict(name=k, at=v) for k, v in ways.items()], cuts=[N * i for i in range(1, len(THINGS))], shutter=[.6], looks={k: dict(rich=1.12) for k in ("pink", "yellow", "green", "hat", "blue", "gold")},
                sun_from=[-.52, .7, .5], sun=[7.4, 6.8, 5.9], sky=[.62, .64, .68], zenith=[.62, .63, .66], bounce=[.16, .16, .16], exposure=.62, contrast=1.1)
    with open(here + "/../assets/film.json.gz", "wb") as g: g.write(gzip.compress(json.dumps(film, separators=(",", ":")).encode(), 9, mtime=0))
