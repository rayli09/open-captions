// Told in beats: `b` is a beat of the strings, as it was played. Every scene is one function, and hands something over to the next.
const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const press = (b, ats) => Math.max(0, ...ats.map((a) => { const d = (b - a) / .32; return d > -1 && d < 1 ? 1 - Math.abs(d) : 0; }));
const typed = (s, b, at, speed) => s.slice(0, Math.max(0, Math.floor((b - at) * speed)));
// ---------------------------------------------------------------- 1. a line on an invitation, and what we said no to
function refused(b) {
  sheet(true); const [x, y, z] = path(b, [[0, 960, 540, 1.24], [1, 960, 540, 1.3], [3.2, 690, 546, 2.55], [5.8, 700, 546, 2.5], [9, 960, 546, 2.35], [11.4, 960, 546, 2.4], [13, 960, 540, 1]]), away = both((b - 11.6) / 1.2);
  inside(() => { camera(x, y, z); inside(() => { C.globalAlpha = out(b + .8) * (1 - away); box(420, 478, 1080, 124, 62); fill("#0b241b"); line(GOLD, 2.5); box(430, 488, 1060, 104, 52); line("#c9a24b66", 1.2);
    const s = typed(REFUSED, b, 3.1, 6.2); if (s) words(s, 482, 562, 64, CREAM, "i"); else words(FIELD, 482, 566, 60, "#f7f0e066", "s"); if (b < 11) { const w = s ? wide(s, 64, "i") : 0; if (b % 1 < .6 || (b > 3 && b < 5.6)) { C.fillStyle = GOLD; C.fillRect(486 + w, 512, 2.5, 60); } } });
    if (b < 13) TILES.forEach((t, i) => { const k = back((b - 5.9 - i * 1.5) / 1); if (k > 0) tile(t, 930 + i * 124, 542 - 5 * Math.sin(b * 2 + i * 2), k * .58, .12 * Math.sin(b * 1.7 + i * 2)); }); });
  const q = clamp((b + .6) / 3.2); if (q < 1) glove(mix(1500, 640, both(q)), mix(900, 566, both(q)), 1, { press: press(b, [2.7]), a: 1 - out((b - 2.8) / .3) });
}
// ---------------------------------------------------------------- 2. into the basket
function basketful(b) {
  sheet(true); say(WANTED, 960, 330, 132, b, 13.4, { step: .55, gone: 20.2 }); const up = out((b - 14.6) / 1.4) - both((b - 21) / .9), y = 1220 - 330 * up; basket(960, y, 1.25, "back");
  TILES.forEach((t, i) => { const [x0, y0] = [930 + i * 124, 542], [x1, y1] = [720 + i * 240, 128], r = both((b - 12.6 - i * .1) / 1.3), d = clamp((b - 16.6 - i * .55) / 1.25), x = mix(mix(x0, x1, r), 960 + (i - 1) * 24, soft(d)), h = mix(mix(y0, y1, r), y - 30, d * d) - 110 * Math.sin(Math.PI * d) * (d < 1 ? 1 : 0); if (b < 21.9) tile(t, x, h + (d >= 1 ? 14 : 0), mix(mix(.58, .95, r), .66, d), .12 * Math.sin(b * 1.7 + i * 2) + (i - 1.2) * .9 * d); });
  basket(960, y, 1.25 * (1 + .05 * press(b, [17.9, 18.4, 19])), "front");
}
// ---------------------------------------------------------------- 3. a button, and what a click does
const TAPS = [25, 26, 26.7, 27.3, 27.8, 28.3, 28.7, 29.1, 29.5];
const HEAP = Array.from({ length: 26 }, (_, i) => { const a = i * 2.39996, r = i ? 150 + 134 * Math.sqrt(i) : 0; return { x: 960 + Math.cos(a) * r * 1.5, y: (i ? 560 : 760) + Math.sin(a) * r * .78, at: i ? TAPS[Math.min(8, 1 + Math.floor(Math.sqrt(i * 2.3)))] - .1 + rnd(i) * .3 : 23.4, s: 58 + 50 * rnd(i + 9), c: NEON[i % 5], t: (rnd(i + 40) - .5) * .5, w: ACCEPT[i % 4] }; });
function asked(b) {
  sheet(true); say(INSTEAD, 960, 370, 140, b, 21.3, { step: .55, kind: "i" });
  const fall = b - 32.1; HEAP.forEach((p, i) => { const f = Math.max(0, fall - rnd(i + 5) * .25), y = p.y + 620 * f * f; if (y < 1300) button(p.w, p.x, y, i ? p.s : 84, p.c, back((b - p.at) / .8) * (i ? 1 : 1 - .08 * press(b, TAPS)), (i ? p.t : 0) + f * p.t * 1.5); });
  const [x, y] = path(b, [[23.6, 1560, 1150], [24.8, 1010, 780], [25.4, 1010, 780], [25.9, 700, 560], [26.2, 700, 560], [26.6, 1260, 470], [26.9, 1260, 470], [27.2, 800, 800], [27.5, 1080, 330], [28, 520, 460], [28.4, 1420, 640], [28.9, 900, 560], [29.4, 1180, 760], [30, 1010, 640], [32.4, 1010, 640], [33.6, 1100, 1250]]); glove(x, y, 1.05, { press: press(b, TAPS), turn: b > 30 ? .05 * Math.sin((b - 30) * 9) * Math.exp(-(b - 30)) : 0 });
}
// ---------------------------------------------------------------- 4. then they ask again
function sure(b) {
  sheet(true); const go = both((b - 42.8) / 1.3), k = out((b - 33.6) / 1.4); inside(() => { C.globalAlpha = k * (1 - go); words(THEN, 130 - 500 * go, 590, 200, CREAM, "i"); });
  const x = mix(2700, 1280, out((b - 37.3) / 1.4)) - 320 * go, sh = Math.sin(b * 26) * 7 * Math.exp(-Math.max(0, b - 44.6) * 1.3) * (b > 44.6 ? 1 : 0), shrink = both((b - 45.4) / 1); if (b < 46.4) inside(() => { C.translate(x + sh, 540); C.scale(1 - shrink, 1 - shrink); const w = 1130, h = 520; inside(() => { lift(70, 26, .5); box(-w / 2, -h / 2, w, h, 34); fill("#ffffff"); }); box(-w / 2, -h / 2, w, 86, [34, 34, 0, 0]); fill("#ff2fa0"); words("Quick question!!!", -w / 2 + 40, -h / 2 + 60, 50, "#fff", "b"); words("×", w / 2 - 46, -h / 2 + 62, 62, "#fff", "n", "center"); box(-w / 2, -h / 2, w, h, 34); line("#111", 7);
    [SURE.slice(0, 3), SURE.slice(3)].forEach((r, j) => { let at = -w / 2 + 60; r.forEach((s, i) => { const q = back((b - 38.5 - (j * 3 + i) * .75) / .7), l = wide(s, 128, "b"); if (q > 0) inside(() => { C.translate(at + l / 2, 25 + j * 145); C.scale(q, q); words(s, 0, 0, 128, "#111", "b", "center"); }); at += l + 34; }); }); });
  // a stack of pleas, until the glove has had enough
  const [gx, gy] = path(b, [[52.4, 2100, 560], [53.8, 1560, 300], [54.4, 1540, 280], [55.6, 700, 560], [57, 960, 760], [57.6, 960, 780], [59, 1300, 1300]]), up = out((b - 53) / 1.3) - both((b - 58.6) / 1); if (b > 52.8) basket(960, 1230 - 250 * up, 1.35, "back");
  PLEAS.forEach(([s, c], i) => { const k = back((b - 45.6 - i * 1.45) / .85), hot = b < 47 + i * 1.45 ? 1 : 0, sweep = clamp((b - 54.5 - i * .22) / 2.5), x1 = 960 + (i % 2 ? 40 : -40), y1 = 200 + i * 152; if (k <= 0 || sweep >= 1) return; const p = Math.min(1, sweep / .5), d = clamp((sweep - .5) / .5), X = mix(mix(x1, 700, both(p)), 960, soft(d)), Y = mix(mix(y1, 520 + i * 22, both(p)), 1010, d * d) - 90 * Math.sin(Math.PI * d); button(s, X, Y, mix(s.length > 24 ? 74 : 86, 46, both(sweep)), c, k * (1 + .03 * hot * Math.sin(b * 12)), (i % 2 ? .02 : -.02) + p * (rnd(i) - .5) * .8 + d * 1.2); });
  if (b > 52.8) basket(960, 1230 - 250 * up, 1.35 * (1 + .04 * press(b, [57, 57.4, 57.9])), "front"); if (b > 52.4 && b < 59) glove(gx, gy, 1.15, { turn: path(b, [[54.2, .3], [55.6, -.6], [57, .1]])[0], press: press(b, [54.3]) });
}
// ---------------------------------------------------------------- 5. the card, and the name
function introduce(b) {
  const z = both((b - 63.2) / 1.7); if (z < 1) { sheet(true); say([MAY.split(" ")], 960, 330, 130, b, 59.6, { step: .5, kind: "i" }); }
  const up = out((b - 60.4) / 1.6), y = mix(1400, 690, up) - 150 * z, s = mix(1, 3.2, z ** 1.5), sway = (1 - z) * .03 * Math.sin(b * 1.3);
  if (z < 1) { inside(() => { C.translate(960, y); C.rotate(sway - .05 * (1 - up)); C.scale(s, s); lift(60, 26, .5); box(-310, -175, 620, 350, 10); fill("#fbf6ea"); C.shadowColor = "transparent"; box(-292, -157, 584, 314, 6); line(GOLD, 3); C.globalAlpha = 1 - z; }); seal(960, y, .95 * (1 + z), 1 - both((b - 63.2) / .6)); } else sheet(false);
  if (z > .8) { if (z < 1) inside(() => { C.globalAlpha = (z - .8) * 5; sheet(false); }); const q = both((b - 64.3) / 2.6), w = wide(NAME, 400, "s"), go = both((b - 71) / 1); inside(() => { C.globalAlpha = 1 - go; C.translate(960, 560 - 60 * go); const g = 1 + .012 * (b - 65); C.scale(g, g); C.save(); C.beginPath(); C.rect(-w / 2 - 120, -420, (w + 240) * q, 800); C.clip(); words(NAME, 0, 60, 400, INK, "s", "center"); C.restore(); flourish(0, 235, 520, out((b - 67) / 1.6)); }); if (b < 66) glove(960, y + 60, 1, { press: press(b, [63.2]), a: (1 - out((b - 63.6) / .4)) * out((b - 61.6) / .8) }); }
  else if (b > 61.4) glove(mix(1700, 1010, out((b - 61.4) / 1.4)), mix(1200, 740, out((b - 61.4) / 1.4)), 1, { press: press(b, [63.1]), a: 1 - out((b - 63.4) / .5) });
}
// ---------------------------------------------------------------- 6. what it is
function what(b) {
  sheet(false); say(WHAT, 960, 400, 168, b, 71.8, { step: .5, colour: INK, gone: 77 });
  const xs = [270, 360, 450, 540], go = both((b - 83) / 1); TO.forEach(([s, i], j) => { const k = out((b - 77.6 - j * 1.1) / 1.2), y = 330 + j * 170; if (k <= 0) return; inside(() => { C.globalAlpha = k * (1 - go); C.translate(-160 * (1 - k) - 500 * go * (1 + j * .2), 0); if (i) inside(() => { const q = back((b - 78 - j * 1.1) / .9); C.translate(xs[j] + 62, y - 44); C.scale(q * 1.25, q * 1.25); C.rotate(.1 * Math.sin(b * 1.8 + j)); icon(i, 1); }); words(s, xs[j] + (i ? 150 : 0), y, 142, j === 0 ? "#1b3a2eaa" : INK, j === 0 ? "i" : "g"); }); });
}
// ---------------------------------------------------------------- 7. a shop, its banner, and 1,482 switches
const COLS = 38, ROWS = 39;
function shop(b) {
  sheet(false); const up = out((b - 83.4) / 1.4), [x, y, z] = path(b, [[83, 960, 540, 1], [86.2, 960, 540, 1.02], [88.6, 1295, 872, 7]]);
  inside(() => { camera(x, y, z); inside(() => { C.translate(0, 1000 * (1 - up)); inside(() => { lift(80, 30, .35); box(200, 110, 1520, 860, 26); fill("#fff"); }); C.save(); box(200, 110, 1520, 860, 26); C.clip(); C.fillStyle = "#e9e4da"; C.fillRect(200, 110, 1520, 64); for (const i of [0, 1, 2]) { C.beginPath(); C.arc(236 + i * 30, 142, 9, 0, TAU); fill(["#ff6058", "#ffbd2e", "#29c940"][i]); } box(700, 124, 520, 36, 18); fill("#fff"); words(SHOP.url, 960, 150, 24, "#777", "n", "center");
    C.fillStyle = "#7a2cff"; C.fillRect(200, 174, 1520, 800); words(SHOP.name, 960, 350, 170, "#ffe600", "b", "center"); words(SHOP.line, 960, 420, 50, "#fff", "n", "center"); for (let i = 0; i < 5; i++) { box(260 + i * 290, 470, 240, 260, 20); fill(NEON[(i + 2) % 5]); inside(() => { C.translate(380 + i * 290, 590); C.scale(1.5, 1.5); C.lineCap = C.lineJoin = "round"; C.beginPath(); C.moveTo(-18, -50); C.lineTo(14, -50); C.lineTo(14, 8); C.quadraticCurveTo(44, 20, 40, 38); C.quadraticCurveTo(20, 50, -8, 34); C.quadraticCurveTo(-22, 26, -18, 8); C.closePath(); fill("#fff"); line("#111", 5); }); }
    C.fillStyle = `rgba(17,17,17,${.96 * soft((b - 85.9) / .8)})`; C.fillRect(200, 174, 1520, 800);   // the shop goes dark before the dive, or it flickers past
    const k = out((b - 84.6) / .8); C.translate(0, 420 * (1 - k)); C.fillStyle = "#111"; C.fillRect(200, 640, 1520, 330); words(SHOP.ask, 250, 730, 66, "#fff", "b"); words(SHOP.small, 252, 790, 40, "#ffffffcc", "n"); button(SHOP.yes, 615, 878, 84, "#8cff2e", 1 + .03 * Math.sin(b * 5)); words(SHOP.tiny, 1295, 878, 17, "#8a8a8a", "n", "center"); C.fillStyle = "#8a8a8a"; C.fillRect(1240, 882, 110, 1.4); C.restore(); }); });
  if (b > 85.2 && b < 88.9) glove(mix(2000, 960, both((b - 85.2) / 1.6)) + (b < 87 ? 335 * (1 - 0) * both((b - 85.2) / 1.6) : mix(335, 0, both((b - 86.2) / 2.4))), b < 86.4 ? mix(1200, 880, both((b - 85.2) / 1.2)) : mix(880, 556, both((b - 86.4) / 2.2)), 1, { press: press(b, [88.3]) });
}
function switches(b) {
  sheet(false); const k = out((b - 88.5) / .9), s = mix(1.12, 1, k), wave = (b - 91.6) * 330, off = clamp((b - 91.6) / 6.6);
  inside(() => { C.globalAlpha = Math.min(1, k * 1.6); camera(960, 540, s); let n = 0; for (let r = 0; r < ROWS; r++) for (let q = 0; q < COLS; q++) { const x = 960 + (q - 18.5) * 47, y = 540 + (r - 19) * 26.4, d = Math.hypot(x - 960, (y - 540) * 1.25), a = both((wave - d) / 120); const lift_ = Math.sin(Math.PI * clamp((wave - d) / 160)); n += a > .5 ? 1 : 0; toggle(x, y - 5 * lift_, 34 * (1 + .25 * lift_), 1 - a); } shop.left = COUNT - n; });
  const c = back((b - 89.4) / 1), done = b > 95.6; inside(() => { C.translate(960, 540); C.scale(c * (1 + .03 * press(b, [91.6])), c * (1 + .03 * press(b, [91.6]))); inside(() => { lift(80, 26, .45); box(-430, -230, 860, 460, 14); fill("#fdf8ec"); }); box(-408, -208, 816, 416, 8); line(GOLD, 3.5); const g = both((b - 97.4) / 1); inside(() => { C.globalAlpha = 1 - g; words(shop.left.toLocaleString("en-US"), 0, 45, 250, INK, "g", "center"); words(PARTNERS, 0, 140, 90, INK, "i", "center"); }); inside(() => { C.globalAlpha = g; words("All declined.", 0, 10, 140, INK, "g", "center"); words("With regret.", 0, 130, 150, WINE, "s", "center"); }); });
  if (b > 90 && b < 93.4) glove(mix(1800, 1130, out((b - 90) / 1.3)), mix(1250, 660, out((b - 90) / 1.3)) + 700 * both((b - 92.3) / 1), 1.1, { press: press(b, [91.6]) });
}
// ---------------------------------------------------------------- 8. a deal, answered with a card
function deal(b) {
  sheet(false); const k = back((b - 101.8) / 1), fall = Math.max(0, b - 109), tilt = .06 * Math.sin(b * 4) * (b < 106 ? 1 : 0) + .1 * out((b - 106.2) / .5) * (b > 106.2 ? 1 : 0) + fall * .12; if (k <= 0) return;
  inside(() => { C.translate(960, 540 + 760 * fall * fall); C.rotate(tilt * .35); C.scale(k, k); inside(() => { lift(90, 34, .5); box(-620, -400, 1240, 800, 44); fill("#ffe600"); }); box(-620, -400, 1240, 800, 44); line("#111", 10); inside(() => { C.translate(-330, -10); C.rotate(b < 106.2 ? b * 1.6 : 106.2 * 1.6); icon("wheel", 5.2, "#111"); }); inside(() => { C.translate(-330, -262); C.beginPath(); C.moveTo(-26, -20); C.lineTo(26, -20); C.lineTo(0, 40); C.closePath(); fill("#ff2020"); line("#111", 8); });
    words(DEAL.top, 260, -190, 170, "#ff2020", "b", "center"); words("SPIN TO WIN", 260, -85, 78, "#111", "b", "center"); words("10%", 260, 95, 200, "#ff2fa0", "b", "center"); button(DEAL.yes, 0, 262, 88, "#ff2fa0", 1 + .03 * Math.sin(b * 5)); words(DEAL.tiny, 0, 374, 27, "#7a6d00", "n", "center");
    const q = clamp((b - 105.3) / .9); if (q > 0) calling(CARD, 30, 20, 860, mix(1.9, 1, q ** 2), -.09 - .3 * (1 - q)); });
  if (b > 104.6 && b < 109) { const q = both((b - 104.6) / 1.5), g = both((b - 107) / 1.6); glove(mix(2250, 1330, q) + 920 * g, mix(300, 470, q) - 170 * g, 1.2, { press: press(b, [106.2]), turn: -.9 }); }   // from the side: from below it flickered
}
// ---------------------------------------------------------------- 9. the year, in three bars
function year(b) {
  const w = 1080 * (1 - both((b - 110.8) / 1.3)); inside(() => { C.beginPath(); C.rect(0, w, 1920, 1080 - w); C.clip(); sheet(true); const go = both((b - 123.4) / .9); C.globalAlpha = 1 - go; C.translate(0, -120 * go); say([YEAR.title.split(" ")], 250, 270, 92, b, 112, { align: "left", step: .25, kind: "i" });
    YEAR.rows.forEach(([s, n, l], i) => { const at = 113.6 + i * 2.6, k = out((b - at) / 1), q = both((b - at - .2) / 1.9), y = 430 + i * 200; if (k <= 0) return; C.save(); C.globalAlpha *= k; words(s, 250, y + 22, 84, CREAM, "g"); box(660, y - 46, Math.max(8, 800 * l * q), 92, 10); fill(i === 2 ? "#ff2fa0" : i ? "#a98540" : GOLD); const big = i === 2 ? 1 + .5 * back((b - at - 1) / .8) : 1; words(Math.round(n * q).toLocaleString("en-US"), 660 + Math.max(8, 800 * l * q) + 34, y + 30 * big, 92 * big, i === 2 ? "#ff7cc4" : CREAM, "g"); C.restore(); }); });
}
// ---------------------------------------------------------------- 10. what we decline, a list that rolls
function decline(b) {
  sheet(true); const n = DECLINE.list.length, at = path(b, [[124.6, 0], [125.6, 0], ...DECLINE.list.slice(1).flatMap((_, i) => [[126.4 + i * 1.5, i + 1], [127.1 + i * 1.5, i + 1]])], soft)[0], end = both((b - 137.1) / .8), size = 122, x = 800; inside(() => { C.globalAlpha = out((b - 124) / 1) * (1 - end); words(DECLINE.say, x - 170, 580, size, CREAM, "i", "right"); });
  DECLINE.list.forEach(([s, i], j) => { const d = j - at, a = clamp(1 - Math.abs(d) * .75) * out((b - 124.4) / 1); if (a <= 0) return; inside(() => { C.globalAlpha = a * (j === n - 1 ? 1 : 1 - end); C.translate(0, d * 190); inside(() => { C.globalAlpha *= 1 - end; words(s, x + 60, 580, size, CREAM, "g"); }); if (!(j === n - 1 && end > 0)) inside(() => { C.translate(x - 62, 538); C.rotate(-.25 * d); icon(i, 1.15); }); }); });
  if (end > 0) { const g = both((b - 137.6) / 1.5), z = 1.15 * mix(1, 34, g ** 2); inside(() => { C.translate(mix(x - 62, 960, both((b - 137.1) / 1.2)), mix(538, 540, end)); icon("cookie", z); if (g > .3) { C.globalAlpha = clamp((g - .3) * 2); C.beginPath(); C.arc(0, 0, 44 * z, 0, TAU); fill("#f7f0e0"); } }); }
}
// ---------------------------------------------------------------- 11. no, thank you
function goodbye(b) {
  sheet(false); const go = both((b - 144.4) / 1.4); inside(() => { C.globalAlpha = 1 - go; C.translate(0, -90 * go); say([LAST], 960, 610, 230, b, 139.4, { step: 1.15, colour: INK, kind: "i" }); });
  const q = both((b - 145.4) / 2.8), w = wide(NAME, 360, "s"); inside(() => { C.save(); C.beginPath(); C.rect(960 - w / 2 - 120, 100, (w + 240) * q, 700); C.clip(); words(NAME, 960, 560, 360, INK, "s", "center"); C.restore(); flourish(960, 705, 420, out((b - 147.6) / 1.4)); const k = out((b - 150.8) / 1.6); C.globalAlpha = k; words(TAG, 960, 850 + 30 * (1 - k), 74, INK, "g", "center"); });
  const s = clamp((b - 149.3) / .7); if (s > 0) seal(1460, 300, mix(2.4, 1.05, s ** 2) * (1 + .05 * press(b, [150.2])), Math.min(1, s * 2));
}
stage.draw(async (t) => { await ready; const b = beatAt(t); C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = 1; C.shadowColor = "transparent";
  if (b < 13) refused(b); else if (b < 21) basketful(b); else if (b < 33.6) asked(b); else if (b < 59.4) sure(b); else if (b < 71.8) introduce(b); else if (b < 84) { what(b); } else if (b < 88.6) shop(b); else if (b < 101.6) switches(b); else if (b < 112.6) { deal(b); if (b > 110.8) year(b); } else if (b < 124.2) year(b); else if (b < 139.1) decline(b); else goodbye(b); });
