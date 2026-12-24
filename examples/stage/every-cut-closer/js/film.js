// ---- The film: change this first ----
// One frame for each word, side by side in one long picture; at: where the word stands in its frame.
const FILM = [
  { word: "I", at: .75 }, { word: "DON’T", at: .5 }, { word: "THINK", at: .5 }, { word: "I", at: .5 }, { word: "WILL", at: .5 }, { word: "MISS", at: .5 }, { word: "YOU", at: .25 },
];
// Each showing: its year, the numbers that count it in, how long a word stays, what goes
// wrong and at which word; which frames are lost, and what is written down about it.
const SHOWINGS = [
  { year: 1962, count: [5, 4, 3, 2], stay: .84 },
  { year: 1974, count: [2], stay: .84, fault: "burns", at: 1, lost: [1], log: "Stuck in the gate. One frame lost." },
  { year: 1988, count: [2], stay: .72, fault: "tears", at: 2, lost: [2, 3], log: "Torn. Two frames lost." },
  { year: 2001, count: [2], stay: .72, fault: "stolen", lost: [4], log: "One frame missing. Nobody knows who." },
  { year: 2019, count: [2], stay: .84, fault: "rots", at: 5, lost: [5], log: "Gone soft. One frame lost." },
];
const TAIL = "PLEASE REWIND";
const LETTERS = "700 100px Futura", LEAD = .74;

// ---- What happens when ----
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const MOVE = .2, PLAN = []; let clock = .5;
const plan = (kind, long, more) => { PLAN.push({ kind, from: clock, to: clock += long, ...more }); };
{
  let left = FILM.map((_, i) => i);
  SHOWINGS.forEach((s, n) => {
    s.count.forEach((number, i) => plan("count", number === 2 ? .5 : LEAD, { number, year: s.year, n }));
    plan("dark", .3, {});
    const stop = s.at == null ? left.length : left.indexOf(s.at), more = { burns: 2.7, tears: 1.5, rots: 1.6 }[s.fault] ?? 0;
    plan("run", (stop + (more ? 1 : 0)) * s.stay + more, { show: s, n, order: left, stop, ends: more });
    if (s.lost) { const next = left.filter((i) => !s.lost.includes(i)); plan("bench", s.fault === "stolen" ? 3.9 : n === 4 ? 5.6 : 5.0, { show: s, n, order: left, next }); left = next; }
  });
  plan("dark", .35, {});
  plan("last", 6.6, { order: left, n: 5 });
  plan("tail", 2.6, {});
  plan("off", 1.4, {});
}
const END = clock;

