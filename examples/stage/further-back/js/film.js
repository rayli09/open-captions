const W = 1920, H = 1080, TAU = Math.PI * 2, el = (id) => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), heavy = (p) => p * p * p * (p * (6 * p - 15) + 10);
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true });

// ---- The list and its versions, newest first. `row` is the line that was changed. ----
const LIST = [["2", "bread"], ["12", "onions"], ["6", "beer"], ["1", "fish"], ["3", "oat milk"]];
const VERSIONS = [
  { mark: "Today", when: "Today, 09:12", what: "No changes yet.", list: LIST },
  { mark: "Yesterday", when: "Yesterday, 18:40", what: "Jo changed milk\nto oat milk.", row: 4, list: LIST },
  { mark: "3 March", when: "3 March, 10:02", what: "You started this list.", list: LIST.with(4, ["3", "milk"]) },
  { mark: "1998", when: "November 1998", what: "Dad changed the font.", stuff: "tube" },
  { mark: "1961", when: "June 1961", what: "Grandma typed over\na mistake.", row: 1, stuff: "typed" },
  { mark: "1941", when: "Winter 1941", what: "Her mother crossed out\nonions. There were none.", row: 1, stuff: "pencil" },
  { mark: "1612", when: "1612", what: "The cook spelled it\nonyons.", row: 1, stuff: "quill" },
  { mark: "AD 100", when: "About AD 100", what: "Masclus asked for\nmore beer.", row: 2, stuff: "wax" },
  { mark: "3000 BC", when: "About 3000 BC", what: "Unknown user added\nonions.", row: 1, stuff: "clay" },
];

// ---- When. The hand on the slider: [time, version]; between two versions the sheet is wiped from one to the other. ----
const HAND = [[0, 0], [.3, 0], [.65, 1], [1.5, 1], [1.85, 2], [2.55, 2], [2.7, 2.06], [2.92, 2], [3.2, 2], [4, 3], [4.85, 3], [5.2, 2.5], [5.45, 2.5], [5.8, 3], [6.2, 3], [7, 4], [8.3, 4], [9.1, 5], [10.5, 5], [11.3, 6], [12.6, 6], [13.4, 7], [14.6, 7], [15.9, 8]];
const AT = { clay: 15.9, ask: 17.2, press: 18.3, home: 18.5, there: 19.4, wipe: 20.1, plain: 20.7, strike: 20.8, shut: 21.55, name: 22.2 };
const pos = (t) => { let i = HAND.length - 1; while (i && HAND[i][0] > t) i--; const [a, from] = HAND[i], [b, to] = HAND[i + 1] ?? [a + 1, from]; return mix(from, to, heavy(ramp(t, a, b))); };
const NOTCH = [1760, 1500, 1240, 1065, 890, 715, 540, 365, 190], along = (v) => { const i = Math.min(7, Math.floor(v)); return mix(NOTCH[i], NOTCH[i + 1], v - i); };
const reached = (t) => { if (t < 3.2) return Math.max(2, pos(t)); let far = 2; for (let s = 3.2; s < t; s += 1 / 30) far = Math.max(far, pos(s)); return Math.max(far, pos(t)); };

// ---- The sheet: 1000 by 810 at (130, 64), on a board with room for its edge and shadow. ----
const X = 130, Y = 64, SW = 1000, SH = 810, PAD = 60, BW = SW + 2 * PAD, BH = SH + 2 * PAD, ROW = (i) => PAD + 155 + 132 * i, COUNT = PAD + 232, WORD = PAD + 290;
const FACE = '"Seravek"', GREEN = "#0b9a4b";

function flat(list, { strike = 0, shut = 0 } = {}) {
  const g = sheet(BW, BH); g.fillStyle = "#fdfdfb"; g.beginPath(); g.roundRect(PAD, PAD, SW, SH, 8); g.fill(); g.fillStyle = "#17191b"; g.textBaseline = "alphabetic";
  list.forEach(([count, word], i) => { const y = ROW(i) + 33; g.font = `400 104px ${FACE}`; g.textAlign = "right"; g.fillStyle = "#6d7276"; g.fillText(count, COUNT, y); g.textAlign = "left"; g.fillStyle = "#17191b";
    if (word === "oat milk" && (strike || shut)) { const wide = g.measureText("oat ").width, oat = g.measureText("oat").width; g.save(); g.beginPath(); g.rect(WORD - 10, y - 110, 10 + wide * (1 - shut), 150); g.clip(); g.globalAlpha = 1 - shut; g.fillText("oat", WORD, y); g.fillStyle = GREEN; g.fillRect(WORD - 6, y - 32, (oat + 12) * strike, 8); g.restore(); g.fillText("milk", WORD + wide * (1 - shut), y); }
    else g.fillText(word, WORD, y); });
  return g.canvas;
}

// 1998: a screen of 334 by 270 dots, letters without any smoothing, and shades made of a chequer.
const DOT = 3;
function tube() {
  const w = Math.ceil(SW / DOT), h = SH / DOT, g = sheet(w, h), px = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); };
  const say = (text, x, y, font, colour, align = "left") => { const s = sheet(w, h); s.font = font; s.textAlign = align; s.fillText(text, x, y); const d = s.getImageData(0, 0, w, h); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 118 ? 255 : 0; s.putImageData(d, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = colour; s.fillRect(0, 0, w, h); g.drawImage(s.canvas, 0, 0); };
  const raised = (x, y, a, b, down) => { px("#c3c0ba", x, y, a, b); px(down ? "#7e7b76" : "#fff", x, y, a, 1); px(down ? "#7e7b76" : "#fff", x, y, 1, b); px(down ? "#fff" : "#55534f", x, y + b - 1, a, 1); px(down ? "#fff" : "#55534f", x + a - 1, y, 1, b); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dither = (x, y, a, b, from, to, shade) => { for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) px(shade(i / a, j / b) * 16 > BAYER[(j & 3) * 4 + (i & 3)] + .5 ? to : from, x + i, y + j, 1, 1); };
  px("#fff", 0, 0, w, h); raised(0, 0, w, 29); dither(2, 2, w - 4, 13, "#0a1560", "#3f86c8", (u) => u * 1.05); say("list.doc", 6, 12, 'bold 10px "DejaVu Sans"', "#fff");
  [w - 14, w - 26, w - 38].forEach((x, i) => { raised(x, 3, 11, 11); if (i === 0) for (let k = 0; k < 5; k++) { px("#000", x + 3 + k, 6 + k, 1, 1); px("#000", x + 7 - k, 6 + k, 1, 1); } if (i === 1) { px("#000", x + 3, 5, 6, 1); px("#000", x + 3, 5, 1, 6); px("#000", x + 8, 5, 1, 6); px("#000", x + 3, 10, 6, 1); } if (i === 2) px("#000", x + 3, 10, 4, 1); });
  ["File", "Edit", "Font", "Help"].forEach((m, i) => say(m, 7 + i * 32, 25, '10px "DejaVu Sans"', "#000")); 
  dither(w - 13, 29, 13, h - 42, "#c3c0ba", "#fff", () => .5); raised(w - 13, 29, 13, 13); raised(w - 13, h - 26, 13, 13); raised(w - 13, 46, 13, 96); for (let k = 0; k < 4; k++) { px("#000", w - 7 - k, 34 + k, 1 + 2 * k, 1); px("#000", w - 10 + k, h - 21 + k, 7 - 2 * k, 1); }
  raised(0, h - 13, w, 13); say("Page 1", 6, h - 3, '10px "DejaVu Sans"', "#000"); raised(52, h - 11, 60, 10, true); say("Saved", 56, h - 3, '10px "DejaVu Sans"', "#000");
  LIST.with(4, ["3", "milk"]).forEach(([count, word], i) => { const y = Math.round((ROW(i) - PAD + 34) / DOT); say(count, Math.round((COUNT - PAD) / DOT), y, '34px "Comic Relief"', "#000", "right"); say(word, Math.round((WORD - PAD) / DOT), y, '34px "Comic Relief"', "#000"); });
  px("#000", 176, Math.round((ROW(4) - PAD + 38) / DOT) - 36, 1, 34);
  return g.canvas;
}

