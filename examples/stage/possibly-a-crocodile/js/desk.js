// The desk: mats, real things with shadows, and a pen that draws. Things are measured in their own units: a picture is 10 units wide and 10 high.
const TALL = innerHeight > innerWidth, X = TALL ? 1080 : 1920, Y = TALL ? 1920 : 1080, MID = X / 2, FPS = 30, BEAT = 60 / 168;
const film = document.getElementById("film"), c = film.getContext("2d"); film.width = X; film.height = Y;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const luck = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const NAMES = "avocado banana broom bulb croissant duck kiwi lemon oilcan pen pliers spectacles spoon stapler_base stapler_top watch".split(" "), PIC = {}, DARK = {};
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });

// ---------------------------------------------------------------- the pen's lines
// S("x,y x,y ...") is a soft line through the points, L(...) one with corners, O(x, y, r, r2) a circle. The last word gives: g the part it moves with, w its width, over: 1 on the thing instead of under it
const pts = (s) => s.trim().split(/\s+/).map((p) => p.split(",").map(Number));
const measure = (p, o) => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, d, long: d[d.length - 1], w: 1, ...o }; };
const L = (s, o) => { const a = pts(s), p = []; for (let i = 1; i < a.length; i++) for (let k = 0; k < 8; k++) p.push([mix(a[i - 1][0], a[i][0], k / 8), mix(a[i - 1][1], a[i][1], k / 8)]); p.push(a[a.length - 1]); return measure(p, o); };
const S = (s, o) => { const a = pts(s), p = []; for (let i = 0; i + 1 < a.length; i++) { const q = [a[Math.max(0, i - 1)], a[i], a[i + 1], a[Math.min(a.length - 1, i + 2)]]; for (let k = 0; k < 12; k++) { const t = k / 12, u = t * t, v = u * t; p.push([0, 1].map((j) => .5 * (2 * q[1][j] + (q[2][j] - q[0][j]) * t + (2 * q[0][j] - 5 * q[1][j] + 4 * q[2][j] - q[3][j]) * u + (3 * q[1][j] - q[0][j] - 3 * q[2][j] + q[3][j]) * v))); } } p.push(a[a.length - 1]); return measure(p, o); };
const O = (x, y, r, r2 = r, o) => { if (typeof r2 === "object") { o = r2; r2 = r; } const p = []; for (let i = 0; i <= 40; i++) { const a = -2 + i / 40 * 6.5; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r2]); } return measure(p, o); };

