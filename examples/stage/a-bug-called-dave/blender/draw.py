# python draw.py place:die word:once ... ; "all" draws every picture that isn't there yet.
from bug import *
from bug import _F, ALT
import time, importlib
from places import *
try: from scenes import *
except ImportError: SCENES = {}; REST = []
F_ = dict(place=place, **SCENES); ALL = [f"place:{k}" for k in PLACES] + REST; w = int(os.environ.get("WIDE", 1920))
for a in (ALL if sys.argv[1:] == ["all"] else sys.argv[1:]):
    n, k = a.split(":"); os.makedirs(f"{OUT}/{n}", exist_ok=True); J = bool(os.environ.get("JPG")) and n != "cut"; p = f"{OUT}/{n}/{k}.{'jpg' if J else 'png'}"
    if os.path.exists(p) and not os.environ.get("AGAIN"): continue
    t = time.time(); fresh(); _F.clear(); R.seed(3); ALT[0] = k.endswith("~"); F_[n](k.rstrip("~")); s = C.scene; s.render.resolution_x = w; s.render.resolution_y = w * 9 // 16; s.cycles.samples = int(os.environ.get("SPP", 80)); s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", 4)); s.render.use_motion_blur = False; s.render.image_settings.file_format = "JPEG" if J else "PNG"; s.render.image_settings.color_mode = "RGBA" if n == "cut" else "RGB"; s.render.image_settings.quality = 95; s.render.filepath = p; bpy.ops.render.render(write_still=True); print(a, round(time.time() - t, 1), flush=True)
