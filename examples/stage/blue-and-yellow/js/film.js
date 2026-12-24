const W = 1920, H = 1080, TAU = Math.PI * 2, { keys } = stage;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };

// ---- The two paints: how much light each gives back in 16 bands, 400 to 700 nm, and how strongly it scatters. ----
const BLUE = [.495, .568, .63, .628, .433, .157, .079, .052, .036, .024, .019, .016, .014, .013, .012, .012], YELLOW = [.041, .041, .044, .063, .191, .501, .555, .528, .59, .762, .887, .933, .945, .949, .95, .95], SCATTER = [1, 5];
const EYE = (() => {   // from 16 bands to the three lights of a screen: daylight D65, the CIE 1931 observer, sRGB; white is exactly 1, 1, 1
  const day = [82.75, 93.43, 104.87, 117.81, 115.92, 109.35, 104.79, 104.41, 100, 95.79, 90.01, 87.7, 83.7, 80.21, 78.28, 71.61], x = [.0143, .1344, .3483, .2908, .0956, .0049, .0633, .2904, .5945, .9163, 1.0622, .8545, .4479, .1649, .0468, .0114], y = [.0004, .004, .023, .06, .139, .323, .71, .954, .995, .87, .631, .381, .175, .061, .017, .0041], z = [.0679, .6456, 1.7471, 1.6692, .813, .272, .0783, .0203, .0039, .0017, .0008, .0002, 0, 0, 0, 0];
  return [[3.2405, -1.5371, -.4985], [-.9693, 1.876, .0416], [.0556, -.204, 1.0572]].map((r) => { const w = day.map((d, i) => d * (r[0] * x[i] + r[1] * y[i] + r[2] * z[i])), all = w.reduce((a, b) => a + b); return w.map((v) => v / all); });
})();
const taken = (r) => (1 - r) ** 2 / (2 * r), given = (q) => 1 + q - Math.sqrt(q * q + 2 * q);
const paint = (u) => BLUE.map((b, i) => given(((1 - u) * SCATTER[0] * taken(b) + u * SCATTER[1] * taken(YELLOW[i])) / ((1 - u) * SCATTER[0] + u * SCATTER[1])));
const screen = (r) => EYE.map((w) => { const v = clamp(w.reduce((a, b, i) => a + b * r[i], 0)); return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); });
const hex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const A = screen(BLUE), B = screen(YELLOW), average = (u) => A.map((a, i) => mix(a, B[i], u)), mixed = (u) => screen(paint(u));


// ---- Laying paint. A stroke is a row of narrow lanes that each carry their own load; every lane scrapes, mixes and leaves paint, step by step. ----
const TABLE = (() => { let s = 7; return Float32Array.from({ length: 65536 }, () => (s = s * 16807 % 2147483647) / 2147483647); })();
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * a * (a * (a * 6 - 15) + 10), v = b * b * b * (b * (b * 6 - 15) + 10), k = (i & 255) + ((j & 255) << 8), k1 = ((i + 1) & 255) + ((j & 255) << 8), l = (i & 255) + (((j + 1) & 255) << 8), l1 = ((i + 1) & 255) + (((j + 1) & 255) << 8); return (TABLE[k] * (1 - u) + TABLE[k1] * u) * (1 - v) + (TABLE[l] * (1 - u) + TABLE[l1] * u) * v; };
const board = (w, h, tooth = 1) => { const n = w * h, b = { w, h, high: new Float32Array(n), mix: new Float32Array(n), when: new Float32Array(n).fill(-1), base: new Float32Array(n), tag: new Float32Array(n) };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) b.base[i] = tooth * (1.5 * noise(x / 90, y / 7 + 3 * noise(x / 200, y / 60)) + .4 * noise(x / 44, y / 3.1) + .7 * noise(x / 2.3, y / 2.3) + 2 * noise(x / 160 + 9, y / 120));
  return b; };
const at = (f, b, x, y) => { if (x < 0 || y < 0 || x >= b.w - 1 || y >= b.h - 1) return 0; const i = x | 0, j = y | 0, a = x - i, c = y - j, k = i + j * b.w; return (f[k] * (1 - a) + f[k + 1] * a) * (1 - c) + (f[k + b.w] * (1 - a) + f[k + b.w + 1] * a) * c; };

