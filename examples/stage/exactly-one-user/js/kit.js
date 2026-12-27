// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const spring = (s, stiff = 14, damp = 9) => s <= 0 ? 0 : 1 - Math.exp(-damp * s) * (Math.cos(stiff * s) + damp / stiff * Math.sin(stiff * s));
const hash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------------------------------------------------------- the window

// Every app is laid out on 1600 by 900 and shown as large as the window is. In its middle, always in the same place and of
// the same size, lies something round.
const APP = { w: 1600, h: 900, bar: 48 }, BODY = { w: APP.w, h: APP.h - APP.bar }, SIDE = 236, DISC = { x: 728, y: BODY.h / 2, r: 338 };

// ---------------------------------------------------------------- the card

// A thing is a picture of heights and colours, seen from straight above. A second pass lights it like a table under a window:
// slopes, long soft shadows, dark corners and a reflection, all read from the heights.
const FINE = 1.25, GW = W * FINE, GH = H * FINE;
const card = document.createElement("canvas"); card.width = GW; card.height = GH;
const gl = card.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
const program = (frag) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, "layout(location=0) in vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }"], [gl.FRAGMENT_SHADER, frag]]) { const h = gl.createShader(k); gl.shaderSource(h, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const spots = {}; return { p, u: (n) => spots[n] ??= gl.getUniformLocation(p, n) }; };
{ const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
const sheet = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, GW, GH); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const paintT = sheet(), highT = sheet(), bothF = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, bothF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, paintT, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, highT, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);

const TOOLS = `
layout(location=0) out vec4 paint; layout(location=1) out vec4 high; uniform float t, p0, p1, p2; uniform vec3 view; uniform vec4 l[40]; uniform sampler2D ink;
float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 rnd2(vec2 p) { return vec2(rnd(p), rnd(p + 37.7)); }
float wave(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(rnd(i), rnd(i + vec2(1, 0)), f.x), mix(rnd(i + vec2(0, 1)), rnd(i + vec2(1)), f.x), f.y); }
float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * wave(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1; a *= .5; } return s; }
vec3 hex(int c) { return pow(vec3((c >> 16) & 255, (c >> 8) & 255, c & 255) / 255., vec3(2.2)); }
vec3 pick(int a, int b, int c) { return hex(p0 < .5 ? a : p0 < 1.5 ? b : c); }
mat2 rot(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
float line(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0., 1.)); }
float dome(float d, float r) { return d < r ? sqrt(r * r - d * d) : 0.; }
// view: where on the picture the middle of the round thing is, and how many pixels it is from there to its edge
vec2 here() { return (gl_FragCoord.xy / ${FINE.toFixed(2)} - view.xy) / view.z; }
void put(vec3 c, float gloss, float h, float glow) { paint = vec4(c, gloss); high = vec4(h, glow, 0., 0.); }
#define AA .004
float in_(float d) { return smoothstep(AA, -AA, d); }
`;
const lightP = program(`out vec4 color; uniform sampler2D paint, high; uniform float strong, soften, near; const vec2 PX = 1. / vec2(${GW}., ${GH}.); 
float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 room(vec3 d) { vec3 c = mix(vec3(.18, .16, .17), vec3(.62, .66, .74), smoothstep(-.3, .9, d.z)); vec2 q = d.xy - vec2(-.42, .46); float bars = smoothstep(.012, .03, abs(q.x)) * smoothstep(.012, .03, abs(q.y)); c += vec3(3.4, 3.3, 3.1) * smoothstep(.05, .0, max(abs(q.x) - .21, abs(q.y) - .19)) * mix(.25, 1., bars); return c + vec3(.5, .48, .45) * smoothstep(.2, .0, abs(length(d.xy - vec2(.55, -.5)) - .1)); }
void main() { float U = near * ${FINE.toFixed(2)}; vec2 uv = gl_FragCoord.xy * PX; vec4 a = texture(paint, uv), hh = texture(high, uv); float h = hh.r; vec2 e = PX * 1.2;
  float dx = texture(high, uv + vec2(e.x, 0)).r - texture(high, uv - vec2(e.x, 0)).r, dy = texture(high, uv + vec2(0, e.y)).r - texture(high, uv - vec2(0, e.y)).r; vec3 n = normalize(vec3(-dx, -dy, 2.4 / U));
  vec3 key = normalize(vec3(-.52, .60, .72)); vec2 to = normalize(key.xy); float climb = key.z / length(key.xy), j = rnd(gl_FragCoord.xy), s = 1.;
  for (int i = 0; i < 18; i++) { float d = (float(i) + .3 + j * .9) / 18.; d = d * d * .62 + .006; float up = h + .004 + d * climb, there = texture(high, uv + to * d * U * PX).r; s = min(s, clamp(.5 + (up - there) / (d * soften + .006), 0., 1.)); }
  float o = 0.; for (int i = 0; i < 14; i++) { float r = (float(i) + j) / 14., g = float(i) * 2.39996 + j * 6.28; r = .012 + r * r * .22; float there = texture(high, uv + vec2(cos(g), sin(g)) * r * U * PX).r; o += clamp((there - h) / r, 0., 1.6); } o = clamp(1. - o / 14. * 1.0, .12, 1.);
  vec3 c = a.rgb; float gloss = a.a, l = max(dot(n, key), 0.), wrap = max((dot(n, key) + .3) / 1.3, 0.); s = mix(1., s, strong);
  vec3 col = c * (vec3(1.16, 1.06, .93) * 1.62 * mix(l * s, wrap * (.3 + .7 * s), .25) + vec3(.80, .88, 1.) * .52 * o);
  vec3 r = reflect(vec3(0, 0, -1), n); float f = mix(.04, .85, max(0., gloss - 1.)) + .7 * pow(1. - n.z, 4.); vec3 tint = gloss > 1. ? mix(vec3(1), c * 1.8, .85) : vec3(1); col = mix(col, col * .35, clamp(gloss - 1., 0., 1.)); col += room(r) * tint * f * min(gloss, 1.) * mix(.35, 1., s * o);
  vec3 hv = normalize(key + vec3(0, 0, 1)); col += vec3(1.1, 1.0, .9) * pow(max(dot(n, hv), 0.), mix(12., 260., min(gloss, 1.))) * mix(.02, 1.1, min(gloss, 1.)) * s;
  col = mix(col, c * 1.55, hh.g); col = col * (1. + col * .10) / (1. + max(col - .52, 0.) * .90); col = pow(max(col, 0.), vec3(1. / 2.2)); color = vec4(col + (rnd(gl_FragCoord.xy + 5.) - .5) * .018, 1.); }`);

