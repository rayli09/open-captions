const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, tan, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const step = (a, b, x) => { const p = clamp((x - a) / (b - a)); return p * p * (3 - 2 * p); };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };

// ---------------------------------------------------------------- who is there, and what is said

// Each has a place on the table (cm), a colour for its light and its words, and its own cut of the one typeface.
const FACE = "Avenir Next", CROWD = {
  pen:    { at: [-62, 0, -10], ink: "#a5ec98", glow: "#2fe24a", font: `italic 500 62px "${FACE}"`, lead: 74 },
  felt:   { at: [-37, 0, 12],  ink: "#ffd163", glow: "#ffb01c", font: `800 70px "${FACE}"`, lead: 80 },
  bell:   { at: [-9, 0, -15],  ink: "#eef4fa", glow: "#eaf2ff", font: `500 66px "${FACE}"`, lead: 78 },
  phone:  { at: [17, 0, 16],   ink: "#94bbff", glow: "#2f74ff", font: `600 62px "${FACE}"`, lead: 74 },
  tape:   { at: [38, 0, -9],   ink: "#ff9470", glow: "#ff3a14", font: `700 76px "${FACE} Condensed"`, lead: 82 },
  mic:    { at: [66, 0, 9],    ink: "#ffaed3", glow: "#ff4fa0", font: `500 52px "${FACE}"`, lead: 60 },
}, NAMES = Object.keys(CROWD);

const WHO = 4.6, MUTE = 7.2, SENT = 10.6, TAPE = 15.4, HERE = 18.7, WAIT = 20.6, STARE = 22.7, NO = 23.2, CUT = 24.0, OFF = 26.2, DARK = 26.65, OUT = 27.2, THERE = 27.8, BALL = 28.85;   // seconds

// The whole play. who, when, until, the words ("-" parts syllables, "/" starts a line), how long a syllable takes, its melody in semitones,
// and where the words hang: right and up from the light, in pixels; `left` puts them on the other side of the pole.
const SAYS = [
  ["bell", .45, 2.6, "Shall we wait for peo-ple?", .19, [0, 2, 3, 2, 7, 10], 0, 125],
  ["pen", 2.55, WHO, "I am ta-king notes.", .15, [7, 7, 9, 7, 5], 0, 60],
  ["tape", 3.0, WHO, "I am ta-king notes.", .15, [0, 0, 1, 0, -2], 0, 90],
  ["felt", 3.4, WHO, "I am ta-king notes.", .17, [0, 0, 2, 0, -5], 0, 40],
  ["felt", WHO + .25, WHO + 1.75, "Who is / speak-ing?", .18, [0, 2, 5, 9], 0, 150],
  ["bell", WHO + 1.2, MUTE, "I am.", .2, [7, 3], 0, 120],
  ["felt", WHO + 1.85, MUTE, "No-ted.", .2, [2, -5], 0, 150],
  ["phone", MUTE + .2, MUTE + 1.55, "mm mmm mm / mmmm mm", .17, [0, 0, 0, 0, 0], 0, 200, "mute"],
  ["bell", MUTE + 1.45, SENT, "You are on mute.", .19, [5, 3, 3, 0], 0, 75],
  ["pen", SENT + .2, SENT + .95, "I have", .16, [7, 9], 0, 130],
  ["bell", SENT + .2, SENT + .95, "I have", .16, [0, 2], 0, 110],
  ["bell", SENT + .95, SENT + 1.95, "No, you.", .2, [7, 3], 0, 110],
  ["pen", SENT + 1.65, TAPE, "I have sent round / a sum-ma-ry / of the sum-ma-ries.", .135, [7, 7, 10, 7, 5, 9, 7, 5, 5, 5, 9, 7, 3], 0, 130],
  ["tape", TAPE + 1.05, HERE, "I have / the si-lence / on tape.", .17, [0, 0, 0, 3, 1, 0, -5], 0, 120],
  ["mic", HERE + .25, WAIT, "Is a-ny-bo-dy here?", .17, [0, 2, 4, 2, 0, 9], 0, 150],
  ...[["bell", 0, 7], ["tape", .10, 0], ["pen", .17, 12], ["felt", .24, -5], ["phone", .33, 3], ["mic", .60, 4]].map(([who, d, n]) => [who, NO + d, CUT + .7, "No.", .24, [n], 0, { bell: 105, tape: 70, pen: 40, felt: 50, phone: 60, mic: 60 }[who]]),
  ["mic", THERE, 99, "There they are.", .24, [0, 7, 4], -1, 150],
].map(([who, from, till, text, pace, notes, dx, dy, how]) => {
  let n = 0; const lines = text.split(" / ").map((l) => l.split(" ").map((w) => { const parts = w.split("-"), at = Math.round((from + n * pace) * 30) / 30; n += parts.length; return { text: parts.join(""), at }; }));
  return { who, from, till, lines, pace, notes, dx, dy, how, beats: notes.map((_, i) => from + i * pace) };
});
// How bright each one's light is: it breathes while it waits, jumps with every syllable, and goes out.
function level(who, t) {
  const i = NAMES.indexOf(who); let v = .16 + .05 * sin(t * 1.7 + i * 1.9);
  for (const s of SAYS) if (s.who === who) for (const b of s.beats) if (t >= b - .02) v += (s.how ? .8 : 1.2) * step(b - .02, b + .02, t) * exp(-max(0, t - b - .06) * 9);
  v += .75 * glance(who, t); if (t < OUT) return v * (1 - step(OFF + i * .05, OFF + i * .05 + .06, t)); return who === "mic" ? .7 + 2 * v : 0;
}
// The long pause: one light after another looks at its neighbour. [who, when, towards]
const LOOKS_ = [["bell", WAIT + .15, 1], ["bell", WAIT + .55, -1], ["pen", WAIT + 1.0, 1], ["tape", WAIT + 1.62, -1]];
const glance = (who, t) => LOOKS_.reduce((s, [w, at]) => s + (w === who ? step(at, at + .06, t) * step(at + .75, at + .5, t) : 0), 0);
const side = (who, t) => LOOKS_.reduce((s, [w, at, to]) => w === who ? mix(s, to, step(at, at + .18, t)) : s, 0) * step(NO, NO - .1, t);
const clock = (t) => t < WHO ? .2 * t : t < MUTE ? 9 : t < SENT ? 16 : t < TAPE ? 24 : t < HERE ? 33 : t < WAIT ? 41 : 43;        // minutes after ten

// ---------------------------------------------------------------- shapes, in centimetres; the table's top is 0

const net = () => ({ P: [], N: [], X: [], T: [] });
function rings(m, list, mark, close = true) {                                            // a strip of rings; `mark` gives four numbers for each point
  const base = m.P.length / 3, n = list[0].length, from = m.T.length;
  list.forEach((ring, r) => ring.forEach((p, i) => { m.P.push(...p); m.N.push(0, 0, 0); m.X.push(...mark(p, r, i)); }));
  for (let r = 0; r + 1 < list.length; r++) for (let i = 0; i < (close ? n : n - 1); i++) { const a = base + r * n + i, b = base + r * n + (i + 1) % n, c = a + n, d = b + n; m.T.push(a, c, b, b, c, d); }
  for (let k = from; k < m.T.length; k += 3) { const [a, b, c] = [0, 1, 2].map((j) => m.T[k + j] * 3), A = m.P.slice(a, a + 3), f = cross(sub(m.P.slice(b, b + 3), A), sub(m.P.slice(c, c + 3), A)); for (const v of [a, b, c]) for (let j = 0; j < 3; j++) m.N[v + j] -= f[j]; }
  for (let v = base * 3; v < m.N.length; v += 3) { const u = unit(m.N.slice(v, v + 3)); for (let j = 0; j < 3; j++) m.N[v + j] = u[j]; }
  return m;
}
// Turned on a lathe: [radius, height] from one end to the other. The four numbers: angle, way along the outline, part, radius.
function lathe(m, line, part, n = 72, o = [0, 0, 0]) {
  let l = 0; const way = line.map((p, i) => l += i ? hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0);
  return rings(m, line.map(([r, y]) => Array.from({ length: n + 1 }, (_, i) => [o[0] + r * cos(i / n * TAU), o[1] + y, o[2] + r * sin(i / n * TAU)])), (p, r, i) => [i / n * TAU, way[r], part, line[r][0]], false);
}
// A smooth line through points.
const round_ = (pts, n = 6) => pts.slice(0, -1).flatMap((b, i) => { const a = pts[max(i - 1, 0)], c = pts[i + 1], d = pts[min(i + 2, pts.length - 1)]; return Array.from({ length: n }, (_, k) => { const t = k / n; return b.map((v, j) => v + .5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))); }); }).concat([pts[pts.length - 1]]);
const arc = (cx, cy, r, a, b, n = 8, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const q = mix(a, b, i / n) * PI / 180; return [cx + r * cos(q), cy + ry * sin(q)]; });
// A slab with round corners, its face towards +z: side, bevel, face, back. The four numbers: x, y, part, z.
function slab(m, w, h, r, z0, z1, bevel, part, face, [ox, oy] = [0, 0]) {
  const loop = (d, z) => { const out = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], q) => { for (let i = 0; i <= 8; i++) { const a = (q + i / 8) * PI / 2, k = max(r - d, .001); out.push([ox + sx * (w / 2 - r) + k * cos(a), oy + sy * (h / 2 - r) + k * sin(a), z]); } }); return out; }, list = [];
  for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; list.push(loop(bevel * (1 - sin(a)), z0 + bevel * (1 - cos(a)))); }
  for (let i = 0; i <= 4; i++) { const a = i / 4 * PI / 2; list.push(loop(bevel * (1 - cos(a)), z1 - bevel * (1 - sin(a)))); }
  const mark = (k) => (p) => [p[0] - ox, p[1] - oy, k, p[2]]; rings(m, list, mark(part));
  for (const [z, k] of [[z1, face], [z0, part]]) { const e = loop(bevel, z); rings(m, [e, e.map(() => [ox, oy, z])], mark(k)); }
  return m;
}
function tube(m, line, r, part, n = 10) {                                                // a bent tube through points
  let last = null; const list = line.map((p, i) => { const z = unit(sub(line[min(i + 1, line.length - 1)], line[max(i - 1, 0)])); let x = last ?? cross(abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z); x = unit(sub(x, z.map((v) => v * dot(x, z)))); last = x; const y = cross(z, x); return Array.from({ length: n }, (_, j) => p.map((v, k) => v + (r.call ? r(i / (line.length - 1)) : r) * (x[k] * cos(j / n * TAU) + y[k] * sin(j / n * TAU)))); });
  list.unshift(list[0].map(() => line[0])); list.push(list[1].map(() => line[line.length - 1])); return rings(m, list, (p, i, j) => [j / n * TAU, i, part, r.call ? 1 : r]);
}
const bend = (pts, r, n = 7) => pts.flatMap((p, i) => { if (!i || i === pts.length - 1) return [p]; const a = add(p, unit(sub(pts[i - 1], p)), r), b = add(p, unit(sub(pts[i + 1], p)), r); return Array.from({ length: n + 1 }, (_, k) => { const s = k / n; return p.map((v, j) => (1 - s) ** 2 * a[j] + 2 * s * (1 - s) * v + s * s * b[j]); }); });
const quad = (m, a, b, c, d, part, uv = [[0, 0], [1, 0], [0, 1], [1, 1]]) => rings(m, [[a, b], [c, d]], (p, r, i) => [...uv[r * 2 + i], part, 0], false);

