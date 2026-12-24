// ---------------------------------------------------------------- the graphics card
const film = document.getElementById("film"), gl = film.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
if (!gl || !gl.getExtension("EXT_color_buffer_float") || !gl.getExtension("OES_texture_float_linear")) throw new Error("this graphics card keeps no fractions");
gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
const programs = new Map();
function program(name, code) {
  if (programs.has(name)) return programs.get(name);
  const p = gl.createProgram(), add = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`${name}: ${gl.getShaderInfoLog(s)}`); gl.attachShader(p, s); };
  add(gl.VERTEX_SHADER, `#version 300 es
      out vec2 at; void main() { vec2 p = vec2(gl_VertexID == 1 ? 2 : 0, gl_VertexID == 2 ? 2 : 0); at = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0, 1); }`);
  add(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float; precision highp int; precision highp sampler2D; in vec2 at; out vec4 colour; ${NOISE}
#line 1
${code}`);
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name: n, type } = gl.getActiveUniform(p, i); u[n.replace("[0]", "")] = [gl.getUniformLocation(p, n), type]; }
  const made = { p, u }; programs.set(name, made); return made;
}
const KIND = { [gl.FLOAT]: "uniform1fv", [gl.FLOAT_VEC2]: "uniform2fv", [gl.FLOAT_VEC3]: "uniform3fv", [gl.FLOAT_VEC4]: "uniform4fv", [gl.INT]: "uniform1iv" };
// Draw a program over a whole target (null is the screen), once or added on top.
function draw(made, to, values, add) {
  gl.useProgram(made.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? film.width, to?.h ?? film.height);
  let unit = 0;
  for (const [name, value] of Object.entries(values)) { const u = made.u[name]; if (!u) continue;
    if (u[1] === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, value.t); gl.uniform1i(u[0], unit++); } else gl[KIND[u[1]]](u[0], [value].flat(2)); }
  if (add) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
}
function target(w, h) {
  const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h };
}
// A canvas as a picture for the card; the same place is used again when the canvas has changed.
function picture(canvas, old, mips = true) {
  const t = old?.t ?? gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  return { t, w: canvas.width, h: canvas.height };
}
const once = (make) => { let made; return () => made ??= make(); };
const sheet = (w, h) => { const g = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true }); return g; };
// ---------------------------------------------------------------- a felt pen: capitals as a few points each, never twice the same
const PEN = { A: ["3,0 0,10", "3,0 6.4,10", "1.2,6.6 5.4,6.2"], B: ["0,0 0,10", "0,0 4,.6 4.4,3 .4,4.8 5,5.6 4.8,9 0,10"], C: ["5.6,1.6 3.4,0 .6,2.4 .2,6 2,9.6 5.8,8.6"], D: ["0,0 0,10", "0,0 4,.8 5.8,5 4,9.2 0,10"], E: ["5,0 0,.2 0,10 5.2,9.8", "0,5 4,4.7"], F: ["5,0 0,.2 0,10", "0,5 4,4.7"], G: ["5.6,1.6 3.2,0 .5,2.6 .3,6.6 2.6,10 5.6,8.6 5.6,5.8 3.4,5.8"], H: ["0,0 .2,10", "5.4,0 5.2,10", "0,5.2 5.3,4.8"], I: ["1,0 1.1,10"], J: ["4,0 4,8 2,10 0,8"], K: ["0,0 0,10", "5,0 .3,5.6", "1.6,4.4 5.4,10"], L: ["0,0 .1,10 4.8,9.8"], M: ["0,10 .8,0", ".8,0 3.6,6.4", "3.6,6.4 6.4,0", "6.4,0 7.2,10"], N: ["0,10 .2,0", ".2,0 5.4,10", "5.4,10 5.5,0"], O: ["3,0 .4,2.6 .2,7 2.8,10 5.6,7.4 5.6,2.8 3.2,0 2.6,.2"], P: ["0,0 .1,10", "0,.2 4.6,.6 4.8,4.2 .2,5.6"], Q: ["3,0 .4,2.6 .2,7 2.8,10 5.6,7.4 5.6,2.8 3,0", "3.6,7.4 6.2,10.8"], R: ["0,0 .1,10", "0,.2 4.6,.6 4.6,4 .2,5.4 5.2,10"], S: ["5,1.4 2.8,0 .5,2 1.8,4.4 4.6,6 4.8,8.6 2.4,10 0,8.6"], T: ["0,.3 6,0", "3,.2 3.1,10"], U: ["0,0 .3,7.6 2.8,10 5.2,7.6 5.4,0"], V: ["0,0 3,10 6,0"], W: ["0,0 2,10 4,3 6,10 8,0"], X: ["0,0 5.6,10", "5.6,0 0,10"], Y: ["0,0 2.9,5", "6,0 2,10"], Z: ["0,.2 5.6,0 0,10 5.8,9.8"], "?": ["0,2 2,.0 4.6,1 4.4,3.6 2.4,5.4 2.3,7.2", "2.2,9.6 2.4,10"], "-": ["0,5.4 3,5.2"], ".": ["0,9.7 .3,10"], ",": ["0,9.6 -.4,11"], "'": ["0,0 -.2,1.6"], 0: ["3,0 .4,2.6 .2,7 2.8,10 5.2,7.4 5.2,2.8 3,0"], 1: ["0,2 1.8,0 1.9,10"], 2: ["0,2 2.4,0 4.8,2 0,10 5.2,9.8"], 3: ["0,1 3,0 4.6,2.4 1.6,4.6 5,6.8 3,10 0,9"], 4: ["3.6,10 3.6,0 0,6.8 5.4,6.6"], 5: ["4.8,0 .6,.2 .2,4.4 3.4,4 5,7 3,10 0,9.2"], 7: ["0,.2 5.2,0 1.6,10"], 9: ["5,3 2.6,5 .3,3 2.4,0 5,2 4.4,10"] };
const rnd = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
// Every stroke of a line of writing, as points in pixels: [[x, y], …].
function penned(text, x, y, size, seed = 1, slope = 0) {
  const out = []; let at = 0, n = seed * 31;
  for (const sign of text) { if (sign === " ") { at += 4.4; continue; } const strokes = PEN[sign]; let w = 0;
    const k = size / 10, tilt = (rnd(n, 9) - .5) * .12, lift = (rnd(n, 8) - .5) * .9, grow = 1 + (rnd(n, 7) - .5) * .12;
    for (const s of strokes) { out.push(s.split(" ").map((p, i) => { let [a, b] = p.split(",").map(Number); w = Math.max(w, a); a += (rnd(n, i * 2) - .5) * .5; b = b * grow + (rnd(n, i * 2 + 1) - .5) * .5 + lift; const u = at + a + (5 - b) * .12 + b * tilt; return [x + u * k, y + (b + u * slope) * k]; })); n++; }
    at += w + 2.1; }
  return out;
}
const long = (s) => s.reduce((d, p, i) => i ? d + Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0, 0);
// Draw strokes as far as `part` of their whole length has come.
function ink(g, strokes, part, width, colour) {
  g.strokeStyle = colour; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; let left = strokes.reduce((a, s) => a + long(s), 0) * part;
  for (const s of strokes) { if (left <= 0) return; const l = long(s), go = Math.min(l, left); g.setLineDash([go, 1e5]); g.beginPath(); g.moveTo(...s[0]);
    if (s.length === 2) g.lineTo(...s[1]); else { for (let i = 1; i < s.length - 1; i++) { const e = i === s.length - 2 ? s[i + 1] : [(s[i][0] + s[i + 1][0]) / 2, (s[i][1] + s[i + 1][1]) / 2]; g.quadraticCurveTo(...s[i], ...e); } } g.stroke(); left -= l; }
  g.setLineDash([]);
}
function calendar(g, w, h, red) {                                       // June 1991. The 28th was a Friday, and his last day.
  const c = "#17171a"; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.fillStyle = c; g.textBaseline = "alphabetic"; g.textAlign = "left";
  g.fillRect(0, 0, w, h * .035); g.font = `700 ${h * .115}px "Helvetica Neue"`; g.letterSpacing = `${-h * .005}px`; g.fillText("June", w * .055, h * .165); g.textAlign = "right"; g.font = `400 ${h * .115}px "Helvetica Neue"`; g.fillText("1991", w * .945, h * .165); g.letterSpacing = "0px"; g.textAlign = "center";
  const x = (d) => w * (.105 + d * .1317), y = (r) => h * (.335 + r * .118); g.font = `500 ${h * .028}px "Helvetica Neue"`; ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"].forEach((d, i) => g.fillText(d, x(i), h * .235)); g.fillRect(w * .055, h * .25, w * .89, h * .003);
  g.font = `500 ${h * .066}px "Helvetica Neue"`; for (let d = 1; d <= 30; d++) { const k = d + 4; g.fillStyle = k % 7 > 4 ? "#777" : c; g.fillText(d, x(k % 7), y(Math.floor(k / 7))); }
  g.fillStyle = "#555"; g.font = `400 ${h * .022}px "Helvetica Neue"`; g.fillText("With the compliments of Harrow Lane Boiler & Duct", w / 2, h * .975);
  if (red) { for (let d = 1; d < 28; d++) { const k = d + 4; if (k % 7 > 4) continue; const a = x(k % 7), b = y(Math.floor(k / 7)) - h * .023, r = h * .03; ink(g, [[[a - r + rnd(d, 1) * 6, b + r], [a + r, b - r + rnd(d, 2) * 6]]], 1, h * .0055, "#2b2f45"); } }
  if (red) { ink(g, [Array.from({ length: 27 }, (_, i) => { const u = -2 + i / 26 * 7, k = 1 + .05 * Math.sin(i); return [x(4) + Math.cos(u) * h * .054 * k, y(4) - h * .022 + Math.sin(u) * h * .046 * k]; })], 1, h * .0065, "#20243a"); ink(g, penned("LAST DAY", w * .5, h * .905, h * .034, 5, -.03), 1, h * .0048, "#20243a"); }
  return { x, y };
}
const ART = once(() => {
  const g = sheet(2048, 2048); g.fillStyle = "#fff"; g.fillRect(0, 0, 2048, 2048);
  const at = (x, y, fn) => { g.save(); g.translate(x, y); fn(); g.restore(); };
  at(0, 0, () => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 896, 512); ink(g, penned("DO NOT", 170, 48, 132, 4, .01), 1, 23, "#101010"); ink(g, penned("TURN OFF", 104, 222, 132, 7, -.012), 1, 23, "#101010"); ink(g, penned("- G.", 660, 408, 66, 2), 1, 11, "#222"); });
  at(0, 512, () => { g.fillStyle = "#ddd"; g.fillRect(0, 0, 512, 176); g.strokeStyle = "#111"; g.lineWidth = 7; g.strokeRect(14, 14, 484, 148); g.fillStyle = "#111"; g.textAlign = "center"; g.font = '700 104px "Helvetica Neue"'; g.fillText("FAN 3", 256, 108); g.font = '500 26px "Helvetica Neue"'; g.fillText("1.1 kW   415 V   50 Hz", 256, 146); });
  at(512, 512, () => { g.fillStyle = "#fff"; g.fillRect(0, 0, 512, 148); g.fillStyle = "#000"; g.textAlign = "center"; g.font = '700 76px "Helvetica Neue"'; g.fillText("ON", 72, 100); g.fillText("OFF", 430, 100); });
  at(1024, 0, () => { g.fillStyle = "#f2f2f2"; g.fillRect(0, 0, 512, 512); g.fillStyle = "#111"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '700 46px "Helvetica Neue"'; for (let i = 0; i < 10; i++) { const a = -(i - 1) * .4712 + .25; g.fillText((i + 1) % 10, 256 + Math.cos(a) * 180, 258 + Math.sin(a) * 180); } g.textBaseline = "alphabetic"; });
  at(1536, 0, () => { g.fillStyle = "#f4f4f4"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#111"; g.textAlign = "center"; g.font = '700 40px "Helvetica Neue"'; g.fillText("EXT.", 128, 104); g.font = '700 84px "Helvetica Neue"'; g.fillText("12", 128, 180); });
  at(0, 768, () => { calendar(g, 720, 1024, true); });
  return picture(g.canvas);
});
// ---------------------------------------------------------------- the rooms, traced: metres, one shader kit, four places
const TRACE = (room, { depth = 4, steps = 110, far = 22 } = {}) => `
    uniform vec2 size; uniform int seed, many; uniform vec3 eye, aim; uniform float wide, lens, focus, turn, blur, wave, ring, back; uniform sampler2D art;
    const float PI = 3.14159265; uvec3 S; int ID; float D, SPIN;
    float R() { S = mill(S); return float(S.x >> 8) / 16777216.; }
    void add(float d, int id) { if (d < D) { D = d; ID = id; } }
    float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 q = p - a, l = b - a; return length(q - l * clamp(dot(q, l) / dot(l, l), 0., 1.)) - r; }
    float can(vec3 p, float r, float h) { vec2 q = vec2(length(p.xz) - r, abs(p.y) - h); return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }   // upright, round
    float drum(vec3 p, float r, float h, float e) { return can(p.xzy, r - e, h - e) - e; }                                                        // lying along z, with soft edges
    float ring_(vec3 p, float R, float r) { return length(vec2(length(p.xy) - R, p.z)) - r; }
    float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    // Paint, the way it leans (n), and how it shines. art: a sheet of labels, 0 to 1.
    struct Stuff { vec3 paint, glow; float shine, rough; };
    vec3 bump(vec3 p, vec3 n, float scale, float deep) { vec2 e = vec2(.35 / scale, 0); p *= 1.; float h = fog(p * scale); vec3 g = vec3(fog((p + e.xyy) * scale), fog((p + e.yxy) * scale), fog((p + e.yyx) * scale)) - h; g -= n * dot(g, n); return normalize(n - g * deep); }
    float sheet(vec2 uv, vec4 place, out float inside) { inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.); return textureLod(art, place.xy + clamp(uv, 0., 1.) * place.zw, 0.).r; }
    ${room}
    vec3 facing(vec3 p) { vec2 e = vec2(1, -1) * .0006; int id = ID; vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); ID = id; return n; }
    float march(vec3 o, vec3 d, float far) { float t = .002; for (int i = 0; i < ${steps}; i++) { float h = map(o + d * t); if (h < .0004 * (1. + t)) return t; t += h * .95; if (t > far) break; } return 1e9; }
    vec3 ball() { float z = R() * 2. - 1., a = R() * 2. * PI, r = sqrt(1. - z * z); return vec3(r * cos(a), r * sin(a), z); }
    vec3 trace(vec3 o, vec3 d) {
      vec3 c = vec3(0), w = vec3(1); bool mirror = false;
      for (int b = 0; b < ${depth}; b++) {
        float t = march(o, d, ${far.toFixed(1)}); int id = ID;
        if (b == 0) c += haze(o, d, min(t, ${far.toFixed(1)}));
        if (mirror) { float near = t; vec3 seen = vec3(0); bool any = false;                       // lamps are seen in what shines, and nowhere else
          for (int k = 0; k < LAMPS; k++) { vec3 m, u, v, e; lamp(k, m, u, v, e); vec3 n = normalize(cross(u, v)); float s = dot(m - o, n) / dot(d, n); if (s > 0. && s < near) { vec3 q = o + d * s - m; float x = dot(q, u) / dot(u, u), y = dot(q, v) / dot(v, v); if (abs(x) < 1. && abs(y) < 1.) { near = s; any = true; seen = e * pane(k, x, y); } } }
          if (any) return c + w * min(seen, 5.); }
        if (t > 1e8) return c + w * sky(d);
        vec3 p = o + d * t; ID = id; vec3 n = facing(p); Stuff m = Stuff(vec3(.5), vec3(0), 0., .3); ID = id; stuff(p, d, n, id, m);
        if (b == 0 || mirror) c += w * m.glow;
        float f = m.shine <= 0. ? 0. : m.shine + (1. - m.shine) * pow(1. - max(dot(n, -d), 0.), 5.) * (1. - m.rough);
        float ask = f <= 0. ? 0. : b == 0 ? clamp(f, .34, .9) : f;                                     // what shines is asked more often than its share, and counted for less
        if (R() < ask) { w *= f / ask; d = reflect(d, normalize(n + ball() * m.rough)); if (dot(d, n) < 0.) d = reflect(d, n); mirror = true; }
        else {
          w *= m.paint * (1. - f) / (1. - ask); mirror = false;
          int k = min(int(R() * float(LAMPS)), LAMPS - 1); vec3 q, u, v, e; lamp(k, q, u, v, e); float x = R() * 2. - 1., y = R() * 2. - 1.; vec3 l = q + u * x + v * y - p; float far = length(l); l /= far;
          vec3 a = cross(u, v); float s = dot(n, l), z = abs(dot(normalize(a), l));
          if (s > 0. && z > 0.) { float g = pane(k, x, y) * gobo(p, l, k); if (g > 0. && march(p + n * .0015, l, far - .01) > 1e8) c += w * min(e * g * 4. * length(a) * s * z / (PI * far * far) * float(LAMPS), 9.); }
          d = normalize(n + ball() * .999);
          if (b > 0) { float keep = clamp(max(w.x, max(w.y, w.z)) * 1.6, .1, 1.); if (R() > keep) break; w /= keep; }
        }
        o = p + n * .002;
      }
      return c;
    }
    void main() {
      vec3 z = normalize(aim - eye), x = normalize(cross(z, vec3(0, 1, 0))), y = cross(x, z), sum = vec3(0);
      for (int i = 0; i < many; i++) {
        S = uvec3(uvec2(gl_FragCoord.xy), uint(seed + i) * 7919u + 13u); SPIN = turn + blur * R();
        vec2 q = ((gl_FragCoord.xy + vec2(R(), R())) / size * 2. - 1.) * vec2(size.x / size.y, 1) * wide; vec3 d = normalize(z + x * q.x + y * q.y);
        float a = R() * 2. * PI, r = sqrt(R()) * lens; vec3 o = eye + (x * cos(a) + y * sin(a)) * r; d = normalize(eye + d * focus / dot(d, z) - o);
        sum += min(trace(o, d), 12.);
      }
      colour = vec4(sum, float(many));
    }`;
const ROOMS = { corridor: [CORRIDOR, { depth: 4, steps: 130 }], fan: [FAN, { depth: 4, steps: 120, far: 6 }], opposite: [OPPOSITE, { depth: 3, steps: 90, far: 9 }], switch_: [SWITCH, { depth: 3, steps: 110, far: 4 }], office: [OFFICE, { depth: 4, steps: 130, far: 7 }] };
// Light gathered in small handfuls and in eight tiles, and one dot read back after each: only that makes the page wait for the
// card, and a card that is never busy for long is never taken away. What does not move is gathered once and kept.
const MANY = 2;
function handful(to, room, look, i) {
  const made = program(room, TRACE(...ROOMS[room])), { eye, aim, wide, lens = 0, focus = Math.hypot(...eye.map((v, i) => v - aim[i])), turn = 0, blur = 0, wave = 0, ring = 0, back = 1, seed = 0 } = look;
  const all = gl.isEnabled(gl.SCISSOR_TEST) ? gl.getParameter(gl.SCISSOR_BOX) : [0, 0, to.w, to.h], [x, y, w, h] = all, only = gl.isEnabled(gl.SCISSOR_TEST), one = new Float32Array(4);
  gl.enable(gl.SCISSOR_TEST);
  for (let n = 0; n < 8; n++) { const a = n % 4, b = n >> 2; gl.scissor(x + Math.floor(a * w / 4), y + Math.floor(b * h / 2), Math.floor((a + 1) * w / 4) - Math.floor(a * w / 4), Math.floor((b + 1) * h / 2) - Math.floor(b * h / 2));
    draw(made, to, { size: [to.w, to.h], seed: seed * 1000 + i, many: MANY, eye, aim, wide, lens, focus, turn, blur, wave, ring, back, art: ART() }, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, one); }
  if (only) gl.scissor(...all); else gl.disable(gl.SCISSOR_TEST);
}
function gather(to, room, look, rays) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (let i = 0; i < rays; i += MANY) { handful(to, room, look, i); } return to; }
// ---------------------------------------------------------------- one camera for everything, old and new
// Single hot dots left by chance are held to what stands round them.
const CLEAN = program("clean", `uniform sampler2D seen; void main() { ivec2 p = ivec2(gl_FragCoord.xy), e = textureSize(seen, 0) - 1; vec4 c = texelFetch(seen, p, 0); vec3 v = c.rgb / c.a, lo = vec3(1e9), hi = vec3(0), hi2 = vec3(0), sum = v * 2.; float w = 2.;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) { vec4 s = texelFetch(seen, clamp(p + ivec2(x, y), ivec2(0), e), 0); vec3 q = s.rgb / s.a; lo = min(lo, q); hi2 = max(hi2, min(hi, q)); hi = max(hi, q); }
    v = clamp(v, lo, hi2); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) if (x != 0 || y != 0) { vec4 s = texelFetch(seen, clamp(p + ivec2(x, y), ivec2(0), e), 0); vec3 q = min(s.rgb / s.a, hi2); float k = exp(-3. * dot(abs(log(q + .02) - log(v + .02)), vec3(1))); sum += q * k; w += k; }
    colour = vec4(sum / w, 1); }`);
// Light goes in; out comes a frame: lens, halo, tone, the words, and over all of it one set of scan lines, dust and grain.
const FILM = program("film", `
    uniform sampler2D seen, words; uniform vec2 shift, slide, middle; uniform float zoom, gain, bw, hard, soft, lines, grain, dust, vig, tape, lift, frame, halo, smear, wear; uniform vec3 tint, wash;
    vec3 get(vec2 u) { return textureLod(seen, vec2(u.x, 1. - u.y), 0.).rgb; }
    float gauss(vec2 p) { return dice(vec3(p, frame)) + dice(vec3(p, frame + 91.)) - 1.; }
    void main() {
      vec2 px = 1. / vec2(1920, 1080), u = (at - middle) / zoom + middle + slide + shift * px, w = at + shift * px * .8; float row = floor(at.y * 1080. / 4.);
      if (tape > 0.) { float j = (dice(vec2(row, frame)) - .5) * 1.4 + 2.2 * (cloud(vec2(at.y * 14., frame * .7)) - .5); u.x += j * px.x * tape; w.x += j * px.x * tape * .6; float roll = smoothstep(.93, 1., at.y + .02 * cloud(vec2(at.x * 3., frame))) ; u.x += roll * .03 * (cloud(vec2(row * .7, frame)) - .3) * tape; }
      vec3 c = vec3(0); float sum = 0.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float k = exp(-.7 * float(x * x + y * y)); vec2 q = u + vec2(x, y) * soft * px; c += tape > 0. ? vec3(get(q + vec2(2.6, 0) * px * tape).r, get(q).g, get(q - vec2(2.6, 0) * px * tape).b) * k : get(q) * k; sum += k; } c /= sum;
      if (smear > 0.) { vec3 s = vec3(0); for (int i = 0; i < 24; i++) s += get(u + vec2((float(i) - 11.5 + dice(gl_FragCoord.xy) - .5) / 24. * smear, 0)); c = s / 24.; }
      vec3 h = vec3(0); for (int i = 0; i < 16; i++) { float a = float(i) * 2.399963, r = sqrt(float(i) + .5) * 9.; h += max(get(u + vec2(cos(a), sin(a)) * r * px) * gain - .7, 0.); } c = c * gain + h / 16. * vec3(1., .62, .4) * halo;
      c = 1. - exp(-c * 1.25); c = pow(c, vec3(1. / 2.2)); float l = dot(c, vec3(.32, .56, .12)); c = mix(c, vec3(l), bw); c = mix(c, smoothstep(0., 1., c), hard); c *= tint;
      vec2 q = (at - .5) * vec2(1.78, 1); float r = length(q); float uneven = cloud(vec2(at.x * 2. + floor(frame / 5.) * .31, at.y * 1.5 + 3.)) - .5; c *= 1. - vig * smoothstep(.35, 1.15, r) + .1 * wear * uneven; c = c * (1. - wash) + wash * (.6 + .4 * at.y);
      c *= 1. + .018 * wear * (dice(vec2(frame, 5.)) - .5) * 2.;
      vec4 t = textureLod(words, w, 0.) * .4 + (textureLod(words, w + vec2(.8, 0) * px, 0.) + textureLod(words, w - vec2(.8, 0) * px, 0.) + textureLod(words, w + vec2(0, .8) * px, 0.) + textureLod(words, w - vec2(0, .8) * px, 0.)) * .15; c = c * (1. - t.a) + t.rgb;
      float e = dot(c, vec3(.33)); c *= 1. - lines * (.5 + .5 * cos(at.y * 1080. * PI2 / 4.)) * (1.1 - .5 * e); c += lines * .2 * (dice(vec2(row, frame)) - .5) * (.35 + e);
      if (dust > 0.) { vec2 d = vec2(at.x * 13. + dice(vec2(row, frame + 3.)) * 7., row); float k = dice(vec3(floor(d.x), row, frame)); if (k > 1. - .0042 * dust * (.4 + 1.6 * step(.55, at.y))) { float f = fract(d.x), n = .15 + .7 * dice(vec2(k * 9e4, 1.)); if (f < n) c = mix(c, vec3(.78), .5 * (1. - f / n)); }
        for (int i = 0; i < 5; i++) { vec2 m = vec2(dice(vec2(frame, float(i))), dice(vec2(frame, float(i) + 40.))); vec2 f = (at - m) * vec2(1920, 1080); float s = 1.4 + 3.4 * dice(vec2(frame, float(i) + 80.)); f += 3. * (vec2(cloud(at * 420.), cloud(at * 420. + 9.)) - .5); if (dice(vec2(frame, float(i) + 20.)) < dust * .55) c = mix(c, vec3(i % 3 == 0 ? .05 : .9), .7 * smoothstep(s, s - 1.6, length(f))); }
        float sx = dice(vec2(floor(frame / 9.), 77.)); if (dice(vec2(floor(frame / 9.), 78.)) < .4 * dust) c += .09 * smoothstep(1.3, .2, abs((at.x - sx) * 1920. + 2.5 * (cloud(vec2(at.y * 5., frame)) - .5))) * (.4 + .6 * cloud(vec2(at.y * 30., frame))); }
      vec2 g = gl_FragCoord.xy; float n = .55 * gauss(floor(g)) + .75 * gauss(floor(g / 2. + .25)) + .35 * gauss(floor(g / 3. + .6)); e = clamp(dot(c, vec3(.33)), 0., 1.); c += n * grain * (.3 + 1.5 * sqrt(e) * (1.08 - e)) * mix(vec3(1), .8 + .5 * vec3(dice(vec3(floor(g / 2.), frame + 5.)), dice(vec3(floor(g / 2.), frame + 6.)), dice(vec3(floor(g / 2.), frame + 7.))), 1. - bw);
      colour = vec4(lift + c * (.965 - lift), 1);
    }`.replace("PI2", "6.2831853"));

// ---------------------------------------------------------------- flat things under a real lens: paper, a wall, a screen
// One unit is a thousand dots of the drawing. The camera is a thin lens: every dot sends its rays from all over the glass.
const TABLE = program("table", `
    uniform sampler2D skin, over; uniform vec4 place; uniform vec3 eye, right, down, ahead, sun, tone, low; uniform float wide, lens, focus, tooth, blind, phase, lean, own, smear, taps, dim, fall, frame, onlow;
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }
    void main() {
      vec2 q = (at * 2. - 1.) * vec2(1, .5625) * wide; vec3 d = ahead + right * q.x + down * q.y; float t = -eye.z / d.z; vec3 mid = eye + d * t; float dot_ = t * wide * 2. / 1920.;
      float round_ = lens * abs(t - focus) / focus, size = float(textureSize(skin, 0).x) / place.z, lod = log2(max(dot_ * size, 1e-3)), wideLod = log2(max(round_ * 3.6 / sqrt(taps) * size, 1e-3)); lod = max(lod - .35, wideLod);
      vec4 sum = vec4(0); float turn = dice(vec3(gl_FragCoord.xy, 3.)) * 6.2832; int n = int(taps);
      for (int i = 0; i < n; i++) { float a = float(i) * 2.399963 + turn, r = sqrt((float(i) + .5) / taps) * lens; vec3 off = right * cos(a) * r + down * sin(a) * r, o = eye + off, e = d * focus - off; vec3 p = o - e * (o.z / e.z); float q = (float(i) + .5) / taps * 2. - 1.; p.y += smear * .85 * sign(q) * (1. - sqrt(1. - abs(q)));
        vec2 u = (p.xy - place.xy) / place.zw + .5; vec4 s = textureLod(skin, u, lod); vec3 c = lin(s.rgb); if (any(greaterThan(abs(u - .5), vec2(.5)))) c = own > 0. ? vec3(0) : c; sum += vec4(c * lin(textureLod(over, u, lod).rgb), 1); }
      vec3 c = sum.rgb / sum.a;
      if (own > 0.) { float g = low.x * exp(-(1. - at.y) * low.y) * (.55 + .45 * cos((at.x - low.z) * 2.2)); c = c * dim + vec3(.95, .42, .1) * g * .15 * onlow + vec3(.004, .007, .010) * exp(-at.y * 2.2) * onlow; colour = vec4(c, 1); return; }
      vec2 p = mid.xy; float sharp = smoothstep(.012, .0, round_), k = 1.;
      if (tooth > 0.) { vec2 e = vec2(.0011, 0); float h = fog(p * 260.) + .6 * fog(p * 40.) * 2.; vec2 g = vec2(fog((p + e.xy) * 260.) + 1.2 * fog((p + e.xy) * 40.), fog((p + e.yx) * 260.) + 1.2 * fog((p + e.yx) * 40.)) - h; k = 1. - dot(g, sun.xy) * tooth * mix(.25, 1., sharp); }
      float lamp = 1. / (1. + fall * dot(p - sun.xy * .0 - low.xy, p - low.xy)); c *= k * lamp;
      if (blind > 0.) { float u = p.x * cos(lean) + p.y * sin(lean), v = -p.x * sin(lean) + p.y * cos(lean); u += .16 * v * (u - .3); float s = sin(u * 3.1 + phase) + .42 * sin(u * 6.7 + phase * 1.6 + 1.); float b = smoothstep(-.32, .42, s); b *= .9 + .1 * smoothstep(-.2, .3, sin(v * 2.3 + phase * .4)); c *= mix(1., mix(.13, 1.18, b), blind); }
      colour = vec4(c * tone * dim, 1);
    }`);
const vec = { sub: (a, b) => a.map((v, i) => v - b[i]), dot: (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross: ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d], unit: (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); } };
// Look at a point of the sheet, `across` units wide, from a slant (pitch, yaw), rolled, sharp at `sharp`.
function cameraAt({ at: [x, y], across, pitch = 0, yaw = 0, roll = 0, lens = 0, sharp = [x, y] }) {
  const wide = .36, far = across / 2 / wide, a = vec.unit([Math.sin(yaw), Math.sin(pitch), -Math.cos(pitch) * Math.cos(yaw)]), eye = [x - a[0] * far, y - a[1] * far, -a[2] * far];
  let r = vec.unit(vec.cross([0, -1, 0], a)), d = vec.cross(r, a).map((v) => -v); if (d[1] < 0) d = d.map((v) => -v); const c = Math.cos(roll), s = Math.sin(roll);
  const right = r.map((v, i) => v * c + d[i] * s), down = d.map((v, i) => v * c - r[i] * s);
  return { eye, ahead: a, right, down, wide, lens: lens * far, focus: vec.dot(vec.sub([...sharp, 0], eye), a), project: ([px, py]) => { const q = vec.sub([px, py, 0], eye), z = vec.dot(q, a); return [960 + vec.dot(q, right) / z / wide * 960, 540 + vec.dot(q, down) / z / wide * 960, z]; } };
}
const WHITE = once(() => { const g = sheet(4, 4); g.fillStyle = "#fff"; g.fillRect(0, 0, 4, 4); return picture(g.canvas); });
const SHOWN = once(() => target(1920, 1080)), LIVE = once(() => target(960, 540)), LIVE2 = once(() => target(960, 540));
const lay = (skin, place, camera, more = {}) => { draw(TABLE, SHOWN(), { skin, over: WHITE(), place, sun: [-.7, -.5, .5], tone: [1, 1, 1], low: [0, 0, 0], tooth: 0, blind: 0, phase: 0, lean: 0, own: 0, smear: 0, taps: 40, dim: 1, fall: 0, onlow: 1, ...camera, ...more }); return SHOWN(); };
const CLEANED = new Map();
// A room, gathered once, cleaned and kept. `bake` does it ahead of the drawing, and lets the card breathe between two handfuls.
const breath = () => new Promise((go) => { const c = new MessageChannel(); c.port1.onmessage = go; c.port2.postMessage(0); });
async function bake([name, room, look, rays, w = 960, h = 540]) { if (CLEANED.has(name)) return;
  // Every browser that draws the film needs it, and one of them works it out.
  const all = await stage.once(`room ${name}`, async () => { await gathered(name, room, look, rays, w, h); const { f, t } = CLEANED.get(name), seen = new Float32Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, seen); CLEANED.delete(name); gl.deleteTexture(t); gl.deleteFramebuffer(f); return seen; });
  const to = target(w, h); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, all); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); CLEANED.set(name, to); }
async function gathered(name, room, look, rays, w, h) { const raw = target(w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, raw.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); for (let i = 0; i < rays; i += MANY) { handful(raw, room, look, i); await breath(); } keep(name, raw); }
function keep(name, raw) { const to = target(raw.w, raw.h); draw(CLEAN, to, { seen: raw }); gl.finish(); gl.deleteTexture(raw.t); gl.deleteFramebuffer(raw.f); CLEANED.set(name, to); }
function still(name, room, look, rays, w = 960, h = 540) { if (!CLEANED.has(name)) keep(name, gather(target(w, h), room, look, rays)); return CLEANED.get(name); }
// The same picture as a print, black and white, for a wall or a page.
const prints = new Map();
function printed(name, seen, { gain = 1, hard = .8, w = 800, zoom = 1, middle = [.5, .5], bw = 1 } = {}) {
  if (!prints.has(name)) { finish(seen(), { gain, bw, hard, soft: 1.6, lines: 0, dust: 0, grain: .1, vig: .35, wear: 0, zoom, middle, words: NOTHING(), shift: [0, 0], frame: 3 }); gl.finish(); const g = sheet(w, Math.round(w * .5625)); g.imageSmoothingQuality = "high"; g.drawImage(film, 0, 0, g.canvas.width, g.canvas.height); prints.set(name, g.canvas); }
  return prints.get(name);
}
const NOTHING = once(() => picture(sheet(4, 4).canvas));
const finish = (seen, how) => draw(FILM, null, { seen, slide: [0, 0], middle: [.5, .5], zoom: 1, gain: 1, bw: 1, hard: .5, soft: 1.2, lines: .16, grain: .11, dust: 1, vig: .5, tape: 0, lift: .03, halo: .5, smear: 0, wear: 1, tint: [1, 1, 1], wash: [0, 0, 0], shift: [0, 0], ...how });
// ---------------------------------------------------------------- what the fan has cost: every figure in the film comes from here
const DAY = 864e5, day = (y, m, d) => Date.UTC(y, m - 1, d), SINCE = day(1974, 3, 4), UNTIL = day(2025, 10, 1), KW = 1.1;
const RATES = [["1974 – 1979", 1980, 1.6], ["1980 – 1989", 1990, 4.1], ["1990 – 1999", 2000, 5.3], ["2000 – 2009", 2010, 6.2], ["2010 – 2019", 2020, 11], ["2020 – 2025", 2026, 21]];     // pence for a kilowatt hour, about what offices paid
const BILL = RATES.reduce((rows, [name, before, pence]) => { const from = rows.at(-1)?.to ?? SINCE, to = Math.min(day(before, 1, 1), UNTIL), kwh = Math.round((to - from) / DAY * 24 * KW); return [...rows, { name, to, kwh, pence, pounds: Math.round(kwh * pence) / 100 }]; }, []);
const TOTAL = { kwh: BILL.reduce((a, r) => a + r.kwh, 0), pounds: Math.round(BILL.reduce((a, r) => a + r.pounds * 100, 0)) / 100, bills: (2025 - 1974) * 4 + 3, years: 2025 - 1974, yearly: Math.round(KW * 24 * 365 * .21) };
const money = (v) => "£" + v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), whole = (v) => v.toLocaleString("en-GB");
const HEL = '"Helvetica Neue"', TYPED = '"Courier New"';
const text = (g, s, x, y, font, colour, align = "left", space = 0) => { g.font = font; g.fillStyle = colour; g.textAlign = align; g.letterSpacing = space + "px"; g.fillText(s, x, y); g.letterSpacing = "0px"; };
// Typed on a machine that is a little out: each letter by itself, some lighter, some higher.
function typed(g, s, x, y, size, seed = 1, colour = "28,27,30", bold = true) { g.font = `${bold ? 700 : 400} ${size}px ${TYPED}`; g.textAlign = "left"; const w = g.measureText("0").width; [...s].forEach((c, i) => { g.fillStyle = `rgba(${colour},${.74 + .25 * rnd(seed * 97 + i, 1)})`; g.fillText(c, x + i * w + (rnd(seed * 97 + i, 2) - .5) * size * .03, y + (rnd(seed * 97 + i, 3) - .5) * size * .05); }); return s.length * w; }
// Draw a part of a sheet, `region` in the sheet's own dots, at any fineness.
const cut = (region, w, make) => { const [x, y, rw, rh] = region, k = w / rw, g = sheet(w, Math.round(rh * k)); g.scale(k, k); g.translate(-x, -y); make(g, k); return g.canvas; };

function wood(g, x, y, w, h) {                                          // a dark table top, plank by plank
  g.fillStyle = "#3a2112"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 2600; i++) { const a = y + rnd(i, 1) * h, l = 200 + rnd(i, 2) * 1500, b = x + rnd(i, 3) * w - l / 2, d = rnd(i, 4), wave = (u) => 26 * Math.sin(u * .0021 + 1.3 + a * .0011) + 10 * Math.sin(u * .0063 + a * .003); g.strokeStyle = d < .55 ? `rgba(18,8,3,${.05 + .2 * rnd(i, 5)})` : `rgba(150,92,48,${.03 + .12 * rnd(i, 5)})`; g.lineWidth = .8 + rnd(i, 6) ** 4 * 14; g.beginPath(); for (let u = 0; u <= l; u += 40) g[u ? "lineTo" : "moveTo"](b + u, a + wave(b + u)); g.stroke(); }
  g.fillStyle = "rgba(10,4,2,.7)"; g.fillRect(x, 1180, w, 5); g.fillStyle = "rgba(190,130,80,.12)"; g.fillRect(x, 1185, w, 3);
}
const RED = "#b3241c", PAPER_W = 1500, PAPER_H = 2120, BILL_AT = [820, 330], BILL_TILT = -.062;
function stamp(g, x, y, turn, lines, colour) {
  const s = sheet(900, 420), w = 860; s.translate(20, 20); s.strokeStyle = s.fillStyle = colour; s.lineWidth = 12; s.beginPath(); s.roundRect(6, 6, w - 12, 340, 26); s.stroke(); s.textAlign = "center"; s.font = `700 176px ${HEL}`; s.letterSpacing = "10px"; s.fillText(lines[0], w / 2, 182); s.font = `700 66px ${HEL}`; s.letterSpacing = "3px"; s.fillText(lines[1], w / 2, 288); 
  s.globalCompositeOperation = "destination-out"; for (let i = 0; i < 2600; i++) { s.globalAlpha = .25 + .6 * rnd(i, 1); s.beginPath(); s.arc(rnd(i, 2) * w, rnd(i, 3) * 360, .6 + rnd(i, 4) ** 6 * 9, 0, 7); s.fill(); }
  g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = .82; g.globalCompositeOperation = "multiply"; g.drawImage(s.canvas, -300, -140, 600, 280); g.restore();
}
function invoice(g) {
  const P = PAPER_W, ink = "#1b1b1e", grey = "#77777c", hair = (y, w = 2, c = "#c9c8c4") => { g.fillStyle = c; g.fillRect(120, y, P - 240, w); };
  wood(g, 0, 0, 3000, 3000);
  g.save(); g.translate(...BILL_AT); g.rotate(BILL_TILT);
  g.save(); g.shadowColor = "rgba(0,0,0,.75)"; g.shadowBlur = 60; g.shadowOffsetX = 26; g.shadowOffsetY = 30; g.fillStyle = "#e9e7e1"; g.fillRect(0, 0, P, PAPER_H); g.restore();
  g.fillStyle = "#e9e7e1"; g.fillRect(0, 0, P, PAPER_H); for (const f of [PAPER_H / 3, PAPER_H * 2 / 3]) { const s = g.createLinearGradient(0, f - 90, 0, f + 70); s.addColorStop(0, "rgba(0,0,0,0)"); s.addColorStop(.52, "rgba(0,0,0,.10)"); s.addColorStop(.56, "rgba(255,255,255,.5)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = s; g.fillRect(0, f - 90, P, 160); }
  g.fillStyle = "rgba(255,255,255,.8)"; g.fillRect(0, 0, 3, PAPER_H); g.textBaseline = "alphabetic";
  text(g, "COUNTY ELECTRICITY", 120, 190, `700 54px ${HEL}`, ink, "left", 1); text(g, "STATEMENT", P - 120, 190, `700 54px ${HEL}`, ink, "right", 1); text(g, "Harrow Lane Offices, basement", 120, 262, `400 34px ${HEL}`, grey); text(g, "4 March 1974 to 30 September 2025", P - 120, 262, `400 34px ${HEL}`, grey, "right");
  const X = [120, 720, 1010, P - 120], top = 420; text(g, "Meter", 120, 348, `400 30px ${HEL}`, grey); text(g, "03   Fan 3, 1.1 kW, day and night", 250, 348, `500 34px ${HEL}`, ink);
  ["Period", "kWh", "Pence / kWh", "Amount"].forEach((s, i) => text(g, s, X[i] + (i === 1 ? 60 : i === 2 ? 40 : 0), top + 60, `500 30px ${HEL}`, grey, i ? "right" : "left")); hair(top + 86);
  BILL.forEach((r, i) => { const y = top + 170 + i * 118; text(g, r.name, X[0], y, `500 42px ${HEL}`, ink); text(g, whole(r.kwh), X[1] + 60, y, `400 38px ${HEL}`, "#55555a", "right"); text(g, r.pence.toFixed(1), X[2] + 40, y, `400 38px ${HEL}`, "#55555a", "right"); text(g, money(r.pounds), X[3], y, `400 42px ${HEL}`, ink, "right"); hair(y + 40); });
  const y = top + 170 + 6 * 118; hair(y - 78, 5, ink); text(g, "TOTAL PAID", 120, y + 42, `700 62px ${HEL}`, ink); typed(g, money(TOTAL.pounds), P - 120 - 10 * 57.6, y + 48, 96, 3, "20,20,24");
  text(g, `${whole(TOTAL.kwh)} kWh in ${TOTAL.bills} quarterly bills`, 120, y + 112, `400 34px ${HEL}`, grey); stamp(g, 960, y + 330, -.14, ["PAID", "PURPOSE NOT STATED"], RED);
  text(g, "No questions have been received about this account.", 120, PAPER_H - 130, `400 32px ${HEL}`, grey); text(g, "Page 1 of 1", P - 120, PAPER_H - 130, `400 32px ${HEL}`, grey, "right"); g.restore();
}
// Where a place on the bill lies on the table.
const onBill = (x, y) => { const c = Math.cos(BILL_TILT), s = Math.sin(BILL_TILT); return [BILL_AT[0] + x * c - y * s, BILL_AT[1] + x * s + y * c]; };
const SUM = { x: PAPER_W - 120 - 10 * 57.6, y: 420 + 170 + 708 + 48, w: 576 };

// ---------------------------------------------------------------- tape, prints, and the wall they hang on
function tape(g, x, y, w, h, turn, seed, colour = "196,170,120") {
  g.save(); g.translate(x, y); g.rotate(turn); g.beginPath(); const n = 7; g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); for (let i = 1; i < n; i++) g.lineTo(w / 2 + (i % 2 ? 5 : -3) + rnd(seed, i) * 4, -h / 2 + h * i / n); g.lineTo(w / 2, h / 2); g.lineTo(-w / 2, h / 2); for (let i = n - 1; i > 0; i--) g.lineTo(-w / 2 + (i % 2 ? -5 : 3) - rnd(seed, i + 9) * 4, -h / 2 + h * i / n); g.closePath();
  g.save(); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 10; g.shadowOffsetX = 3; g.shadowOffsetY = 5; g.fillStyle = `rgba(${colour},.8)`; g.fill(); g.restore(); g.clip();
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${rnd(seed + i, 2) < .5 ? "90,66,30" : "255,240,205"},${.04 + .1 * rnd(seed + i, 3)})`; g.fillRect(-w / 2 + rnd(seed + i, 4) * w, -h / 2, .6 + rnd(seed + i, 5) * 2.4, h); } const s = g.createLinearGradient(0, -h / 2, 0, h / 2); s.addColorStop(0, "rgba(255,255,255,.22)"); s.addColorStop(.3, "rgba(255,255,255,0)"); s.addColorStop(1, "rgba(60,40,10,.18)"); g.fillStyle = s; g.fillRect(-w, -h, 2 * w, 2 * h); g.restore();
}
// A print: white edge, shadow, and one corner that has come away and shows its back. curl: how much of the width, and which corner.
function print(g, image, x, y, w, turn, { edge = .025, curl = 0, corner = 1, crop = [0, 0, 1, 1], paper = "#e6e2d8", deckle = 0, lift = 1, seed = 1 } = {}) {
  const [cx, cy, cw, ch] = crop, h = w * (image.height * ch) / (image.width * cw), b = w * edge, W = w + 2 * b, H = h + 2 * b, sx = corner === 0 || corner === 3 ? -1 : 1, sy = corner > 1 ? 1 : -1, c = curl * W;
  const outline = () => { g.beginPath(); const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; P.forEach(([a, d], i) => { const px = a * W / 2, py = d * H / 2; if (c && a === sx && d === sy) { const m = [px, py - sy * c * .86], n = [px - sx * c, py]; const [p, q] = sx * sy > 0 ? [m, n] : [n, m]; g.lineTo(...p); g.quadraticCurveTo((p[0] + q[0]) / 2 - sx * c * .06, (p[1] + q[1]) / 2 - sy * c * .06, ...q); } else if (deckle && i < 4) { g.lineTo(px, py); const [a2, d2] = P[(i + 1) % 4], ex = a2 * W / 2, ey = d2 * H / 2, steps = 46; for (let k = 1; k < steps; k++) { const u = k / steps, o = (rnd(seed * 50 + i * 60 + k) - .5) * deckle; g.lineTo(px + (ex - px) * u + (a === a2 ? o : 0), py + (ey - py) * u + (d === d2 ? o : 0)); } } else g.lineTo(px, py); }); g.closePath(); };
  g.save(); g.translate(x, y); g.rotate(turn); g.save(); g.shadowColor = "rgba(0,0,0,.55)"; g.shadowBlur = 22 * lift; g.shadowOffsetX = 8 * lift; g.shadowOffsetY = 12 * lift; g.fillStyle = paper; outline(); g.fill(); g.restore();
  g.save(); outline(); g.clip(); g.drawImage(image, cx * image.width, cy * image.height, cw * image.width, ch * image.height, -w / 2, -h / 2, w, h); const s = g.createLinearGradient(-W / 2, -H / 2, W / 2, H / 2); s.addColorStop(0, "rgba(255,255,255,.12)"); s.addColorStop(.4, "rgba(255,255,255,0)"); s.addColorStop(1, "rgba(0,0,0,.16)"); g.fillStyle = s; g.fillRect(-W / 2, -H / 2, W, H);
  for (let i = 0; i < 5; i++) { g.strokeStyle = `rgba(235,230,220,${.05 + .2 * rnd(seed, i)})`; g.lineWidth = .6 + rnd(seed, i + 5); g.beginPath(); const a = (rnd(seed, i + 10) - .5) * W, d = (rnd(seed, i + 15) - .5) * H; g.moveTo(a, d); g.lineTo(a + (rnd(seed, i + 20) - .5) * 90, d + (rnd(seed, i + 25) - .5) * 60); g.stroke(); } g.restore();
  if (c) { const px = sx * W / 2, py = sy * H / 2, m = [px, py - sy * c * .86], n = [px - sx * c, py], tip = [px - sx * c * .98, py - sy * c * .92]; g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 20; g.shadowOffsetX = -sx * 5; g.shadowOffsetY = 9; const f = g.createLinearGradient((m[0] + n[0]) / 2, (m[1] + n[1]) / 2, ...tip); f.addColorStop(0, "#6d6a62"); f.addColorStop(.18, "#f1ede2"); f.addColorStop(.5, "#c4bfb2"); f.addColorStop(1, "#a29d90"); g.fillStyle = f; g.beginPath(); g.moveTo(...m); g.quadraticCurveTo((m[0] + tip[0]) / 2 + sx * c * .07, (m[1] + tip[1]) / 2 - sy * c * .1, ...tip); g.quadraticCurveTo((n[0] + tip[0]) / 2 - sx * c * .1, (n[1] + tip[1]) / 2 + sy * c * .07, ...n); g.quadraticCurveTo((m[0] + n[0]) / 2 + sx * c * .03, (m[1] + n[1]) / 2 + sy * c * .03, ...m); g.fill(); g.restore(); }
  g.restore();
}
function slip(g, x, y, w, h, turn, seed, tone, write) { g.save(); g.translate(x, y); g.rotate(turn); g.save(); g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 12; g.shadowOffsetX = 4; g.shadowOffsetY = 6; g.fillStyle = tone; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); for (let i = 20; i >= 0; i--) g.lineTo(w * i / 20, h + (rnd(seed, i) - .5) * 9); g.closePath(); g.fill(); g.restore(); write(g); g.restore(); }

