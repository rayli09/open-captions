// ---------------------------------------------------------------- the camera: a scene is drawn in light, then gets glow, film tone, grain and the words
const STRIPS = 12, SMALL = 1; document.getElementById("film").width = X; document.getElementById("film").height = Y;   // SMALL: 3 draws a ninth of the points, for a quick look
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p;
const W = Object.assign(document.createElement("canvas"), { width: X, height: Y }).getContext("2d");
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
const VERT = `#version 300 es
out vec2 at; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
function program(src) { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, src]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.isContextLost() ? `the graphics gave up after ${Math.round(performance.now())} ms` : gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
const made = {}, use = (src) => { const p = made[src] ??= program(src); gl.useProgram(p); return p; };
function give(p, all) { for (const [k, v] of Object.entries(all)) { const flat = Array.isArray(v) && Array.isArray(v[0]), a = [v].flat(2), at = gl.getUniformLocation(p, k); if (at) gl[`uniform${flat ? v[0].length : a.length}fv`](at, a); } }
const texture = (unit) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const w = X / SMALL, h = Y / SMALL, light = texture(0); gl.texStorage2D(gl.TEXTURE_2D, 9, gl.RGBA16F, w, h); const board = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, board); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, light, 0);
const words = texture(1), sheet = texture(2), tag = texture(3);
const upload = (unit, c) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D); };
function shoot(src, all) { gl.bindFramebuffer(gl.FRAMEBUFFER, board); gl.viewport(0, 0, w, h); const p = use(src); give(p, { R: [w, h], ...all }); gl.uniform1i(gl.getUniformLocation(p, "sheet"), 2); gl.uniform1i(gl.getUniformLocation(p, "tag"), 3);
  // in strips: without a graphics card one whole picture takes so long that the browser gives up on it
  gl.enable(gl.SCISSOR_TEST); const one = new Float32Array(4); for (let i = 0; i < STRIPS; i++) { const a = Math.round(h * i / STRIPS); gl.scissor(0, a, w, Math.round(h * (i + 1) / STRIPS) - a); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(0, a, 1, 1, gl.RGBA, gl.FLOAT, one); } gl.disable(gl.SCISSOR_TEST); }
const PRINT = `#version 300 es
precision highp float; precision highp int; in vec2 at; out vec4 o; uniform sampler2D light, words; uniform float n, expose, glow, fade, grain, under;
uint mixed(uvec2 q){ q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
float h1(vec2 p){ return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
float noise(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
vec3 soft(sampler2D s, vec2 p, float k){ vec2 e = exp2(k) / vec2(textureSize(s, 0)); vec3 c = textureLod(s, p, k).rgb * 4.; for (float x = -1.; x < 2.; x += 2.) { c += 2. * textureLod(s, p + e * vec2(x, 0), k).rgb + 2. * textureLod(s, p + e * vec2(0, x), k).rgb; for (float y = -1.; y < 2.; y += 2.) c += textureLod(s, p + e * vec2(x, y), k).rgb; } return c / 16.; }
void main(){ vec3 c = texture(light, at).rgb, g = vec3(0); for (float k = 2.; k < 8.; k++) g += soft(light, at, k); c += g / 6. * glow; c *= expose * (1. - under * ${TALL ? ".997" : ".93"} * smoothstep(${TALL ? ".48, .33" : ".34, .13"}, at.y) * ${TALL ? "1." : "smoothstep(1., .30, at.x)"});
  c *= 1. - .35 * pow(length((at - .5) * vec2(1.1, .9)) * 1.3, 3.);
  c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c *= fade;
  float l = dot(c, vec3(.3, .6, .1)); vec2 px = at * vec2(${X}, ${Y}); c += (noise(px * .8 + n * 37.) + noise(px * .45 - n * 51.) - 1.) * grain * (.25 + l * (1. - l) * 3.);
  vec4 s = texture(words, vec2(at.x, 1. - at.y)); c = c * (1. - s.a) + s.rgb; o = vec4(c + (h1(px + floor(n) * 77.) - .5) / 255., 1); }`;
function print(n, { expose = 1, glow = .5, fade = 1, grain = .035, under = 0 } = {}) {
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, light); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, W.canvas); gl.generateMipmap(gl.TEXTURE_2D);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, X, Y); const p = use(PRINT); give(p, { n, expose, glow, fade, grain, under }); gl.uniform1i(gl.getUniformLocation(p, "light"), 0); gl.uniform1i(gl.getUniformLocation(p, "words"), 1); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
