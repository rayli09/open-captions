const C = document.getElementById("film").getContext("2d"), TAU = Math.PI * 2, END = CUTS[8] * BEAT;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), out = (x) => 1 - (1 - clamp(x)) ** 4;
const ready = Promise.all([400, 850].map((w) => document.fonts.load(`${w} 60px Unbounded`)));
const [solid, wall] = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 })), scene = Promise.all([rooms(solid, { clear: true }), field(wall)]); let now = -1; // the printer, and what is behind it
stage.draw(async (t) => {
  await ready; const n = Math.round(t * 24);
  if (n <= LAST) { if (n !== now) { for (const draw of await scene) draw(n / 24); now = n; } C.globalAlpha = 1; C.drawImage(wall, 0, 0); C.drawImage(solid, 0, 0); return; }
  const s = t - END; C.globalAlpha = 1; C.fillStyle = "#f8f9ff"; C.fillRect(0, 0, 1920, 1080);
  for (const [x, y, r, c, w] of [[-120, 900, 900, "#1f49e6", .5], [2000, 120, 820, "#ffbc00", .7], [1950, 1150, 560, "#8fb0ff", 1.1]]) { const cx = x + 90 * Math.sin(s * w), cy = y + 60 * Math.cos(s * w), g = C.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(.45, c + "88"); g.addColorStop(1, c + "00"); C.fillStyle = g; C.fillRect(0, 0, 1920, 1080); }
  C.textBaseline = "alphabetic"; C.font = "850 250px Unbounded"; C.letterSpacing = "-10px"; const all = C.measureText(NAME).width; let at = 960 - all / 2;
  for (const [i, c] of [...NAME].entries()) { const k = out((s - i * .045) / .4); C.font = "850 250px Unbounded"; C.globalAlpha = k; C.fillStyle = "#15161a"; C.fillText(c, at, 600 + (1 - k) * 130); at += C.measureText(c).width; }
  const k = out((s - .5) / .4); C.globalAlpha = k; C.letterSpacing = "0px"; C.font = "400 58px Unbounded"; C.textAlign = "center"; C.fillText(TAG, 960, 740 + (1 - k) * 40); C.textAlign = "left";
});
