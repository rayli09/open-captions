const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const dice = (seed) => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- what happens, and when

const UP = 1.2, WIDE = 3.6, TWICE = 4.7, SORT = 6.9, THERE = 8.83, DOWN = 9.9, PAIR = 12.1, SAME = 12.9, UNDER = 13.6, FOLD = 14.8, SON = 15.8, TRY = 16.6, HEEL = 17.0, BACK = 17.6, WHOLE = 19.1, CLOSE = 19.6, END = 21.4;

// ---------------------------------------------------------------- the field: 44 by 20, less the corner where the words stand, is 812

const COLS = 44, ROWS = 20, FREE = [17, 4], CELL = [2.42, 2.9], CUSTOMERS = 812;
const cells = []; for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (c >= FREE[0] || r >= FREE[1]) cells.push([c, r]);
if (cells.length !== CUSTOMERS) throw new Error("the socks do not add up: " + cells.length);
const home = ([c, r]) => [c * CELL[0] + 1.11, r * CELL[1] + 1.74];

// ---------------------------------------------------------------- a sock from a few numbers

const PLAIN = 0, STRIPES = 1, DOTS = 2, ARGYLE = 3, MOTIF = 4, HALVES = 5, MARL = 6, PINS = 7, ZIGZAG = 8, SPORT = 9;
// Wool shades in the order in which they are sorted.
const WOOL = ["#efe6d2", "#e6d3a4", "#e9c64a", "#d9a02a", "#c98a2e", "#e08a3c", "#d9682f", "#c14f2a", "#cf3f33", "#b32a2e", "#7d2230", "#d9707a", "#eaa9ae", "#e58fb0", "#b5517f", "#8b3f6d", "#a68fc0", "#6a5a96", "#41407c", "#27315c", "#2b4d86", "#3f78a8", "#a5c4cf", "#2f6f78", "#2f8a7c", "#8fbfa0", "#3c7d4c", "#264a35", "#8a9a3c", "#5c6032", "#8a6a48", "#5b3f30", "#c7bda9", "#9a968e", "#5e6066", "#2d2f36"];
const linear = (hex) => { const c = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), g = grey(c); return c.map((v) => mix(g, v, .84)); };
const grey = (c) => c[0] * .3 + c[1] * .6 + c[2] * .1;
const socks = [];
{
  const r = dice(41), any = (n) => Math.floor(r() * n), PALE = [0, 1, 12, 22, 25, 32];
  for (let i = 0; i < CUSTOMERS; i++) {
    const shade = Math.min(WOOL.length - 1, Math.floor(i / CUSTOMERS * WOOL.length)), dark = grey(linear(WOOL[shade])) < .2;
    const other = () => { let k; do k = r() < .45 ? (dark ? PALE[any(PALE.length)] : [10, 19, 27, 31, 35, 23][any(6)]) : any(WOOL.length); while (Math.abs(k - shade) < 3); return k; };
    const b = other(), c = other(), kind = [PLAIN, STRIPES, STRIPES, STRIPES, DOTS, DOTS, ARGYLE, ARGYLE, MOTIF, MOTIF, MOTIF, HALVES, MARL, PINS, ZIGZAG, ZIGZAG, SPORT, SPORT][any(18)];
    const tint = .86 + .28 * r(), main = linear(WOOL[shade]).map((v) => v * tint * (.95 + .1 * r()));
    const second = linear(WOOL[b]), third = linear(WOOL[c]), ends = r(), heel = ends < .42 ? second : ends < .52 ? third : ends < .76 ? main.map((v) => v * .45) : main;
    const p = { [STRIPES]: [2 + any(7), 2 + any(6)], [DOTS]: [5 + any(4), 6 + any(4)], [ARGYLE]: [7 + 2 * any(2), 11 + any(4)], [MOTIF]: [any(6), 4 + any(8)], [HALVES]: [38 + any(30), 0], [PINS]: [3 + any(3), 0], [ZIGZAG]: [6 + 2 * any(4), 3 + any(3)], [SPORT]: [2 + any(2), 0] }[kind] ?? [0, 0];
    socks.push({ key: shade + tint * .3, main, second, third, heel, toe: r() < .8 ? heel : main, cuff: r() < .5 ? heel : main, kind, p, mended: r() < .02 ? 1 : 0, bend: .17 + .10 * (r() - .5), curl: (r() - .5) * 1.6, tilt: (r() - .5) * .14, size: .95 + .07 * r(), nudge: [(r() - .5) * .09, (r() - .5) * .12], seed: r() * 90 });
  }
}
const JON = 260, WORK = 261, SENIOR = 610, JUNIOR = 611, TEST = 811;
{
  const red = linear("#b4532a"), cream = linear("#eadfc8"), navy = linear("#1f4650"), green = linear("#2f6a48"), rose = linear("#e39aa8"), mustard = linear("#dba02c"), grey = linear("#a5a39d");
  const jon = { main: red, second: cream, third: navy, heel: navy, toe: navy, cuff: navy, kind: STRIPES, p: [6, 4], mended: 0, bend: .17, curl: .2, tilt: -.015, size: 1, nudge: [0, 0], seed: 3 };
  const washed = (c) => c.map((v) => v * .60 + .40 * mix(grey0(c), .62, .72)); function grey0(c) { return c[0] * .3 + c[1] * .6 + c[2] * .1; }
  Object.assign(socks[JON], jon); Object.assign(socks[WORK], jon, { main: washed(red), second: washed(cream), heel: washed(navy), toe: washed(navy), cuff: washed(navy), size: .87, tilt: .035, curl: -.5, seed: 11 });
  const owen = { main: green, second: cream, third: cream, heel: mustard, toe: mustard, cuff: green, kind: DOTS, p: [6, 7], mended: 0, bend: .17, curl: .1, tilt: .012, size: 1, nudge: [0, 0], seed: 21 };
  Object.assign(socks[SENIOR], owen); Object.assign(socks[JUNIOR], owen, { heel: rose, toe: mustard, tilt: -.02, curl: -.15, seed: 27 });
  Object.assign(socks[TEST], { main: grey, second: grey, third: grey, heel: grey, toe: grey, cuff: grey, kind: PLAIN, p: [0, 0], mended: 0, unfinished: 1, bend: .17, curl: .12, tilt: .01, size: 1, nudge: [0, 0], seed: 33 });
}
// Where each lies at first, and where it belongs: columns go through the shades, and down a column it gets darker.
const swap = (list, i, at) => { const j = list.findIndex(([c, r]) => c === at[0] && r === at[1]); [list[i], list[j]] = [list[j], list[i]]; };
const first = cells.map((c) => [...c]), then = [];
{ const r = dice(7); for (let i = first.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [first[i], first[j]] = [first[j], first[i]]; } }
{ const order = socks.map((s, i) => i).sort((a, b) => socks[a].key - socks[b].key || a - b); let n = 0; for (let c = 0; c < COLS; c++) { const deep = c < FREE[0] ? ROWS - FREE[1] : ROWS, part = order.slice(n, n += deep).sort((a, b) => grey(socks[b].main) - grey(socks[a].main)); part.forEach((i, k) => then[i] = [c, ROWS - deep + k]); } }
const AT = { jon: [14, 11], owen: [31, 8] };
swap(first, JON, [20, 12]); swap(first, WORK, [38, 3]); swap(first, TEST, [6, 16]);
swap(then, JON, AT.jon); swap(then, WORK, [AT.jon[0] + 1, AT.jon[1]]); swap(then, SENIOR, AT.owen); swap(then, JUNIOR, [AT.owen[0] + 1, AT.owen[1]]); swap(then, TEST, [COLS - 1, ROWS - 1]);

