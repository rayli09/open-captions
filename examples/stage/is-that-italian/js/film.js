// Somebody listens to a voicemail with a pen in their hand. The page is three fields by three; the camera goes where the pen is, and at the end shows the lot.
const CW = 1100, CH = 1560, WORLD = [3 * CW, 3 * CH], FIELD = { 1: [0, 0], 2: [1, 0], 3: [2, 0], 4: [2, 1], 5: [1, 1], 6: [0, 1], 7: [0, 2], 8: [1, 2], 9: [2, 2], 10: [2, 2] };
const at = Object.fromEntries(LINES.map((l) => [l.id, l])), clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, p) => a + (b - a) * p;
const INK = "#1c37a8", $ = (s) => document.querySelector(s), page = $("#page"), g = page.getContext("2d"), OUT = at[10].end + .55, END = at[10].end + 1.75;
const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
// The words, set in rows and as large as the row lets them be. "big" gets a field of its own.
const ROWS = { 1: ["Hiya love,", "it's only me.", "Nobody's died."], 2: ["I've seen your post", "about the shop. I saw", "it on the Facebook."], 3: ["Then I went on the other one,", "and there you were again.", "And on the one for jobs."], 4: ["Your auntie Jean's got it", "as well, and she's", "in Spain."], 5: ["Five places.", "One minute past nine."], 6: ["Now, I gave birth to you.", "You have never been", "up at nine."], 7: ["So who is she?"], 8: ["It says at the bottom,", "PubNio.", "Is that Italian?"], 9: ["She sounds very organised.", "Bring her Sunday.", "I'm doing a lamb."], 10: ["She does eat, does she?"] };
const WORDS = [], STROKES = [];
let paper, ink, igs, ready = false, inked = 0;
function set() {
  const m = document.createElement("canvas").getContext("2d");
  for (const id in ROWS) {
    const l = at[id], [cx, cy] = FIELD[id]; let k = 0, y = id === "10" ? 1500 : 200;
    ROWS[id].forEach((row, r) => { m.font = "100px Reenie"; const size = Math.min(id === "10" ? 150 : 235, 100 * 960 / m.measureText(row).width); if (id !== "10") y += size * .78 * (r ? 1 : .55); m.font = size + "px Reenie"; let x = 60; for (const w of row.split(" ")) { const t = l.w[k]?.[1] ?? l.end, e = l.w[k + 1]?.[1] ?? l.end; WORDS.push({ w, x: cx * CW + x, y: cy * CH + y, size, wide: m.measureText(w).width, from: id === "1" && !k ? -.4 : t - .05, to: Math.min(e, t + .42) }); x += m.measureText(w + " ").width; k++; } });
    // the doodle is drawn while the words are said, and a little on; the first is half there when the film begins
    const d = DOODLES[id], len = d.map((s) => s.reduce((a, p, i) => i ? a + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0, 0) + 60), all = len.reduce((a, b) => a + b), next = LINES[LINES.indexOf(l) + 1], from = id === "1" ? -2.2 : l.start + (id === "7" ? .1 : .3), to = id === "10" ? l.end + .3 : next.start - .12; let c = 0;
    d.forEach((s, i) => { STROKES.push({ s: s.map(([x, y], j) => [cx * CW + 50 + x + 2.4 * Math.sin(j * .7 + i), cy * CH + 660 + y + 2.4 * Math.cos(j * .9 + i * 2)]), from: from + (to - from) * c / all, to: from + (to - from) * (c + len[i] - 60) / all, seed: i }); c += len[i]; });
  }
}
async function prepare() {
  await document.fonts.load("100px Reenie"); await document.fonts.load("700 20px Figtree"); await document.fonts.load("800 20px Figtree");
  const [w, h] = WORLD; paper = new OffscreenCanvas(w, h); const p = paper.getContext("2d"); p.fillStyle = "#fbeb9a"; p.fillRect(0, 0, w, h);
  p.fillStyle = "#6fa3cf66"; for (let y = 190; y < h; y += 98) p.fillRect(0, y, w, 4); p.fillStyle = "#e0708088"; p.fillRect(34, 0, 5, h); p.fillRect(46, 0, 5, h);
  const i = new Image(); i.src = "assets/creased-flat-paper-in-neutral-greys.jpg"; await i.decode(); p.globalCompositeOperation = "multiply"; p.globalAlpha = .3; p.filter = "brightness(1.35)"; p.drawImage(i, 0, 0, w, h);
  p.globalCompositeOperation = "source-over"; p.globalAlpha = 1; p.filter = "none"; p.fillStyle = "#8d2f35"; p.fillRect(0, 0, w, 70);
  set(); ready = true;
}
// A ballpoint: the line gets thinner where the hand is quick, and the ball skips now and then.
function stroke(c, k, p) {
  const n = k.s.length - 1, e = p * n; c.strokeStyle = INK; c.lineCap = "round";
  for (const [dx, a, w] of [[0, .86, 7.4], [1.8, .4, 4]]) { c.globalAlpha = a; for (let i = 0; i < e; i++) { const q = Math.min(1, e - i), [x, y] = k.s[i], [X, Y] = k.s[i + 1], sp = rnd(i * 3 + k.seed * 91); if (dx && sp < .15) continue; c.lineWidth = w * (.82 + .3 * sp); c.beginPath(); c.moveTo(x + dx, y + dx * .6); c.lineTo(mix(x, X, q) + dx, mix(y, Y, q) + dx * .6); c.stroke(); } } c.globalAlpha = 1;
}
function write(c, w, p) { c.save(); c.beginPath(); c.rect(w.x - 20, w.y - w.size, (w.wide + 40) * p, w.size * 1.6); c.clip(); c.font = w.size + "px Reenie"; c.fillStyle = c.strokeStyle = INK; c.lineWidth = w.size / 46; c.lineJoin = "round"; c.globalAlpha = .93; c.fillText(w.w, w.x, w.y); c.strokeText(w.w, w.x, w.y); c.restore(); }
// The tip follows every line, the hand behind it hardly moves: that is how one writes, and a pen that jumps about whole would flicker. For the same reason its barrel is nearly as light as the paper.
const tipAt = (t) => { let i = STROKES.findLastIndex((k) => t >= k.from); if (i < 0) return STROKES[0].s[0]; const k = STROKES[i], n = k.s.length - 1, on = (k, e) => { const j = Math.min(n, Math.floor(e)), a = k.s[j], b = k.s[Math.min(n, j + 1)]; return [mix(a[0], b[0], e - j), mix(a[1], b[1], e - j)]; }; if (t < k.to || i === STROKES.length - 1) return on(k, clamp((t - k.from) / (k.to - k.from)) * n); const a = k.s[n], b = STROKES[i + 1].s[0], q = ease((t - k.to) / (STROKES[i + 1].from - k.to)); return [mix(a[0], b[0], q), mix(a[1], b[1], q)]; };
const hand = (t) => { let x = 0, y = 0, n = 0; for (let d = -.7; d <= .7; d += .05) { const q = 1 + Math.cos(d / .75 * Math.PI), p = tipAt(t + d); x += p[0] * q; y += p[1] * q; n += q; } return [x / n + 330, y / n - 330]; };
const PEN = (c, x, y, s, turn) => { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(turn); c.fillStyle = "#00000016"; c.beginPath(); c.moveTo(6, 4); c.lineTo(70, -90); c.lineTo(230, -620); c.lineTo(190, -640); c.lineTo(20, -100); c.fill(); const G = c.createLinearGradient(-30, 0, 30, 0); G.addColorStop(0, "#c9b978"); G.addColorStop(.35, "#fffbe6"); G.addColorStop(.6, "#f7edc0"); G.addColorStop(1, "#b7a566"); const T = c.createLinearGradient(-14, 0, 14, 0); T.addColorStop(0, "#8b7a4a"); T.addColorStop(.4, "#fff1c4"); T.addColorStop(1, "#7a683a"); c.fillStyle = T; c.beginPath(); c.moveTo(-3, 0); c.lineTo(3, 0); c.lineTo(14, -62); c.lineTo(-14, -62); c.fill(); c.fillStyle = G; c.beginPath(); c.moveTo(-15, -60); c.lineTo(15, -60); c.lineTo(28, -130); c.lineTo(28, -700); c.lineTo(-28, -700); c.lineTo(-28, -130); c.fill(); c.fillStyle = "#1c37a8"; c.fillRect(-28, -712, 56, 34); c.fillRect(-3, -668, 6, 530); c.fillStyle = "#ffffff30"; c.fillRect(-14, -690, 9, 560); c.restore(); };
const cam = (t) => { // which part of the page is seen: centre and width
  let i = LINES.findLastIndex((l) => t >= l.start - .28); i = Math.max(0, i); const c = (l, late) => { const [x, y] = FIELD[l.id]; return [x * CW + CW / 2, y * CH + 790 + (l.id === "10" ? 130 : 0) + (late ?? 0), 1080]; };
  const a = c(LINES[Math.max(0, i - 1)]), b = c(LINES[i]), p = ease((t - LINES[i].start + .28) / .42), v = a.map((q, k) => mix(q, b[k], p)); v[2] -= 34 * clamp((t - LINES[i].start) / 4);
  const o = ease((t - OUT) / .85); return [mix(v[0], WORLD[0] / 2, o), mix(v[1], WORLD[1] / 2 + 545, o), mix(v[2], 3900, o), o]; };
