// ---------------------------------------------------------------- what is asked, and what is said

const END = 42;
// Each word of a question is one sheet on the wall: [word, middle x, middle y, width, height, tilt in degrees, stock, ink].
// The wall is 3840 x 2160 units, 640 to a metre. `from` finds the question in what is said, `view` is what the camera shows.
const ASKED = [
  { from: 0, view: [1800, 1250, 1920], sheets: [
    ["WHY", 1200, 985, 640, 520, -1.4, "tan", "black"], ["DO", 1700, 860, 330, 270, 1.2, "pink", "black"], ["WE", 2030, 850, 330, 290, -.8, "straw", "red"], ["HAVE", 1720, 1150, 390, 280, -1, "cream", "blue"],
    ["TO", 2035, 1145, 250, 290, 1.6, "orange", "black"], ["GO", 1080, 1490, 400, 460, 1.1, "sky", "black"], ["HOME?", 1710, 1500, 850, 430, -.7, "straw", "black"]] },
  { from: 7, view: [1690, 1180, 2180], sheets: [
    ["WHY", 960, 840, 660, 540, 1.3, "orange", "black"], ["IS", 1440, 770, 300, 380, -1.7, "cream", "red"], ["IT", 1735, 800, 290, 400, .9, "green", "black"], ["LATE?", 1310, 1290, 1120, 440, -1.1, "pink", "black"]] },
  { from: 13, view: [1600, 1140, 2430], sheets: [
    ["WHY", 700, 1330, 560, 800, -1.2, "straw", "black"], ["DOES", 1300, 770, 720, 340, 1, "sky", "black"], ["IT", 1850, 760, 310, 400, -1.5, "tan", "red"], ["TURN?", 1500, 1210, 1050, 500, .8, "cream", "blue"]] },
  { from: 18.5, view: [1530, 1075, 2700], sheets: [
    ["WHY", 545, 800, 620, 540, 1.6, "pink", "black"], ["DOES", 1130, 560, 700, 330, -1, "tan", "black"], ["NOTHING", 1500, 905, 1250, 360, .7, "orange", "black"], ["STOP", 1010, 1400, 830, 560, -1.3, "cream", "red"], ["IT?", 1690, 1400, 460, 540, 1.4, "straw", "black"]] },
  { from: 26, view: [1920, 1080, 3840], sheets: [
    ["SO", 420, 420, 660, 600, -1.6, "sky", "black"], ["WHY", 1310, 420, 1080, 690, 1, "straw", "red"], ["DO", 2130, 330, 500, 480, -1.2, "cream", "black"], ["WE", 2700, 320, 560, 480, 1.3, "orange", "black"],
    ["HAVE", 3290, 420, 760, 460, -.8, "pink", "black"], ["TO", 3010, 900, 420, 430, 1.5, "tan", "blue"], ["STOP?", 3270, 1420, 1060, 760, -1, "cream", "black"]] },
  { from: 37, view: [1730, 1235, 2260], sheets: [["WHY", 1010, 1190, 720, 560, -2, "cream", "black"], ["FIVE?", 1800, 1240, 780, 560, 1.4, "orange", "black"]] },
];
// The answers stand in the shadow of whoever gives them, and the last one in the dusk.
const SAID = [
  { from: 4.5, till: 7.7, size: 66, lines: ["Because", "it’s late."] }, { from: 9.3, till: 13.3, size: 57, lines: ["Because", "the Earth", "has turned."] },
  { from: 15, till: 18.7, size: 70, lines: ["Because", "nothing", "stops it."] }, { from: 21, till: 26.1, size: 67, lines: ["Because", "out there,", "there’s", "nothing", "to stop it."] },
  { from: 32, till: 37, size: 300, lines: ["Five more", "minutes."], wide: true },
];
const SUNSET = [25.6, 31];              // the shadow of the Earth climbs the wall
const RUSH = [28, 30.2];                // every why of the afternoon
const LAMP = 34.6;                      // the street lamp comes on
const SWING = { period: 2.9, first: .55, still: [28.6, 31.6], again: 34.9 };   // seconds
const VOICE = "'Iowan Old Style', Georgia, serif";

// ---------------------------------------------------------------- small helpers

const W = 1920, H = 1080, WW = 3840, WH = 2160, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ramp = (t, a, b) => clamp((t - a) / (b - a));
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return ((seed ^ (seed >>> 15)) >>> 0) / 4294967296; };
const pad = (w, h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c.getContext("2d", { willReadFrequently: false }); };
const film = document.querySelector("#film");

// ---------------------------------------------------------------- the printer's shop: stock, ink and wood type

