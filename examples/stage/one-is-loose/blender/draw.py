# python draw.py dive:0-119 fix:3,7 ... ; "all" draws every picture that isn't there yet.
import time
from scenes import *
import model
def moving(go, count, s):
    """writes down where everything that moves is in every picture, so that Blender can blur it by half a picture's time"""
    was = {}; seen = {}
    for f in range(-1, count + 1):
        go(f)
        for o in s.objects:
            v = (*o.location, *o.rotation_euler, *o.scale); seen.setdefault(o, []).append(v)
    for o, vs in seen.items():
        if all(v == vs[0] for v in vs): continue
        for f, v in enumerate(vs, -1): o.location, o.rotation_euler, o.scale = v[:3], v[3:6], v[6:]; [o.keyframe_insert(p, frame=f) for p in ("location", "rotation_euler", "scale")]
        linear(o)
    s.render.use_motion_blur = True; s.render.motion_blur_shutter = float(os.environ.get("SHUT", .6))
w = int(os.environ.get("WIDE", 1920)); every_ = int(os.environ.get("EVERY", 1))
for a in ([f"{k}:0-{n - 1}" for k, (_, n) in SHOTS.items()] if sys.argv[1:] == ["all"] else sys.argv[1:]):
    n, k = a.split(":"); os.makedirs(f"{OUT}/{n}", exist_ok=True); ns = [x for q in k.split(",") for x in (range(int(q.split("-")[0]), int(q.split("-")[1]) + 1, every_) if "-" in q else [int(q)])]
    ns = [x for x in ns if os.environ.get("AGAIN") or not os.path.exists(f"{OUT}/{n}/{x:03d}.{'png' if n == 'cut' else 'jpg'}")]
    if not ns: continue
    t = time.time(); model._m.clear(); R.seed(3); go = SHOTS[n][0](); s = bpy.context.scene; s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 24)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.use_motion_blur = False; cut_ = n == "cut"; s.render.image_settings.file_format = "PNG" if cut_ else "JPEG"; s.render.image_settings.color_mode = "RGBA" if cut_ else "RGB"; s.render.image_settings.quality = 95; ext = "png" if cut_ else "jpg"; print(n, "built", round(time.time() - t, 1), flush=True)
    if n not in ("scan", "cut"): moving(go, SHOTS[n][1], s)
    for x in ns: t = time.time(); go(x); s.frame_set(x); s.render.filepath = f"{OUT}/{n}/{x:03d}.{ext}"; bpy.ops.render.render(write_still=True); print(n, x, round(time.time() - t, 1), flush=True)
