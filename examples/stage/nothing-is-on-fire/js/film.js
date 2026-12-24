const W = 1920, H = 1080, FACE = "Optima", TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, ramp = (x, a, b) => clamp((x - a) / (b - a)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const add = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------------------------------------------------------------- the breath
// When each one begins. 2.4 s in, 3 s out. The one that should begin at 21.1 does not.
const BREATHS = [-1.2, 4.9, 10.3, 15.7, 25.2], IN = 2.4, OUT = 3, MISSED = 21.1, BEEP = 22.8;
const breath = (t) => { for (const b of BREATHS) { const p = t - b; if (p >= 0 && p < IN + OUT) return p < IN ? .5 - .5 * Math.cos(Math.PI * p / IN) : .5 + .5 * Math.cos(Math.PI * (p - IN) / OUT); } return 0; };

// ---------------------------------------------------------------- what is said, and when
// x, y: where on the screen, half way through its time; it lies on the ceiling and moves with it.
const SAYS = [
  { from: -1, to: 5.0, text: ["Uneventful"], x: 112, y: 132, size: 62, bold: 1 },
  { from: -1, to: 5.0, text: ["Server monitoring"], x: 112, y: 190, size: 46, bold: 1 },
  { from: -1, to: 2.3, text: ["Breathe in."], x: 108, y: 600, size: 132 },
  { from: 2.6, to: 5.0, text: ["Nothing", "is on fire."], x: 108, y: 540, size: 132 },
  { from: 5.4, to: 7.7, text: ["Notice", "the servers."], x: 108, y: 540, size: 118 },
  { from: 8.0, to: 10.5, text: ["There are 214.", "They are fine."], x: 108, y: 540, size: 98 },
  { from: 11.0, to: 13.0, text: ["One had", "a moment."], x: 108, y: 540, size: 118 },
  { from: 13.4, to: 15.3, text: ["It has", "passed."], x: 108, y: 540, size: 118 },
  { from: 19.25, to: 20.35, text: ["Let it go."], x: 108, y: 600, size: 126 },
  { from: 20.4, to: 22.0, text: ["It ran", "at 03:00."], x: 108, y: 540, size: 126 },
  { from: 23.5, to: 25.0, text: ["Notice", "the beep."], x: 108, y: 540, size: 126 },
  { from: 25.3, to: 99, text: ["Uneventful"], x: 108, y: 500, size: 118 },
  { from: 25.5, to: 99, text: ["Server monitoring."], x: 112, y: 580, size: 50 },
  { from: 26.1, to: 99, text: ["Batteries not included."], x: 112, y: 644, size: 50 },
];
const THOUGHT = { from: 15.9, to: 19.5, text: ["A thought arises:", "is the backup", "running?"] };
const CUT = [22.05, 23.4], GONE = [10.45, 13.3];

// ---------------------------------------------------------------- the camera: millimetres a pixel, where the alarm stands on the screen, and how far aside we lie
const VIEW = [[0, [.436, 1366, 552]], [5.4, [.428, 1368, 552]], [10.8, [.412, 1375, 551]], [16.2, [.375, 1400, 550]], [21.6, [.330, 1450, 548]], [28, [.316, 1462, 546]]];
const camera = (t) => {
  let s, x, y, from; if (t >= CUT[0] && t < CUT[1]) { s = .120 - .005 * (t - CUT[0]); x = 1010; y = 545; from = [-.40, -.78, 1]; }
  else if (t >= GONE[0] && t < GONE[1]) { s = .206 - .0016 * (t - GONE[0]); x = 2250; y = 484; from = [-.20, -.40, 1]; } // beside the rim, where one of them goes out
  else { let k = 0; while (k < VIEW.length - 2 && t >= VIEW[k + 1][0]) k++; const p = soft(ramp(t, VIEW[k][0], VIEW[k + 1][0])) * .35 + ramp(t, VIEW[k][0], VIEW[k + 1][0]) * .65; [s, x, y] = VIEW[k][1].map((v, i) => mix(v, VIEW[k + 1][1][i], p)); s *= 1 - .012 * breath(t); from = [-.11, -.36, 1]; }
  const to = [-(x - 960) * s, (y - 540) * s, 0], back = unit(from), tan2 = .235, eye = add(to, back, 540 * s / tan2), ahead = back.map((v) => -v), right = unit(add([1, 0, 0], ahead, -ahead[0])), up = cross(right, ahead);
  return { eye, ahead, right, up, tan2, s };
};
const onCeiling = (c, x, y) => { const d = add(add(c.ahead, c.right, (x / 960 - 1) * c.tan2 * 16 / 9), c.up, (1 - y / 540) * c.tan2), k = -c.eye[2] / d[2]; return add(c.eye, d, k); };

// ---------------------------------------------------------------- the card
const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("this graphics card keeps no fractions"); gl.getExtension("EXT_float_blend"); gl.getExtension("OES_texture_float_linear");
const FLAT = `#version 300 es
  out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1.; at = p * .5 + .5; gl_Position = vec4(p, 0, 1); }`;
const program = (vs, fs) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const u = gl.getActiveUniform(p, i); at[u.name.replace("[0]", "")] = [gl.getUniformLocation(p, u.name), u.type, u.size]; }
  return (set) => { gl.useProgram(p); let unit = 0; for (const [k, v] of Object.entries(set)) { if (!at[k]) continue; const [l, type, size] = at[k]; if (type === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, unit++); } else if (type === gl.INT) gl.uniform1i(l, v); else gl["uniform" + ({ [gl.FLOAT]: 1, [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4 })[type] + "fv"](l, [].concat(v)); } }; };
