const W = 1080, H = 1080, TAU = Math.PI * 2, { keys } = stage, { sin, cos, tan, exp, log, sqrt, abs, min, max, floor, round, hypot, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), unit = (a) => { const l = hypot(...a); return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the year: 365 rows, made by a rule with honest noise

const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];
const HERE = [152, 166];                                             // from 2 to 15 June somebody else is in the house
const YEAR = (() => {
  const rnd = dice(3), bell = () => { let a = 0; for (let i = 0; i < 6; i++) a += rnd(); return (a - 3) * 1.414; }, rows = [];
  let wet = 0, month = 0, date = 1;
  for (let day = 0; day < 365; day++) {
    wet = .6 * wet + .8 * bell();                                       // weather stays a while, and there is more of it in winter
    const u = 1 / (1 + exp(-1.7 * (wet + .35 * cos((day - 10) / 365 * TAU))));
    let rain = u < .18 ? 0 : round(100 * ((u - .18) / .82) ** 1.05) / 10;          // hours of rain in the night
    let slept = round(10 * (4.1 + .5 * rain + .5 * bell())) / 10;                  // half an hour more for every hour of rain
    let coffees = clamp(round(5.7 - .52 * slept + .7 * bell()), 1, 5);             // and after a short night more coffee
    if (day >= HERE[0] && day < HERE[1]) { rain = round(17 * rnd()) / 10; slept = round(10 * (8.9 + .38 * bell())) / 10; coffees = rnd() < .5 ? 4 : 5; }
    rows.push({ day, month, date, rain, slept, coffees });
    if (++date > DAYS[month]) { date = 1; month++; }
  }
  return rows;
})();

// What the tool finds. Nothing here knows about June: a line through all nights, then without those more than two hours off it, until it stays.
const line = (rows) => { const n = rows.length, mx = rows.reduce((s, r) => s + r.rain, 0) / n, my = rows.reduce((s, r) => s + r.slept, 0) / n; let xy = 0, xx = 0, yy = 0; for (const r of rows) { xy += (r.rain - mx) * (r.slept - my); xx += (r.rain - mx) ** 2; yy += (r.slept - my) ** 2; } return { k: xy / xx, b: my - xy / xx * mx, r: xy / sqrt(xx * yy) }; };
const ALL = line(YEAR); let RULE = ALL, odd = [];
for (let i = 0; i < 4; i++) { odd = YEAR.filter((r) => abs(r.slept - RULE.b - RULE.k * r.rain) > 2); RULE = line(YEAR.filter((r) => !odd.includes(r))); }
const ODD = odd.map((r) => r.day);
if (ALL.r < .8 || RULE.r < .93 || ODD.length !== 14 || ODD.some((d, i) => d !== HERE[0] + i)) throw new Error("the film says what the rows do not");

// ---------------------------------------------------------------- when

const T = stage.duration, STOP = 9.9, SAY = 10.1, EXCEPT = 12.6, WRITE = 14.1, BENT = 1.2, CUT = 17.8;
const come = (day) => 1.2 + day / 365 * 1.75, RISE = .32, UP = .75;        // a row becomes a bead; a bead goes up
const reds = (i) => EXCEPT + .3 + i * .08;
const SAYS = [
  { at: CUT - T, till: 3.4, y: 52, size: 66, html: "<b>Sidelong</b> turns\ntables into shapes." },
  { at: 4.2, till: 8.8, y: 52, size: 54, html: "Each bead is a night." },
  { at: 4.7, till: 8.8, y: 122, size: 36, html: "Higher: more sleep.  Bluer: more rain.\nBigger: more coffee." },
  { at: SAY, till: EXCEPT - .1, y: 52, size: 61, html: "You sleep better when it rains." },
  { at: EXCEPT, till: CUT, y: 52, size: 61, html: "Except for fourteen nights in June." },
];
const lines = SAYS.map((s) => { const p = document.createElement("p"); p.innerHTML = s.html; p.style.cssText = `top:${s.y}px; font-size:${s.size}px; line-height:1.12`; document.getElementById("says").append(p); return p; });

// ---------------------------------------------------------------- where: one unit is an hour of sleep, an hour of rain and eighteen days

const LONG = 20.4, HALF = [11.2, 6.6], THICK = .7;                         // the year along x, on a slab
const alongX = (day) => -LONG / 2 + day / 365 * LONG, depthZ = (rain) => 5 - rain, size = (cups) => .152 * sqrt(cups);     // the area seen is the number of coffees
const LEFT = -LONG / 2, COL = LONG / 12, ROW0 = -5.25, ROW = .335;
const PLACE = [0, 0, 21], LAMP = -38.2 * PI / 180, WAY = [sin(LAMP), 0, -cos(LAMP)];     // where it turns, a wall at z = 0, and the light, which is level
const START = -6, TURN = [[0, START], [2.7, START], [5.2, 46, "cubic-bezier(.45, 0, .6, 1)"], [STOP, -90 - LAMP * 180 / PI, "cubic-bezier(.36, 0, .62, .95)"]];
const turned = (t) => keys(t, TURN) * PI / 180;
const world = (p, a) => [PLACE[0] + p[0] * cos(a) + p[2] * sin(a), PLACE[1] + p[1], PLACE[2] - p[0] * sin(a) + p[2] * cos(a)];
const cast = (p) => { const w = world(p, turned(STOP)); return [w[0] + w[2] * tan(LAMP), w[1]]; };           // where its shadow falls on the wall
if (abs(cast([-9, 3, 1])[0] - cast([9, 3, 1])[0]) > 1e-6) throw new Error("the lamp does not look along the year");

