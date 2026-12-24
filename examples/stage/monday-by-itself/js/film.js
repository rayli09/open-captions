const { PI, sin, cos, exp, floor, sqrt, hypot, min, max, abs } = Math, TAU = 2 * PI, W = 1920 * stage.scale, H = 1080 * stage.scale;   // smaller in a draft
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const soft = (p) => (p = clamp(p)) * p * (3 - 2 * p), slow = (p) => (p = clamp(p)) * p * p * (p * (6 * p - 15) + 10);
const FACE = '"DIN Alternate"';

// ---------------------------------------------------------------- the week: one table, and everything is worked out from it
// day 0 to 6, the hour, the note, the job. A day on the cylinder has twelve hours, 8 to 20, which are the twelve quavers of a bar in 12/8.

const JOBS = [
  [0, 8, "F3", "Back up"], [0, 9, "C4", "Invoices"], [0, 10, "A4", "Inbox"], [0, 11, "C5", "Late payers"], [0, 13, "F5", "Post the rota"], [0, 14, "E5", "Order coffee"], [0, 17, "C5", "Count the stock"],
  [1, 8, "D3", "Meters"], [1, 8.5, "A3", "Stand-up"], [1, 10, "F4", "Post"], [1, 11, "A4", "Pay suppliers"], [1, 13, "D5", "Update prices"], [1, 14, "C5", "Answer reviews"], [1, 17, "A4", "File receipts"],
  [2, 8, "B3", "Test"], [2, 8, "F4", "Paper"], [2, 10, "B4", "Send samples"], [2, 11, "D5", "Check links"], [2, 13, "G5", "Plan the vans"], [2, 14, "F5", "More coffee"], [2, 17, "D5", "Empty the bin"],
  [3, 8, "C4", "Clean up"], [3, 8, "G4", "Payroll"], [3, 10, "C5", "Newsletter"], [3, 11, "E5", "Proofread it"], [3, 13, "B5", "Send it"], [3, 14, "A5", "Fix the typo"], [3, 17, "G5", "Send it again"],
  [4, 8, "C4", "Holidays"], [4, 10, "F5", "Timesheets"], [4, 11, "A5", "Ask again"], [4, 13, "G5", "Weekly report"], [4, 14, "E5", "Reset printer"], [4, 15, "B4", "Pay wages"],
  [4, 17, "F5", "Thank everyone", true],                                                      // the one that is added
  [5, 8, "F3", "Back up"], [5, 9, "C4", "Water the plants"], [5, 11, "A4", "Feed the fish"],
].map(([day, hour, note, job, added]) => ({ day, hour, note, job, added, h: day * 12 + hour - 8, clock: `${String(floor(hour)).padStart(2, 0)}:${hour % 1 ? "30" : "00"}` }));
const NEW = JOBS.findIndex((j) => j.added), DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], WEEK = 84;
// The tune is in F: a B is a B flat.
const midi = (n) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 10 })[n[0]] + 12 * (+n[1] + 1), hertz = (n) => 440 * 2 ** ((midi(n) - 69) / 12);

// ---------------------------------------------------------------- the box, in cylinder radii

const STEP = TAU / WEEK, PIN = .078, TIP = 1 + PIN - .004, OFF = Math.acos(TIP / (1 + PIN)), LONG = 4.9, LEAD = 2, PITCH = .42, FIRST = -2.66;   // OFF: how far past the middle a pin lets go
const NOTES = [...new Set(JOBS.map((j) => j.note))].sort((a, b) => midi(a) - midi(b));
const TEETH = NOTES.map((note, k) => ({ note, x: FIRST + k * PITCH, long: .82 * sqrt(hertz(NOTES.at(-1)) / hertz(note)) }));       // a tooth twice as long sounds two octaves lower
for (const j of JOBS) { j.k = NOTES.indexOf(j.note); j.x = TEETH[j.k].x; }

// ---------------------------------------------------------------- the times

const HOUR = 7 / 30, START = 2 + 2 / 7, STOP = 58.3, SHEET = 13.7, AGAIN = 17.6, FROM = 52 + 4 / 7, END = stage.duration;
// Which hour of the week stands under the comb.
function clock(t) {
  if (t < SHEET) { const c = START + t / HOUR, over = c - 57.3; return over < 0 ? c : 57.3 + (STOP - 57.3) * (1 - exp(-over / (STOP - 57.3))); }
  return t < AGAIN ? STOP : FROM + (t - AGAIN) / HOUR;
}
const TYPE = SHEET + 2.1, SET = SHEET + 3.4, typedTo = (t) => JOBS[NEW].box[0] - .01 + JOBS[NEW].stops[floor(clamp((t - TYPE) / .8) * (JOBS[NEW].stops.length - 1) + .001)];

// ---------------------------------------------------------------- the engraving: the week as a flat sheet, and the letters on the comb

