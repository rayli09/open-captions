const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, PI, sign, acos } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, step = (a, b, x) => soft((x - a) / (b - a));
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const by = (M, p) => [0, 1, 2].map((i) => M[i] * p[0] + M[i + 3] * p[1] + M[i + 6] * p[2]);              // a turn, kept as three columns
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the sums

// What two fingers must press with so that friction carries the thing: m g / (2 mu), half as much again to be safe. Newtons, kilograms.
const grip = (kg, mu, safe = 1.5) => kg * 9.81 / (2 * mu) * safe;
// A bubble cannot be pressed; it hangs on to two wet rings and pulls. Its film takes the one shape that has the same pressure all over: a curve
// turned about the line from finger to finger, widest `R` in the middle, on its way to a narrowest `r` when the ring stops it:
//   y^2 = (R^2 + r^2) / 2 + (R^2 - r^2) / 2 cos q,   dx = (R r + y^2) / 2y dq,   pull = 4 pi s R r / (R + r),   s = .025 N/m for each of its two surfaces.
// `stretched` finds R and r for a ring and for half the length between the rings, with the air of a round bubble in it. Millimetres and newtons.
// With r = 0 it is a round bubble, which pulls with nothing. `along`: how far from the middle the film is at each of 33 steps of q; the shader draws it from that.
const BUBBLE = 25, RING = 3.5, HELD = 30.5, STEPS = 32;
function stretched(half, ring = RING) {
  const air = 4 / 3 * PI * BUBBLE ** 3, walk = (R, r) => {
    const m = (R * R + r * r) / 2, n = (R * R - r * r) / 2, end = acos((ring * ring - m) / n), h = end / STEPS / 2, along = [0]; let x = 0, v = 0;
    for (let i = 0; i < STEPS * 2; i++) { const y = sqrt(m + n * cos((i + .5) * h)), dx = (R * r + y * y) / (2 * y) * h; x += dx; v += TAU * y * y * dx; if (i % 2) along.push(x); }
    return { R, r, end, along, x, v };
  };
  const filled = (r) => { let w = walk(BUBBLE, r); for (let i = 0; i < 6; i++) w = walk(w.R * Math.cbrt(air / w.v), r); return w; };
  let a = filled(0), b = filled(1); for (let i = 0; i < 12 && abs(b.x - half) > 1e-6; i++) { const r = b.r + (half - b.x) * (b.r - a.r) / (b.x - a.x); a = b; b = filled(r); }
  if (!(abs(b.x - half) < 1e-3 && abs(b.v / air - 1) < 1e-3)) throw new Error(`no film spans ${half} mm`);
  return { ...b, pull: 4 * PI * .025 * b.R * b.r / (b.R + b.r) / 1000 };
}
// Where a point of the round bubble has gone on that film; `d` is its direction from the middle.
const onFilm = (w, d) => { const a = acos(min(abs(d[0]), 1)), q = clamp((PI / 2 - a) / (PI / 2 - .115)) * STEPS, i = min(floor(q), STEPS - 1), y = sqrt((w.R ** 2 + w.r ** 2) / 2 + (w.R ** 2 - w.r ** 2) / 2 * cos(q / STEPS * w.end)) * min(1, a / .115), k = y / (hypot(d[1], d[2]) || 1); return [sign(d[0]) * mix(w.along[i], w.along[i + 1], q - i), d[1] * k, d[2] * k]; };
const FORCE = { brick: grip(2.7, .8), egg: grip(.060, .5), berry: grip(.004, .6), soap: stretched(HELD).pull };          // 24.8, 0.88, 0.049, 0.0007
const SHOWN = { brick: ["25", 0], egg: ["0.9", 1], berry: ["0.05", 2], soap: ["0.001", 3] };
for (const k in SHOWN) if (FORCE[k].toFixed(SHOWN[k][1]) !== SHOWN[k][0]) throw new Error(`the sum for ${k} says ${FORCE[k]}, the picture ${SHOWN[k][0]}`);

// ---------------------------------------------------------------- shapes, made once. All in millimetres.

// Surface nets: one point in every cell the surface runs through, then pulled exactly onto it.
function skin(far, [x0, y0, z0], [x1, y1, z1], h, extra) {
  const nx = Math.ceil((x1 - x0) / h) + 1, ny = Math.ceil((y1 - y0) / h) + 1, nz = Math.ceil((z1 - z0) / h) + 1, B = 4, d = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = far(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), full = abs(m) < h * B * 2.3;
    for (let c = k; c < min(nz, k + B); c++) for (let b = j; b < min(ny, j + B); b++) for (let a = i; a < min(nx, i + B); a++) d[at(a, b, c)] = full ? far(x0 + a * h, y0 + b * h, z0 + c * h) : m;
  }
  const id = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], X = [], T = [], e = h * .4;
  const slope = ([x, y, z]) => unit([far(x + e, y, z) - far(x - e, y, z), far(x, y + e, z) - far(x, y - e, z), far(x, y, z + e) - far(x, y, z - e)]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = at(i, j, k), v = [d[o], d[o + 1], d[o + nx], d[o + nx + 1], d[o + nx * ny], d[o + nx * ny + 1], d[o + nx * ny + nx], d[o + nx * ny + nx + 1]];
    let inside = 0; for (const x of v) if (x < 0) inside++; if (!inside || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b) && (v[a] < 0) !== (v[a | b] < 0)) { const f = v[a] / (v[a] - v[a | b]); sx += (a & 1) + (b === 1 ? f : 0); sy += (a >> 1 & 1) + (b === 2 ? f : 0); sz += (a >> 2) + (b === 4 ? f : 0); n++; }
    let p = [x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h]; p = add(p, slope(p), -clamp(far(...p), -h, h));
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
const many = () => ({ P: [], N: [], X: [], C: [], T: [] });
// A sheet: rows and columns of a rule. `put` hands over what else a point carries.
function sheet(U, V, at, put, into = many()) {
  const first = into.P.length / 3, e = 2e-3;
  for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
    const u = i / U, v = j / V, u0 = max(u - e, 0), u1 = min(u + e, 1), n = cross(sub(at(u1, v), at(u0, v)), sub(at(u, v + e), at(u, v - e))), more = put?.(u, v) ?? [];
    into.P.push(...at(u, v)); into.N.push(...unit(n)); into.X.push(...(more[0] ?? [u, v, 0, 0])); into.C.push(...(more[1] ?? [1, 1, 1, 0]));
    if (i < U && j < V) { const o = first + i * (V + 1) + j; into.T.push(o, o + V + 1, o + 1, o + 1, o + V + 1, o + V + 2); }
  }
  return into;
}
// Hairs: ribbons that the card turns towards whoever looks. at(s) is the line of one hair, s from 0 to 1.
function hair(into, at, wide, colour, rows = 5, tip = .1, id = 0) {
  const first = into.P.length / 3;
  for (let i = 0; i <= rows; i++) {
    const s = i / rows, p = at(s), q = unit(sub(at(min(1, s + .05)), at(max(0, s - .05)))), w = wide * (1 - (1 - tip) * s ** 1.6);
    for (const side of [-1, 1]) { into.P.push(...p); into.N.push(...q); into.X.push(side, w, s, id); into.C.push(...(colour.call ? colour(s) : colour), 1); }
    if (i < rows) { const o = first + i * 2; into.T.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  }
}
const ball = (into, c, r, id, colour, U = 10, V = 14) => sheet(U, V, (u, v) => { const a = u * PI, b = v * TAU, q = r.length ? r : [r, r, r]; return [c[0] + q[0] * sin(a) * cos(b), c[1] + q[1] * cos(a), c[2] - q[2] * sin(a) * sin(b)]; }, () => [[id, 0, 0, 0], [...colour, 1]], into);

const lattice = (() => { const r = dice(77); return Float32Array.from({ length: 32768 }, r); })();
const lump = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), s = (t) => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), g = (a, b, c) => lattice[(i + a & 31) + 32 * ((j + b & 31) + 32 * (k + c & 31))]; const q = (c) => (g(0, 0, c) * (1 - u) + g(1, 0, c) * u) * (1 - v) + (g(0, 1, c) * (1 - u) + g(1, 1, c) * u) * v; return q(0) * (1 - w) + q(1) * w; };

// The hand. One link lies along x, from its joint at 0 to the next at `long`; the side that holds looks down, to -y.
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k);
const slab = (d, z, wide, round) => { const a = d + round, b = abs(z) - wide + round; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - round; };
const link = (long, r = 7.9, r1 = r) => (x, y, z) => {
  const s = clamp(x / long), waist = (r + (r1 - r) * s) - 1.15 * sin(PI * s) * (y < 0 ? 1.25 : .7), d = slab(hypot(x - clamp(x, 0, long), y) - waist, z, 8.7 - .5 * sin(PI * s), 3.1);
  return smax(smax(d, 9.5 - hypot(x, y), .8), 9.5 - hypot(x - long, y), .8);
};
const drum = (x, y, z) => slab(hypot(x, y) - 8.5, z, 8.0, .9);
// The fingertip: straight, then a dome that is fuller where it holds. u runs from the cuff to the tip, v round it, 0 on the side that holds.
const PAD = 24, LAST = 38, rounded = (x, k) => sign(x) * abs(x) ** k;
const tipAt = (u, v) => {
  const c = cos(v * TAU), s = sin(v * TAU), q = max(0, (u - .45) / .55), a = q * PI / 2, x = u < .45 ? 11 + 11 * u / .45 : 22 + (LAST - 22) * sin(a) ** .96, r = u < .45 ? 1 : max(cos(a), 0) ** .84;
  return [x, -(c > 0 ? 8.6 : 6.9) * r * rounded(c, .9) - 1.1 * max(c, 0) ** 2 * exp(-(((x - PAD) / 8) ** 2)) * r, 9.0 * r * rounded(s, .9)];
};
const tipSkin = () => sheet(150, 160, tipAt);
const tipShell = (x, y, z) => {                                                          // the cuff the skin sits in, and its tongue over the back of the finger, where a nail would be
  const cuff = smax(slab(hypot(x - clamp(x, 2, 40), y / .93) - 8.6, z, 9.7, 3.6), x - 13.2, 1.2), k = hypot((x - 23) / 16, y / 7.6, z / 9.8), nail = smax(smax((k - 1) * 7.6, -y + 2.6 + .035 * z * z, 1.0), hypot(max(x - 21, 0), z * .92) - 8.2, 1.0);
  return smax(smin(cuff, x > 8 ? nail : 9, 1.5), 9.5 - hypot(x, y), .8);
};
const palm = (x, y, z) => { const q = clamp(((x - 8) * 38 - (y - 4) * 18) / 1768, 0, 1), w = clamp(((x - 30) * 34 + (y - 4) * 70) / 6056, 0, 1.2), flat = smin(hypot(x - 8 - 38 * q, y - 4 + 18 * q) - 14, hypot(x - 30 - 34 * w, y - 4 - 70 * w) - 22 + 5 * w, 14); return smax(slab(flat, z + 11, 22, 7), min(10.5 - hypot(x, y), 10.5 - hypot(x - 45, y + 15)), 1.5); };

