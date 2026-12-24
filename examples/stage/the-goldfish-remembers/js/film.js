const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };

// ---------------------------------------------------------------- what is thought, and when

const FACE = "Iowan Old Style";
const LAPS = 0, CLOSE = 4.9, CHAT = 6.7, BACK_AT = 13.4, FACE_ON = 18.9, NAMED = 22.1;
const SAYS = [
  { at: .8, till: 2.5, rows: ["Oh, a castle."] },
  { at: 3.8, till: CLOSE, rows: ["Oh, a castle."] },
  { at: 5.5, till: CHAT, rows: ["Oh, a castle."] },
  { at: 14.8, till: 16.3, rows: ["The castle. Again."] },
  { at: 16.5, till: FACE_ON, rows: ["You said you like it", "on the left."] },
  { at: 19.9, till: NAMED, rows: ["Anyway,", "how was the", "driving test?"], size: 84 },
  { at: NAMED, till: 99, rows: ["Anyway"], size: 84 },
  { at: NAMED + .5, till: 99, rows: ["Memory for assistants."], size: 42, down: 74 },
  { at: NAMED + 1.3, till: 99, rows: ["Goldfish were never the problem."], size: 42, down: 130 },
];
// The same thing on a screen. Three days, three times the same hello; then the switch.
const HELLO = "Hello. Who are you?", DAYS = [
  { day: "Monday", at: CHAT, reply: "Nora. My driving test is on Friday.", after: .75 },
  { day: "Tuesday", at: 8.55, reply: "Nora. I like the castle on the left.", after: .65 },
  { day: "Wednesday", at: 10.4, reply: "Still Nora.", after: .6 },
], CLICK = 11.8, KEPT = ["Nora", "Driving test, Friday", "Likes the castle on the left"];

// ---------------------------------------------------------------- the shots: from, eye, what it looks at, how wide

const SHOTS = [
  { from: LAPS, eye: [-.62, .92, 6.1], to: [-.62, -.02, 0], wide: 25 },
  { from: CLOSE, eye: [-2.1, .50, 3.6], to: [-.52, -.14, 0], wide: 24 },
  { from: BACK_AT, eye: [-.62, .92, 6.1], to: [-.62, -.02, 0], wide: 25 },
  { from: FACE_ON, eye: [-.86, .18, 3.2], to: [-.86, .0, 0], wide: 25 },
];

const LEN = .46;
// ---------------------------------------------------------------- the fish: where it is, which way it looks, how it moves

// Round and round: a is the angle on its way, a quarter turn is right in front. It dips in front of the castle.
function lap(a, more = {}) {
  const at = (a) => { const c = Math.cos(a), s = Math.sin(a), near = ((a - 1.95 + Math.PI) % TAU + TAU) % TAU - Math.PI; return [.03 + .50 * c, .10 - .18 * Math.exp(-near * near / .7), .03 + .44 * s]; };
  const p = at(a), q = at(a + .01), d = q.map((x, i) => (x - p[i]) / .01), long = Math.hypot(...d);
  return { at: p, yaw: Math.atan2(d[2], d[0]), pitch: Math.asin(d[1] / long) * .8, bend: .82, swim: a * 6.2, amp: .8, ...more };
}
// Once round takes LAP seconds. It dawdles in front of the castle and hurries behind it. ROUND holds the time for each angle.
const LAP = 3.05, PASS = 2.12, ROUND = [0]; for (let i = 0; i < 360; i++) ROUND.push(ROUND[i] + 1 / (1 - .42 * Math.cos((i + .5) / 360 * TAU - PASS)));
const angle = (time) => { const n = Math.floor(time / LAP), x = (time / LAP - n) * ROUND[360], i = ROUND.findLastIndex((v) => v <= x); return TAU * (n + (i + (x - ROUND[i]) / ((ROUND[i + 1] ?? 1e9) - ROUND[i])) / 360); };
const passes = ROUND[Math.round(PASS / TAU * 360)] / ROUND[360] * LAP;      // seconds from the start of a lap to the castle
function swim(time, more) { const a = angle(time); return lap(a, { swim: a * 5.4 + time * 3, mouth: .35 + .35 * Math.sin(time * 5.2), flap: Math.sin(time * 8.5), ...more }); }
function pose(t) {
  if (t < CLOSE) return swim(t - .8 + passes + LAP);
  if (t < CHAT) return swim(t - 5.75 + passes + LAP);
  if (t < FACE_ON) {
    // This time it slows down, and stands there.
    const T = t - BACK_AT, stop = 1.55, run = T < stop ? T - T * T / (2 * stop) * .97 : stop * .515 + (T - stop) * .03, p = swim(run * 1.25 + passes - .97 + LAP), still = soft(T / stop), look = soft((t - 16.4) / .9);
    return { ...p, at: p.at.map((x, i) => x + still * [.0, .012 * Math.sin(t * 2.1), .03 * look][i]), bend: mix(p.bend, -.25 * look * (1 - soft((t - 17.3) / .8)), still), amp: mix(p.amp, .22, still), swim: p.swim + T * 2.2, yaw: p.yaw - .75 * look, flap: Math.sin(t * 6.2), mouth: .35 + .35 * Math.sin(t * 3.4) };
  }
  const T = t - FACE_ON, turn = soft(T / 1.1);
  return { at: [-.10 + .10 * (1 - turn), .06 + .012 * Math.sin(t * 2), .36 + .16 * turn], yaw: mix(2.9, 1.66, turn) + .05 * Math.sin(t * 1.7), pitch: .02 * Math.sin(t * 1.3), bend: .9 * (1 - turn) * soft(T / .3 + .4) + .12 * Math.sin(t * 1.7), amp: .3, swim: t * 5.5, flap: Math.sin(t * 6.4), mouth: .4 + .4 * Math.sin(t * 3.6) };
}
// Whenever it thinks something, a few bubbles leave its mouth.
function bubbles(t) {
  const all = [];
  for (const s of SAYS.filter((s) => !s.down && s.at !== NAMED)) for (let k = 0; k < 3; k++) {
    const from = s.at + [.0, .16, .5][k], age = t - from; if (age < 0 || (s.at < CHAT) !== (t < CHAT) || (s.at < CLOSE) !== (t < CLOSE) || (s.at < FACE_ON) !== (t < FACE_ON)) continue;
    const p = pose(from), nose = LEN * .37, y = p.at[1] + Math.sin(p.pitch) * nose - .015 + age * (.26 + .05 * k), r = [.017, .010, .013][k];
    if (y < .40 - r) all.push([p.at[0] + Math.cos(p.yaw) * nose + .012 * Math.sin(age * 9 + k), y, p.at[2] + Math.sin(p.yaw) * nose + .012 * Math.cos(age * 8 + k * 2), r]);
  }
  while (all.length < 6) all.push([0, 9, 0, 0]); return all.slice(0, 6).flat();
}
function frame({ at, yaw, pitch, roll = 0, bend, swim, amp, mouth, flap }) {
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const F = [c * cp, sp, s * cp], S = [-s, 0, c], U = [S[1] * F[2] - S[2] * F[1], S[2] * F[0] - S[0] * F[2], S[0] * F[1] - S[1] * F[0]], cr = Math.cos(roll), sr = Math.sin(roll);
  const U2 = U.map((u, i) => u * cr + S[i] * sr), S2 = S.map((x, i) => x * cr - U[i] * sr);
  return { fp: at, fm: [...F, ...U2, ...S2], fw: [bend, amp, swim, mouth], ff: flap };
}

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("this page needs WebGL 2 with fractions");
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
const HEAD = "#version 300 es\nprecision highp float; precision highp int;\n", ALL = `${HEAD} out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`;
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name: full, type } = gl.getActiveUniform(p, i), name = full.replace("[0]", ""), at = gl.getUniformLocation(p, name); set[name] = (v) => type === gl.SAMPLER_2D ? gl.uniform1i(at, v) : type === gl.FLOAT_MAT3 ? gl.uniformMatrix3fv(at, false, v) : name === "bubble" ? gl.uniform4fv(at, v) : [v].flat().length === 1 ? gl.uniform1f(at, [v].flat()[0]) : gl[`uniform${v.length}f`](at, ...v); }
  return (values) => { gl.useProgram(p); for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit, format = gl.RGBA16F, levels = 1) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); return { frame, w, h, unit };
}