// ---------------------------------------------------------------- names: woven tape, one to a customer

const FACE = "Superclarendon", ONE = [256, 104], ACROSS = 16, BIG = [1400, 569];
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
function tape(g, x, y, w, h, rows) { g.fillStyle = "#000"; g.fillRect(x, y, w, h); g.fillStyle = "#fff"; g.textAlign = "center"; rows.forEach(([text, size, weight = 700], i) => { let px = size * h; do g.font = `${weight} ${px *= .98}px ${FACE}`; while (g.measureText(text).width > w * .86); g.fillText(text, x + w / 2, y + h * (rows.length === 1 ? .5 : [.45, .79][i]) + (rows.length === 1 ? px * .3 : 0)); }); }
const HERO = [[["Jon Haverstock", .36], ["Leeds", .27, 400]], [["J. Haverstock", .36], ["Leeds (work)", .27, 400]], [["Owen Pritchard", .36], ["4 Mill Lane, Hull", .25, 400]], [["Owen Pritchard", .36], ["4 Mill Lane, Hull", .25, 400]], [["Test Test", .36], ["asdf", .27, 400]], [["Darn", .80, 900]]];
function labels() {
  const small = sheet(ONE[0] * ACROSS, ONE[1] * Math.ceil(CUSTOMERS / ACROSS)), big = sheet(BIG[0], BIG[1] * HERO.length), r = dice(5), seen = new Set(HERO.slice(0, 5).map((h) => h[0][0]));
  const A = "Ada Ben Cleo Dora Edwin Faye Greta Hal Ines Joan Kit Lena Milo Nora Otto Petra Quinn Rosa Sid Tess Una Vera Walt Yusuf Zoe Anil Bea Conor Dilys Emeka Farah Gwen Hugo Ivo Jude Karim Lotte Mei Nils Olga".split(" "), B = "Abbott Barlow Cotter Dunmore Eccles Fenwick Garside Hobday Ives Jessop Kettley Lomax Marsh Naylor Ogden Penrose Quill Rudge Sowerby Tranter Underhill Varley Whitlock Yardley Akande Bianchi Castellan Dhillon Eriksen Farrugia Grabowski Haddad Iyer Janssen Kowal Lindqvist Moreau Nakata Okafor Petrov".split(" "), C = "Leeds Hull York Bath Derby Truro Ripon Cork Perth Oslo Ghent Lyon Turin Porto Malmo Bergen Utrecht Bremen Graz Brno Lund Ayr Wells Ely Exeter Stoke Crewe Whitby Kendal Buxton".split(" ");
  const pick = (l) => l[Math.floor(r() * l.length)];
  for (let i = 0; i < CUSTOMERS; i++) { let name; do name = `${pick(A)} ${pick(B)}`; while (seen.has(name)); seen.add(name); tape(small, i % ACROSS * ONE[0], Math.floor(i / ACROSS) * ONE[1], ...ONE, [[name, .36], [pick(C), .27, 400]]); }
  HERO.forEach((rows, i) => tape(big, 0, i * BIG[1], ...BIG, rows)); return { small, big };
}

// ---------------------------------------------------------------- the camera: straight down, only nearer or further

const FIELD = 17.28, whole = { x: COLS * CELL[0] / 2, y: ROWS * CELL[1] / 2, s: FIELD }, NEAR = 336;
const spot = (cell, dx, dy, s) => { const [x, y] = home(cell); return { x: x + dx, y: y + dy, s }; };
const START = spot(first[JON], -.44, -.90, 1720), TWO = spot(AT.jon, 1.30, -.32, NEAR), FAMILY = spot(AT.owen, 1.30, -.32, NEAR), GREY = spot([COLS - 1, ROWS - 1], 1.05, -.42, NEAR);
// From one place to another as one would fly: up, along, down, always at one pace (Van Wijk and Nuij).
function fly(a, b, p, rho = 1.25) {
  const w0 = W / a.s, w1 = W / b.s, dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2), q = rho * rho;
  if (d < 1e-6) { const w = w0 * Math.exp(Math.log(w1 / w0) * p); return { x: a.x, y: a.y, s: W / w }; }
  const b0 = (w1 * w1 - w0 * w0 + q * q * d2) / (2 * w0 * q * d), b1 = (w1 * w1 - w0 * w0 - q * q * d2) / (2 * w1 * q * d), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), s = p * (r1 - r0) / rho;
  const u = w0 / (q * d) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0)); return { x: a.x + u * dx, y: a.y + u * dy, s: W / (w0 * Math.cosh(r0) / Math.cosh(rho * s + r0)) };
}
function camera(t) {
  const near = (c, from) => ({ ...c, s: c.s * (1 + .012 * (t - from)) });
  if (t < WIDE) return fly({ ...START, s: START.s * (1 - .02 * Math.min(t, UP)) }, whole, ease(ramp(t, UP, WIDE)));
  if (t < DOWN) return whole;
  if (t < PAIR) return fly(whole, TWO, ease(ramp(t, DOWN, PAIR)));
  // Two flights are enough. From here on it is cuts.
  if (t < SON) return near(TWO, PAIR);
  if (t < WHOLE) return near(FAMILY, SON);
  return t < END ? whole : near(GREY, END);
}

// ---------------------------------------------------------------- where each sock is at t: place, turn, size, how high it is lifted