function lay(b, { from: [x0, y0], to: [x1, y1], wide, mix: own, load = 4000, gap = 7, seed = 1, start = 0, last = 1, bend = 0, turn = 0, round = 0, size = 1, comb = 1, take = .5, tail = 1, tag = 0 }) {
  const D = Math.hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / D, dy = (y1 - y0) / D, r = round || (bend ? (D * D / 4 + bend * bend) / (2 * bend) : 0), cx = round ? x0 : (x0 + x1) / 2 - dy * (bend - r), cy = round ? y0 : (y0 + y1) / 2 + dx * (bend - r), a0 = round ? turn : Math.atan2(y0 - cy, x0 - cx), sign = round ? 1 : bend > 0 ? -1 : 1, q = Math.abs(r), L = round ? q * TAU * .985 : r ? 2 * q * Math.asin(Math.min(1, D / 2 / q)) : D, E = Math.ceil(34 * size), n = Math.ceil(wide) + 2 * E, before = Math.ceil(30 * size), steps = Math.ceil(L) + 2 * before + 20, half = wide / 2;
  const high = new Float32Array(n * steps), tint = new Float32Array(n * steps), here = new Float32Array(n * steps), V = new Float32Array(n), M = new Float32Array(n).fill(own), C = new Float32Array(n), K = new Float32Array(n).fill(own), z = seed * 31.7, HOLD = 26 * gap;
  for (let j = 0; j < n; j++) { V[j] = load * (.55 + .9 * noise(j / 30 / size, z)); C[j] = HOLD; }
  // where a lane is on the board after s steps, and back again: along a line, or round a circle
  const place = r ? (s, v) => { const d = q + sign * -v; return [cx + Math.cos(a0 + sign * s / q) * d, cy + Math.sin(a0 + sign * s / q) * d]; } : (s, v) => [x0 + dx * s - dy * v, y0 + dy * s + dx * v];
  const found = r ? (x, y) => { let a = sign * (Math.atan2(y - cy, x - cx) - a0); a = ((a + Math.PI + 4 * TAU) % TAU) - Math.PI; if (round && a < -.12) a += TAU; return [a * q, -sign * (Math.hypot(x - cx, y - cy) - q)]; } : (x, y) => [(x - x0) * dx + (y - y0) * dy, -(x - x0) * dy + (y - y0) * dx];
  for (let i = 0; i < steps; i++) { const s = i - before, S = s / size, wob = size * (8 * (noise(S / 80, z + 5) - .5) + 3 * (noise(S / 22, z + 6) - .5)), wob2 = size * (8 * (noise(S / 90, z + 7) - .5) + 3 * (noise(S / 19, z + 8) - .5));
    for (let j = 0; j < n; j++) { const J = j / size, v = j - E - half, o = i * n + j, [X, Y] = place(s, v), hu = at(b.high, b, X, Y), mu = hu > .05 ? at(b.mix, b, X, Y) : own;
      const front = round ? -20 : size * (9 * (noise(J / 30, z + 11) - .5) + 3 * (noise(J / 9, z + 12) - .5)), end = round ? L + 20 : L + size * (34 * (noise(J / 48, z + 13) - .5) + 10 * (noise(J / 13, z + 14) - .5) + 20 * Math.max(0, noise(J / 5, z + 24) - .72));
      const lo = -half + wob, hi = half + wob2, rim = Math.min(v - lo, hi - v);                       // how far inside the stroke's edge
      let h = hu, m = mu, a = 0;
      if (rim > 0 && s > front && s < end) {
        // grooves: hairs of five widths, drawn out along the way, and places where the blade ran smooth
        const g0 = noise(J / 47, S / 900 + z) - .5, g1 = noise(J / 17, S / 700 + z + 20) - .5, g2 = noise(J / 6.5, S / 420 + z + 40) - .5, g3 = noise(J / 2.6, S / 260 + z + 60) - .5, rough = comb * (.12 + 1.5 * soft(1.9 * noise(J / 34, S / 330 + z + 50) - .42)), lean = 1 + .25 * v / half;
        const shake = 1 + .30 * noise(S / 60, z + 3) * (noise(S / 34 + J / 200, J / 60 + z) - .5) + .22 * (noise(S / 150, J / 90 + z + 3) - .5), g = gap * shake * lean * clamp(1 + .7 * g0 + .75 * g1 * (.4 + .6 * rough) + .8 * g2 * rough + .5 * g3 * rough, .06, 3);
      const eager = clamp(take * (.25 + 1.5 * noise(J / 11, S / 300 + z + 80)) + .5 * (noise(J / 3.1, S / 200 + z + 90) - .5));
        const pick = hu * eager + Math.max(0, hu * (1 - eager) - g), rest = hu - pick;
        if (pick > 0) { K[j] = (K[j] * C[j] + mu * pick) / (C[j] + pick); C[j] += pick; }
        const stir = .004 + .02 * noise(J / 9, z + 33); { const d = M[j] - K[j]; K[j] += d * stir; M[j] -= d * stir * Math.min(1, C[j] / (V[j] + 1)); }
        if (C[j] > HOLD) { const x = C[j] - HOLD; M[j] = (M[j] * V[j] + K[j] * x) / (V[j] + x); V[j] += x; C[j] = HOLD; } else { const x = Math.min(V[j] * .1, (HOLD - C[j]) * .3); if (x > 0) { K[j] = (K[j] * C[j] + M[j] * x) / (C[j] + x); C[j] += x; V[j] -= x; } }
        const left = Math.min(C[j] * .5, Math.max(g * .16, g - rest) * clamp(C[j] / HOLD * 1.6)); C[j] -= left;
        h = rest + left; m = (K[j] * left + mu * rest * .16) / (left + rest * .16 + 1e-6); a = 1;
        if (m > .02 && m < .98) m = clamp(m + m * (1 - m) * (1.6 * (noise(J / 2.1, S / 160 + z + 70) - .5) + 1.2 * (noise(J / 8, S / 500 + z + 75) - .5)));
      }
      // paint pushed up along both sides, at the start, and where the blade lets go: steep outside, running out inwards, never even
      const jj = clamp(j, E + 2, n - E - 3) | 0, side = v < 0 ? 0 : 40, much = clamp(1.5 * noise(S / 130, z + side + 15) - .25 + .5 * (noise(S / 41, z + side + 17) - .5), .06, 1.1), big = size * 15 * much, foot = size * (3 + 6 * much), back = size * (10 + 26 * much);
      const hump = (d, out, inn) => d < 0 ? (d > -out ? Math.sqrt(1 - (d / out) ** 2) : 0) : d < inn ? (1 - d / inn) ** 2 * (1 + 2 * d / inn) : 0;
      let roll = 0;
      if (s > front && s < end) roll = big * hump(rim, foot, back);
      if (rim > -foot) { const q = clamp((rim + foot) / (foot + 1)) ** .5, lip = size * (2.5 + 7 * noise(J / 40, z + 19)), rest = tail * size * (4 + 20 * noise(J / 44, z + 21) ** 1.6 + 3 * noise(J / 12, z + 22)); roll = Math.max(roll, q * lip * hump(s - front, lip, lip * 3) * (round ? 0 : 1), q * rest * hump(end - s, rest * .7, rest * 2.2) * (round ? 0 : 1)); }
      if (roll > .05) { const m2 = clamp(mix(M[jj], K[jj], .6) + (M[jj] > .03 && M[jj] < .97 ? .3 * (noise(J / 4, S / 60 + z) - .5) : 0)), w = a ? clamp(roll / (h + roll) * .8) : 1; m = mix(m, m2, w); h = (a ? h : hu) + roll; a = 1; }
      high[o] = h; tint[o] = m; here[o] = a; }
    // paint creeps sideways along the blade
    for (let j = 1; j < n - 1; j++) { V[j] += .06 * (V[j - 1] + V[j + 1] - 2 * V[j]); K[j] += .012 * (K[j - 1] + K[j + 1] - 2 * K[j]); M[j] += .03 * (M[j - 1] + M[j + 1] - 2 * M[j]); } }
  // back on to the board, turned to the way it went
  const tmp = { w: n, h: steps }, c = [[-before, -half - E], [-before, half + E]].flatMap(([, v]) => Array.from({ length: 41 }, (_, i) => place(-before + (steps - 1) * i / 40, v))), low = (i) => Math.max(0, Math.floor(Math.min(...c.map((p) => p[i])) - 6)), top = (i, m) => Math.min(m, Math.max(...c.map((p) => p[i])) + 6);
  for (let y = low(1), yb = top(1, b.h); y < yb; y++) for (let x = low(0), xb = top(0, b.w); x < xb; x++) {
    const [s, v] = found(x, y), j = v + half + E, i = s + before; if (j < 0 || i < 0 || j >= n - 1 || i >= steps - 1) continue;
    const a = at(here, tmp, j, i); if (a <= .02) continue; const k = y * b.w + x, m = at(tint, tmp, j, i); b.mix[k] = a < 1 && b.high[k] < .1 ? tint[Math.round(j) + Math.round(i) * n] || m / a : mix(b.mix[k], m, a); b.high[k] = at(high, tmp, j, i); b.when[k] = start + (last - start) * clamp(s / L); b.tag[k] = tag; }
  return b;
}

