const W = 1920 * stage.scale, H = 1080 * stage.scale, TAU = Math.PI * 2, { sin, cos, abs, min, max, floor, sqrt, exp, hypot, round, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, ease = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a); return a.map((x) => x / l); };

// ---------------------------------------------------------------- the times

const NOON = 1.15, TILT = [2.7, 5.5], STREET = 7.0, ACTS = 9.9, JOIN = 10.7, CUT = 12.3, AWAY = 14.6, PLAZA = 16.9, RISE = [20.2, 23.15], SAID = 23.25, NEAR = [23.45, 25.65];

// ---------------------------------------------------------------- the table of meetings: everything else is worked out from it

const DAYS = ["Mon 8", "Tue 9", "Wed 10", "Thu 11", "Fri 12"], OPEN = 9, SHUT = 17;
const PAINTS = { coral: "#f08069", gold: "#f6bf4b", green: "#8fcb9b", blue: "#7ab6e6" };
// Day, start, hours, people, name, colour.
const MEETINGS = [
  [0, 9, 1, 6, "Stand-up (seated)", "gold"], [0, 10, 1.5, 6, "Planning", "blue"], [0, 11.5, 1, 5, "Planning the planning", "blue"], [0, 13, 1, 8, "Alignment", "coral"], [0, 14, 1, 8, "Realignment", "green"], [0, 15.5, 1.5, 6, "Retro", "gold"],
  [1, 9, 1.5, 4, "Budget", "green"], [1, 10.5, 1, 5, "Budget, again", "green"], [1, 12, 1, 9, "Lunch and learn", "gold"], [1, 13, 1, 7, "Review", "blue"], [1, 14, 1.5, 8, "Quick one", "coral"], [1, 15.5, 1, 5, "One-to-one (group)", "gold"],
  [2, 9, 1, 11, "All hands", "coral"], [2, 10, 1, 6, "Roadmap", "blue"], [2, 11.5, 1, 5, "Demo", "gold"], [2, 12.5, 1, 8, "Weekly sync", "green"], [2, 14, .5, 8, "Sync about the sync", "green"], [2, 14.5, 1, 4, "Circle back", "blue"], [2, 16, 1, 4, "Wrap-up", "coral"],
  [3, 9, 1, 4, "Interview", "blue"], [3, 10, 1, 5, "Debrief", "blue"], [3, 11, 1.5, 6, "Workshop", "green"], [3, 13, 1, 6, "Vendor call", "gold"], [3, 14, 1, 7, "Follow-up", "coral"], [3, 15, 1, 8, "Follow-up to that", "gold"], [3, 16.5, .5, 8, "Check-in", "green"],
  [4, 9, 1, 9, "Steering", "green"], [4, 10, 1, 10, "No-meeting Friday (kick-off)", "coral"], [4, 11.5, 1.5, 6, "Brainstorm", "blue"], [4, 13, 1, 5, "Hiring", "gold"], [4, 14.5, 1, 10, "Town hall", "blue"], [4, 15.5, 1, 4, "Recap", "green"],
].map(([day, start, long, people, name, paint], i) => ({ day, start, long, people, name, paint, i }));
const the = (name) => MEETINGS.find((m) => m.name === name), SYNC = the("Sync about the sync"), QUICK = the("Quick one"), GONE = the("Circle back");
// What the tool does: the table at any moment. Quarters of an hour go one after the other.
const quarters = (t) => { let n = 6; for (let i = 0; i < 5; i++) n -= ease((t - CUT - i * .27) / .3); return n; };
const away = (t) => t < AWAY ? 0 : 60 * ramp(t, AWAY, AWAY + .4) ** 2 + 700 * max(0, t - AWAY - .2) ** 2.6;
const table = (t) => MEETINGS.map((m) => m === SYNC ? { ...m, start: 14 - .5 * ease((t - JOIN) / .8) } : m === QUICK ? { ...m, long: quarters(t) / 4 } : m).filter((m) => m !== GONE || away(t) < 500);
function free(t) {                                                                      // hours that nobody has asked for, and the longest of them in one piece
  let all = 0, most = 0; const now = table(t).map((m) => ({ ...m, start: m === SYNC || m.name === SYNC.name ? round(m.start * 4) / 4 : m.start, long: Math.ceil(m.long * 4 - .02) / 4 }));
  for (let d = 0; d < 5; d++) { let p = OPEN; for (const m of [...now.filter((m) => m.day === d).sort((a, b) => a.start - b.start), { start: SHUT, long: 0 }]) { if (m.start < p - 1e-6) throw new Error(`${m.name} begins before the last one ends`); all += m.start - p; most = max(most, m.start - p); p = m.start + m.long; } }
  return { all, most };
}
const clockText = (h) => { const m = round(h * 60); return `${(floor(m / 60) + 11) % 12 + 1}:${String(m % 60).padStart(2, "0")}`; }, span = (h) => { const m = round(h * 60), a = floor(m / 60), b = m % 60; return [a ? `${a} h` : "", b || !a ? `${b} min` : ""].filter(Boolean).join(" "); };
const title = (m) => m.name === "Quick one" ? `${m.name} (${round(m.long * 60)} min)` : m.name;

// The hour of the day, and the sun: overhead at twelve, then down by 15 degrees an hour, as on the equator at an equinox. South is not straight down the page: AZ.
const hour = (t) => stage.keys(t, [[0, 12], [NOON, 12], [TILT[0], 13, "ease-in"], [TILT[1], 14.1, "linear"], [STREET, 14.45, "linear"], [ACTS, 14.9, "linear"], [PLAZA, 15.05, "linear"], [stage.duration, 15.2, "linear"]]), AZ = 45 * PI / 180;
const sunAt = (h) => { const e = (90 - 15 * (h - 12)) * PI / 180; return [-cos(e) * cos(AZ), sin(e), cos(e) * sin(AZ)]; };

// ---------------------------------------------------------------- the page as a plan: one unit is one pixel of the flat calendar, and 11.5 cm of the street

const LEFT = 148, PITCH = 352, WIDE = 300, TOP = 210, PER = 104, FLOOR = 26, BAY = 26, EDGE = 1.5;
const zOf = (h) => TOP + (h - OPEN) * PER, xOf = (d) => LEFT + d * PITCH;
const floors = (m) => m.long * m.people;                                               // one floor for every hour that every person sits in it
for (const m of MEETINGS) if (floors(m) % 1) throw new Error(`${m.name}: ${floors(m)} floors`);

// ---------------------------------------------------------------- the graphics card

const gl = Object.assign(document.getElementById("film"), { width: W, height: H }).getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); const lots = gl.getExtension("EXT_texture_filter_anisotropic");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x", "a_c"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full);
    set[name] = (v) => type === gl.FLOAT ? gl.uniform1f(at, v) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : gl.uniform1i(at, v);
  }
  return (...lists) => { gl.useProgram(p); for (const values of lists) for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit_, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(), deep = format === gl.DEPTH_COMPONENT32F; gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  if (deep) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
  gl.framebufferTexture2D(gl.FRAMEBUFFER, deep ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h, unit: unit_ };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };

// ---------------------------------------------------------------- lettering: one sheet for all roofs and signs, one for the pavement

const SHEET = 4096, ROOF = 2.6, sheet = new OffscreenCanvas(SHEET, SHEET), ink = sheet.getContext("2d", { willReadFrequently: true }); ink.fillStyle = "#000"; ink.fillRect(0, 0, SHEET, SHEET); ink.fillStyle = "#fff";
const shelf = { x: 4, y: 4, h: 0 }, FACE = "Avenir Next";
// Room for w by h units at s pixels a unit: draws with the pen in those units, gives back where it is.
function tile(w, h, s, draw) {
  const pw = Math.ceil(w * s), ph = Math.ceil(h * s); if (shelf.x + pw + 6 > SHEET) { shelf.x = 4; shelf.y += shelf.h + 6; shelf.h = 0; } if (shelf.y + ph > SHEET) throw new Error("the sheet of lettering is full");
  const { x, y } = shelf; shelf.x += pw + 6; shelf.h = max(shelf.h, ph); ink.save(); ink.beginPath(); ink.rect(x, y, pw, ph); ink.clip(); ink.translate(x, y); ink.scale(s, s); draw(ink); ink.restore(); return [x / SHEET, y / SHEET, w * s / SHEET, h * s / SHEET];
}
const wrap = (pen, text, wide) => { const out = [""]; for (const w of text.split(" ")) { const next = out.at(-1) ? out.at(-1) + " " + w : w; if (pen.measureText(next).width > wide && out.at(-1)) out.push(w); else out[out.length - 1] = next; } return out; };
// A meeting as it stands in the calendar.
function entry(m, long = m.long) {
  const deep = long * PER - 3, now = { ...m, long };
  return tile(WIDE, max(deep, 23), ROOF, (pen) => {
    pen.textBaseline = "alphabetic"; const pad = 13, small = `500 20.5px ${FACE}`, when = `${clockText(now.start)} to ${clockText(now.start + long)}`, who = `${m.people} people`;
    if (long <= .25) { pen.font = `600 19.5px ${FACE}`; pen.fillText(title(now), pad, 18.2); return; }
    pen.font = `600 27px ${FACE}`; const rows = wrap(pen, title(now), WIDE - 2 * pad + 2), at = long <= .5 ? 33.5 : 33; rows.forEach((r, i) => pen.fillText(r, pad - 1, at + i * 29));
    if (long <= .5) return; pen.font = small; pen.fillText(`${when}, ${who}`, pad, at + (rows.length - 1) * 29 + 25);
  });
}
const LABELS = MEETINGS.map((m) => entry(m)), SHORT = entry(QUICK, .25);
// The same names as painters of signs would do them, each in another hand.
const HANDS = ["700 1px Rockwell", "500 1px Futura", "700 1px 'Bodoni 72'", "700 1px Copperplate", "700 1px 'DIN Condensed'", "700 1px 'Snell Roundhand'", "700 1px 'American Typewriter'", "800 1px 'Avenir Next Condensed'", "700 1px Didot"];
const signed = (text, w, h, hand, s, fill = .84) => tile(w, h, s, (pen) => {
  pen.textBaseline = "alphabetic"; pen.textAlign = "center"; const font = (size) => HANDS[hand].replace("1px", size + "px"), upper = [1, 3, 4, 7].includes(hand) ? text.toUpperCase() : text; let best = null;
  for (let n = 1; n <= 3; n++) { let size = h * .74 / (n * 1.0); pen.font = font(100); const words = upper.split(" "); if (n > words.length) break; let rows = null, least = 1e9; const cuts = (from, left, so) => { if (left === 1) { const all = [...so, words.slice(from).join(" ")], wide = max(...all.map((r) => pen.measureText(r).width)); if (wide < least) { least = wide; rows = all; } return; } for (let i = from + 1; i <= words.length - left + 1; i++) cuts(i, left - 1, [...so, words.slice(from, i).join(" ")]); }; cuts(0, n, []); size = min(size, w * fill / least * 100); if (!best || size > best.size * 1.12) best = { size, rows }; }
  pen.font = font(best.size); const lead = best.size * 1.0, ascent = best.size * .70; best.rows.forEach((r, i) => pen.fillText(r, w / 2, h / 2 + ascent / 2 + (i - (best.rows.length - 1) / 2) * lead));
});
const BLADE = [17, 11], BLADES = MEETINGS.map((m, i) => signed(title(m), ...BLADE, i % HANDS.length, 20, .88));
const BANDS = MEETINGS.map((m, i) => signed(title(m), 96, 6, i % HANDS.length, 7, .94)), BAND_SHORT = signed("Quick one (15 min)", 96, 6, QUICK.i % HANDS.length, 7, .94);
const NOTHING = tile(WIDE, 108, 3.4, (pen) => { pen.font = `600 62px ${FACE}`; pen.fillText("Nothing.", 10, 60); pen.font = `500 28px ${FACE}`; pen.fillText("2:00 to 4:00, 1 cat", 13, 95); });

