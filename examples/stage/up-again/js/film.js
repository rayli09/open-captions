// ---- Change these first ----
const WORD = "again", FACE = `500 100px "Helvetica Neue"`;
// One beat is 14 pictures. The cuts sit on it: [picture, what].
const BEAT = 14, CUTS = [[0, "fuse"], [6, "launch"], [41, "bench"], [48, "wheel"], [55, "dark"], [62, "again"], [97, "world"]];
const NEGATIVE = 8, TURNS = 90, HITS = 97, LANDS = 104;       // one picture as a negative; the fire becomes the planet; the word is in one's face; it is small
const END = 180;

const FPS = 30, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const sheet = (w, h, dark) => { const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = c.getContext("2d"); g.fillStyle = dark ?? "#fff"; g.fillRect(0, 0, w, h); return [c, g]; };
const chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

// The drawing office's sheet: the rocket cut open, the pump wheel, and the sums beside them. It lies under the wheel, and shines through the launch.
const [plans, d] = sheet(2048, 2048);
{
  d.strokeStyle = d.fillStyle = "#111"; d.lineCap = "round";
  const line = (w, ...p) => { d.lineWidth = w; d.beginPath(); p.forEach(([x, y], i) => i ? d.lineTo(x, y) : d.moveTo(x, y)); d.stroke(); }, ring = (x, y, r, w = 2, a = 0, b = 7) => { d.lineWidth = w; d.beginPath(); d.arc(x, y, r, a, b); d.stroke(); };
  const write = (x, y, s, size = 22) => { d.font = `${size}px "Courier New"`; d.fillText(s, x, y); }, measure = (x0, y0, x1, y1, s) => { line(1.5, [x0, y0], [x1, y1]); const a = Math.atan2(y1 - y0, x1 - x0); for (const [x, y, k] of [[x0, y0, 1], [x1, y1, -1]]) { line(1.5, [x - 10 * Math.sin(a), y + 10 * Math.cos(a)], [x + 10 * Math.sin(a), y - 10 * Math.cos(a)]); line(2.5, [x, y], [x + k * 16 * Math.cos(a + .3), y + k * 16 * Math.sin(a + .3)]); } d.save(); d.translate((x0 + x1) / 2, (y0 + y1) / 2); d.rotate(a); write(-26, -9, s); d.restore(); };
  line(3, [40, 40], [2008, 40], [2008, 2008], [40, 2008], [40, 40]); for (let i = 1; i < 12; i++) { line(1.5, [40 + i * 164, 40], [40 + i * 164, 62]); line(1.5, [40, 40 + i * 164], [62, 40 + i * 164]); }
  // The wheel, from above and from the side.
  const X = 960, Y = 1020; [470, 420, 372, 330, 150, 118, 54].forEach((r, i) => ring(X, Y, r, i % 3 ? 2 : 4)); d.setLineDash([26, 8, 4, 8]); line(1.5, [X - 560, Y], [X + 560, Y]); line(1.5, [X, Y - 560], [X, Y + 560]); ring(X, Y, 396, 1.5); d.setLineDash([]);
  for (let i = 0; i < 12; i++) ring(X + 396 * Math.cos(i * Math.PI / 6), Y + 396 * Math.sin(i * Math.PI / 6), 17); for (let i = 0; i < 9; i++) for (const o of [0, .09]) { d.lineWidth = 2; d.beginPath(); for (let r = 150; r <= 330; r += 10) { const a = i * Math.PI * 2 / 9 - r / 210 + o; d.lineTo(X + r * Math.cos(a), Y + r * Math.sin(a)); } d.stroke(); }
  measure(X - 470, Y + 610, X + 470, Y + 610, "ø 412"); measure(X + 620, Y - 330, X + 620, Y + 330, "289.5"); write(X + 340, Y - 470, "12 × ø 14.2"); line(1.5, [X + 330, Y - 464], [X + 210, Y - 350]);
  // The rocket, lying down, cut along its middle.
  const S = 168, L = 160, M = 260, hull = [[0, 40], [4.3, 40], [4.75, 52], [6.3, 52], [6.42, 46], [7.9, 46], [8.15, 60], [9.1, 57], [9.75, 20], [9.8, 6], [10.7, 5]]; for (const k of [-1, 1]) { line(3, ...hull.map(([y, r]) => [L + y * S, M + k * r * 1.5])); line(3, [L, M + k * 60], [L, M + k * 126], [L + 4.4 * S, M + k * 62]); line(2, [L, M + k * 30], [L - 50, M + k * 44]); }
  for (const y of [.6, 1.9, 2.1, 4.1, 4.9, 6.1, 6.6, 7.7]) line(2, [L + y * S, M - 60], [L + y * S, M + 60]); for (const y of [1.2, 3.1, 5.5, 7.15]) ring(L + y * S, M, 44, 1.5); measure(L, M + 170, L + 10.7 * S, M + 170, "38 140"); measure(L, M - 150, L + 4.4 * S, M - 150, "19 600");
  for (let i = 0; i < 30; i++) { line(1.2, [100 + i * 14, 1960], [120 + i * 14, 1930]); } [["No. 7", "lost at 12 s"], ["No. 8", "lost at 41 s"], ["No. 9", "did not leave"], ["No. 10", "lost at 118 s"], ["No. 11", ""]].forEach(([a, b], i) => { write(1500, 1700 + i * 44, a, 30); write(1650, 1700 + i * 44, b, 30); line(1.5, [1480, 1712 + i * 44], [1960, 1712 + i * 44]); });
  for (const [x, y, r, n] of [[300, 1560, 150, 6], [1620, 700, 130, 8], [330, 640, 120, 5]]) { ring(x, y, r); ring(x, y, r * .62); ring(x, y, r * .2, 3); for (let i = 0; i < n; i++) { ring(x + r * .8 * Math.cos(i * 6.283 / n), y + r * .8 * Math.sin(i * 6.283 / n), r * .11); line(1.2, [x, y], [x + r * 1.2 * Math.cos(i * 6.283 / n), y + r * 1.2 * Math.sin(i * 6.283 / n)]); } }
}