// Parts: the last number says what a thing is made of; `STUFF` in the shader knows the rest.
const S = { alu: 1, rubber: 4, cream: 5, front: 6, chrome: 7, reel: 8, pack: 9, lacquer: 10, glass: 11, felt: 14, leather: 15, glaze: 16, coffee: 17, mesh: 18, lamp: 20, chair: 21, table: 23, wall: 25, floor: 26, screen: 27, frame: 28, stone: 29, grass: 30, cup: 31, ball: 32, sky: 34, key: 35, orange: 36, plain: 37, porcelain: 38, brass: 39, bark: 40, leaf: 41, spray: 42, moss: 43, cloth: 44, steam: 45, cap: 46 };
function bell() {                                                                       // a table bell in white porcelain, with a brass knob; it turns to whoever it talks to
  const m = net(); lathe(m, [[0, .06], [4.7, .06], [4.8, .1], [4.8, .4]], S.rubber); lathe(m, round_([[4.7, .30], [5.28, .34], [5.42, .62], [5.10, 1.15], [4.40, 2.0], [3.86, 3.1], [3.50, 4.3], [2.98, 5.15], [2.0, 5.66], [.9, 5.82], [.5, 5.84]], 7), S.porcelain, 120);
  lathe(m, [[.95, 5.80], [.95, 5.98], [.6, 6.06], [.42, 6.2], [.40, 6.7], ...arc(0, 7.42, .92, -62, 90, 16)], S.brass, 48); return m;
}
function felt() {                                                                        // a pebble in felt on an aluminium foot
  const line = [[4.3, .55]]; for (let i = 0; i <= 28; i++) { const a = mix(-62, 90, i / 28) * PI / 180, c = cos(a), s = sin(a); line.push([5.9 * abs(c) ** .82, 4.25 + (s < 0 ? 4.1 : 4.5) * Math.sign(s) * abs(s) ** .9]); }
  const m = net(); lathe(m, [[0, .02], [4.35, .02], [4.45, .12], [4.45, .5], [4.2, .6]], S.alu, 96); lathe(m, line, S.felt, 96);
  slab(m, 1.5, 2.5, .3, 5.72, 5.9, .05, S.leather, S.leather, [0, 5.0]); return m;
}
function tapes() {
  const m = net(); slab(m, 15, 10.4, 1.5, -1.8, 1.8, .28, S.cream, S.front, [0, 5.5]); for (const s of [-1, 1]) slab(m, 1.6, .5, .2, -1.3, 1.3, .08, S.rubber, S.rubber, [s * 5.2, .2]);
  [-4.6, -2.7, -.8, 1.1].forEach((x, i) => slab(m, 1.7, 1.0, .18, -.9, .7, .1, i === 0 ? S.orange : S.key, i === 0 ? S.orange : S.key, [x, 10.9 - (i === 0 ? .32 : 0)]));
  const p = arc(0, 0, .55, 90, 0, 8).concat(arc(0, 0, .55, 0, -90, 8)); rings(m, p.map(([r, y]) => Array.from({ length: 24 }, (_, i) => [5.9 + r * cos(i / 24 * TAU), 2.1 + r * sin(i / 24 * TAU), 1.8 + .22 * y / .55])), () => [0, 0, S.lamp, 0]); return m;
}
// A reel, its axis along y: a flange with three windows, the wound tape behind it, a hub.
const reel = () => { const m = net(); lathe(m, [[.62, .5], [2.95, .5], [3.0, .46], [2.95, .42], [.62, .42]], S.reel, 72); lathe(m, [[0, .62], [.55, .62], [.62, .55], [.62, .1]], S.chrome, 32); return m; };
const pack = () => lathe(net(), [[.6, .34], [1, .34], [1, .05]], S.pack, 72);
function stand() { const m = net(); lathe(m, [[0, .02], [3.5, .02], ...arc(3.5, .4, .3, -90, 90, 8), [1.7, .72], [1.5, .95], [0, .95]], S.lacquer, 80); lathe(m, arc(0, 2.75, 2.1, -90, 72, 24), S.chrome, 72); return m; }
function pen() {                                                                        // it stands in the ball; 0 is the middle of the ball
  const m = net(); lathe(m, [[.28, 1.6], [.42, 2.3], [.54, 3.4], [.60, 5.2], [.60, 11.4], [.57, 11.5]], S.rubber, 40); lathe(m, [[.61, 11.5], [.61, 11.75]], S.chrome, 40); lathe(m, [[.57, 11.75], [.60, 11.8], [.60, 13.4], ...arc(0, 13.4, .60, 0, 90, 8)], S.lamp, 40); lathe(m, [[.3, 1.5], [.52, 1.62], [.52, 2.0], [.3, 2.2]], S.chrome, 40);
  tube(m, bend([[0, 11.0, .55], [0, 11.0, .95], [0, 7.2, .82], [0, 7.0, .66]], .16), .09, S.chrome, 8); return m;
}
const phone = () => { const m = net(); slab(m, 7.5, 15.6, 1.25, .10, .92, .16, S.chrome, S.glass); return m; };
function mug() {
  const m = net(); lathe(m, [[0, .12], [2.9, .1], [3.0, 0], [3.2, 0], [3.45, .12], [3.85, .7], [4.05, 1.6], [4.1, 3], [4.1, 9.0], ...arc(3.95, 9.0, .15, 0, 180, 6), [3.72, 3], [3.5, 1.0], [0, .9]], S.glaze, 80); lathe(m, [[3.75, 6.7], [0, 6.7]], S.coffee, 48);
  tube(m, bend([[-3.9, 7.7, 0], [-6.9, 7.7, 0], [-6.7, 2.6, 0], [-3.9, 2.2, 0]], 1.9, 12), .55, S.glaze, 14); return m;
}
function mic() {                                                                        // the smallest: a capsule of 2.4 cm with a clip; its face looks to +z
  const m = net(); lathe(m, [[0, -1.35], [.42, -1.35], [.56, -1.2], [.60, .15], [.60, .2]], S.rubber, 40); lathe(m, [[.63, .2], [.66, .25], [.66, .4], [.63, .45]], S.chrome, 40); lathe(m, [[.60, .45], ...arc(0, .75, .62, 0, 90, 10)], S.mesh, 40);
  lathe(m, arc(0, 0, .17, 0, 90, 6).map(([r, y]) => [r, y * .5]), S.lamp, 24); { const n = m.P.length / 3 - 7 * 25; for (let i = n * 3; i < m.P.length; i += 3) { const [x, y, z] = m.P.slice(i, i + 3), [a, b, c] = m.N.slice(i, i + 3); m.P.splice(i, 3, x, -.45 + z, .59 + y); m.N.splice(i, 3, a, c, b); } }
  tube(m, bend([[0, -.9, -.55], [0, -.9, -1.0], [0, .55, -1.0], [0, .55, -.72]], .2), .1, S.chrome, 8); slab(m, .7, 1.5, .15, -.78, -.58, .04, S.chrome, S.chrome, [0, -.4]); return m;
}
function chair() {                                                                      // one bent sheet on two bent tubes; it looks along +z
  const m = net(), line = bend([[0, -32, 23], [0, -29.5, 19], [0, -31, -15], [0, 17.5, -25.5]], 9, 14), fine = []; for (let i = 0; i + 1 < line.length; i++) { const n = i === 0 || i + 2 === line.length ? 24 : 3; for (let k = 0; k < n; k++) fine.push(mix(line[i], line[i + 1], i ? n > 3 ? 1 - (1 - k / n) ** 2 : k / n : (k / n) ** 2)); } fine.push(line[line.length - 1]);
  let l = 0; const way = fine.map((p, i) => l += i ? hypot(...sub(p, fine[i - 1])) : 0), list = fine.map((p, i) => {
    const s = way[i], back = step(36, 52, s), round = (d, r) => d >= r ? 0 : r - sqrt(max(0, r * r - (r - d) ** 2)), w = mix(21.5, 21, back) - 3.2 * exp(-(((s - 43) / 9) ** 2)) - round(s, 6) - round(l - s, 11), z = unit(sub(fine[min(i + 1, fine.length - 1)], fine[max(i - 1, 0)])), nrm = cross([1, 0, 0], z), out = [];
    for (const [d, dir] of [[.45, 1], [-.45, -1]]) for (let j = 0; j <= 14; j++) { const x = dir * mix(-1, 1, j / 14) * w, c = .0085 * x * x * (.35 + .65 * back); out.push([x, p[1] - nrm[1] * (d + c), p[2] - nrm[2] * (d + c)]); } return out; });
  rings(m, list, (p, i, j) => [p[0], way[i], S.chair, l]);
  for (const s of [-1, 1]) tube(m, bend([[s * 20, -73, -22], [s * 20, -73, 21], [s * 17, -33, 17], [s * 17, -32.4, -14], [s * 15, -8, -22]], 6), 1.05, S.chrome, 10); return m;
}
const TOP = [104, 54], oval = (k, y) => Array.from({ length: 120 }, (_, i) => { const a = i / 120 * TAU, c = cos(a), s = sin(a), e = 2 / 2.7; return [(TOP[0] - k) * Math.sign(c) * abs(c) ** e, y, (TOP[1] - k) * Math.sign(s) * abs(s) ** e]; });
function table() { const m = net(); rings(m, [oval(.6, 0), oval(TOP[1] + 0, 0).map(([x]) => [x * .3, 0, 0])], () => [0, 0, S.table, 0]); rings(m, [oval(.6, -.02), oval(.5, -.12), oval(.42, -.12), ...arc(0, -1.6, 1.5, 90, -90, 12).map(([x, y]) => oval(.4 - x * .3, y)), oval(.6, -3.2), oval(30, -3.2)], (p, r, i) => [i, r, S.alu, 9]); lathe(m, [[9, -3], [9, -70], [34, -72], [34, -74]], S.chrome, 60); return m; }

const ROOM = { l: -285, r: 300, b: -210, f: 260, floor: -74, top: 190 }, HOLE = [-262, -128, -2, 150], SHOW = [2, 150, 50, 133.25];   // the room; the window and the screen in its far wall: left, right, low, high
function room() {
  const m = net(), z = ROOM.b, at = (a, b, c, d, part, q = z) => quad(m, [a, c, q], [b, c, q], [a, d, q], [b, d, q], part, [[a, c], [b, c], [a, d], [b, d]]), [a, b, c, d] = HOLE;
  at(ROOM.l, a, ROOM.floor, ROOM.top, S.wall); at(b, ROOM.r, ROOM.floor, ROOM.top, S.wall); at(a, b, ROOM.floor, c, S.wall); at(a, b, d, ROOM.top, S.wall);
  quad(m, [ROOM.l, ROOM.floor, z], [ROOM.r, ROOM.floor, z], [ROOM.l, ROOM.floor, ROOM.f], [ROOM.r, ROOM.floor, ROOM.f], S.floor); quad(m, [ROOM.l, ROOM.floor, z], [ROOM.l, ROOM.floor, ROOM.f], [ROOM.l, ROOM.top, z], [ROOM.l, ROOM.top, ROOM.f], S.wall); quad(m, [ROOM.r, ROOM.floor, z], [ROOM.r, ROOM.floor, ROOM.f], [ROOM.r, ROOM.top, z], [ROOM.r, ROOM.top, ROOM.f], S.wall);
  const bar = (x0, x1, y0, y1, z0, z1) => { slab(m, x1 - x0, y1 - y0, .3, z0, z1, .25, S.frame, S.frame, [(x0 + x1) / 2, (y0 + y1) / 2]); };
  bar(a - 4, b + 4, c - 3, c + 2.5, z - 14, z + 8); bar(a - 4, b + 4, d - 2.5, d + 4, z - 14, z + 2); bar(a - 4, a + 2.5, c, d, z - 14, z + 2); bar(b - 2.5, b + 4, c, d, z - 14, z + 2);
  bar(SHOW[0] - 1.4, SHOW[1] + 1.4, SHOW[2] - 1.4, SHOW[3] + 1.4, z + .5, z + 4.4); const s = z + 4.6; quad(m, [SHOW[0], SHOW[2], s], [SHOW[1], SHOW[2], s], [SHOW[0], SHOW[3], s], [SHOW[1], SHOW[3], s], S.screen, [[0, 1], [1, 1], [0, 0], [1, 0]]); return m;
}
// ---- Outside: a wall one can sit on, a bank of grass with a tree, a far wood. Made once, from a seed; the wind is in the vertex shader.

