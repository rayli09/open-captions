const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, tan, PI, atan2 } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, step = (a, b, x) => soft((x - a) / (b - a));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647, hash = (n) => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - floor(x); };
const wave = (t, n) => sin(t + hash(n) * 9) * .6 + sin(t * 1.73 + hash(n + 5) * 9) * .4;

// ---------------------------------------------------------------- the report, in centimetres on an A5 sheet, x to the right, z down the page

// Every number on it can be checked: 58 + 41 + 72 + 43 = 214, and 240 - 214 = 26. At the start it says 117, and the jam is missing.
const FACE = "Palatino", SHEET = [10.5, 7.4], EACH = .062, BARS = [["Egg", 58], ["Ham", 41], ["Brie", 72], ["Jam", 43]];
const TOTAL = BARS.reduce((s, [, n]) => s + n, 0); if (TOTAL !== 214 || 240 - TOTAL !== 26) throw new Error("the report does not add up");
const pen = new OffscreenCanvas(8, 8).getContext("2d");
const wide = (text, size) => { pen.font = `bold 200px ${FACE}`; return pen.measureText(text).width / 200 * size; };
const PARTS = [];                                                                       // every piece of ink: { text, x, z (the middle), size, when: "both" | "old" | "new", word }
function set(text, x, z, size, when = "both", { word, right, middle, whole } = {}) {
  const from = right ? x - wide(text, size) : middle ? x - wide(text, size) / 2 : x;
  (whole ? [text] : [...text]).forEach((c, i) => { if (c !== " ") PARTS.push({ text: c, size, x: from + wide(whole ? "" : text.slice(0, i), size), z, when, word: word ?? text, i }); });
}
const LEFT = -9.35, NUMBERS = 1.15, BODY = 1.2, ROWS = [1.15, 3.15, 5.15], COLUMN = (i) => 3.55 + 1.9 * i, BASE = 4.25, WIDTH = 1.25;
set("Staff picnic", LEFT - .1, -4.35, 2.55);
set("It was a lovely", LEFT, -2.25, BODY); set("day", LEFT + wide("It was a lovely ", BODY), -2.25, BODY, "new"); set(".", LEFT + wide("It was a lovely day", BODY), -2.25, BODY, "late");
set("Made", LEFT, ROWS[0], BODY); set("240", NUMBERS, ROWS[0], BODY, "both", { right: 1 });
set("Eaten by staff", LEFT, ROWS[1], BODY); set("117", NUMBERS, ROWS[1], BODY, "old", { right: 1 }); set("214", NUMBERS, ROWS[1], BODY, "new", { right: 1 });
set("Stolen", LEFT, ROWS[2], BODY, "both", { whole: 1 }); set("by ants", LEFT + wide("Stolen ", BODY), ROWS[2], BODY); set("?", NUMBERS, ROWS[2], BODY, "old", { right: 1 }); set("26", NUMBERS, ROWS[2], BODY, "new", { right: 1 });
set("Tested", LEFT + (wide("Stolen", BODY) - wide("Tested", BODY)) / 2, ROWS[2], BODY, "last", { whole: 1 });
BARS.forEach(([name, n], i) => { const when = name === "Jam" ? "new" : "both"; set(name, COLUMN(i), 5.15, .86, "both", { middle: 1 }); set(String(n), COLUMN(i), BASE - n * EACH - .22, .92, when, { middle: 1 }); });

// Each letter once, as distances from its edge, so that it can be cut out with a rim of paper and stays sharp however near one goes.
const K = 220, PAD = .15, ATLAS = [2048, 4096], glyphs = {}, atlas = new Float32Array(ATLAS[0] * ATLAS[1]).fill(1); let ax = 0, ay = 0, row = 0;
function line(f, n, v, z, d) { let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } }
function cut(text, size) {
  const name = text + "|" + size; if (glyphs[name]) return glyphs[name];
  pen.font = `bold 200px ${FACE}`; const m = pen.measureText(text), k = size / 200, l = m.actualBoundingBoxLeft * k + PAD, r = m.actualBoundingBoxRight * k + PAD, a = m.actualBoundingBoxAscent * k + PAD, b = m.actualBoundingBoxDescent * k + PAD;
  const w = Math.ceil((l + r) * K), h = Math.ceil((a + b) * K), c = new OffscreenCanvas(w, h), g = c.getContext("2d"); g.font = `bold ${size * K}px ${FACE}`; g.fillText(text, l * K, a * K);
  const p = g.getImageData(0, 0, w, h).data, n = max(w, h) + 2, v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n), f = new Float64Array(n);
  const reach = (sign) => { const o = new Float64Array(w * h); for (let i = 0; i < w * h; i++) { const q = p[i * 4 + 3] / 255, s = sign ? q : 1 - q; o[i] = s >= 1 ? 0 : s <= 0 ? 1e9 : max(0, .5 - (s - .5) - .5) ** 2 + (1 - s) ** 2 * .5; } for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = o[y * w + x]; line(f, h, v, z, d); for (let y = 0; y < h; y++) o[y * w + x] = d[y]; } for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = o[y * w + x]; line(f, w, v, z, d); for (let x = 0; x < w; x++) o[y * w + x] = d[x]; } return o; };
  const out = reach(1), in_ = reach(0); if (ax + w > ATLAS[0]) { ax = 0; ay += row; row = 0; } if (ay + h > ATLAS[1]) throw new Error("the letters need more room");
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) atlas[(ay + y) * ATLAS[0] + ax + x] = (sqrt(out[y * w + x]) - sqrt(in_[y * w + x])) / K;
  const made = { uv: [ax / ATLAS[0], ay / ATLAS[1], w / ATLAS[0], h / ATLAS[1]], w: w / K, h: h / K, dx: (r - l) / 2, dz: (b - a) / 2 }; ax += w + 2; row = max(row, h + 2); return glyphs[name] = made;
}
for (const p of PARTS) { p.glyph = cut(p.text, p.size); p.x += p.glyph.dx; p.z += p.glyph.dz; }
const bars = BARS.map(([name, n], i) => ({ bar: 1, n, name, x: COLUMN(i), z: BASE - n * EACH / 2, when: name === "Jam" ? "new" : "both", glyph: { uv: [0, 0, 0, 0], w: WIDTH + 2 * PAD, h: n * EACH + 2 * PAD } }));

// ---------------------------------------------------------------- shapes, once: a distance, and a skin laid over it

function skin(far, [x0, y0, z0], [x1, y1, z1], h, extra) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, d = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[at(i, j, k)] = far(x0 + i * h, y0 + j * h, z0 + k * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], X = [], T = [], e = h * .5;
  const slope = ([x, y, z]) => unit([far(x + e, y, z) - far(x - e, y, z), far(x, y + e, z) - far(x, y - e, z), far(x, y, z + e) - far(x, y, z - e)]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k), v = [d[o], d[o + 1], d[o + nx], d[o + nx + 1], d[o + nx * ny], d[o + nx * ny + 1], d[o + nx * ny + nx], d[o + nx * ny + nx + 1]];
    let inside = 0; for (const x of v) if (x < 0) inside++; if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const f = v[a] / (v[a] - v[a | b]); sx += (a & 1) + (b === 1 ? f : 0); sy += (a >> 1 & 1) + (b === 2 ? f : 0); sz += (a >> 2) + (b === 4 ? f : 0); n++; }
    let p = [x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h];
    for (let r = 0; r < 2; r++) p = add(p, slope(p), -clamp(far(...p), -h, h));
    id[o] = P.length / 3; P.push(...p); N.push(...slope(p)); X.push(...(extra ? extra(p) : [0, 0, 0, 0]));
  }
  const quad = (a, b, c, e, turn) => { if (min(a, b, c, e) < 0) return; turn ? T.push(a, c, b, b, c, e) : T.push(a, b, c, b, e, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = at(i, j, k), s = d[o] < 0;
    if (s !== d[o + 1] < 0) quad(id[o - nx - nx * ny], id[o - nx * ny], id[o - nx], id[o], !s);
    if (s !== d[o + nx] < 0) quad(id[o - 1 - nx * ny], id[o - 1], id[o - nx * ny], id[o], !s);
    if (s !== d[o + nx * ny] < 0) quad(id[o - 1 - nx], id[o - nx], id[o - 1], id[o], !s);
  }
  return { P, N, X, T };
}
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const egg = (x, y, z, a, b, c) => { const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-6 ? -min(a, b, c) : k0 * (k0 - 1) / k1; };
const rod = (x, y, z, x0, x1, r) => hypot(x - clamp(x, x0, x1), y, z) - r;
// An ant is a little over 1 long. Head and gaster are measured from the joint they turn in, the middle from its centre.
const EYE = [.115, .032, .088];
const head = (x, y, z) => { const s = abs(z); let d = join(egg(x - .12, y, z, .115, .076, .098), egg(x - .07, y + .002, s - .045, .072, .064, .060), .05); d = join(d, egg(x - .205, y + .018, z, .042, .042, .058), .05); d = join(d, rod(x, y, z, -.02, .06, .024), .03); return join(d, egg(x - EYE[0], y - EYE[1], s - EYE[2], .034, .036, .017), .008); };
const middle = (x, y, z) => { let d = join(egg(x - .105, y - .004, z, .085, .066, .068), egg(x - .01, y - .016, z, .085, .060, .055), .035); d = join(d, egg(x + .095, y + .004, z, .072, .057, .046), .03); d = join(d, rod(x, y - .008, z, .17, .21, .020), .03); d = join(d, rod(x, y + .012, z, -.25, -.15, .018), .02); return join(d, egg(x + .200, y - .014, z, .024, .062, .046), .018); };
const gaster = (x, y, z) => { const u = clamp(-x / .47), k = 1 - .22 * step(.55, 1, u); return join(egg(x + .235, (y + .012) / k, z / k, .235, .150, .160) * .9, rod(x, y + .004, z, -.05, .01, .022), .03); };
const eyes = ([x, y, z]) => [step(.012, .002, egg(x - EYE[0], y - EYE[1], abs(z) - EYE[2], .034, .036, .017)), 0, 0, 0];
const crumb = (() => { const r = dice(11), lumps = Array.from({ length: 16 }, () => { const a = r() * TAU, u = r() * 2 - 1, s = sqrt(1 - u * u); return [s * cos(a) * .34, u * .20, s * sin(a) * .26, .05 + .13 * r()]; }), holes = Array.from({ length: 150 }, () => { const a = r() * TAU, u = r() * 2 - 1, s = sqrt(1 - u * u); return [s * cos(a) * .37, u * .28, s * sin(a) * .34, .014 + .060 * r() * r()]; }); return (x, y, z) => { let d = egg(x, y, z, .34, .25, .31); for (const [a, b, c, q] of lumps) d = join(d, hypot(x - a, y - b, z - c) - q, .10); for (const [a, b, c, q] of holes) d = max(d, q - hypot(x - a, y - b, z - c)); return d + .012 * sin(x * 41 + 3 * z) * sin(y * 47) * sin(z * 39 + 2 * x); }; })();
// A limb: a round stick from u = 0 to 1; its ends are half balls.
function stick(rings, round, caps) {
  const P = [], N = [], X = [], T = [], rows = []; for (let i = caps; i > 0; i--) { const a = i / caps * PI / 2; rows.push([0, cos(a), -sin(a)]); } for (let i = 0; i <= rings; i++) rows.push([i / rings, 1, 0]); for (let i = 1; i <= caps; i++) { const a = i / caps * PI / 2; rows.push([1, cos(a), sin(a)]); }
  rows.forEach(([u, r, o], j) => { for (let i = 0; i <= round; i++) { const a = i / round * TAU; P.push(u, cos(a), sin(a)); N.push(0, 0, 0); X.push(r, o, 0, 0); if (j < rows.length - 1 && i < round) { const q = j * (round + 1) + i; T.push(q, q + 1, q + round + 1, q + 1, q + round + 2, q + round + 1); } } });
  return { P, N, X, T };
}
// A flake of paper: the same leaf several times, close together, which gives it an edge. x.y says which layer, 1 on top.
function flake(n, layers) { const P = [], N = [], X = [], T = []; for (let l = 0; l < layers; l++) for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const o = l * (n + 1) ** 2 + j * (n + 1) + i; P.push(i / n, 0, j / n); N.push(0, 1, 0); X.push(0, l / (layers - 1), 0, 0); if (i < n && j < n) T.push(o, o + 1, o + n + 1, o + 1, o + n + 2, o + n + 1); } return { P, N, X, T }; }
const THICK = .035, curl = (x, z) => 1.0 * Math.pow(clamp((-x - z - 14.6) / 3.3), 2);
function sheet() {
  const P = [], N = [], X = [], T = [], nx = 84, nz = 60, [a, b] = SHEET, y = (x, z) => THICK + curl(x, z);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = mix(-a, a, i / nx), z = mix(-b, b, j / nz), e = .05, o = j * (nx + 1) + i; P.push(x, y(x, z), z); N.push(...unit([y(x - e, z) - y(x + e, z), 2 * e, y(x, z - e) - y(x, z + e)])); X.push(0, 0, 0, 0); if (i < nx && j < nz) T.push(o, o + 1, o + nx + 1, o + 1, o + nx + 2, o + nx + 1); }
  const edge = (n, at, out) => { for (let i = 0; i <= n; i++) { const [x, z] = at(i / n), o = P.length / 3; P.push(x, y(x, z), z, x, curl(x, z), z); N.push(...out, ...out); X.push(1, 0, 0, 0, 1, 0, 0, 0); if (i < n) T.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } };
  edge(nx, (u) => [mix(-a, a, u), b], [0, 0, 1]); edge(nx, (u) => [mix(-a, a, u), -b], [0, 0, -1]); edge(nz, (u) => [a, mix(-b, b, u)], [1, 0, 0]); edge(nz, (u) => [-a, mix(-b, b, u)], [-1, 0, 0]);
  return { P, N, X, T };
}
// How high the ground is under a foot: the desk, or the sheet on it.
const ground = (x, z) => THICK * step(.10, -.04, max(abs(x) - SHEET[0], abs(z) - SHEET[1]));