// ---- WebGL ----
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true });
gl.getExtension("EXT_color_buffer_float"); if (!gl.getExtension("OES_texture_float_linear")) throw new Error("no smooth floats here"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
const picture = (w, h, data = null, near, inside = gl.RGBA32F) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, gl.RGBA, gl.FLOAT, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const target = (w, h) => { const t = picture(w, h, null, false, gl.RGBA16F), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { w, h, f, t }; };
const drawn = (ctx) => { const t = picture(1, 1); return () => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.canvas); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return t; }; };
function pass(code) {
  const p = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`], [gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; precision highp sampler2D; in vec2 at; out vec4 colour;\n#line 1\n` + code]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const all = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); all[name.replace("[0]", "")] = [gl.getUniformLocation(p, name), { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f", [gl.INT]: "1i" }[type]]; }
  return (to, values) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { const u = all[name]; if (!u) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else gl["uniform" + u[1] + "v"](u[0], [v].flat()); }
    gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? W, to?.h ?? H); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}

// A board as two pictures: height, mixture, thickness, height smoothed; and when it was laid, the ground, height smoothed far, 0.
const smooth = (f, w, h, r) => { const o = new Float32Array(f), t = new Float32Array(f.length), k = 1 / (2 * r + 1); for (let n = 0; n < 2; n++) { for (let y = 0; y < h; y++) { let s = 0; const q = y * w; for (let x = -r; x <= r; x++) s += o[q + clamp(x, 0, w - 1)]; for (let x = 0; x < w; x++) { t[q + x] = s * k; s += o[q + Math.min(w - 1, x + r + 1)] - o[q + Math.max(0, x - r)]; } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[clamp(y, 0, h - 1) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s * k; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } } } return o; };
const freeze = (b, level = 2) => { const n = b.w * b.h, m = b.mix, full = Uint8Array.from(b.high, (v) => v > .05);
  for (let turn = 0; turn < 3; turn++) { const more = []; for (let i = b.w; i < n - b.w; i++) if (!full[i]) { const k = full[i - 1] ? i - 1 : full[i + 1] ? i + 1 : full[i - b.w] ? i - b.w : full[i + b.w] ? i + b.w : 0; if (k) { m[i] = m[k]; more.push(i); } } for (const i of more) full[i] = 1; }     // bare board beside paint takes its mixture, or the edge would be half blue
  const z = new Float32Array(n), one = new Float32Array(4 * n), two = new Float32Array(4 * n); for (let i = 0; i < n; i++) z[i] = b.base[i] * Math.max(.05, 1 - .3 * b.high[i]) + b.high[i]; const near = smooth(z, b.w, b.h, level), far = smooth(z, b.w, b.h, 14);
  for (let i = 0; i < n; i++) { one.set([z[i], b.mix[i], b.high[i], near[i]], 4 * i); two.set([b.when[i], b.base[i], far[i], b.tag[i]], 4 * i); } return { w: b.w, h: b.h, one: picture(b.w, b.h, one), two: picture(b.w, b.h, two, true, gl.RGBA16F) }; };

