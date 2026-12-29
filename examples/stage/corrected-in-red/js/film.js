const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// ---- What he says is typed on a sheet beside him, and a red pencil corrects it while he talks.
const SHEET = { x: 1062, y: -60, w: 800, h: 1220, turn: .03 }, RED = "#d3271b", LEFT = 78, SIZE = 84;
const typed = [
  { y: 250, words: "“I’m|0 reminded|.22" }, { y: 350, words: "of|.52 what|.7 Will|.84" }, { y: 450, words: "Rogers|.98 used|1.24" }, { y: 550, words: "to|1.44 say.|1.62" },
  { y: 720, words: "Most|2.52 of|2.7 us|2.9" }, { y: 820, words: "know|2.98 enough.”|3.16" }, { y: 970, words: "The|3.88 only|3.94" }, { y: 1070, words: "trouble|4.06 is,|4.3" },
];
// The sheet moves up in the machine when there is no room left.
const up = (t) => 330 * ease((t - 2.0) / .4) + 160 * ease((t - 3.66) / .4) + 90 * ease((t - 5.3) / .35);
let paper, ready;
const hand = (t, a, b) => clamp((t - a) / (b - a));
// A pencil line: a little wavy, a little grainy, drawn up to k of its length. Gives back where the point is.
function stroke(pts, k, wide = 9) {
  const n = Math.floor((pts.length - 1) * k); if (n < 1) return null; ink.lineCap = ink.lineJoin = "round"; ink.strokeStyle = RED;
  for (const [o, w, a] of [[0, wide, .86], [1.6, wide * .5, .5], [-2.2, wide * .35, .45]]) { ink.globalAlpha = a; ink.lineWidth = w; ink.beginPath(); for (let i = 0; i <= n; i++) { const [x, y] = pts[i], j = Math.sin(i * 1.7 + o * 9) * .9; i ? ink.lineTo(x + o + j, y + o * .7 - j) : ink.moveTo(x + o, y + o * .7); } ink.stroke(); }
  ink.globalAlpha = 1; return pts[n];
}
const line = (a, b, bow = 0, n = 40, wob = 2) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(Math.PI * u) * bow + Math.sin(u * 17) * wob]; });
const ring = (cx, cy, rx, ry, from = -2.4, turns = 1.14, n = 90) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = from + u * turns * 6.283, g = 1 + .07 * u; return [cx + Math.cos(a) * rx * g, cy + Math.sin(a) * ry * g + u * 6]; });
// Handwriting: the words are uncovered from left to right, and the point goes up and down with the letters.
function writes(text, x, y, size, k, turn = 0) {
  if (k <= 0) return null; ink.save(); ink.translate(x, y); ink.rotate(turn); ink.font = `${size}px Grace`; ink.textAlign = "left"; const w = ink.measureText(text).width, at = w * k;
  ink.save(); ink.beginPath(); ink.rect(-20, -size * 1.2, at + 20 + (k >= 1 ? 60 : 0), size * 1.8); ink.clip(); ink.fillStyle = RED; ink.globalAlpha = .93; ink.fillText(text, 0, 0); ink.strokeStyle = RED; ink.lineWidth = size * .022; ink.strokeText(text, 0, 0); ink.restore();
  const px = at, py = -size * .28 + Math.sin(k * text.length * 6.3) * size * .26; ink.restore(); return [x + px * Math.cos(turn) - py * Math.sin(turn), y + px * Math.sin(turn) + py * Math.cos(turn)];
}
function pencil(x, y, lift) {
  ink.save(); ink.translate(x + lift * 26, y - lift * 34); ink.rotate(-.72); ink.shadowColor = `rgb(30 15 0 / ${.5 - lift * .2})`; ink.shadowBlur = 16 + lift * 26; ink.shadowOffsetX = 16 + lift * 46; ink.shadowOffsetY = 20 + lift * 60;
  ink.fillStyle = "#e9c795"; ink.beginPath(); ink.moveTo(0, 0); ink.lineTo(84, -25); ink.lineTo(84, 25); ink.fill(); ink.fillRect(80, -25, 620, 50); ink.shadowColor = "transparent";
  for (const [a, b, c] of [[-25, 14, "#f0513f"], [-11, 23, "#cf2a1d"], [12, 13, "#8f150c"]]) { ink.fillStyle = c; ink.fillRect(82, a, 640, b); }
  ink.fillStyle = "#e9c795"; for (const [a, b] of [[-25, -11], [-11, 12], [12, 25]]) { ink.beginPath(); ink.moveTo(80, a); ink.quadraticCurveTo(104, (a + b) / 2, 80, b); ink.fill(); }
  ink.fillStyle = RED; ink.beginPath(); ink.moveTo(0, 0); ink.lineTo(27, -8); ink.lineTo(27, 8); ink.fill(); ink.fillStyle = "rgb(255 255 255 / .3)"; ink.fillRect(104, -20, 600, 4); ink.fillStyle = "#e8c25a"; ink.font = "700 24px Type"; ink.fillText("CORRECTING  RED", 240, 9); ink.restore();
}
stage.draw(async (t) => {
  if (!ready) { await Promise.all(["58px Type", "100px Grace"].map((f) => document.fonts.load(f))); paper = await picture("assets/pictures/old-paper.webp"); ready = 1; }
  ink.clearRect(0, 0, W, H); const S = SHEET;
  ink.save(); ink.translate(S.x + S.w / 2, S.y + S.h / 2); ink.rotate(S.turn); ink.translate(-S.w / 2, -S.h / 2);
  ink.save(); ink.rotate(-.05); ink.shadowColor = "rgb(0 0 0 / .5)"; ink.shadowBlur = 40; ink.shadowOffsetY = 18; ink.fillStyle = "#d8cdb2"; ink.fillRect(-10, 24, S.w, S.h); ink.restore();
  ink.save(); ink.shadowColor = "rgb(0 0 0 / .55)"; ink.shadowBlur = 50; ink.shadowOffsetX = -8; ink.shadowOffsetY = 24; ink.fillStyle = "#f3ecda"; ink.fillRect(0, 0, S.w, S.h); ink.restore();
  ink.save(); ink.globalAlpha = .3; ink.globalCompositeOperation = "multiply"; ink.drawImage(paper, 0, 0, S.w, S.h); ink.restore();
  ink.fillStyle = "rgb(170 60 50 / .3)"; ink.fillRect(LEFT - 24, 0, 3, S.h);
  ink.beginPath(); ink.rect(-40, -20, S.w + 900, S.h + 40); ink.clip(); ink.translate(0, -up(t));
  // Typed letter by letter; every key hits a little higher or lower.
  ink.font = `${SIZE}px Type`; ink.textAlign = "left";
  for (const l of typed) { let x = LEFT; const list = l.words.split(" ").map((w) => w.split("|")); list.forEach(([text, at], i) => { const next = +(list[i + 1]?.[1] ?? +at + .3), each = Math.min(.05, (next - at) / text.length * .8);
    stage.says(text, () => [...text].forEach((c, j) => { if (t >= +at + j * each - .01) { ink.fillStyle = j * 7 % 3 ? "#231d18" : "#3a322a"; ink.fillText(c, x, l.y + ((j * 13 + i * 5) % 5 - 2) * 1.2); } x += ink.measureText(c).width; })); x += ink.measureText(" ").width * .8; }); }
  let tip = null, on = false; const go = (p) => { if (p) { tip = p; on = true; } };
  // The marks, on his words.
  ink.font = `${SIZE}px Type`; const enough = ink.measureText("know ").width * .97 + LEFT, end = LEFT + ink.measureText("know enough.”").width;
  go(stroke(line([LEFT + 4, 846], [end - 50, 838], 7), hand(t, 3.3, 3.62), 9));                       // underlined, as he says it
  stage.says("half of what we know", () => { go(writes("half of", LEFT + 6, 1215, 160, hand(t, 4.9, 5.2), -.03)); go(writes("what we know", LEFT + 6, 1346, 134, hand(t, 5.22, 5.62), -.03)); });
  stage.says("ain’t so.", () => { go(writes("ain’t so!", 60, 1590, 262, hand(t, 5.66, 6.1), -.04)); });
  go(stroke(line([LEFT - 20, 806], [end + 10, 780], 0, 40, 6), hand(t, 6.16, 6.32), 12)); go(stroke(line([end + 6, 812], [LEFT - 10, 838], 0, 40, 6), hand(t, 6.34, 6.48), 12));
  // Between the marks it is lifted and carried to the next.
  const places = [[2.3, [900, 1500]], [3.3, [LEFT + 4, 846]], [3.62, [end - 50, 838]], [4.2, [660, 960]], [4.9, [LEFT + 6, 1180]], [5.62, tip ?? [640, 1310]], [6.1, tip ?? [690, 1530]], [6.16, [LEFT - 20, 806]], [6.48, [LEFT - 10, 838]], [6.8, [620, 1010]]];
  let q = tip, lift = 0; const busy = [[3.3, 3.62], [4.9, 5.62], [5.66, 6.1], [6.16, 6.48]].some(([a, b]) => t >= a && t <= b);
  if (!busy) { const n = places.findIndex((p) => p[0] > t), a = places[Math.max(0, (n < 0 ? places.length : n) - 1)], b = places[n < 0 ? places.length - 1 : n], k = ease((t - a[0]) / (b[0] - a[0] || 1)); q = [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k)]; lift = Math.min(1, Math.sin(Math.PI * clamp((t - a[0]) / (b[0] - a[0] || 1))) * 1.6); if (t < 3 || t > 6.7) lift = Math.max(lift, t > 6.7 ? 1 : 1 - ease((t - 2.9) / .4)); }
  if (q && t > 2.2) pencil(q[0], q[1], lift);
  ink.restore();
});
