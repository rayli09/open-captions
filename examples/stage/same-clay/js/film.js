// ---- What the clay says: [lines, height of the letters, when it stands there, when it is taken up again, how often it was worked]. ----
const WORDS = [
  [["BAD"], 3.0, 3, 4.5, 1], [["NOT", "BAD"], 2.35, 6.5, 8.5, 2], [["ALMOST"], 1.95, 10, 11.5, 3.2],
  [["NO"], 3.2, 12.5, 13, 4], [["HMM"], 2.3, 14, 14.5, 4.8], [["OH"], 3.1, 15.25, 15.5, 5.4], [["GOOD"], 2.7, 16.5, 20.5, 6.5],
];
const SAYS = [[3, 4.5, "First try."], [6.5, 8.5, "Second try."], [10, 11.5, "Ninth try."], [12.5, 13, "Fourteenth."], [14, 14.5, "Twenty-third."], [15.25, 15.5, "Thirtieth."], [16.5, 18.5, "Forty-first try."], [18.5, 21.5, "Nothing added."], [22, 99, "Same clay."]];
const END = 26, FONT = '800 100px "Avenir Next"', SMALL = '500 46px "Futura"';
const LOW = -.22, THUMB = 23;                                        // where the lump lies on the table; when a thumb is pressed into it at the end
const ROUND = 1.22;                                                  // the lump, rolled into one ball: its radius. No word has more clay than this.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, { fps } = stage, PER = 12;   // 12 drawings a second
const hash = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");

// ---- WebGL with float pictures, so that light can be added up before it is developed. ----
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
const picture = (w, h, inside, format, type, data = null) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const target = (w, h) => { const t = picture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { w, h, f, t }; };
const drawn = (ctx) => { const t = picture(1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE); return () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; }; };
function pass(code) {
  const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; in vec2 at; out vec4 colour;\n#line 1\n` + code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const all = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); all[name.replace("[0]", "")] = [gl.getUniformLocation(p, name), { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f", [gl.INT]: "1i" }[type]]; }
  return (to, values, add = 0) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { const u = all[name]; if (!u) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else gl[`uniform${u[1]}v`](u[0], [v].flat(2).map(Number)); }
    gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? 1920, to?.h ?? 1080); if (add) { gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, add); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE); } else gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}


// ---- The letters, with corners as round as a thumb leaves them. ----
const LETTERS = [...new Set(WORDS.flatMap(([lines]) => [...lines.join("")]))], CELL = 512, UNIT = 360, WIDE = {}, AREA = {};
const atlas = (() => {
  const c = sheet(CELL, CELL), n = LETTERS.length, all = new Float32Array(CELL * CELL * n); c.font = FONT; const cap = c.measureText("H").actualBoundingBoxAscent, font = FONT.replace("100px", `${100 * .74 * UNIT / cap}px`);
  const far = (f, n, step, from, out) => { const v = new Int32Array(n), z = new Float64Array(n + 1), g = (i) => f[from + i * step]; let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { s = (g(q) + q * q - g(v[k]) - v[k] * v[k]) / (2 * q - 2 * v[k]); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; const line = new Float64Array(n); for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; line[q] = (q - v[k]) ** 2 + g(v[k]); } for (let q = 0; q < n; q++) out[from + q * step] = line[q]; };
  const distances = (on) => { const f = new Float64Array(CELL * CELL); for (let i = 0; i < f.length; i++) f[i] = on[i] ? 0 : 1e9; for (let x = 0; x < CELL; x++) far(f, CELL, CELL, x, f); for (let y = 0; y < CELL; y++) far(f, CELL, 1, y * CELL, f); return f; };
  LETTERS.forEach((letter, k) => {
    c.clearRect(0, 0, CELL, CELL); c.font = font; c.textAlign = "center"; c.fillStyle = c.strokeStyle = "#000"; c.lineJoin = "round"; c.lineWidth = .022 * UNIT; c.filter = "blur(8px)"; c.fillText(letter, CELL / 2, CELL / 2 + .37 * UNIT); c.strokeText(letter, CELL / 2, CELL / 2 + .37 * UNIT); c.filter = "none"; const w = c.measureText(letter).width / UNIT;
    const a = c.getImageData(0, 0, CELL, CELL).data, on = new Uint8Array(CELL * CELL), off = new Uint8Array(CELL * CELL); let sum = 0; for (let i = 0; i < on.length; i++) { on[i] = a[i * 4 + 3] > 140; off[i] = 1 - on[i]; sum += on[i]; } WIDE[letter] = w + .055; AREA[letter] = sum / UNIT ** 2;
    const out = distances(on), inn = distances(off); for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) all[(n * y + k) * CELL + x] = (Math.sqrt(out[y * CELL + x]) - Math.sqrt(inn[y * CELL + x])) / UNIT;
  });
  return picture(CELL * n, CELL, gl.R32F, gl.RED, gl.FLOAT, all);
})();

