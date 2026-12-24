const W = 1920, H = 1080, PAD = 96, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const dice = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const FACE = "Cochin";

// ---- What it says, from large to small. ----
const LARGE = { kind: "CERTIFICATE OF COVER", name: "Amends", what: "insures the work of AI agents.", ask: "Please read the small print.", no: "No. 000 011" };
const KEY1 = "It booked eleven tables for one person.", KEY2 = "The exceptions are in this full stop", KEY3 = "If it goes wrong, we pay.";
// The small print: what agents get wrong. Around the first stop one can read these, line by line, from the one above it outwards.
const NEAR = { "-4": "It sold the chair you were sitting on.", "-3": "It was quite sure.  It rounded up.", "-2": "It cancelled the wrong Thursday.", "-1": "It paid the same invoice twice, politely.", 1: "It thanked the printer and sent it lunch.", 2: "It replied to all, then apologised to all.", 3: "It deleted the backup to make room for the backup.", 4: "It wished your landlord a happy retirement." };
const SMALL = ["It moved the meeting to make room for the meeting.", "It ordered one box of pens. The unit was pallets.", "It gave a refund to somebody who had asked the time.", "It agreed with both sides, in writing.", "It found a cheaper flight, from another continent.", "It chased a late payment from your mother.", "It summed up a forty-page lease as “fine”.", "It hired a second agent to check the first.", "It signed up for the free trial of everything.", "It translated the contract, names included.", "It answered a question nobody had asked, at length.", "It filed the complaint under compliments.", "It renewed the gym.", "It took the joke in the brief as the brief.", "It invited the whole company to your dentist.", "It said “done”.", "It negotiated the price up.", "It called the client by the name of the file."];
const SMALLER = ["Nothing here is hidden. It is only small.", "Being confident is not a defence.", "Cover begins when the agent does.", "We do not send the bill to the agent.", "“It seemed likely” is not a defence.", "A person has read this line. Hello."];

// ---- The sheet, in units of one pixel of the wide view, its middle at 0, 0. ----
const SW = 1756, SH = 940, LEFT = -772, INNER = 806;
const ROSE = { x: 488, y: -62 };
const BAND = { top: 176, pitch: 5.2, rows: 33, size: 3.1 }, KEYROW = 13, X = -318;
const TINY = BAND.size / 21, UNDER = .86;          // the second small print, and how far it lies under a line of the first
const wave = (k, x) => { const a = TAU / 330 * (x - X) + .055 * (k - KEYROW), b = TAU / 137 * (x - X) - .06 * (k - KEYROW); return BAND.top + BAND.pitch * k - 15 * Math.cos(a) - 3.2 * Math.cos(b); };
const slope = (k, x) => (wave(k, x + .01) - wave(k, x - .01)) / .02;

// ---- Measuring ----
const ruler = sheet(8, 8); const wide = (text, font = `100px ${FACE}`) => { ruler.font = font; return ruler.measureText(text).width / 100; };
const MASS = (() => { const g = sheet(2400, 200); g.font = `100px ${FACE}`; const text = SMALL[0] + " " + SMALL[1].slice(0, 6); g.fillText(text, 10, 120); const d = g.getImageData(0, 0, 2400, 200).data; let sum = 0; for (let i = 3; i < d.length; i += 4) sum += d[i] / 255; return sum / (Math.min(2390, wide(text) * 100) * 100); })();

// Words set along a curve from one place on it, forwards and backwards: [word, x, y, angle].
function along(k, dy, size, x0, x1, start, after, before) {
  const out = [], gap = wide(" ") * size, step = (x, by) => { const s = slope(k, x), m = x + by / 2 / Math.hypot(1, s), n = slope(k, m); return x + by / Math.hypot(1, n); };
  const put = (word, x, w) => { const e = step(x, w), y = wave(k, x) + dy, f = wave(k, e) + dy; out.push([word, x, y, Math.atan2(f - y, e - x), w]); return e; };
  let x = start; for (let i = 0; x < x1; i++) { for (const word of after(i).split(" ")) { if (word) x = put(word, x, wide(word) * size); x = step(x, gap); } x = step(x, gap * 1.6); }
  x = start; for (let i = 0; x > x0; i++) { x = step(x, -gap * 2.6); for (const word of before(i).split(" ").reverse()) { if (word) { const w = wide(word) * size; x = step(x, -w); put(word, x, w); } x = step(x, -gap); } }
  return out;
}
const ROWS = [], TINIES = [];
for (let k = 0; k < BAND.rows; k++) {
  const own = (s) => (i) => SMALL[(k * 7 + s * 9 + i * 5) % SMALL.length]   // no line repeats what stands next to it
   , near = k === KEYROW ? KEY1 : NEAR[k - KEYROW];
  const w = near ? wide(near) * BAND.size : 0, shift = k === KEYROW ? 0 : (dice(k, 5) - .5) * 16;
  ROWS.push(along(k, 0, BAND.size, -INNER, INNER, X - w / 2 + shift, (i) => i || !near ? own(1)(i) : near, own(2)));
}
// The second small print: only written out where the camera comes near; elsewhere it stays the hairline that it looks like.
const ONE = ROWS[KEYROW].find(([word]) => word === "one"), AT2 = ONE[1] + ONE[4] * .5, STOP = (() => { const w = wide(KEY2) * TINY, start = AT2 - w / 2, r = TINY * .078; return { start, x: AT2 + w / 2 + r * 1.35, r }; })();
STOP.y = wave(KEYROW, STOP.x) + UNDER - STOP.r * .9;
for (let k = KEYROW - 6; k <= KEYROW + 6; k++) TINIES.push({ k, words: along(k, UNDER, TINY, X - 42, X + 42, k === KEYROW ? STOP.start : X + dice(k, 9), (i) => k === KEYROW && i === 0 ? KEY2 : (k === KEYROW && i === 1 ? " ".repeat(60) : "") + SMALLER[(i + k * 5) % 6], (i) => SMALLER[(i + (k === KEYROW ? 0 : k * 3)) % 6]) });
const LAST = { size: 0, w: wide(KEY3) }; LAST.size = STOP.r * 1.54 / LAST.w;