const YARD = [-352, 21], LOW = unit([-.80, .44, .41]);                                // the wall: how far, how high; and where the sun is at the end of the hour
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const bank = (z) => -62 + 135 * step(-560, -1440, z);
// The stones along the top of the wall, each its own size: [middle, width, top].
const CAPS = (() => { const d = dice(4243), out = []; for (let x = -760; x < 160;) { const w = 23 + 22 * d(); out.push([x + w / 2, w, YARD[1] + (d() - .6) * 1.5]); x += w; } return out; })(), capAt = (x) => CAPS.find(([c, w]) => abs(x - c) <= w / 2)[2];
function yard() {
  const m = net(), [z, y] = YARD; quad(m, [-760, y - 109, z], [160, y - 109, z], [-760, y - 9.4, z], [160, y - 9.4, z], S.stone);
  const rows = Array.from({ length: 40 }, (_, i) => z - 20 - (i / 39) ** 1.4 * 9000); rings(m, rows.map((q) => [-14000, -7000, -4000, -2000, 0, 3000].map((x) => [x, bank(q), q])), () => [0, 0, S.grass, 0], false);
  quad(m, [-34000, -300, -15000], [16000, -300, -15000], [-34000, 9000, -15000], [16000, 9000, -15000], S.sky); return m;
}
function caps() {
  const m = net(), [z] = YARD, d = dice(77); CAPS.forEach(([x, w, top], i) => { const h = 10.2 + 1.8 * d(), a = m.P.length; slab(m, w - .5, h, 1.7, z - 27 - 2 * d(), z + 1.6 + 1.8 * d(), 1.3, S.cap, S.cap, [x, top - h / 2]); for (let q = a; q < m.P.length; q += 3) if (m.P[q + 1] < top - 2) m.P[q + 1] += sin(m.P[q] * .4 + i) * .5; });
  for (let i = 0; i < 90; i++) { const x = -760 + 900 * d(), r = 1.1 + 3 * d() * d(), edge = d() < .6; lathe(m, arc(0, 0, r, 0, 90, 5, r * .42), S.moss, 14, [x, capAt(x) - (edge ? .55 : .1), edge ? z + .5 + 1.4 * d() : z - 24 * d()]); } return m;
}
// One leaf: a folded, drooping blade.
function leaf(m, at, along, up_, long, hue, sway) {
  const x = unit(cross(along, up_)), n = cross(x, along), rows = Array.from({ length: 8 }, (_, i) => { const v = i / 7, w = long * .30 * sin(PI * v ** .78) ** .85 + .02, c = add(add(at, along, long * (v - .10 * v * v)), n, -long * .22 * v * v); return [add(add(c, x, -w), n, w * .30), c, add(add(c, x, w), n, w * .30)]; });
  return rings(m, rows, (p, i, j) => [j - 1 + 4 * floor(hue * 15), i / 7 + 2 * 15, S.leaf, 30 + sway], false);
}
// The branch that hangs into the window.
function branch() {
  const m = net(), d = dice(90125), line = round_([[-520, 100, -308], [-462, 82, -302], [-410, 70, -297], [-366, 63, -293], [-332, 61, -290], [-304, 57, -289]], 8); tube(m, line, (u) => 1.7 * (1 - u) + .22, S.bark, 9);
  for (let i = 5; i < line.length - 1; i++) { const q = line[i], s = i % 2 ? 1 : -1, end = add(q, [16 + 14 * d(), -5 - 13 * d() + (s > 0 ? 6 : -2), s * (6 + 14 * d())]), twig = round_([q, add(mix(q, end, .5), [0, 2.4, 0]), end], 6); tube(m, twig, (u) => .42 * (1 - u) + .10, S.bark, 6);
    for (let j = 2; j < twig.length; j++) for (let e = 0; e < (j === twig.length - 1 ? 3 : 1 + (d() < .45)); e++) { const o = (j + e) % 2 ? 1 : -1, dir = unit([.55 + .6 * d(), -.45 - .5 * d() + (d() < .2 ? .7 : 0), o * (.35 + .8 * d())]); leaf(m, twig[j], dir, unit([-.3 + .8 * (d() - .5), 1, .6 * (d() - .5)]), 5.4 + 3.4 * d(), d(), .22 + .2 * d()); } } return m;
}
// A crown is a heap of balls; its leaves are small sprays on their skins, and each knows how much crown the sun has to cross to reach it.
function crown(m, balls, count, size, d, part = S.spray) {
  const through = (p, k) => balls.reduce((s, [x, y, z, r]) => { const c = [x - p[0], y - p[1], z - p[2]], b = dot(c, k), q = r * r - (dot(c, c) - b * b); if (q <= 0) return s; const h = sqrt(q); return s + max(0, b + h) - max(0, b - h); }, 0), R = balls[0][3];
  for (let i = 0; i < count; i++) {
    const [x, y, z, r] = balls[floor(d() * balls.length)], h = d() * 2 - 1, a = d() * TAU, q = sqrt(1 - h * h), o = [q * cos(a), h, q * sin(a)], p = add([x, y, z], o, r * (.62 + .46 * sqrt(d()))), sun = exp(-through(p, LOW) / R * 1.05), sky = exp(-through(p, [0, 1, 0]) / R * .55);
    const n = unit(add(o.map((v) => v * .9), [d() - .5, d() - .3, d() - .5], 1.3)), along = unit(add(cross(n, [d() - .5, d() - .5, d() - .5]), [0, -.12, 0])), u = unit(cross(along, n)), s = size * (.6 + .8 * d()), base = m.P.length / 3, hue = floor(15 * d());
    for (const [a_, b_] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { m.P.push(...add(add(p, u, a_ * s * .5), along, (b_ - .5) * s)); m.N.push(...n); m.X.push(a_ + 4 * hue, b_ + 2 * floor(15 * sun + .5), part, 2 * floor(15 * sky + .5) + .9); } m.T.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  } return m;
}
function tree(seed) {                                                                   // some six metres; the foot of the trunk is 0
  const m = net(), d = dice(seed), balls = [[0, 330, 0, 95]]; for (let i = 0; i < 46; i++) { const a = i * 2.39996, h = d(), r = (.35 + .65 * sqrt(d())) * 215 * sqrt(1 - (h * 1.5 - .62) ** 2 * .8); balls.push([r * cos(a), 165 + 330 * h - r * .16, r * sin(a), 38 + 30 * d()]); }
  tube(m, round_([[0, -12, 0], [4, 50, 2], [-3, 120, -3], [4, 210, 0], [0, 330, 3]], 5), (u) => 15 - 11 * u + 7 * exp(-u * 18), S.bark, 14);
  for (let i = 1; i < 15; i++) { const [x, y, z] = balls[i * 3], q = 105 + 80 * d(); tube(m, round_([[0, q, 0], [x * .4, mix(q, y, .62), z * .4], [x, y, z]], 5), (u) => 5.2 * (1 - u) + .8, S.bark, 7); } return crown(m, balls, 20000, 18, d);
}
function wood(fine) {                                                                   // the far edge of the field; `fine` is the part the last shot sees
  const m = net(), d = dice(31337); for (let i = 0; i < 52; i++) { const x = -15800 + i * 330 + 200 * d(), z = -7600 - 2600 * d(), h = 560 + 520 * d(), w = 230 + 170 * d(), balls = Array.from({ length: 13 }, (_, j) => { const y = d(), a = d() * TAU, r = w * sqrt(1 - y * .85) * (.4 + .5 * d()); return [x + r * cos(a), 80 + h * (.18 + .8 * y), z + r * sin(a), w * (.40 + .24 * d())]; }); if (fine ? i < 27 : i > 8) crown(m, balls, fine ? 1500 : 600, fine ? 60 : 92, d); } return m;
}

// Six mugs, as different as those who drink from them: a round one, a tall one, a cup with a saucer, one with stripes, an enamel one, a very small one.
const MUGS = {
  felt: () => [[[0, .3], [2.7, .2], [3.0, 0], [3.5, .3], [4.7, 2.2], [5.2, 4.6], [4.8, 7.2], [4.2, 8.8], [4.15, 9.3], [3.9, 9.3], [4.4, 7], [4.7, 4.5], [0, 1]], [[4.8, 7.4, 0], [8.6, 8.0, 0], [8.2, 2.4, 0], [4.7, 2.5, 0]], .72],
  pen: () => [[[0, .3], [2.5, .2], [2.8, 0], [3.0, .4], [3.15, 4], [3.6, 9.5], [3.95, 13.0], [3.75, 13.1], [3.4, 9.5], [2.9, 4], [0, 1]], [[3.7, 11.2, 0], [6.6, 11.4, 0], [6.2, 4.0, 0], [3.2, 4.4, 0]], .42],
  bell: () => [[[0, 1.6], [2.0, 1.5], [2.2, 1.0], [2.5, 1.6], [3.7, 3.0], [4.6, 5.2], [5.3, 7.3], [5.15, 7.4], [4.4, 5.2], [3.5, 3.2], [0, 2]], [[4.5, 6.2, 0], [7.3, 6.9, 0], [6.4, 3.0, 0], [3.7, 3.4, 0]], .28],
  tape: () => [[[0, .2], [3.9, .2], [4.0, 0], [4.25, .3], [4.3, 1], [4.3, 9.4], [4.2, 9.7], [4.0, 9.7], [3.9, 9], [3.9, 1], [0, .8]], [[4.2, 8.4, 0], [7.6, 8.4, 0], [7.6, 1.8, 0], [4.2, 1.8, 0]], .62],
  phone: () => [[[0, .2], [3.9, .2], [4.1, 0], [4.4, .4], [4.6, 1.2], [4.75, 7.6], [4.95, 7.7], [5.0, 7.9], [4.85, 8.05], [4.65, 7.9], [4.5, 1.2], [0, .6]], [[4.6, 6.9, 0], [7.9, 7.1, 0], [7.0, 2.2, 0], [4.6, 2.4, 0]], .36],
  mic: () => [[[0, .2], [1.8, .15], [2.0, 0], [2.3, .3], [2.7, 1.8], [2.85, 4.0], [3.0, 5.5], [2.85, 5.6], [2.6, 4], [2.4, 1.8], [0, .6]], [[2.8, 4.6, 0], [4.9, 4.9, 0], [4.5, 1.7, 0], [2.6, 1.8, 0]], .32],
};
function mugOf(who) { const m = net(), [line, ear, r] = MUGS[who](); lathe(m, round_(line, 5), S.cup, 64); tube(m, bend(ear, 1.9, 10), r, S.cup, 12); if (who === "bell") lathe(m, round_([[0, .5], [2.6, .4], [3.0, 0], [3.4, .3], [5.6, .7], [7.4, 1.6], [7.3, 1.8], [5.4, 1.1], [2.4, .9], [0, .9]], 4), S.cup, 64); return m; }
const steam = () => quad(net(), [-1, 0, 0], [1, 0, 0], [-1, 1, 0], [1, 1, 0], S.steam);
// A jacket thrown over the wall: one sheet that goes up behind, across the top and down in front, and the two sleeves.
function jacket() {
  const m = net(), z = YARD[0], top = YARD[1] + 1.1, path = round_([[0, 4, z - 30], [0, top - 1.6, z - 29], [0, top + .2, z - 25], [0, top + .1, z - 10], [0, top + .1, z], [0, top - .9, z + 3.9], [0, top - 5, z + 4.6], [0, -14, z + 4.4], [0, -30, z + 5]], 9), hang = (y) => step(top - 1, top - 22, y);
  const rows = path.map(([, y, q], i) => Array.from({ length: 57 }, (_, j) => { const u = j / 28 - 1, front = q > z + 2 ? 1 : 0, f = hang(y) * front, w = 21 + 1.8 * f, fold = (1.0 + 2.0 * f) * (.6 * sin(u * 9.0 + .8 * sin(y * .11)) + .4 * sin(u * 17 + 2 + y * .07)) * (.35 + .65 * f); return [u * w + 1.2 * sin(i * .35) * f, y + (front ? 0 : .5 * sin(u * 8 + q * .2) + .35 * sin(u * 21)) + (front ? 0 : .45), q + front * (.9 + fold)]; }));
  rings(m, rows, (p, i, j) => [p[0], path[i][2] > z + 2 ? top - path[i][1] : -1, S.cloth, 0], false);
  for (const s of [-1, 1]) { const line = round_([[s * 19, top - 1, z - 3], [s * 21, top - 1.6, z + 4.6], [s * 19.5, top - 11, z + 9.4], [s * 17.5, top - 24, z + 9.2], [s * 18, top - 40, z + 9.5]], 9), sl = net(); tube(sl, line, (u) => 5.0 - 1.2 * u + .45 * sin(u * 34) * step(.25, .4, u), S.cloth, 22); const o = m.P.length / 3; m.P.push(...sl.P); m.N.push(...sl.N); for (let i = 0; i < sl.X.length; i += 4) m.X.push(sl.X[i], sl.X[i + 1], S.cloth, 1); m.T.push(...sl.T.map((v) => v + o)); } return m;
}
const globe = () => rings(net(), Array.from({ length: 33 }, (_, i) => Array.from({ length: 48 }, (_, j) => { const a = i / 32 * PI, b = j / 48 * TAU; return [sin(a) * cos(b), cos(a), sin(a) * sin(b)]; })), () => [0, 0, S.ball, 0]);

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(s); throw new Error(log + text.split("\n").map((l, i) => `${i + 3}: ${l}`).filter((l) => log.includes(`0:${l.split(":")[0]}:`)).join("\n")); } gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full);
    set[name] = (v) => type === gl.FLOAT ? (v.length ? gl.uniform1fv(at, v) : gl.uniform1f(at, v)) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : type === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(at, false, v) : gl.uniform1i(at, v);
  }
  return (...lists) => { gl.useProgram(p); for (const values of lists) for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit_, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); const near = format === gl.DEPTH_COMPONENT32F || format === gl.RGBA32F;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, format === gl.DEPTH_COMPONENT32F ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
function load({ P, N, X, T }) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a); [[P, 3], [N, 3], [X, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW); return () => { gl.bindVertexArray(a); gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0); };
}
const PLACE = `uniform mat3 turn; uniform vec3 at, size; uniform float puff, now;
    vec3 wind(vec3 P, vec4 x) { int k = int(x.z + .5); if (k != ${S.leaf} && k != ${S.spray}) return vec3(0); float a = fract(x.w * .5) * 2., v = k == ${S.leaf} ? .25 + fract(x.y * .5) * 2. : 1.; return a * v * 2.4 * (vec3(sin(now * 1.6 + P.x * .021 + P.y * .03), .35 * sin(now * 2.3 + P.x * .04), .6 * sin(now * 2.1 + P.x * .03)) + .35 * sin(now * vec3(5.1, 6.3, 4.4) + P.yzx * .31)); }`;