const PLOT = [0, 96, 1920, 984], GROUND = 2, plan = new OffscreenCanvas(PLOT[2] * GROUND, PLOT[3] * GROUND), chalk = plan.getContext("2d"); chalk.fillStyle = "#000"; chalk.fillRect(0, 0, plan.width, plan.height); chalk.scale(GROUND, GROUND); chalk.translate(-PLOT[0], -PLOT[1]); chalk.fillStyle = "#fff";
DAYS.forEach((d, i) => { chalk.font = `600 34px ${FACE}`; chalk.fillText(d, xOf(i) + 1, 190); });
chalk.textAlign = "right"; for (let h = OPEN; h < SHUT; h++) { chalk.font = `500 22px ${FACE}`; chalk.fillText(`${(h + 11) % 12 + 1} ${h < 12 ? "am" : "pm"}`, 92, zOf(h) + 8); }

// ---------------------------------------------------------------- card, scissors and glue

const MAT = { wall: 0, trim: 1, pane: 2, wood: 3, iron: 4, awning: 5, roof: 6, sign: 7, ground: 8, leaf: 9, plain: 10, cloth: 11, fur: 12, cut: 13, rim: 14 };
const mesh = () => [];                                                                 // place, normal, [u, v, material, part], [colour, own number]: 14 numbers a corner
function face(m, a, b, c, d, n, mat, col, { uv = [[0, 0], [1, 0], [1, 1], [0, 1]], part = 0, own = 0 } = {}) { const q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) m.push(...q[i], ...n, ...uv[i], mat, part, ...col, own); }
const frameOf = (o, u, w) => ({ o, u, v: [0, 1, 0], w, at: (a, b, c) => [o[0] + u[0] * a + w[0] * c, o[1] + b, o[2] + u[2] * a + w[2] * c] });
const neg = (v) => v.map((x) => -x);
// A box on a wall: from (a0, b0, c0) to (a1, b1, c1) along it, up it, and out of it.
function slab(m, f, a0, b0, c0, a1, b1, c1, mat, col, opt = {}, back = false) {
  const p = f.at, L = a1 - a0, V = b1 - b0, D = c1 - c0, flat = (x, y) => [[0, 0], [x, 0], [x, y], [0, y]], o = (x, y) => opt.uv ? opt : { ...opt, uv: flat(x, y) };
  face(m, p(a0, b0, c1), p(a1, b0, c1), p(a1, b1, c1), p(a0, b1, c1), f.w, mat, col, o(L, V));
  face(m, p(a0, b1, c1), p(a1, b1, c1), p(a1, b1, c0), p(a0, b1, c0), f.v, mat, col, { ...opt, uv: flat(L, D) }); face(m, p(a0, b0, c0), p(a1, b0, c0), p(a1, b0, c1), p(a0, b0, c1), neg(f.v), mat, col, { ...opt, uv: flat(L, D) });
  face(m, p(a1, b0, c1), p(a1, b0, c0), p(a1, b1, c0), p(a1, b1, c1), f.u, mat, col, { ...opt, uv: flat(D, V) }); face(m, p(a0, b0, c0), p(a0, b0, c1), p(a0, b1, c1), p(a0, b1, c0), neg(f.u), mat, col, { ...opt, uv: flat(D, V) });
  if (back) face(m, p(a1, b0, c0), p(a0, b0, c0), p(a0, b1, c0), p(a1, b1, c0), neg(f.w), mat, col, o(L, V));
}
function tube(m, path, r, col, { mat = MAT.iron, sides = 6, own = 0, part = 0 } = {}) {
  let side = null; const rings = path.map((p, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], d = unit(b.map((x, k) => x - a[k])); side = unit(cross(side ? cross(d, side) : abs(d[1]) > .9 ? [0, 0, 1] : [0, 1, 0], d)); if (hypot(...side) < .5) side = [1, 0, 0]; const up = cross(d, side), R = typeof r === "function" ? r(i / (path.length - 1)) : r; return Array.from({ length: sides + 1 }, (_, k) => { const t = k / sides * TAU, n = side.map((x, j) => x * cos(t) + up[j] * sin(t)); return { p: p.map((x, j) => x + n[j] * R), n }; }); });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) { const q = [rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]]; for (const j of [0, 1, 2, 0, 2, 3]) m.push(...q[j].p, ...q[j].n, i / rings.length, k / sides, mat, part, ...col, own); }
}
function ball(m, c, r, col, { mat = MAT.plain, n = 8, own = 0, turn = 0 } = {}) {
  const [rx, ry, rz] = Array.isArray(r) ? r : [r, r, r], at = (i, j) => { const a = i / (n * 2) * TAU, b = j / n * PI, d = [sin(b) * cos(a), cos(b), sin(b) * sin(a)], p = [d[0] * rx, d[1] * ry, d[2] * rz], q = unit([d[0] / rx, d[1] / ry, d[2] / rz]), t = ([x, y, z]) => [x * cos(turn) + z * sin(turn), y, z * cos(turn) - x * sin(turn)]; return { p: t(p).map((x, k) => x + c[k]), n: t(q) }; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n * 2; i++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; for (const k of [0, 1, 2, 0, 2, 3]) m.push(...q[k].p, ...q[k].n, i / n / 2, j / n, mat, 0, ...col, own); }
}
// Leaves of cut paper, thrown round a point.
function leaves(m, c, r, count, size, col, rnd) {
  for (let i = 0; i < count; i++) { const a = rnd() * TAU, y = rnd() * 2 - 1, q = sqrt(1 - y * y), k = .45 + .55 * rnd() ** .5, n = unit([q * cos(a) + (rnd() - .5) * .9, y * .8 + .5 + (rnd() - .5) * .6, q * sin(a) + (rnd() - .5) * .9]), p = [c[0] + q * cos(a) * r[0] * k, c[1] + y * r[1] * k, c[2] + q * sin(a) * r[2] * k], u = unit(cross(n, unit([rnd() - .5, rnd() - .5, rnd() - .5]))), v = cross(n, u), s = size * (.6 + .8 * rnd()), at = (x, z) => p.map((w, j) => w + u[j] * x * s + v[j] * z * s * .55), own = rnd(); face(m, at(-1, 0), at(0, -1), at(1, 0), at(0, 1), n, MAT.leaf, col.map((x) => x * (.65 + .6 * rnd())), { own }); }
}

// ---------------------------------------------------------------- the houses

