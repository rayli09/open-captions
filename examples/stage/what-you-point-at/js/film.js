// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, CX = 960, CY = 540, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, into = (p, k = 3) => clamp(p) ** k;
const WHITE = "#ffffff", INK = "#0c0c0d", LINE = "#ffffff", BLUE = "#1c4ad6";
const canvas = document.getElementById("film"), g = canvas.getContext("2d");

// ---------------------------------------------------------------- the clock

// 120 beats a minute, and three pictures to a beat: a picture stays for a sixth of a second. Every time here is a number of sixths.
const S = 1 / 6;
// What is on the screen from which sixth on. "black" and "white" are bare, everything else is a picture in assets/pictures.
const SHOTS = [
  [0, "black"], [13, "white"], [29, "black"],
  [33, "window-0"], [39, "window-1"], [40, "window-2"], [41, "window-3"], [42, "window-4"], [43, "black"],
  [44, "finger-0"], [45, "finger-1"], [46, "finger-2"], [47, "finger-3"], [48, "finger-4"], [49, "finger-5"], [51, "black"],
  [58, "goose-none"], [62, "goose-party"], [63, "goose-straw"], [64, "goose-beanie"], [65, "goose-bowler"], [66, "goose-swim"], [67, "goose-crown"], [72, "black"],
  [75, "white"], [82, "black"], [86, "white"],
  [90, "kitchen-none"], [92, "kitchen-chairs1"], [93, "kitchen-chairs2"], [94, "kitchen-chairs3"], [95, "kitchen-chairs4"],
  ...["chairs", "table", "bowl", "rug", "stove", "kettle", "radio", "plates", "jars", "cupboards", "tiles", "fridge", "cat", "walls", "lamp"].map((n, i) => [96 + i, "kitchen-" + n]),
  [111, "kitchen-all"], [113, "kitchen-plant1"], [114, "kitchen-plant2"], [115, "kitchen-plant3"],
  ...["sky1", "sky2", "lamp1", "lamp2", "lamp3", "lamp4", "lamp5", "all", "purple2", "purple1", "purple0", "moon"].map((n, i) => [119 + i, "house-" + n]),
  [131, "line0"], [133, "line1"], [134, "line2"], [135, "desk"], [136, "crayon"],
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((n) => [138 + n, "scooter-" + n]),
  [148, "coat-street"], [151, "coat-taxi"], [154, "coat-close"], [158, "coat-blue"], [160, "coat-puffer"], [161, "coat-green"], [162, "coat-pink"], [164, "black"],
  ...[1, 2, 3, 4, 5, 6].map((n) => [166 + n, "dance-n" + n]), [174, "dance-n7"], [176, "dance-p0"], [178, "dance-p1"], [179, "dance-p2"], [180, "dance-p3"], [182, "dance-p4"], [183, "dance-p5"], [184, "dance-p6"],
  [186, "cinema-1"], [188, "cinema-2"], [189, "cinema-3"], [191, "cinema-4"], [195, "white"],
];
const LOADS = [...new Set(SHOTS.map(([, n]) => n).filter((n) => !["black", "white", "desk"].includes(n)))];
const pictures = {}; const load = async (n) => { const im = new Image(); im.src = `assets/pictures/${n}.jpg`; await im.decode(); pictures[n] = im; };
const shot = (t) => { let i = 0; while (i + 1 < SHOTS.length && t >= SHOTS[i + 1][0] * S - 1e-4) i++; return { i, name: SHOTS[i][1], at: SHOTS[i][0] * S, end: (SHOTS[i + 1]?.[0] ?? 219) * S }; };

// ---------------------------------------------------------------- how near the camera is