// The board, 2600 by 1462. The middle is left for the sentence.
const BOARD = [2600, 1462], PLAN = [860, 905, 960, 470];
const R3 = "#c0201a";
function plan(g) {                                                      // the drawing: every machine has a pipe that goes somewhere, and one has not
  const [x, y, w, h] = PLAN; g.save(); g.translate(x, y); g.rotate(-.012); g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 18; g.shadowOffsetX = 6; g.shadowOffsetY = 9; g.fillStyle = "#dcd9cd"; g.fillRect(0, 0, w, h); g.restore();
  g.strokeStyle = "rgba(30,34,44,.85)"; g.fillStyle = "#23262e"; g.lineWidth = 4; g.strokeRect(22, 22, w - 44, h - 44); g.lineWidth = 9; g.strokeRect(54, 60, w - 260, h - 150);
  for (let i = 0; i < 46; i++) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(w - 206, 60 + i * 7); g.lineTo(w - 190, 52 + i * 7); g.stroke(); }
  g.lineWidth = 7; g.beginPath(); g.moveTo(300, 60); g.lineTo(300, 150); g.moveTo(300, 210); g.lineTo(300, 225); g.moveTo(54, 225); g.lineTo(200, 225); g.moveTo(262, 225); g.lineTo(560, 225); g.moveTo(560, 60); g.lineTo(560, 225); g.stroke();
  const box = (a, b, c, d, s) => { g.lineWidth = 3; g.strokeRect(a, b, c, d); g.textBaseline = "middle"; text(g, s, a + c / 2, b + d / 2 + 1, `500 19px ${HEL}`, "#23262e", "center", .5); g.textBaseline = "alphabetic"; };
  box(86, 92, 104, 60, "BOILER"); box(350, 92, 92, 56, "PUMP 2"); box(596, 92, 96, 62, "LIFT"); box(92, 280, 104, 66, "FAN 3");
  g.lineWidth = 2.4; const run = (...p) => { g.beginPath(); p.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](a, b)); g.stroke(); };
  run([190, 116], [330, 116], [330, 40]); run([190, 128], [318, 128], [318, 40]); run([442, 120], [520, 120], [520, 40]); run([692, 122], [742, 122], [742, 40]);
  run([196, 300], [470, 300], [470, 262], [754, 262]); run([196, 324], [494, 324], [494, 286], [754, 286]);                             // the duct of fan 3
  text(g, "HARROW LANE   BASEMENT", 60, h - 50, `500 22px ${HEL}`, "#23262e", "left", 2); text(g, "DUCT 3: PURPOSE, SEE MEMO", w - 60, h - 50, `500 22px ${HEL}`, "#23262e", "right", 1); g.restore();
}
const DUCT = [[205, 312], [482, 312], [482, 274], [752, 274]].map(([a, b]) => [PLAN[0] + a + b * .012, PLAN[1] + b - a * .012]);
const pic = { corridor: () => printed("p corridor", () => still(...small("corridor")), { gain: 1.4 }), fan: () => printed("p fan", () => still(...NEED.fan(2)), { gain: 1.5 }), switch_: () => printed("p switch", () => still(...small("switch_")), { gain: 2.4 }), phone: () => printed("p phone", () => still(...small("phone")), { gain: 1.5 }), wall: () => printed("p wall", () => still(...small("print")), { gain: 1.6 }), office: () => printed("p office", () => still(...small("office")), { gain: 1.7 }), pipes: () => printed("p pipes", () => still(...small("pipes")), { gain: 2 }), bricks: () => printed("p bricks", () => still(...small("bricks")), { gain: 1.4 }), mug: () => printed("p mug", () => still(...small("tea")), { gain: 1.6 }) };
function board(g) {
  const [W, H] = BOARD; g.fillStyle = "#c3c4c4"; g.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const r = 20 + rnd(i, 3) ** 3 * 260; g.fillStyle = `rgba(${rnd(i, 4) < .5 ? "70,74,78" : "255,255,255"},${.012 + .03 * rnd(i, 5)})`; g.beginPath(); g.ellipse(rnd(i, 1) * W, rnd(i, 2) * H, r, r * (.3 + rnd(i, 6)), rnd(i, 7) * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = "rgba(30,30,32,.5)"; g.beginPath(); g.arc(rnd(i, 11) * W, rnd(i, 12) * H, 2.4, 0, 7); g.fill(); }
  print(g, pic.corridor(), 330, 190, 560, -.07, { seed: 1, curl: .0 }); print(g, pic.pipes(), 760, 150, 330, .09, { seed: 2, curl: .22, corner: 2 }); print(g, pic.bricks(), 1130, 175, 270, -.05, { seed: 3, crop: [.2, 0, .6, 1], curl: .2, corner: 3 }); print(g, pic.office(), 1570, 140, 380, .03, { seed: 4 }); 
  print(g, pic.wall(), 2230, 250, 600, .045, { seed: 5, curl: .13, corner: 3 }); print(g, pic.switch_(), 330, 1130, 470, -.035, { seed: 6, crop: [.14, 0, .72, 1] }); print(g, pic.phone(), 2375, 1275, 440, -.055, { seed: 7, crop: [.1, .1, .75, .85], curl: .26, corner: 0 }); print(g, pic.mug(), 2140, 835, 230, .1, { seed: 8, crop: [.2, .1, .6, .9] });
  slip(g, 90, 500, 520, 250, .025, 3, "#d3cbb4", () => { typed(g, "MEMO  4.3.74", 34, 62, 36, 11); typed(g, "Fan 3 is on.", 34, 122, 31, 12); typed(g, "For purpose see", 34, 166, 31, 13); typed(g, "drawing.", 34, 210, 31, 14); });
  slip(g, 1985, 560, 470, 176, -.02, 5, "#d8d5ca", () => { typed(g, `${TOTAL.bills} BILLS`, 30, 62, 38, 21); typed(g, money(TOTAL.pounds), 30, 116, 38, 22); }); 
  plan(g); tape(g, 890, 915, 120, 40, -.7, 3); tape(g, 1800, 905, 120, 40, .7, 4); tape(g, 2010, 105, 120, 42, -.6, 5); tape(g, 60, 330, 120, 42, -.6, 6);
  for (const [x, y] of [[330, 45], [1570, 48], [2240, 85], [330, 965], [2140, 730], [340, 520], [2210, 580]]) { g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 5; g.shadowOffsetX = 4; g.shadowOffsetY = 7; g.fillStyle = "#8b8d90"; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.restore(); g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.arc(x - 3, y - 3, 2.6, 0, 7); g.fill(); }
  ink(g, penned("WHO KNEW?", 1890, 465, 44, 5, .01), 1, 5.5, "#222327"); ink(g, penned("ASK GERALD?", 1842, 1275, 34, 8, -.03), 1, 4.6, "#222327");
}
const loop = (x, y, rx, ry, turn, seed, over = 1.12) => { const p = []; for (let i = 0; i <= 30; i++) { const a = -2.2 + i / 30 * Math.PI * 2 * over, k = 1 + (rnd(seed, i >> 2) - .5) * .09 + i * .002; const u = Math.cos(a) * rx * k, v = Math.sin(a) * ry * k; p.push([x + u * Math.cos(turn) - v * Math.sin(turn), y + u * Math.sin(turn) + v * Math.cos(turn)]); } return p; };
const G_AT = [432, 1236];
// What the red pen does, and when: strokes, from, to (seconds of the film).
const MARKS = once(() => { const T = AT.board; return [
  [[loop(...G_AT, 62, 40, -.1, 3)], T + .1, T + .45, 8], [penned("WHO?", 612, 1215, 82, 3, -.03), T + .5, T + .95, 10],
  [[DUCT], T + 1.0, T + 1.5, 9], [[loop(DUCT[3][0] + 12, DUCT[3][1], 44, 62, 0, 5)], T + 1.55, T + 1.72, 9],
  [penned("WHAT DOES", 1862, 985, 60, 6, -.02), T + 1.8, T + 2.1, 8], [penned("IT COOL??", 1880, 1070, 60, 9, -.02), T + 2.12, T + 2.45, 8],
  [[[[600, 640], [760, 700], [830, 820], [880, 890]], [[846, 866], [882, 892], [890, 846]]], T + 2.0, T + 2.3, 7], [[loop(2230, 262, 150, 120, .1, 8)], T - 9, T - 8, 7]]; });

