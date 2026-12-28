# The goose, the star of the film: one swept body, a beak, eyes, wings; and what it wears.
from lib import *
def spline(pts, per=10):
    q = [pts[0]] + list(pts) + [pts[-1]]; out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1:i + 3]
        for j in range(per): t = j / per; out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return out + [tuple(q[-1])]
def sweep(pts, m, n=48, parent=None, per=10, **k):
    """pts: x, z, half width across, half height along the bend; the spine lies in the plane y = 0"""
    s = spline(pts, per); v, f = [], []
    for i, (x, z, w, h) in enumerate(s):
        a, b = s[max(0, i - 1)], s[min(len(s) - 1, i + 1)]; tx, tz = b[0] - a[0], b[1] - a[1]; l = math.hypot(tx, tz) or 1; nx, nz = -tz / l, tx / l
        for j in range(n): t = j * math.tau / n; v.append((x + nx * h * math.sin(t), w * math.cos(t), z + nz * h * math.sin(t)))
    for i in range(len(s) - 1): f += [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for j in range(n)]
    f += [tuple(range(n))[::-1], tuple(range(len(v) - n, len(v)))]; return mesh(v, f, m, parent=parent, **k)
def fur(o, count, length, m, kids=6, clump=.3, rough=.03, seed=1, width=1.):
    o.data.materials.append(m); o.modifiers.new("fur", "PARTICLE_SYSTEM"); s = o.particle_systems[-1]; s.seed = seed; p = s.settings; p.type = "HAIR"; p.count = count; p.hair_length = length; p.hair_step = 3; p.material = len(o.data.materials); p.child_type = "INTERPOLATED"; p.child_percent = kids; p.rendered_child_count = kids; p.clump_factor = clump; p.roughness_1 = rough; p.roughness_2 = rough; p.root_radius = width; p.tip_radius = .1; p.radius_scale = .004; p.brownian_factor = length * .25; p.use_advanced_hair = True; return p
