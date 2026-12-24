const W = 1080, H = 1080, TAU = Math.PI * 2, { sin, cos, exp, sqrt, abs, min, max, hypot, floor, tan, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, step = (a, b, x) => soft((x - a) / (b - a));
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), sub = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((x) => x / l); };
const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

// ---------------------------------------------------------------- the times

const POOL = 3.7, EDGE = 7.5, TOWEL = 11.3, DESK = 14.8, BACK = 18.8;                  // the cuts, in seconds
const G = 62, JUMP = 9.2, UP = 4.2, FALL = sqrt(2 * UP / G) + sqrt(2 * (UP + 1.7) / G), SPLASH = JUMP + FALL, QU = [12.1, 12.55], ROOM = 11.95, PRESS = 17.75;                                                            // a key is small, so gravity is too: cm a second, a second

// ---------------------------------------------------------------- shapes, in centimetres

const net = () => ({ P: [], N: [], X: [], T: [] });
// A strip of rings, each a list of points; `mark` gives four numbers for every point.
function rings(m, list, mark, close = true, flip = false) {
  const base = m.P.length / 3, n = list[0].length;
  list.forEach((ring, r) => ring.forEach((p, i) => { m.P.push(...p); m.N.push(0, 0, 0); m.X.push(...mark(p, r, i)); }));
  const from = m.T.length;
  for (let r = 0; r + 1 < list.length; r++) for (let i = 0; i < (close ? n : n - 1); i++) { const a = base + r * n + i, b = base + r * n + (i + 1) % n, c = a + n, d = b + n; flip ? m.T.push(a, b, c, b, d, c) : m.T.push(a, c, b, b, c, d); }
  for (let k = from; k < m.T.length; k += 3) {
    const [a, b, c] = [0, 1, 2].map((j) => m.T[k + j] * 3), A = m.P.slice(a, a + 3), f = cross(sub(m.P.slice(b, b + 3), A), sub(m.P.slice(c, c + 3), A));
    for (const v of [a, b, c]) for (let j = 0; j < 3; j++) m.N[v + j] -= f[j];
  }
  for (let v = base * 3; v < m.N.length; v += 3) { const u = unit(m.N.slice(v, v + 3)); m.N[v] = u[0]; m.N[v + 1] = u[1]; m.N[v + 2] = u[2]; }
  return m;
}
const PITCH = 1.905, TALL = 1.02;
const wideOf = (u) => u * PITCH - .10;
// A keycap, `u` keys wide: walls that lean in, a rounded edge, a hollow for the finger (or a back, for the space bar), and underneath the
// inside of it with the stem. The four numbers: where on the cap, in cm; which part (0 outside, 1 inside, 2 the end of the stem); how high.
function cap(u, crown = 0) {
  const m = net(), HW = wideOf(u) / 2, HD = wideOf(1) / 2, IX = .27, IZ = .25, F = .10, way = [], S = 8, along = max(2, Math.ceil(u * 4));
  for (const [kx, kz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= S; i++) { const a = (from + i / S) * PI / 2; way.push([kx, kz, cos(a), sin(a)]); }
    const long = from % 2 ? 3 : along; for (let i = 1; i < long; i++) { const f = 1 - 2 * i / long; way.push(from === 0 ? [f, 1, 0, 1] : from === 1 ? [-1, f, -1, 0] : from === 2 ? [-f, -1, 0, -1] : [1, -f, 1, 0]); }
  }
  const loop = (hx, hz, r, y) => way.map(([kx, kz, cx, cz]) => [kx * (hx - r) + cx * r, y, kz * (hz - r) + cz * r]), topX = HW - IX, topZ = HD - IZ;
  const arch = (p, k) => { p[1] += crown * (1 - (p[2] / topZ) ** 2) * k; return p; };
  const out = []; for (let i = 0; i <= 6; i++) { const e = i / 6; out.push(loop(HW - IX * e ** 1.25, HD - IZ * e ** 1.25, .09 + .16 * e, (TALL - F) * e).map((p) => arch(p, e ** 3))); }
  for (let i = 1; i <= 5; i++) { const a = i / 5 * PI / 2; out.push(loop(topX - F * (1 - cos(a)), topZ - F * (1 - cos(a)), .25 - F * .7 * (1 - cos(a)), TALL - F + F * sin(a)).map((p) => arch(p, 1))); }
  const rim = loop(topX - F, topZ - F, .25 - F * .7, TALL); for (const k of [.92, .82, .7, .56, .42, .28, .14, 0]) out.push(rim.map(([x, , z]) => arch([x * k, TALL - (crown ? 0 : .08) * (1 - k * k), z * k], 1)));
  rings(m, out, (p) => [p[0], p[2], 0, p[1] / TALL], true, true);
  const T = .13, inn = [loop(HW, HD, .09, 0), loop(HW - .03, HD - .03, .08, -.02), loop(HW - T, HD - T, .06, 0)]; for (let i = 1; i <= 5; i++) { const e = i / 5; inn.push(loop(HW - T - IX * e ** 1.25, HD - T - IZ * e ** 1.25, .06 + .12 * e, (TALL - .26) * e)); }
  for (const k of [.6, .3, 0]) inn.push(loop(HW - T - IX, HD - T - IZ, .18, TALL - .25).map(([x, y, z]) => [x * k, y, z * k]));
  rings(m, inn, (p) => [p[0], p[2], 1, p[1] / TALL]);
  for (const x of u >= 5 ? [-5, 0, 5] : u >= 2 ? [-1.19, 0, 1.19] : [0]) {
    const ring = (r, y) => Array.from({ length: 20 }, (_, i) => [x + r * cos(i / 20 * TAU), y, r * sin(i / 20 * TAU)]);
    rings(m, [ring(.275, TALL - .24), ring(.275, .14), ring(.25, .11)], (p) => [p[0] - x, p[2], 1.4, p[1] / TALL], true, false);
    rings(m, [ring(.25, .11), ring(.0, .11)], (p) => [p[0] - x, p[2], 2, .1]);
  }
  return m;
}
// A round stick from a to b.
function stick(m, a, b, r, part, n = 10, r2 = r) {
  const z = unit(sub(b, a)), x = unit(cross(abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x), l = hypot(...sub(b, a));
  const ring = (s, q) => Array.from({ length: n }, (_, i) => { const c = cos(i / n * TAU) * q, d = sin(i / n * TAU) * q; return a.map((v, j) => v + z[j] * s + x[j] * c + y[j] * d); });
  rings(m, [ring(0, 0), ring(0, r * .8), ring(r * .2, r), ring(l * .33, mix(r, r2, .33)), ring(l * .66, mix(r, r2, .66)), ring(l - r2 * .2, r2), ring(l, r2 * .8), ring(l, 0)], (p, q, i) => [i / n * TAU * r, l * [0, 0, .02, .33, .66, .98, 1, 1][q], part, 0], true, true);
}
const block = (m, [x0, y0, z0], [x1, y1, z1], part, in_ = 0) => {                       // a box, its upper end smaller by `in_`
  const q = (y, d, s) => [[x0 + d, y, z0 + d], [x1 - d, y, z0 + d], [x1 - d, y, z1 - d], [x0 + d, y, z1 - d]].map((p) => p);
  const lo = q(y0, 0), hi = q(y1, in_); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; rings(m, [[lo[i], lo[j]], [hi[i], hi[j]]], (p) => [p[0], p[2], part, p[1]], false, true); }
  rings(m, [[hi[0], hi[1]], [hi[3], hi[2]]], (p) => [p[0], p[2], part, p[1]], false);
};
// The deckchair: two frames that cross, and a cloth that hangs between them. It looks along +z.
const SLING = [[-2.75, 4.35], [-1.05, .05], [2.35, 2.05]];
const sling = (s) => { const [a, b, c] = SLING, at = [0, 1].map((i) => (1 - s) ** 2 * a[i] + 2 * s * (1 - s) * b[i] + s * s * c[i]), d = [0, 1].map((i) => 2 * (1 - s) * (b[i] - a[i]) + 2 * s * (c[i] - b[i])), l = hypot(...d); return { y: at[1], z: at[0], dy: d[1] / l, dz: d[0] / l }; };
function chair() {
  const m = net(), r = .125;
  for (const s of [-1, 1]) { stick(m, [2.85 * s, .1, 2.05], [2.85 * s, 4.55, -2.85], r, 3); stick(m, [2.58 * s, .1, -2.7], [2.58 * s, 2.25, 2.55], r, 3); stick(m, [3.02 * s, 1.0, -3.3], [3.02 * s, 3.1, -1.25], r * .8, 3); }
  for (const [y, z, x] of [[4.4, -2.7, 2.95], [2.1, 2.35, 2.7], [.14, 2.0, 2.95], [.14, -2.6, 2.7], [1.0, -3.3, 3.1]]) stick(m, [-x, y, z], [x, y, z], r * .85, 3);
  const rows = Array.from({ length: 25 }, (_, i) => { const q = sling(i / 24); return Array.from({ length: 17 }, (_, j) => { const x = (j / 16 - .5) * 4.7; return [x, q.y + .05 * (x / 2.35) ** 2 - .03, q.z]; }); });
  rings(m, rows, (p, i) => [p[0], i / 24 * 6.4, 4, 0], false, false); return m;
}
// The little paper umbrella, open: sixteen folds, a collar, ribs, a stick. Its point is at 0, 0, 0 and it hangs down from there.
const HAT = { wide: 4.7, drop: .47, ribs: 16 };
function hat() {
  const m = net(), n = 128, R = 12, list = []; for (let i = 0; i <= R; i++) { const r = HAT.wide * (.035 + .965 * i / R); list.push(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, f = abs(((j / n * HAT.ribs) % 1) - .5) * 2; return [r * cos(a), -r * HAT.drop - .035 * r * (1 - f) + .02 * r, r * sin(a)]; })); }
  rings(m, list, (p, i, j) => [list[i][0][0] / HAT.wide, j / n * TAU, 5, 0], true, false);
  for (let i = 0; i < HAT.ribs; i++) { const a = (i) / HAT.ribs * TAU, q = (r, d) => [r * cos(a), -r * HAT.drop - d, r * sin(a)]; stick(m, q(.2, .05), q(HAT.wide * .93, .06), .035, 6, 5); stick(m, q(HAT.wide * .5, .09), [.12 * cos(a), -4.0, .12 * sin(a)], .028, 6, 5); }
  stick(m, [0, .35, 0], [0, -8.6, 0], .09, 6, 10); stick(m, [0, -.12, 0], [0, .12, 0], .26, 7, 14, .16); stick(m, [0, -4.25, 0], [0, -3.9, 0], .2, 7, 12); return m;
}
function ball(n = 24, part = 8, far = () => 1) { const m = net(), list = Array.from({ length: n / 2 + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const a = i / (n / 2) * PI, b = j / n * TAU, r = far(a, b); return [r * sin(a) * cos(b), r * cos(a), r * sin(a) * sin(b)]; })); return rings(m, list, (p) => [...p, part].slice(0, 2).concat([part, p[1]]), true, true); }
const olive = () => ball(40, 8, (a, b) => 1 - .10 * exp(-((a / .22) ** 2)) + .012 * sin(b * 3 + a * 2));
// The deck, seen from its end: flat, round at the pool, and down into the water.
function deck() { const line = [[400, 0], [120, 0], [60, 0], [30, 0], [12, 0], [4, 0], [1.2, 0], [.8, 0]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * PI / 2; line.push([.8 - .8 * sin(a), -.8 + .8 * cos(a)]); } line.push([0, -1.2], [0, -6]); return rings(net(), line.map(([z, y]) => [[-400, y, z], [400, y, z]]), (p) => [p[0], p[2], 9, 0], false, false); }
const sheetOf = (x0, z0, x1, z1, y, part, n = 1) => rings(net(), Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => [mix(x0, x1, j / n), y, mix(z0, z1, i / n)])), (p) => [p[0], p[2], part, 0], false);
function tuft() { const m = net(), n = 6, list = []; for (let i = 0; i <= n; i++) { const a = -.35 + (PI + .7) * i / n, c = [.34 * cos(a), .5 + .5 * sin(a)]; list.push(Array.from({ length: 3 }, (_, j) => { const b = j / 3 * TAU; return [c[0] + .19 * cos(b) * cos(a), c[1] + .12 * cos(b) * sin(a), .26 * sin(b)]; })); } return rings(m, list, (p, i) => [i / n, 0, 10, p[1]], true, true); }
// One switch: a dark house, a coloured stem with its cross.
function switch_() { const m = net(); block(m, [-.78, 0, -.78], [.78, .22, .78], 11); block(m, [-.70, .22, -.70], [.70, .66, .70], 11, .17); block(m, [-.30, .60, -.22], [.30, .70, .22], 12); block(m, [-.205, .6, -.06], [.205, 1.02, .06], 12, .012); block(m, [-.06, .6, -.205], [.06, 1.02, .205], 12, .012); return m; }
function crown() { const m = net(), n = 220, R = 26; return rings(m, Array.from({ length: R + 1 }, (_, i) => Array.from({ length: n }, (_, j) => [j / n * TAU, i / R, 0])), (p) => [p[0], p[1], 13, 0]); }