// A soft-mud brick, 215 x 102.5 x 65: bellied sides, a frog on top, corners that have been dropped.
const BRICK = [51.25, 32.5, 107.5];
function brick(x, y, z) {
  const n = lump(x * .024 + 9, y * .03, z * .02) - .5, m = lump(x * .13, y * .13 + 4, z * .13) - .5, f = lump(x * .5, y * .5, z * .5 + 7) - .5;
  const a = abs(x) - BRICK[0] + 2.4, b = abs(y) - BRICK[1] + 2.4, c = abs(z) - BRICK[2] + 2.4; let d = min(max(a, b, c), 0) + hypot(max(a, 0), max(b, 0), max(c, 0)) - 2.4;
  if (d > 9 || d < -20) return d;
  const fx = abs(x) - 31 + (32.5 - y) * .55, fz = abs(z) - 82 + (32.5 - y) * .55, trough = min(max(fx, fz), 0) * .87 + hypot(max(fx, 0), max(fz, 0)) * .87; d = smax(d, -smax(trough, 19.5 - y + .8 * m, 4), 2.0);
  const two = [a, b, c].sort((p, q) => q - p), rim = two[1], chip = lump(x * .085 + 3, y * .085 + 1, z * .085 + 12), small = lump(x * .27 + 3, y * .27, z * .27 + 2);
  d += step(-5, 2, rim) * (max(0, chip - .66) * 24 + max(0, small - .72) * 8);          // chips, only along the edges
  return d + n * 1.7 + m * .42 + f * .34;
}
const eggAt = (u, v) => { const a = u * PI, y = 28.6 * cos(a), r = sin(a) * 21.9 * (1 - .15 * cos(a) - .05 * cos(a) ** 2); return [r * cos(v * TAU), y, -r * sin(v * TAU)]; };
const ringAt = (u, v) => { const [r, y] = ((s) => { const p = [[11.5, 0], [11.5, 6], [12.4, 8.6], [13.4, 9.6], [15, 10], [16.6, 9.4], [17.6, 7.8], [18.2, 0]], i = min(6, floor(s * 7)), f = s * 7 - i; return mix(p[i], p[i + 1], f); })(u); return [r * cos(v * TAU), y, -r * sin(v * TAU)]; };

// A raspberry: drupelets in a spiral over a thimble, each with its own old style, and a fine down between them.
function raspberry() {
  const flesh = many(), fur = many(), any = dice(11), n = 74, C = [];
  const wide = (y) => 10.4 * sqrt(max(.02, 1 - Math.abs((y + 3.5) / (y > -3.5 ? 15.4 : 11.5)) ** 2.5));
  for (let i = 0; i < n; i++) { const y = mix(11.2, -10.6, ((i + .3) / n) ** .86), a = i * 2.39996 + any() * .16, r = max(0, wide(y) - 2.15); C.push([cos(a) * r, y + any() * .3, sin(a) * r, 2.32 + any() * .34 + .20 * step(9, -2, y)]); }
  C.forEach(([x, y, z, r], i) => {
    const out = unit([x, y * .35 + .8, z]), sx = r * (.98 + any() * .1), sy = r * (.96 + any() * .16), t = any();
    const first = flesh.P.length / 3; ball(flesh, [x, y, z], [sx, sy, sx], i, [x, y, z], 18, 26); for (let k = first; k < flesh.P.length / 3; k++) { flesh.X[k * 4 + 1] = t; flesh.X[k * 4 + 2] = r; }
    if (out[1] > -.6) {
      const p0 = add([x, y, z], out, r * .96), side = unit(cross(out, [any() - .5, any() - .5, any() - .5])), long = 1.7 + any() * 2.0, curl = (any() - .3) * 2.2, up = [0, .5 + any(), 0];
      hair(fur, (s) => add(add(add(p0, out, long * s * (1 - .3 * s)), side, curl * s * s), up, s * s * .9), .085, (s) => mix([.42, .20, .055], [.24, .085, .03], s), 7, .35, 1);
    }
    for (let k = 0; k < 26; k++) { const a = any() * TAU, h = any() * 1.3 - .3, q = unit(add([cos(a) * sqrt(max(0, 1 - h * h)), h, sin(a) * sqrt(max(0, 1 - h * h))], out, .7)), p = add([x, y, z], q, r * .98), l = .35 + any() * .55, w = [any() - .5, any() - .2, any() - .5]; hair(fur, (s) => add(add(p, q, l * s), w, l * s * s * .8), .017, [.80, .45, .42], 3, .2, 1); }
  });
  return { flesh, fur };
}
// A small down feather, stuck on by its quill: barbs that grow out of a bent shaft and cannot agree.
function down() {
  const f = many(), any = dice(5), shaft = (s) => [s * 15 - 2, 1.0 + 1.2 * s * s + .7 * sin(s * 5), 2.2 * sin(s * 2.4)];
  hair(f, shaft, .20, [.86, .82, .74], 14, .25);
  for (let i = 0; i < 760; i++) {
    const s = .03 + .97 * any() ** .9, p = shaft(s), side = i % 2 ? 1 : -1, l = (2.6 + 5.0 * sin(PI * min(1, s * .8 + .15))) * (.45 + .75 * any()), a = any() * 9, w = .7 + any() * .9, lift = (any() - .25) * .9, loose = s < .42 ? 2.6 : .8;
    hair(f, (u) => [p[0] + l * u * (.62 + .3 * s) + loose * .45 * sin(u * 5 + a) * u, p[1] + l * u * u * lift + loose * .5 * sin(u * 7 + a * 2) * u, p[2] + side * l * u * w * (1 - .3 * u) + loose * .4 * cos(u * 6 + a) * u], .032, [.94, .92, .87], 9, .3);
  }
  return f;
}

