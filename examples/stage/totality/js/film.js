const W = 1920, H = 1080, TAU = Math.PI * 2, FACE = "Seravek";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the day
// Three places for one camera that looks straight down: the page, the garden, the task. It only begins to move once it is dark.
const GARDEN = 4.6, TASK = 8.4, LAST = 10.8, DARK = 14.2, STAYS = 17.4, HENS = 20.6;
// Minutes until 14:06 at each second of the film. The first contact is 79 minutes before.
const CLOCK = [[0, 80], [1, 78], [GARDEN, 60], [GARDEN, 47], [TASK, 24], [TASK, 17.5], [LAST, 9.5], [LAST, 7.6], [DARK, 0], [DARK + 6.2, -3], [40, -13]];
const line = (list, t) => { let k = 0; while (k < list.length - 2 && t >= list[k + 1][0]) k++; const [a, x] = list[k], [b, y] = list[k + 1]; return b === a ? y : mix(x, y, clamp((t - a) / (b - a))); };
const before = (t) => t >= LAST && t < DARK ? 7.6 * ((DARK - t) / (DARK - LAST)) ** 2.1 : line(CLOCK, t), hour = (t) => { const m = 846 - Math.ceil(before(t) - 1e-6); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; };

// ---------------------------------------------------------------- the sun and the moon, in radii of the sun
const MOON = 1.045, COMES = -35 * Math.PI / 180;            // its size, and where it comes from: the lower right, as after noon in the north
const apart = (t) => { const m = before(t); return m > 0 ? MOON - 1 + m / 79 * 2 : (MOON - 1) * (1 - ease((t - DARK) / 2.4)); };   // and there it stops
const limb = (mu, u) => 1 - u * (1 - mu), DARKER = [.52, .62, .76];   // the rim of the sun is darker, in blue most of all
const N = 288, GOLD = .6180339887;
// The uncovered part of the sun as N small suns: row by row across the way of the moon, so a thin crescent is as well filled as a whole disc.
function sun(d) {
  const lit = (v) => { const s = Math.sqrt(Math.max(0, 1 - v * v)); return Math.min(s, d - Math.sqrt(MOON * MOON - v * v)) + s; };
  const points = new Float32Array(N * 3), sum = [0, 0, 0]; let area = 0, top = 1;
  if (d < 2 && lit(.9999) <= 0) { if (lit(0) <= 0) return { points, light: [0, 0, 0], wide: .01 }; let a = 0, b = 1; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; lit(c) > 0 ? a = c : b = c; } top = a; }
  for (let i = 0; i < N; i++) {
    const v = mix(-top, top, (i + .5) / N), s = Math.sqrt(1 - v * v), wide = Math.max(0, lit(v)), u = -s + wide * ((i * GOLD + .5) % 1), mu = Math.sqrt(Math.max(0, 1 - u * u - v * v)), w = wide * 2 * top / N;
    for (let k = 0; k < 3; k++) sum[k] += w * limb(mu, DARKER[k]) / (Math.PI * (1 - DARKER[k] / 3)); area += w;
    const x = u * Math.cos(COMES) - v * Math.sin(COMES), y = u * Math.sin(COMES) + v * Math.cos(COMES);   // right and up, as one sees it in the sky
    points.set([x, y, w * limb(mu, DARKER[1]) / (Math.PI * (1 - DARKER[1] / 3))], i * 3);
  }
  return { points, light: sum, wide: Math.max(Math.sqrt(area / N), 2 * top / N) };
}
// An eye opens as the light goes, but not all the way: a tenth of the sun still looks like day, a thousandth does not.
const LAG = .2, EYE = .70, NIGHT = 2e-5, opened = (light) => (light + NIGHT) ** -EYE, WIDEST = opened(0);

// ---------------------------------------------------------------- the page: one drawing, two sets of colours
const DAY = { page: "#fbfcfa", ink: "#070c09", grey: "#25312a", hair: "#aeb9b0", bed: "#e4ebdc", lawn: "#cddfbd", mown: "#c0d6ad", leaf: "#2f7a3c", leaf2: "#4f9a45", leaf3: "#8abf5f", stem: "#1f5a30", bloom: "#ffcb3d", heart: "#d98a10", white: "#ffffff", hen: ["#b0522b", "#ffffff", "#8c3d22", "#2a2a28", "#c47a3e"], comb: "#d92d20", beak: "#e8a020", roof: "#7c8a84", roof2: "#68766f", sun: "#ffbf0f", done: "#070c09", tick: "#ffffff", slug: "#7a5a3c", rim: "#ffffff" };
// These shine by themselves. They are there all day; one cannot see them for the light.
const LIT = { page: "#000000", ink: "#eef1e8", grey: "#93a8a6", hair: "#25404a", bed: "#04131a", lawn: "#061a1c", mown: "#04161a", leaf: "#16483f", leaf2: "#1f6150", leaf3: "#3d8a6c", stem: "#0c2c2b", bloom: "#fff0a0", heart: "#d6b23a", white: "#dfe8e2", hen: ["#6d4a3a", "#c9d3cf", "#583c33", "#33434a", "#7d6148"], comb: "#a8483e", beak: "#a58440", roof: "#1c3640", roof2: "#132830", sun: "#e9b52a", done: "#02080b", tick: "#dfe8e2", slug: "#8fa39a", rim: "#8fa6a8" };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: false });
const day = sheet(W, H), lit = sheet(W, H);
const SUN = { x: 214, y: 549, r: 84 }, EDGE = 360;

