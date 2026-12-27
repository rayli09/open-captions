from lib import *
fresh(); world("#cfe4ef", .9, "#7fb4d6"); R = random.Random(5)
wood = lambda n, c, c2: mat(n, c, .38, coat=.35, color2=c2, scale=2.2, stretch=(1, 1, 7), rvar=.06); cols = [("#e4572e", "#d54a22"), ("#f3b23c", "#e8a32c"), ("#2e8c7a", "#25796a"), ("#28508f", "#20447c"), ("#e98fa8", "#de7f9a")]; pale = wood("pale", "#e0b985", "#cf9f66"); egg = mat("egg", "#f6ead9", .42, sss=.35, bump=.12, bscale=50); cream = mat("cream", "#f3eee4", .6)
box((0, 0, -.25), (16, 6, .5), pale, bevel=.03); box((0, 7, 3), (40, .2, 24), mat("wall", "#8fc0dc", .9), bevel=0)
H = .62; discs = [cyl((0, 0, 0), .92, H * .97, wood(f"d{i}", *c), bevel=.07, n=96) for i, c in enumerate(cols)]
cup = lathe([(.42, 0), (.44, .04), (.16, .14), (.13, .24), (.30, .40), (.36, .56), (.33, .56), (.26, .42), (0, .34)], cream, bevel=.008); eg = lathe([(math.sin(a) * .335 * (1 - .12 * math.cos(math.pi - a) * -1 if 0 else 1 + .13 * math.cos(a)), -.44 * math.cos(a)) for a in [math.pi * i / 28 for i in range(29)]], egg)
ham = empty(); o = cyl((0, 0, 0), .42, 1.15, wood("maple", "#b9783f", "#9c5f2c"), rot=(0, math.pi / 2, 0), bevel=.06); o.parent = ham; o = cyl((0, 0, 1.75), .085, 3.4, pale, bevel=.02); o.parent = ham; 
for x in (-.36, .36): o = cyl((x, 0, 0), .425, .06, D.materials["d0"], rot=(0, math.pi / 2, 0), bevel=.015); o.parent = ham
HITS = [17, 34]
def swing(f):   # x of the mallet's face
    x = -5.6
    for i, h in enumerate(HITS):
        s = (f - h) / FPS
        if -.30 < s <= .10: x = max(x, -1.0 - 5.2 * (clamp(-s / .30) ** 1.6) + (min(s, .05) * 26 if s > 0 else 0))
        elif .10 < s < .5: x = max(x, .3 - 5.9 * soft((s - .10) / .36))
    return x
def drop(f, h): s = (f - h) / FPS - .05; return 0 if s < 0 else clamp(4.9 * 1.8 * s * s / H) - (.10 * abs(math.sin(clamp((s - .27) / .16) * math.pi)) if s > .27 else 0)
def move(f):
    d = [drop(f, h) for h in HITS]; low = sum(d) * H; r = []
    for i, o in enumerate(discs):
        if i < 2 and f > HITS[i]: s = (f - HITS[i]) / FPS; z = H * (i + .5) - H * (d[0] if i else 0); o.location = (min(26 * s, 1.3) + 9.5 * s, -.3 * s, max(H / 2, z + 1.2 * s - 0)); o.rotation_euler = (0, 0, 4 * s)
        else: k = .055 * math.sin(f * .75 + i * .9) * sum(math.exp(-2.6 * (f - h) / FPS) for h in HITS if f > h); o.location = (k * (i - .5), 0, H * (i + .5) - low); o.rotation_euler = (0, k * .5, 0)
        r.append(o)
    w = sum(math.exp(-1.9 * (f - h) / FPS) * math.sin(13 * (f - h) / FPS) for h in HITS if f > h) * .34; top = H * 5 - low; hop = sum(.5 * max(0, math.sin(clamp(((f - h) / FPS - .06) / .30) * math.pi)) * .5 for h in HITS); cup.location = (w * .16, 0, top + hop * .35); cup.rotation_euler = (0, w * .5, 0); eg.location = (w * .5, 0, top + .78 + hop); eg.rotation_euler = (0, w * 1.5, 0)
    x = swing(f); ham.location = (x - .58, 0, H * .52); ham.rotation_euler = (0, .10 + .05 * (x + 1), 0); return r + [cup, eg, ham]
every((0, 60), move)
area((-4, -5, 7), (0, 0, 1.5), 2.6, 900, "#fff1dc"); area((6, -2, 3), (0, 0, 1.5), 3, 260, "#bfe0ff"); area((2, 4, 6), (0, 0, 2), 2, 300, "#ffffff")
camera((.9, -10.6, 2.9), (.25, 0, 2.12), 40, 2.4, focus=(0, -.8, 1.8))
shoot("rebase", {"line": [(0, -.92, -.0), (0, -.92, H * 5 + 1.25)], "nodes": [(0, -.92, H * (i + .5)) for i in range(5)] + [(0, -.3, H * 5 + .8)]})