// One slow move for each scene, so that a change of picture never moves anything else: from, to (sixths), size then and size at the end, and
// the point that stays where it is.
const MOVES = [
  [33, 43, 1.00, 1.05, .60, .45], [44, 51, 1.00, 1.05, .52, .55], [58, 67, 1.00, 1.05, .56, .35], [67, 72, 1.05, 1.09, .54, .3], [90, 111, 1.00, 1.05, .5, .52], [111, 119, 1.05, 1.10, .5, .52],
  [119, 131, 1.00, 1.07, .8, .5], [131, 133, 1, 1.02, .8, .5], [133, 134, 1, 1.02, .6, .5], [134, 135, 1, 1.03, .5, .5], [138, 148, 1.03, 1.08, .5, .6],
  [148, 151, 1.0, 1.14, .5, .5], [151, 154, 1.0, 1.12, .4, .5], [154, 155, 3.3, 3.2, .40, .53], [155, 156, 1.9, 1.85, .42, .52], [156, 158, 1.0, 1.03, .5, .5], [158, 164, 1.0, 1.05, .5, .4],
  [167, 174, 1.0, 1.04, .5, .62], [174, 186, 1.02, 1.06, .5, .72], [186, 195, 1.0, 1.06, .48, .55],
];
function near(t) { const m = MOVES.find(([a, b]) => t >= a * S - 1e-4 && t < b * S - 1e-4); if (!m) return [1, .5, .5]; const [a, b, from, to, x, y] = m; return [mix(from, to, (t - a * S) / ((b - a) * S)), x, y]; }
function view(t, fn) { const [k, x, y] = near(t); g.save(); g.translate(x * W, y * H); g.scale(k, k); g.translate(-x * W, -y * H); fn(k); g.restore(); }

// ---------------------------------------------------------------- the boxes

// The one thing the whole film is about: a thin line round the thing that is meant. x, y, w, h are places in the picture.
// It appears from its corner in a twelfth of a second. `with` is 1 while there is a picture under it.
function box([x, y, w, h], t, from, to = 1e9, { alpha = 1, thin = 1, ink = LINE, fade = .16 } = {}) {
  if (t < from - 1e-4 || t > to + fade) return; const p = out((t - from + .02) / .11, 2), a = alpha * (1 - clamp((t - to) / fade)); if (a <= 0) return;
  g.save(); g.globalAlpha *= a; g.strokeStyle = ink; g.lineWidth = 2.6 / thin; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 5; g.strokeRect(x, y, w * p, h * p); g.shadowBlur = 0; g.fillStyle = ink; const r = 4.6 / thin; for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.fillRect(x + a * w * p - r, y + b * h * p - r, 2 * r, 2 * r); g.restore();
}
// [scene from, to, rect, when it appears, when it goes] in sixths, drawn on top of the pictures
const VIEW = [250, 165, 1460, 736], THING = [900, 190, 780, 660], HEAD = [930, 180, 480, 330], EYE = [1095, 270, 104, 100], BODY = [10, 600, 1190, 470], HAT = [900, 10, 480, 310], ROW = [590, 520, 590, 460, 590, 520, 590], LAMP = [1545, 380, 230, 260], BOXES = [
  [33, 43, VIEW, 31, 36.5], [33, 43, THING, 29, 36.5], [39, 43, VIEW, 39, 43], [39, 43, THING, 39.5, 43],
  [44, 51, [860, 400, 300, 260], 44, 60], [44, 51, [380, 330, 1160, 720], 49.4, 60],
  [58, 67, HEAD, 55, 60.5], [58, 67, EYE, 57, 60.5], [58, 67, BODY, 56, 60.5], [62, 67, HAT, 62, 67], [62, 67, [1080, 250, 180, 140], 62.5, 67], [67, 72, [900, 30, 360, 300], 67, 70], [67, 72, [0, 620, 1290, 460], 67.6, 70.5],
  [111, 119, [830, 370, 230, 480], 113, 115.6], [111, 119, [1355, 480, 135, 165], 115.4, 118.4], [111, 119, [785, 60, 350, 235], 116, 118.4], [111, 119, [430, 535, 130, 110], 116.6, 118.4],
  [119, 131, LAMP, 121, 125.6],
  ...[176, 178, 179, 180, 182, 183, 184].map((k, i) => [k, [178, 179, 180, 182, 183, 184, 186][i], [74 + i * 246, ROW[i], 260, 460], k - 1, 999]),
  [186, 195, [540, 320, 220, 360], 185, 190], [186, 195, [1400, 290, 260, 400], 188, 193.5], [186, 195, [385, 40, 410, 260], 189, 191.4], [186, 195, [550, 300, 560, 480], 191, 193.5],
];