const vec = (a) => `vec3(${a.map((v) => v.toFixed(5)).join(", ")})`, num = (v) => v.toFixed(4);
// The light of the room. The sun comes through the windows on the left, which are only a rule (window_); lamps in the ceiling; the six lights.
const LIGHT = `uniform vec3 eye, key, sky, skyCol, mid, sunX, sunY, sunZ, skyX, skyY, skyZ, lampAt[6], lampCol[6]; uniform float reach, lamps, now, garden; uniform vec4 folkAt[2], folkDo[2]; uniform sampler2D dropA, dropB;
    const vec3 SUN = vec3(5.4, 4.3, 3.0);
    float opened(sampler2D map, vec3 P, vec3 n, vec3 L, vec3 X, vec3 Y, vec3 Z) { float e = reach / 1024.; vec3 q = P + n * e * 2.2 + L * e * 1.4 - mid; q = vec3(dot(q, X), dot(q, Y), dot(q, Z)) / reach; if (max(abs(q.x), abs(q.y)) > .995 || abs(q.z) > 1.95) return 1.; return step(.5 - q.z * .25, texture(map, q.xy * .5 + .5).r + .00002); }
    float in_(float x, float a, float b, float w) { return smoothstep(a - w, a + w, x) * smoothstep(b + w, b - w, x); }
    float panes(vec2 q, float w) { float o = max(in_(q.x, -190., -52., w), in_(q.x, -30., 236., w)) * in_(q.y, 6., 168., w), x = abs(fract((q.x + 30.) / 44.4) - .5) * 44.4; return o * smoothstep(22.2 - 1.6 + w, 22.2 - 1.6 - w, x) * smoothstep(1.4 - w, 1.4 + w, abs(q.y - 104.)); }
    // The people outside are never drawn. Each is a flat figure between the sun and the place P, and only takes the light away:
    // folkAt is where (x, z), the ground there, how far the legs are apart; folkDo is how high it jumps, both arms (0 hangs, 3.1 is straight up), its size.
    float limb(vec2 p, vec2 a, vec2 b, float r0, float r1) { p -= a; b -= a; float h = clamp(dot(p, b) / dot(b, b), 0., 1.); return length(p - b * h) - mix(r0, r1, h); }
    float folk(vec3 P) {
      if (garden < .5) return 1.; float s_ = 1.; vec2 h = normalize(key.xz); float rise = key.y / length(key.xz);
      for (int i = 0; i < 2; i++) {
        vec4 a = folkAt[i], b = folkDo[i]; vec2 d = P.xz - a.xy; float s = -dot(d, h), x = dot(d, vec2(-h.y, h.x)) / b.w / .58, y = (P.y + s * rise - a.z - b.x) / b.w; if (s < 25. || abs(x) > 85. || y < -4. || y > 235.) continue;
        vec2 q = vec2(x, y); float g = limb(q, vec2(0, 161), vec2(1, 166), 9.6, 10.2); g = min(g, limb(q, vec2(0, 140), vec2(0, 154), 6., 5.)); g = min(g, limb(q, vec2(-13, 137), vec2(13, 137), 7., 7.)); g = min(g, limb(q, vec2(0, 128), vec2(0, 96), 17., 14.));
        for (float e = -1.; e < 2.; e += 2.) { float w = e < 0. ? b.y : b.z; vec2 sh = vec2(e * 18., 137), el = sh + 28. * vec2(e * sin(w), -cos(w)), ha = el + 27. * vec2(e * sin(w + .35 * sin(w) + .15), -cos(w + .35 * sin(w) + .15)); g = min(g, min(limb(q, sh, el, 5.6, 4.6), limb(q, el, ha, 4.4, 4.2))); vec2 hi = vec2(e * 8., 92), kn = hi + 44. * vec2(e * sin(a.w) + .1 * a.w, -cos(a.w)); g = min(g, min(limb(q, hi, kn, 9., 6.5), limb(q, kn, kn + vec2(-5. * a.w, -42.), 6., 4.5))); }
        if (i == 0) g = min(g, limb(q, vec2(-8, 166), vec2(-21, 150. + .55 * b.x), 3.6, 2.2)); if (i == 1) g = min(g, limb(q, vec2(6, 165), vec2(22, 162), 2.4, 1.6));      // a ponytail, a cap
        s_ *= smoothstep(-.8, .8, g); } return s_; }
    float window_(vec3 P) { if (P.z < ${num(ROOM.b - 6)}) return folk(P); vec3 q = P + key * (${num(ROOM.l)} - P.x) / key.x; float leaf = smoothstep(.34, .60, f2(q.zy * vec2(.030, .036) + vec2(now * .02, 3.) + .1 * sin(now * .7 + q.y * .05))); return panes(q.zy, .5) * mix(.16, 1., leaf); }
    // What a ray meets that leaves P: walls, windows, lamps, the table. w: how blurred.
    vec3 around(vec3 P, vec3 d, float w) {
      vec3 far = mix(${vec([ROOM.l, -74, ROOM.b])}, ${vec([ROOM.r, ROOM.top, ROOM.f])}, step(0., d)), t = (far - P) / (d + sign(d + 1e-7) * 1e-6); float s = min(t.x, min(t.y, t.z)); vec3 q = P + d * s, c = vec3(.030, .055, .045) * (.35 + .8 * lamps); w = .6 + w * s;
      if (s == t.y) { if (d.y > 0.) { float p = max(in_(q.z, -72., -44., w), in_(q.z, 44., 72., w)) * in_(q.x, -130., 130., w); c = vec3(.30, .29, .25) * (.25 + lamps) + vec3(9., 8.2, 7.) * p * lamps; } else c = vec3(.05, .03, .028) * (.4 + lamps); }
      else if (s == t.x && d.x < 0.) c = mix(c, vec3(3.4, 4.3, 5.2), panes(q.zy, w)); else if (s == t.z && d.z < 0.) { c = mix(c, vec3(4., 4.4, 4.), in_(q.x, ${num(HOLE[0])}, ${num(HOLE[1])}, w) * in_(q.y, ${num(HOLE[2])}, ${num(HOLE[3])}, w)); c = mix(c, vec3(.5), in_(q.x, ${num(SHOW[0])}, ${num(SHOW[1])}, w) * in_(q.y, ${num(SHOW[2])}, ${num(SHOW[3])}, w)); }
      if (d.y < 0. && P.y > .01) { vec3 g = P - d * P.y / d.y; vec2 o = abs(g.xz) / vec2(${TOP.join(".,")}.); float in1 = smoothstep(1. + w * .02, 1. - w * .02, pow(o.x, 2.7) + pow(o.y, 2.7)); c = mix(c, vec3(.16, .016, .014) * (.3 + .9 * lamps + 1.2 * window_(g)) + .12 * vec3(.5, .7, .6), in1); }
      return c; }
    float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, d = max(dot(n, h), 0.); d = d * d * (a * a - 1.) + 1.; return a * a / (3.14159 * d * d + 1e-7); }
    // c: what it gives back; f0: how it shines from straight on (a metal's own colour); rough: 0 a mirror, 1 chalk.
    vec3 lit(vec3 c, vec3 P, vec3 n, vec3 v, float rough, vec3 f0) {
      float s = window_(P), w_ = s, nl = max(dot(n, key), 0.); if (s * nl > 0.) s *= opened(dropA, P, n, key, sunX, sunY, sunZ); float o = opened(dropB, P, n, sky, skyX, skyY, skyZ), out_ = step(P.z, ${num(ROOM.b - 6)});
      vec3 l = SUN * s * nl + skyCol * o * max(dot(n, sky), 0.) * (1. - out_) + mix(vec3(.050, .060, .056) * (.35 + .65 * lamps) + vec3(.09, .016, .012) * max(-n.y * .5 + .25, 0.) * (.4 + lamps), vec3(.75, 1.0, 1.35) * (.55 + .45 * n.y) * mix(.30, 1., o) * (.18 + .82 * w_) + vec3(.28, .30, .10) * max(-n.y, 0.), out_);
      for (int i = 0; i < 6; i++) { vec3 e = lampAt[i] - P; float d2 = dot(e, e); l += lampCol[i] * max(dot(n, e) / sqrt(d2) * .75 + .25, 0.) * 7. / (d2 + 7.); }
      vec3 f = f0 + (max(vec3(1. - rough), f0) - f0) * pow(1. - max(dot(n, v), 0.), 5.), r = reflect(-v, n); return c * l + f * (mix(around(P, r, rough * rough * 1.1), mix(vec3(.16, .24, .07), vec3(1.4, 1.8, 2.2), smoothstep(-.1, .25, r.y)), out_) * (.35 + .65 * o) + SUN * s * nl * min(ggx(n, v, key, max(rough, .07)), 40.) * .30); }`;
