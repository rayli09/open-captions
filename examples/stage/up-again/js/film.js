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

// The bench: a turret of tools comes down on a bell of the engine. The lamp is behind, so all of it is dark, but no metal is black: every rod has a pale edge
// on either side and a duller one down its middle. Far things are drawn first, and out of focus.
const [bench, b] = sheet(2304, 1296, "#f1f1f1");
{
  const back = b.createRadialGradient(1500, 700, 100, 1300, 700, 1500); back.addColorStop(0, "#fafafa"); back.addColorStop(.6, "#ececec"); back.addColorStop(1, "#bdbdbd"); b.fillStyle = back; b.fillRect(0, 0, 2304, 1296);
  const grey = (v) => `rgb(${v},${v},${v})`, rod = (x0, x1, dark = 26, light = 84) => { const g = b.createLinearGradient(x0, 0, x1, 0); [[0, light + 50], [.05, dark + 14], [.22, dark], [.40, dark + 34], [.47, light], [.55, dark + 26], [.78, dark - 8], [.94, dark + 20], [1, light + 70]].forEach(([at, v]) => g.addColorStop(at, grey(v))); return g; };
  const slab = (x, y, w, h, r, fill) => { b.fillStyle = fill; b.beginPath(); b.roundRect(x, y, w, h, r); b.fill(); }, shape = (fill, ...p) => { b.fillStyle = fill; b.beginPath(); p.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.closePath(); b.fill(); }, blurred = (px, make) => { b.save(); b.filter = `blur(${px}px)`; make(); b.restore(); };
  // Something large behind, and the column of the machine.
  blurred(26, () => { slab(1960, -40, 420, 1400, 20, "#7c7c7c"); slab(1880, 300, 130, 90, 10, "#8d8d8d"); b.strokeStyle = "#8a8a8a"; b.lineWidth = 30; b.beginPath(); b.moveTo(40, -20); b.bezierCurveTo(260, 260, 900, 190, 1000, -30); b.stroke(); });
  // The arm from the left, nearer than the tools.
  const arm = () => { const g = b.createLinearGradient(300, 760, 340, 1080); [[0, 150], [.04, 58], [.3, 34], [.55, 52], [.8, 22], [.97, 30], [1, 110]].forEach(([at, v]) => g.addColorStop(at, grey(v))); shape(g, [-20, 902], [520, 800], [1010, 742], [1090, 760], [1110, 850], [1040, 900], [560, 990], [-20, 1130]); b.strokeStyle = "#0c0c0c"; b.lineWidth = 5; for (const x of [250, 560, 860]) { b.beginPath(); b.moveTo(x, 868 - x * .13); b.lineTo(x + 18, 1062 - x * .17); b.stroke(); } for (const x of [150, 210, 480, 620, 790, 930]) { b.fillStyle = "#5e5e5e"; b.beginPath(); b.arc(x, 1000 - x * .19, 11, 0, 7); b.fill(); b.fillStyle = "#0e0e0e"; b.beginPath(); b.arc(x + 2, 1002 - x * .19, 6, 0, 7); b.fill(); } };
  blurred(7, () => { b.strokeStyle = "#1b1b1b"; b.lineWidth = 24; b.beginPath(); b.moveTo(-20, 560); b.bezierCurveTo(300, 420, 520, 900, 760, 800); b.stroke(); b.lineWidth = 10; b.beginPath(); b.moveTo(-20, 470); b.bezierCurveTo(420, 380, 700, 640, 1040, 720); b.stroke(); });
  blurred(5, arm); blurred(2.5, () => { const g = b.createLinearGradient(0, 700, 0, 930); [[0, 160], [.06, 52], [.5, 34], [.9, 24], [1, 80]].forEach(([at, v]) => g.addColorStop(at, grey(v))); slab(1000, 700, 150, 230, 26, g); slab(1138, 770, 210, 44, 8, g); slab(1138, 838, 250, 38, 8, g); });
  // The head: enamel, with a plate, screws, a joint and wear.
  const head = b.createLinearGradient(1190, 0, 1850, 0); [[0, 190], [.03, 66], [.14, 38], [.36, 56], [.44, 74], [.56, 44], [.82, 26], [.97, 36], [1, 170]].forEach(([at, v]) => head.addColorStop(at, grey(v))); b.fillStyle = head; b.beginPath(); b.moveTo(1190, -20); b.lineTo(1850, -20); b.lineTo(1850, 210); b.bezierCurveTo(1850, 370, 1760, 440, 1640, 452); b.lineTo(1400, 452); b.bezierCurveTo(1270, 440, 1190, 370, 1190, 200); b.fill();
  b.strokeStyle = "#101010"; b.lineWidth = 5; b.beginPath(); b.moveTo(1192, 236); b.bezierCurveTo(1400, 262, 1640, 262, 1848, 236); b.stroke(); b.strokeStyle = "#7a7a7a"; b.lineWidth = 2; b.beginPath(); b.moveTo(1194, 242); b.bezierCurveTo(1400, 268, 1640, 268, 1846, 242); b.stroke();
  slab(1392, 292, 250, 96, 6, "#8b8b8b"); slab(1398, 298, 238, 84, 4, "#4c4c4c"); b.fillStyle = "#b4b4b4"; b.font = '700 30px "Courier New"'; b.fillText("TYPE 11-B", 1420, 336); b.font = '20px "Courier New"'; b.fillText("No. 0474  1:5", 1424, 366); for (const [x, y] of [[1386, 286], [1650, 286], [1386, 394], [1650, 394], [1240, 180], [1800, 180]]) { b.fillStyle = "#9a9a9a"; b.beginPath(); b.arc(x, y, 9, 0, 7); b.fill(); b.strokeStyle = "#161616"; b.lineWidth = 3; b.beginPath(); b.moveTo(x - 6, y - 4); b.lineTo(x + 6, y + 4); b.stroke(); }
  // Its collar, with a scale cut into it.
  slab(1366, 440, 338, 40, 6, rod(1366, 1704, 40, 150)); for (let i = 0; i < 46; i++) { const a = (i / 45 - .5) * 2.8, x = 1535 + 166 * Math.sin(a); b.strokeStyle = `rgba(225,225,225,${.75 * Math.cos(a)})`; b.lineWidth = 2.4 * Math.cos(a) + .4; b.beginPath(); b.moveTo(x, 446); b.lineTo(x, i % 5 ? 460 : 474); b.stroke(); }
  // Five tools, each of its own kind; those at the sides point away from us and are soft.
  const tool = (angle, make, px = 0) => { b.save(); if (px) b.filter = `blur(${px}px)`; b.translate(1536, 520); b.rotate(angle); make(); b.restore(); };
  const knurl = (x, y, w, h) => { b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip(); for (let i = -h; i < w + h; i += 8) { b.lineWidth = 2; b.strokeStyle = "rgba(6,6,6,.75)"; b.beginPath(); b.moveTo(x + i, y); b.lineTo(x + i + h * .8, y + h); b.stroke(); b.strokeStyle = "rgba(170,170,170,.22)"; b.beginPath(); b.moveTo(x + i + 3, y + h); b.lineTo(x + i + h * .8 + 3, y); b.stroke(); } b.restore(); };
  const drill = (w, long) => { slab(-w * 1.5, 100, w * 3, 110, 8, rod(-w * 1.5, w * 1.5, 30, 120)); knurl(-w * 1.5, 128, w * 3, 56); slab(-w * 1.15, 208, w * 2.3, 46, 4, rod(-w * 1.15, w * 1.15, 44, 170)); b.fillStyle = rod(-w / 2, w / 2, 44, 180); b.beginPath(); b.moveTo(-w / 2, 250); b.lineTo(w / 2, 250); b.lineTo(w / 2, long); b.lineTo(0, long + w * .5); b.lineTo(-w / 2, long); b.fill();
    b.save(); b.clip(); for (let y = 240; y < long + w; y += w * .95) { b.lineWidth = w * .34; b.strokeStyle = "#0d0d0d"; b.beginPath(); b.moveTo(-w * .6, y + w * .8); b.bezierCurveTo(-w * .2, y + w * .72, w * .2, y + w * .1, w * .6, y); b.stroke(); b.lineWidth = w * .07; b.strokeStyle = "#c9c9c9"; b.beginPath(); b.moveTo(-w * .6, y + w * 1.02); b.bezierCurveTo(-w * .2, y + w * .94, w * .2, y + w * .32, w * .6, y + w * .22); b.stroke(); } b.restore(); };
  tool(-1.22, () => drill(34, 420), 5); tool(1.25, () => drill(28, 380), 5);
  tool(-.62, () => { slab(-62, 90, 124, 190, 10, rod(-62, 62, 28, 112)); for (let i = 0; i < 6; i++) slab(-70, 118 + i * 24, 140, 10, 3, rod(-70, 70, 40, 150)); slab(-30, 278, 60, 84, 4, rod(-30, 30, 30, 130)); slab(-46, 356, 92, 30, 3, rod(-46, 46, 48, 180)); }, 2.2); tool(.66, () => { slab(-74, 80, 148, 130, 16, rod(-74, 74, 26, 112)); knurl(-74, 110, 148, 60); b.fillStyle = rod(-52, 52, 34, 140); b.beginPath(); b.moveTo(-52, 206); b.lineTo(52, 206); b.lineTo(34, 330); b.lineTo(-34, 330); b.fill(); slab(-16, 326, 32, 96, 3, rod(-16, 16, 40, 170)); }, 2.2);
  const drum = b.createLinearGradient(1250, 0, 1800, 0); [[0, 150], [.04, 40], [.3, 30], [.42, 70], [.52, 38], [.8, 18], [.96, 30], [1, 130]].forEach(([at, v]) => drum.addColorStop(at, grey(v))); shape(drum, [1300, 480], [1770, 480], [1800, 560], [1650, 668], [1430, 668], [1262, 560]); b.strokeStyle = "rgba(170,170,170,.35)"; b.lineWidth = 2.5; b.beginPath(); b.moveTo(1264, 562); b.lineTo(1798, 562); b.stroke(); for (const x of [1340, 1470, 1600, 1720]) { b.fillStyle = "#0b0b0b"; b.beginPath(); b.arc(x, 522, 13, 0, 7); b.fill(); b.strokeStyle = "#777"; b.lineWidth = 2; b.beginPath(); b.arc(x, 522, 13, .4, 2.6); b.stroke(); }
  tool(0, () => drill(46, 492));
  // The bell under them: a wall of brazed tubes. Curls of metal on its rim, and one long one.
  b.fillStyle = "#1c1c1c"; b.beginPath(); b.moveTo(1466, 1034); b.lineTo(1606, 1034); b.bezierCurveTo(1616, 1130, 1700, 1210, 1820, 1330); b.lineTo(1252, 1330); b.bezierCurveTo(1372, 1210, 1456, 1130, 1466, 1034); b.fill(); for (let i = -15; i <= 15; i++) { const k = Math.sin(i / 15 * 1.5), v = Math.round(34 + 70 * Math.exp(-((k + .25) ** 2) * 9) + 120 * Math.abs(k) ** 14); for (const [o, w, c] of [[0, 4.4, v], [.012, 1.6, Math.min(230, v * 2)]]) { b.strokeStyle = grey(c); b.lineWidth = w; b.beginPath(); b.moveTo(1536 + (k + o) * 67, 1040); b.bezierCurveTo(1536 + (k + o) * 78, 1130, 1536 + (k + o) * 160, 1210, 1536 + (k + o) * 278, 1330); b.stroke(); } } slab(1456, 1024, 160, 16, 5, rod(1456, 1616, 50, 190));
  for (let i = 0; i < 30; i++) { const x = 1536 + (chance(i) - .5) * 250, y = 1020 - 70 * chance(i + 50) ** 2.4, r = 4 + 12 * chance(i + 90) ** 2, a = chance(i + 3) * 6, turns = 2.4 + 5 * chance(i + 61); for (const [w, c, o] of [[3.4, "#1a1a1a", 0], [1.2, "#8e8e8e", .9]]) { b.strokeStyle = c; b.lineWidth = w; b.beginPath(); for (let k = 0; k <= 30; k++) { const q = a + turns * k / 30; b.lineTo(x + r * (1 - k / 70) * Math.cos(q) + k * .32 * Math.cos(a) + o, y + r * .62 * (1 - k / 70) * Math.sin(q) + k * .2 * Math.sin(a) + o); } b.stroke(); } }
  // Years of hands and oil: the dark parts are never one dark.
  b.save(); b.globalCompositeOperation = "multiply"; for (let i = 0; i < 240; i++) { const x = 2304 * chance(i + 300), y = 1296 * chance(i + 600), r = 20 + 120 * chance(i + 900) ** 2, g = b.createRadialGradient(x, y, 0, x, y, r), v = Math.round(255 - 26 * chance(i + 1200)); g.addColorStop(0, grey(v)); g.addColorStop(1, "#fff"); b.fillStyle = g; b.fillRect(x - r, y - r, 2 * r, 2 * r); } b.restore();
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
    blur = mix(17, 1.5, q); bright = mix(1.05, 1.25, p); crush = frame < NEGATIVE + 1 ? 1 : 0; ghost = .55 * soft((p - .55) / .35);
  }
  if (name === "bench") { see = { ...base, still: 3, unit: 1.32 + .004 * since, at_: [.105, .055 + .0045 * since] }; blur = 2; }
  if (name === "wheel") { see = { ...base, still: 4, kind: 1, unit: .60 + .004 * since }; blur = 1.4; }
  if (name === "dark") { see = { ...base, still: 5, kind: 2, unit: .84 + .005 * since, spark: .2 + since * .045 }; blur = mix(1.2, 5, clamp((since - 4) / 3)); ghost = .14; bright = 1.1; }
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
