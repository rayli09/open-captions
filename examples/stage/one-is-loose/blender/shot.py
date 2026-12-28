# One shot for export.py, which wants a function scene(k): SHOT=dive python export.py shot.py ../assets/dive 0 120
from scenes import *
R.seed(3); draw = SHOTS[os.environ["SHOT"]][0](); S = bpy.context.scene; OPEN = {"scan": 0, "cut": 0, "build": .6, "fix": .6, "who": 1.4}.get(os.environ["SHOT"], 2.8)      # longer where hundreds of white things fly past, or they flicker
def scene(k): S.render.motion_blur_shutter = 1.8 if os.environ["SHOT"] == "build" and k >= 130 else OPEN; draw(k)      # the ring of bolts turns there
FAR = 6000 if os.environ["SHOT"] in ("dive", "gulls", "who") else 400
UNDER = -200; HEAVEN = os.environ["SHOT"] != "cut"
AROUND = .12 if os.environ["SHOT"] == "earth" else 5
CUTS_AT = []      # each shot is one move
