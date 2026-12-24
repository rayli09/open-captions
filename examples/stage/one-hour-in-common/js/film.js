const W = 1920, H = 1080, TAU = Math.PI * 2, TEXT = "Baskerville", NOTE = "Avenir Next";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ease = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const board = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");

// ---------------------------------------------------------------- where and when
const PLACES = {
  "Málaga": { zone: "Europe/Madrid", lat: 36.72, lon: -4.42 },
  "Doha": { zone: "Asia/Qatar", lat: 25.29, lon: 51.53 },
  "Auckland": { zone: "Pacific/Auckland", lat: -36.85, lon: 174.76 },
};
const utc = (text) => Date.parse(text + ":00Z"), MIN = 60000;
// The seconds where the film cuts, or where the hours begin to run.
const RUN1 = 3.9, NOTED = 4.85, RUN2 = 8.0, DAWN = 8.4, MORNING = 9.45, WIDE = 9.9, REPLY = 11.3, LINE = 13.7, NEAR = 16.4, MONDAYS = 17.55, AWAY = 20.95, RUN3 = 22.1, HERE = 23.3, TWO = 24.1, LAST = 27.65;
const MONDAY = [MONDAYS, MONDAYS + .95, MONDAYS + 1.8, MONDAYS + 2.6];
// Film time to world time. Between two rows the hours run evenly, or gather speed and slow down where the row says so.
const HOURS = [
  [0, "2026-02-09T07:04"], [RUN1, "2026-02-09T07:06"], [NOTED, "2026-02-10T02:20", 1], [RUN2, "2026-02-10T02:21"], [DAWN, "2026-02-10T06:22"], [MORNING, "2026-02-10T07:00"], [LINE, "2026-02-10T07:02"],
  [LINE, "2026-02-11T07:12"], [MONDAYS, "2026-02-11T07:14"], [MONDAYS, "2026-02-16T07:05"], [MONDAY[1], "2026-02-16T07:05"], [MONDAY[1], "2026-02-23T07:09"], [MONDAY[2], "2026-02-23T07:09"],
  [MONDAY[2], "2026-03-02T07:06"], [MONDAY[3], "2026-03-02T07:06"], [MONDAY[3], "2026-03-09T07:08"], [AWAY, "2026-03-09T07:08"], [AWAY, "2026-03-13T22:10"], [RUN3, "2026-03-13T22:11"], [HERE, "2026-03-14T21:20", 1], [40, "2026-03-14T21:26"],
].map(([t, when, run]) => [t, utc(when), run]);
const world = (t) => { let k = 0; while (k < HOURS.length - 2 && t >= HOURS[k + 1][0]) k++; const [a, x] = HOURS[k], [b, y, run] = HOURS[k + 1], p = clamp((t - a) / (b - a || 1)); return mix(x, y, run ? soft(p) : p); };
const LANDED = HERE - .55, city = (t) => t < AWAY ? "Málaga" : t < LANDED ? "Doha" : "Auckland";
const clocks = {}, days = {};
for (const [name, { zone }] of Object.entries(PLACES)) {
  clocks[name] = new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
  days[name] = new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "short", day: "numeric", month: "short" });
}
const clock = (name, ms) => clocks[name].format(ms).replace(/\s/, " ").toLowerCase(), day = (name, ms) => days[name].format(ms).replace(",", "");
// How high the sun stands, in degrees, from the formulas of the Astronomical Almanac for low precision.
function sun(name, ms) {
  const { lat, lon } = PLACES[name], R = Math.PI / 180, n = (ms - Date.UTC(2000, 0, 1, 12)) / 864e5, L = (280.46 + .9856474 * n) * R, g = (357.528 + .9856003 * n) * R;
  const l = L + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R, ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), d = Math.asin(Math.sin(e) * Math.sin(l));
  const h = ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * R - ra;
  return Math.asin(Math.sin(lat * R) * Math.sin(d) + Math.cos(lat * R) * Math.cos(d) * Math.cos(h)) / R;
}
const local = (name, ms) => { const at = clocks[name].formatToParts(ms), get = (k) => at.find((p) => p.type === k).value; return get("hour") % 12 + get("minute") / 60 + (/p/i.test(get("dayPeriod")) ? 12 : 0); };

