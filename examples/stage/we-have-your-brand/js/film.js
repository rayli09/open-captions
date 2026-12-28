const W = 1920, H = 1080, FINE = 1.25, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, late = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
// Dice that always fall the same way.
const dice = (seed) => { let a = Math.imul(seed + 1, 0x9e3779b1) >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), 1 | a); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

const INK = "#120f0d", WHITE = "#fffdf8", TOMATO = "#ff4a22", GOLD = "#ffbe1a", PINK = "#ff9dbb", SKY = "#57b4ff", LEAF = "#35c46a", BLUE = "#1b3ff2";

// ================================================================ letters

// Every glyph, from a font or drawn here, is brought to the same height, TALL, stands on y = 0 and is
// centred on x = 0. It can be filled and stroked, and that is all a material needs to know.
const TALL = 440, probe = sheet(8, 8);
function printed(ch, font, { lower, lean = 0, wide = 0 } = {}) {
  const c = lower ? ch.toLowerCase() : ch, face = (px) => font.replace("$", `${px}px`); probe.font = face(400);
  const m = probe.measureText(c), tall = c === "." ? (() => { const h = probe.measureText("H"); return h.actualBoundingBoxAscent; })() : m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const sy = TALL / tall, inkW = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, natural = inkW * sy, want = wide ? clamp(natural, wide * .8, wide * 1.05) : natural, sx = c === "." ? sy : sy * want / natural;
  const x = -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y = -(c === "." ? 0 : m.actualBoundingBoxDescent);
  const run = (g, what) => { g.save(); g.transform(sx, 0, -lean * sy, sy, 0, 0); g.font = face(400); g.textBaseline = "alphabetic"; what(sy); g.restore(); };
  return { w: c === "." ? inkW * sy : want, fill: (g) => run(g, () => g.fillText(c, x, y)), stroke: (g, w) => run(g, (s) => { g.lineJoin = "round"; g.lineWidth = w / s; g.strokeText(c, x, y); }) };
}
function drawn(path, box, wide) {
  const [x0, y0, x1, y1] = box, sy = TALL / (y1 - y0), natural = (x1 - x0) * sy, want = wide ? clamp(natural, wide * .8, wide * 1.05) : natural, sx = want / (x1 - x0), p = new Path2D(); p.addPath(path, new DOMMatrix([sx, 0, 0, sy, -(x0 + x1) / 2 * sx, -y1 * sy]));
  return { w: want, path: p, fill: (g) => g.fill(p), stroke: (g, w) => { g.lineJoin = "round"; g.lineWidth = w; g.stroke(p); } };
}

// A letter as bones: lines in a box 100 high, for whatever is laid along them.
const bend = (cx, cy, rx, ry, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const f = mix(a, b, i / n) * TAU; return [cx + rx * Math.cos(f), cy + ry * Math.sin(f)]; });
const BONES = {
  W: [[[0, 0], [27, 100], [52, 22], [77, 100], [104, 0]]], E: [[[0, 0], [0, 100]], [[0, 0], [58, 0]], [[0, 50], [50, 50]], [[0, 100], [58, 100]]], H: [[[0, 0], [0, 100]], [[62, 0], [62, 100]], [[0, 50], [62, 50]]],
  A: [[[0, 100], [36, 0], [72, 100]], [[14, 66], [58, 66]]], V: [[[0, 0], [36, 100], [72, 0]]], Y: [[[0, 0], [36, 50], [72, 0]], [[36, 50], [36, 100]]], O: [bend(38, 50, 38, 50, -.25, .75, 40)],
  U: [[[0, 0], [0, 66], ...bend(32, 66, 32, 34, .5, 0, 16), [64, 0]]], R: [[[0, 0], [0, 100]], [[0, 0], [30, 0], ...bend(30, 27, 30, 27, -.25, .25, 14), [0, 54]], [[28, 54], [62, 100]]],
  B: [[[0, 0], [0, 100]], [[0, 0], [28, 0], ...bend(28, 24, 27, 24, -.25, .25, 12), [0, 48]], [[0, 48], [32, 48], ...bend(32, 74, 30, 26, -.25, .25, 12), [0, 100]]], N: [[[0, 100], [0, 0], [64, 100], [64, 0]]],
  D: [[[0, 0], [0, 100]], [[0, 0], [24, 0], ...bend(24, 50, 42, 50, -.25, .25, 18), [0, 100]]], F: [[[0, 0], [0, 100]], [[0, 0], [58, 0]], [[0, 50], [48, 50]]], T: [[[0, 0], [70, 0]], [[35, 0], [35, 100]]],
  L: [[[0, 0], [0, 100], [56, 100]]], S: [[...bend(32, 25, 30, 25, -.08, -.75, 18), ...bend(32, 75, 31, 25, -.25, .42, 18)]], G: [[...bend(38, 50, 38, 50, -.11, -.97, 30), [74, 56], [44, 56]]],
  1: [[[0, 20], [26, 0], [26, 100]]], 9: [bend(30, 32, 30, 32, 0, 1, 26), [[60, 32], [58, 56], [34, 100]]], 4: [[[48, 100], [48, 0], [0, 70], [72, 70]]], ".": [[[0, 84], [16, 84], [16, 100], [0, 100], [0, 84]]],
};
const wideOf = (lines) => Math.max(...lines.flat().map(([x]) => x));

// Blackletter as it is written: a broad pen held at 40 degrees, pulled along a few straight lines.
const stem = (x, a = 0, b = 100) => [[x - 9, a], [x, a + 10], [x, b - 10], [x + 9, b]];
const NIB = {
  N: [stem(20), [[24, 24], [46, 2], [56, 13], [56, 90], [65, 100]]], U: [[[11, 0], [20, 10], [20, 84], [38, 100], [54, 84]], stem(54)], H: [[[8, -48], [20, -36], [20, 90], [29, 100]], [[24, 24], [46, 2], [56, 13], [56, 84], [44, 118]]],
  O: [[[34, 0], [20, 13], [20, 86], [36, 100]], [[34, 0], [56, 15], [56, 87], [36, 100]]], D: [[[34, 0], [20, 13], [20, 86], [36, 100]], [[2, -44], [56, 12], [56, 87], [36, 100]]], B: [[[8, -48], [20, -36], [20, 86], [36, 100], [56, 87], [56, 15], [42, 2], [22, 20]]],
  E: [[[34, 0], [20, 13], [20, 86], [36, 100], [56, 88]], [[34, 0], [55, 15], [53, 36], [22, 58]]], A: [[[16, 16], [32, 2], [56, 14], [56, 90], [65, 100]], [[56, 42], [26, 54], [20, 64], [20, 86], [33, 99], [54, 84]]],
  R: [stem(20), [[24, 24], [44, 3], [60, 17]]], V: [[[6, -26], [20, -8], [20, 82], [38, 100], [56, 80], [56, 15], [42, 2]]], W: [[[6, -26], [20, -8], [20, 86], [34, 100], [56, 82], [56, 12], [47, 2]], [[56, 82], [70, 100], [92, 78], [92, 15], [78, 2]]],
  Y: [[[11, 0], [20, 10], [20, 84], [38, 100], [54, 84]], [[47, 2], [56, 12], [56, 94], [26, 134]]], F: [[[62, -36], [42, -48], [28, -34], [28, 90], [37, 100]], [[8, 10], [54, 10]]], T: [[[28, -28], [28, 88], [40, 100], [58, 87]], [[8, 10], [54, 10]]],
  S: [[[57, 17], [38, 1], [20, 16], [22, 38], [54, 58], [56, 84], [36, 100], [14, 85]]], L: [[[10, -48], [22, -36], [22, 88], [36, 100]]], G: [[[34, 0], [20, 13], [20, 80], [36, 92], [56, 78]], [[34, 0], [56, 13], [56, 104], [38, 126], [14, 112]]],
};
function nib(ch, broad = 23, hold = 40) {
  const p = new Path2D(), a = hold * TAU / 360, nx = Math.cos(a) * broad / 2, ny = -Math.sin(a) * broad / 2, box = [1e9, 1e9, -1e9, -1e9];
  for (const line of NIB[ch]) for (let i = 1; i < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i - 1], line[i]]; let q = [[ax - nx, ay - ny], [ax + nx, ay + ny], [bx + nx, by + ny], [bx - nx, by - ny]];
    if ((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0) q.reverse();
    q.forEach(([x, y], k) => { k ? p.lineTo(x, y) : p.moveTo(x, y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }); p.closePath();
  }
  return { path: p, box };
}

