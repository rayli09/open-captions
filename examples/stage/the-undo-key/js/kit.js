// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3, late = (p) => clamp(p) ** 2;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
// 0 to 1 and a little too far, on its own time
const spring = (s, stiff = 14, damp = 9) => s <= 0 ? 0 : 1 - Math.exp(-damp * s) * (Math.cos(stiff * s) + damp / stiff * Math.sin(stiff * s));
const dice = (seed) => { let s = seed * 48271 % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const hash = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, between = (a, b, p) => a.map((v, i) => mix(v, b[i], p));
const hex = (s) => [1, 3, 5].map((i) => { const c = parseInt(s.slice(i, i + 2), 16) / 255; return c ** 2.2; });

// Four columns, as the card wants them. Turns are read from the right: the last one named happens first.
const same = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const times = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const move = (x, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], grow = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const turn = (axis, a) => { const [x, y, z] = unit(axis), c = Math.cos(a), s = Math.sin(a), d = 1 - c; return [x * x * d + c, y * x * d + z * s, z * x * d - y * s, 0, x * y * d - z * s, y * y * d + c, z * y * d + x * s, 0, x * z * d + y * s, y * z * d - x * s, z * z * d + c, 0, 0, 0, 0, 1]; };
const all = (...m) => m.reduce(times), at = (m, p) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const seen = (eye, look, lens, x = 960, y = 540, roll = 0) => {
  const fwd = unit(sub(look, eye)), r0 = unit(cross(fwd, [0, 1, 0])), u0 = cross(r0, fwd), c = Math.cos(roll), s = Math.sin(roll), right = add(r0.map((v) => v * c), u0, s), up = add(u0.map((v) => v * c), r0, -s), n = .05, f = 200;
  const view = [right[0], up[0], -fwd[0], 0, right[1], up[1], -fwd[1], 0, right[2], up[2], -fwd[2], 0, -dot(right, eye), -dot(up, eye), dot(fwd, eye), 1];
  const lensM = [2 * lens / W, 0, 0, 0, 0, 2 * lens / H, 0, 0, 1 - 2 * x / W, 2 * y / H - 1, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0];
  const spot = (p) => { const d = sub(p, eye), z = dot(d, fwd); return [x + dot(d, right) / z * lens, y - dot(d, up) / z * lens, z]; };
  return { eye, fwd, right, up, lens, x, y, m: times(lensM, view), spot };
};
// a lamp's view: straight, no perspective
const flat = (dir, mid, half, deep) => { const f = unit(dir), r = unit(cross(f, Math.abs(f[1]) > .99 ? [0, 0, -1] : [0, 1, 0])), u = cross(r, f); return [r[0] / half, u[0] / half, f[0] / deep, 0, r[1] / half, u[1] / half, f[1] / deep, 0, r[2] / half, u[2] / half, f[2] / deep, 0, -dot(r, mid) / half, -dot(u, mid) / half, -dot(f, mid) / deep, 1]; };

// ---------------------------------------------------------------- the card

const canvas = document.getElementById("set"), gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
const program = (vert, frag) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const h = gl.createShader(k); gl.shaderSource(h, "#version 300 es\nprecision highp float; precision highp sampler2D; precision highp sampler2DShadow;\n" + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  ["pos", "nor", "paint", "m0", "m1", "m2", "m3", "tint", "look"].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const spots = {}; return { p, u: (n) => spots[n] ??= gl.getUniformLocation(p, n) }; };
const PLACE = `invariant gl_Position; layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in vec4 paint; layout(location=3) in vec4 m0; layout(location=4) in vec4 m1; layout(location=5) in vec4 m2; layout(location=6) in vec4 m3; layout(location=7) in vec4 tint; layout(location=8) in vec4 look; uniform mat4 cam;`;

// Light for everything: one big soft window from the left, a pale sky, and what stands above a point keeps the sky off it.
const LIGHT = `
uniform sampler2DShadow sun; uniform sampler2D roof; uniform mat4 sunM, roofM; uniform vec3 eye, key, ground; uniform float wide, deep, reach, dim;
float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec2 DISC[12] = vec2[](vec2(-.326,-.406),vec2(-.840,-.074),vec2(-.696,.457),vec2(-.203,.621),vec2(.962,-.195),vec2(.473,-.480),vec2(.519,.767),vec2(.185,-.893),vec2(.507,.064),vec2(.896,.412),vec2(-.322,-.933),vec2(-.792,-.598));
float lit(vec3 p, vec3 n) { vec3 q = (sunM * vec4(p + n * .012 * reach, 1.)).xyz * .5 + .5; if (any(lessThan(q, vec3(0))) || any(greaterThan(q, vec3(1)))) return 1.; float a = rnd(gl_FragCoord.xy) * 6.28, s = 0.; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 12; i++) s += texture(sun, vec3(q.xy + r * DISC[i] * wide, q.z - .0012)); return s / 12.; }
float open(vec3 p, vec3 n) { vec3 q = (roofM * vec4(p, 1.)).xyz * .5 + .5; float a = rnd(gl_FragCoord.yx + 7.) * 6.28, s = 0.; mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a)); for (int i = 0; i < 12; i++) { vec2 o = r * DISC[i]; float h = (q.z - texture(roof, q.xy + o * reach / (2. * deep) * .9).r) * 2. * deep; float d = length(o) * reach; s += clamp(h - .02 * reach, 0., d * 2.) / (d * 2. + .001) * .75; } return clamp(1. - s / 12. * 1.25, 0., 1.); }
vec3 room(vec3 d) { vec3 c = mix(ground * .42, vec3(.80, .84, .90) * .85, smoothstep(-.25, .75, d.y)); c += vec3(2.6, 2.5, 2.35) * smoothstep(.09, .0, max(abs(d.x + .52) - .24, abs(d.z - .30) - .34)) * step(0., d.y); c += vec3(.9) * smoothstep(.08, .0, max(abs(d.x - .86) - .05, abs(d.y - .34) - .30)); return c; }`;
const solidP = program(`${PLACE} out vec3 P, N, L; out vec4 C, K; out vec3 LN; void main() { mat4 m = mat4(m0, m1, m2, m3); vec4 w = m * vec4(pos, 1.); P = w.xyz; mat3 a = mat3(m); N = transpose(inverse(a)) * nor; LN = nor; L = pos; C = vec4(mix(tint.rgb, paint.rgb, step(0., paint.r)), tint.a); K = vec4(look.x, look.y, look.z, max(look.w, paint.a)); gl_Position = cam * w; }`,
`in vec3 P, N, L, LN; in vec4 C, K; out vec4 color; uniform sampler2D marks, page, tiles; uniform vec3 fwd; ${LIGHT}
void main() { vec3 n = normalize(N), v = normalize(eye - P); if (dot(n, v) < 0.) n = normalize(n - v * dot(n, v) * 1.02); vec3 c = C.rgb;
  float gloss = K.x, mark = K.y, glow = K.z, rough = K.w;
  vec2 q = vec2(L.x, L.z) / .80 + .5, qx = dFdx(q) / 8., qy = dFdy(q) / 8.; if (mark >= 0. && LN.y > .4) { vec2 cell = vec2(mod(mark, 8.), floor(mark / 8.)); if (all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)))) { vec4 m = textureGrad(marks, (cell + q) / 8., qx, qy); c = mix(c, C.a > .5 ? vec3(1., .96, .90) : vec3(.075, .070, .068), m.a); } }
  // a printed face: the colour says where on the page its middle is; 100 dots to a unit
  vec2 e = C.rg + vec2(L.x, L.z) * 100. / (mark > -2.5 ? vec2(1920., 1080.) : vec2(1152., 832.)), ex = dFdx(e), ey = dFdy(e); if (mark < -1.5) c = LN.y > .7 ? pow(mark > -2.5 ? textureGrad(page, e, ex, ey).rgb : textureGrad(tiles, e, ex, ey).rgb, vec3(2.2)) * .92 : vec3(.86, .83, .78);
  if (rough > 0.) { float g = rnd(floor(L.xy * 240.) + floor(L.z * 240.)); c *= 1. - .05 * g * rough; }
  float s = lit(P, n), a = open(P, n), l = max(dot(n, key), 0.), sky = .5 + .5 * n.y;
  float wrap = max((dot(n, key) + .35) / 1.35, 0.); vec3 warm = vec3(1.12, 1.03, .90), cool = vec3(.80, .88, 1.);
  vec3 col = c * (warm * 1.55 * mix(l * s, wrap * (.35 + .65 * s), .30) + cool * (.50 * sky + .10) * a + ground * .34 * (1. - sky) * mix(.55, 1., a));
  col += c * c * .16 * pow(1. - abs(dot(n, v)), 2.) * a;
  float f = .035 + .75 * pow(1. - max(dot(n, v), 0.), 5.); vec3 r = reflect(-v, n); col += room(r) * f * gloss * mix(.25, 1., a);
  vec3 h = normalize(v + key); col += warm * pow(max(dot(n, h), 0.), mix(14., 220., gloss * .8)) * mix(.05, 1.1, gloss) * s;
  col += c * glow * .8; color = vec4(col * dim, dot(P - eye, fwd)); }`);
const depthP = program(`${PLACE} void main() { mat4 m = mat4(m0, m1, m2, m3); vec4 w = m * vec4(pos, 1.); gl_Position = cam * w; }`, `void main() {}`);
// The set: a floor that bends up into a wall, with the words painted on it.
const floorP = program(`layout(location=0) in vec3 pos; out vec2 at; void main() { at = pos.xy; gl_Position = vec4(pos.xy, .9999, 1.); }`, `in vec2 at; out vec4 color; uniform sampler2D words; uniform vec3 fwd, right, up, lens; uniform float back, beyond; ${LIGHT}
void main() { vec2 q = vec2(at.x * .5 + .5, .5 - at.y * .5); vec2 px = q * vec2(1920., 1080.); vec3 d = normalize(fwd + right * (px.x - lens.x) / lens.z + up * (lens.y - px.y) / lens.z); float t = d.y < -.0005 ? -eye.y / d.y : 1e4; vec3 p = eye + d * t; vec4 w = texture(words, q); float z = dot(p - eye, fwd);
  float bend = smoothstep(back * .55, back * 1.5, -p.z + 0.) ; if (t > 1e3 || -p.z > back * 1.5) bend = 1.; vec2 m = (px - vec2(760., 420.)) / vec2(1500., 950.); vec3 c = ground * mix(1.12, .80, smoothstep(.0, 1.05, length(m)));
  float s = 1., a = 1.; if (bend < 1.) { s = lit(p, vec3(0, 1, 0)); a = open(p, vec3(0, 1, 0)); } float k = 1. - bend; c = mix(c, w.rgb * w.rgb, w.a); 
  c *= mix(vec3(1), mix(ground * vec3(.50, .46, .62) / max(max(ground.r, ground.g), ground.b), vec3(1), s), k) * mix(1., mix(.42, 1., a), k); color = vec4(c * dim, min(z, beyond)); }`);
const printP = program(`layout(location=0) in vec3 pos; void main() { gl_Position = vec4(pos.xy, 0., 1.); }`, `out vec4 color; uniform sampler2D shot; uniform float seed, sharp, soften; float rnd(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float blur(float z) { return min(abs(1. / z - 1. / sharp) * soften, 26.); }
void main() { ivec2 i = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(shot, i, 0); vec3 col = c.rgb;
  if (soften > 0.) { vec2 px = 1. / vec2(1920., 1080.), uv = gl_FragCoord.xy * px; float mine = blur(c.a), n = 1.; float a = rnd(gl_FragCoord.xy) * 6.28; for (int k = 0; k < 40; k++) { float r = sqrt((float(k) + .5) / 40.), g = a + float(k) * 2.39996; vec2 o = vec2(cos(g), sin(g)) * r * 26.; vec4 q = textureLod(shot, uv + o * px, 0.); float b = blur(q.a); if (q.a > c.a) b = min(b, mine * 1.2); float w = smoothstep(r * 26. - 1.5, r * 26. + 1.5, b) / max(b * b, 1.) * max(mine * mine, 1.) ; w = min(w, 1.5); vec3 e = q.rgb; col += e * w; n += w; } col /= n; }
  { vec2 m = (gl_FragCoord.xy / vec2(1920., 1080.) - .5); col *= 1. - dot(m, m) * .42; col = col * (1. + col * .10) / (1. + max(col - .62, 0.) * .62); }
  col = pow(max(col, 0.), vec3(1. / 2.2)); float g = rnd(gl_FragCoord.xy + seed * 71.) + rnd(gl_FragCoord.xy * 1.7 + seed * 31.) - 1.; col += g * .052 * (1.1 - dot(col, vec3(.33)) * .7); color = vec4(col, 1.); }`);

const buffer = (data, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; };
const crowd = gl.createBuffer(); // where each one stands, its colour and its finish: 24 numbers each
function mesh(v, tri) { const a = gl.createVertexArray(); gl.bindVertexArray(a); const own = buffer(new Float32Array(v)); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); buffer(new Uint32Array(tri), gl.ELEMENT_ARRAY_BUFFER); gl.bindBuffer(gl.ARRAY_BUFFER, crowd); for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 96, i * 16); gl.vertexAttribDivisor(3 + i, 1); } gl.bindVertexArray(null); const pts = []; for (let i = 0; i < v.length; i += 10) pts.push([v[i], v[i + 1], v[i + 2]]); return { a, own, n: tri.length, pts, lows: pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 90)) === 0) }; }
const full = gl.createVertexArray(); gl.bindVertexArray(full); buffer(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);

