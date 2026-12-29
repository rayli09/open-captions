// ---------------------------------------------------------------- when everything happens, in seconds

// `BEAT` is one picture of a burst. A burst is a list of pictures, and then one of them is held.
const BEAT = .2;
// Everything falls on a beat of the music, every .4 s. `TYPED`: how long the two questions take to write.
const T = { draw: .1, drawn: 1.6, ask: 1.9, sent: 3.1, one: 3.2, two: 6.0, three: 8.8, back: 12.4, again: 14.2, what: 15.6, name: 17.2, gull: 18.4, end: 21.2 }, TYPED = [.6, .75], WAIT = .25;
// What is said and shown is in `words.js`; the pictures are in `shelf.js`.
const R = FILM.reasons, ASK = [FILM.ask.first, FILM.ask.then];
const BURSTS = R.map((r, i) => ({ at: [T.one, T.two, T.three][i], cuts: r.quick, hold: r.picture, until: [T.two, T.three, T.back][i] }));
const SCENES = ["chart", ...new Set(R.flatMap((r) => [...r.quick, r.picture]))];
for (const name of [...SCENES.slice(1), FILM.visitor]) if (!SHELF[name]) throw new Error(`words.js: there is no picture "${name}" in shelf.js`);
R.forEach((r, i) => { if (r.quick.length !== [6, 5, 6][i]) throw new Error(`words.js: reason ${i + 1} needs ${[6, 5, 6][i]} quick pictures, it has ${r.quick.length}`); if (!SHELF[r.picture].sign) throw new Error(`shelf.js: "${r.picture}" is held, so it needs a sign`); });
function pictureAt(t) {
  for (const b of BURSTS) if (t >= b.at && t < b.until) { const i = Math.floor((t - b.at) / BEAT + 1e-6); return i < b.cuts.length ? { name: b.cuts[i], since: t - b.at - i * BEAT } : { name: b.hold, since: t - b.at - b.cuts.length * BEAT, held: true, own: (t - b.at - b.cuts.length * BEAT) * 1.5, long: b.until - b.at - b.cuts.length * BEAT }; }
  return { name: "chart", since: t };
}

// ---------------------------------------------------------------- small helpers

// Everything on the line is in a space 1920 wide. A page taller than wide shows 1500 of it, with more sky above and more ground below, and has its words in a space of its own.
const W = 1920, H = 1080, TAU = Math.PI * 2, TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide);
const VIEW = TALL ? { s: .72, x: 250, y: -871, w: 1080, h: 1920, rows: 2670 } : { s: 1, x: 0, y: 0, w: W, h: H, rows: H };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const settle = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * (1 + 7 * x);
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const step = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, hump = (x, at, wide) => Math.exp(-(((x - at) / wide) ** 2));

// ---------------------------------------------------------------- the line

// The whole film hangs on this: one day, as a height over x. The shader has the same in `line`, so change neither.
const FLOOR = 818;
const saturday = (u) => 34 + 205 * step(.06, .29, u) - 62 * hump(u, .405, .055) + 318 * step(.42, .605, u) + 26 * hump(u, .665, .05) - 500 * step(.705, .785, u) + 16 * hump(u, .86, .05);
// The same without the third reason: higher at the end if the number grows, a flatter hill if it falls.
const higher = (u) => u < .66 ? saturday(u) : saturday(.66) - 330 * step(.66, 1.02, u) + 22 * hump(u, .82, .05);
const flatter = (u) => { const a = saturday(u), b = mix(a, 420 - 330 * step(.6, .9, u), step(.44, .66, u)), near = Math.max(0, 1 - Math.abs(a - b) / 50) * step(.66, .7, u); return Math.min(a, b) - near * near * 12.5; };
const gullless = FILM.chart.after > FILM.chart.total ? higher : flatter;
let without = 0, low = 0; const height = (u) => mix(saturday(u), gullless(u), without), yAt = (x) => FLOOR + 120 * low - height(x / W) * (1 - .48 * low);
// How far one has walked along the line, for whoever walks on it.
const WAY = (() => { const a = [0]; for (let x = 1; x < 2100; x++) a[x] = a[x - 1] + Math.hypot(1, yAt(x) - yAt(x - 1)); return a; })();
const along = (from, far) => { let x = from; while (x < 2099 && WAY[x] - WAY[from] < far) x++; return x; };
const HOUR = (h) => 150 + (h - 10) * 180;                                       // ten in the morning to seven

