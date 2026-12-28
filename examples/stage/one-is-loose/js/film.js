// ---------------------------------------------------------------- numbers and shapes

const W = 1920, H = 1080, TAU = Math.PI * 2, B = .5, LONG = 28;   // one beat of the jig, in seconds; every time below is in beats, and a beat has three notes
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p, k = 3) => 1 - (1 - clamp(p)) ** k, back = (p) => { p = clamp(p) - 1; return 1 + 2.6 * p ** 3 + 1.6 * p ** 2; };
const INK = "#10151d", RED = "#ff3d1f", BLUE = "#1f5bff", YELLOW = "#f3b32a", PAPER = "#f6f8fa", MUTE = "#7c8794", WHITE = "#ffffff";
const canvas = document.getElementById("film"), g = canvas.getContext("2d");
const fill = (c) => { g.fillStyle = c; g.fill(); }, box = (x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, block = (x, y, w, h, c, r = 0) => { box(x, y, w, h, r); fill(c); };
const within = (draw) => { g.save(); draw(); g.restore(); }, moved = (x, y, k, draw, turn = 0) => within(() => { g.translate(x, y); if (turn) g.rotate(turn); g.scale(k, k); draw(); });
const hex = (x, y, r, c, turn = 0) => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + r * Math.cos(turn + i * TAU / 6), y + r * Math.sin(turn + i * TAU / 6)); g.closePath(); if (c) fill(c); };
const set = (size, w, tight) => { g.font = `${w} ${size}px Funnel`; g.letterSpacing = `${tight * size}px`; };
const wide = (text, size, w = 700, tight = -.03) => { set(size, w, tight); const l = g.measureText(text).width; g.letterSpacing = "0px"; return l; };
function say(text, x, y, size, { c = INK, w = 700, align = "left", tight = -.03 } = {}) { const l = wide(text, size, w, tight); set(size, w, tight); g.fillStyle = c; g.fillText(text, x - (align === "center" ? l / 2 : align === "right" ? l : 0), y); g.letterSpacing = "0px"; return l; }
// words over a picture: they come up on their note, whole, and go at once
function over(text, b, from, { size = 190, y = 960, c = WHITE } = {}) { const p = out((b - from) / .45), k = mix(1.12, 1, p); if (b < from) return; { const s = g.createLinearGradient(0, y - 420, 0, H); s.addColorStop(0, "rgba(4,24,60,0)"); s.addColorStop(1, `rgba(4,24,60,${.62 * clamp((b - from) / .3)})`); g.fillStyle = s; g.fillRect(0, y - 420, W, H - y + 420); } within(() => { g.globalAlpha = clamp((b - from) / .12); g.shadowColor = "rgba(4,20,50,.55)"; g.shadowBlur = 46; g.shadowOffsetY = 6; moved(W / 2, y - size * .3, k, () => say(text, 0, size * .3, size, { c, align: "center", w: 800, tight: -.035 })); }); }

// ---------------------------------------------------------------- the shots, each a scene from blender/scenes.py that js/rooms.js draws, 30 pictures a second: [how many, first beat]

const SHOTS = { earth: [45, 0], dive: [120, 3], scan: [16, 13.333], build: [180, 20], fix: [45, 34], who: [60, 40.5], gulls: [84, 44.5], cut: [4, 50] };
const sets = new Map();
async function load(name, n) { // a shot at one of its pictures, or between two of them
  if (!sets.has(name)) { const c = Object.assign(document.createElement("canvas"), { width: W, height: H }); sets.set(name, rooms(c, { from: `assets/${name}/`, clear: name === "cut" }).then((draw) => ({ c, draw, now: -1 }))); }
  const s = await sets.get(name); if (s.now !== n) s.draw(n / s.draw.film.fps); s.now = n; return s.c;
}
const at = (name, b) => clamp((b - SHOTS[name][1]) * 15, 0, SHOTS[name][0] - 1);
const lay = (i, x = 0, y = 0, w = W, h = H, zoom = 1, cx = .5, cy = .5) => { const sw = i.width / zoom, sh = i.height / zoom; g.drawImage(i, clamp(cx * i.width - sw / 2, 0, i.width - sw), clamp(cy * i.height - sh / 2, 0, i.height - sh), sw, sh, x, y, w, h); };

