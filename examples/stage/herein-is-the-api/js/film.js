const W = 1920, H = 1080, TAU = Math.PI * 2, { keys } = stage, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, atan2, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const dice = (s) => { s = (s * 7919 + 11) % 2147483647; for (let i = 0; i < 3; i++) s = s * 16807 % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const tint = (hex, k) => { const n = parseInt(hex.slice(1), 16), to = k > 0 ? [250, 244, 228] : [24, 12, 14]; return "#" + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(mix(v, to[i], abs(k))).toString(16).padStart(2, "0")).join(""); };
const INK = "#170d08", RED = "#b2260f", BLUE = "#1f3f94", GREEN = "#2f7a5c", PINK = "#d58a94", WHITE = "#f4efe2";

// ---------------------------------------------------------------- THE PEN
// A broad pen is a short edge held at one angle. A letter is only the way its middle goes, in widths of the nib, y upwards from the line:
// straight down it is thick, up to the right it is a hair. Every letter: how far to go on, then the strokes in the order a hand makes them.
const NIB = 40 * PI / 180, XH = 4.7;
const HAND = {
  a: [3.45, "M-.15 3.7L.1 3.4L1 4.35L1.6 3.8L1.6 .8L1.95 .35M1.55 2.95L0 1.95L0 .95L.5 .35L1.5 1.15"],
  b: [3.6, "M-.35 6.85L0 6.4L0 .95L.55 .35M.3 3.55L1.3 4.4L1.8 3.85L1.8 1.15L.7 .25"],
  c: [3.05, "M1.15 4.4L0 3.5L0 .95L.6 .35L1.7 1.15M1.15 4.4L1.7 3.75"],
  d: [3.6, "M1.15 4.4L0 3.5L0 .95L.55 .35M-.45 6.75L.05 6.3L1.8 3.95L1.8 1.15L.7 .25"],
  e: [3.35, "M1.15 4.4L0 3.5L0 .95L.6 .35L1.75 1.2M1.2 4.35L1.75 3.75L1.75 3.15L.1 2"],
  f: [2.35, "M0 5.8L0 .8L.35 .35M0 5.6L.8 6.75L1.4 6.15M-.7 4.25L1.2 4.25"],
  g: [3.6, "M1.15 4.4L0 3.5L0 1.5L.5 .95L1.6 1.75M1.2 4.35L1.8 3.8L1.8 -.6L.75 -1.45L-.35 -.8"],
  h: [3.6, "M-.35 6.85L0 6.4L0 .8L.35 .35M.3 3.55L1.3 4.4L1.8 3.85L1.8 .9L.9 -.4"],
  i: [1.8, "M-.35 4.35L0 3.9L0 .8L.4 .35M-.2 6.05L.2 5.6"],
  j: [1.8, "M-.35 4.35L0 3.9L0 -.6L-1 -1.45M-.2 6.05L.2 5.6"],
  k: [3.4, "M-.35 6.85L0 6.4L0 .8L.35 .35M.3 3.4L1.3 4.3L1.75 3.7L1.55 3L.25 2.1M.75 2.45L1.6 1.6L1.65 .8L2 .35"],
  l: [1.8, "M-.35 6.85L0 6.4L0 .8L.4 .35"],
  m: [5.4, "M-.35 4.35L0 3.9L0 .8L.35 .35M.3 3.55L1.35 4.4L1.8 3.9L1.8 .8L2.15 .35M2.1 3.55L3.15 4.4L3.6 3.9L3.6 .8L3.95 .35"],
  n: [3.6, "M-.35 4.35L0 3.9L0 .8L.35 .35M.3 3.55L1.35 4.4L1.8 3.9L1.8 .8L2.15 .35"],
  o: [3.6, "M1.15 4.4L0 3.5L0 .95L.55 .35M1.2 4.35L1.8 3.8L1.8 1.15L.7 .25"],
  p: [3.6, "M-.35 4.35L0 3.9L0 -1.7M.3 3.55L1.3 4.4L1.8 3.85L1.8 1.15L.7 .25L.1 .6"],
  q: [3.6, "M1.15 4.4L0 3.5L0 .95L.55 .35L1.6 1.15M1.2 4.35L1.8 3.8L1.8 -1.7"],
  r: [2.4, "M-.35 4.35L0 3.9L0 .8L.35 .35M.25 3.5L1 4.35L1.5 3.75"],
  s: [3.2, "M1 4.4L.05 3.6L.05 3.05L1.6 1.75L1.6 1.1L.65 .3M1 4.4L1.6 3.75M-.1 1L.6 .3"],
  t: [2.35, "M.35 5.6L0 5.2L0 .95L.5 .35L1.35 1.05M-.65 4.25L1.25 4.25"],
  u: [3.6, "M-.35 4.35L0 3.9L0 .8L.45 .3L1.5 1.15M1.45 4.35L1.8 3.9L1.8 .8L2.15 .35"],
  v: [3.6, "M-.35 4.9L0 4.4L0 1L.55 .35M1.2 4.35L1.8 3.8L1.8 1.15L.7 .25"],
  w: [5.4, "M-.35 4.9L0 4.4L0 .9L.45 .3L1.5 1.1M1.4 4.35L1.8 3.9L1.8 .95L2.35 .35M3 4.35L3.6 3.8L3.6 1.15L2.5 .25"],
  x: [3.3, "M-.35 4.35L.05 3.9L1.4 .85L1.8 .35M1.75 4.2L-.2 .5M.1 2.35L1.4 2.35"],
  y: [3.6, "M-.35 4.9L0 4.4L0 1L.55 .35L1.6 1.15M1.2 4.35L1.8 3.8L1.8 .9L.3 -1.5"],
  z: [3.3, "M-.2 4.1L1.7 4.1M1.6 4L0 .75M-.1 .65L1.8 .65"],
  0: [3.7, "M1.15 6.2L0 5.3L0 .95L.55 .35M1.2 6.15L1.8 5.6L1.8 1.15L.7 .25"], 1: [2.5, "M-.7 5.2L0 6L0 .8L.35 .35"],
  2: [3.6, "M-.05 5.2L.95 6.2L1.65 5.5L1.65 4.4L.05 .8M-.15 .65L1.95 .65"], 3: [3.5, "M0 5.4L.95 6.2L1.6 5.55L1.6 4.3L.5 3.4L1.7 2.5L1.7 1.15L.65 .25L-.1 .95"],
  4: [3.75, "M1.35 6.15L-.35 2.3M-.45 2.1L2.35 2.1M1.45 4.1L1.45 .6L1.8 .3"], 5: [3.6, "M1.85 5.9L.1 5.9L0 3.6L1 4.1L1.75 3.4L1.75 1.15L.65 .25L-.1 .95"],
  6: [3.6, "M1.5 6L0 4.6L0 .95L.55 .35M.25 3.1L1.2 3.8L1.8 3.2L1.8 1.15L.7 .25"], 7: [3.3, "M-.1 5.8L1.8 5.8L.5 .5"],
  8: [3.5, "M1 6.2L.1 5.4L.1 4.5L1.7 2.6L1.7 1.1L.65 .25M1 6.2L1.6 5.6L1.6 4.6L0 2.4L0 .95L.6 .35"], 9: [3.7, "M1.15 6.2L0 5.3L0 3.7L.55 3L1.7 3.85M1.2 6.15L1.8 5.6L1.8 1.6L.5 .1"],
  "/": [2.7, "M-.3 -.7L1.5 6.7"], ":": [1.7, "M-.1 4L.3 3.5M-.1 1.05L.3 .55"], ".": [1.6, "M-.1 1.05L.3 .55"], ",": [1.6, "M-.1 1.05L.3 .55L-.1 -.6"], "-": [2.2, "M-.1 2.3L1.4 2.3"],
  '"': [2.3, "M-.1 6.6L.15 6.3L-.05 5.5M.95 6.6L1.2 6.3L1 5.5"], "'": [1.3, "M-.1 6.6L.15 6.3L-.05 5.5"],
  "{": [2.9, "M1.45 6.9L.6 6.2L.6 4.2L-.1 3.35L.6 2.4L.6 .1L1.2 -.65"], "}": [2.6, "M.05 6.9L.7 6.2L.7 4L1.4 3.05L.7 2.2L.7 .2L-.15 -.6"], " ": [2.3, ""],
};
// A way as points: M and L as in SVG, Q for a curve.
const ways = (d) => { const out = []; for (const [, c, n] of d.matchAll(/([MLQ])([^MLQ]*)/g)) { const v = n.match(/-?(\d*\.)?\d+/g).map(Number); if (c === "M") out.push([[v[0], v[1]]]); else if (c === "L") out.at(-1).push([v[0], v[1]]); else { const [x, y] = out.at(-1).at(-1); for (let i = 1; i <= 10; i++) { const p = i / 10, q = 1 - p; out.at(-1).push([q * q * x + 2 * p * q * v[0] + p * p * v[2], q * q * y + 2 * p * q * v[1] + p * p * v[3]]); } } } return out; };
for (const k in HAND) HAND[k][1] = ways(HAND[k][1]);
// What the edge leaves on its way: one four-cornered piece for each step, all turned the same way so that they join.
function edge(path, way, w, angle = NIB, much = 1) {
  const hx = cos(angle) * w / 2, hy = -sin(angle) * w / 2; let left = much === 1 ? 1e9 : much * way.reduce((s, p, i) => s + (i ? hypot(p[0] - way[i - 1][0], p[1] - way[i - 1][1]) : 0), 0);
  for (let i = 1; i < way.length && left > 0; i++) { const [ax, ay] = way[i - 1]; let [bx, by] = way[i]; const l = hypot(bx - ax, by - ay); if (l > left) { bx = ax + (bx - ax) * left / l; by = ay + (by - ay) * left / l; } left -= l;
    const c = [[ax - hx, ay - hy], [bx - hx, by - hy], [bx + hx, by + hy], [ax + hx, ay + hy]]; if ((bx - ax) * hy - (by - ay) * hx < 0) c.reverse(); path.moveTo(...c[0]); for (const p of c.slice(1)) path.lineTo(...p); path.closePath(); }
}

// VERSALS, the painted capitals: not written but built, a stem with a waist, a bow that swells, and hairs. One high, y upwards.
const swell = (path, pts, w) => { const L = [], R = []; pts.forEach((p, i) => { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, h = w(i / (pts.length - 1)) / 2, nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]); }); shut(path, [...L, ...R]); };
const shut = (path, pts) => { if (pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) < 0) pts = [...pts].reverse(); pts.forEach((p, i) => i ? path.lineTo(...p) : path.moveTo(...p)); path.closePath(); };
const line = (x0, y0, x1, y1, n = 14) => Array.from({ length: n + 1 }, (_, i) => [mix(x0, x1, i / n), mix(y0, y1, i / n)]);
const bend = (...p) => { const o = []; for (let i = 0; i <= 26; i++) { let q = p; while (q.length > 1) q = q.slice(1).map((b, k) => mix(q[k], b, i / 26)); o.push(q[0]); } return o; };
const ring = (cx, cy, rx, ry, a, b, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const q = mix(a, b, i / n) * PI / 180; return [cx + cos(q) * rx, cy + sin(q) * ry]; });
const stem = (x, w = .17, y0 = 0, y1 = 1, foot = 3) => [["s", line(x, y0, x, y1), (s) => w * (1 - .26 * sin(PI * s))], foot & 1 && ["s", line(x - w * .85, y0 + .012, x + w * .85, y0 + .012), () => .034], foot & 2 && ["s", line(x - w * .85, y1 - .012, x + w * .85, y1 - .012), () => .034]];
const bow = (cx, cy, rx, ry, a, b, w = .2) => [["s", ring(cx, cy, rx, ry, a, b), (s) => .03 + w * sin(PI * s) ** 1.15]];
const hair = (...p) => [["s", bend(...p), () => .032]];
const wedge = (x0, x1, y, up, down) => [["s", line(x0, y, x1, y), () => .034], ["p", [[mix(x0, x1, .45), y + .015], [x1, y + up], [x1 + .035, y + up], [x1 + .035, y - down], [x1, y - down], [mix(x0, x1, .45), y - .015]]]];
const BUILT = {
  A: [.88, ["s", bend([.46, .97], [.3, .8], [.2, .45], [.17, .02]), (s) => .035 + .07 * sin(PI * s)], ["s", line(.45, .99, .7, .01), (s) => .18 * (1 - .22 * sin(PI * s))], hair([.2, .38], [.58, .38]), ["s", line(.2, .985, .58, .985), () => .034], ["s", line(.56, .012, .86, .012), () => .034], ["s", line(.06, .012, .3, .012), () => .034]],
  C: [.78, bow(.44, .5, .39, .485, 48, 312, .2), wedge(.44, .69, .955, .03, .16), wedge(.44, .69, .045, .16, .03)],
  D: [.86, stem(.17), bow(.17, .5, .58, .485, 90, -90, .21)],
  E: [.78, bow(.44, .5, .39, .485, 70, 290, .21), wedge(.42, .68, .965, .025, .15), wedge(.42, .68, .035, .15, .025), wedge(.12, .6, .5, .1, .1)],
  F: [.7, stem(.17), wedge(.17, .62, .97, .02, .2), wedge(.17, .5, .53, .1, .1)],
  G: [.88, bow(.44, .5, .39, .485, 52, 290, .21), wedge(.44, .7, .955, .03, .16), stem(.7, .16, .02, .46, 2), hair([.44, .015], [.62, .0], [.7, .06])],
  H: [.84, stem(.17), ["s", bend([.2, .42], [.42, .72], [.78, .66], [.74, .25], [.6, -.06]), (s) => .03 + .19 * sin(PI * min(1, s * 1.1)) ** 1.1]],
  I: [.36, stem(.18)], J: [.42, stem(.22, .17, .12, 1, 2), hair([.27, .2], [.26, -.05], [.02, .02])],
  K: [.82, stem(.17), hair([.22, .42], [.42, .62], [.66, .97]), ["s", line(.34, .56, .7, 0), (s) => .19 * (1 - .22 * sin(PI * s))], ["s", line(.52, .985, .78, .985), () => .034], ["s", line(.56, .012, .84, .012), () => .034]],
  L: [.7, stem(.17), wedge(.17, .62, .03, .24, .02)],
  N: [.88, ["s", line(.15, 0, .15, 1), () => .05], ["p", [[.06, .985], [.26, .985], [.725, .0], [.62, .0]]], ["s", line(.7, 0, .7, 1), () => .05], ["s", line(.02, .988, .24, .988), () => .034], ["s", line(.04, .012, .28, .012), () => .034], ["s", line(.58, .988, .82, .988), () => .034]],
  O: [.86, bow(.42, .5, .34, .485, 90, 270, .21), bow(.42, .5, .34, .485, 90, -90, .21)],
  P: [.76, stem(.17), bow(.17, .72, .47, .265, 90, -90, .19)],
  R: [.84, stem(.17), bow(.17, .73, .44, .255, 90, -90, .18), ["s", bend([.32, .48], [.52, .4], [.56, .1], [.78, .02]), (s) => .06 + .15 * sin(PI * s)]],
  S: [.7, ["s", bend([.16, .8], [.06, .42], [.7, .58], [.56, .2]), (s) => .05 + .23 * sin(PI * s)], hair([.17, .72], [.18, .98], [.4, 1], [.54, .93]), hair([.55, .26], [.54, .02], [.3, -.02], [.12, .07]), wedge(.4, .55, .95, .02, .15), ["p", [[.13, .03], [.1, .03], [.1, .2], [.13, .2], [.24, .04]]]],
  T: [.76, ["s", bend([.02, .9], [.3, 1.02], [.5, .9], [.74, .97]), (s) => .05 + .1 * sin(PI * s)], bow(.52, .46, .32, .45, 112, 268, .2), hair([.5, .01], [.62, .01], [.7, .12])],
};
for (const k in BUILT) BUILT[k] = [BUILT[k][0], BUILT[k].slice(1).flatMap((x) => typeof x[0] === "string" ? [x] : x).filter(Boolean)];
function versal(k, x, y, h) { const p = new Path2D(), at = ([a, b]) => [x + a * h, y - b * h]; for (const [kind, pts, w] of BUILT[k][1]) { if (kind === "s") swell(p, pts.map(at), (s) => w(s) * h); else shut(p, pts.map(at)); } return p; }

