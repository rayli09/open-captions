"""Which pages each set of features would draw. Reads what survey.py found.

    uv run python survey/survey.py ../../examples/stage --json | uv run python survey/cover.py
"""
import json, sys
pages = json.load(sys.stdin)
PLAIN_CSS = {"margin", "overflow", "background", "position", "inset", "width", "height", "display", "left", "top", "image-rendering"}
def needs(p):
    c, s, b, css = set(p["canvas"]), set(p["props"]), set(p["browser"]), {x for x in p["css"] if not x.startswith("--")}
    n = set()
    if "2d" in b: n.add("canvas core")
    if c & {"stroke", "strokeRect", "strokeText", "setLineDash"}: n.add("strokes")
    if c & {"createLinearGradient", "createRadialGradient", "createConicGradient"}: n.add("gradients")
    if "shadowBlur" in s or "shadowColor" in s: n.add("shadows")
    if "filter" in s and set(p["filters"]) - {"url(#svg)"} and "2d" in b: n.add("canvas filters")
    if c & {"getImageData", "putImageData", "createImageData"}: n.add("raw pixels")
    if "createPattern" in c: n.add("patterns")
    if "Path2D" in b or "SVG path length" in b: n.add("path objects")
    if "shader(stage)" in b: n.add("stage.shader")
    if "webgl" in b and "shader(stage)" not in b: n.add("free WebGL")
    if p["layers"]: n.add("footage")
    if css - PLAIN_CSS or b & {"innerHTML", "getBoundingClientRect", "getComputedStyle"}: n.add("HTML text and CSS")
    if p["svg"]: n.add("SVG")
    if b & {"@font-face", "FontFace"}: n.add("font files")
    if b & {"Image", "fetch"}: n.add("image files, fetch")
    return n
want = {p["name"]: needs(p) for p in pages}
have, left = {"canvas core"}, dict(want)
print("| add | pages drawn | new ones |\n|---|---|---|")
def step(name):
    new = [k for k, v in left.items() if v <= have]
    for k in new: del left[k]
    print(f"| {name} | {len(want) - len(left)} | {', '.join(new)} |")
step("canvas core")
ORDER = [["strokes"], ["gradients"], ["stage.shader"], ["shadows", "canvas filters"], ["raw pixels", "patterns", "path objects"], ["footage"], ["font files", "image files, fetch"], ["HTML text and CSS"], ["SVG"], ["free WebGL"]]
for more in ORDER: have |= set(more); step(" + ".join(more))
print("\nHow many pages need each:", ", ".join(f"{k} {sum(k in v for v in want.values())}" for k in ["canvas core"] + sum(ORDER, [])))