const CARD = linear("#f3f0ea"), DARK = linear("#141935"), IRON = linear("#2c3150");
const SHUTTERS = { coral: ["#2f7f78", "#f5e6cf", "#8e2f3c"], gold: ["#3d7a5c", "#b8482f", "#f8f3e6"], green: ["#c9573d", "#f4ecd8", "#27607a"], blue: ["#f4eedd", "#d9873a", "#28497e"] };
const TINTS = { coral: [1, .93, 1.05], gold: [1, .92, 1.04], green: [1, .92, 1.05], blue: [1, .92, 1.05] };
// One side of a house. The ground floor stays where it is; all above it (part 1) can go down into it.
function front(m, f, wide, cells, H_, s, { sign, blade, door = 0, alive }) {
  const cw = wide / cells, r = s.r, wall = s.paint, P = { part: 1 };
  const hole = (i, y0, u0, u1, v0, v1, part, deep = 2.2, seed = r()) => {
    const X = i * cw, a = X + u0, b = X + u1, c = y0 + v0, d = y0 + v1, T = y0 + FLOOR, p = f.at, o = { part }, w = (A, B, C, D) => face(m, p(A, C, 0), p(B, C, 0), p(B, D, 0), p(A, D, 0), f.w, MAT.wall, wall, { part, uv: [[A, C], [B, C], [B, D], [A, D]], own: wide });
    w(X, a, y0, T); w(b, X + cw, y0, T); w(a, b, y0, c); w(a, b, d, T);
    face(m, p(a, c, -deep), p(a, c, 0), p(a, d, 0), p(a, d, -deep), f.u, MAT.trim, CARD, o); face(m, p(b, c, 0), p(b, c, -deep), p(b, d, -deep), p(b, d, 0), neg(f.u), MAT.trim, CARD, o);
    face(m, p(a, c, 0), p(b, c, 0), p(b, c, -deep), p(a, c, -deep), f.v, MAT.trim, CARD, o); face(m, p(a, d, -deep), p(b, d, -deep), p(b, d, 0), p(a, d, 0), neg(f.v), MAT.trim, CARD, o);
    face(m, p(a, c, -deep), p(b, c, -deep), p(b, d, -deep), p(a, d, -deep), f.w, MAT.pane, [b - a, d - c, s.kind], { part, own: seed });
  };
  const blank = (i, y0, part) => { const p = f.at, A = i * cw, B = A + cw, D = y0 + FLOOR; face(m, p(A, y0, 0), p(B, y0, 0), p(B, D, 0), p(A, D, 0), f.w, MAT.wall, wall, { part, uv: [[A, y0], [B, y0], [B, D], [A, D]], own: wide }); };
  for (let k = 1; k < H_; k++) for (let i = 0; i < cells; i++) {
    const y = k * FLOOR, X = i * cw, c = cw / 2;
    if (alive && k === 1 && i === 1) { hole(i, y, c - 4.6, c + 4.6, 5.5, 21, 1, 2.2, .77); slab(m, f, X + c - 5.6, y + 4.4, 0, X + c + 5.6, y + 5.5, 1.3, MAT.trim, CARD, P); slab(m, f, X + c - 4.2, y + 5.5, .3, X + c + 4.2, y + 7.6, 2.4, MAT.plain, linear("#b8573a"), P); { const n = m.length; leaves(m, f.at(X + c, y + 8.6, 1.7), [1.5, 1.5, 4], 60, .8, linear("#4d8a4a"), r); leaves(m, f.at(X + c, y + 9.4, 1.9), [1.4, 1.2, 4], 34, .6, linear("#fbf3ee"), r); for (let q = n + 9; q < m.length; q += 14) m[q] = 1; } continue; }
    if (r() < .05) { blank(i, y, 1); continue; }
    if (s.kind === 0) {                                                                // a tall window with two shutters, now and then shut
      hole(i, y, c - 4.6, c + 4.6, 5.5, 21, 1); slab(m, f, X + c - 5.6, y + 4.4, 0, X + c + 5.6, y + 5.5, 1.3, MAT.trim, CARD, P);
      if (r() < .1) slab(m, f, X + c - 4.6, y + 5.5, .1, X + c + 4.6, y + 21, .7, MAT.wood, s.shut, P); else for (const e of [-1, 1]) slab(m, f, X + c + (e < 0 ? -9.6 : 4.8), y + 5.5, .3, X + c + (e < 0 ? -4.8 : 9.6), y + 21, .9 + r() * .5, MAT.wood, s.shut, P);
      if (r() < .16) { slab(m, f, X + c - 4.4, y + 5.5, .3, X + c + 4.4, y + 7.6, 2.4, MAT.plain, linear("#b8573a"), P); const at = f.at(X + c, y + 8.8, 1.6), n = m.length; leaves(m, at, [4.2 * abs(f.u[0]) + 1.4, 1.7, 4.2 * abs(f.u[2]) + 1.4], 58, .8, linear("#4d8a4a"), r); if (r() < .6) leaves(m, f.at(X + c, y + 9.6, 1.9), [4 * abs(f.u[0]) + 1.4, 1.2, 4 * abs(f.u[2]) + 1.4], 26, .55, linear(r() < .5 ? "#e0405c" : "#fbf3ee"), r); for (let q = n + 9; q < m.length; q += 14) m[q] = 1; }
    } else if (s.kind === 1) {                                                         // a door onto a balcony
      hole(i, y, c - 4.8, c + 4.8, 1.6, 20.5, 1); const lone = (i + k) % 2 === s.odd || cells < 2;
      if (lone) { const a = X + c - 8, b = X + c + 8, o = 6.2; slab(m, f, a, y + .2, 0, b, y + 1.4, o, MAT.trim, CARD, P); slab(m, f, a, y + 9.4, o - .7, b, y + 10.1, o - .1, MAT.iron, IRON, P, true); for (const e of [a, b - .6]) slab(m, f, e, y + 9.4, 0, e + .6, y + 10.1, o - .1, MAT.iron, IRON, P, true); for (let q = 0; q <= 8; q++) slab(m, f, a + .1 + q * 1.94, y + 1.4, o - .55, a + .45 + q * 1.94, y + 9.4, o - .25, MAT.iron, IRON, P, true); for (const e of [a, b - .4]) for (let q = 1; q < 3; q++) slab(m, f, e, y + 1.4, q * 2, e + .35, y + 9.4, q * 2 + .3, MAT.iron, IRON, P, true);
        if (r() < .3) { const n = m.length; leaves(m, f.at(X + c - 4 + r() * 6, y + 4, 3.2), [2, 2.6, 2], 30, 1.3, linear("#3f7f4c"), r); for (let q = n + 9; q < m.length; q += 14) m[q] = 1; } }
      else for (const e of [-1, 1]) slab(m, f, X + c + (e < 0 ? -9.6 : 5), y + 1.6, .3, X + c + (e < 0 ? -5 : 9.6), y + 20.5, 1, MAT.wood, s.shut, P);
    } else if (s.kind === 2) { hole(i, y, 2.6, cw - 2.6, 7, 20.5, 1, 2.6); slab(m, f, X + 1.6, y + 5.9, 0, X + cw - 1.6, y + 7, 1.2, MAT.trim, CARD, P); }     // a wide office window
    else { hole(i, y, c - 8, c - 1.6, 7, 20, 1); }
    if (s.kind === 3) { const p = f.at; const a = X + c + 1.6, b = X + c + 8; slab(m, f, a - .6, y + 6, 0, b + .6, y + 20.6, .5, MAT.trim, CARD, P); face(m, p(a, y + 7, .55), p(b, y + 7, .55), p(b, y + 20, .55), p(a, y + 20, .55), f.w, MAT.pane, [b - a, 13, 0], { part: 1, own: r() }); slab(m, f, X + c - 8.8, y + 5.9, 0, X + c + 8.8, y + 7, 1.2, MAT.trim, CARD, P); }
  }
  // At the bottom: shop windows, a door, awnings, the name.
  const doors = cells < 3 ? [0] : cells < 8 ? [door % cells] : [2, 8];
  for (let i = 0; i < cells; i++) {
    const X = i * cw, c = cw / 2;
    if (doors.includes(i)) { hole(i, 0, c - 5, c + 5, 0, 18.4, 0, alive ? 6 : 3, .02); if (!alive) slab(m, f, X + c - 4.8, 0, -2.6, X + c + 4.8, 14.5, -2.2, MAT.wood, s.door); slab(m, f, X + c - 6.4, 0, 0, X + c + 6.4, .8, 2.6, MAT.trim, CARD); }
    else { hole(i, 0, 2, cw - 2, 4.2, 18.4, 0, 2.4); if (s.awning && cells > 1) { const p = f.at, a = X + .7, b = X + cw - .7, uv = [[0, 0], [8, 0], [8, 1], [0, 1]], n = unit([f.w[0] * .5, .86, f.w[2] * .5]); face(m, p(a, 14.6, 8.8), p(b, 14.6, 8.8), p(b, 19.2, .4), p(a, 19.2, .4), n, MAT.awning, s.cloth, { uv }); face(m, p(a, 12.9, 8.9), p(b, 12.9, 8.9), p(b, 14.6, 8.8), p(a, 14.6, 8.8), f.w, MAT.awning, s.cloth, { uv }); } }
  }
  slab(m, f, 0, 0, 0, wide, 1.6, .7, MAT.plain, s.foot);
  const long = min(wide - 2, 96), mid = wide / 2, y0 = 19.6, bandUv = ([x, y, w, h]) => [[x, y + h], [x + w, y + h], [x + w, y], [x, y]];
  slab(m, f, 0, 25.6, 0, wide, 26.9, 1.9, MAT.trim, CARD);
  if (sign && wide > 40) { const cut = long / 96, q = [sign[0] + sign[2] * (1 - cut) / 2, sign[1], sign[2] * cut, sign[3]]; slab(m, f, 1, y0 - .1, 0, wide - 1, 25.8, .9, MAT.plain, s.board); const p = f.at; face(m, p(mid - long / 2, y0, .95), p(mid + long / 2, y0, .95), p(mid + long / 2, y0 + 6, .95), p(mid - long / 2, y0 + 6, .95), f.w, MAT.sign, s.board, { uv: bandUv(q), own: s.letters }); }
  if (blade) { const [w, h] = BLADE, a = wide * s.bladeAt, b = s.bladeUp, p = f.at, uv = bandUv(blade), o = { uv, own: s.letters }; slab(m, f, a, b + h, 0, a + .5, b + h + .5, w + 2.4, MAT.iron, IRON, {}, true); slab(m, f, a - .3, b, 2, a + .8, b + h, 2 + w, MAT.plain, s.board, {}, true); face(m, p(a - .36, b, 2), p(a - .36, b, 2 + w), p(a - .36, b + h, 2 + w), p(a - .36, b + h, 2), neg(f.u), MAT.sign, s.board, o); face(m, p(a + .86, b, 2 + w), p(a + .86, b, 2), p(a + .86, b + h, 2), p(a + .86, b + h, 2 + w), f.u, MAT.sign, s.board, o); }
  slab(m, f, 0, H_ * FLOOR - 2.6, 0, wide, H_ * FLOOR - .3, 1.2, MAT.trim, s.eave, P);
}
// A whole house with its lowest corner at nought. `slice` is one quarter of an hour of a longer one, [which, of how many].
function house(m_, long, slice) {
  const m = mesh(), r = dice(m_.i * 71 + 5), n = floors(m_), H_ = n * FLOOR, k = MEETINGS.filter((q) => q.paint === m_.paint && q.i < m_.i).length, tint = TINTS[m_.paint], v = [1, .9, 1.06][k % 3];
  const s = { r, kind: [0, 1, 2, 0, 3, 1, 0, 2][(m_.i * 3 + m_.day) % 8], odd: m_.i % 2, paint: linear(PAINTS[m_.paint]).map((c, i) => clamp(c * v * tint[i])), shut: linear(SHUTTERS[m_.paint][k % 3]), awning: r() < .7, cloth: linear(["#d8432f", "#2f6f8f", "#3d7f58", "#e39a2c"][m_.i % 4]), door: linear(["#8e2f3c", "#28497e", "#2f7f78", "#5b3a2a"][(m_.i * 5) % 4]), board: linear(["#23284a", "#f5efe0", "#7c2432", "#f5efe0", "#1f5a52"][m_.i % 5]), letters: m_.i % 5 % 2 ? 0 : 1, foot: linear("#8b8f9c"), eave: CARD, bladeAt: m_.name === "Follow-up" ? .03 : .5, bladeUp: 30 + (m_.i % 3) * 7 };
  if (m_ === QUICK) { s.kind = 0; s.awning = false; s.shut = linear("#2f7f78"); }
  const l = long * PER - (slice ? (slice[0] === 0 ? EDGE : 0) + (slice[0] === slice[1] - 1 ? EDGE : 0) : 2 * EDGE), z0 = slice && slice[0] ? slice[0] * BAY - EDGE : 0, z1 = z0 + l, x1 = WIDE, e = slice ? 0 : 1.2, cells = round(long * 4), i = m_.i;
  const S = frameOf([e, 0, z1 - e], [1, 0, 0], [0, 0, 1]), N = frameOf([x1 - 1.2, 0, z0 + e], [-1, 0, 0], [0, 0, -1]), E = frameOf([x1 - 1.2, 0, z1 - e], [0, 0, -1], [1, 0, 0]), Wt = frameOf([1.2, 0, z0 + e], [0, 0, 1], [-1, 0, 0]);
  if (slice) S.o[0] = 1.2; const wide = x1 - 2.4, side = l - 2 * e, plainSide = (f) => { for (const [a, b, part] of [[0, FLOOR, 0], [FLOOR, H_, 1]]) face(m, f.at(0, a, 0), f.at(wide, a, 0), f.at(wide, b, 0), f.at(0, b, 0), f.w, MAT.cut, s.paint, { part, uv: [[0, a], [wide, a], [wide, b], [0, b]] }); };
  const mid = !slice || slice[0] === 2;
  if (!slice || slice[0] === 0) { front(m, S, wide, 12, n, s, { sign: slice ? BAND_SHORT : BANDS[i] }); front(m, N, wide, 12, n, s, { sign: BANDS[i] }); } else if (slice[0] === slice[1] - 1) front(m, S, wide, 12, n, s, { sign: BANDS[i] }); else plainSide(S);
  front(m, E, side, cells, n, s, { sign: BANDS[i], blade: mid && BLADES[i], door: 1 }); front(m, Wt, side, cells, n, s, { sign: BANDS[i], blade: mid && BLADES[i], door: cells > 2 ? cells - 2 : 0, alive: m_.name === "Follow-up" });
  // The roof is a sheet of card of its own, and lifts a little at the corners.
  const nx = 14, nz = max(2, round(l / 13)), T = H_ + .9, curl = [r(), r(), r(), r()].map((x) => slice ? 0 : 1.6 * x * x), high = (x, z) => T + curl.reduce((a, c, q) => { const d = hypot(x - (q % 2) * WIDE, z - z0 - (q > 1 ? l : 0)); return a + c * max(0, 1 - d / 34) ** 2; }, 0);
  const col = linear(PAINTS[m_.paint]), o = (a, b, c, d) => ({ part: 1, uv: [a, b, c, d].map((p) => [p[0], p[2]]) }), put = (a, b, c, d, nn, mat = MAT.roof) => face(m, a, b, c, d, nn, mat, mat === MAT.roof ? col : CARD, o(a, b, c, d));
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { const X = [a, a + 1].map((q) => q / nx * WIDE), Z = [b, b + 1].map((q) => z0 + q / nz * l), y = (x, z) => [x, high(x, z), z], mx = (X[0] + X[1]) / 2, mz = (Z[0] + Z[1]) / 2, g = unit([-(high(X[1], mz) - high(X[0], mz)) / (X[1] - X[0]), 1, -(high(mx, Z[1]) - high(mx, Z[0])) / (Z[1] - Z[0])]); put(y(X[0], Z[1]), y(X[1], Z[1]), y(X[1], Z[0]), y(X[0], Z[0]), g); }
  const rim = (n_, pts, nn) => { for (let q = 0; q < n_; q++) { const [a, b] = [pts(q / n_), pts((q + 1) / n_)]; put([a[0], high(...a) - 1.1, a[1]], [b[0], high(...b) - 1.1, b[1]], [b[0], high(...b), b[1]], [a[0], high(...a), a[1]], nn, MAT.rim); } };
  if (!slice || slice[0] === slice[1] - 1 || slice[0] === 0) rim(nx, (q) => [q * WIDE, z1], [0, 0, 1]); if (!slice || slice[0] === 0) rim(nx, (q) => [WIDE - q * WIDE, z0], [0, 0, -1]); rim(nz, (q) => [WIDE, z1 - q * l], [1, 0, 0]); rim(nz, (q) => [0, z0 + q * l], [-1, 0, 0]);
  face(m, [1.2, .02, z0 + e], [x1 - 1.2, .02, z0 + e], [x1 - 1.2, .02, z1 - e], [1.2, .02, z1 - e], [0, -1, 0], MAT.trim, CARD);
  return { data: m, H: H_, z0, z1 };
}