const LENS = `uniform vec3 right, up, ahead; uniform vec4 lens; uniform vec2 jig; vec4 view(vec3 P) { vec3 q = P - eye; float z = dot(q, ahead); vec2 s = vec2(dot(q, right), dot(q, up)) - lens.xy + lens.xy * z / lens.z; return vec4(s / (lens.w * vec2(${num(W / H)}, 1.)) + jig * z, (z * 40002. - 160000.) / 39998., z); }`;
const draw_ = program(`in vec3 a_p, a_n; in vec4 a_x; ${PLACE} uniform vec3 eye; uniform float flip; ${LENS} out vec3 P, N, O, M; out vec4 X;
    void main() { O = a_p * size + a_n * puff * .16; M = a_n; P = turn * O + at; P += wind(P, a_x); N = turn * (a_n / size); X = a_x; vec3 q = P; q.y *= flip; gl_Position = view(q); }`, `
    in vec3 P, N, O, M; in vec4 X; out vec4 ink; uniform float flip, puff, bent, awake; uniform int who; uniform vec3 paint; uniform vec2 screen, tilt; uniform float dim, dicing; uniform mat3 turn; uniform sampler2D twin, show, wallA, wallB; ${NOISE} ${LIGHT}
    void main() {
      if (flip < 0. && P.y < .003 && P.z > ${num(ROOM.b)}) discard;
      vec3 n = normalize(N), v = normalize(vec3(eye.x, eye.y * flip, eye.z) - P), more = vec3(0), c = vec3(.5), f0 = vec3(.04), m = normalize(M); if (dot(n, v) < 0.) { n = -n; m = -m; } float rough = .5; int k = int(X.z + .5); mat3 back = transpose(turn); vec3 glow = who < 6 ? lampCol[who] : vec3(0);
      if (k == ${S.table}) {                                                               // lacquer: deep oxblood under a clear skin, with dust, hairlines and the marks of hands
        float dust = step(.991, h2(floor(P.xz * 7.))) * smoothstep(.5, .1, length(fract(P.xz * 7.) - .5)) * h2(floor(P.xz * 7.) + 9.), smear = smoothstep(.52, .8, f2(P.xz * .11 + 4.)) * (.6 + .4 * n2(P.xz * vec2(1.2, 9.)));
        vec2 w = vec2(n2(P.xz * .16) - .5, n2(P.xz * .16 + 50.) - .5) * .0042 + (vec2(n2(P.xz * 1.9), n2(P.xz * 1.9 + 9.)) - .5) * .0010; n = normalize(vec3(w.x, 1., w.y)); c = vec3(.085, .0048, .0066) * (.93 + .14 * f2(P.xz * .06));
        float nv = max(dot(n, v), .0), f = .045 + .955 * pow(1. - nv, 5.), s = window_(P) * opened(dropA, P, n, key, sunX, sunY, sunZ), o = opened(dropB, P, n, sky, skyX, skyY, skyZ); vec2 at_ = gl_FragCoord.xy / screen; vec2 go = w * vec2(1.2, 2.6) + tilt * (.0016 + .010 * smear);
        vec3 l = SUN * s * key.y + skyCol * o * max(sky.y, 0.) + vec3(.05, .055, .05) * (.35 + .65 * lamps); for (int i = 0; i < 6; i++) { vec3 e = lampAt[i] - P; float d2 = dot(e, e); l += lampCol[i] * 9. / (d2 + 9.); }
        vec2 q = (transpose(phoneTurn) * (P - at_phone)).xy; vec2 b = abs(q) - vec2(3.5, 7.55); float under = length(max(b, 0.)); l += lampCol[${NAMES.indexOf("phone")}] * 16. * exp(-under * .8) * (1. + 1.2 * bent * q.y * .12);
        vec3 r = textureLod(twin, clamp(at_ + go, .002, .998), 0.).rgb; ink = vec4(c * l + (dust * .13 + smear * .008) * l * vec3(1., .96, .9) + r * f * (1. - .25 * smear) + SUN * s * f * min(ggx(n, v, key, .10), 30.) * .25, 1); ink.rgb *= dim; return; }
      if (k == ${S.alu}) { float g = n2(vec2(X.w * 70., X.x * 2.)) - .5; vec2 d = normalize(O.xz + 1e-5); if (X.w < 8.) n = normalize(n + turn * vec3(d.x, 0, d.y) * g * .16); else n = normalize(n + vec3(0, (n2(vec2(P.y * 40., P.x * .3 + P.z * .3)) - .5) * .15, 0)); c = vec3(.17); f0 = vec3(.60, .605, .61); rough = .34; }
      else if (k == ${S.porcelain}) {                                                       // white glaze; slots for the sound; a black window with one white slit, which is its light
        float a = atan(O.x, O.z), x = a * X.w; c = vec3(.56, .565, .55) * (.97 + .05 * n3(O * 1.2)); rough = .13; n = normalize(n + (vec3(n3(O * 1.1), n3(O * 1.1 + 9.), n3(O * 1.1 + 20.)) - .5) * .035);
        float slot = smoothstep(.34, .24, abs(fract(a * 9.549 + .5) - .5) * 1.6) * in_(O.y, .92, 1.62, .05) * step(.42, abs(a)); c *= 1. - .95 * slot; f0 *= 1. - .9 * slot;
        vec2 q = vec2(x, O.y - 3.25 - clamp(O.y - 3.25, -1.05, 1.05)); float l = length(q), on = step(0., O.z), pit = smoothstep(.66, .62, l) * on; c = mix(c, vec3(.006), pit); rough = mix(rough, .8, pit); f0 *= 1. - .8 * pit; n = normalize(n + turn * vec3(x, 0, 0) * in_(l, .60, .72, .03) * on * 1.2);
        q.y = O.y - 3.25 - clamp(O.y - 3.25, -.95, .95); l = length(q); more = glow * on * (9. * smoothstep(.21, .15, l) + .07 * exp(-l * 3.2) * pit + .035 * exp(-l * 1.1) * (1. - pit)); }
      else if (k == ${S.brass}) { c = vec3(.03, .02, .008); f0 = vec3(.86, .60, .26) * (.94 + .08 * n3(O * 3.)); rough = .16; }
      else if (k == ${S.rubber}) { c = vec3(.022, .022, .024) * (.9 + .25 * n3(O * 40.)); n = normalize(n + (vec3(n3(O * 60.), n3(O * 60. + 9.), n3(O * 60. + 20.)) - .5) * .10); rough = .55; f0 = vec3(.035); c += vec3(.030) * pow(1. - max(dot(n, v), 0.), 3.); }
      else if (k == ${S.cream} || k == ${S.front}) {                                        // the recorder's enamel, and its face
        c = vec3(.80, .72, .56) * (.97 + .05 * n2(O.xy * 1.3)); rough = .30; vec2 p = X.xy; vec3 bump = vec3(0);
        if (k == ${S.front}) {
          for (int i = 0; i < 2; i++) { vec2 q = p - vec2(i == 0 ? -3.45 : 3.45, 1.15); float l = length(q), well = smoothstep(3.22, 3.16, l); c = mix(c, vec3(.045, .042, .040), well); bump += vec3(q / max(l, .01), 0) * smoothstep(3.1, 3.17, l) * smoothstep(3.32, 3.24, l) * 1.2; }
          float slot = in_(p.x, -6.3, 1.2, .05) * step(-4.35, p.y) * step(p.y, -2.65), y = fract((p.y + 4.35) / .34) - .5, h = slot * smoothstep(.24, .16, abs(y)); c *= 1. - .96 * h; bump += vec3(0, y, 0) * slot * smoothstep(.40, .24, abs(y)) * smoothstep(.12, .22, abs(y)) * 3.;
          c = mix(c, vec3(.85, .20, .03), in_(p.y, -2.36, -2.26, .015) * in_(p.x, -6.3, 6.4, .02));
          vec2 g = p - vec2(4.3, -3.42); float a = atan(g.y, g.x), l = length(g); if (l < .95) { c = vec3(.05); bump += vec3(cos(a), sin(a), 0) * sin(a * 40.) * .35 * smoothstep(.75, .9, l); c = mix(c, vec3(.9, .85, .75), in_(g.x, -.05, .05, .02) * in_(g.y, .35, .82, .03)); } bump += vec3(g / max(l, .01), 0) * in_(l, .93, 1.02, .02);
          for (int i = 0; i < 4; i++) { vec2 q = abs(p) - vec2(6.75, 4.45); float l = length(q); if (l < .2) { vec2 d = p * vec2(.8, .6) ; float cut = smoothstep(.035, .02, abs(dot(q, normalize(vec2(sign(p.x) * .7, .8 + .3 * sign(p.y)))))); c = vec3(.10) * (1. - .85 * cut); f0 = vec3(.62); rough = .3; } c *= 1. - .6 * in_(l, .19, .23, .015); }
        } n = normalize(n + turn * bump * .5); float chip = smoothstep(.70, .74, f2(O.xy * .9 + O.z * 2. + 30.)) * smoothstep(.93, .99, max(abs(m.x), 0.) + .2 * n3(O * 6.)); c = mix(c, vec3(.2, .19, .18), chip * .6); }
      else if (k == ${S.chrome}) { c = vec3(.02); f0 = vec3(.80, .81, .82) * (.96 + .05 * n3(O * 3.)); rough = .10; }
      else if (k == ${S.reel}) { float a = atan(O.z, O.x), w = abs(fract(a / 2.0944) - .5) * 2.0944 * X.w; vec2 q = vec2(X.w, w); float open_ = in_(X.w, 1.05, 2.55, .0) * step(w, .80 * X.w - .16); if (open_ > .5) discard; float g = n2(vec2(X.w * 60., a * 2.)) - .5; vec2 d = normalize(O.xz); n = normalize(n + turn * vec3(d.x, 0, d.y) * g * .20); c = vec3(.16); f0 = vec3(.66, .655, .64); rough = .26; float mark = step(abs(a - 1.05), .05) * in_(X.w, 2.65, 2.85, .01); c = mix(c, vec3(.8, .15, .02), mark); f0 *= 1. - mark; }
      else if (k == ${S.pack}) { float g = n2(vec2(length(O.xz) * 46., 1.)) - .5; c = vec3(.055, .026, .016) * (1. + g * .8); vec2 d = normalize(O.xz + 1e-4); n = normalize(n + turn * vec3(d.x, 0, d.y) * g * .5); rough = .33; f0 = vec3(.09, .07, .06); }
      else if (k == ${S.lacquer}) { c = vec3(.80, .43, .02); rough = .14; }
      else if (k == ${S.glass}) {                                                           // the back of the telephone: one round eye, and a thumb has been there
        vec2 p = X.xy; c = vec3(.07, .15, .27) * (.97 + .04 * n2(p * 2.)); rough = .10; f0 = vec3(.05); vec2 q = p - vec2(0, 4.9); float l = length(q); if (l < 1.62) { c = vec3(.012); rough = .05; f0 = vec3(.09); if (l > 1.50) { c = vec3(.1); f0 = vec3(.75); rough = .15; } if (l < .72) { c = vec3(.01, .008, .03); f0 = vec3(.10, .06, .16); n = normalize(n + turn * vec3(q * .9, 0)); } if (abs(l - .74) < .03) c = vec3(.09); }
        vec2 g = mat2(.8, .6, -.6, .8) * (p - vec2(.9, -2.6)); float o = smoothstep(1.2, .8, length(g * vec2(1, .72))), r = sin(length(g * vec2(1, .75) + vec2(0, .5)) * 34. + 2.4 * f2(g * 1.4)); rough += .22 * o * smoothstep(-.2, .7, r) + .06 * smoothstep(.5, .7, f2(p * .5)); }
      else if (k == ${S.felt}) {                                                            // felt, with loose hairs in shells round it, and a light behind it
        vec3 q = O * 9.; float fib = n3(vec3(q.x * 4. + q.y, q.y * .8, q.z * 4.)) * .4 + n3(vec3(q.x * .9, q.y * 5. + q.x, q.z * .9) + 20.) * .4 + n3(q * 5.) * .2; if (puff > 0.) { float hair = n3(O * 17. + 3.) * .55 + n3(O * 41.) * .45; if (hair < .50 + .20 * puff) discard; }
        float seam = in_(X.x, 1.5708 + 1.6, 1.5708 + 1.63, .006); c = mix(vec3(.55, .27, .035), vec3(.76, .43, .09), fib) * (.75 + .5 * fib) * (1. - .7 * seam); if (h3(floor(O * 14.)) > .988) c = vec3(.75, .62, .42); n = normalize(n + (vec3(n3(O * 13.), n3(O * 13. + 9.), n3(O * 13. + 30.)) - .5) * .42); rough = .95; f0 = vec3(.0); c += c * pow(1. - max(dot(n, v), 0.), 3.) * .8;
        float band = exp(-pow((O.y - 2.6) / .72, 2.)), a = 1. + bent * 1.4 * O.x / 5.9; more = glow * band * max(a, .1) * (.30 + 1.1 * fib) * 1.7; }
      else if (k == ${S.leather}) { c = vec3(.055, .030, .020) * (.7 + .6 * n2(O.xy * 14.)); rough = .5; vec2 p = X.xy; float e = max(abs(p.x) - .62, abs(p.y) - 1.12); c = mix(c, vec3(.7, .5, .25), in_(e, -.06, .0, .02) * step(.4, fract((p.x + p.y) * 4.))); }
      else if (k == ${S.glaze}) { float a = atan(O.z, O.x), drip = 5.9 + 1.2 * n2(vec2(a * 3., 1.)) + .7 * n2(vec2(a * 9., 5.)), up_ = smoothstep(drip - .08, drip + .12, O.y); c = mix(vec3(.60, .50, .38) * (.85 + .3 * n3(O * 5.)), vec3(.55, .66, .62), up_); float sp = smoothstep(.76, .80, n3(O * 7.)); c = mix(c, vec3(.13, .07, .04), sp * .8); rough = mix(.62, .13, up_); n = normalize(n + (vec3(n3(O * 1.7), n3(O * 1.7 + 9.), n3(O * 1.7 + 20.)) - .5) * .06); if (O.y < .25) c = vec3(.35, .2, .13); }
      else if (k == ${S.coffee}) { c = vec3(.022, .010, .005); rough = .06; }
      else if (k == ${S.mesh}) { float a = atan(O.z, O.x) * 5., b = O.y * 13.; vec2 e = fract(vec2(a + b * .5, a - b * .5) * 1.3) - .5; float h = smoothstep(.36, .28, max(abs(e.x), abs(e.y))); c = vec3(.10) * (1. - .9 * h); f0 = vec3(.55, .54, .52) * (1. - .95 * h); rough = .3; }
      else if (k == ${S.lamp}) { c = vec3(.05); rough = .2; more = glow * 2.0 * (1. + bent * .4 * m.x); }
      else if (k == ${S.chair}) { float s = X.y, l = X.w; vec2 q = vec2(max(abs(X.x) - 5.2, 0.), s - (l - 7.5)); if (length(q) < 1.55) discard; c = paint * (.93 + .12 * n2(P.xy * .4)); rough = .42; }
      else if (k == ${S.key}) { c = vec3(.10, .095, .09); rough = .4; } else if (k == ${S.orange}) { c = vec3(.88, .17, .02); rough = .32; }
      else if (k == ${S.wall}) {                                                            // half-round slats, stained green
        float x = abs(n.z) > .5 ? P.x : P.z, u = x / 3.4, e = fract(u) - .5; c = vec3(.033, .086, .064) * (.84 + .3 * h2(vec2(floor(u), 3.))) * (.95 + .10 * n2(vec2(x * 3., P.y * .05))); if (abs(n.z) > .5) { vec2 q = vec2((fract(P.x / 74. + .12) - .5) * 74., 196. - P.y); float cone = exp(-pow(q.x / (9. + q.y * .30), 2.)) * exp(-q.y * .0115); more = c * lamps * vec3(2.6, 2.2, 1.6) * cone * (.8 + .5 * cos(e * 3.)); } c *= smoothstep(.50, .40, abs(e)) * .85 + .15; more *= smoothstep(.50, .40, abs(e)); n = normalize(n + (abs(n.z) > .5 ? vec3(e * 1.5, 0, 0) : vec3(0, 0, e * 1.5))); rough = .6; f0 = vec3(.018); }
      else if (k == ${S.floor}) { c = vec3(.075, .060, .055) * (.8 + .4 * n2(P.xz * 2.)); rough = .9; f0 = vec3(.01); }
      else if (k == ${S.screen}) { vec3 s = texture(show, X.xy).rgb; ink = vec4(s * mix(.42, .95, lamps) * awake + around(P, reflect(-v, n), .1) * .015, 1); return; }
      else if (k == ${S.frame}) { c = vec3(.030, .032, .034); rough = .55; f0 = vec3(.012); }
      else if (k == ${S.stone}) {                                                          // the wall, laid once, by mason: colour with the shade in its joints, and which way it faces
        vec2 u = vec2((P.x + 690.) / 420., (P.y + 88.) / 100.); vec4 a = texture(wallA, u), b = texture(wallB, u); vec3 g = b.xyz * 2. - 1.; n = normalize(vec3(g.xy, max(g.z, .05))); c = a.rgb * a.rgb; rough = 1.; f0 = vec3(0); vec3 L_ = lit(c, P, n, v, rough, f0); float sunny = a.a; vec3 S_ = c * SUN * window_(P) * max(dot(n, key), 0.) * opened(dropA, P, vec3(0, 0, 1), key, sunX, sunY, sunZ); ink = vec4(max(L_ - S_ * (1. - sunny), 0.) * mix(1., .5, b.a), 1); return; }
      else if (k == ${S.cap} || k == ${S.moss}) {
        vec3 q = O * .9; float a = n3(q), b = n3(q * 2.7 + 5.), e = n3(q * 7. + 9.); vec3 g = vec3(n3(q * 1.3 + 11.), n3(q * 1.3 + 23.), n3(q * 1.3 + 37.)) + .7 * vec3(n3(q * 4.1 + 1.), n3(q * 4.1 + 13.), n3(q * 4.1 + 27.)) - .85;
        c = mix(vec3(.40, .315, .205), vec3(.55, .47, .34), a) * (.72 + .5 * b) * (.86 + .2 * e); c = mix(c, vec3(.62, .60, .50), smoothstep(.64, .70, n3(O * .55 + 40.)) * smoothstep(.35, .6, b)); c = mix(c, vec3(.60, .36, .07), smoothstep(.70, .76, n3(O * .8 + 60.)) * .7);
        float green = k == ${S.moss} ? 1. : smoothstep(.52, .62, n3(O * .16 + 4.) * .75 + .25 * b) * smoothstep(-.2, .6, n.y); c = mix(c, mix(vec3(.045, .085, .012), vec3(.20, .27, .035), e * .6 + b * .5), green); n = normalize(n + g * mix(.55, .95, green)); rough = 1.; f0 = vec3(0); }
      else if (k == ${S.grass}) {                                                          // a bank in the sun, with daisies; the tree's shade lies on it, and that of whoever jumps
        float d = length(P - eye); vec2 q = P.xz * vec2(.13, .05); float a = f2(P.xz * .006 + 3.), b = n2(vec2(P.x * .42, P.y * .30 + P.z * .05)), e = n2(vec2(P.x * 1.1 + P.y * .3, P.z * .13)); c = mix(vec3(.085, .165, .022), vec3(.25, .31, .055), a * .55 + b * .30 + e * .25); c *= .62 + .5 * b + .30 * e; c = mix(c, vec3(.33, .30, .10), smoothstep(.55, .8, f2(P.xz * .011 + 20.)) * .45);
        vec2 f = floor(P.xz / 13.), w = P.xz / 13. - f - .5 - .5 * (vec2(h2(f), h2(f + 7.)) - .5); if (h2(f + 31.) > .86 - .10 * a && length(w * vec2(1.9, .55)) < .13) c = h2(f + 3.) > .35 ? vec3(.85) : vec3(.85, .62, .05);
        vec3 T = ${vec([-1498, 163, -696])} - P; float far = length(T - key * dot(T, key)), hole = f2(P.xz * .022 + vec2(now * .05, 0.)) , shade = smoothstep(75., 140., far + 130. * (hole - .5)); float s = folk(P) * shade; n = normalize(vec3(n2(P.xz * .3) - .5, 2.2, 1.0 + n2(P.xz * .3 + 9.) - .5));
        vec3 l = c * (SUN * s * (max(dot(n, key), 0.) * 1.05 + .10) + vec3(.62, .85, 1.0) * .78); ink = vec4(mix(l, vec3(1.05, 1.35, 1.5), 1. - exp(-max(d - 1500., 0.) / 60000.)), 1); return; }
      else if (k == ${S.leaf} || k == ${S.spray}) {
        float hue = floor((X.x + 2.) / 4.), u = X.x - 4. * hue, sun = floor(X.y * .5), w = X.y - 2. * sun, open_ = floor(X.w * .5) / 15.; hue /= 15.; sun /= 15.; vec3 g = normalize(N); float vein;
        if (k == ${S.spray}) { float a = abs(u), e = w * 3.6 - a * 1.25 + (u > 0. ? .5 : 0.), i = floor(e), l = e - i - .5; if (i < 0. || i > 2. || abs(l) > .44 * pow(max(sin(3.14159 * clamp(a * 1.02, 0., 1.)), 0.), .7)) discard; vein = 1. - .25 * smoothstep(.08, .02, abs(l)); g = normalize(g + turn * vec3(l * 1.3, .2, l)); }
        else { float a = abs(u), e = abs(fract(w * 7. - a * 1.5) - .5); vein = 1. - .30 * smoothstep(.07, .02, a) - .16 * smoothstep(.12, .03, e) * step(.05, a) + .10 * n2(vec2(u, w) * 26.); sun *= opened(dropA, P, n, key, sunX, sunY, sunZ); }
        float d = length(P - eye), nl = dot(g, key), nv = dot(g, v), s = sun * folk(P); bool lit_ = nl * nv > 0.; vec3 up_ = mix(vec3(.050, .118, .016), vec3(.125, .185, .024), hue), thru = mix(vec3(.16, .34, .018), vec3(.46, .52, .030), hue);
        if (k == ${S.leaf}) thru *= mix(.72, 1.25, vein); up_ *= vein; vec3 l = SUN * s * abs(nl) * (lit_ ? up_ : thru * .62) + SUN * s * .05 * thru + up_ * vec3(.75, 1.0, 1.25) * (.25 + .95 * open_) + thru * .10 * open_; if (lit_) l += SUN * s * abs(nl) * min(ggx(nv < 0. ? -g : g, v, key, .42), 6.) * .035;
        l += vec3(.75, .95, 1.15) * .05 * open_ * pow(1. - abs(nv), 3.); ink = vec4(mix(l, vec3(1.05, 1.35, 1.5), 1. - exp(-max(d - 1500., 0.) / 60000.)), 1); return; }
      else if (k == ${S.bark}) { float a = n2(vec2(X.x * 5., P.y * .12 + P.x * .05)), b = n2(vec2(X.x * 14., P.y * .3)); c = vec3(.16, .115, .075) * (.45 + .8 * a) * (.7 + .5 * b); n = normalize(n + (vec3(a, b, a) - .5) * .7); rough = 1.; f0 = vec3(0); }
      else if (k == ${S.sky}) { vec2 q = P.xy * vec2(.00042, .0011); float cloud = smoothstep(.50, .74, f2(q + vec2(now * .004, 3.)) + .10 * f2(q * 5.)); ink = vec4(mix(mix(vec3(1.7, 2.2, 2.7), vec3(.62, 1.35, 2.75), clamp(P.y / 3600., 0., 1.)), vec3(3.1, 3.0, 2.85), cloud * .85), 1); return; }
      else if (k == ${S.cloth}) {                                                          // blue cloth, white at the seams, with the stitches in pairs
        vec2 q = X.xy; float twill = sin((P.x + P.y) * 11.) * .5 + .5, a = f2(P.xy * .16), seam = 9., st; c = mix(vec3(.050, .085, .17), vec3(.12, .175, .29), a * .8 + .2 * twill);
        if (X.w < .5) { seam = min(abs(abs(q.x) - 12.5), abs(q.y - 9.)); if (q.y > 9.) seam = min(seam, abs(q.x)); } else { seam = min(abs(sin(q.x * .5)) * 9., abs(q.y - 38.) * .9); } st = abs(seam - .55); c = mix(c, vec3(.33, .40, .50), smoothstep(.7, .1, seam) * .22); c = mix(c, vec3(.75, .48, .16), smoothstep(.16, .06, st) * step(.35, fract((P.x + P.y) * .9)) * .8); c *= smoothstep(.0, .14, seam) * .6 + .4;
        n = normalize(n + (vec3(n3(P * .9), n3(P * .9 + 9.), n3(P * .9 + 30.)) - .5) * .35); rough = 1.; f0 = vec3(.0); }
      else if (k == ${S.steam}) { float y = X.y, z = now * .55; vec2 q = vec2(O.x + 2.2 * (n2(vec2(O.y * .16 - z, 3.)) - .5) * (.3 + y * 1.6) * 1.6, O.y * .20 - z * 1.3); float a = n2(q * vec2(.42, .55) + 4.) * .75 + n2(q * vec2(1.0, 1.2) + 9.) * .25, thick = smoothstep(.34, .80, a) * smoothstep(3.4 + 2.2 * y, .4, abs(q.x)) * smoothstep(0., .10, y) * smoothstep(1., .30, y) * .75; if (fract(h2(gl_FragCoord.xy) + dicing) > thick) discard; ink = vec4(vec3(2.5, 2.45, 2.3) * (.35 + .65 * folk(P)), 1); return; }
      else if (k == ${S.cup}) {
        int style = int(bent + .5); c = paint; rough = .2; float a = atan(O.z, O.x);
        if (style == 0) { float sp = smoothstep(.72, .78, n3(O * 3.4)); c = mix(c * vec3(.80, .66, .5), c, smoothstep(2.0, 3.2, O.y + 1.2 * n2(vec2(a * 4., 1.)))); c = mix(c, vec3(.20, .09, .02), sp * .7); if (O.y > 9.0) c = vec3(.30, .16, .05); rough = .42; }
        else if (style == 1) { c = mix(c, c * .55, smoothstep(.10, .02, abs(fract(a * 3.8197) - .5)) * step(1., O.y)); rough = .15; }
        else if (style == 2) { c = vec3(.80, .81, .80); if (O.y > 7.1 && X.w > 4. || (O.y < 2. && X.w > 6.9)) { c = vec3(.03, .02, .008); f0 = vec3(.86, .60, .26); } rough = .10; }
        else if (style == 3) { float y = O.y; vec3 d_ = c * .28; c = mix(c, d_, in_(y, 5.7, 7.1, .04) + in_(y, 4.7, 5.2, .04)); c = mix(c, vec3(.82, .70, .48), in_(y, 3.4, 4.2, .04)); rough = .2; }
        else if (style == 4) { float sp = smoothstep(.77, .81, n3(O * 4.5 + 3.)); c = mix(c * .55, vec3(.75, .80, .85), sp); if (O.y > 7.55) c = vec3(.016, .02, .035); if (n3(O * 1.3 + 8.) > .80) c = vec3(.03, .025, .02); rough = .12; }
        else { c = mix(c, vec3(.85, .80, .78), step(4.1, O.y + .35 * sin(a * 9.))); rough = .18; } }
      else if (k == ${S.ball}) { float b = 0.; vec3 q = normalize(O); vec3 a = abs(q); float d = max(max(dot(q, normalize(vec3(sign(q.x) * 1., 0, sign(q.z) * 1.618))), dot(q, normalize(vec3(sign(q.x) * 1.618, sign(q.y) * 1., 0)))), dot(q, normalize(vec3(0, sign(q.y) * 1.618, sign(q.z) * 1.)))); b = smoothstep(.935, .945, d); c = mix(vec3(.88), vec3(.03), b); rough = .4; }
      else if (k == ${S.plain}) { c = paint; }
      vec3 done = lit(c, P, n, v, rough, f0); ink = vec4(done * (P.z > ${num(ROOM.b - 6)} ? dim : 1.) + more, garden > .5 && P.z > -100. ? .5 : 1.); }`.replace("uniform sampler2D twin,", "uniform vec3 at_phone; uniform mat3 phoneTurn; uniform sampler2D twin,"));