// ---- One drawing: up to seven pieces of clay, {x, y, turn, size, letter, form 0 ball 1 cake 2 letter, radius, thick, crumple, seed, squash}. ----
const TAU = Math.PI * 2, VOLUME = 4 / 3 * Math.PI * ROUND ** 3;
const laid = (word) => { // where each letter lies, and how thick it is when all the clay is used
  const [lines, size] = word, area = lines.join("").split("").reduce((a, l) => a + AREA[l], 0) * size * size, thick = VOLUME / area, out = []; let n = 0;
  lines.forEach((line, row) => { const wide = [...line].reduce((w, l) => w + WIDE[l], 0) * size; let x = -wide / 2 + (row - (lines.length - 1) / 2) * .35; for (const l of line) { const w = WIDE[l] * size, s = hash(n * 7 + size * 13 + lines[0].length); out.push({ l, x: x + w / 2, y: ((lines.length - 1) / 2 - row) * size * .90 + (s - .5) * .16 + .25, turn: (hash(n * 3 + size) - .5) * .13, size: size * (.96 + .08 * s), thick, radius: Math.cbrt(ROUND ** 3 * AREA[l] * size * size / area), n: n++ }); x += w; } });
  return out; };
const LAID = WORDS.map(laid), FORM = 7, TAKE = 5;                     // drawings it takes to form a letter, and to take it up again
// The lump while it is worked: how long, wide and high it is, how it lies, how crumpled. One entry a drawing.
const KNEAD = [[1, 1, 1, 0, .25], [1.35, 1.1, .68, .2, .4], [1.5, 1.3, .52, .35, .22], [1.2, 1.0, .85, 1.1, .5], [1.75, .78, .74, 1.3, .3], [1.45, .92, .76, 1.45, .55], [1.1, 1.0, .92, 2.2, .42], [1.3, 1.25, .62, 2.5, .3]];
function drawing(d) { // d counts drawings
  const t = d / PER, seed = d; let pieces = [], join = .02, worked = .8, tone = 0;
  if (t < 1.5) { // two balls of clay, and they meet
    const p = d < 9 ? 0 : clamp((d - 8) / 5), r = ROUND / Math.cbrt(2), go = p * p, x = mix(2.6, r * .62, go);
    tone = 1; join = .02 + .3 * clamp((p - .7) / .3); for (const s of [-1, 1]) pieces.push({ x: s * x, y: LOW + s * .16 * (1 - go), turn: s * (2.6 - x) * .8, size: 1, l: null, form: 0, radius: r * (1 + .1 * clamp(p * 3 - 2)), thick: 1, crumple: .10 + .3 * clamp(p * 2 - 1.2), seed: s + 3 + (p > .7 ? d : 0), squash: p > .8 ? .9 : 1 });
    return { pieces, join, worked: .55, tone }; }
  const i = WORDS.findIndex((w) => t < w[3] + 1e-6 + TAKE / PER), next = i < 0 ? null : WORDS[i], after = i < 0 ? WORDS.length - 1 : i - 1;
  worked = next && t > next[2] - FORM / PER ? next[4] : mix(after < 0 ? .55 : WORDS[after][4], next ? next[4] : 7.5, clamp((t - (after < 0 ? 1.5 : WORDS[after][3] + TAKE / PER)) / ((next ? next[2] - FORM / PER : 21.6) - (after < 0 ? 1.5 : WORDS[after][3] + TAKE / PER))));
  if (next) { const start = Math.round(next[2] * PER) - FORM, leave = Math.round(next[3] * PER), all = LAID[i], n = all.length;
    if (d >= start) { // it comes apart into balls, each is crumpled, pressed flat, and cut to a letter
      const back = clamp((d - leave) / TAKE), late = (k) => Math.min(FORM, Math.max(0, d - start - Math.floor(k * 2.2 / n))), stagger = Math.max(...all.map((_, k) => Math.floor(k * 2.2 / n)));
      for (const [k, a] of all.entries()) { let u = d >= start + FORM + 2 ? FORM : late(k); let form = [0, 0, .25, .9, 1.35, 1.75, 1.93, 2][u], away = [.18, .62, .92, 1, 1, 1, 1, 1][u], crumple = [.4, .35, .75, .32, .18, .1, .04, 0][u], fat = [1, 1, 1, .9, .92, 1.12, 1.04, 1][u];
        if (back > 0) { const b = back; form = [2, 1.5, .8, .3, 0, 0][Math.round(b * TAKE)]; away = [1, .86, .62, .36, .12, 0][Math.round(b * TAKE)]; crumple = [0, .5, .8, .8, .6, .4][Math.round(b * TAKE)]; }
        const held = back === 0 && u === FORM; pieces.push({ ...a, x: a.x * away, y: mix(LOW, a.y, away), turn: a.turn + (held ? 0 : (hash(d * 3 + k) - .5) * .3 * (2 - form)), form, thick: a.thick * fat, crumple: crumple + .05, seed: held ? k * 5 + i * 31 : d * 7 + k, tint: k * 5 + i * 31, squash: 1 - .12 * clamp(crumple) }); if (away < 1) join = Math.max(join, .5 * (1 - away)); }
      return { pieces, join, worked, tone }; } }
  // one lump, worked over and over, and at last rolled round
  const from = after < 0 ? 18 : Math.round(WORDS[after][3] * PER) + TAKE, k = d - from; if (!next && k >= 6) { const s = clamp((k - 6) / 6), roll = [.30, .22, .16, .11, .07, .03, 0][Math.min(6, k - 6)]; return { pieces: [{ x: 0, y: LOW, turn: Math.min(k, 13) * .35, size: 1, l: null, form: 0, radius: ROUND, thick: 1, crumple: roll + .045, seed: k < 13 ? 9 : 9, squash: 1 - roll * .4, at: k < 13 ? k : 13 }], join: .02, worked: 7.5, tone: 0, last: k >= 14 ? 1 : 0 }; }
  const [ex, ey, ez, turn, crumple] = KNEAD[(k + after * 3 + 9) % KNEAD.length]; return { pieces: [{ x: (hash(d) - .5) * .22, y: LOW + (hash(d + 5) - .5) * .16, turn: turn + after, size: 1, l: null, form: 0, radius: ROUND, thick: 1, crumple, seed: d * 3, tint: Math.floor(d / 4) * 3, squash: ez, ex, ey }], join: .02, worked, tone };
}

