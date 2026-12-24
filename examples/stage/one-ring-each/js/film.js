const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const g = document.getElementById("film").getContext("2d");

// ---- WebGL: one glass for everything that shines ----
const glass = Object.assign(document.createElement("canvas"), { width: W, height: H }), gl = glass.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: false });
function program(vertex, fragment) {
  const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, "#version 300 es\nprecision highp float; precision highp int;\n#line 1\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const all = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i); all[name.replace("[0]", "")] = [gl.getUniformLocation(p, name), { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f" }[type]]; }
  return (values) => { gl.useProgram(p); let unit = 0; for (const [name, v] of Object.entries(values)) { const u = all[name]; if (!u) continue; if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(u[0], unit++); } else gl["uniform" + u[1] + "v"](u[0], [v].flat()); } };
}
const picture = (canvas) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t; };
const linear = (hex) => [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v < .04 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });

const LONG = 3400;      // the lens: so long that a flat thing stays flat
const SHEET = `out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y) * vec2(1920., 1080.); gl_Position = vec4(p * 2. - 1., 0, 1); }`;

// A record. Its plane may lie anywhere in space: middle, two axes, radius, all in pixels in front of a long lens.
const vinyl = program(SHEET, `in vec2 at; out vec4 colour; uniform vec3 P, U, V; uniform float calm; uniform float R, flow, rings, spin, cool, gone, printed, glow; uniform vec2 tilt; uniform float light, lens, warm; uniform vec3 dark, body_, pale, milk; uniform sampler2D label;` + PIPE + `
    const float FIRST = .388, PITCH = ${((.956 - .388) / 300).toFixed(7)};
    // what is inside: folds of soft vinyl, each a round roll. Returns height, and the way across the fold
    float folded(vec2 p, float t) { float r = length(p); float a = 2.2 * exp(-1.4 * r * r) + .25 * sin(t * .5 + 3. * r); p = mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
      vec2 w = vec2(noise(p * .9 + vec2(3.1, t * .16)), noise(p * .9 + vec2(9.2 - t * .13, 4.7))); vec2 q = p * .8 + 1.2 * w; vec2 v = vec2(noise(q * 1.2 + vec2(1.7 + t * .1, 9.2)), noise(q * 1.2 + vec2(8.3, 2.8 - t * .09)));
      return noise(q * .8 + 1.4 * v + 4.) + .03 * noise(q * 4. + 3. * v); }
    void main() {
      vec3 d = normalize(vec3(at - vec2(960., 540.), lens)), N = normalize(cross(U, V)); if (N.z > 0.) N = -N;
      float far = dot(P, N) / dot(d, N); vec3 hit = d * far; vec2 p = vec2(dot(hit - P, U), dot(hit - P, V)) / R; float r = length(p), px = max(fwidth(p.x) + fwidth(p.y), 1e-6) * .5;
      px = length(vec4(dFdx(p), dFdy(p))) * .7071;
      if (r > 1. + 2. * px || far < 0.) { colour = vec4(0); return; }
      vec2 still = p; p = mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * p;                       // what turns: p. What stands: still
      float whole = smoothstep(1. + px * .5, 1. - px * .5, r) * smoothstep(.0235 - px * .5, .0235 + px * .5, r);
      vec2 out_ = still / max(r, 1e-4), round_ = vec2(-out_.y, out_.x); float a = atan(p.y, p.x);
      // --- soft vinyl: two depths of it, poured and not yet pressed, under one smooth skin
      vec3 glowing = vec3(0); float cover = 0.; vec2 ripple = vec2(0);
      for (int k = 0; k < 2; k++) { float K = float(k); vec2 q = p * (1. + .10 * K) + K * vec2(.31, -.17) - d.xy * .25 * K; float e = .003, f = folded(q, flow + 9. * K); vec2 slope = vec2(folded(q + vec2(e, 0), flow + 9. * K) - f, folded(q + vec2(0, e), flow + 9. * K) - f) / e; float steep = length(slope) + 1e-4; vec2 over = slope / steep; float sure = smoothstep(.15, 1.3, steep);
        float hair = noise(vec2(f * 90., dot(q, vec2(-over.y, over.x)) * 1.5)) - .5, b = f * 3.4 + .05 * hair, x = fract(b), wide = clamp(fwidth(b) * 2., 0., 1.);
        // one turn of colour: deep, body, bright, a thread of milk, bright, body, deep
        vec3 c = mix(dark, body_, smoothstep(.0, .34, x)); c = mix(c, mix(body_, pale, .5), smoothstep(.36, .62, x)); c = mix(c, pale, .7 * smoothstep(.62, .66, x) * smoothstep(.71, .67, x)); c = mix(c, body_, smoothstep(.68, .80, x)); c = mix(c, dark, smoothstep(.84, 1., x)); c = mix(c, body_, wide * .8);
        // threads drawn out along the flow, finer and finer, and mica that lights up when its thread faces the lamp
        float along = dot(q, vec2(-over.y, over.x)), f2 = f * 58., f3 = f * 190., w2 = clamp(fwidth(f2), 0., 1.), w3 = clamp(fwidth(f3), 0., 1.);
        float threads = sure * (noise(vec2(f2, along * 2.)) - .5) * (1. - w2) + sure * .7 * (noise(vec2(f3, along * 5. + 3.)) - .5) * (1. - w3); c *= 1. + .5 * threads * (1. - .6 * smoothstep(.56, .62, x) * smoothstep(.80, .72, x));
        if (k == 0) ripple = over * (.55 * sin(6.2832 * (x + .12)) * (1. - wide) * smoothstep(.2, 1.4, steep) + .10 * threads);
        float sheen = pow(max(0., dot(over, normalize(vec2(-.6, -.8))) * .5 + .5), 3.) * (.45 + 1.1 * (hair + .5)) * smoothstep(9., 1.5, steep) * sure + .22 * pow(max(0., dot(over, normalize(vec2(.9, .3)))), 6.);
        c = c * (.72 + .34 * sheen) + sheen * .05 * (c + .1); float see = k == 0 ? smoothstep(.02, .3, x) * smoothstep(1., .86, x) : 1.;
        if (k == 0) { glowing = c; cover = mix(see, 1., .25); } else glowing = mix(c * .42 * mix(vec3(1), body_, .4), glowing, cover); }
      vec2 mirror = d.xy * 2.6 + vec2(.0, .0) + tilt; float lip = smoothstep(.968, .995, r); mirror += out_ * lip * lip * 1.6 + .02 * vec2(noise(p * 7.) - .5, noise(p * 7. + 9.) - .5); mirror += ripple * (1. - lip); float skin = .05 + .4 * lip * lip;
      vec3 inside = glowing * (1. - .35 * lip) + studio(mirror) * (.17 + .06 * dot(ripple, ripple) + .2 * lip); inside = mix(inside, body_ * .55 + pale * .16, calm);    // calm: an eye, or a shutter, cannot follow the folds in a fast move; it also keeps them from flashing
      // --- grooves: six songs of fifty rings, three rings of nothing between two songs
      float u = (r - FIRST) / PITCH, song = clamp(floor(u / 53.), 0., 5.), k = u - 53. * song, id = song * 50. + floor(k), fine = px / PITCH, close = smoothstep(.6, .18, fine);
      float cut = u > 0. && k < 50. && id < rings ? 1. : 0.;
      if (cut > 0.) { float turn = atan(p.y, p.x), own = mix(noise(vec2(id * .16, 3.)), hash(id), close), loud = .35 + .65 * noise(vec2(turn * 5.1, song * 7. + id * .05)) * (.6 + .4 * noise(vec2(turn * 40., id * .3)));
        float wave = (sin(turn * (300. + 90. * own) + id) + .6 * sin(turn * 911. + id * 2.)) * .11 * loud, x = fract(k) - .5 + wave * close, wall = sin(6.2832 * x) * close;
        vec3 T = normalize(U * round_.x + V * round_.y), S = normalize(U * out_.x + V * out_.y), eye = -d, sum = vec3(0), side = normalize(S + 0. * T);
        for (int j = 0; j < 4; j++) { vec3 L = normalize(j == 0 ? vec3(-.50, -.62, -.60) : j == 1 ? vec3(.86, -.18, -.48) : j == 2 ? vec3(.22, .90, -.40) : vec3(-.95, .30, -.35)), h = normalize(L + eye); float hn = max(.05, dot(h, N)), ht = dot(h, T) / hn, hr = (dot(h, S) - .55 * wall) / hn, wide = .07 + .05 * own;
          float lobe = exp(-ht * ht / (wide * wide)) * exp(-hr * hr / .55) + .10 * exp(-ht * ht / .07) * exp(-hr * hr / .4);
          // light bent by the edges of the grooves: each colour at its own angle
          vec3 bow = .5 + .5 * cos(6.2832 * (hr * 2.3 + ht * 3. + vec3(0., .33, .67))); vec3 lamp = j == 0 ? vec3(1.9, 1.8, 1.65) : j == 1 ? vec3(1.1, 1.05, 1.2) : j == 2 ? vec3(1., .72, .45) : vec3(.55, .5, .7);
          sum += lamp * lobe * mix(vec3(1), bow * 1.7, .34 + .2 * smoothstep(.4, .9, abs(hr))); }
        float old = rings - id; vec3 tint = mix(milk, mix(pale, body_, smoothstep(.45, 1., id / 300.)), smoothstep(0., .5, id / 300.));
        vec3 satin = mix(glowing, body_ * .95, .45) * (.60 + .20 * close * (1. - 2. * abs(x))) * mix(vec3(1), tint / max(max(tint.r, tint.g), .2), .12);
        float line_ = noise(vec2(id * .47, 11.)) + .5 * noise(vec2(id * .21, 5.)) - .75; line_ *= mix(1., .25, smoothstep(1.2, 2.2, fine)); satin *= 1. + .55 * line_; sum *= 1. + 1.1 * line_;
        inside = satin * .82 + sum * (.42 + .40 * own + .30 * loud) * mix(vec3(1), tint, .5) + mix(tint, pale, .4) * glow * exp(-old / warm); }
      // --- the label: paper, sunk a hair into the vinyl
      if (r < .345) { float on = smoothstep(.3316 + px, .3316 - px, r); vec2 q = p / .3316 * .5 + .5; vec4 ink = texture(label, vec2(q.x, q.y)); vec3 paper = ink.rgb * ink.rgb * (ink.rgb * .305306011 + .682171111) + ink.rgb * .012522878;
        float edge = smoothstep(.012, 0., abs(r - .3316)); paper *= .93 + .07 * dot(out_, normalize(vec2(-.6, -.8))) * smoothstep(.30, .33, r) * 2. + .05 * (noise(p * 900. * min(1., .002 / px)) - .5); paper *= .90 + .14 * smoothstep(.5, -.5, dot(still, vec2(.5, .7))); paper -= .10 * smoothstep(.006, 0., abs(r - .115)) * paper; inside = mix(inside * (1. - .55 * edge), paper, on); }
      float alpha = whole * mix(1., smoothstep(.3316 + px, .3316 - px, r), gone); colour = vec4(screen(inside * light), 1.) * alpha;
    }`);