const LIT = pass(`
    uniform sampler2D one0, two0, one1, two1; uniform vec2 size; uniform vec3 eye, right, down, ahead; uniform float long_, wave, slide, flat_, lens, focus, time, seed, wet, scale, top; uniform vec4 bands[12]; uniform vec3 eyes[16]; uniform vec3 sun; uniform vec4 blade; uniform vec2 blade2; uniform vec3 moves; uniform float still; uniform vec3 screenA, screenB; uniform int many;
    float now; vec2 tip;
    float hash(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
    float grit(float x) { float i = floor(x), f = x - i; return mix(hash(vec3(i, 3., 7.)), hash(vec3(i + 1., 3., 7.)), f * f * (3. - 2. * f)); }
    // The knife: a steel blade that leans forward from the line where it touches, a neck and a wooden handle. s along the way, v across
    float half_(float s) { s /= blade2.y; return s < 0. ? -1. : s < 214. ? 172. - 26. * pow(max(1. - s / 26., 0.), 3.) : s < 292. ? mix(172., 13., smoothstep(214., 292., s)) : s < 372. ? 13. : s < 402. ? 25. : 25. + 13. * sin(min((s - 402.) / 90., 1.) * 1.57); }
    bool knife(vec2 q) { return abs(q.y) < half_(q.x) * blade2.y; }
    // What lies at a place now: height, mixture, thickness, smoothed height. The second picture counts where the blade has passed.
    vec4 here(vec2 p) { vec2 q = p / size; if (still > .5) return texture(one1, q); ivec2 i = ivec2(clamp(p, vec2(0), size - 1.)); float w1 = texelFetch(two1, i, 0).x, w0 = texelFetch(two0, i, 0).x; vec4 a;
      if (w1 >= 0. && now >= w1) a = texture(one1, q); else if (w0 < 0. || now >= w0) a = texture(one0, q); else a = vec4(texelFetch(two0, i, 0).yy, 0, 0).xzzy; return a; }
    float far(vec2 p) { ivec2 i = ivec2(p); vec4 a = texelFetch(two1, i, 0); return a.x >= 0. && now >= a.x ? a.z : texelFetch(two0, i, 0).z; }
    float high(vec2 p) { vec4 h = here(p); return mix(h.x, h.w, wet); }
    // Kubelka and Munk, 1931: the light a layer gives back over a ground, in 16 bands, then as the eye sums them
    vec3 body(float u, float thick, float ground) {
      vec3 sum = vec3(0); for (int i = 0; i < 4; i++) { vec4 rb = bands[i], ry = bands[i + 4]; float sb = (1. - u) * ${SCATTER[0]}.0, sy = u * ${SCATTER[1]}.0, S = sb + sy; vec4 K = sb * (1. - rb) * (1. - rb) / (2. * rb) + sy * (1. - ry) * (1. - ry) / (2. * ry);
        vec4 a = 1. + K / S, b = sqrt(max(a * a - 1., 1e-6)), x = min(b * S * thick * .32, 9.), c = (exp(2. * x) + 1.) / (exp(2. * x) - 1. + 1e-6), R = (1. - ground * (a - b * c)) / (a - ground + b * c);
        for (int k = 0; k < 4; k++) sum += R[k] * eyes[i * 4 + k]; } return max(sum, 0.); }
    vec3 average(float u, float thick, float ground) { return mix(vec3(ground), pow(mix(screenA, screenB, u), vec3(2.2)), 1. - exp(-thick * 2.6)); }
    // The room as wet paint sees it: one low window with bars, a pale wall, a dark side
    vec3 room(vec3 r) { vec3 s = normalize(sun), u = normalize(cross(vec3(0, 0, 1), s)), v = cross(s, u); float f = dot(r, s); vec3 c = mix(vec3(.10, .105, .11), vec3(.26, .265, .275), smoothstep(-.2, 1., r.z)) ; float tip = dot(r.xy, normalize(s.xy)); c += vec3(2.4, 2.45, 2.55) * smoothstep(.0, .34, tip) * smoothstep(.72, .40, tip) * smoothstep(.7, .3, abs(dot(r, u)));
      if (f > 0.) { vec2 p = vec2(dot(r, u), dot(r, v)) / f; vec2 e = smoothstep(vec2(.46, .62), vec2(.40, .56), abs(p)); float bar = smoothstep(.015, .04, abs(p.x)) * smoothstep(.015, .04, abs(p.y + .12)); c += vec3(15., 14.6, 13.8) * e.x * e.y * bar; } return c; }
    void main() { vec3 sum = vec3(0); float cover = 0.; vec2 px = at * vec2(${W}, ${H}); vec3 L = normalize(sun);
      for (int n = 0; n < many; n++) { float f = float(n), open = (f + hash(vec3(px, f + 90.))) / float(many); now = time + moves.z * open; tip = blade.xy + moves.xy * open; vec2 j = vec2(hash(vec3(px, f + seed)), hash(vec3(px, f + 50. + seed))) , o = (px + (vec2(f + j.x, fract(f * .618034 + j.y * .3)) / vec2(float(many), 1.) - .5) - vec2(${W / 2}, ${H / 2}));
        vec3 ro, rd; if (flat_ > .5) { ro = eye + (right * o.x + down * o.y) * scale; rd = ahead; } else { rd = normalize(ahead * long_ + right * o.x + down * o.y); vec3 hit = eye + rd * focus / dot(rd, ahead); float a = 6.28318 * hash(vec3(px, f + 9.)), q = sqrt((f + .5) / float(many)) * lens; ro = eye + (right * cos(a) + down * sin(a)) * q; rd = normalize(hit - ro); }
        // down to the relief
        vec3 p = ro + rd * (top - ro.z) / rd.z; float lean = length(rd.xy) / -rd.z;
        if (lean > .02) { float run = top / -rd.z; int N = 34; float d = run / float(N), t0 = d * hash(vec3(px, f + 77.)), prev = 0.; vec3 q = p; for (int i = 0; i < N; i++) { q = p + rd * t0; if (high(q.xy) >= q.z) break; prev = t0; t0 += d; } float a = prev, b = t0; for (int i = 0; i < 5; i++) { float m = .5 * (a + b); q = p + rd * m; if (high(q.xy) >= q.z) b = m; else a = m; } p = p + rd * b; } else p = ro + rd * ((ro.z) / -rd.z);
        if (p.x < 1. || p.y < 1. || p.x > size.x - 2. || p.y > size.y - 2.) continue;
        vec4 h = here(p.xy); float z = mix(h.x, h.w, wet), e = 1., l = high(p.xy - vec2(e, 0)), r = high(p.xy + vec2(e, 0)), u = high(p.xy - vec2(0, e)), d = high(p.xy + vec2(0, e));
        vec3 N = normalize(vec3(l - r, u - d, 2. * e)); vec2 g = vec2(here(p.xy - vec2(3, 0)).w - here(p.xy + vec2(3, 0)).w, here(p.xy - vec2(0, 3)).w - here(p.xy + vec2(0, 3)).w) / 6.; vec3 D = normalize(vec3(mix(g, vec2(l - r, u - d) * .5, .45), 1.));
        // the window's light, stopped by what stands before it, and the room's, stopped by hollows
        float lit = 1.; { float way = 1.5 + 1.5 * hash(vec3(px, f + 31.)); vec2 w = L.xy / L.z; for (int i = 0; i < 12; i++) { float up = way * L.z; lit = min(lit, 1. - smoothstep(-.05, .30, (high(p.xy + L.xy * way) - z - up) / (2. + way * .25))); way *= 1.38; } }
        float hollow = clamp(1. + (z - far(p.xy)) * .035, .45, 1.15);
        const float TILT = .52; if (blade2.y > 0.) { vec2 to = p.xy - tip, q = vec2(dot(to, blade.zw), dot(to, vec2(-blade.w, blade.z)));
          if (flat_ > .5 && knife(q)) { float s = q.x / blade2.y, v = q.y / blade2.y; vec2 dir = blade.zw, side = vec2(-dir.y, dir.x); vec3 c;
            if (s < 372.) { float bow = TILT * (.55 + .75 * s / 214.) ; vec3 n = normalize(vec3(-dir * bow + side * ((grit(v * 1.1) - .5) * .10 + (grit(v * .19) - .5) * .05 + (s > 292. ? v / 16. : 0.)) + dir * (hash(vec3(px, f + 3.)) - .5) * .16, 1.)); c = room(reflect(rd, n)) * vec3(.50, .51, .53) * .55 + .045 + .40 * smoothstep(150., 20., s + v * .25) * vec3(1., .98, .95) + .5 * exp(-pow((s - 176. + v * .3) / 20., 2.)); c *= .80 + .20 * grit(v * 2.3 + 40.); if (s < 214. && abs(v) > half_(s) - 2.2) c += .5;
              float smear = 9. + 26. * grit(v * .07 + 9.) * grit(v * .3); if (s < smear) c = body(clamp(1. - smoothstep(1.05, 1.7, now) * (.15 + .75 * grit(v * .16)), .1, 1.), 9., .5) * (.8 + .5 * grit(v * .5)) + .25 * smoothstep(.8, 1., grit(v * .33 + s * .02)); }
            else { float r = clamp(v / (s < 402. ? 25. : 38.), -1., 1.); vec3 n = normalize(vec3(side * r * 1.4, sqrt(max(1. - r * r, .02)))); vec3 wood = s < 402. ? vec3(.62, .47, .22) : mix(vec3(.30, .13, .055), vec3(.42, .20, .09), grit(v * 1.3 + sin(s * .02) * 3.)); c = wood * (.35 + 1.1 * max(dot(n, L), 0.)) + room(reflect(rd, n)) * (s < 402. ? .3 : .045); }
            sum += min(c, vec3(6.)); cover += 1.; continue; }
          vec3 M = normalize(L + (vec3(hash(vec3(px, f + 5.)), hash(vec3(px, f + 6.)), hash(vec3(px, f + 7.))) - .5) * .16); float ld = dot(M.xy, blade.zw), lean = tan(TILT), way = (blade2.x + max(q.x, 0.) * lean - z) / max(M.z - ld * lean, .05); if (way > 0. && knife(q + way * vec2(ld, dot(M.xy, vec2(-blade.w, blade.z))))) lit = 0.; }
        float falls = 2.05 * max(dot(D, L), 0.) * lit / L.z * .42, sky = (.36 + .16 * D.z) * hollow;
        float parts = h.y; if (texelFetch(two1, ivec2(p.xy), 0).w > .5) parts = slide + (parts - .5) * .8; parts = clamp(parts, 0., 1.);
        vec3 base = p.x < wave ? body(parts, h.z, .93) : average(parts, h.z, .93), c = base * (falls * vec3(1.04, 1., .94) + sky * vec3(.95, 1., 1.07));
        float shine = smoothstep(.15, 1.5, h.z); vec3 V = -rd, R = reflect(rd, N); float F = .04 + .96 * pow(1. - max(dot(N, V), 0.), 5.); c = c * (1. - F * shine) + room(R) * F * shine * mix(.45, 1., lit);
        sum += min(c, vec3(6.)); cover += 1.; }
      colour = vec4(sum, cover) / float(many); }`);