// ---- Skin: finger marks, scratches of a tool, fluff. A tile 4 units wide, drawn once; it repeats. ----
const skin = pass(NOISE + `
    float t2(vec2 p, float n) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(mod(i, n)), h1(mod(i + vec2(1, 0), n)), f.x), mix(h1(mod(i + vec2(0, 1), n)), h1(mod(i + vec2(1, 1), n)), f.x), f.y); }
    void main() {
      vec2 p = at * 4.; float h = 0., mark = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { // one finger to a cell of half a unit, not in all of them
        vec2 c = floor(p * 1.8 / 1.8 * 2.) + vec2(x, y), id = mod(c, 8.); float a = h1(id + 3.3); if (a < .66) continue;
        vec2 q = p * 2. - c - .5 - (vec2(h1(id + 1.1), h1(id + 2.2)) - .5) * .7; q = turn(h1(id + 5.) * 6.28) * q * vec2(1., 1.); vec2 e = q / vec2(.40, .56); float inside = 1. - dot(e, e); if (inside <= 0.) continue;
        vec2 w = q + (vec2(t2(q * 5. + 40. + a * 9., 64.), t2(q * 5. + 60., 64.)) - .5) * .10; float r = length(vec2(w.x, (w.y + .10) * (w.y > -.10 ? .62 : 1.25))); if (w.y < -.12) r = mix(r, .32 - w.y * .55 + w.x * w.x, smoothstep(-.12, -.34, w.y));
        float ridge = .5 + .5 * sin(r * 6.2832 * 11.), m = smoothstep(0., .5, inside) * (.55 + .45 * t2(p * 6., 24.)); h = mix(h, -.42 * sqrt(max(inside, 0.)) + ridge * .24, m * .85); mark = max(mark, m); }
      float s = t2(p * vec2(1., 28.) + 9., 112.) * t2(p * vec2(8., 3.), 32.); h += (t2(p * 9., 36.) - .5) * .5 + (t2(p * 30., 120.) - .5) * .14 + (t2(p * 80., 320.) - .5) * .07 - .35 * smoothstep(.62, .8, s) * (1. - mark);
      colour = vec4(h, mark, t2(p * 3., 12.), 1);
    }`);