const STOCK = { tan: "#c79a5b", pink: "#e8558f", straw: "#e9b62e", cream: "#e9ddc0", orange: "#e8672c", sky: "#6fb3c4", green: "#7fae5a" };
const INK = { black: "#17130f", red: "#b3201c", blue: "#17407f" };
// Wood type came in every width, so a word is never squeezed: the shop looks for the cut that fits.
// (The second number: slab letters cut narrow, stems thinner than their feet, as they were for circus bills.)
const TYPE = [["900 100px Superclarendon", 1], ["900 100px Superclarendon", .74], ["900 100px Superclarendon", .52], ["900 100px Superclarendon", .38], ["700 100px Rockwell", .8], ["700 100px Rockwell", .56], ["400 100px Impact", 1], ["800 100px 'Gill Sans'", 1], ["800 100px 'Gill Sans'", .72], ["800 100px Futura", 1], ["900 100px 'Bodoni 72'", .8], ["400 100px Phosphate", 1], ["900 100px 'Arial Black'", .9]];
const rule = pad(10, 10), size = (font, word) => { rule.font = font; const m = rule.measureText(word); return { x: m.actualBoundingBoxLeft, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, up: m.actualBoundingBoxAscent }; };
// Dry spots, where the block did not take the ink: a tile of holes.
const HOLES = (() => { const g = pad(512, 512), r = dice(5); g.fillStyle = "#000"; for (let i = 0; i < 5200; i++) { const s = .4 + 1.9 * r() ** 5; g.globalAlpha = .25 + .75 * r(); g.beginPath(); g.ellipse(r() * 512, r() * 512, s * (1 + r()), s, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 70; i++) { g.globalAlpha = .1 + .25 * r(); g.fillRect(r() * 512, r() * 512, 20 + 190 * r() ** 2, .7 + r()); } return g.canvas; })();
const GRIT = (() => { const g = pad(512, 512), r = dice(9), d = g.createImageData(512, 512); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + 20 * r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); for (let i = 0; i < 900; i++) { g.strokeStyle = r() < .5 ? "rgba(60,40,20,.25)" : "rgba(255,250,230,.3)"; g.lineWidth = .6; g.beginPath(); const x = r() * 512, y = r() * 512; g.moveTo(x, y); g.lineTo(x + 14 * r() - 7, y + 14 * r() - 7); g.stroke(); } return g.canvas; })();

let last = -1;
function set(g, word, x, y, w, h, colour, r, avoid) {
  // The word in the type that comes nearest to the space, printed on a sheet of its own so that the dry spots are holes in the ink.
  const fits = TYPE.map(([font, thin], i) => { const s = size(font, word); return { font: i, s: { ...s, w: s.w * thin }, thin, off: Math.abs(Math.log((s.w * thin / s.h) / (w / h))) + (i === avoid ? 9 : 0) + (font.includes("Impact") ? .12 : 0) }; }).sort((a, b) => a.off - b.off);
  const { font, s, thin } = fits[0], k = Math.min(w / s.w, h / s.h), kx = clamp(w / s.w, k, k * 1.16), ky = clamp(h / s.h, k, k * 1.16), p = pad(w + 60, h + 60);
  p.save(); p.translate(30 + (w - s.w * kx) / 2, 30 + (h - s.h * ky) / 2 + s.up * ky); p.scale(kx * thin, ky); p.font = TYPE[font][0]; p.fillStyle = colour; p.fillText(word, s.x, 0); p.restore();
  p.globalCompositeOperation = "destination-out"; p.fillStyle = p.createPattern(HOLES, "repeat"); p.save(); p.translate(-r() * 400, -r() * 400); p.scale(1.5, 1.5); p.fillRect(0, 0, 2000, 2000); p.restore();
  // One corner was inked a little less.
  const less = p.createRadialGradient(r() * w, r() * h, 0, r() * w, r() * h, w * .6); less.addColorStop(0, `rgba(0,0,0,${.1 + .22 * r()})`); less.addColorStop(1, "rgba(0,0,0,0)"); p.fillStyle = less; p.fillRect(0, 0, w + 60, h + 60);
  g.save(); g.globalCompositeOperation = "multiply"; g.drawImage(p.canvas, x - 30, y - 30); g.restore(); return font;
}
const UNDER = ["#f2c21b", "#e2452f", "#2f8fa8", "#e8609a", "#57a04b", "#f08a24"], SCRAPS = ["WHY", "?", "HOW", "BUT", "&", "WHO", "O", "Y", "8", "W"];
function print([word, x, y, w, h, tilt, stock, ink], n) {
  const r = dice(77 + n * 131), g = pad(w, h); g.fillStyle = STOCK[stock]; g.fillRect(0, 0, w, h);
  // Earlier runs, one over the other: other people's letters in bright ink, sideways and upside down.
  const loud = w * h > 60000, runs = loud ? 5 + Math.floor(r() * 5) : 2; g.save(); g.globalCompositeOperation = "multiply";
  const inks = UNDER.filter(() => r() < .5).concat(UNDER[Math.floor(r() * 6)]);
  for (let i = 0; i < runs; i++) { const s = Math.min(w, h) * (.55 + .75 * r()), font = TYPE[Math.floor(r() * TYPE.length)][0].replace("100px", `${s.toFixed(0)}px`); g.save(); g.translate(r() * w, r() * h); g.rotate([0, 0, Math.PI / 2, -Math.PI / 2, Math.PI][Math.floor(r() * 5)] + (r() - .5) * .1); g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.globalAlpha = (ink === "black" ? 1 : .5) * (.28 + .4 * r()); g.fillStyle = inks[i % inks.length]; g.fillText(SCRAPS[Math.floor(r() * SCRAPS.length)], 0, 0); g.restore(); }
  g.restore();
  const edge = Math.min(w, h) * .085; last = set(g, word, edge, edge, w - 2 * edge, h - 2 * edge, INK[ink], r, last);
  g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = .55; g.fillStyle = g.createPattern(GRIT, "repeat"); g.fillRect(0, 0, w, h); g.restore();
  return g.canvas;
}

