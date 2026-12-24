const W = 1920, H = 1080, TAU = Math.PI * 2, { sin, cos, min, max, abs, exp, floor, PI, log10, hypot } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const board = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
const FACE = "Optima";

// ================================================================ tuning. LIFT FROM HERE: one number, where the pointer stands, and everything asks it
const X0 = -32, SPAN = 33, at = (km) => X0 + SPAN * (log10(km) + .3) / 4.5;      // the scale is kilometres from her armchair, each tenfold the same width; x in centimetres on the set
const STATIONS = Object.fromEntries(Object.entries({ Dentist: .7, Lena: 3, Ida: 12, Tom: 60, twins: 250, Bea: 1500, Joris: 11900 }).map(([who, km]) => [who, at(km)]));
const REACH = 2.1, SHARP = .07;                                                  // how far from its place one still hears somebody, and how near is quite near enough
// off: -1 to 1, on which side of the station we are and how far; clear: 0 to 1, how well it comes in
function tuned(x) {
  const [who, place] = Object.entries(STATIONS).reduce((a, b) => abs(a[1] - x) < abs(b[1] - x) ? a : b), d = x - place, off = Math.sign(d) * clamp((abs(d) - SHARP) / REACH);
  return { who, off, clear: (1 - soft(abs(off) * 1.15)) ** 2 };
}
// ================================================================ TO HERE

// ---------------------------------------------------------------- the evening: where the pointer is, what is said, when the light goes
const S = STATIONS, NIGHT = 19;
const POINTER = [[0, 1.0], [.4, 1.0], [3.4, -5.6, "ease-in-out"], [5.3, -15.4, "ease-in-out"], [6.2, S.Lena - .55, "cubic-bezier(.3,0,.3,1)"], [6.7, S.Lena, "ease-in-out"], [9.8, S.Lena], [10.9, S.Ida - .3, "ease-in"], [11.7, S.Tom, "ease-out"], [13.2, S.Tom], [14.0, S.twins, "cubic-bezier(.5,0,.2,1)"], [16.2, S.twins], [16.9, S.Bea, "cubic-bezier(.5,0,.2,1)"], [19.15, S.Bea], [21.15, S.Ida + 1.5, "cubic-bezier(.4,0,.3,1)"], [22.05, S.Ida + .5, "ease-in-out"], [22.65, S.Ida, "ease-in-out"], [27.1, S.Ida], [28.1, S.Dentist + .62, "cubic-bezier(.5,0,.4,1)"], [28.6, S.Dentist + .40, "ease-out"], [29.25, S.Dentist + .40], [30.2, S.Ida, "cubic-bezier(.4,0,.2,1)"]];
const pointer = (t) => stage.keys(t, POINTER);
const SAID = [
  { who: "Lena", from: 6.4, to: 7, text: ["Grandma."] }, { who: "Lena", from: 7, to: 8.4, text: ["I lost the tooth."] }, { who: "Lena", from: 8.4, to: 10.2, text: ["It’s in the soup."] },
  { who: "Tom", from: 11.0, to: 13.6, text: ["Camping is going", "very well."] },
  { who: "twins", from: 13.6, to: 14.9, text: ["It was him."], also: ["It was her."] }, { who: "twins", from: 14.9, to: 16.5, text: ["It was the dog."], also: ["It was the dog."], one: true },
  { who: "Bea", from: 16.5, to: 18.3, text: ["Say hello", "to Grandma."] }, { who: "Bea", from: 18.3, to: NIGHT, text: ["(woof)"] },
  { who: "Ida", from: 21.7, to: 23.9, text: ["(breathing)"] }, { who: "Ida", from: 23.9, to: 25.1, text: ["This is Ida."] }, { who: "Ida", from: 25.1, to: 27.5, text: ["That’s all", "she does so far."] },
  { who: "Dentist", from: 27.5, to: 29.6, text: ["It’s about your", "tooth."] },
  { who: "Ida", from: 29.6, to: 32, text: ["(breathing)"] },
];
// What one catches of the others in passing.
const SHIFT = { Bea: -2.4, Joris: -6.5, Ida: -3.6 };                                          // words that would run off the cloth begin further left
const SCRAP = { Bea: ["not the good", "scissors"], twins: ["Ow. Ow. Ow."], Tom: ["is it meant to", "be wet in here"], Joris: ["mañana"], Ida: [""], Lena: ["Grandma."], Dentist: ["We have time", "on Tuesday"] };
const NEW = { Lena: [0, 9.8], Tom: [6, 13.2], twins: [4, 16.2], Bea: [9, 18.85], Dentist: [26.1, 99], Ida: [23.9, 99] };                    // whose name glows, from when to when
const PRINT = 23.2;                                                               // when the name that was not there begins to come up on the glass
const glow = (who, t) => { const [a, b] = NEW[who] ?? [99, 99]; return soft(ramp(t, a - .001, a + .9) + (a === 0 ? 1 : 0)) * (1 - .75 * soft(ramp(t, b, b + .6))); };

// What each voice does to the light behind the cloth, by the second: [x from the station, y, size, strength], and once more for the second twin. The sound uses the same moments.
const BREATHS = (() => { const b = []; for (let t = 20.15, i = 0; t < stage.duration; i++) { b.push(t); t += 1.42 + .16 * sin(i * 2.4) + (i === 3 ? .5 : 0); } return b; })();
const breath = (t) => { let v = 0; for (const b of BREATHS) { const q = t - b; if (q > 0 && q < 1.5) v = max(v, q < .5 ? soft(q / .5) : exp(-(q - .5) * 3.4)); } return v; };
const WOOF = [18.3, 18.52], woof = (t) => max(...WOOF.map((w) => t < w ? 0 : exp(-(t - w) * 11)));
const BEHIND = {
  Lena: (t) => [[4.6, 12.3, 3.3, .050 + .010 * sin(t * 5.1)]], Tom: (t) => [[5.2, 12.6, 4.2, .075]],
  twins: (t) => { const p = sin(t * 7) * .5 + sin(t * 11.3) * .3; return [[2.6 + p, 13.2, 2.4, .055], [6.2 + p * .8, 11.6, 2.4, .070]]; },
  Bea: (t) => [[1.8, 12.3 + 1.2 * woof(t), 3 + 1.2 * woof(t), .045 + .16 * woof(t)]], Ida: (t) => { const b = breath(t); return [[1.2, 12.4, 2.6 + 1.5 * b, .012 + .105 * b]]; },
  Dentist: () => [[4.4, 12.4, 4, .055]], Joris: () => [[-4, 12.4, 3, .1]],
};

