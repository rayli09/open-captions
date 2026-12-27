// ---------------------------------------------------------------- the lens
// Everything goes through one macro lens on to one film: screens, which it sees point by point, photographs and paper.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, from, long) => clamp((t - from) / long);
const mix = (a, b, p) => a + (b - a) * p;
const out3 = (p) => 1 - (1 - clamp(p)) ** 3, ease = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };

const PAGE = [1280, 720]; // a screen in its own points
const HEAD = `#version 300 es
  precision highp float; precision highp int;`;
const LENS = `${HEAD}
  in vec2 at; out vec4 colour;
  uniform sampler2D page, photo;
  uniform float frame, kind, light, open_, warm, words;
  uniform vec4 eye;    // where it looks on the page (x, y), how many pixels one point takes, focal length
  uniform vec4 lean;   // yaw, pitch, roll, where the focus lies along the page's lean (-1 to 1)
  uniform vec4 move_;  // a photograph: x, y, zoom, softness
  uniform vec2 smear;  // how far it moves while the shutter is open
  uniform mat3 glass;
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  vec3 lin(vec3 c) { return c; } // the textures are sRGB, so a look-up is light already
  const vec2 SIZE = vec2(${PAGE[0]}, ${PAGE[1]});
  mat3 turn(vec3 a) { float cy = cos(a.x), sy = sin(a.x), cx = cos(a.y), sx = sin(a.y), cz = cos(a.z), sz = sin(a.z);
    return mat3(cy, 0, -sy, 0, 1, 0, sy, 0, cy) * mat3(1, 0, 0, 0, cx, sx, 0, -sx, cx) * mat3(cz, sz, 0, -sz, cz, 0, 0, 0, 1); }
  // The page as a panel of lamps: each point is three bars of light with a dark grid between.
  vec3 panel(vec2 q, float blur) {
    vec2 uv = q / SIZE; float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
    vec3 soft = lin(textureLod(page, uv, log2(max(1., blur))).rgb);
    float close = smoothstep(2.3, .5, blur) * smoothstep(2.4, 4.2, eye.z);
    if (close > 0.) { vec2 g = fract(q); vec3 cell = lin(textureLod(page, (floor(q) + .5) / SIZE, 0.).rgb);
      vec3 bars = vec3(smoothstep(.30, .14, abs(g.x - .19)), smoothstep(.30, .14, abs(g.x - .5)), smoothstep(.30, .14, abs(g.x - .81))) * smoothstep(.5, .36, abs(g.y - .5));
      soft = mix(soft, cell * mix(vec3(1.), bars * vec3(2.84, 2.64, 2.84), .74 - .66 * dot(cell, vec3(.3, .6, .1))), close); }
    return soft * inside;
  }
  vec3 screen(vec2 p) {
    mat3 r = turn(lean.xyz); float d = eye.w / eye.z; vec3 from = vec3(eye.xy, 0) - r * vec3(0, 0, d);
    vec3 axis = r * vec3(0, 0, 1), way = r * vec3(p, eye.w); float k = -from.z / way.z; vec2 hit = (from + way * k).xy; float far = k * eye.w;
    // The focus is a line across the leaning page.
    vec3 w0 = r * vec3(lean.w * 700. * (abs(lean.x) > abs(lean.y) ? vec2(1, 0) : vec2(0, 1)), eye.w); float sharp = -from.z / w0.z * eye.w;
    float coc = open_ * eye.w * abs(far - sharp) / far, step_ = far / eye.w; vec3 sum = vec3(0); float n = 0.;
    float R = max(.62, coc); int N = coc > 2.5 ? 11 : 7; float spin = hash(gl_FragCoord.xy + frame * 13.) * 6.2832; // few rays, turned at random: what is missing looks like grain
    float blur = R * step_ / 2.2; if (coc < 1.2) blur = .5;
    for (int i = 0; i < N; i++) { float a = float(i) * 2.39996 + spin, s = sqrt((float(i) + .5) / float(N)); vec2 o = vec2(cos(a), sin(a)) * s * R + smear * ((float(i) + .5) / float(N) - .5);
      vec3 v = r * vec3(p + o, eye.w); vec2 q = (from + v * (-from.z / v.z)).xy; vec3 c = panel(q, blur); float w = 1. + 1.2 * dot(c, vec3(.33)) * step(2.5, coc); sum += c * w; n += w; }
    vec3 c = sum / n; vec2 uv = clamp(hit / SIZE, -.4, 1.4);
    vec3 halo = lin(textureLod(page, uv, 5.).rgb) * .5 + lin(textureLod(page, uv, 6.5).rgb) * .5;
    c = c * .93 + halo * vec3(.075, .10, .095);
    // A window behind her lies faintly in the glass.
    vec2 g = p / vec2(1920, 1080) + vec2(.12 * sin(frame * .013), 0) + lean.xy; float win = smoothstep(.20, .02, abs(g.x - .25 + g.y * .3)) * smoothstep(.6, .1, abs(g.y + .1));
    return c + win * vec3(.016, .013, .010) + vec3(.0016, .0024, .0025);
  }
  vec3 shot(vec2 p) {
    vec2 q = (p / move_.z + move_.xy) / vec2(1920, 1080) + .5; float r = length(p) / 1100.; vec3 sum = vec3(0); vec2 one = 1. / vec2(1920, 1080);
    float lod = move_.w + 1.2 * r * r * r; bool still = dot(smear, smear) < 1. && move_.w < .5; int N = still ? 1 : 16; if (move_.w > .5) lod = max(0., move_.w - 1.6);
    for (int i = 0; i < N; i++) { float f = (float(i) + .5) / float(N), a = float(i) * 2.39996; vec2 o = still ? vec2(0) : smear * (f - .5) + vec2(cos(a), sin(a)) * sqrt(f) * (move_.w > .5 ? exp2(move_.w) : 0.); sum += lin(textureLod(photo, q + o * one, lod).rgb); }
    vec3 c = sum / float(N); vec3 halo = lin(textureLod(photo, q, 5.5).rgb); return c + halo * halo * vec3(.34, .20, .12);
  }
  void main() {
    vec2 weave = 2.2 * vec2(noise(vec2(frame * .19, 1.)) - .5, noise(vec2(frame * .16, 9.)) - .5) + .7 * vec2(hash(vec2(frame, 3.)) - .5, hash(vec2(frame, 4.)) - .5);
    vec2 px = at * vec2(1920, 1080), p = px - vec2(960, 540) + weave; vec3 c; float r = length(p) / 1100.;
    if (kind < .5) c = screen(p);
    else if (kind < 1.5) c = shot(p);
    else if (kind < 2.5) { c = lin(textureLod(page, p / vec2(1920, 1080) + .5, 0.).rgb) ; c += lin(textureLod(page, p / vec2(1920, 1080) + .5, 5.).rgb) * .02; }
    else {  // the photograph with a green screen in it, on which the page shines
      c = shot(p); vec2 q = p / move_.z + move_.xy + vec2(960, 540); vec3 raw = pow(texture(photo, q / vec2(1920, 1080)).rgb, vec3(1. / 2.2)); float green = smoothstep(.10, .26, raw.g - max(raw.r, raw.b));
      vec3 s = glass * vec3(q, 1); vec2 on = s.xy / s.z; vec3 lit = lin(textureLod(page, clamp(on, 0., 1.), .6).rgb); lit = lit * .92 + lin(textureLod(page, clamp(on, 0., 1.), 5.).rgb) * .05 + vec3(.012, .010, .008) * smoothstep(1., 0., on.x + on.y * .5);
      float dull = min(raw.g, max(raw.r, raw.b)); c = mix(min(c, vec3(1)), lit, green); if (raw.g > dull + .02 && green < 1.) c.g = mix(min(c.g, max(c.r, c.b)), c.g, green);
    }
    c *= light;
    if (kind != 2.) { c *= 1. - .34 * smoothstep(.45, 1.15, r);
      float y = dot(c, vec3(.25, .65, .1)); c = mix(vec3(y), c, .86);
      c *= mix(vec3(.90, 1.03, 1.0), vec3(1.05, 1.0, .92), warm); c = mix(c, c * vec3(1.16, .98, .86), (1. - smoothstep(.0, .22, y)) * .8);
      c *= 1.38; c = c * (1. + c * .16) / (1. + c * .60); c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .42); c = c * .975 + .010;
    } else c = pow(c, vec3(1. / 2.2)) * (1. - .05 * smoothstep(.4, 1.2, r));
    if (words > 0.) { vec4 w = texture(page, px / vec2(1920, 1080)); c = mix(c, pow(w.rgb, vec3(1. / 2.2)) / max(w.a, .001), w.a * words); }
    float y = dot(c, vec3(.3, .6, .1)), g = (noise(px / 1.7 + frame * 37.) + noise(px / 1.1 + frame * 71.) - 1.);
    c += g * mix(.055, .025, smoothstep(.35, .95, y)) * smoothstep(-.02, .12, y); colour = vec4(clamp(c, 0., 1.), 1);
  }`;

