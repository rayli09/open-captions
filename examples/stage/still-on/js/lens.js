// ---------------------------------------------------------------- one lens, several film stocks
// Shots, worlds, words and the product all go through `FRAGMENT`. What is written on `W` is added as light (or as ink), what is laid on `P` is part of the scene.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out3 = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sheet = () => Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });

const FRAGMENT = `#version 300 es
  precision highp float; precision highp int;
  in vec2 at; out vec4 colour;
  uniform sampler2D A, words, page;
  uniform float frame, kind, spin, ink, glass, smear, zoom, led, grain, mono, sat, soft, vig, bleed, gain, gamma, tooth, dot_, hush, wordsoft, coarse;
  uniform vec3 low, high, box; uniform vec4 point;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  const vec2 SIZE = vec2(1920, 1080);
  const float RIM = 2150., TOP = 572.;
  // The scene at a point of the frame, before light and film. lod: how far out of focus.
  vec3 scene(vec2 p, float lod) {
    vec2 uv = p / SIZE;
    if (kind > .5) { vec2 c = p - vec2(960., TOP + RIM); float s = atan(c.x, -c.y) * RIM + spin, d = RIM - length(c); uv = vec2((s + 1300.) / 2600., (clamp(d, -590., 590.) + 600.) / 1200.); }
    vec3 c = textureLod(A, uv, lod).rgb; vec4 o = textureLod(page, p / SIZE, max(0., lod - .3)); return c * (1. - o.a) + o.rgb;
  }
  vec3 blurred(vec2 p, float lod) {
    if (smear > 0.) { vec3 c = vec3(0); for (int i = 0; i < 17; i++) c += scene(p + vec2((float(i) - 8. + hash(p) - .5) * smear / 8., 0), max(lod, log2(1. + smear / 12.))); return c / 17.; }
    if (zoom > 0.) { vec3 c = vec3(0); for (int i = 0; i < 14; i++) c += scene(mix(p, SIZE / 2., zoom * (float(i) + hash(p)) / 14.), lod + zoom * 2.); return c / 14.; }
    return scene(p, lod);
  }
  vec3 grade(vec3 c) {
    float y = dot(c, vec3(.3, .55, .15)); c = max(mix(vec3(y), c, sat), 0.) * gain; if (mono > 0.) c = vec3(dot(c, vec3(.3, .55, .15)));
    c = pow(c, vec3(gamma)); y = clamp(dot(c, vec3(.3, .55, .15)), 0., 1.);
    c = c * mix(low, high, smoothstep(.05, .75, y)); return mix(c, c * c * (3. - 2. * min(c, vec3(1))), .3);
  }
  float word(vec2 p) {
    if (glass > 0.) { float n = glass * 7.; p += vec2(sin(p.x / 40. + hash(vec2(n, 1)) * 6.3 + p.y / 500.) * 13. + sin(p.x / 90. + hash(vec2(n, 2)) * 6.3) * 26. + sin(p.x / 211. + hash(vec2(n, 3)) * 6.3) * 34., sin(p.x / 31. + hash(vec2(n, 4)) * 6.3) * 9. + sin(p.x / 73. + hash(vec2(n, 5)) * 6.3) * 20.) * .5 * glass; }
    vec2 uv = p / SIZE; float a = textureLod(words, uv, wordsoft).a;
    if (smear > 0.) { a = 0.; for (int i = 0; i < 13; i++) a += textureLod(words, (p + vec2((float(i) - 6.5 + hash(p + 7.)) * smear / 13., 0)) / SIZE, 1.).a / 13.; return a; }
    if (wordsoft < .5) { float e = .55 * a + .45 * textureLod(words, uv, 1.2).a; float n = (noise(p * .9 + floor(frame / 4.) * 17.) - .5) * tooth; a = smoothstep(.30, .62, e + n * min(1., 8. * e) * min(1., 5. * (1. - e))); }
    if (glass > 0.) a *= clamp(1.15 - .2 * glass + .5 * sin(p.x / 58. + glass * 3.), 0., 1.);
    return a;
  }
  void main() {
    vec2 px = at * SIZE, sway = coarse * vec2(hash(vec2(frame, 5.)) - .5, 1.6 * (hash(vec2(frame, 6.)) - .5)) + .8 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), p = px + sway;
    // It all runs back into one point of light: \`point\` is the middle, how large the picture still is, and its turn.
    float shown = 1., rim = 1.;
    if (point.z < 1.) { vec2 q = (p - vec2(960, 540)) / point.z; float s = sin(point.w), c = cos(point.w); q = vec2(c * q.x + s * q.y, c * q.y - s * q.x); p = q + point.xy; vec2 e = (p / SIZE - .5) / .5; float r = length(e); shown = 1. - smoothstep(.15, 1., r); vec2 m = SIZE - abs(mod(p, SIZE * 2.) - SIZE); p = m; }
    float lod = soft + (point.z < 1. ? clamp(-log2(point.z), 0., 6.) : 0.);
    vec3 c;
    if (led > 0.) {   // a wall of little lights, in rows that lie in each other's gaps
      float row = floor(p.y / (led * .866)); vec2 cell = vec2((floor((p.x - mod(row, 2.) * led / 2.) / led) + .5) * led + mod(row, 2.) * led / 2., (row + .5) * led * .866); vec3 l = blurred(cell, 2.6);
      float y = pow(clamp(dot(l, vec3(.33)) * 1.5, 0., 1.), 1.1); vec3 heat = y < .3 ? mix(vec3(.02, .02, .07), vec3(.06, .13, .55), y / .3) : y < .55 ? mix(vec3(.06, .13, .55), vec3(.75, .36, .12), (y - .3) / .25) : mix(vec3(.75, .36, .12), vec3(1., .86, .6), (y - .55) / .45);
      c = heat * smoothstep(.5, .28, length(p - cell) / led) * 1.5 + heat * .35;
    } else { float f = dot(p / SIZE - .5, p / SIZE - .5); vec2 split = (p - SIZE / 2.) * .0011 * f * coarse; c = smear > 0. || zoom > 0. ? blurred(p, lod) : vec3(scene(p + split, lod).r, scene(p, lod).g, scene(p - split, lod).b); }
    // Light spreads in the film, red furthest.
    vec3 halo = vec3(0); for (int i = 4; i < 7; i++) halo += pow(textureLod(page, p / SIZE, float(i)).rgb + (kind > .5 ? scene(p, float(i)) : textureLod(A, p / SIZE, float(i)).rgb) * (1. - textureLod(page, p / SIZE, float(i)).a), vec3(2.2)) * .33;
    c = grade(c) + halo * vec3(.30, .13, .06) * bleed * (mono > 0. ? .6 : 1.);
    if (box.x > 0.) { vec2 b = abs(px + sway - SIZE / 2.) - box.xy; float in_ = smoothstep(1.5, -1.5, length(max(b + box.z, 0.)) - box.z + min(max(b.x + box.z, b.y + box.z), 0.)); c = mix(vec3(.040, .037, .035), c, in_); }
    vec2 v = (px - SIZE / 2.) / (SIZE / 2.); c *= 1. - vig * pow(dot(v, v), 1.15);
    c *= hush;
    c *= shown;
    float a = word(px + sway * .4) * ink; vec3 round_ = scene(clamp(px, vec2(0), SIZE), 5.);
    if (a < 0.) c = mix(c, round_ * .10 + vec3(.08, .07, .07), -a * .96);
    else { float glow = textureLod(words, px / SIZE, 4.).a * .5 + textureLod(words, px / SIZE, 5.5).a * .5; c *= 1. - .22 * min(1., glow * 1.5) * ink; c = mix(c, vec3(.992, .985, .975), a * .97) + glow * vec3(.11, .055, .032) * (1. - a); }
    if (dot_ > 0.) { float r = length(px - SIZE / 2.); c += (exp(-r * r / 30.) + exp(-r / 26.) * .42 + exp(-r / 130.) * .10) * vec3(1., .92, .84) * dot_; }
    c = c * vec3(.945, .94, .93) + vec3(.018, .019, .023);
    float bright = clamp(dot(c, vec3(.3, .55, .15)), 0., 1.), g = 0., size = mix(1., .62, coarse);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(px * size) + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
    vec3 tint = vec3(hash(floor(px * .6) + frame * 37.), hash(floor(px * .6) + frame * 41. + 300.), hash(floor(px * .6) + frame * 43. + 600.)) - .5;
    c += grain * (.012 + .075 * sqrt(bright) * (1.12 - bright)) * (g + .4 * tint * (1. - mono));
    if (coarse > .5) { c *= 1. + .045 * (hash(vec2(frame, 3.)) - .5); for (int i = 0; i < 4; i++) { float n = float(i) + frame * 7.; if (hash(vec2(n, 21.)) < .55) continue; vec2 o = px - SIZE * vec2(hash(vec2(n, 22.)), hash(vec2(n, 23.))); o += 5. * (vec2(noise(o * .12 + n), noise(o * .12 + n + 30.)) - .5); c = mix(c, hash(vec2(n, 25.)) < .7 ? vec3(.84, .82, .8) : vec3(.05), .7 * smoothstep(1., -1., length(o * vec2(1., .6)) - 1.2 - 2.6 * hash(vec2(n, 24.)))); } }
    colour = vec4(clamp(c, 0., 1.), 1);
  }`;

