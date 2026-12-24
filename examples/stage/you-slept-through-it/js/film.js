const W = 1920, H = 1080, TAU = Math.PI * 2, { keys } = stage;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };

// ---------------------------------------------------------------- what the phone says, and when

const FACE = "Superclarendon";
// at, off: when it lights and goes out. clock: what it shows. says: [line, when it comes]. paper, ink: the colours of the screen, which is the lamp;
// lamp: its light where that differs from the paper. then: what replaces the lines, so long after `at`.
const SAYS = [
  { at: -1, off: 3.6, clock: "23:10", paper: "#ffeccd", ink: "#1d2b45", says: [["If the site breaks tonight,", 0], ["Eiderdown gets up.", 0], ["You don’t.", 2.6]] },
  { at: 5.1, off: 7.0, clock: "02:14", paper: "#ff2a17", ink: "#fff3e2", says: [["Checkout is down.", 0]] },
  { at: 7.5, off: 8.6, clock: "02:15", paper: "#ff7605", ink: "#2a1a08", says: [["Found it.", 0]] },
  { at: 9.1, off: 11.0, clock: "02:17", paper: "#ffd91c", ink: "#2a2208", says: [["It was the", 0], ["umbrella coupon.", 0]] },
  { at: 13.1, off: 14.9, clock: "02:19", paper: "#20c763", ink: "#04240f", says: [["Mended, tested, live.", 0]] },
  { at: 16.2, off: 18.3, clock: "02:26", paper: "#1c55ea", lamp: "#3d92ff", ink: "#f2f7ff", says: [["Somebody has bought", 0], ["an umbrella.", 0]] },
  { at: 20.2, off: 21.4, clock: "07:30", paper: "#fffaf0", ink: "#1d2b45", says: [["Alarm.", 0]] },
  { at: 22.7, off: 99, clock: "09:40", paper: "#fffaf0", ink: "#1d2b45", says: [["You slept through it.", 0], ["And the alarm.", 1.3]], then: [2.8, [["Eiderdown has moved", 0], ["your nine o’clock.", 0]]] },
];
const lit = (s, t) => t < s.at ? 0 : t < s.off ? soft((t - s.at) / .10) : Math.exp(-(t - s.off) / .11) * (t < s.off + .8 ? 1 : 0);
// The hour, counted on from midnight, so that 23:10 is -0.83.
const HOUR = [[0, -.8333], [3.7, -.8333], [5.1, 2.2334, "ease-in-out"], [7.1, 2.2334], [7.5, 2.25], [8.7, 2.25], [9.1, 2.2834], [12.1, 2.2834], [13.1, 2.3167], [15.2, 2.3167], [16.2, 2.4334], [18.6, 2.4334], [20.2, 7.5, "cubic-bezier(.45,0,.4,1)"], [21.3, 7.5], [22.7, 9.6667, "cubic-bezier(.45,0,.3,1)"], [28, 9.74]];
const hourAt = (t) => keys(t, HOUR);
const digits = (h) => { const m = Math.floor(((h % 24 + 24) % 24) * 60 + .02); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };

// ---------------------------------------------------------------- the place, in centimetres: x to the right, y up, z towards us

const EYE = [-.35, 18.5, 47], AIM = [-.1, 4.5, 0], WIDE = 21.4;          // where the camera stands, looks, and how wide it sees, in degrees from top to bottom
const unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const YAW = 40 * Math.PI / 180, TILT = 13 * Math.PI / 180, F = [Math.sin(YAW) * Math.cos(TILT), Math.sin(TILT), Math.cos(YAW) * Math.cos(TILT)], U = [Math.cos(YAW), 0, -Math.sin(YAW)], V = cross(F, U);
const PHONE = [-7.5, 5.9, -1.2], GLASS = [3.7, 0, 1.4];
const WALLN = unit([-.70, 0, .714]), WALL0 = [12.2, 0, 3.1];
// The one far lamp: the moon until four, the sun from six.
function sky(h) {
  const moon = soft((4.6 - h) / 1.6), sun = soft((h - 6.4) / 2.4), up = moon > 0 && h < 5 ? 27 + 5 * Math.sin((h + 1) * .5) : mix(8, 20, ramp(h, 6, 9.7)), side = moon > 0 && h < 5 ? 12 + 4 * (h + .83) : mix(12, 21, ramp(h, 6, 9.7));
  const e = up * Math.PI / 180, a = side * Math.PI / 180, way = [Math.cos(a) * Math.cos(e), -Math.sin(e), -Math.sin(a) * Math.cos(e)];
  const day = soft((h - 5.2) / 4);
  return { way, lamp: h < 5 ? [.12, .33, .90].map((x) => x * moon * .42) : mix([7.6, 4.0, 1.9], [7.2, 6.0, 4.3], ramp(h, 6.4, 9.2)).map((x) => x * sun), open: h < 5 ? .44 : mix(.5, .86, sun), slip: h * .9, air: mix([.013, .036, .076], [.50, .60, .74], day).map((x, i) => x + [.17, .06, .05][i] * Math.exp(-(((h - 6.5) / .9) ** 2))), day };
}

