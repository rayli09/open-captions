// ---------------------------------------------------------------- the print
// Every picture goes through one lens on to one grainy film. The three pages that share it are one series.

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ramp = (t, from, long) => clamp((t - from) / long);
const out3 = (p) => 1 - (1 - p) ** 3, inOut = (p) => (p < .5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
const mix = (a, b, p) => a + (b - a) * p;
const sheet = () => Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });

const FRAGMENT = `#version 300 es
  precision highp float; precision highp int;
  in vec2 at; out vec4 colour;
  uniform sampler2D A, B, words, page;
  uniform float frame, view, grain, kind, much, apart, bare, veil, shade;
  uniform vec4 a, b;          // zoom, turn, light, water
  uniform vec4 sweepA, sweepB; // where a band of light stands, how strong, how wide, its slant
  uniform vec4 lamp;          // x, y, reach, strength
  uniform vec3 paper;
  uniform vec3 look;          // a nearer shot of the same picture: its middle, seen from the middle of the frame, and how near
  uniform vec4 tilt;          // a filmed screen: how it leans (x, y), how fast it falls out of focus, how large its points are
  uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
  vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
  // One picture, 2112 x 1188 with the frame in its middle: nearer, turned (only the disc), lit, moving like water.
  vec3 shot(sampler2D s, vec4 how, vec4 sweep, vec2 p, float soft) {
    float r = length(p);
    if (how.y != 0.) { float in_ = smoothstep(474., 466., r), c = cos(how.y), n = sin(how.y); vec2 q = vec2(c * p.x + n * p.y, c * p.y - n * p.x); p = mix(p, q, step(.5, in_)); }
    p /= how.x;
    if (how.w > 0.) p += how.w * vec2(noise(p * .013 + frame * .035) - .5, noise(p * .013 + 40. - frame * .03) - .5);
    vec2 uv = p * view / vec2(2112, 1188) + .5; float edge = soft + 1.5 * pow(length(p) / 1100., 3.);
    vec2 split = p * .0006 * length(p) / 1100. * view / vec2(2112, 1188);
    vec3 c = light(vec3(textureLod(s, uv + split, edge).r, textureLod(s, uv, edge).g, textureLod(s, uv - split, edge).b));
    vec3 halo = vec3(0); for (int i = 4; i < 7; i++) halo += pow(light(textureLod(s, uv, float(i)).rgb), vec3(1.5)) * .33;
    c += halo * vec3(.16, .06, .03);
    float band = exp(-pow((p.x + p.y * sweep.w - sweep.x) / max(1., sweep.z), 2.));
    return c * how.z * (1. + sweep.y * band);
  }
  void main() {
    vec2 px = at * vec2(1920, 1080), weave = 1.1 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), at_ = px - vec2(960, 540) + weave, p = kind > 2.5 ? at_ : at_ / look.z + look.xy;
    vec3 seen; float flat_ = 0.;
    if (kind < .5) { seen = shot(A, a, sweepA, p, 0.); if (much > 0.) seen = mix(seen, shot(B, b, sweepB, p, 0.), much); }
    else if (kind < 1.5) {   // B comes in from the left behind a ragged front
      float front = smoothstep(26., -26., p.x + 960. - much + 90. * (noise(p * .02) - .5) + 30. * (noise(p * .09) - .5));
      seen = mix(shot(A, a, sweepA, p, 0.), shot(B, b, sweepB, p, 0.), front);
    } else if (kind > 2.5) {   // the page (drawn at .8, so that its edges can lean in) on a real screen: it leans, falls out of focus, glows, and the street of A lies in its glass
      vec2 q = p / (1. + dot(p, tilt.xy) / 1000.), uv = (q * .8 + vec2(960, 540)) / vec2(1920, 1080); float off = abs(dot(p, tilt.xy)) * tilt.z / 100.;
      vec3 sharp = light(textureLod(page, uv, off).rgb), near_ = light(textureLod(page, uv, off + 1.).rgb), glow = light(textureLod(page, uv, 4.).rgb) + light(textureLod(page, uv, 5.5).rgb) * .8;
      float cell = tilt.w; vec2 g = fract(q / cell); vec3 dots = vec3(smoothstep(.5, .1, abs(g.x - .17)), smoothstep(.5, .1, abs(g.x - .5)), smoothstep(.5, .1, abs(g.x - .83))) * smoothstep(.5, .32, abs(g.y - .5));
      float seen_ = clamp((cell - 2.) / 5., 0., .75) * clamp(1. - off * .7, 0., 1.);
      seen = mix(sharp, near_, .25) * mix(vec3(1), dots * 2.3, seen_) + glow * vec3(.24, .17, .13) * (1. - .85 * smoothstep(.1, .6, dot(textureLod(page, uv, 5.).rgb, vec3(.33))));
      seen += shot(A, vec4(1.25, 0, 1, 0), sweepA, p + tilt.xy * 160., 4.6) * .07 + vec3(.0012, .0009, .0008);
    } else {                 // A is the left half and B the right one, and they can be parted
      bool left = p.x < 0.; vec2 q = p + vec2(left ? apart : -apart, 0); bool gone = left ? q.x > 0. : q.x < 0.;
      seen = left ? shot(A, a, sweepA, q, 0.) : shot(B, b, sweepB, q, 0.);
      float disc = smoothstep(470., 467., length(q)) * (gone ? 0. : 1.); vec3 ground = light(paper);
      float under = .55 * smoothstep(60., 0., length(q - vec2(0, 16)) - 455.) * (gone ? 0. : 1.);
      if (bare > 0.) { disc *= 1. - veil; under *= 1. - veil; seen = mix(seen, mix(ground * (1. - under), seen, disc), bare); flat_ = bare * (1. - disc); }
      if (gone) seen = mix(vec3(.004), ground, bare); 
      if (bare < 1.) seen *= mix(1. - .55 * exp(-abs(q.x) / 7.) * clamp(apart / 7., 0., 1.), 1., bare);
    }
    if (lamp.w > 0.) { float d = length((p - lamp.xy) / lamp.z); seen *= 1. + lamp.w * exp(-d * d); }
    seen *= 1. - (1. - flat_) * .5 * pow(length(at_ / vec2(1180, 860)), 2.6);
    seen *= 1. + .02 * (hash(vec2(frame, 3.)) - .5);
    // Words hold the picture back round them, and are printed with it.
    vec2 uw = (px + weave) / vec2(1920, 1080); float near = max(textureLod(words, uw, 5.).a, textureLod(words, uw, 6.5).a * 1.4);
    seen *= 1. - shade * clamp(near * 1.9, 0., 1.);
    float ink = .5 * texture(words, uw).a + .125 * (texture(words, uw + vec2(.0005, 0)).a + texture(words, uw - vec2(.0005, 0)).a + texture(words, uw + vec2(0, .0009)).a + texture(words, uw - vec2(0, .0009)).a);
    seen += near * .16 * vec3(.11, .055, .03);
    vec4 w = texture(words, uw); vec3 tone = w.a > .01 ? light(w.rgb / w.a) : vec3(.9);
    seen = mix(seen, tone, ink);
    // Paper white is never white, and black is never quite black.
    seen = mix(vec3(dot(seen, vec3(.28, .6, .12))), seen, .94); vec3 c = pow(max(seen, 0.), vec3(1. / 2.2));
    vec3 print = mix(c, c * c * (3. - 2. * c), .32) * vec3(.965, .953, .925) + vec3(.02, .022, .026); c = mix(print, c, flat_);
    vec4 over = kind > 2.5 ? vec4(0) : texture(page, px / vec2(1920, 1080)); c = c * (1. - over.a) + over.rgb;
    float bright = dot(c, vec3(.3, .55, .15)), g = 0.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(floor(px * .8) + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
    vec3 tint = vec3(hash(floor(px * .6) + frame * 37.), hash(floor(px * .6) + frame * 41. + 300.), hash(floor(px * .6) + frame * 43. + 600.)) - .5;
    c += grain * mix(1., .3, max(over.a, flat_)) * (.022 + .1 * sqrt(clamp(bright, 0., 1.)) * (1.15 - bright)) * (g + .45 * tint);
    // A speck now and then, on one frame only.
    for (int i = 0; i < 3; i++) { float n = float(i) + frame * 7.; if (over.a + flat_ > .3 || hash(vec2(n, 21.)) < .84) continue; vec2 o = px - vec2(1920. * hash(vec2(n, 22.)), 1080. * hash(vec2(n, 23.))); o += 5. * (vec2(noise(o * .12 + n), noise(o * .12 + n + 30.)) - .5); c = mix(c, vec3(.88, .87, .82), .55 * smoothstep(1., -1., length(o * vec2(1., .6)) - 1.2 - 2.2 * hash(vec2(n, 24.)))); }
    colour = vec4(clamp(c, 0., 1.), 1);
  }`;