const luck = socks.map((_, i) => { const r = dice(900 + i); return [r(), r(), r()]; });
function lies(i, t) {
  const s = socks[i], [ax, ay] = home(first[i]), [bx, by] = home(then[i]), [l0, l1, l2] = luck[i];
  // The wind goes over the field from the left, and takes them along.
  const go = SORT + .1 + 1.2 * then[i][0] / COLS + .25 * l0, p = ease(ramp(t, go, go + 1.1 + .25 * l1)), far = Math.hypot(bx - ax, by - ay), up = Math.sin(Math.PI * p);
  let x = mix(ax, bx, p) - (by - ay) * .16 * up * (l2 - .5) * 2, y = mix(ay, by, p) + (bx - ax) * .16 * up * (l2 - .5) * 2, z = up * (.5 + far * .035), turn = s.tilt + up * (l1 - .5) * 1.6, size = s.size;
  // Each is lifted once, row after row, to look at the name.
  const look = TWICE + .25 + 1.45 * (first[i][1] + first[i][0] / COLS) / ROWS, q = ramp(t, look, look + .3); z += .75 * Math.sin(Math.PI * q) ** 2;
  if (t > PAIR - .2) {
    if (i === WORK) { const m = soft(ramp(t, UNDER + .15, UNDER + .95)), [jx, jy] = home(AT.jon); x = mix(x, jx + .02, m); y = mix(y, jy + .03, m); turn = mix(turn, s.tilt * .3, m); z += .10 * Math.sin(Math.PI * m); }
    if (i === JON) { const m = ease(ramp(t, UNDER - .2, UNDER + .25)) * (1 - ease(ramp(t, UNDER + .80, UNDER + 1.12))); z += .85 * m; y += .02 * m; }
    // Father and son come together, look at each other's heel, and go home.
    if (i === SENIOR || i === JUNIOR) { const m = soft(ramp(t, TRY, TRY + .45)) * (1 - soft(ramp(t, BACK, BACK + .6))), way = i === SENIOR ? 1 : -1; x += way * .115 * m; }
    // The column closes over the empty place.
    const [c, r] = then[i], n = r - AT.jon[1] - 1; if (c === AT.jon[0] + 1 && n >= 0 && i !== WORK) y -= CELL[1] * ease(ramp(t, CLOSE + n * .055, CLOSE + n * .055 + .16));
  }
  return { x: x + s.nudge[0], y: y + s.nudge[1], z, turn, size: size * (1 + z * .06) };
}

// ---------------------------------------------------------------- words on the ground, in the units of the field

const words = sheet(W, H);
const CORNER = .11, says = (t) => t < TWICE ? [["812", CORNER, 4.75, 5.9], ["customers.", CORNER, 10.3, 5.9]]
  : t < SORT ? [["One man is", CORNER, 4.6, 4.7], ["in here twice.", CORNER, 9.8, 4.7]]
  : t < PAIR ? [["sorts them,", 12.6, 4.5, 4.1], ...(t < THERE ? [] : [["and there he is.", CORNER, 9.5, 4.3]])]
  : t < WHOLE ? [] : t < END ? [[t < CLOSE + .5 ? "812 customers." : "811 customers.", CORNER, 4.6, 4.7], ["finds the doubles.", 12.6, 9.45, 2.62]] : [];
function nook(t) {
  const [ax, ay] = home([AT.jon[0] + 1, AT.jon[1]]), [bx, by] = home([AT.owen[0] + 1, AT.owen[1]]), [cx, cy] = home([COLS - 1, ROWS - 1]), list = [];
  if (t >= PAIR - .1 && t < SON) { list.push(["Paler, shrunk,", ax + .14, ay - 1.28, .130], ["new job.", ax + .14, ay - 1.09, .130]); if (t > SAME) list.push(["Same man.", ax + .14, ay - .80, .130]); }
  if (t >= SON && t < WHOLE) { list.push(["Same name,", bx + .14, by - 1.28, .130], ["same house,", bx + .14, by - 1.09, .130]); if (t > HEEL) list.push(["different heel.", bx + .14, by - .90, .130]); if (t > BACK) list.push(["Father and son.", bx + .14, by - .60, .130]); }
  if (t >= END) list.push(["One of them", cx + .55, cy - .60, .30], ["is you, testing.", cx + .55, cy - .27, .30]);
  return list;
}
function write(t, cam) { words.fillStyle = "#000"; words.fillRect(0, 0, W, H); words.fillStyle = "#fff"; words.textAlign = "left"; for (const [text, x, y, size] of [...says(t), ...nook(t)]) { const px = size * cam.s; if (px < 3 || px > 900) continue; words.font = `700 ${px}px ${FACE}`; const X = (x - cam.x) * cam.s + W / 2, Y = (y - cam.y) * cam.s + H / 2; if (X > W || Y < 0 || Y - px > H) continue; stage.says(text, () => words.fillText(text, X, Y)); } }

// ---------------------------------------------------------------- the knitting, in a shader

const canvas = document.getElementById("film"), gl = canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true });
if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("no float pictures");
const SHADOW = 0, SOCK = 1, FLAPSHADE = 2, FLAP = 3, TAIL = 4, TAILSHADE = 5, SIGN = 6, SIGNSHADE = 7;
const KNIT_V = HEAD + `
    layout(location = 0) in vec4 place; layout(location = 1) in vec4 more;   // x, y, turn, size; lift, which, part, fold
    uniform vec3 cam; uniform vec2 shake; uniform sampler2D style; uniform vec2 screen;
    out vec2 p; flat out vec4 S[7]; flat out float lift, fold, px; flat out int which, part; flat out vec2 sun2;
    void main() {
      which = int(more.y + .5); part = int(more.z + .5); lift = more.x; fold = more.w; for (int k = 0; k < 7; k++) S[k] = texelFetch(style, ivec2(k, which), 0);
      vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); float far = .5 + lift;
      vec4 box = vec4(-1.1, -1.82, 1.32, 1.36); if (S[6].z > .5) box = vec4(-1.75, -1.82, .75, .5);
      if (part == ${SHADOW} || part == ${FLAPSHADE}) box += vec4(-.25, -.25, far, far); if (part == ${TAIL} || part == ${TAILSHADE}) box = vec4(-.2, -.9, 9., 1.3); if (part >= ${SIGN}) box = vec4(-1.4, -.7, 1.5, .8);
      p = mix(box.xy, box.zw, c); float a = place.z, s = sin(a), k = cos(a); vec2 q = place.xy + mat2(k, s, -s, k) * p * place.w; sun2 = mat2(k, -s, s, k) * vec2(.72, .69); px = 1. / (cam.z * place.w);
      vec2 at = ((q - cam.xy) * cam.z + shake) / screen * 2.; gl_Position = vec4(at.x, -at.y, 0, 1);
    }`;