// ---------------------------------------------------------------- the building from above, as a machine sees it
// Drawings of one place, eight dots to the metre and again, for the part we come near, twenty-four: how pale a thing is; and in one
// picture how high it stands (red, 255 is 16 m) and what thin things keep the sun off (green on the ground, blue on the roof).
// Branches, wires and rails cannot stand in a map of heights, they would be curtains: each is drawn where its shadow falls.
const LANDPX = 8, LAND = [2400, 1350], NEARBY = [1060, 520, 800, 450], ROOF = { x: 1010, y: 520, w: 470, h: 290, high: 9 }, SUN = [.84, .543], LONG = 2.25;
const survey = (left, top, k) => {
  const [W, H] = LAND, a = sheet(W, H), z = sheet(W, H), s = sheet(W, H); for (const g of [z, s]) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); } for (const g of [a, z, s]) { g.setTransform(k, 0, 0, k, -left * k, -top * k); g.lineCap = "round"; } s.globalCompositeOperation = "lighter";
  const h = (m) => `rgb(${Math.round(clamp(m / 16) * 255)},0,0)`, grey = (v, o = 1) => `rgba(${v},${v + 2},${v - 4},${o})`;
  const both = (x, y, w, d, tone, high, turn = 0) => { for (const [g, c] of [[a, tone], [z, h(high)]]) { g.save(); g.translate(x + w / 2, y + d / 2); g.rotate(turn); g.fillStyle = c; g.fillRect(-w / 2, -d / 2, w, d); g.restore(); } };
  const flat = (x, y, w, d, tone) => { a.fillStyle = tone; a.fillRect(x, y, w, d); };
  const blob = (x, y, r, i, flatness = .7) => { a.beginPath(); for (let n = 0; n <= 22; n++) { const u = n / 22 * Math.PI * 2, q = r * (.78 + .28 * Math.sin(u * 2 + i) * rnd(i, 7) + .2 * Math.sin(u * 3 + i * 2.3) + .09 * Math.sin(u * 7 + i)); a[n ? "lineTo" : "moveTo"](x + Math.cos(u) * q, y + Math.sin(u) * q * flatness); } a.closePath(); };
  // The shadow of something thin between two points (metres up); the higher it is, the wider and fainter.
  const shade = (x0, y0, z0, x1, y1, z1, w) => { const L = LONG * 8, pen = 1.1 + (z0 + z1) * .17, o = Math.min(1, w / (w + pen) * 1.25); for (const [colour, from] of [["0,255,0", 0], ["0,0,255", ROOF.high + .1]]) { if (Math.min(z0, z1) < from) continue; s.strokeStyle = `rgba(${colour},${o})`; s.lineWidth = w + pen; s.beginPath(); s.moveTo(x0 + SUN[0] * L * z0, y0 + SUN[1] * L * z0); s.lineTo(x1 + SUN[0] * L * z1, y1 + SUN[1] * L * z1); s.stroke(); } };
  const crack = (x, y, u, length, i, w = 1) => { a.strokeStyle = `rgba(34,37,34,${.4 + .4 * rnd(i, 8)})`; a.lineWidth = w; a.lineJoin = "round"; a.beginPath(); a.moveTo(x, y); for (let n = 0; n < length / 5; n++) { u += (rnd(i * 50 + n, 9) - .5) * .8; x += Math.cos(u) * 5; y += Math.sin(u) * 5; a.lineTo(x, y); if (rnd(i * 50 + n, 10) < .05) { a.stroke(); crack(x, y, u + (rnd(i, n) < .5 ? 1.1 : -1.1), length * .3, i * 7 + n, w * .7); a.strokeStyle = "rgba(34,37,34,.5)"; a.beginPath(); a.moveTo(x, y); } } a.stroke(); };
  const worn = (x0, y0, x1, y1, w, i, tone = "214,215,200") => { const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 1.6); a.lineCap = "butt"; a.lineWidth = w; for (let j = 0; j < n; j++) { const p = j / n, q = (j + 1.1) / n, o = clamp(.95 - .9 * rnd(i, 3) * rnd(Math.floor(j / 4) + i * 31, 4) - .5 * rnd(j + i * 97, 5) ** 2); a.strokeStyle = `rgba(${tone},${o})`; a.beginPath(); a.moveTo(mix(x0, x1, p), mix(y0, y1, p)); a.lineTo(mix(x0, x1, q), mix(y0, y1, q)); a.stroke(); } a.lineCap = "round"; };
  const tyres = (points, o = .09) => { for (const side of [-5.6, 5.6]) { const [x0, y0, cx, cy, x1, y1] = points, u = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, dx = Math.cos(u) * side, dy = Math.sin(u) * side; a.strokeStyle = `rgba(20,22,20,${o})`; a.lineWidth = 2; a.beginPath(); a.moveTo(x0 + dx, y0 + dy); a.quadraticCurveTo(cx + dx, cy + dy, x1 + dx, y1 + dy); a.stroke(); } };
  // the ground: fields of old and older asphalt, two streets
  flat(0, 0, W, H, "#565b52"); for (let i = 0; i < 1500; i++) { a.fillStyle = `rgba(${rnd(i, 4) < .5 ? "30,36,28" : "128,132,112"},${.05 + .09 * rnd(i, 5)})`; a.beginPath(); a.ellipse(rnd(i, 1) * W, rnd(i, 2) * H, 10 + 70 * rnd(i, 3), 8 + 40 * rnd(i, 6), rnd(i, 7) * 3, 0, 7); a.fill(); }
  flat(0, 1010, W, 118, "#6d6f6b"); flat(0, 994, W, 16, "#92938c"); flat(0, 1128, W, 16, "#92938c"); flat(690, 0, 104, H, "#6a6c68"); flat(676, 0, 14, 994, "#92938c"); flat(794, 0, 14, 994, "#92938c"); flat(690, 1010, 104, 118, "#6d6f6b"); for (let x = 0; x < W; x += 62) if (x < 650 || x > 830) worn(x, 1069, x + 32, 1069, 4, x); for (let y = 0; y < H; y += 62) if (y < 960 || y > 1150) worn(742, y, 742, y + 32, 4, y);
  for (let i = 0; i < 8; i++) { worn(703 + i * 12, 962, 703 + i * 12, 988, 6, i); worn(812, 1019 + i * 13, 838, 1019 + i * 13, 7, i + 9); }
  flat(860, 430, 1010, 540, "#7d8078");
  for (let i = 0; i < 260; i++) { a.fillStyle = rnd(i, 14) < .55 ? `rgba(40,44,40,${.03 + .07 * rnd(i, 15)})` : `rgba(190,192,176,${.03 + .07 * rnd(i, 15)})`; blob(860 + rnd(i, 11) * 1010, 430 + rnd(i, 12) * 540, 8 + 50 * rnd(i, 13), i); a.fill(); }
  // what years have done to it: squares cut out and filled, tar in the cracks, tyres, oil
  for (const [x, y, w, d, v, turn] of [[1494, 690, 74, 58, 92, .02], [1600, 712, 120, 34, 104, -.01], [1500, 826, 40, 96, 88, .01], [1690, 540, 96, 40, 98, .03], [1180, 838, 150, 26, 96, 0], [1376, 822, 66, 44, 112, -.03], [1770, 700, 60, 70, 90, .01], [1520, 566, 34, 52, 108, 0]]) { a.save(); a.translate(x, y); a.rotate(turn); a.fillStyle = grey(v, .8); a.fillRect(0, 0, w, d); a.strokeStyle = "rgba(30,33,30,.6)"; a.lineWidth = 1.3; a.strokeRect(0, 0, w, d); a.restore(); }
  [[1486, 640, 0, 300], [1500, 764, .1, 340], [1640, 560, 1.5, 200], [1560, 700, -.1, 280], [1090, 852, .02, 420], [1470, 860, .9, 120], [1740, 600, 1.7, 260], [1590, 760, -.6, 160], [1500, 560, .5, 120], [1300, 900, -.05, 300], [1690, 740, 2.6, 130], [1830, 560, 1.6, 340]].forEach(([x, y, u, d], i) => crack(x, y, u, d, i + 3, .9 + rnd(i, 2) * .9));
  [[1490, 740, 1650, 716, 1850, 738], [1490, 716, 1640, 742, 1850, 712], [1500, 735, 1610, 740, 1624, 660], [1520, 720, 1690, 736, 1716, 800], [1492, 560, 1500, 740, 1560, 940], [1512, 940, 1492, 760, 1700, 726], [1070, 852, 1300, 844, 1560, 862], [1060, 866, 1400, 872, 1540, 730], [1640, 730, 1760, 724, 1762, 806], [1800, 540, 1546, 556, 1512, 700]].forEach((q, i) => { tyres(q, .07 + .08 * rnd(i, 1)); tyres(q.map((v, j) => v + (rnd(i, j) - .5) * 9), .05); });
  for (let i = 0; i < 70; i++) { const x = 1490 + rnd(i, 21) * 370, y = 530 + rnd(i, 22) * 420; a.fillStyle = `rgba(18,20,19,${.12 + .3 * rnd(i, 23)})`; blob(x, y, 1.4 + 5 * rnd(i, 24) ** 2, i, .9); a.fill(); } for (const [x, y, r] of [[1548, 716, 9], [1532, 742, 6], [1664, 700, 5], [1428, 850, 7]]) { a.fillStyle = "rgba(28,31,29,.85)"; blob(x, y, r, x); a.fill(); a.strokeStyle = "rgba(196,198,182,.6)"; a.lineWidth = 1.2; blob(x + .8, y + .8, r * 1.12, x); a.stroke(); }
  for (const [x, y] of [[1546, 800], [1650, 772], [1300, 858]]) { a.fillStyle = "#3b3f3b"; a.fillRect(x, y, 6, 5); a.strokeStyle = "rgba(190,190,176,.7)"; a.lineWidth = .8; a.strokeRect(x - .6, y - .6, 7.2, 6.2); }
  worn(1510, 668, 1510, 628, 2, 77); worn(1510, 628, 1505, 638, 2, 78); worn(1510, 628, 1515, 638, 2, 79);
  // the other houses
  const PLACES = [[40, 60, 230, 170, 60], [330, 40, 260, 220, 90], [60, 330, 180, 300, 74], [330, 360, 290, 150, 66], [320, 600, 300, 320, 100], [50, 720, 200, 210, 60], [880, 50, 330, 220, 80], [1290, 60, 220, 210, 118], [1620, 40, 330, 210, 70], [2030, 60, 300, 280, 92], [2020, 460, 260, 210, 64], [2060, 760, 280, 180, 82], [60, 1190, 260, 180, 70], [380, 1200, 240, 180, 84], [860, 1190, 380, 180, 60], [1330, 1200, 200, 170, 100], [1620, 1190, 420, 190, 74], [2120, 1200, 220, 180, 66]];
  PLACES.forEach(([x, y, w, d, high], i) => { high = high / 9.4; const tone = ["#8f9088", "#747670", "#a8a89e", "#85796e", "#9a9b93"][i % 5]; both(x, y, w, d, "#6f716b", high + .7); both(x + 5, y + 5, w - 10, d - 10, tone, high); for (let j = 0; j < 14; j++) { a.fillStyle = `rgba(50,54,48,${.05 + .12 * rnd(i, j)})`; blob(x + 26 + rnd(i, j + 80) * (w - 52), y + 26 + rnd(i, j + 99) * (d - 52), 6 + 20 * rnd(i, j + 60), j + i); a.fill(); } for (let n = 0; n < 7; n++) both(x + 20 + rnd(i, n) * (w - 60), y + 20 + rnd(i, n + 20) * (d - 60), 9 + rnd(i, n + 40) * 26, 9 + rnd(i, n + 60) * 20, rnd(i, n) < .5 ? "#b9b9b0" : "#5b5d58", high + .7 + rnd(i, n + 9) * 1.8); });
  roofs(); cars(); trees();
  // Our roof: rolls of felt, laid and mended, gravel, dried pools, plant that has dripped for years.
  function roofs() {
    const R = ROOF, T = R.high, at = (x, y) => [R.x + x, R.y + y]; both(R.x, R.y, R.w, R.h, "#a2a399", T + .6); for (let i = 0; i < 90; i++) { const top = rnd(i, 1) < .5, u = rnd(i, 2); a.fillStyle = `rgba(48,52,46,${.08 + .2 * rnd(i, 3)})`; if (rnd(i, 4) < .6) a.fillRect(R.x + u * R.w, R.y + (top ? 0 : R.h - 6), 1 + 9 * rnd(i, 5), 6); else a.fillRect(R.x + (top ? 0 : R.w - 6), R.y + u * R.h, 6, 1 + 9 * rnd(i, 5)); }
    both(R.x + 6, R.y + 6, R.w - 12, R.h - 12, "#7b7e76", T); a.save(); z.save(); a.beginPath(); a.rect(R.x + 6, R.y + 6, R.w - 12, R.h - 12); a.clip();
    for (let i = 0, x = 6; x < R.w; x += 8.2, i++) { flat(R.x + x, R.y, 8.2, R.h, grey(rnd(i, 1) < .5 ? 90 : 160, .05 + .13 * rnd(i, 2))); a.strokeStyle = `rgba(44,47,42,${.25 + .3 * rnd(i, 3)})`; a.lineWidth = .7; a.beginPath(); for (let y = 0; y <= R.h; y += 12) a.lineTo(R.x + x + (rnd(i * 40 + y, 4) - .5) * .9, R.y + y); a.stroke(); for (let y = 40 + 90 * rnd(i, 5); y < R.h; y += 84) { a.beginPath(); a.moveTo(R.x + x, R.y + y); a.lineTo(R.x + x + 8.2, R.y + y); a.stroke(); } }
    for (const [x, y, w, d, v, o] of [[112, 40, 26, 74, 58, .75], [262, 150, 58, 30, 62, .7], [402, 146, 40, 34, 54, .8], [196, 236, 33, 44, 66, .6], [300, 20, 30, 28, 190, .5], [120, 170, 24, 26, 186, .4]]) { a.fillStyle = grey(v, o); a.fillRect(...at(x, y), w, d); a.strokeStyle = "rgba(26,28,26,.6)"; a.lineWidth = 1; a.strokeRect(...at(x, y), w, d); }
    [[250, 230, 34, .5], [170, 158, 30, .6], [370, 160, 38, .5], [440, 220, 24, 1.3], [290, 64, 26, .6], [108, 236, 28, .7], [322, 262, 30, .3], [420, 268, 18, .5]].forEach(([x, y, r, f], i) => { const [X, Y] = at(x, y); a.fillStyle = "rgba(38,42,38,.22)"; blob(X, Y, r, i + 5, f); a.fill(); for (const [q, o] of [[1, .42], [.8, .22], [.52, .2]]) { a.strokeStyle = `rgba(206,207,190,${o})`; a.lineWidth = 1.5; blob(X + i % 2, Y, r * q, i + 5, f); a.stroke(); } a.fillStyle = "rgba(24,27,25,.28)"; blob(X + 2, Y + 1, r * .4, i + 9, f); a.fill(); });
    for (let i = 0; i < 9000; i++) { const x = rnd(i, 31) * R.w, y = rnd(i, 32) * R.h, thick = .5 + .5 * Math.sin(x * .021 + 2) * Math.cos(y * .034 + 1); if (rnd(i, 33) > thick) continue; a.fillStyle = rnd(i, 34) < .5 ? "rgba(214,214,198,.34)" : "rgba(30,33,30,.3)"; a.fillRect(...at(x, y), .5 + .7 * rnd(i, 35), .5 + .6 * rnd(i, 36)); }
    const streaks = (x, y, w, length, n, i) => { for (let j = 0; j < n; j++) { const X = R.x + x + rnd(i, j) * w, Y = R.y + y, l = length * (.3 + .7 * rnd(i, j + 50)), g = a.createLinearGradient(0, Y, 0, Y + l); g.addColorStop(0, `rgba(${rnd(i, j + 9) < .75 ? "26,28,25" : "210,208,186"},${.12 + .3 * rnd(i, j + 30)})`); g.addColorStop(1, "rgba(40,42,38,0)"); a.fillStyle = g; a.fillRect(X, Y, .8 + 2.6 * rnd(i, j + 70), l); } };
    streaks(330, 238, 104, 44, 34, 1); streaks(152, 252, 92, 34, 26, 2); streaks(128, 124, 84, 62, 26, 3); streaks(392, 122, 56, 56, 22, 4); a.restore(); z.restore();
    // slabs to walk on, from the hatch to the machines; pipes on their feet
    for (let i = 0; i < 26; i++) { const [x, y] = i < 14 ? [232 + i * 7, 186] : [323, 186 - (i - 14) * 7.2]; a.save(); a.translate(R.x + x, R.y + y); a.rotate((rnd(i, 3) - .5) * .12); a.fillStyle = grey(150 + 40 * rnd(i, 4), .85); a.fillRect(0, 0, 5.8, 5.8); a.restore(); }
    const run = (points, w, high, tone) => { for (const [g, c] of [[a, tone], [z, h(T + high)]]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.beginPath(); points.forEach(([x, y]) => g.lineTo(R.x + x, R.y + y)); g.stroke(); } };
    run([[212, 98], [300, 98], [300, 140], [380, 140], [380, 196]], 2.2, .4, "#a9aaa0"); run([[212, 104], [294, 104], [294, 146], [374, 146], [374, 196]], 1.4, .4, "#8b8d85"); run([[170, 126], [170, 214]], 1.8, .35, "#9c9d94"); run([[448, 92], [464, 92]], 1.6, .3, "#a9aaa0"); run([[244, 230], [330, 222]], 1.6, .35, "#6d706a");
    const box = (x, y, w, d, v, high, i) => { both(R.x + x - .8, R.y + y - .8, w + 1.6, d + 1.6, grey(v - 50), T + high - .15); both(R.x + x, R.y + y, w, d, grey(v), T + high); a.save(); a.beginPath(); a.rect(R.x + x, R.y + y, w, d); a.clip(); for (let j = 0; j < 9; j++) { a.fillStyle = `rgba(${j % 3 ? "52,54,46" : "226,226,212"},${.06 + .14 * rnd(i, j)})`; blob(R.x + x + rnd(i, j + 10) * w, R.y + y + rnd(i, j + 20) * d, 4 + 14 * rnd(i, j + 30), j + i * 9); a.fill(); } a.restore(); };
    box(128, 68, 84, 56, 146, 2.2, 1); a.strokeStyle = "rgba(50,53,48,.45)"; a.lineWidth = .8; for (let x = 136; x < 212; x += 9) { a.beginPath(); a.moveTo(...at(x, 69)); a.lineTo(...at(x, 123)); a.stroke(); }
    for (const [x, y, r] of [[146, 84, 5.4], [162, 84, 3.6]]) for (const [g, c, q] of [[a, "#b9bab0", 1], [z, h(T + 4.4), 1], [a, "#1d201e", .66]]) { g.fillStyle = c; g.beginPath(); g.arc(R.x + x, R.y + y, r * q, 0, 7); g.fill(); }
    box(392, 60, 56, 62, 156, 2.9, 2); both(R.x + 402, R.y + 122, 14, 2, "#3c403c", T + .1); box(330, 196, 104, 42, 132, 1.5, 3); box(152, 212, 40, 40, 126, 1.4, 4); box(204, 213, 40, 39, 134, 1.4, 5);
    const fan = (x, y, r, i) => { const [X, Y] = at(x, y); a.fillStyle = "#6f726b"; a.beginPath(); a.arc(X, Y, r + 1.8, 0, 7); a.fill(); a.fillStyle = "#1f2220"; a.beginPath(); a.arc(X, Y, r, 0, 7); a.fill(); z.fillStyle = h(T + 1.1); z.beginPath(); z.arc(X, Y, r, 0, 7); z.fill(); for (let j = 0; j < 5; j++) { const u = j * 1.2566 + i; a.fillStyle = "rgba(140,142,132,.55)"; a.beginPath(); a.moveTo(X, Y); a.arc(X, Y, r * .92, u, u + .62); a.fill(); } a.strokeStyle = "rgba(196,197,184,.5)"; a.lineWidth = .5; for (let q = r * .3; q < r; q += r * .22) { a.beginPath(); a.arc(X, Y, q, 0, 7); a.stroke(); } a.fillStyle = "#85877f"; a.beginPath(); a.arc(X, Y, r * .17, 0, 7); a.fill(); };
    fan(357, 217, 16, 1); fan(407, 217, 16, 2); fan(172, 232, 14, 3); fan(224, 232.5, 14, 4);
    [[232, 58], [262, 58]].forEach(([x, y], i) => { both(R.x + x, R.y + y, 22, 28, "#b4b5aa", T + .55); for (let j = 0; j < 2; j++) { const g = a.createLinearGradient(R.x + x, R.y + y + j * 13, R.x + x + 20, R.y + y + 13 + j * 13); g.addColorStop(0, "#29302f"); g.addColorStop(.55, i ? "#59645f" : "#3a4341"); g.addColorStop(1, "#222827"); a.fillStyle = g; a.fillRect(R.x + x + 2, R.y + y + 2 + j * 12.6, 18, 11.2); } a.strokeStyle = "rgba(230,232,214,.5)"; a.lineWidth = .9; a.beginPath(); a.moveTo(R.x + x + 5, R.y + y + 11); a.lineTo(R.x + x + 14, R.y + y + 4); a.stroke(); });
    both(R.x + 272, R.y + 200, 10, 10, "#b3b4aa", T + .4); flat(R.x + 273.4, R.y + 201.4, 7.2, 7.2, "#121413"); both(R.x + 283.4, R.y + 200, 9, 10, "#8f918a", T + .9, .06);                         // the hatch, left open
    for (const x of [452, 456.5]) { a.strokeStyle = "#c3c4b8"; a.lineWidth = .9; a.beginPath(); a.moveTo(R.x + x, R.y + 266); a.lineTo(R.x + x, R.y + 294); a.stroke(); }
    // rails, an aerial, the flues: their shadows only
    for (let x = 10; x < 466; x += 14) shade(R.x + x, R.y + 7, T + .1, R.x + x, R.y + 7, T + 1.1, .5); for (let y = 10; y < 284; y += 14) shade(R.x + 7, R.y + y, T + .1, R.x + 7, R.y + y, T + 1.1, .5); for (const m of [.6, 1.1]) { shade(R.x + 7, R.y + 7, T + m, R.x + 463, R.y + 7, T + m, .5); shade(R.x + 7, R.y + 7, T + m, R.x + 7, R.y + 283, T + m, .5); }
    { const [x, y] = at(330, 40); for (const d of [-1.6, 1.6]) shade(x + d, y, T + .1, x + d * .3, y, T + 6.5, .7); for (let m = 0; m < 6; m += .55) shade(x - 1.5, y, T + m + .1, x + 1.5, y, T + m + .6, .4); for (const [m, l] of [[5.2, 9], [5.7, 7], [6.2, 5]]) shade(x - l, y - l * .5, T + m, x + l, y + l * .5, T + m, .5); shade(x, y, T + 6, ...at(464, 120), T + .3, .3); shade(x, y, T + 6, ...at(240, 150), T + .3, .3); a.fillStyle = "#c6c7bb"; a.beginPath(); a.arc(x, y, 2, 0, 7); a.fill(); a.strokeStyle = "rgba(200,201,188,.8)"; a.lineWidth = .6; for (const l of [9, 7, 5]) { a.beginPath(); a.moveTo(x - l, y - l * .5 - 4 + l * .5); a.lineTo(x + l, y + l * .5 - 4 + l * .5); a.stroke(); } }
  }
  // Cars: paint, glass and roof each their own tone; no two parked alike.
  function cars() {
    const PAINT = [[224, 236], [206, 220], [238, 246], [150, 170], [172, 188], [108, 126], [62, 80], [40, 58], [196, 208], [92, 104], [230, 240], [128, 116]];
    const car = (x, y, turn, i, van) => { const [v, top] = PAINT[Math.floor(rnd(i, 31) * PAINT.length)], l = van ? 44 : 33 + rnd(i, 32) * 5, w = van ? 8.2 : 7 + rnd(i, 33) * .6, G = (n, o) => grey(Math.round(n), o); a.save(); a.translate(x, y); a.rotate(turn); z.save(); z.translate(x, y); z.rotate(turn);
      a.fillStyle = "rgba(10,12,11,.4)"; a.beginPath(); a.roundRect(-w - 1, -l / 2 - .6, w * 2 + 2, l + 1.4, 4); a.fill();
      const shell = (g, q) => { g.beginPath(); g.moveTo(-w * q, -l * .36); g.quadraticCurveTo(-w * q, -l * .5 * q, -w * .5, -l * .5 * q); g.quadraticCurveTo(0, -l * .515 * q, w * .5, -l * .5 * q); g.quadraticCurveTo(w * q, -l * .5 * q, w * q, -l * .36); g.lineTo(w * q, l * .4); g.quadraticCurveTo(w * q, l * .5 * q, w * .6, l * .5 * q); g.lineTo(-w * .6, l * .5 * q); g.quadraticCurveTo(-w * q, l * .5 * q, -w * q, l * .4); g.closePath(); };
      const over = a.createLinearGradient(-w, 0, w, 0); over.addColorStop(0, G(v * .62)); over.addColorStop(.2, G(v)); over.addColorStop(.62, G(v * .95)); over.addColorStop(1, G(v * .5)); a.fillStyle = over; shell(a, 1); a.fill(); z.fillStyle = h(.55); shell(z, 1); z.fill(); z.fillStyle = h(.9); shell(z, .86); z.fill();
      const glass = (y0, w0, y1, w1, bend) => { a.beginPath(); a.moveTo(-w0, y0); a.quadraticCurveTo(0, y0 - bend, w0, y0); a.lineTo(w1, y1); a.quadraticCurveTo(0, y1 - bend * .6, -w1, y1); a.closePath(); const g = a.createLinearGradient(-w0, y0, w0, y1); g.addColorStop(0, "#171b1b"); g.addColorStop(.45, "#353e3c"); g.addColorStop(.6, rnd(i, 40) < .4 ? "#8e9994" : "#29302f"); g.addColorStop(1, "#141717"); a.fillStyle = g; a.fill(); };
      for (const e of [-1, 1]) { a.fillStyle = G(v * .8); a.beginPath(); a.ellipse(e * (w + 1), -l * (van ? .3 : .17), 1.3, .8, e * .4, 0, 7); a.fill(); a.fillStyle = "rgba(235,238,225,.8)"; a.fillRect(e * w * .72 - 1, -l * .485, 2, 1); a.fillStyle = "rgba(60,30,26,.8)"; a.fillRect(e * w * .74 - 1, l * .475, 2, .9); }
      if (van) { glass(-l * .37, w * .84, -l * .27, w * .9, 1.6); a.fillStyle = G(top * .92); a.beginPath(); a.roundRect(-w * .93, -l * .27, w * 1.86, l * .755, 1.6); a.fill(); a.strokeStyle = "rgba(30,32,30,.3)"; a.lineWidth = .5; for (let j = 0; j < 7; j++) { a.beginPath(); a.moveTo(-w * .8, -l * .2 + j * l * .1); a.lineTo(w * .8, -l * .2 + j * l * .1); a.stroke(); } a.fillStyle = "rgba(60,56,44,.18)"; blob(1, l * .2, 7, i); a.fill(); a.fillStyle = "#777970"; a.fillRect(-w * .66, -l * .1, 1, l * .5); a.fillRect(w * .56, -l * .1, 1, l * .5); z.fillStyle = h(2.5); z.beginPath(); z.roundRect(-w * .93, -l * .27, w * 1.86, l * .755, 1.6); z.fill(); }
      else { const back = .3 + .08 * rnd(i, 35); for (const e of [-1, 1]) { a.strokeStyle = "#1b1f1e"; a.lineWidth = 1.5; a.beginPath(); a.moveTo(e * w * .84, -l * .12); a.quadraticCurveTo(e * w * .9, l * .05, e * w * .8, l * back * .86); a.stroke(); } glass(-l * .19, w * .84, -l * .06, w * .7, 1.8); glass(l * back, w * .72, l * (back - .09), w * .66, -1.4); const r = a.createLinearGradient(-w * .7, -l * .1, w * .7, l * .2); r.addColorStop(0, G(Math.min(255, top * 1.05))); r.addColorStop(1, G(top * .8)); a.fillStyle = r; a.beginPath(); a.roundRect(-w * .7, -l * .07, w * 1.4, l * (back - .02), 2.4); a.fill(); if (rnd(i, 36) < .3) { a.fillStyle = "#23292a"; a.beginPath(); a.roundRect(-w * .42, -l * .01, w * .84, l * .1, .8); a.fill(); }
        a.strokeStyle = "rgba(20,22,20,.3)"; a.lineWidth = .4; a.beginPath(); a.moveTo(-w * .6, -l * .46); a.quadraticCurveTo(-w * .74, -l * .3, -w * .8, -l * .2); a.moveTo(w * .6, -l * .46); a.quadraticCurveTo(w * .74, -l * .3, w * .8, -l * .2); a.moveTo(-w * .7, l * (back + .03)); a.lineTo(w * .7, l * (back + .03)); a.stroke(); z.fillStyle = h(1.2); z.beginPath(); z.roundRect(-w * .84, -l * .15, w * 1.68, l * (back + .1), 3); z.fill(); z.fillStyle = h(1.48); z.beginPath(); z.roundRect(-w * .7, -l * .07, w * 1.4, l * (back - .02), 2.4); z.fill(); }
      a.restore(); z.restore(); };
    let n = 0; const bays = (x, y, count, empty = [], vans = []) => { for (let i = 0; i <= count; i++) { worn(x + i * 23, y, x + i * 23, y + 43, 1.7, n + 500); if (i < count) { a.fillStyle = `rgba(20,22,20,${.1 + .25 * rnd(n, 41)})`; blob(x + i * 23 + 11 + 3 * rnd(n, 42), y + 14 + 16 * rnd(n, 43), 2 + 4 * rnd(n, 44), n); a.fill(); } if (i < count && !empty.includes(i) && rnd(n + 7, 3) < .84) car(x + i * 23 + 11.5 + (rnd(n, 4) - .5) * 3, y + 22 + (rnd(n, 5) - .5) * 6, (rnd(n, 6) - .5) * .11 + (rnd(n, 7) < .5 ? Math.PI : 0), n + 11, vans.includes(i)); n++; } };
    bays(1524, 470, 14); bays(1524, 596, 14, [3, 4, 9]); bays(1524, 640, 14, [1, 5, 10], [7]); worn(1524, 640, 1846, 640, 1.7, 900); bays(1524, 776, 14, [2, 6], [4]); bays(1524, 820, 14, [0, 6, 7]); worn(1524, 820, 1846, 820, 1.7, 901); bays(880, 904, 42, [9, 10, 17, 22, 28, 33, 34]);
    for (let i = 0; i < 26; i++) car(40 + rnd(i, 51) * 2300, rnd(i, 52) < .5 ? 1040 : 1098, Math.PI / 2 + (rnd(i, 53) - .5) * .05, i + 300); for (let i = 0; i < 9; i++) car(rnd(i, 61) < .5 ? 716 : 768, 40 + i * 148, (rnd(i, 63) - .5) * .05, i + 400); car(1700, 716, Math.PI / 2 + .04, 431);
    // one trolley, far from any shop
    a.save(); a.translate(1655, 668); a.rotate(.5); a.strokeStyle = "rgba(214,216,204,.95)"; a.lineWidth = .5; a.strokeRect(-2.6, -4, 5.2, 8); for (let j = -3; j < 4; j++) { a.beginPath(); a.moveTo(-2.6, j); a.lineTo(2.6, j); a.stroke(); } a.fillStyle = "#8d3b2c"; a.fillRect(-2.8, 4, 5.6, 1.1); a.restore(); for (let j = 0; j < 5; j++) shade(1652 + j * 1.3, 664, .4, 1654 + j * 1.3, 672, 1, .5);
  }
  // Trees in winter: every branch forks, and its shadow is drawn with it.
  function trees() {
    const lump = (x, y, r, i, m = 3) => { for (let j = 0; j < 26; j++) { const u = rnd(i * 40 + j, 1) * 7, d = Math.sqrt(rnd(i * 40 + j, 2)) * r * .8, q = r * (.16 + .18 * rnd(i * 40 + j, 3)); z.globalCompositeOperation = "lighten"; for (const [g, c] of [[z, h(m * (1 - .6 * d / r) * (.7 + .3 * rnd(i, j)))], [a, ["#39422f", "#4d5742", "#2c3426"][j % 3]]]) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(u) * d, y + Math.sin(u) * d, q, 0, 7); g.fill(); } z.globalCompositeOperation = "source-over"; } };
    const bare = (x, y, tall, i) => { let c = i * 211; const R0 = () => rnd(c++, 17), limb = (x0, y0, z0, u, up, l, w, level) => { const x1 = x0 + Math.cos(u) * Math.cos(up) * l * 8, y1 = y0 + Math.sin(u) * Math.cos(up) * l * 8, z1 = z0 + Math.sin(up) * l; shade(x0, y0, z0, x1, y1, z1, w); a.strokeStyle = `rgba(${level < 2 ? "112,108,94" : "88,84,72"},${level > 3 ? .55 : .9})`; a.lineWidth = Math.max(w, .35); a.beginPath(); a.moveTo(x0, y0); a.lineTo(x1, y1); a.stroke(); if (level === 5) return; const n = level === 0 ? 4 : level < 3 ? 3 : 2; for (let j = 0; j < n; j++) limb(x1, y1, z1, level === 0 ? j * 6.283 / n + R0() * 1.2 : u + (j - (n - 1) / 2) * .8 + (R0() - .5) * .7, clamp((level === 0 ? .95 : up - .12) + (R0() - .5) * .5, -.1, 1.4), l * (.62 + .24 * R0()), w * .6, level + 1); }; limb(x, y, 0, R0() * 6.28, 1.52, tall * .3, tall * .28, 0); };
    let k = 0; for (const [x, y, tall] of [[1500, 556, 11], [1548, 536, 17], [1622, 534, 13], [1700, 530, 13], [1786, 528, 11], [1496, 700, 9], [1500, 800, 10], [1838, 590, 11], [972, 560, 16.5], [984, 650, 17], [966, 742, 16], [1096, 498, 23], [1206, 494, 25], [1318, 500, 22], [1110, 846, 8], [1290, 850, 9]]) bare(x, y, tall, ++k);
    for (let x = 830; x < 2380; x += 92) bare(x + rnd(k, 71) * 20, 982, 7 + rnd(k, 73) * 3, ++k); for (let x = 20; x < 660; x += 104) bare(x, 966 + rnd(k, 72) * 12, 9 + rnd(k, 73) * 4, ++k); for (let y = 30; y < 940; y += 110) bare(650, y, 9 + rnd(k, 73) * 4, ++k); for (let y = 440; y < 940; y += 74) bare(1905 + rnd(k, 71) * 16, y, 9 + rnd(k, 73) * 4, ++k);
    for (let i = 0; i < 20; i++) lump(870 + rnd(i, 81) * 900, 330 + rnd(i, 82) * 40, 13 + 14 * rnd(i, 83), i + 60, 6);
    // two islands with a kerb and a little green
    for (const [x, y, d] of [[1500, 594, 92], [1500, 774, 92]]) { a.strokeStyle = "#a9aa9f"; a.lineWidth = 2; a.beginPath(); a.roundRect(x - 9, y, 20, d, 9); a.stroke(); a.fillStyle = "rgba(66,62,48,.8)"; a.fill(); for (let j = 0; j < 7; j++) lump(x + rnd(x + j, y) * 4 - 1, y + 10 + j * 11.5, 5 + 4 * rnd(j, y), j + y, .9); }
    for (const [x, y] of [[1569, 686], [1754, 686], [1660, 866]]) { shade(x, y, 0, x, y, 7, .9); shade(x, y, 7, x + 9, y, 7.1, 1.1); a.strokeStyle = "#c2c3b6"; a.lineWidth = 1.1; a.beginPath(); a.moveTo(x, y); a.lineTo(x + 9, y); a.stroke(); }
  }
  z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = "lighter"; z.drawImage(s.canvas, 0, 0); return { tone: picture(a.canvas), high: picture(z.canvas) };
};
const land = once(() => ({ far: survey(0, 0, 1), near: survey(NEARBY[0], NEARBY[1], LAND[0] / NEARBY[2]) }));
const ABOVE = program("above", `
    uniform sampler2D tone, high, toneNear, highNear; uniform vec2 middle, sunny; uniform vec4 nearby; uniform float across, up, turned_, long_; const vec2 L = vec2(300., 168.75);
    float in_(vec2 p, out vec2 u) { u = (p - nearby.xy) / nearby.zw; vec2 e = min(u, 1. - u); return smoothstep(.002, .03, min(e.x, e.y)); }
    vec3 map(vec2 p, float lod) { vec2 u; float k = in_(p, u); return k > .5 ? textureLod(highNear, u, lod + .5).rgb : textureLod(high, p / L, lod).rgb; }
    float h(vec2 p) { return map(p, 0.).r * 16.; }
    void main() {
      vec2 q = (at - .5) * vec2(across, across * .5625); float c_ = cos(turned_), s_ = sin(turned_); q = mat2(c_, s_, -s_, c_) * q; vec2 g = middle + q, lean = q / up; float z = 16.; vec2 p = g; for (int i = 0; i < 60; i++) { p = g - lean * z; float k = h(p); if (k >= z) break; z -= .27; } z = max(z, 0.); p = g - lean * z;
      vec2 u; float k = in_(p, u); vec3 c = mix(textureLod(tone, p / L, 0.).rgb, textureLod(toneNear, u, clamp(log2(nearby.z / 2400. * 1920. / across) * -1., 0., 4.)).rgb, k); c = pow(c, vec3(2.2));
      float here = h(p); vec2 e = vec2(.2, 0); vec3 n = normalize(vec3(h(p - e.xy) - h(p + e.xy), h(p - e.yx) - h(p + e.yx), .9));
      c *= .62 + .62 * fog(p * .9) + .3 * (cloud(p * 5.) - .5) + .22 * (dice(floor(p * 22.)) - .5);
      vec3 sun = normalize(vec3(-sunny * long_, 1.)); vec2 fray = .22 * (vec2(cloud(p * 2.3), cloud(p * 2.3 + 40.)) - .5);                      // edges are never quite straight from up here
      float lit = 1., j = dice(gl_FragCoord.xy); for (int i = 0; i < 90; i++) { float x = (float(i) + j) / 90., s = .25 + 36. * x * x, soft = .05 + .022 * s; lit = min(lit, smoothstep(-soft, soft, here + s / long_ - h(p + fray - sunny * s) + .03)); if (lit <= 0.) break; }
      vec3 thin = map(p + sunny * long_ * here + fray * .5, 0.); lit *= 1. - .93 * min(here < 7. ? thin.g : thin.b, 1.);
      float sky = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .785 + j; vec2 o = vec2(cos(a), sin(a)); sky += clamp(1. - max(h(p + o * 1.7) - here, 0.) / 4., 0., 1.) * .6 + .4 * clamp(1. - max(h(p + o * .6) - here, 0.) / 1.2, 0., 1.); } sky /= 8.;
      colour = vec4(c * (max(dot(n, sun), 0.) * vec3(4.1, 4., 3.6) * lit + sky * vec3(.3, .35, .36)), 1); }`);