// Rings in the air, and the first one: a round cord of vinyl, laid through space, with its own light
const hoop = program(`layout(location = 0) in vec4 one; layout(location = 1) in vec4 two; uniform vec3 P, U, V; uniform float R, lens, halo; out float across, wide; out vec4 its; out float lit, shine;
    vec3 on(float a) { float r = one.x + two.w * sin(a * 28. + two.x) * (.45 + .55 * sin(a * 3. + two.x * 3.)); return P + (U * cos(a) + V * sin(a)) * r * R + normalize(cross(U, V)) * (cross(U, V).z > 0. ? -1. : 1.) * one.y * R; }
    vec2 seen(vec3 q) { return q.xy / q.z * lens + vec2(960., 540.); }
    void main() { float f = float(gl_VertexID / 2) / 300., s = float(gl_VertexID % 2) * 2. - 1., a = mix(two.y, two.z, f) * 6.2832 - 1.5708; vec2 p = seen(on(a)), way = normalize(seen(on(a + .004)) - seen(on(a - .004))); float far = one.z * .5 + halo;
      across = s * far; wide = one.z * .5; lit = one.w; its = vec4(two.x, f, 0., 0.); vec2 n = vec2(-way.y, way.x); shine = dot(n, normalize(vec2(-.5, -.8))); p += n * s * far; gl_Position = vec4(p.x / 960. - 1., 1. - p.y / 540., 0., 1.); }`,
  `in float across, wide, lit, shine; in vec4 its; out vec4 colour; uniform vec3 pale, milk, body_, pink; uniform float halo, glow;` + PIPE + `
    void main() { float d = abs(across), core = smoothstep(wide + .6, wide - .6, d), away = max(0., d - wide) / halo, id = its.x / 300.; vec3 tint = mix(milk, mix(pale, pink, smoothstep(.35, .9, id)), smoothstep(0., .45, id));
      float x = clamp(across / max(wide, .5), -1., 1.), round_ = smoothstep(3., 9., wide), z = sqrt(max(0., 1. - x * x)); vec3 tube = tint * (.42 + .62 * max(0., x * shine * .7 + z * .7)) + vec3(1., .98, .95) * smoothstep(.93, 1., x * shine * .62 + z * .78) * .8;
      vec3 c = mix(mix(milk, pink, .2 + .5 * id) * 1.05, tube, round_); float g = glow * .20 * pow(1. - min(1., away), 3.) * (1. - core); colour = vec4(screen(c) * core * lit + screen(tint) * g * lit, core * lit * mix(.3, 1., round_)); }`);
const loop = gl.createVertexArray(), many = gl.createBuffer(); gl.bindVertexArray(loop); gl.bindBuffer(gl.ARRAY_BUFFER, many); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, 16 * k); gl.vertexAttribDivisor(k, 1); } gl.bindVertexArray(null);