const KNIT_F = HEAD + `
    in vec2 p; flat in vec4 S[7]; flat in float lift, fold, px; flat in int which, part; flat in vec2 sun2; out vec4 colour;
    uniform sampler2D small, big;
    // ---- how a sock is made. One unit is its width; the crook of the foot is 0,0; the cuff is up and the toe goes right.
    const float ACROSS = 28., ROW = .0262, LEG = 1.72, FOOT = 1.20, RIB = .42;       // stitches across, height of a row, lengths
    struct Lie { float in_, e, v, reg; vec2 s, q; };     // how far inside the edge; place across and along the tube; 0 leg, 1 heel, 2 toe, 3 rib; stitch
    float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
    float softly(float x) { return .35 * log(1. + exp(x / .35)); }
    Lie lie(vec2 p) {
      float seed = S[4].w, bend = S[6].x, curl = S[6].y; Lie o; o.reg = 0.;
      p += (vec2(vn(p * 1.7 + seed), vn(p * 1.7 + seed + 9.)) - .5) * .055; float up = max(-p.y - .3, 0.); p.x -= curl * up * up * .05;
      float rib = smoothstep(RIB + .10, RIB - .06, p.y + LEG); p.x = (p.x + .5) / (1. - .085 * rib + .03 * rib * smoothstep(.2, 0., p.y + LEG)) - .5;
      float s = sin(bend), c = cos(bend); vec2 q = vec2(p.x * c + p.y * s, -p.x * s + p.y * c); float a = -p.x, b = q.y; o.q = q;
      o.e = smax(a, b, mix(.22, .95, clamp(max(a, b), 0., 1.)));
      // Along the tube. Round the instep the rows open like a fan.
      float down = mix(p.y, q.y, smoothstep(-.9, 0., p.y)), on = mix(p.x, q.x, smoothstep(0., .7, q.x)); o.v = softly(on) * smoothstep(-.8, .1, down) - softly(-down) * smoothstep(.8, -.1, on) + .18 * tanh((down + on) / .6);
      if (S[6].z > .5) { o.e = a; o.v = p.y; q = vec2(p.y, a); }
      o.s = vec2(o.e * ACROSS, (o.v + LEG) / ROW);
      float k = max(q.x - (FOOT - .62), 0.) / .62, m = abs(2. * o.e - 1.); o.in_ = a > 0. && q.x < 0. ? (1. - m) * .5 : (1. - pow(pow(k, 2.4) + pow(m, 2.4), 1. / 2.4)) * .5;
      if (q.x > FOOT - .40) o.reg = 2.;
      // The heel is knitted to and fro in shorter and shorter rows, then longer again: down, a seam from corner to corner, and forward.
      vec2 h = vec2(a, b) - .36; if (b > -.4 && a > -.4 && h.y > -.46 * h.x && h.x > -.46 * h.y) { o.reg = 1.; o.s = a > b ? vec2(a * ACROSS, (LEG + b) / ROW) : vec2(b * ACROSS, (LEG + 2. - a) / ROW); }
      float top = p.y + LEG; if (top < RIB) o.reg = 3.; o.in_ = -smax(-o.in_, -top, .10); return o;
    }
    // One stitch: two plump legs of yarn that make a V, each lying over the top of the one below. Gives height, how deep between two plies, and where on the yarn one is.
    const float FLAT = ROW * ACROSS;
    vec4 stitch(vec2 s, out vec2 id) {
      float c = floor(s.x), f = s.x - c - .5, side = f < 0. ? 1. : -1.; s.y += (vn(vec2(c * .7, s.y * .35) + S[4].w) - .5) * .5; float x = abs(f) - .25, top = -9., near = 9.; vec4 best = vec4(0); id = vec2(c, floor(s.y));
      for (int j = 0; j < 4; j++) { float r = floor(s.y) + float(j); vec2 h = hash2(vec2(c + side * .3, r) + S[4].w); float y = (s.y - r) * FLAT + .40 + (h.x - .5) * .07;
        vec2 l = vec2(x * .46 - y * .888, x * .888 + y * .46); l.y += .060 * sin(l.x * 4.6) + (h.y - .5) * .03; float thick = .222 + .02 * h.y; vec2 u = l / vec2(.68, thick); float d = dot(u, u); if (d >= 1.) { if (top < -8. && d < near) { near = d; id = vec2(c, r); best = vec4(0, .3, l.x + .7, 0); } continue; }
        float z = sqrt(1. - d) * .24 - l.x * .20; if (z > top) { top = z; float twist = l.x * 3.1 + side * u.y * .62 + h.x; best = vec4(clamp(.42 + z * 1.7, .02, 1.), smoothstep(0., .75, abs(sin(PI * twist))), l.x + .7, u.y * side); id = vec2(c, r); } }
      return best;
    }
    float ribbed(float u) { return smoothstep(-.35, .35, sin(u * PI * .5 + .8)); }
    float amount() { return clamp((1. / px / ACROSS - 2.2) / 4., 0., 1.); }         // how much of a stitch can be seen from here
    float height(vec2 p, Lie o) {
      float d = clamp(o.in_ / .24, 0., 1.), H = .115 * sqrt(1. - (1. - d) * (1. - d)) * (1. - .25 * smoothstep(.2, .5, o.in_));
      H += .030 * vn(p * 2.1 + S[4].w) + .012 * vn(p * 5.3 + S[4].w); float near = length(p); if (S[6].z < .5) H += .016 * smoothstep(.08, .3, near) * exp(-near * near * 3.) * sin(atan(p.y, -p.x) * 8. + 3. * vn(p * 3.));
      if (o.reg == 3.) H += .020 * ribbed(o.s.x); if (o.reg == 1.) H -= .010 * smoothstep(.03, 0., abs(-p.x - o.q.y));
      vec2 id; vec4 k = stitch(o.s, id); return H + amount() * .026 * (o.reg == 3. ? mix(.55, 1., ribbed(o.s.x)) : 1.) * k.x * (.84 + .16 * k.y);
    }
    // What colour the stitch is that stands in this column and row.
    const int MOTIFS[48] = int[48](0,54,127,127,62,28,8,0, 8,42,28,119,28,42,8,0, 0,65,34,20,8,20,34,65, 24,60,102,195,102,60,24,0, 0,16,56,124,56,16,0,68, 129,66,36,24,24,36,66,129);
    vec3 dyed(vec2 id, Lie o, float ply) {
      int kind = int(S[0].w + .5); vec2 n = vec2(S[1].w, S[2].w); vec3 A = S[0].rgb, B = S[1].rgb, C = S[2].rgb; float r = id.y;
      if (o.reg == 3.) return kind == ${SPORT} && r > 3. && mod(r - 4., 6.) < n.x && r < 16. ? B : S[5].rgb;
      if (o.reg == 1.) return S[3].rgb; if (o.reg == 2.) return S[4].rgb;
      if (kind == ${STRIPES}) return mod(r - 16., n.x + n.y) < n.x ? A : B;
      if (kind == ${DOTS}) { float row = floor(r / n.y); vec2 d = mod(vec2(id.x + mod(row, 2.) * floor(n.x * .5) - 14., r), n); return d.x < 2. && d.y < 2. ? B : A; }
      if (kind == ${ARGYLE}) { vec2 d = vec2(id.x - 14., r - 16.) / n; vec2 c = floor(d + .5), f = d - c; float x = abs(d.x), up = mod(d.y, 2.), dia = abs(mod(d.x + 1., 2.) - 1.) + abs(mod(d.y + 1., 2.) - 1.); float line = min(abs(fract(d.x * .5 + d.y * .5 + .5) - .5), abs(fract(d.x * .5 - d.y * .5 + .5) - .5)); return line * 2. * n.x < .55 ? C : dia < 1. ? B : A; }
      if (kind == ${MOTIF}) { float tall = 8. + n.y, y = mod(r - 16., tall); if (y < 8.) { int bits = MOTIFS[int(n.x) * 8 + int(y)], x = int(mod(id.x - 10., n.x == 3. || n.x == 5. ? 8. : 7.)); return (bits >> x & 1) == 1 ? B : A; } return y == 9. || y == tall - 2. ? C : A; }
      if (kind == ${HALVES}) return r > n.x ? B : A;
      if (kind == ${MARL}) return mix(A, B, smoothstep(.35, .6, hash(id * 1.7 + 3.) * .5 + ply * .5));
      if (kind == ${PINS}) return mod(id.x, n.x) < 1. ? B : A;
      if (kind == ${ZIGZAG}) return mod(r + abs(mod(id.x, n.x) - n.x * .5), n.y * 2.) < n.y ? A : B;
      return A;
    }
    // ---- loose hairs: short bent lines, one or two to a cell
    float hairs(vec2 p, float cell, float seed) { vec2 c = floor(p / cell); float s = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 i = c + vec2(x, y), h = hash2(i + seed), k = hash2(i + seed + 51.); vec2 d = p - (i + h) * cell; float a = k.x * 2. * PI; d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d; d.y += (k.y - .5) * 9. / cell * .22 * d.x * d.x; float w = .0011; s = max(s, smoothstep(w + px * .8, w * .3, abs(d.y)) * smoothstep(cell * .85, cell * .4, abs(d.x)) * w / max(w, px * .7)); } return s; }
    // ---- two needles, one with the stitches on it; x across the needle, y how far inside, z which
    vec3 needle(vec2 p) { const float R = .034; vec2 a = p - vec2(-.5, .11), b = mat2(.978, -.208, .208, .978) * (p - vec2(-.74, .17)); float da = R - length(vec2(max(abs(a.x) - .95, 0.) * .45, a.y)), db = R - length(vec2(max(abs(b.x) - .88, 0.) * .45, b.y)); return da > db || da > 0. ? vec3(a.y / R, da, 0.) : vec3(b.y / R, db, 1.); }
    // ---- the name tape. at: 0 to 1 over it. Gives colour, and in w how much of it is there.
    vec4 tape(vec2 at, vec2 size, int n, out float H) {
      vec2 d = (.5 - abs(at - .5)) * size; float in_ = min(d.x, d.y); in_ += (vn(at * vec2(60., 24.)) - .5) * .004; vec2 threads = vec2(210., 84.); vec2 c = at * threads; float fine = clamp((size.x / threads.x / px - 1.2) / 2.5, 0., 1.);
      vec2 snap = (floor(c) + .5) / threads, uv = mix(at, vec2(at.x + (hash(floor(c.yy)) - .5) * .0012, snap.y), fine * .85); float ink;
      if (n < 6) { uv.y = (float(n) + clamp(uv.y, .01, .99)) / 6.; ink = texture(big, uv).r; } else { int k = n - 6; uv = (vec2(k % 16, k / 16) + clamp(uv, .02, .98)) / vec2(16., 51.); ink = texture(small, uv).r; }
      ink = smoothstep(.35, .65, ink) * .98; float weft = sin(c.y * PI * 2.) * .5 + .5, warp = sin(c.x * PI * 2. + PI * floor(c.y)) * .5 + .5;
      vec3 k = mix(vec3(.74, .71, .63), vec3(.44, .012, .018), ink) * (1. - fine * .22 * (1. - weft) - fine * .10 * warp * (1. - ink)) * (.95 + .1 * vn(c * vec2(.05, 1.)));
      H = .016 * smoothstep(-.002, .010, in_) + fine * .0009 * weft + .0012 * ink * fine;
      // Sewn on along the edge, by hand.
      vec2 e = d; float run = e.x < e.y ? at.y * size.y : at.x * size.x, off = abs(in_ - .022), beat = run / .046 + hash(vec2(float(n), e.x < e.y ? 1. : 2.)); float st = smoothstep(.0065 + px * .5, .0045 - px * .3, off + (hash(vec2(floor(beat), float(n))) - .5) * .004) * smoothstep(.30, .36, .66 - abs(fract(beat) - .5) * 1. ) * step(abs(fract(beat) - .5), .33);
      k = mix(k, vec3(.52, .018, .024) * (.75 + .5 * sin(run * 700.) * fine * .4), st); H += st * .006; k *= 1. - .55 * smoothstep(.0075, .003, length(vec2((abs(fract(beat) - .5) - .345) * .046, off))) * (1. - st) * fine;
      return vec4(k, smoothstep(-px * .7, px * .7, in_));
    }
    const vec3 SUN = vec3(-.58, -.56, .59);
    vec3 lamp(vec3 n, float open, vec3 paint, float fuzz) { float c = dot(n, SUN), soft_ = .18 + .17 * min(fuzz, 1.), wrap = max((c + soft_) / (1. + soft_), 0.); vec3 light = vec3(1.78, 1.67, 1.50) * wrap * mix(.55, 1., open) + vec3(.30, .36, .44) * open * (.6 + .4 * n.z); return paint * light + fuzz * pow(1. - clamp(n.z, 0., 1.), 2.) * (paint * .6 + .03) * light; }
    // The yarn that runs away from the needles, as a curve y(x).
    float run(float x) { return .02 + .52 * smoothstep(0., 1.3, x) + .10 * sin(x * 1.7 + .6) * smoothstep(.3, 1.5, x) - .16 * smoothstep(2., 6., x); }
    vec4 strand(vec2 p, float R) { float y = run(p.x), g = (run(p.x + .01) - y) / .01, k = 1. / sqrt(1. + g * g), d = (p.y - y) * k; return vec4(d / R, k, g, step(-.02, p.x)); }
    float dark(float d, float soft_) { return smoothstep(-soft_, soft_, d); }
    void main() {
      vec2 q = p; float tall = 1.;
      if (part == ${SHADOW} || part == ${FLAPSHADE}) {
        float hi = .055 + lift * .55, wide = .035 + lift * .16; vec2 o = q - sun2 * hi, n = q - sun2 * .018;
        if (part == ${FLAPSHADE}) { float yf = -LEG + .27, k = cos(fold); o = q - sun2 * (.03 + .16 * sin(fold)); if (k > -.05) discard; if (o.y < yf) discard; o.y = yf + (o.y - yf) / k; float d = lie(o).in_; float in_ = lie(q).in_; colour = vec4(0, 0, 0, .55 * dark(d, .03) * step(0., in_)); return; }
        float d1, d2; { Lie l = lie(o); d1 = l.in_; if (S[6].z > .5) d1 = max(min(d1, .10 - o.y), needle(o).y); else if (fold > .01) d1 = min(d1, o.y + LEG - .27); l = lie(n); d2 = l.in_; if (S[6].z > .5) d2 = max(min(d2, .10 - n.y), needle(n).y); else if (fold > .01) d2 = min(d2, n.y + LEG - .27); }
        float a = .62 / (1. + lift * .5) * dark(d1, wide), b = .55 * dark(d2 + .012, .03) * exp(-lift * 14.), c = .22 * smoothstep(-.20 - lift * .2, .1, d1) / (1. + lift); colour = vec4(vec3(.004, .010, .022) * 1., 1.) * (1. - (1. - a) * (1. - b) * (1. - c)); return;
      }
      if (part == ${TAIL} || part == ${TAILSHADE}) {
        const float R = .0165; if (part == ${TAILSHADE}) { vec4 s = strand(q - sun2 * .018, R); colour = vec4(0, 0, 0, .6 * smoothstep(1.9, .3, abs(s.x)) * s.w); return; }
        vec4 s = strand(q, R); float hr = hairs(q, .05, 5.) * smoothstep(3.4, 1.2, abs(s.x)) * .5; float a = smoothstep(1. + px / R, 1. - px / R, abs(s.x)); if (a + hr < .004) discard;
        float x = clamp(s.x, -1., 1.), tw = q.x / s.y / R * .30 + x * .55, ply = abs(sin(PI * tw)); vec3 n = normalize(vec3(-s.z * s.y * x, s.y * x, sqrt(1.02 - x * x)) + .5 * vec3(cos(PI * tw), 0, 0) * (1. - ply)); vec3 c = lamp(n, .55 + .45 * ply, S[0].rgb * (.85 + .3 * vn(vec2(tw * 9., x * 7.))), 1.); colour = vec4(c, 1.) * max(a, hr) * s.w; return;
      }
      if (part >= ${SIGN}) { vec2 size = vec2(2., .813), at = (q + size * .5) / size; float H; if (part == ${SIGNSHADE}) { vec2 d = abs(q - sun2 * .035) - size * .5; colour = vec4(0, 0, 0, .55 * smoothstep(.04, -.03, max(d.x, d.y))); return; } vec4 k = tape(at, size, 5, H); colour = vec4(lamp(normalize(vec3((vn(q * 3.) - .5) * .1, (vn(q * 3. + 8.) - .5) * .1, 1.)), 1., k.rgb, 0.), 1.) * k.a; return; }

      float yf = -LEG + .27, tip = 1.; if (part == ${FLAP}) { float k = cos(fold); if (abs(k) < .03) discard; tall = k; q.y = yf + (q.y - yf) / k; if (q.y > yf) discard; tip = (.62 + .38 * abs(k)) * (.55 + .45 * smoothstep(0., .055, yf - q.y)); }
      else if (fold > .01 && q.y < yf) discard;
      Lie o = lie(q); vec2 id; float D = amount(), close_ = clamp((.0065 - px) / .004, 0., 1.);
      bool raw = S[6].z > .5; float edge = o.in_; if (raw) edge = min(edge, .10 - q.y);
      float rough = (vn(q * 46.) - .5) * .010 + .004 * sin(o.s.y * 2. * PI) * D; edge += rough; float a = smoothstep(-px * .8, px * .8, edge);
      float hr = close_ > 0. ? close_ * max(hairs(q, .075, S[4].w), hairs(q + 3.3, .05, S[4].w + 7.)) : 0.; hr *= smoothstep(-.055, -.02, raw ? min(o.in_, .10 - q.y) : o.in_) * .8;
      vec3 paint, n; float open = 1., H = 0.;
      // The mend: two layers of yarn, over and under, in the first colour that came to hand.
      if (a + hr > .003) {
        vec4 k = stitch(o.s, id); paint = dyed(id, o, k.y); float E = max(px * .8, .0016); vec2 e = vec2(E, 0); H = height(q, o); n = normalize(vec3(H - height(q + e, lie(q + e)), H - height(q + e.yx, lie(q + e.yx)), E * 1.)); if (part == ${FLAP}) n.y *= sign(tall);
        float lean = k.w * 1. + k.z * 2.4, fibre = vn(vec2(k.z * 4. + id.x * 3.1, lean * 9. + id.y * 5.3)) * .5 + .5 * vn(vec2(k.z * 7. + id.x * 9.1, lean * 26. + id.y * 2.3)), tone = hash(id + 77.); vec3 fine = paint * (1. + D * (mix(.34, .85, close_) * (fibre - .5) + .10 * (tone - .5))) * (1. + .10 * (vn(vec2(id.y * .21, S[4].w)) - .5));
        paint = fine; open = mix(.80, .22 + .78 * smoothstep(.12, .80, k.x) * (.58 + .42 * k.y), D); if (o.reg == 3.) open *= mix(.55, 1., ribbed(o.s.x)); open *= mix(.55, 1., smoothstep(0., .10, o.in_)); if (o.reg == 1.) open *= 1. - .35 * smoothstep(.022, .004, abs(-q.x - o.q.y)) * smoothstep(.36, .46, -q.x);
        if (S[5].w > .5) { vec2 m = (q - vec2(.38, .52)) / vec2(.19, .17); float r = length(m) + .12 * (vn(q * 14.) - .5); if (r < 1.) { vec2 g = (q - .3) * 34.; vec2 f = fract(g) * 2. - 1.; bool over = mod(floor(g.x) + floor(g.y), 2.) < 1.; float across = over ? f.y : f.x, along = over ? f.x : f.y, h = sqrt(max(0., 1. - across * across)) * (1. - .5 * along * along); paint = S[2].rgb * (.8 + .4 * vn(g * 5.)); vec2 t = over ? vec2(-along, across) : vec2(across, -along); n = normalize(vec3(mix(n.xy, t * .7, D), 1.)); open = mix(.8, .35 + .65 * h, D); } }
        // Dye catches the light on the hairs, not in the hollows.
        n = normalize(n + close_ * .35 * vec3(fibre - .5, .5 - fibre, 0.)); vec3 c = lamp(n, open, paint, 1.) * tip;
        // The name.
        if (part == ${SOCK}) { vec2 size = vec2(.86, .3495), mid = vec2(-.5 + S[6].y * .016, -.98); float tilt = (hash(vec2(float(which), 4.)) - .5) * .06; vec2 l = q - mid; l = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * l; float far = max(abs(l.x) - size.x * .5, abs(l.y) - size.y * .5); vec2 l2 = l - sun2 * .016; float far2 = max(abs(l2.x) - size.x * .5, abs(l2.y) - size.y * .5); c *= 1. - .55 * smoothstep(.018, -.004, far2); c *= 1. - .25 * smoothstep(.05, 0., far);
          if (far < .01) { float h0, h1, h2; vec2 at = l / size + .5; int no = int(S[6].w + .5); vec4 k = tape(at, size, no, h0); float E = max(px, .0018); tape(at + vec2(E, 0) / size, size, no, h1); tape(at + vec2(0, E) / size, size, no, h2); vec3 nb = vec3(H - height(q + vec2(.03, 0), lie(q + vec2(.03, 0))), H - height(q + vec2(0, .03), lie(q + vec2(0, .03))), .03); nb.xy *= .25; nb.xy += vec2(vn(l * 9. + S[4].w) - .5, vn(l * 9. + S[4].w + 5.) - .5) * .012; vec3 nt = normalize(normalize(nb) + vec3(h0 - h1, h0 - h2, 0) / E * .8); c = mix(c, lamp(nt, 1., k.rgb, .1), k.a); hr *= 1. - .92 * k.a; } }
        c = mix(c, (paint * .8 + .10) * vec3(1.5, 1.45, 1.35), hr * .42 * a); colour = mix(vec4((paint * .8 + .06) * vec3(1.3, 1.25, 1.15), 1.) * hr * .55, vec4(c, 1.), a);
      } else colour = vec4(0);
      // Not finished: the stitches wait on a needle.
      if (raw && part == ${SOCK}) {
        const float R = .034; vec2 c = q - vec2(-.5, .11); vec3 rod = needle(q); float na = smoothstep(-px, px, rod.y) * (rod.z > .5 ? (1. - step(0., o.in_) * step(q.y, .10)) : 1.);
        if (na > 0.) { float x = clamp(rod.x, -1., 1.); vec3 m = normalize(vec3(0, x, sqrt(max(1. - x * x, 0.)) + .05)); vec3 steel = lamp(m, 1., vec3(.50, .030, .026), 0.) + .8 * pow(max(dot(m, normalize(vec3(0, -.42, .9))), 0.), 60.); if (rod.z > .5) steel *= 1. - .6 * smoothstep(.055, .0, abs(c.y - .02) - R); colour = mix(colour, vec4(steel, 1.), na); }
        // Each loop goes up over it.
        float u = o.s.x, f = (fract(u) - .5) * 2., w = f + .35 * sin(c.y / R * 1.1), lp = abs(w) / .50; if (o.in_ > .012 && abs(c.y) < R * 1.45) { float la = smoothstep(1. + px * ACROSS * 2.5, 1. - px * ACROSS * 2.5, lp) * smoothstep(R * 1.45, R * 1.3, abs(c.y)); float x = clamp(w / .5, -1., 1.), tw = abs(sin(PI * (c.y / R * .8 + x * .4))); vec3 m = normalize(vec3(x * .8, c.y / R * .75, sqrt(max(1.05 - x * x, .05)))); vec3 y = lamp(m, .5 + .5 * tw, S[0].rgb, 1.); colour.rgb *= 1. - .5 * smoothstep(1.5, .9, lp) * (1. - la); colour = mix(colour, vec4(y, 1.), la); }
      }
    }`;
