// ---------------------------------------------------------------- shapes

// A skin over a grid of points. `close` joins the last column to the first. Normals come from the faces around a point.
function woven(cols, rows, f, { close = true, paint = null, lids = false } = {}) {
  const n = close ? cols : cols + 1, P = [], v = [], tri = []; for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) P.push(f(i / cols, j / rows, i, j));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; tri.push(a, c, b, b, c, d); }
  if (lids) for (const j of [0, rows]) { const k = P.length, r = P.slice(j * n, j * n + n); P.push(r.reduce((s, p) => add(s, p, 1 / n), [0, 0, 0])); for (let i = 0; i < cols; i++) j ? tri.push(k, j * n + (i + 1) % n, j * n + i) : tri.push(k, i, (i + 1) % n); }
  return knit(P, tri, paint);
}
function knit(P, tri, paint) { const N = P.map(() => [0, 0, 0]); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]], m = cross(sub(P[b], P[a]), sub(P[c], P[a])); for (const k of [a, b, c]) for (let q = 0; q < 3; q++) N[k][q] += m[q]; } const v = []; P.forEach((p, i) => { const m = unit(N[i]), c = paint ? paint(p, i) : [-1, -1, -1, 0]; v.push(...p, ...m, ...c); }); return { v, tri }; }
const made = (s) => mesh(s.v, s.tri), join = (...s) => { const v = [], tri = []; for (const a of s) { const k = v.length / 10; for (const x of a.v) v.push(x); for (const x of a.tri) tri.push(x + k); } return { v, tri }; };