// ---------------------------------------------------------------- what stands in the street

const FLAG = frameOf([0, 0, 0], [1, 0, 0], [0, 0, 1]), WOOD = linear("#9a5f38"), things = {};
{ const m = things.bench = mesh(), f = frameOf([0, 0, 0], [0, 0, 1], [-1, 0, 0]); for (const a of [1.5, 17.5]) { slab(m, f, a, 0, .4, a + .7, 3.9, .9, MAT.iron, IRON, {}, true); slab(m, f, a, 0, 4.0, a + .7, 3.9, 4.5, MAT.iron, IRON, {}, true); slab(m, f, a, 3.5, .4, a + .7, 4, 4.5, MAT.iron, IRON, {}, true); slab(m, f, a, 3.9, .3, a + .7, 8, .7, MAT.iron, IRON, {}, true); } for (let i = 0; i < 4; i++) slab(m, f, 0, 4, .7 + i * 1.05, 20, 4.45, 1.55 + i * 1.05, MAT.wood, WOOD, {}, true); for (let i = 0; i < 2; i++) slab(m, f, 0, 5.4 + i * 1.5, .7, 20, 6.5 + i * 1.5, 1.05, MAT.wood, WOOD, {}, true); }
{ const m = things.lamp = mesh(); tube(m, [[0, 0, 0], [0, 1.5, 0], [0, 3, 0], [0, 30, 0]], (q) => q < .4 ? 1.1 : .42, IRON, { sides: 8 }); tube(m, [[0, 29, 0], [0, 32, 0], [-1, 34, 0], [-4, 35, 0], [-7, 34, 0]], .35, IRON); ball(m, [-7, 32.4, 0], 1.7, linear("#fff3da"), { n: 7, own: .9 }); tube(m, [[-7, 33.4, 0], [-7, 34.4, 0]], (q) => 1.9 - 1.5 * q, IRON, { sides: 10 }); }
{ const m = things.tree = mesh(), r = dice(33); tube(m, [[0, 0, 0], [.4, 9, .2], [-.3, 17, 0], [.5, 26, .5]], (q) => 1.15 - .5 * q, linear("#7a5a44"), { mat: MAT.wood, sides: 7 }); for (let i = 0; i < 7; i++) { const a = i * 2.4, p = [cos(a) * (4 + 3 * r()), 27 + 7 * r(), sin(a) * (4 + 3 * r())]; tube(m, [[.1, 15 + i, .1], p], .32, linear("#7a5a44"), { mat: MAT.wood, sides: 5 }); leaves(m, p, [6, 4.6, 6], 330, 1.0, linear("#5f9a52"), r); } slab(m, FLAG, -3.4, 0, -3.4, 3.4, .5, 3.4, MAT.plain, linear("#6d5a4d"), {}, true); }
{ const m = things.pot = mesh(), r = dice(4); tube(m, [[0, 0, 0], [0, 3.6, 0], [0, 4.4, 0]], (q) => 1.5 + .75 * q, linear("#c4623f"), { mat: MAT.plain, sides: 12 }); leaves(m, [0, 7, 0], [2.6, 3.4, 2.6], 190, .85, linear("#4a8c50"), r); }
const bent = (p, n = 6) => p.flatMap((b, i) => i + 1 < p.length ? Array.from({ length: n }, (_, j) => { const f = j / n, a = p[max(0, i - 1)], c = p[i + 1], d = p[min(p.length - 1, i + 2)]; return b.map((x, k) => .5 * (2 * x + (c[k] - a[k]) * f + (2 * a[k] - 5 * x + 4 * c[k] - d[k]) * f * f + (3 * x - a[k] - 3 * c[k] + d[k]) * f * f * f)); }) : [b]);
// A chair of bent wood, facing down the page.
{ const m = things.chair = mesh(), c = linear("#d9432b"), o = { mat: MAT.plain, sides: 7 }; for (const [x, z] of [[-1.7, 1.6], [1.7, 1.6]]) tube(m, [[x * 1.12, 0, z * 1.12], [x, 4.3, z]], .22, c, o); tube(m, bent([[-2.0, 0, -2.1], [-1.75, 4.2, -1.6], [-1.8, 7.4, -2.1], [-1.2, 9.2, -2.4], [0, 9.8, -2.5], [1.2, 9.2, -2.4], [1.8, 7.4, -2.1], [1.75, 4.2, -1.6], [2.0, 0, -2.1]]), .24, c, o); tube(m, bent([[-1, 4.4, -1.7], [-.9, 7, -2.1], [0, 8.2, -2.3], [.9, 7, -2.1], [1, 4.4, -1.7]]), .17, c, o); tube(m, [[0, 4.15, 0], [0, 4.45, 0], [0, 4.7, 0], [0, 4.72, 0]], (q) => [2.35, 2.45, 2.3, .01][round(q * 3)], linear("#e6b06a"), { mat: MAT.plain, sides: 18 }); tube(m, Array.from({ length: 25 }, (_, i) => [1.7 * cos(i / 24 * TAU), 2.2, 1.65 * sin(i / 24 * TAU)]), .12, c, o); }
{ const m = things.cafe = mesh(), w = linear("#f6f3ec"); tube(m, [[0, 6.1, 0], [0, 6.2, 0], [0, 6.5, 0], [0, 6.52, 0]], (q) => [3.1, 3.2, 3.2, .01][round(q * 3)], w, { mat: MAT.plain, sides: 28 }); tube(m, [[0, .3, 0], [0, 6.2, 0]], .28, IRON, { sides: 8 }); for (let i = 0; i < 3; i++) tube(m, [[0, 1.1, 0], [2.1 * cos(i * 2.09), .2, 2.1 * sin(i * 2.09)]], .22, IRON); tube(m, [[.7, 6.52, .5], [.7, 6.6, .5], [.7, 6.66, .5]], (q) => .95 + .1 * q, w, { mat: MAT.plain, sides: 14 }); tube(m, [[.7, 6.6, .5], [.7, 7.1, .5], [.7, 7.5, .5]], (q) => .35 + .3 * q, linear("#3f86c4"), { mat: MAT.plain, sides: 14 }); tube(m, [[.7, 7.38, .5], [.7, 7.4, .5]], (q) => .56 * (1 - q) + .01, linear("#3a1f14"), { mat: MAT.plain, sides: 12 }); }
{ const m = things.leaf = mesh(), f = frameOf([0, 0, 0], [0, 0, 1], [-1, 0, 0]); slab(m, f, 0, 0, -.35, 9.6, 14.5, .05, MAT.wood, linear("#2f7f78"), {}, true); }          // a door, hung on its left
{ const c = linear("#f5e6cf"); for (const [n, a] of [["left", 0], ["right", -4.7]]) slab(things[n] = mesh(), frameOf([0, 0, 0], [0, 0, 1], [-1, 0, 0]), a, 0, 0, a + 4.7, 15.4, .7, MAT.wood, c, {}, true); }
// Washing: a line across a street, and what hangs on it. The second number of the place on the cloth says how freely it swings.
{ const wash = (n, long, seed) => { const m = things[n] = mesh(), r = dice(seed); tube(m, Array.from({ length: 9 }, (_, i) => [i / 8 * long, -3.2 * sin(i / 8 * PI), 0]), .14, linear("#e9e6df"), { sides: 4 }); let x = 4; while (x < long - 9) { const w = 5 + r() * 4, h = 6 + r() * 6, c = linear(["#f7f5ee", "#e2553d", "#f3f1ea", "#3f86c4", "#f3c24a", "#f7f5ee"][floor(r() * 6)]), y = (q) => -3.2 * sin(q / long * PI) + .2, N = 4, M = 4, shirt = r() < .5, own = r(); for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const at = (a, b) => { const q = x + a / N * w; return [q, y(q) - b / M * h, .5 * sin(a * 1.9 + b * .7) * b / M]; }, uv = [[0, (j + 1) / M], [0, (j + 1) / M], [0, j / M], [0, j / M]]; face(m, at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j), unit([.25 * cos(i * 1.9 + j * .7), 0, 1]), MAT.cloth, c, { uv, own }); } if (shirt) for (const e of [-1, 1]) { const a = e < 0 ? x : x + w, b = a + e * 2.6, q = [[a, y(a), 0], [b, y(a) - 2.6, .2], [b - e * 1.2, y(a) - 4.4, .2], [a, y(a) - 2.9, 0]]; face(m, ...q, [0, 0, 1], MAT.cloth, c, { uv: [[0, 0], [0, .3], [0, .4], [0, .2]], own }); } x += w + 2.4 + r() * 3 + (shirt ? 2.5 : 0); } }; wash("wash", 54, 3); wash("wash2", 54, 8); wash("wash3", 54, 21); }
{ const m = things.bird = mesh(), c = linear("#f4f3ef"), up = [0, 1, 0]; for (const e of [-1, 1]) { face(m, [1.1, 0, 0], [-.5, 0, 0], [-.9, 1, e * 1.9], [.2, 1, e * 2.1], up, MAT.cloth, c, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] }); face(m, [.2, 1, e * 2.1], [-.9, 1, e * 1.9], [-1.5, .8, e * 3.9], [-1.2, .8, e * 4.0], up, MAT.cloth, c, { uv: [[0, 0], [0, 0], [0, 0], [0, 0]] }); } ball(m, [0, 0, 0], [1.7, .5, .55], c, { mat: MAT.plain, n: 6 }); }
{ const m = things.tram = mesh(), red = linear("#e23a22"), S = frameOf([-13, 0, 28], [1, 0, 0], [0, 0, 1]), N = frameOf([13, 0, -28], [-1, 0, 0], [0, 0, -1]), E = frameOf([13, 0, 28], [0, 0, -1], [1, 0, 0]), Wt = frameOf([-13, 0, -28], [0, 0, 1], [-1, 0, 0]);
  for (const [f, w, n] of [[S, 26, 2], [N, 26, 2], [E, 56, 5], [Wt, 56, 5]]) { const p = f.at; face(m, p(0, 2, 0), p(w, 2, 0), p(w, 26, 0), p(0, 26, 0), f.w, MAT.plain, red); face(m, p(0, 10, .1), p(w, 10, .1), p(w, 11, .1), p(0, 11, .1), f.w, MAT.plain, CARD); for (let i = 0; i < n; i++) { const a = 2 + i * (w - 2) / n, b = a + (w - 2) / n - 2; face(m, p(a, 12.5, .15), p(b, 12.5, .15), p(b, 22, .15), p(a, 22, .15), f.w, MAT.pane, [b - a, 9.5, 2], { own: .93 }); } }
  slab(m, FLAG, -13.6, 26, -28.6, 13.6, 28, 28.6, MAT.plain, linear("#c22f1b"), {}, true); slab(m, FLAG, -9, 28, -24, 9, 28.3, 24, MAT.plain, CARD, {}, true); }
// The time, on a board that the tram carries on its roof.
{ const m = things.time = mesh(); slab(m, FLAG, -97, 28.5, -17, 15, 30.5, 17, MAT.plain, linear("#e23a22"), {}, true); face(m, [-97, 30.6, 17], [15, 30.6, 17], [15, 30.6, -17], [-97, 30.6, -17], [0, 1, 0], MAT.sign, linear("#e23a22"), { uv: [[0, 1], [1, 1], [1, 0], [0, 0]], own: 3 }); }
{ const m = things.ground = mesh(), o = 9000; face(m, [-o, 0, o], [o, 0, o], [o, 0, -o], [-o, 0, -o], [0, 1, 0], MAT.ground, linear("#eef0f3"), { uv: [[-o, o], [o, o], [o, -o], [-o, -o]] }); }