const WORLD = `
    const float PI = 3.14159265, HIGH = 11.4, R0 = 2.95, RK = ${((3.75 - 2.95) / 11.4).toFixed(6)}, THICK = .19, BASE = 1.05, DENT = .062;
    uniform vec3 EYE; const vec3 PC = vec3(${PHONE}), PF = vec3(${F}), PU = vec3(${U}), PV = vec3(${V}), GC = vec3(${GLASS}), WN = vec3(${WALLN}), W0 = vec3(${WALL0}), WE = vec3(${[WALLN[2], 0, -WALLN[0]]});
    uniform vec3 way, lamp, air, glow_; uniform float open_, slip, level, shake, now, day, puff, turn, grown;     // the far lamp; the phone's colour; the water
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }
    // How much of the far lamp gets through the blind on its way to p. w: how soft.
    float blind(vec3 p, float w) {
      vec3 h = normalize(cross(vec3(0, 1, 0), way)), v = cross(way, h); float x = dot(p, h), y = dot(p, v) + slip, per = 3.3, k = abs(fract(y / per) - .5) * 2.;
      float slats = smoothstep(open_ + w, open_ - w, k); return slats * smoothstep(-19. , -18.4, x) * smoothstep(17., 16.4, x);
    }

    // ---- The glass: what light meets next. Everything counted from the middle of its foot. Media: 0 air, 1 glass, 2 water.
    float ro(float y) { return R0 + RK * y; }
    int medium_(vec3 p) { float r = length(p.xz); if (p.y <= .02 || p.y >= HIGH || r >= ro(p.y)) return 0; if (p.y > BASE && r < ro(p.y) - THICK) return p.y < level ? 2 : 0; return 1; }
    void cone(vec3 o, vec3 d, float r0, float lo, float hi, int is, inout float t, inout int what) {
      float k = r0 + RK * o.y, a = dot(d.xz, d.xz) - RK * RK * d.y * d.y, b = dot(o.xz, d.xz) - k * RK * d.y, c = dot(o.xz, o.xz) - k * k, e = b * b - a * c; if (e < 0.) return; e = sqrt(e);
      for (int i = 0; i < 2; i++) { float u = (-b + (i == 0 ? -e : e)) / a, y = o.y + d.y * u; if (u > 1e-4 && u < t && y > lo && y < hi) { t = u; what = is; } }
    }
    void disc(vec3 o, vec3 d, float y, float from, float to, int is, inout float t, inout int what) { float u = (y - o.y) / d.y; if (u > 1e-4 && u < t) { float r = length(o.xz + d.xz * u); if (r > from && r < to) { t = u; what = is; } } }
    // 1 outside, 2 inside, 3 foot, 4 rim, 5 the floor inside, 6 the water
    int next(vec3 o, vec3 d, out float t) {
      t = 1e4; int what = 0; cone(o, d, R0, .02, HIGH, 1, t, what); if (what == 0 && medium_(o) == 0 && o.y > .02 && (o.y > HIGH || length(o.xz) > ro(o.y))) { disc(o, d, HIGH, ro(HIGH) - THICK, ro(HIGH), 4, t, what); return what; }
      cone(o, d, R0 - THICK, BASE, HIGH, 2, t, what); disc(o, d, .02, 0., ro(0.), 3, t, what); disc(o, d, HIGH, ro(HIGH) - THICK, ro(HIGH), 4, t, what); disc(o, d, BASE, 0., ro(BASE) - THICK, 5, t, what); disc(o, d, level, 0., ro(level) - THICK, 6, t, what); return what;
    }
    vec3 normal_(vec3 p, int is) {
      float r = length(p.xz), a = atan(p.z, p.x); vec3 out_ = vec3(p.x / r, 0, p.z / r), side = vec3(-out_.z, 0, out_.x);
      if (is < 3) {       // blown, not cast: the wall is not quite even, and it rings when the phone buzzes
        float k = is == 1 ? 1. : .7, s = .030 * sin(a * 5. + 1.7 * sin(p.y * .45)) + .022 * sin(a * 9. - p.y * .5 + 2.) + .012 * sin(a * 17. + p.y * .9), u = .020 * sin(p.y * 1.3 + a * 3.) + .014 * sin(p.y * 2.9 - a * 2. + 1.), much = smoothstep(BASE - .3, BASE + 1., p.y) * smoothstep(HIGH - .6, HIGH - 3.4, p.y);
        s += much * DENT * (sin(a * 14. + p.y * 2.1) + sin(a * 14. - p.y * 2.1)); u += much * DENT * .5 * (sin(a * 14. + p.y * 2.1) - sin(a * 14. - p.y * 2.1));
        s += shake * .030 * sin(a * 2.) * sin(now * 38.) + shake * .018 * sin(a * 8. + 1.) * sin(now * 29.); vec3 n = out_ - vec3(0, RK, 0) + k * (s * side + vec3(0, u, 0));
        if (is == 1) { float e = smoothstep(.55, 0., p.y); n = mix(n, vec3(0, -1, 0) + .25 * out_, e * e * .92); e = smoothstep(HIGH - .16, HIGH, p.y); n = mix(n, vec3(0, 1, 0) + .4 * out_, e * .8); }
        else { float e = smoothstep(BASE + .5, BASE, p.y); n = mix(n, vec3(0, -1, 0), e * e * .9); e = smoothstep(HIGH - .16, HIGH, p.y); n = mix(n, vec3(0, -1, 0) + .4 * out_, e * .8); }
        return normalize(n);
      }
      if (is == 4) { float m = (r - ro(HIGH) + THICK * .5) / (THICK * .5); return normalize(out_ * m * 1.3 + vec3(0, 1, 0)); }
      if (is == 6) {
        float edge = ro(level) - THICK - r, up = 1.4 * exp(-max(edge, 0.) / .13); vec2 q = p.xz * .55 + vec2(now * .12, -now * .08); const float E = .1;
        vec2 s = vec2(noise(q + vec2(E, 0)) - noise(q - vec2(E, 0)), noise(q + vec2(0, E)) - noise(q - vec2(0, E))) / E * .010;
        float ring = shake * .16 * (sin(r * 7.5 - now * 41.) + .6 * sin(r * 4.1 + a * 6. + now * 31.)); return normalize(vec3(-s.x, 1, -s.y) - out_ * (up + ring) );
      }
      return vec3(0, is == 5 ? 1. : -1., 0);
    }
    uniform float bend_;                 // how much more or less this colour is bent
    float index_(int m) { return m == 0 ? 1. : m == 1 ? 1.5 + bend_ : 1.333 + bend_; }
    float glassy(float c, float a, float b) { float r = (a - b) / (a + b); r *= r; return r + (1. - r) * pow(1. - clamp(c, 0., 1.), 5.); }
    // Through a surface, or back from it if the angle is too flat. f: how much is mirrored.
    bool cross_(vec3 p, inout vec3 d, int what, inout int m, out vec3 n, out float f) {
      int to = medium_(p + d * .004); n = normal_(p, what); if (dot(n, d) > 0.) n = -n; f = 0.; if (to == m) return true;
      float a = index_(m), b = index_(to); f = glassy(dot(n, -d), a, b); vec3 r = refract(d, n, a / b); if (dot(r, r) < .5) { d = reflect(d, n); f = 1.; return false; } d = r; m = to; return true;
    }
    // Does the way from p along d meet the glass within end?
    bool hidden(vec3 p, vec3 d, float end) { vec3 o = p - GC; float t = end; int w = 0; cone(o, d, R0, 0., HIGH, 1, t, w); return w > 0; }

    // ---- The phone and its stand.
    float slab(vec3 q, vec3 b, float r, float e) { vec2 a = abs(q.xy) - b.xy + r; float s = length(max(a, 0.)) + min(max(a.x, a.y), 0.) - r; vec2 w = vec2(s, abs(q.z) - b.z) + e; return length(max(w, 0.)) + min(max(w.x, w.y), 0.) - e; }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    vec3 inPhone(vec3 p) { p -= PC; return vec3(dot(p, PU), dot(p, PV), dot(p, PF)); }
    int which;
    float things(vec3 p) {
      vec3 q = inPhone(p); float d = slab(q, vec3(7.75, 3.72, .41), .95, .16); which = 1;
      vec3 fh = normalize(vec3(PF.x, 0, PF.z)), s = p - vec3(PC.x, 0, PC.z); vec3 k = vec3(dot(s, PU), s.y, dot(s, fh)); if (k.y > 5.) return min(d, k.y - 4.2);
      float foot = slab(k.xzy - vec3(0, -.9, .78), vec3(3.3, 3.0, .76), 2.6, .3), back = slab(q - vec3(0, -1.6, -1.05), vec3(2.3, 2.6, .45), 1.0, .3); foot = smin(foot, max(back, .3 - p.y), .9);
      float lip = slab(k.xzy - vec3(0, 1.35, 1.55), vec3(2.2, .32, .55), .3, .25); foot = smin(foot, lip, .5); if (foot < d) { d = foot; which = 2; } return d;
    }
    // A pair of spectacles, folded, lying on their arms.
    float rod(vec3 p, vec3 a, vec3 b) { vec3 e = p - a, f = b - a; return length(e - f * clamp(dot(e, f) / dot(f, f), 0., 1.)); }
    vec3 inSpecs(vec3 p) { p -= vec3(-3.4, 0, 8.3); const float c = .940, s = .342; p = vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); p.y -= .85; const float a = .5, b = -.866; return vec3(p.x, a * p.y + b * p.z, a * p.z - b * p.y); }
    vec3 facingLens(vec3 n) { const float a = .5, b = -.866, c = .940, s = .342; vec3 q = vec3(n.x, a * n.y - b * n.z, a * n.z + b * n.y); return vec3(c * q.x - s * q.z, q.y, s * q.x + c * q.z); }
    float specs(vec3 p) {       // two rims leaning back, a bridge, and the arms folded behind them
      vec3 q = inSpecs(p), m = vec3(abs(q.x) - 2.35, q.yz); float r = length(m.xy * vec2(1., 1.07)) - 1.62, d = length(vec2(r, m.z)) - .085;
      vec3 b = vec3(q.x, q.y - .45 + .35 * q.x * q.x, q.z - .1); d = min(d, max(length(b.yz) - .075, abs(q.x) - .82)); d = min(d, rod(vec3(abs(q.x), q.yz), vec3(3.92, .55, 0), vec3(4.25, .6, -.25)) - .10);
      d = min(d, rod(q, vec3(-4.25, .6, -.3), vec3(3.2, -.2, -.62)) - .075); d = min(d, rod(q, vec3(4.25, .6, -.3), vec3(-3.2, .1, -.95)) - .075); return d;
    }
    vec3 facing_(vec3 p) { const vec2 e = vec2(.004, -.004); return normalize(e.xyy * things(p + e.xyy) + e.yyx * things(p + e.yyx) + e.yxy * things(p + e.yxy) + e.xxx * things(p + e.xxx)); }
    vec3 facingS(vec3 p) { const vec2 e = vec2(.012, -.012); return normalize(e.xyy * specs(p + e.xyy) + e.yyx * specs(p + e.yyx) + e.yxy * specs(p + e.yxy) + e.xxx * specs(p + e.xxx)); }
    float reachS(vec3 o, vec3 d, float end) { vec3 m = o - vec3(-3.4, 1.4, 8.3); float b = dot(m, d), c = dot(m, m) - 22., e = b * b - c; if (e < 0.) return 1e4; e = sqrt(e); float t = max(-b - e, 0.), stop = min(end, -b + e); for (int i = 0; i < 60 && t < stop; i++) { float s = specs(o + d * t); if (s < .0012) return t; t += s; } return 1e4; }
    float reach_(vec3 o, vec3 d, float end) {     // where a ray meets them, or 1e4
      vec3 m = o - vec3(PC.x, 4.6, PC.z); float b = dot(m, d), c = dot(m, m) - 84., e = b * b - c; if (e < 0.) return 1e4; e = sqrt(e); float t = max(-b - e, 0.), stop = min(end, -b + e);
      for (int i = 0; i < 80 && t < stop; i++) { float s = things(o + d * t); if (s < .002) return t; t += s * .9; } return 1e4;
    }

    // ---- Two maps of what falls where: the table below, the wall above it.
    const float TS = 36.; const vec2 TO = vec2(-15.5, -21.), WO = vec2(-32.5, -1.), WS = vec2(40., 25.), PART = vec2(1600. / 2600., 1.);
    vec2 onTable(vec2 xz) { return (xz - TO) / TS; }
    vec2 onWall(vec3 p) { return vec2(dot(p - W0, WE) - WO.x, p.y - WO.y) / WS; }`;

