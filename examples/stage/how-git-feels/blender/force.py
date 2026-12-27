from lib import *
fresh(); s_ = bpy.context.scene; world("#ffd83a", .8); R = random.Random(3)
yel = mat("yel", "#ffd21a", .8, bump=.2, bscale=30, color2="#f7c60c", scale=1.2); bricks = [mat(f"b{i}", c, .72, bump=.9, bscale=26, color2=d, scale=5) for i, (c, d) in enumerate([("#f6d04a", "#eac03a"), ("#f0c02c", "#e2b224"), ("#f8dc74", "#f0cf5c"), ("#e6ad1c", "#d89f14")])]; iron = mat("iron", "#1b1b1f", .34, .9, bump=.6, bscale=14, rvar=.12); steel = mat("steel", "#3a3b40", .3, 1, rvar=.1); white = mat("white", "#fff6dc", .5); green = mat("green", "#2f7d4f", .4, coat=.4); red = mat("red", "#d0301f", .4, coat=.4)
box((0, 0, -.25), (60, 40, .5), yel, bevel=0); box((0, 11, 10), (60, .4, 30), yel, bevel=0)
bpy.ops.rigidbody.world_add(); rw = s_.rigidbody_world; rw.point_cache.frame_start = 0; rw.point_cache.frame_end = 62; rw.substeps_per_frame = 14; rw.solver_iterations = 20
def solid(o, kind="ACTIVE", mass=1., shape="BOX", fr=.7, kin=False):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(type=kind); b = o.rigid_body; b.mass = mass; b.collision_shape = shape; b.friction = fr; b.restitution = .12; b.kinematic = kin; b.use_margin = True; b.collision_margin = .004; b.use_deactivation = kind == "ACTIVE" and not kin; b.use_start_deactivated = kind == "ACTIVE" and not kin; b.linear_damping = .03; o.select_set(False)
fl = box((0, 0, -.5), (60, 40, 1.0), None, bevel=0); fl.hide_render = True; solid(fl, "PASSIVE", fr=.9)
# a neat little house of bricks
BW, BH, BD = .62, .30, .31; COL, ROW = 7, 13; W0 = COL * BW
for r in range(ROW):
    z = BH * (r + .5)
    for y in (-1.05, 1.05):
        for c in range(COL + (r % 2)):
            x = -W0 / 2 + BW * (c + (.5 if r % 2 == 0 else 0)); w = BW
            if r % 2 and c in (0, COL): w = BW / 2; x += (BW / 4 if c == 0 else -BW / 4)
            if y < 0 and ((2 <= r < 9 and abs(x) < .45 and r < 7) ): continue
            o = box((x, y, z), (w - .012, BD, BH - .010), R.choice(bricks), bevel=.018, seg=2); solid(o, mass=.8 * w / BW)
    for x in (-W0 / 2 + BD / 2, W0 / 2 - BD / 2):
        for c in range(3): o = box((x, -.60 + .60 * c, z), (BD, .588, BH - .010), R.choice(bricks), bevel=.018, seg=2); solid(o, mass=.8)
o = box((0, -1.05, BH * 7 + .15 - .15), (1.25, BD, .001), white, bevel=0); D.objects.remove(o)
door = box((0, -1.05, BH * 4.5), (.84, .10, BH * 5 - .02), green, bevel=.02); solid(door, mass=1.); knob = ball((.30, -1.14, BH * 4.4), .05, white); knob.parent = door; knob.location = (.30, -.09, 0)
# its roof: steps of long planks, and a flag for whoever was so proud of it
top = BH * ROW
for k in range(6): o = box((0, 0, top + .11 + k * .22), (W0 + .5 - k * .74, 2.6 - k * .10, .21), red, bevel=.03, seg=2); solid(o, mass=1.6 - k * .2)
pole = box((0, 0, top + 1.32 + .55), (.05, .05, 1.1), white, bevel=.01); solid(pole, mass=.1); fg = box((.36, 0, .36), (.66, .02, .36), green, bevel=.005); fg.parent = pole
# the ball
PIV = Vector((-3.1, 0, 14.5)); LEN = 12.4; HIT = 21; RB = 1.08
wb = ball((0, 0, 0), RB, iron); solid(wb, mass=400, shape="SPHERE", kin=True); eyelet = tube([(.2 * math.cos(a), 0, RB + .16 + .2 * math.sin(a)) for a in [k * math.tau / 12 for k in range(12)]], .06, steel, cyclic=True); eyelet.parent = wb; 
links = []
for k in range(30): o = tube([((.13 if k % 2 else .0) * math.cos(a) , (.0 if k % 2 else .13) * math.cos(a), RB + .55 + k * .37 + .24 * math.sin(a)) for a in [j * math.tau / 12 for j in range(12)]], .05, steel, cyclic=True, res=3); o.parent = wb
def ang(f): s = (f - HIT) / FPS; return -1.02 * math.cos(math.pi / 2 * clamp((s + .95) / .95)) if s < 0 else .30 * math.sin(min(s * 4.2, 1.9)) + (.0 if s < .45 else -.0) 
def move(f): a = ang(f); wb.location = PIV + Vector((math.sin(a) * LEN, 0, -math.cos(a) * LEN)); wb.rotation_euler = (0, -a, 0); return [wb]
every((0, 62), move)
import time; t0 = time.time(); bpy.ops.ptcache.free_bake_all(); bpy.ops.ptcache.bake_all(bake=True); print("baked", time.time() - t0)
area((-6, -7, 9), (0, 0, 2), 2.4, 1500, "#fffaf0"); area((8, -4, 5), (0, 0, 2), 4, 420, "#fff0c0"); area((3, 7, 9), (0, 0, 3), 3, 700, "#fff4d0")
camera((.5, -13.6, 2.9), (.1, 0, 3.05), 40, 4, focus=(0, -1.2, 2))
c = lambda f: PIV + Vector((math.sin(ang(f)) * LEN, 0, -math.cos(ang(f)) * LEN))
shoot("force", {"arc": [tuple(c(f)) for f in range(0, HIT + 1)], "house": [(-W0 / 2, -1.2, 0), (-W0 / 2, -1.2, top), (0, -1.2, top + 1.4), (W0 / 2, -1.2, top), (W0 / 2, -1.2, 0)], "node": [tuple(c(0))], "hit": [tuple(c(HIT))], "pivot": [tuple(PIV)]})
