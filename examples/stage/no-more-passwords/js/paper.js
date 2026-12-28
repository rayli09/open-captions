// Paper: torn, cut with scissors, printed in dots, each piece drawn once and then only moved.
const PINK = "#ff3f8e", YELLOW = "#ffe14a", BLACK = "#17131c", CREAM = "#f7f0df", BLUE = "#2f7bff", WHITE = "#fffdf6";
const dice = (seed) => { let s = seed * 7919 % 2147483647 + 1; return () => (s = s * 48271 % 2147483647) / 2147483647; }, sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.ceil(w), height: Math.ceil(h) });
const GRAIN = (() => { const c = sheet(700, 700), g = c.getContext("2d"), d = g.createImageData(700, 700), r = dice(5); for (let i = 0; i < 490000; i++) { const v = 236 + r() * 19; d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < .5 ? "0,0,0,.05" : "255,255,255,.35"})`; g.lineWidth = .6 + r() * 1.6; g.beginPath(); let x = r() * 700, y = r() * 700; g.moveTo(x, y); for (let k = 0; k < 4; k++) g.lineTo(x += r() * 160 - 80, y += r() * 160 - 80); g.stroke(); } return c; })();
function torn(g, x, y, w, h, r, rough) { // an edge that was pulled apart by hand
  const pts = [], side = (ax, ay, bx, by) => { const len = Math.hypot(bx - ax, by - ay), n = Math.max(4, Math.round(len / 13)), nx = (by - ay) / len, ny = -(bx - ax) / len; let d = 0; for (let i = 0; i < n; i++) { d = d * .72 + (r() - .5) * rough; pts.push([ax + (bx - ax) * i / n + nx * d, ay + (by - ay) * i / n + ny * d]); } };
  side(x, y, x + w, y); side(x + w, y, x + w, y + h); side(x + w, y + h, x, y + h); side(x, y + h, x, y); g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath();
}
function piece(w, h, color, { seed = 1, rough = 16, fringe = 9, cut = 0, print, shade = 1 } = {}) { // a piece of paper, w by h, with room for its shadow around it
  const pad = 60, c = sheet((w + pad * 2) * ALL, (h + pad * 2) * ALL), g = c.getContext("2d"), r = dice(seed); g.scale(ALL, ALL); g.translate(pad, pad);
  const shadow = (on) => { g.shadowColor = on ? `rgba(20,8,24,${.42 * shade})` : "transparent"; g.shadowBlur = on ? 22 * ALL : 0; g.shadowOffsetX = on ? 7 * ALL : 0; g.shadowOffsetY = on ? 12 * ALL : 0; }, corners = Array.from({ length: 8 }, () => (r() - .5) * cut);
  const quad = () => { g.beginPath(); g.moveTo(corners[0], corners[1]); g.lineTo(w + corners[2], corners[3]); g.lineTo(w + corners[4], h + corners[5]); g.lineTo(corners[6], h + corners[7]); g.closePath(); };
  if (cut) { shadow(1); g.fillStyle = color; quad(); g.fill(); shadow(0); g.save(); quad(); g.clip(); }
  else { shadow(1); g.fillStyle = "#fffaf0"; torn(g, -fringe, -fringe, w + fringe * 2, h + fringe * 2, r, rough * 1.3); g.fill(); shadow(0); g.save(); torn(g, 0, 0, w, h, r, rough); g.fillStyle = color; g.fill(); g.clip(); }
  if (print) print(g, w, h, r); g.globalCompositeOperation = "multiply"; g.fillStyle = g.createPattern(GRAIN, "repeat"); g.fillRect(-20, -20, w + 40, h + 40); g.restore(); return Object.assign(c, { w, h, pad });
}
function dots(g, w, h, size, color, dark) { // dark(x, y) from 0 to 1 says how big the dots are
  g.fillStyle = color; g.beginPath(); const s = Math.SQRT1_2 * size; for (let i = -Math.ceil(h / size) * 1.5 | 0; i < (w + h) / size * 1.5; i++) for (let j = -Math.ceil(w / size) * 1.5 | 0; j < (w + h) / size * 1.5; j++) { const x = (i - j) * s, y = (i + j) * s; if (x < -size || y < -size || x > w + size || y > h + size) continue; const q = clamp(dark(x, y)); if (q > .03) { g.moveTo(x, y); g.arc(x, y, Math.sqrt(q) * size * .74, 0, 7); } } g.fill();
}
function photo(w, h, draw, color, size = 9) { // a picture as a newspaper prints it. draw() paints it in greys
  const c = sheet(w / 3, h / 3), q = c.getContext("2d", { willReadFrequently: true }); q.scale(1 / 3, 1 / 3); q.fillStyle = "#fff"; q.fillRect(0, 0, w, h); draw(q, w, h); const d = q.getImageData(0, 0, c.width, c.height).data;
  return (g) => dots(g, w, h, size, color, (x, y) => { const i = (Math.min(c.height - 1, Math.max(0, y / 3 | 0)) * c.width + Math.min(c.width - 1, Math.max(0, x / 3 | 0))) * 4; return x < 0 || y < 0 ? 0 : 1.02 - d[i] / 255; });
}
const type = (g, text, x, y, size, face, color, align = "left") => { g.font = `${size}px ${face}`; g.textAlign = align; g.fillStyle = color; g.fillText(text, x, y); };
function fill(g, text, x, y, w, h, face, color) { // letters as big as the paper allows, stretched to its edges
  g.save(); g.font = `200px ${face}`; g.textAlign = "left"; const m = g.measureText(text), a = m.actualBoundingBoxAscent, tall = a + m.actualBoundingBoxDescent, wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; g.translate(x, y); g.scale(w / wide, h / tall); g.fillStyle = color; g.fillText(text, m.actualBoundingBoxLeft, a); g.restore();
}
const FACES = ["alfa", "bowlby", "abril", "bungee", "chango", "fraktur", "rozha", "rubik", "anton", "type"], CUTS = [[YELLOW, BLACK], [BLACK, WHITE], [PINK, WHITE], [WHITE, BLACK], [WHITE, PINK], [BLACK, YELLOW], [BLUE, WHITE], [CREAM, BLACK]];
function letter(ch, seed, high = 190) { // cut out of a magazine
  const r = dice(seed + 3), face = FACES[Math.floor(r() * 9.99)], [bg, ink] = CUTS[Math.floor(r() * 7.99)], h = high * (.92 + r() * .2), w = h * (/[il1!I]/.test(ch) ? .52 : .78) * (.95 + r() * .15);
  return piece(w, h, bg, { seed, cut: h * .13, shade: .8, print: (g) => fill(g, ch, w * .17, h * .14, w * .66, h * (/[a-z]/.test(ch) ? .7 : .72), face, ink) });
}
// ---- the pictures, in greys, for photo()
function cat(q, w, h) {
  const u = w / 600; q.save(); q.scale(u, u); const H = h / u, e = (x, y, a, b, f, r = 0) => { q.fillStyle = f; q.beginPath(); q.ellipse(x, y, a, b, r, 0, 7); q.fill(); }; q.fillStyle = "#e9e9e9"; q.fillRect(0, 0, 600, H); const soft = (x, y, r, a, b) => { const v = q.createRadialGradient(x, y - r * .3, r * .1, x, y, r); v.addColorStop(0, a); v.addColorStop(1, b); return v; };
  e(300, H + 40, 250, 250, soft(300, H - 60, 260, "#a5a5a5", "#4a4a4a")); for (const s of [-1, 1]) { q.fillStyle = "#565656"; q.beginPath(); q.moveTo(300 + s * 60, 170); q.lineTo(300 + s * 205, 40); q.lineTo(300 + s * 222, 270); q.fill(); q.fillStyle = "#c9c9c9"; q.beginPath(); q.moveTo(300 + s * 110, 170); q.lineTo(300 + s * 185, 90); q.lineTo(300 + s * 195, 220); q.fill(); }
  e(300, 300, 222, 190, soft(300, 290, 230, "#b9b9b9", "#5b5b5b")); q.lineCap = "round"; q.strokeStyle = "#333"; q.lineWidth = 17; for (const x of [-46, 0, 46]) { q.beginPath(); q.moveTo(300 + x, 128); q.lineTo(300 + x * .8, 190); q.stroke(); } for (const s of [-1, 1]) for (const y of [300, 345]) { q.beginPath(); q.moveTo(300 + s * 212, y); q.lineTo(300 + s * 158, y + 8); q.stroke(); }
  for (const s of [-1, 1]) { e(300 + s * 88, 290, 58, 50, "#fff"); e(300 + s * 80, 300, 19, 40, "#000"); q.fillStyle = "#4d4d4d"; q.beginPath(); q.moveTo(300 + s * 20, 292); q.lineTo(300 + s * 158, 262); q.lineTo(300 + s * 158, 222); q.lineTo(300 + s * 20, 222); q.fill(); q.strokeStyle = "#111"; q.lineWidth = 11; q.beginPath(); q.moveTo(300 + s * 28, 294); q.lineTo(300 + s * 152, 266); q.stroke(); }
  e(255, 395, 58, 44, "#efefef"); e(345, 395, 58, 44, "#efefef"); q.fillStyle = "#111"; q.beginPath(); q.moveTo(272, 356); q.lineTo(328, 356); q.lineTo(300, 385); q.fill(); q.strokeStyle = "#111"; q.lineWidth = 9; q.beginPath(); q.moveTo(300, 384); q.lineTo(300, 408); q.moveTo(248, 436); q.quadraticCurveTo(300, 392, 352, 436); q.stroke(); q.lineWidth = 5; for (const s of [-1, 1]) for (const y of [-14, 12, 38]) { q.beginPath(); q.moveTo(300 + s * 100, 392 + y * .5); q.lineTo(300 + s * 270, 380 + y * 1.7); q.stroke(); } q.restore();
}
function lights(q, w, h) { q.fillStyle = "#eee"; q.fillRect(0, 0, w, h); const x = w / 2; q.fillStyle = "#222"; q.fillRect(x - 18, h * .8, 36, h * .2); q.beginPath(); q.roundRect(x - w * .3, h * .04, w * .6, h * .8, 50); q.fill(); ["#fff", "#666", "#555"].forEach((c, i) => { const y = h * (.18 + i * .26), v = q.createRadialGradient(x - 20, y - 20, 5, x, y, w * .2); v.addColorStop(0, i ? "#999" : "#fff"); v.addColorStop(1, i ? "#444" : "#bbb"); q.fillStyle = v; q.beginPath(); q.arc(x, y, w * .185, 0, 7); q.fill(); }); }
function fist(q, w, h) { // raised, seen from the front
  const u = w / 400; q.save(); q.scale(u, u); const H = h / u, b = (x, y, a, c, r, f0, f1) => { const v = q.createLinearGradient(x, y, x + a, y + c * .4); v.addColorStop(0, f0); v.addColorStop(1, f1); q.fillStyle = v; q.beginPath(); q.roundRect(x, y, a, c, r); q.fill(); q.strokeStyle = "#111"; q.lineWidth = 7; q.stroke(); };
  q.fillStyle = "#fff"; q.fillRect(0, 0, 400, H); b(105, 300, 190, H, 20, "#ddd", "#777"); b(70, 130, 262, 235, 60, "#e6e6e6", "#8a8a8a"); [0, 1, 2, 3].forEach((i) => b(66 + i * 68, 52 + [14, 0, 6, 26][i], 64, 160, 30, "#f4f4f4", "#909090")); b(58, 205, 205, 74, 37, "#f6f6f6", "#9a9a9a"); q.restore();
}
