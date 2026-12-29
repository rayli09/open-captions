const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// ---- One telephone cord writes what matters. It runs in from the left, writes, and always ends at the receiver on the right.
const RED = "#e2331f", DEEP = "#7e1208", PALE = "#ff8f74", END = [1700, 968];
const lines = [
  { text: "invited out", from: 1.22, to: 1.86, pull: 2.96, x: 110, y: 1026, k: 11.2, r: 9.5 },
  { text: "turn it down", from: 3.56, to: 4.16, pull: 4.98, x: 90, y: 1026, k: 9.5, r: 8.6 },
  { text: "extra special call", from: 5.14, to: 6.16, pull: 7.62, x: 70, y: 1010, k: 7.7, r: 7 },
  { text: "problem", from: 9.74, to: 10.06, pull: 10.40, x: 470, y: 1012, k: 11, r: 9.2 },
];
// What stays in plain type: on the yellow wall on the left, on the dark grid on the right.
const type = [
  { said: "Ever|0 been|1.02", x: 62, y: 760, gone: 2.96, ink: "#150e40" }, { said: "for|1.8 an|2 evening|2.12", x: 1868, y: 700, right: 1, gone: 2.96, ink: "#fff" },
  { said: "and|2.96 had|3.08 to|3.4", x: 62, y: 760, gone: 4.5, ink: "#150e40" },
  { said: "because|4.1", x: 1868, y: 610, right: 1, gone: 5.12, ink: "#fff" }, { said: "you’re|4.38", x: 1868, y: 690, right: 1, gone: 5.12, ink: "#fff" }, { said: "expecting|4.56 an|4.86", x: 62, y: 760, gone: 7.62, ink: "#150e40" },
  { said: "Well,|7.02", x: 62, y: 520, gone: 10.4, late: 7.62, ink: "#150e40" }, { said: "the|7.9 electronic|7.96", x: 62, y: 600, gone: 10.4, ink: "#150e40" }, { said: "central|8.34 office|8.72", x: 62, y: 680, gone: 10.4, ink: "#150e40" }, { said: "will|9.08 solve|9.28 that|9.5", x: 62, y: 760, gone: 10.4, ink: "#150e40" },
  { said: "for|10.12 you|10.36", x: 1868, y: 610, right: 1, gone: 99, ink: "#fff" }, { said: "too.|10.54", x: 1868, y: 690, right: 1, gone: 99, ink: "#fff" },
];
let alphabet;
// Any words in one line: the letters of assets/alphabet.json, each beginning where the one before it ends; dots and bars are laid over it afterwards.
function script(text) { const main = [], bits = []; let x = 0; for (const c of text) { const a = alphabet[c]; if (!a) { x += 9; continue; } const to = (q) => q.map(([u, v]) => [u + x, v]); for (const b of a.bits) bits.push(to(b)); for (const q of to(a.main)) if (!main.length || Math.hypot(q[0] - main.at(-1)[0], q[1] - main.at(-1)[1]) > .6) main.push(q); x += a.wide; } return { main, bits }; }
function smooth(pts, n = 5) { const out = [], at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < n; k++) { const u = k / n, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); out.push([0, 1].map((j) => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u))); } out.push(pts.at(-1)); return out; }
function even(pts, step) { const out = [pts[0]]; let left = step; for (let i = 1; i < pts.length; i++) { let [ax, ay] = pts[i - 1]; const [bx, by] = pts[i]; let d = Math.hypot(bx - ax, by - ay); while (d >= left) { const k = left / d; ax += (bx - ax) * k; ay += (by - ay) * k; out.push([ax, ay]); d -= left; left = step; } left -= d; } return out; }
const slack = (a, b, sag, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * sag]; });
// The cord: a dark core, then one short lit stroke for every turn of the coil.
function coil(pts, r, pitch = 9.5) {
  const p = even(pts, pitch / 2); if (p.length < 3) return; const line = new Path2D(); p.forEach(([x, y], i) => i ? line.lineTo(x, y) : line.moveTo(x, y));
  ink.lineCap = ink.lineJoin = "round"; ink.save(); ink.shadowColor = "rgb(20 8 30 / .5)"; ink.shadowBlur = 16; ink.shadowOffsetX = 7; ink.shadowOffsetY = 13; ink.strokeStyle = DEEP; ink.lineWidth = r * 2; ink.stroke(line); ink.restore();
  for (const [colour, wide, k] of [[RED, pitch * .74, .92], [PALE, pitch * .24, .5]]) {
    ink.strokeStyle = colour; ink.lineWidth = wide; ink.beginPath();
    for (let i = 1; i < p.length - 1; i += 2) { const dx = p[i + 1][0] - p[i - 1][0], dy = p[i + 1][1] - p[i - 1][1], l = Math.hypot(dx, dy) || 1, tx = dx / l, ty = dy / l, o = colour === PALE ? -r * .22 : 0, h = r * k * (colour === PALE ? .5 : 1), s = pitch * .34; const cx = p[i][0] + ty * -o, cy = p[i][1] + tx * o; ink.moveTo(cx - ty * -h - tx * s, cy - tx * h - ty * s); ink.lineTo(cx + ty * -h + tx * s, cy + tx * h + ty * s); }
    ink.stroke();
  }
}
function receiver(x, y, turn, ring) {
  ink.save(); ink.translate(x, y); ink.rotate(turn); ink.shadowColor = "rgb(20 8 30 / .5)"; ink.shadowBlur = 30; ink.shadowOffsetY = 20; ink.shadowOffsetX = 8;
  const g = ink.createLinearGradient(0, -70, 0, 60); g.addColorStop(0, "#ff7a5c"); g.addColorStop(.35, RED); g.addColorStop(1, DEEP); ink.fillStyle = g;
  const body = new Path2D("M-150 -8 C-160 -62 -112 -84 -70 -78 C-20 -70 20 -70 70 -78 C112 -84 160 -62 150 -8 L150 30 C150 48 66 48 66 30 L64 0 C50 -18 -50 -18 -64 0 L-66 30 C-66 48 -150 48 -150 30 Z"); ink.fill(body); ink.shadowColor = "transparent";
  ink.fillStyle = "#4a0a05"; ink.beginPath(); ink.ellipse(-108, 34, 40, 10, 0, 0, 7); ink.ellipse(108, 34, 40, 10, 0, 0, 7); ink.fill();
  ink.strokeStyle = "rgb(255 220 205 / .75)"; ink.lineWidth = 7; ink.lineCap = "round"; ink.beginPath(); ink.moveTo(-128, -44); ink.quadraticCurveTo(-108, -66, -66, -62); ink.moveTo(-40, -58); ink.quadraticCurveTo(0, -54, 44, -58); ink.stroke(); ink.restore();
  if (ring > 0) { ink.save(); ink.translate(x, y - 40); ink.strokeStyle = "#ffe14d"; ink.lineWidth = 11; ink.lineCap = "round"; for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * .42, d = 105 + 16 * Math.sin(ring * 20), e = d + (i % 2 ? 40 : 62); ink.beginPath(); ink.moveTo(Math.cos(a) * d * 1.45, Math.sin(a) * d); ink.lineTo(Math.cos(a) * e * 1.45, Math.sin(a) * e); ink.stroke(); } ink.restore(); }
}
stage.draw(async (t) => {
  if (!alphabet) {
    await document.fonts.load("700 60px Jost"); alphabet = await (await fetch("assets/alphabet.json")).json();
    for (const l of lines) { const s = script(l.text), put = ([x, y]) => [l.x + x * l.k, l.y + (y - 9) * l.k]; l.main = even(smooth(s.main.map(put)), 4); l.bits = s.bits.map((b) => { const p = b.map(put); return { p: even(smooth(p, 3), 4), x: Math.max(...p.map((q) => q[0])) }; }); }
  }
  ink.clearRect(0, 0, W, H);
  const g = ink.createLinearGradient(0, 700, 0, H); g.addColorStop(0, "rgb(30 14 50 / 0)"); g.addColorStop(1, "rgb(30 14 50 / .42)"); ink.fillStyle = g; ink.fillRect(0, 700, W, 380);
  for (const s of type) { if (t >= s.gone) continue; const w = s.said.split(" ").map((q) => q.split("|")); ink.font = "700 68px Jost"; ink.textAlign = "left"; ink.letterSpacing = "-1.5px"; let x = s.x; if (s.right) x -= ink.measureText(w.map((q) => q[0]).join(" ")).width;
    stage.says(w.map((q) => q[0]).join(" "), () => { for (const [text, at] of w) { if (t >= Math.max(+at, s.late ?? 0) - .02) { ink.fillStyle = s.ink; ink.fillText(text, x, s.y); } x += ink.measureText(text + " ").width; } }); }
  const ring = t > 5.8 && t < 7.0 ? t - 5.8 : 0, end = [END[0], END[1]], turn = -.32 + (ring ? Math.sin(t * 62) * .06 : 0) + Math.sin(t * 1.9) * .03;
  // Which sentence the cord is at: written, being written, or pulled straight again.
  let l = null; for (const q of lines) if (t >= q.from) l = q; let pts, r = 9;
  const plug = [end[0] - 8, end[1] + 28];
  if (!l) { const k = land((t + .1) / .5); pts = slack([-60, 960], plug, lerp(260, 60, k)); }
  else if (t < l.pull) {
    const k = clamp((t - l.from) / (l.to - l.from)), n = Math.max(2, Math.round(l.main.length * (k * .9 + ease(k) * .1))), tip = l.main[n - 1]; r = l.r;
    pts = [...slack([-60, l.y - 60], l.main[0], 26, 12), ...l.main.slice(0, n), ...slack(tip, plug, lerp(30, 46, k), 30).slice(1)];
    for (const b of l.bits) if (tip[0] >= b.x || k >= 1) l.show = 1;
  } else {
    // Pulled: every point goes to its place on a straight line, which then swings out like a string.
    const u = t - l.pull, k = land(u / .2, 2), full = [...slack([-60, l.y - 60], l.main[0], 26, 12), ...l.main, ...slack(l.main.at(-1), plug, 46, 30).slice(1)], n = full.length, amp = 46 * Math.exp(-Math.max(0, u - .16) * 5) * Math.sin(Math.max(0, u - .16) * 44); r = lerp(l.r, 9, k);
    pts = full.map(([x, y], i) => { const v = i / (n - 1), tx = lerp(-60, plug[0], v), ty = lerp(960, plug[1], v) + Math.sin(Math.PI * v) * 16 + Math.sin(Math.PI * 2 * v) * amp; return [lerp(x, tx, k), lerp(y, ty, k)]; });
  }
  const paint = () => { coil(pts, r, r * 1.02);
    if (l && t < l.pull + .08) { const k = clamp((t - l.from) / (l.to - l.from)), tip = l.main[Math.max(0, Math.round(l.main.length * k) - 1)]; for (const b of l.bits) if (tip[0] >= b.x || k >= 1) { const drop = 1 - land((t - l.pull) / .08); if (b.p.length < 9 && b.p[0][0] - b.p.at(-1)[0] < 30 && b.p.length < 12 && Math.abs(b.p[0][0] - b.p.at(-1)[0]) < 8) { ink.fillStyle = RED; ink.beginPath(); ink.arc(b.p[0][0] + 4, b.p[0][1], r * 1.35 * drop, 0, 7); ink.fill(); ink.fillStyle = PALE; ink.beginPath(); ink.arc(b.p[0][0] + 1, b.p[0][1] - 4, r * .4 * drop, 0, 7); ink.fill(); } else if (drop > .3) coil(b.p, r * .92, r); } } };
  if (l && t < l.pull + .1) stage.says(l.text, paint); else paint();
  receiver(end[0] + 78, end[1] - 10, turn, ring);
});
