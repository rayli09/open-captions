const W = 1920, H = 1080, TAU = Math.PI * 2, { keys } = stage, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, tan, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, step = (a, b, x) => soft((x - a) / (b - a));
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };

// ---------------------------------------------------------------- the times, and the sums

// A garden snail does about a millimetre a second. So a bar of 40 cm takes 400 s, one per cent of it is 4 mm and 4 s, and the figure hops
// on when a feeler touches it: at 2.6, 6.6, 10.6 and 14.6 s. At 10.6 s it is 62 %; 152 s are left, so the clock says 14:09:28 and the page is ready at 14:12.
const SPEED = .1, BAR = 40, HOP = 2.6;                             // cm a second, cm, s
const SHELL = 3.7, NEAR = 5.1, BELOW = 7.6, TOUCH = 9.7, VISIT = 12.2, OTHER = 15.9, DONE = 17.0, NAME = 18.6, ARRIVE = 21.8, THERE = 23.0, ZIP = .2;
const reached = (t) => t < ARRIVE ? 24 + SPEED * (t - HOP) : BAR + SPEED * (min(t, THERE + .4) - THERE);   // cm of the bar done
const place = (t) => reached(t) - 2.9, percent = (t) => t < ARRIVE ? floor(reached(t) / BAR * 100 + 1e-6) : 100;
const since = (t) => t < ARRIVE ? ((t - HOP + 2) % 4 + 4) % 4 - 2 : t - THERE;      // s before or after the nearest touch
const SAYS = [
  { at: -1, till: SHELL, x: 122, y: 874, size: 46, rows: ["Forthwith, a faster web host, presents"] },   // there from the first frame: who speaks, and what they sell
  { at: .9, till: SHELL, x: 120, y: 956, rows: ["The average page."] },
  { at: 1.7, till: SHELL, x: 120, y: 1030, rows: ["In its natural habitat."] },
  { at: NEAR + .15, till: BELOW, x: 120, y: 180, rows: ["This page: 40 cm."] },
  { at: NEAR + .95, till: BELOW, x: 120, y: 258, rows: ["Ready at 14:12."] },
  { at: BELOW, till: TOUCH, x: 120, y: 122, rows: ["It is doing all it can."] },
  { at: VISIT + .9, till: OTHER, x: 120, y: 180, rows: ["A visitor."] },
  { at: VISIT + 2.3, till: OTHER, x: 120, y: 258, rows: ["They never stay long."] },
  { at: OTHER + .15, till: NAME, x: 120, y: 980, rows: ["The same page, on Forthwith."] },
  { at: NAME + .4, till: ARRIVE, x: 116, y: 210, size: 132, rows: ["Forthwith"] },
  { at: NAME + .9, till: ARRIVE, x: 120, y: 300, size: 54, rows: ["Web hosting. 40 cm in 0.2 s."] },
  { at: THERE + .5, till: 99, x: 1330, y: 180, rows: ["14:12.", "As promised."] },
];

// ---------------------------------------------------------------- shapes, once: a distance, and a skin laid over it

// Surface nets: one point in every cell the surface runs through, then pulled exactly onto it.
function skin(far, [x0, y0, z0], [x1, y1, z1], h, extra) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, B = 4, d = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = far(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), full = abs(m) < h * B * 1.7;
    for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) d[at(a, b, c)] = full ? far(x0 + a * h, y0 + b * h, z0 + c * h) : m;
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], X = [], T = [];
  const slope = (p) => { const e = h * .5; return unit([0, 1, 2].map((a) => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return far(...q) - far(...r); })); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k), v = [d[o], d[o + 1], d[o + nx], d[o + nx + 1], d[o + nx * ny], d[o + nx * ny + 1], d[o + nx * ny + nx], d[o + nx * ny + nx + 1]];
    let inside = 0; for (const x of v) if (x < 0) inside++; if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const f = v[a] / (v[a] - v[a | b]); sx += (a & 1) + (b === 1 ? f : 0); sy += (a >> 1 & 1) + (b === 2 ? f : 0); sz += (a >> 2) + (b === 4 ? f : 0); n++; }
    let p = [x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h];
    for (let r = 0; r < 2; r++) { const g = slope(p); p = add(p, g, -clamp(far(...p), -h, h)); }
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
const oval = (y, z, b, c) => { const k0 = hypot(y / b, z / c), k1 = hypot(y / b / b, z / c / c); return k1 < 1e-6 ? -min(b, c) : k0 * (k0 - 1) / k1; };
// The feelers: root, way, length, how thick at the root, in the middle, at the tip. The upper pair carries the eyes, the lower one feels.
const FEELERS = [[2.62, .93, .17, .60, .74, .26, 1.5, .13, .062, .092], [2.62, .93, -.17, .60, .74, -.26, 1.5, .13, .062, .092], [2.93, .52, .2, .86, -.30, .34, .5, .085, .055, .062], [2.93, .52, -.2, .86, -.30, -.34, .5, .085, .055, .062]]
  .map(([x, y, z, a, b, c, long, r0, r1, r2]) => ({ root: [x, y, z], way: unit([a, b, c]), long, r0, r1, r2 }));
const PUPILS = [0, 1].flatMap((i) => { const f = FEELERS[i]; return add(add(f.root, f.way, f.long + .035), unit([.45, .25, i ? -.75 : .75]), .078); });
const TAIL = -3.5, NOSE = 2.75;
const footWide = (x) => { const u = clamp((x - TAIL) / (NOSE - TAIL)); return .80 * (u < .55 ? Math.pow(sin(u / .55 * PI / 2), .8) : 1) * (1 - .10 * step(.55, .8, u)) * (u > .90 ? sqrt(max(0, 1 - ((u - .90) / .1) ** 2)) : 1); };
const backHigh = (x) => keysOf(x, [[-3.5, .08], [-2.6, .27], [-1.6, .48], [-.6, .82], [.5, .92], [1.5, .74], [2.3, .84], [2.8, .84]]);
const backWide = (x) => keysOf(x, [[-3.5, .05], [-2.6, .22], [-1.6, .42], [-.6, .58], [.5, .58], [1.5, .41], [2.3, .40], [2.8, .38]]);
function keysOf(x, list) { if (x <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (x < list[i][0]) { const [a, p] = list[i - 1], [b, q] = list[i]; return p + (q - p) * soft((x - a) / (b - a)); } return list[list.length - 1][1]; }

function body(x, y, z) {
  const w = max(footWide(x), x > 0 ? .12 : .015), out = max(TAIL + .02 - x, x - NOSE + .003), sole = oval(y, z, .30 * min(1, w / .5) + .02, w);
  let d = out > 0 ? hypot(max(sole, 0), out) : max(sole, out);
  const hi = backHigh(x), past = max(x - 2.45, TAIL + .1 - x, 0);
  let b = oval(y - hi * .5, z, hi * .5, backWide(x)); b = past > 0 ? hypot(max(b, 0), past) : b;
  d = join(d, b, .30);
  d = join(d, egg(x - 2.52, y - .64, z, .58, .40, .43), .22);
  d = join(d, egg(x - 2.93, y - .38, abs(z) - .13, .20, .17, .17), .16);                // the lips
  d = join(d, egg(x - .42, y - 1.02, z - .05, .76, .60, .64), .3);                       // the collar that fills the mouth of the shell
  for (const f of FEELERS) {
    const q = [x - f.root[0], y - f.root[1], z - f.root[2]], s = clamp(dot(q, f.way), -.1, f.long), u = max(s, 0) / f.long;
    const r = f.r1 + (f.r0 - f.r1) * exp(-u * 5) + (f.r2 - f.r1) * step(.80, .97, u);
    d = join(d, hypot(q[0] - f.way[0] * s, q[1] - f.way[1] * s, q[2] - f.way[2] * s) - r, .11);
  }
  const under = -y + .0; const k = .05, h = max(k - abs(d - under), 0) / k; return max(d, under) + h * h * k * .25;
}
// For each point: how knobbly, which feeler, how far along it.
function about([x, y, z]) {
  let which = -1, far = 0, calm = 0, hold = 0;
  FEELERS.forEach((f, i) => { const q = sub([x, y, z], f.root), s = dot(q, f.way), r = hypot(...add(q, f.way, -s)); calm = max(calm, step(-.12, .42, s) * step(f.r0 + .22, f.r0 + .02, r)); if (s > .02 && r < f.r0 + .1 + (s > .3 ? .05 : 0)) { which = i; far = s; hold = step(f.r0 + .1, f.r0 + .005, r); } });
  return [step(.02, .24, y) * (1 - .82 * calm) * (1 - .25 * step(2.2, 2.8, x)), which + 1 + hold * .4, far, calm];            // hold: how much of the feeler's bending a point near its root takes part in
}

// The shell: a tube that winds round an axis and grows. The mouth is at the front, below. All of it from one rule, so the growth lines lie right.
const TURNS = 4.6, GROW = Math.log(1.92) / TAU, LAST = 1.06, TIGHT = .77, SPIRE = .82, MOUTH = -.22;
function shell() {
  const P = [], N = [], X = [], T = [], U = 900, V = 90;
  const at = (u, v) => {                                                                // u: turns back from the mouth; v: round the tube, 0 outwards, a quarter towards the tip
    const g = LAST * exp(-GROW * u * TAU), a = MOUTH + u * TAU, lip = exp(-u * 60), last = clamp((u - TURNS + .3) / .3), r = g * TIGHT * (1 + .07 * lip) * sqrt(max(.0004, 1 - last * last)), side = cos(v * TAU), up = sin(v * TAU);
    const o = g + r * side * 1.0;
    return [cos(a) * o, sin(a) * o, -SPIRE * g + r * up * .97 + SPIRE * LAST * .5];
  };
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
    const u = TURNS * Math.pow(i / U, 1.15), v = j / V, e = 1e-3, p = at(u, v), a = sub(at(u + e, v), at(max(0, u - e), v)), b = sub(at(u, v + e), at(u, v - e));
    P.push(...p); N.push(...unit(cross(a, b))); X.push(u, v, 0, 0);
    if (i < U && j < V) { const o = i * (V + 1) + j; T.push(o, o + 1, o + V + 1, o + 1, o + V + 2, o + V + 1); }
  }
  // The oldest bit, where it hatched: a small dome that closes the middle.
  const g = LAST * exp(-GROW * TURNS * TAU), first = P.length / 3, R = 10, A = 40;
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) {
    const b = i / R * PI / 2, a = j / A * TAU, n = [sin(b) * cos(a), sin(b) * sin(a), cos(b)];
    P.push(n[0] * g * 1.15, n[1] * g * 1.15, -SPIRE * g + n[2] * g * .80 + SPIRE * LAST * .5); N.push(...unit([n[0] / 1.15, n[1] / 1.15, n[2] / .80])); X.push(TURNS, .25, 0, 0);
    if (i < R && j < A) { const o = first + i * (A + 1) + j; T.push(o, o + A + 1, o + 1, o + 1, o + A + 1, o + A + 2); }
  }
  return { P, N, X, T };
}

