// ---------------------------------------------------------------- butter
// Everything is one lump of butter, seen from any side. Its shape is a drawing: on a flat canvas, red is what stands up,
// green is what is pressed in, blue is what lies low. The canvas is blurred a little, which rounds every edge the way
// butter does, and a ray looks for the surface. So a new shape is a word or a box on a canvas, never a model.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, p) => a + (b - a) * p;
const ease = (p) => ((p = clamp(p)), p * p * (3 - 2 * p));
const out3 = (p) => 1 - (1 - clamp(p)) ** 3;
const spring = (p) => (p <= 0 ? 0 : 1 - Math.exp(-6 * p) * Math.cos(11 * p));

const PLAN = [2560, 1440]; // how much of the lump the canvas holds, in its own pixels
const HEAD = `#version 300 es
  precision highp float; precision highp sampler2D;
  float hash(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }`;
const FLAT = `#version 300 es
  out vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at * 2. - 1., 0, 1); }`;
const BLUR = `${HEAD} in vec2 at; out vec4 o; uniform sampler2D from; uniform vec2 way; void main() { vec4 v = vec4(0); float all = 0.; for (int i = -7; i <= 7; i++) { float w = exp(-float(i * i) / 18.); v += w * texture(from, at + way * float(i) / 7.); all += w; } o = v / all; }`;

const LOOK = `${HEAD}
  in vec2 at; out vec4 colour; uniform sampler2D near, wide; uniform vec3 eye, aim; uniform vec2 plan, middle, size; uniform float lens, high, melt, stroke, t, warm, roll, brown;
  const float TOP = 1.25; // nothing stands higher, in units of \`high\`
  // The strokes of the knife that spread it: long, a little curved, never quite parallel.
  float strokes(vec2 p) { p *= .0016; float bend = noise(p * .9) * 2.4 + p.x * .35; vec2 q = vec2(p.x * .55 + bend * .4, p.y * 3.4 + bend * 1.7 + stroke); float a = noise(q * 2.2), b = noise(q * vec2(1., 6.5) + 9.); return a * .62 + b * .30 + .08 * noise(q * vec2(3., 21.)); }
  vec3 drawn(vec2 p) { vec2 u = (p - middle) / plan + .5; if (any(lessThan(u, vec2(0))) || any(greaterThan(u, vec2(1)))) return vec3(0); u.y = 1. - u.y; vec3 n = texture(near, u).rgb, w = texture(wide, u).rgb; vec3 s = smoothstep(.12, .88, n); return mix(s * .78 + w * .22, smoothstep(.15, 1., w), melt); }
  float surface(vec2 p) { vec3 d = drawn(p); float up = max(d.r, d.b * .42); return high * (.105 * strokes(p) * (1. - .72 * max(up, d.g)) + up * (1. - .25 * melt) - d.g * .20 + .20 * 0.); }
  float find(vec3 o, vec3 d, float near_, float far) { float a = near_, step_ = (far - near_) / 58.; for (int i = 0; i < 58; i++) { float b = a + step_; vec3 p = o + d * b; if (p.z < surface(p.xy)) { for (int j = 0; j < 6; j++) { float m = (a + b) * .5; vec3 q = o + d * m; if (q.z < surface(q.xy)) b = m; else a = m; } return (a + b) * .5; } a = b; } return -1.; }
  void main() {
    vec2 s = (at - .5) * size; float cr = cos(roll), sr = sin(roll); s = mat2(cr, sr, -sr, cr) * s; vec3 z = normalize(aim - eye), up = abs(z.z) > .999 ? vec3(0, 1, 0) : vec3(0, 0, 1), x = normalize(cross(z, up)), y = cross(x, z), d = normalize(z * lens * size.x + x * s.x + y * s.y);
    float a = d.z < 0. ? max(0., (high * TOP - eye.z) / d.z) : 0., b = d.z < -.0001 ? (-high * .3 - eye.z) / d.z : 9000.; b = min(b, a + 6500.); float r = find(eye, d, a, b); if (r < 0.) r = b;
    vec3 p = eye + d * r; float e = max(1.6, r * .0011); vec3 n = normalize(vec3(surface(p.xy - vec2(e, 0)) - surface(p.xy + vec2(e, 0)), surface(p.xy - vec2(0, e)) - surface(p.xy + vec2(0, e)), 2. * e));
    n = normalize(n + .035 * vec3(noise(p.xy * .22) - .5, noise(p.xy * .22 + 50.) - .5, 0) + .02 * vec3(noise(p.xy * .9) - .5, noise(p.xy * .9 + 70.) - .5, 0));
    vec3 sun = normalize(vec3(-.62, .50, .52)); float k = dot(n, sun), open = 1.; // a low window, to the left behind us
    { float t_ = 5., ph = p.z + 2.; for (int i = 0; i < 30; i++) { vec3 q = vec3(p.xy, ph) + sun * t_; float over = q.z - surface(q.xy); open = min(open, .5 + .5 * over / (t_ * .10)); if (open < 0. || q.z > high * TOP) break; t_ += clamp(over * .6, 4., 30.); } open = clamp(open, 0., 1.); open = open * open * (3. - 2. * open); }
    vec3 w = drawn(p.xy); float hollow = clamp(1. - (surface(p.xy + vec2(26, 0)) + surface(p.xy - vec2(26, 0)) + surface(p.xy + vec2(0, 26)) + surface(p.xy - vec2(0, 26)) - 4. * p.z) / (high * 3.2), .25, 1.15);
    // Light goes in and comes out again a little further on, and yellower: so the shade is never grey, and edges glow.
    float lit = smoothstep(-.10, .95, k) * mix(.10, 1., open), soft = clamp(n.z * .5 + .5, 0., 1.); vec3 pale = vec3(1.0, .905, .565), gold = vec3(1.0, .775, .27), deep = vec3(.80, .475, .085);
    vec3 c = lit < .5 ? mix(deep, gold, lit * 2.) : mix(gold, pale, lit * 2. - 1.); c *= mix(vec3(.88, .70, .44), vec3(1.03), clamp((hollow - .25) / .8, 0., 1.)) * mix(vec3(.94, .86, .70), vec3(1.02), soft); c = mix(c, vec3(1., .72, .20), .22 * (1. - open) * smoothstep(.1, .9, p.z / high));
    c = mix(c, c * vec3(.90, .66, .34), smoothstep(.10, .55, w.g) * .95 * (1. - brown)); // pressed in, it is always a little darker, or nobody could read it
    vec3 toast = mix(vec3(.24, .085, .018), vec3(.66, .335, .105), dot(c, vec3(.2, .6, .2)) * 1.05) * (.70 + .55 * noise(p.xy * .045) * noise(p.xy * .011 + 9.) + .18 * noise(p.xy * .16)) * (1. - .55 * smoothstep(.60, .70, .62 * noise(mat2(.8, .6, -.6, .8) * p.xy * .034 + 2.2 * noise(p.xy * .021)) + .38 * noise(mat2(.6, -.8, .8, .6) * p.xy * .083 + 1.7 * noise(p.yx * .05)))); c = mix(c, mix(toast, c, smoothstep(.45, .8, w.g)), brown);
    vec3 v = -d, h = normalize(sun + v); float f = pow(1. - max(0., dot(n, v)), 5.); c += vec3(1., .97, .88) * (pow(max(0., dot(n, h)), mix(38., 160., melt)) * mix(.10, .5, melt) * open + f * .10 + pow(max(0., dot(n, h)), 7.) * .03 * open);
    float haze = smoothstep(1800., 6200., r); c = mix(c, mix(vec3(1., .86, .47), vec3(.5, .24, .07), brown), haze * .85); c *= 1. - .16 * dot(at - .5, at - .5) * 2.; c = c * (1.02 + warm); colour = vec4(min(c, 1.) , 1);
  }`;

