// ---------------------------------------------------------------- when everything happens, in seconds

const T = { asks: 2.75, screen: 16.5, click: 20.25, ui: 22.1, name: 25, ping: 27.6, end: 31 };
const WORD = "DARKMODE";
// One heap for every letter, and each heap begins with its letter.
const HEAPS = [
  { at: 4, until: 6.5, kind: "dice", n: 88, r: 46, hop: 90 },
  { at: 6.5, until: 8.5, kind: "acorns", n: 82, r: 50, hop: 60 },
  { at: 8.5, until: 10, kind: "raspberries", n: 92, r: 47, hop: 70 },
  { at: 10, until: 11.5, kind: "keys", r: 100, hop: 40 },
  { at: 11.5, until: 12.5, kind: "marbles", n: 92, r: 39, hop: 0 },
  { at: 12.5, until: 13.5, kind: "oats", n: 60, r: 45, hop: 0 },
  { at: 13.5, until: 14.5, kind: "daisies", n: 74, r: 62, hop: 0 },
  { at: 14.5, until: T.screen, kind: "eyes", n: 62, r: 46, hop: 30 },
];
// Each heap sorts itself sooner than the one before: how long it waits, how long one thing travels, how far apart they set off.
const PACE = (h) => { const L = h.until - h.at; return L > 2.2 ? { wait: .5, long: .9, spread: .4 } : L > 1.8 && h.kind !== "eyes" ? { wait: .28, long: .78, spread: .3 } : L > 1.3 ? { wait: .18, long: .62, spread: .2 } : { wait: .08, long: .46, spread: .14 }; };
const COUNT = 1204;

// ---------------------------------------------------------------- small helpers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const by = (x, y, z, a) => { const s = Math.sin(a / 2), l = Math.hypot(x, y, z) || 1; return [x / l * s, y / l * s, z / l * s, Math.cos(a / 2)]; };
const times = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];

// ---------------------------------------------------------------- where everything lies

