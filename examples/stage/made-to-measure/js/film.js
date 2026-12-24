const W = 1920, H = 1080, PAD = 96, BW = W + 2 * PAD, BH = H + 2 * PAD, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (p) => p * p * (3 - 2 * p), heavy = (p) => p * p * p * (p * (6 * p - 15) + 10), out = (p) => 1 - (1 - p) ** 3;
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const hex = (s) => [1, 3, 5].map((i) => (parseInt(s.slice(i, i + 2), 16) / 255) ** 2.2);

// ---- What it says. ----
const PETROL = hex("#0c4a59"), MUSTARD = hex("#cc8a10"), GREY = hex("#7c8385"), WHITE = hex("#f1efe6"), INK = hex("#14333c"), RED = hex("#c8321f"), STEEL = [.62, .64, .66], BLACK = hex("#23282a");
const PRINT = "Futura", HAND = "Bradley Hand", SCRIPT = "Snell Roundhand";
const ROWS = [["Pike", "10:15", "11:45", "no", "0", "x"], ["Perch", "10:30", "12:00", "yes", "1", "x"], ["Eel", "10:40", "12:10", "no", "2", ""], ["Tench", "11:05", "12:35", "no", "0", "x"], ["The swan", "11:20", "", "yes", "the dog", ""]];

// ---- The graphics card. ----
const film = document.getElementById("film"), gl = film.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
for (const e of ["EXT_color_buffer_float", "OES_texture_float_linear", "EXT_float_blend"]) if (!gl.getExtension(e)) throw new Error("needs " + e);
const shader = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
const program = (vert, frag) => { const p = gl.createProgram(); gl.attachShader(p, shader(gl.VERTEX_SHADER, vert)); gl.attachShader(p, shader(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return { p, at: (n) => at[n] ??= gl.getUniformLocation(p, n) }; };
const FLAT = `#version 300 es
  void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`;
const pass = (frag) => program(FLAT, HEAD + frag);
const texture = (w, h, inner, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, inner, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, filter); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
const target = (w, h, inners, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const t = inners.map((n, i) => { const x = texture(w, h, n); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0); return x; }); gl.drawBuffers(inners.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); if (depth) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return { f, t, w, h }; };
const set = (prog, values) => { gl.useProgram(prog.p); let unit = 0; for (const [n, v] of Object.entries(values)) { const at = prog.at(n); if (!at) { if (v instanceof WebGLTexture) unit++; continue; } if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at, unit++); } else if (typeof v === "number") gl.uniform1f(at, v); else if (v.many) gl[`uniform${v.many}fv`](at, v.of); else gl[`uniform${v.length}fv`](at, v); } };
const into = (to) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? W, to?.h ?? H); };
const full = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