const SHOTS = [
  { from: 0, name: "wide" }, { from: 3.4, name: "rake" }, { from: 5.3, name: "dial" }, { from: 9.9, name: "knob" }, { from: 11.0, name: "dial" }, { from: NIGHT, name: "night" }, { from: 21.3, name: "ida" }, { from: 29.6, name: "night" },
];
const shotAt = (t) => SHOTS.findLast((s) => t >= s.from - 1e-6);
// Where we stand, where we look, how long the lens is (pixels per centimetre at a distance of one), how wide it is open, and what is sharp.
function camera(t) {
  const s = shotAt(t), q = t - s.from, near = (x, y = 8.7, dx = 0, dy = 0, far = 46) => ({ eye: [x + dx, y + dy, far * cos(Math.atan2(dx, far))], look: [x, y, 0], focus: [pointer(t) + 6, y, 0], lens: 3950, open: .55 + abs(dx) * .022 });
  if (s.name === "wide") { const p = soft(q / 6); return { eye: [mix(-46, -42, p), 46, 150], look: [-4.6, 18.4, -4], lens: 3000, open: 2.2 }; }
  if (s.name === "rake") { const x = pointer(t); return { eye: [x + 19, 12.5, 14], look: [x - 1.2, 5.6, 0], lens: 2500, open: .8, focus: [x, 6, 0] }; }
  if (s.name === "knob") return { eye: [4, 24, 44], look: [10.6, 15.2, 1], lens: 3300, open: 1.1, focus: [9, 15, 2] };
  if (s.name === "ida") { const x = stage.keys(t, [[21.3, -19.4], [27.1, -20.2, "ease-in-out"], [28.1, -24.2, "ease-in-out"], [29.6, -24.0]]); return near(x, 8.9, -6 + q * .9, 2, 46 - 5 * soft(q / 6)); }
  if (s.name === "night") return s.from < 20 ? { eye: [-34 + q, 32, 118], look: [-8, 15.6, -3], lens: 2900, open: 2.2 } : { eye: [-46, 46, 150], look: [-4.6, 18.4, -4], lens: 3000, open: 2.2 };
  const x = stage.keys(t, [[5.3, -22.4], [9.9, -23.4, "ease-in-out"], [11, -12.0], [13.2, -11.6], [14.1, -8.4, "ease-in-out"], [16.3, -8.0], [17.2, .6, "ease-in-out"], [NIGHT, .8]]);
  return near(x, stage.keys(t, [[5.3, 8.7], [16.3, 8.7], [17.2, 10.6, "ease-in-out"], [NIGHT, 10.6]]), stage.keys(t, [[5.3, 5], [9.9, 1.5], [11, -34], [13.2, -29], [14.3, 2, "ease-in-out"], [16.3, 4], [17.2, 17, "ease-in-out"], [NIGHT, 18]]), 1.5, stage.keys(t, [[5.3, 47], [9.9, 43.5], [11, 40], [13.2, 39], [14.2, 45, "ease-in-out"], [16.3, 45], [17.2, 61, "ease-in-out"], [NIGHT, 60]]));
}
const late = (t) => t < NIGHT ? 0 : 1;

// ---------------------------------------------------------------- the glass, drawn at 117 dots a centimetre. Red: what is always there. Green: the names. Blue: the one that was not
const DPC = 117, GLASS = { x: -33, y: 2.8, w: 35.2, h: 5.8 }, FIGURES = [.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000];
function glass() {
  const g = board(4096, 680), k = 4096 / GLASS.w, X = (x) => (x - GLASS.x) * k, Y = (y) => (GLASS.y + GLASS.h - y) * k, c = { r: "#f00", g: "#0f0", b: "#00f" };
  g.fillStyle = "#000"; g.fillRect(0, 0, 4096, 680); g.globalCompositeOperation = "lighter"; g.textBaseline = "alphabetic";
  const put = (s, x, y, size, { ink = "r", weight = 400, align = "left", italic = false, space = 0 } = {}) => { g.fillStyle = c[ink]; g.font = `${italic ? "italic " : ""}${weight} ${size * k}px ${FACE}`; g.letterSpacing = space * k + "px"; g.textAlign = align; g.fillText(s, X(x), Y(y)); };
  const line = (x1, y1, x2, y2, w, ink = "r") => { g.strokeStyle = c[ink]; g.lineWidth = w * k; g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke(); };
  // two rails with the scale between them
  line(X0 - .4, 5.62, X0 + SPAN + .4, 5.62, .03); line(X0 - .4, 4.62, X0 + SPAN + .4, 4.62, .03);
  for (let d = -1; d < 5; d++) for (let i = 10; i < 100; i++) { const km = i / 10 * 10 ** d, x = at(km), whole = i % 10 === 0, five = i % 5 === 0; if (km < .5 || km > 15100 || (!five && i > 50 && i % 2) ) continue; const h = whole ? .34 : five ? .24 : .13; line(x, 5.62, x, 5.62 - h, whole ? .038 : .022); line(x, 4.62, x, 4.62 + h * .5, whole ? .038 : .022); }
  for (const km of FIGURES) put(km >= 1000 ? (km / 1000) + " 000" : String(km).replace("0.5", "½"), at(km), 4.86, .42, { align: "center", weight: 400 });
  put("km", X0 + SPAN + .45, 4.9, .36, { align: "right", italic: true });
  // the family
  for (const [who, name] of [["Dentist", "Dentist"], ["Lena", "Lena"], ["Tom", "Tom"], ["twins", "the twins"], ["Bea", "Aunt Bea"]]) { const x = S[who]; put(name, x + .16, 6.42, .98, { ink: "g", weight: 700 }); line(x, 5.72, x, 7.1, .055, "g"); }
  put("Ida", S.Ida + .16, 6.42, .98, { ink: "b", weight: 400 }); line(S.Ida, 5.72, S.Ida, 7.1, .03, "b"); put("3 days", S.Ida + 1.62, 6.42, .44, { ink: "b", italic: true });
  // small print above and below
  const over = [["Dentist", "by appointment"], ["Lena", "after school"], ["Tom", "if there is a signal"], ["twins", "both at once"], ["Bea", "and the dog"]]; for (const [who, s] of over) put(s, S[who] + .18, 7.48, .40, { italic: true });
  put("FAR", X0 - .3, 3.72, .34, { space: .09, weight: 700 }); const far = [[1.15, "Choir, Tuesdays"], [7, "Mum, on the train"], [30, "whoever has the drill"], [190, "Paul, night shift"], [1000, "Mette, at sea"], [5200, "Joris, Chile"]]; for (const [km, s] of far) { const x = at(km); line(x, 4.62, x, 3.62, .022); put(s, x + .14, 3.70, .42); }
  put("The names move when the family does.", X0 + SPAN + .3, 7.98, .30, { align: "right", italic: true });
  put("NEAR", X0 - .3, 7.96, .34, { space: .09, weight: 700 });
  return g.canvas;
}
// The name of the set in brass letters on the cloth.
function badge() { const g = board(1024, 256); g.fillStyle = "#000"; g.fillRect(0, 0, 1024, 256); g.fillStyle = "#fff"; g.font = `800 112px ${FACE}`; g.textAlign = "right"; g.letterSpacing = "2px"; g.fillText("Family Band", 990, 150); return g.canvas; }

// ---------------------------------------------------------------- outside, by day's end and by night: roofs, a tree, other people's windows. Out of focus on purpose
function outside(night) {
  const g = board(1024, 512), r = dice(8), sky = g.createLinearGradient(0, 40, 0, 345);
  for (const [p, c] of night ? [[0, "#050b1a"], [.6, "#0a1830"], [1, "#1a2a48"]] : [[0, "#1c4a8a"], [.5, "#4583bd"], [.8, "#96b9cc"], [1, "#efc09a"]]) sky.addColorStop(p, c); g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
  const hill = (y, c, f) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 512); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y + f(x)); g.lineTo(1024, 512); g.fill(); };
  hill(318, night ? "#0b1628" : "#6f95ae", (x) => 14 * sin(x * .007 + 2) + 5 * sin(x * .021)); hill(338, night ? "#081120" : "#48708c", (x) => 9 * sin(x * .011) + 4 * sin(x * .03 + 1));
  for (const [y, small, tone] of [[352, .55, 1.25], [384, .8, 1], [430, 1.15, .72]]) for (let x = -30; x < 1040;) { const w = (30 + r() * 46) * small, top = y - r() * 26 * small, a = (8 + r() * 18) * small, v = tone * (.85 + .3 * r()); g.fillStyle = night ? `rgb(${5 * v},${10 * v},${20 * v})` : `rgb(${30 * v},${62 * v},${88 * v})`;
      g.beginPath(); g.moveTo(x, 512); g.lineTo(x, top); g.lineTo(x + w * (r() < .4 ? .1 : .5), top - a); g.lineTo(x + w, top); g.lineTo(x + w, 512); g.fill(); if (r() < .5) g.fillRect(x + w * .66, top - a, 5 * small, 14 * small);
      for (let k = 0; k < 4; k++) if (r() < (night ? .34 : .26)) { g.fillStyle = ["#ffc873", "#ffb04a", "#ffe0a4", "#ffd9b0"][floor(r() * 4)]; g.fillRect(x + (.15 + r() * .6) * w, top + 8 + k * 15 * small, 6 * small, 8 * small); } x += w + (r() < .3 ? 14 * small : 0); }
  g.fillStyle = night ? "#030810" : "#1b4250"; for (let i = 0; i < 240; i++) { const a = r() * TAU, q = r() ** .6; g.beginPath(); g.arc(842 + cos(a) * q * 74, 268 + sin(a) * q * 92, 5 + r() * 10, 0, TAU); g.fill(); } g.fillRect(836, 320, 11, 190);
  const o = board(1024, 512); o.filter = "blur(4px)"; o.drawImage(g.canvas, 0, 0); return o.canvas;
}

