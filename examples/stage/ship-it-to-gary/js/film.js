// The scenes. Each draws the whole picture at beat b, in a space of 1920 by 1080, or 1080 by 1920 when the page is taller than wide.
// pick(wide, tall) has the places and sizes that differ.
const film = document.getElementById("film"), TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920), CX = W / 2, CY = H / 2, ALL = innerWidth / W, page = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const sheet = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), g = sheet.getContext("2d");
const fill = (c) => { g.fillStyle = c; g.fillRect(-1920, -1920, 5760, 5760); }, view = (x, y, zoom, turn, fn) => { g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); if (turn) g.rotate(turn); g.translate(-x, -y); fn(); g.restore(); };
const slam = (words, x, y, size, k, color, o = {}) => { if (k <= 0) return; put(g, x, y, mix(1.5, 1, out(k * 1.6)), 0, () => { g.globalAlpha = clamp(k * 6); say(g, words, 0, size * .34, size, color, { align: "center", ...o }); g.globalAlpha = 1; }); };
function bubble(words, x, y, size, k, { color = PAPER, ink = INK, side = -1 } = {}) { if (k <= 0) return; type(g, size, 600); const w = g.measureText(words).width + size * 1.2, h = size * 1.75, s = back(k); put(g, x, y, s, (1 - s) * .2 * side, () => { g.beginPath(); g.moveTo(side < 0 ? 14 : w * side - 0, 0); g.lineTo(side < 0 ? -size * .35 : size * .35, size * .42); g.lineTo(side < 0 ? size * .6 : -size * .6, -size * .1); g.closePath(); g.fillStyle = color; g.fill(); box(g, side < 0 ? 0 : -w, -h + size * .1, w, h, size * .62, color); say(g, words, (side < 0 ? 0 : -w) + size * .6, -h * .5 + size * .42, size, ink, { weight: 600 }); }); }