// A bar with round corners: rings from the rim inwards, [in from the rim, height, how far out and up it faces]. a_x.x says which end moves with it.
function pill(wide, bend, rings) {
  const P = [], N = [], X = [], T = [], out = [], S = 14;
  for (let q = 0; q < 4; q++) for (let i = 0; i <= S; i++) { const a = PI / 2 * (q + i / S) - PI / 2; out.push([q < 2 ? 1 : 0, cos(a), sin(a), q === 0 || q === 3 ? -1 : 1, q < 2 ? 1 : -1]); }
  out.push(out[0]);
  rings.forEach(([inn, y, no, nu], r) => out.forEach(([end, c, s, sz, sx], i) => {
    const w = max(bend - inn, 0), flat = inn > bend ? 0 : 1; P.push(c * w - sx * (bend + (flat ? 0 : wide - bend)), y, s * w + sz * (wide - bend) * flat); N.push(c * no, nu, s * no); X.push(end, inn, 0, 0);
    if (r < rings.length - 1 && i < out.length - 1) { const o = r * out.length + i, q = o + out.length; T.push(o, q, o + 1, o + 1, q, q + 1); }
  }));
  return { P, N, X, T };
}
const HALF = 1.40, DEEP = 1.30, ROUND = .50, CURVE = .62, LAYER = .075, FILM = HALF + LAYER;
const corner = (r, y, up) => Array.from({ length: 13 }, (_, i) => { const a = PI / 2 * i / 12; return [r - r * cos(a), y + up * r * sin(a) - up * r, cos(a), up * sin(a)]; });
const glassRings = [[HALF, -DEEP, 0, -1], ...corner(ROUND, -DEEP, -1).reverse(), ...corner(ROUND, 0, 1), [HALF, 0, 0, 1]];
const filmRings = [[FILM, -DEEP - LAYER, 0, -1], ...corner(ROUND + LAYER, -DEEP - LAYER, -1).reverse(), ...corner(ROUND + LAYER, LAYER, 1), [FILM, LAYER, 0, 1]];

// Letters as solid things: their distance from a picture of them, given thickness and a round edge.
function solid(draw, w, h, cell, deep, round) {
  const K = 200, cw = Math.ceil(w * K), ch = Math.ceil(h * K), c = new OffscreenCanvas(cw * 2, ch * 2), g = c.getContext("2d"); g.scale(K * 2, K * 2); draw(g);
  const a = g.getImageData(0, 0, cw * 2, ch * 2).data, m = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { let s = 0; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) s += a[((y * 2 + j) * cw * 2 + x * 2 + i) * 4 + 3]; m[y * cw + x] = s / 1020; }
  const line = (f, n) => { const v = new Int32Array(n), z = new Float64Array(n + 1), d = new Float64Array(n); let k = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } return d; };
  const reach = (sign) => { const f = Float64Array.from(m, (p) => { const q = sign > 0 ? p : 1 - p; return q > .5 ? 0 : 1e9; }); for (let x = 0; x < cw; x++) { const l = line(Float64Array.from({ length: ch }, (_, y) => f[y * cw + x]), ch); for (let y = 0; y < ch; y++) f[y * cw + x] = l[y]; } for (let y = 0; y < ch; y++) { const l = line(f.slice(y * cw, y * cw + cw), cw); for (let x = 0; x < cw; x++) f[y * cw + x] = l[x]; } return f; };
  const outer = reach(1), inner = reach(-1), flat = Float32Array.from(outer, (o, i) => (sqrt(o) - sqrt(inner[i])) / K);
  const read = (x, y) => { x = clamp(x * K - .5, 0, cw - 1.001); y = clamp(y * K - .5, 0, ch - 1.001); const i = floor(x), j = floor(y), u = x - i, v = y - j, o = j * cw + i; return (flat[o] * (1 - u) + flat[o + 1] * u) * (1 - v) + (flat[o + cw] * (1 - u) + flat[o + cw + 1] * u) * v; };
  const near = []; for (let i = 0; i < 9; i++) near.push([.011 * sqrt(i / 8) * cos(i * 2.4), .011 * sqrt(i / 8) * sin(i * 2.4)]); const soft_ = (x, y) => near.reduce((d, [a, b]) => d + read(x + a, y + b), 0) / 9;
  return skin((x, y, z) => { const d = soft_(x, h - y) + round, e = abs(z) - deep + round; return min(max(d, e), 0) + hypot(max(d, 0), max(e, 0)) - round; }, [0, 0, -deep - cell * 2], [w, h, deep + cell * 2], cell);
}
// A lettuce: leaves round a heart, each a turn of 137.5 degrees on, the outer ones lying down and frilled.
function lettuce(n = 30) {
  const P = [], N = [], X = [], T = [], U = 34, V = 44; let seed = 3; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let l = 0; l < n; l++) {
    const age = (l + .5) / n, turn = l * 2.39996 + any() * .3, long = mix(1.3, 3.5, pow_(age, .8)), lean = mix(.05, 1.35, age), wide = mix(.8, 1.75, age), a1 = any() * 9, a2 = any() * 9, start = P.length / 3;
    const at = (a, b) => {
      let out = .1 + .1 * age, up = .25 * (1 - age); const N_ = 8; for (let i = 0; i < N_; i++) { const s = a * (i + .5) / N_, th = lean * (.35 + 1.05 * s) - .55 * (1 - age) * s; out += sin(th) * long * a / N_; up += cos(th) * long * a / N_; }
      const w = wide * Math.pow(sin(PI * min(1, .06 + a * .80)), .75) * (1 + .1 * sin(a * 9 + a1)), frill = Math.pow(abs(b), 2.5) * (.3 + a) * (.10 + .20 * age), side = b * w, r = out - (.55 - .35 * age) * b * b * w * .8, h = up + frill * sin(b * 9 + a * 13 + a1) + .5 * frill * sin(b * 23 - a * 17 + a2) + .05 * sin(a * 16 + b * 6 + a2);
      return [cos(turn) * r - sin(turn) * side, h, sin(turn) * r + cos(turn) * side];
    };
    for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) { const a = i / U, b = j / V * 2 - 1, e = .004; P.push(...at(a, b)); N.push(...unit(cross(sub(at(a, b + e), at(a, b - e)), sub(at(a + e, b), at(a - e, b))))); X.push(a, b, age, a1); if (i < U && j < V) { const o = start + i * (V + 1) + j; T.push(o, o + V + 1, o + 1, o + 1, o + V + 1, o + V + 2); } }
  }
  return { P, N, X, T };
}
const pow_ = Math.pow;
const FACE = "Optima";
const EDGE = (() => { const g = new OffscreenCanvas(9, 9).getContext("2d"); g.font = `bold 205px ${FACE}`; return .12 - g.measureText("6").actualBoundingBoxLeft / 100 + .05; })();   // the left side of a 6
const arrow = (grow) => solid((g) => { g.translate(.25, .2); g.scale(.098, .098); g.lineJoin = "round"; g.beginPath(); [[0, 0], [0, 15.4], [3.6, 12.1], [5.9, 17.4], [8.6, 16.2], [6.4, 11.1], [11.2, 11.1]].forEach((q) => g.lineTo(...q)); g.closePath(); g.fill(); if (grow) { g.lineWidth = 2.5; g.stroke(); } }, 1.7, 2.3, .025, grow ? .10 : .135, .03);
const figure = (text) => solid((g) => { g.font = `bold 2.05px ${FACE}`; g.textBaseline = "alphabetic"; g.fillText(text, .12, 1.62); }, text.length * 1.0 + .9, 1.74, .02, .20, .06);

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
gl.getExtension("OES_texture_float_linear");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp sampler3D;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + text.split("\n").map((l, i) => `${i + 3}: ${l}`).filter((l) => gl.getShaderInfoLog(s).includes(`0:${l.split(":")[0]}:`)).join("\n")); gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full);
    set[name] = (v) => type === gl.FLOAT ? (v.length ? gl.uniform1fv(at, v) : gl.uniform1f(at, v)) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : type === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(at, false, v) : gl.uniform1i(at, v);
  }
  return (values) => { gl.useProgram(p); for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); const near = format === gl.DEPTH_COMPONENT32F || format === gl.RGBA32F;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, format === gl.DEPTH_COMPONENT32F ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h, unit };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