// 1961: every letter is struck by itself. Red is the letter, green the one beneath, blue how hard and how straight it was hit.
function typed() {
  const one = [sheet(BW, BH), sheet(BW, BH), sheet(BW, BH)], pitch = 63; let n = 0;
  const strike = (g, c, x, y, hard = 1) => { n++; const dx = (dice(n, 1) - .5) * 5, dy = (dice(n, 2) - .5) * 7, turn = (dice(n, 3) - .5) * .035; for (const s of g === one[1] ? [one[1]] : [g]) { s.save(); s.translate(x + dx, y + dy); s.rotate(turn); s.font = '106px "Courier Prime"'; s.fillStyle = s.strokeStyle = "#fff"; s.lineWidth = 5.2; s.lineJoin = "round"; s.textAlign = "center"; s.fillText(c, 0, 0); s.strokeText(c, 0, 0); s.restore(); }
    const a = dice(n, 4) * TAU, f = one[2].createLinearGradient(x - 34 * Math.cos(a), y - 34 - 40 * Math.sin(a), x + 34 * Math.cos(a), y - 34 + 40 * Math.sin(a)), v = (k) => { const s = Math.round(255 * clamp(hard * k)); return `rgb(${s},${s},${s})`; }, low = .28 + .4 * dice(n, 5), high = .72 + .28 * dice(n, 6); f.addColorStop(0, v(low)); f.addColorStop(1, v(high)); if (g === one[0]) { one[2].fillStyle = f; one[2].fillRect(x - pitch / 2, y - 100, pitch, 140); } };
  LIST.with(4, ["3", "milk"]).forEach(([count, word], i) => { const y = ROW(i) + 32; [...count].reverse().forEach((c, k) => strike(one[0], c, COUNT - pitch * (k + .5), y)); [...word].forEach((c, k) => strike(one[0], c, WORD + pitch * (k + .5), y, i === 1 && (k === 2 || k === 3) ? 1.35 : 1)); });
  [["o", 2], ["i", 3]].forEach(([c, k]) => strike(one[1], c, WORD + pitch * (k + .5), ROW(1) + 32, .42));
  const g = sheet(BW, BH), out = g.createImageData(BW, BH), [a, b, c] = one.map((s) => s.getImageData(0, 0, BW, BH).data); for (let i = 0; i < a.length; i += 4) { out.data[i] = a[i + 3]; out.data[i + 1] = b[i + 3]; out.data[i + 2] = c[i]; out.data[i + 3] = 255; } g.putImageData(out, 0, 0); return g.canvas;
}

// Letters as ways of the hand: how far to the next, and the way. x to the right, y down, a small letter is 9.5 high.
const SCRIPT = {
  a: [11, "M8 -7.8C5 -11 0 -8 .5 -3.5C1 .8 6 .8 8 -4.5M8.5 -9.3C8.2 -6 8 -3 8.6 -1.3C9.2 .3 10.5 0 11.5 -1.5"], b: [11, "M1.5 -22C1 -14 .5 -6 1 0C1 -4 2 -9 5 -9.8C9 -10 9.4 -4 7.4 -1.4C5.6 .8 2 .4 1 -2"],
  d: [11.6, "M8 -8C5 -11 0 -8 .5 -3.5C1 .8 6 .8 8 -4M9.3 -22C8.6 -14 8 -6 8.6 -2C9 0 10.5 .3 12 -1.5"], e: [8.6, "M.8 -4.8C4 -4.6 7.8 -6 7.2 -8.3C6.6 -10.6 .8 -10 .5 -4.6C.3 .6 5.5 1 8.6 -2"],
  f: [8.2, "M8.6 -19.5C7 -23 3.6 -22 3 -16C2.6 -9 2.6 -2 1.8 4C1.2 7.6 -.6 8.6 -2 7M-1 -9.4C2 -10 4.4 -10 7 -10.4"], h: [11.4, "M1.5 -22C1 -14 .8 -7 .8 0C1 -5 4 -10 6.8 -9.5C9.2 -9 8.8 -4 9 -1.5C9.2 0 10.6 0 11.6 -1.5"],
  i: [4.6, "M1 -9C1 -6 .8 -3 1.2 -1.3C1.6 .2 3 .1 4.4 -1.4M1.9 -14.4L2.3 -13.6"], k: [10.8, "M1.5 -22C1 -14 .8 -7 .8 0M8.2 -9.8C5.5 -8 2.6 -6 1.2 -4.6C4 -4.4 6 -1.4 8 -.2C9 .3 10 -.3 10.8 -1.4"], l: [4.7, "M1.8 -22C1.2 -14 .6 -6 1 -2C1.3 .3 2.8 .3 4.4 -1.2"],
  m: [17, "M0 -9C1 -6 1 -3 1 0C1 -5 3.5 -10 6 -9.5C8 -9 7.6 -4 7.6 0C7.8 -5 10 -10 12.8 -9.5C15 -9 14.4 -4 14.7 -1.5C15 0 16.2 0 17.2 -1.5"], n: [11.8, "M0 -9C1 -6 1 -3 1 0C1 -5 4 -10 7 -9.5C9.5 -9 9 -4 9.3 -1.5C9.5 0 11 0 12 -1.5"],
  o: [10.4, "M7 -9.5C2 -10 0 -6 .5 -3C1 .5 6 1 8 -2.5C10 -6 8.5 -10 5.5 -9.3"], r: [8.4, "M0 -9C1 -6 1 -3 1 0C1.2 -4 2.6 -9 6 -9.6C7 -9.7 7.6 -9.2 7.8 -8.4"], s: [8.6, "M6.5 -8.6C4.5 -10.5 1 -9.5 1.3 -7.3C1.6 -5.2 6.6 -5 6.6 -2.4C6.6 .3 2 .9 0 -1"],
  y: [11, "M0 -9.3C.5 -5 1 -1 4 -1C7 -1 8.5 -5 9 -9.5C9 -3 8.5 4 6 8C4 11 0 10 1 7C2 4.5 7 2.5 11.5 -1.5"],
  1: [8, "M.6 -14.6C2.4 -16 3.6 -17.6 4.4 -19.5C4.2 -13 4 -6 3.8 0"], 2: [11.5, "M.8 -15C1 -19.6 8.6 -21 8.4 -15C8.2 -10 3.4 -4 .4 0C3.6 -1.4 7 .2 10.4 -1.2"], 3: [11, "M1 -17.4C3 -21 8.6 -20 7.6 -15.6C7 -12.6 4.6 -11.4 3 -11.2C6.6 -11.6 9.4 -9 8.4 -5C7.4 -.4 2 1 .2 -2.4"], 6: [11, "M7.4 -19.4C3 -16 .4 -10 .8 -5C1.2 .8 8 1 8.6 -4.4C9 -9 3.4 -10.6 1 -5.6"],
};
// The cook's hand: the same bones, but d leans back over the word, h and y have tails, and numbers are Roman, the last one long.
const COOK = { ...SCRIPT,
  d: [10.4, "M7.4 -7.4C4.6 -11 0 -8 .6 -3.4C1.2 1 7 .8 8.2 -5C9 -10.4 6.4 -16.4 .6 -20.4C-.6 -21.2 -2 -20.4 -1.6 -18.8"], h: [11, "M2.2 -21C.4 -24 -1 -19 .2 -15C1 -10 .9 -5 .8 0C1 -5 4 -10 6.8 -9.5C10 -8.6 9.6 -2 7.4 2.4C6 5.4 3.4 7 1.6 6.4"],
  y: [11, "M0 -9.3C.5 -5 1 -1 4 -1C7 -1 8.5 -5 9 -9.5C9 -3 7.5 4 3 8C-.6 11 -5.4 11 -6.6 8.4"], b: [10.8, "M3.4 -20C1.6 -24 0 -19 .4 -14C.7 -8 .5 -4 1 -1C3 1 7.6 .6 8.4 -4C9 -8.6 5 -11 1.6 -7.4"], l: [4.7, "M3.4 -20C1.6 -24 0 -19 .4 -14C.8 -8 .6 -4 1 -2C1.3 .3 2.8 .3 4.4 -1.2"],
  j: [6.4, "M1.4 -9C2 -4 2.4 2 .6 6C-1.2 9.6 -5 9.4 -5.8 6.8M2.2 -14.6L2.6 -13.6"], x: [10.6, "M-.4 -8.6C2.4 -9.8 5 -.6 9 -.6M8.4 -9.6C5 -8 2.4 -2 -2.4 2.6"], v: [9.4, "M-.6 -8.4C1 -10.4 1.8 -4 2.6 -.4C6 -3 8 -7.6 5.4 -10.4"],
};
// Capitals as a point pulls them through wax.
const ROMAN = {
  P: [13, "M1.4 -20L1 .4M0 -19C6 -22 11.4 -19 10.4 -14.4C9.4 -10.4 5 -9.4 1.6 -9.8"], A: [15.4, "M0 .4L7.2 -20.6M6.8 -20.4L13.6 .6M3.4 -6L9 -8"], N: [17, "M1.2 .6L1.8 -19.8M1.2 -20L13 .2M13.2 .8L13.8 -20.4"], I: [6.4, "M2 -20.4L1.4 .6"], S: [12.4, "M9.4 -19.4C4 -21.6 0 -18 2 -14.4C4 -11 9.6 -9.4 8.6 -4.4C7.6 .4 2 .8 -.4 -1.6"],
  C: [13.6, "M11 -18.6C5 -22.4 .4 -17 .4 -10C.4 -3 5 1.6 11.4 -1.6"], E: [12.4, "M1.6 -20L1 0M1.4 -19.6L9.6 -20.6M1.2 -10.4L7.6 -11.2M.8 -.2L9.8 -1.2"], V: [14.6, "M0 -20L6.2 .4M5.8 .4L13 -20.8"], R: [14.4, "M1.4 -20L1 .4M0 -19C6 -22 11 -19 10 -14.8C9 -11 5 -10 1.6 -10.2M4.6 -10L12.4 .8"], L: [11.4, "M1.8 -20.4L1 -.4M.6 -.2L9.6 -1.6"], X: [14, "M0 -20L11.6 .6M11.8 -20.6L-.6 .4"],
};
// Clay: goods as pictures. Around (0, 0), 100 high.
const SIGNS = [
  ["M-4 -40L104 -40", "M2 -40L34 36", "M34 36L68 36", "M68 36L98 -40", "M10 -20L90 -20"],
  ["M44 -20C12 -18 -2 6 12 26C24 42 66 42 78 26C92 6 78 -18 50 -20", "M44 -20C42 -34 34 -46 18 -56", "M50 -20C52 -34 60 -46 76 -56", "M47 -20L47 -60", "M34 38L28 54", "M46 40L46 56", "M58 38L66 54"],
  ["M20 -56L66 -56", "M28 -56L28 -36", "M58 -56L58 -36", "M28 -36C4 -24 0 4 14 24L42 56", "M58 -36C82 -24 86 4 72 24L44 56", "M12 -12L74 -12", "M22 6L34 22", "M38 4L50 22", "M56 4L66 18"],
  ["M0 0C26 -38 84 -40 126 -4", "M0 0C26 38 84 40 126 4", "M126 -4L164 -34", "M126 4L164 34", "M164 -34L164 34", "M34 -24C44 -8 44 8 34 24", "M66 -30L74 -48", "M84 -28L94 -44", "M70 30L78 46"],
  ["M22 -56L70 -56", "M28 -56C30 -40 10 -34 8 -14L8 48", "M64 -56C62 -40 82 -34 84 -14L84 48", "M8 48L84 48", "M8 -4L84 -4", "M8 14L84 14", "M84 -20C100 -20 100 4 84 6"],
];