// The record from a finger's breadth away, through a lens that is wide open. A flat plane: along x run the grooves, each a V with one wall in the light and one
// in the dark; towards us, where nothing was cut, the names are scratched in. Every point is looked at from many places on the lens, so blur is not painted on.
const near = program(SHEET, `in vec2 at; out vec4 colour; uniform float turn, focus, seed, open; uniform vec3 dark, body_, pale, milk; uniform sampler2D names;` + PIPE + `
    const float PITCH = 25., BEND = 6200.;
    vec3 shade(vec2 p) { vec2 c = vec2(0., -BEND); float v = length(p - c) - BEND, a = atan(p.x - c.x, p.y - c.y) * BEND, am = a + turn;
      // colour, a long way down in it
      vec2 m = vec2(am * .00065, v * .0016); float f = noise(m * 1.3 + 1.1 * vec2(noise(m + 3.), noise(m + 8.))); vec3 deep = mix(dark * 1.15, body_ * .80, smoothstep(.22, .62, f)); deep = mix(deep, mix(body_, pale, .5), .55 * smoothstep(.60, .82, f));
      // the lamps stand still, so what turns runs through them
      float beam = exp(-pow((a - 120. + v * .35) / 330., 2.)) + .55 * exp(-pow((a + 900. + v * .2) / 260., 2.)) + .6 * exp(-pow((a - 1500. + v * .5) / 420., 2.)); vec3 light;
      if (v > 0.) { float k = v / PITCH, id = floor(k), loud = smoothstep(.66, .95, noise(vec2(am * .0036, id * .16 + 4.))), swing = loud * (sin(am * .052 + id * .9) + .35 * sin(am * .11 + id * .6)) * .13, x = fract(k) - .5 + swing, w = .36, side = abs(x) / w;
        float own = .55 + .9 * hash(id + .5), fleck = .6 + .8 * noise(vec2(am * .006, id * 3.7)); vec3 bow = .5 + .5 * cos(6.2832 * (a / 900. + id * .013 + vec3(0., .33, .67)));
        if (side < 1.) { float lit = x > 0. ? 1. : 0.;      // the far wall looks at us and at the lamp, the near one away from both
          light = lit > .5 ? deep * (.55 + .75 * side) + pale * .10 : deep * (.10 + .22 * side); float edge = lit * exp(-pow((side - .80) / .11, 2.)); light += edge * (vec3(1., .80, .58) * .26 + mix(vec3(1., .95, .88), bow * 1.6, .38) * 2.7 * beam * own * fleck); }
        else light = deep * .78 + vec3(1., .92, .84) * (.05 + .34 * beam * own) * smoothstep(1., 1.12, side); }
      else { float rub = noise(vec2(v * 1.9, am * .0008)) + .6 * noise(vec2(v * 5.3, am * .0015)) - .8; light = deep * (.62 + .10 * smoothstep(-500., 0., v)) + vec3(1., .86, .74) * (.026 + .11 * beam * (1. + 1.1 * rub)) * smoothstep(-900., -20., v);
        light *= 1. - .5 * smoothstep(-9., 0., v);
        // written with a steel point: pale where it was scratched, with a dark edge on the side away from the lamp
        vec2 q = vec2(am / 2062.5, (-26. - v) / 94.); if (q.x > 0.001 && q.x < .999 && q.y > .01 && q.y < .99) { float ink = textureLod(names, q, 0.).a, dip = textureLod(names, q + vec2(1. / 2062.5, -1.8 / 94.), 0.).a; light = mix(light, vec3(1., .90, .76) * (.50 + .55 * beam), .86 * ink); light *= 1. - .62 * clamp(dip - ink, 0., 1.); } }
      // dust, only a little: it lies on top and throws a shadow
      vec2 g = vec2(am, v) / 58., gi = floor(g), gf = g - gi; float there = hash(gi + 17.); if (there > .945) { vec2 spot = .2 + .6 * vec2(hash(gi + 3.), hash(gi + 5.)); float size = .018 + .034 * hash(gi + 9.), d = length((gf - spot) * vec2(1., 1.2)); light *= 1. - .5 * smoothstep(size * 2., size * .6, length(gf - spot + vec2(-.02, .035))); light = mix(light, vec3(1., .95, .88) * (.45 + 1.3 * beam), smoothstep(size, size * .55, d)); }
      return light; }
    void main() { const float PITCHED = .66, YAW = .40, F = 1750., FAR = 1750.; vec3 ahead = vec3(sin(YAW) * cos(PITCHED), cos(YAW) * cos(PITCHED), -sin(PITCHED)), right = normalize(cross(ahead, vec3(0, 0, 1))), up = cross(right, ahead), eye = vec3(190., -44., 0.) - ahead * FAR;
      float roll = .03; vec2 s = at - vec2(900., 455.); s = mat2(cos(roll), sin(roll), -sin(roll), cos(roll)) * s; vec3 d = ahead * F + right * s.x - up * s.y; vec3 sharp = eye + d / F * (FAR + focus); vec3 sum = vec3(0); float start = hash(at + seed * 91.) * 6.2832, off = hash(at.yx + seed * 57.);
      const int N = 36; for (int i = 0; i < N; i++) { float a = start + float(i) * 2.39996, l = sqrt((float(i) + off) / float(N)) * open; vec3 from = eye + (right * cos(a) + up * sin(a)) * l, way = sharp - from; sum += shade((from - way * (from.z / way.z)).xy); }
      sum /= float(N); sum *= 1. - .42 * smoothstep(620., 1150., length((at - vec2(1050., 470.)) * vec2(.72, 1.))); colour = vec4(screen(sum), 1.); }`);

const COLOURS = Object.fromEntries(Object.entries({ dark: "#b81e04", body_: "#ff5510", pale: "#ffb02e", milk: "#fff6e4" }).map(([k, c]) => [k, linear(c)]));
const PAPER = "#e6eff1", FLOOR = "#ff86b4", INK = "#0b2a23", ORANGE = "#ff5a14", PINK = "#ffb4d0", BUTTER = "#ffd44d", CREAM = "#fff3df", GREY = "#53706a";

// ---- Small tools ----
const { keys } = stage, land = (x) => 1 - (1 - clamp(x)) ** 3.7, part = (t, a, b) => clamp((t - a) / (b - a)), back = (x, over = 1.9) => { x = clamp(x) - 1; return 1 + (over + 1) * x ** 3 + over * x * x; };
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const FACE = "Futura", TEXT = '"Avenir Next"', turned = (a) => ({ U: [Math.cos(a), Math.sin(a), 0], V: [-Math.sin(a), Math.cos(a), 0] });
// A plane turned in space: about its own middle, then leant over to one side, then round in the picture
const leant = (turn, lean, round) => { const c = Math.cos, s = Math.sin, u = [c(turn), s(turn) * c(lean), s(turn) * s(lean)], v = [-s(turn), c(turn) * c(lean), c(turn) * s(lean)], z = ([x, y, w]) => [x * c(round) - y * s(round), x * s(round) + y * c(round), w]; return { U: z(u), V: z(v) }; };