// Sunlight sent through the bowl grain by grain. Each point of a grid is a ray of sun that is bent by glass and water
// and falls on the sill (left half of the board) or on the gravel (right half): that is all a caustic is.
const GRAINS = 700, FALL = 1024, REACH = 3.2;
const sow = program(`${HEAD}${WORLD} out float grain;
    // Where one ray of sun ends: xy on what it falls, z 1 for the sill, 2 for the gravel, 0 for nowhere; w what is left of it.
    vec4 fall(vec2 q, bool all) {
      vec3 x = normalize(cross(SUN, vec3(0, 1, 0))), y = cross(x, SUN), p = x * q.x + y * q.y + SUN * 3., d = -SUN; int medium = 0; float left_ = 1.; bool met = false;
      for (int i = 0; i < 9; i++) {
        float t; int what = next(p, d, t); bool inside = medium != 1 && dot(p, p) < R2 * R2;
        if (inside) {
          float b = (BED - p.y) / d.y; if (b < 0.) b = 1e4; float end = min(t, b), u = 0.;
          if (all) for (int k = 0; k < 40 && u < end; k++) { vec3 a = p + d * u; float f = fish(a), c = castle(a); if (min(f, c) < .003) { if (c < .003 || which < 3) return vec4(0); left_ *= .72; u += .03; } u += max(min(f, c), .006); }
          if (b < t) return vec4((p + d * b).xz, 2, left_);
        }
        if (what == 0) return !met || d.y > -.02 ? vec4(0) : vec4((p + d * ((SILL - p.y) / d.y)).xz, 1, left_);
        p += d * t; if (p.y < SILL) return vec4(0); met = true; vec3 n; cross_(p, d, what, medium, n); left_ *= .955; p += d * 2e-4;
      }
      return vec4(0);
    }
    void main() {
      vec2 g = vec2(gl_VertexID % ${GRAINS}, gl_VertexID / ${GRAINS}), q = ((g + .5) / ${GRAINS}. * 2. - 1.) * 1.06; const float STEP = 2.12 / ${GRAINS}.; gl_Position = vec4(9, 9, 0, 1); gl_PointSize = 1.; grain = 0.;
      if (dot(q, q) > 1.12) return; vec4 f = fall(q, true); if (f.z < .5) return; vec4 a = fall(q + vec2(STEP, 0), false), b = fall(q + vec2(0, STEP), false); bool sill = f.z < 1.5;
      float texel = sill ? ${(REACH / FALL).toFixed(6)} : ${(2 / FALL).toFixed(6)}, wide = max(a.z == f.z ? length(a.xy - f.xy) : 0., b.z == f.z ? length(b.xy - f.xy) : 0.) / texel, real = max(wide * 2.6, 3.), size = min(real, 40.);
      vec3 x = normalize(cross(SUN, vec3(0, 1, 0))), y = cross(x, SUN); grain = f.w * sunlit(x * q.x + y * q.y) * STEP * STEP / (sill ? SUN.y : .80) / (texel * texel) / (real * real * .33); gl_PointSize = size; if (a.z != f.z && b.z != f.z) return;
      vec2 e = sill ? (f.xy - vec2(-1.0, .7)) / ${(REACH / 2).toFixed(3)} : f.xy; if (max(abs(e.x), abs(e.y)) > .97) return; gl_Position = vec4(e.x * .5 + (sill ? -.5 : .5), e.y, 0, 1);
    }`, `${HEAD} in float grain; out vec4 c; void main() { vec2 e = gl_PointCoord * 2. - 1.; c = vec4(grain * exp(-2.2 * dot(e, e))); }`);