// ---------------------------------------------------------------- the document
const FIELDS = {}, KEYS = [], GOES = { red: [], blue: [] }, INK = { red: "#e2331c", blue: "#1746e0" };
const field = (name, x, y, size, text = "", more = {}) => FIELDS[name] = { name, x, y, size, face: TEXT, weight: 400, lead: size * 1.2, log: [{ t: -9, chars: [...text].map((c) => ({ c, born: -9 })) }], ...more };
const LEFT = 560, SMALL = 80;
field("title", LEFT - 6, 356, 166, "Pancakes for one");
field("flour", LEFT, 490, SMALL, "60 g flour"); field("milk", LEFT, 580, SMALL, "120 ml milk"); field("egg", LEFT, 670, SMALL);
field("turn", LEFT, 852, SMALL); field("with", LEFT, 946, SMALL);
// Slips of paper in the margin: who wrote it, where it lies, and what it says about itself.
const SLIPS = [
  { who: "red", w: 404, h: 262, field: "ask", from: NOTED + .12 }, { who: "blue", w: 404, h: 178, field: "reply", from: REPLY - .2 }, { who: "blue", w: 404, h: 146, field: "last", from: LAST },
];
for (const s of SLIPS) field(s.field, 26, 62, 46, "", { face: NOTE, weight: 500, lead: 54, slip: s });

const now = (f, t) => { let k = f.log.length - 1; while (k > 0 && f.log[k].t > t) k--; return f.log[k].chars; };
const press = (who, t, f, chars, i, c) => { f.log.push({ t, chars }); GOES[who].push({ t, f, i }); KEYS.push({ t, who, c }); };
// Two people at two keyboards. Blue plays bursts and then thinks; red goes steadily, with two fingers, and waits before every word.
const HANDS = { blue: { gap: .056, word: .03, sway: .5 }, red: { gap: .092, word: .075, sway: .35 } }, chance = dice(8);
const type = (who, t, name, text, { fast = 1, at } = {}) => {
  const f = FIELDS[name], hand = HANDS[who]; let i = at ?? now(f, t).length;
  for (const c of text) { const chars = [...now(f, t)]; chars.splice(i++, 0, { c, who, born: t }); press(who, t, f, chars, i, c); t += (hand.gap * (1 + (chance() - .5) * 2 * hand.sway) + (c === " " ? hand.word * chance() * 1.6 : 0) + (c === "." || c === "," ? .12 : 0)) / fast; }
  return t;
};
const back = (who, t, name, count, { fast = 1, at } = {}) => {
  const f = FIELDS[name]; let i = at ?? now(f, t).length;
  for (let k = 0; k < count; k++) { const chars = [...now(f, t)]; chars.splice(--i, 1); press(who, t, f, chars, i, "back"); t += (k ? .062 : .17) / fast * (1 + (chance() - .5) * .3); }
  return t;
};
const go = (who, t, name, at, takes = .2) => { const f = FIELDS[name]; GOES[who].push({ t, f, i: at ?? now(f, t).length, takes }); };
const STEP = [[MONDAYS - 1.3, MONDAYS], [LAST - .8, LAST]];     // where both blink in step
const SLEEP = { blue: [[RUN1 + .2, MORNING - .45], [AWAY - .4, HERE + .2]], red: [[RUN1 + .5, NOTED - .1], [RUN3 + .3, HERE - .2]] };