// the air round the Earth, on top of it: as wide as the camera of that picture sees it
async function air(n) {
  const { shots } = (await sets.get("earth")).draw.film, { eye, fov } = shots[Math.round(n)], far = Math.hypot(...eye), f = H / 2 / Math.tan(fov * Math.PI / 360), seen = (r) => f * r / Math.sqrt(far * far - r * r);
  if (far < 2.25) return; const [r, end] = [seen(2), seen(2.09)], a = g.createRadialGradient(W / 2, H / 2, r * .55, W / 2, H / 2, end), k = r / end; within(() => { g.globalCompositeOperation = "screen"; g.globalAlpha = soft((far - 2.25) / 1.5); [[0, 0], [.6 * k, .10], [.88 * k, .34], [k, .62], [mix(k, 1, .45), .34], [1, 0]].forEach(([at, v]) => a.addColorStop(at, `rgba(124,196,255,${v})`)); g.fillStyle = a; g.fillRect(0, 0, W, H); });
}

// ---------------------------------------------------------------- the story, in beats

const SCAN = [0, .667, 1, 1.667, 2, 2.333, 2.667, 3, 3.333].map((x) => 13.333 + x);   // the app looks at another turbine on these notes
const TOLD = 17, ASK = "Which one?", PARTS = [[.33, "Gearbox"], [1, "Ring gear"], [1.667, "Planets, 3"], [3, "Housing"], [3.667, "Collars, 3"], [5, "Front plate"], [5.667, "Seal"], [6, "Cone"], [6.667, "Bolts, 20"], [9, "One loose"], [9.667, "Blades, 3"]];
const CARD = [96, 92, 1216, 684];
const thousands = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ",");
const number = (i) => [12, 388, 1026, 1544, 2210, 2731, 3305, 3868, 4090][i] ?? 4117;