// A rosy maple moth. It looks along +x, stands on y = 0, z is its right. Fur by the hair, combed backwards; combs for feelers.
const YELLOW = [.92, .60, .10], CREAM = [.95, .80, .42], PINK = [.80, .13, .27];
function moth() {
  const skin_ = many(), fur = many(), wings = many(), any = dice(23);
  const parts = [[[0, 5.0, 0], [4.7, 3.9, 4.1]], [[-7.0, 4.1, 0], [6.6, 2.9, 3.2]], [[4.9, 4.3, 0], [2.1, 2.1, 2.3]]];
  parts.forEach(([c, r], i) => ball(skin_, c, r, 0, i === 1 ? [1.2, .50, .25] : [1.5, .85, .12], 20, 28));
  for (const s of [-1, 1]) ball(skin_, [6.0, 4.75, s * 1.75], [1.25, 1.35, 1.15], 1, [.012, .006, .008], 18, 24);
  const tuft = (part, n, long, comb, colour, wide = .055, keep = () => true) => { const [c, r] = parts[part]; for (let i = 0; i < n; i++) {
    const h = 1 - 2 * (i + .5) / n, a = i * 2.39996 + any() * .3, q = sqrt(1 - h * h), d = [cos(a) * q, h, sin(a) * q], p = [c[0] + d[0] * r[0], c[1] + d[1] * r[1], c[2] + d[2] * r[2]]; if (!keep(p, d)) continue;
    const nn = unit([d[0] / r[0], d[1] / r[1], d[2] / r[2]]), l = long * (.65 + .6 * any()), way = unit(add(add(nn, comb(p), 1), [any() - .5, any() - .5, any() - .5], .34)), tint = colour(p, any()), sag = .1 + any() * .4;
    hair(fur, (s) => { const e = add(p, way, l * s); return [e[0], e[1] - sag * l * s * s, e[2]]; }, wide, (s) => tint.map((x) => x * mix(.62, 1.0, s ** .7)), 4, .25);
  } };
  const back = (k) => () => [-k, .1, 0], amber = (p, r) => mix(YELLOW, r < .35 ? CREAM : [.95, .50, .06], r * .7);
  tuft(0, 22000, 2.5, (p) => p[0] > 2 ? [.1, .5, 0] : [-1.3, .35, p[2] * .06], amber, .034);
  tuft(1, 10000, 1.7, back(1.5), (p, r) => mix(YELLOW, PINK, clamp(.25 + .5 * sin(p[0] * 1.9) + .5 * step(3.6, 2.2, p[1])) * .9), .034);
  tuft(2, 5000, 1.35, (p) => [.35, p[1] > 5 ? .8 : -.2, 0], (p, r) => p[1] < 3.6 && p[0] > 5.6 ? mix(PINK, YELLOW, r * .6) : amber(p, r), .036, (p) => hypot(p[0] - 6.0, p[1] - 4.75, abs(p[2]) - 1.75) > 1.42);
  // Feelers: two combs, bent forwards and out.
  for (const s of [-1, 1]) {
    const stem = (u) => [5.7 + 1.6 * u - 1.2 * u * u, 6.5 + 8.2 * u - 2.4 * u * u, s * (.9 + 6.6 * u - .4 * u * u)]; hair(fur, stem, .16, [.72, .30, .10], 14, .4);
    for (let i = 0; i < 34; i++) for (const t of [-1, 1]) { const u = .08 + .90 * i / 34, p = stem(u), l = 2.3 * sin(PI * min(1, u * .82 + .14)) ** .8; hair(fur, (v) => [p[0] + l * v * .55 + .3 * v * v, p[1] + l * v * t * .62 + .2 * v, p[2] + l * v * s * (.42 - t * .42)], .050, (v) => mix([.70, .26, .08], [.90, .52, .20], v), 3, .5); }
  }
  // Six legs in pink stockings: hip, knee, foot.
  for (const s of [-1, 1]) for (const [hip, knee, foot] of [[[3.2, 2.6, 1.5], [6.0, 3.3, 3.6], [8.0, .15, 3.3]], [[1.2, 2.2, 1.8], [2.6, 3.0, 5.6], [3.6, .1, 6.8]], [[-1.4, 2.2, 1.8], [-3.2, 2.6, 5.2], [-4.8, .1, 6.0]]]) {
    const at = (u) => { const a = mix(hip, knee, u), b = mix(knee, foot, u), p = mix(a, b, u); return [p[0], p[1], s * p[2]]; }; hair(fur, at, .5, [.55, .09, .17], 10, .45);
    for (let i = 0; i < 420; i++) { const u = any() ** .8 * .97, p = at(u), q = unit(sub(at(u + .03), p)), d = unit([any() - .5, any() - .5, any() - .5]), l = mix(1.25, .42, u) * (.6 + .7 * any()), r = any(); hair(fur, (v) => add(add(p, d, l * v * .8), q, l * v * .8), .046, (v) => mix(mix(PINK, [.90, .30, .38], r), CREAM, u > .8 ? .1 : 0).map((x) => x * mix(.55, 1, v)), 3, .3); }
  }
  // Wings, kept flat: along the span and across it. The card hangs them on their hinges.
  for (const which of [0, 1]) for (const s of [-1, 1]) sheet(46, 40, (a, b) => {
    const chord = which ? 5.5 + 6.5 * sin(a * 2.2) : 4.2 + 8.4 * a - 1.2 * a * a, span = which ? 13.5 : 21, lead = which ? .6 * sin(a * PI) : 1.3 * sin(a * 2.6) - 1.6 * a ** 5;
    const e = a * (1 - .10 * b * b - (which ? .10 : .03) * (1 - b) ** 8 - .10 * b ** 9); return [lead - b * chord * (1 - .10 * a ** 8), 0, e * span * s]; }, (a, b) => [[s, which, a, b]], wings);
  return { skin: skin_, fur, wings };
}
// Specks that fly: brick dust, and what a bubble leaves behind. Each has a start, a way, a moment and a size.
function specks(n, seed, rule) {
  const f = many(), any = dice(seed), O = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], S = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
  for (let i = 0; i < n; i++) { const { at, way, when, size } = rule(i, any), o = f.P.length / 3, mine = [when, size, any(), any()]; for (const c of O) { f.P.push(...at); f.N.push(...way); f.X.push(...mine); f.C.push(...c, i); } for (const s of S) f.T.push(...s.map((k) => o + k)); }
  return f;
}
const dust = () => specks(3000, 41, (i, r) => {
  const s = i % 2 ? 1 : -1, stream = r() < .62, big = r() ** 7;                         // most of it runs from under the two fingertips, the rest off the lower edges as the brick leaves the ground
  return stream ? { at: [s * (51.6 + r() * 1.5), -2 - r() * 7, (r() - .5) * 15], way: [s * (r() * 9 - 1), -r() * 8, (r() - .35) * 16], when: r() < .5 ? r() * .35 : .35 + r() ** 1.5 * 2.6, size: .12 + .26 * r() + .45 * big }
    : { at: [(r() * 2 - 1) * 50, -32, r() < .7 ? 100 + r() * 7 : (r() * 2 - 1) * 105], way: [(r() - .5) * 14, -r() * 4, (r() - .3) * 14], when: .62 + r() ** 2 * 1.5, size: .12 + .26 * r() + .5 * big };
});
const mist = () => { const last = stretched(HELD); return specks(900, 43, (i, r) => { const h = 1 - 2 * r(), a = r() * TAU, q = sqrt(1 - h * h), d = [cos(a) * q, h, sin(a) * q], v = r(); return { at: onFilm(last, d), way: [d[0] * (25 - 70 * v) + (r() - .5) * 60, d[1] * 30 + (r() - .5) * 60 + 12, d[2] * 30 + (r() - .5) * 60], when: r() * .012, size: .05 + .10 * r() + .24 * r() ** 6 }; }); };

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
gl.getExtension("OES_texture_float_linear");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); throw new Error(log + text.split("\n").map((l, i) => `${i + 3}: ${l}`).filter((l) => log.includes(`0:${l.split(":")[0]}:`)).join("\n")); } gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x", "a_c"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full);
    set[name] = (v) => type === gl.FLOAT ? gl.uniform1f(at, v) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : type === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(at, false, v) : gl.uniform1i(at, v);
  }
  return (values) => { gl.useProgram(p); for (const k in values) if (values[k] !== undefined) set[k]?.(values[k]); };
}
function board(w, h, unit_, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); const near = format === gl.DEPTH_COMPONENT32F || format === gl.RGBA32F;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, format === gl.DEPTH_COMPONENT32F ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h, unit: unit_ };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
function load({ P, N, X, C, T }) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  [[P, 3], [N, 3], [X, 4], [C ?? new Float32Array(P.length / 3 * 4).fill(1), 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW);
  return () => { gl.bindVertexArray(a); gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0); };
}
const LENS = `
    uniform vec3 eye, right, up, ahead; uniform vec4 lens; uniform vec2 shift, jig, ends;       // lens: x, y, focus, tangent of half the height
    vec4 see(vec3 p) { vec3 q = p - eye; float x = dot(q, right), y = dot(q, up), z = dot(q, ahead); vec2 a = (vec2(x, y) - lens.xy + lens.xy * z / lens.z) / lens.w * vec2(${H / W}, 1); float n = ends.x, f = ends.y; return vec4(a + (shift + jig) * z, (f + n) / (f - n) * z - 2. * f * n / (f - n), z); }`;
const SHADE = `uniform vec3 sunX, sunY, sunZ, skyX, skyY, skyZ, mid; uniform float reach;
    vec3 under(vec3 p, vec3 X, vec3 Y, vec3 Z) { p -= mid; return vec3(dot(p, X), dot(p, Y), -dot(p, Z)) / reach * .5 + .5; }`;
const drop = program(`${BEND} ${SHADE} void main() { vec3 n, p = put(n); gl_Position = vec4(under(p, sunX, sunY, sunZ) * 2. - 1., 1); }`, `void main() {}`);

// ---------------------------------------------------------------- the room, the lamps, the stuff

const LIGHT = `
    uniform vec3 key, sky, winX, winY, winZ; uniform vec2 winS; uniform float keyI, skyI, bias, ground; uniform vec2 pool; uniform sampler2D dropA, dropB;
    ${SHADE} ${NOISE}
    const vec3 WINDOW = vec3(1., .965, .90) * 11., SUN = vec3(1.05, 1., .92), GREEN = vec3(.020, .205, .098);
    // The room without its window: grey above, the green sweep all round and below.
    vec3 room(vec3 d) { vec3 c = mix(vec3(.30, .42, .36), vec3(.86, .88, .86), smoothstep(-.05, .75, d.y)); c = mix(c, GREEN * 1.25, smoothstep(.10, -.25, d.y)); return c; }
    // The window as things mirror it: two panes wide, three high.
    float pane(vec3 d, float r) { float z = dot(d, winZ); if (z < .05) return 0.; vec2 u = vec2(dot(d, winX), dot(d, winY)) / z / winS, a = abs(u) - 1.; float e = .03 + r * 2.;
      float m = smoothstep(e, -e, a.x) * smoothstep(e, -e, a.y), bars = smoothstep(.03, .05 + e, abs(u.x)) * smoothstep(.02, .035 + e, abs(abs(u.y) - .34)); return m * mix(bars, .86, clamp(r * 4., 0., 1.)); }
    // How deep a point lies behind the first thing the light meets, in mm.
    float behind(sampler2D m, vec3 p, vec3 X, vec3 Y, vec3 Z) { vec3 q = under(p, X, Y, Z); if (any(greaterThan(abs(q.xy - .5), vec2(.499)))) return 0.; return max(0., (q.z - texture(m, q.xy).r) * 2. * reach); }
    float sunDeep(vec3 p) { return behind(dropA, p, sunX, sunY, sunZ); } float airDeep(vec3 p) { return behind(dropB, p, skyX, skyY, skyZ); }
    float clear_(float d) { return smoothstep(4. * bias, 1.4 * bias, d); }
    // The green floor throws its colour back at whatever looks down on it.
    vec3 bounce(vec3 n, vec3 p) { return GREEN * 1.0 * max(.45 - n.y * .55, 0.) * mix(.35, 1., smoothstep(0., 40., p.y - ground)); }`;
const vertex = `${BEND} ${LENS} out vec3 P, N, R, S; out vec4 X, C; out float Z;
    void main() { vec3 n; P = put(n); N = n; R = a_p; S = a_n; X = a_x; C = a_c; gl_Position = see(P); Z = gl_Position.w; }`;