function load({ P, N, X, T }) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  [[P, 3], [N, 3], [X, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW);
  return () => { gl.bindVertexArray(a); gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0); };
}

// Skin: a block of cells that repeats, kept as slopes, so that they stay smooth however near one goes. 8 cells to a side, 80 steps.
function cells(unit_) {
  const n = 80, C = 8, s = [], r = (() => { let a = 7; return () => (a = a * 16807 % 2147483647) / 2147483647; })();
  for (let i = 0; i < C ** 3; i++) s.push([r(), r(), r()]);
  const h = new Float32Array(n ** 3), out = new Float32Array(n ** 3 * 4);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const px = x / n * C, py = y / n * C, pz = z / n * C, ix = floor(px), iy = floor(py), iz = floor(pz); let a = 9, b = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = s[(ix + i + C) % C + C * ((iy + j + C) % C + C * ((iz + k + C) % C))], e = hypot(ix + i + .15 + q[0] * .7 - px, iy + j + .15 + q[1] * .7 - py, iz + k + .15 + q[2] * .7 - pz); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    h[x + n * (y + n * z)] = 1 - exp(-(b - a) * 5.5) - .25 * a * a;
  }
  const g = (x, y, z) => h[(x + n) % n + n * ((y + n) % n + n * ((z + n) % n))];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) out.set([(g(x + 1, y, z) - g(x - 1, y, z)) * n / C / 2, (g(x, y + 1, z) - g(x, y - 1, z)) * n / C / 2, (g(x, y, z + 1) - g(x, y, z - 1)) * n / C / 2, g(x, y, z)], 4 * (x + n * (y + n * z)));
  gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, n, n, n, 0, gl.RGBA, gl.FLOAT, out); gl.generateMipmap(gl.TEXTURE_3D);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
}
const LENS = `
    uniform vec3 eye, right, up, ahead; uniform vec4 lens; uniform vec2 shift, jig;             // lens: x, y, focus, tangent of half the height
    vec4 see(vec3 p) { vec3 q = p - eye; float x = dot(q, right), y = dot(q, up), z = dot(q, ahead); vec2 a = (vec2(x, y) - lens.xy + lens.xy * z / lens.z) / lens.w * vec2(${H / W}, 1); const float n = .8, f = 400.; return vec4(a + (shift + jig) * z, (f + n) / (f - n) * z - 2. * f * n / (f - n), z); }`;
const SHADE = `uniform vec3 sunX, sunY, sunZ, skyX, skyY, skyZ, mid; const float REACH = 5.2;
    vec3 under(vec3 p, vec3 X, vec3 Y, vec3 Z) { p -= mid; return vec3(dot(p, X), dot(p, Y), -dot(p, Z)) / REACH * .5 + .5; }`;

const drop = program(`${BEND} ${SHADE} void main() { vec3 n, p = put(n); gl_Position = vec4(under(p, sunX, sunY, sunZ) * 2. - 1., 1); }`, `void main() {}`);

// ---------------------------------------------------------------- the room, the lamps, the stuff

const LIGHT = `
    uniform vec3 key, sky, winX, winY, winZ; uniform float keyI, skyI, blueTo, done; uniform sampler2D dropA, dropB, page, twin; uniform vec4 pageAt; uniform vec2 size;
    ${SHADE} ${NOISE}
    const vec3 WINDOW = vec3(1., .97, .92) * 12., SUN = vec3(1.06, 1., .90); const vec3 BLUE = vec3(.022, .075, .80), PAGE = vec3(.86, .85, .93);
    // The room without its window: a white screen behind, a pale room in front.
    vec3 room(vec3 d) { float w = smoothstep(.1, -.35, d.z); vec3 c = mix(vec3(.50, .51, .58), PAGE * 1.1, w); c = mix(c, vec3(.80, .82, .90), smoothstep(.35, .9, d.y)); return mix(c, vec3(.40, .41, .52), smoothstep(.05, -.4, d.y)); }
    float pane(vec3 d, float r) { float z = dot(d, winZ); if (z < .05) return 0.; vec2 u = vec2(dot(d, winX), dot(d, winY)) / z; vec2 a = abs(u) - vec2(.30, .42); float e = .02 + r;
      float m = smoothstep(e, -e, a.x) * smoothstep(e, -e, a.y); float bars = smoothstep(.022 - r, .022 + e, abs(u.x)) * smoothstep(.022 - r, .022 + e, abs(u.y + .12)); return m * mix(bars, 1., clamp(r * 3., 0., 1.)); }
    // How deep a point lies behind the first thing the light meets, in cm.
    float behind(sampler2D m, vec3 p, vec3 X, vec3 Y, vec3 Z) { vec3 q = under(p, X, Y, Z); if (any(greaterThan(abs(q.xy - .5), vec2(.499)))) return 0.; return max(0., (q.z - texture(m, q.xy).r) * 2. * REACH); }
    uniform float glass;
    vec3 floor_(float x) { return x < blueTo ? vec3(.10, .17, .85) : vec3(.72, .72, .84); }`;
const vertex = `${BEND} ${LENS} out vec3 P, N, R, S; out vec4 X; out float Z; uniform float mirror;
    void main() { vec3 n; P = put(n); if (mirror > 0.) { P.y = 2. * .05 - P.y; n.y = -n.y; } N = n; R = a_p; S = a_n; X = a_x; gl_Position = see(P); Z = gl_Position.w; }`;
const head = `in vec3 P, N, R, S; in vec4 X; in float Z; out vec4 ink; uniform vec3 eye; uniform vec4 lens; uniform float open; uniform sampler3D skin; uniform float now, mirror;
    ${LIGHT}
    // How wide this point is out of focus, in points of the picture.
    float blur() { return open * abs(1. / Z - 1. / lens.z) / lens.w * ${H / 2}.; }
    // A slope found on the screen, for anything whose height is known: Mikkelsen, Bump Mapping Unparametrized Surfaces on the GPU, 2010.
    vec3 bump(vec3 n, float h) { vec3 a = dFdx(P), b = dFdy(P), r = cross(b, n), s = cross(n, a); float k = dot(a, r); return normalize(abs(k) * n - sign(k) * (dFdx(h) * r + dFdy(h) * s)); }
    vec3 mirrored(vec3 n, vec3 v, float rough, float f0, float lit) { vec3 r = reflect(-v, n); float f = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.); return f * (room(r) * mix(.35, 1., lit) * smoothstep(-.6, .1, r.y + .4) + pane(r, rough) * WINDOW * lit); }`;