UP = [(-.42, .50, .02, .02), (-.40, .30, .20, .16), (-.28, .16, .36, .30), (-.05, .20, .42, .40), (.22, .40, .38, .38), (.48, .74, .27, .29), (.62, 1.18, .175, .185), (.67, 1.55, .145, .15), (.74, 1.84, .155, .165), (.90, 1.99, .165, .185), (1.05, 1.98, .135, .155), (1.14, 1.955, .09, .10)]   # sitting up
BODY = [(-1.32, .70, .02, .02), (-1.12, .62, .16, .08), (-.85, .52, .34, .26), (-.42, .40, .47, .44), (.05, .36, .50, .50), (.45, .48, .42, .46), (.68, .80, .27, .30), (.72, 1.18, .175, .185), (.69, 1.55, .145, .15), (.74, 1.84, .155, .165), (.90, 1.99, .165, .185), (1.05, 1.98, .135, .155), (1.14, 1.955, .09, .10)]
def goose(at=(0, 0, 0), turn=0., size=1., neck=(0, 0), wings=True, down=0, legs=False, body=BODY, blink=False):
    """neck moves the head (x, z) and the neck follows"""
    g = empty(at); g.rotation_euler = (0, 0, turn); g.scale = (size,) * 3; w = mat("feather", "#f6f3ec", .75, sheen=.5, bump=.25, bscale=26, stretch=(1, 1, 2.2), sss=.12); ye = mat("beak", "#f58a1c", .32, coat=.5, sss=.1, color2="#ee7714", scale=3); bk = mat("eye", "#0b0908", .05, coat=1.); nx, nz = neck
    pts = [(x + nx * clamp((z - .9) / .9), z + nz * clamp((z - .9) / .9), a, b) if i > 5 else (x, z, a, b) for i, (x, z, a, b) in enumerate(body)]; b = sweep(pts, w, parent=g)
    if down: fur(b, down, .024, mat("down", "#ffffff", .55, sheen=.3, sss=.0), 8, .15, .012, width=.8)
    h = empty((nx, 0, nz)); h.parent = g; hx = 1.04
    sweep([(hx, 1.99, .125, .12), (hx + .10, 1.995, .118, .10), (hx + .24, 1.945, .098, .058), (hx + .38, 1.90, .085, .036), (hx + .45, 1.885, .055, .022), (hx + .465, 1.88, .02, .01)], ye, parent=h); sweep([(hx + .02, 1.915, .10, .055), (hx + .16, 1.885, .085, .035), (hx + .34, 1.853, .068, .022), (hx + .41, 1.848, .035, .012)], mat("beak2", "#d9690f", .4, coat=.4), parent=h)
    for s in (-1, 1):
        ball((.985, s * .168, 2.045), .040, bk, (1, .55, 1), parent=h); ball((.985, s * .160, 2.045), .054, mat("rim", "#f0a24a", .6), (1, .5, 1), parent=h); ball((.995, s * .192, 2.060), .009, mat("glint", "#ffffff", .3, glow=3), parent=h); ball((hx + .16, s * .088, 1.985), .012, mat("nos", "#7a3a08", .6), (1.9, .5, .8), parent=h)
        if blink: ball((.985, s * .172, 2.056), .046, mat("lid", "#efe7d8", .7), (1.05, .5, .8), parent=h)
        if wings:
            o = sweep([(.42, .66, .02, .05), (.25, .68, .07, .22), (-.2, .62, .08, .30), (-.7, .60, .06, .20), (-1.12, .66, .03, .09), (-1.42, .74, .01, .02)], w, parent=g); o.location = (0, s * .455, -.06); o.rotation_euler = (s * .22, 0, s * -.10)
            for i in range(5): q = sweep([(.02, .0, .012, .05), (-.35, .0, .02, .075), (-.72, .02, .008, .02)], w, parent=g); q.location = (-.18 - i * .13, s * (.545 - i * .028), .40 + i * .052); q.rotation_euler = (s * .22, -.04 * i, s * -.08)
        if legs: tube([(-.05, s * .17, -.02), (-.02, s * .17, -.42)], .035, ye, parent=g); mesh([(-.06, s * .17, -.42), (.24, s * .17 - .13, -.45), (.28, s * .17, -.45), (.24, s * .17 + .13, -.45), (-.06, s * .17, -.46)], [(0, 1, 2), (0, 2, 3), (4, 2, 1), (4, 3, 2), (0, 4, 1), (0, 3, 4)], ye, parent=g, bevel=.01)
    return g, h
def specs(h, kind, color="#17181b", lens=None):   # glasses, on the head h
    m = mat("frame", color, .2, coat=1.); gl = lens and mat("lens", lens, .03, .0, 1., trans=0)
    for s in (-1, 1):
        c = Vector((1.0, s * .205, 2.045)); n = 40; ring = []
        for i in range(n):
            a = i * math.tau / n; r = .115
            if kind == "star": r = .10 * (1 + .30 * math.cos(5 * (a - math.pi / 2)))
            if kind == "heart": q = (a - math.pi / 2 + math.pi) % math.tau - math.pi; r = .125 * (1 - .28 * math.exp(-(q / .32) ** 2)) * (1 + .16 * math.exp(-((abs(q) - math.pi) / .4) ** 2))
            if kind == "square": r = .10 / max(abs(math.cos(a)), abs(math.sin(a)) * 1.25, .72)
            if kind == "cat": r = .108 * (1 + .45 * math.exp(-((a - 2.55) / .35) ** 2)) * (1 - .15 * abs(math.sin(a)))
            ring.append(c + Vector((r * math.cos(a), 0, r * math.sin(a))))
        tube(ring, .016, m, cyclic=True, parent=h, kind="POLY", res=4)
        if gl: mesh([tuple(p) for p in ring] + [tuple(c + Vector((0, s * .03, 0)))], [(i, (i + 1) % n, n) for i in range(n)], gl, parent=h)
        tube([(.90, s * .19, 2.07), (.78, s * .19, 2.09), (.70, s * .165, 2.03)], .012, m, parent=h, kind="POLY")
    tube([(1.10, -.185, 2.06), (1.17, -.09, 2.095), (1.17, .09, 2.095), (1.10, .185, 2.06)], .013, m, parent=h)