// Words go onto both sheets at once, when the second one is drawn, so that `check` meets each of them once.
const say = (c, text, x, y, size, colour, weight = 400, align = "left") => { if (c === DAY) stage.says(text, () => { for (const [g, set] of [[lit, LIT], [day, DAY]]) { g.font = `${weight} ${size}px ${FACE}`; g.textAlign = align; g.fillStyle = set[colour]; g.fillText(text, x, y); } }); };
const ball = (g, x, y, r, colour) => { g.fillStyle = colour; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const tick = (g, x, y, r, colour) => { g.strokeStyle = colour; g.lineWidth = 3.4; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(x - r * .42, y + r * .04); g.lineTo(x - r * .1, y + r * .36); g.lineTo(x + r * .44, y - r * .32); g.stroke(); };

// A task: open tasks are still in the sun, done ones have the moon in front.
function task(g, c, y, time, text, covered) {
  const x = SUN.x, r = 21, cy = y - 13;
  ball(g, x, cy, r, c.sun);
  if (covered > 0) { g.save(); g.beginPath(); g.arc(x, cy, r + (covered >= 1 ? 0 : -.0), 0, TAU); g.clip(); const d = (1 - covered) * 2.1 * r; ball(g, x + d * Math.cos(COMES), cy - d * Math.sin(COMES), r * 1.06, c.done); g.restore(); }
  if (covered >= 1) { if (c === LIT) { g.strokeStyle = c.rim; g.lineWidth = 2; g.beginPath(); g.arc(x, cy, r - 1, 0, TAU); g.stroke(); } tick(g, x, cy, r, c.tick); }
  say(c, time, EDGE, y, 42, "grey"); say(c, text, EDGE + 128, y, 42, covered >= 1 ? "grey" : "ink");
}

// Plants seen from above. A lettuce is five rings of leaves, each leaf a little crooked.
function lettuce(g, c, x, y, r, seed, eaten = 0) {
  const any = dice(seed * 977 + 13), rings = [[12, 1, c.leaf], [10, .84, c.leaf2], [8, .64, c.leaf], [7, .46, c.leaf2], [5, .28, c.leaf3]];
  g.save(); g.translate(x, y); g.rotate(any() * TAU);
  rings.forEach(([n, far, colour], k) => { for (let i = 0; i < n; i++) {
    const a = (i + (k % 2) / 2) / n * TAU + (any() - .5) * .16, l = r * far * (.92 + any() * .14), w = l * .36, gone = any() < eaten; if (gone && k < 3) continue;
    g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .3, -w * 1.1, l * .78, -w * 1.25, l * .97, -w * .3); g.quadraticCurveTo(l * 1.03, 0, l * .97, w * .3); g.bezierCurveTo(l * .78, w * 1.25, l * .3, w * 1.1, 0, 0);
    g.fillStyle = colour; g.fill(); g.strokeStyle = k === 4 ? c.leaf2 : c.stem; g.lineWidth = .9; g.stroke(); g.strokeStyle = k > 2 ? c.leaf : c.leaf3; g.lineWidth = .8; g.beginPath(); g.moveTo(l * .2, 0); g.lineTo(l * .84, 0); g.stroke(); g.restore();
  } });
  g.restore();
}
// Runner beans on crossed canes, tied along the middle.
function beans(g, c, x, y, w, h) {
  const any = dice(4243), n = 11;
  for (let i = 0; i < n; i++) { const at = x + 34 + i * (w - 68) / (n - 1); g.strokeStyle = c.heart; g.globalAlpha = .75; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(at - 9, y + 16); g.lineTo(at + 9, y + h - 16); g.moveTo(at + 9, y + 16); g.lineTo(at - 9, y + h - 16); g.stroke(); g.globalAlpha = 1; }
  g.strokeStyle = c.heart; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 18, y + h / 2); g.lineTo(x + w - 18, y + h / 2); g.stroke();
  for (let i = 0; i < 150; i++) {
    const k = i % n, side = any() < .5 ? -1 : 1, up = any() ** .8, at = x + 34 + k * (w - 68) / (n - 1) + (any() - .5) * 34, yy = y + h / 2 + side * up * (h / 2 - 20), r = 8 + any() * 6, a = any() * TAU;
    g.save(); g.translate(at, yy); g.rotate(a); for (let j = -1; j < 2; j++) { g.save(); g.rotate(j * 1.7); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .3, -r * .62, r * .9, -r * .5, r * 1.25, 0); g.bezierCurveTo(r * .9, r * .5, r * .3, r * .62, 0, 0); g.fillStyle = [c.leaf, c.leaf2, c.leaf][(i + j + 3) % 3]; g.fill(); g.strokeStyle = c.stem; g.lineWidth = .7; g.stroke(); g.restore(); } g.restore();
    if (i % 9 === 4) { ball(g, at + 5, yy, 4.2, c.comb); ball(g, at + 9, yy + 4, 3.2, c.comb); }
  }
}
// Evening primrose: shut by day, open in the dark, one after another.
function primrose(g, c, x, y, w, h, t) {
  const any = dice(911);
  for (let i = 0; i < 40; i++) { const px = x + 32 + any() * (w - 64), py = y + 24 + any() * (h - 48), a = any() * TAU, l = 20 + any() * 12; g.save(); g.translate(px, py); g.rotate(a); for (let j = 0; j < 5; j++) { g.rotate(TAU / 5); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -5.5, l, 0); g.quadraticCurveTo(l * .5, 5.5, 0, 0); g.fillStyle = j % 2 ? c.leaf : c.leaf2; g.fill(); } g.restore(); }
  for (let i = 0; i < 15; i++) {
    const px = x + 34 + i * (w - 68) / 14 + (any() - .5) * 14, py = y + h * (i % 2 ? .3 : .7) + (any() - .5) * 14, open = soft((t - DARK - .7 - i * .13 - any() * .9) / 1.7), r = mix(6.5, 20, open);
    g.save(); g.translate(px, py); g.rotate(any() * TAU + (1 - open) * 1.4);
    for (let j = 0; j < 4; j++) { g.rotate(TAU / 4); const w2 = r * mix(.28, .74, open); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .3, -w2, r * .95, -w2 * 1.05, r, -w2 * .18); g.lineTo(r * .9, 0); g.lineTo(r, w2 * .18); g.bezierCurveTo(r * .95, w2 * 1.05, r * .3, w2, 0, 0); g.fillStyle = c.bloom; g.fill(); g.strokeStyle = c.heart; g.lineWidth = .8; g.stroke(); }
    ball(g, 0, 0, 2.2 + open * 1.6, c.heart); g.restore();
  }
}