const now = (t) => t >= CUT ? t - T : t;
// wide: how much is seen at the distance far; lens: how wide it is open; near: how much closer than that it is focused.
function camera(t) {
  const n = now(t), S = START;
  const c = keys(n, [
    [-3, { az: S, el: 90, x: -.75, y: 0, z: -4.25, wide: log(8.2), far: log(80), lens: .34, near: 0 }],
    [.4, { az: S, el: 90, x: -.75, y: 0, z: -4.15, wide: log(8.6), far: log(80), lens: .34, near: 0 }, "linear"],
    [3.1, { az: S, el: 86, x: 0, y: 0, z: -.6, wide: log(25.6), far: log(72), lens: .5, near: 0 }, "cubic-bezier(.45, 0, .45, 1)"],
    [4.8, { az: -8, el: 8, x: -1.6, y: 6.0, z: 0, wide: log(18.6), far: log(16.5), lens: .34, near: 1.5 }, "cubic-bezier(.5, 0, .35, 1)"],
    [6.5, { az: -9, el: 9, x: -2.6, y: 5.6, z: 0, wide: log(30), far: log(38), lens: .5, near: 1 }, "cubic-bezier(.45, 0, .4, 1)"],
    [9.2, { az: -14, el: 3, x: -17.7, y: 6.35, z: -21, wide: log(20.6), far: log(56), lens: .5, near: 0 }, "cubic-bezier(.42, 0, .35, 1)"],
    [CUT, { az: -11, el: 3, x: -17.7, y: 6.35, z: -21, wide: log(19.9), far: log(56), lens: .5, near: 0 }, "linear"],
  ]);
  const a = c.az * PI / 180, e = c.el * PI / 180, s = START * PI / 180;
  // While it looks from above, the point it looks at is one of the table; afterwards one of the room.
  const q = soft((n - 3.1) / 1.9), flat = world([c.x, c.y, c.z], s), room = add(PLACE, [c.x, c.y, c.z]), at = flat.map((v, i) => mix(v, room[i], q));
  const right = [cos(a), 0, -sin(a)], look = [-sin(a) * cos(e), -sin(e), -cos(a) * cos(e)], up = cross(right, look);
  // The focus leaves the body for the wall before the camera does.
  const far = exp(c.far), pull = soft((n - 6.5) / 1.0), open = c.lens + 1.0 * pull * (1 - soft((n - 8.1) / 1.0));
  return { at, right, look, up, wide: exp(c.wide), far, lens: open, sharp: mix(far - c.near, far - at[2] / look[2], pull) };
}

// ---------------------------------------------------------------- the card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("no float pictures"); gl.getExtension("EXT_float_blend"); gl.getExtension("OES_texture_float_linear");
const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
function program(vs, fs) {
  const p = gl.createProgram(); for (const [k, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  ["p", "n", "m", "a", "b"].forEach((name, i) => gl.bindAttribLocation(p, i, name)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); at[u.name.replace("[0]", "")] = [gl.getUniformLocation(p, u.name), u.type, u.size]; }
  return (set) => { gl.useProgram(p); let unitNo = 0; for (const k in at) { const [l, type, n] = at[k], v = set[k]; if (v === undefined) throw new Error("not given: " + k);
    if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unitNo); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unitNo++); } else if (type === gl.FLOAT) gl.uniform1f(l, v); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(l, v); else if (type === gl.FLOAT_VEC3) gl.uniform3fv(l, v); else if (type === gl.FLOAT_VEC4) gl.uniform4fv(l, v); else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(l, false, v); } };
}
function picture(w, h, inner, format, type, filter, wrap = gl.CLAMP_TO_EDGE) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, null); for (const [k, v] of [["MIN_FILTER", filter], ["MAG_FILTER", filter], ["WRAP_S", wrap], ["WRAP_T", wrap]]) gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], v); return t; }
function target(w, h, colour, deep) {
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const o = { f, w, h };
  if (colour) { o.t = picture(w, h, colour, gl.RGBA, colour === gl.RGBA8 ? gl.UNSIGNED_BYTE : gl.HALF_FLOAT, gl.LINEAR); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0); }
  if (deep) { o.d = picture(w, h, gl.DEPTH_COMPONENT32F, gl.DEPTH_COMPONENT, gl.FLOAT, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.d, 0); }
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("a picture the card cannot hold"); return o;
}
const into = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.f : null); gl.viewport(0, 0, o ? o.w : W, o ? o.h : H); };

// Solids: places p, normals n, and m, which says where on the thing a point is.
function mesh({ P, N, M, T }, rows) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  [[P, 3], [N, 3], [M, 2]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
  let count = 0;
  if (rows) { count = rows.length / 8; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows), gl.STATIC_DRAW); for (const i of [3, 4]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 3) * 16); gl.vertexAttribDivisor(i, 1); } }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW);
  return () => { gl.bindVertexArray(vao); if (!rows) { gl.vertexAttrib4f(3, 0, 0, 0, 0); gl.vertexAttrib4f(4, 0, 0, 0, 0); } count ? gl.drawElementsInstanced(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0, count) : gl.drawElements(gl.TRIANGLES, T.length, gl.UNSIGNED_INT, 0); };
}
function grid(U, V, f) { const o = { P: [], N: [], M: [], T: [] }; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const [p, n, m] = f(i / U, j / V); o.P.push(...p); o.N.push(...n); o.M.push(...m); if (i < U && j < V) { const a = j * (U + 1) + i; o.T.push(a, a + 1, a + U + 1, a + 1, a + U + 2, a + U + 1); } } return o; }
const join = (...all) => { const o = { P: [], N: [], M: [], T: [] }; for (const s of all) { const k = o.P.length / 3; for (const c of "PNM") for (const v of s[c]) o[c].push(v); for (const v of s.T) o.T.push(v + k); } return o; };
const ball = (u, v) => grid(u, v, (a, b) => { const n = [sin(b * PI) * cos(a * TAU), cos(b * PI), sin(b * PI) * sin(a * TAU)]; return [n, n, [a, b]]; });
const rod = (from, to, r, k = 10) => { const w = unit(add(to, from, -1)), x = unit(cross(w, abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), y = cross(w, x), side = grid(k, 1, (a, b) => { const n = add(x.map((v) => v * cos(a * TAU)), y, sin(a * TAU)); return [add(b ? to : from, n, r), n, [a, b]]; }), cap = grid(k, 1, (a, b) => [add(to, add(x.map((v) => v * cos(a * TAU)), y, sin(a * TAU)), r * b), w, [a, b]]); return join(side, cap); };
// A block with softly broken edges: every point lies one radius off a smaller block.
function block(half, r) {
  const cut = (h) => [-h, -h + r * .3, -h + r * .65, -h + r, h - r, h - r * .65, h - r * .3, h], all = [];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, B = cut(half[b]), C = cut(half[c]);
    all.push(grid(7, 7, (i, j) => { const q = [0, 0, 0]; q[a] = s * half[a]; q[b] = B[round(i * 7)]; q[c] = C[round(j * 7)]; const inner = q.map((v, k) => clamp(v, -half[k] + r, half[k] - r)), n = unit(add(q, inner, -1)); return [add(inner, n, r), n, [0, 0]]; })); }
  return join(...all);
}
// Wire along a soft curve through points.
function curve(points, n = 14) { const out = []; for (let i = 0; i < points.length - 1; i++) { const [a, b, c, d] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(points.length - 1, i + 2)]]; for (let k = 0; k < n; k++) { const t = k / n, f = (x, y, z, w) => .5 * (2 * y + (z - x) * t + (2 * x - 5 * y + 4 * z - w) * t * t + (3 * y - x - 3 * z + w) * t * t * t); out.push(a.map((_, q) => f(a[q], b[q], c[q], d[q]))); } } out.push(points[points.length - 1]); return out; }
function wire(way, r, from, to) { const L = way.length - 1; let old = [1, 0, 0]; const frames = way.map((p, i) => { const w = unit(add(way[min(L, i + 1)], way[max(0, i - 1)], -1)); const x = unit(add(old, w, -dot(old, w))); old = x; return [p, x, cross(w, x)]; }); return grid(8, L, (a, b) => { const [p, x, y] = frames[round(b * L)], n = add(x.map((v) => v * cos(a * TAU)), y, sin(a * TAU)); return [add(p, n, r), n, [a, mix(from, to, b)]]; }); }