// A line of writing: small letters by the pen, capitals built. `size` is the height of an x. `much` is how far the hand has got, 0 to 1.
const CAP = 1.62;
function lay(text, size, space = 0) { const u = size / XH; let x = 0; const list = []; for (const c of text) { const cap = BUILT[c], h = size * CAP; if (!cap && !HAND[c]) throw new Error("no such letter: " + c); list.push({ c, x, cap }); x += cap ? cap[0] * h + u * .55 : (HAND[c][0] + space) * u; } return { list, wide: x - u, u }; }
const wide = (text, size, space) => lay(text, size, space).wide;
function write(g, text, x, y, size, { ink = INK, cap = ink, much = 1, seed = 1, space = 0, rise = () => 0 } = {}) {
  const { list, u } = lay(text, size, space), any = dice(seed * 77 + text.length * 13 + 5), n = list.length * much; let tip = null;
  list.forEach((l, i) => {
    const k = clamp(n - i), r = any(), r2 = any(), x0 = x + l.x + u * .5, y0 = y + (r2 - .5) * u * .16 - rise(x0); if (k <= 0) return;
    if (l.cap) { g.save(); g.globalAlpha *= k; g.fillStyle = typeof cap === "function" ? cap(i) : cap; g.fill(versal(l.c, x0 - u * .5, y0, size * CAP)); g.restore(); tip = [x0, y0 - size]; return; }
    const strokes = HAND[l.c][1], all = strokes.length * k; g.fillStyle = g.strokeStyle = ink; g.lineWidth = u * .13; g.lineJoin = "round";
    strokes.forEach((s, j) => { const much = clamp(all - j); if (!much) return; const way = s.map(([a, b]) => [x0 + a * u, y0 - b * u]), p = new Path2D(); edge(p, way, u * (.97 + r * .06), NIB, much); g.fillStyle = g.strokeStyle = ink === INK ? tint(INK, .16 * any() ** 2) : ink; g.fill(p); g.stroke(p); const q = min(way.length - 1, floor(much * (way.length - 1) + .5)); tip = way[q]; }); g.globalAlpha = 1;
  });
  return { end: x + list.at(-1).x, tip };
}

// ---------------------------------------------------------------- THE PAINTER OF THE MARGINS
// A shape is a few points; a third number makes a corner. It is filled flat, shaded by laying the same shape a little aside, touched with
// white, and drawn round with the same broad pen as the writing. Each drawing is made anew by a hand that shakes a little.
function round(pts, open = false, n = 7) {
  const out = [], N = pts.length, at = (i) => open ? pts[clamp(i, 0, N - 1)] : pts[(i + N) % N];
  for (let i = 0; i < (open ? N - 1 : N); i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), m = b[2] ? [(c[0] - b[0]) * .6, (c[1] - b[1]) * .6] : [(c[0] - a[0]) / 2, (c[1] - a[1]) / 2], k = c[2] ? [(c[0] - b[0]) * .6, (c[1] - b[1]) * .6] : [(d[0] - b[0]) / 2, (d[1] - b[1]) / 2];
    for (let j = 0; j < n; j++) { const s = j / n, s2 = s * s, s3 = s2 * s, h = [2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, -2 * s3 + 3 * s2, s3 - s2]; out.push([0, 1].map((q) => h[0] * b[q] + h[1] * m[q] + h[2] * c[q] + h[3] * k[q])); } }
  if (open) out.push(pts[N - 1].slice(0, 2)); return out;
}
// g takes the colours, d what the light needs to know: red is gold leaf, green is gold ink, blue how thick the paint lies.
function painter(g, d, seed) {
  const any = dice(seed), both = (f) => { f(g); if (d) f(d); }, shake = (pts, k = .35) => pts.map((p) => [p[0] + (any() - .5) * k, p[1] + (any() - .5) * k, p[2]]), trace = (way, close = true) => { const p = new Path2D(); way.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); if (close) p.closePath(); return p; };
  // Streaks of the brush, a thin wash on the side away from the light, and then hatching, stroke by stroke, dark there and white here.
  const model = (way, colour, k, side, white) => {
    const xs = way.map((p) => p[0]), ys = way.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), big = hypot(x1 - x0, y1 - y0), turn = way.reduce((s, p, i) => { const q = way[(i + 1) % way.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    g.lineCap = "round"; for (let i = 0; i < min(46, big * .7); i++) { const x = mix(x0, x1, any()), y = mix(y0, y1, any()), l = big * (.06 + .12 * any()); g.strokeStyle = tint(colour, (any() - .55) * .34); g.globalAlpha = .3; g.lineWidth = k * (.5 + any() * .9); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l * .4, y + l * .1, x + l * .7, y + l * .5); g.stroke(); }
    const edgeAt = way.map((p, i) => { const q = way[(i + 1) % way.length], l = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [p[0], p[1], -(q[1] - p[1]) / l * turn, (q[0] - p[0]) / l * turn, l]; }); // the last two but one point inwards
    for (const [w, a] of [[3.2, .16], [1.7, .2]]) { g.strokeStyle = tint(colour, -.5); g.globalAlpha = a; g.lineWidth = k * w * 1.5; for (const [x, y, nx, ny, l] of edgeAt) if (nx * side * .7 + ny < -.15) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - ny * l, y + nx * l); g.stroke(); } }
    for (const [x, y, nx, ny, l] of edgeAt) { const lit = nx * side * .62 + ny * .8, n = max(1, l / (k * .62)); if (abs(lit) < .25) continue; for (let i = 0; i < n; i++) { const q = i / n, dark = lit < 0, h = k * (dark ? 2.6 : 1.5) * abs(lit) * (.5 + any() * .9); if (!dark && (!white || any() < .3)) continue; g.strokeStyle = tint(colour, dark ? -.6 : .78); g.globalAlpha = dark ? .5 : .8; g.lineWidth = k * (dark ? .2 : .19); const a = x - ny * l * q * turn * turn, b = y + nx * l * q; g.beginPath(); g.moveTo(a, b); g.lineTo(a + nx * h + ny * h * .35, b + ny * h - nx * h * .35); g.stroke(); } }
    g.globalAlpha = 1; g.lineCap = "butt";
  };
  const me = {
    any, g, d,
    // Leaf over a whorl of plaster: in d it is as high as a pipe, so that the light runs round it.
    leaf(body, way, inner, R) { g.fillStyle = "#b98a34"; g.fill(body); if (!d) return; d.save(); d.clip(body); d.fillStyle = "rgb(255,0,30)"; d.fill(body); d.lineCap = "round"; for (let k = 0; k < 9; k++) { d.strokeStyle = `rgb(255,0,${30 + sqrt(1 - (1 - (k + 1) / 9.5) ** 2) * 225 | 0})`; for (let i = 0; i < way.length - 2; i += 2) { const p = way[i], q = inner(i), p2 = way[min(way.length - 1, i + 2)], q2 = inner(i + 2); d.lineWidth = hypot(p[0] - q[0], p[1] - q[1]) * (1 - k / 9.2); d.beginPath(); d.moveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); d.lineTo((p2[0] + q2[0]) / 2, (p2[1] + q2[1]) / 2); d.stroke(); } } d.restore(); },
    both,
    pen(way, w = 1.15, ink = INK) { const p = new Path2D(); edge(p, way, w); g.fillStyle = g.strokeStyle = ink; g.lineWidth = .28; g.fill(p); g.stroke(p); if (d) { d.fillStyle = "#000"; d.fill(p); } },
    line(pts, w = 1.1, ink = INK) { me.pen(round(shake(pts, .3), true), w, ink); },
    shape(pts, colour, { shade = 1.9, white = true, w = 1, gold = 0, still = false, side = 1, inside } = {}) {
      const way = round(still ? pts : shake(pts)), p = trace(way), off = (x, y) => { const q = new Path2D(); q.rect(-900, -900, 1800, 1800); q.addPath(p, new DOMMatrix([1, 0, 0, 1, x, y])); return q; };
      g.fillStyle = colour; g.fill(p); if (d) { d.fillStyle = gold ? "rgb(255,0,150)" : "rgb(0,0,120)"; d.fill(p); }
      g.save(); g.clip(p); if (!gold && shade) model(way, colour, shade, side, white);
      inside?.(g); g.restore(); if (inside && d) { d.save(); d.clip(p); inside(d, true); d.restore(); } if (w) me.pen([...way, way[0]], w); return p;
    },
    // A limb or a pole: a way with a width at each end.
    limb(pts, w0, w1, colour, o) { const way = round(shake(pts, .25), true, 5), L = [], R = []; way.forEach((p, i) => { const a = way[max(0, i - 1)], b = way[min(way.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, h = mix(w0, w1, i / (way.length - 1)) / 2, nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h; L.push([p[0] + nx, p[1] + ny, i % 5 ? 0 : 0]); R.unshift([p[0] - nx, p[1] - ny, 0]); }); const pick = (a) => a.filter((_, i) => i % 3 === 0 || i === a.length - 1); const l = pick(L), r = pick(R); l[0][2] = l.at(-1)[2] = r[0][2] = r.at(-1)[2] = 1; return me.shape([...l, ...r], colour, { shade: min(1.9, (w0 + w1) * .14), still: true, ...o }); },
    dot(x, y, r, colour, gold) { both((c) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = c === d ? gold ? "rgb(255,0,150)" : "rgb(0,0,110)" : colour; c.fill(); }); },
    push(x, y, a = 0, sx = 1, sy = sx) { both((c) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(sx, sy); }); }, pop() { both((c) => c.restore()); },
  };
  return me;
}
const STEEL = "#97a3ae", CLOTH = "#c93a20", COAT = "#23458f", GREY = "#cfc8bb", HOOF = "#4b3a30", SLUG = "#a9a08f";