// ---------------------------------------------------------------- the legends, all on one sheet

const DOT = 220, SHEET = 2048, marks = {}, sheet = new OffscreenCanvas(SHEET, SHEET), pen = sheet.getContext("2d");
{
  pen.fillStyle = "#000"; pen.fillRect(0, 0, SHEET, SHEET); pen.fillStyle = pen.strokeStyle = "#fff"; pen.lineJoin = pen.lineCap = "round"; let x = 0, y = 0;
  const put = (name, u, draw) => { const w = (wideOf(u) - .56) * DOT + 24, h = 1.32 * DOT + 24; if (x + w > SHEET) { x = 0; y += h; } pen.save(); pen.beginPath(); pen.rect(x, y, w, h); pen.clip(); pen.translate(x + w / 2, y + h / 2); draw(w - 24, h - 24); pen.restore(); marks[name] = [(x + w / 2) / SHEET, (y + h / 2) / SHEET, DOT / SHEET, u]; x += w; };
  const font = (s) => { pen.font = `600 ${s}px "Avenir Next"`; }, L = (n, u = 1) => put(n, u, (w, h) => { font(178); pen.lineWidth = 5; const m = pen.measureText(n); pen.fillText(n, -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 62); pen.strokeText(n, -(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 62); });
  const word = (n, u, rows, icon) => put(n, u, (w, h) => { font(94); pen.lineWidth = 3; rows.forEach((r, i) => { pen.fillText(r, -w / 2 + 20, h / 2 - 98 - (rows.length - 1 - i) * 80); pen.strokeText(r, -w / 2 + 20, h / 2 - 66 - (rows.length - 1 - i) * 80); }); pen.lineWidth = 13; icon?.(w, h); });
  const path = (...p) => { pen.beginPath(); p.forEach(([a, b], i) => i ? pen.lineTo(a, b) : pen.moveTo(a, b)); pen.stroke(); };
  for (const l of "ZQUSOKEAHBM7") L(l); L("?");
  word("shift", 2.25, ["shift"], (w, h) => { pen.translate(w / 2 - 74, -h / 2 + 88); path([-46, 0], [0, -48], [46, 0], [22, 0], [22, 42], [-22, 42], [-22, 0], [-46, 0]); });
  word("caps", 1.75, ["caps lock"]); word("tab", 1.5, ["tab"], (w, h) => { pen.translate(w / 2 - 74, -h / 2 + 80); path([-48, 0], [30, 0]); path([4, -26], [30, 0], [4, 26]); path([46, -30], [46, 30]); });
  word("esc", 1, ["esc"]); word("return", 2.25, ["return"], (w, h) => { pen.translate(w / 2 - 84, -h / 2 + 84); path([44, -34], [44, 8], [-44, 8]); path([-16, -20], [-44, 8], [-16, 36]); });
  word("ctrl", 1.25, ["ctrl"]); word("end", 1, ["end"]);
  [["up", 0], ["right", 1], ["down", 2], ["left", 3]].forEach(([n, q]) => put(n, 1, () => { pen.lineWidth = 17; pen.rotate(q * PI / 2); path([0, 48], [0, -48]); path([-38, -10], [0, -48], [38, -10]); }));
  put("space", 6.25, () => {});
}

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
gl.getExtension("OES_texture_float_linear");
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + text.split("\n").map((l, i) => `${i + 3}: ${l}`).filter((l) => gl.getShaderInfoLog(s).includes(`0:${l.split(":")[0]}:`)).join("\n")); gl.attachShader(p, s); }
  ["a_p", "a_n", "a_x", "a_i", "a_j"].forEach((n, i) => gl.bindAttribLocation(p, i, n));
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
    const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, full);
    set[name] = (v) => type === gl.FLOAT ? (v.length ? gl.uniform1fv(at, v) : gl.uniform1f(at, v)) : type === gl.FLOAT_VEC2 ? gl.uniform2fv(at, v) : type === gl.FLOAT_VEC3 ? gl.uniform3fv(at, v) : type === gl.FLOAT_VEC4 ? gl.uniform4fv(at, v) : type === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(at, false, v) : gl.uniform1i(at, v);
  }
  return (...lists) => { gl.useProgram(p); for (const values of lists) for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit, format, depth, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h); const near = format === gl.DEPTH_COMPONENT32F || format === gl.RGBA32F;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, format === gl.DEPTH_COMPONENT32F ? gl.DEPTH_ATTACHMENT : gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); }
  return { frame, w, h, unit };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
// A net on the card; `many` puts it down once for every eight numbers.
function load({ P, N, X, T }, many) {
  const a = gl.createVertexArray(); gl.bindVertexArray(a);
  const give = (i, d, n, size, off) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, size, off); };
  [[P, 3], [N, 3], [X, 4]].forEach(([d, n], i) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); give(i, d, n, 0, 0); });
  if (many) { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(many), gl.STATIC_DRAW); for (const i of [3, 4]) { give(i, 0, 4, 32, (i - 3) * 16); gl.vertexAttribDivisor(i, 1); } }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(T), gl.STATIC_DRAW); const n = T.length, k = many ? many.length / 8 : 0;
  return () => { gl.bindVertexArray(a); k ? gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0, k) : gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0); };
}

// ---------------------------------------------------------------- the world: sun, sky, water, stone

const LEVEL = -1.7, FLOOR = -7.4, STEP = -33;                                            // the water, the first step of the pool, and where it ends
// The surface: height and slope at a point. Thirteen small waves, a skin that climbs a little where something floats, and rings from the splash.
const WAVES = (() => { const r = dice(11); return Array.from({ length: 13 }, (_, i) => { const long = 1.35 * 1.26 ** i, k = TAU / long, a = r() * TAU + i * 2.4, w = sqrt(981 * k + 73 * k ** 3) * .050; return `w(p, vec2(${(cos(a) * k).toFixed(4)}, ${(sin(a) * k).toFixed(4)}), ${(w).toFixed(4)}, ${(.0105 * long ** .92).toFixed(5)}, ${(r() * TAU).toFixed(3)});`; }).join(" "); })();
const WATER = `
    uniform float now, calm; uniform vec4 floats[4], turns[4]; uniform vec4 rings_[3];
    vec3 W_; void w(vec2 p, vec2 k, float o, float a, float f) { float x = dot(p, k) - o * now + f; W_ += a * vec3(sin(x), k * cos(x)); }
    float box(vec2 p, int i, out vec2 g) { vec2 q = p - floats[i].xy; vec2 c = turns[i].xy; q = vec2(c.x * q.x - c.y * q.y, c.y * q.x + c.x * q.y); vec2 d = abs(q) - floats[i].zw, e = max(d, 0.); float l = length(e); vec2 n = l > 0. ? e / l : (d.x > d.y ? vec2(1, 0) : vec2(0, 1)); n *= sign(q); g = vec2(c.x * n.x + c.y * n.y, -c.y * n.x + c.x * n.y); return l + min(max(d.x, d.y), 0.); }
    vec3 water(vec2 p) { W_ = vec3(0); ${WAVES} vec3 s = W_ * calm;
      for (int i = 0; i < 4; i++) if (floats[i].z > 0.) { vec2 g; float d = max(box(p, i, g), 0.); float e = .15 * exp(-d / .30); s += vec3(e, -e / .30 * g); float o = .010 * exp(-d * .35), x = d * 5.2 - now * 2.5; s += vec3(o * sin(x), o * 5.2 * cos(x) * g); }
      for (int i = 0; i < 3; i++) if (rings_[i].z > 0.) { vec2 q = p - rings_[i].xy; float r = length(q) + .001, T = rings_[i].z, far = r - 8. * T, a = rings_[i].w * exp(-T * .8) * smoothstep(0., .12, T) * exp(-pow(far / (1.2 + 2.6 * T), 2.)) / sqrt(1. + r * .25), x = r * 2.0 - T * 13.; s += vec3(a * sin(x), a * 2.0 * cos(x) * q / r); }
      return s; }`;
const SHADE = `uniform vec3 sunX, sunY, sunZ, skyX, skyY, skyZ, mid; uniform float reach;
    vec3 under(vec3 p, vec3 X, vec3 Y, vec3 Z) { p -= mid; return vec3(dot(p, X) / reach, dot(p, Y) / reach, -dot(p, Z) / 90.) * .5 + .5; }`;
