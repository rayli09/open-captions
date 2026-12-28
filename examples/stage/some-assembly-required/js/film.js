// ---------------------------------------------------------------- the scene comes from blender/main.py and is drawn by js/rooms.js, the words are written here
const film = document.getElementById("film"), W = film.width = innerWidth, H = film.height = innerHeight, g = film.getContext("2d");
const ready = Promise.all([500, 700, 900].map((w) => document.fonts.load(`${w} 60px Rubik`)));
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x * x * x + 1.4 * x * x; };
// the floor and what lies on it: a model that js/rooms.js draws, one picture at a time, because stop motion holds still
const table = Object.assign(document.createElement("canvas"), { width: W, height: H }), scene = rooms(table); let drawn = -1;
async function picture(i) { const draw = await scene; if (i !== drawn) draw(i / 24); drawn = i; return table; }
// A paper label, stuck on a little crooked. It lands on the same six steps to a beat as everything else.
function label(x, y, words, p, { size = 76, turn = -.03, clock } = {}) {
  if (p <= 0) return; g.save(); g.translate(x, y); g.rotate(turn + .05 * (1 - clamp(p))); const k = 1 + .35 * (1 - back(p)); g.scale(k, k); g.font = `800 ${size}px Rubik`;
  const rows = words.split("|"), left = clock === undefined ? 0 : size * 1.25, w = Math.max(...rows.map((r, i) => g.measureText(r).width + (i ? 0 : left))) + size * 1.1, h = size * (.62 + 1.13 * rows.length);
  g.shadowColor = "#1a242855"; g.shadowBlur = 16; g.shadowOffsetX = 9; g.shadowOffsetY = 11; g.fillStyle = "#fffdf6"; g.fillRect(0, 0, w, h); g.shadowColor = "transparent"; g.fillStyle = "#17171a"; rows.forEach((r, i) => g.fillText(r, size * .55 + (i ? 0 : left), size * (1.22 + 1.13 * i)));
  if (clock !== undefined) { const r = size * .5, cx = size * 1.05, cy = size * .88, a = clock / 60 * Math.PI * 2; g.fillStyle = "#ffcf33"; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + a); g.fill(); g.strokeStyle = "#17171a"; g.lineWidth = size * .09; g.lineCap = "round"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.moveTo(cx, cy - r * .62); g.lineTo(cx, cy); g.lineTo(cx + Math.sin(a) * r * .62, cy - Math.cos(a) * r * .62); g.stroke(); }
  g.restore();
}
const seated = (b) => { let n = b >= FIRST + 4.9 ? 1 : 0; for (let k = 1; k < 50; k++) if (b >= FLOW + (k - 1) * .15 + FAST) n++; return n; };
stage.draw(async (t) => {
  await ready; const k = Math.floor(t * FPS / 2 + 1e-6), b = k / PER; g.drawImage(await picture(Math.min(k, PICTURES - 1)), 0, 0, W, H);
  for (const [a, z, s, clock] of SIGNS) if (b >= a && b < z) s.includes("|") ? label(1384, 832, s, (b - a) / .5 + .35, { clock, size: 62 }) : label(96, 84, s, (b - a) / .5 + .35);
  const n = seated(b); if (n && b < 34 && b < SIGNS[4][0]) label(1384, 832, `${n} ${COUNT[n > 1 ? 1 : 0]}`, n > 1 ? 1 : (b - FIRST - 4.9) / .5 + .35, { size: 62 });
  if (b >= 41) label(720, 880, TAGLINE, (b - 41) / .5 + .35, { size: 68, turn: -.02 });
});