const drop = program(`in vec3 a_p, a_n; in vec4 a_x; ${PLACE} uniform vec3 mid, sunX, sunY, sunZ; uniform vec2 shake; uniform float reach; out vec4 X; out vec3 O; void main() { O = a_p * size; vec3 q = turn * O + at; q += wind(q, a_x) - mid; X = a_x; gl_Position = vec4(vec2(dot(q, sunX), dot(q, sunY)) / reach + shake, -dot(q, sunZ) / reach * .5, 1); }`,
  `in vec4 X; in vec3 O; void main() { int k = int(X.z + .5); if (k == ${S.chair}) { vec2 q = vec2(max(abs(X.x) - 5.2, 0.), X.y - (X.w - 7.5)); if (length(q) < 1.55) discard; } }`);
// The words, mirrored in the table: a pane in the air, as far off as whoever says them.
const sign = program(`in vec3 a_p; uniform vec3 eye; uniform vec4 box; uniform float away, flip; ${LENS} out vec2 U; void main() { U = mix(box.xy, box.zw, vec2(gl_VertexID & 1, gl_VertexID >> 1)); vec2 s = vec2(U.x * 2. - 1., 1. - U.y * 2.) * lens.w * vec2(${num(W / H)}, 1.); vec3 q = eye + (ahead + right * s.x + up * s.y) * away; U.y = q.y > .02 ? U.y : 9.; q.y *= flip; gl_Position = view(q); }`, `in vec2 U; uniform sampler2D words; uniform float strong; out vec4 ink; void main() { vec4 w = texture(words, U); ink = vec4(pow(w.rgb, vec3(2.2)) * strong, w.a * .8); }`);
const FULL = `void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`;
const sum = program(FULL, `uniform sampler2D from; uniform float part, soft, dicing; out vec4 ink;
    // What stands before the lens and out of focus is softened once more in each picture, or its bright rims would show as so many thin lines.
    void main() { ivec2 u = ivec2(gl_FragCoord.xy); vec4 c = min(texelFetch(from, u, 0), 6.); if (soft > .3) { vec3 all = c.rgb; float near_ = step(c.a, .7); for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996 + dicing * 6.2832, r = soft * sqrt((float(i) + .5) / 16.); vec4 d = min(texelFetch(from, clamp(u + ivec2(round(r * vec2(cos(a), sin(a)))), ivec2(0), ivec2(${W - 1}, ${H - 1})), 0), 6.); all += d.rgb; near_ += step(d.a, .7); } if (near_ > .5) c.rgb = all / 17.; } ink = vec4(c.rgb * part, 1); }`);
const copy = program(FULL, `uniform sampler2D from; out vec4 ink; void main() { vec3 c = vec3(0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += min(texelFetch(from, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb, 8.); ink = vec4(c / 16., 1); }`);
const develop = program(FULL, `uniform sampler2D from, glow, words; uniform float seed, bright; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .55), b = max(x - .55, 0.); return a + .43 * (1. - exp(-b / .62)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * bright, g = vec3(0); for (int i = 1; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb * bright - .85, 0.) * .06; c += g * vec3(1, .95, .88);
      vec2 d = u - .5; c *= 1. - .38 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = max(mix(vec3(l), c, .93), 0.); c = pow(c, vec3(1. / 2.2)); c = c * vec3(.97, .96, .94) + vec3(.024, .024, .030);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .052 * (.5 + 2.4 * l * (1. - l)); ink = vec4(c, 1); }`);