// How far every point is from the line, worked out once and kept as two colours: near an edge it is a true distance,
// so rind, wool and foam are equally thick on the flat and down the cliff.
function distances() {
  const c = document.createElement("canvas"); c.width = W; c.height = VIEW.rows; const q = c.getContext("2d"), image = q.createImageData(W, VIEW.rows), a = image.data, line = Float32Array.from({ length: W + 800 }, (_, x) => FLOOR - saturday((x - 400) / W));
  for (let y = VIEW.y, k = 0; y < VIEW.y + VIEW.rows; y++) for (let x = 0; x < W; x++, k += 4) {
    const under = y - line[x + 400], far = Math.min(399, Math.abs(under) + 1); let best = under * under, at = 0;
    for (let j = 3; j <= far && j * j < best; j += 3) for (const o of [-j, j]) { const e = y - line[x + 400 + o], d = e * e + o * o; if (d < best) { best = d; at = o; } }
    for (const o of [at - 2, at - 1, at + 1, at + 2]) { const e = y - line[x + 400 + o], d = e * e + o * o; if (d < best) best = d; }
    const v = Math.round(clamp((Math.sign(under) * Math.sqrt(best) + 1200) * 24, 0, 65535)); a[k] = v >> 8; a[k + 1] = v & 255; a[k + 3] = 255;
  }
  q.putImageData(image, 0, 0); return c;
}

const CODE = `
  const float TOP = ${VIEW.y}., ROWS = ${VIEW.rows}.; uniform sampler2D far_; uniform float scene, since, clock;
  float hash(vec2 p) { uvec2 q = uvec2(ivec2(floor(p * 8.))) * uvec2(1597334673U, 3812015801U); uint n = (q.x ^ q.y) * 1597334673U; n ^= n >> 15; n *= 2246822519U; n ^= n >> 13; return float(n) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
  float st(float a, float b, float x) { return smoothstep(a, b, x); }
  float hump(float x, float at_, float w) { float q = (x - at_) / w; return exp(-q * q); }
  float line(float u) { return 34. + 205. * st(.06, .29, u) - 62. * hump(u, .405, .055) + 318. * st(.42, .605, u) + 26. * hump(u, .665, .05) - 500. * st(.705, .785, u) + 16. * hump(u, .86, .05); }
  vec3 hex(int c) { return pow(vec3(float((c >> 16) & 255), float((c >> 8) & 255), float(c & 255)) / 255., vec3(2.2)); }
  float cell(vec2 p, out vec2 id) { vec2 i = floor(p); float best = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y); vec2 o = c + .5 + .7 * (vec2(hash(c), hash(c + 31.7)) - .5); float d = length(p - o); if (d < best) { best = d; id = c; } } return best; }
  void main() {
    vec2 p = ${TALL ? `at * vec2(${VIEW.w / VIEW.s}, ${VIEW.h / VIEW.s}) + vec2(${VIEW.x}., ${VIEW.y}.)` : "at * vec2(1920., 1080.)"}; float u = ${TALL ? "p.x / 1920." : "at.x"}, y = 818. - line(u), slope = (line(u + .001) - line(u - .001)) / 3.84;
    float under = p.y - y, d = dot(texelFetch(far_, ivec2(p - vec2(0., TOP)), 0).rg, vec2(65280., 255.)) / 24. - 1200.;   // how deep below the line, and how far from it
    float in_ = st(-1., 1., d); vec3 sky = vec3(0), c = vec3(0); float s = since;
    // Two crests run down from the two tops and part the light side from the dark one.
    float w1 = 26. * sin(p.y * .021) + 60. * (fbm(p * .008) - .5), a1 = 1315. - 330. * pow(clamp((p.y - 210.) / 620., 0., 1.6), .85) + w1, b1 = 1510. + (p.y - 770.) * .75 * step(770., p.y) + w1 * .4, a2 = 565. - 150. * pow(clamp((p.y - 580.) / 420., 0., 1.4), .8) + w1 * .7, b2 = 780. - (p.y - 640.) * .15 + w1 * .5;
    float lee = max(st(-5., 5., p.x - a1) * st(6., -6., p.x - b1), st(-5., 5., p.x - a2) * st(8., -30., p.x - b2) * st(1000., 760., p.y));
    if (scene < .5) { sky = c = hex(0x${FILM.look.ground.slice(1)}); in_ = 0.; }
    ${SCENES.slice(1).map((name, i) => `else if (scene < ${i + 1}.5) {${SHELF[name].picture}\n    }`).join(" ")}
    vec3 all_ = mix(sky, c, in_); if (scene > .5) { all_ *= 1. - .20 * pow(length((at - .5) * vec2(1.05, 1.)) * 1.35, 2.6); all_ *= 1. + .05 * (hash(vec2(floor(clock * 30.), 3.)) - .5); }
    all_ = pow(max(all_, 0.), vec3(1. / 2.2)); float frame = floor(clock * 24.); float g = hash(p + vec2(frame * 37., frame * 91.)) * .6 + hash(floor(p / 2.) + vec2(frame * 53., frame * 29.)) * .9 - .75; all_ += g * (scene < .5 ? .022 : .085) * (1.05 - .5 * dot(all_, vec3(.33)));
    colour = vec4(all_, 1);
  }`;