// ---- Pass one: what things are. A colour, how much they shine (2 is metal), and a height. ----
const MANY = 18;
const CLOTH = pass(`
  const int MANY = ${MANY}; uniform float count; uniform vec4 box[MANY], how[MANY], sort[MANY]; uniform vec3 dye[MANY], thread[MANY]; uniform vec4 slit[2]; uniform sampler2D ink;
  layout(location = 0) out vec4 stuff; layout(location = 1) out float high;
  struct Stuff { vec3 c; float h, g; };
  float far;        // how many units one pixel covers: what is finer than that is left out
  float fine(float w) { return 1. - smoothstep(w * .22, w * .6, far); }

  // Two over, two under, and one further on every row: the slanting ribs of a twill.
  Stuff twill(vec2 p, float w, vec3 dye, float seed) {
    p += (vec2(noise(p * .03 + seed), noise(p * .03 + seed + 40.)) - .5) * 3. + (vec2(noise(p * .21 + seed), noise(p * .21 + 9.)) - .5) * .6;
    vec2 c = p / w, id = floor(c), f = fract(c) - .5;
    float up = cos(TAU * (c.y + id.x - 1.) / 4.), across = -cos(TAU * (c.x + id.y - 1.) / 4.);
    float a = sqrt(max(0., 1. - 3.7 * f.x * f.x)) * .6 + up * .5, b = sqrt(max(0., 1. - 3.7 * f.y * f.y)) * .6 + across * .5; bool warp = a > b;
    float which = warp ? hash(vec2(id.x, seed)) : hash(vec2(id.y, seed + 5.)), s = warp ? c.y : c.x, o = warp ? f.x : f.y;
    float twist = sin(TAU * (s * .9 + o * (warp ? 1.1 : -1.1)) + which * 40.), hair = noise(warp ? p * vec2(2.6, .55) / w * 7. : p * vec2(.55, 2.6) / w * 7.) - .5, nap = fbm(p * .11 + seed) - .5;
    float k = fine(w), h = w * .30 * max(a, b) * k + w * .05 * twist * fine(w * .5) + w * .16 * hair * fine(w * .4) + 1.2 * nap;
    vec3 col = dye * (warp ? 1.1 : .82) * (.86 + .28 * which) * (1. + .10 * twist * fine(w * .5) + .34 * hair + .30 * nap);
    col = mix(col, dye * 1.5 + .02, .5 * smoothstep(.66, .8, noise(p * .55 + seed)) * noise(p * .06)); // nap that catches the light
    col *= .93 + .14 * noise(p * .004 + seed);
    return Stuff(col, h, 0.);
  }
  // Cheap shirting: one over, one under, thin and a little shiny.
  Stuff plain(vec2 p, float w, vec3 dye, float seed) {
    p += (vec2(noise(p * .02 + seed), noise(p * .02 + seed + 40.)) - .5) * 5.; vec2 c = p / w, id = floor(c), f = fract(c) - .5; float up = cos(TAU * (c.y + id.x - .5) / 2.), across = cos(TAU * (c.x + id.y + .5) / 2.);
    float a = sqrt(max(0., 1. - 3.7 * f.x * f.x)) * .6 + up * .4, b = sqrt(max(0., 1. - 3.7 * f.y * f.y)) * .6 + across * .4; bool warp = a > b; float r = warp ? hash(vec2(id.x, seed)) : hash(vec2(id.y, seed + 5.)), slub = noise(warp ? vec2(id.x * 7.3, c.y * .04) : vec2(id.y * 7.3, c.x * .04)), k = fine(w);
    return Stuff(dye * (warp ? 1.06 : .92) * (.80 + .24 * r + .22 * slub), w * (.24 + .14 * slub) * max(a, b) * k + 3. * noise(p * .008 + seed), .18);
  }
  // A woven label: the ground is all threads that run down, the letters are threads that run across.
  Stuff label(vec2 l, vec2 p0, float w, vec3 dye, vec3 yarn, vec2 half_, float seed) {
    vec2 c = l / w, id = floor(c), f = fract(c) - .5; float t = texture(ink, board(p0 + (id + .5) * w) / size).g; bool on = t > .5;
    float a = .5 + .5 * cos(TAU * f.x), b = .5 + .5 * cos(TAU * f.y), float_ = smoothstep(.30, .5, abs(fract(c.y * .2 + id.x * .4) - .5)), rnd = hash(vec2(id.x, seed)), rnd2 = hash(vec2(id.y, seed + 3.));
    float k = 1. - smoothstep(w * .12, w * .42, far), h = on ? w * (.30 * b + .30 + .12 * cos(TAU * c.x / 5. + id.y * 2.4)) : w * .27 * a * (1. - .3 * float_);
    vec3 col = on ? yarn * (.8 + .4 * rnd2) * (.7 + .3 * mix(1., b, k)) : dye * (.9 + .16 * rnd) * (.72 + .28 * mix(1., a, k)) * (1. - .22 * float_ * k);
    float rim = min(half_.y - abs(l.y), 99.); col *= 1. - .16 * smoothstep(w * 5., w * 4., rim) * step(.5, fract(c.x * .5)); // the woven edge
    return Stuff(col, h * k + 1.2 * noise(l * .02 + seed), on ? .34 : .22);
  }
  Stuff table(vec2 p) {
    float n = fbm(p * vec2(.006, .012)), m = fbm(p * vec2(.03, .05) + 9.), v = noise(p * .8);
    vec3 col = vec3(.29, .335, .34) * (.72 + .3 * n + .22 * m + .07 * v); float h = .5 * m + .16 * v;
    for (float i = 0.; i < 5.; i++) { float a = i * 1.9 + .3, d = abs(dot(p, vec2(cos(a), sin(a))) - (i - 2.) * 190. - 30. * noise(p * .002 + i)), s = smoothstep(.75, .35, d) * smoothstep(.45, .6, noise(p * .006 + i * 7.)); h -= .9 * s; col *= 1. - .3 * s; }
    col = mix(col, vec3(.8), .16 * smoothstep(.55, .8, fbm(p * .008 + 30.)) * noise(p * .3)); return Stuff(col, h, .12);
  }
  float rect(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

  void main() {
    vec2 q = gl_FragCoord.xy, p = world(q); far = 1. / cam.z; int top = -1, next = -1; vec2 L, L2; float D = 0., D2 = 0., lie = ride(p);
    for (int i = 0; i < int(count); i++) {
      vec2 l = turn(-how[i].x) * (p - box[i].xy); if (any(greaterThan(abs(l), box[i].zw + 12.))) continue; float d = rect(l, box[i].zw, how[i].y); int kind = int(sort[i].x);
      if (kind < 2) { d += (noise(l * .16 + sort[i].y) - .5) * 2.6 + (noise(l * .9) - .5) * 2. * fine(3.); if (sort[i].z > 0.) d += (noise(vec2(l.y * .004, sort[i].y)) - .5) * 60. * smoothstep(300., 0., box[i].z - l.x); }
      if (kind == 2) d += (noise(l * .05) - .5) * 1.4; if (kind == 5) d += (noise(l * .3) - .5) * 1.6;
      if (kind == 0) for (int s = 0; s < 2; s++) if (slit[s].z > 0.) { // a buttonhole, or what the shears have opened
        float hole = slit[s].w > 0. ? 1. - length((p - slit[s].xy) / vec2(slit[s].w, max(slit[s].z, .1))) : 0.; if (slit[s].w > 0.) d = max(d, hole * slit[s].z);
        else { float run = p.x - slit[s].x, g = slit[s].z * (1. - exp(-max(run, 0.) / 160.)) + .0; d = max(d, g * step(0., run) - abs(p.y - slit[s].y - (noise(vec2(p.x * .012, 3.)) - .5) * 5. - g * .7)); } }
      if (d < 0.) { next = top; L2 = L; D2 = D; top = i; L = l; D = -d; }
    }
    Stuff m; float h = 0.; vec4 marks = texture(ink, q / size);
    if (top < 0) { m = table(p); h = m.h; }
    else for (int turnNo = 0; turnNo < 2; turnNo++) {
      bool under = turnNo == 0; int i = under ? next : top; if (under && int(sort[top].x) != 2) continue; vec2 l = under ? L2 : L; float dd = under ? D2 : D;
      if (i < 0) { m = table(p); h = m.h; continue; }
      int kind = int(sort[i].x); float seed = sort[i].y, z = how[i].z, thick = how[i].w, edge = 1. - exp(-dd / (kind < 2 ? 3.5 : 1.2)); mat2 back = turn(how[i].x);
      if (kind == 0) {
        m = twill(l, 6.6, dye[i], seed); float body = z + thick * edge + (sort[i].z > 0. ? 0. : lie);
        if (sort[i].z > 0.) { float e = box[i].z - l.x + (noise(vec2(l.y * .004, seed)) - .5) * 60.; body += sort[i].z * (exp(-pow((e - 105.) / 62., 2.)) + .36 * exp(-pow((e - 330. - 60. * noise(l * .003)) / 80., 2.)) + .18 * exp(-pow((e - 560.) / 110., 2.))); }
        m.c = mix(m.c, dye[i] * 1.7 + .03, .4 * exp(-dd / 2.5)); // the raw edge is paler
        float grip = smoothstep(.0, .55, m.h / 2.6 + (noise(p * .9) - .5) * 1.1 + marks.r * .7 - .42), chalk = clamp(marks.r * 1.4, 0., 1.) * mix(dot(thread[i], vec3(.33)) < .2 ? 1. : .55, grip, dot(thread[i], vec3(.33)) < .2 ? .35 : .75); m.c = mix(m.c, thread[i] * .96, chalk * .95); m.h += chalk * .35;
        // Stitched letters: threads that lie side by side over the stroke, ends a little uneven.
        vec2 way = normalize(vec2(1., -.42)), side = vec2(-way.y, way.x); float w = 2.7, n = dot(p, side) / w, id = floor(n), f = fract(n) - .5; vec2 at_ = p + way * (hash(vec2(id, 2.)) - .5) * 2.2;
        float s = texture(ink, board(at_) / size).b; if (s > .02) { float e = 2.6, in_ = 0.; for (int k = 0; k < 6; k++) { float a = float(k) * TAU / 6.; in_ += texture(ink, board(at_ + e * vec2(cos(a), sin(a))) / size).b; } in_ /= 6.;
          float on = smoothstep(.35, .65, s), r = sqrt(max(0., 1. - 3.4 * f * f)); m.c = mix(m.c, thread[i] * (.82 + .3 * hash(vec2(id, 5.))) * (.55 + .45 * mix(1., r, fine(w))), on); m.h = mix(m.h, 3.2 + 3.4 * in_ + 1.1 * r * fine(w), on); m.g = .3 * on; }
        h = body + m.h;
      } else if (kind == 1) { m = plain(l, 4.6, dye[i], seed); h = z + thick * edge + m.h + lie; }
      else if (kind == 2) { // tissue: what lies beneath shows through, the closer the better
        float lift = sort[i].w, c1 = noise(l * .011 + seed), c2 = noise(turn(.7) * l * .024 + seed + 5.), c3 = noise(turn(1.9) * l * .06 + 2.), fold = max(smoothstep(1.6, 0., abs(l.x + 214.)), smoothstep(1.6, 0., abs(l.y - 6.)));
        float crackle = 4.5 * abs(c1 - .5) + 3. * abs(c2 - .5) + 1.1 * abs(c3 - .5) - 1. * fold; float at_ = z + 5. + (h - z) * .10 + lie * .55 + crackle * (1. + lift) + lift * 26. * (noise(l * .0032 + seed) - .3) + .25 * noise(l * .7);
        float veil = mix(.70, .90, clamp(lift, 0., 1.)); vec3 paper = vec3(.80, .765, .63) * (.95 + .07 * noise(l * vec2(.02, .3)) - .08 * fold); m.c = mix(m.c * .9, paper, veil); m.c = mix(m.c, vec3(.012, .022, .03), marks.g * .95); m.g = .16; h = max(at_, how[i].z);
      } else if (kind == 3) { m = label(l, box[i].xy, sort[i].w, dye[i], thread[i], box[i].zw, seed); h = z + thick * edge + m.h + lie; }
      else if (kind == 4) { m.c = dye[i] * (.94 + .08 * noise(l * .4)); float w = 2.2; m.h = .35 * sin(l.x * TAU / w) * sin(l.y * TAU / w) * fine(w); m.c = mix(m.c, vec3(.025), marks.g * .93); m.g = .5; h = z + thick * edge + m.h + 2.5 * noise(vec2(l.x * .008, seed)) + lie * .6; }
      else { m.c = dye[i] * (.93 + .1 * noise(l * vec2(.05, .6))); m.c = mix(m.c, thread[i], marks.g * .92); m.g = .1; h = z + thick * edge + .3 * noise(l * .5) + lie; }
    }
    stuff = vec4(max(m.c, 0.), m.g); high = h; gl_FragDepth = clamp(.7 - h / 1000., 0., 1.);
  }`);

