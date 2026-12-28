// ---------------------------------------------------------------- one old projector for everything
// `F` is what was filmed, `P` what somebody drew on the film with a red wax pencil, `W` the spoken words. The shader puts them through one warm, grainy gate.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, p = 3) => 1 - (1 - clamp(x)) ** p, pop = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; };
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const sheet = () => Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }).getContext("2d");
const F = sheet(), P = sheet(), W = sheet();
const FRAGMENT = `#version 300 es
  precision highp float; precision highp int;
  in vec2 at; out vec4 colour;
  uniform sampler2D film, pencil, words; uniform float frame, near, clean; uniform vec2 weave;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  const vec2 SIZE = vec2(1920, 1080);
  void main() {
    vec2 px = at * SIZE, uv = (at - .5) / near + .5 + weave / SIZE; float n = floor(frame), third = floor(frame / 3.);
    vec4 w = texture(words, at);
    if (clean > .5) { vec3 c = texture(film, at).rgb; c = mix(c, w.rgb / max(w.a, .001), w.a); colour = vec4(c + (hash(px + n * 17.) - .5) * .012, 1); return; }
    float a = texture(film, uv).r, soft = textureLod(film, uv, 2.6).r, glow = textureLod(film, uv, 5.).r * .6 + textureLod(film, uv, 6.5).r * .4;
    a = clamp(a + (a - soft) * .45, 0., 1.);
    a = a * (1. + .02 * (hash(vec2(n, 3)) - .5));
    float grain = (noise(px * .62 + hash(vec2(n, 1)) * 900.) + noise(px * .33 + hash(vec2(n, 2)) * 700.) * .8 - .9);
    a += grain * .17 * (.35 + a * (1. - a) * 2.6);
    // dirt and one scratch, seldom
    vec2 cell = px / 150.; vec2 id = floor(cell) + n * 31.; if (hash(id) > .9945) { vec2 d = fract(cell) - vec2(hash(id + 5.), hash(id + 9.)) * .6 - .2; float r = length(d * vec2(1. + hash(id + 2.) * 3., 1.)); a = mix(a, hash(id + 3.) > .4 ? .93 : .05, smoothstep(.035, .02, r + noise(px * .2) * .02)); }
    float sx = 300. + 1300. * hash(vec2(floor(n / 40.), 8.)); if (hash(vec2(floor(n / 40.), 4.)) > .6) a += .10 * smoothstep(1.6, .4, abs(px.x - sx - noise(vec2(px.y * .004, n * .1)) * 12.)) * noise(vec2(px.y * .02, n));
    a *= 1. - .42 * pow(length((at - .5) * vec2(1.05, .95)) * 1.32, 3.2);
    vec3 c = mix(vec3(.055, .043, .036), vec3(.985, .935, .82), clamp(a, 0., 1.));
    c += vec3(1., .42, .18) * pow(glow, 2.2) * .10 * (1. - a);
    // wax on film: it slides a little on every third picture and leaves holes
    vec2 q = uv + (vec2(noise(px / 26. + third * 7.), noise(px / 26. + 50. + third * 7.)) - .5) * 5.5 / SIZE;
    float p = texture(pencil, q).a, wax = noise(px * .55 + third * 13.) * .6 + noise(px * vec2(.16, .3) + third * 3.) * .4;
    p = smoothstep(.2, .75, p) * mix(1., smoothstep(.16, .34, wax), .8);
    c = mix(c, vec3(.93, .135, .075) * (.86 + .26 * wax) * (.92 + .16 * a), p * .97);
    float s = texture(words, at + vec2(-3., -5.) / SIZE).a, ss = textureLod(words, at + vec2(-4., -7.) / SIZE, 3.5).a;
    c *= 1. - .62 * max(s, ss * .9) * (1. - w.a);
    c = mix(c, (w.rgb / max(w.a, .001)) * (1. + grain * .10), w.a);
    colour = vec4(c, 1);
  }`;
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const made = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
const lens = gl.createProgram(); gl.attachShader(lens, made(gl.VERTEX_SHADER, "#version 300 es\nout vec2 at; void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at * 2. - 1., 0, 1); at.y = 1. - at.y; }")); gl.attachShader(lens, made(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(lens); gl.useProgram(lens);
const set = (name) => gl.getUniformLocation(lens, name);
["film", "pencil", "words"].forEach((name, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)); gl.uniform1i(set(name), i); });
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
function project(frame, near, clean) {
  [F, P, W].forEach((c, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas); gl.generateMipmap(gl.TEXTURE_2D); });
  gl.uniform1f(set("frame"), frame); gl.uniform1f(set("near"), near); gl.uniform1f(set("clean"), clean ? 1 : 0);
  gl.uniform2f(set("weave"), (chance(frame) - .5) * 1.6 + Math.sin(frame * .13) * 1.2, (chance(frame + 500) - .5) * 2.4); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