// Clover in the lawn. By day nobody looks; in the dark seven of them stand as the Plough does (from right ascension and declination).
const PLOUGH = [[165.9, 61.75], [165.5, 56.38], [178.5, 53.69], [183.9, 57.03], [193.5, 55.96], [201, 54.93], [206.9, 49.31]].map(([a, d]) => { const r = 90 - d, w = -(a - 184) * Math.PI / 180; return [214 + 7.6 * r * Math.sin(w), 356 - 7.6 * r * Math.cos(w)]; });
const CLOVER = [...PLOUGH, [32, 24], [64, 150], [118, 128], [186, 152], [300, 134], [338, 40], [372, 146], [446, 22], [508, 150]];

// Five hens. Each has places and times; it walks, stops and pecks. As the light goes they go home, the last one later than the rest.
const COOP = { x: 1706, y: 704 }, DOOR = [1664, 706];
const WAY = [
  [[0, 1320, 660], [2, 1350, 672], [3.4, 1350, 672], [4.6, 1390, 690], [5.4, 1420, 700], [6.6, 1420, 700], [7.6, 1470, 690], [8.4, 1500, 690], [10.8, 1528, 706], [12.9, 1655, 706], [13.3, 1712, 706]],
  [[0, 1440, 742], [1.5, 1440, 742], [3, 1400, 750], [4.6, 1330, 745], [6, 1365, 752], [7.1, 1365, 752], [8.4, 1410, 744], [10.8, 1464, 712], [13.6, 1655, 706], [14.0, 1712, 706]],
  [[0, 1540, 660], [2.2, 1515, 668], [4.6, 1560, 668], [5.6, 1560, 668], [6.9, 1600, 690], [8.4, 1590, 700], [10.8, 1594, 706], [12.1, 1655, 706], [12.5, 1712, 706]],
  [[0, 1600, 752], [3, 1570, 745], [4.6, 1490, 752], [5.3, 1520, 748], [7.3, 1520, 748], [8.4, 1545, 742], [10.8, 1396, 716], [14.6, 1655, 706], [15.0, 1712, 706]],
  [[0, 1292, 730], [2.6, 1286, 742], [4.6, 1300, 672], [6.2, 1322, 668], [8.4, 1322, 700], [10.8, 1310, 738], [12.4, 1318, 744], [15.2, 1318, 744], [16.0, 1350, 736], [16.9, 1352, 734], [19.7, 1655, 706], [20.1, 1712, 706]],
];
function hen(g, c, k, t) {
  const way = WAY[k]; let i = 0; while (i < way.length - 2 && t >= way[i + 1][0]) i++; const [a, x, y] = way[i], [b, u, v] = way[i + 1], p = ramp(t, a, b), walks = Math.hypot(u - x, v - y) > 6;
  if (t >= way.at(-1)[0]) return; let j = i; while (j > 0 && Math.hypot(way[j + 1][1] - way[j][1], way[j + 1][2] - way[j][2]) <= 6) j--;
  const from = Math.atan2(way[j + 1][2] - way[j][2], way[j + 1][1] - way[j][1]); let e = i; if (walks && i > 0) { let q = i - 1; while (q > 0 && Math.hypot(way[q + 1][1] - way[q][1], way[q + 1][2] - way[q][2]) <= 6) q--; e = q; }
  const was = Math.atan2(way[e + 1][2] - way[e][2], way[e + 1][1] - way[e][1]); let turn = from - was; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
  const steps = (t - a) * 3.1 + k * .37, bob = walks ? Math.sin(steps * TAU) : 0, wag = walks ? Math.sin(steps * Math.PI) * .07 : 0, peck = walks ? 0 : Math.max(0, Math.sin((t * 1.5 + k * .3) * TAU)) ** 3 * (Math.sin(t * 1.9 + k * 2) > -.5 ? 1 : 0);
  const body = c.hen[k];
  g.save(); g.translate(mix(x, u, p), mix(y, v, p)); g.rotate(was + turn * soft((t - a) / .45) + wag);
  if (c === DAY) { g.fillStyle = "rgba(20,40,20,.20)"; g.beginPath(); g.ellipse(-1, 4, 21, 13, 0, 0, TAU); g.fill(); }
  g.fillStyle = c.beak; g.lineWidth = 2; g.strokeStyle = c.beak; for (const s of [-1, 1]) { const f = walks ? Math.sin(steps * Math.PI + (s > 0 ? 0 : Math.PI)) * 7 : 0; g.beginPath(); g.moveTo(f, s * 6); g.lineTo(f + 6, s * 6); g.stroke(); }
  g.fillStyle = body; g.strokeStyle = c === DAY ? "rgba(20,29,24,.55)" : "rgba(150,175,175,.5)"; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(-14, -6); g.lineTo(-27, -7.5); g.lineTo(-24, -3); g.lineTo(-29, 0); g.lineTo(-24, 3); g.lineTo(-27, 7.5); g.lineTo(-14, 6); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(15, 0); g.bezierCurveTo(14, -10, 2, -13, -6, -11); g.bezierCurveTo(-15, -9, -19, -4, -19, 0); g.bezierCurveTo(-19, 4, -15, 9, -6, 11); g.bezierCurveTo(2, 13, 14, 10, 15, 0); g.fill(); g.stroke();
  g.save(); g.lineWidth = .6; g.globalAlpha *= .6; for (let row = 0; row < 6; row++) for (let j = -2; j <= 2; j++) { const fx = 7 - row * 3.6, fy = (j + (row % 2) / 2) * 3.7; if (Math.hypot((fx + 3) / 14, fy / 9.5) > .86) continue; g.beginPath(); g.arc(fx, fy, 1.9, Math.PI * .55, Math.PI * 1.45); g.stroke(); } g.restore();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(5, s * 8.5); g.quadraticCurveTo(-6, s * 3.2, -16, s * 4.5); g.stroke(); }
  const nod = 15 + bob * 2 + peck * 5; g.fillStyle = c.beak; g.beginPath(); g.moveTo(nod + 5, -2); g.lineTo(nod + 11, 0); g.lineTo(nod + 5, 2); g.fill(); g.fillStyle = body; g.beginPath(); g.ellipse(nod, 0, 6.4, 5.4, 0, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = c.comb; g.beginPath(); g.ellipse(nod + .5, 0, 5, 1.7, 0, 0, TAU); g.fill(); g.restore();
}
const ramps = (g, c) => { g.fillStyle = c.roof2; for (let i = 0; i < 4; i++) g.fillRect(COOP.x - 74 + i * 8, COOP.y - 9, 5, 22); };
function coop(g, c, t) {
  const { x, y } = COOP; g.fillStyle = c.roof; g.fillRect(x - 42, y - 56, 84, 56); g.fillStyle = c.roof2; g.fillRect(x - 42, y, 84, 56);
  g.strokeStyle = c.hair; g.lineWidth = 1; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(x - 42 + i * 12, y - 56); g.lineTo(x - 42 + i * 12, y + 56); g.stroke(); } g.strokeStyle = c === DAY ? c.white : c.grey; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 44, y); g.lineTo(x + 44, y); g.stroke();
  const shut = soft((t - HENS + .45) / .3); g.fillStyle = c === DAY ? c.ink : c.grey; if (shut > 0) g.fillRect(x - 47, y - 12, 4, 28 * shut);
}
function slug(g, c, t) {
  const p = ramp(t, DARK + .8, DARK + 11), x = mix(1812, 1762, p), y = 470 + Math.sin(p * 5) * 5, l = 1 + .12 * Math.sin(t * 4); if (p <= 0) return;
  g.save(); g.translate(x, y); g.rotate(-.15); g.scale(1.3 * l, 1.3 / l); g.fillStyle = c.slug; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(-12, -6, 0, -5.5); g.quadraticCurveTo(14, -4, 19, 0); g.quadraticCurveTo(14, 4, 0, 5.5); g.quadraticCurveTo(-12, 6, -15, 0); g.fill(); g.strokeStyle = c.slug; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-14, -2); g.lineTo(-22, -6); g.moveTo(-14, 2); g.lineTo(-22, 6); g.stroke(); g.restore();
}