// Ink creeps into the paper round the full stop, here more, there less: a wandering edge without a beat in it.
const BLEED = Array.from({ length: 720 }, (_, i) => [[23, .0045], [61, .003], [149, .0018]].reduce((sum, [n, a]) => { const x = i / 720 * n, k = Math.floor(x); return sum + a * (mix(dice(k, n), dice((k + 1) % n, n), soft(x - k)) - .5) * 2; }, 0));

// ---- The camera hangs straight above the sheet. Going in, each move keeps one point of the sheet still on the screen. ----
const Z = [1, 24, 24 * 21, 770 / STOP.r];
const PLACES = [[0, 0], [X, wave(KEYROW, X) - .3], [AT2 + .06, wave(KEYROW, AT2) + UNDER - .30], [STOP.x, STOP.y + STOP.r * .02]];
const AT = { in1: 3.2, stop1: 5.9, in2: 8.7, stop2: 11, in3: 13.4, stop3: 15.8, out: 18.8, home: 22, stamp: 23.2 };
const still = (a, b) => [0, 1].map((i) => (a[i] * a[2] - b[i] * b[2]) / (a[2] - b[2]));     // the point that stays where it is between two views [x, y, zoom]
const view = (i) => [...PLACES[i], Z[i]];
function camera(t) {
  const go = (from, to, a, b, ease = soft) => { const F = still(from, to), u = mix(Math.log(from[2]), Math.log(to[2]), ease((t - a) / (b - a))), z = Math.exp(u), s = from[2] / z; return [F[0] + (from[0] - F[0]) * s, F[1] + (from[1] - F[1]) * s, z]; };
  const creep = (v, by) => [v[0], v[1], v[2] * Math.exp(by)], D = .012;
  const v0 = view(0), v1 = view(1), v2 = view(2), v3 = view(3);
  let v = t < AT.in2 ? go(v0, v1, AT.in1, AT.stop1) : t < AT.in3 ? go(v1, v2, AT.in2, AT.stop2) : t < AT.out ? go(v2, v3, AT.in3, AT.stop3) : go(v3, v0, AT.out, AT.home, (x) => soft(x ** .92));
  const breath = D * (t < AT.out ? t : AT.out * (1 - soft((t - AT.out) / (AT.home - AT.out)))) + (t > AT.out ? .006 * Math.max(0, t - AT.home + .6) * soft((t - AT.home + .6) / 1.2) : 0);
  return creep(v, breath);
}

// ---- Printing: one drawing board, a little larger than the frame. Red is the green-black ink, green is the vermilion. ----
const g = sheet(W + 2 * PAD, H + 2 * PAD), BW = W + 2 * PAD, BH = H + 2 * PAD, MAIN = "#f00", SECOND = "#0f0", DOT = "#00f";
let cam = [0, 0, 1]; const sx = (x) => (x - cam[0]) * cam[2] + BW / 2, sy = (y) => (y - cam[1]) * cam[2] + BH / 2;
const seen = (x, y, r) => { const a = sx(x), b = sy(y), c = r * cam[2]; return a + c > 0 && a - c < BW && b + c > 0 && b - c < BH; };
const words = (list, size) => { const F = size * cam[2] / 100; for (const [word, x, y, a, w] of list) { if (!seen(x, y, w + size)) continue; const c = Math.cos(a) * F, s = Math.sin(a) * F; g.setTransform(c, s, -s, c, sx(x), sy(y)); g.fillText(word, 0, 0); } g.resetTransform(); };
// A line of small print from far away: as much ink as the letters hold, laid out as a line.
function hairline(k, dy, size, alpha) {
  const F = size * cam[2], thick = Math.max(1.05, .40 * F), a = clamp(MASS * F / thick * alpha * 1.25); if (a < .004) return;
  const from = Math.max(-INNER, cam[0] - BW / 2 / cam[2]), to = Math.min(INNER, cam[0] + BW / 2 / cam[2]); if (from >= to) return; const mid = wave(k, (from + to) / 2); if (!seen((from + to) / 2, mid, (to - from) / 2 + 40)) return;
  g.globalAlpha = a; g.lineWidth = thick; g.beginPath(); const n = Math.ceil((to - from) * cam[2] / 9); for (let i = 0; i <= n; i++) { const x = mix(from, to, i / n); g.lineTo(sx(x), sy(wave(k, x) + dy - size * .21)); } g.stroke(); g.globalAlpha = 1;
}
const near = (F) => soft((F - 3.6) / 3.2);