// "Marta", bent from one wire by somebody who was not a machine. x to the right, y up, one is the height of an a.
const NAME = [
  [[.0, .05], [.12, .9], [.32, 2.0], [.40, 2.12], [.50, 1.95], [.72, 1.0], [.86, .62], [1.0, 1.0], [1.24, 1.92], [1.36, 2.12], [1.45, 1.95], [1.56, 1.0], [1.68, .16], [1.86, -.02], [2.08, .16],
    [2.42, .72], [2.72, .98], [2.52, 1.04], [2.24, .78], [2.16, .36], [2.32, .02], [2.58, .12], [2.78, .60], [2.84, .98], [2.82, .5], [2.90, .06], [3.08, .06], [3.28, .5], [3.42, .98], [3.50, 1.12], [3.58, .92], [3.84, .90], [3.86, .72], [3.80, .3], [3.92, .0], [4.12, .08], [4.36, .7], [4.56, 1.72], [4.62, 1.9],
    [4.56, 1.5], [4.46, .5], [4.56, .04], [4.76, .04], [5.0, .4], [5.32, .84], [5.62, .98], [5.42, 1.04], [5.14, .78], [5.06, .36], [5.22, .02], [5.48, .12], [5.68, .60], [5.74, .98], [5.72, .5], [5.82, .05], [6.02, .05], [6.3, .34]],
  [[4.16, 1.30], [4.52, 1.38], [4.98, 1.44]],
];
const WIDE = 1.22, FOOT = 10.7, MID = alongX((HERE[0] + HERE[1]) / 2);
const onWire = ([x, y]) => [MID, FOOT + y * WIDE * 1.0, depthZ(-.75 + x * WIDE)];

const beads = YEAR.flatMap((r) => [alongX(r.day + .5), r.slept, depthZ(r.rain), size(r.coffees), come(r.day), ODD.includes(r.day) ? reds(ODD.indexOf(r.day)) : 99, r.rain / 10, r.day]);
const quads = YEAR.flatMap((r) => [LEFT + COL * (r.month + .5), ROW0 + ROW * (r.date - 1), alongX(r.day + .5), depthZ(r.rain), come(r.day), ODD.includes(r.day) ? 1 : 0, 0, r.day]);
const BALL = mesh(ball(36, 20), beads), DISC = mesh(ball(24, 14), beads), HEAD = mesh(ball(12, 8), beads), HOLE = mesh(grid(16, 1, (a, b) => [[cos(a * TAU) * b, 0, sin(a * TAU) * b], [0, 1, 0], [a, b]]), beads), PIN = mesh(grid(8, 1, (a, b) => [[cos(a * TAU), b, sin(a * TAU)], [cos(a * TAU), 0, sin(a * TAU)], [a, b]]), beads);
const SLAB = mesh(block([HALF[0], THICK / 2, HALF[1]], .07)), FACE = mesh(grid(1, 1, (a, b) => [[a - .5, 0, b - .5], [0, 1, 0], [a, b]]), quads);
const POST = [LEFT - .35, depthZ(-.75)], TICKS = [2, 4, 6, 8, 10];
const STEEL = mesh(join(rod([POST[0], 0, POST[1]], [POST[0], 10.4, POST[1]], .045), ...TICKS.map((h) => rod([POST[0], h, POST[1]], [POST[0], h, POST[1] + .42], .035)), rod([0, -30, 0], [0, -.6, 0], .2, 24)));
const holder = onWire([0, 0]);
const HOLD = mesh(rod([holder[0], 0, holder[2]], [holder[0], FOOT + .1, holder[2]], .05));
const WIRE = mesh(join(wire(curve(NAME[0]).map(onWire), .125, 0, .9), wire(curve(NAME[1]).map(onWire), .125, .92, 1)));
// The room: a wall that runs into the floor in a wide bend.
const FLOOR = -15, BEND = 7;
const ROOM = mesh(grid(1, 26, (a, b) => { const i = round(b * 26), x = (a - .5) * 260; if (i === 0) return [[x, 60, 0], [0, 0, 1], [0, 0]]; if (i === 26) return [[x, FLOOR, 140], [0, 1, 0], [0, 0]]; const w = (i - 1) / 24 * PI / 2; return [[x, FLOOR + BEND - BEND * sin(w), BEND - BEND * cos(w)], [0, sin(w), cos(w)], [0, 0]]; }));

