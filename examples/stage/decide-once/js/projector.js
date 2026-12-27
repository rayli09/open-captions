// ---------------------------------------------------------------- the projector
// Every picture is in colour. The projector takes the colour out, adds eighty years of wear, and gives the colour back.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ramp = (t, from, long) => clamp((t - from) / long),
  mix = (a, b, p) => a + (b - a) * p;
const out3 = (p) => 1 - (1 - clamp(p)) ** 3,
  ease = (p) => {
    p = clamp(p);
    return p * p * (3 - 2 * p);
  };
const HEAD = `#version 300 es
  precision highp float; precision highp int;`;
const LOOK = `${HEAD}
  in vec2 at; out vec4 colour; uniform sampler2D picture, words;
  uniform float frame, old, lift, over;  // over: how much of the words lies on top
  uniform vec4 view;    // where it looks (0 to 1), zoom
  uniform vec4 bloom;   // where the colour starts, how far it has come, in pixels
  uniform vec4 iris;    // the closing eye: centre and radius
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  void main() {
    float beat = floor(frame / 2.); vec2 S = vec2(1920, 1080);
    vec2 weave = (vec2(noise(vec2(frame * .21, 1.)), noise(vec2(frame * .17, 7.))) - .5) * vec2(5., 7.) * mix(.35, 1., old);
    vec2 px = at * S, p = px + weave, uv = (p - S / 2.) / S / view.z + view.xy; vec3 c = texture(picture, uv).rgb;
    vec4 w = texture(words, p / S); c = mix(c, w.rgb / max(w.a, .001), w.a * over);
    // How orthochromatic film saw it: reds go dark, blues go pale.
    float grey = dot(c, vec3(.20, .52, .28)); grey = clamp((grey - .04) * 1.10, 0., 1.); grey = mix(grey, grey * grey * (3. - 2. * grey), .55);
    vec3 worn = grey * vec3(1.0, .985, .945) + vec3(.030, .028, .026);
    vec3 fresh = c; float y = dot(c, vec3(.3, .59, .11)); fresh = mix(vec3(y), c, 1.24); fresh = mix(fresh, fresh * fresh * (3. - 2. * fresh), .30); fresh *= 1. + lift * .06;
    float d = length(p - bloom.xy) + (noise(p / 46. + beat * 3.1) - .5) * 130. + (noise(p / 13. + beat) - .5) * 34.;
    float come = bloom.z < 1. ? 0. : smoothstep(bloom.z + 6., bloom.z - 26., d), rim = smoothstep(80., 0., abs(d - bloom.z)) * step(1., bloom.z) * step(bloom.z, 2300.);
    vec3 v = mix(worn, fresh, come) + rim * vec3(.42, .30, .12); float wear = old * (1. - .7 * come);
    float r = length((px - S / 2.) / S); v *= 1. - mix(.25, .62, wear) * smoothstep(.36, .80, r);
    v *= 1. + wear * ((hash(vec2(beat, 5.)) - .5) * .075 + .05 * (noise(vec2(px.x / 700., frame * .23)) - .5));
    // Scratches, dust and hairs.
    for (int i = 0; i < 3; i++) { float k = float(i), life = floor(frame / (17. + k * 9.)); if (hash(vec2(life, k + 20.)) < .5) { float x = hash(vec2(life, k + 30.)) * 1920. + 9. * noise(vec2(frame * .3, k)); v += wear * .20 * smoothstep(1.3, .2, abs(px.x - x)) * (.4 + .6 * noise(vec2(px.y / 90., frame + k))); } }
    for (int i = 0; i < 5; i++) { vec2 h = vec2(hash(vec2(beat, float(i))), hash(vec2(beat, float(i) + 9.))); if (hash(vec2(beat, float(i) + 40.)) < .34) { vec2 q = px - h * S; float s = 2. + 7. * hash(vec2(beat, float(i) + 60.)); v *= 1. - wear * .75 * smoothstep(s, s * .5, length(q * vec2(1., .6 + h.x)) + 3. * noise(q / 3.)); } }
    float g = noise(px / 1.6 + frame * 37.) + noise(px / 1.1 + frame * 71.) - 1.; v += g * mix(.035, .085, wear) * (1. - .5 * y);
    float shut = smoothstep(iris.z + 1.5, iris.z - 1.5, length(px - iris.xy) + (noise(vec2(atan(px.y - iris.y, px.x - iris.x) * 6., beat)) - .5) * 3.); v = mix(vec3(.022, .020, .018) + g * .012, v, shut);
    colour = vec4(clamp(v, 0., 1.), 1);
  }`;
function projector(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const make = (type, code) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(
    program,
    make(
      gl.VERTEX_SHADER,
      `${HEAD} out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`,
    ),
  );
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, LOOK));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const where = (n) => gl.getUniformLocation(program, n),
    all = {};
  for (const n of ["frame", "old", "lift", "over", "view", "bloom", "iris"]) all[n] = where(n);
  const sheets = [0, 1].map((i) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return t;
  });
  gl.uniform1i(where("picture"), 0);
  gl.uniform1i(where("words"), 1);
  return ({ picture, words, ...numbers }) => {
    [picture, words].forEach((p, i) => {
      if (!p) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, sheets[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, p);
    });
    const n = {
      frame: 0,
      old: 1,
      lift: 0,
      over: words ? 1 : 0,
      view: [0.5, 0.5, 1.05, 0],
      bloom: [0, 0, 0, 0],
      iris: [960, 540, 3000, 0],
      ...numbers,
    };
    for (const [k, v] of Object.entries(n)) typeof v === "number" ? gl.uniform1f(all[k], v) : gl[`uniform${v.length}f`](all[k], ...v);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.flush();
  };
}