function nobodyDares(b) {
  fill(TOMATO); const zoom = path([[0, 1.95], [.3, 1, 2.2]], b), shy = clamp((b - 3.6) / 1), quake = b > 3.6 && b < 4.75 ? Math.sin(b * 38) * 7 * shy : 0, hover = path([[0, 0], [3.1, 1, .35], [4.75, 0, .3]], b);
  view(CX, CY, zoom, 0, () => {
    const i = GROWS.findLastIndex(([at]) => now >= at), many = (j) => `${GROWS[j][1].toLocaleString("en")} ${SHIP[j ? 2 : 1]}`, words = (j) => TALL ? many(j) : `${SHIP[0]} ${many(j)}`, size = fit(g, words(GROWS.length - 1), pick(112, 132), pick(1500, 860)), sag = 26 * out((b - 4.9) / .5), long = (j) => g.measureText(words(j)).width + 150; type(g, size, 700); const w = mix(long(Math.max(0, i - 1)), long(i), back((b - GROWS[i][0]) / .3));
    put(g, CX + quake, CY + 20 + sag, 1 + .045 * hover, quake * .0011, () => { const h = pick(260, 420); lift(g, -w / 2, -h / 2, w, h, 130, blend(INK, COBALT, hover)); if (TALL) say(g, SHIP[0], 0, -24, size, PAPER, { align: "center" }); say(g, words(i), 0, pick(size * .348, 126), size, PAPER, { align: "center" }); });
    if (b > 1.2) put(g, CX, pick(300, 600), pick(1, 1.3) * back((b - 1.2) / .6), 0, () => { type(g, 50, 600); const half = Math.max(230, (g.measureText(FEATURE).width + 134) / 2); lift(g, -half, -48, half * 2, 96, 48, PAPER, .5); dot(g, 50 - half, 0, 14, TOMATO); say(g, FEATURE, 84 - half, 17, 50, INK, { weight: 600 }); });
  });
  const at = path(pick([[0, [2050, 1180]], [2.1, [1240, 610], 1], [4.75, [1560, 830], .5], [5.45, [2100, 1200], .55]], [[0, [1200, 2000]], [2.1, [620, 1090], 1], [4.75, [560, 1330], .5], [5.45, [1250, 2050], .55]]), b), name = DOUBT.findLast(([t]) => b >= t)?.[1] ?? "You"; cursor(g, at[0] + quake, at[1], 1.7, { name, turn: -.25 * (1 - clamp((b - 2.1) / 1)) + 1.6 * clamp((b - 5.4) / .3), tag: INK, color: INK });
}
function garyFirst(b) {
  fill(INK); const roll = b - 6, r = mix(900, pick(330, 420), out(roll / .9));
  for (let i = 0; i < 9; i++) { const a = i * .698 + roll * .16 - .4, k = back((roll - .06 * i) / .6); if (k > 0) put(g, CX + Math.cos(a) * pick(1010, 570), CY + Math.sin(a) * pick(560, 990), k, a * .3, () => { const c = [PINK, COBALT, BUTTER, MINT, TOMATO][i % 5]; if (i % 3 === 0) toggle(g, 0, 0, 300, 140, soft((roll - .5 - i * .12) / .4), { on: c, off: "#4a4468" }); else if (i % 3 === 1) face(g, 3 + i, 0, 0, 105); else { box(g, -130, -80, 260, 160, 36, c); for (let j = 0; j < 4; j++) box(g, -92 + j * 50, 50 - 100 * out((roll - .3 - j * .1) / .6) * (.35 + .22 * j), 34, 100 * out((roll - .3 - j * .1) / .6) * (.35 + .22 * j), 8, i % 2 ? PAPER : INK); } }); }
  face(g, 0, pick(1400, 560), pick(540, 1330), r * .92, { smile: b > 7.5 ? 1 : 0, shut: b > 7.2 && b < 7.35, look: -1, turn: .06 * Math.sin(roll * 3) });
  FIRST.forEach(([at, w], i) => { const k = b - at; if (k < 0) return; g.save(); g.globalAlpha = clamp(k * 8); const s = pick(208, 236), size = Math.min(...FIRST.map(([, w2]) => fit(g, w2, s, pick(860, 900)))); say(g, w, pick(190, 100) - 160 * (1 - out(k / .5)), pick(380, 330) + i * size * 1.01, size, i === 1 ? TOMATO : PAPER); g.restore(); });
}
function onForGary(b) {
  if (b < 14) {
    fill(PINK); const zoom = path([[9, pick(1.75, 1.3)], [10.5, pick(1, .82), .8], [12.7, pick(1.08, .86), 1.4]], b), on = swing((b - 12) / .55), drop = path([[9, [560, 1120]], [9.25, [600, 560], .75]], b), held = b < 10.6; const w = 1240, h = 380;
    view(path([[9, 700], [10.5, 960, .8]], b), 560, zoom, 0, () => {
      const shine = { off: "#fff1f7", on: COBALT, word: ON, knob: (h2, r) => { if (b >= 10.2) face(h2, 0, 0, 0, r, { turn: on * 6.283 * (b < 12.6 ? 1 : 0), smile: b > 12.3 ? 1 : 0 }); } };
      toggle(g, 960, 560, w, h, on, shine);
      if (b < 10.2) put(g, drop[0] - 70, drop[1], 1, mix(.5, 0, soft((b - 9.25) / .75)), () => { face(g, 0, 0, 0, 156, { smile: 0 }); });
      if (held) put(g, b < 10.2 ? drop[0] - 70 : 530, b < 10.2 ? drop[1] : 560, 1, b < 10.2 ? mix(.5, 0, soft((b - 9.25) / .75)) : 0, () => handles(g, 330, 330, 6));
      if (b > 10.6) put(g, 960, 260, back((b - 10.6) / .5), 0, () => { const size = fit(g, FEATURE, pick(104, 150), 1240); say(g, FEATURE, 0, pick(size * .29, -10), size, INK, { align: "center" }); });
      if (b > 11) for (let i = 0; i < 3; i++) dot(g, 960 + (i - 1) * 54, 560, 9 * back((b - 11 - i * .08) / .3) * (1 - clamp((b - 12) * 5)), "#f0a9c8");
    });
    const c = path(pick([[9, [640, 1180]], [9.25, [590, 580], .75], [10.6, [1150, 860], .6], [11.35, [620, 640], .5], [12.45, [1500, 960], .7]], [[9, [300, 1950]], [9.25, [225, 985], .75], [10.6, [640, 1330], .6], [11.35, [240, 1020], .5], [12.45, [760, 1400], .7]]), b); cursor(g, c[0], c[1], 1.9, { press: b < 10.4 || (b > 11.9 && b < 12.2) ? 1 : 0, turn: -.3 * Math.sin(clamp((b - 10.6) / .6) * 3.1) });
  } else {
    fill(COBALT); const paid = b >= 15.5, k = out((b - 14) / .6);
    put(g, path([[14, CX], [15.95, pick(610, 620), .6]], b), pick(620, path([[14, 880], [15.95, 700, .6]], b)) + pick(900, 1500) * (1 - k), pick(1, 1.42), -.05 * (1 - k) - .035 * soft((b - 15.95) / .6), () => { phone(); say(g, FEATURE, -250, -345, fit(g, FEATURE, 58, 500), INK); lift(g, -262, -290, 524, 330, 40, FOG, 0); boot(0, -120, 1.25, spring((b - 14.4) / 1.6)); say(g, SHOP.item, -250, 110, 44, INK, { weight: 600 }); say(g, SHOP.price, 250, 110, 44, INK, { align: "right" });
      const press = b > 15.2 && b < 15.5; put(g, 0, 212, press ? .95 : 1, 0, () => { box(g, -262, -62, 524, 124, 62, blend(INK, "#12a472", soft((b - 15.5) / .25))); if (paid) tick(g, 0, 0, 46, (b - 15.5) / .6, PAPER); else say(g, PAY[0], 0, 19, 56, PAPER, { align: "center" }); }); });
    const c = path(pick([[14, [1500, 1200]], [14.3, [1010, 850], .8], [15.95, [1290, 690], .6]], [[14, [1200, 2000]], [14.3, [610, 1200], .8], [15.95, [300, 1560], .6]]), b); if (b < 15.95) cursor(g, c[0], c[1], 1.9, { name: GARY[0], tag: TOMATO, press: b > 15.2 && b < 15.5 ? 1 : 0 });
    if (b > 15.95) { const X = pick(1100, 250), Y = pick(740, 1590), s = pick(104, 96), said = { color: pick(PAPER, BUTTER) }; face(g, 0, X, Y, pick(170, 200) * back((b - 15.95) / .5), { shut: b > 16.6 && b < 16.72 }); const talk = b >= 17; if (talk) bubble(GARY[1], X + pick(140, 170), Y - 150, s, (b - 16.92) / .4, said); else if (b > 16.2) { bubble("      ", X + pick(140, 170), Y - 150, s, (b - 16.2) / .35, said); for (let i = 0; i < 3; i++) dot(g, X + pick(238, 262) + i * 48, Y - 232 - 16 * Math.max(0, Math.sin(b * 9 - i * .9)), 17 * clamp((b - 16.35) * 6), pick("#aaa5c2", "#a08a3c")); } }
  }
}
function phone(h = 1250, w = 640) { box(g, -w / 2 - 18, -478, w + 36, h, 104, INK); box(g, -w / 2, -460, w, h - 36, 88, PAPER); box(g, -84, -440, 168, 40, 20, INK); }
function boot(x, y, s, k) { put(g, x, y + 60 * (1 - k), s, .1 * Math.sin(k * 6) * (1 - clamp(k)), () => { for (const [dx, c] of [[-58, "#d8432a"], [34, TOMATO]]) { g.save(); g.translate(dx, dx < 0 ? -8 : 4); g.beginPath(); g.roundRect(-38, -96, 70, 150, 16); g.fillStyle = c; g.fill(); g.beginPath(); g.moveTo(-38, 20); g.lineTo(32, 20); g.bezierCurveTo(90, 26, 100, 60, 96, 82); g.lineTo(-38, 82); g.closePath(); g.fill(); box(g, -42, 76, 142, 18, 8, INK); box(g, -44, -100, 82, 24, 10, BUTTER); g.restore(); } }); }