// Everything thin or hard: yarn, fibres, pins, needles, buttons, shears, the iron. One quad each; the highest one wins.
const THINGS = program(HEAD + `
  layout(location = 0) in vec4 a; layout(location = 1) in vec4 b; layout(location = 2) in vec4 c; layout(location = 3) in vec4 d; out vec2 p; flat out vec4 A, B, C, E;
  void main() { vec2 k = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.; A = a; B = b; C = c; E = d; float m = 1.5 / cam.z;
    if (d.x < 5.) { vec2 way = b.xy - a.xy; float l = length(way); way = l > 1e-4 ? way / l : vec2(1, 0); p = mix(a.xy, b.xy, k.x * .5 + .5) + way * k.x * (a.w + m) + vec2(-way.y, way.x) * k.y * (a.w + m); }
    else p = a.xy + k * a.w; gl_Position = vec4(board(p) / size * 2. - 1., 0, 1); }`, HEAD + `
  in vec2 p; flat in vec4 A, B, C, E; layout(location = 0) out vec4 stuff; layout(location = 1) out float high;
  void main() {
    int kind = int(E.x); vec3 col = C.rgb; float g = .1, h = 0.;
    if (kind < 5) {
      vec2 way = B.xy - A.xy; float l2 = dot(way, way), k = l2 > 0. ? clamp(dot(p - A.xy, way) / l2, 0., 1.) : 0.; vec2 o = p - A.xy - way * k; float r = max(mix(A.w, kind == 1 ? B.w : A.w, k), .55 / cam.z), d = length(o); if (d > r) discard;
      float round_ = sqrt(max(0., 1. - d * d / (r * r))), side = l2 > 0. ? dot(o, normalize(vec2(-way.y, way.x))) / r : 0.; h = mix(A.z, B.z, k) + r * round_; if (E.y > .5) h += ride(p);
      if (kind == 0) { float s = (C.w + k * sqrt(l2)) / (A.w * 3.1), ply = sin(TAU * (s + asin(clamp(side, -1., 1.)) * .32)), hair = noise(vec2(s * 14. + side * 5., side * 3.5 + 7.)); h += r * .2 * ply; col *= (.80 + .22 * ply + .26 * (hair - .5)); g = .12; }
      else if (kind == 1) { g = 2.; } else if (kind == 2) { g = 1.; } else if (kind == 3) { col *= .8 + .4 * round_; }
    } else if (kind == 6) { // one blade: point at A, turned by B.x, body on the side B.y, the screw at B.z
      vec2 o = turn(-B.x) * (p - A.xy); o.y *= B.y; float L = B.z, w = 50. * (1. - exp(-o.x / 120.)) + 5. * smoothstep(0., 40., o.x) + 12. * smoothstep(L - 160., L, o.x); float shank = smoothstep(L + 30., L + 150., o.x); w = mix(w, 40., shank); float low = mix(-1.2 * smoothstep(L - 120., L, o.x) * 14., -14., shank) ;
      if (o.x < 0. || o.y < low || o.y > w) discard; float e = min(o.y - low, w - o.y); h = A.z + 7. * smoothstep(0., 15., o.y - low) * (1. - .25 * smoothstep(12., 40., o.y)) + 3. * smoothstep(0., 5., w - o.y) + 7. * (1. - pow(2. * (o.y - low) / (w - low) - 1., 2.)) + .02 * o.x + 5. * shank * smoothstep(0., 14., e);
      h += .12 * noise(vec2(o.x * .05, o.y * 3.)) * smoothstep(1.2, .5, 1. / cam.z); col *= .86 + .2 * noise(vec2(o.x * .02, o.y * 1.7)); g = 2.;
      float s = length(o - vec2(L, 12.)); if (s < 21.) { h = A.z + 16. + 5. * sqrt(max(0., 1. - s * s / 441.)) - 4. * smoothstep(2.6, 1.6, abs(dot(o - vec2(L, 12.), normalize(vec2(1, .5))))); }
    } else { // the iron, from above: a sole of steel, a body of enamel, a handle
      vec2 o = (p - A.xy) / A.w * 1.05; float x = o.x + .1; float half_ = .43 * sqrt(clamp((.98 - x) / 1.5, 0., 1.)) * smoothstep(-1.02, -.93, x) * 1.1; float e = (half_ - abs(o.y)) * A.w; if (e < 0. || x < -1. || x > .98) discard;
      float body = smoothstep(16., 34., e), dome = smoothstep(0., 170., e - 20.); h = A.z + 14. * smoothstep(0., 5., e) + body * (34. + 40. * dome); g = body > .4 ? .75 : 2.; col = body > .4 ? C.rgb : vec3(.62, .64, .66);
      vec2 a = vec2(clamp(x, -.62, .34), 0.); float bar = length(vec2(x, o.y) - a) / .088; if (bar < 1.) { h = A.z + 150. + 26. * sqrt(1. - bar * bar); col = vec3(.018, .02, .022) * (1. + .6 * noise(o * vec2(8., 90.))); g = .6; }
      float dial = length(vec2(x - .55, o.y)); if (dial < .065) { h += 9.; col = vec3(.5, .06, .03); }
    }
    stuff = vec4(col, g); high = h; gl_FragDepth = clamp(.7 - h / 1000., 0., 1.);
  }`);
const DIMPLES = program(HEAD + `
  layout(location = 0) in vec4 a; out vec2 k; flat out float deep; void main() { k = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.; deep = a.w; gl_Position = vec4(board(a.xy + k * a.z) / size * 2. - 1., 0, 1); }`, `#version 300 es
  precision highp float; in vec2 k; flat in float deep; out vec4 o; void main() { float r = dot(k, k); o = vec4(deep * max(0., 1. - r) * max(0., 1. - r)); }`);

// ---- Pass two: light. One tall window at the upper left, low, and a cool sky for the rest. ----
const SPREAD = pass(`uniform sampler2D from; uniform vec2 way; out vec4 o; void main() { vec2 s = vec2(textureSize(from, 0)), q = gl_FragCoord.xy / size; vec4 sum = vec4(0); float w = 0.; for (int i = -7; i <= 7; i++) { float k = exp(-float(i * i) / 18.); sum += k * texture(from, q + way * float(i)); w += k; } o = sum / w; }`);
const LIGHT = pass(`
  uniform sampler2D stuff, high, wide; uniform vec3 sun; uniform float seed, panes; uniform vec4 iron; uniform vec3 main_; out vec4 colour;
  float H(vec2 q) { return texture(high, q / size).r; }
  void main() {
    vec2 q = gl_FragCoord.xy; ivec2 i = ivec2(q); float z = cam.z, h = texelFetch(high, i, 0).r; vec4 m = texelFetch(stuff, i, 0); vec2 p = world(q);
    vec2 d = vec2(texelFetch(high, i + ivec2(1, 0), 0).r - texelFetch(high, i - ivec2(1, 0), 0).r, texelFetch(high, i + ivec2(0, 1), 0).r - texelFetch(high, i - ivec2(0, 1), 0).r) * .5 * z; d = d / (1. + .12 * length(d)); vec3 n = normalize(vec3(-d, 1.));
    vec2 to = normalize(sun.xy); float rise = sun.z / length(sun.xy), jitter = fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715))) + seed * .618), shade = 0.;
    for (int k = 0; k < 30; k++) { float s = 1.2 * pow(1.19, float(k) + jitter); vec2 at_ = q + to * s; if (any(lessThan(at_, vec2(0))) || any(greaterThan(at_, size))) break; float w = s / z; shade = max(shade, clamp((H(at_) - h - rise * w) / (.30 * w + .25) + .35, 0., 1.)); }
    float hollow = 0.; for (int k = 0; k < 10; k++) { float a = (float(k) + jitter) * 2.399, r = (3. + 3.4 * float(k)) * mix(1., z, .5); hollow += clamp((H(q + r * vec2(cos(a), sin(a))) - h) / (r / z), 0., 1.2); } hollow = exp(-hollow / 10. * 1.7) * exp(-.035 * max(0., texture(wide, q / size).r - h));
    vec2 w = turn(.32) * p; float bars = smoothstep(.0, .22, abs(fract(w.x / 720. + .08) - .5) - .015) * smoothstep(.0, .16, abs(fract(w.y / 940. + .3) - .5) - .01), pane = mix(1., .62 + .38 * bars, panes);
    float lit = max(0., dot(n, sun)) * (1. - shade) * pane, sky = (.62 + .38 * n.z) * hollow; vec3 warm = vec3(1.04, 1., .93) * 2.9, cool = vec3(.52, .66, .78) * .78; float fall = 1.10 - .00022 * dot(p - main_.xy, to) * main_.z;
    if (iron.w > 0.) { vec2 o = (p - iron.xy - vec2(60., 40.)) / iron.z; float s = smoothstep(1.25, .55, length(o * vec2(1., 1.7))); lit *= 1. - .8 * s * iron.w; sky *= 1. - .5 * s * iron.w; }
    vec3 half_ = normalize(sun + vec3(0, 0, 1)); float g = m.a, nh = max(0., dot(n, half_)); vec3 c;
    if (g > 1.5) { vec3 r = reflect(vec3(0, 0, -1), n); float look_ = dot(r.xy, to), window_ = smoothstep(.12, .5, look_) * smoothstep(1.02, .8, look_) + .28 * smoothstep(-.5, -.1, -abs(look_ + .55) + .1); c = m.rgb * (vec3(.10, .125, .145) * (1. + .8 * n.z) + window_ * vec3(1.5, 1.55, 1.6) * (1. - .75 * shade) * hollow + .5 * vec3(.52, .66, .78) * max(0., .4 + look_)); }
    else { c = m.rgb * (warm * lit + cool * sky); c += m.rgb * .35 * pow(1. - n.z, 1.5) * (lit + .2); float tight = mix(12., 160., smoothstep(.3, .9, g)); c += g * mix(dot(m.rgb, vec3(.34)) * 1.4 + .1, 1., smoothstep(.3, .9, g)) * pow(nh, tight) * (1. - shade) * vec3(1., .99, .95) * mix(.35, 1.5, smoothstep(.3, .9, g)); }
    colour = vec4(c * fall, h);
  }`);

