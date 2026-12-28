// ---------------------------------------------------------------- numbers and shapes

const W = 1920, H = 1080, CX = 960, CY = 540, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, swift = (p) => { p = clamp(p); return p < .5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2; }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, back = (p) => { p = clamp(p) - 1; return 1 + 2.6 * p ** 3 + 1.6 * p ** 2; };
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#15181d", PAPER = "#ffffff", GROUND = "#d5dfe1", YELLOW = "#ffcf26", GREY = "#7d868d";
const canvas = document.getElementById("film"), g = canvas.getContext("2d");
const B = 60 / 151;   // one beat, in seconds: every time in this film is a number of beats

const fill = (c) => { g.fillStyle = c; g.fill(); }, line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, block = (x, y, w, h, c, r = 0) => { box(x, y, w, h, r); fill(c); }, dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (c) fill(c); }, oval = (x, y, a, b, c, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), turn, 0, TAU); if (c) fill(c); };
const path = (points, c, close = true) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (c) fill(c); };
const stroke = (points, c, w) => { g.lineCap = g.lineJoin = "round"; path(points, null, false); line(c, w); };
const within = (draw) => { g.save(); draw(); g.restore(); }, moved = (x, y, k, draw, turn = 0) => within(() => { g.translate(x, y); if (turn) g.rotate(turn); g.scale(k, k); draw(); });
const shade = (draw, a = .18, blur = 40, dy = 18) => within(() => { const m = g.getTransform().a; g.shadowColor = `rgba(20,30,40,${a})`; g.shadowBlur = blur * m; g.shadowOffsetY = dy * m; draw(); });
function say(text, x, y, size, { c = INK, w = 600, align = "left", tight = -.015 } = {}) { g.font = `${w} ${size}px Gabarito`; g.letterSpacing = `${tight * size}px`; g.textAlign = align; g.fillStyle = c; g.fillText(text, x, y); const l = g.measureText(text).width; g.letterSpacing = "0px"; g.textAlign = "left"; return l; }
const wide = (text, size, w = 600, tight = -.015) => { g.font = `${w} ${size}px Gabarito`; g.letterSpacing = `${tight * size}px`; const l = g.measureText(text).width; g.letterSpacing = "0px"; return l; };

// ---------------------------------------------------------------- people, an inch high

const SHIRTS = ["#ef5b4c", "#2f6fed", "#1fa971", "#f2a71b", "#8a55d7", "#e8649a", "#26a6b5", "#50586b"], SKIN = ["#f4c9a5", "#c98d62", "#8a5a3c", "#efb98f", "#5d3b28"], HAIR = ["#2a1c17", "#6b3d1f", "#d9a441", "#1b1b22", "#b8b8bd"];
// feet at (x, y), h high. mood: 0 calm, 1 furious, 2 glad. walk: how far through its steps
function person(x, y, h, id, mood = 0, b = 0, walk = null) {
  const s = h / 50, r = rand(id), skin = mood === 1 ? "#e8604a" : SKIN[Math.floor(r * 5)], shirt = SHIRTS[Math.floor(rand(id + 31) * 8)], hair = HAIR[Math.floor(rand(id + 77) * 5)], hop = mood === 2 ? Math.abs(Math.sin(b * Math.PI / 2 + r * 3)) * 6 : 0, tap = mood === 1 ? Math.max(0, Math.sin(b * TAU * 2 + r * 6)) * 3 : 0, st = walk === null ? 0 : Math.sin(walk * TAU) * 6;
  within(() => {
    g.translate(x, y - hop * s); g.scale(s, s); if (mood === 1) g.rotate(Math.sin(b * TAU * 2 + r * 9) * .035);
    g.lineCap = "round"; stroke([[-4, -16], [-4 - st, -1]], "#2b303b", 5.5); stroke([[4, -16], [4 + st, -1 - tap]], "#2b303b", 5.5);
    block(-9, -34, 18, 21, shirt, 7);
    if (mood === 2) { stroke([[-8, -30], [-15, -41]], shirt, 5); stroke([[8, -30], [15, -41]], shirt, 5); } else if (mood === 1) { stroke([[-8, -30], [-13, -23], [-7, -20]], shirt, 4.5); stroke([[8, -30], [13, -23], [7, -20]], shirt, 4.5); } else { stroke([[-9, -30], [-10 + st * .5, -19]], shirt, 4.5); stroke([[9, -30], [10 - st * .5, -19]], shirt, 4.5); }
    dot(0, -42, 8.6, skin); g.beginPath(); g.arc(0, -43.5, 8.9, Math.PI * 1.02, Math.PI * 1.98); fill(hair); if (r > .55) { block(-9, -45, 3.5, 11, hair, 1.7); block(5.5, -45, 3.5, 11, hair, 1.7); }
    dot(-3, -41, 1.1, INK); dot(3, -41, 1.1, INK);
    if (mood === 1) { stroke([[-5.4, -44.6], [-1.6, -43]], INK, 1.3); stroke([[5.4, -44.6], [1.6, -43]], INK, 1.3); stroke([[-2.6, -36.4], [0, -37.6], [2.6, -36.4]], INK, 1.3); } else { g.beginPath(); g.arc(0, -39, mood === 2 ? 3.4 : 2.2, .25, Math.PI - .25); line(INK, 1.3); }
  });
}

// ---------------------------------------------------------------- the pointer

function pointer(x, y, hand, press = 0, k = 1) {
  moved(x, y, 2.5 * k * (1 - .13 * press), () => shade(() => {
    g.lineJoin = "round"; g.beginPath();
    if (hand) { const p = new Path2D("M-3 0C-3-3.4 2.4-3.4 2.4 0V10.5C3-1 8 7 7.6 11.4C8.4 8.4 12.6 8.8 12.4 12.6C13.4 10.6 17 11.2 16.8 14.6V21C16.8 27 13.6 30.6 8 30.6H4.6C1.4 30.6-.6 29.4-2.6 26.6L-9.6 17.2C-11.4 14.6-8.2 11.8-5.8 13.8L-3 16.4Z"); g.translate(0, 2); g.fillStyle = "#fff"; g.fill(p); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(p); }
    else { path([[0, 0], [0, 25], [6, 19.6], [10, 28.6], [14.4, 26.6], [10.4, 17.8], [18.4, 17.4]], INK); line("#fff", 2.4); path([[0, 0], [0, 25], [6, 19.6], [10, 28.6], [14.4, 26.6], [10.4, 17.8], [18.4, 17.4]], INK); }
  }, .35, 6, 3));
}
