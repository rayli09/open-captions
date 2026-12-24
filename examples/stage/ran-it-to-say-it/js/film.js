const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------------------------------------------------------- the times, in seconds

const PACE = 5.47, START = 22 * 60 + 34, DOG = [7.35, 7.95], TOP = 13.6, OH = 13.95, REPLY = 15.4, AGAIN = [16.3, 16.85, 17.0, 18.1], ANSWER = 18.9, MEET = 22.1;
// ---------------------------------------------------------------- the word, as somebody would write it, in heights of a small letter

const X = 620, Y = 760, HEART = [2.02, .45];                              // metres to a small letter's height, across and up; the middle of the word
const at_ = ([u, v]) => [(u - HEART[0]) * X, (v - HEART[1]) * Y];
const ring = (a) => { const r = a * Math.PI / 180, k = 1 + .022 * Math.sin(3 * r + 1) + .016 * Math.sin(5 * r); return [1.43 + .45 * k * Math.cos(r), .50 + .50 * k * Math.sin(r)]; };
const arc = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => ring(a + (b - a) * i / n));
// A soft line through points, evenly stepped.
function through(p, step = .004) {
  const out = []; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)), k = [a, b, c, d], T = [0]; for (let j = 0; j < 3; j++) T.push(T[j] + Math.max(1e-4, Math.hypot(k[j + 1][0] - k[j][0], k[j + 1][1] - k[j][1]) ** .5));
    for (let j = 0; j < n; j++) { const t = T[1] + (T[2] - T[1]) * j / n, L = (p0, p1, t0, t1) => [0, 1].map((q) => ((t1 - t) * p0[q] + (t - t0) * p1[q]) / (t1 - t0)), A = L(a, b, T[0], T[1]), B = L(b, c, T[1], T[2]), C = L(c, d, T[2], T[3]); out.push(L(L(A, B, T[0], T[2]), L(B, C, T[1], T[3]), T[1], T[2])); } }
  out.push(p.at(-1)); return out;
}
const S = through([[.65, .79], [.55, .93], [.36, .99], [.16, .92], [.07, .75], [.14, .60], [.34, .50], [.53, .40], [.62, .25], [.55, .08], [.34, 0], [.14, .03], [.03, .14]]);
const S_OUT = through([[.34, 0], [.55, .02], [.74, .06], [.89, .135], [.975, .245], ring(194)]);
const O = arc(194, -166, 240), O_ON = arc(194, 52, 100);
const LINK = through([ring(52), [1.83, .82], [1.95, .85], [2.10, 1.0]]);
const STEM = through([[2.10, 1.0], [2.10, .0]]), ARCH = through([[2.10, .64], [2.15, .80], [2.27, .94], [2.42, .99], [2.54, .93], [2.66, .82], [2.80, .73], [2.97, .70], [3.14, .75], [3.26, .86], [3.35, 1.0]]);
const ARM = through([[3.35, 1.0], [3.665, .08]]), LONG = through([[4.0, 1.0], [3.665, .08], [3.47, -.44], [3.35, -.64], [3.16, -.72]]);
const WEDGE = [[2.78, .16], [2.965, .56], [3.15, .16]], SMALL = through([[2.79, 1.84], [2.79, .98]]), HOOK = through([[2.79, 1.52], [2.84, 1.67], [2.95, 1.79], [3.08, 1.82], [3.20, 1.73]]);
const TRUNK = through([[-3, 2.7], [-.9, 2.45], [.9, 2.3], [2.2, 2.55], [4, 3], [6.4, 3.0]]), TOHIM = through([[2.2, 2.55], [2.75, 2.56], [3.08, 2.42], [3.22, 2.12], [3.20, 1.73]]);
const back = (p) => [...p].reverse(), part = (p, a, b) => { const near = (q) => p.reduce((m, r, i) => Math.hypot(r[0] - q[0], r[1] - q[1]) < Math.hypot(p[m][0] - q[0], p[m][1] - q[1]) ? i : m, 0); return p.slice(near(a), near(b) + 1); };
// The run in order. Each piece lies on a street; where a letter wants it, the same street is run twice.
const FORK = [3.665, .08], LEGS = [["s", S], ["back", back(part(S, [.34, 0], [.03, .14]))], ["bridge", S_OUT], ["o", O], ["again", O_ON], ["link", LINK], ["stem", STEM], ["up", back(part(STEM, [2.10, .64], [2.10, 0]))], ["arch", ARCH], ["arm", ARM], ["wrong", back(part(LONG, [4.0, 1], FORK))], ["tail", LONG]];
const EXTRA = [["v", WEDGE], ["r", [...SMALL, ...back(part(SMALL, [2.79, 1.52], [2.79, .98]))]], ["hook", HOOK]];
function way(legs) {
  const line = [], ends = {}; let far = 0; legs.forEach(([name, points]) => { for (const p of points) { const q = at_(p), z = line.at(-1); if (z) { const d = Math.hypot(q[0] - z[0], q[1] - z[1]); if (d < .01) continue; far += d; } line.push([...q, far]); } ends[name] = far; });
  const place = (d) => { d = Math.min(far, Math.max(0, d)); let a = 0, b = line.length - 1; while (b - a > 1) { const m = a + b >> 1; if (line[m][2] <= d) a = m; else b = m; } const p = line[a], q = line[b], k = (d - p[2]) / Math.max(1e-6, q[2] - p[2]); return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, Math.atan2(q[1] - p[1], q[0] - p[0])]; };
  return { line, ends, far, place };
}
const RUN = way(LEGS), MORE_V = way(EXTRA.slice(0, 1)), MORE_R = way(EXTRA.slice(1));

// ---------------------------------------------------------------- the city: metres, east and north of the middle of the word

const EAST = [-3136, 3136], NORTH = [-2700, 4468], WIDE = EAST[1] - EAST[0], HIGH = NORTH[1] - NORTH[0];
let dice = 20261; const rnd = () => (dice = dice * 16807 % 2147483647) / 2147483647, among = (a, b) => a + (b - a) * rnd();
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = (x - i) ** 2 * (3 - 2 * (x - i)), g = (y - j) ** 2 * (3 - 2 * (y - j)), h = hash2; return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
const bent = ([x, y]) => [x + 90 * (smooth(x / 620 + 7, y / 620) - .5) + 26 * (smooth(x / 190, y / 190 + 3) - .5), y + 90 * (smooth(x / 620, y / 620 + 40) - .5) + 26 * (smooth(x / 190 + 60, y / 190) - .5)];
// avenue, street, lane: half the roadway, then where the houses begin
const HALF = [8, 4.4, 2.4], FRONT = [13.5, 8, 4.2];
const RIVER = through([[-.9, 4.6], [-.5, 3.2], [.35, 2.3], [.62, 1.7], [.80, 1.15], [.81, .60], [.79, .10], [.92, -.45], [1.5, -1.05], [2.2, -1.75], [2.5, -2.9], [2.9, -4.2]].map(at_), 12), BANK = 36;

const streets = [];                                                      // {p: points, c: 0 avenue 1 street 2 lane, k: what it is}
const lay = (p, c, k = "") => { if (p.length > 1) streets.push({ p, c, k }); };

// How far from everything of one kind, as a grid of numbers.
function field(cell, reach) { const w = Math.ceil(WIDE / cell), h = Math.ceil(HIGH / cell), v = new Float32Array(w * h).fill(reach); return { cell, w, h, v, a: null,
  add(p, less = 0) { for (let i = 0; i < p.length - 1; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-9, dir = Math.atan2(dy, dx), R = reach + less, x0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - EAST[0]) / cell)), x1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + R - EAST[0]) / cell)), y0 = Math.max(0, Math.floor((Math.min(ay, by) - R - NORTH[0]) / cell)), y1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + R - NORTH[0]) / cell));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = EAST[0] + (x + .5) * cell - ax, py = NORTH[0] + (y + .5) * cell - ay, k = Math.min(1, Math.max(0, (px * dx + py * dy) / l2)), ex = px - dx * k, ey = py - dy * k, d = Math.sqrt(ex * ex + ey * ey) - less, o = y * w + x; if (d < v[o]) { v[o] = d; if (this.a) this.a[o] = dir; } } } },
  get(x, y) { const i = Math.floor((x - EAST[0]) / cell), j = Math.floor((y - NORTH[0]) / cell); return i < 0 || j < 0 || i >= w || j >= h ? reach : v[j * w + i]; }, dir(x, y) { const i = Math.floor((x - EAST[0]) / cell), j = Math.floor((y - NORTH[0]) / cell); return i < 0 || j < 0 || i >= w || j >= h ? 0 : this.a[j * w + i]; } }; }
const CENTRE = at_([1.43, .50]), inOld = (x, y) => Math.hypot((x - CENTRE[0]) / (.45 * X), (y - CENTRE[1]) / (.50 * Y));

// Cells round scattered points; their borders are the avenues, or in the old town the lanes.
function borders(seeds, box) {
  const out = []; for (let i = 0; i < seeds.length; i++) for (let j = i + 1; j < seeds.length; j++) { const a = seeds[i], b = seeds[j], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d = [a[1] - b[1], b[0] - a[0]], l = Math.hypot(...d); if (l > box * 3) continue; d[0] /= l; d[1] /= l; let lo = -box * 2, hi = box * 2; for (let k = 0; k < seeds.length && lo < hi; k++) { if (k === i || k === j) continue; const c = seeds[k], nx = c[0] - a[0], ny = c[1] - a[1], q = (c[0] ** 2 + c[1] ** 2 - a[0] ** 2 - a[1] ** 2) / 2 - (m[0] * nx + m[1] * ny), s = d[0] * nx + d[1] * ny; if (Math.abs(s) < 1e-9) { if (q < 0) lo = hi; } else if (s > 0) hi = Math.min(hi, q / s); else lo = Math.max(lo, q / s); } if (hi - lo > 4) out.push([[m[0] + d[0] * lo, m[1] + d[1] * lo], [m[0] + d[0] * hi, m[1] + d[1] * hi], i, j]); }
  return out;
}
const steps = (a, b, step) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };

const seeds = []; for (let j = -1; j < 9; j++) for (let i = -1; i < 8; i++) seeds.push([EAST[0] + (i + .5 + (j % 2 ? .25 : -.25) + among(-.30, .30)) * 900, NORTH[0] + (j + .5 + among(-.30, .30)) * 900]);
// Some neighbours are one quarter: nobody should see that a town began as dots.
const quarter = seeds.map((_, i) => i); seeds.forEach((s, i) => { if (rnd() < .62) { const j = seeds.map((q, k) => [Math.hypot(q[0] - s[0], q[1] - s[1]) + 260 * rnd(), k]).filter(([, k]) => k !== i).sort((a, b) => a[0] - b[0])[0][1], a = quarter[i], b = quarter[j]; if (quarter.filter((q) => q === a || q === b).length < 5) quarter.forEach((q, k) => { if (q === a) quarter[k] = b; }); } });
const cellOf = (x, y) => { let m = 0, d = 1e18; for (let i = 0; i < seeds.length; i++) { const q = (seeds[i][0] - x) ** 2 + (seeds[i][1] - y) ** 2; if (q < d) d = q, m = i; } return quarter[m]; };
const parks = [[...at_([3.02, -.98]), 210, 120, .3], [...at_([.05, 1.75]), 230, 150, -.5], [...at_([4.75, .35]), 130, 190, .2], [-2100, -900, 260, 170, .8], [2250, 2350, 330, 210, -.2], [-1900, 2900, 280, 240, 0], [500, 3300, 300, 180, .5], [-600, -1700, 220, 130, .1]];
const pitches = [[...at_([3.02, -.98]), .3], [...at_([.05, 1.75]), 1.05], [2280, 2330, -.2], [-1860, 2880, .9]];                   // football, under floodlights
const onPitch = (x, y, more = 0) => pitches.some(([a, b, w]) => { const c = Math.cos(w), s = Math.sin(w), u = (x - a) * c + (y - b) * s, v = (y - b) * c - (x - a) * s; return Math.abs(u) < 56 + more && Math.abs(v) < 38 + more; });
// Asked millions of times: a park that is far off is left out before anything slow is worked out (from 1.3 on, its number changes nothing).
const lawns = parks.map(([a, b, r, s, w]) => [a, b, r, s, Math.cos(w), Math.sin(w)]);
const inPark = (x, y) => { let m = 9; for (let i = 0; i < lawns.length; i++) { const [a, b, r, s, c, n] = lawns[i], dx = x - a, dy = y - b, u = Math.abs(dx * c + dy * n) / r, v = Math.abs(dy * c - dx * n) / s; if (u > 1.4 || v > 1.4) continue; m = Math.min(m, (u ** 3 + v ** 3) ** (1 / 3) + .12 * (smooth(x / 60, y / 60) - .5)); } return m; };