const POINTER = [[0, 1010, 292], [.9, 1010, 292], [2.2, 236, 566], [2.9, 236, 566], [3.9, 300, 690], [40, 300, 690]], CLICK = 2.4;
function pointer(g, c, t) {
  let i = 0; while (i < POINTER.length - 2 && t >= POINTER[i + 1][0]) i++; const [a, x, y] = POINTER[i], [b, u, v] = POINTER[i + 1], p = soft((t - a) / (b - a)), bow = Math.sin(p * Math.PI) * (x === u ? 0 : -34);
  g.save(); g.translate(mix(x, u, p) + bow * .4, mix(y, v, p) + bow); const s = 1.9 * (1 - .1 * Math.max(0, 1 - Math.abs(t - CLICK) / .09)); g.scale(s, s);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 17.2); g.lineTo(4, 13.6); g.lineTo(6.5, 19.6); g.lineTo(9.3, 18.4); g.lineTo(6.8, 12.6); g.lineTo(12, 12.2); g.closePath(); g.lineJoin = "round"; g.lineWidth = 2.6; g.strokeStyle = c === DAY ? c.white : "#000"; g.stroke(); g.fillStyle = c === DAY ? "#0b110e" : c.ink; g.fill(); g.restore();
}

// The camera: where it looks and how near. Straight down, still, until it is dark.
const camera = (t) => t < GARDEN ? { x: 960, y: 540, z: 1 } : t < TASK ? { x: 1500, y: 664, z: 2.5 } : t < LAST ? { x: 610, y: 592, z: 1.86 } : (() => { const p = ease((t - DARK - .4) / 13); return { x: 960, y: mix(540, 553, p), z: 1 + .07 * p }; })();

