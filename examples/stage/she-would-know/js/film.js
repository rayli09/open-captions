// ---------------------------------------------------------------- the play

// `you` speak in shadow, the `lamp` speaks in light. `at` is when the line begins, `rest` a word
// that waits, and how long.
const PLAY = [
  { who: "you", at: 5.0, rows: ["Write to my sister", "for me."] },
  { who: "lamp", at: 7.9, rows: ["What should", "it say?"] },
  { who: "you", at: 10.4, rows: ["I don’t know.", "It’s been six years."], rest: [3, .7] },
  { who: "lamp", at: 14.4, rows: ["What do", "you miss?"] },
  { who: "you", at: 17.0, rows: ["Her terrible", "singing."], wait: .8 },
  { who: "lamp", at: 20.2, rows: ["Start there."] },
  { who: "you", at: 22.4, rows: ["You write it."] },
  { who: "lamp", at: 24.6, rows: ["I could.", "She would know."], rest: [2, 1.3] },
];
const LETTER = ["Nell,", "nobody sings", "as badly as you.", "I miss it."];
const HUSH = 29.4, WRITE = 31.6, WRITTEN = 40.2, TAKEN = 41.3, MORNING = 42.4, OUT = 45.2;
const LAMP_ON = .9, TITLE = [1.5, 4.3];
const FONT = "Charter";

// ---------------------------------------------------------------- the stage, in metres; the table top is at nought

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * p) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), out = (p) => 1 - (1 - p) ** 3;
const SHEET = [.02, .66], LAMP = .74, REACH = 1.6;       // the paper's middle, the lamp's height, how much table the words cover
// Each shot: from, the eye and what it looks at, at its start and at its end, and how wide it sees.
const SHOTS = [
  { from: 0, eye: [[5.6, .42, .1], [5.15, .4, .1]], to: [[0, .12, .02], [0, .12, .02]], wide: 34 },
  ...PLAY.map((line, n) => {
    const side = line.who === "you" ? -1 : 1, near = n * .035;
    return { from: line.at - .3, eye: [[.13 * side, 1.04 - near, (1.66 - near) * side], [.1 * side, 1.02 - near, (1.6 - near) * side]], to: [[0, .1 - near, 0], [0, .1 - near, 0]], wide: 42, line };
  }),
  { from: HUSH, eye: [[3.5, .5, .5], [3.35, .5, .5]], to: [[0, .2, .22], [0, .2, .24]], wide: 34 },
  { from: WRITE - .5, eye: [[.03, .62, .82], [.03, .585, .79]], to: [[.02, 0, .615], [.02, 0, .62]], wide: 30 },
  { from: MORNING, eye: [[5.15, .4, .1], [5.15, .4, .1]], to: [[0, .12, .02], [0, .12, .02]], wide: 34 },
];

// ---------------------------------------------------------------- what is said

const SIZE = 2048, said = new OffscreenCanvas(SIZE, SIZE), ink = said.getContext("2d");
for (const line of PLAY) {
  let n = 0, at = line.at + (line.wait ?? 0); line.words = [];
  line.rows.forEach((row, r) => row.split(" ").forEach((text, i) => {
    if (line.rest && n === line.rest[0]) at += line.rest[1];
    line.words.push({ text, row: r, first: i === 0, at: Math.round(at * stage.fps) / stage.fps }); at += .13 + text.length * .035; n++;
  }));
}
function speak(line, t) {
  ink.setTransform(1, 0, 0, 1, 0, 0); ink.globalCompositeOperation = "source-over"; ink.filter = "none"; ink.fillStyle = "#000"; ink.fillRect(0, 0, SIZE, SIZE);
  if (!line) return;
  // Each voice faces the other, so its words are the right way up from the far side.
  ink.translate(SIZE / 2, SIZE / 2); if (line.who === "you") ink.rotate(Math.PI); ink.scale(1, 1.5);
  let size = 210; ink.font = `700 ${size}px ${FONT}`; const widest = Math.max(...line.rows.map((r) => ink.measureText(r).width)); size = Math.min(300, size * 1640 / widest);
  ink.font = `700 ${size}px ${FONT}`; ink.fillStyle = line.who === "you" ? "#f00" : "#0f0"; ink.globalCompositeOperation = "lighter"; ink.textBaseline = "alphabetic";
  const lead = size * 1.02, top = -((line.rows.length - 1) * lead) / 2 + size * .3 + 20; let x = 0;
  for (const w of line.words) {
    if (w.first) x = -ink.measureText(line.rows[w.row]).width / 2;
    const p = ramp(t, w.at, w.at + .4); 
    if (p > 0) { ink.globalAlpha = soft(clamp(p * 1.6)); const far = (1 - out(p)) * 46; ink.filter = far > .4 ? `blur(${far}px)` : "none"; stage.says(w.text, () => ink.fillText(w.text, x, top + w.row * lead)); }
    x += ink.measureText(w.text + " ").width;
  }
  ink.globalAlpha = 1; ink.filter = "none";
}

// ---------------------------------------------------------------- what is written: one stroke a letter, x-height 10