// ---------------------------------------------------------------- every sheet, and when it is pasted

const SHEETS = [];
ASKED.forEach((q, n) => { let at = q.from; q.at = []; for (const s of q.sheets) { const word = s[0].replace("?", "").toLowerCase(); at = stage.cue(word, at); q.at.push(at); SHEETS.push({ s, at, q: n }); at += .02; } });
{ // The rush: small prints of the same question, from the edges in.
  const r = dice(41), names = Object.keys(STOCK), many = []; for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const cx = 210 + x * 430 + (y % 2) * 60 + r() * 70 - 35, cy = 230 + y * 450 + r() * 60 - 30; if (cy < 800) continue; if (cx > 2720 && cy < 1850) continue; if (cx > 760 && cx < 2700 && cy < 1720) continue; many.push([cx, cy]); }
  many.sort(() => r() - .5).forEach(([cx, cy], i, all) => SHEETS.push({ s: [["WHY?", "WHY", "BUT WHY?", "WHY NOT?"][i % 4], cx, cy, 380 + 90 * r(), 420 + 70 * r(), r() * 5 - 2.5, names[Math.floor(r() * names.length)], r() < .75 ? "black" : r() < .5 ? "red" : "blue"], at: Math.round((RUSH[0] + (RUSH[1] - RUSH[0]) * (i / all.length) ** .8) * stage.fps) / stage.fps, q: 4, small: true })); }
SHEETS.sort((a, b) => a.at - b.at || 0); SHEETS.forEach((p, i) => { p.n = i; });
const LAND = 5 / 30;                    // a sheet is in the air for five frames, and lands on its word
const art = new Map(), artOf = (p) => { if (!art.has(p.n)) art.set(p.n, print(p.s, p.n)); return art.get(p.n); };
for (const p of SHEETS) artOf(p);       // in order, as each avoids the type of the one before

// Creases of wet paper, as slopes: red for left and right, green for up and down.
const CREASES = [1, 2, 3, 4].map((seed) => {
  const N = 512, r = dice(seed * 999), wave = Array.from({ length: 5 }, () => { const a = r() * 6.3, f = 2 + Math.floor(r() * 4); return [Math.round(Math.cos(a) * f), Math.round(Math.sin(a) * f), r() * 6.3]; }), h = new Float32Array(N * N);
  const folds = Array.from({ length: 11 }, () => ({ x: r() * N, y: r() * N, a: r() < .65 ? Math.PI / 2 + (r() - .5) * .9 : r() * 3.14, l: 60 + 190 * r(), w: 2.5 + 4 * r(), k: .5 + r() }));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [a, b, c] of wave) v += .5 * Math.sin((a * x + b * y) / N * 6.283 + c); for (const f of folds) { let dx = x - f.x, dy = y - f.y; dx -= Math.round(dx / N) * N; dy -= Math.round(dy / N) * N; const u = dx * Math.cos(f.a) + dy * Math.sin(f.a), q = -dx * Math.sin(f.a) + dy * Math.cos(f.a) + 9 * Math.sin(u / 31 + f.x); const e = 1 - (u / f.l) ** 2; if (e > 0) v += f.k * 3.2 * e * Math.exp(-((q / f.w) ** 2)); } h[y * N + x] = v; }
  const g = pad(N, N), d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, sx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], sy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d.data.set([clamp(128 + sx * 60, 0, 255), clamp(128 + sy * 60, 0, 255), 0, 255], i * 4); } g.putImageData(d, 0, 0); return g.canvas;
});