// Follow strokes with a round point: for each dot of the board, how far it is from the edge of the nearest line (minus is inside), how hard
// it was pressed there, a depth to be pushed in, and how far along the ink has come. `wide(way, p)` is half the width.
function trace(strokes, dents) {
  const b = new Float32Array(BW * BH * 4); for (let i = 0; i < b.length; i += 4) b[i] = 40;
  const NS = "http://www.w3.org/2000/svg"; let run = 0;
  strokes.forEach(({ d, x, y, k = 1, lean = 0, wide, press = () => 1, shake = 0, seed = 0, tilt = 0 }, n) => { const path = document.createElementNS(NS, "path"); path.setAttribute("d", d); const long = path.getTotalLength(), steps = Math.max(2, Math.ceil(long * k / 2.2)); let last;
    for (let i = 0; i <= steps; i++) { const p = i / steps, q = path.getPointAtLength(long * p), wob = shake * Math.sin(p * 5 + n * 2.3) + shake * .5 * Math.sin(p * 13 + n), now = { x: x + (q.x - q.y * lean) * k + wob, y: y + q.y * k + q.x * k * tilt + shake * Math.cos(p * 6 + n * 1.7), p };
      if (last) { const dx = now.x - last.x, dy = now.y - last.y, len = Math.hypot(dx, dy) || 1e-3, r = wide(Math.atan2(dy, dx), p, seed), f = press(p, Math.atan2(dy, dx), seed), M = 16 + r; run += len;
        for (let yy = Math.max(0, Math.floor(Math.min(last.y, now.y) - M)); yy < Math.min(BH, Math.max(last.y, now.y) + M); yy++) for (let xx = Math.max(0, Math.floor(Math.min(last.x, now.x) - M)); xx < Math.min(BW, Math.max(last.x, now.x) + M); xx++) { const u = clamp(((xx + .5 - last.x) * dx + (yy + .5 - last.y) * dy) / (len * len)), s = Math.hypot(xx + .5 - last.x - u * dx, yy + .5 - last.y - u * dy) - r, o = (yy * BW + xx) * 4; if (s < b[o]) { b[o] = s; b[o + 1] = f; b[o + 3] = run; } } }
      last = now; } });
  dents?.(b); return b;
}
const write = (text, x, y, k, HANDS, more, right) => { let long = [...text].reduce((s, c) => s + (c === " " ? 7 : HANDS[c][0]), 0) * k; let at = right ? x - long : x; return [...text].flatMap((c, i) => { const n = (at * 7 + y * 13) | 0, here = at; at += (c === " " ? 7 : HANDS[c][0]) * k; if (c === " ") return []; const z = k * (1 + (dice(n) - .5) * .09), up = (dice(n, 1) - .5) * 5; return HANDS[c][1].split(/(?=M)/).map((d) => ({ d, x: here, y: y + up, k: z, lean: more.lean + (dice(n, 2) - .5) * .06, seed: n, ...more.stroke })); }); };
const BOARDS = {
  pencil() { const r = (a, p, s) => 3.1 + .6 * Math.sin(p * 4 + s) + .8 * Math.max(0, Math.sin(a)), f = (p, a, s) => .66 + .22 * Math.max(0, Math.sin(a)) + .13 * Math.sin(p * 6 + s), more = { lean: .2, stroke: { wide: r, press: f, shake: .5 } };
    const all = LIST.with(4, ["3", "milk"]).flatMap(([c, w], i) => [...write(c, COUNT, ROW(i) + 28 + i * 2, 4.3, SCRIPT, more, true), ...write(w, WORD + 4 - i, ROW(i) + 28 + i * 2, 4.9, SCRIPT, more)]);
    const y = ROW(1); all.push({ d: `M150 ${y + 24}C300 ${y + 4} 520 ${y + 2} 690 ${y - 14}C560 ${y + 10} 380 ${y + 20} 214 ${y + 34}`, x: 0, y: 0, wide: (a, p) => 4.4 + .6 * Math.sin(p * 9), press: () => 1.12, shake: 1.2 }); return trace(all); },
  quill() { const nib = -.72, r = (a, p) => (1.2 + 4.9 * Math.abs(Math.sin(a - nib))) * (.86 + .24 * Math.max(0, Math.sin(a))) * (1 - .45 * Math.max(0, p - .86) / .14), more = { lean: .07, stroke: { wide: r, press: (p, a) => .7 + .3 * Math.max(0, Math.sin(a)), shake: .35 } };
    return trace([["ij", "bread"], ["xij", "onyons"], ["vj", "beere"], ["j", "fyshe"], ["iij", "mylke"]].flatMap(([c, w], i) => [...write(c, COUNT, ROW(i) + 26, 4.9, COOK, more, true), ...write(w, WORD + 4, ROW(i) + 26, 5.1, COOK, more)])); },
  wax() { const more = { lean: .06, stroke: { wide: (a, p) => 4.6 - 1.4 * p, press: (p) => 1 - .35 * p, shake: .9 } };
    return trace([["II", "PANES"], ["XII", "CEPAE"], ["VI", "CERVESA"], ["I", "PISCIS"], ["III", "LAC"]].flatMap(([c, w], i) => [...write(c, COUNT, ROW(i) + 38, 3.75, ROMAN, more, true), ...write(w, WORD + 6, ROW(i) + 38, 3.75, ROMAN, more)])); },
  clay() { const all = SIGNS.flatMap((sign, i) => sign.map((d, j) => ({ d, x: WORD + 26, y: ROW(i), k: .98, seed: i * 9 + j, shake: .8, press: (p) => 1 - .45 * p, wide: (a, p) => 2.6 + 5.2 * Math.exp(-p * 9) })));
    // Numbers are not written but pressed with the end of a round stick: held upright it leaves a ten, held aslant a one.
    return trace(all, (b) => { const push = (cx, cy, R, L, D, turn) => { const c = Math.cos(turn), s = Math.sin(turn), reach = L + R + 24; for (let y = Math.max(0, cy - reach | 0); y < Math.min(BH, cy + reach); y++) for (let x = Math.max(0, cx - reach | 0); x < Math.min(BW, cx + reach); x++) { const dx = x + .5 - cx, dy = y + .5 - cy, u = dx * c + dy * s, v = -dx * s + dy * c, o = (y * BW + x) * 4 + 2; let deep, out;
          if (!L) { const r = Math.hypot(u, v); deep = D * soft(clamp((R - r) / 6)) - 3 * (1 - (r / R) ** 2) * (r < R); out = r - R; } else { const w = Math.abs(v) < R ? Math.sqrt(R * R - v * v) : 0, floor = D * (1 - Math.max(0, u + R * .2) / L) - (R - w) * .8; deep = w ? Math.max(0, floor) * soft(clamp((u + w) / 5)) : 0; const e = clamp(u / L); out = Math.hypot(u - clamp(u, 0, L * .62), v) - R * (1 - .3 * e); }
          b[o] = Math.max(b[o], deep) ; if (deep < .3 && out > -2 && b[o] <= 0) b[o] -= 3.2 * Math.exp(-(((out - 3) / 6) ** 2)); } };
        LIST.forEach(([count], i) => { let n = +count, x = COUNT + 6, k = 0; const y = ROW(i), ones = n % 10, cols = Math.min(3, ones), two = ones > 3; for (let j = 0; j < ones; j++) { const col = j % 3, row = two ? (j < 3 ? -1 : 1) : 0; push(x - 38 - (cols - 1 - col) * 56 + (dice(i * 7 + j) - .5) * 5, y + row * 25 + (dice(i * 7 + j, 1) - .5) * 5, 16.5, 40, 17, (dice(i * 7 + j, 2) - .5) * .16); } if (n >= 10) push(x - 38 - cols * 56 - 6, y, 22, 0, 19, 0); }); }); },
};