const head = `in vec3 P, N, R, S; in vec4 X, C; in float Z; out vec4 ink; uniform vec3 eye; uniform vec4 lens; uniform float open, now;
    ${LIGHT}
    // How large one point of the picture is on the thing, in mm, its blur counted in.
    float grainOf() { return max(length(dFdx(P)), length(dFdy(P))) + open * abs(1. - Z / lens.z) * .8; }
    float fine(float size, float px) { return clamp(size / px * .8 - .6, 0., 1.); }
    // A slope found on the screen, for anything whose height is known: Mikkelsen, Bump Mapping Unparametrized Surfaces on the GPU, 2010.
    vec3 bump(vec3 n, float h) { vec3 a = dFdx(P), b = dFdy(P), r = cross(b, n), s = cross(n, a); float k = dot(a, r); return normalize(abs(k) * n - sign(k) * (dFdx(h) * r + dFdy(h) * s)); }
    vec3 mirrored(vec3 n, vec3 v, float rough, float f0, float lit) { vec3 r = reflect(-v, n); float f = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.) * (1. - rough * 1.6); return f * (room(r) * mix(.45, 1., lit) + pane(r, rough) * WINDOW * lit); }
    // Everything dull: window light, room light, green from below.
    vec3 dull(vec3 base, vec3 n, float sun, float air) { return base * (SUN * keyI * max(dot(n, key), 0.) * clear_(sun) + room(sky) * skyI * max(dot(n, sky), 0.) * clear_(air) + bounce(n, P)); }`;

const mats = {};
// The set: green card, with the tooth of card, lit in a wide pool.
mats.floor = program(vertex, `${head} uniform float plain, jig_, dim;
    void main() {
      vec3 n = normalize(N); float px = grainOf(), t = f3(P * vec3(1.7, 1.7, 1.7)) * fine(.5, px) * .5 + f3(P * .32) * .5; vec3 base = GREEN * (.93 + .14 * t); if (plain < .5) n = normalize(n + .05 * (vec3(n2(P.xz * 2.6), 0, n2(P.xz * 2.6 + 9.)) - vec3(.5, 0, .5)) * fine(.4, px));
      vec2 spot_ = (gl_FragCoord.xy / vec2(1080.) - pool) * vec2(.62, 1.); float fall = plain > .5 ? 1. : mix(.42, 1.12, exp(-dot(spot_, spot_) / .42)) * dim * mix(.70, 1., smoothstep(.15, 1.05, gl_FragCoord.x / 1080.));   // darker where the words stand
      float sun = 0., air = 0.; { float s0 = sunDeep(P + n * bias), a0 = airDeep(P + n * bias), an = h2(gl_FragCoord.xy + 91. * jig_) * 6.2832; for (int i = 0; i < 4; i++) { an += 1.5708; vec2 o = vec2(cos(an), sin(an)) * sqrt((float(i) + h2(gl_FragCoord.yx + 17. * jig_)) / 4.); float r = 2. + min(reach * .4, 60.) * .10; sun += .25 * clear_(sunDeep(P + n * bias + sunX * o.x * r + sunY * o.y * r)); air += .25 * clear_(airDeep(P + n * bias + skyX * o.x * r * 1.5 + skyY * o.y * r * 1.5)); } }
      vec3 seen = base * (SUN * keyI * max(dot(n, key), 0.) * sun + room(sky) * skyI * max(dot(n, sky), 0.) * air + bounce(n, P) * .5); vec3 v = normalize(eye - P); ink = vec4(seen * fall * .86 + mirrored(n, v, .4, .015, 1.) * .12 * fall * plain, 1); }`);
// The hard parts of the hand: white shell, dark joints with a steel pin. X.x says which.
mats.shell = program(vertex, `${head} uniform sampler2D print; uniform float label;
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float px = grainOf(), sun = sunDeep(P + n * bias * 1.5), air = airDeep(P + n * bias * 1.5), lit = clear_(sun); vec3 base; float rough, f0 = .04, d = length(R.xy);
      if (X.x < .5) {
        base = vec3(.80, .79, .755); float grain = f3(R * 5.) - .47; n = bump(n, grain * .010 * fine(.2, px)); rough = .16;
        if (X.y > .5) { float g = smoothstep(.20, .05, abs(R.y - 1.7 - .012 * (R.x - X.y * .5) * (R.x - X.y * .5) * .5)) * step(5., abs(R.z)); base *= 1. - .78 * g * max(fine(.35, px), .35); }                            // the line where its two halves meet
        if (label > .5 && abs(S.z) > .7) { vec2 u = (vec2(label > 1.5 ? X.y - R.x : R.x, R.y) - vec2(16., -6.2)) / vec2(26., 6.5); if (all(lessThan(abs(u - .5), vec2(.5)))) { float a = textureLod(print, vec2(u.x, 1. - u.y), max(0., log2(px * 1024. / 26.))).r; base = mix(base, vec3(.05, .055, .06), a * .92); } }
      } else {
        float pin = smoothstep(3.6, 3.5, d) * step(.7, abs(S.z)), ring = smoothstep(.22, .06, abs(d - 5.6)) * step(.7, abs(S.z)); base = mix(vec3(.030, .032, .034), vec3(.42, .42, .40), pin); base *= 1. - .7 * ring; rough = mix(.14, .10, pin); f0 = .05; if (pin > .5) { vec3 z_ = n, h_ = normalize(key + v); float a_ = atan(R.y, R.x); vec3 t_ = normalize(cross(n, normalize(dFdx(P) * 1e-6 + vec3(cos(a_), sin(a_), 0.)))); float fan = pow(max(0., 1. - pow(dot(t_, h_), 2.)), 60.); base = vec3(.34, .335, .32) * (.55 + 1.5 * fan) + .015 * sin(d * 40.); }
        if (pin > .5) { float hex = max(abs(R.x) * .866 + abs(R.y) * .5, abs(R.y)); float in_ = smoothstep(1.62, 1.5, hex); base *= 1. - .9 * in_; }
      }
      ink = vec4(dull(base, n, sun, air) + mirrored(n, v, rough, f0, mix(lit, 1., .25)) * vec3(1., .93, .97), 1);
    }`);
// The skin: soft and a little see-through, with a print like a finger's, and the sensors lying in it, which light up where it feels.
mats.skin = program(vertex, `${head} uniform vec3 spot; uniform float feels, wet;
    float loops(vec2 p) { vec2 q = abs(p - vec2(24.5, 0.)); return pow(pow(q.x * .74, 2.5) + pow(q.y, 2.5), .4); }
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float px = grainOf(), hold = smoothstep(2., -2.5, R.y); vec2 A = vec2(R.x, atan(R.z, -R.y) * 8.4);
      float f = loops(A) / .82, ridge = sin(f * 6.2832), pores = smoothstep(.75, 1., n2(A * 2.1) * .6 + ridge * .5), clear = fine(.8, px) * hold;
      vec3 m = bump(n, (.040 * ridge - .008 * pores) * clear + .03 * f3(R * .5) + .010 * f3(R * 6.) * fine(.2, px));
      float sun = sunDeep(P + n * bias), air = airDeep(P + n * bias); vec3 flesh = vec3(.95, .60, .44), base = vec3(.83, .735, .66) * (.96 + .08 * f3(R * .4)); base *= 1. - .045 * clear * (.5 - .5 * ridge);
      // The sensors, 2.2 mm apart, just under the surface.
      vec2 g = A / 2.2; g.x += .5 * mod(floor(g.y + .5), 2.); vec2 c = floor(g + .5); float dotR = length(g - c), dot_ = smoothstep(.27, .15, dotR) * hold; vec2 here = c * 2.2; here.x -= 1.1 * mod(c.y, 2.); float near_ = exp(-dot(here - vec2(spot.x, 0), here - vec2(spot.x, 0)) / 60.);
      base = mix(base, vec3(.50, .26, .15), dot_ * .55);
      vec3 deep = vec3(.34, .62, .85), through = exp(-sun * deep) * flesh; float nl = dot(m, key), nw = dot(n, key);
      vec3 seen = base * keyI * SUN * ((max(nl, 0.) * .80 + vec3(.18, .125, .095) * max((nw + .5) / 1.5, 0.)) * smoothstep(5. * bias, bias, sun) + through * (.10 + .50 * smoothstep(.4, -.8, nw)));
      seen += base * (room(sky) * skyI * (max(dot(m, sky), 0.) * smoothstep(5. * bias, bias, air) + .34 * exp(-air * deep) * flesh) + bounce(n, P) * .8);
      float glow = feels * near_; seen += feels * vec3(1., .40, .10) * .16 * exp(-dot(R.xz - spot.xz, R.xz - spot.xz) / 60.) * hold + glow * vec3(1., .55, .20) * 1.5 * smoothstep(.40, .10, dotR) * hold;
      float w = wet * smoothstep(3., -1., R.y + .8 * n2(R.xz * .7)); vec3 wn = bump(n, .030 * n2(A * .45));
      seen = mix(seen, seen * .84, w); seen += mix(mirrored(m, v, .20, .042, mix(clear_(sun), 1., .25)), mirrored(wn, v, .015, .045, mix(clear_(sun), 1., .3)) * 1.35, w);
      ink = vec4(seen, 1);
    }`);