// ---- Pass three: the camera. From straight above, or low through a real lens: rays from all over the glass that meet in the point in focus. ----
const LENS = pass(`
  uniform sampler2D lit, more; uniform vec3 wide; uniform vec4 low; uniform vec4 eye; uniform float seed, lean; uniform vec4 disc; uniform vec3 sun, thread; out vec4 colour; // low: what it looks at, and how far off; eye: rise, turn, field, opening
  // What lies there: from the close board, and beyond its edge from the wide one.
  vec4 there(vec2 p) { vec2 a = board(p) / size; vec2 e = abs(a - .5); return max(e.x, e.y) < .497 ? texture(lit, a) : texture(more, ((p - wide.xy) * wide.z + .5 * size) / size); }
  // The button is no hill in the cloth but a disc in space, as it stands on its edge before it lies down. x: how far; yzw: its normal there; at: where on it.
  vec4 button(vec3 from, vec3 way, out vec3 at_) {
    vec3 n = vec3(0., cos(lean), sin(lean)), v = vec3(0., sin(lean), -cos(lean)), o = from - disc.xyz; vec3 a = vec3(o.x, dot(o, v), dot(o, n)), d = vec3(way.x, dot(way, v), dot(way, n)); float R = disc.w, half_ = 5.; at_ = vec3(0); if (R <= 0.) return vec4(1e9, 0, 0, 0);
    float t = (half_ * sign(a.z) - a.z) / d.z; vec3 h = a + d * t; float s = length(h.xy) / R;
    if (t > 0. && s < 1.) { at_ = h; float slope = .9 * smoothstep(.90, 1., s) - .55 * smoothstep(.60, .72, s) * smoothstep(.84, .72, s); vec3 m = normalize(vec3(h.xy / max(length(h.xy), .01) * slope, sign(a.z))); return vec4(t, vec3(m.x, 0., 0.) + v * m.y + n * m.z); }
    float A = dot(d.xy, d.xy), B = dot(a.xy, d.xy), D = B * B - A * (dot(a.xy, a.xy) - R * R); if (D < 0.) return vec4(1e9, 0, 0, 0); t = (-B - sqrt(D)) / A; h = a + d * t; if (t < 0. || abs(h.z) > half_) return vec4(1e9, 0, 0, 0); at_ = vec3(h.xy, 99.); vec2 m = h.xy / R; return vec4(t, vec3(m.x, 0., 0.) + v * m.y);
  }
  vec3 bone(vec4 hit, vec3 at_, vec3 way) {
    vec3 n = normalize(hit.yzw), col = vec3(.74, .70, .58) * (.84 + .3 * fbm(at_.xy * vec2(.03, .09) + 5.)); if (dot(n, way) > 0.) n = -n; float R = disc.w, dull = 1.;
    if (at_.z < 90.) { float hole = 9.; for (int i = 0; i < 4; i++) hole = min(hole, length(abs(at_.xy) / R - .17) - .078); if (hole < 0.) { col *= .06; dull = 0.; } float y = abs(abs(at_.y) - .17 * R) / 3.; if (y < 1. && abs(at_.x) < .17 * R + 2.) { col = thread * (.8 + .4 * sin(at_.x * 1.6 + at_.y)); n = normalize(n + vec3(0, 0, .3)); dull = 0.; } }
    float lit_ = max(0., dot(n, sun)), g = pow(max(0., dot(reflect(way, n), sun)), 26.); return col * (vec3(1.04, 1., .93) * 2.9 * lit_ + vec3(.52, .66, .78) * (.42 + .4 * n.z)) + dull * (g * 1.3 + .03);
  }
  void main() {
    vec2 q = gl_FragCoord.xy; if (low.w <= 0.) { colour = texture(lit, (q + ${PAD}.) / size); return; }
    float a = eye.x, b = eye.y; vec3 out_ = vec3(sin(b) * cos(a), cos(b) * cos(a), sin(a)), right = vec3(cos(b), -sin(b), 0.), up = vec3(-sin(b) * sin(a), -cos(b) * sin(a), cos(a)), C = low.xyz + out_ * low.w;
    vec2 s = (q - vec2(${W / 2}., ${H / 2}.)) / ${H / 2}. * eye.z; vec3 aim = C - out_ * low.w + (right * s.x - up * s.y) * low.w; // the plane in focus stands square to the lens
    float j = fract(52.9829189 * fract(dot(q, vec2(.06711056, .00583715))) + seed * .618) * TAU; vec3 sum = vec3(0);
    for (int k = 0; k < 36; k++) { float r = sqrt((float(k) + .5) / 36.), t = float(k) * 2.39996 + j; vec3 from = C + (right * cos(t) + up * sin(t)) * r * eye.w, way = normalize(aim - from); const float TOP = 74.;
      float s0 = (TOP - from.z) / way.z, s1 = (-2. - from.z) / way.z, st = (s1 - s0) / 28., x = s0 + st * fract(j + float(k) * .618), last = s0; vec3 at_ = from + way * x;
      for (int n = 0; n < 29; n++) { at_ = from + way * x; if (there(at_.xy).a > at_.z) break; last = x; x += st; }
      for (int n = 0; n < 4; n++) { float m = .5 * (last + x); at_ = from + way * m; if (there(at_.xy).a > at_.z) x = m; else last = m; }
      vec3 c = min(there(at_.xy + normalize(way.xy) * .9).rgb, 6.);
      if (disc.w > 0.) { vec3 on; float far_ = dot(at_ - from, way); vec4 hit = button(from, way, on); if (hit.x < far_) c = bone(hit, on, way); else { vec3 to = normalize(sun + .13 * vec3(cos(t * 3.), sin(t * 3.), 0.) * r), no; if (button(at_ + to * .5, to, no).x < 1e8) c *= .34; } }
      sum += c; }
    colour = vec4(sum / 36., 1);
  }`);
const FILM = pass(`
  uniform sampler2D seen, glow; uniform float seed, exposure; uniform vec4 steam; out vec4 colour;
  void main() {
    vec2 q = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y), s = q / vec2(${W}., ${H}.), o = s - .5; vec2 t = 1. / vec2(${W}., ${H}.);
    vec3 c = texture(seen, s).rgb * .52 + .12 * (texture(seen, s + vec2(t.x, 0)).rgb + texture(seen, s - vec2(t.x, 0)).rgb + texture(seen, s + vec2(0, t.y)).rgb + texture(seen, s - vec2(0, t.y)).rgb);
    vec3 g = texture(glow, s).rgb; c = mix(c, g, .022) + vec3(.035, .02, .016) * max(g - .7, 0.);
    if (steam.w > 0.) { vec2 w = (q - steam.xy) / 420.; float n = fbm(w * 1.7 + vec2(-steam.z * .5, steam.z * 1.1)), m = fbm(w * 3.4 + n * 2.2 + vec2(steam.z * .8, steam.z * 1.7)); float puff = smoothstep(60., 24., texture(seen, s).a) * smoothstep(.36, .82, n * .6 + m * .5) * exp(-dot(w * vec2(.55, .8), w)) * steam.w; c = mix(c, vec3(.92, .96, .98) * .95, clamp(puff, 0., .85)); }
    c *= exposure * (1. - .55 * dot(o, o)); c = c * (1. + c * .10) / (1. + c * .62); // shoulder
    c = pow(max(c, 0.), vec3(1. / 2.2)); float l = dot(c, vec3(.3, .59, .11)); c = mix(vec3(l), c, .90); c = .022 + c * .955;
    float a = noise(q * .62 + seed * vec2(37.1, 17.7)) + noise(q * .62 + seed * vec2(11.3, 53.9) + 90.) - 1., b = hash(q + seed * 131.) - .5; c += (a * .042 + b * .022) * (.45 + .9 * l * (1. - l) * 2.);
    colour = vec4(c, 1);
  }`);