// The four drawings of a canter, for each leg how far its hoof is forward and how high.
const GAIT = [[[-10, 0], [2, 5], [10, 2], [20, 7]], [[-2, 9], [10, 2], [-6, 0], [8, 0]], [[14, 4], [-8, 0], [-16, 3], [-8, 0]], [[6, 0], [-14, 2], [8, 11], [-18, 5]]], STAND = [[0, 0], [2, 0], [0, 0], [3, 0]];
function horse(b, { step = -1, nod = 0, blow = 0 }) {
  const leg = step < 0 ? STAND : GAIT[step % 4], w = blow;
  b.shape([[-50, -68], [-62, -66 - w], [-72, -46 - w * 2], [-74, -26, 1], [-66, -36], [-58, -34, 1], [-52, -52]], tint(GREY, -.25));
  [[-42, 1], [22, 3], [-32, 0], [32, 2]].forEach(([x, k], i) => { const [fx, up] = leg[k], near = i > 1, c = tint(GREY, near ? 0 : -.3), y = -3 - up, kx = x + fx * .35 + (x < 0 ? -3 : 3), hx = x + fx; b.limb([[x, -34], [kx, -19 - up * .55], [hx, y - 2]], 11, 6, c); b.shape([[hx - 4, y - 5, 1], [hx + 3.4, y - 5, 1], [hx + 6.5, y + 3, 1], [hx - 5, y + 3, 1]], HOOF, { shade: 1 }); });
  // the bare nose comes out of the cloth
  b.push(44, -90, nod); b.shape([[4, -12], [20, -3], [29, 5], [30, 11], [24, 14], [12, 8], [0, 4]], GREY); b.line([[29, 11], [23, 11], [20, 9]], .9); b.dot(26.5, 6.5, 1, INK); b.pop();
  // the trapper, a cloth over all of it, with a cut hem
  const low = (x) => -21 + 1.6 * sin(x * .19 + step * 1.57) + w * sin(x * .11), hem = []; for (let i = 0; i <= 12; i++) { const x = mix(-55, 43, i / 12); hem.push([x + w * 1.4, low(x), i % 12 ? 0 : 1]); }
  b.shape([[38, -64], [20, -84], [6, -78], [-20, -76], [-42, -79], [-53, -68], ...hem, [44, -46]], CLOTH, { shade: 2.4, inside: (c, data) => { if (data) return; c.strokeStyle = tint(CLOTH, -.45); c.lineWidth = .9; for (let i = 0; i < 9; i++) { const x = -46 + i * 10.5; c.beginPath(); c.moveTo(x + w * 1.2, -20); c.quadraticCurveTo(x - 1, -40, x + 4 - i * .4, -58); c.stroke(); }
    for (const [h, wide, col] of [[5.6, 3.4, WHITE], [5.6, 1.1, BLUE]]) { c.strokeStyle = col; c.lineWidth = wide; c.beginPath(); for (let i = -56; i < 48; i += 4) c.lineTo(i + w * 1.4, low(i) - h); c.stroke(); } c.fillStyle = WHITE; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -45 + i * 17 + (j % 2) * 8, y = -67 + j * 13.5; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x + sin(k * TAU / 3) * 2, y - cos(k * TAU / 3) * 2, 1.7, 1.7, 0, 0, TAU); c.fill(); } } } });
  for (let i = 0; i < 27; i++) { const x = -54 + i * 3.6; b.line([[x + w * 1.4, low(x)], [x + w * 1.8 - .6, low(x) + 4.4]], .8, "#8a2413"); }
  // the hood, with the ears and a ring for the eye
  b.push(44, -90, nod); b.shape([[2, -17, 1], [3, -26, 1], [8, -18]], CLOTH, { shade: 1 }); b.shape([[-20, 8], [-15, -8], [-2, -18], [8, -15], [19, -4], [14, 8, 1], [6, 9], [2, 20], [0, 34], [-14, 28]], CLOTH, { shade: 2 }); b.shape([[1.5, -6, 1], [6, -9.6], [11.5, -5.6, 1], [6, -4.4]], WHITE, { shade: 0, w: .8 }); b.dot(7, -7.2, 1.75, INK); b.line([[1, -9.6], [6, -12.4], [11.5, -9.4]], .7); b.line([[15.5, -5], [12, 2], [13, 8]], 1); b.line([[-14, 0], [-4, 12], [-3, 28]], .7, tint(CLOTH, -.6)); b.pop();
}
function helmet(b, a) { // the kind with a snout, about 1400
  b.push(1, -110, a);
  b.shape([[-11, 6, 1], [-10, -6], [-6, -12], [5, -10], [9, 0], [12, 7, 1], [0, 9]], "#7f8a94", { shade: 1.4, inside: (c, data) => { if (data) return; c.fillStyle = "rgba(240,240,235,.75)"; for (let y = -10; y < 10; y += 2.2) for (let x = -11; x < 13; x += 2.2) { c.beginPath(); c.arc(x + (floor(y / 2.2) % 2) * 1.1, y, .62, 0, TAU); c.fill(); } } });
  b.shape([[-8.5, -8], [-8, -18], [-2, -28, 1], [6, -19], [8, -10], [6, -6, 1], [-6, -4, 1]], STEEL, { shade: 1.6 });
  b.shape([[1, -19, 1], [10, -18], [22, -9, 1], [15, -4], [5, -3, 1], [2, -10]], tint(STEEL, .18), { shade: 1.5 }); b.line([[6, -14.6], [13.5, -13.4]], 1.9); for (const [x, y] of [[9, -8], [12, -7.8], [15, -8], [10.5, -5.8], [13.5, -5.8]]) b.dot(x, y, .62, INK); b.dot(1, -14, 1.5, "#d8b25a", 1); b.pop();
}
const WOOD = "#efe6cf", stripes = (b, x0, x1, up = () => 0) => { for (let x = x0; x < x1; x += 16) b.line([[x - 3, 1.6 + up(x)], [x + 3, -1.6 + up(x)]], 1.3, RED); };
const pennon = (b, x) => b.shape([[x, 1.5, 1], [x - 24, 2, 1], [x - 44, 9, 1], [x - 28, 10, 1], [x - 40, 19, 1], [x, 13, 1]], BLUE, { shade: 1.1, w: .9 }), spike = (b, x) => b.shape([[x - 16, -2.6, 1], [x, 0, 1], [x - 16, 2.6, 1]], STEEL, { shade: .6, w: .9 });
const torn = (b, x, d) => b.shape([[x - 3 * d, -2.2, 1], [x + 13 * d, -2.6, 1], [x + 5 * d, -1, 1], [x + 19 * d, .3, 1], [x + 6 * d, .9, 1], [x + 11 * d, 2.8, 1], [x - 3 * d, 2.2, 1]], WOOD, { shade: 0, w: .8 }); // where it broke
// `bend`: how far its middle has gone up while its point stands still; `stump`: only what is left in the hand.
const lance = (b, x, y, a, { long = 178, back = 48, bend = 0, stump } = {}) => {
  b.push(x, y, a); const up = (s) => s > 0 ? -bend * sin(PI * min(1, s / long)) : 0;
  if (stump) { b.limb([[-back, 0], [50, 0]], 4.6, 4, WOOD, { shade: .7, w: .9 }); torn(b, 50, 1); stripes(b, 24 - back + 45, 48); }
  else { b.limb(Array.from({ length: bend ? 9 : 2 }, (_, i) => { const s = mix(-back, long - 14, i / (bend ? 8 : 1)); return [s, up(s)]; }), 4.6, 3, WOOD, { shade: .7, w: .9 }); stripes(b, 69 - back, long - (bend ? 72 : 21), up); b.push(long, 0, bend * PI / long); spike(b, 0); pennon(b, -20); b.pop(); }
  b.shape([[-2, -6, 1], [9, -3, 1], [9, 3, 1], [-2, 6, 1]], STEEL, { shade: .8 }); b.pop(); };
const half = (b) => { b.limb([[-46, 0], [40, 0]], 4, 3, WOOD, { shade: .7, w: .9 }); torn(b, -46, -1); stripes(b, -30, 30); spike(b, 54); pennon(b, 34); }; // the other piece, from its middle
function rider(b, { aim = -1.45, lean = 0, look = 0, held }) {
  b.push(-4, -80, lean); b.push(4, 80);
  if (aim > -1) lance(b, 4, -93, aim, held); // under the arm
  b.shape([[-23, -93], [-17, -95], [-15, -84], [-8, -76, 1], [-24, -73, 1], [-21, -82]], "#8a4a2a", { shade: 1.2 });
  b.shape([[-13, -76, 1], [-11, -88], [-14, -100], [-7, -109], [5, -109], [12, -99], [9, -87], [14, -70, 1], [4, -67, 1], [-4, -69, 1]], COAT, { shade: 2, inside: (c, data) => { if (data) return; c.fillStyle = WHITE; c.beginPath(); c.moveTo(-16, -90); c.lineTo(0, -101); c.lineTo(16, -90); c.lineTo(16, -84); c.lineTo(0, -95); c.lineTo(-16, -84); c.fill(); } }); b.line([[-11, -80], [0, -78], [11, -80]], 2, "#6b4a1e"); for (let i = -9; i < 11; i += 4.6) b.dot(i, -79.4 + abs(i) * -.06, 1.3, "#d8b25a", 1);
  helmet(b, look);
  if (aim <= -1) { lance(b, 22, -90, aim, { long: 100, back: 46 }); b.limb([[-3, -103], [2, -90], [19, -90]], 8, 5.6, STEEL); b.dot(2, -90, 4, tint(STEEL, .3)); b.dot(20.5, -90, 3.4, tint(STEEL, .1)); }
  else { b.limb([[-3, -103], [-7, -91], [6, -92]], 8, 6, STEEL); b.dot(-7, -91, 4, tint(STEEL, .3)); b.dot(8, -92.5, 3.5, tint(STEEL, .1)); }
  b.shape([[-9, -100], [-6, -108], [1, -107], [3, -99], [-3, -96]], tint(STEEL, .15), { shade: 1.2 }); b.pop(); b.pop();
  b.limb([[-3, -75], [17, -64]], 12, 9, STEEL); b.limb([[17, -63], [15, -42]], 8.5, 6, STEEL); b.shape([[11, -42, 1], [19, -42, 1], [34, -36, 1], [12, -36, 1]], tint(STEEL, .1), { shade: 1 }); b.shape([[12, -66], [18, -70], [23, -63], [18, -57], [12, -60]], tint(STEEL, .3), { shade: 1.2 }); b.line([[16, -34], [17, -52]], 1, "#6b4a1e");
}
const knight = (b, o) => { b.push(-40, 0, o.rear ?? 0); b.push(40, 0); horse(b, o); rider(b, o); b.pop(); b.pop(); };
// Off the horse: the same man from the belt up, turned about his hip, and then his legs. Seven drawings from the saddle to his knees.
const trunk = (b, x, y, a, look) => { b.push(x, y - 66, a); b.push(0, 66); b.shape([[-13, -76, 1], [-11, -88], [-14, -100], [-7, -109], [5, -109], [12, -99], [9, -87], [15, -66, 1], [4, -58, 1], [-10, -60, 1]], COAT, { shade: 2, inside: (c, data) => { if (data) return; c.fillStyle = WHITE; c.beginPath(); c.moveTo(-16, -90); c.lineTo(0, -101); c.lineTo(16, -90); c.lineTo(16, -84); c.lineTo(0, -95); c.lineTo(-16, -84); c.fill(); } }); b.line([[-11, -80], [0, -78], [11, -80]], 2, "#6b4a1e"); helmet(b, look); b.pop(); b.pop(); };
const leg = (b, hip, knee, foot, toe = 1) => { b.limb([hip, knee], 12, 9, STEEL); b.limb([knee, foot], 8.5, 6, STEEL); const [x, y] = foot; b.shape([[x - 4, y - 2, 1], [x + 4, y - 2, 1], [x + 17 * toe, y + 4, 1], [x - 4, y + 4, 1]], tint(STEEL, .1), { shade: 1 }); b.shape([[knee[0] - 5, knee[1]], [knee[0], knee[1] - 5], [knee[0] + 5, knee[1]], [knee[0], knee[1] + 5]], tint(STEEL, .3), { shade: 1 }); };
const arm = (b, from, elbow, hand) => { b.limb([from, elbow, hand], 8, 5.4, STEEL); b.dot(...elbow, 4, tint(STEEL, .3)); b.dot(...hand, 3.5, tint(STEEL, .1)); b.shape([[from[0] - 6, from[1] + 3], [from[0] - 3, from[1] - 5], [from[0] + 4, from[1] - 4], [from[0] + 6, from[1] + 4], [from[0], from[1] + 7]], tint(STEEL, .15), { shade: 1.2 }); };
const swings = (b) => { b.limb([[-4, -76], [-24, -95], [-45, -104]], 12, 7, STEEL); b.shape([[-43, -109, 1], [-42, -100, 1], [-53, -103, 1], [-61, -114, 1]], tint(STEEL, .1), { shade: 1 }); leg(b, [0, -70], [9, -54], [12, -38]); trunk(b, 2, -8, .34, .1); arm(b, [16, -103], [27, -90], [32, -76]); }; // a leg over the saddle
const slides = (b) => { leg(b, [-6, -54], [-10, -36], [-11, -16]); leg(b, [4, -54], [4, -35], [3, -13]); trunk(b, -2, 12, .06, .05); arm(b, [2, -90], [16, -96], [23, -82]); };
const stands = (b, k = 0) => { leg(b, [-4, -42], [-8 - k * 4, -23], [-10 - k * 12, -4]); leg(b, [5, -42], [9 + k * 8, -24], [7 + k * 12, -4]); trunk(b, 0, 24, .04 + k * .08, .22); arm(b, [1 + k * 4, -78], [-3 + k * 3, -62], [7 + k * 8, -52]); };
const lowers = (b) => { b.limb([[-30, -4], [-2, -4]], 7, 9, STEEL); b.shape([[-32, -8, 1], [-28, -1, 1], [-46, 0, 1]], tint(STEEL, .1), { shade: .8 }); b.limb([[-2, -32], [-1, -6]], 12, 10, STEEL); leg(b, [5, -32], [24, -27], [23, -4]); trunk(b, 5, 36, .14, .2); arm(b, [10, -66], [14, -48], [25, -33]); }; // one knee
function kneels(b, { look = -.25, hands = 0 }) { // both knees on the line, both hands up
  b.limb([[-26, -4], [8, -4]], 7, 9, STEEL); b.shape([[-28, -8, 1], [-24, -1, 1], [-42, 0, 1]], tint(STEEL, .1), { shade: .8 });
  trunk(b, 10.6, 48, .1, look); b.limb([[2, -26], [10, -5]], 13, 10, STEEL); b.shape([[4, -9], [11, -12], [16, -5], [12, 0], [4, 0]], tint(STEEL, .3), { shade: 1.2 });
  const h = hands; b.limb([[10, -54], [25, -43], [41, -56 - h]], 8, 5, STEEL); b.dot(25, -43, 4, tint(STEEL, .3)); b.shape([[38, -56 - h], [44, -66 - h], [52, -73 - h, 1], [50, -63 - h], [43, -53 - h]], tint(STEEL, .25), { shade: .8 }); b.shape([[4, -55], [8, -62], [15, -59], [15, -51], [8, -49]], tint(STEEL, .15), { shade: 1.2 });
}

// A hare who has read further than you. What it holds up is a strip of vellum with a word on it.
const HARE = "#b58a5c";
function hare(b, text, ink = RED) {
  const L = wide(text, 11) + 16;
  b.dot(-20, -9, 4.6, INK); b.dot(-20, -9, 3.8, WHITE); b.shape([[9, -49, 1], [2, -62], [3, -79, 1], [12, -68], [16, -50, 1]], tint(HARE, -.2), { shade: 1.2 });
  b.shape([[-17, -1, 1], [-21, -13], [-14, -27], [-3, -36], [9, -35], [13, -23], [10, -10], [15, -1, 1]], HARE, { shade: 2.2, inside: (c, data) => { if (data) return; c.fillStyle = "rgba(244,239,226,.8)"; c.beginPath(); c.ellipse(13, -17, 5, 13, .1, 0, TAU); c.fill(); } });
  b.shape([[4, -47, 1], [-7, -58], [-14, -73, 1], [-1, -67], [12, -49, 1]], HARE, { shade: 1.4 }); b.line([[-9, -67], [-1, -58], [5, -50]], .7, "#8a3f2a");
  b.shape([[2, -33], [1, -43], [9, -51], [20, -48], [29, -40], [27, -35], [16, -32]], HARE, { shade: 1.8 }); b.dot(16.5, -43, 2.5, INK); b.dot(16.5, -43, 1.9, WHITE); b.dot(17.2, -42.6, 1.25, INK); b.line([[13, -45.6], [20, -44.8]], 1.3); b.line([[29, -39], [25, -37], [20, -36.6]], .8);
  b.shape([[-19, -1, 1], [-20, -12], [-10, -20], [1, -13], [2, -4], [12, -3], [13, 0, 1]], tint(HARE, .06), { shade: 2 });
  b.shape([[24, -49, 1], [24 + L * .5, -52], [24 + L, -48, 1], [24 + L, -22, 1], [24 + L * .5, -26], [24, -23, 1]], "#f3ead2", { shade: 1.2, w: .9 }); for (const x of [24, 24 + L]) b.limb([[x, -51], [x, -21]], 5.4, 5.4, "#e2d3ae", { shade: .8, w: .9 });
  write(b.g, text, 32, -32, 11, { ink, seed: 3 }); b.limb([[6, -29], [14, -23], [23, -29]], 6.4, 5, HARE, { shade: 1 }); b.limb([[5, -24], [13, -17], [23, -24]], 6.4, 5, HARE, { shade: 1 });
}