const HAND = {
  N: [19, "M1 0C1.5 -7 2 -14 2.4 -20C6 -13 10 -6 14 0C14.3 -7 14.6 -14 15.4 -21"], I: [9.5, "M4.4 -20.5C4.2 -14 3.7 -7 3.5 0M.8 -20C3.5 -20.6 6 -20.9 8.4 -20.8M.2 .1C2.4 -.2 5 -.3 7.2 0"],
  a: [11, "M8 -7.8C5 -11 0 -8 .5 -3.5C1 .8 6 .8 8 -4.5M8.5 -9.3C8.2 -6 8 -3 8.6 -1.3C9.2 .3 10.5 0 11.5 -1.5"], b: [11, "M1.5 -22C1 -14 .5 -6 1 0M1 -4C2 -9 7 -11 8.7 -7C10 -3 7 .8 3.5 .3C2 0 1.2 -1 1 -2"],
  d: [11.6, "M8 -8C5 -11 0 -8 .5 -3.5C1 .8 6 .8 8 -4M9.3 -22C8.6 -14 8 -6 8.6 -2C9 0 10.5 .3 12 -1.5"], e: [8.6, "M.8 -4.8C4 -4.6 7.8 -6 7.2 -8.3C6.6 -10.6 .8 -10 .5 -4.6C.3 .6 5.5 1 8.6 -2"],
  g: [10.6, "M8 -8C5 -11 0 -8.5 .5 -4C1 -.3 6 -.2 8 -5M8.7 -9.3C8.6 -3 8.5 4 6 8C4 11 .3 10 1 7.3C1.8 5 7 3 11 -.8"], i: [4.6, "M1 -9C1 -6 .8 -3 1.2 -1.3C1.6 .2 3 .1 4.4 -1.4M1.9 -14.4L2.3 -13.8"],
  l: [4.7, "M1.8 -22C1.2 -14 .6 -6 1 -2C1.3 .3 2.8 .3 4.4 -1.2"], m: [17, "M0 -9C1 -6 1 -3 1 0C1 -5 3.5 -10 6 -9.5C8 -9 7.6 -4 7.6 0C7.8 -5 10 -10 12.8 -9.5C15 -9 14.4 -4 14.7 -1.5C15 0 16.2 0 17.2 -1.5"],
  n: [11.8, "M0 -9C1 -6 1 -3 1 0C1 -5 4 -10 7 -9.5C9.5 -9 9 -4 9.3 -1.5C9.5 0 11 0 12 -1.5"], o: [10.4, "M7 -9.5C2 -10 0 -6 .5 -3C1 .5 6 1 8 -2.5C10 -6 8.5 -10 5.5 -9.3"],
  s: [8.6, "M6.5 -8.6C4.5 -10.5 1 -9.5 1.3 -7.3C1.6 -5.2 6.6 -5 6.6 -2.4C6.6 .3 2 .9 0 -1"], t: [7, "M3 -17C2.6 -11 2 -5 2.6 -1.8C3 .3 5 .2 6.4 -1.2M-1 -10.6C2 -11 4 -11.2 6.6 -11.6"],
  u: [11.2, "M0 -9.3C0 -5 0 -.3 3.7 -.2C7 -.2 8.3 -5 8.6 -9.4C8.4 -6 8.2 -3 8.8 -1.3C9.3 .2 10.6 0 11.6 -1.5"], y: [11, "M0 -9.3C.5 -5 1 -1 4 -1C7 -1 8.5 -5 9 -9.5C9 -3 8.5 4 6 8C4 11 0 10 1 7C2 4.5 7 2.5 11.5 -1.5"],
  ",": [5, "M1.8 -1C2.2 0 1.8 2.5 .2 4.4"], ".": [4, "M1.4 -.7L1.9 -.2"],
};
const PW = 1050, PH = 1485, page = new OffscreenCanvas(PW, PH), pen = page.getContext("2d"), path = document.createElementNS("http://www.w3.org/2000/svg", "path");
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const TRACE = []; {      // every point the nib passes, with its time
  let clock = 0;
  LETTER.forEach((row, r) => {
    const scale = 5.25; let x = 112 + (r === 0 ? 0 : 16 * rnd()), y = 330 + r * 212;
    clock += r ? .42 : 0;
    [...row].forEach((c) => {
      if (c === " ") { x += 8.5 * scale; clock += .1; return; }
      const [wide, d] = HAND[c], k = scale * (1 + (rnd() - .5) * .1), lift = (rnd() - .5) * 7, lean = .16 + (rnd() - .5) * .07, climb = -.018;
      for (const stroke of d.split(/(?=M)/)) {
        path.setAttribute("d", stroke); const long = path.getTotalLength(), n = Math.max(2, Math.ceil(long / .7)); clock += .035;
        for (let i = 0; i <= n; i++) { const q = path.getPointAtLength(long * i / n), px = x + (q.x - q.y * lean) * k; TRACE.push({ x: px, y: y + lift + q.y * k + (px - 112) * climb, at: clock, first: !i, p: i / n }); clock += long / n * .0062 + .001; }
      }
      x += wide * scale * (1 + (rnd() - .5) * .08);
    });
  });
  const stretch = (WRITTEN - WRITE) / clock; for (const q of TRACE) q.at = WRITE + q.at * stretch;
}
function nib(t) {
  if (t < TRACE[0].at) { const p = soft(ramp(t, WRITE - .5, TRACE[0].at)); return [TRACE[0].x + (1 - p) * 900, TRACE[0].y + (1 - p) * 1250]; }
  let i = TRACE.findIndex((q) => q.at > t); const last = TRACE[TRACE.length - 1];
  if (i < 0) { const p = soft(ramp(t, WRITTEN + .1, WRITTEN + .8)); return [last.x + p * 1100, last.y + p * 1000]; }
  const a = TRACE[Math.max(0, i - 1)], b = TRACE[i], p = clamp((t - a.at) / (b.at - a.at)); return [mix(a.x, b.x, p), mix(a.y, b.y, p)];
}
function write(t) {
  pen.fillStyle = "#fff"; pen.fillRect(0, 0, PW, PH); if (t < WRITE || t > TAKEN + .45) return; pen.fillStyle = "#000";
  // A nib that opens on the way down, closes on the way up, and leaves a pool where it rests. Wet ink is
  // blacker than dry.
  pen.globalCompositeOperation = "darken";
  const dab = (x, y, r, thick) => { const g = Math.round(255 * clamp(thick, 0, 1)); pen.fillStyle = `rgb(${g},${g},${g})`; pen.beginPath(); pen.arc(x, y, r, 0, 7); pen.fill(); };
  const draw = () => {
    let was = null, wide = 4, i = 0;
    for (const q of TRACE) {
      if (q.at > t) break; const next = TRACE[++i], lifted = !next || next.first; if (q.first) { was = null; wide = 5; }
      const from = was ?? q, dx = q.x - from.x, dy = q.y - from.y, long = Math.hypot(dx, dy), n = Math.ceil(long / 1.2) || 1, down = long ? dy / long : 0, wet = Math.exp(-(t - q.at) / .9);
      const press = 4.9 + 1.9 * Math.max(0, down) - 1.1 * Math.max(0, -down) + .5 * Math.sin(q.x * .11 + q.y * .07), before = wide; wide += (press - wide) * .22;
      const pale = (.035 + .05 * Math.max(0, -down) + .025 * Math.sin(q.x * .05 + q.y * .021)) * (1 - wet);
      for (let k = 1; k <= n; k++) dab(mix(from.x, q.x, k / n), mix(from.y, q.y, k / n), mix(before, wide, k / n), pale);
      if (q.first) dab(q.x, q.y, wide + .9, 0); if (lifted) { dab(q.x, q.y, wide + 1.5, 0); dab(q.x + .8, q.y + 1.4, wide + .8, 0); } was = q;
    }
  };
  stage.says(LETTER.join(" "), draw); pen.globalCompositeOperation = "source-over";
}
const wood = new OffscreenCanvas(4096, 6144);
stage.shader(wood, `${NOISE}
    float tone;
    // Pine boards under white paint that is older than either voice. Lengths in metres, heights in millimetres.
    float table(vec2 q) {
      float b = floor(q.x / .25), x = fract(q.x / .25) - .5, k = hash(vec2(b, 5.)), k2 = hash(vec2(b, 9.)); vec2 o = vec2(k * 40., k2 * 70.);
      float rim = min(.75 - abs(q.x), 1.12 - abs(q.y)), wander = (noise(vec2(q.y * 5., b)) - .5) * .0016, near = min(abs(fract((q.x + wander) / .25 + .5) - .5) * .25, 9.);
      float arm = smoothstep(.34, .02, 1.12 - abs(q.y)) * smoothstep(.5, .15, abs(q.x));
      // Year rings around a heart that dives under the board, pushed aside by knots.
      float knot = 0., eye = 0.; for (int i = 0; i < 6; i++) { vec2 c = vec2(hash(vec2(i, 21.)) - .5, hash(vec2(i, 22.)) - .5) * vec2(1.4, 2.1), u = (q - c) * vec2(1., .55); float r = .007 + .008 * hash(vec2(i, 23.)); knot += exp(-dot(u, u) / (r * r * 7.)); eye = max(eye, smoothstep(r * 1.15, r * .9, length((q - c) * vec2(1., .8)))); }
      float deep = .012 + .03 * k2 + .03 * (1.2 + (k > .5 ? q.y : -q.y)), r = length(vec2(x * .25 + (k - .5) * .12 + (fbm(vec2(q.x * 7., q.y * 1.5) + o) - .5) * .03, deep)) * 190. + knot * 5. + fbm(q * vec2(50., 5.) + o) * .55;
      float ring = fract(r), late = smoothstep(.1, .8, ring) * smoothstep(1., .9, ring) * (.25 + .75 * hash(vec2(floor(r), b))) * smoothstep(.15, .7, noise(vec2(q.x * 26., q.y * 3.) + o)); late = mix(late, .5 + .5 * sin(length(q) * 9000.) * .2, eye);
      float fibre = noise(vec2(q.x * 1500., q.y * 26.) + o);
      // The brush: long ridges, laid in bands that lean a little and stop somewhere.
      float bx = q.x + .006 * sin(q.y * 2.6 + k * 6.) + .012 * noise(q * vec2(4., 1.7)), band = floor(bx / .047 + noise(vec2(q.y * 2.2, 4.)) * .8), brush = noise(vec2(bx * 430., q.y * 4.2 + band * 17.)) * .62 + noise(vec2(bx * 1000., q.y * 8. + band * 5.)) * .38;
      float broad = fbm(q * 2.3 + 4.), blot = fbm(q * 9. + 30.);
      // Paint that has gone: at the rim, along the joints, under forearms, and where something was dropped.
      float f = fbm(q * vec2(46., 30.) + 11.) * .62 + fbm(q * vec2(210., 120.)) * .38, level = .235 + .40 * exp(-rim / .009) + .13 * exp(-near / .0035) * smoothstep(.35, .7, noise(vec2(q.y * 9., b * 3.))) + .075 * arm + .07 * smoothstep(.55, .75, blot) + .03 * late;
      float bare = smoothstep(-.006, .006, level - f), thin = smoothstep(.62, .95, broad + late * .22 + arm * .42 + (brush - .5) * .12) * .45;
      float paint = .56 * (1. - .26 * late * (.5 + thin) - .11 * (.5 - brush) - .16 * (broad - .45) - .07 * (blot - .5)), pine = .33 - .16 * late - .07 * fibre - .12 * eye;
      paint = mix(paint, pine * 1.25, thin * .6); paint *= 1. - .12 * eye;
      tone = mix(paint, pine, bare); tone *= 1. - .20 * smoothstep(.022, 0., level - f + .002) * bare;
      float h = 1.7 * x * x * (k > .4 ? -4. : 4.) + (k2 - .5) * 5. * x + late * .08 + brush * .13 * (1. - bare) + fibre * .022 - bare * .14 + (blot - .5) * .35 + eye * .12;
      // Joints: here open and black, there filled with paint.
      float gap = smoothstep(.25, .6, noise(vec2(q.y * 7., b + 3.))), wide = .0006 + .0007 * noise(vec2(q.y * 30., b)); h -= .55 * exp(-near * near / (wide * wide * 2.)) * (.35 + .65 * gap); tone *= 1. - (.3 + .55 * gap) * smoothstep(wide * 1.5, wide * .5, near); tone *= 1. - .13 * exp(-near / .005) * blot * 1.6;
      // Dents, each with dirt in it.
      for (int s = 0; s < 3; s++) { float cell = s == 0 ? .11 : s == 1 ? .052 : .021; vec2 g = floor(q / cell), e = fract(q / cell); vec2 c = .3 + .4 * vec2(hash(g + float(s) * 9.), hash(g + 50.)); if (hash(g + 80. + float(s)) > .42) continue; float a = hash(g + 3.) * 6.28, r = (.10 + .12 * hash(g + 7.)) * (s == 0 ? .5 : 1.); vec2 u = (e - c); u = vec2(cos(a) * u.x + sin(a) * u.y, -sin(a) * u.x + cos(a) * u.y) * vec2(1., 1. + 2.5 * hash(g + 11.)); float d = length(u) / r; if (d < 1.4) { float dip = pow(max(0., 1. - d * d), 1.5); h += (-dip + .16 * smoothstep(1.4, 1.05, d) * smoothstep(.8, 1., d)) * (s == 0 ? .34 : s == 1 ? .26 : .12); tone *= 1. - .16 * dip; } }
      // Knives, plates, a chair put up at closing time.
      for (int i = 0; i < 26; i++) { float j = float(i), a = hash(vec2(j, 3.)) * 3.1416; vec2 c = vec2(hash(vec2(j, 1.)) - .5, hash(vec2(j, 2.)) - .5) * vec2(1.4, 2.1), u = q - c, w = vec2(cos(a), sin(a)); float along = dot(u, w), off = abs(dot(u, vec2(-w.y, w.x)) + along * along * (hash(vec2(j, 6.)) - .5) * 1.4 + (noise(vec2(along * 60., j)) - .5) * .0012), len = .02 + .13 * hash(vec2(j, 4.)), cut = smoothstep(.00085, .0002, off) * smoothstep(len, len * .7, abs(along)) * smoothstep(.2, .5, noise(vec2(along * 90., j))); h -= .13 * cut; tone *= 1. - (.12 + .3 * hash(vec2(j, 8.))) * cut; }
      // Where cups have stood.
      for (int i = 0; i < 5; i++) { vec2 c = i == 0 ? vec2(-.21, .57) : i == 1 ? vec2(.40, .60) : i == 2 ? vec2(.45, .565) : i == 3 ? vec2(-.33, -.62) : vec2(-.29, -.70); float d = length(q - c) + (noise(q * 70. + float(i)) - .5) * .0016, mark = smoothstep(.0024, .0004, abs(d - .0335)) + .35 * smoothstep(.0335, .031, d) * .3; mark *= smoothstep(.22, .62, noise(q * 26. + float(i) * 5.)) * (i == 0 || i == 2 ? 1. : .6); tone *= 1. - .30 * mark; }
      tone *= 1. - .22 * exp(-rim / .035) * (.4 + blot);
      // Ink, long dry.
      for (int i = 0; i < 4; i++) { vec2 c = vec2(.205, .545) + (vec2(hash(vec2(i, 31.)), hash(vec2(i, 32.))) - .5) * .07; float r = .0008 + .0028 * hash(vec2(i, 33.)); tone *= 1. - .8 * smoothstep(r, r * .75, length(q - c) + (noise(q * 900.) - .5) * .0007); }
      return h;
    }
    void main() {
      const vec2 SIZE = vec2(1.5, 2.24), E = SIZE / vec2(4096, 6144); vec2 q = (at - .5) * SIZE;
      float x = table(q + vec2(E.x, 0)), z = table(q + vec2(0, E.y)), h = table(q); vec2 s = vec2(x - h, z - h) / (E * 1000.);
      colour = vec4(clamp(tone, 0., 1.), clamp(s, -.5, .5) + .5, 1);
    }`)();