function load(data, usage = gl.STATIC_DRAW) {
  const a = gl.createVertexArray(), b = gl.createBuffer(), n = data.length / 14; gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), usage);
  [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40]].forEach(([i, k, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 56, off); });
  return { n, draw: () => { gl.bindVertexArray(a); gl.drawArrays(gl.TRIANGLES, 0, n); }, b };
}
// The cat: s from sitting (0) to lying down (1), its tail by the time.
function cat(s, t) {
  const m = mesh(), c = linear("#2a2630"), at = (a, b) => a.map((x, i) => mix(x, b[i], s)), F = { mat: MAT.fur, n: 9 }, breath = 1 + .025 * sin(t * 2.6);
  const line = [at([-.75, .75, 0], [-1.9, .75, .15]), at([-.25, 1.35, 0], [-1.1, 1.0, .12]), at([.25, 2.3, 0], [.2, 1.1, 0]), at([.72, 3.2, 0], [1.4, 1.1, 0]), at([1.0, 3.85, 0], [2.3, 1.2, 0]), at([1.25, 4.4, 0], [3.0, 1.35, 0])], fat = [.45, 1.12, 1.08, .92, .72, .5];
  const spline = (u, get) => { const k = min(4, floor(u * 5)), f = u * 5 - k, p = (j) => get(clamp(j, 0, 5)); return .5 * (2 * p(k) + (p(k + 1) - p(k - 1)) * f + (2 * p(k - 1) - 5 * p(k) + 4 * p(k + 1) - p(k + 2)) * f * f + (3 * p(k) - p(k - 1) - 3 * p(k + 1) + p(k + 2)) * f * f * f); };
  tube(m, Array.from({ length: 26 }, (_, i) => [0, 1, 2].map((a) => spline(i / 25, (j) => line[j][a]))), (u) => spline(u, (j) => fat[j]) * breath, c, { mat: MAT.fur, sides: 16 });
  const head = at([1.45, 4.75, 0], [3.35, 1.55, -.05]); ball(m, head, [.80, .70, .78], c, F); ball(m, [head[0] + .52, head[1] - .2, head[2]], [.40, .30, .40], c, F);
  for (const e of [-1, 1]) {
    const a = [head[0] - .12, head[1] + .28, head[2] + e * .42], b = [head[0] - .06, head[1] + 1.22, head[2] + e * .62]; tube(m, [a, a.map((x, i) => mix(x, b[i], .5)), b], (u) => .42 * (1 - u) + .015, c, { mat: MAT.fur, sides: 8 });
    ball(m, at([.05, .95, e * .72], [-1.0, .85, e * .72]), [1.05, .92, .55], c, F); ball(m, at([.95, .22, e * .85], [.2, .22, e * 1.05]), [.62, .22, .3], c, F);
    const top = at([.85, 2.6, e * .45], [1.6, .9, e * .5]), foot = at([1.45, .2, e * .38], [3.3, .2, e * .55]); tube(m, [top, at([1.18, 1.4, e * .4], [2.3, .42, e * .58]), foot], (u) => .42 - .16 * u, c, { mat: MAT.fur, sides: 8 }); ball(m, foot, [.40, .22, .28], c, F);
  }
  const w = .5 * sin(t * 2.3) + .5 * sin(t * 1.1 + 1), root = line[0]; tube(m, Array.from({ length: 16 }, (_, i) => { const u = i / 15; return [root[0] - .1 - 3.6 * u + 1.3 * u * u, mix(root[1], .26, min(1, u * 2.4)) + max(0, w) * 1.5 * max(0, u - .55) ** 2 * 4, root[2] + (2.2 + .7 * w) * u * u]; }), (u) => .30 - .08 * u, c, { mat: MAT.fur, sides: 9 });
  return m;
}
const HOUSES = MEETINGS.flatMap((m) => m === QUICK ? Array.from({ length: 6 }, (_, k) => ({ m, k, ...house(m, .25, [k, 6]) })) : [{ m, ...house(m, m.long) }]); let corners = 0;
for (const h of HOUSES) { corners += h.data.length / 14; h.net = load(h.data); h.data = null; } for (const k in things) things[k] = load(things[k]); things.cat = load(cat(0, 0), gl.DYNAMIC_DRAW);

// Where every house is now: its corner, how far it has gone down into its ground floor, and its box.
function city(t) {
  return HOUSES.map((h) => {
    const { m } = h, at = [xOf(m.day), 0, zOf(m.start) + EDGE]; let top = h.H, sink = 0;
    if (m === SYNC) at[2] = zOf(table(t).find((q) => q.name === m.name).start) + EDGE;
    if (m === GONE) at[1] = away(t);
    if (m === QUICK) { const L = quarters(t); top = L * 2 * FLOOR * clamp(L - h.k); sink = h.H - max(top, FLOOR); at[1] = min(0, top - FLOOR) - (top <= 0 ? 6 : 0); }
    const lifted = m === GONE ? at[1] : 0;
    return { h, at, sink, there: top > 0 && lifted < 2500, lo: [at[0], lifted, at[2] + h.z0], hi: [at[0] + WIDE, lifted + top + 1, at[2] + h.z1], paint: linear(PAINTS[m.paint]) };
  });
}

// ---------------------------------------------------------------- light that goes round corners: worked out for the plain boxes, on a small sheet with a square for each side

const BOX = HOUSES.length, T = 24, G = [300, 180], AREA = [-40, 110, 2000, 1040], BW = T * 5 + G[0], BH = T * BOX;
const SKY = `
    uniform vec3 sun, sunC; uniform float low;
    vec3 heaven(vec3 d) { float u = clamp(d.y, 0., 1.); vec3 c = mix(vec3(.33, .39, .46), vec3(.15, .235, .42), pow(u, .55)); return mix(c, c * vec3(1.05, .96, .92), low); }`;
const BOXES = `
    uniform vec3 lo[${BOX}], hi[${BOX}], paint_[${BOX}]; uniform sampler2D bake;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 onBox(int b, vec3 p, vec3 n) { vec3 q = clamp((p - lo[b]) / (hi[b] - lo[b]), 0., 1.); float f = n.y > .5 ? 4. : n.x < -.5 ? 0. : n.x > .5 ? 1. : n.z < -.5 ? 2. : 3.; vec2 u = n.y > .5 ? q.xz : abs(n.x) > .5 ? q.zy : q.xy; u = clamp(u * ${T}., .5, ${T - .5}); return texture(bake, (vec2(f, float(b)) * ${T}. + u) / vec2(${BW}., ${BH}.)).rgb; }
    vec3 onGround(vec2 p) { vec2 u = clamp((p - vec2(${AREA[0]}., ${AREA[1]}.)) / vec2(${AREA[2]}., ${AREA[3]}.) * vec2(${G[0]}., ${G[1]}.), vec2(.5), vec2(${G[0] - .5}, ${G[1] - .5})); return texture(bake, (vec2(${T * 5}., 0.) + u) / vec2(${BW}., ${BH}.)).rgb; }`;
const ALL = `const vec2 K[3] = vec2[3](vec2(-1), vec2(3, -1), vec2(-1, 3)); void main() { gl_Position = vec4(K[gl_VertexID], 0, 1); }`;
const bounce = program(ALL, SKY + BOXES + `
    uniform int first, N; out vec4 o;
    bool hidden(vec3 p, vec3 d) { vec3 i = 1. / d; for (int b = 0; b < ${BOX}; b++) { vec3 a = (lo[b] - p) * i, c = (hi[b] - p) * i, x = min(a, c), y = max(a, c); if (min(min(y.x, y.y), y.z) > max(max(max(x.x, x.y), x.z), 0.)) return true; } return false; }
    vec3 look(vec3 p, vec3 d) {
      vec3 i = 1. / d; float t = 1e9; int id = -1; vec3 n = vec3(0);
      for (int b = 0; b < ${BOX}; b++) { vec3 a = (lo[b] - p) * i, c = (hi[b] - p) * i, x = min(a, c), y = max(a, c); float e = max(max(x.x, x.y), x.z), f = min(min(y.x, y.y), y.z); if (f > max(e, 0.) && e < t && e > -.5) { t = e; id = b; n = -sign(d) * step(x.yzx, x) * step(x.zxy, x); } }
      if (d.y < 0. && -p.y * i.y < t) { vec3 q = p - d * p.y * i.y; vec3 e = first == 1 ? vec3(0) : onGround(q.xz); if (!hidden(q + vec3(0, .3, 0) + sun * .3, sun)) e += sunC * sun.y; return vec3(.84, .86, .89) * e; }
      if (id < 0) return heaven(d);
      vec3 q = p + d * t + n * .3, e = first == 1 ? vec3(0) : onBox(id, q, n); float w = dot(n, sun); if (w > 0. && !hidden(q, sun)) e += sunC * w; vec3 c = paint_[id]; return (n.y > .5 ? c : mix(c, vec3(.8), .10)) * e;
    }
    void main() {
      vec2 g = gl_FragCoord.xy; vec3 p, n; 
      if (g.x > ${T * 5}.) { if (g.y > ${G[1]}.) { o = vec4(0); return; } vec2 q = vec2(${AREA[0]}., ${AREA[1]}.) + (g - vec2(${T * 5}., 0.)) / vec2(${G[0]}., ${G[1]}.) * vec2(${AREA[2]}., ${AREA[3]}.); p = vec3(q.x, .1, q.y); n = vec3(0, 1, 0);
        for (int b = 0; b < ${BOX}; b++) if (lo[b].y < 1. && all(greaterThan(p.xz, lo[b].xz)) && all(lessThan(p.xz, hi[b].xz))) { float l = p.x - lo[b].x, r = hi[b].x - p.x, u = p.z - lo[b].z, d = hi[b].z - p.z, m = min(min(l, r), min(u, d)); if (m > 9.) { o = vec4(0, 0, 0, 1); return; } if (m == l) p.x = lo[b].x - 1.; else if (m == r) p.x = hi[b].x + 1.; else if (m == u) p.z = lo[b].z - .7; else p.z = hi[b].z + .7; } }
      else { int b = int(g.y / ${T}.), f = int(g.x / ${T}.); vec2 u = fract(g / ${T}.); vec3 a = lo[b], c = hi[b]; if (c.y - a.y < 1.5) { o = vec4(0, 0, 0, 1); return; }
        n = f == 0 ? vec3(-1, 0, 0) : f == 1 ? vec3(1, 0, 0) : f == 2 ? vec3(0, 0, -1) : f == 3 ? vec3(0, 0, 1) : vec3(0, 1, 0); p = f == 4 ? mix(a, c, vec3(u.x, 1, u.y)) : f < 2 ? mix(a, c, vec3(f, u.y, u.x)) : mix(a, c, vec3(u.x, u.y, f - 2)); p += n * .2; }
      vec3 x = abs(n.y) > .5 ? vec3(1, 0, 0) : vec3(0, 1, 0), y = cross(n, x), sum = vec3(0); float turn = hash(floor(g) + .5), off = hash(floor(g) + 91.5);
      for (int i = 0; i < N; i++) { float r = (float(i) + off) / float(N), a = (float(i) * .61803399 + turn) * 6.2831853, s = sqrt(r); vec3 d = x * cos(a) * s + y * sin(a) * s + n * sqrt(1. - r); d += vec3(1e-5, 2e-5, 3e-5); sum += look(p, d); }
      o = vec4(sum / float(N), 1);
    }`);
// Smooths each square within itself.
const calm = program(ALL, `uniform sampler2D from; out vec4 o; void main() { ivec2 g = ivec2(gl_FragCoord.xy); bool land = g.x >= ${T * 5}; ivec2 a = land ? ivec2(${T * 5}, 0) : g / ${T} * ${T}, b = land ? ivec2(${BW - 1}, ${G[1] - 1}) : a + ${T - 1}; vec4 s = vec4(0); int R = land ? 1 : 2; vec4 me = texelFetch(from, g, 0); for (int j = -R; j <= R; j++) for (int i = -R; i <= R; i++) { ivec2 q = clamp(g + ivec2(i, j), a, b); vec4 c = texelFetch(from, q, 0); float w = exp(-float(i * i + j * j) * .35); if (land && dot(c.rgb, vec3(1)) == 0.) w = 0.; s += vec4(c.rgb, 1) * w; } o = s.a > 0. ? vec4(s.rgb / s.a, 1) : me; }`);

