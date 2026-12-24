const W = 1920, H = 1080, BASE = 900, TAU = Math.PI * 2, { sin, cos, min, max, floor, abs, hypot, exp, log, sqrt, round, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, softer = (p) => { p = clamp(p); return p ** 3 * (10 + p * (6 * p - 15)); };
const dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- what is said, and what it asks of a door

const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), hi = max(r, g, b), lo = min(r, g, b), d = hi - lo; return { full: hi ? d / hi : 0, turn: !d ? 0 : 60 * (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) % 360 }; };
const isBlue = (hex) => { const h = hue(hex); return h.full > .24 && h.turn > 200 && h.turn < 240; };
const REMARKS = [
  { say: "the blue door", from: 1.5, ring: 2.9, keep: (d) => isBlue(d.paint) && !d.half },
  { say: "we lived there one summer", from: 6.0, ring: 7.6, keep: (d) => d.month >= 6 && d.month <= 8 },
  { say: "with the dent from the bike", from: 9.8, ring: 11.5, keep: (d) => d.dent },
  { say: "and the cat flap somebody painted over", from: 13.55, ring: 15.9, keep: (d) => d.flap === "painted over" },
];
const LEFT = [400, 61, 9, 2, 1];
const HELLO = { say: "hello, you", from: 23.9 };

// ---------------------------------------------------------------- the table: four hundred doors

const KINDS = ["six panels", "four panels", "planks", "sixties", "shop", "garden gate", "nine panes", "stable", "porthole", "pair", "louvres"];
const FRAMES = ["architrave", "stone", "columns", "brick", "timber", "hood"], TOPS = ["none", "fanlight", "transom"];
const BLUES = ["#1c447c", "#2464ab", "#3280c2", "#84b0d4", "#5596c9", "#22528f", "#64a3d8", "#1c4f8a", "#386fa8", "#9cc2e0"], HERO = "#0f57bd";
const OTHERS = ["#a5281f", "#7d1f1c", "#c9452c", "#1f4d37", "#4d6e3d", "#8fa98d", "#5b7a4a", "#dba41f", "#e6c24c", "#d98a8b", "#e8bdb3", "#22201e", "#33302c", "#e8e2d4", "#d9cfb8", "#7c4a28", "#a26b3b", "#5a3520", "#d3652a", "#6d2433", "#8c867b", "#b8a98c", "#2f5a3f", "#b5382a", "#efe9dc", "#c98a3a"];
const TRIMS = ["#ece6d8", "#ddd3c0", "#cfc4b0", "#f0ebe0", "#b9ab95", "#a79a86"], BLOOMS = ["#d8283c", "#e8547c", "#f0e6e0", "#e86a3a", "#c23a8a", "#f2b8c6"];
const DOORS = (() => {
  const any = dice(4711), pick = (a) => a[floor(any() * a.length)], out = [];
  // Which are blue, where: spread evenly, then shaken.
  const cells = Array.from({ length: 400 }, (_, i) => i), spread = cells.map((i) => ({ i, v: ((i % 40) * .7548776662 + floor(i / 40) * .5698402910) % 1 })).sort((a, b) => a.v - b.v).map((x) => x.i);
  const blue = new Set(spread.slice(0, 61)), blues = spread.slice(0, 61).sort((a, b) => a - b), summer = new Set([3, 9, 16, 22, 29, 36, 43, 50, 57].map((k) => blues[k])), last = [...summer];
  const HEROAT = last[5], OTHERAT = last[3];
  for (const i of cells) {
    const isB = blue.has(i), d = { i, col: i % 40, row: floor(i / 40), seed: any() };
    let kind = pick(["six panels", "six panels", "four panels", "four panels", "planks", "planks", "sixties", "sixties", "shop", "garden gate", "nine panes", "nine panes", "stable", "porthole", "pair", "louvres"]);
    if (isB && kind === "garden gate") kind = "planks";
    const near = [out[i - 1]?.paint, out[i - 40]?.paint, out[i - 39]?.paint, out[i - 41]?.paint]; let paint; do paint = isB ? pick(BLUES) : pick(OTHERS); while (near.includes(paint));
    d.kind = kind; d.paint = paint; do d.old = pick([...OTHERS, ...BLUES]); while (d.old === paint); d.sheen = .35 + .6 * any(); d.wear = any() ** 2;
    d.month = isB ? (summer.has(i) ? 6 + floor(any() * 3) : pick([1, 2, 3, 4, 5, 9, 10, 11, 12])) : 1 + floor(any() * 12);
    d.frame = pick(FRAMES); d.trim = d.frame === "timber" && any() < .5 ? paint : pick(TRIMS);
    d.top = kind === "garden gate" || kind === "planks" && any() < .5 ? "arched" : d.frame === "columns" ? pick(["none", "transom"]) : d.frame === "hood" ? "none" : pick(["none", "fanlight", "fanlight", "transom", "transom"]);
    d.lamp = kind !== "garden gate" && any() < .4; d.metal = pick(["brass", "brass", "brass", "iron", "chrome"]); d.box = ["shop", "garden gate", "louvres"].includes(kind) ? 0 : pick([1, 1, 1, 2, 3]);
    d.knocker = ["six panels", "four panels", "planks", "nine panes", "stable"].includes(kind) ? pick([0, 1, 1, 2, 3]) : 0;
    d.number = any() < .75 ? 1 + floor(any() ** 2 * 180) : 0; d.style = pick(["brass", "enamel", "enamel", "crooked", "painted"]); d.kick = any() < .35;
    d.dent = !summer.has(i) && any() < .03; d.flap = any() < .07 && ["six panels", "four panels", "nine panes", "stable"].includes(kind) ? pick(["plain", "plain", "painted over"]) : "none";
    if (summer.has(i) && d.flap === "painted over") d.flap = "plain";
    d.half = !isB && any() < .02; if (d.half) while (isBlue(d.old)) d.old = pick(OTHERS); d.thing = pick(["", "", "", "", "milk", "milk", "boots", "scooter", "parcel", "ball", "broom", "umbrella", "note", "note"]);
    d.wreath = d.month === 12 || (d.month === 1 && any() < .5); d.bloom = pick(BLOOMS); d.flowers = pick(["pots", "pots", "rose", "both"]); d.hinge = any() < .5 ? -1 : 1; d.ivy = any() < .12 && (d.month < 6 || d.month > 8);
    out.push(d);
  }
  const put = (i, p) => Object.assign(out[i], p);
  // The one with the wreath in July, and the one that somebody has only half painted.
  const reds = out.filter((d) => !blue.has(d.i) && d.col > 17 && d.col < 23 && d.row > 3 && d.row < 7); put(reds[1].i, { paint: "#b5382a", kind: "four panels", month: 7, wreath: true, flowers: "pots", frame: "stone", top: "fanlight", half: false }); put(reds[9].i, { paint: "#2f5a3f", old: "#e6c24c", half: true, kind: "six panels", thing: "note", frame: "architrave", top: "transom", dent: false });
  // Nine summers, no two alike; two of them with a dent; one of these with a flap that is painted over.
  ["planks", "sixties", "nine panes", "six panels", "porthole", "four panels", "stable", "pair", "shop"].forEach((kind, k) => put(last[k], { kind, half: false, dent: false, flap: "none", ivy: false, lamp: k % 3 === 1, frame: ["brick", "timber", "stone", "architrave", "timber", "stone", "hood", "columns", "architrave"][k], trim: TRIMS[k % 4], top: ["arched", "transom", "fanlight", "fanlight", "none", "transom", "none", "transom", "transom"][k], paint: ["#22528f", "#84b0d4", "#3280c2", "#5596c9", "#9cc2e0", HERO, "#1c447c", "#2464ab", "#64a3d8"][k], bloom: BLOOMS[[0, 3, 1, 5, 0, 0, 2, 4, 3][k]], flowers: ["pots", "pots", "rose", "both", "pots", "rose", "pots", "rose", "pots"][k], thing: ["boots", "ball", "milk", "scooter", "broom", "milk", "", "umbrella", "note"][k] }));
  put(OTHERAT, { dent: true, flap: "plain", old: "#e8e2d4", number: 27, style: "enamel", metal: "brass", box: 1, knocker: 1, kick: false, sheen: .7, wear: .35, hinge: -1 });
  put(HEROAT, { dent: true, flap: "painted over", old: "#1f4d37", number: 0, metal: "brass", box: 1, knocker: 1, kick: false, sheen: .95, wear: .7, hinge: -1 });
  // Every remark is a filter over what came before; if a figure on the plate were not so, the page would stop here.
  let left = out; REMARKS.forEach((r, k) => { for (const d of left) if (!r.keep(d)) d.leaves = k; left = left.filter(r.keep); if (left.length !== LEFT[k + 1]) throw new Error(`${r.say}: ${left.length} doors, not ${LEFT[k + 1]}`); });
  left[0].leaves = 9; return out;
})();
const LAST = DOORS.find((d) => d.leaves === 9);

// ---------------------------------------------------------------- where each door hangs, and when it goes