// Seven rows of dots, as an old screen had them.
const DOTS = { W: "10001 10001 10001 10101 10101 11011 10001", E: "1111 1000 1000 1110 1000 1000 1111", H: "10001 10001 10001 11111 10001 10001 10001", A: "01110 11011 10001 10001 11111 10001 10001", V: "10001 10001 10001 10001 11011 01110 00100", Y: "10001 10001 11011 01110 00100 00100 00100",
  O: "01110 11011 10001 10001 10001 11011 01110", U: "10001 10001 10001 10001 10001 11011 01110", R: "11110 10011 10001 11110 10100 10010 10011", B: "11110 10011 10010 11110 10001 10001 11110", N: "10001 11001 11101 10111 10011 10001 10001", D: "11110 10011 10001 10001 10001 10011 11110",
  F: "1111 1000 1000 1110 1000 1000 1000", T: "11111 00100 00100 00100 00100 00100 00100", S: "01111 11000 11000 01110 00011 00011 11110", L: "1000 1000 1000 1000 1000 1000 1111", G: "01111 11000 10000 10011 10001 11001 01111", 1: "0110 1110 0110 0110 0110 0110 1111", 9: "01110 10001 10001 01111 00001 00011 01110", 4: "00011 00111 01101 11001 11111 00001 00001" };
function pixels(ch) { const rows = DOTS[ch].split(" "), p = new Path2D(); rows.forEach((row, y) => { for (const m of row.matchAll(/1+/g)) p.rect(m.index * 13, y * 14.28, m[0].length * 13 + .01, 14.3); }); return { path: p, box: [0, 0, rows[0].length * 13, 100] }; }

// ---- What letters are made of ----

// A second sheet as large as the first and in the same place, to cut and scratch on before it is laid down.
const spare = [];
function apart(g, draw) {
  const { width, height } = g.canvas, s = spare.pop() ?? sheet(width, height); if (s.canvas.width !== width || s.canvas.height !== height) { s.canvas.width = width; s.canvas.height = height; }
  s.reset(); s.setTransform(g.getTransform()); draw(s); g.save(); g.resetTransform(); g.drawImage(s.canvas, 0, 0); g.restore(); spare.push(s);
}
const inside = (g, L, base, draw) => apart(g, (s) => { s.fillStyle = base; L.fill(s); s.globalCompositeOperation = "source-atop"; draw(s); });
const fill = (g, L, c) => { g.fillStyle = c; L.fill(g); }, line = (g, L, c, w) => { g.strokeStyle = c; L.stroke(g, w); };
function push(g, L, dx, dy, from, to, how, step = 1.2) { const n = Math.ceil(Math.hypot(dx, dy) * Math.abs(to - from) / step); for (let i = 0; i <= n; i++) { const s = mix(from, to, i / n); g.save(); g.translate(dx * s, dy * s); how(g); g.restore(); } }
const T = TALL, box = (L, m = 60) => [-L.w / 2 - m, -T - m, L.w + 2 * m, T + 2 * m];
function screen(g, L, colour, pitch, size, tilt = .5) { g.save(); g.fillStyle = colour; const n = Math.ceil((T + L.w) / pitch) + 4; g.beginPath(); for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) { const x = (i + (j & 1) * .5) * pitch, y = -T / 2 + j * pitch * tilt; if (Math.abs(x) > L.w / 2 + 60 || y < -T - 60 || y > 70) continue; const r = size(x, y); if (r > .3) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); g.restore(); }
// The cells round some points: each starts as the whole box and is cut down by every neighbour.
function shatter(L, r, many) {
  const [x, y, w, h] = box(L, 80), pts = Array.from({ length: many }, () => [x + r() * w, y + r() * h]);
  return pts.map((p) => { let cell = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; for (const q of pts) { if (q === p) continue; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = q[0] - p[0], ny = q[1] - p[1], side = ([a, b]) => (a - mx) * nx + (b - my) * ny, out = []; cell.forEach((a, i) => { const b = cell[(i + 1) % cell.length], sa = side(a), sb = side(b); if (sa <= 0) out.push(a); if (sa * sb < 0) { const k = sa / (sa - sb); out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } }); cell = out; } return { at: p, cell }; });
}
const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };

const FACE = { slab: '700 $ "Futura"', clarendon: '900 $ "Superclarendon"', typed: '700 $ "American Typewriter"', black: '900 $ "Arial Black"', impact: '$ "Impact"', didone: '700 $ "Bodoni 72"', round: '700 $ "Nunito"', marker: '700 $ "Marker Felt"', rock: '700 $ "Rockwell"', heavy: '900 $ "Avenir Next Condensed"', didot: '700 $ "Didot"', hoefler: '900 $ "Hoefler Text"', anton: '$ "Anton"', script: '700 $ "Kaushan Script"' };
const P = (ch, face, wide, more) => printed(ch, FACE[face], { wide, ...more });

