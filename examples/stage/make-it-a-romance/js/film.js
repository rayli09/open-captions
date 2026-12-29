// ---------------------------------------------------------------- the film: a cold mail, three pages of an old romance comic, a camera that goes from panel to panel
import * as W from "./words.js";
import { PAGES, paint, words, cut, tears, PW } from "./comic.js";
const BAR = .6, FPS = 30, END = 58, c = document.getElementById("film"), ratio = devicePixelRatio || 1, X = innerWidth, Y = innerHeight; c.width = X * ratio; c.height = Y * ratio;
const G = c.getContext("2d"), TALL = Y > X, pick = (w, t) => (TALL ? t : w), U = Math.min(X, Y) / 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, back = (x) => { if (x <= 0) return 0; x = clamp(x) - 1; return 1 + 2.6 * x * x * x + 1.6 * x * x; };
const { RED, TEAL, YELLOW, INK, PAPER } = W;
// ---- the plan, in bars. A stop on a page: [bar, panel, how much of the picture it fills, turn]; "page" is the whole page
const OPEN = 9, TURN = [22.9, 36], PLAN = [
  { from: OPEN, to: TURN[0], back: TEAL, stops: [[9, "splash", .99, 0], [12, "cry", .98, -.02], [14.5, "worry", .98, .015], [17, "sob", .98, -.02], [19, "page", .93, -.05]] },
  { from: TURN[0], to: TURN[1], back: YELLOW, stops: [[22, "page", .93, -.05], [24.35, "phone", .98, .015], [26.2, "car", .98, -.015], [28.2, "drive", .98, .02], [30.2, "kiss", .98, -.025], [32.4, "page", .93, .045]] },
  { from: TURN[1], to: 50, back: RED, stops: [[35, "page", .93, .045], [37.45, "boss", .98, -.015], [39.3, "pow", .98, .03], [40.9, "shock", .98, -.02], [42.7, "moon", .98, .012], [45.4, "walk", .98, -.012], [47.8, "page", .93, -.04]] },
];
// when each balloon speaks, in bars after the camera arrives
const LATE = { splash: [.9], cry: [.3], worry: [.15, 1.05], sob: [.25], phone: [0, .5], face: [.4, .4], car: [.1, .9], drive: [.05, .75], kiss: [.35], stare: [0], boss: [.25, 1.05], pow: [.35], shock: [.1, .75], moon: [0, .75, 1.35], walk: [.15, .85, 1.45], peck: [0] };
const WHEN = {}; PLAN.forEach((p, i) => { const all = PAGES[i].panels; p.stops.forEach(([b, n]) => { if (n !== "page") WHEN[n] = b; }); all.forEach((q) => (WHEN[q.name] ??= p.stops[1][0] + .6)); });
const rect = (i, n) => { const P = PAGES[i]; if (n === "page") return { x: PW / 2, y: P.h / 2, w: PW, h: P.h }; const q = P.panels.find((a) => a.name === n); return { x: q.x + q.w / 2, y: q.y + q.h / 2, w: q.w, h: q.h }; };
function camera(i, b) {
  const S = PLAN[i].stops; let k = 0; while (k + 1 < S.length && b >= S[k + 1][0] - .28) k++;
  const see = (j) => { const [b0, n, f, r] = S[j], a = rect(i, n), next = S[j + 1]?.[0] ?? b0 + 3, p = clamp((b - b0) / (next - b0), -.4, 1.4); let z = Math.min(X * pick(.96, n === "page" ? .9 : .97) / a.w, Y * pick(f, n === "page" ? .74 : .86) / a.h);
    if (n !== "page" && TALL) z = Math.max(z, Math.min(X * 1.0 / a.w, Y * .62 / a.h)); let y = a.y; if (n === "splash" && !TALL) { z = X * .93 / a.w; y = mix(a.y - a.h / 2 + Y * .485 / z, a.y + a.h / 2 - Y * .56 / z, .20 * ease((b - b0 - .9) / 1.8)); }
    const wide = n === "page" && !TALL ? 1.02 : 1; const jolt = n === "pow" ? Math.exp(-Math.max(0, b - b0) * 5) * (b > b0 - .05 ? 1 : 0) * 16 : 0; y += jolt * Math.sin(b * 41); return { x: a.x + jolt * Math.cos(b * 53), y, z: Math.log(z * wide * (1 + .045 * p)), r: r * (1 - .55 * p) }; };
  const now = see(k); if (k === 0) return now; const was = see(k - 1), p = clamp((b - S[k][0] + .28) / .56), e = p < .5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2; const o = {}; for (const q in now) o[q] = mix(was[q], now[q], e); o.z -= Math.sin(p * Math.PI) * .10; return o;
}
// ---- dots, as in the cheapest colour printing: a grid turned by a quarter of a right angle
function dots(colour, step, size, x = 0, y = 0) { G.fillStyle = colour; G.save(); G.translate(X / 2, Y / 2); G.rotate(.35); G.beginPath(); const R = Math.hypot(X, Y) / 2 + step; for (let i = -Math.ceil(R / step); i <= R / step; i++) for (let j = -Math.ceil(R / step); j <= R / step; j++) { const u = (i + (j & 1) / 2) * step, v = j * step * .866, r = typeof size === "function" ? size(u, v) : size; if (r > .2) { G.moveTo(u + r, v); G.arc(u, v, r, 0, TAU); } } G.fill(); G.restore(); }
function wall(colour, b) { G.fillStyle = colour; G.fillRect(0, 0, X, Y); dots("rgba(29,21,18,.10)", 34 * U, 9.5 * U); }
const seen = [];
function flat(i, b, view, lit = 1) {       // a page as it lies there, with the words that were already said
  const P = PAGES[i]; G.save(); G.translate(X / 2, Y / 2); G.rotate(view.r); const z = Math.exp(view.z); G.scale(z, z); G.translate(-view.x, -view.y);
  G.fillStyle = "rgba(20,10,8,.34)"; G.fillRect(16, 20, PW, P.h); G.drawImage(P.canvas, 0, 0, PW, P.h); G.drawImage(P.canvas, 0, 0, PW, P.h);
  for (const q of P.panels) { const s = b - WHEN[q.name]; if (s < -.2) continue; q.live?.(G, q, s * BAR, b); words(G, q, (j) => b - WHEN[q.name] - LATE[q.name][j]); } G.restore();
}
function whole(i) { if (seen[i]) return seen[i]; const P = PAGES[i], k = P.canvas.width / PW, a = new OffscreenCanvas(P.canvas.width, P.canvas.height), g = a.getContext("2d"); g.drawImage(P.canvas, 0, 0); g.scale(k, k); for (const q of P.panels) { q.live?.(g, q, 9, 99); words(g, q, () => 9); } return (seen[i] = a); }
// ---- paper that turns: the page is cut in thin strips, laid round a roll that runs from the right edge to the left. Behind it lies the next page
function turn(i, p, view) {
  const P = PAGES[i], src = whole(i), k = src.width / PW, z = Math.exp(view.z), r = mix(250, 330, p), fold = mix(PW + 60, -r * 3.4, p), N = 220, step = PW / N, all = [];
  for (let j = 0; j < N; j++) { const x = j * step, u = x - fold; if (u <= 0) { all.push([x, 0, x, step, 0]); continue; } const a = u / r; if (a < Math.PI) all.push([fold + r * Math.sin(a), r * (1 - Math.cos(a)), x, step * Math.cos(a), a]); else all.push([fold - (u - Math.PI * r), 2 * r, x, -step, Math.PI]); }
  G.save(); G.translate(X / 2, Y / 2); G.rotate(view.r); G.scale(z, z); G.translate(-view.x, -view.y);
  { const e = clamp(fold + r, 0, PW), g = G.createLinearGradient(e - 40, 0, e + 300, 0); g.addColorStop(0, "rgba(20,10,8,.5)"); g.addColorStop(1, "rgba(20,10,8,0)"); G.fillStyle = g; G.fillRect(Math.max(0, e - 40), 0, Math.min(PW, e + 300) - Math.max(0, e - 40), P.h); }
  all.sort((a, b) => a[1] - b[1]);
  for (const [x, h, s, w, a] of all) { const m = 1 + h * .00022, cy = P.h / 2, y = cy - cy * m - h * .05, X0 = PW / 2 + (x - PW / 2) * m, ww = Math.abs(w) * m + 1.1, x0 = w < 0 ? X0 - ww : X0; if (ww < 1.15 && a > 0) continue;
    if (a <= Math.PI / 2) { G.drawImage(src, s * k, 0, step * k, src.height, x0, y, ww, P.h * m); if (a > 0) { G.fillStyle = `rgba(29,16,10,${.34 * Math.sin(a) ** 2})`; G.fillRect(x0, y, ww, P.h * m); } }
    else { G.fillStyle = PAPER; G.fillRect(x0, y, ww, P.h * m); G.globalAlpha = .10; G.drawImage(src, s * k, 0, step * k, src.height, x0, y, ww, P.h * m); G.globalAlpha = 1; G.fillStyle = `rgba(29,16,10,${.26 + .16 * (1 - Math.abs(Math.cos(a))) })`; G.fillRect(x0, y, ww, P.h * m); } }
  G.restore();
}
// ---- before the comic: a mail as grey as they come
const font = (s, w = 500) => `${w} ${s}px Inter`; const round = (x, y, w, h, r) => { G.beginPath(); G.roundRect(x, y, w, h, r); };
function lines(text, width) { const o = []; let l = ""; for (const w of text.split(" ")) { const n = l ? l + " " + w : w; if (l && G.measureText(n).width > width) { o.push(l); l = w; } else l = n; } o.push(l); return o; }
function fit(text, size, width, f) { G.font = f(size); const w = G.measureText(text).width; if (w > width) { size *= width / w; G.font = f(size); } return size; }
function mail(b) {
  G.fillStyle = "#e9eaec"; G.fillRect(0, 0, X, Y); const M = W.MAIL, w = pick(1180, 940) * U, p = out(b / .8), x = X / 2 - w / 2, h = pick(620, 800) * U, y = Y / 2 - h / 2 + (1 - p) * 60 * U; const s = pick(1, 1.18) * U;
  G.shadowColor = "rgba(30,34,40,.16)"; G.shadowBlur = 50 * U; G.shadowOffsetY = 18 * U; G.fillStyle = "#fff"; round(x, y, w, h, 18 * U); G.fill(); G.shadowColor = "transparent"; G.textBaseline = "alphabetic"; G.textAlign = "left";
  const px = x + 64 * U; let yy = y + 96 * s; G.fillStyle = "#2b2f36"; fit(M.subject, 46 * s, w - 128 * U, (z) => font(z, 650)); G.fillText(M.subject, px, yy); yy += 62 * s; G.fillStyle = "#8b919b"; G.font = font(27 * s); G.fillText(`${M.from}   to   ${M.to}`, px, yy); yy += 40 * s; G.fillStyle = "#e6e8eb"; G.fillRect(px, yy, w - 128 * U, 2 * U); yy += 68 * s;
  G.fillStyle = "#6d737d"; G.font = font(33 * s, 450); const L = lines(M.body, w - 128 * U); L.forEach((l) => { G.fillText(l, px, yy); yy += 52 * s; });
  const q = back((b - 1.6) / .6); if (q > 0) { G.save(); G.font = font(30 * s, 600); const tw = G.measureText(M.read).width + 60 * s; G.translate(px + tw / 2, y + h - 78 * s); G.scale(q, q); G.fillStyle = "#eef0f2"; round(-tw / 2, -32 * s, tw, 64 * s, 32 * s); G.fill(); G.fillStyle = "#5b616b"; G.textAlign = "center"; G.fillText(M.read, 0, 11 * s); G.restore(); }
}
function cold(b) {     // two lines, a button, a pointer
  G.fillStyle = "#e9eaec"; G.fillRect(0, 0, X, Y); const go = ease((b - 2.3) / .5), size = pick(150, 128) * U; G.textAlign = "center"; G.textBaseline = "alphabetic"; G.fillStyle = "#2b2f36"; const y0 = Y / 2 - pick(150, 190) * U * go;
  const z = Math.min(...W.COLD.map((l) => fit(l, size, X * .86, (q) => font(q, 650)))); W.COLD.forEach((l, i) => { const p = out((b - i * .5) / .5); G.globalAlpha = p; G.font = font(z, 650); G.fillText(l, X / 2, y0 + (i - .5) * z * 1.12 + z * .36 + (1 - p) * 40 * U); }); G.globalAlpha = 1;
  const p = back((b - 2.5) / .6), press = b > 4.15 ? .94 : 1; if (p > 0) { G.save(); G.translate(X / 2, Y / 2 + pick(210, 200) * U); G.scale(p * press, p * press); const s = fit(W.BUTTON, 58 * U, X * .62, (q) => font(q, 650)), w = G.measureText(W.BUTTON).width + 190 * U; G.fillStyle = b > 4.15 ? "#a82421" : RED; round(-w / 2, -70 * U, w, 140 * U, 70 * U); G.fill();
    G.fillStyle = "#fff"; G.save(); G.translate(-w / 2 + 78 * U, 2 * U); G.scale(U * 1.25, U * 1.25); G.beginPath(); G.moveTo(0, 18); G.bezierCurveTo(-34, -4, -18, -30, 0, -13); G.bezierCurveTo(18, -30, 34, -4, 0, 18); G.fill(); G.restore(); G.textBaseline = "middle"; G.fillText(W.BUTTON, 34 * U, 3 * U); G.restore();
    const m = ease((b - 2.9) / 1.1), mx = mix(X * .95, X / 2 + 120 * U, m), my = mix(Y * 1.02, Y / 2 + pick(222, 212) * U, m); G.save(); G.translate(mx, my); G.scale(2.5 * U * press, 2.5 * U * press); G.beginPath(); [[0, 0], [0, 26], [6.5, 20.5], [10.8, 30], [15, 28], [10.8, 18.8], [19, 18.4]].forEach(([a, d], i) => (i ? G.lineTo(a, d) : G.moveTo(a, d))); G.closePath(); G.fillStyle = "#16181c"; G.strokeStyle = "#fff"; G.lineWidth = 2; G.fill(); G.stroke(); G.restore(); }
}
// a card on which the next update is typed, and the stamp on a page that people did read
function ask(text, s) {       // s: bars since the card came; it leaves by itself after 2.3
  const p = back(s / .5) * (1 - ease((s - 1.8) / .3)); if (p <= 0) return; const w = pick(1120, 960) * U, h = pick(230, 300) * U; G.save(); G.translate(X / 2, Y / 2 + (1 - Math.min(1, p)) * Y * .35); G.scale(mix(.8, 1, p), mix(.8, 1, p)); G.globalAlpha = clamp(p * 1.6); G.shadowColor = "rgba(20,10,8,.45)"; G.shadowBlur = 60 * U; G.shadowOffsetY = 22 * U; G.fillStyle = "#fff"; round(-w / 2, -h / 2, w, h, 30 * U); G.fill(); G.shadowColor = "transparent";
  G.font = font(pick(52, 56) * U, 550); const all = lines(text, w - 130 * U), n = Math.floor(clamp((s - .35) / 1.1) * text.length), lh = pick(66, 72) * U; let left = n; G.fillStyle = "#24272d"; G.textAlign = "left"; G.textBaseline = "middle"; let cx = 0, cy = 0; all.forEach((l, i) => { const y = (i - (all.length - 1) / 2) * lh, t = l.slice(0, Math.max(0, left)); G.fillText(t, -w / 2 + 65 * U, y); if (left >= 0) { cx = -w / 2 + 65 * U + G.measureText(t).width; cy = y; } left -= l.length + 1; });
  G.fillStyle = RED; G.fillRect(cx + 6 * U, cy - 30 * U, 5 * U, 58 * U); G.restore();
}
let RUB;
function stamp(text, s, tilt, on = 1) { if (s <= 0) return; const p = clamp(s / .16), z = mix(1.9, 1, p * p) * (1 + .04 * Math.max(0, 1 - Math.abs(s - .24) * 9)); G.save(); G.translate(X / 2, Y * pick(.52, .46)); G.rotate(tilt); G.scale(z, z); G.globalAlpha = clamp(p * 1.5) * on; const size = fit(text.toUpperCase(), pick(150, 132) * U, X * pick(.72, .78), (q) => `400 ${q}px Bangers`), w = G.measureText(text.toUpperCase()).width + 110 * U, h = size * 1.42;
  const a = (RUB ??= {})[text] ??= (() => { const o = new OffscreenCanvas(Math.ceil((w + 40 * U) * ratio), Math.ceil((h + 40 * U) * ratio)), g = o.getContext("2d"); g.scale(ratio, ratio); g.translate(w / 2 + 20 * U, h / 2 + 20 * U); g.fillStyle = PAPER; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 16 * U); g.fill(); g.strokeStyle = g.fillStyle = RED; g.lineWidth = 13 * U; g.stroke(); g.lineWidth = 4 * U; g.beginPath(); g.roundRect(-w / 2 + 16 * U, -h / 2 + 16 * U, w - 32 * U, h - 32 * U, 8 * U); g.stroke(); g.font = `400 ${size}px Bangers`; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(text.toUpperCase(), 0, size * .36);
    g.globalCompositeOperation = "source-atop"; g.fillStyle = PAPER; let q = 7; const R = () => (q = (q * 16807) % 2147483647) / 2147483647; g.globalAlpha = .8; for (let i = 0; i < 900; i++) { g.beginPath(); g.arc((R() - .5) * w, (R() - .5) * h, (.5 + 2.4 * R() ** 4) * U, 0, TAU); g.fill(); } return o; })(); G.shadowColor = "rgba(20,10,8,.35)"; G.shadowBlur = 30 * U * (2 - p); G.shadowOffsetY = 10 * U; G.drawImage(a, -a.width / 2 / ratio, -a.height / 2 / ratio, a.width / ratio, a.height / ratio); G.restore(); }
