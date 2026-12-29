// ---------------------------------------------------------------- the picture, pixel drawings, words that always fit, and the to-do line that is there in every game
const X = innerWidth, Y = innerHeight, TALL = Y > X, C = X / 2, M = Y / 2, FPS = 30, BEAT = 60 / 160, film = document.getElementById("film"); film.width = X; film.height = Y;
let G = film.getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p, R = Math.round, TAU = Math.PI * 2;
const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = (wide, tall) => (TALL ? tall : wide);
const PIC = {}, load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
const fill = (c, w = X, h = Y) => { G.fillStyle = c; G.fillRect(0, 0, w, h); };
const rect = (x, y, w, h, c) => { G.fillStyle = c; G.fillRect(x, y, w, h); };
const slab = (x, y, w, h, r, c) => { G.fillStyle = c; G.beginPath(); G.roundRect(x, y, w, h, r); G.fill(); };
const disc = (x, y, r, c) => { G.fillStyle = c; G.beginPath(); G.arc(x, y, Math.max(0, r), 0, TAU); G.fill(); };
const down = (stops, y0 = 0, y1 = Y) => { const g = G.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; };
// ---- words. `fit` makes them smaller when they are longer than `wide`
const FACES = { arcade: "400 1px Arcade", pixel: "700 1px Pixel", term: "400 1px Term", stone: "700 1px Stone", neon: "900 1px Neon", soft: "700 1px Soft", app: "700 1px App" };
const type = (face, size, spacing = 0) => { spacing ||= face === "arcade" ? 0 : .004; G.font = FACES[face].replace("1px", size + "px"); G.letterSpacing = spacing * size + "px"; };
const wideOf = (t, face, size, spacing = 0) => { type(face, size, spacing); return G.measureText(t).width; };
const fit = (rows, face, size, wide, { spacing = 0, step = 0 } = {}) => { const w = Math.max(...[rows].flat().map((t) => wideOf(t, face, size, spacing))); let f = w > wide ? size * wide / w : size; if (step) f = Math.max(step, Math.floor(f / step) * step); type(face, f, spacing); return f; };
// one line; `edge` a line round the letters, [colour, thickness]. y is the lower edge of the letters
function put(t, x, y, face, size, c, { align = "center", wide = 1e9, spacing = 0, edge, drop } = {}) {
  size = fit(t, face, size, wide, { spacing }); G.textAlign = align; G.textBaseline = "alphabetic"; G.lineJoin = "round";
  if (drop) { G.fillStyle = drop[0]; if (edge) { G.strokeStyle = drop[0]; G.lineWidth = edge[1] * 2; G.strokeText(t, x, y + drop[1]); } G.fillText(t, x, y + drop[1]); }
  if (edge) { G.strokeStyle = edge[0]; G.lineWidth = edge[1] * 2; G.strokeText(t, x, y); } G.fillStyle = c; G.fillText(t, x, y); return size;
}
const split = (t) => { const w = t.split(" "); if (w.length < 2) return [t]; return w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map((q) => q.length)) - Math.max(...b.map((q) => q.length)))[0]; };
// ---- pixel games: everything is drawn `u` times as large, and everything stands on whole pixels
const pixels = (u, draw) => { G.save(); G.scale(u, u); G.imageSmoothingEnabled = false; draw(Math.ceil(X / u), Math.ceil(Y / u)); G.restore(); };
// a pixel drawing made from round shapes: each pixel is there or not, in one of the drawing's own colours, with a dark line round it
const SPRITES = {};
function sprite(name, w, h, colours, draw, edge = "#1a1226") {
  if (SPRITES[name]) return SPRITES[name];
  const c = new OffscreenCanvas(w + 2, h + 2), g = c.getContext("2d", { willReadFrequently: true }), keep = G; G = g; g.translate(1, 1); draw(g); G = keep;
  const im = g.getImageData(0, 0, w + 2, h + 2), d = im.data, rgb = colours.map((q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16))), W = w + 2, on = new Uint8Array(d.length / 4);
  for (let i = 0; i < on.length; i++) { on[i] = d[i * 4 + 3] > 120; if (!on[i]) { d[i * 4 + 3] = 0; continue; } let best = 1e9, q; for (const p of rgb) { const e = (p[0] - d[i * 4]) ** 2 + (p[1] - d[i * 4 + 1]) ** 2 + (p[2] - d[i * 4 + 2]) ** 2; if (e < best) { best = e; q = p; } } d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; }
  if (edge) { const e = [1, 3, 5].map((i) => parseInt(edge.slice(i, i + 2), 16)); for (let i = 0; i < on.length; i++) { const x = i % W; if (!on[i] && ((x && on[i - 1]) || (x < W - 1 && on[i + 1]) || on[i - W] || on[i + W])) { d[i * 4] = e[0]; d[i * 4 + 1] = e[1]; d[i * 4 + 2] = e[2]; d[i * 4 + 3] = 255; } } }
  g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(im, 0, 0); return SPRITES[name] = c;
}
const stamp = (s, x, y, { flip, size = 1, alpha = 1 } = {}) => { G.save(); G.globalAlpha *= alpha; G.translate(R(x), R(y)); if (flip) G.scale(-1, 1); G.scale(size, size); G.drawImage(s, -Math.floor(s.width / 2), -s.height); G.restore(); };   // x: its middle, y: its feet
// ---- Dave, from the side, the front and behind; `leg`: 0 stands, 1 and 2 run, 3 jumps
const HAIR = "#5a3420", SKIN = "#f2bd94", SHIRT = "#f7f7ff", TIE = "#e0252f", NAVY = "#2e3a78", SHOE = "#2a1a1a", PINK = "#e29a78";
const person = (name, view, leg, { hair = HAIR, shirt = SHIRT, tie = TIE, legs = NAVY, skin = SKIN } = {}) => sprite(`${name}${view}${leg}`, 22, 30, [hair, skin, shirt, tie, legs, SHOE, "#1a1226", "#c9cbe6", PINK], (g) => {
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, bob = leg === 1 || leg === 2 ? 1 : 0;
  if (view === "side") {
    if (leg === 1) { box(5, 23, 4, 3, legs); box(3, 24, 3, 3, SHOE); box(12, 22, 5, 3, legs); box(15, 23, 3, 5, legs); box(15, 27, 5, 2, SHOE); }
    else if (leg === 2) { box(9, 22, 4, 6, legs); box(9, 27, 5, 2, SHOE); box(6, 23, 4, 3, legs); box(4, 24, 3, 3, SHOE); }
    else if (leg === 3) { box(12, 21, 6, 4, legs); box(16, 23, 4, 3, SHOE); box(4, 23, 6, 3, legs); box(2, 23, 3, 4, SHOE); }
    else { box(8, 22, 6, 6, legs); box(8, 27, 7, 2, SHOE); }
    box(7, 13, 8, 10, shirt); box(13, 14, 2, 1, tie); leg ? box(2, 14, 11, 2, tie) : box(13, 14, 2, 7, tie); leg === 3 ? (box(12, 9, 3, 6, shirt), box(13, 7, 3, 3, skin)) : leg === 1 ? (box(9, 15, 7, 3, "#c9cbe6"), box(16, 14, 3, 3, skin)) : leg === 2 ? (box(5, 15, 6, 3, "#c9cbe6"), box(3, 16, 3, 3, skin)) : (box(9, 15, 3, 6, "#c9cbe6"), box(9, 20, 3, 3, skin));
    box(6, 3 - bob, 11, 10, skin); box(5, 1 - bob, 11, 4, hair); box(5, 2 - bob, 4, 8, hair); box(14, 2 - bob, 3, 2, hair); box(14, 6 - bob, 2, 3, "#1a1226"); box(17, 8 - bob, 1, 2, skin); box(9, 7 - bob, 2, 3, PINK);
  } else {
    const a = leg === 1 ? 2 : 0, b = leg === 2 ? 2 : 0; box(6, 22, 4, 6 - a, legs); box(12, 22, 4, 6 - b, legs); box(5, 27 - a, 5, 2, SHOE); box(12, 27 - b, 5, 2, SHOE);
    box(6, 13, 10, 10, shirt); box(3, 14, 3, 7, view === "back" && shirt !== SHIRT ? shirt : "#c9cbe6"); box(16, 14, 3, 7, view === "back" && shirt !== SHIRT ? shirt : "#c9cbe6"); box(3, 20, 3, 3, skin); box(16, 20, 3, 3, skin); if (view === "front") box(10, 13, 2, 8, tie);
    box(5, 2, 12, 11, skin); if (view === "front") { box(5, 1, 12, 4, hair); box(4, 2, 2, 5, hair); box(16, 2, 2, 5, hair); box(8, 7, 2, 3, "#1a1226"); box(12, 7, 2, 3, "#1a1226"); box(9, 11, 4, 1, PINK); } else { box(5, 1, 12, 10, hair); box(4, 3, 14, 5, hair); }
  }
});
const cup = () => sprite("cup", 30, 26, ["#ffffff", "#d5d3ea", "#7a4526", "#a7643a"], (g) => { g.fillStyle = "#d5d3ea"; g.beginPath(); g.roundRect(20, 8, 9, 11, 5); g.fill(); g.globalCompositeOperation = "destination-out"; g.fillRect(21, 11, 5, 5); g.globalCompositeOperation = "source-over"; g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(2, 3, 20, 22, [1, 1, 6, 6]); g.fill(); g.fillStyle = "#d5d3ea"; g.fillRect(17, 6, 4, 14); g.fillStyle = "#7a4526"; g.fillRect(4, 3, 16, 3); g.fillStyle = "#a7643a"; g.fillRect(6, 3, 6, 1); });
const heart = (c = "#ff3d5a") => sprite("heart" + c, 15, 13, [c, "#ffffff"], (g) => { g.fillStyle = c; ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000"].forEach((r, y) => [...r].forEach((v, x) => v === "1" && g.fillRect(x * 2 - .5, y * 2 - .5, 2, 2))); g.fillStyle = "#ffffff"; g.fillRect(3, 3, 2, 2); });
// ---- the line from the to-do list, the same in every game. `s`: beats, `n`: how long the game lasts, `ok`: ticked at the end or not
function todo(text, s, n, { ok = true, at = n - .75 } = {}) {
  G.save(); G.setTransform(1, 0, 0, 1, 0, 0); const size = pick(40, 50), h = size * 1.85, k = back((s + .15) / .4), max = X - pick(700, 150); const f = Math.min(size, size * (max - h - 40) / wideOf(text, "app", size)), w = wideOf(text, "app", f) + h + size * .8, x = pick(44, C - w / 2), y = pick(40, 150) - (1 - k) * 160, tick = back((s - at) / .35), hit = s > at;
  G.shadowColor = "#0005"; G.shadowBlur = 24; G.shadowOffsetY = 8; slab(x, y, w, h, h * .32, "#fff"); G.shadowColor = "transparent"; const b = size * .95, bx = x + h * .26, by = y + (h - b) / 2, z = hit ? mix(1.5, 1, tick) : 1;
  G.save(); G.translate(bx + b / 2, by + b / 2); G.scale(z, z); if (hit) { slab(-b / 2, -b / 2, b, b, b * .26, ok ? DONE : FAIL); G.strokeStyle = "#fff"; G.lineWidth = b * .15; G.lineCap = G.lineJoin = "round"; G.beginPath(); if (ok) { G.moveTo(-b * .22, 0); G.lineTo(-b * .05, b * .18); G.lineTo(b * .25, -b * .18); } else { G.moveTo(-b * .2, -b * .2); G.lineTo(b * .2, b * .2); G.moveTo(b * .2, -b * .2); G.lineTo(-b * .2, b * .2); } G.stroke(); } else { G.strokeStyle = "#b9b4cc"; G.lineWidth = b * .1; G.beginPath(); G.roundRect(-b / 2 + 2, -b / 2 + 2, b - 4, b - 4, b * .26); G.stroke(); } G.restore();
  put(text, bx + b + size * .42, y + h * .5 + f * .35, "app", f, INK, { align: "left", spacing: -.01 }); G.restore();
}