function page(g, c, t, eye) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = c.page; g.fillRect(0, 0, W, H); g.setTransform(eye.z, 0, 0, eye.z, 960 - eye.x * eye.z, 540 - eye.y * eye.z); g.textBaseline = "alphabetic";
  say(c, "Half Hardy", 130, 122, 50, "ink", 700); say(c, `${temperature(t)}°`, 1600, 122, 42, "grey", 400, "right"); say(c, hour(t), 1790, 122, 50, "ink", 500, "right");
  task(g, c, 246, "07:30", "Water the beans", 1); task(g, c, 318, "11:00", "Thank the worms", 1);
  const stays = t >= STAYS, big = stays ? ["Half Hardy", "stays dark,", "if you like."] : ["Today at 14:06", "it gets dark", "in here."];
  big.forEach((s, i) => say(c, s, EDGE - 5, 478 + i * 116, 116, "ink", 500));
  const small = stays ? "The moon has agreed." : t >= CLICK && t < GARDEN ? "Not before 14:06." : t >= TASK ? "No need to look up. It is all on the page." : ""; if (small && !(stays && t < STAYS + 1.1)) say(c, small, EDGE, 784, 42, "grey");
  const gone = clamp((t - HENS) / .7); task(g, c, 906, gone >= 1 ? "14:09" : "20:45", gone >= 1 ? "The hens put themselves to bed" : "Put the hens to bed", gone); task(g, c, 978, "21:15", "Slugs. Be firm", 0);
  // the garden
  const X = 1250, L = 540, name = (s, y, x = X) => say(c, s, x, y, 34, "grey");
  g.fillStyle = c.bed; g.fillRect(X, 196, L, 124); g.fillRect(X, 386, 350, 164); g.fillRect(X + 366, 386, L - 366, 164); g.fillRect(X, 854, L, 88); g.fillStyle = c.lawn; g.fillRect(X, 616, L, 172);
  beans(g, c, X, 196, L, 124); name("Runner beans", 358);
  for (let i = 0; i < 8; i++) lettuce(g, c, X + 47 + (i % 4) * 85.4, 430 + Math.floor(i / 4) * 77, 38, i + 3); name("Lettuce", 588);
  for (let i = 0; i < 4; i++) lettuce(g, c, X + 366 + 47 + (i % 2) * 80, 430 + Math.floor(i / 2) * 77, 36, i + 31, [.45, .8, .72, .3][i]); name("Slugs", 588, X + 366);
  for (let i = 0; i < 9; i += 2) { g.fillStyle = c.mown; g.fillRect(X + i * 60, 616, 60, 172); }
  const any = dice(77); g.lineCap = "round"; for (let i = 0; i < 210; i++) { const x = X + 10 + any() * (L - 20), y = 626 + any() * 154, k = .45 + any() * .7, lean = (any() - .5) * 3; g.strokeStyle = any() < .5 ? c.leaf3 : c.leaf2; g.globalAlpha = .35 + any() * .5; g.lineWidth = 1.1; g.beginPath(); for (const b of [-1, 0, 1].slice(0, 2 + (i % 2))) { g.moveTo(x + b * 1.6 * k, y); g.quadraticCurveTo(x + b * 2 * k, y - 4 * k, x + b * 4.5 * k + lean, y - (b ? 6 : 8) * k); } g.stroke(); } g.globalAlpha = 1;
  CLOVER.forEach(([px, py], i) => { g.save(); g.translate(X + px, 616 + py); g.scale(...Array(2).fill(i < 7 ? 1.5 : c === DAY ? 1 : .6)); for (let j = 0; j < 7; j++) { g.rotate(TAU / 7); g.fillStyle = c.white; g.beginPath(); g.ellipse(2.4, 0, 1.9, .9, 0, 0, TAU); g.fill(); } ball(g, 0, 0, 1.1, c.bloom); g.restore(); });
  ramps(g, c);
  for (let k = 0; k < 5; k++) hen(g, c, k, t); coop(g, c, t); name("Hens", 826); say(c, `${WAY.filter((w) => t < w.at(-1)[0]).length} out`, X + L, 826, 34, "grey", 400, "right"); primrose(g, c, X, 854, L, 88, t); name("Evening primrose", 980); slug(g, c, t);
  pointer(g, c, t);
}
// It gets colder, and coldest a little after the light has gone.
const temperature = (t) => Math.round(line([[0, 24], [GARDEN, 24], [TASK, 22], [LAST, 20], [DARK, 18], [DARK + 5, 17], [40, 17]], t));

