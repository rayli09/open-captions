# the land of the world as a picture, 2048 x 1024 (Natural Earth, public domain)
import json, sys
from PIL import Image, ImageDraw, ImageFilter
d = json.load(open(sys.argv[1])); im = Image.new("L", (4096, 2048), 0); g = ImageDraw.Draw(im)
for f in d["features"]:
    q = f["geometry"]; ps = [q["coordinates"]] if q["type"] == "Polygon" else q["coordinates"]
    for p in ps:
        for i, r in enumerate(p): g.polygon([((x + 180) / 360 * 4096, (90 - y) / 180 * 2048) for x, y, *_ in r], fill=0 if i else 255)
im.resize((2048, 1024), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.6)).save(sys.argv[2])