// From far off through a long lens: a little soft, whites that bloom, haze in drifts, one side of the picture better exposed.
const FAROFF = program("far off", `
    uniform sampler2D seen; uniform float drift, blur; vec3 get(vec2 u) { return textureLod(seen, vec2(u.x, 1. - u.y), 0.).rgb; }
    void main() {
      vec2 px = 1. / vec2(1920, 1080); vec3 c = vec3(0), b = vec3(0); float a0 = dice(gl_FragCoord.xy) * 6.2831853; vec2 swim = 1.6 * px * (vec2(cloud(vec3(at * 9., drift)), cloud(vec3(at * 9. + 30., drift))) - .5) * 2.;
      for (int i = 0; i < 24; i++) { float a = float(i) * 2.399963, r = sqrt((float(i) + .5) / 24.); c += get(at + swim + vec2(cos(a), sin(a)) * r * blur * px); }
      for (int i = 0; i < 32; i++) { float a = float(i) * 2.399963 + a0, r = (float(i) + .5) / 32.; b += max(get(at + vec2(cos(a), sin(a)) * r * 74. * px) - .5, 0.) * (1. - r * .8); } c = c / 24. + b / 32. * .85;
      float mist = .05 + .15 * cloud(vec3(at * vec2(2.4, 1.6) + 3., drift * .2)); c = mix(c, vec3(.33, .37, .35), mist); c *= 1.12 - .5 * smoothstep(.25, 1.05, length((at - vec2(.46, .46)) * vec2(1.15, 1.))) + .16 * (cloud(vec2(at.x * 1.7 + 5., at.y * 1.3)) - .5); colour = vec4(c, 1); }`);
