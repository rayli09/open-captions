"""Roboto Flex as numbers: every letter's outline at eight widths, upright and slanted, so the page can open a word like an accordion.
Needs fonttools, brotli.   python3 glyphs.py roboto-flex-latin-full-normal.woff2 OUT.json"""
import sys, json
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont as inst
W = [25, 40, 60, 80, 100, 115, 130, 151]
SIGNS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?’“”:-×&Ø³"
def outlines(slnt, wght):
    all = {s: dict(w=[], p=[], f=None, e=None) for s in SIGNS}
    for w in W:
        f = inst(TTFont(sys.argv[1]), dict(wdth=w, wght=wght, slnt=slnt, opsz=120, GRAD=0), inplace=False); f = inst(f, {a.axisTag: a.defaultValue for a in f['fvar'].axes}) if 'fvar' in f else f
        cmap, glyf, hmtx = f.getBestCmap(), f['glyf'], f['hmtx']
        for s in SIGNS:
            n = cmap[ord(s)]; g = glyf[n]; xy, ends, flags = g.getCoordinates(glyf)
            a = all[s]; a['w'].append(hmtx[n][0]); a['p'].append([int(v) for q in xy for v in q]); fl = [int(q) & 1 for q in flags]
            assert a['f'] in (None, fl), s
            a['f'], a['e'] = fl, list(map(int, ends))
    return all
out = dict(widths=W, em=2048, up=outlines(0, 1000), it=outlines(-10, 1000), mid=outlines(0, 560))
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