// The rosette: many closed curves, each a little larger and a little further round than the last. Where they run together they make cords.
const curve = (f) => { const p = new Path2D(); for (let i = 0; i <= 2400; i++) { const q = i / 2400 * TAU, r = f(q); p.lineTo(Math.cos(q) * r, Math.sin(q) * r); } p.closePath(); return p; };
const many = (n, f) => { const p = new Path2D(); for (let i = 0; i < n; i++) p.addPath(curve(f(i / n))); return p; };
const cords = (u) => (q) => 142 + 146 * u + 15 * Math.sin(16 * q + u * TAU * 2) + 9 * Math.sin(32 * q - u * TAU * 3);
const ROSES = [[MAIN, .72, many(54, cords)], [SECOND, .8, many(14, (u) => (q) => 126 + 11 * Math.sin(16 * q + u * TAU) + 4 * Math.sin(32 * q - u * TAU))]], ROUND = curve(cords(1));
// The border: twisted cords that run round the sheet, with a crossing in every corner.
const BORDER = (() => { const p = new Path2D(), a = SW / 2 - 44, b = SH / 2 - 44, c = 30, sides = [2 * (a - c), 2 * (b - c)], P = 2 * (sides[0] + sides[1]) + TAU * c, n = Math.round(P / 46), N = 9000;
  const place = (s) => { s = ((s % P) + P) % P; const arc = TAU * c / 4; const parts = [[-a + c, -b, 1, 0, sides[0]], [a - c, -b + c, 0, 0, arc], [a, -b + c, 0, 1, sides[1]], [a - c, b - c, 0, 0, arc], [a - c, b, -1, 0, sides[0]], [-a + c, b - c, 0, 0, arc], [-a, b - c, 0, -1, sides[1]], [-a + c, -b + c, 0, 0, arc]]; let i = 0; while (s > parts[i][4]) s -= parts[i++][4]; const [x, y, dx, dy] = parts[i]; if (i % 2 === 0) return [x + dx * s, y + dy * s, dy, -dx]; const q = -Math.PI / 2 + (i - 1) / 2 * Math.PI / 2 + s / c; return [x + Math.cos(q) * c, y + Math.sin(q) * c, Math.cos(q), Math.sin(q)]; };
  for (let j = 0; j < 9; j++) { for (let i = 0; i <= N; i++) { const s = i / N * P, [x, y, nx, ny] = place(s), q = TAU * n * s / P, o = 12 * Math.sin(q / 1 + j / 9 * TAU) * (.72 + .28 * Math.cos(q * 2 + j / 9 * TAU)); i ? p.lineTo(x + nx * o, y + ny * o) : p.moveTo(x + nx * o, y + ny * o); } } const edge = new Path2D(); for (const o of [-16, 16, 19.5]) { for (let i = 0; i <= 3000; i++) { const [x, y, nx, ny] = place(i / 3000 * P); i ? edge.lineTo(x + nx * o, y + ny * o) : edge.moveTo(x + nx * o, y + ny * o); } } return { p, edge }; })();
// A pale net in the second ink under everything.
const NET = (() => { const p = new Path2D(); for (let k = -4; k < 60; k++) for (const s of [1, -1]) { for (let x = -INNER; x <= INNER; x += 8) { const y = -400 + k * 14 + 26 * Math.sin(x / 74 + s * k * .21) * s + 9 * Math.sin(x / 31 - k * .3); x === -INNER ? p.moveTo(x, y) : p.lineTo(x, y); } } return p; })();
const onSheet = (draw) => { g.save(); g.setTransform(cam[2], 0, 0, cam[2], sx(0), sy(0)); draw(); g.restore(); };