// ---- WebGL ----
const gl = el("film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
function pass(code) {
  const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }"], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n#line 1\n" + NOISE + code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = (n) => gl.getUniformLocation(p, n);
  return (frame, w, h, values) => { gl.useProgram(p); let unit = 0; for (const [n, v] of Object.entries(values)) { if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u(n), unit++); } else if (Array.isArray(v)) gl[`uniform${v.length}f`](u(n), ...v); else gl.uniform1f(u(n), v); } gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}
const texture = (inside, w, h, data, format = gl.RGBA, type = gl.UNSIGNED_BYTE, near) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (data?.getContext) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data ?? null); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, near ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return t; };

// Stuff. Each material gives a colour (kept as its square root), a height in dots, how it shines, and whether it is a lamp itself.
const STUFF = pass(`
    uniform sampler2D ink; uniform float kind; layout(location = 0) out vec4 base; layout(location = 1) out vec4 rest;
    const vec2 SIZE = vec2(${BW}, ${BH}), HALF = vec2(${SW / 2}, ${SH / 2});
    vec4 at(vec2 p) { return texture(ink, p / SIZE); }
    vec3 wood(vec2 p, float s) { float g = fbm(vec2(p.x / 260., p.y / 9.) + s), f = noise(vec2(p.x / 40., p.y / 1.7) + s), k = noise(vec2(p.x / 9., p.y / .9) + s); return mix(vec3(.155, .075, .034), vec3(.36, .20, .095), clamp(g * 1.5 - .25 + (f - .5) * .5, 0., 1.)) * (.8 + .4 * k); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, gl_FragCoord.y), s = p - ${PAD}., c = s - HALF; float a = 1., h = 0., gloss = 0., glow = 0.; vec3 b = vec3(1);
      if (kind < 1.5) {                                                   // a tube, seen dot by dot through its mask
        float d0 = box(c, HALF + 38., 30.), d1 = box(c, HALF, 14.); a = clamp(.5 - d0, 0., 1.);
        if (d1 > 0.) { b = vec3(.56, .52, .42) * (.94 + .12 * noise(p * .9)) * (1. - .25 * smoothstep(.45, .8, fbm(p / 70.))); h = 30. * smoothstep(0., 16., -d0) - 20. * smoothstep(20., 0., d1) + noise(p / 1.6) * .5; gloss = .25; }
        else { vec2 q = s / ${DOT}.; ivec2 i = ivec2(floor(q)), top = textureSize(ink, 0) - 1; vec3 sum = vec3(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 f = q - vec2(i + ivec2(x, y)) - .5; vec3 v = texelFetch(ink, clamp(i + ivec2(x, y), ivec2(0), top), 0).rgb; sum += v * v * exp(-f.x * f.x * 3.8 - f.y * f.y * 5.) * .92; }
          float m = mod(floor(p.x), 3.); vec3 mask = mix(vec3(.80), vec3(1.32), vec3(m == 0., m == 1., m == 2.)); b = min(sum * mask * vec3(.93, .98, 1.) + .006, 1.); h = 10.; glow = 1.; gloss = 1.; b *= .9 - .25 * dot(c / HALF, c / HALF) * .5; b *= smoothstep(0., 9., -d1); }
      } else if (kind < 2.5) {                                            // yellowed typing paper
        float e = box(c, HALF, 3.) + (noise(p / 7.) - .5) * 1.2; a = clamp(.5 - e, 0., 1.); float old = smoothstep(120., 0., -e) * (.5 + .6 * fbm(p / 60.)), n = fbm(p / 210. + 3.);
        b = mix(vec3(.80, .69, .47), vec3(.62, .46, .25), clamp(old * .8 + (n - .5) * .7, 0., 1.)); float fib = smoothstep(.86, .97, noise(vec2(p.x + p.y * .4, p.y - p.x * .3) / vec2(19., 1.7))) + smoothstep(.88, .97, noise(vec2(p.y - p.x * .6, p.x) / vec2(23., 1.6))); b *= 1. - .10 * fib - .06 * noise(p / 2.);
        b *= 1. - .10 * smoothstep(.5, .75, fbm(p / 150. + 40.)) - .30 * smoothstep(.93, .97, noise(p / 5. + 60.));
        vec4 k = at(p); float near = 0.; for (int i = 0; i < 16; i++) { float r = sqrt(float(i) + .5) * 1.5, t = float(i) * 2.4; near += at(p + r * vec2(cos(t), sin(t))).r / 16.; }
        float weave = .5 + .25 * (sin(p.x * 2.05 + noise(p / 30.) * 5.) + sin(p.y * 2.05 + noise(p / 34. + 9.) * 5.)), spot = noise(p / 2.3) * .6 + noise(p / 6.) * .4;
        float full = smoothstep(.42, .80, max(k.r * (.46 + .75 * k.b), k.g * .56) + (weave - .5) * .42 + (spot - .5) * .62); full = max(full * step(.02, max(k.r, k.g)), 0.) ; float dirt = smoothstep(.25, .9, near) * .22 * (1. - full);
        b = mix(b, vec3(.030, .029, .038), full * .95 + dirt * .6);
        float fold = abs(s.y - 402. + (noise(vec2(p.x / 60., 1.)) - .5) * 3.); b *= 1. - .22 * exp(-fold * fold / 5.) * noise(p / 3.); 
        h = 9. + (noise(p / 2.3) - .5) * .20 + (noise(p / 1.1) - .5) * .16 + (noise(p / 260.) - .5) * 15. + (noise(p / 90. + 7.) - .5) * 2.4 - near * 1.7 + 7. * exp(-fold / 40.) + 46. * pow(smoothstep(230., 0., length(s - vec2(1000., 810.)) ), 2.); gloss = .05 + full * .12;
      } else if (kind < 3.5) {                                            // the back of an envelope, slit open
        float tear = 16. + 34. * fbm(vec2(p.x / 90., 2.)) + 7. * noise(vec2(p.x / 6., 4.)) - 16., e = max(box(c, HALF, 9.), tear - s.y); a = clamp(.5 - e, 0., 1.); vec2 m = vec2(abs(c.x), s.y);
        b = vec3(.40, .435, .405) * (.90 + .20 * fbm(p / 40.)); b *= 1. - .10 * smoothstep(.4, .9, noise(vec2(p.x / 1.8, p.y / 60.))) ; b *= .93 + .14 * noise(p / 1.8);
        float flap = (520. - m.x * 1.06 - m.y) / 1.457 + (noise(p / 40.) - .5) * 2., low = (m.y - 300. - m.x * 1.04) / 1.443 + (noise(p / 50. + 5.) - .5) * 2.; bool up = flap > 0.; float cut = up ? flap : low > 0. ? low : 99.;
        h = 9. + (up ? 6. : low > 0. ? 3. : 0.) - (cut < 3. ? (3. - cut) * .8 : 0.) + (noise(p / 210.) - .5) * 12. + (noise(p / 70. + 4.) - .5) * 2.; b *= up ? 1.05 : low > 0. ? 1. : .92; b = mix(b, vec3(.66, .66, .58), smoothstep(3., .6, cut) * .6);
        float gum = up ? smoothstep(4., 12., flap) * smoothstep(74., 60., flap) : 0.; h += gum * (noise(vec2(p.x + p.y, p.y - p.x) / vec2(30., 9.)) - .5) * 2.; b *= 1. - gum * .10;
        float raw = tear - s.y; if (raw < 0.) { float f = smoothstep(-13., -1., raw + 7. * (noise(p / 3.) - .5)); b = mix(b, vec3(.70, .68, .58), f * .8); h -= f * 3.; }
        b *= 1. - .20 * smoothstep(.55, .8, fbm(p / 110. + 30.));
        vec4 k = at(p); float tooth = noise(p / 1.25) * .6 + noise(p / 2.6) * .4, full = smoothstep(-.16, .22, k.g - tooth * .95 + .12 - smoothstep(-2.4, 1.2, k.r) * .75); full *= smoothstep(2., 0., k.r); float smear = smoothstep(16., 0., k.r) * .10 * fbm(p / vec2(14., 5.));
        b = mix(b, vec3(.036, .037, .041), full * .94 + smear); h += (noise(p / 1.9) - .5) * .36 + (noise(p / 4.) - .5) * .2 - .5 * smoothstep(1.5, -2.5, k.r) * k.g; gloss = .04 + full * .38;
      } else if (kind < 4.5) {                                            // rag paper and iron-gall ink
        float e = box(c, HALF - 5., 12.) + (fbm(p / 46.) - .5) * 26. + (noise(p / 6.) - .5) * 5. + (noise(p / 2.2) - .5) * 2.; a = clamp(.5 - e * .8, 0., 1.);
        float laid = sin(p.y * 1.32 + (noise(p / 90.) - .5) * 3.), chain = exp(-pow(mod(s.x + 6. * noise(vec2(p.y / 200., 1.)), 118.) - 59., 2.) / 9.), n = fbm(p / 170. + 9.);
        b = mix(vec3(.70, .575, .37), vec3(.47, .33, .17), clamp((n - .42) * 1.5 + smoothstep(90., 0., -e) * .55, 0., 1.)) * (1. - .035 * laid - .07 * chain) * (.92 + .16 * noise(p / 2.2)); b *= 1. - .35 * smoothstep(.86, .92, noise(p / 3.4 + 70.)) * smoothstep(.55, .75, noise(p / 46.));
        float r1 = length(s - vec2(790., 610.)) + 26. * fbm(p / 50.); b *= 1. - .20 * exp(-pow((r1 - 170.) / 5., 2.)) - .07 * smoothstep(170., 150., r1);
        vec4 k = at(p); float creep = (noise(vec2(p.x / 11., p.y / 1.8)) + noise(vec2(p.x / 1.8, p.y / 11.)) - 1.) * 2.6 + (fbm(p / 3.) - .5) * 3., d = k.r + creep; float full = smoothstep(.9, -.9, d), dip = 1. - fract(k.a / 1500.), thick = clamp(k.g * (.42 + .75 * dip) + (noise(p / 15.) - .5) * .35, 0., 1.), rim = exp(-pow((d + 1.6) / 1.5, 2.));
        b *= mix(vec3(1), vec3(.66, .50, .34), exp(-max(k.r, 0.) / 4.5) * .55 * thick); vec3 gall = mix(vec3(.17, .085, .036), vec3(.022, .016, .014), clamp(thick * 1.25 + rim * .3 - .1, 0., 1.)); b = mix(b, gall, full * (.88 + .12 * thick));
        h = 6.5 + laid * .16 + chain * .5 + (noise(p / 2.6) - .5) * .55 + (noise(p / 1.2) - .5) * .3 + (noise(p / 190.) - .5) * 11. + (noise(p / 64.) - .5) * 3.4 + full * .4 * thick; gloss = .03 + full * .25 * thick;
        float worm = min(length((s - vec2(884., 214.)) / vec2(1., .72)) - 9. - 3. * noise(p / 4.), length(s - vec2(902., 402.)) - 5.); a *= smoothstep(-1., 1., worm); 
      } else if (kind < 5.5) {                                            // black wax in a wooden frame
        float e = box(c, HALF, 9.) + (noise(p / 30.) - .5) * 4., in_ = box(c - vec2(0., 0.), HALF - 54., 7.) + (noise(p / 22.) - .5) * 3.; a = clamp(.5 - e, 0., 1.); bool side = abs(c.x) - HALF.x > abs(c.y) - HALF.y; float rim = clamp(-e / 8., 0., 1.);
        if (in_ > 0.) { vec2 q = side ? p.yx : p; b = wood(q, side ? 7. : 2.); float g = noise(vec2(q.x / 60., q.y / 2.2)); h = 34. * sqrt(rim * (2. - rim)) - 1.6 * g + (fbm(p / 60.) - .5) * 5.; b *= .75 + .5 * smoothstep(0., 7., in_); gloss = .22; float crack = abs(q.y - (side ? 1090. : 40.) - 9. * noise(vec2(q.x / 50., 3.))); h -= 3. * smoothstep(1.6, 0., crack); b *= mix(.35, 1., smoothstep(0., 1.8, crack)); float mitre = abs(abs(c.x) - HALF.x - abs(c.y) + HALF.y); if (abs(c.x) > HALF.x - 54. && abs(c.y) > HALF.y - 54.) { h -= 3. * smoothstep(1.5, 0., mitre); b *= mix(.3, 1., smoothstep(0., 1.8, mitre)); }
          float hole = min(length(s - vec2(26., 300.)), length(s - vec2(26., 510.))) - 8.; a *= smoothstep(-1., 1., hole); h *= smoothstep(-2., 3., hole); }
        else { vec4 k = at(p); float swirl = fbm(p / vec2(240., 60.) + fbm(p / 130.) * 1.5), drag = noise(vec2(p.x / 90., p.y / 3.2)); b = vec3(.030, .0175, .0125) * (.7 + .7 * swirl); h = 15. + (swirl - .5) * 14. + (drag - .5) * .55 * smoothstep(.3, .7, noise(p / 150.)) + (noise(p / 4.) - .5) * .35 + (noise(p / 34.) - .5) * 1.6 + 2.5 * smoothstep(22., 0., -in_);
          vec4 old = at(vec2(p.x * 1.03 - 60., p.y + 58.)); h -= .8 * smoothstep(2.5, -2., old.r) * smoothstep(.35, .6, noise(p / 70.)); 
          float d = k.r + (noise(p / 3.) - .5) * .9, cut = smoothstep(1.2, -3.4, d); h -= cut * (2.6 + 1.4 * k.g); h += (1.5 + 1.6 * noise(p / 5.)) * exp(-pow((d - 3.2) / 2.2, 2.)); b = mix(b, mix(vec3(.30, .165, .08), vec3(.78, .54, .30), smoothstep(-.2, -2.6, d) * (.6 + .4 * noise(p / 6.))), cut); gloss = mix(.80, .15, cut) * (.35 + .65 * smoothstep(3., 13., d)) * smoothstep(0., 24., -in_);
          float bits = noise(p / 2.6 + 30.); if (d > 3. && d < 13. && bits > .87) { h += (bits - .87) * 26.; b *= 1.8; } b += vec3(.03, .02, .013) * smoothstep(.7, .9, noise(p / 1.6)) * smoothstep(.55, .75, fbm(p / 80. + 4.)); }
      } else {                                                            // a cake of wet clay
        float e = box(c, HALF + vec2(10., 8.) - vec2(20. * pow(abs(c.y) / HALF.y, 2.), 16. * pow(abs(c.x) / HALF.x, 2.)), 96.) + (fbm(p / 110.) - .5) * 26.; a = clamp(.5 - e, 0., 1.); float inn = clamp(-e / 120., 0., 1.); h = 66. * (1. - pow(1. - inn, 3.)) + inn * ((noise(p / 230. + 6.) - .5) * 26. + (noise(p / 74.) - .5) * 8. + (noise(p / 31. + 2.) - .5) * 1.6);
        vec4 k = at(p); float drag = noise(vec2(p.x / 70. + noise(p / 90.) * 2., p.y / 3.)), grit = noise(p / 1.9), sand = smoothstep(.80, .95, noise(p / 2.7 + 11.));
        h += (drag - .5) * 1.0 * smoothstep(.40, .70, fbm(p / 120. + 20.)) + (grit - .5) * .5 + sand * .7 - 2.2 * smoothstep(.92, .98, noise(p / 5. + 50.)) * smoothstep(.45, .6, noise(p / 80.));
        for (int i = 0; i < 6; i++) { float f = float(i); vec2 o = i == 0 ? vec2(800., 640.) : i == 1 ? vec2(742., 176.) : i == 2 ? vec2(905., 420.) : i == 3 ? vec2(60., 700.) : i == 4 ? vec2(700., 770.) : vec2(560., 30.); float t = .5 + f * 1.3; vec2 q = mat2(cos(t), sin(t), -sin(t), cos(t)) * (s - o) / vec2(48., 34.); float r = length(q), in2 = smoothstep(1.05, .55, r); h -= 5. * in2 * (1. - .3 * r); vec2 w = q * vec2(1., .8) + vec2(0., .5); h += in2 * .95 * sin(length(w) * 46. + 4. * noise(q * 3.) + atan(w.y, w.x)); }
        float wob = (noise(vec2(p.x / 60., 7.)) - .5) * 9., line = 99.; for (int i = 0; i < 4; i++) line = min(line, abs(p.y - ${ROW(0) + 66}. - 132. * float(i) - wob - 3. * sin(p.x / 170. + float(i)))); line = max(line, 24. + e); float post = max(abs(s.x - 264. - (noise(vec2(p.y / 60., 3.)) - .5) * 7.), 22. + e); line = min(line, post);
        float gash = min(line - 2.6, k.r) + (noise(p / 2.6) - .5) * 1.1; h -= 11. * smoothstep(1.5, -4.2, gash) * (.55 + .45 * (k.r < line - 2.6 ? k.g : .8)); h += 2.8 * exp(-pow((gash - 4.) / 3., 2.)) * (.4 + noise(p / 9.)); h -= k.b * 1.15;
        b = mix(vec3(.36, .255, .155), vec3(.27, .185, .11), fbm(p / 90.)) * (.88 + .24 * grit) * (1. - .25 * smoothstep(.7, .85, noise(p / 3.4 + 90.))); b *= 1. - .20 * smoothstep(1., 12., k.b) - .18 * smoothstep(1., -3., gash); b = mix(b, vec3(.44, .34, .22), sand * .4); gloss = .30 + .30 * smoothstep(.35, .7, fbm(p / 60. + 2.)); }
      base = vec4(sqrt(clamp(b, 0., 1.)), a); rest = vec4(a > 0. ? h * smoothstep(0., .6, a) : 0., gloss, glow, a); }`);

