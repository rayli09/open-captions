"""Two identical little offices, one request for a chair. Writes model.glb and film.json for skills/bloodshot-films' player.

    python3 make.py [LOOK]        needs numpy only; metres, y is up
"""
import json, math, sys
import numpy as np
from glb import Model, srgb

LOOK = sys.argv[1] if len(sys.argv) > 1 else "one"
FPS, LONG = 30, 25.6
N = int(FPS * LONG)
LEFT, RIGHT = -6.4, 6.4          # the middle of each office
W, D, H = 10., 6.4, 4.6          # an office; the next floor stands on H
FLOORS = 7
MORE = 4                          # storeys that slide in at the end, under the roof
COLOURS = ["ada", "bo", "cy", "dee", "eli"]

LOOKS = dict(
    # everything in one colour, only what was asked for has its own
    one=dict(wall="#b7dccb", floor="#a5d0bd", desk="#8fc0ab", cab="#8fc0ab", pane="#e6f5ee", table="#79b89f", paper="#f6f1e4", dark="#24352f",
             leaf="#3f7a56", pot="#8fc0ab", ada="#f2ead8", bo="#2f5d50", cy="#dfe8dc", dee="#3c6b8a", eli="#e9c46a",
             sun=[9.5, 7.9, 5.6], sky=[.13, .16, .17], zenith=[.10, .15, .19], exposure=.78, frm=[-.62, .62, .72]),
    night=dict(wall="#3d4f86", floor="#2c3a68", desk="#c98d5a", cab="#33447a", pane="#ffd48a", table="#10162c", paper="#fff3d6", dark="#0b0f1d",
               leaf="#3d8a68", pot="#c98d5a", ada="#f7e3c4", bo="#d8574a", cy="#6fb0c9", dee="#e6b04c", eli="#b985c9",
               sun=[1.5, 1.9, 3.2], sky=[.045, .06, .11], zenith=[.03, .045, .10], exposure=1.35, frm=[-.5, .8, .6]),
    bright=dict(wall="#f3efe6", floor="#e9b93f", desk="#2f6fd0", cab="#e8e2d4", pane="#9fd0ee", table="#f0c23b", paper="#ffffff", dark="#1c1c22",
                leaf="#2f8f56", pot="#f3efe6", ada="#2f6fd0", bo="#f08fb0", cy="#1c1c22", dee="#2f9f6a", eli="#f3efe6",
                sun=[9.5, 8.6, 7.], sky=[.16, .18, .21], zenith=[.12, .17, .26], exposure=.74, frm=[-.66, .74, .55]),
)
C = LOOKS[LOOK]
m = Model()
for name, rough, metal, coat in (("wall", .8, 0, 0), ("floor", .55, 0, 0), ("desk", .45, 0, .25), ("cab", .5, 0, .2), ("pane", .15, 0, .5), ("table", .6, 0, 0),
                                 ("paper", .8, 0, 0), ("dark", .4, 0, .3), ("leaf", .6, 0, .2), ("pot", .5, 0, .2),
                                 *((c, .42, 0, .45) for c in COLOURS)):
    m.material(name, C[name], rough, metal, coat)
m.material("ask", "#ff4a17", .32, 0., .8)      # whatever was asked for
m.material("skin", "#e9b48c", .55)
m.material("hair", "#33211c", .5)
m.material("steel", "#c9c9c6", .25, 1.)
m.material("screen", "#dff0ff", .3)
m.material("water", "#3fb6d8", .08, 0., 1.)
m.material("lamp", "#ffe9c0", .4)


def turned(q, a):
    c, s = math.cos(a), math.sin(a)
    return np.asarray(q) @ np.array([[c, 0, -s], [0, 1, 0], [s, 0, c]])