const LAST = pass(`
    uniform sampler2D lit, words; uniform vec3 paper; uniform float seed, exposure, grain;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() { vec2 px = at * vec2(${W}, ${H}), up = vec2(at.x, 1. - at.y); vec4 all = texture(lit, up); vec3 c = all.rgb, glow = vec3(0); for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) + .5) * 5.5; glow += max(texture(lit, up + vec2(cos(a), sin(a)) * r / vec2(${W}, ${H})).rgb - 1.7, 0.) / 24.; } c += glow * vec3(.5, .42, .36);
      c *= exposure; float m = max(c.r, max(c.g, c.b)); vec3 each = mix(c, 1. - exp(-(c - .72) / .28) * .28, step(.72, c)); c = mix(each, m > .72 ? c * (1. - exp(-(m - .72) / .28) * .28) / m : c, .42); vec2 v = at - .5; c *= 1. - .16 * dot(v, v);
      c = mix(vec3(dot(c, vec3(.21, .72, .07))), c, 1.02); c = .006 + .985 * c; c = pow(max(c, 0.), vec3(1. / 2.2));
      c = c + paper * (1. - all.a) * step(.001, 1. - all.a); if (all.a < .001) c = paper; vec4 w = texture(words, at); c = c * (1. - w.a) + w.rgb;
      float g = hash(floor(px / 1.6) + seed * 17.) + hash(px + seed * 31.) - 1.; colour = vec4(c + g * grain, 1); }`);