// Light, then camera. One lamp beside the sheet; what stands up shades what lies behind it.
const LIGHT = pass(`
    uniform sampler2D baseA, restA, baseB, restB; uniform float wipe, realA, realB, night, seed, tube; uniform vec3 lamp, warm, fill; out vec4 colour;
    const vec2 O = vec2(${X - PAD}, ${Y - PAD}), SIZE = vec2(${BW}, ${BH});
    vec4 rest(vec2 p) { vec2 u = (p - O) / SIZE; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0); return p.x < wipe ? texture(restA, u) : texture(restB, u); }
    float high(vec2 p) { return rest(p).x; }
    // An old table: boards, each from its own tree, rings cut lengthwise that swerve round knots, pores, and scratches of two centuries
    vec3 table(vec2 p) { float n = floor((p.y + 270.) / 400.), y = mod(p.y + 270., 400.), x = p.x + 700. * hash(vec2(n, 3.)); vec2 q = vec2(x, p.y + 900. * n); float bend = 60. * (noise(vec2(x / 520., n * 7.)) - .5) + 26. * (noise(vec2(x / 210., p.y / 130. + n)) - .5);
      vec2 k = vec2(x - 620. - 260. * hash(vec2(n, 9.)), y - 70. - 120. * hash(vec2(n, 5.))) / vec2(150., 30.); float knot = exp(-dot(k, k)), v = (p.y + bend) / 13. + 5.5 * knot * sign(k.y) + 1.6 * noise(q / vec2(300., 40.));
      float ring = fract(v + .35 * noise(q / vec2(90., 5.))), late = smoothstep(.35, .95, ring) * smoothstep(1., .96, ring), pore = smoothstep(.72, .92, noise(q / vec2(24., 1.35))), fine = noise(q / vec2(60., 1.1));
      vec3 c = mix(vec3(.118, .070, .041), vec3(.052, .029, .018), late * .75 + .2 * (noise(q / 210.) - .5)); c *= (.78 + .44 * hash(vec2(n, 1.))) * (.88 + .24 * fine) * (1. - .42 * pore) * (1. - .55 * smoothstep(.6, 1., knot));
      float cut = noise(vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6) / vec2(260., 1.6) + 31.); c += vec3(.035, .024, .016) * smoothstep(.90, .97, cut) * smoothstep(.5, .7, noise(p / 120.)); float seam = min(y, 400. - y) + (noise(vec2(p.x / 40., n)) - .5) * 1.4; return c * mix(.12, 1., smoothstep(.8, 3.4, seam)) * (1. + .25 * smoothstep(9., 3., seam)); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y), u = (p - O) / SIZE; bool older = p.x >= wipe; vec4 b = u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1. ? vec4(0) : older ? texture(baseB, u) : texture(baseA, u), r = rest(p); float real = older ? realB : realA;
      float bareShade = 1.; vec3 pale = vec3(.785, .78, .75), dark = night > 0. ? table(p) : vec3(0);
      vec3 skin = real > .5 ? b.rgb * b.rgb : pow(b.rgb, vec3(2.2)); float a = b.a;
      float shade = 1.; if (real < .5) { float d = box(p - vec2(${X + SW / 2}, ${Y + SH / 2 + 14}), vec2(${SW / 2 - 6}, ${SH / 2 - 6}), 8.); shade = 1. - .20 * exp(-max(d, 0.) * max(d, 0.) / 900.) - .10 * exp(-max(d, 0.) / 5.); }
      if (real < .5 && (a > .99 || night == 0.)) colour = vec4(mix(pale * shade, skin, a), 1);
      else {
        float h = r.x, l = high(p - vec2(1, 0)), rr = high(p + vec2(1, 0)), t = high(p - vec2(0, 1)), d = high(p + vec2(0, 1)); vec3 N = normalize(vec3(l - rr, t - d, 2.)); if (a < .5) N = vec3(0, 0, 1);
        vec3 to = lamp - vec3(p, h), L = normalize(to); float far = length(to), slope = L.z / max(length(L.xy), .05); vec2 way = normalize(L.xy); float shut = 0., j = hash(p + seed);
        for (int i = 0; i < 30; i++) { float s = 1.2 + 1.3 * (float(i) + j) + .11 * pow(float(i) + j, 2.); shut = max(shut, (high(p + way * s) - h - slope * s) / (.7 + s * .11)); }
        float open = 1. - smoothstep(-.12, 1., shut), hollow = 0.; for (int i = 0; i < 18; i++) { float k = float(i) + j, s = 1.5 + 1.75 * k, w = k * 2.39996; hollow += max(high(p + s * vec2(cos(w), sin(w))) - h, 0.) / s; } hollow = 1. / (1. + hollow / 18. * 2.6);
        float fall = pow(1500. / far, 1.5); vec3 light = warm * fall * max(dot(N, L), 0.) * open + fill * hollow * (.7 + .3 * N.z); { float off = max(box(p - vec2(${X + SW / 2}, ${Y + SH / 2}), vec2(${SW / 2 + 36}, ${SH / 2 + 36}), 20.), 0.); light += tube * (1. - a) * vec3(.62, .80, 1.25) * 1.5 * exp(-off / 230.) * smoothstep(0., 60., off + 6.) + tube * a * vec3(.10, .12, .16) * smoothstep(40., 0., abs(off)) * .6; }
        vec3 half_ = normalize(L + vec3(0, 0, 1)); float g = r.y, n = mix(9., 90., g), shine = g * g * pow(max(dot(N, half_), 0.), n) * (n + 8.) * .012 * open; float sky = g * .035 * pow(clamp(1. - abs(N.y + .32) * 1.5, 0., 1.), 3.);
        if (real < .5) { light *= shade; bareShade = shade; } vec3 sheet = skin * light + warm * fall * shine + fill * sky * 6.; if (real < .5) sheet = skin; if (r.z > .5) sheet = skin * 1.35 + fill * .012 + warm * fall * .012 * smoothstep(900., 0., length(p - vec2(420., 120.)));
        vec3 bare = mix(pale * bareShade * mix(.52, 1., smoothstep(0., 1., open)) * mix(.6, 1., hollow), dark * light, night); colour = vec4(mix(bare, sheet, a), 1); }
      // the camera, which comes in with the dark: corners, shoulder, black that is not black, grain
      vec3 c = colour.rgb; vec2 v = (p - vec2(${W / 2}, ${H / 2})) / ${W}.; c *= 1. - night * .9 * dot(v, v); float m = max(real > .5 ? a : 0., night); vec3 film = mix(c, 1. - exp(-max(c - .6, 0.) / .4) * .4, step(.6, c)); c = mix(c, film, m);
      c = mix(c, mix(vec3(dot(c, vec3(.21, .72, .07))), c, .92) * .985 + .0035, m); c = pow(max(c, 0.), vec3(1. / 2.2)); float g = hash(floor(p / 1.6) + seed * 17.3) + hash(p + seed * 31.7) - 1.; c += g * .030 * m * (1. - .5 * c.g); colour = vec4(c, 1); }`);

