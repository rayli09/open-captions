// ---- The show: change this first ----
const SAYS = [
  [1.0, 4.0, "Good evening. This is north."],
  [4.8, 8.0, "One star stays where it is."],
  [8.6, 11.8, "The others go round it, once a day."],
  [13.0, 16.4, "These five, at six in the evening."],
  [17.0, 20.2, "M, for me."],
  [42.4, 45.8, "The same five, at six in the morning."],
  [46.6, 50.4, "W, for we."],
  [52.0, 56.6, "Thank you. The way out is behind you."],
];
// The hours are said while the sky turns.
const HOURS = [[20, "Eight."], [22, "Ten."], [24, "Midnight."], [26, "Two."], [28, "Four."]];
const NIGHT = [26.2, 40.8], FIRST = 18, LAST = 30, END = 57.5;
// From where: latitude, and the star time at six in the evening on 1 February.
const LATITUDE = 41, STAR_TIME = 2.6;
// The five, by name, in the order of the line.
const FIVE = ["Caph", "Schedar", "Gamma", "Ruchbah", "Segin"], HITS = [13.3, 13.75, 14.2, 14.65, 15.1], LINES = [15.5, 16.8];
// Right ascension in hours, declination in degrees, brightness, and a colour for some.
const STARS = `Schedar .675 56.54 2.24 o|Caph .153 59.15 2.28|Gamma .945 60.72 2.3 b|Ruchbah 1.430 60.24 2.66|Segin 1.907 63.67 3.35 b|. .818 57.82 3.44
    Polaris 2.530 89.26 1.98|. 14.845 74.16 2.07 o|. 15.345 71.83 3.0|. 17.537 86.59 4.35|. 16.766 82.04 4.21|. 15.734 77.79 4.29|. 16.292 75.76 4.95
    . 11.062 61.75 1.81 o|. 11.031 56.38 2.34|. 11.897 53.69 2.41|. 12.257 57.03 3.32|. 12.900 55.96 1.76|. 13.399 54.93 2.23|. 13.792 49.31 1.85 b
    . 10.285 42.91 3.45|. 10.372 41.50 3.06 o|. 8.987 48.04 3.12|. 9.060 47.16 3.57|. 8.505 60.72 3.35|. 9.548 51.68 3.17|. 11.161 44.50 3.0 o|. 11.768 47.78 3.69|. 9.525 63.06 3.65
    . 21.310 62.59 2.45|. 21.478 70.56 3.23 b|. 23.656 77.63 3.21 o|. 22.181 58.20 3.39 o|. 22.828 66.20 3.50|. 20.755 61.84 3.41|. 22.486 58.42 4.07
    . 17.943 51.49 2.24 o|. 17.507 52.30 2.79|. 16.400 61.51 2.73|. 17.146 65.71 3.17|. 19.209 67.66 3.07|. 14.073 64.38 3.67|. 15.415 58.97 3.29|. 18.351 72.73 3.55|. 16.031 58.57 4.01|. 12.558 69.79 3.85|. 11.523 69.33 3.82|. 19.803 70.27 3.84|. 17.892 56.87 3.73|. 17.537 55.18 4.1
    . 3.405 49.86 1.79|. 3.136 40.96 2.1 b|. 3.080 53.51 2.91|. 3.715 47.79 3.01 b|. 3.964 40.01 2.90|. 3.902 31.88 2.84|. 2.845 55.90 3.77 o|. 1.162 35.62 2.07 o|. 2.065 42.33 2.10 o|. .140 29.09 2.07 b|. .655 30.86 3.27
    . 23.063 28.08 2.44 o|. 23.079 15.21 2.49|. .220 15.18 2.83|. 20.690 45.28 1.25|. 20.370 40.26 2.23|. 19.750 45.13 2.87|. 20.770 33.97 2.48 o|. 19.512 27.96 3.05 o|. 18.616 38.78 .03 b|. 18.835 33.36 3.5|. 18.982 32.69 3.25
    . 5.278 46.00 .08 o|. 5.992 44.95 1.90|. 5.995 37.21 2.65|. 4.950 33.17 2.69 o|. 5.033 43.82 3.0|. 5.438 28.61 1.65 b|. 7.577 31.89 1.58|. 7.755 28.03 1.14 o
    . 14.261 19.18 -.05 o|. 14.750 27.07 2.35 o|. 15.032 40.39 3.5|. 14.535 38.31 3.0|. 15.578 26.71 2.22|. 16.715 38.92 3.5|. 16.688 31.60 2.81|. 17.251 36.81 3.16 o|. 12.934 38.32 2.89`
  .split(/[|\n]/).map((s) => { const [name, ra, dec, mag, ink] = s.trim().split(/\s+/); return { name, ra: +ra, dec: +dec, mag: +mag, ink }; });

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, slow = (p) => { p = clamp(p); return p * p * p * (p * (p * 6 - 15) + 10); };
const RAD = Math.PI / 180, hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// ---- The sky, as a flat disc with the pole in the middle, in degrees: a star's way is a circle ----
// The night starts slowly, keeps an even pace and stops slowly.
const pace = (p) => { p = clamp(p); const e = .16; return p < e ? p * p / (2 * e * (1 - e)) : p > 1 - e ? 1 - (1 - p) ** 2 / (2 * e * (1 - e)) : (p - e / 2) / (1 - e); };
const clock = (t) => mix(FIRST, LAST, pace((t - NIGHT[0]) / (NIGHT[1] - NIGHT[0])));
// Hour angle in radians: 0 above the pole, growing to the left.
const turn = (ra, hour) => (STAR_TIME + (hour - FIRST) * 1.00274 - ra) * 15 * RAD;
const point = (dec, H) => [-(90 - dec) * Math.sin(H), -(90 - dec) * Math.cos(H)];
// A direction over the ground, from north to the right and up, to the same disc.
const ground = (az, up) => { const s = Math.sin(LATITUDE * RAD), c = Math.cos(LATITUDE * RAD), a = az * RAD, h = up * RAD, sd = Math.sin(h) * s + Math.cos(h) * c * Math.cos(a), dec = Math.asin(sd), cd = Math.cos(dec); return point(dec / RAD, Math.atan2(-Math.cos(h) * Math.sin(a) / cd, (Math.sin(h) - sd * s) / (cd * c))); };