// ---------------------------------------------------------------- the light

const film = stage.rays(document.querySelector("#film"), `
    uniform sampler2D said, page, wood; uniform vec3 lamp; uniform vec3 eye, right, up, ahead; uniform vec4 pool; uniform vec4 sheet; uniform vec4 hand; uniform vec3 seat;
    uniform float air, lean, open, day, bulb, focus, lens, seed, tan2, iris;
    const float PI = 3.14159265, FLOOR = -.74, WALL = -2.6;
    float rnd() { return chance(); }
    ${NOISE}

    // What a ray meets: how far, which way the surface faces, and what it is.
    // q is where on its board: along it, across it, and how far from the nearest edge.
    struct Hit { float far; vec3 n; int is; vec3 q; };
    void box(vec3 o, vec3 d, vec3 c, vec3 h, int is, inout Hit hit) {
      vec3 m = 1. / d, a = m * (o - c), k = abs(m) * h, lo = -a - k, hi = -a + k; float near = max(max(lo.x, lo.y), lo.z), back = min(min(hi.x, hi.y), hi.z);
      if (near > back || near < 1e-4 || near > hit.far) return; vec3 n = -sign(d) * step(lo.yzx, lo.xyz) * step(lo.zxy, lo.xyz), p = o + d * near - c, e = h - abs(p) + abs(n) * 9.; float rim = min(e.x, min(e.y, e.z));
      // Nobody planes an edge to nothing: it is rounded, and so it catches the light.
      vec3 side = sign(p) * step(e.xyz, e.yzx) * step(e.xyz, e.zxy); n = normalize(n + side * .9 * smoothstep(.0035, 0., rim));
      vec2 on = h.x > h.y && h.x > h.z ? vec2(p.x, abs(n.y) > .7 ? p.z : p.y) : h.y > h.z ? vec2(p.y, abs(n.x) > .7 ? p.z : p.x) : vec2(p.z, abs(n.y) > .7 ? p.x : p.y); hit = Hit(near, n, is, vec3(on + c.xz * 7. + c.y, rim));
    }
    bool meets(vec3 o, vec3 d, vec3 c, vec3 h) { vec3 m = 1. / d, a = m * (o - c), k = abs(m) * h, lo = -a - k, hi = -a + k; float back = min(min(hi.x, hi.y), hi.z); return max(max(lo.x, lo.y), lo.z) <= back && back > 0.; }
    void chair(vec3 o, vec3 d, vec2 at, float turn, inout Hit hit) {
      float c = cos(turn), s = sin(turn); mat3 r = mat3(c, 0, -s, 0, 1, 0, s, 0, c); o = r * (o - vec3(at.x, FLOOR, at.y)); d = r * d;
      if (!meets(o, d, vec3(0, .45, 0), vec3(.25, .46, .25))) return; Hit own = hit; own.is = -1;
      box(o, d, vec3(0, .45, 0), vec3(.205, .014, .2), 3, own); box(o, d, vec3(0, .405, 0), vec3(.18, .03, .175), 3, own);
      for (int i = 0; i < 2; i++) { float x = i == 0 ? -.185 : .185; box(o, d, vec3(x, .22, .18), vec3(.016, .22, .016), 3, own); box(o, d, vec3(x, .44, -.19), vec3(.016, .44, .016), 3, own); }
      box(o, d, vec3(0, .81, -.19), vec3(.17, .045, .009), 3, own); box(o, d, vec3(0, .655, -.19), vec3(.17, .028, .009), 3, own); box(o, d, vec3(0, .2, .18), vec3(.17, .012, .009), 3, own);
      if (own.is >= 0) { own.n = own.n * r; hit = own; }
    }
    // A lampshade, open below, and a cup, open above: walls of a cone, seen from both sides.
    void cone(vec3 o, vec3 d, float y0, float r0, float y1, float r1, int is, inout Hit hit) {
      float g = (r1 - r0) / (y1 - y0), q = r0 + g * (o.y - y0), a = dot(d.xz, d.xz) - g * g * d.y * d.y, b = dot(o.xz, d.xz) - g * q * d.y, c = dot(o.xz, o.xz) - q * q, e = b * b - a * c; if (e < 0.) return; e = sqrt(e);
      for (int i = 0; i < 2; i++) { float f = (-b + (i == 0 ? -e : e)) / a; vec3 p = o + d * f; if (f < 1e-4 || f > hit.far || p.y < y0 || p.y > y1) continue; vec3 n = normalize(vec3(p.x, -g * length(p.xz), p.z)); bool within = dot(n, d) > 0.; hit = Hit(f, within ? -n : n, within ? is + 1 : is, vec3(0)); }
    }
    // A letter sheet that has been folded in three and does not forget it: how high it stands, u from its middle.
    float lift(vec2 u) {
      float a = -u.y - .057, b = u.y - .043, up = .02 * (a + sqrt(a * a + 6e-6)) * .5 + .05 * (b + sqrt(b * b + 6e-6)) * .5;
      float c = max(0., dot(u, vec2(.62, .78)) - .125), e = max(0., dot(u, vec2(-.75, .66)) - .125); return .0005 + up + 4.5 * c * c + 3.2 * e * e + .22 * pow(max(0., abs(u.x + .012) - .045), 2.) * (1.2 + sin(u.y * 13. + 2.4)) + .0004 * (1. + sin(u.x * 41. + 1.) * cos(u.y * 33.)) ;
    }
    void letter(vec3 o, vec3 d, inout Hit hit) {
      float c = cos(sheet.z), s = sin(sheet.z); mat3 r = mat3(c, 0, -s, 0, 1, 0, s, 0, c); vec3 lo = r * (o - vec3(sheet.x, 0, sheet.y)), ld = r * d, m = 1. / ld, a = m * (lo - vec3(0, .007, 0)), k = abs(m) * vec3(.105, .007, .1485), i0 = -a - k, i1 = -a + k;
      float f = max(0., max(max(i0.x, i0.y), i0.z)), g = min(hit.far, min(min(i1.x, i1.y), i1.z)); if (f >= g) return;
      vec3 p = lo + ld * f; float was = p.y - lift(p.xz), pace = (g - f) / 10., t0 = f;
      for (int i = 0; i < 10; i++) {
        float t1 = t0 + pace; p = lo + ld * t1; float now = p.y - lift(p.xz);
        if (was * now < 0.) { for (int j = 0; j < 5; j++) { float tm = (t0 + t1) * .5; p = lo + ld * tm; float mid = p.y - lift(p.xz); if (was * mid < 0.) t1 = tm; else { t0 = tm; was = mid; } }
          if (t0 < 1e-5) return; p = lo + ld * t0; const float E = .0006; vec3 n = normalize(vec3(lift(p.xz - vec2(E, 0)) - lift(p.xz + vec2(E, 0)), 2. * E, lift(p.xz - vec2(0, E)) - lift(p.xz + vec2(0, E)))); if (dot(n, ld) > 0.) n = -n; hit = Hit(t0, n * r, 6, p); return; }
        t0 = t1; was = now;
      }
    }
    // The ear of the cup: a bent roll of clay, found by walking up to it.
    void ear(vec3 o, vec3 d, inout Hit hit) {
      const vec2 W = vec2(.42, .907); vec3 c = vec3(W.x * .049, .047, W.y * .049), h = vec3(.024, .029, .024), m = 1. / d, a = m * (o - c), k = abs(m) * h, i0 = -a - k, i1 = -a + k; float f = max(1e-4, max(max(i0.x, i0.y), i0.z)), g = min(hit.far, min(min(i1.x, i1.y), i1.z)); if (f >= g) return;
      for (int i = 0; i < 26 && f < g; i++) { vec3 p = o + d * f, q = vec3(dot(p.xz, W) - .038, p.y - .047, dot(p.xz, vec2(-W.y, W.x))); q.x *= .9; float l = length(q.xy); vec2 e = vec2(l - .0225, q.z * .72); float s = max(length(e) - .0044, .0385 - length(p.xz));
        if (s < 1e-4) { vec2 w = q.xy / l * e.x; hit = Hit(f, normalize(vec3(W.x * w.x - W.y * e.y, w.y, W.y * w.x + W.x * e.y)), 7, vec3(1)); return; } f += max(s, 1e-4); }
    }
    Hit meet(vec3 o, vec3 d, bool lampToo) {
      Hit hit = Hit(1e5, vec3(0), 0, vec3(0));
      float f = (FLOOR - o.y) / d.y; if (f > 1e-4) hit = Hit(f, vec3(0, 1, 0), 1, vec3(0));
      f = (WALL - o.x) / d.x; if (f > 1e-4 && f < hit.far) hit = Hit(f, vec3(1, 0, 0), 2, vec3(0));
      if (meets(o, d, vec3(0, -.37, 0), vec3(.78, .38, 1.16))) {
        box(o, d, vec3(0, -.014, 0), vec3(.75, .014, 1.12), 4, hit); box(o, d, vec3(0, -.075, 0), vec3(.68, .046, 1.05), 5, hit);
        for (int i = 0; i < 4; i++) box(o, d, vec3(i < 2 ? -.655 : .655, -.385, i % 2 == 0 ? -1.02 : 1.02), vec3(.032, .355, .032), 5, hit);
      }
      if (sheet.w > .5) letter(o, d, hit);
      vec3 cup = vec3(.47, 0, .5); if (meets(o, d, cup + vec3(0, .05, 0), vec3(.08, .05, .08))) { cone(o - cup, d, .0, .033, .088, .041, 7, hit); cone(o - cup, d, .004, .0295, .088, .0372, 7, hit); ear(o - cup, d, hit); { float y = (.088 - o.y) / d.y; vec3 p = o + d * y - cup; float r = length(p.xz); if (y > 1e-4 && y < hit.far && r < .041 && r > .0372) { float e = (r - .0391) / .0019; hit = Hit(y, normalize(vec3(p.x / r * e, 1.1 - abs(e) * .5, p.z / r * e)), 7, vec3(0)); } } float y = (.066 - o.y) / d.y; vec3 p = o + d * y - cup; if (y > 1e-4 && y < hit.far && dot(p.xz, p.xz) < .0013) hit = Hit(y, vec3(0, 1, 0), 9, vec3(0)); }
      chair(o, d, vec2(0, -1.3), 0., hit); chair(o, d, seat.xy, PI + seat.z, hit);
      if (lampToo) {
        vec3 top = lamp + vec3(0, .17, 0); float c = cos(lean), s = sin(lean); mat3 r = mat3(1, 0, 0, 0, c, -s, 0, s, c); vec3 lo = r * (o - top) + vec3(0, .17, 0), ld = r * d; Hit own = hit; own.is = -1;
        cone(lo, ld, 0., .15, .125, .035, 10, own); box(lo, ld, vec3(0, .145, 0), vec3(.022, .03, .022), 10, own); if (own.is >= 0) { own.n = own.n * r; hit = own; } box(o, d, lamp + vec3(0, 2., 0), vec3(.0035, 1.9, .0035), 10, hit); }
      return hit;
    }

    // How much light leaves the lamp towards the point q of the table: the pool, and the words in it.
    float bar(vec2 p, vec2 a, vec2 b, float r, float R) { vec2 e = b - a; float h = clamp(dot(p - a, e) / dot(e, e), 0., 1.); return length(p - a - e * h) - mix(r, R, h); }
    float join(float a, float b) { float h = max(.012 - abs(a - b), 0.) / .012; return min(a, b) - h * h * .003; }
    float hands(vec2 q) {
      if (hand.w < .01) return 0.; vec2 p = q - hand.xy; float d = 1e3;
      // A pen, sharp at the nib and softer the higher it is. Then finger, thumb, knuckles, hand, wrist and sleeve, grown together.
      vec2 a = vec2(.055, .026); float h = clamp(dot(p, a) / dot(a, a), 0., 2.75), s = smoothstep(.0016 + h * .005, -.0004 - h * .0025, length(p - a * h) - .0013 - min(h, 1.) * .0022);
      d = bar(p, vec2(.0255, .0130), vec2(.050, .0245), .0070, .0098); d = join(d, bar(p, vec2(.050, .0245), vec2(.080, .047), .0098, .0140)); d = join(d, bar(p, vec2(.0345, .0325), vec2(.070, .052), .0080, .0130)); d = join(d, bar(p, vec2(.066, .062), vec2(.090, .054), .0215, .0245));
      d = min(d, bar(p, vec2(.0560, .0735), vec2(.084, .092), .0088, .0125)); d = join(d, bar(p, vec2(.0680, .0905), vec2(.096, .102), .0082, .0120)); d = join(d, bar(p, vec2(.092, .068), vec2(.120, .110), .0275, .0240)); d = join(d, bar(p, vec2(.120, .110), vec2(.150, .152), .0230, .0195)); d = min(d, max(bar(p, vec2(.162, .168), vec2(.33, .42), .0310, .050), -dot(p - vec2(.146, .148), vec2(.55, .835))));
      h = clamp(length(p) / .3, 0., 1.); s = max(s, smoothstep(.0025 + h * .018, -.0018 - h * .012, d));
      return s * hand.w;
    }
    float gobo(vec2 q) {
      float r = length(q - pool.xy); float wide = smoothstep(pool.z + pool.w, pool.z - pool.w, r); vec2 uv = q / ${REACH.toFixed(3)} + .5; vec2 w = uv == clamp(uv, 0., 1.) ? textureLod(said, uv, 0.).rg : vec2(0);
      return wide * open * (1. - .996 * w.r) * (1. - .9 * hands(q)) + 1.6 * w.g;
    }
    float thrown(vec3 p) {     // the lamp's strength at p, for a surface that faces it, before shadows
      vec3 d = p - lamp; if (d.y > -.02) return 0.; vec2 q = d.xz * (-lamp.y / d.y); float far = lamp.y * lamp.y + dot(q, q), cs = lamp.y / sqrt(far);
      return gobo(q + lamp.xz) * mix(1., cs * cs * cs, .45) * (far / cs) / dot(d, d);
    }
    vec3 around(vec3 n) { float a = rnd() * 2. * PI, z = rnd() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    // Morning comes in through a window behind the camera.
    const vec3 SUN = normalize(vec3(.80, .20, .50));
    float window(vec3 p) { p += SUN * ((4.4 - p.x) / SUN.x); vec2 w = vec2(p.z - 3.7, p.y - 2.5) / vec2(1.15, 1.5), k = vec2(.03); vec2 e = smoothstep(1. + k, 1. - k, abs(w)); float bar = smoothstep(.035, .075, abs(w.x)) * smoothstep(.03, .06, abs(abs(w.y) - .333)); return e.x * e.y * bar; }
    float direct(vec3 p, vec3 n) {
      float sum = 0.;
      if (open > .001 || bulb > .001) { float a = rnd() * 2. * PI, r = sqrt(rnd()) * .03; vec3 from = lamp + vec3(cos(a) * r, -.004, sin(a) * r), l = from - p; float far = length(l); l /= far; float c = dot(n, l); if (c > 0.) { float e = thrown(p) * c; if (e > .0004 && meet(p + n * 5e-4, l, false).far > far) sum += e; } }
      if (day > .001) { vec3 l = normalize(SUN + .012 * (vec3(rnd(), rnd(), rnd()) - .5)); float c = dot(n, l); if (c > 0.) { float e = window(p) * c * 1.5 * day; if (e > .001 && meet(p + n * 5e-4, l, true).far > 50.) sum += e; } }
      return sum;
    }
    // How much of the light each stuff gives back, and how smooth it is.
    float shrink;        // how small a copy of the table top is enough here
    // Painted wood of any size: grain along the board, brush marks, and bare corners.
    float coat(inout Hit hit, float pale) {
      vec2 q = hit.q.xy; float grain = fbm(vec2(q.x * 5., q.y * 210.)), brush = noise(vec2(q.x * 9., q.y * 640.)), f = fbm(q * vec2(38., 95.)), bare = smoothstep(-.01, .015, .17 + .30 * exp(-hit.q.z / .0032) - f), dirt = fbm(q * vec2(7., 16.) + 5.);
      hit.n = normalize(hit.n + (vec3(rnd(), rnd(), rnd()) - .5) * .1 + .16 * (brush - .5) * hit.n.zxy);
      return mix(pale * (1. - .16 * smoothstep(.45, .75, grain) - .28 * (dirt - .4) + .08 * (brush - .5)), .15 + .12 * grain, bare);
    }
    float stuff(inout Hit hit, vec3 p, out float shine) {
      shine = 0.;
      if (hit.is == 1) { float b = floor(p.z / .13), e = fract(p.z / .13), x = p.x + hash(vec2(b, 4.)) * 9., v = hash(vec2(b, floor(x / 1.9))) * .5 + fbm(vec2(x * 3., p.z * 70.)) * .5; float gap = smoothstep(.012, .03, min(e, 1. - e)) * smoothstep(.001, .003, abs(fract(x / 1.9) - .5) * 1.9 + .0); shine = .25 * day;
        float worn = fbm(p.xz * vec2(2.4, 5.)), nail = smoothstep(.0045, .003, length(vec2((fract(x / 1.9) - .5) * 1.9 - sign(fract(x / 1.9) - .5) * .03, (abs(e - .5) - .3) * .13))); return (.07 + .10 * v + .07 * smoothstep(.45, .85, worn) * .5) * mix(.22, 1., day) * mix(.25, 1., gap) * (1. - .6 * nail); }
      if (hit.is == 2) { float v = fbm(p.zy * 3.), t = fbm(p.zy * vec2(9., 22.) + 4.); hit.n = normalize(hit.n + .2 * vec3(0, t - .5, v - .5)); return .22 + .07 * (v - .4) - .05 * smoothstep(.6, .8, fbm(p.zy * 1.1 + 8.)) + .02 * noise(p.zy * 40.); }
      if (hit.is == 3) { shine = .25; return coat(hit, .52); }
      if (hit.is == 5 || (hit.is == 4 && hit.n.y < .3)) { shine = .3; return coat(hit, .62); }
      if (hit.is == 4) {
        vec3 w = textureLod(wood, p.xz / vec2(1.5, 2.24) + .5, shrink).rgb; vec2 s = w.gb - .5; hit.n = normalize(hit.n + 1.7 * vec3(-s.x, 0, -s.y) + .035 * vec3(noise(p.xz * 2300.) - .5, 0, noise(p.xz * 2300. + 40.) - .5)); shine = .55 * smoothstep(.3, .5, w.r); return w.r;
      }
      if (hit.is == 6) {
        // Paper: cloudy where the pulp lay thick, a tooth that the lamp finds, two creases, and ink that runs a little way along the fibres.
        vec2 q = hit.q.xz, uv = q / vec2(.21, .297) + .5; float tooth = noise(q * 2700.) + noise(q * 1300. + 9.) * .8, crease = exp(-pow((q.y + .057) / .0006, 2.)) + exp(-pow((q.y - .043) / .0006, 2.)); uv += (vec2(noise(q * 3600.), noise(q * 3600. + 77.)) - .5) * .0013;
        hit.n = normalize(hit.n + .2 * vec3(noise(q * 2700. + 3.) - noise(q * 2700. - 3.), 0, tooth - .9)); float ink = textureLod(page, uv, 0.).r;
        float pulp = .90 + .05 * (fbm(q * 130.) - .5) + .025 * (tooth - .9) - .17 * crease * (.4 + noise(q * 700.)) - .05 * smoothstep(.006, 0., min(.105 - abs(q.x), .1485 - abs(q.y))); float fleck = smoothstep(.82, .9, noise(q * vec2(1500., 500.))) * smoothstep(.6, .8, noise(q * 160.)); return pulp * (1. - .2 * fleck) * mix(.02, 1., ink);
      }
      if (hit.is == 7 || hit.is == 8) {
        // Stoneware: the turner's fingers go round it, iron comes through the glaze, and the rim has been drunk from.
        vec3 u = p - vec3(.47, 0, .5); float a = atan(u.z, u.x), y = u.y, turn = noise(vec2(y * 260. + a * .5, 3.)) - .5; hit.n = normalize(hit.n + vec3(0, .5 * turn, 0) * step(hit.n.y, .7)); shine = .8;
        float spot = smoothstep(.77, .83, noise(vec2(a * 34., y * 830.))) + .7 * smoothstep(.8, .86, noise(vec2(a * 15., y * 370.) + 6.)), rim = smoothstep(.0835, .087, y + (noise(vec2(a * 9., 2.)) - .5) * .003), foot = smoothstep(.0085, .0065, y + (noise(vec2(a * 4., 8.)) - .5) * .004), run = smoothstep(.13, .05, abs(a + 1.9 + .15 * noise(vec2(y * 60., 1.)))) * smoothstep(.03, .05, y);
        float pale = .70 + .08 * turn + .05 * (fbm(vec2(a * 3., y * 50.)) - .5); pale *= (1. - .5 * min(spot, 1.)) * (1. - .42 * rim) * (1. - .16 * run); if (hit.is == 8) pale *= 1. - .45 * smoothstep(.004, 0., abs(y - .071)); if (foot > .5) shine = 0.; return mix(pale, .36, foot);
      }
      if (hit.is == 9) { shine = 1.; return .03; }
      shine = .4; return hit.is == 11 ? .8 : .1;
    }
    // Keeps the light on a thing apart from the thing's own shade, and both from all the rest.
    void seen(vec3 o, vec3 d) {
      float rest = 0.; Hit hit = meet(o, d, true); shrink = clamp(log2(hit.far * tan2 * 2. / 1080. / .000366), 0., 7.); float deep = min(hit.far, 14.);
      // Air: the lamp's light on its way, letters and all.
      if (day < .99 && (open > .001 || bulb > .001)) {
        float mid = dot(lamp - o, d), off = max(.04, length(o + d * mid - lamp)), a = atan(-mid / off), b = atan((deep - mid) / off);
        for (int i = 0; i < 3; i++) { float s = off * tan(mix(a, b, (float(i) + rnd()) / 3.)); vec3 p = o + d * (mid + s); float pdf = off / ((b - a) * (off * off + s * s)); if (p.y > FLOOR) rest += min(thrown(p), 6.) / pdf * air / 3.; }
      }
      if (hit.is == 0) { glow = vec3(rest + day * .05); return; }
      far = hit.far; facing = hit.n;
      vec3 p = o + d * hit.far; float shine, a = stuff(hit, p, shine);
      if (hit.is == 11) { glow = vec3(rest + bulb * (2.6 + 2. * smoothstep(.09, .02, abs(p.y - lamp.y)))); return; }
      hint = thrown(p) * max(0., dot(hit.n, normalize(lamp - p))) + (day > .001 ? window(p) * max(0., dot(hit.n, SUN)) * 1.5 * day : 0.);
      float got = direct(p, hit.n);
      vec3 l = around(hit.n); shrink = 5.; Hit next = meet(p + hit.n * 5e-4, l, true);
      if (next.is > 0) { vec3 q = p + hit.n * 5e-4 + l * next.far; float s2, b = stuff(next, q, s2); got += b * min(direct(q, next.n), 3.); got += b * day * .11; } else got += day * .3;
      if (shine > 0.) { vec3 r = reflect(d, normalize(hit.n + .22 * (vec3(rnd(), rnd(), rnd()) - .5) * (1.2 - shine))); float f = .035 + .6 * pow(1. - max(0., dot(-d, hit.n)), 5.); Hit m = meet(p + hit.n * 5e-4, r, true); if (m.is > 0) { vec3 q = p + hit.n * 5e-4 + r * m.far; float s2, b = stuff(m, q, s2); rest += shine * f * (m.is == 11 ? bulb * 3. : b * min(direct(q, m.n), 3.)); } else rest += shine * f * day * .3; }
      // One bright ray does not outshine the others.
      float cut = min(1., 4. / max(a * got + rest, 1e-6)); light = vec3(got * cut); paint = vec3(a); glow = vec3(rest * cut);
    }
    void ray() {
      vec2 s = (at + (vec2(rnd(), rnd()) + vec2(rnd(), rnd()) - 1.) * .75 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; vec3 d = normalize(ahead + right * s.x * tan2 * 16. / 9. + up * s.y * tan2);
      vec3 to = eye + d * focus / dot(d, ahead); float a = rnd() * 2. * PI, r = sqrt(rnd()) * lens; vec3 from = eye + right * cos(a) * r + up * sin(a) * r; seen(from, normalize(to - from));
    }
    vec3 finish(vec3 seen) {
      float v = seen.r; vec2 px = at * vec2(1920, 1080); vec2 c = at - .5; v *= 1. - .55 * dot(c, c);
      // The lens: what is brightest bleeds a little into the black around it.
      vec3 mid = normalize(ahead + right * (at.x * 2. - 1.) * tan2 * 16. / 9. - up * (at.y * 2. - 1.) * tan2), to = normalize(lamp - eye); float off = length(mid - to); v += bulb * (1. - .7 * day) * (.0011 / (off * off + .0016) * smoothstep(.5, .1, off)) * .045 * step(eye.y, lamp.y);
      v = v * iris; v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), 1. / 2.2);
      float g = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; v += g * .055 * (.25 + v * (1. - v) * 2.6); v = .022 + .955 * v;
      return vec3(v) * mix(vec3(1.005, 1., .985), vec3(.985, 1., 1.02), day);
    }`);