const TILE = [112, 210];      // one door with its piece of wall, in cm
const staying = [0, 1, 2, 3, 4].map((k) => DOORS.filter((d) => d.leaves >= k));
const hung = [
  new Map(DOORS.map((d) => [d.i, [d.col * 48 + 24, (d.row + 1) * 90, 48 / 112]])),
  (() => { const m = new Map(), rows = [15, 15, 16, 15], list = [...staying[1]].sort((a, b) => a.row - b.row || a.col - b.col); let at = 0; rows.forEach((n, r) => { list.slice(at, at += n).sort((a, b) => a.col - b.col).forEach((d, k) => m.set(d.i, [960 + (k - (n - 1) / 2) * 119, (r + 1) * 223 + 4, 1.055])); }); return m; })(),
  new Map([...staying[2]].sort((a, b) => a.col - b.col).map((d, k) => [d.i, [960 + (k - 4) * 209, 690, 1.93]])),
  new Map([...staying[3]].sort((a, b) => a.col - b.col).map((d, k) => [d.i, [k ? 1330 : 590, 899, 4.15]])),
  new Map([[LAST.i, [960, 900, 4.15]]]),
];
const BEAT = 60 / 132 / 4, TURN = .52;
for (const d of DOORS) if (d.leaves < 9) {
  const [x, y] = hung[d.leaves].get(d.i), far = hypot(1590 - x, 1000 - y) / 1870, any = dice(d.i * 97 + 5); any(); any();
  const ticks = [17, 9, 7, 0][d.leaves]; d.tick = round(far * ticks + (d.leaves === 0 ? (any() - .5) * 2.4 : (any() - .5) * 1.5)); d.tick = max(0, d.tick);
  d.goes = REMARKS[d.leaves].ring + .16 + d.tick * BEAT; d.takes = d.leaves === 3 ? 1.15 : TURN * (d.leaves === 2 ? 1.35 : 1);
  d.way = d.leaves === 3 ? "round" : ["round", "round", "round", "over", "blind"][floor(any() * 5)]; d.sense = any() < .5 ? -1 : 1;
}
const SLIDES = REMARKS.map((r, k) => { const end = max(...DOORS.filter((d) => d.leaves === k).map((d) => d.goes + d.takes)); return { at: end + (k === 3 ? .35 : .02), takes: [1.05, 1.05, 1.15, 1.3][k] }; });
const leaving = (d, t) => d.leaves > 3 ? 0 : clamp((t - d.goes) / d.takes);
// How far round it is, 0 to 1; the plate counts the doors that still show us their face.
const swung = (d, go) => d.way === "blind" ? softer(go * 1.02) : d.leaves === 3 ? stage.keys(go, [[0, 0], [.12, .02, "ease-in"], [.82, 1.012, "cubic-bezier(.45,0,.3,1)"], [1, 1, "ease-out"]]) : stage.keys(go, [[0, 0], [.72, 1.035, "cubic-bezier(.5,0,.45,1)"], [.87, .99, "ease-in-out"], [1, 1, "ease-in-out"]]);
const count = (t) => DOORS.filter((d) => { const go = leaving(d, t); return go <= 0 || go < 1 && swung(d, go) < .5; }).length;

// The first look is from near, at a few dozen; then two steps back, on the beat, until all four hundred are there. The last is near again.
const STAY = 1.2, NEAR = 3.1, FOCUS = [20.5, 5.4], STEPS = [[-STAY, NEAR], [1.3, 1.78], [1.3 + 4 * BEAT, 1]];
const PUSH = [17.7, 20.1], push = (t) => softer(ramp(t, ...PUSH));
function camera(t) { let z = 1; for (const [at, v] of STEPS) if (t >= at - 1e-4) z = v === 1 ? 1 : v * (1 - .012 * (t - at)); const k = (z - 1) / (NEAR - 1); return { z, x: mix(960, FOCUS[0] * 48, k), y: mix(450, FOCUS[1] * 90, k) }; }
function place(d, t) {
  let at = hung[0].get(d.i);
  for (let k = 0; k < 4 && d.leaves > k; k++) {
    const { at: from, takes } = SLIDES[k]; if (t <= from) break; const to = hung[k + 1].get(d.i), late = k < 2 ? .22 * (d.seed) : k === 2 ? .1 * (d === LAST) : 0, p = (t - from - late * takes) / (takes * (1 - .22 * (k < 2)));
    const px = softer(p * 1.25), py = softer(p * 1.25 - .25), ps = softer(p); at = [mix(at[0], to[0], px), mix(at[1], to[1], py), exp(mix(log(at[2]), log(to[2]), ps))];
  }
  if (t < 3) { const c = camera(t); at = [960 + (at[0] - c.x) * c.z, 450 + (at[1] - c.y) * c.z, at[2] * c.z]; }
  if (d === LAST && t > PUSH[0]) { const p = push(t), q = softer(ramp(t, 19, 24.6)); at = [mix(at[0], 790, p) + 110 * q, 900, exp(mix(log(at[2]), log(8.6), p) + .31 * q)]; }
  return at;
}
// The wall in the same view: its left foot and its scale. From the last move on it goes with the door.
function wallAt(t) {
  if (t < 3) { const c = camera(t); return [960 - c.x * c.z, 450 + (900 - c.y) * c.z, c.z * 48 / 112]; }
  if (t > SLIDES[3].at) { const [x, , s] = place(LAST, t), [x0, , s0] = hung[3].get(LAST.i); return [x - x0 / s0 * s, 900, s]; }
  let z = 48 / 112; SLIDES.forEach((m, k) => { z = exp(mix(log(z), log(hung[k + 1].get(LAST.i)[2]), softer((t - m.at) / m.takes))); }); return [0, 900, z];
}

// ---------------------------------------------------------------- figures and small signs, for the shaders

const FACE = "Seravek", CW = 128, CH = 160;
function glyphs() {
  const c = new OffscreenCanvas(1280, 800), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 1280, 800); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `700 170px "Superclarendon"`; for (let n = 0; n < 10; n++) { g.save(); g.translate(n * CW + CW / 2, CH / 2 + 6); g.scale(.84, 1); g.fillText(n, 0, 0); g.restore(); }
  const sign = (k, lines, size) => { lines.forEach((l, i) => { g.font = `700 ${size}px "${FACE}"`; g.fillText(l, 320 * 1 + (k % 2) * 640, 160 + floor(k / 2) * 160 + 80 + (i - (lines.length - 1) / 2) * size * 1.02, 600); }); };
  sign(0, ["WET", "PAINT"], 76); sign(1, ["NO", "JUNK MAIL"], 72); sign(2, ["CLOSED"], 120); sign(3, ["BACK IN 5"], 110); sign(4, ["Bell broken.", "Knock."], 70); sign(5, ["TWO PINTS", "PLEASE"], 72);
  return c;
}

// ---------------------------------------------------------------- the machine

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("needs WebGL 2 with float pictures"); gl.getExtension("OES_texture_float_linear");
const FULL = `#version 300 es\nvoid main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1); gl_Position = vec4(p * 4. - 1., 0., 1.); }`;
const QUAD = `#version 300 es
    uniform vec3 hang, turn; uniform vec4 pivot, part_; out vec2 at; out float deep;      // hang: x, y, px per cm. turn: cos, sin, which way. part_: x0, y0, x1, y1 in cm
    void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); at = mix(part_.xy, part_.zw, c); vec2 r = at - pivot.xy; float z = 0.; vec2 q = at; if (turn.z < .5) { q.x = pivot.x + r.x * turn.x; z = r.x * turn.y; } else { q.y = pivot.y + r.y * turn.x; z = r.y * turn.y; }
      deep = z; float w = 1. - z / 330.; vec2 mid = vec2(0., 100.); vec2 s = hang.xy + vec2(1, -1) * (mid + (q - mid) / w) * hang.z; gl_Position = vec4((s / vec2(${W}., ${H}.) * 2. - 1.) * vec2(1, -1) * w, 0., w); }`;
function program(vs, fs) {
  const p = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; precision highp int;\n" + fs]]) { const o = gl.createShader(type); gl.shaderSource(o, code); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + "\n" + code.split("\n").slice(0, 3)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const spots = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i), name = u.name.replace("[0]", ""); spots[name] = [gl.getUniformLocation(p, name), u.type]; }
  return (values) => { gl.useProgram(p); let unit = 0; for (const [k, v] of Object.entries(values)) { if (!spots[k]) continue; const [l, type] = spots[k]; if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); } else if (type === gl.INT) gl.uniform1i(l, v); else if (Array.isArray(v)) gl[`uniform${v.length}fv`](l, v); else gl.uniform1f(l, v); } };
}
function picture(w, h, inside, format, type, { mips = false, data = null, smooth = true } = {}) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (data instanceof OffscreenCanvas) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, type, data); else if (data) gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data); else gl.texStorage2D(gl.TEXTURE_2D, mips ? floor(Math.log2(max(w, h))) + 1 : 1, inside, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, !smooth ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return x; }
function board(w, h, high, mips) { const c = picture(w, h, gl.SRGB8_ALPHA8, 0, 0, { mips }), r = high && picture(w, h, high, 0, 0, { mips }), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, c, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, r, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { c, r, f, w, h, mip() { for (const t of [c, r]) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); } } }; }
const all = () => gl.drawArrays(gl.TRIANGLES, 0, 3), quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

// ---------------------------------------------------------------- the doors are painted once, at the sizes they will be seen in

const lin = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const calm = (hex) => { const c = lin(hex), y = .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; return isBlue(hex) ? c : c.map((v) => mix(y, v, .84) * .92); };      // the chorus a little quieter than the blues
const rows = new Float32Array(400 * 32); for (const d of DOORS) rows.set([
  ...calm(d.paint), KINDS.indexOf(d.kind), ...lin(d.old), d.wear, ...lin(d.trim), FRAMES.indexOf(d.frame), ["none", "fanlight", "transom", "arched"].indexOf(d.top), +d.lamp, d.box, d.knocker,
  ["brass", "iron", "chrome"].indexOf(d.metal), d.number, ["brass", "enamel", "crooked", "painted"].indexOf(d.style), +d.kick, d.month, +d.dent, ["none", "plain", "painted over"].indexOf(d.flap), ["", "milk", "boots", "scooter", "parcel", "ball", "broom", "umbrella", "note"].indexOf(d.thing),
  +d.half, d.seed, d.sheen, +d.wreath + 2 * d.ivy + 4 * ["pots", "rose", "both"].indexOf(d.flowers), ...lin(d.bloom), d.hinge], d.i * 32);