const GROUND_V = HEAD + `uniform vec2 shake; out vec2 at; void main() { vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); at = c; gl_Position = vec4(c * 2. - 1., 0, 1); }`;
const GROUND_F = HEAD + `in vec2 at; out vec4 colour; uniform vec3 cam, still; uniform vec2 shake, screen; uniform sampler2D words; uniform vec3 blue;
    void main() { vec2 q = (vec2(at.x, 1. - at.y) - .5) * screen - shake, w = q / cam.z + cam.xy; float px = 1. / cam.z;
      float f = fbm(w * .07) - .47, nap = 0.; vec3 c = blue * (1. + .20 * f); float near = clamp((.012 - px) / .008, 0., 1.);
      // Felt: short hairs pressed flat, in every direction.
      if (near > 0.) { float a = vn(w * vec2(38., 190.) + 3. * vn(w * 9.)), b = vn(mat2(.6, .8, -.8, .6) * w * vec2(42., 210.)), d = vn(mat2(-.7, .7, -.7, -.7) * w * vec2(30., 170.)); nap = max(max(a, b), d) - .72 + .5 * (vn(w * 16.) - .5); c *= 1. + near * .30 * nap; }
      vec2 uv = ((w - still.xy) * still.z / screen) + .5; float ink = uv == clamp(uv, 0., 1.) ? texture(words, vec2(uv.x, uv.y)).r : 0.; c = mix(c, vec3(.012, .016, .040) * (1. + near * .5 * nap), smoothstep(.05, .95, ink) * .96);
      colour = vec4(c, 1); }`;