{
  go("blue", -5, "title"); go("red", -5, "egg");
  let t = type("red", .3, "egg", "one e"); t = back("red", t + .36, "egg", 5); type("red", t + .24, "egg", "half an egg");
  go("blue", 2.85, "milk", undefined, .26); go("blue", 3.3, "egg", undefined, .2);
  go("red", NOTED + .1, "ask", 0, .01); type("red", NOTED + .25, "ask", "What do I\ndo with the\nother half?", { fast: 1.46 });
  go("blue", REPLY - .22, "reply", 0, .3); t = type("blue", REPLY + .12, "reply", "Mine’s in the\nfridge.", { fast: 1.2 }); type("blue", t + .42, "reply", " Waiting.", { fast: 1.1 });
  go("red", LINE, "turn", 0, .01); t = type("red", LINE + .12, "turn", "Turn it when ", { fast: 1.15 });
  go("blue", t + .5, "turn", undefined, .26); t = type("blue", t + .86, "turn", "it lets go."); go("red", t + .12, "turn", undefined, .36);
  let m = MONDAY[0]; go("blue", m, "turn", undefined, .01); go("red", m, "with", 0, .01); type("red", m + .04, "with", "With lemon.", { fast: 1.6 });
  m = MONDAY[1]; go("blue", m, "with", undefined, .01); t = back("blue", m + .08, "with", 6, { fast: 1.7 }); type("blue", t + .03, "with", "sugar.", { fast: 1.4 });
  m = MONDAY[2]; go("red", m, "with", undefined, .01); t = back("red", m + .06, "with", 6, { fast: 1.7 }); type("red", t + .02, "with", "lemon.", { fast: 1.8 });
  m = MONDAY[3]; go("blue", m, "with", undefined, .01); t = back("blue", m + .06, "with", 1); type("blue", t - .08, "with", " and sugar.", { fast: 1.8 });
  go("red", AWAY, "with", undefined, .01); go("blue", AWAY, "title", undefined, .01);
  t = back("blue", TWO, "title", 3); go("red", TWO + .1, "title", undefined, .34); t = type("red", t + .36, "title", "two");
  go("blue", t + .3, "flour", 2, .2); go("red", t + .36, "milk", 3, .2); const both = t + .52;
  let b = back("blue", both, "flour", 2, { at: 2 }); type("blue", b, "flour", "120", { at: 0 });
  let r = back("red", both + .05, "milk", 3, { at: 3 }); r = type("red", r, "milk", "240", { at: 0 });
  go("blue", b + .3, "egg", 7, .2); go("red", r + .1, "egg", 11, .2); b = back("blue", b + .52, "egg", 7, { at: 7, fast: 1.6 }); type("blue", b, "egg", "one", { at: 0 });
  go("blue", LAST, "last", 0, .01); t = type("blue", LAST + .12, "last", "Pass the lemon.", { fast: 1.2 }); go("red", t + .32, "last", undefined, .34); STEP.push([t + .5, 99]);
}
for (const who in GOES) GOES[who].sort((a, b) => a.t - b.t); KEYS.sort((a, b) => a.t - b.t);

// Where a slip lies. The question waits on the dark side of the line until it is eight over there.
function place(s, t) {
  if (t < s.from) return null;
  if (s.field === "ask") { const p = ease(ramp(t, WIDE + .15, WIDE + .95)); return t >= LINE && t < AWAY ? null : { x: mix(1428, 96, p), y: mix(600, 566, p) + 130 * Math.sin(Math.PI * p), z: 13 + 46 * Math.sin(Math.PI * p) }; }
  if (s.field === "reply") return t >= LINE && t < AWAY ? null : { x: 96, y: 846, z: 13 + 20 * (1 - soft(ramp(t, s.from, s.from + .16))) };
  return { x: 1428, y: 520, z: 13 + 20 * (1 - soft(ramp(t, s.from, s.from + .16))) };
}
const says = (s, t) => s.field === "ask" ? (t < MORNING ? "Held until 8:00 am" : "Held 4 h 40 min") : s.field === "reply" || t < LAST + 1.15 ? "" : "Held 0 seconds";