function plan() {
  const word = [...LEGS.filter(([n]) => !["back", "again", "up", "wrong"].includes(n)), ...EXTRA].map(([, p]) => p.filter((_, i) => !(i % 3) || i === p.length - 1).map(at_));
  // Streets do not end where a letter does, but for two that must.
  const on = (a, b, l) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return steps(b, [b[0] + (b[0] - a[0]) / d * l, b[1] + (b[1] - a[1]) / d * l], 12); }, P = (u, v) => at_([u, v]);
  word.push(on(P(.55, .93), P(.65, .79), 60), on(P(2.1, 0), P(2.1, 1), 1500), on(P(2.1, 1), P(2.1, 0), 420), on(P(3.665, .08), P(4.0, 1), 900), on(P(3.665, .08), P(3.35, 1), 300), on(P(2.965, .56), P(3.15, .16), 280), on(P(2.965, .56), P(2.78, .16), 460), on(P(2.79, 1.84), P(2.79, .98), 185));
  word.forEach((p, i) => lay(p, 0, i > 9 && i !== 13 && i !== 14 ? "later" : "word"));
  const major = field(8, 90); major.a = new Float32Array(major.v.length); word.forEach((p) => major.add(p));
  const water = field(4, 90); water.add(RIVER, BANK);
  const alongside = (p, far, bend) => { const x = major.get(...p); if (x > far) return false; const q = Math.abs(Math.sin(major.dir(...p) - bend)); return x > 5 ? q < .5 : q < .35; };
  // What is left of a line after everything it may not do; short ends go.
  const within = (p) => p[0] > EAST[0] && p[0] < EAST[1] && p[1] > NORTH[0] && p[1] < NORTH[1];
  const keep = (p, c, k, may, least) => { const ok = (q, w) => within(q) && may(q, w); let run = []; const end = () => { let l = 0; for (let i = 1; i < run.length; i++) l += Math.hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]); if (l > least) lay(run, c, k); run = []; }; p.forEach((q, i) => { const n = p[Math.min(p.length - 1, i + 1)], o = p[Math.max(0, i - 1)]; if (ok(q, Math.atan2(n[1] - o[1], n[0] - o[0]))) run.push(q); else end(); }); end(); };
  // Avenues.
  const before = streets.length; for (const p of [[[-3, 2.7], [-.9, 2.45], [.9, 2.3], [2.2, 2.55], [4, 3], [6.4, 3.0]], [[2.2, 2.55], [2.75, 2.56], [3.08, 2.42], [3.22, 2.12], [3.20, 1.73]], [[-3, -1.05], [-1.2, -1.3], [.4, -1.12], [1.8, -1.5], [3.6, -1.38], [5.4, -.7], [6.4, .3]], [ring(258), [1.24, -.5], [1.02, -1.4], [.9, -4]], [ring(84), [1.38, 1.75], [1.16, 2.5], [1.4, 4.2], [1.1, 7]], [[-3, .55], [-1.4, .50], [-.55, .62], [.02, .72]], [[4.5, 7], [4.3, 4.2], [4.75, 2.6], [4.55, 1.1], [4.75, -.4], [4.3, -1.6], [4.6, -4.5]]]) keep(through(p, .02).map(at_), 0, "artery", (q, w) => inOld(...q) > 1.0 && !alongside(q, 30, w), 90);
  for (const s of streets.slice(before)) major.add(s.p);
  for (const [a, b, i, j] of borders(seeds, 1500)) if (quarter[i] !== quarter[j]) keep(steps(a, b, 14).map(bent), 0, "avenue", (p, w) => inOld(...p) > 1.0 && !alongside(p, 62, w) && inPark(...p) > 1 && !(water.get(...p) < 14 && major.get(...p) < 170), 90);
  for (const s of streets.slice(before)) major.add(s.p);
  // Quays, one on each side.
  for (const s of [-1, 1]) keep(RIVER.map((p, i) => { const a = RIVER[Math.max(0, i - 1)], b = RIVER[Math.min(RIVER.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * (BANK + 11) * s, p[1] + (b[0] - a[0]) / l * (BANK + 11) * s]; }), 1, "quay", (p, w) => !alongside(p, 17, w) && inOld(...p) > 1.04, 60);
  streets.filter((s) => s.k === "quay").forEach((s) => major.add(s.p));
  // Side streets: every quarter has its own direction and its own patience.
  seeds.forEach((s, n) => { if (quarter[n] !== n) return;
    const turn = among(0, Math.PI), away = Math.hypot(s[0], s[1] - 200), u = [Math.cos(turn), Math.sin(turn)], v = [-u[1], u[0]], a = among(62, 88) + away * .006, b = among(120, 190), town = [];
    const ok = (q) => (p, w) => !alongside(p, 34, w) && water.get(...p) > 20 && inOld(...p) > 1.05 && cellOf(...q(p)) === n && inPark(...p) > 1.02;
    for (let i = -24; i <= 24; i++) for (const [c, d, gap] of [[u, v, a], [v, u, b]]) { const shift = i * gap + among(-.12, .12) * gap, line = []; for (let k = -170; k <= 170; k++) line.push([s[0] + c[0] * k * 11 + d[0] * shift, s[1] + c[1] * k * 11 + d[1] * shift]); const flat = new Map(), p = line.map((q) => { const r = bent(q); flat.set(r, q); return r; }); keep(p, 1, "street", ok((r) => flat.get(r)), 45); }
  });
  // The old town: lanes round small plots, a square with a church.
  const plots = []; for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const p = [CENTRE[0] + (i + among(-.42, .42)) * 47, CENTRE[1] + (j + among(-.42, .42)) * 47]; if (inOld(...p) < 1.12 && Math.hypot(p[0] - SQUARE[0], p[1] - SQUARE[1]) > 34) plots.push(p); } plots.push(SQUARE);
  for (const [a, b, i, j] of borders(plots, 90)) keep(steps(a, b, 6).map(([x, y]) => [x + 9 * (smooth(x / 26, y / 26) - .5), y + 9 * (smooth(x / 26 + 50, y / 26) - .5)]), 2, "lane", (p) => inOld(...p) < .985, 8);
  return { water, major };
}
const NEAR = at_([.36, .86]), NEARBY = 192;                                    // the first streets, which are drawn finer
const SQUARE = [CENTRE[0] - 38, CENTRE[1] + 46];

// ---------------------------------------------------------------- what stands in it

