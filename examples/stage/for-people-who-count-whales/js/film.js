// ---- WHEN, WORDS, CAMERA: change these first ----
const ROUND = 22, BEATS = 5, CALF_BEATS = 7, TAU = 2 * Math.PI;
const SIGHTINGS = 60000, OF_CALF = 5200, LOOSE = 3800;
const WHITE = "#f4ead9", HEARD = "#ff7a4a";
const FACE = "Optima";
const WORDS = [
  { from: 21.15, to: 6.75, lines: ["For people"] },
  { from: 21.15, to: 2.35, lines: ["", "who count whales."] },
  { from: 2.35, to: 4, lines: ["", "who listen to glaciers."] },
  { from: 4, to: 6.75, lines: ["", "who know what the", "moss did in 1911."] },
  { from: 13.4, to: 15.3, lines: ["60,000 sightings.", "One whale."] },
  { from: 15.6, to: 18.6, lines: ["Free computing", "for small research,", "midnight to six."] },
  { from: 18.8, to: 21, lines: ["Two whales.", "Count again."], then: 1 },
];
const BLINK = 8.5; // she sees us
// Two of the sightings, looked at one by one: where on her (how far back, the angle round her), seen or heard, and what is known.
const CARDS = [
  { from: 9.75, to: 11.4, spot: [.475, 1.5], lines: ["14 March, 06:20.", "One tail, from the ferry."] },
  { from: 11.4, to: 13.35, spot: [.56, 1.72], heard: true, lines: ["15 March, 02:40.", "Heard, not seen."] },
];
// [second, where the camera is, what it looks at, what is up, angle of view, sharp at (metres), opening]
const VIEWS = [
  [0, [7.2, -3.3, 14.6], [-5.5, -2.3, 0], [0, 1, 0], 46, 17, .012],
  [3.0, [6.8, -2.6, 10.3], [-4.4, -1.7, 0], [0, 1, 0], 46, 12.5, .016],
  [5.0, [4.7, -1.8, 7.2], [-3.4, -1.6, .4], [0, 1, 0], 46, 8.6, .02],
  [6.5, [1.7, -1.0, 4.7], [-2.7, -1.0, .8], [0, 1, 0], 46, 5, .02],
  [7.6, [-1.0, -.1, 2.85], [-2.7, -.22, 1.2], [0, 1, 0], 44, 2.2, .02],
  [8.45, [-2.4, -.08, 2.05], [-2.78, -.18, 1.2], [0, 1, 0], 44, .9, .010],
  [9.05, [-2.74, -.07, 1.98], [-2.90, -.18, 1.2], [0, 1, 0], 44, .84, .010],
  [9.9, [-4.2, .45, 3.0], [-6.8, -.45, .8], [0, 1, 0], 46, 2.4, .014],
  [10.7, [-4.9, .45, 3.4], [-7.7, -.65, .75], [0, 1, 0], 46, 3.0, .014],
  [12, [-6.6, .3, 4.4], [-8.8, -1.0, .6], [0, 1, 0], 46, 4, .014],
  [14.0, [-9.5, .1, 18.8], [-7.6, -2.9, 0], [0, 1, 0], 46, 18.8, .012],
  [15.0, [-9.8, .9, 18.8], [-7.7, -2.7, 0], [0, 1, 0], 46, 18.8, .012],
  [17.0, [-9.4, 17.5, 10], [-8.0, 0, 3.1], [.35, .4, -.85], 46, 19.5, .012],
  [19.2, [-7.2, 17.5, 10.6], [-7.7, 0, 3.1], [.32, .4, -.87], 46, 19.5, .012],
  [20.7, [1.6, 8.2, 17.6], [-6.7, -1.4, 1.0], [.12, .9, -.3], 46, 19, .012],
];

const canvas = document.querySelector("#film"), W = canvas.width, H = canvas.height;
const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
for (const x of ["EXT_color_buffer_float", "EXT_color_buffer_half_float", "OES_texture_float_linear", "EXT_float_blend"]) gl.getExtension(x);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const noise = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ---- HER BODY ----
// A humpback in units of her own length: distance from the snout, height over the axis, depth under it, half her width.
const LONG = 14, SHAPE = [
  [0, .004, .010, .012], [.008, .013, .024, .031], [.03, .022, .044, .052], [.07, .034, .064, .070], [.12, .047, .082, .084], [.17, .060, .096, .095], [.22, .070, .105, .103],
  [.29, .080, .110, .109], [.37, .085, .107, .109], [.46, .084, .096, .102], [.55, .079, .080, .088], [.63, .072, .066, .071], [.71, .060, .053, .052], [.79, .047, .042, .034], [.86, .036, .034, .021], [.92, .027, .026, .014], [.97, .016, .015, .011], [1, .006, .006, .008]];