// ---------------------------------------------------------------- type
const ruler = board(8, 8), widths = new Map();
const wide = (f, text) => { const key = f.name + "|" + text; if (!widths.has(key)) { ruler.font = `${f.weight} ${f.size}px ${f.face}`; widths.set(key, ruler.measureText(text).width); } return widths.get(key); };
const spot = (f, t, i) => {          // where the caret stands before the letter i
  const before = now(f, t).slice(0, i).map((k) => k.c).join("").split("\n"), s = f.slip && (place(f.slip, t) ?? { x: 0, y: 0, z: 0 });
  return { x: f.x + (s ? s.x : 0) + wide(f, before.at(-1)) + f.size * .06, y: f.y + (s ? s.y : 0) + (before.length - 1) * f.lead, size: f.size, z: s ? s.z : 0 };
};
const INKED = [18, 20, 30], hex = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
function write(g, f, t) {
  const s = f.slip && place(f.slip, t); if (f.slip && !s) return;
  const chars = now(f, t); g.font = `${f.weight} ${f.size}px ${f.face}`; g.textBaseline = "alphabetic"; g.textAlign = "left";
  const text = chars.map((k) => k.c).join(""); if (!text) return;
  stage.says(text.replace(/\n/g, " "), () => {
    let line = "", row = 0;
    for (const k of chars) {
      if (k.c === "\n") { line = ""; row++; continue; }
      const dry = soft(ramp(t - k.born, .25, 1.5)), own = hex(k.who ? INK[k.who] : "#12141e");
      g.fillStyle = `rgb(${INKED.map((c, n) => Math.round(mix(own[n], c, dry)))})`;
      g.fillText(k.c, f.x + (s ? s.x : 0) + wide(f, line + k.c) - wide(f, k.c), f.y + (s ? s.y : 0) + row * f.lead); line += k.c;
    }
  });
}

// ---------------------------------------------------------------- the two carets
// They have a height: awake they stand up from the paper, a blink is going down into it, and asleep they lie flush.
function caret(who, t) {
  const list = GOES[who]; let k = list.length - 1; while (k > 0 && list[k].t > t) k--;
  const a = list[k], b = spot(a.f, t, a.i); let p = 1, from = b;
  if (a.takes) { const c = list[k - 1]; p = soft(ramp(t, a.t, a.t + a.takes)); if (c && p < 1) from = spot(c.f, a.t, c.i); }
  const at = Object.fromEntries(["x", "y", "size", "z"].map((n) => [n, mix(from[n], b[n], p)])), since = t - a.t - (a.takes ?? 0);
  const beat = ((since - .5) % 1.06 + 1.06) % 1.06, blink = since < .5 ? 1 : 1 - soft(ramp(beat, 0, .09)) + soft(ramp(beat, .47, .56));
  let up = clamp(blink), awake = 1; const step = STEP.find(([a, b]) => t >= a && t < b);
  if (step) { const q = (t - step[0]) % 1.06; up = t - step[0] < 1.06 ? 1 : 1 - soft(ramp(q, 0, .09)) + soft(ramp(q, .47, .56)); }
  for (const [down, rise] of SLEEP[who]) { const s = soft(ramp(t, down, down + .3)) * (1 - soft(ramp(t, rise, rise + .5))); awake = Math.min(awake, 1 - s); if (t > rise && t < rise + 1.1) up = 1; }
  return { ...at, up: up * awake, awake, half: at.size * .036, high: at.size * .36 * up * awake, there: mix(.6, mix(.1, 1, up), awake) };
}

// ---------------------------------------------------------------- light
const LUX = (alt) => .86 * soft(ramp(alt, -8.5, -3)) + .14 * ramp(alt, -3, 12);   // what an eye that has got used to it sees
function light(t) {
  const ms = world(t), her = city(t), a = sun(her, ms), b = sun("Auckland", ms), hour = local("Auckland", ms), here = her === "Auckland";
  const left = t >= AWAY ? 0 : LUX(a), lamp = soft(ramp(b, 5, 2.5)) * (hour > 12 ? 1 - soft(ramp(hour, 22.6, 23)) : 0), sunny = soft(ramp(b, 5, 14));
  const both = Math.min(left * 1.2, lamp, 1);
  return { ms, left, lamp, sunny, both, alt: Math.max(b, 6), dawn: a };
}