const blank = (() => { const c = sheet(256, 256); c.fillStyle = PINK; c.fillRect(0, 0, 256, 256); return picture(c.canvas); })();
// Draws a record into the film. Only the part of the glass it needs is wiped, drawn and carried over.
function record({ x, y, R, U = [1, 0, 0], V = [0, 1, 0], alpha = 1, z = 0, lens = LONG, onto = g, ...more }) {
  const far = R * (lens < 2500 ? 2.2 : 1.02) + 4, x0 = clamp(Math.floor(x - far), 0, W), y0 = clamp(Math.floor(y - far), 0, H), x1 = clamp(Math.ceil(x + far), 0, W), y1 = clamp(Math.ceil(y + far), 0, H); if (x1 <= x0 || y1 <= y0 || alpha <= 0) return;
  gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, H - y1, x1 - x0, y1 - y0); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
  vinyl({ P: [x - 960, y - 540, lens + z], U, V, R, lens, flow: 0, rings: 0, spin: 0, gone: 0, calm: 0, glow: 0, warm: 5, light: 1, tilt: [0, 0], label: blank, ...COLOURS, ...more }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  onto.save(); onto.resetTransform(); onto.globalAlpha *= alpha; onto.drawImage(glass, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); onto.restore();
}
// Letters land one after another, each from below, a little turned, faint at first, and a hair too high before it is right
function letters(text, x, y, size, at, { step = .05, long = .32, colour = INK, face = FACE, weight = 700, space = -.02, from = .22, t }) {
  stage.says(text, () => { g.save(); g.font = `${weight} ${size}px ${face}`; g.letterSpacing = space * size + "px"; g.fillStyle = colour; g.textAlign = "left"; g.textBaseline = "alphabetic";
    [...text].forEach((c, i) => { const p = (t - at - i * step) / long; if (p <= 0 || c === " ") return; const w = g.measureText(c).width, before = g.measureText(text.slice(0, i + 1)).width - w, e = back(land(p * .92 + .08), 1.1), a = clamp(p * 1.7) ** 1.3;
      g.save(); g.globalAlpha = a; g.translate(x + before + w / 2, y + size * from * (1 - e)); g.rotate((1 - e) * .16); g.fillText(c, -w / 2, 0); g.restore(); }); g.restore(); });
}
const words = (text, x, y, size, { weight = 500, colour = INK, face = TEXT, align = "left", space = -.012 } = {}) => { g.font = `${weight} ${size}px ${face}`; g.letterSpacing = space * size + "px"; g.fillStyle = colour; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(text, x, y); };
// ---- The sleeve: 1000 by 1000 with a round window. Its picture is one road, the long way in: it comes from outside, goes once round and into the window ----
const TOOTH = (() => { const c = sheet(512, 512), d = c.createImageData(512, 512); for (let i = 0; i < 512 * 512; i++) { const v = 118 + 20 * dice(i) + 10 * dice(i >> 1, 3) + 8 * dice((i >> 2) + 512 * (i >> 11), 5); d.data.set([v, v, v, 255], 4 * i); } c.putImageData(d, 0, 0); return c.canvas; })();
const HOLE = 300, SITS = 478, WIDE = 118, edge = new Path2D(); edge.roundRect(-500, -500, 1000, 1000, 9); const card = new Path2D(edge); card.arc(0, 0, HOLE, 0, TAU, true);
// The middle of the road, a point every hundredth part of a turn or less, with the way walked so far
const ROAD = (() => { const list = []; let way = 0; for (let i = 0; i <= 420; i++) { const f = i / 300, a = TAU * (.375 + f), r = 374 + 356 * Math.exp(-f * 5) - 190 * clamp((f - .74) / .62) ** 1.6, x = r * Math.cos(a), y = r * Math.sin(a), l = list.at(-1); if (l) way += Math.hypot(x - l.x, y - l.y); list.push({ x, y, way }); } return list; })();
const walked = (way) => { let a = 0, b = ROAD.length - 1; way = clamp(way, 0, ROAD[b].way - .01); while (b - a > 1) { const m = (a + b) >> 1; if (ROAD[m].way <= way) a = m; else b = m; } const p = ROAD[a], q = ROAD[b], f = (way - p.way) / (q.way - p.way); return { x: mix(p.x, q.x, f), y: mix(p.y, q.y, f), a: Math.atan2(q.y - p.y, q.x - p.x) }; };
const PAINT = `700 100px ${FACE}`, TOP = ROAD[Math.round(.385 * 300)].way;
// Words painted on the road. Each letter comes round it, out of the window, one after another, slows down and stands; when the page goes on they all drive back in
function painted(text, t, at, off) { g.font = PAINT; g.letterSpacing = "0px"; const all = g.measureText(text).width; stage.says(text, () => { g.textAlign = "center"; g.textBaseline = "alphabetic";
  [...text].forEach((c, i) => { if (c === " ") return; const w = g.measureText(c).width, before = g.measureText(text.slice(0, i + 1)).width - w, e = land(part(t, at + i * .030, at + i * .030 + .80)), out = part(t, off + (text.length - i) * .010, off + .52 + (text.length - i) * .010); if (e <= 0) return; const p = walked(TOP - all / 2 + before + w / 2 + 2150 * (1 - e) + 2300 * out ** 2.1), room = text[i + 1] === " " ? 34 : 4;
    g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = INK; g.fillRect(-w / 2 - 5, -WIDE / 2 + 6, w + 6 + room, WIDE - 12); g.globalAlpha = mix(.14, 1, soft((e - .62) / .34)) * (1 - .92 * soft(out / .55)); g.fillStyle = CREAM; g.fillText(c, 0, 33); g.restore(); }); }); }
function sleeve({ x, y, s, U, V, t = 0, shade = 1, tilt = [0, 0], calm = 0, word, over }) {
  const k = s / 1000, put = () => g.setTransform(U[0] * k, U[1] * k, V[0] * k, V[1] * k, x, y); g.save();
  // what it throws on the table: a wide soft one and a narrow dark one
  for (const [blur, down, dark] of [[.16, .075, .24], [.03, .014, .24]]) { g.save(); g.shadowColor = `rgba(11,42,35,${dark * shade})`; g.shadowBlur = blur * s; g.shadowOffsetX = down * s * .35; g.shadowOffsetY = down * s; put(); g.fillStyle = PINK; g.fill(edge); g.restore(); }
  put(); g.fillStyle = "#5e140c"; g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.fill(); record({ x, y, R: SITS * k, U, V, flow: t, tilt, calm }); put(); over?.();
  // the card itself, its shadow falling on the record in the window
  g.save(); g.shadowColor = "rgba(30,8,0,.62)"; g.shadowBlur = .034 * s; g.shadowOffsetX = .009 * s; g.shadowOffsetY = .018 * s; g.fillStyle = PINK; g.fill(card, "evenodd"); g.restore();
  g.save(); g.clip(card, "evenodd");
  const line = () => { g.beginPath(); ROAD.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p.x, p.y)); g.stroke(); }; g.strokeStyle = INK; g.lineWidth = WIDE; line(); g.strokeStyle = CREAM; g.globalAlpha = mix(.12, 1, soft(part(t, .30, .95))); g.lineWidth = 6.5; g.setLineDash([54, 40]); g.lineDashOffset = -26 * t; line(); g.setLineDash([]); g.globalAlpha = 1; if (word) painted(...word);
  words("The Long", 470, -426, 40, { weight: 700, face: FACE, align: "right", space: -.01 }); words("Way In", 470, -384, 40, { weight: 700, face: FACE, align: "right", space: -.01 }); words("Pell &", -448, 432, 34, { weight: 600 }); words("Daughter", -448, 468, 34, { weight: 600 });
  // light over the card, corners rubbed pale, the tooth of the paper
  const w = g.createLinearGradient(-500, -500, 500, 500); w.addColorStop(0, "rgba(255,255,255,.20)"); w.addColorStop(.45, "rgba(255,255,255,0)"); w.addColorStop(1, "rgba(40,10,30,.15)"); g.fillStyle = w; g.fillRect(-500, -500, 1000, 1000);
  for (const [a, b] of [[-500, -500], [500, -500], [-500, 500], [500, 500]]) { const w = g.createRadialGradient(a, b, 2, a, b, 40); w.addColorStop(0, "rgba(255,250,240,.85)"); w.addColorStop(.35, "rgba(255,250,240,.26)"); w.addColorStop(1, "rgba(255,250,240,0)"); g.fillStyle = w; g.fillRect(a - 40, b - 40, 80, 80); }
  g.strokeStyle = "rgba(255,250,240,.5)"; g.lineWidth = 3; g.stroke(edge); g.globalCompositeOperation = "overlay"; g.globalAlpha = .5; g.drawImage(TOOTH, -500, -500, 1000, 1000); g.restore();
  // the cut edge of the window: grey board, lit where it faces the lamp
  g.lineWidth = 5; g.beginPath(); g.arc(0, 0, HOLE + .5, 0, TAU); const c = g.createLinearGradient(-200, -300, 200, 300); c.addColorStop(0, "#9c7f77"); c.addColorStop(.5, "#e6d6c8"); c.addColorStop(1, "#fffaf0"); g.strokeStyle = c; g.stroke();
  // the sticker
  const stick = part(t, STUCK - .12, STUCK), lift = 1 - stick ** 2; if (stick > 0) { g.globalAlpha = Math.min(1, stick * 2.5); g.translate(382, 382 - 40 * lift); g.rotate(-.16 - .3 * lift); g.scale(1 + .5 * lift, 1 + .5 * lift); g.shadowColor = "rgba(11,42,35,.35)"; g.shadowBlur = (.008 + .05 * lift) * s; g.shadowOffsetY = (.004 + .05 * lift) * s; g.fillStyle = BUTTER; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.fill(); g.shadowColor = "transparent"; words("pressed at", 0, -24, 36, { weight: 700, align: "center" }); words("300", 0, 50, 88, { weight: 700, face: FACE, align: "center" }); } g.restore();
}

