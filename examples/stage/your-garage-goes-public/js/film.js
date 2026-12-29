// ---------------------------------------------------------------- the shots. s: beats since the shot began, k: 0 to 1 over the shot
const BIG = TALL ? 1000 : 900, MY = TALL ? M - 60 : M, SAFE = TALL ? 1500 : 1000;   // tall: words stay above SAFE, the apps lay their buttons under it
const ALL = [...THINGS.map((t) => t[0]), ...MORE];
let LOGOTYPE;
// two things side by side when wide, one above the other when tall
const LEFT = TALL ? C : X * .27, RIGHT = TALL ? C : X * .72;
function shown(name, text, s, { colour, size = BIG, x = C, y = MY, spin = 9, ink = INK, from = -40, r, ringed = true } = {}) {
  const k = back(s / .55), at = from + s * spin; shade(x, y + size * .47, size * .42 * k);
  const draw = () => thing(name, x, y, size * mix(.72, 1, k), at, { tip: (1 - out(s / .7)) * .10 });
  ringed ? ring(text, x, y + size * .06, (r ?? size * .60), -s * .42, draw, { ink, size: TALL ? 38 : 40, grow: clamp(s * 1.6) }) : draw();
}
// one thing at a time: its name on top, what the price does below
function item(i) {
  return (s) => {
    const [pic, name, change, text] = THINGS[i], c = COLOURS[i % COLOURS.length]; fill(c);
    if (TALL) { shown(pic, text, s, { size: 900, y: 900, r: 450, from: -34 }); say(name, C, 290, 150, s + .25, { wide: X - 90 }); say(change, C, 1460, 170, s - .3, { ink: colourOf(change), wide: X - 200 }); }
    else { const side = i % 2 ? -1 : 1, tx = side > 0 ? 90 : X - 90; shown(pic, text, s, { size: 860, x: C + side * 470, y: M + 6, r: 450, from: -34 }); say(inTwo(name), tx, 400, 190, s + .25, { align: side > 0 ? "left" : "right", wide: 850, every: .2, how: { stretch: "expanded" } }); say(change, tx, 780, 180, s - .4, { ink: colourOf(change), align: side > 0 ? "left" : "right", wide: 860 }); }
  };
}
const inTwo = (t) => { const w = t.split(" "); return w.length < 2 ? [t] : w.slice(1).map((_, i) => [w.slice(0, i + 1).join(" "), w.slice(i + 1).join(" ")]).sort((a, b) => Math.max(...a.map((x) => x.length)) - Math.max(...b.map((x) => x.length)))[0]; };
const across = TALL ? 3 : 6, down = 12 / across;
function board(s, { ripple = 0, prices = 1, zoom = 1 } = {}) {
  const w = X / across, h = (TALL ? 1290 : Y) / down;
  ALL.forEach((n, i) => { const x = (i % across + .5) * w, y = (Math.floor(i / across) + .5) * h, a = s - (i % across + Math.floor(i / across)) * .10, k = back(a / .5); if (a <= 0) return;
    G.fillStyle = COLOURS[(i + Math.floor(i / across) * (TALL ? 1 : 2)) % COLOURS.length]; G.fillRect(x - w / 2, y - h / 2, w + 1, h + 1);
    const lift = ripple ? Math.sin(ripple * 3.2 - i * .9) * 22 : 0, size = Math.min(w, h) * .84 * k; thing(n, x, y - h * .06 + lift * .4, size, -40 + ((s * 8 + i * 13) % 80));
    const v = PRICES[i] * (ripple ? 1 + .28 * Math.sin(Math.floor(ripple * 4) * 1.7 + i * 2.3) : 1), up = !ripple || Math.sin(Math.floor(ripple * 4) * 1.7 + i * 2.3) > 0; if (!prices) return;
    plain(TALL ? 44 : 38, 800); const t = (ripple ? up ? "▲ " : "▼ " : "") + money(v, false), wide = G.measureText(t).width + 34; slab(x - wide / 2, y + h / 2 - 78 + lift, wide, 58, 10, INK); put(t, x, y + h / 2 - 36 + lift, ripple ? up ? LIT : "#ff8a7f" : "#fff"); });
}
// the shape of a price over a day; `far`: how much of it is there, `wild`: how steep it ends
function line(x, y, w, h, far, wild, colour, thick = 9) {
  G.beginPath(); const n = 90, end = Math.floor(n * far); let px = x, py = y; for (let i = 0; i <= end; i++) { const p = i / n, v = .18 + .34 * p + .07 * Math.sin(p * 17) + .05 * Math.sin(p * 41 + 1) + wild * Math.max(0, p - .55) ** 2 * 3.2; px = x + w * p; py = y + h * (1 - v); i ? G.lineTo(px, py) : G.moveTo(px, py); }
  G.strokeStyle = colour; G.lineWidth = thick; G.lineJoin = G.lineCap = "round"; G.stroke(); G.lineTo(px, y + h); G.lineTo(x, y + h); const g = G.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, colour + "44"); g.addColorStop(1, colour + "00"); G.fillStyle = g; G.fill(); G.fillStyle = colour; G.beginPath(); G.arc(px, py, thick * 1.8, 0, 7); G.fill();
}
// the product: a phone with everything you own in it
function phone(x, y, h, s) {
  const w = h * .485, u = h / 1000; G.save(); G.translate(x - w / 2, y - h / 2); G.shadowColor = "#0c0b1055"; G.shadowBlur = 60; G.shadowOffsetY = 30; slab(0, 0, w, h, 70 * u, INK); G.shadowColor = "transparent"; slab(12 * u, 12 * u, w - 24 * u, h - 24 * u, 60 * u, PAPER); G.beginPath(); G.roundRect(12 * u, 12 * u, w - 24 * u, h - 24 * u, 60 * u); G.clip(); slab(w / 2 - 60 * u, 30 * u, 120 * u, 30 * u, 15 * u, INK);
  const L = 44 * u; plain(24 * u, 700); put(APP.title, L, 112 * u, "#6d6a78", "left"); const v = APP.total * (1 + .012 * Math.sin(Math.floor(s * 2) * 2.1)) * out((s + .6) / 2); font(fits([money(APP.total * 1.1)], 64 * u, w - 2 * L)); put(money(v), L, 180 * u, INK, "left"); plain(24 * u, 800); put("▲ 6.4% " + APP.today, L, 224 * u, UP, "left");
  line(L, 232 * u, w - 2 * L, 170 * u, out((s - .2) / 2.4, 2), .1, UP, 6 * u);
  const scroll = ease((s - 5) / 3) * 3.0; G.save(); G.beginPath(); G.rect(0, 430 * u, w, h); G.clip();
  THINGS.forEach(([n, name, change], i) => { const yy = (440 + (i - scroll) * 108) * u, k = out((s - .5 - i * .18) / .6); if (k <= 0) return; G.globalAlpha = k; slab(L - 14 * u, yy + (1 - k) * 60 * u, w - 2 * L + 28 * u, 98 * u, 22 * u, "#fff"); slab(L - 4 * u, yy + 10 * u + (1 - k) * 60 * u, 78 * u, 78 * u, 16 * u, COLOURS[i % COLOURS.length]); G.globalAlpha = 1; thing(n, L + 35 * u, yy + 49 * u + (1 - k) * 60 * u, 74 * u * k, -40 + ((s * 16 + i * 17) % 80)); G.globalAlpha = k; font(23 * u, { weight: 800, stretch: "normal" }); put(name, L + 90 * u, yy + 46 * u + (1 - k) * 60 * u, INK, "left"); plain(20 * u, 700); put(change, L + 90 * u, yy + 76 * u + (1 - k) * 60 * u, colourOf(change), "left"); put("$" + PRICES[i], w - L, yy + 60 * u + (1 - k) * 60 * u, INK, "right"); G.globalAlpha = 1; });
  G.restore(); G.restore();
}
const bubble = (t, x, y, size, mine) => { font(size, { weight: 700, stretch: "normal" }); G.letterSpacing = "0px"; const w = G.measureText(t).width + size * 1.5, h = size * 1.9; slab((mine ? x - w : x) - 6, y - 6, w + 12, h + 12, h / 2 + 6, COLOURS[0]); slab(mine ? x - w : x, y, w, h, h / 2, mine ? "#2f6bff" : "#fff"); put(t, (mine ? x - w : x) + size * .75, y + size * 1.27, mine ? "#fff" : INK, "left"); return [w, h]; };
const HY = TALL ? 830 : M, HX = TALL ? C : X * .74, HY2 = TALL ? 560 : M;