function town() {
  const { water, major } = plan(), cell = 2, road = field(cell, 9), front = field(cell, 9);
  for (const s of streets) { road.add(s.p, HALF[s.c]); front.add(s.p, FRONT[s.c]); }
  const taken = new Uint8Array(road.w * road.h), houses = [], shops = [], lamps = [], trees = [], cars = [];
  // A house is a box with a roof: x y, long deep, turn height roof, seed kind
  const each = (x, y, l, d, w, shrink, f) => { const c = Math.cos(w), s = Math.sin(w), nx = Math.max(2, Math.ceil(l / 1.8)), ny = Math.max(2, Math.ceil(d / 1.8)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const u = (i / nx - .5) * (l - shrink), v = (j / ny - .5) * (d - shrink); if (f(x + u * c - v * s, y + u * s + v * c) === false) return false; } return true; };
  const cellAt = (x, y) => { const i = Math.floor((x - EAST[0]) / cell), j = Math.floor((y - NORTH[0]) / cell); return i < 0 || j < 0 || i >= road.w || j >= road.h ? -1 : j * road.w + i; };
  function house(x, y, l, d, w, h, roof, kind, slack = .8) { if (!each(x, y, l, d, w, 1.4, (a, b) => { const o = cellAt(a, b); return o >= 0 && !taken[o] && front.v[o] > -slack && water.get(a, b) > 9 && inPark(a, b) > 1.02; })) return false; each(x, y, l, d, w, .6, (a, b) => { const o = cellAt(a, b); if (o >= 0) taken[o] = 1; }); houses.push(x, y, l, d, w, h, roof, rnd(), kind, 0); if (s_near(x, y)) tops(x, y, l, d, w, h, roof, kind); return true; }
  // What stands on a roof: chimneys, stair heads, boxes of the air conditioning.
  const s_near = (x, y) => Math.hypot(x - NEAR[0], y - NEAR[1]) < 900, bit = (x, y, l, d, w, top, low = 0) => houses.push(x, y, l, d, w, top - low, 0, rnd(), 5, low);
  function tops(x, y, l, d, w, h, roof, kind) { const c = Math.cos(w), s = Math.sin(w), put = (u, v, a, b, z) => bit(x + u * c - v * s, y + u * s + v * c, a, b, w, z, h - 1); if (kind === 3) return; if (roof > 0) { for (let i = 0; i < 2; i++) if (rnd() < .8) put((i - .5) * l * among(.5, .9), among(-.12, .12) * d, among(1.2, 2.2), .7, h + roof + among(.6, 1.4)); } else { if (rnd() < .8) put(among(-.3, .3) * l, among(-.2, .2) * d, among(2.6, 4.5), 2.8, h + 2.5); for (let i = 0; i < 4; i++) if (rnd() < .6) put(among(-.42, .42) * l, among(-.36, .36) * d, among(.8, 1.8), among(.8, 1.5), h + among(.7, 1.3)); } }
  // The church and the lit pitches first, they need their room.
  const [cx, cy] = SQUARE; house(cx + 4, cy + 3, 34, 13, .35, 17, 9, 3, 99); house(cx + 4 - 21 * Math.cos(.35), cy + 3 - 21 * Math.sin(.35), 8, 8, .35, 41, 17, 3, 99); house(cx + 10, cy + 5, 9, 25, .35, 16, 8, 3, 99);
  for (const s of [...streets].sort((a, b) => a.c - b.c || (a.k === "word" ? -1 : 0))) {
    const p = s.p, mid = p[p.length >> 1], cellN = cellOf(...mid), away = Math.hypot(mid[0], mid[1] - 200), old = s.c === 2, mood = hash2(cellN, 3), inner = away < 1500 + 900 * mood, slab = !inner && mood > .62, villa = !inner && mood < .35;
    for (const side of [-1, 1]) {
      let i = 0, u = 0, left = among(2, 9); const step = (d) => { while (d > 0) { if (i >= p.length - 1) return false; const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), r = l - u; if (d < r) { u += d; return true; } d -= r; i++; u = 0; } return true; };
      const here = () => { const a = p[Math.min(i, p.length - 2)], b = p[Math.min(i + 1, p.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = u / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
      while (step(left)) {
        const l = old ? among(6, 11) : villa ? among(9, 13) : slab && rnd() < .5 ? among(34, 60) : among(12, 23), d = old ? among(8, 12) : villa ? among(8, 11) : among(11, 14), mark = [i, u]; if (!step(l / 2)) break;
        const [x, y, w] = here(), set = FRONT[s.c] + d / 2 + (villa ? among(2, 5) : slab ? among(2, 9) : 0) + .4, nx = -Math.sin(w) * side, ny = Math.cos(w) * side;
        const tall = old ? among(8, 14) : villa ? among(5, 7.5) : slab ? (l > 30 ? among(18, 38) : among(9, 16)) : 14 + 3.2 * Math.floor(rnd() * 2.6 + (s.c === 0 ? .9 : 0)), flat = !old && !villa && (slab || hash2(cellN, 9) * .6 + rnd() * .5 > .62), roof = flat ? 0 : old ? among(4, 6) : villa ? among(2.4, 4) : among(3, 5);
        const shop = rnd() < (s.c === 0 ? .42 : old ? .10 : .03), kind = (old ? 2 : villa ? 1 : flat ? 4 : 0) + (shop ? .5 : 0), built = rnd() > (villa ? .12 : .04) && house(x + nx * set, y + ny * set, l, d, w + (side > 0 ? 0 : Math.PI), tall, roof, kind);
        if (built && shop) shops.push([x + nx * (FRONT[s.c] - 1.2), y + ny * (FRONT[s.c] - 1.2), rnd() < .3 ? 1 : 2, among(.10, .30)]);
        if (built) { // something in the yard behind
          if (!old && rnd() < (villa ? .10 : .42)) { const far = set + d / 2 + among(7, 15), dl = among(7, 14), dd = among(6, 11); house(x + nx * far, y + ny * far, dl, dd, w + (rnd() < .4 ? Math.PI / 2 : 0), villa ? 3 : among(4, 13), rnd() < .5 ? 0 : 2.4, villa ? 1 : 4); }
          if (rnd() < (old ? .15 : .75)) { const far = set + d / 2 + among(4, 18), a = among(-l / 2, l / 2); trees.push([x + nx * far + Math.cos(w) * a, y + ny * far + Math.sin(w) * a, among(2.2, 4.6)]); }
          left = l / 2 + (villa ? among(3, 9) : slab ? among(4, 16) : rnd() < .05 ? 7 : .15);
        } else { i = mark[0]; u = mark[1]; left = 4; }
      }
    }
  }
  // Lamps, trees and cars along the kerbs.
  const free = (x, y, less = 0) => road.get(x, y) > less;
  streets.forEach((s, n) => {
    const c = s.c, p = s.p, gap = [31, 33, 27][c], cellN = cellOf(...p[p.length >> 1]), rich = c === 0 ? (s.k === "word" ? 1.15 : s.k === "later" ? .8 : s.k === "artery" ? 1.05 : among(.6, 1.05)) : c === 2 ? 1.5 : mix(.42, 1.25, clamp(hash2(cellN, 77) * 1.3 - .15 + .5 * (1 - Math.hypot(...p[p.length >> 1]) / 1900))), tint = c === 2 ? 2 : c === 0 ? (s.k === "word" ? 0 : s.k === "later" ? (hash2(cellN, 33) < .24 ? 1 : 0) : hash2(cellN, 21) < .16 ? 1 : 0) : hash2(cellN, 33) < .24 ? 1 : hash2(cellN, 33) < .36 ? 2 : 0, planted = s.k === "word" ? .8 : c === 0 ? hash2(n, 5) * 1.3 : c === 1 ? hash2(cellN, 41) * .7 - .1 : -1; let far = gap * .4, next = 6, plant = 9, l0 = 0, k = 0;
    for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = Math.atan2(b[1] - a[1], b[0] - a[0]), put = (d, off) => [a[0] + (b[0] - a[0]) * d / l - Math.sin(w) * off, a[1] + (b[1] - a[1]) * d / l + Math.cos(w) * off];
      for (; far < l; far += gap) { k++; const sides = c === 0 ? [k % 2 ? 1 : -1] : [cellN % 2 ? 1 : -1]; for (const side of sides) { const q = put(far, side * (HALF[c] + (c === 2 ? .6 : .9))); if (free(...q, -.75)) lamps.push([q[0], q[1], [8.2, 6, 4.2][c], tint, rich * (tint === 1 ? .6 : 1) * among(.85, 1.15), w + (side > 0 ? -Math.PI / 2 : Math.PI / 2), c]); } }
      for (; next < l; next += 5.6) for (const side of [-1, 1]) if (c < 2 && rnd() < (c ? .62 : .72)) { const q = put(next, side * (HALF[c] - 1.05)); if (road.get(...q) < -.4 && road.get(...q) > -2.2 && water.get(...q) > 0 && [-7, -3.5, 0, 3.5, 7].every((e) => road.get(...put(next + e, side * (HALF[c] + 1.6))) > .4)) cars.push([q[0], q[1], w + (side > 0 ? Math.PI : 0) + among(-.03, .03), rnd()]); }
      for (; plant < l; plant += among(8, 13)) for (const side of [-1, 1]) if (rnd() < planted) { const q = put(plant, side * (HALF[c] + 2.1)); if (free(...q, 1.2) && water.get(...q) > 2 && lamps.slice(-3).every((m) => Math.hypot(m[0] - q[0], m[1] - q[1]) > 4)) trees.push([...q, among(2.3, 4)]); }
      far -= l; next -= l; plant -= l; }
  });
  for (const [a, b, r, s, w] of parks) { const n = r * s / 60; for (let i = 0; i < n; i++) { const t = among(0, 6.283), q = Math.sqrt(rnd()) * 1.05, u = Math.cos(t) * q * r, v = Math.sin(t) * q * s, x = a + u * Math.cos(w) - v * Math.sin(w), y = b + u * Math.sin(w) + v * Math.cos(w); if (inPark(x, y) < .98 && !onPitch(x, y, 5) && free(x, y, 3) && front.get(x, y) > 0 && smooth(x / 45, y / 45) > .34) trees.push([x, y, among(3, 6)]); }
    for (let i = 0; i < 26; i++) { const k = i / 25 * 2 - 1, u = k * r * .9, v = Math.sin(k * 4 + a) * s * .4, x = a + u * Math.cos(w) - v * Math.sin(w), y = b + u * Math.sin(w) + v * Math.cos(w); if (inPark(x, y) < .95 && !onPitch(x, y, 4)) lamps.push([x, y, 4.2, 2, .8, 0, 3]); } }
  return { houses, shops, lamps, trees, cars, road, front, water, major, taken };
}
// ---------------------------------------------------------------- the graphics card

const W = 1080, H = 1920, glass = new OffscreenCanvas(W, H), gl = glass.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend"); gl.getExtension("OES_texture_float_linear");
const HEAD = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    #define PI 3.14159265
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float hash(float n) { return hash(vec2(n * .173, n * .719 + 3.1)); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 7.) * .28 + noise(p * 4.1 + 13.) * .22; }
    uniform mat4 lens; uniform vec3 eye; uniform float unit, seconds;       // unit: how large a pixel is at a distance of 1 m
    const vec2 CORNER = vec2(${EAST[0].toFixed(1)}, ${NORTH[0].toFixed(1)}), SPAN = vec2(${WIDE.toFixed(1)}, ${HIGH.toFixed(1)}), NEAR = vec2(${NEAR.map((x) => x.toFixed(2))});
    const float NEARBY = ${NEARBY.toFixed(1)};
    const vec3 MOON = vec3(-.52, .42, .74);
    vec3 tint(float k) { return k < .5 ? vec3(1., .40, .075) : k < 1.5 ? vec3(.86, .95, 1.) : vec3(1., .69, .36); }      // sodium, white, warm
    `;
function program(vs, fs) {
  const p = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, HEAD + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + (HEAD + code).split("\n").map((l, i) => i + 1 + " " + l).filter((l) => (gl.getShaderInfoLog(s).match(/0:(\d+)/g) || []).some((m) => l.startsWith(m.slice(2) + " "))).join("\n").slice(0, 900)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; let unit = 0; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), name = a.name.replace("[0]", ""), at = gl.getUniformLocation(p, a.name); u[name] = a.type === gl.SAMPLER_2D ? { at, slot: unit++ } : { at, set: { [gl.FLOAT]: "uniform1fv", [gl.FLOAT_VEC2]: "uniform2fv", [gl.FLOAT_VEC3]: "uniform3fv", [gl.FLOAT_VEC4]: "uniform4fv", [gl.INT]: "uniform1iv" }[a.type], mat: a.type === gl.FLOAT_MAT4 }; }
  return { p, u, use(values) { gl.useProgram(p); this.set(values); return this; }, set(values) { for (const k in values) { const q = u[k]; if (!q) continue; const v = values[k]; if (q.slot !== undefined) { gl.activeTexture(gl.TEXTURE0 + q.slot); gl.bindTexture(gl.TEXTURE_2D, v.t || v); gl.uniform1i(q.at, q.slot); } else if (q.mat) gl.uniformMatrix4fv(q.at, false, v); else gl[q.set](q.at, typeof v === "number" ? [v] : v); } return this; } };
}
function picture(w, h, inside, format, type, data = null, mips = false) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (data && data.getContext) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, type, data.canvas || data); else gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (mips && data) gl.generateMipmap(gl.TEXTURE_2D); return t; }
function target(w, h, inside, format, type, mips = false, depth = false) { const t = picture(w, h, inside, format, type, null, mips), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { const d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no such picture"); return { t, f, w, h, mips() { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } }; }
const onto = (a) => { gl.bindFramebuffer(gl.FRAMEBUFFER, a ? a.f : null); gl.viewport(0, 0, a ? a.w : W, a ? a.h : H); };
const store = (data, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
// A shape, and a list of places where it stands, sorted by tile, so that only what is in view is drawn.
const TILE = 392, TX = Math.ceil(WIDE / TILE), TY = Math.ceil(HIGH / TILE);
function sorted(list, size) { const n = list.length / size, where = new Int32Array(n), count = new Int32Array(TX * TY + 1); for (let i = 0; i < n; i++) { const x = Math.min(TX - 1, Math.max(0, Math.floor((list[i * size] - EAST[0]) / TILE))), y = Math.min(TY - 1, Math.max(0, Math.floor((list[i * size + 1] - NORTH[0]) / TILE))); where[i] = y * TX + x; count[where[i] + 1]++; } for (let i = 1; i < count.length; i++) count[i] += count[i - 1]; const out = new Float32Array(list.length), next = count.slice(); for (let i = 0; i < n; i++) { const o = next[where[i]]++ * size; for (let k = 0; k < size; k++) out[o + k] = list[i * size + k]; } return { data: out, from: count }; }
// shape: numbers by point, `own` floats each; places: `size` floats each, handed over as vec4s from slot 4 on
function things(shape, own, list, size) { const { data, from } = sorted(list, size), a = gl.createVertexArray(), s = store(shape), b = store(data), n = shape.length / own; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, s); for (let k = 0, o = 0; o < own; k++, o += 4) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, Math.min(4, own - o), gl.FLOAT, false, own * 4, o * 4); }
  const slots = Math.ceil(size / 4); for (let k = 0; k < slots; k++) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribDivisor(4 + k, 1); }
  return { n, draw(tiles, mode = gl.TRIANGLES) { gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const i of tiles) { const c = from[i + 1] - from[i]; if (!c) continue; for (let k = 0; k < slots; k++) gl.vertexAttribPointer(4 + k, Math.min(4, size - k * 4), gl.FLOAT, false, size * 4, (from[i] * size + k * 4) * 4); gl.drawArraysInstanced(mode, 0, n, c); } }, all(mode = gl.TRIANGLES) { gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let k = 0; k < slots; k++) gl.vertexAttribPointer(4 + k, Math.min(4, size - k * 4), gl.FLOAT, false, size * 4, k * 16); gl.drawArraysInstanced(mode, 0, n, data.length / size); } }; }
const QUAD = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
const full = gl.createVertexArray(); gl.bindVertexArray(full); { const b = store(QUAD); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
const cover = () => { gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 6); };
const FLAT = `layout(location = 0) in vec2 p; out vec2 at; void main() { at = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

// ---------------------------------------------------------------- worked out once: how far it is to the kerb, and what the lamps give the ground

const MW = 3584, MH = 4096;
function survey(T) {
  const seg = []; for (const s of streets) for (let i = 0; i < s.p.length - 1; i++) seg.push(...s.p[i], ...s.p[i + 1], HALF[s.c], FRONT[s.c], s.c, 0);
  const kerbs = target(MW, MH, gl.RG16F, gl.RG, gl.HALF_FLOAT), all = things(QUAD, 2, seg, 8);
  const near = program(`layout(location = 0) in vec2 q; layout(location = 4) in vec4 ab; layout(location = 5) in vec4 w; out vec2 p; flat out vec4 e; flat out vec2 r;
      void main() { vec2 d = ab.zw - ab.xy; float l = length(d); d /= l; vec2 n = vec2(-d.y, d.x), m = (ab.xy + ab.zw) * .5; p = m + d * q.x * (l * .5 + 34.) + n * q.y * 34.; e = ab; r = w.xy; gl_Position = vec4((p - CORNER) / SPAN * 2. - 1., 0., 1.); }`,
    `in vec2 p; flat in vec4 e; flat in vec2 r; out vec4 c; void main() { vec2 d = e.zw - e.xy, q = p - e.xy; float k = clamp(dot(q, d) / dot(d, d), 0., 1.); float l = length(q - d * k); c = vec4(l - r.x, l - r.y, 0., 1.); }`);
  onto(kerbs); gl.clearColor(32, 32, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MIN); near.use({}); all.all(); gl.blendEquation(gl.FUNC_ADD);
  // Water, parks and the mood of each quarter, coarser.
  const w = WIDE / 4, h = HIGH / 4, m = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = EAST[0] + (i + .5) * 4, y = NORTH[0] + (j + .5) * 4, o = (j * w + i) * 4; m[o] = Math.max(0, Math.min(255, (T.water.get(x, y) + 32) * 4)); m[o + 1] = Math.max(0, Math.min(255, (1.3 - inPark(x, y)) * 400)); m[o + 3] = Math.max(0, Math.min(255, (1.02 - inOld(x, y)) * 4000)); }
  const kinds = picture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, m);
  // Every lamp as a pool. Walls keep it out of the yards.
  const pools = []; for (const [x, y, w] of pitches) for (const u of [-40, -14, 14, 40]) for (const v of [-24, 0, 24]) pools.push(x + u * Math.cos(w) - v * Math.sin(w), y + u * Math.sin(w) + v * Math.cos(w), 14, 1, 1.5, 1, 0, 0);
  for (let i = 0; i < 9; i++) pools.push(SQUARE[0] + 26 * Math.cos(i * .698), SQUARE[1] + 20 * Math.sin(i * .698), 5, 2, 1.1, 1, 0, 0);
  for (const [x, y, z, k, v, , c] of T.lamps) pools.push(x, y, z, k, v * [1.25, .85, .6, .32][c], c === 3 ? 1 : 0, 0, 0);
  for (const [x, y, k, v] of T.shops) pools.push(x, y, 2.4, k, v, 0, 0, 0);
  const light = target(MW, MH, gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT, true), glow = things(QUAD, 2, pools, 8);
  const pour = program(`layout(location = 0) in vec2 q; layout(location = 4) in vec4 a; layout(location = 5) in vec4 b; out vec2 p; flat out vec4 l; flat out vec4 m; void main() { l = a; m = b; p = a.xy + q * a.z * 4.6; gl_Position = vec4((p - CORNER) / SPAN * 2. - 1., 0., 1.); }`,
    `in vec2 p; flat in vec4 l; flat in vec4 m; uniform sampler2D kerbs; out vec4 c; void main() { float r = length(p - l.xy) / l.z, f = pow(1. + r * r * .85, -2.) * smoothstep(4.6, 2.6, r); float g = texture(kerbs, (p - CORNER) / SPAN).g; f *= mix(1. - .94 * smoothstep(.5, 5., g), 1., m.y); c = vec4(tint(l.w) * f * m.x * 9., 1.); }`);
  onto(light); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.blendFunc(gl.ONE, gl.ONE); pour.use({ kerbs }); glow.all(); light.mips();
  // The first streets again, finer, with the shadows of cars and trees.
  const fine = target(2048, 2048, gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT, true), shade = program(`layout(location = 0) in vec2 q; uniform vec4 lamp; out vec2 p; void main() { p = lamp.xy + q * lamp.z * 4.6; gl_Position = vec4((p - NEAR) / NEARBY, 0., 1.); }`,
    `in vec2 p; uniform vec4 lamp; uniform vec3 power; uniform vec4 cars[24]; uniform vec4 trees[12]; uniform sampler2D kerbs; out vec4 c;
       void main() { float r = length(p - lamp.xy) / lamp.z, f = pow(1. + r * r * .85, -2.) * smoothstep(4.6, 2.6, r), g = texture(kerbs, (p - CORNER) / SPAN).g; f *= mix(1. - .94 * smoothstep(.5, 5., g), 1., power.y);
         float open = 0.; if (f > 1e-4) for (int s = 0; s < 6; s++) { float w = (float(s) + .5) * 1.0472; vec3 o = vec3(p, .02), d = vec3(lamp.xy + vec2(cos(w), sin(w)) * .32, lamp.z) - o; float v = 1.;
           for (int i = 0; i < 24; i++) { vec4 k = cars[i]; if (k.w < .5) break; vec2 e = vec2(cos(k.z), sin(k.z)), a = o.xy - k.xy; vec3 q = vec3(dot(a, e), dot(a, vec2(-e.y, e.x)), o.z - .16), u = vec3(dot(d.xy, e), dot(d.xy, vec2(-e.y, e.x)), d.z); u += 1e-5;
             for (int b = 0; b < 2; b++) { vec3 half_ = b == 0 ? vec3(2.15, .87, .34) : vec3(1.15, .74, .62), mid = b == 0 ? vec3(0, 0, .36) : vec3(-.25, 0, .62); vec3 t1 = (mid - half_ - q) / u, t2 = (mid + half_ - q) / u, lo = min(t1, t2), hi = max(t1, t2); float n = max(max(lo.x, lo.y), max(lo.z, 0.)), m = min(min(hi.x, hi.y), min(hi.z, 1.)); if (n < m) v = 0.; } }
           for (int i = 0; i < 12; i++) { vec4 k = trees[i]; if (k.z < .1) break; vec3 a = vec3(k.xy, k.w) - o; float t = clamp(dot(a, d) / dot(d, d), 0., 1.); float x = length(a - d * t) / k.z; float leaf = noise(p * 2.6 + float(s) * .4) * .6 + noise(p * 6.) * .4; v *= mix(1., .40 + .5 * smoothstep(.45, .70, leaf), smoothstep(1.05, .75, x)); if (t > .02) { vec2 b = k.xy - o.xy; float z = clamp(dot(b, d.xy) / dot(d.xy, d.xy), 0., 1.); if (length(b - d.xy * z) < .17 && d.z * z < k.w) v = 0.; } }
           open += v; }
         c = vec4(tint(lamp.w) * f * power.x * 9. * open / 6., 1.); }`);
  onto(fine); gl.clear(gl.COLOR_BUFFER_BIT); shade.use({ kerbs });
  for (let i = 0; i < pools.length; i += 8) { const [x, y, z, k, v, park] = pools.slice(i, i + 8); if (Math.abs(x - NEAR[0]) > NEARBY + 40 || Math.abs(y - NEAR[1]) > NEARBY + 40) continue; const by = (a) => Math.hypot(a[0] - x, a[1] - y), cars = T.cars.filter((c) => by(c) < 24).sort((a, b) => by(a) - by(b)).slice(0, 24).flatMap((c) => [c[0], c[1], c[2], 1]), trees = z < 3 ? [] : T.trees.filter((c) => by(c) < 20 && by(c) > .5).sort((a, b) => by(a) - by(b)).slice(0, 12).flatMap((c) => [c[0], c[1], c[2], 2.6 + c[2] * .95]); while (cars.length < 96) cars.push(0); while (trees.length < 48) trees.push(0); shade.set({ lamp: [x, y, z, k], power: [v, park, 0], cars, trees }); cover(); }
  fine.mips(); gl.disable(gl.BLEND); return { kerbs, kinds, light, fine };
}
// Paint, patches and water on the roadway of the first streets. Red: paint, green: tar and patches, blue: wet.
function roadway(T) {
  const N = 3072, c = new OffscreenCanvas(N, N), g = c.getContext("2d"), k = N / 2 / NEARBY; g.fillStyle = "rgb(0 128 0)"; g.fillRect(0, 0, N, N); g.setTransform(k, 0, 0, k, N / 2 - NEAR[0] * k, N / 2 - NEAR[1] * k);
  const line = (p, off, w, style, dash = [], cap = "butt") => { g.beginPath(); p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = q[0] - (b[1] - a[1]) / l * off, y = q[1] + (b[0] - a[0]) / l * off; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.lineWidth = w; g.strokeStyle = style; g.setLineDash(dash); g.lineCap = cap; g.stroke(); };
  const close = streets.filter((s) => s.c < 2 && s.p.some((q) => Math.abs(q[0] - NEAR[0]) < NEARBY + 20 && Math.abs(q[1] - NEAR[1]) < NEARBY + 20)); g.globalCompositeOperation = "lighter";
  for (const s of close) if (s.c === 0) { line(s.p, 0, .14, "rgb(230 0 0)", [3, 6]); for (const e of [-1, 1]) line(s.p, e * (HALF[0] - 2.15), .26, "rgb(105 0 0)"); }
  // Zebra stripes where a street comes in.
  for (const s of close) for (const o of close) if (s !== o && s.c === 0) for (const end of [o.p[0], o.p.at(-1)]) s.p.forEach((q, i) => { if (i && Math.hypot(q[0] - end[0], q[1] - end[1]) < 7 && !q.z) { q.z = 1; const a = s.p[i - 1], w = Math.atan2(q[1] - a[1], q[0] - a[0]); g.save(); g.translate(q[0], q[1]); g.rotate(w); for (let y = -7; y < 7; y += 1.0) { g.fillStyle = "rgb(225 0 0)"; g.fillRect(9, y, 3.2, .5); } g.restore(); } });
  // Seams of tar, patches, and iron covers.
  let s0 = 77; const r = () => (s0 = s0 * 16807 % 2147483647) / 2147483647; g.globalCompositeOperation = "source-over";
  for (const s of close) { let l = 0; for (let i = 1; i < s.p.length; i++) { const [a, b] = [s.p[i - 1], s.p[i]], w = Math.atan2(b[1] - a[1], b[0] - a[0]); l = Math.hypot(b[0] - a[0], b[1] - a[1]); g.save(); g.translate(a[0], a[1]); g.rotate(w); g.globalCompositeOperation = "multiply"; if (r() < .10 * l / 3) { const v = 90 + r() * 90; g.fillStyle = `rgb(255 ${v} 255)`; g.fillRect(0, (r() * 2 - 1) * HALF[s.c] * .7, 2 + r() * 6, .8 + r() * 2.2); } g.globalCompositeOperation = "source-over"; if (r() < .10 * l / 3) { const y = (r() * 2 - 1) * HALF[s.c] * .55; g.fillStyle = "rgb(0 60 0)"; g.beginPath(); g.arc(0, y, .36, 0, 7); g.fill(); g.strokeStyle = "rgb(0 190 0)"; g.lineWidth = .07; g.stroke(); } g.restore(); } g.globalCompositeOperation = "multiply"; line(s.p, HALF[s.c] * .42, .09, "rgb(255 110 255)", [21, 4, 9, 7]); line(s.p, -HALF[s.c] * .5, .07, "rgb(255 120 255)", [13, 3, 31, 5]); g.globalCompositeOperation = "source-over"; }
  return picture(N, N, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c, true);
}