// Fired clay: sand baked into its face, pits where grit fell out, folds from the mould, dark kisses of the kiln, lime.
mats.brick = program(vertex, `${head}
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float px = grainOf();
      vec3 q = R + 3. * (vec3(n3(R * .11), n3(R * .11 + 9.), n3(R * .11 + 5.)) - .5); float big = f3(R * .035 + 3.), mid_ = f3(q * .17), small = f3(R * .9);
      vec4 a = seeds(R * .62 + .8 * n3(R * .5)), b = seeds(R * 1.9 + 4.); float grit = smoothstep(.42, .20, a.x) * step(.91, a.y), pit = smoothstep(.10 + a.z * .42, .02 + a.z * .20, a.x + .15 * small) * step(a.y, .10), sand = smoothstep(.45, .15, b.x) * step(.55, b.y), fold = smoothstep(.62, .80, n3(q * vec3(.05, .34, .05) + 30.)) * smoothstep(.45, .7, n3(R * .04 + 20.));
      vec4 r = seeds(R * .16 + 8.); float crater = smoothstep(.34, .22, r.x + .12 * small) * step(r.y, .13), stone = smoothstep(.24, .18, r.x + .10 * small) * step(.93, r.y);
      float h = small * .55 + n3(R * 2.3) * .20 * fine(.4, px) + grit * .45 - pit * .85 + sand * .16 * fine(.4, px) - fold * .35 - crater * 1.7 + stone * .5 + mid_ * .7; vec3 m = bump(n, h * .60);
      vec3 base = mix(vec3(.47, .112, .050), vec3(.60, .195, .085), smoothstep(.3, .62, mid_)); base = mix(base, vec3(.40, .085, .045), smoothstep(.45, .75, big) * .75); base *= .80 + .42 * small;
      float edge = max(max(abs(R.x) - 49., abs(R.z) - 105.), max(-R.y - 30., 0.)); base = mix(base, vec3(.20, .070, .055), smoothstep(.53, .70, f3(R * vec3(.05, .035, .05) + 11.)) * .72);
      base = mix(base, vec3(.80, .56, .36), sand * .42); base = mix(base, vec3(.055, .030, .028), grit * .72); base = mix(base, vec3(.84, .72, .58), stone * .9); base *= 1. - .55 * pit - .5 * crater - .12 * fold;
      float worn = smoothstep(.60, .85, n3(R * .085 + vec3(3, 1, 12))); base = mix(base, vec3(.78, .30, .12), worn * .4); base = mix(base, vec3(.74, .55, .42), smoothstep(.62, .80, f3(R * .11 + 40.)) * .30);
      float sun = sunDeep(P + n * bias * 1.6), air = airDeep(P + n * bias * 1.6);
      ink = vec4(dull(base, m, sun, air) + mirrored(m, v, .5, .02, clear_(sun)) * .22, 1);
    }`);
// Shell: thousands of pores in low dimples, chalk, freckles, a smear from the nest; light goes a little way in.
mats.egg = program(vertex, `${head}
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); float px = grainOf(); vec4 a = seeds(R * 1.5), b = seeds(R * 2.4 + 5.), c = seeds(R * .55 + 2.);
      float pore = smoothstep(.20, .05, a.x), dimple = smoothstep(.62, .10, a.x), low = f3(R * .28), h = -dimple * .022 - pore * .07 * fine(.3, px) + low * .12 + f3(R * 1.3) * .05 - .012 * smoothstep(.4, .1, b.x) * fine(.3, px); vec3 m = bump(n, h), wide = bump(n, low * .10);
      vec3 base = mix(vec3(.72, .42, .25), vec3(.82, .56, .38), smoothstep(.25, .7, f3(R * .10 + 3.) + .012 * R.y)); base *= .93 + .12 * f3(R * 1.1);
      float size = .10 + .30 * c.z * c.z, wob = .10 * n3(R * 3.), freckle = smoothstep(size + .05, size - .05, c.x + wob) * step(.60, c.y + .25 * n3(R * .09 + 4.)); base = mix(base, vec3(.30, .115, .05), freckle * .82); float f2_ = smoothstep(.22, .12, b.x) * step(.90, b.y); base = mix(base, vec3(.36, .16, .08), f2_ * .7);
      base = mix(base, vec3(.90, .84, .76), smoothstep(.60, .74, f3(R * .8 + 30.)) * .5); base *= 1. - .45 * pore; base = mix(base, vec3(.26, .22, .14), smoothstep(.63, .72, f3(R * vec3(.13, .30, .13) + vec3(0, .5, 7))) * .5);
      float sun = sunDeep(P + n * bias), air = airDeep(P + n * bias), nw = dot(n, key), lit = clear_(sun); vec3 warm = vec3(1., .52, .28);
      vec3 seen = dull(base, m, sun, air) + base * keyI * SUN * (warm * .16 * max((nw + .6) / 1.6, 0.) * lit + warm * .09 * smoothstep(.3, -.4, nw));
      ink = vec4(seen + mirrored(m, v, .30, .035, mix(lit, 1., .2)) * .9, 1);
    }`);
// Raspberry: each drupelet a skin full of juice with a stone in it. Light goes in on one side and comes out red on the other.
mats.berry = program(vertex, `${head}
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P), c = C.xyz, o = normalize(vec3(c.x, c.y * .35 + .8, c.z)); float r = X.z, px = grainOf(), t = X.y;
      vec3 q = (R - c) / r; float up_ = dot(q, o), veins = f3(R * 2.4), h = .05 * f3(R * 1.6) + .016 * veins - .05 * smoothstep(.992, 1., up_); vec3 m = bump(n, h);
      float sun = sunDeep(P + n * bias), air = airDeep(P + n * bias), nw = dot(n, key); vec3 juice = vec3(.095, 1.15, .85), flesh = vec3(1., .060, .075);
      // The way the light goes inside this one drupelet, and how much its stone is in the way.
      float path = r * (1. + max(-dot(normalize(q), key), -1.)) * 1.1; vec3 in_ = normalize(refract(-v, m, .74)); float b = dot(q, in_), stone = b * b - dot(q * vec3(1., .8, 1.), q * vec3(1., .8, 1.)) + .16; float seed_ = smoothstep(-.06, .10, stone);
      vec3 through = exp(-(path * .55 + max(sun - r, 0.) * .9) * juice * 1.3) * flesh;
      vec3 base = mix(vec3(.40, .010, .030), vec3(.56, .020, .036), t); base = mix(base, vec3(.68, .12, .10), .20 * veins);
      vec3 seen = base * keyI * SUN * max(dot(m, key), 0.) * clear_(sun) * .62 + keyI * SUN * through * (.13 + .66 * smoothstep(.55, -.65, nw)) * (1. - .42 * seed_) * mix(.35, 1., smoothstep(7. * r, r, sun));
      seen += room(sky) * skyI * (base * max(dot(m, sky), 0.) * clear_(air) + exp(-air * juice * .5) * flesh * .16) + bounce(n, P) * vec3(.6, .10, .12) * .5;
      float bloom = smoothstep(.35, .8, f3(R * .9 + 3.)) * smoothstep(-.3, .9, up_) * .5; seen = mix(seen, seen * .8 + vec3(.20, .12, .15) * (keyI * max(nw, 0.) * clear_(sun) * .7 + .35 * clear_(air)), bloom * .5);
     
      ink = vec4(seen + mirrored(m, v, .035 + .22 * bloom, .040, mix(clear_(sun), 1., .2)) * vec3(1., .82, .86) * mix(1.25, .7, bloom), 1);
    }`);
// Hair, fur, down: light slides along it, and some comes through.
mats.hair = program(vertex, `${head} uniform float soft_;
    void main() {
      vec3 t = normalize(N), v = normalize(eye - P); float sun = sunDeep(P), air = airDeep(P), tl = dot(t, key), ts = dot(t, sky), side = sqrt(max(0., 1. - tl * tl)); vec3 base = C.rgb, h = normalize(key + v); float th = dot(t, h);
      float lit = exp(-max(sun - bias, 0.) * soft_), open_ = exp(-max(air - bias, 0.) * soft_); vec3 deeper = mix(base * base, base, lit);
      vec3 seen = deeper * (keyI * SUN * lit * (.12 + .62 * side) + room(sky) * skyI * open_ * (.20 + .50 * sqrt(max(0., 1. - ts * ts)))) + base * GREEN * .55;
      seen += (.05 + .30 * base) * keyI * lit * pow(sqrt(max(0., 1. - th * th)), 40.) * .30; seen += base * keyI * SUN * lit * pow(max(dot(-v, key), 0.), 3.) * .7;
      ink = vec4(seen, 1);
    }`);
// What lies under the fur, and the eyes.
mats.under = program(vertex, `${head}
    void main() { vec3 n = normalize(N), v = normalize(eye - P); float sun = sunDeep(P + n * bias), air = airDeep(P + n * bias); if (X.x < .5) { ink = vec4(dull(C.rgb * .5, n, sun, air), 1); return; }
      vec3 m = bump(n, .012 * smoothstep(.5, .1, seeds(R * 9.).x)); ink = vec4(dull(C.rgb, n, sun, air) + mirrored(m, v, .04, .05, 1.) * 1.1, 1); }`);
// A wing: scales like roof tiles, a yellow band between two pinks, veins, a fringe of hair; half of the light goes through.
mats.wing = program(vertex, `${head}
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); if (dot(n, v) < 0.) n = -n; float a = X.z, b = X.w, px = grainOf(), hind = X.y; vec2 q = R.xz; q.y = abs(q.y);
      float out_ = max((a - .955) / .045, (b - .93) / .07), strand = n2(a > .955 ? vec2(q.x * 9., a * 6.) : vec2(q.y * 9., b * 6.)); if (out_ > 0. && strand < out_ * 1.02 - .06) discard; if (b < .004) discard;
      float row = q.y * 6.5 + 1.1 * n2(q * 1.4) + .5 * n2(q * 6.), cell = floor(row), col = q.x * 8. + .5 * mod(cell, 2.) + 1.1 * h2(vec2(cell, 3.)); vec2 id = vec2(floor(col), cell), f = vec2(fract(col), fract(row)); float r1 = h2(id), tile = smoothstep(1., .25, f.y) * smoothstep(0., .18, f.x) * smoothstep(1., .82, f.x);
      float rib = 1.; for (int i = 0; i < 7; i++) { float c = (float(i) + .6) / 7.2, w = abs(b - mix(.30 + .10 * float(i) / 7., c, smoothstep(.10, .75, a))); rib = min(rib, w * (3. + 8. * a)); } rib = smoothstep(.16, .02, rib);
      vec3 m = bump(n, (.030 * tile + .03 * r1) * fine(.2, px) + rib * .07 + .25 * n2(q * .7));
      float jag = .10 * (n2(q * 1.1) - .5) + .05 * (n2(q * 4.) - .5) + .04 * r1, inner = smoothstep(.20, .27, a + jag + .10 * b), outer = smoothstep(.60, .69, a + jag * 1.2 + .16 * (b - .4) * (b - .4) + .05 * sin(b * 9.));
      vec3 yellow = mix(vec3(.93, .62, .13), vec3(.96, .78, .34), n2(q * .8)), pink = mix(vec3(.80, .115, .26), vec3(.88, .26, .36), n2(q * .9 + 4.)); vec3 base = mix(pink, yellow, inner * (1. - outer)); if (hind > .5) base = mix(yellow, pink, smoothstep(.6, .8, a + jag));
      base = mix(base, pink * .9, smoothstep(.07, .02, b) * (1. - hind)); base = mix(base, mix(base, vec3(.97, .80, .60), .5), rib * .55); base *= .78 + .34 * r1; if (out_ > 0.) base = mix(base, vec3(.95, .80, .50), .35);
      float sun = sunDeep(P + n * bias * 1.5), air = airDeep(P + n * bias * 1.5), lit = exp(-max(sun - bias * 2., 0.) * 1.2), nl = dot(m, key);
      vec3 seen = base * (keyI * SUN * lit * (max(nl, 0.) * .75 + .42 * max(-nl, 0.)) + room(sky) * skyI * (max(dot(m, sky), 0.) * clear_(air) + .25 * max(-dot(m, sky), 0.)) + bounce(n, P) * .7);
      vec3 h = normalize(key + v); seen += (base * .5 + .2) * keyI * lit * pow(max(dot(m, h), 0.), 18.) * .10; ink = vec4(seen, 1);
    }`);