// The name: an outline, engraved lines that swell towards the shade, and a cut shadow.
const plate = sheet(BW, BH);
function engraved(text, x, y, size) {
  const p = plate, font = `700 ${size}px ${FACE}`; p.resetTransform(); p.globalCompositeOperation = "source-over"; p.clearRect(0, 0, BW, BH); p.setTransform(cam[2], 0, 0, cam[2], sx(x), sy(y)); p.font = font; p.fillStyle = p.strokeStyle = MAIN; p.lineJoin = "round";
  p.fillText(text, 0, 0); p.globalCompositeOperation = "source-in"; p.beginPath();
  for (let v = -size; v < size * .3; v += 3.9) { const n = 180, L = size * 3.6, w = (u) => .62 + 1.15 * clamp(.5 + .5 * Math.sin(u / 23 + v / 60)) * clamp((v + size * .8) / size); p.moveTo(-20, v); for (let i = 0; i <= n; i++) p.lineTo(-20 + L * i / n, v - w(L * i / n)); for (let i = n; i >= 0; i--) p.lineTo(-20 + L * i / n, v + w(L * i / n)); } p.fill();
  p.globalCompositeOperation = "destination-over"; const q = sheet.shade ??= sheet(BW, BH); q.resetTransform(); q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, BW, BH); q.setTransform(p.getTransform()); q.font = font; q.fillStyle = q.strokeStyle = MAIN; q.lineJoin = "round"; q.lineWidth = 2.4; for (let d = 1; d <= 9; d += .5) { q.save(); q.translate(d, d * .8); q.fillText(text, 0, 0); q.restore(); } q.globalCompositeOperation = "destination-out"; q.fillText(text, 0, 0); q.globalCompositeOperation = "source-over"; q.strokeText(text, 0, 0);
  g.drawImage(p.canvas, 0, 0); g.drawImage(q.canvas, 0, 0);
}
const line = (text, x, y, font, colour = MAIN, spacing = 0, align = "left") => stage.says(text, () => { g.font = font; g.fillStyle = colour; g.letterSpacing = spacing + "px"; g.textAlign = align; g.fillText(text, x, y); g.letterSpacing = "0px"; g.textAlign = "left"; });

function print(t) {
  const z = cam[2]; g.resetTransform(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, BW, BH); g.globalCompositeOperation = "lighter"; g.lineJoin = "round";
  if (z < 60) {
    onSheet(() => { g.strokeStyle = SECOND; g.lineWidth = .38; g.globalAlpha = .55; g.stroke(NET); g.globalAlpha = 1; });
    // the net stays clear of the band and of the rosette, as an engraver would leave it
    g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.beginPath(); for (let x = -INNER - 4; x <= INNER + 4; x += 8) g.lineTo(sx(x), sy(wave(0, x) - 9)); for (let x = INNER + 4; x >= -INNER - 4; x -= 8) g.lineTo(sx(x), sy(wave(BAND.rows - 1, x) + 60)); g.fill(); g.globalCompositeOperation = "lighter";
  }
  g.font = `100px ${FACE}`;
  if (z < 3e4) for (let k = 0; k < BAND.rows; k++) {
    const F = BAND.size * z, a = near(F); g.strokeStyle = g.fillStyle = MAIN;
    if (a < 1) hairline(k, 0, BAND.size, (1 - a) * 1.35);
    const f = TINY * z, b = Math.abs(k - KEYROW) <= 6 ? near(f) : 0;
    if (b < 1) hairline(k, UNDER, TINY, (1 - b) * 1.5);
    if (a > 0) { g.globalAlpha = a; if (k === KEYROW) stage.says(KEY1, () => words(ROWS[k], BAND.size)); else words(ROWS[k], BAND.size); g.globalAlpha = 1; }
    if (b > 0) { g.globalAlpha = b; const { words: list } = TINIES[k - KEYROW + 6]; if (k === KEYROW) stage.says(KEY2 + ".", () => words(list, TINY)); else words(list, TINY); g.globalAlpha = 1; }
  }
  if (z < 60) onSheet(() => {
    g.save(); g.translate(ROSE.x, ROSE.y); g.globalCompositeOperation = "source-over"; g.fillStyle = g.strokeStyle = "#000"; g.lineWidth = 14; g.fill(ROUND); g.stroke(ROUND); g.globalCompositeOperation = "lighter"; for (const [c, w, p] of ROSES) { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); } g.restore();
    g.strokeStyle = MAIN; g.lineWidth = .7; g.stroke(BORDER.p); g.lineWidth = 1.2; g.stroke(BORDER.edge);
  });
  if (z < 30) { stage.says(LARGE.name, () => engraved(LARGE.name, LEFT - 6, -92, 268));
    onSheet(() => { line(LARGE.kind, LEFT, -338, `700 34px ${FACE}`, MAIN, 7); line(LARGE.what, LEFT, 10, `700 63px ${FACE}`); line(LARGE.ask, LEFT, 104, `italic 700 57px ${FACE}`); line(LARGE.no.slice(0, 3), ROSE.x, ROSE.y - 18, `700 36px ${FACE}`, SECOND, 1, "center"); line(LARGE.no.slice(4), ROSE.x, ROSE.y + 28, `700 46px ${FACE}`, SECOND, 2, "center"); }); }
  // the full stop
  if (seen(STOP.x, STOP.y, STOP.r) && STOP.r * z > .4) {
    g.globalCompositeOperation = "source-over"; g.fillStyle = DOT; g.beginPath(); for (let i = 0; i < 720; i++) { const q = i / 720 * TAU, r = STOP.r * z * (1 + .011 * Math.sin(2 * q + 1) + .007 * Math.sin(3 * q + 4) + .004 * Math.sin(5 * q) + BLEED[i]); g.lineTo(sx(STOP.x) + Math.cos(q) * r, sy(STOP.y) + Math.sin(q) * r); } g.fill();
    const F = LAST.size * z; if (F > 1.2) stage.says(KEY3, () => { g.fillStyle = "#000"; g.globalAlpha = soft((F - 1.2) / 6); g.setTransform(F / 100, 0, 0, F / 100, sx(STOP.x - LAST.w * LAST.size / 2), sy(STOP.y + LAST.size * .22)); g.fillText(KEY3, 0, 0); g.resetTransform(); g.globalAlpha = 1; });
  }
  if (t >= AT.stamp) { g.globalCompositeOperation = "lighter"; onSheet(() => { g.translate(...MARK); g.rotate(-.09); stage.says("READ. THANK YOU.", () => g.drawImage(STAMP.canvas, -250, -108.7, 500, 217.4)); }); }
}
const MARK = [-150, 268];
const STAMP = (() => { const s = sheet(1380, 600); s.scale(3, 3); s.strokeStyle = s.fillStyle = SECOND; s.lineWidth = 7; s.strokeRect(24, 20, 412, 160); s.lineWidth = 2; s.strokeRect(33, 29, 394, 142); s.textAlign = "center"; s.font = `700 104px ${FACE}`; s.letterSpacing = "10px"; s.fillText("READ", 235, 118); s.font = `700 34px ${FACE}`; s.letterSpacing = "6px"; s.fillText("THANK YOU", 233, 156);
  s.globalCompositeOperation = "destination-out"; for (let i = 0; i < 2600; i++) { const r = .3 + 1.7 * dice(i, 1) ** 5; s.globalAlpha = .35 + .6 * dice(i, 2); s.beginPath(); s.arc(dice(i, 3) * 460, dice(i, 4) * 200, r, 0, 7); s.fill(); } for (let i = 0; i < 26; i++) { const x = dice(i, 5) * 460, y = dice(i, 6) * 200, r = 20 + 50 * dice(i, 7), f = s.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, "rgba(0,0,0,.22)"); f.addColorStop(1, "rgba(0,0,0,0)"); s.globalAlpha = 1; s.fillStyle = f; s.fillRect(x - r, y - r, 2 * r, 2 * r); } return s; })();