const CLOUD = (x, y, k, o) => { const p = [[x, y]]; for (const [a, b, r, f, t] of [[.75, -.7, .72, 2.0, 4.6], [1.9, -1.35, .95, 3.3, 5.5], [3.3, -1.15, .8, 3.9, 6.0], [4.4, -.62, .64, 4.3, 7.75]]) for (let i = 0; i <= 14; i++) { const q = mix(f, t, i / 14); p.push([x + (a + Math.cos(q) * r) * k, y + (b + Math.sin(q) * r) * k]); } p.push([x, y]); return measure(p, o); };
let BOLD = 1, TIP = null, SHAKE = 0;                                       // where the pen is on the screen; how the hand trembles (8 times a second once a thing is alive)
const place = (g) => { if (!g) return; const [x, y, r = 0, dx = 0, dy = 0, sx = 1, sy = 1] = g; c.translate(x + dx, y + dy); c.rotate(r); c.scale(sx, sy); c.translate(-x, -y); };
const toScreen = (x, y) => { const m = c.getTransform(); return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; };
function line(q, k, u, thick = 8.5) {                             // k: how much of it is drawn
  if (k <= 0) return; const end = q.long * Math.min(1, k); c.beginPath(); let last = q.p[0];
  q.p.forEach((p, i) => { if (i && q.d[i - 1] >= end) return; let [x, y] = p; if (q.d[i] > end) { const f = (end - q.d[i - 1]) / (q.d[i] - q.d[i - 1]); x = mix(q.p[i - 1][0], x, f); y = mix(q.p[i - 1][1], y, f); } last = [x, y]; const j = i + SHAKE * 31 + q.long * 7; x += (luck(j) - .5) * 1.3 / u; y += (luck(j + .5) - .5) * 1.3 / u; i ? c.lineTo(x, y) : c.moveTo(x, y); });
  if (q.fill && k >= 1) { c.fillStyle = q.fill; c.fill(); }
  c.strokeStyle = q.ink ?? "#fff"; c.lineWidth = thick * BOLD * q.w / u; c.lineCap = c.lineJoin = "round"; c.stroke(); if (k < 1) TIP = toScreen(...last);
}
const share = (list, k) => { const all = list.reduce((a, q) => a + q.long + .5, 0); let left = k * all; return list.map((q) => { const f = left / q.long; left -= q.long + .5; return k >= 1 ? 1 : clamp(f); }); };   // the pen draws one line after the other
function text(t, x, y, size, k, { font = "Hand", weight = 400, ink = "#fff", align = "center" } = {}) {   // written by the pen, from left to right
  if (k <= 0) return; c.font = `${weight} ${size}px ${font}`; c.textAlign = "left"; const w = c.measureText(t).width, l = align === "center" ? x - w / 2 : x; c.fillStyle = ink; c.save();
  if (k < 1) { c.beginPath(); c.rect(l - 40, y - size * 1.2, 40 + w * k, size * 1.8); c.clip(); TIP = toScreen(l + w * k, y - size * .28 + Math.sin(k * w / size * 9) * size * .26); } c.fillText(t, l, y); c.restore();
}