// ---------------------------------------------------------------- the picture
const film = document.getElementById("film"), gl = film.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); const fine = gl.getExtension("EXT_texture_filter_anisotropic");
const program = (code) => {
  const make = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }"));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + code)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}; return { p, u: (n) => at[n] ??= gl.getUniformLocation(p, n) };
};

const world = program(`
    uniform sampler2D dial, words, name, dusk, dark; uniform vec3 eye; uniform mat3 aim; uniform float lens, stand, night, off, clear, seed, turn, eyelid, bulb; uniform vec2 jog; uniform vec3 tint; uniform float glows[5], places[5], wide_[5], ida[2]; uniform vec2 capAt; uniform float duo, rain; uniform vec4 pool, twin;
    out vec4 colour;
    const float PI = 3.14159265, KEYED = .66; const vec3 RED = vec3(.80, .058, .022), PETROL = vec3(.004, .058, .092), IVORY = vec3(.86, .78, .60), BRASS = vec3(.95, .66, .30), KEY = vec3(1., .84, .66), SKY = vec3(.30, .55, 1.);
    const vec3 LAMP = vec3(-80., 96., 125.); const vec2 KNOB = vec2(15., 15.), EYE = vec2(4.75, 15.);
    ${NOISE} ${HEARD}
    float rbox(vec2 p, vec2 b, vec4 r) { r.xy = p.x > 0. ? r.xy : r.zw; r.x = p.y > 0. ? r.x : r.y; vec2 q = abs(p) - b + r.x; return min(max(q.x, q.y), 0.) + length(max(q, 0.)) - r.x; }
    float outline(vec2 p) { return rbox(p - vec2(-3., 15.), vec2(33., 15.), vec4(15., 15., 8., 4.)); }
    float hull(vec3 p) { vec2 w = vec2(outline(p.xy), abs(p.z + 8.5) - 8.5) + 1.7; return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - 1.7; }
    float clothAt(vec2 p) { return rbox(p - vec2(-15.4, 18.6), vec2(17.6, 8.7), vec4(1.6, 1.6, 5., 1.6)); }
    float dialAt(vec2 p) { return rbox(p - vec2(-15.4, 5.7), vec2(17.6, 2.9), vec4(1.1, 1.1, 1.1, 1.1)); }
    float knob(vec3 p) { vec2 q = p.xy - KNOB; float r = length(q), a = atan(q.y, q.x) + turn, k = .09 * smoothstep(-.6, .6, cos(a * 84.)) * smoothstep(1.0, 1.35, p.z) * smoothstep(4.3, 3.9, p.z); float R = 5.35 + k; float dish = .55 * smoothstep(4.7, 0., r); vec2 w = vec2(r - R, abs(p.z - 2.) - 2.6) + .42; float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .42; return max(d, -(length(p - vec3(KNOB, 4.6 + 13.4)) - 14.05)); }
    // On the sill: a biscuit in the evening, a bite gone from it; at night its crumbs, and her glasses.
    const vec3 PLATE = vec3(-41.5, -1.2, 13.), SPECS = vec3(-17., -1.2, 15.);
    float capsule(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
    float biscuit(vec3 p) { p -= PLATE + vec3(0, .42, 0); float a = atan(p.z, p.x), r = length(p.xz); vec2 w = vec2(r - 3.3 - .13 * cos(a * 22.), abs(p.y) - .36) + .16; float d = min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .16; for (int i = 0; i < 3; i++) { float b = -.95 + float(i) * .42; d = max(d, .72 - length(p.xz - 3.75 * vec2(cos(b), -sin(b)))); } d = max(d, 1.35 - length(p.xz - vec2(3.0, 1.7)));
      return d; }
    float crumbs(vec3 p) { p -= PLATE; float d = 9.; for (int i = 0; i < 9; i++) { float k = float(i); vec3 c = vec3(sin(k * 4.7) * 2.8, .10, cos(k * 7.1) * 2.); d = min(d, length((p - c) * vec3(1., 1.3, 1.)) - .10 - .13 * hash(vec2(k, 4.))); } return d * .8; }
    vec3 worn(vec3 p) { p -= SPECS; const float c = .86, s = -.51; return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z); }
    float lensAt(vec3 q) { return rbox(vec2(abs(q.x) - 3.35, q.y - 2.35), vec2(2.75, 2.2), vec4(1.5, 1.9, 1.7, 1.9)); }
    float specs(vec3 q) { float d = length(vec2(lensAt(q), q.z)) - .15; vec3 v = vec3(abs(q.x), q.yz); d = min(d, capsule(v, vec3(0, 3.25, .12), vec3(.75, 3.0, 0), .13)); d = min(d, capsule(v, vec3(6.1, 3.4, 0), vec3(6.5, 3.4, -.7), .15)); d = min(d, capsule(v, vec3(6.5, 3.4, -.7), vec3(6.2, 2.6, -9.), .11)); return min(d, capsule(v, vec3(6.2, 2.6, -9.), vec3(6.0, .2, -12.4), .15)); }
    float hit(vec3 o, vec3 d, vec3 a, vec3 b, out float far) { vec3 x = (a - o) / d, y = (b - o) / d, m = min(x, y), n = max(x, y); far = min(n.x, min(n.y, n.z)); return max(m.x, max(m.y, m.z)); }
    float fresnel(float c, float f) { return f + (1. - f) * pow(1. - clamp(c, 0., 1.), 5.); }
    vec3 behind(vec2 p) { vec2 uv = vec2((p.x + 130.) / 260., 1. - (p.y + 6.) / 130.); return mix(pow(texture(dusk, uv).rgb, vec3(2.2)) * .40, pow(texture(dark, uv).rgb, vec3(2.2)) * .8, night); }

    // The window behind the set: a pale frame with one upright bar, and the evening in it.
    vec3 window(vec3 o, vec3 d, float rough) {
      float k = (-19. - o.z) / d.z; vec3 h = o + d * k; vec2 q = h.xy; float s = .15 + rough * k, bar = min(abs(q.x - 34.) - 2.4, min(abs(q.x + 66.) - 2.4, abs(q.y - 70.) - 2.2)), low = q.y - 3.2;
      float w = 1. - smoothstep(-s, s, min(bar, low)); vec3 paint = vec3(.62, .70, .74) * (mix(vec3(.055, .075, .115), vec3(.006, .008, .013), night) * (1. + .8 * smoothstep(3.2, 2., q.y) * smoothstep(1.0, 3.2, q.y)));
      return mix(behind(q + d.xy / -d.z * 60. * .12), paint, w);
    }
    // What gloss sees: the room with one lamp in it on our side, the evening on the other.
    vec3 seen(vec3 p, vec3 r, float rough) {
      if (r.z < -.02) return window(p, r, rough) * 1.5 * smoothstep(-.3, .1, r.y + .25);
      vec3 c = vec3(.020, .018, .020) * (1. + 1.5 * max(r.y, 0.)) * (1. - .9 * night); float k = (LAMP.z - p.z) / max(r.z, .02); vec3 h = p + r * k; vec2 q = h.xy - LAMP.xy; float s = 5. + rough * k, half_ = mix(34., 20., clamp((q.y + 26.) / 52., 0., 1.));
      c += KEY * 9. * smoothstep(s, -s, abs(q.y) - 26.) * smoothstep(s, -s, abs(q.x) - half_) * (1. - night);
      q = h.xy - vec2(104., -6.); s *= 1.6; c += vec3(1., .80, .62) * 3.4 * smoothstep(s, -s, abs(q.x) - 15.) * smoothstep(s, -s, abs(q.y) - 84.) * (.55 + .45 * smoothstep(-80., 60., q.y)) * (1. - .95 * night);
      return c;
    }
    float fall(vec3 p) { vec3 l = LAMP - p; return 27000. / dot(l, l); }
    vec3 key(vec3 p, vec3 n) { vec3 l = normalize(LAMP - p); return KEY * KEYED * fall(p) * max(0., dot(n, l)) * (1. - .99 * night) + SKY * mix(.24, .020, night) * max(0., dot(n, normalize(vec3(.05, .55, -.83))) * .8 + .2) + mix(vec3(.018, .020, .028), vec3(.0050, .0065, .011), night); }
    // What the lit dial throws on the things in front of it.
    vec3 lit(vec3 p, vec3 n) { vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec3 l = vec3(-28. + float(i) * 8.6, 5.7, 1.2) - p; float r = dot(l, l); l /= sqrt(r); c += max(0., dot(n, l) * .85 + .15) * max(0., -l.z * .8 + .2) * 9. / (r + 6.); } return c * vec3(1., .82, .54) * .85 * bulb; }

    // ------------------------------------------------ the dial: four sheets behind one another, each with its own parallax
    vec4 print_(vec2 p, vec2 px, float blur) { vec2 uv = vec2((p.x + 33.) / 35.2, (8.6 - p.y) / 5.8); return textureGrad(dial, uv, vec2(px.x / 35.2 + blur, 0), vec2(0, px.y / 5.8 + blur * 6.)); }
    vec3 lamps(vec2 p) { vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec2 q = p - vec2(-29.5 + float(i) * 9.4, 9.2); c += 5.2 / (dot(q * vec2(.62, 1.), q * vec2(.62, 1.)) + 2.4); } return c * vec3(1., .84, .58) * bulb; }
    // The halo of a name that has something new, reckoned from the size of the word and not from its picture, so that it has no edge.
    float halo(vec2 p, int i) { vec2 q = p - vec2(places[i] + wide_[i] * .5, 6.75), d = max(abs(q) - vec2(wide_[i] * .5, .32), 0.); float r = dot(d, d); return .10 * exp(-r * 3.) + .055 * exp(-r * .6); }
    float named(float x) { float g = 0.; for (int i = 0; i < 5; i++) g += glows[i] * smoothstep(-.35, -.2, x - places[i]) * smoothstep(.35, .2, x - places[i] - wide_[i]); return g; }
    float near(float x) { float g = 0.; for (int i = 0; i < 5; i++) g += glows[i] * smoothstep(-.8, -.1, x - places[i]) * smoothstep(.8, .1, x - places[i] - wide_[i]); return min(g, 1.); }
    vec3 dialled(vec3 g, vec3 d, float edge, vec2 px) {
      vec2 s = d.xy / -d.z; s *= 1. - .55 * smoothstep(-.45, 0., edge); vec2 bend = vec2(0); float rim = smoothstep(-.42, -.02, edge);
      vec2 a = g.xy + s * .30, b = g.xy + s * .95, c = g.xy + s * 2.3;                                      // back of the glass, the pointer, the painted board
      vec3 lamp = lamps(c); float near_ = 1e3; vec2 from = vec2(0); for (int i = 0; i < 4; i++) { vec2 q = c - vec2(-29.5 + float(i) * 9.4, 9.2); if (dot(q, q) < near_) { near_ = dot(q, q); from = q; } }
      vec2 thrown = from * vec2(.16, .13); vec4 sh = print_(c - thrown, px, .0035); float shade = max(sh.r, max(sh.g, sh.b * ida[0]));
      vec3 col = PETROL * 1.75 * (.86 + .28 * cloud(c * vec2(1.2, 9.))) * (lamp * (1. - .62 * shade) + .05);
      // the pointer, and its shadow on the board
      float px_ = c.x - stand - thrown.x * .9; col *= 1. - .82 * smoothstep(.17, .02, abs(px_)) * smoothstep(8.6, 8.2, c.y);
      col *= mix(.35, 1., smoothstep(0., .8, min(c.x + 33., min(2.2 - c.x, c.y - 2.8))));
      float t = (b.x - stand) / .062, bar = smoothstep(1. + px.x / .062, 1. - px.x / .062, abs(t)); vec3 rod = vec3(1., .13, .035) * (.35 + .9 * sqrt(max(0., 1. - t * t)) * (.5 + lamps(b) * .55)) + vec3(1., .75, .6) * .8 * exp(-pow((t + .35) * 4., 2.)) * lamps(b).r * .4;
      vec2 cr = b - vec2(stand, 8.05); float bead = length(cr * vec2(1., 1.)) - .24; rod = mix(rod, vec3(1., .16, .05) * (.4 + .8 * lamps(b).r) + vec3(1.) * smoothstep(.12, .02, length(cr - vec2(-.07, .08))), smoothstep(px.x, -px.x, bead)); bar = max(bar, smoothstep(px.x, -px.x, bead));
      col = mix(col, rod, bar);
      // the print, lit through the edge of the glass; the names of those who have something new
      vec4 ink = print_(a, px, 0.); float edgeLight = .50 + .50 * smoothstep(5., 9., a.y) + .25 * exp(-abs(a.x + 33.) * .35); vec3 cream = vec3(1., .90, .70) * bulb;
      float on = named(a.x); col = mix(col, cream * edgeLight * .80, ink.r * .88);
      col = mix(col, cream * edgeLight * .85 + vec3(1., .60, .13) * on * 2.8, ink.g);
      col = mix(col, mix(vec3(1., .92, .78), vec3(1., .72, .30), ida[1]) * (.55 + 2.4 * ida[1]), ink.b * ida[0]);
      float aura = 0.; for (int i = 0; i < 5; i++) aura += glows[i] * halo(a, i); { vec2 q = a - vec2(places[1] + ${(S.Ida - S.Lena).toFixed(4)} + 1.6, 6.75), e = max(abs(q) - vec2(1.6, .32), 0.); float r = dot(e, e); aura += ida[1] * (.04 * exp(-r * 1.6) + .055 * exp(-r * .5) + print_(a, px, .003).b * .30 + print_(a, px, .009).b * .32); } { vec4 h1 = print_(a, px, .003), h2 = print_(a, px, .009); aura += near(a.x) * (h1.g * .30 + h2.g * .32); } col += vec3(1., .47, .10) * aura;
      // the glass itself: a bright edge, dust and one wiped patch, the lamp in it
      col += vec3(.75, 1., .82) * bulb * (.55 * exp(-pow((edge + .10) / .05, 2.)) + .16 * exp(-pow((edge + .36) / .05, 2.))) * (.6 + .4 * noise(g.xy * vec2(1.5, 3.)));
      vec3 n = normalize(vec3(0, 0, 1) + rim * vec3(sign(g.x + 15.4) * smoothstep(-16.2, -17.6, -abs(g.x + 15.4)), sign(g.y - 5.7) * smoothstep(-2.4, -2.9, -abs(g.y - 5.7)), 0) * .8 + vec3(noise(g.xy * .7) - .5, noise(g.xy * .7 + 9.) - .5, 0) * .012), r = reflect(d, n);
      col += seen(g, r, .02) * fresnel(dot(n, -d), .05) * .9; float mote = hash(floor(g.xy * 13.)); vec2 m = fract(g.xy * 13.) - .5 - .3 * (vec2(hash(floor(g.xy * 13.) + 3.), hash(floor(g.xy * 13.) + 7.)) - .5); float big = hash(floor(g.xy * 13.) + 21.); col += step(.972, mote) * smoothstep(.20 * big + .03, .0, length(m)) * vec3(.10, .085, .06) * (1. + 2. * (1. - night)) * (.4 + big);
      return col;
    }

    // ------------------------------------------------ the cloth: warp and weft, a metal thread now and then, and the words as light behind it
    vec3 woven(vec2 p, vec3 view, float px, out vec3 n) {
      const float T = .105; vec2 q = p / T; q += .10 * vec2(noise(p * 2.1) - .5, noise(p * 2.1 + 5.) - .5) * 2.; vec2 c = floor(q), f = fract(q) - .5; float over = mod(c.x + c.y, 2.), fade = smoothstep(.10, .035, px);
      float along = over > .5 ? f.x : f.y, across = over > .5 ? f.y : f.x; float high = sqrt(max(0., 1. - pow(across * 2.05, 2.))) * (.55 + .45 * cos(along * PI)); n = normalize(vec3((over > .5 ? vec2(along * 1.4, across * 2.4) : vec2(across * 2.4, along * 1.4)) * fade, 1.)); 
      float id = over > .5 ? hash(vec2(c.y, 3.)) : hash(vec2(c.x, 8.)); float gap = smoothstep(.30, .50, abs(f.x)) * smoothstep(.30, .50, abs(f.y)); float metal = over > .5 ? step(mod(c.y, 5.), .5) * (.35 + .65 * step(.55, hash(floor(c / vec2(3., 1.))))) : 0.;
      vec3 yarn = mix(vec3(.007, .055, .085), vec3(.013, .090, .125), id) * (.8 + .4 * noise(vec2(along * 9., across * 26.) + c * 7.)); yarn = mix(yarn, BRASS * .32, metal * .55);
      vec3 col = yarn * mix(.8, mix(.25, 1.25, high), fade); return col * (1. - .6 * gap * fade);
    }
    float letters(vec2 p) { return texture(name, vec2((p.x + 12.6) / 13.6, (27.2 - p.y) / 3.4)).r; }
    vec3 clothed(vec3 g, vec3 d, float edge, float px) {
      vec3 n; vec2 p = g.xy; vec3 base = woven(p, -d, px, n), light = key(vec3(p, 0.), n) + lit(vec3(p, 0.), n) * .5; float sh = smoothstep(-.1, 1.1, -clothAt(p + vec2(-.75, .85))); light *= mix(.30, 1., sh) * (.55 + .45 * smoothstep(0., 2.5, -edge));
      vec3 col = base * light * 1.05; vec3 h = normalize(normalize(LAMP - g) - d); col += BRASS * .05 * pow(max(0., dot(n, h)), 40.) * (1. - night) * step(.5, base.r / (base.b + .001));
      // the light behind the cloth: each voice has its own
      { vec2 q = (p - pool.xy) / vec2(1.9, 1.); float l = exp(-dot(q, q) / (pool.z * pool.z)) * pool.w; vec2 q2 = (p - twin.xy) / vec2(1.9, 1.); float l2 = exp(-dot(q2, q2) / (twin.z * twin.z)) * twin.w; float grain = mix(1., mix(.35, 1.5, smoothstep(.1, .5, max(abs(fract(p.x / .105) - .5), abs(fract(p.y / .105) - .5)))), smoothstep(.10, .035, px));
        if (rain > 0.) { float w = 0.; for (int i = 0; i < 3; i++) { vec2 u = p * vec2(5. + 2. * float(i), .8) + vec2(float(i) * 5. + p.y * .12, seed * .5 * (1.3 + .3 * float(i))); w += smoothstep(.80, .97, noise(u) * .6 + noise(u * vec2(2.1, 1.)) * .5); } l *= 1. + rain * (w * 2.2 - .35); }
        col += (tint * l + vec3(1., .40, .28) * l2) * grain; }
      // the words
      vec2 uv = (p - capAt) / vec2(22., 5.2) + .5; uv.y = 1. - uv.y; uv += jog;
      const float T = .105; vec2 f = abs(fract(p / T) - .5); float through = mix(1., mix(.62, 1.45, smoothstep(.12, .5, max(f.x, f.y))), smoothstep(.10, .035, px));
      vec2 far = abs(uv - .5) - .5; if (max(far.x, far.y) < .25) {
        float a = heard(words, uv, vec4(1, 0, 0, 0), off, seed), b = duo > 0. ? heard(words, uv, vec4(0, 1, 0, 0), off, seed + 31.) : 0.; float level = mix(.30, 1., clear);
        col = mix(col, tint * 1.9 * through, clamp(a, 0., 1.) * level); if (duo > 0.) col = mix(col, vec3(1., .30, .17) * 1.9 * through, clamp(b, 0., 1.) * level);
        vec2 in_ = smoothstep(vec2(0.), vec2(.07, .22), .5 - abs(uv - .5)); float halo = (textureLod(words, uv, 4.).r + textureLod(words, uv, 5.).r + textureLod(words, uv, 5.).g) * in_.x * in_.y; col += tint * halo * .022 * level;
      }
      col += vec3(.75, .85, 1.) * .055 * (1. - clear) * step(.5, hash(floor(p / T) + seed * 17.)) * hash(floor(p / T) + seed * 5.) * exp(-pow((p.y - capAt.y) / 2.6, 2.)) * exp(-pow((p.x - stand) / 7., 2.)) * smoothstep(.040, .016, px) + vec3(.75, .85, 1.) * .016 * (1. - clear) * exp(-pow((p.y - capAt.y) / 2.6, 2.)) * exp(-pow((p.x - stand) / 7., 2.));   // noise lights the cloth too
      float b = letters(p); float under = letters(p + vec2(-.14, .16)); col *= 1. - .6 * under; float l = letters(p + vec2(-.03, .03)) - letters(p + vec2(.03, -.03)); vec3 brass = BRASS * (key(g, vec3(-.1, .1, 1.)) * .9 + .02) + BRASS * max(0., -l) * 1.6 * (1. - night); return mix(col, brass, b);
    }

    vec3 lacquer(vec3 p, vec3 n, vec3 d) {
      float dust = smoothstep(.55, .95, n.y) * (.35 + .65 * cloud(p.xz * vec2(1.6, 2.2))) * smoothstep(.2, 1.4, length((p.xz - vec2(clamp(p.x, -22., -4.), -7.5 + 1.2 * sin(p.x * .16))) * vec2(1., 1.)) + .12 * noise(p.xz * 5.));
      vec3 m = normalize(n + .010 * vec3(noise(p.xy * 9.) - .5, noise(p.xy * 9. + 4.) - .5, 0.)), c = RED * (key(p, n) + lit(p, n)); float f = fresnel(dot(m, -d), .045);
      c += seen(p, reflect(d, m), .02) * f * mix(1.4, .28, smoothstep(.5, 1., n.y)); return mix(c, vec3(.42, .43, .46) * key(p, n), dust * .05);
    }
    // Everything on the front of the case, met at z = 0.
    vec3 front(vec3 p, vec3 d, float px, inout float far) {
      vec2 q = p.xy; float a = clothAt(q), b = dialAt(q); vec3 n = vec3(0, 0, 1);
      if (a < 0.) { vec3 g = p + d / -d.z * .7; float e = clothAt(g.xy); if (e < 0.) { far += .7 / -d.z; return clothed(g, d, e, px); } vec3 w = vec3(-normalize(vec2(clothAt(g.xy + vec2(.01, 0)) - e, clothAt(g.xy + vec2(0, .01)) - e)), .15); return RED * (key(p, normalize(w)) * .5 + .01); }
      if (b < 0.) return dialled(p, d, b, vec2(px));
      float bead = min(a, b); vec3 c;
      if (bead < .34) { float t = bead / .34 * 2. - 1.; vec2 s = a < b ? vec2(clothAt(q + vec2(.02, 0)) - a, clothAt(q + vec2(0, .02)) - a) : vec2(dialAt(q + vec2(.02, 0)) - b, dialAt(q + vec2(0, .02)) - b); s = normalize(s); n = normalize(vec3(s * t * 1.1, sqrt(max(.05, 1. - t * t * .9)))); return IVORY * (key(p, n) + lit(p, n) * 1.2 + bulb * .10 * step(b, a) * smoothstep(.34, 0., b)) + seen(p, reflect(d, n), .03) * fresnel(dot(n, -d), .05); }
      float ao = smoothstep(.30, .75, bead) * .3 + .7;
      // the tuning eye
      vec2 e = q - EYE; float r = length(e);
      if (r < 1.95) { if (r > 1.60) { float t = (r - 1.775) / .175; n = normalize(vec3(e / r * t, sqrt(max(.04, 1. - t * t * .9)))); return BRASS * (key(p, n) * .8 + .02 + seen(p, reflect(d, n), .05) * 1.2); }
        vec2 g = e + d.xy / -d.z * .5 * (1. - r * r * .2); float rr = length(g), an = abs(atan(g.x, -g.y)), open = eyelid, s = px * .7 / max(rr, .3) + .02; float fan = smoothstep(open - s, open + s, an) * smoothstep(1.42, 1.34, rr) * smoothstep(.44, .52, rr); float both = smoothstep(.10, .0, open) * exp(-an * an * 90.) * smoothstep(1.42, 1.34, rr) * smoothstep(.44, .52, rr);
        c = vec3(.004, .010, .008) + vec3(.10, 1., .46) * (fan * (.62 + .25 * rr + .10 * sin(rr * 60.)) + both * .5 + .10 * smoothstep(1.7, .6, rr)); c = mix(c, vec3(.006), smoothstep(.45, .41, rr)); n = normalize(vec3(e * .32, 1.)); return c + seen(p, reflect(d, n), .01) * fresnel(dot(n, -d), .05); }
      ao *= mix(.55, 1., smoothstep(1.95, 2.5, r));
      // the hollow round the knob
      vec2 k = q - KNOB; r = length(k); if (r < 8.0) { float t = smoothstep(8.0, 6.7, r); n = normalize(vec3(-k / r * -.0 - k / r * sin(t * PI) * .75, 1.)); ao *= mix(1., .62, t); }
      vec3 l = LAMP - vec3(KNOB, 2.); vec2 toward = -l.xy / l.z * 4.4; float along = clamp(dot(k, toward) / dot(toward, toward), 0., 1.), sh = smoothstep(-.5 - along * .6, .5 + along * 1.2, length(k - toward * along) - 5.4);
      vec3 spill = RED * vec3(1., .85, .6) * bulb * (.34 * exp(-max(b, 0.) * .75) + .10 * exp(-max(b, 0.) * .22)); vec3 m = normalize(n + .008 * vec3(noise(q * 9.) - .5, noise(q * 9. + 4.) - .5, 0.) + vec3((q - vec2(-3., 15.)) / vec2(33., 15.) * vec2(.10, .13), 0.)); float contact = mix(.45, 1., smoothstep(5.2, 7.4, r));
      c = RED * ((KEY * KEYED * fall(p) * max(0., dot(n, normalize(LAMP - p))) * (1. - .985 * night)) * sh + key(p, n) * .16 + lit(p, n)) * ao * contact + spill * contact; return c + seen(p, reflect(d, m), .03) * fresnel(dot(m, -d), .045) * 1.4 * mix(.5, 1., sh) * contact;
    }

    vec3 baked(vec3 p) { vec2 q = p.xz - PLATE.xz; float r = length(q), hole = 1.; for (int i = 0; i < 9; i++) { float a = float(i) * .785; vec2 h = i == 8 ? vec2(0) : vec2(cos(a), sin(a)) * 1.75; hole = min(hole, smoothstep(.09, .20, length(q - h))); } vec3 b = mix(vec3(.74, .44, .17), vec3(.44, .20, .06), clamp(smoothstep(.45, .7, cloud(q * 1.4)) * .45 + smoothstep(2.5, 3.4, r) * .7, 0., 1.)); return b * mix(.25, 1., hole) * (.8 + .4 * noise(q * 9.)); }

    vec4 shoot(vec2 px) {
      vec3 d = normalize(aim * vec3((px - vec2(${W / 2}., ${H / 2}.)) / lens * vec2(1., -1.), 1.)), o = eye, c; float cosine = dot(d, aim[2]);
      float far, best = 1e4; int what = 0; vec3 p, n;
      float k = (-1.2 - o.y) / d.y; vec3 s = o + d * k; if (d.y < 0. && s.z > -17.2) { best = k; what = 1; }
      float t = hit(o, d, vec3(-36.05, -.05, -17.05), vec3(30.05, 30.05, .05), far);
      if (t < far && far > 0.) { for (int i = 0; i < 56; i++) { float e = hull(o + d * t); if (e < .004) { if (t < best) { best = t; what = 2; } break; } t += e; if (t > far) break; } }
      t = hit(o, d, vec3(KNOB - 5.6, -.7), vec3(KNOB + 5.6, 4.8), far); if (t < far && far > 0.) for (int i = 0; i < 48; i++) { float e = knob(o + d * t); if (e < .003) { if (t < best) { best = t; what = 3; } break; } t += e * .8; if (t > far) break; }
      { t = hit(o, d, PLATE - vec3(3.6, .1, 3.6), PLATE + vec3(3.6, .9, 3.6), far); if (t < far && far > 0.) for (int i = 0; i < 36; i++) { vec3 g = o + d * t; float e = night > .5 ? crumbs(g) : biscuit(g); if (e < .006) { if (t < best) { best = t; what = 6; } break; } t += e * .9; if (t > far) break; } }
      float pane = 0.; if (night > .5) { vec3 a = worn(o), b = worn(o + d) - a; t = hit(a, b, vec3(-6.9, 0, -12.6), vec3(6.9, 5., .3), far); if (t < far && far > 0.) for (int i = 0; i < 60; i++) { float e = specs(a + b * t); if (e < .006) { if (t < best) { best = t; what = 7; } break; } t += e; if (t > far) break; } float kz = -a.z / b.z; if (kz < best && kz > 0. && lensAt(a + b * kz) < 0.) pane = 1.; }
      // two feet of brass
      for (int i = 0; i < 2; i++) { vec2 e = o.xz - vec2(i == 0 ? -28. : 12.5, -3.4); float A = dot(d.xz, d.xz), B = dot(e, d.xz), C = dot(e, e) - 1.45, D = B * B - A * C; if (D > 0.) { float kk = (-B - sqrt(D)) / A, y = (o + d * kk).y; if (kk < best && y > -1.2 && y < .05) { best = kk; what = 5; n = vec3((e + d.xz * kk) / 1.2, 0.).xzy; } } }
      float deep = best * cosine; p = o + d * best; float dot_ = best / lens / max(.12, abs(d.z));
      if (what == 0) { c = window(o, d, 0.); return vec4(c, 60. + 140.); }
      if (what == 1) {
        n = normalize(vec3((noise(p.xz * vec2(.25, 2.)) - .5) * .02, 1., (noise(p.xz * vec2(.3, 1.4)) - .5) * .03)); vec3 base = vec3(.30, .40, .47) * (.90 + 0.07 * cloud(p.xz * vec2(.12, .9)) - .03 * smoothstep(.62, .75, noise(p.xz * vec2(.3, 3.))));
        vec3 l = normalize(LAMP - p); float sh = 1., kk = .2; for (int i = 0; i < 14; i++) { float e = hull(p + l * kk); sh = min(sh, .5 + .5 * e / (.05 * kk + .02)); kk += clamp(e, .3, 6.); if (kk > 60. || sh < 0.) break; } sh = smoothstep(0., 1., clamp(sh, 0., 1.));
        float under = clamp(hull(p + vec3(0, .9, 0)) / 3.2 + .25, 0., 1.); under = mix(.10, 1., smoothstep(0., 1., under)); 
        under *= night > .5 ? smoothstep(-.2, .5, crumbs(p)) * .5 + .5 : smoothstep(-.3, 1.1, biscuit(p)) * .75 + .25; if (night < .5) sh *= smoothstep(-.1, .35, length((p.xz - PLATE.xz - vec2(.35, -.5))) - 3.3); 
        vec3 light = (key(p, n) - KEY * KEYED * fall(p) * max(0., dot(n, l)) * (1. - .985 * night) * (1. - sh)) * under + lit(p, n) * 2.6 * (night > .5 ? 1. - .75 * smoothstep(.45, .05, abs(lensAt(vec3(worn(p).xy + vec2(0, 0), 0.)))) * smoothstep(1.2, .0, abs(worn(p).z)) : 1.);
        c = base * light; vec3 r = reflect(d, normalize(n * vec3(1.6, 1., 1.6))); float f = fresnel(dot(n, -d), .04); vec3 m = seen(p, r, .06) * .5; float kt = -p.z / r.z;
        if (p.z > 0. && kt > 0.) { vec3 g = p + r * kt; float s = .15 + kt * .09, in_ = smoothstep(s, -s, outline(g.xy)); vec3 w = RED * (key(g, vec3(0, 0, 1)) * 1.0 + .01); w = mix(w, PETROL * key(g, vec3(0, 0, 1)), smoothstep(s, -s, clothAt(g.xy)) * .8); vec4 k4 = print_(g.xy, vec2(.1 + s * .3), .02); w = mix(w, PETROL * 1.75 * lamps(g.xy) + (k4.r * .3 + k4.g * (.4 + named(g.x))) * vec3(1., .8, .5) * bulb, smoothstep(s, -s, dialAt(g.xy))); m = mix(m, w, in_ * exp(-g.y * .05)); }
        c += m * f * 1.1; return vec4(c, deep);
      }
      if (what == 2) {
        const float E = .02; n = normalize(vec3(hull(p + vec3(E, 0, 0)) - hull(p - vec3(E, 0, 0)), hull(p + vec3(0, E, 0)) - hull(p - vec3(0, E, 0)), hull(p + vec3(0, 0, E)) - hull(p - vec3(0, 0, E))));
        float add = best; if (p.z > -.03) c = front(vec3(p.xy, 0.), d, dot_, add); else { c = lacquer(p, n, d); float seam = abs(p.z + 11.) ; c *= mix(.25, 1., smoothstep(.05, .10, seam)); } c *= mix(.55, 1., smoothstep(-.2, 3., p.y)); return vec4(c, add * cosine);
      }
      if (what == 3) {
        const float E = .012; n = normalize(vec3(knob(p + vec3(E, 0, 0)) - knob(p - vec3(E, 0, 0)), knob(p + vec3(0, E, 0)) - knob(p - vec3(0, E, 0)), knob(p + vec3(0, 0, E)) - knob(p - vec3(0, 0, E)))); vec2 q = p.xy - KNOB; float r = length(q), a = atan(q.y, q.x) + turn;
        vec3 base = IVORY * (.93 + .10 * cloud(q * .8 + 3.)); vec2 w = vec2(cos(turn) * q.x - sin(turn) * q.y, sin(turn) * q.x + cos(turn) * q.y); if (p.z > 3.) { float mark = max(abs(w.x) - .13, abs(w.y - 3.6) - .75); bool inked = mark < .02; base = mix(RED * 1.1, base, smoothstep(-.02, .02, mark)); base *= mix(.6, 1., smoothstep(.0, .06, abs(r - 4.72))); float turned = sin(r * 42.) * smoothstep(4.7, 4.5, r) * smoothstep(1.5, 1.7, r) * smoothstep(.06, .02, dot_) * (inked ? 0. : 1.); n = normalize(n + vec3(q / max(r, .1), 0) * turned * .10); if (r < 1.55) { base = BRASS * .9; n = normalize(n + vec3(q / max(r, .1), 0) * (.35 * smoothstep(1.2, 1.55, r) + .10 * sin(r * 70.) * smoothstep(.05, .02, dot_))); vec3 h = reflect(d, n); c = base * (key(p, n) * .7 + lit(p, n)) + BRASS * seen(p, h, .15) * .45 + BRASS * .25 * pow(abs(cos(a * 1. - 1.9)), 14.) * (1. - .97 * night) * smoothstep(.1, .5, r); return vec4(c * smoothstep(1.55, 1.50, r) + RED * .02, deep); } }
        float knurl = p.z < 4.0 && r > 5.2 ? .62 + .38 * smoothstep(-.8, .4, cos(a * 84.)) : 1.; vec3 light = key(p, n) + lit(p, n); light *= mix(.45, 1., smoothstep(-.3, 2.2, p.z)); c = base * light * knurl + vec3(.10, .045, .02) * base * (1. - night) * smoothstep(3., -.5, p.z); c += seen(p, reflect(d, n), .05) * fresnel(dot(n, -d), .045); return vec4(c, deep);
      }
      if (what == 6) { const vec2 E = vec2(.02, 0); if (night > .5) n = normalize(vec3(crumbs(p + E.xyy) - crumbs(p - E.xyy), crumbs(p + E.yxy) - crumbs(p - E.yxy), crumbs(p + E.yyx) - crumbs(p - E.yyx))); else n = normalize(vec3(biscuit(p + E.xyy) - biscuit(p - E.xyy), biscuit(p + E.yxy) - biscuit(p - E.yxy), biscuit(p + E.yyx) - biscuit(p - E.yyx)) + .012 * vec3(noise(p.xz * 6.) - .5, 0., noise(p.xz * 6. + 5.) - .5)); return vec4(baked(p) * (key(p, n) * 1.2 + lit(p, n)) * (p.y < -.9 ? .5 : 1.), deep); }
      if (what == 7) { const vec2 E = vec2(.01, 0); vec3 q = worn(p); n = normalize(vec3(specs(q + E.xyy) - specs(q - E.xyy), specs(q + E.yxy) - specs(q - E.yxy), specs(q + E.yyx) - specs(q - E.yyx))); n = vec3(.86 * n.x - .51 * n.z, n.y, .51 * n.x + .86 * n.z); return vec4(vec3(.16, .05, .022) * (key(p, n) + lit(p, n) * 1.6) + vec3(1., .8, .5) * .30 * pow(max(0., dot(reflect(d, n), normalize(vec3(-18., 6., 1.) - p))), 18.) + seen(p, reflect(d, n), .05) * .2, deep); }
      return vec4(BRASS * (key(p, n) * .5 + lit(p, n) * .6 + seen(p, reflect(d, n), .1) * .25) * smoothstep(-1.4, -.6, p.y), deep);
    }
    void main() { vec2 px = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y); vec4 c = vec4(0); for (int i = 0; i < 4; i++) { vec2 j = vec2(i == 0 ? -.125 : i == 1 ? .375 : i == 2 ? .125 : -.375, i == 0 ? -.375 : i == 1 ? -.125 : i == 2 ? .375 : .125); vec4 s = max(shoot(px + j), 0.); float w = 1. / (1. + max(s.r, max(s.g, s.b)) * .5); c += vec4(s.rgb * w, s.a); } c *= .25; c.rgb /= max(1. - max(c.r, max(c.g, c.b)) * .5, .05); colour = c; }`);