// What is printed on the back, seen through the sheet: mirrored and soft.
const BACK = (() => { const s = sheet(880, 472); s.fillStyle = "#000"; s.fillRect(0, 0, 880, 472); s.translate(440, 236); s.scale(-.5, .5); s.filter = "blur(1.5px)"; s.fillStyle = s.strokeStyle = "#fff"; s.lineWidth = 7; s.beginPath(); s.arc(-420, 40, 250, 0, 7); s.stroke(); s.beginPath(); s.arc(-420, 40, 232, 0, 7); s.stroke(); s.font = `700 330px ${FACE}`; s.textAlign = "center"; s.fillText("A", -420, 150); s.font = `700 40px ${FACE}`; for (let i = 0; i < 9; i++) s.fillText(SMALL[i], 330, -260 + i * 66); return s; })();

// ---- Light. The board goes through six small programs: smear, two blurs, height, lamp, lens. ----
const gl = document.getElementById("film").getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("no float pictures"); gl.getExtension("OES_texture_float_linear");
const PROGRAMS = {
  // What rushes past is printed paler, so that it does not flash; not so the full stop (blue), which only comes once.
  smear: `uniform sampler2D board; void main() { vec2 p = screen(), v = rush(p); float far = length(v); vec2 q = place(p); vec2 off = vec2(tooth(q, far, 5., 60.), tooth(q + 7.31 / zoom * 40., far, 5., 60.)) * .034;
      int n = int(clamp(far / 1.8, 1., 56.)); float d = hash(ivec2(gl_FragCoord.xy), 3); vec3 sum = vec3(0); for (int i = 0; i < n; i++) { float s = n == 1 ? 0. : (float(i) + d) / float(n) - .5; vec2 r = p + v * s + off; sum += texture(board, (r + vec2(textureSize(board, 0)) * .5) / vec2(textureSize(board, 0))).rgb; } sum /= float(n); float pale = mix(1., .17, smoothstep(4., 40., far)); o = vec4(max(sum.r * pale, sum.b), sum.g * pale, 0, 1); }`,
  blur: `uniform sampler2D from; uniform vec2 way; void main() { vec4 s = vec4(0); float all = 0.; for (int i = -9; i <= 9; i++) { float w = exp(-float(i * i) / 24.); s += w * texture(from, at + way * float(i)); all += w; } o = s / all; }`,
  height: `uniform sampler2D ink, wide; uniform float speed;
      // Cotton: bent threads thrown on each other, in every size, like the tooth.
      float cotton(vec2 q, float blur) { float high = 0., k = floor(log2(zoom / 60.) / 1.6); for (int j = 0; j < 3; j++) { float K = (k - float(j)) * 1.6, L = zoom / exp2(K), w = smoothstep(60., 130., L) * (1. - smoothstep(700., 1700., L)) * exp(-pow(blur / (L * .03), 2.)); if (w < .01) continue; vec2 u = q * exp2(K); ivec2 c = ivec2(floor(u)); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) for (int f = 0; f < 3; f++) { ivec2 n = c + ivec2(x, y); int id = int(k) * 31 - j * 31 + f * 7 + 300; vec2 m = vec2(n) + vec2(hash(n, id), hash(n, id + 1)); float a = hash(n, id + 2) * 6.283; vec2 r = u - m; r = vec2(cos(a) * r.x + sin(a) * r.y, cos(a) * r.y - sin(a) * r.x); float l = .35 + .5 * hash(n, id + 3); if (abs(r.x) > l) continue; r.y += (hash(n, id + 4) - .5) * 1.3 * r.x * r.x + .03 * sin(r.x * 11. + a * 9.); float t = .008 + .012 * hash(n, id + 5), e = abs(r.y) / t; high = max(high, w * L * t * .8 * sqrt(max(0., 1. - e * e)) * smoothstep(l, l * .7, abs(r.x))); } } return high; }
      void main() { vec2 p = screen(), q = place(p); float far = length(rush(p)); vec4 i = texture(ink, at), b = texture(wide, at); float near = smoothstep(0., 3., log(zoom)); float t = tooth(q, far, 2.2, mix(16., 420., near)), c = cotton(q, far) * near, solid = clamp(i.r + i.g * .6, 0., 1.);
        float press = clamp(b.r + b.g * .5, 0., 1.); float h = (t * .040 + c * .20) * mix(1., .3, smoothstep(5., 36., far)) * mix(1., mix(.30, .55, step(.5, solid) * smoothstep(3000., 30000., zoom)), solid) + solid * 1.0 + press * 3.2; o = vec4(h, i.rg, c); }`,
  lamp: `uniform sampler2D high, back; uniform vec3 lamp; uniform vec2 pool; uniform vec4 stampy;
      float H(vec2 p) { return texture(high, at + p / size).r; }
      vec3 tint(vec2 q) { vec2 u = q / 34.; ivec2 c = ivec2(floor(u)); vec3 all = vec3(1); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 n = c + ivec2(x, y); if (hash(n, 2380) > .11) continue; vec2 r = u - vec2(n) - vec2(hash(n, 2381), hash(n, 2382)); float a = hash(n, 2383) * 6.283; r = vec2(cos(a) * r.x + sin(a) * r.y, cos(a) * r.y - sin(a) * r.x); r.y += (hash(n, 2384) - .5) * 2.4 * r.x * r.x; float d = smoothstep(.012 + .9 / zoom / 34., .006, abs(r.y)) * smoothstep(.42, .36, abs(r.x)); all *= mix(vec3(1), hash(n, 2385) > .5 ? vec3(.78, .30, .22) : vec3(.22, .50, .46), d * .75 * (1. - smoothstep(200., 500., zoom))); } return all; }
      void main() { vec2 p = screen(), q = place(p); vec4 m = texture(high, at); vec2 e = vec2(H(vec2(1, 0)) - H(vec2(-1, 0)), H(vec2(0, 1)) - H(vec2(0, -1))) * .5; vec3 L = normalize(lamp); float far = length(rush(p));
        float shade = 1.; { float worst = 0.; float d = hash(ivec2(gl_FragCoord.xy), 11); for (int i = 0; i < 9; i++) { float s = (float(i) + .5 + d * .8) * 1.15; worst = max(worst, (H(normalize(L.xy) * s) - m.r - s * L.z / length(L.xy)) / (.6 + s * .22)); } shade = 1. - .62 * clamp(worst, 0., 1.); }
        vec2 whole = q + middle; float buckle = 0.; if (zoom < 400.) { vec2 w = whole; e += (vec2(noise(w / 310. + 3., 5), noise(w / 270. + 9., 6)) * .045 + .05 * vec2(exp(-pow((w.x + 128. + 3. * noise(w / 60., 8)) / 5., 2.)) * sign(w.x + 128.), exp(-pow((w.y - 142. + 2. * noise(w / 60., 9)) / 4.5, 2.)) * -.6)) * (1. - smoothstep(30., 200., zoom)) * (1. - smoothstep(4., 30., far)); }
        vec3 n = normalize(vec3(-e, 1)); float lit = max(dot(n, L), 0.) / L.z; float fall = 1. / (1. + dot(p - pool, p - pool) / 1.5e6);
        vec3 paper = vec3(.84, .755, .59) * (1. + .05 * noise(whole / 190., 21) + .00035 * tooth(q, far, 3., 500.)) * mix(tint(whole), vec3(1), smoothstep(10., 45., far)); float through = zoom < 300. ? texture(back, (whole + vec2(880, 472)) / vec2(1760, 944)).r : 0.; paper *= 1. - .11 * (1. - smoothstep(3., 25., far)) * through * (1. - smoothstep(60., 300., zoom));
        float thin = clamp(.95 + tooth(q, far, 3., 60.) / 700., .8, 1.); vec3 c = mix(paper, vec3(.47, .028, .010), clamp(m.b * thin, 0., 1.)); c = mix(c, vec3(.0070, .0190, .0155), clamp(m.g * mix(1., thin, .06), 0., 1.));
        vec3 half_ = normalize(L + vec3(0, 0, 1)); float wet = clamp(m.g + .5 * m.b, 0., 1.), shine = pow(max(dot(n, half_), 0.), 34.) * wet;
        vec3 warm = vec3(1.06, 1., .88), sky = vec3(.86, .97, 1.08); vec3 light = warm * lit * shade * fall * 1.05 + sky * .17 * (.6 + .4 * fall);
        vec3 seen = c * light + warm * shine * .055 * fall * shade + warm * wet * .010 * smoothstep(100., 5000., zoom) * exp(-dot(p - pool * vec2(1.2, 1.6), p - pool * vec2(1.2, 1.6)) / 2.6e5) * (1. + 3. * dot(e, L.xy));
        // the edge of the sheet, its shadow, and the cloth it lies on
        if (zoom < 40.) { vec2 half2 = vec2(${SW / 2}., ${SH / 2}.); vec2 d2 = abs(whole) - half2; float d = max(d2.x, d2.y) + 1.1 * noise(whole / 7., 31) + .8 * noise(whole / 2.6, 32); float on = smoothstep(.6, -.6, d * zoom); vec2 s = abs(whole - vec2(9, 13)) - half2 + 12.; float sd = length(max(s, 0.)) + min(max(s.x, s.y), 0.); vec2 s1 = abs(whole - vec2(2.5, 3.5)) - half2; float sd1 = length(max(s1, 0.)); float dark = (1. - .72 * smoothstep(34., -8., sd)) * (1. - .7 * smoothstep(7., 0., sd1));
          float nap = noise(whole / vec2(2., 7.), 51) * .5 + noise(whole / vec2(5., 1.7), 52) * .5 + .7 * noise(whole / 1.5, 53); vec3 cloth = vec3(.0075, .0165, .0135) * (1. + .5 * nap + .3 * noise(whole / 60., 54)) * (warm * fall * 1.3 + .12) * dark; seen = mix(cloth, seen * (1. + .35 * smoothstep(-3.5, -.5, d) * (step(whole.x, 0.) + step(whole.y, 0.) - .8)), on); }
        // the stamp from above: a wooden block with a turned handle, that comes in from the lower right, out of focus while it is high
        if (stampy.w > 0.) { float k = stampy.z, big = 1. + .55 * k, blur = .8 + 34. * k; mat2 turn = mat2(cos(.09), sin(.09), -sin(.09), cos(.09)); vec2 c = stampy.xy + vec2(820, 900) * k * k;
          vec2 s = turn * (whole - c - vec2(12, 10) - vec2(260, 200) * k) / big, d = abs(s) - vec2(262, 116); float sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.); seen *= 1. - .72 * (1. - .5 * k) * smoothstep(9. + 60. * k, -5. - 40. * k, sd);
          vec2 u = turn * (whole - c) / big; d = abs(u) - vec2(252, 106); sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 10.; float on = smoothstep(blur, -blur, sd * big), grain = noise(vec2(u.x * .011, u.y * .16 + 2. * noise(u * .012, 61)), 62) + .5 * noise(vec2(u.x * .05, u.y * .7), 63);
          vec3 wood = vec3(.095, .040, .019) * (1. + .42 * grain); wood *= 1. + 1.1 * smoothstep(-13., -2., sd) * dot(normalize(u / vec2(262, 116) * vec2(1, .45) + 1e-4), normalize(L.xy)); wood *= 1. - .6 * smoothstep(84., 52., length(u - vec2(17, 14)));
          float r = length(u) / 62.; if (r < 1.) { vec3 m2 = vec3(u / 62., sqrt(1. - r * r)); wood = vec3(.030, .013, .008) * (.35 + 1.9 * max(dot(m2, L), 0.)) + .55 * pow(max(dot(m2, normalize(L + vec3(0, 0, 1))), 0.), 70.) ; }
          seen = mix(seen, wood * fall * 1.25, on); }
        o = vec4(seen, 1); }`,
  lens: `uniform sampler2D lit; uniform float focus, deep; void main() { vec2 p = screen(); float edge = dot(p, p) / 1.21e6, r = focus + deep * 2.6 * smoothstep(.25, 1., edge) + .35; vec3 sum = vec3(0); float turn = hash(ivec2(gl_FragCoord.xy), 5) * 6.283 * step(2., r); const int N = 20; for (int i = 0; i < N; i++) { float a = float(i) * 2.39996 + turn, d = sqrt((float(i) + .5) / float(N)) * r; sum += texture(lit, at + vec2(cos(a), sin(a)) * d / size).rgb; } vec3 c = sum / float(N);
      vec2 fringe = p * deep * .0011 * edge / size; c.r = mix(c.r, texture(lit, at + fringe).r, .6 * step(r, 3.)); c.b = mix(c.b, texture(lit, at - fringe).b, .6 * step(r, 3.));
      c *= 1. - mix(.26, .50, deep) * smoothstep(.12, 1.05, edge); c *= 1.32; c = c * (1. + c * .12) / (1. + c * .42); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, .88); c = c * .985 + vec3(.0040, .0048, .0046);
      c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c)); ivec2 g = ivec2(gl_FragCoord.xy); int s = int(seed); float grain = (hash(g, s) + hash(g / 2, s + 500) - 1.) * .5 + (hash(g, s + 900) - .5) * .4; c += grain * .034 * (1. - abs(y - .4)); o = vec4(c, 1); }`,
};
const shaderOf = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const CORNERS = `#version 300 es
  uniform float turned; out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at * 2. - 1., 0, 1); at.y = mix(1. - at.y, at.y, turned); }`;
