// ---------------------------------------------------------------- letters that open like an accordion

/** Every outline of the font at eight widths (tools/glyphs.py). Between two of them the points simply travel, so a word can have any width. */
const TYPE = {};
/** The path of one letter at width `wd` (25 to 151), in units of the font. */
const PATHS = new Map();
function letter(s, wd, cut) {
  wd = Math.round(Math.min(151, Math.max(25, wd)) * 2) / 2; const key = s + wd + cut; let p = PATHS.get(key); if (p) return p;
  const W = TYPE.widths, G = TYPE[cut][s]; let i = 0; while (i < W.length - 2 && wd > W[i + 1]) i++;
  const u = (wd - W[i]) / (W[i + 1] - W[i]), A = G.p[i], B = G.p[i + 1], X = (n) => A[2 * n] + (B[2 * n] - A[2 * n]) * u, Y = (n) => -(A[2 * n + 1] + (B[2 * n + 1] - A[2 * n + 1]) * u), path = new Path2D();
  let from = 0;
  for (const end of G.e) { // quadratic outlines: between two points off the curve lies one on it
    const n = end - from + 1, at = (k) => from + ((k % n) + n) % n; let s0 = 0; while (s0 < n && !G.f[from + s0]) s0++;
    path.moveTo(X(at(s0)), Y(at(s0)));
    for (let k = 1; k <= n; k++) { const q = at(s0 + k); if (G.f[q]) path.lineTo(X(q), Y(q)); else { const r = at(s0 + k + 1); if (G.f[r]) { path.quadraticCurveTo(X(q), Y(q), X(r), Y(r)); k++; } else path.quadraticCurveTo(X(q), Y(q), (X(q) + X(r)) / 2, (Y(q) + Y(r)) / 2); } }
    path.closePath(); from = end + 1;
  }
  p = { path, w: G.w[i] + (G.w[i + 1] - G.w[i]) * u }; if (PATHS.size > 6000) PATHS.clear(); PATHS.set(key, p); return p;
}
const CAP = 1456 / 2048; // how high a capital is
const SPACE = (wd) => 150 + wd * 3.2, TIGHT = (wd) => wd < 100 ? 34 - .48 * wd : -14; // narrow letters need air
const wide = (s, cap, wd, cut = "up") => { let w = 0; for (const c of s) w += c === " " ? SPACE(wd) : letter(c, wd, cut).w + TIGHT(wd); return w * cap / 1456; };
/** Writes `s` with capitals `cap` pixels high, its foot on y. `align` 0 left, .5 middle, 1 right; `sy` makes it taller only. */
function write(k, s, x, y, cap, wd, { cut = "up", align = 0, ink, sy = 1 } = {}) {
  const z = cap / 1456; if (ink) k.fillStyle = ink; k.save(); k.translate(x - wide(s, cap, wd, cut) * align, y); k.scale(z, z * sy);
  for (const c of s) { if (c === " ") { k.translate(SPACE(wd), 0); continue; } const l = letter(c, wd, cut); k.fill(l.path); k.translate(l.w + TIGHT(wd), 0); }
  k.restore();
}
/** The width at which `s` is `w` pixels long with capitals of `cap`. */
function widthFor(s, cap, w, cut = "up") { let a = 25, z = 151; for (let i = 0; i < 12; i++) { const m = (a + z) / 2; if (wide(s, cap, m, cut) < w) a = m; else z = m; } return (a + z) / 2; }
/** Writes `s` so that it fills a box exactly: first the width of the letters gives, then their height. */
function fill(k, s, x, y, w, h, o = {}) { let wd = widthFor(s, h, w, o.cut), got = wide(s, h, wd, o.cut), sx = Math.abs(got - w) < 2 ? 1 : w / got; if (sx > 1.02) sx = Math.min(sx, 1.35); k.save(); k.translate(x, y); k.scale(sx, 1); write(k, s, 0, 0, h, wd, { ...o, align: 0 }); k.restore(); }
