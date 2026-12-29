// A shop for anything. One window (`shop`) is drawn either as lines or filled in, so the same code makes the drawing that becomes a page. All in beats.
const film = document.getElementById("film"), TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), X0 = W / 2, Y0 = H / 2, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, into = (x) => clamp(x) ** 2.6, spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(6.5 * x);
const CREAM = "#fff6e6", INK = "#23160f", BASE = SHOPS[0].back, WHITE = "#ffffff", GREY = "#efeae1", WW = 1400, WH = 780, SIDE = 380;
// In a tall picture the talk stands above the page and not beside it: a window is BW wide and BH high, and its page moves by PX, PY.
const BW = pick(WW, 1020), BH = pick(WH, 1306), PX = pick(0, -380), PY = pick(0, 526), NEAR = pick([268, 175, 2.75], [330, 541, 1.6]), HOME = pick([845, 305], [510, 670]);
const art = async (src) => { if (!src) return null; const i = new Image(); i.src = src; await i.decode(); return i; }; let logo = null, mark = null;
const boot = Promise.all([art(LOGO).then((i) => { logo = i; }), art(SIGN).then((i) => { mark = i; }), ...["bagel", "shrikhand", "gloock", "chango", "courier", "anton"].map((f) => document.fonts.load(`700 60px ${f}`)), document.fonts.load("500 60px gabarito"), document.fonts.load("800 60px gabarito")]); const G = {};
const pictures = Promise.all(Object.keys(CELLS).map(async (k) => { const i = new Image(); i.src = `assets/goods/${k}.webp`; await i.decode(); G[k] = i; }));
const tint = (a, b, k) => { const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], clamp(k)))).join()})`; };
function thing(k, i, x, y, size, { turn = 0, wide = 1, tall = 1, alpha = 1 } = {}) { // stands with its feet at x, y
  let c = CELLS[k][i]; if (!c) c = CELLS[k].find((q) => q); const s = size / c[6]; g.save(); g.globalAlpha *= alpha; g.translate(x, y); g.rotate(turn); g.scale(s * wide, s * tall); g.drawImage(G[k], c[0], c[1], c[2], c[3], c[4], c[5], c[2], c[3]); g.restore();
}
// ---- lines or colours: `M.line` says how far the lines are drawn, `M.full` how solid the colours are
const M = { line: 0, full: 1, pen: CREAM, thin: 3 };
function box(x, y, w, h, r, fill) {
  g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (M.full > 0 && fill) { g.save(); g.globalAlpha *= M.full; g.fillStyle = fill; g.fill(); g.restore(); }
  if (M.line > 0 && M.full < 1) { const p = 2 * (w + h); g.save(); g.globalAlpha *= 1 - M.full; g.strokeStyle = M.pen; g.lineWidth = M.thin; g.setLineDash(M.line < 1 ? [p * M.line, p] : []); g.stroke(); g.restore(); }
}
function type(s, x, y, size, font, fill, align = "left", weight = 500) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = "alphabetic"; if (M.full > 0) { g.save(); g.globalAlpha *= M.full; g.fillStyle = fill; g.fillText(s, x, y); g.restore(); }
  if (M.line > 0 && M.full < 1) { g.save(); g.globalAlpha *= 1 - M.full; if (size > 60) { g.strokeStyle = M.pen; g.lineWidth = M.thin; g.setLineDash(M.line < 1 ? [260 * M.line, 260] : []); g.strokeText(s, x, y); } else { const w = g.measureText(s).width * M.line, l = align === "left" ? x : align === "right" ? x - w : x - w / 2; g.fillStyle = M.pen; g.globalAlpha *= .55; g.beginPath(); g.roundRect(l, y - size * .42, w, 4, 2); g.fill(); } g.restore(); }
}
function star(x, y, r, fill) { if (M.full <= 0) return; g.save(); g.globalAlpha *= M.full; g.fillStyle = fill; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -TAU / 4 + i * TAU / 10, q = i % 2 ? r * .45 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.fill(); g.restore(); }
// ---- the sign: a shop front in a rounded square
function front(s) { // its lines, in a square of 100
  g.beginPath(); g.roundRect(-50 * s, -50 * s, 100 * s, 100 * s, 24 * s); g.moveTo(-31 * s, -26 * s); g.lineTo(31 * s, -26 * s); g.lineTo(37 * s, -4 * s);
  for (let i = 0; i < 4; i++) g.arc((27.75 - i * 18.5) * s, -4 * s, 9.25 * s, 0, Math.PI); g.lineTo(-31 * s, -26 * s); g.moveTo(-28 * s, 8 * s); g.lineTo(-28 * s, 31 * s); g.lineTo(28 * s, 31 * s); g.lineTo(28 * s, 8 * s); g.moveTo(3 * s, 31 * s); g.lineTo(3 * s, 13 * s); g.lineTo(18 * s, 13 * s); g.lineTo(18 * s, 31 * s);
}
function sign(x, y, size, a = 1, pen = BASE, pad = CREAM) { const s = size / 100; g.save(); g.globalAlpha *= a; g.translate(x, y); g.fillStyle = pad; g.beginPath(); g.roundRect(-50 * s, -50 * s, 100 * s, 100 * s, 24 * s); g.fill(); if (mark) { const k = 66 * s / Math.max(mark.width, mark.height); g.drawImage(mark, -mark.width * k / 2, -mark.height * k / 2, mark.width * k, mark.height * k); g.restore(); return; } g.fillStyle = pen; g.beginPath(); g.moveTo(-31 * s, -28 * s); g.lineTo(31 * s, -28 * s); g.lineTo(37 * s, -4 * s); for (let i = 0; i < 4; i++) g.arc((27.75 - i * 18.5) * s, -4 * s, 9.25 * s, 0, Math.PI); g.fill(); g.beginPath(); g.roundRect(-28 * s, 11 * s, 56 * s, 21 * s, 3 * s); g.fill(); g.fillStyle = pad; g.beginPath(); g.roundRect(3 * s, 15 * s, 15 * s, 17 * s, 2 * s); g.fill(); g.restore(); }
// ---- the talk, in the left of a window
const LH = pick(66, 92), TOP = 104, TS = pick(25, 40), HIGH = pick(50, 74), BX = pick(74, 94), SX = pick(44, 50), SZ = pick(40, 56), DOT = pick(1, 1.5); const wide = (s) => { g.font = `500 ${TS}px gabarito`; return g.measureText(s).width + pick(40, 60); };
function talk(lines, c, show, dots, side = pick(SIDE, BW)) { // show(i): 0 to 1, how far a bubble is there
  lines.forEach((s, i) => { const k = show(i); if (k <= 0) return; const mine = i % 2, w = wide(s), y = TOP + i * LH, x = mine ? side - 22 - w : BX, mid = y + HIGH / 2; g.save(); const ox = mine ? x + w : x, oy = mid, q = clamp(spring(k * .9), 0, 1.2); g.translate(ox, oy); g.scale(q, q); g.translate(-ox, -oy);
    box(x, y, w, HIGH, HIGH / 2, mine ? c.mine : c.theirs); if (!mine) { sign(SX, mid, SZ, M.full, c.pen, c.pad); if (M.line && M.full < 1) { g.save(); g.globalAlpha *= 1 - M.full; g.strokeStyle = M.pen; g.lineWidth = M.thin; g.beginPath(); g.roundRect(SX - SZ / 2, mid - SZ / 2, SZ, SZ, SZ / 4); g.stroke(); g.restore(); } }
    if (dots?.(i)) for (let j = 0; j < 3; j++) { g.fillStyle = mine ? c.mineInk : c.ink; g.beginPath(); g.arc(x + w / 2 + (j - 1) * 16 * DOT, mid - 5 * DOT * Math.max(0, Math.sin(TAU * (dots(i) - j * .18))), 4.4 * DOT, 0, TAU); g.fill(); } else type(s, x + pick(20, 30), y + pick(33.5, 50), TS, "gabarito", mine ? c.mineInk : c.ink); g.restore(); });
}
// ---- a window: the talk on the left, what came of it on the right
function shop(s, kind = "store", show = () => 1) {
  const L = SIDE + 24, w = WW - L - 24, c = { mine: s.back, mineInk: WHITE, theirs: GREY, ink: INK, pen: WHITE, pad: s.back };
  if (M.full > 0) { g.save(); g.shadowColor = `rgba(20,5,0,${.28 * M.full})`; g.shadowBlur = 50 * ALL; g.shadowOffsetY = 20 * ALL; box(0, 0, BW, BH, 28, WHITE); g.restore(); } box(0, 0, BW, BH, 28, WHITE);
  sign(44, 48, 36, M.full, WHITE, s.back); type(s.name, 74, 57, 27, "gabarito", INK, "left", 800); talk(s.talk, c, show); { const y = pick(WH - 76, 472); box(24, y, pick(SIDE - 46, BW - 48), pick(52, 60), 30, GREY); type(UI.say, 48, y + pick(34, 41), pick(23, 31), "gabarito", "#a59b8b"); }
  g.save(); g.translate(PX, PY);
  if (kind === "store") {
    box(L, 24, w, 520, 22, s.panel); type(s.name, L + 34, 74, 25, "gabarito", s.ink, "left", 800); UI.nav.forEach((t, i) => type(t, WW - 270 + i * 84, 74, 23, "gabarito", s.ink));
    const T = s.title.split("\n"), y = T.length > 1 ? 190 + s.size * .2 : 310; T.forEach((t, i) => type(t, L + 30, y + i * s.size * 1.02, s.size, s.font, s.ink, "left", s.font === "courier" ? 700 : 400)); const e = y + (T.length - 1) * s.size * 1.02 + 62; type(s.sub, L + 36, e, 34, "gabarito", s.ink);
    g.font = "800 27px gabarito"; const bw = g.measureText(`${s.buy}   ${s.price}`).width + 56; box(L + 34, e + 34, bw, 62, 31, s.ink); type(`${s.buy}   ${s.price}`, L + 62, e + 74, 27, "gabarito", s.panel, "left", 800);
    box(L, 566, w * .56, WH - 590, 22, GREY); for (let i = 0; i < 5; i++) star(L + 42 + i * 34, 608, 15, i < s.stars ? s.back : "#d5ccbd"); type(`“${s.said}”`, L + 28, 672, 32, "gabarito", INK, "left", 800); type(s.by, L + 28, 716, 24, "gabarito", "#8c8171"); box(L + w * .56 + 20, 566, w * .44 - 20, WH - 590, 22, s.panel);
  } else if (kind === "orders") {
    type(UI.orders, L + 8, 78, 46, "gabarito", INK, "left", 800); type(UI.today, WW - 40, 76, 26, "gabarito", "#8c8171", "right"); ORDERS.forEach(([a, b, d], i) => { const y = 112 + i * 128; box(L, y, w, 112, 20, i % 2 ? GREY : s.panel); type(a, L + 32, y + 68, 36, "gabarito", INK, "left", 800); type(b, L + 380, y + 67, 30, "gabarito", INK); box(WW - 212, y + 30, 160, 52, 26, d === "Sorry" ? INK : s.back); type(d, WW - 132, y + 65, 25, "gabarito", WHITE, "center", 800); });
  } else if (kind === "chart") {
    type(UI.chart, L + 8, 78, 46, "gabarito", INK, "left", 800); box(L, 112, w, WH - 136, 22, GREY); box(L + 170, 190, 220, 440, 22, s.back); box(L + 560, 622, 220, 8, 4, s.back); type(UI.bars[0][0], L + 280, 170, 46, "gabarito", INK, "center", 800); type(UI.bars[1][0], L + 670, 600, 46, "gabarito", INK, "center", 800); type(UI.bars[0][1], L + 280, 690, 36, "gabarito", INK, "center"); type(UI.bars[1][1], L + 670, 690, 36, "gabarito", INK, "center");
  } else { box(L, 24, w, WH - 48, 22, s.back); type(UI.poster[0], L + 60, 270, 200, "bagel", CREAM, "left", 400); type(UI.poster[1], L + 60, 470, 200, "bagel", CREAM, "left", 400); box(L + 64, 560, 300, 76, 38, CREAM); type(UI.button, L + 214, 610, 34, "gabarito", INK, "center", 800); }
  g.restore();
}
// ---- the scenes
const ground = (c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); }, view = (x, y, z) => { g.translate(X0, Y0); g.scale(z, z); g.translate(-x, -y); }, OPENING = { mine: CREAM, mineInk: INK, theirs: "rgba(255,246,230,.2)", ink: CREAM, pen: BASE, pad: CREAM };
const named = () => { g.font = "800 190px gabarito"; const s = Math.min(190, 190 * (W - 330) / g.measureText(NAME).width); g.font = `800 ${s}px gabarito`; return s; }; // how large the name can be beside its sign
function begin(b) { // shop fronts inside shop fronts, until one is left
  ground(BASE); const k = soft((b - 1.9) / 2.1), n = 10; g.save(); g.translate(X0, Y0); g.strokeStyle = CREAM; g.lineJoin = g.lineCap = "round";
  if (b < ICON) for (let i = n - 1; i >= 0; i--) { const s = mix(1.36 ** (i - .9 + .15 * b), 1.5, k), long = 760 * s, d = clamp((b - .07 * i) / 1.5); if (s * 100 > 9000 || d <= 0) continue; g.save(); g.rotate((i * .07 - b * .02) * (1 - k)); g.globalAlpha = i ? 1 - soft((k - .75) / .25) : 1; front(s); g.lineWidth = 3.5; g.setLineDash(d < 1 ? [long * d, long] : []); g.stroke(); g.restore(); }
  g.restore(); const f = out((b - ICON + .4) / .5), go = soft((b - ICON - .5) / .8), away = soft((b - CHAT + .5) / .9); const ns = named(), nw = g.measureText(NAME).width, x0 = X0 - (nw + 190) / 2 + 75, x = mix(X0, x0, go), T = [X0 + (SX - NEAR[0]) * NEAR[2], Y0 + (TOP + HIGH / 2 - pick(160, NEAR[1])) * NEAR[2]];
  if (f > 0) { if (b > ICON + .5) { g.save(); g.beginPath(); g.rect(x + 82, 0, W, H); g.clip(); g.globalAlpha = (1 - away) * go; g.fillStyle = CREAM; g.textAlign = "left"; g.fillText(NAME, x + 115 - 260 * (1 - go), Y0 + ns * .337); g.restore(); } sign(mix(x, T[0], away), mix(Y0, T[1], away), mix(150 * (1 + .12 * Math.sin(Math.PI * clamp((b - ICON + .4) / .8))), SZ * NEAR[2], away), f); }
}
const LAST = SHOPS.length - 1, fit = (s, size, room) => { g.font = `800 ${size}px gabarito`; const w = g.measureText(s).width; if (w > room) g.font = `800 ${size * room / w}px gabarito`; };
function words(b, stop) { // the row of words above
  g.font = "800 92px gabarito"; const all = [...SHOPS.map((s) => s.word), "anything"], w = all.map((s) => g.measureText(s).width), at = [...SHOPS.map((s) => s.at), ANY], mid = []; let x = 0; w.forEach((v) => { mid.push(x + v / 2); x += v + 90; });
  let c = mid[0]; for (let i = 1; i < at.length; i++) c = mix(c, mid[i], out((b - at[i] + .12) / .6)); const up = out((b - 27.8) / .7); g.textAlign = "center"; all.forEach((s, i) => { const on = clamp((b - at[i] + .1) / .3) * (i < LAST + 1 ? 1 - clamp((b - at[i + 1] + .1) / .3) : 1); g.globalAlpha = up * mix(.34, 1, Math.max(on, i === 0 && b < at[0] + .5 ? 1 : 0)) * (1 - stop); g.fillStyle = CREAM; g.fillText(s, X0 + mid[i] - c, pick(158, 190) - 50 * (1 - up)); }); g.globalAlpha = 1;
}
function middle(b) { // the talk, the lines round it, all its windows, then one shop after the other
  let i = 0; while (i < LAST && b >= SHOPS[i + 1].at) i++; const s = SHOPS[i], p = SHOPS[i - 1], any = clamp((b - ANY) / .75); ground(any > 0 ? tint(s.back, BASE, any * 1.4) : p ? tint(p.back, s.back, (b - s.at) / .4) : s.back);
  const away = soft((b - ZOOM - .4) / 5.4) , home = soft((b - 27.1) / 1.2), z0 = NEAR[2] * (.46 / NEAR[2]) ** away, follow = pick(soft((b - 11) / 3) * 30, 0), z = mix(z0, 1, home), slow = Math.max(0, b - 19) * 26 * soft((b - 19) / 4);
  g.save(); view(mix(mix(NEAR[0], pick(700, 510), away), HOME[0], home), mix(mix(pick(160 + follow, NEAR[1]), pick(440, 1391), away), HOME[1], home), z);
  if (b < 28.6) for (const [col, row] of pick([[-2, 0], [-1, 0], [1, 0], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1]], [[-1, 0], [1, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [-1, 2], [0, 2], [1, 2], [2, 2]])) { const far = Math.abs(col + row * .5) + row * .8, x = pick(col * 1460 + row * 730, col * 1080 + (row % 2) * 540) + (row % 2 ? slow : -slow) * (1 - home), y = row * pick(840, 1366); if (home >= 1) break; M.line = clamp((b - ZOOM - .7 - far * .5) / 2.6); M.full = soft((b - 20.2 - far * .55) / .7); if (!M.line) continue; M.thin = 1.8 / z; g.save(); g.globalAlpha = 1 - soft((home - .35) / .5); g.translate(x, y); shop(SHOPS[0], ["store", "orders", "chart", "poster"][(col + row * 2 + 8) % 4]); g.restore(); }
  g.save(); if (b < 28.6) g.translate(-slow * (1 - home), 0); M.thin = 1.8 / z;
  if (b < 21.3) { M.line = 0; M.full = 1; const say = FIRST.map((a) => a); talk(SHOPS[0].talk, OPENING, (j) => b < say[j] ? 0 : (b - say[j]) / .9, (j) => j % 2 && b < say[j] + .9 ? (b - say[j]) / .9 + .01 : 0, pick(SIDE, mix(660, BW, soft((b - ZOOM - .4) / 3.4)))); }
  if (b > ZOOM) { M.line = clamp((b - ZOOM - .3) / 3); M.full = soft((b - 20.1) / .8); const window_ = (q, t) => shop(q, "store", (j) => b < 28.6 ? M.full : clamp((b - q.at - .1 - j * .32) / .7 + (j ? 0 : 1)));
    if (M.full < 1 && b < 21.9) { g.save(); shop(SHOPS[0], "store", () => 0); g.restore(); if (M.full > 0) { g.save(); g.globalAlpha = M.full; const f = M.full; M.full = 1; shop(SHOPS[0], "store", () => 1); M.full = f; g.restore(); } }
    else if (any > 0) { const R = 1700 * into(any * .8 + .1) + 10; if (any < 1) { g.save(); g.beginPath(); g.rect(-100, -100, BW + 200, BH + 200); g.arc(1000 + PX, 420 + PY, R, 0, TAU, true); g.clip(); M.full = 1; window_(s); g.restore(); } g.save(); g.beginPath(); g.arc(1000 + PX, 420 + PY, R, 0, TAU); g.clip(); M.full = 0; M.line = 1 - soft((b - LINE + 1.5) / 1.3); M.thin = 3; if (M.line > 0) shop({ ...SHOPS[0], title: "?", talk: UI.any }); g.restore(); }
    else { M.full = 1; const k = p ? (b - s.at) / .75 : 1; if (k < 1) { window_(p); g.save(); g.beginPath(); g.arc(1180 + PX, 700 + PY, 10 + 1500 * soft(k), 0, TAU); g.clip(); window_(s); g.restore(); } else window_(s); } }
  g.restore(); g.restore(); M.full = 1; M.line = 0;
  seller("left", b, FIRST[1], FIRST[3], ZOOM, 16);
  if (b > GRID && b < 28.2) { const k = out((b - GRID) / .6), o = 1 - clamp((b - 27.3) / .4); g.save(); g.globalAlpha = k * o; fit(OPEN, 130, W - 90); g.textAlign = "center"; g.fillStyle = CREAM; g.fillText(OPEN, X0, pick(195, 215) + 40 * (1 - k)); g.restore(); }
  if (b > 27.8) words(b, soft((b - LINE + 1.2) / .8));
  SHOPS.forEach((q, j) => { const t = b - q.at + .05 - (j ? 0 : .3), end = j < LAST ? SHOPS[j + 1].at : ANY, off = into((b - end + .05) / .45); if (t < 0 || off >= 1) return; const up = spring(t / 1.1), n = Math.floor((b - q.at + 16) * 4) % 16, st = Math.exp(-5 * t) * Math.sin(12 * t) * .1; thing(q.who, n, pick(1500, 770), pick(1062, 1896) + 980 * (1 - up) + 1000 * off, pick(960, 840), { turn: .1 * Math.exp(-4 * t) * Math.sin(6 * t) + off * .25, wide: 1 - st, tall: 1 + st }); });
}
function line(b) { // what it is, in one sentence
  ground(BASE); g.font = "800 176px gabarito"; g.textAlign = "left"; g.fillStyle = CREAM; const all = TAG.split(" "), gap = 44, w = all.map((s) => g.measureText(s).width); const rows = [[]]; let long = 0; w.forEach((v, i) => { if (long && long + gap + v > W - 90) { rows.push([]); long = 0; } rows.at(-1).push(i); long += v + gap; }); let x = 0; const o = soft((b - AGAIN + .7) / .5);
  rows.forEach((row, j) => { x = X0 - (row.reduce((a, i) => a + w[i], 0) + gap * (row.length - 1)) / 2; for (const i of row) { const s = all[i], k = out((b - LINE - i * .28) / .6); g.save(); g.globalAlpha = k * (1 - o); g.fillText(s, x, Y0 + 60 + (j - (rows.length - 1) / 2) * 190 + 120 * (1 - k) - 60 * o); g.restore(); x += w[i] + gap; } });
}
function seller(k, b, from, turn, till, listens) { // whoever opens the shop stands beside the talk
  const t = b - from, off = into((b - till) / .7); if (t < 0 || off >= 1) return; const n = b > turn ? listens : Math.floor(t * 4) % 16, st = b > turn ? .06 * Math.exp(-4 * (b - turn)) * Math.sin(12 * (b - turn)) : 0; thing(k, n, pick(1565, 600) + 700 * off, pick(1066, 1900) + 900 * (1 - spring(t / 1.1)), 940, { turn: .1 * Math.exp(-3 * t) * Math.sin(8 * t) + off * .15, wide: 1 - st, tall: 1 + st });
}
function again(b) { // somebody else opens a shop
  ground(BASE); g.save(); view(...NEAR); talk(SECOND.map(([s]) => s), OPENING, (i) => b < SECOND[i][1] - (i === 2 ? .9 : 0) ? 0 : (b - SECOND[i][1] + (i === 2 ? .9 : 0)) / .9, (i) => i && b < SECOND[i][1] + (i === 1 ? .8 : .1) ? (b - SECOND[i][1] + 2) / .9 : 0, pick(SIDE, 660)); g.restore(); seller("right", b, SECOND[1][1], SECOND[2][1], 99, 18);
}
function meet(b) { // the two that belong together
  const warm = soft((b - SHY) / 1.5); ground(tint("#c93a1d", BASE, warm)); g.fillStyle = tint("#e24a2a", "#ff7a4d", warm); g.beginPath(); g.ellipse(X0, pick(960, 1230), pick(1, .6) * mix(620, 860, soft((b - COMES) / 2)), mix(80, 120, warm), 0, 0, TAU); g.fill();
  const near = soft((b - CLOSE) / .7), beat = Math.abs(Math.sin(Math.PI * b / 2)), size = pick(1050, 740), y = pick(1020, 1280), sit = b < COMES ? 16 : b < MEETS - .3 ? 17 : b < SHY ? 18 : b < CLOSE ? 19 : b < SOLD ? 20 : (Math.floor(b) % 2 ? 22 : 21), jump = (a) => { const t = (b - a) / .8; return t > 0 && t < 1 ? Math.sin(Math.PI * t) : 0; };
  const lx = mix(pick(590, 270), pick(672, 335), near), r = (b - COMES - .3) / (MEETS - COMES - .4), rx = mix(pick(2300, 1500), mix(pick(1330, 810), pick(1248, 745), near), out(r)), hop = r < 1 ? Math.abs(Math.sin(Math.PI * (b - COMES) * .9)) * 60 : 0, joy = b > SOLD ? beat * 16 : 0;
  const shade = (x, w) => { g.fillStyle = "rgba(90,15,0,.28)"; g.beginPath(); g.ellipse(x, y + 4, w * pick(1, .7), 20, 0, 0, TAU); g.fill(); }; shade(lx - 20, 250); if (rx < pick(2200, 1450)) shade(rx + 20, 250 - hop); const s = .02 * jump(MEETS - .3);
  thing("left", sit, lx, y - joy - 26 * jump(MEETS - .3), size, { tall: 1 + s, wide: 1 - s }); if (r > 0) thing("right", r < 1 ? 14 : sit, rx, y - hop - joy - 60 * jump(MEETS), size, { turn: r < 1 ? -.07 : 0 });
  if (b > SOLD) { const k = clamp((b - SOLD) / .3); g.save(); g.translate(X0, pick(156, 400)); g.rotate(-.025); g.scale(mix(1.35, 1, out(k)), mix(1.35, 1, out(k))); g.globalAlpha = clamp(k * 2); fit(PAIR, 150, W - 100); g.textAlign = "center"; g.fillStyle = CREAM; g.fillText(PAIR, 0, 0); g.restore(); }
}
function finish(b) { // sign, name and the sentence; in a tall picture one above the other
  ground(BASE); const k = out((b - NAMED) / .5), pop = mix(.7, 1, spring((b - NAMED) / .8)); g.textAlign = "left"; const ns = pick(named(), 190), nw = g.measureText(NAME).width, x = X0 - (nw + 190) / 2 + 75;
  if (logo) { const f = Math.min((W - 200) / logo.width, 260 / logo.height) * pop; g.globalAlpha = k; g.drawImage(logo, X0 - logo.width * f / 2, pick(540, 880) - logo.height * f / 2, logo.width * f, logo.height * f); }
  else { sign(pick(x, X0), pick(540, 740), pick(150, 230) * pop, k); g.globalAlpha = k; g.fillStyle = CREAM; if (TALL) { fit(NAME, 210, W - 120); g.textAlign = "center"; g.fillText(NAME, X0, 1060); } else { g.font = `800 ${ns}px gabarito`; g.fillText(NAME, x + 115, 540 + ns * .337); } }
  g.fillStyle = CREAM; g.globalAlpha = out((b - NAMED - .8) / .6); g.font = "500 58px gabarito"; const w = g.measureText(TAG).width; if (w > W - 100) g.font = `500 ${58 * (W - 100) / w}px gabarito`; g.textAlign = "center"; g.fillText(TAG, X0, pick(740, 1190)); g.globalAlpha = 1;
}
stage.draw(async (t) => {
  await boot; await pictures; const b = Math.floor(t * 30 + 1e-3) / 30 / BEAT; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1;
  if (b < CHAT + .5) begin(b); else if (b < LINE - .2) middle(b); else if (b < AGAIN - .1) line(b); else if (b < ALONE) again(b); else if (b < NAMED) meet(b); else finish(b);
});
