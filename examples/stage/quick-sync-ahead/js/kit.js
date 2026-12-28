// ---------------------------------------------------------------- numbers and shapes

// Both shapes: CY is the height a close look is centred on, w_(wide, tall) a value for each.
const W = stage.width, H = stage.height, TALL = H > W, CX = W / 2, CY = TALL ? 880 : 540, w_ = (a, b) => TALL ? b : a, TAU = Math.PI * 2, B = 60 / 150;   // one beat of the drive, in seconds
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, back = (p) => { p = clamp(p) - 1; return 1 + 2.6 * p ** 3 + 1.6 * p ** 2; };
const rand = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const INK = "#16181d", RED = "#d9291c", YELLOW = "#ffc814", BLUE = "#0a5bb5", WHITE = "#fffdf6";
const canvas = document.getElementById("film"); canvas.width = W; canvas.height = H; const g = canvas.getContext("2d");
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), blend = (a, b, p) => { const x = hex(a), y = hex(b); return "#" + x.map((v, i) => Math.round(mix(v, y[i], clamp(p))).toString(16).padStart(2, "0")).join(""); };

const fill = (c) => { g.fillStyle = c; g.fill(); }, line = (c, w) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
const box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, block = (x, y, w, h, c, r = 0) => { box(x, y, w, h, r); fill(c); };
const dot = (x, y, r, c) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (c) fill(c); }, oval = (x, y, a, b, c, turn = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), turn, 0, TAU); if (c) fill(c); };
const path = (points, c, close = true) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); if (close) g.closePath(); if (c) fill(c); };
const stroke = (points, c, w) => { g.lineCap = g.lineJoin = "round"; path(points, null, false); line(c, w); };
const within = (draw) => { g.save(); draw(); g.restore(); }, moved = (x, y, k, draw, turn = 0) => within(() => { g.translate(x, y); if (turn) g.rotate(turn); g.scale(k, k); draw(); });
const shade = (draw, a = .25, blur = 30, dy = 14) => within(() => { const m = Math.abs(g.getTransform().d); g.shadowColor = `rgba(15,20,30,${a})`; g.shadowBlur = blur * m; g.shadowOffsetY = dy * m; draw(); });
const slope = (x0, y0, x1, y1, ...c) => { const s = g.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => s.addColorStop(i / (c.length - 1), v)); return s; };
const set = (size, w, tight) => { g.font = `${w} ${size}px Overpass`; g.letterSpacing = `${tight * size}px`; };
const wide = (text, size, w = 700, tight = -.01) => { set(size, w, tight); const l = g.measureText(text).width; g.letterSpacing = "0px"; return l; };
function say(text, x, y, size, { c = INK, w = 700, align = "left", tight = -.01, most = 1e9 } = {}) { const l = wide(text, size, w, tight); if (l > most) size *= most / l; set(size, w, tight); g.textAlign = align; g.fillStyle = c; g.fillText(text, x, y); g.letterSpacing = "0px"; g.textAlign = "left"; return Math.min(l, most); }