// Dim stars, scattered, more of them towards the Milky Way. Invented; the ones above are real.
const galactic = (ra, dec) => Math.asin(Math.sin(dec * RAD) * Math.sin(27.13 * RAD) + Math.cos(dec * RAD) * Math.cos(27.13 * RAD) * Math.cos((ra - 12.857) * 15 * RAD)) / RAD;
const DIM = []; for (let i = 0; DIM.length < 3400; i++) { const ra = hash(i, 1) * 24, dec = Math.asin(mix(.05, 1, hash(i, 2))) / RAD, b = galactic(ra, dec); if (hash(i, 3) < .22 + .78 * Math.exp(-((b / 13) ** 2))) DIM.push({ ra, dec, mag: 4.1 + 2.3 * hash(i, 4) ** .55 }); }

// ---- The camera: what is in the middle, in degrees from the pole, and how many pixels a degree is ----
const five = FIVE.map((n) => STARS.find((s) => s.name === n)), middle = (hour) => { const p = five.map((s) => point(s.dec, turn(s.ra, hour))); return [0, 1].map((c) => p.reduce((a, q) => a + q[c], 0) / 5); };
const WIDE = [0, 4.6, 12.3], M = [...middle(FIRST), 74], W = [middle(LAST)[0], 32.2, 42], ROOFS = [W[0], 34.2, 50];
const SHOTS = [[0, WIDE], [10.4, WIDE], [13.0, M], [19.8, M], [22.8, ROOFS], [24.6, ROOFS], [27.6, WIDE], [38.6, WIDE], [42.4, W], [50.6, W], [54.6, WIDE], [99, WIDE]];
function camera(t) { const n = SHOTS.findIndex(([a]) => a > t), [a, from] = SHOTS[n - 1], [b, to] = SHOTS[n], p = slow((t - a) / (b - a)), s = Math.exp(mix(Math.log(from[2]), Math.log(to[2]), p)), far = from[2] === to[2] ? p : (s - from[2]) / (to[2] - from[2]) * (from[2] / to[2]) ** 0, q = from[2] === to[2] ? p : (1 / from[2] - 1 / s) / (1 / from[2] - 1 / to[2]); return [mix(from[0], to[0], q), mix(from[1], to[1], q), s]; }