async function app(b) {
  const p = out((b - 11) / .9, 4), [x, y, w, h] = CARD.map((v, i) => mix([0, 0, W, H][i], v, p)); g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  let n = 0; while (n < SCAN.length && b >= SCAN[n]) n++; const found = b >= TOLD, scanning = n > 0 && !found, i = found ? await load("scan", 15) : n ? await load("scan", (n - 1) % 15) : await load("dive", 119), z = found ? mix(1, 1.75, out((b - TOLD) / 1.3, 4)) : 1 + (n ? .03 * (b - SCAN[n - 1]) : 0);
  within(() => { g.shadowColor = `rgba(20,40,70,${.28 * p})`; g.shadowBlur = 60; g.shadowOffsetY = 24; block(x, y, w, h, WHITE, 30 * p); }); within(() => { box(x, y, w, h, 30 * p); g.clip(); lay(i, x, y, w, h, z, .636, .155); });
  if (p < .5) return; const q = clamp((p - .5) * 3); within(() => {
    g.globalAlpha = q; const rx = 1384, slide = (1 - p) * 300;
    // the question
    const typed = ASK.slice(0, Math.floor(clamp((b - 12) / .95) * ASK.length + .001)), sent = b >= 13.1; within(() => { g.shadowColor = "rgba(20,40,70,.14)"; g.shadowBlur = 34; g.shadowOffsetY = 12; block(96, 836 + slide, 1216, 148, WHITE, 40); }); if (typed) say(typed, 148, 936 + slide, 76, { w: 600 }); else say("Ask about your machines", 148, 932 + slide, 60, { w: 400, c: "#b4bdc7" });
    if (!sent && (b * 2 % 1 < .6 || typed)) block(150 + (typed ? wide(typed, 76, 600) + 6 : -8), 872 + slide, 5, 78, BLUE); const press = sent ? 1 - .14 * Math.sin(clamp((b - 13.1) / .3) * Math.PI) : 1; moved(1232, 910 + slide, press, () => { hex(0, 0, 52, typed === ASK ? BLUE : "#cfd6de", TAU / 12); g.strokeStyle = WHITE; g.lineWidth = 9; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(0, 20); g.lineTo(0, -20); g.moveTo(-17, -3); g.lineTo(0, -20); g.lineTo(17, -3); g.stroke(); });
    // the name of the app, and what it has looked at
    hex(rx + 24, 126 - slide, 26, RED, TAU / 12); hex(rx + 24, 126 - slide, 10, PAPER, TAU / 12); say("Precisely", rx + 66, 142 - slide, 50);
    if (!n) return; const seen = found ? 9000 : mix(0, 9000, clamp((b - SCAN[0]) / (TOLD - SCAN[0])) ** 1.4);
    if (!found) { say(thousands(seen), rx, 400, 132, { w: 800 }); say("of 9,000 looked at", rx, 456, 40, { w: 400, c: MUTE }); block(rx, 500, 440, 14, "#dfe5eb", 7); block(rx, 500, 440 * seen / 9000, 14, BLUE, 7); for (let j = 0; j < 4; j++) { const m = n - 1 - j; if (m < 0) break; within(() => { g.globalAlpha = 1 - j * .24; const yy = 606 + j * 66; say(thousands(number(m)), rx, yy, 44, { w: 600 }); say("all tight", rx + 440, yy, 44, { w: 400, c: MUTE, align: "right" }); }); } }
    else { const rows = [[17, "Turbine", "4,117"], [17.667, "Bolt", "3 of 20"], [18.333, "Loose by", "2 turns"]]; rows.forEach(([f, a, v], j) => { if (b < f) return; const s = back((b - f) / .5); within(() => { g.globalAlpha = q * clamp((b - f) / .1); say(a, rx, 300 + j * 218, 42, { w: 400, c: MUTE }); moved(rx, 418 + j * 218, mix(.8, 1, s), () => say(v, 0, 0, 128, { w: 800, c: j ? INK : RED })); }); }); }
  });
  if (found) { const e = out((b - TOLD - .15) / .6, 4), zx = clamp(.636, .5 / z, 1 - .5 / z), zy = clamp(.155, .5 / z, 1 - .5 / z), cx = x + w * ((.636 - zx) * z + .5), cy = y + h * ((.155 - zy) * z + .5), r = mix(420, 92, e); if (e > 0) corners(cx, cy, r, r, WHITE, e); }
}
function corners(cx, cy, rx, ry, c, a = 1) { within(() => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = 10; g.lineCap = g.lineJoin = "round"; g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 14; const l = Math.min(rx, ry) * .42; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.beginPath(); g.moveTo(cx + u * rx - u * l, cy + v * ry); g.lineTo(cx + u * rx, cy + v * ry); g.lineTo(cx + u * rx, cy + v * ry - v * l); g.stroke(); } }); }

async function parts(b) {
  lay(await load("build", at("build", b))); const s = b - 20; let i = -1; while (i + 1 < PARTS.length && s >= PARTS[i + 1][0]) i++; if (i < 0) return; const [f, name] = PARTS[i], p = out((s - f) / .3), red = name === "One loose";
  const [a, m] = name.split(", "); say(`${i + 1} / ${PARTS.length}`, 100, 190, 44, { w: 600, c: "rgba(16,21,29,.55)" }); within(() => { g.globalAlpha = clamp((s - f) / .06); g.translate(-26 * (1 - p), 0); let y = 288; for (const w of a.split(" ")) { say(w, 98, y, 82, { w: 800, c: red ? "#d9240a" : INK }); y += 80; } if (m) say(`× ${m}`, 100, y - 8, 62, { w: 600 }); });
}

// a line on white whose full stop is a bolt: it is turned when the words say so
function line(text, b, from, turn, { size = 260, c = INK, bg = WHITE, dot = RED, ask = false } = {}) {
  g.fillStyle = bg; g.fillRect(0, 0, W, H); const words = text.split(" "), l = wide(text, size, 800, -.03), gap = wide(" ", size, 800, -.03), r = size * .135; let x = (W - l - r * 2.6) / 2; const y = 540 + size * .34;
  words.forEach((w, i) => { const p = out((b - from - i / 3) / .35, 4); within(() => { g.beginPath(); g.rect(0, y - size * .95, W, size * 1.25); g.clip(); say(w, x, y + (1 - p) * size * 1.1, size, { w: 800, c, tight: -.03 }); }); x += wide(w, size, 800, -.03) + gap; });
  const p = back((b - from - words.length / 3) / .4); if (ask) { if (b > from + words.length / 3) moved(x - gap + r * 2.2, y, Math.max(.01, p), () => say("?", 0, 0, size, { w: 800, c: dot, align: "center" })); return; } if (b > from + words.length / 3) { hex(x - gap + r * 1.35, y - r * .86, r * p, dot, turn); hex(x - gap + r * 1.35, y - r * .86, r * .38 * p, bg, turn); }
}