// THE SNAIL. It looks to the left. Its house is leaf over plaster: the light, not the painter, makes it round.
// Its body has the whole recipe of the miniaturist: a warm wash above and a cold one below, hatching in umber and across it in black, white
// where the day falls, ringed spots, a pale foot with its creases. The eyes are half shut. It has seen knights before.
function snail(b, { horns = 0, wave = 0, low = 0, house, duck = 0 }) {
  const w = (x) => 1.3 * sin(x * .09 + wave * 1.7), H0 = low, UMBER = "#6d4524", PALE = "#e6dcc3";
  const horn = (x, y, dx, dy, r) => { const e = [x + dx, y + dy * (1 - duck * .72)]; b.limb([[x, y], [x + dx * .45 - 2, y + (e[1] - y) * .55], e], 5, 2.8, SLUG, { shade: .8, w: .95 }); b.dot(...e, r + .8, INK); b.dot(...e, r, "#efe4c8"); b.dot(e[0] - r * .34, e[1] + r * .3, r * .42, INK); b.push(...e); b.shape([[-r - .5, .1, 1], [-r * .74, -r * .74], [0, -r - .4], [r * .74, -r * .74], [r + .5, .1, 1]], tint(SLUG, -.18), { shade: .6, w: 1, still: true }); b.pop(); };
  const strokes = (c, seed, n, f, colour, alpha, wide_) => { const any = dice(seed); c.strokeStyle = colour; c.globalAlpha = alpha; c.lineWidth = wide_; c.beginPath(); for (let i = 0; i < n; i++) { const [x, y, u, v, q = 0] = f((i + any() * .7) / n, any); c.moveTo(x, y); c.quadraticCurveTo((x + u) / 2 + q, (y + v) / 2 + q * .4, u, v); } c.stroke(); c.globalAlpha = 1; };
  horn(-70, -62 + H0, -9 + horns * 6, -30 + horns * 3, 4);
  b.shape([[112, -1, 1], [84, -9 + w(84)], [50, -20], [10, -26], [-30, -26], [-50, -42 + H0], [-60, -64 + H0], [-74, -69 + H0], [-87, -60 + H0], [-88, -48 + H0], [-78, -40 + H0], [-74, -24], [-80, -10], [-86, -2, 1], [-40, 0 + w(1) * .3], [20, -.4], [70, 0]], SLUG, { shade: 3, inside: (c, data) => { if (data) return;
    const wash = c.createLinearGradient(-20, -68, -10, 0); wash.addColorStop(0, "rgba(196,150,92,.62)"); wash.addColorStop(.55, "rgba(170,140,100,.25)"); wash.addColorStop(1, "rgba(70,72,84,.42)"); c.fillStyle = wash; c.fillRect(-100, -80, 220, 90); c.lineCap = "round";
    // under the house, and down the back of the neck, it is dark
    strokes(c, 21, 88, (q, any) => { const x = mix(-36, 92, q), y = -27 + max(0, x - 10) * .19; return [x, y, x - 5, y + 9 + any() * 7, -1]; }, UMBER, .85, .75); strokes(c, 22, 54, (q, any) => { const x = mix(-34, 74, q), y = -26 + max(0, x - 10) * .19; return [x, y, x + 6, y + 6 + any() * 4, 1]; }, INK, .6, .6);
    strokes(c, 23, 34, (q, any) => { const y = mix(-62, -22, q), x = mix(-55, -34, q ** 1.3); return [x + 4, y, x - 8 - any() * 6, y + 5, 1]; }, UMBER, .85, .75); strokes(c, 24, 22, (q, any) => { const y = mix(-60, -24, q), x = mix(-55, -36, q ** 1.3); return [x + 3, y + 3, x - 6 - any() * 3, y - 1]; }, INK, .55, .6);
    strokes(c, 25, 26, (q, any) => { const y = mix(-40, -10, q); return [-79 + 5 * sin(q * 3), y, -69 + any() * 5, y + 3, 1]; }, UMBER, .6, .65);
    // the day on its brow and its breast
    strokes(c, 26, 24, (q, any) => { const a = mix(3.1, 5.5, q), x = -74 + cos(a) * 12, y = -56 + H0 + sin(a) * 11; return [x, y, x + 3.5 - cos(a) * 3, y + 4 + any() * 2]; }, WHITE, .95, .8); strokes(c, 27, 30, (q, any) => { const x = mix(-60, 100, q); return [x, -12.5 + any() * 2 + max(0, x - 60) * .1, x + 5, -11 + any() * 2 + max(0, x - 60) * .1]; }, WHITE, .7, .7);
    // spots, each with a ring
    const any = dice(31); for (let i = 0; i < 24; i++) { const neck = i < 9, q = (neck ? i / 9 : (i - 9) / 15) + any() * .03, x = neck ? -72 + 10 * sin(i * 2.4) + q * 10 : mix(-42, 88, q), y = neck ? mix(-54, -17, q) + H0 * (1 - q) : -17 + 4 * sin(i * 2.1) + max(0, x - 40) * .1, r = 1.3 + any() * 1.2; c.fillStyle = UMBER; c.beginPath(); c.ellipse(x, y, r + .85, r * .8 + .8, .3, 0, TAU); c.fill(); c.fillStyle = PALE; c.beginPath(); c.ellipse(x - .2, y - .2, r, r * .75, .3, 0, TAU); c.fill(); }
    // the foot
    const sole = (x) => -7.6 + w(x) * .8 + max(0, x - 70) * .15; c.fillStyle = PALE; c.beginPath(); c.moveTo(-96, 6); for (let x = -96; x <= 116; x += 4) c.lineTo(x, sole(x)); c.lineTo(116, 6); c.fill(); c.strokeStyle = INK; c.lineWidth = .8; c.beginPath(); for (let x = -96; x <= 116; x += 4) c.lineTo(x, sole(x)); c.stroke();
    const slip = wave % 4 * 1.2; strokes(c, 28, 44, (q) => { const x = mix(-86, 108, q) + slip; return [x, sole(x) + .6, x + 1.6, -1.6, 1]; }, UMBER, .7, .6); strokes(c, 29, 40, (q) => { const x = mix(-84, 104, q) + slip; return [x, -1.2, x + 4, -.8]; }, "#5a5a66", .7, .9); } });
  horn(-79, -65 + H0, -13 - horns * 6, -28 + horns * 6, 4.4); b.line([[-87, -49 + H0], [-81, -51 + H0], [-72, -50 + H0], [-69.5, -47 + H0]], 1.2); b.line([[-69, -53 + H0], [-66.5, -49 + H0], [-67.5, -45 + H0]], .7);
  shell(b, 20, -62, 60, house);
}
// A whorl shrinks by the same part at every turn, so the point one turn further in lies on the same ray.
const TURN = 84, coil = (R, n = TURN * 3.1) => Array.from({ length: floor(n) + 1 }, (_, i) => { const a = 2.55 + i / TURN * TAU, r = R * .56 ** (i / TURN) * (1 + .12 * exp(-i / 9)); return [cos(a) * r, sin(a) * r]; });
function shell(b, x, y, R, house) {
  b.push(x, y); const way = coil(R), inner = (i) => way[min(way.length - 1, i + TURN)], body = new Path2D(), lip = [inner(0), [mix(way[0][0], inner(0)[0], .5) - 1, mix(way[0][1], inner(0)[1], .5) + 7], way[0]];
  way.slice(0, TURN + 1).forEach((p, i) => i ? body.lineTo(...p) : body.moveTo(...p)); round(lip, true).forEach((p) => body.lineTo(...p)); body.closePath();
  if (house) b.both((c) => { c.fillStyle = c === b.d ? "#000" : house; c.fill(body); }); else b.leaf(body, way, inner, R); b.pen([...way.slice(0, TURN + 1), ...round(lip, true)], 1.6); b.pen(way.slice(TURN), 1.35);
  // growth lines, from the outer turn to the inner
  for (let i = 3; i < TURN * 1.9; i += 4 + i * .02) { const p = way[floor(i)], q = inner(floor(i)), k = floor(i) % 3 ? .5 : .97, at = (s, o) => [mix(p[0], q[0], s) - (p[1] - q[1]) * o, mix(p[1], q[1], s) + (p[0] - q[0]) * o]; b.line([at(.02, 0), at(k * .5, .13), at(k, .04)], .62, "#3f210f"); }
  b.pop();
}

// A hand in the margin, as readers have drawn it for eight hundred years: look here.
function points(b, { bent = 0 }) { // the tip of the finger is at 0, 0
  const F = "#ecd2bb";
  b.shape([[-150, -30, 1], [-104, -26, 1], [-100, 0], [-104, 27, 1], [-152, 34, 1], [-146, 2]], BLUE, { shade: 2.4, inside: (c, data) => { if (data) return; c.strokeStyle = tint(BLUE, .55); c.lineWidth = .8; for (let i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-150, -22 + i * 8.6); c.quadraticCurveTo(-128, -18 + i * 7.6, -106, -20 + i * 7); c.stroke(); } } });
  b.shape([[-108, -29, 1], [-95, -27, 1], [-91, -14], [-95, 0], [-91, 14], [-96, 28, 1], [-109, 30, 1], [-104, 0]], WHITE, { shade: 1.6 });
  b.shape([[-97, -17, 1], [-78, -21], [-60, -16], [-52, -8], [-52, 12], [-62, 22], [-80, 23], [-97, 19, 1]], F, { shade: 2.4 });
  const y = bent; b.shape([[-62, -14, 1], [-40, -12 + y * .3], [-14, -5 + y * .8], [-1, -2.5 + y], [0, 2 + y], [-6, 4 + y], [-22, 4 + y * .7], [-42, 1 + y * .3], [-60, 2, 1]], F, { shade: 1.8 }); b.line([[-2, -1.5 + y], [-7, -3 + y], [-9, 0 + y]], .8); b.line([[-28, -5 + y * .5], [-27, -1 + y * .5]], .7); b.line([[-44, -8], [-43, -3]], .7);
  for (const [x, yy, l] of [[-50, 8, 13], [-54, 15, 12], [-61, 21, 10]]) b.shape([[x - 14, yy - 4], [x + l - 6, yy - 4.4], [x + l - 1, yy - .5], [x + l - 5, yy + 3.4], [x - 14, yy + 3.4]], F, { shade: 1.3 });
  b.shape([[-84, -12], [-72, -27], [-58, -33], [-50, -31], [-51, -26], [-60, -22], [-66, -12], [-74, -6]], F, { shade: 1.7 }); b.line([[-51, -30], [-56, -30.5], [-57, -27.5]], .7);
  for (let i = 0; i < 4; i++) b.dot(-118 + i * .4, -18 + i * 12, 2, "#d8b25a", 1);
}

// ---------------------------------------------------------------- THE BOOK
// One opening, two leaves of 1000 x 1400. Everything below is in these units, and every shot is a view of this one drawing.
const X1 = 190, X2 = 570, Y1 = 1090, Y2 = 1470, COL = 340, LINE = (k) => 160 + 48 * k, SIZE = 20, FLOOR = 1235, HOLE = [1668, 318, 64, 55], TEAR = [452, 640];
const LEAFED = "rgb(255,0,150)";
// What is written before anybody asks anything: [text, x, line or height, size, small letters, capitals].
const WORDS = [
  ["Herein: API docs, illuminated.", X1, 130, 27, RED, BLUE], ["ET", X1 + 208, 344, 56, RED, (i) => i ? RED : BLUE], ["/foes/{id}", X1 + 4, 440, 41, INK],
  ["Returns one foe,", X1, 7, SIZE, INK, RED], ["if there is one.", X1, 8], ["id", X1, 10, SIZE, RED], ["string", X1 + 44, 10], ["required", X1, 11, SIZE, RED], ["The name of the foe.", X1, 12, SIZE, INK, BLUE],
  ["200", X1, 15, SIZE, BLUE], ["the foe", X1 + 72, 15], ["404", X1, 16, SIZE, RED], ["no such foe", X1 + 72, 16], ["409", X1, 17, SIZE, BLUE], ["the foe objects", X1 + 72, 17],
  ["ELETE", X2 + 120, 224, 30, INK, (i) => i % 2 ? RED : BLUE], ["/foes/{id}", X2 + 122, 3, 24], ["Removes a foe.", X2, 5, SIZE, INK, BLUE], ["It may object.", X2, 6, SIZE, INK, RED],
  ["Foes are fetched by", X2, 8, SIZE, INK, BLUE], ["name, one at a time,", X2, 9], ["on horseback.", X2, 10], ["Rate limit: one", X2, 12, SIZE, INK, RED], ["knight per line.", X2, 13], ["Dragons are being", X2, 15, SIZE, INK, BLUE], ["looked into.", X2, 16],
  ["Request", Y1, 130, 27, RED, RED], ["Answer", Y2, 130, 27, RED, RED],
  ["Herein", X1 + 12, 1160, 50, INK, "transparent"], ["Last updated:", X1 + 14, FLOOR - 5, 33, RED, BLUE],
];
const at = (y) => y < 30 ? LINE(y) : y;
function words(g) { WORDS.forEach(([text, x, y, size = SIZE, ink = INK, cap = ink], i) => write(g, text, x, at(y), size, { ink, cap, seed: i + 3 })); }

const FLOWERS = [BLUE, RED, PINK];
function flower(b, x, y, r, c, a = 0) { // five petals, each with a white rim, round a gold heart
  b.push(x, y, a, r / 10); for (let i = 0; i < 5; i++) { b.push(0, 0, i * TAU / 5); b.shape([[0, 0, 1], [3, -4.6], [8, -5], [10, 0], [8, 5], [3, 4.6]], c, { shade: 1.4, w: .8 }); b.line([[3, 0], [7, 0]], .8, WHITE); b.pop(); } b.shape(ring(0, 0, 3, 3, 0, 330, 7), "#b98a34", { gold: 1, w: .8 }); b.pop();
}
const IVY = [[0, 0, 1], [1.6, -3.6], [2.6, -8.6, 1], [5.6, -3.8], [12.5, 0, 1], [5.6, 3.8], [2.6, 8.6, 1], [1.6, 3.6]];
function ivy(b, x, y, a, s, colour) { b.push(x, y, a, s); b.shape(IVY, colour ?? "#b98a34", { gold: !colour, w: .8, shade: 1.2 }); if (colour) b.line([[2, 0], [9, 0]], .8, WHITE); b.pop(); }