const BANDS = [...BLUE, ...YELLOW], EYES = BLUE.flatMap((_, i) => EYE.map((w) => w[i]));
const LIGHT = target(W, H);

const words = Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d"), wordsNow = drawn(words);

// ---- The boards, each laid when it is first needed ----
const boards = new Map(), get = (name) => { if (!boards.has(name)) { if (boards.size) { const [old] = boards.keys(); for (const b of [boards.get(old).before, boards.get(old).after]) { gl.deleteTexture(b.one); gl.deleteTexture(b.two); } boards.delete(old); } boards.set(name, BOARDS[name]()); } return boards.get(name); };
// the two bars of the first two shots: where from, where to, how wide, on a picture of 1920 by 1080
const BARS = [{ from: [130, 592], to: [1790, 388], wide: 356 }, { from: [1236, 78], to: [1420, 962], wide: 316 }];
const LAID = [.7, 2.2];                          // when the yellow goes over the blue in the second shot
const PAD = 40, bar = ({ from, to, wide }, k) => ({ from: from.map((v) => (v + PAD) * k), to: to.map((v) => (v + PAD) * k), wide: wide * k });
const TINTS = [.24, .30, .36, .42, .48, .54, .60, .66, .72, .77, .82, .86, .90, .935, .965], NAMES = ["Deep End", "Mallard", "Bottle", "Fir", "Billiards", "Park Bench", "Wellington", "Envy", "The Other Side", "Frog", "Pea", "Granny Smith", "Gooseberry", "Nettle Tea", "Not Ripe Yet"];
const leads = ([r, g, b]) => g > r && g > b;     // green is what the green lamp leads: true of every dab, and of no average of the two
if (!TINTS.every((u) => leads(mixed(u))) || Array.from({ length: 101 }, (_, i) => average(i / 100)).some(leads)) throw new Error("the chart would lie");
const cell = (i) => [664 + (i % 4) * 306, 84 + (i >> 2) * 250], CAME = (i) => .3 + i * .16, LEFT = 3.6;
const BOARDS = {
  wide() { const k = 1.4, b = board((W + 2 * PAD) * k, (H + 2 * PAD) * k); lay(b, { ...bar(BARS[0], k), mix: 0, load: 42000, gap: 10, seed: 1, start: -1, last: -1, size: 1.7 }); const before = freeze(b); lay(b, { ...bar(BARS[1], k), mix: 1, load: 9500, gap: 10, seed: 2, start: LAID[0], last: LAID[1], size: 1.7 }); return { before, after: freeze(b), k }; },
  blue() { const b = board(2600, 2000, 3); lay(b, { from: [-300, 1345], to: [1700, 1215], wide: 900, mix: 0, load: 160000, gap: 26, seed: 4, size: 3.6 }); const f = freeze(b, 4); return { before: f, after: f }; },
  yellow() { const b = board(2600, 2000, 3); lay(b, { from: [2900, 1330], to: [1110, 1210], wide: 900, mix: 1, load: 160000, gap: 26, seed: 9, size: 3.6 }); const f = freeze(b, 4); return { before: f, after: f }; },
  green() { const b = board(2600, 2200, 3); lay(b, { from: [-300, 1420], to: [2900, 1360], wide: 720, mix: 0, load: 160000, gap: 26, seed: 6, size: 3.6 }); lay(b, { from: [1590, 2500], to: [1430, 640], wide: 660, mix: 1, load: 72000, gap: 26, seed: 7, size: 3.6 }); const f = freeze(b, 4); return { before: f, after: f }; },
  picture() { const k = 1.3, w = 1200 * k, h = 720 * k, b = board(w, h), go = (x0, y0, x1, y1, wide, mix, more) => lay(b, { from: [x0 * k, y0 * k], to: [x1 * k, y1 * k], wide: wide * k, mix, gap: 6, load: 14000, size: 1.1, take: .1, ...more });
    go(50, 110, 1150, 96, 130, 0, { seed: 11, gap: 3.5 }); go(1155, 215, 45, 222, 130, 0, { seed: 12, gap: 4 }); go(48, 322, 1150, 330, 130, 0, { seed: 13, gap: 3 }); 
    const cx = 860 * k, cy = 205 * k, r = 96 * k; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x - cx, y - cy) < r) { b.high[y * b.w + x] = 0; }
    lay(b, { from: [cx, cy], to: [cx, cy], round: 47 * k, turn: 2.2, wide: 92 * k, mix: 1, gap: 9, load: 9000, seed: 14, take: .05 });
    go(1150, 440, 330, 470, 190, .34, { seed: 15, bend: 70 * k, tag: 0 }); go(46, 455, 760, 500, 200, .46, { seed: 16, bend: -60 * k });
    go(48, 560, 1152, 545, 130, .5, { seed: 17, bend: -30 * k, tag: 1 }); go(1150, 625, 50, 640, 130, .5, { seed: 18, tag: 1, gap: 7 });
    const f = freeze(b); return { before: f, after: f, k }; },
  chart() { const k = 1.2, b = board((W + 2 * PAD) * k, (H + 2 * PAD) * k), before = freeze(b); TINTS.forEach((u, i) => { const [x, y] = cell(i), a = 14 * (noise(i * 3.7, 5) - .5), c = 14 * (noise(i * 2.9, 8) - .5); lay(b, { ...bar({ from: [x + 4, y + 62 + a], to: [x + 236, y + 62 + c], wide: 126 }, k), mix: u, load: 6000, gap: 9 + 3 * noise(i * 1.9, 3), seed: 20 + i, start: CAME(i), last: CAME(i) + .26, size: 1.35, comb: .25 + 1.1 * TABLE[i * 7 + 3], tail: .4 + TABLE[i * 5 + 1] }); }); return { before, after: freeze(b), k }; },
};