// ---------------------------------------------------------------- the graphics card

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("EXT_float_blend")) throw new Error("this page needs WebGL 2 with fractions");
const HEAD = "#version 300 es\nprecision highp float; precision highp int;\n", ALL = `${HEAD} out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = p; gl_Position = vec4(p * 2. - 1., 0, 1); }`;
function program(vertex, fragment) {
  const p = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const e = gl.getShaderInfoLog(s), n = e.match(/ERROR: 0:(\d+)/)?.[1]; throw new Error(e + (text.split("\n")[n - 1] ?? "").slice(0, 300)); } gl.attachShader(p, s); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const set = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i), at = gl.getUniformLocation(p, name); set[name] = (v) => type === gl.SAMPLER_2D ? gl.uniform1i(at, v) : Array.isArray(v) ? gl[`uniform${v.length}f`](at, ...v) : gl.uniform1f(at, v); }
  return (values) => { gl.useProgram(p); for (const k in values) set[k]?.(values[k]); };
}
function board(w, h, unit, levels = 1, format = gl.RGBA16F) {
  const texture = gl.createTexture(), frame = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); return { frame, w, h, unit };
}
const into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.frame ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
// Nothing here is drawn in one go. Work is handed over in portions, one pixel is read back after each (which waits until it is done), and the
// portions grow or shrink until one takes about 80 ms: a graphics card that is held for long is taken away from everybody.
const clock_ = () => Performance.prototype.now.call(performance), GO = 80, share = {}, one4 = new Float32Array(4), byte4 = new Uint8Array(4);
function portions(name, all, least, draw, screen) {
  let many = share[name] ?? least; for (let a = 0; a < all;) { const b = Math.min(all, a + many), start = clock_(); draw(a, b); screen ? gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, byte4) : gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, one4); const k = GO / Math.max(clock_() - start, 1); if (b - a === many || k < 1) many = Math.max(least, Math.floor(many * Math.min(3, k))); a = b; } share[name] = Math.min(many, all);
}
function strips(name, b, bytes = !b) { const w = b?.w ?? W, h = b?.h ?? H; gl.enable(gl.SCISSOR_TEST); portions(name, h, 8, (from, to) => { gl.scissor(0, from, w, to - from); gl.drawArrays(gl.TRIANGLES, 0, 3); }, bytes); gl.disable(gl.SCISSOR_TEST); }