const table = (rows, x) => { // a smooth curve through the rows
  let i = 0; while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
  const a = rows[Math.max(0, i - 1)], b = rows[i], c = rows[i + 1], d = rows[Math.min(rows.length - 1, i + 2)], w = c[0] - b[0], f = clamp((x - b[0]) / w);
  return b.slice(1).map((v, k) => { k++; const m = i ? (c[k] - a[k]) / (c[0] - a[0]) * w : (c[k] - b[k]), n = (d[k] - b[k]) / (d[0] - b[0]) * w; return (2 * f ** 3 - 3 * f * f + 1) * v + (f ** 3 - 2 * f * f + f) * m + (3 * f * f - 2 * f ** 3) * c[k] + (f ** 3 - f * f) * n; });
};
const EYE = [.205, 1.66]; // how far back, and the angle round her: 0 is her back, half a turn her belly
// The knobs on her head, one hair in each: a row down the middle, a row along each lip, some on the chin.
const KNOBS = [];
for (let i = 0; i < 6; i++) KNOBS.push([.022 + i * .021, 0, .0052, .0030]);
for (const side of [-1, 1]) {
  for (let i = 0; i < 9; i++) KNOBS.push([.016 + i * .0165, side * (1.18 - .02 * i + .1 * noise(i)), .0052 + .0014 * noise(i + 3), .0032]);
  for (let i = 0; i < 5; i++) KNOBS.push([.045 + i * .022, side * (.62 + .1 * noise(i + 9)), .0044, .0024]);
  for (let i = 0; i < 9; i++) KNOBS.push([.012 + i * .013, side * (1.98 + .26 * noise(i + 20)), .005, .0028]);
}
const nostril = (s, b) => Math.exp(-(((s - .176) / .014) ** 4) - (((b - .13 - (s - .176) * 6) / .075) ** 4)); // two slits, closer together in front
const lipAt = (s) => .002 + .011 * Math.sin(Math.PI * clamp(s / .17)) - .030 * soft(.13, .2, s);
function skin(s, a) {
  let [top, bot, wide] = table(SHAPE, s); const c = Math.cos(a), n = Math.sin(a), side = Math.sign(a), b = Math.abs(a);
  const head = 1 - soft(.17, .235, s), tail = soft(.7, .9, s);
  let y = c > 0 ? top * c ** (1 - .16 * head) : -bot * (-c) ** .92, z = wide * side * Math.abs(n) ** (.86 + .35 * tail + (c > 0 ? .12 : 0));
  // Below the mouth line the jaw is wider than the snout that lies in it.
  const under = 1 - soft(-.0022, .0022, y - lipAt(s)), crease = Math.exp(-(((y - lipAt(s)) / .0022) ** 2));
  z *= 1 + head * (.13 * under - .05 * (1 - under)) - .03 * head * crease;
  let out = 0;
  for (const [ks, ka, r, h] of KNOBS) { if (Math.abs(s - ks) > r * 3) continue; const d = (s - ks) ** 2 + ((a - ka) * wide * .95) ** 2; out += h * Math.exp(-d / (r * r) * 2.2); }
  // The fin on its hump, the knuckles behind it, the ridge before the nostrils.
  const fin = s > .6 && s < .72 ? soft(.6, .668, s) ** 1.7 * (1 - soft(.668, .688, s)) : 0;
  y += .022 * fin * Math.exp(-((a / .11) ** 2)) + .008 * Math.exp(-(((s - .635) / .045) ** 2)) * Math.exp(-((a / .5) ** 2));
  y += .0026 * soft(.7, .74, s) * (1 - soft(.88, .93, s)) * Math.max(0, Math.sin(s * 210)) * Math.exp(-((a / .22) ** 2));
  y += .009 * Math.exp(-(((s - .158) / .013) ** 2)) * Math.exp(-((a / .34) ** 2)) - .004 * nostril(s, b) + .003 * head * Math.exp(-((a / .12) ** 2));
  // Where the arm begins, and the brow over the eye.
  out += .010 * Math.exp(-(((s - .235) / .035) ** 2) - (((b - 2.0) / .3) ** 2)) + .0045 * Math.exp(-(((s - EYE[0]) / .017) ** 2) - (((b - EYE[1]) / .15) ** 2));
  // Grooves from the chin to the navel.
  const g = grooves(s, b); out -= .0024 * g;
  const l = Math.hypot(n, c); return [-s * LONG, (y + out * c / l) * LONG, (z + out * n / l) * LONG];
}
const grooveField = (s, b) => soft(.012, .04, s) * (1 - soft(.5, .57, s)) * soft(1.86 - .1 * soft(.1, .3, s), 1.98 - .1 * soft(.1, .3, s), b);
const grooves = (s, b) => { const f = grooveField(s, b); return f ? f * (1 - Math.sqrt(Math.abs(Math.sin((Math.PI - b) * 10.5 / 1.28 * Math.PI / 2 * 1.02)))) : 0; };
const rib = (s, b) => Math.abs(Math.sin((Math.PI - b) * 10.5 / 1.28 * Math.PI / 2 * 1.02)) ** 7;
// A flipper is a third of her length, with knobs along its front edge. A fluke has a frayed back edge and a notch.
const ARM = .315 * LONG, SPAN = .168 * LONG, HINGE = .945;
const CHORD = [[0, .072], [.1, .078], [.3, .073], [.58, .060], [.8, .045], [.93, .029], [1, .003]], BUMPS = [[.1, 1.1], [.2, .7], [.31, .8], [.41, 1.2], [.51, .8], [.6, .9], [.69, .8], [.77, .9], [.85, .8], [.92, .6]];
function arm(r, a) {
  const chord = table(CHORD, r)[0], x = (1 + Math.cos(a)) / 2; // 1 at the front edge
  let front = .38 * chord, back = -.62 * chord - .002 * Math.sin(r * 47) * soft(.2, .5, r);
  for (const [at, h] of BUMPS) front += .0062 * h * Math.exp(-(((r - at) / .021) ** 2)) * (1 - .3 * r);
  const thick = .105 * chord * (Math.abs(Math.sin(a)) ** .8) * (.35 + .9 * x ** .6);
  return [r * ARM, (back + (front - back) * x) * LONG, Math.sign(Math.sin(a)) * thick * LONG];
}
function fluke(q, a) {
  const b = Math.abs(q), x = (1 + Math.cos(a)) / 2;
  const front = -.022 + .126 * b ** 1.18, fray = (.0016 * Math.sin(b * 61) + .0012 * Math.sin(b * 113 + 1)) * soft(.05, .2, b) * (1 - soft(.9, 1, b));
  const back = Math.max(front + .002, .050 + .052 * (1 - Math.exp(-b * 11)) - .015 * Math.sin(Math.PI * clamp((b - .12) / .88)) ** 1.2 + .006 * b + fray);
  const thick = (.0095 * (1 - b) ** .8 + .0011) * Math.abs(Math.sin(a)) ** .8 * (.3 + .9 * x ** .7);
  return [-(back + (front - back) * x) * LONG, Math.sign(Math.sin(a)) * thick * LONG, q * SPAN];
}
// Grids for the skin; the same grids carry the points, so that a point can never leave the skin it was given.
const spread = (i, n) => { const x = i / n; return x < .55 ? x / .55 * .27 : .27 + (x - .55) / .45 * .73; };
const PARTS = [
  { id: 0, rows: 560, cols: 320, at: (u, v) => skin(Math.max(.0004, spread(u * 560, 560)), (v * 2 - 1) * Math.PI), uv: (u, v) => [spread(u * 560, 560), (v * 2 - 1) * Math.PI], share: .79 },
  { id: 1, rows: 180, cols: 56, at: (u, v) => arm(u, v * TAU), uv: (u, v) => [u, v * TAU], share: .07 },
  { id: 2, rows: 180, cols: 56, at: (u, v) => arm(u, v * TAU), uv: (u, v) => [u, v * TAU], share: .07 },
  { id: 3, rows: 240, cols: 56, at: (u, v) => fluke(u * 2 - 1, v * TAU), uv: (u, v) => [u * 2 - 1, v * TAU], share: .07 },
];
// How many sightings a square metre gets: more on her face and round the eye, along edges and ribs.
const wanted = (id, s, a) => {
  const b = Math.abs(a);
  if (id) return 1 + 1.6 * Math.max(0, Math.cos(a)) ** 6 + .5 * Math.max(0, -Math.cos(a)) ** 8;
  const eye = Math.hypot((s - EYE[0]) * LONG, (b - EYE[1]) * 1.4);
  return (1 + 1.5 * (1 - soft(.2, .34, s)) + 5 * Math.exp(-((eye / .34) ** 2)) + (s > .6 && s < .7 ? 3 * Math.exp(-((a / .1) ** 2)) : 0) + .8 * tailish(s)) * (1 - .97 * nostril(s, b)) * (1 + 2.2 * Math.exp(-(((s - .176) / .024) ** 2) - ((b / .34) ** 2))) * (1 - .9 * grooveField(s, b) + 2.6 * grooveField(s, b) * rib(s, b)) * (1 - .92 * Math.exp(-((eye / .085) ** 2)));
};
const tailish = (s) => soft(.72, .95, s);
for (const part of PARTS) {
  const { rows, cols, id } = part, m = cols + 1, n = (rows + 1) * m, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2);
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const k = i * m + j; P.set(part.at(i / rows, j / cols), k * 3); U.set(part.uv(i / rows, j / cols), k * 2); }
  const p = (i, j) => { const k = (clamp(i, 0, rows) * m + (j + cols) % cols) * 3; return [P[k], P[k + 1], P[k + 2]]; }, mass = new Float32Array(rows * cols), along = new Float64Array(rows + 1);
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
    const du = add(p(i + 1, j), p(i - 1, j), -1), dv = add(p(i, j + 1), p(i, j - 1), -1), c = cross(du, dv); let u = unit(c);
    // Outwards: away from the axis of the part.
    const k = i * m + j, away = id === 0 ? [0, P[k * 3 + 1], P[k * 3 + 2]] : id === 3 ? [0, P[k * 3 + 1] * 6, 0] : [0, 0, P[k * 3 + 2] * 6];
    if (dot(u, away) < 0) u = u.map((x) => -x);
    N.set(u, k * 3);
    if (i < rows && j < cols) mass[i * cols + j] = Math.hypot(...c) * wanted(id, U[k * 2], U[k * 2 + 1]);
  }
  for (let i = 0; i < rows; i++) { let sum = 0; for (let j = 0; j < cols; j++) sum += mass[i * cols + j]; along[i + 1] = along[i] + sum; }
  const count = Math.round((SIGHTINGS - OF_CALF - LOOSE) * part.share); part.count = count;
  // Points spread evenly by a sequence of two irrational steps: any first part of it is even too.
  const scatter = (count, seed) => {
  const A = new Float32Array(count * 12), loose = .9 / Math.sqrt(count);
  for (let k = 0; k < count; k++) {
    const r1 = noise(++seed), r2 = noise(++seed + .5), u = (k * .7548776662 + r1 * loose * 1.6 + .5) % 1, v = (k * .5698402910 + r2 * loose + .5) % 1, want = u * along[rows];
    let lo = 0, hi = rows - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (along[mid + 1] < want) lo = mid + 1; else hi = mid; }
    const fi = (want - along[lo]) / (along[lo + 1] - along[lo] || 1); let left = v * (along[lo + 1] - along[lo]), j = 0; while (j < cols - 1 && left > mass[lo * cols + j]) left -= mass[lo * cols + j++];
    const fj = clamp(left / (mass[lo * cols + j] || 1)), q = [lo * m + j, lo * m + j + 1, (lo + 1) * m + j, (lo + 1) * m + j + 1], w = [(1 - fi) * (1 - fj), (1 - fi) * fj, fi * (1 - fj), fi * fj];
    const mix = (B, d, e) => w[0] * B[q[0] * d + e] + w[1] * B[q[1] * d + e] + w[2] * B[q[2] * d + e] + w[3] * B[q[3] * d + e];
    A.set([mix(P, 3, 0), mix(P, 3, 1), mix(P, 3, 2), k / count, ...unit([mix(N, 3, 0), mix(N, 3, 1), mix(N, 3, 2)]), noise(k * 1.37 + id), U[q[0] * 2] + (U[q[2] * 2] - U[q[0] * 2]) * fi, mix(U, 2, 1), id, noise(k * 2.11 + 5 + id)], k * 12);
  }
  return A; };
  part.points = scatter(count, id * 7919); part.few = Math.round(OF_CALF * part.share); part.small = scatter(part.few, id * 104729 + 3);
  const M = new Float32Array(n * 9); for (let k = 0; k < n; k++) M.set([P[k * 3], P[k * 3 + 1], P[k * 3 + 2], N[k * 3], N[k * 3 + 1], N[k * 3 + 2], U[k * 2], U[k * 2 + 1], id], k * 9);
  const I = new Uint32Array(rows * cols * 6); let q = 0; for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const k = i * m + j; I.set([k, k + 1, k + m, k + 1, k + m + 1, k + m], q); q += 6; }
  part.mesh = M; part.index = I;
}