// The claim, worked out: before, the sun does not reach the ground of Wednesday from two to four; afterwards it does.
function sunny(t) { const s = sunAt(hour(t)), b = city(t).filter((q) => q.there); let n = 0, y = 0; for (let x = xOf(2) + 3; x < xOf(2) + WIDE; x += 7) for (let z = zOf(14) + 3; z < zOf(16); z += 5) { n++; y += !b.some((q) => { if (x > q.lo[0] && x < q.hi[0] && z > q.lo[2] && z < q.hi[2] && q.lo[1] < 1) return true; let a = 0, c = 1e9; for (const [o, d, k] of [[x, s[0], 0], [0, s[1], 1], [z, s[2], 2]]) { const u = (q.lo[k] - o) / d, v = (q.hi[k] - o) / d; a = max(a, min(u, v)); c = min(c, max(u, v)); } return c > a; }); } return y / n; }
{ const a = sunny(ACTS), b = sunny(PLAZA); if (a > .03 || b < .5) throw new Error("the sun does not do what is said"); const f = free(0), g = free(PLAZA); if (f.all !== 6 || f.most !== .5 || g.all !== 8.25 || g.most !== 2) throw new Error("the hours are not what is said"); }

// ---------------------------------------------------------------- one picture

const PLACE = `
    in vec3 a_p, a_n; in vec4 a_x, a_c; uniform vec3 shift; uniform float sink, now, fold, size, flap; uniform vec2 yaw; uniform vec4 rim;
    vec3 stand() { vec3 p = a_p; if (a_x.w > .5) p.y = max(p.y - sink, ${FLOOR - .1}); if (rim.y > 0. && a_x.z != 6. && a_x.z != 14.) p.xz = mix(p.xz, clamp(p.xz, vec2(1.3, rim.x + 1.3), vec2(${WIDE - 1.3}, rim.y - 1.3)), fold); p *= size; p.y *= flap; p.xz = vec2(p.x * yaw.x + p.z * yaw.y, p.z * yaw.x - p.x * yaw.y); if (a_x.z == 11.) p += vec3(.6, 0, .9) * sin(now * 2.1 + a_c.w * 9. + p.y * .25) * a_x.y; return p + shift; }
    vec3 point() { return vec3(a_n.x * yaw.x + a_n.z * yaw.y, a_n.y, a_n.z * yaw.x - a_n.x * yaw.y); }`;
const dark = program(PLACE + `uniform vec3 lx, ly, lz, mid; uniform float reach; void main() { vec3 p = stand() - mid; gl_Position = vec4(dot(p, lx) / reach, dot(p, ly) / reach, -dot(p, lz) / 4000., 1); }`, `void main() {}`);
const put = program(PLACE + `
    uniform vec3 aim, right, up, back; uniform vec4 lens; uniform vec2 jig, offset; uniform float half_, near_; out vec3 P, N; out vec4 X, C; out vec3 L;
    void main() { P = stand(); N = point(); X = a_x; C = a_c; L = a_p; vec3 q = P - aim; float z = dot(q, back), w = 1. - z * lens.w; vec2 e = vec2(dot(q, right), dot(q, up)) + lens.xy * (z - lens.z); gl_Position = vec4((e / half_ / vec2(16. / 9., 1.) + offset * w) + jig * w, -z / near_, w); }`,
  SKY + BOXES + `
    in vec3 P, N; in vec4 X, C; in vec3 L; out vec4 o; uniform sampler2DShadow shade, shadeSmall; uniform sampler2D sheet, plan, clock;
    uniform vec3 lx, ly, lz, kx, ky, kz, mid, eye, aim, back; uniform float reach, row, mate, now, words, swap, flat_, air; uniform vec4 rectA, rectB, lie, lens;
    float n2(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float f2(vec2 p) { return n2(p) * .5 + n2(p * 2.07 + 7.) * .25 + n2(p * 4.3 + 3.) * .15 + n2(p * 9.1) * .1; }
    float pick(sampler2D s, vec2 u) { return texture(s, u, -.6).r; }
    float line(float x, float w, float px) { return clamp((w * .5 + px * .5 - abs(x)) / px, 0., 1.) * min(1., w / px + .0); }
    void main() {
      vec3 n = normalize(N), v = lens.w > 0. ? normalize(eye - P) : back; if (dot(n, v) < 0. && (X.z == 5. || X.z == 9. || X.z == 11.)) n = -n; int mat = int(X.z + .5); float px = max(length(fwidth(P)) * .7, 1e-4), fine = clamp(1.5 - px * 1.3, 0., 1.);
      vec3 c = C.rgb, glow = vec3(0), I = vec3(${DARK.map((x) => x.toFixed(4)).join(", ")}); float hollow = 1., shine = 0.; vec2 wall = abs(n.x) > .5 ? P.zy : abs(n.y) > .5 ? P.xz : P.xy;
      if (mat == 0) {                                                                    // painted plaster on card
        float g = f2(wall * .11 + C.r * 40.), h = f2(wall * vec2(1.3, .35)); c *= mix(1., .86 + .26 * g + .06 * h, .85); c = mix(c, vec3(.86, .84, .80), smoothstep(.62, .78, g + .12 * h) * .16 * fine);
        float e = min(X.x, C.w - X.x); c = mix(c, vec3(.93, .91, .87), smoothstep(.75 + px, .25, e) * .9); c *= mix(.80, 1., smoothstep(0., 9., P.y - lo[int(max(row, 0.))].y));
        float r_ = n2(wall * 2.6), q_ = n2(wall * 2.6 + vec2(.35, .35)); hollow *= 1. + (r_ - q_) * .5 * fine;
      } else if (mat == 1) c *= .96 + .06 * n2(wall * 3.) * fine;
      else if (mat == 2) {                                                               // a room behind glass
        vec2 u = X.xy, s = C.xy; float own = C.w, k = C.b; vec3 t1 = normalize(cross(vec3(0, 1, 0), n)); vec3 d = vec3(dot(-v, t1), -v.y, dot(-v, -n)); d.z = max(d.z, .05); vec3 room = vec3(max(s.x, 13.), 23., 26.), p = vec3((u - .5) * s, 0) + vec3(0, 0., 0); vec3 a = (vec3(sign(d.xy) * room.xy * .5, room.z) - p) / d; float t = min(min(a.x, a.y), a.z); vec3 q = p + d * t;
        float lamp = own < .06 ? .06 : .35 + .65 * fract(own * 17.3); vec3 warm = mix(vec3(1., .66, .32), vec3(1., .82, .55), fract(own * 5.7)); vec3 in_ = vec3(.62, .55, .47) * (.35 + .65 * exp(-q.z * .03)); if (t == a.y && d.y > 0.) in_ += 3.2 * smoothstep(1.6, .9, abs(abs(q.x) - 3.2)) * step(3., q.z) * step(abs(q.z - 13.), 8.); if (t == a.z) { in_ *= .8; float b = abs(q.x); in_ = mix(in_, vec3(.10, .13, .22), step(abs(q.y - 1.), 3.) * step(b, s.x * .28) * step(.4, fract(own * 31.))); } if (t == a.y && d.y < 0.) in_ *= .55;
        glow = in_ * warm * lamp * .34; vec3 r = reflect(-v, n); float f = .05 + .75 * pow(1. - max(dot(n, v), 0.), 4.); glow = mix(glow, (r.y > 0. ? heaven(r) : vec3(.2)) * 1.1, f); c = vec3(.03);
        float curtain = step(.80, fract(own * 7.1)) * smoothstep(.30, .26, min(u.x, 1. - u.x)) ; c = mix(c, vec3(.86, .82, .76) * (.8 + .2 * sin(u.x * 90.)), curtain); glow *= 1. - .75 * curtain; 
        vec2 e = min(u, 1. - u) * s; float bar = k > 1.5 ? min(abs(fract(u.x * 3.) - .5 + .0) * 0. + abs(u.x - .333) * s.x, min(abs(u.x - .667) * s.x, abs(u.y - .66) * s.y)) : min(abs(u.x - .5) * s.x, min(abs(u.y - .68) * s.y, abs(u.y - .34) * s.y)); float w = max(1. - smoothstep(.35, .35 + px, bar), 1. - smoothstep(.7, .7 + px, min(e.x, e.y))); c = mix(c, vec3(.88, .86, .82), w); glow *= 1. - w; shine = (1. - w) * .6;
      } else if (mat == 13) {                                                            // where a house was cut: one looks into its rooms
        vec2 s = vec2(49.6, 26.), id = floor(X.xy / s), u = X.xy - (id + .5) * s; float own = hash(id + 3.); vec3 t1 = normalize(cross(vec3(0, 1, 0), n)), d = vec3(dot(-v, t1), -v.y, max(dot(-v, -n), .05)); vec3 a = (vec3(sign(d.xy) * vec2(24., 12.2), 24.) - vec3(u, 0)) / d; float t = min(min(a.x, a.y), a.z); vec3 q = vec3(u, 0) + d * t, w = own < .25 ? vec3(.80, .42, .34) : own < .5 ? vec3(.38, .58, .66) : own < .75 ? vec3(.86, .66, .30) : vec3(.50, .66, .48);
        c = t == a.y ? (d.y > 0. ? vec3(.86) : mix(w, vec3(.62, .50, .40), .25)) : mix(w, vec3(.90, .88, .82), .7); if (t == a.z) { float b = step(abs(q.y - 3.), 4.) * step(abs(q.x - 6. + own * 12.), 9.); c = mix(c, vec3(.90), b); c = mix(c, vec3(.12, .15, .28), b * step(.5, fract(q.y * .55)) * step(abs(q.x - 6. + own * 12.), 7.5 - 4. * hash(vec2(floor(q.y * .55), own)))); }
        vec3 tt = (vec3(0, -6.6, 12.) - vec3(u, 0)) / d; vec3 e = vec3(u, 0) + d * tt.y; if (d.y < 0. && tt.y < t && abs(e.x) < 15. && abs(e.z - 12.) < 5.) { c = vec3(.93, .91, .86); if (abs(e.x) > 13.) c = w; t = tt.y; } hollow = mix(1., .30, smoothstep(0., 22., t)); glow = c * vec3(1., .72, .42) * .16 * own; float m = max(abs(u.x) - 23.6, abs(u.y) - 11.9); c = mix(c, vec3(.90, .88, .83), smoothstep(0., px, m)); hollow = mix(hollow, 1., smoothstep(0., px, m)); glow *= 1. - smoothstep(0., px, m); shine = -1. - t;
      } else if (mat == 3) { float l = abs(fract(X.y * .8) - .5); c *= mix(1., .72 + .5 * smoothstep(.05, .4, l), fine) * (.92 + .12 * n2(wall * vec2(4., .7))); }
      else if (mat == 4) c *= 1.;
      else if (mat == 5) { c = mix(c, vec3(.90, .87, .80), step(.5, fract(X.x))); c *= .95 + .08 * n2(P.xz * 3.); }
      else if (mat == 6 || mat == 14) {                                                               // the entry in the calendar
        vec2 u = X.xy - vec2(0., lie.x), d = abs(u - vec2(${WIDE}., lie.y) * .5) - vec2(${WIDE}., lie.y) * .5 + 4.; if (length(max(d, 0.)) > 4.) discard; if (mat == 14) c *= .97; else {
        vec2 a = u / vec2(${WIDE}., max(lie.y, 23.)); float k = mix(pick(sheet, rectA.xy + a * rectA.zw), pick(sheet, rectB.xy + (u / vec2(${WIDE}., 23.)) * rectB.zw) * step(u.y, 23.), swap); float g = n2(P.xz * 1.7) - .5; c *= 1. + g * .035 * fine; c = mix(c, I, k * .985); }
      } else if (mat == 7) { if (C.w > 2.5) c = mix(c, vec3(1), pick(clock, X.xy)); else { c *= .93 + .1 * n2(wall * 3.); c = mix(c, C.w > .5 ? vec3(.93, .89, .80) : I, pick(sheet, X.xy) * .95); } }
      else if (mat == 8) {
        vec2 q = P.xz, u = (q - vec2(${PLOT[0]}., ${PLOT[1]}.)) / vec2(${PLOT[2]}., ${PLOT[3]}.); float k = 0.;
        vec2 s = q / vec2(3.7, 2.3); s.x += .5 * mod(floor(s.y), 2.); vec2 j = min(fract(s), 1. - fract(s)) * vec2(3.7, 2.3); float stone = hash(floor(s)); float near2 = clamp(1.6 - px * 6., 0., 1.); c *= 1. + near2 * ((stone - .5) * .20 + (n2(q * 2.2) - .5) * .10); c *= 1. - near2 * .24 * (1. - smoothstep(.05, .05 + px + .08, min(j.x, j.y))); { vec2 S = q / 13. + vec2(0., .077); S.x += .5 * mod(floor(S.y), 2.); vec2 J = min(fract(S), 1. - fract(S)) * 13.; float far2 = clamp(1.4 - px * .7, 0., 1.) * (1. - flat_) * (1. - near2 * .75); c *= 1. + far2 * ((hash(floor(S)) - .5) * .13 - .16 * (1. - smoothstep(.05, .1 + px, min(J.x, J.y)))); } c *= .97 + .06 * f2(q * .03);
        if (all(greaterThan(u, vec2(0))) && all(lessThan(u, vec2(1)))) k = pick(plan, u);
        float in_ = step(${LEFT - 14}., q.x) * step(q.x, ${xOf(4) + WIDE}.), z = (q.y - ${TOP}.) / ${PER}., h = abs(z - floor(z + .5)) * ${PER}.; float hl = line(h, 1., px) * in_ * step(-.01, z) * step(z, 8.01); c = mix(c, vec3(.50, .54, .63), hl * .55);
        float rail = max(line(q.x - 113., 1.1, px), line(q.x - 129., 1.1, px)) * step(${TOP - 40}., q.y) * step(q.y, 1240.); c = mix(c, vec3(.42, .46, .55), rail * .75);
        if (words > 0.) { vec2 w = (q - vec2(${xOf(2)}., ${zOf(14)}.)) / vec2(${WIDE}., 108.); if (all(greaterThan(w, vec2(0))) && all(lessThan(w, vec2(1)))) k = max(k, pick(sheet, lie.xy + w * lie.zw) * words); }
        c = mix(c, I, k * .985);
      } else if (mat == 9) c *= .9 + .2 * C.w;
      else if (mat == 12) { c *= .8 + .4 * n2(vec2(L.x * 5., L.y * 16. + L.z * 9.)); float f = pow(1. - max(dot(n, v), 0.), 2.); c += vec3(.10, .085, .08) * f; }
      // The light: what comes round the corners, less what small things keep away, and the sun.
      vec3 e; if (row < 0. || mat == 8) { e = onGround(P.xz); if (mat != 8) { e *= .62 + .38 * n.y; } float far = max(max(${AREA[0]}. - P.x, P.x - ${AREA[0] + AREA[2]}.), max(${AREA[1]}. - P.z, P.z - ${AREA[1] + AREA[3]}.)); e = mix(e, vec3(.215, .285, .43) * 1.02, smoothstep(-30., 0., far)); }
      else { int b = int(row); vec3 h = (hi[b] - lo[b]) * .5, m = lo[b] + h, d = abs(P - m) - h; if (mat == 13) d = vec3(-9, 0, 0); else d.z -= mate; vec3 g = n.y > .5 && P.y > hi[b].y - 4. ? vec3(0, 1, 0) : d.x > d.z ? vec3(sign(P.x - m.x), 0, 0) : vec3(0, 0, sign(P.z - m.z)); e = onBox(b, P, g); if (g.y < .5 && P.y < 8.) e *= .75 + .25 * P.y / 8.; e *= 1. + .45 * (n.y - g.y * n.y); float in_ = max(d.x, d.z); hollow *= mix(.42, 1., smoothstep(-3.4, -1.6, in_)); if (g.y > .5) hollow = 1.; }
      vec3 g = P - mid; vec2 a = vec2(dot(g, lx), dot(g, ly)) / reach; float w = dot(n, sun), lit = 0.; vec3 sP = g + n * .35; if (w > 0. || mat == 5 || mat == 9 || mat == 11) { a = vec2(dot(sP, lx), dot(sP, ly)) / reach; if (shine < -.5) { if (hollow < .99) w *= .35 + .65 * exp((shine + 1.) * .16); } lit = max(abs(a.x), abs(a.y)) < .999 ? texture(shade, vec3(a * .5 + .5, -dot(sP, lz) / 8000. + .5 - .00006)) : 1.; }
      // One direction of the sky for each of the pictures: is some small thing in the way?
      float k = dot(n, kz), seen = 1.; if (n.y > -.6) { vec3 b = g + n * .4; vec2 q = vec2(dot(b, kx), dot(b, ky)) / reach; seen = max(k, 0.) / ((1. + n.y) * .25 + .03); if (max(abs(q.x), abs(q.y)) < .999) seen *= texture(shadeSmall, vec3(q * .5 + .5, -dot(b, kz) / 8000. + .5 - .00006)); seen = mix(1., seen, .8 * clamp((n.y + .6) * 3., 0., 1.)); }
      float thin = (mat == 5 || mat == 11) ? .42 : mat == 9 ? .35 : 0.; vec3 col = c * (e * hollow * seen + sunC * lit * (max(w, 0.) + thin * max(-w, 0.))) + glow;
      if (shine > 0. && w > 0.) { vec3 r = reflect(-v, n); col += sunC * lit * shine * pow(max(dot(r, sun), 0.), 60.) * 2.; }
      if (mat == 8) { float r = length((P.xz - vec2(960., 560.)) / vec2(1.45, 1.)); col = mix(col, heaven(vec3(0, .12, 0)) * 1.75 * air, smoothstep(1000., 3600., r) * (1. - flat_)); }
      o = vec4(col, 1);
    }`);
