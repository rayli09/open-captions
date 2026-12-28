// Sticky notes: who writes how, what is written, and a note drawn once with its shadow, then only moved.
const film = document.getElementById("film"), W = 1920, H = 1080, S = innerWidth / W; film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 2.4, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back = (x) => { x = clamp(x) - 1; return 1 + 2.7 * x ** 3 + 1.7 * x ** 2; };
const luck = (i) => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// font, size against the others, paper, ink, how much each line slants
const WHO = {
  ines: { font: "Handlee", size: 1, paper: ["#ffb0c4", "#ffc6d4", "#ffdbe4"], ink: "#5a1533", slant: -.02, bold: .028 },
  tom: { font: "Reenie", size: 1.42, paper: ["#ffdc4e", "#ffe886", "#fff1b0"], ink: "#23262f", slant: .035, bold: .018 },
  mo: { font: "Marker", size: .84, paper: ["#7cc6f2", "#a3d8f7", "#c3e6fa"], ink: "#0d2b52", slant: -.05, bold: 0 },
  ivy: { font: "Gochi", size: 1.04, paper: ["#a8df8b", "#c1eaa9", "#d6f3c5"], ink: "#1d4a23", slant: .01, bold: 0 },
};
const Q = 520, cache = new Map(); // a note is Q pixels wide inside a picture of 1.5 Q
/** One note as a picture: paper, a fold of light, the writing, a shadow that opens towards the bottom, where it doesn't stick. */
function paper(who, words) {
  const id = who + words; if (cache.has(id)) return cache.get(id); const c = Object.assign(document.createElement("canvas"), { width: Q * 1.5, height: Q * 1.5 }), g = c.getContext("2d"), w = WHO[who], o = Q * .25, seed = [...id].reduce((n, l) => n * 31 + l.charCodeAt(0) | 0, 7) % 997, lift = .03 + .03 * luck(seed), side = luck(seed + 1) > .5 ? 1 : -1;
  const edge = (d = 0) => { g.beginPath(); g.moveTo(o, o); g.lineTo(o + Q, o); g.quadraticCurveTo(o + Q + Q * .004, o + Q * .6, o + Q - Q * (side > 0 ? lift : 0), o + Q - Q * (side > 0 ? lift * 1.3 : 0) + d); g.quadraticCurveTo(o + Q / 2, o + Q + Q * .012 + d, o + Q * (side < 0 ? lift : 0), o + Q - Q * (side < 0 ? lift * 1.3 : 0) + d); g.quadraticCurveTo(o - Q * .004, o + Q * .6, o, o); g.closePath(); };
  g.save(); g.shadowColor = "rgba(52,30,8,.5)"; g.shadowBlur = Q * .055; g.shadowOffsetX = Q * .03; g.shadowOffsetY = Q * .055; g.fillStyle = w.paper[0]; edge(); g.fill(); g.restore();
  const l = g.createLinearGradient(0, o, 0, o + Q); l.addColorStop(0, w.paper[0]); l.addColorStop(.17, w.paper[0]); l.addColorStop(.3, w.paper[1]); l.addColorStop(.82, w.paper[1]); l.addColorStop(1, w.paper[2]); g.fillStyle = l; edge(); g.fill(); g.save(); edge(); g.clip(); g.globalAlpha = .1; g.fillStyle = "#6b4520"; g.fillRect(o, o, Q, Q * .16); g.globalAlpha = .05; for (let i = 0; i < 260; i++) g.fillRect(o + Q * luck(seed + i), o + Q * luck(seed + i * 1.7), 1 + 26 * luck(i), 1); g.restore();
  g.fillStyle = w.ink; g.textAlign = "center"; g.textBaseline = "middle"; const rows = words.split("\n"); let size = 200 * w.size; g.font = `${size}px ${w.font}`; const widest = Math.max(...rows.map((r) => g.measureText(r).width)); size = Math.min(size * Q * .87 / widest, Q * (words.length < 2 ? 1.1 : .8) / rows.length / .92 * Math.sqrt(w.size), (words.length < 2 ? 420 : 190) * w.size); g.font = `${size}px ${w.font}`; const step = size * .92 / Math.sqrt(w.size); g.translate(o + Q / 2, o + Q * .53); g.rotate(w.slant + (luck(seed + 5) - .5) * .05); g.strokeStyle = w.ink; g.lineJoin = "round"; g.lineWidth = w.bold * size; rows.forEach((r, i) => { const x = (luck(seed + i) - .5) * Q * .03, y = (i - (rows.length - 1) / 2) * step; g.fillText(r, x, y); if (w.bold) g.strokeText(r, x, y); });
  c.small = Object.assign(document.createElement("canvas"), { width: Q * .375, height: Q * .375 }); const h = c.small.getContext("2d"); h.imageSmoothingQuality = "high"; h.drawImage(c, 0, 0, Q * .375, Q * .375); // for when hundreds are seen at once
  cache.set(id, c); return c;
}
/** x, y: the middle in metres; size in metres; k: 0 it is in the hand, 1 it sticks */
function stick(g, one, x, y, size, turn, k = 1, flap = 0) { if (k <= 0) return; const p = paper(one[0], one[1]), far = Math.hypot(g.getTransform().a, g.getTransform().b) * size * 1.5 * mix(1.35, 1, k) < Q * .36, s = size * 1.5 * mix(1.35, 1, k); g.save(); g.translate(x, y); g.rotate(turn + (1 - k) * .35); g.globalAlpha = clamp(k * 3); g.transform(1, 0, flap * .12, 1 + flap * .06, 0, 0); g.drawImage(far ? p.small : p, -s / 2, -s / 2, s, s); g.restore(); g.globalAlpha = 1; }