async function picture(b) {
  g.globalAlpha = 1; g.textBaseline = "alphabetic";
  if (b < 3) { lay(await load("earth", at("earth", b))); await air(at("earth", b)); over("Somewhere,", b, .333, { size: 220 }); return; }
  if (b < 11) { lay(await load("dive", at("dive", b))); if (b < 6) over("9,000 turbines.", b, 4); else if (b >= 7 && b < 9) over("180,000 bolts.", b, 7); else if (b >= 9.667) over("One is loose.", b, 9.667); return; }
  if (b < 20) return app(b);
  if (b < 32) return parts(b);
  if (b < 34) return line("Found it", b, 32, .2 + soft((b - 33) / .8) * 1.05);
  if (b < 37) return lay(await load("fix", at("fix", b)));
  if (b < 38.667) return line("Fixed it", b, 37, .2);
  if (b < 40.5) return line("But who loosened it", b, 38.667, .2, { size: 172, bg: YELLOW, dot: "#d9240a", ask: true });
  if (b < 44.5) { lay(await load("who", at("who", b))); if (b >= 42.333) { const p = out((b - 42.333) / .4, 4); corners(1000, 500, mix(900, 470, p), mix(700, 420, p), WHITE, clamp((b - 42.333) / .1)); } if (b >= 42.667) tag("This gull. Again.", 540, 60, b - 42.667); return; }
  if (b < 50) { lay(await load("gulls", at("gulls", b))); const n = clamp((b - 45.5) / 3); if (b >= 44.833) { const many = Math.round(Math.max(1, 9000 * n ** 4)); over(`${thousands(many)} ${many < 2 ? "suspect" : "suspects"}${b < 48.6 ? "" : "."}`, b, 44.833, { y: 985 }); } return; }
  g.fillStyle = YELLOW; g.fillRect(0, 0, W, H); const s = b - 50;
  if (s > .667) { const i = await load("cut", s < 2 ? 0 : s < 3 ? 1 : s < 3.333 ? 2 : s < 5 ? 1 : 3), p = back((s - .667) / .45), h = 480, w = h * i.width / i.height; g.drawImage(i, 775 - w / 2, 594 - h - (1 - p) * 520, w, h); }
  const word = "Precisely", size = 330, l = wide(word, size, 800, -.03), r = 42; let x = (W - l - 100) / 2; const y = 760; [...word].forEach((c, i) => { const p = back((s - i * .075) / .5); if (s > i * .075) say(c, x, y + (1 - p) * 90, size, { w: 800, tight: -.03 }); x += wide(c, size, 800, -.03); });
  const d = back((s - 1) / .4); if (s > 1) { hex(x + r + 4, y - r * .86, r * d, RED, .2 + soft((s - 2.667) / .5) * 1.05); hex(x + r + 4, y - r * .86, r * .38 * d, YELLOW, .2 + soft((s - 2.667) / .5) * 1.05); }
  if (s > 1.667) within(() => { g.globalAlpha = clamp((s - 1.667) / .2); say("Knows which one.", W / 2, 905 + (1 - out((s - 1.667) / .4)) * 30, 84, { w: 500, align: "center" }); });
}
function tag(text, x, y, s) { const w = wide(text, 74, 700) + 84, p = back(s / .35); if (s < 0) return; moved(x + w / 2, y + 62, p, () => { block(-w / 2, -62, w, 124, RED, 24); say(text, 0, 26, 74, { c: WHITE, align: "center" }); }); }
let ready; stage.draw(async (t) => { await (ready ??= Promise.all([400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Funnel`)))); await picture(t / B + 1e-6); });