const look = program(ALL, `${HEAD}${WORLD} in vec2 at; out vec4 colour;
    uniform sampler2D falls; uniform vec3 eye, right, up, ahead; uniform vec2 jitter; uniform float wide, part;
    const float PI = 3.14159265;
    float sun_on(vec2 xz) { vec2 e = (xz - vec2(-1.0, .7)) / ${(REACH / 2).toFixed(3)}; return max(abs(e.x), abs(e.y)) > .98 ? 0. : textureLod(falls, vec2(e.x * .25 + .25, e.y * .5 + .5), 0.).r; }
    float sun_in(vec2 xz) { return textureLod(falls, vec2(xz.x * .25 + .75, xz.y * .5 + .5), 0.).r; }

    // ---- The room round the bowl. soft: 1 as the lens sees it, far behind the bowl; 0 through the bowl, where it is sharp.
    vec3 garden(vec3 d, float soft_) {
      vec2 q = vec2(d.z / max(d.x, .05), d.y / max(d.x, .05)); float k = mix(1., .0, soft_), hedge = -.12 + .30 * noise(q.xx * vec2(1.3, 1.) + 3.) + .16 * (noise(q.xx * 5. + 9.) - .5) * k, w = mix(.05, .30, soft_);
      vec3 sky = mix(vec3(3.1, 3.25, 3.3), vec3(1.9, 2.5, 3.2), smoothstep(.1, 2.2, q.y)), leaf = mix(vec3(.10, .17, .07), vec3(.62, .72, .34), smoothstep(.25, .75, mix(noise(q * vec2(2.2, 3.1) + 2.), fbm(q * vec2(7., 9.)), .25 + .5 * k))) * (.8 + .5 * smoothstep(-.6, .4, q.y));
      leaf = mix(leaf, vec3(.55, .62, .30), smoothstep(-.35, -.55, q.y)); return mix(leaf, sky, smoothstep(hedge - w, hedge + w, q.y));
    }
    vec3 room(vec3 o, vec3 d, float soft_, bool wet) {
      float t = 1e4; int is = 0; vec3 p;
      float a = (SILL - o.y) / d.y; if (a > 1e-3) { p = o + d * a; if (p.x > ROOM && p.x < PANE && p.z > BACK) { t = a; is = 1; } }
      a = (PANE - o.x) / d.x; if (a > 1e-3 && a < t) { p = o + d * a; if (p.z > BACK - .01) { t = a; is = 2; } }
      a = (BACK - o.z) / d.z; if (a > 1e-3 && a < t) { p = o + d * a; if (p.x < PANE && p.x > ROOM - .3) { t = a; is = 3; } }
      p = o + d * t; float blur = soft_ * .16;
      // The room, in shade: one lit doorway a long way off, a dark picture frame, and nothing one could name.
      vec2 q = vec2(d.x, d.y) / max(abs(d.z), .2); vec3 dark = mix(vec3(.030, .036, .038), vec3(.062, .062, .056), smoothstep(-.35, .3, q.y)); if (d.z < 0.) { dark += vec3(.055, .042, .026) * smoothstep(.030, -.012, abs(q.x + .46) - .040) * smoothstep(.17, .06, q.y); } else { dark = vec3(.05, .05, .052) + vec3(.03) * smoothstep(-.5, .8, d.x); }
      if (is == 0) return dark;
      if (is == 2) {
        float m = panes(p.z, p.y, .02 + blur * .5); vec3 frame = vec3(.40, .41, .40) * (.55 + .45 * smoothstep(-.8, 2., p.y)); if (p.y < -.62) frame = vec3(.52, .50, .46); return mix(frame, garden(d, soft_), m);
      }
      if (is == 3) {
        // The deep side of the window: old plaster, lit along its face, dark towards the room. Its corner is round and soft.
        float edge = smoothstep(ROOM - blur, ROOM + blur + .03, p.x), h = PANE - p.x, f = .5 * (1. - h / sqrt(h * h + 7.)); float wear = fbm(p.xy * 1.7 + 4.) - .45, trowel = fbm(vec2(p.x * 2., p.y * 5.) + 9.) - .45;
        vec3 plaster = vec3(.56, .585, .545) * (1. + .14 * wear + .10 * trowel); vec3 lit = SKY * f * 2.1 * (.72 + .28 * smoothstep(-1.2, 1.6, p.y)) + vec3(.30, .24, .17) * exp(-(p.y - SILL) * 1.1) * .42; vec3 c = plaster * lit * mix(.55, 1., smoothstep(0., .5, p.y - SILL)) * mix(.42, 1., smoothstep(ROOM, .3, p.x));
        return mix(dark, c, edge);
      }
      // The sill: many coats of white paint on wood, brush marks along it, chips at its edge, dust, and a ring where a glass stood.
      float h = PANE - p.x, f = .5 * (1. - h / sqrt(h * h + 24.)), away = mix(1., smoothstep(2.4, .4, abs(p.z - .3)), soft_ * .85), fine = .35 + .65 * away; vec2 u = p.xz;
      float brush = noise(vec2(u.x * 90., u.y * 2.2)) * .6 + noise(vec2(u.x * 230., u.y * 5.) + 5.) * .4, broad = fbm(u * 1.3), blot = fbm(u * 6. + 20.);
      vec3 paint = vec3(.56, .535, .475) * (1. - .10 * (broad - .45) - .10 * (brush - .5) * fine - .08 * (blot - .5));
      float crack = smoothstep(.004, .0, abs(u.x + 1.32 + .012 * (noise(vec2(u.y * 3., 2.)) - .5))) * fine; paint *= 1. - .5 * crack * smoothstep(.3, .6, noise(vec2(u.y * 4., 8.)));
      float rim = u.x - ROOM, chip = smoothstep(.0, .02, .14 * exp(-rim / .06) + .02 - fbm(u * vec2(20., 14.)) * .15 - .02); paint = mix(paint, vec3(.34, .24, .15), chip * .8 * fine);
      float ring = abs(length(u - vec2(-1.33, 1.02)) - .235); paint *= 1. - .14 * smoothstep(.014, .004, ring) * smoothstep(.3, .6, noise(u * 9.)) * fine;
      float slope = (noise(vec2(u.x * 90. + .7, u.y * 2.2)) - noise(vec2(u.x * 90. - .7, u.y * 2.2))) * .22 * fine;
      vec3 light = SKY * f * 1.9 + vec3(.05, .045, .04);
      // The bowl takes the sky from the sill next to it, and all of it under its foot.
      if (p.z > 3.1) { paint *= .5; } float l = length(u), c = l * l + SILL * SILL; light *= 1. - .62 * (-SILL) / (c * sqrt(c)) * .9; float foot = max(l - .436, 0.); light *= 1. - .72 * exp(-foot / .05);
      float b = dot(p, SUN), e = dot(p, p) - b * b; float clear = b < 0. ? smoothstep(.985, 1.015, sqrt(e)) : 1.; if (b < 0.) { vec3 k = p - SUN * (b + sqrt(max(1. - e, 0.))); if (k.y > TOP) clear = max(clear, smoothstep(TOP, TOP + .03, k.y)); }
      float s = sunlit(p) * clear + min(sun_on(u), wet ? .6 : 1e3); light += SUNLIGHT * SUN.y * s * (1. + slope);
      vec3 back_ = paint * light;
      float shine = pow(1. - abs(d.y), 5.) * .55 + .02; vec3 m = vec3(.34, .38, .38) * smoothstep(ROOM, PANE, p.x); back_ += m * shine * (1. - .55 * exp(-foot / .5));
      float lip = smoothstep(.0, .05 + blur * .6, rim); return mix(dark * .8 + back_ * .25, back_, lip);
    }

    // ---- What is in the water, and how it is lit there.
    const vec3 LAMP = normalize(vec3(.54, .80, -.315));       // the sun's way, under water
    float web(vec3 p) { vec2 q = (p.xz - LAMP.xz / LAMP.y * p.y) * 5.5; q += .6 * vec2(noise(q * .9 + now * .5), noise(q * .9 + 9. - now * .4)); float a = abs(noise(q + now * .3) - .5), b = abs(noise(q * 1.3 - now * .25 + 20.) - .5); return .62 + 1.5 * pow(1. - min(1., min(a, b) * 5.), 3.); }
    vec3 around(vec3 n) { float side = dot(n, normalize(vec3(.92, .25, -.25))) * .5 + .5, high = n.y * .5 + .5; return SKY * (.13 + 1.25 * side * side) + vec3(.34, .29, .20) * (1. - high) * .8 + vec3(.10, .13, .13) * high; }
    vec3 mirror(vec3 r) { float w = smoothstep(.30, .62, dot(r, normalize(vec3(.95, .22, -.12)))) * (1. - .8 * smoothstep(.045, .02, abs(r.z + .12))); return vec3(2.6, 2.8, 2.9) * w + vec3(.10, .14, .13) + vec3(.22, .18, .10) * smoothstep(.0, -.8, r.y); }
    vec3 facing(vec3 p, int fromFish) { const float E = .0011; vec2 k = vec2(1, -1); if (fromFish == 1) return normalize(k.xyy * fish(p + k.xyy * E) + k.yyx * fish(p + k.yyx * E) + k.yxy * fish(p + k.yxy * E) + k.xxx * fish(p + k.xxx * E)); return normalize(k.xyy * castle(p + k.xyy * E) + k.yyx * castle(p + k.yyx * E) + k.yxy * castle(p + k.yxy * E) + k.xxx * castle(p + k.xxx * E)); }

    // Scales lie like slates, each over the one behind it. Gives: its number, how near its rim, and where on it.
    vec4 slates(vec2 u) { for (int j = 2; j >= 0; j--) { float x = floor(u.x) - float(j), o = mod(x, 2.) * .5, y = floor(u.y - o) + .5 + o; vec2 e = vec2((u.x - x) / 1.72, (u.y - y) / .62); float r = length(e); if (r < 1.) return vec4(hash(vec2(x, y)), r, e); } return vec4(0, 1, 0, 0); }
    vec3 skin(vec3 p, vec3 d) {
      vec3 n = facing(p, 1), q = along(p); fish(p); int is = which; float s = clamp(q.x, .012, 1.02), v = q.y - axis(s), h = v > 0. ? back(s) : belly(s), w = girth(s), turn = atan(v / h, abs(q.z) / w);
      float sunny = max(dot(n, LAMP), 0.) * web(p), wrap = max(dot(n, LAMP) * .5 + .5, 0.); vec3 r = reflect(d, n);
      if (is == 2) {
        vec3 e = vec3(s - .128, q.y - .040, abs(q.z) - girth(.128) * .93); vec3 g = normalize(e); float l = acos(clamp(dot(g, normalize(vec3(-.34, .06, .93))), -1., 1.)) / 1.25; vec3 iris = mix(vec3(.95, .62, .16), vec3(.55, .22, .04), smoothstep(.55, .95, l)) * (.8 + .4 * noise(vec2(atan(e.y, e.x) * 9., l * 5.)));
        vec3 c = mix(vec3(.006), iris, smoothstep(.60, .67, l)); c = mix(c, vec3(.10, .03, .01), smoothstep(.93, 1.04, l)); return c * (SUNLIGHT * sunny * .5 + around(n)) + mirror(r) * (.035 + .4 * pow(1. - max(dot(-d, n), 0.), 4.)) + SUNLIGHT * 1.2 * pow(max(dot(r, normalize(LAMP + vec3(0, 0, .5))), 0.), 260.);
      }
      float scaled = smoothstep(.27, .31, s + .03 * cos(v * 9.)) * smoothstep(1.03, .97, s); vec4 k = slates(vec2(s * 24., turn * 7.6)); float rim = smoothstep(.62, 1., k.y), row = k.x;
      vec3 S = fm[2] * sign(q.z), T = -fm[0]; n = normalize(n + scaled * (.16 * k.z * T + .20 * k.w * cross(T, n) + (row - .5) * .14 * T)); n = normalize(n + (1. - scaled) * .10 * (vec3(noise(q.xy * 130.), noise(q.zy * 130. + 7.), noise(q.xz * 130. + 3.)) - .5)); r = reflect(d, n); sunny = max(dot(n, LAMP), 0.) * web(p);
      float up_ = smoothstep(-.9, 1.1, turn);
      vec3 c = mix(vec3(1., .30, .022), vec3(.90, .085, .004), up_); c = mix(c, vec3(1., .60, .24), smoothstep(-.35, -1.25, turn)); c = mix(c, vec3(1., .50, .10), .5 * (1. - scaled) * smoothstep(.6, -.5, turn));
      c *= 1. - scaled * .55 * rim * (.6 + .4 * up_); c *= .88 + .24 * mix(noise(vec2(s * 14., turn * 5.)), row, .5 * scaled);
      c *= 1. - .30 * smoothstep(.55, 1.3, turn); c = mix(c, vec3(.80, .055, .004), .55 * smoothstep(.50, .68, fbm(vec2(s * 5. + 2., turn * 1.6 + sign(q.z) * 3.))) * smoothstep(-.7, .2, turn)); c *= 1. - .30 * scaled * smoothstep(.05, .0, abs(turn - .12 - .1 * s)) * step(.4, fract(s * 24.)); float gill = abs(s - .285 - .05 * cos((v + .02) * 9.) + .05); c *= 1. - .45 * smoothstep(.012, .0, gill) * smoothstep(.13, .08, v); c = mix(c, c * vec3(.75, .5, .45), smoothstep(.03, .0, s)); { vec3 e = vec3(q.x - .062, q.y - .022, abs(q.z) - .046); c *= 1. - .75 * exp(-dot(e, e) / .00006); float head = 1. - scaled; c *= 1. - head * .22 * (noise(vec2(s * 95., q.y * 95. + abs(q.z) * 40.)) - .5) - head * .30 * (fbm(vec2(s * 17. + 3., q.y * 13. + abs(q.z) * 9.)) - .45); c = mix(c, vec3(1., .62, .30), .35 * exp(-pow(length(vec2(q.z, q.y + .03)) / .034, 4.)) * step(q.x, .06)); } float lips = length(vec2(q.z, (q.y + .030) * 1.1 - 6. * q.z * q.z)); if (q.x < .02) c *= mix(.05, 1., smoothstep(.45, 1.1, lips / (.010 + .010 * fw.w)));
      float hollow = clamp(.55 + .45 * n.y + .2, .45, 1.); vec3 light = SUNLIGHT * sunny * .62 + around(n) * hollow;
      // Light that went in on one side and comes out red on the other.
      vec3 through = SUNLIGHT * vec3(.55, .10, .012) * pow(1. - abs(dot(n, d)), 2.) * wrap * .55 + SUNLIGHT * vec3(.20, .03, .0) * wrap * .25;
      float f = .05 + .55 * pow(1. - max(dot(-d, n), 0.), 4.), foil = scaled * (.04 + .22 * row * row * row) * (1. - rim) + .035 * (1. - scaled);
      return c * light + through + mirror(r) * (f * .45 + foil * vec3(1., .72, .38)) + SUNLIGHT * vec3(1., .8, .5) * (.10 + .5 * foil) * pow(max(dot(r, LAMP), 0.), 24.) * web(p) + SUNLIGHT * .55 * pow(max(dot(r, LAMP), 0.), 160.);
    }
    // A fin: thin skin between rays that fork on their way out. x: how much it hides, and its light.
    vec4 fin(vec3 p, vec3 d) {
      vec3 n = facing(p, 1), q = along(p); fish(p); int is = which; float r, a, R, many; 
      if (is == 3) { vec3 f = tail(q); r = f.x; a = f.y; R = tailEdge(a); many = 17.; } else if (is == 4) { float sc = clamp(q.x, 0., 1.), top = axis(sc) + back(sc), up_ = q.y - top; r = up_ + .02; a = (q.x - up_ * .55) * 2.6; R = dorsal(q.x - up_ * .55) + .02; many = 14.; }
      else if (is == 5) { float dn = -(q.y - axis(q.x) + belly(q.x)); r = dn + .02; a = (q.x - dn * .8) * 3.; R = .14; many = 13.; } else { vec3 f = is == 6 ? pect(q) : pelv(q); r = length(f.xy); a = atan(f.y, f.x); R = is == 6 ? .215 : .185; many = 15.; }
      float x = clamp(r / max(R, .02), 0., 1.), one = abs(fract(a * many + .06 * sin(r * 40.)) - .5) * 2., two = abs(fract(a * many * 2. + .06 * sin(r * 40.)) - .5) * 2.; float ray = mix(smoothstep(.62, .95, one), smoothstep(.55, .95, two), smoothstep(.35, .6, x));
      float cloth = .30 + .22 * noise(vec2(a * 6., r * 14.)); float veil = mix(.97, .20, smoothstep(.02, .60, x)); float hide = clamp(veil + .42 * ray * (1. - .45 * x) + .22 * smoothstep(.93, 1., x) + .08 * cloth, 0., .96);
      vec3 c = mix(vec3(.95, .13, .006), vec3(1., .44, .11), smoothstep(.05, .8, x)); c = mix(c, vec3(1., .74, .46), .55 * smoothstep(.55, 1., x)); c *= 1. - .35 * ray * (1. - x);
      float across = abs(dot(n, LAMP)); bool behind = dot(n, LAMP) * dot(n, d) > 0.; vec3 light = SUNLIGHT * (.25 + .75 * across) * (behind ? .50 : .42) * web(p) + around(dot(n, d) > 0. ? -n : n) * .75 + around(dot(n, d) > 0. ? n : -n) * .55;
      vec3 l = c * light * .72; float g = pow(1. - abs(dot(n, d)), 3.); return vec4(l + mirror(reflect(d, dot(n, d) > 0. ? -n : n)) * .10 * (1. + 3. * g), hide);
    }
    vec3 stone(vec3 p, vec3 d) {
      vec3 n = facing(p, 0), q = home(p); float y = q.y, a = q.x < -.0 ? atan(q.z, q.x + .115) * .11 : q.x > .09 && q.z < .06 ? atan(q.z + .015, q.x - .155) * .085 : q.x; bool roof = y > .287 && q.x > .03;
      float rows = y / .034, row = floor(rows), br = a / .062 + mod(row, 2.) * .5, joint = min(abs(fract(rows) - .5) * -1. + .5, (abs(fract(br) - .5) * -1. + .5) * 1.8), k = hash(vec2(row, floor(br))); float cut = roof ? 0. : smoothstep(.11, .02, joint + .06 * (noise(vec2(a, y) * 90.) - .5));
      if (roof) { float l = length(q.xz - vec2(.155, -.015)); rows = y / .022; cut = smoothstep(.35, .0, fract(rows)) * .8; k = hash(vec2(floor(rows), floor(atan(q.z + .015, q.x - .155) * 6. + mod(floor(rows), 2.) * .5))); }
      float rough = noise(vec2(a * 160., y * 160.)) - .5, stain = fbm(vec2(a, y) * 9. + 3.); n = normalize(n + vec3(0, -.35, 0) * cut + .22 * rough * vec3(n.z, .5, n.x));
      vec3 c = roof ? vec3(.30, .36, .42) * (.8 + .4 * k) : mix(vec3(.72, .66, .55), vec3(.62, .55, .45), k * .8); c = mix(c, vec3(.80, .76, .68), .6 * smoothstep(.55, .7, noise(vec2(a, y) * 38. + 5.))); { float pit = smoothstep(.62, .80, noise(vec2(a, y) * 120. + 40.)) * smoothstep(.4, .6, noise(vec2(a, y) * 21.)), run = smoothstep(.55, .8, noise(vec2(a * 70., y * 5.))); c *= 1. - .28 * pit - .20 * run * (1. - float(roof)); n = normalize(n + .5 * pit * vec3(0, -1, 0)); if (roof) c = mix(c, vec3(.74, .70, .61), smoothstep(.56, .62, fbm(vec2(a * 14., y * 20.) + 8.))); } c *= 1. - .42 * cut; c = mix(c, vec3(.24, .27, .13), .55 * smoothstep(.36, .80, stain + .22 * smoothstep(.16, .0, y) + .12 * cut)); 
      float shade = 1.; { float u = .02; for (int i = 0; i < 16; i++) { vec3 e = p + n * .004 + LAMP * u; float m = min(castle(e), fish(e) + .002); shade = min(shade, 9. * m / u); if (m < .001) { shade = 0.; break; } u += max(m, .012); if (u > .9) break; } } shade = clamp(shade, 0., 1.);
      float ao = clamp(castle(p + n * .03) / .03, 0., 1.) * .6 + clamp(castle(p + n * .09) / .09, 0., 1.) * .4; float gate = smoothstep(.055, .03, abs(q.x - .03)) * smoothstep(.14, .10, y) * step(q.z, .055); ao *= 1. - .8 * gate;
      return c * (SUNLIGHT * max(dot(n, LAMP), 0.) * shade * web(p) * .62 + around(n) * ao);
    }
    vec3 pebbles(vec3 p, vec3 d) {
      vec2 g = gravel(p.xz); const float E = .003; vec3 n = normalize(vec3(gravel(p.xz - vec2(E, 0)).x - gravel(p.xz + vec2(E, 0)).x, 2. * E, gravel(p.xz - vec2(0, E)).x - gravel(p.xz + vec2(0, E)).x)); float k = fract(g.y * 5.31), m = fract(g.y * 2.17);
      vec3 c = k < .34 ? vec3(.66, .58, .45) : k < .58 ? vec3(.40, .37, .33) : k < .78 ? vec3(.78, .74, .66) : k < .92 ? vec3(.50, .34, .22) : vec3(.20, .21, .20); c *= .75 + .4 * m; c *= .85 + .3 * noise(p.xz * 160. + g.y * 40.); float deep = smoothstep(-.022, .012, g.x); c *= .22 + .78 * deep; c = mix(c, vec3(.16, .22, .07), .35 * smoothstep(.45, .7, fbm(p.xz * 5.)));
      float near = clamp(castle(p + vec3(0, .03, 0)) / .10, 0., 1.); float under = clamp((fish(p + vec3(0, .10, 0)) + .03) / .16, .45, 1.);
      return c * (SUNLIGHT * (.35 + .65 * max(dot(n, LAMP), 0.)) * sun_in(p.xz) * .72 + around(n) * (.35 + .65 * near) * under * .85);
    }
    // The same pebbles where they lie against the glass: seen from the side, wet, packed, dark between them.
    vec3 packed(vec3 p, vec3 d) {
      vec2 u = vec2(atan(p.x, p.z) * .82, p.y * 1.15); const float C = .050; vec2 g = floor(u / C); float best = 1e3, id = 0.; vec2 at_ = vec2(0);
      for (int i = 0; i < 9; i++) { vec2 c = g + vec2(i % 3 - 1, i / 3 - 1); float k = hash(c + 3.), m = hash(c + 57.), a = m * 6.28; vec2 e = u / C - (c + .5 + .6 * (vec2(k, m) - .5)); e = vec2(cos(a) * e.x + sin(a) * e.y, cos(a) * e.y - sin(a) * e.x) * vec2(1., 1.2 + .4 * k); float l = length(e) / (.60 + .18 * hash(c + 11.)) + .10 * noise(e * 5. + k * 30.); if (l < best) { best = l; id = k + 7. * m; at_ = vec2(cos(a) * e.x - sin(a) * e.y, sin(a) * e.x + cos(a) * e.y); } }
      float k = fract(id * 5.31), m = fract(id * 2.17); vec3 s = normalize(p), x = normalize(vec3(s.z, 0, -s.x)), n = normalize(s * (1.1 - best * .6) + x * at_.x * 1.6 + vec3(0, at_.y * 1.6, 0));
      vec3 c = k < .34 ? vec3(.66, .58, .45) : k < .58 ? vec3(.40, .37, .33) : k < .78 ? vec3(.78, .74, .66) : k < .92 ? vec3(.50, .34, .22) : vec3(.20, .21, .20); c *= .7 + .4 * m; c *= .8 + .4 * noise(u * 170. + id * 40.); c *= mix(1., .10, smoothstep(.72, 1.05, best)); c = mix(c, vec3(.13, .19, .05), .5 * smoothstep(.4, .75, fbm(u * 6.)));
      float down = BED - p.y; return c * (around(n) * .75 * exp(-down * 2.6) + SUNLIGHT * .10 * max(dot(n, vec3(.75, .5, .2)), 0.) * smoothstep(-.3, .8, s.x));
    }
    vec3 total, left_;
    // Walks through the water from p to where the next surface is. True if something solid stopped it.
    bool walk(vec3 p, vec3 d, float end) {
      float solid = 1e4; int is = 0; if (p.y < BED + .5 * (gravel(p.xz).x + .012)) { total += left_ * packed(p, d); left_ = vec3(0); return true; }
      if (d.y < 0.) { float a = (BED + .035 - p.y) / d.y, b = (BED - .03 - p.y) / d.y; if (a < end) { a = max(a, 0.); int many = int(clamp((b - a) / .011, 14., 70.)); float st = (b - a) / float(many), was = a; for (int i = 0; i <= many; i++) { float u = a + st * float(i); vec3 q = p + d * u; if (q.y - BED < gravel(q.xz).x || i == many) { float lo = was, hi = u; for (int j = 0; j < 4; j++) { float m = (lo + hi) * .5; q = p + d * m; if (q.y - BED < gravel(q.xz).x) hi = m; else lo = m; } solid = hi; is = 1; break; } was = u; } } }
      vec3 mid = vec3(keep.x, BED + .22, keep.y); float b = dot(mid - p, d), e = dot(mid - p, mid - p) - b * b;
      if (e < .14) { float u = max(b - .38, 0.), stop = min(min(end, solid), b + .38); for (int i = 0; i < 70 && u < stop; i++) { float m = castle(p + d * u); if (m < .0009) { solid = u; is = 2; break; } u += m * .85; } }
      mid = fp - fm[0] * .33 * LEN + fm[2] * .12 * LEN * fw.x; b = dot(mid - p, d); e = dot(mid - p, mid - p) - b * b; const float RR = .98 * LEN;
      if (e < RR * RR) { float w = sqrt(RR * RR - e), u = max(b - w, 0.), stop = min(min(end, solid), b + w); int layers = 0;
        for (int i = 0; i < 110 && u < stop; i++) { vec3 q = p + d * u; float m = fish(q); if (m < .0008) { if (which < 3) { total += left_ * skin(q, d); left_ = vec3(0); return true; } vec4 f = fin(q, d); total += left_ * f.rgb * f.a; left_ *= mix(vec3(1), vec3(1., .42, .12) * .55, f.a) * (1. - f.a * .75); if (++layers > 6) break; u += .012; } else u += m; } }
      for (int i = 0; i < 6; i++) { vec4 k = bubble[i]; if (k.y > 5.) continue; vec3 o = p - k.xyz; float e2 = dot(o, d), g = e2 * e2 - dot(o, o) + k.w * k.w; if (g < 0.) continue; float u = -e2 - sqrt(g); if (u < 0. || u > min(end, solid)) continue;
        vec3 n = normalize(o + d * u); float rim = 1. - abs(dot(n, d)), full = smoothstep(.28, .42, rim); vec3 r = reflect(d, n); total += left_ * (mirror(r) * (.10 + .75 * full) + SUNLIGHT * .6 * pow(max(dot(r, LAMP), 0.), 40.)); left_ *= 1. - .55 * full - .25 * smoothstep(.7, 1., rim); }
      // Specks that hang in the water and catch the sun.
      for (int i = 0; i < 6; i++) { float z = -.55 + .22 * float(i), u = (z - p.z) / d.z; if (u < 0. || u > min(end, solid)) continue; vec3 q = p + d * u; vec2 e = q.xy * 7. + vec2(float(i) * 3.7 + .10 * now, float(i) * 5.1 - .06 * now), g = floor(e); float k = hash(g + float(i) * 13.); if (k > .20) continue; float l = length(e - g - .2 - .6 * vec2(hash(g + 5.), hash(g + 9.))) / 7.; total += left_ * vec3(1.3, 1.25, 1.0) * smoothstep(.0034, .0004, l) * (.10 + 2.2 * k * hash(g + 31.)); }
      if (is > 0 && solid < end) { vec3 q = p + d * solid; total += left_ * (is == 1 ? pebbles(q, d) : stone(q, d)); left_ = vec3(0); return true; }
      return false;
    }
    float glassy(float c, float n) { float r = (n - 1.) / (n + 1.); r *= r; return r + (1. - r) * pow(1. - c, 5.); }
    vec3 seen(vec3 p, vec3 d) {
      total = vec3(0); left_ = vec3(1); int medium = 0; float t; bool first = true;
      for (int i = 0; i < 12; i++) {
        int what = next(p, d, t); bool inside = medium != 1 && dot(p, p) < R2 * R2 * .9999;
        if (medium == 1 && d.y < 0. && (SILL + .02 - p.y) / d.y < t) { total += left_ * vec3(.12, .13, .11); return total; }
        if (medium == 2) { if (walk(p, d, t)) return total; vec3 keepS = exp(-t * vec3(.24, .10, .14)); float shaft = 0.; for (int k = 0; k < 5; k++) { vec3 e = p + d * t * (float(k) + .5 + .5 * jitter.x) / 5.; shaft += web(e * .62) * smoothstep(-.7, .4, e.y) * .2; } total += left_ * (1. - exp(-t * .10)) * (vec3(.34, .42, .36) * .20 + vec3(.54, .56, .40) * (shaft - .55) * .95); left_ *= keepS; }
        if (medium == 1) left_ *= exp(-min(t, .6) * vec3(1.1, .45, .75));
        // The rim: a round lip.
        if (medium == 0) { float a = (TOP - p.y) / d.y; vec3 m = vec3(0); float u = 0., stop = min(t, 9.); float near = dot(-p, d) - 1.2; u = max(near, 0.); bool lip = false; if (abs(p.y + d.y * dot(-p, d) - TOP) < .9) for (int k = 0; k < 40 && u < min(stop, near + 2.6); k++) { vec3 q = p + d * u; float l = length(vec2(length(q.xz) - .728, q.y - TOP)) - .034; if (l < .001) { lip = true; vec2 w = normalize(vec2(length(q.xz) - .728, q.y - TOP)); vec3 n = normalize(vec3(q.x / length(q.xz) * w.x, w.y, q.z / length(q.xz) * w.x)); float c = max(dot(n, -d), 0.), f = glassy(c, 1.5); vec3 e = refract(d, n, 1. / 1.5); e = refract(e, -normalize(n + e * .4 + d * .2), 1.5); if (dot(e, e) < .1) e = reflect(d, n); total += left_ * f * room(q, reflect(d, n), .2, false); left_ *= (1. - f) * vec3(.82, .9, .86); p = q + d * .075; d = normalize(e); break; } u += l; } if (lip) { first = false; continue; } }
        if (what == 0) break;
        p += d * t; vec3 was = d; int from = medium; vec3 n; bool gone = cross_(p, d, what, medium, n); float c = max(dot(n, -was), 0.);
        if (p.y < SILL && medium != 0) { total += left_ * vec3(.10, .10, .09); return total; }
        if (gone && from == 0) { float f = glassy(c, what == 3 ? 1.333 : 1.5); total += left_ * f * min(room(p, reflect(was, n), .25, true), vec3(3.4)); left_ *= 1. - f; }
        else if (gone && what == 2 && first) { float f = medium == 2 ? .005 : .04; total += left_ * f * room(p, reflect(was, n), .25, true); }
        // Marks on the glass: fingers outside, a green film and a line of lime inside.
        if (what == 1) { vec3 s = normalize(p); vec2 u = vec2(atan(s.x, s.z), asin(s.y)); float smear = smoothstep(.50, .78, fbm(u * vec2(2.6, 3.4) + vec2(3., 8.))) * (.5 + .5 * noise(vec2(u.x * 40. + u.y * 26., u.y * 7.))), print = 0.;
          for (int k = 0; k < 5; k++) { vec2 c2 = vec2(.38 + .13 * float(k) - (k == 4 ? 1.1 : 0.), .30 + .05 * sin(float(k) * 2.) - (k == 0 ? .16 : 0.)), e = (u - c2) * vec2(cos(c2.y), 1.); float a = .35 + .2 * float(k); e = vec2(cos(a) * e.x + sin(a) * e.y, cos(a) * e.y - sin(a) * e.x); float o = length(e * vec2(1.35, 1.)); print += smoothstep(.052, .040, o) * (.45 + .55 * sin(length(e * vec2(1.5, 1.) + vec2(.0, .02)) * 1500. + 3. * noise(e * 60.))) * smoothstep(.25, .6, noise(e * 45. + float(k) * 9.)); }
          float m = clamp(.045 * smear + .13 * print, 0., .3); total += left_ * m * vec3(.75, .80, .78) * (.35 + .65 * smoothstep(-.6, .7, s.x)); left_ *= 1. - m * .7; }
        if (what == 2) { vec3 s = normalize(p); vec2 u = vec2(atan(s.x, s.z), p.y); float low = LEVEL - p.y; float film = .42 * smoothstep(.13, .0, low) * step(0., low) * (.3 + .9 * fbm(u * vec2(9., 22.))) + .45 * smoothstep(.12, .0, p.y - BED + .03 * fbm(u * 8.)) * smoothstep(-.10, -.02, p.y - BED) + .05 * fbm(u * 5.); film *= smoothstep(.25, .65, fbm(u * vec2(14., 11.) + 5.)); film = clamp(film, 0., .6);
          total += left_ * film * vec3(.20, .25, .09) * .8; left_ *= 1. - film * vec3(.9, .7, 1.); float lime = low < 0. ? .20 * smoothstep(.006, .0, abs(low + .045 + .004 * noise(vec2(u.x * 9., 1.)))) + .10 * smoothstep(.10, .0, -low) * smoothstep(.5, .8, noise(u * vec2(50., 70.))) : 0.; total += left_ * lime * vec3(.8, .84, .82); left_ *= 1. - lime; }
        p += d * 2e-4; first = false; if (max(left_.r, max(left_.g, left_.b)) < .01) return total;
      }
      return total + left_ * room(p, d, first ? 1. : .08, false);
    }
    void main() {
      vec2 s = (at * vec2(${W}, ${H}) + jitter) / vec2(${W}, ${H}) * 2. - 1.; s.y = -s.y;
      vec3 c = seen(eye, normalize(ahead + right * s.x * wide * 16. / 9. + up * s.y * wide)); colour = vec4(min(c, vec3(9)) * part, part);
    }`);