const pictures = document.getElementById("pictures"); for (const c of [pictures, document.getElementById("over")]) { c.width = VIEW.w; c.height = VIEW.h; }
const paint = stage.shader(pictures, CODE);

// ---------------------------------------------------------------- what is drawn over it

const g = document.getElementById("over").getContext("2d"), { ground: GROUND, ink: INK, accent: RED, paper: PAPER, good: GOOD } = FILM.look, FAINT = INK + "73";
const onLine = () => g.setTransform(VIEW.s, 0, 0, VIEW.s, -VIEW.x * VIEW.s, -VIEW.y * VIEW.s), onPage = (s = 1, x = 0, y = 0) => g.setTransform(s, 0, 0, s, x, y); // the two spaces
const font = (size, weight = 600) => `${weight} ${size}px Say`;
const text = (s, x, y, size, weight = 600, colour = INK, align = "left", track = -.015) => { g.font = font(size, weight); g.letterSpacing = `${size * track}px`; g.textAlign = align; g.fillStyle = colour; g.fillText(s, x, y); };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
function trace(from, to, wide, colour) { g.beginPath(); for (let x = from; x <= to; x += 4) g[x === from ? "moveTo" : "lineTo"](x, yAt(x)); g.lineTo(to, yAt(to)); g.strokeStyle = colour; g.lineWidth = wide; g.lineJoin = g.lineCap = "round"; g.stroke(); }
const X0 = pick(150, 300), X1 = pick(1770, 1700);
/** The words in as many lines as they need to stay within `room`, at most `most`; then they get smaller. [lines, size] */
function lines(s, size, weight, room, most, track = -.015) {
  for (;; size *= .94) { g.font = font(size, weight); g.letterSpacing = `${size * track}px`; const out = [""]; for (const w of s.split(" ")) { const longer = `${out.at(-1)} ${w}`.trim(); if (g.measureText(longer).width <= room || !out.at(-1)) out[out.length - 1] = longer; else out.push(w); } if (out.length <= most && out.every((l) => g.measureText(l).width <= room)) return [out, size]; }
}
const drawnTo = (t) => mix(X0, X1, soft((t - T.draw) / (T.drawn - T.draw)) * .5 + .5 * ramp(t, T.draw, T.drawn));
const START = saturday(X0 / W), sold = (x) => { let s = 0; for (let v = X0; v < x; v += 10) s += saturday(v / W); return s; }, WHOLE = sold(X1);