// The paint of table and wall, drawn once.
const coat = program(ALL, `${HEAD}${WORLD} in vec2 at; out vec4 c;
    vec3 table(vec3 p, out float dy) {
      vec2 u = p.xz; float c = .82, s = .57; u = vec2(c * u.x + s * u.y, c * u.y - s * u.x);          // the boards lie along the wall
      float brush = noise(vec2(u.x * .9, u.y * 26.)) * .6 + noise(vec2(u.x * 2.2, u.y * 70.) + 5.) * .4, broad = fbm(u * .22), blot = fbm(u * 1.3 + 20.); vec3 a = vec3(.66, .72, .73) * (1. - .16 * (broad - .45) - .10 * (brush - .5) - .07 * (blot - .5));
      float seam = abs(u.y - 7.1 - .02 * sin(u.x)), cut = smoothstep(.07, .02, seam); a *= 1. - .72 * cut; dy = (noise(vec2(u.x * .9, u.y * 26. + .8)) - noise(vec2(u.x * .9, u.y * 26. - .8))) * .05 + (blot - .5) * .02;
      float ring = abs(length(p.xz - vec2(-.3, 8.6)) - 2.95 - .03 * noise(p.xz * 2.)); a *= 1. - .10 * smoothstep(.13, .05, ring) * smoothstep(.25, .6, noise(p.xz * 1.1 + 3.));
      return a;
    }
    vec3 wall(vec3 p) {
      vec2 u = vec2(dot(p - W0, WE), p.y); float roll = noise(u * vec2(9., 9.)) * .5 + noise(u * 21.) * .5, broad = fbm(u * .13 + 5.), wave = fbm(u * .55 + 11.);
      vec3 a = vec3(.90, .60, .27) * (1. + .16 * (broad - .45) + .09 * (wave - .45) + .05 * (roll - .5)); return a;
    }
    float grainy(vec3 p) { vec2 u = vec2(dot(p - W0, WE), p.y); return 1. + .16 * (noise(u * 9. + vec2(.25, 0)) - noise(u * 9. - vec2(.25, 0))) + .22 * (noise(u * 21. + vec2(.3, .1)) - noise(u * 21. - vec2(.3, .1))) + .5 * (fbm(u * .7 + vec2(.12, 0)) - fbm(u * .7 - vec2(.12, 0))); }
    void main() {
      if (at.y < PART.x) { vec2 q = TO + vec2(at.x, at.y / PART.x) * TS; float dy; c.rgb = table(vec3(q.x, 0, q.y), dy); c.a = .5 + dy * 5.; }
      else { vec2 q = WO + vec2(at.x, (at.y - PART.x) / (1. - PART.x)) * WS; vec3 p = W0 + WE * q.x; p.y = q.y; c = vec4(wall(p), grainy(p) * .5); }
    }`);

// What falls straight on table and wall: the far lamp through the blind, the screen as a wide lamp; not through the glass.
const fall = program(ALL, `${HEAD}${WORLD} in vec2 at; out vec4 c; uniform float phone;
    void main() {
      vec3 p, n; if (at.y < PART.x) { vec2 q = TO + vec2(at.x, at.y / PART.x) * TS; p = vec3(q.x, 0, q.y); n = vec3(0, 1, 0); } else { vec2 q = WO + vec2(at.x, (at.y - PART.x) / (1. - PART.x)) * WS; p = W0 + WE * q.x; p.y = q.y; n = WN; }
      c = vec4(0, 0, 0, 1); if (at.y < PART.x && dot(p - W0, WN) < -.3) return;
      float near = length(p.xz - vec2(-1., 11.)), sum = 0.;
      if (phone < .5) {
        float face = max(dot(n, -way), 0.), l = face > 0. ? blind(p, .13) : 0.; if (l < .001) return; float s = 0.; vec3 x = normalize(cross(way, vec3(0, 1, 0))), y = cross(x, way);
        for (int i = 0; i < 6; i++) { float a = float(i) * 1.047 + .3; s += hidden(p, normalize(-way + (x * cos(a) + y * sin(a)) * .006), 99.) ? 0. : 1. / 6.; } if (s < .001) return;
        float g = 1.; vec3 e = vec3(PC.x, 4.6, PC.z) - p; float b = dot(e, -way); if (b > -9. && dot(e, e) - b * b < 100.) { float t = max(.15, b - 10.); for (int i = 0; i < 34; i++) { float m = things(p - way * t); g = min(g, .5 + .5 * m / (.012 * t + .02)); if (g < 0. || t > b + 10.) break; t += clamp(m, .08, 3.); } }
        e = vec3(-3.4, 1.4, 8.3) - p; b = dot(e, -way); if (g > 0. && b > -5. && dot(e, e) - b * b < 27.) { float t = max(.1, b - 5.2); for (int i = 0; i < 40 && t < b + 5.2; i++) { float m = specs(p - way * t); g = min(g, .5 + .5 * m / (.010 * t + .01)); if (g < 0.) break; t += clamp(m, .05, 2.); } }
        g = clamp(g, 0., 1.); sum = face * l * s * g * g * (3. - 2. * g);
      } else {
        for (int i = 0; i < 12; i++) { vec3 q = PC + PF * .42 + PU * (float(i % 4) - 1.5) * 3.6 + PV * (float(i / 4) - 1.) * 2.3, e = q - p; float l2 = dot(e, e), l = sqrt(l2); e /= l; float k = max(dot(PF, -e), 0.) * max(dot(n, e), 0.) / l2; if (k <= 0. || hidden(p, e, l)) continue;
          if (at.y < PART.x && near < 8.) { float t = .1, g = 1.; for (int j = 0; j < 22 && t < 12.; j++) { float m = specs(p + e * t); g = min(g, m * 14.); if (g < .05) break; t += clamp(m, .06, 2.); } k *= clamp(g, 0., 1.); } sum += k / 12.; }
      }
      c = vec4(sum, 0, 0, 1);
    }`);