function camera(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
  const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, make(gl.VERTEX_SHADER, `${HEAD} out vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`));
  gl.attachShader(program, make(gl.FRAGMENT_SHADER, LENS)); gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const at = {}, where = (n) => (at[n] ??= gl.getUniformLocation(program, n)), held = new Map();
  const texture = (unit, picture, keep) => {
    gl.activeTexture(gl.TEXTURE0 + unit); let t = held.get(keep ?? unit), fresh = !t; if (!t) held.set(keep ?? unit, t = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t);
    if (fresh || !keep) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } };
  return ({ page, photo, name, ...numbers }) => {
    if (page) texture(0, page); if (photo) texture(1, photo, name);
    gl.uniform1i(where("page"), 0); gl.uniform1i(where("photo"), 1);
    const all = { frame: 0, kind: 0, light: 1, open_: .2, warm: 0, words: 0, eye: [640, 360, 4, 2600], lean: [0, 0, 0, 0], move_: [0, 0, 1, 0], smear: [0, 0], ...numbers };
    for (const [n, v] of Object.entries(all)) { if (!where(n)) continue; if (n === "glass") gl.uniformMatrix3fv(where(n), false, v); else typeof v === "number" ? gl.uniform1f(where(n), v) : gl[`uniform${v.length}f`](where(n), ...v); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush();
  };
}