const screen = document.getElementById("film"), gl = screen.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const program = gl.createProgram();
for (const [type, code] of [[gl.VERTEX_SHADER, "#version 300 es\nout vec2 at; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }"], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
  const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  gl.attachShader(program, s);
}
gl.linkProgram(program); gl.useProgram(program);
const place = {}, where = (n) => (place[n] ??= gl.getUniformLocation(program, n));
const textures = {};
function bind(unit, name, source, live) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  if (!textures[name] || live) {
    gl.bindTexture(gl.TEXTURE_2D, (textures[name] ??= gl.createTexture()));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, live ? 1 : 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  } else gl.bindTexture(gl.TEXTURE_2D, textures[name]);
}

const pictures = {}, opened = {};
const picture = (name) => (opened[name] ??= (async () => { const i = new Image(); i.src = `assets/pictures/${name}.jpg`; await i.decode(); pictures[name] = i; })());

// What is written on the film, and what is laid over it.
const wordsOn = sheet(), W = wordsOn.getContext("2d"), pageOn = sheet(), P = pageOn.getContext("2d");
const still = { how: [1, 0, 1, 0], sweep: [0, 0, 1, 0] };
async function print(t, { a, b = a, kind = 0, much = 0, howA = still.how, howB = still.how, sweepA = still.sweep, sweepB = still.sweep, lamp = [0, 0, 1, 0], view = 1, grain = 1, apart = 0, bare = 0, veil = 0, paper = [0, 0, 0], shade = .62, tilt = [0, 0, 0, 1], look = [0, 0, 1] }) {
  await Promise.all([picture(a), picture(b)]);
  bind(0, a, pictures[a]); bind(1, b, pictures[b]); bind(2, "words", wordsOn, true); bind(3, "page", pageOn, true);
  for (const [i, n] of ["A", "B", "words", "page"].entries()) gl.uniform1i(where(n), i);
  for (const [n, v] of Object.entries({ frame: Math.floor(t * stage.fps + .01), view, grain, kind, much, apart, bare, veil, shade })) gl.uniform1f(where(n), v);
  for (const [n, v] of Object.entries({ a: howA, b: howB, sweepA, sweepB, lamp, tilt })) gl.uniform4f(where(n), ...v);
  gl.uniform3f(where("paper"), ...paper); gl.uniform3f(where("look"), ...look);
  gl.viewport(0, 0, 1920, 1080); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const wipe = () => { for (const c of [W, P]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, 1920, 1080); } };