// The same light, sent through the glass grain by grain. A grid of rays leaves the lamp; each is bent by glass and water and lands
// on the table or on the wall as a soft spot, as large as its share has been spread: that is all a caustic is.
const ACROSS = 320, UPWARD = 480;
const sow = program(`${HEAD}${WORLD} uniform float phone; uniform vec3 tint; flat out vec3 grain;
    vec3 from, to_; float share;
    void start(vec2 q, out vec3 p, out vec3 d) {
      if (phone > .5) { from = PC + PF * .42; vec3 mid = GC + vec3(0, HIGH * .5, 0), f = normalize(mid - from), x = normalize(cross(f, vec3(0, 1, 0))), y = cross(x, f); vec3 e = mid - f * 4.2 + x * q.x * 4.1 + y * q.y * 6.5; d = normalize(e - from); p = e; float l = length(e - from); share = max(dot(d, PF), 0.) * dot(d, f) / (l * l) * 4. * 4.1 * 6.5; }
      else { vec3 mid = GC + vec3(0, HIGH * .5, 0), x = normalize(cross(way, vec3(0, 1, 0))), y = cross(x, way); p = mid - way * 20. + x * q.x * 4.1 + y * q.y * 8.; d = way; share = 4. * 4.1 * 8. * blind(p, .13); vec3 b = p - PC; vec3 o = vec3(dot(b, PU), dot(b, PV), dot(b, PF)), e = vec3(dot(d, PU), dot(d, PV), dot(d, PF)); vec3 h = o - e * (o.z / e.z); if (abs(h.x) < 7.7 && abs(h.y) < 3.7) share = 0.; }
    }
    // Where one ray ends: xy on its map, z 1 for the table and 2 for the wall, 0 for nowhere; w what is left of it.
    vec4 land(vec2 q) {
      vec3 p, d; start(q, p, d); p -= GC; int m = 0; float left_ = 1., t; bool met = false;
      for (int i = 0; i < 12; i++) {
        int what = next(p, d, t);
        if (what == 0) { if (!met) return vec4(0); p += GC; float a = -p.y / d.y, b = dot(W0 - p, WN) / dot(d, WN); if (a < 0.) a = 1e4; if (b < 0.) b = 1e4; if (min(a, b) > 90.) return vec4(0); vec3 e = p + d * min(a, b); return a < b ? vec4(e.xz, 1, left_) : vec4(dot(e - W0, WE), e.y, 2, left_); }
        p += d * t; met = true; vec3 n; float f; bool on = cross_(p, d, what, m, n, f); if (on) left_ *= 1. - f; p += d * 3e-4;
        if (what == 3 && m == 0) return vec4(p.xz + GC.xz, 1, left_);
      }
      return vec4(0);
    }
    void main() {
      vec2 g = vec2(gl_VertexID % ${ACROSS}, gl_VertexID / ${ACROSS}), n = vec2(${ACROSS}., ${UPWARD}.), q = (g + .5) / n * 2. - 1.; gl_Position = vec4(9, 9, 0, 1); gl_PointSize = 1.; grain = vec3(0);
      vec4 f = land(q); if (f.z < .5) return; float w = f.w * share / (n.x * n.y); if (w <= 0.) return; vec4 a = land(q + vec2(2. / n.x, 0)), b = land(q + vec2(0, 2. / n.y)); if (a.z != f.z && b.z != f.z) return;
      bool table = f.z < 1.5; vec2 per = table ? vec2(1600. / TS) : vec2(1600., 1000.) / WS;
      float wide = max(a.z == f.z ? length(a.xy - f.xy) : 0., b.z == f.z ? length(b.xy - f.xy) : 0.) * per.x, real = max(wide * 2.6, 3.6), size = min(real, 60.);
      vec2 e = table ? onTable(f.xy) : (f.xy - WO) / WS; if (e.x < .02 || e.x > .98 || e.y < .02 || e.y > .98) return;
      grain = tint * w * per.x * per.y / (real * real * .33); gl_PointSize = size; e.y = table ? e.y * PART.x : PART.x + e.y * (1. - PART.x); gl_Position = vec4(e * 2. - 1., 0, 1);
    }`, `${HEAD} flat in vec3 grain; out vec4 c; void main() { vec2 e = gl_PointCoord * 2. - 1.; float k = exp(-2.2 * dot(e, e)); c = vec4(grain * (k - .11), 0); if (dot(e, e) > 1.) c = vec4(0); }`);

