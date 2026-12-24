const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, part = (t, a, b) => soft((t - a) / (b - a));
const dice = (n) => { let s = Math.imul(n + 11, 0x9E3779B1); s ^= s >>> 15; s = Math.imul(s, 0x85EBCA6B); s ^= s >>> 13; return (s >>> 0) / 4294967296; };

// ======== When. ========
const AT = { saw: 0.7, open: 2.3, laptop: 5, key: 8.4, press: 9.5, inside: 11.8, seal: 13.4, room: 16.6, cable: 21, glass: 25, hall: 30, door: 31.4, rack: 38.4, tray: 44, numbers: 46.4, chip: 51.6, deep: 57, read: 58, word: 63, home: 70, stream: 70.2, all: 76.4, end: 80 };

// ======== The drawing kit: a parallel view, so that one drawing serves every distance. x runs along the front,
// ======== y towards us, z up; all in metres. ========
const TURN = 25 * Math.PI / 180, TILT = 20 * Math.PI / 180, MID = [960, 468];
const VX = [Math.cos(TURN), Math.sin(TURN) * Math.sin(TILT)], VY = [-Math.sin(TURN), Math.cos(TURN) * Math.sin(TILT)], VZ = -Math.cos(TILT);
const flat = ([x, y, z]) => [x * VX[0] + y * VY[0], x * VX[1] + y * VY[1] + z * VZ];
const cam = { x: 0, y: 0, zoom: 100 };
const on = (p) => { const f = flat(p); return [MID[0] + (f[0] - cam.x) * cam.zoom, MID[1] + (f[1] - cam.y) * cam.zoom]; };
const art = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }), c = art.getContext("2d", { willReadFrequently: true });
const INK = "31, 42, 54", OUT = [203, 219, 232], IN = [249, 238, 208], CUT = [247, 186, 40], STEEL = [176, 190, 202], DARK = [74, 92, 110], BOARD = [132, 176, 146], COPPER = [214, 142, 96], COLD = [112, 186, 210], WARM = [60, 112, 158], WOOD = [221, 186, 138], CHIP = [160, 158, 184], RED = "#d92b1c", RUBBER = [122, 138, 152], WHITE = [240, 243, 244], EARTH = [226, 196, 142];
const PAPER = [244, 245, 242]; let bare = 0; const pen = (a) => `rgba(${INK}, ${a * (1 - .91 * bare)})`;                              // how much of the colour is off: in flight only pale lines stay
const tone = (col, k) => `rgb(${col.map((v, i) => Math.round(mix(clamp(v * k, 0, 255), PAPER[i], bare))).join()})`;
const box2 = (q) => { let a = 1e9, b = 1e9, x = -1e9, y = -1e9; for (const p of q) { a = Math.min(a, p[0]); x = Math.max(x, p[0]); b = Math.min(b, p[1]); y = Math.max(y, p[1]); } return [a, b, x, y]; };
const EDGE = [-80, -80, 2000, 1160], out = (b) => b[2] < EDGE[0] || b[0] > EDGE[2] || b[3] < EDGE[1] || b[1] > EDGE[3];
const trim = (q) => { for (const [k, side, s] of [[0, EDGE[0], 1], [0, EDGE[2], -1], [1, EDGE[1], 1], [1, EDGE[3], -1]]) { const r = []; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], da = (a[k] - side) * s, db = (b[k] - side) * s; if (da >= 0) r.push(a); if (da * db < 0) { const f = da / (da - db); r.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } q = r; if (!q.length) return q; } return q; };
// Any flat shape. The line is as heavy as the thing is large on the page, so small parts stay quiet.
function shape(points, fill, { line = 1, hatch = false, size = 0 } = {}) {
  let q = points.map(on); const b = box2(q); if (out(b)) return; const big = size || Math.max(b[2] - b[0], b[3] - b[1]); if (big < .8) return;
  if (b[0] < EDGE[0] || b[1] < EDGE[1] || b[2] > EDGE[2] || b[3] > EDGE[3]) q = trim(q); if (q.length < 3) return;
  const way = new Path2D(); q.forEach((p, i) => i ? way.lineTo(p[0], p[1]) : way.moveTo(p[0], p[1])); way.closePath(); if (fill) { c.fillStyle = fill; c.fill(way); }
  if (hatch && Math.min(b[2] - b[0], b[3] - b[1]) > 5) hatching(b, way);
  if (line && big > 2.5) { c.lineWidth = clamp(.45 + big * .006, .5, 2.4) * line; c.strokeStyle = pen(clamp(.25 + big * .02)); c.stroke(way); }
}
// The sign for "cut here": slanting lines that keep their distance on the page, however near one comes.
function hatching(b, way) {
  c.save(); c.clip(way); const step = 2 ** Math.floor(Math.log2(11 / cam.zoom) + 1), half = Math.log2(step * cam.zoom / 11), shift = (cam.x + cam.y) * cam.zoom - MID[0] - MID[1], s = step * cam.zoom / 2;
  const lo = Math.max(b[0], EDGE[0]) + Math.max(b[1], EDGE[1]), hi = Math.min(b[2], EDGE[2]) + Math.min(b[3], EDGE[3]), y0 = Math.max(b[1], EDGE[1]), y1 = Math.min(b[3], EDGE[3]);
  for (const odd of [0, 1]) { c.beginPath(); let k = Math.ceil((lo + shift) / s); if (Math.abs(k % 2) !== odd) k++; for (; k * s < hi + shift; k += 2) { const u = k * s - shift; c.moveTo(u - y0, y0); c.lineTo(u - y1, y1); } c.lineWidth = 1.1; c.strokeStyle = `rgba(120, 66, 0, ${.5 * (1 - .85 * bare) * (odd ? clamp(half * 1.6) : 1)})`; c.stroke(); }
  c.restore();
}
const near = (x, y, z, w, d, h) => { const q = [[x, y, z], [x + w, y, z], [x, y + d, z], [x + w, y + d, z], [x, y, z + h], [x + w, y, z + h], [x, y + d, z + h], [x + w, y + d, z + h]].map(on), b = box2(q); return out(b) ? 0 : Math.max(b[2] - b[0], b[3] - b[1]); };
// A block: its front, right and top. `cut` names the sides on which it was sawn: f, r, t.
function box(x, y, z, w, d, h, col, { cut = "", line = 1, front = col } = {}) {
  const big = near(x, y, z, w, d, h); if (big < 1) return; const X = x + w, Y = y + d, Z = z + h, o = (s) => ({ line, size: big * .7, hatch: cut.includes(s) });
  shape([[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], cut.includes("t") ? tone(CUT, 1.03) : tone(col, 1.08), o("t"));
  shape([[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], cut.includes("r") ? tone(CUT, .93) : tone(col, .80), o("r"));
  shape([[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], cut.includes("f") ? tone(CUT, 1) : tone(front, .96), o("f"));
}
// A shape in an upright plane that faces us, given as [x, z].
const pane = (y, points, col, o = {}) => shape(points.map(([x, z]) => [x, y, z]), Array.isArray(col) ? tone(col, o.k ?? .97) : col, o);
const slab = (y, x, z, w, h, col, o) => pane(y, [[x, z], [x + w, z], [x + w, z + h], [x, z + h]], col, o);
// Something round, along x, y or z, with its near end. `end`: a colour, or "cut".
const ROUND = { x: [[0, 1, 0], [0, 0, 1], [1, 0, 0]], y: [[1, 0, 0], [0, 0, 1], [0, 1, 0]], z: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] }, LAMP = [-.42, .55, .72];
function rod(axis, [x, y, z], long, r, col, { end = col, inner = 0, rings = 0, line = 1 } = {}) {
  const [U, V, W] = ROUND[axis], p = (a, l, k = 1) => [x + (U[0] * Math.cos(a) + V[0] * Math.sin(a)) * r * k + W[0] * l, y + (U[1] * Math.cos(a) + V[1] * Math.sin(a)) * r * k + W[1] * l, z + (U[2] * Math.cos(a) + V[2] * Math.sin(a)) * r * k + W[2] * l];
  const q = [p(0, 0), p(Math.PI, 0), p(Math.PI / 2, 0), p(-Math.PI / 2, 0), p(0, long), p(Math.PI, long), p(Math.PI / 2, long), p(-Math.PI / 2, long)].map(on), b = box2(q); if (out(b)) return; const big = Math.max(b[2] - b[0], b[3] - b[1]); if (big < 1) return;
  const w2 = flat(W), u2 = flat(U), v2 = flat(V), side = Math.atan2(v2[0] * w2[1] - v2[1] * w2[0], u2[0] * w2[1] - u2[1] * w2[0]), n = big < 14 ? 4 : big < 80 ? 7 : 12;
  // Which half looks at us: the one whose middle points our way.
  const EYE = [Math.sin(TURN) * Math.cos(TILT), Math.cos(TURN) * Math.cos(TILT), Math.sin(TILT)], normal = (a) => U.map((_, i) => U[i] * Math.cos(a) + V[i] * Math.sin(a)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; const from = dot(normal(side + Math.PI / 2), EYE) > 0 ? side : side + Math.PI;
  for (let i = 0; i < n; i++) { const a = from + Math.PI * i / n, e = from + Math.PI * (i + 1) / n + .02, m = normal((a + e) / 2); shape([p(a, 0), p(e, 0), p(e, long), p(a, long)], tone(col, .70 + .42 * Math.max(0, dot(m, LAMP))), { line: 0 }); }
  const arc = (l) => Array.from({ length: 13 }, (_, i) => p(from + Math.PI * i / 12, l)); shape([...arc(0), ...arc(long).reverse()], null, { line, size: big });
  if (big > 30) for (let i = 1; i <= rings; i++) { const s = arc(long * i / (rings + 1)); shape([...s, ...s.slice().reverse()], null, { line: .55, size: big * .5 }); }
  const disc = (k, l = long) => Array.from({ length: 28 }, (_, i) => p(i / 14 * Math.PI, l, k)); shape(disc(1), end === "cut" ? tone(CUT, .98) : tone(end, axis === "z" ? 1.08 : axis === "x" ? .84 : .98), { line, size: big, hatch: end === "cut" }); if (inner) shape(disc(inner), tone(DARK, .55), { line, size: big });
}
function tube(points, r, col, { line = 1 } = {}) {
  const w = 2 * r * cam.zoom; if (w < .25) return; const q = points.map(on); if (out(box2(q))) return; const go = () => { c.beginPath(); q.forEach((p, i) => i ? c.lineTo(clamp(p[0], -9e4, 9e4), clamp(p[1], -9e4, 9e4)) : c.moveTo(clamp(p[0], -9e4, 9e4), clamp(p[1], -9e4, 9e4))); }; c.lineJoin = c.lineCap = "round";
  go(); if (w > 2) { c.lineWidth = w + clamp(w * .14, .8, 3) * line; c.strokeStyle = pen(.9); c.stroke(); } c.lineWidth = Math.max(w, .9); c.strokeStyle = tone(col, .92); c.stroke(); if (w > 5) { c.save(); c.translate(-w * .14, -w * .16); go(); c.lineWidth = w * .28; c.strokeStyle = tone(col, 1.22); c.stroke(); c.restore(); }
  c.lineCap = "butt";
}
const stroke = (points, w = 1, col = `rgba(${INK}, .8)`) => { const q = points.map(on); if (out(box2(q))) return; c.beginPath(); q.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineWidth = w; c.strokeStyle = col; c.globalAlpha = 1 - .91 * bare; c.stroke(); c.globalAlpha = 1; };
// Lettering that lies on a front: `size` is the height of a line in metres.
function letter(text, [x, y, z], size, col, { font = "700", family = "Superclarendon", align = "left" } = {}) { const px = size * cam.zoom; if (px < 4 || px > 900) return; const o = on([x, y, z]); c.save(); c.setTransform(VX[0] * px / 100, VX[1] * px / 100, 0, -VZ * px / 100, o[0], o[1]); c.font = `${font} 100px ${family}`; c.fillStyle = col; c.textAlign = align; c.fillText(text, 0, 0); c.restore(); }
// A person, for the scale: 1.7 m tall, drawn flat.
function person(x, y, z, coat, way = 1) {
  const s = cam.zoom * .914 * 1.72 / 100; if (s < .06 || s > 9) return; const [px, py] = on([x, y, z]); if (px < -200 || px > 2100) return; c.save(); c.translate(px, py); c.scale(s * way, s); c.lineWidth = Math.max(1.1, .7 / s); c.strokeStyle = pen(.95); c.lineJoin = "round";
  const f = (d, col) => { const p = new Path2D(d); c.fillStyle = col; c.fill(p); c.stroke(p); };
  f("M-8 -50 L-10 -2 L-3 0 L0 -38 L5 0 L12 -2 L8 -50 Z", tone(DARK, .8)); f("M-9 -84 Q0 -89 9 -84 L11 -46 L-10 -46 Z", tone(coat, 1)); f("M8 -83 Q14 -70 20 -58 L15 -55 L6 -68 Z", tone(coat, .85)); f("M-9 -83 Q-14 -68 -12 -52 L-7 -52 L-5 -68 Z", tone(coat, .85)); f("M-5.5 -94 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0", "#dcab86"); f("M-6 -95 Q-5 -103 2 -102 Q8 -101 7 -95 Q1 -99 -6 -95", tone(DARK, .55));
  c.restore();
}
// What is still closed of a thing that is being opened from right to left.
const shut = (from, long, t, a, b) => long * (1 - part(t, a, b));

// ======== The machine. Everything that can be looked at has its place here. ========
const DESK = 3.54, LAP = { x: 3.92, y: -.95, w: .312, d: .215, h: .0125, key: -.8585 }, ENTER = [LAP.x + .2755, LAP.key, DESK + LAP.h];
const ROUTER = [5.12, -3.34, 3.78], DUCT = [-.16, -1.05], PEEL = 9.6, GAP = [10.2, 13.2], HALL = { x: 16, y: -14, w: 37, d: 14, h: 6.2 }, RACK = { x: 32.6, y: -2.05, w: .6, d: 1.068, h: 2.236 }, U = .04445;
const TRAY = { x: RACK.x + .08, w: .44, d: .76, h: .0435, z: .12 + 27 * U, out: .62 }, TY = RACK.y + RACK.d - TRAY.d + TRAY.out;             // where its back is, pulled out
const CPU = [TRAY.x + .285, TY + .37], GPU = [TRAY.x + .228, TY + .165], BASE = TRAY.z + .006;          // left edge and front of a cold plate; the board they stand on
const PACK = { x: GPU[0], y: GPU[1], w: .078, z: BASE };                 // the section through the chip

// Left end of the glass that sticks out of the cable.
const GLASS = [PEEL + .062, DUCT[0], DUCT[1] + .0042];

function earth(x0, x1, tornL, tornR) {
  const teeth = (x, n) => Array.from({ length: n + 1 }, (_, i) => [x + (i % 2 ? .22 : -.12) * (i && i < n ? 1 : 0), -2.6 * i / n]), L = tornL ? teeth(x0, 7) : [[x0, 0], [x0, -2.6]], R = tornR ? teeth(x1, 7) : [[x1, 0], [x1, -2.6]];
  shape([[x0, -16, 0], [x1, -16, 0], [x1, 0, 0], [x0, 0, 0]], tone([206, 219, 186], 1.02), { line: .8 });
  if (!tornR) shape([[x1, -16, 0], [x1, 0, 0], [x1, 0, -2.6], [x1, -16, -2.6]], tone(EARTH, .78));
  pane(0, [...L, ...R.slice().reverse()], EARTH); pane(0, [[x0, 0], [x1, 0], [x1, -.16], [x0, -.16]], [150, 126, 88], { line: .6 });
  if (cam.zoom < 1200) for (let i = 0; i < (x1 - x0) * 9; i++) { const x = mix(x0 + .3, x1 - .3, dice(i * 3 + x0)), z = -.35 - 2.1 * dice(i * 3 + 1), r = .03 + .11 * dice(i * 3 + 2) ** 2; if (Math.abs(z - DUCT[1]) < r + .08) continue; pane(0, Array.from({ length: 7 }, (_, k) => [x + r * 1.5 * Math.cos(k * .9) * (.8 + .4 * dice(i + k)), z + r * Math.sin(k * .9) * (.8 + .4 * dice(i - k))]), [200, 176, 134], { line: .6 }); }
}

function house(t) {
  const T = .24, W = 7, D = 3.6, F = [0, 2.8], H = 2.55;
  box(0, -D, -.35, W, D, .35, STEEL, { cut: "f" });
  for (const [i, z] of F.entries()) {
    const wall = i ? IN : [240, 226, 206]; if (i) box(0, -D, H, W, D, z - H, WOOD, { cut: "f" }); box(0, -D, z, T, D, H, wall, { cut: "f" });
    if (cam.zoom < 9000) shape([[T, -D + T, z], [W - T, -D + T, z], [W - T, -D + T, z + H], [T, -D + T, z + H]], tone(wall, .98));
    shape([[T, -D + T, z], [W - T, -D + T, z], [W - T, 0, z], [T, 0, z]], tone(WOOD, 1.03)); if (cam.zoom < 9000) for (let k = 1; k < 16; k++) stroke([[T, -D + T + k * .3, z], [W - T, -D + T + k * .3, z]], .6, `rgba(${INK}, .25)`);
    if (!i) { if (cam.zoom < 6000) downstairs(); } else if (cam.zoom < 6000) upstairs(t); else desk(t);
  }
  box(W - T, -D, 0, T, D, 5.35, OUT, { cut: "f" });
  for (const [y, z] of [[-3.0, 3.7], [-1.4, 3.7], [-3.0, .9], [-1.4, .9]]) { shape([[W, y, z], [W, y + .9, z], [W, y + .9, z + 1.2], [W, y, z + 1.2]], tone(DARK, 1.2)); stroke([[W, y + .45, z], [W, y + .45, z + 1.2]], 1.4, "#f4f5f2"); }
  shape([[W, -D, 5.35], [W, 0, 5.35], [W, -D / 2, 7.5]], tone(OUT, .8)); box(-.02, -D, 5.35, W + .04, D, .16, WOOD, { cut: "f" });
  shape([[-.3, .28, 5.36], [W + .3, .28, 5.36], [W + .3, -D / 2, 7.62], [-.3, -D / 2, 7.62]], tone([196, 112, 86], 1)); if (cam.zoom < 900) for (let k = 1; k < 12; k++) { const f = k / 12; stroke([[-.3, mix(.28, -D / 2, f), mix(5.36, 7.62, f)], [W + .3, mix(.28, -D / 2, f), mix(5.36, 7.62, f)]], .8, `rgba(${INK}, .45)`); if (cam.zoom > 60) for (let m = 0; m < 25; m++) { const x = -.3 + (m + (k % 2) / 2) * .304; stroke([[x, mix(.28, -D / 2, f), mix(5.36, 7.62, f)], [x, mix(.28, -D / 2, f - 1 / 12), mix(5.36, 7.62, f - 1 / 12)]], .6, `rgba(${INK}, .3)`); } }
  box(5.2, -2.6, 6.5, .6, .6, 1.7, [206, 132, 104]);
  // The front wall, sawn away from the right.
  const w = shut(0, W, t, AT.saw, AT.open); if (w > .01) { box(0, 0, -.35, w, T, 5.7, OUT, { cut: "r" }); for (const [x, z, a, b, door] of [[.9, 3.6, 1.3, 1.3], [3.4, 3.6, 1.3, 1.3], [5.2, 3.6, 1, 1.3], [.9, .8, 1.5, 1.3], [5, .8, 1.2, 1.3], [3.2, 0, 1, 2.1, 1]]) if (x < w) { const e = Math.min(x + a, w); slab(T, x, z, e - x, b, door ? [164, 74, 62] : DARK, { k: 1.15 }); if (!door) { if (x + a / 2 < w) stroke([[x + a / 2, T, z], [x + a / 2, T, z + b]], 2, "#f4f5f2"); stroke([[x, T, z + b / 2], [e, T, z + b / 2]], 2, "#f4f5f2"); } } }
}
function upstairs(t) {
  const z = 2.8, b = -3.355;
  slab(b, 2.9, z + .75, 1.4, 1.3, [176, 212, 232]); stroke([[3.6, b, z + .75], [3.6, b, z + 2.05]], 2); stroke([[2.9, b, z + 1.3], [4.3, b, z + 1.3]], 2);
  // Bed, shelves, desk.
  box(.4, -3.3, z, 1.9, 1.0, .35, WOOD); box(.42, -3.28, z + .35, 1.86, .96, .16, WHITE); box(.95, -3.3, z + .4, 1.36, 1.0, .16, [150, 176, 206]); box(.46, -3.1, z + .5, .4, .62, .12, WHITE);
  box(.26, -1.75, z, .32, 1.5, 1.9, WOOD); for (let s = 0; s < 4; s++) { shape([[.58, -1.7, z + .1 + s * .45], [.58, -.3, z + .1 + s * .45], [.58, -.3, z + .5 + s * .45], [.58, -1.7, z + .5 + s * .45]], tone(IN, .7)); for (let k = 0; k < 15; k++) { const h = .22 + .12 * dice(s * 40 + k), y = -1.65 + k * .088; if (dice(s * 77 + k) > .14) shape([[.585, y, z + .1 + s * .45], [.585, y + .075, z + .1 + s * .45], [.585, y + .075, z + .1 + h + s * .45], [.585, y, z + .1 + h + s * .45]], tone([[96, 140, 176], [214, 176, 96], [140, 172, 146], [196, 128, 104], WHITE][Math.floor(dice(s * 9 + k * 3) * 5)], .95), { line: .7 }); } }
  shape([[2.6, -2.9, z + .004], [5.9, -2.9, z + .004], [5.9, -.75, z + .004], [2.6, -.75, z + .004]], tone([160, 190, 200], 1)); shape([[2.75, -2.75, z + .004], [5.75, -2.75, z + .004], [5.75, -.9, z + .004], [2.75, -.9, z + .004]], null, { line: .7 });
  tube([[ROUTER[0], ROUTER[1], ROUTER[2]], [ROUTER[0], ROUTER[1], z + .05], [ROUTER[0], DUCT[0], z + .05], [ROUTER[0], DUCT[0], 0]], .012, DARK);
  const [rx, ry, rz] = ROUTER; box(rx - .13, ry, rz - .05, .26, .05, .17, WHITE); for (const d of [-.1, .1]) box(rx + d - .008, ry + .01, rz + .1, .016, .016, .2, DARK); for (let k = 0; k < 4; k++) slab(ry + .051, rx - .09 + k * .05, rz, .02, .012, k === 1 ? [90, 170, 120] : STEEL, { line: .5 });
  desk(t);
}
function desk(t) {
  const y = -1.15, x = 3.35, w = 1.5, d = .62; if (cam.zoom < 2.6e4) {
    for (const [a, b] of [[x + .04, y + .04], [x + w - .09, y + .04], [x + .04, y + d - .09], [x + w - .09, y + d - .09]]) box(a, b, 2.8, .05, .05, .71, WOOD); }
  box(x, y, DESK - .03, w, d, .03, WOOD);
  if (cam.zoom < 9000) { rod("z", [x + .22, y + .2, DESK], .015, .07, DARK); tube([[x + .22, y + .2, DESK], [x + .2, y + .2, DESK + .32], [x + .36, y + .24, DESK + .46]], .007, DARK); rod("z", [x + .39, y + .25, DESK + .37], .09, .075, [226, 176, 62]); box(x + 1.05, y + .08, DESK, .22, .16, .03, [150, 176, 206]); box(x + 1.06, y + .09, DESK + .03, .2, .15, .025, [214, 176, 96]); }
  rod("z", [x + 1.17, y + .42, DESK], .09, .038, WHITE, { end: [128, 84, 56] }); tube([[x + 1.207, y + .42, DESK + .07], [x + 1.236, y + .42, DESK + .055], [x + 1.207, y + .42, DESK + .025]], .005, WHITE);
  laptop(t);
}
const QUESTION = "Why is the sky blue?", ANSWER = ["Because", " air", " scatters", " blue", " light", " more", " than", " red", "."];
function laptop(t) {
  const { x, y, w, d, h, key } = LAP, z = DESK, S = .0032, long = shut(x, w, t, AT.key - 3.3, AT.key - 2.3);
  // The screen.
  box(x, y - .006, z + .004, w, .006, .212, STEEL); slab(y + .0002, x + .005, z + .016, w - .01, .194, [38, 50, 64], { k: 1 }); slab(y + .0004, x + .02, z + .026, w - .04, .17, WHITE, { k: 1.02, line: .5 });
  const typed = QUESTION.slice(0, Math.floor(clamp((t - 2.4) / 2.6) * QUESTION.length)), sent = t > AT.press + .1; slab(y + .0006, x + .03, sent ? z + .158 : z + .036, w - .06, .024, sent ? [214, 226, 234] : [255, 255, 255], { k: 1, line: .6 });
  letter(typed + (sent || Math.floor(t * 2.4) % 2 ? "" : "|"), [x + .038, y + .0008, sent ? z + .1655 : z + .0435], .0135, `rgb(${INK})`, { font: "400" });
  const n = t < AT.stream ? 0 : 1 + Math.floor((t - AT.stream) / .42 * clamp((t - AT.stream - .4) * 9)), said = ANSWER.slice(0, n); if (n) { let line = ""; const rows = []; for (const s of said) { if ((line + s).length > 24 && s !== ".") { rows.push(line); line = s.trim(); } else line += s; } rows.push(line); rows.forEach((r, i) => letter(r, [x + .038, y + .0008, z + .128 - i * .024], .0155, i ? `rgb(${INK})` : `rgb(${INK})`)); }
  // The body behind the cut, its deck and keys.
  const back = key - y; box(x, y, z, w, back, h, STEEL); const P = .0190, down = .0013 * part(t, AT.press - .16, AT.press) * (1 - part(t, AT.press + .18, AT.press + .4));
  const keys = (from, to, side, end = w) => { for (let r = from; r < to; r++) { const ky = y + .0065 + r * P, odd = [0, 0, .25, .4, .65, 0][r]; for (let k = 0; k < 15; k++) { let kx = x + .013 + (k + odd) * P, kw = .0165; if (r === 5) { if (k > 7) break; kx = x + .013 + [0, 1, 2, 3, 4.3, 9.6, 10.6, 11.6][k] * P; kw = k === 4 ? .0977 : k === 3 ? .0215 : .0165; } if (kx + kw > x + end) continue; if (kx + kw > x + w - .012) kw = x + w - .0125 - kx; if (kw < .008) continue; if (r === 3 && k > 12) continue; if (r === 3 && k === 12) { continue; } const cutKey = r === 3 && side; box(kx, ky, z + h, kw, cutKey ? key - ky : .0165, .0011, DARK, { line: .8, cut: cutKey ? "f" : "" }); } } };
  keys(0, 4, true); const ex = ENTER[0] - .0095, ew = .0275; box(ex, key - .0095, z + h - down, ew, .0095, .0011, DARK, { cut: "f" });
  section(t, ex, ew, down);
  // The half in front of the cut.
  if (long > .001) { box(x, key, z, long, y + d - key, h, STEEL, { cut: "r" }); keys(4, 6, false, long); if (long > ex + ew - x) box(ex, key, z + h - down, ew, .0075, .0011, DARK); const pad = Math.min(.21, long); if (pad > .1) shape([[x + .1, y + .135, z + h], [x + pad, y + .135, z + h], [x + pad, y + .205, z + h], [x + .1, y + .205, z + h]], tone(STEEL, 1.16), { line: .7 }); }
}
// What one sees where the laptop was sawn through the Enter key.
function section(t, ex, ew, down) {
  const { x, w, h, key: y } = LAP, z = DESK, q = y + .00002; if (t < AT.key - 3.3 || cam.zoom < 300) return;
  slab(q, x, z, w, h, [66, 80, 96], { k: 1 }); slab(q, x, z, w, .0011, CUT, { hatch: true, k: 1 }); slab(q, x, z, .0014, h, CUT, { hatch: true, k: 1 }); slab(q, x + w - .0014, z, .0014, h, CUT, { hatch: true, k: 1 });
  // Batteries, board, processor with its heat pipe.
  for (const [a, b] of [[.012, .084], [.2, .098]]) { slab(q, x + a, z + .0016, b, .0050, [172, 190, 176]); for (let k = 1; k < 9; k++) stroke([[x + a, q, z + .0016 + k * .00055], [x + a + b, q, z + .0016 + k * .00055]], .7, `rgba(${INK}, .35)`); }
  slab(q, x + .1, z + .0020, .096, .0011, BOARD); slab(q, x + .13, z + .0031, .036, .0010, [90, 130, 104]); slab(q, x + .138, z + .0041, .02, .0009, CHIP); slab(q, x + .11, z + .0051, .078, .0016, COPPER); for (const a of [.104, .172, .182]) slab(q, x + a, z + .0031, .006, .0011, DARK);
  // The keyboard: a plate, three thin sheets, and over them a dome under every key.
  slab(q, x + .0014, z + .0072, w - .0028, .0005, STEEL); for (let k = 0; k < 3; k++) slab(q, x + .0014, z + .0077 + k * .00017, w - .0028, .00017, k === 1 ? WHITE : [186, 208, 220], { line: .6 });
  slab(q, x + .0014, z + h - .0012, w - .0028, .0012, CUT, { hatch: true, k: 1 });
  const hole = (a, b, press) => { const top = z + h - press, floor = z + .0082, m = a + b / 2; slab(q, a - .0008, z + h - .0012, b + .0016, .0012, [66, 80, 96], { k: 1, line: .6 }); slab(q, a, top, b, .0011, CUT, { hatch: true, k: 1 }); slab(q, a, top - .0008, .0008, .0008, CUT, { k: 1 }); slab(q, a + b - .0008, top - .0008, .0008, .0008, CUT, { k: 1 });
    const s = .0058, bar = (x0, z0, x1, z1) => { const n = Math.hypot(x1 - x0, z1 - z0), ox = -(z1 - z0) / n * .00028, oz = (x1 - x0) / n * .00028; pane(q, [[x0 + ox, z0 + oz], [x1 + ox, z1 + oz], [x1 - ox, z1 - oz], [x0 - ox, z0 - oz]], WHITE); }; bar(m - s, floor + .0003, m + s, top - .0004); bar(m + s, floor + .0003, m - s, top - .0004); pane(q, Array.from({ length: 12 }, (_, i) => [m + .0004 * Math.cos(i * .5236), (floor + top) / 2 + .0004 * Math.sin(i * .5236)]), STEEL);
    // The dome gives way in the middle.
    const r = .0031, H = top - floor, sag = press / .0013, edge = (k) => Array.from({ length: 17 }, (_, i) => { const u = i / 8 - 1, f = Math.abs(u) < .42 ? 1 : Math.cos((Math.abs(u) - .42) / .58 * Math.PI / 2) ** .7; return [m + u * r * k, floor + (H * (k < 1 ? .80 : 1)) * f]; }); pane(q, [...edge(1), ...edge(.84).reverse()], RUBBER, { hatch: false }); slab(q, m - .0009, floor + mix(H * .42, 0, sag), .0018, H * .5, RUBBER); if (sag > .9) slab(q, m - .0016, floor - .00036, .0032, .0004, RED, { line: 0 }); };
  for (let k = 0; k < 12; k++) hole(x + .013 + (k + .4) * .019, .0165, 0); hole(ex, ew, down);
}
function downstairs() {
  const b = -3.355; slab(b, 1.2, .8, 1.3, 1.2, [176, 212, 232]); stroke([[1.85, b, .8], [1.85, b, 2]], 2);
  box(2.9, -3.32, 0, 2.9, .62, .88, WHITE); box(2.88, -3.34, .88, 2.94, .66, .05, STEEL); for (let k = 0; k < 5; k++) slab(-2.695, 2.95 + k * .57, .1, .5, .7, WHITE, { line: .8 }); slab(-2.69, 4.1, .16, .48, .5, DARK); for (const x of [4.22, 4.48]) rod("z", [x, -3.0, .93], .02, .1, DARK); rod("z", [4.48, -3.0, .95], .16, .1, [196, 128, 104]); box(2.9, -3.32, 1.55, 1.1, .35, .6, WHITE); box(4.5, -3.32, 1.55, 1, .35, .6, WHITE);
  box(1.1, -1.75, .1, 1.9, .8, .32, [140, 172, 146]); box(1.1, -1.77, .42, 1.9, .2, .45, [140, 172, 146]); box(1.0, -1.75, .1, .16, .8, .52, [140, 172, 146]); box(2.94, -1.75, .1, .16, .8, .52, [140, 172, 146]);
  rod("z", [4.6, -1.35, 0], .7, .05, WOOD); rod("z", [4.6, -1.35, .7], .05, .62, WOOD); for (const [x, y] of [[3.7, -1.25], [5.55, -1.45]]) { box(x - .2, y - .2, .42, .4, .4, .05, WOOD); for (const [a, e] of [[-.19, -.19], [.15, -.19], [-.19, .15], [.15, .15]]) box(x + a, y + e, 0, .04, .04, .42, WOOD); box(x - .2, y - .22, .47, .4, .04, .5, WOOD); }
  rod("z", [4.55, -1.3, .75], .2, .06, [96, 140, 176]); person(3.25, -.5, 0, [214, 176, 96], -1);
}

// ---- The road: a pipe in the ground, in it a cable, in it glass. ----
function road() {
  const [y, z] = DUCT; if (!near(4, y - .1, z - .1, 14, .2, 1.2)) return;
  rod("x", [ROUTER[0], y, z], 9.3 - ROUTER[0], .055, [226, 150, 84], { end: "cut", inner: .84, rings: 0 }); rod("z", [ROUTER[0], y, z], 1.05, .03, [226, 150, 84], { end: DARK });
  const r = .0078, p = PEEL; rod("x", [9.3, y, z], p - 9.3, r, DARK, { end: "cut" });
  for (let k = 0; k < 18; k++) { const a = k / 18 * 2 * Math.PI; if (Math.sin(a) + Math.cos(a) * .4 < -.75) continue; tube([[p, y + Math.cos(a) * .0064, z + Math.sin(a) * .0064], [p + .013 + .003 * dice(k), y + Math.cos(a) * .0069, z + Math.sin(a) * .0069]], .00075, [232, 210, 120]); }
  rod("x", [p, y, z], .026, .0022, STEEL, { end: STEEL });
  [-2.2, 2.6, 1.6, .6, -1.2, -.3].forEach((a, k) => { rod("x", [p, y + Math.cos(a) * .0043, z + Math.sin(a) * .0043], .024 + .002 * k, .0019, [[96, 140, 176], [214, 142, 96], [140, 172, 146], [170, 120, 90], [168, 176, 186], WHITE][k], { end: WHITE }); });
  const g = GLASS; for (let k = 0; k < 9; k++) { const a = k * .7; tube([[p + .02, y + .0004 * Math.cos(a), g[2] + .0004 * Math.sin(a)], [p + .036, y + .0012 * Math.cos(a) * (1 + k * .2), g[2] + .0012 * Math.sin(a) * 1.4], [p + .05 + .002 * dice(k), y + .003 * Math.cos(a), g[2] + .0036 * Math.sin(a)]], .000125, [[96, 140, 176], [240, 180, 60], [96, 170, 120], [170, 110, 80], [160, 170, 180], WHITE, [206, 90, 80], DARK, [236, 210, 90]][k]); }
  rod("x", [p + .02, y, g[2]], g[0] - p - .02, .000125, [120, 176, 206], { end: [120, 176, 206] }); rod("x", [g[0], y, g[2]], .00042, .0000625, [214, 236, 244], { end: [226, 242, 248] }); rod("x", [g[0] + .00042, y, g[2]], .00004, .0000045, [250, 120, 90], { end: [255, 210, 190] });
  // Beyond the gap.
  rod("x", [GAP[1] + .1, y, z], 3.9, .055, [226, 150, 84], { end: DARK }); rod("z", [17, y, z], 1.05, .055, [226, 150, 84]);
}

// ---- The hall. ----
function hall(t) {
  const { x, y, w, d, h } = HALL, T = .35, X = x + w; if (!near(x, y, -1, w + 8, d, h + 3)) return; const far = cam.zoom < 3e3;
  if (far) { shape([[x + T, y + T, .3], [X - T, y + T, .3], [X - T, y + T, h - T], [x + T, y + T, h - T]], tone(IN, 1)); box(x, y, 0, w, d, .3, STEEL, { cut: "f" }); box(x, y, .3, T, d, h - .3, IN, { cut: "f" }); shape([[x + T, y + T, .3], [X - T, y + T, .3], [X - T, 0, .3], [x + T, 0, .3]], tone([238, 232, 214], 1)); }
  if (far) { for (let k = 0; k < 5; k++) { box(17.2 + k * .85, -3.4, .3, .7, 1, 2.2, k === 2 ? OUT : DARK); for (let m = 0; m < 14; m++) slab(-2.395, 17.26 + k * .85, .45 + m * .145, .58, .1, m % 3 ? STEEL : [150, 176, 206], { line: .6 }); } person(20.9, -1.4, .3, [196, 128, 104], -1); box(16.9, -3.2, 3.0, 5.1, .3, .06, STEEL); box(22, y + T, .3, .2, d - T, h - T - .3, IN, { cut: "f" }); }
  // Rows of cupboards, the last row first.
  if (far) for (let r = 3; r >= 0; r--) {
    const ry = RACK.y - r * 3.4; for (let k = r ? 0 : 0; k < 33; k++) { const rx = RACK.x + (k - 16) * .62; if (r || k !== 16) cupboard(rx, ry, k + r * 40); else rack(t); }
    for (const [dz, col] of [[4.5, COLD], [4.85, WARM]]) { rod("x", [22.3, ry + .2, dz], 21, .11, col, { rings: 14 }); } if (cam.zoom < 300) for (let k = 1; k < 33; k += 4) tube([[RACK.x + (k - 16) * .62 + .3, ry + .2, 4.4], [RACK.x + (k - 16) * .62 + .3, ry + .2, 2.4]], .035, k % 8 === 1 ? COLD : WARM);
    box(22.3, ry + .55, 3.3, 21, .3, .06, STEEL);
    if (r) { person(24 + r * 4.1, ry + 1.9, .3, [[96, 140, 176], [214, 176, 96], [140, 172, 146], WHITE][r % 4], r % 2 ? 1 : -1); }
  } else rack(t);
  if (far) {
    // Rooms at either end: where the road comes in, and the power.
    box(43.6, y + T, .3, .2, d - T, h - T - .3, IN, { cut: "f" }); for (let r = 2; r >= 0; r--) for (let k = 0; k < 6; k++) { box(44.3 + k * .95, -3.2 - r * 3, .3, .9, 1.1, 2.0, [188, 200, 190]); for (let m = 0; m < 5; m++) slab(-2.095 - r * 3, 44.36 + k * .95, .42 + m * .37, .78, .3, [214, 222, 206], { line: .7 }); } person(47.6, -1, .3, [96, 140, 176]); rod("x", [43.8, -2.6, 4.4], 9, .16, [226, 176, 62], { rings: 6 });
    // Ground slab, walls, roof.
    box(X - T, y, .3, T, d, h - .3, OUT, { cut: "f" }); box(x, y, h - T, w, d, T, OUT, { cut: "f" }); box(x, y, h, w, d, .5, OUT); shape([[x + .3, y + .3, h + .5], [X - .3, y + .3, h + .5], [X - .3, -.3, h + .5], [x + .3, -.3, h + .5]], tone(OUT, 1.14), { line: .7 });
    for (let r = 2; r >= 0; r--) for (let k = 0; k < 9; k++) { const bx = 17.6 + k * 3.85, by = -3.5 - r * 4.1; box(bx, by, h + .5, 2.9, 2.6, 1.3, [220, 228, 232]); for (let f = 0; f < 2; f++) { rod("z", [bx + .75 + f * 1.4, by + 1.3, h + 1.8], .12, .58, DARK, { end: [98, 116, 134] }); for (let b = 0; b < 3; b++) { const a = t * 5 + b * 2.094 + k, cx = bx + .75 + f * 1.4; if (cam.zoom > 18) stroke([[cx, by + 1.3, h + 1.93], [cx + .5 * Math.cos(a), by + 1.3 + .5 * Math.sin(a), h + 1.93]], 1.6, "#dfe7ec"); } } for (let m = 0; m < 9; m++) stroke([[bx + .2 + m * .31, by + 2.6, h + .62], [bx + .2 + m * .31, by + 2.6, h + 1.7]], .7, `rgba(${INK}, .5)`); }
    for (let k = 0; k < 3; k++) { const gy = -4 - k * 4.4; box(54.6, gy, 0, 5.6, 2.4, 2.7, [204, 214, 196]); for (let m = 0; m < 10; m++) stroke([[54.9 + m * .22, gy + 2.4, .5], [54.9 + m * .22, gy + 2.4, 2.2]], .8); rod("z", [59.2, gy + 1.2, 2.7], 1.6, .16, DARK); }
    const f = shut(x, w, t, AT.door - 1.2, AT.door + 1.2); if (f > .02) { box(x, 0, 0, f, .35, h + .5, OUT, { cut: "r" }); for (let k = 0; k < 12; k++) { const px = x + 1 + k * 3; if (px + 2 < x + f) { slab(.36, px, 1, 2, 4.4, OUT, { k: .9 }); for (let m = 1; m < 11; m++) stroke([[px, .36, 1 + m * .4], [px + 2, .36, 1 + m * .4]], .7, `rgba(${INK}, .4)`); } } }
  }
}
function cupboard(x, y, n) {
  const { w, d, h } = RACK; if (!near(x, y, .3, w, d, h)) return; box(x, y, .3, w, d, h, [120, 138, 156], { front: [92, 110, 128] }); if (cam.zoom < 22) return; const f = y + d + .001;
  slab(f, x + .05, .38, w - .1, h - .16, [66, 82, 98], { line: .7 }); if (cam.zoom > 60) for (let k = 1; k < 24; k++) stroke([[x + .05, f, .38 + k * .087], [x + w - .05, f, .38 + k * .087]], .6, "rgba(170, 190, 206, .5)"); for (let k = 0; k < 3; k++) slab(f, x + .09, .7 + k * .6 + .1 * dice(n + k), .03, .03, [130, 220, 170], { line: 0 });
}
// One cupboard, opened. From below: power, eight drawers with chips, nine that join them, ten with chips, power.
const DRAWERS = [...Array(4).fill("power"), ...Array(8).fill("chips"), ...Array(9).fill("joins"), ...Array(10).fill("chips"), ...Array(4).fill("power")];
function rack(t) {
  const { x, y, w, d, h } = RACK, F = y + d, z0 = .3, big = near(x, y, z0, w, d, h); if (!big) return; if (big < 60) return cupboard(x, y, 5);
  const out = TRAY.out * part(t, AT.tray - 2.6, AT.tray - .8), Z = (k) => .12 + k * U + (k > 3 ? .04 : 0) + (k > 11 ? .02 : 0) + (k > 20 ? .02 : 0) + (k > 30 ? .04 : 0) + .3;
  shape([[x + .04, y, z0], [x + w - .04, y, z0], [x + w - .04, y, z0 + h], [x + .04, y, z0 + h]], tone(DARK, .7)); shape([[x + .04, y, z0], [x + .04, F, z0], [x + .04, F, z0 + h], [x + .04, y, z0 + h]], tone(DARK, .85)); box(x, y, z0, w, d, .06, DARK, { cut: "f" }); box(x, y, z0, .035, d, h, DARK, { cut: "f" });
  slab(F - .3, x + .04, z0 + .06, w - .08, h - .1, [40, 52, 66], { k: 1 });
  DRAWERS.forEach((kind, k) => { const mine = k === 27 - 3, z = Z(k); if (!mine || out < .001) drawer(kind, x + .08, F, z, k); else slab(F - .28, x + .08, z, .44, .0435, [24, 32, 42], { k: 1 }); });
  // Water comes down one side and goes up the other.
  rod("z", [x + .062, F - .02, z0 + .08], h - .16, .014, COLD); rod("z", [x + w - .062, F - .02, z0 + .08], h - .16, .014, WARM);
  box(x + w - .035, y, z0, .035, d, h, DARK, { cut: "f" }); box(x, y, z0 + h - .04, w, d, .04, DARK, { cut: "f" });
  if (out > .001) tray(t, out, Z(24));
  const f = shut(x, w, t, AT.rack - .1, AT.rack + 1); if (f > .003) { box(x, F, z0, f, .04, h, [92, 110, 128], { cut: "r" }); if (cam.zoom > 60) for (let k = 1; k < 24; k++) stroke([[x + .05, F + .041, z0 + .08 + k * .087], [x + Math.max(.05, Math.min(w - .05, f)), F + .041, z0 + .08 + k * .087]], .6, "rgba(170, 190, 206, .5)"); }
}
function drawer(kind, x, F, z, n) {
  const f = F + .001; if (kind === "power") { box(x, F - .2, z, .44, .2, .041, [208, 214, 200]); for (let k = 0; k < 6; k++) { slab(f, x + .008 + k * .0715, z + .004, .066, .033, [186, 194, 180], { line: .8 }); if (cam.zoom > 900) for (let m = 0; m < 6; m++) stroke([[x + .016 + k * .0715 + m * .006, f, z + .01], [x + .016 + k * .0715 + m * .006, f, z + .031]], .8); slab(f + .0005, x + .06 + k * .0715, z + .028, .006, .005, [100, 190, 130], { line: 0 }); } return; }
  if (kind === "joins") { box(x, F - .2, z, .44, .2, .0435, [150, 172, 192]); if (cam.zoom > 250) for (let k = 0; k < 22; k++) slab(f, x + .03 + k * .0165, z + .008, .011, .027, [104, 128, 150], { line: .6 }); return; }
  box(x, F - .2, z, .44, .2, .0435, [196, 206, 214]); if (cam.zoom > 250) { for (let k = 0; k < 8; k++) slab(f, x + .012 + k * .0165, z + .006, .0145, .032, [120, 138, 156], { line: .7 }); for (let k = 0; k < 4; k++) slab(f, x + .16 + k * .044, z + .008, .036, .013, DARK, { line: .7 }); for (let k = 0; k < 7; k++) slab(f, x + .16 + k * .025, z + .026, .018, .01, [150, 164, 178], { line: .5 }); for (const a of [.35, .41]) slab(f, x + a, z + .008, .02, .028, [150, 164, 178], { line: .6 }); }
}
// The drawer, pulled out: two boards, each with one processor and two of the big chips; everything hot sits under
// a plate with water in it.
let TZ = 0;
function tray(t, out, z) {
  const { x, w, d, h } = TRAY, y = TY - TRAY.out + out, open = part(t, AT.tray - .1, AT.tray + 1.1); TZ = z;
  box(x, y, z, w, d, .003, STEEL); const cz = z + .006;
  shape([[x, y, z], [x, y + d, z], [x, y + d, z + h], [x, y, z + h]], tone(STEEL, .85)); if (open > 0) {
    for (const bx of [x + .012, x + .224]) { box(bx, y + .05, z + .003, .204, .42, .003, BOARD); }
    box(x + .02, y + .005, z + .006, .4, .03, .03, DARK); for (let k = 0; k < 4; k++) box(x + .03 + k * .1, y + .008, z + .008, .07, .034, .028, COPPER);
    // Water, in and out, along the middle.
    const gy = y + (GPU[1] - TY), py = y + (CPU[1] - TY);
    for (const [i, bx] of [x + .012, x + .224].entries()) {
      for (const k of [0, 1]) chip(t, bx + .004 + k * .104, gy, cz, i === 1 && k === 0, y);
      for (let k = 0; k < 8; k++) { const a = bx + .012 + (k % 4) * .012 + (k % 4 > 1 ? .112 : 0); box(a, py - .075 + (k >> 2) * .035, cz, .009, .026, .004, DARK, { line: .8 }); }
      box(bx + .061, py - .082, cz, .08, .082, .004, [90, 130, 104]); const cover = 1; box(bx + .066, py - .077, cz + .004, .07, .072, .014 * cover, COPPER); box(bx + .080, py - .062, cz + .018, .042, .042, .004, STEEL);
      for (const [dx, col] of [[.012, COLD], [.026, WARM]]) { const up = i ? .12 * part(t, AT.chip - 1.9, AT.chip - .5) : 0, hz = cz + .024 + up; if (up > .119) continue; tube([[bx + .09 + dx, py - .04, cz + .02 + up], [bx + .09 + dx, py - .04, hz + .004], [bx + .09 + dx, gy + .012, hz + .004], [bx + .04 + dx, gy + .012, hz + .004], [bx + .04 + dx, gy - .035, hz], [bx + .04 + dx, gy - .045, cz + .02 + up]], .0034, col); tube([[bx + .09 + dx, gy + .012, hz + .004], [bx + .143 + dx, gy + .012, hz + .004], [bx + .143 + dx, gy - .035, hz]], .0034, col); }
    }
    // The front of the drawer: cards for the network, discs.
    for (let k = 0; k < 8; k++) box(x + .012 + k * .0165, y + d - .13, z + .005, .0142, .12, .033, [168, 180, 190]); for (let k = 0; k < 4; k++) { box(x + .16 + k * .044, y + d - .16, z + .004, .039, .15, .003, BOARD); box(x + .166 + k * .044, y + d - .12, z + .007, .024, .03, .008, STEEL); box(x + .164 + k * .044, y + d - .035, z + .007, .031, .034, .013, DARK); }
  }
  box(x + w - .002, y, z, .002, d, h * .55, STEEL); box(x, y + d - .003, z, w, .003, h * .9, [196, 206, 214]); const f = y + d + .0005; for (let k = 0; k < 8; k++) slab(f, x + .012 + k * .0165, z + .006, .0145, .03, [120, 138, 156], { line: .7 }); for (let k = 0; k < 4; k++) slab(f, x + .16 + k * .044, z + .008, .036, .013, DARK, { line: .7 });
  const long = shut(x, w, t, AT.tray - .1, AT.tray + 1.1); if (long > .002) { box(x, y, z + .02, long, d, h - .02, [196, 206, 214], { cut: "r" }); }
}
// ---- The big chip, sawn through: a plate with water channels, silicon, memory in storeys, a layer that joins them. ----
const CHIPS = { sub: .0016, ball: .0005, inter: .00012, bump: .00003, die: .00078, plate: .011, hbm: .011, wide: .033, gap: .0006 };
function chip(t, x, y, z, mine, ty) {
  const C = CHIPS, W = .092, D = .092; if (!mine) { box(x, y - D, z, W, D, .003, [90, 130, 104]); box(x + .004, y - D + .004, z + .003, W - .008, D - .008, .012, COPPER); box(x + .018, y - D + .018, z + .015, W - .036, D - .036, .004, STEEL); return; }
  const lift = part(t, AT.chip - .1, AT.chip + 1.3), s = z + C.ball, i = s + C.sub, b = i + C.inter + C.bump * 0, top = b + C.bump + C.die, X = x + .007, WW = .078, mx = X + (WW - (2 * C.hbm + C.wide + 2 * C.gap)) / 2, dx = mx + C.hbm + C.gap, back = y - .07;
  box(X, back, s, WW, y - back, C.sub, [104, 146, 118], { cut: "" }); if (lift > .01) {
    box(mx - .002, back + .005, i, 2 * C.hbm + C.wide + 2 * C.gap + .004, y - back - .005, C.inter, [196, 176, 206], { line: .7 });
    for (const [k, yy] of [[1, back + .0075], [0, back + .0355]]) { const dd = k ? .0265 : y - yy; for (const m of [0, 1]) for (const sx of [mx, dx + C.wide + C.gap]) { const hy = yy + .0008 + m * .0135, hd = k || !m ? .011 : Math.max(.004, y - hy); if (hy < y) box(sx, hy, b + C.bump, C.hbm, Math.min(hd, y - hy), C.die, [92, 106, 128]); } box(dx, yy, b + C.bump, C.wide, dd, C.die, CHIP); if (k) shape([[dx + .003, yy + .003, top], [dx + .03, yy + .003, top], [dx + .03, yy + .02, top], [dx + .003, yy + .02, top]], null, { line: .5 }); } }
  silicon(t, X, WW, mx, dx, y, z, s, i, b, top);
  const pl = (W - .006) * (1 - lift); if (pl > .001) { box(x + .003, back - .004, top, pl, y - back + .004, C.plate, COPPER, { cut: "r", front: COPPER }); }
  if (lift > 0) { const p = .024 * (1 - lift); }
}
function silicon(t, X, WW, mx, dx, y, z, s, i, b, top) {
  const C = CHIPS, q = y + .000001, zoom = cam.zoom; slab(q, X, s, WW, C.sub, CUT, { hatch: true, k: 1 });
  if (zoom < 5000) return; for (let k = 0; k < 7; k++) slab(q + 1e-7, X, s + .00012 + k * .00021, WW, .00004, COPPER, { line: .5 }); if (zoom > 8000) for (let k = 0; k < WW / .001 - 1; k++) { const bx = X + .0008 + k * .001; pane(q, Array.from({ length: 10 }, (_, n) => [bx + .0003 * Math.cos(n * .628), z + .00025 + .00026 * Math.sin(n * .628)]), STEEL); }
  slab(q, mx - .002, i, 2 * C.hbm + C.wide + 2 * C.gap + .004, C.inter, CUT, { hatch: true, k: 1 });
  // Silicon: the part that computes is a skin at the bottom.
  slab(q, dx, b + C.bump, C.wide, C.die, [178, 176, 204]); slab(q + 2e-7, dx, b + C.bump, C.wide, .00004, [120, 116, 160], { line: .6 });
  const L = 8, base = .00007, one = (C.die - base - .00004) / L;
  for (const hx of [mx, dx + C.wide + C.gap]) { slab(q, hx, b + C.bump, C.hbm, C.die, [70, 86, 106], { k: 1 }); slab(q + 1e-7, hx, b + C.bump, C.hbm, base, [150, 176, 206], { line: .7 }); for (let k = 0; k < L; k++) slab(q + 1e-7, hx + .0001, b + C.bump + base + .000012 + k * one, C.hbm - .0002, one * .62, [[156, 186, 210], [176, 202, 220]][k % 2], { line: .8 });
    if (zoom > 6e4) for (let k = 0; k < 100; k++) { const vx = hx + .00055 + k * .0001; if (vx > hx + C.hbm - .0004) break; slab(q + 2e-7, vx, b + C.bump, .000014, C.die - .00006, COPPER, { line: .5 }); } }
  if (zoom > 6e4) { const [a, e] = [(cam.x - 1200 / zoom - y * VY[0]) / VX[0], (cam.x + 1200 / zoom - y * VY[0]) / VX[0]]; const run = (from, to, step, f) => { for (let k = Math.max(0, Math.floor((a - from) / step)); from + k * step < Math.min(to, e); k++) f(from + k * step, k); };
    for (const [from, to] of [[mx, mx + C.hbm], [dx, dx + C.wide], [dx + C.wide + C.gap, dx + C.wide + C.gap + C.hbm]]) run(from + .00003, to, .000055, (bx) => slab(q + 2e-7, bx, b - .000002, .000026, C.bump + .000004, COPPER, { line: .6 }));
    run(mx - .0018, dx + C.wide + C.gap + C.hbm + .001, .00016, (bx) => slab(q + 2e-7, bx, i - .00001, .000022, C.inter * .5, COPPER, { line: .5 })); for (let k = 0; k < 4; k++) stroke([[mx, q, i + .00007 + k * .000012], [dx + C.wide + C.gap + C.hbm, q, i + .00007 + k * .000012]], 1, "rgba(150, 80, 40, .8)");
    run(dx + .0001, dx + C.wide, .00012, (bx, k) => slab(q + 3e-7, bx, b + C.bump + .000006, .00009, .000024, [[94, 90, 136], [140, 134, 178]][k % 2], { line: .4 }));
    // The memory talks to the silicon, thousands of wires at once.
    const go = part(t, AT.read - .2, AT.read + .6) * (1 - part(t, AT.word - .3, AT.word + .2)); if (go) for (let k = 0; k < 26; k++) { const vx = mx + C.hbm - .0004 - k * .0001 + .000007, tx = dx + .00016 + k * .00012, lv = Math.floor(dice(k * 7) * L), zt = b + C.bump + base + (lv + .4) * one, zl = i + .00007 + (k % 4) * .000012, way = [[vx, zt], [vx, zl], [tx, zl], [tx, b + C.bump + .00002]], len = way.slice(1).map((p, n) => Math.hypot(p[0] - way[n][0], p[1] - way[n][1])), all = len.reduce((m, v) => m + v, 0); for (let m = 0; m < 2; m++) { let f = ((t * 1.1 + dice(k) + m / 2) % 1) * all, n = 0; while (n < 2 && f > len[n]) f -= len[n++]; const u = f / len[n], p = on([mix(way[n][0], way[n + 1][0], u), q, mix(way[n][1], way[n + 1][1], u)]); c.fillStyle = `rgba(217, 43, 28, ${go})`; c.beginPath(); c.arc(p[0], p[1], 6, 0, 7); c.fill(); } } }
}

// ======== The way of the question, and when it is where. ========
const lab = LAP, zb = DESK + .0026, KQ = lab.key + .0001;
const PROC = [lab.x + .148, KQ, DESK + .0046], AERIAL = [lab.x + lab.w - .02, lab.y + .004, DESK + lab.h + .002];
const rackTop = [RACK.x + .3, RACK.y + RACK.d, 2.52], ZT = .12 + 24 * U + .04 + .02 + .02 + .3, inT = (dx, dy, dz) => [TRAY.x + dx, TY + dy, ZT + dz];
const chipX = GPU[0] + 0, C0 = CHIPS, bz = ZT + .006 + C0.ball + C0.sub + C0.inter + C0.bump, mxx = chipX + .007 + (.078 - (2 * C0.hbm + C0.wide + 2 * C0.gap)) / 2, dxx = mxx + C0.hbm + C0.gap;
const DEEP = [dxx + .0004, GPU[1], bz + .00012], CPUTOP = inT(.224 + .1, CPU[1] - TY - .04, .028);
const WAY = [
  ["enter", [ENTER[0] + .004, KQ, DESK + .0079]], ["", [ENTER[0] + .004, KQ, zb]], ["proc", PROC], ["", [lab.x + .148, lab.y + .002, DESK + lab.h + .001]], ["aerial", AERIAL], ["router", ROUTER],
  ["", [ROUTER[0], ROUTER[1], 2.85]], ["", [ROUTER[0], DUCT[0], 2.85]], ["", [ROUTER[0], DUCT[0], DUCT[1]]], ["pipe", [9.3, ...DUCT]], ["cable", [PEEL + .018, ...DUCT]], ["", [PEEL + .024, DUCT[0], GLASS[2]]], ["glass", [GLASS[0] + .00046, DUCT[0], GLASS[2]]], ["gap", [GAP[0], ...DUCT]], ["land", [GAP[1], ...DUCT]],
  ["", [17, ...DUCT]], ["", [17, DUCT[0], .32]], ["", [18.5, -2.3, .5]], ["front", [18.5, -2.3, 2]], ["", [18.5, -3, 3.4]], ["", [22, -2.9, 3.4]], ["", [RACK.x + .3, -1.35, 3.4]], ["top", rackTop], ["", [RACK.x + .575, RACK.y + RACK.d + .01, 2.52]], ["", [RACK.x + .575, RACK.y + RACK.d + .01, ZT + .012]], ["", [RACK.x + .575, TY + TRAY.d + .012, ZT + .012]], ["", inT(.265, TRAY.d + .012, .012)],
  ["drawer", inT(.265, TRAY.d - .03, .024)], ["cpu", CPUTOP], ["", [DEEP[0], GPU[1] + .05, ZT + .006]], ["pack", [DEEP[0], GPU[1] + .0004, ZT + .006]], ["", [DEEP[0], GPU[1], bz + .00002]], ["deep", [dxx + .0024, GPU[1], bz + .00002]],
];
const NAME = Object.fromEntries(WAY.map(([n], i) => [n, i])), POINT = WAY.map(([, p]) => p);
const RUN = [[AT.press, "enter"], [AT.seal - .4, "proc"], [AT.seal + .9, "proc"], [AT.room - .9, "aerial"], [AT.room + .3, "aerial"], [AT.room + 1.4, "router"], [AT.room + 1.6, "router"], [AT.cable - .6, "pipe"], [AT.cable + .8, "cable"], [AT.glass - .2, "cable"], [AT.glass + .9, "glass"], [AT.glass + 2, "glass"], [AT.hall - 1.6, "gap"], [AT.hall - .6, "land"], [AT.hall + 2.8, "front"], [AT.hall + 4.6, "front"], [AT.rack - .8, "top"], [AT.rack + 3, "top"], [AT.tray - .4, "drawer"], [AT.tray + 1.4, "cpu"], [AT.chip - 3, "cpu"], [AT.chip + .6, "pack"], [AT.deep - 1, "pack"], [AT.read, "deep"]];
const where = (t) => { let k = 0; while (k < RUN.length - 1 && RUN[k + 1][0] <= t) k++; if (k === RUN.length - 1) return NAME[RUN[k][1]]; const [a, m] = RUN[k], [b, n] = RUN[k + 1]; return stretch(NAME[m], NAME[n], part(t, a, b)); };
// Even speed on the page between two stops, whatever the number of corners.
const stretch = (m, n, f) => { if (t0(m, n)) return m; const len = []; for (let i = m; i < n; i++) len.push(Math.hypot(...flat(POINT[i]).map((v, k) => v - flat(POINT[i + 1])[k])) || 1e-9); let d = f * len.reduce((a, b) => a + b, 0), i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++]; return m + i + Math.min(1, d / len[i]); }, t0 = (m, n) => m === n;
const place = (s) => { const i = Math.min(POINT.length - 2, Math.floor(s)), f = s - i; return POINT[i].map((v, k) => mix(v, POINT[i + 1][k], f)); };
function thread(t) {
  if (t < AT.press) return; const s = where(t); c.lineJoin = c.lineCap = "round"; c.strokeStyle = RED; const line = (a, b, dash) => { if (s <= a) return; const pts = [POINT[a]]; for (let i = a + 1; i <= b && i <= s; i++) pts.push(POINT[i]); if (s < b) pts.push(place(s)); const q = pts.map(on).map((p) => p.map((v) => clamp(v, -5e4, 5e4))); c.setLineDash(dash || []); c.beginPath(); q.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.lineWidth = 5 - 2 * bare; c.stroke(); c.setLineDash([]); };
  line(0, NAME.aerial); line(NAME.router, NAME.glass); if (s > NAME.glass) line(NAME.glass, NAME.gap, [2, 14]); line(NAME.gap, NAME.land, [2, 14]); line(NAME.land, NAME.deep); c.lineCap = "butt";
  // By radio: rings that spread from the aerial.
  const a = t - AT.room - .2; if (a > 0 && a < 2.4 && cam.zoom < 6000) { const o = on(AERIAL), R = Math.hypot(...on(ROUTER).map((v, k) => v - o[k])); for (let k = 0; k < 3; k++) { const f = (a - k * .36) / 1.2; if (f > 0 && f < 1.15) { c.beginPath(); c.arc(o[0], o[1], R * f, -1.15, .45); c.lineWidth = 4; c.strokeStyle = `rgba(217, 43, 28, ${clamp(1.25 - f) * .6})`; c.stroke(); } } }
}

// ======== The camera: [when it arrives, until when it stays, what is in the middle, how many metres across]. ========
const eye = (p, dx = 0, dy = 0) => { const f = flat(p); return [f[0] + dx, f[1] + dy]; };
const WHOLE = [eye([29.6, 0, 2.6]), 68], STOPS = [
  [0, 2.5, eye([3.5, 0, 3.35]), 18.6], [AT.laptop, AT.key - 1.9, eye([lab.x + .15, lab.y, DESK + .09]), .52], [AT.key, AT.press + .9, eye([ENTER[0] + .003, lab.key, DESK + .0092]), .05], [AT.inside, AT.room - 2.6, eye([lab.x + .157, lab.key, DESK + .022]), .40], [AT.room, AT.room + 2.1, eye([4.3, -1.6, 3.75]), 5.2],
  [AT.cable, AT.glass - 1.5, eye([PEEL + .018, ...DUCT]), .115], [AT.glass, AT.glass + 2, eye([GLASS[0] + .00016, DUCT[0], GLASS[2]]), .00125], [AT.hall, AT.rack - 3.1, eye([36.5, 0, 2.6]), 52], [AT.rack, AT.tray - 2.2, eye([RACK.x + .5, RACK.y + RACK.d, 1.56]), 5.0], [AT.tray, AT.chip - 2, eye([TRAY.x + .23, TY + .36, ZT + .02]), 1.0],
  [AT.chip, AT.deep - 1.9, eye([GPU[0] + .046, GPU[1] - .014, bz + .001]), .092], [AT.deep, AT.word + .5, eye([dxx + .0001, GPU[1], bz + .00036]), .0048], [AT.home, AT.all - 2.4, eye([lab.x + .15, lab.y, DESK + .09]), .50], [AT.all, 999, ...WHOLE],
];
// From one stop to the next on the path of Van Wijk and Nuij: it rises, travels and sinks, so that the picture passes at one speed.
function fly(a, b, f) {
  const [p, w0] = a, [q, w1] = b, u1 = Math.hypot(q[0] - p[0], q[1] - p[1]), R = 1.25, r2 = R * R; if (u1 < w0 * 1e-3) return [p[0], p[1], w0 * (w1 / w0) ** f];
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * u1 * u1) / (2 * w0 * r2 * u1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * u1 * u1) / (2 * w1 * r2 * u1), g = (b) => -Math.asinh(b), r0 = g(b0), r1 = g(b1), S = (r1 - r0) / R, s = f * S, u = w0 / r2 * (Math.cosh(r0) * Math.tanh(R * s + r0) - Math.sinh(r0)), w = w0 * Math.cosh(r0) / Math.cosh(R * s + r0), k = clamp(u / u1); return [mix(p[0], q[0], k), mix(p[1], q[1], k), w];
}
function aim(t) {
  let i = 0; while (i < STOPS.length - 1 && t >= STOPS[i + 1][0]) i++; const [a, b, p, w] = STOPS[i], creep = (t) => 1 - .035 * clamp((t - a) / 6); let v = [p[0], p[1], w * creep(Math.min(t, b))]; const n = STOPS[i + 1]; if (n && t > b) v = fly([p, w * creep(b)], [n[2], n[3]], ease((t - b) / (n[0] - b))); cam.x = v[0]; cam.y = v[1]; cam.zoom = 1920 / v[2]; bare = n && t > b - .3 ? .98 * part(t, b - .3, b + .12) : 0; if (i) bare = Math.max(bare, .98 * (1 - part(t, a - .1, a + .5)));
}
const ease = (x) => { x = clamp(x); return mix(x * x * (3 - 2 * x), soft(x), .5); };
// On the way home the word runs along the thread, a step behind the view: towards the nearest place, never faster
// than 80 dots a frame. Worked out once, so that any moment can be asked for.
const HOME = []; { const at = POINT.map(flat); let s = NAME.deep; for (let t = AT.word; t < AT.home + .1; t += 1 / 60) { let best = [1e9, s]; aim(t); for (let i = NAME.proc; i < s; i++) { const a = at[i], b = at[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], f = clamp(((cam.x - a[0]) * dx + (cam.y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, Math.min(1, s - i)), d = Math.hypot(a[0] + dx * f - cam.x, a[1] + dy * f - cam.y); if (d < best[0] * .98) best = [d, i + f]; }
  let left = 80 / cam.zoom; while (left > 0 && s > best[1]) { const i = Math.ceil(s) - 1, long = Math.hypot(at[i + 1][0] - at[i][0], at[i + 1][1] - at[i][1]) || 1e-12, to = Math.max(i, best[1]), step = Math.min(s - to, left / long); s -= step; left -= step * long + 1e-12; if (s - to < 1e-9) s = to; } HOME.push(s); } }
const carried = (t) => { const h = on(place(HOME[clamp(Math.round((t - AT.word) * 60), 0, HOME.length - 1)])); return [clamp(h[0], 90, 1830), clamp(h[1], 40, 890)]; };
// ======== What is said. ========
const STORY = [
  [.3, 3.4, "Somebody has a question."], [3.6, AT.key - .9, "Why is the sky blue? And then: Enter."], [AT.key - .2, AT.inside - 1, "A rubber dome folds, and two thin sheets touch."], [AT.inside - .6, AT.room - 1.9, "The question is sealed, so that nobody can read it on the way."], [AT.room - 1.4, AT.cable - 1.9, "By radio to the wall."],
  [AT.cable - 1.5, AT.glass - 1, "From here on it is light."], [AT.glass - .6, AT.hall - 2.6, "In glass, it does 200,000 kilometres in a second."], [AT.hall - 2.2, AT.hall + .2, "Here a long piece of the road is left out."], [AT.hall + .6, AT.rack - 2.8, "A hall full of computers."], [AT.rack - 1.8, AT.tray - 2.6, "One cupboard. 72 chips in it work as if they were one."],
  [AT.tray - 1.6, AT.numbers - .3, "One drawer."], [AT.numbers, AT.chip - 1.6, "Here the words become numbers, one for each piece."], [AT.chip - 1, AT.deep - 1.6, "And this is where it is read."], [AT.deep - 1, AT.word - .2, "All six pieces at once, again and again, layer after layer."], [AT.word + .1, AT.word + 2, "Then one word comes out."], [AT.word + 2.3, AT.home - .5, "And back, all the way."],
  [AT.home, AT.all - 1.8, "The first word. The next is already coming."], [AT.all - 1.2, 999, "One industry test, MLPerf, allows the machine 0.45 seconds for it."],
];
const LABELS = [                                                         // from, to, the part, where the words stand, what it is
  [AT.key + .1, AT.press + 1, [ENTER[0] - .006, lab.key, DESK + .0132], [-250, -210], "Enter"], [AT.key + .3, AT.press + 1, [ENTER[0] + .0077, lab.key, DESK + .0110], [300, -170], "Rubber dome"], [AT.key + .5, AT.press + 1, [ENTER[0] + .0125, lab.key, DESK + .0080], [330, 60], "Two sheets with wires", "and a third with holes between them"], [AT.key + .4, AT.press + 1, [ENTER[0] - .0005, lab.key, DESK + .0094], [-330, 120], "Scissor", "keeps the key level"],
  [AT.inside, AT.room - 2.5, PROC, [-60, 175], "Processor", "seals the question"], [AT.inside + .2, AT.room - 2.5, [lab.x + .255, lab.key, DESK + .004], [160, 150], "Battery"], [AT.inside + .4, AT.room - 2.5, AERIAL, [170, -60], "Aerial"],
  [AT.room + .1, AT.room + 2.2, [ROUTER[0] + .1, ROUTER[1], ROUTER[2] + .05], [150, -90], "Router"],
  [AT.cable - .2, AT.glass - 1.1, [PEEL - .004, DUCT[0], DUCT[1] + .0078], [-150, -170], "Cable", "as thick as a finger"], [AT.cable, AT.glass - 1.1, [PEEL + .01, DUCT[0], DUCT[1] - .0065], [-120, 190], "Yarn", "takes the pull"], [AT.cable + .2, AT.glass - 1.1, [PEEL + .024, DUCT[0], DUCT[1] - .003], [150, 200], "Tubes"], [AT.cable + .4, AT.glass - 1.1, [PEEL + .05, DUCT[0], GLASS[2]], [110, -190], "Glass, many threads of it"],
  [AT.glass - .1, AT.hall - 2.9, [GLASS[0] - .0002, DUCT[0], GLASS[2] + .000125], [-140, -120], "Lacquer"], [AT.glass + .1, AT.hall - 2.9, [GLASS[0] + .0002, DUCT[0], GLASS[2] - .00006], [-60, 250], "Glass", "an eighth of a millimetre"], [AT.glass + .3, AT.hall - 2.9, [GLASS[0] + .00046, DUCT[0], GLASS[2]], [170, -170], "Core", "a hundredth of a millimetre;\nthe light stays in here"],
  [AT.hall + 1.2, AT.rack - 3, [19.2, -2.4, 2.4], [-40, 330], "Front door", "opens the seal, finds a machine with room"], [AT.hall + 1.6, AT.rack - 3, [31, -1.8, 4.6], [-40, -330], "Water", "cold in, warm out"], [AT.hall + 1.9, AT.rack - 3, [48, -2.1, 1.3], [-30, 280], "Batteries"], [AT.hall + 2.2, AT.rack - 3, [57, -1.6, 2.7], [-60, -260], "Generators"], [AT.hall + 1.4, AT.rack - 3, [21.5, -4, 8], [-120, -110], "Coolers"],
  [AT.rack + .7, AT.tray - 2.3, [RACK.x + .52, RACK.y + RACK.d, 1.95], [330, -60], "18 drawers with chips"], [AT.rack + .9, AT.tray - 2.3, [RACK.x + .52, RACK.y + RACK.d, 1.08], [330, 20], "9 drawers", "that join every chip to every other"], [AT.rack + 1.1, AT.tray - 2.3, [RACK.x + .52, RACK.y + RACK.d, .5], [330, 70], "Power", "about 120 kilowatts"], [AT.rack + 1.3, AT.tray - 2.3, [RACK.x + .062, RACK.y + RACK.d, 1.6], [-330, -90], "Cold water"],
  [AT.tray + 1.4, AT.chip - 2, CPUTOP, [420, 70], "Processor", "cuts the words into pieces;\nthese numbers are Llama 3.1's"], [AT.tray + 1.0, AT.chip - 2, inT(.38, .1, .025), [330, -110], "The big chips", "four, under plates with water in them"], [AT.tray + 1.7, AT.chip - 2, inT(.3, .73, .012), [260, 150], "Network"],
  [AT.chip + 1.0, AT.deep - 1.8, [dxx + .02, GPU[1] - .03, bz + .0008], [230, -230], "Two slabs of silicon", "208 billion transistors"], [AT.chip + 1.3, AT.deep - 1.8, [mxx + .004, GPU[1] - .03, bz + .0008], [-190, -190], "Memory", "the model lies in here"], [AT.chip + 1.5, AT.deep - 1.8, [chipX + .07, GPU[1], ZT + .0072], [150, 170], "Carrier"],
  [AT.deep, AT.word - .1, [mxx + C0.hbm - .0012, GPU[1], bz + .0006], [-200, -210], "Memory, floor upon floor", "it also keeps notes on the question"], [AT.deep + .3, AT.word - .1, [dxx + .0014, GPU[1], bz + .00002], [210, 230], "Transistors", "in a skin at the bottom"], [AT.deep + .6, AT.word - .1, [mxx + C0.hbm - .0008, GPU[1], bz - .0001], [-300, 220], "Wires between the two"], [AT.deep + 2, AT.word - .1, [dxx + .0018, GPU[1], bz + .0005], [170, -250], "126 layers in Llama 3.1 405B", "many makers do not say"],
  [AT.all + .1, 999, [ENTER[0], -1, DESK + .1], [-150, -250], "1  Enter"], [AT.all + .4, 999, ROUTER, [120, -230], "2  Router"], [AT.all + .7, 999, [PEEL, 0, DUCT[1]], [-150, 170], "3  Light in glass", "an eighth of a millimetre thick"], [AT.all + 1, 999, [(GAP[0] + GAP[1]) / 2, 0, DUCT[1]], [-61, 330], "4  The road", "left out here; it can be\nthousands of kilometres"],
  [AT.all + 1.3, 999, [18.5, -2.3, 2], [-20, 270], "5  Front door"], [AT.all + 1.6, 999, [RACK.x + .3, RACK.y + RACK.d, 1.2], [-110, 270], "6  Cupboard", "two metres and a quarter"], [AT.all + 1.9, 999, [TRAY.x + .3, TY + TRAY.d, ZT], [130, 290], "7  Drawer and chip"],
];
const BITS = ["Why", " is", " the", " sky", " blue", "?"], IDS = [8595, 374, 279, 13180, 6437, 30], SEALED = "x9 #f2 7q~ ke 0& vv";

const flip = (i) => AT.numbers + 1.5 + i * .22;
const words = document.getElementById("words"), add = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; words.append(e); return e; };
const tags = LABELS.map(([, , , , a, b]) => add("div", "tag", a + (b ? `<small>${b}</small>` : ""))), says = STORY.map(([, , s]) => { const e = document.createElement("p"); e.textContent = s; words.append(e); return e; }), whole = add("div", "bit", ""), bits = BITS.map((b) => add("div", "bit", b.trim())), ids = IDS.map((n) => add("div", "bit", n));

// ======== On paper: the washes gather at their edges, and the hand is not quite steady. The grain belongs to the
// ======== drawing and still keeps its size, because two sizes of it fade into each other. ========
const paint = stage.shader(document.getElementById("film"), `
    uniform sampler2D art; uniform vec4 cell; uniform vec3 size;
    float hash(ivec2 p) { p = p & 255; uint h = uint(p.x) * 374761393u + uint(p.y) * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; return float((h ^ (h >> 16)) & 65535u) / 65535.; }
    vec2 way(ivec2 p) { float a = hash(p) * 6.2832; return vec2(cos(a), sin(a)); }
    float noise(vec2 p) { ivec2 i = ivec2(floor(p)); vec2 f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); return .5 + .75 * mix(mix(dot(way(i), f), dot(way(i + ivec2(1, 0)), f - vec2(1, 0)), u.x), mix(dot(way(i + ivec2(0, 1)), f - vec2(0, 1)), dot(way(i + ivec2(1, 1)), f - vec2(1, 1)), u.x), u.y); }
    vec4 grain(vec2 p) { return vec4(noise(p * 2.), noise(p * 2. + 91.), noise(p) * .6 + noise(p * 4.) * .4, noise(p * 16.) * .5 + noise(p * 32.) * .5); }
    void main() {
      vec2 px = at * vec2(1920, 1080), r = px - vec2(${MID}.); vec4 g = mix(grain(r / size.x + cell.xy), grain(r / size.y + cell.zw), size.z);
      vec2 shake = (g.xy - .5) * 3.2; vec2 p = (px + shake) / vec2(1920, 1080), o = vec2(3.5) / vec2(1920, 1080);
      vec3 k = texture(art, p).rgb, far = (texture(art, p + vec2(o.x, 0)).rgb + texture(art, p - vec2(o.x, 0)).rgb + texture(art, p + vec2(0, o.y)).rgb + texture(art, p - vec2(0, o.y)).rgb) / 4.;
      float wash = 1. - min(k.r, min(k.g, k.b)); vec3 wet = k * (1. - .16 * smoothstep(.02, .3, length(far - k)));
      wet = mix(wet, vec3(.957, .961, .949), clamp((g.z - .5) * .8, 0., .2) * smoothstep(.03, .2, wash) * (1. - .6 * smoothstep(.45, .8, wash))); wet *= 1. - (.11 * (.5 - g.z) + .09 * (g.w - .5)) * smoothstep(.02, .25, wash) * 1.4;
      wet *= 1. - .020 * (g.w - .3); if (px.y > 932.) wet = vec3(.957, .961, .949);
      colour = vec4(wet, 1);
    }`);
const m = document.getElementById("marks").getContext("2d");

// The edge of the page is a ruler for whatever is above it.
const SIZES = [[1e-5, "0.01 mm"], [1e-4, "0.1 mm"], [1e-3, "1 mm"], [1e-2, "1 cm"], [.1, "10 cm"], [1, "1 m"], [10, "10 m"]];
function ruler() {
  const y = 932, x = 60, k = cam.zoom * Math.hypot(...VX); m.strokeStyle = m.fillStyle = `rgb(${INK})`; m.lineWidth = 2; m.beginPath(); m.moveTo(0, y); m.lineTo(1920, y); m.stroke(); m.font = '400 19px Superclarendon'; m.textAlign = "center";
  for (const [s, name] of [...SIZES, [1e-6, ""]]) { const p = s * k; if (p < 7 || p > 1860) continue; const a = clamp((p - 7) / 14), tall = 5 + 10 * clamp(Math.log10(p / 7) / 1.4); m.globalAlpha = a; m.beginPath(); for (let i = 0; x + i * p < 1920; i++) { m.moveTo(x + i * p, y); m.lineTo(x + i * p, y + tall); } m.stroke(); if (name && p > 60) { m.globalAlpha = clamp((p - 60) / 60) * clamp((1840 - p) / 60); stage.says(name, () => m.fillText(name, x + p, y + 36)); } }
  m.globalAlpha = 1; m.fillRect(x - 1, y, 2, 16);
}

stage.draw((t) => {
  aim(t); c.setTransform(1, 0, 0, 1, 0, 0); c.lineJoin = m.lineJoin = "round"; c.lineCap = m.lineCap = "butt"; c.textAlign = "left"; c.fillStyle = "#f4f5f2"; c.fillRect(0, 0, 1920, 1080);
  earth(-2.4, GAP[0], false, true); earth(GAP[1], 62, true, false); house(t); hall(t); road(); thread(t);
  const o = Math.log2(cam.zoom), k = Math.floor(o), f = o - k, big = 96, sa = big * 2 ** -k, mod = (v) => ((v % 256) + 256) % 256;
  paint({ art, cell: [mod(cam.x / sa), mod(cam.y / sa), mod(cam.x / sa * 2), mod(cam.y / sa * 2)], size: [big * 2 ** f, big * 2 ** (f - 1), f] });
  m.clearRect(0, 0, 1920, 1080);
  // Leaders and labels.
  LABELS.forEach(([a, b, at, [dx, dy]], i) => { const go = part(t, a, a + .45) * (1 - part(t, b - .2, b)), e = tags[i]; e.style.visibility = go > .02 ? "visible" : "hidden"; if (go <= .02) return; const p = on(at), wide = e.offsetWidth, tall = e.offsetHeight, x = clamp(p[0] + (dx > 60 ? dx - 10 : dx < -60 ? dx - wide + 10 : dx - wide / 2), 20, 1900 - wide), y = clamp(p[1] + dy - (dy < 0 ? tall : 0), 18, 918 - tall), q = [clamp(p[0] + dx, x + 12, x + wide - 12), dy < 0 ? y + tall : y], g = clamp(go * 1.6);
    m.globalAlpha = clamp(go * 3); for (const [w, col] of [[6, "#f4f5f2"], [1.8, `rgb(${INK})`]]) { m.strokeStyle = col; m.lineWidth = w; m.beginPath(); m.moveTo(...p); m.lineTo(mix(p[0], q[0], g), mix(p[1], q[1], g)); m.stroke(); } m.fillStyle = `rgb(${INK})`; m.beginPath(); m.arc(...p, 5, 0, 7); m.fill(); m.globalAlpha = 1; e.style.opacity = clamp(go * 2.4 - 1.4); e.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; });
  // The question itself, always the same size on the page. On whole pixels, as the labels are: between two, Chrome
  // draws the letters according to where they stood before, and frames are drawn in any order.
  const back = t > AT.word, h = back ? carried(t) : on(place(where(t))), show = (e, on, x, y, a = 1) => { e.style.visibility = on ? "visible" : "hidden"; if (on) { e.style.opacity = a; e.style.transform = `translate(${Math.round(x - e.offsetWidth / 2)}px, ${Math.round(y - 20)}px)`; } };
  const sealed = part(t, AT.seal, AT.seal + .5) * (1 - part(t, AT.hall + 3.2, AT.hall + 3.7)), txt = back ? "Because" : [...QUESTION].map((ch, i) => sealed * QUESTION.length > i ? SEALED[i] : ch).join(""); if (whole.textContent !== txt) whole.textContent = txt;
  // It hangs a little above the end of the thread, on a stem.
  const lift = 54, there = t > AT.press + .7 && !(back && t > AT.home - .15), deep = part(t, AT.deep - 1.2, AT.deep + .2); if (there && !back && deep < .1) { m.strokeStyle = m.fillStyle = RED; m.lineWidth = 3; m.globalAlpha = part(t, AT.press + .7, AT.press + 1) * (1 - deep * 10); m.beginPath(); m.moveTo(...h); m.lineTo(h[0], h[1] - lift + 18); m.stroke(); m.beginPath(); m.arc(...h, 7, 0, 7); m.fill(); m.globalAlpha = 1; }
  show(whole, there && (t < AT.numbers || back), h[0], h[1] - (back ? 0 : lift), back ? part(t, AT.word, AT.word + .2) : part(t, AT.press + .7, AT.press + 1));
  const split = part(t, AT.numbers, AT.numbers + .8), turned = BITS.map((_, i) => part(t, flip(i), flip(i) + .3)), wide = bits.map((b, i) => mix(b.offsetWidth, ids[i].offsetWidth, turned[i])), sum = wide.reduce((a, b) => a + b, 0), on6 = t >= AT.numbers && t < AT.word + .1, gone = 1 - part(t, AT.word - .3, AT.word); let x = 0;
  bits.forEach((b, i) => { const gap = mix(0, 14, split), px = h[0] - (sum + gap * 5) / 2 + x + wide[i] / 2 + gap * i; x += wide[i]; const D = on([dxx + .0005 + i * .00036, GPU[1], bz + .00026]), beat = t > AT.read ? 7 * Math.sin((t - AT.read) * 7) : 0, X = mix(px, D[0], deep), Y = mix(h[1] - lift, D[1] + beat, deep); show(b, on6 && turned[i] < .5, X, Y); show(ids[i], on6 && turned[i] >= .5, X, Y, gone); });
  says.forEach((e, i) => e.style.visibility = t >= STORY[i][0] && t < STORY[i][1] ? "visible" : "hidden"); ruler();
});
