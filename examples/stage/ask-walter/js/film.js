// ---------------------------------------------------------------- the wax pencil
const RED = "#e8281a", CREAM = "#fbf1da", INK = "#231a15", X = 1920, Y = 1080;
let third = 0;   // the drawing is done again on every third picture
const shake = (n, by = 5) => (chance(n * 3.7 + third * 11.3) - .5) * by;
function line(points, wide = 20, k = 1, seed = 1) {   // through all points [x, y], as far as k
  const s = []; for (let i = 0; i < points.length - 1; i++) { const p = (j) => points[clamp(j, 0, points.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; for (let u = 0; u < 1; u += .1) s.push([0, 1].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3))); } s.push(points.at(-1));
  const n = s.length * clamp(k); P.strokeStyle = RED; P.lineCap = "round"; for (let i = 1; i < n; i++) { P.lineWidth = wide * (.82 + .3 * chance(seed + i * .37) + .1 * Math.sin(i * .5)); P.beginPath(); P.moveTo(s[i - 1][0] + shake(seed + (i - 1) * .1, 3), s[i - 1][1] + shake(seed + (i - 1) * .1 + 40, 3)); P.lineTo(s[i][0] + shake(seed + i * .1, 3), s[i][1] + shake(seed + i * .1 + 40, 3)); P.stroke(); }
}
const at = (x, y, size, turn, draw) => { P.save(); P.translate(x, y); P.rotate(turn); P.scale(size / 100, size / 100); draw(); P.restore(); };
// a question mark 100 high around its middle; k: how much of it is drawn
const ask = (x, y, size, k = 1, turn = 0, seed = 1) => k > 0 && at(x, y, size, turn + shake(seed + 90, .05), () => { const w = 15 * Math.max(1, 34 / size) ** .5; line([[-25, -24], [-20, -42], [2, -50], [24, -38], [23, -16], [5, -1], [1, 20]], w, k * 1.25, seed); if (k > .8) line([[0, 43], [2, 45]], w * 1.5, 1, seed + 5); });
const shout = (x, y, size, k = 1, turn = 0, seed = 1) => k > 0 && at(x, y, size, turn, () => { line([[2, -50], [0, 18]], 17, k * 1.3, seed); if (k > .8) line([[-1, 43], [1, 45]], 22, 1, seed + 5); });
const hop = (k) => pop(clamp(k)); // size while it appears
const mark = (x, y, size, k, turn = 0, seed = 1) => k > 0 && ask(x, y, size * hop(k * 2.2), 1, turn, seed);
function arrow(x, y, tx, ty, k, bend = 40) { const mx = (x + tx) / 2 - (ty - y) / Math.hypot(tx - x, ty - y) * bend, my = (y + ty) / 2 + (tx - x) / Math.hypot(tx - x, ty - y) * bend; line([[x, y], [mx, my], [tx, ty]], 15, k * 1.4, 3); if (k > .65) { const a = Math.atan2(ty - my, tx - mx); line([[tx - 52 * Math.cos(a - .55), ty - 52 * Math.sin(a - .55)], [tx, ty], [tx - 52 * Math.cos(a + .55), ty - 52 * Math.sin(a + .55)]], 15, (k - .65) * 4, 4); } }
function name(text, x, y, size, k, turn = -.06) { if (k <= 0) return; P.save(); P.translate(x, y); P.rotate(turn + shake(7, .012)); P.font = `400 ${size}px Pencil`; P.textAlign = "center"; P.fillStyle = P.strokeStyle = RED; P.lineWidth = size * .035; const n = Math.ceil(clamp(k) * text.length), w = P.measureText(text).width; P.textAlign = "left"; let cx = -w / 2; [...text].slice(0, n).forEach((c, i) => { const y0 = shake(i + 20, size * .035); P.fillText(c, cx, y0); P.strokeText(c, cx, y0); cx += P.measureText(c).width; }); P.restore(); }
const ring = (x, y, rx, ry, k, seed = 1, wide = 15) => line([...Array(15)].map((_, i) => { const a = -2.2 + i / 14 * 7; return [x + Math.cos(a) * rx * (1 + i * .006), y + Math.sin(a) * ry * (1 + i * .006)]; }), wide, k, seed);
const along = (points, k) => { const n = points.length - 1, q = clamp(k) * n, i = Math.min(n - 1, Math.floor(q)); return [0, 1].map((a) => mix(points[i][a], points[i + 1][a], q - i)); };