// ---------------------------------------------------------------- the tree: gaps at two heights, and one twig near the page
// A gap throws a picture of the sun as large as it is high up: FAR and NEAR are the radii of these pictures, in pixels of the page.
const FAR = 60, NEAR = 41, TWIG = 8, TREE = [2048, 1280];
const gap = (g, any, x, y, r) => { const n = 3 + Math.floor(any() * 3), a = any() * TAU, flat = .55 + any() * .45, lean = any() * TAU; g.save(); g.translate(x, y); g.rotate(lean); g.scale(1, flat); g.beginPath(); for (let i = 0; i <= n; i++) { const b = a + i / n * TAU, q = r * (i === n ? 1 : 1), c = b - TAU / n / 2; const px = Math.cos(b) * q, py = Math.sin(b) * q; i ? g.quadraticCurveTo(Math.cos(c) * r * .55, Math.sin(c) * r * .55, px, py) : g.moveTo(px, py); } g.fill(); g.restore(); };
function canopy(seed, many, small, large, openings) {
  const any = dice(seed), g = sheet(...TREE), at = []; g.fillStyle = "#000"; g.fillRect(0, 0, ...TREE); g.fillStyle = "#fff";
  for (let i = 0, tries = 0; i < many && tries < 9000; tries++) { const x = any() * TREE[0], y = any() * TREE[1], thick = .5 + .5 * Math.sin(x * .0047 + seed) * Math.cos(y * .0061 + seed * 2); if (any() > .15 + thick) continue; if (at.some(([u, v]) => Math.hypot(u - x, v - y) < 44)) continue; at.push([x, y]); gap(g, any, x, y, mix(small, large, any() ** 1.6)); i++; }
  for (const [x, y, r, n, size = 1] of openings) for (let i = 0; i < n; i++) { const a = any() * TAU, q = Math.sqrt(any()) * r; gap(g, any, x + Math.cos(a) * q * 1.5, y + Math.sin(a) * q, (18 + any() * 24) * size); }
  return g.canvas;
}
function twig() {
  const g = sheet(...TREE), any = dice(5); g.fillStyle = "#fff"; g.fillRect(0, 0, ...TREE); g.fillStyle = g.strokeStyle = "#000";
  const leaf = (x, y, a, l) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * .22, -l * .34, l * .7, -l * .3, l, 0); g.bezierCurveTo(l * .7, l * .3, l * .22, l * .34, 0, 0); g.fill(); g.restore(); };
  const branch = (x, y, a, n, l) => { for (let i = 0; i < n; i++) { const u = x + Math.cos(a) * 46, v = y + Math.sin(a) * 46; g.lineWidth = 7 * (1 - i / n) + 2; g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke(); leaf(u, v, a + (i % 2 ? 1 : -1) * (.8 + any() * .3), l * (.75 + any() * .4)); x = u; y = v; a += (any() - .5) * .3; } leaf(x, y, a, l); };
  branch(2010, 60, 2.7, 9, 118); branch(1900, -10, 2.2, 6, 104); branch(40, 1270, -.9, 6, 110); branch(1240, 60, 2.4, 5, 96); return g.canvas;
}

// ---------------------------------------------------------------- the shaders
const glass = document.getElementById("film"), gl = glass.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("needs WebGL 2 with float targets"); gl.getExtension("OES_texture_float_linear");
function program(code) {
  const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es\nout vec2 at; uniform float up; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, mix(p.y, 1. - p.y, up)); gl_Position = vec4(p * 2. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, HEAD + code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); const seen = {}; return (target, set) => {
    gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, target?.frame ?? null); gl.viewport(0, 0, target?.w ?? W, target?.h ?? H); let unit = 0;
    for (const [name, v] of Object.entries({ ...set, up: target ? 0 : 1 })) { const u = seen[name] ??= gl.getUniformLocation(p, name); if (u === null) continue; if (v.tex) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v.tex); gl.uniform1i(u, unit++); } else if (typeof v === "number") gl.uniform1f(u, v); else if (v.length > 4) gl.uniform3fv(u, v); else gl[`uniform${v.length}f`](u, ...v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
function texture(picture, { mips = false, wrap = gl.CLAMP_TO_EDGE, inside = gl.RGBA8, form = gl.RGBA } = {}) { const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); if (picture) gl.texImage2D(gl.TEXTURE_2D, 0, inside, form, gl.UNSIGNED_BYTE, picture); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return { tex }; }
function target(w, h, inside, levels = 1) { const tex = gl.createTexture(), frame = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, levels, inside, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return { tex, frame, w, h }; }