function crowd(b, have, zoom, { cx = 0, cy = 0, dance = 0, come = -9 } = {}) { // have(p) says since which beat a person has it, or Infinity
  view(cx, cy, zoom, 0, () => { const X = W / 2 / zoom + 60, Y = H / 2 / zoom + 60; for (const p of CROWD) { if (Math.abs(p.x - cx) > X || Math.abs(p.y - cy) > Y) continue; const k = b - have(p), lit = k >= 0, pop = lit ? 1 + .34 * Math.exp(-5 * k) * Math.sin(Math.min(k, .6) * 9) : .92, up = dance ? -16 * dance * Math.max(0, Math.sin((b - p.ring * .11) * 2.0944)) : 0, here = p.ring ? out((b - come - p.ring * .07) / .4) : 1, r = (p.ring ? 46 : 58) * pop * here; if (here <= 0) continue; g.globalAlpha = lit ? 1 : .5; if (zoom > 1.3 && p.ring < 1) face(g, 0, p.x, p.y + up, r); else g.drawImage(stamp(p.who, lit ? 1 : 0), p.x - r, p.y + up - r, r * 2, r * 2); } g.globalAlpha = 1; });
}
function slider(b, stops, y, { from = 0, press = 0 } = {}) { // the card with the slider. stops: [beat, step]
  let s = from; for (const [at, to] of stops) s = mix(s, to, swing((b - at + .3) / .55)); const i = Math.min(STEPS.length - 2, Math.floor(s)), pct = mix(STEPS[i], STEPS[i + 1], s - i), x = (n) => (n / (STEPS.length - 1) * 2 - 1) * pick(640, 400);
  const half = pick(760, 490), edge = half - pick(80, 60), top = pick(150, 230);
  put(g, CX, y, 1, 0, () => { lift(g, -half, -top, half * 2, top + 150, 64, PAPER, 1.4); say(g, FEATURE, -edge, pick(-52, -92), fit(g, FEATURE, pick(62, 72), edge * 2 - 330), INK); say(g, `${pct < 1 && pct > 0 ? "<1" : Math.round(pct)}%`, edge, pick(-38, -72), pick(108, 150), COBALT, { align: "right" }); box(g, x(0) - 28, 34, x(6) - x(0) + 56, 40, 20, FOG); box(g, x(0) - 28, 34, x(s) - x(0) + 48, 40, 20, COBALT); STEPS.forEach((v, n) => { if (n > 0) say(g, `${v}%`, x(n), pick(122, 124), pick(30, 36), n <= s + .1 ? INK : "#a7a2bd", { align: "center", weight: 600 }); }); dot(g, x(s), 60, 50, "#17122e22"); dot(g, x(s), 54, 48, PAPER); dot(g, x(s), 54, 30, COBALT); });
  cursor(g, CX + x(s) + 8, y + 64, 1.7, { press, turn: -.12 });
}
function onePercent(b) {
  fill(SKY); const zoom = path([[18, 6], [18.05, 1.2, 1.3]], b); crowd(b, (p) => { const n = RINGS.findIndex((r) => p.ring <= r); return n < 0 ? Infinity : n < 1 ? -9 : DRAG[n - 1][0] + (p.ring - RINGS[n - 1] - 1) * .28 + p.late * .3; }, zoom * pick(1, 1.12), { cy: mix(0, 150, soft((b - 18.2) / 1)) / 1.1, come: 18.9 });
  if (b > 19) slider(b, DRAG, pick(850, 1530) + pick(460, 700) * (1 - out((b - 19) / .6)), { press: 1 });
}
const ORDERS = (x) => 320 - 520 * x + 30 * Math.sin(x * 17), DROP = 29;
function goesWrong(b) {
  if (b < 30) {
    const bad = b >= DROP, x = clamp((b - 27) / 2) * .8 + clamp((b - DROP) / 1) * .16, y = (u) => u <= .8 ? ORDERS(u) * pick(1, 1.7) : ORDERS(.8) * pick(1, 1.7) + pick(620, 1000) * into((u - .8) / .16) ** .55, X = (u) => pick(1700, 1020) * u; fill(PAPER);
    const hx = X(x), hy = y(x); view(pick(860, 480), pick(60, 120), 1 + .035 * (b - 27), 0, () => {
      g.strokeStyle = "#17122e0c"; g.lineWidth = 4; for (let i = -8; i < 12; i++) { g.beginPath(); g.moveTo(-900, i * 260); g.lineTo(3000, i * 260); g.stroke(); }
      const trace = (from, to, c) => { g.beginPath(); for (let u = from; u <= to + .001; u += .004) g.lineTo(X(Math.min(u, to)), y(Math.min(u, to))); g.strokeStyle = c; g.lineWidth = 26; g.lineCap = g.lineJoin = "round"; g.stroke(); };
      g.beginPath(); g.moveTo(X(0), 2500); for (let u = 0; u <= Math.min(x, .8); u += .004) g.lineTo(X(u), y(u)); g.lineTo(X(Math.min(x, .8)), 2500); g.fillStyle = "#2b3bff1c"; g.fill(); trace(0, Math.min(x, .8), COBALT); if (bad) trace(.8, x, TOMATO);
      dot(g, hx, hy, 34, bad ? TOMATO : COBALT); dot(g, hx, hy, 15, PAPER); const n = Math.round(bad ? ORDER[1] + (ORDER[2] - ORDER[1]) * clamp(now - DROP) : ORDER[0] + (ORDER[1] - ORDER[0]) * clamp((now - 27) / 2)); put(g, Math.max(470, X(Math.min(x, .8)) - 30), y(Math.min(x, .8)) - 100, 1, 0, () => { const w = 470; lift(g, -w, -120, w, 128, 40, bad ? TOMATO : COBALT, .6); const words = `${n.toLocaleString("en")} ${SHOP.unit}`; say(g, words, -w / 2, -28, fit(g, words, 72, w - 50), PAPER, { align: "center" }); });
    });
  } else { fill(TOMATO); slam(CRASH[0], CX, pick(480, 860), fit(g, CRASH[0], pick(520, 460), W - 130), (b - 30) / .5, PAPER); if (b > 30.4) { g.globalAlpha = clamp((b - 30.4) * 5); say(g, CRASH[1], CX, pick(850, 1190), fit(g, CRASH[1], 96, W - 120), INK, { align: "center" }); g.globalAlpha = 1; } }
}
function german(b) { // the button and its word. Later the word breaks in two and all is well
  fill(b < 40 ? BUTTER : MINT); const fixed = b > 40, words = PAY[2].filter((_, i) => b >= PAYS[1][i]).join(""), text = b < PAYS[0] ? PAY[0] : [PAY[1], words, b >= PAYS[2] ? PAY[3] : ""].filter(Boolean).join(" ");
  const steps = [PAYS[0], ...PAYS[1], PAYS[2]], last = steps.findLast((s) => b >= s) ?? 31, kick = Math.exp(-7 * (b - last)), size = 104; type(g, size, 700); const long = Math.max(620, g.measureText(text).width + 130), prev = german.w?.(last) ?? 620;
  const full = german.w(PAYS[2] + 1), far = pick(1, Math.min(.8, 1010 / full)), zoom = path([[31, pick(1.12, 1.25)], [pick(34.4, 32.6), pick(1, far), pick(.4, 1.6)], [42, pick(1, far)], [43.3, pick(1.12, 1.25), pick(.8, .9)]], b);
  const w = fixed ? mix(full, 700, back((b - 42.5) / .5)) : mix(prev, long, back((b - last) / .3)), h = fixed ? mix(190, 290, back((b - 42.5) / .5)) : 190, tip = fixed ? 0 : .05 * spring((b - 35) / 1.4) * (b > 35 ? 1 : 0), top = fixed ? 0 : 0;
  put(g, CX, CY, zoom, tip, () => {
    put(g, 0, -40, 1, 0, () => { phone(1500, 780); say(g, FEATURE, -330, -300, fit(g, FEATURE, 74, 660), INK); say(g, SHOP.total, -330, -170, 62, "#8d88a6", { weight: 600 }); say(g, SHOP.price, 330, -170, 62, INK, { align: "right" }); });
    put(g, 0, 40, 1 + .03 * kick, 0, () => { box(g, -w / 2, -h / 2 + top, w, h, 95, fixed && b > 43.5 ? "#12a472" : INK); if (fixed && b > 43.5) tick(g, 0, 0, 84, (b - 43.5) / .4, PAPER); else if (fixed && b >= 42.5) { say(g, BROKEN[0], 0, -14, 62, PAPER, { align: "center" }); say(g, BROKEN[1], 0, 66, 62, PAPER, { align: "center" }); } else say(g, fixed ? [PAY[1], PAY[2].join(""), PAY[3]].filter(Boolean).join(" ") : text, 0, 35, size, PAPER, { align: "center" }); });
    say(g, SHOP.other, 0, 290, 50, "#8d88a6", { align: "center", weight: 600 });
  });
  if (!fixed) { const c = path([[31, [1500, 1200]], [31.1, [CX + 120, CY + 80], .7]], b), shove = Math.max(0, w / 2 * zoom - 10); cursor(g, Math.min(pick(W, 740), Math.max(c[0], b > 32.9 ? CX + shove : 0)), c[1] + 40 * soft((b - 32.9) / .3), 1.9, { name: UWE, tag: COBALT, turn: .5 * soft((b - 34.5) / .3) }); } else { const c = path([[42, [1500, 1250]], [42.6, [CX + 100, CY + 100], .7]], b); cursor(g, c[0], c[1], 1.9, { name: UWE, tag: COBALT, press: b > 43.35 && b < 43.6 ? 1 : 0 }); }
}
german.w = (at) => { // how wide the button was before the beat `at`
  type(g, 104, 700); const steps = [PAYS[0], ...PAYS[1], PAYS[2]], i = at > PAYS[2] ? steps.length : steps.indexOf(at); if (i <= 0) return 620; const t = steps[i - 1], words = PAY[2].filter((_, j) => t >= PAYS[1][j]).join(""); return Math.max(620, g.measureText([PAY[1], words, t >= PAYS[2] ? PAY[3] : ""].filter(Boolean).join(" ")).width + 130); };