const LIGHT = `
    uniform vec3 key, sky, hatAt, hatUp, hatX, eye; uniform vec2 roof; uniform sampler2D dropA, dropB, net, tiles; uniform vec4 spot; uniform vec2 shake;
    ${SHADE} ${NOISE}
    const vec3 SUN = vec3(1., .915, .775) * 3.35, BOUNCE = vec3(.60, .39, .32);
    vec3 heaven(vec3 d) {                                                                   // noon, a white wall and a hedge far off
      float y = d.y; vec3 c = mix(vec3(.50, .74, 1.02), vec3(.13, .33, .86), pow(clamp(y, 0., 1.), .55));
      float a = atan(d.x, -d.z); float hedge = .125 + .022 * sin(a * 7. + 1.) + .014 * sin(a * 19.); c = mix(c, vec3(.10, .23, .07) * (1. + .5 * sin(a * 31.) * sin(y * 90.)), smoothstep(.035, -.035, y - hedge)); c = mix(c, vec3(1.0, .86, .78), smoothstep(.02, -.02, y - .055));
      return y < 0. ? mix(c, vec3(.62, .46, .40), smoothstep(0., -.05, y)) : c; }
    float opened(sampler2D m, vec3 p, vec3 X, vec3 Y, vec3 Z) { vec3 q = under(p, X, Y, Z); if (any(greaterThan(abs(q.xy - .5), vec2(.499)))) return 1.; return step(q.z, texture(m, q.xy).r + .00012); }
    // Paper: what the sun leaves in it, and what comes through. r is 0 at the point and 1 at the edge.
    vec3 paper(float r, float a) { vec3 c = vec3(1., .36, .13); float k = a * ${HAT.ribs}. / 6.28318;
      float f = abs(fract(k * .5) - .5) * 2.; c = mix(c, vec3(1., .83, .55), smoothstep(.045, .0, abs(r - .90)) + smoothstep(.02, .0, abs(r - .80)) + smoothstep(.035, .0, abs(r - .26)));
      vec2 q = vec2((fract(k * .5) - .5) * r * 2.35, r - .56) * 5.; float b = atan(q.y, q.x), l = length(q); c = mix(c, vec3(1., .86, .62), smoothstep(.05, -.02, l - .42 - .16 * cos(b * 5.))); c = mix(c, vec3(.93, .12, .22), smoothstep(.04, -.02, l - .16));
      return c; }
    vec3 hatted(vec3 p, vec3 L) {                                                            // the sun through the paper umbrella: glowing paper, darker ribs
      if (hatUp.y == 0.) return vec3(1); vec3 o = p - hatAt; float a0 = dot(o, hatUp), a1 = dot(L, hatUp); const float k = ${HAT.drop};
      vec3 q0 = o - hatUp * a0, q1 = L - hatUp * a1; float A = k * k * dot(q1, q1) - a1 * a1, B = k * k * dot(q0, q1) - a0 * a1, C = k * k * dot(q0, q0) - a0 * a0, D = B * B - A * C; if (D < 0.) return vec3(1);
      vec3 out_ = vec3(1); for (int i = 0; i < 2; i++) { float t = (-B + (i == 0 ? -1. : 1.) * sqrt(D)) / A; vec3 q = o + L * t; float h = dot(q, hatUp), r = length(q - hatUp * h); if (t < .02 || h > 0. || r > ${HAT.wide}) continue;
        float a = atan(dot(q, cross(hatUp, hatX)), dot(q, hatX)); a = a < 0. ? a + 6.28318 : a; float k_ = fract(a * ${HAT.ribs}. / 6.28318 + .5) - .5; vec3 c = paper(r / ${HAT.wide}, a); out_ *= c * .92 * mix(.35, 1., smoothstep(.035, .06, abs(k_) * r * .39)) * smoothstep(.10, .3, r); }
      return out_; }
    vec3 sunAt(vec3 p, vec3 n) { float s = opened(dropA, p + n * .025, sunX, sunY, sunZ); vec3 q = p + key * (46. - p.y) / key.y; s *= smoothstep(roof.x + .22, roof.x - .22, q.x * roof.y); return s <= 0. ? vec3(0) : SUN * s * hatted(p, key); }
    float airAt(vec3 p, vec3 n) { return opened(dropB, p + n * .04, skyX, skyY, skyZ); }
    float ggx(vec3 n, vec3 v, vec3 l, float r) { vec3 h = normalize(v + l); float a = r * r, a2 = a * a, nh = max(dot(n, h), 0.), nv = max(dot(n, v), .02), nl = max(dot(n, l), .0), d = nh * nh * (a2 - 1.) + 1., k = (r + 1.) * (r + 1.) / 8.; return min(a2 / (3.1416 * d * d) / (4. * (nl * (1. - k) + k) * (nv * (1. - k) + k)), 40.); }
    vec3 around(vec3 r, float rough) { vec3 a = heaven(normalize(r + vec3(0, rough * .4, 0))); return mix(a, vec3(.44, .55, .72), rough * .6); }
    // One look at a surface: one point of the sun, one point of the sky, what the ground throws back, and what it mirrors.
    vec3 lit(vec3 c, vec3 p, vec3 n, vec3 v, float rough, float f0) {
      vec3 s = sunAt(p, n) * max(dot(n, key), 0.); float air = airAt(p, n); vec3 r = reflect(-v, n); float f = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.) * (1. - rough * .7);
      vec3 d = s * (1. - f) + heaven(sky) * 2. * max(dot(n, sky), 0.) * air + BOUNCE * (.55 - .45 * n.y) * (.35 + .65 * air);
      return c * d + sunAt(p, n) * ggx(n, v, key, rough) * max(dot(n, key), 0.) * f / max(f0, .04) * f0 + around(r, rough) * f * mix(.35, 1., air); }
    uniform float stir; float netAt(vec2 p) { vec2 u = (p - spot.xy) / spot.z + .5; if (any(greaterThan(abs(u - .5), vec2(.497)))) return .8 + .35 * sin(p.x * 1.3) * sin(p.y * 1.7 + p.x); return texture(net, u + shake).r + stir * .8; }
    // The pool under the water: small glass tiles on the first step, and behind it the deep.
    vec3 floorAt(vec3 o, vec3 d) {
      if (d.z > 0.) { float t = -o.z / d.z; vec3 q = o + d * t; if (q.y > ${FLOOR.toFixed(1)}) { vec4 c = texture(tiles, vec2(q.x, q.y) / 32.); return c.rgb * (vec3(.30, .5, .6) + .5 * netAt(vec2(q.x, q.z - 2.)) * vec3(.7, .9, .9)); } }
      float t = (${FLOOR.toFixed(1)} - o.y) / d.y; vec3 q = o + d * t; float path = t;
      vec3 light; vec4 c; float step_ = ${STEP.toFixed(1)};
      if (q.z > step_) { c = texture(tiles, q.xz / 32.); float n = netAt(q.xz); light = SUN * .66 * n + vec3(.22, .36, .50); float rim = smoothstep(step_ + 2., step_ + 1.98, q.z); c.rgb = mix(c.rgb, vec3(.02, .09, .30), rim * step(.06, fract(q.x / 2.)) ); path = t; }
      else { t = (-62. - o.y) / d.y; q = o + d * t; c = textureLod(tiles, q.xz / 32., 1.5); c.rgb = mix(c.rgb, vec3(.02, .22, .52), .75); light = SUN * .62 * (.75 + .5 * f2(q.xz * .11 + now_ * .3)) + .3; path = t * .62; }
      return c.rgb * light * exp(-path * vec3(.050, .014, .0045)) + vec3(.0, .035, .055) * (1. - exp(-path * .02)); }`.replace("uniform vec4 spot;", "uniform vec4 spot; uniform float now_;");
// Everything passes here: put down once or many times, then its place, then the lens. mode 1 is the mirror picture in the water, 2 what is under it.
const PUT = `in vec3 a_p, a_n; in vec4 a_x, a_i, a_j; uniform vec3 at, size; uniform mat3 turn; uniform float many, since, dry;
    vec3 put(out vec3 n) { vec3 p = a_p * size; n = a_n / size;
      if (many == 1.) { float c = cos(a_j.x), s = sin(a_j.x); p = vec3(p.x * .17, p.y * a_j.y, p.z * .17); p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); p.xz += a_j.zw * p.y * p.y * 6.; n = vec3(c * n.x - s * n.z, n.y * .8, s * n.x + c * n.z); p += a_i.xyz; }
      if (many == 2.) { float T = since - a_j.w; vec3 q = a_i.xyz + a_j.xyz * T - vec3(0, ${G / 2}. * T * T, 0); float r = T < 0. ? 0. : a_i.w; vec3 w = a_j.xyz - vec3(0, ${G}. * T, 0); float l = length(w); p = p * r; p += w / max(l, .1) * dot(p, w / max(l, .1)) * min(l * .012, .5); p += q; }
      if (many == 3.) p += a_i.xyz;
      if (many == 4.) { p = p * a_i.w * a_j.xyz + a_i.xyz; n /= a_j.xyz; }
      if (many == 5.) { float r = a_i.w * smoothstep(a_j.w, a_j.w - .25, dry); p = p * vec3(r, r * .55, r) + a_i.xyz; n = vec3(n.x, n.y / .55, n.z); }
      n = normalize(turn * n); return at + turn * p; }`;
const drop = program(`uniform vec3 eye; ${PUT} ${SHADE} void main() { vec3 n, p = put(n); gl_Position = vec4(under(p, sunX, sunY, sunZ) * 2. - 1., 1); }`, `void main() {}`);
const vertex = `uniform vec3 eye; ${PUT} ${LENS} uniform float mode; out vec3 P, N, O; out vec4 X; flat out vec4 I;
    void main() { vec3 n; P = put(n); N = n; O = a_n; X = a_x; I = many > 0. ? vec4(a_i.xyz, a_j.w) : vec4(0); vec3 q = P; if (mode == 1.) q.y = 2. * ${LEVEL} - q.y; if (mode == 2.) q.y = ${LEVEL} + (q.y - ${LEVEL.toFixed(2)}) * .76; gl_Position = see(q); }`.replace(/\$\{LEVEL\}/g, LEVEL);
const head = `in vec3 P, N, O; in vec4 X; flat in vec4 I; out vec4 ink; uniform float mode;
    ${LIGHT}
    void cut() { if (mode == 1. && P.y < ${LEVEL.toFixed(2)} || mode == 2. && P.y > ${(LEVEL + .05).toFixed(2)}) discard; }
    vec3 from() { return normalize((mode == 1. ? vec3(eye.x, ${(2 * LEVEL).toFixed(2)} - eye.y, eye.z) : eye) - P); }
    vec3 wet_(vec3 c) { return mode == 2. ? c * (.55 + .55 * netAt(P.xz)) * vec3(.62, .95, 1.) : c; }`;
const mats = {};