const DPI = 720, FONT = .138;
const sheet = document.createElement("canvas"); sheet.width = 2 * LONG * DPI; sheet.height = Math.round(TAU * DPI);
(() => {
  const c = sheet.getContext("2d", { willReadFrequently: true }), X = (x) => (x + LONG) * DPI, Y = (h) => (h + LEAD) * STEP * DPI; c.fillStyle = "#000"; c.fillRect(0, 0, sheet.width, sheet.height); c.fillStyle = c.strokeStyle = "#fff";
  for (let d = 0; d < 7; d++) {
    c.globalAlpha = 1; c.fillRect(X(.13 - LONG), Y(d * 12 - 1.35), (2 * LONG - .26) * DPI, .009 * DPI);
    c.font = `${.33 * DPI}px ${FACE}`; c.textAlign = "right"; c.fillText(DAYS[d], X(-3.24), Y(d * 12 - 1.35) + .35 * DPI); c.textAlign = "left";
    for (let h = 0; h < 12; h++) c.fillRect(X(-3.02) - (h % 3 ? .06 : .13) * DPI, Y(d * 12 + h) - .003 * DPI, (h % 3 ? .06 : .13) * DPI, .006 * DPI);
  }
  // Sunday has one sign: the rest of a whole bar.
  c.fillRect(X(-2.4), Y(72 + 4), 1.5 * DPI, .012 * DPI); c.fillRect(X(-1.95), Y(72 + 4), .6 * DPI, .15 * DPI);
  // Each job is written beside its pin, on the side where there is room.
  c.font = `${FONT * DPI}px ${FACE}`; c.textBaseline = "alphabetic";
  const wide = (j) => c.measureText(`${j.clock}  ${j.job}`).width / DPI, box = (j, side) => { const w = wide(j); return side > 0 ? [j.x + .09, j.x + .09 + w] : [j.x - .09 - w, j.x - .09]; };
  const clash = (a, sa, b, sb) => { if (abs(a.h - b.h) > 1.45) return false; const [p, q] = box(a, sa), [r, s] = box(b, sb); return p < s + .03 && r < q + .03; };
const free = (i, side) => { const [p, q] = box(JOBS[i], side); return p > -2.98 && q < LONG - .08 && !JOBS.slice(max(0, i - 4), i).some((o) => clash(o, o.side, JOBS[i], side)); };
  const pick = (i) => i === JOBS.length || (JOBS[i].k < 9 || i === NEW ? [1, -1] : [-1, 1]).some((side) => free(i, side) && (JOBS[i].side = side, pick(i + 1)));
  if (!pick(0)) { JOBS.forEach((j, i) => { j.side = free(i, 1) ? 1 : free(i, -1) ? -1 : (console.log("no room:", j.clock, j.job, box(j, 1)+ "", box(j, -1) + ""), 1); }); }
  { const j = JOBS[NEW], all = `${j.clock}  ${j.job}`; j.stops = [...all].map((_, i) => c.measureText(all.slice(0, i)).width / DPI).concat(wide(j)); }     // where each letter ends, for writing it
  for (const j of JOBS) { const [p, q] = box(j, j.side), y = Y(j.h) + FONT * .355 * DPI; j.box = [p, q]; c.fillText(j.side > 0 ? `${j.clock}  ${j.job}` : `${j.job}  ${j.clock}`, X(p), y); }
})();
const PLATE = { x0: -3.1, x1: 4.1, z1: 4.05, dpi: 380 }, letters = document.createElement("canvas"); letters.width = (PLATE.x1 - PLATE.x0) * PLATE.dpi; letters.height = 4.5 * PLATE.dpi;
(() => {
  const c = letters.getContext("2d"), D = PLATE.dpi; c.fillStyle = "#000"; c.fillRect(0, 0, letters.width, letters.height); c.fillStyle = "#fff"; c.textAlign = "center"; c.font = `${.15 * D}px ${FACE}`;
  for (const { note, x, long } of TEETH) c.fillText(note[0] === "B" ? "B♭" : note[0], (x - PLATE.x0) * D, (TIP + long + .24 - PLATE.z1 + 3) * D);
  c.textAlign = "left"; c.font = `${1.02 * D}px ${FACE}`; c.fillText("Rote", .42 * D, 4.16 * D); c.textAlign = "right"; c.font = `${.34 * D}px ${FACE}`; c.fillText("52 turns a year", 6.72 * D, 4.16 * D);                 // the name, on the front of the block
})();

// ---------------------------------------------------------------- the light

const canvas = document.querySelector("#film"), gl = Object.assign(canvas, { width: W, height: H }).getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("this graphics card keeps no fractions"); gl.getExtension("OES_texture_float_linear"); const fine = gl.getExtension("EXT_texture_filter_anisotropic");