// Each takes a sheet, a letter, its width, dice and its colours: the main one, the second, the third.
const STUFF = {
  // White, a black line, a foot that goes to dots, two coloured sides. What all others end as.
  slab(g, ch, wide, r, c, { step = 1.2 } = {}) {
    const L = P(ch, "slab", wide), dx = T * .115, dy = T * .1; g.lineJoin = "round";
    push(g, L, dx, dy, 1, 0, () => line(g, L, INK, 11), step * 2); push(g, L, dx, dy, 1, .5, () => fill(g, L, c[2]), step); g.save(); g.translate(dx * .5, dy * .5); line(g, L, INK, 5); g.restore(); push(g, L, dx, dy, .5, 0, () => fill(g, L, c[1]), step);
    line(g, L, INK, 9); inside(g, L, c[0], (s) => screen(s, L, INK, 12.5, (x, y) => 4.1 * ramp(y, -T * .34, T * .12) ** .8)); return L;
  },
  nib(g, ch, wide, r, c) { const n = nib(ch), L = drawn(n.path, n.box, wide); g.save(); g.translate(13, 11); line(g, L, c[1], 5); fill(g, L, c[1]); g.restore(); g.save(); g.translate(-7, -2); fill(g, L, c[2]); g.restore(); fill(g, L, c[0]); return L; },
  pixel(g, ch, wide, r, c) { const n = pixels(ch), L = drawn(n.path, n.box, wide * .96); g.save(); g.translate(16, 16); fill(g, L, c[1]); g.restore(); fill(g, L, c[0]); const rows = DOTS[ch].split(" "), cw = L.w / rows[0].length, rh = T / 7; rows.forEach((row, y) => [...row].forEach((on, x) => { if (on !== "1") return; const X = x * cw - L.w / 2, Y = y * rh - T; if (rows[y - 1]?.[x] !== "1") { g.fillStyle = "rgb(255 255 255 / .6)"; g.fillRect(X, Y, cw + .5, 7); } if (rows[y + 1]?.[x] !== "1") { g.fillStyle = "rgb(0 0 0 / .2)"; g.fillRect(X, Y + rh - 8, cw + .5, 8); } })); return L; },
  stripes(g, ch, wide, r, c) { const L = P(ch, "typed", wide); g.save(); g.translate(15, 11); fill(g, L, c[1]); g.restore(); fill(g, L, c[2]); line(g, L, c[2], 6); inside(g, L, c[2], (s) => { s.fillStyle = c[0]; for (let y = -T - 4; y < 10; y += 27) s.fillRect(-L.w, y, L.w * 2, 15); }); return L; },
  // Four lines side by side along the bones.
  lanes(g, ch, wide, r, c) {
    const B = BONES[ch], bw = wideOf(B), sw = T * .235, h = T - sw, w = clamp(bw / 100 * h, wide * .8 - sw, wide * 1.1 - sw), p = new Path2D(); for (const l of B) { l.forEach(([x, y], i) => { const X = x / bw * w - w / 2, Y = y / 100 * h - h - sw / 2; i ? p.lineTo(X, Y) : p.moveTo(X, Y); }); if (Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]) < 1) p.closePath(); }
    const L = { w: w + sw }, rails = (s, colour) => { s.lineJoin = "miter"; s.miterLimit = 6; [1, .81, .6, .41, .2].forEach((k, i) => { s.globalCompositeOperation = i % 2 ? "destination-out" : "source-over"; s.strokeStyle = colour; s.lineWidth = sw * k; s.lineCap = "square"; s.stroke(p); }); };
    g.save(); g.translate(13, 10); apart(g, (s) => rails(s, c[1])); g.restore(); apart(g, (s) => rails(s, c[0])); return L;
  },
  hatch(g, ch, wide, r, c) { const L = P(ch, "black", wide); g.save(); g.translate(12, 10); line(g, L, c[1], 12); g.restore(); line(g, L, c[1], 12); inside(g, L, c[2], (s) => { s.strokeStyle = c[0]; s.lineWidth = 15; for (let k = -40; k < 60; k++) { s.beginPath(); s.moveTo(k * 31 - T, 20); s.lineTo(k * 31, -T - 20); s.stroke(); } }); return L; },
  // Two halves that belong to two letters: dots above a slant, plain below.
  halves(g, ch, wide, r, c) { const L = P(ch, "clarendon", wide, { lean: .14 }), y = -T * (.42 + r() * .16); g.save(); g.translate(14, 11); fill(g, L, c[2]); g.restore(); inside(g, L, c[1], (s) => { s.save(); trace(s, [[-L.w, -T - 40], [L.w, -T - 40], [L.w, y - L.w * .22], [-L.w, y + L.w * .22]]); s.clip(); s.fillStyle = c[0]; s.fillRect(-L.w, -T - 40, L.w * 2, T * 2); screen(s, L, c[3] ?? INK, 41, () => 11.5); s.restore(); }); return L; },
  didone(g, ch, wide, r, c) { const L = P(ch, "didone", wide), k = g.createLinearGradient(0, -T, 0, 0); k.addColorStop(0, c[0]); k.addColorStop(.35, c[0]); k.addColorStop(1, c[1]); g.save(); g.translate(8, 6); fill(g, L, c[2]); g.restore(); fill(g, L, k); return L; },
  inline(g, ch, wide, r, c) { const L = P(ch, "round", wide); g.save(); g.translate(13, 11); line(g, L, c[1], 34); g.restore(); line(g, L, c[0], 34); inside(g, L, c[0], (s) => { line(s, L, c[2], 26); line(s, L, c[0], 13); }); return L; },
  // One loaded brush: the hairs run dry to the right and tear the edge.
  brush(g, ch, wide, r, c) {
    const L = P(ch, "marker", wide), marks = Array.from({ length: 46 }, () => { const y = -T * (1.04 - r() * 1.08), x = mix(-.62, .55, r()) * L.w, long = L.w * (.16 + r() * .5); return [x, y, long, 2 + r() ** 3 * 17, -.1 - r() * .16]; });
    const hair = (s, [x, y, long, thick, tilt]) => { s.beginPath(); s.moveTo(x, y); s.quadraticCurveTo(x + long * .5, y + long * tilt * .5 - thick, x + long, y + long * tilt); s.quadraticCurveTo(x + long * .5, y + long * tilt * .5 + thick, x, y); s.fill(); };
    const put = (colour) => apart(g, (s) => { s.fillStyle = s.strokeStyle = colour; L.fill(s); L.stroke(s, 24); marks.slice(0, 16).forEach((m) => hair(s, [m[0] - 20, m[1], m[2] * .8, m[3] + 7, m[4]])); s.globalCompositeOperation = "destination-out"; marks.slice(16).forEach((m) => hair(s, m)); });
    g.save(); g.translate(12, 10); put(c[1]); g.restore(); put(c[0]); return L;
  },
  // An outline and what it throws behind it, all one colour.
  block(g, ch, wide, r, c) { const L = P(ch, "heavy", wide * .9), dx = -T * .1, dy = T * .13; push(g, L, dx, dy, 1, 0, () => { fill(g, L, c[0]); line(g, L, c[0], 12); }, 3); fill(g, L, c[2]); inside(g, L, c[2], (s) => { line(s, L, c[0], 40); line(s, L, c[2], 26); line(s, L, c[0], 6); }); return L; },
  hair(g, ch, wide, r, c) { const L = P(ch, "black", wide); apart(g, (s) => { line(s, L, c[0], 8); s.globalCompositeOperation = "destination-out"; s.fillStyle = "#000"; L.fill(s); }); g.save(); g.translate(20, 14); g.globalAlpha = .6; apart(g, (s) => { line(s, L, c[1], 6); s.globalCompositeOperation = "destination-out"; s.fillStyle = "#000"; L.fill(s); }); g.restore(); return L; },
  // In a hurry: thorns from the left, as many as there is room for.
  thorns(g, ch, wide, r, c) {
    const L = P(ch, "impact", wide, { lean: -.06 }), all = (s) => { L.fill(s); for (let i = 0; i < 7; i++) { const y = -T * (.95 - i * .148), long = T * (.2 + .22 * ((i * 5) % 7) / 7); trace(s, [[-L.w * .5 + 34 - y * .06, y - 21], [-L.w * .5 - long, y + 15], [-L.w * .5 + 34 - y * .06, y + 24]]); s.fill(); } };
    g.save(); g.translate(12, 11); g.fillStyle = c[1]; all(g); g.restore(); g.fillStyle = c[0]; all(g); inside(g, L, c[0], (s) => { s.fillStyle = c[2]; for (let i = 0; i < 6; i++) { const y = -T * (.87 - i * .148); trace(s, [[L.w * .7, y - 5], [L.w * (.02 + .2 * ((i * 3) % 5) / 5), y + 3], [L.w * .7, y + 8]]); s.fill(); } }); return L;
  },
  // A letter whose lines have lost each other.
  torn(g, ch, wide, r, c) {
    const L = P(ch, "anton", wide), cuts = []; for (let y = -T - 10; y < 12;) { const h = 7 + r() * 30; cuts.push([y, h, r() < .32 ? 0 : (r() - .5) ** 3 * wide * 2.7]); y += h; }
    const put = (colour, by) => apart(g, (s) => { for (const [y, h, dx] of cuts) { s.save(); s.beginPath(); s.rect(-wide * 2, y, wide * 4, h + .6); s.clip(); s.translate(dx + by, 0); s.fillStyle = colour; L.fill(s); s.restore(); } }); put(c[1], 11); put(c[2], -9); put(c[0], 0); return L;
  },
  // Broken glass with foil behind it: each piece shows another piece of the room.
  shards(g, ch, wide, r, c) {
    const L = P(ch, "black", wide), FOIL = c?.[3] ?? ["#ff4a22", "#ffb000", "#ff5f93", "#2c8cff", "#7a2412", "#ff7a3d", "#1b3ff2", "#2b211c", "#ffd34d", "#16a35a", "#3a1430"]; line(g, L, WHITE, 9);
    inside(g, L, INK, (s) => { for (const { at: [x, y], cell } of shatter(L, r, 12)) {
      if (cell.length < 3) continue; s.save(); trace(s, cell); s.closePath(); s.clip(); const a = r() * TAU, d = 90 + r() * 90, dx = Math.cos(a) * d, dy = Math.sin(a) * d, k = s.createLinearGradient(x - dx, y - dy, x + dx, y + dy), one = Math.floor(r() * FOIL.length);
      k.addColorStop(0, FOIL[one]); k.addColorStop(.42, FOIL[(one + 1 + Math.floor(r() * 3)) % FOIL.length]); k.addColorStop(.5 + r() * .1, r() < .3 ? WHITE : FOIL[(one + 4) % FOIL.length]); k.addColorStop(1, FOIL[(one + 5 + Math.floor(r() * 3)) % FOIL.length]); s.fillStyle = k; s.fillRect(-1200, -1200, 2400, 2400);
      for (let i = 0; i < 3; i++) { const u = x + (r() - .5) * 190, v = y + (r() - .5) * 190, big = 40 + r() * 90, hue = FOIL[Math.floor(r() * FOIL.length)], m = s.createRadialGradient(u, v, 0, u, v, big); m.addColorStop(0, hue); m.addColorStop(.35 + r() * .4, hue + "aa"); m.addColorStop(1, hue + "00"); s.fillStyle = m; s.fillRect(u - big, v - big, 2 * big, 2 * big); }
      // The lamp, seen in this piece only: a hard streak and its soft edge.
      s.translate(x + (r() - .5) * 80, y + (r() - .5) * 80); s.rotate(r() * TAU); const b = s.createLinearGradient(0, -34, 0, 34); b.addColorStop(0, "rgb(255 255 255 / 0)"); b.addColorStop(.45, `rgb(255 255 255 / ${r() ** 2 * .95})`); b.addColorStop(.55, `rgb(255 255 255 / ${r() ** 2 * .4})`); b.addColorStop(1, "rgb(255 255 255 / 0)"); s.fillStyle = b; s.fillRect(-600, -34, 1200, 68); s.fillStyle = `rgb(10 4 0 / ${r() * .5})`; s.fillRect(-600, 30 + r() * 40, 1200, 60); s.restore();
      s.strokeStyle = WHITE; s.lineWidth = 3.4; trace(s, cell); s.closePath(); s.stroke(); } }); return L;
  },
  // A rubber stamp: the letter, a gap, an edge, and ink that did not take.
  stamp(g, ch, wide, r, c) { const L = P(ch, "rock", wide * .86); apart(g, (s) => { line(s, L, c[0], 62); s.globalCompositeOperation = "destination-out"; line(s, L, "#000", 34); s.globalCompositeOperation = "source-over"; fill(s, L, c[0]); s.globalCompositeOperation = "destination-out"; s.fillStyle = "#000"; for (let i = 0; i < 1500; i++) { const x = (r() - .5) * (L.w + 90), y = -r() * (T + 70) + 35, big = r() ** 9 * 13 + 1.1, dry = .5 + .5 * Math.sin(x * .013 + y * .021 + 2); if (r() > .25 + dry) continue; s.globalAlpha = .5 + r() * .5; trace(s, Array.from({ length: 7 }, (_, k) => { const a = k / 7 * TAU, d = big * (.5 + r()); return [x + d * 1.5 * Math.cos(a), y + d * Math.sin(a)]; })); s.fill(); } }); return L; },
  // Cut from a paper: straight snips, a pale edge, a small shadow, and the back of some other story.
  paper(g, ch, wide, r, c, { kind = 0 } = {}) {
    const L = P(ch, ["didot", "heavy", "clarendon", "hoefler"][kind], wide * .78), w = L.w / 2 + Math.min(34, wide * .09), k = () => (r() - .5) * 34, sheetC = ["#efe9da", c[0], "#fffdf6", "#1b1917"][kind], ink = ["#191512", INK, c[2], "#f7f2e6"][kind];
    const cut = [[-w + k(), -T - 46 + k()], [w * .3 + k(), -T - 58 + k() * .6], [w + k(), -T - 40 + k()], [w + 8 + k() * .7, -T * .45], [w + k(), 34 + k()], [-w * .2, 44 + k() * .6], [-w + k(), 36 + k()], [-w - 6 + k() * .7, -T * .55]];
    g.save(); g.shadowColor = "rgb(0 0 0 / .62)"; g.shadowBlur = 20; g.shadowOffsetX = 10; g.shadowOffsetY = 15; g.fillStyle = sheetC; trace(g, cut); g.closePath(); g.fill(); g.restore();
    apart(g, (s) => {
      s.fillStyle = sheetC; trace(s, cut); s.closePath(); s.fill(); s.globalCompositeOperation = "source-atop";
      if (kind === 0) { s.fillStyle = "rgb(40 34 28 / .3)"; for (let col = -2; col < 3; col++) for (let y = -T - 90; y < 90; y += 13) { let x = col * 128 - 50; const end = x + (r() < .13 ? 60 : 112); while (x < end) { const word = 8 + r() * 26; s.fillRect(x, y, Math.min(word, end - x), 5); x += word + 6; } } s.fillStyle = "rgb(239 233 218 / .52)"; s.fillRect(-w - 90, -T - 100, 2 * w + 180, T + 200); }
      if (kind === 1) screen(s, L, "rgb(0 0 0 / .16)", 15, (x, y) => 6 * ramp(x + y * .3, -w, w * 1.4)); if (kind === 2) { s.fillStyle = c[0]; s.fillRect(-w - 60, -T * .2, 2 * w + 120, T); screen(s, L, WHITE, 17, (x, y) => 9 * ramp(y, T * .05, -T * .26)); }
      const fold = s.createLinearGradient(-w, -T, w, 0); fold.addColorStop(0, "rgb(255 255 255 / .28)"); fold.addColorStop(.47, "rgb(255 255 255 / 0)"); fold.addColorStop(.5, "rgb(0 0 0 / .13)"); fold.addColorStop(1, "rgb(0 0 0 / .05)"); s.fillStyle = fold; s.fillRect(-w - 90, -T - 100, 2 * w + 180, T + 200);
      s.globalAlpha = .92; if (kind === 2) { s.fillStyle = INK; L.fill(s); } else { s.fillStyle = ink; L.fill(s); } s.globalAlpha = 1;
      s.strokeStyle = "rgb(255 255 255 / .85)"; s.lineWidth = 7; trace(s, cut); s.closePath(); s.stroke();
    }); return { w: 2 * w };
  },
  // Strips of tape pulled off the roll and pressed down along the bones, one over the other.
  tape(g, ch, wide, r, c) {
    const B = BONES[ch], bw = wideOf(B), sw = T * .19, h = T - sw, w = clamp(bw / 100 * h, wide * .78 - sw, wide * 1.08 - sw), at = ([x, y]) => [x / bw * w - w / 2, y / 100 * h - h - sw / 2];
    for (const l of B) { const n = Math.max(4, Math.round(l.length / 5)), few = l.length > 8 ? Array.from({ length: n }, (_, i) => l[Math.round(i / (n - 1) * (l.length - 1))]) : l; for (let i = 1; i < few.length; i++) {
      const [ax, ay] = at(few[i - 1]), [bx, by] = at(few[i]), long = Math.hypot(bx - ax, by - ay), over = sw * (.42 + r() * .16); if (long < 4) continue; g.save(); g.translate(ax, ay); g.rotate(Math.atan2(by - ay, bx - ax) + (r() - .5) * .05);
      const edge = (x, dir) => Array.from({ length: 9 }, (_, k) => [x + (r() * 9 + (k % 2) * 7) * dir, mix(-.5, .5, k / 8) * sw]), strip = [...edge(-over, -1), ...edge(long + over, 1).reverse()];
      g.shadowColor = "rgb(0 0 0 / .4)"; g.shadowBlur = 9; g.shadowOffsetX = 4; g.shadowOffsetY = 6; g.fillStyle = c[0]; g.globalAlpha = .93; trace(g, strip); g.closePath(); g.fill(); g.shadowColor = "transparent"; g.clip(); g.globalAlpha = 1;
      for (let k = 0; k < 7; k++) { g.fillStyle = `rgb(${k % 2 ? "255 255 255" : "60 30 0"} / ${.04 + r() * .1})`; g.fillRect(-over - 20 + r() * long, -sw, 5 + r() * 40, sw * 2); } g.fillStyle = "rgb(255 255 255 / .35)"; g.fillRect(-over - 20, -sw / 2, long + 2 * over + 40, 4); g.fillStyle = "rgb(60 25 0 / .22)"; g.fillRect(-over - 20, sw / 2 - 5, long + 2 * over + 40, 5); g.restore(); } }
    return { w: w + sw };
  },
};
const NEEDS = { nib: NIB, pixel: DOTS, lanes: BONES, tape: BONES };
const can = (name, ch) => (!NEEDS[name] || ch in NEEDS[name]) && !(name === "torn" && ch === "D");      // a torn D is a B