if (PARTS.reduce((n, p) => n + p.count + p.few, LOOSE) !== SIGHTINGS) throw new Error("the film says " + SIGHTINGS + " and shows another number");
for (const card of CARDS) {
  const A = PARTS[0].points; let best = 1e9;
  for (let k = 0; k < A.length; k += 12) { const d = Math.hypot((A[k + 8] - card.spot[0]) * LONG, (A[k + 9] - card.spot[1]) * 1.4); if (d < best) { best = d; card.at = k; } }
  card.skin = A.slice(card.at, card.at + 8); A[card.at + 11] = card.heard ? 0 : 1; A[card.at + 3] = 0; A[card.at + 7] = .8;
}

// ---- HOW SHE SWIMS: one wave from head to fluke, up and down, larger towards the tail ----
const NODES = 48, ARMS = 14;
const swell = (s) => .010 * (1 - s / .3) ** 2 * (s < .3 ? 1 : 0) + .004 + .098 * soft(.18, 1.12, s) ** 1.5;
function pose(t, beats, turn, big) {
  const w = TAU * beats / ROUND, ph = w * t + turn, lift = (s, p = ph) => LONG * swell(s) * (Math.sin(p - TAU * .78 * s) + .10 * Math.sin(2 * (p - TAU * .78 * s) + .8));
  const spine = new Float32Array((NODES + 1) * 3); let x = 0, y = lift(0);
  // Walk along her so that she keeps her length however she bends.
  for (let i = 0; i <= NODES; i++) {
    const s = i / NODES * 1.04, e = .004, slope = -(lift(s + e) - lift(s - e)) / (2 * e * LONG), a = Math.asin(clamp(slope, -.95, .95));
    spine.set([x, y, a], i * 3); const h = 1.04 / NODES * LONG; x -= h * Math.cos(a); y = lift(s + 1.04 / NODES);
  }
  const pitch = .42 * Math.cos(ph - TAU * .78 * .97 - .35) , flex = -.34 * Math.sin(ph - TAU * .78 * 1.0 + .75);
  // The arms trail and steer: a slow stroke, the tip late.
  const arms = [1, -1].map((side) => {
    const P = [], D = [], L = [], N = []; let p = [-.247 * LONG, -.052 * LONG, side * .088 * LONG]; const h = ARM / (ARMS - 1), slow = TAU * 2 * t / ROUND * (big ? 1 : 2) + (big ? 0 : 1);
    for (let i = 0; i < ARMS; i++) {
      const r = i / (ARMS - 1), sweep = .52 + .42 * r + .10 * Math.sin(slow + side * .5 - 1.1 * r), droop = .46 - .30 * r + (.13 + .14 * r) * Math.sin(ph + 2.2 - 1.3 * r) + side * .10 * Math.sin(slow + .7), twist = -.12 + .16 * Math.sin(ph + 1 - r);
      const d = [-Math.sin(sweep) * Math.cos(droop), -Math.sin(droop), side * Math.cos(sweep) * Math.cos(droop)], l0 = unit(add([1, 0, 0], d, -d[0])), n0 = cross(d, l0).map((v) => v * side), l = add(l0.map((v) => v * Math.cos(twist)), n0, Math.sin(twist)), n = cross(d, l).map((v) => v * side);
      P.push(...p); D.push(...d); L.push(...l); N.push(...n); p = add(p, d, h);
    }
    return { P, D, L, N };
  });
  return { spine, pitch, flex, arms, ph };
}
// The whole animal leans a little and rises and sinks; 0 at both ends of the round.
const depthAt = (t) => .5 - .5 * Math.cos(TAU * (t - 5.8) / ROUND); // 1 near the surface, at 16.8 s
function stand(t, big) {
  const w = TAU * t / ROUND, roll = big ? .07 * Math.sin(w + 1) + .03 * Math.sin(3 * w) : .12 * Math.sin(2 * w + 2), yaw = big ? .02 * Math.sin(2 * w) : .05 * Math.sin(w + .5) , c = Math.cos(roll), s = Math.sin(roll), C = Math.cos(yaw), S = Math.sin(yaw), k = big ? 1 : .335;
  const at = big ? [0, 0, 0] : [-5.0 + .3 * Math.sin(w), .05 + .18 * Math.sin(2 * w + 1), -3.35 + .15 * Math.sin(w + 2)];
  // columns: her x, y, z
  return { M: [C * k, 0, -S * k, s * S * k, c * k, s * C * k, c * S * k, -s * k, c * C * k], at };
}