const COMMON = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  const float PI = 3.14159265, TAU = 6.2831853;`;
const TRACE = (unrolled) => `${COMMON}
  ${unrolled ? "#define UNROLLED" : ""}
  layout(location = 0) out vec4 sum_; layout(location = 1) out vec4 spread; uniform int first; uniform sampler2D known; uniform vec2 size;
  uniform sampler2D sheet, letters;
  uniform vec3 eye, right, up, ahead; uniform float half_, focus, open_; uniform vec2 shift;
  uniform vec3 drift[2];                             // how far the camera goes while the shutter is open, and the point it looks at
  uniform float turn, speed, curve, fan, whirl, ceiling;             // where the week stands, how far it goes while the shutter is open, how round the sheet is
  uniform vec4 pins[${JOBS.length}];                              // x, angle from the front (or the way down the sheet), height, lean
  uniform vec4 teeth[${TEETH.length}];                             // x, where it is rooted, how far it is lifted, how far it shakes
  uniform float rate[${TEETH.length}];
  uniform vec4 typed;                                 // the new label: from x to x, its row, and where the caret stands
  uniform vec4 tool;                                  // tweezers: x, z, height of their tips, how far open
  uniform vec3 winX, winY, winZ;
  const float TIP = ${TIP.toFixed(5)}, THICK = .075, HALF = ${(PITCH / 2 - .022).toFixed(4)}, BACK = 4.05, BED = -1.45, FLOOR = -2.15, STEP = ${STEP.toFixed(7)};

  uint seed; float chance() { seed = seed * 747796405u + 2891336453u; uint w = ((seed >> ((seed >> 28u) + 4u)) ^ seed) * 277803737u; return float((w >> 22u) ^ w) / 4294967296.; }
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }

  // What a ray has met: how far, its face, what it is made of, where on it.
  float T; vec3 N; int ID; vec2 AT; float now_, shake; bool any_ = false;   // any_: it is enough to know that something is in the way
  uniform int wheels;                                 // whether the wheels matter: not at all, only straight ahead, or in every reflection
  const int BRASS = 1, STEEL = 2, PINS = 3, ENAMEL = 4, GROUND = 5, PART = 6, BLUED = 7, LEAD = 8, IRON = 9;
  void met(float t, vec3 n, int id, vec2 at) { if (t > 1e-4 && t < T) { T = t; N = n; ID = id; AT = at; } }

  bool box(vec3 o, vec3 inv, vec3 lo, vec3 hi, out float a, out float b) { vec3 p = (lo - o) * inv, q = (hi - o) * inv, m = min(p, q), M = max(p, q); a = max(max(m.x, m.y), m.z); b = min(min(M.x, M.y), M.z); return b > max(a, 0.); }
  vec3 face(vec3 o, vec3 d, float t, vec3 lo, vec3 hi) { vec3 p = (o + d * t - (lo + hi) * .5) / (hi - lo) * 2., a = abs(p); return a.x > a.y && a.x > a.z ? vec3(sign(p.x), 0, 0) : a.y > a.z ? vec3(0, sign(p.y), 0) : vec3(0, 0, sign(p.z)); }

  void capsule(vec3 o, vec3 d, vec3 a, vec3 b, float r, int id, vec2 at) {
    vec3 ba = b - a, oa = o - a; float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), rd = dot(d, oa), oo = dot(oa, oa), A = bb - bd * bd, B = bb * rd - bo * bd, C = bb * oo - bo * bo - r * r * bb, h = B * B - A * C;
    if (h < 0.) return; float t = (-B - sqrt(h)) / A, y = bo + t * bd;
    if (y > 0. && y < bb) { met(t, (oa + d * t - ba * y / bb) / r, id, at); return; }
    vec3 oc = y <= 0. ? oa : o - b; B = dot(d, oc); C = dot(oc, oc) - r * r; h = B * B - C; if (h > 0.) { t = -B - sqrt(h); met(t, (oc + d * t) / r, id, at); }
  }

  mat2 spin(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

#ifndef UNROLLED
  // ------------------------------------------------ the wheels, the air brake and the screws are distances; they are walked only inside their own boxes
  float solid(vec2 a) { return min(max(a.x, a.y), 0.) + length(max(a, 0.)); }
  float gear(vec2 p, float r, float n, float turn) { float a = atan(p.x, p.y) * n + turn * n, w = abs(fract(a / TAU) - .5) * 4. - 1.; return length(p) - r - .026 * clamp(w * 1.6, -1., 1.); }
  int part_;
  float take(float a, float b, int id) { if (b < a) { part_ = id; return b; } return a; }
  float governor(vec3 p) { p.x += .4;
    float d = 9.; vec2 c = p.yz, e = p.yz - vec2(0, 1.32); float w = -(turn + speed * now_) , r = length(c);
    // the great wheel, crossed out with six windows
    // (far off to its side a wheel is only as far as its plane)
    float flat_ = abs(p.x + 4.66); if (flat_ > .25) d = take(d, flat_ - .06, PART);
    else { vec2 q = spin(-w) * c; float a = atan(q.x, q.y), k = (floor(a / TAU * 6.) + .5) * TAU / 6.; vec2 s = spin(k) * q; float hole = max(max(abs(r - .66) - .24, .07 - abs(abs(a - k) - TAU / 12.) * r), 0.) + min(max(abs(r - .66) - .24, .07 - abs(abs(a - k) - TAU / 12.) * r), 0.);
      d = take(d, solid(vec2(max(gear(c, 1.12, 84., w), -hole), abs(p.x + 4.66) - .05)) - .006, PART); }
    d = take(d, solid(vec2(r - .17, abs(p.x + 5.05) - .55)) - .01, IRON);
    // the pinion and the second wheel on their shaft
    d = take(d, solid(vec2(gear(e, .187, 14., -w * 6.), abs(p.x + 4.66) - .07)) - .004, IRON);
    d = take(d, solid(vec2(length(e) - .06, abs(p.x + 4.95) - .52)) - .006, IRON);
    flat_ = abs(p.x + 5.25); if (flat_ > .2) d = take(d, flat_ - .045, PART);
    else { float r2 = length(e), a2 = atan(e.x, e.y) + w * 6., holes = abs(length(vec2(r2 * cos(mod(a2, TAU / 5.) - TAU / 10.) - .33, r2 * sin(mod(a2, TAU / 5.) - TAU / 10.)))) - .115;
      d = take(d, solid(vec2(max(gear(e, .56, 42., -w * 6.), -holes), abs(p.x + 5.25) - .035)) - .005, PART); }
    // the plate that carries them
    vec2 g = vec2(p.y + .55, p.z - .62); float plate = solid(abs(g) - vec2(.68, .92)) - .2; plate = max(plate, -(length(p.yz - vec2(-.62, .62)) - .34));
    d = take(d, solid(vec2(plate, abs(p.x + 4.93) - .06)) - .012, PART);
    // the worm, its cock, and the fan
    float fan = fan + whirl * now_; vec3 f = p - vec3(-5.25, 0, 1.985); float fr = length(f.xz), way = atan(f.x, f.z);
    d = take(d, max(fr - .076 - .015 * sin(way + f.y * TAU / .0838 + fan), abs(f.y) - .42) * .55, IRON);
    d = take(d, solid(vec2(fr - .035, abs(f.y - .1) - 1.45)) , IRON);
    vec3 b = abs(f - vec3(.13, .58, 0)) - vec3(.27, .04, .11); d = take(d, length(max(b, 0.)) + min(max(b.x, max(b.y, b.z)), 0.) - .012, PART);
    vec2 v = spin(fan) * f.xz; vec3 blade = abs(vec3(abs(v.x) - .34, f.y - 1.13, v.y)) - vec3(.27, .30, .006);
    d = take(d, length(max(blade, 0.)) + min(max(blade.x, max(blade.y, blade.z)), 0.) - .006, BLUED);
    d = take(d, solid(vec2(fr - .075, abs(f.y - 1.10) - .29)) - .01, IRON);
    return d;
  }
  float bearing(vec3 p) { p.x -= .4; float d = 9.; vec2 g = vec2(p.y + .62, p.z); d = take(d, solid(vec2(solid(abs(g) - vec2(.70, .28)) - .24, abs(p.x - 4.8) - .06)) - .012, PART); return take(d, solid(vec2(length(p.yz) - .17, abs(p.x - 4.75) - .30)) - .012, IRON); }
  float screws(vec3 p) { float i = clamp(floor((p.x + 2.5) / 1.5 + .5), 0., 4.); p.x -= i * 1.5 - 2.5; p.z -= 3.70; p.xz = spin(.7 + i * 1.9) * p.xz; float head = solid(vec2(length(p.xz) - .165, abs(p.y - .11) - .05)) - .018; return take(9., max(head, -max(abs(p.x) - .022, .11 - p.y)), BLUED); }
  #define WALK(NAME, LO, HI) { float a, b; if (box(o, inv, LO, HI, a, b) && a < T) { float t = max(a, 0.) + 1e-3; b = min(b, T); for (int i = 0; i < 56 && t < b; i++) { vec3 p = o + d * t; float e = NAME(p); if (e < .0012) { const vec2 k = vec2(1, -1) * .0016; int id = part_; vec3 n = normalize(k.xyy * NAME(p + k.xyy) + k.yyx * NAME(p + k.yyx) + k.yxy * NAME(p + k.yxy) + k.xxx * NAME(p + k.xxx)); met(t, n, id, p.xz); break; } t += e; } } }

  void meet(vec3 o, vec3 d, bool quick) {
    vec3 inv = 1. / d; float a, b;
    // the cylinder turns, so the ray is turned back
    float A = dot(d.yz, d.yz), B = dot(o.yz, d.yz), C = dot(o.yz, o.yz), R = 1. + ${PIN} + .004, h = B * B - A * (C - R * R);
    if (h > 0.) {
      float s = sqrt(h), t1 = (-B + s) / A;
      if (t1 > 0. && abs(o.x + d.x * (-B / A)) < 9.) {
        mat2 m = spin(speed * now_); vec3 oo = vec3(o.x, m * o.yz), dd = vec3(d.x, m * d.yz);
        vec2 reach = o.x + d.x * vec2(max((-B - s) / A, 0.), t1); reach = vec2(min(reach.x, reach.y), max(reach.x, reach.y)) + vec2(-.10, .10);
        for (int i = 0; i < ${JOBS.length}; i++) { vec4 q = pins[i]; if (q.z <= 0. || q.x < reach.x || q.x > reach.y) continue; vec3 n = vec3(q.w, sin(q.y), cos(q.y)); capsule(oo, dd, vec3(q.x, n.yz * .97), vec3(q.x, 0, 0) + n * (1. + q.z - .026), .026, PINS, vec2(0)); }
        if (ID == PINS) { N.yz = N.yz * m; vec3 p = o + d * T; AT = vec2(length(p.yz) - 1., 0); }
        h = B * B - A * (C - 1.);
        if (h > 0.) { float t = (-B - sqrt(h)) / A, x = o.x + d.x * t; if (abs(x) < ${LONG}) { vec2 q = (m * (o.yz + d.yz * t)); met(t, vec3(0, o.yz + d.yz * t), BRASS, vec2(x, turn - atan(q.x, q.y))); } }
        float t = (sign(-d.x) * ${LONG} - o.x) * inv.x; vec2 q = o.yz + d.yz * t; if (dot(q, q) < 1.) met(t, vec3(-sign(d.x), 0, 0), PART, q);
      }
    }
    if (any_ && ID != 0) return;
    // the comb
    if (box(o, inv, vec3(-3.1, -.32, TIP - .01), vec3(4.05, .22, BACK), a, b) && a < T) for (int i = 0; i < ${TEETH.length}; i++) {
      vec4 q = teeth[i]; float lift = max(q.z + rate[i] * now_, 0.) + q.w * shake, s = lift / (q.y - TIP);
      // A lifted tooth is a leaning box: it is stood up straight and the ray leans instead.
      vec3 oo = o - vec3(q.x, s * (q.y - o.z), 0), dd = d + vec3(0, s * d.z, 0), ii = 1. / dd, lo = vec3(-HALF, 0, TIP), hi = vec3(HALF, THICK, q.y);
      if (box(oo, ii, lo, hi, a, b)) {
        vec3 n = face(oo, dd, a, lo, hi); float pa = -1e9, pb = 1e9;
        // its two front corners are filed off
        for (int k = 0; k < 2; k++) { vec3 m = vec3(k == 0 ? .8 : -.8, 0, -.6); float den = dot(m, dd), t = (.8 * .062 - .6 * TIP - dot(m, oo)) / den; if (den < 0.) { if (t > a) { a = t; n = m; } } else b = min(b, t); }
        if (a < b) { vec3 p = oo + dd * a; if (n.y > .5) n = normalize(vec3(smoothstep(HALF - .016, HALF, abs(p.x)) * sign(p.x) * .9, 1, s)); met(a, n, STEEL, vec2(p.x + q.x, p.z)); }
      }
      lo = vec3(-${(PITCH / 2).toFixed(3)}, 0, q.y); hi = vec3(${(PITCH / 2).toFixed(3)}, THICK, BACK); if (i == 0) lo.x -= .16; if (i == ${TEETH.length - 1}) hi.x += .16; oo = o - vec3(q.x, 0, 0);
      if (box(oo, inv, lo, hi, a, b) && a > 0.) { vec3 p = oo + d * a, n = face(oo, d, a, lo, hi); met(a, n, STEEL, vec2(p.x + q.x, p.z)); }
      // lead under the long ones
      if (i < 6) { float big = 1. - float(i) * .12; oo = o - vec3(q.x, s * (q.y - o.z), 0); lo = vec3(-HALF + .01, -.24 * big, TIP + .16); hi = vec3(HALF - .01, 0, TIP + .16 + .42 * big); if (box(oo, ii, lo, hi, a, b)) met(a, face(oo, dd, a, lo, hi), LEAD, vec2(0)); }
    }
    if (any_ && ID != 0) return;
    // what carries it, and the bed
    vec3 lo = vec3(-3.0, BED, 3.32), hi = vec3(3.95, 0, BACK - .03); if (box(o, inv, lo, hi, a, b)) { vec3 p = o + d * a, n = face(o, d, a, lo, hi); vec3 e = smoothstep((hi - lo) * .5 - .035, (hi - lo) * .5, abs(p - (lo + hi) * .5)) * sign(p - (lo + hi) * .5); met(a, normalize(n * .7 + e), ENAMEL, n.z > .5 ? vec2(p.x, 90. - p.y) : p.xz); }
    lo = vec3(-6.7, BED - .5, -2.3); hi = vec3(6.3, BED, 4.75); if (box(o, inv, lo, hi, a, b)) { vec3 p = o + d * a, n = face(o, d, a, lo, hi), e = smoothstep((hi - lo) * .5 - .09, (hi - lo) * .5, abs(p - (lo + hi) * .5)) * sign(p - (lo + hi) * .5); met(a, normalize(n * .6 + e), ENAMEL, p.xz); }
    if (any_ && ID != 0) return;
    if (wheels > (quick ? 1 : 0)) WALK(governor, vec3(-6.4, BED, -1.2), vec3(-4.92, 1.75, 2.7))
    if (wheels == 2) WALK(bearing, vec3(4.92, BED, -.6), vec3(5.6, .4, .6))
    if (!quick) WALK(screws, vec3(-2.8, .06, 3.5), vec3(4.0, .2, 3.9))
    met((FLOOR - o.y) * inv.y, vec3(0, 1, 0), GROUND, (o + d * ((FLOOR - o.y) * inv.y)).xz);
  }
#else
  uniform vec2 ups[${JOBS.length}];                               // which way each pin stands on the sheet
  // One blade of the tweezers: a rounded cone (after Inigo Quilez).
  void cone(vec3 o, vec3 d, vec3 a, vec3 b, float ra, float rb) {
    vec3 ba = b - a, oa = o - a; float rr = ra - rb, m0 = dot(ba, ba), m1 = dot(ba, oa), m2 = dot(ba, d), m3 = dot(d, oa), m5 = dot(oa, oa), d2 = m0 - rr * rr, k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * ra, k0 = d2 * m5 - m1 * m1 + m1 * rr * ra * 2. - m0 * ra * ra, h = k1 * k1 - k0 * k2; if (h < 0.) return;
    float t = (-sqrt(h) - k1) / k2, y = m1 - ra * rr + t * m2; if (y > 0. && y < d2) { met(t, normalize(d2 * (oa + t * d) - ba * y), IRON, vec2(0)); return; }
    h = m3 * m3 - m5 + ra * ra; if (h > 0.) { t = -m3 - sqrt(h); met(t, (oa + t * d) / ra, IRON, vec2(0)); }
  }
  // The sheet: a cylinder of any roundness, down to none, that touches the plane y = 1 at its middle.
  void leaf(vec3 o, vec3 d, float down, int id) {
    float y = o.y - 1. + down, A = .5 * curve * dot(d.yz, d.yz), B = d.y + curve * (y * d.y + o.z * d.z), C = y + .5 * curve * (y * y + o.z * o.z), h = B * B - 4. * A * C; if (h < 0.) return;
    float q = -.5 * (B + (B < 0. ? -1. : 1.) * sqrt(h));
    for (int k = 0; k < 2; k++) { float t = k == 0 ? C / q : q / A; if (!(t > 1e-4 && t < T)) continue; vec3 p = o + d * t; if (abs(p.x) > ${LONG}) continue; float yy = p.y - 1. + down, u = curve * p.z, w = 1. + curve * yy, s = curve < 1e-3 ? p.z : atan(u, w) / curve; if (abs(s) > PI) continue; vec3 n = normalize(vec3(0, w, u)); met(t, dot(n, d) > 0. ? -n : n, dot(n, d) > 0. ? PART : id, vec2(p.x, s + PI)); }
  }
  void meet(vec3 o, vec3 d, bool quick) {
    leaf(o, d, 0., BRASS); 
    for (int i = 0; i < ${JOBS.length}; i++) { vec4 q = pins[i]; if (q.w <= 0.) continue; vec3 v = q.xyz - o; float along = dot(v, d); if (dot(v, v) - along * along > .012) continue; vec3 n = vec3(0, ups[i]); capsule(o, d, q.xyz - n * .03, q.xyz + n * (q.w - .022), .022, PINS, vec2(q.w, 0)); }
    if (tool.w > 0.) for (int k = 0; k < 2; k++) { float s = k == 0 ? -1. : 1.; vec3 a = vec3(tool.x + s * (.034 + .10 * (tool.w - .01)), tool.z, tool.y); cone(o, d, a, a + vec3(s * .39, 2.16, 2.16), .012, .097); }
    met((-1.6 - o.y) / d.y, vec3(0, 1, 0), ENAMEL, (o + d * ((-1.6 - o.y) / d.y)).xz);
  }
#endif

  // ------------------------------------------------ the room: one tall window with six panes, a white ceiling, and a dark side to give the metal an edge
  vec3 room(vec3 d) {
    vec3 c = mix(vec3(.46, .45, .43), vec3(.66, .69, .72) * ceiling, smoothstep(-.1, .9, d.y)); c *= .80 + .20 * cos(d.y * 11. + d.x * 2.); c = mix(c, vec3(.045, .05, .06), smoothstep(.15, .75, d.z) * smoothstep(1., .35, d.y) * .92); c = mix(c, vec3(.10, .11, .12), smoothstep(-.30, -.62, d.x) * .75 * smoothstep(.9, .5, d.y));
    float z = dot(d, winZ); if (z > .05) { vec2 q = vec2(dot(d, winX), dot(d, winY)) / z, a = abs(q); if (a.x < .80 && a.y < .52) { float bar = min(min(abs(a.x - .28) , abs(q.y - .10)), min(.80 - a.x, .52 - a.y)); c = mix(vec3(.30, .30, .30), mix(vec3(4.4, 5.0, 5.7), vec3(6.2, 6.2, 6.0), q.y + .5), smoothstep(.022, .034, bar)); } }
    return c;
  }
  vec3 toWindow() { return normalize(winZ + winX * (chance() - .5) * 1.5 + winY * (chance() - .5) * .95); }
  vec3 anyway(vec3 n) { float a = chance() * TAU, z = chance() * 2. - 1.; return normalize(n * 1.001 + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z)); }
  bool dark(vec3 p, vec3 d, float far) { T = far; ID = 0; any_ = true; meet(p, d, true); any_ = false; return ID != 0; }

  // Light on what is not a mirror: the window, and whatever comes from the room into the hollows.
  vec3 falls(vec3 p, vec3 n) {
    vec3 l = toWindow(), c = vec3(0); float k = dot(l, n); if (k > 0. && !dark(p + n * .003, l, 30.)) c += vec3(1.95, 2.05, 2.15) * k;
    vec3 s = anyway(n); if (!dark(p + n * .003, s, 6.)) c += mix(vec3(.42), vec3(.62, .65, .68), s.y * .5 + .5) + .55 * max(s.z, 0.); else c += ID == ENAMEL ? vec3(.02, .16, .16) : ID == GROUND ? vec3(.03, .24, .22) : vec3(.14, .11, .06); return c;
  }

  const vec3 TURQUOISE = vec3(.012, .43, .41), WALLS = vec3(.05, .60, .57);
  vec3 look(vec3 o, vec3 d) {
    vec3 got = vec3(0), left = vec3(1);
    for (int depth = 0; depth < 4; depth++) {
      T = 1e3; ID = 0; meet(o, d, depth > 0);
      if (ID == 0) { got += left * (depth == 0 ? WALLS : room(d)); break; }
      vec3 p = o + d * T, n = normalize(N); int id = ID; vec2 at = AT; float t = T; if (dot(n, d) > 0. && id != BRASS) n = -n;
      float c1 = chance() + chance() - 1., c2 = chance() + chance() - 1., c3 = chance() + chance() - 1.;
      if (id == GROUND || id == ENAMEL || id == LEAD) {
        vec3 base = id == GROUND ? vec3(.05, .56, .53) : id == LEAD ? vec3(.20, .21, .23) : ${unrolled ? "vec3(.03, .60, .57)" : "TURQUOISE"};
        if (id == GROUND) { float far = smoothstep(6., 26., length(at - vec2(0, 1))); if (depth == 0) { got += left * (far > .995 ? WALLS : mix(falls(p, n) * base * .55, WALLS, far)); } else got += left * mix(vec3(.03, .42, .40), room(vec3(d.x, .02, d.z)), smoothstep(5., 11., length(at - vec2(0, 1)))); break; }
        // baked enamel: colour under a clear, very slightly rippled skin
        if (id == ENAMEL) { n = normalize(n + .003 * (vec3(noise(at * 2.6), 0, noise(at * 2.6 + 7.)) - .5) + .003 * vec3(c1, 0, c2)); float f = .045 + .955 * pow(1. - max(dot(-d, n), 0.), 5.); if (chance() < .5 && depth < 3) { left *= f * 2.; o = p + n * .003; d = reflect(d, n); continue; } if (at.y > 80.) base = mix(base, vec3(.80, .80, .76), textureLod(letters, vec2((at.x - ${PLATE.x0}) / ${(PLATE.x1 - PLATE.x0).toFixed(2)}, (at.y - 87.) / 4.5), log2(max(t * half_ / ${H / 2}. * ${PLATE.dpi}., 1.))).r); got += left * 2. * falls(p, n) * base * .5 * (1. - f); break; }
        got += left * falls(p, n) * base * .5; break;
      }
      vec3 tint = vec3(.56, .57, .58); float dull = .12, ink = 0.; vec3 wide = vec3(.02);
      if (id == BRASS) {
        vec2 uv = vec2((at.x + ${LONG}) / ${(2 * LONG).toFixed(1)}, at.y / TAU); float lod = log2(max(t * half_ / ${H / 2}. * ${DPI}., 1.)) - .7;
#ifdef UNROLLED
        ink = textureLod(sheet, uv, lod).r; vec2 px = vec2(1. / ${(2 * LONG).toFixed(1)}, 1. / TAU) * .006; vec2 g = vec2(textureLod(sheet, uv + vec2(px.x, 0), lod).r, textureLod(sheet, uv + vec2(0, px.y), lod).r) - ink;
        if (abs(at.y - typed.z) < .1 && at.x > typed.x - .02 && at.x < typed.y + .02) { if (at.x > typed.w) ink = 0., g = vec2(0); if (abs(at.x - typed.w - .03) < .011 && abs(at.y - typed.z) < .085 && typed.w > -9. && typed.w < typed.y + 1.) ink = 1.; }
#else
        ink = textureLod(sheet, uv, lod).r; vec2 px = vec2(1. / ${(2 * LONG).toFixed(1)}, 1. / TAU) * .006; vec2 g = vec2(textureLod(sheet, uv + vec2(px.x, 0), lod).r, textureLod(sheet, uv + vec2(0, px.y), lod).r) - ink;
        if (typed.w < -8. && abs(at.y - typed.z) < .1 && at.x > typed.x - .02 && at.x < typed.y + .02) ink = 0., g = vec2(0);
#endif
        // Turned on a lathe: fine marks run round it, so light is drawn out along it.
        float fade = clamp(1.6 - t * half_ * .35, .25, 1.), marks = (noise(vec2(at.x * 420., at.y * 1.7)) - .5) + .6 * (noise(vec2(at.x * 140., at.y * .8 + 9.)) - .5), hand = noise(at * vec2(1.3, 2.1) + 3.) * .6 + noise(at * 5.3) * .4;
        vec3 along = vec3(1, 0, 0), round_ = cross(n, along);
        n = normalize(n + along * (marks * .13 * fade + c1 * (.030 + .03 * hand)) + round_ * c2 * (.012 + .022 * hand * hand) + along * g.x * .5 - round_ * g.y * .5);
        tint = mix(vec3(1., .635, .21), vec3(.93, .50, .13), hand * .75) * (1. + .30 * (noise(vec2(at.x * 58., at.y * .5)) - .5) + .34 * marks * fade); dull = .30; wide = tint;
        vec2 cell = floor(at * 26.), in_ = fract(at * 26.) - .5 - .6 * (vec2(hash(cell), hash(cell + 5.)) - .5); if (hash(cell + 9.) > .955) { float speck = smoothstep(.085, .05, length(in_ * vec2(1, 1. + hash(cell + 2.)))) * .7 * (1. - ink); got += left * speck * vec3(.62, .60, .55) * .8; left *= 1. - speck; }
      } else if (id == STEEL) {
        vec2 uv = (at - vec2(${PLATE.x0}, ${PLATE.z1} - 3.)) / vec2(${(PLATE.x1 - PLATE.x0).toFixed(2)}, 4.5); if (n.y > .5) ink = textureLod(letters, vec2(uv.x, uv.y), log2(max(t * half_ / ${H / 2}. * ${PLATE.dpi}., 1.))).r;
        float marks = noise(vec2(at.x * 260., at.y * 5.)) - .5 + .7 * (noise(vec2(at.x * 90., at.y * 2.)) - .5); if (n.y > .5) n = normalize(n + vec3(marks * .10 + c1 * .045, 0, c2 * .022)); else n = normalize(n + .06 * vec3(c1, c2, c3));
        tint = vec3(.60, .61, .62) * (.92 + .1 * noise(at * 3.)); dull = .22; wide = tint;
      } else if (id == PINS) { tint = mix(vec3(.42, .42, .43), vec3(.88, .88, .87), smoothstep(${PIN} - .034, ${PIN} - .01, at.x)); n = normalize(n + .05 * vec3(c1, c2, c3)); dull = .25; wide = tint;
      } else if (id == PART) { float ring_ = abs(p.x + 5.6) < .2 ? length(p.yz - vec2(0, 1.32)) : length(p.yz), m = noise(vec2(ring_ * 130., 1.)) - .5; vec3 out_ = abs(n.x) > .8 ? normalize(vec3(0, p.yz - (abs(p.x + 5.6) < .2 ? vec2(0, 1.32) : vec2(0)))) : vec3(0); n = normalize(n + .02 * vec3(c1, c2, c3) + out_ * (m * .16 + c1 * .10)); tint = vec3(1., .635, .21); dull = .2; wide = tint;
      } else if (id == BLUED) { float f = pow(1. - max(dot(-d, n), 0.), 2.); tint = mix(vec3(.015, .10, .40), vec3(.10, .22, .60), f); n = normalize(n + .015 * vec3(c1, c2, c3)); dull = .1; wide = tint;
      } else { n = normalize(n + .03 * vec3(c1, c2, c3)); wide = tint; }
      if (ink > .02) { got += left * ink * vec3(.012, .011, .013) * 1.; left *= 1. - ink; }
      // Metal is a mirror, but its scratches also catch the window from the side: that part carries the small shadows.
      if (depth < 1) got += left * dull * wide * falls(p, n) * .62; else got += left * dull * wide * .5;
      float f = pow(1. - max(dot(-d, n), 0.), 5.); left *= (1. - dull) * mix(tint, vec3(1), f); d = reflect(d, n); vec3 g0 = normalize(N); o = p + n * .003; if (depth == 3) got += left * room(d);
    }
    return min(got, vec3(9.));
  }

  void main() {
    // After sixteen looks one knows how much they disagree here, and more are sent only where that would show.
    if (first >= 16) { float most = 0.; for (int k = 0; k < 9; k++) { vec4 s = texelFetch(known, clamp(ivec2(gl_FragCoord.xy) + ivec2(k % 3, k / 3) - 1, ivec2(0), ivec2(size) - 1), 0); most += max(s.y / s.w - s.x * s.x / (s.w * s.w), 0.) / 9.; } if (float(first) >= most / (.026 * .026)) { sum_ = spread = vec4(0); return; } }   // (not discard: with it this card left odd blocks of colour)
    vec2 pix = gl_FragCoord.xy; vec3 all = vec3(0); vec2 two = vec2(0); uvec2 u = uvec2(pix); seed = u.x * 1973u + u.y * 9277u + uint(first) * 26699u + 7u; chance(); chance();
    uint s2 = u.x * 4637u + u.y * 7919u; vec4 off = vec4(hash(pix), hash(pix + 71.3), hash(pix + 13.7), hash(pix + 37.9));
    for (int i = first; i < first + EACH; i++) {
      vec4 e = fract(off + float(i) * vec4(.8566748838545029, .733891856627126, .6287067210378087, .5385972572236101));
      now_ = fract(hash(pix + 5.1) + float(i) * .618034); shake = sin(TAU * fract(hash(pix + 91.) + float(i) * .4142136));
      vec2 q = ((pix + e.xy) - .5 * size) / (.5 * size.y) * half_ + shift; float r = sqrt(e.z) * open_, a = e.w * TAU; vec2 l = r * vec2(cos(a), sin(a));
      vec3 spot = eye + (ahead + right * q.x + up * q.y) * focus, o = eye + right * l.x + up * l.y; o += drift[0] * now_; spot += drift[1] * now_; vec3 one = look(o, normalize(spot - o)); float k = dot(one, vec3(.2126, .7152, .0722)); k /= k + .5; two += vec2(k, k * k); all += one;
    }
    sum_ = vec4(all, float(EACH)); spread = vec4(two, 0, float(EACH));
  }`;
const EACH = 4;
function build(code, vs = `#version 300 es
  void main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }`) {
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, code.replaceAll("EACH", EACH)]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {};
  for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name, type } = gl.getActiveUniform(p, i), l = gl.getUniformLocation(p, name), n = { [gl.FLOAT]: "1f", [gl.FLOAT_VEC2]: "2f", [gl.FLOAT_VEC3]: "3f", [gl.FLOAT_VEC4]: "4f" }[type] ?? "1i"; at[name.replace("[0]", "")] = (v) => gl[`uniform${n}v`](l, [v].flat(2)); }
  return (set) => { gl.useProgram(p); for (const k in set) at[k]?.(set[k]); };
}
const texture = (unit, make) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); make(); return t; }, smooth = (min_) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min_); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); };
const drawn = (unit, c) => texture(unit, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); smooth(gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); if (fine) gl.texParameteri(gl.TEXTURE_2D, fine.TEXTURE_MAX_ANISOTROPY_EXT, 8); });
drawn(0, sheet); drawn(1, letters); sheet.width = letters.width = 1;
const board = (unit, w, h, mips) => { const f = gl.createFramebuffer(), t = texture(unit, () => { gl.texStorage2D(gl.TEXTURE_2D, mips ? 7 : 1, gl.RGBA16F, w, h); smooth(mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); }); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, w, h }; };
const pile = board(2, W, H), sides = [0, 1].map((k) => texture(5 + k, () => { gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, W, H); smooth(gl.LINEAR); })), copy = gl.createFramebuffer();   // how much the looks disagree, and a copy to read from
gl.bindFramebuffer(gl.FRAMEBUFFER, pile.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, sides[0], 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
gl.bindFramebuffer(gl.FRAMEBUFFER, copy); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sides[1], 0);
const glow = board(3, W / 4, H / 4, true), into = (b) => { gl.bindFramebuffer(gl.FRAMEBUFFER, b?.f ?? null); gl.viewport(0, 0, b?.w ?? W, b?.h ?? H); };
gl.bindVertexArray(gl.createVertexArray()); gl.disable(gl.DITHER);
const words = document.createElement("canvas"); words.width = 1920; words.height = 1080; const ink = words.getContext("2d"); texture(4, () => { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words); smooth(gl.LINEAR); });
const tracers = {}, tracer = (kind) => tracers[kind] ??= build(TRACE(kind === "sheet"));
const small = build(`${COMMON} uniform sampler2D from; out vec4 c; void main() { vec4 s = vec4(0); for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) s += texture(from, (gl_FragCoord.xy + vec2(x, y) * .5 - .25) / vec2(${W / 4}, ${H / 4})); c = vec4(max(s.rgb / s.a, 0.), 1); }`);
const develop = build(`${COMMON} uniform sampler2D from, glow, words; uniform float seed, light; out vec4 c;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec2 at = gl_FragCoord.xy / vec2(${W}, ${H}); vec4 s = texelFetch(from, ivec2(gl_FragCoord.xy), 0); vec3 v = s.rgb / s.a;
      vec3 g = textureLod(glow, at, 1.5).rgb * .4 + textureLod(glow, at, 3.).rgb * .35 + textureLod(glow, at, 4.6).rgb * .25; v = mix(v, g, vec3(.075, .06, .055));
      v *= light * (1. - .22 * dot(at - .5, at - .5) * 2.);
      v = v * (v * 1.12 + .035) / (v * (v * .98 + .62) + .13); v = clamp(v, 0., 1.);
      v = mix(vec3(dot(v, vec3(.2126, .7152, .0722))), v, 1.); v = pow(v, vec3(1. / 2.2)); v = .018 + .965 * v;
      vec4 w = texture(words, vec2(at.x, 1. - at.y)); v = v * (1. - w.a) + w.rgb;
      float n = noise(gl_FragCoord.xy * .62 + seed * 37.) + .6 * hash(gl_FragCoord.xy + seed * 91.) - .8, m = dot(v, vec3(.33)); v += n * .030 * (.35 + 2.2 * m * (1. - m)); c = vec4(v, 1);
    }`);

// ---------------------------------------------------------------- where the camera stands

const unit = (v) => { const l = hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((x, i) => x - b[i]), dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
// From, at, half the height of what is seen at one unit away, the lens, and the point that is sharp.
const view = (eye, at, half_, open_, sharp = at, shift = [0, 0]) => { const ahead = unit(minus(at, eye)), right = unit(cross(ahead, [0, 1, 0])); return { eye, ahead, right, up: cross(right, ahead), half_, open_, focus: dot(minus(sharp, eye), ahead), shift }; };
const CUT = [147, 231, 315, 678, 720].map((f) => f / 30);                               // the first three on the last quaver before a bar, the others in Sunday's rest
// No journey passes more than three teeth in a second: bright steel that goes by faster than that flickers.
function shot(t) {
  if (t < CUT[0] || t >= CUT[4]) { const u = t < CUT[0] ? t : 0, x = -2.05 + 1.65 * soft(u / 3.2); return view([x + .5, 2.35, 5.9], [x + .1, .69, .85], .25, .18, [x, .35, .94]); }
  if (t < CUT[1]) { const p = (t - CUT[0]) / 2.8; return view([4.5, .62, 2.3 - .1 * p], [.6, -.05, 1.0], .26, .05, [2.4 - 1.2 * p, .05, 1.05]); }
  if (t < CUT[2]) { const p = (t - CUT[1]) / 2.8; return view([mix(-6.4, -5.0, p), 4.5, 11.3], [-.75, .12, .9], mix(.30, .285, p), .08, [-1.5, .3, 1.6]); }
  if (t < SHEET) { const x = 1.8; return view([x + .4, 2.5, 5.6], [x, .66, .85], .19, .18, [x, .35, .94]); }
  if (t < AGAIN) { const p = soft((t - SHEET - .75) / 1.75), z = mix(0, (56.4 - 42) * STEP, p), x = mix(0, 2.0, p); return view([x, 1 + mix(9, 6.2, p), z + mix(.6, 2.2, p)], [x, 1, z], mix(.40, .165, p), .05, [x, 1, z]); }
  if (t < CUT[3]) { const p = soft((t - AGAIN - 1.1) / 2.6), x = mix(1.8, -.35, p); return view([x + .4, 2.5, 5.6], [x, mix(.64, .69, p), .85], mix(.19, .26, p), .18, [x, .35, .94]); }
  return view([-8.3, 2.0, 5.0], [-5.0, .62, 1.6], .27, .05, [-5.65, 1.1, 1.98]);
}

const around = (d) => ((d + WEEK / 2) % WEEK + WEEK) % WEEK - WEEK / 2;
function render(t, LOOKS = 48) {
  const c = clock(t), v = (clock(t + 1 / 60) - c) * STEP, flat = t >= SHEET && t < AGAIN, has = t >= AGAIN, k = shot(t), k2 = shot(t + 1 / 60), aim = (k) => k.eye.map((e, i) => e + k.ahead[i] * k.focus), z = unit(flat ? [-.80, .55, -.30] : [-.42, .74, -.52]), x = unit(cross([0, 0, -1], z).map((q, i) => i === 1 ? 0 : q)), winX = unit(cross(z, [0, 0, 1])), winY = cross(winX, z);
  const lift = TEETH.map((_, i) => { let up = 0, rate = 0, amp = 0; JOBS.forEach((j, n) => { if (j.k !== i || n === NEW && !has) return; const d = around(c - j.h), a = OFF + d * STEP; if (d < 0 && a > 0) { up = (1 + PIN) * sin(a); rate = v; } else if (d >= 0) amp = max(amp, .05 * exp(-d * HOUR / .30)); }); return { up, rate, amp }; });
  const set = { sheet: 0, letters: 1, known: 6, size: [W, H], winX, winY, winZ: z, whirl: 0, drift: [minus(k2.eye, k.eye), minus(aim(k2), aim(k))], ceiling: flat ? .58 : 1, ...k, speed: v, turn: 0, fan: 0, curve: 1, tool: [0, 0, 0, 0], wheels: t >= CUT[1] && t < CUT[2] || t >= CUT[3] && t < CUT[4] ? 2 : t >= CUT[2] && t < CUT[3] ? 0 : 1, typed: [...JOBS[NEW].box, (JOBS[NEW].h + LEAD) * STEP, has ? 9 : -9],
    teeth: TEETH.map((q, i) => [q.x, TIP + q.long, lift[i].up, lift[i].amp]).flat(), rate: lift.map((l) => l.rate) };
  const lean = (i) => .06 * sin(i * 12.9);
  if (!flat) Object.assign(set, { turn: OFF + (c + LEAD) * STEP, fan: around(c) / WEEK * 252 * TAU, whirl: .85 * PI * v * HOUR * 60 / STEP, pins: JOBS.map((j, i) => [j.x, OFF + (c - j.h) * STEP, i === NEW && !has ? 0 : PIN, lean(i)]).flat() });
  else {
    const u = t - SHEET, j = JOBS[NEW], curve = 1 - slow(u / 1.15), z = (j.h + LEAD) * STEP - PI, down = slow((t - SET + .75) / .6), press = t < SET - .15 ? .045 : .045 * (1 - soft((t - SET + .15) / .15) ** 3), high = 3.2 * (1 - down) + press, gone = t > SET + .22 ? 3.4 * slow((t - SET - .22) / .55) : 0;
    Object.assign(set, { curve, typed: [...j.box, (j.h + LEAD) * STEP, u < TYPE - SHEET - .25 ? -9 : t > SET + .5 ? 9 : typedTo(t)], tool: [j.x + .5 * gone, z + .55 * high + .8 * gone, 1.045 + high + gone, t > SET - 1.2 && gone < 3.3 ? .01 + .5 * soft((t - SET - .04) / .2) : 0],
      ...((all) => ({ pins: all.flatMap((q) => q.pin), ups: all.flatMap((q) => q.up) }))(JOBS.map((j, i) => {
        const s = (j.h + LEAD) * STEP - PI, a = s * curve, over = i === NEW && t < SET ? high : 0, bent = curve > 1e-3;
        return { pin: [j.x, 1 - (bent ? (1 - cos(a)) / curve : 0) + over, (bent ? sin(a) / curve : s) + .55 * over, i === NEW && t < SET - .76 ? 0 : PIN], up: [cos(a), sin(a)] };
      })) });
  }
  const go = tracer(flat ? "sheet" : "box"); into(pile); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); go(set);
  for (let i = 0; i < LOOKS; i += EACH) {
    if (i === 16) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, pile.f); gl.readBuffer(gl.COLOR_ATTACHMENT1); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, copy); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, pile.f); }
    go({ first: i }); gl.enable(gl.SCISSOR_TEST); for (let s = 0; s < 6; s++) { gl.scissor(0, s * H / 6, W, H / 6); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.flush(); } gl.finish(); gl.disable(gl.SCISSOR_TEST); }
   gl.disable(gl.BLEND); into(glow); small({ from: 2 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE3); gl.generateMipmap(gl.TEXTURE_2D);
}

// The words: from, till, where, how large, in which colour.
const DARK = "#062a2b", SAYS = [
  [-1, CUT[0], 90, 128, [["Rote runs your routine jobs, week after week.", 72]], DARK],
  [CUT[0] + .4, CUT[1], 90, 930, [["Every pin is a job.", 72]], DARK],
  [CUT[1] + .3, CUT[2], 90, 160, [["One turn is a week.", 72]], DARK],
  [12.9, SHEET + .6, 90, 128, [["Something is missing.", 72]], DARK],
  [AGAIN + 1.05, 20.6, 90, 128, [["Better.", 72]], DARK],
  [CUT[3], CUT[4], 90, 160, [["On Sunday it rests.", 72]], DARK],
  [CUT[4], 99, 90, 128, [["Monday, by itself.", 72]], DARK],
];
function say(t) {
  ink.clearRect(0, 0, 1920, 1080); const on = SAYS.filter(([a, b]) => t >= a && t < b);
  if (on.length) stage.says(on.flatMap((s) => s[4].map((r) => r[0])).join(" "), () => { for (const [, , x, y, rows, colour] of on) { let at = y; for (const [text, size] of rows) { ink.font = `${size}px ${FACE}`; ink.fillStyle = colour; if (at > y) at += size * .35; ink.fillText(text, x, at); at += size * .85; } } });
}

stage.draw((t) => {
  render(t); say(t);
  gl.activeTexture(gl.TEXTURE4); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, words); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  into(null); develop({ from: 2, glow: 3, words: 4, seed: floor(t * stage.fps + .01) % 97 + 1, light: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish();
  if (gl.isContextLost()) throw new Error("the graphics card has gone");
  const one = new Uint8Array(4); gl.readPixels(W / 2, H / 2, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); if (one[0] + one[1] + one[2] < 6) throw new Error("a black frame");
});
