// The people, the cats and the boards come from blender/main.py and are drawn by js/rooms.js. The words over them are written here. A beat is 12 pictures.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const ready = Promise.all([document.fonts.load("900 100px Gab"), document.fonts.load("700 100px Gab")]), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
const INK = "#1b1826", TELL = { nina: "#e23a3a", them: INK, room: "#ffffff" };
function put(text, x, y, size, color, k = 1, { side = "left", bold = 900 } = {}) { // one line that jumps into its place
  if (k <= 0) return; const p = back(k); g.save(); g.globalAlpha = clamp(k * 5); g.font = `${bold} ${size}px Gab`; g.textAlign = side; g.fillStyle = color; g.translate(x, y + size * .3 * (1 - p)); g.scale(.86 + .14 * p, .86 + .14 * p); g.fillText(text, 0, 0); g.restore();
}
const quick = (a) => a === 3 || a === 4 || a === 4.5 || (a >= 9.5 && a < 11);
function said(b) {
  for (const [a, z, who, lines, room = 900] of SAID) if (b >= a && b < z) {
    g.font = "900 100px Gab"; const wide = Math.max(...lines.map((l) => g.measureText(l).width)), size = Math.min(quick(a) || lines[0].length < 5 && lines.length < 2 ? 330 : 230, room / wide * 100), step = size * .93, top = H / 2 - (lines.length - 1) * step / 2 + size * .33;
    lines.forEach((l, i) => put(l, 104, top + i * step, size, TELL[who], quick(a) ? 1 : (b - a - i * .12) / .32 + .2));
  }
}
stage.draw(async (t) => {
  await ready; const draw = await scene, n = Math.floor(t * 30 + 1e-3), b = n / 12; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; draw(Math.min(n, 1103) / 30); g.drawImage(hall, 0, 0, W, H); said(b);
  if (b >= 11 && b < 15) { put("There are", 960, 210, 108, "#fff", (b - 11.1) / .4, { side: "center" }); const k = out((b - 11.6) / 1.4); if (b > 11.5) put(`${Math.round(ALL_WAYS * k)} ways to say no.`, 960, 390, 190, "#ffc531", (b - 11.5) / .4, { side: "center" }); }
  let sum = 0; for (const [a, z, title, ways] of BOARDS) {
    if (b >= a && b < z) { const k = out((b - a) / (z - a - 1)), one = Math.round(ways * k) || 1; put(title, 100, 178, 150, "#fff", (b - a) / .4); put(one === 1 ? "1 way" : `${one} ways`, 106, 262, 66, "#fff", (b - a - .15) / .4, { bold: 700 }); put(String(sum + Math.round(ways * k)), 1820, 178, 150, "#fff", 1, { side: "right" }); }
    sum += ways;
  }
  if (b >= 66 && b < 70) { const k = (b - 66) / .4 + .2; put(`${ALL_WAYS} ways to say no.`, 960, 190, 160, INK, k, { side: "center" }); }
  if (b >= 73 && b < 78) { // what the app shows
    const k = back((b - 73.1) / .5), x = 100, y = 190, w = 900, h = 700; g.save(); g.translate(x + w / 2, y + h / 2 + 260 * (1 - k)); g.rotate(-.02 * k); g.translate(-w / 2, -h / 2); g.fillStyle = "#0c1f6640"; g.beginPath(); g.roundRect(14, 22, w, h, 44); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(0, 0, w, h, 44); g.fill();
    CARD.forEach(([a, c], i) => { const q = (b - 73.5 - i * .75) / .4, yy = 118 + i * 212; put(a, 64, yy, 46, "#7a7f96", q, { bold: 700 }); put(c, 62, yy + 88, i === 0 ? 78 : 84, i === 2 ? "#e23a3a" : INK, q - .1); if (i < 2) { g.fillStyle = "#e6e8f2"; g.fillRect(62, yy + 124, w - 124, 4); } }); g.restore();
  }
  if (b >= 78 && b < 85) { put(NAME, 100, 560, 270, "#e23a3a", (b - 78.05) / .4); put(TAG, 110, 672, 76, INK, (b - 79) / .4, { bold: 700 }); }
  if (b >= 85 && b < 88) put("March", 110, 150, 72, "#e23a3a", (b - 85) / .4);
});
