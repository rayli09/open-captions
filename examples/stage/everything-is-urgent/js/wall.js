// ---------------------------------------------------------------- the wall

// Every picture in assets/things was lit once by blender/studio.py and holds three grey pictures side by side: the plain light, how much of
// the thing's own colour each point shows, and how much of the wall behind it. So any thing can be photographed again in any colour, here.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), out = (x) => 1 - (1 - x) ** 4, mix = (a, b, k) => a + (b - a) * k;
const spring = (x, w = 13, d = 7) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(w * x);
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

/** Colours in plain light: the colour itself, the same very deep, the same very pale. */
const COLOURS = [
  { name: "red", base: [.88, .022, .016], deep: [.24, .004, .004], pale: [.95, .5, .42], css: "#f0322a", night: "#2a0503" },
  { name: "orange", base: [1, .19, .006], deep: [.42, .05, .002], pale: [1, .66, .4], css: "#ff7a14", night: "#331203" },
  { name: "yellow", base: [1, .52, .008], deep: [.62, .24, .004], pale: [1, .84, .42], css: "#ffc219", night: "#332103" },
  { name: "green", base: [.025, .42, .11], deep: [.004, .1, .035], pale: [.52, .85, .55], css: "#2cb55f", night: "#03200f" },
  { name: "violet", base: [.3, .085, .85], deep: [.06, .012, .24], pale: [.68, .55, .98], css: "#935ff0", night: "#130a2c" },
  { name: "blue", base: [.014, .13, .9], deep: [.004, .02, .22], pale: [.45, .66, 1], css: "#2a66f5", night: "#040d2b" },
  { name: "teal", base: [.008, .4, .42], deep: [.002, .09, .1], pale: [.42, .86, .86], css: "#12b3b8", night: "#032022" },
  { name: "plain", base: [.62, .59, .55], deep: [.3, .29, .275], pale: [.86, .84, .8], css: "#cfc9bf", night: "#1b1a18" },
];
const RED = 0, ORANGE = 1, YELLOW = 2, GREEN = 3, VIOLET = 4, BLUE = 5, TEAL = 6, PLAIN = 7, WHITE = [.83, .8, .75];
/** Five ways to dress a photograph: [thing, wall]. */
const DRESS = (c, how) => { const k = COLOURS[c]; return [[k.base, WHITE], [k.base, k.base.map((x) => x * .8)], [k.base, k.deep], [k.pale, k.base], [k.base, k.pale], [k.deep.map((x) => x * 1.6), k.base]][how]; };

const wall = document.getElementById("wall"), gl = wall.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, alpha: false });
const TW = 560, TH = 700, FLOATS = 32;
let program, sheets, buffer;