// Where a point of her skin is now, by the same bones as in the shader.
const HER_EYE = skin(...EYE);
const onHer = ([x, y, z], q, s) => {
  const f = -x / LONG / 1.04 * NODES, i = Math.floor(f), c = [0, 1, 2].map((k) => q.spine[i * 3 + k] * (1 - f + i) + q.spine[i * 3 + 3 + k] * (f - i)), a = [c[0] - Math.sin(c[2]) * y, c[1] + Math.cos(c[2]) * y, z];
  return [0, 1, 2].map((k) => s.M[k] * a[0] + s.M[3 + k] * a[1] + s.M[6 + k] * a[2] + s.at[k]);
};

// ---- THE CAMERA goes round once, without a corner ----
// While much light runs across the picture the points are dimmer and the focus is lost, as a hand loses it, and comes back for her eye: no more than three flashes a second.
const rush = (t) => stage.keys(t, [[4.8, 0], [6.2, 1, "ease-in-out"], [8.05, 1], [8.55, .3, "ease-in-out"], [9.0, .3], [9.35, 1, "ease-in-out"], [9.9, .8], [10.5, .1, "ease-in-out"], [11.4, 0], [12, .5, "ease-in-out"], [13.6, 0, "ease-in-out"]]);
const flat = VIEWS.map(([t, ...v]) => [t, ...v.flat()]);
function view(t) {
  const n = flat.length, row = (i) => { const k = ((i % n) + n) % n; return [flat[k][0] + ROUND * Math.floor(i / n), ...flat[k].slice(1)]; }; let i = n - 1; while (flat[i][0] > t) i--;
  const a = row(i - 1), b = row(i), c = row(i + 1), d = row(i + 2), w = c[0] - b[0], f = (t - b[0]) / w;
  const slope = (p, q, r, k) => { const u = (q[k] - p[k]) / (q[0] - p[0]), v = (r[k] - q[k]) / (r[0] - q[0]), A = q[0] - p[0], B = r[0] - q[0]; return (u * B + v * A) / (A + B); };
  const v = b.map((x, k) => k ? (2 * f ** 3 - 3 * f * f + 1) * x + (f ** 3 - 2 * f * f + f) * w * slope(a, b, c, k) + (3 * f * f - 2 * f ** 3) * c[k] + (f ** 3 - f * f) * w * slope(b, c, d, k) : 0);
  // While she passes, the lens holds on to her eye, wherever she carries it.
  const hold = soft(6.2, 7.6, t) * (1 - soft(9.0, 9.75, t)), e = hold ? onHer(HER_EYE, pose(t, BEATS, 1.1, true), stand(t, true)) : [0, 0, 0], off = stage.keys(t, [[7.2, .22], [8.35, .10], [9.0, -.03, "ease-in-out"], [9.6, -.5, "ease-in"]]);
  const eye = v.slice(1, 4), goal = v.slice(4, 7).map((x, k) => x + hold * (e[k] + [off, .03, 0][k] - x)), z = unit(add(eye, goal, -1)), x = unit(cross(v.slice(7, 10), z)), y = cross(z, x);
  return { eye, x, y, z, zoom: 1 / Math.tan(v[10] * Math.PI / 360), sharp: Math.max(.3, v[11]), open: v[12] + rush(t) ** 2 * .045 };
}

// ---- THE GRAPHICS CARD ----
const program = (vs, fs) => { const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; p.at = (n) => at[n] ??= gl.getUniformLocation(p, n); return p; };
const COMMON = `
    uniform vec3 eye, camX, camY, camZ; uniform float zoom, t, near;
    const float ROUND = ${ROUND}.0, TAU = 6.2831853, LONG = ${LONG}.0;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float value(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    float cloud(vec3 p) { return .5 * value(p) + .27 * value(p * 2.1 + 7.) + .15 * value(p * 4.3 + 3.) + .08 * value(p * 8.7); }
    // Light bent by the waves above: where the surface is a lens, 1 over how far it spreads the light. Repeats every 11 m and once a round.
    // It goes along with her most of the way: at her full speed the lines would flicker.
    float web(vec2 p) {
      vec3 h = vec3(0); const float K = TAU / 11.;
      vec2 k[8] = vec2[8](vec2(9, 4), vec2(-6, 11), vec2(13, -8), vec2(-11, -12), vec2(18, 5), vec2(3, -19), vec2(-19, 11), vec2(14, 20)); float n[8] = float[8](5., -6., 7., -5., 8., 7., -9., 10.);
      vec2 q = p; for (int i = 0; i < 8; i++) { vec2 w = k[i] * K; float ph = dot(w, p) + n[i] * TAU * t / ROUND + float(i) * 1.7, a = .60 / dot(w, w); float s = sin(ph) * a; h += vec3(w.x * w.x, w.y * w.y, w.x * w.y) * s; }
      float d = (1. + h.x) * (1. + h.y) - h.z * h.z; return .42 + .58 * min(pow(max(abs(d), .10), -1.25), 6.);
    }
    // The light of the sea: from above, blue-green, weaker the deeper she is.
    vec3 sun = normalize(vec3(.42, .80, .50));
    float lit(vec3 n) { float d = dot(n, sun); return .012 + .10 * pow(max(0., .5 + .5 * n.y), 2.) + .95 * pow(max(0., d), 2.3); }
    vec4 seen(vec3 p) { vec3 d = p - eye; return vec4(dot(d, camX) * zoom, dot(d, camY) * zoom, 0., -dot(d, camZ)); }
    vec4 clip(vec3 p) { vec4 s = seen(p); s.z = s.w * 1.0008 - .1; return s; }
  `;