// Letters are kept once made; the oldest go when there are too many.
const kept = new Map(), CELL = [1240, 760, 640, 600];
function letter(ch, name, wide, seed, colours, more) {
  const key = [ch, name, Math.round(wide), seed, colours.join(), JSON.stringify(more ?? 0)].join("|"); let s = kept.get(key); if (s) { kept.delete(key); kept.set(key, s); return s; }
  if (kept.size > 46) { const [old, sheet] = kept.entries().next().value; kept.delete(old); s = sheet; s.reset(); } else s = sheet(CELL[0], CELL[1]);
  s.translate(CELL[2], CELL[3]); STUFF[name](s, ch, wide, dice(seed), colours, more); kept.set(key, s); return s;
}
const lay = (g, s, x, y, tall, turn = 0, size = 1) => { g.save(); g.translate(x, y - tall / 2); g.rotate(turn); g.scale(tall / TALL * size, tall / TALL * size); g.imageSmoothingQuality = "high"; g.drawImage(s.canvas, -CELL[2], -CELL[3] + TALL / 2); g.restore(); };


// ================================================================ when

// Frames, 30 a second. Letters live on these; the camera and the grounds do not know them.
const FPS = 30, AT = { bang: 18, two: 41, glass: 95, fonts: 101, blues: 131, logos: 161, demand: 191, dive: 262, page: 274, end: 376, last: 510 };
const C = { nib: [[WHITE, TOMATO, SKY], [GOLD, TOMATO, INK]], pixel: [[GOLD, TOMATO, INK], [PINK, TOMATO, INK]], stripes: [[GOLD, TOMATO, INK], [PINK, BLUE, INK]], lanes: [[SKY, BLUE, INK], [PINK, TOMATO, INK]], hatch: [[TOMATO, SKY, INK], [LEAF, WHITE, INK]],
  halves: [[GOLD, PINK, TOMATO], [WHITE, SKY, BLUE], [GOLD, LEAF, BLUE]], didone: [[GOLD, TOMATO, INK], [WHITE, SKY, BLUE], [PINK, TOMATO, INK]], inline: [[LEAF, BLUE, INK], [WHITE, TOMATO, TOMATO]], brush: [[PINK, TOMATO, INK], [LEAF, BLUE, INK]], block: [[PINK, 0, INK], [TOMATO, 0, INK]],
  hair: [[WHITE, PINK, INK]], thorns: [[TOMATO, GOLD, "#7d1605"], [GOLD, TOMATO, "#a34a00"]], torn: [[SKY, TOMATO, GOLD], [WHITE, TOMATO, SKY]], shards: [[]], stamp: [[TOMATO], [WHITE]], paper: [[GOLD, 0, TOMATO], [PINK, 0, BLUE], [SKY, 0, TOMATO]], tape: [["#efdcae"], [SKY]], slab: [[WHITE, GOLD, TOMATO]] };