// ---------------------------------------------------------------- the lettering

const INK = "#1c2038", face = (n, w = 400) => `${w} ${n}px "Gill Sans"`;
function sheet(w, h, draw, one) { const c = new OffscreenCanvas(w, h), g = c.getContext("2d"); draw(g); const t = picture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, one ? gl.R8 : gl.RGBA8, one ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; }
const DOTS = 170, AT = [.38, .84, 1.30, 1.57], one = (v) => v.toFixed(1);           // dots a unit; where a row's four figures end
const CELL = [512, 92], IN_ROW = 8;
// Every row is a small picture of its own, so that it can leave.
const ROWS = sheet(4096, 46 * CELL[1], (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 4096, 46 * CELL[1]); g.fillStyle = "#fff"; g.textAlign = "right"; g.textBaseline = "alphabetic"; const k = CELL[0] / COL;
  YEAR.forEach((r, i) => { const x = i % IN_ROW * CELL[0], y = floor(i / IN_ROW) * CELL[1] + 68; g.font = face(.245 * k, 600); g.fillText(r.date, x + AT[0] * k, y); g.font = face(.245 * k); g.fillText(one(r.slept), x + AT[1] * k, y); g.fillText(one(r.rain), x + AT[2] * k, y); g.fillText(r.coffees, x + AT[3] * k, y); }); }, true);