# --- an office, around the middle of its floor. "shell" stands twice, and once for every new storey.
def shell(t, fittings=True):
    m.box("floor", (0, -.34, 0), (W + .24, .34, D + .24), t, .06)
    y, z = 0, -D / 2
    # the back wall leaves a window open: four pieces round it, a pane behind
    wx, wy, ww, wh = 2.2, 1.7, 3.4, 1.9
    m.box("wall", (-W / 2 + (wx - ww / 2 + W / 2) / 2, 0, z), (wx - ww / 2 + W / 2, H - .36, .22), t, .02)
    m.box("wall", ((wx + ww / 2 + W / 2) / 2, 0, z), (W / 2 - wx - ww / 2, H - .36, .22), t, .02)
    m.box("wall", (wx, 0, z), (ww, wy, .22), t, .02)
    m.box("wall", (wx, wy + wh, z), (ww, H - .36 - wy - wh, .22), t, .02)
    m.box("pane", (wx, wy, z - .06), (ww, wh, .04), t, .01)
    m.box("wall", (wx, wy, z), (.08, wh, .12), t, .01)
    m.box("wall", (wx, wy + wh / 2, z), (ww, .08, .12), t, .01)
    m.box("wall", (wx, wy - .1, z + .16), (ww + .3, .1, .3), t, .03)
    m.box("wall", (-W / 2, 0, 0), (.22, H - .36, D), t, .02)


def desk(t):
    m.box("desk", (0, .92, 0), (2.3, .12, 1.25), t, .04)
    for x in (-1, 1):
        m.box("desk", (x, 0, 0), (.12, .92, 1.1), t, .03)
    m.box("dark", (-.1, 1.04, .05), (.62, .05, .85), t, .02)                     # keyboard half of a laptop
    m.quads("dark", turned_screen(.0), t)
    m.quads("screen", turned_screen(.012), t)
    m.lathe("ask" if False else "paper", (-.75, 1.04, -.38), [(.001, 0), (.11, 0), (.12, .24), (.10, .24), (.09, .05), (.001, .05)], t, 20)


def turned_screen(lift):
    x0, x1, h, w = -.42, -.62, .62, .42 - lift * 2
    a, b = (x0 + lift, 1.09 + lift * 2), (x1 + lift, 1.09 + h - lift * 2)
    return [[(a[0], a[1], w + .05), (a[0], a[1], -w + .05), (b[0], b[1], -w + .05), (b[0], b[1], w + .05)]]


def person(t, colour, hair=0):
    m.lathe(colour, (0, 0, 0), [(.001, 0), (.30, 0), (.345, .05), (.35, .2), (.33, .55), (.27, .85), (.19, 1.05), (.10, 1.14), (.001, 1.15)], t, 32)
    m.ball("skin", (0, 1.38, 0), .29, t, 1.04, 32)
    h = [(.001, .32), (.12, .31), (.22, .245), (.29, .13), (.312, .02), (.30, -.02)]
    m.lathe("hair", (-.035, 1.38, 0), h, t, 32)
    if hair == 1:
        m.ball("hair", (-.12, 1.75, 0), .15, t)
    if hair == 2:
        m.ball("hair", (-.24, 1.26, 0), .2, t, 1.3)
    for z in (-.1, .1):
        m.ball("dark", (.272, 1.36, z), .034, t, 1.25, 12)


def chair(t):
    m.box("ask", (0, .62, 0), (.86, .14, .86), t, .06)
    m.box("ask", (.44, .82, 0), (.13, .92, .82), t, .055)
    m.box("steel", (.42, .60, 0), (.06, .4, .16), t, .01)
    m.lathe("steel", (0, .12, 0), [(.05, 0), (.05, .5)], t, 16)
    for i in range(5):
        a = i * 2 * math.pi / 5 + .3
        q = [[(.0, .10, -.045), (.44, .10, -.035), (.44, .17, -.035), (.0, .20, -.045)][::1], [(.0, .20, .045), (.44, .17, .035), (.44, .10, .035), (.0, .10, .045)],
             [(.0, .20, -.045), (.44, .17, -.035), (.44, .17, .035), (.0, .20, .045)]]
        m.quads("steel", turned(q, a), t)
        m.ball("dark", (.42 * math.cos(a), .06, .42 * math.sin(a)), .06, t, 1, 12)