// ---- The skyline: cut out of card, all round the dome ----
// Each house: from, to, height in degrees, its roof; and its windows with the time each is lit.
const HOUSES = [], WINDOWS = [], HOME = { az: 15.6, up: 2.2 };
for (let az = -118, i = 0; az < 118; i++) {
  const near = Math.abs(az - 16) < 30, wide = 1.2 + 2.5 * hash(i, 11), high = near ? 1.5 + 2.5 * hash(i, 12) : 1.4 + 6.5 * hash(i, 12) ** 2.2 * (.6 + .4 * Math.sin(az / 14)), park = !near && hash(i, 13) < .13;
  const home = az < HOME.az && az + wide > HOME.az + .6, tall = home ? 3.5 : high;
  HOUSES.push({ az, wide, tall: park ? .9 : tall, roof: home ? "tank" : park ? "trees" : ["flat", "flat", "tank", "step", "gable", "mast", "flat", "chimney"][Math.floor(hash(i, 14) * 8)] });
  if (!park) for (let x = .22; x + .34 < wide; x += .46) for (let y = .45; y < tall - .5; y += .62) if (hash(i * 31 + x * 100, y * 100) < .62) WINDOWS.push({ az: az + x, up: y, wide: .24, tall: .34, seed: hash(i * 7 + x * 90, y * 90 + 5) });
  az += wide + (hash(i, 15) < .2 ? .25 : 0);
}
// One person is at home at six in the evening. In the morning everybody gets up.
for (const w of WINDOWS) { w.far = Math.hypot(w.az - HOME.az, (w.up - HOME.up) * 1.4); w.on = 43.2 + w.far * .115 + w.seed * .8; w.clear = w.far < .75; }
const quad = (g, az, up, wide, tall) => { const p = [ground(az, up), ground(az + wide, up), ground(az + wide, up + tall), ground(az, up + tall)]; g.beginPath(); p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.closePath(); g.fill(); };
const outline = []; for (const h of HOUSES) {
  const { az, wide: w, tall: y, roof } = h, add = (...p) => p.forEach(([a, u]) => { const [pa, pu] = outline.at(-1) ?? [a, u], n = Math.ceil(Math.abs(a - pa) / 1); for (let i = 1; i <= Math.max(1, n); i++) outline.push([mix(pa, a, i / Math.max(1, n)), mix(pu, u, i / Math.max(1, n))]); });
  if (roof === "trees") { for (let k = 0; k <= 12; k++) add([az + w * k / 12, .7 + .8 * hash(k + az * 9, 3)]); continue; }
  add([az, y]);
  if (roof === "tank") add([az + w * .5, y], [az + w * .5, y + .45], [az + w * .47, y + .45], [az + w * .47, y + .95], [az + w * .62, y + 1.2], [az + w * .77, y + .95], [az + w * .77, y + .45], [az + w * .74, y + .45], [az + w * .74, y]);
  if (roof === "step") add([az + w * .2, y], [az + w * .2, y + .6], [az + w * .42, y + .6], [az + w * .42, y + 1.2], [az + w * .58, y + 1.2], [az + w * .58, y + .6], [az + w * .8, y + .6], [az + w * .8, y]);
  if (roof === "gable") add([az + w * .5, y + .75]);
  if (roof === "mast") add([az + w * .47, y], [az + w * .495, y + 2.1], [az + w * .52, y]);
  if (roof === "chimney") add([az + w * .66, y], [az + w * .66, y + .7], [az + w * .8, y + .7], [az + w * .8, y]);
  add([az + w, y]);
}

