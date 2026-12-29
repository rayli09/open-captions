const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x)), land = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const INK = "#13131d", CREAM = "#f6eeda", BLUE = "#1f49c9", GOLD = "#ebb42f", PINK = "#f27a9b";
const sheet = () => new OffscreenCanvas(W, H).getContext("2d"), back = sheet(), front = sheet();
scene.width = W; scene.height = H; const paint = stage.shader(scene, PRESS);
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let T = 0, beat = 0;                                     // everything is moved by hand, eight times a second
const shake = (n, by) => (rnd(n * 13.7 + beat * 3.1) - .5) * by;

// A shape cut with scissors: straight snips, never quite square.
function piece(ink, w, h, seed, fill, rough = 9) {
  const p = []; const side = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) p.push([lerp(x0, x1, i / n) + (rnd(seed + p.length * 1.7) - .5) * rough, lerp(y0, y1, i / n) + (rnd(seed + p.length * 2.9 + 5) - .5) * rough]); };
  const n = Math.max(2, Math.round(w / 190)); side(-w / 2, -h / 2, w / 2, -h / 2, n); side(w / 2, -h / 2, w / 2, h / 2, 2); side(w / 2, h / 2, -w / 2, h / 2, n); side(-w / 2, h / 2, -w / 2, -h / 2, 2);
  ink.beginPath(); p.forEach(([x, y], i) => i ? ink.lineTo(x, y) : ink.moveTo(x, y)); ink.closePath(); shade(ink, 14); ink.fillStyle = fill; ink.fill(); plain(ink);
}
const shade = (ink, by) => { ink.shadowColor = "rgb(10 8 20 / .42)"; ink.shadowBlur = by; ink.shadowOffsetX = by * .55; ink.shadowOffsetY = by * .75; };
const plain = (ink) => { ink.shadowColor = "transparent"; };
function letter(ink, ch, size, colour, deep = 12) { ink.font = `${size}px Anton`; ink.textAlign = "center"; ink.textBaseline = "alphabetic"; shade(ink, deep); ink.fillStyle = colour; ink.fillText(ch, 0, size * .43); plain(ink); }
const wide = (ink, ch, size) => (ink.font = `${size}px Anton`, ink.measureText(ch).width);

// A word on strips of paper, laid down when it is said.
function strips(ink, words, x, y, tilt, size, end, { paper = CREAM, colour = INK } = {}) {
  if (T > end + .22) return; const out = clamp((T - end) / .2);
  const ws = words.map(([w]) => wide(ink, w, size) + size * .5), all = ws.reduce((a, b) => a + b, 0) - size * .12 * (words.length - 1);
  ink.save(); ink.translate(x, y + out * out * 420); ink.rotate(tilt + out * .1); let at = -all / 2;
  words.forEach(([w, s], i) => { const k = land((T - s + .09) / .13, 2), mx = at + ws[i] / 2; at += ws[i] - size * .12; if (T < s - .09) return;
    stage.says(w, () => { ink.save(); ink.translate(mx + shake(i + x, 3), lerp(70, 0, k) + (i % 2 ? 7 : -5) + shake(i + y, 3)); ink.rotate((rnd(i + size + x) - .5) * .06 + (1 - k) * .18); ink.scale(lerp(1.35, 1, k), lerp(1.35, 1, k)); piece(ink, ws[i], size * 1.32, i * 7 + size + x, i % 2 ? (paper === CREAM ? "#fffaf0" : paper) : paper); ink.save(); letter(ink, w, size, colour, 0); ink.restore(); ink.restore(); }); });
  ink.restore();
}
// ---- The scales. Words are what is weighed.
const PIV = [960, 178], ARM = 640, HANG = 300;
const swing = (t, at, from, to, stiff = 9, damp = 3.1) => t < at ? from : to + (from - to) * Math.exp(-(t - at) * damp) * Math.cos((t - at) * stiff);
const NO = 4.22, FAIR = 6.12, PLAY = 6.4;
function tilt(t) { let a = 0; a = swing(t, NO, a, -.21, 10, 3.6); if (t > FAIR) a = swing(t, FAIR, tilt0, -.25, 12, 4); if (t > PLAY) a = swing(t, PLAY, tilt1, 0, 9, 2.6); return a; }
const tilt0 = -.21, tilt1 = -.24;
const pan = (side, a) => [PIV[0] + side * ARM * Math.cos(a), PIV[1] + side * ARM * Math.sin(a) + HANG];
function fall(t, at, over = .24) { const u = clamp((t - at + over) / over); return t < at - over ? null : (1 - u * u) * -760; }
function block(ink, word, size, colour, paper, seed) { let x = -[...word].reduce((s, c) => s + wide(ink, c, size) + size * .22, 0) / 2;
  [...word].forEach((c, i) => { const w = wide(ink, c, size) + size * .22; ink.save(); ink.translate(x + w / 2, -size * .6 + (rnd(seed + i) - .5) * 8); ink.rotate((rnd(seed + i * 3) - .5) * .09); piece(ink, w * 1.03, size * 1.2, seed + i, paper[i % paper.length], 8); letter(ink, c, size, colour[i % colour.length], 0); ink.restore(); x += w; }); }