const STUFF = target(BW, BH, [gl.RGBA16F, gl.R32F], true), LIT = target(BW, BH, [gl.RGBA16F]), FAR = target(BW, BH, [gl.RGBA16F]), SEEN = target(W, H, [gl.RGBA16F]), DENTS = target(BW / 4, BH / 4, [gl.R16F]), Q1 = target(BW / 4, BH / 4, [gl.RGBA16F]), Q2 = target(BW / 4, BH / 4, [gl.RGBA16F]);
const ink = Object.assign(document.createElement("canvas"), { width: BW, height: BH }).getContext("2d", { willReadFrequently: true }), INKED = texture(BW, BH, gl.RGBA8);
const LOTS = 12000, FLOATS = 16, held = new Float32Array(LOTS * FLOATS), hairs = new Float32Array(LOTS * FLOATS), buffer = gl.createBuffer(), dentHeld = new Float32Array(3000 * 4), dentBuffer = gl.createBuffer(), blank = gl.createVertexArray();
const lay = (b, size, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, size, gl.DYNAMIC_DRAW); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, n * 16, i * 16); gl.vertexAttribDivisor(i, 1); } return v; };
const thingsLaid = lay(buffer, held.byteLength, 4), dentsLaid = lay(dentBuffer, dentHeld.byteLength, 1); gl.bindVertexArray(blank);

// ---- One frame, as a list of things. ----
let S;
const fresh = () => ({ cam: [0, 0, 1], low: [0, 0, 0, 0], eye: [0, 0, 0, 0], pieces: [], n: 0, hairs: 0, dents: 0, front: Infinity, crease: [0, 0, 0, 0], pull: [0, 0, 1, 1], slit: [[0, 0, 0, 0], [0, 0, 0, 0]], iron: [0, 0, 1, 0], wide: null, disc: [0, 0, 0, 0], lean: 0, steam: [0, 0, 0, 0], panes: .8, exposure: 1, inks: [] });
const piece = (kind, x, y, w, h, o = {}) => { S.pieces.push({ box: [x, y, w / 2, h / 2], how: [o.turn ?? 0, o.round ?? 0, o.z ?? 0, o.thick ?? 5], sort: [kind, o.seed ?? 1, o.roll ?? 0, o.more ?? 0], dye: o.dye ?? PETROL, thread: o.thread ?? WHITE }); };
const thing = (a, b, c, d) => { if (d[0] === FIBRE) { if (S.hairs < LOTS) hairs.set([...a, ...b, ...c, ...d], S.hairs++ * FLOATS); } else if (S.n < LOTS) held.set([...a, ...b, ...c, ...d], S.n++ * FLOATS); };
const dent = (x, y, r, deep) => { if (S.dents < 3000) dentHeld.set([x, y, r, deep], S.dents++ * 4); };
const YARN = 0, METAL = 1, BALL = 2, FIBRE = 3, BLADE = 6, IRON = 7;
const line = (pts, r, col, kind = YARN, rides = 1) => { let s = 0; for (let i = 1; i < pts.length; i++) { const [x, y, z] = pts[i - 1], [u, v, w] = pts[i]; thing([x, y, z, r], [u, v, w, r], [...col, s], [kind, rides, 0, 0]); s += Math.hypot(u - x, v - y); } };
// One stitch: up out of the cloth, over, and down again. `loose` is how far it still has to be pulled tight.
const stitch = (x, y, u, v, { r = 2, z = 9, col = WHITE, loose = 0, deep = 3 } = {}) => { const l = Math.hypot(u - x, v - y), nx = -(v - y) / l, ny = (u - x) / l, bow = loose * l * .3, pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6, a = Math.sin(Math.PI * k), f = a ** .5; pts.push([mix(x, u, k) + nx * bow * a, mix(y, v, k) + ny * bow * a, z - r * 1.6 + (r * 2 + loose * 16) * f]); } line(pts, r, col); const d = deep * (1 - loose); dent(x, y, r * 5.5, d); dent(u, v, r * 5.5, d); };
// A row of them. `upto` is how far the thread has come; what was sewn last is still loose.
const seam = (x, y, u, v, { long = 13, gap = 6, upto = Infinity, tight = 0, wander = .5, only = 0, ...o } = {}) => { const l = Math.hypot(u - x, v - y), n = Math.max(1, Math.round((l + gap) / (long + gap))), step = (l + gap) / n, dx = (u - x) / l, dy = (v - y) / l; for (let i = 0; i < n; i++) { const a = i * step, b = a + step - gap; if (b > upto) break; const X = x + dx * (a + b) / 2; if (only && (only > 0) !== X < S.front) continue; const w = (k) => (dice(i * 2 + k, Math.round(x + y * 3)) - .5) * 2 * wander; stitch(x + dx * a - dy * w(0), y + dy * a + dx * w(0), x + dx * b - dy * w(1), y + dy * b + dx * w(1), { ...o, loose: tight ? clamp(1 - (upto - b) / tight) : 0 }); } };
const round = (x, y, w, h, inset, o) => { const a = x - w / 2 + inset, b = x + w / 2 - inset, c = y - h / 2 + inset, d = y + h / 2 - inset; for (const s of o.sides ?? "tblr") seam(...({ t: [a, c, b, c], b: [a, d, b, d], l: [a, c, a, d], r: [b, c, b, d] })[s], o); };
// Fibres that stand out of a cut edge.
const fuzz = (x, y, w, h, z, col, { sides = "tblr", every = 5, seed = 1, long = 9, only = 0 } = {}) => { const bright = col.map((v) => v * 1.7 + .03); for (const s of sides) { const across = s === "t" || s === "b", l = across ? w : h, n = Math.floor(l / every); for (let i = 0; i < n; i++) { const e = (k) => dice(i * 7 + k, seed + s.charCodeAt(0)), a = (e(0) - .5) * l, sg = s === "t" || s === "l" ? -1 : 1, reach = long * (.15 + e(1) ** 3 * 1.5), lean = (e(2) - .5) * 16, bend = (e(3) - .5) * 10, P = (k) => { const o = sg * ((across ? h : w) / 2 - 2 + reach * k), t = a + lean * k + bend * k * k; return across ? [x + t, y + o, z + 2 * e(4) - 3 * k] : [x + o, y + t, z + 2 * e(4) - 3 * k]; }; if (only && P(0)[0] < S.front) continue; line([P(0), P(.33), P(.66), P(1)], .40 + .35 * e(5), bright, FIBRE); } } };
const lint = (x, y, w, h, n, z, seed = 1) => { for (let i = 0; i < n; i++) { const e = (k) => dice(i * 9 + k, seed + 70), a = e(2) * TAU, b = a + (e(3) - .5) * 3, l = 5 + 14 * e(4), X = x + (e(0) - .5) * w, Y = y + (e(1) - .5) * h; line([[X, Y, z], [X + Math.cos(a) * l, Y + Math.sin(a) * l, z + 1.5], [X + Math.cos(a) * l + Math.cos(b) * l, Y + Math.sin(a) * l + Math.sin(b) * l, z]], .5, [.75, .78, .78], FIBRE); } };
const pin = (x, y, a, { col = RED, z = 10, down = 1, long = 74 } = {}) => { const c = Math.cos(a), s = Math.sin(a), up = (1 - down) * 60, at = (k, h) => [x + c * k, y + s * k, z + h + up]; const parts = [[0, 7], [18, 5], [26, -7], [44, -7], [52, 3], [long, 1]]; for (let i = 1; i < parts.length; i++) line([at(...parts[i - 1]), at(...parts[i])], 1.5, STEEL, METAL); thing([...at(-3, 6), 7.5], [...at(-3, 6), 7.5], [...col, 0], [BALL, 1, 0, 0]); if (down > .9) { dent(x + c * 22, y + s * 22, 20, 3); dent(x + c * 48, y + s * 48, 20, 3); } };
const say = (text, x, y, size, { on = "stitch", face = PRINT, weight = 500, align = "left", space = 0, turn = 0, part = 1, stretch = "normal", alpha = 1, clip = null, bold = 0 } = {}) => S.inks.push((g) => { g.save(); if (clip) { g.beginPath(); g.rect(clip[0], -2000, clip[1] - clip[0], 4000); g.clip(); } g.translate(x, y); g.rotate(turn); g.font = `${weight} ${size}px "${face}"`; g.fontStretch = stretch; g.letterSpacing = space + "px"; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = COL[on]; g.globalAlpha = alpha; if (part < 1) { const m = g.measureText(text), l = align === "center" ? -m.width / 2 : align === "right" ? -m.width : 0; g.beginPath(); g.rect(l - 10, -size * 1.2, (m.width + 14) * part + 6, size * 2); g.clip(); } g.fillText(text, 0, 0); if (bold) { g.lineWidth = bold; g.strokeStyle = COL[on]; g.strokeText(text, 0, 0); } g.restore(); });
const COL = { chalk: "#f00", print: "#0f0", stitch: "#00f" };
const draw = (on, fn, w = 3, alpha = 1) => S.inks.push((g) => { g.save(); g.strokeStyle = g.fillStyle = COL[on]; g.lineWidth = w; g.globalAlpha = alpha; g.lineCap = g.lineJoin = "round"; fn(g); g.restore(); });