// ---------------------------------------------------------------- camera: x and y looked at, width seen, tilt and turn in degrees, focus and aperture
const VIEW = { x: 960, y: 540, w: 1920, tilt: 0, turn: 0, open: 2, fx: 0, fy: 0 };
const shots = [
  [0, RUN2, (t) => { const p = ease(ramp(t, RUN1 + .15, NOTED + .2)), q = ramp(t, 0, RUN1); return { x: mix(mix(968, 960, q), 1430, p), y: mix(540, 716, p), w: mix(mix(1860, 1910, q), 950, p) - ramp(t, NOTED, RUN2) * 26, tilt: mix(4, 15, p), turn: mix(0, 4, p), open: mix(3, 9, p) }; }],
  [RUN2, WIDE, (t) => { const c = caret("blue", RUN2 + .2), q = ramp(t, RUN2, WIDE); return { x: c.x + 16 - 8 * q, y: c.y + 41 - 9 * q, w: 286 - 22 * q, tilt: 34, turn: 9, open: 9 }; }],
  [WIDE, LINE, (t) => { const p = ease(ramp(t, WIDE + .75, WIDE + 1.6)); return { x: mix(880, 580, p), y: mix(560, 733, p), w: mix(1760, 1084, p) - 20 * ramp(t, REPLY, LINE), tilt: mix(6, 12, p), turn: mix(0, -3, p), open: mix(3, 8, p) }; }],
  [LINE, NEAR, (t) => ({ x: 938, y: FIELDS.turn.y + 62, w: 806 - 26 * ramp(t, LINE, NEAR), tilt: 11, turn: -2, open: 7 })],
  [NEAR, MONDAYS, (t) => { const c = spot(FIELDS.turn, t, 24), q = ramp(t, NEAR, MONDAYS); return { x: c.x - 20 + 4 * q, y: c.y - 8, w: 316 - 16 * q, tilt: 46, turn: -20, open: 8 }; }],
  [MONDAYS, AWAY, () => ({ x: 945, y: 948, w: 874, tilt: 7, turn: 0, open: 7 })],
  [AWAY, LAST - .1, (t) => { const p = ease(ramp(t, TWO - .75, TWO + .55)); return { x: mix(960, 1130, p), y: mix(540, 432, p), w: mix(mix(1920, 1890, ramp(t, AWAY, TWO)), 1280, p), tilt: 6, open: mix(3, 6, p) }; }],
  [LAST - .1, 99, (t) => ({ x: 1712, y: 660, w: 860 - 26 * ramp(t, LAST, 30), tilt: 12, turn: 3, open: 8 })],
];
const view = (t) => ({ ...VIEW, ...shots.find(([a, b]) => t >= a && t < b)[2](t) });
function eye(v) {
  const p = v.tilt * Math.PI / 180, q = v.turn * Math.PI / 180, far = v.w * 1.55, spin = ([x, y, z]) => [x * Math.cos(q) - y * Math.sin(q), x * Math.sin(q) + y * Math.cos(q), z];
  const right = spin([1, 0, 0]), down = spin([0, Math.cos(p), -Math.sin(p)]), into = spin([0, -Math.sin(p), -Math.cos(p)]), at = [v.x - into[0] * far, v.y - into[1] * far, -into[2] * far], half = .5 / 1.55;
  // What of the page can be seen, so that the type is only drawn there, and as large as it is seen.
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [u, w] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const d = [0, 1, 2].map((k) => into[k] + right[k] * u * half + down[k] * w * half * H / W), s = -at[2] / d[2]; x0 = Math.min(x0, at[0] + d[0] * s); x1 = Math.max(x1, at[0] + d[0] * s); y0 = Math.min(y0, at[1] + d[1] * s); y1 = Math.max(y1, at[1] + d[1] * s); }
  const m = v.w * .03; return { right, down, into, at, half, far, rect: [x0 - m, y0 - m, x1 + m, y1 + m] };
}