// The wall as it is after n sheets: once as colour, once as slopes (blue there says: paper).
const colour = pad(WW, WH), slopes = pad(WW, WH); let done = -1, done_q = -1;
function paste(p, old) {
  const [, x, y, w, h, tilt] = p.s, c = artOf(p);
  for (const g of [colour, slopes]) { g.save(); g.translate(x, y); g.rotate(tilt * Math.PI / 180); g.translate(-w / 2, -h / 2); }
  colour.drawImage(c, 0, 0, w, h);
  if (old > 0) { colour.fillStyle = `rgba(196,180,150,${.2 + .09 * Math.min(3, old)})`; colour.fillRect(0, 0, w, h); }    // sun and rain have been at the old ones
  slopes.fillStyle = "rgb(128,128,255)"; slopes.fillRect(0, 0, w, h); slopes.save(); slopes.beginPath(); slopes.rect(0, 0, w, h); slopes.clip(); slopes.drawImage(CREASES[p.n % 4], -((p.n * 137) % 300), -((p.n * 71) % 260), 1100, 1100); slopes.restore();
  // The paper has an edge, which catches the light on one side and throws a line of shade on the other.
  slopes.lineWidth = 3; for (const [x0, y0, x1, y1, c] of [[0, 0, 0, h, "rgb(30,128,255)"], [w, 0, w, h, "rgb(226,128,255)"], [0, 0, w, 0, "rgb(128,30,255)"], [0, h, w, h, "rgb(128,226,255)"]]) { slopes.strokeStyle = c; slopes.beginPath(); slopes.moveTo(x0, y0); slopes.lineTo(x1, y1); slopes.stroke(); }
  // Slopes say how much of the bricks comes through in their blue: all of it where it is 0.
  colour.restore(); slopes.restore();
}
function scraps() { // what is left of older bills: torn, bleached, unreadable
  const r = dice(23); for (let i = 0; i < 15; i++) { const x = r() * WW, y = r() * WH, s = 70 + 210 * r() ** 2, tilt = (r() - .5) * .2, lost = r() * 6.3, wob = [r() * 6, r() * 6, r() * 6], pts = Array.from({ length: 150 }, (_, k) => { const a = k / 150 * 6.283 + tilt, c = Math.cos(a), d = Math.sin(a), box = 1 / Math.max(Math.abs(c) / 1.3, Math.abs(d)), q = s * box * (.86 - .42 * Math.max(0, Math.cos(a - lost)) ** 3 + .07 * Math.sin(a * 5 + wob[0]) + .05 * Math.sin(a * 13 + wob[1]) + .05 * (r() - .5)); return [x + c * q, y + d * q]; });
    for (const g of [colour, slopes]) { g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fillStyle = g === slopes ? "rgb(128,128,150)" : ["#d8cdb4", "#cfc0a6", "#c9b9a5", "#b9b7a9"][i % 4]; g.fill(); } }
}
function wall(t) {
  const n = SHEETS.filter((p) => p.at <= t + 1e-6).length, q = n ? SHEETS[n - 1].q : 0; if (n === done && q === done_q) return false;
  let from = done; if (done < 0 || n < done || q !== done_q) { colour.clearRect(0, 0, WW, WH); slopes.fillStyle = "rgb(128,128,0)"; slopes.fillRect(0, 0, WW, WH); scraps(); from = 0; }
  for (const p of SHEETS.slice(from, n)) paste(p, q >= 4 ? 0 : q - p.q); done = n; done_q = q; return true;
}

// ---------------------------------------------------------------- the camera, the sun and the two people

function view(t) {
  let v = ASKED[0].view; ASKED.slice(1).forEach((q, i) => { const go = q.at[0], p = soft(ramp(t, go - 1.1, go + [.7, .7, .7, 2.6, 1.9][i])); v = v.map((x, k) => mix(x, q.view[k], p)); });
  const w = v[2] * (1 - .012 * (t / END)); return { x: v[0] - w / 2, y: v[1] - w * 9 / 32, k: W / w };
}
const sunk = (t) => soft(ramp(t, 0, SUNSET[0] + 2)), lamp = (t) => t < LAMP ? 0 : 1 - Math.exp(-(t - LAMP) * 5);
const swing = (t) => { const w = Math.PI * 2 / SWING.period, a = t < SWING.again ? 1 - soft(ramp(t, SWING.still[0] - 1.5, SWING.still[1])) : soft(ramp(t, SWING.again, SWING.again + 3.5)), s = t < SWING.again ? t - SWING.first : t - SWING.again - SWING.period / 4 * 0; return { x: Math.sin(w * s) * .40 * a, v: Math.cos(w * s) * a, a }; };