// The lens: what is not where we look goes soft. Then the bright parts bleed, the title goes in, then tone, then grain.
const lensed = program(`uniform sampler2D scene; uniform float focus, open, lens; out vec4 colour; const vec2 R = vec2(${W}., ${H}.);
    float blur(float z) { return min(open * lens * abs(z - focus) / (z * focus) * .5, 26.); }
    void main() { vec2 px = gl_FragCoord.xy; vec4 m = texelFetch(scene, ivec2(px), 0); float r0 = blur(m.a); vec3 c = m.rgb; float w = 1.; float turn = 0.;
      float reach = max(r0, 1.); for (int i = 0; i < 8; i++) { float a = float(i) * .7854; reach = max(reach, min(blur(texture(scene, (px + 14. * vec2(cos(a), sin(a))) / R).a), 26.) * .999); }
      if (reach > .7) for (int i = 1; i < 56; i++) { float r = sqrt(float(i) / 56.) * reach, a = float(i) * 2.39996; vec4 s = texture(scene, (px + r * vec2(cos(a), sin(a))) / R); float b = blur(s.a); if (s.a > m.a) b = min(b, r0 + .5); float k = smoothstep(r - .8, r + .8, b + .4) / max(b * b, 1.) * max(r0 * r0, 1.); k = min(k, 4.); c += s.rgb * k; w += k; }
      colour = vec4(c / w, 1.); }`);
