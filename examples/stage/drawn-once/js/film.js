// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, into = (p, k = 3) => clamp(p) ** k;
const spring = (s, stiff = 16, damp = 11) => s <= 0 ? 0 : 1 - Math.exp(-damp * s) * (Math.cos(stiff * s) + damp / stiff * Math.sin(stiff * s));
const GREEN = "#00a84f", DEEP = "#06402a", LINE = "#25d982", INK = "#101412", PAPER = "#fdfdfc";
// The button: this wide in the photographs, and in most of the film.
const BW = 492, CX = 960, CY = 540;

// ---------------------------------------------------------------- the clock

// 120 beats a minute, so a beat is half a second. Every scene starts on one.
const LIGHT = 2, THIN = 3, CLOSE = 4, FILL = 6, HUE = 8, BIG = 8.95, CHIP = 10, SEND = 11.75, CARDS = 13.75, PULL = 15.3, SHOTS = 17.03, ASK = 19.03, BLACK = 21.1, WORDS = 22, SIGN = 23, SHUT = 25, SAY = 25.5, DARK = 28.45;
const PLACES = ["lift", "doorbell", "arcade", "crossing", "oven", "keyboard", "rocket", "roof"], LOOK = .2;
const TYPED = "make every version of this button", KEYS = [10.42, 11.9], ASKED = "Now say it in every language", ASKING = [19.95, 20.8], TAPS = [6.12, 13.0, 21.0];
const TONGUES = [["Los", "de", 1.05], ["Vai", "it", 1.1], ["行こう", "ja", .72], ["Allez", "fr", .92], ["يلا", "ar", 1.25], ["Vamos", "es", .7], ["가자", "ko", .95], ["Πάμε", "el", 1], ["चलो", "hi", 1.2], ["走吧", "zh", 1.1]];

const canvas = document.getElementById("film"), main = canvas.getContext("2d"); let g = main;
const layer = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const pictures = {}; const load = async (n) => { const im = new Image(); im.src = `assets/pictures/${n}.jpg`; await im.decode(); pictures[n] = im; };

// ---------------------------------------------------------------- the button