const REACH = 1130, PIVOT = [1420, 300], STAND = [2490, 760];
function limb(g, pts, widths) { // a limb is a row of circles, from thick to thin
  const [p0, p1, p2] = pts; for (let i = 0; i <= 24; i++) { const u = i / 24, a = u < .5 ? [p0, p1, u * 2] : [p1, p2, u * 2 - 1], x = mix(a[0][0], a[1][0], a[2]), y = mix(a[0][1], a[1][1], a[2]), w = u < .5 ? mix(widths[0], widths[1], u * 2) : mix(widths[1], widths[2], u * 2 - 1); g.beginPath(); g.arc(x, y, w / 2, 0, 7); g.fill(); }
}
const smooth = (g, pts) => { const n = pts.length; g.beginPath(); for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; i ? g.quadraticCurveTo(a[0], a[1], m[0], m[1]) : g.moveTo((pts[n - 1][0] + a[0]) / 2, (pts[n - 1][1] + a[1]) / 2) || g.quadraticCurveTo(a[0], a[1], m[0], m[1]); } g.closePath(); g.fill(); };
const bend = (a, b, l1, l2, way) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1), q = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), c = Math.atan2(dy, dx) + way * q, k = [a[0] + Math.cos(c) * l1, a[1] + Math.sin(c) * l1], e = Math.atan2(dy, dx); return [a, k, [a[0] + Math.cos(e) * d, a[1] + Math.sin(e) * d]]; };

function child(g, t) {
  const { x: a, v } = swing(t), out = clamp(.5 - a / .8 * .9 * 1 - 0 * v), lean = mix(.02, -.42, clamp(.5 - a * 1.3)) * -1;   // leans back and stretches the legs on the way out
  g.save(); g.translate(...PIVOT); g.rotate(-a); g.fillRect(-7, -700, 14, 700 + REACH - 10); g.fillRect(19, -700, 12, 700 + REACH - 10); g.translate(0, REACH); g.beginPath(); g.roundRect(-112, -8, 238, 20, 6); g.fill();
  const hip = [18, -44], up = [hip[0] + Math.sin(lean) * 235, hip[1] - Math.cos(lean) * 235], head = [up[0] + Math.sin(lean * .6) * 110 - 12, up[1] - 118];
  // body in a duffle coat
  smooth(g, [[hip[0] - 78, hip[1] + 34], [hip[0] - 72, hip[1] - 70], [up[0] - 66, up[1] + 60], [up[0] - 44, up[1] - 8], [up[0] + 4, up[1] - 34], [up[0] + 52, up[1] - 4], [up[0] + 70, up[1] + 70], [hip[0] + 82, hip[1] - 60], [hip[0] + 92, hip[1] + 30], [hip[0] + 10, hip[1] + 44]]);
  // head: a round skull, a small nose, hair in a tail that lags behind
  g.save(); g.translate(...head); g.rotate(lean * .5); g.beginPath(); g.ellipse(6, -6, 76, 80, 0, 0, 7); g.fill(); smooth(g, [[-62, -30], [-80, 2], [-92, 18], [-76, 28], [-74, 48], [-52, 72], [0, 82], [30, 40], [0, -40]]); g.fillRect(-18, 50, 48, 60);
  limb(g, [[66, -34], [112 + 26 * v, -8 + 14 * Math.abs(v)], [126 + 70 * v, 62 - 30 * Math.abs(v)]], [40, 50, 12]); g.beginPath(); g.arc(70, -34, 25, 0, 7); g.fill(); g.restore();
  // arm to the chain
  limb(g, bend([up[0] - 4, up[1] + 30], [2, -330], 112, 104, 1), [54, 42, 34]); g.beginPath(); g.arc(4, -332, 23, 0, 7); g.fill();
  // legs
  const th = mix(.10, -.16, out), knee = [hip[0] - 196 * Math.cos(th), hip[1] + 14 + 196 * Math.sin(th)], sh = mix(2.05, .28, soft(out)) + .0, foot = [knee[0] - 178 * Math.cos(sh) * (sh > 1.57 ? 1 : 1), knee[1] + 178 * Math.sin(sh)];
  limb(g, [hip, knee, foot], [92, 66, 44]); g.save(); g.translate(...foot); g.rotate(Math.PI / 2 - sh); g.beginPath(); g.roundRect(-74, -22, 104, 48, 22); g.fill(); g.restore(); limb(g, [[hip[0] + 8, hip[1] + 14], [knee[0] + 14, knee[1] + 26], [foot[0] + 40, foot[1] + 16]], [88, 62, 42]);
  g.restore();
}
function grown(g, t) {
  const s = swing(t); g.save(); g.translate(...STAND);
  // coat
  smooth(g, [[-42, 196], [-112, 236], [-158, 330], [-170, 520], [-186, 760], [-214, 1010], [-90, 1040], [80, 1040], [212, 1000], [190, 740], [164, 520], [150, 330], [108, 236], [48, 196], [0, 186]]);
  limb(g, [[-62, 980], [-70, 1160], [-66, 1500]], [110, 88, 70]); limb(g, [[78, 980], [84, 1160], [92, 1500]], [112, 90, 72]);
  // neck and head, looking at the child
  g.beginPath(); g.moveTo(-46, 120); g.lineTo(-40, 232); g.lineTo(66, 240); g.lineTo(62, 110); g.fill(); g.beginPath(); g.ellipse(14, 74, 88, 88, 0, 0, 7); g.fill();
  // (a brow, a nose, lips and a chin, each larger than the edge of a shadow is soft)
  smooth(g, [[-58, 20], [-76, 58], [-80, 74], [-122, 116], [-118, 128], [-88, 132], [-100, 150], [-88, 160], [-98, 176], [-86, 206], [-50, 212], [-10, 190], [30, 100], [-10, 20]]);
  smooth(g, [[20, -14], [80, 6], [112, 70], [122, 150], [128, 206], [92, 222], [40, 214], [16, 150], [0, 60]]);        // hair to the collar
  // the child's bag, over the shoulder
  g.save(); g.translate(188, 430); g.rotate(.07); g.beginPath(); g.roundRect(-52, -110, 128, 230, 44); g.fill(); g.beginPath(); g.roundRect(-20, 10, 112, 92, 24); g.fill(); g.lineWidth = 12; g.beginPath(); g.arc(10, -118, 24, 3.1, 6.4); g.stroke(); g.restore();
  // arms: they wait, and give the swing a push when it comes
  const seat = [PIVOT[0] + Math.sin(s.x) * REACH - STAND[0], PIVOT[1] + Math.cos(s.x) * REACH - STAND[1] - 150], near = soft(ramp(s.x, .1, .33)) * clamp(s.a * 1.4), rest = [-150, 742], push = [Math.max(seat[0] + 118, -470), seat[1] - 40], hand = [mix(rest[0], push[0], near), mix(rest[1], push[1], near)];
  const arm = bend([-70, 320], hand, 232, 222, -1); limb(g, arm, [116, 84, 60]); g.beginPath(); g.ellipse(arm[2][0] - 12, arm[2][1] - 6, 38, 30, -.5, 0, 7); g.fill();
  g.restore();
}