// ---------------------------------------------------------------- what the pencil does in every shot: b is the beat, counted from its cut
const DRAWN = [
  (b) => { name("WALTER", 300, 300, 170, (b - .55) * 1.6); arrow(420, 360, 610, 420, (b - 1.3) * 1.8, -40); },
  (b) => { mark(540, 480, 210, b - .15, -.06, 1); mark(1570, 505, 190, b - .4, .08, 2); },
  (b) => { ask(1450, 330, 470, b * .9, .1); if (b > 1.6) [[1130, 130, 130, -.3], [1720, 640, 150, .3], [1740, 170, 120, .2], [300, 240, 150, -.25], [330, 620, 120, -.1]].forEach(([x, y, s, r], i) => mark(x, y, s, b - 1.6 - i * .3, r, i + 3)); },
  (b) => { [[520, 720], [1160, 890], [560, 200]].forEach(([x, y], i) => { const k = (b - .1 - i * .5) * 4; line([[x - 80, y - 70], [x + 80, y + 70]], 20, k, i); line([[x + 80, y - 70], [x - 80, y + 70]], 20, k - 1, i + 9); }); },
  (b) => { const k = ease((b - .35) / .9), [x, y] = [mix(1480, 720, k), 170 + 60 * k - Math.sin(k * Math.PI) * 60]; ask(x, y, 250, clamp(b * 4), mix(.2, -.12, k)); name("CAROL", 250, 740, 170, (b - .9) * 1.8); },
  (b) => { ask(905, 480, 210, 1, b * 2.6, 1); },
  (b) => { [0, .3, .6].forEach((d, i) => { const k = (b - d) / 1.1; if (k > 0) ask(mix(1330, 1480 + i * 130, out(k)), mix(360, 620 - i * 200, out(k)), 60 + (100 + i * 45) * clamp(k), 1, .15 + i * .1, i); }); name("FRANK", 480, 640, 190, (b - .75) * 1.7); },
  (b) => [[[300, 330], [980, 560], [1830, 860]], [[330, 90], [1020, 260], [1860, 500]], [[100, 640], [900, 900], [1300, 1010]]].forEach((p, i) => [0, .4, .8].forEach((d, j) => { const k = b * .9 + d - .35 + i * .12; if (k > 0 && k < 1) { const [x, y] = along(p, k); ask(x, y - 60, 130, 1, .25, i * 3 + j); } })),
  (b) => [[340, 130, 150], [850, 150, 135], [1130, 190, 120], [1310, 190, 105], [1480, 205, 95], [1610, 220, 85], [1740, 235, 78]].forEach(([x, y, s], i) => mark(x, y, s, b * 1.3 - i * .13, (i % 2 - .5) * .3, i)),
  (b) => { const k = out(b / .7, 2); ask(mix(1050, 1530, k), mix(830, 380, k), mix(60, 330, k), 1, .15); },
  (b) => { const k = out(b / .7, 2); ask(mix(760, 330, k), mix(920, 380, k), mix(60, 330, k), 1, -.15); },
  (b) => [[440, 740], [1010, 420], [820, 160], [1220, 760], [620, 500]].forEach(([x, y], i) => mark(x, y, 170, b - i * .13, (i % 2 - .5) * .4, i)),
  (b) => [[180, 90, 95], [300, 400, 140], [730, 380, 120], [1010, 420, 150], [1190, 200, 95], [1490, 260, 110], [1760, 100, 110], [1760, 400, 140], [900, 200, 80]].forEach(([x, y, s], i) => mark(x, y - (Math.floor(b * 4 + i) % 2) * 26, s, b * 1.4 - i * .1, (i % 2 - .5) * .3, i)),
  (b) => [[830, 400], [1100, 640], [590, 640], [970, 890], [1530, 420], [360, 400]].forEach(([x, y], i) => mark(x, y, 180, b * 1.6 - i * .22, (chance(i) - .5) * .5, i)),
  (b) => { ask(420, 400, 400, b * 1.15, -.08); },
  (b) => [0, 1, 2].forEach((i) => { const k = b - .2 - i * .5; if (k > 0) ask(320 + i * 640 + 70, mix(640, 330, pop(k * 1.6)), 330, 1, (i - 1) * .06, i); }),
  (b) => { ring(990, 420, 800, 330, b * 1.1, 2, 18); mark(975, 420, 250, b - .8); },
  (b) => { mark(610, 480, 190, b - .05, -.1); },
  (b) => { mark(1330, 300, 330, b - .1, .15); },
  (b) => { mark(460, 330, 330, b - .05, -.15); },
  (b) => { const k = out(b / .6, 2); ask(mix(1090, 640, k), mix(330, 300, k), mix(90, 420, k), 1, -.2); },
  (b) => { ring(960, 480, 860, 400, b * 1.3, 2, 18); mark(960, 560, 200, b - .4); },
  (b) => { ring(960, 500, 890, 430, b * 1.6, 2, 18); ring(950, 500, 700, 330, b * 1.6 - .35, 5, 18); mark(960, 640, 200, b - .4); },
  (b) => { [890, 700, 520].forEach((w, i) => ring(960, 510, w, 430 - i * 100, b * 1.9 - i * .25, 2 + i * 3, 18)); },
  (b) => { ask(1795, 570, 200, (b - .15) * 1.6, 0); if (b > .6) [0, 1, 2, 3].forEach((i) => { const k = (b * .7 + i * .25) % 1; ask(1290 - 90 * k + i * 12, 270 - 250 * k, 40 + 110 * k, 1, -.3 + k, i); }); },
  (b) => { ask(330, 540, 210, 1, b * 5, 1); },
  (b) => { mark(1130, 280, 170, b - .05, 0); },
  (b) => { if (b < .55) ask(1630, 150, 260, 1, .2 * Math.sin(b * 20)); else ask(mix(520, 60, (b - .55) / .95), 330 + Math.abs(Math.sin(b * 12)) * -60, 220, 1, -.2); },
  (b) => { mark(1480, 600, 330, b - .05, .1); },
  (b) => { const f = (u) => 640 - 430 * u, w = (u) => 520 + Math.sin(u * 9 - b * 14) * 22; line([...Array(9)].map((_, i) => [f(i / 8), w(i / 8)]), 9, b * 4, 1); if (b > .25) ask(120, 520 + Math.sin(b * 14) * 20, 280, 1, .1 * Math.sin(b * 14)); },
  (b) => [[240, 590], [820, 450], [1090, 510], [460, 720], [1230, 660]].forEach(([x, y], i) => { line([[x + 335, y - 10], [x + 370, y - 4]], 6, 1, i); ask(x + 415, y - 8, 105, 1, .12 * Math.sin(b * 14 + i), i); }),
  (b) => { mark(985, 300, 230, b - .1); [0, 1, 2].forEach((i) => ring(1650, 230, 170 + i * 80, 150 + i * 70, (b - .3 - i * .2) * 2, i, 10)); },
  (b) => { [0, 1, 2].forEach((i) => { const k = (b - i * .3); mark(840 - i * 270, 480 - i * 130, 130 + i * 90, k, -.15, i); }); },
  (b) => { name("PROFESSOR", 420, 330, 150, (b - .05) * 2.4, -.05); arrow(560, 390, 720, 520, (b - .4) * 3, -40); },
  (b) => { const k = (b - .1) * 2.6; ring(800, 480, 165, 130, k, 1, 17); ring(1165, 475, 165, 130, k - .4, 2, 17); line([[965, 470], [1000, 470]], 17, k - .8, 3); line([[1330, 450], [1530, 400]], 15, k - .9, 4); line([[640, 455], [560, 430]], 15, k - .9, 5); },
  (b) => { mark(960, 480, 330, b - .05); },
  (b) => { mark(1500, 480, 330, b - .05, .05); },
  (b) => { mark(960, 640, 300, b - .02); },
  (b) => { ask(1060, 420, 230, b * 2.2, .1); },
  (b) => { ask(680, 135, 190, 1, b * 4, 1); ask(1235, 135, 190, 1, b * 4 + 2, 2); name(`DAY ${1 + Math.floor(b / .5)}`, 1580, 970, 190, 1, -.04); },
  (b) => { name(`DAY ${4 + Math.floor(b / .5)}`, 1580, 970, 190, 1, -.04); },
  (b) => { name(`DAY ${6 + Math.floor(b / .6)}`, 1640, 970, 190, 1, -.04); line([...Array(12)].map((_, i) => { const a = -1.4 + i * .5; return [960 + Math.cos(a) * 330, 530 + Math.sin(a) * 330]; }), 16, b * 1.3, 2); },
  (b) => { name(`DAY ${8 + Math.floor(b / .9 > 1 ? 1 : 0)}`, 430, 300, 190, 1, -.06); if (b > .3) ["z", "z", "Z"].forEach((c, i) => name(c, 1230 + i * 90, 330 - i * 90, 90 + i * 40, (b - .3 - i * .35) * 3, .1)); },
  (b) => { const f = Math.max(0, b - .55); shout(1230, 610 - 220 * f * f, 300 + 60 * f, (b - .1) * 2, 0); if (f > 0) [-1, 0, 1].forEach((i) => line([[1230 + i * 45, 810 - 220 * f * f], [1230 + i * (90 + 60 * f), 900 + 30 * f - 160 * f * f]], 14, f * 4, i + 3)); },
  (b) => { const k = pop(b / .7); shout(1570, 300 - 60 * k + 30, 330 * k, 1, .12); shout(560, 210, 200 * pop(b / .7 - .4), 1, -.12, 2); },
  (b) => { ring(1170, 600, 470, 165, (b - 2.1) * 1.3, 2, 18); },
  (b) => { const k = clamp((b - 1.4) / .35), y = mix(-300, 250, k * k), s = b > 1.75 ? Math.exp(-(b - 1.75) * 5) * Math.cos((b - 1.75) * 16) : 0; if (b > 1.4) at(1105, y, 100, 0, () => { P.scale(1 + .3 * s, 1 - .3 * s); }), ask(1105, y + 40 * s, 420 * (1 - .12 * s), 1, .06 + .2 * s); },
  () => {},
  (b) => { arrow(130, 560, 380, 960, (b - 1.3) * 1.6, 70); },
  (b) => { ring(1390, 480, 420, 290, b * 1.5, 2, 26); arrow(720, 330, 960, 400, (b - .7) * 2, -40); name("HERE", 560, 330, 210, (b - .55) * 3); },
  () => {},
];