// How much of the sun each point of the page sees: from every small sun a ray through the leaves. The crescents come by themselves,
// and so do the shadows that are sharp one way only. A ray from the upper rim lands lower: that is why the pictures stand on their heads.
const DAPPLE = program(`uniform sampler2D far, near, twig; uniform vec3 suns[${N}], eye; uniform float wide, t, wind;
  float through(sampler2D tree, vec2 p, float r, vec2 s, float lod) { return textureLod(tree, (p - r * s + vec2(64., 100.)) / vec2(${TREE}), lod).r; }
  vec2 sway(vec2 p, float k) { return wind * vec2(sin(p.x * .0031 + t * 1.13 + k) + .5 * sin(p.y * .011 + t * 2.3 + k * 2.), .7 * sin(p.y * .0043 + t * .91 + k * 3.) + .4 * sin(p.x * .013 + t * 1.9)); }
  void main() {
    vec2 p = (at * SIZE - SIZE / 2.) / eye.z + eye.xy, a = p + sway(p, 0.) * 7., b = p + sway(p, 2.) * 10., c = p + sway(p, 4.) * 15.; float sum = 0.;
    vec2 shake = (vec2(hash(at * SIZE), hash(at * SIZE + 57.)) - .5) * wide * .6;
    float la = log2(max(1., ${FAR}. * wide * 1.1)), lb = log2(max(1., ${NEAR}. * wide * 1.1)), lc = log2(max(1., ${TWIG}. * wide * 1.5));
    for (int i = 0; i < ${N}; i++) { vec3 s = suns[i]; s.xy += shake; float x = through(far, a, ${FAR}., s.xy, la), y = through(near, b, ${NEAR}., s.xy, lb); sum += s.z * (x + y - x * y) * through(twig, c, ${TWIG}., s.xy, lc); }
    colour = vec4(sum, 0, 0, 1);
  }`);
// Light on paint, plus what shines by itself. Nothing is turned round: the letters are there all day, as the stars are.
const SHOW = program(`uniform sampler2D day, lit, dapple; uniform vec3 eye, disc, light, moon; uniform float open, dark, seen, press;
  vec3 corona(vec2 q, float r) {   // after Baumbach (1937): how the light of the corona falls off; streamers and plumes are drawn on top
    vec2 u = q / r; float side = dot(u, vec2(.94, .34)), long_ = .56 + .95 * pow(abs(side), 2.5) * (.45 + noise(u * 2.6 + 9.)) + .30 * noise(u * 5. + 3.);
    float fine = .80 + .40 * noise(u * 26. + r * .5) * noise(u * 9. + 2.) * 1.8, e = 1. + (r - 1.) / long_;
    float i = .0532 * pow(e, -2.5) + 1.425 * pow(e, -7.) + 2.565 * pow(e, -17.);
    return vec3(1., .985, .95) * pow(i / 4.04, .74) * mix(1., fine, clamp((r - 1.) * 5., 0., 1.));
  }
  void main() {
    vec2 px = at * SIZE, p = (px - SIZE / 2.) / eye.z + eye.xy; vec3 paint = linear(texture(day, at).rgb), own = linear(texture(lit, at).rgb); float full = light.g;
    vec3 sky = vec3(.555, .690, .545) * full, sun = 34. * texture(dapple, at).r * vec3(1., .965, .88) * light / max(full, 1e-9);
    float small = smoothstep(.80, .95, paint.r) * smoothstep(.016, .007, paint.b);   // the open tasks are little suns, not paint
    vec3 c = paint * (sky + sun) * open; float drained = smoothstep(.75, .12, full * open); c = mix(c, vec3(dot(c, vec3(.2126, .7152, .0722))) * vec3(.955, 1.0, 1.035), drained * .82); c *= mix(vec3(1), vec3(.80, .99, 1.17), smoothstep(.40, .06, full * open)); c = mix(c, vec3(1.12, .66, .02), small * (1. - dark));
    // In the dark: deep blue above, and all round, low down, the day that the others still have.
    float edge = min(min(p.x, 1920. - p.x), min(p.y, 1080. - p.y) * .92); vec3 dusk = vec3(.0036, .0105, .0205) + vec3(.007, .024, .034) * exp(-max(edge, 0.) / 170.) + (.6 + .8 * noise(p * .005)) * vec3(.034, .030, .016) * exp(-max(edge, 0.) / 36.);
    c += (paint * .93 + .07) * dusk * dark * seen; c += own * dark * mix(.6, 1., seen);
    // The task of the day: the sun as it stands in the sky.
    vec2 q = (p - disc.xy) / (disc.z * press) * vec2(1., -1.); float r = length(q), px1 = 1. / (disc.z * eye.z);
    float inside = smoothstep(px1, -px1, r - 1.), bump = .004 * (noise(vec2(atan(q.y - moon.y, q.x - moon.x) * 16., 1.)) - .5), clear = smoothstep(-px1, px1, length(q - moon.xy) - moon.z - bump);
    float strong = pow(open, .52); vec3 face = mix(vec3(1., .58, .02), vec3(1., .86, .62), smoothstep(1.5, 9., strong)) * (1. - .6 * (1. - sqrt(max(0., 1. - r * r)))) * strong * 1.12;
    vec3 disk = mix(paint * 0. + vec3(.010, .014, .012) * (sky.g * open + .02) + vec3(.0012, .0035, .0055) * dark, face, clear * step(1e-7, full)); c = mix(c, disk, inside);
    if (dark > 0. && r > .98) { float s = max(r, 1.); vec3 ring = corona(q, s) * 1.35; float flame = pow(noise(q / r * 4.5 + 4.), 6.) * 3.; ring += vec3(1., .10, .09) * flame * exp(-(s - 1.) / .018) * 1.6; c += ring * (1. - inside) * dark * seen * step(full, 1e-4); }
    vec2 last = q + moon.xy / max(length(moon.xy), 1e-4); c += vec3(1., .94, .82) * full * open * smoothstep(.012, .001, full) * 60. / pow(1. + dot(last, last) / .0016, 1.25);   // the last bead of sun
    colour = vec4(c, 1);
  }`);
