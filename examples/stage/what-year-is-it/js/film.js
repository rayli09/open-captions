// The computer, its screens and the great words come from blender/main.py and are drawn by js/rooms.js. Only the name is written here. A beat is 11 pictures.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const ready = document.fonts.load("100px Bagel"), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
// letters that land one after the other
function row(words, x, y, size, b, color, gap = .06) {
  g.font = `${size}px Bagel`; g.textAlign = "left"; g.fillStyle = color; [...words].forEach((c, i) => { const k = (b - i * gap) / .5; if (k > 0) { g.save(); g.globalAlpha = clamp(k * 4); g.translate(x + g.measureText(words.slice(0, i)).width, y + size * .35 * (1 - back(k))); g.fillText(c, 0, 0); g.restore(); } });
}
stage.draw(async (t) => {
  await ready; const draw = await scene, n = Math.floor(t * 30 + 1e-3), b = n / 11; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; draw(Math.min(n, 1044) / 30); g.drawImage(hall, 0, 0, W, H);
  if (b >= 76 && b < 84) { row(NAME, 104, 470, 224, b - 76.05, "#e8391f"); row(TAG[0], 112, 612, 96, b - 77.2, "#1d4a45", .02); row(TAG[1], 112, 722, 96, b - 77.8, "#1d4a45", .02); }
});