// ---------------------------------------------------------------- the filmed part
const kept = new Map(), shot = (n) => { if (!kept.has(n)) { const i = new Image(); i.src = `assets/shots/${String(n).padStart(4, "0")}.webp`; kept.set(n, i.decode().then(() => i)); if (kept.size > 12) kept.delete(kept.keys().next().value); } return kept.get(n); };
const first = (i) => Math.ceil((CUTS[i] ?? LENGTH) * BEAT * FPS - 1e-6);
const show = (img, sx = 0, sy = 0, sw = 640, sh = 360, x = 0, y = 0, w = X, h = Y) => { F.imageSmoothingQuality = "high"; F.drawImage(img, sx, sy, sw, sh, x, y, w, h); };
const DIM = { 3: .2, 5: .42 };   // printed darker, so that the cuts around them don't flash
async function filmed(q, n, b) {
  const a = first(q), last = first(q + 1) - 1;
  if (q === 15) for (let i = 0; i < 3; i++) { show(await shot(clamp(n - i * 5, a, last)), 290, 0, 213, 360, i * 640, 0, 640, Y); F.fillStyle = "#000"; if (i) F.fillRect(i * 640 - 7, 0, 14, Y); }
  else show(await shot(n));
  if (DIM[q]) { F.fillStyle = `rgba(0,0,0,${DIM[q]})`; F.fillRect(0, 0, X, Y); }
}
function slip(b) {   // the answer, typed on a slip of paper
  F.fillStyle = "#2b2b2b"; F.fillRect(0, 0, X, Y); F.save(); F.translate(960, 560); F.rotate(-.025); const s = 1 + b * .012; F.scale(s, s); F.shadowColor = "#000a"; F.shadowBlur = 50; F.shadowOffsetY = 24; F.fillStyle = "#e2e2e2"; F.fillRect(-790, -390, 1580, 780); F.shadowColor = "transparent"; F.fillStyle = "#444"; F.font = "400 44px Type"; F.textAlign = "left";
  F.fillText("RE: STAPLER", -700, -290); F.fillText("DAY 9", 520, -290); F.strokeStyle = "#777"; F.lineWidth = 3; F.beginPath(); F.moveTo(-700, -250); F.lineTo(700, -250); F.stroke();
  const text = "ASK WALTER."; F.fillStyle = "#1a1a1a"; F.font = "400 210px Type"; const w = F.measureText(text).width; let x = -w / 2; [...text].forEach((c, i) => { if (b > TYPED[i]) F.fillText(c, x, 110 + (chance(i + 3) - .5) * 9); x += F.measureText(c).width; }); F.restore();
}
const TYPED = [.25, .5, .75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 3];