const shoot = pass(NOISE + `
    uniform sampler2D atlas, skin; uniform vec4 at_[7], how[7], more[7]; uniform vec3 eye, look, sun; uniform float join, worked, tone, zoom, lens, seed, count, flick, tries, thumb;
    const vec3 OUT = vec3(-.130, -.560, .818), PRESS = vec3(0, ${LOW}, ${ROUND}) + OUT * ${ROUND};
    // ---- One piece of clay: a ball, a cake, a letter, or something on the way from one to the next. ----
    float piece(int i, vec3 p) {
      vec4 a = at_[i], b = how[i], m = more[i]; vec3 q = vec3(turn(a.z) * (p.xy - a.xy), p.z); float s = a.w, form = b.y, r = b.z, th = b.w; float reach = max(r * 2.1, s * .75); float away = length(vec3(q.xy, max(0., q.z - th))) - reach; if (away > .6) return away;
      float d = 9.; vec3 e = vec3(m.z, m.w, m.y);
      if (form < 1.) { vec3 c = (q - vec3(0, 0, r * e.z)) / (r * e); float k = length(c); d = k < .01 ? -r : k * (k - 1.) / length(c / (r * e)); }
      if (form > 0.) {
        float cake = length(q.xy) - r * 1.32; vec2 uv = clamp(vec2(q.x, -q.y) / s * ${UNIT}. + ${CELL / 2}., vec2(2), vec2(${CELL - 2})) / ${CELL}.; float g = texture(atlas, vec2((uv.x + b.x) / ${LETTERS.length}., uv.y)).r * s; float edge = max(abs(q.x), abs(q.y)) - s * .70; if (edge > 0.) g = max(g, edge);
        float f = clamp(form - 1., 0., 1.), flat_ = mix(cake, g, f), round_ = min(.30 * th, .13), tall = th * mix(.8, 1., f); vec2 w = vec2(flat_ + round_, abs(q.z - tall * .5) - tall * .5 + round_); float slab = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - round_; d = form < 1. ? mix(d, slab, form) : slab; }
      if (d < .7) { float c = m.x; d += (n3(q * 1.7 + b.x * 5. + i_seed(i)) - .5) * c * .85 + (n3(q * 4.3 + i_seed(i) * 1.7) - .5) * (c * .28 + .035); }
      if (thumb > 0.) { vec3 k = p - PRESS; k.xy = turn(-.35) * k.xy; float m = dot(k, k) ; d += thumb * (.115 * exp(-dot(k * vec3(1., .72, .72), k * vec3(1., .72, .72)) * 11.) - .030 * exp(-pow(length(k * vec3(1., .72, .72)) - .47, 2.) * 60.)); }
      return d;
    }
    vec2 map(vec3 p) { float d = 9., id = 0., near = 9.; for (int i = 0; i < int(count); i++) { float e = piece(i, p); if (e < near) { near = e; id = float(i); } float h = max(join - abs(d - e), 0.) / join; d = min(d, e) - h * h * join * .25; } return vec2(d, id); }
    vec3 facing(vec3 p) { vec2 e = vec2(.012, -.012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
    float shade(vec3 p, vec3 l) { float t = .03; for (int i = 0; i < 30; i++) { vec3 q = p + l * t; if (q.z > 2.7) break; float d = map(q).x; if (d < .006) return 0.; t += clamp(d * .8, .02, .5); } return 1.; }
    const vec3 SLATE = vec3(.085, .125, .145), PINK = vec3(.60, .215, .185), BOTH = vec3(.315, .150, .155);

    // The one print that is meant to be read: loops round a core, the ridges open at the foot.
    float whorl(vec2 q) { q = turn(-.35) * q; q += (vec2(n2(q * 7. + 4.), n2(q * 7. + 19.)) - .5) * .085; float r = length(vec2(q.x * 1.2 + (q.y - .06) * .18, (q.y - .06) * (q.y > .06 ? .60 : .95))); r = mix(r, .34 - (q.y + .16) * .8 + q.x * q.x * .9, smoothstep(-.10, -.26, q.y)); return .5 + .5 * sin(r * 6.2832 * 27.) * (.75 + .5 * n2(q * 30.)); }
    vec3 clay(vec3 p, vec3 n, vec3 r, vec3 l, float id, float lit, float open) {
      int i = int(id); vec4 a = at_[i]; float sd = i_seed(i); vec3 q = vec3(turn(a.z) * (p.xy - a.xy), p.z), w = pow(abs(n), vec3(5.)); w /= w.x + w.y + w.z; float o = fract(sd * .377) * 4.; vec2 e = vec2(.004, 0);
      #define SKIN(v) texture(skin, (v) / 4.).x
      vec2 uz = q.xy + o, ux = q.yz * 1. + o * 1.7, uy = q.xz + o * 2.3; vec3 g = vec3(0);
      g.xy += w.z * vec2(SKIN(uz + e.xy) - SKIN(uz - e.xy), SKIN(uz + e.yx) - SKIN(uz - e.yx)); g.yz += w.x * vec2(SKIN(ux + e.xy) - SKIN(ux - e.xy), SKIN(ux + e.yx) - SKIN(ux - e.yx)); g.xz += w.y * vec2(SKIN(uy + e.xy) - SKIN(uy - e.xy), SKIN(uy + e.yx) - SKIN(uy - e.yx));
      g = g / .008 * .034; float print = 0., groove = 0.; if (thumb > 0.) { vec3 k = p - PRESS; vec3 X = normalize(cross(vec3(0, 1, 0), OUT)), Y = cross(OUT, X); vec2 v = vec2(dot(k, X), dot(k, Y)); vec2 e2 = turn(-.35) * v / vec2(.40, .54); print = thumb * smoothstep(1., .72, length(e2)) * step(length(k), .9) * (.75 + .25 * n2(v * 9.)); g *= 1. - print; groove = whorl(v); vec2 w2 = vec2(whorl(v + e.xy) - whorl(v - e.xy), whorl(v + e.yx) - whorl(v - e.yx)) / .008; n = normalize(n - print * .0085 * (X * w2.x + Y * w2.y)); } g.xy = g.xy * turn(a.z); n = normalize(n - (g - n * dot(g, n)));
      // Two colours in one lump: broad bands at first, then threads, and at last neither.
      vec3 c; float veins; if (tone > .5) { float side = p.x + (fbm3(p * 1.6) - .5) * .3 * join; veins = step(0., side); c = mix(SLATE, PINK, veins); }
      else { vec3 u = q * .55 + tints[i] * .61; u += (vec3(n3(u * 1.3 + 3.), n3(u * 1.3 + 17.), n3(u * 1.3 + 31.)) - .5) * 1.5; u += (vec3(n3(u * 2.6 + 5.), n3(u * 2.6 + 11.), n3(u * 2.6 + 23.)) - .5) * .55; float f = 1.1 + worked * 1.15, s = sin((u.x + u.y * .6 + u.z * .4) * f * 2.6); veins = smoothstep(-.10, .10, s + .15 * sin(u.y * f * 7.)); float keep = exp(-max(0., worked - 1.) * .42); c = mix(BOTH, mix(SLATE, PINK, veins), keep); }
      c *= .90 + .22 * texture(skin, uz * .37 + .3).z; c *= 1. - print * (1. - groove) * .32;
      float day = max(0., dot(n, l)), wrap = max(0., (dot(n, l) + .35) / 1.35); vec3 h = normalize(l - r); float shine = pow(max(0., dot(n, h)), 22.) * .10 + pow(max(0., dot(n, h)), 90.) * .10;
      vec3 sky = mix(vec3(.60, .52, .46), vec3(.50, .53, .56), n.z * .5 + .5) * .42 * open;
      return c * (vec3(1., .96, .90) * 3.0 * (day * lit * .86 + wrap * .10 * (.3 + .7 * lit)) + sky) + vec3(1., .97, .92) * shine * lit * 3.0 + .025 * open * pow(1. - max(0., -dot(n, r)), 4.);
    }
    vec3 table(vec2 p, vec3 l, float lit, float open) {
      vec3 c = vec3(.735, .715, .665) * (.95 + .08 * fbm(p * .5) + .03 * n2(p * 90.));
      // what was worked here has left grease, smears and crumbs
      float d = length(p - vec2(0, .2)), old = clamp(tries / 6., 0., 1.); float smear = smoothstep(.52, .80, fbm(p * vec2(1.6, 2.6) + 7.)) * exp(-d * d * .10) * old; c = mix(c, c * vec3(.80, .70, .68), smear * .42);
      for (int k = 0; k < 2; k++) { float s = k == 0 ? 1.7 : 3.1; vec2 q = p * s, id = floor(q), f = fract(q) - .5 - (vec2(h1(id + 4.), h1(id + 9.)) - .5) * .7; float a = h1(id + float(k) * 31.); if (a > 1. - .34 * old * exp(-d * d * .035)) { float r = (.018 + .05 * h1(id + 7.)) ; vec2 g = f + .02 * (vec2(n2(q * 9.), n2(q * 9. + 5.)) - .5); float body = smoothstep(r, r * .7, length(g)), dark = smoothstep(r * 1.4, r * .5, length(g - vec2(r * 1.3, -r * .7))); c *= 1. - .75 * dark * (1. - body); c = mix(c, mix(SLATE, PINK, h1(id + 13.)) * (1.1 + 1.6 * dot(g / r, vec2(-.4, .3))), body); } }
      return c * (vec3(1., .96, .90) * 3.0 * l.z * lit * .82 + vec3(.50, .52, .56) * .40 * open);
    }
    vec3 trace(vec3 o, vec3 r, vec2 k) {
      vec3 l = normalize(sun + vec3(k - .5, 0) * .13); float t = max(0., (3.0 - o.z) / r.z), end = -o.z / r.z; vec2 m; bool hit = false;
      for (int i = 0; i < 70; i++) { m = map(o + r * t); if (m.x < .003) { hit = true; break; } t += m.x * .78; if (t > end) break; }
      if (hit) { vec3 p = o + r * t, n = facing(p); float open = 0.; for (int i = 1; i < 4; i++) { float h = .10 * float(i * i) * (.7 + .6 * k.x); open += clamp(min(map(p + n * h).x, (p.z + n.z * h)) / h, 0., 1.) / 3.; } return clay(p, n, r, l, m.y, shade(p + n * .02, l), .25 + .75 * open); }
      vec3 p = o + r * end; float a = map(p + vec3(0, 0, .12)).x, b = map(p + vec3(0, 0, .5)).x; return table(p.xy, l, shade(p + vec3(0, 0, .004), l), .35 + .35 * clamp(a / .3, 0., 1.) + .30 * clamp(b / .9, 0., 1.));
    }
    void main() {
      vec2 px = gl_FragCoord.xy, q = (at - .5) * vec2(16. / 9., 1.); vec3 f = normalize(look - eye), u = normalize(cross(f, vec3(0, 1, .0001))), v = cross(u, f), sum = vec3(0); float far = length(look - eye) - .5;
      for (int i = 0; i < 2; i++) { vec2 a = vec2(h1(px + seed * 17.3 + float(i) * 71.), h1(px.yx + seed * 5.1 + 40. + float(i) * 37.)), b = vec2(h1(px + seed * 11.7 + 300. + float(i) * 13.), h1(px.yx + seed * 3.3 + 700. + float(i) * 29.)); vec2 j = (b - .5) * 1.2 / 1080.;
        vec3 way = normalize(f * zoom + u * (q.x + j.x) + v * (q.y + j.y)), aim = eye + way * far / dot(way, f); vec2 c = sqrt(a.x) * vec2(cos(a.y * 2. * PI), sin(a.y * 2. * PI)) * lens; vec3 from = eye + u * c.x + v * c.y; sum += trace(from, normalize(aim - from), vec2(b.y, a.x)); }
      colour = vec4(sum / 2. * flick, 1);
    }`.replace("// ---- One piece", "float i_seed(int i) { return how[i].x * 0. + seeds[i]; }\n    // ---- One piece").replace("uniform vec3 eye", "uniform float seeds[7], tints[7]; uniform vec3 eye"));