// The wall is laid once, 420 cm by 100: stones of all sizes between crooked joints, with moss; then the shade the sun throws into the joints is worked out along it.
// In small tiles, and the card is waited for after each: it is shared, and one long draw would hold up everybody.
const mason = program(FULL, `uniform float way; uniform vec3 low; out vec4 ink; ${NOISE}
    vec4 stones(vec2 p) { vec2 q = p / vec2(17.5, 10.) + (vec2(n2(p * .10), n2(p * .10 + 30.)) - .5) * .55; q.x += .5 * mod(floor(q.y), 2.); vec2 i = floor(q); float a = 9., b = 9.; vec2 id = vec2(0); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y); vec2 w = vec2(mod(c.x, 24.), c.y), o = c + .5 + .62 * (vec2(h2(w), h2(w + 19.)) - .5); vec2 d = abs(q - o); float l = pow(pow(d.x, 3.2) + pow(d.y * 1.05, 3.2), 1. / 3.2); if (l < a) { b = a; a = l; id = w; } else b = min(b, l); } return vec4(b - a, id, a); }
    float height(vec2 p) { vec4 s = stones(p); float e = smoothstep(.02, .26, s.x), r = h2(s.yz + 3.); vec2 g = vec2(h2(s.yz + 5.), h2(s.yz + 8.)) - .5; return e * (1.7 + 1.5 * r + dot(g, sin(p * .21 + s.yz)) * .8) + e * (.55 * n2(p * .55) + .32 * n2(p * 1.5 + 9.) + .16 * n2(p * 4. + 3.)) + (1. - e) * .25 * n2(p * 1.2); }
    void main() { vec2 p = gl_FragCoord.xy / vec2(4096., 1024.) * vec2(420., 100.); float h = height(p); vec4 s = stones(p); float e = smoothstep(.02, .26, s.x), moss = smoothstep(.57, .70, f2(p * .045 + 2.) * .72 + .30 * n2(p * .5) + .24 * (1. - e) - .05 + .0011 * (p.y - 60.));
      if (way < .5) { vec3 c = mix(vec3(.36, .275, .175), vec3(.56, .455, .30), h2(s.yz + 1.)); c = mix(c, vec3(.42, .40, .36), step(.72, h2(s.yz + 2.)) * .3); c = mix(c, vec3(.50, .27, .13), step(.86, h2(s.yz + 4.)) * .7); c *= (.70 + .30 * n2(p * .8) + .28 * n2(p * 2.6)); c = mix(c, vec3(.64, .62, .52), smoothstep(.62, .68, f2(p * .16 + 30.)) * .75); c = mix(c, vec3(.60, .34, .06), smoothstep(.66, .71, f2(p * .22 + 60.)) * .65); c *= .48 + .52 * e; c = mix(c, mix(vec3(.040, .080, .012), vec3(.19, .25, .035), n2(p * 1.8) * .6 + .5 * n2(p * 5.)), moss);
        float o = 1.; for (int i = 1; i < 26; i++) { float t = float(i) * .30; o = min(o, smoothstep(-.25, .10, h + t * low.z * .95 - height(p + t * low.xy))); } ink = vec4(sqrt(c), o); }
      else { float w = .12; vec2 g = vec2(height(p + vec2(w, 0)) - height(p - vec2(w, 0)), height(p + vec2(0, w)) - height(p - vec2(0, w))) / (2. * w); vec3 m = vec3(n2(p * 3.3), n2(p * 3.3 + 40.), 0) + vec3(n2(p * 8.), n2(p * 8. + 40.), 0) - vec3(1, 1, 0); vec3 n = normalize(vec3(-g * .75, 1.) + m * moss * 1.1); ink = vec4(n * .5 + .5, 1. - smoothstep(0., .22, s.x)); } }`);
const laid = (unit_, way) => { const b = board(4096, 1024, unit_, gl.RGBA8, false, 9); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); const rough_ = gl.getExtension("EXT_texture_filter_anisotropic"); if (rough_) gl.texParameteri(gl.TEXTURE_2D, rough_.TEXTURE_MAX_ANISOTROPY_EXT, 8); return () => { into(b); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(empty); mason({ way, low: LOW }); gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < 1024; y += 256) for (let x = 0; x < 4096; x += 256) { gl.scissor(x, y, 256, 256); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0 + unit_); gl.generateMipmap(gl.TEXTURE_2D); gl.finish(); }; };

const things = { bell: load(bell()), felt: load(felt()), tape: load(tapes()), reel: load(reel()), pack: load(pack()), stand: load(stand()), pen: load(pen()), phone: load(phone()), mug: load(mug()), mic: load(mic()), chair: load(chair()), table: load(table()), room: load(room()), yard: load(yard()), caps: load(caps()), branch: load(branch()), tree: load(tree(2024)), tree2: load(tree(515)), wood: load(wood(true)), wood2: load(wood(false)), jacket: load(jacket()), steam: load(steam()), ...Object.fromEntries(Object.keys(MUGS).map((w) => [`mug_${w}`, load(mugOf(w))])), ball: load(globe()) };
const dropA = board(2048, 2048, 0, gl.DEPTH_COMPONENT32F), dropB = board(1024, 1024, 1, gl.DEPTH_COMPONENT32F), twin = board(W / 2, H / 2, 2, gl.RGBA16F, true), look = board(W, H, 3, gl.RGBA16F, true), film = board(W, H, 4, gl.RGBA32F), glow = board(W / 4, H / 4, 5, gl.RGBA16F, false, 7), empty = gl.createVertexArray(); laid(8, 0)(); laid(9, 1)();
const words = new OffscreenCanvas(W, H), ink = words.getContext("2d"), show = new OffscreenCanvas(1664, 936), pane = show.getContext("2d");
for (const [u, near] of [[6, 0], [7, 1]]) { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); }

// ---------------------------------------------------------------- what stands where

const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], times = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[i + 3] * y + m[i + 6] * z);
const yaw = (a) => [cos(a), 0, -sin(a), 0, 1, 0, sin(a), 0, cos(a)], pitch = (a) => [1, 0, 0, 0, cos(a), sin(a), 0, -sin(a), cos(a)], roll = (a) => [cos(a), sin(a), 0, -sin(a), cos(a), 0, 0, 0, 1], both = (a, b) => [0, 3, 6].flatMap((i) => times(a, b.slice(i, i + 3)));
const CHAIRS = [[-62, -76, .14], [-4, -82, -.10], [58, -74, -.34], [-128, 6, 1.45], [134, -14, -1.72], [-34, 104, 3.0], [70, 112, 3.5]], RUST = [.115, .024, .009];
const penTurn = (t) => both(roll(-.20 - .22 * side("pen", t)), pitch(.10));
// Which way the bell looks: at the felt speaker, at the telephone, at the pen, and in the long pause to one side and the other.
const nod = (t) => t < WHO ? 0 : t < MUTE ? -.55 * step(WHO + .95, WHO + 1.2, t) : t < SENT ? .62 * step(MUTE + 1.15, MUTE + 1.42, t) : t < TAPE ? -1.32 : .62 * side("bell", t);
const PHONE = both(yaw(.42), pitch(-PI / 2)), TAPE_ = yaw(-.12), MICAT = [2.9, 9.35, 2.75];
const lampOf = (who, t) => { const p = CROWD[who].at; return who === "pen" ? add(add(p, [0, 2.75, 0]), times(penTurn(t), [0, 13.4, 0])) : add(p, who === "bell" ? times(yaw(nod(t)), [0, 3.3, 5.6]) : who === "felt" ? [0, 2.8, 6.2] : who === "phone" ? [0, 1.0, 0] : who === "tape" ? times(TAPE_, [5.9, 2.1, 2.1]) : add(MICAT, times(yaw(.55), [0, -.45, .7]))); };
const poleOf = (who, t) => { const p = CROWD[who].at; return who === "pen" ? lampOf(who, t) : add(p, who === "bell" ? [0, 8.5, 0] : who === "felt" ? [0, 8.8, 0] : who === "phone" ? [0, .9, 0] : who === "tape" ? times(TAPE_, [5.9, 10.7, 0]) : add(MICAT, [0, 1.4, 0])); };   // where the pole of the words stands
const TREE = [-1262, bank(-1180) - 5, -1180], JACKET = -280;                             // outside: the tree on the bank, and where the jacket hangs
const SEATS = [["felt", -429, 2.5], ["pen", -411, .2], ["bell", -388, .5], ["tape", -366, 2.4], ["phone", -346, .4], ["mic", -329, .1]];   // the six mugs: whose, where on the wall, which way the ear points
// The people, who are only shadows: two between us and the wall, one jumps for the ball. x, z, ground, legs apart; jump, arms, size.
// The wall shows 27 cm above the sill, so who stands further off is lower on it: at rest the jumper is just out of sight below the sill, and the jump lifts head and arms into the picture.
function folk(t) {
  const hop = (at, high) => { const q = (t - at) / .62; return q > 0 && q < 1 ? 4 * q * (1 - q) * high : 0; }, reach = step(BALL + .02, BALL + .30, t) * step(BALL + 1.25, BALL + .85, t), h = unit([LOW[0], LOW[2]]);
  const near = (x, s) => [x + s * h[0], YARD[0] + s * h[1]];                             // whose shadow falls at x when they stand s from the wall
  const list = [[near(-388 + 2 * sin(t * 1.1), 223), -74, .10 + .2 * reach, hop(BALL + .14, 24), .3 + 2.6 * reach, .35 + 2.6 * reach, 1.0], [near(-311 + 2.5 * sin(t * .8 + 2), 198), -74, .12, 0, .3 + .25 * sin(t * 2.1), .7 + .5 * sin(t * 1.7), 1.04]];
  return { folkAt: list.flatMap(([[x, z], g, legs]) => [x, z, g, legs]), folkDo: list.flatMap(([, , , up, a, b, size]) => [up, a, b, size]) };
}
function scene(t, k) {
  const out = [], put = (thing, at, turn = ONE, o = {}) => out.push([thing, { at, turn, size: [1, 1, 1], who: 9, paint: [1, 1, 1], puff: 0, bent: 0, ...o }]), of = (who) => ({ who: NAMES.indexOf(who), bent: side(who, t) }), at = (w) => CROWD[w].at;
  put("room", [0, 0, 0]); put("table", [0, 0, 0], ONE, { fixed: 1, bent: side("phone", t) });
  if (!k.yard) {                                                                         // in the last shot nobody sees them
    put("bell", at("bell"), yaw(nod(t)), of("bell")); put("felt", at("felt"), yaw(.25), of("felt")); for (let i = 1; i <= 5; i++) put("felt", at("felt"), yaw(.25), { ...of("felt"), puff: i / 5, thin: 1 });
    put("tape", at("tape"), TAPE_, of("tape")); const stop = WAIT + 1.62, spin = t < stop ? t : stop + .06 * sin((min(t, stop + .5) - stop) * PI * 4) * exp(-(t - stop) * 9); for (const s of [-1, 1]) { const o = add(at("tape"), times(TAPE_, [s * 3.45, 6.65, 1.42])), m = both(TAPE_, both(pitch(PI / 2), yaw(-spin * (s < 0 ? 1.5 : 1.9) + s))), r = s < 0 ? 2.62 - .012 * clock(t) : 1.75 + .018 * clock(t); put("reel", o, m); put("pack", o, m, { size: [r, 1, r] }); }
    put("stand", at("pen"), ONE); put("pen", add(at("pen"), [0, 2.75, 0]), penTurn(t), of("pen")); put("phone", at("phone"), PHONE, of("phone")); }
  put("mug", at("mic"), yaw(.5)); put("mic", add(at("mic"), MICAT), yaw(.55), of("mic"));
  CHAIRS.forEach(([x, z, a], i) => { if (!(k.skip ?? []).includes(i)) put("chair", [x, 0, z], yaw(a), { paint: RUST }); });
  put("caps", [0, 0, 0], ONE, k.yard ? {} : { thin: 1 });
  if (k.yard) {
    SEATS.forEach(([w, x, a], i) => put(`mug_${w}`, [x, capAt(x) + .05, YARD[0] - 9 + 3.5 * sin(i * 2.2)], yaw(a), { paint: linear(CROWD[w].glow).map((v, j) => mix(v, linear(CROWD[w].ink)[j], .45) * .82), bent: i })); put("branch", [0, 0, 0]); put("jacket", [JACKET, 0, 0], ONE, { size: [.8, 1, 1] });
    const cup = SEATS[2], look = yaw(.90); put("steam", [cup[1], capAt(cup[1]) + 7.4, YARD[0] - 9 + 3.5 * sin(4.4)], look, { size: [7, 27, 1], thin: 1 });
    const p = t - BALL; if (p > 0 && p < .9) put("ball", [-408 + 360 * (p - .45), 39.6 - 250 * (p - .45) ** 2, YARD[0] - 60], roll(-p * 9), { size: [11, 11, 11], thin: 1 }); }
  // Far things last, so that whatever hides them is there already. `shut`: no window in this shot; `sky`: no near tree in it.
  if (k.shut) return out; if (!k.sky) put("tree", TREE, ONE, { thin: 1, size: [.5, .5, .5] }); if (!k.sky) put("tree2", [-2960, 60, -2300], ONE, { thin: 1, size: [.8, .8, .8] }); put("yard", [0, 0, 0], ONE, { thin: 1 }); put(k.yard ? "wood" : "wood2", [0, 0, 0], ONE, { thin: 1 }); return out;
}

// ---------------------------------------------------------------- the shots