const PLACE = `
    uniform vec3 spine[${NODES + 1}], armP[${ARMS * 2}], armD[${ARMS * 2}], armL[${ARMS * 2}], armN[${ARMS * 2}]; uniform float pitch, flex; uniform mat3 stand; uniform vec3 at;
    void onSpine(float s, vec3 r, vec3 n, out vec3 p, out vec3 q) {
      float f = clamp(s, 0., 1.0399) / 1.04 * ${NODES}.; int i = min(int(f), ${NODES - 1}); vec3 c = mix(spine[i], spine[i + 1], f - float(i)); float C = cos(c.z), S = sin(c.z);
      p = vec3(c.xy, 0) + vec3(-S * r.y, C * r.y, r.z); q = vec3(C * n.x - S * n.y, S * n.x + C * n.y, n.z);
    }
    void place(int part, vec3 r, vec3 n, out vec3 p, out vec3 q) {
      if (part == 0) onSpine(-r.x / LONG, r, n, p, q);
      else if (part == 3) {
        float C = cos(pitch), S = sin(pitch); r.y += flex * r.z * r.z * .26; n = normalize(vec3(n.x, n.y, n.z - n.y * flex * r.z * .52));
        vec3 a = vec3(C * r.x - S * r.y, S * r.x + C * r.y, r.z), b = vec3(C * n.x - S * n.y, S * n.x + C * n.y, n.z), c, d;
        onSpine(${HINGE}, vec3(0, a.y, a.z), b, p, q); onSpine(${HINGE}, vec3(0), vec3(1, 0, 0), c, d); p += d * a.x;
      } else {
        float f = clamp(r.x / ${ARM.toFixed(4)}, 0., 1.) * ${ARMS - 1}.; int i = min(int(f), ${ARMS - 2}), k = (part - 1) * ${ARMS} + i; float g = f - float(i);
        vec3 D = normalize(mix(armD[k], armD[k + 1], g)), L = normalize(mix(armL[k], armL[k + 1], g)), N = normalize(mix(armN[k], armN[k + 1], g)), a = mix(armP[k], armP[k + 1], g) + L * r.y + N * r.z, b = normalize(D * n.x + L * n.y + N * n.z);
        onSpine(-a.x / LONG, a, b, p, q);
      }
      p = stand * p + at; q = normalize(stand * q);
    }
    // What is white on her: the underside of flukes and flippers, patches on the throat, old scars.
    float white(int part, vec3 r, vec3 n, vec2 uv) {
      float c = cloud(r * 1.7), edge;
      if (part == 0) return smoothstep(.50, .62, c + .16 * smoothstep(1.9, 2.8, abs(uv.y)) - .10 * smoothstep(2., 1.4, abs(uv.y)) - .1) * .8;
      if (part == 3) { float under = smoothstep(.1, -.1, n.y); edge = smoothstep(.95, .75, abs(uv.x)) * smoothstep(-1., -.75, cos(uv.y)) * smoothstep(.02, .12, abs(uv.x)); return under * edge * smoothstep(.34, .5, c + .1); }
      float under = smoothstep(.1, -.1, n.z); return mix(smoothstep(.45, .62, c + .25 * uv.x), 1. - .6 * smoothstep(.55, .7, c), under);
    }
  `;
// Her skin, hardly lit: dark, wet, so that there is a body behind the points and nothing shines through her.
const SKIN = program(COMMON + PLACE + `
    layout(location = 0) in vec3 r; layout(location = 1) in vec3 n; layout(location = 2) in vec3 c; out vec3 P, N, R, M; out vec2 U; flat out int part;
    void main() { part = int(c.z + .5); R = r; M = n; U = c.xy; place(part, r, n, P, N); gl_Position = clip(P); }`,
COMMON + PLACE + `
    in vec3 P, N, R, M; in vec2 U; flat in int part; uniform float heard; uniform vec2 eyeAt; uniform float shut, gaze; out vec4 colour;
    void main() {
      vec3 n = normalize(N), v = normalize(eye - P); if (dot(n, v) < 0.) n = -n;
      float far = -dot(P - eye, camZ), b = abs(U.y), fine = smoothstep(9., 2., far);
      // Relief too small for the grid, from its own slope on the screen.
      float h = .012 * cloud(R * 5.) + fine * (.0035 * cloud(R * 34.) + .0012 * value(R * 140.));
      float ball = 0., pupil = 0., lid = 0., lid_ = 0.;
      if (part == 0) {
        vec2 e = vec2((-R.x / LONG - eyeAt.x) * LONG, -(b - eyeAt.y) * 1.38); e.y += .22 * e.x * e.x; e = vec2(e.x * .985 + e.y * .17, e.y * .985 - e.x * .17);
        float open = length(e / vec2(.082, .052)), d = length(e / vec2(1.25, 1.));
        float edge = .060 - .108 * shut - 3. * e.x * e.x; ball = smoothstep(1.03, .97, open) * smoothstep(.0015, -.0015, e.y - edge); pupil = smoothstep(.036, .032, length((e - vec2(gaze, 0)) / vec2(1.12, .92)));
        lid_ = exp(-pow((e.y - edge) / .005, 2.)) * smoothstep(1.2, .9, open) + .5 * exp(-pow((e.y - edge - .016) / .004, 2.)) * smoothstep(1.1, .8, open) * shut;
        lid = 0.; for (int i = 0; i < 4; i++) { float at = .068 + .030 * float(i) + .006 * sin(e.x * 21. + float(i)); lid += exp(-pow((d - at) / .0062, 2.)) * (1. - .2 * float(i)) * (e.y > 0. ? 1. : .75); }
        h += fine * (.006 * lid_ - .010 * lid + .012 * smoothstep(.10, .055, d) * (1. - ball)) + ball * .055 * sqrt(max(0., 1.05 - open * open));
        if (ball > .5) h = .060 * sqrt(max(0., 1.05 - open * open));
      }
      vec3 dx = dFdx(P), dy = dFdy(P); vec3 r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); n = normalize(abs(det) * n - g * (heard > .5 ? .4 : 1.));
      float w = white(part, R, M, U), sunny = lit(n), c = mix(1., web(P.xz + vec2(11. * t / ROUND, 0) + P.y * .4), .75 * near * smoothstep(.1, .9, n.y));
      vec3 paint = mix(vec3(.040, .046, .056), vec3(.11, .115, .12), w); paint *= .75 + .5 * cloud(R * 9.); if (part == 0) { float s = -R.x / LONG - .176; paint *= 1. - .95 * exp(-pow(abs(s) / .014, 4.) - pow(abs(b - .13 - s * 6.) / .075, 4.)); }
      vec3 water = mix(vec3(.10, .34, .62), vec3(.42, .86, .95), near * .8), col = paint * water * sunny * c * 1.5;
      float shine = pow(max(0., dot(n, normalize(sun + v))), 42.); col += water * shine * .045 * c * (1. - .6 * w);
      col += water * .012 * pow(1. - max(0., dot(n, v)), 3.);
      if (ball > 0.) { vec3 e = mix(vec3(.040, .024, .014), vec3(.001), pupil) * sunny * 2.2; float glint = pow(max(0., dot(n, normalize(sun * vec3(1.6, .8, 1.3) + v * 1.1))), 260.); e += vec3(.75, .92, 1.) * glint * 1.6 + water * .05 * pow(max(0., n.y), 3.); col = mix(col, e, ball); }
      if (heard > .5) col *= vec3(1.1, .55, .5) * .5;
      colour = vec4(col, far);
    }`);