// ---------------------------------------------------------------- frame by frame

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a); return a.map((x) => x / l); };
const title = document.querySelector("#title");
let once = { wood };       // the table top is sent to the graphics card once and stays there
stage.draw((t) => {
  const n = SHOTS.findLastIndex((s) => t >= s.from - 1e-4), shot = SHOTS[n], end = SHOTS[n + 1]?.from ?? stage.duration, p = ramp(t, shot.from, end), { line } = shot;
  const eye = mix(...shot.eye, p), to = mix(...shot.to, p), ahead = unit(to.map((x, i) => x - eye[i])), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead);
  speak(line, t); write(t);
  const writing = t >= WRITE - .5 && t < MORNING, morning = t >= MORNING;
  // The lamp yields: it opens when you speak, and closes to its own words when it does.
  let open = t < LAMP_ON ? 0 : 1; if (t >= LAMP_ON && t < LAMP_ON + .5) open = [.5, .1, .85, 1][Math.min(3, Math.floor((t - LAMP_ON) * 14))];
  if (line) { const q = ramp(t, shot.from, shot.from + .4); open = line.who === "you" ? soft(q) : mix(1, .03, soft(q)); }
  const small = writing ? 1 : shot.from === HUSH ? soft(ramp(t, HUSH + .1, HUSH + 1.6)) : 0; if (shot.from === HUSH) open = soft(ramp(t, HUSH, HUSH + .8));
  if (morning) open = t < OUT ? .35 : 0;
  const bulb = morning ? (t < OUT ? .5 : 0) : t < LAMP_ON ? 0 : line?.who === "lamp" ? Math.max(open, .16) : open;
  const [nx, ny] = nib(t), slide = morning ? 0 : ramp(t, TAKEN, TAKEN + .45) ** 2, turn = -.05;
  const hand = [SHEET[0] + (nx / PW - .5) * .21, SHEET[1] + (ny / PH - .5) * .297, 0, writing && t < WRITTEN + .8 ? 1 : 0];
  film({ ...once, said, page, lamp: [-.34 * small, LAMP, 0], iris: writing ? 1.14 : morning ? 1.45 : 1.3, eye, right, up, ahead, pool: [...mix([0, 0], [SHEET[0] - .01, SHEET[1] - .01], small), mix(1.3, .30, small), mix(.62, .05, small)], sheet: [SHEET[0] + slide * .1, SHEET[1] + slide * .9, turn, morning ? 0 : 1], hand,
    seat: morning ? [.34, 1.72, .5] : [0, 1.3, .0], open, air: line?.who === "lamp" ? mix(.042, .009, open) : .009, lean: -.55 * small, day: morning ? 1 : 0, bulb, focus: writing ? .76 : Math.hypot(...eye.map((x, i) => x - to[i])), lens: shot.line ? .011 : writing ? .004 : .006, seed: (t * 60) % 97 + 1, tan2: Math.tan(shot.wide * Math.PI / 360) });
  if (once) { wood.width = wood.height = 1; once = null; }      // its own copy can go
  title.style.opacity = t >= TITLE[0] && t < TITLE[1] ? soft(ramp(t, TITLE[0], TITLE[0] + .5)) * (1 - soft(ramp(t, TITLE[1] - .4, TITLE[1]))) : 0;
});