// ---------------------------------------------------------------- words

const font = (size, weight) => `${weight} ${size}px Grotesk`;
function wide(text, size, weight, tight = -.03) { g.font = font(size, weight); g.letterSpacing = `${tight * size}px`; const w = g.measureText(text).width; g.letterSpacing = "0px"; return w; }
function say(text, x, y, size, { weight = 700, ink = INK, tight = -.03, alpha = 1 } = {}) { g.save(); g.globalAlpha *= alpha; g.font = font(size, weight); g.letterSpacing = `${tight * size}px`; g.fillStyle = ink; g.fillText(text, x, y); g.restore(); }
// a line in the middle, its first word heavy; the words come at the times given
function line(parts, y, size, t, whens, { ink = INK, light = 400, outline = false } = {}) {
  const gap = size * .24, ws = parts.map((p, i) => wide(p, size, i ? light : 750)), all = ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1); let x = CX - all / 2;
  parts.forEach((p, i) => { const s = t - whens[i]; if (s >= -1e-4) { const e = out((s + .02) / .14); if (outline) { g.save(); g.font = font(size, i ? light : 750); g.letterSpacing = `${-.03 * size}px`; g.strokeStyle = ink; g.lineWidth = 1.6; g.strokeText(p, x, y); g.restore(); } else say(p, x, y + (1 - e) * 10, size, { weight: i ? light : 750, ink }); } x += ws[i] + gap; }); return all;
}
const NAME = "Solely";
function name(size, y, t, at) { const w = wide(NAME, size, 780, -.045); say(NAME, CX - w / 2, y, size, { weight: 780, tight: -.045 }); return w; }

// ---------------------------------------------------------------- pieces

// The first seconds: parts of pictures that are still to come. picture, part of it, where on the black, from, to (sixths)
const PIECES = [
  ["goose-crown", [900, 30, 360, 300], [600, 150], 1.4, 7.6], ["goose-crown", [1000, 260, 420, 190], [800, 400], 3.2, 7.0], ["kitchen-all", [960, 530, 130, 120], [1120, 270], 4, 8.4], ["dance-p3", [830, 560, 270, 390], [1290, 180], 4.8, 9.4],
  ["finger-0", [840, 330, 330, 300], [250, 560], 5.2, 9.8], ["kitchen-all", [430, 540, 160, 110], [620, 720], 6.2, 10.6], ["scooter-0", [860, 250, 260, 240], [820, 650], 7.2, 11.2], ["kitchen-all", [1380, 490, 130, 160], [1170, 660], 8.0, 11.0], ["coat-close", [800, 420, 290, 270], [1390, 640], 8.6, 11.6],
];
function pieces(t) {
  for (const [n, [x, y, w, h], [X, Y], a, b] of PIECES) { const s = t - a * S, e = (t - b * S) / .12; if (s < 0 || e > 1) continue; const p = out((s + .02) / .1, 2); g.save(); g.globalAlpha = (1 - clamp(e)) * clamp(s / .05 + .4); const im = pictures[n], k = im.width / W; g.drawImage(im, x * k, y * k, w * k * p, h * k * p, X, Y, w * p, h * p); g.restore(); box([X, Y, w, h], t, a * S, b * S, { alpha: .9 }); }
  // the last ones stand in a row, as long as the name that follows
  const ws = wide(NAME, 210, 780, -.045), L = CX - ws / 2; let x = L; [...NAME].forEach((c, i) => { const w = wide(NAME.slice(0, i + 1), 210, 780, -.045) - wide(NAME.slice(0, i), 210, 780, -.045), tall = "lS".includes(c) ? 156 : c === "y" ? 150 : 116; box([x, c === "y" ? 494 : 610 - tall, w - 8, tall], t, (10.2 + i * .36) * S); x += w; });
}
const between = (t, list) => { for (const [r, a, b] of list) box(r, t, a * S, b * S); };

// ---------------------------------------------------------------- the desk, drawn

