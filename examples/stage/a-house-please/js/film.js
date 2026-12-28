// Derek, the six and the houses come from blender/main.py and are drawn by js/rooms.js. The words are written here. A beat is 12 pictures.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const ready = document.fonts.load("100px Lilita"), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
function put(text, x, y, size, color, k = 1, side = "left") { // a line that jumps into its place
  if (k <= 0) return; const p = back(k); g.save(); g.globalAlpha = clamp(k * 5); g.font = `${size}px Lilita`; g.textAlign = side; g.fillStyle = color; g.translate(x, y + size * .3 * (1 - p)); g.scale(.86 + .14 * p, .86 + .14 * p); g.fillText(text, 0, 0); g.restore();
}
stage.draw(async (t) => {
  await ready; const draw = await scene, n = Math.floor(t * 30 + 1e-3), b = n / 12; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; draw(Math.min(n, 791) / 30); g.drawImage(hall, 0, 0, W, H);
  for (const [a, z, lines, color, size = 224] of SAID) if (b >= a && b < z) lines.forEach((l, i) => put(l, 96, 262 + i * size * .875, size, color, (b - a - i * .14) / .32 + .2));
  if (b >= 54.5 && b < 62) { put(NAME, 960, 282, 300, "#e0402a", (b - 54.6) / .4, "center"); put(TAG, 960, 392, 84, INK, (b - 55.6) / .4, "center"); }
});