// ---- the end: the name on the cover it deserves
let LOGOTYPE;
function end(s) {
  G.fillStyle = RED; G.fillRect(0, 0, X, Y); const cx = pick(X * .72, X / 2), cy = pick(Y * .52, Y * .66); G.save(); G.translate(cx, cy); G.rotate(s * .012); G.globalAlpha = .16; G.fillStyle = PAPER; for (let i = 0; i < 22; i++) { G.beginPath(); G.moveTo(0, 0); G.arc(0, 0, X + Y, i / 22 * TAU, (i + .5) / 22 * TAU); G.fill(); } G.restore(); dots("rgba(29,21,18,.13)", 30 * U, (u, v) => clamp(Math.hypot(u, v) / (900 * U) - .35, 0, 1) * 12 * U);
  // she looks out of her own panel
  { const q = back(s / .6) * (1 + .008 * s), w = pick(860, 960) * U, h = pick(800, 1010) * U, k = cut.cry.image, z = w * pick(1, 1.07) / k.width; G.save(); G.translate(pick(X * .745, X * .5), pick(Y * .565, Y * .665)); G.rotate(.035 - .004 * s); G.scale(q, q); G.fillStyle = "rgba(20,10,8,.4)"; G.fillRect(-w / 2 + 20 * U, -h / 2 + 22 * U, w, h); G.fillStyle = TEAL; G.fillRect(-w / 2, -h / 2, w, h); G.save(); G.beginPath(); G.rect(-w / 2, -h / 2, w, h); G.clip(); G.fillStyle = "rgba(243,220,180,.5)"; G.beginPath(); for (let i = -22; i < 23; i++) for (let j = -22; j < 23; j++) { const u = (i + (j & 1) / 2) * 30 * U, v = j * 26 * U, r = 11 * U * clamp(.95 - (v + h / 2) / h); if (r > .3) { G.moveTo(u + r, v); G.arc(u, v, r, 0, TAU); } } G.fill(); G.restore();
    G.strokeStyle = INK; G.lineWidth = 9 * U; G.strokeRect(-w / 2, -h / 2, w, h); G.save(); G.beginPath(); G.rect(-w / 2, -h, w, h * 1.5); G.clip(); G.translate(-k.width * z / 2, h / 2 + pick(65, 0) * U - k.height * z); G.drawImage(k, 0, 0, k.width * z, k.height * z); tears([[137, 552, 760, .5], [272, 548, 760, .9, 6]], 9)(G, { x: 0, y: 0, w: k.width * z, h: k.height * z, k: k.width * z / 363 }, s * BAR); G.restore();
    G.strokeStyle = INK; G.lineWidth = 9 * U; G.beginPath(); G.moveTo(-w / 2, -h * .02); G.lineTo(-w / 2, h / 2); G.lineTo(w / 2, h / 2); G.lineTo(w / 2, -h * .02); G.stroke(); G.restore(); }
  const x = pick(X * .045, X / 2), y = pick(Y * .47, Y * .20), wide = pick(X * .445, X * .88); G.textAlign = pick("left", "center"); G.textBaseline = "alphabetic"; const p = back((s - .25) / .55);
  if (p > 0) { G.save(); G.translate(x, y); G.rotate(-.045); G.scale(p, p); if (LOGOTYPE) { const q = Math.min(wide / LOGOTYPE.width, 230 * U / LOGOTYPE.height), w = LOGOTYPE.width * q, h = LOGOTYPE.height * q; G.drawImage(LOGOTYPE, pick(0, -w / 2), -h, w, h); } else { fit(W.NAME, pick(210, 200) * U, wide, (q) => `400 ${q}px Lobster`); G.lineJoin = "round"; G.fillStyle = INK; for (let i = 10; i > 0; i--) G.fillText(W.NAME, i * .9 * U, i * U); G.strokeStyle = INK; G.lineWidth = 16 * U; G.strokeText(W.NAME, 0, 0); G.fillStyle = "#fff3d6"; G.fillText(W.NAME, 0, 0); } G.restore(); }
  const q = out((s - 1.1) / .5); if (q > 0) { G.globalAlpha = q; fit(W.LINE, pick(56, 62) * U, wide - 50 * U, (a) => `700 ${a}px Kalam`); const w = G.measureText(W.LINE).width + 50 * U, h = 92 * U, yy = y + pick(92, 80) * U + (1 - q) * 30 * U; G.save(); G.translate(pick(x - 4 * U, X / 2 - w / 2), yy); G.rotate(-.012); G.fillStyle = YELLOW; G.strokeStyle = INK; G.lineWidth = 6 * U; G.beginPath(); G.rect(0, 0, w, h); G.fill(); G.stroke(); G.fillStyle = INK; G.textAlign = "left"; G.fillText(W.LINE, 25 * U, h * .68); G.restore(); G.globalAlpha = 1; }
}
// ---- one picture
function draw(b) {
  G.setTransform(ratio, 0, 0, ratio, 0, 0); G.globalAlpha = 1; G.textAlign = "left";
  if (b < 4) return mail(b); if (b < 8.7) return cold(b - 4);
  if (b < 50.2) {
    const i = b < TURN[0] ? 0 : b < TURN[1] ? 1 : 2, P = PLAN[i], since = b - P.from, prev = PLAN[i - 1], T = prev ? clamp((since) / 1.15) : 1; const old = prev && T < 1, view = old ? camera(i - 1, b) : camera(i, b);
    if (old) { wall(prev.back, b); G.globalAlpha = ease(T); wall(P.back, b); G.globalAlpha = 1; } else wall(P.back, b);
    if (old) { const v = camera(i, b), a = rect(i - 1, "page"), o = rect(i, "page"), e = ease(T); const m = { x: mix(view.x, v.x, e), y: mix(view.y, v.y, e), z: mix(view.z, v.z, e), r: mix(view.r, v.r, e) }; flat(i, b, m); const under = { ...m, y: m.y - o.y + a.y }; turn(i - 1, T * T * (3 - 2 * T) * .92 + T * .08, under); }
    else flat(i, b, view);
    if (i === 0 && b < 21.4) stamp(W.STAMPS[0], b - 19.45, -.10, clamp((21.35 - b) / .3)); if (i === 1 && b < 34.5) stamp(W.STAMPS[1], b - 32.75, .08, clamp((34.45 - b) / .3)); if (i === 2 && !old) stamp(W.STAMPS[2], b - 48.2, -.07);
    if (b > 20.9 && b < 23.4) ask(W.ASKS[0], b - 20.85); if (b > 33.9 && b < 36.6) ask(W.ASKS[1], b - 33.95);
    if (b < OPEN + .5) { const p = (b - 8.7) / .7, D = Math.hypot(X, Y) / 2; G.save(); G.globalCompositeOperation = "destination-in"; const s = 70 * U; dots("#000", s, (u, v) => clamp(p * 2.1 - Math.hypot(u, v - 0) / D * 1.0) * s * .72); G.restore(); G.globalCompositeOperation = "destination-over"; G.fillStyle = "#e9eaec"; G.fillRect(0, 0, X, Y); G.globalCompositeOperation = "source-over"; }
    if (b > 49.6) { const p = (b - 49.6) / .6, D = Math.hypot(X, Y) / 2, s = 70 * U; dots(RED, s, (u, v) => clamp(p * 2.1 - Math.hypot(u, v) / D) * s * .72); }
    return;
  }
  end(b - 50.2);
}
const load = (f) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = f; });
const ready = (async () => { await Promise.all([["Kalam", "kalam", "700"], ["Lobster", "lobster", "400"], ["Bangers", "bangers", "400"], ["Inter", "inter", "100 900"]].map(async ([n, f, w]) => document.fonts.add(await new FontFace(n, `url(assets/fonts/${f}.woff2)`, { weight: w }).load()))); if (W.LOGO) LOGOTYPE = await load(`assets/${W.LOGO}`); await paint(load); })();
// a fast camera leaves a trail: a picture is the middle of up to twelve moments, more the faster the page moves
const SUM = document.createElement("canvas"); let B;
const fast = (b) => { if (b < 8.7 || b > 50) return 1; const i = b < TURN[0] ? 0 : b < TURN[1] ? 1 : 2; const a = camera(i, b), d = camera(i, b + 1 / FPS / BAR * .6), z = Math.exp(a.z); let v = Math.hypot(a.x - d.x, a.y - d.y) * z + Math.abs(a.z - d.z) * X * .4; if (b - PLAN[i].from < 1.15 && i) v = Math.max(v, 40); return v < 5 ? 1 : v < 14 ? 4 : v < 40 ? 8 : v < 110 ? 16 : 32; };
stage.draw(async (t) => { await ready; t = Math.round(t * FPS) / FPS; const b = t / BAR, n = fast(b); if (n === 1) return draw(b); const w = c.width, h = c.height; B ??= new Float32Array(w * h * 3); B.fill(0); for (let k = 0; k < n; k++) { draw(b + k / n * .6 / FPS / BAR); const d = G.getImageData(0, 0, w, h).data; for (let i = 0, j = 0; i < d.length; i += 4, j += 3) { B[j] += d[i]; B[j + 1] += d[i + 1]; B[j + 2] += d[i + 2]; } } const o = G.createImageData(w, h), D = o.data; for (let i = 0, j = 0; i < D.length; i += 4, j += 3) { D[i] = B[j] / n; D[i + 1] = B[j + 1] / n; D[i + 2] = B[j + 2] / n; D[i + 3] = 255; } G.putImageData(o, 0, 0); });
stage.score(async (audio) => { const s = audio.createBufferSource(); s.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/score.mp3")).arrayBuffer()); s.connect(audio.destination); s.start(0); });