async function hang() {
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, `#version 300 es
    layout(location=0) in vec4 box; layout(location=1) in vec4 how; layout(location=2) in vec4 cutA; layout(location=3) in vec4 cutB;
    layout(location=4) in vec3 a1; layout(location=5) in vec3 a2; layout(location=6) in vec3 b1; layout(location=7) in vec3 b2; layout(location=8) in vec4 more;
    out vec2 at; flat out vec4 vBox, vHow, vA, vB, vMore; flat out vec3 A1, A2, B1, B2;
    void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; at = q * (box.zw + 1.5); float s = sin(how.w), c = cos(how.w);
      vec2 p = box.xy + mat2(c, s, -s, c) * at; vBox = box; vHow = how; vA = cutA; vB = cutB; A1 = a1; A2 = a2; B1 = b1; B2 = b2; vMore = more; gl_Position = vec4(p.x / 960. - 1., 1. - p.y / 540., 0, 1); }`));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `#version 300 es
    precision highp float; precision highp sampler2DArray; uniform sampler2DArray things; in vec2 at; out vec4 o;
    flat in vec4 vBox, vHow, vA, vB, vMore; flat in vec3 A1, A2, B1, B2;
    vec3 photo(vec2 uv, vec4 cut, float n, vec3 thing, vec3 back) { vec3 p = texture(things, vec3(cut.xy + uv * cut.zw, n)).rgb; p = pow(p, vec3(2.2)); p = p / max(1. - p * .25, .01);
      vec3 c = p.r + p.g * thing * 1.5 + p.b * back * 1.55; return c * (1. + c * .1) / (1. + c * .5); }
    void main() { vec2 e = abs(at) - vBox.zw + vMore.x; float d = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - vMore.x, a = clamp(.5 - d, 0., 1.); if (a <= 0.) discard;
      vec2 uv = at / vBox.zw * .5; float k = vHow.z; vec3 c;
      if (k <= 0.) c = photo(uv, vA, vHow.x, A1, A2); else if (k >= 1.) c = photo(uv, vB, vHow.y, B1, B2);
      else if (vMore.z > .5) c = mix(photo(uv, vA, vHow.x, A1, A2), photo(uv, vB, vHow.y, B1, B2), k);
      else { float y = uv.y + .5 + k; c = y < 1. ? photo(vec2(uv.x, y - .5), vA, vHow.x, A1, A2) : photo(vec2(uv.x, y - 1.5), vB, vHow.y, B1, B2); }
      c *= vMore.y; o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), a * vMore.w); }`));
  gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  sheets = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, sheets); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGB8, TW, TH, THINGS.length);
  const c = new OffscreenCanvas(TW * 3, TH), g2 = c.getContext("2d", { willReadFrequently: true }), rgb = new Uint8Array(TW * TH * 3); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const pics = await Promise.all(THINGS.map(([name]) => new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(Error(name)); i.src = `assets/things/${name}.webp`; })));
  pics.forEach((pic, n) => { g2.drawImage(pic, 0, 0, TW * 3, TH); const p = g2.getImageData(0, 0, TW * 3, TH).data; for (let y = 0, i = 0; y < TH; y++) for (let x = 0, r = y * TW * 12; x < TW; x++, r += 4) { rgb[i++] = p[r]; rgb[i++] = p[r + TW * 4]; rgb[i++] = p[r + TW * 8]; } gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, n, TW, TH, 1, gl.RGB, gl.UNSIGNED_BYTE, rgb); });
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  buffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); let at = 0;
  [4, 4, 4, 4, 3, 3, 3, 3, 4].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, at); gl.vertexAttribDivisor(i, 1); at += n * 4; });
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

/** Which part of a photograph a frame of this shape shows: the whole thing with some air, never past the edge. */
const cuts = new Map();
function cut(n, a) {
  const key = n * 1000 + Math.round(a * 100); if (cuts.has(key)) return cuts.get(key);
  const r = THINGS[n][1], bw = r > .8 ? .8 : r, bh = r > .8 ? .8 / r : 1; let w = Math.max(bw * 1.3, bh * 1.24 * a), h = w / a; const s = Math.min(1, 1 / w, 1.25 / h); w *= s; h *= s;
  const c = [.5, clamp(.485, h / 2.5, 1 - h / 2.5), w, h / 1.25]; cuts.set(key, c); return c;
}

/** All frames of one moment, drawn in one go. A frame: { x, y, w, h, turn, a, b, k, dressA, dressB, round, light, blend, alpha }. */
function show(frames, back) {
  const v = new Float32Array(frames.length * 32); let i = 0;
  for (const f of frames) { v.set([f.x, f.y, f.w / 2, f.h / 2, f.a, f.b ?? f.a, f.k ?? 0, f.turn ?? 0, ...cut(f.a, f.shape ?? f.w / f.h), ...cut(f.b ?? f.a, f.shape ?? f.w / f.h), ...f.dressA[0], ...f.dressA[1], ...(f.dressB ?? f.dressA)[0], ...(f.dressB ?? f.dressA)[1], f.round, f.light ?? 1, f.blend ? 1 : 0, f.alpha ?? 1], i); i += 32; }
  gl.viewport(0, 0, 1920, 1080); gl.clearColor(...back, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, v, gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, frames.length);
}
