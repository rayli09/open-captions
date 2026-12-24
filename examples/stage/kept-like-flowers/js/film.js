// WHAT IT SAYS, and WHEN, in seconds.
const SAYS = { title: ["Posy keeps what", "you pick on the web."], press: ["Pressing takes", "three weeks.", "There."], years: "Some years later.", cover: ["Found while", "looking for", "something else."], note: ["Page gone since 2019.", "Flower fine."] };
const PICK = 1.95, POP = 2.55, FLY = 2.9, LAID = 4.45, BLOT = 4.6, DOWN = 5.1, THERE = 6.05, OFF = 6.75, TURN = [10.3, 15.0, 17.8], CLOSE = 20.1, SPIN = 21.3, YEARS = 22.4, OPEN = 24.15, SLIP = 24.4, LANDS = 26.2, WRITE = 28.3, FINE = 29.65;
const W = 1080, H = 1920, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const ease = (x) => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10)), run = (t, a, b) => ease((t - a) / (b - a));
const dice = (n) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const FACE = "Cochin";

// ---- PAPER AND PENCIL ----
// A plate is drawn twice at once: `T`, what light is left after it has gone through (white is nothing, everything multiplies,
// so petals darken each other), and `U`, how high it stands.
function plate(w, h, k, draw) {
  const make = (c, mode) => { const v = new OffscreenCanvas(Math.round(w * k), Math.round(h * k)), g = v.getContext("2d", { willReadFrequently: true }); g.fillStyle = c; g.fillRect(0, 0, v.width, v.height); g.scale(k, k); g.globalCompositeOperation = mode; g.lineCap = g.lineJoin = "round"; g.textRendering = "geometricPrecision"; return g; };
  const T = make("#fff", "multiply"), U = make("#000", "lighten"); draw(T, U);
  const a = T.getImageData(0, 0, T.canvas.width, T.canvas.height), b = U.getImageData(0, 0, T.canvas.width, T.canvas.height); for (let i = 3; i < a.data.length; i += 4) a.data[i] = b.data[i - 3];
  return a;
}
const high = (v) => { const n = Math.round(clamp(v) * 255); return `rgb(${n},${n},${n})`; };
const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.round(clamp(v, 0, 255))).join()},${a})`, blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const trace = (g, p, shut) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); if (shut) g.closePath(); };
const wobble = (seed) => { const r = dice(seed), a = Array.from({ length: 5 }, (_, i) => [(i + 1) * (2.1 + r()), r() * TAU, 1 / (i + 1.4)]); return (x) => a.reduce((s, [f, p, h]) => s + Math.sin(x * f + p) * h, 0) * .5; };
// A smooth line through points.
const through = (p, step = 4) => {
  if (p.length < 3) { const n = Math.max(2, Math.ceil(Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]) / step)); return Array.from({ length: n + 1 }, (_, i) => [mix(p[0][0], p[1][0], i / n), mix(p[0][1], p[1][1], i / n)]); }
  const out = [], q = [p[0].map((v, i) => 2 * v - p[1][i]), ...p, p.at(-1).map((v, i) => 2 * v - p.at(-2)[i])], d = (a, b) => Math.max(1e-3, Math.hypot(a[0] - b[0], a[1] - b[1]) ** .5);
  for (let i = 1; i < q.length - 2; i++) {
    const [a, b, c, e] = q.slice(i - 1, i + 3), t1 = d(a, b), t2 = t1 + d(b, c), t3 = t2 + d(c, e), n = Math.max(2, Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) / step)), l = (A, B, ta, tb, t) => [0, 1].map((k) => (A[k] * (tb - t) + B[k] * (t - ta)) / (tb - ta));
    for (let j = 0; j < n; j++) { const t = t1 + (t2 - t1) * j / n, A1 = l(a, b, 0, t1, t), A2 = l(b, c, t1, t2, t), A3 = l(c, e, t2, t3, t); out.push(l(l(A1, A2, 0, t2, t), l(A2, A3, t1, t3, t), t1, t2, t)); }
  }
  out.push(p.at(-1)); return out;
};
const lengths = (p) => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return d; };
// Where a line is after `s`, and which way it goes there.
const along = (p, d, s) => { let i = 0, j = d.length - 1; s = clamp(s, 0, d[j]); while (j - i > 1) { const m = (i + j) >> 1; d[m] <= s ? i = m : j = m; } const f = (s - d[i]) / Math.max(1e-6, d[j] - d[i]); return [mix(p[i][0], p[j][0], f), mix(p[i][1], p[j][1], f), Math.atan2(p[j][1] - p[i][1], p[j][0] - p[i][0])]; };
// The outline of a line that has a width everywhere.
const swath = (p, wide) => { const l = [], r = []; p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide(i / (p.length - 1)) / 2, x = -(b[1] - a[1]) / n * w, y = (b[0] - a[0]) / n * w; l.push([q[0] + x, q[1] + y]); r.push([q[0] - x, q[1] - y]); }); return [...l, ...r.reverse()]; };

// ---- WRITING: the joined-up alphabet of `spinning-a-yarn`, one line per letter, x-height 1; here with a nib. ----
const HAND = {
  a: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,0 .78,.3 .88,.95 .87,.4 1,.04 1.3,.15", b: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.4 .4,0 .74,.2 .78,.65 .55,.92 .75,.8 1.1,.85",
  c: ".12,.5 .42,.98 .74,.8 .42,1 .1,.5 .22,.08 .52,0 .95,.15", d: ".12,.5 .42,.98 .8,.75 .42,1 .1,.5 .2,.08 .5,0 .78,.35 .9,1.4 .92,2.05 .9,1.2 .88,.35 1.02,.03 1.3,.15",
  e: ".35,.35 .66,.72 .45,1 .15,.65 .18,.2 .48,0 .95,.15", f: ".3,.75 .5,1.6 .38,2.08 .22,1.7 .2,.5 .2,-.6 .3,-.98 .45,-.6 .4,-.1 .3,.1 .55,.1 .85,.15",
  g: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,.02 .78,.35 .88,.95 .86,-.4 .66,-.95 .42,-.75 .6,-.3 1.25,.15", h: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.02 .2,.5 .5,.95 .74,.75 .76,.3 .88,.03 1.2,.15",
  i: ".28,.55 .4,1 .38,.4 .5,.03 .85,.15 *.42,1.52", j: ".28,.55 .42,1 .42,-.4 .25,-.95 0,-.75 .2,-.3 .85,.15 *.44,1.52",
  k: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.02 .22,.55 .55,.95 .72,.75 .52,.5 .3,.46 .55,.4 .7,.06 1.05,.15", l: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .18,.3 .35,.02 .75,.15",
  m: ".16,.7 .24,.95 .26,.02 .3,.55 .55,.96 .7,.7 .7,.02 .75,.55 1,.96 1.15,.7 1.16,.25 1.28,.03 1.6,.15", n: ".16,.7 .24,.95 .26,.02 .3,.55 .58,.96 .75,.7 .76,.25 .88,.03 1.2,.15",
  o: ".12,.5 .42,.98 .42,1 .1,.5 .2,.08 .5,0 .82,.3 .8,.75 .5,.98 .75,.8 1.1,.88", p: ".18,.7 .28,1 .28,-.3 .28,-.95 .28,.3 .45,.9 .75,.9 .86,.5 .66,.05 .42,.1 .75,.02 1.15,.15",
  q: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,.02 .78,.35 .88,.95 .86,-.4 .98,-.95 1.15,-.6 1,-.1 1.35,.15", r: ".16,.7 .22,.95 .25,.02 .28,.5 .5,.93 .74,.9 .95,.82",
  s: ".3,.72 .5,1.05 .55,.7 .72,.3 .55,.02 .22,.08 .5,.02 1,.15", t: ".25,.6 .4,1.65 .4,.5 .5,.04 .85,.15 /.1,1.08 .74,1.12",
  u: ".2,.6 .3,1 .28,.4 .42,.03 .7,.2 .86,1 .85,.4 .98,.03 1.3,.15", v: ".06,.85 .12,1.02 .32,.5 .50,.0 .74,.5 .94,1 1.24,.86",
  w: ".2,.7 .28,1 .26,.4 .42,.02 .66,.25 .74,.9 .74,.4 .9,.02 1.15,.3 1.2,.92 1.5,.85", x: ".2,.8 .3,.97 .5,.5 .7,.03 1.05,.15 /.72,.97 .18,.02",
  y: ".2,.6 .3,1 .28,.4 .44,.03 .7,.2 .86,1 .85,-.4 .66,-.95 .42,-.75 .6,-.3 1.2,.15", z: ".18,.85 .35,.97 .68,.92 .4,.45 .15,.04 .45,.1 .95,.12",
  A: ".12,.05 .35,.7 .8,2 1,1.2 1.15,.05 1.5,.12 /.4,.72 1.08,.72", C: "x .98,1.7 .55,2.02 .12,1 .42,.05 .85,.05 1.25,.15", F: "x .25,0 .25,1.96 1.02,1.98 x /.25,1.05 .82,1.05 >1.0", I: "x .32,0 .32,1.98 x /.06,1.98 .58,1.98 /.06,.02 .58,.02 >.8", M: ".15,.02 .3,2 .75,.6 1.2,2 1.35,.3 1.5,.03 1.75,.12",
  é: ".35,.35 .66,.72 .45,1 .15,.65 .18,.2 .48,0 .95,.15 /.42,1.35 .72,1.72", J: "x .75,2 .75,.4 .45,0 .1,.3 x >1",
  N: ".2,.02 .22,2 1,.05 1.02,2 x >1.3", P: "x .25,0 .25,2 .88,1.9 .92,1.2 .28,.95 x >1.02", S: "x .95,1.7 .55,2.02 .2,1.6 .55,1.05 .92,.55 .5,0 .1,.3 x >1.15", T: "x .56,1.96 .55,.3 .7,.03 1,.12 /.05,1.96 1.1,1.98", W: "x .1,2 .45,.02 .8,1.6 1.15,.02 1.5,2 x >1.6",
  0: "x .5,1.9 .1,1 .5,0 .9,1 .5,1.9 x >1.15", 1: "x .1,1.5 .45,1.9 .45,0 x >.8", 2: "x .1,1.5 .5,1.9 .85,1.4 .1,.02 .95,.02 x >1.15", 3: "x .1,1.75 .5,1.9 .8,1.5 .4,1.05 .85,.5 .45,0 .05,.2 x >1.1", 4: "x .65,1.9 .08,.65 .95,.65 x /.7,1.1 .7,-.05 >1.15",
  5: "x .85,1.9 .22,1.9 .15,1.1 .6,1.15 .85,.6 .5,0 .08,.15 x >1.1", 6: "x .8,1.85 .25,1.1 .15,.4 .5,0 .85,.45 .5,.95 .18,.55 x >1.1", 7: "x .08,1.88 .9,1.88 .35,0 x >1.05", 8: "x .5,1 .15,1.45 .5,1.9 .85,1.45 .5,1 .1,.5 .5,0 .9,.5 .5,1 x >1.1", 9: "x .85,1.3 .5,.95 .15,1.4 .5,1.9 .85,1.4 .7,0 x >1.1",
  ".": "x *.2,.04 >.5", ",": "x /.26,.08 .14,-.32 >.5", "’": "x /.14,2.02 .06,1.62 >.3", "-": "x /.12,.6 .55,.6 >.7", ":": "x *.2,.04 *.2,.8 >.5",
};
const SIGN = Object.fromEntries(Object.entries(HAND).map(([key, code]) => {
  const parts = code.split(/ (?=[/*>])|(?<=^x) (?=[/*>])/), wide = parts.find((p) => p[0] === ">"), point = (p) => p.split(",").map(Number);
  let main = parts[0].split(" "); const fresh = main[0] === "x", ends = main.at(-1) === "x"; main = main.filter((p) => /\d/.test(p) && !/^[/*>]/.test(p)).map(point);
  return [key, { main, fresh, ends: ends || !main.length, wide: wide ? +wide.slice(1) : main.at(-1)[0], extra: parts.filter((p) => /^[/*]/.test(p)).map((p) => ({ knot: p[0] === "*", at: p.slice(1).split(" ").map(point) })) }];
}));
// Text as lines, in the order in which a pen draws them. `join` carries the line on across the spaces between words.
function script(text, x, y, size, { lean = .16, seed = 1, join = 0, space = .62, wild = .035 } = {}) {
  const r = dice(seed * 77 + 5), out = [], dots = []; let at = 0, now = null; const done = () => { if (now?.length > 1) out.push(through(now, Math.max(1, size * .06))); now = null; };
  for (const c of text) {
    if (c === " ") { if (!join) { done(); } at += space; continue; }
    const s = SIGN[c], up = (r() - .5) * wild * 2, z = 1 + (r() - .5) * wild * 2.4, to = ([a, b]) => [x + (at + a * z + (b * z + up) * lean) * size, y - (b * z + up) * size]; if (s.fresh) done();
    if (s.main.length) { const pts = s.main.map(to); now = now ? [...now.slice(0, -1), ...pts] : pts; } if (s.ends) done();
    for (const e of s.extra) dots.push(e.knot ? { dot: to(e.at[0]) } : through(e.at.map(to), 2)); at += s.wide * z;
    if (!s.main.length || c === c.toUpperCase()) out.push(...dots.splice(0));
  }
  done(); out.push(...dots); out.wide = at * size; return out;
}
// A nib: heavy on the way down, light on the way up. `till` is how much of it has been written.
function pen(g, lines, wide, till = 1) {
  const all = lines.reduce((s, l) => s + (l.dot ? 8 : lengths(l).at(-1)), 0); let left = all * till; const keep = g.lineWidth, mode = g.globalCompositeOperation; g.globalCompositeOperation = "source-over"; // or it would darken where it meets itself
  for (const l of lines) {
    if (left <= 0) break;
    if (l.dot) { g.beginPath(); g.arc(l.dot[0], l.dot[1], wide * .72, 0, TAU); const f = g.fillStyle; g.fillStyle = g.strokeStyle; g.fill(); g.fillStyle = f; left -= 8; continue; }
    for (let i = 1; i < l.length && left > 0; i++) { const dx = l[i][0] - l[i - 1][0], dy = l[i][1] - l[i - 1][1], n = Math.hypot(dx, dy); g.lineWidth = wide * (.62 + .62 * clamp(dy / (n + 1e-6))); g.beginPath(); g.moveTo(l[i - 1][0], l[i - 1][1]); g.lineTo(l[i][0], l[i][1]); g.stroke(); left -= n; }
  }
  g.lineWidth = keep; g.globalCompositeOperation = mode;
}
// ---- PLANTS ----
// All flat things that grow are one kind of patch: u runs from the foot to the tip, v from one edge to the other (-1 to 1).
function patch({ x, y, a, L, w, bend = 0, curl = 0, rough = .05, seed = 1 }) {
  const e = [wobble(seed), wobble(seed + 50)], N = 60, mid = [[x, y]], way = []; let s = wobble(seed + 9);
  for (let i = 0; i <= N; i++) { const u = i / N, d = a + bend * (u - .3) + curl * (u * u) + s(u * 2) * .06; way.push(d); if (i < N) { const [p, q] = mid[i]; mid.push([p + Math.cos(d) * L / N, q + Math.sin(d) * L / N]); } }
  const at = (u, v) => { const k = clamp(u) * N, i = Math.min(N - 1, Math.floor(k)), f = k - i, d = mix(way[i], way[i + 1], f), n = w(clamp(u)) * v * (1 + rough * e[v < 0 ? 0 : 1](u * 5) * Math.abs(v)), over = u > 1 ? (u - 1) * L : 0; return [mix(mid[i][0], mid[i + 1][0], f) - Math.sin(d) * n + Math.cos(d) * over, mix(mid[i][1], mid[i + 1][1], f) + Math.cos(d) * n + Math.sin(d) * over]; };
  const rim = (n = 90, far = () => 1) => { const p = []; for (let i = 0; i <= n; i++) p.push(at(i / n * far(-1), -1)); for (let i = n; i >= 0; i--) p.push(at(i / n * far(1), 1)); return p; };
  return { at, rim, L, w, way: (u) => way[Math.round(clamp(u) * N)], a, seed };
}
// Words that follow a patch from u0 on. On a patch that points left they start at the tip, so that nobody has to turn his head.
function words(g, p, text, u0, size, { v0 = 0, weight = "", font = FACE, track = 0, mid = 0 } = {}) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = "center"; g.textBaseline = "alphabetic"; const back = Math.cos(p.way(.5)) < 0, W_ = [...text].map((c) => g.measureText(c).width + track * size), all = W_.reduce((a, b) => a + b, 0) / p.L; let u = mid ? (back ? u0 + all / 2 : u0 - all / 2) : back ? u0 + all : u0;
  [...text].forEach((c, i) => { const step = W_[i] / p.L * (back ? -1 : 1), q = p.at(u + step / 2, 0), d = p.way(u + step / 2) + (back ? Math.PI : 0); g.save(); g.translate(...q); g.rotate(d); g.translate(0, size * .31 + v0); g.fillText(c, -track * size / 2, 0); g.restore(); u += step; }); return all;
}
const clipped = (gs, p, fn) => { for (const g of gs) { g.save(); trace(g, p, 1); g.clip(); } fn(); for (const g of gs) g.restore(); };
const soft = (g, px, fn) => { g.save(); g.filter = `blur(${px * g.getTransform().a}px)`; fn(); g.restore(); };

// A petal: silk of some hundred strips, each with its own shade, veins that fork, creases from the press, a rim that dried first.
function petal(T, U, o) {
  const p = patch(o), r = dice(o.seed * 31 + 7), n = o.strips ?? 110, tip = (v) => 1 + (o.teeth ? .03 * Math.cos(v * o.teeth * Math.PI) - .07 * v * v : 0) + .014 * Math.sin(v * 7 + o.seed) + .006 * Math.sin(v * 16 + o.seed * 2), rim = [];
  for (let i = 0; i <= 80; i++) rim.push(p.at(i / 80 * .94, -1)); for (let i = 0; i <= 50; i++) { const v = -1 + i / 25, k = Math.sqrt(Math.max(0, 1 - v * v * .96)); rim.push(p.at(mix(.94, tip(v), k), v * mix(1, .97, k))); } for (let i = 80; i >= 0; i--) rim.push(p.at(i / 80 * .94, 1));
  const [foot, body, end] = o.colour, lay = (g, k) => { const a = p.at(0, 0), b = p.at(1, 0), q = g.createLinearGradient(...a, ...b); q.addColorStop(0, rgb(foot, k)); q.addColorStop(.32, rgb(blend(foot, body, .8), k)); q.addColorStop(.7, rgb(body, k)); q.addColorStop(1, rgb(end, k)); return q; };
  clipped([T], rim, () => {
    if (o.cover) { T.globalCompositeOperation = "source-over"; T.fillStyle = `rgba(255,255,255,${o.cover})`; T.fill(); T.globalCompositeOperation = "multiply"; }
    T.fillStyle = lay(T, 1); T.fill(); 
    for (let i = 0; i < n; i++) { const v = (i + r()) / n * 2 - 1, c = blend(body, r() < .5 ? end : [255, 255, 255], r() * .5), a = .05 + r() * .16; T.strokeStyle = rgb(c, a); T.lineWidth = p.w(.6) * 2 / n * (1 + 2.4 * r()); trace(T, Array.from({ length: 22 }, (_, k) => p.at(k / 20, v * (.86 + .14 * k / 20) + .012 * Math.sin(k * .5 + i)))); T.stroke(); }
    if (o.picture) o.picture(T, p);
    // Pale windows, where the light comes through.
    T.globalCompositeOperation = "screen"; soft(T, p.L * .03, () => { for (let i = 0; i < 5; i++) { const v = r() * 1.7 - .85, u = .3 + r() * .6; T.strokeStyle = rgb([255, 250, 245], .10 + .14 * r()); T.lineWidth = p.L * (.02 + .05 * r()); trace(T, [p.at(u - .2, v * .8), p.at(u, v), p.at(u + .14, v * 1.05)]); T.stroke(); } }); T.globalCompositeOperation = "multiply";
    // Veins: they leave the foot together, fork, and get thinner.
    const vein = (v, u0, u1, w, a) => { const c = blend(o.vein ?? body, [40, 20, 60], .25), f = r() * 9; for (let k = 0; k < 14; k++) { const m = (q) => p.at(mix(u0, u1, q), v * mix(.72, 1, mix(u0, u1, q)) + .012 * Math.sin(q * 7 + f)); T.strokeStyle = rgb(c, a * (1 - k / 17)); T.lineWidth = w * (1 - k / 20); trace(T, [m(k / 14), m((k + .5) / 14), m((k + 1) / 14)]); T.stroke(); } };
    const many = o.veins ?? 13; for (let i = 0; i < many; i++) { const v = (i + .5 + (r() - .5) * .5) / many * 1.9 - .95, a = (o.dry ? .5 : .3) * (.6 + r() * .5); vein(v, .02, .97, p.L * .0042, a); vein(v + .5 / many, .3 + r() * .2, .95, p.L * .0028, a * .8); vein(v - .5 / many, .42 + r() * .25, .97, p.L * .0022, a * .7); for (let j = 0; j < 3; j++) vein(v + (r() - .5) * 1.4 / many, .6 + r() * .2, .985, p.L * .0014, a * .6); }
    // Crumpled like silk paper, as poppies come out of the bud: soft ridges across, each with a light and a dark side.
    if (o.crumple) for (const [mode, c, off] of [["multiply", [150, 96, 150], 0], ["screen", [255, 236, 244], .013]]) { const q = dice(o.seed + 5); T.globalCompositeOperation = mode; soft(T, 1.6, () => { for (let i = 0; i < 90; i++) { const u = .22 + q() * .76, v = q() * 2 - 1, l = .03 + q() * .12, b = (q() - .5) * .12; T.strokeStyle = rgb(c, .05 + q() * .1); T.lineWidth = 1 + q() * 3; trace(T, through([p.at(u + off, v - l), p.at(u + b * .5 + off, v - l * .3), p.at(u - b * .3 + off, v + l * .4), p.at(u + b + off, v + l)], 5)); T.stroke(); } }); } T.globalCompositeOperation = "multiply";
    // Creases: where the press has folded it, two layers lie on each other.
    for (let i = 0; i < (o.creases ?? 4); i++) { const v = r() * 1.6 - .8, u = .2 + r() * .3, l = .3 + r() * .45, wv = .02 + r() * .06, s = r() * 9, q = []; for (let k = 0; k <= 12; k++) q.push(p.at(u + l * k / 12, v + .05 * Math.sin(k * .5 + s))); for (let k = 12; k >= 0; k--) q.push(p.at(u + l * k / 12, v + wv * Math.sin(k / 12 * Math.PI) + .05 * Math.sin(k * .5 + s))); trace(T, q, 1); T.fillStyle = rgb(blend(body, end, .4), .5); T.fill(); }
    if (o.dry) { soft(T, p.L * .012, () => { trace(T, rim, 1); T.strokeStyle = rgb(o.rust ?? [176, 140, 120], .5); T.lineWidth = p.L * .022; T.stroke(); for (let i = 0; i < 7; i++) { const q = p.at(r() < .6 ? .8 + r() * .2 : r(), r() * 2 - 1); T.fillStyle = rgb(o.rust ?? [176, 140, 120], .25 + r() * .3); T.beginPath(); T.ellipse(q[0], q[1], p.L * (.012 + r() * .035), p.L * (.008 + r() * .02), r() * 3, 0, TAU); T.fill(); } }); }
  });
  trace(T, rim, 1); T.strokeStyle = rgb(blend(end, [60, 40, 70], .3), .55); T.lineWidth = p.L * .0035; T.stroke();
  // Height: the sheet itself, then ripples, highest along the veins.
  const h = o.high ?? .07; clipped([U], rim, () => { U.fillStyle = high(h * .8); U.fill();
    // A fresh petal is a shallow dish: its middle stands up, its rim hangs. Dry, it only keeps the ribs.
    if (!o.dry) for (let i = 0; i < 7; i++) { const e = 1 - i / 7.5; U.save(); U.filter = `blur(${p.L * .035 * U.getTransform().a}px)`; U.fillStyle = high(h * (.8 + i * .34)); trace(U, Array.from({ length: 40 }, (_, k) => { const a = k / 40 * TAU; return p.at(.54 + Math.cos(a) * .44 * e, Math.sin(a) * .92 * e); }), 1); U.fill(); U.restore(); }
    soft(U, .7, () => { for (let i = 0; i < 26; i++) { const v = (i + r()) / 13 - 1, up = o.dry ? 1.05 + r() * .4 : (1 + 2 * Math.sqrt(Math.max(0, 1 - v * v))) * (1.0 + r() * .10); U.lineWidth = p.w(.6) * .035 * (.5 + r()); for (let k = 0; k < 24; k++) { const u = .06 + k / 24 * .9; U.strokeStyle = high(h * (o.dry ? up : mix(.8, up, Math.sin(Math.PI * clamp(u * 1.02)) ** .6))); trace(U, [0, .5, 1].map((m) => p.at(u + m * .9 / 24, v * (.75 + .25 * u)))); U.stroke(); } } });
    if (o.crumple) { const q = dice(o.seed + 5); U.save(); U.filter = `blur(${1.5 * U.getTransform().a}px)`; for (let i = 0; i < 150; i++) { const u = .2 + q() * .8, v = q() * 2 - 1, l = .04 + q() * .2, b = (q() - .5) * .2; U.strokeStyle = high(h * (1.5 + 2.2 * q())); U.lineWidth = 1.5 + q() * 5; trace(U, through([p.at(u, v - l), p.at(u + b * .5, v - l * .3), p.at(u - b * .3, v + l * .4), p.at(u + b, v + l)], 5)); U.stroke(); } U.restore(); } });
  for (const [u, v, s] of o.torn ?? []) { const c = p.at(u, v), q = dice(o.seed + 2), h = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, d = s * (.72 + .5 * q()); return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]; }); clipped([T, U], rim, () => { for (const g of [T, U]) g.globalCompositeOperation = "source-over"; trace(T, h, 1); T.strokeStyle = rgb(blend(end, [120, 90, 110], .5)); T.lineWidth = 2.4; T.stroke(); T.fillStyle = "#fff"; T.fill(); trace(U, h, 1); U.fillStyle = "#000"; U.fill(); }); }
  if (o.word) { T.save(); T.globalCompositeOperation = "source-over"; T.fillStyle = rgb(o.ink ?? [44, 26, 78]); words(T, p, o.word, .66, o.size ?? 40, { weight: "bold", mid: 1 }); T.restore(); }
  return p;
}

// A leaf: a midrib that turns into its word, side veins in arcs, rungs between them, and a net between the rungs.
function leaf(T, U, o) {
  const p = patch({ rough: .07, ...o }), r = dice(o.seed * 17 + 3), rim = p.rim(120), [body, edge, veinC] = o.colour, sides = o.sides ?? 8, dry = o.dry;
  if (o.teeth) { const n = rim.length; for (let i = 0; i < n; i++) { const k = i < n / 2 ? i / (n / 2) : (n - i) / (n / 2), c = p.at(clamp(k), 0), s = (((i < n / 2 ? i : n - i) * o.teeth / 121) % 1) * .10 * Math.sin(clamp(k) * Math.PI); rim[i] = [rim[i][0] + (rim[i][0] - c[0]) * s, rim[i][1] + (rim[i][1] - c[1]) * s]; } }
  const side = (i, s) => { const u0 = .06 + i / sides * .8, reach = Math.min(.985 - u0, .2 + .05 * (1 - i / sides)); return (k) => p.at(u0 + reach * (k * .62 + k * k * .38), s * k * .93); };
  clipped([T], rim, () => {
    T.fillStyle = rgb(body); T.fill(); 
    soft(T, p.L * .03, () => { for (let i = 0; i < 26; i++) { const q = p.at(r(), r() * 2 - 1); T.fillStyle = rgb(blend(edge, [r() * 255, 200, 140], .25), .12 + r() * .25); T.beginPath(); T.ellipse(q[0], q[1], p.L * (.03 + r() * .09), p.L * (.02 + r() * .05), r() * 3, 0, TAU); T.fill(); } if (dry) { trace(T, rim, 1); T.strokeStyle = rgb([168, 128, 74], .6); T.lineWidth = p.L * .045; T.stroke(); } });
    // Between two veins the leaf swells and is darker; along a vein it is pale.
    T.globalCompositeOperation = "screen"; soft(T, p.L * .009, () => { for (const s of [-1, 1]) for (let i = 0; i < sides; i++) { const f = side(i, s); T.strokeStyle = rgb(veinC, .34); T.lineWidth = p.L * .02; trace(T, Array.from({ length: 12 }, (_, k) => f(k / 11))); T.stroke(); } T.lineWidth = p.L * .03; trace(T, Array.from({ length: 20 }, (_, k) => p.at(k / 19, 0))); T.stroke(); });
    T.globalCompositeOperation = "source-over"; T.strokeStyle = rgb(veinC, .42);
    for (const s of [-1, 1]) for (let i = -1; i < sides; i++) {
      const f = i < 0 ? (k) => p.at(.01 + k * .12, s * k * .9) : side(i, s), g = i + 1 < sides ? side(i + 1, s) : (k) => p.at(mix(.9, .99, k), s * k * .6), rungs = 13; let last = null;
      for (let j = 1; j < rungs; j++) { const a = j / rungs + (r() - .5) * .04, A = f(a), B = g(clamp(a - .04 + (r() - .5) * .06)), n = [B[1] - A[1], A[0] - B[0]], line = through([A, [mix(A[0], B[0], .35) + n[0] * (r() - .4) * .16, mix(A[1], B[1], .35) + n[1] * (r() - .4) * .16], [mix(A[0], B[0], .7) + n[0] * (r() - .6) * .16, mix(A[1], B[1], .7) + n[1] * (r() - .6) * .16], B], 4);
        T.lineWidth = p.L * .0021; trace(T, line); T.stroke();
        if (last) { T.lineWidth = p.L * .0011; for (let m = 1; m < 9; m++) { const a = line[Math.floor(m / 9 * line.length)], b = last[Math.floor(clamp(m / 9 + (r() - .5) * .08) * (last.length - 1))], c = [mix(a[0], b[0], .5) + (r() - .5) * p.L * .012, mix(a[1], b[1], .5) + (r() - .5) * p.L * .012]; trace(T, [a, c, b]); T.stroke(); if (r() < .7) { const d = line[Math.floor(clamp((m + .6) / 9) * (line.length - 1))]; trace(T, [c, d]); T.stroke(); } } } last = line; }
    }
    T.strokeStyle = rgb(veinC, .9); for (const s of [-1, 1]) for (let i = 0; i < sides; i++) { const f = side(i, s); for (let k = 0; k < 10; k++) { T.lineWidth = p.L * .0068 * (1 - k / 12); trace(T, [f(k / 10), f((k + .5) / 10), f((k + 1) / 10)]); T.stroke(); } }
    if (dry) { T.globalCompositeOperation = "multiply"; for (let i = 0; i < 26; i++) { const q = p.at(r(), r() * 2 - 1), z = p.L * (.002 + .007 * r() ** 3); T.fillStyle = rgb([110, 74, 40], .35 + .4 * r()); T.beginPath(); T.ellipse(q[0], q[1], z, z * .8, 0, 0, TAU); T.fill(); } }
    for (const [u, v, s] of o.holes ?? []) { const q = p.at(u, v), h = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, d = s * (.7 + .5 * r()); return [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d * .8]; }); T.globalCompositeOperation = "source-over"; trace(T, h, 1); T.fillStyle = "#fff"; T.strokeStyle = rgb([122, 84, 44]); T.lineWidth = s * .28; T.stroke(); T.fill(); }
    T.globalCompositeOperation = "source-over"; const wordy = o.word ? (T.font = `bold ${o.size}px ${FACE}`, [...o.word].reduce((s, c) => s + T.measureText(c).width + .02 * o.size, 0) / p.L) : 0, u0 = o.from ?? (.52 - wordy / 2);
    T.strokeStyle = rgb(veinC, .95); const rib = (a, b) => { for (let k = 0; k < 16; k++) { const u = mix(a, b, k / 16), v = mix(a, b, (k + 1) / 16); T.lineWidth = p.L * .015 * (1 - u * .85); trace(T, [p.at(u, 0), p.at((u + v) / 2, 0), p.at(v, 0)]); T.stroke(); } };
    if (o.word) { rib(0, u0 - .02); rib(u0 + wordy + .02, .985); soft(T, p.L * .014, () => { T.strokeStyle = rgb(blend(body, [0, 0, 0], .18), .8); T.lineWidth = o.size * .8; trace(T, Array.from({ length: 9 }, (_, k) => p.at(u0 + wordy * k / 8, 0))); T.stroke(); }); T.fillStyle = rgb(o.ink ?? blend(veinC, [255, 255, 255], .6)); words(T, p, o.word, u0, o.size, { weight: "bold", track: .02 }); } else rib(0, .985);
  });
  T.globalCompositeOperation = "multiply"; trace(T, rim, 1); T.strokeStyle = rgb(dry ? [120, 88, 48] : [40, 70, 30], .6); T.lineWidth = p.L * .004; T.stroke();
  const h = o.high ?? .1; clipped([U], rim, () => { U.fillStyle = high(h); U.fill(); U.save(); U.filter = `blur(${p.L * .008}px)`; U.strokeStyle = high(h * 1.5); for (const s of [-1, 1]) for (let i = 0; i < sides; i++) { const f = side(i, s); U.lineWidth = p.L * .012; trace(U, Array.from({ length: 12 }, (_, k) => f(k / 11))); U.stroke(); } U.restore(); U.strokeStyle = high(h * 1.9); U.lineWidth = p.L * .012; trace(U, Array.from({ length: 20 }, (_, k) => p.at(k / 19, 0))); U.stroke();
    U.globalCompositeOperation = "source-over"; for (const [u, v, s] of o.holes ?? []) { const q = p.at(u, v); U.fillStyle = "#000"; U.beginPath(); U.ellipse(q[0], q[1], s * .8, s * .66, 0, 0, TAU); U.fill(); } });
  return p;
}

// A stem, flattened: ribs along it, darker at both edges.
function stem(T, U, p, wide, colour, { tall = .34, seed = 1, ribs = 6 } = {}) {
  p = through(p, 5); const w = typeof wide === "function" ? wide : () => wide, r = dice(seed), out = swath(p, w), q = wobble(seed); trace(T, out, 1); T.fillStyle = rgb(colour); T.fill();
  clipped([T], out, () => { for (let i = 0; i <= ribs; i++) { const v = i / ribs * 2 - 1, d = p.map((c, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, s = v * w(k / (p.length - 1)) / 2 * (1 + .1 * q(k * .02 + i)); return [c[0] - (b[1] - a[1]) / n * s, c[1] + (b[0] - a[0]) / n * s]; }); T.strokeStyle = rgb(blend(colour, [30, 30, 10], .45), Math.abs(v) > .9 ? .8 : .18 + .4 * r()); T.lineWidth = w(.5) * (Math.abs(v) > .9 ? .22 : .10); trace(T, d); T.stroke(); } });
  for (let i = 5; i > 0; i--) { trace(U, swath(p, (u) => w(u) * i / 5), 1); U.fillStyle = high(tall * (1.1 - i / 5 * .7)); U.fill(); } return p;
}
// A strap of thin paper, glued at both ends, over whatever lies there. `a`: which way the stem goes.
function strap(T, U, x, y, a, long = 74, wide = 13, fat = 14, seed = 1) {
  const r = dice(seed * 13 + 1), box = [[-long / 2, -wide / 2 + r()], [long / 2 + r() * 4, -wide / 2 - r()], [long / 2, wide / 2 + r()], [-long / 2 - r() * 3, wide / 2]], rows = [T, U];
  for (const g of rows) { g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (r() - .5) * .06); g.globalCompositeOperation = "source-over"; }
  trace(T, box, 1); T.fillStyle = "#f4f6f8"; T.fill(); T.clip(); const q = T.createLinearGradient(-long / 2, 0, long / 2, 0), f = fat / long; [[0, 252], [.5 - f * 1.5, 246], [.5 - f, 255], [.5, 255], [.5 + f * .8, 214], [.5 + f * 1.7, 238], [1, 252]].forEach(([k, v]) => q.addColorStop(clamp(k), rgb([v, v + 1, v + 3]))); T.globalCompositeOperation = "multiply"; T.fillStyle = q; T.fillRect(-long, -wide, long * 2, wide * 2);
  trace(U, box, 1); U.fillStyle = high(.05); U.fill(); U.clip(); U.globalCompositeOperation = "lighten"; for (let i = 6; i > 0; i--) { U.fillStyle = high(.08 + .34 * (1 - i / 6)); U.fillRect(-fat * i / 5, -wide, fat * i / 2.5, wide * 2); }
  for (const g of rows) g.restore();
}
// ---- THE FIVE THINGS THAT WERE KEPT ---- on sheets of 1000 x 1560.
const SW = 1000, SH = 1560;
const LABELS = {
  bread: { no: 214, latin: "Panis lentus", name: "Slow bread", found: "slowloaf.example", when: "3 Mar 2017, 1 am", looking: "a dentist" },
  grass: { no: 215, latin: "Sententia longa", name: "A sentence", found: "saltstairs.example", when: "9 Nov 2018, 2 am", looking: "the weather" },
  chair: { no: 231, latin: "Sella cara", name: "Chair, too dear", found: "sitwell.example", when: "2 Jan 2021, 1 am", looking: "a lamp" },
  map: { no: 240, latin: "Folium oppidi", name: "Map to one café", found: "oldsarn.example", when: "6 Jun 2022, 3 am", looking: "a car park" },
};
const spaced = (g, s, x, y, size, track, weight = "bold", align = "left") => { g.font = `${weight} ${size}px ${FACE}`; g.letterSpacing = track * size + "px"; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(s, x, y); g.letterSpacing = "0px"; g.textAlign = "left"; };
const INKBLUE = [28, 44, 104];
function label(T, U, o, x, y, w = 560, h = 372, turn = -.008) {
  for (const g of [T, U]) { g.save(); g.translate(x, y); g.rotate(turn); } U.fillStyle = high(.05); U.fillRect(0, 0, w, h);
  T.fillStyle = "#fbf9f3"; T.fillRect(0, 0, w, h); T.fillStyle = T.strokeStyle = rgb([44, 52, 50]); T.lineWidth = 1.4; T.strokeRect(9, 9, w - 18, h - 18); T.lineWidth = .7; T.strokeRect(14, 14, w - 28, h - 28);
  spaced(T, "Posy", 30, 55, 36, 0); spaced(T, "No. " + o.no, w - 30, 53, 26, .02, "", "right"); T.fillRect(30, 68, w - 60, 1); spaced(T, o.latin, 30, 110, 40, -.005, "italic");
  T.strokeStyle = rgb(INKBLUE); [["Name", o.name], ["Found", o.found], ["When", o.when], ["Looking for", o.looking]].forEach(([k, v], i) => { const b = 170 + i * 54, joke = i === 3, from = joke ? 212 : 158; T.fillStyle = rgb([70, 80, 78]); spaced(T, k, 30, b, joke ? 34 : 23, .01, ""); T.fillStyle = rgb([44, 52, 50], .35); T.fillRect(from - 6, b + 5, w - from - 24, 1); pen(T, script(v, from, b - 1, 20, { seed: o.no + i }), 3.1); });
  for (const g of [T, U]) g.restore();
}
function stamp(T, x, y, turn = .08) {
  T.save(); T.translate(x, y); T.rotate(turn); T.globalAlpha = .62; T.strokeStyle = T.fillStyle = rgb([92, 58, 150]); T.lineWidth = 3; T.beginPath(); T.ellipse(0, 0, 92, 50, 0, 0, TAU); T.stroke(); T.lineWidth = 1.2; T.beginPath(); T.ellipse(0, 0, 84, 43, 0, 0, TAU); T.stroke(); spaced(T, "Posy", 0, 9, 38, 0, "bold", "center"); spaced(T, "KEPT", 0, 30, 14, .3, "bold", "center");
  T.globalCompositeOperation = "source-over"; T.fillStyle = "rgba(255,255,255,.5)"; T.globalAlpha = 1; const r = dice(x | 0); for (let i = 0; i < 260; i++) { T.beginPath(); T.arc((r() - .5) * 190, (r() - .5) * 104, r() * 1.7, 0, TAU); T.fill(); } T.restore();
}

// 1. SLOW BREAD: the leaves are what goes in, the petals what is to be done, the heart is the loaf.
const BREAD = {
  steps: ["mix", "wait", "fold", "wait", "shape", "wait", "bake", "eat"], head: [452, 372],
  line: [[452, 372], [448, 560], [410, 800], [352, 1030], [318, 1216], [306, 1290]],
  leaves: [["flour, 500 g", .41, .30, 392, 74], ["water, 380 g", .47, 2.72, 356, 68], ["salt, 10 g", .60, .16, 350, 66], ["a night", .70, 2.80, 290, 60], ["butter, later", .80, -.02, 352, 60]],
  roots: ["more breads", "print this"],
};
function bread(T, U, dry) {
  const [hx, hy] = BREAD.head, line = through(BREAD.line), len = lengths(line), r = dice(12);
  const GREEN = dry ? [[150, 152, 92], [176, 140, 74], [226, 220, 176]] : [[72, 142, 58], [34, 104, 62], [206, 236, 150]], STALK = dry ? [160, 152, 96] : [92, 150, 66];
  // Roots are links: a hair of a line that begins to write.
  const root = (word, x, y, a, n) => { const [fx, fy] = BREAD.line.at(-1), c = dry ? [92, 104, 158] : [30, 74, 214], w = script(word, x, y, 21, { join: 1, lean: .1, seed: n }), first = w[0][0], go = through([[fx + (n - 1.5) * 4, fy - 8], [mix(fx, first[0], .3) + a, mix(fy, first[1], .55)], [first[0] - 24, first[1] + 7], first], 4); T.strokeStyle = rgb(c); U.strokeStyle = high(.14); U.lineWidth = 3.4; pen(T, [go], 3.4); pen(T, w, 3.4); for (const l of [go, ...w.filter((l) => !l.dot)]) { trace(U, l); U.stroke(); }
    const u = [[x - 2, y + 9], [x + w.wide * .5, y + 12], [x + w.wide, y + 8], [x + w.wide + 34, y + 20 + n * 3], [x + w.wide + 52, y + 17]]; T.lineWidth = 2; trace(T, through(u)); T.stroke(); trace(U, through(u)); U.lineWidth = 2.4; U.stroke();
    for (let i = 0; i < 7; i++) { const q = go[Math.floor((.2 + r() * .75) * go.length)], b = a > 0 ? 1 : -1, s = through([q, [q[0] + (r() - .5) * 26, q[1] + 14 + r() * 12], [q[0] + (r() - .5) * 60 * b, q[1] + 28 + r() * 26]]); T.strokeStyle = rgb(c, .7); T.lineWidth = 1.3; trace(T, s); T.stroke(); U.lineWidth = 1.8; U.strokeStyle = high(.08); trace(U, s); U.stroke(); T.strokeStyle = rgb(c); } };
  root(BREAD.roots[0], 48, 1418, -40, 0); root(BREAD.roots[1], 150, 1500, -6, 1);
  for (const [dx, dy] of [[52, 120], [30, 190], [-30, 230]]) { const [fx, fy] = BREAD.line.at(-1), s = through([[fx, fy - 8], [fx + dx * .7, fy + dy * .4], [fx + dx * .5, fy + dy * .7], [fx + dx, fy + dy]]); T.strokeStyle = rgb(dry ? [92, 104, 158] : [30, 74, 214]); T.lineWidth = 2; trace(T, s); T.stroke(); U.strokeStyle = high(.1); U.lineWidth = 2.6; trace(U, s); U.stroke(); }
  const held = []; BREAD.leaves.forEach(([word, at, a, L, w], i) => { const q = along(line, len, len.at(-1) * at), t = through([[q[0], q[1]], [q[0] + Math.cos(a + .1) * 26, q[1] + Math.sin(a + .1) * 26 - 3], [q[0] + Math.cos(a - .1) * 46, q[1] + Math.sin(a - .1) * 46 - 8]]); stem(T, U, t, (u) => 9 - 3 * u, STALK, { seed: i, tall: .24, ribs: 3 });
    const p = leaf(T, U, { x: t.at(-1)[0], y: t.at(-1)[1], a: a - .16, L, w: (u) => w * Math.sin(Math.PI * u ** .78) ** .86 * (1 - .12 * u) + 1.5, bend: a > 1 ? -.24 : .22, seed: i * 7 + 3, colour: GREEN.map((c, k) => blend(c, dry ? [[190, 150, 78], [120, 130, 76]][i % 2] : [120, 180, 60], k ? 0 : i * .06)), word, size: 39, teeth: 26, sides: 9, dry, high: dry ? .07 : .16, holes: dry ? [[], [[.24, .5, 11], [.8, -.35, 7]], [[.84, -1, 26], [.9, -.8, 15]], [], [[.3, .8, 13]]][i] : [] }); if (dry && i !== 2) held.push([...p.at(.955, 0), p.way(.95)]); });
  stem(T, U, line, (u) => 13 + 5 * u, STALK, { tall: dry ? .3 : .5 });
  T.save(); T.globalCompositeOperation = "source-over"; soft(T, 5, () => { T.fillStyle = `rgba(255,255,255,${dry ? .72 : 1})`; T.beginPath(); T.arc(hx, hy, 280, 0, TAU); T.fill(); }); T.restore();
  // The flower: some petals lie over their neighbours, some under; the ones below have kept less of their colour.
  const order = [1, 4, 6, 3, 0, 5, 2, 7], long = [312, 286, 318, 292, 322, 280, 306, 296];
  order.forEach((i, k) => { const a = -Math.PI / 2 + .1 + i * TAU / 8 + (r() - .5) * .1, f = r(), C = dry ? i === 5 || i === 1 ? [[240, 230, 214], blend([216, 204, 218], [196, 186, 220], f), [206, 186, 196]] : [blend([236, 224, 226], [206, 196, 226], f), blend([176, 178, 226], [138, 148, 206], f), blend([190, 176, 214], [112, 122, 192], f)] : [[246, 206, 246], blend([164, 128, 244], [130, 108, 238], f), blend([104, 78, 222], [138, 70, 206], f)];
    petal(T, U, { x: hx + Math.cos(a) * 34, y: hy + Math.sin(a) * 34, a, L: long[i], w: (u) => (104 + 8 * f) * clamp(u * 1.28) ** .95 * (u > .7 ? 1 - .34 * Math.min(1, (u - .7) / .24) ** 2 : 1) + 5, bend: (r() - .5) * .26, seed: i + 3, teeth: 2.9, colour: C, vein: dry ? [96, 88, 158] : [74, 40, 190], word: BREAD.steps[i], size: 50, ink: dry ? [46, 40, 88] : [255, 250, 236], dry, high: dry ? .05 : .13, creases: dry ? 6 : 2, rust: [176, 150, 170], cover: i === 4 ? (dry ? .7 : 1) : 0, torn: dry ? { 3: [[1, -.5, 24], [.97, -.24, 13]], 6: [[1.0, .3, 15]] }[i] : [] }); });
  loaf(T, U, hx, hy, 66, dry);
  if (dry) [[.40, 84, 20], [.655, 84, 20], [.93, 88, 22]].forEach(([k, l, f], i) => { const q = along(line, len, len.at(-1) * k); strap(T, U, q[0], q[1], q[2], l, 14, f, i + 2); }); held.forEach(([x, y, a], i) => strap(T, U, x, y, a, 62, 12, 3, i + 5));
}
function loaf(T, U, x, y, R, dry) {
  const r = dice(5); for (const g of [T, U]) { g.save(); g.translate(x, y); g.globalCompositeOperation = "source-over"; }
  for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + r() * .05, d = R + 3 + r() * 11; T.fillStyle = rgb(blend(dry ? [170, 120, 60] : [246, 196, 44], [120, 70, 20], r() * .4)); U.fillStyle = high(.3); for (const g of [T, U]) { g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 6, 3.2, a, 0, TAU); g.fill(); } }
  const q = T.createRadialGradient(-R * .3, -R * .35, R * .1, 0, 0, R); (dry ? ["#c49a62", "#a87740", "#7c5228"] : ["#f3c069", "#d98f35", "#9c5418"]).forEach((c, i) => q.addColorStop(i / 2, c)); T.fillStyle = q; T.beginPath(); T.arc(0, 0, R, 0, TAU); T.fill(); T.save(); T.clip();
  // Rings of flour from the basket it rose in, then the cross.
  for (let i = 1; i < 8; i++) { T.strokeStyle = `rgba(255,248,232,${dry ? .34 : .62})`; T.lineWidth = 3.4; T.beginPath(); for (let a = 0; a <= TAU + .1; a += .1) { const d = R * i / 8 + 1.4 * Math.sin(a * 5 + i); T.lineTo(Math.cos(a) * d, Math.sin(a) * d); } T.stroke(); }
  for (let i = 0; i < 700; i++) { const a = r() * TAU, d = Math.sqrt(r()) * R; T.fillStyle = r() < .5 ? "rgba(255,250,238,.5)" : "rgba(96,46,10,.4)"; T.fillRect(Math.cos(a) * d, Math.sin(a) * d, 1.3, 1.3); }
  for (const a of [.6, .6 + Math.PI / 2]) { T.save(); T.rotate(a); T.beginPath(); T.moveTo(-R * .84, 0); T.quadraticCurveTo(0, -R * .24, R * .84, 0); T.quadraticCurveTo(0, R * .2, -R * .84, 0); T.fillStyle = dry ? "#d9b98a" : "#fbe0a6"; T.strokeStyle = dry ? "#6e4520" : "#8a4a14"; T.lineWidth = 2.6; T.fill(); T.stroke(); T.restore(); } T.restore();
  for (let i = 12; i > 0; i--) { U.fillStyle = high((dry ? .34 : .75) * Math.sqrt(1 - (i / 12.6) ** 2) + .1); U.beginPath(); U.arc(0, 0, R * i / 12, 0, TAU); U.fill(); }
  U.save(); U.filter = `blur(${3 * U.getTransform().a}px)`; for (const a of [.6, .6 + Math.PI / 2]) { U.save(); U.rotate(a); U.fillStyle = high(dry ? .22 : .5); U.beginPath(); U.ellipse(0, 0, R * .8, R * .1, 0, 0, TAU); U.fill(); U.restore(); } U.restore();
  for (const g of [T, U]) g.restore();
}

// 2. A SENTENCE: one stalk that writes. Too long for the sheet, so it is bent, as one does with grasses.
function grass(T, U) {
  const rows = ["she counted the stairs", "all her life", "and never told us", "how many"], z = 33, r = dice(8), foot = [128, 1420];
  // The tuft it grew from.
  const blade = (p, w, col, s) => { p = through(p, 5); const q = wobble(s), f = (u) => w * Math.sin(Math.PI * clamp(u * .8 + .2) ** .7) ** .8 * (1 + .07 * q(u * 5)) + .6, out = swath(p, f); trace(T, out, 1); const g = T.createLinearGradient(...p[0], ...p.at(-1)); g.addColorStop(0, rgb([206, 190, 140])); g.addColorStop(.25, rgb(col)); g.addColorStop(.75, rgb(blend(col, [206, 176, 110], .5))); g.addColorStop(1, rgb([186, 138, 84])); T.fillStyle = g; T.fill();
    clipped([T], out, () => { for (let i = 0; i < 17; i++) { const v = (i + .5) / 8.5 - 1; T.strokeStyle = rgb([84, 86, 36], i === 8 ? .7 : .12 + .24 * r()); T.lineWidth = i === 8 ? 2.4 : .9; trace(T, p.map((m, k) => { const a = p[Math.max(0, k - 1)], b = p[Math.min(p.length - 1, k + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = v * f(k / (p.length - 1)) / 2; return [m[0] - (b[1] - a[1]) / n * d, m[1] + (b[0] - a[0]) / n * d]; })); T.stroke(); } });
    trace(U, out, 1); U.fillStyle = high(.07); U.fill(); U.strokeStyle = high(.13); U.lineWidth = 2; trace(U, p); U.stroke(); };
  [[[126, 1410], [64, 1270], [52, 1100], [24, 960]], [[130, 1412], [150, 1240], [226, 1090], [330, 990]], [[132, 1414], [190, 1300], [300, 1220], [388, 1200]], [[124, 1414], [100, 1290], [128, 1150], [116, 1010]], [[134, 1416], [230, 1370], [320, 1376], [386, 1450]]].forEach((p, i) => blade(p, [30, 32, 26, 25, 24][i], [[150, 158, 96], [170, 164, 98], [142, 152, 92], [176, 160, 92], [160, 150, 90]][i], i + 1));
  // Every hue between the foot and the ear, taken by the length of the way.
  const lines = [], ends = []; let last = null; rows.forEach((s, i) => { const y = 236 + i * 196 + (i % 2) * 5, w = script(s, 96 + [0, 14, -6, 150][i], y, z, { join: 1, seed: i + 2, lean: .2, space: 1.02, wild: .05 }), main = w.filter((l) => !l.dot && l.length > 12), first = main[0][0];
    if (last) lines.push(through([last, [last[0] + 40, last[1] - 4], [last[0] + 52, last[1] + 34], [mix(last[0], first[0], .12), last[1] + 62], [mix(last[0], first[0], .6), last[1] + 84], [first[0] - 34, first[1] - 74], [first[0] - 46, first[1] - 22], [first[0] - 24, first[1] + 5], first])); lines.push(...w); last = main.reduce((m, l) => l.at(-1)[0] > m[0] ? l.at(-1) : m, [0, 0]); ends.push(first, last); });
  const f = ends[0]; lines.unshift(through([foot, [88, 1240], [70, 1010], [34, 700], [38, 420], [40, 262], [f[0] - 18, f[1] + 8], f])); const ear = through([last, [last[0] + 60, last[1] + 10], [last[0] + 150, last[1] + 26], [880, 912], [900, 1000], [860, 1110]]); lines.push(ear);
  const real = lines.filter((l) => !l.dot), all = real.reduce((s, l) => s + lengths(l).at(-1), 0); let gone = 0; const hue = (k) => k < .2 ? blend([134, 142, 74], [156, 148, 80], k / .2) : k < .7 ? blend([156, 148, 80], [178, 144, 78], (k - .2) / .5) : blend([178, 144, 78], [150, 96, 88], (k - .7) / .3);
  for (const l of lines) { T.strokeStyle = rgb(hue(clamp(gone / all))); pen(T, [l], 7.6); if (!l.dot) gone += lengths(l).at(-1); }
  for (const l of real) { T.strokeStyle = rgb([84, 70, 26], .7); T.lineWidth = 1.2; trace(T, l.map(([x, y]) => [x + 2.5, y + 1.7])); T.stroke(); T.strokeStyle = rgb([96, 84, 36], .4); T.lineWidth = .8; trace(T, l.map(([x, y]) => [x - .6, y - .4])); T.stroke(); } for (let i = 4; i > 0; i--) { U.strokeStyle = high(.36 - i * .05); U.lineWidth = i * 2; for (const l of real) { trace(U, l); U.stroke(); } }
  // Joints, as grasses have, where the hand would rest.
  const joint = (l, k) => { const d = lengths(l), q = along(l, d, d.at(-1) * k); for (const g of [T, U]) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2]); } T.fillStyle = rgb([112, 82, 44]); T.beginPath(); T.ellipse(0, 0, 8, 6, 0, 0, TAU); T.fill(); T.fillStyle = rgb([210, 190, 130]); T.fillRect(8, -4.6, 5, 9.2); U.fillStyle = high(.46); U.beginPath(); U.ellipse(0, 0, 8, 6.4, 0, 0, TAU); U.fill(); for (const g of [T, U]) g.restore(); }; [.24, .52, .8].forEach((k) => joint(lines[0], k)); lines.filter((l) => !l.dot && l.length > 30 && l !== lines[0] && l !== ear && l[0] !== l.at(-1) && Math.abs(l[0][0] - l.at(-1)[0]) > 300 && l[0][0] > l.at(-1)[0]).forEach((l) => joint(l, .5));
  for (let i = 0; i < 13; i++) { const s = through([[foot[0], foot[1] - 8], [foot[0] + (r() - .5) * 70, foot[1] + 34 + r() * 20], [foot[0] + (r() - .5) * 190, foot[1] + 62 + r() * 60]]); T.strokeStyle = rgb([150, 116, 70]); T.lineWidth = 2.4 * r() + .8; trace(T, s); T.stroke(); trace(U, s); U.lineWidth = 2; U.strokeStyle = high(.14); U.stroke(); }
  // Quaking grass; at second glance every ear is a comma, and there is one full stop.
  const comma = (x, y, s, a, k) => { const col = blend([196, 160, 96], [150, 104, 120], r() * .7); for (const g of [T, U]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); } T.fillStyle = rgb(col); const shape = (g) => { g.beginPath(); g.moveTo(0, -15); g.bezierCurveTo(13, -14, 17, 0, 13, 13); g.bezierCurveTo(10, 27, 0, 36, -11, 41); g.bezierCurveTo(-4, 31, 0, 22, -1, 15); g.bezierCurveTo(-14, 16, -17, -13, 0, -15); }; shape(T); T.fill(); T.save(); T.clip(); for (let i = 0; i < 7; i++) { T.strokeStyle = rgb([96, 66, 40], .6); T.lineWidth = 1.3; T.beginPath(); T.arc((i % 2 ? 5 : -5), -22 + i * 9, 13, .3, 2.8); T.stroke(); } T.restore(); T.strokeStyle = rgb([110, 80, 44], .8); T.lineWidth = 1; shape(T); T.stroke(); U.fillStyle = high(.18); shape(U); U.fill(); U.scale(.7, .7); U.fillStyle = high(.28); shape(U); U.fill(); for (const g of [T, U]) g.restore(); };
  const d = lengths(ear); for (let i = 0; i < 16; i++) { const s = d.at(-1) * (.26 + .72 * i / 15), q = along(ear, d, s), side = i % 2 ? 1 : -1, l = 128 - i * 5, x = clamp(q[0] + side * l * .62, 0, 962), y = q[1] + l * .56 + 14, way = through([[q[0], q[1]], [q[0] + side * l * .34, q[1] - l * .02], [x, y - 18]]); T.strokeStyle = rgb([150, 118, 76]); T.lineWidth = 1.6; trace(T, way); T.stroke(); U.strokeStyle = high(.15); U.lineWidth = 1.8; trace(U, way); U.stroke();
    if (i === 15) { for (const g of [T, U]) { g.fillStyle = g === U ? high(.3) : rgb([120, 74, 70]); g.beginPath(); g.arc(q[0] - 4, q[1] + 16, 13, 0, TAU); g.fill(); } } else comma(x + (r() - .5) * 26, y + (r() - .5) * 20, 1.05 + r() * .4, side * -.2 + (r() - .5) * .7, i); }
  [[34, 620, 1.55, 60], [72, 1060, 1.5, 70], [128, 1392, 1.5, 84], [880, 930, 1.3, 70], [250, 1072, -.8, 70], [300, 1222, -.3, 64]].forEach(([x, y, a, l], i) => strap(T, U, x, y, a, l, 12, i === 2 ? 20 : 9, i));
}

// 3. A CHAIR: a seed head like an onion's; every seed is the same chair, seen from where it stands.
function chairAt(T, U, x, y, size, up, spin, lean, tone, deep) {
  const s = size, cs = Math.cos(spin), sn = Math.sin(spin), cl = Math.cos(lean), sl = Math.sin(lean), cu = Math.cos(up + Math.PI / 2), su = Math.sin(up + Math.PI / 2);
  const to = ([a, b, c]) => { const X = a * cs - b * sn, Y = a * sn + b * cs, Z = c, y2 = -Z * cl + Y * sl, d = Y * cl + Z * sl; return [x + (X * cu - y2 * su) * s, y + (X * su + y2 * cu) * s, d]; };
  const st = [[[-.42, .42, 0], [-.42, .42, .95]], [[.42, .42, 0], [.42, .42, .95]], [[-.4, -.4, 0], [-.4, -.4, .95], [-.42, -.56, 2.15]], [[.4, -.4, 0], [.4, -.4, .95], [.42, -.56, 2.15]], [[-.42, .42, .42], [.42, .42, .42]], [[-.4, -.4, .5], [-.42, .42, .5]], [[.4, -.4, .5], [.42, .42, .5]], [[-.4, -.4, .36], [.4, -.4, .36]]];
  const line = (p, w, c) => { const q = p.map(to); T.strokeStyle = rgb(blend(c, [70, 44, 20], .35), .9); T.lineWidth = w * 1.35; trace(T, q); T.stroke(); T.globalCompositeOperation = "source-over"; T.strokeStyle = rgb(c); T.lineWidth = w; trace(T, q); T.stroke(); T.globalCompositeOperation = "multiply"; U.strokeStyle = high(.2 + deep * .25); U.lineWidth = w; trace(U, q); U.stroke(); };
  const w = s * .085; st.forEach((p) => line(p, w, tone)); const seat = [[-.48, .48, .97], [.48, .48, .97], [.45, -.45, .97], [-.45, -.45, .97]], q = seat.map(to); T.globalCompositeOperation = "source-over"; trace(T, q, 1); T.fillStyle = rgb(blend(tone, [246, 222, 160], .4)); T.fill(); T.lineWidth = s * .02; for (let i = 1; i < 9; i++) { const k = i / 9, c = [0, 0, .97]; T.strokeStyle = rgb(blend(tone, [80, 50, 20], .5), .7); trace(T, seat.map((v) => to(v.map((n, j) => mix(c[j], n, k)))), 1); T.stroke(); } trace(T, [q[0], q[2]]); T.stroke(); trace(T, [q[1], q[3]]); T.stroke(); T.globalCompositeOperation = "multiply"; trace(U, q, 1); U.fillStyle = high(.2 + deep * .25); U.fill();
  for (const h of [1.3, 1.62, 1.94]) { const b = -.44 - (h - .95) * .1, arc = (z) => Array.from({ length: 7 }, (_, i) => { const f = i / 3 - 1; return to([f * .41, b - .1 * (1 - f * f), z]); }), p = [...arc(h - .07), ...arc(h + .09).reverse()]; T.globalCompositeOperation = "source-over"; trace(T, p, 1); T.fillStyle = rgb(blend(tone, [255, 236, 190], .16)); T.strokeStyle = rgb(blend(tone, [70, 44, 20], .5)); T.lineWidth = s * .016; T.fill(); T.stroke(); T.globalCompositeOperation = "multiply"; trace(U, p, 1); U.fill(); }
}
function chair(T, U) {
  const [cx, cy] = [486, 520], r = dice(41), line = [[cx, cy], [470, 820], [408, 1080], [346, 1320], [326, 1490]], N = 58, rays = [];
  for (let i = 0; i < N; i++) { const z = 1 - (i + .5) / N * 1.86, a = i * 2.39996 + r() * .2, q = Math.sqrt(1 - z * z); rays.push({ x: Math.cos(a) * q, y: Math.sin(a) * q, z }); }
  for (const p of [[[326, 1486], [270, 1300], [170, 1110], [96, 900]], [[330, 1480], [262, 1390], [150, 1310], [40, 1330]]]) { const w = through(p), f = (u) => 34 * Math.sin(Math.PI * clamp(u * .9 + .1) ** .6), o = swath(w, f); trace(T, o, 1); T.fillStyle = rgb([176, 170, 116]); T.fill(); for (let i = 0; i < 11; i++) { T.strokeStyle = rgb([100, 98, 50], .25 + r() * .25); T.lineWidth = 1; trace(T, swath(w, (u) => f(u) * (i / 5 - 1)).slice(0, w.length)); T.stroke(); } trace(U, o, 1); U.fillStyle = high(.08); U.fill(); }
  stem(T, U, line, (u) => 14 + 5 * u, [168, 158, 104], { tall: .38 });
  rays.sort((a, b) => a.z - b.z); for (const q of rays) {
    const l = 300 + r() * 26, e = [cx + q.x * l, cy + q.y * l * .97], f = (q.z + 1) / 2, a = Math.atan2(q.y, q.x), len = Math.hypot(q.x, q.y); T.strokeStyle = rgb(blend([206, 190, 150], [150, 124, 72], f)); T.lineWidth = 1.6 + f * 1.4; const w = through([[cx, cy], [cx + q.x * l * .5 + (r() - .5) * 14, cy + q.y * l * .5 + (r() - .5) * 14], e]); trace(T, w); T.stroke(); trace(U, w); U.strokeStyle = high(.12 + f * .12); U.lineWidth = 2.4; U.stroke();
    chairAt(T, U, ...e, 33 + f * 9, a, r() * TAU, Math.acos(clamp(len, 0, 1)) * (q.z > 0 ? 1 : -1) * .8 + .22, blend(blend([222, 204, 160], [198, 152, 84], f), [170, 96, 60], r() * .3 * f), f);
  }
  T.fillStyle = rgb([140, 108, 60]); U.fillStyle = high(.5); for (const g of [T, U]) { g.beginPath(); g.arc(cx, cy, 13, 0, TAU); g.fill(); }
  // Three have come off, as they will.
  chairAt(T, U, 640, 1062, 58, -1.25, .62, .42, [200, 150, 82], .6); chairAt(T, U, 838, 1010, 50, .35, 2.3, .5, [212, 170, 104], .5); chairAt(T, U, 190, 1470, 46, 2.7, 1.1, .3, [190, 140, 80], .5);
  [[458, 896, 1.75], [370, 1224, 1.83], [328, 1462, 1.65], [160, 1092, 1.0]].forEach(([x, y, a], i) => strap(T, U, x, y, a, 84, 13, i < 3 ? 16 : 8, i));
}

// 4. A MAP: the veins are the streets. A leaf is cut in two and in two again until the pieces are as small as houses.
function town(T, U, o) {
  const p = patch(o), r = dice(o.seed), rim = p.rim(140), W2 = (u) => p.w(u); trace(T, rim, 1); T.fillStyle = rgb(o.street); T.fill();
  const size = (q) => { const a = q.map(([u, v]) => [u * o.L, v * W2(.35)]); let s = 0; a.forEach((m, i) => { const n = a[(i + 1) % a.length]; s += m[0] * n[1] - n[0] * m[1]; }); return Math.abs(s / 2); };
  const cut = (q, m, d) => { const L = [], R = [], at = (z) => (z[0] - m[0]) * d[1] - (z[1] - m[1]) * d[0]; q.forEach((a, i) => { const b = q[(i + 1) % q.length], x = at(a), y = at(b); (x >= 0 ? L : R).push(a); if (x * y < 0) { const f = x / (x - y), c = [mix(a[0], b[0], f), mix(a[1], b[1], f)]; L.push(c); R.push(c); } }); return [L, R]; };
  const blocks = [], shrink = (q, d) => { const m = q.reduce((s, a) => [s[0] + a[0] / q.length, s[1] + a[1] / q.length], [0, 0]), k = Math.sqrt(size(q)); return q.map((a) => { const x = (a[0] - m[0]) * o.L, y = (a[1] - m[1]) * W2(.35), n = Math.hypot(x, y) || 1, f = Math.max(0, 1 - d * 1.25 / n); return [m[0] + (a[0] - m[0]) * f, m[1] + (a[1] - m[1]) * f]; }); };
  const split = (q, deep) => { if (q.length < 3) return; const a = size(q); if (a < o.small * (1 + r() * 1.6) || deep > 11) { blocks.push([shrink(q, 2.2), a]); return; } const e = q.map((s, i) => { const t = q[(i + 1) % q.length]; return [(t[0] - s[0]) * o.L, (t[1] - s[1]) * W2(.35)]; }), l = e.reduce((m, v) => Math.hypot(...v) > Math.hypot(...m) ? v : m), m = q.reduce((s, z) => [s[0] + z[0] / q.length, s[1] + z[1] / q.length], [0, 0]), j = (r() - .5) * .3, d = [(-l[1] + l[0] * j) / o.L, (l[0] + l[1] * j) / W2(.35)]; const k = r() * .3 - .15; for (const h of cut(q, [m[0] + l[0] * k / o.L, m[1] + l[1] * k / W2(.35)], d)) split(deep < 5 ? shrink(h, [0, 0, 3.4, 2.4, 1.5][deep] ?? 1) : h, deep + 1); };
  // First the river, which is the midrib, then the high streets, which are the side veins.
  const n = o.sides; for (const s of [-1, 1]) { let rest = [[0, s * .05], [1, s * .05], [1, s], [0, s]]; for (let i = 1; i <= n; i++) { const u = i / n * .84 - .1, d = [.42, s * 1]; const [a, b] = cut(rest, [u, s * .05], d), [near, far] = s > 0 ? [b, a] : [a, b]; split(shrink(near, 5.5), 2); rest = far; } split(shrink(rest, 5), 2); }
  const bend = (q) => { const out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], m = Math.max(1, Math.ceil(Math.hypot((b[0] - a[0]) * o.L, (b[1] - a[1]) * W2(.35)) / 26)); for (let k = 0; k < m; k++) out.push(p.at(mix(a[0], b[0], k / m), mix(a[1], b[1], k / m))); }); return out; };
  clipped([T, U], rim, () => {
    const shade = Array.from({ length: 9 }, () => blend(o.tissue[0], o.tissue[1], r()));
    U.fillStyle = high(.12); U.fill(); for (const [q, a] of blocks) { const b = bend(q), m = b[0]; if (o.gone && o.gone(m) > r()) { T.globalCompositeOperation = "source-over"; trace(T, b, 1); T.fillStyle = "#fff"; T.strokeStyle = rgb([176, 150, 96]); T.lineWidth = 1.6; T.fill(); T.stroke(); T.globalCompositeOperation = "multiply"; U.globalCompositeOperation = "source-over"; trace(U, b, 1); U.fillStyle = "#000"; U.fill(); U.globalCompositeOperation = "lighten"; continue; } const c = blend(shade[Math.floor(r() * 9)], o.tissue[2], clamp(.5 + .5 * Math.sin(m[0] * .008 + m[1] * .011)) * .7), park = a > o.small * 2.1 && r() < .16; trace(T, b, 1); T.fillStyle = rgb(park ? blend(c, [96, 128, 62], .6) : c); T.fill(); T.strokeStyle = rgb([84, 72, 30], .45); T.lineWidth = .9; T.stroke(); trace(U, b, 1); U.fillStyle = high(.07); U.fill();
      if (park) for (let i = 0; i < 10; i++) { const z = b[Math.floor(r() * b.length)], y = b[Math.floor(r() * b.length)]; T.fillStyle = rgb([70, 96, 44], .5); T.beginPath(); T.arc(mix(z[0], y[0], r()), mix(z[1], y[1], r()), 2.4, 0, TAU); T.fill(); } else if (r() < .7) { T.save(); T.clip(); T.fillStyle = rgb([110, 84, 40], .28); for (let i = 0; i < 4; i++) { const z = b[Math.floor(r() * b.length)]; T.save(); T.translate(...z); T.rotate(p.way(.4) + .4 * r()); T.fillRect(-6, -4, 7 + r() * 14, 5 + r() * 9); T.restore(); } T.restore(); } }
    soft(T, 9, () => { trace(T, rim, 1); T.strokeStyle = rgb([176, 122, 60], .55); T.lineWidth = 26; T.stroke(); });
    const river = Array.from({ length: 60 }, (_, i) => p.at(i / 59, .012 * Math.sin(i * .4))); T.globalCompositeOperation = "source-over"; trace(T, swath(river, (u) => mix(20, 4, u)), 1); T.fillStyle = rgb(o.river); T.fill(); T.strokeStyle = rgb(blend(o.river, [60, 70, 60], .5)); T.lineWidth = 1.2; T.stroke(); T.globalCompositeOperation = "multiply"; trace(U, swath(river, (u) => mix(18, 4, u)), 1); U.fillStyle = high(.3); U.fill();
  });
  trace(T, rim, 1); T.strokeStyle = rgb([120, 88, 40], .8); T.lineWidth = 2.4; T.stroke(); return p;
}
function map(T, U) {
  const heart = (m) => (u) => m * (u < .3 ? Math.sqrt(Math.max(0, 1 - ((.3 - u) / .301) ** 2)) : Math.max(0, Math.cos((u - .3) / .7 * Math.PI / 2)) ** .9) + 1, tail = through([[470, 938], [440, 1080], [380, 1250], [372, 1400]]);
  stem(T, U, tail, (u) => 12 + 8 * u, [160, 138, 80], { tall: .4 });
  const small = town(T, U, { x: 210, y: 1300, a: -2.1, L: 330, w: heart(140), bend: .3, seed: 77, street: [238, 234, 212], tissue: [[196, 190, 150], [178, 176, 140], [206, 188, 140]], river: [186, 190, 176], small: 260, sides: 4 });
  stem(T, U, [[376, 1330], [300, 1334], [210, 1300]], 7, [170, 150, 96], { tall: .24, ribs: 3 });
  const p = town(T, U, { x: 470, y: 940, a: -1.5, L: 850, w: heart(410), bend: .16, seed: 5, street: [236, 232, 196], tissue: [[176, 160, 78], [150, 150, 80], [198, 148, 72]], river: [140, 178, 182], small: 620, sides: 7, gone: (q) => clamp((q[0] - 640) / 260) * clamp((q[1] - 560) / 200) * 1.6 });
  // The one place it was kept for.
  const [x, y] = p.at(.47, -.46); T.save(); T.globalCompositeOperation = "source-over"; T.translate(x, y); T.fillStyle = "#fbfaf4"; T.beginPath(); T.arc(0, 0, 25, 0, TAU); T.fill(); T.strokeStyle = "#cf3a2c"; T.lineWidth = 6; T.beginPath(); T.arc(0, 0, 22, 0, TAU); T.stroke(); T.fillStyle = "#cf3a2c"; T.beginPath(); T.arc(0, 0, 9, 0, TAU); T.fill(); T.restore();
  [[452, 1040, 1.8], [384, 1240, 1.8], [470, 480, 1.6], [150, 1112, 1.1]].forEach(([x, y, a], i) => strap(T, U, x, y, a, [84, 84, 0, 60][i] || 1, 13, i === 3 ? 8 : 15, i));
}

// 5. FOUR SUNSETS from somebody's kitchen: a poppy gone from red to lilac. Loose, with its tag on a thread. 1000 x 1160.
const EVENINGS = [[.40, .46, 0], [.63, .40, 1], [.52, .52, 2], [.34, .56, 3]];
function evening(g, p, n) {
  const [sx, sun] = EVENINGS[n], c = p.at(.58, 0), S = 330, r = dice(n + 60), f = g.getTransform().a, dusk = [122, 86, 146]; g.save(); g.translate(c[0] - S / 2, c[1] - S / 2); g.filter = `blur(${1.1 * f}px)`;
  const q = g.createLinearGradient(0, -S * .1, 0, S * 1.1); [[0, [212, 190, 226]], [.3, [232, 178, 210]], [.46, [250, 204, 196]], [.575, [255, 232, 200]], [.585, [206, 174, 208]], [.8, [186, 152, 200]], [1, [176, 142, 194]]].forEach(([k, v]) => q.addColorStop(k, rgb(v))); g.fillStyle = q; g.fillRect(-S * 2, -S * 2, S * 5, S * 5);
  for (let i = 0; i < 11; i++) { g.fillStyle = rgb([176, 116, 172], .12 + .12 * r()); g.beginPath(); g.ellipse(r() * S * 1.4 - S * .2, S * (.0 + .48 * r()), 50 + r() * 110, 3 + r() * 5, -.05, 0, TAU); g.fill(); }
  g.globalCompositeOperation = "source-over"; const h = g.createRadialGradient(S * sx, S * sun, 0, S * sx, S * sun, 90); h.addColorStop(0, "rgba(255,246,216,.9)"); h.addColorStop(.24, "rgba(255,240,206,.5)"); h.addColorStop(1, "rgba(255,226,196,0)"); g.fillStyle = h; g.fillRect(S * sx - 90, S * sun - 90, 180, 180); g.fillStyle = "#fffaea"; g.beginPath(); g.arc(S * sx, S * sun, 23, 0, TAU); g.fill();
  for (let i = 0; i < 15; i++) { g.fillStyle = `rgba(255,240,214,${.62 - i * .035})`; const w = 12 + r() * 30; g.fillRect(S * sx - w / 2 + (r() - .5) * 16, S * .615 + i * 5, w, 2.2); }
  // Roofs across the way and an aerial, in the last light.
  g.globalCompositeOperation = "multiply"; const d = g.createLinearGradient(0, S * .72, 0, S * 1.05); d.addColorStop(0, rgb(blend(dusk, [255, 255, 255], .3))); d.addColorStop(1, rgb(blend(dusk, [255, 255, 255], .72))); g.fillStyle = d; g.beginPath(); g.moveTo(-S, S * 2); let x = -S * .5, up = S * .8; while (x < S * 1.6) { const w = 40 + r() * 60, h = S * (.745 + r() * .06), peak = r() < .55 ? 13 : 0; g.lineTo(x, h); g.lineTo(x + w / 2, h - peak); g.lineTo(x + w * .74, h - peak * .5); if (r() < .6) { g.lineTo(x + w * .74, h - peak - 9); g.lineTo(x + w * .86, h - peak - 9); g.lineTo(x + w * .86, h - peak * .2); } g.lineTo(x + w, h); x += w; } g.lineTo(S * 2, S * 2); g.fill();
  g.strokeStyle = rgb(dusk); g.lineWidth = 1.8; const ax = S * (sx > .5 ? .22 : .74); for (const [a, b, c, e] of [[ax, .76, ax, .57], [ax - 16, .595, ax + 16, .58], [ax - 11, .63, ax + 11, .618]]) { g.beginPath(); g.moveTo(a, b * S); g.lineTo(c, e * S); g.stroke(); } g.restore();
}
function poppy(T, U) {
  const [x, y] = [420, 392], r = dice(3), line = [[x, y], [432, 560], [398, 720], [330, 850], [300, 975]], RED = [[150, 84, 140], [232, 178, 214], [222, 150, 190]];
  const lobe = (a, L, q, s) => leaf(T, U, { x: q[0], y: q[1], a, L, w: (u) => L * .13 * (Math.sin(Math.PI * u ** .8) ** .8) * (.55 + .55 * Math.abs(Math.sin(u * 17))) + 1, bend: .2, seed: s, colour: [[160, 164, 124], [172, 146, 98], [224, 220, 186]], sides: 7, dry: 1, high: .07 });
  lobe(2.75, 210, [356, 806], 5); lobe(.62, 170, [340, 838], 8); stem(T, U, line, (u) => 9 + 2 * u, [150, 144, 100], { tall: .28 }); const l = through(line), d = lengths(l); T.strokeStyle = rgb([120, 100, 70], .6); for (let i = 0; i < 130; i++) { const q = along(l, d, d.at(-1) * r()), s = r() < .5 ? 1 : -1, n = 8 + r() * 9; T.lineWidth = .8; trace(T, [[q[0], q[1]], [q[0] - Math.sin(q[2]) * s * n, q[1] + Math.cos(q[2]) * s * n - 3]]); T.stroke(); }
  [[-1.46, 2, 330, 196], [1.7, 1, 306, 186], [-2.98, 0, 346, 232], [.06, 3, 342, 226]].forEach(([a, n, L, w]) => petal(T, U, { x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, a, L, w: (u) => w * Math.sin(Math.PI * .5 * clamp(u * 1.2)) ** .72 * (u > .7 ? 1 - .42 * ((u - .7) / .24) ** 2 : 1) + 6, bend: (r() - .5) * .1, seed: n + 21, colour: [[156, 96, 150], [250, 240, 246], [244, 220, 234]], vein: [120, 62, 118], dry: 1, high: .05, veins: 23, creases: 9, crumple: 1, rust: [186, 150, 150], strips: 90, cover: [.4, .75, 0, .4][n], torn: n === 3 ? [[1.0, .34, 26], [.97, .52, 15]] : n === 0 ? [[.99, -.5, 17]] : [], picture: (g, p) => evening(g, p, n) }));
  // The dark heart, the threads round it, and the lid of the capsule.
  for (let i = 0; i < 96; i++) { const a = i / 96 * TAU + r() * .1, n = 38 + r() * 34, e = [x + Math.cos(a) * n, y + Math.sin(a) * n]; T.strokeStyle = rgb([84, 44, 84]); T.lineWidth = 1.3; trace(T, [[x, y], e]); T.stroke(); T.fillStyle = rgb([58, 34, 58]); T.beginPath(); T.ellipse(...e, 5, 3, a, 0, TAU); T.fill(); U.fillStyle = high(.18); U.beginPath(); U.ellipse(...e, 5, 3, a, 0, TAU); U.fill(); }
  T.globalCompositeOperation = "source-over"; T.fillStyle = rgb([148, 142, 100]); T.beginPath(); T.arc(x, y, 27, 0, TAU); T.fill(); T.strokeStyle = rgb([74, 56, 60]); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; T.lineWidth = 5; trace(T, [[x + Math.cos(a) * 5, y + Math.sin(a) * 5], [x + Math.cos(a) * 22, y + Math.sin(a) * 22]]); T.stroke(); } T.globalCompositeOperation = "multiply"; for (let i = 5; i > 0; i--) { U.fillStyle = high(.42 - i * .05); U.beginPath(); U.arc(x, y, 27 * i / 5, 0, TAU); U.fill(); }
}
const TAG = { x: 430, y: 736, w: 556, h: 386 };
function tag(T, U) {
  const { x, y, w, h } = TAG, o = [[x + 34, y], [x + w, y], [x + w, y + h], [x + 34, y + h], [x, y + h - 36], [x, y + 36]]; for (const g of [T, U]) g.globalCompositeOperation = "source-over"; trace(U, o, 1); U.fillStyle = high(.1); U.fill(); trace(T, o, 1); T.fillStyle = "#f6f2e6"; T.fill(); T.strokeStyle = rgb([150, 140, 120]); T.lineWidth = 1; T.stroke();
  T.strokeStyle = rgb([190, 60, 44]); T.lineWidth = 3; T.beginPath(); T.arc(x + 32, y + h / 2, 13, 0, TAU); T.stroke(); T.fillStyle = "#5a5a50"; T.beginPath(); T.arc(x + 32, y + h / 2, 7, 0, TAU); T.fill();
  const th = through([[x + 32, y + h / 2], [x - 20, y + 120], [372, 800], [362, 770], [386, 748], [398, 772], [360, 786]]); T.lineWidth = 3.2; trace(T, th); T.stroke(); T.strokeStyle = "rgba(255,220,210,.5)"; T.lineWidth = 1; T.setLineDash([3, 3]); T.stroke(); T.setLineDash([]); U.strokeStyle = high(.3); U.lineWidth = 3; trace(U, th); U.stroke();
  T.globalCompositeOperation = "multiply"; T.strokeStyle = rgb(INKBLUE); T.fillStyle = rgb([70, 80, 78]); spaced(T, "No. 7", x + w - 22, y + 44, 24, .02, "", "right"); spaced(T, "Posy", x + 70, y + 46, 34, 0);
  pen(T, script("Four sunsets, from", x + 70, y + 104, 21, { seed: 1 }), 3.2); pen(T, script("somebody’s kitchen", x + 70, y + 158, 21, { seed: 2 }), 3.2); spaced(T, "Looking for", x + 70, y + 212, 34, .01, ""); pen(T, script("nothing", x + 256, y + 211, 21, { seed: 3 }), 3.2);
  T.fillStyle = rgb([150, 140, 120], .5); T.fillRect(x + 70, y + 236, w - 96, 1.2);
}
// What was added by hand, years later, in red, as one does when a sheet is looked at again.
function note(T, a, b) { T.strokeStyle = rgb([148, 10, 28]); if (a > 0) pen(T, script(SAYS.note[0], 70, 42, 21, { seed: 4 }), 4.4, a); if (b > 0) pen(T, script(SAYS.note[1], 70, 98, 21, { seed: 5 }), 4.4, b); }
// ---- THE TABLE: up to six flat things over a linen board, one window, one lens, one pass. ----
const N = 6, film = document.getElementById("film"), gl = film.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
const BOARD = 0, SHEET = 1, LOOSE = 2, SCREEN = 3, COVER = 4, BLOTTER = 5, PRINT = 6;
const LIGHT = `#version 300 es
  precision highp float; precision highp sampler2D;
  uniform sampler2D tex0, tex1, tex2, tex3, tex4, tex5, window_, rough;
  uniform int kind[${N}]; uniform vec4 mA[${N}], mB[${N}]; uniform vec4 oA[${N}], oB[${N}]; // turn and size, place and lift, at both ends of the shutter
  uniform vec4 size[${N}], curl[${N}]; uniform vec4 extra[${N}]; // width, height, dots in a unit, how solid; the fold; slit, press
  uniform vec3 eyeA, eyeB; uniform mat3 rotA, rotB; uniform vec4 lens, sun; uniform float seed, haze; uniform int count; vec2 WIDE; out vec4 colour;
  const float F = 2900., TALL = 16.;
  const vec3 S = vec3(-.66, -.53, .533);
  float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec4 rgh(vec2 p) { return texture(rough, p / 512.); }
  vec3 lin(vec3 c) { return c * c * (c * .305306 + .682171) + c * .0125; }
  vec4 tex(int i, vec2 u, float l) { u = u / size[i].xy; if (i == 0) return textureLod(tex0, u, l); if (i == 1) return textureLod(tex1, u, l); if (i == 2) return textureLod(tex2, u, l); if (i == 3) return textureLod(tex3, u, l); if (i == 4) return textureLod(tex4, u, l); return textureLod(tex5, u, l); }
  float shut; float PX; vec4 M[${N}]; vec4 O[${N}];
  vec2 into(int i, vec2 p) { p -= O[i].xy; return vec2(M[i].x * p.x + M[i].y * p.y, M[i].z * p.x + M[i].w * p.y); }
  float box(vec2 q, vec2 s, float soft_) { vec2 a = smoothstep(-soft_, soft_, q) * smoothstep(-soft_, soft_, s - q); return a.x * a.y; }
  // The morning: what comes through the window and the leaves in front of it. sun: drift x, y, how much, how warm.
  float day(vec2 p, float z) { vec2 q = p + S.xy / S.z * z; q = vec2(q.x + .32 * q.y, q.y - .15 * q.x); q += 14. * (rgh(q * .02 + sun.xy * .05).rg - .5); return textureLod(window_, (q + sun.xy) / 2600., haze).r * sun.z; }
  // A sheet that is being turned: flat up to the line at curl.x, round after that, and lying on its face beyond.
  // Gives the place on the sheet, which side one sees, and how steep it stands there.
  struct Turned { vec2 q; float side, lean, high; };
  Turned turned(int i, vec2 q) {
    Turned t = Turned(q, 1., 0., 0.); if (curl[i].y <= 0.) return t; vec2 n = curl[i].zw; float R = curl[i].y, s = dot(q, n) - curl[i].x; vec2 b;
    if (s > R) { t.side = 0.; return t; }
    if (s < 0.) { b = q + n * (3.14159 * R - 2. * s); if (box(b, size[i].xy, .01) > .5) return Turned(b, -1., 0., 2. * R); return t; }
    float a = asin(clamp(s / R, 0., 1.)); b = q + n * (R * (3.14159 - a) - s); if (box(b, size[i].xy, .01) > .5) return Turned(b, -1., a, R * (1. + cos(a)));
    return Turned(q + n * (R * a - s), 1., a, R * (1. - cos(a)));
  }
  // What the things above let through, from here to the window: soft with height, coloured by petals.
  vec3 above(int i, vec2 p, float z) {
    vec3 l = vec3(1);
    for (int j = i + 1; j < ${N}; j++) { if (kind[j] == 0 || kind[j] == ${PRINT}) continue; float up = O[j].z - z; if (up < .3) up = .3; vec2 c = p + (S.xy / S.z + WIDE) * up; float k = up * .045 + 1.2;
      if (kind[j] == ${LOOSE}) { if (extra[j].y > 0. && p.y > extra[j].x) continue; vec2 q = into(j, c); if (q.x < -k || q.y < -k || q.x > size[j].x + k || q.y > size[j].y + k) continue; float lod = log2(max(k * size[j].z * length(M[j].xy), 1.)); vec4 a = tex(j, q, lod); float got = smoothstep(.002, .045, a.a); vec3 t = lin(a.rgb); l *= mix(vec3(1), mix(t * .8, vec3(.03), size[j].w), got * .92); }
      else { vec2 q = into(j, c); float on = box(q, size[j].xy, k * length(M[j].xy) + .5); if (curl[j].y > 0.) { float s = dot(into(j, p), curl[j].zw) - curl[j].x, R = curl[j].y; on *= (1. - smoothstep(R * .6, R * 2.6, s)) * box(into(j, p), size[j].xy + vec2(R * 2.), R * .3 + 1.); } l *= 1. - .93 * on; } }
    return l;
  }
  float hollow(int i, vec2 p, float z) { float l = 1.; for (int j = i + 1; j < ${N}; j++) { if (kind[j] == 0 || kind[j] == ${PRINT} || kind[j] == ${LOOSE}) continue; float up = max(O[j].z - z, 0.) + 6.; if (curl[j].y > 0.) { float s = dot(into(j, p), curl[j].zw) - curl[j].x; l *= 1. - .5 * (1. - smoothstep(0., curl[j].y * 2.2, s)); } else l *= 1. - .62 * box(into(j, p), size[j].xy, up * .9) * exp(-up / 500.); } return l; }
  vec3 lamp(vec3 n, float seen, vec3 shade, float open_) { float d = max(dot(normalize(n), S), 0.) / S.z; return vec3(.74, .655, .545) * mix(vec3(1), vec3(1.12, .93, .72), sun.w) * d * seen * shade + vec3(.335, .385, .475) * open_ * (.82 + .18 * normalize(n).z) * mix(1., .8, sun.w); }

  // Linen, in one fresh colour: threads over and under, each with its own strength and shade.
  vec3 linen(vec2 p, out vec3 n) {
    vec2 q = p / 4.1 + .25 * (rgh(p * .5).rg - .5) * 2.; vec2 c = floor(q), f = fract(q) - .5; float over = mod(c.x + c.y, 2.) * 2. - 1., near_ = smoothstep(3.4, 1.2, PX);
    float a = h1(vec2(c.x, 3.)), b = h1(vec2(7., c.y)), warp = cos(f.x * 3.1416) * (.5 + .5 * over * cos(f.y * 3.1416)), weft = cos(f.y * 3.1416) * (.5 - .5 * over * cos(f.x * 3.1416)); bool top_ = warp > weft;
    float t = top_ ? a : b, slub = rgh(top_ ? vec2(c.x * 9., p.y * .22) : vec2(p.x * .22, c.y * 9.)).b;
    vec3 col = mix(vec3(.93, .59, .030), vec3(.99, .71, .085), t * .55 + slub * .55); float deep = max(warp, weft); col *= mix(.95, .62 + .42 * smoothstep(.1, .85, deep), near_); col *= .93 + .14 * rgh(p * .06).g;
    n = vec3((top_ ? -sin(f.x * 3.1416) : over * sin(f.x * 3.1416) * .4) * .34 * near_, (top_ ? -over * sin(f.y * 3.1416) * .4 : -sin(f.y * 3.1416)) * .34 * near_, 1.); n.xy += (rgh(p * .03).rg - .5) * .10; return col;
  }

  // One look along one ray, from the top down.
  vec3 seen(vec3 o, vec3 d) {
    vec3 got = vec3(0), left = vec3(1);
    for (int i = ${N - 1}; i >= 0; i--) {
      int k = kind[i]; if (k == 0) continue; float z = O[i].z; vec2 p = o.xy + d.xy * (o.z - z) / -d.z, q = into(i, p);
      if (k == ${PRINT}) { if (box(q, size[i].xy, .01) < .5) continue; vec4 t = tex(i, q, log2(max(PX * size[i].z, 1.)) - .3); left *= lin(mix(vec3(1), t.rgb, .93 + .14 * (h1(floor(p / 4.1)) - .5))); continue; }
      if (k == ${LOOSE}) {
        if (extra[i].y > 0. && p.y > extra[i].x + 3. * sin(p.x * .11)) continue;
        if (q.x < 0. || q.y < 0. || q.x > size[i].x || q.y > size[i].y) continue; float mag = length(M[i].xy), lod = log2(max(PX * mag * size[i].z, 1.)) - .4; vec4 t = tex(i, q, lod); if (t.a < .003) continue;
        float e = 1.6, hx = tex(i, q + vec2(e, 0), lod).a - tex(i, q - vec2(e, 0), lod).a, hy = tex(i, q + vec2(0, e), lod).a - tex(i, q - vec2(0, e), lod).a; vec3 n = vec3(-vec2(M[i].x * hx + M[i].z * hy, M[i].y * hx + M[i].w * hy) / mag * TALL / (2. * e), 1.); n.xy += extra[i].zw; float a = smoothstep(.004, .035, t.a);
        float own = 0.; for (int j = 1; j < 5; j++) { float r = float(j * j) * 1.5; own = max(own, smoothstep(.3, 2., (tex(i, q + (M[i].xz * S.x + M[i].yw * S.y) / .846 * r, lod + float(j) * .4).a - t.a) * TALL - r * .63)); }
        float sunny = day(p, z); vec3 T = lin(t.rgb), l = lamp(n, sunny * (1. - .75 * own), above(i, p, z), hollow(i, p, z)); float solid = size[i].w;
        // A petal is lit from both sides: what shines on it, and what comes up through it from the paper.
        vec3 c = T * l * mix(.80, 1., solid) + T * T * vec3(.10, .09, .08) * sunny * (1. - solid); float fr = pow(1. - clamp(normalize(n).z, 0., 1.), 2.); c += vec3(.05) * fr * sunny;
        got += left * a * c * mix(.86, 1., solid); left *= mix(vec3(1), T * .34 * (1. - solid), a); if (max(left.r, max(left.g, left.b)) < .01) return got; continue;
      }
      // Sheets.
      Turned t = turned(i, q); if (t.side == 0.) continue; float edge = PX * .6; float in_ = box(t.q, size[i].xy, edge); if (k == ${SCREEN}) { vec2 r = abs(t.q - size[i].xy * .5) - size[i].xy * .5 + 26.; in_ = smoothstep(edge, -edge, length(max(r, 0.)) + min(max(r.x, r.y), 0.) - 26.); } if (in_ < .02) continue;
      float lod = log2(max(PX * size[i].z, 1.)) - .45; vec4 a = tex(i, t.q, t.side > 0. ? lod : 3.); vec3 n = vec3(0, 0, 1); float own = 0., seen_ = day(p, z + t.high); vec3 base;
      vec4 g = rgh(t.q * 1.3 + float(i) * 31.), G = rgh(t.q * .11 + float(i) * 77.); 
      if (k == ${SCREEN}) { base = lin(a.rgb) * vec3(.93, .945, .965); n.xy = vec2(0); }
      else if (k == ${COVER}) { base = (t.side > 0. ? lin(a.rgb) : vec3(.97)) * mix(vec3(.80, .845, .88), vec3(.86, .89, .91), g.b); n.xy = (rgh(t.q * 1.9).rg - .5) * .20 + (G.rg - .5) * .10; }
      else {
        base = vec3(.905, .925, .945) * (.965 + .05 * g.b); if (k == ${BLOTTER}) base = vec3(.66, .73, .80) * (.88 + .2 * rgh(t.q * 2.3).b); n.xy = (rgh(t.q * 2.1 + 9.).rg - .5) * (k == ${BLOTTER} ? .30 : .085) + (G.rg - .5) * .10;
        // Cotton threads in the sheet, and what the plant has left on it.
        if (t.side > 0.) {
          float e = 1.1, press_ = k == ${BLOTTER} ? extra[i].w : 1.; if (k == ${SHEET}) base *= lin(a.rgb) * mix(vec3(1), vec3(.965, .94, .87), smoothstep(.0, .05, tex(i, t.q + 3., 5.).a) * .8);
          float L = k == ${BLOTTER} ? 3.4 : max(lod, 0.); e *= exp2(L) / size[i].z; float gx = tex(i, t.q + vec2(e, 0), L).a - tex(i, t.q - vec2(e, 0), L).a, gy = tex(i, t.q + vec2(0, e), L).a - tex(i, t.q - vec2(0, e), L).a; n.xy -= vec2(gx, gy) * TALL / (2. * e) * press_ * (k == ${BLOTTER} ? 1.6 : .55);
          if (k == ${SHEET}) for (int j = 1; j < 6; j++) { float r = float(j * j) * .8; own = max(own, smoothstep(.15, 1.1, (tex(i, t.q + S.xy / .846 * r, lod + float(j) * .35).a - a.a) * TALL - r * .63)); }
        } else base *= mix(vec3(1), lin(a.rgb), .10);
        if (k == ${BLOTTER}) { vec4 ink = tex(i, t.q, lod); base *= lin(ink.rgb); }
      }
      if (t.lean > 0.) n = normalize(n) + vec3(curl[i].zw * (t.side > 0. ? -1. : 1.) * sin(t.lean) * 1.2, 0.);
      vec3 lift = above(i, p, z); float open_ = hollow(i, p, z);
      if (curl[i].y > 0. && t.high == 0.) { vec2 w = size[i].xy; float s = dot(q, curl[i].zw) - curl[i].x, R = curl[i].y; vec2 b = q + curl[i].zw * (3.14159 * R - 2. * s); float over = max(max(b.x - w.x, -b.x), max(b.y - w.y, -b.y)); lift *= mix(1., .25, exp(-max(over, 0.) / (R * 1.3))); open_ *= mix(1., .6, exp(-max(over, 0.) / R)); }
      vec3 c = base * lamp(n, seen_ * (1. - .82 * own), lift, open_); if (k == ${SCREEN}) c += base * .05;
      if (t.side < 0.) c += base * vec3(.16, .13, .09) * seen_ * sin(t.lean);
      got += left * in_ * c; left *= 1. - in_; if (left.g < .02) return got;
    }
    vec2 p = o.xy + d.xy * o.z / -d.z; vec3 n, b = linen(p, n); vec3 l = lamp(n, day(p, 0.), above(-1, p, 0.), hollow(-1, p, 0.)); l = mix(l, vec3(dot(l, vec3(.4, .5, .1))) * vec3(1.05, .97, .9), .6); return got + left * b * l; // yellow under a blue sky would be olive; cloth throws its own colour back
  }
  void main() {
    vec2 s = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y) - vec2(${W / 2}., ${H / 2}.); float spin = h1(gl_FragCoord.xy + 3.) * 6.2832; vec3 sum = vec3(0); PX = eyeA.z / F;
    for (int j = 0; j < count; j++) {
      float k = (float(j) + .5) / float(count), an = float(j) * 2.39996 + spin, m = fract(k * 5.618 + spin * .16); vec2 disc = vec2(cos(an), sin(an)) * sqrt(k);
      for (int i = 0; i < ${N}; i++) { M[i] = mix(mA[i], mB[i], m); O[i] = mix(oA[i], oB[i], m); } mat3 R = rotA * (1. - m) + rotB * m; vec3 o = mix(eyeA, eyeB, m), d = R * vec3((s + disc * .72) / F, -1.);
      float a2 = an * 1.7 + 1.; vec3 to = o + d * (o.z - lens.y) / -d.z, u = R * vec3(vec2(cos(a2), sin(a2)) * sqrt(fract(k * 7.31 + .5 * spin)) * lens.x, 0.); o += u; WIDE = vec2(cos(an * 1.31 + 2.), sin(an * 1.31 + 2.)) * sqrt(fract(k * 3.77 + spin * .4)) * .17; sum += seen(o, to - o);
    }
    vec3 c = sum / float(count); vec2 v = s / vec2(${W}., ${H}.); c *= 1. - .22 * dot(v, v); c = c * 1.06 + .004; c = mix(vec3(dot(c, vec3(.25, .65, .1))), c, .97); c = c / (1. + max(c - .72, 0.) * .55);
    vec3 e = mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); float g = h1(floor(gl_FragCoord.xy / 1.6) + seed) + h1(gl_FragCoord.xy + seed * 1.7) - 1.; colour = vec4(clamp(e + g * .017 * (1. - .6 * e.g), 0., 1.), 1);
  }`;
const prog = (() => { const p = gl.createProgram(), add = (kind, s) => { const x = gl.createShader(kind); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); };
  add(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }"); add(gl.FRAGMENT_SHADER, LIGHT); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; })(), at = (n) => gl.getUniformLocation(prog, n);
gl.useProgram(prog); gl.bindVertexArray(gl.createVertexArray()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
function texture(image, wrap = gl.CLAMP_TO_EDGE, w = image.width, h = image.height) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, image.data ?? image); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}
// Four kinds of roughness in one picture that repeats: two for slopes, one for clouds and one for fibres.
const ROUGH = (() => {
  const n = 512, d = new Uint8Array(n * n * 4), r = dice(31), grid = Float32Array.from({ length: 65536 }, r), s = (f) => f * f * (3 - 2 * f), val = (x, y, m, o) => { const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j), q = (a, b) => grid[(((b % m) + o * 7) & 255) * 256 + (((a % m) + o * 13) & 255)]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); };
  const sum = (x, y, o) => val(x / 16, y / 16, 32, o) * .45 + val(x / 8, y / 8, 64, o + 3) * .28 + val(x / 4, y / 4, 128, o + 6) * .17 + val(x / 2, y / 2, 256, o + 9) * .1;
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { d[k] = 255 * sum(x, y, 1); d[k + 1] = 255 * sum(x, y, 5); d[k + 2] = 255 * val(x / 2, y / 2, 256, 20) * .6 + 255 * .4 * val(x / 8, y / 2, 64, 24); d[k + 3] = 255 * val(x / 32, y / 32, 16, 9); }
  return texture({ data: d }, gl.REPEAT, n, n);
})();
// The window of that morning: panes, a climbing plant outside, all of it out of focus. It repeats every 2600 units.
const WINDOW = (() => {
  const n = 512, c = new OffscreenCanvas(n, n), g = c.getContext("2d", { willReadFrequently: true }), all = (f) => { for (const x of [-n, 0, n]) for (const y of [-n, 0, n]) { g.save(); g.translate(x, y); f(dice(19)); g.restore(); } }; g.fillStyle = "#000"; g.fillRect(0, 0, n, n);
  g.filter = "blur(2.6px)"; g.fillStyle = "#fff"; all(() => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.fillRect(i * n / 3 + 5, j * n / 2 + 4, n / 3 - 10, n / 2 - 8); });
  g.filter = "blur(3.6px)"; g.fillStyle = "rgba(0,0,0,.78)"; g.strokeStyle = "rgba(0,0,0,.6)"; all((r) => { for (let k = 0; k < 7; k++) { let x = 250 + r() * 260, y = k * 73 + r() * 40, a = 2.2 + r(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); const at = []; for (let i = 0; i < 13; i++) { a += (r() - .5) * .8; x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); at.push([x, y, a]); } g.stroke(); for (const [x, y, a] of at) for (const s of [-1, 1]) if (r() < .72) { g.save(); g.translate(x, y); g.rotate(a + s * (.7 + r() * .5)); const l = 13 + r() * 12; g.beginPath(); g.ellipse(l, 0, l * .8, l * .36, 0, 0, TAU); g.fill(); g.restore(); } } });
  return texture(g.getImageData(0, 0, n, n), gl.REPEAT);
})();

// A camera over the table: what it looks at, dots for a unit there, turns in degrees.
function eye({ x, y, near = 1, up = 0, side = 0, turn = 0 }) {
  const [a, b, c] = [up, side, turn].map((d) => d * Math.PI / 180), R = (v) => { let [x, y, z] = v; [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)]; return [x, y, z]; };
  const m = [R([1, 0, 0]), R([0, 1, 0]), R([0, 0, 1])], D = 2900 / near; return { at: [x + m[2][0] * D, y + m[2][1] * D, m[2][2] * D], m: m.flat() };
}
// Where a thing lies: its corner, its turn about `mid` (in its own units), its size and lift; from the table to the thing.
function lie({ x = 0, y = 0, z = 0, turn = 0, big = 1, mid = [0, 0], flat = [1, 1] }) { const c = Math.cos(turn), s = Math.sin(turn), [a, b] = mid; return { m: [c / big / flat[0], s / big / flat[0], -s / big / flat[1], c / big / flat[1]], o: [x + a - big * (c * a * flat[0] - s * b * flat[1]), y + b - big * (s * a * flat[0] + c * b * flat[1]), z, 0] }; }
function shoot(a, b, { lens = [0, 0], sun = [0, 0, 1, 0, 0], count = 12, seed = 0 }) {
  const E = [a, b].map((s) => eye(s.camera)); gl.viewport(0, 0, W, H); gl.uniform3fv(at("eyeA"), E[0].at); gl.uniform3fv(at("eyeB"), E[1].at); gl.uniformMatrix3fv(at("rotA"), false, E[0].m); gl.uniformMatrix3fv(at("rotB"), false, E[1].m);
  const all = (n, f) => gl.uniform4fv(at(n), Array.from({ length: N }, (_, i) => f(a.things[i], b.things[i])).flat()), none = [0, 0, 0, 0]; gl.uniform1iv(at("kind"), Array.from({ length: N }, (_, i) => a.things[i]?.kind ?? 0));
  all("mA", (p) => p ? lie(p).m : none); all("mB", (_, q) => q ? lie(q).m : none); all("oA", (p) => p ? lie(p).o : none); all("oB", (_, q) => q ? lie(q).o : none); all("size", (p) => p ? [p.w, p.h, p.dots ?? 1, p.solid ?? 0] : none);
  all("curl", (p) => p?.fold ? [p.fold.at, p.fold.round, Math.cos(p.fold.lean), Math.sin(p.fold.lean)] : none); all("extra", (p) => p ? [p.slit ?? 0, p.slit != null ? 1 : 0, p.tip?.[0] ?? 0, p.press ?? p.tip?.[1] ?? 0] : none);
  gl.uniform4f(at("lens"), lens[0], lens[1], 0, 0); gl.uniform4f(at("sun"), ...sun.slice(0, 4)); gl.uniform1f(at("haze"), (sun[4] ?? 0) * 7); gl.uniform1f(at("seed"), seed); gl.uniform1i(at("count"), count);
  for (let i = 0; i < N + 2; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, i < N ? a.things[i]?.plate ?? ROUGH : i === N ? WINDOW : ROUGH); gl.uniform1i(at(i < N ? "tex" + i : i === N ? "window_" : "rough"), i); }
  gl.enable(gl.SCISSOR_TEST); const dot = new Uint8Array(4); for (let i = 0; i < 24; i++) { gl.scissor(0, i * H / 24, W, H / 24); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(W / 2, i * H / 24 + 40, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || dot[0] + dot[1] + dot[2] < 6) throw new Error("the graphics card gave a black strip"); } gl.disable(gl.SCISSOR_TEST); gl.finish();
}
// ---- THE PLATES ---- each painted when it is first needed; the oldest are given back.
const WINDOWS = { x: 60, y: 440, w: 960, h: 1640 }, ALBUM = { x: 1110, y: 330 }, GROWS = { x: 190, y: 352 }, SLIT = 1648;
const blank = (T, U) => {}, DARK = [22, 44, 40];
function browser(T, address, body) {
  const { w, h } = WINDOWS; T.globalCompositeOperation = "source-over"; T.fillStyle = "#fdfdfe"; T.fillRect(0, 0, w, h); T.fillStyle = "#dfe5ec"; T.fillRect(0, 0, w, 92); T.fillStyle = "#c3ccd6"; T.fillRect(0, 91, w, 1);
  ["#f0705c", "#f2bd3f", "#59b96a"].forEach((c, i) => { T.fillStyle = c; T.beginPath(); T.arc(44 + i * 36, 46, 11.5, 0, TAU); T.fill(); }); T.fillStyle = "#fdfdfe"; T.beginPath(); T.roundRect(162, 18, w - 192, 56, 28); T.fill(); T.fillStyle = "#39434f"; spaced(T, address, 192, 57, 32, 0, ""); body();
}
const SHEETS = { bread: (T, U) => bread(T, U, 1), grass, chair, map };
const PLATES = {
  title: [1080, 330, 1.4, (T) => { T.fillStyle = rgb(DARK); SAYS.title.forEach((s, i) => spaced(T, s, 60, 122 + i * 122, 116, -.028)); }],
  years: [900, 170, 1.2, (T) => { T.fillStyle = rgb(DARK); spaced(T, SAYS.years, 4, 100, 92, -.02); }],
  page: [WINDOWS.w, WINDOWS.h, 1.4, (T) => browser(T, "slowloaf.example", () => {
    T.fillStyle = "#20262c"; spaced(T, "Slow", 44, 200, 74, -.02); spaced(T, "bread", 44, 274, 74, -.02); T.fillStyle = "#6b7681"; spaced(T, "by Ida", 46, 326, 36, 0, "italic");
    T.fillStyle = "#39434f"; const foot = GROWS.x + 312 - WINDOWS.x; [["Ida began this loaf in", "1961 and says that"], ["it is nearly ready.", "Do not press it to"], ["the ear, it is asleep.", "She has had offers."], ["Serves", "one, if one is Ida."]].forEach(([a, b], i) => { const y = SLIT - WINDOWS.y + 34 + i * 54; spaced(T, a, foot - 46 + Math.abs(i - 1) * 8, y, 38, 0, "", "right"); spaced(T, b, foot + 42 - Math.abs(i - 1) * 6, y, 38, 0, ""); }); T.fillStyle = "rgba(40,50,60,.34)"; T.beginPath(); T.ellipse(foot, SLIT - WINDOWS.y + 2, 34, 6, 0, 0, TAU); T.fill();
  })],
  gone: [WINDOWS.w, WINDOWS.h, 1.4, (T) => browser(T, "fromourkitchen.example", () => { T.fillStyle = "#20262c"; spaced(T, "Not found.", 44, 214, 92, -.02); T.fillStyle = "#6b7681"; spaced(T, "This page is no longer here,", 46, 276, 40, 0, ""); spaced(T, "or anywhere.", 46, 326, 40, 0, ""); })],
  fresh: [SW, SH, 1.6, (T, U) => bread(T, U, 0)],
  blotter: [SW + 60, SH + 60, 1.2, (T, U) => { U.save(); T.save(); T.translate(30, 30); U.translate(30, 30); bread(T, U, 0); T.restore(); U.restore(); T.globalCompositeOperation = "source-over"; T.fillStyle = "#fff"; T.fillRect(0, 0, 2000, 2000); T.globalCompositeOperation = "multiply"; }],
  press: [900, 260, 1.3, (T) => { T.fillStyle = rgb(DARK); spaced(T, SAYS.press[0], 0, 100, 104, -.025); spaced(T, SAYS.press[1], 0, 214, 104, -.025); }],
  there: [500, 140, 1.3, (T) => { T.fillStyle = rgb(DARK); spaced(T, SAYS.press[2], 0, 100, 104, -.025); }],
  cover: [SW + 40, SH + 40, 1.2, (T, U) => { T.fillStyle = "#e9b71c"; T.fillRect(0, 0, 118, 1600); T.fillStyle = "rgba(90,60,0,.4)"; T.fillRect(117, 0, 2, 1600); for (const [a, b, c, d, e, f] of [[1040, 0, 1040, 150, 890, 0], [1040, 1600, 1040, 1450, 890, 1600]]) { trace(T, [[a, b], [c, d], [e, f]], 1); T.fillStyle = "#e9b71c"; T.fill(); T.strokeStyle = "rgba(90,60,0,.4)"; T.lineWidth = 2; T.stroke(); }
    T.globalCompositeOperation = "source-over"; T.fillStyle = "#fbfaf5"; T.fillRect(212, 280, 730, 560); U.fillStyle = high(.06); U.fillRect(212, 280, 730, 560); T.strokeStyle = T.fillStyle = rgb(DARK); T.lineWidth = 2; T.strokeRect(228, 296, 698, 528); T.lineWidth = 1; T.strokeRect(235, 303, 684, 514); T.globalCompositeOperation = "multiply"; SAYS.cover.forEach((s, i) => spaced(T, s, 274, 430 + i * 106, 96, -.025)); spaced(T, "Posy", 274, 770, 60, -.01); spaced(T, "Nos. 1 to 240", 886, 768, 40, 0, "", "right"); }],
  poppy: [1000, 1160, 1.8, (T, U) => { poppy(T, U); tag(T, U); }],
  hand: [220, 270, 2, (T, U) => { for (const g of [T, U]) { g.beginPath(); g.moveTo(74, 150); g.lineTo(74, 40); g.bezierCurveTo(74, 12, 112, 12, 112, 40); g.lineTo(112, 102); g.bezierCurveTo(114, 86, 146, 88, 146, 108); g.bezierCurveTo(150, 94, 178, 98, 177, 118); g.bezierCurveTo(184, 108, 206, 114, 204, 134); g.lineTo(202, 186); g.bezierCurveTo(200, 212, 188, 220, 184, 246); g.lineTo(92, 246); g.bezierCurveTo(86, 214, 48, 184, 26, 152); g.bezierCurveTo(12, 130, 38, 114, 54, 130); g.closePath(); } U.fillStyle = U.strokeStyle = high(.6); U.lineWidth = 9; U.stroke(); U.fill(); T.globalCompositeOperation = "source-over"; T.fillStyle = "#fff"; T.fill(); T.strokeStyle = "#17201f"; T.lineWidth = 9; T.stroke(); T.lineWidth = 6; for (const x of [112, 146, 177]) { T.beginPath(); T.moveTo(x, 120); T.lineTo(x, 160); T.stroke(); } }],
  nothing: [8, 8, 1, blank],
  ...Object.fromEntries(Object.entries(SHEETS).map(([k, f]) => [k, [SW, SH, 1.6, (T, U) => { f(T, U); label(T, U, LABELS[k], 412, 1160); stamp(T, 868, 104, .07 + .03 * Math.sin(LABELS[k].no)); }]])),
};
const kept = new Map();
function get(name) { let p = kept.get(name); if (p) kept.delete(name); else { const [w, h, k, f] = PLATES[name]; p = { plate: texture(plate(w, h, k, f)), w, h, dots: k }; if (kept.size > 9) { const [old, q] = kept.entries().next().value; gl.deleteTexture(q.plate); kept.delete(old); } } kept.set(name, p); return p; }
// What changes in every frame is small and painted anew, once a frame, though the shutter asks for the scene twice.
const fleeting = new Map(), now = (name, w, h, k, f) => { if (!fleeting.has(name)) fleeting.set(name, { plate: texture(plate(w, h, k, f)), w, h, dots: k }); return fleeting.get(name); };

// ---- WHO IS WHERE ----
const mixed = (a, b, k) => Object.fromEntries(Object.keys({ ...a, ...b }).map((n) => [n, n === "near" ? a.near * (b.near / a.near) ** k : mix(a[n] ?? 0, b[n] ?? 0, k)]));
// CAMERA: [time, view]. Between two views it glides, and slows at both ends.
const A = ALBUM, G = { x: A.x + 20, y: A.y + SH + 236 }, VIEW = [
  [0, { x: 540, y: 966, near: 1, up: 0 }], [FLY - .15, { x: 546, y: 950, near: 1.02, up: 2 }], [LAID + .2, { x: A.x + 500, y: A.y + 770, near: 1.0, up: 2 }], [THERE + .3, { x: A.x + 500, y: A.y + 772, near: 1.03, up: 0 }],
  [OFF + .6, { x: A.x + 478, y: A.y + 730, near: 1.24, up: 4 }], [OFF + 2.1, { x: A.x + 572, y: A.y + 970, near: 1.26, up: 4 }], [TURN[0] - .1, { x: A.x + 572, y: A.y + 974, near: 1.26, up: 4 }], [TURN[0] + 1, { x: A.x + 502, y: A.y + 866, near: 1.04, up: 2 }], [TURN[1], { x: A.x + 502, y: A.y + 872, near: 1.06, up: 0 }],
  [TURN[1] + .9, { x: A.x + 502, y: A.y + 870, near: 1.05, up: 0 }], [TURN[2] - .3, { x: A.x + 530, y: A.y + 910, near: 1.1, up: 4 }], [TURN[2] + .9, { x: A.x + 494, y: A.y + 850, near: 1.08, up: 2 }], [CLOSE - .3, { x: A.x + 500, y: A.y + 872, near: 1.05, up: 0 }],
  [CLOSE + 1.0, { x: A.x + 502, y: A.y + 806, near: .97, up: 0 }], [SLIP - .25, { x: A.x + 502, y: A.y + 800, near: .98, up: 0 }], [LANDS + .4, { x: A.x + 500, y: G.y + 850, near: 1, up: 2 }], [LANDS + 1.2, { x: A.x + 500, y: G.y + 850, near: 1.01, up: 1 }], [WRITE + .3, { x: A.x + 592, y: G.y + 1000, near: 1.28, up: 3 }], [FINE + .55, { x: A.x + 594, y: G.y + 1004, near: 1.28, up: 3 }], [FINE + 1.7, { x: A.x + 506, y: G.y + 868, near: 1.045, up: 0 }], [stage.duration + .6, { x: A.x + 506, y: G.y + 866, near: 1.06, up: 0 }],
];
const camera = (t) => { const i = Math.max(1, VIEW.findIndex(([b]) => b > t)), j = VIEW.findIndex(([b]) => b > t) < 0 ? VIEW.length - 1 : i, [a, p] = VIEW[j - 1], [b, q] = VIEW[j], k = clamp((t - a) / (b - a)); return mixed(p, q, k * k * (3 - 2 * k)); };

// A leaf of the album turns to the left: the line where it bends runs from the right edge to beyond the left one.
const turning = (k) => ({ at: mix(SW + 60, -420, k), round: mix(60, 150, Math.sin(Math.PI * clamp(k))), lean: .10 * Math.sin(Math.PI * k) + .05 });
const LIES = { nothing: [0, 0, 0], bread: [0, 0, 0], grass: [7, 5, .004], chair: [-5, 9, -.005], map: [4, 2, .003], pile: [12, 15, .007] };
const inAlbum = (name, z = 0) => ({ kind: SHEET, ...get(name), x: A.x + LIES[name][0], y: A.y + LIES[name][1], turn: LIES[name][2], mid: [500, 780], z });
const pile = () => ({ kind: SHEET, ...get("nothing"), w: SW, h: SH, x: A.x + LIES.pile[0], y: A.y + LIES.pile[1], turn: LIES.pile[2], mid: [500, 780], z: 0 });
const FOOT = [312, 1290];
function picked(t) { // the flower on its way: it holds on, gives, is free, is carried over and laid down
  const tug = run(t, PICK + .12, POP) * 16, out = clamp((t - POP) / .55), free = 1 - (1 - out) ** 3, fly = run(t, FLY - .1, LAID + .05), sway = Math.sin(clamp((t - POP) / 1.4) * TAU * 1.1) * .035 * (1 - clamp((t - POP) / 1.7)) * (t > POP ? 1 : 0), lay = ease(clamp((t - LAID + .5) / .5));
  return { x: mix(GROWS.x + free * 34, A.x + LIES.bread[0], fly), y: mix(GROWS.y - tug - free * 318, A.y + LIES.bread[1], fly) + 30 * Math.sin(Math.PI * fly), z: mix(20, 1.5, lay) + tug * .6 + 170 * free * (1 - lay), turn: sway - .07 * free * (1 - fly) - .16 * Math.sin(Math.PI * fly) };
}
function finger(t) { // the hand of the pointer: comes from below, takes the stem, lets go when the flower lies
  const f = picked(t), k = run(t, .25, PICK), grip = [f.x + 372, f.y + 1130], off = run(t, LAID - .02, LAID + .5), rest = t < PICK ? [GROWS.x + 372, GROWS.y + 1130] : grip, from = [980, 1990]; return { x: mix(from[0], rest[0], k) + off * 700 - 92, y: mix(from[1], rest[1], k) + 60 * Math.sin(Math.PI * k) + off * 620 - 26, z: 46 + (t > POP ? f.z * .9 : 0) + 40 * (1 - run(t, PICK - .2, PICK)) + off * 60, turn: -.22 };
}
function crumbs(t) { // commas and full stops that hung on the roots
  const r = dice(4), s = t - POP - .12, all = Array.from({ length: 15 }, (_, i) => { const born = r() * .38, x = 300 + (r() - .5) * 330, y = 330 + r() * 60, a = r() * TAU, v = 90 + r() * 260, fall = .3 + r() * .22, c = ",.,;.,"[i % 6], z = 40 + r() * 34, k = clamp((s - born) / fall); return { on: s > born, x: x + Math.cos(a) * v * (1 - (1 - k) ** 2) * .7, y: y + Math.sin(a) * v * .55 * (1 - (1 - k) ** 2) + k * 70, turn: a + k * 5, c, z }; });
  return { kind: LOOSE, solid: 1, x: 200, y: 1330, z: 1, ...now("crumbs", 700, 640, 1, (T, U) => { for (const q of all) if (q.on) for (const g of [T, U]) { g.save(); g.translate(q.x, q.y); g.rotate(q.turn); g.fillStyle = g === U ? high(.3) : "#1c2429"; g.font = `bold ${q.z}px ${FACE}`; g.fillText(q.c, -6, 6); g.restore(); } }) };
}
function falls(t) { // the poppy slides out from under the cover, sails, and lies down on the page that is no more
  const k = clamp((t - SLIP) / (LANDS - SLIP)), go = ease(k) * .55 + k * .45, up = Math.sin(Math.PI * k ** 1.15) * 150, s = 1 - k; return { x: mix(A.x - 6, G.x - 14, ease(k)) + 30 * Math.sin(k * 5) * s * k, y: mix(A.y + 330, G.y + 330, go), z: 2 + up, turn: -.03 - .24 * Math.sin(k * 5) * s * Math.min(1, k * 4), flat: [1 - .2 * Math.sin(k * 7) ** 2 * Math.sin(Math.PI * k), 1], tip: [.5 * Math.sin(k * 7) * Math.sin(Math.PI * k), .2 * Math.sin(k * 5) * Math.sin(Math.PI * k)], mid: [460, 560] };
}
function scene(t) {
  const page = { kind: SCREEN, x: WINDOWS.x, y: WINDOWS.y, z: 5 }, print = (n, x, y, z = 0) => ({ kind: PRINT, says: n, ...get(n), x, y, z });
  if (t < BLOT) { // the page, and the empty sheet beside it
    const f = picked(t), list = [{ ...pile(), z: 1 }, print("title", 0, 40), { ...page, ...get("page") }]; if (t > POP + .1 && t < FLY + .9) list.push(crumbs(t));
    list.push({ kind: LOOSE, solid: .72, ...get("fresh"), ...f, mid: FOOT, ...(t < POP + .62 ? { slit: SLIT } : {}) }); if (t < LAID + .5) list.push({ kind: LOOSE, solid: 1, ...get("hand"), ...finger(t) }); return list;
  }
  if (t < TURN[0]) { // the drying sheet comes down, and goes, and the flower is flat, dry and named
    const down = run(t, BLOT - .02, DOWN), up = run(t, OFF, OFF + .45), press = ease((t - DOWN + .1) / .5), list = [pile()];
    list.push(t < DOWN + .3 ? inAlbum("nothing") : inAlbum("bread")); if (t < DOWN + .3) { Object.assign(list[1], { w: SW, h: SH }); list.push({ kind: LOOSE, solid: .72, ...get("fresh"), ...picked(9), mid: FOOT }); }
    if (t < OFF + .5) { const z = 4 + 420 * (1 - down) + 460 * up, x = A.x - 30 + 900 * (1 - down) - 120 * up, y = A.y - 30 - 1500 * up, turn = .05 * (1 - down) - .04 * up, on = (n, a, b) => ({ ...print(n, x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn), z), turn }); list.push({ kind: BLOTTER, ...get("blotter"), x, y, z, turn, press }, on("press", 90, 1010)); if (t > THERE - .001) list.push(on("there", 90, 1254)); } return list;
  }
  const names = ["bread", "grass", "chair", "map"], i = t < TURN[1] ? 0 : t < TURN[2] ? 1 : 2, k = (t - TURN[i]) / .85;
  if (t < CLOSE) return [pile(), inAlbum(names[i + 1]), ...(k < 1 ? [{ ...inAlbum(names[i], .5), fold: turning(1 - (1 - k) ** 2) }] : [])];
  // Shut, for some years; then opened a hand's breadth.
  const shut = 1 - run(t, CLOSE, CLOSE + .85) + .34 * run(t, OPEN, OPEN + .5), cover = { kind: COVER, ...get("cover"), x: A.x - 20, y: A.y - 20, z: 9, ...(shut > .001 ? { fold: { at: mix(SW + 60, -560, shut), round: 60 + 150 * Math.min(1, shut * 3), lean: .06 } } : {}) }, last = t < YEARS ? inAlbum("map") : { ...inAlbum("nothing"), w: SW, h: SH }, list = [pile(), last];
  if (t > OPEN) { const f = { kind: LOOSE, solid: .12, ...get("poppy"), ...falls(t) }; list.splice(0, 2, { ...page, ...get("gone"), x: G.x, y: G.y }, last, f); if (t > WRITE) list.push({ ...f, kind: PRINT, says: "note", ...now("note", TAG.w, 130, 1.8, (T) => note(T, clamp((t - WRITE) / 1.05), clamp((t - FINE) / .55))), x: f.x + TAG.x, y: f.y + TAG.y + 250, mid: [460 - TAG.x, 560 - TAG.y - 250] }); }
  if (t > YEARS && t < SLIP + .3) list.unshift(print("years", A.x - 16, A.y - 164)); if (t < LANDS + .2) list.push(cover); return list;
}
// The morning goes by. Some years of it go by as haze: single shadows racing over the cover would only flicker.
// For the same reason a small cloud passes whenever the camera travels far.
function light(t) { const s = clamp((t - SPIN) / (OPEN - .1 - SPIN)), go = ease(s), haze = ease(s / .28) * ease((1 - s) / .28); return [40 + t * 5 + go * 2130, 30 + t * 3, 1 - .16 * haze - .22 * haze * Math.sin(go * TAU * 1.5) ** 2, .1 + .55 * go, Math.max(haze, .62 * cloud(t, FLY - .1, DOWN + .3), .8 * cloud(t, SLIP - .15, LANDS + .1))]; }
const cloud = (t, a, b) => ease(clamp((t - a) / .5)) * ease(clamp((b + .4 - t) / .6));
const lensAt = (t) => { const high_ = t < BLOT ? picked(t).z : t > SLIP && t < LANDS ? falls(t).z : 0; return [9 + high_ * .3, high_ * .9]; };

// The large words lie on the table as things of their own, so `check` can take them away and see what they change; of the others it gets the times.
const WORDS = [["title", SAYS.title, 0, BLOT], ["press", SAYS.press.slice(0, 2), DOWN - .05, OFF + .45], ["there", [SAYS.press[2]], THERE, OFF + .45], ["years", [SAYS.years], YEARS, SLIP + .3], ["note", SAYS.note, WRITE + 1.05, 99]], TIMES = [[SAYS.cover, CLOSE + .8, OPEN + .2], [["Not found."], LANDS, WRITE - .2]];
stage.draw((t) => {
  const told = new Set(["note"]); for (const [n, words, from, to] of WORDS) if (t >= from && t < to) { told.delete(n); stage.says(words.join(" "), () => told.add(n)); } for (const [words, from, to] of TIMES) if (t >= from && t < to) stage.says(words.join(" "));
  const f = Math.floor(t * stage.fps + .01), t0 = f / stage.fps, t1 = t0 + .5 / stage.fps, seen = (q) => !q.says || told.has(q.says), a = scene(t0).filter(seen); let b = scene(t1).filter(seen); if (b.length !== a.length) b = a;
  shoot({ camera: camera(t0), things: a }, { camera: camera(t1), things: b }, { lens: lensAt(t0), sun: light(t0), seed: f % 97, count: 14 }); for (const p of fleeting.values()) gl.deleteTexture(p.plate); fleeting.clear();
});