const table = picture(8, 400, gl.RGBA32F, gl.RGBA, gl.FLOAT, { data: rows, smooth: false });
const letters = (() => { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); const x = picture(1280, 800, gl.R8, gl.RED, gl.UNSIGNED_BYTE, { data: glyphs(), mips: true }); gl.generateMipmap(gl.TEXTURE_2D); return x; })();
const bake = program(FULL, NOISE + DOOR + `uniform vec4 where; uniform vec2 from; uniform int id, part; uniform float fine; layout(location = 0) out vec4 c; layout(location = 1) out vec4 r;      // where: x, y, px per cm
    void main() { vec4 cs = vec4(0); vec2 rs = vec2(0); px = 1. / where.z / fine; float n = 0.; for (float j = 0.; j < fine; j++) for (float i = 0.; i < fine; i++) { vec2 p = (gl_FragCoord.xy - .5 + (vec2(i, j) + .5) / fine - where.xy) / where.z + from; door(p, id, part); float w = step(.01, s.a) + .001; cs += vec4(s.c * w, s.a); rs += vec2(s.h, s.g) * w; n += w; } c = vec4(cs.rgb / n, cs.a / fine / fine); r = vec4(rs / n, 0., 1.); }`);
const FAR = board(3240, 3600, gl.RG16F, true), CLOSE = board(2460, 2920, gl.RG32F, true), spots = new Map();
function paint(on, x, y, s, d, part = 0, fine = 2, box = [-56, 0, 56, 210]) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, on.f); const w = Math.ceil((box[2] - box[0]) * s), h = Math.ceil((box[3] - box[1]) * s); gl.viewport(x, y, w, h); gl.scissor(x, y, w, h); gl.enable(gl.SCISSOR_TEST);
  bake({ table, glyphs: letters, where: [x, y, s, 0], from: [box[0], box[1]], id: d.i, part, fine }); all(); gl.disable(gl.SCISSOR_TEST); const bw = box[2] - box[0], bh = box[3] - box[1]; return { on, s, box, uv: [x / on.w, y / on.h, bw * s / on.w, bh * s / on.h], cm: [bw, bh] };
}
const wide = DOORS.map((d) => paint(FAR, d.col * 81 + 1, d.row * 149 + 1, .70, d, 0, 3)); gl.finish();
const nearby = DOORS.filter((d) => d.leaves > 0 || (abs(d.col + .5 - FOCUS[0]) < 8.2 && abs(d.row + .5 - FOCUS[1]) < 2.9)); if (nearby.length > 140) throw new Error(`${nearby.length} doors are too many for the sheet`); nearby.forEach((d, k) => { spots.set(d.i, [paint(FAR, (k % 20) * 162 + 2, 1494 + floor(k / 20) * 299, 1.40, d, 0, 2)]); }); gl.finish();
const HEROBOX = [-56, 0, 56, 150], TWO = 4.3;
staying[2].forEach((d, k) => { if (d.leaves === 2) spots.get(d.i).push(paint(CLOSE, 4 + k * 236, 4, 2.05, d, 0, 2)); });
staying[3].forEach((d, k) => spots.get(d.i).push(paint(CLOSE, 4 + k * 490, 440, TWO, d, 0, 2))); gl.finish();
const LEAF = [-36, 12, 36, 182], leaf = [paint(CLOSE, 2130, 4, TWO, LAST, 1, 2, LEAF), paint(CLOSE, 1000, 440, TWO, LAST, 2, 2)], big = [paint(CLOSE, 4, 1350, 10.4, LAST, 1, 2, [-36, 12, 36, 150]), paint(CLOSE, 762, 1350, 10.4, LAST, 2, 2, HEROBOX)]; gl.finish();
FAR.mip(); CLOSE.mip();

// ---------------------------------------------------------------- what is in the frame: colour, height in pixels, gloss

const KEEP = "layout(location = 0) out vec4 c; layout(location = 1) out vec4 r; void high(float h) { gl_FragDepth = clamp(.5 - h / 6000., 0., 1.); }\n";
const ground = program(FULL, NOISE + KEEP + `uniform vec3 wall; void main() { vec2 p = (gl_FragCoord.xy - vec2(wall.x, ${H}. - wall.y)) / wall.z; float px = 1. / wall.z; c = vec4(wallTint(p, px), 0.); r = vec4(wallHigh(p, px) * wall.z, .10, 0., 1.); gl_FragDepth = .9999; }`);
const tile = program(QUAD, NOISE + KEEP + `in vec2 at; in float deep; uniform sampler2D tint, relief; uniform vec4 uv, part_; uniform vec3 hang, turn, wall; uniform vec4 pivot; uniform vec2 cm, home; uniform float lamp, blind, solid, tiltx, crisp;
    void main() { vec2 u = (at - part_.xy) / cm; vec4 b = texture(tint, uv.xy + u * uv.zw); vec2 q = texture(relief, uv.xy + u * uv.zw).rg; float m = smoothstep(.05, .45, b.a), glow = max(0., b.a - .5) * 2.; bool behind = turn.x < 0.;
      vec2 w = turn.z < .5 ? vec2(pivot.x + (at.x - pivot.x) * sign(turn.x), at.y) : vec2(at.x, pivot.y + (at.y - pivot.y) * sign(turn.x)); w += home; float px = 1. / hang.z; vec3 wc = wallTint(w, px); float wh = wallHigh(w, px);
      if (behind) m = 0.; if (crisp > 1.5 || crisp > .5 && abs(at.x) < 35. && at.y > 13.) { if (m < .5) discard; m = 1.; } if (m < .02 && solid < .5) discard;
      vec3 col = mix(wc, b.rgb, m); float h = mix(wh, q.x + tiltx * at.x, m), g = mix(.10, q.y, m); glow *= m * lamp;
      if (blind > 0.) { float low = mix(190., 1., blind), flat_ = smoothstep(.80, 1., blind); float in_ = smoothstep(.5, -.5, (abs(at.x) - 51.) / px) * smoothstep(-.5, .5, (at.y - low) / px); float rib = abs(sin((at.y - low) * PI / 7.)); float over = mix(in_, 1., flat_ * step(.999, 1.) * smoothstep(.80, .86, blind)); vec3 bc = wc * (1. - .42 * (1. - flat_) * smoothstep(.35, .0, rib)); float bh = wh + (1. - flat_) * (17. + 1.6 * rib); col = mix(col, bc, over); h = mix(h, bh, over); g = mix(g, .12, over); glow *= 1. - over; float bar = smoothstep(.5, -.5, (abs(at.y - low - 1.6) - 1.6) / px) * smoothstep(.5, -.5, (abs(at.x) - 51.) / px) * (1. - flat_); col = mix(col, vec3(.12, .11, .1), bar); h = mix(h, 20., bar); }
      h = (h * abs(turn.x) + deep) * hang.z; high(h + .05); c = vec4(col, .5 * step(.02, m) + .5 * glow); if (behind) c.a = 0.; r = vec4(h, g, 0., 1.); }`);
const cave = program(QUAD, NOISE + KEEP + `in vec2 at; in float deep; uniform vec3 hang; uniform float lamp; void main() { vec2 d = abs(at - vec2(0, 104.)) - vec2(55., 103.); float px = 1. / hang.z, e = smoothstep(0., 26., -max(d.x, d.y)); vec2 q = vec2(at.x / 21., at.y / 7.); q.x += .5 * mod(floor(q.y), 2.); vec2 f = min(fract(q), 1. - fract(q)) * vec2(21., 7.); float j = smoothstep(.35, 1.1 + px, min(f.x, f.y)), rr = hash(floor(q)); vec3 c0 = mix(vec3(.30, .27, .22), mix(vec3(.34, .13, .07), vec3(.40, .18, .10), rr), j) * (.55 + .5 * fbm(at * .3)); float st = step(48., abs(at.x)); c0 = mix(c0, vec3(.24, .15, .08) * (.7 + .5 * noise(at * vec2(2., .08))), st);
    float g = .85 * exp(-dot(at - vec2(8., 150.), at - vec2(8., 150.)) / 7000.); c = vec4(c0, .5 + .5 * lamp * g * mix(.5, 1., e)); float h = (-22. + 1.2 * j + .8 * rr * j + 6. * st) * hang.z; high(h); r = vec4(h, .1, 0., 1.); }`);