const AIR = once(() => target(1920, 1080));
const aloft = (middle, across, up, turned_, t) => { const { far, near } = land(); draw(ABOVE, AIR(), { tone: far.tone, high: far.high, toneNear: near.tone, highNear: near.high, nearby: NEARBY.map((v) => v / LANDPX), middle, across, up, turned_, sunny: SUN, long_: LONG }); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, new Float32Array(4)); draw(FAROFF, SHOWN(), { seen: AIR(), drift: t * 1.3, blur: 3.1 }); return SHOWN(); };
// ---------------------------------------------------------------- the program: every machine of the building, and what it is for
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i + 1));
const MACHINES = [
  ...each(8, (n) => [`Air handler ${n}`, `Fresh air for floor ${n}`]),
  ["Boiler 1", "Heats floors 1 to 4"], ["Boiler 2", "Heats floors 5 to 8"], ["Boiler 3", "Hot water"], ["Clock 1", "Tells the time in the hall"], ["Clock 2", "Tells it on floor 8"], ["Compressor 1", "Opens the car park gate"], ["Compressor 2", "Shuts it again"],
  ...each(24, (n) => [`Door ${n}`, `${n % 2 ? "Front" : "Back"} stairs, floor ${Math.ceil(n / 2) > 8 ? "B" + (Math.ceil(n / 2) - 8) : Math.ceil(n / 2)}`]),
  ["Fan 1", "Cools the lift motors"], ["Fan 2", "Dries the bicycle room"], ["Fan 3", ""], ["Fan 4", "Clears the kitchen smoke"], ["Fan 5", "Cools the computer room"], ["Fan 6", "Airs the car park"],
  ...each(16, (n) => [`Fan ${n + 6}`, `Washroom ${n}, floor ${Math.ceil(n / 2)}`]),
  ...each(8, (n) => [`Fridge ${n}`, `Milk, floor ${n}`]), ...each(4, (n) => [`Lift ${n}`, n < 4 ? "People" : "Pianos, mostly"]),
  ...each(64, (n) => [`Light circuit ${n}`, `Lights floor ${Math.ceil(n / 8)}, part ${(n - 1) % 8 + 1}`]), ["Pump 1", "Keeps the basement dry"], ["Pump 2", "Lifts water to the roof"], ["Pump 3", "Stands in for pump 2"],
  ...each(64, (n) => [`Radiator ${n}`, `Warms floor ${Math.ceil(n / 8)}, room ${(n - 1) % 8 + 1}`]), ...each(8, (n) => [`Water heater ${n}`, `Tea, floor ${n}`]),
];
const COUNT = MACHINES.length, KNOWN = MACHINES.filter((m) => m[1]).length, THREE = MACHINES.findIndex((m) => m[0] === "Fan 3");
if (COUNT !== 212 || KNOWN !== 211 || TOTAL.years !== 51) throw new Error(`the figures do not agree: ${COUNT}, ${KNOWN}, ${TOTAL.years}`);
const UI = "Inter", AMBER = "#ffab4a", PALE = "#f3f3f0", DIM = "#8b9095", FAINT = "#5d6267", EDGE = "rgba(255,255,255,.10)";
const face = sheet(2400, 1500); let faceTex;
const dot = (g, x, y, r, on) => { if (on > 0) { const s = g.createRadialGradient(x, y, 0, x, y, r * 4.4); s.addColorStop(0, `rgba(255,150,50,${.42 * on})`); s.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = s; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); } g.fillStyle = on > 0 ? `color-mix(in oklab, ${AMBER} ${on * 100}%, #4a4e53)` : "#4a4e53"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ROW = 168;
// Each view draws itself on a sheet of 2400 by 1500 whose middle is the middle of the picture.
function list(g, t, top, { found = 0 } = {}) {
  g.fillStyle = "#0c0d0f"; g.fillRect(0, 0, 2400, 1500); g.fillStyle = "#121316"; g.fillRect(300, 0, 1800, 1500);
  for (let i = Math.max(0, Math.floor((top - 200) / ROW)); i < COUNT && i * ROW - top < 1500; i++) { const y = Math.round(i * ROW - top), [name, why] = MACHINES[i], mine = i === THREE ? found : 0; if (y < -ROW) continue;
    if (mine > 0) { g.fillStyle = `rgba(255,171,74,${.09 * mine})`; g.fillRect(300, y, 1800, ROW); g.fillStyle = `rgba(255,171,74,${mine})`; g.fillRect(300, y, 5, ROW); }
    dot(g, 386, y + 84, 11, 1); text(g, name, 440, y + 76, `600 54px ${UI}`, PALE, "left", -.8); if (why) text(g, why, 440, y + 130, `400 40px ${UI}`, DIM, "left", -.2); else { g.globalAlpha = Math.max(.25, found); g.fillStyle = AMBER; g.fillRect(441, y + 122, 96, 3); g.globalAlpha = 1; }
    text(g, String(i + 1).padStart(3, "0"), 2036, y + 100, `400 36px ${UI}`, FAINT, "right"); g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(440, y + ROW - 1, 1660, 1); }
}
const typedIn = (s, t, from, rate = 40) => s.slice(0, Math.max(0, Math.floor((t - from) * rate)));
const POWER = `${KW.toFixed(1)} kW`, CARD = [["Running for", `${TOTAL.years} years`], ["Costs", `£${whole(TOTAL.yearly)} a year`], ["Duct", "Bricked up in 1977"], ["Cools", "Nothing"]];
// The card of fan 3. on: is it running; press: how far the button is down; over: is the hand on it; from: when each line is typed.
function card(g, t, { on = 1, press = 0, over = 0, from = [] }) {
  g.fillStyle = "#0b0c0e"; g.fillRect(0, 0, 2400, 1500); const x = 380, y = 190, w = 1640, h = 1120;
  g.save(); g.shadowColor = "rgba(0,0,0,.7)"; g.shadowBlur = 80; g.shadowOffsetY = 30; g.fillStyle = "#151619"; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); g.restore(); g.strokeStyle = `color-mix(in oklab, rgba(255,171,74,.62) ${on * 100}%, rgba(255,255,255,.14))`; g.lineWidth = 2; g.beginPath(); g.roundRect(x + 1, y + 1, w - 2, h - 2, 33); g.stroke();
  dot(g, x + 92, y + 118, 15, on); text(g, "Fan 3", x + 140, y + 142, `600 76px ${UI}`, PALE, "left", -1.6); g.font = `500 38px ${UI}`; const tag = on > .5 ? "Running" : "Off", tw = g.measureText(tag).width; g.fillStyle = on > .5 ? "rgba(255,171,74,.14)" : "rgba(255,255,255,.08)"; g.beginPath(); g.roundRect(x + 392, y + 84, tw + 52, 66, 16); g.fill(); text(g, tag, x + 418, y + 130, `500 38px ${UI}`, on > .5 ? AMBER : DIM); text(g, `Basement, ${POWER}`, x + w - 74, y + 130, `400 38px ${UI}`, DIM, "right");
  g.fillStyle = EDGE; g.fillRect(x + 74, y + 206, w - 148, 1);
  CARD.forEach(([k, v], i) => { const yy = y + 306 + i * 138, a = from[i] ?? -9; if (t < a) return; text(g, k, x + 74, yy, `400 56px ${UI}`, DIM, "left", -.6); const big = i === 3; text(g, typedIn(v, t, a + .1, 30), x + 520, yy, `${big ? 600 : 500} ${big ? 72 : 60}px ${UI}`, big ? AMBER : PALE, "left", big ? -1.4 : -.8); });
  const bx = x + w - 74 - 420, by = y + h - 74 - 122, d = press * 4; g.save(); g.translate(bx + 210, by + 61 + d * .5); g.scale(1 - .025 * press, 1 - .025 * press); g.translate(-210, -61); g.save(); g.shadowColor = `rgba(0,0,0,${.6 * (1 - press)})`; g.shadowBlur = 22; g.shadowOffsetY = 9; g.fillStyle = `color-mix(in oklab, #ffffff ${over * 60}%, #ecece8)`; g.beginPath(); g.roundRect(0, 0, 420, 122, 24); g.fill(); g.restore(); if (press) { g.fillStyle = `rgba(0,0,0,${.16 * press})`; g.beginPath(); g.roundRect(0, 0, 420, 122, 24); g.fill(); } text(g, "Turn off", 210, 82, `600 56px ${UI}`, "#141517", "center", -.8); g.restore();
  text(g, "Leave it on", bx - 60, by + 80, `500 48px ${UI}`, DIM, "right", -.4);
  return { button: [bx + 210, by + 61] };
}
function pointer(g, x, y, s = 1) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); [[0, 0], [0, 40], [9.4, 31.4], [15.6, 45.6], [22.4, 42.6], [16.2, 28.8], [28.6, 28.2]].forEach((p, i) => g[i ? "lineTo" : "moveTo"](...p)); g.closePath(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillStyle = "#0c0c0e"; g.fill(); g.shadowColor = "transparent"; g.lineWidth = 2.6; g.lineJoin = "round"; g.strokeStyle = "#fff"; g.stroke(); g.restore(); }
// The last card: the program stands in its own list, as one more machine that knows what it is for.
function last(g, t) {
  g.fillStyle = "#0c0d0f"; g.fillRect(0, 0, 2400, 1500); g.fillStyle = "#121316"; g.fillRect(300, 0, 1800, 1500); const rows = [["Fan 1", "Cools the lift motors", 1], ["Fan 2", "Dries the bicycle room", 1], ["Fan 3", "Off", 0]];
  rows.forEach(([n, w, on], i) => { const y = 160 + i * ROW; dot(g, 386, y + 84, 11, on); text(g, n, 440, y + 76, `600 54px ${UI}`, PALE, "left", -.8); text(g, w, 440, y + 130, `400 40px ${UI}`, DIM, "left", -.2); g.fillStyle = "rgba(255,255,255,.07)"; g.fillRect(440, y + ROW - 1, 1660, 1); });
  dot(g, 386, 790, 15, 1); text(g, "Whatfor", 440, 822, `600 132px "Inter Display"`, PALE, "left", -4.6); text(g, "Knows what every machine in the building is for.", 444, 918, `400 54px ${UI}`, "#b9bcc0", "left", -.7);
}
const screen = (make) => { face.setTransform(1, 0, 0, 1, 0, 0); face.textBaseline = "alphabetic"; const r = make(face); faceTex = picture(face.canvas, faceTex); return r; };
const FACE = [1.2, .75, 2.4, 1.5];
// ---------------------------------------------------------------- the cut: when each shot begins, in seconds
const AT = { corridor: 0, fan: 2.2, wall: 3.7, still: 5.1, taped: 6.7, switch_: 8.3, phone: 9.5, office: 10.4, date: 11.2, mug: 12.1, bill: 13.1, sum: 13.8, board: 15.3, plan: 16.2, all: 17, gap: 18.6, above: 18.8, list: 21.6, card: 24.6, button: 27.9, stop: 29.7, tea: 34.8, ring: 37.2, end: 40.4, over: 44 };
const CLICK = 29.2, STOPPED = 32.9, TURNS = 5.5;                        // turns a second, while it runs: 66 degrees a frame, so its five blades seem to drift back by six
const order = Object.entries(AT).sort((a, b) => a[1] - b[1]);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, late = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
// How fast the blades go, 1 to 0, and how far they have come since they were switched off.
const EASE = 1.75, slow = (t) => clamp((t - AT.stop) / (STOPPED - AT.stop)), speed = (t) => t < AT.stop ? 1 : (1 - slow(t)) ** EASE;
// (While the blades slow down, the lamp behind them is low, or bricks would flash between them; it comes up with the last turn.)
const REST = .32, LEFT = (STOPPED - AT.stop) * TURNS * Math.PI * 2 / (EASE + 1), turned = (t) => REST - LEFT * (1 - slow(t)) ** (EASE + 1);
// Everything in the film trembles with the fan, and by as much as the fan turns.
const tremble = (f, t, size = 1) => { const k = speed(t) * size; return [k * (1.5 * Math.sin(f * 2.62) + .7 * Math.sin(f * 1.31 + 1)), k * (1.2 * Math.sin(f * 2.31 + .6) + .8 * Math.cos(f * 3.1))]; };
const LOOK = {
  corridor: { eye: [.18, 1.28, .3], aim: [-.1, 1.2, -6], wide: .5, lens: .004, focus: 5.5 }, pipes: { eye: [.3, 1.5, -1.2], aim: [-.8, 1.95, -5.4], wide: .34, lens: .004 },
  fan: { eye: [.5, -.22, 1.35], aim: [.1, .0, 0], wide: .42, lens: .006 }, close: { eye: [-.34, .1, 1.18], aim: [-.03, .0, 0], wide: .37, lens: .007 }, bricks: { eye: [.1, .05, 1.2], aim: [.0, .0, 0], wide: .34, lens: .004, turn: .5 },
  opposite: { eye: [.1, 1.05, 3.4], aim: [.15, 1.15, 0], wide: .42 }, switch_: { eye: [-.13, .03, .72], aim: [-.045, .004, 0], wide: .32, lens: .003 },
  phone: { eye: [.05, .97, .78], aim: [.03, .85, .05], wide: .31, lens: .005, focus: .72 }, office: { eye: [.25, 1.2, 2.6], aim: [.12, 1.08, 0], wide: .4, lens: .004 }, mug: { eye: [.44, 1.03, .095], aim: [.187, .852, .176], wide: .215, lens: .004, focus: .275 },
};
// The blades at full speed look the same every twelfth frame, so twelve pictures will do.
const NEED = { corridor: () => ["corridor", "corridor", LOOK.corridor, 64], pipes: () => ["pipes", "corridor", LOOK.pipes, 40], switch_: () => ["switch", "switch_", LOOK.switch_, 64], phone: () => ["phone", "office", LOOK.phone, 64], office: () => ["office", "office", LOOK.office, 64], tea: () => ["tea", "office", LOOK.mug, 64], mug: (f) => [`mug ${f % 4}`, "office", { ...LOOK.mug, wave: [.13, -.1, .12, -.12][f % 4], seed: f % 4 }, 48], bricks: () => ["bricks", "fan", LOOK.bricks, 40], print: () => ["wall p", "opposite", { ...LOOK.opposite, turn: .3, blur: .2 }, 32], stopped: () => ["stopped", "fan", { ...LOOK.close, turn: REST }, 96],
  fan: (f) => [`fan ${f % 12}`, "fan", { ...LOOK.fan, turn: REST + (f % 12) * TURNS / 15 * Math.PI, blur: BLUR, seed: f % 12 }, 64], close: (f) => [`close ${f % 12}`, "fan", { ...LOOK.close, turn: REST + (f % 12) * TURNS / 15 * Math.PI, blur: BLUR, seed: f % 12 }, 64], wall: (f) => [`wall ${f % 12}`, "opposite", { ...LOOK.opposite, turn: (f % 12) * TURNS / 15 * Math.PI, blur: .42, seed: f % 12 }, 32], rung: (k) => ["rung " + k, "office", { ...LOOK.phone, ring: k * .0045, seed: 5 }, 64] };