function hand(x, y, down = 0) { g.save(); g.translate(x, y); g.scale(1.75 - .15 * down, 1.75 - .15 * down); g.beginPath(); for (const [i, [a, b]] of [[0, 0], [0, 25], [6, 19.5], [10.4, 29], [15, 27], [10.8, 17.8], [18.5, 17.8]].entries()) g[i ? "lineTo" : "moveTo"](a, b); g.closePath(); g.shadowColor = "rgba(60,30,0,.35)"; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = INK; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 2; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.stroke(); g.restore(); }
function field(t) {
  const second = t >= T.again, from = second ? T.again : T.ask, sent = second ? T.what : T.sent, words = ASK[second ? 1 : 0], long = TYPED[second ? 1 : 0];
  const n = clamp(Math.floor((t - from - WAIT) / long * words.length + 1), 0, words.length), typed = t < from + WAIT ? "" : words.slice(0, n), press = t > sent - .1 ? Math.max(0, 1 - (t - sent + .1) / .3) : 0;
  g.save(); g.translate(150, 916); g.fillStyle = PAPER; g.beginPath(); g.roundRect(0, 0, 760, 96, 48); g.fill(); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  if (typed) text(typed, 44, 63, 44, 600); else text(FILM.ask.empty, 44, 63, 44, 500, FAINT);
  if (t > from && t < sent && (t * 2 % 1 < .6 || typed)) { g.font = font(44); g.letterSpacing = "-.66px"; const w = typed ? g.measureText(typed).width : 0; g.fillStyle = RED; g.fillRect(48 + w, 26, 4, 46); }
  g.translate(712, 48); g.scale(1 - .16 * press, 1 - .16 * press); disc(0, 0, 36, typed ? RED : INK + "40"); g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-13, 0); g.lineTo(13, 0); g.moveTo(2, -11); g.lineTo(13, 0); g.lineTo(2, 11); g.stroke(); g.restore();
}
// The three answers, on the line where they belong.
const POINTS = R.map((r, i) => ({ ...r, h: [11.67, 14.25, 16.67][i], at: T.back + [.2, .6, 1][i], wide: [262, 300, 262][i] }));
const onField = () => (TALL ? onPage(1.21, 80 - 150 * 1.21, 1390 - 916 * 1.21) : onPage()); // the box where one asks, and the hand
function chart(t) {
  const end = soft((t - T.name) / .5), later = t >= T.back; low = end; without = soft((t - T.what - .05) / .8) * (1 - spring((t - T.gull - .42) * 1.3, 12, 5) * (FILM.undoes && t > T.gull + .42 ? 1 : 0));
  const to = later ? X1 : drawnTo(t); g.save(); onLine();
  if (end < 1) {
    g.globalAlpha = 1 - end;
    // Hours, and a thin rule for each.
    for (let h = pick(10, 11); h <= pick(19, 18); h++) { const x = HOUR(h), is = x <= to + 1; g.fillStyle = INK + "21"; g.fillRect(x - 1.5, is ? yAt(x) : FLOOR, 3, is ? FLOOR + 14 - yAt(x) : 14); text(FILM.chart.ticks[h - 10], x, FLOOR + pick(58, 72), pick(30, 46), 500, INK + "99", "center"); }
    onPage(pick(1, 1.25), 0, pick(0, 70)); const left = pick(150, 64); text(t < T.what + .1 ? FILM.chart.title : FILM.chart.titleAfter || FILM.chart.title, left, 168, 62, 700); const total = later ? mix(FILM.chart.total, FILM.chart.after, soft((t - T.what - .05) / .8)) : FILM.chart.total * sold(to) / WHOLE; g.save(); g.fontVariantNumeric = "tabular-nums"; text(FILM.chart.write(total), left - 4, pick(330, 342), pick(176, 196), 800); g.restore();
    onField(); field(t); onLine();
  }
  g.globalAlpha = 1; const from = mix(X0, -20, end), stop = mix(to, end > 0 ? W + 20 : to, end); trace(from, stop, mix(13, 18, end), INK);
  if (!later && t > T.draw) { const r = 17 * spring((t - T.draw) * 2); disc(to, yAt(to), r + 7, GROUND); disc(to, yAt(to), r, RED); }
  if (later && end < 1) for (const [i, p] of POINTS.entries()) {
    const s = spring((t - p.at) * 1.5, 9, 6), out = i === 2 ? soft((t - T.what) / .3) : 0, k = s * (1 - out) * (1 - end); if (k <= .01) continue; const x = HOUR(p.h), y = yAt(x);
    disc(x, y, 24 * k, GROUND); disc(x, y, 17 * k, RED); const wide = p.wide, z = pick(1, 1.36), bx = TALL ? [290 - x, -30 - wide * z, 1745 - x - wide * z][i] / z + x :  i === 2 ? x + 50 : i ? x - wide - 46 : Math.min(x + 70, HOUR(POINTS[1].h) - POINTS[1].wide - 60) - wide, by = TALL ? y - [176, 236, 190][i] / z : i === 2 ? y - 124 : y - (i === 1 ? 66 : 146);
    g.save(); g.translate(x, y); g.scale(k * z, k * z); g.translate(-x, -y); g.globalAlpha = clamp(k * 1.5) * (1 - end); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(bx, by, wide, 88, 22); g.fill(); g.stroke(); g.save(); g.translate(bx + 50, by + 45); SHELF[p.picture].sign(); g.restore(); text(p.label, bx + 92, by + 58, 40, 700); text(p.sum, bx + wide - 24, by + 58, 40, 600, p.good ? GOOD : RED, "right"); g.restore();
  }
  if (later && end < 1 && FILM.done) {
    const k = spring((t - T.what - .8) * 1.5, 9, 6), x = HOUR(POINTS[2].h), y = yAt(x);
    if (k > .01) {
      disc(x, y, 24 * k, GROUND); disc(x, y, 17 * k, GOOD); g.save(); g.translate(x, y); g.scale(k, k); if (TALL) { g.scale(1.3, 1.3); g.translate(Math.min(0, (1745 - x) / 1.3 - 50 - doneWide), -30); } g.globalAlpha = clamp(k * 1.5) * (1 - end); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.roundRect(50, -124, doneWide, 88, 22); g.fill(); g.stroke();
      g.strokeStyle = GOOD; g.lineWidth = 8; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(84, -80); g.lineTo(97, -66); g.lineTo(120, -94); g.stroke(); text(FILM.done, 142, -66, 40, 700); g.restore();
    }
  }
  onField();
  if (!later && t > T.ask - .7 && t < T.sent + .2) { const p = settle((t - T.ask + .7) * 1.7), q = settle((t - T.sent + .55) * 3.2); hand(mix(mix(1500, 560, p), 872, q), mix(mix(1130, 980, p), 978, q), t > T.sent - .1 ? 1 : 0); }
  if (later && t > T.again - .7 && t < T.name) { const p = settle((t - T.again + .7) * 1.7), q = settle((t - T.what + .55) * 3.2), r = settle((t - T.what - .3) * 1.4); hand(mix(mix(mix(1180, 620, p), 872, q), 1010, r), mix(mix(mix(1130, 980, p), 978, q), 1040, r), Math.abs(t - T.what) < .1 ? 1 : 0); }
  onPage();
  if (end > 0) {
    if (logo) { const p = spring((t - T.name - .1) * 1.4, 9, 6.5), s = Math.min(pick(1300, 920) / logo.width, pick(260, 420) / logo.height); g.globalAlpha = clamp(p * 2); g.drawImage(logo, pick(150, 80), pick(372, 640) - logo.height * s + (1 - p) * 90, logo.width * s, logo.height * s); }
    else if (TALL) { let i = 0; const [rows, size] = lines(FILM.name, 300, 800, 920, 2); rows.forEach((row, j) => [...row].reduce((x, c) => { const p = spring((t - T.name - .1 - i++ * .03) * 1.4, 9, 6.5); g.globalAlpha = clamp(p * 2); text(c, x, 640 - (rows.length - 1 - j) * size * .92 + (1 - p) * 90, size, 800); return x + g.measureText(c).width; }, 76)); }
    else [...FILM.name].reduce((x, c, i) => { const p = spring((t - T.name - .1 - i * .03) * 1.4, 9, 6.5); g.globalAlpha = clamp(p * 2); text(c, x, 372 + (1 - p) * 90, big, 800); return x + g.measureText(c).width; }, 146);
    g.globalAlpha = settle((t - T.name - .5) * 4); if (TALL) { const [rows, size] = lines(FILM.tagline, 84, 600, 920, 2); rows.forEach((row, j) => text(row, 82, 780 + j * size * 1.15, size)); } else text(FILM.tagline, 158, 474, 62, 600); g.globalAlpha = 1; onLine();
    if (t > T.gull) { const p = ramp(t, T.gull, T.gull + .45), x = mix(2050, 1640, soft(p)), y = p < 1 ? mix(120, yAt(1640), p * p) : yAt(1640); if (TALL) { g.translate(x, y); g.scale(1.3, 1.3); g.translate(-x, -y); } visitor(x, y, p < 1 ? 1 : 0, t); if (TALL) onLine(); if (FILM.visitorSays) { g.globalAlpha = settle((t - T.gull - .95) * 3); text(FILM.visitorSays, pick(1640, 1600), yAt(1640) - pick(190, 240), 54, 800, RED, "center"); g.globalAlpha = 1; } }
  }
  g.restore();
}
// The last visitor: a picture's own small figure, or its sign in a round badge.
function visitor(x, y, flying, t) {
  const own = SHELF[FILM.visitor].small; if (own) return own(x, y, flying, t);
  g.save(); g.translate(x, y - 74); g.rotate(flying ? .5 * Math.sin(t * 9) : 0); g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 66, 0, TAU); g.fill(); g.stroke(); g.save(); g.scale(1.6, 1.6); SHELF[FILM.visitor].sign(); g.restore(); g.restore();
}
function caption(p) {
  if (!p.held) return; const { when, say, size: small } = R.find((r) => r.picture === p.name), { ink, late = 0 } = SHELF[p.name], a = spring((p.since - .1 - late) * 1.6, 8, 7), b = spring((p.since - .25 - late) * 1.6, 8, 7), dark = ink === "dark" ? INK : "#fff";
  if (TALL) { onPage(); g.save(); g.shadowColor = ink === "dark" ? "transparent" : "rgba(10,30,60,.35)"; g.shadowBlur = 26; g.globalAlpha = clamp(a * 2); text(when, 84, 270 + (1 - a) * 40, 100, 600, dark); g.globalAlpha = clamp(b * 2); const [rows, size] = lines(say, 172, 800, 920, 2, -.025); rows.forEach((row, j) => text(row, 78, 440 + j * size * 1.02 + (1 - b) * 50, size, 800, dark, "left", -.025)); g.restore(); return onLine(); }
  g.save(); g.shadowColor = ink === "dark" ? "transparent" : "rgba(10,30,60,.35)"; g.shadowBlur = 26; g.globalAlpha = clamp(a * 2); text(when, 118, 214 + (1 - a) * 40, 78, 600, dark); g.globalAlpha = clamp(b * 2); text(say, 114, 340 + (1 - b) * 50, small, 800, dark, "left", -.025); g.restore();
}