// ---------------------------------------------------------------- mats and things
const MATS = {};
const WORLD = [X + 560, Y + 400], OFF = [-280, -200], EDGE = [-50, -40, X + 100, Y + 80];   // the desk is larger than the picture; the mat lies on it from EDGE[0], EDGE[1], that wide and high
function mat(name, wood, plain) {
  const m = sheet(...WORLD), g = m.getContext("2d"), [x, y, w, h] = plain ? [...OFF, ...WORLD] : EDGE; g.translate(-OFF[0], -OFF[1]);
  g.save(); g.translate(OFF[0], OFF[1]); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(wood, i * 1000, j * 1000, 1001, 1001); g.restore(); g.fillStyle = "#b9743033"; g.fillRect(OFF[0], OFF[1], ...WORLD);
  g.shadowColor = "#0009"; g.shadowBlur = 40; g.shadowOffsetX = 14; g.shadowOffsetY = 20; g.fillStyle = MAT[name]; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); g.shadowColor = "transparent"; g.save(); g.clip();
  if (!plain) for (let i = 0; i * 40 < w; i++) { g.fillStyle = i % 5 ? "#ffffff12" : "#ffffff2e"; g.fillRect(MID + (i - 25) * 40 - 1, y, 2, h); } if (!plain) for (let i = 0; i * 40 < h; i++) { g.fillStyle = i % 5 ? "#ffffff12" : "#ffffff2e"; g.fillRect(x, Y / 2 + (i - (TALL ? 26 : 14)) * 40 - 1, w, 2); }
  g.fillStyle = "#ffffffb0"; g.font = "600 17px Print"; if (!plain) for (let i = 0; i < (TALL ? 57 : 100); i++) { const q = -30 + i * 20, long = i % 10 ? i % 5 ? 9 : 15 : 24; g.fillRect(q, y + 8, 2, long); g.fillRect(q, y + h - 8 - long, 2, long); if (i % 10 === 0) { g.fillText(i / 10, q + 7, y + 32); g.fillText(i / 10, q + 7, y + h - 18); } }
  if (!plain) for (let i = 0; i < (TALL ? 100 : 56); i++) { const q = -10 + i * 20, long = i % 10 ? i % 5 ? 9 : 15 : 24; g.fillRect(x + 8, q, long, 2); g.fillRect(x + w - 8 - long, q, long, 2); if (i % 10 === 0) { g.fillText(i / 10, x + 36, q + 7); g.fillText(i / 10, x + w - 52, q + 7); } }
  for (let i = 0; i < 26000; i++) { g.fillStyle = luck(i) > .5 ? "#ffffff0b" : "#0000000d"; g.fillRect(x + luck(i + .1) * w, y + luck(i + .2) * h, 2.4, 2.4); }
  for (let i = 0; i < 26; i++) { g.strokeStyle = "#ffffff10"; g.lineWidth = 1.4; g.beginPath(); const a = x + luck(i + .3) * w, b = y + luck(i + .4) * h, t = luck(i + .6) * 6; g.moveTo(a, b); g.lineTo(a + Math.cos(t) * 220 * luck(i + .8), b + Math.sin(t) * 220 * luck(i + .8)); g.stroke(); }
  g.restore(); const s = g.createRadialGradient(X / 4, 160, 60, MID, Y / 2, 1500); s.addColorStop(0, "#fff6df44"); s.addColorStop(.35, "#fff6df10"); s.addColorStop(1, "#03061a78"); g.fillStyle = s; g.fillRect(OFF[0], OFF[1], ...WORLD); return m;
}
const lay = (name) => c.drawImage(MATS[name], ...OFF);
// a thing: its picture, where its middle lies in units, turned by rot; h is how high it floats over the mat
function shadow(n, x, y, size, rot, h, sx = 1, sy = 1) { const m = c.getTransform(), k = Math.hypot(m.a, m.b); for (const [d, a, off] of h < .02 ? [[0, .62, .035]] : [[1, .5 * (1 - h * .45), .035 + h * .5]]) { c.save(); const o = off * size; c.setTransform(m.a, m.b, m.c, m.d, m.e + o * k * .62, m.f + o * k); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); c.globalAlpha *= a; const q = size * 1.4; c.drawImage(DARK[n][d ? (h > .35 ? 2 : 1) : 0], -q / 2, -q / 2, q, q); c.restore(); } }
function thing(n, x, y, size, rot = 0, h = 0, sx = 1, sy = 1, dark = 1) { if (dark) shadow(n, x, y, size, rot, h, sx, sy); c.save(); c.translate(x, y); c.rotate(rot); const q = size * (1 + h * .55); c.scale(sx, sy); c.drawImage(PIC[n], -q / 2, -q / 2, q, q); c.restore(); }
function pen(x, y, lift = 0) {   // its point is at x, y
  const q = 760 * (1 + lift * .12); c.save(); c.setTransform(1, 0, 0, 1, x, y); c.scale(-1, 1); c.save(); c.globalAlpha = .42; c.translate(-46 - lift * 60, 34 + lift * 80); c.rotate(.10); c.drawImage(DARK.pen[1], -q * 1.4 * (.84 + .2) / 1.4, -q * 1.4 * (.97 + .2) / 1.4, q * 1.4, q * 1.4); c.restore(); c.drawImage(PIC.pen, -q * .842, -q * .972, q, q); c.restore();
}
const ready = Promise.all([...NAMES.map(async (n) => { const i = PIC[n] = await load(`assets/things/${n}.webp`); DARK[n] = [8, 22, 52].map((b) => { const s = sheet(560, 560), g = s.getContext("2d"); g.filter = `blur(${b * .4}px)`; g.drawImage(i, 80, 80, 400, 400); g.filter = "none"; g.globalCompositeOperation = "source-in"; g.fillStyle = "#050818"; g.fillRect(0, 0, 560, 560); return s; }); }), ...["500", "700", "800"].map((w) => document.fonts.load(`${w} 60px Print`)), document.fonts.load("90px Hand"), load("assets/wood.webp")]).then((a) => { const wood = a[a.length - 1]; for (const n in MAT) MATS[n] = mat(n, wood); MATS.air = mat("blue", wood, 1); });