// A key. Dyed plastic with a fine tooth, polished where the finger goes; the legend goes through it and is a little worn; thin walls let some sun in.
mats.key = program(vertex, `${head} uniform vec3 paint, inked; uniform vec4 mark; uniform sampler2D sheet; uniform float seed, lamp, damp; uniform mat3 turn;
    void main() { cut(); vec3 n = normalize(N), v = from(); if (dot(n, v) < 0.) n = normalize(n - v * dot(n, v) * 1.02);
      vec3 b = vec3(X.xy, X.w); float px = length(fwidth(X.xy)) + 1e-5; vec3 c = paint; float rough = .50, inside = step(.5, X.z), top = smoothstep(.55, .9, O.y) * (1. - inside);
      float worn = f2(X.xy * 2.3 + seed * 17.), fine = clamp(.025 / px - .3, 0., 1.);
      c *= .95 + .10 * f2(X.xy * 1.1 + seed * 9. + X.w * 2.);
      vec3 g = vec3(n3(vec3(X.xy, X.w * 1.02) * 46. + seed), n3(vec3(X.yx, X.w * 1.02) * 46. + 30.), n3(vec3(X.xy, X.w) * 46. + 70.)) - .5; g += .5 * (vec3(h3(floor(vec3(X.xy, X.w) * 95.)), h3(floor(vec3(X.yx, X.w) * 95.) + 9.), h3(floor(vec3(X.xy, X.w) * 95.) + 5.)) - .5);
      vec2 e = X.xy / vec2(max(.5, (mark.w * ${PITCH} - .7) * .5), .62); float shine = top * exp(-dot(e, e) * 1.6) * smoothstep(.15, .5, worn + .25);
      n = normalize(n + turn * g * .13 * fine * (1. - .75 * shine)); rough = mix(.47, .30, shine);
      float ink_ = 0.; if (top > .01) { vec2 u = mark.xy + X.xy * mark.z; if (abs(X.x) < mark.w * ${PITCH} * .5 - .3) ink_ = smoothstep(.35, .65, texture(sheet, u).r + .16 * (worn - .5) - .14 * smoothstep(.58, .74, n2(X.xy * 9. + seed * 5.))) * top; }
      c = mix(c, inked, ink_);
      float scuff = smoothstep(.985, 1., n2(X.xy * vec2(3., 60.) + seed * 3.)) * top * fine; c += scuff * .05;
      if (X.z > 1.7) { vec2 q = abs(X.xy); float x = min(max(q.x - .065, q.y - .2), max(q.y - .065, q.x - .2)); c *= mix(.12, 1., smoothstep(-.005, .01, x)); }
      if (inside > .5) { c *= .92; rough = .35; }
      if (lamp >= 0. && inside < .5) { float d = length(X.xy - vec2(-mark.w * ${PITCH} * .5 + .56, -.36)); if (top > .3 && d < .15) { ink = vec4(d < .115 ? mix(vec3(.10, .16, .10), vec3(.35, 5.0, .9), lamp) : vec3(.02), 1); return; } }
      vec3 l = wet_(lit(c, P, n, v, mix(rough, .16, damp), .042));
      vec3 through = c * c * 1.0 * SUN * max(-dot(n, key), 0.) * (inside > .5 ? .34 : .06); l += through * (mode == 2. ? .5 : 1.) * smoothstep(.0, .2, X.w + .1);
      if (inside > .5) l += c * c * SUN * .06; 
      ink = vec4(l, 1); }`);
// All the rest that stands about: 3 wood, 4 cloth, 5 paper, 6 thin sticks, 7 collar, 8 olive, 11 switch, 12 its stem, 14 the board, 15 a berry.
mats.thing = program(vertex, `${head} uniform vec3 paint; uniform float now;
    void main() { cut(); vec3 n = normalize(N), v = from(); if (dot(n, v) < 0.) n = -n; float k = X.z; vec3 c = paint, more = vec3(0); float rough = .6, f0 = .04;
      if (k == 3.) { float g = n2(vec2(X.x * 26., X.y * 1.4 + floor(P.x) * 3.)) * .6 + n2(vec2(X.x * 70., X.y * 5.)) * .4; c = mix(vec3(.80, .60, .36), vec3(.55, .33, .15), smoothstep(.45, .8, g)); rough = .42; }
      else if (k == 4.) { float s = fract(X.x / 1.175 + .25); c = mix(vec3(.93, .89, .78), vec3(.86, .20, .26), step(.5, s)); vec2 t = X.xy * 26.; float w = mod(floor(t.x) + floor(t.y), 2.); vec2 f = fract(t) - .5; float h = w > .5 ? 1. - 2. * f.x * f.x : 1. - 2. * f.y * f.y; c *= (.62 + .42 * h) * (.92 + .16 * h2(floor(t.xx * vec2(1, 0)))); rough = .95; f0 = .02; float b = dot(n, v) * dot(N, key) * sign(dot(N, v)); if (dot(n, key) < 0.) more = c * SUN * .30 * -dot(n, key); }
      else if (k == 5.) { c = paper(X.x, X.y); float fib = n2(vec2(X.x * 90., X.y * 60.)); c *= .93 + .12 * fib; rough = .85; f0 = .02; if (dot(n, key) < 0.) { more = c * c * SUN * .55 * -dot(n, key) ; } else c = mix(c, vec3(.9), .06); }
      else if (k == 6.) { c = mix(vec3(.78, .60, .36), vec3(.62, .44, .24), n2(vec2(X.x * 60., X.y * 3.))); rough = .7; }
      else if (k == 7.) { c = vec3(.92, .84, .60); }
      else if (k == 8.) { vec3 q = O; float s = n3(q * 14.) * .6 + n3(q * 40.) * .4; c = mix(vec3(.20, .27, .028), vec3(.34, .40, .06), s); c = mix(c, vec3(.42, .46, .13), smoothstep(.72, .8, n3(q * 30. + 4.)) * .6); rough = .16; f0 = .045; if (O.y > .93) c = mix(c, vec3(.62, .05, .015), smoothstep(.93, .95, O.y)); more = c * SUN * .10; }
      else if (k == 11.) { c = vec3(.020, .021, .026); rough = .42; }
      else if (k == 12.) { rough = .38; }
      else if (k == 14.) { c = paint * (.97 + .05 * n2(P.xz * 30.)); rough = .5; }
      else if (k == 15.) { rough = .12; more = paint * SUN * .22 * pow(max(dot(-v, key) * .5 + .5, 0.), 2.); float s = smoothstep(.97, .985, O.y); c = mix(c, vec3(.03, .02, .01), s); }
      ink = vec4(wet_(lit(c, P, n, v, rough, f0) + more), 1); }`);
// The deck: pink terrazzo, sand, and dark where it is wet.
mats.deck = program(vertex, `${head} uniform vec4 puddle; uniform float dryness;
    vec3 chips(vec2 p, float s, float seed, vec3 c, out float is) { is = 0.; vec2 q = p / s, i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 j = i + vec2(x, y); float a = h2(j + seed), b = h2(j * 1.7 + seed + 31.), e = h2(j * 2.3 + seed + 77.); if (e < .30) continue; vec2 o = q - j - .5 - (vec2(a, b) - .5) * .7; float t = a * 6.28; o = vec2(cos(t) * o.x - sin(t) * o.y, sin(t) * o.x + cos(t) * o.y); o.x *= 1. + b * .8;
        float d = max(max(abs(o.x) * 1.02, abs(o.y)), max(abs(o.x * .78 + o.y * (.5 + a * .4)), abs(o.x * (.4 + b * .4) - o.y * .8))) + .07 * (n2(q * 5. + a * 9.) - .5); if (d < .17 + .24 * e) { is = 1.; float r = fract(e * 9.7 + a); c = r < .34 ? vec3(.86, .80, .70) : r < .56 ? vec3(.74, .24, .15) : r < .74 ? vec3(.80, .50, .20) : r < .88 ? vec3(.12, .30, .33) : vec3(.60, .36, .34); c *= .82 + .3 * b + .16 * n2(q * 9. + b * 40.); } } return c; }
    void main() { cut(); vec3 n = normalize(N), v = from(); vec2 p = P.xz + vec2(0, min(P.y, 0.) * -1.2); float far = clamp(length(P - eye) / 260., 0., 1.);
      bool cope = P.z < 8.2; vec3 c = cope ? vec3(.88, .74, .66) : vec3(.86, .53, .46); c *= .93 + .12 * f2(p * .5) + .05 * n2(p * 22.); float a, b; vec2 q = p + (cope ? 300. : 0.);
      c = chips(q, 1.45, 3., c, a); c = chips(q, .62, 60., c, b); if (a + b < .5) c *= .96 + .10 * n2(p * 40.);
      float joint = smoothstep(.16, .10, abs(P.z - 8.2)), jx = abs(fract((P.x - 17.) / 46.) - .5) * 46.; joint = max(joint, smoothstep(.07, .04, jx) * step(P.z, 8.2)); c = mix(c, vec3(.42, .36, .34), joint);
      float w = smoothstep(.9, .2, P.z - 1.1 * f2(vec2(P.x * .6, 3.)) + .1), l = length((P.xz - puddle.xy) * vec2(1., 1.25)); if (puddle.z > 0.) w = max(w, smoothstep(.08, -.10, l - puddle.z * (.62 + .9 * f2(P.xz * .55 + 4.)) + .0));
      if (puddle.w > 0.) { vec2 g = P.xz / 1.3, i = floor(g); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 j = i + vec2(x, y); float s = h2(j + 5.); vec2 o = g - j - vec2(h2(j + 9.), h2(j + 14.)); float near = exp(-dot(P.xz - puddle.xy, P.xz - puddle.xy) / (puddle.w * puddle.w)); w = max(w, smoothstep(.03, -.02, length(o) - (.02 + .24 * s * s) * step(1. - near, s) * (1. - dryness * .8 * s))); } }
      c = mix(c, pow(c, vec3(1.45)) * .74, w * .85); vec3 m = normalize(n + .010 * vec3(n2(p * 9.) - .5, 0, n2(p * 9. + 40.) - .5));
      ink = vec4(lit(c, P, m, v, mix(1.25, .13, w), .04), 1); }`);
// Terry: every loop is a loop, coloured by where it stands.
mats.terry = program(vertex, `${head} uniform vec4 cloth;
    void main() { cut(); vec3 n = normalize(N), v = from(); if (dot(n, v) < 0.) n = -n; vec2 u = (I.xz - cloth.xy) / cloth.zw; float s = fract(u.x * 4.5 + .25); vec3 c = mix(vec3(.97, .95, .88), vec3(.95, .58, .035), step(.5, s)); if (X.z < 9.5) { c *= .75; } else c *= mix(.80, 1.03, smoothstep(.1, .9, X.w)) * (.92 + .13 * h2(I.xz * 7.));
      vec3 l = lit(c, P, n, v, .95, .02); if (X.z > 9.5) l += c * c * SUN * .20 * opened(dropA, P + key * .25, sunX, sunY, sunZ); ink = vec4(l, 1); }`);