const camera2 = program(`
    uniform sampler2D scene, title; uniform float frame, night, titled; out vec4 colour; ${NOISE} const vec2 R = vec2(${W}., ${H}.);
    vec3 film(vec3 c) { return c * (2.35 * c + .05) / (c * (2.25 * c + .62) + .14); }
    vec3 wide(vec2 uv, float l) { vec2 s = exp2(l) / R * .75; vec3 c = textureLod(scene, uv, l).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); c += textureLod(scene, uv + d * s, l).rgb * 2. + textureLod(scene, uv + vec2(d.x - d.y, d.x + d.y) * s, l).rgb; } return c / 16.; }
    void main() { vec2 px = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y), uv = gl_FragCoord.xy / R; vec3 c = textureLod(scene, uv, 0.).rgb;
      c = mix(c, vec3(.80, .77, .68) * mix(1., .72, night), texture(title, px / R).r * titled);
      c += (wide(uv, 2.) * .3 + wide(uv, 4.) * .3 + wide(uv, 5.5) * .25 + wide(uv, 7.) * .15) * vec3(.16, .13, .12);
      vec2 v = px / R - .5; c *= 1. - .45 * smoothstep(.32, .85, length(v * vec2(1.15, 1.)));
      c *= mix(1.5, 1.9, night); float top = max(c.r, max(c.g, c.b)) + 1e-5; c = mix(film(c), c / top * film(vec3(top)), .5); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      float y = dot(c, vec3(.3, .59, .11)); c = mix(vec3(y), c, .94); c = .014 + c * .975;
      vec2 g = px + vec2(frame * 37., frame * 91.); float n = hash(g) + noise(g * .55) * 1.4 - 1.2; c += n * .030 * (.35 + sqrt(y) * (1.15 - y)); c.r += (hash(g + 50.) - .5) * .008; c.b += (hash(g + 90.) - .5) * .010; colour = vec4(c, 1.); }`);

