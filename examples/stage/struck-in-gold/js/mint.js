// The mint: every coin is pressed once into one large picture (which way the gold faces, how deep it lies), then all coins are drawn by one shader as real discs under moving lights.
const TALL = innerHeight > innerWidth, X = TALL ? 1080 : 1920, Y = TALL ? 1920 : 1080, S = 540, FPS = 24, BEAT = 60 / 160;
for (const id of ["film", "words"]) Object.assign(document.getElementById(id), { width: X, height: Y });                 // S: pixels for half the height of a wide picture; a tall one sees as much of the middle, and more above and below
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }), W = document.getElementById("words").getContext("2d");
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); const ANI = gl.getExtension("EXT_texture_filter_anisotropic");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n, rad = (x) => x * Math.PI / 180;
const luck = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
`;
const VERT = `#version 300 es
void main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
function program(src) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + src]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const at = {}; return { p, at: (n) => at[n] ??= gl.getUniformLocation(p, n) }; }
function use(P, values, w = X, h = Y, to = null) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, to); gl.viewport(0, 0, w, h); gl.useProgram(P.p);
  for (const k in values) { const v = values[k], u = P.at(k); if (!u) continue; if (typeof v === "number") gl.uniform1f(u, v); else if (v.tex !== undefined) { gl.uniform1i(u, v.tex); } else if (Array.isArray(v[0])) gl[`uniform${v[0].length}fv`](u, v.flat()); else gl[`uniform${v.length}fv`](u, v); }
}
const paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
function texture(unit, w, h, inner, format, type, src = null, mips = true) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, src); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
function picture(unit, src) { gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
function target(tex) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return f; }