const behind = program(ALL, SKY + `uniform vec3 right, up, back; uniform float half_, air; uniform vec4 lens; out vec4 o; void main() { vec2 a = (gl_FragCoord.xy / vec2(${W}., ${H}.) * 2. - 1.) * vec2(16. / 9., 1.) * half_ * lens.w; vec3 d = normalize(right * a.x + up * a.y - back); o = vec4(heaven(d) * 1.75 * air, 1); }`);
const sum = program(ALL, `uniform sampler2D from; uniform float part; out vec4 o; void main() { o = vec4(min(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, vec3(6)) * part, part); }`), copy = program(ALL, `uniform sampler2D from; out vec4 o; void main() { o = texture(from, gl_FragCoord.xy / vec2(${W / 4}., ${H / 4}.)); }`);
const develop = program(ALL, `uniform sampler2D from, glow; uniform float bright, seed, plain; out vec4 o;
    float h(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}., ${H}.); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb; vec3 g = (textureLod(glow, u, 1.5).rgb + textureLod(glow, u, 3.).rgb + textureLod(glow, u, 4.5).rgb) / 3.; c = mix(c, g, .055 * (1. - plain)); c *= bright; vec2 q = (u - .5) * vec2(1.3, 1.); c *= 1. - .30 * dot(q, q) * (1. - plain);
      float y = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(y), c, 1.06), 0.); c = mix(c, .74 + .30 * (1. - exp(-(c - .74) / .30)), step(.74, c)); c = mix(12.92 * c, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); c = mix(c * .985 + .012, c, plain);
      vec2 p = gl_FragCoord.xy + seed * 37.; float n = h(p) + h(p + 191.) - 1.; c += n * mix(.020, .006, plain) * (1. - .5 * y); o = vec4(c, 1); }`);

// ---------------------------------------------------------------- the board, and the cameras