// The hall behind the last door, a room in depth: tiles that run back, paper, a lamp out of sight, the sun on the first tiles, and the bike that did it leaning in half shadow, a little out of focus
const hall = program(QUAD, NOISE + `layout(location = 0) out vec4 o; layout(location = 1) out vec4 r_; in vec2 at; uniform vec3 hang, sun; uniform vec4 guest; uniform float warm, throw_; const float BACK = -138., BIKE = -124.; const vec3 LAMP = vec3(2., 132., -62.);
    vec4 bike(vec2 b) {      // the front of it, from the side; b from the hub
      float l = length(b), an = atan(b.y, b.x), k, sf = .28; vec4 o = vec4(0); vec3 red = vec3(.40, .030, .020), steel = vec3(.50, .47, .42);
      k = abs(fract(an / PI * 7. + .05 * step(0., sin(an * 14.))) - .5) / 7. * PI * l - .10; k = max(k, l - 19.); o = mix(o, vec4(steel * 1.2, .7), smoothstep(sf, -sf, k)); k = abs(l - 19.6) - .85; o = mix(o, vec4(steel * (.7 + .6 * smoothstep(-.8, .8, l - 19.6)), 1.), smoothstep(sf, -sf, k)); k = abs(l - 22.2) - 1.9; o = mix(o, vec4(vec3(.020) + .05 * smoothstep(1., -.5, abs(l - 22.8)) * smoothstep(-.4, 1., sin(an - .6)), 1.), smoothstep(sf, -sf, k));
      k = max(abs(l - 25.6) - .75, -(b.y - b.x * .3 - 3.)); o = mix(o, vec4(red * (.7 + 1.1 * smoothstep(-.6, .6, l - 25.6)), 1.), smoothstep(sf, -sf, k)); vec2 d = normalize(vec2(-.24, 1.)); float al = dot(b, d), ac = dot(b, vec2(d.y, -d.x)); k = max(abs(ac) - 1.15, max(-al, al - 48.)); o = mix(o, vec4(red * (.45 + 1.4 * smoothstep(1.1, -.7, ac)), 1.), smoothstep(sf, -sf, k)); k = l - 2.0; o = mix(o, vec4(steel * (.35 + .6 * smoothstep(1., -1.5, b.x - b.y)), 1.), smoothstep(sf, -sf, k)); return o; }
    vec3 paper(vec3 w) { vec3 c = mix(vec3(.40, .235, .10), vec3(.48, .30, .145), smoothstep(.3, .7, .5 + .5 * sin(w.x * .84))); vec2 f = fract(w.xy / vec2(7.48, 9.5)) - .5; c *= 1. - .30 * smoothstep(.26, .14, length(f * vec2(1.3, 1.) + .06 * sin(f.yx * 9.))); float sk = w.y - 14.4; if (sk < 15.) c = vec3(.46, .38, .27) * (1. - .55 * smoothstep(.9, 0., abs(sk - 14.)) - .30 * smoothstep(.7, 0., abs(sk - 11.5)));
      vec3 to = LAMP - w; float e = 5200. / dot(to, to) * max(0., normalize(to).z * -1. * -1.); vec2 b = w.xy - vec2(43., 38.5); float sh = bike((b + vec2(-4.5, 5.5)) * 1.03).a * .5 + bike((b + vec2(-3.6, 4.6)) * 1.02).a * .5; vec3 L = vec3(1.25, .80, .42) * e * (1. - .62 * sh); return c * (L + vec3(.030, .034, .045)); }
    vec3 look(vec2 a) { vec3 eye = vec3(0., 125., 330.), rd = normalize(vec3(a, 0.) - eye); float tw = (BACK - eye.z) / rd.z, tf = (14.4 - eye.y) / rd.y, tb = (BIKE - eye.z) / rd.z; vec3 w = eye + rd * min(tw, tf), c;
      if (tw < tf) c = paper(w); else { vec2 q = vec2(w.x + 3., w.z) / 15.; vec2 i = floor(q), f = min(fract(q), 1. - fract(q)) * 15.; c = mod(i.x + i.y, 2.) < 1. ? vec3(.36, .235, .135) : vec3(.135, .040, .024); c *= .72 + .5 * noise(i * 3.7) + .16 * (noise(w.xz * .9) - .5); float gr = smoothstep(.15, .55, min(f.x, f.y)); c = mix(vec3(.05, .035, .025), c, gr);
        vec3 to = LAMP - w; float e = 5200. / dot(to, to) * normalize(to).y; vec3 L = vec3(1.25, .80, .42) * e; float bs = bike(vec2(w.x - 43. + (w.z - BIKE) * .5, (w.z - BIKE) * -.3 - 20.)).a * smoothstep(40., 5., w.z - BIKE); L *= 1. - .5 * exp(-pow((w.z - BIKE - 3.) / 6., 2.)) * smoothstep(26., 6., abs(w.x - 43.)); 
        float z = -w.z, x0 = w.x + sun.x / sun.z * z, in_ = smoothstep(-37., -28., x0) * smoothstep(34.5, 33., w.x); L += vec3(2.3, 1.15, .45) * .42 * in_ * smoothstep(24., 17., z); L += vec3(.16, .20, .30) * exp(-z / 26.);
        float dg = length((w.xz - guest.xy) / vec2(8., 13.)); L *= 1. - guest.w * .72 * smoothstep(1.5, .35, dg); c *= L; vec3 rf = vec3(rd.x, -rd.y, rd.z), m = w + rf * ((BACK - w.z) / rf.z); c += .20 * gr * paper(m) * (.6 + .4 * noise(w.xz * .3)); }
      vec3 wb = eye + rd * tb; if (tb < tf) { vec4 b = bike(wb.xy - vec2(43., 38.5)); float half_ = mix(.30, .95, smoothstep(26., -8., wb.x - 34. + .45 * (wb.y - 40.))); c = mix(c, b.rgb * vec3(1.35, .95, .60) * half_ * 1.25, b.a); } return c; }
    void main() { float r = .16 + .62 * smoothstep(18., 44., at.y), a0 = hash(gl_FragCoord.xy + throw_ * 91.) * 6.2832; vec3 c = vec3(0); for (float i = 0.; i < 9.; i++) { float a = a0 + i * 2.4; c += look(at + r * sqrt((i + .5) / 9.) * vec2(cos(a), sin(a))); } c /= 9.; c *= .72 + .28 * smoothstep(34.2, 30., at.x);
      c /= warm * mix(vec3(1.), vec3(1.0, .72, .40), .6); o = vec4(min(c, 1.), 1.); r_ = vec4(-60. * hang.z, .1, 0., 1.); gl_FragDepth = .9; }`);

// The foot of the wall, where one asks: a name, a slot, a bell, a plate. It never moves.
const FIELD = [430, 1508, 42, 138], BELL = [1602, 90], PLATE = [1762, 90, 104, 56];
const foot = program(FULL, NOISE + KEEP + `uniform sampler2D words; uniform float press;
    float rr(vec2 p, vec2 c, vec2 b, float r) { vec2 d = abs(p - c) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
    float dome(float d, float r) { float x = sat(1. + d / r); return r * sqrt(max(0., 1. - x * x)); }
    void main() { vec2 p = vec2(gl_FragCoord.x, 180. - gl_FragCoord.y); if (p.y < 0.) discard; vec4 w = texture(words, p / vec2(${W}., 180.));
      vec3 col = vec3(.030, .029, .030) * (.8 + .45 * fbm(p * .012)); float h = 60. + .8 * fbm(p * vec2(.010, .03)) + .35 * noise(p * vec2(.03, .55)) + .5 * noise(p * .25), g = .42, a = 0.; h -= 26. * pow(sat(1. - p.y / 13.), 2.); float worn = smoothstep(.60, .66, fbm(p * vec2(.05, .11) + 4.) + .20 * smoothstep(16., 2., p.y)); col = mix(col, vec3(.40, .35, .29), worn * smoothstep(22., 4., p.y)); g = mix(g, .15, worn * smoothstep(22., 4., p.y));
      col = mix(col, vec3(.86, .82, .70), w.r); h += .5 * w.r;
      vec2 fc = vec2(${(FIELD[0] + FIELD[1]) / 2}., ${(FIELD[2] + FIELD[3]) / 2}.), fb = vec2(${(FIELD[1] - FIELD[0]) / 2}., ${(FIELD[3] - FIELD[2]) / 2}.); float d = rr(p, fc, fb, 14.); float br = d - 7.;
      { float k = sat(.5 - br); col = mix(col, vec3(.80, .52, .19) * (.8 + .3 * noise(p * vec2(.05, .9))), k); g = mix(g, 1.72, k); h = mix(h, 61. + dome(br, 3.5) * 1.4, k); k = sat(.5 - d); float inn = smoothstep(0., 7., -d); col = mix(col, mix(vec3(.80, .76, .66), vec3(.86, .82, .72), noise(p * .02)), k); col *= 1. - .6 * k * (1. - inn); g = mix(g, .72, k); h = mix(h, 61. - 7. * inn + .10 * noise(p * .06), k); col = mix(col, vec3(.030, .032, .045), pow(w.g, .45) * .0 * k + smoothstep(0., 1., w.g) * k); }
      { vec2 q = p - vec2(${BELL[0]}., ${BELL[1]}.); float l = length(q); float k = sat(.5 - (l - 50.)); vec3 br = vec3(.84, .55, .20) * (.8 + .3 * noise(vec2(atan(q.y, q.x) * 1.5, l * .7))); col = mix(col, br, k); g = mix(g, 1.85, k); float hh = 60. + 11. * smoothstep(50., 34., l) - 8. * smoothstep(33., 27., l) - 1.6 * smoothstep(3., 0., abs(l - 42.)); h = mix(h, hh, k); k = sat(.5 - (l - 21.)); col = mix(col, vec3(.84, .82, .76), k); g = mix(g, .97, k); h = mix(h, 66. - 6. * press + .62 * dome(l - 21., 21.), k); }
      { vec2 q = p - vec2(${PLATE[0]}., ${PLATE[1]}.); float k0 = rr(p, vec2(${PLATE[0]}., ${PLATE[1]}.), vec2(${PLATE[2]}., ${PLATE[3]}.), 16.); float k = sat(.5 - k0); vec3 en = vec3(.84, .83, .78); float ch = 0.; for (float i = -1.; i < 2.; i += 2.) { float l = length(q - vec2(i * 90., 0.)); ch = max(ch, smoothstep(12., 9., l + 6. * noise(p * .3))); } ch = max(ch, smoothstep(3.6, 1.6, -k0 + 6. * fbm(p * .06 + 8.))); en = mix(en, vec3(.13, .05, .025), ch); en = mix(en, vec3(.02, .02, .03), w.b * (1. - ch)); float line = smoothstep(1.4, .6, abs(k0 + 9.)); en = mix(en, vec3(.02, .02, .03), line * (1. - ch)); col = mix(col, en, k); g = mix(g, mix(.93, .2, ch), k); vec2 z = q / vec2(${PLATE[2]}., ${PLATE[3]}.); h = mix(h, 60. + 8. * sat(1. - pow(abs(z.x), 5.)) * sat(1. - pow(abs(z.y), 3.)) - 1.2 * ch, k);
        for (float i = -1.; i < 2.; i += 2.) { vec2 v = q - vec2(i * 90., 0.); float l = length(v); float s = sat(.5 - (l - 6.5)); col = mix(col, vec3(.80, .52, .20), s); g = mix(g, 1.8, s); h = mix(h, 70. + dome(l - 6.5, 6.5) * .5 - 1.6 * smoothstep(1.4, .6, abs(v.y * .8 - v.x * .6 * i)), s); } }
      c = vec4(col, .5); r = vec4(h, g, 0., 1.); gl_FragDepth = 0.; }`);