// ---------------------------------------------------------------- pressing
const PRESS = program(`
uniform sampler2D thing, letters; uniform vec2 corner; uniform vec3 put; uniform float seed, half_; out vec4 o;
float soft(vec2 u, float r) { float s = 0.; for (int i = 0; i < 8; i++) s += textureLod(letters, u + r * vec2(cos(float(i) * .7854), sin(float(i) * .7854)), 1.).r; return s / 8.; }
float high(vec2 p) {                                             // the coin without its picture: rim, a ring of beads, letters
  float r = length(p), a = atan(p.y, p.x), h = 0.; h += .055 * smoothstep(.915, .945, r) * smoothstep(1.0, .975, r);
  float k = 84., c = (floor(a / 6.28319 * k) + .5) / k * 6.28319; float d = length(p - .872 * vec2(cos(c), sin(c))); h += .030 * sqrt(max(0., 1. - pow(d / .025, 2.)));
  vec2 u = p * .5 + .5; h += .030 * (soft(u, .0011) * .6 + soft(u, .0027) * .4); return h + .012 * (fbm(p * 5. + seed) - .5) + .0011 * noise(p * 41. + seed); }
void main() {
  vec2 p = (gl_FragCoord.xy - corner) / half_ - 1.; float e = 1. / half_; vec2 g = vec2(high(p + vec2(e, 0)) - high(p - vec2(e, 0)), high(p + vec2(0, e)) - high(p - vec2(0, e))) / (2. * e);
  vec2 q = (p - put.xy) / put.z * .5 + .5; bool in_ = all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1))); vec4 t = in_ ? textureLod(thing, q, .4) : vec4(.5, .5, 0, 0);
  float s = 1.4 / 512. / put.z; vec2 m = in_ ? vec2(textureLod(thing, q + vec2(s * 2., 0), 2.2).a - textureLod(thing, q - vec2(s * 2., 0), 2.2).a, textureLod(thing, q + vec2(0, s * 2.), 2.2).a - textureLod(thing, q - vec2(0, s * 2.), 2.2).a) : vec2(0);
  
  vec3 n = vec3(-g * 1.15, 1); vec3 f = vec3(t.xy * 2. - 1., 0); f.z = sqrt(max(.10, 1. - dot(f.xy, f.xy))); vec2 lean = clamp(f.xy / f.z, -2.2, 2.2) * .62; n = mix(n, vec3(lean, 1), smoothstep(.4, .9, t.a)); n.xy -= m * 1.7;
  float near = in_ ? textureLod(thing, q, 4.2).a : 0., far = in_ ? textureLod(thing, q, 5.4).a : 0.; float wall = (1. - t.a) * max(near, far * .8);
  vec2 u = p * .5 + .5; float text = soft(u, .0011), about = textureLod(letters, u, 4.6).r; wall = max(wall, (1. - text) * about * 1.1); float r = length(p); wall = max(wall, .75 * smoothstep(.80, .915, r) * (1. - smoothstep(.905, .93, r)) * (1. - smoothstep(.0, .02, high(p) - .02)));
  if (in_) { float hh = t.b, hb = textureLod(thing, q, 4.).b / max(.05, textureLod(thing, q, 4.).a); wall = max(wall, t.a * clamp((hb - hh) * 2.6, 0., .8)); }
  float worn = fbm(p * 9. + seed * 3.); o = vec4(normalize(n).xy * .5 + .5, clamp(wall + .25 * smoothstep(.55, .8, worn), 0., 1.), 1);
}`);
const T = Object.assign(document.createElement("canvas"), { width: 2048, height: 2048 }).getContext("2d"); T.scale(2, 2);
function letters({ round, below, of }) {                          // written round the rim, white on black
  T.globalCompositeOperation = "source-over"; T.fillStyle = "#000"; T.fillRect(0, 0, 1024, 1024); T.fillStyle = "#f00"; T.textAlign = "center"; T.textBaseline = "alphabetic"; const size = 94, R = 512 * .705; T.font = `800 ${size}px Caps`;
  const wide = [...round].map((l) => T.measureText(l).width + 9), all = wide.reduce((a, b) => a + b, 0), most = Math.PI * 1.52 * R, k = Math.min(1, most / all); let a = -Math.PI / 2 - all * k / 2 / R;
  [...round].forEach((l, i) => { a += wide[i] * k / 2 / R; T.save(); T.translate(512 + Math.cos(a) * R, 512 + Math.sin(a) * R); T.rotate(a + Math.PI / 2); T.scale(k, 1); T.fillText(l, 0, 0); T.restore(); a += wide[i] * k / 2 / R; });
  T.font = "800 74px Caps"; const w = [...below].map((l) => T.measureText(l).width + 8), full = w.reduce((x, y) => x + y, 0), Q = 512 * .815; a = Math.PI / 2 + full / 2 / Q; [...below].forEach((l, i) => { a -= w[i] / 2 / Q; T.save(); T.translate(512 + Math.cos(a) * Q, 512 + Math.sin(a) * Q); T.rotate(a - Math.PI / 2); T.fillText(l, 0, 0); T.restore(); a -= w[i] / 2 / Q; });
}
const ATLAS = texture(0, 4096, 4096, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT); if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8); const ATLAS_F = target(ATLAS), CLOSE = texture(20, 4096, 2048, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT), CLOSE_F = target(CLOSE); if (ANI) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, 8); texture(1, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE); texture(2, 1, 1, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE);
const RELIEF = {}; const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
function press(extra) { COINS.forEach((c, i) => { letters(c); picture(1, RELIEF[c.of]); picture(2, T.canvas); const x = i % 4 * 1024, y = Math.floor(i / 4) * 1024; use(PRESS, { thing: { tex: 1 }, letters: { tex: 2 }, corner: [x, y], put: [0, c.up ?? -.01, .60 * (c.size ?? 1)], half_: 512, seed: i * 3.7 }, 4096, 4096, ATLAS_F); gl.viewport(x, y, 1024, 1024); paint(); if (i < 2) { use(PRESS, { thing: { tex: 1 }, letters: { tex: 2 }, corner: [i * 2048, 0], put: [0, c.up ?? -.01, .60 * (c.size ?? 1)], half_: 1024, seed: i * 3.7 }, 4096, 2048, CLOSE_F); gl.viewport(i * 2048, 0, 2048, 2048); paint(); } }); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, ATLAS); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE20); gl.bindTexture(gl.TEXTURE_2D, CLOSE); gl.generateMipmap(gl.TEXTURE_2D); }