// ---- When ----
const STUCK = 1.2, LAID = [2.32, 2.95], PLUS = 3.72, PAY = 4.86, WIPE = 4.98, FIRST = 5.38, BACK = 6.1, FULL = 9.72, PRESS = 10.02, NEEDLE = 10.8, ONE = 11.1, BEAT = .6, OUT = ONE + BEAT, GO = ONE + 3 * BEAT, DIVE = ONE + 5 * BEAT, HOME = ONE + 6 * BEAT;
const counted = (t) => { const u = clamp((t - BACK - .1) / 3.1); return 1 + 295 * u ** 2.5 / (u ** 2.5 + 1.1 * (1 - u) ** 1.7); };
// When each ring lands: slow, faster, and the last four one by one
const LANDS = Array.from({ length: 300 }, (_, i) => { if (!i) return FIRST + .3; if (i > 295) return FULL - [.42, .30, .17, 0][i - 296]; let a = BACK, b = BACK + 3.2; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (counted(m) < i + 1) a = m; else b = m; } return a; });
const landed = (t) => { let n = 0; while (n < 300 && LANDS[n] <= t) n++; return n; }, RING = (i) => .388 + (i + .5 + 3 * Math.floor(i / 50)) * (.956 - .388) / 300;

// ---- The label: a number while people come, and print once it is pressed ----
const lab = sheet(1024, 1024); let shown = "", labelled = blank;
function label(t) { const n = landed(t), p = part(t, PRESS, PRESS + .22), come = soft(part(t, WIPE + .10, WIPE + .28)), key = p > 0 ? "p" + p.toFixed(3) : "n" + n + "/" + come.toFixed(2); if (key === shown) return labelled; if (labelled !== blank) gl.deleteTexture(labelled); shown = key; const c = lab;
  const centred = (text, y, size, face = FACE, weight = 700, space = -.02) => { c.font = `${weight} ${size}px ${face}`; c.letterSpacing = space * size + "px"; c.textAlign = "center"; c.fillText(text, 512, y); };
  c.fillStyle = PINK; c.fillRect(0, 0, 1024, 1024); c.fillStyle = INK; if (p < 1) { c.globalAlpha = come; centred(String(n).padStart(3, "0"), 440, 350); centred(n === 1 ? "wants it" : "want it", 700, 118, TEXT, 600); c.globalAlpha = 1; }
  if (p > 0) { c.save(); c.beginPath(); c.moveTo(512, 512); c.arc(512, 512, 800, -TAU / 4, -TAU / 4 + TAU * p); c.closePath(); c.clip(); c.fillStyle = BUTTER; c.fillRect(0, 0, 1024, 1024); c.fillStyle = PINK; c.fillRect(0, 512, 1024, 512); c.fillStyle = INK; centred("The Long", 236, 142); centred("Way In", 384, 142); centred("Pell & Daughter", 690, 66, TEXT, 600); centred("side one", 790, 52, TEXT, 600); centred("300 made", 866, 52, TEXT, 600); c.restore(); }
  return labelled = picture(lab.canvas); }

// ---- 1. One sleeve ----
const REST = { x: 1010, y: 540, s: 960, a: -.035 }, STANDS = { x: 372, y: 0, s: 900 }, camera = (t) => { const e = soft(part(t, 3.0, 4.9)); return { x: 960, y: 540, z: mix(.93, 1.05, e) }; };
const SLIP = { x: -838, y: -400, w: 760, h: 800 }, BUTTON = SITS / 1000 * STANDS.s * .3316;
function table() { g.fillStyle = PAPER; g.fillRect(0, 0, W, H); const v = g.createRadialGradient(960, 460, 200, 960, 540, 1250); v.addColorStop(0, "rgba(255,255,255,.55)"); v.addColorStop(1, "rgba(120,165,170,.18)"); g.fillStyle = v; g.fillRect(0, 0, W, H); }
function shop(t) {
  table(); const [A, B] = LAID, go = soft(part(t, A + .1, B + .02)), come = keys(t, [[0, 0], [1.02, 1, "cubic-bezier(.30,.21,.16,1)"]]), c = camera(t), breath = Math.sin(t * 1.5) * .010, zoom = Math.exp(mix(Math.log(2.75), 0, come));
  const x = mix(mix(1130, REST.x, come), c.x + STANDS.x * c.z, go), y = mix(mix(250, REST.y, come), c.y + STANDS.y * c.z, go), s = mix(REST.s * zoom, STANDS.s * c.z, go), a = mix(mix(-.62, REST.a, come) + breath, 0, go);
  letters("Enough", 96, 140, 58, .62, { t: t > A ? -1 : t, step: .035, colour: "#cc3c06" }); if (t > A && t < A + .3) { g.globalAlpha = 1 - part(t, A, A + .2); words("Enough", 96, 140, 58, { weight: 700, face: FACE, colour: "#cc3c06", space: -.02 }); g.globalAlpha = 1; }
  if (t > B - .3) till(t, c);
  sleeve({ x, y, s, ...turned(a), t, tilt: [Math.sin(t * .9) * .3 - .2 + .3 * (1 - come), Math.cos(t * .7) * .16 + .15 * (1 - come)], shade: mix(1, .85, go), calm: .92 * soft(part(t, -.1, .06)) * (1 - soft(part(t, .6, 1.1))), word: t < B + .3 ? ["Not pressed yet.", t, .56, A + .10] : null, over: () => order(t) });
  if (t > 2.9) cursor(t, c);
}

// ---- 2. The till ----
// Figures that change roll over one by one, the last one first
function roll(from, to, x, y, size, p, how = {}) { const o = { weight: 600, face: TEXT, ...how }; g.save(); g.font = `${o.weight} ${size}px ${o.face}`; g.letterSpacing = -.012 * size + "px"; g.fillStyle = o.colour ?? INK; g.textBaseline = "alphabetic"; const wide = (s) => g.measureText(s).width, all = wide(to), was = wide(from); let u = x - (o.align === "right" ? mix(was, all, soft(p)) : o.align === "center" ? mix(was, all, soft(p)) / 2 : 0); g.textAlign = "left";
  [...to].forEach((c, i) => { const w = wide(to.slice(0, i + 1)) - wide(to.slice(0, i)), b = from[i] ?? "", q = b === c ? 1 : land(part(p, .12 * (to.length - i) / to.length * 3, .62 + .12 * (to.length - i) / to.length * 3)); if (q >= 1) g.fillText(c, u, y); else { g.save(); g.beginPath(); g.rect(u - 3, y - size * .92, w + 6, size * 1.16); g.clip(); g.fillText(b, u, y - size * 1.1 * q); g.fillText(c, u, y + size * 1.1 * (1 - q)); g.restore(); } u += w; }); g.restore(); }