const ground = program(`layout(location = 0) in vec2 q; out vec3 p; void main() { p = vec3(eye.xy + q * 24000., 0.); gl_Position = lens * vec4(p, 1.); }`, `
    in vec3 p; uniform sampler2D paint; uniform vec4 body[28], sources[4]; uniform vec3 sourcetint[4]; uniform vec3 him; uniform float legs; uniform vec3 pitch[4]; ${AIR} ${FIELD} out vec4 c;
    // How much of a lamp one sees from here past his arms and legs.
    float past(vec3 o, vec3 to) { float v = 1.; vec3 d = to - o; float dd = dot(d, d); for (int i = 0; i < 14; i++) { vec3 a = body[i * 2].xyz - o, e = body[i * 2 + 1].xyz - body[i * 2].xyz; float r = body[i * 2].w, ee = dot(e, e) + 1e-6, de = dot(d, e), ad = dot(a, d), ae = dot(a, e), den = dd * ee - de * de, s = clamp((dd * (-ae) + ad * de) / max(den, 1e-6), 0., 1.), t = clamp((ad + s * de) / dd, 0., 1.); s = clamp((t * de - ae) / ee, 0., 1.); float x = length(a + e * s - d * t), soft = .012 + .085 * t * 3.; v = min(v, smoothstep(r - soft, r + soft, x)); } return v; }
    // Four soft looks at the paint and one sharp edge: no steps along a slanting line.
    vec4 paintAt(vec2 u) { vec2 h = .75 / vec2(textureSize(paint, 0)); vec4 m = (texture(paint, u + h * vec2(1, .4)) + texture(paint, u + h * vec2(-.4, 1)) + texture(paint, u - h * vec2(1, .4)) + texture(paint, u + h * vec2(.4, -1))) * .25; m.r = smoothstep(.06, .50, m.r); return m; }
    void main() {
      vec3 d = p - eye; float far = length(d), px = unit * far * far / eye.z, lod = max(0., log2(px / 1.75)); vec2 q = p.xy;
      vec2 k = kerb(q); vec4 m = texture(kinds, (q - CORNER) / SPAN); vec2 in_ = step(CORNER, q) * step(q, CORNER + SPAN); float inside = in_.x * in_.y, water = m.r * 64. - 32., park = smoothstep(.25, .5, m.g), old = smoothstep(.3, .7, m.a), e = max(px * .7, .04);
      float close = smoothstep(.12, .03, px), mid = smoothstep(1.2, .3, px), broad = fbm(q * .045), blot = fbm(q * .31), fine_ = close > 0. ? noise(q * 9.) * .5 + noise(q * 23.) * .5 : .5, tooth = close > 0. ? noise(q * 61.) : .5;
      vec2 nq = (q - NEAR) / NEARBY; float here = step(max(abs(nq.x), abs(nq.y)), .97); vec4 mark = here > .5 ? paintAt(nq * .5 + .5) : vec4(0., .502, 0., 1.);
      // Yard, pavement, roadway, water: one over the other.
      vec3 yard = mix(vec3(.040, .043, .036), vec3(.024, .036, .020), smoothstep(.40, .6, blot)) * (.7 + .6 * noise(q * 1.7)); yard = mix(yard, vec3(.020, .034, .016) * (.75 + .5 * blot + .3 * noise(q * .9)), park);
      vec2 sq = q * vec2(1.25, 1.9); sq.x += .5 * mod(floor(sq.y), 2.); vec2 slab = abs(fract(sq) - .5); float joint = close * max(smoothstep(.470, .488, slab.x), smoothstep(.455, .482, slab.y)); vec3 walk = vec3(.125, .121, .113) * (.82 + .3 * blot + .16 * (hash(floor(sq)) - .5) * mid) * (1. - .35 * joint) * (.9 + .2 * fine_);
      vec3 tar = vec3(.058, .060, .063) * (.70 + .42 * broad + .28 * blot) * (.84 + .32 * fine_) * (.86 + .28 * tooth) * mark.g * 2.; vec3 stones = vec3(.085, .080, .074) * (.7 + .5 * mid * noise(q * 6.) + .3 * blot); tar = mix(tar, stones, old);
      float gutter = smoothstep(-2.6, -.2, k.r), wet = smoothstep(mix(.50, .40, mid), mix(.74, .62, mid), fbm(q * .10 + 3.) * .72 + .16 * noise(q * .55) + .12 * noise(q * 2.3) + .16 * gutter); tar *= mix(1., mix(.60, .40, mid), wet); tar = mix(tar, vec3(.58, .57, .53) * (.55 + .5 * fine_), mark.r * (.50 + .40 * noise(q * 4.)) * step(k.r, 0.));
      vec3 a = mix(walk, yard, smoothstep(-e, e, k.g)); float road = smoothstep(e, -e, k.r); a = mix(a, vec3(.20, .195, .18), mid * smoothstep(.30 + e, .30 - e, k.r) * (1. - road)); a = mix(a, tar, road);
      // Shadow at the foot of the houses, and leaves in the gutter.
      a *= 1. - .45 * smoothstep(-1.6, 0., k.g) * (1. - road); a = mix(a, vec3(.10, .080, .036) * (.4 + tooth), close * .45 * road * smoothstep(-.7, -.1, k.r) * smoothstep(.55, .75, noise(q * 3.1)));
      for (int i = 0; i < 4; i++) { vec2 r = q - pitch[i].xy; if (dot(r, r) > 5000.) continue; float s = sin(pitch[i].z), o = cos(pitch[i].z); r = vec2(r.x * o + r.y * s, r.y * o - r.x * s); vec2 g = abs(r); float on = step(g.x, 55.) * step(g.y, 37.); vec3 grass = vec3(.045, .115, .035) * (.9 + .2 * step(.5, fract(r.x / 13.))); float w = max(.12, px * .6), l = min(min(abs(g.x - 52.5) + step(34., g.y) * 9., abs(g.y - 34.) + step(52.5, g.x) * 9.), min(g.x, abs(length(r) - 9.15))); l = min(l, max(abs(g.x - 36.), (g.y - 20.) * 9.)); l = min(l, max(abs(g.y - 20.), (36. - g.x) * 9.) + step(52.5, g.x) * 9.); grass = mix(grass, vec3(.62), smoothstep(w * 1.6, w * .6, l) * min(1., .24 / w)); a = mix(a, grass, on); }
      vec3 L = lit(q, px);
      if (legs > .01) { vec2 r = q - him.xy; if (dot(r, r) < 400.) for (int i = 0; i < 4; i++) { vec4 s = sources[i]; if (s.w <= 0.) continue; float l = length(q - s.xy) / s.z, f = pow(1. + l * l * .85, -2.) * smoothstep(4.6, 2.6, l) * s.w; if (f < 1e-3) continue; float v = past(vec3(q, .01), s.xyz); L = max(L * .06, L - sourcetint[i] * f * (1. - v) * legs); } }
      L += torch(p); c = vec4(a * (L + SKY * 1.6), 0.);
      c.rgb += road * wet * SKY * mix(.10, .30, mid); c.a = road * mix(mix(.05, .10, mid), mix(.36, .85, mid), wet) * (1. - mark.r) + (1. - road) * .02 * step(k.g, 0.);
      float river = smoothstep(e * 2., -e * 2., water) * smoothstep(-e, e, k.g) * inside;
      if (river > 0.) { vec2 w = q * .06 + vec2(0, seconds * .05); float swell = fbm(w * vec2(1., 2.2)), wave = mid * (noise(q * .8 + seconds) - .5); vec3 deep = SKY * (.10 + .16 * swell + .10 * wave) + lamps(q, 5.5) * .006; vec2 away = normalize(q - eye.xy); for (int i = 0; i < 9; i++) { float s = 5. + float(i) * 8.; vec2 o = away * s + vec2(away.y, -away.x) * (noise(vec2(dot(q, away) * .22 + seconds * .6, float(i) + 3.)) - .5) * (3. + s * .10); if (texture(kinds, (q + o - CORNER) / SPAN).r > .5) deep += min(lamps(q + o, 1.2), 5.) * .030 * exp(-s / 34.) * (.35 + 1.3 * noise(vec2(dot(q, away) * .35 - seconds, dot(q, vec2(away.y, -away.x)) * .05))); } float quay = smoothstep(-3.5, 0., water); deep *= 1. - .7 * quay; c = mix(c, vec4(deep, 3.4 + 2. * swell), river); }
      c.rgb = mix(vec3(.004, .007, .008) * (.6 + .8 * broad), c.rgb, inside); if (inside < .5) c.a = 0.;
      c.rgb = haze(c.rgb, p);
    }`);

// A house: four walls and two slopes of roof. Which windows are lit is thrown once for each flat, not for each window.
const HOUSE = (() => { const o = [], tri = (n, ...p) => p.forEach((q) => o.push(...q, ...n)), box = (n, a, b, c, d) => { tri(n, a, b, c); tri(n, a, c, d); };
  box([0, -1, 0], [-.5, -.5, 0], [.5, -.5, 0], [.5, -.5, 1], [-.5, -.5, 1]); box([0, 1, 0], [.5, .5, 0], [-.5, .5, 0], [-.5, .5, 1], [.5, .5, 1]);
  for (const s of [-1, 1]) { const x = s * .5; box([s, 0, 0], [x, -.5 * s, 0], [x, .5 * s, 0], [x, .5 * s, 1], [x, -.5 * s, 1]); tri([s, 0, 0], [x, -.5 * s, 1], [x, .5 * s, 1], [x, 0, 2]); box([0, s, 1], [-.5, .5 * s, 1], [.5, .5 * s, 1], [.5, 0, 2], [-.5, 0, 2]); } return new Float32Array(o); })();
