const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// ---- A mosquito that writes. It flies along a line, and what is said stays in the air behind it, letter by letter, until it comes back.
const CUT = 2.87;
const curve = (pts) => { // a smooth line through points, measured
  const out = []; const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 40; k++) { const u = k / 40, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); }
  out.push(pts.at(-1)); let s = 0; const len = out.map((p, i) => i ? s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) : 0);
  return { length: s, at(d) { d = Math.max(0, Math.min(s, d)); let lo = 0, hi = len.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; if (len[m] <= d) lo = m; else hi = m; } const k = (d - len[lo]) / (len[hi] - len[lo] || 1), p = out[lo], q = out[hi]; return [lerp(p[0], q[0], k), lerp(p[1], q[1], k), Math.atan2(q[1] - p[1], q[0] - p[0])]; } };
};
// word|when. `line` is where it flies; `gone` is when the words are blown away.
const flights = [
  { said: "But|0 suppose|.42 it|.94 doesn’t|1.26 alight,|1.90", size: 118, line: [[110, 905], [420, 800], [760, 905], [1120, 960], [1480, 850], [1840, 900]], gone: 2.46 },
  { said: "suppose|3.00 it|3.50 never|3.72 alights,|4.36", size: 112, line: [[60, 420], [260, 300], [560, 190], [900, 130], [1240, 160], [1560, 330], [1850, 300]], gone: 5.35 },
  { said: "suppose|5.48 you|5.78 stayed|6.02 like|6.32 this|6.58 for|6.86 hours,|7.12", size: 100, line: [[36, 330], [260, 330], [560, 210], [900, 150], [1220, 180], [1540, 340], [1890, 420]], gone: 8.05 },
  { said: "forever,|8.14", size: 250, line: [[330, 300], [620, 190], [960, 150], [1300, 200], [1560, 300]], gone: 8.95 },
  { said: "with|9.00 only|9.10", size: 104, line: [[1480, 300], [1600, 260], [1720, 280], [1880, 260]], gone: 10.55 },
  { said: "that|9.32 awful|9.52", size: 104, line: [[1476, 420], [1600, 390], [1740, 410], [1900, 380]], gone: 10.55 },
  { said: "buzz,|9.90", size: 210, hum: 1, line: [[36, 640], [170, 560], [320, 600], [450, 560]], gone: 11.5 },
  { said: "buzz,|10.64", size: 230, hum: 1, line: [[1500, 690], [1610, 600], [1740, 660], [1900, 610]], gone: 11.5 },
  { said: "buzzy.|11.08", size: 260, hum: 1, line: [[560, 250], [760, 150], [960, 170], [1180, 130], [1360, 220]], gone: 11.5 },
];
let ready; const way = [];
function build() {
  for (const f of flights) {
    f.path = curve(f.line); f.words = f.said.split(" ").map((w) => { const [text, at] = w.split("|"); return { text, at: +at }; });
    ink.font = `${f.size}px Brush`; let d = 6; const all = ink.measureText(f.words.map((w) => w.text).join(" ")).width; f.k = Math.min(1, (f.path.length - 70) / all); f.letters = [];
    d += Math.max(0, (f.path.length - 70 - all * f.k) / 2);
    f.words.forEach((w, i) => { const next = f.words[i + 1]?.at ?? w.at + Math.min(.5, w.text.length * .06), span = Math.min(next - w.at, .1 + w.text.length * .05); [...w.text].forEach((c, j) => { const wide = ink.measureText(c).width * f.k; f.letters.push({ c, d: d + wide / 2, at: w.at + span * j / w.text.length * .8 }); d += wide; }); d += ink.measureText(" ").width * f.k; });
    // Where the insect is: just ahead of the letter that is being said.
    f.letters.forEach((l) => { const p = f.path.at(l.d + 92 + f.size * .3); way.push([l.at, p[0], p[1]]); });
  }
  // Between two sentences it swings round in a wide arc, and in the end it sits down on his nose.
  way.unshift([-.4, -120, 700]);
  const more = []; for (let i = 0; i < way.length - 1; i++) { const a = way[i], b = way[i + 1], gap = b[0] - a[0], far = Math.hypot(a[1] - b[1], a[2] - b[2]); if (gap > .06 && far > 420) { const side = a[1] > b[1] ? 1 : -1; more.push([a[0] + gap * .33, lerp(a[1], b[1], .25) + side * 150, a[2] - 170], [a[0] + gap * .7, lerp(a[1], b[1], .8), Math.min(a[2], b[2]) - 150]); } }
  way.push(...more, [11.62, 1240, 420], [11.76, ...NOSE]); way.sort((a, b) => a[0] - b[0]);
}
const tip = (t) => stage.keys(t, [[11.7, [1270, 765]], [11.85, [1206, 755]], [11.97, [1196, 740]], [12.1, [1226, 745]], [12.22, [1206, 725]], [12.35, [1220, 725]]].map(([a, v]) => [a, v, "linear"])), NOSE = [1240, 755];
function fly(t) { // a smooth way through all those places, with a nervous little shake
  let i = way.findIndex((p) => p[0] > t); if (i < 0) return [...NOSE, 0, 1]; i = Math.max(1, i); const a = way[Math.max(0, i - 2)], b = way[i - 1], c = way[i], d = way[Math.min(way.length - 1, i + 1)], u = clamp((t - b[0]) / (c[0] - b[0] || 1));
  const mid = [1, 2].map((j) => lerp(b[j], c[j], u)), n = 1; return [mid[0] + Math.sin(t * 47) * 7 * n, mid[1] + Math.cos(t * 39) * 8 * n, 0, 0];
}
const smooth = (t) => { let x = 0, y = 0, n = 0; for (let k = -4; k <= 4; k++) { const p = fly(t + k * .016), w = 5 - Math.abs(k); x += p[0] * w; y += p[1] * w; n += w; } return [x / n, y / n]; };
function mosquito(x, y, size, turn, t, sits) {
  const draw = (shadow, halo) => {
    ink.save(); ink.translate(x + (shadow ? 26 * (sits ? .35 : 1) : 0), y + (shadow ? 34 * (sits ? .3 : 1) : 0)); ink.rotate(turn); ink.scale(size, size); if (shadow) { ink.filter = `blur(${sits ? 3 : 7}px)`; ink.globalAlpha = .5; }
    const body = shadow ? "#000" : halo ? "#e9dcb8" : "#17110d", fat = halo ? 3.2 : 0; ink.strokeStyle = body; ink.fillStyle = body; ink.lineCap = "round"; ink.lineJoin = "round";
    ink.lineWidth = 2.4 + fat; for (const [a, b, c, d, e, f] of [[6, 4, 26, -16, 40, 26], [0, 5, 8, -14, 14, 34], [-6, 4, -22, -18, -34, 28], [4, 4, 34, -6, 54, 14], [-8, 3, -34, -26, -58, 6]]) { ink.beginPath(); ink.moveTo(a, b); ink.lineTo(c, d + 14); ink.lineTo(e, f); ink.stroke(); }
    ink.save(); ink.rotate(.28); ink.beginPath(); ink.ellipse(-26, 2, 26 + fat / 2, 6 + fat / 2, 0, 0, 7); ink.fill(); if (!shadow && !halo) { ink.fillStyle = "#d9cfb6"; for (let i = 0; i < 4; i++) ink.fillRect(-46 + i * 10, -4, 3.4, 11); ink.fillStyle = body; } ink.restore();
    ink.beginPath(); ink.ellipse(4, -3, 13 + fat / 2, 9 + fat / 2, -.2, 0, 7); ink.fill(); ink.beginPath(); ink.arc(20, -1, 6.4 + fat / 2, 0, 7); ink.fill(); ink.lineWidth = 2.6 + fat; ink.beginPath(); ink.moveTo(24, 1); ink.lineTo(46, 15); ink.stroke(); ink.lineWidth = 1.6 + fat; ink.beginPath(); ink.moveTo(23, -5); ink.quadraticCurveTo(34, -14, 42, -12); ink.moveTo(23, -4); ink.quadraticCurveTo(34, -8, 43, -3); ink.stroke();
    if (halo) { ink.restore(); return; }
    // Wings too quick to see: a pale fan each. Folded when it sits.
    ink.globalAlpha = shadow ? .25 : sits ? .6 : .42; ink.fillStyle = shadow ? "#000" : "#f3ecd8"; const beat = Math.sin(t * 190) * .5;
    for (const a of sits ? [-2.95, -2.8] : [-1.95 + beat * .3, -1.25 - beat * .3]) { ink.save(); ink.translate(2, -8); ink.rotate(a); ink.beginPath(); ink.ellipse(28, 0, 29, sits ? 6 : 12, 0, 0, 7); ink.fill(); ink.restore(); }
    ink.restore();
  };
  draw(true); draw(false, true); draw(false);
}
stage.draw(async (t) => {
  if (!ready) { await document.fonts.load("100px Brush"); build(); ready = 1; }
  ink.clearRect(0, 0, W, H);
  // The picture is held back a little where the words fly.
  if (t < CUT) { const g = ink.createLinearGradient(0, 560, 0, H); g.addColorStop(0, "rgb(10 12 8 / 0)"); g.addColorStop(1, "rgb(10 12 8 / .62)"); ink.fillStyle = g; ink.fillRect(0, 560, W, 520); }
  for (const f of flights) {
    if (t < f.words[0].at - .01 || t > f.gone + .4) continue;
    ink.font = `${f.size}px Brush`; ink.textAlign = "center"; ink.textBaseline = "middle"; ink.lineJoin = "round";
    stage.says(f.words.map((w) => w.text).join(" "), () => f.letters.forEach((l, i) => {
      const u = t - l.at; if (u < 0) return; let [x, y, a] = f.path.at(l.d); const off = clamp((t - f.gone - i * .006) / .3), drift = Math.min(1, u * 2);
      x += Math.sin(t * 2.1 + i * .5) * 3 * drift; y += Math.sin(t * 2.7 + i * .7) * 6 * drift + (1 - land(u / .22)) * -16;
      if (f.hum) { const s = f.size / 26; x += Math.sin(t * 83 + i * 4) * s; y += Math.sin(t * 71 + i * 7) * s; }
      x += off * off * (x > W / 2 ? 500 : -500); y -= off * 160;
      ink.save(); ink.translate(x, y); ink.rotate(a * .85 + Math.sin(t * 2 + i) * .03 * drift + off * (i % 2 ? 2 : -2)); const k = f.k * (.6 + .4 * land(u / .16)); ink.scale(k, k); ink.globalAlpha = 1 - off;
      ink.shadowColor = "rgb(20 10 0 / .6)"; ink.shadowBlur = 16; ink.shadowOffsetY = 8; ink.strokeStyle = "#1d150e"; ink.lineWidth = f.size * .13; ink.strokeText(l.c, 0, 0); ink.shadowColor = "transparent"; ink.fillStyle = f.hum ? "#ffd84a" : "#fff7e3"; ink.fillText(l.c, 0, 0); ink.restore();
    }));
  }
  const sits = t > 11.74, p = sits ? tip(t) : smooth(t), q = smooth(t + .05), near = sits ? 1.7 : 1.9 + .35 * Math.sin(t * 1.7) + (t > 9.8 ? .5 : 0), vx = q[0] - p[0];
  ink.save(); ink.translate(p[0], p[1]); if (!sits && vx < -4) ink.scale(-1, 1); mosquito(0, 0, near, sits ? .5 : clamp(Math.abs(q[1] - p[1]) / 90) * Math.sign(q[1] - p[1]) * .5, t, sits); ink.restore();
});