const look = program(ALL, `${HEAD}${WORLD} in vec2 at; out vec4 colour;
    ${QUILT} uniform sampler2D falls, fromSky, fromPhone, screen, coats; uniform vec3 right, up, ahead, face_; uniform float wide; vec2 jitter;
    vec3 fell(vec2 e, bool table) { if (e.x < .003 || e.x > .997 || e.y < .003 || e.y > .997) return vec3(0); vec2 u = vec2(e.x, table ? e.y * PART.x : PART.x + e.y * (1. - PART.x)); return textureLod(falls, u, 0.).rgb + lamp * textureLod(fromSky, u, 0.).r + glow_ * textureLod(fromPhone, u, 0.).r; }
    // What is behind us: a dark room, and the blind with the sky in it.
    vec3 behind(vec3 d) {
      vec3 c = air * (.35 + .5 * smoothstep(-.4, .9, d.y)); vec3 h = normalize(cross(vec3(0, 1, 0), way)), v = cross(way, h); float z = dot(d, -way); if (z > .05) { vec2 q = vec2(dot(d, h), dot(d, v)) / z; float in_ = smoothstep(.46, .43, abs(q.x + .1)) * smoothstep(.62, .59, abs(q.y - .05)), k = abs(fract(q.y * 9.) - .5) * 2.; c += in_ * (air * 1.6 + lamp * .55) * (smoothstep(open_ + .08, open_ - .08, k) + .06); } return c;
    }
    float amb(vec3 p) { vec3 o = p - GC; float l = length(o.xz), k = 1. - .6 * exp(min(inside(p.xz), 0.) / 1.4); k *= length(p.xz - vec2(-3.4, 8.1)) < 6. ? mix(.35, 1., smoothstep(.0, .55, specs(p + vec3(0, .05, 0)))) : 1.; k *= 1. - .62 * exp(-max(l - 2.7, 0.) / .55) * exp(-p.y); vec3 fh = normalize(vec3(PF.x, 0, PF.z)), s = p - vec3(PC.x, 0, PC.z); vec2 e = abs(vec2(dot(s, PU), dot(s, fh) + .9)) - vec2(1.6, 1.2); float m = length(max(e, 0.)) - 1.8; k *= 1. - .55 * exp(-max(m, 0.) / .8) * exp(-p.y); e.x = abs(dot(s, PU)) - 7.; m = max(e.x, abs(dot(s, fh)) - .5); return k * (1. - .35 * exp(-max(m, 0.) / 2.2) * exp(-p.y * .3)); }
    // Light that has been thrown about the room once: pale where table and wall are lit.
    vec3 spill(vec3 p, vec3 n) { vec3 e = PC + PF * 9. + vec3(3, -4, 0) - p; float l2 = dot(e, e); return glow_ * .0011 * (.6 + .4 * dot(n, e / sqrt(l2))) * 200. / (l2 + 200.) + lamp * mix(.035, .070, day) * open_; }
    // Their paint, from the map; what is left over in it says how the light catches the brush marks and the roller's.
    vec4 coat(vec2 e, bool isTable) { return textureLod(coats, vec2(e.x, isTable ? e.y * PART.x : PART.x + e.y * (1. - PART.x)), 0.); }
    vec3 table(vec3 p, out vec3 n) { vec4 c = coat(onTable(p.xz), true); float dy = (c.a - .5) * .2; n = normalize(vec3(-.57 * dy, 1, .82 * dy)); return c.rgb; }
    vec3 total, left_;
    // The first solid thing before end: 1 table, 2 wall, 3 phone and stand, 4 spectacles, 0 nothing.
    int meet(vec3 p, vec3 d, float end, out float t) {
      float a = -p.y / d.y, b = dot(W0 - p, WN) / dot(d, WN); t = end; int is = 0; if (a > 1e-3 && a < t) { t = a; is = 1; } if (b > 1e-3 && b < t) { t = b; is = 2; }
      float c = reach_(p, d, t); if (c < t) { t = c; is = 3; } c = reachS(p, d, t); if (c < t) { t = c; is = 4; } return is;
    }
    // It adds its own light and turns the ray, if it is glossy; false if the ray ends here.
    bool solid(inout vec3 p, inout vec3 d, int is, float t, bool rough) {
      if (is == 0 || t > 160. || is == 2 && (p + d * t).y > 60.) { total += left_ * behind(d); return false; }
      { vec3 a = inSpecs(p), b = inSpecs(p + d) - a; float u = (-.02 - a.z) / b.z; vec3 h = a + b * u; float r = length(vec2(abs(h.x) - 2.35, h.y * 1.07)); if (u > 0. && u < t && r < 1.6) {        // the lenses: a little of the window in each
        vec3 n = normalize(vec3((h.x - sign(h.x) * 2.35) * .07, h.y * .07, 1.)); n = facingLens(n); if (dot(n, d) > 0.) n = -n; vec3 m = reflect(d, n); total += left_ * (behind(m) * (.05 + .5 * pow(clamp(1. - dot(n, -d), 0., 1.), 4.))) * 2.2; left_ *= .93; } }
      vec3 q = p + d * t;
      if (is == 2) { vec4 c = coat(onWall(q), false); total += left_ * c.rgb * (fell(onWall(q), false) * c.a * 2. + (air * (.8 + .2 * smoothstep(0., 14., q.y)) * (1. - .5 * exp(-q.y / .7)) + spill(q, WN)) ); return false; }
      if (is == 4) {        // black acetate: hardly any colour of its own, all shine
        vec3 n = facingS(q), l = air * (.5 + .5 * n.y) + spill(q, n) * 2. + lamp * max(dot(n, -way), 0.) * blind(q, .13); vec3 e = PC + PF * .4 - q; float l2 = dot(e, e); e /= sqrt(l2); l += glow_ * max(dot(n, e), 0.) * max(dot(PF, -e), 0.) / l2;
        total += left_ * (vec3(.075, .030, .018) * l + (lamp * blind(q, .13) * pow(max(dot(n, normalize(-way - d)), 0.), 90.) + glow_ * .012 * pow(max(dot(n, normalize(e - d)), 0.), 40.)) * .8); left_ *= .04 + .6 * pow(1. - max(dot(-d, n), 0.), 5.); d = reflect(d, n); p = q + n * 6e-3; return rough;
      }
      if (is == 1) {
        vec3 n; vec3 m = table(q, n); vec3 e = (fell(onTable(q.xz), true)) + (air * amb(q) + spill(q, vec3(0, 1, 0)) * amb(q)) * (1. - .45 * exp(-dot(q - W0, WN) / .8)); total += left_ * m * e;
        float f = .035 + .75 * pow(1. - max(-d.y, 0.), 5.); vec2 h = vec2(hash(gl_FragCoord.xy + jitter * 77. + fract(now * 7.31) * 61.), hash(gl_FragCoord.yx + jitter * 131. + fract(now * 7.31) * 61.)) - .5; n = normalize(n + vec3(h.x, 0, h.y) * .05); left_ *= f; d = reflect(d, n); if (d.y < .01) d.y = .01; p = q + vec3(0, 2e-3, 0); return rough;
      }
      which = 0; things(q); int one = which; vec3 n = facing_(q), k = inPhone(q);
      if (one == 1 && k.z > .36 && abs(n.x * PF.x + n.y * PF.y + n.z * PF.z) > .9) {
        vec2 s = abs(k.xy) - vec2(7.42, 3.40) + .72; float edge = length(max(s, 0.)) + min(max(s.x, s.y), 0.) - .72; vec2 u = vec2(k.x / 14.84 + .5, .5 - k.y / 6.8); vec3 w = pow(textureLod(screen, u, .6).rgb, vec3(2.2)) * face_; total += left_ * w * smoothstep(.02, -.02, edge);
        float f = .040 - .024 * clamp(dot(glow_, vec3(1)), 0., 1.) + .8 * pow(1. - max(dot(-d, PF), 0.), 5.); left_ *= f; d = reflect(d, PF); p = q + PF * 3e-3; return rough;
      }
      vec3 l = air * (.45 + .55 * n.y) * (one == 2 ? amb(q) : 1.) + spill(q, n) * 1.5; float g = 1., u = .1; vec3 sun = lamp * max(dot(n, -way), 0.) * blind(q, .13); if (sun.x + sun.z > .001) { for (int i = 0; i < 20; i++) { float s = things(q - way * u + n * .01); g = min(g, 14. * s / u); if (g < .01) break; u += clamp(s, .05, 2.); if (u > 14.) break; } l += sun * clamp(g, 0., 1.); }
      if (one == 1) { float f = .25 + .6 * pow(1. - max(dot(-d, n), 0.), 4.); total += left_ * vec3(.05, .07, .10) * l; left_ *= f * vec3(.62, .72, .85); d = reflect(d, n); p = q + n * 4e-3; return rough; }
      vec3 e = PC + PF * 2. - q; l += glow_ * .004 * max(dot(n, vec3(0, 0, 1)), 0.); total += left_ * vec3(.05, .15, .42) * l; left_ *= .035 + .5 * pow(1. - max(dot(-d, n), 0.), 5.); d = reflect(d, n); p = q + n * 4e-3; return rough;
    }
    vec3 seen(vec3 p, vec3 d) {
      total = vec3(0); left_ = vec3(1); int m = 0, bounces = 0; float t;
      for (int i = 0; i < 16; i++) {
        if (max(left_.r, max(left_.g, left_.b)) < .015) break;
        int what = next(p - GC, d, t);
        if (m == 0) { float u; int is = meet(p, d, t, u); if (is > 0 || what == 0) { if (!solid(p, d, is, u, bounces < 3)) break; bounces++; continue; } }
        if (m == 2) total += left_ * (1. - exp(-t * .03)) * (lamp * open_ * .22 + glow_ * .0024); if (m == 2) left_ *= exp(-t * vec3(.020, .006, .004)); if (m == 1) left_ *= exp(-min(t, 6.) * vec3(.075, .025, .040));
        vec3 was = d, q = p - GC + d * t, n; int before = m; float f; bool gone = cross_(q, d, what, m, n, f); p = q + GC;
        if (gone && f > 0.) { if (before == 0 || (what == 2 && f > .02)) { vec3 keep = left_, r = reflect(was, n), o = p + n * 2e-3; left_ *= f; float u; int is = meet(o, r, 1e4, u); solid(o, r, is, u, false); left_ = keep; } left_ *= 1. - f; }
        if (what == 3 && m == 0) { vec3 n2; total += left_ * table(vec3(p.x, 0, p.z), n2) * (fell(onTable(p.xz), true) * .9 + (air + spill(p, vec3(0, 1, 0))) * .35); break; }
        if ((what == 2 || what == 5) && grown > .01 && q.y < level - .1) {      // air that has come out of the water overnight and sits on the glass
          vec2 u = what == 2 ? vec2(atan(q.z, q.x) * 3.2, q.y) : q.xz, g = floor(u / .42); float k = hash(g + 3.), r = grown * (.018 + .055 * k * k); if (hash(g + 17.) < .34) { float l = length(u / .42 - g - .25 - .5 * vec2(hash(g + 5.), hash(g + 9.))) * .42 / r; if (l < 1.) { vec2 w = (u / .42 - g - .25 - .5 * vec2(hash(g + 5.), hash(g + 9.))) * .42 / r; total += left_ * (behind(normalize(vec3(-w.x - .4, w.y + .3, 1.))) * .25 * smoothstep(.45, .9, l) + (lamp * .9 + glow_ * .012) * smoothstep(.35, .1, length(w - vec2(-.35, .4)))); left_ *= 1. - .55 * smoothstep(.55, .95, l); } } }
        p += d * 3e-4;
      }
      return total;
    }
    void main() {
      // Three looks, each a little beside the other, and six where they do not agree: at edges, in glass, in the net of light.
      vec3 all = vec3(0); float low = 1e9, high = 0., many = 0.;
      for (int i = 0; i < 6; i++) {
        jitter = (fract(vec2(float(i) * .7549 + .3, float(i) * .5698 + .7)) - .5) * 1.3; vec2 s = (at * vec2(${W}, ${H}) + jitter) / vec2(${W}, ${H}) * 2. - 1.;
        vec3 c = seen(EYE, normalize(ahead + right * s.x * wide * 16. / 9. + up * s.y * wide)); c = (floatBitsToUint(c.r + c.g + c.b) & 0x7f800000u) == 0x7f800000u ? vec3(0) : clamp(c, 0., 14.);      // no number: told by its bits, since isnan() slows the whole shader down
        all += c; many += 1.; float l = dot(c, vec3(.3, .6, .1)); low = min(low, l); high = max(high, l); if (i == 2 && high - low < .05 * high + .006) break;
      }
      colour = vec4(all / many, 1);
    }`);

