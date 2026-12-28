// ---------------------------------------------------------------- the pictures come from Blender (blender/main.py), the words are written here
const film = document.getElementById("film"), W = film.width = innerWidth, H = film.height = innerHeight, g = film.getContext("2d");
const ready = document.fonts.load("60px Abril"), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), out = (x) => 1 - (1 - clamp(x)) ** 3;
const store = new Map();
function picture(i) { // decoded once and kept for a moment
  if (!store.has(i)) { const im = new Image(); im.src = `assets/pictures/${String(i).padStart(3, "0")}.webp`; store.set(i, im.decode().then(() => im)); for (const k of store.keys()) if (Math.abs(k - i) > 4) store.delete(k); }
  return store.get(i);
}
function gold(words, x, y, size, align, k) { // letters like the ones on a casino's door
  if (k <= 0) return; g.save(); g.globalAlpha = clamp(k * 3); g.translate(x, y); const s = 1 + .5 * (1 - out(k)); g.scale(s, s); g.font = `${size}px Abril`; g.textAlign = align; g.fillStyle = "#3a0410"; for (let i = 7; i > 0; i--) g.fillText(words, i * .8, i);
  const c = g.createLinearGradient(0, -size * .75, 0, 0); c.addColorStop(0, "#fff3cf"); c.addColorStop(.46, "#e9b757"); c.addColorStop(.5, "#b57a22"); c.addColorStop(1, "#f6d68c"); g.fillStyle = c; g.fillText(words, 0, 0); g.restore();
}
function mark(x, y, s, color) { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = color; g.lineWidth = 12; g.stroke(new Path2D("M0-100L78 0 0 100-78 0Z")); g.lineWidth = 16; g.stroke(new Path2D("M-30 2L-6 28 36-26")); g.restore(); }
stage.draw(async (t) => {
  await ready; const k = Math.floor(t / BEAT * PER + 1e-6), b = k / PER, last = clamp((b - 39.5) / 4.5), s = 1 + .025 * last; g.setTransform(s, 0, 0, s, W / 2 * (1 - s), H / 2 * (1 - s)); g.drawImage(await picture(Math.min(k, PICTURES - 1)), 0, 0, W, H);
  if (b >= 3 && b < 5) { g.fillStyle = "#0000001a"; g.fillRect(0, 0, W, H); } // the cut deck a little darker, or its flying halves flash
  gold(TITLE[0], 806, 456, 212, "right", (b - 37.6) / .4); gold(TITLE[1], 1152, 456, 212, "left", (b - 38.1) / .4);
  g.textAlign = "center"; g.fillStyle = "#fff3df"; const a = clamp((b - 39) / .4); if (a > 0) { g.globalAlpha = a; g.font = "66px Abril"; g.fillText(TAGLINE, W / 2, 770); g.globalAlpha = 1; } g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [from, to, words] of SIGNS) if (b >= from && b < to) { g.globalAlpha = clamp((b - from) / .25); g.font = "68px Abril"; g.textAlign = "center"; const w = g.measureText(words).width + 72; g.fillStyle = "#0a0508e0"; g.beginPath(); g.roundRect(W / 2 - w / 2, 906, w, 108, 14); g.fill(); g.fillStyle = "#fff3df"; g.fillText(words, W / 2, 982); g.globalAlpha = 1; }
  // the name stands in the corner like a sign over the door, and comes back large at the end
  const name = (x, y, z, k) => { if (k <= 0) return; g.globalAlpha = clamp(k); mark(x, y, .3 * z, "#fff3df"); g.fillStyle = "#fff3df"; g.textAlign = "left"; g.font = `${46 * z}px Abril`; g.fillText(NAME, x + 38 * z, y + 16 * z); g.globalAlpha = 1; };
  name(96, 92, 1, 1 - (b - 37) / .3); const e = out((b - 40) / .5); name(W / 2 - 134, 926 + 40 * (1 - e), 2, e);
});