// The bench: a turret of tools comes down on a bell of the engine. The lamp is behind, so all of it is black.
const [bench, b] = sheet(2304, 1296, "#f4f4f4");
{
  const dark = (from, to, a = "#050505", z = "#303030") => { const g = b.createLinearGradient(...from, ...to); g.addColorStop(0, a); g.addColorStop(.72, "#0b0b0b"); g.addColorStop(.93, z); g.addColorStop(1, "#141414"); return g; };
  const shape = (fill, ...p) => { b.fillStyle = fill; b.beginPath(); p.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.closePath(); b.fill(); }, slab = (x, y, w, h, r, fill) => { b.fillStyle = fill; b.beginPath(); b.roundRect(x, y, w, h, r); b.fill(); };
  b.fillStyle = dark([1180, 0], [1840, 0]); b.beginPath(); b.moveTo(1190, -20); b.lineTo(1850, -20); b.lineTo(1850, 210); b.bezierCurveTo(1850, 370, 1760, 440, 1640, 452); b.lineTo(1400, 452); b.bezierCurveTo(1270, 440, 1190, 370, 1190, 200); b.fill();
  slab(1370, 440, 330, 34, 6, dark([1370, 0], [1700, 0], "#050505", "#555")); shape(dark([1250, 0], [1800, 0]), [1300, 474], [1770, 474], [1800, 560], [1650, 668], [1430, 668], [1262, 560]);
  // Five tools, each of its own kind, on the turret.
  const tool = (angle, make) => { b.save(); b.translate(1536, 520); b.rotate(angle); make(); b.restore(); };
  const drill = (w, long) => { slab(-w * 1.5, 100, w * 3, 110, 8, dark([-w * 1.5, 0], [w * 1.5, 0], "#060606", "#5a5a5a")); slab(-w * 1.15, 208, w * 2.3, 46, 4, dark([-w, 0], [w, 0], "#111", "#666")); shape("#0a0a0a", [-w / 2, 250], [w / 2, 250], [w / 2, long], [0, long + w * .5], [-w / 2, long]); b.strokeStyle = "#6a6a6a"; b.lineWidth = 3; for (let y = 262; y < long - 8; y += w * .8) { b.beginPath(); b.moveTo(-w / 2, y + w * .7); b.quadraticCurveTo(0, y + w * .45, w / 2, y); b.stroke(); } };
  tool(-1.22, () => drill(34, 420)); tool(-.62, () => { slab(-62, 90, 124, 190, 10, dark([-62, 0], [62, 0], "#070707", "#4b4b4b")); for (let i = 0; i < 6; i++) slab(-70, 118 + i * 24, 140, 9, 3, "#1b1b1b"); slab(-30, 278, 60, 84, 4, "#0a0a0a"); slab(-46, 356, 92, 30, 3, dark([-46, 0], [46, 0], "#111", "#777")); });
  tool(0, () => drill(46, 492)); tool(.66, () => { slab(-74, 80, 148, 130, 16, dark([-74, 0], [74, 0], "#060606", "#5c5c5c")); shape("#090909", [-52, 206], [52, 206], [34, 330], [-34, 330]); slab(-16, 326, 32, 96, 3, "#0d0d0d"); }); tool(1.25, () => drill(28, 380));
  // The bell under them, held by a clamp, and a long arm from the left with its cable.
  b.fillStyle = dark([1230, 0], [1850, 0]); b.beginPath(); b.moveTo(1466, 1034); b.lineTo(1606, 1034); b.bezierCurveTo(1616, 1130, 1700, 1210, 1820, 1330); b.lineTo(1252, 1330); b.bezierCurveTo(1372, 1210, 1456, 1130, 1466, 1034); b.fill(); b.strokeStyle = "#444"; b.lineWidth = 4; for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; b.beginPath(); b.moveTo(1536 + k * 62, 1040); b.quadraticCurveTo(1536 + k * 90, 1180, 1536 + k * 270, 1330); b.stroke(); }
  shape(dark([0, 700], [0, 1010], "#060606", "#2a2a2a"), [-20, 902], [520, 800], [1010, 742], [1090, 760], [1110, 850], [1040, 900], [560, 990], [-20, 1130]); slab(1000, 700, 150, 230, 26, dark([1000, 0], [1150, 0], "#060606", "#444")); slab(1138, 770, 210, 44, 8, "#0b0b0b"); slab(1138, 838, 250, 38, 8, "#0b0b0b"); for (const x of [180, 420, 660, 900]) { b.fillStyle = "#2c2c2c"; b.beginPath(); b.arc(x, 1010 - x * .19, 13, 0, 7); b.fill(); }
  b.strokeStyle = "#0a0a0a"; b.lineWidth = 22; b.beginPath(); b.moveTo(-20, 560); b.bezierCurveTo(300, 420, 520, 900, 760, 800); b.stroke(); b.lineWidth = 9; b.beginPath(); b.moveTo(-20, 470); b.bezierCurveTo(420, 380, 700, 640, 1040, 720); b.stroke();
  // Curls of metal that the drill has thrown up.
  b.strokeStyle = "#111"; for (let i = 0; i < 26; i++) { const x = 1536 + (chance(i) - .5) * 300, y = 1026 - 110 * chance(i + 50) ** 2, r = 7 + 17 * chance(i + 90); b.lineWidth = 3 + 3 * chance(i + 7); b.beginPath(); b.arc(x, y, r, chance(i + 3) * 6, chance(i + 3) * 6 + 4.2); b.stroke(); }
}