// A border as they were sprayed about Paris in 1400: one vine that swings, a curl in every bend, and on it ivy in gold leaf.
function spray(b, [x0, y0, x1, y1], seed, avoid = []) {
  const any = dice(seed), tall = y1 - y0 > x1 - x0, L = tall ? y1 - y0 : x1 - x0, B = tall ? x1 - x0 : y1 - y0, to = (s, o) => tall ? [x0 + B / 2 + o, y0 + s] : [x0 + s, y0 + B / 2 + o], full = [], free = (p, r) => p[0] > x0 - 4 && p[0] < x1 + 4 && p[1] > y0 - 4 && p[1] < y1 + 4 && !avoid.some((q) => p[0] > q[0] - r && p[0] < q[2] + r && p[1] > q[1] - r && p[1] < q[3] + r) && !full.some((q) => hypot(q[0] - p[0], q[1] - p[1]) < q[2] + r);
  const wave = B * 1.55, A = B * .27, spine = []; for (let s = 0; s <= L; s += 4) spine.push(to(s, A * sin(s / wave * TAU) + sin(s * .045 + seed) * 1.5));
  const vines = []; let run = []; for (const p of spine) if (free(p, 2)) run.push(p); else { if (run.length > 3) vines.push(run); run = []; } if (run.length > 3) vines.push(run); const leaves = [];
  for (let k = 0; (k + .5) * wave / 2 < L - B * .1; k++) {
    const s0 = max(0, (k + .5) * wave / 2 - wave * .3), i = min(spine.length - 2, floor(s0 / 4)), [px, py] = spine[i], q = spine[i + 1], side = (k % 2 ? -1 : 1) * (tall ? -1 : 1) * -1, vine = [[px, py]]; if (!free([px, py], 2)) continue; let a = atan2(q[1] - py, q[0] - px), x = px, y = py, n = 0; const R = B * .4;
    for (let j = 0; j < 74; j++) { const r = mix(R * 1.15, R * .13, (j / 74) ** .72); a += side * 3 / r; x += cos(a) * 3; y += sin(a) * 3; vine.push([x, y]); if (j % 5 === 4 && j > 6) { const o = n++ % 2 ? 1 : -1, la = a + o * side * -1.05, len = 5 + any() * 3, e = [x + cos(la) * len, y + sin(la) * len], c = [e[0] + cos(la) * 6, e[1] + sin(la) * 6]; if (free(c, 6.2)) { full.push([...c, 6.2]); leaves.push([x, y, ...e, la, .82 + any() * .25]); } } }
    vines.push(vine); full.push([x, y, 9]); leaves.push([x, y, x, y, 0, 0, FLOWERS[k % 3]]);
    const o = -side, la = a; for (const m of [8, 22]) { const s = spine[min(spine.length - 1, i + m)], h = spine[min(spine.length - 1, i + m + 1)], la = atan2(h[1] - s[1], h[0] - s[0]) + o * .9, e = [s[0] + cos(la) * 7, s[1] + sin(la) * 7], c = [e[0] + cos(la) * 6, e[1] + sin(la) * 6]; if (free(c, 6.4)) { full.push([...c, 6.4]); leaves.push([...s, ...e, la, .95]); } }
  }
  for (const v of vines) b.pen(v, .95); for (const [x, y, ex, ey, a, s, colour] of leaves) if (colour) flower(b, x, y, 8.2, colour, a); else { b.pen([[x, y], [mix(x, ex, .5) + sin(a) * 1.2, mix(y, ey, .5) - cos(a) * 1.2], [ex, ey]], .8); ivy(b, ex, ey, a, s); }
  for (const v of vines) for (let i = 0; i < v.length; i += 3) full.push([...v[i], 1.5]);
  for (let i = 0; i < L * B / 160; i++) { const p = [mix(x0, x1, any()), mix(y0, y1, any())], r = 2 + any() * .9; if (!free(p, 8.5)) continue; full.push([...p, 6]); const a = any() * TAU; for (const o of [-.5, 0, .5]) b.line([[p[0] + cos(a + o) * r, p[1] + sin(a + o) * r], [p[0] + cos(a + o * 1.3) * (r + 5), p[1] + sin(a + o * 1.3) * (r + 5)]], .6); b.shape(ring(...p, r, r, 0, 330, 7), "#b98a34", { gold: 1, w: .7 }); }
}
// The bar beside the writing: gold, blue, gold, rose, with a white vein.
function bar(b, x, y0, y1) { for (let y = y0, i = 0; y < y1; i++) { const h = min(y1 - y, i % 2 ? 118 : 62), c = i % 2 ? i % 4 === 1 ? BLUE : PINK : "#b98a34"; b.shape([[x - 4, y, 1], [x + 4, y, 1], [x + 4, y + h, 1], [x - 4, y + h, 1]], c, { gold: !(i % 2), w: .8, shade: 1, still: true }); if (i % 2) for (let q = y + 6; q < y + h - 5; q += 9) b.line([[x - 1.6, q], [x + 1.6, q + 4], [x - 1.6, q + 8]], .7, WHITE); y += h; } }
// The ground they walk on is a stem, and what grows from it hangs down.
function rule(b, x0, x1, y, from = x0) { b.pen(round([[x0, y], [mix(x0, x1, .2), y + 1.4], [mix(x0, x1, .45), y - .8], [mix(x0, x1, .7), y + 1.2], [x1, y]], true, 16), 1.7); const any = dice(floor(x0 + y));
  for (let x = from + 16, i = 0; x < x1 - 14; x += 31 + any() * 9, i++) { const l = 8 + any() * 4, k = i % 4 === 3, e = [x + l + (k ? 6 : 2), y + (k ? 15 : 9) + any() * 3], a = .75 + any() * .4; b.pen(round([[x, y], [x + l * .5, y + 1.5], e], true, 8), .8); if (k) flower(b, e[0] + 2, e[1] + 4, 5.4, FLOWERS[(i >> 2) % 3], any()); else ivy(b, ...e, a, .92); } }

// Penwork: hairs of the other colour that fill and follow an initial.
function penwork(g, letter, x, y, h, colour, other, seed) {
  const any = dice(seed), w = BUILT[letter][0] * h; g.save(); g.strokeStyle = other; g.lineWidth = .8; g.lineCap = "round";
  const L = x - 7, T = y - h - 6, Bt = y + 7, R = x + w + 4; for (const o of [0, 2.6]) { g.beginPath(); g.moveTo(R, T - o); g.lineTo(L - o, T - o); g.lineTo(L - o, Bt + o); g.lineTo(R, Bt + o); g.stroke(); }
  for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(L - 6.4, T + 6 + i * (h / 8.6), 2.2, 0, TAU); g.stroke(); } g.beginPath(); g.moveTo(L - 2.6, T - 2.6); g.quadraticCurveTo(L - 14, T - 5, L - 13, T + 8); g.stroke(); // pearls
  for (const [ty, s] of [[Bt, 1]]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(L - 2 - i * 2, ty); g.bezierCurveTo(L - 8 - i * 3, ty + s * 20, L - 2 - i * 5, ty + s * (34 + i * 9), L - 12 - i * 4, ty + s * (48 + i * 13)); g.stroke(); }
  for (let j = -9; j < 10; j++) for (let i = -6; i < 7; i++) { const cx = x + w * .47 + (i + (j % 2) * .5) * 7.4, cy = y - h * .5 + j * 6.4; if (hypot((cx - x - w * .43) / (w * .24), (cy - y + h * .5) / (h * .37)) > 1) continue; g.beginPath(); g.arc(cx, cy, 2.7, 0, TAU); g.stroke(); g.beginPath(); g.arc(cx, cy, .7, 0, TAU); g.stroke(); }
  g.fillStyle = colour; g.fill(versal(letter, x, y, h)); g.restore();
}

// THE GREAT G and the garden in it.
function great(b, x, y, S) {
  const p = (pts) => pts.map(([a, c, k]) => [x + a * S, y + c * S, k]), box = (m, c, o) => b.shape(p([[m, m, 1], [1 - m, m, 1], [1 - m, 1 - m, 1], [m, 1 - m, 1]]), c, { still: true, w: 1.3, shade: 0, ...o });
  box(-.025, PINK, { shade: 1 }); for (let i = 0; i < 44; i++) { const q = i % 11 / 10.5 + .02, [a, c] = [[q, -.012], [1.012, q], [1 - q, 1.012], [-.012, 1 - q]][floor(i / 11)]; b.dot(x + a * S, y + c * S, 1, WHITE); }
  box(.012, "#b98a34", { gold: 1 });
  // small pits pressed into the leaf, in rows of three
  if (b.d) { const any = dice(4); b.d.fillStyle = "rgb(255,0,40)"; for (let i = 0; i < 17; i++) for (let j = 0; j < 17; j++) { const u = x + S * (.05 + .9 * (i + (j % 2) * .5) / 17), v = y + S * (.05 + .9 * j / 16); if (u > x + S * .955) continue; for (const [a, c] of [[0, -1.5], [1.5, 1.1], [-1.5, 1.1]]) { b.d.beginPath(); b.d.arc(u + a, v + c, .72, 0, TAU); b.d.fill(); } } }
  // the garden: a mound, stems, and what grows
  const cx = x + S * .5, foot = y + S * .77; b.shape([[cx - 47, foot + 14], [cx - 38, foot + 2], [cx - 18, foot - 7], [cx + 6, foot - 4], [cx + 26, foot - 9], [cx + 48, foot + 2], [cx + 52, foot + 16], [cx, foot + 26]], GREEN, { shade: 2.6 });
  const any = dice(12); for (let i = 0; i < 60; i++) { const u = cx + mix(-40, 46, any()), v = foot + mix(-2, 15, any()); b.line([[u, v], [u + (any() - .5) * 3, v - 4 - any() * 3]], .5, tint(GREEN, any() < .5 ? .5 : -.5)); }
  const grow = (x0, x1, h, bow_, leaves, top) => { const s = round([[x0, foot + 2], [x0 + bow_, foot - h * .5], [x1, foot - h]], true, 14); b.pen(s, 1.7, "#1f5a40"); leaves.forEach(([q, o, r = 1]) => { const i = floor(q * (s.length - 2)), a = atan2(s[i + 1][1] - s[i][1], s[i + 1][0] - s[i][0]) + o; b.push(...s[i], a, r); b.shape([[0, 0, 1], [5, -3.6], [13, 0, 1], [5, 3.6]], GREEN, { shade: 1.2, w: .8 }); b.line([[1, 0], [10, 0]], .5, tint(GREEN, .6)); b.pop(); }); top?.(x1, foot - h); };
  const berry = (u, v) => { b.shape([[u - 4.4, v], [u, v - 1.4], [u + 4.4, v], [u + 3, v + 6], [u, v + 9, 1], [u - 3, v + 6]], RED, { shade: 1.4, w: .8 }); for (const [a, c] of [[-1.8, 2], [1.6, 2.4], [0, 4.6], [-1, 6.4], [1.6, 5.4]]) b.dot(u + a, v + c, .5, WHITE); b.shape([[u - 5, v - 1, 1], [u, v - 3], [u + 5, v - 1, 1], [u, v + 2]], GREEN, { shade: .8, w: .7 }); };
  grow(cx - 24, cx - 36, 54, -10, [[.25, .8], [.4, -.8], [.6, .8, .8]], (u, v) => flower(b, u, v, 10, BLUE, .3)); grow(cx + 2, cx - 4, 92, 9, [[.2, .8, 1.1], [.35, -.8, 1.1], [.55, .8], [.7, -.8, .8]], (u, v) => flower(b, u, v, 13, WHITE, .1)); grow(cx + 26, cx + 28, 62, 10, [[.3, -.9], [.5, .8, .9]], (u, v) => flower(b, u, v, 10.5, RED, .5));
  grow(cx - 10, cx - 19, 32, -4, [[.5, -.8, .7]], berry); grow(cx + 14, cx + 13, 34, 5, [[.4, .8, .8]], berry); grow(cx + 38, cx + 45, 24, 4, [[.5, .7, .6]], berry);
  // the letter, blue, with a vein of white leaves along its back
  const G = versal("G", x + S * .1, y + S * .925, S * .85); b.both((c) => { const big = c !== b.d; for (const [col, wd] of [[big ? INK : "#000", 11.5], [big ? BLUE : "rgb(0,0,190)", 9]]) { c.strokeStyle = c.fillStyle = col; c.lineWidth = wd; c.lineJoin = "round"; c.stroke(G); c.fill(G); } });
  const R = S * .85, back = ring(x + S * .1 + .44 * R, y + S * .925 - .5 * R, .39 * R, .485 * R, -62, -282, 60).map(([u, v]) => [u, v]);
  b.line(back.filter((_, i) => i % 6 === 0), 1, WHITE); for (let i = 5; i < 56; i += 5) { const [u, v] = back[i], q = back[i + 1], a = atan2(q[1] - v, q[0] - u), k = 1 - (abs(i - 30) / 34) ** 2; for (const o of [1, -1]) { b.push(u, v, a + o * .95, .3 + .55 * k); b.line([[0, 0], [5, -2 * o], [11, 0]], .9, WHITE); b.dot(12, 0, 1.5, WHITE); b.pop(); } }
  const st = x + S * .1 + .7 * R; for (let i = 0; i < 4; i++) b.dot(st, y + S * .925 - R * (.09 + i * .1), 2, WHITE);
  b.push(cx - 3, foot - 3, 0, .19); snail(b, { wave: 1, house: PINK }); b.pop(); // it has been here all along
}