// ---------------------------------------------------------------- how an ant walks

// A way is a table, 60 rows a second, made once: where it is, where it looks, and how far it has walked (turning counts too). Its feet follow
// from that alone: a foot stands where the body was in the middle of the step, and swings on to where the body will be. Three stand while three swing.
const RATE = 60, STRIDE = .50, STAND = .58, SIZE = .60;
class Way {
  constructor(goal, from, to, more = {}) { Object.assign(this, { goal, from, to, seed: 1, big: 1, loose: () => 0 }, more); this.n = Math.ceil((to - from) * RATE) + 1; this.x = new Float32Array(this.n); this.z = new Float32Array(this.n); this.h = new Float32Array(this.n); this.w = new Float32Array(this.n); }
  // Ahead of the tables: a goal gives [x, z, how], how being nothing (it looks where it goes), "back" (it goes backwards) or an angle.
  read(a, t) { const f = clamp((t - this.from) * RATE, 0, this.n - 1.001), i = floor(f), p = f - i; return a[i] + (a[i + 1] - a[i]) * p; }
  at(t) { return [this.read(this.x, t), this.read(this.z, t), this.read(this.h, t), this.read(this.w, t)]; }
  pace(t) { return (this.read(this.w, t + .03) - this.read(this.w, t - .03)) / .06; }
  when(w) { const a = this.w; let lo = 0, hi = this.n - 1; if (w <= a[0]) return 0; if (w >= a[hi]) return hi - .001; while (hi - lo > 1) { const m = (lo + hi) >> 1; a[m] <= w ? lo = m : hi = m; } return lo + (w - a[lo]) / (a[hi] - a[lo] || 1); }
  was(w) { const f = this.when(w), i = floor(f), p = f - i; return [mix(this.x[i], this.x[i + 1], p), mix(this.z[i], this.z[i + 1], p), mix(this.h[i], this.h[i + 1], p)]; }
}
const near = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d; };
// All ways of a scene at once: each keeps to its goal, but gives way to the others where it is free to.
function settle(ways) {
  const n = ways[0].n, m = ways.length, dx = new Float64Array(m), dz = new Float64Array(m), hows = ways.map(() => new Array(n)), R = .52;
  for (let k = 0; k < n; k++) {
    const t = ways[0].from + k / RATE, X = [], Z = [], L = [];
    ways.forEach((w, i) => { const g = w.goal(t); L.push(w.loose(t)); const l = L[i]; dx[i] *= .955 * min(1, l * 4); dz[i] *= .955 * min(1, l * 4); X.push(g[0] + dx[i]); Z.push(g[1] + dz[i]); hows[i][k] = g[2]; });
    const grid = new Map(); for (let i = 0; i < m; i++) { const key = floor(X[i] / R) * 1000 + floor(Z[i] / R); (grid.get(key) ?? grid.set(key, []).get(key)).push(i); }
    for (let i = 0; i < m; i++) if (L[i] > 0) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const j of grid.get((floor(X[i] / R) + a) * 1000 + floor(Z[i] / R) + b) ?? []) if (j !== i && ways[j].body !== 0) { const ex = X[i] - X[j], ez = Z[i] - Z[j], e = hypot(ex, ez) + 1e-6; if (e < R) { const f = (R - e) * .16 * L[i]; dx[i] += (ex / e - ez / e * .5) * f; dz[i] += (ez / e + ex / e * .5) * f; } }
    for (let i = 0; i < m; i++) { ways[i].x[k] = X[i]; ways[i].z[k] = Z[i]; }
  }
  ways.forEach((w, i) => {
    let last = null; for (let k = 0; k < n; k++) { const how = hows[i][k]; let h = last; if (typeof how === "number") h = how; else { const a = max(0, k - 2), b = min(n - 1, k + 2), ex = w.x[b] - w.x[a], ez = w.z[b] - w.z[a]; if (hypot(ex, ez) > .012) h = atan2(ez, ex) + (how === "back" ? PI : 0); } if (h !== null) { if (last === null) for (let q = 0; q < k; q++) w.h[q] = h; h = last === null ? h : near(last, h); w.h[k] = h; last = h; } }
    for (const dir of [1, -1]) { let s = w.h[dir > 0 ? 0 : n - 1]; for (let k = dir > 0 ? 0 : n - 1; k >= 0 && k < n; k += dir) w.h[k] = s += (w.h[k] - s) * (w.stiff ?? .20); }
    for (let k = 1; k < n; k++) w.w[k] = w.w[k - 1] + hypot(w.x[k] - w.x[k - 1], w.z[k] - w.z[k - 1]) + .16 * abs(w.h[k] - w.h[k - 1]);
  });
  return ways;
}
// A smooth way from a place and a direction to another.
function curve(p, a, q, b, pull = .42) {
  const d = hypot(q[0] - p[0], q[1] - p[1]) * pull, c1 = [p[0] + cos(a) * d, p[1] + sin(a) * d], c2 = [q[0] - cos(b) * d, q[1] - sin(b) * d], N = 48, S = [0], at = (u) => { const v = 1 - u, A = v * v * v, B = 3 * v * v * u, C = 3 * v * u * u, D = u * u * u; return [A * p[0] + B * c1[0] + C * c2[0] + D * q[0], A * p[1] + B * c1[1] + C * c2[1] + D * q[1]]; };
  let o = p; for (let i = 1; i <= N; i++) { const n = at(i / N); S.push(S[i - 1] + hypot(n[0] - o[0], n[1] - o[1])); o = n; }
  return { long: S[N], at: (s) => { s = clamp(s, 0, S[N]); let i = 1; while (i < N && S[i] < s) i++; return at((i - 1 + (s - S[i - 1]) / (S[i] - S[i - 1] || 1)) / N); } };
}