// ---------------------------------------------------------------- the coins under the lights
const GOLD = program(`
uniform sampler2D atlas, close; uniform vec3 eye, right, up, look; uniform float zoom, count, seed, floor_, spp, glow, fog; uniform vec4 C[16]; uniform vec4 U[16]; uniform vec4 V[16]; uniform vec3 L[4], Lc[4]; uniform vec4 Lk; out vec4 o;
const float THICK = .075;
vec3 env(vec3 d) { vec3 e = vec3(.012, .010, .009) + vec3(.03, .024, .018) * smoothstep(-.4, 1., d.y); for (int i = 0; i < 4; i++) e += Lc[i] * exp(Lk[i] * (dot(d, L[i]) - 1.)); return e; }
// C: where, how large; U, V: the two directions of its face, U.w: which picture, V.w: how far it is struck (0 is blank)
bool meet(vec3 ro, vec3 rd, out float t, out vec3 n, out int who, out vec2 uv, out float part) { t = 1e9; who = -1; int k = int(count); for (int i = 0; i < k; i++) { vec3 c = C[i].xyz; float R = C[i].w; vec3 u = U[i].xyz, v = V[i].xyz, w = cross(u, v), q = ro - c; if (R <= 0.) continue; float b = dot(q, rd), cc = dot(q, q) - R * R * 1.02; if (b * b - cc < 0.) continue;
    vec3 a = vec3(dot(q, u), dot(q, v), dot(q, w)), d = vec3(dot(rd, u), dot(rd, v), dot(rd, w)); float h = THICK * R;
    for (int s = -1; s <= 1; s += 2) { float tt = (h * float(s) - a.z) / d.z; vec2 p = a.xy + d.xy * tt; if (tt > 1e-3 && tt < t && dot(p, p) < R * R * 1.0001) { t = tt; who = i; uv = p / R; part = float(s); n = w * float(s); } }
    float A = dot(d.xy, d.xy), B = dot(a.xy, d.xy), D = B * B - A * (dot(a.xy, a.xy) - R * R); if (D > 0.) { float tt = (-B - sqrt(D)) / A; float z = a.z + d.z * tt; if (tt > 1e-3 && tt < t && abs(z) < h * 1.0) { t = tt; who = i; vec2 p = (a.xy + d.xy * tt) / R; uv = vec2(atan(p.y, p.x), z / h); part = 0.; n = u * p.x + v * p.y; } } }
  return who >= 0; }
vec3 gold(vec3 p, vec3 rd, vec3 n, int i, vec2 uv, float part) {
  vec3 u = U[i].xyz, v = V[i].xyz, w = cross(u, v); float deep = 0., strike = V[i].w; vec3 m = n;
  if (abs(part) > .5) { float id = U[i].w; if (part < 0.) { uv.x = -uv.x; u = -u; w = -w; id = 0.; } vec2 q = clamp(uv * .5 + .5, .002, .998); vec2 cell = vec2(mod(id, 4.), floor(id / 4.)); float far = length(p - eye) / (zoom * 540.) / C[i].w * .5, face = dot(rd, n); vec3 gx = right - rd * dot(right, n) / face, gy = up - rd * dot(up, n) / face; vec2 dx = clamp(vec2(dot(gx, u), dot(gx, v)) * far, -.06, .06), dy = clamp(vec2(dot(gy, u), dot(gy, v)) * far, -.06, .06);   // how much of the coin one pixel covers: known, not guessed, so that edges stay clean
    vec4 t = id > 15.5 ? textureGrad(close, vec2((id - 16. + q.x) / 2., q.y), dx * vec2(.5, 1), dy * vec2(.5, 1)) : textureGrad(atlas, (cell + q) / 4., dx / 4., dy / 4.); vec2 g = t.xy * 2. - 1.; float z = sqrt(max(.05, 1. - dot(g, g))); float edge = smoothstep(.90, .93, length(uv)); float s = max(strike, edge * .6); m = normalize(u * g.x * s + v * g.y * s + w * z); deep = t.z * s; }
  else { float r = sin(uv.x * 170.); m = normalize(n + cross(w, n) * r * .5 + w * uv.y * uv.y * uv.y * .5); deep = .25 + .25 * r; }
  vec3 r = reflect(rd, m); float rub = noise(uv * 260. + float(i)) * .5 + noise(uv * vec2(30., 500.)) * .5; vec3 F = vec3(1., .70, .30); float f = pow(1. - max(0., dot(-rd, m)), 5.); vec3 e = env(normalize(r + .05 * (rub - .5))); 
  vec3 c = e * mix(F, vec3(1), f * .7) * (.88 + .24 * rub); for (int k = 0; k < 4; k++) c += .035 * F * Lc[k] * max(0., dot(m, L[k])); return c * mix(vec3(1), vec3(.10, .062, .036), smoothstep(.05, .95, deep)); }
vec3 back(vec2 s) { float r = length(s * vec2(.8, 1.)); return mix(vec3(.030, .022, .017), vec3(.004, .003, .004), smoothstep(0., 1.25, r)) * glow * (.85 + .3 * fbm(s * 3. + 4.)); }
vec3 seen(vec3 ro, vec3 rd, vec2 s, vec2 px) {
  float t, part; vec3 n; int who; vec2 uv; bool hit = meet(ro, rd, t, n, who, uv, part); float tf = rd.y < 0. ? (floor_ - ro.y) / rd.y : 1e9;
  if (floor_ > -50. && tf > 0. && tf < t) { vec3 p = ro + rd * tf; float grain = fbm(vec2(p.x * 1.3, p.z * 22.)), g2 = fbm(p.xz * vec2(5., 60.)); vec3 col = mix(vec3(.030, .013, .007), vec3(.105, .048, .022), grain * .7 + g2 * .3); vec3 l = normalize(L[0]); float sh = 0.; for (int k = 0; k < 5; k++) { vec3 j = vec3(hash(px + float(k) * 3.1 + seed), hash(px * 1.3 + float(k) * 7.7 + seed), hash(px * 1.7 + float(k)) ) - .5; float a, b; vec3 c; int d; vec2 e; if (!meet(p + vec3(0, 1e-3, 0), normalize(l + j * .34), a, c, d, e, b)) sh += .2; }
    float pool = exp(-dot(p.xz, p.xz) * .10); vec3 lit = Lc[0] * .9 * pool * (.06 + .94 * sh) + .02; col *= lit; vec3 r = reflect(rd, normalize(vec3((g2 - .5) * .05, 1, (grain - .5) * .05))); float a, b; vec3 c; int d; vec2 e; float f = .06 + .5 * pow(1. - max(0., -rd.y), 4.); vec3 m = env(r) * .5; if (meet(p + vec3(0, 1e-3, 0), r, a, c, d, e, b)) m = gold(p + r * a, r, c, d, e, b); return mix(back(s), col + m * f * .55, exp(-dot(p.xz, p.xz) * .035)); }
  if (hit) { vec3 g = gold(ro + rd * t, rd, n, who, uv, part); return mix(g, back(s), 1. - exp(-max(0., t - 3.) * fog)); } return back(s); }
void main() { vec3 c = vec3(0); int k = int(spp); for (int i = 0; i < k; i++) { vec2 j = fract(float(i) * vec2(.754878, .569840) + .5); if (k == 4) j = vec2(i == 0 ? .375 : i == 1 ? .875 : i == 2 ? .125 : .625, i == 0 ? .125 : i == 1 ? .375 : i == 2 ? .625 : .875); vec2 s = (gl_FragCoord.xy + j - .5 - vec2(${X / 2}., ${Y / 2}.)) / ${S}.; vec3 q = seen(eye, normalize(look * zoom + right * s.x + up * s.y), s, gl_FragCoord.xy + float(i) * 17.); c += min(q, vec3(6.)); } c /= float(k);
  c *= .95; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(max(c, 0.), vec3(1. / 2.2)); vec2 q = gl_FragCoord.xy / vec2(${X}., ${Y}.) - .5; c *= 1. - .5 * dot(q, q); c += (hash(gl_FragCoord.xy + seed * 71.) - .5) * .016; o = vec4(c, 1); }`);
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const aim = (eye, at, roll = 0) => { const l = norm(sub(at, eye)); let r = norm(cross(l, [0, 1, 0])), u = cross(r, l); const c = Math.cos(roll), s = Math.sin(roll); return { eye, look: l, right: r.map((x, i) => x * c + u[i] * s), up: u.map((x, i) => x * c - r[i] * s) }; };
// one coin: place, size, its number in COINS, turned about the upright, tipped, rolled; struck: 0 blank, 1 struck
const coin = (p, size, id, { turn = 0, tip = 0, roll = 0, struck = 1, axes } = {}) => { if (axes) return [[...p, size], [...axes[0], id], [...axes[1], struck]]; const ct = Math.cos(turn), st = Math.sin(turn), cp = Math.cos(tip), sp = Math.sin(tip), cr = Math.cos(roll), sr = Math.sin(roll); const u0 = [ct, 0, -st], v0 = [st * sp, cp, ct * sp]; const u = u0.map((x, i) => x * cr + v0[i] * sr), v = v0.map((x, i) => x * cr - u0[i] * sr); return [[...p, size], [...u, id], [...v, struck]]; };
const LIGHTS = [[[-.60, .66, .50], [3.7, 3.1, 2.3], 7], [[.85, .10, .45], [.95, .62, .36], 7], [[.0, .12, 1], [.17, .135, .09], 5], [[.25, .95, .1], [.95, .82, .66], 8]];
function gold(coins, { eye = [0, 0, 4], at = [0, 0, 0], fov = 32, roll = 0, lights = LIGHTS, floor = -99, spp = 8, glow = 1, fog = 0, seed = 0 } = {}) {
  const all = [...coins]; while (all.length < 16) all.push([[0, 0, 0, 0], [1, 0, 0, 0], [0, 1, 0, 0]]); const l = [...lights]; while (l.length < 4) l.push([[0, 1, 0], [0, 0, 0], 1]);
  use(GOLD, { atlas: { tex: 0 }, close: { tex: 20 }, ...aim(eye, at, roll), zoom: 1 / Math.tan(rad(fov) / 2), count: coins.length, C: all.map((x) => x[0]), U: all.map((x) => x[1]), V: all.map((x) => x[2]), L: l.map((x) => norm(x[0])), Lc: l.map((x) => x[1]), Lk: l.map((x) => x[2]), floor_: floor, spp, glow, fog, seed }); paint();
}