function waits(b, away, y) { g.save(); g.translate(0, 700 * away); const size = fit(g, WAITS, 116, W - 210); type(g, size, 700); const w = g.measureText(WAITS).width + 130; put(g, CX, y, back((b - 40) / .45), 0, () => { box(g, -w / 2, -92, w, 176, 88, INK); say(g, WAITS, 0, size * .31, size, PAPER, { align: "center" }); }); g.restore(); }
// the tall picture has the countries as cards in a wallet, one behind the other, each with its name and number to read
function flat(i, offs) {
  const [name, color, ink] = LANDS[i], late = i === LATE, n = late ? 25 : Math.round(25 + 12 * clamp((now - 38) / 3.5) * (.7 + .6 * hash(i, 5))); box(g, -460, -300, 920, 600, 60, late ? blend(color, "#cfcadd", offs) : color); say(g, name, -400, -178, fit(g, name, 100, 480), ink); say(g, `${late && offs > .5 ? 0 : n}%`, 400, -172, 130, ink, { align: "right" });
  [1, 2, 3].map((j) => 1 + (i * 5 + j * 3) % (KINDS - 1)).forEach((who, j) => g.drawImage(stamp(who, late && offs > .5 ? 0 : 1), -405 + j * 108, 60, 148, 148)); toggle(g, 260, 134, 280, 124, late ? 1 - offs : 1, { on: color === COBALT ? TOMATO : color === TOMATO ? INK : COBALT, off: "#a7a2bd" });
}
function stack(b, pull, offs, away) {
  const last = LANDS.length - 1, home = (i) => 1500 - i * 188 * out((b - 36.25 - i * .07) / .8) - (b - 36) * 6; // the deck comes up as one and opens like a fan: cards that pass one by one would flash
  for (let i = last; i >= 0; i--) { if (i === LATE && pull > 0) continue; const k = out((b - 36) / .6); if (k > 0) put(g, CX, home(i) + 1300 * (1 - k) + pull * (i < LATE ? 60 : -60) + 1500 * away, 1 - i * .012, 0, () => flat(i, offs)); }
  if (pull > 0) put(g, CX, mix(home(LATE), 960, pull) - 160 * Math.sin(pull * 3.1) + 1500 * away, mix(.964, 1.08, pull), -.045 * pull, () => { box(g, -450, -300 + 34 * pull, 900, 600, 60, "#17122e2e"); flat(LATE, offs); if (b < 39) handles(g, 920, 600, 5); });
  const c = path([[36.8, [1250, 1900]], [37, [620, 860], .8], [38, [560, 900], .7], [38.75, [860, 1110], .4], [40, [820, 1420], .8]], b); cursor(g, c[0], c[1] + 1200 * away, 1.9, { press: (b > 37.9 && b < 38.7) || (b > 39.15 && b < 39.45) ? 1 : 0 });
  if (b > 40) waits(b, away, 1660);
}
function countries(b) {
  fill(MINT); const pull = swing((b - 38) / .7), offs = swing((b - 39.25) / .4), away = into((b - 41.5) / .5);
  const card = (i, k) => { if (TALL) return flat(i, offs); const [name, color, ink] = LANDS[i], late = i === LATE, back2 = late ? blend(color, "#cfcadd", offs) : color; box(g, -270, -330, 540, 660, 60, back2); say(g, name, -204, -214, fit(g, name, 88, 420), ink); const n = late ? 25 : Math.round(25 + 12 * clamp((b - 38) / 3.5) * (.7 + .6 * hash(i, 5))); say(g, `${late && offs > .5 ? 0 : n}%`, -214, 20, 170, ink); const three = [1, 2, 3].map((j) => 1 + (i * 5 + j * 3) % (KINDS - 1)); three.forEach((who, j) => g.drawImage(stamp(who, late && offs > .5 ? 0 : 1), -222 + j * 78, 66, 104, 104)); toggle(g, -92, 246, 244, 104, late ? 1 - offs : 1, { on: color === COBALT ? TOMATO : color === TOMATO ? INK : COBALT, off: "#a7a2bd" }); };
  if (TALL) { stack(b, pull, offs, away); return; }
  for (let i = LANDS.length - 1; i >= 0; i--) { if (i === LATE && pull > 0) continue; const k = out((b - 36 - (LANDS.length - 1 - i) * .16) / .6); if (k <= 0) continue; const slide = (b - 36) * -8; g.save(); g.translate(195 + i * 270 + slide + 120 * (1 - k) + (pull * (i < LATE ? -60 : 60)) , 520 - (i - 3) * 22 + 1100 * away + 1000 * (1 - k)); g.transform(.56, .16, 0, 1, 0, 0); card(i); g.restore(); }
  if (pull > 0) { const p = pull; g.save(); g.translate(mix(195 + LATE * 270 - 28, 960, p), mix(520, 470, Math.sin(p * 1.57)) - 120 * Math.sin(p * 3.1) + 1300 * away); g.scale(mix(1, 1.18, p), mix(1, 1.18, p)); g.transform(mix(.56, 1, p), mix(.16, 0, p), 0, 1, 0, 0); box(g, -270 + 10, -330 + 34 * p, 520, 660, 60, "#17122e22"); card(LATE); if (b < 39) handles(g, 540, 660, 5); g.restore(); }
  const c = path([[36.8, [1900, 1200]], [37, [1000, 580], .8], [38, [1050, 600], .7], [38.75, [890, 780], .4], [40, [1500, 1000], .8]], b); cursor(g, c[0], c[1] + 900 * away, 1.9, { press: (b > 37.9 && b < 38.7) || (b > 39.15 && b < 39.45) ? 1 : 0 });
  if (b > 40) waits(b, away, 985);
}
function germanyToo(b) { fill(TOMATO); const on = swing((b - 44.28) / .4), k = out((b - 43.95) / .3); put(g, CX, CY, mix(1.3, 1, k), 0, () => { const land = LANDS[LATE][0]; if (TALL) say(g, land, 0, -330, fit(g, land, 220, 940), PAPER, { align: "center" }); toggle(g, 0, 0, pick(1500, 960), pick(460, 420), on, { off: "#ffb09f", on: INK, word: pick(land, ""), knob: (h, r) => face(h, 11, 0, 0, r, { turn: on * 6.283 }) }); }); const c = path(pick([[43.9, [700, 900]], [44, [560, 640], .25], [44.5, [1500, 1000], .5]], [[43.9, [400, 1400]], [44, [290, 1060], .25], [44.5, [780, 1440], .5]]), b); cursor(g, c[0], c[1], 2, { press: b > 44.2 && b < 44.4 ? 1 : 0 }); }
function numbers(b) { const i = COUNT.findLastIndex(([at]) => b >= at), [at, w, ground, ink] = COUNT[i]; fill(ground); const k = (b - at); const size = pick(800, 480); put(g, CX, CY, mix(1.35, 1, out(k / .4)) + .05 * k, 0, () => say(g, w, 0, size * .3375, size, ink, { align: "center", weight: 800, tight: -.05 })); box(g, 0, H - 70, W * (STEPS.length ? mix([.25, .5, .75][i], [.5, .75, .99][i], out(k / .5)) : 0), 70, 0, ink === INK ? TOMATO : BUTTER); }
function everybody(b) { fill(COBALT); crowd(b, (p) => 47.95 + p.ring * .1 + p.late * .12, pick(.92, 1.1), { dance: soft((b - 49.4) / .6) }); if (b > 49) { const k = back((b - 49) / .5); const size = fit(g, ALLOF, pick(190, 160), pick(1500, 820)); type(g, size, 700); const w = g.measureText(ALLOF).width + pick(190, 150); put(g, CX, CY, k, 0, () => { lift(g, -w / 2, -150, w, 300, 150, PAPER, 1.5); say(g, ALLOF, 0, size * .326, size, INK, { align: "center" }); }); } }
const TILES = [ // [x, y, w, h, ground, what moves in it], on a grid of 12 by 6
  [0, 0, 4, 3, PINK, (b, w, h) => toggle(g, 0, 0, w * .66, w * .22, soft(Math.abs(((b / 1.5) % 2) - 1) * 3 - 1), { off: PAPER })],
  [4, 0, 3, 3, BUTTER, (b, w, h) => face(g, 0, 0, 0, h * .36, { shut: (b % 1.5) < .12, turn: .12 * Math.sin(b * 2.0944) })],
  [7, 0, 5, 3, PAPER, (b, w, h) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60 * out((b - 51.6) / 1.4); g.lineTo(-w * .4 + w * .8 * u, h * .28 - h * .55 * u - h * .05 * Math.sin(u * 19)); } g.lineWidth = 20; g.lineCap = g.lineJoin = "round"; g.strokeStyle = COBALT; g.stroke(); }],
  [0, 3, 3, 3, COBALT, (b, w, h) => tick(g, 0, 0, h * .34, (b - 52.5) / .6, COBALT, PAPER)],
  [3, 3, 5, 3, INK, (b, w, h) => say(g, `${Math.round(100 * out((b - 52) / 1.6))}%`, 0, h * .2, Math.min(h * .58, w * .34), PAPER, { align: "center", weight: 800 })],
  [8, 3, 4, 3, MINT, (b, w, h) => [12, 5, 18, 9].forEach((who, i) => { const k = back((b - 52.7 - i * .15) / .4); if (k > 0) { const r = Math.min(h * .2, w * .15) * k; g.drawImage(stamp(who, 1), (i - 1.5) * w * .2 - r, -r - 12 * Math.max(0, Math.sin(b * 4.189 - i)), r * 2, r * 2); } })],
];
const SHELF = [[0, 0, 6, 3], [0, 3, 3, 3], [3, 3, 3, 3], [0, 6, 3, 2.6], [3, 6, 3, 2.6], [0, 8.6, 6, 2.9]]; // where the tiles go in the tall picture
function wall(b) { fill(TOMATO); const fall = clamp((b - 56.4) / .6); view(CX, CY, path([[51, 1.25], [51.02, 1, 2.2], [54, .94, 2]], b), 0, () => TILES.forEach((t, i) => { const [x, y, w, h] = pick(t, SHELF[i]); const [, , , , c, what] = TILES[(i + Math.max(0, Math.floor(b - 53)) * 2) % 6]; const k = back((b - 51 - i * .2) / .5); if (k <= 0) return; const u = pick(152, 164), px = pick(48, 48) + (x + w / 2) * u, py = pick(84, 17) + (y + h / 2) * u; put(g, px, py + pick(1500, 2300) * into(fall * 1.3 - .05 * i), k, .5 * into(fall) * (i % 2 ? 1 : -1), () => { const ww = w * u - 24, hh = h * u - 24; box(g, -ww / 2, -hh / 2, ww, hh, 56, c); what(b, ww, hh); }); })); }
const WIDE = ["ultra-condensed", "extra-condensed", "condensed", "semi-condensed", "normal", "semi-expanded", "expanded", "extra-expanded", "extra-expanded"], AT = [57, 57.5, 57.8, 58.1, 58.4, 58.5, 58.67, 58.83, 59];
function name(b) {
  fill(INK); const all = [...NAME], step = 8 / Math.max(1, all.length - 1), size = (i) => 235 + i * step * 20 + (i ? 0 : 60), set = (i, k) => { g.fontStretch = WIDE[Math.min(8, Math.floor(i * step * k + .001))]; g.font = `800 ${size(i)}px Any`; g.letterSpacing = "0px"; }, widths = all.map((c, i) => { set(i, 1); return g.measureText(c).width + 8; }), total = widths.reduce((a, w) => a + w), at = (i) => { const n = Math.floor(i * step + 1e-6); return mix(AT[n], AT[Math.min(8, n + 1)], i * step - n); }, y = pick(610, 900) - 170 * (LOGO ? 1 : swing((b - 60.2) / .7)), hitk = b >= 59.5 ? Math.exp(-5 * (b - 59.5)) : 0; let x = -total / 2;
  if (LOGO) { const k = back((b - 57) / .6), s = Math.min(pick(1300, 860) / logo.width, pick(330, 420) / logo.height); if (k > 0) put(g, CX, y - 80, s * k * (1 + .05 * hitk), 0, () => g.drawImage(logo, -logo.width / 2, -logo.height / 2)); } else put(g, CX, y, Math.min(1, pick(1640, 960) / total) * (1 + .05 * hitk), 0, () => all.forEach((c, i) => { const k = b - at(i); if (k > 0) { set(i, clamp(.3 + k * 2.4)); g.fillStyle = b < 59.5 ? PAPER : BUTTER; g.textAlign = "left"; g.fillText(c, x, 0 + 220 * (1 - out(k / .35)) ** 2); } x += widths[i]; })); g.fontStretch = "normal";
  if (b > 60.4) { g.globalAlpha = clamp((b - 60.4) * 4); say(g, TAG, CX, pick(625, 900) + 40 * (1 - out((b - 60.4) / .6)), fit(g, TAG, 104, W - 140, 600), PAPER, { align: "center", weight: 600 }); g.globalAlpha = 1; }
  if (b > 61.5) { const k = back((b - 61.5) / .5); const r = pick(195, 360); face(g, 0, pick(480, 400), H + r + 30 - pick(410, 740) * k, r, { smile: b < 62.6 ? 1 : 0, shut: b > 64.4 && b < 64.55, look: b > 63 ? 1 : 0 }); bubble(GARY[2], pick(720, 170), pick(900, 1165), fit(g, GARY[2], pick(104, 86), pick(1040, 800), 600), (b - 62.4) / .4); }
}
const SCENES = [[0, nobodyDares], [6, garyFirst], [9, onForGary], [18, onePercent], [27, goesWrong], [31, german], [36, countries], [42, german], [44, germanyToo], [45, numbers], [48, everybody], [51, wall], [57, name]];
const QUICK = [[.2, 2.2], [9.2, 10.1], [10.5, 11.3], [18, 19.8], [29, 30], [36, 37.4], [38, 38.7], [41.5, 42], [56.4, 57]]; // the camera or many things move fast here: blurred over half a picture's time
let now = 0; // the beat of the picture itself. Counting numbers go by it, or they would smear
const logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
const ready = Promise.all([LOGO && logo.decode(), ...["700 60px Funnel", "600 60px Funnel", "800 60px Funnel", "800 60px Any"].map((f) => document.fonts.load(f))]);
stage.draw(async (t) => {
  await ready; const b = now = t / BEAT + 1e-4, scene = SCENES.findLast(([at]) => b >= at)[1], many = QUICK.some(([a, z]) => b >= a && b < z) ? 6 : 1;
  for (let i = 0; i < many; i++) { g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; scene(b + i / many / 60); page.globalAlpha = 1 / (i + 1); page.drawImage(sheet, 0, 0); } page.globalAlpha = 1;
});