const RD = "normalize(vec3(0., -.34, -1.))";
const skin = program(FULL, NOISE + CAT + COAT + SEAT + `uniform vec2 size; layout(location = 0) out vec4 o; layout(location = 1) out vec4 zed;
    void main() { vec2 at = rect.xy + gl_FragCoord.xy / size * rect.zw; vec3 ro = toCat(rayAt(at, 20.)), rd = turnCat(${RD}); float t = 0., d = 1.; for (int i = 0; i < 70; i++) { d = shape(ro + rd * t) + .10; if (d < .015) break; t += d * .78; if (t > 62.) break; } if (d > .08) discard;
      vec3 p = ro + rd * t, q = headTurn() * (p - headAt()), m = vec3(abs(q.x), q.yz); vec2 e = vec2(.06, 0.); vec3 n = normalize(vec3(shape(p + e.xyy) - shape(p - e.xyy), shape(p + e.yxy) - shape(p - e.yxy), shape(p + e.yyx) - shape(p - e.yyx)));
      float dh = headD(q), db = bodyD(p), dt = tailD(p); vec3 c = dh < min(db, dt) ? headCoat(q) : dt < db ? DARK : bodyCoat(p); vec3 S = sunny * shade, nw = back(n); float g = 0.;
      float lit = sunOn(p, turnCat(sun)) * inDoor(fromCat(p), sun), ao = open3(p, n), up = lids(m); vec3 ee = m - EYE; bool face_ = dh < .5 && q.z > 2.5;
      if (face_) { c = mix(c, vec3(.045, .022, .016), smoothstep(-.20, -.06, up) * step(length(ee), 1.9)); float no = max(abs(q.x) - .64 - (q.y + .95) * .62, abs(q.y + .85) - .42); no = smoothstep(.10, -.10, no) * step(5., q.z); c = mix(c, vec3(.42, .15, .12), no); g = no * .35; float mo = min(max(abs(q.x) - .05, abs(q.y + 1.6) - .42), abs(length(vec2(m.x - .80, q.y + 1.35)) - 1.02) + step(-2.05, q.y) * 3.); c *= 1. - .6 * smoothstep(.14, .02, mo) * step(4., q.z); }
      vec3 a = earAt(q); if (dh < .5 && a.y > 1.2 && q.y > 3. && a.z + .55 - .17 * a.x * a.x - .05 * a.y > 0. && abs(a.x) < earWide(a.y) - .25) { c = mix(vec3(.50, .24, .18), PALE, .25); c += vec3(.35, .10, .05) * lit * .5; }
      vec3 col = c * (S * lit * sat((dot(nw, sun) + .15) / 1.15) + around(nw, ao) + lamp(nw, fromCat(p)) * ao) * .72 + g * S * lit * pow(max(0., dot(nw, normalize(sun + vec3(0, .3, 1.)))), 30.);
      // The eye: a ball behind the lids; amber into green, a slit, the sun gone through it to the far side
      if (face_ && up > 0. && length(ee) < 1.33) { mat3 T = headTurn(); { vec3 k = normalize(q - vec3(sign(q.x) * EYE.x, EYE.yz)), ga = normalize(vec3(0., .16, 1.)); vec2 u = vec2(k.x, k.y - ga.y); vec3 s = T * turnCat(sun), kw = back(transpose(T) * k); float l = length(u); vec3 ic = mix(vec3(.50, .33, .05), vec3(.20, .24, .06), smoothstep(.25, .78, l)); ic *= .65 + .5 * noise(vec2(atan(u.y, u.x) * 9., l * 3.)); ic *= smoothstep(.98, .72, l); ic *= .8 + 1.2 * sat(.35 - dot(normalize(u + .001), s.xy) * l * 1.2);
          float pu = length(u * vec2(1. / .10, 1. / .60)) - 1.; ic = mix(ic, vec3(.003), smoothstep(.25, -.05, pu * .3)); float under = smoothstep(.0, .42, up); vec3 rf = reflect(${RD}, kw); col = ic * (S * lit * .62 + around(kw, 1.) * 1.9) * (.40 + .60 * under) + sky * .30 * smoothstep(.1, .8, rf.y) * under; col += vec3(2.4, 1.7, 1.0) * smoothstep(.975, .992, dot(normalize(rf), normalize(sun + vec3(.25, .25, .75)))); } }
      col += c * vec3(1.6, .92, .40) * .30 * rim(nw); float z = fromCat(p).z; o = vec4(col, 1.); zed = vec4(z, 0., 0., 1.); gl_FragDepth = .5 - z / 200.; }`);
// Where each hair grows, once a frame: 400 by 240 of them. Hairs of the head hold on to the head, those of the body to the body.
const HAIRS = [400, 240];
const roots = program(FULL, NOISE + CAT + COAT + SEAT + `layout(location = 0) out vec4 A; layout(location = 1) out vec4 B; layout(location = 2) out vec4 C; layout(location = 3) out vec4 D;
    vec3 bodyN(vec3 p) { vec2 e = vec2(.08, 0.); return normalize(vec3(bodyD(p + e.xyy) - bodyD(p - e.xyy), bodyD(p + e.yxy) - bodyD(p - e.yxy), bodyD(p + e.yyx) - bodyD(p - e.yyx))); }
    vec3 headN(vec3 p) { vec2 e = vec2(.05, 0.); return normalize(vec3(headD(p + e.xyy) - headD(p - e.xyy), headD(p + e.yxy) - headD(p - e.yxy), headD(p + e.yyx) - headD(p - e.yyx))); }
    void main() { ivec2 i = ivec2(gl_FragCoord.xy); float id = float(i.x + i.y * ${HAIRS[0]}), all_ = ${HAIRS[0] * HAIRS[1]}., k = float(i.y) / ${HAIRS[1]}.; vec2 r = hash2(vec2(i) + .5), r2 = hash2(vec2(i.yx) + 71.3); A = B = C = D = vec4(0); mat3 T = headTurn(), U = transpose(T); vec3 p, n, f, c; float len = 0., lift = .35;
      if (id < 38.) {      // whiskers, and a few over the eyes
        float sd = mod(id, 2.) * 2. - 1., j = floor(id / 2.); bool brow = j > 16.; vec3 q = brow ? vec3(sd * (1.9 + .25 * (j - 16.)), 2.0, 3.6) : vec3(sd * (1.25 + .28 * mod(j, 4.)), -1.35 - .30 * floor(j / 4.), 5.6 - .30 * mod(j, 4.)); vec3 w = brow ? vec3(sd * (.35 + .2 * r.x), 1., .5) : vec3(sd, .20 - .17 * floor(j / 4.) + .10 * (r.x - .5), .22 - .10 * mod(j, 4.)); p = U * q + headAt(); f = U * normalize(w); vec3 g = brow ? vec3(sd * .5, .2, -.3) : vec3(sd * .1, -.32, -.45);
        A = vec4(fromCat(p), (brow ? 1.7 : 6.2 - .5 * mod(j, 4.) + r.y) * step(r2.x, brow ? 1. : .8)); B = vec4(back(f), 9.); C = vec4(vec3(.85, .82, .76), .8); D = vec4(back(U * g) * .5, 1.); return; }
      if (k < .10) {      // tail
        float u = pow(r.x, .85), an = r.y * 6.2832; vec3 a = tailAt(u), t = normalize(tailAt(u + .02) - tailAt(u - .02)), s1 = normalize(cross(t, vec3(.1, 1., .2))), s2 = cross(t, s1); n = cos(an) * s1 + sin(an) * s2; p = a + n * tailR(u); f = t; c = tailCoat(u + .012 * (r2.x - .5)); len = .95 * (1. - .45 * smoothstep(.8, 1., u)); lift = .40; if (p.y < .15) return; }
      else if (k < .46) {      // head
        bool ears = k < .16; vec3 o, d; if (ears) { o = vec3((r.x - .5) * 15., 2.4 + 7.6 * r.y, 9.); d = vec3(0, 0, -1.); } else { float z = mix(-.75, 1., r.x), a = r.y * 6.2832; d = -vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z); o = -d * 12.; } float t = 0., h = 1.; for (int j = 0; j < 46; j++) { h = headD(o + d * t); if (h < .02) break; t += h * .7; if (t > 14.) break; } if (h > .06) return; vec3 q = o + d * t, m = vec3(abs(q.x), q.yz); n = headN(q);
        if (length(m - EYE) < 1.95 && lids(m) > -.13) return; float no = max(abs(q.x) - .68 - (q.y + .95) * .62, abs(q.y + .85) - .46); if (no < 0. && q.z > 5.) return; vec3 a = earAt(q); bool ear = a.y > .9 && q.y > 3.4, in_ = ear && a.y > 1.5 && a.z + .55 - .17 * a.x * a.x - .05 * a.y > 0. && abs(a.x) < earWide(a.y) - .3;
        f = q - vec3(0, -.6, 6.2); f.y -= 1.6 * smoothstep(2.6, 4.2, m.x) * smoothstep(1.5, -.5, q.y); f = normalize(f); c = headCoat(q); float front = smoothstep(2.6, 5., q.z); len = mix(.70, .26, front) + .55 * smoothstep(3.4, 4.8, m.x) * smoothstep(1.2, -1., q.y) + .35 * smoothstep(-2.4, -3.4, q.y); lift = mix(.34, .20, front); if (ear) { f = normalize(vec3(sign(q.x) * .35, 1., -.1)); len = .34 * smoothstep(5.9, 4.2, a.y) + .04; lift = .28; c = mix(c, DARK, .25); } if (in_) { if (r2.y < .55 || a.y > 3.4) return; f = normalize(vec3(sign(q.x) * (.1 + .8 * r2.x), .8, .7)); len = 1.5 * (1. - .16 * a.y); lift = .55; c = mix(PALE, WHITE, .25) * .9; }
        p = U * q + headAt(); n = U * n; f = U * f; if (bodyD(p) < -.4) return; }
      else {      // body, as we see him
        vec2 v = vec2(mix(-15., 15., r.x), mix(-7., mix(32., 25., pose.x), r.y)); vec3 o = turnCat(vec3(v.x, v.y + .34 * 18., 18.)), d = turnCat(${RD}); float t = 0., h = 1.; for (int j = 0; j < 46; j++) { h = bodyD(o + d * t); if (h < .03) break; t += h * .8; if (t > 56.) break; } if (h > .08) return; p = o + d * t; if (headD(T * (p - headAt())) < -.3) return; n = bodyN(p); float s = pose.x, leg = smoothstep(9., 6., p.y) * smoothstep(1.5, 3.5, p.z), paw = smoothstep(2.6, 1.6, p.y); f = mix(vec3(0, -.35, -1.), vec3(.10 * sign(p.x), -1., -.42), s); f = normalize(mix(f, vec3(0, -1., .1), leg)); if (paw > .5) f = normalize(vec3(0, -.3, 1.)); c = bodyCoat(p); float bib = smoothstep(2., -1., ell(p - mix(vec3(0, 13., 8.), vec3(0, 16., 5.), s), vec3(3.6, 5.6, 4.6))); len = mix(.95, .40, leg) + .65 * bib; len = mix(len, .26, paw); lift = mix(.36, .22, leg); }
      vec3 tuft = vec3(noise(p.xy * 1.3 + p.z), noise(p.yz * 1.3 + 17.), noise(p.zx * 1.3 + 31.)) - .5; f += .75 * tuft + .30 * (vec3(r2, r.x) - .5); f = normalize(f - n * dot(f, n) * .9); len *= .65 + .65 * r2.x; vec3 dir = normalize(mix(f, n, lift)), nw = back(n);
      float lit = sunOn(p + n * .25, turnCat(sun)) * inDoor(fromCat(p), sun) * sat((dot(nw, sun) + .28) / 1.28), ao = open3(p, n); c *= .80 + .42 * r2.y; A = vec4(fromCat(p), len * SC); B = vec4(back(dir), rim(nw)); float ll = lamp(nw, fromCat(p)).r; c *= 1. + ll * vec3(1.3, .55, .0); C = vec4(c, lit); D = vec4(back(f) * .45 + vec3(0, -.10, 0), ao * (1. + 2.2 * ll)); }`);