// Water from above: the sky and the keys on it, the tiles and the net of light under it.
mats.water = program(vertex, `${head.replace("uniform float mode;", "uniform float mode; uniform vec2 screen; uniform sampler2D twin, below;")} ${WATER}
    void main() { vec3 v = normalize(eye - P); float far = length(P - eye); vec3 w = water(P.xz) * mix(1., .35, smoothstep(60., 400., far)); vec3 n = normalize(vec3(-w.y, 1., -w.z)); if (dot(n, v) < .02) n = normalize(n + v * (.03 - dot(n, v)));
      vec2 at_ = gl_FragCoord.xy / screen; float f = .02 + .98 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n); r.y = abs(r.y);
      vec3 up_ = heaven(vec3(r.x, r.y + .22, r.z)); vec4 t = texture(twin, at_ + vec2(n.x, n.z * .6) * .10); up_ = mix(up_, t.rgb, t.a);
      vec3 d = refract(-v, n, .752), deep = floorAt(P, d); vec4 b = texture(below, at_ + n.xz * .016); deep = mix(deep, b.rgb, b.a);
      float s = opened(dropA, P + vec3(0, .05, 0), sunX, sunY, sunZ); vec3 q = P + key * (46. - P.y) / key.y; s *= smoothstep(roof.x + .22, roof.x - .22, q.x * roof.y);
      if (rings_[0].z > 0.) { float T = rings_[0].z, l = length(P.xz - rings_[0].xy), froth = smoothstep(1. + 5. * (1. - exp(-T * 2.5)), .4, l + 2.2 * f2(P.xz * 1.1)) ; vec2 q = P.xz * 3.4 + w.yz * .8; float cells = 1. - abs(n2(q + now_ * .25) - .5) * 2.; froth *= smoothstep(.55 + .35 * smoothstep(.2, 1.3, T), .95, cells * .75 + .3 * n2(P.xz * 11.)) * exp(-T * 1.1); deep = mix(deep, vec3(1.25, 1.5, 1.52), clamp(froth * 1.5, 0., .9)); }
      vec3 c = deep * (1. - f) + up_ * f + SUN * s * min(ggx(n, v, key, .085), 30.) * f * .55 * (1. - stir);
      ink = vec4(c, 1); }`);
// Water in the air, and drops that lie on things. A drop shows what is behind it upside down, and lets the sun together on its far side.
mats.wet = program(vertex.replace("void main()", `${CROWN} void main()`).replace("P = put(n);", `P = put(n); if (many == 0.) { float a = a_p.x, h = a_p.y; P = crownAt(a, h); vec3 e = crownAt(a + .01, h) - P, g = crownAt(a, h + .01) - P; n = normalize(cross(g, e)); }`), `${head} uniform vec3 paint; uniform float lies; uniform vec2 screen; uniform sampler2D below; uniform vec3 right_, up_; uniform float many_; ${WATER}
    void main() { cut(); if (lies < .5 && P.y < ${(LEVEL - .02).toFixed(2)} && P.z < 0.) discard; vec3 n = normalize(N), v = from(); if (dot(n, v) < 0.) n = -n; if (lies < .5) n = normalize(n + .22 * (vec3(n3(P * 2.2), n3(P * 2.2 + 9.), n3(P * 2.2 + 20.)) - .5));
      float f = .02 + .98 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n), d = refract(-v, n, .752), c; float s = opened(dropA, P + key * .3, sunX, sunY, sunZ);
      if (lies > .5) { float to = pow(max(dot(normalize(O * vec3(1, .4, 1)), normalize(vec3(-key.x, .15, -key.z))), 0.), 3.); float e = dot(normalize(O.xz + 1e-4), normalize(key.xz)) * (1. - O.y * O.y); c = paint * (SUN * s * (.70 + 1.9 * to * (1. - O.y) - .42 * smoothstep(.0, .9, e)) + vec3(.16, .22, .32)); c += SUN * 6. * smoothstep(.985, .995, dot(normalize(v + key), n)); }
      else { vec3 side = n - v * dot(n, v); vec2 o = vec2(dot(side, right_), dot(side, up_)); float edge = 1. - max(dot(n, v), 0.); c = texture(below, clamp(gl_FragCoord.xy / screen - o * (many_ > 0. ? .07 : .026), .002, .998)).rgb; c = c * mix(vec3(1), vec3(.62, .86, .90), edge * edge) + vec3(.03, .05, .055) * edge; c += SUN * s * vec3(.95, 1., 1.) * (many_ > 0. ? .04 + .12 * edge : .12 * smoothstep(.35, .8, n3(P * 3.1 + 7.)) * smoothstep(-1.7, -.2, P.y) + .10 * edge); }
      ink = vec4(c * (1. - f) + heaven(vec3(r.x, abs(r.y), r.z)) * f + SUN * s * min(ggx(n, v, key, .10), 60.) * .03, 1); }`);
const back = program(`uniform vec3 eye; ${LENS} out vec3 D; void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, .99999, 1); vec2 q = (p - shift) * lens.w; D = ahead + right * q.x + up * q.y; }`, `in vec3 D; out vec4 ink; ${LIGHT} void main() { vec3 d = normalize(D); ink = vec4(heaven(d) * (d.y < .07 ? 2.3 : 1.7), 1); }`);
// The net of light: a fine grid of the surface, each corner sent down to the floor. Where a mesh has shrunk, it is brighter by as much. What the sun does not reach is left out.
const cast = program(`in vec3 a_p; ${LIGHT} ${WATER} out vec2 A; out float S; void main() { vec2 p = spot.xy + a_p.xz * spot.z * 1.25; vec3 w = water(p), L = refract(-key, vec3(0, 1, 0), .752); vec2 d = L.xz / -L.y * ${(LEVEL - FLOOR).toFixed(2)}; p -= d; w = water(p); vec3 q = vec3(p.x, 0, p.y) + key * 46. / key.y; S = smoothstep(roof.x + .6, roof.x - .6, q.x * roof.y) * step(p.y, 0.); A = p; vec2 f = p + d - w.yz * .25 * 15.; gl_Position = vec4((f - spot.xy) / spot.z * 2., 0, 1); }`,
  `in vec2 A; in float S; uniform float dot_; ${LIGHT} out vec4 ink; void main() { float o = 0.; for (int y = -2; y < 3; y++) for (int x = -2; x < 3; x++) o += opened(dropA, vec3(A.x + .03 * float(x), ${(LEVEL + .06).toFixed(2)}, A.y + .03 * float(y)), sunX, sunY, sunZ) / 25.; o = smoothstep(0., 1., o); vec2 a = dFdx(A), b = dFdy(A); ink = vec4(vec3(min(abs(a.x * b.y - a.y * b.x) / dot_, 4.) * o * (1. - stir)), 1); }`);
const FULL = `void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0, 1); }`;
const sum = program(FULL, `uniform sampler2D from; uniform float part; out vec4 ink; void main() { ink = vec4(min(texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb, 14.) * part, 1); }`);
const copy = program(FULL, `uniform sampler2D from; out vec4 ink; void main() { vec3 c = vec3(0); for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) c += min(texelFetch(from, ivec2(gl_FragCoord.xy) * 4 + ivec2(x, y), 0).rgb, 8.); ink = vec4(c / 16., 1); }`);
// Camera: a little glow, tone, the words, grain last.
const develop = program(FULL, `uniform sampler2D from, glow, words; uniform float seed, bright; out vec4 ink; ${NOISE}
    vec3 tone(vec3 x) { x = max(x, 0.); vec3 a = min(x, .62), b = max(x - .62, 0.); return a + .38 * (1. - exp(-b / .46)); }
    void main() { vec2 u = gl_FragCoord.xy / vec2(${W}, ${H}); vec3 c = texelFetch(from, ivec2(gl_FragCoord.xy), 0).rgb * bright, g = vec3(0);
      for (int i = 1; i < 6; i++) g += max(textureLod(glow, u, float(i)).rgb * bright - 1.0, 0.) * .07; c += g * vec3(1, .96, .90);
      vec2 d = u - .5; c *= 1. - .30 * dot(d, d); c = tone(c); float l = dot(c, vec3(.21, .72, .07)); c = max(mix(vec3(l), c, 1.05), 0.); c = pow(c, vec3(1. / 2.2)); c = c * vec3(.965, .96, .945) + vec3(.020, .022, .034);
      vec4 w = texelFetch(words, ivec2(gl_FragCoord.x, ${H - 1} - int(gl_FragCoord.y)), 0); c = c * (1. - w.a) + w.rgb;
      vec2 p = gl_FragCoord.xy + seed * vec2(37.7, 91.3); float n = (n2(p * .62) + n2(p * 1.1 + 40.) + h2(p)) / 3. - .5; c += n * .050 * (.5 + 2.4 * l * (1. - l)); ink = vec4(c, 1); }`);

// ---------------------------------------------------------------- what lies where

const COLOURS = { cream: [linear("#f1e9d8"), linear("#24386f")], blue: [linear("#2f5fd6"), linear("#f3ecdc")], red: [linear("#e2412c"), linear("#fff3e2")], yellow: [linear("#f7c02e"), linear("#24386f")], mint: [linear("#a9dcc3"), linear("#24386f")], pink: [linear("#f59fae"), linear("#7c1f3c")] };
const spin = (yaw, pitch = 0, roll = 0) => { const [cy, sy, cp, sp, cr, sr] = [cos(yaw), sin(yaw), cos(pitch), sin(pitch), cos(roll), sin(roll)]; const X = [cr, sr * cp, sr * sp], Y = [-sr, cr * cp, cr * sp], Z = [0, -sp, cp], t = ([x, y, z]) => [cy * x + sy * z, y, -sy * x + cy * z]; return [...t(X), ...t(Y), ...t(Z)]; };
const times = (m, [x, y, z]) => [0, 1, 2].map((i) => m[i] * x + m[i + 3] * y + m[i + 6] * z);
// How low a key reaches when it is turned so: it always lies on what is under it, whatever it does.
const lowest = (m, u) => { const a = wideOf(u) / 2, b = wideOf(1) / 2; let low = 9; for (const sx of [-1, 1]) for (const sz of [-1, 1]) low = min(low, times(m, [sx * a, 0, sz * b])[1], times(m, [sx * (a - .3), TALL - .02, sz * (b - .28)])[1]); return low; };
const HOP = (t, at, long, up) => { const p = ramp(t, at, at + long); return 4 * up * p * (1 - p); };
const CLOTH = [9, 11, 27, 22], PILE = .34;                                               // the towel: left, back, wide, deep; and how high its loops stand
const BOARD = [-64, 0, 14], HOME = [BOARD[0] + 12.14, 1.62, BOARD[2]], RIM = [-15, 1.75], HOLE = [-14.2, -5.4];   // the office; where Caps Lock stands, and where it goes in
const CHAIR = [-2.6, 0, 6.6], CHAIR_TURN = .62, OLIVE = [-7.2, .78, 3.4], HAT_UP = unit([.10, 1, .06]);
const hatAt = add(OLIVE, HAT_UP, 8.1);