// The order slip is the paper bag of the record, pulled out of the sleeve; the button is the label of the record itself
const PLUSAT = [-338, 61];
function till(t, c) {
  const out = land(part(t, LAID[1] - .22, LAID[1] + .42)), L = SLIP.x + 66, E = -190, on = part(t, PLUS + .04, PLUS + .42); g.save(); g.translate(c.x, c.y); g.scale(c.z, c.z); g.translate(720 * (1 - out), 0);
  g.beginPath(); g.moveTo(SLIP.x, SLIP.y); g.lineTo(SLIP.x + SLIP.w, SLIP.y); g.lineTo(SLIP.x + SLIP.w, -SLIP.y); g.lineTo(SLIP.x, -SLIP.y); g.lineTo(SLIP.x, 58); g.arc(SLIP.x, 0, 46, TAU / 4, -TAU / 4, true); g.closePath(); g.save(); g.shadowColor = "rgba(11,42,35,.20)"; g.shadowBlur = 60; g.shadowOffsetY = 26; g.fillStyle = "#fdfefd"; g.fill(); g.restore();
  const say = (text, draw) => stage.says(text, draw), rule = (y) => { g.fillStyle = "#cbd9d9"; g.fillRect(L, y, E - L, 2); };
  say("Enough", () => words("Enough", L, -308, 46, { weight: 700, face: FACE, colour: "#cc3c06" })); say("The Long Way In", () => words("The Long Way In", L - 2, -212, 68, { weight: 700, face: FACE, space: -.025 })); say("Pell & Daughter, 12 inch", () => words("Pell & Daughter, 12 inch", L, -152, 38, { colour: GREY })); rule(-88);
  say("One record €24.00", () => { words("One record", L, -8, 38, {}); words("€24.00", E, -8, 38, { align: "right", weight: 600 }); });
  say("Your name in it €3.00", () => { const q = land(on); g.save(); g.beginPath(); g.rect(L - 5, 32, 430, 54); g.clip(); words("Your name in it", L, 74 - 52 * q, 38, {}); words("“Ines” in it", L, 74 + 52 * (1 - q), 38, { weight: 600 }); g.restore(); });
  words("€3.00", E, 74, 38, { align: "right", weight: 600, colour: on > .5 ? INK : GREY }); const [px, py] = PLUSAT, hit = part(t, PLUS, PLUS + .03) * (1 - part(t, PLUS + .2, PLUS + .34)), done = part(t, PLUS + .16, PLUS + .4), f = land(done);
  g.fillStyle = hit > 0 ? INK : done > 0 ? ORANGE : "#dfe9e9"; g.beginPath(); g.arc(px, py, 23 * (1 - .1 * hit) * (done > 0 && done < 1 ? 1 + .14 * Math.sin(done * Math.PI) : 1), 0, TAU); g.fill(); g.strokeStyle = hit > 0 ? "#fff" : INK; g.lineWidth = 4; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  if (done > 0) { const m = Math.min(1, f * 2.6), h = clamp((f - .385) / .615); g.moveTo(px - 9, py + 1); g.lineTo(px + mix(-9, -3, m), py + mix(1, 7.5, m)); if (h > 0) g.lineTo(px + mix(-3, 9.5, h), py + mix(7.5, -7, h)); } else { g.moveTo(px - 9, py); g.lineTo(px + 9, py); g.moveTo(px, py - 9); g.lineTo(px, py + 9); } g.stroke(); rule(126);
  say("Total €24.00", () => { words("Total", L, 204, 38, { weight: 700 }); roll("€24.00", "€27.00", E, 204, 38, on, { align: "right", weight: 700 }); });
  say("Charged when 300 have ordered.", () => words("Charged when 300 have ordered.", L, 322, 36, { colour: GREY })); g.restore();
}
// What stands on the label while it is a button; in the measure of the sleeve
function order(t) { const p = land(part(t, LAID[1] - .05, LAID[1] + .3)), down = part(t, PAY, PAY + .06) * (1 - part(t, PAY + .1, PAY + .2)); if (p <= 0 || t > WIPE + .12) return; g.save(); const m = 1 - .03 * down; g.scale(m, m); g.beginPath(); g.arc(0, 0, SITS * .3316, 0, TAU); if (down) { g.fillStyle = `rgba(120,20,60,${.16 * down})`; g.fill(); } g.globalAlpha = p * (1 - part(t, PAY + .05, PAY + .17));
  stage.says("Order €24.00", () => { words("Order", 0, -38 + 12 * (1 - p), 62, { weight: 700, face: FACE, align: "center", space: -.02 }); roll("€24.00", "€27.00", 0, 74 + 12 * (1 - p), 48, part(t, PLUS + .04, PLUS + .42), { align: "center", weight: 700 }); }); g.restore(); }
// The pointer: comes in on a curve, slows, leans into its turns
function cursor(t, c) { const spot = (x, y) => [c.x + x * c.z, c.y + y * c.z], a = [420, 1190], b = spot(PLUSAT[0] + 4, PLUSAT[1] + 6), d = spot(STANDS.x + BUTTON * .62, STANDS.y + BUTTON * .50), one = land(part(t, 2.95, 3.66)), two = soft(part(t, 4.12, 4.52)) ; if (t > PAY + .2) return;
  let x = mix(a[0], b[0], one), y = mix(a[1], b[1], one) + 90 * Math.sin(Math.PI * one) * .6; x = mix(x, d[0], two); y = mix(y, d[1], two) + 24 * Math.sin(Math.PI * two); const down = part(t, PLUS - .03, PLUS + .02) * (1 - part(t, PLUS + .1, PLUS + .24)) + part(t, PAY - .03, PAY + .02), k = 1.9 * (1 - .09 * clamp(down));
  g.save(); g.globalAlpha = 1 - part(t, PAY + .07, PAY + .17); g.translate(x, y); g.rotate(.05 * Math.sin(Math.PI * one) - .06 * Math.sin(Math.PI * two)); g.scale(k, k); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 25.5); g.lineTo(6.6, 19.6); g.lineTo(10.7, 29); g.lineTo(15.4, 27); g.lineTo(11.3, 17.8); g.lineTo(19.6, 17.2); g.closePath(); g.lineJoin = "round";
  g.shadowColor = "rgba(11,42,35,.45)"; g.shadowBlur = 14; g.shadowOffsetY = 9; g.shadowOffsetX = 3; g.strokeStyle = "#fff"; g.lineWidth = 4.4; g.stroke(); g.shadowColor = "transparent"; g.fillStyle = INK; g.fill(); g.restore(); }
// The answer to the press is the wipe: three rings grow out from under the label, faster and faster, and the label itself goes to the middle
const button = (t) => { const c = camera(Math.min(t, WIPE)), e = soft(part(t, WIPE + .02, WIPE + .46)); return { x: mix(c.x + STANDS.x * c.z, 960, e), y: mix(c.y + STANDS.y * c.z, 540, e), R: mix(SITS / 1000 * STANDS.s * c.z, 1010, e) }; };
function answer(t) { const { x, y, R } = button(t); if (t < WIPE) return; for (const [colour, late] of [["#ffe0cb", 0], ["#ffa071", .035], [ORANGE, .07]]) { const p = part(t, WIPE + late, WIPE + late + .33); if (p <= 0) continue; g.fillStyle = colour; g.beginPath(); g.arc(x, y, mix(R * .33, 1700, p ** 2.1), 0, TAU); g.fill(); } record({ x, y, R, gone: 1, label: label(t) }); }