const [DIAL, WORDS, NAME, DUSK, DARK, SCENE, SHARPER, TITLE] = [0, 1, 2, 3, 4, 5, 6, 7];
const texture = (unit, wrap = gl.CLAMP_TO_EDGE, mips = true) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); if (fine && mips) gl.texParameterf(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8); return x; };
const send = (unit, picture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); gl.generateMipmap(gl.TEXTURE_2D); };
const textures = [DIAL, WORDS, NAME, DUSK, DARK].map((u) => texture(u)); textures.push(texture(SCENE), texture(SHARPER, gl.CLAMP_TO_EDGE, false), texture(TITLE));
const target = (unit, levels) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, W, H); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[unit], 0); return f; };
const sharp = target(SHARPER, 1), scene = target(SCENE, 11);

const type = board(2048, 484), heading = board(W, H);
const TINT = { Lena: [1, .86, .56], Tom: [.72, .95, .90], twins: [1, .86, .56], Bea: [1, .80, .50], Ida: [1, .94, .84], Dentist: [.72, .95, 1], Joris: [1, .8, .5] };
// What stands on the cloth now: the line of whoever is nearest on the dial, or a scrap of him in passing.
function speak(t, now) {
  const line = SAID.find((l) => l.who === now.who && t >= l.from && t < l.to), k = 2048 / 22, size = 1.55 * k, g = type; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, 2048, 484); g.globalCompositeOperation = "lighter"; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.font = `800 ${size}px ${FACE}`;
  const put = (text, ink, dx = 0, dy = 0) => { g.fillStyle = ink; const y = 242 + (text.length > 1 ? -22 : 56) + dy; text.forEach((s, i) => g.fillText(s, 160 + dx, y + i * size * 1.10)); };
  const text = line?.text ?? SCRAP[now.who]; if (!text[0]) return line; if (now.clear > .35) stage.says(text.join(" "), () => put(text, "#f00", 0, line?.also && !line.one ? -76 : 0)); else put(text, "#f00");
  if (line?.also) stage.says(line.also.join(" "), () => put(line.also, "#0f0", line.one ? 0 : 190, line.one ? 0 : 76)); return line;
}
function title(t) {
  const g = heading; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const end = t > 20; if (t > 3.39 && t < 29.59) return 0;
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; const put = (s, y, size, weight) => stage.says(s, () => { g.font = `${weight} ${size}px ${FACE}`; g.fillText(s, 110, y); });
  put("Family Band", 176, 112, 800); put(end ? "Also gets the dentist." : "A radio that gets your family.", 250, 54, 700); return 1;
}