const SMALL = program(`uniform sampler2D from; void main() { vec3 c = vec3(0); for (int i = 0; i < 4; i++) c += min(texture(from, at + (vec2(i & 1, i >> 1) - .5) * 2. / SIZE).rgb, 14.); c *= .25; float l = max(max(c.r, c.g), c.b); colour = vec4(c * smoothstep(.35, 1.6, l), 1); }`);
const LAST_ = program(`uniform sampler2D from, glow; uniform float seed, bloom;
  vec3 wide(float l) { vec2 s = exp2(l) / vec2(480., 270.) * .6; vec3 c = textureLod(glow, at, l).rgb * 2.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .3; c += textureLod(glow, at + vec2(cos(a), sin(a)) * s * 1.3, l).rgb; } return c / 10.; }
  void main() {
    vec3 c = texture(from, at).rgb + bloom * (wide(1.) * .035 + wide(2.) * .035 + wide(3.) * .03 + wide(4.) * .025 + wide(5.) * .02);
    c = c / pow(1. + pow(c, vec3(2.6)), vec3(1. / 2.6)); c = mix(c * 12.92, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
    colour = vec4(c + (hash(at * SIZE + seed * 17.) + hash(at * SIZE + seed * 17. + 91.) - 1.) * 1.6 / 255., 1);
  }`);

const far = texture(canopy(31, 135, 7, 16, [[2010, 70, 150, 12], [60, 1190, 130, 9], [1080, 130, 60, 9, .5]]), { mips: true, wrap: gl.REPEAT, inside: gl.R8, form: gl.RED }), near = texture(canopy(87, 150, 5, 11, []), { mips: true, wrap: gl.REPEAT, inside: gl.R8, form: gl.RED }), bough = texture(twig(), { mips: true, wrap: gl.REPEAT, inside: gl.R8, form: gl.RED });
const dapple = target(W, H, gl.R16F), whole = target(W, H, gl.RGBA16F), glow = target(480, 270, gl.RGBA16F, 8), one = texture(), two = texture();
const put = (tex, g) => { gl.bindTexture(gl.TEXTURE_2D, tex.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, g.canvas); };

stage.draw(async (t) => {
  await Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 40px ${FACE}`)));
  const eye = camera(t), d = apart(t), s = t >= DARK ? sun(0) : sun(d), open = opened(t >= DARK + LAG ? 0 : sun(apart(Math.min(t - LAG, DARK))).light[1]), press = 1 - .06 * Math.max(0, 1 - Math.abs(t - CLICK) / .12);
  page(lit, LIT, t, eye); page(day, DAY, t, eye); put(one, day); put(two, lit); const at = [eye.x, eye.y, eye.z];
  DAPPLE(dapple, { far, near, twig: bough, suns: s.points, eye: at, wide: s.wide, t, wind: mix(1, .25, soft((t - 6) / 8)) });
  SHOW(whole, { day: one, lit: two, dapple, eye: at, disc: [SUN.x, SUN.y, SUN.r], light: s.light, moon: [d * Math.cos(COMES), d * Math.sin(COMES), MOON], open, dark: open / WIDEST, seen: t < DARK ? .3 : 1 - .7 * Math.exp(-(t - DARK) / .7), press });
  SMALL(glow, { from: whole }); gl.bindTexture(gl.TEXTURE_2D, glow.tex); gl.generateMipmap(gl.TEXTURE_2D);
  LAST_(null, { from: whole, glow, seed: Math.floor(t * stage.fps + .01) % 97, bloom: mix(.28, 1, open / WIDEST) }); gl.finish();
  const dot = new Uint8Array(4); gl.readPixels(960, 20, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !(dot[0] + dot[1] + dot[2])) throw new Error("lost the graphics card");
});