const develop = program(ALL, `${HEAD} in vec2 at; out vec4 colour; uniform sampler2D film, words; uniform float seed, flat_;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 uv = vec2(at.x, 1. - at.y); vec4 w = texture(words, at); if (flat_ > .5) { colour = vec4(w.rgb, 1); return; }
      vec3 c = textureLod(film, uv, 0.).rgb; w.rgb = pow(w.rgb, vec3(2.2)); c = c * (1. - w.a) + w.rgb * .92 * min(1., w.a * 1.);
      c = c * .90 + textureLod(film, uv, 3.).rgb * .055 + textureLod(film, uv, 5.).rgb * vec3(.055, .045, .040);
      vec2 e = at - .5; c *= 1. - .42 * dot(e, e);
      c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, .90); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      vec2 px = at * vec2(${W}, ${H}); float l = dot(c, vec3(.3, .6, .1)); vec3 g = vec3(hash(px * .73 + seed * 91.7), hash(px * .71 + seed * 17.3), hash(px * .77 + seed * 53.9)) - .5; float big = hash(floor(px / 2.) + seed * 37.1) - .5;
      c += (mix(vec3(g.x), g, .35) + big * .8) * .052 * (.35 + l * (1. - l) * 2.4); colour = vec4(.014 + .97 * c, 1);
    }`);
