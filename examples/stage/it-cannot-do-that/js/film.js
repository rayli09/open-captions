const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), step = (a, b, x) => soft(ramp(x, a, b));
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the times, in seconds

const MAIL = 3.6, NO1 = 5.2, BELL = 7.6, NO2 = 9.1, MAPS = 11.0, JOIN = 13.7, DARK = 16.8, SHUT = 18.6, CLACK = 19.8, OPEN = 20.9;
const LINES = [                                                                        // the page: [from, letters a second, the line]
  [-1.4, 10, "I took the wrong ferry on purpose."], [MAIL - .4, 17, " The office thinks"], [NO1 - .9, 17, "\nI am at the dentist."], [BELL + .4, 20, " It is very quiet at the dentist."],
  [NO2 + .8, 90, "\nAn island is getting bigger. I will not look"], [MAPS + .05, 17, " up its name."],      // 90 a second is behind an answer, where nobody sees it
  [JOIN + 1.8, 90, "\nA gull has read this far and had no"], [DARK + .02, 15, " notes."], [OPEN + 5.9, 15, "\n\nCan you make it any good?"],
];
const NO = "It cannot do that.";
// What the screen shows: from when, what. "" is the page itself. Every change is a wipe; one marked 1 has taken place behind a cut.
const SHOWN = [[-9, ""], [NO1 + .62, NO], [BELL + .1, "", 1], [NO2 + .72, NO], [MAPS, "", 1], [MAPS + 1.15, NO], [JOIN, "", 1], [JOIN + 1.75, NO], [DARK, "", 1], [DARK + .75, "It is dark at night."], [OPEN + .95, ""]];
const REPLY = [[OPEN + 8.05, "\n" + NO], [OPEN + 9.25, " You did."]];                              // on the page: printed all at once, with no wipe
const typed = (() => { const r = dice(41), out = []; for (const [from, pace, text] of LINES) { let t = from; for (const c of text) { out.push([c, t]); if (c !== "\n") t += (.55 + .9 * r() + (c === " " ? .25 : 0)) / pace; } } for (const [at, text] of REPLY) for (const c of text) out.push([c, at, 1]); return out; })();

// ---------------------------------------------------------------- the machine, in centimetres