function paint(time) {
  const seed = Math.floor(time * stage.fps + .01) % 97, sub = Math.floor(time * stage.fps * 16 + .01) % 16, nudge = [((sub * .618034) % 1) - .5 * (sub > 0), ((sub * .648793) % 1) - .5 * (sub > 0)]; // the parts of an open shutter are each half a pixel off: soft edges for nothing
  const blur = (from, w) => { into(Q1); set(SPREAD, { size: [BW / 4, BH / 4], from, way: [w / BW, 0] }); full(); into(Q2); set(SPREAD, { size: [BW / 4, BH / 4], from: Q1.t[0], way: [0, w / BH] }); full(); };
  const sun = [-.70, -.46, .50], long = Math.hypot(...sun);
  const lay = (view, to) => {
    const cam = [view[0] + nudge[0] / view[2], view[1] + nudge[1] / view[2], view[2]], all = { cam, size: [BW, BH], crease: S.crease, pull: S.pull };
    ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = "source-over"; ink.fillStyle = "#000"; ink.fillRect(0, 0, BW, BH); ink.globalCompositeOperation = "lighter"; ink.setTransform(cam[2], 0, 0, cam[2], BW / 2 - cam[0] * cam[2], BH / 2 - cam[1] * cam[2]); for (const f of S.inks) f(ink);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, INKED); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, ink.canvas);
    into(DENTS); gl.clearColor(0, 0, 0, 0); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, dentBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dentHeld, 0, S.dents * 4); gl.bindVertexArray(dentsLaid); set(DIMPLES, { cam, size: [BW, BH] }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.dents); gl.disable(gl.BLEND);
    into(STUFF); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.ALWAYS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(blank); const flat = (n, many = 4) => ({ many, of: S.pieces.flatMap((p) => p[n]) });
    set(CLOTH, { ...all, press: DENTS.t[0], ink: INKED, count: S.pieces.length, box: flat("box"), how: flat("how"), sort: flat("sort"), dye: flat("dye", 3), thread: flat("thread", 3), slit: { many: 4, of: S.slit.flat() } }); full();
    gl.depthFunc(gl.LESS); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bindVertexArray(thingsLaid); set(THINGS, { ...all, press: DENTS.t[0] });
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, held, 0, S.n * FLOATS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.n);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.NONE]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, hairs, 0, S.hairs * FLOATS); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, S.hairs); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); // loose fibres are too thin to have a shadow
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(blank); blur(STUFF.t[1], 7 * Math.sqrt(cam[2]));
    into(to); set(LIGHT, { ...all, stuff: STUFF.t[0], high: STUFF.t[1], wide: Q2.t[0], sun: sun.map((v) => v / long), seed: seed + sub * 3.7, panes: S.panes, iron: S.iron, main_: S.cam }); full(); return all;
  };
  const all = lay(S.cam, LIT), far = S.wide && lay(S.wide, FAR);
  into(SEEN); set(LENS, { ...all, lit: LIT.t[0], more: FAR.t[0], wide: far ? far.cam : [0, 0, 0], low: S.low, eye: S.eye, seed: seed + sub * 3.7, disc: S.disc, lean: S.lean, sun: sun.map((v) => v / long), thread: RED }); full();
  blur(SEEN.t[0], 12); into(null); set(FILM, { size: [W, H], seen: SEEN.t[0], glow: Q2.t[0], seed, exposure: S.exposure, steam: S.steam }); full(); gl.finish();
  const dot = new Uint8Array(4); gl.readPixels(960, 700, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !(dot[0] + dot[1] + dot[2])) throw new Error("lost the graphics card");
}