// The legs: where each is fixed, where its foot rests, how long thigh and shin are.
const LEGS = [[.115, .30, .37, .25, .25], [.015, .47, .00, .28, .29], [-.075, .42, -.43, .33, .37]].flatMap(([x, side, ahead, thigh, shin], i) => [-1, 1].map((s) => ({ root: [x, -.045, s * .040], hip: [x + [.035, 0, -.03][i], -.085, s * .085], rest: [ahead, s * side], thigh, shin, off: (i + (s > 0 ? 1 : 0)) % 2 * .5 + i * .03, s, i })));
const TUFTS = (() => { const r = dice(5), out = []; const put = (far, part, n, box, long) => { let c = 0; while (c < n) { let p = [0, 1, 2].map((a) => box[a][0] + r() * (box[a][1] - box[a][0])); const g = (q) => unit([0, 1, 2].map((a) => { const u = [...q], v = [...q]; u[a] += .004; v[a] -= .004; return far(...u) - far(...v); })); for (let i = 0; i < 4; i++) p = add(p, g(p), -far(...p)); const m = g(p); if (m[1] < -.3) continue; out.push({ part, p, way: unit(add(add(m, [-.75, .1, 0]), [r() - .5, r() - .5, r() - .5], .5)), long: long * (.55 + .8 * r()) }); c++; } }; put(gaster, 2, 150, [[-.47, -.03], [-.1, .16], [-.17, .17]], .062); put(middle, 1, 46, [[-.15, .18], [-.02, .08], [-.06, .06]], .055); put(head, 0, 50, [[.02, .24], [-.05, .08], [-.1, .1]], .045); return out; })();
// One ant at one moment, as sticks and three solid parts. `hold`: { up: how far it reaches up with its jaws, wide: jaws open }.
function draw(way, t, out, fine) {
  const [x, z, h, w] = way.at(t), k = SIZE * way.big, id = way.seed, pace = way.pace(t), go = step(.25, 1.6, pace), beat = w / STRIDE, hold = way.hold?.(t) ?? {}, up = hold.up ?? 0;
  const F = [cos(h), 0, sin(h)], S = [-sin(h), 0, cos(h)], sway = go * .035 * sin(TAU * beat), lift = ground(x, z) + k * (.205 + go * .008 * sin(TAU * beat * 2) + .006 * wave(t * 2.1, id) + (hold.crouch ?? 0));
  const nod = .03 * wave(t * 1.7, id + 2) - (hold.lean ?? 0), f = unit(add(add(F, [0, 1, 0], nod), S, sway)), s = unit(add(S, F, -sway)), u = cross(s, f), c = [x, lift, z];
  const place = ([a, b, d], o = c, A = f, B = u, C = s) => [o[0] + k * (A[0] * a + B[0] * b + C[0] * d), o[1] + k * (A[1] * a + B[1] * b + C[1] * d), o[2] + k * (A[2] * a + B[2] * b + C[2] * d)];
  const limb = (a, ra, b, rb, kind, bow = [0, 0, 0]) => out.sticks.push(a[0], a[1], a[2], ra * k, b[0], b[1], b[2], rb * k, bow[0], bow[1], bow[2], kind + hash(id) * .9);
  // The three parts. The head looks about; the gaster hangs a little and swings against the step.
  const look = .22 * wave(t * 2.3, id + 7) * (1 - .8 * up) + (hold.look ?? 0), tip = .12 * wave(t * 1.9, id + 9) * (1 - up) + .55 * up - .10 + (hold.dip ?? 0);
  const hf = unit(add(add(f, s, look), u, tip)), hs = unit(cross(hf, u)), hu = cross(hs, hf), neck = place([.205, .012, 0]);
  const sag = -.10 + .05 * wave(t * 1.3, id + 4) + (hold.sag ?? 0), gf = unit(add(add(f, u, sag), s, .05 * go * sin(TAU * beat + 1) + .05 * wave(t, id + 1))), gs = unit(cross(gf, u)), gu = cross(gs, gf), stalk = place([-.245, -.004, 0]);
  for (const [part, o, A, B] of [[0, neck, hf, hu], [1, c, f, u], [2, stalk, gf, gu]]) out.parts[part].push(o[0], o[1], o[2], k, A[0], A[1], A[2], hash(id), B[0], B[1], B[2], 0);
  // Legs.
  for (const L of LEGS) {
    const phase = beat + L.off, n = floor(phase), p = phase - n, foot = (m) => { const [a, b, g] = way.was((m + STAND / 2 - L.off) * STRIDE), q = k * (1 + .07 * wave(m * 3.3, id + L.i * 3 + L.s)); return [a + (cos(g) * L.rest[0] - sin(g) * L.rest[1]) * q, b + (sin(g) * L.rest[0] + cos(g) * L.rest[1]) * q]; };
    let g = foot(n), high = 0; if (p > STAND) { const q = (p - STAND) / (1 - STAND), e = soft(q); g = mix(g, foot(n + 1), e); high = sin(PI * q) * .085 * k * go; }
    if (L.i === 0 && hold.arms) { const a = place([.40, .05 + .04 * sin(t * 9 + L.s), L.s * .10]); g = mix(g, [a[0], a[2]], hold.arms); high = mix(high, a[1], hold.arms); }
    const tip_ = [g[0], ground(g[0], g[1]) + high + .004, g[1]], root = place(L.root), hip = place(L.hip), away = unit([hip[0] - tip_[0], 0, hip[2] - tip_[2]]), ankle = add(add(tip_, away, .10 * k), [0, 1, 0], .055 * k);
    let d = sub(ankle, hip), far = hypot(...d); const a = L.thigh * k, b = L.shin * k, most = (a + b) * .985; const e = unit(d); far = min(far, most); const m = (a * a - b * b + far * far) / (2 * far), v = sqrt(max(0, a * a - m * m)), side = unit(add(sub([0, 1, 0], [e[0] * e[1], e[1] * e[1], e[2] * e[1]]), away, -.25)), pole = unit(sub(side, [e[0] * dot(side, e), e[1] * dot(side, e), e[2] * dot(side, e)]));
    const knee = add(add(hip, e, m), pole, v), end = add(hip, e, far);
    limb(root, .030, hip, .021, 0); limb(hip, .019, knee, .0145, 1); limb(knee, .0125, end, .0135, 2, [-away[0] * .012 * k, .01 * k, -away[2] * .012 * k]); limb(end, .0085, tip_, .0055, 3, [0, -.012 * k, 0]);
    if (fine) for (let q = 0; q < 15; q++) { const j = q % 2, r = (q + .7) / 15.5, o = j ? mix(knee, end, r) : mix(hip, knee, r), ax_ = unit(j ? sub(end, knee) : sub(knee, hip)), th = q * 2.4 + L.i, p1 = unit(cross(ax_, [.3, 1, .2])), p2 = cross(ax_, p1), n_ = add([p1[0] * cos(th), p1[1] * cos(th), p1[2] * cos(th)], p2, sin(th)); limb(add(o, n_, .010 * k), .0011, add(add(o, n_, .034 * k), ax_, .026 * k), .0003, 7); }
  }
  // Antennae: a long first joint, an elbow, and ten beads that never rest. Each tip draws its own loops and taps the ground.
  const say = hold.touch ?? 0; for (const q of [-1, 1]) {
    const b = place([.195, .042, q * .036], neck, hf, hu, hs), a1 = wave(t * 6.1, id + q * 3 + 20), a2 = wave(t * 7.7, id + q * 5 + 30), a3 = wave(t * 4.3, id + q * 7 + 40);
    const elbow = place([.27 + .035 * a3 + .03 * say, .155 + .03 * a2 - .115 * up, q * (.165 + .035 * a1)], neck, hf, hu, hs); let end = place([.50 + .07 * a1 + .06 * say, .02 + .075 * a2 + .06 * say, q * (.17 + .10 * a3 - .10 * say)], neck, hf, hu, hs);
    end[1] = max(end[1], ground(end[0], end[2]) + .012);
    limb(b, .010, elbow, .0125, 4, [0, -.006, 0]); limb(elbow, .0095, end, .0125, 5, add([0, .035 * k * (1 - up), 0], hs, q * .012 * k));
  }
  // Jaws.
  const open = .5 + .3 * wave(t * 1.1, id + 60) * (1 - up) - .25 * up + (hold.wide ?? 0); for (const q of [-1, 1]) limb(place([.205, -.026, q * .042], neck, hf, hu, hs), .022, place([.292, -.030, q * (.008 + .05 * open)], neck, hf, hu, hs), .008, 6, [hs[0] * q * .022 * k, hs[1] * q * .022 * k, hs[2] * q * .022 * k]);
  if (fine) for (const h_ of TUFTS) { const [o, A, B, C] = [[neck, hf, hu, hs], [c, f, u, s], [stalk, gf, gu, gs]][h_.part], p = place(h_.p, o, A, B, C); limb(p, .0010, place(add(h_.p, h_.way, h_.long), o, A, B, C), .0003, 7, [0, .006 * k, 0]); }
}
// A piece of ink: lying in its place, or held. right and up are its axes; low is how far it is off the paper.
function lay(p, out, c, right, up, low, bow = 0) { const g = p.glyph; out.flakes.push(c[0], c[1], c[2], low, right[0], right[1], right[2], p.bar ? 1 : 0, up[0], up[1], up[2], bow, ...g.uv, g.w, g.h, p.seed ?? 0, 0); }
const flat = (p, out) => lay(p, out, [p.x, THICK + .0016, p.z], [1, 0, 0], [0, 1, 0], 0);
// Held over the head of an ant that looks towards h. turn: how the piece lies to it. much: 0 in its place, 1 held.
function held(p, out, way, t, turn, much, { slot = p, ahead = .235, high = .285, tilt = .22 } = {}) {
  const [x, z, h, w] = way.at(t), id = way.seed, k = way.big, beat = w / STRIDE * TAU, go = step(.2, 1.5, way.pace(t)), e = soft(much);
  const calm = 1 / max(1, p.glyph.w / 1.3), nose = calm * (tilt + .05 * wave(t * 2.7, id + 80) + go * .04 * sin(beat * 2)) * e + calm * calm * .3 * sin(PI * clamp(much)), roll = (.07 * wave(t * 2.2, id + 81) + go * .05 * sin(beat)) * e, a = near(0, h) + turn;
  const F = [cos(h) * cos(nose), sin(nose), sin(h) * cos(nose)], S = unit([-sin(h), roll, cos(h)]), up = unit(cross(S, F)), T = turn + e * .05 * wave(t * 1.4, id + 82), R = unit([F[0] * cos(T) + S[0] * sin(T), F[1] * cos(T) + S[1] * sin(T), F[2] * cos(T) + S[2] * sin(T)]);
  const hold = [x + cos(h) * ahead * k, ground(x, z) + high * k + go * .006 * sin(beat * 2), z + sin(h) * ahead * k], c = e >= 1 ? hold : mix([slot.x, THICK + .0016, slot.z], hold, e); if (e < 1) c[1] = mix(THICK + .0016, hold[1], soft(much * 1.2)) + .02 * sin(PI * e);
  const q = e >= 1 ? R : unit(mix([1, 0, 0], R, e)), n = e >= 1 ? up : unit(mix([0, 1, 0], up, e)), m = unit(sub(n, [q[0] * dot(q, n), q[1] * dot(q, n), q[2] * dot(q, n)]));
  lay(p, out, c, q, m, e, (.10 + .10 * hash(id + 3)) * e);
}

// ---------------------------------------------------------------- the scenes

const DESK = [.006, .200, .060];
const NEAR = 0, WIDE = 3.0, LIFT = 7.5, TALK = 9.5, SORT = 12.0, BACK = 15.4, EDIT = 22.5, END = stage.duration;
const STOP = 21.5, INK = "#12131a";
const SAYS = [
  { at: 0, till: WIDE, x: 96, y: 846, size: 104, colour: INK, name: "#08713a", rows: ["Umpteen small agents", "that finish your report."] },
  { at: WIDE + .1, till: 5.5, x: 84, y: 800, rows: ["58 + 41 + 72", "is not 117."] },
  { at: 5.6, till: LIFT, x: 84, y: 800, rows: ["They take", "it apart."] },
  { at: LIFT + .3, till: TALK, x: 96, y: 960, colour: INK, rows: ["Brie takes eleven."] },
  { at: TALK + .3, till: SORT, x: 96, y: 960, rows: ["They talk it over."] },
  { at: SORT + .5, till: BACK, x: 72, y: 880, rows: ["They sort", "it out."] },
  { at: BACK + .2, till: 17.6, x: 84, y: 880, rows: ["They put", "it back."] },
  { at: 20.4, till: STOP, x: 84, y: 880, rows: ["Done"] },
  { at: STOP, till: EDIT, hard: 1, x: 84, y: 880, rows: ["Done."] },
  { at: EDIT + 3, till: 99, x: 96, y: 890, size: 104, rows: ["Umpteen"] },
  { at: EDIT + 3.5, till: 99, x: 100, y: 975, size: 60, rows: ["One crumb a page."] },
];
const pick = (f) => PARTS.filter(f), find = (word, i = 0) => PARTS.filter((p) => p.word === word)[i], old = (p) => p.when === "both" || p.when === "old", done = (p) => p.when === "both" || p.when === "new";
PARTS.concat(bars).forEach((p, i) => { p.id = i; p.seed = hash(i + 3); });
const still = [0, 0, 0];