let seed = 3; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function wobble(points, close = true) { g.beginPath(); points.forEach(([x, y], i) => { const [u, v] = points[(i + 1) % points.length]; if (!i) g.moveTo(x, y); if (i === points.length - 1 && !close) return; for (let j = 1; j <= 6; j++) g.lineTo(mix(x, u, j / 6) + chance() * 5 - 2.5, mix(y, v, j / 6) + chance() * 5 - 2.5); }); g.stroke(); }
const SHEET = [540, 250, 860, 484];
function desk() {
  seed = 3; g.fillStyle = "#fcfcfc"; g.fillRect(0, 0, W, H); g.strokeStyle = BLUE; g.lineWidth = 5; g.lineJoin = "round"; wobble([[110, 90], [1810, 70], [1880, 960], [40, 980]]); wobble([[40, 980], [44, 1040], [1876, 1020], [1880, 960]], false); wobble([[150, 1040], [130, 1090]], false); wobble([[1760, 1030], [1790, 1090]], false);
  const [x, y, w, h] = SHEET; wobble([[x - 26, y - 26], [x + w + 26, y - 26], [x + w + 26, y + h + 26], [x - 26, y + h + 26]]); g.drawImage(pictures.crayon, x, y, w, h);
  for (const [X, Y, r, c] of [[300, 330, .7, "#ff5a3c"], [330, 760, -.6, "#ffb400"], [1590, 800, .5, "#35a853"]]) { g.save(); g.translate(X, Y); g.rotate(r); g.fillStyle = c; g.fillRect(-90, -13, 150, 26); wobble([[-90, -13], [60, -13], [104, 0], [60, 13], [-90, 13]]); wobble([[60, -13], [60, 13]], false); wobble([[-66, -13], [-66, 13]], false); g.restore(); }
  g.fillStyle = "#fff"; wobble([[1560, 190], [1700, 150], [1760, 330], [1520, 390]]); wobble([[1640, 170], [1720, 60], [1830, 200]], false); g.beginPath(); g.ellipse(1640, 372, 92, 34, -.24, 0, TAU); g.fillStyle = "#ffe27a"; g.fill(); g.stroke();
}

// ---------------------------------------------------------------- the scenes