const KEY = 1.95, AXIS = [2.62, -6.7], DEEP = 5.6, WIDE = 12.7, PAGE = [11.2, 4.3], LID = [6.55, .03, 1.22];      // the lid: its middle from the axis, its face, its back
const KEYS = []; {
  const row = (z, list) => { let x = -6; for (const k of list) { const [name, u] = Array.isArray(k) ? k : [k, 1]; KEYS.push({ name, u, x: (x + u / 2) * KEY, z: .55 + (z - 1.5) * KEY }); x += u; } };
  row(0, [..."qwertyuiop", ["back", 2]]); row(1, [..."asdfghjkl'", ["return", 2]]); row(2, [["shift", 2], ..."zxcvbnm,.?"]); row(3, [["space", 12]]);
}
const net = () => ({ P: [], N: [], X: [], T: [] }), PART = { bench: 0, shell: 1, well: 2, key: 3, lid: 4, page: 5, spine: 6, strap: 7, crumb: 8, hair: 9, rail: 10 };
// Rounded oblongs, one over the other, each with its own true normal, so an edge has no facets: [half width, half depth, corner, middle, height, out, up, part, bare].
function loft(m, list, S = 14, place = (p) => p, turn = (n) => n, u = (p) => [p[0], p[2]]) {
  const base = m.P.length / 3, n = 4 * (S + 1);
  for (const [hx, hz, r, cz, y, a, b, part, bare = 0] of list) for (let q = 0; q < 4; q++) for (let i = 0; i <= S; i++) {
    const w = (q + i / S) * PI / 2, c = cos(w), s = sin(w), kx = q === 0 || q === 3 ? 1 : -1, kz = q < 2 ? 1 : -1, l = hypot(a, b) || 1, p = [kx * (hx - r) + c * r, y, cz + kz * (hz - r) + s * r];
    m.P.push(...place(p)); m.N.push(...turn([c * a / l, b / l, s * a / l], p)); m.X.push(part, bare, ...u(p));
  }
  for (let r = 0; r + 1 < list.length; r++) for (let i = 0; i < n; i++) { const a = base + r * n + i, b = base + r * n + (i + 1) % n; m.T.push(a, a + n, b, b, a + n, b + n); }
}
// A shell cast in one piece: round below, a small round edge above, a cut into the skin that shows bare metal, and a well.
function shell(m, tall, [wx, wz, wr, off, deep], part, inner, place, turn) {
  const R = 2.5, BX = 1.35, BY = min(1.0, tall * .62), E = .2, L = [], o = (d, y, a, b) => L.push([WIDE - d, DEEP - d, R - d, 0, y, a, b, part]);
  L.push([.001, .001, .001, 0, 0, 0, -1, part]); for (let i = 0; i <= 12; i++) { const a = i / 12 * PI / 2; o(BX * (1 - sin(a)), BY * (1 - cos(a)), sin(a) / BX, -cos(a) / BY); }
  for (let i = 0; i <= 7; i++) { const a = i / 7 * PI / 2; o(E * (1 - cos(a)), tall - E * (1 - sin(a)), cos(a), sin(a)); }
  const w = (d, y, a, b, p, bare) => L.push([wx - d, wz - d, max(.02, wr - d), off, y, a, b, p, bare]);
  w(-.07, tall, 0, 1, part, 0); w(-.07, tall, -1, 1, part, 1); w(0, tall - .07, -1, 1, part, 1); w(0, tall - .07, -1, 0, inner, 0); w(0, tall - deep, -1, 0, inner, 0); w(0, tall - deep, 0, 1, inner, 0); L.push([.001, .001, .001, off, tall - deep, 0, 1, inner]);
  loft(m, L, 22, place, turn);
}
function sweep(m, line, ring, part, side = [0, 0, 1], n = 0) {                         // a cross-section led along a line of points
  const base = m.P.length / 3, k = ring.length; let long = 0;
  line.forEach((p, i) => { const z = unit(sub(line[min(i + 1, line.length - 1)], line[max(i - 1, 0)])), y = unit(cross(z, side)), x = cross(y, z); if (i) long += hypot(...sub(p, line[i - 1])); for (const [a, b, na, nb, v] of ring) { m.P.push(...add(add(p, x, a), y, b)); m.N.push(...unit(add(x.map((q) => q * na), y, nb))); m.X.push(part, n, long, v ?? a); } });
  for (let r = 0; r + 1 < line.length; r++) for (let i = 0; i < k; i++) { const a = base + r * k + i, b = base + r * k + (i + 1) % k; m.T.push(a, a + k, b, b, a + k, b + k); }
}
const pipe = (r, n = 16) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return [r * cos(a), r * sin(a), cos(a), sin(a), a]; });
const curve = (pts, n = 14) => { const out = []; for (let i = 0; i + 1 < pts.length; i++) { const [a, b, c, d] = [pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(pts.length - 1, i + 2)]]; for (let j = 0; j < n; j++) { const t = j / n; out.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } out.push(pts.at(-1)); return out; };
function machine() {
  const m = net(), FOOT = .22, TOP = 2.6;
  shell(m, TOP - FOOT, [11.86, 4.06, .55, .55, 1.4], PART.shell, PART.well, ([x, y, z]) => [x, y + FOOT, z]);
  for (const [x, z] of [[-9.6, -3], [9.6, -3], [-9.6, 3.4], [9.6, 3.4]]) loft(m, [[.6, .6, .6, z, 0, 0, -1, PART.well], [.6, .6, .6, z, 0, 1, 0, PART.well], [.6, .6, .6, z, .5, 1, 0, PART.well]], 6, (p) => [p[0] + x, p[1], p[2]]);
  // The keys: walls that lean in, a round edge, a hollow for the finger.
  KEYS.forEach(({ u, x, z }, id) => {
    const HX = (u * KEY - .15) / 2, HZ = (KEY - .15) / 2, T = 1.18, IN = .15, F = .15, R = .5, D = .085, ax = u > 1 ? 1e9 : HX, L = [], away = ([a, , c]) => D * ((a / ax) ** 2 + (c / HZ) ** 2 - 1), y0 = 1.55;
    for (const e of [0, .5, 1]) L.push([HX - IN * e, HZ - IN * e, R - .1 * e, 0, (T - F) * e, 1, IN / T, PART.key, id]);
    for (let i = 1; i <= 8; i++) { const a = i / 8 * PI / 2; L.push([HX - IN - F * (1 - cos(a)), HZ - IN - F * (1 - cos(a)), R - .1 - F * (1 - cos(a)), 0, T - F + F * sin(a), cos(a), sin(a), PART.key, id]); }
    const top = L.at(-1); for (const k of [.9, .75, .6, .45, .3, .15, .01]) L.push([top[0] * k, top[1] * k, top[2] * k, 0, T, 0, 1, PART.key, id]);
    loft(m, L, 10, (p) => [p[0] + x, y0 + p[1] + (u < 9 ? away(p) : -.03) * ramp(p[1], 0, T), p[2] + z], ([a, b, c], p) => u > 9 || b < .3 ? [a, b, c] : unit([a - 2 * D * p[0] / ax ** 2 * b, b, c - 2 * D * p[2] / HZ ** 2 * b]));
  });
  // The lid is made lying shut, its face down; the vertex shader turns it about the spine.
  const shut = ([x, y, z]) => [x, AXIS[0] + LID[2] - y, AXIS[1] + LID[0] + z], face = LID[2] - LID[1];
  shell(m, face, [PAGE[0] + .12, PAGE[1] + .12, .3, .28, .17], PART.lid, PART.page, shut, ([a, b, c]) => [a, -b, c]);
  // The spine: one turned bar, with a loop at its end.
  { const base = m.P.length / 3, r = 1.36, L = [[-13, 0, -1, 0], [-13, r - .13, -1, 0], [-13, r - .13, -1, 1], [-12.87, r, -1, 1], [-12.87, r, 0, 1], [12.87, r, 0, 1], [12.87, r, 1, 1], [13, r - .13, 1, 1], [13, r - .13, 1, 0], [13, 0, 1, 0]], n = 72;
    for (const [x, q, a, b] of L) for (let i = 0; i < n; i++) { const w = i / n * TAU, l = hypot(a, b); m.P.push(x, AXIS[0] + q * sin(w), AXIS[1] + q * cos(w)); m.N.push(a / l, b * sin(w) / l, b * cos(w) / l); m.X.push(PART.spine, 0, x, w * r); }
    for (let k = 0; k + 1 < L.length; k++) for (let i = 0; i < n; i++) { const a = base + k * n + i, b = base + k * n + (i + 1) % n; m.T.push(a, a + n, b, b, a + n, b + n); } }
  { const [y, z] = AXIS, c = []; for (let i = 0; i <= 12; i++) { const a = -PI / 2 + i / 12 * PI; c.push([14.0 + .55 * cos(a), y, z + .5 * sin(a) + (sin(a)) * .42]); } sweep(m, [[12.6, y, z - .92], [13.4, y, z - .92], ...c, [13.4, y, z + .92], [12.6, y, z + .92]], pipe(.15, 14), PART.spine, [0, 1, 0], 1);
    const band = [], hw = .72, th = .075; for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (const k of sx * sy > 0 ? [0, 1] : [1, 0]) band.push(k ? [sx * hw * .94, sy * th, 0, sy] : [sx * hw, sy * th * .5, sx, 0]);
    sweep(m, curve([[13.9, 2.0, z + .1], [14.35, 2.35, z], [14.6, 2.78, z], [14.95, 2.72, z], [16.1, 1.75, z + .1], [17.7, .5, z + .6], [19.6, .12, z + 1.9], [22.2, .1, z + 5.2], [22.6, .1, z + 9.4], [20.1, .1, z + 13], [18.4, .1, z + 17], [20, .1, z + 23], [26, .1, z + 27]]), band, PART.strap, [0, 0, 1]); }
  return m;
}
// What lies about: crumbs, a hair, and the ship.
function rest() {
  const m = net(), r = dice(8);
  const lump = (x, y, z, s) => { const base = m.P.length / 3, A = 10, B = 14, k = [r() * 9, r() * 9, r() * 9]; for (let i = 0; i <= A; i++) for (let j = 0; j < B; j++) { const a = i / A * PI, b = j / B * TAU, d = [sin(a) * cos(b), cos(a), sin(a) * sin(b)], f = s * (1 + .34 * sin(d[0] * 2.6 + k[0]) * sin(d[1] * 2.2 + k[1]) + .16 * sin(d[2] * 4 + k[2] + d[0] * 3)); m.P.push(x + d[0] * f, y + d[1] * f * .7, z + d[2] * f); m.N.push(...d); m.X.push(PART.crumb, k[0], d[0] * 3 + k[0], d[2] * 3 + k[1]); } for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = base + i * B + j, b = base + i * B + (j + 1) % B; m.T.push(a, a + B, b, b, a + B, b + B); } };
  for (const [x, y, z, s] of CRUMBS) lump(x, y + s * .55, z, s);
  for (const pts of HAIRS) sweep(m, curve(pts, 10), pipe(.0045, 5), PART.hair, [.3, .2, 1]);
  // the locker we sit on, seen from its end: flat, and round at the back
  const line = [[90, 0], [30, 0], [-17, 0]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; line.push([-17 - 2.2 * sin(a), -2.2 + 2.2 * cos(a)]); } line.push([-19.2, -60]);
  { const base = m.P.length / 3; line.forEach(([z, y], i) => { const a = i < 3 ? 0 : i > 12 ? PI / 2 : (i - 2) / 10 * PI / 2; for (const x of [-300, 300]) { m.P.push(x, y, z); m.N.push(0, cos(a), -sin(a)); m.X.push(PART.bench, 0, x, z); } }); for (let i = 0; i + 1 < line.length; i++) { const a = base + i * 2; m.T.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  for (const [y, q] of [[33, 2.6], [9, 1.7], [-14, 1.7], [-37, 1.7]]) sweep(m, [[-500, y, -120], [0, y, -120], [500, y, -120]], pipe(q, 20), PART.rail, [0, 1, 0]);
  for (const x of [-76, 70, 330]) sweep(m, [[x, -90, -120], [x, 0, -120], [x, 33, -120]], pipe(2.3, 20), PART.rail, [1, 0, 0]);
  return m;
}
const CRUMBS = [[12.05, 2.6, 1.4, .05], [11.2, 2.6, 4.95, .11], [10.7, 2.6, 5.05, .05], [-7.4, 2.6, 4.96, .07], [15.3, 0, 7.6, .16], [16.4, 0, 6.9, .08], [-15.6, 0, 8.6, .12], [3.2, 0, 9.4, .10], [-3.1, 2.6, -4.6, .06]];
const HAIRS = [[[8.1, 2.63, -4.9], [9.0, 2.66, -4.5], [10.3, 2.72, -4.55], [11.2, 2.64, -4.95], [11.9, 2.63, -4.4]], [[-14.9, .02, 6.2], [-13.8, .08, 7.4], [-14.3, .10, 9.0], [-16.0, .02, 9.4]]];

// ---------------------------------------------------------------- what is printed: legends, the name cut into the lid, the stencil on the locker

const SHEET = [3072, 2688], CELL = 384, CM = 200, sheet = new OffscreenCanvas(...SHEET), pen = sheet.getContext("2d"), BOOK = "Iowan Old Style";
{
  pen.fillStyle = "#000"; pen.fillRect(0, 0, ...SHEET); pen.fillStyle = "#fff"; pen.textAlign = "center";
  KEYS.forEach(({ name, u }, i) => { const x = (i % 8 + .5) * CELL, y = (floor(i / 8) + .5) * CELL; if (name === "space") return; pen.save(); pen.translate(x, y); if (u > 1) { pen.font = `500 92px "${BOOK}"`; pen.fillText(name, 0, 26); } else { pen.font = `500 ${/[a-z]/.test(name) ? 178 : 210}px "${BOOK}"`; const b = pen.measureText(name); pen.fillText(name, 0, /[a-z]/.test(name) ? 42 : name === "'" ? 118 : name === "?" ? 62 : 12); } pen.restore(); });
  pen.textAlign = "left"; pen.font = `500 300px "${BOOK}"`; pen.fillText("merely", 40, 5 * CELL + 250);
  pen.font = `bold 400px "DIN Condensed"`; pen.save(); pen.scale(1.5, 1); pen.fillText("LIFEJACKETS", 20, 6 * CELL + 340); pen.restore(); pen.fillStyle = "#000"; pen.fillRect(0, 6 * CELL + 186, SHEET[0], 16);
}

// ---------------------------------------------------------------- electronic ink
// To lay it on any drawing: `panel` draws three pictures into one sheet, red what is there now, green what was there before, blue what has not quite gone, and
// says how long ago the change was; `INK` turns that into particles. A wipe is one band that goes across: old, black, white, new, each particle in its own time.
// Single letters come without a wipe, by `typed`, and darken in a quarter of a second.

const DOTS = [2048, 786], ink = new OffscreenCanvas(...DOTS), dip = ink.getContext("2d"), BAND = .55;
const write = (what, t, channel, k = 1) => {                                           // how dark is how bright a colour, and the brightest wins, so nothing doubles where strokes meet
  const dark = (a) => { dip.fillStyle = dip.strokeStyle = `rgb(${[0, 1, 2].map((i) => i === channel ? Math.round(255 * a * k) : 0)})`; }, put = (text, x, y) => { dip.fillText(text, x, y); dip.strokeText(text, x, y); }; dip.globalCompositeOperation = "lighten"; dip.textBaseline = "alphabetic"; dip.textAlign = "left"; dark(1);
  if (what) { dip.font = `500 206px "${BOOK}"`; dip.lineWidth = 3; put(what, 92, 462); return; }
  dip.font = `500 76px "${BOOK}"`; dip.lineWidth = 1.8; let x = 76, y = 118, run = "", last = null; const flush = (a) => { if (run) { dark(a); put(run, x, y); x += dip.measureText(run).width; run = ""; } };
  for (const [c, at] of typed) { if (at > t) break; if (c === "\n") { flush(1); x = 76; y += last === "\n" ? 62 : 106; last = c; continue; } last = c; const a = clamp((t - at) / .24); if (a < 1) { flush(1); run = c; flush(soft(a)); } else run += c; } flush(1);
  dark(1); if (t < REPLY[0][0]) dip.fillRect(x + 6, y - 2, 30, 9);                       // the mark where the next letter goes
};
function panel(t) {
  dip.globalCompositeOperation = "source-over"; dip.fillStyle = "#000"; dip.fillRect(0, 0, ...DOTS);
  let i = 0; while (i + 1 < SHOWN.length && t >= SHOWN[i + 1][0]) i++; const [at, now, done] = SHOWN[i];
  write(now, t, 0); if (i) { write(SHOWN[i - 1][1], at, 1); write(SHOWN[i - 1][1], at, 2, .75); if (i > 1) write(SHOWN[i - 2][1], SHOWN[i - 1][0], 2, .4); }
  return i && !done ? (t - at) / BAND : 9;
}
const INK = `
    uniform sampler2D ink; uniform float since;
    // cm on the page from its top left -> how dark, 0 to 1. Needs h2 and n2.
    float paper(vec2 cm, float px) {
      vec2 at = cm / vec2(${(PAGE[0] * 2).toFixed(2)}, ${(PAGE[1] * 2).toFixed(2)}); vec3 s = texture(ink, at).rgb;
      vec2 g = cm * 150.; float cell = h2(floor(g + .7 * vec2(n2(g * .5), n2(g * .5 + 9.)))), slow = n2(cm * 9.) * .5 + n2(cm * 60.) * .5;       // the particles; and patches that are slower
      float wide = .24, p = clamp((since * (1. + wide) - at.x) / wide + (cell - .5) * .20 + (slow - .5) * .22, 0., 1.);
      float old = s.g * .93, black = .96, v = mix(old, black, smoothstep(0., .16, p)); v = mix(v, .06, smoothstep(.46, .66, p)); v = mix(v, s.r, smoothstep(.70, 1., p));
      v = max(v, s.b * .17 * p * (.6 + .8 * slow)); v = mix(v, .035 + .025 * slow, .9 * (1. - v)) ;
      float near = clamp(1.4 - px * 60., 0., 1.); v += (cell - .5) * near * (.16 + .75 * v * (1. - v)); return clamp(v, 0., 1.);
    }`;

// ---------------------------------------------------------------- a gull, as it is on a sunny deck: a shadow

const GULL = 512, bird = new OffscreenCanvas(GULL, GULL), feather = bird.getContext("2d");
function gull(t) {                                                                     // the sheet is 44 cm wide; the bird looks along the line, and nods from word to word
  const f = feather; f.setTransform(1, 0, 0, 1, 0, 0); f.fillStyle = "#000"; f.fillRect(0, 0, GULL, GULL); const a = t - JOIN; if (a < 0 || t > DARK) return;
  const at = stage.keys(a, [[.15, -21], [.60, -11, "cubic-bezier(.2,.7,.2,1)"], [.82, -11], [.95, -7.4, "ease-in-out"], [1.14, -7.4], [1.27, -3.6, "ease-in-out"], [1.48, -3.6], [1.60, .2, "ease-in-out"], [2.05, .2], [2.17, -1.2, "ease-out"], [2.62, -1.2], [2.98, -24, "cubic-bezier(.6,0,.9,.6)"]]);
  const nod = stage.keys(a, [[.25, -.1], [.60, .10], [.82, .10], [.90, 0], [.98, .12], [1.14, .12], [1.21, 0], [1.3, .12], [1.48, .12], [1.55, 0], [1.63, .14], [2.05, .14], [2.17, -.42, "ease-out"], [2.62, -.42], [2.9, 0]]), up = stage.keys(a, [[.25, 1], [.6, 0], [2.05, 0], [2.17, -1.1, "ease-out"], [2.62, -1.1], [2.9, 1]]);
  f.filter = "blur(4px)"; f.setTransform(GULL / 44, 0, 0, GULL / 44, GULL / 2, GULL / 2); f.fillStyle = "#fff"; f.translate(at, up);
  f.save(); f.beginPath(); f.moveTo(-3.6, -1.2); f.bezierCurveTo(-5.4, 2, -5.2, 5, -9, 9); f.lineTo(-16, 24); f.lineTo(5, 24); f.bezierCurveTo(4.5, 13, 1.4, 8, 2.2, 2.2); f.closePath(); f.fill(); f.restore();
  f.rotate(nod); f.beginPath(); f.ellipse(0, 0, 4.0, 3.35, 0, 0, TAU); f.fill(); f.beginPath(); f.moveTo(2.6, -1.9); f.bezierCurveTo(5, -1.5, 7.6, -1.2, 9.0, -.2); f.bezierCurveTo(9.5, .4, 9.4, 1.2, 9.0, 1.7); f.bezierCurveTo(8.7, 1.2, 8.4, 1.0, 8.0, .95); f.bezierCurveTo(6.4, 1.0, 4.6, 1.5, 2.6, 2.0); f.closePath(); f.fill(); f.filter = "none";
}

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + text.split("\n").map((l, i) => `${i + 3}: ${l}`).filter((l) => gl.getShaderInfoLog(s).includes(`0:${l.split(":")[0]}:`)).join("\n")); gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full); set[name] = (v) => type === gl.FLOAT ? (v.length ? gl.uniform1fv(at, v) : gl.uniform1f(at, v)) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : gl.uniform1i(at, v); }
  return (values) => { gl.useProgram(p); for (const k in values) set[k]?.(values[k]); };
}
const sheets = (unit, min_, mag, wrap = gl.CLAMP_TO_EDGE) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min_); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, wrap); };
function board(w, h, unit, format, levels = 1) {
  const frame = gl.createFramebuffer(), deep = format === gl.DEPTH_COMPONENT32F, near = deep || format === gl.RGBA32F; sheets(unit, near ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, near ? gl.NEAREST : gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); gl.framebufferTexture2D(gl.FRAMEBUFFER, deep ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gl.getParameter(gl.TEXTURE_BINDING_2D), 0); return { frame, w, h };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
function load({ P, N, X, T }) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a); [[P, 3], [N, 3], [X, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW); const n = T.length; return () => { gl.bindVertexArray(a); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); };
}
const things = [load(machine()), load(rest())], empty = gl.createVertexArray();
const dropA = board(2048, 2048, 0, gl.DEPTH_COMPONENT32F), dropB = board(1024, 1024, 1, gl.DEPTH_COMPONENT32F), look = board(W, H, 2, gl.RGBA16F), film = board(W, H, 3, gl.RGBA32F), glow = board(W / 4, H / 4, 4, gl.RGBA16F, 7);
const many = { frame: gl.createFramebuffer(), w: W, h: H }; gl.bindFramebuffer(gl.FRAMEBUFFER, many.frame);
for (const [format, at] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, format, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); }
sheets(5, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D); { const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
sheets(6, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR); { const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
sheets(7, gl.LINEAR, gl.LINEAR); sheets(8, gl.NEAREST, gl.NEAREST);
{ gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_3D, gl.createTexture()); const r = dice(77), d = new Uint8Array(64 ** 3 * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 256; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, 64, 64, 64, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_3D); gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
const send = (unit, c, mips) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); if (mips) gl.generateMipmap(gl.TEXTURE_2D); };
const MOVE = `
    in vec3 a_p, a_n; in vec4 a_x; uniform float lid, press[${KEYS.length}]; out vec3 at, own, nor; flat out int part; out vec4 mark;
    void place() { part = int(a_x.x + .5); own = a_p; at = a_p; nor = a_n; mark = a_x;
      if (part == ${PART.key}) at.y -= press[int(a_x.y + .5)];
      if (part == ${PART.lid} || part == ${PART.page}) { float c = cos(lid), s = sin(lid); vec2 q = a_p.zy - vec2(${AXIS[1].toFixed(2)}, ${AXIS[0].toFixed(2)}); at.zy = vec2(q.x * c - q.y * s, q.x * s + q.y * c) + vec2(${AXIS[1].toFixed(2)}, ${AXIS[0].toFixed(2)}); nor.zy = vec2(a_n.z * c - a_n.y * s, a_n.z * s + a_n.y * c); } }`;