const mats = {};
// The animal. Light goes in, comes out paler and redder a little way off; thin edges glow.
mats.body = program(vertex, `${head} uniform vec3 pupil[2];
    void main() {
      if (mirror > 0. && P.y > .05) discard;
      vec3 n = normalize(N), v = normalize(eye - P), s = normalize(S); if (dot(n, v) < 0. && dot(n, v) > -.2) n = normalize(n - v * dot(n, v) * 1.02);
      const vec3 DEEP_ = vec3(1.7, 2.7, 3.7), flesh = vec3(1.0, .76, .60);
      if (R.y < .02 && s.y < -.6 && glass > .5) {                                                        // the sole, pressed flat on the glass: waves run forwards in it, faster than it goes
        float u = (R.x + 3.5) / 6.25, w = .80 * pow(sin(clamp(u / .55, 0., 1.) * 1.5708), .8) * (1. - .10 * smoothstep(.55, .8, u)) * (u > .9 ? sqrt(max(0., 1. - pow((u - .9) / .1, 2.))) : 1.), e = min(w - abs(R.z), 6.25 * min(u, 1. - u) * .8);
        float side = R.z / max(w, .1), run = R.x * 2.2 - now * .85 + .30 * side * side + .16 * n2(R.xz * vec2(1.5, 3.)), f = fract(run), wave = smoothstep(.0, .09, f) * smoothstep(.42, .12, f), inner = smoothstep(.08, .24, e);
        vec4 a = textureLod(skin, R * vec3(3.2, 1., 3.2) + 3., 0.), b = textureLod(skin, R * 7.1, 0.);
        float thick = smoothstep(.0, .55, e), clear_ = exp(-behind(dropB, P + vec3(0, .02, 0), skyX, skyY, skyZ) * .55);
        vec3 c = mix(vec3(1.15, 1.02, .90), vec3(.92, .66, .55), thick); c = mix(c, vec3(.55, .27, .24), wave * inner * .55); c += vec3(.20, .18, .15) * inner * smoothstep(.44, .56, f) * smoothstep(.96, .62, f);
        c *= .93 + .09 * a.w; c *= .96 + .05 * b.w; c = mix(c, c * vec3(.80, .74, .76), exp(-pow(side / .07, 2.)) * inner * .5); c *= mix(.80, 1.10, clear_); c = mix(c, c * vec3(.86, .80, .84), smoothstep(-2.2, -.6, R.x) * smoothstep(1.7, .3, R.x) * thick * .6);
        vec3 m = normalize(vec3((a.x * .10 + (f < .5 ? .5 : -.25) * inner * .35), -1., a.z * .10)); c += pane(reflect(-v, m) * vec3(1, -1, 1), .25) * .10 + smoothstep(.05, .0, e) * vec3(.10, .12, .2);
        ink = vec4(c * .94, 1); return;
      }
      bool eyes = X.y > .5 && X.y < 2.5; float feeler = X.w, along = X.z, step_ = max(length(dFdx(R)), length(dFdy(R))) * (1. + blur() * .12);
      // Knobs: long cells in slanting rows on the flank, small ones on the head; a finer grain on them.
      vec3 q = vec3(R.x * .62 + R.y * .42, R.y * 1.05 - R.x * .20, R.z); float big = 1.95;
      vec4 a = textureLod(skin, q * big, log2(max(step_ * big * 80., 1.))), b = textureLod(skin, q.zxy * 5.3, log2(max(step_ * 5.3 * 80., 1.))), c = textureLod(skin, R * .31, 1.);
      float rough = X.x, rim = smoothstep(.20, .09, R.y) * (1. - feeler);
      vec3 g = a.xyz * .115 * rough + b.xyz * .022 * (.25 + .75 * rough); g.x += cos(R.x * 40. + 2. * sin(R.x * 7.)) * .22 * rim * step(.02, R.y); g.y += .5 * (smoothstep(.17, .20, R.y) - smoothstep(.20, .24, R.y)) * (1. - feeler);
      g -= s * dot(g, s); vec3 e = cross(s, n); float k = dot(s, n); vec3 G = k > -.98 ? g * k + cross(e, g) + e * dot(e, g) / (1. + k) : g;
      vec3 rough_n = normalize(n - G * 1.7), wet_n = normalize(n - G * 1.05);
      // Colour: cream, greyer along the back, a pale rim. The grooves are only a little darker: it is the light that draws them.
      float h = mix(.70, a.w, rough), back = smoothstep(.40, .95, R.y) * (1. - feeler);
      vec3 base = mix(vec3(.56, .41, .37), vec3(.90, .77, .64), smoothstep(.0, .75, h)); base *= mix(vec3(1), vec3(.70, .66, .72), back * (.55 + .7 * c.w)); base = mix(base, vec3(.95, .84, .70), rim * .8);
      base = mix(base, vec3(.80, .66, .60), feeler);
      base *= vec3(.75, .745, .76); float iris = 0.;
      if (eyes) {
        float L = 1.5; base = mix(base, vec3(.30, .24, .27), smoothstep(.15, .7, along) * (1. - smoothstep(1.22, 1.36, along)) * .55); base = mix(base, vec3(.60, .50, .42), smoothstep(1.28, 1.42, along));
        float d = min(length(R - pupil[0]), length(R - pupil[1])); iris = smoothstep(.056, .032, d); base = mix(base, vec3(.36, .27, .25), smoothstep(.10, .04, d) * .5); base = mix(base, vec3(.012, .010, .016), iris);
      }
      float sun = behind(dropA, P + n * .012, sunX, sunY, sunZ), air = behind(dropB, P + n * .012, skyX, skyY, skyZ);
      float lit = smoothstep(.09, .02, sun), open_ = smoothstep(.12, .03, air), nl = dot(rough_n, key), nw = dot(n, key), glow = 1. - iris;
      vec3 through = exp(-sun * DEEP_) * flesh * (.16 + .62 * smoothstep(.4, -.8, nw)), wrap = (max(nl, 0.) * .80 + vec3(.20, .10, .06) * max((nw + .5) / 1.5, 0.)) * lit;
      vec3 seen = base * keyI * SUN * (wrap + through * glow), from = room(sky) * skyI;
      seen += base * from * (max(dot(rough_n, sky), 0.) * open_ + exp(-air * DEEP_ * 1.2) * flesh * .42 * glow);
      seen += base * floor_(P.x) * .26 * max(.35 - n.y * .65, 0.) * smoothstep(1.4, .0, P.y);          // what the bar throws back
      seen *= mix(1., smoothstep(-.45, .45, a.w), rough * .75);
      seen += mirrored(wet_n, v, .03, .042, mix(lit, 1., .10)) * mix(1.5, .9, h);
      ink = vec4(seen, 1);
    }`);