// ---- The long picture: a pier, seven frames of sea, a ship ----
// Units: a frame is 1 high and WIDE wide; the sea begins at HORIZON.
const WIDE = 1.7, HIGH = 688, HORIZON = .64, sheet = () => { const c = document.createElement("canvas"); c.width = Math.round(WIDE * HIGH) * 7; c.height = HIGH; const g = c.getContext("2d"); g.scale(c.width / 7 / WIDE, HIGH); return g; };
const things = sheet(), words = sheet();
{
  const g = things; let last = 5; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const poly = (fill, ...p) => { g.fillStyle = fill; g.beginPath(); p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.closePath(); g.fill(); }, box = (fill, x, y, w, h) => { g.fillStyle = fill; g.fillRect(x, y, w, h); };
  const line = (colour, wide, ...p) => { g.strokeStyle = colour; g.lineWidth = wide; g.lineCap = "round"; g.beginPath(); p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); g.stroke(); };
  const path = (fill, d, x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = fill; g.fill(new Path2D(d)); g.restore(); };
  // The pier, its lamp, and one who stays.
  for (let i = 0; i < 9; i++) { const x = .06 + i * .155; box("#1a1714", x, .735, .022, .115); box("#3d2f25", x + .017, .735, .005, .115); }
  box("#5d4a3a", -.1, .712, 1.46, .012); box("#2a211b", -.1, .724, 1.46, .02); for (let i = 0; i < 40; i++) box("#1c1612", i * .036, .712, .0016, .012);
  line("#191613", .008, [.44, .712], [.44, .3]); line("#191613", .006, [.44, .32], [.5, .3], [.52, .31]); g.fillStyle = "#ffe2a0"; g.beginPath(); g.arc(.52, .325, .012, 0, 7); g.fill(); { const glow = g.createRadialGradient(.52, .325, 0, .52, .325, .11); glow.addColorStop(0, "rgba(255,205,120,.5)"); glow.addColorStop(1, "rgba(255,205,120,0)"); g.fillStyle = glow; g.fillRect(.4, .2, .24, .24); }
  box("#221b17", .86, .69, .03, .022); box("#221b17", .852, .684, .046, .01);
  // A person, 100 high: legs, coat, scarf, head and hat; `wave` lifts an arm.
  const person = (x, y, s, coat, light, scarf, face, wave) => {
    path("#1b1a1f", "M-7 -30 L-9 0 L-2 0 L0 -28 L3 0 L10 0 L8 -30 Z", x, y, s);
    path(coat, "M-10 -80 C-15 -70 -16 -46 -19 -21 C-9 -17 8 -17 17 -21 C14 -46 13 -70 9 -80 C4 -84 -5 -84 -10 -80 Z", x, y, s);
    path(light, "M9 -80 C13 -70 14 -46 17 -21 L11 -19 C10 -44 9 -66 5 -81 Z", x, y, s);
    if (wave) { path(coat, "M4 -77 C12 -84 18 -96 21 -110 L27 -108 C25 -92 20 -76 10 -67 Z", x, y, s); path(face, "M21 -110 C20 -116 28 -118 28 -112 L27 -108 Z", x, y, s); } else path(coat, "M8 -78 C15 -68 17 -54 16 -42 L10 -42 C10 -54 8 -62 4 -70 Z", x, y, s);
    path(face, "M-5 -92 C-5 -100 6 -101 7 -93 C8 -86 3 -82 0 -82 C-4 -83 -5 -87 -5 -92 Z", x, y, s);
    path(scarf, "M-8 -83 C-3 -80 4 -80 8 -83 L9 -78 C3 -75 -4 -75 -9 -78 Z M-7 -80 C-16 -78 -22 -72 -31 -73 C-24 -68 -15 -69 -6 -76 Z", x, y, s);
    path("#231c1c", "M-12 -94 C-5 -91 7 -91 14 -95 C10 -97 8 -98 7 -99 C6 -107 -4 -107 -5 -98 Z", x, y, s);
  };
  person(1.19, .714, .00205, "#b5332b", "#ff9a5e", "#e9d9b4", "#e8ab83", true);
  // Between them: a buoy, gulls, a rowing boat, a sail, a lighthouse.
  { const x = 1.7 + 1.28; poly("#a3382c", [x - .03, .69], [x + .03, .69], [x + .014, .60], [x - .014, .60]); box("#e9dcc4", x - .02, .635, .04, .014); line("#2a1f1c", .004, [x, .6], [x, .565]); g.fillStyle = "#ffdf96"; g.beginPath(); g.arc(x, .56, .007, 0, 7); g.fill(); }
  const gull = (x, y, s) => { g.strokeStyle = "#f3ead9"; g.lineWidth = .006 * s; g.beginPath(); g.moveTo(x - .05 * s, y - .012 * s); g.quadraticCurveTo(x - .02 * s, y - .03 * s, x, y); g.quadraticCurveTo(x + .025 * s, y - .034 * s, x + .055 * s, y - .02 * s); g.stroke(); };
  gull(3.4 + .3, .5, 1); gull(3.4 + .46, .55, .6); gull(3.4 + 1.42, .47, .8); gull(1.7 + .3, .53, .5);
  { const x = 5.1 + .42; poly("#2b211d", [x - .1, .672], [x + .1, .67], [x + .075, .7], [x - .07, .7]); line("#2b211d", .004, [x + .05, .66], [x + .13, .7]); path("#3b4a55", "M-12 0 C-14 -20 -8 -34 2 -34 C10 -34 12 -20 10 0 Z M-2 -38 C-3 -46 7 -47 7 -40 C7 -34 -1 -33 -2 -38 Z", x - .01, .676, .0012); }
  { const x = 6.8 + 1.2; poly("#f4e6cb", [x, .46], [x, .645], [x + .085, .645]); poly("#dfc9a4", [x - .008, .49], [x - .008, .645], [x - .05, .645]); poly("#33241e", [x - .06, .652], [x + .09, .652], [x + .07, .668], [x - .045, .668]); }
  { const x = 8.5 + 1.3; poly("#3a4147", [x - .28, .65], [x - .16, .618], [x - .02, .604], [x + .1, .612], [x + .26, .65]); poly("#eadfca", [x - .017, .61], [x + .017, .61], [x + .011, .49], [x - .011, .49]); box("#b04233", x - .0145, .55, .029, .02); box("#2a2422", x - .014, .478, .028, .012); g.fillStyle = "#fff0b8"; g.beginPath(); g.arc(x, .472, .008, 0, 7); g.fill(); }
  // The ship, seen from behind her stern, and one who goes.
  {
    const x = 10.2; g.fillStyle = "#17191f"; g.beginPath(); g.moveTo(x + .075, .565); g.lineTo(x + 1.9, .565); g.lineTo(x + 1.9, .705); g.lineTo(x + .17, .705); g.quadraticCurveTo(x + .11, .66, x + .075, .565); g.fill();
    box("#a5392c", x + .15, .69, 1.7, .016); box("#e9dfca", x + .075, .562, 1.8, .007); for (let i = 0; i < 24; i++) { g.fillStyle = i % 5 === 3 ? "#5b4d3f" : "#ffd98f"; g.beginPath(); g.arc(x + .24 + i * .068, .62, .0075, 0, 7); g.fill(); }
    box("#f1e8d6", x + .5, .492, 1.3, .07); box("#cfc0a7", x + .5, .552, 1.3, .01); box("#e8dcc6", x + .7, .43, 1.1, .062); box("#c9b99e", x + .7, .486, 1.1, .006);
    for (let i = 0; i < 13; i++) { box(i % 4 === 2 ? "#6e6252" : "#ffd27c", x + .545 + i * .088, .513, .036, .022); if (i > 2) box(i % 5 === 1 ? "#6e6252" : "#ffd98f", x + .47 + i * .088, .448, .03, .02); }
    poly("#b4382b", [x + 1.06, .43], [x + 1.24, .43], [x + 1.215, .25], [x + 1.065, .25]); poly("#7d231c", [x + 1.06, .43], [x + 1.1, .43], [x + 1.1, .25], [x + 1.065, .25]); poly("#1c1a1c", [x + 1.064, .285], [x + 1.22, .285], [x + 1.215, .245], [x + 1.064, .245]);
    line("#3a302a", .005, [x + .9, .43], [x + .9, .22]); line("#3a302a", .0018, [x + .9, .225], [x + .5, .492]); line("#3a302a", .0018, [x + .9, .225], [x + 1.08, .25]);
    for (let i = 0; i < 9; i++) line("#e9dfca", .0026, [x + .085 + i * .052, .562], [x + .085 + i * .052, .528]); line("#e9dfca", .003, [x + .083, .529], [x + .5, .529]); line("#e9dfca", .002, [x + .083, .546], [x + .5, .546]);
    line("#3a302a", .004, [x + .1, .56], [x + .075, .46]); poly("#d8b34a", [x + .075, .462], [x + .01, .478], [x + .018, .507], [x + .084, .495]);
    person(x + .27, .562, .00185, "#d9b768", "#fff0c4", "#a5392c", "#e8ab83", false); for (const y of [.529, .546]) line("#e9dfca", .0026, [x + .22, y], [x + .32, y]);
  }
  const w = words; w.font = LETTERS; w.textAlign = "center"; w.fillStyle = "#fff"; const size = w.measureText("H").actualBoundingBoxAscent;
  FILM.forEach(({ word, at }, i) => { w.save(); w.translate((i + at) * WIDE, .355); w.scale(.216 / size, .216 / size); w.fillText(word, 0, 0); w.restore(); });
}