const board = (w, h, mips, kind = gl.RGBA16F) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, mips ? 8 : 1, kind, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { x, f, w, h, on() { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); }, shrink() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.generateMipmap(gl.TEXTURE_2D); } }; };
const picture = (c, old) => { const x = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return x; };
const all = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

// ---------------------------------------------------------------- the ceiling: a plaster rose, painted over some nine times, and what hangs in it. Millimetres.

const ROSE = TOP + `
  in vec2 at; out vec4 colour;
  // A leaf that lies along the spoke: x from its root, y aside. It rises to a tip that curls over.
  float leaf(vec2 p, float r0, float r1, float wide, float tall, float lobes) {
    float u = (p.x - r0) / (r1 - r0); if (u < -.02 || u > 1.05) return 0.; float c = clamp(u, 0., 1.);
    float w = wide * pow(max(sin(PI * pow(c, .62)), 0.), .62) * (1. - .22 * pow(abs(sin(PI * (c * lobes + .1))), 6.)) + .001, v = abs(p.y) / w; if (v > 1.) return 0.;
    float dome = pow(1. - pow(v, 2.6), .55), rib = 1. - .30 * exp(-pow(p.y / (wide * .085), 2.)), vein = 1. - .14 * pow(.5 + .5 * cos((c * lobes * 2. - v * .85) * 2. * PI), 3.) * S(.06, .25, v);
    return tall * dome * rib * vein * mix(.50, 1., S(.0, .82, c)) * S(1.06, .93, u);
  }
  float spoke(vec2 q, float n, float off) { float a = atan(q.y, q.x) / (2. * PI) * n + off; return (fract(a) - .5) * 2. * PI / n; }
  float ring(float r, float m, float w, float h) { float x = (r - m) / w; return abs(x) < 1. ? h * sqrt(1. - x * x) : 0.; }
  float rose(vec2 q) {
    float r = length(q), h = 0.;
    // The plate everything stands on, and the moulding at its rim.
    h = 8. * S(234., 211., r); h = smax(h, 4. + ring(r, 208., 9.5, 9.), 2.5); h -= 3.2 * S(201., 197.5, r) * S(150., 153., r);
    // A rope.
    { float x = (r - 192.) / 5.2; if (abs(x) < 1.) { float a = atan(q.y, q.x) * 84.; h = smax(h, 3.8 + 6.4 * sqrt(1. - x * x) * (.80 + .20 * cos(a + x * 2.2)), .5); } }
    // Eggs in their cups.
    { float a = spoke(q, 40., 0.), y = r * a, x = r - 173.; float d = length(vec2(x * .72, y) / 7.4); if (d < 1.) h = smax(h, 5. + 9. * sqrt(1. - d * d), .4); float c = abs(length(vec2(x * .70, y)) - 9.6); h = max(h, 4.4 + 5.2 * sqrt(max(0., 1. - c * c / 1.6)) * S(-13., -6., -x)); float b = spoke(q, 40., .5) * r; float dart = max(0., 1. - abs(b) / mix(.6, 2.2, S(-10., 11., x))); h = max(h, 4.4 + 5. * sqrt(dart) * S(12., 10., abs(x))); }
    h = smax(h, 4. + ring(r, 157., 3.4, 6.), .6);
    // Twelve broad leaves, and twelve that look out from behind them.
    { float a = spoke(q, 12., .5); h = smax(h, 3. + leaf(vec2(r * cos(a), r * sin(a)), 78., 151., 15.5, 9.5, 4.), .7); a = spoke(q, 12., 0.); h = smax(h, 3. + leaf(vec2(r * cos(a), r * sin(a)), 74., 145., 22., 16.5, 5.), .5); }
    // Pearls, and the plain ring the alarm sits in.
    { float a = spoke(q, 44., 0.); float d = length(vec2(r - 74., r * a)) / 4.6; if (d < 1.) h = smax(h, 4. + 6.5 * sqrt(1. - d * d), .5); } h = smax(h, 3. + ring(r, 65.5, 3.6, 6.), .6); h = mix(h, 5.5, S(63., 61., r)) * S(234., 229., r);
    return h;
  }
  uniform float half_;
  void main() {
    vec2 q = (at * 2. - 1.) * half_; q += (vec2(noise(q * .05), noise(q * .05 + 9.)) - .5) * 1.1;
    // Paint, coat over coat, fills what is narrow.
    float h = 0., n = 0.; for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { float w = exp(-float(i * i + j * j) * .22); h += w * rose((q + vec2(i, j) * .55) / .94) * .96; n += w; } h /= n;
    h += (fbm(q * .16) - .5) * .9 * S(60., 66., length(q)) * S(255., 235., length(q)); colour = vec4(h, 0, 0, 1);
  }`;