// Holes in the skin. One is a flaw from the making; through it one sees the next leaf, and who is on it.
const oval = ([x, y, a, c], k = 0) => Array.from({ length: 16 }, (_, i) => { const q = i / 16 * TAU, w = 1 + .06 * sin(q * 2 + 1) + .045 * sin(q * 3 + .4); return [x + cos(q) * (a * w + k), y + sin(q) * (c * w + k)]; });
function hole(b, open = 0, look = 0) {
  const [x, y, a, c] = HOLE, way = round(oval(HOLE)), p = new Path2D(); way.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); p.closePath(); const { g, d } = b;
  b.both((k) => { k.save(); k.clip(p); }); g.fillStyle = "#8d8474"; g.fillRect(x - 90, y - 80, 180, 160); if (d) { d.fillStyle = "#000"; d.fillRect(x - 90, y - 80, 180, 160); }
  // the next leaf: nothing but green, unless it opens its eye
  b.shape([[x - 100, y + 80], [x - 78, y - 30], [x - 30, y - 74], [x + 50, y - 70], [x + 100, y + 10], [x + 90, y + 90]], "#2c6b4c", { shade: 4 });
  for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) { const u = x - 84 + i * 15 + (j % 2) * 7.5, v = y - 62 + j * 14; if (hypot((u - x - 4) / 38, (v - y) / 27) < 1 && open > .02) continue; b.line([[u - 7, v], [u - 5, v + 6], [u, v + 8.5], [u + 5, v + 6], [u + 7, v]], .9, "#12301f"); b.line([[u - 3, v + 5.4], [u + 1, v + 6]], .7, "#7fb58c"); }
  b.push(x + 4, y, -.12); if (open > .02) { b.shape([[-36, 5, 1], [-22, -14], [2, -21], [24, -13], [35, 1, 1], [20, 15], [-4, 19], [-24, 14]], "#357a55", { shade: 2.4 });
  if (open > .02) { const h = 13 * open; b.shape([[-26, 3, 1], [-10, -h], [8, -h], [25, 0, 1], [8, h * .8], [-10, h * .8]], "#e9b52e", { shade: 1.6, w: 1.4, inside: (k, data) => { if (data) return; k.fillStyle = "#c9461c"; k.beginPath(); k.ellipse(-2 + look, 0, 12, 13, 0, 0, TAU); k.globalAlpha = .55; k.fill(); k.globalAlpha = 1; k.fillStyle = "#160c08"; k.beginPath(); k.ellipse(-2 + look, 0, 3.4, 12, 0, 0, TAU); k.fill(); k.fillStyle = "#fff6dc"; k.beginPath(); k.ellipse(3 + look, -5, 2, 2.6, 0, 0, TAU); k.fill(); } }); } }
  b.pop();
  // the leaf above throws its shadow down on it
  g.fillStyle = "rgba(10,10,12,.20)"; g.fillRect(x - 90, y - 80, 180, 160); for (let i = 0; i < 12; i++) { const s = 4 + i * 1.9, q = new Path2D(); q.rect(x - 200, y - 200, 400, 400); q.addPath(p, new DOMMatrix([1, 0, 0, 1, s * 1.05, s * 1.2])); g.fillStyle = "rgba(10,7,8,.17)"; g.fill(q, "evenodd"); } b.both((k) => k.restore());
  // the cut edge of the skin, thick and pale where it faces the light
  const rim = round(oval(HOLE, 2), false), rp = new Path2D(); rim.forEach((q, i) => i ? rp.lineTo(...q) : rp.moveTo(...q)); rp.closePath(); g.strokeStyle = "rgba(110,80,46,.30)"; g.lineWidth = 5; g.stroke(rp); g.save(); g.beginPath(); g.rect(x - 200, y - 200, 400, 400); g.clip(); g.strokeStyle = "#e9dfc6"; g.lineWidth = 2.6; g.stroke(p); g.restore(); g.save(); g.translate(1.3, 1.6); g.strokeStyle = "rgba(255,253,244,.9)"; g.lineWidth = 1.1; g.stroke(p); g.restore(); g.save(); g.translate(-1.2, -1.5); g.strokeStyle = "rgba(92,66,40,.55)"; g.lineWidth = .8; g.stroke(p); g.restore();
}
function tear(b, x, y) { // and one that was a cut, sewn before the ink came
  const way = [[-6, -46, 1], [3, -20], [4, 6], [-1, 30], [-7, 48, 1], [-9, 26], [-6, 0], [-7, -24]].map(([a, c, k]) => [x + a, y + c, k]); b.shape(way, "#6f604c", { shade: 1.4, w: .5 });
  for (let i = 0; i < 8; i++) { const v = y - 40 + i * 11.4, l = x - 13 + sin(i * 2.1) * 1.6, r = x + 10 + sin(i * 1.7) * 1.8; for (const [o, c, w] of [[1.6, "rgba(70,48,26,.35)", 2], [0, "#8a7350", 2], [-.35, "#e2d5b2", 1.1]]) { b.line([[l, v + o], [r, v + 5 + o]], w, c); b.line([[r, v + 5 + o], [mix(l, r, .5), v + 9 + o], [l, v + 11.4 + o]], w * .5, c); } b.dot(l, v, 1.1, "#4b3a26"); b.dot(r, v + 5, 1.1, "#4b3a26"); }
}

// Where the page is empty a branch comes in, with somebody or something on it.
function branch(b, way, buds) { const v = round(way, true, 10); b.pen(v, 1.15); for (const [q, o, flower_] of buds) { const i = min(v.length - 2, floor(q * (v.length - 1))), [x, y] = v[i], a = atan2(v[i + 1][1] - y, v[i + 1][0] - x) + o, e = [x + cos(a) * 8, y + sin(a) * 8]; b.pen([[x, y], e], .8); if (flower_) flower(b, e[0], e[1], 7.4, flower_, a); else ivy(b, ...e, a, 1); } }
function strawberry(b) { // and somebody has been at it
  b.shape([[-13, 1], [-4, -5], [6, -4], [13, 3], [12, 13], [6.5, 12, 1], [6, 18], [1, 19, 1], [1, 25, 1], [-6, 23], [-13, 12]], RED, { shade: 2 }); b.shape([[12, 13, 1], [6.5, 12, 1], [6, 18], [1, 19, 1], [1, 25, 1], [2.6, 21], [8, 20.5], [8.6, 14.6]], "#f1c9b0", { shade: .6, w: .8 });
  for (const [x, y] of [[-8, 4], [-1, 2], [6, 3], [-9, 11], [-3, 9], [3, 9], [9, 8], [-5, 16], [0, 15], [-3, 21]]) b.shape([[x, y - 1.4, 1], [x + .9, y + .5], [x, y + 1.3], [x - .9, y + .5]], "#f0d9a0", { shade: 0, w: .5 });
  for (const a of [-2.7, -2.1, -1.1, -.4, .5, 2.6]) { b.push(0, -3, a); b.shape([[0, 0, 1], [5, -2.6], [12, 0, 1], [5, 2.6]], GREEN, { shade: 1, w: .8 }); b.pop(); }
}
function finds(b) {
  branch(b, [[1446, 82], [1451, 132], [1443, 182], [1434, 216], [1400, 230], [1350, 233], [1322, 258], [1324, 292], [1354, 309], [1404, 306], [1448, 310]], [[.09, 1], [.17, -1], [.26, 1], [.35, -1], [.63, -1.1], [.7, -1.1], [.77, 1], [.86, .9], [.93, .8], [.995, 0, PINK]]); b.push(1360, 306, 0, .84); hare(b, "try snail"); b.pop();
  branch(b, [[1826, 470], [1806, 476], [1790, 494], [1786, 520], [1786, 540]], [[.18, 1], [.38, -1.2], [.55, 1.1], [.72, -1.1]]); b.push(1786, 546, .06, 1.35); strawberry(b); b.pop(); write(b.g, "deprecated", 1740, 603, 11, { ink: RED, seed: 9 });
  branch(b, [[1034, 936], [1062, 946], [1078, 982], [1086, 1024], [1118, 1042], [1172, 1040], [1226, 1043]], [[.14, 1], [.26, -1], [.4, 1.1], [.56, 1.2], [.72, 1], [.86, .9], [.995, 0, BLUE]]);
}

// All that stands still.
function art(b) {
  const { g } = b, any = dice(9);
  // what is on the other side comes through a little, the wrong way round
  const m = g.getTransform(), back = new OffscreenCanvas(g.canvas.width, g.canvas.height), out = g; { const g = back.getContext("2d", { willReadFrequently: true }); g.setTransform(m); for (const x of [X1, X2, Y1, Y2]) { g.save(); g.translate(x + COL, 0); g.scale(-1, 1); for (let k = 1; k < 20; k += any() < .16 ? 2 : 1) write(g, ["no foe is listed twice", "the name is enough", "in the order they came", "see the next leaf"][floor(any() * 4)], any() * 6, LINE(k) + 9, SIZE, { ink: "#3a2a1c", seed: k + x }); g.restore(); } } out.save(); out.setTransform(1, 0, 0, 1, 0, 0); out.globalAlpha = .05; out.filter = `blur(${1.1 * m.a}px)`; out.drawImage(back, 0, 0); out.restore();
  // pricks along the edges, and lines of lead from prick to prick
  for (const [x0, x1, e] of [[X1, X2 + COL, 26], [Y1, Y2 + COL, 1974]]) {
    for (let k = 0; k < 20; k++) { const y = LINE(k); g.strokeStyle = `rgba(96,70,84,${.2 + .1 * any()})`; g.lineWidth = .7; g.beginPath(); g.moveTo(e < 1000 ? e + 2 : x0 - 26, y); g.lineTo(e < 1000 ? x1 + 26 : e - 2, y + .4); g.stroke(); g.fillStyle = "rgba(60,38,20,.75)"; g.beginPath(); g.ellipse(e, y, 1.5, .9, .3, 0, TAU); g.fill(); g.fillStyle = "rgba(255,252,240,.6)"; g.fillRect(e - 1.4, y + 1, 2.8, .5); }
    g.strokeStyle = "rgba(96,70,84,.3)"; for (const x of [x0 - 9, x0 - 3, x0 + COL + 3, x0 + COL + 9, x0 + 377, x0 + 371, x1 + 3, x1 + 9]) { g.beginPath(); g.moveTo(x, 12); g.lineTo(x + .6, 1388); g.stroke(); }
  }
  spray(b, [34, 36, 158, 1366], 3, [[20, 560, 190, 742]]); spray(b, [176, 24, 960, 78], 8); spray(b, [176, 1290, 965, 1374], 11);
  spray(b, [1040, 24, 1826, 78], 14); spray(b, [1842, 36, 1968, 1366], 5, [[1830, 640, 1990, 806], [1830, 1070, 1990, 1262]]); spray(b, [1035, 1290, 1826, 1374], 19);
  bar(b, 172, 156, 1078); bar(b, 1828, 156, 640); bar(b, 1828, 806, 1070);
  great(b, X1, 166, 200); penwork(g, "D", X2 + 2, 304, 128, RED, BLUE, 6);
  rule(b, 176, 968, FLOOR + 2, 716); rule(b, 1032, 1940, FLOOR + 2); for (const [x, y, w] of [[Y1, LINE(6), COL * 2 + 40], [Y1, LINE(13), COL * 2 + 60]]) rule(b, x, x + w, y + 1);
  // what is left of a line is filled, so that nobody can add anything
  for (const [x0, x1, y] of [[X1 + 250, X1 + COL - 6, LINE(8)], [X2 + 230, X2 + COL - 6, LINE(10)], [X2 + 190, X2 + COL - 6, LINE(16)], [X1, X1 + COL - 6, LINE(18)], [X2, X2 + COL - 6, LINE(18)]]) for (let x = x0, i = 0; x < x1 - 14; x += 24, i++) { b.shape([[x, y - 13, 1], [x + 20, y - 13, 1], [x + 20, y - 3, 1], [x, y - 3, 1]], i % 2 ? BLUE : RED, { shade: 1, w: .8 }); b.line([[x + 3, y - 8], [x + 8, y - 11], [x + 12, y - 5], [x + 17, y - 8]], .8, WHITE); b.dot(x + 22, y - 8, 1.5, "#b98a34", 1); }
  tear(b, ...TEAR); finds(b);
  gilt(b);
}
// The capital of the name is leaf as well.
const gilt = (b) => { const h = 50 * CAP, p = versal("H", X1 + 12, 1160, h); b.both((c) => { c.fillStyle = c.strokeStyle = c === b.d ? LEAFED : "#b98a34"; c.lineWidth = 3; c.lineJoin = "round"; c.stroke(p); c.fill(p); }); b.g.strokeStyle = INK; b.g.lineWidth = .8; };