const picture = (w, h, f = gl.RGBA16F) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const target = (w, h) => { const t = picture(w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
for (const name in PROGRAMS) { const p = gl.createProgram(); gl.attachShader(p, shaderOf(gl.VERTEX_SHADER, CORNERS)); gl.attachShader(p, shaderOf(gl.FRAGMENT_SHADER, COMMON + PROGRAMS[name])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + gl.getProgramInfoLog(p)); PROGRAMS[name] = { p, at: new Map() }; }
gl.bindVertexArray(gl.createVertexArray());
// `at` counts from the top left in every picture; only the last pass, onto the screen, has to be turned over.
function pass(name, to, uniforms) {
  const { p, at } = PROGRAMS[name]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? W, to?.h ?? H); let unit = 0;
  for (const [key, v] of Object.entries({ ...shared, ...uniforms })) { if (!at.has(key)) at.set(key, gl.getUniformLocation(p, key)); const u = at.get(key); if (u === null) continue; if (typeof v === "number") gl.uniform1f(u, v); else if (Array.isArray(v)) gl[`uniform${v.length}f`](u, ...v); else { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u, unit++); } }
  gl.uniform1f(gl.getUniformLocation(p, "turned"), to ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
let shared = {};
const BOARD = picture(BW, BH, gl.RGBA8), BACKSIDE = picture(880, 472, gl.RGBA8), INK = target(W, H), HALF = [target(W / 2, H / 2), target(W / 2, H / 2)], HIGH = target(W, H), LIT = target(W, H);
const upload = (t, c) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); };
upload(BACKSIDE, BACK.canvas);