const from = (eye, to, wide, rest = {}) => { const ahead = unit(sub(to, eye)), right = unit(cross(ahead, [0, 1, 0])); return { eye, ahead, right, up: cross(right, ahead), half: tan(wide * PI / 360), focus: dot(sub(rest.sharp ?? to, eye), ahead), open: .5, bright: 1, mid: [0, 0, 0], reach: 125, ...rest }; };
function shot(t) { const k = shots(t), at = [WHO, MUTE, SENT, TAPE, HERE, WAIT].findIndex((c) => t < c); if (at < 1) return k; const d = [0, WHO, MUTE, SENT, TAPE, HERE][at], go = (t - d) * .45; k.eye = add(k.eye, k.ahead, go); k.focus -= go; return k; }
function shots(t) {
  const p = CROWD, wide = (q) => from([mix(4, 7, q), 23, mix(206, 192, q)], [mix(4, 7, q), mix(35.5, 37, q), -40], 29, { sharp: [0, 5, 0], open: .42, type: .84, sky: 1, skip: [5, 6] });
  if (t < WHO) return wide(t / WHO * .3);
  if (t < MUTE) return from([-10, 9.5, 84], [-22.5, 12.5, 0], 22.5, { sharp: p.felt.at, open: .85, reach: 90, mid: [-30, 0, 0], skip: [5, 6] });
  if (t < SENT) return from([38, 10, 58], [8, 8.4, 6], 27, { sharp: p.phone.at, open: .7, looks: 128, reach: 52, mid: [12, 0, 2], skip: [5, 6] });
  if (t < TAPE) return from([-106, 14, 14], [-46, 14, -13.5], 27, { sharp: p.pen.at, open: .55, reach: 80, mid: [-30, 0, 0], skip: [3, 5, 6], left: 1, shut: 1 });
  if (t < HERE) return from([44, 8.0, 40], [40, 9.6, -9], 27, { sharp: [38, 5, -7], open: .45, reach: 60, mid: [40, 0, 0], skip: [5, 6], shut: 1 });
  if (t < WAIT) return from([78, 12.6, 38], [65.5, 13.6, 10], 25, { sharp: add(p.mic.at, MICAT), open: .4, looks: 128, reach: 60, mid: [60, 0, 0], skip: [4, 5, 6] });
  if (t < WAIT + .85) return from([1, 9, 28], [-9.5, 3.6, -15], 22, { sharp: [-9, 2.5, -10], open: .3, reach: 60, skip: [5, 6], bare: 1 });
  if (t < WAIT + 1.5) return from([-104, 15, 14], [-50, 14, -9.5], 18, { sharp: p.pen.at, open: .4, reach: 80, mid: [-30, 0, 0], skip: [3, 5, 6], bare: 1, shut: 1 });
  if (t < STARE) return from([50, 7.6, 26], [39.5, 6.0, -9], 20, { sharp: [40, 5, -7], open: .3, reach: 60, mid: [40, 0, 0], skip: [5, 6], bare: 1, shut: 1 });
  if (t < OUT) return wide(.3 + .7 * step(STARE - .5, OFF, t));
  const q = step(THERE - .1, THERE + .8, t), eye = [168.3 - .9 * (t - OUT), 16, 80.8 - .7 * (t - OUT)], a = 51.95 * PI / 180; return from(eye, add(eye, [-sin(a), -.004, -cos(a)], 100), 7.3, { focus: 1 / mix(1 / 121, 1 / 700, q), open: mix(.40, .17, q), yard: 1, looks: 160, soft: 6 * q, bright: .60, dim: .42, reach: 132, mid: [-378, 14, -345], skip: [0, 1, 2, 3, 4, 5, 6] });
}
const onFilm = (k, P) => { const q = sub(P, k.eye), z = dot(q, k.ahead); return [W / 2 * (1 + dot(q, k.right) / z / k.half * H / W), H / 2 * (1 - dot(q, k.up) / z / k.half), z]; };

// ---------------------------------------------------------------- the words

let panes = [];
// Chrome sets level type on whole pixels from top to bottom, and slow words would step. A turn of a thousandth, less than a pixel here, lets them glide.
const drift = (text, x, y) => { ink.save(); ink.translate(x, y); ink.rotate(.001); ink.fillText(text, 0, 0); ink.restore(); };
function say(t, k) {
  ink.clearRect(0, 0, W, H); panes = []; const on = SAYS.filter((s) => t >= s.from && t < s.till), heard = (s) => s.lines.map((l) => l.filter((w) => t >= w.at).map((w) => w.text).join(" ")).filter(Boolean), small = t >= WHO && t < WAIT && !k.bare;
  const time = `10:${String(floor(clock(t))).padStart(2, "0")}`, plate = t < WHO, last = t >= THERE + 2.1;
  stage.says([...on.filter((s) => !s.how).flatMap(heard), small ? `${time}. 6 invited, 0 here.` : "", plate ? "Called Off. The calendar that cancels meetings nobody comes to." : last ? "Called Off" : ""].filter(Boolean).join(" "), () => {
    ink.textBaseline = "alphabetic"; ink.textAlign = "left";
    for (const s of on) {
      const c = CROWD[s.who], [x, y, z] = onFilm(k, poleOf(s.who, t)), said = heard(s), n = said.length; const big = parseFloat(c.font.match(/\d+px/)[0]) * (k.type ?? 1), lead = c.lead * (k.type ?? 1), cap = big * .72; ink.font = c.font.replace(/\d+px/, big + "px"); ink.fillStyle = c.ink; const wide = max(...said.map((l) => ink.measureText(l).width)), full = s.lines.length, X = x, top = y - s.dy - (full - 1) * lead - cap;
      ink.fillRect(X - 2, top - 6, 4, y - 12 - top + 6);
      said.forEach((l, i) => { const base = top + cap + i * lead; if (!s.how) return drift(l, X + (s.dx < 0 ? -22 - ink.measureText(l).width : 22), base); let at = X + 22; for (const w of l.split(" ")) { ink.fillRect(at, base - cap * .62, w.length * 34, cap * .34); at += w.length * 34 + 24; } });
      panes.push({ box: [(X - (s.dx < 0 ? wide + 40 : 6)) / W, (top - 20) / H, (X + (s.dx < 0 ? 6 : 60 + max(wide, 300))) / W, y / H], away: z });
    }
    ink.fillStyle = "#cfc8b8"; if (small) { ink.font = `600 40px "${FACE}"`; const X = k.left ? 80 : 1424; ink.fillText(time, X, 1008); ink.font = `500 40px "${FACE}"`; ink.fillText("6 invited, 0 here", X + 136, 1008); }
    if (plate || last) { ink.font = `700 58px "${FACE}"`; const [X, Y] = plate ? [392, 142] : [80, 142]; ink.fillText("Called Off", X, Y); ink.font = `500 40px "${FACE}"`; for (const [i, l] of (plate ? ["The calendar that cancels", "meetings nobody comes to."] : ["Cancels meetings", "nobody comes to."]).entries()) ink.fillText(l, X, Y + 60 + i * 50); }
  });
  if (t < WHO || t >= STARE && t < OUT) screen(t); else { pane.fillStyle = "#2b3336"; pane.fillRect(0, 0, 1664, 936); }        // asleep: the same picture each time, whatever was drawn before
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.activeTexture(gl.TEXTURE6); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words); gl.activeTexture(gl.TEXTURE7); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, show); gl.generateMipmap(gl.TEXTURE_2D);
}
// The calendar on the wall. An hour is 700 high, so the meeting is 525.
function screen(t) {
  const g = pane, done = t >= CUT, y0 = 118, hour = 700, y1 = y0 + hour * .75, m = clock(t) + (t < WHO ? 0 : (t - STARE) * .4);
  const text = (s, x, y, size, ink_, w = 600) => { g.font = `${w} ${size}px "${FACE}"`; g.fillStyle = ink_; g.fillText(s, x, y); return g.measureText(s).width; };
  stage.says(done ? "Tuesday sync Cancelled. 6 people get 45 minutes back, every Tuesday." : "Tuesday sync 6 invited, 0 here", () => {
    g.fillStyle = "#efe9dc"; g.fillRect(0, 0, 1664, 936); g.fillStyle = "#cfc7b6"; for (const h of [0, 1]) g.fillRect(250, y0 + h * hour - 1.5, 1414, 3); text("10:00", 40, y0 + 25, 74, "#1d2f29"); text("11:00", 40, y0 + hour + 25, 74, "#8d8877");
    if (!done) { g.fillStyle = "#17402f"; g.beginPath(); g.roundRect(270, y0 + 8, 1330, y1 - y0 - 8, 22); g.fill(); text("Tuesday sync", 330, y0 + 160, 132, "#fbf6ea", 700); text("Every week, 45 minutes", 330, y0 + 272, 86, "#b5d6c3", 500); text("6 invited, 0 here", 330, y0 + 436, 112, "#fbf6ea", 600);
      const y = y0 + hour * m / 60; g.fillStyle = "#ff5a36"; g.fillRect(250, y - 4, 1414, 8); g.beginPath(); g.arc(250, y, 17, 0, TAU); g.fill(); }
    else { g.strokeStyle = "#9b9583"; g.lineWidth = 5; g.setLineDash([26, 18]); g.beginPath(); g.roundRect(272, y0 + 10, 1326, y1 - y0 - 12, 22); g.stroke(); g.setLineDash([]); text("Cancelled.", 330, y0 + 170, 160, "#17402f", 700); text("6 people get 45 minutes back,", 330, y0 + 312, 83, "#17402f", 600); text("every Tuesday.", 330, y0 + 430, 83, "#17402f", 600); }
  });
}

// ---------------------------------------------------------------- one frame

const frameOf = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; };
const sunAt = (t) => { if (t >= OUT) return LOW; const p = clock(t) / 45, el = mix(21, 26, p) * PI / 180, az = mix(24, 12, p) * PI / 180; return [-cos(el) * cos(az), sin(el), cos(el) * sin(az)]; };        // it goes 12 degrees in 45 minutes
// The light that is not the sun: most looks from a lamp in the ceiling, some from the windows, a few from anywhere.
function heaven(i, k, lamps) { const u = halton(i, 5), v = halton(i, 7), kind = i % 16; if (k.yard && kind % 4 !== 3) { const r = sqrt(u); return [[r * cos(v * TAU), sqrt(1 - u) + .02, r * sin(v * TAU)], [.06, .075, .07]]; } if (kind % 2 === 0 || kind === 1) { const z = i % 4 < 2 ? -58 : 58; return [unit(sub([mix(-130, 130, u), ROOM.top, z + mix(-14, 14, v)], k.mid.map((m, j) => j === 1 ? 0 : m * .8))), [1.55, 1.40, 1.16].map((c) => c * lamps * .85)]; } if (kind % 4 === 3) return [unit([-260, mix(20, 168, u), mix(-180, 230, v)]), [.55, .78, 1.0].map((c) => c * (k.yard ? 2.2 : .8))]; const r = sqrt(1 - u * u); return [[r * cos(v * TAU), u, r * sin(v * TAU)], [.20, .23, .21].map((c) => c * (.4 + .6 * lamps))]; }
function render(t) {
  const k = shot(t), looks = k.looks ?? 64, lamps = t < DARK ? 1 : 0, sunny = sunAt(t);
  const all = { ...k, dropA: 0, dropB: 1, twin: 2, words: 6, show: 7, wallA: 8, wallB: 9, lamps, garden: k.yard ? 1 : 0, dim: k.dim ?? 1, ...folk(t), now: t, at_phone: CROWD.phone.at, phoneTurn: PHONE, awake: t < WHO || t >= STARE ? 1 : .05, lampAt: NAMES.flatMap((w) => lampOf(w, t)), lampCol: NAMES.flatMap((w) => linear(CROWD[w].glow).map((c) => c * level(w, t) * 1.5 + .004 * level(w, t))) };
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.clearColor(0, 0, 0, 1); into(film); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < looks; i++) {
    const r = sqrt((i + .5) / looks) * k.open, a = i * 2.39996, S0 = frameOf(sunny), d = sqrt(halton(i, 2)) * .0075, b = halton(i, 3) * TAU, now = t + halton(i, 17) / 60, key = unit(add(add(sunny, S0[0], d * cos(b)), S0[1], d * sin(b))), [sky, skyCol] = heaven(i, k, lamps), A = frameOf(key), B = frameOf(sky), list = scene(now, k); if (k.yard) Object.assign(all, folk(now));
    Object.assign(all, { now, dicing: halton(i, 2), key, sky, skyCol, sunX: A[0], sunY: A[1], sunZ: A[2], skyX: B[0], skyY: B[1], skyZ: B[2], lens: [r * cos(a), r * sin(a), k.focus, k.half], jig: [(halton(i, 11) - .5) * 2 / W, (halton(i, 13) - .5) * 2 / H], shake: [(halton(i, 11) - .5) * 2 / 1024, (halton(i, 13) - .5) * 2 / 1024], tilt: [cos(b * 3) * sqrt(halton(i, 19)), sin(b * 3) * sqrt(halton(i, 19))] });
    gl.enable(gl.DEPTH_TEST); for (const [b_, F] of [[dropA, A], [dropB, B]]) { into(b_); gl.clear(gl.DEPTH_BUFFER_BIT); drop(all, { sunX: F[0], sunY: F[1], sunZ: F[2] }); for (const [n, set] of list) if (!set.thin && n !== "room") { drop(set); things[n](); } }
    const picture = (flip, scr) => { draw_(all, { flip, screen: scr, twin: flip < 0 ? 3 : 2 }); for (const [n, set] of list) { if (flip < 0 && n === "table") continue; draw_(set); things[n](); } };
    into(twin); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!k.yard) picture(-1, [W / 2, H / 2]);                                                // of the table one sees only a dark corner there
    if (panes.length && !k.yard) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(empty); for (const p of panes) { sign(all, { ...p, flip: -1, strong: 1.1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND); }
    into(look); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); picture(1, [W, H]);
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 3, part: 1 / looks, soft: k.soft ?? 0, dicing: all.dicing }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); if (i % 8 === 7) gl.finish();      // waiting after every picture costs as much as the pictures
  }
  into(glow); gl.bindVertexArray(empty); copy({ from: 4 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE5); gl.generateMipmap(gl.TEXTURE_2D);
  into(null); develop({ from: 4, glow: 5, words: 6, seed: floor(t * stage.fps + .01) % 997, bright: k.bright * 1.12 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  const px = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (gl.isContextLost() || px[0] + px[1] + px[2] === 0) throw new Error("the graphics card gave a black frame");
}
stage.draw((t) => { say(t, shot(t)); render(t); });