const KIND = { tube: 1, typed: 2, pencil: 3, quill: 4, wax: 5, clay: 6 }, kept = new Map(), NONE = texture(gl.RGBA8, 1, 1, new Uint8Array(4));
// Each board is made when it is first needed, and kept. A flat sheet is only a picture.
function board(name) {
  if (kept.has(name)) return kept.get(name); let out;
  if (KIND[name]) { const drawn = name === "tube" ? tube() : name === "typed" ? typed() : BOARDS[name](), ink = drawn.getContext ? texture(gl.RGBA8, 0, 0, drawn) : texture(gl.RGBA16F, BW, BH, drawn, gl.RGBA, gl.FLOAT);
    const base = texture(gl.RGBA8, BW, BH), rest = texture(gl.RGBA16F, BW, BH, null, gl.RGBA, gl.HALF_FLOAT), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); [base, rest].forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    STUFF(f, BW, BH, { ink, kind: KIND[name] }); gl.deleteTexture(ink); gl.deleteFramebuffer(f); out = { base, rest, real: 1 }; }
  else out = { base: texture(gl.RGBA8, 0, 0, flat(VERSIONS[+name].list)), rest: NONE, real: 0 };
  kept.set(name, out); return out;
}
const boardOf = (i) => board(VERSIONS[i].stuff ?? String(i)); let live;
const freshly = (canvas) => { live ??= texture(gl.RGBA8, 1, 1); gl.bindTexture(gl.TEXTURE_2D, live); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); return { base: live, rest: NONE, real: 0 }; };