const drop = program(`${MOVE} uniform vec3 X, Y, Z, mid; uniform float reach; void main() { place(); vec3 p = at - mid; gl_Position = vec4(dot(p, X) / reach, dot(p, Y) / reach, -dot(p, Z) / 60., 1); if (part == ${PART.rail}) gl_Position = vec4(9, 9, 9, 1); }`, `void main() {}`);
const SKY = `
    uniform float now, roll, bok; uniform vec3 key;
    vec3 heaven(vec3 d) { float y = max(d.y, 0.); vec3 c = mix(vec3(.80, .86, .92), vec3(.20, .40, .74), pow(y, .55)) * 1.12; return c + vec3(1., .86, .62) * .5 * pow(max(dot(d, key), 0.), 5.); }`;
// The sea, painted out of focus as the lens would see it: every glint is a round spot, as large as the opening makes it.
const back = program(`out vec2 u; void main() { u = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; gl_Position = vec4(u, 1, 1); }`, `
    in vec2 u; out vec4 c; uniform vec3 ahead, right, up; uniform vec2 open; ${NOISE} ${SKY}
    void main() { vec3 d = normalize(ahead + right * u.x * open.x + up * u.y * open.y); float e = d.y + roll * dot(d, vec3(1, 0, 0)) + .012; float a = atan(d.x, -d.z);
      vec3 s = heaven(vec3(d.x, max(e, 0.), d.z)); s = mix(s, vec3(1.05, 1.02, .98), .55 * smoothstep(.42, .75, f2(vec2(a * 3., e * 11.) + 3.)) * smoothstep(.0, .12, e));
      vec3 w = mix(vec3(.035, .15, .26), vec3(.24, .42, .54), exp(e * 9.)); w += vec3(.05, .07, .07) * smoothstep(.5, .72, f2(vec2(a * 4., e * 60.))); w += .04 * (f2(vec2(a * 14., e * 90. + now * .2)) - .5);
      vec3 l = vec3(0); for (int k = 0; k < 3; k++) { float z = float(k), size = bok * 2.6; vec2 q = vec2(a, e) / size + vec2(z * 3.7, z * 9.1), i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 j = i + vec2(x, y); float r1 = h2(j + z * 31.), r2 = h2(j + 57.3 + z), r3 = h2(j + 91.7); vec2 m = (j + .2 + .6 * vec2(r1, r2) - q) * size; float on = pow(max(sin(now * (1.1 + 2.0 * r3) + r2 * 40.), 0.), 5.) * step(.62, r1), dd = length(m) / bok; on *= .25 + 1.5 * smoothstep(.35, .62, f2(vec2(a * 5., e * 16. + 3.))) ; l += on * smoothstep(1., .86, dd) * (.7 + .5 * dd * dd) * smoothstep(.02, -.10, (j.y + .5 - z * 9.1) * size + .03); } }
      w += l * vec3(1., .96, .86) * .55; float b = bok * .8, grown = .62 + .020 * now, x = (a + .36) / grown;        // the island the page talks of: it does get bigger
      float hill = (.105 * exp(-pow((x + .02) / .13, 2.)) + .062 * exp(-pow((x - .16) / .10, 2.)) + .035 * exp(-pow((x + .24) / .09, 2.)) + .006 * (f2(vec2(x * 40., 2.)) - .5)) * grown * smoothstep(.42, .30, abs(x)); vec3 land = mix(vec3(.26, .36, .36), vec3(.52, .52, .40), smoothstep(.0, .09, e + .05 * f2(vec2(a * 26., e * 30.)))) * .92;
      s = mix(s, land, smoothstep(b, -b, e - hill) * smoothstep(-.001, .012, hill)); c = vec4(mix(w, s, smoothstep(-b, b, e)), 1); }`);