// A box with soft edges: rings of a rounded oblong from the foot to the top. `lean` draws the top in, `dish` hollows it.
function block(w, h, d, { r = .06, edge = .03, lean = 0, dish = 0, n = 48 } = {}) {
  const ring = []; for (let k = 0; k <= 5; k++) { const a = k / 5 * Math.PI / 2; ring.push([edge * (1 - Math.sin(a)), edge * (1 - Math.cos(a))]); } for (let k = 0; k <= 7; k++) { const a = k / 7 * Math.PI / 2; ring.push([lean + edge * (1 - Math.cos(a)), h - edge * (1 - Math.sin(a))]); }
  const top = ring.length, steps = 8; for (let k = 1; k <= steps; k++) ring.push([lean + edge, h, 1 - k / steps]);
  const s = woven(n, ring.length - 1, (u, _, i, j) => { const [inset, y, k = 1] = ring[j], a = w / 2 - inset, b = d / 2 - inset, c = Math.max(.004, r - inset * .35), q = (i + .5) / n * 4, side = Math.floor(q), f = (q - side) * Math.PI / 2, mid = [[a - c, b - c], [-a + c, b - c], [-a + c, -b + c], [a - c, -b + c]][side], t = side * Math.PI / 2 + f; let x = mid[0] + Math.cos(t) * c, z = mid[1] + Math.sin(t) * c; x *= k; z *= k; return [x, y - (j >= top ? dish * (1 - k * k) : 0), z]; });
  return s;
}
const lathe = (profile, n = 72, more) => woven(n, profile.length - 1, (u, _, i, j) => { const a = u * TAU, [r, y] = profile[j]; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, more);
const ball = (r, n = 40, f = (p) => p, paint) => woven(n, n / 2, (u, w) => { const a = u * TAU, b = w * Math.PI; return f([Math.cos(a) * Math.sin(b) * r, -Math.cos(b) * r, Math.sin(a) * Math.sin(b) * r], u, w); }, { paint });
const wavy = (a, seed) => { let s = 0; for (let k = 2; k < 7; k++) s += Math.sin(a * k + hash(seed, k) * TAU) / k; return s; };
const lump = (p, f, seed) => Math.sin(p[0] * f + seed) * Math.sin(p[1] * f * 1.13 + seed * 2.1) * Math.sin(p[2] * f * .93 + seed * .7);

// ---------------------------------------------------------------- the keyboard

const KEYH = .46, KEYS = {}; for (const w of [1, 1.25, 1.5, 1.75, 2, 2.25, 6.25]) KEYS[w] = made(block(w - .07, KEYH, .93, { r: .12, edge: .055, lean: .115, dish: .035, n: 64 }));
const HERO = KEYS[1.5];
const LINES = [[["undo", 1.5], ["f1", 1], ["f2", 1], ["f3", 1], ["f4", 1], ["f5", 1], ["f6", 1], ["f7", 1], ["f8", 1], ["f9", 1], ["f10", 1], ["f11", 1], ["f12", 1]], [..."`1234567890-="].map((c) => [c, 1]).concat([["back", 2]]), [["tab", 1.5], ...[..."qwertyuiop[]"].map((c) => [c, 1]), ["\\", 1.5]], [["caps", 1.75], ...[..."asdfghjkl;'"].map((c) => [c, 1]), ["enter", 2.25]], [["shift", 2.25], ...[..."zxcvbnm,./"].map((c) => [c, 1]), ["up", 1.75]], [["fn", 1.25], ["ctrl", 1.25], ["alt", 1.25], [" ", 6.25], ["alt", 1.25], ["left", 1], ["down", 1], ["right", 1.75]]];
const BOARD = [], SPOT = {}; LINES.forEach((line, j) => { let x = 0; line.forEach(([c, w]) => { const k = { c, w, x: x + w / 2, z: j * 1 + (j ? .28 : 0), j }; x += w; BOARD.push(k); SPOT[c] ??= k; }); });
const MARKS = [...new Set(BOARD.map((k) => k.c))], markOf = (c) => MARKS.indexOf(c);
function drawMarks() { // what is printed on the keys, 8 by 8
  const c = document.createElement("canvas"), S = 256; c.width = c.height = S * 8; const k = c.getContext("2d"); k.fillStyle = k.strokeStyle = "#000"; k.textAlign = "center"; k.textBaseline = "middle"; const arrows = { up: "↑", down: "↓", left: "←", right: "→" };
  MARKS.forEach((m, i) => { k.save(); k.translate((i % 8 + .5) * S, (Math.floor(i / 8) + .5) * S);
    if (m === "undo") { k.lineWidth = 25; k.lineCap = k.lineJoin = "round"; k.beginPath(); k.moveTo(-64, -26); k.lineTo(22, -26); k.arc(22, 24, 50, -Math.PI / 2, Math.PI / 2); k.lineTo(-34, 74); k.stroke(); k.beginPath(); k.moveTo(-30, -66); k.lineTo(-70, -26); k.lineTo(-30, 14); k.stroke(); }
    else if (m !== " ") { const long = m.length > 1 && !arrows[m]; k.font = `${long ? 500 : 600} ${long ? 62 : 118}px Work`; k.fillText(arrows[m] || (long ? m : m.toUpperCase()), 0, 6); } k.restore(); });
  marksT = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, marksT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8);
}
const CASE = made(block(15.7, .62, 7.0, { r: .35, edge: .10, n: 64 })), PLATE = made(block(15.2, .10, 6.5, { r: .15, edge: .02 })), STEM = made(join(block(.16, .30, .52, { r: .02, edge: .02 }), block(.52, .30, .16, { r: .02, edge: .02 }), block(.74, .16, .74, { r: .1, edge: .04 })));

// ---------------------------------------------------------------- ice cream

