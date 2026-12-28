"""Puts the pictures of each thing into one sheet and notes where each lies.  python pack.py IN OUT"""
import sys, json, glob, os, ast
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); cells = {}
code = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'things.py')).read(); names = {}; exec(next(l for l in code.split('\n') if l.startswith('def view(')), names); view = names['view']
for d in 'pea pear pearl car carp carpet pin pine pineapple bee beet beetle corn unicorn sign butter butterfly ham endive hamster panda'.split():
    F = {int(os.path.basename(f)[len(d):-4]): Image.open(f).convert('RGBA') for f in glob.glob(f'{src}/{d}[0-9][0-9].png')}
    if not F: continue
    if d not in ('bee', 'carp', 'carpet', 'unicorn', 'butterfly', 'beetle', 'hamster', 'panda'): F = {i: F[i] for i in F if i in (0, 1, 2, 5, 6)}   # turned: there and back
    parts, x, y, h, W = [], 2, 2, 0, 3400; cells[d] = {}
    for i, im in sorted(F.items()):
        up, wide = view(d, i); S = im.width; m = 85 * wide / 30 / 8.6 * S; x0, y0, x1, y1 = im.getbbox(); x0, y0 = max(0, x0 - 2), max(0, y0 - 2); c = im.crop((x0, y0, min(S, x1 + 2), min(S, y1 + 2)))
        if x + c.width > W: x, y, h = 2, y + h + 4, 0
        cells[d][i] = [x, y, c.width, c.height, x0 - S // 2, round(y0 - S / 2 - (1.04 + up) * m), round(m, 1)]; parts.append((c, x, y)); x += c.width + 4; h = max(h, c.height)
    sheet = Image.new('RGBA', (W, y + h + 2)); [sheet.paste(c, (a, b)) for c, a, b in parts]; sheet.save(f'{out}/{d}.webp', quality=86, alpha_quality=90, method=4); print(d, len(F), sheet.size, os.path.getsize(f'{out}/{d}.webp') // 1024, 'KB')
open(f'{out}/cells.js', 'w').write('const CELLS = ' + json.dumps(cells) + ';\n')