// ---- The tool, in units of one pixel of the wide view. Left of SEAM is cut in one piece, and so is what is right of it.
// Where the iron has been (left of S.front) it is finished: small stitches, letters sewn. Where it has not, it is basted and chalked. ----
const LEFT = -620, SEAM = 130, RIGHT = 460, TOP = -410, LOW = 410, ROOM = 350, MID = (LEFT + RIGHT) / 2, ROWY = (k) => -92 + 102 * k, LINE = (k) => ROWY(k) - 51;
const COLS = { out: -205, back: 10, dog: 212, fell: 386, paid: 295 }, HOLE = { x: 366, y: -300, half: 55 };
const FINE = { long: 12, gap: 6, r: 1.7, z: 12.5, deep: 2.4, only: 1 }, THIN = { long: 9, gap: 5, r: 1.3, z: 12.5, deep: 1.6, only: 1 }, BASTE = { long: 34, gap: 19, r: 2.5, z: 13, deep: 4.5, wander: 2.6, only: -1 };
// A word on the tool: chalk by hand before the iron, thread after it.
const word = (text, x, y, size, o = {}) => { if (S.front > -2000) say(text, x, y, size, { ...o, clip: [-3000, Math.min(3000, S.front)] }); if (S.front < 2000) say(text, x, y, size * (o.rough ?? 1.12), { ...o, on: "chalk", face: HAND, weight: 700, bold: size * .035, clip: [Math.max(-3000, S.front), 3000] }); };
const tick = (x, y, part = 1, loose = 0) => { const o = { r: 3, z: 13, col: RED.map((c) => c * 1.3), deep: 3 }; if (part > 0) stitch(x - 15, y - 15, x + 15, y + 15, { ...o, loose: part < 1 ? 1 - part : 0 }); if (part > 1) stitch(x + 15, y - 15, x - 15, y + 15, { ...o, z: 16, loose: 2 - part }); };
function garment({ open = 1, names = 9, sewing = 1e5, values = 1, extra = 1, eel = 0, button = 0, slip = 0 } = {}) {
  const push = ROOM * open, h = LOW - TOP, lx = (LEFT + SEAM) / 2, lw = SEAM - LEFT, rx = (SEAM + RIGHT) / 2 + push, rw = RIGHT - SEAM, ochre = { ...FINE, z: 6.5, col: BLACK };
  if (open > 0) { piece(0, SEAM + 78, 0, 196, h - 12, { dye: MUSTARD, seed: 21, z: 1, thick: 3, thread: BLACK }); const end = Math.min(SEAM + 360, RIGHT + push - 16); piece(0, (SEAM + 160 + end) / 2, 0, end - SEAM - 160, h - 12, { dye: MUSTARD, seed: 22, z: 2, thick: 3, thread: BLACK }); if (open > .98) { seam(SEAM + 166, TOP + 14, SEAM + 166, LOW - 14, ochre); for (let k = 0; k < 5; k++) seam(SEAM + 12, LINE(k), SEAM + push - 12, LINE(k), { ...THIN, z: 6, col: BLACK }); } }
  piece(0, HOLE.x + push, HOLE.y, 150, 70, { z: 1, thick: 3, seed: 9, dye: PETROL.map((v) => v * .7) }); piece(0, lx, 0, lw, h, { round: 3, z: 6, thick: 6, seed: 3 }); piece(0, rx, 0, rw, h, { round: 3, z: 6, thick: 6, seed: 4 }); fuzz(lx, 0, lw, h, 9, PETROL, { seed: 5, every: 3, only: 1 }); fuzz(rx, 0, rw, h, 9, PETROL, { seed: 6, every: 3, only: 1 });
  for (const [x, w] of [[lx, lw], [rx, rw]]) { round(x, 0, w, h, 13, FINE); round(x, 0, w, h, 15, BASTE); }
  let far = sewing; for (let k = 0; k < 5; k++) { if (k === 3) far = 1e5; seam(LEFT + 40, LINE(k), SEAM - 26, LINE(k), THIN); seam(SEAM + push + 26, LINE(k), RIGHT + push - 40, LINE(k), THIN);
    if (!k) seam(LEFT + 40, LINE(k), SEAM - 26, LINE(k), BASTE); else { const back = k % 2 === 0, l = SEAM - 26 - LEFT - 40, [a, b] = back ? [SEAM - 26, LEFT + 40] : [LEFT + 40, SEAM - 26]; if (far > 0) seam(a, LINE(k), b, LINE(k), { ...BASTE, upto: far, tight: far < l + 200 ? 260 : 0 });
      if (far > 0 && far < l) { // the needle, going over and under, and the thread that comes after it
        const s = back ? -1 : 1, x = a + s * far, y = LINE(k), wave = (d) => 12 + 7 * Math.cos((far + d) / 53 * TAU), last = Math.max(0, Math.floor(far / 53) * 53 - 19); thing([x + s * 112, y - 5, wave(95), .6], [x, y, 20, 3.2], [...STEEL, 0], [METAL, 1, 0, 0]);
        const from = a + s * last, pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, bow = Math.sin(Math.PI * u); pts.push([mix(from, x + s * 6, u), y + (3 + .22 * Math.abs(x - from)) * bow, 11 + 9 * bow + 9 * u]); } line(pts, 2.4, WHITE); }
      far -= l; } if (k) seam(SEAM + push + 26, LINE(k), RIGHT + push - 40, LINE(k), BASTE); }
  // the pocket one looks things up in, and what is in it
  const px = -78, py = -290, pw = 296, ph = 104; piece(5, px - 38, py - 46 - 26 * slip, 182, 116, { z: 12, thick: 1.2, turn: -.05, dye: [.80, .78, .68], thread: [.03, .05, .06], seed: 2 }); say("the swan", px - 40, py - 63 - 26 * slip, 42, { on: "print", face: HAND, weight: 700, align: "center", turn: -.05 });
  piece(0, px, py, pw, ph, { round: 8, z: 13, thick: 6, seed: 8, dye: PETROL.map((v) => v * 1.15) }); round(px, py, pw, ph, 8, { ...FINE, z: 19.5, sides: "blr" }); round(px, py, pw, ph, 9, { ...BASTE, z: 20, sides: "blr" }); seam(px - pw / 2 + 8, py - ph / 2 + 18, px + pw / 2 - 8, py - ph / 2 + 18, { ...FINE, z: 19.5 });
  word("Boats", LEFT + 40, -262, 128, { rough: 1.05 }); for (const [t, x] of [["Boat", LEFT + 42], ["Out", COLS.out], ["Back", COLS.back], ["Paid", COLS.paid + push]]) word(t, x, -160, 36, { align: x === LEFT + 42 ? "left" : "center" });
  if (open > .9) { word("Dog", COLS.dog, -160, 38, { align: "center", part: clamp(extra * 6) }); word("Fell in", COLS.fell, -160, 38, { align: "center", part: clamp(extra * 6 - .4) }); }
  ROWS.forEach((r, k) => { const y = ROWY(k), swan = k === 4, w = swan ? 236 : 190, on = names - k; if (on > 0) { const x = LEFT + 40 + w / 2, drop = 1 - out(clamp(on)), z = 12 + 70 * drop, a = (dice(k, 3) - .5) * .025 + .12 * drop, X = x + 40 * drop, Y = y - 20 * drop; piece(3, X, Y, w, 64, { z, thick: 2, more: 1.9, seed: 30 + k, turn: a, dye: swan ? RED : WHITE, thread: swan ? WHITE : INK }); say(r[0], X, Y + 15, 46, { on: "print", align: "center" });
      for (const s of [-1, 1]) if (on >= 1) seam(x + s * (w / 2 - 6), y - 27, x + s * (w / 2 - 6), y + 27, { ...THIN, long: 7, gap: 4, z: 15.5, col: swan ? WHITE : INK, deep: 1 }); if (on >= 1.4 && x + w / 2 > S.front) for (const s of [-1, 1]) stitch(x + s * (w / 2 - 16), y - 20 * s, x + s * (w / 2 + 12), y - 20 * s, { r: 2.5, z: 15, deep: 3 }); }
    const v = values * 5 - k; if (v > 0) { word(r[1], COLS.out, y + 14, 43, { align: "center", part: clamp(v * 1.4) }); if (r[2]) word(r[2], COLS.back, y + 14, 43, { align: "center", part: clamp(v * 1.4 - .3) }); const cx = COLS.paid + push, p = r[5] ? 2 : k === 2 ? eel : 0; if (p && cx < S.front) tick(cx, y, p); else if (p && v > .7) word("x", cx, y + 14, 46, { align: "center" }); }
    const e = extra * 6 - k - 1; if (open > .9 && e > 0) { word(r[3], COLS.dog, y + 14, 43, { align: "center", part: clamp(e * 1.4) }); word(r[4], COLS.fell, y + 14, 43, { align: "center", part: clamp(e * 1.4 - .3) }); } });
  // the buttonhole and the button: it comes up on its edge, as wide as what is through already, and then lies down
  const hx = HOLE.x + push, up = ramp(button, 0, .45), flat = soft(ramp(button, .4, 1)), gape = button > 0 ? Math.sin(Math.PI * clamp(button * 1.05)) : 0; word("Open", hx - 78, HOLE.y + 16, 50, { align: "right" }); S.slit[0] = [hx, HOLE.y, 3 + 10 * gape, HOLE.half];
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, X = (k) => hx + Math.cos(a) * (HOLE.half + k), Y = (k) => HOLE.y + Math.sin(a) * (3 + 10 * gape + k); if (hx < S.front) stitch(X(1), Y(1), X(12), Y(12), { r: 1.5, z: 13, deep: .5 }); } if (hx > S.front) draw("chalk", (g) => { g.beginPath(); g.moveTo(hx - 55, HOLE.y); g.lineTo(hx + 55, HOLE.y); g.stroke(); }, 6);
  if (button > 0) { const a = flat * Math.PI / 2; S.disc = [hx, HOLE.y + 3, mix(-53, 13 + 52 * Math.cos(a), out(up)), 51]; S.lean = a; }
  else dent(hx, HOLE.y, 90, -5);
  return push;
}
const tape = (x, y, l, from, { z = 1 } = {}) => { piece(4, x + l / 2, y, l, 58, { z, thick: 2.4, dye: MUSTARD.map((v, i) => [v * 1.3, v * 1.6, v * .9][i]), seed: 4, round: 2 }); draw("print", (g) => { for (let i = 0; i * 10 <= l - 14; i++) { const big = i % 10 === 0, half = i % 5 === 0; g.fillRect(x + 8 + i * 10 - (big ? 1.2 : .8), y - 29, big ? 2.4 : 1.6, big ? 30 : half ? 20 : 12); } }); for (let i = 1; i * 100 < l - 20; i++) say(String(from + i * 100), x + 8 + i * 100 - 6, y + 22, 30, { on: "print", weight: 700, align: "right" }); };
// The shears: two blades on one screw, in the line `lean`, open by `gape`; their edges meet at x, y.
const shears = (x, y, lean, gape) => { const L = 330, X = x + Math.cos(lean) * (L - 40), Y = y + Math.sin(lean) * (L - 40); for (const s of [1, -1]) { const a = lean + gape * s; thing([X - Math.cos(a) * L, Y - Math.sin(a) * L, s > 0 ? 26 : -34, 900], [a, s, L, 0], [...STEEL, 0], [BLADE, 0, 0, 0]); } };
const sheetOf = (o = {}) => piece(0, 0, 0, 2100, 1300, { z: 4, thick: 7, seed: 3, ...o });
// The same label twice: once as everybody gets it, and once with a name in it.
const TILT = -.012, LW = 830, LH = 420;
const tag = (col) => { piece(3, 0, 0, LW, LH, { z: 10, thick: 3, more: 3.3, seed: 9, dye: WHITE, thread: INK, turn: TILT }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = a * (LW / 2 - 15), y = b * (LH / 2 - 15), at = (u, v) => [u - v * TILT, v + u * TILT], o = { long: 13, gap: 6, r: 2.3, z: 13, col }; seam(...at(x, y), ...at(x - a * 60, y), o); seam(...at(x, y - b * 14), ...at(x, y - b * 60), o); } };
const woven = (text, x, y, size, o = {}) => say(text, x, y, size, { on: "print", ...o }); // a label is drawn straight, and turned with its threads