const RED = hex("#e8402a"), INKY = hex("#2a2420"), CREAM = hex("#f3ead9");
const grid = (u, w) => { const a = Math.abs(((u * 13 + w * 5.5) % 1 + 1) % 1 - .5), b = Math.abs(((u * 13 - w * 5.5) % 1 + 1) % 1 - .5); return Math.max(0, 1 - Math.min(a, b) * 6.5); };
const CONE = made(woven(200, 120, (u, w) => { const a = u * TAU, r = mix(.05, .50, w) + grid(u, w) * .020 + (w > .93 ? .012 : 0); return [Math.cos(a) * r, w * 1.75, Math.sin(a) * r]; }, { lids: true, paint: (p) => { const w = p[1] / 1.75, u = Math.atan2(p[2], p[0]) / TAU, k = grid(u, w); return [...between(hex("#c07a34"), hex("#eebb72"), k * .75 + .1), .6]; } }));
// The scoop is one skin that knows two shapes: a ball with a torn skirt, and what is left of it on the floor.
const SC = 88, SR = 50, scoopSkin = mesh(woven(SC, SR, (u, w) => [Math.cos(u * TAU) * Math.sin(w * Math.PI), -Math.cos(w * Math.PI), Math.sin(u * TAU)]).v, woven(SC, SR, () => [0, 0, 0]).tri);
function scoop(flatness, tall = 1) {
  const s = woven(SC, SR, (u, w) => { const a = u * TAU, b = w * Math.PI, d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)]; const skirt = Math.exp(-(((w - .27) / .055) ** 2)) * (.10 + .06 * wavy(a, 3) + .02 * Math.sin(a * 17)); let r = .60 * (1 + .035 * lump(d, 7, 1) + .022 * lump(d, 15, 4) + .012 * lump(d, 33, 2)) + skirt; const y = d[1] < -.45 ? -.45 + (d[1] + .45) * .25 : d[1], ballAt = [d[0] * r, y * .60 * tall + (r - .6) * d[1] * .5, d[2] * r];
    if (flatness <= 0) return ballAt; const q = Math.sin(w * Math.PI / 2), R = (1.12 + .26 * wavy(a, 9)), top = w >= .42 ? Math.min(1, (1 - w) / .58) : 1, rr = w < .42 ? R : R * Math.sin(top * Math.PI / 2) ** .8, hgt = w < .42 ? 0 : .30 * Math.max(0, Math.cos(top * Math.PI / 2)) ** .75 * (1 + .30 * lump([Math.cos(a) * rr * 2, 0.6, Math.sin(a) * rr * 2], 3, 5)) + .06 * Math.sin(Math.min(1, (1 - top) * 6) * Math.PI / 2) + .012 * lump([Math.cos(a) * rr, 1, Math.sin(a) * rr], 21, 3); return between(ballAt, [Math.cos(a) * rr, hgt, Math.sin(a) * rr], flatness).map((v, k) => k === 1 ? Math.max(v, .004) : v); }, { paint: (p, i) => [...between(hex("#f39bb1"), hex("#f8b9c6"), .5 + .5 * lump(p, 9, 2)).map((c, k) => hash(i, 7) > .985 ? hex("#b8274a")[k] : c), .5] });
  gl.bindBuffer(gl.ARRAY_BUFFER, scoopSkin.own); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s.v), gl.DYNAMIC_DRAW); return scoopSkin;
}
const CHERRY = made(ball(.17, 36, (p) => { const r = Math.hypot(p[0], p[2]); return [p[0], p[1] - (p[1] > 0 ? .10 * Math.exp(-r * r * 160) : 0), p[2]]; })), STALK = made(woven(10, 14, (u, w) => { const a = u * TAU, r = .014 + .012 * w ** 8; return [Math.cos(a) * r + .16 * w * w, w * .52, Math.sin(a) * r]; }));
const POST = made(lathe([[0, 0], [.76, 0], [.80, .02], [.82, .06], [.82, 1.02], [.80, 1.07], [.76, 1.09], [.21, 1.09], [.19, 1.07], [.18, .7], [0, .7]], 96));

// ---------------------------------------------------------------- the mug