const shade = program(`${MOVE} uniform vec3 eye, right, up, ahead; uniform vec2 lens, open, jig; uniform float focus;
    void main() { place(); vec3 v = at - eye; float X = dot(v, right), Y = dot(v, up), Z = dot(v, ahead); vec2 s = (vec2(X, Y) - lens + lens * Z / focus) / open; gl_Position = vec4(s + jig * Z, (Z * 1000.6 - 600.) / 999.4, Z); }`, `
    in vec3 at, own, nor; flat in int part; in vec4 mark; out vec4 colour;
    uniform vec3 eye, sky, mid, sunX, sunY, sunZ, skyX, skyY, skyZ, gullX, gullY, gullZ; uniform float leaf; uniform float reach, bars, sway; uniform sampler2D dropA, dropB, sheet, bird;
    ${NOISE} ${SKY} ${INK}
    const vec3 SUN = vec3(1., .885, .70) * 3.7, YELLOW = vec3(.90, .47, .012), PLUM = vec3(.255, .040, .175), IVORY = vec3(.76, .70, .58), PLUMINK = vec3(.075, .016, .06), RED = vec3(.72, .055, .022);
    vec3 under(vec3 p, vec3 X, vec3 Y, vec3 Z) { p -= mid; return vec3(dot(p, X) / reach, dot(p, Y) / reach, -dot(p, Z) / 60.) * .5 + .5; }
    float sees(sampler2D s, vec3 q) { if (any(lessThan(q.xy, vec2(0))) || any(greaterThan(q.xy, vec2(1)))) return 1.; return step(q.z, texture(s, q.xy).r + .00004); }
    float printed(vec2 px, float gain) { return smoothstep(.5 - gain, .5 + gain, texture(sheet, px / vec2(${SHEET[0]}., ${SHEET[1]}.)).r); }
    void main() {
      vec3 N = normalize(nor), V = normalize(eye - at), paint = vec3(.5), f0 = vec3(.04), P = at; float rough = .5, metal = 0., px = length(fwidth(own)) * .6, near = clamp(.03 / px, 0., 1.), wrap = 0.; vec3 G = N; if (dot(N, V) < -.2 && part != ${PART.bench}) N = -N;
      if (part == ${PART.shell} || part == ${PART.lid}) {                                // cast metal, blasted with sand, then dyed; where it was cut after the dye it is bare
        vec3 q = own; N = normalize(N + (v3(q * 16.) * .08 + v3(q * 34.) * .22 + v3(q * 90.) * .27 + v3(q * 210.) * .16) * mix(.40, 1., near) * (part == ${PART.shell} ? 1.75 : 1.) + v3(q * 1.1) * .012); float m = n3(q * 1.7) * .5 + n3(q * 7.) * .5; paint = PLUM * (.90 + .22 * m); metal = 1.; rough = .46;
        float cut = mark.y; if (part == ${PART.lid}) { vec2 b = vec2(own.x + 11.2, own.z + 6.7); bool back_ = own.y > ${(AXIS[0] + LID[2] - .02).toFixed(2)}; vec2 l = back_ ? vec2(b.x * 118., 5. * ${CELL}. + 318. + (b.y - 9.9) * 118.) : vec2((b.x - .73) * 390., 5. * ${CELL}. + 250. - (b.y - 1.72) * 390.); if ((back_ || own.y < ${(AXIS[0] + LID[1] + .01).toFixed(2)}) && l.x > 0. && l.x < 1000. && l.y > 5. * ${CELL}. && l.y < 6. * ${CELL}.) cut = max(cut, printed(l, .12)); }
        paint = mix(paint, vec3(.80, .77, .73), cut); rough = mix(rough, .34, cut); if (cut > .5) N = normalize(mix(N, G, .7));
        float dust = smoothstep(.60, .95, n2(q.xz * 26.) * .6 + n2(q.xz * 70.) * .5) * smoothstep(.5, .95, G.y); metal *= 1. - .35 * dust; paint = mix(paint, vec3(.62, .55, .50), dust * .30);
        // salt, where spray has dried
        for (int k = 0; k < 2; k++) { vec2 c = (G.y > .4 ? q.xz : vec2(q.z + q.x, q.y)) * (k == 0 ? .8 : 1.9) + float(k) * 7., i = floor(c); float r = h2(i + 3.); float e = length(c - i - .3 - .4 * vec2(h2(i + 9.), h2(i + 5.)) + .09 * v3(q * 6.).xy) / (.04 + .14 * fract(r * 17.)); if (r > .90) paint = mix(paint, vec3(.80, .74, .74), .34 * smoothstep(.55, .9, e) * smoothstep(1.12, 1., e)); }
      } else if (part == ${PART.well}) { paint = vec3(.022, .014, .022); rough = .7; N = normalize(N + v3(own * 60.) * .2);
      } else if (part == ${PART.key}) {                                                  // two plastics, one shot into the other, so the letter goes all the way through
        int id = int(mark.y + .5); float x = mark.z, z = mark.w; vec2 cell = vec2(id % 8, id / 8); paint = IVORY; vec3 letter = PLUMINK; ${KEYS.map(({ name, u }, i) => u > 1 && u < 9 ? `if (id == ${i}) { x += ${((u - 1) * KEY / 2 - (name === "return" ? .22 : .06)).toFixed(3)}; }` : "").join(" ")} if (id == ${KEYS.findIndex((k) => k.name === "return")}) { paint = RED; letter = IVORY; }
        N = normalize(N + (v3(own * 48.) * .10 + v3(own * 110.) * .12) * near + v3(own * 3.) * .02); paint *= .95 + .10 * n3(own * 5.); rough = .40 + .12 * n3(own * 9.); wrap = .22;
        if (G.y > .6 && abs(x) < .92) paint = mix(paint, letter, printed((cell + .5) * ${CELL}. + vec2(x, z) * ${CM}., .10)); 
        float dust = smoothstep(.72, 1.0, n2(own.xz * 31.) * .6 + n2(own.xz * 77.) * .5); paint = mix(paint, vec3(.70, .66, .60), dust * .25);
      } else if (part == ${PART.page}) {
        paint = vec3(.020, .014, .020); rough = .6; vec2 cm = vec2(own.x + ${PAGE[0].toFixed(2)}, ${(AXIS[1] + LID[0] + .28 + PAGE[1]).toFixed(2)} - own.z); vec2 lim = vec2(${PAGE[0] * 2}, ${PAGE[1] * 2});
        if (abs(G.x) < .5 && abs(own.y - ${(AXIS[0] + LID[1] + .17).toFixed(3)}) < .004) { float e = min(min(cm.x, cm.y), min(lim.x - cm.x, lim.y - cm.y)); if (e > 0.) { float d = paper(cm, px); paint = mix(vec3(.565, .585, .545), vec3(.022, .022, .026), d); paint *= .985 + .03 * n2(cm * 2.); f0 = vec3(.022); rough = .62; N = normalize(N + v3(own * 70.) * .05 * near); } else { paint = vec3(.56, .55, .52); } }
      } else if (part == ${PART.spine}) {                                                // turned, bare; crossed cuts where the fingers go
        metal = 1.; paint = vec3(.80, .775, .74); rough = .30; float x = mark.z, w = mark.w; if (mark.y < .5) { if (abs(N.x) < .5) { float zone = smoothstep(9.3, 9.33, abs(x)) * smoothstep(12.45, 12.42, abs(x)); vec2 k = vec2(x + w, x - w) * 6.2, f = abs(fract(k) - .5) * 2.; vec3 T = normalize(cross(vec3(1, 0, 0), N)); vec2 s = vec2(fract(k.x) < .5 ? -1. : 1., fract(k.y) < .5 ? -1. : 1.); N = normalize(N + zone * .62 * (vec3(1, 0, 0) * (s.x + s.y) * .5 + T * (s.x - s.y) * .5) * smoothstep(.04, .2, min(f.x, f.y)) + vec3(1, 0, 0) * (1. - zone) * (n2(vec2(x * 160., w * 1.5)) - .5) * .20); paint *= 1. - .55 * zone * smoothstep(.22, .0, min(f.x, f.y)); float g = smoothstep(.05, .0, abs(abs(x) - 9.22)); paint *= 1. - .8 * g; } else { float r = length(own.yz - vec2(${AXIS[0]}, ${AXIS[1]})); vec3 R = normalize(vec3(0, own.yz - vec2(${AXIS[0]}, ${AXIS[1]}))); N = normalize(N + R * (n2(vec2(r * 190., 3.)) - .5) * .10); } }
      } else if (part == ${PART.strap}) { float u = mark.z, v = mark.w; vec2 q = vec2(u * 9. , v * 11.); float a = floor(q.x) + floor(q.y); vec2 f = fract(q) - .5; float over = mod(a, 2.); paint = RED * (.55 + .7 * smoothstep(.7, .1, over > .5 ? abs(f.y) * 1.5 : abs(f.x) * 1.5)) * (.85 + .3 * h2(floor(q))); N = normalize(N + vec3(f.x, 0, f.y) * .7 + v3(own * 40.) * .3); rough = .8; paint = mix(paint, IVORY, .85 * smoothstep(.07, .05, abs(abs(v) - .40))); wrap = .2;
      } else if (part == ${PART.crumb}) { paint = mix(vec3(.62, .38, .16), vec3(.86, .70, .46), n2(mark.zw * 4.)); N = normalize(N + v3(own * 40.) * 1.1); rough = .8; wrap = .35;
      } else if (part == ${PART.hair}) { paint = vec3(.05, .03, .02); rough = .35;
      } else if (part == ${PART.rail}) { paint = vec3(.82, .82, .80); rough = .4;
      } else {                                                                           // a locker on deck: thick yellow paint, laid on with a broad brush over older paint
        vec2 q = own.xz; float brush = f2(q * vec2(.4, 1.7)) * .7 + n2(q * vec2(1.4, 14.)) * .3, orange = n2(q * 9.) * .5 + n2(q * 19.) * .5; vec2 e = vec2(.02, 0);
        #define H(p) (n2((p) * vec2(1.1, 2.3)) * .016 + (n2((p) * 5.) + n2((p) * 11.) * .5) * .014 + n2((p) * .30) * .25)
        vec2 g = vec2(H(q + e) - H(q - e), H(q + e.yx) - H(q - e.yx)) / .04; float worn = f2(q * .21 + 11.) + .16 * f2(q * 2.3) + .05 * n2(q * 9.), chip = smoothstep(.795, .800, worn), rim = smoothstep(.775, .795, worn) * (1. - chip);
        paint = YELLOW * (.90 + .16 * brush) * (.92 + .16 * f2(q * .11)); rough = .24 + .12 * orange; f0 = vec3(.05);
        vec2 s = vec2(q.x * 62. + 420., 6. * ${CELL}. + ((q.y - 8.6) * 62.)); if (s.y > 6. * ${CELL}. && s.y < 7. * ${CELL}. && s.x > 0. && s.x < ${SHEET[0]}.) { float l = printed(s, .10) * smoothstep(.10, .34, f2(q * 2.7 + 4.) + .3 * n2(q * 17.)); paint = mix(paint, vec3(.055, .030, .045), l * .93); }
        vec3 old = mix(vec3(.10, .23, .19), vec3(.23, .075, .028), smoothstep(.845, .87, worn + .03 * n2(q * 9.))); paint = mix(paint, old, chip); rough = mix(rough, .75, chip); g += vec2(.0, .35) * rim; g *= mix(1., .4, chip);
        vec2 r = vec2(mod(q.x + 4., 8.) - 4., q.y + 14.6); float d = length(r) / .62; if (d < 1.) { g += r / .62 * 1.1 * smoothstep(1., .75, d) * d; } g += normalize(r + 1e-4) * .5 * smoothstep(1.16, 1.04, d) * smoothstep(.98, 1.04, d); paint *= 1. - .35 * smoothstep(1.35, 1., d) * step(1., d);
        float seam = abs(q.y - 13.2); g.y += .8 * smoothstep(.12, .03, seam) * sign(q.y - 13.2); paint *= 1. - .75 * smoothstep(.05, .02, seam);
        float grit = smoothstep(.80, .92, n2(q * 23.) * .55 + n2(q * 51.) * .5); paint = mix(paint, vec3(.60, .52, .40), grit * .5); paint *= 1. - .10 * smoothstep(.55, .75, f2(q * .8 + 30.));
        N = normalize(N - vec3(g.x, 0, g.y)); if (G.y < .5) N = G; }

      // One point of the sun and one of the sky for every picture; sixty-four pictures make a soft shadow of the one and the hollows of the other.
      vec3 O = at + G * (.012 + px * .8); float s = sees(dropA, under(O, sunX, sunY, sunZ)), o = part == ${PART.rail} ? 1. : sees(dropB, under(O + G * .02, skyX, skyY, skyZ));
      vec2 b = vec2(dot(at, gullX), dot(at, gullY)); if (bars > 0. && part != ${PART.rail}) { float c = b.y * .8 + b.x * .18 + sway; for (int i = 0; i < 3; i++) { float y = abs(c - vec3(-10.5, 8.2, 27.)[i]); s *= 1. - bars * .86 * smoothstep(1.9, .9, y); } }
      { vec3 q = at - vec3(0, ${AXIS[0]}, ${AXIS[1]}), n = vec3(0, -cos(leaf), sin(leaf)); q -= gullZ * dot(q, n) / dot(gullZ, n); vec2 g = vec2(q.x, dot(q, vec3(0, sin(leaf), cos(leaf)))) / 44.; g.y -= .13; if (max(abs(g.x), abs(g.y)) < .49) s *= 1. - .94 * texture(bird, vec2(.5 + g.x, .5 - g.y)).r; }   // the bird falls on the plane of the page, undistorted, and from there on to all the rest
      vec3 h = normalize(V + key), R = reflect(-V, N); float nl = max((dot(N, key) + wrap) / (1. + wrap), 0.) * step(-.15, dot(G, key)), nh = max(dot(N, h), 0.), nv = max(dot(N, V), .06), vh = max(dot(V, h), 0.), a2 = rough * rough * rough * rough, D = a2 / (3.1416 * pow(nh * nh * (a2 - 1.) + 1., 2.)), k = rough * rough * .5, Vis = .25 / ((nl * (1. - k) + k) * (nv * (1. - k) + k));
      vec3 spec = mix(f0, paint, metal), dif = paint * (1. - metal), Fs = spec + (1. - spec) * pow(1. - vh, 5.), Fe = spec + (max(vec3(1. - rough), spec) - spec) * pow(1. - nv, 5.);
      vec3 c = SUN * s * nl * (dif / 3.1416 * 1.9 + Fs * min(D * Vis, 24.));
      c += dif * heaven(sky) * o * max(dot(N, sky), 0.) * 1.9;
      vec3 floor_ = YELLOW * (part == ${PART.bench} ? .0 : 1.) * .85; c += (dif + spec * .8) * floor_ * max(.45 - .55 * N.y, 0.) * (.35 + .65 * o);
      vec3 seen = mix(mix(floor_, vec3(dot(floor_, vec3(.34, .60, .06))) * vec3(1.08, 1., 1.05), .55 * metal), heaven(normalize(vec3(R.x, max(R.y, 0.) + .02, R.z))), smoothstep(-.25 - rough * .9, .12 + rough * .9, R.y)); c += seen * Fe * (.25 + .75 * o);
      colour = vec4(min(c, 30.), 1); }`);