// From above: the report and what stands on it. Used for the coming and for the bringing back, so that before and after lie in the same place.
const DESKTOP = { eye: [0, 33, 21], to: [0, 0, .7], wide: 45 };
const window_ = [-1.2, -.5, -.22, 13.5];

// ---- near: one ant reads the last line
const nearWays = (() => { const row = ROWS[2] - .30, a = find("by ants", 2).x;
  const g = (t) => [mix(a + .2, a + 2.9, .30 * soft(t / .9) + .70 * soft((t - 1.5) / 1.1)), row + .10 * sin(t * 1.3) + .12, "" ];
  const second = curve([a + 9.4, row - 3.2], PI - .2, [a + 4.05, row + .02], PI - .1), comes = (t) => second.long - 3.4 * max(0, 2.5 - t) ;
  return settle([new Way((t) => t < .05 ? [...g(t).slice(0, 2), .06] : g(t), -.3, WIDE + .3, { seed: 3.3, big: 1.1, hold: (t) => ({ touch: soft((t - 2.2) / .3) }) }), new Way((t) => second.at(comes(t)), -.3, WIDE + .3, { seed: 5.4, hold: (t) => ({ touch: soft((t - 2.2) / .3) }) })]); })();

// ---- wide: they come along one trail, and leave with it
function comeAndGo() {
  const r = dice(77), ways = [], loads = [], T0 = WIDE - .5, T1 = LIFT + .4, items = pick(old);
  const exits = [(x, z) => [[mix(x, -3, .5), -14.5], -PI / 2], (x, z) => [[mix(x, -2, .5), 14], PI / 2], (x, z) => [[19, mix(z, -1.5, .6)], 0]];
  items.forEach((p) => {
    const gate = [16.5 + r(), 6.6 + r() * .5], turn = [10.3 + r() * .5, 5.2 + r() * .8], side = r() * TAU, ha = atan2(p.z - turn[1], p.x - turn[0]) + (r() - .5) * 1.6, target = [p.x - cos(ha) * .235, p.z - sin(ha) * .235];
    const c1 = curve(gate, PI + .1, turn, PI + .15), c2 = curve(turn, PI + .15, target, ha), v = 6.6 + 1.2 * r(), arrive = 2.75 + (c2.long / 6.6) + 1.25 * r(), stop = arrive + .28 + .3 * r();
    const cost = exits.map((f, i) => { const [q] = f(p.x, p.z); return hypot(q[0] - p.x, q[1] - p.z) + (i === 0 && p.z > -1 ? 5 : 0) + (i === 2 && p.x < 0 ? 6 : 0) + 2 * r(); }), [to, dir] = exits[cost.indexOf(min(...cost))](p.x, p.z), c3 = curve(target, ha, to, dir, .5), u = 5.4 + r() * 1.2;
    const total = c1.long + c2.long;
    ways.push(new Way((t) => { if (t < arrive) { const left = (arrive - t) * v, e = left < .8 ? left * left / 1.6 + left * .5 : left - .8 + .9, s = total - min(e, left); return s < c1.long ? c1.at(s) : c2.at(s - c1.long); } if (t < stop) return [...target, ha]; const q = t - stop; return c3.at(q < .5 ? u * q * q : u * (q - .25)); }, T0, T1, { seed: r() * 50, big: .92 + .2 * r(), loose: (t) => soft((arrive - .25 - t) * 5) + soft((t - stop - .2) * 4), hold: (t) => ({ up: soft((t - stop + .1) / .25), dip: t < stop ? -.2 * step(arrive - .1, arrive + .1, t) : 0 }) }));
    loads.push({ p, way: ways[ways.length - 1], at: stop - .06, turn: -ha });
  });
  // The three bars that are there, each with as many as it is long.
  const lifts = bars.filter(old).map((b, i) => ({ b, stop: 5.0 + i * .35, crew: [9, 7, 11][i] }));
  lifts.forEach((l) => { const c = curve([l.b.x, l.b.z], PI / 2, [l.b.x + 1, 15.5], PI / 2 - .1); l.lead = new Way((t) => { const q = max(0, t - l.stop - .25); return [...c.at(q < .6 ? 4.6 * q * q / 1.2 : 4.6 * (q - .3)), t < l.stop + .3 ? PI / 2 : undefined]; }, T0, T1);
    settle([l.lead]); crewOf(l).forEach(([along, side], j) => { const gate = [17, 7.2], a0 = [l.b.x + side * .8, l.b.z + along], c1 = curve(gate, PI + .1, a0, PI + (r() - .5)), v = 6.4 + r(), arrive = l.stop - .9 + .6 * r(); ways.push(new Way((t) => { if (t < arrive) return c1.at(c1.long - (arrive - t) * v); const e = soft((t - arrive) / .5), [x, z, h] = l.lead.at(t), A = [cos(h), sin(h)]; const s = side * mix(.8, 1, 0) , q = mix(1, .62, e) * s; return [x + A[0] * along + -A[1] * -q * 1, z + A[1] * along + A[0] * -q, t < l.stop + .35 ? near(PI, PI / 2) * e + (1 - e) * PI : undefined]; }, T0, T1, { seed: r() * 50, big: .95 + .15 * r(), hold: (t) => ({ up: soft((t - l.stop) / .25) }) })); }); });
  // Some only look, run about, and meet.
  for (let i = 0; i < 46; i++) ways.push(rover(r, T0, T1, i));
  settle(ways); return { ways, loads, lifts, lays: (t, out) => { for (const l of loads) t < l.at ? flat(l.p, out) : held(l.p, out, l.way, t, l.turn, (t - l.at) / .28); for (const l of lifts) bar(l, t, out, soft((t - l.stop) / .25)); } };
}
// Where a crew stands under its bar: two files.
function crewOf(l) { const long = l.b.n * EACH, n = l.crew, out = []; for (let i = 0; i < n; i++) { const pair = Math.ceil(n / 2), file = i % 2, k = floor(i / 2), m = file ? n - pair : pair; out.push([(m < 2 ? 0 : mix(-.5, .5, k / (m - 1))) * (long - .35) + (file ? .12 : 0), file ? .85 : -.85]); } return out; }
function bar(l, t, out, e) { const [x, z, h] = l.lead.at(t), dir = l.sign ?? 1, a = h, down = [cos(a) * dir, 0, sin(a) * dir], y = mix(THICK + .0016, ground(x, z) + .30 + .012 * sin(t * 13 + l.b.n), e), right = [down[2], 0, -down[0]], up = unit([.02 * e * sin(t * 5), 1, .02 * e * sin(t * 6.1)]); lay(l.b, out, [x, y, z], unit(sub(right, [up[0] * dot(right, up), up[1] * dot(right, up), up[2] * dot(right, up)])), up, e, .05 * e); }
function rover(r, from_, to, i, box = [15, 9]) {
  const id = r() * 90, x0 = (r() - .35) * box[0] * 1.6, z0 = (r() - .5) * box[1] * 1.6, a0 = r() * TAU, n = Math.ceil((to - from_) * RATE) + 2, P = [[x0, z0]]; let a = a0, x = x0, z = z0; const speed = 3.4 + 2.4 * r();
  for (let k = 1; k < n; k++) { const t = k / RATE; a += (wave(t * 2.6, id) * 3.2 + wave(t * 7, id + 1) * 2) / RATE; if (abs(x) > box[0] || abs(z) > box[1]) a = near(a, atan2(-z, -x)) * .06 + a * .94; const v = speed * step(-.55, -.25, wave(t * 1.9, id + 2)); x += cos(a) * v / RATE; z += sin(a) * v / RATE; P.push([x, z]); }
  return new Way((t) => P[clamp(Math.round((t - from_) * RATE), 0, n - 1)], from_, to, { seed: id, big: .85 + .2 * r(), loose: () => 1 });
}

// ---- near the ground: the longest bar goes by
const carried = (() => {
  const T0 = LIFT - .3, T1 = TALK + .3, r = dice(31), v = 2.2, ways = [], loads = [], b = bars[2], l = { b, crew: 11, sign: -1 };
  l.lead = settle([new Way((t) => [-1.2 + v * (t - LIFT), .25 + .12 * sin(t * 1.4)], T0, T1)])[0];
  crewOf(l).forEach(([along, side], j) => ways.push(new Way((t) => { const [x, z, h] = l.lead.at(t); return [x + cos(h) * along - sin(h) * side * .82, z + sin(h) * along + cos(h) * side * .82]; }, T0, T1, { seed: 2 + j * 3.7, big: 1 + .12 * hash(j), hold: () => ({ up: 1 }) })));
  const walker = (word, x0, z0, v) => pick((p) => p.word === word).forEach((p) => { const base = pick((q) => q.word === word)[0].x; ways.push(new Way((t) => [x0 + (p.x - base) + v * (t - LIFT) - .235 + .06 * sin(t * 2 + p.id), z0 + .10 * sin((t + (p.x - base) / v) * 1.7) + .04 * sin(t * 3 + p.id)], T0, T1, { seed: 9 + p.id * 1.3, big: .95 + .15 * hash(p.id), hold: () => ({ up: 1 }) })); loads.push({ p, way: ways[ways.length - 1], turn: 0 }); });
  walker("Brie", -6.2, .3, v); walker("72", 1.75, .3, v); walker("It was a lovely", -3.4, -3.4, 1.3);
  for (let i = 0; i < 9; i++) ways.push(rover(r, T0, T1, i, [10, 6]));
  settle(ways); return { ways, lays: (t, out) => { for (const q of loads) held(q.p, out, q.way, t, q.turn, 1); bar(l, t, out, 1); } };
})();

// ---- two of them pull at one word
const argued = (() => {
  const T0 = TALK - .3, T1 = SORT + .3, word = find("Stolen"), half = word.glyph.w / 2 - PAD, C = [9.2, 9.6], A = -.10, tug = (t) => { const q = t - TALK; return .20 * sin(q * 3.1) * soft(q * 2) + .05 * sin(q * 7.3) - .55 * soft((q - 1.5) / 1.1) * (q > 1.5 ? 1 : 0); };
  const ends = [-1, 1].map((s) => new Way((t) => [C[0] + cos(A) * (tug(t) + s * (half + .27)), C[1] + sin(A) * (tug(t) + s * (half + .27)), A + (s < 0 ? 0 : PI) + .10 * sin(t * 4 + s)], T0, T1, { seed: s < 0 ? 4.1 : 8.2, big: 1.12, hold: (t) => ({ up: .18, lean: -.10 - .05 * sin(t * 7.3), crouch: -.03, dip: -.18, wide: .3, look: .15 * sin(t * 5 + s) }) }));
  const passer = curve([C[0] + 7, C[1] - 1.9], PI, [C[0] - 7, C[1] - 1.5], PI + .05), comma = find("Made", 0), go = new Way((t) => passer.at((t - T0) * 4.0), T0, T1, { seed: 12, hold: () => ({ up: 1 }) });
  const ways = settle([...ends, go]);
  return { ways, C, lays: (t, out) => { const x = tug(t), c = [C[0] + cos(A) * x, 0, C[1] + sin(A) * x], roll = .07 * sin(t * 5.1) + .03 * sin(t * 8.3), R = unit([cos(A), .06 * sin(t * 6.1), sin(A)]), U = unit(cross(cross(R, unit([0, 1, roll])), R)); lay(word, out, [c[0], ground(...[c[0], c[2]]) + .15 + .02 * sin(t * 9), c[2]], R, U.map((v) => U[1] < 0 ? -v : v), .8, .16); held(comma, out, go, t, PI, 1); } };
})();