mats.speck = program(vertex, `${head} uniform float water;
    void main() { vec3 n = normalize(N), v = normalize(eye - P); if (water > .5) { ink = vec4(mirrored(n, v, .02, .05, 1.) + room(refract(-v, n, .75)) * .55, 1); return; } float s = sunDeep(P), a = airDeep(P); ink = vec4(dull(mix(vec3(.55, .19, .08), vec3(.78, .42, .24), X.z), n, s, a) + vec3(.06, .02, .01), 1); }`);
// Soap film. What it mirrors is coloured by how thick it is there: the colours come from a table, worked out from the waves of light (`soapTable`).
mats.soap = program(vertex, `${head} uniform sampler2D bands; uniform vec3 at; uniform float old, drained, gone; uniform vec4 held;
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P), d = normalize(R); if (dot(n, v) < 0.) n = -n; float c = max(dot(n, v), .02); vec3 q = P - at;
      float ring = 9.; for (int i = 0; i < 2; i++) { float s = i == 0 ? -1. : 1.; float a = acos(clamp(d.x * s, -1., 1.)); if (held.w > .5 && a < .115) discard; if (a < .5) ring = min(ring, held.w > .3 ? a : 9.); }
      if (gone > 0.) { float a = acos(clamp(dot(d, normalize(vec3(.25, .80, .55))), -1., 1.)) + .10 * (n3(d * 5.) - .5); if (a < gone * 3.3) discard; }
      // It drains: thin above, thick below, stirred by slow eddies that the draining draws out sideways.
      float y = d.y * .5 + .5; vec3 e = vec3(d.x * 1.5, d.y * 2.6 + old * .10, d.z * 1.5); vec3 w = vec3(n3(e * 1.7 + old * .13), n3(e * 1.7 + 11. - old * .10), n3(e * 1.9 + 23.)) - .5; float eddy = f3(e * vec3(1., 2.6, 1.) + w * 2.4), stripes = f3(vec3(d.x * 1.2, d.y * 9., d.z * 1.2) + w * 3.);
      float thick = mix(1050., 300., pow(y, .75)) * mix(1.15, .70, drained) + (eddy - .47) * 400. * mix(1., .5, abs(d.y)) + (stripes - .47) * 260.;
      float cap = 1.03 - .20 * smoothstep(.45, 1., drained); thick = mix(thick, 22., smoothstep(cap - .035, cap + .035, y + (eddy - .47) * .22 + (stripes - .47) * .08));   // just before it goes, the top is so thin that it mirrors nothing: black film
      vec3 colour = texture(bands, vec2(clamp(thick / 1600., .002, .998), c)).rgb; colour = mix(vec3(dot(colour, vec3(.3, .5, .2))), colour, .82);
      float one = .5 * (pow((c - sqrt(c * c + .77)) / (c + sqrt(c * c + .77)), 2.) + pow((1.77 * c - sqrt(c * c + .77)) / (1.77 * c + sqrt(c * c + .77)), 2.)), much = 4. * one / ((1. - one) * (1. - one) + 4. * one); vec3 back_ = colour * much;
      vec3 r = reflect(-v, n), light = room(r) * 1.7 + pane(r, .006) * WINDOW * 1.6; if (r.y < 0.) light = mix(light, GREEN * 2.2, .3);
      vec3 seen = back_ * light; float rim = smoothstep(.150, .125, ring) * smoothstep(.108, .118, ring); seen += rim * (vec3(.55) + pane(reflect(-v, normalize(n + vec3(0, .5, 0))), .1) * WINDOW * .3);
      ink = vec4(seen, clamp(dot(back_, vec3(.3, .5, .2)) + rim * .4 + .015, 0., 1.));
    }`);

// The colours of a soap film for every thickness and slant, added up over the waves of light the eye sees, in daylight. The eye's three
// curves are the sums of bells by Wyman, Sloan and Shirley, 2013. One wave goes back from the front of the film and one from its rear.
function soapTable(unit_) {
  const bell = (x, m, a, b) => exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2), waves = [], TW = 512, TH = 64, out = new Float32Array(TW * TH * 4); let white = [0, 0, 0];
  const rgb = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .2040 * Y + 1.0570 * Z];
  for (let l = 390; l <= 710; l += 8) { const c = rgb([1.056 * bell(l, 599.8, 37.9, 31) + .362 * bell(l, 442, 16, 26.7) - .065 * bell(l, 501.1, 20.4, 26.2), .821 * bell(l, 568.8, 46.9, 40.5) + .286 * bell(l, 530.9, 16.3, 31.1), 1.217 * bell(l, 437, 11.8, 36) + .681 * bell(l, 459, 26, 13.8)]); waves.push([l, c]); white = add(white, c); }
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const c = (y + .5) / TH, inside = sqrt(1 - (1 - c * c) / 1.77), d = (x + .5) / TW * 1600; let s = [0, 0, 0]; for (const [l, k] of waves) s = add(s, k, sin(TAU * 1.33 * d * inside / l) ** 2);
    s = s.map((q, i) => q / white[i]); const grey = dot(s, [.21, .72, .07]), low = min(...s); if (low < 0) s = s.map((q) => grey + (q - grey) * grey / (grey - low)); out.set([...s, 1], (y * TW + x) * 4);
  }
  gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, TW, TH, 0, gl.RGBA, gl.FLOAT, out); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}

const ALL = `void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`;
const sum = program(ALL, `uniform sampler2D from; uniform float part; out vec4 ink; void main() { ink = vec4(min(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, 24.) * part, 1); }`);
const copy = program(ALL, `uniform sampler2D from; uniform vec2 size; out vec4 ink; void main() { vec3 c = vec3(0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += min(texelFetch(from, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb, 12.); ink = vec4(c / 16., 1); }`);
// Camera: a little glow, tone, the words, grain last.
const develop = program(ALL, `uniform sampler2D from, glow, words; uniform float seed, bright; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .62), b = max(x - .62, 0.); return a + .37 * (1. - exp(-b / .55)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * bright, g = vec3(0);
      for (int i = 2; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb * bright - .80, 0.) * .07; c += g * vec3(1, .96, .92);
      vec2 d = u - .5; c *= 1. - .34 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = mix(vec3(l), c, 1.03); c = pow(max(c, 0.), vec3(1. / 2.2)); c = c * .965 + vec3(.018, .020, .020);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .045 * (.5 + 2.2 * l * (1. - l)); ink = vec4(c, 1); }`);

// ---------------------------------------------------------------- all of it, sent once