const FULL = `void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;
const sum = program(FULL, `uniform sampler2D from; uniform float part; out vec4 c; void main() { c = vec4(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * part, 1); }`);
const small = program(FULL, `uniform sampler2D from; out vec4 c; void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 4; vec3 s = vec3(0); for (int i = 0; i < 16; i++) s += min(texelFetch(from, p + ivec2(i & 3, i >> 2), 0).rgb, 12.); c = vec4(s / 16., 1); }`);
const develop = program(FULL, `uniform sampler2D from, glow, words; uniform float seed, bright; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .55), b = max(x - .55, 0.); return a + .45 * (1. - exp(-b / .52)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * bright, g = vec3(0);
      for (int i = 1; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb * bright - .8, 0.) * .055; c += g * vec3(1, .95, .88);
      vec2 d = u - .5; c *= 1. - .42 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = max(mix(vec3(l), c, .90), 0.); c = pow(c, vec3(1. / 2.2)); c = c * vec3(.965, .955, .945) + vec3(.022, .020, .030);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .072 * (.5 + 2.4 * l * (1. - l)); ink = vec4(c, 1); }`);

// ---------------------------------------------------------------- the shots: where the camera stands, what is sharp, how open the lens is, where the sun stands

const deg = PI / 180, LOW = [-.80, .42, .42];
function shot(t) {
  const e = (a, b) => ramp(t, a, b), s = (o) => ({ fov: 24, open: .5, sun: LOW, mid: [0, 3, 0], reach: 19, bars: 0, lid: 116, bright: .60, ...o });
  if (t < MAIL) { const p = e(0, MAIL); return s({ eye: mix([-21, 17.5, 36], [-19.6, 16.8, 34.6], p), look: [-7.6, 5.0, -1], fov: 28, sharp: [2, 6, -7], open: .35, bars: 1 }); }
  if (t < NO1) { const p = e(MAIL, NO1); return s({ eye: mix([27.0, 3.3, 9.0], [27.0, 3.2, 6.6], p), look: mix([12.7, 1.95, 1.0], [12.7, 1.95, -.4], p), fov: 18, sharp: [12.7, 1.6, 2.2], open: .15, sun: [.52, .60, .62], mid: [10, 2, 0], reach: 15 }); }
  if (t < BELL) { const p = e(NO1, BELL); return s({ eye: mix([-13.5, 12.2, 13.0], [-12.6, 12.0, 12.6], p), look: [-2.6, 8.1, -9.2], fov: 23, sharp: [-4.6, 8.4, -9.6], open: .40 }); }
  if (t < NO2) { const p = e(BELL, NO2); return s({ eye: mix([-17.5, 6.6, 12.0], [-16.8, 6.3, 12.4], p), look: [-9.4, 2.5, 2.9], fov: 17, sharp: [-10.4, 2.7, 3.2], open: .22, mid: [-8, 2, 1], reach: 15 }); }
  if (t < MAPS) { const p = e(NO2, MAPS); return s({ eye: mix([4.2, 4.6, 16.5], [3.4, 4.8, 16.0], p), look: [-.4, 5.9, -6], fov: 27, sharp: [0, 7.4, -9.2], open: .30 }); }
  if (t < JOIN) { const p = step(MAPS + .75, MAPS + 1.35, t), q = e(MAPS, JOIN); return s({ eye: mix([25.5, 8.0, 7.6], [24.6, 8.2, 8.4], q), look: mix([10.6, 5.6, -7.6], [7.0, 6.3, -7.8], p), fov: 25, sharp: mix([12.4, 2.7, -5.6], [2, 7.8, -10], p), open: .52, sun: [.38, .52, .76], lid: 100 }); }
  if (t < DARK) { const p = e(JOIN, DARK); return s({ eye: mix([-5, 31, 30], [-5, 30.4, 29.4], p), look: [-6.6, 5.2, -4.4], fov: 29, sharp: [0, 6, -7], open: .3, lid: 128, sun: [-.50, .74, .46] }); }
  if (t < OPEN) { const p = e(DARK, OPEN); return s({ eye: mix([-8.4, 10.4, 28.0], [-5.6, 11.6, 29.0], step(SHUT, OPEN, t)), look: mix([-6.2, 6.6, -4.6], [-.9, 4.7, -4.6], step(SHUT + .2, CLACK + .6, t)), fov: 30, sharp: mix([0, 7, -9], [-5, 3.8, 0], step(SHUT + .2, CLACK, t)), open: .34, lid: shutting(t) }); }
  const p = step(OPEN + .5, OPEN + 3.4, t); return s({ eye: mix([-1.6, 13.0, 21.5], [0, 14.4, 17.2], p), look: mix([0, 6.4, -7.5], [0, 7.62, -9.45], p), fov: 27 - .25 * e(OPEN, stage.duration), sharp: [0, 7.6, -9.4], open: .30, lid: 116 * (1 - (1 - e(OPEN - .15, OPEN + 1.0)) ** 2), sun: [-.62, .50, .60] });
}
const shutting = (t) => { const p = ramp(t, SHUT, CLACK), q = p * p * (1.6 - .6 * p), u = max(t - CLACK, 0); return 116 * (1 - q) + 1.6 * exp(-u * 26) * abs(sin(u * 42)); };
const atWork = (t) => !SHOWN.findLast(([a]) => a <= t)[1];                             // no key moves or sounds while the machine answers; `typed` goes on behind it
const pressed = (t) => { const f = new Float32Array(KEYS.length); for (const [c, at, all] of typed) { if (all || at > t + .06 || at < t - .3 || !atWork(t)) continue; const i = KEYS.findIndex((k) => k.name === (c === " " ? "space" : c === "\n" ? "return" : c.toLowerCase())); if (i < 0) continue; const d = t - at, v = .42 * (d < 0 ? soft(1 + d / .06) : 1 - soft(clamp((d - .03) / .11))); f[i] = max(f[i], v); } return f; };

// ---------------------------------------------------------------- one frame

const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; }, LOOKS = 64;
const frameOf = (z) => { const x = unit(cross(abs(z[1]) > .98 ? [0, 0, 1] : [0, 1, 0], z)); return [x, cross(z, x), z]; };
function render(t) {
  const since = panel(t); send(6, ink, true); gull(t); send(7, bird);
  const k = shot(t), ahead = unit(sub(k.look, k.eye)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), focus = dot(sub(k.sharp, k.eye), ahead), half = Math.tan(k.fov * deg / 2), open = [half * W / H, half], sway = sin(t * .85), sun = unit(add(k.sun, [.02 * sway, .012 * sin(t * .7 + 1), 0])), G = frameOf(unit(k.sun));
  const all = { dropA: 0, dropB: 1, sheet: 5, ink: 6, bird: 7, block: 9, since, eye: k.eye, ahead, right, up, open, focus, mid: k.mid, reach: k.reach, bars: k.bars, sway: 1.6 * sway, now: t, roll: .012 * sin(t * .55 + .6), bok: k.open / focus, gullX: G[0], gullY: G[1], gullZ: G[2], leaf: k.lid * deg };
  into(film); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.CULL_FACE);
  for (let i = 0; i < LOOKS; i++) {
    const r = sqrt((i + .5) / LOOKS) * k.open, a = i * 2.39996, u = halton(i, 2), v = halton(i, 3), f = halton(i, 5), g = halton(i, 7), now = t + halton(i, 17) / 60, S0 = frameOf(sun), d = sqrt(u) * .011, key = unit(add(add(sun, S0[0], d * cos(v * TAU)), S0[1], d * sin(v * TAU))), ring = sqrt(1 - f * f), sky = [ring * cos(g * TAU), f, ring * sin(g * TAU)], S = frameOf(key), A = frameOf(sky);
    Object.assign(all, { lid: shot(now).lid * deg, press: pressed(now), lens: [r * cos(a), r * sin(a)], jig: [(halton(i, 11) - .5) * 2 / W, (halton(i, 13) - .5) * 2 / H], key, sky, sunX: S[0], sunY: S[1], sunZ: S[2], skyX: A[0], skyY: A[1], skyZ: A[2] });
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); drop(all);
    for (const [b, [X, Y, Z]] of [[dropA, S], [dropB, A]]) { into(b); gl.clear(gl.DEPTH_BUFFER_BIT); drop({ X, Y, Z }); for (const f of things) f(); } gl.disable(gl.POLYGON_OFFSET_FILL);
    into(many); gl.clear(gl.DEPTH_BUFFER_BIT); gl.depthMask(false); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); back(all); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); shade(all); for (const f of things) f();
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, many.frame); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, look.frame); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    into(film); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(empty); sum({ from: 2, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); if (i % 4 === 3) gl.finish();
  }
  into(glow); gl.bindVertexArray(empty); small({ from: 3 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE4); gl.generateMipmap(gl.TEXTURE_2D); return k.bright;
}

// ---------------------------------------------------------------- the words of the announcement

const type = new OffscreenCanvas(W, H), say = type.getContext("2d"), VOICE = `"Helvetica Neue"`, DARKINK = "#2a0f26", PALE = "#fff6ea";
const ASKED = [[MAIL + .15, NO1, ["Mail?"], 150, 560, PALE], [BELL + .15, NO2, ["Notifications?"], 150, 960, PALE], [MAPS + .15, MAPS + 1.9, ["Maps?"], 1500, 570, PALE], [JOIN + .2, JOIN + 2.0, ["Can others", "join in?"], 120, 470, DARKINK], [DARK + .15, DARK + 1.5, ["Dark", "mode?"], 120, 900, DARKINK]];
function words(t) {
  say.clearRect(0, 0, W, H); say.textBaseline = "alphabetic"; say.textAlign = "left";
  const [at, answer] = SHOWN.findLast(([at]) => t >= at); if (answer && t > at + BAND) stage.says(answer); else if (!answer) for (const [from, pace, text] of [...LINES, ...REPLY.map(([a, x]) => [a, 1e9, x])]) if (t > from + text.length / pace && t > OPEN + 1.5) stage.says(text.trim());   // what stands on the screen, for `check`
  if (t < MAIL) stage.says("Merely a writing machine", () => { say.fillStyle = DARKINK; say.font = `300 128px ${VOICE}`; say.fillText("Merely", 112, 880); say.font = `300 60px ${VOICE}`; say.fillText("a writing machine.", 120, 966); });
  for (const [from, till, text, x, y, colour] of ASKED) if (t >= from && t < till) stage.says(text.join(" "), () => { say.globalAlpha = ramp(t, from, from + .2) * (1 - ramp(t, till - .15, till)); say.fillStyle = colour; say.font = `300 92px ${VOICE}`; text.forEach((l, i) => say.fillText(l, x, y + i * 100)); say.globalAlpha = 1; });
}
stage.draw((t) => {
  const bright = render(t); words(t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); send(8, type); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  into(null); gl.bindVertexArray(empty); develop({ from: 3, glow: 4, words: 8, block: 9, seed: floor(t * stage.fps + .01) % 97 + 1, bright }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 4) throw new Error("a black frame");
});