//             beats, what is seen
const SHOTS = [
  // 0 a ship, four hundred years ago: the year counts up behind it
  [4, (s) => { fill(COLOURS[0]); const n = Math.min(4, 1 + Math.floor(s / .5)), size = TALL ? 460 : 620; font(size); G.letterSpacing = -.05 * size + "px"; const f = fits(["0000"], size, X - (TALL ? 60 : 120)); font(f); const all = G.measureText(THEN.year).width; put(THEN.year.slice(0, n), C - all / 2, (TALL ? 560 : M) + f * .36, INK, "left"); const y = TALL ? 1010 : M + 20, z = TALL ? 1060 : 1010; shade(C, y + z * .43, z * .42, .3); thing("ship", C + mix(-60, 0, out(s / 3)), y, z * mix(.82, 1, out((s + .4) / 2)), -56 + s * 9); }],
  [4, (s) => { fill(COLOURS[0]); const x = TALL ? C : X * .715, y = TALL ? 1010 : M + 20, z = TALL ? 980 : 880; shade(x, y + z * .43, z * .42, .3); ring(THEN.ring, x, y + z * .10, z * .56, -s * .35, () => thing("ship", x, y, z, -20 + s * 9), { size: TALL ? 40 : 42, grow: clamp(s * 1.2 + .3) }); say(THEN.lines, TALL ? C : 90, TALL ? 330 : M, TALL ? 150 : 180, s + .1, { align: TALL ? "center" : "left", wide: TALL ? X - 90 : 860, every: 1, lead: 1.0, how: { stretch: "expanded" } }); }],
  // 2 the years go by
  [4, (s) => { fill(INK); const a = Number(THEN.year), b = Number(NOW.year), v = mix(a, b, ease(s / 2.6)), size = TALL ? 230 : 250, still = ease((s - 2.5) / .3); font(size); for (let i = -4; i <= 4; i++) { const n = Math.floor(v) + i, d = n - v, y = M + d * size * .98; if (n < a || n > b) continue; G.globalAlpha = Math.max(0, 1 - Math.abs(d) * mix(.24, .30, still)); font(size * (1 - Math.abs(d) * .05)); put(String(n), C, y + size * .35, n === b && still > .5 ? LIT : still > .5 ? "#8d8a99" : "#54515e"); } G.globalAlpha = 1; }],
  // 3 you have a garage: the door goes up
  [2, (s) => { fill(PAPER); say(NOW.you[0], C, M - (TALL ? 60 : 0), TALL ? 420 : 520, s + .25, { ink: INK }); }],
  [2, (s) => { fill(PAPER); say(NOW.you[1], C, M - (TALL ? 60 : 0), TALL ? 420 : 520, s + .25, { ink: INK }); }],
  [4, (s) => { fill("#17151d"); const up = ease((s - 1.7) / 1.5), n = ALL.length; ALL.forEach((t, i) => { const col = TALL ? 3 : 6, r = Math.floor(i / col), z = TALL ? 430 : 480, x = (i % col + .5) * X / col, y = (TALL ? 420 : 300) + r * (TALL ? 350 : 470); thing(t, x + (r % 2 ? 30 : -30), y, z, -30 + s * 8 + i * 5); });
    const drop = -Y * up; for (let i = 0; i < 12; i++) { const h = Y / 11.5, y = drop + i * h; G.fillStyle = i % 2 ? "#e2ddd0" : "#d8d2c4"; G.fillRect(0, y, X, h + 1); G.fillStyle = "#00000022"; G.fillRect(0, y + h - 7, X, 7); } G.save(); G.beginPath(); G.rect(0, 0, X, Math.max(0, Y + drop)); G.clip(); G.translate(0, drop); say(NOW.you[2], C, M - (TALL ? 60 : 0), TALL ? 300 : 400, s + .25); G.restore(); G.fillStyle = INK; G.fillRect(0, Y + drop - 4, X, 16); }],
  ...THINGS.map((_, i) => [2, item(i)]),
  // everything has a price, and it moves
  [4, (s) => { fill(INK); board(s + .6); if (s > 1.2) { const k = out((s - 1.2) / .4), y = TALL ? 1470 : M, h = TALL ? 360 : 330; G.fillStyle = INK; G.fillRect(0, y - h * k / 2, X, h * k); say(BOARD[0], C, y, TALL ? 130 : 150, s - 1.3, { ink: "#fff", every: .4 }); } }],
  [4, (s) => { fill(INK); board(9, { ripple: s + .4 }); const y = TALL ? 1470 : M, h = TALL ? 360 : 230; G.fillStyle = INK; G.fillRect(0, y - h / 2, X, h); say(BOARD[1], C, y, TALL ? 120 : 170, s + .1, { ink: LIT }); }],
  // the product
  [10, (s) => { fill(COLOURS[1]); if (TALL) { say(APP.head, C, 250, 130, s, { gone: 6 }); say(APP.after, C, 250, 130, s - 6.2, {}); phone(C, 1180 + (1 - out((s + .2) / .9)) * 900, 1500, s); } else { say(APP.head, 90, M, 190, s, { align: "left", wide: 1010, gone: 6, how: { stretch: "expanded" } }); say(APP.after, 90, M, 190, s - 6.2, { align: "left", wide: 1010, how: { stretch: "expanded" } }); phone(X * .76, M + 180 + (1 - out((s + .2) / .9)) * 700, 1240, s); } }],
  // the bell
  [2, (s) => { fill(COLOURS[3]); const j = Math.exp(-((s * 2) % 1) * 5) * Math.sin(s * 60) * 9; thing("mantel-clock", C + j, TALL ? 980 : M + 130, TALL ? 1000 : 980, 0, { tip: j * .002 }); say(BELL[Math.min(1, Math.floor(s))], C, TALL ? 400 : 170, TALL ? 230 : 230, (s % 1) + .3); }],
  // the horse
  [2, (s) => horse(s, 0, STAR.name)], [2, (s) => horse(s, 1, STAR.from)], [2, (s) => horse(s, 2, STAR.ups[0], 1)], [2, (s) => horse(s, 3, STAR.ups[1], 2)], [3, (s) => horse(s, 4, STAR.ups[2], 3)],
  [3, (s) => { fill(INK); const y = TALL ? MY : M; say(STAR.market, C, y, TALL ? 300 : 420, s + .3, { ink: LIT, every: .5, lead: .94 }); }],
  [2, (s) => { fill(COLOURS[4]); shade(C, HY + (TALL ? 420 : 380), 380); thing("horse", C, HY - (TALL ? 40 : 60), TALL ? 860 : 800, 205 + s * 3); say(STAR.wait, C, TALL ? 1400 : 960, TALL ? 100 : 110, s + .2, { wide: X - 120 }); }],
  // everybody writes
  [10, (s) => { fill(COLOURS[0]); const size = TALL ? 54 : 50, h = size * 2.12, n = Math.min(8, 1 + Math.floor(s * 1.5)), low = TALL ? 1500 : 1010; shade(HX, HY2 + 400, 380); thing("horse", HX, HY2, 860, 150 + s * 6);
    for (let i = 0; i < n; i++) { const me = i === 5, y = low - (n - i) * h; bubble(me ? ANSWER : CHAT[(i > 5 ? i - 1 : i) % CHAT.length], me ? (TALL ? X - 60 : 890) : 60, y, size, me); }
    // then they come from everywhere and stay where they land, so that nothing flashes
    const cols = TALL ? 2 : 4, rows = TALL ? 13 : 9, total = cols * rows, m = Math.floor(clamp((s - 5) / 4.4) ** 1.7 * total); for (let i = 0; i < m; i++) { const q = (i * (TALL ? 11 : 23)) % total, x = (q % cols) * X / cols + rnd(i) * 110 - 40, y = Math.floor(q / cols) * (TALL ? Y : Y) / rows + rnd(i + 90) * 26, k = i === m - 1 ? back(((clamp((s - 5) / 4.4) ** 1.7 * total) % 1) * 1.6) : 1; G.save(); G.translate(x, y); G.rotate((rnd(i + 40) - .5) * .16); G.scale(k, k); bubble(CHAT[(i + 6) % CHAT.length], 0, 0, size * 1.12, false); G.restore(); } }],
  [4, (s) => { const i = Math.floor(s); fill([COLOURS[4], COLOURS[2], COLOURS[4], COLOURS[2]][i]); thing("horse", C, TALL ? 1010 : M + 60, (TALL ? 940 : 920) + i * 60, s * 170, { tip: Math.sin(s * Math.PI) * .10 }); font(TALL ? 330 : 460); say(SELL, C, TALL ? 330 : 250 + (i % 2) * 560, TALL ? 330 : 420, (s % 1) + .35, { ink: INK }); }],
  // and silence
  [10, (s) => { fill(INK); const x = TALL ? C : X * .70, y = TALL ? 760 : M + 10, z = TALL ? 980 : 940, l = clamp((s - .8) / .5); G.save(); G.globalAlpha = ease(l); const g = G.createRadialGradient(x, y, 0, x, y, z * .62); g.addColorStop(0, "#4a4458"); g.addColorStop(1, "#0c0b1000"); G.fillStyle = g; G.fillRect(0, 0, X, Y); if (l > 0) thing("cables", x, y, z, -30 + s * 5); G.restore();
    const tx = TALL ? C : 90, o = { ink: "#fff", align: TALL ? "center" : "left", wide: TALL ? X - 110 : 820 }; if (s < 4.6) { say(HOLD.name, tx, TALL ? 1350 : M - 60, TALL ? 130 : 130, s - 1.2, { ...o, gone: 3.0 }); say(HOLD.price, tx, TALL ? 1550 : M + 160, 90, s - 2.6, { ...o, ink: LIT, how: { face: "Mono", weight: 800 }, gone: 1.6 }); } else { say(HOLD.never, tx, TALL ? 1360 : M - 40, TALL ? 150 : 140, s - 4.7, o); say(HOLD.why, tx, TALL ? 1500 : M + 90, TALL ? 40 : 36, s - 6.6, { ...o, ink: "#b9b4c6", how: { face: "Mono", weight: 500 }, wide: TALL ? X - 160 : 860 }); } }],
  // the name
  [8, (s) => { fill(COLOURS[0]); const y = TALL ? 760 : M - 70; if (LOGOTYPE) { const f = Math.min((X - (TALL ? 140 : 420)) / LOGOTYPE.width, (TALL ? 420 : 380) / LOGOTYPE.height), k = back(s / .6); G.drawImage(LOGOTYPE, C - LOGOTYPE.width * f * k / 2, y - LOGOTYPE.height * f * k / 2, LOGOTYPE.width * f * k, LOGOTYPE.height * f * k); } else say(NAME, C, y, 330, s + .3, { wide: X - (TALL ? 80 : 140) });
    TALL ? say(LINE, C, y + 260, 90, s - 1.2, { how: { weight: 700, stretch: "normal" }, every: .4, lead: 1.1 }) : say(LINE.join(" "), C, y + 210, 84, s - 1.2, { how: { weight: 700, stretch: "normal" } }); }],
  // sold
  [9, (s) => { fill(COLOURS[1]); const x = TALL ? C : X * .70, y = TALL ? 1010 : M, z = TALL ? 900 : 940; shade(x, y + z * .48, z * .4); thing("horse", x, y, z, 130 + s * 7); const tx = TALL ? C : 90, o = { align: TALL ? "center" : "left", wide: TALL ? X - 110 : 900 };
    if (s < 3.6) { say(SOLD.word, tx, TALL ? 330 : M - 60, TALL ? 240 : 250, s + .2, { ...o, gone: 3.4 }); say(SOLD.price, tx, TALL ? 1520 : M + 130, 120, s - 1.2, { ...o, ink: UP, how: { face: "Mono", weight: 800 }, gone: 2 }); } else { say(SOLD.buyer, tx, TALL ? 190 : M - 230, TALL ? 80 : 90, s - 3.7, { ...o, ink: "#3c4a63" }); say(SOLD.who, tx, TALL ? 410 : M + 20, TALL ? 165 : 190, s - 5.2, { ...o, every: .5 }); } }],
];
function horse(s, i, words, up = 0) {
  fill(COLOURS[[4, 0, 2, 3, 1][i]]); const x = TALL ? C : X * .70, y = HY + 10, z = (TALL ? 760 : 760) * (1 + up * .10), t = 60 + (HORSE_AT[i] + s) * 13;
  if (up) line(0, TALL ? 300 : 60, X, TALL ? 1500 : Y - 60, .55 + .15 * up + s * .05, up * .5 - .3, "#0a8f3c", TALL ? 16 : 18);
  shade(x, y + z * .47, z * .40); const draw = () => thing("horse", x, y, z * mix(.94, 1, back((s + .2) / .5)), t); up === 3 ? ring(STAR.ring, x, y + z * .10, z * .56, -s * .5, draw, { size: TALL ? 44 : 46, grow: clamp(s * 1.4) }) : draw();
  say(words, TALL ? C : 90, TALL ? 1400 : M, TALL ? (up ? 220 : 150) : (up ? 230 : 150), s + .2, { align: TALL ? "center" : "left", wide: TALL ? X - 110 : up ? 1000 : 900, every: .4, ink: INK });
}
const HORSE_AT = [0, 2, 4, 6, 8], STARTS = SHOTS.reduce((a, [d]) => [...a, a.at(-1) + d], [0]);
const ready = Promise.all([...["ship", "horse", "cables", "mantel-clock", ...ALL].map(async (n) => { PIC[n] = await load(`assets/things/${n}.webp`); }), document.fonts.load("900 90px Wide"), document.fonts.load("700 40px Mono"), ...(LOGO ? [load(`assets/${LOGO}`).then((i) => { LOGOTYPE = i; })] : [])]);
stage.draw(async (t) => { await ready; const b = Math.round(t * FPS) / FPS / BEAT; let q = 0; while (q + 1 < SHOTS.length && b >= STARTS[q + 1] - 1e-6) q++; G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; SHOTS[q][1](b - STARTS[q], (b - STARTS[q]) / SHOTS[q][0]); });