const PAPER = [241, 240, 236], INK = "#161616", FACE = '"Helvetica Neue"', g = words;
const say = (text, x, y, size, { weight = 500, colour = INK, align = "left", space = -.018 } = {}) => stage.says(text, () => { g.font = `${weight} ${size}px ${FACE}`; g.letterSpacing = space * size + "px"; g.textAlign = align; g.fillStyle = colour; g.fillText(text, x, y); return g.measureText(text).width; });
const show = (name, view) => { const b = get(name); LIT(LIGHT, { one0: b.before.one, two0: b.before.two, one1: b.after.one, two1: b.after.two, size: [b.after.w, b.after.h], bands: BANDS, eyes: EYES, screenA: A.map((v) => v / 255), screenB: B.map((v) => v / 255), sun: [-.74, -.42, .46], many: 12, seed: 1, wet: .15, time: 1e6, still: b.before === b.after ? 1 : 0, moves: [0, 0, 0], wave: 1e6, slide: .5, blade: [0, 0, 1, 0], blade2: [0, 0], long_: 4000, ...view }); };
const above = (k, x, y, time, zoom = 1) => ({ flat_: 1, eye: [x * k, y * k, 100], right: [1, 0, 0], down: [0, 1, 0], ahead: [0, 0, -1], scale: k / zoom, top: 60, time, lens: 0, focus: 1 });
// a camera that leans over the board: what it looks at, how far it is tipped, which way it is turned, how many cells a pixel sees, how wide its lens is open
const leaning = ([x, y, z], tip, turn, cells, lens, more) => { const c = Math.cos(tip), s = Math.sin(tip), a = Math.cos(turn), b = Math.sin(turn), ahead = [b * s, -a * s, -c], right = [a, b, 0], down = [ahead[2] * right[1], -ahead[2] * right[0], ahead[1] * right[0] - ahead[0] * right[1]], far = 4000 * cells; return { flat_: 0, eye: [x - ahead[0] * far, y - ahead[1] * far, z - ahead[2] * far], right, down, ahead, focus: far, lens, top: 130, scale: 1, wet: .35, many: 18, ...more }; };

let grain = 0, lit = false;
const flatBar = ({ from, to, wide }, p, colour) => { const L = Math.hypot(to[0] - from[0], to[1] - from[1]), x = (to[0] - from[0]) / L, y = (to[1] - from[1]) / L, e = [from[0] + x * L * p, from[1] + y * L * p], h = wide / 2, path = new Path2D(); [[from[0] - y * h, from[1] + x * h], [from[0] + y * h, from[1] - x * h], [e[0] + y * h, e[1] - x * h], [e[0] - y * h, e[1] + x * h]].forEach((q, i) => path[i ? "lineTo" : "moveTo"](...q)); path.closePath(); if (colour) { g.fillStyle = colour; g.fill(path); } return { path, end: e }; };
const pointer = (x, y, s = 2.1) => { g.save(); g.translate(x, y); g.scale(s, s); const p = new Path2D("M0 0 L0 21 L5 16.4 L8.4 24 L12 22.4 L8.7 15 L15.4 15 Z"); g.lineJoin = "round"; g.lineWidth = 2.4; g.strokeStyle = "#fff"; g.stroke(p); g.fillStyle = "#111"; g.fill(p); g.restore(); };

// ---- The film ----
const AT = { flat: 0, wet: 3.5, red: 7.3, blue: 8.8, green: 10.3, tool: 12.2, chart: 17.3, end: 23 }, OVER = 1.85, CLICK = 2.1;
const way = (t) => soft((t - LAID[0]) / (LAID[1] - LAID[0])), SHOTS = [], shot = (name, from, to, draw) => { stage.scene(name, from, to); SHOTS.push({ from, to, draw }); };
const line = (last) => { say("Blue and yellow", 150, 884, 96); const w = say("make ", 150, 988, 96); if (last) say(last, 150 + w, 988, 96); };

shot("grey", AT.flat, AT.wet, (t) => {
  const p = mix(.18, 1, soft((t - .35) / 1.3)), a = flatBar(BARS[0], 1, hex(A)), b = flatBar(BARS[1], p, hex(B)); g.save(); g.clip(a.path); flatBar(BARS[1], p, hex(average(.5))); g.restore();
  say(hex(A), 182, 500, 38, { colour: "#fff", weight: 400, space: 0 }); say(hex(B), 1130, 152, 38, { weight: 400, space: 0 }); if (t > OVER) say(hex(average(.5)), 1322, 482, 38, { align: "center", weight: 400, space: 0 });
  line(t > OVER && "grey."); pointer(...b.end); });