// Every key at a time: name, colour, place, turn. `y` is what it lies on; `lift` is how far it is off it.
function keysAt(t) {
  const list = [], put = (name, colour, x, z, yaw = 0, o = {}) => { const u = marks[name][3], m = o.turn ?? spin(yaw, o.pitch, o.roll); list.push({ name, u, turn: m, at: [x, (o.y ?? 0) - (o.turn || o.afloat ? 0 : lowest(m, u)) + (o.lift ?? 0), z], paint: COLOURS[colour][0], inked: COLOURS[colour][1], damp: o.damp ?? 0, lamp: o.lamp ?? -1, size: [1, 1 - (o.press ?? 0), 1], drops: o.drops ?? 0 }); };
  const bob = (k) => .05 * sin(t * 1.5 + k) + .03 * sin(t * 2.3 + k * 2), rock = (k) => .035 * sin(t * 1.3 + k);
  // On the chair, breathing.
  { const q = sling(.33), b = .012 * sin(t * 1.9), c = spin(CHAIR_TURN), Z = [0, q.dy, q.dz], Y = [0, q.dz, -q.dy], col = (v) => times(c, v); const at = add(CHAIR, times(c, [0, q.y + Y[1] * (.10 + b), q.z + Y[2] * (.10 + b)])); put("shift", "blue", at[0], at[2], 0, { y: at[1], turn: [...col([1, 0, 0]), ...col(Y), ...col(Z)] }); }
  // One turns over to be done on the other side.
  { const a = step(1.55, 2.05, t) * .50 + step(2.05, 2.42, t) * .52 - .02 * step(2.42, 2.55, t); put("S", "cream", 2.7 + 1.5 * a, 10.2, -.25, { roll: -PI * a }); }
  if (t < TOWEL) put("return", "red", 9.4, 6.0, -.22);
  else if (t < BACK) {                                                                      // called to the office: it sinks, it goes, it is pressed
    const sigh = step(15.25, 15.7, t) - step(15.95, 16.05, t), go = [16.05, 16.5, 16.95], way = [[6.4, 6.2], [6.9, 3.2], [6.3, .3], [0, 0]].map(([a, b]) => [HOME[0] + a, HOME[2] + b]); let [x, z] = way[0], lift = 0, y = 0, squash = .20 * sigh, pitch = -.05 * sigh;
    go.forEach((at, i) => { const p = ramp(t, at, at + .36); if (t >= at) { [x, z] = mix(way[i], way[i + 1], p); lift = HOP(t, at, .36, [1.1, 1.3, 2.9][i]); y = i === 2 ? HOME[1] * p : 0; pitch = -.16 * sin(p * TAU) ; } squash += .12 * exp(-(((t - at - .40) / .045) ** 2)) + .10 * exp(-(((t - at + .02) / .04) ** 2)); });
    const down = t < 17.3 ? 0 : .10 * step(17.31, 17.36, t) + .30 * (step(PRESS - .05, PRESS, t) - step(PRESS + .10, PRESS + .17, t)); put("return", "red", x, z, 0, { y: y - down, lift, press: t > 17.3 ? 0 : squash, pitch });
  } else {                                                                                  // back, and over on its back
    const go = [BACK + .10, BACK + .46], p = go.reduce((s, at) => s + ramp(t, at, at + .32) / 2, 0), over = step(BACK + 1.0, BACK + 1.34, t) * .55 + step(BACK + 1.34, BACK + 1.56, t) * .45, lift = go.reduce((s, at) => s + HOP(t, at, .32, 1.2), 0); let squash = 0; for (const at of go) squash += .12 * exp(-(((t - at - .36) / .045) ** 2)); squash += .10 * (step(BACK + .82, BACK + .95, t) - step(BACK + .97, BACK + 1.02, t));
    put("return", "red", mix(3.4, 9.4, p), mix(4.6, 6.8, p), -.22, { lift, press: squash, pitch: PI * over });
  }
  put("O", "cream", 4.6, 13.2, .35); put("K", "cream", 6.7, 14.0, .12);
  put("7", "mint", -5.0, 12.0, .7, { pitch: -PI / 2 + .16 });
  // The rim. It has been told that it is quiet here.
  if (t < SPLASH + .07) {
    const nudge = .32 * step(8.35, 8.43, t) + .34 * step(8.72, 8.80, t), T = t - JUMP, crouch = .20 * step(JUMP - .22, JUMP - .05, t) * (1 - step(JUMP - .03, JUMP + .02, t)), p = clamp(T / FALL), lean = .15 * step(8.35, 8.43, t) + .15 * step(8.72, 8.80, t);
    put("caps", "pink", mix(RIM[0], HOLE[0], p), T < 0 ? RIM[1] - nudge : mix(RIM[1] - .66, HOLE[1], p), -2.55, { lamp: step(8.92, 8.94, t), press: crouch, pitch: T < 0 ? lean : lean + p * 5.6, lift: T < 0 ? 0 : sqrt(2 * G * UP) * T - G / 2 * T * T });
  } else if (t > BACK) put("caps", "pink", 2.6 + .15 * (t - BACK), -5.2, 0, { turn: spin(.5, rock(7), rock(8)), afloat: 1, y: LEVEL - .38 + bob(7), lamp: 1, damp: 1 });
  if (t >= EDGE) { const T = t - SPLASH, jolt = (d) => T > d ? .55 * exp(-(T - d) * 5) * sin((T - d) * 13) : 0; put("H", "cream", RIM[0] + 4.6, 2.2, -2.75, { pitch: -abs(jolt(.12)), lift: T > .1 ? HOP(T, .1, .26, .7) : 0, damp: T > .4 ? .7 : 0 }); put("A", "cream", RIM[0] + 7.1, 1.7, -2.95, { pitch: -abs(jolt(.22)), lift: T > .2 ? HOP(T, .2, .22, .4) : 0, damp: T > .4 ? .7 : 0 }); }
  // The towel. Tab makes room; Q comes, and so U comes too.
  if (t > TOWEL - .1) {
    const y = PILE - .04, wet = { y, drops: 1, damp: .5 }, room = step(ROOM, ROOM + .09, t) * .5 + step(ROOM + .2, ROOM + .3, t) * .5;
    put("M", "cream", 12.3, 19.3, .10, wet); put("tab", "blue", mix(18.4, 15.7, room), 19.0, .03 - .10 * room, { y, drops: 2, damp: .5, lift: .25 * (HOP(t, ROOM, .09, 1) + HOP(t, ROOM + .2, .1, 1)) }); put("B", "cream", 24.0, 19.2, -.06, { ...wet, roll: PI }); put("E", "cream", 27.0, 18.8, .16, wet);
    ["Q", "U"].forEach((n, i) => { const at = QU[i], x1 = [19.0, 21.3][i], hops = [0, .34, .68], p = hops.reduce((s, d) => s + ramp(t, at + d, at + d + .28) / 3, 0); let sq = 0, lift = 0; for (const d of hops) { lift += HOP(t, at + d, .28, 1.5); sq += .15 * exp(-(((t - at - d - .315) / .035) ** 2)); } if (t > at - .1) put(n, "cream", mix([12.2, 13.6][i], x1, p * p), mix(36, 19.2, p), -.3 * (1 - p) + [-.05, .07][i], { ...wet, damp: 1, lift, press: sq, pitch: -.2 * sin(p * 3 * TAU) * (p < 1) }); });
    // The arrows play. Each can only push one way.
    const beat = (t - TOWEL) / .8 + .15, side = floor(beat) % 2, p = beat % 1, x = side ? mix(28.4, 20.9, p) : mix(20.9, 28.4, p), hit = (want) => floor(beat) % 2 === want ? exp(-p * 9) : 0;
    put("right", "yellow", 19.5 + .55 * hit(0), 26.2, .05, { y }); put("left", "yellow", 29.8 - .55 * hit(1), 26.0, -.08, { y }); put("up", "yellow", 24.6, 26.1, .12, { y, lift: 1.9 * max(0, 1 - ((p - .5) / .30) ** 2), press: .12 * exp(-(((p - .16) / .03) ** 2)) + .14 * exp(-(((p - .84) / .03) ** 2)) }); put("down", "yellow", 24.9, 29.4, -.1, { y });
    list.berry = [x, y + .5 + .12 * sin(p * PI * 3) ** 2, 26.1, x];
  }
  // Afloat.
  const drift = POOL + 2, sx = -1.2 + .95 * (t - drift), sz = (t < POOL || t >= BACK ? -12.2 : -19.6) + .22 * (t - drift), sy = -.30 + .05 * (t - drift), T = spin(sy, rock(1) * .5, rock(2) * .25);
  put("space", "yellow", sx, sz, 0, { turn: T, afloat: 1, y: LEVEL - .42 + bob(0) * .5 }); { const m = spin(sy + .5, rock(1) * .5, rock(2) * .25); const o = times(T, [1.9, TALL + .20, 0]); put("Z", "cream", sx + o[0], sz + o[2], 0, { turn: m, afloat: 1, y: LEVEL - .42 + bob(0) * .5 + o[1] }); }
  put("esc", "red", 15 + .12 * t, -50 - .3 * t, .5 + .05 * t, { turn: spin(.5 + .06 * t, rock(4), rock(5)), afloat: 1, y: LEVEL - .35 + bob(4) });
  return list;
}

// ---------------------------------------------------------------- the shots

const from = (eye, to, wide, rest = {}) => { const ahead = unit(sub(to, eye)), right = unit(cross(ahead, rest.north ?? [0, 1, 0])); return { eye, ahead, up: cross(right, ahead), half: tan(wide * PI / 360), focus: hypot(...sub(to, eye)), roof: [999, 1], ...rest }; };
function shot(t) {
  if (t < POOL) { const p = t / POOL; return from([mix(7.4, 6.2, p), 24, 45], [1.9, 3.3, 3.6], 28.5, { open: .55, mid: [1, 0, 2], reach: 17, spot: [0, -14, 60] }); }
  if (t < EDGE) { const p = (t - POOL) / (EDGE - POOL); return from([.6, 27, -13.5], [.4, LEVEL, mix(-23.9, -24.4, p)], 38, { open: .35, mid: [0, LEVEL, -20], reach: 17, spot: [0, -21, 36] }); }
  if (t < TOWEL) return from([-30.5, 9.6, -17.5], [-13.0, 3.9, -1.4], 38, { open: .45, focus: 24.5, mid: [-13, 0, -2], reach: 15, spot: [-14, -10, 40] });
  if (t < DESK) { const p = (t - TOWEL) / (DESK - TOWEL); return from([mix(21.0, 21.8, p), 33, 47], [21.6, 0, 19.6], 29, { open: .5, mid: [21, 0, 21], reach: 17, spot: [20, -14, 40] }); }
  if (t < BACK) { const p = (t - DESK) / (BACK - DESK); return from([HOME[0] + mix(9.5, 8.8, p), 18, 42], [HOME[0] - 1.6, 3.6, 11.5], 34, { open: .27, focus: 33.7, bright: .47, mid: [HOME[0] - 2, 0, 14], reach: 18, spot: [-60, -14, 40], roof: [-(HOME[0] - 4.2 - 21.4), -1] }); }
  { const p = soft((t - BACK) / 3.2); return from([4, mix(38, 40, p), 62], [2.2, 0, -2.5], 31, { open: .6, focus: 72, mid: [0, 0, 0], reach: 24, spot: [0, -18, 70] }); }
}