// As prints on the board they are small, and need fewer rays than a picture that fills the screen.
const small = (n) => { const [name, room, look] = NEED[n](); return [name + " small", room, look, 20]; }, PRINTS = () => ["corridor", "pipes", "bricks", "office", "print", "switch_", "phone", "tea"].map(small);
// What each shot has to have in hand before it is drawn.
const FIRST = { corridor: () => [NEED.corridor()], fan: (f) => [NEED.fan(f)], wall: (f) => [NEED.wall(f)], still: (f) => [NEED.close(f)], taped: () => [NEED.fan(2), NEED.pipes()], switch_: () => [NEED.switch_()], phone: () => [NEED.phone()], office: () => [NEED.office()], mug: (f) => [NEED.mug(f)], board: PRINTS, plan: PRINTS, all: PRINTS, stop: () => [NEED.stopped()], tea: () => [NEED.tea()], ring: (f) => [NEED.rung(rung(f))] };
const BLUR = .4, ROLL = [AT.list + 1.35, AT.list + 2.5], TYPES = [.2, .85, 1.5, 2.2].map((u) => AT.card + u);

// ---------------------------------------------------------------- the voice: one word to a beat, each rises eight dots in three frames
const W = sheet(1920, 1080); let wordsTex; const VOICE = '"Avenir Next"';
function say(t, list, { size = 104, y = 566, x = 960, colour = "#f4f2ec", align = "center", weight = 700, space = -.045, till = 1e9, shade = 0 } = {}) {
  W.font = `${weight} ${size}px ${VOICE}`; W.letterSpacing = `${size * space}px`; W.textAlign = "left"; W.textBaseline = "alphabetic"; const gap = size * .2, wide = list.map(([w]) => W.measureText(w).width), all = wide.reduce((a, b) => a + b, 0) + gap * (list.length - 1); let at = align === "center" ? x - all / 2 : x;
  list.forEach(([w, when], i) => { const p = clamp((t - when) * 10 + .34); if (t >= when - 1e-4 && t < till) stage.says(w, () => { W.save(); W.font = `${weight} ${size}px ${VOICE}`; W.letterSpacing = `${size * space}px`; W.textAlign = "left"; W.globalAlpha = p; W.fillStyle = colour; if (shade) { W.shadowColor = `rgba(0,0,0,${shade})`; W.shadowBlur = size * .3; } W.fillText(w, at0(i), y + 8 * (1 - p)); W.restore(); }); });
  function at0(i) { return at + wide.slice(0, i).reduce((a, b) => a + b, 0) + gap * i; }
}
const beat = (from, words, step = .2) => words.split(" ").map((w, i) => [w, from + i * step]);