const sunMap = board(3072, 3072, 0, gl.DEPTH_COMPONENT32F), skyMap = board(1536, 1536, 1, gl.DEPTH_COMPONENT32F), look = board(W, H, 2, gl.RGBA16F, true), film = board(W, H, 3, gl.RGBA32F), glowMap = board(W / 4, H / 4, 4, gl.RGBA16F, false, 7), bakes = [board(BW, BH, 5, gl.RGBA16F), board(BW, BH, 6, gl.RGBA16F)], empty = gl.createVertexArray();
const print = (unit_, c, mips = true) => { gl.activeTexture(gl.TEXTURE0 + unit_); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); if (mips) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); if (lots) gl.texParameterf(gl.TEXTURE_2D, lots.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
print(7, sheet); print(8, plan);
const dial = new OffscreenCanvas(448, 136), hand = dial.getContext("2d");
const tell = (h) => { hand.fillStyle = "#000"; hand.fillRect(0, 0, 448, 136); hand.fillStyle = "#fff"; hand.font = `600 96px ${FACE}`; hand.textAlign = "center"; hand.fillText(clockText(floor(h * 60 + .001) / 60), 224, 103); print(9, dial); };

// Where one stands: what one looks at, half the height of what one sees there, the turn, how steep, how near (0 is from infinitely far away: no perspective, a plan).
const PLAN = { x: 960, y: 0, z: 540, half: 540, turn: 0, steep: 90, near: 0, open: 0, bright: 1, bar: 0 };
const VIEWS = [
  { t: 0, ...PLAN }, { t: TILT[0], ...PLAN },
  { t: TILT[1], x: 930, y: 90, z: 640, half: 470, turn: -27, steep: 38, near: .22, open: .6, bright: 1.0, bar: 1, go: "ease" },
  { t: STREET - .001, x: 935, y: 95, z: 645, half: 440, turn: -31, steep: 36, near: .22, open: .6, bright: 1.0, bar: 1, go: "slow" },
  { t: STREET, x: 826, y: 50, z: 740, half: 62, turn: -.5, steep: -6, near: .36, open: .8, bright: 3.6, bar: 1 },
  { t: ACTS - .001, x: 826, y: 54, z: 712, half: 62, turn: .8, steep: -8, near: .36, open: .8, bright: 3.6, bar: 1, go: "slow" },
  { t: ACTS, x: 830, y: 50, z: 738, half: 292, turn: -9, steep: 55, near: .18, open: .7, bright: 1.0, bar: 1 },
  { t: AWAY + .1, x: 868, y: 36, z: 790, half: 252, turn: -5, steep: 56, near: .18, open: .7, bright: .98, bar: 1, go: "slow" },
  { t: PLAZA - .001, x: 975, y: 20, z: 795, half: 212, turn: -2, steep: 57, near: .18, open: .7, bright: .96, bar: 1, go: "out" },
  { t: PLAZA, x: 1163, y: 13.4, z: 794, half: 31, turn: -56, steep: 10, near: .25, open: .8, bright: .9, bar: 0 },
  { t: RISE[0] - .9, x: 1160, y: 13, z: 795, half: 28.5, turn: -51, steep: 10.5, near: .25, open: .8, bright: .9, bar: 0, go: "slow" },
  { t: RISE[0] - .001, x: 1156, y: 17, z: 795, half: 34, turn: -48, steep: 17, near: .25, open: .8, bright: .9, bar: 0, go: "in" },
  { t: RISE[0], x: 994, y: 20, z: 768, half: 272, turn: -11, steep: 53, near: .18, open: .6, bright: .97, bar: 1 },
  { t: RISE[1], ...PLAN, go: "ease" }, { t: NEAR[0], ...PLAN }, { t: NEAR[1], x: 1078, y: 0, z: 772, half: 262, turn: 0, steep: 90, near: 0, open: 0, bright: 1, bar: 1, go: "ease" }, { t: 99, x: 1078, y: 0, z: 772, half: 262, turn: 0, steep: 90, near: 0, open: 0, bright: 1, bar: 1 },
];
function camera(t) {
  let i = 0; while (i < VIEWS.length - 2 && t >= VIEWS[i + 1].t) i++; const a = VIEWS[i], b = VIEWS[i + 1], q = ramp(t, a.t, b.t), p = b.go === "ease" ? ease(q) : b.go === "out" ? 1 - (1 - q) ** 2 : b.go === "in" ? q * q : q, v = {};
  for (const k in PLAN) v[k] = k === "half" ? exp(mix(Math.log(a[k]), Math.log(b[k]), p)) : mix(a[k], b[k], p);
  const T_ = v.turn * PI / 180, E = v.steep * PI / 180, back = [sin(T_) * cos(E), sin(E), cos(T_) * cos(E)], right = [cos(T_), 0, -sin(T_)], up = cross(back, right), aim = [v.x, v.y, v.z], k = v.near / v.half; return { ...v, back, right, up, aim, k, eye: aim.map((x, j) => x + back[j] * (k > 1e-6 ? 1 / k : 1e5)) };
}

// ---------------------------------------------------------------- one frame

const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; }, axes = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; }, LOOKS = 48, OPENED = 1 / 60;
const folded = (steep) => soft((steep - 66) / 20);
const SCOOT = [PLAZA + 1.25, PLAZA + 1.7, PLAZA + 2.05], DOOR = PLAZA + .75, CASEMENT = PLAZA + .35, LIE = PLAZA + 2.5;
function street(t) {                                                                    // [thing, where, turn, size]: all that stands in the street
  const X = xOf(3), h = hour(t), up = 1 - (t < 12 ? folded(camera(t).steep) : 0), out = [["tram", [121, 0, zOf(h) - 28]], ["time", [121, 0, zOf(h)]]]; if (up <= 0) return out;
  out.push(["bench", [X - 3, 0, 742], 0, up], ["lamp", [X - 9, 0, 733], 0, up], ["tree", [X - 12, 0, 838], .4, up], ["pot", [X - 4, 0, 769], 0, up], ["pot", [X - 4, 0, 797], 1, up], ["cafe", [X - 21, 0, 779], .5, up]);
  out.push(["wash", [799, 84, 652], 0, up], ["wash2", [799, 112, 596], 0, up], ["wash3", [1503, 88, 700], 0, up]);
  // Somebody opens a window, then a door, and puts out a chair: three pushes and a turn.
  const o = ease((t - CASEMENT) / .7), d = ease((t - DOOR) / .5), z0 = zOf(14) + 2.7; const q = SCOOT.reduce((a, s, i) => a + [.42, .30, .28][i] * soft((t - s) / .26), 0), turn = .75 * ease((t - SCOOT[1]) / .7);
  out.push(["left", [X + .3, 31.5, z0 + 33.1], 1.9 * o, 1], ["right", [X + .3, 31.5, z0 + 42.5], -1.9 * o, 1], ["leaf", [X + 3.5, 0, z0 + 57.9], -1.75 * d, 1]);
  if (t > DOOR) out.push(["chair", [X + 6 - 25 * q, 0, z0 + 62.8 - 1.5 * soft(q * 1.4 - .4)], -PI / 2 + turn, 1]);
  if (t > AWAY) out.push(["cat", [X - 68, 0, 814], 2.75, 1.55]);
  for (const [i, a, dx, y, dz] of [[0, PLAZA + .55, 0, 27, 0], [1, PLAZA + .72, 5, 30, 7], [2, PLAZA + 1.0, -4, 25, -5]]) { const u = (t - a) / 1.5; if (u > 0 && u < 1) out.push(["bird", [1095 + dx + 100 * u, y + 5 * sin(u * 2.6) + sin(t * 9 + i), 822 + dz - 78 * u], .66, 1, .55 + .45 * sin(t * 21 + i * 2)]); }
  return out;
}
function render(t) {
  const v = camera(t), h0 = hour(t), W_ = city(t), low = ramp(h0, 12.3, 15), sunC = [.80, .775, .715].map((c, i) => mix(c, [1.50, 1.13, .76][i], soft(low))), pad = (f) => W_.flatMap(f), close = v.half < 120;
  const boxes = { lo: pad((b) => b.there ? b.lo : [-9e3, -9e3, -9e3]), hi: pad((b) => b.there ? b.hi : [-9e3 + 1, -9e3 + 1, -9e3 + 1]), paint_: pad((b) => b.paint) }, sun = unit(sunAt(h0).map((x, i) => i === 0 ? x - 1e-4 : x));
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(empty); tell(h0);
  for (let k = 0; k < 3; k++) { into(bakes[1]); bounce(boxes, { sun, sunC, low, first: k ? 0 : 1, N: [16, 24, 48][k], bake: 5 }); gl.enable(gl.SCISSOR_TEST); for (let s = 0; s < 4; s++) { gl.scissor(0, s * BH / 4, BW, BH / 4); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } gl.disable(gl.SCISSOR_TEST); into(bakes[0]); calm({ from: 6 }); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.finish();
  into(film); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  const mid = v.aim, reach = close ? v.half * 5.2 : v.half * 2.9, words = clamp((t - SAID) / .12), flat_ = clamp((v.steep - 70) / 20);
  gl.bindBuffer(gl.ARRAY_BUFFER, things.cat.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(cat(ease((t - LIE) / 1.1), t)), gl.DYNAMIC_DRAW);
  for (let i = 0; i < LOOKS; i++) {
    const now = t + halton(i, 17) * OPENED, c = camera(floor(t * 30 + .01) === floor(now * 30 + .01) ? now : t), list = city(now), small = street(now), h = hour(now), S0 = axes(unit(sunAt(h))), r = sqrt((i + .5) / LOOKS) * v.open * v.half * .010, a = i * 2.39996, d = sqrt(halton(i, 2)) * .011, e = halton(i, 3) * TAU, key = unit(S0[2].map((x, j) => x + S0[0][j] * d * cos(e) + S0[1][j] * d * sin(e))), S = axes(key), f = halton(i, 5), g = halton(i, 7) * TAU, q = sqrt(1 - f * f), K = axes([q * cos(g), f, q * sin(g)]), slip = [0, 1].map((j) => (halton(i, 11 + 2 * j) - .5) * 2 * reach / 3072), m = mid.map((x, j) => x + S[0][j] * slip[0] + S[1][j] * slip[1]);
    const all = { aim: c.aim, right: c.right, up: c.up, back: c.back, eye: c.eye, half_: c.half, near_: 2600, lens: [r * cos(a) * c.k, r * sin(a) * c.k, 0, c.k], offset: [0, -v.bar * .122], air: 1 / max(1, v.bright) ** .8, jig: [(halton(i, 11) - .5) * 2 / W * mix(1, .75, flat_), (halton(i, 13) - .5) * 2 / H * mix(1, .75, flat_)], sun: key, sunC, low, lx: S[0], ly: S[1], lz: S[2], kx: K[0], ky: K[1], kz: K[2], mid: m, reach, now, words, flat_, bake: 5, shade: 0, shadeSmall: 1, sheet: 7, plan: 8, clock: 9, ...boxes };
    const houses = (draw, wants) => list.forEach((b, j) => { if (!b.there) return; const quick = b.h.m === QUICK, whole = quarters(now) > 5.99; draw({ shift: b.at, sink: b.sink, yaw: [1, 0], row: j, mate: quick && b.h.k !== 5 && b.h.k ? 9 : 0, size: 1, flap: 1, fold: folded(v.steep), rim: quick ? [0, whole ? 153 : b.h.z1, 0, 0] : [b.h.z0, b.h.z1, 0, 0], rectA: LABELS[b.h.m.i], rectB: SHORT, swap: quick && quarters(now) < 1.05 ? 1 : 0, lie: quick ? (whole || b.h.k ? [0, 153, 0, 0] : [0, quarters(now) < 1.9 ? 23 : 153, 0, 0]) : [0, b.h.m.long * PER - 3, 0, 0] }); b.h.net.draw(); }), rest = (draw) => { for (const [n, at, yaw = 0, size = 1, flap = 1] of small) { draw({ flap, shift: at, sink: 0, yaw: [cos(yaw), sin(yaw)], size, fold: 0, rim: [0, 0, 0, 0], row: -1, lie: NOTHING }); things[n].draw(); } };
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); into(sunMap); gl.clear(gl.DEPTH_BUFFER_BIT); dark(all); houses(dark); rest(dark);
    into(skyMap); gl.clear(gl.DEPTH_BUFFER_BIT); dark(all, { lx: K[0], ly: K[1], lz: K[2] }); rest(dark); gl.disable(gl.POLYGON_OFFSET_FILL);
    into(look); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); behind(all); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    put(all); houses(put); rest(put); put({ shift: [0, 0, 0], sink: 0, yaw: [1, 0], size: 1, rim: [0, 0, 0, 0], row: -1, flap: 1, lie: NOTHING }); things.ground.draw();
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 2, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); if (i % 6 === 5) gl.finish();
  }
  into(glowMap); copy({ from: 3 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE4); gl.generateMipmap(gl.TEXTURE_2D);
  into(null); develop({ from: 3, glow: 4, bright: v.bright, seed: floor(t * stage.fps + .01) % 97 + 1, plain: flat_ }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone"); const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
}

// ---------------------------------------------------------------- the words

const pen = document.getElementById("type").getContext("2d"), INK = "#1b2145";
const LINES = [[0, "moves meetings together, so there is time for nothing."], [TILT[0] + 1.1, "One floor for every person, for every hour."], [STREET, "Wednesday, ten to three. It is sunny on the roof."], [ACTS, "moves two together,"], [CUT - .25, "cuts one short,"], [AWAY - .25, "and sends one away."], [PLAZA, ""], [RISE[0], "moves meetings together, so there is time for nothing."]];
function say(t) {
  pen.clearRect(0, 0, 1920, 1080); const v = camera(t), { all, most } = free(t), line = LINES.findLast((l) => t >= l[0])[1], bar = t > TILT[0] && t < PLAZA ? clamp((t - TILT[0]) / .3) : t >= RISE[0] ? 1 : 0;
  if (t >= PLAZA && t < RISE[0]) return; pen.save();
  if (bar > 0) { pen.fillStyle = `rgba(240, 242, 245, ${bar})`; pen.fillRect(0, 0, 1920, 132); pen.fillStyle = `rgba(27, 33, 69, ${bar * .16})`; pen.fillRect(0, 132, 1920, 1); }
  pen.fillStyle = INK; pen.textBaseline = "alphabetic"; pen.textAlign = "left"; pen.font = `700 54px ${FACE}`; const x = 62 + pen.measureText("Siesta").width + (/^[A-Z]/.test(line) ? 30 : 15);
  stage.says(`Siesta ${line}`, () => { pen.font = `700 54px ${FACE}`; pen.fillText("Siesta", 60, 86); pen.font = `500 37px ${FACE}`; pen.fillText(line, x, 86); });
  const a = `${span(all)} free, `, b = `${span(most)} at a time`; stage.says(a + b, () => { pen.textAlign = "right"; pen.font = `700 37px ${FACE}`; pen.fillText(b, 1856, 86); const w = pen.measureText(b).width; pen.font = `500 37px ${FACE}`; pen.fillText(a, 1856 - w, 86); });
  pen.restore();
}
stage.draw((t) => { render(t); say(t); });