stage.draw(async (t) => {
  if (!ready) await prepare();
  const [cx, cy, w, o] = cam(t), s = 1080 / w; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); g.setTransform(s, 0, 0, s, 540 - cx * s, 960 - cy * s);
  if (o > 0) { g.shadowColor = "#0007"; g.shadowBlur = 50; g.shadowOffsetY = 20; } g.drawImage(paper, 0, 0); g.shadowColor = "transparent"; g.imageSmoothingQuality = "high";
  let tip = false; const seen = (x, y) => o > 0 || (Math.abs(x - cx) < 1700 && Math.abs(y - cy) < 2200);
  g.globalCompositeOperation = "multiply";
  for (const k of STROKES) if (t > k.from && seen(...k.s[0])) { stroke(g, k, clamp((t - k.from) / (k.to - k.from))); tip = true; }
  for (const k of WORDS) if (t > k.from && seen(k.x, k.y)) write(g, k, clamp((t - k.from) / (k.to - k.from)));
  g.globalCompositeOperation = "source-over";
  if (tip && o < .5) { const p = tipAt(t), h = hand(t); g.globalAlpha = 1 - 2 * o; PEN(g, p[0], p[1], .8, Math.min(1.05, Math.max(.5, Math.atan2(h[0] - p[0], p[1] - h[1])))); g.globalAlpha = 1; }
  const e = Math.min(t, at[10].end), pl = t < at[10].end + .45; $("#mail small").textContent = pl ? `Voicemail, 0:${String(Math.max(0, Math.ceil(at[10].end - e))).padStart(2, "0")} left, AI voice` : "Message ended"; $("#mail").style.opacity = 1 - o;
  $("#mail svg").innerHTML = Array.from({ length: 19 }, (_, i) => { const k = i / 19 * at[10].end, on = k < e, now = Math.abs(k - e) < 1 && pl, h = 10 + 42 * rnd(i * 5) * (now ? .8 + .5 * Math.sin(t * 22 + i) : 1); return `<rect x="${i * 10}" y="${32 - h / 2}" width="5" height="${h}" rx="2.5" fill="${on ? "#ff8a5c" : "#5b5e69"}"/>`; }).join("");
  const z = 1 - (1 - clamp((t - END) / .3)) ** 3; $("#end").style.display = z > 0 ? "" : "none"; $("#end").style.transform = `translateY(${(1 - z) * 470}px)`;
});