const hair = program(`#version 300 es
    precision highp float; precision highp sampler2D; uniform sampler2D A, B, C, D; const float FLOOR = 14.4; uniform vec4 set, rect; uniform vec2 size; uniform vec3 sun, sunny, sky; uniform float shade; out vec3 tone; out float zz;
    vec2 seenAt(vec3 w) { float f = 1. / (1. - set.y / 330.); vec3 r = w - vec3(set.x, FLOOR, set.y); return vec2(set.x * f, 125. - 110.6 * f) + f * vec2(r.x, r.y - .34 * r.z); }
    void main() { ivec2 i = ivec2(gl_InstanceID % ${HAIRS[0]}, gl_InstanceID / ${HAIRS[0]}); vec4 a = texelFetch(A, i, 0), b = texelFetch(B, i, 0), c = texelFetch(C, i, 0), d = texelFetch(D, i, 0); if (a.w <= 0.) { gl_Position = vec4(3., 3., 0., 1.); return; }
      bool whisk = b.w > 5.; float v = float(gl_VertexID >> 1) / 5., side = float(gl_VertexID & 1) * 2. - 1.; vec3 p = a.xyz + a.w * (b.xyz * v + d.xyz * v * v), T = normalize(b.xyz + 2. * v * d.xyz); vec2 s0 = seenAt(p), s1 = seenAt(p + T * .1), dir = normalize((s1 - s0) + 1e-5), pc = size / rect.zw; float w = whisk ? max(.34, .60 * (1.15 - v)) : 1.0 * pow(1. - v * .92, .6); vec2 s = (s0 - rect.xy) * pc + vec2(-dir.y, dir.x) * side * w;
      float tl = dot(T, sun), sl = sqrt(max(0., 1. - tl * tl)); vec3 V = vec3(0., .32, .947), S = sunny * shade; float tv = dot(T, V), sp = pow(max(0., sl * sqrt(max(0., 1. - tv * tv)) - tl * tv), 18.); float deep = mix(.42, 1.18, pow(v, .7));
      tone = whisk ? c.rgb * (S * .42 + sky) : c.rgb * (S * c.w * (.40 + .55 * sl) * .86 + (sky * .92 + vec3(.06, .04, .02)) * d.w) * deep + (c.rgb * .5 + .12) * S * c.w * sp * .16 * v + c.rgb * vec3(1.6, .92, .40) * b.w * .9 * v; zz = p.z; gl_Position = vec4(s / size * 2. - 1., -(p.z + .05) / 100., 1.); }`, `in vec3 tone; in float zz; layout(location = 0) out vec4 o; layout(location = 1) out vec4 zed; void main() { o = vec4(tone, 1.); zed = vec4(zz, 0., 0., 1.); }`);
const RECT = [34, 64], HIS = [850, 1600];
const him = (() => { const c = picture(...HIS, gl.RGBA16F, 0, 0, { mips: true }), z = picture(...HIS, gl.R32F, 0, 0, { smooth: false }), f = gl.createFramebuffer(), dz = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, dz); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ...HIS); gl.bindFramebuffer(gl.FRAMEBUFFER, f); [c, z].forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, x, 0)); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dz); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); return { c, z, f }; })();
const grown = (() => { const at = [0, 1, 2, 3].map(() => picture(...HAIRS, gl.RGBA32F, 0, 0, { smooth: false })), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); at.forEach((x, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(at.map((_, k) => gl.COLOR_ATTACHMENT0 + k)); return { at, f }; })();
// He is laid into the lit picture, behind whatever stands nearer than he does
const laid = program(FULL, `uniform sampler2D c, z, relief; uniform vec4 rect; uniform vec3 door; uniform vec2 size; out vec4 o; void main() { vec2 p = gl_FragCoord.xy, u = ((p - door.xy) / door.z - rect.xy) / rect.zw; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) discard; vec4 k = textureLod(c, u, max(0., log2(size.x / rect.z / door.z) - .35)); if (k.a < .004) discard; float far = -999.; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) far = max(far, texelFetch(z, clamp(ivec2(u * size) + ivec2(i, j), ivec2(0), ivec2(size) - 1), 0).r); float h = texelFetch(relief, ivec2(p), 0).r / door.z; o = k * smoothstep(-.35, .15, far - h); }`);
function drawCat(his, light_) { const more = { ...his, ...light_, size: HIS };
  gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, grown.f); gl.viewport(0, 0, ...HAIRS); roots(more); all();
  gl.bindFramebuffer(gl.FRAMEBUFFER, him.f); gl.viewport(0, 0, ...HIS); gl.enable(gl.DEPTH_TEST); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [-999, 0, 0, 0]); gl.clear(gl.DEPTH_BUFFER_BIT); skin(more); all();
  const [A, B, C, D] = grown.at; hair({ ...more, A, B, C, D }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 12, HAIRS[0] * HAIRS[1]); gl.disable(gl.DEPTH_TEST); gl.bindTexture(gl.TEXTURE_2D, him.c); gl.generateMipmap(gl.TEXTURE_2D); }

// ---------------------------------------------------------------- one low sun over all of it, then the lens