// What everything below shares: how high the surface stands above the bare ceiling.
const HALF = 262, HIGH = `
  uniform sampler2D rose, letters; 
  float saw(float a, float n) { return (fract(a / (2. * PI) * n) - .5) * 2. * PI / n; }
  const vec2 LED = vec2(12.9, -13.1); const float SLOTS = 40.;
  // The alarm: a plate, a body that leans in a little, a round shoulder with slots, a face, a button, one lens.
  float slot(vec2 q, float r) { float a = abs(saw(atan(q.y, q.x), SLOTS)) * r; float d = max(a - 1.25, abs(r - 41.) - 5.6 + a * .5); return S(.45, -.35, d); }
  float alarm(vec2 q, float r) {
    float h = 7. * S(58.6, 57.2, r);
    float wall = r > 36. ? 21. + 18.5 * pow(max(0., 1. - pow(clamp((r - 34.) / 19., 0., 1.), 2.5)), .55) : 39.5 + .9 * (1. - r * r / 1296.);
    wall -= .7 * S(.55, .0, abs(wall - 25.4)) * step(50., r); 
    float body = wall * S(55.2, 53., r); h = max(h, body); h -= 1.0 * S(.7, .2, abs(r - 55.9));
    h -= 9. * slot(q, r);
    h -= 1.3 * S(.75, .25, abs(r - 13.2)); h += .5 * S(12.6, 11.8, r) - 1.5 * S(12., 0., r) * S(12.6, 11.8, r);
    float l = length(q - LED); h -= .7 * S(.5, .2, abs(l - 2.9)); if (l < 2.4) h += 1.5 * sqrt(1. - l * l / 5.76);
    if (r > 20. && r < 34.) h += .62 * textureLod(letters, q / 72. + .5, 0.).r;
    return h;
  }
  float high(vec2 q) { float r = length(q); if (r < 59.) return max(alarm(q, r), 5.5); if (r > 256.) return 0.; return textureLod(rose, q / ${2 * HALF}. + .5, 0.).r; }
  vec3 slope(vec2 q, float e) { return normalize(vec3(high(q - vec2(e, 0)) - high(q + vec2(e, 0)), high(q - vec2(0, e)) - high(q + vec2(0, e)), 2. * e)); }
  // How much of a light, seen in direction l, gets past what stands in between.
  float shade(vec3 p, vec3 l, float k, float start, int steps) { if (length(p.xy) > 330.) return 1.; float top = 41.5 - p.z, far = min(top / max(l.z, .02), 300.), s = far / float(steps), open = 1.; for (int i = 0; i < steps; i++) { float t = s * (float(i) + start) + .4; vec3 q = p + l * t; open = min(open, .5 + .5 * (q.z - high(q.xy)) * k / t); if (open < 0.) return 0.; } open = clamp(open, 0., 1.); return open * open * (3. - 2. * open); }
  const vec3 WINDOW = vec3(-.86, -.20, .47);
  `;
// Light that does not change its shape is worked out once: how much of the window, and how much of the room, each point sees.
const SEEN = TOP + HIGH + `
  in vec2 at; out vec4 colour; uniform float size; uniform int first; const int MANY = 192;
  void main() { vec2 q = (at * 2. - 1.) * size; vec3 p = vec3(q, high(q)), n = slope(q, size > 100. ? .4 : .14); p += n * .15; float w = 0., a = 0.;
    for (int i = first; i < first + 8; i++) { float u = (float(i) + .5) / float(MANY), f = float(i) * 2.399963; vec3 l = vec3(cos(f) * sqrt(1. - u * u), sin(f) * sqrt(1. - u * u), u); float c = max(dot(n, l), 0.); if (c <= 0.) continue; float s = shade(p, l, 9., .5, 22);
      float win = exp(-pow((atan(l.y, -l.x) + .22) / .62, 4.)) * S(.10, .20, l.z) * S(.80, .66, l.z); w += s * c * win; a += s * c; }
    colour = vec4(w, a, 0, 0); }`;