const PLACE = `layout(location = 0) in vec4 v; layout(location = 1) in vec2 v2; layout(location = 4) in vec4 a; layout(location = 5) in vec4 b; layout(location = 6) in vec2 kind;`;
const houses = program(`${PLACE} out vec3 p, own; out vec3 n; flat out vec3 size; flat out vec4 id;
    void main() { vec3 q = v.xyz, m = vec3(v.w, v2); size = vec3(a.zw, b.y); id = vec4(b.w, kind.x, b.z, 0.); float over = q.z > .5 && m.z > .5 ? .35 : 0.; q.xy *= a.zw + over * vec2(.0, 2.); own = vec3(q.xy, q.z < .5 ? 0. : q.z < 1.5 ? b.y - over * b.z / max(1., a.w * .5) : b.y + b.z); if (m.z > .5) m = normalize(vec3(0., m.y * b.z, a.w * .5));
      float c = cos(b.x), s = sin(b.x); mat2 r = mat2(c, s, -s, c); p = vec3(a.xy + r * q.xy, own.z + kind.y); n = vec3(r * m.xy, m.z); gl_Position = lens * vec4(p, 1.); }`, `
    in vec3 p, own, n; flat in vec3 size; flat in vec4 id; ${AIR} ${FIELD} out vec4 c;
    vec3 glow(float k) { return k < .52 ? vec3(1., .60, .25) : k < .74 ? vec3(1., .74, .42) : k < .88 ? vec3(1., .88, .70) : k < .95 ? vec3(1., .46, .16) : vec3(.50, .74, 1.); }
    void main() {
      vec3 m = normalize(n), d = p - eye; float far = length(d), px = unit * far / max(.25, dot(m, -d / far)), seed = id.x, kind = floor(id.y), shop = fract(id.y) * 2., close = smoothstep(.10, .025, px), mid = smoothstep(1.1, .25, px); vec3 a, shine = vec3(0.); float lod = max(0., log2(px / 1.75)); vec3 L; float gloss = 0.;
      float moon = max(0., dot(m, MOON));
      if (m.z < .3) {
        bool end = abs(own.x) > size.x * .5 - .02 && abs(own.y) < size.y * .5 - .001; float u = end ? own.y : own.x, wide = end ? size.y : size.x, z = own.z, sideof = end ? sign(own.x) + 7. : sign(own.y);
        float tone = hash(seed * 7.1); a = tone < .3 ? vec3(.34, .29, .22) : tone < .5 ? vec3(.25, .24, .23) : tone < .7 ? vec3(.24, .125, .085) : tone < .85 ? vec3(.36, .33, .29) : vec3(.27, .21, .13); if (kind == 4.) a = mix(a, vec3(.27, .27, .26), .6);
        a *= .80 + .26 * fbm(vec2(u * .5, z * .35) + seed * 50.) + .14 * (close > 0. ? noise(vec2(u, z) * 7.) : .5); 
        vec2 street = kerb(p.xy + m.xy * 3.5); float faces = smoothstep(1., -1., street.y);
        L = lit(p.xy + m.xy * 3.2, max(px, 3.)) * exp(-max(z - 5.5, 0.) / 4.8) * (.18 + .30 * faces);
        if (kind == 5.) { a *= .6; L *= .0; } else if (kind == 3.) { L += vec3(1., .74, .42) * 6.5 * exp(-z / 30.) * (.8 + .4 * noise(vec2(u * .7, z * .2))); float w = abs(fract(u / 5.) - .5); a = mix(vec3(.36, .33, .27), vec3(.03), mid * smoothstep(.12, .09, w) * step(3., z) * step(z, size.z * .62)); }
        else {
          float floorh = kind == 2. ? 2.8 : 3.2, base = shop > .5 ? 4.1 : kind == 1. ? .6 : 1.1, bays = max(1., floor(wide / (kind == 2. ? 2.4 : 2.9))), bay = wide / bays, fx = (u + wide * .5) / bay, fz = (z - base) / floorh, col = floor(fx), row = floor(fz); vec2 g = vec2(fract(fx), fract(fz));
          float top = step(row, floor((size.z - base) / floorh) - .5) * step(0., fz), blind = end ? step(.42, hash(vec2(seed * 91., sideof))) : 1., many = .10 + .40 * hash(seed * 13.7), dwelling = hash(vec2(floor(col / (2. + floor(2. * hash(seed + row)))) + sideof * 17., row + seed * 331.)), lamp = step(dwelling, many) * (.35 + .65 * step(hash(vec2(col + seed * 71., row * 3.1 + sideof)), .72));
          vec2 hw = kind == 2. ? vec2(.20, .27) : vec2(.23, .31), q = abs(g - vec2(.5, .52)); float w = px / bay, h = px / floorh, in_ = smoothstep(hw.x + w, hw.x - w, q.x) * smoothstep(hw.y + h, hw.y - h, q.y) * top * blind, frame = close * (smoothstep(hw.x - .035, hw.x - .02, q.x) + smoothstep(hw.y - .028, hw.y - .014, q.y) + smoothstep(.016, .008, q.x)) * in_;
          // Inside: a lamp near the ceiling, curtains, sometimes only a slit.
          float k = hash(vec2(dwelling * 37., seed)), curtain = hash(vec2(col * 3.3 + seed * 17., row)); vec3 room = glow(k) * (.35 + 1.05 * hash(vec2(k * 77., 3.))) * mix(1., (.55 + .9 * smoothstep(.2, .85, g.y)) * (curtain < .45 ? .55 + .45 * smoothstep(.05, .22, abs(g.x - .5)) * (.8 + .4 * noise(vec2(g.x * 40., 2.))) : curtain < .6 ? smoothstep(.18, .10, abs(g.x - .5)) + .05 : 1.), close);
          float far_ = smoothstep(.35, .9, max(w, h)); a = mix(a, vec3(.018, .022, .026), in_ * .9 * (1. - lamp)); shine = room * lamp * in_ * 1.7; shine = mix(shine, vec3(1., .66, .34) * many * .16 * top * blind, far_);
          a = mix(a, vec3(.30, .29, .27), frame * .8 * (1. - lamp)); shine *= 1. - .85 * frame; a *= 1. - .35 * mid * top * blind * smoothstep(.05, .0, abs(q.y - hw.y - .02)) * step(q.x, hw.x + .05); a *= 1. + .35 * close * smoothstep(.10, .0, fz - floor(size.z / floorh - .4)) ;
          if (shop > .5 && z < 3.6 && faces > .3) { float s = smoothstep(.45, .7, z) * smoothstep(3.2, 3.0, z), part = floor(u / 4.2), bar = close * smoothstep(.47, .485, abs(fract(u / 2.1) - .5)); vec3 warm = seed < .3 ? vec3(.8, .92, 1.) : vec3(1., .72, .38); float goods = mix(.75, smoothstep(.25, .75, noise(vec2(u * 2.3, z * 2.1) + seed * 9.)) * .8 + .35 * step(2.5, z), close), sign_ = close * step(3.25, z) * step(z, 3.58); shine = warm * warm * s * (1. - bar * .9) * (.06 + .8 * goods * goods) * mix(1., .45, step(.7, hash(part + seed * 3.))); a = mix(a * .5, hash(seed * 8.) < .5 ? vec3(.04, .10, .10) : vec3(.16, .03, .025), sign_); }
          else if (z < 2.6 && faces > .5) { float door = smoothstep(.62, .58, abs(u - (hash(seed * 5.) - .5) * wide * .6)); a = mix(a, vec3(.05, .035, .025), door * mid); shine += vec3(1., .7, .4) * door * mid * smoothstep(2.1, 2.3, z) * .9; }
        }
        a *= .55 + .45 * smoothstep(0., 2.2, z); gloss = .3;
      } else {
        // From above: tiles or slate, skylights; or gravel, tar and the puddles of the last rain.
        L = lamps(p.xy, 5.) * .045; float tone = hash(seed * 3.3 + 1.);
        if (id.z > .1) { float up = (size.y * .5 - abs(own.y)) * length(vec2(size.y * .5, id.z)) / (size.y * .5); vec2 t = vec2(own.x / .24, up / .34); float row = floor(t.y), tile = hash(vec2(floor(t.x + .5 * mod(row, 2.)), row + seed * 100.)); a = tone < .55 ? vec3(.17, .070, .045) : tone < .8 ? vec3(.075, .078, .085) : vec3(.115, .085, .065);
          a *= .72 + .5 * fbm(own.xy * .35 + seed * 40.) + close * (.36 * (tile - .5) - .42 * smoothstep(.75, 1., fract(t.y))); a = mix(a, vec3(.05, .065, .03), .4 * smoothstep(.55, .8, fbm(own.xy * .6 + seed * 9.)) * step(.5, tone)); a = mix(a, a * 1.6 + .02, mid * smoothstep(.16, .06, abs(own.y)));
          vec2 cell = vec2(floor(own.x / 3.4), sign(own.y)), g = vec2(fract(own.x / 3.4) - .5, up - 1.7 - 1.1 * hash(cell + seed)); float has = step(hash(cell * 7. + seed * 57.), kind == 3. ? 0. : .30) * step(abs(own.x), size.x * .5 - 1.2), e = max(px, .02), in_ = has * smoothstep(.13 + e / 3.4, .13 - e / 3.4, abs(g.x)) * smoothstep(.60 + e, .60 - e, abs(g.y)), rim = has * smoothstep(.155 + e / 3.4, .15 - e / 3.4, abs(g.x)) * smoothstep(.70 + e, .69 - e, abs(g.y)); a = mix(a, vec3(.16), rim * (1. - in_)); float on = step(hash(cell * 3. + seed * 21.), .34); a = mix(a, vec3(.02), in_); shine = in_ * mix(SKY * 1.3, glow(hash(cell + seed * 5.)) * 1.2 * (.6 + .5 * smoothstep(-.6, .6, g.y)), on); }
        else { vec2 e = size.xy * .5 - abs(own.xy); float edge = min(e.x, e.y); a = mix(vec3(.105, .105, .10), vec3(.050, .052, .056), step(.5, tone)) * (.72 + .5 * fbm(own.xy * .30 + seed * 30.) + .16 * close * (noise(own.xy * 14.) - .5)); float seam = close * smoothstep(.04, .01, abs(fract(own.x / 1.05) - .5) * 1.05) * step(.5, tone); a *= 1. - .4 * seam; if (kind == 5.) { a *= 1.25; } else { float pool = smoothstep(.56, .62, fbm(own.xy * .17 + seed * 80.)) * smoothstep(.5, 1.1, edge); a *= 1. - .55 * pool; shine += SKY * .55 * pool; a = mix(a, vec3(.21, .205, .19), mid * smoothstep(.36, .30, edge)); a *= 1. - .5 * mid * smoothstep(1.3, .4, edge) * step(.36, edge); 
            vec2 g = fract(own.xy / vec2(5.2, 4.4)) - .5; vec2 cell = floor(own.xy / vec2(5.2, 4.4)); float dome = step(hash(cell + seed * 33.), .12) * smoothstep(.5, .4, max(abs(g.x) * 5.2, abs(g.y) * 4.4)) * step(1.2, edge); a = mix(a, vec3(.2), dome); shine += dome * glow(hash(cell)) * .9 * step(hash(cell * 5. + seed), .45); } }
        gloss = 1.;
      }
      c = vec4(a * (L + SKY * (.55 + .45 * m.z) + vec3(.045, .115, .145) * moon) + shine, 0.); c.rgb = haze(c.rgb, p);
    }`);

// A tree: leaves in tufts round a crown, or from far off a dome with holes in it.
function crown(n, size, seed) { const o = []; let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const z = 1 - 1.75 * (i + .5) / n, w = i * 2.39996 + r() * .6, q = Math.sqrt(Math.max(0, 1 - z * z)), k = .62 + .42 * Math.sqrt(r()), c = [Math.cos(w) * q * k, Math.sin(w) * q * k, z * k * .92], t = r() * 6.28, lean = .9 * (r() - .5), a = [Math.cos(t), Math.sin(t), lean], b = [-Math.sin(t), Math.cos(t), .9 * (r() - .5)], e = size * (.7 + .6 * r()); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(c[0] + (a[0] * x + b[0] * y) * e, c[1] + (a[1] * x + b[1] * y) * e, c[2] + (a[2] * x + b[2] * y) * e, i + .5, x, y); } return new Float32Array(o); }
const trees = program(`layout(location = 0) in vec4 v; layout(location = 1) in vec2 v2; layout(location = 4) in vec4 a; layout(location = 5) in vec4 near; out vec3 p, k; out vec2 uv; flat out vec2 id; flat out vec4 source; void main() { source = near; k = v.xyz; vec3 q = v.xyz * a.z; q.xy += .05 * sin(seconds * 1.3 + a.x + v.z * 3.) * v.z; p = vec3(a.xy + q.xy, 2.6 + a.z * .95 + q.z); uv = v2; id = vec2(v.w, a.w); gl_Position = lens * vec4(p, 1.); }`, `
    in vec3 p, k; in vec2 uv; flat in vec2 id; flat in vec4 source; ${AIR} ${FIELD} uniform float whole; out vec4 c;
    void main() { float far = length(p - eye), px = unit * far; vec2 g = uv * 2.6 + id.x * 7.3; float leaf = noise(g * 1.5) * .55 + noise(g * 3.7) * .45, edge = length(uv); if (leaf < mix(.40, .20, whole) + .32 * smoothstep(.55, 1.05, edge)) discard;
      vec3 a = mix(vec3(.040, .060, .018), vec3(.075, .070, .022), hash(id.x + id.y * 9.)) * (.6 + .8 * leaf) * mix(1., .75, id.y); float up = k.z * .5 + .5;
      vec3 L = lamps(p.xy, 1.5) * (.10 + .75 * exp(-max(0., p.z - 3.2) / 2.8)) * (.5 + .5 * smoothstep(.3, 1., length(k))); L += torch(p) * .6; if (source.w >= 0.) { vec3 h = source.xyz - p; float l = length(h); L += tint(source.w) * 11. / (.35 + l * l / 20.) * pow(max(0., .35 + .65 * dot(normalize(k), h / l)), 2.) * (.35 + .65 * smoothstep(.45, 1., length(k))) * (.35 + 1.1 * leaf); }
      c = vec4(a * (L + SKY * (.5 + 1.5 * up * up) + vec3(.026, .050, .060) * max(0., dot(normalize(k), MOON))), 0.); c.rgb *= mix(1., .55 + .7 * up, .7); c.rgb = haze(c.rgb, p); }`);