const ALL = Object.keys(STUFF), RANSOM = [...ALL.filter((n) => n !== "slab" && n !== "hair"), "paper", "paper", "paper", "slab"];

// How wide each letter's place is, whoever comes to stand in it.
const PLACE = { W: 1.3, " ": .4, ".": .3, 1: .7, E: .84, L: .8, F: .84, S: .88, Y: .96, T: .9 };
function row(text, { x, y, tall, to, real }) {
  let list, sum = 0; if (real) { probe.font = '700 400px "Futura"'; const k = tall / probe.measureText("H").actualBoundingBoxAscent; list = [...text].map((ch, i) => { const m = probe.measureText(ch); return { ch, from: (probe.measureText(text.slice(0, i + 1)).width - m.width + (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2) * k, w: (m.actualBoundingBoxRight + m.actualBoundingBoxLeft) * k }; }); return list.filter((l) => l.ch !== " ").map((l) => ({ ch: l.ch, x: x + l.from, y, tall, wide: l.w })); }
  const all = [...text].reduce((s, ch) => s + (PLACE[ch] ?? .95), 0), one = (to - x) / all; return [...text].map((ch) => { const w = (PLACE[ch] ?? .95) * one, at = x + (sum + w / 2); sum += w; return { ch, x: at, y, tall, wide: w }; }).filter((l) => l.ch !== " ");
}

const HITS = [];                               // everything that is heard: { f, x, kind }
// Who wears what, and from which frame on. `from` is when each letter comes, `calm` when they stop, `win` when each gives up.
function dress(letters, { from, calm, seed, names = RANSOM, colours, rate = () => 2, every = 3, win = [], last = 1e9, lone = -1, rest = [], settle = 1e9 }) {
  const r = dice(seed), plan = letters.map(() => []), now = letters.map(() => null), changed = letters.map(() => -9);
  let papers = 0; const put = (i, f, set3) => {
    const { ch } = letters[i], beside = [now[i - 1], now[i + 1]].filter(Boolean), near = now[i] ? [now[i], ...beside] : beside, used = (n) => now.filter((s) => s?.name === n).length, fresh = names.filter((n) => can(n, ch) && !near.some((s) => s.name === n && n !== "paper") && (n !== "thorns" || (i && i < letters.length - 1)) && (ch !== "." || ["slab", "hatch", "halves", "didone"].includes(n)));
    const least = Math.min(...fresh.map((n) => n === "paper" ? used(n) - 1 : used(n))), pool = fresh.filter((n) => (n === "paper" ? used(n) - 1 : used(n)) <= least), name = set3?.[0] ?? pool[Math.floor(r() * pool.length)] ?? names[0];
    const set = name === "slab" && !colours ? C.slab : colours ?? C[name], fit = set.filter((c) => !beside.some((s) => s.colours[0] === c[0])), c = set3 ? set[set3[1] ?? 0] : (fit.length ? fit : set)[Math.floor(r() * (fit.length || set.length))], kind = set3?.[2] ?? papers++ % 4;
    const lean = (r() < .5 ? -1 : 1) * (.02 + r() * .1); now[i] = { f, name, colours: c, seed: Math.floor(r() * 1e6), turn: lean, up: (r() - .5) * .15, size: .92 + r() * .14, more: name === "paper" ? { kind } : undefined }; plan[i].push(now[i]); changed[i] = f; HITS.push({ f, x: letters[i].x / W, kind: "tick" });
  };
  letters.forEach((l, i) => put(i, from[i] ?? from[0])); const first = Math.min(...from);
  for (let f = first + 3; f < last; f += every) { const loud = f < calm, n = loud ? rate(f) : lone >= 0 && f % (every * 2) < every ? 1 : 0; for (let k = 0; k < n; k++) { const free = letters.map((_, i) => i).filter((i) => f - changed[i] > 4 && (from[i] ?? from[0]) < f - 2 && !(rest[i] && f >= settle + (i * 5) % letters.length) && !(win[i] <= f)); const i = loud ? free[Math.floor(r() * free.length)] : lone; if (i !== undefined) put(i, f); } }
  rest.forEach((what, i) => { const f = settle + (i * 5) % letters.length; if (what && i !== lone) put(i, f, what); });
  win.forEach((f, i) => { if (f === undefined) return; plan[i] = plan[i].filter((s) => s.f < f); plan[i].push({ f, name: "slab", colours: C.slab[0], seed: 1, turn: 0, up: 0, size: 1, lands: true }); HITS.push({ f, x: letters[i].x / W, kind: "land" }); });
  plan.forEach((p) => p.sort((a, b) => a.f - b.f)); return { letters, plan };
}
const relapse = (word, i, f, long, name, colours, seed) => { word.plan[i].push({ f, name, colours, seed, turn: -.09, up: .05, size: 1.06 }, { f: f + long, name: "slab", colours: C.slab[0], seed: 1, turn: 0, up: 0, size: 1, lands: true }); HITS.push({ f, x: word.letters[i].x / W, kind: "tick" }, { f: f + long, x: word.letters[i].x / W, kind: "land" }); };
const worn = (word, i, f) => word.plan[i].findLast((s) => s.f <= f);

const big = row("WE HAVE", { x: 90, y: 745, tall: 400, to: 1830 }), high = row("WE HAVE", { x: 210, y: 500, tall: 350, to: 1650 }), low = row("YOUR BRAND.", { x: 76, y: 935, tall: 340, to: 1846 });
const ORDER = [0, 5, 2, 7, 3, 9, 1, 6, 4, 8], come = low.map((_, i) => AT.two + ORDER.indexOf(i));
const one = dress(big, { from: [AT.bang + 4], calm: 86, last: 95, seed: 5, rate: (f) => f < AT.two ? 2 : 1, settle: 72, rest: [["didone", 0], ["paper", 0, 3], ["hatch", 0], ["slab", 0], ["halves", 1], ["inline", 0]] }), two = dress(low, { from: come, calm: 88, last: 95, seed: 23, rate: (f) => f < 66 ? 2 : 1, settle: 70, rest: [["stripes", 0], ["paper", 2, 1], ["block", 0], ["nib", 0], ["lanes", 0], ["thorns", 1], ["paper", 0, 0], ["brush", 0], ["inline", 1], ["slab", 0]] });
const GLASS = [...high, ...low];
const N1 = [[WHITE, INK, PINK], [PINK, INK, WHITE], [GOLD, INK, WHITE], [INK, PINK, WHITE, WHITE]], NAVY = "#0a1968", N2 = [[WHITE, NAVY, "#7fb6ff", NAVY], ["#bcd9ff", NAVY, WHITE, NAVY], ["#74b8ff", NAVY, WHITE, NAVY], [NAVY, "#9cc8ff", WHITE, "#9cc8ff"]], N3 = [[WHITE, INK, TOMATO], [INK, WHITE, WHITE, WHITE], [TOMATO, INK, WHITE], ["#ffd98f", TOMATO, INK]];
const quick = (text, f, seed, colours, names, lone, more = {}) => { const letters = row(text, { x: 90, y: 775, tall: 460, to: 1830, ...more }), n = letters.length, order = letters.map((_, i) => i).sort((a, b) => (a * 5 + 2) % n - (b * 5 + 2) % n); return dress(letters, { from: letters.map((_, i) => f + Math.floor(order.indexOf(i) * .7)), calm: f + 12, last: f + 30, seed, names, colours, lone, rate: () => 2, every: 3, settle: f + 7, rest: more.rest }); };
const fonts = quick("11 FONTS", AT.fonts, 71, N1, ["nib", "stripes", "didone", "brush", "block", "stamp", "thorns", "lanes", "pixel", "halves"], 4, { rest: [["stripes", 2], ["block", 0], ["lanes", 0], ["inline", 3], null, ["brush", 1], ["nib", 0]] });
const blues = quick("19 BLUES", AT.blues, 82, N2, ["halves", "hatch", "lanes", "inline", "didone", "block", "torn", "stripes", "thorns", "brush", "pixel"], 6, { rest: [["stripes", 0], ["inline", 1], ["block", 0], ["torn", 2], ["halves", 0], ["hatch", 0], null] }), logos = quick("4 LOGOS", AT.logos, 93, N3, ["inline", "stripes", "stamp", "halves", "pixel", "torn", "thorns", "didone", "hatch"], 4, { y: 1000, tall: 430, rest: [["halves", 3], ["inline", 1], ["lanes", 0], ["thorns", 2], null, ["didone", 1]] });
const DX = 330, use = row("USE", { x: DX, y: 495, tall: 385, real: true }), ask = row("ONE.", { x: DX - 8, y: 955, tall: 385, real: true }), D = AT.demand;
const demand = dress([...use, ...ask], { from: [0, 3, 1, 4, 2, 6, 5].map((k) => D + Math.floor(k * .8)), calm: D + 46, last: D + 46, seed: 133, rate: () => 2, win: [D + 27, D + 40, D + 20, D + 45, D + 24, D + 34, D + 37] });
relapse(demand, 0, D + 51, 4, "nib", [GOLD, TOMATO, INK], 3);
const CORRECT = AT.end + 38; HITS.push({ f: CORRECT, x: .3, kind: "land" });

// ================================================================ grounds

// A dry brush: some dozens of hairs, each with its own start, end and load.
function bristles(g, r, x, y, long, turn, broad, colour, load) {
  g.save(); g.translate(x, y); g.rotate(turn); g.strokeStyle = colour; const n = broad / 2.1; g.globalAlpha = load * .16; g.lineWidth = broad * .7; g.beginPath(); g.moveTo(-long * .3, 0); g.lineTo(long * .25, 0); g.stroke(); for (let i = 0; i < n; i++) { if (r() < .22) continue; const v = (i / n - .5) * broad + r(), a = -long / 2 + r() ** 2 * long * .35, b = long / 2 - r() ** 1.6 * long * .5; g.globalAlpha = load * (.25 + r() * .75) * (1 - (2 * Math.abs(i / n - .5)) ** 3 * .6); g.lineWidth = .6 + r() * 2; g.beginPath(); g.moveTo(a, v); g.quadraticCurveTo(0, v + (r() - .5) * 5, b, v + (r() - .5) * 3); g.stroke(); } g.restore();
}
const GW = 2140, GH = 1220;
function brushed(seed, deep, mid, paints, lines) {
  const g = sheet(GW, GH), r = dice(seed), k = g.createRadialGradient(GW * .46, GH * .5, 60, GW * .5, GH * .5, GW * .62); k.addColorStop(0, mid); k.addColorStop(1, deep); g.fillStyle = k; g.fillRect(0, 0, GW, GH);
  for (let i = 0; i < 54; i++) { const a = r() < .72 ? -.62 + (r() - .5) * .16 : .5 + (r() - .5) * .14; bristles(g, r, r() * GW, r() * GH, 260 + r() * 900, a, 30 + r() * 170, paints[Math.floor(r() * paints.length)], .22 + r() * .5); }
  // A field of dots in one corner, and a small one across from it.
  const field = (cx, cy, size, c) => { g.fillStyle = c; for (let j = -40; j < 40; j++) for (let i = -40; i < 40; i++) { const x = (i + (j & 1) / 2) * 17, y = j * 8.5, d = Math.hypot(x, y) / size; if (d < 1) { g.globalAlpha = .5 * (1 - d); g.beginPath(); g.arc(cx + x, cy + y, 4.6 * (1 - d * .7), 0, TAU); g.fill(); } } g.globalAlpha = 1; }; field(GW * .22, GH * .1, 340, "#000"); field(GW * .8, GH * .9, 330, paints[0]);
  const near = sheet(GW, GH); for (let i = 0; i < 30; i++) { const a = (r() < .6 ? -.62 : .5) + (r() - .5) * .5, x = r() * GW, y = r() * GH, d = 90 + r() * 480; near.strokeStyle = lines[i % lines.length]; near.globalAlpha = .25 + r() * .5; near.lineWidth = 1 + r() * 1.6; near.beginPath(); near.moveTo(x, y); near.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); near.stroke(); }
  for (let i = 0; i < 74; i++) { near.fillStyle = lines[Math.floor(r() * lines.length)]; near.globalAlpha = .35 + r() * .6; near.beginPath(); near.arc(r() * GW, r() * GH, 1.6 + r() ** 3 * 7, 0, TAU); near.fill(); } return { far: g.canvas, near: near.canvas };
}
function flat(colour, light, dark) {
  const g = sheet(GW, GH), k = g.createRadialGradient(GW * .5, GH * .46, 80, GW * .5, GH * .5, GW * .62), r = dice(9); k.addColorStop(0, light); k.addColorStop(.6, colour); k.addColorStop(1, dark); g.fillStyle = k; g.fillRect(0, 0, GW, GH);
  for (let i = 0; i < 26; i++) bristles(g, r, r() * GW, r() * GH, 700 + r() * 900, -.04 + r() * .05, 60 + r() * 150, r() < .5 ? light : dark, .1); g.fillStyle = dark; for (let j = 0; j * 9 < GH; j++) for (let i = 0; i * 18 < GW; i++) { const y = j * 9, s = 4 * ramp(y, GH * .5, GH); if (s > .4) { g.globalAlpha = .55; g.beginPath(); g.arc((i + (j & 1) / 2) * 18, y, s, 0, TAU); g.fill(); } } return { far: g.canvas };
}
const made = {}, ground = (name) => made[name] ??= { note: () => brushed(4, "#021310", "#0a4238", ["#0f7a60", "#0b5a4c", "#c23a1c", "#0a6a73", "#146b3c", "#1a8f7a"], ["#ffbe1a", "#ff6a45", "#4fd6b4", "#ff9dbb"]), demand: () => brushed(12, "#130405", "#4a1210", ["#a3200f", "#7c1a1a", "#c4501a", "#5b1430", "#8a2b0c", "#1c5c78"], ["#ffbe1a", "#ff7d5c", "#ff9dbb", "#57b4ff"]),
  fonts: () => flat("#b41f1c", "#cf2b22", "#6e0d12"), blues: () => flat("#1b3ff2", "#2a4dff", "#0a1f9c"), logos: () => flat("#b06a00", "#c87c06", "#6b3c00") }[name]();