const LOUD = 2.35, FACE = "Seravek", type = new OffscreenCanvas(W, H), pen = type.getContext("2d");
gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
{ const c = new OffscreenCanvas(1024, 256), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#fff"; g.font = `500 190px ${FACE}`; g.fillText("Gingerly", 20, 178); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
soapTable(5);
const LONG = { a: 78, b: 58, c: 42, d: 36 }, white = (long) => () => [0, long, 0, 0];
const make = {                                                                          // made when a shot first wants it, so that a browser that draws only the bubble never lays a brick
  ...Object.fromEntries(Object.entries(LONG).map(([k, l]) => [k, () => skin(link(l), [-4, -11, -10], [l + 4, 11, 10], .62, white(l))])),
  drum: () => skin(drum, [-10, -10, -9.5], [10, 10, 9.5], .5, () => [1, 0, 0, 0]), tipShell: () => skin(tipShell, [-1, -11, -11], [34, 11, 11], .33, () => [0, 0, 0, 0]), palm: () => skin(palm, [-10, -32, -36], [98, 112, 14], 1.1, () => [0, 0, 0, 0]),
  tip: tipSkin, brick: () => skin(brick, [-55, -36, -111], [55, 36, 111], 1.05), egg: () => sheet(120, 180, eggAt), ring: () => sheet(80, 160, ringAt), down, berry: () => (berry_ ??= raspberry()).flesh, berryFur: () => (berry_ ??= raspberry()).fur,
  ball: () => ball(many(), [0, 0, 0], 1, 0, [1, 1, 1], 110, 200), mothSkin: () => (moth_ ??= moth()).skin, mothFur: () => (moth_ ??= moth()).fur, mothWings: () => (moth_ ??= moth()).wings, dust, mist,
  floor: () => sheet(1, 1, (u, v) => [(v - .5) * 9000, 0, (u - .5) * 9000]),
};
let berry_, moth_; const things = {}, thing = (n) => (things[n] ??= load(make[n]()));
const SIZE = 2048, dropA = board(SIZE, SIZE, 0, gl.DEPTH_COMPONENT32F), dropB = board(SIZE, SIZE, 1, gl.DEPTH_COMPONENT32F), look = board(W, H, 3, gl.RGBA16F, true), film = board(W, H, 4, gl.RGBA32F), glow = board(W / 4, H / 4, 8, gl.RGBA16F, false, 7), empty = gl.createVertexArray();

// ---------------------------------------------------------------- the hand

const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], frame = (x, side) => { const y = [-side * x[1], side * x[0], 0]; return [...x, ...y, 0, 0, side]; };
const pad = Array.from({ length: 61 }, (_, i) => tipAt(i / 60, 0));
// One finger as solids: three links, three joints, the soft tip. side -1 holds from the left, +1 from the right. `feel` is what its skin senses.
function limbs(B, K, J, axes, side, names, feel, label = 0) {
  const [f1, f2, f3] = axes.map((x) => frame(x, side)), hard = (n, at, turn, more = {}) => [n, "shell", { kind: 0, at, turn, label: 0, ...more }];
  return [hard(names[0], B, f1), hard(names[1], K, f2, { label }), hard("drum", B, f1), hard("drum", K, f2), hard("drum", J, f3), hard("tipShell", J, f3), ["tip", "skin", { kind: 1, at: J, turn: f3, ...feel }]];
}
// A finger that has to touch a given spot, leaning in by `tilt`: where its skin sticks out furthest is laid on the spot; the elbow follows.
function finger(side, spot, tilt, B, names, feel, label) {
  const x = [-side * sin(tilt), -cos(tilt), 0], y = [side * cos(tilt), -sin(tilt), 0]; let best, far = -1e9; for (const p of pad) { const o = add(x.map((q) => q * p[0]), y, p[1]), d = -side * o[0]; if (d > far) { far = d; best = [o, p]; } }
  const J = sub(spot, best[0]), [a, b] = names.map((n) => LONG[n]), d = sub(J, B), l = min(hypot(d[0], d[1]), a + b - .5), dir = unit([d[0], d[1], 0]), m = (a * a - b * b + l * l) / 2 / l, h = sqrt(max(0, a * a - m * m)), K = add(add(B, dir, m), [-side * dir[1], side * dir[0], 0], h);
  return { solids: limbs(B, K, J, [unit(sub(K, B)), unit(sub(J, K)), x], side, names, { ...feel, spot: best[1] }, label), middle: add(J, add(x.map((q) => q * best[1][0]), y, best[1][1] + 9)) };
}
// The whole hand: the palm is one stiff piece, so all fingers follow it. from: how far off the whole hand still is; gap: how far each tip is from the thing; give: how deep the skin is pressed in.
function hand({ half, palm: palm_, up = 0, y = 0, gap = 0, give = 0, feels = 0, wet = 0, tilt = [.20, .20], third, from: [fx, fy] = [0, 0] }) {
  const M = add(palm_, [fx, fy, 0]), feel = { feels, wet, swell: give }, L = finger(-1, [-half - gap + give + fx, y + up + fy, 0], tilt[0], M, ["a", "b"], feel, 2), R = finger(1, [half + gap - give + fx, y + up + fy - 1, 1], tilt[1], add(M, [45, -15, 0]), ["c", "d"], feel, 0);
  const T = third ? finger(-1, [-half - third.gap + (third.give ?? 0) + fx, y + up + fy + third.y, -23], third.tilt, add(M, [0, 0, -23]), ["a", "b"], { ...feel, swell: third.give ?? 0, feels: third.give ? feels : 0 }, 0) : null;
  return { solids: [["palm", "shell", { kind: 0, at: M, turn: ONE, label: 0 }], ...L.solids, ...R.solids, ...(T?.solids ?? [])], tips: [...L.middle, 9.2, ...R.middle, 9.2] };
}

// ---------------------------------------------------------------- the five shots. Each gives, for a moment, its solids, its camera and its figure

const orbit = (wide, far, az, el, rest = {}) => { const e = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], ahead = e.map((x) => -x), right = unit(cross(ahead, [0, 1, 0])), c = rest.look ?? [0, 0, 0]; return { eye: add(c, e, far), ahead, up: cross(right, ahead), half: wide * H / W / 2 / far, focus: far, shift: [.29, .07], open: 3, window: [-.62, .58, .53], size: [.42, .62], reach: 170, mid: [10, 20, 0], pool: [.80, .16], dim: 1, keyI: 1.75, ...rest }; };
const turned = (az, [x, y, z]) => [x * cos(az) + z * sin(az), y, z * cos(az) - x * sin(az)];                       // from how the camera sees it to how the room does
const spring = (t, f, d) => t < 0 ? 0 : sin(TAU * f * t) * exp(-t / d);
const SHOTS = [
  { name: "brick", at: 0, draw(t) {
    const up = 9 * soft((t - 1.0) / 1.1) + .12 * sin(t * 2.1) * step(2, 3, t), h = hand({ half: 51.6, palm: [26, 100, 0], up, y: 1, give: 2.7, feels: 1, third: { gap: 0, give: 2.5, y: 3, tilt: .14 }, tilt: [.16, .20] });
    return { cam: orbit(366, 1500, .74, .30, { look: [8, 14, 0], shift: [.375, .03], open: 6, window: turned(.74, [-.42, .62, .66]), reach: 205, mid: [10, 25, 10] }), floor: -32.6, n: FORCE.brick, holds: 1, heldAt: [0, up, 0], solids: [["brick", "brick", { kind: 0, at: [0, up, 0], turn: ONE }], ...h.solids, ["dust", "speck", { kind: 4, at: [0, up, 0], turn: ONE, since: t - .65, film: [2.2, 85, 5, 0], water: 0 }]] };
  } },
  { name: "egg", at: 4.9, draw(t) {
    const come = soft(t / 1.05), press = .66 * soft((t - 1.62) / .42) + .34 * soft((t - 2.30) / .16), up = 8 * soft((t - 2.38) / .85), slip = 1.5 * step(2.05, 2.32, t), nudge = .012 * spring(t - 1.66, 3.4, .22) + .006 * spring(t - 2.34, 6, .15);
    const h = hand({ half: 21.9, palm: [30, 92, 0], from: [30 * (1 - come), 84 * (1 - come)], up: up + slip, y: -.5, gap: 24 * (1 - come) + 2.4 * (1 - soft((t - 1.25) / .4)), give: .95 * press, feels: press * .8, third: { gap: 17 + 14 * (1 - come), y: 12, tilt: .46 }, tilt: [.22, .24] });
    const lean = .035 + nudge, turn = [cos(lean), sin(lean), 0, -sin(lean), cos(lean), 0, 0, 0, 1], here = [0, up, 0];
    return { cam: orbit(206, 1100, -.06, .22, { open: 6, reach: 150 }), floor: -34.4, n: FORCE.egg * press, holds: 2, heldAt: here, solids: [["egg", "egg", { kind: 0, at: here, turn }], ["ring", "floor", { kind: 0, at: [0, -34.4, 0], turn: ONE, plain: 1 }], ["down", "hair", { kind: 2, at: add([-9.6, 8.6, 18.2], here), turn: DOWN, soft_: .5 }], ...h.solids] };
  } },
  { name: "berry", at: 8.9, draw(t) {
    const come = soft(t / .8), press = soft((t - 1.35) / .9), up = 5 * soft((t - 2.35) / 1.0) + .05 * sin(t * 2), h = hand({ half: 10.3, palm: [20, 88, 0], from: [14 * (1 - come), 46 * (1 - come)], up, y: 3, gap: 7 * (1 - come) + 1.5 * (1 - soft((t - .9) / .5)), give: .42 * press, feels: press * .62, third: { gap: 19 + 6 * (1 - come), y: 14, tilt: .5 }, tilt: [.24, .24] });
    return { cam: orbit(112, 700, -.04, .20, { open: 3.6, window: [-.60, .66, .24], keyI: 2.0, dim: .84, reach: 130 }), floor: -12.6, n: FORCE.berry * press, holds: 3, heldAt: [0, up, 0], solids: [["berry", "berry", { kind: 0, at: [0, up, 0], turn: ONE }], ["berryFur", "hair", { kind: 2, at: [0, up, 0], turn: ONE, soft_: .8 }], ...h.solids] };
  } },
  { name: "soap", at: 13.1, draw(t) {
    const d = t - KISS, near = soft((t - 1.7) / (KISS - 1.7)), up = 5 * soft((d - .5) / 1.8) + .25 * sin(t * 1.3), sink = 1 - (1 - clamp(t / 2.3)) ** 2.2, y = mix(66, 0, sink) + (d > 0 ? up : .25 * sin(t * 1.3)), x = d > 0 ? 0 : (6 * sin(t * 1.7 + .6)) * (1 - soft(t / 2.35)), gone = t - (POP - 13.1), span = halfAt(d), web = d > 0 ? stretched(span) : null;
    const h = hand({ half: BUBBLE, palm: [30, 94, 0], up: d > 0 ? up : .25 * sin(t * 1.3), y: 0, gap: 8 * (1 - near) + span - BUBBLE - .4, give: 0, wet: 1, feels: (.12 * soft(d / .15) + .28 * soft((d - .25) / 1.0)) * (gone > 0 ? exp(-gone / .12) : 1), third: { gap: 24, y: 15, tilt: .52 }, tilt: [.2, .2] }), tips = h.tips;
    const at = [x, y, 0], shape = { film: [BUBBLE, .030 * (d > 0 ? spring(d, 5.2, .32) - .05 : .5 * sin(t * 4.1)), .02 * (d > 0 ? spring(d + .03, 8.6, .2) : sin(t * 5.3 + 1) * .7), 0], held: web ? [web.R, web.r, web.end, soft(d / .07)] : [0, 0, 0, 0], along: web ? [...web.along, 0, 0, 0] : undefined };
    return { cam: orbit(196, 1100, .05, .13, { open: 7, reach: 150, window: [-.60, .52, .61], pool: [1.0, .30], dim: .62 }), floor: -150, n: web && gone < 0 ? web.pull : 0, holds: 0, heldAt: [0, 0, 0], solids: [...h.solids, ...(gone > .035 ? [["mist", "speck", { kind: 4, at: [0, up, 0], turn: ONE, since: gone - .02, film: [9, 26, 1.5, 0], water: 1 }]] : [])], glass: gone < .035 ? [["ball", "soap", { kind: 3, at, turn: ONE, old: t, drained: soft(t / (POP - 13.1)), gone: max(gone, 0) / .035 + (gone > 0 ? .01 : 0), ...shape }]] : [] };
  } },
  { name: "moth", at: 19.7, draw(t) {
    const d = t - LAND, dip = -.35 * soft(d / .06) - .5 * spring(d, 3.2, .22), rows = [[0, .13, -.06, -.22], [-24, .30, .12, -.06], [-48, .44, .26, .10]], solids = [];
    rows.forEach(([z, a, b, c], i) => {
      const way = (q) => [-cos(q), sin(q), 0], x3 = way(a + (i ? .02 * sin(t * 1.1 + i) : 0)), f3 = frame(x3, 1), top = [i ? [7, -5, -9][i] : 0, dip * (i ? .2 : 1) - i * 6.5, z]; const y = [-sin(a), -cos(a), 0], J = sub(top, add(x3.map((q) => q * PAD), y, -9.7)), K = add(J, way(b), -58), B = add(K, way(c), -78);
      solids.push(...limbs(B, K, J, [way(c), way(b), x3], 1, ["a", "b"], { feels: i ? 0 : .75 * soft(d / .3), wet: i ? 0 : 1, swell: 0, spot: [PAD, -9, 0] }, 0));
    });
    const in_ = 1 - clamp(t / LAND), path = [-58 * in_ ** 1.25 - 7 * sin(in_ * 9) * in_, 46 * in_ ** .9 + 7 * sin(in_ * 13) * in_ + 1.4 * soft(in_ * 12) + 18 * step(.62, .76, in_), 26 * in_ ** 1.1 + 6 * sin(in_ * 7) * in_], fold = soft((d - .12) / .85), beat = d < 0 ? .25 + 1.05 * sin(t * TAU * 11.3) : mix(.85, -.36, fold) + .22 * spring(d - .05, 7, .25) + .30 * exp(-(((d - 2.35) / .20) ** 2));
    const pitch = .5 * soft(in_ * 5) + (d > 1 ? .07 * exp(-(((d - 2.4) / .25) ** 2)) : 0), yaw = -.62 + .2 * in_, fwd = [sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)], right = unit(cross(fwd, [0, 1, 0])), upw = cross(right, fwd), breath = .02 * sin(t * 3.1);
    const set = { at: add([-.5, dip, 0], path), turn: [...fwd, ...upw, ...right], beat: [beat + breath * fold, mix(.12, .70, fold), beat * .9 - .10 + breath * fold, mix(.35, 1.15, fold)] };
    if (t > .55) solids.push(["mothSkin", "under", { kind: 0, ...set }], ["mothFur", "hair", { kind: 2, ...set, soft_: .75 }], ["mothWings", "wing", { kind: 5, ...set }]);
    return { cam: orbit(88, 640, -.12, .44, { open: 3.4, window: [-.66, .66, .10], reach: 100, mid: [10, 0, -5], shift: [.22, .02], pool: [.70, .20], look: [0, 4, 0] }), floor: -90, n: 0, holds: 0, heldAt: [0, 0, 0], solids };
  } },
];
// Half the length between the two wet rings, `d` seconds after the kiss: the fingers draw apart until the bubble visibly hangs between them.
const halfAt = (d) => mix(26, HELD, soft((d - .25) / 1.0));
const KISS = 2.65, POP = 18.35, LAND = 2.35, DOWN = (() => { const x = unit([.74, .62, .27]), y0 = unit([-.46, .16, .88]), z = unit(cross(x, y0)); return [...x, ...cross(z, x), ...z]; })();
const shotOf = (t) => SHOTS.reduce((a, s) => t >= s.at - 1e-4 ? s : a, SHOTS[0]), endOf = (s) => SHOTS[SHOTS.indexOf(s) + 1]?.at ?? 1e9;