// A car, lofted: a waist, a cabin, and glass where the cabin leans.
function hull(nx, ny) {
  const s = (x, a, b) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, waist = (x) => .60 + .30 * s(x, 0, .10) + .06 * s(x, .1, .6) - .12 * s(x, .93, 1), roof = (x) => waist(x) + (1.45 - waist(x)) * s(x, .27, .43) * (1 - s(x, .80, .95)), side = (x) => .88 * (1 - .22 * (1 - s(x, 0, .09)) - .16 * s(x, .94, 1));
  const at = (i, j) => { const x = i / nx, h = waist(x), t = roof(x), w = side(x), k = Math.abs(j / ny * 2 - 1), e = j / ny < .5 ? -1 : 1, cab = s(x, .27, .43) * (1 - s(x, .80, .95)); let y, z; if (k > .8) { const q = (1 - k) / .2; y = w * (1 - .04 * (1 - q)); z = .22 + (h - .10 - .22) * q; } else if (k > .62) { const q = (.8 - k) / .18; y = w * (1 - .10 * q); z = h - .10 + .10 * q; } else if (k > .44) { const q = (.62 - k) / .18; y = w * (.90 - (.90 - .66) * q); z = h + (t - h - .05 * cab) * q; } else { y = w * .66 * k / .44; z = t - .05 * cab * (k / .44) ** 2; } return [(.5 - x) * 4.35, y * e, z, k, x, s(x, .27, .43) * (1 - s(x, .80, .95))]; };
  const o = [], n = (i, j) => { const a = at(Math.max(0, i - 1), j), b = at(Math.min(nx, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(ny, j + 1)), u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], m = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], l = Math.hypot(...m) || 1; return m.map((q) => q / l); };
  const put = (i, j) => o.push(...at(i, j), ...n(i, j)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { put(i, j); put(i + 1, j); put(i + 1, j + 1); put(i, j); put(i + 1, j + 1); put(i, j + 1); }
  for (const x of [0, nx]) for (let j = 1; j < ny - 1; j++) { put(x, 0); put(x, j); put(x, j + 1); } return new Float32Array(o);
}
const cars = program(`layout(location = 0) in vec4 v; layout(location = 1) in vec4 v1; layout(location = 2) in vec4 v2_; layout(location = 4) in vec4 a; layout(location = 5) in vec4 near; out vec3 p, own, n; out vec3 k; flat out vec2 id; flat out vec4 source;
    void main() { own = v.xyz; float c = cos(a.z), s = sin(a.z); mat2 r = mat2(c, s, -s, c); p = vec3(a.xy + r * own.xy, own.z); n = vec3(r * vec2(v1.z, v1.w), v2_.x); k = vec3(v.w, v1.xy); id = vec2(a.w, a.z); source = near; gl_Position = lens * vec4(p, 1.); }`, `
    in vec3 p, own, n, k; flat in vec2 id; flat in vec4 source; ${AIR} ${FIELD} out vec4 c;
    void main() { vec3 m = normalize(n), d = normalize(p - eye); if (dot(m, d) > 0.) m = -m; float px = unit * length(p - eye), t = hash(id.x * 91.), close = smoothstep(.09, .03, px); vec3 a = t < .28 ? vec3(.030, .031, .034) : t < .50 ? vec3(.30, .30, .30) : t < .68 ? vec3(.13, .135, .14) : t < .80 ? vec3(.38, .37, .35) : t < .88 ? vec3(.025, .05, .11) : t < .95 ? vec3(.22, .022, .018) : vec3(.05, .10, .075); a *= .30;
      float cab = k.z, x = k.y, side = k.x, glassy = smoothstep(.12, .22, cab) * (1. - smoothstep(.80, .97, cab)) + smoothstep(.45, .47, side) * smoothstep(.62, .60, side) * smoothstep(.55, .75, cab); glassy = clamp(glassy, 0., 1.); glassy *= 1. - close * smoothstep(.03, .015, abs(abs(own.y) - .60)) * .8;
      a = mix(a, vec3(.012, .014, .017), glassy); a *= 1. - .6 * close * smoothstep(.012, .004, abs(x - .27)) * step(side, .6); if (own.z < .42) a *= .45; vec2 wheel = vec2(min(abs(x - .19), abs(x - .81)) * 4.35, own.z - .3); if (side > .8 && length(wheel) < .33) a = vec3(.012);
      vec3 L = lamps(p.xy, .5) * .34 * (.45 + .55 * max(0., m.z)), spec = vec3(0.); vec3 h = source.xyz - p; float l = length(h); if (source.w >= 0.) { h /= l; vec3 rgb = tint(source.w); float q = l / source.z; L += rgb * 13. * pow(q, -3.) * max(0., dot(m, h)); vec3 hv = normalize(h - d); spec += rgb * (pow(max(0., dot(m, hv)), 420.) * 26. + pow(max(0., dot(m, hv)), 40.) * .30) * mix(.7, 1., glassy); }
      float f = .06 + .9 * pow(1. - max(0., -dot(m, d)), 3.5); vec3 up = SKY * 2.2 + lamps(p.xy + reflect(d, m).xy * 9., 3.) * .02; vec3 lampsrear = side > .55 && side < .97 && abs(own.y) > .5 ? (x > .985 ? vec3(.10, .004, .002) : x < .015 ? vec3(.12) : vec3(0.)) : vec3(0.);
      float drops = close * smoothstep(.70, .86, noise(own.xy * 38. + id.x * 60.)) * step(.3, m.z); spec += drops * L * .02; c = vec4(a * (L + SKY * (.5 + .8 * m.z)) + spec + up * f * 1.4 + lampsrear, 0.); c.rgb += torch(p) * a; c.rgb = haze(c.rgb, p); }`);
// ---------------------------------------------------------------- small lights, their mirror images in wet streets and water, and traffic

const sparks = program(`layout(location = 0) in vec2 q; layout(location = 4) in vec4 a; layout(location = 5) in vec4 b; uniform float mirror, few; uniform vec2 frame; out vec2 at; flat out vec4 rgb; ${AIR}
    void main() { vec3 p = a.xyz; float z = p.z; if (mirror > .5) p.z = -z; vec4 s = lens * vec4(p, 1.); float far = max(s.w, .01), r = b.w / (unit * far), least = mirror > .5 ? 1.7 : 1.25, w = max(least, r * (mirror > .5 ? 2.4 : 1.)); vec2 size = mirror > .5 ? vec2(w, w * 3.6) : vec2(w); at = q * 2.6;
      s.xy += q * 2.6 * size * 2. / frame * s.w; if (a.w > .5) s = lens * vec4(a.xy + q * a.w * 2.6, a.z, 1.); gl_Position = s; if (s.w < .5) gl_Position = vec4(9.); vec3 toward = normalize(eye - a.xyz); if (a.w > .5) { rgb = vec4(b.xyz * (1. - mirror) * through(a.xyz), 1.); return; } rgb = vec4(b.xyz * (mirror > .5 ? min(1., 6. * r * r / (w * w)) : r * r / (w * w)) * through(a.xyz) * (mirror > .5 ? .12 : 1. - .55 * toward.z) , 1.); }`,
  `in vec2 at; flat in vec4 rgb; uniform float mirror; out vec4 c; void main() { float d = mirror > .5 ? at.x * at.x * 1.3 + abs(at.y) * 1.7 : dot(at, at) * 1.1; float ripple = mirror > .5 ? .55 + .9 * noise(vec2(gl_FragCoord.x * .10, gl_FragCoord.y * .55 + seconds * 9.)) : 1.; c = vec4(rgb.rgb * exp(-d) * ripple, 0.); }`);

// The line: exact, flat, on the ground, never thinner than a few pixels.
const ribbon = program(`layout(location = 0) in vec4 v; layout(location = 1) in vec2 n; uniform vec2 span; uniform float least, lift, halo; out float far; out float side; void main() { vec3 p = vec3(v.xy, lift); float d = distance(p, eye), w = max(.105, least * unit * d) * (1. + 5. * halo); p.xy += n * w; far = v.z; side = v.w; gl_Position = lens * vec4(p, 1.); }`,
  `in float far, side; uniform vec2 span; uniform vec4 ink; uniform float halo; out vec4 c; void main() { if (far < span.x || far > span.y) discard; float s = 1. - abs(side); c = halo > 0. ? vec4(ink.rgb * halo * s * s * s * .30, 0.) : ink; }`);
function strip(way) { const o = [], p = way.line, bends = [p[0], p.at(-1)]; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, turn = u[0] * v[0] + u[1] * v[1]; if (i && i < p.length - 1 && turn < .8 * lu * lv) bends.push(q); const U = [u[0] / lu, u[1] / lu], V = [v[0] / lv, v[1] / lv]; for (const d of i === 0 ? [V] : i === p.length - 1 ? [U] : turn < 0 ? [U, V] : [[U[0] + V[0], U[1] + V[1]]]) { const l = Math.hypot(...d) || 1; const e = (s) => [q[0], q[1], q[2], s, -d[1] / l * s, d[0] / l * s]; if (d === V && i) o.push(...o.slice(-6), ...e(-1)); o.push(...e(-1), ...e(1)); } }); const a = gl.createVertexArray(); gl.bindVertexArray(a); store(new Float32Array(o)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); return { way, far: way.far, bends: bends.map((q) => [q[0], q[1], q[2]]), draw() { gl.bindVertexArray(a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, o.length / 6); } }; }

// ---------------------------------------------------------------- the runner: fourteen rounded sticks

const LIMBS = 14;
function pose(x, y, turn, step) {
  const c = Math.cos(turn), s = Math.sin(turn), w = ([a, b, z]) => [x + a * c - b * s, y + a * s + b * c, z], up = .93 + .035 * Math.cos(2 * step + .6), out = [];
  const add = (a, b, r) => out.push(...w(a), r, ...w(b), 0), hip = [0, 0, up], chest = [.13, 0, up + .46], roll = .05 * Math.sin(step);
  add([.21, 0, up + .69], [.22, 0, up + .73], .115); add([.17, 0, up + .56], [.2, 0, up + .64], .055); add([.02, 0, up + .06], chest, .155); add([.0, -.07, up], [.0, .07, up], .125);
  const legs = [], arms = []; for (const e of [-1, 1]) { const f = step + (e > 0 ? Math.PI : 0), thigh = .22 + .72 * Math.sin(f), bend = .30 + 1.25 * Math.max(0, Math.sin(f - 1.15)) ** 1.3 + .15 * Math.cos(f), a = [0, e * .09, up - .02], k = [a[0] + .43 * Math.sin(thigh), a[1], a[2] - .43 * Math.cos(thigh)], q = thigh - bend, h = [k[0] + .43 * Math.sin(q), k[1], Math.max(.07, k[2] - .43 * Math.cos(q))], toe = q + 1.35; legs.push([a, k, .080], [k, h, .055], [h, [h[0] + .19 * Math.sin(toe), h[1], Math.max(.04, h[2] - .19 * Math.cos(toe))], .045]);
    const g = -.15 - .75 * Math.sin(f), b = [chest[0], e * (.205 + roll * e), chest[2] - .02], m = [b[0] + .29 * Math.sin(g), b[1] + e * .06, b[2] - .29 * Math.cos(g)], o = g + 1.45; arms.push([b, m, .05], [m, [m[0] + .27 * Math.sin(o), m[1] - e * .07, m[2] - .27 * Math.cos(o)], .038]); }
  for (const l of [...legs, ...arms]) add(...l); return out;
}
const STICK = (() => { const o = [], n = 10, m = 8, at = (i, j) => { const a = i / n * 6.28319, k = j / m * Math.PI - Math.PI / 2; return [Math.cos(a) * Math.cos(k), Math.sin(a) * Math.cos(k), Math.sin(k), j < m / 2 ? 0 : 1]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; o.push(...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]); } return new Float32Array(o); })();
const runner = program(`layout(location = 0) in vec4 v; uniform vec4 body[28]; out vec3 p, n; out float along; flat out int part; void main() { part = gl_InstanceID; vec4 a = body[part * 2]; vec3 b = body[part * 2 + 1].xyz, z = b - a.xyz; float l = length(z); z /= l; vec3 x = normalize(cross(z, abs(z.z) < .9 ? vec3(0, 0, 1) : vec3(1, 0, 0))), y = cross(z, x); n = x * v.x + y * v.y + z * v.z; float r = a.w * (part == 2 ? 1. + .12 * v.w : 1.); p = mix(a.xyz, b, v.w) + n * r; along = v.w + v.z * .25; gl_Position = lens * vec4(p, 1.); }`, `
    in vec3 p, n; in float along; flat in int part; uniform vec4 sources[4]; uniform vec3 sourcetint[4], vest; ${AIR} ${FIELD} out vec4 c;
    void main() { vec3 m = normalize(n), a = vec3(.020, .022, .028); float back = 0.; if (part == 2) { a = vest * .045; back = smoothstep(.10, .06, abs(along - .30)) + smoothstep(.10, .06, abs(along - .78)); a = mix(a, vec3(.62), back); } if (part == 0) a = vec3(.035, .036, .042); if (part == 1) a = vec3(.35, .20, .13); if (part == 6 || part == 9) { a = vec3(.62); back = .5; } if (part >= 10) a = part % 2 == 0 ? vec3(.03) : vec3(.36, .21, .14);
      vec3 L = lamps(p.xy, 1.) * .10; for (int i = 0; i < 4; i++) { if (sources[i].w <= 0.) continue; vec3 h = sources[i].xyz - p; float l = length(h); L += sourcetint[i] * sources[i].w * pow(l / sources[i].z, -2.) * max(0., dot(m, h / l) * .85 + .15) * 1.2; }
      c = vec4(a * (L + SKY * 1.5) * (1. + back * 1.4), 0.); }`);

// ---------------------------------------------------------------- after the lens: glow, clouds, film

const add = program(FLAT, `in vec2 at; uniform sampler2D now; uniform float share; out vec4 c; void main() { c = vec4(min(texture(now, at).rgb, vec3(60.)) * share, 1.); }`);
const shrink = program(FLAT, `in vec2 at; uniform sampler2D now; uniform vec2 step_; uniform float cut; out vec4 c; void main() { vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; vec3 v = texture(now, at + o * step_).rgb; s += v; } s *= .25; if (cut > 0.) s = s * smoothstep(cut * .3, cut * 2.5, dot(s, vec3(.25, .65, .10))); c = vec4(s, 1.); }`);
const grow = program(FLAT, `in vec2 at; uniform sampler2D now; uniform vec2 step_; uniform float share; out vec4 c; void main() { vec3 s = texture(now, at).rgb * 4.; for (int i = 0; i < 4; i++) { vec2 o = vec2(i & 1, i >> 1) * 2. - 1.; s += texture(now, at + o * step_).rgb; s += 0.; s += texture(now, at + vec2(o.x + o.y, o.x - o.y) * step_).rgb * 2.; } c = vec4(s / 16. * share, 1.); }`);
const develop = program(FLAT, `
    in vec2 at; uniform sampler2D now, bloom; uniform vec3 ahead, right, up; uniform vec2 tans; uniform float open, seed; ${AIR} out vec4 c;
    void main() { vec2 q = at * 2. - 1.; vec3 v = texture(now, at).rgb, b = texture(bloom, at).rgb, d = normalize(ahead + right * q.x * tans.x + up * q.y * tans.y); v += b * .20;
      // Thin cloud one rises through: lit from below, so it is brightest over the middle of the town.
      for (int i = 0; i < 3; i++) { float z = 760. + float(i) * 560., s = (z - eye.z) / d.z; if (s < 0.) continue; vec3 p = eye + d * s; vec2 w = p.xy / 900. + float(i) * 7.3 + seconds * vec2(.012, .004); float k = smoothstep(.46, .82, fbm(w + .55 * fbm(w * 1.7)) + .10 * noise(w * 9.)) * smoothstep(0., 420., s) * (i == 0 ? .36 : .24); v = mix(v, lamps(p.xy, 8.) * .045 + lamps(p.xy, 6.) * .014 + vec3(.006, .019, .026), k * .8); }
      vec2 e = at - .5; v *= (1. - .62 * dot(e, e)) * open; v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2));
      float g = dot(v, vec3(.3, .6, .1)); v = mix(vec3(g), v, .90); v = mix(v, v * v * (3. - 2. * v), .22); v += vec3(-.004, .016, .024) * (1. - g) * (1. - g);
      vec2 px = gl_FragCoord.xy; float n = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; v = .016 + .97 * v + n * .042 * (.35 + 1.6 * g * (1. - g)); c = vec4(v, 1.); }`);