const things = {}, solid = (name, mesh, many) => { things[name] = load(mesh, many); };
for (const u of [1, 1.25, 1.5, 1.75, 2.25]) solid(u, cap(u)); solid(6.25, cap(6.25, .20)); solid("chair", chair()); solid("hat", hat()); solid("olive", olive()); solid("deck", deck()); solid("water", sheetOf(-420, -420, 420, 0, LEVEL, 0)); solid("berry", ball(32, 15)); solid("crown", crown());
{                                                                                      // the office: a case, and a switch for every key that is not there
  const c = net(); block(c, [-15.3, 0, -5.8], [15.3, .95, 5.8], 14, .12); block(c, [-14.4, .9, -4.9], [14.4, 1.0, 4.9], 11); solid("case", c); const many = [];
  [[...Array(13).fill(1), 2], [1.5, ...Array(12).fill(1), 1.5], [1.75, ...Array(11).fill(1), 2.25], [2.25, ...Array(10).fill(1), 2.75], [1.25, 1.25, 1.25, 6.25, 1.25, 1.25, 1.25, 1.25]].forEach((row, j) => { let x = -7.5; for (const u of row) { many.push((x + u / 2) * PITCH, .98, (j - 2) * PITCH, 1, 0, 0, 0, 0); x += u; } }); solid("switch", switch_(), many);
  const r = dice(21), spray = []; for (let i = 0; i < 1100; i++) { const a = r() * TAU, out = 1.2 + 9 * r() ** 1.6, up = 10 + 27 * r() * (1 - out / 14), late = i < 860 ? .02 + .22 * r() : .3 + .2 * r(); spray.push(HOLE[0] + 1.3 * cos(a), LEVEL, HOLE[1] + 1.3 * sin(a), .025 + .21 * r() ** 4, i < 860 ? out * cos(a) : 1.2 * cos(a), i < 860 ? up : 14 + 12 * r(), i < 860 ? out * sin(a) : 1.2 * sin(a), late); } solid("spray", ball(12, 13), spray);
}
{
  const r = dice(77), many = []; for (let z = 0; z < CLOTH[3]; z += .125) for (let x = 0; x < CLOTH[2]; x += .135) many.push(CLOTH[0] + x + r() * .05, .06, CLOTH[1] + z + r() * .05, r(), (r() - .5) * 1.7, PILE * (.70 + .42 * r()), (r() - .5) * .5, (r() - .5) * .5); solid("terry", tuft(), many);
  solid("cloth", sheetOf(CLOTH[0] - .1, CLOTH[1] - .1, CLOTH[0] + CLOTH[2] + .2, CLOTH[1] + CLOTH[3] + .2, .08, 9));
  const sand = []; for (let i = 0; i < 900; i++) { const a = r() * TAU, d = 1 + 26 * r() ** 1.5, s = .018 + .035 * r() ** 2; sand.push(CLOTH[0] + d * cos(a) - 6, s * .7, 13 + d * sin(a) * .6, s, 1, .8 + .4 * r(), .8 + .5 * r(), r()); } solid("sand", ball(8, 14), sand);
  const beads = (n, w) => { const out = [], got = []; for (let i = 0; i < n * 30 && got.length < n; i++) { const x = (r() - .5) * w, z = (r() - .5) * 1.1, s = .035 + .15 * r() ** 2.4; if (w > 1.2 && x < .1 && z > -.1) continue; if (got.some((g) => hypot(g[0] - x, g[1] - z) < (g[2] + s) * 1.1)) continue; got.push([x, z, s]); const k = max(abs(x) / (w / 2 + .1), abs(z) / .62); out.push(x, TALL - .08 * (1 - k * k) - .01, z, s, r(), 0, 0, .35 + 1.2 * s * 5 + .3 * r()); } return out; };
  solid("beads1", ball(16, 13), beads(16, 1.1)); solid("beads2", ball(16, 13), beads(22, 1.8));
}
{ const n = 1000, P = new Float32Array((n + 1) ** 2 * 3), T = new Uint32Array(n * n * 6); for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P[k++] = i / n - .5; P[k++] = 0; P[k++] = j / n - .5; } for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; T.set([a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1], k); k += 6; } solid("grid", { P, N: [], X: [], T }); gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2); }

const dropA = board(2048, 2048, 0, gl.DEPTH_COMPONENT32F), dropB = board(1024, 1024, 1, gl.DEPTH_COMPONENT32F), twin = board(W / 2, H / 2, 2, gl.RGBA16F, true), look = board(W, H, 3, gl.RGBA16F, true), film = board(W, H, 4, gl.RGBA32F), light = board(1536, 1536, 5, gl.RGBA16F), below = board(W, H, 9, gl.RGBA16F, true), glow = board(W / 4, H / 4, 8, gl.RGBA16F, false, 7), empty = gl.createVertexArray();
// The tiles of the pool: glass, two centimetres each, no two dyed alike.
{
  const n = 16, S = 2048, g = new OffscreenCanvas(S, S).getContext("2d"), r = dice(5), q = S / n; g.fillStyle = "#cfdcd6"; g.fillRect(0, 0, S, S); const dyes = ["#4fc8cc", "#68d2d4", "#39b6c4", "#86dfdc", "#45bfca", "#aeeae2", "#2b9fbe", "#60ced0", "#eaf6ee"];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const d = dyes[floor(r() ** 1.35 * dyes.length)], x = i * q + 5 + r() * 3, y = j * q + 5 + r() * 3, w = q - 13; g.fillStyle = d; g.beginPath(); g.roundRect(x, y, w, w, 9); g.fill(); g.save(); g.clip(); for (let k = 0; k < 26; k++) { g.globalAlpha = .05; g.fillStyle = r() > .5 ? "#fff" : "#04506a"; g.beginPath(); g.ellipse(x + r() * w, y + r() * w, 6 + 40 * r(), 5 + 18 * r(), r() * 3, 0, TAU); g.fill(); } g.globalAlpha = .5; g.lineWidth = 4; g.strokeStyle = "#e9fff8"; g.beginPath(); g.moveTo(x + 4, y + w - 6); g.lineTo(x + 4, y + 4); g.lineTo(x + w - 6, y + 4); g.stroke(); g.globalAlpha = .35; g.strokeStyle = "#0b5468"; g.beginPath(); g.moveTo(x + w - 2, y + 6); g.lineTo(x + w - 2, y + w - 2); g.lineTo(x + 6, y + w - 2); g.stroke(); g.restore(); }
  const send = (unit, c, format, wrap) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, format, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, wrap); };
  send(7, g.canvas, gl.SRGB8_ALPHA8, gl.REPEAT); send(10, sheet, gl.RGBA, gl.CLAMP_TO_EDGE);
}
const type = new OffscreenCanvas(W, H), ink = type.getContext("2d"); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

// ---------------------------------------------------------------- one frame