// The shell: three coats of amber, bands, growth lines, a worn tip, a thin lip that the light comes through.
mats.shell = program(vertex, `${head}
    void main() {
      if (mirror > 0. && P.y > .05) discard;
      vec3 n = normalize(N), v = normalize(eye - P); bool in_ = dot(n, v) < 0.; if (in_) n = -n;
      float u = X.x, w = X.y, g = exp(-${GROW.toFixed(5)} * u * 6.28318), run = (1. - g) * 60., V = w > .5 ? w - 1. : w, soft_ = blur();
      float px = max(length(dFdx(P)), length(dFdy(P))) * (1. + soft_ * .14), fine = clamp(.02 / px - .3, 0., 1.), mid_ = clamp(.06 / px - .3, 0., 1.);
      float bow = run + 1.6 * V * V + .25 * sin(V * 9.);                                        // growth lines run slightly bowed across the whorl
      float lines = (n1(bow * 1.1) * .5 + n1(bow * 2.9 + 9. + .5 * n2(vec2(bow, V * 8.))) * .36 + (n1(bow * 7. + 3.) * .20 * mid_ + n1(bow * 17. + V * 2.) * .10 * fine) * smoothstep(.25, .7, n2(vec2(bow * .8, V * 14. + 3.)))), dents = n2(vec2(bow * 1.3, V * 26.)) * .5 + n2(vec2(bow * 3.4, V * 60.)) * .4 * mid_;
      float scar = exp(-pow((u - .23) / .006, 2.)) + .7 * exp(-pow((u - .62) / .005, 2.));       // two winters
      float mud = smoothstep(.66, .86, f2(vec2(bow * 3.1, V * 44.)) + .30 * smoothstep(.27, .37, V) + .16 * smoothstep(-.20, -.30, V)) * smoothstep(.0, .3, u);
      float height = (lines * .021 + dents * .012 - scar * .03 + mud * .006) * g; vec3 m = bump(n, height), clear = bump(n, (n1(bow * .9) * .010 + n2(vec2(bow * .7, V * 11.)) * .010 + lines * .0016) * g);
      vec3 honey = vec3(.88, .37, .035), cream = vec3(.97, .66, .22), dark = vec3(.30, .075, .012);
      float patch_ = f2(vec2(bow * .55, V * 5.)), band = 0.; for (int i = 0; i < 4; i++) { float c = float[4](-.115, .005, .100, .185)[i], wd = float[4](.036, .034, .026, .018)[i]; band += smoothstep(wd, wd * .55, abs(V - c + .006 * sin(bow * .9 + float(i) * 2.))); }
      float flame = smoothstep(.40, .62, n2(vec2(bow * .95 + V * 6., V * 9. + 4.)) * .7 + lines * .35);
      vec3 base = mix(honey, cream, smoothstep(.25, .75, patch_) * .7 + .15); base = mix(base, dark, clamp(band, 0., 1.) * (1. - flame * .55) * .94); base *= .62 + .36 * lines;
      float worn = smoothstep(2.3, 4.0, u + .35 * n2(vec2(u * 20., w * 30.))); base = mix(base, vec3(.86, .76, .62), worn * .75);
      float lip = exp(-u * 34.); base = mix(base, vec3(.97, .90, .82), lip); if (in_) base = vec3(.93, .80, .72);
      base = mix(base, base * vec3(.42, .40, .46) + vec3(.03, .025, .02), mud * .8);
      float sun = behind(dropA, P + n * .02, sunX, sunY, sunZ), air = behind(dropB, P + n * .02, skyX, skyY, skyZ), lit = smoothstep(.10, .02, sun), open_ = smoothstep(.16, .03, air);
      float thin = .10 + .55 * exp(-u * 9.); vec3 through = base * base * thin * (exp(-sun * vec3(.5, 1.3, 3.)));
      vec3 seen = base * keyI * SUN * (max(dot(m, key), 0.) * lit * .92 + through * smoothstep(.35, -.5, dot(n, key)));
      seen += base * room(sky) * skyI * (max(dot(m, sky), 0.) * open_ + .5 * thin * smoothstep(.3, -.5, dot(n, sky)));
      seen += base * floor_(P.x) * .26 * max(.3 - n.y * .7, 0.) * smoothstep(2.6, .4, P.y);
      float gloss = 1. - .8 * worn - .6 * mud; seen += mirrored(clear, v, .02, .05, mix(lit, 1., .1)) * max(gloss, .06);
      ink = vec4(seen, 1);
    }`);
// Lacquer: the figures and the pointer.
mats.solid = program(vertex, `${head} uniform vec3 paint;
    void main() {
      if (mirror > 0. && P.y > .05) discard;
      vec3 n = normalize(N), v = normalize(eye - P); float sun = behind(dropA, P + n * .02, sunX, sunY, sunZ), air = behind(dropB, P + n * .02, skyX, skyY, skyZ), lit = smoothstep(.10, .02, sun), open_ = smoothstep(.14, .03, air);
      vec3 seen = paint * (keyI * SUN * max(dot(n, key), 0.) * lit + room(sky) * skyI * max(dot(n, sky), 0.) * open_ + floor_(P.x) * .2 * max(.2 - n.y, 0.) * smoothstep(1., 0., P.y));
      ink = vec4(seen + mirrored(n, v, .04, .04, mix(lit, 1., .3)), 1);
    }`);
// Lettuce: thin, so half of its light comes through; pale ribs that fork.
mats.leaf = program(vertex, `${head}
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); if (dot(n, v) < 0.) n = -n; float a = X.x, b = X.y, age = X.z, c = abs(b);
      float rib = smoothstep(.10 * (1.1 - a), .0, c), v1 = abs(fract(a * 7. - c * 2.2 + .1 * X.w) - .5), v2 = abs(fract(a * 19. + b * 9. + X.w) - .5), veins = smoothstep(.10, .0, v1) * smoothstep(1., .5, c) * .7 + smoothstep(.10, .0, v2) * .25;
      vec3 m = bump(n, -.020 * (rib + veins) + .02 * n2(vec2(a * 26., b * 18.) + X.w * 7.));
      vec3 base = mix(vec3(.62, .74, .20), vec3(.10, .36, .035), clamp(age * .9 + .35 * a * age + .2 * c - .12, 0., 1.)); base = mix(base, vec3(.80, .88, .55), clamp(rib * .9 + veins * .35 + .35 * (1. - a) * (1. - c), 0., .9));
      float sun = behind(dropA, P + n * .03, sunX, sunY, sunZ), air = behind(dropB, P + n * .03, skyX, skyY, skyZ), lit = exp(-sun * 5.), open_ = exp(-air * 4.);
      vec3 seen = base * keyI * SUN * lit * (max(dot(m, key), 0.) * .8 + max(-dot(m, key), 0.) * .55 * vec3(.9, 1.1, .3)) + base * room(sky) * skyI * open_ * (max(dot(m, sky), 0.) + .4 * max(-dot(m, sky), 0.));
      ink = vec4(seen + mirrored(m, v, .18, .03, lit) * .7, 1);
    }`);
// The page on the wall behind. It shines a little, being a screen.
const PAPER = `vec3 paper(vec2 p, float soft_) { vec2 u = (p - pageAt.xy) / pageAt.zw; u.y = 1. - u.y; u.x = u.x * .5; float l = log2(max(soft_ * ${(1600).toFixed(1)} / pageAt.z, 1.)); vec2 lo = vec2(.004, .004); vec2 a = clamp(u, lo, vec2(.496, .996)); return mix(textureLod(page, a, l).rgb, textureLod(page, a + vec2(.5, 0), l).rgb, done); }`;
mats.wall = program(vertex, `${head} ${PAPER}
    void main() { float px = max(length(dFdx(P)), length(dFdy(P))); vec3 c = paper(P.xy, px * (1. + blur() * .2)); float sun = behind(dropA, P, sunX, sunY, sunZ); float y = P.y + 4.3, under = smoothstep(2.6, .3, abs(y)) * smoothstep(-6., 0., P.x) * smoothstep(48., 42., P.x); ink = vec4(c * 1.14 * (1. - .15 * smoothstep(.02, .1, sun)) * (1. - .09 * under), 1); }`);
