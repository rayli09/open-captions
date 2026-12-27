// ---------------------------------------------------------------- one dust, two inks
// Every speck is a small quad whose place is a function of its number and the time, so any frame can be drawn alone.
// The specks go into `ink`, an amount of dust for every point. The last shader lays them over a mass of dust that is
// white, black or in between: where the two meet, one turns the other over.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, p) => a + (b - a) * p;
const ease = (p) => ((p = clamp(p)), p * p * (3 - 2 * p));
const out3 = (p) => 1 - (1 - clamp(p)) ** 3;

const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  const vec2 S = vec2(1920, 1080);
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return v; }`;

const SPECK = `${HEAD}
  uniform int kind; uniform float t, blur, grow, gone; uniform vec2 dot_; uniform sampler2D letters;
  out vec2 at; flat out vec2 body; out float amount;
  const float LEAN = -.56; // the one direction everything has: up to the right
  float bell(float a, float b) { return sqrt(-2. * log(a + 1e-6)) * cos(6.2832 * b); }
  vec2 node(float i) { if (i < .5) return dot_; float a = i * 2.39996 + .5, r = 210. + 880. * sqrt(i / 61.); return dot_ + vec2(170., -20.) * min(1., i / 9.) + vec2(cos(a) * r * 1.18, sin(a) * r * .62) + (vec2(hash(vec2(i, 3)), hash(vec2(i, 4))) - .5) * 90.; }
  // Where a speck is: place, width, how bright.
  vec4 place(float n, float t) {
    float a = hash(vec2(n, 1)), b = hash(vec2(n, 2)), c = hash(vec2(n, 3)), d = hash(vec2(n, 4)), e = hash(vec2(n, 5));
    if (kind == 0) { // in space, and the camera flies through it
      float z = fract(a - t * .045) * 3000. + 60.; vec2 p = (vec2(b, c) - .5) * vec2(5200., 3200.) + 60. * vec2(sin(t * .4 + d * 6.), cos(t * .33 + e * 6.));
      return vec4(S / 2. + p * 900. / z, 1.2 + 2400. * (.5 + d) / z, smoothstep(60., 300., z) * smoothstep(3060., 2300., z) * .8); }
    if (kind == 1) { // beads on threads, all from one point
      float k = floor(a * 170.), h = hash(vec2(k, 11)), g = hash(vec2(k, 12)), w = hash(vec2(k, 13)); bool with = h < .72;
      float dir = with ? LEAN + .30 * bell(g, w) : g * 6.2832, len = with ? 900. + 1500. * w : 300. + 900. * w; vec2 to = vec2(cos(dir), sin(dir)), side = vec2(-to.y, to.x) * (w - .5) * (with ? 700. : 900.);
      float u = fract((floor(b * 150.) + c * .10) / 150. + t * .035 * (.4 + g)); vec2 p = mix(mix(vec2(0), to * len * .45 + side, u), mix(to * len * .45 + side, to * len - side * hash(vec2(k, 14)), u), u);
      p += .8 * vec2(bell(d, e), bell(e, d)); return vec4(dot_ + p, 1.7 + 2.2 * w * w, step(u, grow * (.6 + .8 * h)) * (.35 + .65 * hash(vec2(k, 15))) * smoothstep(1., .85, u)); }
    if (kind == 2) { // drawn into the point
      float s = max(0., t), dir = c < .80 ? LEAN + mix(.16, 1.25, hash(vec2(n, 8)) * hash(vec2(n, 9))) * bell(a, d) + .06 : a * 6.2832, r0 = 40. + 2300. * pow(b, .62) * (.55 + .9 * hash(vec2(n, 6)) * hash(vec2(n, 7)) + .4 * noise(vec2(dir * 5., 3.))), r = r0 * exp(-(.22 * s + .05 * s * s * s) * (.8 + .4 * e));
      dir += 26. / (r + 60.) * (e - .5) + .10 * sin(r / 190. + d * 6.); return vec4(dot_ + r * vec2(cos(dir), sin(dir)), 1.6 + 3.4 * e * e, min(1., s * 2.) * step(2.5, r)); }
    if (kind == 3) { // and out of it
      float s = max(0., t), flake = floor(a * 34.), dir = LEAN + (hash(vec2(flake, 21)) - .5) * 6.2832; dir = mix(dir, LEAN, .55 * step(.4, hash(vec2(flake, 22)))) + .16 * bell(b, d) * hash(vec2(flake, 23)); float far = 20. + 1650. * pow(c, .8) * (.35 + hash(vec2(flake, 24)));
      float r = far * (1. - exp(-2.6 * s)) + 260. * s * c; return vec4(dot_ + r * vec2(cos(dir), sin(dir)) + 16. * (vec2(d, e) - .5) * s, 1.8 + pow(e, 9.) * 34. * min(1., s), smoothstep(0., .06, s) * exp(-1.1 * s) * 1.6); }
    if (kind == 4) { // rivers from card to card
      float i = 1. + floor(a * 61.), up = floor(i * .40), depth = floor(log2(i) / 1.32); vec2 A = node(up), B = node(i); float u = fract(b + t * .05), k = .5 + .5 * hash(vec2(i, 31)); vec2 to = B - A, side = normalize(vec2(-to.y, to.x));
      float body = sin(3.1416 * u), wave = (noise(vec2(u * 3. + i * 5., t * .10)) - .5) * 150. * body, q = bell(c, d); vec2 p = A + to * u + side * (wave + q * mix(3., 20. * k, body) * (e < .13 ? 3.2 : 1.));
      p += 10. * (vec2(noise(p / 60. + t * .2), noise(p / 60. + 40. - t * .2)) - .5); if (hash(vec2(n, 6)) < .2) p = B + 11. * vec2(q, bell(d, c));
      float on = smoothstep(depth * .16 + u * .16, depth * .16 + u * .16 + .03, grow), late = max(0., gone - distance(p, dot_) / 1500.); p.y += 420. * late * late * (.5 + e); p.x += 50. * late * (d - .5);
      return vec4(p, 1.5 + 2.3 * d * d, on * .75 * exp(-1.7 * late)); }
    // the letters of a name
    ivec2 at = ivec2(int(n) % 256, int(n) / 256); vec2 goal = texelFetch(letters, at, 0).xy; float go = clamp(grow * 2. - .7 * (goal.x / S.x) - .25 * e, 0., 1.); go = go * go * (3. - 2. * go);
    vec2 from = vec2(goal.x + 900. * (a - .42), 540. + 1500. * (b - .5)) + 130. * vec2(noise(vec2(d * 9., t * .4)), noise(vec2(e * 9., t * .4))); vec2 p = mix(from, goal, go) + sin(go * 3.1416) * 110. * vec2(-(goal.y - 540.) / 300., (goal.x - 960.) / 700.);
    return vec4(p + .5 * vec2(sin(t * 3. + a * 40.), cos(t * 2.6 + b * 40.)), mix(1.6 + 3. * c * c, 2.5, go), mix(.55, 1., go));
  }
  void main() {
    float n = float(gl_InstanceID); vec4 now = place(n, t), was = place(n, t - blur * (kind == 2 ? 2.6 : 1.)); vec2 run = now.xy - was.xy; if (dot(run, run) > 90000.) run = vec2(0); float len = length(run); vec2 x = len > .01 ? run / len : vec2(1, 0), y = vec2(-x.y, x.x);
    vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float w = max(now.z, 1.5) * .5 + .6; at = vec2(q.x * (len * .5 + w), q.y * w); amount = now.w * min(1., now.z / 1.5) * (w * 2.) / (w * 2. + len);
    if (now.z > 9.) amount *= 5. / now.z; vec2 p = now.xy - run * .5 + x * at.x + y * at.y; body = vec2(len * .5, w);
    gl_Position = now.w <= .001 ? vec4(9, 9, 9, 1) : vec4(p.x / S.x * 2. - 1., 1. - p.y / S.y * 2., 0, 1);
  }`;
const ROUND = `${HEAD} in vec2 at; flat in vec2 body; in float amount; out vec4 o; void main() { o = vec4(amount * smoothstep(1., .55, length(vec2(max(0., abs(at.x) - body.x), at.y)) / body.y)); }`;

// Small printed things in space: far away they are dust as well.
const TAG = `${HEAD}
  uniform float t, zoom, sharp, rows; uniform vec2 aim; out vec2 at; out float amount, soft;
  void main() { float n = float(gl_InstanceID), a = hash(vec2(n, 51)), b = hash(vec2(n, 52)), c = hash(vec2(n, 53)), z = fract(a - t * zoom) * 2600. + 40., row = floor(hash(vec2(n + floor(a - t * zoom) * 977., 54)) * rows);
    vec2 p = (vec2(b, c) - .5) * vec2(4200., 2600.) - aim; float big = 900. / z; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 w = S / 2. + (p + (q - .5) * vec2(330., 330. / 16.)) * big;
    at = vec2(q.x, (row + q.y) / rows); amount = smoothstep(60., 200., z) * smoothstep(1650., 800., z); soft = clamp(abs(z - sharp) / sharp * 3.2 - .5, 0., 5.) * min(1., big * 1.4); gl_Position = vec4(w.x / S.x * 2. - 1., 1. - w.y / S.y * 2., 0, 1); }`;
const PRINT = `${HEAD} in vec2 at; in float amount, soft; out vec4 o; uniform sampler2D sheet; void main() { float s = pow(2., soft); vec2 e = vec2(textureSize(sheet, 0)); float v = 0.; for (int i = 0; i < 9; i++) { vec2 d = vec2(i % 3 - 1, i / 3 - 1) * s * .55 / e; v += textureLod(sheet, at + d, max(0., soft - .5) + log2(max(1., length(dFdx(at * e))))).r; } o = vec4(v / 9. * amount * 1.25); }`;

const LOOK = `${HEAD}
  in vec2 at; out vec4 colour; uniform sampler2D ink, words, card; uniform float frame, t, solid, level, slope, big, drift, gain, core, coreInk, wordsOn, cardOn, turn, dim, side; uniform vec2 dot_;
  // The mass: an uneven field, and where it thins out, single grains of three sizes.
  float grains(vec2 p, float size, float f, float k) { vec2 c = floor(p / size); float v = 0.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = c + vec2(i, j); float h = hash(g + k * 71.); vec2 o = (g + .5 + (vec2(hash(g + 9. + k * 31.), hash(g + 23. + k * 17.)) - .5) * .9) * size; float r = size * .62 * clamp((f - h * .8) * 2.4, 0., 1.); v = max(v, smoothstep(r + .8, r - .8, length(p - o)) * step(.4, r)); } return v; }
  void main() {
    vec2 p = at * S, lean = vec2(.848, -.530); vec4 w = texture(words, at); float halo = smoothstep(.0, .13, textureLod(words, at, 6.5).a + .6 * textureLod(words, at, 5.5).a) * wordsOn;
    vec2 q = (p - S / 2.) / big; float warp = fbm(q * 1.3 + vec2(3., drift * .5)); float f = fbm(q * 1.05 + lean * -drift + warp * 1.5) + .16 * fbm(q * 7. + drift * 2.) - .08; f = (f - .5) * 2.4 + level + slope * dot((p - S / 2.) / 1000., -lean);
    f = mix(f, side > 0. || side == 0. && f > .5 ? 1.7 : -.7, halo * .95); /* the dust makes room for the words */ float m = 0.;
    if (f > .02 && f < 1.25) { vec2 d = vec2(drift * -160.) * lean; m = max(max(grains(p + d, 3.4, f - .06, 1.), grains(p + d * 1.4, 5.5, f - .20, 2.) * .92), grains(p + d * 2., 9., f - .42, 3.) * .85); m = max(m, smoothstep(.92, 1.25, f)); } else m = step(.5, f);
    m = mix(m, 1., solid); float tone = 1. - .10 * smoothstep(.25, .8, length(at - .5)) - .05 * fbm(q * 3.); m *= tone;
    float d = 1. - exp(-texture(ink, vec2(at.x, 1. - at.y)).r * gain * (1. - .93 * halo)); float v = mix(m, .93 * (1. - m) , clamp(d, 0., 1.)); v = max(v, 0.);
    float c = smoothstep(core + 1.2, core - 1.2, length(p - dot_) + 1.6 * (noise(p / 4.) - .5)); v = mix(v, coreInk, c * step(.5, core));
    v = mix(v, m > .5 ? 0. : .97, w.a * wordsOn); v = mix(v, 1. - v, turn) * dim;
    vec4 k = texture(card, at); v = mix(v, k.r / max(k.a, .001), k.a * cardOn);
    float g = noise(p / 1.3 + frame * 37.) + noise(p / 2.1 + frame * 71.) - 1.; v += g * .030 * (1. - .4 * v);
    colour = vec4(mix(vec3(.022, .026, .058), vec3(.905, .910, .895), clamp(v, 0., 1.2)), 1);
  }`;

function dust(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_float_blend");
  const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, v)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const names = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(p, i); names[u.name] = [gl.getUniformLocation(p, u.name), u.type]; }
    return (values) => { gl.useProgram(p); for (const [k, v] of Object.entries(values)) { const u = names[k]; if (!u) continue; if (Array.isArray(v)) gl[`uniform${v.length}f`](u[0], ...v); else if (u[1] === gl.INT || u[1] === gl.SAMPLER_2D) gl.uniform1i(u[0], v); else gl.uniform1f(u[0], v); } }; };
  const speck = program(SPECK, ROUND), tag = program(TAG, PRINT), look = program(`${HEAD} out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`, LOOK);
  const texture = (unit, small = gl.LINEAR) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, small); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, small === gl.NEAREST ? gl.NEAREST : gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x; };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const ink = texture(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1920, 1080, 0, gl.RED, gl.HALF_FLOAT, null); const into = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, ink, 0);
  texture(1, gl.LINEAR_MIPMAP_LINEAR); texture(2); texture(3, gl.LINEAR_MIPMAP_LINEAR); texture(4, gl.NEAREST);
  const load = (unit, picture, mips) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); if (mips) gl.generateMipmap(gl.TEXTURE_2D); };
  return {
    words: (picture) => load(1, picture, true), card: (picture) => load(2, picture), tags: (picture) => load(3, picture, true),
    letters: (places) => { gl.activeTexture(gl.TEXTURE4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, 256, places.length / 512, 0, gl.RG, gl.FLOAT, places); },
    // `specks`: groups of [how many, { kind, t, ... }]; `tags`: the same for the printed ones; the rest is for LOOK.
    draw({ specks = [], tags = [], ...rest }) {
      gl.viewport(0, 0, 1920, 1080); gl.bindFramebuffer(gl.FRAMEBUFFER, into); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const dot_ = rest.dot_;
      for (const [n, u] of specks) { speck({ letters: 4, blur: .5 / 24, grow: 1, gone: 0, dot_, ...u }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
      for (const [n, u] of tags) { tag({ sheet: 3, aim: [0, 0], ...u }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
      gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      look({ ink: 0, words: 1, card: 2, solid: 0, level: .5, slope: 0, big: 900, drift: 0, gain: 1.6, core: 0, coreInk: 0, wordsOn: 0, cardOn: 0, turn: 0, dim: 1, side: 0, ...rest }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();
    },
  };
}