// ---------------------------------------------------------------- the picture
const film = document.getElementById("film").getContext("2d"), glass = document.createElement("canvas"); glass.width = W; glass.height = H;
const gl = glass.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }), TW = 2560, TH = 1600, type2 = board(TW, TH);
const shader = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }")); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, CODE));
gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog)); gl.useProgram(prog); gl.viewport(0, 0, W, H);
const at = {}, u = (name) => at[name] ??= gl.getUniformLocation(prog, name), aniso = gl.getExtension("EXT_texture_filter_anisotropic");
const picture = (unit, name, wrap) => { const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.uniform1i(u(name), unit); return (canvas, srgb) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); }; };
const setInk = picture(0, "ink", gl.CLAMP_TO_EDGE), setTooth = picture(1, "tooth", gl.REPEAT), setCookie = picture(2, "cookie", gl.CLAMP_TO_EDGE);

// Paper: fibres laid any way over a cloudy ground, as slopes in red and green and tone in blue. It repeats without a seam.
{
  const N = 1024, g = board(N, N), r = dice(4); g.fillStyle = "#808080"; g.fillRect(0, 0, N, N);
  const everywhere = (x, y, reach, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) if (x + dx > -reach && x + dx < N + reach && y + dy > -reach && y + dy < N + reach) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
  for (let i = 0; i < 700; i++) { const s = 20 + 70 * r(), v = r() < .5 ? 0 : 255; everywhere(r() * N, r() * N, s, () => { const c = g.createRadialGradient(0, 0, 0, 0, 0, s); c.addColorStop(0, `rgba(${v},${v},${v},.07)`); c.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = c; g.fillRect(-s, -s, 2 * s, 2 * s); }); }
  for (let i = 0; i < 9000; i++) { const a = r() * TAU, l = 12 + 60 * r() ** 2, bend = (r() - .5) * l * .7, v = r() < .5 ? 40 : 225, w = .7 + 2.2 * r() ** 2, o = .10 + .2 * r(); everywhere(r() * N, r() * N, l, () => { g.rotate(a); g.strokeStyle = `rgba(${v},${v},${v},${o})`; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, bend, l / 2, 0); g.stroke(); }); }
  const high = g.getImageData(0, 0, N, N), out = g.createImageData(N, N), h = (x, y) => high.data[((y + N) % N * N + (x + N) % N) * 4];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = (y * N + x) * 4; out.data[k] = clamp(128 - (h(x + 1, y) - h(x - 1, y)) * 1.6, 0, 255); out.data[k + 1] = clamp(128 - (h(x, y + 1) - h(x, y - 1)) * 1.6, 0, 255); out.data[k + 2] = clamp(128 + (h(x, y) - 128) * 1.4, 0, 255); out.data[k + 3] = 255; }
  g.putImageData(out, 0, 0); setTooth(g.canvas);
}
// What stands in front of the windows. Red: hers, six panes. Green: his, with a lemon tree outside.
const PANE = board(1024, 1024);
function windows(t) {
  const g = PANE; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 1024); g.globalCompositeOperation = "lighter";
  g.fillStyle = "#f00"; for (let i = 0; i < 4; i++) g.fillRect(-40 + i * 268, 0, 240, 1024);
  g.fillStyle = "#0f0"; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) g.fillRect(-30 + i * 372, -40 + k * 372, 344, 344);
  g.globalCompositeOperation = "multiply"; g.fillStyle = "#f0f"; const r = dice(21);
  for (let i = 0; i < 26; i++) { const x = 1024 * r(), y = 1024 * r(), l = 120 + 260 * r(); g.strokeStyle = `rgba(255,${190 + 30 * r()},255,.5)`; g.lineWidth = 8 + 34 * r(); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - l * .2, y + l * .3, x + l * .1, y + l * .6, x - l * .25, y + l); g.stroke(); }   // old glass
  for (const [b, [x, y, lean, l, lemon]] of [[850, 0, 2.62, 330, 0], [840, 10, 2.16, 400, .74], [850, 20, 1.80, 330, .80], [900, -10, 2.95, 420, 0], [985, -20, 1.86, 430, .88]].entries()) {
    const a = lean + .015 * Math.sin(t * .9 + b), on = (q) => [x + Math.cos(a + q * .25) * l * q, y + Math.sin(a + q * .25) * l * q];
    g.strokeStyle = "#f0f"; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); for (let q = .1; q < .95; q += .1) g.lineTo(...on(q)); g.stroke();
    for (let i = 0; i < 13; i++) { const q = (i + 1) / 13, aim = a + (i % 2 ? 1 : -1) * (.7 + .3 * r()) + .05 * Math.sin(t * 1.7 + i + b * 2), n = 58 + 30 * r(); g.save(); g.translate(...on(q)); g.rotate(aim); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(n * .45, -n * .34, n, 0); g.quadraticCurveTo(n * .45, n * .34, 0, 0); g.fill(); g.restore(); }
    if (lemon) { const [px, py] = on(lemon); g.save(); g.translate(px, py); g.rotate(.12 + .04 * Math.sin(t * .8 + b)); g.fillRect(-2, 0, 4, 30); g.translate(0, 72); g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(46, -40, 44, 30, 10, 42); g.quadraticCurveTo(4, 55, -4, 43); g.bezierCurveTo(-44, 32, -46, -38, 0, -46); g.fill(); g.restore(); }
  }
  setCookie(g.canvas);
}