// ---- Cards: the numbers before a film, and the end of the reel ----
const card = document.createElement("canvas").getContext("2d"); card.canvas.width = 1920; card.canvas.height = 1080;
let drawn = "";
function count(number, turn, year) {
  const g = card, key = [number, turn.toFixed(3), year].join(); if (key === drawn) return; drawn = key;
  g.fillStyle = "#8b8578"; g.fillRect(0, 0, 1920, 1080); g.fillStyle = "#6a655b"; g.beginPath(); g.moveTo(960, 540); g.arc(960, 540, 1200, -Math.PI / 2, -Math.PI / 2 + turn * Math.PI * 2); g.closePath(); g.fill();
  g.strokeStyle = "#1b1917"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 540); g.lineTo(1920, 540); g.moveTo(960, 0); g.lineTo(960, 1080); g.stroke(); g.lineWidth = 7; for (const r of [360, 404]) { g.beginPath(); g.arc(960, 540, r, 0, 7); g.stroke(); }
  g.fillStyle = "#171513"; g.textAlign = "center"; g.font = "700 560px Futura"; const m = g.measureText(number); g.fillText(number, 960 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 540 + m.actualBoundingBoxAscent / 2);
  g.save(); g.translate(1560, 930); g.rotate(-.035); g.font = "84px 'Marker Felt'"; stage.says(String(year), () => g.fillText(year, 0, 0)); g.restore();
}
function tail() {
  const g = card; if (drawn === "tail") return; drawn = "tail";
  g.fillStyle = "#e9e2d2"; g.fillRect(0, 0, 1920, 1080); g.fillStyle = "#1b1917"; g.textAlign = "center"; g.font = "700 150px Futura"; stage.says(TAIL, () => g.fillText(TAIL, 960, 592));
}