const texture = (w, h, kind, format, type, linear) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, kind, w, h); const f = linear ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const target = (attach) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); attach(); const s = gl.checkFramebufferStatus(gl.FRAMEBUFFER); if (s !== gl.FRAMEBUFFER_COMPLETE) throw new Error("target " + s); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return f; };
const SUN = 2048, ROOF = 1024, sunT = texture(SUN, SUN, gl.DEPTH_COMPONENT24, 0, 0, true), roofT = texture(ROOF, ROOF, gl.DEPTH_COMPONENT32F), shotT = texture(W, H, gl.RGBA16F, 0, 0, true);
gl.bindTexture(gl.TEXTURE_2D, sunT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
const depthOnly = (t) => target(() => { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); });
const sunF = depthOnly(sunT), roofF = depthOnly(roofT), shotF = target(() => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shotT, 0));
const fineF = target(() => { for (const [k, spot] of [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, 4, k, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, r); } });
const paper = document.createElement("canvas"); paper.width = W; paper.height = H; const wallInk = paper.getContext("2d"); let g = wallInk; const wordsT = texture(W, H, gl.RGBA8, 0, 0, true);
let marksT = null; const printed = (w, h) => { const c = document.createElement("canvas"); c.width = w * 2; c.height = h * 2; const k = c.getContext("2d"); return { c, k, t: null, fresh: false }; }, pageC = printed(W, H), tilesC = printed(1152, 832);
function print(p, unit) { gl.activeTexture(unit); if (!p.t) p.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, p.t); if (p.fresh) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); p.fresh = false; } }