// ---- 3. Three hundred ----
function stand(t) { const lean = keys(t, [[BACK - .05, 0], [BACK + 1.0, 1.02, "cubic-bezier(.5,0,.3,1)"], [BACK + 1.7, .98, "linear"], [FULL - .55, 0, "cubic-bezier(.45,0,.12,1)"], [OUT, 0]]), R = keys(t, [[BACK - .05, 1010], [BACK + 1.0, 690, "cubic-bezier(.45,.05,.3,1)"], [BACK + 1.7, 630, "linear"], [FULL - .55, 478, "cubic-bezier(.45,0,.12,1)"], [OUT - .02, 488]]);
  const round = keys(t, [[BACK, 0], [BACK + 1, -.17, "ease-in-out"], [FULL - .55, 0, "cubic-bezier(.45,0,.12,1)"]]), squash = Math.sin(Math.PI * part(t, PRESS - .03, PRESS + .13)) * .022, y = 540 - 40 * lean; return { x: 960, y, R: R * (1 - squash), lens: 1700, ...leant(0, -lean, round) }; }
const spun = (t) => { const a = Math.max(0, t - PRESS - .05), full = 200 * TAU / 360, up = .7; return a < up ? full * a * a / (2 * up) : full * (a - up / 2); };
function crowd(t, ground) {
  const dusk = soft(part(t, BACK - .1, BACK + .85)); g.fillStyle = ORANGE; g.fillRect(0, 0, W, H);
  if (dusk > 0) { const r = 1900 * dusk, v = g.createRadialGradient(960, 540, 0, 960, 540, r); v.addColorStop(0, "#0b2a23"); v.addColorStop(clamp(1 - 420 / r), "#0b2a23"); v.addColorStop(1, dusk < 1 ? "rgba(11,42,35,0)" : "#0b2a23"); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const w = g.createRadialGradient(960, 560, 100, 960, 540, 1100); w.addColorStop(0, `rgba(38,110,86,${.5 * dusk})`); w.addColorStop(1, `rgba(3,14,12,${.6 * dusk ** 4})`); g.fillStyle = w; g.fillRect(0, 0, W, H); }
  if (ground) return; const s = { ...stand(t), ...(t < BACK - .06 ? button(t) : {}) }, n = landed(t), fresh = Math.exp(-Math.max(0, t - FULL) * 3), warm = Math.max(3, (n - landed(t - .5)) * .5);
  record({ ...s, warm, flow: Math.min(t, FULL), rings: n, spin: spun(t), gone: 1 - soft(part(t, BACK - .1, BACK + .6)), glow: .62 * fresh * soft(part(t, BACK, BACK + .6)), calm: .45 * soft(part(t, FIRST + .3, BACK + .1)) * (1 - soft(part(t, BACK + .9, BACK + 2.6))), label: label(t < FULL ? Math.floor(t * 30 + .01) / 30 : t) });
  // All the others are there from the start: a record of nothing but light, hanging over the real one. Ring after ring leaves it, comes down, is right when it lands
  const list = [], there = soft(part(t, BACK + .05, BACK + .75)); for (let i = 0; i < 300; i++) {
    if (!i) { if (t < FIRST + .06 || t > BACK + 1.1) continue; const q = land(part(t, FIRST + .06, FIRST + .36)), thin = soft(part(t, BACK, BACK + 1)); list.push(RING(0) * (1 + .04 * (1 - q)), 0, mix(15, 1.4, thin) * (1 + .5 * Math.sin(Math.PI * part(t, FIRST + .2, FIRST + .5))), 1 - soft(part(t, BACK + .8, BACK + 1.1)), 0, 0, q, .0052 * (1 - thin) + .0012); continue; }
    const wait = LANDS[i] - t; if (wait < -.3 || !there) continue; const up = wait > 0 ? 1 - Math.exp(-((wait / .62) ** 1.7)) : 0; list.push(RING(i) * (1 + .16 * up), .50 * up, 1.5, there * mix(.13, .20, up) * (1 - .84 * Math.sin(Math.PI * up ** .8)) * (1 + Math.min(0, wait) / .3), i, 0, 1, .0010); }
  if (list.length) { gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(loop); gl.bindBuffer(gl.ARRAY_BUFFER, many); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
    hoop({ P: [s.x - 960, s.y - 540, s.lens], U: s.U, V: s.V, R: s.R, lens: s.lens, halo: 7, glow: 1, pink: linear(PINK), ...COLOURS }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 602, list.length / 8); gl.bindVertexArray(null); gl.disable(gl.BLEND); g.drawImage(glass, 0, 0); }
  if (t > PRESS) arm(t);
}
// The arm: swings in from the right, waits a moment above the edge, and is let down
function arm(t) { const s = stand(t), swing = keys(t, [[PRESS + .08, .62], [NEEDLE - .16, 0, "cubic-bezier(.3,0,.15,1)"], [OUT - .10, 0], [OUT + .2, .7, "ease-in"]]), high = 1 - soft(part(t, NEEDLE - .2, NEEDLE)), P = [2010, -70], tip = [960 + s.R * .925 * Math.cos(-.36), 540 + s.R * .925 * Math.sin(-.36)], long = Math.hypot(tip[0] - P[0], tip[1] - P[1]) / 1.45, way = Math.atan2(tip[1] - P[1], tip[0] - P[0]) + swing;
  const draw = (shadow) => { g.save(); g.translate(P[0], P[1]); g.rotate(way); const K = 1.45; g.scale(K, K); const bar = (x0, x1, w, stops) => { const c = g.createLinearGradient(0, -w / 2, 0, w / 2); stops.forEach(([p, k]) => c.addColorStop(p, k)); g.fillStyle = shadow ?? c; g.beginPath(); g.roundRect(x0, -w / 2, x1 - x0, w, 3); g.fill(); }, STEEL = [[0, "#33443f"], [.16, "#8fa39d"], [.32, "#ffffff"], [.42, "#dfe9e6"], [.62, "#6d817b"], [.8, "#24332f"], [.93, "#5b7069"], [1, "#16211e"]];
    bar(0, long - 128, 19, STEEL); bar(long - 150, long - 112, 27, STEEL); g.translate(long - 112, 0); g.rotate(-.26);
    // the shell that holds the needle, with a lip for a finger
    g.beginPath(); g.moveTo(0, -17); g.lineTo(34, -27); g.lineTo(118, -25); g.quadraticCurveTo(128, -24, 128, -14); g.lineTo(128, 14); g.quadraticCurveTo(128, 24, 118, 25); g.lineTo(34, 27); g.lineTo(0, 17); g.closePath(); const c = g.createLinearGradient(0, -27, 0, 27); c.addColorStop(0, "#fffdf6"); c.addColorStop(.5, "#ffeccb"); c.addColorStop(1, "#c9a884"); g.fillStyle = shadow ?? c; g.fill();
    if (!shadow) { g.fillStyle = "rgba(11,42,35,.8)"; for (const x of [58, 96]) { g.beginPath(); g.roundRect(x - 9, -12, 18, 5, 2.5); g.roundRect(x - 9, 7, 18, 5, 2.5); g.fill(); } g.fillStyle = ORANGE; g.fillRect(118, -24, 5, 48); }
    g.beginPath(); g.moveTo(70, -25); g.quadraticCurveTo(84, -58, 122, -66); g.lineTo(126, -58); g.quadraticCurveTo(100, -48, 92, -25); g.closePath(); g.fillStyle = shadow ?? "#e8efec"; g.fill(); g.restore(); };
  g.save(); g.filter = `blur(${5 + 12 * high}px)`; g.translate(10 + 46 * high, 16 + 60 * high); g.globalAlpha = .6 * (1 - .75 * high); draw("rgba(8,10,6,.9)"); g.restore(); g.save(); g.translate(0, -10 * high); draw(); g.restore(); }