// ---- the mill, and out of it the report
const LATER = .5, RINGS = [[2.05, 1], [3.55, 1], [5.35, -1], [6.95, 1], [8.45, -1], [10.3, 1]], MARCH = 4.5, TURN = 2.7, CENTRE = [0, 0];
const mill = (() => {
  const T0 = SORT - .3, T1 = EDIT + .3, r = dice(404), ways = [], loads = [];
  // On each ring: who walks there, sorted, with a place as wide as what they carry.
  const word = (w, when = done) => pick((p) => p.word === w && when(p)), sorted = (a) => a.sort((p, q) => p.text.toLowerCase() < q.text.toLowerCase() ? -1 : 1);
  const teams = [[], word("Staff picnic"), sorted([...word("It was a lovely"), ...word("day"), ...word("Eaten by staff"), ...word("214")]), sorted([...word("Made"), ...word("240"), ...word("Stolen"), ...word("by ants"), ...word("26")]), sorted(BARS.flatMap(([n, v]) => [...word(n), ...word(String(v))])), bars];
  // Where each word gathers before it goes in, and when it stands. From the left the letters are carried forwards, from the right backwards.
  const land = { "Staff picnic": [17.0, 1, 9], "It was a lovely": [17.5, -1, 11], day: [17.5, -1, 11], Made: [17.75, 1, 6], 240: [18.0, 1, 9], "Eaten by staff": [18.25, 1, 10], 214: [18.25, 1, 10], Stolen: [18.75, 1, 7], "by ants": [18.75, 1, 7], 26: [18.75, 1, 7], Egg: [17.0, -1, 7], 58: [18.0, -1, 7], Ham: [17.0, -1, 6.5], 41: [17.75, -1, 6.5], Brie: [17.25, -1, 6], 72: [18.75, -1, 6], Jam: [17.75, -1, 5.5], 43: [19.0, -1, 5.5] };   // the names lie before the bars walk over them
  const wild = (t) => 1 - soft((t - SORT + .15) / 1.3);
  const round = (ring, a, id) => { const [R, dir] = RINGS[ring]; return (t) => { const m = wild(t), q = a + dir * (t - SORT) * TURN / R + m * .5 * wave(t * 1.3, id), k = R + m * 1.5 * wave(t * 1.7, id + 3) + .05 * wave(t * 2.2, id + 5); return [CENTRE[0] + cos(q) * k, CENTRE[1] + sin(q) * k, q + dir * PI / 2]; }; };
  // Leaves the ring where the way in is good and arrives on time.
  const leave = (circle, join, dir, at, clear = 0) => { let best = null; for (let i = 0; i < 90; i++) { const t = 13.6 + LATER + i * .035; if (t > at - .8) break; const [x, z, h] = circle(t), c = curve([x, z], h, join, dir, .45), v = c.long / (at - t), cost = abs(Math.log(v / 3.8)) * 4 + c.long * .05 + (clear ? [.2, .35, .5, .65, .8].reduce((a, u) => { const [x, z] = c.at(c.long * u); return a + max(0, clear - hypot(x, z)); }, 0) : 0); if (!best || cost < best.cost) best = { cost, t, c, v }; } return best; };
  const away = (x, z, h, t, id) => { const to = x > 4 ? [[18, z + 3 * (hash(id) - .5) + 1], 0] : z > 2 ? [[mix(x, -1, .4), 14], PI / 2] : [[mix(x, 0, .3), -15], -PI / 2], c = curve([x, z], h + PI + (hash(id + 1) - .5) * 1.5, to[0], to[1], .5), v = 7.2 + 2 * hash(id + 2); return (q) => c.at(q < .4 ? v * q * q / .8 : v * (q - .2)); };
  teams.forEach((team, ring) => {
    const [R, dir] = RINGS[ring], round_ = TAU * R; if (ring === 5) return;
    const need = team.map((p) => max(.98, p.glyph.w - 2 * PAD + (p.text.length > 1 ? .7 : .42))), sum_ = need.reduce((a, b) => a + b, 0), idle = max(0, floor((round_ - sum_) / 1.0)), gap = (round_ - sum_ - idle * 1.0) / (team.length + idle); let a = r() * TAU, k = 0;
    const line_ = []; const every = team.length ? team.length / (idle + 1) : 0; let next = every; team.forEach((p, i) => { line_.push([p, need[i]]); while (idle && i + 1 >= next && k < idle) { line_.push([null, 1]); k++; next += every; } }); while (k++ < idle) line_.push([null, 1]);
    for (const [p, w] of line_) {
      const mid = a + dir * (w + gap) / 2 / R, id = r() * 60, circle = round(ring, mid, id); a += dir * (w + gap) / R;
      if (!p) { const at = 14.4 + LATER + r() * 1.5, [x, z, h] = circle(at), out = away(x, z, h - PI + .3, at, id); ways.push(new Way((t) => t < at ? circle(t).slice(0, 2) : out(t - at), T0, T1, { seed: id, big: .9 + .2 * r(), loose: (t) => .8 * wild(t) + soft((t - at) * 2) })); continue; }
      const [land_, side, far] = land[p.word].map((v, i) => i ? v : v + LATER), h = side > 0 ? 0 : PI, slot = [p.x - side * .235, p.z], join = [slot[0] - side * far, p.z], met = land_ - far / MARCH, go = leave(circle, join, h, met), rest_ = land_ + .33 + .6 * r(), out = away(slot[0] - side * .55, slot[1], h, 0, id);
      const way = new Way((t) => t < go.t ? circle(t).slice(0, 2) : t < met ? go.c.at((t - go.t) * go.v) : t < land_ ? [join[0] + side * (t - met) * MARCH, p.z] : t < land_ + .25 ? [...slot, h] : t < rest_ ? [slot[0] - side * .55 * soft((t - land_ - .25) / .3), slot[1], h] : out(t - rest_), T0, T1, { seed: id, big: .95 + .15 * r(), loose: (t) => t < land_ ? .8 * wild(t) : .8 * soft((t - rest_ - .3) * 3), hold: (t) => ({ up: 1 - soft((t - land_) / .3), dip: t > land_ + .3 && t < rest_ ? -.15 : 0 }) });
      ways.push(way); loads.push({ p, way, turn: -h, at: land_ });
    }
  });
  // The bars go round outside, lengthwise, and into the chart from below, but the longest from above, where it is.
  const lifts = bars.map((b, i) => { const l = { b, crew: [9, 7, 11, 7][i], sign: -1, stop: [18.0, 18.25, 18.5, 19.0][i] + LATER }, circle = round(5, [.2, 1.75, 3.3, 4.85][i], 7 + i), far = 9.5, from_ = [1, 1, -1, 1][i], down = -from_ * PI / 2, join = [b.x, b.z + from_ * far], met = l.stop - far / MARCH, go = leave((t) => circle(t), join, down, met, 10); l.lead = settle([new Way((t) => t < go.t ? circle(t).slice(0, 2) : t < met ? go.c.at((t - go.t) * go.v) : t < l.stop ? [b.x, join[1] - from_ * (t - met) * MARCH] : [b.x, b.z, down], T0, T1, { stiff: .12 })])[0];
    crewOf(l).forEach(([along, side]) => { const id = r() * 60, rest_ = l.stop + .3 + .5 * r(), out = away(b.x + from_ * side * .85, b.z - from_ * along, (r() - .5) * 2, 0, id); ways.push(new Way((t) => { if (t > rest_) return out(t - rest_); const [x, z, h] = l.lead.at(t), q = side * mix(.60, .95, soft((t - l.stop) / .3)); return [x + cos(h) * along - sin(h) * q, z + sin(h) * along + cos(h) * q, t > l.stop ? down : undefined]; }, T0, T1, { seed: id, big: .95 + .15 * r(), loose: (t) => .8 * soft((t - rest_ - .3) * 3), hold: (t) => ({ up: 1 - soft((t - l.stop) / .25) }) })); }); return l; });
  // The last one, late, with the full stop.
  const stop = PARTS.find((p) => p.when === "late"), lands = STOP - .05, c1 = curve([19, 8.5], PI + .3, [stop.x + 1.2, stop.z + .1], PI + .1, .5), late = new Way((t) => { const v = 7.4, q = lands - .2 - t; if (q > 0) return c1.at(c1.long - q * v); if (t < lands) return [mix(stop.x + 1.2, stop.x + .235, soft((t - lands + .2) / .2)), stop.z + .1 * (1 - soft((t - lands + .2) / .2))]; return [stop.x + .235 + .5 * soft((t - lands - .2) / .3), stop.z, PI]; }, T0, T1, { seed: 21, big: 1.05, hold: (t) => ({ up: 1 - soft((t - lands) / .25) }) });
  ways.push(late); loads.push({ p: stop, way: late, turn: -PI, at: lands });
  settle(ways); return { ways, loads, lifts, lays: (t, out) => { for (const l of loads) held(l.p, out, l.way, t, l.turn, 1 - (t - l.at) / .25); for (const l of lifts) bar(l, t, out, 1 - soft((t - l.stop) / .25)); } };
})();