// What stands between the light and the wall, and the words: red is shade, green the rim of a landing sheet, blue the words.
const small = pad(W / 2, H / 2), mask = pad(W, H), air = pad(W, H);
function people(t, cam) {
  // Shade: the sun is low and far, so a shadow is as large as the person and climbs as the sun sinks. The lamp is close, so it is larger.
  const on = t >= LAMP ? 1 : 0, big = on ? 1.13 : 1, dy = on ? -30 : mix(190, 0, sunk(t)), dx = on ? -60 : 0;
  small.setTransform(1, 0, 0, 1, 0, 0); small.fillStyle = "#000"; small.fillRect(0, 0, W / 2, H / 2); const k = cam.k / 2; small.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  small.translate(1900, 1400); small.scale(big, big); small.translate(-1900 + dx, -1400 + dy); small.fillStyle = small.strokeStyle = "#f00"; child(small, t); grown(small, t);
  mask.setTransform(1, 0, 0, 1, 0, 0); mask.globalCompositeOperation = "copy"; mask.filter = `blur(${(on ? 9 : 5.5) * cam.k}px)`; mask.drawImage(small.canvas, 0, 0, W, H); mask.filter = "none"; mask.globalCompositeOperation = "source-over";
}
function answers(t, cam) {
  mask.globalCompositeOperation = "lighter"; mask.textBaseline = "alphabetic";
  for (const a of SAID) { if (t < a.from || t > a.till + .5) continue; let at = a.from; const out = 1 - soft(ramp(t, a.till, a.till + .5)), dy = mix(190, 0, sunk(t)); mask.font = `${a.wide ? 700 : 700} ${a.size}px ${VOICE}`; mask.setTransform(cam.k, 0, 0, cam.k, -cam.x * cam.k, -cam.y * cam.k); mask.textAlign = "left";
    a.lines.forEach((line, i) => { const lead = a.size * (a.wide ? 1.05 : 1.2), long = mask.measureText(line).width, x0 = a.wide ? 620 + i * 260 : STAND[0] + 4 - long / 2, y = a.wide ? 1180 + i * lead : STAND[1] + dy + 372 + i * lead; let x = x0;
      line.split(" ").forEach((word) => { at = stage.cue(word.replace("’", "'"), at); const s = t - at; at += .02; if (s >= 0) { const v = Math.round(255 * out * Math.min(1, .35 + s * 6)); mask.fillStyle = `rgb(0,0,${v})`; stage.says(word, () => mask.fillText(word, x, y)); } x += mask.measureText(word + " ").width; }); }); }
  mask.globalCompositeOperation = "source-over"; mask.setTransform(1, 0, 0, 1, 0, 0);
}
function landing(t, cam) { // sheets in the air: nearer to us, so larger, and their shade runs to meet them
  air.setTransform(1, 0, 0, 1, 0, 0); air.clearRect(0, 0, W, H); let any = false;
  for (const p of SHEETS) { const u = (t - (p.at - LAND)) / LAND; if (u <= 0 || p.at <= t + 1e-6) continue; any = true; const [, x, y, w, h, tilt] = p.s, far = (1 - u) ** 1.5, big = 1 + .5 * far, r = dice(p.n + 3), side = r() - .5;
    mask.setTransform(cam.k, 0, 0, cam.k, -cam.x * cam.k, -cam.y * cam.k); mask.globalCompositeOperation = "lighter"; mask.filter = `blur(${(3 + 30 * far) * cam.k}px)`; mask.fillStyle = "#c00"; mask.save(); mask.translate(x + 330 * far, y + 130 * far); mask.rotate((tilt + side * 16 * far) * Math.PI / 180); mask.fillRect(-w / 2, -h / 2, w, h); mask.restore(); mask.filter = "none"; mask.globalCompositeOperation = "source-over"; mask.setTransform(1, 0, 0, 1, 0, 0);
    air.setTransform(cam.k, 0, 0, cam.k, -cam.x * cam.k, -cam.y * cam.k); air.translate(x, y + 90 * far); air.rotate((tilt + side * 16 * far) * Math.PI / 180); air.scale(big, big * (1 - .12 * far)); air.drawImage(artOf(p), -w / 2, -h / 2, w, h); }
  return any;
}