// ---------------------------------------------------------------- the product, without grain and in colour
const say = (c, text, x, y, font, colour, align = "center", space = 0) => { c.font = font; c.fillStyle = colour; c.textAlign = align; c.letterSpacing = space + "px"; c.fillText(text, x, y); c.letterSpacing = "0px"; };
function field(c, x, y, w, text, k, dot = 1, big = 1) {   // the one line you ask in
  c.save(); c.translate(x, y); c.scale(big, big); c.shadowColor = "#5a1b0f38"; c.shadowBlur = 50; c.shadowOffsetY = 18; c.fillStyle = "#fffdf6"; c.beginPath(); c.roundRect(-w / 2, -82, w, 164, 82); c.fill(); c.shadowColor = "transparent"; const now = text.slice(0, Math.round(clamp(k) * text.length)); say(c, now, -w / 2 + 78, 23, "600 68px Jost", INK, "left", -.5);
  if (k < 1.3) { const m = c.measureText(now).width; c.fillStyle = RED; c.fillRect(-w / 2 + 84 + m, -36, 6, 72); } c.fillStyle = RED; c.beginPath(); c.arc(w / 2 - 82, 0, 50 * dot, 0, 7); c.fill(); if (dot > .5) { c.strokeStyle = "#fffdf6"; c.lineWidth = 9; c.lineCap = c.lineJoin = "round"; c.beginPath(); c.moveTo(w / 2 - 82, 22); c.lineTo(w / 2 - 82, -20); c.moveTo(w / 2 - 101, -3); c.lineTo(w / 2 - 82, -22); c.lineTo(w / 2 - 63, -3); c.stroke(); } c.restore();
}
function named(x, y, size, k) { F.font = `900 ${size}px Jost`; F.letterSpacing = -size * .035 + "px"; const w = F.measureText(NAME).width, r = size * .085, left = x - (w + r * 2.6) / 2; F.textAlign = "left"; F.fillStyle = INK; [...NAME].forEach((c, i) => { const p = pop(k * 2.2 - i * .1); if (p <= 0) return; F.save(); F.beginPath(); F.rect(0, y - size, X, size * 1.28); F.clip(); F.fillText(c, left + F.measureText(NAME.slice(0, i)).width, y + size * (1 - p)); F.restore(); }); F.letterSpacing = "0px"; const d = clamp(k * 2 - 1.1), h = d < 1 ? (1 - d * d) * -500 : -Math.abs(Math.sin((k * 2 - 2.1) * 5)) * 60 * Math.exp(-(k * 2 - 2.1) * 3); if (d > 0) { F.fillStyle = RED; F.beginPath(); F.arc(left + w + r * 1.4, y - r + h, r * 1.15, 0, 7); F.fill(); } }
function product(b) { F.fillStyle = "#f7e9cb"; F.fillRect(0, 0, X, Y); const up = ease((b - 1.8) / .8); named(X / 2, mix(620, 400, up), mix(330, 240, up), b * .55 + .1); if (b > 2) { const p = pop((b - 2) / .8); field(F, X / 2, 680 + 300 * (1 - p), 1180, ASKED, (b - 2.3) / 1.7, 1 + .25 * Math.max(0, 1 - Math.abs(b - 4.5) * 4)); } }
function ending(b) { F.fillStyle = "#f7e9cb"; F.fillRect(0, 0, X, Y); named(X / 2, 470, 280, b * .8 + .25); if (b > .9) { F.globalAlpha = clamp((b - .9) * 3); say(F, LINE, X / 2, 620 + 30 * (1 - out((b - .9) * 1.5)), "500 78px Jost", INK, "center", -.5); F.globalAlpha = 1; } if (b > 2.2) { const p = pop((b - 2.2) / .7); field(F, X / 2, 820 + 260 * (1 - p), 1180, NEXT, (b - 2.5) / 1.5); } }