// Nineteen blues, and nobody ever chose two of them on purpose.
const BLUES = ["#1b3ff2", "#2450e8", "#1746d1", "#2f5bff", "#1a39c4", "#2a63e6", "#3a55f5", "#1f4fd8", "#1238b0", "#3b6cf0", "#2247ff", "#1c57c9", "#4470ff", "#2b3fd6", "#1d4ae0", "#3560dd", "#142fa6", "#2f74e8", "#2036e0"];
const halfmoon = (g, x, y, s, { ink = "#fff", line = 0, wide = 1 } = {}) => { g.save(); g.translate(x, y - s * .2); g.scale(wide, 1); g.fillStyle = g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = "round"; for (const [a, down] of [[.25, 0], [-.25, .4]]) { g.beginPath(); g.arc(0, s * down, s, TAU * a, TAU * (a + .5)); g.closePath(); line ? g.stroke() : g.fill(); } g.restore(); };
const BEHIND = {
  fonts(g, p) { const F = ['900 $ "Superclarendon"', '$ "Impact"', '700 $ "Didot"', '700 $ "Kaushan Script"', '700 $ "American Typewriter"', '$ "MedievalSharp"', '700 $ "Nunito"', '$ "Phosphate"', '900 $ "Snell Roundhand"', '700 $ "Courier Prime"', '700 $ "Marker Felt"']; g.fillStyle = "#ff8f7a"; g.globalAlpha = .5; g.textBaseline = "alphabetic"; g.textAlign = "center"; F.forEach((f, i) => { const upper = i < 6; g.font = f.replace("$", "470px"); g.fillText("R", upper ? 150 + i * 324 + p * 36 - 18 : 280 + (i - 6) * 340 - p * 36 + 18, upper ? 440 : 990); }); g.globalAlpha = 1; g.textAlign = "left"; },
  blues(g, p) { BLUES.forEach((c, i) => { const w = W / 19; g.fillStyle = c; g.globalAlpha = 1; g.fillRect(i * w, -30, w + 1, H + 60); g.save(); g.translate(i * w + w * .5 + 12, 1015 - p * 22); g.rotate(-TAU / 4); g.font = '500 36px "Futura"'; g.fillStyle = "rgb(255 255 255 / .78)"; g.fillText(c, 0, 0); g.restore(); }); },
  logos(g, p) { const c = "#ffd27a", y = 300, x = [270, 735, 1175, 1600].map((x) => x + 14 - p * 28); g.globalAlpha = .8; halfmoon(g, x[0], y, 145, { ink: c }); halfmoon(g, x[1], y, 141, { ink: c, line: 9 }); g.save(); g.translate(x[2], y); g.rotate(-.3); for (let i = 24; i > 0; i--) halfmoon(g, i * 1.5, i * 1.5, 138, { ink: "#7c4200" }); halfmoon(g, 0, 0, 138, { ink: c }); g.restore(); halfmoon(g, x[3], y, 141, { ink: c, wide: 1.6 }); g.globalAlpha = 1; g.fillStyle = "#ffe9bd"; g.font = '500 40px "Futura"'; g.textAlign = "center"; ["logo", "logo new", "logo new 2", "logo wide"].forEach((n, i) => g.fillText(n, x[i], 84)); g.textAlign = "left"; },
};