const LAST_F = HEAD + `in vec2 at; out vec4 colour; uniform sampler2D film; uniform float seed; uniform vec2 screen;
    void main() { vec2 c = at - .5; vec3 v = texture(film, at).rgb; vec3 glow = vec3(0); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = 3. + float(i) * 2.2; glow += max(texture(film, at + vec2(cos(a), sin(a)) * r / screen).rgb - .55, 0.); } v += glow / 12. * vec3(.16, .11, .09);
      v *= 1.04 - .16 * at.x * 1. + .10 * (at.y - .5); v *= 1. - .55 * dot(c, c); v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2)); float g = dot(v, vec3(.3, .6, .1)); v = mix(vec3(g), v, .90);
      vec2 p = at * screen; float n = hash(p * .73 + seed * 91.7) + hash(floor(p / 2.) + seed * 37.1) - 1.; colour = vec4(.020 + .955 * (v + n * .036 * (.3 + 2. * g * (1. - g))), 1); }`;

function program(v, f) { const p = gl.createProgram(); for (const [kind, code] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const at = {}; return Object.assign(p, { at: (n) => at[n] ??= gl.getUniformLocation(p, n) }); }
const knit = program(KNIT_V, KNIT_F), ground = program(GROUND_V, GROUND_F), last = program(GROUND_V, LAST_F);
function picture(unit, inner, w, h, format, type, data, filter = gl.LINEAR) { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (data instanceof HTMLCanvasElement) gl.texImage2D(gl.TEXTURE_2D, 0, inner, format, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, format, type, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
const sharp = () => { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
// Units: 0 styles, 1 small names, 2 large names, 3 words, 4 one look, 5 all looks added.
{
  const S = new Float32Array(CUSTOMERS * 28), HEROES = [JON, WORK, SENIOR, JUNIOR, TEST];
  socks.forEach((s, i) => S.set([...s.main, s.kind, ...s.second, s.p[0], ...s.third, s.p[1], ...s.heel, 0, ...s.toe, s.seed, ...s.cuff, s.mended, s.bend, s.curl, s.unfinished ?? 0, HEROES.includes(i) ? HEROES.indexOf(i) : 6 + i], i * 28));
  picture(0, gl.RGBA32F, 7, CUSTOMERS, gl.RGBA, gl.FLOAT, S, gl.NEAREST);
}
const LOOK = picture(4, gl.RGBA16F, W, H, gl.RGBA, gl.HALF_FLOAT, null), ALL = picture(5, gl.RGBA16F, W, H, gl.RGBA, gl.HALF_FLOAT, null, gl.LINEAR);
const buffer = (t) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; };
const all = buffer(ALL), look = buffer(LOOK), bare = gl.createVertexArray(), crowd = gl.createVertexArray(), list = gl.createBuffer();
gl.bindVertexArray(crowd); gl.bindBuffer(gl.ARRAY_BUFFER, list); for (const k of [0, 1]) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 32, k * 16); gl.vertexAttribDivisor(k, 1); }
const add = program(GROUND_V, HEAD + `in vec2 at; out vec4 colour; uniform sampler2D film; uniform float share; void main() { colour = vec4(texture(film, at).rgb * share, share); }`);

// Everybody who can be seen, lowest first, each after its own shadow.
function crowdAt(t, cam) {
  const seen = [], wide = W / 2 / cam.s, high = H / 2 / cam.s, turned = Math.PI * soft(ramp(t, FOLD, FOLD + .55));
  for (let i = 0; i < CUSTOMERS; i++) { const l = lies(i, t); if (Math.abs(l.x - cam.x) > wide + 2.6 + l.z || Math.abs(l.y - cam.y) > high + 2.6 + l.z || (i === WORK && t >= SON)) continue; seen.push([l, i]); }
  seen.sort((a, b) => a[0].z - b[0].z || a[1] - b[1]); if (t > UNDER - .3) { const w = seen.findIndex((s) => s[1] === WORK), j = seen.findIndex((s) => s[1] === JON); if (w > j && j >= 0) { const [one] = seen.splice(w, 1); seen.splice(j, 0, one); } }
  const data = []; for (const [l, i] of seen) {
    const at = [l.x, l.y, l.turn, l.size], fold = i === JON ? turned : 0, put = (part) => data.push(...at, l.z, i, part, fold);
    if (i === TEST) { put(TAILSHADE); put(TAIL); } put(SHADOW); put(SOCK); if (fold > .01) { put(FLAPSHADE); put(FLAP); }
  }
  const sign = t >= SORT && t < PAIR ? [6.2, 3.0, 0, 5.9] : t >= WHOLE && t < END ? [6.2, 8.4, 0, 5.9] : null; if (sign) for (const part of [SIGNSHADE, SIGN]) data.push(...sign, 0, 0, part, 0);
  return new Float32Array(data);
}
// How long the shutter is open, in frames. On the way it stays open longer, so that a thousand bright and dark things rush past as one soft streak and nothing flickers.
const hump = (t, a, b) => Math.sin(Math.PI * ramp(t, a, b)) ** .5;
const open = (t) => .5 + Math.max(2 * hump(t, UP, WIDE), 1.5 * hump(t, SORT, DOWN), 2 * hump(t, DOWN, PAIR));
const BLUE = linear("#74b0cf").map((v) => v * .92);
let ready = false;
function setUp() { const { small, big } = labels(); picture(1, gl.R8, 0, 0, gl.RED, gl.UNSIGNED_BYTE, small.canvas); sharp(); picture(2, gl.R8, 0, 0, gl.RED, gl.UNSIGNED_BYTE, big.canvas); sharp(); picture(3, gl.R8, 0, 0, gl.RED, gl.UNSIGNED_BYTE, words.canvas); small.canvas.width = big.canvas.width = 1; ready = true; }
const fonts = Promise.all([400, 700, 900].map((w) => document.fonts.load(`${w} 40px ${FACE}`)));
stage.draw(async (t) => {
  if (!ready) { await fonts; setUp(); }
  const cam = camera(t); write(t, cam); gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, words.canvas);
  gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, all); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  // Plain pictures added up, twelve and more: smooth edges, and the open shutter.
  const shutter = open(t), LOOKS = Math.round(9 + 6 * shutter);
  for (let k = 0; k < LOOKS; k++) {
    const m = t + k / LOOKS * shutter / stage.fps, c = camera(m), shake = [(k * .7548777 + .25) % 1 - .5, (k * .5698403 + .25) % 1 - .5].map((v) => v * 1.3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, look); gl.disable(gl.BLEND); gl.useProgram(ground); gl.bindVertexArray(bare); gl.uniform3f(ground.at("cam"), c.x, c.y, c.s); gl.uniform3f(ground.at("still"), cam.x, cam.y, cam.s); gl.uniform2f(ground.at("shake"), ...shake); gl.uniform2f(ground.at("screen"), W, H); gl.uniform1i(ground.at("words"), 3); gl.uniform3f(ground.at("blue"), ...BLUE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const data = crowdAt(m, c); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(knit); gl.bindVertexArray(crowd); gl.bindBuffer(gl.ARRAY_BUFFER, list); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW); gl.uniform3f(knit.at("cam"), c.x, c.y, c.s); gl.uniform2f(knit.at("shake"), ...shake); gl.uniform2f(knit.at("screen"), W, H); gl.uniform1i(knit.at("style"), 0); gl.uniform1i(knit.at("small"), 1); gl.uniform1i(knit.at("big"), 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, data.length / 8);
    gl.bindFramebuffer(gl.FRAMEBUFFER, all); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(add); gl.bindVertexArray(bare); gl.uniform1i(add.at("film"), 4); gl.uniform1f(add.at("share"), 1 / LOOKS); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); gl.useProgram(last); gl.uniform1i(last.at("film"), 5); gl.uniform2f(last.at("screen"), W, H); gl.uniform1f(last.at("seed"), Math.floor(t * stage.fps + .01) % 97 + 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card went away");
  const dot = new Uint8Array(4); gl.readPixels(8, 8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[0] + dot[1] + dot[2] < 9) throw new Error("a frame came out black");
});