const of = (id) => document.getElementById(id), shot = of("shot"), next = of("next"), word = of("word"), take = stage.shader(shot, SHOT), other = stage.shader(next, SHOT), print = stage.shader(of("film"), CAMERA), pen = word.getContext("2d");
pen.font = FACE; pen.letterSpacing = "-6px"; const wide = pen.measureText(WORD).width - 6;

const LEAN = .665, ROCKET = [-.335, -.055], THERE = { still: 2, kind: 0, lean: .476, tilt: .25, unit: .0125, into: 0, spark: 0 };
stage.draw((time) => {
  const frame = Math.floor(time * stage.fps + .01), f = time * FPS, name = CUTS.findLast(([at]) => frame >= at)[1], since = f - CUTS.findLast(([at]) => frame >= at)[0], into = clamp((f - TURNS) / (HITS - TURNS + 1.5)), rock = (n) => 2 * chance(n) - 1;
  const base = { t: time, frame, plans, bench, tilt: .42, roll: .5 + time * .16, lean: LEAN, into: 0, spark: 0, kind: 0, unit: 1, at_: [0, 0] };
  let see = null, blur = 1.2, bright = 1, ghost = 0, crush = 0;
  if (name === "fuse") { see = { ...base, still: 0, spark: clamp(since / 6) }; blur = mix(5, 9, since / 6); }
  if (name === "launch") {                                     // out of focus, found, and then nearer and nearer
    const p = since / 35, k = clamp(since / 7), near = mix(.150, .268, p ** 1.25), q = 1 - (1 - k) ** 2; see = { ...base, still: 1, unit: near, at_: [mix(-.36, -.44, p) + .012 * rock(frame), mix(-.36, -.42, p) + .010 * rock(frame + 70)] };
    blur = mix(17, 1.5, q); bright = mix(1.05, 1.25, p); crush = frame < NEGATIVE + 1 ? 1 : 0; ghost = .8 * soft((p - .55) / .35);
  }
  if (name === "bench") { see = { ...base, still: 3, unit: 1.32 + .004 * since, at_: [.105, .055 + .0045 * since] }; blur = 2.4; }
  if (name === "wheel") { see = { ...base, still: 4, kind: 1, unit: .60 + .004 * since }; blur = 1.4; }
  if (name === "dark") { see = { ...base, still: 5, kind: 2, unit: .84 + .005 * since, spark: .2 + since * .045 }; blur = mix(1.2, 5, clamp((since - 4) / 3)); ghost = .32; bright = 1.1; }
  if (name === "again" || name === "world" && into < 1) {
    const s = f - 62, p = s / 35, k = clamp(s / 13); see = { ...base, still: 1, roll: 1.1 + time * .16, unit: mix(.30, .40, p), into, at_: [mix(-.38, -.30, p) + .014 * rock(frame) * (1 - into), mix(-.46, -.52, p) + .012 * rock(frame + 70) * (1 - into)] };
    blur = mix(21, 1.6, soft(k)) + 13 * soft((s - 24) / 9); bright = mix(1.2, 1.5, p); 
  }
  // Once the word is there, the camera is still and only the rocket goes on.
  const on = Math.max(0, f - HITS), go = [ROCKET[0] + .00052 * on, ROCKET[1] + .00027 * on], world = { ...base, ...THERE, at_: go, roll: 1.1 + time * .3 };
  if (name === "world" && into >= 1) { see = world; blur = mix(5, 1.1, clamp((f - HITS - 1) / 9)); }
  if (name === "world" && into < 1) blur = 9;
  take(see); if (into > 0 && into < 1) other(world);

  // The word comes from far in front of the picture and ends as a label.
  pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, 1920, 1080); let words = 0;
  if (f >= HITS) stage.says(WORD, () => {
    const k = clamp((f - HITS) / (LANDS - HITS)), size = .64 * Math.exp(Math.log(21) * (1 - k) ** 2.4), x = 960 + go[0] * 540 + 78, y = 540 - go[1] * 540 - 10; words = mix(8, .7, k);
    pen.font = FACE; pen.letterSpacing = "-6px"; pen.fillStyle = "#fff"; pen.setTransform(size, 0, 0, size, mix(x, 960 - wide * size * .52, (1 - k) ** 1.5), mix(y, 1250, (1 - k) ** 2)); pen.fillText(WORD, 0, 0);
  });
  print({ shot, next, word, plans, t: time, frame, mixed_: into > 0 && into < 1 ? soft(into * 1.5) : 0, soft: blur, crush, negative: frame === NEGATIVE ? 1 : 0, ghost, bright, words, weave: [1.6 * rock(frame + 300), 1.2 * rock(frame + 400)] });
});