// ---- The film: old colour stock, a little faded, with dust. ----
const small = pass(`uniform sampler2D from; uniform vec2 dir; void main() { vec3 c = vec3(0); float w = 0.; for (int i = -8; i <= 8; i++) { float g = exp(-float(i * i) / 24.); c += min(texture(from, at + dir * float(i)).rgb, vec3(5)) * g; w += g; } colour = vec4(c / w, 1); }`);
const develop = pass(NOISE + `
    uniform sampler2D light, glow, words; uniform float frame; uniform vec2 weave;
    void main() {
      vec2 px = gl_FragCoord.xy, uv = at + weave / vec2(1920, 1080); vec3 c = texture(light, uv).rgb * .92 + texture(glow, uv).rgb * vec3(.12, .09, .075); c *= .60 * (1. - .50 * pow(length((at - vec2(.47, .54)) * vec2(1.25, 1.)) * 1.2, 2.4));
      float w = texture(words, vec2(uv.x, 1. - uv.y)).a; c = mix(c, vec3(.006, .005, .006), w * .97);
      c = c * (1. + c * .12) / (1. + c * .62); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, .94); c = mix(c, c * c * (3. - 2. * c), .5);
      c = c * vec3(1.02, 1., .955) + vec3(.012, .006, .016) * (1. - l);
      vec2 cell = floor(px / 210.), o = vec2(h1(cell + frame * 3.1), h1(cell + frame * 7.7)); vec2 dq = (fract(px / 210.) - .15 - .7 * o) * 210.; dq = turn(o.x * 6.) * dq; c -= step(.985, h1(cell * 1.7 + frame * 1.3)) * smoothstep(1.6, .4, length(dq * vec2(1., .2 + o.y))) * .35;
      float gr = n2(px * .55 + frame * 31.) + n2(px * .83 + frame * 17.) - 1.; c += gr * (.022 + .10 * l * (1. - l)); colour = vec4(clamp(c, 0., 1.), 1);
    }`);