def cabinet(t, x, h, z=-2.45):
    m.box("cab", (x, 0, z), (1.15, h, 1.0), t, .04)
    k = round(h / .72)
    for i in range(k):
        m.box("cab", (x, i * h / k + .06, z + .5), (1.0, h / k - .1, .07), t, .025)
        m.box("steel", (x, i * h / k + h / k * .62, z + .56), (.34, .05, .05), t, .015)
    for s in (-1, 1):                                                       # a tray on top
        m.box("dark", (x + s * .42, h, z), (.05, .2, .72), t, .01)
    m.box("dark", (x, h, z), (.86, .04, .72), t, .01)
    r = np.random.default_rng(int(x * 10) + 90)
    for i in range(4):
        q = turned([[(-.33, .05 + i * .03, .27), (.33, .05 + i * .03, .27), (.33, .05 + i * .03, -.27), (-.33, .05 + i * .03, -.27)]], r.normal(0, .12))
        m.quads("paper", q + np.array([x, h, z]), t)


CABS = [(-4.1, 1.45), (-2.85, 2.2), (-1.6, 1.8), (-.35, 2.9)]


def plant(t, leaves, tall):
    m.lathe("pot", (0, 0, 0), [(.001, 0), (.26, 0), (.34, .5), (.30, .5), (.28, .42), (.001, .42)], t, 28)
    r = np.random.default_rng(3)
    for i in range(leaves):
        a, up, long = i * 2.4, tall * (.35 + .65 * i / leaves), .55 + .4 * r.random()
        s = np.linspace(0, 1, 7)
        px, py = long * s, .4 + up * s ** .7 - .5 * long * s ** 2.4
        w = .15 * np.sin(np.pi * np.clip(s * .92 + .06, 0, 1))
        q = [[(px[j], py[j], -w[j]), (px[j + 1], py[j + 1], -w[j + 1]), (px[j + 1], py[j + 1], w[j + 1]), (px[j], py[j], w[j])] for j in range(6)]
        m.quads("leaf", turned(q, a), t)


def envelope(t):
    m.box("ask", (0, 0, 0), (.84, .07, .58), t, .02)
    m.quads("paper", [[(-.36, .075, .24), (0, .078, -.03), (.36, .075, .24), (0, .075, .06)]], t)


# --- shared shapes
shell("shell"); desk("desk"); chair("chair"); envelope("env")
m.again("shell", "sL", *[f"s{i}" for i in range(FLOORS - 1 + MORE)])
for x, h in CABS:
    cabinet("cabs", x, h)
m.again("cabs", "cL", "cR")
plant("plant", 9, 1.0); m.again("plant", "pL", "pR")
person("ada", "ada", 1); m.again("ada", "aL", "aR")
m.again("desk", "dL", "dR"); m.again("chair", "kL", "kR"); m.again("env", "eL", "eR")


def sofa(t):
    m.box("ask", (0, .16, 0), (3.6, .42, 1.3), t, .1)
    m.box("ask", (0, .5, -.5), (3.6, .95, .42), t, .14)
    for x in (-1.75, 1.75):
        m.box("ask", (x, .16, 0), (.42, .85, 1.35), t, .14)
    for x in (-.78, .78):
        m.box("ask", (x, .56, .12), (1.5, .2, 1.0), t, .08)


def piano(t):
    a = np.linspace(0, 1, 15)
    edge = [(-1.1, .95)] + [(1.1 + .1 * math.sin(3 * x), .95 - 2.7 * x) for x in (0, .3)] + [(1.05 * math.cos(x * math.pi) - .05 + .1 * x, .1 - 1.5 * math.sin(x * math.pi * .62)) for x in a[2:]]
    for y, h, k in ((.85, .42, 1.), (1.95, .06, 0)):
        e = np.array(edge)
        top = lambda q, yy: [(p[0], yy + (0 if k else max(0, p[0] + 1.1) * .55), p[1]) for p in q]
        lo, hi = top(e, y if k else 1.3), top(e, y + h if k else 1.36)
        for j in range(len(e)):
            n = (j + 1) % len(e)
            m.quads("ask", [[lo[j], lo[n], hi[n], hi[j]]], t)
        c = e.mean(0)
        for r, up in ((hi, 1), (lo, 0)):
            mid = tuple(np.mean(r, 0))
            m.quads("ask", [[r[j], r[(j + 1) % len(e)], mid, mid] for j in range(len(e))], t)
    m.box("ask", (0, .85, 1.12), (2.2, .2, .4), t, .03)
    m.box("paper", (0, 1.05, 1.14), (2.0, .04, .32), t, .01)
    for i in range(13):
        m.box("dark", (-.9 + i * .15, 1.08, 1.05), (.07, .05, .17), t, .01)
    for x, z in ((-.9, .8), (.9, .8), (-.2, -.9)):
        m.lathe("ask", (x, 0, z), [(.05, 0), (.1, .86)], t, 14)