function spoken(b) {
  SAID.forEach(([a, long, text], i) => {
    const d = long / BEAT, end = Math.min(SAID[i + 1]?.[0] - .15 || 64.4, a + d + 1.1, i === 1 ? 5.8 : 99); if (b < a || b > end) return; const lines = text.split("|"), all = text.length; let seen = 0; W.font = "800 128px Jost"; W.letterSpacing = "-3px"; W.textAlign = "left"; W.fillStyle = CREAM;
    lines.forEach((l, j) => { let x = 96; const y = 984 - (lines.length - 1 - j) * 122; l.split(" ").forEach((w) => { const k = (b - a - d * seen / all * .92) / .28; seen += w.length + 1; if (k > 0) { const p = out(k); W.globalAlpha = clamp(k * 2); W.fillText(w, x, y + 26 * (1 - p)); } x += W.measureText(w + " ").width; }); }); W.globalAlpha = 1; W.letterSpacing = "0px";
  });
}
const ready = Promise.all(["900 90px Jost", "800 90px Jost", "600 90px Jost", "500 90px Jost", "400 90px Pencil", "400 90px Type"].map((f) => document.fonts.load(f)));
stage.draw(async (t) => {
  await ready; const n = Math.round(t * FPS), b = n / FPS / BEAT; let q = 0; while (q + 1 < CUTS.length && n >= first(q + 1)) q++; const s = (n - first(q)) / FPS / BEAT, clean = q === 47 || q === 50; third = Math.floor(n / 3);
  [P, W].forEach((c) => { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, X, Y); }); F.setTransform(1, 0, 0, 1, 0, 0);
  if (q === 45) slip(s); else if (q === 47) product(s); else if (q === 50) ending(s); else await filmed(q, n, s);
  DRAWN[q](s); spoken(b); if (q === 48 && s > 1) field(W, 1240, 940, 1160, ANSWER, (s - 1.1) / 1.6, .35, pop((s - 1) / .6));
  project(n, clean ? 1 : q === 15 ? 1 : q === 46 ? 1.02 + s * .022 : 1.02 + s * .011, clean);
});
