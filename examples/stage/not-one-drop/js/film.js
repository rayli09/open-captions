// The scene comes from blender/main.py and is drawn by js/rooms.js. The words are written here: what is said below, and the words that hang on things (js/labels.js).
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; }, FPS = 30, LAST = 1134;
const ready = document.fonts.load("100px Gabarito"), hall = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }), scene = rooms(hall);
const parts = (line) => line.split("*").map((text, i) => [text, i % 2 ? YELLOW : WHITE]).filter(([t]) => t);
function say(line, x, y, size, k) { // white, the word that counts in yellow, with a dark edge
  const p = back(k); g.save(); g.font = `900 ${size}px Gabarito`; g.lineJoin = "round"; g.translate(x, y); g.scale(.82 + .18 * p, .82 + .18 * p); const all = parts(line), wide = all.reduce((w, [t]) => w + g.measureText(t).width, 0);
  for (const pass of [0, 1]) { let at = -wide / 2; for (const [t, c] of all) { if (pass) { g.fillStyle = c; g.fillText(t, at, 0); } else { g.strokeStyle = INK; g.lineWidth = size * .2; g.strokeText(t, at, 0); } at += g.measureText(t).width; } }
  g.restore();
}
function tag(text, color, [px, py], [sx, sy], k) { // a line grows out of the point and the word jumps up at its end
  if (k <= 0) return; g.save(); g.font = "900 58px Gabarito"; const w = g.measureText(text).width + 52, p = back(clamp(k * 1.4 - .4)), l = clamp(k * 2.5), L = Math.hypot(sx, sy) || 1; let x = px + sx / L * 330 * Math.max(.45, L), y = py - sy / L * 330 * Math.max(.45, L);
  x = clamp(x, 60 + w / 2, W - 60 - w / 2); y = clamp(y, 90, 800); g.strokeStyle = g.fillStyle = TONES[color]; g.lineWidth = 8; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (x - px) * l, py + (y - py) * l); g.stroke(); g.beginPath(); g.arc(px, py, 13 * back(k * 3), 0, 7); g.fill(); g.strokeStyle = WHITE; g.lineWidth = 5; g.stroke();
  if (p > 0) { g.translate(x, y); g.scale(p, p); g.fillStyle = TONES[color]; g.beginPath(); g.roundRect(-w / 2, -45, w, 90, 22); g.fill(); g.lineWidth = 6; g.stroke(); g.fillStyle = WHITE; g.textAlign = "center"; g.fillText(text, 0, 20); } g.restore();
}
stage.draw(async (t) => {
  await ready; const draw = await scene, n = Math.min(LAST - 1, Math.floor(t * FPS + 1e-3)), b = n / (FPS * BEAT); g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1; draw(n / FPS); g.drawImage(hall, 0, 0, W, H);
  for (const [key, [from, sx, sy, at]] of Object.entries(LABELS)) { const i = n - from; if (i >= 0 && i * 2 < at.length) { const [text, color] = key.split("|"); tag(text, color, [at[i * 2], at[i * 2 + 1]], [sx, sy], (i - 5) / 9); } }
  SAID.forEach(([a, long, lines], i) => { // each piece as long as it takes to say; the last one stays a little
    const next = SAID[i + 1]?.[0] ?? 999, all = lines.join("").length; let at = a; const now = lines.map((l) => { const from = at; at += long / BEAT * l.length / all; return [l, from]; }), one = now.filter(([, f]) => b >= f).pop(), end = Math.min(next - .3, a + long / BEAT + 1.2, CUTS.map((c) => c / 9).find((c) => c > a + long / BEAT - .4) ?? 999); if (one && b < end) say(one[0], W / 2, 996, 116, (b - one[1]) / .5 + .3);
  });
  if (b >= NAME_AT) { g.textAlign = "left"; say(`*${NAME}*`, W / 2, 262, 270, (b - NAME_AT) / .7 + .1); } if (b >= TAG_AT) say(TAG, W / 2, 392, 92, (b - TAG_AT) / .6 + .1);
});