shot("green", AT.wet, AT.red, (t) => { lit = true; grain = .02; const k = 1.4, { from, to } = BARS[1], L = Math.hypot(to[0] - from[0], to[1] - from[1]), d = [(to[0] - from[0]) / L, (to[1] - from[1]) / L];
  const knife = (t) => mix(-6, L, way(t)) + 1500 * clamp((t - LAID[1]) / .62) ** 2 * 1.4, laid = (t) => way(t) <= 0 ? 0 : way(t) >= 1 ? 9 : mix(LAID[0], LAID[1], way(t)), s = knife(t), later = t + .5 / stage.fps, step = (knife(later) - s) * k;
  show("wide", { ...above(k, W / 2 + PAD, H / 2 + PAD, laid(t)), many: 16, wet: .08 + .25 * soft((t - 1.6) / 2), moves: [d[0] * step, d[1] * step, laid(t) > 0 && laid(later) < 9 ? laid(later) - laid(t) : 0],
    blade: [(from[0] + PAD + d[0] * s) * k, (from[1] + PAD + d[1] * s) * k, ...d], blade2: [(130 * (1 - soft((t - LAID[0] + .42) / .4)) + 160 * soft((t - LAID[1] - .02) / .3)) * k, t < LAID[1] + .64 ? k : 0] });
  line(t > 2.7 && "green."); });

const near = (name, look, a, b) => (t, p) => { lit = true; grain = .024; show(name, look(p)); say(a, 120, 190, 92); say(b, 120, 292, 92); };
shot("keeps the red", AT.red, AT.blue, near("blue", (p) => leaning([1270 + 60 * p, 1010, 20], .95, .12, .62, 30), "Blue paint keeps", "the red light."));
shot("keeps the blue", AT.blue, AT.green, near("yellow", (p) => leaning([1330 - 60 * p, 1010, 20], .95, -.10, .62, 30), "Yellow paint keeps", "the blue."));
shot("gets away", AT.green, AT.tool, near("green", (p) => leaning([1290, 1080 - 70 * p, 20], .9, .06, .62, 30), "Only green", "gets away."));

shot("tool", AT.tool, AT.chart, (t) => { lit = true; const k = 1.3, X = 96, Y = 900, wide = 1200, R = 1368, slide = keys(t, [[0, .1], [.45, .1], [1.35, .5, "ease-in-out"], [3.55, .5], [4.4, .75, "ease-in-out"]]), wave = mix(-80, 1700, soft((t - CLICK - .03) / .75)), on = t > CLICK;
  show("picture", { ...above(k, W / 2 - 96, H / 2 - 112, 1e6), slide, wave });
  for (let i = 0; i < wide; i++) { g.fillStyle = hex(i * k < wave ? mixed(i / (wide - 1)) : average(i / (wide - 1))); g.fillRect(X + i, Y, 1, 48); }
  const knob = [X + slide * wide, Y + 24], now = hex(slide * wide * k < wave ? mixed(slide) : average(slide)); g.beginPath(); g.arc(...knob, 40, 0, TAU); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); g.beginPath(); g.arc(...knob, 30, 0, TAU); g.fillStyle = now; g.fill();
  say(now, R, Y + 38, 44, { weight: 400, space: 0 });
  // the only other control there is
  const half = 228, S = 744, x = R + (on ? half : 0); g.fillStyle = "#dedcd6"; g.fillRect(R, S, 2 * half, 88); g.fillStyle = INK; g.fillRect(x, S, half, 88); say("Screen", R + half / 2, S + 57, 38, { align: "center", colour: on ? INK : "#fff", space: 0 }); say("Paint", R + half * 1.5, S + 57, 38, { align: "center", colour: on ? "#fff" : INK, space: 0 });
  say("Grass, mixed", R, 164, 72); say(on ? "in Linseed." : "on a screen.", R, 246, 72);
  const grip = [knob[0] + 4, knob[1] + 6], at = keys(t, [[0, [mix(X, X + wide, .1) + 4, grip[1]]], [.45, [mix(X, X + wide, .1) + 4, grip[1]]], [1.35, [X + wide / 2 + 4, grip[1]], "ease-in-out"], [1.45, [X + wide / 2 + 4, grip[1]]], [2, [R + half * 1.5 + 60, S + 50], "ease-in-out"], [2.75, [R + half * 1.5 + 60, S + 50]], [3.4, [X + wide / 2 + 4, grip[1]], "ease-in-out"], [3.55, [X + wide / 2 + 4, grip[1]]], [4.4, [X + wide * .75 + 4, grip[1]], "ease-in-out"]]);
  pointer(...at, 2); });

shot("chart", AT.chart, AT.end, (t) => { lit = true; grain = .018; show("chart", { ...above(1.2, W / 2 + PAD, H / 2 + PAD, t), moves: [0, 0, .5 / stage.fps] }); say("Linseed", 92, 188, 128); say("Colour that", 98, 942, 54); say("mixes like paint.", 98, 1006, 54);
  TINTS.forEach((u, i) => { if (t > CAME(i)) { const [x, y] = cell(i); say(NAMES[i], x, y + 172, 34, { weight: 400, space: -.005 }); } }); if (t > LEFT) { const [x, y] = cell(15); g.fillStyle = hex(average(.5)); g.fillRect(x, y, 240, 124); say("Grey, discontinued", x, y + 172, 34, { weight: 400, space: -.005 }); } });

stage.draw((time) => {
  g.clearRect(0, 0, W, H); lit = false; grain = 0; const now = SHOTS.findLast((s) => time >= s.from - 1e-6), t = time - now.from; now.draw(t, t / (now.to - now.from));
  if (!lit) { gl.bindFramebuffer(gl.FRAMEBUFFER, LIGHT.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
  LAST(null, { lit: LIGHT.t, words: wordsNow(), paper: PAPER.map((v) => v / 255), seed: Math.floor(time * stage.fps + .01) % 97, exposure: 1, grain }); gl.finish();
  const dot = new Uint8Array(4); gl.readPixels(960, 1070, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !(dot[0] + dot[1] + dot[2])) throw new Error("lost the graphics card");
});