const film = board(W, H, 0, gl.RGBA16F, 7), falls = board(FALL * 2, FALL, 1), empty = gl.createVertexArray(); gl.bindVertexArray(empty);
const type = new OffscreenCanvas(W, H), ink = type.getContext("2d"), paper = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, paper); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };

// ---------------------------------------------------------------- frame by frame

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const LOOKS = +(new URLSearchParams(location.search).get('looks') ?? 6), SHUTTER = .5 / stage.fps, CASTLE = [-.40, -.14, -.42, 0];
function think(t) {
  ink.fillStyle = "#f3efe4"; ink.textAlign = "left";
  for (const s of SAYS) if (t >= s.at - 1e-4 && t < s.till - 1e-4) { ink.font = `400 ${s.size ?? 58}px "${FACE}"`; s.rows.forEach((r, i) => stage.says(r, () => ink.fillText(r, 150, (t < FACE_ON - 1e-4 ? 560 : 470) + (s.down ?? 0) + i * (s.size ?? 58) * 1.22))); }
}
// The assistant's own page. The newest hello always comes to stand where the fish had its thought.
const INK = "#1b1a17", GREY = "#5d584e", LINE = "#d3cdbf", PAPER = "#f3f0e8", ORANGE = "#e4561b", EVERY = 356;
function screen(t) {
  const say = (text, x, y, size, fill, align = "left") => { ink.font = `400 ${size}px "${FACE}"`; ink.fillStyle = fill; ink.textAlign = align; stage.says(text, () => ink.fillText(text, x, y)); };
  const box = (x, y, w, h, r, fill) => { ink.beginPath(); ink.roundRect(x, y, w, h, r); ink.fillStyle = fill; ink.fill(); };
  ink.fillStyle = PAPER; ink.fillRect(0, 0, W, H);
  const up = DAYS.slice(1).reduce((sum, d) => sum + soft((t - d.at + .30) / .34), 0) * EVERY;
  DAYS.forEach((d, i) => {
    const y = 560 + i * EVERY - up; if (t < d.at - .30) return;
    say(d.day, 150, y - 84, 36, GREY); if (t >= d.at) say(HELLO, 150, y, 58, INK);
    if (t >= d.at + d.after) { ink.font = `400 44px "${FACE}"`; const w = Math.round(ink.measureText(d.reply).width); box(1090 - w - 56, y + 40, w + 56, 84, 14, "#e2ddd0"); say(d.reply, 1090 - 28, y + 40 + 56, 44, INK, "right"); }
  });
  // Where one writes.
  ink.fillStyle = PAPER; ink.fillRect(100, 884, 1050, 196); ink.fillStyle = LINE; ink.fillRect(150, 902, 940, 1); ink.fillRect(1180, 0, 1, H); say("Say something", 150, 984, 40, "#6a655b"); ink.beginPath(); ink.arc(1062, 970, 28, 0, TAU); ink.fillStyle = "#c9c3b5"; ink.fill(); ink.strokeStyle = PAPER; ink.lineWidth = 4; ink.lineCap = ink.lineJoin = "round"; ink.beginPath(); ink.moveTo(1062, 983); ink.lineTo(1062, 958); ink.moveTo(1051, 968); ink.lineTo(1062, 957); ink.lineTo(1073, 968); ink.stroke();
  // What it keeps.
  const on = soft((t - CLICK) / .16); say("Memory", 1270, 560, 58, INK); say(t < CLICK ? "Off" : "On", 1622, 560, 40, t < CLICK ? GREY : INK, "right");
  box(1648, 516, 100, 56, 28, "#b9b3a5"); ink.globalAlpha = on; box(1648, 516, 100, 56, 28, ORANGE); ink.globalAlpha = 1; ink.beginPath(); ink.arc(1676 + 44 * on, 544, 23, 0, TAU); ink.fillStyle = "#fff"; ink.fill();
  if (t < CLICK + .16) say("Nothing yet.", 1270, 650, 40, GREY);
  KEPT.forEach((k, i) => { if (t >= CLICK + .16 + i * .16) { ink.fillStyle = LINE; ink.fillRect(1270, 600 + i * 78, 478, 1); say(k, 1270, 653 + i * 78, 38, INK); } });
  // The hand on it.
  const go = 1 - (1 - ramp(t, CLICK - .95, CLICK - .18)) ** 3; if (t > CLICK - .95) {
    const x = mix(1500, 1706, go), y = mix(1130, 552, go) - 26 * Math.sin(go * Math.PI), press = 1 - .1 * (soft((t - CLICK + .07) / .07) - soft((t - CLICK - .05) / .1));
    ink.save(); ink.translate(x, y); ink.scale(2.1 * press, 2.1 * press); ink.beginPath(); for (const [i, [a, b]] of [[0, 0], [0, 17], [4.2, 13.4], [7.1, 20], [9.9, 18.8], [7.1, 12.4], [12.4, 12.4]].entries()) i ? ink.lineTo(a, b) : ink.moveTo(a, b); ink.closePath(); ink.shadowColor = "rgba(0,0,0,.3)"; ink.shadowBlur = 8; ink.shadowOffsetY = 3; ink.fillStyle = "#111"; ink.fill(); ink.shadowColor = "transparent"; ink.strokeStyle = "#fff"; ink.lineWidth = 1.3; ink.stroke(); ink.restore();
  }
}
const send = () => { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); };
stage.draw((t) => {
  ink.clearRect(0, 0, W, H);
  const chat = t >= CHAT - 1e-4 && t < BACK_AT - 1e-4; if (chat) screen(t); else think(t);
  send(); if (chat) { gl.disable(gl.BLEND); into(null); develop({ film: 0, words: 2, seed: 1, flat_: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); return; }
  const shot = SHOTS.findLast((s) => t >= s.from - 1e-4), { eye } = shot, ahead = unit(shot.to.map((x, i) => x - eye[i])), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const base = { now: t, keep: CASTLE, bubble: bubbles(t) };
  gl.disable(gl.BLEND); into(falls); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  sow({ ...base, ...frame(pose(t + SHUTTER / 2)) }); gl.drawArrays(gl.POINTS, 0, GRAINS * GRAINS);
  into(film); gl.clear(gl.COLOR_BUFFER_BIT);
  for (let i = 0; i < LOOKS; i++) { look({ ...base, ...frame(pose(t + SHUTTER * (i + .5) / LOOKS)), falls: 1, eye, right, up, ahead, wide: Math.tan(shot.wide * Math.PI / 360), part: 1 / LOOKS, jitter: [((i * .7549 + .3) % 1 - .5) * 1.3, ((i * .5698 + .7) % 1 - .5) * 1.3] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); }
  gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.generateMipmap(gl.TEXTURE_2D);
  into(null); develop({ film: 0, words: 2, seed: Math.floor(t * stage.fps + .01) % 97 + 1, flat_: 0 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 3) throw new Error("a black frame");
});