// ---------------------------------------------------------------- the wall in the light

const gl = film.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
const build = (code) => { const p = gl.createProgram(); for (const [type, text] of [[gl.VERTEX_SHADER, `#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, code]]) { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); gl.useProgram(p); return p; };
const show = build(`#version 300 es
    precision highp float; precision highp int; out vec4 ink; uniform sampler2D colour, slopes, mask, air; uniform vec4 cam; uniform float time, frame, edge, lampOn, sink;
    float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * n2(p); p = p * 2.03 + 17.3; a *= .5; } return v; }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    const vec2 BRICK = vec2(150., 50.);
    // How high the wall is: bricks, joints, sand. Also which brick it is.
    float high(vec2 p, out vec2 id, out float joint) {
      float row = floor(p.y / BRICK.y); vec2 q = vec2(p.x / BRICK.x + mod(row, 2.) * .5 + .02 * h1(vec2(row, 3.)), p.y / BRICK.y); id = vec2(floor(q.x), row); vec2 f = (fract(q) - .5) * BRICK; f += (vec2(n2(p * .06), n2(p * .06 + 40.)) - .5) * 4.;
      vec2 d = abs(f) - BRICK * .5 + vec2(5.5, 5.); float r = length(max(d + 3., 0.)) + min(max(d.x, d.y) + 3., 0.) - 3.; joint = smoothstep(-2., 2.5, r);
      return (1. - joint) * (4.2 + 2.2 * h1(id + 7.)) + (fbm(p * .055) - .5) * 5. * (1. - .4 * joint) + (n2(p * .45) - .5) * 1.1; }
    void main() {
      vec2 px = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y), s = px / vec2(1920., 1080.), p = cam.xy + px / cam.z; vec2 uv = p / vec2(3840., 2160.);
      vec4 paper = texture(colour, uv), sl = texture(slopes, uv); float stuck = sl.b; vec2 id; float joint, j2; vec2 i2; float e = max(1.2, .8 / cam.z);
      float h0 = high(p, id, joint), hx = high(p + vec2(e, 0), i2, j2), hy = high(p + vec2(0, e), i2, j2); vec2 slope = vec2(hx - h0, hy - h0) / e;
      slope *= mix(1., .20, stuck); slope += (sl.rg - .5019) * 1.25 * step(.55, stuck);
      // Limewashed bricks: the wash has gone from the edges of some, and the clay shows.
      vec3 clay = mix(vec3(.60, .30, .19), vec3(.73, .43, .28), h1(id)); vec3 wash = mix(vec3(.80, .74, .63), vec3(.88, .83, .73), h1(id + 3.)); float worn = smoothstep(.42, .60, fbm(p * .009 + 3.) * .7 + .35 * fbm(p * .05) + .16 * h1(id + 11.) - .05);
      vec3 stone = mix(wash, clay, worn * .85) * (.86 + .24 * fbm(p * .08)); stone = mix(stone, vec3(.50, .45, .38), joint * .75); stone *= .82 + .3 * fbm(p * .0035);
      vec3 base = lin(mix(stone, paper.rgb / max(paper.a, .01), paper.a)); base *= 1. - .10 * stuck * joint;
      // Dirt gathers low down.
      base *= mix(vec3(1), vec3(.72, .68, .62), smoothstep(1500., 2300., p.y + 260. * fbm(p * .006)) * .7);
      vec3 n = normalize(vec3(-slope, 1.));
      vec4 m = texture(mask, s); vec4 fly = texture(air, s);
      // The sun: low, from the left and in front of the wall. Leaves of a tree break it up at the top left.
      vec3 L = normalize(vec3(-.86, -.20, .50)); float face = max(dot(n, L), 0.) / L.z; face = mix(1., face, .85);
      vec2 w = p + vec2(16. * sin(time * .9) + 9. * sin(time * 1.7 + p.y * .004), 8. * sin(time * 1.1 + p.x * .004)); float leaf = fbm(w * .0062 + vec2(3.1, 8.)) + .28 * fbm(w * .021); float crown = smoothstep(1500., -200., p.x * .8 + p.y * 1.1 - 300. * sink); float leaves = smoothstep(.74 - .36 * crown, .92 - .36 * crown, leaf) * .85;
      float dark = clamp(m.r, 0., 1.);
      // The Earth's own shadow comes up from below, soft, with the roofs it has to climb over.
      float roofs = 46. * n2(vec2(p.x * .0021, 2.)) + 60. * step(.62, n2(vec2(floor(p.x / 330.), 5.))); float lit = 1. - smoothstep(edge - 120. - roofs, edge + 130. - roofs, p.y);
      vec3 gold = mix(vec3(2.5, 1.62, .82), vec3(2.6, .86, .30), smoothstep(.45, 1., sink)); vec3 sky = mix(vec3(.19, .215, .30), vec3(.075, .105, .20), smoothstep(.75, 1.25, sink));
      vec3 light = gold * face * lit * (1. - leaves) * (1. - dark * .97) + sky * (1. + .25 * n.y * -1.);
      // The lamp: near, above on the right.
      vec3 at = vec3(2750., 160., 1150.) - vec3(p, 0.); float far = length(at); at /= far; light += lampOn * vec3(2.5, 1.70, .88) * mix(at.z, max(dot(n, at), 0.), .8) * pow(1150. / far, 2.) * (1. - dark * .93) * 1.45;
      vec3 c = base * light;
      if (fly.a > .002) { vec3 f = lin(fly.rgb / fly.a) * (gold * lit * .95 + sky + lampOn * vec3(1.5, 1., .55)); c = mix(c, f, fly.a); }
      // Words: sun that comes through the shade, whitened so that they stand on black ink too.
      float glow = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * 2.399, r = sqrt(float(i) + .5) * 5.; glow += texture(mask, s + vec2(cos(a), sin(a)) * r / vec2(1920., 1080.)).b; } glow /= 16.;
      vec3 say = mix(vec3(1.5, 1.22, .82), vec3(1.35, 1.12, .84), smoothstep(.9, 1.2, sink)); c = mix(c, say * (.80 + .20 * clamp(base * 1.6, 0., 1.)), m.b); c += say * glow * .10;
      // Lens and film.
      vec2 q = s - .5; c *= 1. - .55 * dot(q, q) * 1.2; c = c * (1. + c * .10) / (1. + c * .62); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .35);
      float g = (h1(px + fract(frame * .618) * 911.) + h1(px * 1.3 + fract(frame * .377) * 577.) - 1.); c += g * .030 * (1. - .5 * c.g); ink = vec4(c, 1); }`);
const at = (name) => gl.getUniformLocation(show, name);
const tex = (unit, name, mips) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"], ["MAG_FILTER", "LINEAR"], ["MIN_FILTER", mips ? "LINEAR_MIPMAP_LINEAR" : "LINEAR"]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]); gl.uniform1i(at(name), unit); return (canvas) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); if (mips) gl.generateMipmap(gl.TEXTURE_2D); }; };
const toColour = tex(0, "colour", true), toSlopes = tex(1, "slopes", true), toMask = tex(2, "mask"), toAir = tex(3, "air");

stage.draw((t) => {
  const cam = view(t); if (wall(t)) { toColour(colour.canvas); toSlopes(slopes.canvas); }
  people(t, cam); answers(t, cam); landing(t, cam); toMask(mask.canvas); toAir(air.canvas);
  const newest = SHEETS.filter((p) => !p.small && p.at <= t + 1e-6), q = newest.length ? newest.at(-1).q : -1; for (const p of newest) if (p.q === q) stage.says(p.s[0]);
  gl.viewport(0, 0, W, H); gl.useProgram(show); gl.uniform4f(at("cam"), cam.x, cam.y, cam.k, 0); gl.uniform1f(at("time"), t); gl.uniform1f(at("frame"), Math.round(t * stage.fps)); gl.uniform1f(at("sink"), sunk(t) + .25 * ramp(t, SUNSET[0] + 2, SUNSET[1]));
  gl.uniform1f(at("edge"), mix(2500, -500, ramp(t, ...SUNSET) ** 1.15)); gl.uniform1f(at("lampOn"), lamp(t)); gl.drawArrays(gl.TRIANGLES, 0, 3);
});