// ---- after everybody has gone, one word
const CRUMB = [.7, 9.6], edited = (() => {
  const T0 = EDIT - .3, T1 = END + .3, was = find("Stolen"), now = find("Tested"), hw = was.glyph.w / 2 - PAD, end = [was.x - hw - .25, was.z], G = EDIT + .45, OUT = EDIT + 1.6, SET = EDIT + 2.5, GO = EDIT + 2.95, TAKE = EDIT + 4.6;
  const v = 6.6, goes = curve([now.x - .235 - .75, now.z], .3, [CRUMB[0] - .42, CRUMB[1] - .1], .15, .5), off = curve([CRUMB[0] - .42, CRUMB[1] - .1], .15, [16, 7.6], -.1);
  const way = new Way((t) => t < G ? [end[0] + .04 * sin(t * 5), end[1], .02] : t < OUT ? [end[0] - v * (t - G) ** 2 / (t - G + .35), end[1] + .3 * soft((t - G) / 1.2), "back"] : t < SET ? [now.x - .235 - v * (SET - t), now.z] : t < GO ? [now.x - .235 - .75 * soft((t - SET - .12) / .3), now.z, 0] : t < TAKE ? goes.at(goes.long * clamp((soft((t - GO) / (TAKE - GO)) + (t - GO) / (TAKE - GO)) / 2)) : off.at(1.1 * max(0, t - TAKE - .3) ** 2 / (max(0, t - TAKE - .3) + .15)), T0, T1, { seed: 3.3, big: 1.1, hold: (t) => ({ up: t < G - .1 ? 0 : t < OUT ? .15 : t < SET ? 1 : t < TAKE + .05 ? 1 - soft((t - SET) / .25) : soft((t - TAKE - .05) / .3), wide: t > G - .3 && t < OUT ? .3 : 0, dip: t < OUT ? -.2 : t > SET && t < GO ? -.2 : 0 }) });
  settle([way]);
  const rest_ = pick((p) => (done(p) || p.when === "late") && p !== was);
  return { G, SET, ways: [way], rest: rest_, crumbs: (t) => { const e = soft((t - TAKE - .05) / .3), [x, z, h] = way.at(t); return [{ at: [mix(CRUMB[0], x + cos(h) * .36, e), mix(.19, ground(x, z) + .52, e), mix(CRUMB[1], z + sin(h) * .36, e), .62], turn: .4 }]; },
    lays: (t, out) => { for (const p of rest_) flat(p, out); for (const b of bars) flat(b, out); if (t < G) flat(was, out); else if (t < OUT) { const [x, z, h] = way.at(t), e = soft((t - G) / .2), a = [cos(h), 0, sin(h)], up = unit([.10 * e * cos(h) * -1 + .03 * sin(t * 17) * e, 1, .10 * e * -sin(h)]); lay(was, out, [x + a[0] * (hw + .25), mix(THICK + .0016, .03 + hw * .12, e), z + a[2] * (hw + .25)], unit(sub(a, [up[0] * dot(a, up), up[1] * dot(a, up), up[2] * dot(a, up)])), up, e * .6, .08 * e); } if (t >= OUT) held(now, out, way, t, 0, 1 - (t - SET) / .28, { slot: now }); } };
})();

const wideScene = comeAndGo();
const SCENES = [
  { at: -9, ways: nearWays, fine: 1, looks: 96, lays: (t, out) => { for (const p of pick(old)) flat(p, out); for (const b of bars.filter(old)) flat(b, out); }, view: (t) => { const x = find("by ants", 2).x + 1.0 + .55 * soft((t - .6) / 2.2), [ax_, az] = nearWays[0].at(t); return from([x - 2.0, 4.6, ROWS[2] + 5.4], [x + .35, 0, ROWS[2] + .42 - .18 * soft((t - .6) / 2.2)], 33, { open: .20, on: [ax_ + .1, .15, az + .06], reach: 4, mid: [x, 0, ROWS[2]], window: window_ }); } },
  { at: WIDE, ways: wideScene.ways, lays: wideScene.lays, view: (t) => desktop(1) },
  { at: LIFT, ways: carried.ways, lays: carried.lays, fine: 1, looks: 96, view: (t) => { const x = -.9 + 1.9 * (t - LIFT); return from([x + 1.0, 2.9, 8.0], [x + .15, .15, .70], 52, { open: .18, on: [x, .2, 1.0], reach: 8, mid: [x, 0, -1], window: window_ }); } },
  { at: TALK, ways: argued.ways, lays: argued.lays, fine: 1, looks: 96, view: (t) => { const [x, z] = argued.C; return from([x - .6, 5.2, z + 6.6], [x - .1, 0, z + .35], 40, { open: .26, on: [x, .15, z + .1], reach: 5, mid: [x, 0, z], window: [x, z, -.22, 30] }); } },
  { at: SORT, ways: mill.ways, lays: mill.lays, view: (t) => desktop(soft((t - 15.1) / 2.1)) },
  { at: EDIT, ways: edited.ways, lays: edited.lays, crumbs: edited.crumbs, fine: 1, looks: 64, view: (t) => from([-3.9, 14.6, 17.6], [-3.9, 0, 6.6], 40, { open: .24, on: mix([-3, 0, 5.6], [0, .1, 8.2], soft((t - EDIT - 3.4) / 1.1)), reach: 9, mid: [-3, 0, 6], window: window_ }) },
];
// e: 0 straight from above, over the mill; 1 from where the report is read.
function desktop(e) { const eye = mix([0, 36, .1], DESKTOP.eye, e), to = mix([0, 0, 0], DESKTOP.to, e); return from(eye, to, mix(51.5, DESKTOP.wide, e), { shift: [mix(.13, .255, e), 0], open: .16, reach: 17, mid: [0, 0, 0], window: window_ }); }

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
gl.getExtension("OES_texture_float_linear");
const NAMES = ["a_p", "a_n", "a_x", "i0", "i1", "i2", "i3", "i4"];
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s) ?? ""; throw new Error(log + [...log.matchAll(/0:(\d+)/g)].map((m) => ("#version\n\n" + text).split("\n")[m[1] - 1]).join("\n")); } gl.attachShader(p, s); }
  NAMES.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set_ = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, name); set_[name] = (v) => type === gl.FLOAT ? gl.uniform1f(at, v) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : gl.uniform1i(at, v); }
  return (values) => { gl.useProgram(p); for (const k in values) set_[k]?.(values[k]); };
}
function board(w, h, unit_, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); const near_ = format === gl.DEPTH_COMPONENT32F || format === gl.RGBA32F;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near_ ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near_ ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, format === gl.DEPTH_COMPONENT32F ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
// A shape, drawn once or as many times as `many` holds rows of `wide` numbers.
function load({ P, N, X, T }, many) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  [[P, 3], [N, 3], [X, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  if (many) { gl.bindBuffer(gl.ARRAY_BUFFER, many.buffer); for (let i = 0; i < many.wide / 4; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, many.wide * 4, i * 16); gl.vertexAttribDivisor(3 + i, 1); } }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW); gl.bindVertexArray(null);
  return () => { if (many && !many.count) return; gl.bindVertexArray(a); many ? gl.drawElementsInstanced(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0, many.count) : gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0); };
}
const rowsOf = (wide_) => ({ buffer: gl.createBuffer(), wide: wide_, count: 0, send(d) { this.count = d.length / wide_; gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STREAM_DRAW); } });
// Where a point of each kind of thing is. P the place, N the way it faces, R where it is on the thing itself, X what it is.
const PUT = {
  parts: `void put() { vec3 A = i1.xyz, B = i2.xyz, C = cross(A, B); P = i0.xyz + i0.w * (A * a_p.x + B * a_p.y + C * a_p.z); N = normalize(A * a_n.x + B * a_n.y + C * a_n.z); R = a_p; S = a_n; X = vec4(float(part), a_x.x, i1.w, 0); }`,
  sticks: `void put() {
      float u = a_p.x, kind = floor(i2.w + .001), v = 1. - u; vec3 a = i0.xyz, b = i1.xyz, bow = i2.xyz, dir = normalize(b - a + 4. * bow * (1. - 2. * u) + 1e-6), x = normalize(cross(dir, abs(dir.y) < .95 ? vec3(0, 1, 0) : vec3(1, 0, 0))), y = cross(x, dir);
      float r = mix(i0.w, i1.w, u); if (kind == 1.) r *= 1. + .45 * sin(3.14 * pow(u, .6)); if (kind == 2.) r *= .82 + .3 * u * u; if (kind == 3.) r *= .86 + .28 * abs(sin(u * 15.7)); if (kind == 4.) r *= .85 + .35 * u * u; if (kind == 5.) r *= .84 + .26 * pow(abs(sin(u * 31.4)), .6); 
      vec3 n = x * a_p.y + y * a_p.z; P = a + (b - a) * u + bow * 4. * u * v + r * (n * a_x.x + dir * a_x.y); N = normalize(n * a_x.x + dir * a_x.y); R = vec3(u, a_p.yz); S = dir; X = vec4(kind + 10., u, fract(i2.w) / .9, r); }`,
  flakes: `void put() {
      vec3 A = i1.xyz, B = i2.xyz, C = cross(A, B); vec2 q = (a_p.xz - .5) * i4.xy; float s = q.x / i4.x * 2., g = q.y / i4.y * 2., bow = i2.w * min(i4.x, 1.6) * .5, y = bow * (s * s - .35 + .25 * g * s) - (1. - a_x.y) * (.0035 + .016 * min(i0.w * 3., 1.));
      P = i0.xyz + A * q.x + C * q.y + B * y; N = normalize(B - A * bow * (2. * s + .25 * g) * 2. / i4.x - C * bow * .25 * s * 2. / i4.y); R = vec3(q, a_x.y); S = vec3(i3.xy + a_p.xz * i3.zw, i4.z); X = vec4(20. + i1.w, i4.xy, i0.w); }`,
  still: `uniform vec4 at; uniform float turn; void put() { vec3 p = a_p * at.w, n = a_n; float c = cos(turn), s = sin(turn); P = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) + at.xyz; N = vec3(c * n.x - s * n.z, n.y, s * n.x + c * n.z); R = a_p; S = a_n; X = vec4(kind_, a_x.x, 0, 0); }` };
const HEAD = `in vec3 a_p, a_n; in vec4 a_x, i0, i1, i2, i3, i4; uniform int part; uniform float kind_; out vec3 P, N, R, S; out vec4 X;`;
const UNDER = `uniform vec3 sunX, sunY, sunZ, skyX, skyY, skyZ, mid; uniform float reach; vec3 under(vec3 p, vec3 X, vec3 Y, vec3 Z) { p -= mid; return vec3(dot(p, X), dot(p, Y), -dot(p, Z)) / reach * .5 + .5; }`;
const LENS = `uniform vec3 eye, right, up, ahead; uniform vec4 lens; uniform vec2 shift, jig;
    vec4 see(vec3 p) { vec3 q = p - eye; float x = dot(q, right), y = dot(q, up), z = dot(q, ahead); vec2 a = (vec2(x, y) - lens.xy + lens.xy * z / lens.z) / lens.w * vec2(${H / W}, 1); const float n = .6, f = 160.; return vec4(a + (shift + jig) * z, (f + n) / (f - n) * z - 2. * f * n / (f - n), z); }`;
const EDGE = `uniform sampler2D letters; const float RIM = .052;
    float inked() { if (X.x > 20.5) { vec2 q = abs(R.xy) - X.yz * .5 + ${PAD.toFixed(2)}; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); } return texture(letters, S.xy).r; }`;
const drop = {}, mats = {};
for (const k in PUT) drop[k] = program(`${HEAD} ${UNDER} ${PUT[k]} void main() { put(); gl_Position = vec4(under(P, sunX, sunY, sunZ) * 2. - 1., 1); }`, k === "flakes" ? `in vec3 P, N, R, S; in vec4 X; ${EDGE} void main() { if (inked() > RIM) discard; }` : `void main() {}`);