// The bar is glass: into it, about inside, and out again, or up against the blue from below.
mats.glass = program(vertex, `${head} ${PAPER} uniform float wall;
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float smear = n2(P.xz * vec2(3., 9.)) ;
      vec3 r = refract(-v, n, 1. / 1.5), p = P, tint = vec3(1), seen = vec3(0); float gone = 0.;
      if (glass > .5) {                                                                    // from below: only its skin and its round edge
        float edge = smoothstep(.12, .75, 1. - abs(n.y)); vec3 q = reflect(-v, n);
        // A rim of wet round the foot, and a soft window in the underside.
        vec2 g = P.xz - vec2(foot, 0); float u = (g.x + 3.5) / 6.25, w = u > 0. && u < 1. ? .80 * pow(sin(clamp(u / .55, 0., 1.) * 1.5708), .8) * (1. - .10 * smoothstep(.55, .8, u)) * (u > .9 ? sqrt(max(0., 1. - pow((u - .9) / .1, 2.))) : 1.) : 0.;
        float e = u < .9 ? abs(g.y) - w : length(vec2(max(g.x - 2.125, 0.), g.y)) - .72, wide_ = .055 + .11 * n2(vec2(g.x * 1.3, g.y * 1.4 + 5.)) + .02 * n2(g * 9.), there = smoothstep(-3.5, -2.6, g.x), wet = smoothstep(.0, .02, e) * smoothstep(wide_ + .02, wide_ - .02, e) * there, brink = smoothstep(wide_ - .035, wide_ - .005, e) * smoothstep(wide_ + .02, wide_, e) * there * (.35 + .65 * smoothstep(.2, -.6, g.y));
        vec2 l = vec2(g.x * .94 + g.y * .34, g.y * .94 - g.x * .34) - vec2(1.9, -1.35); vec2 pn = abs(l) - vec2(1.25, .52); float lamp = smoothstep(.25, -.12, pn.x) * smoothstep(.22, -.10, pn.y) * smoothstep(.0, .10, abs(l.x)) * .16;
        if (edge < .02) { float al = lamp + wet * .22 + brink * .55; ink = vec4(vec3(1.05, 1.06, 1.12) * lamp + vec3(.62, .60, .74) * wet * .22 * (1. - brink) + vec3(1.35) * brink * .55, al + .02); return; } seen = room(q) * (.05 + .55 * edge) + pane(q, .03) * .3 + mix(vec3(.65, .70, .95), vec3(.15, .2, .55), smoothstep(.4, .9, edge)) * edge * .6; ink = vec4(seen, .06 + .85 * edge); return;
      }
      if (dot(n, v) < 0.) discard;
      for (int i = 0; i < 5; i++) {
        if (p.x < blueTo - .02) { seen += tint * vec3(.045, .13, .90); tint *= 0.; break; } vec3 lo = vec3(blueTo - .04, -${DEEP}, -${HALF}), hi = vec3(ends_.y, 0, ${HALF}); vec3 t3 = mix((lo - p) / r, (hi - p) / r, step(0., r)); t3 = max(t3, 1e-4); float t = min(t3.x, min(t3.y, t3.z)); if (i == 0 && t < .02) { t = .02; }
        p += r * t; gone += t; vec3 m = t == t3.x ? vec3(-sign(r.x), 0, 0) : t == t3.y ? vec3(0, -sign(r.y), 0) : vec3(0, 0, -sign(r.z));
        if (m.x > .5) { seen += tint * mix(vec3(.03, .085, .74), vec3(.07, .19, .98), smoothstep(-1.3, .1, p.y)) * (.62 + .55 * smoothstep(-.8, 1.4, p.z)); tint *= 0.; break; }
        if (m.y < -.5) { vec2 f = vec2((p.x - foot + .3) / 3., p.z / .78); float sole = smoothstep(1.05, .95, length(f)); seen += tint * vec3(.72, .56, .50) * sole; tint *= 1. - sole; }
        vec3 o = refract(r, m, 1.5); float f = dot(o, o) < .01 ? 1. : .06;
        if (f < 1.) { vec3 c = m.z > .5 ? paper((p + o * ((wall - p.z) / min(o.z, -.05))).xy, 6.) : room(o) + pane(o, .1) * keyI * .5; seen += tint * (1. - f) * c * .92; tint *= f; if (f < .1) break; }
        r = reflect(r, m);
      }
      seen += tint * .6; seen *= exp(-gone * vec3(.030, .024, .008)); seen = mix(seen, vec3(.88, .88, .96), .10);
      float shade = exp(-behind(dropA, P + n * .02, sunX, sunY, sunZ) * 3.); 
      vec3 q = reflect(-v, n); float f = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.); vec3 sky_ = room(q) + pane(q, .015 + .05 * smear) * WINDOW * mix(.3, 1., shade);
      if (n.y > .6) { vec4 tw = texture(twin, gl_FragCoord.xy / size); sky_ = mix(sky_, tw.rgb, tw.a); }
      seen = seen * (1. - f) * mix(.80, 1., n.y > .6 ? shade : 1.) + sky_ * f;
      ink = vec4(seen, 1);
    }`.replace("void main() {\n      vec3 n = normalize(N), v = normalize(eye - P); float smear", "uniform vec2 ends_; uniform float foot;\n    void main() {\n      vec3 n = normalize(N), v = normalize(eye - P); float smear"));
// The trail: a thick blue film, deeper where it is deep, with a few bubbles in it.
mats.film = program(vertex, `${head}
    void main() {
      vec3 v = normalize(eye - P), n = normalize(N); float px = max(length(dFdx(P)), length(dFdy(P))) * (1. + blur() * .12), fine = clamp(.03 / px - .3, 0., 1.);
      float swell = f2(P.xz * vec2(1.1, 2.6)) * .030 + n2(P.xz * vec2(5., 9.)) * .0022; float ring = 0., dome = 0.;
      for (int L = 0; L < 2; L++) { float s = L == 0 ? 1.6 : 4.5; vec2 c = floor(P.xz * s), u = fract(P.xz * s); float h = h2(c + 11. * float(L)); if (h > .70) { vec2 o = .3 + .4 * vec2(h2(c + 3.), h2(c + 8.)); float r = (.05 + .16 * h2(c + 5.)), d = length(u - o) / r; dome += .012 / s * 3. * r * 4. * sqrt(max(0., 1. - d * d)); ring += (smoothstep(.75, .95, d) * smoothstep(1.06, .98, d)) * fine; } }
      float top = smoothstep(.5, .95, N.y); vec3 flat_ = n; n = bump(n, (swell + dome * fine) * (.25 + .75 * top)); ring *= top;
      float sun = behind(dropA, P + N * .03, sunX, sunY, sunZ), air = behind(dropB, P + N * .03, skyX, skyY, skyZ), lit = smoothstep(.08, .02, sun), open_ = smoothstep(.12, .03, air);
      float front = smoothstep(.55, .0, blueTo - P.x), edge = pow(1. - abs(dot(flat_, v)), 2.);
      vec3 body_ = mix(BLUE, vec3(.09, .24, .98), clamp(front * .8 + edge * .6, 0., 1.)); vec3 seen = body_ * (keyI * SUN * lit * .62 * max(dot(n, key), 0.) + room(sky) * skyI * open_ * max(dot(n, sky), 0.) * .9 + .16 + .22 * smoothstep(-1.3, .1, P.y) + .35 * front + glass * (.35 + .5 * smoothstep(.0, 1., front)));
      seen += ring * vec3(.10, .20, .5) * (lit + .3);
      vec3 q = reflect(-v, n); float f = .035 + .965 * pow(1. - max(dot(n, v), 0.), 5.); vec3 sky_ = room(q) + pane(q, .02) * WINDOW * mix(.05, 1., lit);
      vec4 tw = texture(twin, gl_FragCoord.xy / size + (n.xz - N.xz) * vec2(.10, .16)); sky_ = mix(sky_, tw.rgb, tw.a * top * (1. - glass));
      ink = vec4(mix(seen, sky_, f), 1);
    }`);
const back = program(`${LENS} out vec3 D; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, .9999, 1); vec2 q = (p - shift) * lens.w * vec2(${W / H}, 1); D = ahead + right * q.x + up * q.y; }`, `in vec3 D; out vec4 ink; ${LIGHT} void main() { vec3 d = normalize(D); ink = vec4(room(d) + pane(d, .3) * keyI * .25, 1); }`);
const sum = program(`void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`, `uniform sampler2D from; uniform float part; out vec4 ink; void main() { ink = vec4(min(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, 24.) * part, 1); }`);
const copy = program(`void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`, `uniform sampler2D from; uniform vec2 size; out vec4 ink; void main() { vec2 u = gl_FragCoord.xy / size; vec3 c = vec3(0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += min(texelFetch(from, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb, 12.); ink = vec4(c / 16., 1); }`);
// Camera: a little glow, tone, the words, grain last.
const develop = program(`void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`, `uniform sampler2D from, glow, words; uniform float seed, bright; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .70), b = max(x - .70, 0.); return a + .30 * (1. - exp(-b / .42)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * bright, g = vec3(0);
      for (int i = 2; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb * bright - .85, 0.) * .06; c += g * vec3(1, .97, .95);
      vec2 d = u - .5; c *= 1. - .22 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = mix(vec3(l), c, 1.04); c = pow(c, vec3(1. / 2.2)); c = c * .972 + vec3(.012, .012, .018);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .042 * (.5 + 1.2 * l * (1. - l) * 2.); ink = vec4(c, 1); }`);

// ---------------------------------------------------------------- the page behind, waiting and done, side by side in one picture

