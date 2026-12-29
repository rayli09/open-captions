// A maze seen from above. Four squares by four; the way in winds to the middle, always turning right,
// and the camera turns with it, so the words are upright for whoever is walking.
const C = document.getElementById("maze"), X = C.getContext("2d"), S = 1200, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k;
const rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
await document.fonts.load("100px Hedge");
const WAY = [[3, 0], [3, 1], [3, 2], [3, 3], [2, 3], [1, 3], [0, 3], [0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [1, 1]], TURN = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 4, 4, 5, 6];
const cos = (r) => Math.round(Math.cos(r * Math.PI / 2)), sin = (r) => Math.round(Math.sin(r * Math.PI / 2));

// Leaves: one tile for each kind of hedge, made once.
function leaves(tones, bloom) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.fillStyle = tones[0]; g.fillRect(0, 0, 256, 256);
  const put = (n, seed, size, pal, round) => { for (let i = 0; i < n; i++) { const x = rnd(i + seed) * 256, y = rnd(i * 3 + seed + 9) * 256, a = rnd(i * 7 + seed) * 6.28, r = size * (.7 + rnd(i + seed * 2) * .6); g.fillStyle = pal[Math.floor(rnd(i * 5 + seed) * pal.length)]; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { if (x + dx < -20 || x + dx > 276 || y + dy < -20 || y + dy > 276) continue; g.beginPath(); g.ellipse(x + dx, y + dy, r, round ? r : r * .5, a, 0, 6.3); g.fill(); } } };
  put(900, 1, 8, tones); if (bloom) { put(520, 77, 13, bloom, true); put(520, 77, 4.5, ["#ffe08a"], true); } return X.createPattern(c, "repeat"); }