const SHADE = `in vec3 P, N, R, S; in vec4 X; out vec4 ink; uniform vec3 eye, key, sky; uniform float keyI, skyI, blur1; uniform vec4 frame_; uniform sampler2D dropA, dropB; ${UNDER} ${NOISE}
    const vec3 SUN = vec3(1.10, .985, .80), DESK = vec3(${"DESKCOLOUR"});
    vec3 floorAt(vec2 p) { return mix(DESK * .9, vec3(.80, .83, .86), step(max(abs(p.x) - ${SHEET[0]}, abs(p.y) - ${SHEET[1]}), 0.)); }
    // The window: its bars and edges, thrown along the light onto the desk. frame_: where, how it is turned, how large; 0 is no window.
    float pane(vec3 p) { if (frame_.w == 0.) return 1.; vec2 q = p.xz - key.xz / key.y * p.y - frame_.xy; float c = cos(frame_.z), s = sin(frame_.z); q = vec2(c * q.x + s * q.y, -s * q.x + c * q.y) / frame_.w; vec2 a = abs(q); float e = .035;
      return smoothstep(1. + e, 1. - e, a.x) * smoothstep(1. + e, 1. - e, a.y); }
    float behind(sampler2D m, vec3 p, vec3 X_, vec3 Y_, vec3 Z_) { vec3 q = under(p, X_, Y_, Z_); if (any(greaterThan(abs(q.xy - .5), vec2(.499)))) return 0.; return max(0., (q.z - texture(m, q.xy).r) * 2. * reach); }
    vec3 room(vec3 d) { vec3 c = mix(vec3(.62, .72, .86), vec3(1.0, 1.04, 1.10), smoothstep(-.1, .9, d.y)); c = mix(c, vec3(1.5, 1.35, 1.05), .5 * smoothstep(.2, 1., dot(d, normalize(vec3(-.62, .25, -.55))))); return d.y > 0. ? c : mix(c, floorAt(P.xz) * .75, smoothstep(0., -.12, d.y)); }
    // A skylight of six panes, for anything that shines.
    float skylight(vec3 d, float r) { const vec3 z = normalize(vec3(.25, .88, .30)), x = normalize(cross(vec3(0, 0, -1), z)), y = cross(z, x); float k = dot(d, z); if (k < .1) return 0.; vec2 u = vec2(dot(d, x), dot(d, y)) / k; vec2 a = abs(u) - vec2(.62, .34); float e = .02 + r; float m = smoothstep(e, -e, a.x) * smoothstep(e, -e, a.y); vec2 g = abs(vec2(abs(u.x) - .21, u.y)); return m * smoothstep(.018 - r, .018 + e, g.x) * smoothstep(.018 - r, .018 + e, g.y); }
    vec3 bump(vec3 n, float h) { vec3 a = dFdx(P), b = dFdy(P), r = cross(b, n), s = cross(n, a); float k = dot(a, r); return normalize(abs(k) * n - sign(k) * (dFdx(h) * r + dFdy(h) * s)); }
    float size_() { return max(length(dFdx(P)), length(dFdy(P))) * blur1; }
    // Paper: cool, with a tooth that the low light finds, fibres, and a broad swell.
    vec3 paper(vec2 p, vec3 n, float lit, float open_, float px) {
      float fine = clamp(.012 / px - .4, 0., 1.), mid_ = clamp(.06 / px - .4, 0., 1.); vec2 d = normalize(key.xz) * .008;
      float tooth = (n2(p * 95.) + n2(p * 51. + 9.) - n2((p + d) * 95.) - n2((p + d) * 51. + 9.)) * fine, felt = (f2(p * 9.) - f2((p + d * 6.) * 9.)) * mid_, swell = f2(p * .23 + 3.) - .47;
      vec2 q = p * mat2(.8, .6, -.6, .8); float fibre = smoothstep(.80, .97, n2(q * vec2(6., 70.) + n2(q * 3.) * 4.)) * mid_;
      vec3 base = vec3(.835, .86, .895) * (1. + .05 * swell - .05 * fibre); float sun = max(dot(n, key), 0.) * (1. + tooth * .15 + felt * .13 + swell * .10);
      return base * (keyI * SUN * sun * lit * pane(P) + skyI * vec3(.80, .92, 1.10) * max(dot(n, sky), 0.) * open_ * 2.); }`;
const vertex = (k) => `${HEAD} ${LENS} ${PUT[k]} void main() { put(); gl_Position = see(P); }`;

mats.parts = mats.sticks = null;
// The animal: amber like thin horn. Light goes in, and comes out redder; joints and edges glow, thick parts stay dark. A clear hard coat over it.
const ANT = `${SHADE} void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float id = X.z, px = size_(), kind = X.x, eyeball = 0., pale = 0., rough = .02, h = 0., dark = 0., soft_ = 0.;
      if (dot(n, v) < 0.) n = normalize(n - 1.02 * dot(n, v) * v);
      float fine = clamp(.0022 / px - .3, 0., 1.);
      if (kind < 3.) {
        if (kind == 2.) {                                                                    // the gaster: four plates, each over the next, with a pale hem
          float u = -R.x / .47, at_ = u * 4.3 - .55 + .10 * R.y / .15, plate = floor(at_), f = at_ - plate; if (plate < 0.) { f = 1.; }
          h += (.010 * smoothstep(1., .82, f) * step(0., plate)) * .62; pale = smoothstep(.80, .97, f) * smoothstep(1., .985, f) * step(0., plate) * step(plate, 2.5) * .9; dark = .75 - .25 * smoothstep(.0, .8, f);
          h += .0011 * n3(R * vec3(90., 160., 160.)) * fine; soft_ = .3 * smoothstep(.5, .95, f);
        } else if (kind == 1.) { h += .0022 * n3(R * vec3(70., 120., 120.) + id * 9.) * fine + .0030 * sin(R.x * 210. + 6. * n3(R * 30.)) * smoothstep(.02, -.10, R.x) * fine; float seam = exp(-pow((R.x - .052 + .25 * R.y) / .006, 2.)) + exp(-pow((R.x + .062 - .2 * R.y) / .006, 2.)); h -= .010 * seam; pale = .35 * seam; dark = .22; pale += .45 * smoothstep(-.14, -.17, R.x) * smoothstep(-.19, -.175, R.x); }
        else { eyeball = X.y; h += (.0024 * n3(R * vec3(110., 110., 110.)) + .0016 * sin(R.z * 260. + 5. * n3(R * 40.))) * (1. - eyeball) * fine; dark = .34 + .2 * smoothstep(.10, .0, R.x); h -= .006 * exp(-pow(R.z / .004, 2.)) * smoothstep(.10, .2, R.x); if (eyeball > .5) h += .004 * (sin(R.x * 620.) * sin(R.y * 620.)) * clamp(.0010 / px - .2, 0., 1.); }
      } else { float u = X.y; kind -= 10.; pale = kind < 7. ? max(smoothstep(.10, .0, u), smoothstep(.90, 1., u)) * .8 : .4; dark = kind == 6. ? .7 * smoothstep(.2, .9, u) + .2 : kind == 1. ? .25 : kind == 2. ? .3 : .12; if (kind == 5. || kind == 3.) { float s = abs(sin(u * (kind == 5. ? 31.4 : 15.7))); pale = .6 * (1. - smoothstep(.0, .35, s)); } if (kind == 7.) rough = .3; }
      vec3 amber = mix(vec3(.36, .088, .015), vec3(.22, .046, .010), id), umber = mix(vec3(.078, .018, .007), vec3(.040, .010, .005), id), base = mix(amber, umber, dark); base = mix(base, vec3(.95, .55, .20), pale * .75); if (kind == 7.) base = vec3(.50, .28, .12);
      base = mix(base, vec3(.006), eyeball);
      float sun = behind(dropA, P + n * .004, sunX, sunY, sunZ), air = behind(dropB, P + n * .004, skyX, skyY, skyZ), lit = smoothstep(.022, .006, sun) * pane(P), open_ = smoothstep(.03, .008, air);
      vec3 m = bump(n, h * ${SIZE}), thin = exp(-sun * mix(vec3(6., 17., 40.), vec3(14., 45., 90.), dark)); float back = max(dot(-v, key) * .5 + .5, 0.);
      vec3 seen = base * keyI * SUN * (max(dot(m, key), 0.) * lit + (1. - eyeball) * thin * pane(P) * (.09 + .75 * smoothstep(.25, -.6, dot(n, key))) * (.5 + back) * vec3(1.6, 1.1, .8)) * 1.15;
      seen += base * skyI * (vec3(.85, .95, 1.1) * 2. * max(dot(m, sky), 0.) * open_ + .5 * exp(-air * vec3(10., 26., 60.)) * vec3(1.3, 1., .7));
      seen += base * floorAt(P.xz) * .38 * max(.35 - n.y * .65, 0.) * keyI;
      vec3 r = reflect(-v, m); float f = .045 + .955 * pow(1. - max(dot(m, v), 0.), 5.); if (kind != 7.) { float glint = pow(max(dot(r, key), 0.), 260.); seen += f * (room(r) * mix(.45, 1., open_) * 1.0 + skylight(r, rough) * 15. * mix(.5, 1., open_)) * (1. - soft_ * .5) + glint * lit * keyI * SUN * 1.6 * (.3 + f * 4.); }
      ink = vec4(seen, 1); }`;
const flakeInk = `${SHADE} ${EDGE} void main() {
      float d = inked(), px = size_(), wob = (n2(R.xy * 34. + S.z * 17.) - .5) * .012 * min(X.w * 3., 1.); if (d + wob > RIM) discard;
      vec3 n = normalize(N), v = normalize(eye - P); bool below = dot(n, v) < 0.; if (below) n = -n; float hold = smoothstep(0., .25, X.w);
      float sun = behind(dropA, P + n * .010, sunX, sunY, sunZ), air = behind(dropB, P + n * .010, skyX, skyY, skyZ), lit = smoothstep(.05, .015, sun), open_ = smoothstep(.07, .02, air);
      vec2 where = mix(P.xz, R.xy + S.z * 7., step(.02, X.w)); vec3 c = paper(where, n, lit, open_, px);
      if (R.z < .99) c *= mix(1., .80, hold); else if (!below) {
        vec3 colour = X.x > 20.5 ? DESK * vec3(.9, .82, .9) / .86 : vec3(.020, .020, .026); float tooth = n2(where * 60.) * .5 + n2(where * 23.) * .5, thin = X.x > 20.5 ? .05 * smoothstep(.5, .85, tooth) : .018 * smoothstep(.5, .85, tooth), in_ = 1. - step(0., d + (n2(where * 48.) - .5) * .003);
        vec3 r = reflect(-v, n); float f = .02 + .4 * pow(1. - max(dot(n, v), 0.), 5.); c = mix(c, c * mix(colour, vec3(1), thin) + f * room(r) * .30 * open_, in_); }
      ink = vec4(c, 1); }`;