// The sightings.
const SPRITE = `
    uniform sampler2D body; uniform float sharp, open; out vec3 light; out float soften;
    void sprite(vec3 p, float size, vec3 c, float hide) {
      vec4 s = seen(p); gl_Position = clip(p); if (s.w < .12) { gl_Position = vec4(9, 9, 9, 1); gl_PointSize = 1.; light = vec3(0); soften = 1.; return; }
      vec2 q = s.xy / s.w * .5 + .5; float half_ = ${H / 2}., px = size * zoom * half_ / s.w, blur = open * zoom * half_ * abs(1. / s.w - 1. / sharp), R = sqrt(px * px + blur * blur + .42);
      R = min(R, 90.); float energy = max(px * px, .10) ; light = c * min(energy, 150.) / (R * R) * 1.6; soften = clamp(blur / R, 0., 1.);
      if (hide > 0.) { float open_ = 0.; for (int i = 0; i < 4; i++) { vec2 o = (vec2(i & 1, i >> 1) - .5) * (1.5 + min(R, 6.) * .5) / ${H}.; float b = texture(body, q + o).a; open_ += b < .01 || b > s.w - hide ? .25 : 0.; } light *= open_; }
      light *= smoothstep(.12, .5, s.w); gl_PointSize = 2. * R + 1.5; if (max(light.x, light.y) < .00004) gl_Position = vec4(9, 9, 9, 1);
    }`;
const DOT = `in vec3 light; in float soften; out vec4 colour; void main() { float d = length(gl_PointCoord - .5) * 2.; float core = exp(-d * d * 3.2) * 1.5, disc = smoothstep(1., .82, d) * (.62 + .5 * d * d); colour = vec4(light * mix(core, disc, soften * soften) * smoothstep(1., .9, d), 0); }`;
const HAZE = `vec3 haze(vec3 c, float far) { return c * exp(-far * vec3(.027, .021, .021)); }`;
const POINTS = program(COMMON + PLACE + SPRITE + HAZE + `
    layout(location = 0) in vec4 r; layout(location = 1) in vec4 n; layout(location = 2) in vec4 c; uniform float heard, rush;
    void main() {
      int part = int(c.z + .5); vec3 p, q; place(part, r.xyz, n.xyz, p, q); vec3 v = eye - p; float far = length(v); v /= far;
      float face = dot(q, v), w = white(part, r.xyz, n.xyz, c.xy), web_ = mix(1., web(p.xz + vec2(11. * t / ROUND, 0) + p.y * .4), .85 * near * smoothstep(.1, .9, q.y));
      float lum = lit(q) * (.46 + .5 * w) * web_ * (.62 + .10 * near);
      // Where little light falls few points are awake. A point keeps its turn, r.w, for ever.
      float awake = smoothstep(-.06, .06, pow(lum, .66) * 1.18 + .05 - r.w), rim = pow(1. - max(0., face), 2.5);
      float hears = heard > .5 ? 1. : step(c.w, .035);
      vec3 col = mix(vec3(1., .90, .76), vec3(1., .30, .06) * 1.3, hears);
      float each = .55 + 1.1 * n.w * n.w * n.w + .15 * sin(TAU * (floor(3. + 6. * c.w) * t / ROUND + n.w));
      float shine = (.10 + 1.15 * lum + .22 * rim) * awake * each * smoothstep(-.02, .22, face);
      if (hears > .5 && heard < .5) shine = max(shine, .5 * smoothstep(0., .3, face)) * 1.3;
      if (heard > .5) shine *= 2.3;
      float size = (.0085 + .0075 * n.w * n.w) * (heard > .5 ? .8 : 1.) * mix(.66, 1., smoothstep(2.5, 11., far)); // close to, a fine point stays fine
      shine = mix(shine, min(shine, .58) * .23, rush);
      if (heard < .5 && (c.w == 0. || c.w == 1.)) { float now = smoothstep(9.2, 9.8, t) * smoothstep(13.75, 13.15, t); size *= 1. + .8 * now; shine = mix(shine, 1.6, now); } // the two on the cards
      sprite(p + q * .012, size, haze(col * shine * 3.2, far), heard > .5 ? .10 : .16);
    }`, DOT);
// Points that came loose: shed from the back edge of the fluke, left behind in rolls, and gone before the next but one beat.
const TRAIL = 40, SHED = ROUND / 4;
const WAKE = program(COMMON + SPRITE + HAZE + `
    uniform vec4 trail[${TRAIL + 1}]; layout(location = 0) in vec4 r;
    void main() {
      float age = fract(r.y + t / SHEDDING), f = age * ${TRAIL}.; int i = min(int(f), ${TRAIL - 1}); vec4 T = mix(trail[i], trail[i + 1], f - float(i)); float old = age * SHEDDING, q = r.x * 2. - 1., b = abs(q);
      vec3 p = vec3(T.x - (.10 + .012 * b) * LONG * cos(T.z), T.y - .10 * LONG * sin(T.z) + T.w * q * q * ${(SPAN * SPAN * .26).toFixed(3)}, q * ${SPAN.toFixed(3)});
      p.x -= 2. * old;
      // Where her tail turned round, the water it left goes on turning: up there one way, down there the other.
      float beat = TAU * ${BEATS}. / ROUND, P = beat * (t - old) + 1.1 - TAU * .78 * 1.02, k = floor((P - TAU / 4.) / (TAU / 2.) + .5), ago = old - (k * TAU / 2. + TAU / 4. - P) / beat, side = mod(k, 2.) < .5 ? 1. : -1.;
      vec2 core = vec2(${(-1.045 * LONG).toFixed(2)} - 2. * ago, side * 1.05), d = p.xy - core + (r.zw - .5) * (.10 + .10 * old); float turn = -side * 5.2 * (1. - exp(-max(ago, 0.) * .55)) / (.35 + dot(d, d) * 1.1);
      turn *= .7 + .6 * r.w; p.xy = core + mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * d; p.z = p.z * (1. - .10 * old) + (fract(r.w * 13.7) - .5) * (.7 + .6 * old);
      p += (vec3(value(p * 1.3 + 9.), value(p * 1.3 + 31.), value(p * 1.3 + 53.)) - .5) * .55 * old * vec3(1, .8, 1.2);
      float shine = smoothstep(0., .03, age) * pow(1. - age, 2.2) * (.15 + 1.4 * pow(fract(r.w * 7.31), 3.)) * (.5 + .5 * b) * smoothstep(1., .25, b);
      sprite(p, .008, haze(mix(vec3(1., .90, .76), vec3(1., .30, .06), step(r.w, .035)) * shine * 2.6, length(eye - p)), .10);
    }`.replaceAll("SHEDDING", SHED.toFixed(4)), DOT);