function pill(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.roundRect(x - w / 2, y - h / 2, w, h, r); }
// "Go" as a path, its middle at x, y
function go(x, y, size, { add = false } = {}) {
  if (!add) g.beginPath(); const ox = x - GO.wide * size / 2, oy = y + .352 * size, X = (v) => ox + v * size, Y = (v) => oy + v * size;
  for (const [k, ...p] of GO.path) { if (k === "M") g.moveTo(X(p[0]), Y(p[1])); else if (k === "L") g.lineTo(X(p[0]), Y(p[1])); else if (k === "Q") g.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])); else if (k === "C") g.bezierCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3]), X(p[4]), Y(p[5])); else g.closePath(); }
}
const nodes = (x, y, size) => GO.path.filter((c) => c[0] !== "Z").filter((c, i) => i % 5 === 0).map((c) => [x - GO.wide * size / 2 + c.at(-2) * size, y + .352 * size + c.at(-1) * size]);
function button(x, y, w, { fill = GREEN, ink = "#fff", say = "Go", shade = 0, r = .13, turn = 0 } = {}) {
  g.save(); g.translate(x, y); g.rotate(turn); if (shade) { g.shadowColor = `rgba(0,0,0,${.42 * shade})`; g.shadowBlur = 46 * shade; g.shadowOffsetY = 26 * shade; } g.fillStyle = fill; pill(0, 0, w, w / 2, r * w); g.fill(); g.shadowColor = "transparent"; g.fillStyle = ink;
  if (say === "Go") { go(0, 0, .34 * w); g.fill(); } else { g.font = `800 ${.24 * w}px Figtree`; g.textAlign = "center"; g.letterSpacing = `${-.004 * w}px`; g.fillText(say, 0, .085 * w); } g.restore();
}
function cursor(x, y, { size = 1, press = 0, dark = true } = {}) {
  g.save(); g.translate(x, y); g.scale(size * (1 - .16 * press), size * (1 - .16 * press)); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 12; g.shadowOffsetY = 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(66, 24); g.lineTo(37, 37); g.lineTo(24, 66); g.closePath(); g.lineJoin = "round"; g.lineWidth = 9; g.strokeStyle = dark ? "#0b0d0c" : "#fff"; g.stroke(); g.shadowColor = "transparent"; g.fillStyle = "#fff"; g.fill(); g.restore();
}
const press = (t) => TAPS.reduce((m, k) => Math.max(m, t < k - .10 || t > k + .16 ? 0 : t < k ? (t - k + .10) / .10 : 1 - (t - k) / .16), 0);
function frame(x, y, w, h, { ink = LINE, size = 13, alpha = 1, inside } = {}) { g.save(); g.globalAlpha *= alpha; if (inside) { g.fillStyle = inside; g.fillRect(x - w / 2, y - h / 2, w, h); } g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(x - w / 2, y - h / 2, w, h); g.fillStyle = "#fff"; for (const a of [-1, 1]) for (const b of [-1, 1]) { g.beginPath(); g.rect(x + a * w / 2 - size / 2, y + b * h / 2 - size / 2, size, size); g.fill(); g.stroke(); } g.restore(); }
const dot = (x, y, r, ink = "#fff", back) => { if (r <= 0) return; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = back ?? ink; g.fill(); if (back) { g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke(); } };
const label = (text, x, y, size, { ink = INK, weight = 500, align = "left", font = "Figtree", alpha = 1, tight = 0 } = {}) => { g.save(); g.globalAlpha *= clamp(alpha); g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${tight * size}px`; g.textAlign = align; g.fillStyle = ink; g.fillText(text, x, y); const w = g.measureText(text).width; g.restore(); return w; };

// ---------------------------------------------------------------- colour

// Soft fields of colour, painted small and drawn large.
const FIELDS = {
  lime: ["#00a84f", [[.1, .2, .7, "#c9f24b"], [.9, .1, .55, "#00c2a8"], [.8, .95, .7, "#0a8a52"], [.35, .95, .5, "#ffe14d"], [.55, .4, .35, "#19c964"]]],
  sun: ["#ff9f1c", [[.1, .9, .7, "#ff5d3b"], [.85, .1, .6, "#ffc84a"], [.9, .95, .6, "#e8336d"], [.3, .1, .45, "#ffc93c"]]],
  sea: ["#5aa9f5", [[.1, .15, .55, "#4a8bf0"], [.9, .9, .7, "#5fe0d2"], [.75, .1, .5, "#9ccbff"], [.25, .95, .45, "#a99bff"]]],
  mint: ["#8fe3c0", [[.05, .9, .6, "#2fae8c"], [.9, .1, .6, "#e8fbd8"], [.35, .95, .3, "#ff7a59"], [.8, .9, .5, "#53c9a8"]]],
};
const painted = {};
function field(name) {
  if (painted[name]) return painted[name]; const c = layer(480, 270), q = c.getContext("2d"), [base, spots] = FIELDS[name]; q.fillStyle = base; q.fillRect(0, 0, 480, 270);
  for (const [x, y, r, ink] of spots) { const f = q.createRadialGradient(x * 480, y * 270, 0, x * 480, y * 270, r * 340); f.addColorStop(0, ink); f.addColorStop(1, ink + "00"); q.fillStyle = f; q.fillRect(0, 0, 480, 270); }
  const d = q.getImageData(0, 0, 480, 270); let s = 5; for (let i = 0; i < d.data.length; i += 4) { s = s * 16807 % 2147483647; const n = (s / 2147483647 - .5) * 7; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; } q.putImageData(d, 0, 0); return painted[name] = c;
}

// ---------------------------------------------------------------- the scenes

const CODE = ['<button class="go" type="submit">Go</button>   <!-- drawn once, on a Tuesday -->   ', '.go { width: 160px; height: 80px; border-radius: 21px; padding: 0 28px; }   ', '.go { background: #00a84f; color: #fff; font: 800 54px/1 "Figtree"; }   ', '.go:hover { background: #009345 }  .go:active { translate: 0 2px }   ', '.go:focus-visible { outline: 3px solid #25d982; outline-offset: 4px }   '];
// Where the pencil drew: the button's middle and size in the picture of the notebook.
const DRAWN = { x: 960, y: 540, w: 447 };
function sketch(t) {
  const back = out(t / .45, 4), slow = clamp((t - .3) / 1.7), w = mix(2060, 1400, back) - 60 * slow, h = w * 9 / 16, k = w / 1920, y = CY + 14 * back;
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const pw = w * 1.3, ph = h * 1.24; g.save(); g.shadowColor = "rgba(0,0,0,.10)"; g.shadowBlur = 40; g.fillStyle = "#f1f2f0"; pill(CX, CY, pw, ph, 18); g.fill(); g.restore();
  { const x0 = CX - pw / 2 + 34 * k * 1.4, y0 = CY - ph / 2 + 44 * k * 1.4, u = 1.4 * k; g.fillStyle = "#fff"; for (const [x, wide] of [[0, 34], [46, 34], [92, 230]]) { g.beginPath(); g.roundRect(x0 + x * u, y0 - 17 * u, wide * u, 34 * u, 7 * u); g.fill(); } g.fillStyle = "#2b302d"; g.fillRect(x0 + 11 * u, y0 - 7 * u, 12 * u, 14 * u); g.strokeStyle = "#2b302d"; g.lineWidth = 1.6 * u; g.strokeRect(x0 + 56 * u, y0 - 7 * u, 14 * u, 14 * u); label("Tuesday.jpg", x0 + 207 * u, y0 + 6 * u, 17 * u, { align: "center", ink: "#59605c" }); label("</>", CX + pw / 2 - 40 * u, y0 + 6 * u, 17 * u, { align: "right", ink: "#59605c", font: "Mono" }); }
  g.save(); g.beginPath(); g.rect(CX - w / 2, y - h / 2, w, h); g.clip(); g.drawImage(pictures.note, CX - w / 2, y - h / 2, w, h);
  // the code of it, passing by
  const rush = clamp((t - .6) / .5), leave = soft((t - 1.45) / .5); if (rush > 0) { g.fillStyle = `rgba(20,28,24,${.40 * soft(rush)})`; g.fillRect(CX - w / 2, y - h / 2, w, h); CODE.forEach((line, i) => { const x = CX + w / 2 - out(rush * 1.05 - i * .05, 2) * (w * 1.0) - (t - .6) * 90 - 900 * leave ** 2; for (const [far, a, blur] of [[0, .92, 0], [w * .7, .25 * leave, 6]]) { if (a <= 0) continue; g.save(); if (blur) g.filter = `blur(${blur}px)`; label(line + line, x + far, y - h / 2 + h * (.14 + .185 * i), 58 * k * 1.35, { ink: "#f4fff8", font: "Mono", weight: 400, alpha: a * .66 }); g.restore(); } }); }
  const p = out((t - .3) / .62, 2), bx = CX + (DRAWN.x - 960) * k, by = y + (DRAWN.y - 540) * k, bw = DRAWN.w * k; g.strokeStyle = LINE; g.lineWidth = 4.5; g.lineJoin = "round"; if (p > 0) { g.setLineDash([3 * bw * p, 3 * bw]); pill(bx, by, bw, bw / 2, .01); g.stroke(); g.setLineDash([bw * p * 1.4, bw * 2]); go(bx, by, .34 * bw); g.stroke(); g.setLineDash([]); } g.restore();
}
function light(t) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const s = t - LIGHT, w = BW * (1 + .03 * s), all = 3 * w; g.lineJoin = "round"; const shapes = [() => pill(CX, CY, w, w / 2, .01), () => go(CX, CY, .34 * w)], length = [all, .34 * w * 3.4];
  shapes.forEach((shape, i) => { shape(); g.strokeStyle = "rgba(140,255,200,.22)"; g.lineWidth = 1.6; g.stroke(); const L = length[i], bright = 1 - .25 * soft((s - .4) / .5); for (const [wide, blur, a] of [[11, 22, .55], [5, 6, .9], [2.6, 0, 1]]) { g.save(); if (blur) g.filter = `blur(${blur}px)`; g.globalAlpha = a * bright; g.strokeStyle = blur > 10 ? LINE : "#fff"; g.lineWidth = wide; g.lineCap = "round"; g.setLineDash([L * .17, L * .33]); g.lineDashOffset = -out(s / 1.05, 2) * L * 1.35; shape(); g.stroke(); g.restore(); } });
}
function thin(t) {
  const s = t - THIN; g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.strokeStyle = "rgba(0,60,30,.055)"; g.lineWidth = 1; g.beginPath(); for (let x = CX % 60; x < W; x += 60) { g.moveTo(x, 0); g.lineTo(x, H); } for (let y = 0; y < H; y += 60) { g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
  const w = BW; g.strokeStyle = INK; g.lineWidth = 2.4; g.lineJoin = "round"; pill(CX, CY, w, w / 2, .01); g.stroke(); go(CX, CY, .34 * w); g.stroke();
  // measured, as one does
  const p = out((s - .05) / .35), q = out((s - .28) / .35); g.strokeStyle = GREEN; g.lineWidth = 2; g.beginPath(); g.moveTo(CX - w / 2 * p, CY + w / 4 + 48); g.lineTo(CX + w / 2 * p, CY + w / 4 + 48); g.moveTo(CX + w / 2 + 48, CY - w / 4 * q); g.lineTo(CX + w / 2 + 48, CY + w / 4 * q); g.stroke(); label("160", CX, CY + w / 4 + 92, 30, { ink: GREEN, align: "center", font: "Mono", alpha: p }); label("80", CX + w / 2 + 72, CY + 11, 30, { ink: GREEN, font: "Mono", alpha: q });
}
function close(t) {
  const s = t - CLOSE, z = mix(5.2, 4.3, out(s / 2, 2)), w = BW * z, fx = .255, fy = .13, x = CX - fx * w, y = CY - fy * w; g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  const r = .13 * w * soft((s - .95) / .75), draw = out(s / .42, 2); g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3.4; g.lineJoin = "round"; g.setLineDash([3 * w * draw, 3 * w]); g.lineDashOffset = 0; pill(x, y, w, w / 2, Math.max(.01, r)); g.stroke(); g.setLineDash([w * 1.8 * draw, w * 2]); go(x, y, .34 * w); g.stroke(); g.setLineDash([]);
  const X = x + w / 2, Y = y + w / 4; for (const [a, b] of [[X - r, Y], [X, Y - r], [X, Y - w / 2 + r], [X - w + r, Y]]) dot(a, b, 7 * spring(s - .3, 20, 10)); nodes(x, y, .34 * w).forEach(([a, b], i) => dot(a, b, 5.5 * spring(s - .42 - i * .012, 20, 10), "#fff"));
  // the corner is taken by its handle
  if (s > .62) { const h = Math.max(24, r * .62), a = soft((s - .62) / .2); g.globalAlpha = a; g.strokeStyle = LINE; g.lineWidth = 2; g.setLineDash([7, 7]); g.beginPath(); g.moveTo(X, Y); g.lineTo(X - h, Y - h); g.stroke(); g.setLineDash([]); dot(X - h, Y - h, 10, LINE, "#000"); label(`r ${Math.round(21 * r / (.13 * w))}`, X + 34, Y + 46, 34, { ink: LINE, font: "Mono", alpha: a }); g.globalAlpha = 1; }
}
const conic = (x, y, turn, hue) => { const c = g.createConicGradient(turn, x, y); [0, .25, .5, .75, 1].forEach((k, i) => c.addColorStop(k, `hsl(${hue + [0, 38, 74, 30, 0][i]} ${[86, 92, 78, 95, 86][i]}% ${[42, 62, 52, 74, 42][i]}%)`)); return c; };
const stripes = (() => { let c; return () => { if (c) return c; c = layer(16, 16); const q = c.getContext("2d"); q.strokeStyle = LINE; q.lineWidth = 3; for (const k of [-16, 0, 16]) { q.beginPath(); q.moveTo(k - 2, 18); q.lineTo(k + 18, -2); q.stroke(); } return c; }; })();
function filled(t) {
  const s = t - FILL, w = BW * mix(1.62, 1.26, out(s / 1.7, 2)); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); pill(CX, CY, w, w / 2, .13 * w);
  if (t >= TAPS[0]) { g.fillStyle = DEEP; g.fill(); const p = soft((s - .55) / .45); if (p > 0) { g.save(); g.clip(); g.beginPath(); const e = CX + w / 2 + w * .3 - p * w * 2.3; g.moveTo(e, CY + w); g.lineTo(e + w, CY - w); g.lineTo(CX + 2 * w, CY - w); g.lineTo(CX + 2 * w, CY + w); g.closePath(); g.fillStyle = g.createPattern(stripes(), "repeat"); g.fill(); g.restore(); } go(CX, CY, .34 * w); g.fillStyle = "#000"; g.fill(); }
  g.strokeStyle = "#eafff3"; g.lineWidth = 2.6; pill(CX, CY, w, w / 2, .13 * w); g.stroke(); go(CX, CY, .34 * w); g.stroke();
  const r = .13 * w, a = w / 2, b = w / 4; for (const x of [-1, 1]) for (const y of [-1, 1]) { dot(CX + x * (a - r), CY + y * b, 7, "#eafff3", "#0a5a3a"); dot(CX + x * a, CY + y * (b - r), 7, "#eafff3", "#0a5a3a"); } for (const [x, y] of nodes(CX, CY, .34 * w)) dot(x, y, 5, "#eafff3", "#0a5a3a");
  const c = soft((s + .1) / .22), away = into((s - .85) / .32, 2); cursor(mix(1500, CX + w * .36, c) + 60 * away, mix(980, CY + w * .13, c) - 760 * away, { size: 1.15, press: press(t) });
}
function hue(t) {
  const s = t - HUE, p = soft((s - .1) / .75), h = mix(-60, 148 - 38, p), w = BW * (1.26 - .08 * out(s / .4)); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  { const q = out(s / .5); g.strokeStyle = `rgba(255,255,255,${.35 * (1 - q)})`; g.lineWidth = 2; pill(CX, CY, w * (1 + .5 * q), w / 2 * (1 + .7 * q), .2 * w); g.stroke(); }
  g.fillStyle = conic(CX - w * .12, CY + 20, s * 5.5, h); pill(CX, CY, w, w / 2, .13 * w); g.fill(); g.fillStyle = "#000"; go(CX, CY, .34 * w); g.fill();
  const y = 876, l = 520, a = out(s / .18); g.globalAlpha = a; const bar = g.createLinearGradient(CX - l / 2, 0, CX + l / 2, 0); for (let i = 0; i <= 8; i++) bar.addColorStop(i / 8, `hsl(${mix(-60, 200, i / 8)} 95% 55%)`); g.fillStyle = bar; pill(CX, y, l, 20, 10); g.fill(); const x = CX - l / 2 + l * mix(.02, .68, p); dot(x, y, 34, "rgba(255,255,255,.22)"); dot(x, y, 19, "#fff"); cursor(x + 4, y + 4, { size: 1.1 }); g.globalAlpha = 1;
}
function big(t) {
  const s = t - BIG, shrink = soft((t - CHIP + .02) / .3); if (shrink >= 1) return; g.save();
  if (shrink > 0) { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const k = mix(1, 112 / 1080, shrink), w = mix(W, 1080, Math.min(1, shrink * 1.6)); g.translate(CX, CY); g.scale(k, k); g.translate(-CX, -CY); if (shrink < .95) g.filter = `blur(${10 * Math.sin(Math.PI * shrink)}px)`; pill(CX, CY, w, H, 260 * shrink); g.clip(); }
  const d = 1.12 + .05 * s; g.drawImage(field("lime"), CX - W * d / 2, CY - H * d / 2, W * d, H * d); const e = out(s / .55, 4), w = mix(mix(560, 1120, e) + 14 * s, 760, shrink);
  g.beginPath(); g.roundRect(CX - w / 2, CY - w / 4, w, w / 2, .13 * w); go(CX, CY, .34 * w, { add: true }); g.fillStyle = "#fff"; g.fill("evenodd");
  if (shrink <= 0) { frame(CX, CY, w + 2, w / 2 + 2, { ink: "#0b7d43", size: 15 }); cursor(CX + w / 2 + 8, CY + w / 4 + 8, { size: 1.25 }); } g.restore();
}
function chip(x, y, size) { g.save(); g.beginPath(); g.roundRect(x - size / 2, y - size / 2, size, size, .25 * size); g.clip(); g.drawImage(field("lime"), x - size, y - size / 2, size * 2, size); button(x, y, size * .7, { fill: "#fff", ink: "#0a8a48" }); g.restore(); }
// letters that grow in, one after the other; returns how far the line has come
function typing(text, x, y, size, t, [a, b], { ink = INK, weight = 500 } = {}) {
  g.save(); g.font = `${weight} ${size}px Figtree`; let far = x; const each = (b - a) / text.length; for (let i = 0; i < text.length; i++) { const p = clamp((t - a - i * each) / .11); if (p <= 0) break; const w = g.measureText(text[i]).width; g.save(); g.globalAlpha *= p; g.translate(far, y); g.scale(mix(.35, 1, out(p)), mix(.35, 1, out(p))); g.fillStyle = ink; g.fillText(text[i], 0, 0); g.restore(); far += w * out(p); } g.restore(); return far;
}
function sentence(t) {
  g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const size = 122; g.font = `500 ${size}px Figtree`; const whole = g.measureText(TYPED).width, send = SEND, s = t - send, go_ = soft((t - send) / .9), up = t > 13.55 ? into((t - 13.55) / .22, 2) : 0, sink = soft((t - 13.02) / .45) * (1 - up);
  // the line keeps its end in the middle of the picture, and in the end makes room for the arrow
  let far = 0; { const each = (KEYS[1] - KEYS[0]) / TYPED.length, n = clamp((t - KEYS[0]) / each, 0, TYPED.length); far = g.measureText(TYPED.slice(0, Math.floor(n))).width + (n % 1) * 50; }
  const start = 168, shift = CX - Math.max(0, start / 2 + far - 340 * out((t - KEYS[0]) / 1)) - 0, roll = soft((t - KEYS[0]) / 1.2), left = mix(CX, CX + 380 - far - start, roll) - (go_ * 760 + into((t - 12.9) / .5, 2) * 900);
  chip(t < KEYS[0] ? CX : left, CY, 112); const end = typing(TYPED, left + start - 78, CY + 42, size, t, KEYS); if (t > KEYS[0] - .1) { g.fillStyle = LINE; g.fillRect(end + 12, CY - 72, 7, 144); }
  if (s > 0) { const x = mix(end + 300, CX, go_), y = CY + 130 * sink - 900 * up, k = 226 * spring(s, 14, 10) * (1 - .22 * sink * (1 - up)) * (1 - .06 * press(t)); g.save(); g.shadowColor = "rgba(0,70,35,.28)"; g.shadowBlur = 34; g.shadowOffsetY = 16; if (up > .1) g.filter = "blur(5px)"; const q = g.createLinearGradient(0, y - k / 2, 0, y + k / 2); q.addColorStop(0, "#12c866"); q.addColorStop(1, "#009245"); g.fillStyle = q; if (k > 2) { g.beginPath(); g.roundRect(x - k / 2, y - k / 2 * (1 + 1.2 * up), k, k * (1 + 1.2 * up), .24 * k); g.fill(); } g.restore(); arrow(x, y, k * .2); const c = soft((t - send - .1) / .62); cursor(mix(1980, CX + 34, c), mix(1120, CY + 44, c) + 130 * sink + 60 * up, { size: 1.15, press: press(t), dark: true }); }
}
function arrow(x, y, a) { g.strokeStyle = "#fff"; g.lineWidth = a * .3; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x, y + a); g.lineTo(x, y - a); g.moveTo(x - a * .8, y - a * .2); g.lineTo(x, y - a); g.lineTo(x + a * .8, y - a * .2); g.stroke(); }

// the versions, on cards that fall over towards us
const CARD = { w: 1330, h: 748 }, DEAL = [["lime", "Go", CARDS], ["sun", "Going", 14.5], ["sea", "Gone", 14.85], ["mint", "Go", 15.18]], cards = [];
function card(i, t, fall = 0) {
  const [name, say, at] = DEAL[i], c = cards[i] ??= layer(CARD.w, CARD.h), keep = g; g = c.getContext("2d"); g.clearRect(0, 0, CARD.w, CARD.h); g.save(); g.beginPath(); g.roundRect(0, 0, CARD.w, CARD.h, 30); g.clip(); g.drawImage(field(name), 0, 0, CARD.w, CARD.h); const x = CARD.w / 2, y = CARD.h / 2;
  g.globalAlpha = 1 - soft(fall * 3); if (i < 3) button(x, y, 430, { fill: "#fff", say, ink: ["#0a8a48", "#e0571f", "#1457b8"][i], shade: .3 });
  if (i === 1) { g.strokeStyle = "#e0571f"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.arc(x, y + 200, 28, t * 11, t * 11 + 4.2); g.strokeStyle = "#fff"; g.stroke(); } if (i === 2) { g.strokeStyle = "#fff"; g.lineWidth = 14; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - 30, y + 200); g.lineTo(x - 8, y + 222); g.lineTo(x + 34, y + 176); g.stroke(); }
  g.globalAlpha = 1; g.restore(); g = keep; return c;
}
// a card tipped by an angle around its lower edge, drawn in slices
function tipped(c, angle, lift, scale, alpha = 1) {
  const n = 150, eye = 1700, w = CARD.w * scale, h = CARD.h * scale, foot = CY + h / 2 + lift; g.save(); g.globalAlpha *= alpha; const at = (v) => { const y = v * h * Math.cos(angle), z = v * h * Math.sin(angle), k = eye / (eye - z); return [CY + (foot - y - CY) * k, k]; };
  if (Math.abs(angle) < .004) { g.drawImage(c, CX - w / 2, foot - h, w, h); g.restore(); return; } for (let i = 0; i < n; i++) { const [y0, k0] = at(1 - i / n), [y1] = at(1 - (i + 1) / n), W2 = w * k0; if (y1 <= y0) continue; g.drawImage(c, 0, i * c.height / n, c.width, c.height / n, CX - W2 / 2, y0, W2, y1 - y0 + 1); } g.restore();
}
function dealt(t) {
  const dark = soft((t - CARDS + .02) / .2), enter = out((t - CARDS) / .55, 4); if (dark < 1) { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); } g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, W, H);
  for (let i = DEAL.length - 1; i >= 0; i--) {
    const from = DEAL[i][2], next = DEAL[i + 1]?.[2] ?? 99, s = t - from, fall = into((t - next + .16) / .36, 2); if (s < -.16 && i || fall >= 1) continue; const drop = i === 3 ? into((t - 16.12) / .24, 2) : 0;
    const come = i ? out((s + .16) / .5) : 1, scale = i ? mix(.86, 1, come) + .02 * Math.max(0, s) : .92 + .05 * enter + .02 * s, lean = .16 * soft(s / .6) * (i < 3 ? 1 : 0); tipped(card(i, t, fall), lean + 1.5 * fall, (i ? 0 : 700 * (1 - enter)) + 260 * fall + 1150 * drop, scale, Math.min(1, come * 1.6));
    // the last button is taken off its card
    if (i === 3 && t > DEAL[3][2] - .12) { const a = soft((t - PULL + .05) / .25), b = soft((t - 15.72) / .4), d = soft((t - 16.35) / .5), k = out((t - DEAL[3][2] + .12) / .4), y = CY - 62 * b + 62 * d, turn = -.05 * Math.sin(Math.PI * b) + .05 * Math.sin(Math.PI * d * 1.0) * (1 - d); g.globalAlpha = k; button(CX + 8 * Math.sin(b * 3), y, BW * mix(.9, 1, k) * (1 + .05 * b * (1 - d)), { shade: .3 + .7 * b * (1 - d), turn }); g.globalAlpha = 1; const off = into((t - 16.6) / .3, 2); cursor(mix(1500, CX + 120, a) + 260 * off, mix(1040, CY + 46, a) - 62 * b + 62 * d - 700 * off, { size: 1.15, press: a * (1 - d) * .8 }); }
  }
}
function places(t) {
  const i = Math.min(PLACES.length - 1, Math.floor((t - SHOTS) / LOOK)), s = t - SHOTS - i * LOOK, z = 1 + .05 * s; g.drawImage(pictures[PLACES[i]], CX - W * z / 2, CY - H * z / 2, W * z, H * z);
}
function ask(t) {
  const s = t - ASK, up = into((t - BLACK) / .3, 2), dark = soft((t - BLACK) / .28); g.fillStyle = PAPER; g.fillRect(0, 0, W, H); if (dark > 0) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, W, H); outline(t); }
  if (up >= 1) return; const p = spring(s + .06, 9, 9), w = 1500, h = 350; g.save(); g.translate(CX, CY + 420 * (1 - p) - 1000 * up); g.rotate(.05 * (1 - p) - .03 * up); g.scale(mix(1.14, 1, p) * (1 - .02 * press(t)), mix(1.14, 1, p) * (1 - .02 * press(t))); g.globalAlpha = clamp(s / .12); g.save(); g.shadowColor = "rgba(0,40,20,.13)"; g.shadowBlur = 60; g.shadowOffsetY = 20; g.fillStyle = "#fff"; pill(0, 0, w, h, 54); g.fill(); g.restore();
  g.save(); g.translate(-w / 2 + 110, -h / 2 + 100); const c = spring(s - .16, 14, 11); g.scale(c, c); chip(0, 0, 104); g.restore(); if (t < ASKING[0]) { const text = "What should it do next?"; g.save(); g.beginPath(); g.rect(-w / 2, -100, w * out((s - .1) / .5), 300); g.clip(); label(text, -w / 2 + 62, 118, 62, { ink: "#9aa39e" }); g.restore(); } else { const end = typing(ASKED, -w / 2 + 62, 118, 62, t, ASKING); g.fillStyle = LINE; if (t < 20.95) g.fillRect(end + 6, 64, 4, 72); }
  const k = 128 * (1 - .1 * press(t)), q = g.createLinearGradient(0, 20, 0, 150); q.addColorStop(0, "#12c866"); q.addColorStop(1, "#009245"); g.fillStyle = q; pill(w / 2 - 110, 90, k, k, 30); g.fill(); arrow(w / 2 - 110, 90, k * .2); g.restore();
  const a = soft((t - 20.55) / .4); if (a > 0) cursor(mix(2000, CX + w / 2 - 92, a) + 80 * up, mix(1130, CY + 112, a) + 300 * up, { size: 1.15, press: press(t) });
}
function outline(t) {
  const s = t - BLACK - .08; if (s <= 0) return; const size = 470 * (1 + .02 * s), p = out(s / .62, 2); button(CX - 610 - 700 * into(s / .5, 2), CY, BW, { fill: "#fff", ink: "#000" }); g.strokeStyle = "#fff"; g.lineWidth = 3; g.setLineDash([size * 3.6 * p, size * 4]); go(CX, CY, size); g.stroke(); g.setLineDash([]);
}
function tongues(t) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const i = Math.min(9, Math.floor((t - WORDS) * 10)), [text, font, k] = TONGUES[i], size = 420 * k; g.save(); g.font = `${size}px ${font}`; g.textAlign = "center"; g.fillStyle = "#fff"; const m = g.measureText(text); g.fillText(text, CX + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, CY + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); g.restore();
}
// the sign: the button, with its light on
function sign(x, y, w) { g.fillStyle = GREEN; pill(x, y, w, w / 2, .13 * w); g.fill(); dot(x + w * .27, y, w * .13, "#fff"); }
function ending(t) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const s = t - SIGN, grow = out(s / .5, 4), k = mix(.2, 1, grow) * (1 + .015 * clamp(s / 2)), shut = soft((t - SHUT) / .2), word = 176, sw = 190, gap = 44; g.font = `700 ${word}px Figtree`; g.letterSpacing = `${-.02 * word}px`; const ww = g.measureText("Throughout").width; g.letterSpacing = "0px"; const all = sw + gap + ww, now = mix(all, sw, shut), rise = 150 * soft((t - SAY + .1) / .5), y = CY - rise, gone = 1 - soft((t - DARK) / .35);
  g.globalAlpha = gone; g.save(); const guide = clamp(s / .3) * (1 - soft((t - SAY) / .3)); g.strokeStyle = `rgba(37,217,130,${.35 * guide})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(CX - now * k / 2 - 40, y); g.lineTo(0, y); g.moveTo(CX, y - 120 * k); g.lineTo(CX, 0); g.stroke();
  g.translate(CX, y); g.scale(k, k); g.save(); g.beginPath(); g.rect(-now / 2 - 4, -160, now + 8, 320); g.clip(); sign(-now / 2 + sw / 2, 0, sw); label("Throughout", -now / 2 + sw + gap, 60, word, { ink: "#fff", weight: 700, tight: -.02, alpha: 1 - shut }); g.restore(); const f = 1 - soft((t - SAY) / .35); if (f > 0) frame(0, 0, now + 56, mix(210, 150, shut), { alpha: f, inside: "rgba(37,217,130,.07)" }); g.restore();
  const line = (text, at, y, ink) => { const p = out((t - at) / .32); if (p > 0) label(text, CX, y + 34 * (1 - p), 104, { ink, weight: 700, align: "center", tight: -.025, alpha: p }); }; line("Draw it once.", 26, 640, "#fff"); line("It\u2019s right throughout.", 26.5, 764, LINE);
  const c = soft((t - SIGN) / .4), off = into((t - SAY) / .4, 2); if (t < SAY + .45) cursor(CX + (now + 56) * k / 2 + 8 + 200 * off, y + mix(105, 75, shut) * k + 8 + 500 * off, { size: 1.05 * clamp(grow * 1.3), press: soft((t - SHUT + .12) / .1) * (1 - soft((t - SHUT - .2) / .1)) }); g.globalAlpha = 1;
}

// ---------------------------------------------------------------- the film

stage.draw(async (t) => {
  if (!pictures.note) { await Promise.all([...PLACES, "note"].map(load)); await Promise.all(["500 40px Figtree", "700 40px Figtree", "800 40px Figtree", "400 40px Mono", ...TONGUES.map(([, f]) => `40px ${f}`)].map((f, i) => document.fonts.load(f, i > 3 ? TONGUES[i - 4][0] : "Go"))); }
  g = main; g.imageSmoothingQuality = "high"; t += 1e-6;
  if (t < LIGHT) sketch(t); else if (t < THIN) light(t); else if (t < CLOSE) thin(t); else if (t < FILL) close(t); else if (t < HUE) filled(t); else if (t < BIG) hue(t); else if (t < CHIP + .28) big(t); else if (t < CARDS) sentence(t); else if (t < SHOTS) dealt(t); else if (t < ASK) places(t); else if (t < WORDS) ask(t); else if (t < SIGN) tongues(t); else ending(t);
});