const SKIN = target(2048, 2048), LIGHT = target(1920, 1080), HALF = target(480, 270), GLOW = target(480, 270), words = sheet(1920, 1080), wordsPicture = drawn(words);
skin(SKIN, {}); gl.bindTexture(gl.TEXTURE_2D, SKIN.t); for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.REPEAT);

const PASSES = 10; let done = -1;
stage.draw((time) => {
  const frame = Math.floor(time * fps + .01), d = Math.floor(frame * PER / fps), t = d / PER;
  if (d !== done) { done = d; const { pieces, join, worked, tone } = drawing(d), pad = [...pieces]; while (pad.length < 7) pad.push({ x: 99, y: 99, turn: 0, size: 1, l: null, form: 0, radius: .1, thick: .1, crumple: 0, seed: 0, squash: 1 });
    const near = clamp((t - 21.5) / 4.5), push = near * near * (3 - 2 * near);
    gl.bindFramebuffer(gl.FRAMEBUFFER, LIGHT.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < PASSES; i++) shoot(LIGHT, { atlas, skin: SKIN.t, at_: pad.map((p) => [p.x, p.y, p.turn, p.size]), how: pad.map((p) => [Math.max(0, LETTERS.indexOf(p.l)), p.form, p.radius, p.thick]), more: pad.map((p) => [p.crumple, p.squash, p.ex ?? 1 / Math.sqrt(p.squash), p.ey ?? 1 / Math.sqrt(p.squash)]), seeds: pad.map((p) => (p.seed * 1.618) % 97), tints: pad.map((p) => (p.tint ?? p.seed) * 1.618 % 97), join, worked, tone, count: pieces.length, tries: worked, thumb: [0, .35, .8, 1][Math.round(clamp(d - THUMB * PER + 1, 0, 3))],
      eye: [mix(-.5, -.3, push), mix(-7.6, -6.2, push), mix(10.2, 6.6, push)], look: [0, mix(-.05, .1, push), mix(.2, .6, push)], zoom: mix(2.05, 2.05, push), lens: .11, sun: [-.80, .52, .60], seed: d % 61 * 10 + i, flick: 1 + (hash(d * 1.3) - .5) * .022 }, 1 / PASSES);
    small(HALF, { from: LIGHT.t, dir: [1 / 480, 0] }); small(GLOW, { from: HALF.t, dir: [0, 1 / 270] }); }
  const w = words; w.clearRect(0, 0, 1920, 1080); w.font = SMALL; w.fillStyle = "#000"; const say = SAYS.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6); if (say) stage.says(say[2], () => w.fillText(say[2], 118, 972));
  develop(null, { light: LIGHT.t, glow: GLOW.t, words: wordsPicture(), frame: frame % 997, weave: [(hash(frame * 1.7) - .5) * 1.4, (hash(frame * 2.9) - .5) * 1.8] });
});