// Snow of the sea: a box of it that repeats, and she swims through it four boxes a round.
const SNOW = program(COMMON + SPRITE + HAZE + `
    layout(location = 0) in vec4 r; uniform float box, far_;
    void main() {
      vec3 p = r.xyz * box + vec3(-${(4 * 11).toFixed(1)} * t / ROUND, 0, 0) + .12 * sin(TAU * (t / ROUND * floor(1. + 3. * r.wxy) + r.yzw));
      p = eye + mod(p - eye, box) - box * .5; float d = length(p - eye);
      float s = (.35 + .65 * r.w * r.w) * smoothstep(box * .5, box * .34, d) * smoothstep(2.2, 5.5, d) * (.35 + .65 * near);
      sprite(p, .003 + .004 * r.w, haze(vec3(.60, .80, .90) * s * s * s * .75 * far_, d), .02);
    }`, DOT);

const FULL = `out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; at = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
const BLUR = program(FULL, `in vec2 at; uniform sampler2D from; uniform vec2 step_; uniform float level; out vec4 colour; void main() { vec4 s = vec4(0); float w = 0.; for (int i = -6; i <= 6; i++) { float k = exp(-float(i * i) / 14.); s += k * textureLod(from, at + step_ * float(i), level); w += k; } colour = s / w; }`);
const FILM = program(FULL, COMMON + `
    in vec2 at; uniform sampler2D body, points, glowA, glowB, words; uniform float sharp, open, frame; out vec4 colour;
    void main() {
      vec2 uv = at * 2. - 1.; vec3 d = normalize(camX * uv.x / zoom + camY * uv.y / zoom - camZ);
      // Water: light above, nothing below.
      float up = d.y * .5 + .5; vec3 sea = mix(vec3(.0002, .0006, .0022), vec3(.0008, .0085, .024), smoothstep(.15, .95, up)) ; sea = mix(sea, sea * vec3(1.2, 1.5, 1.25) + vec3(0, .0008, .0012), near); sea += vec3(.003, .040, .070) * pow(max(0., dot(d, normalize(sun * vec3(1.6, 1., -1.6)))), 5.) * (.7 + .5 * near);
      float a = atan(dot(d, normalize(cross(sun, vec3(0, 0, 1)))), dot(d, normalize(cross(cross(sun, vec3(0, 0, 1)), sun)))), ray = 0.; for (int i = 1; i <= 4; i++) ray += sin(a * float(5 * i + 2) + TAU * float(i % 2 == 0 ? i : -i) * t / ROUND + float(i) * 2.) * .5 / float(i); sea *= 1. + .35 * ray * smoothstep(0., .8, d.y + .5) * smoothstep(1., .7, abs(d.y));
      // Her skin, out of focus where the lens says so.
      float far = texture(body, at).a, w = 0., turn = hash(gl_FragCoord.xy + frame) * TAU;
      vec4 s = vec4(0); for (int i = 0; i < 20; i++) { float r = sqrt((float(i) + .5) / 20.), g = float(i) * 2.39996 + turn; vec4 b = texture(body, at + vec2(cos(g), sin(g)) * r * 14. / ${H}.); float has = step(.01, b.a), z = has > .5 ? b.a : 1e4, c = clamp(open * zoom * ${H / 2}. * abs(1. / z - 1. / sharp), .9, 14.) * (has > .5 ? 1. : 0.) + (1. - has) * 1.2, k = smoothstep(1.5, -.5, r * 14. - c) / (c * c); s += vec4(b.rgb * exp(-b.a * vec3(.027, .021, .021)), 1.) * has * k; w += k; } s /= max(w, 1e-5);
      float hz = far > .01 ? 1. - exp(-far * .045) : 0.; vec3 col = mix(sea, s.rgb + sea * hz * .8, s.a);
      col += texture(points, at).rgb;
      col += texture(glowA, at).rgb * .075 + texture(glowB, at).rgb * .045;
            // Film: a soft shoulder, corners, black off zero, grain.
      col *= 1. - .30 * dot(uv, uv) * .5; { float m = max(max(col.r, col.g), max(col.b, 1e-5)), k = 1. - exp(-m * 1.2); col = mix(col * k / m, vec3(k), .22 * k * k); } col = mix(vec3(dot(col, vec3(.25, .65, .10))), col, .92);
      col = pow(col, vec3(1. / 2.2)); col = col * .965 + vec3(.005, .008, .014);
      vec4 say = texture(words, vec2(at.x, 1. - at.y)); col = col * (1. - say.a) + say.rgb * .97;
      float g = hash(gl_FragCoord.xy * .73 + frame * 17.31) + hash(floor(gl_FragCoord.xy * .5) + frame * 7.7 + 91.) - 1.; col += g * .022 * (.6 + .8 * sqrt(dot(col, vec3(.33))));
      colour = vec4(col, 1);
    }`);

const upload = (data, sizes, stride) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); let at = 0; sizes.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride * 4, at * 4); at += n; }); return v; };
for (const p of PARTS) { p.skin = upload(p.mesh, [3, 3, 3], 9); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, p.index, gl.STATIC_DRAW); p.dots = upload(p.points, [4, 4, 4], 12); p.fews = upload(p.small, [4, 4, 4], 12); }
const four = (n, seed) => { const a = new Float32Array(n * 4); let x = seed * 2654435761 >>> 0 || 1; for (let i = 0; i < n * 4; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; a[i] = (x >>> 0) / 4294967296; } return a; };
const wake = upload(four(LOOSE, 3), [4], 4), snow = upload(four(9000, 77), [4], 4);
const texture = (w, h, fmt = gl.RGBA16F, levels = 1) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; };
const target = (w, h, deep, levels) => { const x = texture(w, h, gl.RGBA16F, levels), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); if (deep) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return { x, f, w, h }; };
const BODY = target(W, H, true), LIGHT = target(W, H, false, 6), A1 = target(270, 270), A2 = target(270, 270), B1 = target(135, 135), B2 = target(135, 135);
gl.bindTexture(gl.TEXTURE_2D, BODY.x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
const page = new OffscreenCanvas(W, H), ink = page.getContext("2d"), PAGE = texture(W, H, gl.RGBA8), none = gl.createVertexArray();
const bind = (p, name, x, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(p.at(name), unit); };

// ---- WORDS ----
const shown = (t, from, to, a = .35, b = .3) => { const long = (to - from + ROUND) % ROUND, x = (t - from + ROUND) % ROUND; return x > long ? 0 : Math.min(soft(0, a, x), 1 - soft(long - b, long, x)); };
const BIG = 90, LEFT = 70, FOOT = 806;
function write(t, labels) {
  ink.clearRect(0, 0, W, H); ink.textBaseline = "alphabetic"; ink.textAlign = "left";
  ink.fillStyle = WHITE; const name = 1 - shown(t, 7.2, 13.3, .5, .5); ink.globalAlpha = name; ink.font = `600 50px ${FACE}`; if (name) stage.says("Small Hours", () => ink.fillText("Small Hours", LEFT, 104));
  // What it is, over the seam and from the first picture on; it rests from her eye until the calf has been seen.
  const what = shown(t, 19.9, 7.2, .5, .5); ink.globalAlpha = what; ink.font = `500 46px ${FACE}`; if (what) stage.says("Free computing", () => ink.fillText("Free computing", LEFT, 160));
  for (const w of WORDS) {
    const k = shown(t, w.from, w.to); if (!k) continue;
    ink.font = `500 ${BIG}px ${FACE}`;
    w.lines.forEach((l, i) => { const late = w.then ? k * soft(i * w.then, i * w.then + .35, t - w.from) : k; if (!late || !l) return; ink.globalAlpha = late; stage.says(l, () => ink.fillText(l, LEFT - 4, FOOT + i * BIG * 1.08)); });
  }
  ink.globalAlpha = 1; labels?.();
}

const seenAt = (card, q, s, cam) => { const d = add(onHer(card.skin, q, s), cam.eye, -1), far = -dot(d, cam.z); return [W / 2 * (1 + dot(d, cam.x) * cam.zoom / far), H / 2 * (1 - dot(d, cam.y) * cam.zoom / far)]; };
const SMALL = 60;
function cards(t, cam) {
  const q = pose(t, BEATS, 1.1, true), s = stand(t, true);
  for (const c of CARDS) {
    const k = shown(t, c.from, c.to, .3, .25); if (!k) continue; const [x, y] = seenAt(c, q, s, cam), grow = soft(0, .35, t - c.from), R = 30, foot = FOOT - 74;
    ink.globalAlpha = k; ink.strokeStyle = ink.fillStyle = c.heard ? HEARD : WHITE; ink.lineWidth = 2.5; ink.beginPath(); ink.arc(x, y, R, 0, TAU); ink.stroke();
    const X = LEFT + 1, len = Math.hypot(X - x, foot - y), ux = (X - x) / len, uy = (foot - y) / len; ink.beginPath(); ink.moveTo(x + ux * R, y + uy * R); ink.lineTo(x + ux * (R + (len - R) * grow), y + uy * (R + (len - R) * grow)); ink.stroke();
    ink.font = `500 ${SMALL}px ${FACE}`; stage.says(c.lines.join(" "), () => c.lines.forEach((l, i) => ink.fillText(l, LEFT - 3, FOOT + i * SMALL * 1.15)));
    ink.globalAlpha = 1;
  }
}

// ---- A FRAME ----
function animal(p, t, big) {
  const q = pose(t, big ? BEATS : CALF_BEATS, big ? 1.1 : 2.6, big), s = stand(t, big), [r, l] = q.arms;
  gl.uniform3fv(p.at("spine"), q.spine); for (const k of "PDLN") gl.uniform3fv(p.at("arm" + k), [...r[k], ...l[k]]);
  gl.uniform1f(p.at("pitch"), q.pitch); gl.uniform1f(p.at("flex"), q.flex); gl.uniformMatrix3fv(p.at("stand"), false, s.M); gl.uniform3fv(p.at("at"), s.at); gl.uniform1f(p.at("heard"), big ? 0 : 1);
  return { q, s };
}
stage.draw((time) => {
  const t = ((time % ROUND) + ROUND) % ROUND, cam = view(t), near = depthAt(t);
  const use = (p) => { gl.useProgram(p); gl.uniform3fv(p.at("eye"), cam.eye); gl.uniform3fv(p.at("camX"), cam.x); gl.uniform3fv(p.at("camY"), cam.y); gl.uniform3fv(p.at("camZ"), cam.z); gl.uniform1f(p.at("zoom"), cam.zoom); gl.uniform1f(p.at("t"), t); gl.uniform1f(p.at("near"), near); gl.uniform1f(p.at("sharp"), cam.sharp); gl.uniform1f(p.at("open"), cam.open); };
  gl.bindFramebuffer(gl.FRAMEBUFFER, BODY.f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  use(SKIN); gl.uniform2fv(SKIN.at("eyeAt"), EYE); gl.uniform1f(SKIN.at("shut"), soft(BLINK, BLINK + .16, t) * (1 - soft(BLINK + .24, BLINK + .56, t))); gl.uniform1f(SKIN.at("gaze"), .014 - .030 * soft(BLINK + .1, BLINK + .3, t));
  for (const big of [true, false]) { animal(SKIN, t, big); for (const p of PARTS) { gl.bindVertexArray(p.skin); gl.drawElements(gl.TRIANGLES, p.index.length, gl.UNSIGNED_INT, 0); } }
  gl.bindFramebuffer(gl.FRAMEBUFFER, LIGHT.f); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clear(gl.COLOR_BUFFER_BIT);
  use(POINTS); gl.uniform1f(POINTS.at("rush"), rush(t)); bind(POINTS, "body", BODY.x, 0);
  for (const big of [true, false]) { animal(POINTS, t, big); for (const p of PARTS) { gl.bindVertexArray(big ? p.dots : p.fews); gl.drawArrays(gl.POINTS, 0, big ? p.count : p.few); } }
  use(WAKE); bind(WAKE, "body", BODY.x, 0);
  const trail = []; for (let i = 0; i <= TRAIL; i++) { const q = pose(t - i / TRAIL * SHED, BEATS, 1.1, true), k = Math.round(HINGE / 1.04 * NODES) * 3; trail.push(q.spine[k], q.spine[k + 1], q.spine[k + 2] + q.pitch, q.flex); }
  gl.uniform4fv(WAKE.at("trail"), trail); gl.bindVertexArray(wake); gl.drawArrays(gl.POINTS, 0, LOOSE);
  use(SNOW); bind(SNOW, "body", BODY.x, 0); gl.bindVertexArray(snow); gl.uniform1f(SNOW.at("box"), 11); gl.uniform1f(SNOW.at("far_"), 1.6); gl.drawArrays(gl.POINTS, 0, 5000); gl.uniform1f(SNOW.at("box"), 22); gl.uniform1f(SNOW.at("far_"), 1.1); gl.drawArrays(gl.POINTS, 5000, 4000);
  gl.disable(gl.BLEND); gl.bindVertexArray(none); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, LIGHT.x); gl.generateMipmap(gl.TEXTURE_2D);
  gl.useProgram(BLUR); for (const [from, to, x, y, level] of [[LIGHT, A1, 1 / 270, 0, 2], [A1, A2, 0, 1 / 270, 0], [LIGHT, B1, 2.2 / 135, 0, 4], [B1, B2, 0, 2.2 / 135, 0]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); bind(BLUR, "from", from.x, 0); gl.uniform2f(BLUR.at("step_"), x, y); gl.uniform1f(BLUR.at("level"), level); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  write(t, () => cards(t, cam));
  gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, PAGE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, page);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); use(FILM); bind(FILM, "body", BODY.x, 0); bind(FILM, "points", LIGHT.x, 1); bind(FILM, "glowA", A2.x, 2); bind(FILM, "glowB", B2.x, 3); bind(FILM, "words", PAGE, 4); gl.uniform1f(FILM.at("frame"), Math.floor(t * stage.fps + .01)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.finish(); const dot_ = new Uint8Array(4); gl.readPixels(540, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot_); if (gl.isContextLost() || !(dot_[0] + dot_[1] + dot_[2])) throw new Error("lost the graphics card at " + t);
});