// The desk, the sheet, and a crumb of cake.
const STILL = `${SHADE} void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float px = size_(), sun = behind(dropA, P + n * .012, sunX, sunY, sunZ), air = behind(dropB, P + n * .012, skyX, skyY, skyZ), lit = smoothstep(.05, .015, sun), open_ = smoothstep(.07, .02, air);
      if (X.x < .5) {                                                                        // paint on wood: a slight orange skin, dust, a few hairline scratches
        vec2 p = P.xz; float fine = clamp(.03 / px - .4, 0., 1.), swell = f2(p * .16) - .47, skin_ = n2(p * 7.) * .010 + n2(p * 19.) * .004 * fine; vec2 q = mat2(.94, .34, -.34, .94) * p; float s = n2(vec2(q.x * .35, q.y * 24.)), scratch = smoothstep(.90, .985, s) * smoothstep(.45, .7, n2(q * vec2(.5, 3.) + 4.)) * clamp(.02 / px - .2, 0., 1.);
        vec3 m = normalize(vec3(-(n2(p * 7. + vec2(.35, 0)) - n2(p * 7.)) * .05, 1., -(n2(p * 7. + vec2(0, .35)) - n2(p * 7.)) * .05)); float dust = smoothstep(.955, .99, n2(p * 31.)) * clamp(.03 / px - .3, 0., 1.);
        vec3 base = DESK * (1. + .30 * swell + .04 * (n2(p * 60.) - .5) * fine); base = mix(base, vec3(.55, .62, .55), scratch * .12 + dust * .25);
        vec3 c = base * (keyI * SUN * max(dot(m, key), 0.) * lit * pane(P) + skyI * vec3(.80, .92, 1.10) * max(dot(n, sky), 0.) * open_ * 2.); vec3 r = reflect(-v, m); float f = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.); c += f * room(r) * .30 * open_;
        ink = vec4(c, 1); return; }
      if (X.x < 1.5) { vec3 c = paper(P.xz, n, lit, open_, px); if (X.y > .5) c *= .93; ink = vec4(c, 1); return; }
      float h = n3(R * 22.) * .55 + n3(R * 57.) * .45, crust = smoothstep(.10, .20, R.y + .06 * n3(R * 9.)); vec3 m = bump(n, h * .07 * at_w), base = mix(vec3(.93, .66, .26), vec3(.62, .27, .07), crust * .8) * (.62 + .55 * h);
      vec3 c = base * (keyI * SUN * (max(dot(m, key), 0.) * lit + .30 * exp(-sun * vec3(3., 6., 13.))) + skyI * 2. * max(dot(m, sky), 0.) * open_) + base * floorAt(P.xz) * .3 * max(.3 - n.y, 0.); ink = vec4(c, 1); }`.replace("void main()", "uniform float at_w; void main()");
const tint = (s) => s.replace("DESKCOLOUR", DESK.map((x) => x.toFixed(4)).join(", "));
mats.parts = program(vertex("parts"), tint(ANT)); mats.sticks = program(vertex("sticks"), tint(ANT)); mats.flakes = program(vertex("flakes"), tint(flakeInk)); mats.still = program(vertex("still"), tint(STILL));
const FULL = `void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`;
const sum = program(FULL, `uniform sampler2D from; uniform float part_; out vec4 ink; void main() { ink = vec4(min(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, 14.) * part_, 1); }`);
const copy = program(FULL, `uniform sampler2D from; uniform vec2 size; out vec4 ink; void main() { vec3 c = vec3(0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += min(texelFetch(from, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb, 8.); ink = vec4(c / 16., 1); }`);
// Camera: a little glow, tone, the words, grain last.
const develop = program(FULL, `uniform sampler2D from, glow, words; uniform float seed; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .62), b = max(x - .62, 0.); return a + .38 * (1. - exp(-b / .50)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, g = vec3(0);
      for (int i = 2; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb - .80, 0.) * .07; c += g * vec3(1.05, .97, .88);
      vec2 d = (u - .5) * vec2(1., .8); c *= 1. - .42 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = mix(vec3(l), c, 1.0); c = pow(c, vec3(1. / 2.2)); c = c * .965 + vec3(.016, .018, .024);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .050 * (.45 + 1.8 * l * (1. - l)); ink = vec4(c, 1); }`);

// ---------------------------------------------------------------- all of it, sent once

gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, ATLAS[0], ATLAS[1], 0, gl.RED, gl.FLOAT, atlas); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
const type = new OffscreenCanvas(W, H), text = type.getContext("2d"); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
const rows = { parts: [0, 1, 2].map(() => rowsOf(12)), sticks: rowsOf(12), flakes: rowsOf(20) }, SOLID = [[head, [-.05, -.12, -.14], [.28, .12, .14], eyes], [middle, [-.29, -.12, -.12], [.25, .12, .12]], [gaster, [-.52, -.2, -.2], [.05, .18, .2]]];
const nets = [.019, .0062].map((h) => SOLID.map(([f, a, b, x], i) => load(skin(f, a, b, h * (i === 2 ? 1.25 : 1), x), rows.parts[i]))), limbs = [load(stick(5, 5, 1), rows.sticks), load(stick(30, 14, 4), rows.sticks)];
const things = { flakes: load(flake(6, 5), rows.flakes), sheet: load(sheet()), desk: load({ P: [-90, 0, -90, 90, 0, -90, 90, 0, 90, -90, 0, 90], N: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], X: Array(16).fill(0), T: [0, 1, 2, 0, 2, 3] }), crumb: load(skin(crumb, [-.6, -.5, -.6], [.6, .5, .6], .017)) };
const DROP = 2048, dropA = board(DROP, DROP, 0, gl.DEPTH_COMPONENT32F), dropB = board(DROP / 2, DROP / 2, 1, gl.DEPTH_COMPONENT32F), look = board(W, H, 3, gl.RGBA16F, true), film = board(W, H, 4, gl.RGBA32F), glow = board(W / 4, H / 4, 7, gl.RGBA16F, false, 7), empty = gl.createVertexArray();

const from = (eye, to, wide_, rest = {}) => { const ahead = unit(sub(to, eye)), right = unit(cross(ahead, rest.top ?? [0, 1, 0])); return { eye, ahead, right, up: cross(right, ahead), half: tan(wide_ * PI / 360) * H / W, focus: rest.on ? dot(sub(rest.on, eye), ahead) : hypot(...sub(to, eye)), open: .2, window: [0, 0, 0, 0], mid: to, reach: 8, ...rest }; };
const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const LOW = unit([-.60, .40, -.66]);                                                      // the sun: late, from behind on the left

// One picture: many looks, each from another point of the lens, under another point of the sun and of the sky, at another moment of the shutter.
function take(t) {
  const scene = SCENES.findLast((s) => t >= s.at) ?? SCENES[0], k = scene.view(t), LOOKS = scene.looks ?? 64, TIMES = 8, fine = scene.fine ? 1 : 0;
  const winX = unit(cross([0, 1, 0], LOW)), winY = cross(LOW, winX), axes = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; };
  gl.disable(gl.BLEND); into(film); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.clearDepth(1);
  for (let i = 0; i < LOOKS; i++) {
    const slot = floor(i / (LOOKS / TIMES)), j = (i % (LOOKS / TIMES)) * TIMES + (slot * 5) % TIMES;
    if (i % (LOOKS / TIMES) === 0) {
      const now = t + (slot + .5) / TIMES * (k.shutter ?? .5) / stage.fps, out = { parts: [[], [], []], sticks: [], flakes: [] }; for (const w of scene.ways) if (w.body !== 0) draw(w, now, out, fine); scene.lays(now, out);
      rows.parts.forEach((r, n) => r.send(out.parts[n])); rows.sticks.send(out.sticks); rows.flakes.send(out.flakes);
    }
    const r = sqrt((j + .5) / LOOKS) * k.open, a = j * 2.39996, u = halton(j, 2), v = halton(j, 3), f = halton(j, 5), g = halton(j, 7), h = 1 - .97 * f, ring = sqrt(max(0, 1 - h * h)), e = sqrt(u) * .045;
    const [sunX, sunY, sunZ] = axes(unit(add(add(LOW, winX, e * cos(v * TAU)), winY, e * sin(v * TAU)))), sky = [ring * cos(g * TAU), h, ring * sin(g * TAU)], [skyX, skyY, skyZ] = axes(sky);
    const all = { dropA: 0, dropB: 1, letters: 5, eye: k.eye, right: k.right, up: k.up, ahead: k.ahead, shift: k.shift ?? [0, 0], lens: [r * cos(a), r * sin(a), k.focus, k.half], jig: [(halton(j, 11) - .5) * 2 / W, (halton(j, 13) - .5) * 2 / H], key: sunZ, sky, keyI: 2.05, skyI: .40, sunX, sunY, sunZ, skyX, skyY, skyZ, mid: k.mid, reach: k.reach, frame_: k.window, blur1: k.soft ?? 1 };
    const everything = (set_) => { set_.still({ ...all, kind_: 1, at: [0, 0, 0, 1], turn: 0 }); things.sheet(); for (const c of scene.crumbs?.(t) ?? []) { set_.still({ ...all, kind_: 2, at: c.at, turn: c.turn ?? 0, at_w: c.at[3] }); things.crumb(); } nets[fine].forEach((n, part) => { set_.parts({ ...all, part }); n(); }); set_.sticks(all); limbs[fine](); set_.flakes(all); things.flakes(); };
    gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    into(dropA); gl.clear(gl.DEPTH_BUFFER_BIT); everything(drop); into(dropB); gl.clear(gl.DEPTH_BUFFER_BIT); Object.assign(all, { sunX: skyX, sunY: skyY, sunZ: skyZ }); everything(drop); Object.assign(all, { sunX, sunY, sunZ });
    gl.disable(gl.POLYGON_OFFSET_FILL); into(look); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); mats.still({ ...all, kind_: 0, at: [0, 0, 0, 1], turn: 0 }); things.desk(); everything(mats);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 3, part_: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    if (i % 4 === 3) gl.finish();
  }
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); into(glow); copy({ from: 4, size: [W / 4, H / 4] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE7); gl.generateMipmap(gl.TEXTURE_2D);
}
function say(t) {
  text.clearRect(0, 0, W, H); const now = SAYS.filter((s) => t >= s.at && t < s.till);
  if (now.length) stage.says(now.map((s) => s.rows.join(" ")).join(" "), () => { for (const s of now) { text.font = `bold ${s.size ?? 72}px ${FACE}`; text.fillStyle = s.colour ?? "#ffffff"; text.globalAlpha = s.at <= 0 || s.hard ? 1 : clamp((t - s.at) / .15 + .2); s.rows.forEach((r, i) => text.fillText(r, s.x, s.y + i * (s.lead ?? 1.08) * (s.size ?? 72))); if (s.name) { text.fillStyle = s.name; text.fillText("Umpteen", s.x, s.y); } } });
  text.globalAlpha = 1; gl.activeTexture(gl.TEXTURE6); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
}
stage.draw((t) => {
  take(t); say(t); into(null); gl.bindVertexArray(empty); develop({ from: 4, glow: 7, words: 6, seed: floor(t * stage.fps + .01) % 97 + 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});