const PLACE = { bill: [1.5, 1.5, 3, 3], board: [1.3, .731, 2.6, 1.462] };
const region = ([x, y, w, h]) => [(x + w / 2) / 1000, (y + h / 2) / 1000, w / 1000, h / 1000];
// Big papers go back to the card when their shot is over; coming back to one draws it again.
const papers = [], paper = (make) => { const p = {}; papers.push(p); return () => p.made ??= make(); }, putAway = () => { for (const p of papers) if (p.made) { gl.deleteTexture(p.made.t); p.made = null; } };
const SKIN = { bill: paper(() => picture(cut([0, 0, 3000, 3000], 2048, invoice))), sum: paper(() => picture(cut(NEAR.sum, 2300, invoice))), board: paper(() => picture(cut([0, 0, ...BOARD], 2600, board))), who: paper(() => picture(cut(NEAR.who, 2000, board))), plan: paper(() => picture(cut(NEAR.plan, 2000, board))),
  date: paper(() => picture(cut([0, 0, 1900, 1100], 2400, (g) => { g.fillStyle = "#a3a69a"; g.fillRect(0, 0, 1900, 1100); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${rnd(i, 4) < .5 ? "60,66,58" : "240,240,225"},${.02 + .04 * rnd(i, 5)})`; g.beginPath(); g.ellipse(rnd(i, 1) * 1900, rnd(i, 2) * 1100, 10 + 120 * rnd(i, 3), 8 + 60 * rnd(i, 6), rnd(i, 7) * 3, 0, 7); g.fill(); }
    g.save(); g.translate(250, -36); g.rotate(.018); g.save(); g.shadowColor = "rgba(0,0,0,.6)"; g.shadowBlur = 40; g.shadowOffsetX = 26; g.shadowOffsetY = 30; g.fillStyle = "#ddd6c2"; g.fillRect(0, 0, 820, 1160); g.restore(); const c = sheet(1640, 2320); calendar(c, 1640, 2320, true); g.fillStyle = "#ddd6c2"; g.fillRect(0, 0, 820, 1160); g.globalCompositeOperation = "multiply"; g.drawImage(c.canvas, 0, 0, 820, 1160); g.globalCompositeOperation = "source-over"; const s = g.createLinearGradient(500, 700, 820, 1160); s.addColorStop(0, "rgba(255,255,255,0)"); s.addColorStop(.6, "rgba(255,255,240,.25)"); s.addColorStop(1, "rgba(0,0,0,.35)"); g.fillStyle = s; g.fillRect(0, 0, 820, 1160); g.restore(); }))),
  paper: paper(() => picture(cut([0, 0, 1920, 1080], 1920, (g) => { g.fillStyle = "#c9c8c3"; g.fillRect(0, 0, 1920, 1080); for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(${rnd(i, 4) < .5 ? "90,88,80" : "255,255,255"},${.04 + .1 * rnd(i, 5)})`; g.lineWidth = .7; g.beginPath(); const x = rnd(i, 1) * 1920, y = rnd(i, 2) * 1080; g.moveTo(x, y); g.quadraticCurveTo(x + (rnd(i, 6) - .5) * 40, y + (rnd(i, 7) - .5) * 40, x + (rnd(i, 8) - .5) * 60, y + (rnd(i, 9) - .5) * 60); g.stroke(); } }))) };
const NEAR = { sum: [1180, 1290, 1560, 1000], who: [30, 802, 1170, 660], plan: [840, 860, 1290, 640] };
const overs = {}; const overlay = (name, w, h, make) => { const o = overs[name] ??= { g: sheet(w, h) }; o.g.setTransform(1, 0, 0, 1, 0, 0); o.g.fillStyle = "#fff"; o.g.fillRect(0, 0, w, h); make(o.g); o.t = picture(o.g.canvas, o.t); return o.t; };
const redInk = (t, area, w) => overlay("red" + w, w, Math.round(w * area[3] / area[2]), (g) => { const k = w / area[2]; g.scale(k, k); g.translate(-area[0], -area[1]); for (const [s, a, b, width] of MARKS()) if (t > a) ink(g, s, soft(ramp(t, a, b)), width, R3); });