const MID = [960, 446], TALL = 740;
// The letter as a picture, and how deep inside it every point is.
function shapeOf(letter) {
  const c = document.createElement("canvas"); c.width = 480; c.height = 270; const q = c.getContext("2d", { willReadFrequently: true });
  q.font = "800 200px Say"; const m = q.measureText(letter), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = TALL / 4 / tall, wide = (m.actualBoundingBoxRight + m.actualBoundingBoxLeft);
  q.setTransform(k * (letter === "M" ? .92 : 1.06), 0, 0, k, MID[0] / 4, MID[1] / 4); q.fillText(letter, -wide / 2 + m.actualBoundingBoxLeft, tall / 2 - m.actualBoundingBoxDescent);
  const a = q.getImageData(0, 0, 480, 270).data, on = (x, y) => x >= 0 && y >= 0 && x < 480 && y < 270 && a[(y * 480 + x) * 4 + 3] > 127;
  const edge = []; for (let y = 1; y < 269; y++) for (let x = 1; x < 479; x++) if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1))) edge.push([x * 4 + 2, y * 4 + 2]);
  const inside = []; for (let y = 0; y < 270; y++) for (let x = 0; x < 480; x++) if (on(x, y)) inside.push([x * 4 + 2, y * 4 + 2]);
  return { on: (x, y) => on(Math.floor(x / 4), Math.floor(y / 4)), edge, inside };
}
// Things push each other apart inside the letter until it is evenly full: nobody lies over the edge.
function fill(letter, n, r, random) {
  const s = shapeOf(letter), gap = r * .60, reach = Math.sqrt(s.inside.length * 16 / n) * 1.12;
  // Each starts as far as it can from those already there, so that no stroke gets more than its share.
  const deep = s.inside.filter(([x, y], i) => i % 5 === 0 && s.edge.every((e) => (e[0] - x) ** 2 + (e[1] - y) ** 2 > (gap * .95) ** 2)), far = deep.map(() => 1e9), at = [];
  for (let k = 0, i = Math.floor(random() * deep.length); k < n; k++) { const p = deep[i]; at.push(p.slice()); let most = -1; deep.forEach((q, j) => { far[j] = Math.min(far[j], (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2); if (far[j] > most) { most = far[j]; i = j; } }); }
  for (let k = 0; k < 90; k++) {
    const force = .5 * (1 - k / 95) * .7;
    for (let i = 0; i < n; i++) { let dx = 0, dy = 0; for (let j = 0; j < n; j++) if (i !== j) { const x = at[i][0] - at[j][0], y = at[i][1] - at[j][1], d = Math.hypot(x, y) || 1; if (d < reach) { dx += x / d * (reach - d); dy += y / d * (reach - d); } } at[i][0] += dx * force; at[i][1] += dy * force; }
    for (const p of at) { let best = 1e9, e = null; for (const q of s.edge) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d < best) { best = d; e = q; } } const d = Math.sqrt(best) || 1, held = s.on(p[0], p[1]); if (!held || d < gap) { const nx = (p[0] - e[0]) / d * (held ? 1 : -1), ny = (p[1] - e[1]) / d * (held ? 1 : -1); p[0] = e[0] + nx * gap; p[1] = e[1] + ny * gap; } }
  }
  return at.map(([x, y]) => ({ x, y }));
}
// Keys are laid like keys: side by side across each stroke of the K, every other one turned round.
function layKeys() {
  const goals = [], row = (x0, y0, x1, y1, n, turn) => { for (let i = 0; i < n; i++) { const p = i / (n - 1); goals.push({ x: mix(x0, x1, p), y: mix(y0, y1, p), a: turn + (i % 2 ? Math.PI : 0) }); } };
  row(770, 104, 770, 790, 12, 0); row(944, 412, 1172, 126, 6, .673); row(1000, 500, 1196, 776, 6, -.617); return goals;
}
const FACES = (() => { const all = []; for (const base of [[0, 0, 0, 1], by(1, 0, 0, TAU / 4), by(1, 0, 0, TAU / 2), by(1, 0, 0, -TAU / 4), by(0, 1, 0, TAU / 4), by(0, 1, 0, -TAU / 4)]) all.push(base); return all; })();
const REST = { dice: .55, acorns: .44, raspberries: .62, keys: .06, marbles: .97, oats: .16, daisies: .05, eyes: 0 };
function prepare(h, k) {
  const random = dice(k * 977 + 41), goals = h.kind === "keys" ? layKeys() : fill(WORD[k], h.n, h.r, random), n = goals.length;
  // The mess before: spread over the whole picture and off it, not touching.
  const mess = Array.from({ length: n }, () => ({ x: mix(-40, 1960, random()), y: mix(-30, 960, random()) })), reach = Math.sqrt(2000 * 990 / n) * 1.0;
  for (let q = 0; q < 26; q++) for (const a of mess) for (const b of mess) if (a !== b) { const x = a.x - b.x, y = a.y - b.y, d = Math.hypot(x, y) || 1; if (d < reach) { a.x = clamp(a.x + x / d * (reach - d) * .12, -60, 1980); a.y = clamp(a.y + y / d * (reach - d) * .12, -50, 1000); } }
  // Everybody goes to a place that is near, but not always the nearest.
  const free = new Set(mess.keys()), order = [...goals.keys()].sort(() => random() - .5), things = [];
  for (const i of order) { const g = goals[i]; let best = -1, least = 1e9; for (const j of free) { const d = Math.hypot(mess[j].x - g.x, mess[j].y - g.y); if (d < least) { least = d; best = j; } } free.delete(best); const m = mess[best], far = least;
    const flat = h.kind === "dice" ? FACES[Math.floor(random() * 6)] : h.kind === "acorns" ? by(0, 1, 0, TAU / 4 + (random() - .5) * .3) : h.kind === "raspberries" ? by(random() - .5, random() - .5, 0, random() < .3 ? .5 * random() : 1.2 + random() * 1.4) : h.kind === "keys" ? [0, 0, 0, 1] : h.kind === "marbles" ? by(random() - .5, random() - .5, random() - .5, random() * 6) : [0, 0, 0, 1];
    things.push({ g, m, far, flat, seed: h.kind === "keys" ? (i * .381966) % 1 : random(), late: random(), a0: random() * TAU, a1: g.a ?? (h.kind === "dice" ? (random() - .5) * .28 : random() * TAU), r: h.r * (h.kind === "keys" || h.kind === "dice" ? 1 : .92 + random() * .16) }); }
  return things;
}
function heapAt(h, t) {
  const s = t - h.at, L = h.until - h.at, slow = Math.min(1, L / 1.6), { wait, long, spread } = PACE(h);
  return h.things.map((o) => {
    const burst = out(s / (.42 * slow + .1)), sx = mix(mix(o.g.x, o.m.x, .55), o.m.x, burst), sy = mix(mix(o.g.y, o.m.y, .55), o.m.y, burst), late = wait + spread * (.35 * o.late + .65 * clamp(o.far / 700)), p = (s - late) / long;
    let e = soft(p), z = 0, more = 1, look, q; const dx = o.g.x - o.m.x, dy = o.g.y - o.m.y;
    if (h.kind === "marbles") e = p <= 0 ? 0 : 1 - Math.exp(-5.2 * p) * Math.cos(6.2 * p) * (1 - clamp((p - 1.2) * 2));
    if (h.kind === "oats") e = soft(p * .92);
    if (h.kind === "keys") e = out(p) * .3 + soft(p) * .7;
    let x = mix(sx, o.g.x, e), y = mix(sy, o.g.y, e), yaw = mix(o.a0, o.a0 + ((o.a1 - o.a0) % TAU + TAU * 1.5) % TAU - Math.PI, e); const u = clamp(p), arc = 4 * u * (1 - u);
    const roll = (turns) => by(-dy, dx, 0, TAU * turns * e);
    if (h.kind === "dice" || h.kind === "acorns" || h.kind === "raspberries") { z = h.hop * arc * (.5 + .7 * o.late); const b = clamp((s - late - long * .93) / .16); z += 14 * 4 * b * (1 - b) * (b < 1 ? 1 : 0); const spin = Math.max(1, Math.round(o.far / (h.kind === "dice" ? 230 : 300))); q = times(roll(spin), times(by(0, 0, 1, yaw), o.flat)); }
    else if (h.kind === "keys") { z = 2 + h.hop * arc * .6; q = times(by(0, 0, 1, yaw + arc * (o.late - .5) * 3), by(1, .3, 0, arc * .5)); }
    else if (h.kind === "marbles") { const fx = x - o.g.x, fy = y - o.g.y; q = times(by(-(o.g.y - y), o.g.x - x, 0, -Math.hypot(fx, fy) / o.r), o.flat); }
    else if (h.kind === "oats") { x += 5 * Math.sin(t * 1.7 + o.late * 9); y += 4 * Math.cos(t * 1.4 + o.a0); q = by(0, 0, 1, yaw + .06 * Math.sin(t * 2 + o.a0)); }
    // Daisies do not walk: those outside shut, and those of the letter open.
    else if (h.kind === "daisies") { const away = clamp((s - .02 - o.late * .16) / .2), here = spring((s - .20 - o.late * .24) / .62, 7, 5.5); return [away < 1 ? { x: o.m.x, y: o.m.y, z: 1, r: o.r, q: by(0, 0, 1, o.a0), seed: o.seed, more: 1 - soft(away) } : null, here > .03 ? { x: o.g.x, y: o.g.y, z: 1 + (o.late * 6), r: o.r, q: by(0, 0, 1, o.a1 + .3 * (1 - here)), seed: o.seed, more: Math.min(1.1, here) } : null].filter(Boolean); }
    else { z = h.hop * arc * .4; q = [0, 0, 0, 1]; const g = gaze(o, x, y, s, t); look = g; }
    return { x, y, z: z + REST[h.kind] * o.r, r: o.r, q, seed: o.seed, more, look };
  }).flat();
}
// Eyes roll about while they walk, then look round, left, right, and down at the word.
function gaze(o, x, y, s) {
  const to = (px, py, k = 1) => [Math.atan2(py - y, px - x), k]; if (s < .95) return [o.a0 + s * 9 * (o.late > .5 ? 1 : -1), 1];
  const looks = [[.95, 1, -Math.PI], [1.25, 1, 0], [1.55, 0, 0]]; let k = 0; for (let i = 0; i < 3; i++) if (s > looks[i][0] + o.late * .06) k = i; if (k === 2) return to(1180, 985); return [looks[k][2] === 0 ? 0 : Math.PI, 1];
}