const PW = 1600, PH = 900, sheet = new OffscreenCanvas(PW * 2, PH), pen = sheet.getContext("2d");
function draws(photo) {
  const g = pen; g.fillStyle = "#efedf8"; g.fillRect(0, 0, PW * 2, PH); g.scale(PW / 1920, PW / 1920);
  const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, grey = "#cbc6e2", pale = "#dcd9ec";
  box(120, 66, 210, 30, 15, grey); box(1290, 70, 110, 22, 11, pale); box(1440, 70, 110, 22, 11, pale); box(1590, 70, 210, 22, 11, pale);
  box(120, 190, 760, 88, 22, grey); box(120, 306, 560, 88, 22, grey); box(120, 446, 700, 26, 13, pale); box(120, 492, 560, 26, 13, pale); box(120, 560, 250, 70, 35, grey); box(1010, 170, 790, 500, 28, grey); box(1250, 890, 550, 26, 13, pale); box(1250, 936, 430, 26, 13, pale);
  // The same places, filled: a greengrocer who does not exist.
  g.translate(1920, 0); g.fillStyle = "#fbfaf0"; g.fillRect(0, 0, 1920, 1080); g.fillStyle = "#17381f"; g.font = "900 40px Charter"; g.fillText("Pell & Daughter", 118, 96);
  g.font = "bold 30px Charter"; g.textAlign = "right"; g.fillText("Lettuces        Beans        Basket (0)", 1800, 94); g.textAlign = "left"; g.font = "900 94px Charter"; g.fillText("Lettuces,", 115, 262); g.fillText("cut this morning", 115, 372);
  g.font = "36px Charter"; g.fillText("Six kinds, still wet. £1.40 each.", 120, 462); box(120, 540, 290, 78, 39, "#e4492b"); g.fillStyle = "#fff"; g.font = "bold 34px Charter"; g.fillText("Add to basket", 160, 591);
  g.save(); g.beginPath(); g.roundRect(1010, 150, 790, 530, 28); g.clip(); g.drawImage(photo, 1010 - 76, 150, 942, 530); g.restore();
}
gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
const sendPage = () => { gl.activeTexture(gl.TEXTURE5); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
const type = new OffscreenCanvas(W, H), ink = type.getContext("2d"); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

// ---------------------------------------------------------------- all of it, sent once

cells(7);
const things = { body: load(skin(body, [-3.62, -.06, -1], [4.0, 2.3, 1], .024, about)), shell: load(shell()), glass: load(pill(HALF, CURVE, glassRings)), film: load(pill(FILM, CURVE + LAYER, filmRings)),
  wall: load({ P: [-200, -120, 0, 200, -120, 0, 200, 120, 0, -200, 120, 0], N: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], X: Array(16).fill(0), T: [0, 1, 2, 0, 2, 3] }), leaf: load(lettuce()), tip: load(arrow(true)), core: load(arrow(false)), ...Object.fromEntries([59, 60, 61, 62, 63, 100].map((n) => [n, load(figure(n + "\u2009%"))])) };
const SIZE = 1024, dropA = board(SIZE, SIZE, 0, gl.DEPTH_COMPONENT32F), dropB = board(SIZE, SIZE, 1, gl.DEPTH_COMPONENT32F), twin = board(W / 2, H / 2, 2, gl.RGBA16F, true), look = board(W, H, 3, gl.RGBA16F, true), film = board(W, H, 4, gl.RGBA32F), glow = board(W / 4, H / 4, 8, gl.RGBA16F, false, 7), empty = gl.createVertexArray();

// ---------------------------------------------------------------- the shots

const HELD = -5.6;                                                                     // where the page stands behind the bar
const flat = (x, y, d, wide, rest = {}) => ({ eye: [x, y, d], ahead: [0, 0, -1], up: [0, 1, 0], half: wide / 2 / d * H / W, ...rest });
const from = (eye, to, wide, rest = {}) => { const ahead = unit(sub(to, eye)), right = unit(cross(ahead, [0, 1, 0])); return { eye, ahead, up: cross(right, ahead), half: tan(wide * PI / 360) * H / W, focus: hypot(...sub(to, eye)), ...rest }; };
function shot(t) {
  const S = place(t);
  if (t < SHELL) { const p = soft((t - .25) / 1.5); return flat(S + .15, 4.6, 40, 17.5, { shift: [0, .76], focus: mix(36, 40, p), open: 1.25, window: [-.62, .66, .42] }); }
  if (t < NEAR) { const p = (t - SHELL) / (NEAR - SHELL); return from([S + .5, 3.0, 8.5], [S + mix(-.75, -.45, p), mix(2.15, 2.05, p), 1.1], 27, { open: .38, focus: mix(7.95, 8.5, p), window: [-.58, .74, .30] }); }
  if (t < BELOW) { const p = soft((t - NEAR) / 2.3); return from([S + 1.2, 2.6, 11], [S + mix(-1.9, -.1, p), 1.55, .3], 40, { open: 1.0, focus: mix(10.0, 10.7, p), window: [-.60, .74, .12] }); }
  if (t < TOUCH) return { eye: [S - .05, -11, .22], ahead: [0, 1, 0], up: [0, 0, 1], half: .165, focus: 11, open: .35, window: [-.4, .85, .3], below: 1 };
  if (t < VISIT) return from([S + 4.6, 2.2, 8.4], [S + 3.3, 1.30, .2], 33, { open: .75, focus: 8.05, window: [-.60, .74, .12] });
  if (t < OTHER) return from([S + 2.6, 4.2, 17], [S - .1, 2.3, 0], 40, { open: .7, window: [-.62, .66, .42] });
  if (t < NAME) return flat(20, 7, 95, 53.2 * 95 / (95 - HELD), { shift: [0, .1155], focus: 98, open: .5, window: [-.62, .66, .42] });
  if (t < ARRIVE) return from([S + 6.2, 2.9, 11.5], [S - .5, 2.2, 0], 42, { open: .9, focus: 11.9, window: [-.60, .74, .12] });
  return from([BAR + 2.0, 2.7, 13], [BAR + 1.15, 1.75, 0], 53, { open: .8, window: [-.60, .74, .12] });
}
// Where the tip of a feeler is: the same bending as in the shader, for one point.
function tip({ neck, keep, veer }, i, more = 0) {
  const f = FEELERS[i], v = veer[i], L = f.long, s1 = L * keep[i] + more, turn = (p, k) => { const a = v.map((x) => x * k), l = hypot(...a); if (l < 1e-5) return p; const q = a.map((x) => x / l), c = cross(q, p), d = dot(q, p); return p.map((x, j) => x * cos(l) + c[j] * sin(l) + q[j] * d * (1 - cos(l))); };
  let c = f.root; for (let n = 0; n < 6; n++) c = add(c, turn(f.way, (n + .5) / 6 * clamp(s1 / (L * .5))), s1 / 6);
  c = [c[0] + neck[2] * step(.4, 2.6, c[0]), c[1], c[2]]; const s = c[0] - .75, up = step(.05, .7, c[1]), a = neck[0] * mix(.55, 1, up), k = a / 1.75, q = min(s, 1.75), b = k * q, o = abs(k) < 1e-4 ? [q, 0] : [sin(b) / k, (1 - cos(b)) / k], m = max(s - 1.75, 0);
  return [.75 + o[0] + cos(b) * m + c[2] * sin(b), c[1] + neck[1] * up * step(0, 1.9, s), -(o[1] + sin(b) * m) + c[2] * cos(b)];
}
const LEDGE = .84;                                                                     // how far in front of what is done the figure stands, in cm
// How the animal holds itself: breath, neck, and the four feelers. Before each touch the near one is let down to the figure, meets it, and is drawn in.
function pose(t) {
  const w = (f, p) => sin(t * f + p), d = since(t), want = d < 0 ? soft(1 + d / 1.3) : exp(-d / .9) * (1 - step(1.2, 2, d)), shy = d < 0 ? 0 : (1 - exp(-d / .06)) * exp(-((max(d - .25, 0) / .6) ** 2)), turn = t > DONE && t < ARRIVE ? soft((t - DONE - 1.0) / 2.2) : t > THERE ? .75 * soft((t - THERE - 1.0) / 1.7) : 0, calm = t > DONE && t < ARRIVE ? 0 : 1;
  const p = { neck: [.10 * w(.5, .4) * (1 - want * calm) + turn * .95, .06 * w(.7, 1) + .12 * turn, .08 * w(.9, 0), .06 * w(.9, 1.4)], keep: [1 - .02 * (1 + w(1.1, 0)), 1 - .05 * (1 + w(.9, 2)) - .12 * shy, .92 + .08 * w(2.3, 0), .92 + .08 * w(2, 1)],
    veer: [[.05 * w(.8, 1), .06 * w(.6, 0) + .10 * want * calm, -.30 + .05 * w(.7, 0) - .62 * want * calm], [.1 * w(.7, 2), .1 * w(.9, 1), .06 + .1 * w(.6, 3)], [0, .3 * w(1.7, 0), .2 * w(2.1, 1)], [0, .3 * w(1.9, 2), .2 * w(1.6, 0)]] };
  if (want * calm > 0) {                                                                 // just long enough to reach it
    const x = (t < ARRIVE ? 60 + Math.round((t - d - HOP) / 4) : 100) / 100 * BAR; let lo = .5, hi = 1.35; const rest = p.keep[0]; const goal = (t < ARRIVE ? x - .4 : x) + LEDGE + EDGE - place(t - d);
    for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; p.keep[0] = m; tip(p, 0, .07)[0] < goal ? lo = m : hi = m; } p.keep[0] = mix(rest, lo, want) - .40 * shy * lo;
  }
  return p;
}
// The visitor: comes in from the right, waits, twitches, and goes.
const pointer = (t) => keys(t - VISIT, [[0, [9, 8]], [.35, [9, 8]], [1.05, [3.3, 4.9], "cubic-bezier(.2,.8,.3,1)"], [1.55, [3.3, 4.9]], [1.68, [3.55, 4.72], "ease-out"], [1.8, [3.25, 4.95], "ease-out"], [2.0, [3.25, 4.95]], [2.45, [11, 10], "cubic-bezier(.6,0,.9,.5)"], [9, [11, 10]]]);

