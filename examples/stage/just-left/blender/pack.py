"""Puts the pictures of each thing into one sheet and notes where each lies.  python pack.py IN OUT"""
import sys, json, glob, os
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); cells = {}; M = 85 / 30 / 8.6   # a metre, in widths of the picture
for d in 'left right hole jar dog monday pigeon'.split():
    F = {int(os.path.basename(f)[len(d):-4]): Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'{src}/{d}[0-9][0-9].png'))}
    if not F: continue
    parts, x, y, h, W = [], 2, 2, 0, 3600; cells[d] = [None] * 24
    for i, im in F.items():
        S = im.width; x0, y0, x1, y1 = im.getbbox(); x0, y0 = max(0, x0 - 2), max(0, y0 - 2); c = im.crop((x0, y0, min(S, x1 + 2), min(S, y1 + 2)))
        if x + c.width > W: x, y, h = 2, y + h + 4, 0
        cells[d][i] = [x, y, c.width, c.height, x0 - S // 2, y0 - round(S * (.5 + 1.04 * M)), S]; parts.append((c, x, y)); x += c.width + 4; h = max(h, c.height)
    sheet = Image.new('RGBA', (W, y + h + 2)); [sheet.paste(c, (a, b)) for c, a, b in parts]; sheet.save(f'{out}/{d}.webp', quality=88, alpha_quality=92, method=4); print(d, len(F), sheet.size, os.path.getsize(f'{out}/{d}.webp') // 1024, 'KB')
open(f'{out}/cells.js', 'w').write('const CELLS = ' + json.dumps(cells) + ';\n')