// The eiderdown, close to the lens and far out of focus: puffs between two rows of stitches, in a striped cover. It breathes.
const quilt = program(ALL, `${HEAD}${WORLD} in vec2 at; out vec4 colour; uniform vec3 right, up, ahead; uniform float wide;
    ${QUILT}
    void main() {
      vec2 s = at * 2. - 1.; vec3 d = normalize(ahead + right * s.x * wide * 16. / 9. + up * s.y * wide), p = EYE; colour = vec4(0); if (d.y > -.02) return;
      float t = (EYE.y - 8.) / -d.y, stop = (EYE.y + 3.) / -d.y, was = t, st = (stop - t) / 60.; bool hit = false; for (int i = 0; i < 60; i++) { p = EYE + d * t; if (p.y < puffed(p.xz)) { hit = true; break; } was = t; t += st; } if (!hit) return;
      for (int i = 0; i < 6; i++) { float m = (was + t) * .5; p = EYE + d * m; if (p.y < puffed(p.xz)) t = m; else was = m; } p = EYE + d * t;
      const float E = .05; vec3 n = normalize(vec3(puffed(p.xz - vec2(E, 0)) - puffed(p.xz + vec2(E, 0)), 2. * E, puffed(p.xz - vec2(0, E)) - puffed(p.xz + vec2(0, E))));
      vec3 e = PC + PF * .4 - p; float l2 = dot(e, e); e /= sqrt(l2); float far = max(dot(PF, -e), 0.) / l2; vec3 c, sun = lamp * blind(p, .2) * .9; float in_ = inside(p.xz), low = .35 + .65 * smoothstep(-.5, 3.5, in_), w = abs(fract((dot(p.xz, vec2(.907, -.42)) + turn * 1.6) / 1.69) - .5);
      c = mix(vec3(.76, .72, .66), vec3(.74, .17, .17), smoothstep(.27, .24, w) + smoothstep(.36, .38, w) * smoothstep(.43, .41, w));
      vec3 l = air * (.35 + .65 * n.y) * low * mix(1.9, 1., day) + sun * max(dot(n, -way), 0.) + glow_ * far * max(dot(n, e), 0.); vec3 h1 = normalize(-way - d), h2 = normalize(e - d); colour = vec4(c * l + vec3(1., .72, .66) * (sun * pow(max(dot(n, h1), 0.), 18.) * .5 + glow_ * far * pow(max(dot(n, h2), 0.), 18.) * .9 + air * .25 * pow(clamp(1. - dot(n, -d), 0., 1.), 3.)), 1);
    }`);
const smear = program(ALL, `${HEAD} in vec2 at; out vec4 colour; uniform sampler2D from; uniform vec2 step_; void main() { vec4 c = vec4(0); float k = 0.; for (int i = -12; i <= 12; i++) { float w = exp(-float(i * i) / 26.); c += texture(from, at + step_ * float(i)) * w; k += w; } colour = c / k; }`);

const develop = program(ALL, `${HEAD} in vec2 at; out vec4 colour; uniform sampler2D film, down; uniform float seed, bright, day;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec4 q = texture(down, at); vec3 c = textureLod(film, at, 0.).rgb * (1. - q.a) + q.rgb; c = c * .88 + textureLod(film, at, 3.).rgb * .055 + textureLod(film, at, 5.).rgb * .045 + textureLod(film, at, 6.5).rgb * .03; c *= bright;
      vec2 e = at - .5; c *= 1. - .55 * dot(e, e);
      c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = mix(vec3(dot(c, vec3(.25, .65, .10))), c, mix(.94, 1.10, day)); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      vec2 px = at * vec2(${W}, ${H}); float l = dot(c, vec3(.3, .6, .1)); vec3 g = vec3(hash(px * .73 + seed * 91.7), hash(px * .71 + seed * 17.3), hash(px * .77 + seed * 53.9)) - .5; float big = hash(floor(px / 2.) + seed * 37.1) - .5;
      c += (mix(vec3(g.x), g, .35) + big * .8) * .038 * (.35 + l * (1. - l) * 2.4); colour = vec4(.016 + .968 * c, 1);
    }`);