// Top of the slab: months and heads. Below it on the same sheet, the four edges.
const TOP = [HALF[0] * 2 * DOTS, HALF[1] * 2 * DOTS], EDGE = 170;
const PRINT = sheet(4096, 3072, (g) => {
  g.fillStyle = INK; g.textBaseline = "alphabetic"; const X = (x) => (x + HALF[0]) * DOTS, Z = (z) => (z + HALF[1]) * DOTS;
  MONTHS.forEach((m, i) => { const x = LEFT + COL * i; g.textAlign = "left"; g.font = face(.34 * DOTS, 600); g.fillText(m, X(x + .13), Z(-5.98)); g.globalAlpha = .75; g.font = face(.165 * DOTS); g.textAlign = "right"; ["slept", "rain", "cups"].forEach((w, k) => g.fillText(w, X(x + AT[k + 1] + (k == 2 ? .06 : 0)), Z(-5.64))); g.globalAlpha = 1; g.fillRect(X(x + .13), Z(-5.56), COL * DOTS - .24 * DOTS, 2); });
  const strip = (k, w, f) => { g.save(); g.translate(0, TOP[1] + 30 + k * (EDGE + 20)); f(w * DOTS); g.restore(); };
  const upright = .66 * EDGE;
  let d = 0; const starts = DAYS.map((n) => { const s = d; d += n; return s; });
  g.textAlign = "left"; g.font = face(.5 * EDGE);
  strip(0, 0, () => MONTHS.forEach((m, i) => { const x = X(alongX(starts[i])); g.fillRect(x - 2, 0, 4, EDGE * .3); g.fillText(m, x + 16, upright); }));
  g.textAlign = "center";
  strip(2, 13.2, () => [0, 2, 4, 6, 8, 10].forEach((h) => g.fillText(h, (HALF[1] - depthZ(h)) * DOTS, upright)));
  strip(3, 13.2, () => [0, 2, 4, 6, 8, 10].forEach((h) => g.fillText(h, (HALF[1] + depthZ(h)) * DOTS, upright)));
});
// On the wall, exactly where the shadows of the ticks and of the slab will fall.
const WALL = [-28, -5, -6, 14], PER = 170;
const CHART = sheet((WALL[2] - WALL[0]) * PER, (WALL[3] - WALL[1]) * PER, (g) => {
  const X = (x) => (x - WALL[0]) * PER, Y = (y) => (WALL[3] - y) * PER; g.fillStyle = INK; g.font = face(.86 * PER);
  const [x0] = cast([POST[0], 0, POST[1] + .42]); g.textAlign = "right"; g.textBaseline = "alphabetic"; for (const h of TICKS) g.fillText(h, X(x0 - .18), Y(h - .2)); g.save(); g.translate(X(x0 - 1.5), Y(6)); g.rotate(-PI / 2); g.textAlign = "center"; g.fillText("hours of sleep", 0, 0); g.restore();
  g.textAlign = "center"; for (const r of [0, 2, 4, 6, 8, 10]) { const [x] = cast([0, 0, depthZ(r)]); g.fillRect(X(x) - 2, Y(-THICK - .12), 5, .24 * PER); g.fillText(r, X(x), Y(-THICK - 1.05)); }
  g.textAlign = "left"; g.fillText("hours of rain", X(cast([0, 0, depthZ(0)])[0] - .15), Y(-THICK - 2.1)); g.textAlign = "right"; g.fillText(`r = ${ALL.r.toFixed(2)}`, X(cast([0, 0, depthZ(10)])[0] + .25), Y(-THICK - 2.1));
});
const TOOTH = (() => { const n = 512, rnd = dice(9), d = new Uint8Array(n * n * 4), f = new Float32Array(n * n); for (const [s, a] of [[8, .5], [24, .5], [64, .6], [170, .7]]) { const g = new Float32Array(s * s).map(() => rnd()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * s, v = y / n * s, i = floor(u), j = floor(v), p = soft(u - i), q = soft(v - j), k = (a, b) => g[(b % s) * s + a % s]; f[y * n + x] += a * mix(mix(k(i, j), k(i + 1, j), p), mix(k(i, j + 1), k(i + 1, j + 1), p), q); } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const h = (a, b) => f[((b + n) % n) * n + (a + n) % n], o = (y * n + x) * 4; d[o] = 128 + 300 * (h(x + 1, y) - h(x - 1, y)); d[o + 1] = 128 + 300 * (h(x, y + 1) - h(x, y - 1)); d[o + 2] = 110 * h(x, y); d[o + 3] = 255; }
  const t = picture(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; })();

// ---------------------------------------------------------------- the shaders

// One vertex shader moves everything: what a thing is, is a number.
// kind: 0 beads, 1 pins, 1.25 their heads, 2 the slab, 3 the rows, 4 the room, 5 the name in wire, 6 steel, 7 holes
const MOVE = `
    in vec3 p, n; in vec2 m; in vec4 a, b; uniform mat4 view; uniform vec4 turn; uniform float now, kind;
    out vec3 at, facing, own; out vec2 where; flat out vec4 who; flat out vec4 what; flat out vec3 pin;
    float any1(float d, float k){ return fract(sin(d * 12.9898 + k * 78.233) * 43758.5453); }
    float up(float t){ t = clamp(t / ${UP}, 0., 1.); return 1. - exp(-6.5 * t) * cos(7.5 * t) * (1. - t) ; }
    vec3 place(vec3 q){ return vec3(q.x * turn.x + q.z * turn.y, q.y, -q.x * turn.y + q.z * turn.x) + vec3(${PLACE.map((v) => v.toFixed(3))}); }
    vec3 spin(vec3 q){ return vec3(q.x * turn.x + q.z * turn.y, q.y, -q.x * turn.y + q.z * turn.x); }
    void main(){
      vec3 q = p; where = m; who = a; what = b; own = p; vec3 dir = n;
      pin = vec3(0., 1., 0.);
      if (kind < 1.5 || kind == 7.) {
        // No two are quite alike. What leans is the pin, from its foot: the bead sits exactly where its numbers put it.
        float born = smoothstep(.16, .42, now - b.x), y = a.y * up(now - b.x - ${RISE}), r = a.w * born * (.96 + .08 * any1(b.w, 3.));
        vec3 lean = vec3(any1(b.w, 1.) - .5, 0., any1(b.w, 2.) - .5) * .085, foot = vec3(a.x, 0., a.z) - lean * a.y, axis = normalize(lean + vec3(0., 1., 0.)), mid = foot + (lean + vec3(0., 1., 0.)) * max(y, r * .9); pin = spin(axis);
        if (kind == 0.) q = mid + (p * vec3(1., .94, 1.) + axis * 0.) * r;
        else if (kind == 1.) q = foot + vec3(p.x, 0., p.z) * .0165 * step(.001, born) + axis * p.y * (y + r + .10) * born;
        else if (kind == 7.) q = foot + vec3(0., .012, 0.) + p * .062 * born;
        else q = mid + axis * (r + .085 * born) + p * .052 * born;
      } else if (kind > 2.5 && kind < 3.5) {
        float go = clamp((now - b.x) / .42, 0., 1.); go = go * go * (3. - 2. * go);
        vec2 c = mix(a.xy, a.zw, go); q = vec3(c.x + p.x * ${COL.toFixed(4)} * mix(1., .05, go), .015, c.y + p.z * ${(COL * CELL[1] / CELL[0]).toFixed(4)} * mix(1., .5, go)); who.x = go;
      }
      if (kind == 2.) q.y -= ${(THICK / 2).toFixed(3)};
      at = q; if (kind != 4.) { q = place(q); dir = spin(dir); }
      if (kind != 4.) at = q; facing = dir; gl_Position = view * vec4(q, 1.);
    }`;
const shadow = program(MOVE, `${TINT}
    in vec3 at, facing, own; in vec2 where; flat in vec4 who, what; flat in vec3 pin; uniform float now, kind, inked; uniform vec3 way; out vec4 c;
    // What a thing leaves of the light. Glass keeps a ring at its rim and gathers the rest in the middle, a little above and to one side.
    void main(){ if (kind == 5. && where.y > inked) discard; vec3 t = vec3(.0);
      if (kind == 0.) { vec3 N = normalize(facing); float z = -dot(N, way); if (z <= 0.) discard; float red = redness(what, now), rim = sqrt(max(0., 1. - z * z));
        vec3 g = through(what.z, red); vec2 u = vec2(dot(N, normalize(cross(way, vec3(0., 1., 0.)))), N.y); float d = length(u - vec2(.12, -.10));
        t = pow(g, vec3(.45 + .55 * z)) * mix(.94, mix(.62, .46, max(what.z, red)), smoothstep(.70, .97, rim)); t += (g * 1.7 + .30) * exp(-d * d * 20.) + g * .22 * smoothstep(.1, 0., abs(rim - .55)); }
      if (kind == 1.) t = vec3(.74);
      if (kind == 5.) { float z = -dot(normalize(facing), way); if (z <= 0.) discard; t = vec3(.95, .006, .006) * mix(.86, 1.05, smoothstep(.3, .95, z)); }
      c = vec4(t, 1.); }`);
const look = program(MOVE, `${TINT}
    in vec3 at, facing, own; in vec2 where; flat in vec4 who, what; flat in vec3 pin; uniform vec4 turn; uniform float now, kind, inked, chart, redrows, rush; uniform vec3 way, eye, sideways;
    uniform sampler2D sunDepth, sunTint, domeDepth, print, rows, wall, tooth; uniform mat4 sun, dome; uniform vec3 domeWay; out vec4 c;
    const vec3 SUN = vec3(1.50, 1.36, 1.08), SKY = vec3(.235, .235, .40), WALL = vec3(.95, .83, .34), SLAB = vec3(.80, .79, .87);
    float open_(vec3 q){ vec4 s = dome * vec4(q, 1.); vec3 u = s.xyz * .5 + .5; if (any(lessThan(u.xy, vec2(0.))) || any(greaterThan(u.xy, vec2(1.)))) return 1.; return texture(domeDepth, u.xy).r < u.z - .0012 ? 0. : 1.; }
    float lit(vec3 q){ vec4 s = sun * vec4(q, 1.); vec3 u = s.xyz * .5 + .5; if (any(lessThan(u.xy, vec2(0.))) || any(greaterThan(u.xy, vec2(1.)))) return 1.; return texture(sunDepth, u.xy).r < u.z - .0012 ? 0. : 1.; }
    vec3 tint(vec3 q){ vec4 s = sun * vec4(q, 1.); vec3 u = s.xyz * .5 + .5; if (any(lessThan(u.xy, vec2(0.))) || any(greaterThan(u.xy, vec2(1.)))) return vec3(1.); return texture(sunTint, u.xy).rgb; }
    // What a shiny thing sees: the yellow wall, a dim room, and the window the light comes from.
    vec3 around(vec3 d){
      vec3 back = mix(vec3(.20, .20, .27), vec3(.50, .50, .62), smoothstep(-.3, .9, d.y)), w = WALL * mix(.35, 1.05, smoothstep(-.5, .1, d.y));
      vec3 e = mix(back, w, smoothstep(.12, -.25, d.z)); float f = -dot(d, way);
      if (f > 0.) { vec2 u = vec2(dot(d, sideways), d.y) / f; vec2 s = smoothstep(vec2(.36, .62), vec2(.31, .57), abs(u - vec2(0., .22))); float bars = smoothstep(.022, .045, abs(u.x)) * smoothstep(.022, .045, abs(u.y - .22)); e += vec3(5.2, 5.2, 5.4) * s.x * s.y * bars; }
      return e; }
    float beam(vec3 q){ float u = q.x + q.z * ${tan(LAMP).toFixed(4)} - (${(PLACE[2] * tan(LAMP)).toFixed(2)}); return (1. - .36 * smoothstep(3., 22., abs(u + 2.5))) * (1. - .30 * smoothstep(3., 17., abs(q.y - 6.5))); }
    vec3 plaster(vec3 q, out vec2 slope){ vec2 u = q.xy + vec2(0., q.z); vec3 a = texture(tooth, u * .16).rgb, b = texture(tooth, mat2(.94, .34, -.34, .94) * u * vec2(.031, .072)).rgb, d = texture(tooth, u * .0093).rgb;
      slope = (a.xy - .5) * .16 + (b.xy - .5) * .34 + (d.xy - .5) * .22; return WALL * (.93 + .06 * b.z + .06 * d.z); }
    // What is seen along a line that has left a bead: the board, the wall, the room behind us.
    vec3 spun(vec3 q){ return vec3(q.x * turn.x + q.z * turn.y, q.y, -q.x * turn.y + q.z * turn.x); }
    vec3 beyond(vec3 q, vec3 d){
      if (d.y < -.02) { float s = -q.y / d.y; vec3 h = q + d * s - vec3(${PLACE.map((v) => v.toFixed(1))}); vec2 o = vec2(h.x * turn.x - h.z * turn.y, h.x * turn.y + h.z * turn.x); if (all(lessThan(abs(o), vec2(float(${HALF[0]}), float(${HALF[1]}))))) return SLAB * vec3(.98, .98, 1.4); }
      if (d.z < -.02) { vec3 h = q + d * (q.z / -d.z); float f = smoothstep(-8., -15., h.y); return WALL * mix(SUN * .86 * beam(h) + vec3(.38, .34, .42), vec3(1.35), f) * smoothstep(90., 20., abs(h.x)); }
      return around(d); }
    void main(){
      if (kind == 5. && where.y > inked) discard;
      vec3 N = normalize(facing), V = normalize(eye - at), L = -way; vec3 col; float a = 1.;
      if (kind == 4.) {
        vec2 e; vec3 al = plaster(at, e); N = normalize(N + vec3(e, 0.));
        // Coloured light on a yellow wall is told as if the wall were nearly white there, or blue glass would throw green.
        vec3 stain = min(tint(at), vec3(1.9)); float most = max(stain.r, max(stain.g, stain.b)), dye = most > .001 ? 1. - min(stain.r, min(stain.g, stain.b)) / most : 0.; vec3 dyed = mix(al, vec3(.95), dye * .85);
        vec3 s = max(dot(N, L), 0.) * SUN * stain * beam(at) * dyed / al;
        vec3 sky = mix(vec3(.31, .265, .325) * mix(1., .22, dye), vec3(1.42, 1.37, 1.30), max(N.y, 0.) * smoothstep(-8., -14., at.y)) * mix(.62, 1., open_(at + N * .05));
        vec2 u = (at.xy - vec2(${WALL[0].toFixed(1)}, ${WALL[1].toFixed(1)})) / vec2(${(WALL[2] - WALL[0]).toFixed(1)}, ${(WALL[3] - WALL[1]).toFixed(1)}); u.y = 1. - u.y;
        if (at.z < .01 && all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) al = mix(al, vec3(.012, .014, .04), texture(wall, u).a * chart);
        col = al * (s + sky);
      } else if (kind == 0.) {
        // Clear glass: the line of sight is bent on its way in and on its way out, and passes the hole with the pin.
        float red = redness(what, now), s = lit(at + N * .03), o = open_(at + N * .04); vec3 g = through(what.z, red), e = refract(-V, N, 1. / 1.5); float t = -2. * dot(N, e); vec3 X = N + e * t, f = refract(e, -X, 1.5); if (dot(f, f) < .5) f = reflect(e, -X);
        vec3 stain = pow(g * vec3(.98), vec3(.25 + t * mix(.5, 1.05, max(what.z, red))));
        col = beyond(at, f) * stain;
        vec3 a0 = N - pin * dot(N, pin), e0 = e - pin * dot(e, pin); float near = length(a0 - e0 * dot(a0, e0) / max(dot(e0, e0), 1e-4));
        col = mix(col, stain * vec3(1.05, 1.05, 1.12), .55 * smoothstep(.20, .15, near)); col = mix(col, vec3(.16, .16, .22), .85 * smoothstep(.085, .055, near));
        col *= mix(.8, 1., o) * mix(.88, 1., s);
        // The light of the window comes together on the far side; and a breath of milk, or a clear bead on a bright wall would not be seen.
        float hot = pow(max(dot(X, way), 0.), 9.) * 1.5 + pow(max(dot(N, way), 0.), 5.) * 1.1; col += pow(g, vec3(.7)) * SUN * s * hot * .8;
        vec3 milk = mix(vec3(.96, .97, 1.), g, max(red, smoothstep(0., .5, what.z))) * (SUN * s * max(dot(N, L), 0.) + SKY * mix(1.5, 2.6, max(V.y, 0.)) * (.8 + .5 * N.y) * mix(.6, 1., o)); col = mix(col, milk, mix(.17, .10, max(red, what.z)));
        float rim = .045 + .95 * pow(1. - max(dot(N, V), 0.), 5.); col = mix(col, around(reflect(-V, N)) * mix(.5, 1., s), min(rim, .8));
        col *= mix(.35, 1., smoothstep(.13, .19, length(cross(N, pin))));
      } else if (kind == 1.25) { col = min(around(reflect(-V, N)), vec3(1.5)) * vec3(.86, .86, .90);
      } else if (kind == 7.) { col = vec3(.05, .045, .08); a = .85;
      } else if (kind == 1. || kind == 6.) {
        // Polished steel: across it runs a dark and a light line, along it nothing changes, so a hair-thin pin stays a clean line.
        float x = dot(N, normalize(cross(V, vec3(0., 1., 0.)))); vec3 wire = mix(vec3(.17, .17, .22), vec3(.80, .80, .84), smoothstep(-.1, .55, x)) + .5 * exp(-pow((x + .45) * 7., 2.)); col = wire * .82;
      } else if (kind == 5.) {
        float s = lit(at + N * .04); col = RED * (SUN * s * max(dot(N, L), 0.) * 1.05 + SKY * (.8 + .5 * N.y)); col = mix(col, around(reflect(-V, N)), .05 + .5 * pow(1. - max(dot(N, V), 0.), 5.));
      } else if (kind == 3.) {
        vec2 i = vec2(mod(who.x * 0. + what.w, ${IN_ROW}.), floor(what.w / ${IN_ROW}.)); vec2 u = (i + where) * vec2(${CELL[0]}., ${CELL[1]}.) / vec2(4096., ${46 * CELL[1]}.);
        a = texture(rows, u).r * (1. - smoothstep(.55, 1., who.x)) * (1. - .55 * rush); col = mix(vec3(.012, .014, .04), RED * .95, what.y * redrows) * 1.0;
      } else {
        vec3 o = own; vec3 al = SLAB; float s = lit(at + N * .06); vec3 g = texture(tooth, vec2(o.x * .035, o.z * .55 + o.y * .8)).rgb, g2 = texture(tooth, o.xz * .31).rgb, g3 = texture(tooth, o.xz * .05 + .3).rgb; vec4 t = vec4(0.); vec2 sz = vec2(4096., 3072.);
        if (o.y > ${(THICK / 2 - .02).toFixed(3)}) t = texture(print, (o.xz + vec2(float(${HALF[0]}), ${HALF[1]})) * ${DOTS}. / sz);
        else { float e = -1., x; vec3 w = abs(o) - vec3(float(${HALF[0]}), .35, ${HALF[1]});
          if (w.z > -.03) { e = o.z > 0. ? 0. : 1.; x = o.z > 0. ? o.x + float(${HALF[0]}) : float(${HALF[0]}) - o.x; } else if (w.x > -.03) { e = o.x > 0. ? 2. : 3.; x = o.x > 0. ? ${HALF[1]} - o.z : o.z + ${HALF[1]}; }
          if (e >= 0.) t = texture(print, (vec2(x * ${DOTS}., ${(TOP[1] + 30).toFixed(1)} + e * ${EDGE + 20}. + (.5 - o.y) * ${EDGE}.)) / sz); }
        // Paint on wood, laid along the year with a brush; at the edges hands have worn it through.
        vec3 far = vec3(float(${HALF[0]}), .35, float(${HALF[1]})) - abs(o); float edge = min(max(far.x, far.y), min(max(far.y, far.z), max(far.x, far.z))); float worn = smoothstep(.085, .02, edge + (g2.z - .35) * .16);
        al *= .90 + .20 * g.z + .06 * g3.z; al = mix(al, vec3(.72, .52, .33) * (.7 + .5 * g.z), worn * .8); al = mix(al, vec3(.012, .014, .04), t.a * (.93 + .07 * g2.z)); N = normalize(N + spun(vec3((g2.x - .5) * .10, 0., (g.y - .5) * .34)));
        col = al * (SUN * max(dot(N, L), 0.) * s * .8 + vec3(.37, .37, .60) * (.90 + 1.25 * max(N.y, 0.)) * mix(.34, 1., open_(at + N * .05)));
      }
      c = vec4(col * a, a);
    }`);
const FULL = `out vec2 at; void main(){ vec2 v = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = v; gl_Position = vec4(v * 2. - 1., 0., 1.); }`;
const pour = program(FULL, `in vec2 at; uniform sampler2D seen; uniform float part; out vec4 c; void main(){ c = vec4(texture(seen, at).rgb * part, 1.); }`);
const develop = program(FULL, `in vec2 at; uniform sampler2D seen; uniform float seed, open; out vec4 c;
    float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031 + seed * .0137); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 tone(vec3 x){ x *= open; vec3 y = x * .86; return y / pow(1. + pow(y / 1.02, vec3(4.)), vec3(.25)); }
    void main(){ vec3 s = texture(seen, at).rgb, g = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt(float(i) + .5) * .0042; g += max(texture(seen, at + r * vec2(cos(a), sin(a))).rgb - .9, 0.); } s += g / 12. * vec3(.30, .26, .20);
      vec2 q = at - .5; s *= 1. - .22 * dot(q, q); s = tone(s); float l = dot(s, vec3(.3, .6, .1)); s = mix(vec3(l), s, 1.03); s = s * .988 + .006; s = pow(s, vec3(1. / 2.2));
      vec2 px = at * vec2(${W}., ${H}.); float n = h(floor(px)) + h(floor(px / 1.7) + 91.) - 1.; c = vec4(s + n * .016 * (1. - .5 * l), 1.); }`);

// ---------------------------------------------------------------- one frame: many plain pictures, each from another point of the lens, the window, the sky and the shutter

const SUN = target(3072, 2048, gl.RGBA16F, true), DOME = target(1024, 1024, null, true), SCENE = target(W, H, gl.RGBA16F, true), SUM = target(W, H, gl.RGBA16F, false);
// Looking along `look` at `at`: a box when far is 0, else a lens.
function eyeOf({ at, right, up, look: l }, w, h, near, far, from) {
  const p = from || at, m = new Float32Array(16), t = (v) => -dot(v, p), put = (r, v, k, o = 0) => { m[r] = v[0] * k; m[r + 4] = v[1] * k; m[r + 8] = v[2] * k; m[r + 12] = t(v) * k + o; };
  if (!from) { put(0, right, 1 / w); put(1, up, 1 / h); put(2, l, 1 / (far - near) * 2, -(far + near) / (far - near)); m[15] = 1; }
  else { put(0, right, 1 / w); put(1, up, 1 / h); const A = (far + near) / (far - near), B = -2 * far * near / (far - near); put(2, l, A, B); put(3, l, 1); }
  return m;
}
const near2 = (i, b) => { let f = 1, r = 0; for (; i > 0; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const onDisc = (u, v) => { const r = sqrt(u), a = v * TAU; return [r * cos(a), r * sin(a)]; };
function take(t, LOOKS) {
  const n0 = now(t);
  into(SUM); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
  for (let i = 0; i < LOOKS; i++) {
    const s = t + (i + .5) / LOOKS * mix(.55, 1., max(soft((3.4 - n0) / .6), soft((n0 - 5) / 2))) / stage.fps, n = now(s), a = turned(n), cam = camera(s), turn = [cos(a), sin(a), 0, 0];
    const J = (b) => near2(i + 1, b), [lx, ly] = onDisc(J(2), J(3)), [ax, ay] = [J(5) - .5, J(7) - .5], [wx, wy] = onDisc(J(11), J(13)), [ox, oz] = onDisc(J(3) * .92, (i * .618034 + .3) % 1);
    const inked = clamp((n - WRITE) / BENT), chart = soft((n - STOP + .15) / .7) * (t < CUT ? 1 : 0), redrows = t >= CUT ? 1 - soft((t - (T - 1.0)) / .55) : 0;
    const shared = { turn, now: n, inked, way: WAY };
    // the lamp
    const askew = abs(sin(a - turned(STOP))), width = mix(.0017, .015, soft(askew / .42)), way = unit(add(add(WAY, [cos(LAMP), 0, sin(LAMP)], wx * width), [0, 1, 0], wy * width)), sr = unit(cross(way, [0, 1, 0])), su = cross(sr, way);
    const sun = eyeOf({ at: add(PLACE, [0, 6.3, 0]), right: sr, up: su, look: way }, 1 + 11.6 * askew + 6.9 * sqrt(1 - askew * askew), 8.4, -20, 60);
    const parts = (use, extra) => { const go = (kind, f) => { use({ ...shared, ...extra, kind }); f(); }; return go; };
    into(SUN); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    const cast1 = parts(shadow, { view: sun }), all = (go, B) => { go(0, B); go(1, PIN); go(1.25, HEAD); go(2, SLAB); if (n > 2) go(6, STEEL); if (inked > 0) { go(6, HOLD); go(5, WIRE); } };
    gl.colorMask(false, false, false, false); all(cast1, DISC); gl.colorMask(true, true, true, true); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); all(cast1, DISC); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    // the sky, from one point of it
    const dw = unit([-ox * .95, -sqrt(max(.05, 1 - ox * ox - oz * oz)), -abs(oz) * .7 - .12]), dr = unit(cross(dw, [0, 0, -1])), du = cross(dr, dw), dome = eyeOf({ at: add(PLACE, [0, 4, 0]), right: dr, up: du, look: dw }, 15.5, 15.5, -40, 50);
    into(DOME); gl.clear(gl.DEPTH_BUFFER_BIT); all(parts(shadow, { view: dome }), DISC); gl.disable(gl.POLYGON_OFFSET_FILL);
    // the eye
    const LENS = cam.lens, w = cam.wide / 2, eye = add(add(add(cam.at, cam.look, -cam.far), cam.right, lx * LENS), cam.up, ly * LENS), z0 = 6, z1 = 260, m = eyeOf(cam, w / cam.far, w / cam.far, z0, z1, eye);
    for (let k = 0; k < 4; k++) { m[k * 4] += m[k * 4 + 3] * (lx * LENS / w * cam.far / cam.sharp + ax * 2 / W * 1.15); m[k * 4 + 1] += m[k * 4 + 3] * (ly * LENS / w * cam.far / cam.sharp + ay * 2 / H * 1.15); }
    into(SCENE); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const go = parts(look, { view: m, sun, dome, domeWay: dw, eye, sideways: [cos(LAMP), 0, sin(LAMP)], sunDepth: SUN.d, sunTint: SUN.t, domeDepth: DOME.d, print: PRINT, rows: ROWS, wall: CHART, tooth: TOOTH, chart, redrows, rush: soft((n - .6) / .4) * soft((2.7 - n) / .5) * .6 });
    gl.clearColor(0, 0, 0, 1); all(go, BALL); go(4, ROOM);
    { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); go(7, HOLE); if (n < 3.6) go(3, FACE); gl.depthMask(true); gl.disable(gl.BLEND); }
    into(SUM); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); pour({ seen: SCENE.t, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    if (i % 8 === 7) gl.finish();
  }
  into(null); gl.disable(gl.DEPTH_TEST); develop({ seen: SUM.t, seed: floor(t * stage.fps + .01) % 97, open: 1 }); gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const dot1 = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot1); if (dot1[0] + dot1[1] + dot1[2] < 6) throw new Error("a black frame");
}

stage.draw((t) => {
  const n = now(t);
  SAYS.forEach((s, i) => { lines[i].style.opacity = n >= s.at - 1e-4 && n < s.till - 1e-4 ? 1 : 0; });
  take(t, n > 6.4 && n < 8.9 ? 144 : n > .8 && n < 6.5 ? 96 : 48);
});