// ---------------------------------------------------------------- where the runner is, where we are

// Never overshoots: a curve through points that only goes on.
function glide(keys, t) { const n = keys.length - 1, i = clamp(keys.findLastIndex((k) => k[0] <= t), 0, n - 1), s = (j) => (keys[j + 1][1] - keys[j][1]) / (keys[j + 1][0] - keys[j][0]), m = (j) => { if (j === 0) return s(0); if (j === n) return s(n - 1); const a = s(j - 1), b = s(j); return a * b <= 0 ? 0 : 2 * a * b / (a + b); }; const [a, b] = [keys[i], keys[i + 1]], h = b[0] - a[0], p = clamp((t - a[0]) / h), q = p * p, r = q * p; return (2 * r - 3 * q + 1) * a[1] + (r - 2 * q + p) * h * m(i) + (3 * q - 2 * r) * b[1] + (r - q) * h * m(i + 1); }
const E = RUN.ends, FROM = 26, WAY = [[-1, FROM - 3.05], [0, FROM], [2.0, FROM + 6.1], [2.7, FROM + 11], [3.4, 62], [4.2, 135], [5.0, 360], [6.2, E.s], [6.7, E.back + 40], [DOG[0], E.back + 330], [DOG[1], E.back + 330.01], [9.5, E.o], [10.2, E.again], [10.5, E.link], [11.05, E.stem], [11.4, E.up], [12.1, E.arch], [12.55, E.arm], [12.9, E.wrong], [TOP, E.tail]];
const ran = (t) => t >= TOP ? RUN.far : glide(WAY, t);
const more = (t) => t < AGAIN[2] ? MORE_V.far * soft(ramp(t, AGAIN[0], AGAIN[1])) * 1 : MORE_V.far + MORE_R.far * (.5 * ramp(t, AGAIN[2], AGAIN[3]) + .5 * soft(ramp(t, AGAIN[2], AGAIN[3])));
// What is looked at, how wide the picture is there, which way we look and how steeply.
const P = (u, v) => at_([u, v]);
const VIEW = [ // second, place, metres across, looking towards (degrees, east is 0), down
  [2.6, null, 24, 143, 45], [3.7, RUN.place(66), 52, 149, 49], [4.6, RUN.place(125), 116, 156, 51], [5.6, RUN.place(300).map((v, i) => i < 2 ? mix(v, P(.38, .34)[i], .22) : v), 300, 172, 54], [6.9, P(.38, .34), 760, 200, 57], [8.4, P(.90, .32), 1000, 203, 58], [9.8, P(1.55, .50), 1250, 187, 59], [11.2, P(2.2, .50), 1500, 160, 62], [12.5, P(2.5, .48), 2000, 122, 68], [13.9, P(2.02, .52), 2800, 90, 75], [19.0, P(2.02, .52), 2800, 90, 75], [MEET, P(1.99, .72), 2745, 90, 67], [25, P(1.99, .72), 2735, 90, 67]];
const ABOVE = RUN.place(FROM + 12);
function camera(t) {
  const of = (f) => glide(VIEW.map((k, i) => [k[0], f(k, i)]), t), low = 1 - soft(ramp(t, 2.2, 3.9)), s = (() => { const k = []; for (let i = -4; i <= 4; i++) k.push(RUN.place(ran(t + i * .07 * ramp(t, 2.2, 3.4)) + i * .55 + 1.2)); return k.reduce((a, p) => [a[0] + p[0] / 9, a[1] + p[1] / 9], [0, 0]); })();
  const first = RUN.place(FROM + 9), wide = Math.exp(glide([[-1, Math.log(15.4)], [0, Math.log(15.6)], [1.5, Math.log(17.5)], ...VIEW.map((k) => [k[0], Math.log(k[2])])], t)), yaw = glide([[-1, first[2] * 57.2958 - 7], [1.4, first[2] * 57.2958 - 5], ...VIEW.map((k) => [k[0], k[3]])], t), down = glide([[-1, 40], [1.6, 42], ...VIEW.map((k) => [k[0], k[4]])], t);
  const x = of((k) => (k[1] || ABOVE)[0]), y = of((k) => (k[1] || ABOVE)[1]), to = [mix(x, s[0], low), mix(y, s[1], low), .8];
  const sway = 1 - soft(ramp(t, 12.4, 13.9)) + soft(ramp(t, 19, 21)), breath = 1 + sway * (.004 * Math.sin(t * 1.9) + .003 * Math.sin(t * 3.1 + 1)), tan = Math.tan(mix(17, 23.5, soft(ramp(t, 1, 12))) * Math.PI / 180) * breath, far = wide / 2 / tan, a = (yaw + sway * .18 * Math.sin(t * 1.3)) * Math.PI / 180, b = (down + sway * .14 * Math.sin(t * 1.7 + 2)) * Math.PI / 180;
  const ahead = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), -Math.sin(b)], right = [Math.sin(a), -Math.cos(a), 0], up = [right[1] * ahead[2], -right[0] * ahead[2], right[0] * ahead[1] - right[1] * ahead[0]];
  return { eye: to.map((v, i) => v - ahead[i] * far), ahead, right, up, tan, far, wide, shift: mix(.06, .10, soft(ramp(t, 12, 13.9))) };
}
function lensOf(c, jx, jy, lx, ly) {
  const { right: r, up: u, ahead: f, tan, far } = c, e = c.eye.map((v, i) => v + r[i] * lx + u[i] * ly), tv = tan * H / W, near = Math.max(.6, e[2] * .25), end = 90000, A = (end + near) / (end - near), B = -2 * end * near / (end - near), sx = lx / (far * tan) + jx, sy = ly / (far * tv) + jy + c.shift, m = new Float32Array(16), dot = (a) => -(a[0] * e[0] + a[1] * e[1] + a[2] * e[2]);
  for (let i = 0; i < 3; i++) { m[i * 4] = r[i] / tan + f[i] * sx; m[i * 4 + 1] = u[i] / tv + f[i] * sy; m[i * 4 + 2] = f[i] * A; m[i * 4 + 3] = f[i]; } m[12] = dot(r) / tan + dot(f) * sx; m[13] = dot(u) / tv + dot(f) * sy; m[14] = dot(f) * A + B; m[15] = dot(f); return { m, e };
}
function visible(m, reach, eye) { const out = []; for (let j = 0; j < TY; j++) for (let i = 0; i < TX; i++) { const x = EAST[0] + (i + .5) * TILE, y = NORTH[0] + (j + .5) * TILE, R = TILE * .75 + 20, w = m[3] * x + m[7] * y + m[15], cx = m[0] * x + m[4] * y + m[12], cy = m[1] * x + m[5] * y + m[13]; if (w < -R) continue; if (Math.hypot(x - eye[0], y - eye[1], eye[2]) - R > reach) continue; const kx = Math.hypot(m[0], m[4], m[8]) * R, ky = Math.hypot(m[1], m[5], m[9]) * R; if (Math.abs(cx) > Math.max(w, 0) + kx + R || Math.abs(cy) > Math.max(w, 0) + ky + R) continue; out.push(j * TX + i); } return out; }

// ---------------------------------------------------------------- one frame: twelve exposures, each at its own moment and place on the lens

const INK = [1.15, .042, .125], PALE = [1.10, .42, .36], PASSES = 12, open = (high) => mix(mix(.54, .44, soft(ramp(Math.log(high), Math.log(18), Math.log(42)))), 1.18, soft(ramp(Math.log(high), Math.log(170), Math.log(1000)))) + 1.28 * soft(ramp(Math.log(high), Math.log(1500), Math.log(3000))), big = (c, e) => c.map((x) => x * 1.25 / e);
// Where the word is whole, the town goes a stop darker, and the line as broad and bright as a pen. It never is lit by anything: it is the app's.
const whole = (t) => soft(ramp(t, 12.7, 13.95)), dim = (t) => 1 - .61 * whole(t) + .10 * soft(ramp(t, REPLY - .2, REPLY + .6)) + .22 * soft(ramp(t, 19.4, MEET));
let world; const film = document.getElementById("film").getContext("2d");
// Every browser that draws the film needs the town, and one of them builds it.
async function build() {
  const T = await stage.once("town", () => { const { houses, shops, lamps, trees, cars, water } = town(); return { houses: new Float64Array(houses), shops, lamps, trees, cars, streets, deep: water.v }; });
  streets.splice(0, streets.length, ...T.streets); T.water = field(4, 90); T.water.v.set(T.deep); const maps = survey(T); maps.paint = roadway(T);
  const heads = T.lamps.map(([x, y, z, k, v, w, c]) => [x + Math.cos(w) * [1.5, 1.1, .2, 0][c], y + Math.sin(w) * [1.5, 1.1, .2, 0][c], z, k, v * [1.25, .78, .5, .32][c], c]), TINT = [[1, .40, .075], [.86, .95, 1], [1, .69, .36]];
  const lights = heads.flatMap(([x, y, z, k, v]) => [x, y, z, 0, ...TINT[k].map((q) => q * v * 62), .20]);
  const near = (x, y) => { let m = null, d = 1e9; for (const h of heads) { const q = (h[0] - x) ** 2 + (h[1] - y) ** 2; if (q < d) d = q, m = h; } return m; }, close = (x, y, r) => Math.abs(x - NEAR[0]) < r && Math.abs(y - NEAR[1]) < r;
  const fineCars = [], cars_ = []; for (const [x, y, w, v] of T.cars) { cars_.push(x, y, w, v, 0, 0, 1, -1); if (close(x, y, NEARBY + 60)) { const h = near(x, y); fineCars.push(x, y, w, v, h[0], h[1], h[2], h[3]); } }
  const all = T.trees.flatMap(([x, y, r], i) => [x, y, r, hash2(i, 1), 0, 0, 1, -1]), some = T.trees.flatMap(([x, y, r], i) => close(x, y, NEARBY + 60) ? [x, y, r, hash2(i, 1), ...near(x, y).slice(0, 4)] : []);
  // Poles and arms of the first streets, as thin houses.
  const poles = []; T.lamps.forEach(([x, y, z, , , w, c], i) => { if (c > 1 || !close(x, y, NEARBY + 200)) return; const [hx, hy] = heads[i], l = Math.hypot(hx - x, hy - y); poles.push(x, y, .15, .15, 0, z + .1, 0, .5, 5, 0, (x + hx) / 2, (y + hy) / 2, l, .09, w, .08, 0, .5, 5, z + .08, hx, hy, .62, .28, w, .12, 0, .5, 5, z + .10); });
  const rides = []; let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (const st of streets) if (st.c === 0 && st.p.length > 8) { const l = [0]; for (let i = 1; i < st.p.length; i++) l.push(l[i - 1] + Math.hypot(st.p[i][0] - st.p[i - 1][0], st.p[i][1] - st.p[i - 1][1])); for (let n = 0; n < l.at(-1) / 120; n++) for (const e of [-1, 1]) rides.push({ p: st.p, l, e, at: r(), v: .8 + r() * .5, lane: r() < .3 ? 5 : 2.2 }); }
  world = { T, maps, heads, houses: things(HOUSE, 6, T.houses, 10), poles: things(HOUSE, 6, poles, 10), cars: things(hull(26, 14), 9, fineCars, 8), carsMid: things(hull(8, 6), 9, cars_, 8), carsFar: things(new Float32Array([...[[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [a * 2.1, b * .85, 1.2, 0, .5, 1, 0, 0, 1])]), 9, cars_, 8), trees: things(crown(420, .26, 9), 6, some, 8), treesFar: things(crown(11, .78, 4), 6, all, 8), lights: things(QUAD, 2, lights, 8), line: strip(RUN), v: strip(MORE_V), r: strip(MORE_R), hers: strip(HERS), stick: things(STICK, 4, Array.from({ length: LIMBS }, () => 0), 1), rides,
    now: target(W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, false, true), sum: target(W, H, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), small: [1, 2, 3, 4, 5, 6].map((k) => target(W >> k, H >> k, gl.R11F_G11F_B10F, gl.RGB, gl.HALF_FLOAT)) };
  world.moving = (() => { const a = gl.createVertexArray(), b = gl.createBuffer(), q = store(QUAD); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return (data) => { gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW); for (const k of [0, 1]) { gl.enableVertexAttribArray(4 + k); gl.vertexAttribDivisor(4 + k, 1); gl.vertexAttribPointer(4 + k, 4, gl.FLOAT, false, 32, k * 16); } gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, data.length / 8); }; })();
  console.log("houses", T.houses.length / 10, "lamps", heads.length, "trees", T.trees.length, "cars", T.cars.length, "run", RUN.far.toFixed(0), "more", (MORE_V.far + MORE_R.far).toFixed(0), "glsl", gl.getError());
}
function traffic(t, eye) { const out = [], go = 11 * t + 75 * Math.max(0, t - 3) - 60 * Math.max(0, t - 15.5); for (const c of world.rides) { const L = c.l.at(-1), x = ((c.at * L + go * c.v) % L + L) % L, s = c.e > 0 ? x : L - x; let a = 0, b = c.l.length - 1; while (b - a > 1) { const m = a + b >> 1; if (c.l[m] <= s) a = m; else b = m; } const p = c.p[a], q = c.p[b], k = (s - c.l[a]) / (c.l[b] - c.l[a] || 1), dx = (q[0] - p[0]) / (c.l[b] - c.l[a] || 1) * c.e, dy = (q[1] - p[1]) / (c.l[b] - c.l[a] || 1) * c.e, px = p[0] + (q[0] - p[0]) * k + dy * c.lane, py = p[1] + (q[1] - p[1]) * k - dx * c.lane, ex = eye[0] - px, ey = eye[1] - py, l = Math.hypot(ex, ey, eye[2]), f = (ex * dx + ey * dy) / l, fade = Math.min(1, x / 25, (L - x) / 25), w = clamp(.35 + f * 1.4) * fade, r = clamp(.35 - f * 1.4) * fade; for (const e of [-.6, .6]) { out.push(px + dx * 2 - dy * e, py + dy * 2 + dx * e, .65, 0, 80 * w, 77 * w, 70 * w, .22, px - dx * 2 - dy * e, py - dy * 2 + dx * e, .8, 0, 70 * r, 3 * r, 1.6 * r, .2); } out.push(px + dx * 9, py + dy * 9, .12, 3.6, .55 * fade, .53 * fade, .46 * fade, 0); } return out; }