const film = board(W, H, 0, 8), falls = board(1600, 2600, 1), fromSky = board(1600, 2600, 5, 1, gl.R16F), fromPhone = board(1600, 2600, 6, 1, gl.R16F), coats = board(1600, 2600, 7, 1, gl.RGBA8), down1 = board(W / 2, H / 2, 3), down2 = board(W / 2, H / 2, 4), empty = gl.createVertexArray(); gl.bindVertexArray(empty);
const PW = 1560, PH = 715, type = new OffscreenCanvas(PW, PH), ink = type.getContext("2d"), paper = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, paper); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
{ const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); }

// ---------------------------------------------------------------- frame by frame

const rgb = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
function screen(t, h) {
  const now = SAYS.findLast((s) => t >= s.at), on = now ? lit(now, t) : 0, dim = 1 - on;
  ink.globalAlpha = 1; ink.fillStyle = "#04070b"; ink.fillRect(0, 0, PW, PH); ink.textAlign = "left"; ink.textBaseline = "alphabetic";
  const clock = (text, fill) => { ink.font = `700 290px "${FACE}"`; ink.fillStyle = fill; let x = 84; for (const c of text) { const wide = c === ":" ? 106 : 208; ink.textAlign = "center"; ink.fillText(c, x + wide / 2, c === ":" ? 282 : 304); x += wide; } ink.textAlign = "left"; };
  if (on > .004) {
    ink.globalAlpha = on; ink.fillStyle = now.paper; ink.fillRect(0, 0, PW, PH); clock(now.clock, now.ink); ink.fillStyle = now.ink;
    const say = (list, t0) => { const n = list.length, size = n > 2 ? 89 : 104; ink.font = `700 ${size}px "${FACE}"`; list.forEach(([line, d], i) => { if (t >= t0 + d - 1e-4) stage.says(line, () => ink.fillText(line, 92, (n > 2 ? 444 : n > 1 ? 470 : 500) + i * (n > 2 ? 105 : 124))); }); };
    if (now.then && t >= now.at + now.then[0] - 1e-4) say(now.then[1], now.at + now.then[0]); else say(now.says, now.at);
  }
  if (dim > .02) { ink.globalCompositeOperation = "lighten"; ink.globalAlpha = dim; clock(digits(h), "#2c4a5a"); ink.globalCompositeOperation = "source-over"; }
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, paper); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, type); gl.generateMipmap(gl.TEXTURE_2D);
  return now ? rgb(now.lamp ?? now.paper).map((x) => x * on) : [0, 0, 0];
}
const BUZZ = SAYS.slice(1, 7).map((s) => s.at), shakeAt = (t) => BUZZ.reduce((a, b) => a + (t < b ? 0 : t < b + .5 ? 1 : Math.exp(-(t - b - .5) * 2.6)), 0);
let drawnFor = "", phoneDone = false;

// The sleeper: a breath every 3.7 s, except once.
const TURN = 11.5, WAKE = 20.45, PACE = 3.7, HELD = [8.4, 12.6], still = (t) => soft(ramp(t, HELD[0], HELD[0] + .4)) - soft(ramp(t, HELD[1], HELD[1] + .8));
const breath = (t) => mix(Math.sin(t / PACE * TAU), 1, still(t)), turned = (t) => keys(t, [[0, 0], [TURN, 0], [TURN + .45, 1.25, "ease-in-out"], [TURN + 1.15, .55, "ease-in-out"], [WAKE, .55], [WAKE + .5, 1.45, "cubic-bezier(.4,0,.3,1)"], [WAKE + .9, 1, "ease-in-out"], [28, 1]]);
stage.draw((t) => {
  const near = mix(0, 1., t / 28), eye = EYE.map((x, i) => x + (AIM[i] - x) * near / 47), ahead = unit(AIM.map((x, i) => x - eye[i])), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  const h = hourAt(t), s = sky(h), glow = screen(t, h), bright = mix(1.3 - .42 * Math.min(1, glow[0] + glow[1] + glow[2]), .32, soft((h - 5) / 3.5));
  const base = { ...s, EYE: eye, open_: s.open, glow_: glow.map((x) => x * 185), level: 8.35 - .018 * (h + .83), grown: soft((h + .5) / 9), shake: shakeAt(t), now: t, bend_: 0, puff: breath(t), turn: turned(t) };
  // What falls straight does not change while the hour stands still, and the phone's share never does but for its colour.
  gl.disable(gl.BLEND); if (!phoneDone) { into(fromPhone); fall({ ...base, phone: 1 }); strips("phone", fromPhone); phoneDone = true; into(coats); coat(base); strips("coat", coats, true); }
  const key = s.lamp[0] > .001 ? [...s.way, s.open, s.slip].join() : "none"; if (key !== drawnFor) { into(fromSky); if (key === "none") { gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } else { fall({ ...base, phone: 0 }); strips("sky", fromSky); } drawnFor = key; }
  into(falls); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const pour = () => portions("grains", ACROSS * UPWARD, 6000, (a, b) => gl.drawArrays(gl.POINTS, a, b - a));
  if (s.lamp[0] > .001) for (const [b, c] of s.day > .3 ? [[-.012, [1, 0, 0]], [0, [0, 1, 0]], [.016, [0, 0, 1]]] : [[0, [1, 1, 1]]]) { sow({ ...base, phone: 0, bend_: b, tint: s.lamp.map((x, i) => x * c[i]) }); pour(); }
  if (glow[0] + glow[1] + glow[2] > .001) { sow({ ...base, phone: 1, tint: base.glow_ }); pour(); }
  const view = { right, up, ahead, wide: Math.tan(WIDE * Math.PI / 360) }; gl.disable(gl.BLEND);
  into(film); look({ ...base, ...view, falls: 1, fromSky: 5, fromPhone: 6, coats: 7, screen: 2, face_: [1, 1, 1].map((x) => x * 1.05 / bright) }); strips("look", film);
  into(down1); quilt({ ...base, ...view }); strips("quilt", down1); into(down2); smear({ from: 3, step_: [.5 / 960, 0] }); strips("smear", down2); into(down1); smear({ from: 4, step_: [0, .5 / 540] }); strips("smear", down1);
  gl.activeTexture(gl.TEXTURE0); gl.generateMipmap(gl.TEXTURE_2D);
  into(null); develop({ film: 0, down: 3, bright, day: s.day, seed: Math.floor(t * stage.fps + .01) % 97 + 1 }); strips("develop", null);
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (gl.isContextLost() || one[0] + one[1] + one[2] < 3) throw new Error("a black frame: the graphics card has gone");
});