// ---------------------------------------------------------------- the shots
const ARCHIVE = { bw: 1, hard: .55, soft: 1.5, lines: .17, grain: .125, dust: 1, vig: .62, lift: .035, halo: .7 }, NOW = { bw: .12, hard: .35, soft: 1.2, lines: .13, grain: .1, dust: .25, tape: 1, vig: .45, lift: .03 }, PAGE = { bw: .72, hard: .25, soft: .8, lines: .05, grain: .075, dust: .12, vig: .55, lift: .03, halo: .2 }, GLASS = { bw: 0, hard: .55, soft: .45, lines: .035, grain: .035, dust: 0, vig: .4, lift: .004, halo: .12, wear: .3 };
const SHOTS = {
  corridor(t, p) { say(t, [["Since", -.07], ["4", .5], ["March", .77], ["1974,", 1.1]], { shade: .5 }); return [still(...NEED.corridor()), { ...ARCHIVE, gain: 1.45, halo: .35, zoom: 1.03 + .05 * p, middle: [.52, .47] }]; },
  fan(t, p, f) { say(t, beat(AT.fan + .07, "a fan has been running", .2), { shade: .5 }); return [still(...NEED.fan(f)), { ...ARCHIVE, gain: 1.5, zoom: 1.03 + .02 * p }]; },
  wall(t, p, f) { say(t, beat(AT.wall + .1, "in the basement.", .18)); return [still(...NEED.wall(f)), { ...ARCHIVE, gain: 1.6, zoom: 1.02 }]; },
  still(t, p, f) { const A = AT.still; if (t < A + .36) say(t, [["It’s", A]]); else if (t < A + 1.09) say(t, [["still", A + .3667]], { size: 1010, y: 900, space: -.05 }); else say(t, [["running.", A + 1.1]]); return [still(...NEED.close(f)), { ...NOW, gain: 1.5, zoom: 1.04 + (t > A + .36 && t < A + .5 ? .05 * (A + .5 - t) / .14 : 0) }]; },
  taped(t, p) {
    say(t, [["Nobody", AT.taped + .07], ["knows", AT.taped + .3]], { colour: "#17171a", y: 176 }); say(t, [["what", AT.taped + .77], ["it", AT.taped + .97], ["cools.", AT.taped + 1.1]], { colour: "#17171a", y: 1000 }); const second = t >= AT.taped + .73;
    const over = overlay("tape", 1920, 1080, (g) => { print(g, second ? pic.pipes() : pic.fan(), 960, 560, second ? 960 : 1000, second ? .035 : -.03, { edge: .03, deckle: 5, seed: second ? 9 : 4, lift: 1.8 }); const s = second ? [[470, 330, .5], [1440, 330, -.62]] : [[462, 312, -.62], [1456, 288, .6]]; tape(g, s[0][0], s[0][1], 250, 84, s[0][2], 12); tape(g, s[1][0], s[1][1], 230, 84, s[1][2], 15); });
    return [lay(SKIN.paper(), [.96, .54, 1.92, 1.08], cameraAt({ at: [.96, .54], across: 1.86 - .05 * p, roll: .004 }), { over, tooth: .5, low: [.96, .52, 0], fall: .35, taps: 8 }), { ...PAGE, bw: .3, gain: 1.25, vig: .95, lines: .06 }]; },
  switch_(t, p) { return [still(...NEED.switch_()), { ...ARCHIVE, gain: 3.4, hard: .8, zoom: 1.02 + .06 * p, middle: [.56, .62] }]; },
  phone(t, p) { say(t, [["Ask", AT.phone + .07], ["Gerald.", AT.phone + .33]], { x: 1170, y: 420, shade: .6 }); return [still(...NEED.phone()), { ...ARCHIVE, gain: 1.5, zoom: 1.03 + .02 * p }]; },
  office(t, p) { say(t, [["Gerald", AT.office + .07], ["retired", AT.office + .37]], { y: 262, x: 1500 }); return [still(...NEED.office()), { ...ARCHIVE, gain: 1.75, zoom: 1.03 + .03 * p, middle: [.55, .5] }]; },
  date(t, p) { say(t, [["in", AT.date + .07], ["1991.", AT.date + .27]], { colour: "#17171a", x: 1475, y: 600, size: 150 }); return [lay(SKIN.date(), [.95, .55, 1.9, 1.1], cameraAt({ at: [.95, .54], across: 1.8 - .05 * p, pitch: .05, yaw: -.16, roll: -.025, lens: .012, sharp: [.7, .4] }), { tooth: .6, low: [.8, .4, 0], fall: .8, tone: [1.1, 1.05, .95] }), { ...ARCHIVE, bw: 1, gain: 1.5, soft: 1 }]; },
  mug(t, p, f) { return [still(...NEED.mug(f)), { ...ARCHIVE, gain: 1.7, zoom: 1.03 }]; },
  bill(t, p) { return [lay(SKIN.bill(), PLACE.bill, cameraAt({ at: [1.56, 1.29], across: 2.45 - .1 * p, pitch: -.16, yaw: .1, roll: .02, lens: .014, sharp: [1.5, 1.6] }), { tooth: .35, blind: 1, phase: 1.2 + t * .55, lean: -.5, tone: [1.06, 1, .93] }), { ...PAGE, bw: .15, gain: 1.6 }]; },
  sum(t, p) { const over = overlay("sum", 1560, 1000, (g) => { const k = late(ramp(t, AT.sum + .5, AT.sum + .9), 2); g.translate(-NEAR.sum[0], -NEAR.sum[1]); g.translate(...BILL_AT); g.rotate(BILL_TILT); if (k > 0) { g.fillStyle = "#ffc21a"; g.beginPath(); const x = SUM.x - 22, w = (SUM.w + 44) * k, y = SUM.y; g.moveTo(x, y - 78); for (let i = 0; i <= 12; i++) g.lineTo(x + w * i / 12, y - 80 + 4 * rnd(i, 3)); g.lineTo(x + w + 7, y - 30); for (let i = 12; i >= 0; i--) g.lineTo(x + w * i / 12, y + 24 + 4 * rnd(i, 4)); g.fill(); } });
    return [lay(SKIN.sum(), region(NEAR.sum), cameraAt({ at: [2.03, 1.79], across: 1.13 - .04 * p, pitch: -.14, yaw: .13, roll: .03, lens: .018, sharp: [2.05, 1.72] }), { over, tooth: .35, blind: 1, phase: 2.55 + t * .22, lean: -.5, tone: [1.06, 1, .93] }), { ...PAGE, bw: .12, gain: 1.35 }]; },
  board(t, p) { const a = NEAR.who; return [lay(SKIN.who(), region(a), cameraAt({ at: [.585, 1.165], across: .92 - .03 * p, pitch: .08, yaw: -.12, roll: -.03, lens: .012, sharp: [.5, 1.2] }), { over: redInk(t, a, 1500), tooth: .4, low: [.62, 1.15, 0], fall: 2.4 }), { ...PAGE, bw: .3, hard: .5, gain: 1.3, vig: .9, grain: .11, lines: .09 }]; },
  plan(t, p) { const a = NEAR.plan, x = mix(1.24, 1.6, soft(ramp(t, AT.plan + .05, AT.plan + .65))); return [lay(SKIN.plan(), region(a), cameraAt({ at: [x, 1.17], across: .82, pitch: .06, yaw: mix(-.16, .1, p), roll: .02, lens: .014, sharp: [x, 1.18] }), { over: redInk(t, a, 1500), tooth: .4, low: [x, 1.18, 0], fall: 2.4 }), { ...PAGE, bw: .3, hard: .5, gain: 1.3, vig: .9, grain: .11, lines: .09 }]; },
  all(t, p) { say(t, [["51", AT.all + .13], ["years.", AT.all + .33]], { colour: "#141416", y: 500 }); say(t, [["No", AT.all + .73], ["answer.", AT.all + .93]], { colour: "#141416", y: 616 }); const smear = ramp(t, AT.gap - .2, AT.gap) ** 2 * .5; return [lay(SKIN.board(), PLACE.board, cameraAt({ at: [1.3, .731], across: 2.56 - .06 * late(p, 2), roll: -.008 }), { over: redInk(t, [0, 0, ...BOARD], 1920), tooth: .4, low: [1.3, .66, 0], fall: .42, taps: 8 }), { ...PAGE, bw: .3, hard: .5, gain: 1.3, vig: .9, grain: .12, lines: .1, dust: .4, smear }]; },
  gap() { return [null]; },
  above(t, p, f) {
    // a camera held steady by a machine, which is never quite steady
    const k = soft(ramp(t, AT.above, AT.above + 1.6)), across = Math.exp(mix(Math.log(280), Math.log(86), k)) * (1 - .03 * p), shake = across / 1920, at = [mix(152, 180.6, k) + shake * (2.6 * Math.sin(t * 9.1) + 1.7 * Math.sin(t * 23.7 + 1) + 5 * Math.sin(t * 2.3)), mix(84, 93.4, k) + shake * (2.2 * Math.sin(t * 11.3 + 2) + 1.6 * Math.sin(t * 27.1) + 4 * Math.sin(t * 1.9 + 1))], up = across * 3.2, turn = mix(-.05, -.032, k) + .0011 * Math.sin(t * 7.7) + .0007 * Math.sin(t * 19 + 1); sensor(t, at, across, up, turn);
    const lines = { size: 92, shade: .85 }; say(t, [["Whatfor", AT.above + .13], ["reads", AT.above + .5], ["every", AT.above + .7], ["meter", AT.above + .9]], { ...lines, y: 868 }); say(t, [["in", AT.above + 1.13], ["the", AT.above + 1.23], ["building.", AT.above + 1.37]], { ...lines, y: 970 });
    return [aloft(at, across, up, turn, t), { bw: .82, hard: .3, soft: 1.2, lines: .07, grain: .115, dust: .15, vig: .6, lift: .045, halo: .9, gain: 1.6, tint: [.93, 1, .92], tape: .1 }]; },
  list(t, p) { const top = mix(-640, THREE * ROW - 640, late(ramp(t, ...ROLL), 3.2)), v = Math.abs(mix(-640, THREE * ROW - 640, late(ramp(t + .0167, ...ROLL), 3.2)) - top); 
    screen((g) => { list(g, t, top, { found: soft(ramp(t, ROLL[1] - .1, ROLL[1] + .1)) }); if (top < 400) { const y = -top - 640; text(g, `${COUNT} machines.`, 440, y + 520, `600 112px "Inter Display"`, PALE, "left", -3.4); if (t > AT.list + .37) text(g, `${KNOWN} reasons.`, 1220, y + 520, `600 112px "Inter Display"`, AMBER, "left", -3.4); } });
    return [lay(faceTex, FACE, cameraAt({ at: [1.13, .74], across: 1.72 - .05 * p, pitch: .22, yaw: .2, roll: .012, lens: .017, sharp: [.8, .72] }), { own: 1, taps: 64, smear: v / 1000 * .6, low: [.55, 6.5, .35], dim: 1.05 }), { ...GLASS, gain: 1.15 }]; },
  card(t, p) { const from = TYPES, x = 1.02, y = mix(.56, .80, soft(ramp(t, AT.card + 1.1, AT.card + 2))); screen((g) => card(g, t, { from }));
    return [lay(faceTex, FACE, cameraAt({ at: [x + .02 * p, y], across: 1.3 - .05 * p, pitch: .1, yaw: -.2, roll: -.012, lens: .018, sharp: [.95, y + .02] }), { own: 1, taps: 64, low: [.5, 6, .3], dim: 1.05 }), { ...GLASS, gain: 1.15 }]; },
  button(t, p) { const hand = [mix(1980, 1762, late(ramp(t, AT.button + .1, CLICK - .3), 3)), mix(1420, 1190, late(ramp(t, AT.button + .1, CLICK - .3), 2.4))], press = ramp(t, CLICK - .03, CLICK + .03) * (1 - ramp(t, CLICK + .13, CLICK + .23)), on = 1 - soft(ramp(t, CLICK + .1, CLICK + .3)); screen((g) => { card(g, t, { on, press, over: ramp(t, CLICK - .7, CLICK - .55) }); pointer(g, ...hand, 2 - .1 * press); });
    return [lay(faceTex, FACE, cameraAt({ at: [1.24, 1.02], across: 1.62 - .05 * p, pitch: -.12, yaw: .2, roll: .015, lens: .016, sharp: [1.66, 1.17] }), { own: 1, taps: 64, low: [.5, 6, .3], dim: 1.05, onlow: .25 + .75 * on }), { ...GLASS, gain: 1.15 }]; },
  stop(t, p, f) { const A = STOPPED + .4; if (t < A + .46) say(t, [["It’s", A]]); else say(t, [["still.", A + .4667]], { size: 900, y: 860, space: -.05 });
    const s = speed(t); let seen; if (s === 0) seen = still(...NEED.stopped()); else { const base = still(...NEED.stopped()); draw(COPY, LIVE(), { seen: base }); gl.enable(gl.SCISSOR_TEST); gl.scissor(...DISC); gather(LIVE(), "fan", { ...LOOK.close, turn: turned(t), blur: Math.min(BLUR * 1.5, s * TURNS * Math.PI * 2 / 40), back: mix(.09, 1, soft(1 - s / .075)), seed: f }, 20); draw(CLEAN, LIVE2(), { seen: LIVE() }); gl.disable(gl.SCISSOR_TEST); draw(COPY, SHOWN(), { seen: base }); seen = merge(base); }
    return [seen, { ...NOW, gain: 1.5, zoom: 1.04, tape: s, lines: .13 * s, grain: mix(.045, .1, s), dust: .25 * s, wear: s, bw: .12 * s }]; },
  tea(t, p, f) { say(t, [["Nobody", AT.tea + .7], ["noticed.", AT.tea + 1]], { y: 210, x: 130, align: "left", shade: .35 }); const w = .13 * (1 - ramp(t, AT.tea, AT.tea + .5)) ** 2 * (f % 2 ? 1 : -.8); let seen; if (w === 0) seen = still(...NEED.tea()); else { gather(LIVE(), "office", { ...LOOK.mug, wave: w, seed: f % 7 }, 20); draw(CLEAN, LIVE2(), { seen: LIVE() }); seen = LIVE2(); } return [seen, { ...QUIET, gain: 1.6 }]; },
  ring(t, p, f) { if (t > RINGS[1][1]) say(t, [["Gerald", RINGS[1][1] + .4], ["noticed.", RINGS[1][1] + .7]], { x: 1270, y: 400, shade: .6 }); return [still(...NEED.rung(rung(f))), { ...QUIET, gain: 1.45, zoom: 1.03 }]; },
  end(t, p) { screen((g) => last(g, t)); return [lay(faceTex, FACE, cameraAt({ at: [1.05, .74], across: 1.46 - .03 * p, pitch: .2, yaw: .12, roll: .0, lens: .016, sharp: [.9, .84] }), { own: 1, taps: 64, low: [.5, 6.5, .35], dim: 1.05 * soft(ramp(t, AT.end, AT.end + .2)) }), { ...GLASS, lines: 0, grain: .02, gain: 1.15 }]; },
};
const QUIET = { bw: 0, hard: .35, soft: 1.1, lines: 0, grain: .04, dust: 0, vig: .45, lift: .025, halo: .5, wear: 0, tape: 0 };
const RINGS = [[37.8, 38.2], [38.4, 38.8]], rung = (f) => RINGS.some(([a, b]) => f / 30 >= a && f / 30 < b) ? f % 2 ? 1 : -1 : 0;
const COPY = program("copy", `uniform sampler2D seen; void main() { colour = texture(seen, vec2(at.x, 1. - at.y)); }`), DISC = [130, 0, 700, 540];
const merge = (base) => { gl.enable(gl.SCISSOR_TEST); const k = 2; gl.scissor(DISC[0] * k, DISC[1] * k, DISC[2] * k, DISC[3] * k); draw(COPY, SHOWN(), { seen: LIVE2() }); gl.disable(gl.SCISSOR_TEST); return SHOWN(); };
// What the machine finds on the roof and under it: 212 marks, and the name of a few.
function sensor(t, [mx, my], across, up, turn) {
  const k = 1920 / across, put = (x, y, z) => { const a = x / LANDPX - mx, b = y / LANDPX - my, u = a * Math.cos(turn) + b * Math.sin(turn), v = -a * Math.sin(turn) + b * Math.cos(turn), s = 1 / (1 - z / up); return [960 + u * k * s, 540 + v * k * s]; }, R = ROOF;
  const TAGS = [["Boiler 1", 136, 108, 1, AT.above + 1.65], ["Lift 2", 398, 104, 1, AT.above + 1.8], ["Pump 2", 160, 196, -1, AT.above + 1.95], ["Fan 3", 340, 180, -1, AT.above + 2.15]];
  W.save(); const c = [[0, 0], [R.w, 0], [R.w, R.h], [0, R.h]].map(([x, y]) => put(R.x + x, R.y + y, 22)); const g = ramp(t, AT.above + 1.1, AT.above + 1.4); if (g > 0) { W.strokeStyle = `rgba(255,190,110,${.9 * g})`; W.lineWidth = 3; const l = 46; c.forEach(([x, y], i) => { const sx = i === 0 || i === 3 ? 1 : -1, sy = i < 2 ? 1 : -1, o = 26 + 20 * (1 - g); W.beginPath(); W.moveTo(x - sx * o + sx * l, y - sy * o); W.lineTo(x - sx * o, y - sy * o); W.lineTo(x - sx * o, y - sy * o + sy * l); W.stroke(); }); }
  let n = 0; for (let j = 0; j < 14 && n < COUNT; j++) for (let i = 0; i < 16 && n < COUNT; i++, n++) { const when = AT.above + 1.3 + .75 * rnd(n, 91); if (t < when) continue; const [x, y] = put(R.x + 22 + i * (R.w - 44) / 15, R.y + 20 + j * (R.h - 40) / 13.2, 22); W.fillStyle = "rgba(255,171,74,.95)"; W.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); }
  for (const [name, x, y, , when] of TAGS) { if (t < when) continue; const [a, b] = put(R.x + x, R.y + y, 10); stage.says(name, () => { W.font = `600 34px ${UI}`; W.letterSpacing = "0px"; const w = W.measureText(name).width; W.fillStyle = "rgba(14,15,17,.92)"; W.beginPath(); W.roundRect(a - 14, b - 30, w + 74, 60, 13); W.fill(); W.fillStyle = AMBER; W.beginPath(); W.arc(a + 14, b, 8, 0, 7); W.fill(); W.fillStyle = PALE; W.textAlign = "left"; W.textBaseline = "alphabetic"; W.fillText(name, a + 36, b + 12); }); }
  W.restore();
}
let shot;
stage.draw(async (t) => {
  await document.fonts.ready; const f = Math.floor(t * stage.fps + .01); t = f / stage.fps; const at = order.findLastIndex(([, from]) => from <= t + 1e-6), [name, from] = order[Math.min(at, order.length - 2)], to = order[Math.min(at, order.length - 2) + 1][1];
  if (name !== shot) { putAway(); shot = name; } W.setTransform(1, 0, 0, 1, 0, 0); W.clearRect(0, 0, 1920, 1080); for (const n of FIRST[name]?.(f) ?? []) await bake(n); const [seen, how] = SHOTS[name](t, (t - from) / (to - from), f);
  if (!seen) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(.012, .012, .014, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.finish(); return; }
  wordsTex = picture(W.canvas, wordsTex, false); const glass = name === "list" || name === "card" || name === "button";
  finish(seen, { ...how, words: wordsTex, frame: f % 997, shift: tremble(f, t, glass ? .7 : 1) }); gl.finish();
  const dot = new Uint8Array(4); gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || !(dot[0] + dot[1] + dot[2])) throw new Error("the graphics card dropped this frame");
});