const screen = document.getElementById("film"), gl = screen.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }), program = gl.createProgram();
for (const [type, code] of [[gl.VERTEX_SHADER, "#version 300 es\nout vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
  const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s);
}
gl.linkProgram(program); gl.useProgram(program);
const place = {}, where = (n) => (place[n] ??= gl.getUniformLocation(program, n)), textures = {};
function bind(unit, name, source) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, (textures[unit] ??= gl.createTexture())); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(where(name), unit);
}
// Pictures come when they are needed and go when enough newer ones have come.
const kept = new Map();
async function picture(path) { let p = kept.get(path); if (!p) { p = (async () => { const i = new Image(); i.src = `assets/${path}.webp`; await i.decode(); return i; })(); kept.set(path, p); if (kept.size > 40) kept.delete(kept.keys().next().value); } return p; }

const wordsOn = sheet(), W = wordsOn.getContext("2d"), pageOn = sheet(), P = pageOn.getContext("2d"), shotOn = sheet(), S = shotOn.getContext("2d", { willReadFrequently: false });
const PLAIN = { kind: 0, spin: 0, ink: 1, glass: 0, smear: 0, zoom: 0, led: 0, grain: 1, mono: 0, sat: .82, soft: .45, vig: .16, bleed: 1, gain: 1, gamma: 1, tooth: .5, dot_: 0, hush: 1, wordsoft: 0, coarse: 0, low: [1, 1, 1], high: [1, 1, 1], box: [0, 0, 0], point: [960, 540, 1, 0] };
function film(i, source, how = {}) {
  bind(0, "A", source); bind(1, "words", wordsOn); bind(2, "page", pageOn); gl.uniform1f(where("frame"), i);
  for (const [k, v] of Object.entries({ ...PLAIN, ...how })) Array.isArray(v) ? gl[`uniform${v.length}f`](where(k), ...v) : gl.uniform1f(where(k), v);
  gl.viewport(0, 0, 1920, 1080); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const wipe = (...on) => { for (const c of on) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = "none"; c.clearRect(0, 0, 1920, 1080); } };