function picture(n, t) { view(t, (k) => { g.drawImage(pictures[n], 0, 0, W, H); for (const [a, b, r, from, to] of BOXES) if (t >= a * S - 1e-4 && t < b * S - 1e-4) box(r, t, from * S, to * S, { thin: k }); }); }
function black(t) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); if (t < 13 * S) return pieces(t);
  if (t < 33 * S) { box(VIEW, t, 31 * S); box(THING, t, 29 * S); }
  else if (t >= 51 * S && t < 58 * S) { const [k, x, y] = near(50.99 * S); g.save(); g.translate(x * W, y * H); g.scale(k, k); g.translate(-x * W, -y * H); g.globalAlpha = 1 - clamp((t - 51.4 * S) / .62); if (g.globalAlpha > 0) { box([860, 400, 300, 260], t, 0); box([380, 330, 1160, 720], t, 0); } g.restore(); between(t, [[HEAD, 55, 99], [BODY, 56, 99], [EYE, 57, 99]]); }
  else if (t >= 72 * S && t < 75 * S) { const size = 104, ws = ["and", "nothing", "else"].map((w, i) => wide(w, size, i ? 400 : 750)), gap = size * .24; let x = CX - (ws[0] + ws[1] + ws[2] + 2 * gap) / 2; ws.forEach((w, i) => { box([x - 8, 492, w + 16, 110], t, (72 + i * .7) * S); x += w + gap; }); }
  else if (t >= 82 * S && t < 86 * S) { const a = 1 - clamp((t - 82 * S) / .25); if (a > 0) { g.globalAlpha = a * .5; line(["and", "nothing", "else"], 572, 104, t, [0, 0, 0], { ink: "#fff", outline: true }); g.globalAlpha = 1; } between(t, [[[420, 560, 470, 380], 82.6, 85.2], [[1080, 420, 240, 330], 83.2, 85.4], [[600, 120, 260, 260], 83.8, 85.2], [[CX - 230, 480, 460, 150], 84.6, 99]]); }
  else if (t >= 164 * S && t < 167 * S) { const list = [[790, 90, 420, 400], [330, 520, 1180, 560], [1290, 560, 420, 300], [900, 130, 190, 130]]; list.forEach((r, i) => box(r, t, 0, (164.6 + i * .5) * S, { fade: .22 })); }
}
function white(t) {
  g.fillStyle = WHITE; g.fillRect(0, 0, W, H);
  if (t < 20 * S) { const k = 1 + .03 * out((t - 13 * S) / 1.2); g.save(); g.translate(CX, CY); g.scale(k, k); g.translate(-CX, -CY); name(210, 610, t); g.restore(); }
  else if (t < 29 * S) line(["changes", "what", "you", "point", "at"], 572, 104, t, [20, 20.9, 21.5, 22, 23].map((x) => x * S));
  else if (t < 82 * S) { line(["and", "nothing", "else"], 572, 104, t, [75, 76, 77].map((x) => x * S)); const p = soft((t - 80 * S) / (2 * S)); if (p > 0) { g.save(); g.beginPath(); g.rect(0, 0, W * p, H); g.clip(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalAlpha = .5; line(["and", "nothing", "else"], 572, 104, t, [0, 0, 0], { ink: "#fff", outline: true }); g.restore(); } }
  else if (t < 90 * S) line(["Nothing."], 590, 170, t, [86 * S]);
  else ending(t);
}
// a pointer, and a box pulled round one word
function pointer(x, y, k = 1, press = 0) { g.save(); g.translate(x, y); g.scale(k * (1 - .14 * press), k * (1 - .14 * press)); g.beginPath(); g.moveTo(0, 0); g.lineTo(66, 24); g.lineTo(37, 37); g.lineTo(24, 66); g.closePath(); g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = "#fff"; g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 12; g.shadowOffsetY = 6; g.stroke(); g.shadowColor = "transparent"; g.fillStyle = INK; g.fill(); g.restore(); }
const INKS = ["#ff4f1f", "#1c62ff", "#e3178a", "#0a9a5b", "#8a3dff"];
function ending(t) {
  const A = 195 * S, B = 201 * S, C = 207 * S;
  if (t < B) line(["Point", "at", "it."], 584, 150, t, [195, 196, 197].map((x) => x * S), { light: 750 });
  else if (t < C) { const i = Math.floor((t - 202.5 * S) / S), parts = ["Only", "it", "changes."], size = 150, gap = size * .24, ws = parts.map((p) => wide(p, size, 750)); let x = CX - (ws[0] + ws[1] + ws[2] + 2 * gap) / 2; parts.forEach((p, j) => { if (t >= (201 + j * .75) * S - 1e-4) say(p, x, 584, size, { weight: 750, ink: j === 1 && i >= 0 ? INKS[i % 5] : INK }); if (j === 1) box([x - 14, 456, ws[1] + 28, 152], t, 202.2 * S, 1e9, { ink: INK }); x += ws[j] + gap; }); }
  else { const s = t - C, k = 1 + .02 * out(s / 1.6), w = wide(NAME, 230, 780, -.045), p = out((s - .02) / .22); g.save(); g.translate(CX, CY); g.scale(k, k); g.translate(-CX, -CY); say(NAME, CX - w / 2, 616, 230, { weight: 780, tight: -.045 }); const X = CX - w / 2 - 46, Y = 400, bw = (w + 92) * p, bh = 300 * p; box([X, Y, w + 92, 300], t, C, 1e9, { ink: INK }); pointer(X + bw + 6, Y + bh + 6, 1.1, clamp(1 - Math.abs(s - .3) / .09)); g.restore(); const q = soft((t - 215.6 * S) / .45); if (q > 0) { g.fillStyle = `rgba(0,0,0,${q})`; g.fillRect(0, 0, W, H); } }
}

// ---------------------------------------------------------------- the film

stage.draw(async (t) => {
  if (!pictures["cinema-4"]) { await Promise.all(LOADS.map(load)); await Promise.all([400, 750, 780].map((w) => document.fonts.load(`${w} 40px Grotesk`))); }
  g.imageSmoothingQuality = "high"; g.globalAlpha = 1; const { name: n } = shot(t); if (n === "black") black(t); else if (n === "white") white(t); else if (n === "desk") desk(); else picture(n, t);
});