// ---- The shots. ----
const SHOTS = [
  { from: 0, name: "ready-made", draw(t) {
    S.cam = [0, 6 - 2 * t, 1.78 + .012 * t]; S.panes = .7; piece(1, 0, 0, 1700, 1200, { dye: GREY, z: 0, thick: 8, seed: 2 }); lint(0, 0, 1000, 600, 7, 12, 3); tag(BLACK);
    woven("SOFTWARE", -364, -122, 38, { space: 9 }); woven("SIZES", 372, -122, 38, { space: 9, align: "right" }); woven("Small business", -368, 26, 112); woven("Enterprise", -366, 154, 112);
    const go = heavy(ramp(t, 2.0, 3.0)); if (go > 0) { const e = mix(-900, 1000, go); piece(0, e - 900, 0, 1800, 1300, { z: 14, thick: 7, roll: 95, seed: 3 }); fuzz(e - 900, 0, 1800, 1300, 18, PETROL, { sides: "r", every: 4 }); } } },
  { from: 2.8, name: "who for", draw(t) {
    S.cam = [0, 0, 1.25 + .01 * t]; sheetOf(); S.crease = [mix(21, 12, out(ramp(t, 0, .8))), -9999, 0, 0]; lint(0, 0, 1500, 820, 6, 14, 5);
    say("Dora and Finn", -520, -30, 170, { on: "chalk", face: HAND, weight: 700, part: ramp(t, .2, 1.0) }); say("4 kayaks, 1 swan", -515, 150, 130, { on: "chalk", face: HAND, weight: 700, part: ramp(t, 1.15, 1.8) }); } },
  { from: 5.3, name: "pattern", draw(t) {
    S.cam = [-80, 32, 1.10 + .006 * t]; sheetOf(); S.crease = [12, -9999, 0, 0]; const d = 1 - out(ramp(t, 0, .8)); pattern(-140 * d, -70 * d, d); tape(mix(-2260, -628, out(ramp(t, 1.4, 2.1))), 462, 1240, 0, { z: 13 });
    [[-596, -388, .8], [436, -386, 2.3], [-598, 386, -.8], [436, 388, 3.9]].forEach(([x, y, a], i) => { const k = ramp(t, .9 + i * .15, 1.0 + i * .15); if (k > 0) pin(x, y, a, { z: 16, down: k }); }); } },
  { from: 8.1, name: "cut", draw(t) {
    const beat = 1.35, snip = t * beat, x = mix(250, -310, (Math.floor(snip) + soft(ramp(snip % 1, .25, .85))) / (2.1 * beat)); S.cam = [-60 - 36 * t, 372, 2.0]; sheetOf(); S.crease = [10, -9999, 0, 0]; pattern(0, 0, 0); S.slit[1] = [x, 440, 30, 0];
    draw("chalk", (g) => { g.beginPath(); g.moveTo(-900, 440); g.lineTo(x, 440); g.stroke(); }, 6); for (const px of [-590, -130, 130, 410]) pin(px, 372, 1.2, { z: 16 }); shears(x, 442, .40, .04 + .13 * (1 - soft(ramp(snip % 1, .15, .75)) + soft(ramp(snip % 1, .78, 1)))); } },
  { from: 10.2, name: "baste", draw(t) { S.cam = [-240 + 6 * t, 100, 1.72]; S.front = -1e5; S.crease = [10, -9999, 0, 0]; garment({ open: 0, names: ramp(t, -.25, 1.4) * 6, values: ramp(t, .9, 2.0), sewing: ramp(t, .35, 2.45) * 1400 }); } },
  { from: 12.8, name: "let out", draw(t) {
    const o = .035 * out(ramp(t, 1.35, 1.5)) + .965 * heavy(ramp(t, 1.6, 2.3)), push = ROOM * o; S.cam = [mix(-80, 95, heavy(ramp(t, 1.5, 2.4))), 0, mix(1.27, 1.17, heavy(ramp(t, 1.5, 2.4)))]; S.front = -1e5; S.crease = [10, -9999, 0, 0]; S.pull = [17 * (1 - out(ramp(t, 1.35, 1.9))), SEAM, 150, 116];
    garment({ open: o, extra: ramp(t, 2.3, 3.1) }); for (let i = 0; i < 27; i++) { const y = TOP + 25 + i * 29; if (t < 1.5 + .28 * dice(i, 4)) stitch(SEAM - 14, y, SEAM + 14 + push, y + 11, { r: 2.4, z: 13, deep: o ? 0 : 3 }); }
    say("a little", SEAM - 28, ROWY(4) + 18, 64, { on: "chalk", face: HAND, weight: 700, align: "right", part: ramp(t, .25, .65) }); say("room here", SEAM + 28 + push, ROWY(4) + 18, 64, { on: "chalk", face: HAND, weight: 700, part: ramp(t, .7, 1.15) }); } },
  { from: 16.4, name: "press", draw(t) { S.cam = [60 + 14 * t, 60, 1.42]; const x = mix(-760, 1330, ramp(t, 0, 1.5)); S.front = x - 60; S.crease = [10, x, 0, 0]; garment(); thing([x, 70, 16, 500], [0, 0, 0, 0], [...hex("#c4cbc8"), 0], [IRON, 0, 0, 0]); S.iron = [x, 70, 500, 1]; S.steam = [(x - 330 - S.cam[0]) * S.cam[2] + 960, 556, t, 1]; } },
  { from: 17.9, name: "done", draw(t) { S.cam = [95, 0, 1.19 + .008 * t]; garment(); S.steam = [1500, 500, 1.5 + t, .5 * (1 - ramp(t, 0, .7))]; } },
  { from: 19.4, name: "in use", draw(t) { garment({ button: ramp(t, .45, 1.15), eel: 2 * ramp(t, 1.55, 2.15) }); const go = heavy(ramp(t, .9, 2.0)), T = [mix(HOLE.x - 120, COLS.paid - 90, go) + ROOM, mix(HOLE.y + 66, ROWY(2) - 80, go), 14]; S.cam = [T[0] - 60, T[1] + 10, 1.5]; S.wide = [T[0] - 300, T[1] + 100, .8]; S.low = [...T, 760]; S.eye = [.62, .7 - .03 * t, .36, 13]; } },
  { from: 21.8, name: "size", draw(t) { const back = heavy(ramp(t, 1.1, 2.1)); S.cam = [0, mix(6, 50, back), mix(1.78, 1.52, back) + .008 * t]; sheetOf({ seed: 5 }); tag(MUSTARD);
    woven("Buttonhole", -366, -112, 92, { face: SCRIPT, weight: 700, bold: 2 }); woven("SIZE", 372, -122, 38, { space: 9, align: "right" }); woven("Dora and Finn", -368, 26, 112); woven("Tailors of small software", -364, 104, 46); woven("Do not tumble dry", -364, 162, 46);
    say("take in after the summer", -404, 322, 79, { on: "chalk", face: HAND, weight: 700, part: ramp(t, 2.1, 3.0) }); } },
];
// The paper pattern: the tool as a drawing, with the marks a dressmaker knows.
function pattern(dx, dy, lift) {
  const x = MID + dx, y = dy; piece(2, x, y, RIGHT - LEFT + 24, LOW - TOP + 24, { z: 3 + 95 * lift, more: lift, seed: 6, turn: -.05 * lift });
  draw("print", (g) => { g.translate(x, y); g.rotate(-.05 * lift); g.translate(-MID, 0); const R = (a, b, w, h, r = 0) => { g.beginPath(); g.roundRect(a, b, w, h, r); g.stroke(); }, L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); }, T = (s, a, b, size, al = "left", w = 500) => { g.font = `${w} ${size}px Futura`; g.textAlign = al; g.fillText(s, a, b); };
    g.lineWidth = 3.4; R(LEFT, TOP, RIGHT - LEFT, LOW - TOP); g.lineWidth = 2; g.setLineDash([13, 8]); R(LEFT + 14, TOP + 14, RIGHT - LEFT - 28, LOW - TOP - 28); L(SEAM, TOP, SEAM, LOW); g.setLineDash([]);
    T("Boats", LEFT + 42, -270, 100, "left", 700); R(-222, -348, 300, 104, 8); T("search", -200, -282, 40); T("Open", HOLE.x - 95, -285, 44, "right"); R(HOLE.x - 62, -304, 124, 8, 4); g.beginPath(); g.arc(HOLE.x, -300, 52, 0, TAU); g.setLineDash([7, 6]); g.stroke(); g.setLineDash([]);
    for (const [s, a] of [["Boat", LEFT + 42], ["Out", COLS.out], ["Back", COLS.back], ["Paid", COLS.paid]]) T(s, a, -160, 36, a === LEFT + 42 ? "left" : "center"); for (let k = 0; k < 5; k++) { L(LEFT + 40, LINE(k), RIGHT - 40, LINE(k)); R(LEFT + 42, ROWY(k) - 31, 186, 62, 3); }
    for (const [a, b, c] of [[LEFT, ROWY(1), 1], [LEFT, ROWY(3), 1], [RIGHT, ROWY(1), -1], [RIGHT, ROWY(3), -1]]) { g.beginPath(); g.moveTo(a, b - 13); g.lineTo(a + 20 * c, b); g.lineTo(a, b + 13); g.fill(); }
    T("TABLE", -98, 40, 74, "center", 700); T("cut 1", -98, 92, 44, "center"); L(-98, 130, -98, 330, -98, 130, -108, 152, -98, 130, -88, 152, -98, 330, -108, 308, -98, 330, -88, 308); T("grain", -80, 246, 34); T("seam allowance 14 px", LEFT + 60, LOW - 28, 34); }, 2);
}

stage.draw((time) => { S = fresh(); const now = SHOTS.findLast((s) => time >= s.from - 1e-6); now.draw(time - now.from); paint(time); });