def pingpong(t):
    m.box("ask", (0, 1.0, 0), (4.0, .1, 1.9), t, .03)
    m.box("paper", (0, 1.1, 0), (3.9, .012, .05), t, .003)
    m.box("paper", (0, 1.1, 0), (.04, .28, 2.1), t, .01)
    for x in (-1.6, 1.6):
        m.box("dark", (x, 0, 0), (.1, 1.0, 1.4), t, .02)


def pool(t):
    for z in (-2., 2.):
        m.box("ask", (0, 0, z), (7.2, 1.5, .3), t, .08)
    for x in (-3.45, 3.45):
        m.box("ask", (x, 0, 0), (.3, 1.5, 4.), t, .08)
    m.box("ask", (0, 0, 0), (7., .2, 4.), t, .05)
    m.box("water", (0, .2, 0), (6.7, 1.0, 3.8), t, .02)
    m.box("paper", (3.2, 2.3, 0), (2.6, .1, .7), t, .03)                       # diving board
    for z in (-.25, .25):
        m.box("steel", (3.9, 1.2, z), (.08, 1.2, .08), t, .01)
    for x in (-3.3, 3.3):
        for z in (-1.9, 1.9):
            for k in range(8):                                                 # ropes up to the hook
                a, b = k / 8, (k + 1) / 8
                p, q = (x * (1 - a), 1.4 + 5 * a, z * (1 - a)), (x * (1 - b), 1.4 + 5 * b, z * (1 - b))
                m.quads("dark", [[(p[0] - .03, p[1], p[2]), (p[0] + .03, p[1], p[2]), (q[0] + .03, q[1], q[2]), (q[0] - .03, q[1], q[2])]], t)
    m.box("dark", (0, 6.3, 0), (.07, 40, .07), t, .01)


def flag(t):
    m.lathe("steel", (0, 0, 0), [(.06, 0), (.05, 4.2)], t, 14)
    q = [[(.0 + x * .22, 2.7, .12 * math.sin(x * .8)), (.22 + x * .22, 2.7, .12 * math.sin((x + 1) * .8)), (.22 + x * .22, 4.1, .12 * math.sin((x + 1) * .8)), (x * .22, 4.1, .12 * math.sin(x * .8))] for x in range(11)]
    m.quads("ask", q, t)


sofa("sofa"); piano("piano"); pingpong("pong"); pool("pool"); flag("flag")
m.ball("paper", (0, 0, 0), .17, "ball")
m.box("dark", (0, 0, 0), (.05, 40, .05), "rope", .01)
m.box("floor", (0, -.34, 0), (W + .24, .34, D + .24), "roof", .06)
SEATS = [(-3.4 + 1.55 * i, z) for z in (-1.7, -.1, 1.5) for i in range(5)]
m.again("chair", "kBo", *[f"k{i}" for i in range(len(SEATS))])
m.again("desk", "dBo", "xd1", "xd2")
m.again("sofa", "sofa", "xs1", "xs2"); m.again("piano", "piano", "xp"); m.again("pong", "pong", "xt")
for c, h, who in (("bo", 0, ["bo"]), ("cy", 2, ["cy"]), ("dee", 1, ["dee"]), ("eli", 0, ["eli"])):
    if c != "ada":
        person(c + "p", c, h)