const halton = (i, b) => { let f = 1, r = 0; for (i++; i; i = floor(i / b)) { f /= b; r += f * (i % b); } return r; };
const ONE = [1, 0, 0, 0, 1, 0, 0, 0, 1], NOON = unit([-.52, 1.12, -.40]), LOOKS = 64;
const frameOf = (z) => { const x = unit(cross(abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)); return [x, cross(z, x), z]; };
const hatTurn = (t) => { const a = .16 * sin(t * .55), p = unit(cross(HAT_UP, [0, 0, 1])), q = cross(p, HAT_UP), x = add(p.map((v) => v * cos(a)), q, sin(a)); return [x, HAT_UP, cross(x, HAT_UP)]; };   // a breath of air turns the umbrella a little
function scene(t, k) {                                                                 // everything that is there, as [material, net, what it is]
  const out = [], plain = { at: [0, 0, 0], turn: ONE, size: [1, 1, 1], many: 0, since: 0, dry: 0 };
  const near = (at, r = 0) => hypot(at[0] - k.mid[0], at[2] - k.mid[2]) < k.reach * 2.4 + r;
  const keys_ = keysAt(t); for (const q of keys_) if (near(q.at) || q.name === "esc") out.push(["key", q.u, { ...plain, ...q, mark: marks[q.name], seed: q.name.charCodeAt(0) * .37 % 7 }]);
  if (near(CHAIR)) { out.push(["thing", "chair", { ...plain, at: CHAIR, turn: spin(CHAIR_TURN), paint: [1, 1, 1] }], ["thing", "olive", { ...plain, at: OLIVE, turn: spin(.4, .1, .06), size: [.98, .80, .90], paint: [1, 1, 1] }]);
    const [x, y, z] = hatTurn(t); out.push(["thing", "hat", { ...plain, at: hatAt, turn: [...x, ...y, ...z], paint: [1, 1, 1], sheer: 1 }]); }
  if (near([CLOTH[0] + 12, 0, CLOTH[1] + 10], 14)) out.push(["terry", "terry", { ...plain, many: 1, dry_: 1 }], ["terry", "cloth", { ...plain, dry_: 1 }]);
  if (near(BOARD)) { out.push(["thing", "case", { ...plain, at: BOARD, paint: [.62, .74, .70] }], ["thing", "switch", { ...plain, at: BOARD, many: 3, paint: linear("#f59fae") }]); }
  if (keys_.berry && near(keys_.berry)) out.push(["thing", "berry", { ...plain, at: keys_.berry.slice(0, 3), turn: spin(.3, 0, -keys_.berry[3] / .52), size: [.52, .50, .52], paint: [.62, .012, .02] }]);
  for (const q of keys_) if (q.drops && near(q.at)) out.push(["wet", "beads" + q.drops, { ...plain, at: q.at, turn: q.turn, many: 5, dry: .42 * (t - TOWEL) - .1, lies: 1, paint: q.paint, dry_: 1 }]);
  if (t > SPLASH && t < TOWEL) for (const n of ["spray", "crown"]) if (n === "spray" || t < SPLASH + .62) out.push(["wet", n, { ...plain, many: n === "spray" ? 2 : 0, since: t - SPLASH, hole: [HOLE[0], LEVEL, HOLE[1]], lies: 0, paint: [1, 1, 1], many_: n === "spray" ? 1 : 0, last: 1 }]);
  out.push(["thing", "sand", { ...plain, many: 4, paint: [.80, .64, .42], dry_: 1 }]);
  return out;
}
function render(t) {
  const k = shot(t), right = cross(k.ahead, k.up), floating = keysAt(t).filter((q) => q.at[1] < LEVEL + .2 && q.at[2] < 0).slice(0, 4), four = (f) => [0, 1, 2, 3].flatMap((i) => floating[i] ? f(floating[i]) : [0, 0, 0, 0]);
  const all = { dropA: 0, dropB: 1, twin: 2, net: 5, tiles: 7, below: 9, sheet: 10, screen: [W, H], eye: k.eye, right, right_: right, up_: k.up, up: k.up, ahead: k.ahead, shift: k.shift ?? [0, 0], mid: k.mid, reach: k.reach, spot: [...k.spot, 0], roof: k.roof, now: t, now_: t, calm: k.calm ?? 1, hatAt, hatUp: hypot(...sub(k.mid, CHAIR)) < 60 ? HAT_UP : [0, 0, 0], hatX: hatTurn(t)[0],
    floats: four((q) => [q.at[0], q.at[2], wideOf(q.u) / 2 - .06, wideOf(1) / 2 - .06]), turns: four((q) => { const l = hypot(q.turn[0], q.turn[2]); return [q.turn[0] / l, q.turn[2] / l, 0, 0]; }), rings_: [HOLE[0], HOLE[1], t > SPLASH ? t - SPLASH : 0, .17, HOLE[0], HOLE[1], t > SPLASH + .55 ? t - SPLASH - .55 : 0, .08, 0, 0, 0, 0], cloth: CLOTH, puddle: t > SPLASH + .25 && t < TOWEL ? [RIM[0] + 1, 1.5, 2.2 * step(SPLASH + .25, SPLASH + .7, t), 6 * step(SPLASH + .3, SPLASH + .8, t)] : t > TOWEL && t < DESK ? [15, 6, 0, 9] : [0, 0, 0, 0], stir: t > SPLASH && t < TOWEL ? .92 * step(SPLASH, SPLASH + .25, t) * exp(-(t - SPLASH) * .22) : 0, dryness: t > TOWEL ? ramp(t, TOWEL - 1, DESK + 2) : 0, hole: [0, 0, 0], since: 0 };
  all.turns = all.turns.map((v, i) => i % 4 === 1 ? -v : v);
  gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clearDepth(1); gl.clearColor(0, 0, 0, 0);
  const shadow = (board_, list, [X, Y, Z], thin) => { into(board_); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); drop(all, { sunX: X, sunY: Y, sunZ: Z }); for (const [m, n, set] of list) if (!(thin && set.sheer) && !(!thin && n === "terry") && m !== "wet") { drop(set); things[n](); } drop({ at: [0, 0, 0], turn: ONE, size: [1, 1, 1], many: 0 }); if (k.mid[2] < 30) things.deck(); gl.disable(gl.POLYGON_OFFSET_FILL); };
  // The net of light first, once.
  { const list = scene(t + 1 / 120, k), S = frameOf(NOON); shadow(dropA, list, S, true); into(light); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); cast(all, { key: NOON, sunX: S[0], sunY: S[1], sunZ: S[2], dot_: (k.spot[2] / light.w) ** 2 }); things.grid(); gl.disable(gl.BLEND); }
  into(film); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < LOOKS; i++) {
    const r = sqrt((i + .5) / LOOKS) * k.open, a = i * 2.39996, u = halton(i, 2), v = halton(i, 3), f = halton(i, 5), g = halton(i, 7), S0 = frameOf(NOON), d = sqrt(u) * .009, now = t + halton(i, 17) / 60;
    const key = unit(add(add(NOON, S0[0], d * cos(v * TAU)), S0[1], d * sin(v * TAU))), ring = sqrt(1 - f * f), sky = [ring * cos(g * TAU), f, ring * sin(g * TAU)], S = frameOf(key), A = frameOf(sky);
    Object.assign(all, { hatX: hatTurn(now)[0], lens: [r * cos(a), r * sin(a), k.focus, k.half], jig: [(halton(i, 11) - .5) * 2 / W, (halton(i, 13) - .5) * 2 / H], key, sky, shake: [(halton(i, 11) - .5) * 3 / light.w, (halton(i, 13) - .5) * 3 / light.w], sunX: S[0], sunY: S[1], sunZ: S[2], skyX: A[0], skyY: A[1], skyZ: A[2], now, now_: now });
    const list = scene(now, k); shadow(dropA, list, S, true); shadow(dropB, list, A, false);
    const draw = (mode, which) => { let last = ""; for (const [m, n, set] of list) { if (!which(set, n)) continue; if (m !== last) { mats[m](all, { mode }); last = m; } mats[m](set); things[n](); } };
    into(twin); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(1, (s) => !s.dry_);
    into(below); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); draw(2, (s) => s.at[1] < LEVEL + .3 && s.at[2] < 0);
    into(look); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty); back(all); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
    draw(0, (s) => !s.last); const flat = { at: [0, 0, 0], turn: ONE, size: [1, 1, 1], many: 0, mode: 0 }; mats.deck(all, flat); things.deck(); mats.water(all, flat); things.water();
    if (list.some(([, , s]) => s.last)) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, look.frame); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, below.frame); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); into(look); draw(0, (s) => s.last); }
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); into(film); gl.bindVertexArray(empty); sum({ from: 3, part: 1 / LOOKS }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
    if (i % 8 === 7) gl.finish();
  }
  into(glow); gl.bindVertexArray(empty); copy({ from: 4 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE8); gl.generateMipmap(gl.TEXTURE_2D);
}

// ---------------------------------------------------------------- the words

const FACE = "Futura", DARK = "#17255a", PALE = "#fffaf0", RED = "#e2412c", SIZE = 74, LEAD = 86, LEFT = 66, HIGH = 128;
// What is said, word by word, as [when, word]. "/" starts a line. A third number is when it is taken back.
const SAYS = [
  { from: 0, till: POOL, ink: PALE, words: [[-.35, "Hi"], [-.1, "Marta."], [.75, "I"], [.88, "am"], [1.02, "typing"], "/", [1.32, "this"], [1.62, "as"], [1.75, "fast"], [2.1, "as"], [2.22, "I"], [2.38, "can."]] },
  { from: POOL, till: EDGE, ink: PALE, words: [[POOL + .15, "You"], [POOL + .28, "will"], [POOL + .42, "have"], [POOL + .6, "it"], [POOL + .82, "on"], "/", [POOL + .95, "Tuesday,", 6.3], [POOL + 1.5, "no,", 6.3], [POOL + 1.85, "Wednesday."]] },
  { from: EDGE, till: TOWEL, ink: DARK, words: [[EDGE + .2, "It"], [EDGE + .32, "is"], [EDGE + .46, "very"], [EDGE + .72, "quiet"], [EDGE + 1.02, "here."]] },
  { from: TOWEL, till: DESK, ink: DARK, words: [[TOWEL + .2, "The"], [TOWEL + .34, "whole"], [TOWEL + .6, "team"], [TOWEL + .86, "is"], [TOWEL + 1.0, "on"], [TOWEL + 1.14, "it."]] },
  { from: DESK, till: PRESS + .26, ink: PALE, gone: PRESS, size: 47, lead: 58, high: 104, still: 1, words: "Hi Marta. I am typing this as fast as I can. / You will have it on Wednesday. It is very / quiet here. The whole team is on it.".split(" ").map((w) => w === "/" ? w : [0, w]) },
  { from: BACK, till: 99, ink: PALE, words: [[BACK + 1.6, "Sent"], [BACK + 1.6, "from"], [BACK + 1.6, "my"], [BACK + 1.6, "desk."]], quiet: 1 },
];
function say(t) {
  ink.clearRect(0, 0, W, H); ink.textBaseline = "alphabetic"; ink.textAlign = "left"; const s = SAYS.find((s) => t >= s.from && t < s.till);
  const plate = t < POOL || t >= BACK, name = () => { ink.fillStyle = DARK; ink.font = `bold 46px ${FACE}`; ink.fillText("Easier Said", LEFT, 960); ink.font = `500 40px ${FACE}`; ink.fillText(t < POOL ? "Dictation. You talk, it types." : "Dictation.", LEFT, 1012); };
  const words = s ? s.words.filter((w) => w !== "/" && t >= w[0]).filter((w) => !(w[2] && t > w[2] + .45)).map((w) => w[1]).join(" ") : "";
  stage.says([words, plate ? `Easier Said ${t < POOL ? "Dictation. You talk, it types." : "Dictation."}` : ""].join(" ").trim(), () => {
    if (plate) name();
    if (!s) return; const size = s.size ?? SIZE; ink.font = `500 ${size}px ${FACE}`; const gap = ink.measureText(" ").width; let x = LEFT, y = (s.high ?? HIGH) - (t > s.gone ? 330 * ((t - s.gone) / .24) ** 2 : 0), cx = x, cy = y, last = -9;
    for (const w of s.words) { if (w === "/") { x = LEFT; y += s.lead ?? LEAD; continue; } const [at, text, gone] = w; if (t < at) break;
      const long = ink.measureText(text).width, shut = gone ? step(gone + .22, gone + .45, t) : 0, pale = s.quiet ? clamp((t - at) / .2) : s.still ? 1 : .62 + .38 * step(at + .12, at + .34, t);
      if (shut < 1) { ink.save(); if (shut) { ink.beginPath(); ink.rect(x - 4, y - size, long * (1 - shut) + 4, size * 1.4); ink.clip(); } ink.globalAlpha = pale * (1 - shut) * (gone && t > gone ? .75 : 1); ink.fillStyle = s.ink; ink.fillText(text, x, y); if (gone && t > gone) { ink.globalAlpha = 1 - shut; ink.fillStyle = s.ink; ink.fillRect(x - 6, y - size * .30, (long + 12) * clamp((t - gone) / .14), 6); } ink.restore(); }
      x += (long + gap) * (1 - shut); cx = x; cy = y; last = at; }
    // The voice: a caret that stands up a little with every word.
    if (!s.quiet) { const loud = s.still ? 0 : exp(-(((t - last - .09) / .10) ** 2)), h = size * (.86 + .30 * loud), on = t - last < .7 || (t * 1.6) % 1 < .6; if (on) { ink.fillStyle = RED; ink.beginPath(); ink.roundRect(cx - gap * .45, cy - size * .33 - h / 2, 7, h, 3.5); ink.fill(); } }
  });
}
stage.draw((t) => {
  render(t); say(t); gl.activeTexture(gl.TEXTURE6); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  into(null); gl.bindVertexArray(empty); develop({ from: 4, glow: 8, words: 6, seed: floor(t * stage.fps + .01) % 97 + 1, bright: shot(t).bright ?? .47 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});
