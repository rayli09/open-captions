const TALL = stage.height > stage.width, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), film = document.getElementById("film"); film.width = W; film.height = H;   // paper, border and camera follow the stage
const C = film.getContext("2d"), TAU = Math.PI * 2;
const CX = W / 2, CY = H / 2, logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
const FONTS = { g: "Garamond", i: "italic Garamond", s: "Pinyon", b: "Archivo Black", n: "Barlow" };
const ready = Promise.all([LOGO && logo.decode(), ...["500 40px Garamond", "italic 500 40px Garamond", "40px Pinyon", "40px Archivo", "700 40px Barlow"].map((f) => document.fonts.load(f))]);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const out = (x) => 1 - (1 - clamp(x)) ** 4, both = (x) => { x = clamp(x); return x < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2; }, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = (x) => { x = clamp(x) - 1; return Math.max(0, 1 + 2.7 * x * x * x + 1.7 * x * x); };
const path = (b, stops, ease = both) => { let i = 0; while (i < stops.length - 2 && b >= stops[i + 1][0]) i++; const [p, q] = [stops[i], stops[i + 1]], k = ease((b - p[0]) / (q[0] - p[0])); return p.slice(1).map((v, j) => mix(v, q[j + 1], k)); };
// seconds to beats and back, along the beats as they were played
const beatAt = (t) => { let i = 0; while (i < BEATS.length - 2 && t >= BEATS[i + 1]) i++; return i + (t - BEATS[i]) / (BEATS[i + 1] - BEATS[i]); };
const timeAt = (b) => { const i = clamp(Math.floor(b), 0, BEATS.length - 2); return mix(BEATS[i], BEATS[i + 1], b - i); };
const box = (x, y, w, h, r = 0) => { C.beginPath(); C.roundRect(x, y, w, h, r); };
const fill = (c) => { C.fillStyle = c; C.fill(); }, line = (c, w) => { C.strokeStyle = c; C.lineWidth = w; C.stroke(); };
const inside = (f) => { C.save(); f(); C.restore(); };
const camera = (x, y, z) => { C.translate(W / 2, H / 2); C.scale(z, z); C.translate(-x, -y); };
const font = (size, kind = "g") => ({ g: `500 ${size}px Garamond`, i: `italic 500 ${size}px Garamond`, s: `${size}px Pinyon`, b: `${size}px Archivo`, n: `700 ${size}px Barlow` })[kind];
function words(s, x, y, size, colour, kind = "g", align = "left", room = 0) { if (room) size = fit(s, size, kind, room); C.font = font(size, kind); C.textAlign = align; C.textBaseline = "alphabetic"; C.fillStyle = colour; C.fillText(s, x, y); }
const wide = (s, size, kind = "g") => { C.font = font(size, kind); return C.measureText(s).width; };
const fit = (s, size, kind, room) => Math.min(size, size * room / wide(s, size, kind));
/** Words in lines of about the same length that fit `room`. */
const wrap = (s, size, kind, room) => { const set = (r) => { const l = [""]; for (const w of s.split(" ")) { const n = `${l.at(-1)} ${w}`.trim(); if (l.at(-1) && wide(n, size, kind) > r) l.push(w); else l[l.length - 1] = n; } return l; }; let best = set(room); for (let r = room * .97; best.length > 1 && r > 80; r *= .97) { const l = set(r); if (l.length > best.length || l.some((x) => wide(x, size, kind) > r)) break; best = l; } return best; };
/** The name, or the logo in its place, in the middle of x with its line at y. Gives back how wide it is. */
function title(x, y, size, room, draw = true) { if (LOGO) { const z = Math.min(room / logo.width, size * .72 / logo.height); if (draw) C.drawImage(logo, x - logo.width * z / 2, y - size * .15 - logo.height * z / 2, logo.width * z, logo.height * z); return logo.width * z; } const s = fit(NAME, size, "s", room); if (draw) words(NAME, x, y, s, INK, "s", "center"); return wide(NAME, s, "s"); }
const lift = (blur = 40, y = 16, a = .28) => { C.shadowColor = `rgba(8,24,18,${a})`; C.shadowBlur = blur; C.shadowOffsetY = y; };
// ---------------------------------------------------------------- stationery: a sheet of paper with an engraved frame
const kept = {};
function sheet(dark) {
  const id = dark ? "d" : "l"; if (!kept[id]) { const c = kept[id] = new OffscreenCanvas(W, H), g = c.getContext("2d"), r = g.createRadialGradient(W / 2, H / 2 - 40, 100, W / 2, H / 2, 1200);
    if (dark) { r.addColorStop(0, GREEN); r.addColorStop(1, DEEP); } else { r.addColorStop(0, "#fbf6ea"); r.addColorStop(1, "#efe5cf"); } g.fillStyle = r; g.fillRect(0, 0, W, H);
    let s = 7; const n = () => (s = s * 16807 % 2147483647) / 2147483647; g.lineWidth = 1; for (let i = 0; i < 2600; i++) { const x = n() * W, y = n() * H, a = n() * TAU, l = 6 + 16 * n(); g.strokeStyle = dark ? "rgba(255,255,255,.028)" : "rgba(120,90,40,.05)"; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    g.strokeStyle = GOLD; g.lineWidth = 3; const m = 44, k = 74; g.beginPath(); for (const [cx, cy, a] of [[m, m, 0], [W - m, m, 1], [W - m, H - m, 2], [m, H - m, 3]]) g.arc(cx, cy, k, Math.PI * (.5 - a * -.5), Math.PI * (0 + a * .5), true); g.closePath(); g.stroke(); g.lineWidth = 1.4; g.strokeRect(m + 22 + k * .0 + 26, m + 48, W - 2 * m - 96, H - 2 * m - 96);
    for (const [cx, cy] of [[m, m], [W - m, m], [W - m, H - m], [m, H - m]]) { g.beginPath(); g.arc(cx, cy, 14, 0, TAU); g.fillStyle = GOLD; g.fill(); g.beginPath(); g.arc(cx, cy, 25, 0, TAU); g.stroke(); } }
  C.drawImage(kept[id], 0, 0);
}
// a flourish, drawn from the middle outwards
function flourish(x, y, w, k, colour = GOLD) { if (k <= 0) return; inside(() => { C.translate(x, y); C.beginPath(); C.rect(-w * k, -80, 2 * w * k, 160); C.clip(); C.lineCap = "round"; for (const q of [-1, 1]) { C.beginPath(); C.moveTo(q * 16, 0); C.bezierCurveTo(q * w * .3, -44, q * w * .5, 42, q * w * .78, 6); C.bezierCurveTo(q * w * .98, -22, q * w * .92, -44, q * w * .84, -30); C.bezierCurveTo(q * w * .78, -18, q * w * .88, -8, q * w * .92, -16); line(colour, 3.5); } C.rotate(Math.PI / 4); C.fillStyle = colour; C.fillRect(-8, -8, 16, 16); }); }
// words come one after the other, each rises out of the line
function say(rows, x, y, size, b, at, o = {}) {
  const { step = .5, colour = CREAM, kind = "g", align = "center", lead = 1.12, gone = 999, room = pick(1760, 900) } = o; let i = 0; const need = Math.max(...rows.map((row) => row.reduce((a, s) => a + wide(s, size, kind) + size * .24, -size * .24))); size *= Math.min(1, room / need);
  rows.forEach((row, j) => { const gap = size * .24, ws = row.map((s) => wide(s, size, kind)), all = ws.reduce((a, c) => a + c + gap, -gap); let at_ = align === "center" ? x - all / 2 : x; row.forEach((s, q) => { const k = out((b - at - i * step) / 1.3), g = both((b - gone - i * .07) / .8); if (k > 0 && g < 1) inside(() => { C.globalAlpha *= k * (1 - g); words(s, at_, y + j * size * lead + 46 * (1 - k) - 40 * g, size, colour, kind); }); at_ += ws[q] + gap; i++; }); });
}
// ---------------------------------------------------------------- the white glove
function glove(x, y, s, o = {}) {
  const { press = 0, turn = 0, a = 1 } = o; inside(() => { C.globalAlpha *= a; C.translate(x, y); C.rotate(turn); C.scale(s * (1 - .1 * press), s * (1 - .1 * press)); C.lineJoin = C.lineCap = "round"; lift(26, 14, .35);
    // it points with (0, 0), the tip of the finger; the hand hangs below to the right
    C.beginPath(); C.moveTo(-15, 14); C.quadraticCurveTo(-15, -4, 1, -4); C.quadraticCurveTo(17, -4, 17, 14); C.lineTo(18, 74); C.quadraticCurveTo(22, 60, 36, 61); C.quadraticCurveTo(50, 62, 50, 78); C.quadraticCurveTo(56, 66, 68, 69); C.quadraticCurveTo(80, 72, 80, 86); C.quadraticCurveTo(86, 77, 96, 81); C.quadraticCurveTo(107, 86, 106, 100); C.lineTo(103, 142); C.quadraticCurveTo(99, 172, 84, 186); C.lineTo(14, 186); C.quadraticCurveTo(-4, 166, -18, 142); C.lineTo(-46, 106); C.quadraticCurveTo(-56, 90, -42, 82); C.quadraticCurveTo(-30, 77, -20, 90); C.lineTo(-15, 98); C.closePath(); fill("#fffdf8"); C.shadowColor = "transparent"; line(INK, 5.5);
    for (const q of [[18, 74, 18, 100], [50, 80, 50, 104], [80, 90, 80, 108]]) { C.beginPath(); C.moveTo(q[0], q[1]); C.lineTo(q[2], q[3]); line(INK, 5); } for (const q of [28, 48, 68]) { C.beginPath(); C.moveTo(q, 128); C.lineTo(q + 1, 158); line("#1b3a2e66", 4); }
    box(4, 184, 92, 26, 10); fill("#fffdf8"); line(INK, 5.5); box(-6, 208, 112, 90, 8); fill(WINE); line(INK, 5.5); for (const q of [232, 262]) { C.beginPath(); C.arc(86, q, 6, 0, TAU); fill(GOLD); } });
}
// ---------------------------------------------------------------- what the internet shows you: loud, in bad colours
function icon(kind, s, c = INK) {
  C.lineJoin = C.lineCap = "round"; inside(() => { C.scale(s, s);
    if (kind === "cookie") { C.beginPath(); C.arc(0, 0, 44, -.15, TAU - .75); C.quadraticCurveTo(24, -24, 40, -12); C.closePath(); fill("#c9792b"); line(c, 6); for (const [x, y, r] of [[-18, -14, 7], [10, 14, 8], [-14, 18, 5], [4, -24, 5], [26, 6, 4]]) { C.beginPath(); C.arc(x, y, r, 0, TAU); fill(c); } }
    else if (kind === "letter") { box(-46, -32, 92, 64, 8); fill("#fffdf8"); line(c, 6); C.beginPath(); C.moveTo(-44, -28); C.lineTo(0, 8); C.lineTo(44, -28); line(c, 6); }
    else if (kind === "sale") { box(-46, -32, 92, 64, 8); fill("#fffdf8"); line(c, 6); C.beginPath(); C.moveTo(-44, -28); C.lineTo(0, 8); C.lineTo(44, -28); line(c, 6); C.beginPath(); C.arc(40, -30, 25, 0, TAU); fill("#ff2020"); words(PIPS.sale, 40, -17, 36, "#fff", "b", "center", 40); }
    else if (kind === "bubble" || kind === "hi") { C.beginPath(); C.roundRect(-46, -40, 92, 66, 22); C.moveTo(-24, 24); C.lineTo(-30, 46); C.lineTo(-2, 25); fill("#fffdf8"); box(-46, -40, 92, 66, 22); line(c, 6); C.beginPath(); C.moveTo(-26, 26); C.lineTo(-30, 46); C.lineTo(-4, 26); fill("#fffdf8"); line(c, 6); words(PIPS[kind], 0, 7, 44, c, "b", "center", 80); }
    else if (kind === "star") { C.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 20 : 46, a = -Math.PI / 2 + i * Math.PI / 5; C.lineTo(Math.cos(a) * r, Math.sin(a) * r); } C.closePath(); fill(GOLD); line(c, 6); }
    else if (kind === "screen") { box(-46, -36, 92, 60, 8); fill("#fffdf8"); line(c, 6); C.beginPath(); C.moveTo(-10, -20); C.lineTo(16, -6); C.lineTo(-10, 8); C.closePath(); fill(c); C.beginPath(); C.moveTo(-22, 42); C.lineTo(22, 42); line(c, 6); }
    else if (kind === "form") { box(-36, -44, 72, 88, 8); fill("#fffdf8"); line(c, 6); for (const y of [-20, 2, 24]) { box(-24, y - 5, 10, 10, 2); fill(WINE); C.beginPath(); C.moveTo(-6, y); C.lineTo(22, y); line(c, 5); } }
    else if (kind === "bell") { C.beginPath(); C.moveTo(-38, 22); C.quadraticCurveTo(-26, 12, -26, -10); C.arc(0, -10, 26, Math.PI, 0); C.quadraticCurveTo(26, 12, 38, 22); C.closePath(); fill(GOLD); line(c, 6); C.beginPath(); C.arc(0, 34, 8, 0, TAU); fill(c); }
    else if (kind === "wheel") { for (let i = 0; i < 8; i++) { C.beginPath(); C.moveTo(0, 0); C.arc(0, 0, 44, i * TAU / 8, (i + 1) * TAU / 8); C.closePath(); fill(NEON[i % 5]); } C.beginPath(); C.arc(0, 0, 44, 0, TAU); line(c, 6); C.beginPath(); C.arc(0, 0, 8, 0, TAU); fill(c); } });
}
const TINT = (kind) => NEON[Math.max(0, TILES.indexOf(kind)) % NEON.length];
function tile(kind, x, y, s, turn = 0) { inside(() => { C.translate(x, y); C.rotate(turn); C.scale(s, s); inside(() => { lift(30, 12, .35); box(-85, -85, 170, 170, 40); fill(TINT(kind)); }); box(-85, -85, 170, 170, 40); line("#ffffff", 7); icon(kind, 1.25, "#111"); }); }
function button(s, x, y, size, colour, k = 1, turn = 0, room = 0) { if (k <= 0) return; if (room) size *= Math.min(1, room / (wide(s, size, "b") + size * 1.3)); inside(() => { C.translate(x, y); C.rotate(turn); C.scale(k, k); const w = wide(s, size, "b") + size * 1.3, h = size * 1.75; inside(() => { lift(24, 10, .4); box(-w / 2, -h / 2, w, h, size * .4); fill(colour); }); box(-w / 2, -h / 2, w, h, size * .4); line("#111", size * .07); words(s, 0, size * .36, size, "#111", "b", "center"); }); }
// a wicker basket, in two halves so that things can fall between them
function basket(x, y, s, half) { inside(() => { C.translate(x, y); C.scale(s, s); if (half === "back") { C.beginPath(); C.ellipse(0, -110, 118, 26, 0, 0, TAU); fill("#5a3f16"); line(GOLD, 7); return; }
  C.beginPath(); C.moveTo(-118, -110); C.quadraticCurveTo(-104, 10, -84, 110); C.quadraticCurveTo(0, 134, 84, 110); C.quadraticCurveTo(104, 10, 118, -110); C.ellipse(0, -110, 118, 26, 0, 0, Math.PI); C.closePath(); fill("#b98a35"); C.save(); C.clip(); C.lineWidth = 6; for (let r = 0; r < 9; r++) for (let q = -8; q < 9; q++) if ((r + q) & 1) { C.fillStyle = "#8f6722"; const w = 27 - r * 1.0; C.fillRect(q * w - w / 2, -92 + r * 25 + 12 * Math.sqrt(Math.max(0, 1 - (q / 5) ** 2)), w - 4, 20); } C.restore(); C.beginPath(); C.moveTo(-118, -110); C.quadraticCurveTo(-104, 10, -84, 110); C.quadraticCurveTo(0, 134, 84, 110); C.quadraticCurveTo(104, 10, 118, -110); line("#5a3f16", 5); C.beginPath(); C.ellipse(0, -110, 118, 26, 0, 0, Math.PI); line(GOLD, 14); }); }