extra = {c: [] for c in COLOURS}
for i in range(len(SEATS)):
    extra[COLOURS[(i * 3 + i // 5) % 5]].append(f"g{i}")
for c in COLOURS:
    m.again(c if c == "ada" else c + "p", *([] if c == "ada" else [c + "1", c + "2"]), *[f"x{c}{i}" for i in range(2)], *extra[c])
# the ground runs up into a wall, so there is no horizon
r = [(z, 0.) for z in (120, 40, 0, -20)] + [(-20 - 30 * math.sin(a), 30 - 30 * math.cos(a)) for a in np.linspace(.04, math.pi / 2, 40)] + [(-50, 120)]
m.quads("table", [[(-220, a[1] - .34, a[0]), (220, a[1] - .34, a[0]), (220, b[1] - .34, b[0]), (-220, b[1] - .34, b[0])] for a, b in zip(r, r[1:])])


# --- time. A beat is 0.4 s, 12 pictures; a bar has two.
BAR = .8


def ease(x):
    x = min(1., max(0., x)); return x * x * (3 - 2 * x)


def out(x):
    x = min(1., max(0., x)); return 1 - (1 - x) ** 4


def land(t, at, high=7., fall=.24):
    """Height above the place where it lands at `at`; None before it comes into sight."""
    if t < at - fall: return None
    if t < at: return high * (1 - ((t - at + fall) / fall) ** 2)
    x = t - at
    return max(0., .34 * math.exp(-7 * x) * abs(math.sin(x * 13))) * min(1, high / 5)


def pose(x, y, z, yaw=0., tilt=0., size=1.):
    """Turned by yaw, then leaning sideways in the picture by tilt."""
    a, b = yaw / 2, tilt / 2
    # tilt about the world's z after the turn about y (the player turns the other way round y)
    y1, w1 = -math.sin(a), math.cos(a)
    z2, w2 = math.sin(b), math.cos(b)
    return [x, y, z, -z2 * y1, w2 * y1, z2 * w1, w2 * w1, size]


GONE = [0, -90, 0, 0, 0, 0, 1, 1]
way = {}


def move(name, f):
    way[name] = [[round(float(v), 4) for v in (f(k / FPS) or GONE)] for k in range(N)]


def falls(name, x, y, z, at, yaw=0., high=7., until=99.):
    def f(t):
        h = land(t, at, high)
        return None if h is None or t >= until else pose(x, y + h, z, yaw)
    move(name, f)


def nod(t, k=0.):                                  # nobody stands quite still
    return .035 * math.sin(t * 7.854 + k)          # once in two beats


SECOND = 2 * BAR                                   # the second office lands
YES = 5 * BAR                                      # its chair lands, the tune starts
TOWER = 9 * BAR                                    # storey i lands at TOWER + (i - 1) bars
POOL = 19 * BAR
CRANE = 23 * BAR
END = 27 * BAR

# left: everything is there on the first beats, and then nothing happens
falls("sL", LEFT, 0, 0, -9)
falls("cL", LEFT, 0, 0, -9)
falls("dL", LEFT + 1.5, 0, .7, .2, high=5)
move("pL", lambda t: None if land(t, .5, 5) is None else pose(LEFT + 4.2, land(t, .5, 5), -2.3, 0, 0, 1 + 1.3 * ease((t - 7) / 7.5) + .5 * ease((t - 14.5) / 4)))


def ada(x, t, came):
    h = land(t, came, 5)
    return h


def adaL(t):
    h = land(t, .8, 5)
    if h is None: return None
    look, lean = math.pi - .55, nod(t)
    if 12.8 <= t < 15.2: lean = .16 * ease((t - 13) / .8) + nod(t) * .4
    if CRANE <= t:                                  # looks up, hops for joy, and slumps
        up = [CRANE + 1.25 + .4 * i for i in range(3)]
        for u in up:
            if u <= t < u + .36: h += .55 * math.sin((t - u) / .36 * math.pi)
        lean = -.1 * ease((t - CRANE) / .4) + .28 * ease((t - CRANE - 2.75) / .35)
    x, k = 3.25, ease((t - END - 1.5) / .45)          # in the end the desk has to do
    h += k * 1.04 + 1.2 * math.sin(math.pi * k)
    return pose(LEFT + x - 1.55 * k, h, .75, look, lean)


move("aL", adaL)


def chairL(t):                                      # comes down on a crane, nearly arrives, goes up again
    if t < CRANE - 1e-6 or t >= END: return None
    down, up = out((t - CRANE + .1) / 1.1), ease((t - CRANE - 2.35) / .85) ** 1.5
    y = 6.5 * (1 - down) + .5 + 7.5 * up
    return [LEFT + 4.55, y, 1.15]


move("kL", lambda t: chairL(t) and pose(*chairL(t), .5 * math.sin(t * 2.1), .05 * math.sin(t * 5)))
move("rope", lambda t: chairL(t) and pose(chairL(t)[0], chairL(t)[1] + .76, chairL(t)[2]))

TOPS = [(x, h + .24, -2.4) for x, h in CABS]
# the request goes from tray to tray: (when, which)
STEPS = [(5.6 + .55, 0), (12.8 + .35, 1), (12.8 + 1.15, 2), (12.8 + 1.95, 0)]


def envL(t):
    if t < 1.2: return None
    a = (1.5, 1.12, 1.0)
    for at, k in STEPS:
        b = TOPS[k]
        if t < at: break
        x = min(1, (t - at) / .42)
        if x < 1:
            e = ease(x)
            p = [a[i] + (b[i] - a[i]) * e for i in range(3)]
            return pose(LEFT + p[0], p[1] + 1.1 * math.sin(math.pi * x), p[2], 6.28 * e, .5 * math.sin(math.pi * x))
        a = b
    return pose(LEFT + a[0], a[1], a[2], .1)


move("eL", envL)

# right: the same office, until somebody says yes
falls("s0", RIGHT, 0, 0, SECOND, high=12)
falls("cR", RIGHT, 0, 0, SECOND, high=12)
falls("pR", RIGHT + 4.2, 0, -2.3, SECOND, high=12)
falls("dR", RIGHT + 1.5, 0, .7, SECOND, high=12)


def adaR(t):
    h = land(t, SECOND, 12)
    if h is None: return None
    sit = ease((t - YES + .16) / .3)                 # she jumps, and it is under her in time
    x = (t - YES + .22) / .42
    if 0 < x < 1: h += 1.25 * math.sin(math.pi * x)
    spin = 2 * math.pi * ease((t - YES - .75) / .7)
    if t >= END: h += .55 * abs(math.sin((t - END) * math.pi / .4))
    return pose(RIGHT + 3.25, h + .7 * sit, .75, math.pi - .55 + spin, nod(t))


move("aR", adaR)
move("kR", lambda t: None if land(t, YES, 8) is None else pose(RIGHT + 3.3 + .9 * land(t, YES, 8), land(t, YES, 8), .75, 2 * math.pi * ease((t - YES - .75) / .7)))
move("eR", lambda t: None if t < 2.0 else pose(RIGHT + 1.5, 1.12 + 9 * ease((t - 2.75) / .5) ** 1.5, 1.0, 8 * ease((t - 2.75) / .5)) if t < 3.2 else None)


def storey(i): return TOWER + (i - 1 if i < 6 else 5.5) * BAR   # the fifth gets longer, there is most to see


for i in range(1, FLOORS):
    if i < FLOORS - 1: falls(f"s{i}", RIGHT, i * H, 0, storey(i) + .1, high=9)


def later(i): return END + .8 + i * BAR             # at the end it goes on growing


def lifted(t):                                      # how far the roof has been pushed up by then
    return H * sum(1.06 * ease((t - later(i) + .3) / .22) - .06 * ease((t - later(i)) / .12) for i in range(MORE))


def top(name, x, y, z, at, yaw=0.):
    def f(t):
        h = land(t, at, 9)
        return None if h is None else pose(x, y + h + lifted(t), z, yaw)
    move(name, f)


top("roof", RIGHT, (FLOORS - 1) * H, 0, storey(FLOORS - 1) + .1)
top("flag", RIGHT - 4.2, (FLOORS - 1) * H, -2.2, storey(FLOORS - 1) + .3)


def slides(name, i, x, y, z, yaw=0., hop=False):
    def f(t):
        k = (later(i) - t) / .3
        if k > 1: return None
        d = 34 * max(0, k) ** 1.5
        h = .5 * abs(math.sin((t - later(i)) * math.pi / .4 + x)) if hop and k < 0 else 0
        return pose(RIGHT + x + d, (FLOORS - 1 + i) * H + y + h, z, yaw)
    move(name, f)


for i in range(MORE):
    slides(f"s{FLOORS - 1 + i}", i, 0, 0, 0)
for name, i, x, y, z, yaw, hop in (("xs1", 0, -1.8, 0, -.6, 0, 0), ("xs2", 0, 2.3, 0, -.6, 0, 0), ("xada0", 0, -2.4, .72, -.35, 1.57, 1), ("xbo0", 0, 1.8, .72, -.35, 1.57, 1), ("xdee0", 0, 3., .72, -.35, 1.57, 1),
                                   ("xp", 1, -.6, 0, -.2, -math.pi / 2, 0), ("xcy0", 1, 1.35, 0, -.1, math.pi - .4, 1), ("xeli0", 1, 3.4, 0, .6, math.pi - .8, 1),
                                   ("xt", 2, 0, 0, .3, 0, 0), ("xada1", 2, -2.7, 0, .3, .35, 1), ("xbo1", 2, 2.7, 0, .3, math.pi - .35, 1),
                                   ("xd1", 3, -2.4, 0, .4, 0, 0), ("xd2", 3, 1.6, 0, .4, 0, 0), ("xcy1", 3, -.6, 0, .4, math.pi - .4, 1), ("xdee1", 3, 3.4, 0, .4, math.pi - .4, 1)):
    slides(name, i, x, y, z, yaw, hop)
move("xeli1", lambda t: None)

y = H                                               # Bo gets a desk and a chair
falls("dBo", RIGHT - .6, y, .4, storey(1) + .2); falls("kBo", RIGHT + 1.25, y, .45, storey(1) + .3)


def on(name, x, y, z, at, yaw, k=0., bounce=0., lift=lambda t: 0):
    def f(t):
        h = land(t, at)
        if h is None: return None
        if bounce and t > at + .3: h += bounce * abs(math.sin((t - at) * math.pi / .4))
        if t >= END: h = .55 * abs(math.sin((t - END) * math.pi / .4 + k))     # everybody dances
        return pose(x, y + h + lift(t), z, yaw, nod(t, k))
    move(name, f)


on("bo1", RIGHT + 1.2, H + .7, .45, storey(1) + .42, math.pi - .5)
y = 2 * H                                           # a sofa
falls("sofa", RIGHT + .4, y, -.6, storey(2) + .2)
on("cy1", RIGHT - .5, y + .72, -.35, storey(2) + .38, math.pi / 2, 1); on("dee1", RIGHT + 1.3, y + .72, -.35, storey(2) + .46, math.pi / 2, 2)
y = 3 * H                                           # a piano
falls("piano", RIGHT - .6, y, -.2, storey(3) + .2, -math.pi / 2)
on("eli1", RIGHT + 1.35, y, -.1, storey(3) + .4, math.pi - .4, 0, .14); on("bo2", RIGHT + 3.4, y, .6, storey(3) + .46, math.pi - .8, 1, .3)
y = 4 * H                                           # table tennis
falls("pong", RIGHT, y, .3, storey(4) + .2)
on("dee2", RIGHT - 2.7, y, .3, storey(4) + .38, .35, 0, .12); on("cy2", RIGHT + 2.7, y, .3, storey(4) + .44, math.pi - .35, 2, .12)


def ball(t):
    t0 = storey(4) + .5
    if t < t0: return None
    x = (t - t0) / .4; k = int(x); x -= k
    d = 1 if k % 2 else -1
    return pose(RIGHT + d * (2.2 - 4.4 * x), 4 * H + 1.25 + (.95 * abs(math.sin(math.pi * min(1, x / .72))) if x < .72 else .75 * math.sin((x - .72) / .28 * math.pi / 2)), .3)


move("ball", ball)
y = 5 * H                                           # and chairs for everybody
for i, (x, z) in enumerate(SEATS):
    falls(f"k{i}", RIGHT + x + .3, y, z, storey(5) + .22, -math.pi / 2)
    on(f"g{i}", RIGHT + x + .25, y + .7, z, storey(5) + .22, math.pi / 2, i * 1.3, .22)
on("eli2", RIGHT + 1.5, (FLOORS - 1) * H, 1., storey(6) + .4, 1.9, 0, .3, lifted)


def poolway(t):                                     # comes in on a crane, hears no, and leaves
    if t < POOL or t >= CRANE: return None
    a, b = out((t - POOL) / 1.2), ease((t - POOL - 1.75) / 1.1)
    x = RIGHT + 1 + 26 * (1 - a) + 34 * b ** 1.4
    return pose(x, (FLOORS - 1) * H + 2.9 + 6 * b, 0, .12, .07 * math.sin((t - POOL) * 5) * (1 - .4 * a) - .16 * math.sin(math.pi * b))


move("pool", poolway)

# --- the camera: (from, eye, at, fov); each is a cut, and moves on to its second place
def cam(t):
    def go(a, b, k): return [a[i] + (b[i] - a[i]) * k for i in range(3)]
    if t < SECOND:
        k = t / SECOND
        return go([-3.6, 3.0, 11.6], [-4.0, 3.0, 12.8], k), [LEFT + 1.7, 2.35, 0], 30, 0
    if t < 4 * BAR:
        k = out((t - SECOND) / 1.6)
        return go([0, 5.6, 25.5], [0, 5.4, 27.], k), [0, 3.1, 0], 29, 1
    if t < 7 * BAR:
        k = ease((t - 4 * BAR) / 2.4)
        return go([RIGHT + 1.6, 2.7, 12.4], [RIGHT + 3., 2.6, 11.2], k), go([RIGHT + 2.1, 2.5, 0], [RIGHT + 3., 2.4, 0], k), 32, 2
    if t < 9 * BAR:
        k = (t - 7 * BAR) / 1.6
        return go([LEFT + 2.4, 3.6, 11.4], [LEFT + 1.6, 3.6, 10.6], k), [LEFT - .2, 2.6, -.8], 33, 3
    if t < 16 * BAR:
        i = int((t - TOWER) / BAR + 1e-6); x = (t - TOWER) / BAR - i
        lift = i + 1 + ease((x - .72) / .28)         # up a storey in the last beat of each bar
        lift = min(lift, 5)
        far = ease((t - 14.6 * BAR) / .8)
        return go([RIGHT - 1.6 + .5 * lift, lift * H + 3.1, 14.6], [RIGHT - 17, 19, 44], far), go([RIGHT, lift * H + 2.2, 0], [RIGHT - 5, 16.2, 0], far), 34 + 4 * far, 4
    if t < 19 * BAR:
        k = (t - 16 * BAR) / 2.4
        return go([LEFT - .6, 3.5, 11.6], [LEFT + .4, 3.4, 10.8], k), [LEFT + .1, 2.6, -.8], 35, 5
    if t < 23 * BAR:
        k = out((t - POOL) / 3.2)
        return go([RIGHT - 13, 44, 24], [RIGHT - 11, 43, 22], k), [RIGHT + .2, 30.2, 0], 38, 6
    if t < END:
        k = (t - CRANE) / 3.2
        return go([LEFT + .6, 2.9, 12.4], [LEFT + 1.0, 2.8, 11.6], k), [LEFT + 2.4, 2.75, 0], 32, 7
    k = out((t - END) / 4.4)                          # ahead of the flag all the way
    return go([-13.5, 17, 50], [-19, 24, 75], k), go([1.8, 17.2, 0], [-1.5, 24.4, 0], k), 40, 8


def shutter(f, cuts):
    """How many pictures long: longer where storeys rush past, or they flicker, but never across a cut."""
    t = f / FPS
    long = 2.8 if 14.5 * BAR <= t < 16 * BAR else 1.6 if TOWER <= t < 14.5 * BAR else .9
    before, after = min([f - c for c in cuts if c <= f], default=9), min([c - f for c in cuts if c > f], default=9)
    return min(long, 2 * before, 2 * after - .1)


if __name__ == "__main__":
    m.write("model.glb")
    shots, cuts, last = [], [], 0
    for f in range(N):
        e, a, fov, part = cam(f / FPS + 1e-6)
        if part != last: cuts.append(f)
        last = part
        shots.append(dict(eye=[round(v, 4) for v in e], at=[round(v, 4) for v in a], fov=round(fov, 3), lens=.0028 if part in (0, 2, 3, 5, 7) else .0016))
    film = dict(title="Unanimously", fps=FPS, shots=shots, ways=[dict(name=k, at=v) for k, v in way.items()], cuts=cuts, shutter=[round(shutter(f, cuts), 3) for f in range(N)],
                looks=dict(ask=dict(rich=1.15), wall=dict(mottle=.06, scale=2.), floor=dict(mottle=.1, scale=2.), table=dict(mottle=.08, scale=.4), screen=dict(glow=[.8, .95, 1.1])),
                sun_from=C["frm"], sun=C["sun"], sky=C["sky"], zenith=C["zenith"], exposure=C["exposure"])
    json.dump(film, open("film.json", "w"))
    print(N, "pictures", len(m.nodes), "parts", cuts)