// The lamp of each version: where it stands, its light, and the light from everywhere else.
const DAY = { lamp: [-300, -700, 1250], warm: [1.05, 1.02, .97], fill: [.34, .35, .37], night: 0, tube: 0 };
const LAMPS = [DAY, DAY, DAY,
  { lamp: [-500, -700, 700], warm: [.10, .12, .17], fill: [.035, .045, .065], night: 1, tube: 1 },
  { lamp: [-520, -430, 640], warm: [2.0, 1.66, 1.18], fill: [.12, .12, .13], night: 1, tube: 0 },
  { lamp: [-520, -200, 600], warm: [2.1, 1.66, 1.10], fill: [.10, .11, .13], night: 1, tube: 0 },
  { lamp: [-500, 60, 560], warm: [2.2, 1.46, .76], fill: [.085, .08, .085], night: 1, tube: 0 },
  { lamp: [-420, 60, 520], warm: [2.8, 1.75, .82], fill: [.075, .07, .08], night: 1, tube: 0 },
  { lamp: [-420, 240, 480], warm: [2.7, 1.62, .74], fill: [.10, .075, .065], night: 1, tube: 0 }];
const NOON = { ...DAY, lamp: [-520, -760, 760], warm: [2.5, 2.42, 2.25], fill: [.40, .41, .44] };    // the same day, for a thing that has a body
const between = (a, b, p) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], p)]));