const light = program(FULL, NOISE + CAT + `uniform float catOn; uniform sampler2D tint, relief, leaves; uniform vec3 sun, sunny, sky; uniform float reach, warm, sway, wz, throw_; uniform vec4 door, gleam; uniform vec2 foot_; uniform float branch; out vec4 o;
    float H(vec2 p) { return texture(relief, p / vec2(${W}., ${H}.)).r; }
    // The other side of the street, as paint and brass see it
    vec3 street(vec3 r) { float y = r.y * 1.25 + .10, x = r.x; vec3 c = mix(vec3(1.0, .66, .38) * 1.25, sky * 2.1, smoothstep(.05, .85, y)); c = mix(c, vec3(1.7, 1.0, .5), .7 * exp(-pow(x + .75, 2.) * 6.) * smoothstep(-.1, .3, y)); float roof = .28 + .10 * step(.5, fract(x * 2.3)) + .06 * step(.8, fract(x * 7.1)); float in_ = smoothstep(.03, -.03, y - roof); vec2 w = fract(vec2(x * 7., y * 7.)); float win = step(.3, w.x) * step(w.x, .7) * step(.25, w.y) * step(w.y, .75); vec3 hs = mix(vec3(.13, .10, .09), vec3(.20, .13, .09), step(.5, fract(x * 1.15))); hs = mix(hs, vec3(.55, .42, .28), win * .7); c = mix(c, hs * (sky.b * 1.1 + .25), in_); c = mix(c, vec3(.16, .14, .125) * (sky.b + .4), smoothstep(.0, -.05, y)); return c; }
    void main() { vec2 p = gl_FragCoord.xy; ivec2 i = ivec2(p); vec4 b = texelFetch(tint, i, 0); vec2 q = texelFetch(relief, i, 0).rg; float h = q.x, gloss = q.y;
      float l = H(p - vec2(1, 0)), rr = H(p + vec2(1, 0)), d = H(p - vec2(0, 1)), u = H(p + vec2(0, 1)); float lim = 6.; vec2 a = vec2(abs(h - l) < abs(rr - h) ? mix(h - l, rr - h, .25) : mix(rr - h, h - l, .25), abs(h - d) < abs(u - h) ? mix(h - d, u - h, .25) : mix(u - h, h - d, .25)); a = clamp(a, -2.6, 2.6); vec3 n = normalize(vec3(-a, 1.));
      vec3 v = normalize(vec3((vec2(${W / 2}., ${H / 2}.) - p) / 2600., 1.)); float metal = smoothstep(1., 1.3, gloss), g = gloss > 1. ? gloss - 1. : gloss, glow = max(0., b.a - .5) * 2.;
      // Shadows: walk towards the sun over the heights
      vec2 dir = normalize(sun.xy); float slope = sun.z / length(sun.xy), lit = 1., j = fract(52.9829 * fract(dot(p, vec2(.06711, .00584))) + throw_); for (float k = 0.; k < 40.; k++) { float x = (k + j) / 40.; float far = 1. + reach * x * x; float hh = textureLod(relief, (p + dir * far) / vec2(${W}., ${H}.), max(0., log2(far * .035))).r; lit = min(lit, 1. - sat((hh - h - far * slope) / (far * .075 + .7))); if (lit <= 0.) break; }
      // Leaves between us and the sun, moving a little
      vec2 lp = (p - vec2(foot_.x, ${H}. - foot_.y)) / wz; vec2 lq = lp * vec2(.0015, .00135) * pow(wz / 1.93, .35) + vec2(.13, .22); float s1 = textureLod(leaves, lq + sway * vec2(.012, .006), max(0., 1.8 + log2(wz * .3 + .001) * 0. )).r, s2 = textureLod(leaves, mat2(.8, .6, -.6, .8) * lq * .73 + .37 - sway * vec2(.009, .012), 2.6).r; float shade = 1. - gleam.w * (1. - (1. - .85 * s1) * (1. - .55 * s2)); 
      if (branch > 0.) { if (p.y < 180.) { shade = mix(shade, 1., .55 * branch); lit = mix(lit, 1., .72 * branch); } else { vec2 c = (p - door.xy) / door.z, z = c - vec2(70., 58.); float bend = sway * .010; z = mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * z; vec2 at = mat2(.90, -.44, .44, .90) * z * .0034 + vec2(.355, .30); float s3 = smoothstep(.12, .62, textureLod(leaves, at, 1.2).r) * smoothstep(43., 56., c.x + .12 * (c.y - 40.)); shade = mix(shade, max(shade, .88), branch * smoothstep(40., 54., c.x)); shade *= 1. - .74 * s3 * branch; } }
      // Hollows, at three sizes
      float ao = 1.; for (float k = 2.; k < 7.; k++) { float m = textureLod(relief, p / vec2(${W}., ${H}.), k).r; ao *= 1. - .30 * sat((m - h) / (exp2(k) * 1.1)); } ao *= ao;
      // The cat stands in the sun too: his shadow, and the dark where he touches
      if (catOn > .5) { vec3 w = vec3((p - door.xy) / door.z, h / door.z); w.y += .34 * w.z; vec3 to = turnCat(sun), at = toCat(w); if (length(at - vec3(0, 14., 0)) < 95.) { float o = 1., t = .5; for (int k = 0; k < 26; k++) { float d = shape(at + to * t) - .35; o = min(o, 6. * d / t + .3); if (o < 0. || t > 90.) break; t += clamp(d, .4, 9.); } lit = min(lit, smoothstep(0., 1., o)); ao *= mix(.38, 1., smoothstep(-.3, 4., shape(at))); } }
      float nl = max(0., dot(n, sun)); vec3 S = sunny * lit * shade; vec3 amb = sky * (.62 + .38 * n.y) + vec3(.20, .125, .07) * (.5 - .5 * n.y) * (sky.b + .3); vec3 paint = b.rgb;
      vec3 c = paint * (1. - metal) * (S * nl + amb * ao);
      vec3 r = reflect(-v, n); float fr = .04 + .96 * pow(1. - max(0., dot(n, v)), 5.); vec3 st = street(r); float see = smoothstep(.25, 1., g);
      c += (1. - metal) * (fr * 1.5 * see) * st * mix(ao, 1., .4); vec3 hv = normalize(sun + v); float nh = max(0., dot(n, hv)), ro = mix(.55, .07, g), a2 = ro * ro * ro * ro, dd = nh * nh * (a2 - 1.) + 1.; float sp = a2 / (3.14159 * dd * dd) * .25; c += S * (1. - metal) * min(sp, 14.) * (.05 + .1 * see) * nl;
      c += metal * paint * (st * mix(ao, 1., .3) * 1.15 + S * min(sp, 22.) * nl * 1.2 + S * nl * .25);
      // What shines from inside; and what falls out through the gap of the last door
      c = mix(c, paint * mix(vec3(1.), vec3(1.0, .72, .40), .6) * warm * glow + c * (1. - glow) , step(.001, glow));
      if (gleam.z > 0.) { vec3 to = vec3(gleam.xy - p, -26. * door.z - h); to.y = clamp(gleam.y - p.y, -10. * door.z, 40. * door.z); float dist = length(to) / door.z; to = normalize(to); float back_ = max(0., dot(n, to) + .12); float below = p.y > ${H - BASE}. ? 1. : 0.; c += paint * vec3(1.6, .92, .40) * gleam.z * back_ * below * min(1., 60. / (30. + dist * dist * .55)) * (1. - metal * .5); 
        vec2 tr = (p - vec2(gleam.x, ${H - BASE}.)) / door.z; float tread = smoothstep(8.8, 9.6, tr.y) * smoothstep(14.6, 13.4, tr.y); float beam = smoothstep(16. , 5., abs(tr.x + (14. - tr.y) * .35)); c += paint * vec3(1.6, .9, .4) * gleam.z * .55 * tread * beam * step(h, 17. * door.z); }
      o = vec4(c, 1.); }`);
const film = program(FULL, NOISE + `uniform sampler2D seen; uniform float seed, bloom, aim; out vec4 o; void main() { vec2 p = gl_FragCoord.xy, u = p / vec2(${W}., ${H}.); vec3 c = texture(seen, u).rgb; vec3 c1 = textureLod(seen, u, 1.).rgb; c = mix(c, c1, .18);
      vec3 b = vec3(0); for (float k = 3.; k < 8.; k++) b += textureLod(seen, u + (vec2(hash(p + k), hash(p.yx + k)) - .5) * exp2(k) / vec2(${W}., ${H}.), k).rgb; b /= 5.; c = mix(c, b, .055) + bloom * max(vec3(0), b - .62) * vec3(1., .72, .45); vec2 e = u - .5; if (p.y > 0.) c *= 1. - .55 * dot(e, e);
      c *= 1.12; c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); float y = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(y), c, .93); c = pow(max(c, 0.), vec3(1. / 2.2)); c = c * .965 + vec3(.020, .018, .020);
      vec2 gp = p + vec2(seed * 37., seed * 91.); float gr = (noise(gp * .62) + noise(gp * 1.13 + 40.) + hash(gp) * .6) / 2.6 - .5; c += gr * .055 * (.35 + 1.3 * y * (1. - y) * 2.); o = vec4(c, 1.); }`);

// The shadow of a tree nobody sees
const leaves = (() => { const N = 1024, c = new OffscreenCanvas(N, N), g = c.getContext("2d"), any = dice(31); g.fillStyle = "#000"; g.fillRect(0, 0, N, N); g.fillStyle = g.strokeStyle = "#fff"; g.lineCap = "round";
  const twig = (x, y, a, l, w) => { if (w < .7) return; const x2 = x + cos(a) * l, y2 = y + sin(a) * l; g.lineWidth = w; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x2 + ox, y2 + oy); g.stroke(); } if (w < 5) for (let i = 0; i < 9; i++) { const u = any(), b = a + (any() - .5) * 2.6, r = 13 + 11 * any(), px = x + (x2 - x) * u + cos(b) * r, py = y + (y2 - y) * u + sin(b) * r; for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.beginPath(); g.ellipse(px + ox, py + oy, r, r * .42, b, 0, 7); g.fill(); } } for (let i = 0; i < 3; i++) twig(x + (x2 - x) * (.5 + .5 * any()), y + (y2 - y) * (.5 + .5 * any()), a + (any() - .5) * 1.7, l * (.6 + .25 * any()), w * .55); };
  twig(0, 90, .5, 260, 16); twig(430, 0, 1.2, 230, 13); twig(900, 420, 2.4, 240, 13); twig(60, 760, -.4, 230, 12); const x = picture(N, N, gl.R8, gl.RED, gl.UNSIGNED_BYTE, { data: c, mips: true }); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); return x; })();

// ---------------------------------------------------------------- the words at the foot