const send1 = (o, list) => { for (const [n, v] of Object.entries(list)) if (Array.isArray(v)) (v.length === 2 ? gl.uniform2fv : gl.uniform3fv).call(gl, o.u(n), v); else gl.uniform1f(o.u(n), v); };
let ready = false;
function begin() { send(DIAL, glass()); send(NAME, badge()); send(DUSK, outside(false)); send(DARK, outside(true)); send(TITLE, heading.canvas); ready = true; }
function draw(t) {
  if (gl.isContextLost()) throw new Error("the graphics card was taken away"); if (!ready) begin();
  const x = pointer(t), now = tuned(x), frame = floor(t * stage.fps + .01), seed = floor(t * 15 + .01), v = camera(t), night = late(t), line = speak(t, now); send(WORDS, type.canvas); const titled = title(t); if (titled) send(TITLE, heading.canvas);
  const minus = (a, b) => a.map((q, i) => q - b[i]), unit = (a) => { const l = hypot(...a); return a.map((q) => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], along = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const f = unit(minus(v.look, v.eye)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), focus = along(minus(v.focus ?? v.look, v.eye), f), flicker = 1 - .035 * max(0, sin(t * 47) * sin(t * 13.1) * sin(t * 3.7)) - .015 * sin(t * 31);
  const { p: P, u: U } = world; gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER, sharp); gl.viewport(0, 0, W, H); for (const [n, k] of [["dial", DIAL], ["words", WORDS], ["name", NAME], ["dusk", DUSK], ["dark", DARK]]) gl.uniform1i(U(n), k);
  gl.uniform3fv(U("eye"), v.eye); gl.uniformMatrix3fv(U("aim"), false, [...r, ...u, ...f]); const names = ["Dentist", "Lena", "Tom", "twins", "Bea"]; gl.uniform1fv(U("glows"), names.map((n) => glow(n, t))); gl.uniform1fv(U("places"), names.map((n) => S[n])); gl.uniform1fv(U("wide_"), [3.55, 2.25, 2.2, 4.2, 4.15]); gl.uniform1fv(U("ida"), [soft(ramp(t, PRINT, PRINT + 1.6)), glow("Ida", t)]);
  send1(world, { lens: v.lens, stand: x, night, off: now.off, clear: now.clear, seed, turn: x * .55, eyelid: mix(1.25, .015, now.clear), bulb: flicker, duo: line?.also && !line.one ? 1 : 0, rain: now.who === "Tom" ? 1 : 0, tint: TINT[now.who] }); const [one, two = [0, 0, 1, 0]] = BEHIND[now.who](t), place = ([dx, y, size, v]) => [S[now.who] + dx, y, size, v * now.clear]; gl.uniform4fv(U("pool"), place(one)); gl.uniform4fv(U("twin"), place(two)); gl.uniform2f(U("jog"), 0, now.who === "Bea" ? .05 * woof(t) * now.clear : 0); gl.uniform2f(U("capAt"), S[now.who] + (SHIFT[now.who] ?? 0) - 1.72 + 11, 12.35);
  const pixel = new Uint8Array(4), half = new Float32Array(4); const strips = () => { gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 12; i++) { gl.scissor(0, i * H / 12, W, H / 12); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(5, i * H / 12 + 5, 1, 1, gl.RGBA, gl.FLOAT, half); } gl.disable(gl.SCISSOR_TEST); }; strips();
  gl.useProgram(lensed.p); gl.bindFramebuffer(gl.FRAMEBUFFER, scene); gl.uniform1i(lensed.u("scene"), SHARPER); send1(lensed, { focus, open: v.open, lens: v.lens }); strips();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0 + SCENE); gl.generateMipmap(gl.TEXTURE_2D); gl.useProgram(camera2.p); gl.uniform1i(camera2.u("scene"), SCENE); gl.uniform1i(camera2.u("title"), TITLE); send1(camera2, { frame: frame % 811, night, titled }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  gl.readPixels(960, 520, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); if (pixel[0] + pixel[1] + pixel[2] < 5) throw new Error("a black frame");
}
stage.draw(draw);
