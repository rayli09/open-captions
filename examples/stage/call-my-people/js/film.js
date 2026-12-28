// The summit comes from blender/main.py and is drawn by js/rooms.js. The phone, the bubbles and the words are drawn here. A beat is 14 pictures.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const BLUE = "#2348c9", RED = "#d9361f", INK = "#1d1b2e", PAPER = "#fffaf0", SUN = "#f6c33f";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 2.6, mix = (a, b, k) => a + (b - a) * k, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const ready = Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 60px Urban`))), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
const type = (size, weight = 800, tight = -.03) => { g.font = `${weight} ${size}px Urban`; g.letterSpacing = `${tight * size}px`; };
function lines(words, size, wide) { type(size, 600, -.01); const all = [""]; for (const w of words.split(" ")) { const next = `${all.at(-1)} ${w}`.trim(); if (g.measureText(next).width > wide) all.push(w); else all[all.length - 1] = next; } return all; }
// a row of words, each set down a little after the one before
function row(words, x, y, size, b, color, align = "center", gone = 0) {
  type(size); g.textAlign = "left"; const space = size * .24, all = words.split(" "), total = all.reduce((n, w) => n + g.measureText(w).width + space, -space); let at = align === "center" ? x - total / 2 : x;
  for (const [i, w] of all.entries()) { const k = (b - i * .16) / .5; if (k > 0) { g.save(); g.globalAlpha = clamp(k * 3) * (1 - gone); g.translate(at, y + 60 * (1 - back(k))); g.fillStyle = color; g.fillText(w, 0, 0); g.restore(); } at += g.measureText(w).width + space; }
}
const SPLIT = [[23, 25, 714, 380], [30, 31, 700, 150]], SIDE = 500; // from beat, to beat, the first picture of the right half, how far it lies to the left
// ---------------------------------------------------------------- bubbles over the table. Where they sit in each shot: [x, y, corner that points to who speaks]
const SPOT = { 15.15: [1010, 330], 17.0: [560, 330], 18.15: [610, 250], 20.0: [560, 330], 20.9: [1010, 330], 22.5: [560, 330], 23: [330, 300], 23.5: [1600, 900], 24: [330, 300], 24.5: [1600, 900], 26: [620, 220], 26.5: [1300, 220], 31.5: [960, 180], 44.3: [486, 600], 46: [1660, 300] };
function bubble(b, [from, to, who, words]) {
  if (b < from || b >= to) return; const k = back((b - from) / .32), gone = clamp((b - to + .1) / .1), loud = words.length < 5, size = loud ? 150 : words.length > 15 ? 68 : 104, [x, y] = SPOT[from]; type(size); const w = g.measureText(words).width + size * .95, h = size * 1.5;
  g.save(); g.translate(x, y); g.rotate((who === 1 ? 1 : -1) * .035 * (1 - k)); g.scale(k, k); g.globalAlpha = 1 - gone; g.fillStyle = [BLUE, RED, "#1f7a4d"][who]; g.shadowColor = "#5a34002e"; g.shadowBlur = 34; g.shadowOffsetY = 14;
  const right = who === 1, r = h * .46; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, who === 2 ? r : right ? [r, r, 12, r] : [r, r, r, 12]); g.fill(); g.shadowColor = "transparent"; g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(words, 0, size * .33); g.restore();
}
// ---------------------------------------------------------------- the phone
function face(x, y, s, who) { // the small picture of one of them
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = who ? RED : BLUE; g.beginPath(); g.arc(0, 0, 50, 0, 7); g.fill(); for (const d of [-1, 1]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(d * 17, -6, 15, 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(d * 17 + 3, -4, 7, 0, 7); g.fill(); }
  if (who) { g.lineWidth = 8; g.lineCap = "round"; g.strokeStyle = INK; g.stroke(new Path2D("M-26 25Q-12 12 0 20 12 12 26 25")); } else { g.fillStyle = INK; g.fill(new Path2D("M-44-32Q0-46 44-32L42-24Q0-37-42-24ZM-27-34Q-28-66 0-66 28-66 27-34Q0-42-27-34Z")); } g.restore();
}
function message(words, y, mine, k) { // returns where the next one goes
  const all = lines(words, 47, 560), w = Math.max(...all.map((l) => g.measureText(l).width)) + 72, h = all.length * 58 + 46; if (k > 0) { const s = back(k); g.save(); g.globalAlpha = clamp(k * 3); g.translate(mine ? 344 : -344, y + h); g.scale(s, s); g.fillStyle = mine ? "#e9e5dc" : BLUE; g.beginPath(); g.roundRect(mine ? -w : 0, -h, w, h, mine ? [44, 44, 10, 44] : [44, 44, 44, 10]); g.fill(); g.fillStyle = mine ? INK : "#fff"; g.textAlign = "left"; all.forEach((l, i) => g.fillText(l, (mine ? -w : 0) + 36, -h + 66 + i * 58)); g.restore(); } return y + h + 26;
}
function phone(x, y, s, turn, slant, inside) {
  g.save(); g.translate(x, y); g.rotate(turn); g.transform(1, slant, 0, 1, 0, 0); g.scale(s, s); g.save(); g.shadowColor = "#6b420050"; g.shadowBlur = 90; g.shadowOffsetY = 50; g.fillStyle = "#16141f"; g.beginPath(); g.roundRect(-412, -640, 824, 1280, 120); g.fill(); g.restore(); g.lineWidth = 5; g.strokeStyle = "#514c63"; g.stroke();
  g.beginPath(); g.roundRect(-388, -616, 776, 1232, 98); g.clip(); g.fillStyle = "#fffdf8"; g.fillRect(-400, -640, 800, 1280); g.fillStyle = "#16141f"; g.beginPath(); g.roundRect(-96, -592, 192, 52, 26); g.fill(); inside(); g.restore();
}
function head() { face(-296, -458, .82, 0); type(56, 800, -.02); g.fillStyle = INK; g.textAlign = "left"; g.fillText(APP, -230, -440); g.fillStyle = "#1d1b2e18"; g.fillRect(-400, -392, 800, 3); }
function field(text, on) { g.fillStyle = "#f1ede4"; g.beginPath(); g.roundRect(-344, 474, 688, 104, 52); g.fill(); type(45, 600, -.01); g.textAlign = "left"; g.fillStyle = text ? INK : "#1d1b2e70"; g.fillText(text || "Message", -300, 541); g.fillStyle = on ? BLUE : "#1d1b2e30"; g.beginPath(); g.arc(288, 526, 40, 0, 7); g.fill(); g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#fff"; g.stroke(new Path2D("M288 544V510M273 524L288 509 303 524")); }
function ground() { const c = g.createRadialGradient(960, 420, 100, 960, 540, 1250); c.addColorStop(0, "#ffe183"); c.addColorStop(1, "#f6cb58"); g.fillStyle = c; g.fillRect(0, 0, W, H); }
function first(b) { // 6 to 12: the question and the answer
  ground(); const k = out((b - 6) / 1.1), z = into((b - 11.3) / .7); phone(mix(1500, 960, k), mix(1500, 575, k) - 40 * clamp((b - 7) / 4) + 60 * z, mix(1.25, 1.0, k) + 1.5 * z, mix(.5, -.035, k) + .035 * clamp((b - 7) / 4), mix(.2, 0, k), () => {
    head(); const y = message(ASK, -346, false, (b - 6.9) / .55), n = Math.floor(clamp((b - 9.3) / .75) * YES.length), sent = b >= 10.3; field(sent ? "" : YES.slice(0, n), n > 0 && !sent); message(YES, y + 10, true, (b - 10.3) / .5); if (b > 10.8) { type(34, 600, 0); g.fillStyle = "#1d1b2e80"; g.textAlign = "left"; g.globalAlpha = clamp((b - 10.8) * 4); g.fillText("Calling her people…", -340, y + 190); g.globalAlpha = 1; }
  });
}
function second(b) { // 34 to 38.5: what came of it
  ground(); const k = out((b - 34) / .8), z = into((b - 38) / .5); phone(960, mix(1700, 565, k) - 30 * clamp((b - 35) / 3) + 1300 * z, 1.0, mix(-.3, .03, k) - .03 * clamp((b - 35) / 3), 0, () => {
    head(); g.save(); const c = back((b - 34.6) / .6); if (b > 34.6) { g.translate(0, -146); g.scale(c, c); g.fillStyle = "#1f7a4d"; g.beginPath(); g.roundRect(-344, -190, 688, 400, 56); g.fill(); g.textAlign = "left"; g.fillStyle = "#ffffffcc"; type(46, 700, -.01); g.fillText(DONE[0], -296, -112); g.fillStyle = "#fff"; type(78, 800, -.035); g.fillText(DONE[1], -298, -14);
      face(-250, 118, .9, 0); face(-170, 118, .9, 1); const t = back((b - 35.2) / .4); if (b > 35.2) { g.translate(212, 118); g.scale(t, t); g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill(); g.lineWidth = 15; g.lineCap = g.lineJoin = "round"; g.strokeStyle = "#1f7a4d"; g.stroke(new Path2D("M-24 2L-7 20 25-17")); } } g.restore();
    const y = message(NOTE, 96, false, (b - 35.8) / .5); if (b > 37) { const s = back((b - 37) / .4); g.save(); g.translate(270, y + 66); g.scale(s, s); g.fillStyle = "#e9e5dc"; g.beginPath(); g.roundRect(-78, -58, 156, 116, [44, 44, 10, 44]); g.fill(); g.fillStyle = SUN; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = "round"; const p = new Path2D("M-34 0H-16V38H-34ZM-12 0L6-38C20-40 22-24 16-8H34C44-8 44 6 38 8 44 14 40 24 35 24 38 32 32 38 24 38H-12Z"); g.fill(p); g.stroke(p); g.restore(); }
  });
}
stage.draw(async (t) => {
  await ready; const n = Math.floor(t * 30 + 1e-3), b = n / 14; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; const flat = (b >= 6 && b < 12) || (b >= 34 && b < 41);
  if (!flat) {
    const half = SPLIT.find(([from, to]) => b >= from && b < to), k = Math.min(n, 699);
    { const draw = await scene; draw(k / 30); g.drawImage(hall, half ? -SIDE : 0, 0, W, H); if (half) { // two at once
      const x = W / 2; draw((half[2] + n - Math.ceil(half[0] * 14 - 1e-6)) / 30); g.save(); g.beginPath(); g.moveTo(x + 60, 0); g.lineTo(W + 200, 0); g.lineTo(W + 200, H); g.lineTo(x - 60, H); g.clip(); g.drawImage(hall, x - half[3], 0, W, H); g.restore(); g.lineWidth = 16; g.strokeStyle = PAPER; g.beginPath(); g.moveTo(x + 62, -20); g.lineTo(x - 62, H + 20); g.stroke();
    } }
  }
  if (b < 6) { const up = 260 * into((b - 5.2) / .7); row(OPEN[0], 960, 190 - up, 150, b - .15, INK); row(OPEN[1], 960, 340 - up, 150, b - 2.0, INK); }
  else if (b < 12) first(b);
  else if (b >= 34 && b < 38.5) second(b);
  else if (b >= 38.5 && b < 41) { ground(); row(LINE[0], 960, 520, 250, b - 38.5, INK); row(LINE[1], 960, 780, 250, b - 39.5, RED); }
  if (!flat) for (const one of TALK) bubble(b, one);
  if (b >= 41) { row(NAME, 118, 230, 210, b - 41.4, INK, "left"); row(TAG[0], 126, 326, 62, b - 42.2, INK, "left"); row(TAG[1], 126, 400, 62, b - 42.7, INK, "left"); }
});