const typed = (() => { const list = []; for (const r of [...REMARKS, HELLO]) { const any = dice(r.say.length * 31), at = []; let t = r.from; for (const ch of r.say) { at.push(t); t += (.040 + .030 * any()) * (r === HELLO ? 1.7 : 1) + (ch === " " ? .025 : ch === "," ? .25 : 0); } list.push({ ...r, at, done: t }); } return list; })();
const band = new OffscreenCanvas(W, 180), pen = band.getContext("2d", { willReadFrequently: true }), bandTex = picture(W, 180, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, { data: band });
const PLACEHOLDER = "Find a picture by what you remember";
function words(t) {
  const g = pen; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, 180); g.globalCompositeOperation = "lighter"; g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.fillStyle = "#f00"; g.font = `600 82px ${FACE}`; stage.says("Vaguely", () => g.fillText("Vaguely", 78, 113));
  const now = typed.findLast((r) => t >= r.from - .12), n = now ? now.at.filter((x) => x <= t + 1e-4).length : 0, y = 110, x0 = FIELD[0] + 34; g.font = `500 58px ${FACE}`; let end = x0;
  if (!now) { g.fillStyle = "rgb(0,241,0)"; stage.says(PLACEHOLDER, () => g.fillText(PLACEHOLDER, x0, y)); } else if (n) { g.fillStyle = "#0f0"; const said = now.say.slice(0, n); stage.says(said, () => g.fillText(said, x0, y)); end = x0 + g.measureText(said).width; }
  const idle = !now || t > now.done + .2, on = !idle || (t % 1.0) < .55; if (on) { g.fillStyle = "#0f0"; g.fillRect(end + (n ? 5 : -7), y - 48, 4, 62); }
  g.fillStyle = "#00f"; g.textAlign = "center"; g.font = `800 74px ${FACE}`; const c = String(count(t)); stage.says(c, () => g.fillText(c, PLATE[0], PLATE[1] + 26));
  gl.bindTexture(gl.TEXTURE_2D, bandTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, band);
}

// ---------------------------------------------------------------- a frame

const G = board(W, H, gl.RG32F, true); { const z = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z); }
const seen = picture(W, H, gl.RGBA16F, 0, 0, { mips: true }), seenF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, seenF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, seen, 0);

const LOCK = 20.0, OPEN = 20.65, SWING = .56;
const { keys } = stage;
const sunAt = (t) => { const dusk = soft(ramp(t, 12, 23)), low = mix(.44, .30, dusk), az = mix(2.55, 2.72, dusk), c = sqrt(1 - low * low); return [cos(az) * c, sin(az) * c, low]; };
const guestAt = (t) => { if (t <= OPEN + .7) return [0, 0, 0, 0]; const { set } = catAt(t); return [set[0], set[1], 0, 1]; };
// He comes out, rubs along the stone, sits, and looks at us
function catAt(t) {
  const O = OPEN, z = keys(t, [[O + .7, -62], [O + 1.45, -33, "ease-out"], [O + 1.85, -33], [O + 3.0, 4.2, "ease-in-out"]]), sit = softer(ramp(t, O + 2.45, O + 3.25)), breath = .13 * sin((t - 24) * 2.7);
  const x = keys(t, [[O + 1.85, 33], [O + 3.0, 28.6, "ease-in-out"]]), turn = -.66 * softer(ramp(t, O + 2.2, O + 3.2)), lean = keys(t, [[O + 2.5, 0], [O + 3.15, -.30, "ease-in-out"], [O + 3.5, -.16, "ease-in-out"]]);
  const blink = keys(t, [[O + 1.6, .1], [O + 1.7, 1], [O + 1.76, 1], [O + 1.92, .1], [O + 2.6, .15], [O + 3.0, .85, "ease-in-out"], [O + 3.3, .1, "ease-in-out"], [24.3, .34, "ease-in-out"], [24.75, .34], [25.15, 1, "ease-in-out"], [25.36, 1], [25.85, .36, "ease-in-out"]]);
  const f = 1 / (1 - z / 330); return { pose: [sit, (z + 62) * .40, breath, sin(t * 2.1)], face: [blink, keys(t, [[24.25, 0], [24.32, 1, "ease-out"], [24.44, .9], [24.62, 0, "ease-in-out"]]), keys(t, [[O + 1.35, .20], [O + 1.6, -.35, "ease-in-out"], [O + 1.95, -.30], [O + 2.4, .05, "ease-in-out"], [23.6, -.10, "ease-in-out"], [24.1, 0, "ease-in-out"]]), keys(t, [[O + 2.4, .10], [O + 3.2, .34, "ease-in-out"]])], set: [x, z, turn, lean], roll_: 0, rect: [x * f - 18 + ((t * 480 * .618) % 1 - .5) * .05, 125 - 110.6 * f - 6 + ((t * 480 * .755) % 1 - .5) * .05, ...RECT] };
}
function draw(t) {
  if (gl.isContextLost()) throw new Error("the graphics card was taken away");
  words(t); const wall = wallAt(t), dusk = soft(ramp(t, 12, 23));
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.BLEND); ground({ wall }); all();
  const hangs = (p, at, extra = {}) => { const [x, y, s] = at; tile({ tint: p.on.c, relief: p.on.r, uv: p.uv, part_: p.box, cm: p.cm, hang: at, wall, turn: [1, 0, 0], pivot: [0, 0, 0, 0], home: [(x - wall[0]) / wall[2], (wall[1] - y) / wall[2]], lamp: 1, blind: 0, solid: 0, tiltx: 0, crisp: 0, ...extra }); quad(); };
  for (const d of DOORS) {
    const go = leaving(d, t); if (go >= 1) continue; const at = place(d, t); if (at[0] < -60 * at[2] || at[0] > W + 60 * at[2] || at[1] < 0 || at[1] - 210 * at[2] > BASE) continue;
    const lamp = d.leaves > 3 ? 1 : 1 - soft((t - d.goes + .12) / .16), px = at[2], list = [wide[d.i], ...(spots.get(d.i) || [])], p = list.find((q) => q.s >= px * .92) || list[list.length - 1], tiltx = (d.seed - .5) * .035;
    if (d === LAST && t > SLIDES[3].at) {
      const near = px > 6.05 ? 1 : 0, [lf, fr] = near ? big : leaf, a = -(d.hinge) * -SWING * keys(t, [[OPEN, 0], [OPEN + .22, .05, "ease-in"], [OPEN + 1.35, 1.05, "cubic-bezier(.3,0,.2,1)"], [OPEN + 1.9, 1, "ease-in-out"]]);
      if (a !== 0) { hall({ hang: at, part_: [-35, 13, 35, 182], turn: [1, 0, 0], pivot: [0, 0, 0, 0], sun: sunAt(t), warm: mix(1.5, 2.1, soft(ramp(t, 12, 23))), throw_: (t * 240 * .618) % 1, guest: guestAt(t) }); quad(); } hangs(lf, at, { turn: [cos(a), sin(a), 0], pivot: [d.hinge * 34, 0, 0, 0], tiltx, crisp: near * 2 * +(a !== 0) }); hangs(fr, at, { crisp: near * +(a !== 0) }); continue;
    }
    if (!go) { hangs(p, at, { lamp, tiltx }); continue; }
    cave({ hang: at, part_: [-56, 0, 56, 210], turn: [1, 0, 0], pivot: [0, 0, 0, 0], lamp: d.way === "blind" ? 0 : sin(PI * clamp(go * 1.15)) }); if (d.way !== "blind") quad();
    if (d.way === "blind") { hangs(p, at, { lamp, solid: 1, blind: swung(d, go) }); continue; }
    const a = PI * swung(d, go) * d.sense;
    hangs(p, at, { lamp, solid: 1, turn: [cos(a), sin(a), d.way === "over" ? 1 : 0], pivot: [0, 105, 0, 0], tiltx });
  }
  const [hx, hy, hs] = place(LAST, t), his = t > OPEN + .7 && catAt(t);
  foot({ words: bandTex, press: max(...REMARKS.map((r) => ramp(t, r.ring - .10, r.ring) * (1 - ramp(t, r.ring + .10, r.ring + .24)))) }); gl.depthFunc(gl.ALWAYS); all(); gl.depthFunc(gl.LEQUAL);
  G.mip(); gl.disable(gl.DEPTH_TEST);

  // The sun goes down while one remembers
  const sun = sunAt(t);
  const open = t > OPEN ? keys(t, [[OPEN, 0], [OPEN + 1.3, 1, "ease-out"]]) : 0;
  const S = { sun, sunny: [mix(2.35, 2.55, dusk), mix(1.62, 1.28, dusk), mix(.96, .50, dusk)], sky: [mix(.24, .135, dusk), mix(.30, .20, dusk), mix(.43, .35, dusk)] };
  if (his) drawCat(his, { ...S, shade: .92, lampOn: 1 });
  gl.bindFramebuffer(gl.FRAMEBUFFER, seenF); gl.viewport(0, 0, W, H); light({ branch: soft(ramp(t, 19.2, 22.5)), ...(his || { pose: [0, 0, 0, 0], face: [0, 0, 0, 0], set: [0, 0, 0, 0], roll_: 0 }), ...S, catOn: his ? 1 : 0, throw_: (t * 240 * .618) % 1, tint: G.c, relief: G.r, leaves, reach: min(620, 90 * wall[2] + 40), warm: mix(1.5, 2.1, dusk), sway: sin(t * .9) + .4 * sin(t * 2.3), wz: wall[2], foot_: [wall[0], wall[1]], door: [hx, H - hy, hs, 0], gleam: [hx + 25 * hs, H - hy + 40 * hs, open, soft(ramp(t, 3.4, 9)) * mix(.72, .62, dusk)] }); all();
  if (his) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); laid({ c: him.c, z: him.z, relief: G.r, rect: his.rect, door: [hx, H - hy, hs], size: HIS }); all(); gl.disable(gl.BLEND); }
  gl.bindTexture(gl.TEXTURE_2D, seen); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); film({ seen, seed: floor(t * stage.fps + .01) % 97 + 1, bloom: .35 }); all(); gl.finish();
  const one = new Uint8Array(4); gl.readPixels(120, 60, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (gl.isContextLost() || one[0] + one[1] + one[2] < 3) throw new Error("a black frame");
}
stage.draw((now_) => draw(now_ - STAY));   // all times in this page count from STAY seconds after the first frame, so that the line at the foot can be read