// ---- The machine that makes the stars: two balls full of lenses on a slanting axle ----
// Points in space: x to the right, y up, z away from us. It turns once while the sky does.
const near = document.createElement("canvas").getContext("2d"); near.canvas.width = 1920; near.canvas.height = 1080;
function machine(hour, lit, away) {
  const g = near; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); if (away > 2.6) return;
  g.setTransform(away * 1.25, 0, 0, away * 1.25, 1530 + (away - 1) * 1500, 655 + (away - 1) * 900); g.lineCap = g.lineJoin = "round";
  const tilt = LATITUDE * RAD, spin = (hour - FIRST) * 15 * RAD - 1.0, pole = [0, Math.sin(tilt), Math.cos(tilt)], a = 23.4 * RAD, e1 = [1, 0, 0], e2 = [0, Math.cos(tilt), -Math.sin(tilt)];
  const along = pole.map((v, i) => v * Math.cos(a) + (e1[i] * Math.cos(spin) + e2[i] * Math.sin(spin)) * Math.sin(a)), side = (() => { const d = along[0], v = [1 - d * along[0], -d * along[1], -d * along[2]], l = Math.hypot(...v); return v.map((x) => x / l); })(), other = [along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2], along[0] * side[1] - along[1] * side[0]];
  const at = (u, r, w) => { const c = Math.cos(w + spin) * r, s = Math.sin(w + spin) * r; return [0, 1, 2].map((i) => along[i] * u + side[i] * c + other[i] * s); }, flat = ([x, y, z]) => { const k = 1 / (1 + z / 1500); return [x * k, -y * k, k]; };
  const line = (p, q, wide, colour) => { const [a, b] = [flat(p), flat(q)]; g.strokeStyle = colour; g.lineWidth = wide; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); };
  const dark = "#050507", edge = lit > .5 ? "#3a3b40" : "#17171c", rim = `rgba(${mix(255, 235, lit)},${mix(176, 230, lit)},${mix(112, 220, lit)},${mix(.55, .5, lit)})`;
  // Two lattice towers, each with a lamp in a pan on top.
  for (const s of [-1, 1]) {
    const rail = (side, k, z) => [s * (mix(134, 196, k) + side * mix(9, 25, k)), mix(16, -430, k), z * mix(16, 70, k)];
    for (const z of [1, -1]) { for (const side of [-1, 1]) { line(rail(side, 0, z), rail(side, 1, z), 8, dark); if (z < 0) line(rail(side, 0, z), rail(side, 1, z), 1.3, rim); } for (let i = 0; i < 11; i++) line(rail(i % 2 ? 1 : -1, i / 11, z), rail(i % 2 ? -1 : 1, (i + 1) / 11, z), 3.6, dark); }
    line([s * 60, 18, 0], [s * 156, 18, 0], 22, dark); line([s * 70, 28, -8], [s * 158, 28, -8], 1.3, rim); line([s * 138, 26, 0], [s * 138, 60, 0], 9, dark);
    const [x, y] = flat([s * 138, 60, 0]); g.fillStyle = dark; g.beginPath(); g.moveTo(x - 9, y + 3); g.quadraticCurveTo(x - 30, y - 1, x - 33, y - 15); g.lineTo(x + 33, y - 15); g.quadraticCurveTo(x + 30, y - 1, x + 9, y + 3); g.fill(); g.beginPath(); g.ellipse(x, y - 17, 15, 9, 0, Math.PI, 0); g.fill(); line([s * 138 - 31, 75, 0], [s * 138 + 31, 75, 0], 1.3, rim);
  }
  // The body, the far end first.
  const ends = [-1, 1].sort((p, q) => q * along[2] - p * along[2]);
  const ball = (s) => {
    const c = along.map((v) => v * s * 176), [cx, cy, k] = flat(c), R = 66 * k; g.fillStyle = dark; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    const shine = g.createRadialGradient(cx - R * .1, cy + R * .2, R * .55, cx, cy, R); shine.addColorStop(0, "rgba(0,0,0,0)"); shine.addColorStop(1, rim); g.fillStyle = shine; g.globalAlpha = .55; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.globalAlpha = 1;
    for (let i = 0; i < 16; i++) { const u = 1 - (i + .5) / 16 * 1.86, w = i * 2.39996, r = Math.sqrt(1 - u * u), n = at(u * s, r, w); if (n[2] > -.08) continue; const [x, y] = flat(c.map((v, j) => v + n[j] * 66)), f = -n[2]; g.save(); g.translate(x, y); g.rotate(Math.atan2(-n[1], n[0])); g.scale(Math.max(.12, f), 1); g.fillStyle = "#000"; g.beginPath(); g.arc(0, 0, 14 * k, 0, 7); g.fill(); g.strokeStyle = edge; g.lineWidth = 2; g.stroke(); g.fillStyle = `rgba(255,246,222,${mix(.75, .25, lit)})`; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); g.restore(); }
    const [tx, ty] = flat(along.map((v) => v * s * 262)); g.fillStyle = dark; g.beginPath(); g.arc(tx, ty, 21 * k, 0, 7); g.fill(); line(along.map((v) => v * s * 236), along.map((v) => v * s * 262), 12, dark); for (let i = 0; i < 7; i++) { const n = at(.1, 1, i * .9), q = flat(along.map((v, j) => v * s * 262 + n[j] * 18)); if (n[2] < 0) { g.fillStyle = edge; g.beginPath(); g.arc(q[0], q[1], 4, 0, 7); g.fill(); } }
  };
  const waist = (s) => { for (let i = 0; i < 12; i++) { const w = i / 12 * Math.PI * 2, n = i + 1; line(at(s * 34, 36, w), at(s * 122, 46, w), 5, dark); line(at(s * 34, 36, w), at(s * 122, 46, (n + .5) / 12 * Math.PI * 2), 3, edge); } for (const [u, r] of [[36, 37], [64, 42], [92, 44], [120, 47]]) for (let i = 0; i < 26; i++) line(at(s * u, r, i / 26 * 6.2832), at(s * u, r, (i + 1) / 26 * 6.2832), 5, i % 13 === 4 ? edge : dark); };
  ball(ends[0]); waist(ends[0]);
  { const [x, y] = flat([0, 0, 0]); g.fillStyle = dark; g.beginPath(); g.ellipse(x, y, 66, 50, -Math.atan2(along[1], along[0]), 0, 7); g.fill(); for (let i = 0; i < 6; i++) { const p = at((i % 2 ? 1 : -1) * 20, 58, i * 1.05), q = flat(p); g.fillStyle = dark; g.beginPath(); g.arc(q[0], q[1], 17, 0, 7); g.fill(); if (p[2] < 0) { g.strokeStyle = edge; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], 9, 0, 7); g.stroke(); g.fillStyle = `rgba(255,240,205,${mix(.6, .2, lit)})`; g.beginPath(); g.arc(q[0], q[1], 2.4, 0, 7); g.fill(); } } }
  waist(ends[1]); ball(ends[1]);
}