// Lines that would not fit stop the film, by name. The name gets smaller instead, and an answer's box wider.
let big = 236, doneWide = 0;
function tooWide() {
  const long = [], wide = (s, size, weight, track = -.015) => { g.font = font(size, weight); g.letterSpacing = `${size * track}px`; return g.measureText(s).width; };
  const fits = (what, s, size, weight, most, track) => { const w = wide(s, size, weight, track); if (w > most) long.push(`${what} "${s}" is ${Math.round(w)} wide, ${most} fit`); };
  big = Math.min(236, 236 * 1640 / wide(FILM.name, 236, 800)); fits("tagline", FILM.tagline, 62, 600, 1400); fits("chart.title", FILM.chart.title, 62, 700, 1000); fits("chart.titleAfter", FILM.chart.titleAfter || "", 62, 700, 1000);
  for (const n of [FILM.chart.total, FILM.chart.after]) fits("chart.write", FILM.chart.write(n), 176, 800, 760); for (const k of ["empty", "first", "then"]) fits(`ask.${k}`, FILM.ask[k], 44, 600, 600); FILM.chart.ticks.forEach((s) => fits("chart.ticks", s, 30, 500, 150));
  R.forEach((r, i) => { fits(`reason ${i + 1}, say:`, r.say, 122, 800, 1250, -.025); r.size = Math.min(122, 122 * 1000 / wide(r.say, 122, 800, -.025)); fits(`reason ${i + 1}, when:`, r.when, 78, 600, 700); const w = 92 + wide(r.label, 40, 700) + 4 + wide(r.sum, 40, 600) + 24, room = !r.sum ? w : w > POINTS[i].wide ? w + 20 : POINTS[i].wide; if (room > 440) long.push(`reason ${i + 1}, label and sum: ${Math.round(room)} wide, 440 fit`); POINTS[i].wide = room; });
  if (POINTS[0].wide + POINTS[1].wide > 760) long.push(`labels and sums of reasons 1 and 2: ${Math.round(POINTS[0].wide + POINTS[1].wide)} wide together, 760 fit`);
  fits("done", FILM.done, 40, 700, 320); doneWide = 120 + wide(FILM.done, 40, 700); if (FILM.chart.ticks.length !== 10) long.push(`chart.ticks: ${FILM.chart.ticks.length} instead of 10`); if (long.length) throw new Error(`words.js: ${long.join("; ")}`);
}

// ---------------------------------------------------------------- every frame

let ready = false, far_, logo = null;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([600, 700, 800].map((w) => document.fonts.load(`${w} 90px Say`))); if (FILM.logo) { logo = new Image(); logo.src = `assets/${FILM.logo}`; await logo.decode(); } tooWide(); far_ = distances(); ready = true; }
  const p = pictureAt(t); paint({ far_, scene: SCENES.indexOf(p.name), since: p.own ?? p.since, clock: t }); onPage(); g.globalAlpha = 1; g.clearRect(0, 0, VIEW.w, VIEW.h); onLine();
  if (p.name === "chart") chart(t); else { without = low = 0; SHELF[p.name].over?.(p.own ?? p.since, t); caption(p); }
});