// ---- Every frame ----
const lens = (t) => { const pull = (a, b) => { const x = (t - a) / (b - a); return x > 0 && x < 1 ? Math.sin(Math.PI * x) ** 2 : 0; }; return 2.6 * pull(AT.stop1 - .5, AT.stop1 + .35) + 3 * pull(AT.stop2 - .5, AT.stop2 + .35) + 3 * pull(AT.stop3 - .5, AT.stop3 + .35); };
stage.draw((t) => {
  const e = 1 / 240, a = camera(t - e), b = camera(t + e); cam = camera(t); print(t); upload(BOARD, g.canvas);
  const rate = Math.log(b[2] / a[2]) / (2 * e), open = 1 / 36, fly = [rate * open, -(b[0] - a[0]) / (2 * e) * cam[2] * open, -(b[1] - a[1]) / (2 * e) * cam[2] * open, 0];
  shared = { size: [W, H], cam: [cam[0] - STOP.x, cam[1] - STOP.y], middle: [STOP.x, STOP.y], zoom: cam[2], seed: Math.floor(t * stage.fps + .01) % 977, fly };
  const deep = soft(Math.log(cam[2]) / Math.log(24));
  pass("smear", INK, { board: BOARD }); pass("blur", HALF[0], { from: INK.t, way: [2 / W, 0] }); pass("blur", HALF[1], { from: HALF[0].t, way: [0, 2 / H] }); pass("height", HIGH, { ink: INK.t, wide: HALF[1].t });
  const sweep = mix(-520, 120, soft(t / 5)), hit = AT.stamp, high = t < hit ? 1 - clamp((t - hit + .34) / .34) ** 1.6 : soft((t - hit - .16) / .62);
  pass("lamp", LIT, { high: HIGH.t, back: BACKSIDE, lamp: [-.72, -.55, .40], pool: [mix(sweep, -200, deep), mix(-260, -140, deep)], stampy: [...MARK, high, high < 1 ? 1 : 0] });
  pass("lens", null, { lit: LIT.t, focus: lens(t), deep }); gl.finish();
  const dot = new Uint8Array(4); gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !(dot[0] + dot[1] + dot[2])) throw new Error("lost the graphics card");
});