function draw(t) {
  if (gl.isContextLost()) throw new Error("the graphics card was taken away");
  const v = view(t), e = eye(v), L = light(t), macro = ramp(v.w, 1200, 420), frame = Math.floor(t * stage.fps + .01);
  // The type, only what is seen of it.
  const g = type2, [x0, y0, x1, y1] = e.rect; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#fff"; g.fillRect(0, 0, TW, TH); g.setTransform(TW / (x1 - x0), 0, 0, TH / (y1 - y0), -x0 * TW / (x1 - x0), -y0 * TH / (y1 - y0));
  for (const f of Object.values(FIELDS)) if (!f.slip) write(g, f, t);
  const lying = SLIPS.map((s) => [s, place(s, t)]);
  for (const [s, p] of lying) if (p) {
    g.fillStyle = "#fff"; g.fillRect(p.x, p.y, s.w, s.h); g.fillStyle = INK[s.who]; g.fillRect(p.x, p.y, 7, s.h); write(g, FIELDS[s.field], t);
    if (says(s, t)) stage.says(says(s, t), () => { g.font = `600 34px ${NOTE}`; g.fillStyle = { red: "#b4200c", blue: "#1034ac" }[s.who]; g.fillText(says(s, t), p.x + 26, p.y + s.h - 24); });
  }
  windows(t); setInk(type2.canvas, true);

  const c = [caret("blue", t), caret("red", t)]; if (Math.abs(c[0].x - c[1].x) < c[0].size * .19 && Math.abs(c[0].y - c[1].y) < 6) c[1].x = c[0].x + c[0].size * .19;
  gl.uniform3fv(u("eye"), e.at); gl.uniform3fv(u("right"), e.right); gl.uniform3fv(u("down"), e.down); gl.uniform3fv(u("into"), e.into); gl.uniform1f(u("half_"), e.half); gl.uniform1f(u("far"), e.far);
  gl.uniform1f(u("open_"), v.open); gl.uniform1f(u("frame"), frame % 997); gl.uniform1f(u("count"), macro > .3 ? 28 : 12); gl.uniform1f(u("macro"), macro); gl.uniform4fv(u("rect"), e.rect);
  gl.uniform4fv(u("bar"), c.flatMap((k) => [k.x, k.y - k.size * .28, k.size * .52, k.half])); gl.uniform3fv(u("tall"), c.flatMap((k) => [k.high, k.z, k.there])); gl.uniform3fv(u("paint"), [.012, .055, .74, .78, .035, .012]);
  gl.uniform4fv(u("slip"), lying.flatMap(([s, p]) => p ? [p.x + s.w / 2, p.y + s.h / 2, s.w / 2, s.h / 2] : [0, 0, 0, 0])); gl.uniform1fv(u("slipz"), lying.map(([, p]) => p ? p.z : 0));
  const unit = (v) => { const n = Math.hypot(...v); return v.map((k) => k / n); }, high = 1 / Math.tan(L.alt * Math.PI / 180), day = soft(ramp(L.dawn, 1, 24)), wander = 26 * Math.sin(t * .5) + (t > MONDAYS && t < AWAY ? 46 * Math.sin(MONDAY.filter((m) => m <= t).length * 2.1) : 0);
  gl.uniform3fv(u("to"), [...unit([-1, -.32, .62]), 2050, 210, 560, ...unit([high * .86, -high * .5, 1])]);
  const blue = [mix(.11, .8, day), mix(.47, .9, day), 1.0], amber = [1.0, .46, .07];
  gl.uniform3fv(u("glow"), [...blue.map((k) => k * L.left * .95), ...amber.map((k) => k * L.lamp * 1.0), ...[1, .83, .56].map((k) => k * L.sunny * 1.0)]);
  const reach = ease(ramp(t, HERE - .2, HERE + .75));
  gl.uniform4fv(u("shape"), [mix(120, 1420, soft(ramp(L.left, .1, .75))) + wander, 40, .20, .22, mix(420, 1090, L.lamp) - wander, 30, 0, .12, mix(1190 + wander, -900, reach), 20, -.30, .035]);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  const one = new Uint8Array(4); gl.readPixels(W >> 1, H >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
  film.globalCompositeOperation = "source-over"; film.filter = "none"; film.drawImage(glass, 0, 0);
  film.globalCompositeOperation = "screen"; film.globalAlpha = .10; film.filter = "blur(26px)"; film.drawImage(glass, 0, 0); film.filter = "none"; film.globalAlpha = 1; film.globalCompositeOperation = "source-over";
  chrome(t, L);
}

// ---------------------------------------------------------------- the two clocks and the name, the same in every shot
function chrome(t, L) {
  const her = city(t), g = film, pale = [236, 238, 246], tone = (lit) => `rgb(${INKED.map((c, n) => Math.round(mix(pale[n], c, soft(ramp(lit, .1, .3)))))})`;
  const put = (text, x, y, font, align = "left") => stage.says(text, () => { g.font = font; g.textAlign = align; g.fillText(text, x, y); });
  const close = t >= RUN2 && t < WIDE, l = city(t) === "Auckland" ? L.sunny : close ? L.left - .42 : L.left, r = close ? l : Math.max(L.lamp, L.sunny);
  g.fillStyle = tone(l); put(her, 96, 96, `600 44px ${NOTE}`); put(clock(her, L.ms), 96, 146, `500 44px ${NOTE}`); put(day(her, L.ms), 96, 192, `500 34px ${NOTE}`);
  g.fillStyle = tone(r); put("Auckland", 1824, 96, `600 44px ${NOTE}`, "right"); put(clock("Auckland", L.ms), 1824, 146, `500 44px ${NOTE}`, "right"); put(day("Auckland", L.ms), 1824, 192, `500 34px ${NOTE}`, "right");
  const shown = t < RUN1 + .2 ? 1 : t > LAST + 1.1 ? 1 : 0;
  if (shown) { g.fillStyle = tone(r); put("Eightish", 1424, 916, `600 66px ${TEXT}`); if (t < 5) { put("Shared documents", 1428, 972, `500 38px ${NOTE}`); put("for two time zones", 1428, 1020, `500 38px ${NOTE}`); } }
}
stage.draw(draw);