// ---- Light, stock, faults and table, in one shader ----
const picture = stage.shader(document.getElementById("film"), `
    uniform sampler2D things, words, card;
    uniform int mode, count;          // 0 dark, 1 card, 2 film running, 3 the table; frames in the reel
    uniform int order[7];             // which frames are left
    uniform float splice[7];          // 1 where the next frame has been glued on
    uniform vec4 place[7], state[7];  // on the table: x, y, turn, width of a frame; damage, its kind, there or not, taped
    uniform float t, seed, view, rush, age, burn, tear, rot, slip, lamp, blade, tray;
    const float W = 1.7, SEA = .64, LINE = .012;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return s; }
    vec2 cells(vec2 p) { vec2 i = floor(p); float a = 9., b = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(x, y), q = c + vec2(hash(c), hash(c + 71.)); float d = length(p - q); if (d < a) { b = a; a = d; } else b = min(b, d); } return vec2(a, b - a); }
    vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

    // The place: evening over seven frames of sea. x runs from 0 to 7 W.
    vec3 sky(vec2 p) {
      float h = clamp((SEA - p.y) / SEA, 0., 1.), far = abs(p.x - 8.0) / 6.;
      vec3 low = mix(vec3(1.25, .56, .17), vec3(.86, .40, .22), min(far, 1.)), mid = mix(vec3(.80, .47, .27), vec3(.36, .38, .34), min(far * .8, 1.)), top = vec3(.035, .175, .25);
      vec3 c = mix(low, mid, smoothstep(0., .34, h)); c = mix(c, top, smoothstep(.12, 1., h));
      float cloud = fbm(vec2(p.x * 1.5 + t * .006, p.y * 9. + p.x * .25)), band = smoothstep(.5, .78, cloud) * smoothstep(.02, .2, h) * smoothstep(1.05, .4, h);
      c = mix(c, mix(vec3(1.3, .62, .34), vec3(.42, .22, .25), smoothstep(.1, .75, h)), band * .62);
      vec2 s = p - vec2(8.0 - .42, SEA - .075); float d = length(s); c += vec3(1.7, .8, .28) * exp(-d * 5.) * .5; c = mix(c, vec3(2.6, 1.7, .8), smoothstep(.052, .047, d));
      return c;
    }
    vec3 place3(vec2 p) {
      vec2 at = vec2(p.x / (7. * W), p.y); vec3 c;
      if (p.y < SEA) c = sky(p);
      else {
        float d = (p.y - SEA) / (1. - SEA), z = 1. / (d + .07);
        float n = fbm(vec2(p.x * z * 1.1 - t * .10, z * 5.5 + t * .55)), m = noise(vec2(p.x * z * 3.4 + t * .3, z * 15. - t * .9)), wave = (n - .5) * 1.1 + (m - .5) * .5;
        vec2 up = vec2(p.x + wave * .05 * d, SEA - d * .42 - abs(wave) * .20);
        c = mix(sky(up) * vec3(.62, .74, .80), vec3(.010, .060, .080), smoothstep(.05, .9, d) * .72 + .06); c *= 1. + wave * mix(.25, 1.1, d);
        float path = exp(-abs(p.x - 7.58) / (.07 + d * .34)); c += vec3(1.9, .85, .30) * path * smoothstep(.10, .42, wave + .12 * path) * (1.1 - d * .7);
        // What stands in the water is in it again, upside down and broken.
        vec4 own = textureLod(things, vec2((p.x + wave * (.012 + .05 * d)) / (7. * W), 2. * .705 - p.y * 1. + wave * .05 * d), 1.5); if (p.y > .705) c = mix(c, lin(own.rgb / max(own.a, .01)) * .55, own.a * .62 * smoothstep(1.02, .72, p.y));
      }
      vec4 thing = texture(things, at); c = c * (1. - thing.a) + lin(thing.rgb / max(thing.a, .001)) * thing.a * (thing.r > .97 ? 1.7 : 1.);
      float word = texture(words, at).a, near = textureLod(words, at, 4.).a; c = mix(c + near * vec3(.10, .06, .03), vec3(1.55, 1.42, 1.12), word);
      return c;
    }
    // Colour stock: the dyes fade, blue-green first, then yellow, and the magenta stays.
    vec3 stock(vec3 c, vec2 p, float age) {
      vec3 d = -log(clamp(c, .004, 1.6) / 1.6); d = d * vec3(1. - .80 * age, 1. - .14 * age, 1. - .50 * age); d += vec3(.02, .10, .07) * age;
      c = 1.6 * exp(-d); return c;
    }
    // Faults. Each gives the picture back, and in a how much bare lamp shows through.
    vec4 burnt(vec3 c, vec2 p, float r) {
      if (r <= 0.) return vec4(c, 0);
      vec2 q = p - vec2(.98, .46); float edge = (fbm(p * 5.) - .5) * .62, d = length(q * vec2(.78, 1.)) + edge, s = r - d;
      vec2 cell = cells(p * 30. + fbm(p * 9.) * 2.), big = cells(p * 11. + 3.);
      c = mix(c, c * vec3(.62, .40, .24), smoothstep(-.20, -.02, s)); c *= 1. - .85 * smoothstep(-.05, .0, s) * (.4 + .6 * step(.12, cell.y));
      float hot = clamp(s * 3.6, 0., 1.); vec3 brown = mix(vec3(.05, .012, .003), vec3(.62, .22, .03), smoothstep(.05, .5, cell.y + hot * .25)); brown = mix(brown, vec3(1.5, .86, .26), smoothstep(.42, 1.0, hot + cell.y * .7 - cell.x * .35));
      c = mix(c, brown, smoothstep(0., .015, s));
      float hole = s - .17 - .16 * big.x - .05 * cell.x; c *= 1. - .92 * smoothstep(-.035, -.004, hole) * smoothstep(.02, 0., hole); return vec4(mix(c, vec3(0), smoothstep(0., .008, hole)), smoothstep(0., .008, hole));
    }
    vec4 rotten(vec3 c, vec2 p, float m) {
      if (m <= 0.) return vec4(c, 0);
      vec2 u = p + (vec2(fbm(p * 5. + 2.), fbm(p * 5. + 6.)) - .5) * .5; float b = fbm(u * 3.0 + 4.), v = fbm(u * 13.), s = m * 1.12 - b - (v - .5) * .42; vec2 cell = cells(u * 26.);
      c = mix(c, c.brg * vec3(1.25, .75, 1.0), smoothstep(-.20, -.02, s) * .6); c *= 1. - .88 * smoothstep(-.045, -.004, s) * smoothstep(.03, .0, s);
      float gone = smoothstep(.0, .03, s), rings = .5 + .5 * sin(s * 70. + v * 5.); vec3 pale = mix(vec3(1.25, .82, .70), vec3(.72, .22, .34), rings * smoothstep(.22, .02, s) * .75); pale *= mix(.80, 1.05, smoothstep(.0, .10, cell.y)) * (.80 + .4 * v);
      c = mix(c, pale, gone); c *= 1. - .75 * gone * smoothstep(.17, .10, cell.x) * step(.72, hash(floor(u * 26.))); return vec4(c, 0);
    }
    float jag(float y) { return (noise(vec2(y * 9., 3.)) - .5) * .26 + (noise(vec2(y * 41., 8.)) - .5) * .06; }

    // One frame of the reel with its fault. q: 0 to 1 across and down.
    vec4 frame(int k, vec2 q, float age, float kind, float much) {
      vec2 p = vec2(q.x * W, q.y), wet = p; if (kind == 3.) wet += (vec2(fbm(p * 4. + 1.), fbm(p * 4. + 9.)) - .5) * much * .22;
      vec3 c = place3(vec2(float(k) * W + clamp(wet.x, 0., W), wet.y)); c = stock(c, p, age);
      vec4 r = kind == 1. ? burnt(c, p, much) : kind == 3. ? rotten(c, p, much) : vec4(c, 0); return r;
    }
    // The running film at s (in frames along the reel) and y.
    vec4 reel(float s, float y) {
      int n = int(floor(s)); if (n < 0 || n >= count) return vec4(vec3(.004), 0);
      vec2 q = vec2(fract(s), y); int k = order[n];
      float kind = burn > 0. ? 1. : rot > 0. ? 3. : 0., much = burn > 0. ? (k == 1 ? burn : 0.) : rot * (k == 5 ? 1. : .30);
      vec4 c = frame(k, q, age, kind, much);
      float edge = min(q.x, 1. - q.x) * W; bool glued = q.x > .5 ? splice[n] > .5 : n > 0 && splice[n - 1] > .5;
      if (glued) { c.rgb *= mix(1., .86 + .10 * noise(vec2(y * 30., seed * .0)), smoothstep(.115, .112, edge)); c.rgb *= 1. - .35 * smoothstep(.006, .0, abs(edge - .113)); c.rgb = mix(c.rgb, vec3(1.3, 1.1, .8), smoothstep(.0030, .0016, edge) * .85); }
      else c.rgb *= smoothstep(LINE * .2, LINE * .42, edge);
      return c;
    }

    void main() {
      vec2 at2 = at; vec3 c = vec3(0); vec2 px = at * vec2(1920, 1080);
      if (mode == 1 || mode == 2) {
        float weave = (noise(vec2(t * 7., 1.)) - .5) * .0032 + (noise(vec2(t * 2., 5.)) - .5) * .004; vec2 s = at + vec2(weave * .5, weave); vec4 f = vec4(0);
        if (mode == 1) f.rgb = lin(texture(card, s).rgb) * vec3(1.05, 1., .92);
        else {
          float y = s.y + slip; float cut = tear > 0. ? s.x - .5 - jag(s.y) : -1., gap = tear * (.30 + .16 * s.y);
          if (tear > 0. && cut > 0. && cut < gap) f = vec4(0, 0, 0, 1); else {
            float x = s.x - .5 - (tear > 0. && cut > 0. ? gap : 0.); if (tear > 0. && cut > 0.) y += tear * .10 * (s.x - .5) - tear * .04;
            float taps = rush > .002 ? 9. : 1.; for (float i = 0.; i < taps; i++) f += reel(view + x + (taps > 1. ? (i + hash(px + seed)) / taps - .5 : 0.) * rush, clamp(y, 0., 1.)); f /= taps;
            // When it slips one sees the edge of the film, and the holes in it.
            float out_ = max(-y, y - 1.); if (out_ > 0.) { vec2 h = vec2(fract((view + x) * 8.) - .5, (out_ - .055) * 4.7); float hole = smoothstep(.02, 0., max(abs(h.x) - .25, abs(h.y) - .15)); f = vec4(vec3(.01), hole); if (out_ > .105) f = vec4(vec3(.003), 0); }
            if (tear > 0.) f.rgb *= mix(.25, 1., smoothstep(.0, .010, cut > 0. ? cut - gap : -cut));
          }
        }
        f.rgb = mix(f.rgb, vec3(1.42, 1.25, .98), f.a);
        // Lines along the film, dust, and grain.
        float old = .12 + age; for (float i = 0.; i < 7.; i++) { float y = hash(vec2(i, floor(t * (1.5 + i * .4)) + i * 9.)), on = step(1. - old * .8, hash(vec2(i + 40., floor(t * (1.5 + i * .4))))); f.rgb += on * (hash(vec2(i, 77.)) > .4 ? .30 : -.25) * smoothstep(.0011, .0003, abs(s.y - y - .002 * noise(vec2(s.x * 6., i)))) * (.4 + .6 * noise(vec2(s.x * 9., i + seed))) * (f.rgb + .12); }
        for (float i = 0.; i < 5.; i++) { vec2 d = (s - vec2(hash(vec2(i, seed)), hash(vec2(seed, i + 9.)))) * vec2(W, 1.); float r = .0016 + .006 * hash(vec2(i + 5., seed)) * hash(vec2(i + 8., seed)); if (hash(vec2(i + 3., seed + 1.)) < old * .75) f.rgb *= 1. - .85 * smoothstep(r, r * .5, length(d * vec2(1., .55 + hash(vec2(i, seed + 2.)))) + noise(s * 300.) * .0022); }
        float grain = (hash(floor(px / 1.6) + seed * 3.1) + hash(floor(px / 2.7) + seed * 1.7) - 1.); f.rgb *= 1. + grain * (.16 + .10 * age) * (1. - smoothstep(.6, 1.4, f.g) * .6);
        vec2 e = min(at, 1. - at) * vec2(W * 1.02, 1.); float round_ = .035, inset = .020; vec2 k = max(vec2(round_ + inset) - e, 0.); float gate = smoothstep(.004, -.006, length(k) - round_ + noise(at * 90.) * .0022);
        c = f.rgb * gate * (1. - .34 * pow(length((at - .5) * vec2(1.15, 1.)), 2.) * 1.6) * (.985 + .03 * hash(vec2(seed, 4.))) * lamp;
      }
      if (mode == 3) {
        // The table: opal glass with a lamp under it.
        vec2 p = px; float grit = fbm(p * .012); c = vec3(1.02, .93, .77) * (.90 - .55 * pow(length((at - vec2(.5, .42)) * vec2(1.15, 1.05)), 2.2) * 1.6) * (.985 + .03 * grit); c *= 1. - .16 * smoothstep(.992, 1., noise(p * .13)) ;
        // A steel rail the film lies in.
        float shade = 1., big = place[order[0]].w; float half_ = big * .5 / W * 1.36;
        float rail = abs(p.y - (tray + half_ + 17.)) - 9.; c = mix(c, vec3(.10, .10, .105) + .22 * smoothstep(5., 0., abs(p.y - (tray + half_ + 12.))) + .05 * noise(vec2(p.x * .02, p.y * 3.)), smoothstep(1., -1., rail)); c *= 1. - .30 * smoothstep(16., 0., p.y - (tray + half_ + 26.)) * step(0., p.y - (tray + half_ + 26.));
        for (int pass = 0; pass < 2; pass++) for (int i = -1; i < 8; i++) {
          // -1 and 7 are the black ends of the reel.
          int n = i < 0 ? order[0] : i > 6 ? order[count - 1] : i; vec4 at_ = place[n], st = i < 0 || i > 6 ? vec4(0, 0, 1, 0) : state[i]; if (st.z < .5) continue;
          float w = at_.w; vec2 q = p - at_.xy; if (i < 0) q.x += w * 3.; if (i > 6) q.x -= w * 3.; if (abs(q.x) > w * 3.2 || abs(q.y) > w) continue;
          float a = at_.z; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; if (pass == 0) q -= vec2(7, 11) * (1. + 1.6 * step(tray + 200., at_.y));
          float across = i < 0 || i > 6 ? 5. * w : w, h = w / W * 1.36; vec2 b = abs(q) - vec2(across, h) * .5;
          // A torn frame ends where it tore.
          float x = q.x / w; if (st.y == 2. && i == 2) b.x = max(b.x, (x - .5 + .10 + jag(q.y / h + .5) * .5) * w); if (st.y == 2. && i == 3) b.x = max(b.x, (-x - .5 + .06 + jag(q.y / h + .5) * .5) * w);
          float in_ = max(b.x, b.y); if (pass == 0) { shade *= 1. - .34 * smoothstep(12., -10., in_); continue; }
          if (in_ > 1.) continue;
          vec2 f = vec2(x + .5, q.y / (w / W) + .5); vec4 g;
          if (f.y < 0. || f.y > 1. || i < 0 || i > 6) {
            float o = max(-f.y, f.y - 1.); vec2 hole = vec2(fract((x + .5) * 8.) - .5, (o - .098) * 4.4); float open = smoothstep(.03, -.03, max(abs(hole.x) - .24, abs(hole.y) - .22)); g = vec4(vec3(.012, .010, .010), o > 0. ? open : 0.);
          } else { g = frame(i, f, age, st.y == 2. ? 0. : st.y, st.x); g.rgb *= smoothstep(LINE * .2, LINE * .5, min(f.x, 1. - f.x) * W); g.rgb *= .92; }
          vec3 film = mix(g.rgb * vec3(1., .95, .85), c * .97, g.a); film += .008;
          // Glued: clear tape over the joint, and the joint itself.
          if (st.w > 0.) { float j = q.x - w * .5, y = q.y / h, on = step(-.5 + (1. - st.w), .5 - y); film = mix(film, film * .84 + vec3(.13, .115, .08), on * smoothstep(w * .062, w * .060, abs(j))); film += on * .16 * smoothstep(2., 0., abs(abs(j) - w * .061)); film = mix(film, vec3(1.0, .88, .66), on * smoothstep(1.6, .4, abs(j))); }
          int before = -1; for (int m = 1; m < count; m++) if (order[m] == i) before = order[m - 1]; if (before >= 0 && state[before].w > 0.) { float j = q.x + w * .5, on = step(-.5 + (1. - state[before].w), .5 - q.y / h); film = mix(film, film * .84 + vec3(.13, .115, .08), on * smoothstep(w * .062, w * .060, abs(j))); film += on * .16 * smoothstep(2., 0., abs(abs(j) - w * .061)); film = mix(film, vec3(1.0, .88, .66), on * smoothstep(1.6, .4, abs(j))); }
          c = mix(c * shade, film, smoothstep(1., -1., in_)); shade = mix(shade, 1., smoothstep(1., -1., in_));
        }
        c *= shade;
        // The blade, seen from above.
        if (blade > 0.) { float x = p.x - blade, y = abs(p.y - tray) - half_ - 60.; float on = smoothstep(1., -1., max(abs(x - 14.) - 15., y)); c *= 1. - .3 * smoothstep(26., 0., max(abs(x - 22.) - 15., y)); c = mix(c, vec3(.20, .21, .22) + .55 * smoothstep(3., 0., abs(x - 1.5)) + .13 * smoothstep(-1., 29., x) + .04 * noise(vec2(x, p.y * .05)), on); }
        c *= 1. + (hash(px + seed) - .5) * .035; c *= lamp;
      }
      c = c / (1. + max(c - .72, 0.) * .55); colour = vec4(pow(max(c, 0.), vec3(1. / 2.2)) + (hash(px + seed * 7.) - .5) / 255., 1);
    }`);