function tumble(ink, x, y, t, at, vx, vy, spin, draw) { const u = Math.max(0, t - at); ink.save(); ink.translate(x + vx * u, y + vy * u + 1700 * u * u); ink.rotate(spin * u); draw(); ink.restore(); }
function scales(ink, t) {
  if (t < 3.2) return; const up = land((t - 3.2) / .34, 3), a = tilt(t), rise = (1 - up) * 1150;
  ink.save(); ink.translate(shake(1, 2), rise + shake(2, 2));
  ink.save(); ink.translate(PIV[0], 640); piece(ink, 34, 960, 3, INK, 7); ink.restore();
  for (const s of [-1, 1]) {
    const [x, y] = pan(s, a), top = y - HANG; ink.strokeStyle = INK; ink.lineWidth = 6; shade(ink, 8);
    for (const d of [-215, 215]) { ink.beginPath(); ink.moveTo(x, top); ink.lineTo(x + d, y); ink.stroke(); }
    plain(ink); ink.save(); ink.translate(x, y); shade(ink, 14); ink.fillStyle = INK; ink.beginPath(); ink.moveTo(-250, 0); ink.lineTo(250, -3); ink.lineTo(178, 52); ink.lineTo(-170, 56); ink.closePath(); ink.fill(); plain(ink); ink.restore();
  }
  ink.save(); ink.translate(...PIV); ink.rotate(a); piece(ink, ARM * 2 + 70, 36, 12, INK, 8); ink.restore();
  ink.save(); ink.translate(PIV[0], PIV[1] - 4); ink.rotate(.785); piece(ink, 92, 92, 21, PINK, 8); ink.restore();
  const [lx, ly] = pan(-1, a), [rx, ry] = pan(1, a);
  // NO, and it goes down.
  let f = fall(t, NO); if (f !== null) stage.says("NO", () => { if (t < FAIR) { ink.save(); ink.translate(lx, ly + f); block(ink, "NO", 250, [CREAM], [INK, "#26263a"], 5); ink.restore(); } else if (t < FAIR + 1.1) tumble(ink, lx, ly, t, FAIR, -760, -520, -5, () => block(ink, "NO", 250, [CREAM], [INK, "#26263a"], 5)); });
  // JUSTICE is too light to stay.
  if (t > 4.38 && t < 6.2) stage.says("JUSTICE", () => { const size = 124, word = "JUSTICE"; let x = -[...word].reduce((s, c) => s + wide(ink, c, size) + 22, 0) / 2;
    [...word].forEach((c, i) => { const w = wide(ink, c, size) + 22, on = land((t - 4.38 - i * .018) / .12), off = 5.02 + (6 - i) * .035; const draw = () => { ink.scale(on, on); piece(ink, w * 1.04, size * 1.22, 60 + i, i % 2 ? CREAM : BLUE, 7); letter(ink, c, size, i % 2 ? BLUE : CREAM, 0); };
      tumble(ink, rx + x + w / 2 + (t > off ? 0 : 0), ry - size * .6, t, off, 330 + rnd(i) * 420, -620 - rnd(i + 4) * 420, 5 + rnd(i + 2) * 7, draw); x += w; }); });
  f = fall(t, FAIR); if (f !== null) stage.says("FAIR", () => { ink.save(); ink.translate(lx, ly + f); block(ink, "FAIR", 196, [INK, CREAM], [CREAM, PINK], 31); ink.restore(); });
  f = fall(t, PLAY, .2); if (f !== null) stage.says("PLAY", () => { ink.save(); ink.translate(rx, ry + f); block(ink, "PLAY", 196, [CREAM, INK], [PINK, CREAM], 43); ink.restore(); });
  ink.restore();
}
function ground(ink, t) {
  ink.fillStyle = GOLD; ink.fillRect(0, 0, W, H);
  const rays = (c, turn, ox, oy) => { ink.fillStyle = c; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832 + turn, b = a + .2244; ink.beginPath(); ink.moveTo(ox, oy); ink.lineTo(ox + Math.cos(a) * 2400, oy + Math.sin(a) * 2400); ink.lineTo(ox + Math.cos(b) * 2400, oy + Math.sin(b) * 2400); ink.fill(); } };
  rays("#f1c353", beat * .004, 960, 560);
  // NO, as tall as the wall.
  if (t < 3.5) { const out = clamp((t - 3.12) / .22) ** 2; [["N", 400, .02, -.05], ["O", 1500, .14, .045]].forEach(([c, x, at, turn], i) => { const k = land((t - at) / .16, 2); if (t < at) return; stage.says("NO", () => { ink.save(); ink.translate(x + shake(i, 4) + (i ? 1 : -1) * out * 900, 560 + shake(i + 3, 4)); ink.rotate(turn + (1 - k) * .12 * (i ? 1 : -1)); ink.scale(lerp(1.3, 1, k) * 1.32, lerp(1.3, 1, k)); letter(ink, c, 1060, i ? BLUE : INK, 26); ink.restore(); }); }); }
  // ALL: the wall itself changes colour.
  if (t > 6.84) { const r = land((t - 6.84) / .3, 2) * 1500; ink.save(); ink.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832, q = r * (.93 + .14 * rnd(i)); ink.lineTo(960 + Math.cos(a) * q, 700 + Math.sin(a) * q); } ink.closePath(); ink.clip(); ink.fillStyle = BLUE; ink.fillRect(0, 0, W, H); rays("#2d58dc", beat * .004, 960, 700);
    // and it says so, again and again, for everyone.
    stage.says("ALL", () => { for (let r = 0; r < 4; r++) for (let n = 0; n < 5; n++) { const k = land((t - 6.86 - (Math.abs(n - 2) + r) * .018) / .16, 2); if (k <= 0) continue; let x = n * 470 - 60 - (r % 2) * 235; [["A", 0], ["L", 142], ["L", 262]].forEach(([c, dx], i) => { ink.save(); ink.translate(x + dx + 60 + shake(r * 9 + n * 3 + i, 3), 130 + r * 292 + (1 - k) * 80 + (rnd(r * 5 + n + i) - .5) * 12); ink.rotate((rnd(r + n * 7 + i) - .5) * .08); letter(ink, c, 268, (r + n) % 2 ? CREAM : GOLD, 12); ink.restore(); }); } });
    ink.restore(); }
}
stage.draw(async (t) => {
  await document.fonts.load("100px Anton"); T = t; beat = Math.floor(t * 8);
  for (const ink of [back, front]) { ink.resetTransform(); ink.clearRect(0, 0, W, H); }
  ground(back, t); scales(back, t);
  strips(front, [["GENTLEMEN,", 1.68]], 960, 945, -.035, 170, 3.14, { paper: PINK });
  strips(front, [["THERE", 3.3], ["CAN", 3.64], ["BE", 3.82]], 960, 965, .02, 128, 4.9);
  strips(front, [["UNTIL", 4.98], ["THERE", 5.74], ["IS", 5.9]], 960, 965, -.02, 128, 6.5);
  strips(front, [["FOR", 6.58]], 960, 960, .03, 150, 7.08, { paper: PINK });
  strips(front, [["PARTIES", 7.16]], 470, 985, -.05, 132, 99); strips(front, [["CONCERNED.", 7.6]], 1420, 985, .04, 132, 99, { paper: PINK });
  const small = lerp(1, .84, ease((t - 3.1) / .5)), near = ease((t - 6.7) / .35);
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), back: back.canvas, front: front.canvas, beat, seed: beat % 5, size: lerp(small, .985, near), off: [lerp(30, 46, near), 66 * near] });
});
