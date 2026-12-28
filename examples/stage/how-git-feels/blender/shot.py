# One picture's scene for export.py, which wants a function scene(k): SHOT=fork python export.py shot.py ../assets/fork 0 57
import os, bpy, lib
todo = {}
lib.shoot = lambda name, points, first=0, last=56, before=None: todo.update(name=name, points=points, last=last, before=before)      # keeps what the script would draw
script = __import__(os.environ["SHOT"])
w = bpy.data.materials.get("wood")
if w and os.environ["SHOT"] in ("title", "plate"): i = w.node_tree.nodes["Principled BSDF"].inputs; i["Roughness"].default_value = .8; i["Coat Weight"].default_value = 0      # the page draws a flat shine too bright at this angle
for c in bpy.data.curves:      # fewer corners than Blender draws: the files stay small
    if c.dimensions == "3D": c.resolution_u = min(c.resolution_u, 3); c.bevel_resolution = min(c.bevel_resolution, 2)
if os.environ["SHOT"] == "force": bpy.context.scene.render.motion_blur_shutter = 1.5      # flying bricks flicker with less
def scene(k): todo["before"] and todo["before"](k)
TIMED = HEAVEN = True; UNDER = -200; FAR = 400; CUTS_AT = []
BENDING = [c.name for c in bpy.data.objects if c.type == "CURVE" and (c in getattr(script, "fr", []) or c == getattr(script, "limb", 0) or c in [t[0] for t in getattr(script, "twigs", [])])]
