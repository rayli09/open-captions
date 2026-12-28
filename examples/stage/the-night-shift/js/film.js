// The desk comes from blender/main.py and is drawn by js/rooms.js. The jobs, the bubbles and the name are drawn here. A bar is 27 pictures.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const CREAM = "#fff3dc", INK = "#2a1c18", RED = "#ff6a4d";
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), out = (x) => 1 - (1 - clamp(x)) ** 4, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const ready = Promise.all([document.fonts.load("100px Gloock"), document.fonts.load("600 60px Fig")]), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
const serif = (size) => { g.font = `${size}px Gloock`; g.letterSpacing = `${-.015 * size}px`; }, shade = (blur, color = "#0b0508c0") => { g.shadowColor = color; g.shadowBlur = blur * ALL; };
// a row of words, each set down a little after the one before
function row(words, x, y, size, b, gap = .09) {
  serif(size); g.textAlign = "left"; g.fillStyle = CREAM; for (const [i, w] of words.split(" ").entries()) { const k = (b - i * gap) / .22; if (k > 0) { g.save(); g.globalAlpha = clamp(k * 3); g.translate(x, y + size * .4 * (1 - back(k))); g.fillText(w, 0, 0); g.restore(); } x += g.measureText(`${w} `).width; } return x;
}
function job(b, [from, to, done, words]) { // what they are doing, with a box that gets its tick
  if (b < from || b >= to) return; const size = 112, box = 84; serif(size); const wide = g.measureText(words).width + box + 38, x = (W - wide) / 2, y = 1008, k = back((b - from) / .16), t = clamp((b - done) / .12);
  g.save(); shade(30); g.save(); g.translate(x + box / 2, y - 38); g.scale(k, k); g.lineWidth = 9; g.lineJoin = g.lineCap = "round"; g.strokeStyle = CREAM; g.beginPath(); g.roundRect(-box / 2, -box / 2, box, box, 16); g.stroke(); g.restore(); row(words, x + box + 38, y, size, b - from, .05);
  if (t > 0) { const s = 1 + .5 * (1 - out((b - done) / .3)); g.translate(x + box / 2, y - 38); g.scale(s, s); g.lineWidth = 19; g.lineJoin = g.lineCap = "round"; g.strokeStyle = RED; g.beginPath(); g.moveTo(-26, -4); const u = clamp(t / .35), v = clamp((t - .35) / .65); g.lineTo(-26 + 24 * u, -4 + 28 * u); if (v) g.lineTo(-2 + 54 * v, 24 - 76 * v); g.stroke(); } g.restore();
}
function bubble(b, [from, to, words, x, y, size]) { // the person, from outside the picture
  if (b < from || b >= to) return; const k = back((b - from) / .2), gone = clamp((to - b) / .07); serif(size); const w = g.measureText(words).width + size * 1.1, h = size * 1.62, r = h * .48;
  g.save(); g.translate(x, y); g.rotate(.03 * (1 - k)); g.scale(k, k); g.globalAlpha = gone; shade(30, "#0b050870"); g.shadowOffsetY = 10 * ALL; g.fillStyle = CREAM; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, [r, r, 14, r]); g.fill(); g.shadowColor = "transparent"; g.fillStyle = INK; g.textAlign = "center"; g.fillText(words, 0, size * .32); g.restore();
}
stage.draw(async (t) => {
  await ready; const draw = await scene, n = Math.floor(t * 30 + 1e-3), b = n / 27; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; draw(Math.min(n, 1052) / 30); g.drawImage(hall, 0, 0, W, H);
  for (const one of JOBS) job(b, one); for (const one of SAID) bubble(b, one);
  if (b >= 34 && b < 37) { g.save(); shade(40, "#0b1c3080"); row(NAME, 700, 330, 300, b - 34.05); row(TAG[0], 716, 462, 84, b - 34.5); row(TAG[1], 716, 556, 84, b - 34.8); g.restore(); }
});