function calling(s, x, y, w, k = 1, turn = 0, size = .165) { if (k <= 0) return; inside(() => { C.translate(x, y); C.rotate(turn); C.scale(k, k); const h = w * .56; inside(() => { lift(50, 22, .4); box(-w / 2, -h / 2, w, h, 10); fill("#fdf8ec"); }); box(-w / 2 + w * .03, -h / 2 + w * .03, w * .94, h - w * .06, 6); line(GOLD, w * .005); words(s, 0, w * size * .24, w * size, INK, "s", "center", w * .88); flourish(0, h * .3, w * .22, 1); }); }
function toggle(x, y, w, on) { const h = w * .56; box(x - w / 2, y - h / 2, w, h, h / 2); fill(on > .5 ? "#ff2fa0" : "#cdc3a8"); C.beginPath(); C.arc(x + (on - .5) * (w - h), y, h * .38, 0, TAU); fill("#fffdf8"); }
function seal(x, y, s, k) { if (k <= 0) return; inside(() => { C.translate(x, y); C.scale(s * k, s * k); C.rotate(-.12); lift(26, 12, .4); C.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, r = 100 + 7 * Math.sin(a * 5 + 1) + 5 * Math.sin(a * 9); C.lineTo(Math.cos(a) * r, Math.sin(a) * r); } C.closePath(); fill(WINE); C.shadowColor = "transparent"; C.beginPath(); C.arc(0, 0, 76, 0, TAU); line("#6b1024", 7); C.beginPath(); C.arc(-3, -3, 76, Math.PI, Math.PI * 1.6); line("#c0475e", 4); words(SEAL, 4, 30, 96, "#6b1024", "s", "center", 130); words(SEAL, 0, 26, 96, "#e7a9b4", "s", "center", 130); }); }