// ---------------------------------------------------------------- words and screens

const over = document.getElementById("over"), g = over.getContext("2d");
const INK = "#17130f", PAPER = "#fffdf8", HOT = "#ff5b35";
function text(what, x, y, size, weight = 600, color = INK, align = "left", space = -.02) { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${size * space}px`; g.textAlign = align; g.fillStyle = color; g.fillText(what, x, y); }
const wide = (what, size, weight = 600, space = -.02) => { g.font = `${weight} ${size}px Say`; g.letterSpacing = `${size * space}px`; return g.measureText(what).width; };
const box = (x, y, w, h, r, color) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = color; g.fill(); };
const shade = (blur, y, color) => { g.shadowBlur = blur; g.shadowOffsetY = y; g.shadowColor = color; };
const calm = () => shade(0, 0, "transparent");

const LETTERS = [
  ["My eyes.", "Priya", "23:52"], ["Is it me, or is it bright in here?", "Tomas", "22:10"], ["It's 2 a.m. and your app is the sun.", "Ines", "02:04"], ["Please.", "Gus", "01:17"], ["I read it through my fingers.", "Maud", "23:31"], ["Love it. Can't look at it.", "Ollie", "00:12"], ["The cat has left the room.", "Birgit", "21:58"], ["It woke the baby.", "Dev", "03:40"], ["Could the white be less white?", "Hana", "22:47"], ["Five stars. All of them blinding.", "Rob", "23:05"], ["My husband asked who turned the lights on.", "Carla", "00:44"], ["I wear sunglasses in bed now.", "Yusuf", "01:29"], ["Moths.", "Lena", "02:36"], ["I can hear the white.", "Sam", "03:12"], ["Asking for my eyes.", "Noor", "23:18"], ["Got a tan from your settings page.", "Pat", "22:22"],
  ["Search is a bit slow.", "Milo", "14:05"], ["Squinting is not a feature.", "Ada", "00:51"], ["Fewer emails? Thank you.", "Joan", "09:12"], ["Ow.", "Kit", "02:19"], ["The neighbours can read my notes.", "Vera", "23:44"], ["My lamp is off. Your app is on.", "Theo", "01:03"], ["I open it and the birds start.", "Rosa", "03:27"], ["How do I change my name?", "Bob", "11:40"], ["It lit up the whole tent.", "Finn", "22:33"], ["Too bright, says my optician.", "Greta", "16:20"], ["Snow. In July.", "Amir", "00:36"], ["Dear team, my retina says hi.", "Lou", "23:09"], ["I only use it at noon.", "Nell", "12:00"], ["Can you turn it down?", "Jae", "01:50"], ["Asleep until I checked one thing.", "Zoe", "04:11"],
];
const CARDS = (() => {
  const r = dice(77), all = [{ x: 960, y: 420, a: -.035, at: -.3, k: 0, size: 1.62 }]; const spots = [[430, 250], [1500, 640], [1450, 215], [450, 690], [980, 700], [930, 150], [1700, 420], [210, 470], [1240, 420], [620, 455], [1210, 840], [720, 860], [1730, 830], [180, 860], [330, 90], [1620, 60], [1080, 540], [560, 600], [1380, 560], [840, 330], [260, 300], [1650, 250], [960, 900], [1100, 260], [700, 160], [1500, 900], [420, 880], [1820, 610], [90, 650], [1000, 440]];
  spots.forEach(([x, y], i) => all.push({ x: x + (r() - .5) * 50, y: y + (r() - .5) * 40, a: (r() - .5) * .34, at: .62 + 1.5 * (1 - (1 - i / spots.length) ** .62) * 1.0, k: (i + 1) % LETTERS.length, size: 1.02 + r() * .16 })); return all;
})();
function letter(c, s) {
  const [what, who, when] = LETTERS[c.k], p = clamp(s / .2), land = 1 - (1 - p) ** 2; if (p <= 0) return; const lift = 1 - land, big = what.length < 12; g.save(); g.translate(c.x, c.y - lift * 60); g.rotate(c.a + lift * .12); const z = c.size * (1 + lift * .55 - .03 * Math.sin(clamp((s - .2) / .16) * Math.PI)); g.scale(z, z); g.globalAlpha = clamp(p * 9);
  const size = big ? 58 : 33, lines = []; if (big) lines.push(what); else { let l = ""; for (const w of what.split(" ")) { if (wide(`${l} ${w}`, size) > 300) { lines.push(l); l = w; } else l = l ? `${l} ${w}` : w; } lines.push(l); }
  const w = Math.max(230, ...lines.map((l) => wide(l, size))) + 64, h = 92 + lines.length * size * 1.16; shade(12 + lift * 60, 5 + lift * 50, "rgba(70,40,20,.28)"); box(-w / 2, -h / 2, w, h, 20, "#fff"); calm();
  g.beginPath(); g.arc(-w / 2 + 44, -h / 2 + 40, 13, 0, TAU); g.fillStyle = ["#ff5b35", "#2f6fe0", "#12a184", "#f0a818", "#8b4be0"][c.k % 5]; g.fill(); text(who, -w / 2 + 66, -h / 2 + 48, 22, 600, "#5d554c"); text(when, w / 2 - 28, -h / 2 + 48, 22, 500, "#a39a8f", "right"); lines.forEach((l, i) => text(l, -w / 2 + 32, -h / 2 + 62 + size * (.95 + i * 1.16), size, big ? 700 : 600)); g.restore();
}
function desk(t) {
  g.fillStyle = "#ffd9c2"; g.fillRect(0, 0, W, H); const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, "rgba(255,255,255,.38)"); l.addColorStop(1, "rgba(180,70,30,.16)"); g.fillStyle = l; g.fillRect(0, 0, W, H);
  g.save(); const z = 1.06 - .06 * out(t / 3.6); g.translate(960, 500); g.scale(z, z); g.translate(-960, -500); for (const c of CARDS) letter(c, t - c.at); g.restore();
}
// The pill says where we are: how many wrote, what the question is, and as much of the answer as there is.
function pill(t) {
  const two = "What do they want?", a = soft((t - .05) / .3), turn = soft((t - T.asks) / .34), grow = soft((t - 3.85) / .4), n = Math.round(1 + (COUNT - 1) * soft((t - .6) / 1.6)).toLocaleString("en-US"), said = n === "1" ? "1 person wrote in." : `${n} people wrote in.`;
  if (a <= 0) return; const size = 50, w1 = wide(said.replace(/\d/g, "0"), size, 700), w2 = wide(two, size, 700), slots = 8 * 58 + 26 + 44, w = mix(mix(w1, w2, turn), w2 + slots, grow) + 92, x = 960 - w / 2, y = 934 + (1 - a) * 180;
  shade(46, 14, "rgba(30,10,0,.32)"); box(x, y, w, 104, 52, PAPER); calm(); g.save(); g.beginPath(); g.roundRect(x, y, w, 104, 52); g.clip();
  g.globalAlpha = 1 - clamp(turn * 2); text(said, x + 46, y + 69 - turn * 40, size, 700); g.globalAlpha = clamp(turn * 2 - 1); text(two, x + 46, y + 69 + (1 - turn) * 40, size, 700); g.globalAlpha = grow;
  for (let i = 0; i < 8; i++) { const sx = x + 46 + w2 + 44 + i * 58 + (i > 3 ? 26 : 0), h = HEAPS[i], lands = landing(h), p = t - lands; box(sx + 3, y + 78, 46, 5, 2.5, p > 0 ? HOT : "#cfc6ba"); if (p > 0) { const q = spring(p * 1.5, 12, 8); g.save(); g.translate(sx + 26, y + 69); g.scale(q, q); text(WORD[i], 0, 0, size, 800, INK, "center", 0); g.restore(); } } g.restore();
}
const landing = (h) => { const p = PACE(h); return h.at + p.wait + p.long + p.spread - .08; };

const DAY = { page: "#ffffff", ink: "#17130f", dim: "#8b8378", line: "#ece7df", bar: "#f1ece4", hot: "#ff5b35", card: "#fbf9f5" }, NIGHT = { page: "#17151b", ink: "#f4efe6", dim: "#8f8a98", line: "#2a2731", bar: "#26232d", hot: "#ff7a52", card: "#1f1c25" };
const ROWS = [["Dark mode", 731], ["Faster search", 118], ["Fewer emails", 64], ["Everything else", 291]];
const QUOTES = [["It woke the baby.", "Dev"], ["Could the white be less white?", "Hana"], ["Moths.", "Lena"]];
const BUTTON = [1190, 706, 380, 100];
function screen(t, C, done) {
  const x = 250, y = 110, w = 1420, h = 800, s = done ? 9 : t - T.screen; box(x, y, w, h, 34, C.page); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 34); g.clip();
  mark(x + 62, y + 66, 17, C.ink, C.hot); text("Altogether", x + 94, y + 78, 36, 700, C.ink); text(`${done === 2 ? "1,205" : "1,204"} messages this month`, x + w - 56, y + 77, 27, 500, C.dim, "right"); box(x, y + 118, w, 2, 0, C.line);
  text("What people are asking for", x + 56, y + 186, 32, 600, C.dim);
  ROWS.forEach(([name, n], i) => { const top = i === 0, p = out((s - .15 - i * .1) / .7), ry = y + (top ? 312 : 412 + i * 78); if (top) { text(name, x + 52, ry, 128, 800, C.ink, "left", -.04); text(`${Math.round(n * p)} people`, x + 56, ry + 62, 36, 700, C.hot); box(x + 56, ry + 90, 740, 18, 9, C.bar); box(x + 56, ry + 90, Math.max(18, 740 * n / COUNT * p), 18, 9, C.hot); } else { text(name, x + 56, ry, 33, 600, C.ink); box(x + 330, ry - 18, 340, 12, 6, C.bar); box(x + 330, ry - 18, Math.max(12, 340 * n / COUNT * p * 1.0), 12, 6, C.dim); text(String(Math.round(n * p)), x + 796, ry, 33, 600, C.dim, "right"); } });
  QUOTES.forEach(([what, who], i) => { const p = done ? 1 : spring((s - .5 - i * .16) * 1.4, 7, 7); g.save(); g.globalAlpha *= clamp(p); g.translate(0, (1 - p) * 40); box(x + 880, y + 158 + i * 142, 484, 124, 22, C.card); text(`“${what}”`, x + 908, y + 158 + i * 142 + 53, 29, 600, C.ink); text(who, x + 912, y + 158 + i * 142 + 95, 25, 500, C.dim); g.restore(); });
  const [bx, by_, bw, bh] = BUTTON, press = done ? 0 : Math.max(0, 1 - Math.abs(t - T.click + .02) / .1); g.save(); g.translate(bx + bw / 2, by_ + bh / 2 + 16); g.scale(1 - press * .05, 1 - press * .05); if (done) { box(-bw / 2, -bh / 2, bw, bh, 50, C.bar); g.strokeStyle = C.hot; g.lineWidth = 7; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-62, 1); g.lineTo(-46, 17); g.lineTo(-18, -15); g.stroke(); text("Done", 4, 15, 42, 700, C.ink); } else { box(-bw / 2, -bh / 2, bw, bh, 50, C.ink); text("Give it to them", 0, 14, 42, 700, "#fff", "center"); } g.restore(); g.restore();
}
// The mark: many small ones round one large one.
function mark(x, y, r, ink, hot) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU - TAU / 4; g.beginPath(); g.arc(x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, r * .27, 0, TAU); g.fillStyle = ink; g.fill(); } g.beginPath(); g.arc(x, y, r * .56, 0, TAU); g.fillStyle = hot; g.fill(); }
function hand(x, y, down = 0) { g.save(); g.translate(x, y); const z = 1.9 - down * .16; g.scale(z, z); shade(12, 5, "rgba(0,0,0,.4)"); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 33); g.lineTo(8, 26); g.lineTo(13.5, 38); g.lineTo(19.5, 35); g.lineTo(14, 23.5); g.lineTo(24, 23.5); g.closePath(); g.fillStyle = "#17130f"; g.fill(); calm(); g.lineWidth = 2.4; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.stroke(); g.restore(); }
const POINTER = (t) => { const p = soft((t - T.screen - 1.9) / 1.15); return [mix(1760, 1400, p) + 60 * Math.sin(p * Math.PI), mix(1130, 782, p)]; };
function bright(t) {
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); const s = t - T.screen; g.save(); const z = 1 + .035 * out(s / 3.6) + .10 * (1 - out(s / .4)); g.translate(960, 510); g.scale(z, z); g.translate(-960, -510); shade(70, 26, "rgba(120,90,60,.22)"); box(250, 110, 1420, 800, 34, "#fff"); calm(); screen(t, DAY);
  g.restore(); const [x, y] = POINTER(t); hand(x, y, Math.max(0, 1 - Math.abs(t - T.click + .02) / .1));
  g.fillStyle = `rgba(255,255,255,${.95 * (1 - out(s / .45))})`; g.fillRect(0, 0, W, H);
}
// ---------------------------------------------------------------- in the dark

// Everybody who asked is still there. Two by two.
const PAIRS = (() => { const r = dice(5), all = []; for (let k = 0; k < 900 && all.length < 27; k++) { const o = { x: 90 + r() * 1740, y: 90 + r() * 900, r: 17 + r() * 25, a: r(), late: r() }; if (all.every((q) => Math.hypot(q.x - o.x, (q.y - o.y) * 1.4) > 4.4 * (q.r + o.r))) all.push(o); } return all; })();
function eyesInTheDark(t) {
  const s = t - T.click, all = []; for (const o of PAIRS) { const open = soft((s - .42 - o.late * .5) / .12), again = 1.15 + o.a * .5, blink = Math.max(0, 1 - Math.abs(s - again) / .07), gone = soft((s - 1.72 - o.late * .35) / .12), more = open * (1 - blink) * (1 - gone); if (more < .06) continue; const wide_ = o.r * 1.12, where = s < 1.0 ? [o.a > .5 ? 0 : Math.PI, 1] : null; for (const d of [-1, 1]) { const x = o.x + d * wide_; all.push({ x, y: o.y, z: 1, r: o.r, q: [0, 0, 0, 1], seed: o.late, more: more * 1.05, look: where ?? [Math.atan2(500 - o.y, 960 - x), 1] }); } } return all;
}
function dark(t) {
  const s = t - T.ui, a = soft(s / .7), leave = soft((t - T.name + .45) / .45); g.save(); const l = g.createRadialGradient(960, 430, 100, 960, 540, 1250); l.addColorStop(0, "#1b1822"); l.addColorStop(1, "#0a090d"); g.globalAlpha = a; g.fillStyle = l; g.fillRect(0, 0, W, H); g.restore();
  if (leave < 1) { g.save(); g.globalAlpha = a * (1 - leave); const z = .97 + .03 * a - .05 * leave; g.translate(960, 510); g.scale(z, z); g.translate(-960, -510); g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = 2; g.beginPath(); g.roundRect(249, 109, 1422, 802, 35); g.stroke(); screen(t, NIGHT, 1); g.restore(); const p = clamp(a * (1 - leave)); g.save(); g.globalAlpha = p; hand(1400 + 90 * soft((s - .7) / 1.2), 782 + 120 * soft((s - .7) / 1.2)); g.restore(); }
  // The name.
  const n = t - T.name; if (n > 0) { const p = spring((n - .1) * 1.2, 5, 6), up = soft((n - 2.35) / .5) * 54; g.save(); g.globalAlpha = clamp((n - .1) * 3); const size = 190, w = wide("Altogether", size, 800, -.045); g.translate(0, -up);
    for (let i = 0; i < 7; i++) { const q = spring((n - .1 - i * .035) * 1.3, 6, 6), an = i / 7 * TAU - TAU / 4, r = mix(460, 62, q); g.beginPath(); g.arc(960 - w / 2 - 62 + Math.cos(an) * r, 458 + Math.sin(an) * r, 16.5, 0, TAU); g.fillStyle = NIGHT.ink; g.fill(); } g.beginPath(); g.arc(960 - w / 2 - 62, 458, 34 * clamp(p), 0, TAU); g.fillStyle = NIGHT.hot; g.fill();
    text("Altogether", 960 - w / 2 + 62, 520 + (1 - p) * 30, size, 800, NIGHT.ink, "left", -.045); g.restore();
    const lines = ["Reads everything people send you.", "Tells you what they want."]; lines.forEach((l_, i) => { const q = soft((n - .75 - i * .5) / .45); g.save(); g.globalAlpha = q; text(l_, 960, 646 + i * 68 + (1 - q) * 24 - up, 50, 600, i ? NIGHT.ink : "#aaa4b4", "center"); g.restore(); });
  }
  // And one more message.
  const m = t - T.ping; if (m > 0) { const p = spring(m * 1.25, 7, 6); g.save(); g.translate(960, mix(1190, 868, p)); shade(60, 20, "rgba(0,0,0,.6)"); box(-390, -78, 780, 156, 34, "#2a2633"); calm(); g.beginPath(); g.arc(-336, -32, 13, 0, TAU); g.fillStyle = HOT; g.fill(); text("Priya", -312, -23, 25, 600, "#b9b3c4"); text("now", 346, -23, 25, 500, "#8f8a98", "right"); text("Thank you! Is there a light mode?", -349, 42, 45, 700, NIGHT.ink); g.restore(); }
}

// ---------------------------------------------------------------- every frame

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 90px Say`))); HEAPS.forEach((h, k) => { h.things = prepare(h, k); }); ready = true; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; calm(); g.clearRect(0, 0, W, H); const h = HEAPS.find((q) => t >= q.at && t < q.until);
  heap.style.visibility = h || t >= T.click ? "visible" : "hidden";
  if (t < HEAPS[0].at) { desk(t); pill(t); }
  else if (h) { const L = h.until - h.at; drawHeap(h.kind, heapAt(h, t), { clock: t, zoom: 1 + .035 * (t - h.at) / L }); pill(t); }
  else if (t < T.click) bright(t);
  else { if (t < T.ui + .8) drawHeap("eyes", eyesInTheDark(t), { clock: t, night: 1, bare: true }); if (t >= T.ui) dark(t); }
});