const ready = Promise.all(["500 90px Read", "500 30px Sans", "600 30px Sans"].map((f) => document.fonts.load(f)));

const INK = "#fbf5e8";
function say(text, x, y, { size = 92, align = "center", alpha = 1, on = W, colour = INK, face = "500", family = "Read", space = -.012 } = {}) {
  if (alpha <= 0) return;
  on.save(); on.globalAlpha *= alpha; on.font = `${face} ${size}px ${family}`; on.letterSpacing = `${size * space}px`; on.textAlign = align; on.textBaseline = "alphabetic"; on.fillStyle = colour;
  stage.says(text, () => on.fillText(text, x, y)); on.restore();
}
const box = (c, x, y, w, h, r, fill, line) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.stroke(); } };
function pointer(c, x, y, down = 0) {
  c.save(); c.translate(x, y); c.scale(1.5 - .14 * down, 1.5 - .14 * down); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 9; c.shadowOffsetY = 4;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 25); c.lineTo(6.2, 19.4); c.lineTo(10.4, 28.6); c.lineTo(14.6, 26.8); c.lineTo(10.5, 17.9); c.lineTo(18.6, 17.4); c.closePath(); c.fillStyle = "#fff"; c.fill(); c.shadowColor = "transparent"; c.lineWidth = 1.5; c.strokeStyle = "#111"; c.stroke(); c.restore();
}
