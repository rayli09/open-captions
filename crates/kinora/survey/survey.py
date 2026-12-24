"""What each page in open-captions/examples/stage asks of a browser, read from its source.

    uv run python survey/survey.py ../../examples/stage > survey/pages.md

Comments are taken out first. A method counts when it is called on anything (`.arc(`), so a page's
own function with a canvas name could be counted by mistake; AMBIGUOUS names need a canvas nearby.
"""
import re, sys, json
from collections import Counter, defaultdict
from pathlib import Path

METHODS = """save restore scale rotate translate transform setTransform getTransform resetTransform clearRect fillRect
strokeRect beginPath fill stroke clip isPointInPath isPointInStroke fillText strokeText measureText drawImage
createLinearGradient createRadialGradient createConicGradient createPattern getImageData putImageData createImageData
setLineDash closePath moveTo lineTo quadraticCurveTo bezierCurveTo arc arcTo ellipse rect roundRect reset
beginLayer endLayer transferToImageBitmap""".split()
PROPS = """globalAlpha globalCompositeOperation filter fillStyle strokeStyle lineWidth lineCap lineJoin miterLimit
lineDashOffset shadowBlur shadowColor shadowOffsetX shadowOffsetY font textAlign textBaseline direction letterSpacing
wordSpacing fontKerning fontStretch fontVariantCaps textRendering imageSmoothingEnabled imageSmoothingQuality""".split()
BROWSER = {
    "webgl": r"stage\.shader\(|getContext\(\s*[\"']webgl",
    "shader(stage)": r"stage\.shader\(",
    "2d": r"getContext\(\s*[\"']2d",
    "OffscreenCanvas": r"OffscreenCanvas", "Path2D": r"Path2D", "DOMMatrix": r"DOMMatrix",
    "fetch": r"\bfetch\(", "FontFace": r"FontFace|document\.fonts", "@font-face": r"@font-face",
    "Image": r"new Image\b|createImageBitmap", "SVG path length": r"getPointAtLength|getTotalLength",
    "Intl/Segmenter": r"\bIntl\.", "getComputedStyle": r"getComputedStyle", "getBoundingClientRect": r"getBoundingClientRect|offsetWidth|offsetLeft|offsetTop|offsetHeight",
    "Range": r"createRange", "createElement": r"createElement(NS)?\(", "innerHTML": r"innerHTML", "score": r"stage\.score\(",
    "stage.image/still": r"stage\.(image|still)\(", "stage.keys": r"stage\.keys\(", "stage.words": r"stage\.words",
}
LAYER = r"data-layer=[\"']?([\w-]+)"

def code(text):
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    return re.sub(r"(?m)(^|[\s;{}(,])//.*$", r"\1", text)

def read(path):
    raw = re.sub(r'<script src="(js/[^"]+)">', lambda m: "<script>" + (path.parent / m[1]).read_text(), path.read_text()); src = code(raw)
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", src, re.S))
    js = "\n".join(re.findall(r"<script[^>]*>(.*?)</script>", src, re.S))
    html = re.sub(r"<(style|script)[^>]*>.*?</\1>", "", src, flags=re.S)
    has = lambda p, s=src: re.search(p, s) is not None
    out = {"name": path.parent.name, "bytes": len(raw)}
    canvas = has(BROWSER["2d"])
    out["canvas"] = {m for m in METHODS if canvas and has(rf"\.{m}\(", js)}
    out["props"] = {p for p in PROPS if canvas and (has(rf"\.{p}\s*[+*/-]?=(?!=)", js) or has(rf"\b{p}\s*:", js))}
    out["ops"] = set(re.findall(r"[\"'](source-(?:in|out|atop)|destination-(?:over|in|out|atop)|lighter|copy|xor|multiply|screen|overlay|darken|lighten|color-dodge|color-burn|hard-light|soft-light|difference|exclusion|hue|saturation|color|luminosity)[\"']", js)) if "globalCompositeOperation" in js or "source-" in js or "destination-" in js else set()
    out["filters"] = set(re.findall(r"\b(blur|brightness|contrast|grayscale|sepia|saturate|hue-rotate|invert|drop-shadow|opacity)\(", " ".join(re.findall(r"filter[^;\n]*", src))))
    out["filters"] |= {"url(#svg)"} if has(r"filter[^;\n]*url\(#") else set()
    out["css"] = set(re.findall(r"(?:^|[;{\s])([a-z-]+)\s*:(?!:)[^;{}]*[;}]", css)) - {"from", "to"}
    out["svg"] = set(re.findall(r"<(svg|path|circle|rect|line|g|text|textPath|filter|fe\w+|mask|clipPath|use|defs|linearGradient|radialGradient|pattern|image|polygon|polyline|ellipse|symbol)\b", src)) if has(r"<svg|createElementNS|feTurbulence") else set()
    out["browser"] = {k for k, p in BROWSER.items() if has(p)}
    out["layers"] = set(re.findall(LAYER, src)) | set(re.findall(r"stage\.(?:image|still)\(\s*[\"'](\w+)", js))
    out["fonts"] = {f.strip(" \"'") for f in re.findall(r"font-family:\s*([^;}{]+)", css)} | {m.strip() for m in re.findall(r"(?:px|em|vw|vh)(?:/[\d.a-z]+)?\s+((?:[\"']?[A-Z][\w .-]+[\"']?)(?:,\s*[\w \"'-]+)*)", src)}
    out["animated DOM"] = has(r"@keyframes|animation") or has(r"\.style\.|style\.setProperty", js) or has(r"var\(--time", css)
    return out

def main():
    pages = [read(p) for p in sorted(Path(sys.argv[1]).expanduser().glob("*/index.html"))]
    if "--json" in sys.argv:
        print(json.dumps(pages, default=sorted, indent=1)); return
    n = len(pages); print(f"# What {n} pages use\n\nMade by `survey/survey.py`; do not edit.\n")
    def table(title, key, floor=1):
        c = Counter(x for p in pages for x in p[key])
        print(f"## {title}\n\n| | pages |\n|---|---|"); [print(f"| `{k}` | {v} |") for k, v in c.most_common() if v >= floor]; print()
    for t, k in [("Browser functions", "browser"), ("Canvas calls", "canvas"), ("Canvas settings", "props"), ("Canvas mixing", "ops"),
                 ("Filters, canvas or CSS", "filters"), ("SVG elements", "svg"), ("CSS properties", "css"), ("Footage layers", "layers")]: table(t, k)
    print("## Page by page\n\n| page | WebGL | 2D calls | CSS props | filters | mixing | SVG | layers | text in | sound |\n|---|---|---|---|---|---|---|---|---|---|")
    for p in pages:
        b = p["browser"]; text = [w for w, on in (("canvas", {"fillText", "strokeText"} & p["canvas"]), ("DOM", bool({"font", "font-size", "font-family"} & p["css"]))) if on]
        print(f"| {p['name']} | {'yes' if 'webgl' in b else ''} | {len(p['canvas'])} | {len(p['css'])} | {' '.join(sorted(p['filters']))} | {' '.join(sorted(p['ops']))} | {len(p['svg']) or ''} | {' '.join(sorted(p['layers']))} | {' '.join(text)} | {'yes' if 'score' in b else ''} |")
main()