// ---- Light on the dome: stars, their ways, the lines, the lecturer's arrow ----
const layer = () => { const g = document.createElement("canvas").getContext("2d"); g.canvas.width = 1920; g.canvas.height = 1080; return g; }, light = layer(), front = layer();
const TINT = { o: [255, 214, 170], b: [205, 224, 255] }, WHITE = [255, 246, 230];
const glows = {}; for (const k of ["o", "b", "w"]) { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), [r, gr, b] = TINT[k] ?? WHITE, f = g.createRadialGradient(64, 64, 0, 64, 64, 64); f.addColorStop(0, `rgba(${r},${gr},${b},.55)`); f.addColorStop(.18, `rgba(${r},${gr},${b},.17)`); f.addColorStop(.5, `rgba(${r},${gr},${b},.035)`); f.addColorStop(1, `rgba(${r},${gr},${b},0)`); g.fillStyle = f; g.fillRect(0, 0, 128, 128); glows[k] = c; }
const ARROW = [[4.6, "Polaris"], [8.6, "Polaris"], [12.6, "Caph"], [15.4, "Segin"], [16.8, "Segin"]];
function sky(t, hour, [cx, cy, s], out) {
  const g = light, X = (x) => 960 + (x - cx) * s, Y = (y) => 540 + (y - cy) * s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, 1920, 1080); g.globalCompositeOperation = "lighter";
  const zoom = (s / WIDE[2]) ** .42, dusk = (mag) => soft((t - 1.4 - Math.max(0, mag) * .62) / 1.6) * out;
  // The way each star has come: a piece of a circle that is drawn on and then runs out behind it.
  const since = soft((t - NIGHT[1] - .2) / 2.2), start = mix(FIRST, LAST, since);
  if (hour > FIRST && since < 1) for (const list of [STARS, DIM]) for (const st of list) {
    if (st.mag > 5.35) continue; const r = (90 - st.dec) * s, a = -turn(st.ra, start) - Math.PI / 2, b = -turn(st.ra, hour) - Math.PI / 2; const [cr, cg, cb] = TINT[st.ink] ?? WHITE;
    g.strokeStyle = `rgba(${cr},${cg},${cb},${clamp(.62 - (st.mag - 1) * .115, .07, .62)})`; g.lineWidth = clamp(2.5 - st.mag * .36, .8, 2.4); g.beginPath(); g.arc(X(0), Y(0), r, a, b, true); g.stroke();
  }
  for (const list of [DIM, STARS]) list.forEach((st, i) => {
    const [px, py] = point(st.dec, turn(st.ra, hour)), x = X(px), y = Y(py); if (x < -40 || y < -40 || x > 1960 || y > 1120) return;
    const n = FIVE.indexOf(st.name), hit = n >= 0 ? Math.exp(-Math.max(0, t - HITS[n]) / .5) * (t >= HITS[n] ? 1 : 0) : 0, flick = .92 + .08 * Math.sin(t * (2 + hash(i, 7) * 3) + i), v = dusk(st.mag) * flick; if (v < .01) return;
    const r = Math.max(.75, 3.7 * 10 ** (-.105 * st.mag)) * zoom * (1 + hit * .8), [cr, cg, cb] = TINT[st.ink] ?? WHITE;
    if (st.mag < 4.2) { const R = r * (7 + hit * 7); g.globalAlpha = v * .8; g.drawImage(glows[st.ink ?? "w"], x - R, y - R, 2 * R, 2 * R); }
    g.globalAlpha = v * (st.mag > 4.1 ? clamp(1.1 - (st.mag - 4.1) * .36, .22, 1) : 1); g.fillStyle = `rgb(${cr},${cg},${cb})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1;
  });
  // The letter: a line from star to star that stops short of each.
  const p = five.map((st) => point(st.dec, turn(st.ra, hour))).map(([x, y]) => [X(x), Y(y)]), gap = clamp(s * .55, 7, 26);
  g.strokeStyle = `rgba(255,232,190,${.92 * out})`; g.lineCap = "round"; g.lineWidth = clamp(s * .07, 1.5, 5);
  for (let i = 0; i < 4; i++) { const v = soft((t - mix(LINES[0], LINES[1], i / 4)) / .32); if (v <= 0) continue; const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = gap + (l - 2 * gap) * v; g.beginPath(); g.moveTo(a[0] + u[0] * gap, a[1] + u[1] * gap); g.lineTo(a[0] + u[0] * e, a[1] + u[1] * e); g.stroke(); }
  // The arrow is a little lamp in somebody's hand.
  const seen = soft((t - 4.4) / .3) * soft((17.0 - t) / .3); if (seen > 0) {
    const named = (n) => { const st = STARS.find((q) => q.name === n), [x, y] = point(st.dec, turn(st.ra, hour)); return [X(x), Y(y)]; }, pole = named("Polaris"); let at;
    if (t < 8.6) { const f = soft((t - 4.4) / .7); at = [pole[0] + 260 * (1 - f), pole[1] + 170 * (1 - f)]; } else if (t < 11.6) { const w = slow((t - 8.5) / 2.9) * Math.PI * 2, r = 205 * soft((t - 8.5) / .5) * soft((11.7 - t) / .7); at = [pole[0] - Math.sin(w) * r, pole[1] - Math.cos(w) * r + 0]; }
    else { const w = clamp((t - 13.2) / .45, 0, 4), i = Math.min(3, Math.floor(w)), f = soft((w - i) * 1.5), q = [mix(p[i][0], p[i + 1][0], f), mix(p[i][1], p[i + 1][1], f)], f0 = soft((t - 11.6) / 1.5); at = [mix(pole[0], q[0], f0), mix(pole[1], q[1], f0)]; }
    const x = at[0] + 16 + Math.sin(t * 5.1) * 2.6 + Math.sin(t * 8.7) * 1.2, y = at[1] + 18 + Math.cos(t * 4.3) * 2.4; g.save(); g.translate(x, y); g.rotate(-.72); g.scale(1.15, 1.15); g.globalAlpha = seen; g.filter = "blur(1.1px)"; g.fillStyle = "rgb(255,196,104)"; g.beginPath(); [[0, 0], [15, 24], [5, 21], [5, 58], [-5, 58], [-5, 21], [-15, 24]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b)); g.closePath(); g.fill(); g.filter = "none"; g.restore();
  }
}
// Card, windows, and whoever is at home. The canvas keeps what covers in alpha.
function skyline(t, [cx, cy, s], house) {
  const g = front; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); g.setTransform(s, 0, 0, s, 960 - cx * s, 540 - cy * s);
  g.fillStyle = "#040406"; g.beginPath(); outline.forEach(([az, up], i) => { const [x, y] = ground(az, up); g[i ? "lineTo" : "moveTo"](x, y); }); g.lineTo(200, 140); g.lineTo(-200, 140); g.closePath(); g.fill();
  // At night the houses are one black shape; close to, a little less black than the ground.
  if (s > 14) { g.globalAlpha = soft((s - 14) / 20); for (const [i, h] of HOUSES.entries()) if (Math.abs(h.az - 16) < 45) { g.fillStyle = ["#0a0a10", "#0d0d14", "#08080c"][i % 3]; quad(g, h.az, 0, h.wide - .03, h.tall); } g.globalAlpha = 1; }
  for (const w of WINDOWS) if (!w.clear && true) {
    const v = soft((t - w.on) / .12) * (1 - .92 * house); if (v < .02) { if (s > 20 && Math.abs(w.az - 16) < 36) { g.fillStyle = "#14141c"; quad(g, w.az, w.up, w.wide, w.tall); } continue; }
    g.globalAlpha = v; g.fillStyle = ["#ffcf7a", "#ffbf63", "#ffe0a2", "#f7b45e"][Math.floor(w.seed * 4)]; quad(g, w.az, w.up, w.wide, w.tall); if (s > 20) { g.fillStyle = "rgba(60,30,8,.55)"; quad(g, w.az + w.wide * .47, w.up, w.wide * .07, w.tall); if (w.seed > .55) { g.fillStyle = "rgba(255,240,205,.8)"; quad(g, w.az, w.up + w.tall * .62, w.wide, w.tall * .38); } } g.globalAlpha = 1;
  }
  const v = soft((t - 1.2) / .4) * (1 - .92 * house); g.globalAlpha = v; g.fillStyle = "#ffd183"; quad(g, HOME.az, HOME.up, .52, .62); g.globalAlpha = 1;
  { const body = (az, tall) => { const [x, y] = ground(az, HOME.up); g.fillStyle = "#1a0f09"; g.beginPath(); g.ellipse(x, y - tall, .062, .075, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - .125, y); g.quadraticCurveTo(x - .12, y - tall + .09, x, y - tall + .07); g.quadraticCurveTo(x + .12, y - tall + .09, x + .125, y); g.closePath(); g.fill(); };
    const came = soft((t - 47.2) / .8); body(HOME.az + mix(.27, .17, came), .40); if (came > 0) { g.save(); const [x, y] = ground(HOME.az, HOME.up); g.beginPath(); g.rect(x, y - .62, .52, .62); g.clip(); body(HOME.az + mix(.75, .36, came), .36); g.restore(); } }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

const picture = stage.shader(document.getElementById("dome"), `
    uniform sampler2D light, front, machine;
    uniform vec3 cam; uniform float t, seed, hour, dusk, house, blurred, fade, star;
    const float R = .01745329;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return s; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    void main() {
      vec2 px = at * vec2(1920, 1080), p = cam.xy + (px - vec2(960, 540)) / cam.z;
      // From the flat disc back to a direction: how far round from the pole, then how high over the ground.
      float r = length(p) * R, H = atan(-p.x, -p.y), dec = 1.5707963 - r, lat = ${LATITUDE}. * R;
      float sh = sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H), up = asin(clamp(sh, -1., 1.)) / R, az = atan(-cos(dec) * sin(H), (sin(dec) - sh * sin(lat)) / cos(lat)) / R;
      // The sky: black, a glow over the roofs, and the Milky Way going round with the stars.
      float low = exp(-max(up, 0.) / 7.), mid = exp(-max(up, 0.) / 24.);
      vec3 c = vec3(.0026, .0042, .0105) + vec3(.012, .019, .046) * mid * (.30 + dusk) + vec3(.30, .125, .038) * low * (.07 + dusk * 1.3) + vec3(.10, .035, .02) * mid * dusk;
      float ra = star - H / 0.2617994, ga = (ra - 12.857) * .2617994, sb = sin(dec) * sin(27.13 * R) + cos(dec) * cos(27.13 * R) * cos(ga), b = asin(clamp(sb, -1., 1.)) / R;
      vec2 q = (90. - dec / R) * vec2(cos(ra * .2617994), sin(ra * .2617994)); float cloud = fbm(q * .13 + 40.), dust = smoothstep(.42, .66, fbm(q * .10 + 70.)) * exp(-b * b / 60.);
      float way = exp(-b * b / 150.) * (.35 + 1.1 * cloud) * (1. - .72 * dust); c += vec3(.0135, .0150, .0235) * way * (1. - dusk) * smoothstep(-2., 16., up);
      c += pow(texture(light, at).rgb, vec3(1.7)) * 1.5 * mix(.25, 1., smoothstep(1., 9., up));
      // The dome is a white ceiling after all: panels, seams, and a cornice behind the roofs.
      float ring = abs(fract(up / 11.25) - .5) * 11.25, rib = abs(fract(az / 15. + .5 * step(.5, fract(up / 22.5))) - .5) * 15. * cos(up * R);
      float seam = smoothstep(.16 , .0, 5.625 - ring) * .10 + smoothstep(.16, .0, 7.5 * cos(up * R) - rib) * .10, holes = smoothstep(.62, .8, noise(vec2(az * cos(up * R), up) * 11.)) * .03;
      vec3 plain = vec3(.64, .60, .52) * (.62 + .30 * exp(-up / 30.) + .10 * sin(az * R + 1.)) * (1. - seam - holes) * (.97 + .06 * fbm(vec2(az, up) * .08)); c = mix(c * (1. - seam * .5), plain, house);
      // Its shadow falls on the ceiling when the lights go up.
      float shadow = 0.; for (int i = 0; i < 10; i++) { float a = float(i) * 2.4; shadow += textureLod(machine, (at - vec2(.565, .30)) / 1.75 + vec2(.5) + vec2(.255, .12) + vec2(cos(a), sin(a)) * sqrt(float(i) / 10.) * vec2(.012, .021), 2.).a * .1; } c *= 1. - shadow * house * .34 * smoothstep(3., 1., blurred / 1.2);
      vec4 f = texture(front, at); vec3 fc = lin(f.rgb / max(f.a, .001)); vec3 glow = lin(textureLod(front, at, 3.5).rgb) * .55 + lin(textureLod(front, at, 5.5).rgb) * .7; c = mix(c, fc * (fc.r > .2 ? 1.25 : 1.), f.a) + glow * (1. - house) * .8;
      vec4 m = vec4(0); if (blurred < 40.) { for (int i = 0; i < 12; i++) { float a = float(i) * 2.4 + hash(px) * 6.; m += texture(machine, at + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 12.) * blurred / vec2(1920, 1080)); } m /= 12.; }
      c = mix(c, lin(m.rgb / max(m.a, .001)) * 1.2, m.a);
      c *= 1. - .42 * pow(length((at - .5) * vec2(1.1, 1.)), 2.) * 1.5; c *= fade;
      float grain = hash(px + seed * 1.3) + hash(px * .7 + seed * 2.1) - 1.; c = pow(max(c, 0.), vec3(1. / 2.2)); c += grain * (.012 + .030 * c * (1. - c)); colour = vec4(c, 1);
    }`);

const says = document.getElementById("says");
stage.draw((time) => {
  const f = Math.round(time * 24), t = f / 24 + 1e-4, hour = clock(t), cam = camera(t), house = soft((t - 50.9) / 2.4), dusk = 1.0 * (1 - soft((t - .8) / 6.5));
  sky(t, hour, cam, 1 - soft((t - 50.7) / 1.4)); skyline(t, cam, house); const away = (cam[2] / WIDE[2]) ** 1.15; machine(hour, house, away);
  picture({ light: light.canvas, front: front.canvas, machine: near.canvas, cam, t, seed: f % 991, hour, dusk, house, blurred: mix(2.6, 1.2, house) * away, star: STAR_TIME + (hour - FIRST) * 1.00274, fade: soft(t / 1.2) * soft((END - t) / .9) });
  const line = SAYS.find(([a, b]) => t >= a && t < b), over = HOURS.find(([h]) => hour >= h && hour < h + 1.1);
  says.textContent = line?.[2] ?? (t > NIGHT[0] && t < NIGHT[1] && over ? over[1] : ""); says.style.color = house > .5 && cam[2] > 99 ? "#1b1814" : "";
});