// It is broken from the start. Every piece is a patch of the wall with its own thickness; at home the edges meet exactly.
const MUG = { r: .56, h: 1.14, thick: .062, round: 7, high: 4 }, SUB = 6, GU = MUG.round * SUB, GV = MUG.high * SUB;
const glaze = [...hex("#f2a7b5"), 0], glazeIn = [...hex("#f7efe4"), 0], clay = [...hex("#efe3d2"), 1];
const crackAt = (i, j) => { const I = Math.floor(i / SUB), J = Math.floor(j / SUB), a = (i - I * SUB) / SUB, b = (j - J * SUB) / SUB, corner = (x, y, k) => (y === 0 || y === MUG.high) ? (k ? 0 : (hash(((x % MUG.round) + 9 * y), 1) - .5) * .5) : (hash((x % MUG.round) + 9 * y, k + 1) - .5) * .85, w = (k) => mix(mix(corner(I, J, k), corner(I + 1, J, k), a), mix(corner(I, J + 1, k), corner(I + 1, J + 1, k), a), b), tiny = (k) => (hash((i % GU) + 61 * j, k + 5) - .5) * .28; const edgeV = j === 0 || j === GV; return [(i / SUB + w(0) + tiny(0)) / MUG.round, clamp((j / SUB + (edgeV ? 0 : w(1) + tiny(1))) / MUG.high)]; };
const wall = (u, v, deep) => { const a = u * TAU, belly = MUG.r * (1 - .10 * (1 - v) ** 6) - deep; return [Math.cos(a) * belly, v * MUG.h, Math.sin(a) * belly]; };
function piece(P, Q, cols, rows, own) { // two skins and the broken edge between them
  const mid = P.reduce((s, p, i) => add(add(s, p, .5 / P.length), Q[i], .5 / P.length), [0, 0, 0]), V = [], tri = [], n = cols + 1; const put = (p, m, c) => { V.push(...sub(p, mid), ...m, ...c); return V.length / 10 - 1; };
  const nOut = own.normal, A = P.map((p, i) => put(p, nOut(p, 1), own.out)), B = Q.map((p, i) => put(p, nOut(p, -1), own.inn));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; tri.push(A[a], A[c], A[b], A[b], A[c], A[d], B[a], B[b], B[c], B[b], B[d], B[c]); }
  const rim = []; for (let i = 0; i < cols; i++) rim.push(i); for (let j = 0; j < rows; j++) rim.push(j * n + cols); for (let i = cols; i > 0; i--) rim.push(rows * n + i); for (let j = rows; j > 0; j--) rim.push(j * n);
  rim.forEach((a, k) => { const b = rim[(k + 1) % rim.length], m = unit(cross(sub(P[b], P[a]), sub(Q[a], P[a]))), glossy = own.lip && own.lip(P[a], P[b]); const c = glossy ? own.inn : clay, q = [put(P[a], m, c), put(P[b], m, c), put(Q[a], m, c), put(Q[b], m, c)]; tri.push(q[0], q[1], q[2], q[1], q[3], q[2]); });
  const s = mesh(V, tri); s.home = mid; s.face = unit(nOut(mid, 1)); return s;
}
const SHARDS = []; for (let J = 0; J < MUG.high; J++) for (let I = 0; I < MUG.round; I++) { const P = [], Q = []; for (let j = 0; j <= SUB; j++) for (let i = 0; i <= SUB; i++) { const [u, v] = crackAt(I * SUB + i, J * SUB + j); P.push(wall(u, v, 0)); Q.push(wall(u, v, MUG.thick)); } SHARDS.push(piece(P, Q, SUB, SUB, { normal: (p, s) => unit([p[0] * s, 0, p[2] * s]), out: glaze, inn: glazeIn, lip: (a, b) => a[1] > MUG.h - .001 && b[1] > MUG.h - .001 })); }
for (let k = 0; k < 3; k++) { const P = [], Q = []; for (let j = 0; j <= 6; j++) for (let i = 0; i <= 8; i++) { const a = -(k + i / 8) / 3 * TAU - .4, r = (MUG.r * .90 - .01) * Math.max(.0, j / 6), w = (hash(k + (i === 8 ? 1 : 0), 3) - .5) * .0; P.push([Math.cos(a + w) * r, .07, Math.sin(a + w) * r]); Q.push([Math.cos(a + w) * r, .005, Math.sin(a + w) * r]); } SHARDS.push(piece(P, Q, 8, 6, { normal: (p, s) => [0, s, 0], out: glazeIn, inn: glaze })); }
const bow = (a, b, f) => { const s = woven(20, 16, (u, w) => { const q = mix(a, b, w), c = [MUG.r - .03 + Math.sin(q) * .36, MUG.h * .52 - Math.cos(q) * .34, 0], n = [Math.sin(q), -Math.cos(q), 0], t = u * TAU; return add(add(c, n, Math.cos(t) * .058), [0, 0, 1], Math.sin(t) * .085); }, { lids: true, paint: () => glaze }); const mid = [0, 1, 2].map((k) => { let m = 0; for (let i = 0; i < s.v.length; i += 10) m += s.v[i + k]; return m / (s.v.length / 10); }); for (let i = 0; i < s.v.length; i += 10) for (let k = 0; k < 3; k++) s.v[i + k] -= mid[k]; const m = made(s); m.home = mid; m.face = [0, 0, 1]; return m; };
SHARDS.push(bow(.06, 1.45), bow(1.45, 3.08));
// The mug nobody has dropped yet.
const WHOLE = [made(lathe([...Array(24)].map((_, j) => { const v = j / 23; return [MUG.r * (1 - .10 * (1 - v) ** 6), v * MUG.h]; }), 96, { paint: () => glaze })), made(lathe([[0, .07], ...[...Array(16)].map((_, j) => { const v = .07 + .93 * j / 15; return [MUG.r * (1 - .10 * (1 - v) ** 6) - MUG.thick, v * MUG.h]; }).reverse(), ].sort((a, b) => b[1] - a[1]), 96, { paint: () => glazeIn })), made(lathe([[MUG.r, MUG.h], [MUG.r - .012, MUG.h + .012], [MUG.r - MUG.thick + .012, MUG.h + .012], [MUG.r - MUG.thick, MUG.h]], 96, { paint: () => glazeIn })), made(lathe([[0, .004], [MUG.r * .9, .004]], 48, { paint: () => glaze })), made(woven(24, 40, (u, w) => { const q = mix(.0, 3.14, w), c = [MUG.r - .04 + Math.sin(q) * .37, MUG.h * .52 - Math.cos(q) * .34, 0], n = [Math.sin(q), -Math.cos(q), 0], t = u * TAU; return add(add(c, n, Math.cos(t) * .058), [0, 0, 1], Math.sin(t) * .085); }, { paint: () => glaze }))];
const COFFEE = made(lathe([[0, .0], [.49, .0], [.50, -.01]].reverse(), 48)), DROP = made(ball(1, 16));
const PUDDLE = made(woven(120, 10, (u, w) => { const a = u * TAU, r = (1 + .30 * wavy(a, 21) + .05 * Math.sin(a * 11)) * Math.cos(w * Math.PI / 2) ** .5; return [Math.cos(a) * r, .035 * Math.sin(w * Math.PI / 2) ** .6, Math.sin(a) * r]; }));
const ORANGE = made(ball(.40, 60, (p) => { const r = Math.hypot(p[0], p[2]); return add(p, p, -.004 * Math.abs(lump(p, 60, 1)) - (p[1] > 0 ? .10 * Math.exp(-r * r * 90) : 0)); }, (p) => [...(p[1] > .345 && Math.hypot(p[0], p[2]) < .055 ? hex("#5b7a2e") : hex("#f58a1f")), .8])), TABLE = made(block(3.4, .34, 2.2, { r: .16, edge: .05, n: 64 })), LEG = made(block(2.6, 1.9, 1.5, { r: .12, edge: .03 }));