const TILT = (() => { const z = unit([-.30, .34, .92]), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return [...x, ...y, ...z]; })();   // the shell leans back and shows its spiral
const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const base = { dropA: 0, dropB: 1, twin: 2, page: 5, skin: 7 };
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], END = BAR + LAYER;
function render(t) {
  const S = place(t), k = shot(t), p = pose(t), done = t >= DONE + ZIP ? 1 : 0, n = t >= DONE + ZIP ? 100 : percent(t);
  const fill = (at) => at >= DONE && t < ARRIVE || t >= ARRIVE ? mix(S - .6, END, soft((at - DONE) / ZIP)) : k.below ? S - 2.9 : S - .6;
  const stands = n === 100 && t < ARRIVE ? BAR - 5.5 : n / 100 * BAR + LEDGE + (since(t) >= 0 && t > HOP ? (t < ARRIVE ? -.4 : 0) * exp(-since(t) / .05) + .05 * sin(min(since(t), 1) * 26) * exp(-since(t) / .12) : 0);
  const animal = { neck: p.neck, keep: p.keep, veer: p.veer.flat(), root: FEELERS.flatMap((f) => f.root), way: FEELERS.flatMap((f) => f.way), long_: FEELERS.map((f) => f.long), now: t, pupil: PUPILS };
  const rock = .02 * sin(t * .9 + 1), c = cos(rock), s = sin(rock), sway = [0, 1, 2].flatMap((i) => { const [x, y, z] = TILT.slice(i * 3, i * 3 + 3); return [c * x - s * y, s * x + c * y, z]; });
  const solids = [["body", { kind: 1, at: [S, 0, 0], turn: ONE, ...animal }], ["shell", { kind: 0, at: [S - .55, 1.76, .02], turn: sway }], [n, { kind: 0, at: [stands, done && t < ARRIVE ? LAYER : 0, 0], turn: ONE, paint: [.022, .06, .62] }]];
  if (t >= VISIT && t < OTHER) for (const [n, paint] of [["tip", [.80, .80, .84]], ["core", [.010, .010, .022]]]) solids.push([n, { kind: 0, turn: ONE, paint, at: (f) => { const [x, y] = pointer(t + f / 60); return [place(VISIT) + x, y - 2.3, .9]; } }]);
  take(k, solids, { ends: [0, BAR], blueTo: fill, done, now: t, foot: S, mid: [S + .8, 1.6, 0] }, t < 1.4 ? 128 : 64);           // the wide blur of the start wants more pictures, or their edges show
}
// One picture: many looks, each from another point of the lens, under another point of the window and of the room, at another moment of the shutter.
function take(k, solids, stuff, LOOKS) {
  const right = cross(k.ahead, k.up), winZ = unit(k.window), winX = unit(cross([0, 1, 0], winZ)), winY = cross(winZ, winX);
  const lens0 = { eye: k.eye, right, up: k.up, ahead: k.ahead, shift: k.shift ?? [0, 0], open: k.open, winX, winY, winZ, pageAt: [20 - 26.6, -9.69, 53.2, 53.2 * 9 / 16], wall: HELD, glass: k.below ?? 0, ends_: [0, BAR], ...stuff };
  gl.disable(gl.BLEND); into(film); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.clearDepth(1);
  for (let i = 0, f_; i < LOOKS; i++) {
    const r = sqrt((i + .5) / LOOKS) * k.open, a = i * 2.39996, u = halton(i, 2), v = halton(i, 3), f = halton(i, 5), g = halton(i, 7);
    const key = unit(add(add(winZ, winX, (u - .5) * .60), winY, (v - .5) * .84)), h = 1 - 1.12 * f, ring = sqrt(max(0, 1 - h * h)), sky = [ring * cos(g * TAU), h, ring * sin(g * TAU)];
    const axes = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; }, [sx, sy, sz] = axes(key), [ax, ay, az] = axes(sky);
    const all = { ...base, ...lens0, lens: [r * cos(a), r * sin(a), k.focus, k.half], jig: [(halton(i, 11) - .5) * 2 / W, (halton(i, 13) - .5) * 2 / H], key, sky, blueTo: stuff.blueTo(stuff.now + (f_ = halton(i, 17)) / 60), keyI: 2.0, skyI: .92, sunX: sx, sunY: sy, sunZ: sz, skyX: ax, skyY: ay, skyZ: az, size: [W, H] };
    gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    into(dropA); gl.clear(gl.DEPTH_BUFFER_BIT); const now = solids.map(([n, set]) => [n, set.at.call ? { ...set, at: set.at(f_) } : set]);
    for (const [n, set] of now) { drop({ ...all, ...set }); things[n](); }
    into(dropB); gl.clear(gl.DEPTH_BUFFER_BIT); for (const [n, set] of now) { drop({ ...all, ...set, sunX: ax, sunY: ay, sunZ: az }); things[n](); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    const draw = (mirror) => { for (const [n, set] of now) { (mats[n] ?? mats.solid)({ ...all, ...set, mirror }); things[n](); } };
    if (!k.below && !k.still) { into(twin); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(1); }
    into(look); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (k.below) { gl.bindVertexArray(empty); back({ ...all }); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else if (k.still) { mats.solid({ ...all, kind: 0, at: [0, 0, 0], turn: [1, 0, 0, 0, 0, -1, 0, 1, 0], paint: k.still, mirror: 0 }); things.wall(); }
    else { mats.wall({ ...all, kind: 0, at: [0, 0, HELD], turn: ONE }); things.wall(); }
    draw(0);
    if (!k.still) {
    mats.film({ ...all, kind: 4, ends: [-LAYER, all.blueTo] }); things.film();
    if (k.below) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); }
    mats.glass({ ...all, kind: 4 }); things.glass(); gl.disable(gl.CULL_FACE); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 3, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    if (i % 8 === 7) gl.finish();
  }
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); into(glow); copy({ from: 4, size: [W / 4, H / 4] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE8); gl.generateMipmap(gl.TEXTURE_2D);
}

function say(t) {
  ink.clearRect(0, 0, W, H); ink.textBaseline = "alphabetic";
  stage.says(SAYS.filter((s) => t >= s.at && t < s.till).map((s) => s.rows.join(" ")).join(" ") || "", () => {
    for (const s of SAYS) if (t >= s.at && t < s.till) { ink.font = `${s.weight ?? ""} ${s.size ?? 66}px ${FACE}`; ink.fillStyle = s.colour ?? "#191b3d"; ink.globalAlpha = clamp((t - s.at) / .2); s.rows.forEach((r, i) => ink.fillText(r, s.x, s.y + i * (s.size ?? 66) * 1.15)); ink.globalAlpha = 1; }
  });
}

function show(seed) {
  gl.activeTexture(gl.TEXTURE6); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  into(null); develop({ from: 4, glow: 8, words: 6, seed, bright: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
}
// The shop's photograph is taken first, with the same lamps and the same camera, and laid into its page.
take({ ...from([.6, 9.5, 7.2], [0, 1.1, .1], 40, { open: .35, window: [-.62, .66, .1] }), still: [.93, .80, .30] }, [["leaf", { kind: 0, at: [0, .05, 0], turn: ONE }]], { blueTo: () => -99, ends: [0, 0], done: 0, now: 0, foot: -99, mid: [0, 1.5, 0] }, 64);
show(1); draws(canvas); sendPage();

stage.draw((t) => {
  render(t); say(t); show(floor(t * stage.fps + .01) % 97 + 1);
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});