// ---- One frame ----
const log = document.getElementById("log"), MODES = { dark: 0, off: 0, count: 1, tail: 1, run: 2, last: 2, bench: 3 };
const FAULT = { burns: 1, tears: 2, rots: 3, stolen: 0 }, AGE = [0, .16, .42, .66, .9, .95];
let once = { things: things.canvas, words: words.canvas };
// Where every frame lies on the table, `x` seconds after the lamp under it came on.
const TRAY = 418, wideOf = (n) => Math.min(1800 / n, 620), RESTS = { 1: [330, 872, -.10], 2: [806, 884, .05], 3: [1054, 896, .05], 5: [1500, 866, -.07] };
const CUTS = [.7, 1.15], FALLS = 1.45, SLIDES = 2.15, TAPES = 2.75;
function bench(p, x) {
  const { show, order, next } = p, gone = show.lost, first = order.indexOf(gone[0]), stolen = show.fault === "stolen", place = [], state = [];
  const shut = soft((x - (stolen ? 1.0 : SLIDES)) / .5), w = mix(wideOf(order.length), wideOf(next.length), shut), left = 960 - (order.length - gone.length * shut) * w / 2;
  for (let i = 0; i < 7; i++) {
    const at = order.indexOf(i), lost = SHOWINGS.find((s) => s.lost?.includes(i)), kind = lost && SHOWINGS.indexOf(lost) <= p.n ? FAULT[lost.fault] : 0, much = { 1: .62, 2: 1, 3: .54 }[kind] ?? 0;
    let here = [left + (at - (at > first ? gone.length * shut : 0) + .5) * w, TRAY, 0, w], there = at >= 0;
    if (gone.includes(i) || at < 0) {
      const rest = RESTS[i]; there = !!rest && (at >= 0 || SHOWINGS.indexOf(lost) < p.n);
      if (there) { const f = at < 0 ? 1 : soft((x - FALLS) / .55) ** 1.4, off = i === 3 && gone.includes(2) ? 1 : 0; here = [mix(here[0], rest[0], f), mix(TRAY, rest[1], f), rest[2] * f, mix(w, 248, f)]; }
    }
    const glued = at >= 0 && !gone.includes(i) && next.indexOf(i) < next.length - 1 && next[next.indexOf(i) + 1] !== i + 1, now = glued && next[next.indexOf(i) + 1] === order[first + gone.length] && at === first - 1;
    place.push(here); state.push([much, kind, there ? 1 : 0, glued ? now ? clamp((x - (stolen ? 1.7 : TAPES)) / .22) : 1 : 0]);
  }
  let blade = 0; if (!stolen) CUTS.forEach((c, i) => { if (x > c - .1 && x < c + .14) blade = left + (first + i * gone.length) * w; });
  return { place, state, blade, tray: TRAY };
}
const glue = (order) => Array.from({ length: 7 }, (_, i) => i < order.length - 1 && order[i + 1] !== order[i] + 1 ? 1 : 0), fill = (order) => Array.from({ length: 7 }, (_, i) => order[i] ?? 0);
function draw(time) {
  const f = Math.round(time * 24), t = f / 24 + 1e-4, p = PLAN.find((q) => t >= q.from && t < q.to) ?? { kind: "off", from: END }, x = t - p.from, long = p.to - p.from, set = { mode: MODES[p.kind], t, seed: f % 997, lamp: 1, view: 0, rush: 0, burn: 0, tear: 0, rot: 0, slip: 0, age: AGE[p.n ?? 0], blade: 0, tray: TRAY };
  log.textContent = "";
  if (p.kind === "count") { count(p.number, (x % LEAD) / LEAD, p.year); set.card = card.canvas; set.lamp = p.from < 1 ? soft(x / .3) : 1; }
  if (p.kind === "tail") { tail(); set.card = card.canvas; set.lamp = 1 - soft((x - long + .25) / .25); }
  if (p.kind === "run") {
    const { show, order, stop } = p, s = show.stay, n = Math.min(p.ends ? stop : order.length - 1, Math.floor(x / s)), into = x - n * s, held = p.ends && n === stop;
    const glide = (u) => held ? 0 : soft((u - s + MOVE) / MOVE); set.view = n + .5 + (n < order.length - 1 ? glide(into) : 0); set.rush = n < order.length - 1 ? Math.max(0, glide(into + 1 / 48) - glide(into - 1 / 48)) * .8 : 0;
    const at = t - (p.from + stop * s);
    if (show.fault === "burns" && at > .55) set.burn = .02 + .88 * ((at - .55) / 2.1) ** 1.1;
    if (show.fault === "tears" && at > -s) { const k = at + s, shake = k > .12 && at < .4 ? Math.abs(Math.sin(k * 5.6)) * .13 * clamp(k / .5) : at >= .4 ? .05 : 0; set.slip = shake; set.tear = clamp((at - .4) / .5) ** 2 * .9; }
    if (show.fault === "rots") set.rot = .34 + .41 * clamp((at + .1) / 2.1) ** 1.6;
    Object.assign(set, { order: fill(order), splice: glue(order), count: order.length }); stage.says(FILM[order[n]].word, () => {});
  }
  if (p.kind === "last") { Object.assign(set, { order: fill(p.order), splice: glue(p.order), count: 2, view: 1, lamp: soft(x / .12) }); stage.says("I YOU", () => {}); }
  if (p.kind === "bench") {
    Object.assign(set, bench(p, x), { order: fill(p.order.filter((i) => !p.show.lost.includes(i))), splice: glue(p.next), count: p.next.length });
    if (x > .3) { log.innerHTML = "<b></b><span></span>"; log.children[0].textContent = p.show.year + "."; log.children[1].textContent = p.show.log; }
  }
  if (!set.order) Object.assign(set, { order: fill([0]), splice: fill([]), count: 1 });
  if (!set.place) Object.assign(set, { place: Array(7).fill([0, 0, 0, 100]), state: Array(7).fill([0, 0, 0, 0]) });
  picture({ ...once, ...set }); once = {};
}
stage.draw(draw);