function butter(width = 1280) {
  const canvas = Object.assign(document.createElement("canvas"), { width, height: width * 9 / 16 }), gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); if (!gl.getExtension("EXT_color_buffer_float")) throw Error("this page needs float textures"); gl.getExtension("OES_texture_float_linear");
  const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
  const program = (code) => { const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, FLAT)); gl.attachShader(p, make(gl.FRAGMENT_SHADER, code)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; } return (v) => { gl.useProgram(p); for (const [name, value] of Object.entries(v)) { const [at, type] = u[name] ?? []; if (!at) continue; if (type === gl.SAMPLER_2D) gl.uniform1i(at, value); else if (type === gl.FLOAT) gl.uniform1f(at, value); else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value); else gl.uniform3fv(at, value); } }; };
  const blur = program(BLUR), look = program(LOOK), texture = (unit, w, h) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); return x; };
  const target = (unit, w, h) => { const x = texture(unit, w, h), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { unit, w, h, f }; };
  texture(0); const [W, H] = PLAN, a1 = target(1, W / 2, H / 2), near = target(2, W / 2, H / 2), b1 = target(3, W / 4, H / 4), wide = target(4, W / 4, H / 4);
  const pass = (from, to, way) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); blur({ from, way }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  return {
    canvas,
    // `shape`: the canvas described above. `round`: how far its edges are worn, in its pixels. The rest is for LOOK.
    draw(shape, { round = 9, spread = 34, ...rest }) {
      gl.activeTexture(gl.TEXTURE0); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, shape);
      pass(0, a1, [round / W, 0]); pass(1, near, [0, round / H]); pass(2, b1, [spread / W, 0]); pass(3, wide, [0, spread / H]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); look({ near: 2, wide: 4, plan: PLAN, middle: [0, 0], size: [canvas.width, canvas.height], lens: 1.1, high: 110, melt: 0, stroke: 0, t: 0, warm: 0, roll: 0, brown: 0, ...rest }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.finish();
    },
  };
}