const inkC = document.createElement("canvas"); inkC.width = inkC.height = 1024; const inkT = gl.createTexture(), inkK = inkC.getContext("2d"); let inked = "";
// Draw a thing into the card: its programme, its time, and up to 40 places it asks about.
const made = {}; let where = null; // { x, y, r, clip: [x, y, w, h] } on the picture
function lay(name, t, { p = [0, 0, 0], l = [], ink, id, strong = 1, soften = .55 } = {}) {
  const q = made[name] ??= program(TOOLS + THINGS[name]); gl.viewport(0, 0, GW, GH); { const m = where.r * .34 * FINE, [x, y, w, h] = where.clip.map((v, i) => v * FINE + (i < 2 ? -m : 2 * m)); gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x) - 2, Math.floor(GH - y - h) - 2, Math.ceil(w) + 4, Math.ceil(h) + 4); }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, inkT); if (ink && inked !== (id ?? name)) { inkK.setTransform(1, 0, 0, 1, 0, 0); inkK.clearRect(0, 0, 1024, 1024); inkK.translate(512, 512); ink(inkK); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, inkC); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); inked = id ?? name; }
  gl.bindFramebuffer(gl.FRAMEBUFFER, bothF); gl.useProgram(q.p); gl.uniform1i(q.u("ink"), 2); gl.uniform1f(q.u("t"), t); gl.uniform3f(q.u("view"), where.x, H - where.y, where.r); p.forEach((v, i) => gl.uniform1f(q.u("p" + i), v)); if (l.length) { const f = new Float32Array(160); l.forEach((v, i) => f.set(v, i * 4)); gl.uniform4fv(q.u("l"), f); } gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(lightP.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, paintT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, highT); gl.uniform1i(lightP.u("paint"), 0); gl.uniform1i(lightP.u("high"), 1); gl.uniform1f(lightP.u("strong"), strong); gl.uniform1f(lightP.u("near"), where.r); gl.uniform1f(lightP.u("soften"), soften); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