// ================================================================ the page all this was about

const SANS = (px, bold) => `${bold ? 700 : 500} ${px}px "Futura"`, GREY = "#5b6070", TRUE = BLUE;
const say = (g, text, x, y, px, { bold = false, ink = INK, align = "left" } = {}) => { g.font = SANS(px, bold); g.fillStyle = ink; g.textAlign = align; g.textBaseline = "alphabetic"; stage.says(text, () => g.fillText(text, x, y)); g.textAlign = "left"; };
const FILES = Array.from({ length: 214 }, (_, i) => ({ col: Math.floor(i / 5), row: i % 5, was: 1 + Math.floor(dice(i + 900)() * 18) }));
const turned = ({ col, row }, f) => f >= AT.page + 34 + col * .8 + ((row * 3 + col * 2) % 5) * .9;
function kit(g, f) {
  const X = 210, Y = 62, SW = 1500, SH = 956, L = X + 66, R = X + SW - 66;
  g.fillStyle = "#fff"; g.fillRect(X, Y, SW, SH); halfmoon(g, L + 28, Y + 78, 28, { ink: TRUE }); say(g, "Halfmoon", L + 72, Y + 94, 46, { bold: true }); say(g, "Custody. Page 1 of 1.", R, Y + 92, 36, { ink: GREY, align: "right" }); g.fillStyle = "#d9dbe2"; g.fillRect(L, Y + 134, R - L, 2);
  const c = [L, L + 560, L + 1022], base = Y + 446; g.font = SANS(320, true); g.fillStyle = INK; g.fillText("Aa", c[0] - 3, base); g.fillStyle = TRUE; g.fillRect(c[1], base - 240, 240, 240); halfmoon(g, c[2] + 100, base - 120, 100, { ink: TRUE });
  [["One font", "It was 11."], ["One blue", "It was 19."], ["One logo", "It was 4."]].forEach(([a, b], i) => { say(g, a, c[i], base + 74, 46, { bold: true }); say(g, b, c[i], base + 122, 36, { ink: GREY }); });
  g.fillStyle = "#d9dbe2"; g.fillRect(L, base + 160, R - L, 2); const n = FILES.filter((file) => turned(file, f)).length; say(g, `Used in ${n} of 214 files`, L, base + 226, 46, { bold: true });
  for (const file of FILES) { const x = L + file.col * 32, y = base + 258 + file.row * 46, on = turned(file, f); g.fillStyle = on ? TRUE : BLUES[file.was]; g.fillRect(x, y, 22, 34); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x + 14, y); g.lineTo(x + 22, y); g.lineTo(x + 22, y + 8); g.fill(); }
}
function returned(g, f) {
  const px = 270, words = ["Returned", "unharmed."]; words.forEach((word, k) => { g.font = SANS(px, true); let x = 196; const y = 420 + k * 270; [...word].forEach((ch, i) => { g.font = SANS(px, true); const whole = g.measureText(word.slice(0, i + 1)).width, own = g.measureText(ch).width, at = x + whole - own; g.fillStyle = "#fff"; if (ch === "h" && f < CORRECT) { const n = nib("H", 25), k = 1.4; g.save(); g.translate(at + own * .07, y - 100 * k); g.scale(own * .86 / (n.box[2] - n.box[0]), k); g.translate(-n.box[0], 0); g.fill(n.path); g.restore(); return; } const s = ch === "h" && f < CORRECT + 2 ? 1.12 : 1; g.save(); g.translate(at + own / 2, y); g.scale(s, s); g.fillText(ch, -own / 2, 0); g.restore(); }); });
  if (f >= AT.end + 52) { say(g, "Custody", 206, 924, 78, { bold: true, ink: "#fff" }); say(g, "Keeps a brand to one page.", 588, 924, 46, { ink: "#fff" }); }
}
function page(g, t) {
  const f = t * FPS; g.fillStyle = TRUE; g.fillRect(-W, -H, W * 3, H * 3); const up = soft(ramp(f, AT.end, AT.end + 13)); if (up > 0) { g.save(); g.beginPath(); g.rect(0, 1018 - up * 1080, W, H * 2); g.clip(); returned(g, f); g.restore(); } if (up < 1) { g.save(); g.translate(0, -up * 1080); kit(g, f); g.restore(); }
}

// ================================================================ the picture

const view = document.getElementById("film"), over = document.getElementById("page").getContext("2d"), scene = sheet(W * FINE, H * FINE), front = sheet(W * FINE, H * FINE);
const ZOOM = 16.5, HOLE = { x: ask[0].x + 23, y: ask[0].y - ask[0].tall / 2 + 20 };
const paint = stage.shader(view, `
    uniform sampler2D scene; uniform float tube, smear, seed; uniform vec2 eye;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 lin(vec3 c) { return c * c; }
    vec3 look(vec2 uv, vec2 off) { return vec3(textureLod(scene, uv + off, 0.).r, textureLod(scene, uv, 0.).g, textureLod(scene, uv - off, 0.).b); }
    void main() {
      vec2 c = at * 2. - 1.; float r2 = dot(c * vec2(1., .86), c * vec2(1., .86));
      // The tube: the middle swells, the corners run away.
      vec2 b = c * mix(1., .976 + .0145 * r2, tube), uv = b * .5 + .5;
      vec2 off = tube * (c * vec2(1., .56) * (.0002 + .0009 * r2) + vec2(.00055, 0.));
      vec3 s = lin(look(uv, off)) * .6 + lin(look(uv, off * 1.9)) * .4;
      if (smear > 0.) { vec3 sum = vec3(0); float j = hash(at * 1080. + seed); for (int i = 0; i < 18; i++) { float k = (float(i) + j) / 18.; sum += lin(look(eye + (uv - eye) * (1. - smear * k), off)); } s = sum / 18.; }
      // Light that spreads in the glass.
      vec3 wide = vec3(0); for (int i = 0; i < 12; i++) { float a = float(i) * 2.399, d = sqrt((float(i) + .5) / 12.); vec2 o = vec2(cos(a), sin(a)) * d * vec2(.5625, 1.); wide += lin(textureLod(scene, uv + o * .018, 3.).rgb) * .6 + lin(textureLod(scene, uv + o * .06, 5.).rgb) * .4; } wide /= 12.;
      s += tube * (wide * .13 + max(wide - .3, 0.) * .22);
      vec3 v = sqrt(max(s, 0.));
      // Scan lines, corners, black that is not quite black, grain.
      v *= 1. - tube * .075 * (.5 - .5 * cos(uv.y * 1080. / 3. * 6.28318)); v *= 1. - tube * .55 * smoothstep(.5, 1.9, r2);
      vec2 q = abs(b) - vec2(1. - .05 * .5625, 1. - .05); float edge = length(max(q * vec2(1.7778, 1.), 0.)) - .05; v *= mix(1., 1. - smoothstep(-.012, .004, edge), tube);
      v = mix(v, v * .975 + .012, tube); v += tube * (hash(at * vec2(1920., 1080.) + seed * 17.) - .5) * .05; colour = vec4(v, 1.);
    }`);