// ---------------------------------------------------------------- THE LIGHT
// One pass over flat paint: skin, ink, colour, and gold that is a mirror. Gold has no colour of its own to speak of: it is as dark
// as the room until a window stands in it.
const film = document.getElementById("film"), gl = film.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("this page needs WebGL 2 with float targets");
gl.getExtension("OES_texture_float_linear");
const program = (code) => { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, "#version 300 es\nout vec2 at; void main(){ vec2 p = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2.; at = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }"], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; precision highp sampler2D; in vec2 at; out vec4 colour;\n" + code]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
const texture = (w, h, kind = gl.RGBA8, pic) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (pic) load(t, pic); else gl.texImage2D(gl.TEXTURE_2D, 0, kind, w, h, 0, gl.RGBA, kind === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, null); return t; };
const load = (t, pic) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic); };
function run(p, target, w, h, set) { gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, target ? run.fb ??= gl.createFramebuffer() : null); if (target) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0); gl.viewport(0, 0, w, h); let n = 0; for (const [k, v] of Object.entries(set)) { const u = gl.getUniformLocation(p, k); if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u, n++); } else Array.isArray(v) ? gl[`uniform${v.length}f`](u, ...v) : gl.uniform1f(u, v); } gl.activeTexture(gl.TEXTURE0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
// Leaf lies on plaster: a blurred outline is a cushion. Half floats, or slopes this gentle would light up as steps.
const BLUR = program(`uniform sampler2D from; uniform vec2 go; void main(){ vec4 s = vec4(0.); float w = 0.; for (int i = -9; i <= 9; i++) { float k = exp(-float(i * i) / 30.); s += texture(from, at + go * float(i)) * k; w += k; } colour = s / w; }`);
function relief(t, w, h, reach, keep = {}) { const a = keep.a ??= texture(w, h, gl.RGBA16F), b = keep.b ??= texture(w, h, gl.RGBA16F), s = reach / 3.9; run(BLUR, a, w, h, { from: t, go: [s / w, 0] }); run(BLUR, b, w, h, { from: a, go: [0, s / h] }); return b; }

const LIGHT = program(`
    uniform sampler2D paint, word, data, high, live, ldata, lhigh; uniform vec4 view, sheet; uniform vec3 pool; uniform vec2 turn; uniform float words, seed, span, blaze, px, dim, lreach, sreach;
    // view: middle and size of what is seen, in the book's units; sheet: the same for the plate
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 hash2(vec2 p) { return vec2(hash(p), hash(p + 71.7)); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    // The room as leaf sees it: dark, a window with a cross in it, its glow on the wall.
    vec3 room(vec2 q) { vec2 a = abs(q) - vec2(.46, .62); float pane = smoothstep(.13, -.10, max(a.x, a.y)) * (1. - .5 * smoothstep(.10, .0, min(abs(q.x), abs(q.y + .12)))); float halo = exp(-dot(q, q) * 1.7);
      return vec3(.075, .07, .068) + vec3(.07, .062, .055) * smoothstep(1.4, -1.2, q.y) + halo * vec3(.46, .42, .36) + pane * vec3(1.35, 1.32, 1.24); }
    vec2 slope(sampler2D t, vec2 uv, vec2 e, float reach, float mode) { // of the cushion under the leaf, and of the paint
      vec4 l = texture(t, uv - vec2(e.x, 0)), r = texture(t, uv + vec2(e.x, 0)), u = texture(t, uv - vec2(0, e.y)), d = texture(t, uv + vec2(0, e.y));
      vec4 s = smoothstep(.42, 1., vec4(l.r, r.r, u.r, d.r)), b = vec4(l.b, r.b, u.b, d.b); mode = smoothstep(.15, .95, mode); return vec2(s.y - s.x, s.w - s.z) * 1.35 * mode + mix(.5, 1.5, mode) * vec2(b.y - b.x, b.w - b.z); }
    void main() {
      vec2 at2 = vec2(at.x, 1. - at.y), p = view.xy + (at2 - .5) * view.zw, uv = (p - sheet.xy) / sheet.zw + .5, screen = (at2 - .5) * vec2(1.78, 1.);
      // the skin, and where it ends
      vec2 wav = vec2(noise(p * .011 + 3.) * 5. + noise(p * .05) * 1.2, noise(p.yx * .009 + 9.) * 5. + noise(p.yx * .05) * 1.2) - 3.;
      vec2 o = abs(p - vec2(1000., 700.) + wav * .6) - vec2(1000., 700.); float out_ = max(o.x, o.y), fold = p.x - 1000.;
      float hairy = smoothstep(.38, .68, fbm(p * .0021 + 4.)); vec3 skin = mix(vec3(.905, .892, .853), vec3(.888, .858, .785), hairy * .8);
      float m = fbm(p * .008 + 2.), m2 = fbm(p * .045 + 8.); skin *= 1. + (m - .5) * .10 + (m2 - .5) * .055 + (noise(p * 1.7) - .5) * .028;
      float vein = 1. - abs(fbm(p * vec2(.0065, .0045) + 11.) * 2. - 1.) * 9.; skin *= 1. - .035 * smoothstep(0., 1., vein) * (1. - hairy);
      { vec2 g = p / vec2(5.2, 4.2); g.x += floor(g.y) * .5; vec2 c = floor(g), h = hash2(c), f = fract(g) - .5 - (h - .5) * .6; float herd = smoothstep(.5, .66, fbm(p * .006 + 21.)); float dot_ = smoothstep(.17, .05, length(f * vec2(1., 1.6) * mat2(.9, .43, -.43, .9))); skin *= 1. - .20 * dot_ * herd * step(.35, h.x); }
      { vec2 q = max(vec2(0.), 1. - abs(vec2(abs(fold) - 1000., p.y - 1290.)) / vec2(150., 260.)); skin *= 1. - .16 * q.x * q.y * (.6 + .8 * m2) * vec3(.6, .85, 1.2); } // thumbs, at the lower corners
      skin *= mix(vec3(1.), vec3(.93, .88, .78), smoothstep(-26., 0., out_));
      vec3 base = lin(skin);
      // how the leaf lies: it rises from the fold and rolls down to its edge, and is never flat
      float d = abs(fold); vec2 n = vec2(sign(fold) * -(1.1 * exp(-d / 34.) + .22 * exp(-d / 150.)) + sign(fold) * .16 * smoothstep(780., 1000., d), 0.);
      vec2 e = vec2(9., 0.); n += .55 * vec2(fbm((p + e) * .006) - fbm((p - e) * .006), fbm((p + e.yx) * .006) - fbm((p - e.yx) * .006)); n += .10 * vec2(noise(p * .35 + 5.) - .5, noise(p * .35 + 45.) - .5) * (.4 + m2);
      // paint, words, and what moves
      vec4 a = texture(paint, uv), w = texture(word, uv) * words, l = texture(live, at2), D = texture(data, uv), L = texture(ldata, at2);
      vec4 c = w + a * (1. - w.a); c = l + c * (1. - l.a); float inside = step(out_, 0.), leaf = mix(D.r * (1. - w.a), L.r, l.a), shellgold = D.g * (1. - l.a), wet = L.g * l.a * (1. - L.r), covered = c.a;
      vec2 es = vec2(sreach * .55) / sheet.zw, el = vec2(lreach * .55) / view.zw; vec2 ps = slope(high, uv, es, sreach, D.r) / (sreach * 1.1), pl = slope(lhigh, at2, el, lreach, L.r) / (lreach * 1.1); vec2 pn = mix(ps, pl, l.a);
      // ink bites unevenly, and flakes from the smooth side of the skin
      float dark = 1. - max(c.r, max(c.g, c.b)) / max(c.a, .001), bite = fbm(p * .55) - .5, tooth = noise(p * 3.1); float worn = smoothstep(.70, .80, fbm(p * .16 + 31.) * .66 + fbm(p * 1.1) * .36); covered *= 1. - worn * (1. - leaf) * (dark > .8 ? .42 : .22) * (1. - wet);
      vec3 ink = c.a > .001 ? c.rgb / c.a : vec3(0.); ink = lin(ink); ink *= 1. + bite * .5; ink += (dark > .8 ? 1. : 0.) * vec3(.020, .008, .001) * (bite + .5);
      vec3 flat_ = mix(base, ink, covered);
      // the light: a pool of day that wanders over the page
      float spot = exp(-dot((p - pool.xy) / pool.z, (p - pool.xy) / pool.z)); float day = mix(dim, 1.12, spot); vec3 sun = normalize(vec3(-.62, -.55, .72)); vec3 N = normalize(vec3(-n * .62 - pn * 1.2 * covered, 1.)); float lit = max(0., dot(N, sun)) / .72;
      vec3 light = day * mix(vec3(.90, .96, 1.06), vec3(1.04, 1., .94), spot) * mix(1., lit, .8); vec3 seen = flat_ * light * 1.21;
      seen += covered * (1. - leaf) * .05 * day * pow(max(0., dot(reflect(-sun, N), vec3(0., 0., 1.))), 14.);
      seen = mix(seen, seen * vec3(1.05, .82, .42) + vec3(.10, .07, .02) * day * pow(noise(p * 2.3 + 4.), 2.) * 2., shellgold * (1. - leaf));
      if (wet > .01) { vec2 q = pn * 1.6 + screen * .3 + vec2(.3, -.1); seen += wet * smoothstep(.04, .22, length(pn)) * smoothstep(.10, .0, abs(q.x + q.y * .6 - .16)) * .30 * day; }
      if (leaf > .01) {
        // sheets of leaf overlap, each tilted a hair; between them the plaster has moved, and here and there the red clay shows
        vec2 cell = floor(p / 57. + .15 * noise(p * .05)), tilt = (hash2(cell) - .5) * .17; vec2 under = .42 * vec2(fbm((p + vec2(4., 0)) * .021) - fbm((p - vec2(4., 0)) * .021), fbm((p + vec2(0, 4.)) * .021) - fbm((p - vec2(0, 4.)) * .021)) * 4.2 + .11 * vec2(fbm(p * .3) - .5, fbm(p * .3 + 9.) - .5);
        vec2 q = 2. * (pn * 1.25 + under + tilt) + screen * span + turn + n * .5; vec3 back = room(q);
        vec2 g = p / 23., gi = floor(g); float f1 = 9., f2 = 9.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = vec2(i, j), r = k + hash2(gi + k) - fract(g + .12 * (vec2(noise(p * .2), noise(p * .2 + 4.)) - .5)); float t = dot(r, r); if (t < f1) { f2 = f1; f1 = t; } else f2 = min(f2, t); }
        float crack = smoothstep(max(.018, px * .035), .0, sqrt(f2) - sqrt(f1)) * smoothstep(.46, .6, fbm(p * .018 + 40.)), rub = smoothstep(.66, .76, fbm(p * .13 + 12.) * .62 + noise(p * 1.1) * .38);
        vec3 gold = mix(vec3(1.06, .57, .13), vec3(1.16, .82, .33), clamp(back.r * .55, 0., 1.)) * back * mix(1., blaze, .85) * mix(.75, 1.1, spot); gold += vec3(.10, .065, .022) * day;
        gold = mix(gold, vec3(.24, .055, .028) * light, max(rub * .55, crack * .75)); seen = mix(seen, gold, leaf); }
      // the fold swallows light; the edges of the leaves below; the cloth it all lies on
      seen *= 1. - .62 * exp(-d / 13.) - .16 * exp(-d / 70.);
      if (inside < .5) { float s = max(o.x, o.y); vec3 cloth = lin(vec3(CLOTH)) * (.96 + .08 * noise(p * vec2(.9, .9))) * (.93 + .14 * fbm(p * .004)); vec2 q = abs(p - vec2(1000., 700.) - vec2(16., 26.)) - vec2(1012., 706.); float sh = length(max(q, 0.)); cloth *= day * (1. - .72 * exp(-sh / 26.)) * (1. - .25 * exp(-sh / 110.));
        float below = p.y > 1400. ? 13. : p.y < 0. ? 0. : 15.; vec3 leaves = lin(vec3(.80, .765, .68)) * (.62 + .38 * noise(vec2(s * 1.3, p.x * .004 + p.y * .004))) * (1. - s / 34.) * day; seen = mix(cloth, leaves, smoothstep(px, 0., s - below + noise(p * .02) * 3.)); }
      // a camera: corners, glow, tone, grain
      colour = vec4(seen, 1.); }`.replace("CLOTH", ".60, .13, .08"));
// The lens: bright gold spills a little, corners, tone, grain.
const SPILL = program(`uniform sampler2D from; void main() { vec3 c = vec3(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) c += texture(from, at + (vec2(i, j) - 1.5) / vec2(1920., 1080.) * 1.5).rgb; c /= 16.; float m = max(c.r, max(c.g, c.b)); colour = vec4(c * smoothstep(1.2, 1.7, m), 1.); }`);
const LENS = program(`uniform sampler2D from, spill, wide; uniform float seed;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec2 screen = (at - .5) * vec2(1.78, 1.); vec3 seen = texture(from, at).rgb + texture(spill, at).rgb * .24 + texture(wide, at).rgb * .30;
      seen *= 1. - .22 * dot(screen, screen); seen = seen * (1. + seen * .06) / (1. + seen * .36) * 1.24; float g0 = dot(seen, vec3(.3, .59, .11)); seen = mix(vec3(g0), seen, .95);
      vec3 shown = pow(max(seen, 0.), vec3(1. / 2.2)); shown = shown * .975 + .012; vec2 fr = gl_FragCoord.xy; float gr = (hash(fr + seed * 17.3) + hash(floor(fr / 1.6) + seed * 31.1) - 1.) * .026; shown += gr * (.45 + g0) * vec3(1., .97, 1.03);
      colour = vec4(shown, 1.); }`);

// A plate: everything that stands still, painted once for each shot, as large as that shot needs it.
const plates = new Map();
function plate(name, [cx, cy, w, h], scale) {
  if (plates.has(name)) return plates.get(name); if (plates.size > 1) { const [k, old] = plates.entries().next().value; for (const t of Object.values(old.tex)) gl.deleteTexture(t); plates.delete(k); }
  const pw = Math.ceil(w * scale), ph = Math.ceil(h * scale), make = (f) => { const c = new OffscreenCanvas(pw, ph), g = c.getContext("2d", { willReadFrequently: true }); g.scale(scale, scale); g.translate(w / 2 - cx, h / 2 - cy); f(g); return c; };
  const d = make(() => {}), dg = d.getContext("2d"); dg.save(); dg.setTransform(1, 0, 0, 1, 0, 0); dg.fillStyle = "#000"; dg.fillRect(0, 0, pw, ph); dg.restore();
  const a = make((g) => art(painter(g, dg, 7))), t = make(words), tex = { paint: texture(0, 0, 0, a), word: texture(0, 0, 0, t), data: texture(0, 0, 0, d) }, keep = {}, reach = max(1.6, 2.2 / scale); tex.high = relief(tex.data, pw, ph, reach * scale, keep); tex.spare = keep.a;
  gl.finish(); const p = { tex, sheet: [cx, cy, w, h], sreach: reach }; plates.set(name, p); return p;
}

// ---------------------------------------------------------------- THE FILM
const REQUIRED = 3.7, DRAGON = 6.3, SNAIL = 11.7, DELETE = 16.1, WHOLE = 22, END = 24.9;
// Each shot: from, the part of the book its plate holds, and the ways of camera (middle x, y, width), of the pool of light (x, y, size)
// and of the window in the gold, by seconds since the cut.
const SHOTS = [
  { from: 0, eye: [[0, [530, 247, 768]], [3.7, [552, 251, 740]]], pool: [[0, [150, 90, 380]], [3.7, [620, 330, 520]]], turn: [[0, [-.42, -.42]], [1.5, [.20, .02]], [3.7, [1.0, .42]]], blaze: [[0, .7], [1.5, 1.25], [3.7, .9]], dim: .72 },
  { from: REQUIRED, eye: [[0, [264, 668, 446]], [2.6, [276, 668, 434]]], pool: [[0, [240, 640, 330]], [2.6, [420, 660, 330]]], turn: [[0, [-.6, .3]], [2.6, [.5, .1]]], dim: .76 },
  { from: DRAGON, eye: [[0, [1318, 322, 560]], [.35, [1322, 322, 560]], [3.05, [1574, 320, 560], "cubic-bezier(.3, .12, .7, .88)"], [5.4, [1594, 318, 548], "ease-out"]], pool: [[0, [1230, 250, 420]], [2.9, [1590, 290, 400]], [5.4, [1668, 310, 330]]], turn: [[0, [-.9, .2]], [5.4, [.9, .2]]], dim: .74 },
  { from: SNAIL, eye: [[0, [1446, 645, 768]], [4.4, [1450, 645, 748]]], pool: [[0, [1300, 560, 460]], [2, [1640, 640, 460]], [4.4, [1660, 650, 460]]], turn: [[0, [-.95, -.1]], [1.8, [-.75, 0]], [4.4, [-.35, .1]]], dim: .74 },
  { from: DELETE, eye: [[0, [1457, 1042, 766]], [.1, [1457, 1042, 765]], [1.75, [1550, 1102, 612], "cubic-bezier(.3, .12, .7, .88)"], [2.05, [1549, 1102, 612]], [2.9, [1518, 1094, 640], "ease-in-out"], [3.9, [1455, 1041, 768], "ease-in-out"], [5.4, [1455, 1041, 758]]], pool: [[0, [1280, 1000, 520]], [1.6, [1640, 1130, 420]], [3, [1520, 1130, 420]], [5.4, [1620, 1040, 560]]], turn: [[0, [-1.5, -.4]], [1.6, [-1.2, -.2]], [2.0, [-.30, .06]], [2.7, [.12, .14]], [4, [-.12, .12]], [5.4, [-.42, .10]]], blaze: [[0, .5], [1.65, .55], [2.0, 1.3], [2.7, .75], [3.8, 1.05], [5.4, 1.3]], dim: .72 },
  { from: WHOLE, eye: [[0, [1000, 712, 2690]], [2.9, [1000, 712, 2600]]], pool: [[0, [-300, 300, 900]], [3, [1500, 900, 1300]]], turn: [[0, [1.9, .5]], [1.5, [.1, .0]], [3, [-1.1, -.3]]], span: .42, blaze: [[0, .7], [1.5, 1.3], [3, 1.05]], dim: .60 },
  { from: END, eye: [[0, [560, 1206, 790]], [3.3, [570, 1206, 776]]], pool: [[0, [300, 1120, 520]], [3.3, [560, 1160, 560]]], turn: [[0, [.75, -.2]], [1.8, [-.25, .0]], [3.3, [-.85, .1]]], blaze: [[0, 1], [3.3, 1.35]], dim: .72 },
];
const shotAt = (t) => SHOTS.findLastIndex((s) => t >= s.from - 1e-6), RATE = 10;
const holds = (i) => { const s = SHOTS[i], e = s.eye.map((k) => k[1]), x0 = min(...e.map((v) => v[0] - v[2] / 2)), x1 = max(...e.map((v) => v[0] + v[2] / 2)), y0 = min(...e.map((v) => v[1] - v[2] * .28125)), y1 = max(...e.map((v) => v[1] + v[2] * .28125)); return [[(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + 6, y1 - y0 + 6], (i === 5 || i === 3 ? 1.5 : 1) * W / min(...e.map((v) => v[2]))]; };

// What is written while we watch: [text, x, y, size, from, to, ink, capitals, what the line does on its way]
const over = (x) => 15 * exp(-(((x - HOLE[0]) / 62) ** 2));
const WRITTEN = [
  ["GET /foes/dragon", Y1, 1, 23, DRAGON - .5, DRAGON + .85, INK, (i) => i % 2 ? BLUE : RED], ["404 Not Found", Y2, 1, 23, DRAGON + 3.15, DRAGON + 3.8, RED, RED], ['{"error": "no dragon"}', Y2, 2, SIZE, DRAGON + 3.8, DRAGON + 4.5, INK, INK, over],
  ["GET /foes/snail", Y1, 8, 23, SNAIL - .5, SNAIL + .7, INK, (i) => i % 2 ? RED : BLUE], ["200 OK", Y2, 8, 23, SNAIL + 1.75, SNAIL + 2.1, BLUE, BLUE], ['{"id": "snail",', Y2, 9, SIZE, SNAIL + 2.1, SNAIL + 2.55], ['"undefeated": true}', Y2 + 12, 10, SIZE, SNAIL + 2.55, SNAIL + 3.15],
  ["DELETE /foes/snail", Y1, 15, 23, DELETE + .02, DELETE + .62, INK, (i) => i % 2 ? BLUE : RED], ["409 Conflict", Y2, 15, 23, DELETE + 3.0, DELETE + 3.5, RED, RED], ['{"error":', Y2, 16, SIZE, DELETE + 3.5, DELETE + 3.7], ['"the snail is winning"}', Y2 + 12, 17, SIZE, DELETE + 3.7, DELETE + 4.25],
  ["this morning.", X1 + 14 + wide("Last updated:", 33) + 26, FLOOR - 5, 33, END + .5, END + 1.7, INK],
];
function writing(g, d, t, [x0, y0, x1, y1]) {
  WRITTEN.forEach(([text, x, y, size, from, to, ink = INK, cap = ink, rise], i) => { if (t < from) return; const Y = y < 30 ? LINE(y) : y; if (x > x1 || x + 420 < x0 || Y < y0 - 10 || Y > y1 + 40) return; const o = { ink, cap, much: ramp(t, from, to), seed: 40 + i, rise }, seen = t < to + .15; const put = () => { write(g, text, x, Y, size, o); const wet = 1 - ramp(t, to, to + 2.6); if (wet > .02 && t < to + 2.6) { const v = `rgb(0,${wet * 255 | 0},90)`; write(d, text, x, Y, size, { ...o, ink: v, cap: v }); } }; stage.says(text, put); });
}

// Who stands where. Times are quantised: these figures move a few drawings a second, the camera on every frame.
const go = (t, a, b, x0, x1) => mix(x0, x1, ramp(t, a, b));
function figures(g, d, t, shot) {
  const n = floor(t * RATE + 1e-6), q = n / RATE, put = (x, y, s, f, flip = 1, seed = n) => { const b = painter(g, d, 900 + seed); b.push(x, y, 0, s * flip, s); f(b); b.pop(); };
  const still = (k) => k; // a drawing that stands is one drawing
  if (shot === 1) { const u = q - REQUIRED, tap = [.5, .6, 1.1, 1.2].some((a) => abs(u - a) < .04), come = keys(u, [[0, -46], [.35, 0, "steps(4)"]]); put(180 + come - (tap ? 5 : 0), 676, .72, (b) => points(b, { bent: tap ? -5 : 0 }), 1, tap ? 3 : 4); }
  if (shot === 2 || shot >= 5) { const u = shot === 2 ? q - DRAGON : 9; { const b = painter(g, d, 77), eye = keys(u, [[0, 0], [4.45, 0], [4.6, .5, "steps(1)"], [4.7, 1, "steps(1)"]]) * (u > 5 && u < 5.12 ? .2 : 1); hole(b, shot >= 5 ? 0 : eye, u > 5.2 ? -7 : 3); }
    if (shot === 2) { /* he goes with the camera, on every frame, or he would tremble in the picture; only his legs keep to ten a second */ const x = keys(t - DRAGON, [[0, 1180], [.35, 1180], [3.05, 1548, "cubic-bezier(.3, .12, .7, .88)"], [4.1, 1548], [5.4, 1330]]), moving = u > .36 && u < 2.96 || u > 4.1, back = u > 4.1, look = keys(u, [[0, 0], [3.0, 0], [3.1, .22, "steps(1)"], [3.6, .4, "steps(1)"], [3.95, .1, "steps(1)"]]); put(x, LINE(6), .9, (b) => knight(b, { step: moving ? n : -1, blow: moving ? n % 2 * 1.6 : 0, look: back ? 0 : look, lean: moving ? .06 : look * .35, nod: moving ? (n % 2) * .06 : 0 }), back ? -1 : 1, moving ? n : u < .4 ? 1 : 2 + floor(look * 10)); } }
  if (shot === 3) { const u = q - SNAIL, x = keys(u, [[0, 1120], [.3, 1120], [1.6, 1330]]), moving = u > .3 && u < 1.6; const far = keys(u, [[0, 2010], [.6, 2010], [2.3, 1755], [4.4, 1722]]); put(far, LINE(13), .95, (b) => snail(b, { wave: floor(u * 5) % 4, horns: u > 3.4 && u < 3.7 ? .5 : 0 }), 1, floor(u * 5)); put(x, LINE(13), .9, (b) => knight(b, { step: moving ? n : -1, blow: moving ? n % 2 * 1.6 : 0, lean: moving ? .06 : u > 3.3 ? -.1 : 0, look: u > 3.3 ? -.16 : 0, nod: moving ? n % 2 * .06 : u > 3.5 ? -.12 : 0 }), 1, moving ? n : u > 3.3 ? 5 : 4); }
  if (shot === 4) charge(put, t - DELETE, q - DELETE);
  if (shot === 5) { const u = q - WHOLE; rests(put, 9); put(1660, FLOOR, 1.5, (b) => horse(b, { nod: .5 }), 1, 8); put(1455, FLOOR, 1.5, (b) => kneels(b, {}), 1, 9); put(keys(u, [[0, 1165], [3, 1120]]), FLOOR, 1.5, (b) => snail(b, { wave: floor(u * 5) % 4 }), 1, floor(u * 5)); put(1128, 1040, .95, (b) => hare(b, "1 : 0"), 1, 12); }
  if (shot === 6) { const u = q - END; put(keys(u, [[0, 994], [2.6, 912], [3.4, 912]]), FLOOR, 1.25, (b) => snail(b, { wave: floor(u * 5) % 4, horns: u > 2.4 ? .5 : 0 }), 1, floor(u * 5)); }
}
// THE CHARGE. The lance goes over the snail's head and meets its house. One drawing after another: it bends, and bends, and breaks.
const HIT = 1.7, SNAP = 2.0, DOWN = 2.8, MEETS = 1670;
// What falls: leaves of gold, curls of the pen, chips of wood; and the front of the lance, once round. `s` is seconds since it broke.
const CHIPS = (() => { const any = dice(63); return Array.from({ length: 26 }, (_, i) => { const near = i % 2, x = near ? MEETS - 8 : 1512 + any() * 60, y = 1100, vx = (any() - (near ? .8 : .5)) * 330, vy = -120 - any() * 270, g = 880, falls = (-vy + sqrt(vy * vy + 2 * g * (FLOOR - 1 - y))) / g; return { kind: i % 3, x, y, vx, vy, g, falls, a: any() * TAU, spin: (any() - .5) * 16, size: .9 + any() * .5, c: i % 2 ? BLUE : RED }; }); })();
function rests(put, s) {
  const v = clamp(s / (DOWN - SNAP)); put(mix(1590, 1482, v), mix(1098, FLOOR - 4, v) - 560 * v * (1 - v), 1.5, (b) => { b.push(0, 0, -TAU * v); half(b); b.pop(); }, 1, 20 + Math.round(v * 8));
  CHIPS.forEach((c, i) => { const q = min(s, c.falls), lies = s >= c.falls; put(c.x + c.vx * q, c.y + c.vy * q + c.g * q * q / 2, 1.5, (b) => { b.push(0, 0, lies ? (c.a % .5) - .25 : c.a + c.spin * q, c.size); if (c.kind === 0) ivy(b, 0, 0, 0, .8); else if (c.kind === 1) b.line([[-8, 0], [-3, -4], [3, -3], [5, 1], [2, 3], [0, 0]], 1, c.c); else b.shape([[-7, -1, 1], [8, 0, 1], [-6, 1.4, 1]], WOOD, { shade: 0, w: .8 }); b.pop(); }, 1, 40 + i); });
}
function charge(put, h, u) { // h runs, u goes by drawings
  const S = 1.5, is = (a, b) => u > a - .04 && u < b - .04, k = Math.round(u * 10), man = (x, f, seed) => put(x, FLOOR, S, f, 1, seed), steed = (x, o, flip = 1, seed = 8) => put(x, FLOOR, S, (b) => horse(b, o), flip, seed);
  put(1128, 1040, .95, (b) => hare(b, u < 3 ? "0 : 0" : "1 : 0"), 1, 12);
  if (u > SNAP - .04) rests(put, u - SNAP); // behind them
  put(1716, FLOOR, S, (b) => snail(b, { wave: 1, duck: is(1.4, 1.5) || is(2.5, 2.6) ? .5 : is(1.5, 2.5) ? 1 : 0 }), 1, 6);
  if (is(0, HIT)) { const run_ = u > .75, aim = u < .46 ? -1.45 : u < .56 ? -.95 : u < .66 ? -.4 : -.08, x = keys(h, [[0, 1225], [.8, 1225], [HIT, MEETS - 182 * S, "ease-in"]]); man(x, (b) => knight(b, { step: run_ ? k : -1, blow: run_ ? 1.6 + (k >> 1) % 2 : 0, aim, lean: aim > -1 ? .1 : 0, look: aim > -1 ? .08 : 0, nod: run_ ? (k >> 1) % 2 * .07 : 0 }), run_ ? k : aim > -.1 ? 7 : k); }
  else if (is(HIT, SNAP)) { const i = clamp(k - 17, 0, 2), long = 178 - [1, 6, 14][i], lean = [.12, .18, .24][i]; man(MEETS - (4 + long) * S, (b) => knight(b, { step: i % 2, blow: 3, aim: .02 - lean, lean, look: .1, nod: .12, held: { long, bend: [7, 20, 34][i] } }), 60 + i); }
  else if (is(SNAP, 2.7)) { const i = k - 20, x = [1402, 1366, 1334, 1316][i] ?? 1310, lean = [-.2, -.34, -.24, -.08][i] ?? 0, sees = i > 4; man(x, (b) => knight(b, { step: i < 3 ? 1 : -1, blow: i < 4 ? 2 : 0, rear: [-.10, -.17, -.08][i] ?? 0, aim: -.12 - lean, lean, look: sees ? .34 : -.05, nod: [-.2, -.25, -.1][i] ?? .05, held: { stump: true } }), 64 + min(i, 5)); }
  else { const away = u > 3.36; steed(away ? keys(h, [[3.4, 1290], [3.9, 1250]]) : 1310, { step: away && u < 3.86 ? k : -1, nod: .1 }, away ? -1 : 1, away && u < 3.86 ? k : 8);
    const [x, f, n] = u < 2.86 ? [1310, swings, 1] : u < 3.06 ? [1314, slides, 2] : u < 3.16 ? [1392, (b) => stands(b), 3] : u < 3.26 ? [1422, (b) => stands(b, 1), 4] : u < 3.46 ? [1444, (b) => stands(b), 5] : u < 3.66 ? [1451, lowers, 6] : [1455, (b) => kneels(b, { hands: u < 3.86 ? -16 : 0, look: u < 3.86 ? .1 : -.25 }), u < 3.86 ? 7 : 9]; man(x, f, 70 + n); }
}

const drawn = new OffscreenCanvas(W, H), facts = new OffscreenCanvas(W, H), G = drawn.getContext("2d", { willReadFrequently: true }), F = facts.getContext("2d", { willReadFrequently: true }), live = {};
stage.draw((t) => {
  const i = shotAt(t), s = SHOTS[i], u = t - s.from, [x, y, w] = keys(u, s.eye), h = w * H / W, k = W / w, p = plate(i, ...holds(i));
  for (const [g, c] of [[G], [F, "#000"]]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); if (c) { g.fillStyle = c; g.fillRect(0, 0, W, H); } g.setTransform(k, 0, 0, k, W / 2 - x * k, H / 2 - y * k); }
  let on = 0; stage.says(["Herein: API docs, illuminated. GET /foes/{id}", "id string, required", "", "", "", "Herein", "Herein. Last updated:"][i] || "Answer", () => { on = 1; });
  writing(G, F, t, [x - w / 2, y - h / 2, x + w / 2, y + h / 2]); figures(G, F, t, i);
  live.c ??= texture(W, H); live.d ??= texture(W, H); load(live.c, drawn); load(live.d, facts); live.keep ??= {}; const reach = max(1.6, 2.2 / k); relief(live.d, W, H, reach * k, live.keep);
  live.seen ??= texture(W, H, gl.RGBA16F); live.spill ??= texture(480, 270, gl.RGBA16F); live.near ??= {}; live.far ??= {}; run(LIGHT, live.seen, W, H, { paint: p.tex.paint, word: p.tex.word, data: p.tex.data, high: p.tex.high, live: live.c, ldata: live.d, lhigh: live.keep.b, view: [x, y, w, h], sheet: p.sheet, pool: keys(u, s.pool), turn: keys(u, s.turn), words: on, seed: Math.round(t * stage.fps) % 977, blaze: s.blaze ? keys(u, s.blaze) : 1, px: w / W, span: s.span ?? 1.25, dim: s.dim, lreach: reach, sreach: p.sreach });
  run(SPILL, live.spill, 480, 270, { from: live.seen }); const near = relief(live.spill, 480, 270, 5, live.near), far = relief(near, 480, 270, 16, live.far); run(LENS, null, W, H, { from: live.seen, spill: near, wide: far, seed: Math.round(t * stage.fps) % 977 });
  const dot = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || gl.getError() || dot[0] + dot[1] + dot[2] < 3) throw new Error("the graphics card gave an empty frame");
});