const LEAF = leaves(["#3f8f3a", "#4fa544", "#378234", "#62b84f", "#2f7430"]), SIDE = leaves(["#1f5427", "#26612c", "#1a4822"]), WALL = leaves(["#2f6f33", "#377d39", "#29632e", "#418a3f"]), ROSE = leaves(["#3f8f3a", "#4fa544", "#378234"], ["#ee2f55", "#d81e48", "#ff5c7c", "#f2386a"]), SOD = leaves(["#a9bd74", "#b3c67e", "#9fb46b"]);
const gravel = (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#ead9b4"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { g.fillStyle = ["#dcc798", "#f6e9cb", "#d2ba88", "#efe0be"][i % 4]; g.fillRect(rnd(i) * 510, rnd(i + 7000) * 510, 2 + rnd(i * 2) * 4, 2 + rnd(i * 3) * 3); } return X.createPattern(c, "repeat"); })();

// Lay the words out, and give each its time.
let next = 0; const heard = stage.words;
function layout(text, wide, tall, most, gap) {
  let flower = false; const rows = text.split(" / ").map((r) => r.split(" ").map((w) => { if (w.startsWith("[")) flower = true; const o = { s: w.replace(/[[\]]/g, ""), flower, ...heard[Math.min(next++, heard.length - 1)] }; if (w.endsWith("]")) flower = false; return o; }));
  X.font = "100px Hedge"; for (const r of rows) { r.w = X.measureText(r.map((w) => w.s).join(" ")).width; r.size = Math.min(most, wide / r.w * 100); }
  const sum = rows.reduce((a, r) => a + r.size * .8, 0), k = Math.min(1, (tall - gap * (rows.length - 1)) / sum); let y = -(sum * k + gap * (rows.length - 1)) / 2;
  for (const r of rows) { r.size *= k; y += r.size * .8; r.y = y; let x = -r.w * r.size / 200; X.font = `${r.size}px Hedge`; for (const w of r) { w.size = r.size; w.x = x; w.y = y; w.w = X.measureText(w.s).width; x += X.measureText(w.s + " ").width; } y += gap; }
  const words = rows.flat(); return { words, start: words[0].start, end: words.at(-1).end };
}
const cells = SQUARES.map((s, i) => ({ ...layout(s, 1000, 1010, 330, 74), at: [(WAY[i][0] - 1.5) * S, (WAY[i][1] - 1.5) * S], r: TURN[i] }));
const out = OUTSIDE.map(([side, s]) => ({ ...layout(s, 4500, 1250, 900, 150), at: [0, side === "above" ? -3330 : 3330], r: 0, side }));
if (next !== heard.length) console.warn(`the story has ${next} words, the talk ${heard.length}`);
out.forEach((o) => { const after = out.find((p) => p.start > o.start && p.side === o.side); o.gone = after ? after.start - .22 : 1e9; });
const place = (c, x, y) => [c.at[0] + x * cos(c.r) - y * sin(c.r), c.at[1] + x * sin(c.r) + y * cos(c.r)];

// The way the party walks: under each word as it is said.
const path = []; cells.forEach((c) => c.words.forEach((w, i) => { const p = c.words[i - 1]; if (p && p.y !== w.y) path.push([mix(p.end, w.start, .4), place(c, w.x - 30, p.y + 38)]); path.push([w.start, place(c, w.x + 20, w.y + 38)], [Math.max(w.end - .02, w.start + .05), place(c, w.x + w.w, w.y + 38)]); }));
path.unshift([-1.5, place(cells[0], 0, -900)]); path.sort((a, b) => a[0] - b[0]);
const walk = (t) => { let i = path.findIndex((p) => p[0] > t); if (i < 0) return path.at(-1)[1]; if (i === 0) return path[0][1]; const [a, p] = path[i - 1], [b, q] = path[i], k = clamp((t - a) / Math.max(.01, b - a)); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
const HATS = [["#fbf0c9", "#d6293e"], ["#fbf0c9", "#22458c"], ["#f7c6d0", "#c23a63"], ["#fbf0c9", "#2d7d58"], ["#cfe0ff", "#4b66b8"], ["#fbf0c9", "#7b3fa0"], ["#fff", "#e08a1e"], ["#fbf0c9", "#111"], ["#ffd9a0", "#b5541c"], ["#fbf0c9", "#d6293e"], ["#d9f0c9", "#3f7d34"], ["#fbf0c9", "#22458c"], ["#f7c6d0", "#7b3fa0"], ["#fbf0c9", "#c23a63"]];
function hat(x, y, r, [straw, band], shade = 0) { X.fillStyle = "#3b2a1640"; X.beginPath(); X.ellipse(x + r * .5, y + r * .6, r, r * .9, 0, 0, 6.3); X.fill(); X.fillStyle = straw; X.beginPath(); X.arc(x, y, r, 0, 6.3); X.fill(); X.lineWidth = r * .08; X.strokeStyle = "#b8975a"; X.stroke(); X.beginPath(); X.arc(x, y, r * .8, 0, 6.3); X.stroke(); X.fillStyle = band; X.beginPath(); X.arc(x, y, r * .6, 0, 6.3); X.fill(); X.fillStyle = straw; X.beginPath(); X.arc(x - r * .06, y - r * .08, r * .5, 0, 6.3); X.fill(); }

const deep = (ctx, r, h) => [Math.sin(r) * h, Math.cos(r) * h];   // which way is "down the screen" once the world has turned
/** A hedge in the shape of a word. `up` 0 is a bed of turf, 1 is grown. */
function word(w, up, turn, tall = 1) {
  const h = 34 * tall * w.size / 200, d = deep(X, turn, 1); X.font = `${w.size}px Hedge`; X.lineJoin = "round";
  if (up <= .02) { X.globalAlpha = .55; X.fillStyle = SOD; X.fillText(w.s, w.x, w.y); X.globalAlpha = 1; return; }
  const H = h * up, step = Math.max(3, h / 9); X.fillStyle = "#4a34183a"; X.fillText(w.s, w.x + d[0] * H * 1.2 + d[1] * H * .8, w.y + d[1] * H * 1.2 - d[0] * H * .8);
  X.fillStyle = SIDE; for (let z = 0; z < H; z += step) X.fillText(w.s, w.x - d[0] * z + d[0] * H * .4, w.y - d[1] * z + d[1] * H * .4);
  X.save(); X.translate(-d[0] * H * .6, -d[1] * H * .6); X.fillStyle = w.flower ? ROSE : LEAF; X.fillText(w.s, w.x, w.y); X.lineWidth = w.size * .018; X.strokeStyle = w.flower ? "#ffb3c688" : "#8fd46c88"; X.globalAlpha = .8; X.strokeText(w.s, w.x, w.y); X.globalAlpha = 1; X.restore();
}
function bar(x, y, w, h, turn) { const d = deep(X, turn, 1), H = 46; X.fillStyle = "#4a34183a"; X.fillRect(x + d[0] * H * 1.2 + d[1] * 30, y + d[1] * H * 1.2 - d[0] * 30, w, h); X.fillStyle = SIDE; for (let z = 0; z < H; z += 6) X.fillRect(x - d[0] * (z - H * .4), y - d[1] * (z - H * .4), w, h); X.fillStyle = WALL; X.fillRect(x - d[0] * H * .6, y - d[1] * H * .6, w, h); X.strokeStyle = "#7fc46288"; X.lineWidth = 5; X.strokeRect(x - d[0] * H * .6, y - d[1] * H * .6, w, h); }
// Walls stand wherever two squares side by side are not one step apart on the way.
const walls = []; const step = (a, b) => { const i = WAY.findIndex((w) => w + "" === a + ""), j = WAY.findIndex((w) => w + "" === b + ""); return i >= 0 && j >= 0 && Math.abs(i - j) === 1; };
for (let i = 0; i <= 4; i++) for (let j = 0; j < 4; j++) { if (!step([i - 1, j], [i, j])) walls.push([(i - 2) * S - 28, (j - 2) * S - 28, 56, S + 56]); if (!step([j, i - 1], [j, i]) && !(i === 0 && j === 3)) walls.push([(j - 2) * S - 28, (i - 2) * S - 28, S + 56, 56]); }
walls.push([S - 28, -2 * S - 28, 260, 56], [2 * S - 232, -2 * S - 28, 260, 56]);
function bun(c, x, y, half) { const [a, b] = place(c, x, y); X.save(); X.translate(a, b); X.rotate(c.r * Math.PI / 2 - .3); X.fillStyle = "#4a34184d"; X.beginPath(); X.ellipse(8, 12, 62, 46, 0, 0, 6.3); X.fill(); X.fillStyle = "#b8692a"; X.beginPath(); X.arc(0, 0, 58, Math.PI, 0); X.quadraticCurveTo(30, 14, 0, 6); X.quadraticCurveTo(-28, 16, -58, 0); X.fill(); X.fillStyle = "#e2a052"; X.beginPath(); X.arc(0, -4, 46, Math.PI, 0); X.fill(); X.fillStyle = "#3a1c10"; for (const [p, q] of [[-26, -18], [-4, -34], [20, -22], [4, -14], [34, -8]]) { X.beginPath(); X.ellipse(p, q, 6, 4, p, 0, 6.3); X.fill(); } X.restore(); }

const BACK = out[0].start - .75;
function camera(t) {
  let i = cells.findLastIndex((c) => t >= c.start - .32); i = Math.max(0, i); const c = cells[i], p = cells[Math.max(0, i - 1)], k = ease((t - c.start + .32) / .62), line = (q) => { const w = q.words.findLast((w) => t >= w.start - .1) ?? q.words[0]; return (w.y - w.size * .3) * .32; };
  const a = place(p, 0, line(p)), b = place(c, 0, line(c)); let x = mix(a[0], b[0], k), y = mix(a[1], b[1], k), r = mix(p.r, c.r, k) * Math.PI / 2, z = .895 - (p.r !== c.r ? Math.sin(k * Math.PI) * .16 : 0);
  if (i === 15) { const u = clamp((t - cells[15].start) / (BACK - cells[15].start)); z += u * .03; }
  const o = ease((t - BACK) / 1.5); return { x: mix(x, 0, o), y: mix(y, 0, o), r: mix(r, Math.PI * 2, o), z: Math.exp(mix(Math.log(z), Math.log(.2135), o)), o };
}
// The keeper: in at the gate, and then anywhere but the middle.
const KEEP = [[0, 3.5 * S / S - .0, -2.9], [.9, 3, -2.2]], IN = out[4].start, tour = [[1.5, -2.5], [1.5, -1.6], [1.9, -.4], [1.2, .5], [1.7, 1.6], [.6, 1.8], [-.6, 1.2], [-1.6, 1.7], [-1.2, .6], [-1.8, -.3], [-1.3, -1.2], [-1.8, -1.8], [-.4, -1.3], [.4, -1.8], [.8, -1.2], [.2, -1.7], [-.9, -1.6], [-1.6, -.9], [-1.2, .2], [-1.8, 1], [-1.4, 1.8], [-.2, 1.3], [.9, 1.8], [1.8, 1.2], [1.3, .2], [1.8, -.8], [1.2, -1.5]].map(([x, y]) => [x * S, y * S]);
const keeper = (t) => { const u = clamp((t - IN) / (stage.duration - IN)) ** .85 * (tour.length - 1.01), i = Math.floor(u), k = ease(u - i); return [mix(tour[i][0], tour[i + 1][0], k), mix(tour[i][1], tour[i + 1][1], k)]; };

stage.draw((t) => {
  const v = camera(t), cosr = Math.cos(v.r), sinr = Math.sin(v.r); X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = "#ead9b4"; X.fillRect(0, 0, 1080, 1920);
  X.translate(540, mix(930, 960, v.o)); X.scale(v.z, v.z); X.rotate(-v.r); X.translate(-v.x, -v.y);
  X.fillStyle = gravel; X.fillRect(-6500, -6500, 13000, 13000); if (v.o > 0) { X.fillStyle = SOD; X.beginPath(); X.rect(-6500, -6500, 13000, 13000); X.rect(-2 * S - 200, 2 * S + 200, 4 * S + 400, -4 * S - 400); X.fill("evenodd"); X.fillStyle = gravel; X.fillRect(1.15 * S, -4 * S, .7 * S, 2 * S); }
  const near = (x, y) => v.o > .01 || Math.hypot(x - v.x, y - v.y) < 2300, turn = v.r;
  bun(cells[2], 420, -560); bun(cells[12], 430, 560);
  // The middle: a round bed with a seat for nobody.
  const party = (n, from) => { for (let i = n - 1; i >= 0; i--) { const s = t - i * .17, [x, y] = walk(Math.min(s, BACK)), k = Math.floor(i / 2) + 1, j = i ? 13 : 0; const a = i * 2.4, still = clamp((t - BACK) / .8) * (i ? 60 + 34 * Math.sqrt(i) : 0); hat(x + Math.cos(a) * (j + still) + Math.sin(t * 9 + i) * 3, y + Math.sin(a) * (j + still) + Math.cos(t * 9 + i * 2) * 4, 27 * (1 + v.o * 1.6), HATS[i % HATS.length]); } };
  walls.filter(([x, y, w, h]) => near(clamp(v.x, x, x + w), clamp(v.y, y, y + h))).sort((a, b) => (a[0] * sinr + a[1] * cosr) - (b[0] * sinr + b[1] * cosr)).forEach((w) => bar(...w, turn));
  for (const c of cells) { if (!near(...c.at)) continue; X.save(); X.translate(...c.at); X.rotate(c.r * Math.PI / 2); for (const w of c.words) { const u = clamp((t - w.start + .1) / .2), up = u < 1 ? u * (1 + Math.sin(u * Math.PI) * .5) : 1; word(w, up, turn - c.r * Math.PI / 2, 1 + v.o * .3); } X.restore(); }
  const met = cells[6].words[3].start, n = t < met ? 2 : 2 + Math.min(12, Math.floor((t - met) * 5)); party(n);
  if (v.o > .5) for (const c of out) { if (t > c.gone + .2 || t < c.start - .1) continue; X.save(); X.translate(...c.at); const low = clamp((c.gone + .2 - t) / .2); for (const w of c.words) { const u = clamp((t - w.start + .1) / .18) * low; if (u > 0) word(w, u, turn, 1); } X.restore(); }
  if (t > out[2].start) { X.lineCap = "round"; if (t > IN) { X.beginPath(); for (let s = IN; s <= t; s += .04) { const p = keeper(s); s === IN ? X.moveTo(...p) : X.lineTo(...p); } X.strokeStyle = "#1d3fa8"; X.lineWidth = 26; X.setLineDash([2, 58]); X.stroke(); X.setLineDash([]); } const [x, y] = keeper(t), hop = t < IN ? Math.abs(Math.sin(t * 7)) * 40 : 0; hat(x, y - hop, 120, ["#1d3fa8", "#0f2466"]); X.fillStyle = "#ffd23f"; X.beginPath(); X.arc(x, y - hop - 10, 30, 0, 6.3); X.fill(); }
});