// Things to show: [mesh, places], where a place is { m, c, dark, gloss, mark, glow, rough }.
function show(things, cam, { ground = [.5, .5, .5], mid = [0, 0, 0], half = 6, deep = 8, reach = 1, wide = .006, key = [-.50, .78, .42], back = 10, soften = 0, sharp = 5, beyond = 60, seed = 0, dim = 1 } = {}) {
  key = unit(key); const sunM = flat(key.map((v) => -v), mid, half, deep * 1.6), roofM = flat([0, -1, 0], mid, deep, deep), sets = things.filter(([, l]) => l.length).map(([m, l]) => [m, new Float32Array(l.flatMap((o) => [...o.m, ...o.c, o.dark ? 0 : 1, o.gloss ?? .5, o.mark ?? -1, o.glow ?? 0, o.rough ?? 0])), l.length]);
  const each = () => { for (const [m, d, n] of sets) { gl.bindVertexArray(m.a); gl.bindBuffer(gl.ARRAY_BUFFER, crowd); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STREAM_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, n); } };
  gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(depthP.p); for (const [f, size, m] of [[sunF, SUN, sunM], [roofF, ROOF, roofM]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, size, size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(depthP.u("cam"), false, m); each(); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, fineF); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 60); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  print(pageC, gl.TEXTURE5); print(tilesC, gl.TEXTURE6); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, wordsT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, paper); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, marksT); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sunT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, roofT);
  const light = ({ p, u }) => { gl.useProgram(p); gl.uniform1i(u("sun"), 0); gl.uniform1i(u("roof"), 1); gl.uniformMatrix4fv(u("sunM"), false, sunM); gl.uniformMatrix4fv(u("roofM"), false, roofM); gl.uniform3fv(u("eye"), cam.eye); gl.uniform3fv(u("key"), key); gl.uniform3fv(u("ground"), ground); gl.uniform1f(u("wide"), wide); gl.uniform1f(u("deep"), deep); gl.uniform1f(u("reach"), reach); gl.uniform1f(u("dim"), dim); gl.uniform3fv(u("fwd"), cam.fwd); };
  // depth alone first, so that no hidden point is ever lit
  gl.useProgram(depthP.p); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(.5, 2); gl.uniformMatrix4fv(depthP.u("cam"), false, cam.m); each(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
  light(solidP); gl.uniform1i(solidP.u("marks"), 3); gl.uniform1i(solidP.u("page"), 5); gl.uniform1i(solidP.u("tiles"), 6); gl.uniformMatrix4fv(solidP.u("cam"), false, cam.m); gl.depthFunc(gl.LEQUAL); each();
  gl.depthFunc(gl.LESS); light(floorP); { const { u } = floorP; gl.uniform1i(u("words"), 2); gl.uniform3fv(u("right"), cam.right); gl.uniform3fv(u("up"), cam.up); gl.uniform3f(u("lens"), cam.x, cam.y, cam.lens); gl.uniform1f(u("back"), back); gl.uniform1f(u("beyond"), beyond); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fineF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, shotF); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); const { p, u } = printP; gl.useProgram(p); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, shotT); gl.uniform1i(u("shot"), 4); gl.uniform1f(u("seed"), seed % 97); gl.uniform1f(u("sharp"), sharp); gl.uniform1f(u("soften"), soften); gl.bindVertexArray(full); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
}