const fall = (p) => mix(p, p * p * (3 - 2 * p), .75);
// Slices that lie wrong. Held for two frames, like the letters.
function slices(f) {
  const near = (at, long) => f >= at && f < at + long, two = Math.floor(f / 2) * 2, r = dice(two * 31 + 7), out = []; let power = 0;
  if (near(AT.bang, 2)) power = .62; else if (near(AT.bang + 2, 2)) power = .26; else if (near(AT.two, 6)) power = .34 - (f - AT.two) * .03; else if (near(AT.glass, 2) || near(AT.glass + 4, 2)) power = .3; else for (const k of ["fonts", "blues", "logos", "demand"]) if (near(AT[k], 4)) power = .3 - (f - AT[k]) * .05;
  if (near(AT.dive, 7)) return Array.from({ length: 7 }, (_, i) => [40 + (i + r() * .7) * 145, 4 + r() * 22, (r() - .5) * 110]);
  if (power) { for (let y = 0; y < H;) { const h = 7 + r() * (f < AT.bang + 4 ? 24 : 62); if (r() < .85) out.push([y, h, (r() - .5) * 2 * Math.abs(r()) ** 1.3 * power * 520]); y += h; } return out; }
  const calm = f > AT.demand + 58 || (f > AT.demand + 47 && f < AT.demand + 51); if (!calm && f >= AT.bang && Math.floor(f / 3) % 4 === 0) { const q = dice(Math.floor(f / 3) + 400), y = 260 + q() * 640; out.push([y, 4 + q() * 9, (q() - .5) * 90]); if (q() < .5) out.push([y + 30 + q() * 60, 3 + q() * 14, (q() - .5) * 60]); } return out;
}
function word(g, w, f, places = w.letters, shift = 0) {
  // Thorns and long shadows reach to the left, so they lie under the letter before them.
  const low = (s) => s?.name === "thorns" || s?.name === "block"; for (const under of [true, false]) w.letters.forEach((_, i) => { const s = worn(w, i, f); if (!s || low(s) !== under) return; const l = places[i], age = f - s.f, fresh = s.lands ? age < 2 : age < 2 && s === w.plan[i][0], size = s.size * (fresh ? 1.13 : 1); lay(g, letter(l.ch, s.name, l.wide / l.tall * TALL, s.seed, s.colours, s.more), l.x, l.y + s.up * l.tall * (l.ch === "." ? 0 : 1) + (fresh ? l.tall * .05 : 0), l.tall, l.ch === "." ? 0 : s.turn, size); });
}

const ready = Promise.all(['40px "Anton"', '700 40px "Nunito"', '700 40px "Kaushan Script"', '40px "MedievalSharp"', '700 40px "Courier Prime"'].map((f) => document.fonts.load(f)));
stage.draw(async (t) => {
  await ready;
  const f = Math.floor(t * FPS + 1e-4), out = f >= AT.page; over.reset(); over.canvas.style.opacity = out || f < AT.bang ? 1 : 0;
  if (f < AT.bang) { over.fillStyle = "#050505"; over.fillRect(0, 0, W, H); over.textAlign = "center"; over.font = SANS(40); over.fillStyle = "#dedbd4"; stage.says("Dear marketing,", () => over.fillText("Dear marketing,", W / 2, H / 2 + 14)); return; }
  if (out) return page(over, t);
  const part = Object.keys(AT).findLast((k) => f >= AT[k] && k !== "dive"), g = scene, name = { bang: "note", two: "note", glass: "note" }[part] ?? part, start = part === "two" || part === "glass" ? AT.bang : AT[part], long = (t * FPS - start) / 30;
  g.reset(); g.scale(FINE, FINE); const { far, near } = ground(name), fell = t * FPS >= AT.dive ? fall((t * FPS - AT.dive + 1) / (AT.page - AT.dive + .6)) : 0, dive = ZOOM ** fell;
  // The camera: a slow push that never stops. In the dive it falls towards one point.
  const push = 1 + .022 * long * (1 - fell), cam = (g, depth = 1) => { const s = 1 + (push - 1) * depth; if (dive > 1) { const k = (1 / dive - 1 / ZOOM) / (1 - 1 / ZOOM), x = W / 2 + (HOLE.x - W / 2) * push, y = H / 2 + (HOLE.y - H / 2) * push; g.translate(W / 2, H / 2); g.scale(dive, dive); g.translate(-mix(x, W / 2, k), -mix(y, H / 2, k)); } g.translate(W / 2, H / 2); g.scale(s, s); g.translate(-W / 2, -H / 2); };
  g.save(); cam(g, 1.8); g.drawImage(far, -110 - long * 26, -70 + long * 9); g.restore(); if (near) { g.save(); cam(g, 3); g.drawImage(near, -110 - long * 60, -70 + long * 24); g.restore(); }
  if (part === "glass") { g.fillStyle = "rgb(4 3 3 / .8)"; g.fillRect(0, 0, W, H); }
  stage.says({ bang: "WE HAVE", two: "WE HAVE YOUR BRAND.", glass: "WE HAVE YOUR BRAND.", fonts: "11 FONTS", blues: "19 BLUES", logos: "4 LOGOS", demand: "USE ONE." }[part]);
  const h = front; h.reset(); h.scale(FINE, FINE); h.save(); cam(h, 1); BEHIND[part]?.(h, long);
  if (f < AT.bang + 4) { for (const l of big) lay(h, letter(l.ch, "slab", l.wide / l.tall * TALL, 1, C.slab[0]), l.x, l.y, l.tall); h.resetTransform(); h.globalCompositeOperation = "source-in"; h.fillStyle = TOMATO; h.fillRect(0, 0, 4000, 3000); }
  else if (part === "bang") word(h, one, f); else if (part === "two") { word(h, one, f, high); word(h, two, f); }
  else if (part === "glass") GLASS.forEach((l, i) => lay(h, letter(l.ch, "shards", l.wide / l.tall * TALL, i * 3 + (f >= AT.glass + 3 ? 50 : 0), []), l.x, l.y, l.tall));
  else if (part === "demand") {
    const o = ask[0], hole = () => { h.save(); h.beginPath(); h.ellipse(o.x, o.y - o.tall / 2, o.tall * .37, o.tall * .4, 0, 0, TAU); h.clip(); h.translate(HOLE.x, HOLE.y); h.scale(1 / ZOOM, 1 / ZOOM); h.translate(-W / 2, -H / 2); page(h, t); h.restore(); };
    const slab = (l) => { h.save(); h.translate(l.x, l.y); h.scale(l.tall / TALL, l.tall / TALL); STUFF.slab(h, l.ch, l.wide / l.tall * TALL, null, C.slab[0], { step: 1 / dive }); h.restore(); };
    if (dive === 1) { if (f >= AT.demand + 58) hole(); word(h, demand, f); }
    // In the fall all light goes to the one letter: the others passing by in white would be a flash too many.
    else { for (const l of demand.letters) if (l !== o && (dive < 3.4 || l === ask[1] || l === use[0])) slab(l); h.globalCompositeOperation = "source-atop"; h.fillStyle = `rgb(24 5 5 / ${.72 * ramp(f, AT.dive - 1, AT.dive + 2)})`; h.fillRect(-W, -H, W * 3, H * 3); h.globalCompositeOperation = "source-over"; hole(); slab(o); }
  } else word(h, { fonts, blues, logos }[part], f);
  h.restore(); g.resetTransform(); const cuts = slices(f).sort((a, b) => a[0] - b[0]); let y = 0; const strip = (a, b, dx) => { a = Math.round(a * FINE); b = Math.round(b * FINE); if (b > a) g.drawImage(front.canvas, 0, a, W * FINE, b - a, dx * FINE, a, W * FINE, b - a); };
  for (const [at, tall, dx] of cuts) { strip(y, at, 0); strip(at, at + tall, dx); y = at + tall; } strip(y, H, 0);
  paint({ scene: scene.canvas, tube: 1 - soft((dive - 1) / (ZOOM - 1)), smear: .03 * fell * (1 - fell) * 4 * .8, seed: f % 61, eye: [.5, .5] });
  const gl = view.getContext("webgl2"); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card gave up");
});