function shoot(t, frame) {
  const c0 = camera(t), { maps } = world, high = c0.eye[2], expose = open(high) * dim(t), pen = whole(t) * mix(1, .8, soft(ramp(t, 19, MEET))); onto(world.sum); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const fast = soft(ramp(t, 2.4, 3.4)) * (1 - soft(ramp(t, 6, 7.4))), passes = fast > .02 ? PASSES * 2 : PASSES, shutter = mix(.38, .7, fast) / stage.fps, mid = t + shutter / 2, held = camera(mid);
  for (let k = 0; k < passes; k++) {
    const now = t + (k + .5) / passes * shutter, c = camera(now), w = k * 2.39996, q = Math.sqrt((k + .5) / passes), blur = .16 * (1 - soft(ramp(t, 2.2, 5))) + high * .00002, j = [(k * .7548777 + .3) % 1, (k * .5698403 + .6) % 1], { m, e } = lensOf(c, (j[0] - .5) * 2.4 / W, (j[1] - .5) * 2.4 / H, Math.cos(w) * q * blur, Math.sin(w) * q * blur), sharp = lensOf(held, (j[0] - .5) * 2.4 / W, (j[1] - .5) * 2.4 / H, 0, 0);
    const d = ran(now), him = RUN.place(d), stride = 2 * Math.PI * (now * 1.42), body = pose(him[0], him[1], him[2], stride), look = him[2] + .05 * Math.sin(stride);
    const from = [him[0] + Math.cos(him[2]) * .33, him[1] + Math.sin(him[2]) * .33, 1.68], aim = [Math.cos(look) * .93, Math.sin(look) * .93, -.37], small = clamp((150 - high) / 60), beam = [...from, 46 * small], bl = Math.hypot(...aim);
    const by = high < 200 ? [...world.heads].filter((h) => Math.abs(h[0] - him[0]) < 45 && Math.abs(h[1] - him[1]) < 45).sort((a, b) => Math.hypot(a[0] - him[0], a[1] - him[1]) - Math.hypot(b[0] - him[0], b[1] - him[1])).slice(0, 4) : [], TINT = [[1, .40, .075], [.86, .95, 1], [1, .69, .36]], sources = [0, 1, 2, 3].flatMap((i) => by[i] ? [by[i][0], by[i][1], by[i][2], by[i][4] * 9] : [0, 0, 1, 0]), sourcetint = [0, 1, 2, 3].flatMap((i) => by[i] ? TINT[by[i][3]] : [0, 0, 0]);
    const u = { lens: m, eye: e, unit: 2 * c.tan / W, seconds: now, thick: mix(.00016, .00009, ramp(high, 200, 2500)), light: maps.light, fine: maps.fine, kerbs: maps.kerbs, kinds: maps.kinds, paint: maps.paint, beam, beamto: aim.map((x) => x / bl), body, sources, sourcetint, him: [him[0], him[1], 0], pitch: pitches.flat(), legs: high < 200 ? 1 : 0, vest: VEST, frame: [W, H] };
    onto(world.now); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const far = visible(m, 1e9, e), low = high < 260;
    houses.use(u); world.houses.draw(far); if (low) world.poles.draw(far);
    cars.use(u); if (low) world.cars.draw(far); else if (high < 700) world.carsMid.draw(visible(m, 1500, e)); else world.carsFar.draw(far);
    trees.use(u).set({ whole: low ? 0 : 1 }); (low ? world.trees : world.treesFar).draw(far);
    if (high < 320) { runner.use(u); world.stick.all(); }
    ground.use(u); cover_(ground);
    // The line, and where houses hide it a trace of it. It belongs to the app and not to the street, so it is never blurred: one moment for all exposures.
    const least = mix(2.6, 3.6, soft(ramp(Math.log(high), Math.log(60), Math.log(2600)))) + 6.6 * pen, lift = .05 + high * .0016, line = (r, a, b, ink = INK, halo = 0) => { ribbon.use(u).set({ lens: sharp.m, eye: sharp.e, span: [a, b], least, lift, halo, ink: [...big(ink, expose), 1] }); r.draw(); }, round = (r, b, ink = INK, halo = 0) => { for (const q of [...r.bends, [...(r.way.place(b)), b]]) if (q.at(-1) <= b + .01) { blob.use(u).set({ lens: sharp.m, frame: [W, H], place: [q[0], q[1], lift], radius: least * (1 + 5 * halo), ink: big(ink, expose), show: 1, solid: 1 + halo }); cover(); } }, lines = (halo = 0) => { line(world.line, 12, ran(mid) - .3, INK, halo); const x = more(mid); if (x > 0) line(world.v, 0, Math.min(x, MORE_V.far), INK, halo); if (x > MORE_V.far) line(world.r, 0, x - MORE_V.far, INK, halo); const h = hers(mid); if (h > 0) line(world.hers, 0, h, PALE, halo); };
    // Lights: themselves, and mirrored where it is wet.
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); sparks.use(u).set({ mirror: 0 }); world.lights.draw(far); const cars_ = traffic(now, e); world.moving(cars_);
    gl.disable(gl.DEPTH_TEST); gl.colorMask(true, true, true, false); gl.blendFunc(gl.DST_ALPHA, gl.ONE); sparks.set({ mirror: 1 }); world.lights.draw(far); world.moving(cars_); gl.colorMask(true, true, true, true);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); lines(); const ghost = .62 * soft(ramp(high, 90, 900)); if (ghost > 0) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, ghost); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.depthFunc(gl.GREATER); gl.depthMask(false); lines(); gl.depthFunc(gl.LEQUAL); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); if (pen > .01) { const x = more(mid), ends = (halo) => { round(world.line, ran(mid) - .3, INK, halo); if (x > 0) round(world.v, Math.min(x, MORE_V.far), INK, halo); if (x > MORE_V.far) round(world.r, x - MORE_V.far, INK, halo); if (hers(mid) > 0) round(world.hers, hers(mid), PALE, halo); }; gl.blendEquation(gl.MAX); lines(pen); ends(pen); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); ends(0); }
    // The point: himself, once he is too small to see; and hers.
    gl.blendFunc(gl.ONE, gl.ONE); const dot = soft(ramp(high, 60, 220)), size = (r) => r * 2 * c.tan / W * c.far, spot = (p, v, ink = INK) => { if (v <= 0) return; ribbon; blob.use(u).set({ lens: sharp.m, frame: [W, H], place: [p[0], p[1], lift], radius: mix(5, 11, dot) + 8 * pen, ink: big(ink, expose), show: v, solid: 0 }); cover(); }; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); spot(RUN.place(ran(mid)), now < TOP + .05 ? dot : 1 - ramp(now, TOP + .05, TOP + .35)); const x = more(mid); if (x > 0) spot(x < MORE_V.far ? MORE_V.place(x) : MORE_R.place(x - MORE_V.far), soft(ramp(now, AGAIN[0], AGAIN[0] + .2))); const h = hers(mid); if (now > ANSWER) spot(HERS.place(h), soft(ramp(now, ANSWER, ANSWER + .25)), PALE);
    onto(world.sum); gl.blendFunc(gl.ONE, gl.ONE); add.use({ now: world.now, share: 1 / passes }); cover(); gl.disable(gl.BLEND);
  }
  // Glow.
  let from = world.sum; world.small.forEach((s, i) => { onto(s); shrink.use({ now: from, step_: [.5 / s.w, .5 / s.h], cut: i ? 0 : .9 }); cover(); from = s; }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = 5; i > 0; i--) { onto(world.small[i - 1]); grow.use({ now: world.small[i], step_: [1 / world.small[i].w, 1 / world.small[i].h], share: .85 }); cover(); } gl.disable(gl.BLEND);
  onto(null); develop.use({ now: world.sum, bloom: world.small[0], light: maps.light, eye: c0.eye, ahead: c0.ahead, right: c0.right, up: c0.up, tans: [c0.tan, c0.tan * H / W], seconds: t, thick: 0, open: expose, seed: frame % 97 + 1, unit: 1, lens: new Float32Array(16) }); cover(); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card went away"); const e = gl.getError(); if (e) throw new Error("webgl " + e); const px = new Uint8Array(4 * 64); gl.readPixels(508, 960, 64, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px.reduce((a, b) => a + b, 0) < 64 * 255 + 64 * 12) throw new Error("a frame came out black"); return c0;
}
const cover_ = () => cover();
const blob = program(`layout(location = 0) in vec2 q; uniform vec3 place; uniform float radius; uniform vec2 frame; out vec2 at; void main() { vec4 s = lens * vec4(place, 1.); at = q * 1.6; s.xy += q * 1.6 * radius * 2. / frame * s.w; gl_Position = s; }`, `in vec2 at; uniform vec3 ink; uniform float show, solid; out vec4 c; void main() { float r = length(at), a = smoothstep(1.06, .94, r) * show, b = smoothstep(.70, .58, r); if (solid > 1.) { float s = max(0., 1. - r); c = vec4(ink * (solid - 1.) * s * s * s * .30, 0.); return; } c = vec4(mix(vec3(2.2 * ink.r), ink, max(b, solid)) * a, a); }`);
const VEST = [.92, 1, .16];

// Hers starts from the other side of town.
const HERS = way([["hers", [...part(TRUNK, [-.42, 2.41], [2.2, 2.55]), ...TOHIM]]]);
const hers = (t) => HERS.far * (1 - (1 - ramp(t, ANSWER + .25, MEET)) ** 1.35);
// ---------------------------------------------------------------- the app: what is run, and what it makes of it

const FACE = "Avenir Next Condensed", type = (s, w = 600) => `${w} ${s}px "${FACE}"`, hour = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(Math.floor(m % 60)).padStart(2, "0")}`;
const minutes = (t) => { const d = (t < AGAIN[0] ? ran(t) - FROM : RUN.far - FROM + more(t)) / 1000, dog = 1.9 * ramp(t, ...DOG), rest = 14 * ramp(t, REPLY + .3, AGAIN[0]); return { d, m: START + d * PACE + dog + rest + 3 * ramp(t, AGAIN[3], ANSWER) + hers(t) / 1000 * PACE }; };
const LOOP = Math.round((RUN.ends.o - RUN.ends.bridge) / 1000 * PACE), LINE = "For runs with a point.";
const SAYS = [[.0, 3.3, "No route set."], [6.2, 7.35, "Dead end."], [7.4, 9.1, "Dog. 2 minutes."], [9.5, 11.35, `You were here ${LOOP} minutes ago.`], [11.4, 13.0, "Wrong way again?"], [REPLY, ANSWER, "Two r’s.", "Ines"], [ANSWER, MEET, "Ines started a run."], [MEET, 99, "Both runs paused."]];
// While the word is read for the first time there is nothing else on the screen, not even the app.
const alone = (t) => soft(ramp(t, 13.25, 13.8)) * (1 - soft(ramp(t, REPLY - .3, REPLY)));
function words(t) {
  const g = film, { d, m } = minutes(t), x = 76, hush = 1 - alone(t), start = 1 - soft(ramp(t, 2.5, 3.5));
  const say = (s, px, py, size, w, see = 1, align = "left") => { if (see < .01) return 0; g.font = type(size, w); g.textAlign = align; g.fillStyle = "#f4f3ee"; g.globalAlpha = see; stage.says(s, () => g.fillText(s, px, py)); g.globalAlpha = 1; return g.measureText(s).width; };
  // A shade under the words, so that a street lamp may pass behind them.
  g.shadowBlur = 0; for (const [from, to, dark] of [[1330, 1860, .56], [330 + 170 * start, 0, .42 + .2 * start]]) { const s = g.createLinearGradient(0, from, 0, to); for (let i = 0; i <= 6; i++) s.addColorStop(i / 6, `rgb(2 9 13 / ${dark * hush * soft(i / 6)})`); g.fillStyle = s; g.fillRect(0, to ? from : 0, W, to ? H - from : from); }
  g.fontVariantNumeric = "tabular-nums"; g.letterSpacing = "0px"; g.shadowColor = "rgb(2 10 14 / .55)"; g.shadowBlur = 26;
  say("Errand", x - 4 * start, mix(150, 214, start), mix(60, 158, start), 700, hush); say(hour(m), W - x, 150, 60, 500, hush, "right");
  say(LINE, x, 304, 80, 500, 1 - ramp(t, 2.9, 3.2)); say(LINE, x, 225, 60, 500, ramp(t, ANSWER + .9, ANSWER + 1.2));
  const w = say(d.toFixed(1), x - 6, 1640, 210, 600, hush); say("km", x + w + 14, 1640, 72, 500, hush);
  for (const [a, b, s, who] of SAYS) if (t >= a && t < b) { const n = who ? say(who, x, 1740, 74, 700) + 26 : 0; say(s, x + n, 1740, 74, 500); }
  if (t >= OH) say("Oh.", x, 1740, 130, 600, 1 - soft(ramp(t, REPLY - .3, REPLY - .05)));
  g.shadowBlur = 0;
}
const ready = Promise.all([500, 600, 700].map((w) => document.fonts.load(type(60, w))));
stage.draw(async (t) => { await ready; if (!world) await build(); const frame = Math.floor(t * stage.fps + .01); shoot(frame / stage.fps, frame); film.drawImage(glass, 0, 0); words(frame / stage.fps + 1e-4); });