// ---------------------------------------------------------------- light off the water
// A net of small panes, each carried where a ripple throws it; where they crowd it is bright. When the water lies still, one can read by it.
const NX = 600, NY = 338;
const WATER = TOP + `
  uniform vec4 rect; uniform float amp, time; out vec2 q; 
  void main() { int k = gl_VertexID / 6, c = gl_VertexID % 6; ivec2 g = ivec2(k % ${NX}, k / ${NX}) + ivec2(c == 1 || c == 2 || c == 4 ? 1 : 0, c == 2 || c == 4 || c == 5 ? 1 : 0); vec2 u = vec2(g) / vec2(${NX}, ${NY}) * 1.1 - .05; q = rect.xy + u * rect.zw; vec2 d = vec2(0);
    for (int i = 0; i < 7; i++) { float f = float(i), l = 190. * pow(.70, f), a = .4 + f * 2.13; vec2 dir = vec2(cos(a), sin(a)); d += dir * cos(dot(dir, q) * 6.2832 / l + time * (.55 + .19 * f) + f * 1.7) * l / 6.2832 * .42; }
    vec2 p = (q + d * amp - rect.xy) / rect.zw; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
const LANDS = TOP + `
  in vec2 q; out vec4 colour; uniform vec4 rect, which; uniform float grain, trouble, spread; uniform vec2 drift; uniform sampler2D words;
  float servers(vec2 q) { q -= drift; q.y /= spread; float x = (q.x - q.y * .13 + 244.) / 29.5, y = (208. - q.y) / 29.5; vec2 c = floor(vec2(x, y)); if (c.x < 0. || c.x > 15. || c.y < 0. || c.y * 16. + c.x > 213.) return 0.;
    vec2 f = abs(fract(vec2(x, y)) - .5) - .24; float d = length(max(f, 0.)) + min(max(f.x, f.y), 0.) - .09; float on = S(.03, -.03, d) * (.86 + .22 * hash(c + 3.)); return c == vec2(0, 7) ? on * trouble : on; }
  void main() { vec2 a = dFdx(q), b = dFdy(q); float dense = min(abs(a.x * b.y - a.y * b.x) / grain, 14.); vec4 w = textureLod(words, (q - rect.xy) / rect.zw, 0.); colour = which * vec4(w.r, which.g > 0. ? servers(q) : 0., 1., w.g) * dense; }`;

// ---------------------------------------------------------------- what one sees
const LOOK = TOP + HIGH + `
  in vec2 at; out vec4 colour; uniform sampler2D seenRose, seenAlarm, light, fly; uniform vec4 rect, flyAt; uniform vec3 eye, ahead, right, up, sky, room, sun, voice, net, lamp, carDir, car; uniform vec2 px, bare; uniform float noon, tan2, flyUp, flyOn, grain;
  const vec3 WATERWARD = normalize(vec3(-.74, -.30, .56));
  float crackLine(vec2 q) { float d = 9.; 
    { float x = q.x + 230.; float y = 118. + (fbm(vec2(q.x * .021, 3.)) - .5) * 92. - x * .03 + (noise(vec2(q.x * .35, 1.)) - .5) * 3.4; d = min(d, abs(q.y - y) * .8 + S(-6., 8., x) * 9.); float x2 = q.x + 395.; float y2 = y - (-x2) * .62 * S(6., -10., x2) + (noise(vec2(q.x * .3, 8.)) - .5) * 4.; if (x2 < 0.) d = min(d, abs(q.y - y2) * .75 + .16); }
    { float y = q.y + 205.; float x = 150. + (fbm(vec2(q.y * .03, 23.)) - .5) * 60. + (noise(vec2(q.y * .4, 4.)) - .5) * 3.; d = min(d, abs(q.x - x) * .8 + S(-4., 12., y) * 9.); } return d; }
  // The skin of the ceiling: roller, trowel, years.
  float skin(vec2 q) { float s = (noise(q * .62) - .5) * .085 + (noise(q * 1.35 + 5.) - .5) * .05 + (fbm(q * vec2(.045, .09)) - .5) * .6 + (fbm(q * .014 + 4.) - .5) * 6.; if (grain < .2) s += (noise(q * 3.1) - .5) * .03; return s; }
  vec3 look(vec2 u) {
    vec3 d = normalize(ahead + right * u.x * tan2 * 16. / 9. + up * u.y * tan2); float t = (eye.z - 42.) / -d.z; vec3 p = eye + d * t; float r = length(p.xy);
    if (r > 300.) p = eye + d * (eye.z / -d.z);
    else { float was = t; bool near = grain < .2; for (int i = 0; i < (near ? 190 : 90); i++) { float gap = p.z - high(p.xy); if (gap < .02) break; was = t; t += (near ? clamp(gap * .3, .03, 1.) : max(gap * .55, .05)) / -d.z; p = eye + d * t; if (p.z < 0.) break; } for (int i = 0; i < 5; i++) { float m = (was + t) * .5; p = eye + d * m; if (p.z > high(p.xy)) was = m; else t = m; } p = eye + d * t; }
    r = length(p.xy); vec2 q = p.xy; bool plastic = r < 58.6 && p.z > 5.6; float e = plastic ? .10 : .40; vec3 n = r > 262. ? vec3(0, 0, 1) : slope(q, e);
    vec2 seen = plastic || r < 60. ? textureLod(seenAlarm, q / 124. + .5, 0.).rg / bare : r < 261. ? textureLod(seenRose, q / ${2 * HALF}. + .5, 0.).rg / bare : vec2(1);
    if (plastic && n.z < .8) { vec2 v = vec2(-q.y, q.x) / r; for (int i = 1; i < 5; i++) { float o = float(i) * 1.1; seen += (textureLod(seenAlarm, (q + v * o) / 124. + .5, 1.).rg + textureLod(seenAlarm, (q - v * o) / 124. + .5, 0.).rg) / bare; } seen /= 9.; }
    vec3 paint; float in_ = 0.; vec3 m = n;
    if (plastic) { paint = vec3(.90, .87, .775) * (1. - .10 * fbm(q * .05 + 2.)); in_ = slot(q, r); paint *= mix(1., .10, S(.3, .9, in_)); float dust = S(.75, .2, n.z) * S(.2, -.8, n.y * .6 - .2) ; paint *= 1. - .16 * dust * noise(q * 1.8); if (abs(r - 13.2) < .8) paint *= .62; if (abs(r - 55.9) < .8) paint *= .4; m = normalize(n + vec3(noise(q * 7.) - .5, noise(q * 7. + 40.) - .5, 0) * .05); }
    else { float k = skin(q), g = .35; vec2 b = vec2(skin(q + vec2(g, 0)) - k, skin(q + vec2(0, g)) - k) / g; float c = crackLine(q) , age = fbm(q * .012 + 8.); m = normalize(n - vec3(b, 0) * (r < 256. ? .7 : 1.)); paint = vec3(.88, .86, .81) * (.97 + .05 * age); paint = mix(paint, vec3(.70, .62, .47), .22 * S(.55, .75, fbm(q * .008 + 31.)));
      float line = S(.62, .12, c); paint *= 1. - .72 * line; m = normalize(m + vec3(0, .5, 0) * S(1.6, .5, c) * (1. - line)); 
      // Forty years of air through the slots, and dust where the relief looks down.
      paint *= 1. - .30 * exp(-max(0., r - 58.) / 5.) - .10 * exp(-max(0., r - 58.) / 22.) * (.4 + noise(vec2(atan(q.y, q.x) * 9., r * .05))); if (r < 256.) paint *= mix(.70, 1., S(.25, .95, seen.y)); paint *= 1. - .12 * S(.70, .82, noise(q * .9 + 60.)) * S(.6, .75, noise(q * .11)); }
    // The window and the room.
    vec3 fine = m - n; float w = seen.x * clamp(1. + dot(fine, normalize(vec3(WINDOW.xy, 0))) * 1.7, 0., 2.), a = seen.y; float far = mix(mix(.86, .40, noon), 1.42, S(-300., -30., q.x + q.y * .25)) * mix(1., .72, S(60., 420., q.x)); vec3 got = sky * w * far + room * (a + (1. - a) * .55) * (.8 + .2 * n.z) * mix(1., mix(.48, 1.1, S(-300., -30., q.x + q.y * .25)), noon), out_ = vec3(0);
    float start = hash(gl_FragCoord.xy + u * 91.);
    // What comes off the water, bent over whatever stands in its way.
    { vec2 to = q - WATERWARD.xy / WATERWARD.z * p.z; vec2 v = (to - rect.xy) / rect.zw; vec4 l = vec4(0); float s = 1.1 / rect.z; vec2 g = vec2(s, s * rect.z / rect.w); for (int i = 0; i < 6; i++) { float a = float(i) * 2.4 + .5; l += textureLod(light, v + vec2(cos(a), sin(a)) * g * sqrt((float(i) + .5) / 6.) * .8, 0.); } l /= 6.; float soft_ = textureLod(light, v, 5.).g;
      if (l.r + l.g + l.b > .002) { float s = r < 330. ? shade(p + n * .3, WATERWARD, 7., start, 26) : 1.; float c = clamp(dot(m, WATERWARD) / WATERWARD.z, 0., 1.7); got += (voice * l.r + sun * l.g + net * l.b * mix(.24, 1., S(-260., -120., q.x))) * s * c; } got += sun * soft_ * .05 * a;
      // Headlights: a window of light with a thought in it.
      if (l.a > .002) { float s = r < 330. ? shade(p + n * .3, carDir, 10., start, 26) : 1.; got += car * l.a * s * clamp(dot(m, carDir) / carDir.z, 0., 2.2); } got += car * textureLod(light, v, 7.).a * .035 * a; }
    // The alarm's own light, out through forty slots and flat over the plaster.
    if (r > 59.) { vec2 to = q / r; vec3 from = vec3(to * 47., 33.), l = from - p; float d2 = dot(l, l), f = atan(q.y, q.x); l /= sqrt(d2); float c = max(dot(m, l), 0.); float bar = pow(.5 + .5 * cos(f * SLOTS), 2.); bar = mix(1., .12 + 1.9 * bar, exp(-(r - 59.) / 75.)); float s = 1.; float len = r - 60.; for (int i = 0; i < 18; i++) { float t = (float(i) + start) / 18.; vec3 x = mix(p + n * .3, vec3(to * 60., 33. - (33. - p.z) * 13. / (r - 47.)), t); s = min(s, .5 + (x.z - high(x.xy)) * 5. / (4. + t * len)); } s = S(0., 1., clamp(s, 0., 1.));
      got += lamp * c * s * bar * 5200. / (d2 + 900.) * S(59., 74., r); }
    vec3 c = paint * got;
    if (plastic) { // Moulded, not polished: it shows the window as a soft patch.
      vec3 k = reflect(d, m); float f = .04 + .96 * pow(1. - max(dot(-d, m), 0.), 5.); float win = exp(-pow((atan(k.y, -k.x) + .22) / .75, 4.)) * S(.02, .26, k.z) * S(.92, .60, k.z); c += (sky * win * 5.5 + room * .5) * f * seen.y * (1. - in_);
      c += lamp * in_ * .9 * (.5 + .5 * S(38., 49., r)); 
      float l = length(q - LED); vec3 lens = lamp * 6.; if (l < 2.45) c = mix(vec3(.02, .035, .025) + (sky * win * 40. + room) * f, lens * (.5 + .9 * S(2.4, .3, l)), clamp(dot(lamp, vec3(1)) * 3., 0., 1.)); else c += paint * lamp * .5 * exp(-(l - 2.4) / 2.2); }
    // A fly, and its shadow, longer than itself.
    if (flyOn > 0.) { vec2 v = (q - flyAt.xy); float cs = cos(flyAt.z), sn = sin(flyAt.z); vec2 sh = v + WATERWARD.xy / WATERWARD.z * (2.6 + flyUp); sh = vec2(sh.x * cs + sh.y * sn, -sh.x * sn + sh.y * cs) / flyAt.w + .5; if (sh.x > 0. && sh.x < 1. && sh.y > 0. && sh.y < 1.) c *= 1. - .62 * textureLod(fly, sh, grain * 4. + 1.).a * flyOn; v = vec2(v.x * cs + v.y * sn, -v.x * sn + v.y * cs) / flyAt.w + .5; if (v.x > 0. && v.x < 1. && v.y > 0. && v.y < 1.) { vec4 f = texture(fly, v); c = mix(c, f.rgb / max(f.a, .01) * (got * .9 + sky * .3), f.a * flyOn); } }
    return c;
  }
  uniform int many;
  void main() { vec3 c = vec3(0); for (int i = 0; i < many; i++) { vec2 o = many == 1 ? vec2(0) : (vec2(fract(float(i) * .5 + .25 * float(i / 2)), (float(i) + .5) / float(many)) + vec2(.125, 0) - .5) * 1.15; c += min(look((at + o * px) * 2. - 1.), 12.); } colour = vec4(c / float(many), 1); }`;

const FILM = TOP + `
  in vec2 at; out vec4 colour; uniform sampler2D scene; uniform float iris, seed;
  void main() { vec2 f = at * vec2(1920, 1080), q = at - .5; vec3 c = texture(scene, at).rgb; vec3 glow = vec3(0); for (int i = 0; i < 8; i++) { float a = float(i) * .785 + .3; vec2 o = vec2(cos(a), sin(a)) / vec2(1920, 1080); glow += textureLod(scene, at + o * 10., 3.).rgb * .5 + textureLod(scene, at + o * 40., 5.).rgb * .3 + textureLod(scene, at + o * 120., 6.5).rgb * .2; } glow /= 8.; c = mix(c, glow, .085); 
    vec3 v = c * iris * (1. - .85 * dot(q, q)); v = (v * (2.51 * v + .03)) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2)); v = mix(vec3(dot(v, vec3(.3, .59, .11))), v, .90);
    float g = hash(f * .73 + seed * 91.7) + hash(floor(f / 2.) + seed * 37.1) - 1.; v += g * .046 * (.3 + v * (1. - v) * 2.4); colour = vec4(.018 + .955 * v, 1); }`;

// ---------------------------------------------------------------- pictures: letters pressed into the alarm, the words, the fly
const sheet = (w, h) => new OffscreenCanvas(w, h).getContext("2d");
const press = sheet(1024, 1024); { const c = press; c.fillStyle = "#000"; c.fillRect(0, 0, 1024, 1024); c.fillStyle = "#fff"; c.filter = "blur(1.6px)"; c.font = "600 62px Avenir Next"; c.textAlign = "center"; c.textBaseline = "middle"; const k = 1024 / 72, put = (text, mid, r, step, flip) => [...text].forEach((l, i) => { const a = mid + (i - (text.length - 1) / 2) * step * (flip ? -1 : 1); c.save(); c.translate(512 + Math.cos(a) * r * k, 512 + Math.sin(a) * r * k); c.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); c.fillText(l, 0, 0); c.restore(); }); put("SMOKE ALARM", -Math.PI / 2, 27, .165); put("TEST WEEKLY", Math.PI / 2 + .1, 27, .165, true); }
const MW = 2080, MH = 1170, words = sheet(MW, MH);
const fly = sheet(256, 256);
function drawFly(step, rub, wings) { const c = fly; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 256, 256); c.translate(128, 128); c.lineCap = "round"; c.lineJoin = "round"; // looks to the right
  for (const s of [-1, 1]) [[26, 40, 62], [4, 62, 6], [-14, 46, -58]].forEach(([x, y, z], i) => { const g = ((i + (s > 0 ? 1 : 0)) % 2 ? 1 : -1) * Math.sin(step) * 9; let fx = z + g, fy = y; if (i === 0 && rub) { fx = 66 + Math.sin(rub * 38 + s) * 5; fy = 5; } c.strokeStyle = "#15120f"; c.lineWidth = 6; c.beginPath(); c.moveTo(x * .6, s * 12); c.lineTo(mix(x, fx, .45), s * mix(12, fy, .7)); c.lineWidth = 4.4; c.lineTo(fx, s * fy); c.stroke(); });
  const oval = (x, y, a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };
  oval(-30, 0, 36, 21, 0, "#1b1a1c"); for (let i = 0; i < 4; i++) { c.strokeStyle = "rgba(90,92,100,.55)"; c.lineWidth = 3; c.beginPath(); c.ellipse(-30, 0, 30 - i * 3, 19, 0, 2.1 + i * .22, 4.18 - i * .22); c.stroke(); }
  oval(16, 0, 26, 21, 0, "#26262b"); c.strokeStyle = "rgba(120,124,135,.6)"; c.lineWidth = 2.5; for (const y of [-9, -3, 3, 9]) { c.beginPath(); c.moveTo(0, y); c.lineTo(34, y * .8); c.stroke(); }
  oval(47, 0, 12, 18, 0, "#1a1716"); for (const s of [-1, 1]) { oval(50, s * 11, 10, 9, s * .4, "#4a130c"); oval(53, s * 13, 3, 2.4, 0, "#b06a58"); c.save(); c.translate(12, s * 11); c.rotate(s * -(Math.PI - .30 - wings)); c.scale(1, s); c.fillStyle = "rgba(150,150,155,.42)"; c.strokeStyle = "rgba(40,36,32,.75)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(24, -20, 74, -24, 84, -4); c.bezierCurveTo(78, 14, 30, 14, 0, 0); c.fill(); c.stroke(); c.lineWidth = 1.2; for (const y of [-13, -5, 4]) { c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(40, y, 74, y * .8); c.stroke(); } c.restore(); } }

// What a bare ceiling sees of both, so that it counts as one.
const BARE = [0, 0]; for (let i = 0; i < 192; i++) { const u = (i + .5) / 192, f = i * 2.399963, k = Math.sqrt(1 - u * u), a = Math.atan2(Math.sin(f) * k, -Math.cos(f) * k) + .22, up = (x, a, b) => soft(ramp(x, a, b)); BARE[0] += u * Math.exp(-((a / .62) ** 4)) * up(u, .10, .20) * (1 - up(u, .66, .80)); BARE[1] += u; }

// ---------------------------------------------------------------- made once
const mapRose = board(2400, 2400, false, gl.R32F), seenRose = board(1024, 1024), seenAlarm = board(1024, 1024), lands = board(MW, MH, true), scene = board(W, H, true), letters = picture(press.canvas), wordsOn = picture(words.canvas), flyOn = picture(fly.canvas);
const water = program(WATER, LANDS), look = program(FLAT, LOOK), film = program(FLAT, FILM); gl.bindVertexArray(gl.createVertexArray());
mapRose.on(); program(FLAT, ROSE)({ half_: HALF }); all(); gl.finish();
{ const seen = program(FLAT, SEEN); for (const [b, size] of [[seenRose, HALF], [seenAlarm, 62]]) { b.on(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let first = 0; first < 192; first += 8) { gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < 1024; y += 256) { gl.scissor(0, y, 1024, 256); seen({ rose: mapRose.x, letters, size, first }); all(); gl.finish(); } gl.disable(gl.SCISSOR_TEST); } gl.disable(gl.BLEND); } }

// ---------------------------------------------------------------- frame by frame
const DAY = (t) => stage.keys(t, [ // the window, the room, the squares, the net of light, the iris
  [0, { sky: [.136, .164, .206], room: [.074, .080, .086], sun: [1.28, .95, .57], net: [.30, .210, .115], iris: 1.0 }],
  [5, { sky: [.134, .160, .202], room: [.072, .077, .084], sun: [1.28, .95, .57], net: [.30, .210, .115], iris: 1.0 }],
  [11, { sky: [.122, .136, .172], room: [.060, .063, .070], sun: [1.25, .86, .48], net: [.0, .0, .0], iris: 1.05 }],
  [13.4, { sky: [.076, .078, .108], room: [.026, .026, .032], sun: [.95, .46, .19], net: [0, 0, 0], iris: 1.1 }],
  [15.8, { sky: [.026, .034, .062], room: [.008, .010, .017], sun: [.0, .0, .0], net: [0, 0, 0], iris: 1.25 }],
  [18, { sky: [.0125, .0185, .034], room: [.0017, .0025, .0046], sun: [0, 0, 0], net: [0, 0, 0], iris: 1.3 }], [99, { sky: [.0125, .0185, .034], room: [.0017, .0025, .0046], sun: [0, 0, 0], net: [0, 0, 0], iris: 1.3 }]]);
// The car: how far its window of light has come along the ceiling, in millimetres.
const CAR = [[15.4, -1000], [16.5, -494], [18.6, -448], [20.3, 700]];
const glide = (t, list) => stage.keys(t, list.map(([a, b], i) => [a, b, i === 1 ? "cubic-bezier(.15,.7,.5,1)" : i === 2 ? "linear" : "cubic-bezier(.35,0,.8,.6)"]));
// Where the fly is: second, x, y. It stops as flies stop.
const WAY = [[0, -330, -196], [1.2, -330, -196], [1.7, -282, -178], [2.9, -282, -178], [3.6, -236, -150], [5.2, -236, -150], [6.0, -186, -96], [7.2, -186, -96], [7.5, -172, -74], [11.2, -172, -74], [11.95, -228, -22], [12.75, -228, -22], [13.5, -150, -70], [14.4, -150, -70], [15.6, -40, -84]];
const sample = new Uint8Array(64);
stage.draw((t) => {
  const c = camera(t), corners = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => onCeiling(c, x, y)), x0 = Math.min(...corners.map((p) => p[0])) - 60 * c.s / .47, x1 = Math.max(...corners.map((p) => p[0])) + 30 * c.s / .47, y0 = Math.min(...corners.map((p) => p[1])) - 40 * c.s / .47, y1 = Math.max(...corners.map((p) => p[1])) + 20 * c.s / .47, rect = [x0, y0, x1 - x0, y1 - y0], kx = MW / rect[2], ky = MH / rect[3], close = t >= CUT[0] && t < CUT[1];
  // The voice in red, a thought in green.
  const w = words; w.setTransform(1, 0, 0, 1, 0, 0); w.globalCompositeOperation = "source-over"; w.filter = "none"; w.fillStyle = "#000"; w.fillRect(0, 0, MW, MH); let ripple = .02;
  const write = (lines, x, y, size, bold) => { w.font = `${bold ? 700 : 500} ${size}px ${FACE}`; w.letterSpacing = `${-size * .008}px`; lines.forEach((l, i) => w.fillText(l, x, y + i * size * 1.10)); };
  if (!close) for (const s of SAYS) { if (t < s.from || t >= s.to) continue; const m = s.from < 0 ? 0 : s.from > 25 ? 27 : (s.from + Math.min(s.to, 28)) / 2, cm = camera(m), p = onCeiling(cm, s.x, s.y), inn = soft(ramp(t, s.from, s.from + .5)), off = 1 - soft(ramp(t, s.to - .32, s.to)), v = Math.round(255 * inn * off);
    ripple = Math.max(ripple, .5 * Math.exp(-(t - s.from) * 6.5) + .35 * soft(ramp(t, s.to - .35, s.to))); w.setTransform(kx, 0, 0, ky, (p[0] - x0) * kx, (y1 - p[1]) * ky); w.fillStyle = `rgb(${v},0,0)`; w.globalCompositeOperation = "lighter"; stage.says(s.text.join(" "), () => write(s.text, 0, 0, s.size * cm.s * 1.03, s.bold)); }
  const carX = glide(t, CAR), going = t > THOUGHT.from - .6 && t < THOUGHT.to + .9; 
  if (going) { w.globalCompositeOperation = "lighter"; w.setTransform(kx, 0, 0, ky, (carX - x0) * kx, (y1 - 60) * ky); w.filter = "blur(5px)"; w.fillStyle = "rgb(0,255,0)"; w.transform(1, 0, -.10, 1, 0, 0); w.fillRect(-34, -92, 330, 250); w.fillStyle = "#000"; w.globalCompositeOperation = "source-over"; w.filter = "blur(3px)"; w.fillRect(262, -100, 9, 270); w.filter = "none"; w.globalCompositeOperation = "multiply"; w.fillStyle = "rgb(255,0,255)"; stage.says(THOUGHT.text.join(" "), () => write(THOUGHT.text, 0, 0, 34, true)); }
  picture(w.canvas, wordsOn);
  const grain = rect[2] / MW * rect[3] / MH, day = DAY(t), calm = soft(ramp(t, 4.7, 6.6)), ground = { rect, grain, words: wordsOn, time: t + 40, spread: 1 + .10 * ramp(t, 13, 16), drift: [18 * ramp(t, 11, 16) ** 2, 26 * ramp(t, 11.5, 16) ** 2], trouble: 1 - .97 * soft(ramp(t, 10.7, 11.1)) * (1 - soft(ramp(t, 12.35, 13.0))) };
  lands.on(); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const pass = (which, amp) => { water({ ...ground, which, amp }); gl.drawArrays(gl.TRIANGLES, 0, NX * NY * 6); gl.finish(); };
  if (!close) pass([1, 0, 0, 0], ripple); if (t > 4.4 && t < 16) pass([0, soft(ramp(t, 4.6, 6.2)), 0, 0], mix(.9, .035, soft(ramp(t, 4.6, 6.9))) + .02 * Math.sin(t * 1.16)); if (t < 7.6) pass([0, 0, 1 - soft(ramp(t, 4.8, 7.2)), 0], .85 + .12 * Math.sin(t * 1.16)); if (going) pass([0, 0, 0, 1], .015); gl.disable(gl.BLEND); lands.shrink();
  // The fly.
  let k = 0; while (k < WAY.length - 2 && t >= WAY[k + 1][0]) k++; let [a, ax, ay] = WAY[k], [b, bx, by] = WAY[k + 1], p = ramp(t, a, b), moving = ax !== bx, far = Math.hypot(bx - ax, by - ay), next = moving ? k : Math.min(k + 1, WAY.length - 2), face = Math.atan2(WAY[next + 1][2] - WAY[next][2], WAY[next + 1][1] - WAY[next][1]); let flyAt = [mix(ax, bx, p), mix(ay, by, p), face, 23], seenFly = 1 - soft(ramp(t, 14.6, 15.5)), lift = 0, wings = 0;
  if (t >= CUT[0]) { const off = t - (BEEP + .10); flyAt = [23, 3, -1.9, 23]; seenFly = 1; moving = false; if (off > 0) { flyAt = [23 - off * 60 - off * off * 700, 3 - off * 330, -1.9, 23 * (1 + off * 1.2)]; lift = off * 260; wings = 1.1 + .5 * Math.sin(t * 900); seenFly = off < .45 ? 1 : 0; } }
  drawFly(moving ? p * far * .55 : 0, !moving && t % 2.7 > 1.1 && (t < 11 || t > 13) && t < 20 || t > 21.9 && t < BEEP ? t : 0, wings); picture(fly.canvas, flyOn);
  // The green light breathes; at the beep it is red, and takes most of a second to go out.
  const beep = Math.exp(-Math.max(0, t - BEEP - .16) * 7) * (t >= BEEP ? 1 : 0), g = t > MISSED && t < 25.2 ? 0 : breath(t) ** 1.5, lamp = add([.030, .62, .20].map((x) => x * g * .34), [.9, .13, .03].map((x) => x * beep * .5));
  // Headlights swing round as the car goes by.
  const q = mix(-2.75, -.5, ramp(carX, -470, 700)), carDir = unit([Math.cos(q), Math.sin(q) * .8, .60]), carOn = soft(ramp(t, 15.5, 16.3)) * (1 - soft(ramp(t, 19.9, 20.3)));
  const light = { rose: mapRose.x, letters, seenRose: seenRose.x, seenAlarm: seenAlarm.x, light: lands.x, fly: flyOn, rect, flyAt, flyUp: lift, flyOn: seenFly, eye: c.eye, ahead: c.ahead, right: c.right, up: c.up, tan2: c.tan2, grain: c.s, noon: 1 - soft(ramp(t, 11.5, 15)), px: [1 / W, 1 / H], bare: BARE, many: 4,
    ...day, sky: close ? day.sky.map((x) => x * 1.25) : day.sky, voice: add([2.1, 1.98, 1.8], [-1.55, -1.43, -1.25], soft(ramp(t, 14, 17))), lamp, carDir, car: [.80, .74, .61].map((x) => x * carOn) };
  for (let turn = 0; ; turn++) {
    scene.on(); gl.enable(gl.SCISSOR_TEST); for (let y = 0; y < H; y += 45) { gl.scissor(0, y, W, 45); look(light); all(); gl.finish(); } gl.disable(gl.SCISSOR_TEST); scene.shrink();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); film({ scene: scene.x, iris: day.iris, seed: Math.floor(t * stage.fps + .01) % 97 + 1 }); all(); gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card gave up");
    gl.readPixels(1700, 300, 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, sample); if (sample.some((v, i) => i % 4 < 3 && v)) break; if (turn === 5) throw new Error("a black frame");
  }
});