// ---------------------------------------------------------------- one picture is many looks: each from another point of the lens, under another
// point of the window and of the sky, at another moment of the shutter. Focus, soft shadow, dark hollows and blur are all just the average.
const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const LOOKS = 72;
function render(t) {
  const shot = shotOf(t), end = endOf(shot);
  gl.disable(gl.BLEND); into(film); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearDepth(1);
  for (let i = 0; i < LOOKS; i++) {
    const now = min(t + halton(i, 17) / 60, end - 1e-3) - shot.at, s = shot.draw(now), k = s.cam, right = cross(k.ahead, k.up), winZ = unit(k.window), winX = unit(cross([0, 1, 0], winZ)), winY = cross(winZ, winX);
    const r = sqrt((i + .5) / LOOKS) * k.open, a = i * 2.39996, u = halton(i, 2), v = halton(i, 3), f = halton(i, 5), g = halton(i, 7);
    const key = unit(add(add(winZ, winX, (u - .5) * 2 * k.size[0]), winY, (v - .5) * 2 * k.size[1])), h = 1 - 1.05 * f, q = sqrt(max(0, 1 - h * h)), sky = [q * cos(g * TAU), h, q * sin(g * TAU)];
    const axes = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; }, [sx, sy, sz] = axes(key), [ax, ay, az] = axes(sky);
    const all = { dropA: 0, dropB: 1, print: 7, bands: 5, eye: k.eye, right, up: k.up, ahead: k.ahead, shift: k.shift, ends: [k.focus * .35, k.focus * 5], lens: [r * cos(a), r * sin(a), k.focus, k.half], jig_: i, jig: [(halton(i, 11) - .5) * 2 / W, (halton(i, 13) - .5) * 2 / H], open: k.open * .5,
      key, sky, winX, winY, winZ, winS: k.size, keyI: k.keyI, skyI: .95, sunX: sx, sunY: sy, sunZ: sz, skyX: ax, skyY: ay, skyZ: az, mid: k.mid, reach: k.reach, bias: k.reach * 2 / SIZE * 1.5, ground: s.floor, pool: k.pool, dim: k.dim, now, holds: 0, heldAt: s.heldAt, tips: s.tips, plain: 0 };
    const solids = s.solids.map(([n, m, set]) => [n, m, { ...all, ...set, holds: set.kind === 1 && set.swell > 0 ? s.holds : 0 }]);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    into(dropA); gl.clear(gl.DEPTH_BUFFER_BIT); for (const [n, , set] of solids) { drop({ ...set, facing: key }); thing(n)(); }
    into(dropB); gl.clear(gl.DEPTH_BUFFER_BIT); for (const [n, , set] of solids) { drop({ ...set, facing: sky, sunX: ax, sunY: ay, sunZ: az }); thing(n)(); }
    gl.disable(gl.POLYGON_OFFSET_FILL); into(look); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const [n, m, set] of solids) { mats[m]({ ...set, facing: k.ahead }); thing(n)(); }
    mats.floor({ ...all, kind: 0, at: [0, s.floor, 0], turn: ONE, facing: k.ahead }); thing("floor")();
    if (s.glass?.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.CULL_FACE); for (const face of [gl.FRONT, gl.BACK]) for (const [n, m, set] of s.glass) { gl.cullFace(face); mats[m]({ ...all, ...set, facing: k.ahead }); thing(n)(); } gl.disable(gl.CULL_FACE); gl.depthMask(true); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 3, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    if (i % 6 === 5) gl.finish();
  }
  gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); into(glow); copy({ from: 4, size: [W / 4, H / 4] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE8); gl.generateMipmap(gl.TEXTURE_2D);
  return shot;
}

// ---------------------------------------------------------------- the words

const CREAM_ = "#f4efdf", LABEL = { brick: "Brick", egg: "Egg", berry: "Raspberry", soap: "Soap bubble" };
function say(t, shot) {
  pen.clearRect(0, 0, W, H); pen.fillStyle = CREAM_; const u = t - shot.at, n = shot.draw(u).n, places = SHOWN[shot.name]?.[1] ?? 0, none = shot.name === "moth" || t >= POP;
  const put = (text, x, y, font, alpha = 1) => { pen.globalAlpha = alpha; pen.font = `${font} ${FACE}`; pen.fillText(text, x, y); pen.globalAlpha = 1; };
  const figure = none ? "0 N" : `${n.toFixed(places)} N`, over = LABEL[shot.name] && t < POP ? LABEL[shot.name] : t > SHOTS[4].at + LAND + .75 ? "It came by itself." : "", lines = t < SHOTS[1].at ? ["Gingerly", "Skin for robot hands.", "It feels how hard to hold."] : t > 24.1 ? ["Gingerly", "Skin for robot hands."] : [];
  if (lines.length || over) stage.says([...lines, over].filter(Boolean).join(" "), () => {
    put(lines[0] ?? "", 114, 146, "500 66px"); put(lines[1] ?? "", 114, 226, "300 66px"); put(lines[2] ?? "", 114, 306, "300 66px"); put(over, 116, 760, "400 60px");
  });
  stage.says(none ? "0 N" : `${SHOWN[shot.name][0]} N`, () => put(figure, 102, 990, "300 270px"));
}
function show(seed) {
  gl.activeTexture(gl.TEXTURE6); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  into(null); develop({ from: 4, glow: 8, words: 6, seed, bright: 1.0 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
}
stage.draw((t) => {
  say(t, render(t)); show(floor(t * stage.fps + .01) % 97 + 1);
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});