const lowest = (s, m) => { let y = 1e9; for (const p of s.lows) y = Math.min(y, m[1] * p[0] + m[5] * p[1] + m[9] * p[2]); return y; };
const spinOf = (m) => { const c = clamp((m[0] + m[5] + m[10] - 1) / 2, -1, 1), a = Math.acos(c); return [unit(Math.abs(a) < 1e-4 ? [0, 1, 0] : [m[6] - m[9], m[8] - m[2], m[1] - m[4]]), a]; }, back = (m) => [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1], onto = (a, b) => { const c = cross(a, b), l = Math.hypot(...c); return l < 1e-5 ? same() : turn(c, Math.atan2(l, dot(a, b))); };

// ---------------------------------------------------------------- dominoes

const DOM = { w: .15, h: 1.0, d: .52, gap: .40 }, DOMINO = made(block(DOM.w, DOM.h, DOM.d, { r: .035, edge: .03, n: 32 })), REST = Math.acos((DOM.w + .012) / DOM.gap);
const PATH = []; { let a = 0, r = 6.1; while (r > .95) { PATH.push([Math.cos(a) * r, Math.sin(a) * r * .86, a]); const step = DOM.gap / r; a += step; r -= 1.13 * step / TAU; } PATH.forEach((p, i) => { const q = PATH[Math.min(i + 1, PATH.length - 1)], o = PATH[Math.max(i - 1, 0)]; p[3] = Math.atan2(q[1] - o[1], q[0] - o[0]); }); }
const SCALE = ["#ffcf3a", "#ff9d2e", "#ff7f8e", "#d86bd0", "#7a6bea", "#3f8cf0", "#23b5c4"].map(hex), shadeOf = (q) => { const k = clamp(q) * (SCALE.length - 1), i = Math.min(SCALE.length - 2, Math.floor(k)); return between(SCALE[i], SCALE[i + 1], k - i); };