// ---- 4. Pressed ----
// 25 by 12 is 300. The one that plays draws back into its row and the others come out from under it; then they leave, each in a direction of its own, and the one that
// stays is the full stop
const CELL = 73, DEEP = 82, COPIES = (() => { const list = []; for (let r = 0; r < 12; r++) for (let c = 0; c < 25; c++) if (c !== 12 || r !== 5) list.push({ x: (c - 12) * CELL + (r % 2 ? 18 : -18), y: (r - 5.5) * DEEP, i: r * 25 + c }); list.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)).forEach((o, k) => { o.way = -Math.PI + (k + .5) * TAU / 299; o.far = Math.hypot(o.x, o.y) / 1000; }); return list.sort((a, b) => b.far - a.far); })();
const SIZE = 400, WORD = (() => { g.font = `700 ${SIZE}px ${FACE}`; g.letterSpacing = -.02 * SIZE + "px"; const w = g.measureText("Pressed").width, R = 62; return { x: 944 - (w + 24 + 2 * R) / 2, y: 662, R, dot: [944 + (w + 24) / 2, 662 - R + 4] }; })();
const small = Array.from({ length: 5 }, () => [480, 240, 120].map((n) => sheet(n, n)));
function wall(t) { const p = land(part(t, OUT - .04, OUT + .62)), rings = [[FLOOR, -.10], [ORANGE, -.05], [FLOOR, 0]], turn = spun(t), print = label(PRESS + 1);
  if (t < OUT + .4) { crowd(t, true); for (const [c, late] of rings) { const q = part(t, OUT + late, OUT + late + .36); if (q > 0) { g.fillStyle = c; g.beginPath(); g.arc(960, 540, mix(440, 1180, q ** 1.7), 0, TAU); g.fill(); } } } else { g.fillStyle = FLOOR; g.fillRect(0, 0, W, H); }
  const r = 35, stays = soft(part(t, GO - .05, GO + .5)), dive = part(t, DIVE - .02, HOME + .04), left = part(t, GO + .06, GO + .30);
  if (left > 0) { g.globalAlpha = left; g.font = `700 ${SIZE}px ${FACE}`; stage.says("Pressed.", () => words("Pressed", WORD.x, WORD.y, SIZE, { weight: 700, face: FACE, space: -.02 })); g.globalAlpha = 1; }
  if (p > 0 && t < GO + .6) { small.forEach(([c, half, fine], k) => { for (const x of [c, half, fine]) x.clearRect(0, 0, 480, 480); record({ x: 240, y: 240, R: 200, flow: FULL + 5.3 * k, rings: 300, spin: turn, label: print, calm: .75 * soft(part(t, GO - .2, GO)), onto: c }); half.drawImage(c.canvas, 0, 0, 240, 240); fine.drawImage(half.canvas, 0, 0, 120, 120); });      // halved twice: a small picture of fine lines, without specks
    for (const o of COPIES) { const at = OUT + .06 + .50 * o.far, q = land(part(t, at, at + .34)), away = GO - .06 + .07 * dice(o.i, 5) + .10 * (1 - o.far), gone = part(t, away, away + .40); if (q <= 0 || gone >= 1) continue; const f = 1900 * gone ** 1.35, k = r / 100 * (.15 + .85 * back(part(t, at, at + .34), 1.3)) * (1 + .3 * gone), hop = 1 - Math.min(1, CELL / Math.hypot(o.x, o.y)) * (1 - q), x = 960 + o.x * hop + Math.cos(o.way) * f, y = 540 + o.y * hop + Math.sin(o.way) * f; if (x < -90 || x > W + 90 || y < -90 || y > H + 90) continue;
      g.fillStyle = `rgba(120,20,40,${.18 - .12 * Math.min(1, 8 * gone)})`; g.beginPath(); g.arc(x + 2 + 8 * gone, y + 6 + 22 * gone, 100 * k, 0, TAU); g.fill(); g.drawImage(small[o.i % 5][2].canvas, x - 120 * k, y - 120 * k, 240 * k, 240 * k); } }
  // the one that is carried through: from the turntable to its row, to the end of the word, and up to the eye
  const e = Math.exp(mix(Math.log(488), Math.log(r), soft(part(t, OUT - .06, OUT + .46)) )), R = Math.exp(mix(Math.log(mix(e, WORD.R, stays)), Math.log(16000), dive ** 1.7)), q = soft(dive * 1.5), aim = [mix(mix(960 + 18 * soft(part(t, OUT, OUT + .5)), WORD.dot[0], stays), 980, q), mix(mix(mix(540, 540 - DEEP / 2, soft(part(t, OUT, OUT + .5))), WORD.dot[1], stays), 500, q)], off = [.10 * soft(dive * 3), .402 * soft(dive * 3)];
  g.fillStyle = "rgba(120,20,40,.24)"; if (R < 900) { g.beginPath(); g.arc(aim[0] + off[0] * R + 3, aim[1] + off[1] * R + 8, R, 0, TAU); g.fill(); } if (R <= 100 && t < GO + .5) g.drawImage(small[0][1].canvas, aim[0] - 1.2 * R, aim[1] - 1.2 * R, 2.4 * R, 2.4 * R); else record({ x: aim[0] + off[0] * R, y: aim[1] + off[1] * R, R, flow: FULL, rings: 300, spin: turn, label: print, calm: .4 * soft(part(t, OUT - .05, OUT + .1)) * (1 - part(t, OUT + .4, OUT + .7)) });
  if (t < OUT + .2) arm(t);
  const near_ = soft(part(t, HOME - .075, HOME)); if (near_ > 0) { g.globalAlpha = near_; wax(t); g.globalAlpha = 1; } }

// ---- 5. Near again ----
const NAMES = ["Ines", "Tomasz", "Abeni", "Joon", "Marguerite"];
const signed = (() => { const c = sheet(2816, 128); c.fillStyle = "#fff"; c.textBaseline = "alphabetic"; let x = 6; NAMES.forEach((n, i) => { c.font = '500 84px "Avenir Next"'; c.letterSpacing = "2px"; const text = String(i + 1).padStart(3, "0") + " " + n; c.fillText(text, x, 96); x += c.measureText(text).width + 74; }); return picture(c.canvas); })();
function wax(t) { const u = Math.max(0, t - HOME + .16), turn = 1500 * Math.exp(-u * 2.6) + 150 - 34 * u; gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); near({ turn, focus: 330 * (1 - land(part(t, HOME + .1, HOME + 1.5))), open: 30, seed: (t * 7.31) % 1, names: signed, ...COLOURS }); gl.drawArrays(gl.TRIANGLES, 0, 3); g.drawImage(glass, 0, 0);
  letters("Enough", 108, 862, 250, HOME + .12, { t, step: .06, long: .36, colour: CREAM }); const p = land(part(t, HOME + .74, HOME + 1.1)); if (p > 0) { g.save(); g.globalAlpha = p; stage.says("Records, pressed when enough people want them.", () => words("Records, pressed when enough people want them.", 122, 992 + 14 * (1 - p), 46, { weight: 600, colour: CREAM })); g.restore(); } }

stage.draw((t) => {
  g.resetTransform(); g.globalAlpha = 1; g.filter = "none"; g.clearRect(0, 0, W, H);
  if (t < WIPE + .42) { shop(t); answer(t); } else if (t < OUT - .1) crowd(t); else if (t < HOME) wall(t); else wax(t);
  gl.finish(); if (gl.isContextLost()) throw new Error("lost the graphics card"); const seen = g.getImageData(960, 540, 1, 1).data; if (seen[0] + seen[1] + seen[2] < 12) throw new Error("a black frame at " + t);
});