// ---- What lies over the sheet: the slider, the marks at the side, the pointer. ----
const m = el("marks").getContext("2d"), TRACK = 962;
function pointer(x, y, down) { m.save(); m.translate(x, y); m.scale(1.5 - .08 * down, 1.5 - .08 * down); m.beginPath(); m.moveTo(0, 0); m.lineTo(0, 27); m.lineTo(6.6, 21); m.lineTo(11.4, 31.6); m.lineTo(16, 29.6); m.lineTo(11.4, 19.4); m.lineTo(20, 19); m.closePath(); m.shadowColor = "rgb(0 0 0 / .35)"; m.shadowBlur = 8; m.shadowOffsetY = 3; m.fillStyle = "#111315"; m.fill(); m.shadowColor = "transparent"; m.lineWidth = 2; m.strokeStyle = "#fff"; m.stroke(); m.restore(); }

// What clay leaves behind.
const CRUMBS = Array.from({ length: 22 }, (_, i) => { const big = 1.6 + 8.5 * dice(i, 1) ** 3; return { x: X + 560 + 330 * dice(i, 2) * (i % 3 ? .6 : 1), y: Y + SH - 14 - 62 * dice(i, 3) ** 1.5 + (i % 6 === 0 ? 46 : 0), big, edge: Array.from({ length: 7 }, (_, k) => [k / 7 * TAU, big * (.7 + .5 * dice(i, 10 + k))]) }; });
const crumbs = (till) => CRUMBS.forEach(({ x, y, big, edge }) => { if (x > till) return; const way = (dx, dy, k) => { m.beginPath(); edge.forEach(([a, r]) => m.lineTo(x + dx + Math.cos(a) * r * k, y + dy + Math.sin(a) * r * k)); m.closePath(); m.fill(); }; m.fillStyle = "rgb(60 50 40 / .13)"; way(big * .8, big * 1.1, 1.12); m.fillStyle = "rgb(60 50 40 / .22)"; way(big * .35, big * .5, 1); m.fillStyle = "#7d6750"; way(0, 0, 1); m.fillStyle = "#b39a7c"; way(-big * .14, -big * .2, .72); m.fillStyle = "#cbb597"; way(-big * .22, -big * .34, .36); });

stage.draw(async (t) => {
  await Promise.all(['104px "Seravek"', '500 68px "Seravek"', '34px "Comic Relief"', '106px "Courier Prime"', '10px "DejaVu Sans"', 'bold 10px "DejaVu Sans"'].map((f) => document.fonts.load(f)));
  const homing = heavy(ramp(t, AT.home, AT.there)), v = t < AT.home ? pos(t) : 8 * (1 - homing), back = t >= AT.there - .15, i = Math.min(7, Math.floor(v)), p = v - i, near = Math.round(v);
  // the two boards, and the line between them
  let A, B, wipe, light;
  if (t < AT.home) { A = boardOf(i); B = p > 0 ? boardOf(i + 1) : A; wipe = X + SW + 45 - p * (SW + 90); light = between(LAMPS[i], LAMPS[i + 1], i === 2 ? soft(ramp(p, .5, .94)) : soft(p)); }
  else { A = freshly(flat(LIST, { strike: soft(ramp(t, AT.strike, AT.strike + .3)), shut: heavy(ramp(t, AT.shut, AT.shut + .4)) })); B = t < AT.plain ? board("clay") : A; wipe = t < AT.wipe ? -1 : X - 45 + (SW + 90) * heavy(ramp(t, AT.wipe, AT.plain)); light = between(LAMPS[8], NOON, soft(homing)); }
  if (t > AT.clay - .6 && t < AT.home + 1) { const s = soft(ramp(t, AT.clay - .4, AT.press)) * (1 - homing); light.lamp = [light.lamp[0] + 760 * s, light.lamp[1] - 760 * s, light.lamp[2] + 60 * s]; }
  LIGHT(null, W, H, { baseA: A.base, restA: A.rest, baseB: B.base, restB: B.rest, wipe, realA: A.real, realB: B.real, seed: Math.floor(t * stage.fps + .01), ...light });
  gl.finish(); const dot = new Uint8Array(4); gl.readPixels(1500, 500, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || dot[3] < 255) throw new Error("the picture was lost");
  // the interface
  const dark = light.night > .8, ink = dark ? "#f4eee3" : "#17191b", dusk = light.night > .25 && light.night < .97, quiet = dusk ? ink : dark ? "#b9afa2" : "#5f6468", green = dark ? "#2fce77" : GREEN;
  const put = (id, text, show = true, colour = ink) => { const e = el(id); if (e.textContent !== text) e.textContent = text; e.style.visibility = show ? "visible" : "hidden"; e.style.color = colour; return e; };
  const now = t < AT.home ? VERSIONS[near] : back ? { when: "Today, 09:13", what: t < AT.strike ? "You restored 3000 BC." : "You restored 3000 BC.\nIt changed one word.", row: t >= AT.strike ? 4 : null } : { when: VERSIONS[near].when, what: "" };
  put("file", "Shopping list", true, quiet); put("when", now.when); put("what", now.what);
  const ask = t >= AT.ask && t < AT.press + .2, down = t >= AT.press && t < AT.press + .14; put("ask", "Restore this version?", ask); const no = put("no", "No", ask), yes = put("yes", "Yes", ask, "#08150d"); no.style.boxShadow = `inset 0 0 0 2px ${quiet}`; yes.style.background = down ? "#22a55e" : "#2fce77";
  put("name", "Hitherto", t >= AT.name); put("line", "Version history for any file.", t >= AT.name);
  m.clearRect(0, 0, W, H); const x = along(v), far = reached(Math.min(t, AT.clay)), end = along(far);
  if (now.row != null) { m.fillStyle = green; m.beginPath(); m.roundRect(X - (dark ? 62 : 34), Y - PAD + ROW(now.row) - 48, 10, 96, 5); m.fill(); }
  if (wipe > X - 40 && wipe < X + SW + 40) { m.fillStyle = green; m.fillRect(Math.round(wipe) - 2, Y - 46, 4, SH + 92); }
  if (t > AT.wipe) crumbs(wipe); m.fillStyle = quiet; m.fillRect(end, TRACK - 2, NOTCH[0] - end, 4); m.fillStyle = green; m.fillRect(x, TRACK - 3, NOTCH[0] - x, 6); m.font = `400 34px ${FACE}`; m.textAlign = "center"; m.textBaseline = "alphabetic";
  NOTCH.forEach((at, k) => { if (k > far + .02 && k > 2) return; m.fillStyle = k <= v ? green : quiet; m.fillRect(at - 2, TRACK - 12, 4, 24); m.fillStyle = k === near ? ink : quiet; m.fillText(VERSIONS[k].mark, at, TRACK + 78); });
  m.fillStyle = ink; m.beginPath(); m.roundRect(Math.round(end) - 8, TRACK - 22, 8, 44, 3); m.fill();
  m.fillStyle = green; m.beginPath(); m.roundRect(x - 14, TRACK - 32, 28, 64, 9); m.fill(); m.fillStyle = dark ? "#08150d" : "#fff"; m.fillRect(x - 5, TRACK - 12, 2, 24); m.fillRect(x + 3, TRACK - 12, 2, 24);
  const goes = soft(ramp(t, AT.ask + .1, AT.press - .25)), hand = [mix(x + 7, 1590, goes), mix(TRACK + 3, 690, goes)]; pointer(...(t < AT.home ? hand : mix([1590, 690], [NOTCH[0] + 7, TRACK + 3], soft(ramp(t, AT.home, AT.there)))), down);
});
