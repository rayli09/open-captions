// ---- The window: change this first ----
// The clocks: which case (`CASES`), place (metres from the middle of the pane; the wall is .62 behind it), size, the
// time it stopped at, how its face looks, and what the case is painted with, if not left as photographed.
const CLOCKS = [
  ["station", 1.15, .36, -.62, .30, "8:14", "station"],
  ["box", .30, -.315, -.42, .107, "10:10", "new", [.80, .10, .042]], ["box", .56, -.315, -.42, .107, "10:10", "new", [.95, .56, .09]], ["box", .82, -.315, -.42, .107, "10:10", "new", [.055, .33, .38]], ["box", 1.08, -.315, -.42, .107, "10:10", "new"], ["box", 1.34, -.315, -.42, .107, "10:10", "new", [.80, .10, .042]],
  ["cuckoo", -.28, .40, -.62, .17, "12:00", "cuckoo"],
  ["school", -1.30, .48, -.62, .20, "3:20", "school"],
  ["kitchen", -1.32, -.14, -.62, .17, "6:05", "kitchen"],
  ["sunburst", -.33, -.34, -.62, .125, "11:59", "dance"],
  ["alarm", -1.42, -.75, -.36, .085, "2:40", "alarm"],
  ["station", -.80, .17, -.62, .08, "4:47", "plain", [1.2, 1.6, 2.6]], ["brass", 1.54, .67, -.62, .11, "1:33", "roman"], ["wood", 1.54, .06, -.62, .09, "7:26", "plain"], ["box", .16, -.759, -.30, .09, "9:41", "plain", [.55, .62, .46]],
  ["mantel", .78, -.711, -.34, .115, "5:52", "roman"], ["alarm", 1.36, -.75, -.30, .085, "7:00", "alarm", [1.3, .13, .09]], ["mantel", -.44, -.711, -.32, .115, "10:38", "roman", [1.7, 1.0, .62]], ["brass", -1.56, .16, -.62, .07, "2:09", "roman", [2.0, 2.1, 2.1]],
];
// The photographs of the cases lie on one sheet, cases.webp, and shapes.webp says how far it is to each one's edge.
// For each: the middle of its dial, pixels to one r, the dial's radius and that of the ring round it (in r), its cell.
const SHEET = [2048, 2728], CASES = {
  station: [1132.0, 1411.9, 400, 0.768, 0.8, 688, 962, 1576, 1850],
  box: [1780.0, 1167.5, 160, 0.72, 0.83, 1576, 962, 1984, 1373],
  cuckoo: [356.2, 2387.3, 260, 0.521, 0.6, 0, 1850, 711, 2726],
  school: [343.6, 340.1, 300, 0.669, 0.81, 0, 0, 688, 974],
  sunburst: [1170.0, 481.5, 190, 0.85, 1.0, 688, 0, 1651, 962],
  alarm: [255.8, 1366.9, 210, 0.867, 0.98, 0, 974, 511, 1657],
  mantel: [1650.3, 1993.1, 110, 0.679, 0.8, 1359, 1850, 1941, 2170],
  kitchen: [1034.4, 2173.1, 280, 0.764, 0.79, 711, 1850, 1359, 2498],
  brass: [1830.0, 676.7, 135, 0.655, 0.99, 1651, 498, 2009, 855],
  wood: [1745.0, 1542.0, 125, 0.779, 0.83, 1576, 1373, 1914, 1711],
};
const HANG = [1809.0, -261.1, 260, 1651, 0, 1950, 498];  // what hangs under the cuckoo
// The stops: hour of the day (24 and more is the next day), how long, which clock, what is written, where on the
// picture (left edge and middle line, 0 to 1) or, without a place, under the window; where the camera stands and
// looks (x, y, distance). `move`: seconds on the way to the next, more
// where many white faces pass by, which would flicker. `climb`: goes aside first and up only after this part of the
// way, so that the station's numerals do not race through the corner of the picture.
const STOPS = [
  { at: 7.4, long: 5.4, says: ["", "A stopped clock is right twice a day.", "This window has nineteen."], eye: [.10, .02, 5.5], look: [0, -.03] },
  { at: 8.2333, long: 3.7, clock: 0, says: ["8:14", "The one", "from the station."], x: .12, y: .47, eye: [.80, .32, .80], look: [.86, .32] },
  { at: 10.1667, long: 4.0, clock: 1, says: ["10:10", "The new ones.", "All of them at once."], x: .11, y: .28, eye: [.74, -.08, .86], look: [.76, -.10], move: 2.4, climb: .4 },
  { at: 12, long: 4.0, clock: 6, says: ["12:00", "The cuckoo.", "It says nothing."], x: .54, y: .44, eye: [.06, .34, .68], look: [.08, .30] },
  { at: 15.3333, long: 3.7, clock: 7, says: ["3:20", "The school clock.", "At last."], x: .50, y: .44, eye: [-1.02, .44, .56], look: [-.98, .40] },
  { at: 18.0833, long: 3.9, clock: 8, says: ["6:05", "The kitchen.", "Somebody dropped it."], x: .50, y: .52, eye: [-1.06, -.13, .52], look: [-1.02, -.15] },
  { at: 20.2333, long: 3.5, clock: 0, says: ["8:14", "The station,", "again."], x: .12, y: .47, eye: [.80, .32, .80], look: [.86, .32] },
  { at: 21.6, long: 3.8, says: ["", "He has gone home.", "He leaves the light on for them."], eye: [-.05, .0, 5.9], look: [.02, -.16] },
  { at: 23.9833, long: 4.0, clock: 9, says: ["11:59", "The dance hall.", "One more minute."], x: .07, y: .47, eye: [-.60, -.30, .62], look: [-.58, -.33] },
  { at: 26.6667, long: 4.6, clock: 10, says: ["2:40", "Nobody sees", "this one."], x: .47, y: .40, eye: [-1.24, -.60, .34], look: [-1.22, -.69] },
  { at: 33, long: 6.4, says: ["", "At nine he comes in and winds them.", ""], eye: [0, 0, 5.35], look: [0, -.03] },
];
const LAST = { long: 6.4, says: ["", "Now they all run.", "None of them is right."], eye: [-.06, -.02, 5.15], look: [0, -.04] };
const MOVE = 1.75, BEGIN = 1.0, SIGN = "CLOCKS", GLASS = "OPEN AT NINE";

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * p * (p * (6 * p - 15) + 10); };
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
{ let t = BEGIN; for (const s of STOPS) { s.from = t; s.to = t += s.long; t += s.move ??= MOVE; } LAST.from = t; LAST.to = t + LAST.long; LAST.at = 33.05; }
const ALL = [...STOPS, LAST], NINE = STOPS.at(-1), END = LAST.to + .9;
// The hour: nearly stands at a stop (a minute goes by), and runs between them.
function hour(t) { for (let i = 0; i < ALL.length; i++) { const s = ALL[i], next = ALL[i + 1], slow = i === 0 ? .30 : 1 / 60; if (t < s.to || !next) return s.at + slow * clamp((t - s.from) / s.long); if (t < next.from) return mix(s.at + slow, next.at, soft((t - s.to) / s.move)); } }
const read = (text) => { const [h, m] = text.split(":").map(Number); return h % 12 + m / 60; };

// ---- The faces: what is printed on every dial once, large, as it has worn; the hands on a sheet of their own, as they stand above it ----
const CELL = 800, CELL2 = 512;
const paper = (cell) => { const g = document.createElement("canvas").getContext("2d"); g.canvas.width = cell * 5; g.canvas.height = cell * 4; return g; }, sheet = paper(CELL), over = paper(CELL2);
// `by`: a name on the dial; `old`: how many years show in the print. The dials themselves are photographs of empty ones.
const LOOK = {
  station: { ink: "#171612", font: "700 74px Futura", at: 163, marks: "bars", hands: "bar", second: "#b3261a", old: .45, by: ["NORTH LINE", 84, "600 15px Futura"] }, new: { ink: "#23211d", font: "500 62px Futura", at: 176, marks: "dots", hands: "thin", second: "#d8421f", four: true, old: .06, by: ["Eight Days", 88, "italic 600 21px Hoefler Text"] },
  cuckoo: { ink: "#e6d6b2", font: "700 54px Hoefler Text", at: 184, marks: "none", hands: "leaf", roman: true, old: .5, bone: true }, school: { ink: "#1b1712", font: "600 58px Hoefler Text", at: 188, marks: "track", hands: "spade", roman: true, old: 1, by: ["Weldon & Daughter", -84, "italic 600 23px Hoefler Text"] },
  kitchen: { ink: "#1e3a5c", font: "700 60px Avenir Next", at: 180, marks: "track", hands: "bar", old: .6 }, dance: { ink: "#e2bd72", font: "500 62px Didot", at: 178, marks: "dots", hands: "thin", four: true, second: "#e2bd72", old: .3 },
  alarm: { ink: "#1c1a16", font: "700 62px Futura", at: 176, marks: "track", hands: "spade", old: .8, by: ["REPEAT", -84, "600 14px Futura"] }, plain: { ink: "#24272a", font: "500 68px Avenir Next", at: 172, marks: "bars", hands: "bar", four: true, old: .4 }, roman: { ink: "#1d1712", font: "600 56px Hoefler Text", at: 188, marks: "track", hands: "spade", roman: true, old: .9 },
};
const ROMAN = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const onto = (g, cell, i, draw) => { g.save(); g.translate((i % 5 + .5) * cell, (Math.floor(i / 5) + .5) * cell); g.scale(cell / 512, cell / 512); g.beginPath(); g.rect(-256, -256, 512, 512); g.clip(); draw(LOOK[CLOCKS[i][6]]); g.restore(); };
const dial = (i) => onto(sheet, CELL, i, (L) => {
  const g = sheet, own = (k) => hash(i * 31 + 5, k), on = (k, far = 250) => { const a = own(k) * 6.283, r = far * Math.sqrt(own(k + 900)); return [Math.cos(a) * r, Math.sin(a) * r]; };
  // Print.
  g.fillStyle = g.strokeStyle = L.ink; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 0; k < 60; k++) { g.save(); g.rotate(k * Math.PI / 30); const five = k % 5 === 0; if (L.marks === "bars") { if (five) g.fillRect(-7, -238, 14, 34); else g.fillRect(-2, -238, 4, 16); } else if (L.marks === "track") { g.fillRect(-1.2, -240, 2.4, 15); if (five) g.fillRect(-3.6, -240, 7.2, 15); } else if (L.marks === "dots") { g.beginPath(); g.arc(0, -226, five ? 7 : 2.4, 0, 7); g.fill(); } g.restore(); }
  if (L.marks === "track") { g.lineWidth = 2; for (const r of [240, 225]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } }
  for (let k = 0; k < 12; k++) { if (L.four && k % 3) continue; const a = k * Math.PI / 6; g.save(); g.font = L.font; g.translate(Math.sin(a) * L.at, -Math.cos(a) * L.at); if (L.roman) { g.rotate(a); g.scale(k === 8 || k === 7 ? .76 : .9, 1); } const n = L.roman ? ROMAN[k] : String(k || 12); if (L.bone) { g.fillStyle = "rgba(0,0,0,.65)"; g.fillText(n, 3, 9); g.fillStyle = "#a88f62"; g.fillText(n, 1, 6.5); g.fillStyle = L.ink; } g.fillText(n, 0, 5); g.restore(); }
  if (L.by) { g.font = L.by[2]; g.letterSpacing = "1.5px"; g.globalAlpha = .82; g.fillText(L.by[0], 0, L.by[1]); g.globalAlpha = 1; g.letterSpacing = "0px"; }
  // Wear: the print has come away in specks.
  g.globalCompositeOperation = "destination-out"; for (let k = 0; k < 420 * L.old; k++) { const [x, y] = on(k + 2000, 244), r = .4 + 1.5 * own(k + 3000) ** 4; g.beginPath(); g.ellipse(x, y, r, r * (.6 + own(k)), own(k + 9), 0, 7); g.fill(); }
});
// Each hand is filed to a ridge: one half looks at the light, the other away.
const hands = (i, h, tick, lean) => onto(over, CELL2, i, (L) => {
  const g = over; g.clearRect(-256, -256, 512, 512); const steel = L.hands === "spade" ? "#1b2136" : L.ink, dark = LOOK[CLOCKS[i][6]].ink > "#8";
  const hand = (a, long, wide, kind) => { g.save(); g.rotate(a); const p = new Path2D(); if (kind === "bar") { p.moveTo(-wide * .7, 46); p.lineTo(-wide, -long * .1); p.lineTo(-wide * .62, -long); p.lineTo(wide * .62, -long); p.lineTo(wide, -long * .1); p.lineTo(wide * .7, 46); p.closePath(); } else if (kind === "thin") p.rect(-wide * .42, -long, wide * .84, long + 30); else if (kind === "leaf") { p.moveTo(0, 24); p.quadraticCurveTo(-wide * 1.8, -long * .55, 0, -long); p.quadraticCurveTo(wide * 1.8, -long * .55, 0, 24); } else { p.moveTo(-wide * .32, 24); p.lineTo(-wide * .32, -long * .60); p.bezierCurveTo(-wide * 2.2, -long * .62, -wide * 1.5, -long * .82, 0, -long); p.bezierCurveTo(wide * 1.5, -long * .82, wide * 2.2, -long * .62, wide * .32, -long * .60); p.lineTo(wide * .32, 24); p.closePath(); }
    g.fillStyle = steel; g.fill(p); g.clip(p); const lit = (Math.cos(a) * lean[0] * -1 + Math.sin(a) * -lean[1]) , side = lit > 0 ? 1 : -1, much = Math.min(1, Math.abs(lit) + .25); g.fillStyle = dark ? `rgba(60,30,8,${.45 * much})` : `rgba(150,170,205,${.17 * much})`; g.fillRect(dark ? (side > 0 ? -40 : 0) : (side > 0 ? 0 : -40), -260, 40, 320); g.fillStyle = `rgba(255,248,230,${.34 * much})`; g.fillRect(-.7, -260, 1.4, 320); g.restore(); };
  hand(h / 12 * Math.PI * 2, 128, 13, L.hands); hand(h % 1 * Math.PI * 2, 206, 10, L.hands);
  const cap = (r, c) => { const f = g.createRadialGradient(-lean[0] * r * .4, -lean[1] * r * .4, 0, 0, 0, r); f.addColorStop(0, "#fff6dc"); f.addColorStop(.35, c); f.addColorStop(1, "#120d08"); g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  if (L.second) { cap(15, L.ink); g.save(); g.rotate(tick * Math.PI / 30); g.fillStyle = L.second; g.fillRect(-2.6, -214, 5.2, 270); g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.restore(); cap(5, "#c9b48a"); } else cap(14, L.hands === "spade" ? "#b98f45" : L.ink);
});

// ---- What is written on the pane and over it ----
const words = document.createElement("canvas").getContext("2d"); words.canvas.width = 1600; words.canvas.height = 700;
const sign = document.createElement("canvas").getContext("2d"); sign.canvas.width = 3200; sign.canvas.height = 700;
{ const g = sign; g.textAlign = "center"; g.fillStyle = "#f00"; g.font = "900 250px Hoefler Text"; g.letterSpacing = "110px"; g.fillText(SIGN, 1655, 245); g.fillStyle = "#0f0"; g.font = "700 118px Hoefler Text"; g.letterSpacing = "34px"; g.fillText(GLASS, 1617, 560); g.fillRect(1617 - 610, 596, 1186, 5); g.globalCompositeOperation = "destination-over"; }
function letter(s, wet) {
  const g = words; g.clearRect(0, 0, 1600, 700); g.fillStyle = "#fff"; const [time, ...lines] = s.says; let y = 240;
  if (time) { g.textAlign = "left"; g.font = "700 262px 'Bodoni 72'"; g.letterSpacing = "2px"; g.fillText(time, 24, y); y += 150; g.font = "italic 700 122px Hoefler Text"; g.letterSpacing = "1px"; for (const l of lines) { g.fillText(l, 30, y); y += 142; } }
  else { g.textAlign = "center"; g.font = "italic 700 62px Hoefler Text"; g.letterSpacing = "2px"; lines.forEach((l, k) => g.fillText(l, 800, 372 + k * 78 + (lines[1] ? 0 : 38))); }
  // It is painted from left to right, line after line.
  if (wet < 1) { g.globalCompositeOperation = "destination-out"; const n = time ? 3 : 2, tops = time ? [0, 285, 430, 700] : [0, 392, 700]; for (let k = 0; k < n; k++) { const p = clamp(wet * (n + .6) - k * .8), x = -140 + p * 1900, f = g.createLinearGradient(x, 0, x + 130, 0); f.addColorStop(0, "rgba(0,0,0,0)"); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(0, tops[k], 1600, tops[k + 1] - tops[k]); } g.globalCompositeOperation = "source-over"; }
}

// The pictures: cases and the distance to their edges, wallpaper, the boards of the shelf and the bed, the shopfront.
const picked = Object.fromEntries(["cases.webp", "shapes.webp", "paper.jpg", "board.jpg", "front.jpg"].map((n) => { const im = new Image(); im.src = "assets/pictures/" + n; return [n.split(".")[0], im]; })), ready = Promise.all(Object.values(picked).map((im) => im.decode()));
const KINDS = Object.keys(CASES), N = CLOCKS.length, of = CLOCKS.map((c) => CASES[c[0]]), vec = (v) => v.map((x) => Number(x).toFixed(2)).join(", ");
const scene = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 }), picture = stage.shader(scene, `
    uniform sampler2D faces, hands, words, sign, cases, shapes, paper, board, front; uniform vec4 cel[${N}], lot[${N}]; uniform float rings[${N}]; uniform vec4 clk[${N}], hue[${N}], rect; uniform float kinds[${N}];
    uniform vec3 eye, ahead, eye2, ahead2, sun, sunny, sky, lampy, car, cary; uniform float under, inside, seed, fade, night, swing, said, h;
    const vec2 SHEET = vec2(${vec(SHEET)}); const vec4 HANGS = vec4(${vec(HANG.slice(0, 3))}, 0.), HANGL = vec4(${vec(HANG.slice(3))});
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec2 hash2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float slab(float d, float z, float a, float b, float r) { vec2 w = vec2(d + r, abs(z - (a + b) * .5) - (b - a) * .5 + r); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r; }
    // How deep a case is: where its face lies.
    float deep(int k, float r) { return r * (k == 1 || k == 6 ? .55 : k == 2 ? .62 : k == 4 ? .40 : k == 5 ? .50 : k == 7 ? .48 : .42); }
    // How far it is to the edge of a case, in r, from the sheet of distances (three steps of grey to a pixel).
    float edge(vec4 c, vec4 lot, vec2 p) { vec2 s = c.xy + vec2(p.x, -p.y) * c.z, k = clamp(s, lot.xy + 3., lot.zw - 3.); float d = (textureLod(shapes, k / SHEET, 0.).r * 255. - 128.) / 3.; return (d > 0. || k != s ? length(vec2(max(d, 0.), length(s - k))) : d) / c.z; }
    // Under the cuckoo the pendulum swings from inside the case; the two weights stay. x: 1 for the pendulum.
    vec3 hung(vec2 p) { vec2 w = p - vec2(-.03, -.8); w = vec2(w.x * cos(swing) + w.y * sin(swing), w.y * cos(swing) - w.x * sin(swing)) + vec2(-.03, -.8); return abs(w.x + .03) < .29 && p.y < 0. ? vec3(1., w) : vec3(0., p); }
    float hangs(vec3 q, float r, float z) { vec2 p = q.xy / r; vec3 a = hung(p); float mid = max(edge(HANGS, HANGL, vec2(clamp(a.y, -.32, .26), a.z)), abs(a.y + .03) - .29), out1 = max(edge(HANGS, HANGL, p), .27 - abs(p.x + .03)); return min(slab(mid * r, q.z, z * .36, z * .44, .001), slab(out1 * r, q.z, z * .52, z * .74, .003)); }
    // A case is its photograph's outline, as deep as the real thing: what stands back in it stands back here.
    float clockAt(vec3 q, int i, int k, float r) { float z = deep(k, r), l = length(q.xy), s = edge(cel[i], lot[i], q.xy / r) * r;
      if (k == 4) return min(slab(l - r * .99, q.z, 0., z, r * .10), slab(s, q.z, z * .28, z * .50, .0015));
      if (k == 5) return min(slab(l - r * .99, q.z, -z * .5, z, r * .10), slab(s, q.z, 0., z * .55, r * .05));
      if (k == 2) return min(slab(s, q.z, 0., z, .004), hangs(q, r, z));
      return slab(s, q.z, 0., z, k == 6 ? r * .05 : r * .09); }
    float clocks(vec3 p, out int id) { float d = 9.; id = -1; for (int i = 0; i < ${N}; i++) { vec3 q = p - clk[i].xyz; float r = clk[i].w; int k = int(kinds[i]); float wide = r * (k == 2 ? 3.2 : k == 4 ? 2.6 : k == 6 ? 2.6 : k == 3 ? 2.2 : 1.8), b = length(q) - wide; if (b > d) continue; if (b > r) { d = min(d, b); continue; } float e = clockAt(q, i, k, r); if (e < d) { d = e; id = i; } } return d; }
    // The shop: 1 wall, 2 wood of the bed and the shelf, 3 painted front, 4 gold letters over it, 5 pavement.
    float shop(vec3 p, out int m) { m = 1; float d = p.z + .62; float e = min(p.y + .85, 1.02 - p.y); e = min(e, 1.72 - abs(p.x)); if (p.z < .0) { if (e < d) { d = e; m = p.y < -.7 && p.y + .85 < 1.72 - abs(p.x) ? 2 : 1; } } else d = p.z + .015;  // the way in: never step over the pane
      float s = box(p - vec3(.86, -.435, -.47), vec3(.80, .012, .15), .003); if (s < d) { d = s; m = 2; }
      // The front: a frame round the pane, a board over it, panels under it.
      if (p.z > -.12) { vec2 q = abs(p.xy - vec2(0, .05)) - vec2(1.6, .90); float hole = max(q.x, q.y), f = max(-hole, abs(p.z - .02) - .05); float step1 = max(-(hole - .05), abs(p.z - .05) - .045); f = min(f, step1); float board = box(p - vec3(0, 1.20, .10), vec3(2.33, .17, .05), .006); f = min(f, board); f = min(f, box(p - vec3(0, 1.41, .13), vec3(2.49, .035, .12), .01)); f = min(f, box(p - vec3(0, -.93, .10), vec3(2.36, .03, .09), .008)); 
        f = min(f, box(vec3(abs(p.x) - 2.04, p.y + .24, p.z - .10), vec3(.29, 1.26, .05), .006)); f = max(f, -box(vec3(abs(p.x) - 2.05, p.y - .05, p.z - .15), vec3(.19, .87, .012), .004)); f = max(f, -box(p - vec3(0, -1.21, .09), vec3(1.62, .20, .025), .006)); if (f < d) { d = f; m = 3; }
        float g = p.y + 1.48; if (g < d) { d = g; m = 5; } }
      return d; }
    float world(vec3 p, out int m, out int id) { float d = shop(p, m); id = -1; if (p.z < .02) { int i; float c = clocks(p, i); if (c < d) { d = c; id = i; m = 0; } } return d; }
    float world(vec3 p) { int a, b; return world(p, a, b); }
    vec3 slope(vec3 p, float e) { vec2 k = vec2(1, -1); return normalize(k.xyy * world(p + k.xyy * e) + k.yyx * world(p + k.yyx * e) + k.yxy * world(p + k.yxy * e) + k.xxx * world(p + k.xxx * e)); }
    // What is painted on the pane, seen b metres out of focus: a shadow is softer the farther it falls.
    float paint(sampler2D what, vec2 u, float lod, vec2 o) { return .25 * (textureLod(what, u + o, lod).a + textureLod(what, u - o, lod).a + textureLod(what, u + vec2(o.x, -o.y), lod).a + textureLod(what, u + vec2(-o.x, o.y), lod).a); }
    vec4 pane(vec2 p, float b) { vec2 u = (p - rect.xy) / rect.zw, k = b / rect.zw * .32; float a = under < .5 && u.x > -.02 && u.x < 1.02 && u.y > -.02 && u.y < 1.02 ? paint(words, vec2(u.x, 1. - u.y), max(0., log2(b * 1600. / rect.z) - .2), k) * said : 0.; vec2 s = vec2(p.x / 3.2 + .5, .5 - (p.y - .985) / .7); float g = s.x > 0. && s.x < 1. && s.y > .58 && s.y < 1. ? paint(sign, s, max(0., log2(b * 1000.) - .2), b * vec2(.31, 1.43) * .32) : 0.; return vec4(a, g, 0, 0); }
    // Light from outside comes past the cases, through the pane, past what is written on it. k: the smaller the lamp, the harder its shadows.
    float reach(vec3 p, vec3 l, float far, float k) { float t = .006, res = 1.; for (int i = 0; i < 46; i++) { vec3 q = p + l * t; if (t > far) return res * res * (3. - 2. * res); if (q.z > .0 && p.z < 0.) break; if (q.z > .5) break; float d = world(q); if (d < .0004) return 0.; if (far > 3. || q.y < .72) res = min(res, k * d / t); t += max(d * .92, .0025); }
      if (p.z < 0. && l.z > 0.) { float way = -p.z / l.z, b = way / k * .9; vec2 g = p.xy + l.xy * way; vec2 q = abs(g - vec2(0, .05)) - vec2(1.6, .90); res *= smoothstep(b, -b, max(q.x, q.y) + b); if (res < .004) return 0.; vec4 w = pane(g, b); res *= 1. - max(w.x, w.y) * .92; } return res * res * (3. - 2. * res); }
    // The other side of the street, as the pane shows it.
    vec3 street(vec3 d) { float a = d.x / max(abs(d.z), .05), e = d.y / max(abs(d.z), .05); float house = floor(a * 1.7 + 40.), top = .42 + .34 * hash(vec2(house, 3.)), in1 = smoothstep(top + .02, top - .02, e); vec3 s = sky * (1.5 + .8 * clamp(e, 0., 1.)) * (.85 + .35 * fbm(vec2(a * .9 + h * .8, e * 1.2))); vec2 w = vec2(fract(a * 1.7 * 3.), fract(e * 5.5)); float win = smoothstep(.22, .28, w.x) * smoothstep(.78, .72, w.x) * smoothstep(.18, .25, w.y) * smoothstep(.82, .75, w.y); float on = step(.62, hash(floor(vec2(a * 5.1, e * 5.5)) + 7.)) * night; vec3 b = sky * mix(.42, .22, win) * (.6 + .7 * hash(vec2(house, 9.))) + vec3(1., .62, .26) * win * on * .22; return mix(s, b, in1); }
    // What a polished thing in the window sees: the street through the pane, the sun's haze and the lit pavement in it,
    // the dark inside of the front round the pane, the bulb over it, and behind itself the wall.
    vec3 about(vec3 p, vec3 r, float rough) {
      vec3 wall = vec3(.075, .13, .11) * (sky * .7 + sunny * max(sun.z, 0.) * .45 + lampy * .5 + vec3(1., .76, .46) * inside * .8) * .32; if (p.z > 0.) return r.z > 0. ? street(r) : wall;
      vec3 l = normalize(sun); float s = max(dot(r, l), 0.), wide = mix(60., 9., rough); vec3 bright = street(normalize(r + vec3(0, .06, 0))); bright += sunny * (pow(s, wide) * 1.1 + pow(s, 4.) * .16); bright = mix(bright, vec3(.17, .165, .15) * (sky + sunny * max(l.y, 0.) * .8 + lampy * .8), smoothstep(-.12 + rough * .3, -.20 - rough * .3, r.y));
      vec3 lp = normalize(vec3(-2.6, 2.3, 3.2) - p); bright += lampy * pow(max(dot(r, lp), 0.), wide * 3.) * 2.2;
      vec2 g = abs(p.xy + r.xy * (-p.z / max(r.z, .02)) - vec2(0, .05)) - vec2(1.6, .90); float b = .03 + rough * .5; vec3 v = mix(vec3(.012, .035, .028) * (sky * .5 + inside * .6), bright, smoothstep(b, -b, max(g.x, g.y)) * smoothstep(0., .08 + rough * .3, r.z)); v = mix(v, wall, smoothstep(.02, -.25, r.z));
      vec3 up = normalize(vec3(.15, .96, -.16) - p); return v + vec3(1., .76, .46) * inside * pow(max(dot(r, up), 0.), mix(24., 5., rough)) * 1.5; }
    vec3 look(sampler2D s, vec2 u, float lod) { return pow(textureLod(s, u, max(0., lod)).rgb, vec3(2.2)); }
    // The front as photographed, pulled to our measures line by line: cornice, board, pane, sill, panel, pavement.
    vec3 facade(vec2 p, float t) { const float Y[9] = float[9](1.70, 1.46, 1.375, 1.03, .95, -.85, -.93, -1.42, -1.48), V[9] = float[9](0., 42., 95., 240., 281., 779., 808., 990., 1078.); float v = V[8]; for (int i = 0; i < 8; i++) if (p.y > Y[i + 1]) { v = mix(V[i + 1], V[i], min((p.y - Y[i + 1]) / (Y[i] - Y[i + 1]), 1.)); break; } return look(front, vec2(1005. + p.x / .002947, v) / vec2(2000., 1125.), log2(t / 1824. * 358.)); }
    vec3 shade(vec3 ro, vec3 rd, vec2 rnd) {
      vec3 pre = vec3(0.); float through = 1.; float g = -ro.z / rd.z; vec3 gp = ro + rd * g; vec2 gq = abs(gp.xy - vec2(0, .05)) - vec2(1.6, .90);
      float t = 0., d; int m, id; vec3 p; for (int i = 0; i < 120; i++) { p = ro + rd * t; d = world(p, m, id); if (d < .0003 * (1. + t)) break; t += d * .93; if (t > 9.) break; }
      if (max(gq.x, gq.y) < 0. && t > g) {
        vec4 w = pane(gp.xy, .0004); vec3 L = normalize(sun), lp = vec3(-2.6, 2.3, 3.2) - gp; vec3 lit = sky * 1.05 + sunny * max(L.z, 0.) * .85 + lampy * max(normalize(lp).z, 0.) * 9. / dot(lp, lp) + cary * .25 + vec3(1., .8, .55) * inside * .10;
        vec3 mirror = street(reflect(rd, vec3(0, 0, 1))) * (.055 + .5 * pow(1. - abs(rd.z), 4.)); float smear = .8 + .5 * fbm(gp.xy * vec2(3., 1.3)); pre += mirror * smear; pre += (sunny * .010 + sky * .012) * smoothstep(.45, .75, fbm(gp.xy * vec2(9., 4.) + 5.));
        vec3 gold = vec3(1., .72, .30) * (lit * .55 + street(reflect(rd, normalize(vec3(.12 * (noise(gp.xy * 60.) - .5), .25, 1.)))) * .7); float brush = .90 + .14 * noise(gp.xy * vec2(40., 420.)); pre = mix(pre, gold, w.y); through *= 1. - w.y; float body = w.x; pre = mix(pre, vec3(1.02, .985, .90) * brush * (lit + .12 + .17 * inside), body); through *= 1. - body; }
      if (through < .01) return pre; vec3 n = slope(p, .0007 + t * .0002), base = vec3(.3); float rough = .6, metal = 0., coat = 0.; vec3 spec = vec3(.04); bool face = false; vec2 fq = vec2(0.); float fr = 1.; vec2 cell = vec2(0.); float gone = 0.;
      if (m == 0) { vec3 q = p - clk[id].xyz; float r = clk[id].w; int k = int(kinds[id]); float z = deep(k, r), f = cel[id].w * r, l = length(q.xy), ring = rings[id] * r, zoom = log2(t / 1824. * cel[id].z / r); vec2 u = q.xy / r; vec4 c = cel[id];  // on its sides a thing goes on as it was near the edge
        u -= n.xy * smoothstep(.6, .3, n.z) * (z - q.z) / r * .3;
        bool low = k == 2 && edge(c, lot[id], u) > .012; if (low) { u = hung(u).yz; c = HANGS; }
        if (k == 3 && abs(u.x) < .25 && u.y < -1.17 && u.y > -1.70) u.x = clamp(u.x - .45 * swing, -.25, .25);  // the disc behind its little window
        vec2 e = vec2(1.6 * exp2(max(zoom, 0.)), 0.), s = c.xy + vec2(u.x, -u.y) * c.z; base = look(cases, s / SHEET, zoom);
        face = !low && l < f * .985 && n.z > .7; float bright = dot(base, vec3(.3, .6, .1)), paintd = hue[id].w * (k == 1 ? smoothstep(ring, ring * 1.03, l) : k == 5 ? smoothstep(f * 1.08, f * 1.10, l) * smoothstep(r * 1.03, r * 1.01, l) : smoothstep(f, f * 1.03, l)); base = mix(base, hue[id].rgb * bright, paintd);
        if (face) { fq = q.xy; fr = f; cell = vec2(float(id % 5), float(id / 5)); float far = max(0., log2(t / (1.9 * 960.) * 800. / (2. * f))); vec2 v = q.xy / f * .5 * .985 + .5; vec4 ink = textureLod(faces, (cell + vec2(v.x, 1. - v.y)) / vec2(5., 4.), far); base = mix(base, pow(ink.rgb / max(ink.a, .01), vec3(2.2)), ink.a); rough = .5; n = vec3(0, 0, 1); spec = vec3(.02);
          // The hands stand above the dial: seen from the side they shift against it.
          v = (q.xy - rd.xy / max(-rd.z, .2) * f * .06) / f * .5 * .985 + .5; vec4 on = textureLod(hands, (cell + vec2(v.x, 1. - v.y)) / vec2(5., 4.), max(0., far - .6)); base = mix(base, pow(on.rgb / max(on.a, .01), vec3(2.2)), on.a); gone = on.a; }
        else { // Light from the side needs a relief: the round of a rim by its shape, carving and dents by how bright they are in the picture.
          bool round1 = k == 0 || k == 4 || k == 5 || k == 7 || k == 8, brass = k == 4 || k == 8 || (k == 5 && paintd < .5) || (!low && l < ring); float wide = round1 ? r : ring; if (!low && l > f && l < wide && n.z > .5) n = normalize(n + vec3(q.xy / l * (l - (f + wide) * .5) / (wide - f) * 1.3, 0.));
          vec2 g2 = vec2(dot(look(cases, (s + e.xy) / SHEET, zoom) - look(cases, (s - e.xy) / SHEET, zoom), vec3(.33)), dot(look(cases, (s - e.yx) / SHEET, zoom) - look(cases, (s + e.yx) / SHEET, zoom), vec3(.33))); n = normalize(n - vec3(g2, 0.) / (bright + .06) * (k == 2 ? .55 : .25));
          metal = brass ? .45 : 0.; rough = brass ? .28 : k == 2 ? .5 : .22; coat = k == 2 ? .25 : .9; } }
      else if (m == 1) { // Green paper, seven pairs of stripes to a picture; each length hangs a little higher or lower than the last.
        vec2 u = vec2(p.x + 5.3, p.y) / 1.05; if (p.z > -.61) u = vec2(p.z, p.y + p.x) / 1.05; float s = floor(u.x), v = abs(fract((u.y * 1.4 + hash(vec2(s, 3.)) * 2.) * .5) * 2. - 1.); base = look(paper, vec2(fract(u.x), v), log2(t / 1824. * 1653.)) * vec3(.31, .43, .39) * (.8 + .4 * fbm(p.xy * 2.2)); rough = .85; }
      else if (m == 2) { vec2 u = vec2(p.x, p.z + (p.y + .43) * step(n.y, .5)) / vec2(1.3, .73); u.x += .37 * step(-.6, p.y); base = look(board, abs(fract(u * .5 + .25) * 2. - 1.), log2(t / 1824. * 1230.)) * 1.5; rough = .40; coat = .4; }
      else if (m == 3) { vec2 side = step(.5, n.xy) - step(.5, -n.xy); base = facade(p.xy - side * p.z * .5, t); rough = .34; spec = vec3(.04);
        if (under > .5) { vec2 u = (p.xy - rect.xy) / rect.zw; if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1. && p.y < -.97) { float a = textureLod(words, vec2(u.x, 1. - u.y), 0.).a * said; base = mix(base, vec3(.88, .835, .725) * (.9 + .14 * noise(p.xy * vec2(40., 420.))), a); pre += vec3(.80, .74, .60) * a * .055 * inside; } }
        if (p.z > .145 && p.y > 1.03 && p.y < 1.37 && abs(p.x) < 1.6) { vec2 u = vec2(p.x / 3.2 + .5, .22 - (p.y - 1.20) / .70); float a = textureLod(sign, u, 0.).a, b = textureLod(sign, u - vec2(.0042, .014), 0.).a; base = mix(base, vec3(.32, .045, .03), b * (1. - a)); if (a > .02) { base = mix(base, vec3(1., .66, .24) * (.8 + .3 * fbm(p.xy * 30.)), a); metal = .55 * a; rough = .36; n = normalize(n + vec3(noise(p.xy * 130.) - .5, noise(p.xy * 130. + 9.) - .5, 0) * .07); } } }
      else { // The pavement: stone from the wall beside the front, laid flat and greyer.
        vec2 u = abs(fract(vec2(p.z - .15, p.x + .4) / vec2(1.2, 3.8)) * 2. - 1.); base = look(front, (vec2(6., 330.) + u.xy * vec2(196., 650.)) / vec2(2000., 1125.), log2(t / 1824. * 358.) + 1.); base = mix(vec3(dot(base, vec3(.3, .6, .1))), base, .3) * vec3(.62, .62, .64); rough = .75; }
      spec = mix(spec, base, metal); vec3 body = base * (1. - metal); vec3 col = vec3(0.); vec3 q = p + n * .0035; bool in_ = p.z < -.001;
      // The sky comes in through the pane, less the deeper and the higher it is.
      float ao = 1., open = in_ ? clamp(.30 + .55 * n.z + .15 * n.y, .06, 1.) * (.45 + .55 * smoothstep(-.75, -.02, p.z)) : .55 + .45 * n.y; if (in_) { for (int i = 1; i < 4; i++) { float s = float(i) * .028; ao -= max(s - world(p + n * s), 0.) * (5.2 / float(i)); } ao = clamp(ao, .15, 1.); if (face) ao *= mix(.55, 1., smoothstep(1., .80, length(fq) / fr)); open *= ao; open *= smoothstep(1.05, .45, abs(p.y - .05)) * .4 + .6; } col += body * sky * open;
      vec3 r = reflect(rd, n); float edge = pow(1. - max(dot(-rd, n), 0.), 5.); if (metal > .01 || coat > .01) { col += (metal > .01 ? spec : vec3(.045) * coat) * about(p, r, rough) * mix(1., ao, .6) + (1. - spec) * coat * edge * .6 * about(p, r, rough) * ao; } else if (r.z > 0.) col += (spec + (1. - spec) * .5 * edge) * street(normalize(r + vec3(0, .1, 0))) * (in_ ? .75 : .9) * .8 * (face ? 0. : 1.); else col += spec * sky * .10;
      #define LIGHT(L, C, FAR, HARD) { vec3 l = L; float nl = dot(n, l); vec3 c = C; if (nl > 0. && max(c.r, c.b) > .0005) { float s = reach(q, l, FAR, HARD); if (face && s > 0.) { vec2 o = l.xy / max(l.z, .28), v = fq + o * fr * .11; s *= smoothstep(fr * 1.02, fr * .97, length(v)); v = (fq + o * fr * .06) / fr * .4925 + .5; s *= 1. - .85 * textureLod(hands, (cell + vec2(v.x, 1. - v.y)) / vec2(5., 4.), 2.6 - log2(HARD / 34.)).a * (1. - gone); } if (s > 0.) { vec3 hv = normalize(l - rd); float al = rough * rough, nh = max(dot(n, hv), 0.), dd = nh * nh * (al * al - 1.) + 1.; float gl = min(al * al / (12.6 * dd * dd), 30.); col += c * s * nl * (body + spec * gl); } } }
      LIGHT(normalize(sun), sunny, 6., 62.)
      vec3 lp = vec3(-2.6, 2.3, 3.2) - p; LIGHT(normalize(lp), lampy * 9. / dot(lp, lp), length(lp), 40.)
      vec3 cp = car - p; LIGHT(normalize(cp), cary * 6. / dot(cp, cp), length(cp), 30.)
      vec3 bp = vec3(.15, .96, -.16) - p; LIGHT(normalize(bp), vec3(1., .76, .46) * inside * (in_ ? .9 : 3.) / (dot(bp, bp) + .15), length(bp), 7.) if (in_) { col += body * vec3(1., .74, .46) * inside * .16; }
      // The glass over a dial is a shallow dome: flat in the middle, steep at the rim, and there the street stands in it.
      if (face && int(kinds[id]) != 2) { vec2 o = fq / fr; float c = length(o); vec3 ng = normalize(vec3(o * (.10 + .75 * pow(c, 5.)), 1.)); float cut = 0., shard = 0.;
        if (id == 8) { vec2 w = o - vec2(.60, .22); float a = atan(w.y, w.x) + .05 * (noise(w * 5.) - .5), far = length(w), b = a * 11. / 6.2832, s = floor(b + .5), at1 = (s + .62 * (hash(vec2(s, 2.)) - .5)) * 6.2832 / 11.; float reachy = .35 + 1.5 * hash(vec2(s, 5.)); cut = abs(sin(a - at1)) * far; cut = far < reachy && cos(a - at1) > 0. ? cut : 1.; float sec = floor(b), rings = abs(far * cos(a - (sec + .5) * 6.2832 / 11.) - .10 - .22 * hash(vec2(sec, 6.))); if (hash(vec2(sec, 9.)) > .35) cut = min(cut, rings); shard = hash(vec2(floor(b + .5 - .31 * (hash(vec2(s, 2.)) - .5) * 2.), step(.2, far))); ng = normalize(ng + vec3(hash(vec2(shard, 1.)) - .5, hash(vec2(shard, 2.)) - .5, 0.) * .10); }
        vec3 gr = reflect(rd, ng); float F = .045 + .9 * pow(1. - max(dot(-rd, ng), 0.), 4.); vec3 seen = about(p, gr, .02); col = col * (1. - F) + seen * F * 2.6; float speck = smoothstep(.80, .92, noise(fq * 900.)) * smoothstep(.45, .7, fbm(fq * 40. + float(id))); col += (sunny * max(sun.z, 0.) + sky + lampy * .5 + inside * .3) * (.05 * speck + .020 * smoothstep(.45, .8, fbm(fq * vec2(26., 14.) + 3.)) + .05 * smoothstep(.86, 1., c) * fbm(fq * 90.));
        if (id == 8) { float px = t / 1824. / fr, thin = min(1., .45 / t); col = mix(col, col * .35, smoothstep(px * 2.4, px * .8, cut) * thin); float glint = smoothstep(px * 1.6, px * .3, abs(cut - px * 2.2)); col += (seen * .5 + sunny * .22 + lampy * .3 + sky * .3) * glint * thin * (.3 + .9 * noise(fq * 160.)); } }
      return pre + col * through * (in_ ? .94 : 1.);
    }
    void main() {
      vec2 px = at * vec2(1920, 1080), c = (px - vec2(960, 540)) / 960.; c.y = -c.y; vec3 sum = vec3(0.), least = vec3(9.), most = vec3(0.); float n = 0.; const int S = 9; vec2 j = hash2(px * 1.3 + seed * 5.1);
      for (int i = 0; i < S; i++) { vec2 aa = fract(j + vec2(float(i) * .754878, float(i) * .56984)) - .5; float when = fract(float(i) * .618 + j.x + j.y * 1.7); vec3 on = normalize(mix(ahead, ahead2, when)), side = normalize(cross(on, vec3(0, 1, 0))), up = cross(side, on), d = normalize(on * 1.9 + side * (c.x + aa.x / 960.) + up * (c.y + aa.y / 960.)); vec3 one = min(shade(mix(eye, eye2, when), d, fract(aa.yx + .5 + vec2(float(i) * .3819, float(i) * .2360))), vec3(4.)); sum += one; n++; least = min(least, one); most = max(most, one);
        if (i == 3) { vec3 w = most - least; if (max(w.r, max(w.g, w.b)) < .02 + .05 * most.g) break; } }  // four that agree are enough
      vec3 col = sum / n; float r = length(c * vec2(.75, 1.)); col *= 1. - .34 * smoothstep(.35, 1., r); col *= fade * 1.12; col = col * (1. + col * .12) / (1. + col * .72); col = pow(max(col, 0.), vec3(1. / 2.2)); col = mix(col, col * col * (3. - 2. * col), .25); colour = vec4(col, 1);
    }`);
// The camera: a lens a little soft, light that bleeds red round what is bright, and grain in clumps, new on every frame.
const film = stage.shader(document.getElementById("view"), `
    uniform sampler2D scene; uniform float seed;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    void main() {
      vec2 u = at, e = vec2(1. / 1920., 1. / 1080.), px = at * vec2(1920, 1080); float off = length((at - .5) * vec2(1., .5625)); vec3 col = texture(scene, u).rgb * .66; for (int i = 0; i < 4; i++) col += .085 * texture(scene, u + e * (i == 0 ? vec2(1, 0) : i == 1 ? vec2(-1, 0) : i == 2 ? vec2(0, 1) : vec2(0, -1)) * (.75 + 1.4 * off)).rgb;
      vec3 glow = max(.5 * textureLod(scene, u, 4.5).rgb + .5 * textureLod(scene, u, 6.).rgb - .42, 0.); col += glow * vec3(.20, .11, .06) * (1. - col);
      col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, .90); col = col * .992 + .002 * smoothstep(0., .02, col.g + col.b);
      float l = dot(col, vec3(.3, .59, .11)); vec3 g = vec3(noise(px * .62 + seed * 17.3), noise(px * .62 + seed * 17.3 + 91.), noise(px * .62 + seed * 17.3 + 47.)) - .5; g = mix(vec3(g.g), g, .35) + .5 * (hash(px + seed * 1.9) - .5); col += g * (.012 + .16 * l * (1. - l)) * smoothstep(0., .03, l); colour = vec4(col, 1);
    }`);

const norm = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((x, i) => x - b[i]);
const lens = (s) => { const ahead = norm(minus([s.look[0], s.look[1], -.62], s.eye)), side = norm(cross(ahead, [0, 1, 0])); return { ahead, side, up: cross(side, ahead) }; };
// Where the words lie on the pane, so that from the stop they stand where the stop wants them.
for (const s of ALL) { if (s.x === undefined) { s.rect = [-1.78, -1.93, 3.56, 1.5575]; continue; } const L = lens(s), hit = (x, y) => { const d = L.ahead.map((v, i) => v * 1.9 + L.side[i] * x + L.up[i] * y); return [s.eye[0] - d[0] * s.eye[2] / d[2], s.eye[1] - d[1] * s.eye[2] / d[2]]; }, x0 = s.x * 2 - 1, y0 = -(s.y - .5) * 1.125, a = hit(x0, y0), b = hit(x0 + .86, y0), w = b[0] - a[0], h = w * 700 / 1600; s.rect = [a[0], a[1] - h / 2, w, h]; }
const curve = (h, keys) => { const i = Math.max(0, keys.findIndex((k, n) => n === keys.length - 1 || h < keys[n + 1][0])), a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], p = b === a ? 0 : clamp((h - a[0]) / (b[0] - a[0])); return a[1].map((v, n) => mix(v, b[1][n], p)); };
let sheetKey = "", wordKey = "";
stage.draw(async (time) => {
  await ready;
  const f = Math.round(time * 24), t = f / 24 + 1e-4, H = hour(t), h = H % 24, i = ALL.findIndex((s) => t < s.to + (s === LAST ? 9 : s.move)), s = ALL[Math.max(0, i)], next = ALL[i + 1];
  // Camera: rests on a stop, drifts a little, and goes to the next.
  const stand = (t) => { const way = (t - s.to) / s.move, late = s.climb ?? 0, go = next ? soft(way) : 0, rise = next ? soft((way - late) / (1 - late)) : 0, drift = clamp((t - s.from) / s.long, 0, 1.3), eye = s.eye.map((v, n) => mix(v, next ? next.eye[n] : v, n === 1 ? rise : go) + (n === 2 ? Math.sin(go * Math.PI) * (next && Math.hypot(next.look[0] - s.look[0], next.look[1] - s.look[1]) > .8 ? .75 : .25) - .05 * drift * v * (1 - go) : 0)); return { eye, ahead: lens({ eye, look: s.look.map((v, n) => mix(v, next ? next.look[n] : v, n === 1 ? rise : go)) }).ahead }; }, A = stand(t), B = stand(t + 1 / 24);  // each ray leaves at its own moment between the two: things blur as they pass
  // Sun, sky and lamp.
  const day = (h - 6.2) / 12.2, el = Math.sin(clamp(day, -.1, 1.1) * Math.PI) * 38 * Math.PI / 180, az = mix(-64, 64, clamp(day)) * Math.PI / 180, sun = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], low = clamp(el / .5), up = soft((el + .01) / .055) * (day > -.1 && day < 1.1 ? 1 : 0);
  const sunny = [mix(3.4, 2.7, low), mix(1.15, 2.35, low), mix(.26, 1.85, low)].map((v) => v * up), sky = curve(h, [[0, [.012, .018, .040]], [5, [.014, .022, .050]], [6.3, [.10, .13, .22]], [7.6, [.34, .37, .44]], [10, [.46, .52, .60]], [14, [.46, .52, .60]], [17.2, [.38, .37, .40]], [18.4, [.20, .16, .24]], [19.4, [.055, .065, .13]], [21, [.014, .021, .048]], [24, [.012, .018, .040]]]);
  const lamp = soft((h - 18.7) / .25) + soft((6.4 - h) / .25), light = soft((t - NINE.from - .25) / .12) * (.55 + .45 * soft((t - NINE.from - .5) / .5)) + (H < 24.03 ? 2 * soft((H - 18.6) / .2) : 0);
  const two = STOPS.find((s) => s.at === 26.6667), cp = (t - two.from + .9) / 5.2, carOn = cp > 0 && cp < 1 ? Math.sin(cp * Math.PI) ** .5 : 0, car = [mix(5.5, -7.5, cp), -.75, 2.6];
  // Every face: stopped, right for a minute, or wound up and running, each a little wrong.
  const wound = t - NINE.from - 1.1, lean = [-sun[0], sun[1]].map((v) => clamp(v, -1, 1)), key = CLOCKS.map((c, n) => { const own = read(c[5]), right = s.clock === n || (s.clock === 1 && n > 1 && n < 6); if (wound > n * .06) { const p = soft((wound - n * .06) / 1.5), off = (hash(n, 5) - .5) * .11 + (hash(n, 6) > .5 ? .025 : -.025), goal = 9 + off + (n % 3 === 0 ? 12 : 0), run = Math.floor((wound - n * .06) * (1 + (hash(n, 8) - .5) * .3)); return [mix(own, goal, p) + (p >= 1 ? run / 3600 : 0), mix(0, 60, p) + run + n * 7]; } const live = right && t > s.from + .35 && t < s.to ? Math.min(3, Math.floor((t - s.from - .35) / .9) + 1) : 0; return [own, n * 17 % 60 + (n === 6 ? 0 : live)]; });
  const fresh = {}, now = JSON.stringify([key, lean.map((v) => Math.round(v * 12))]); if (now !== sheetKey) { if (!sheetKey) { CLOCKS.forEach((c, n) => dial(n)); fresh.faces = sheet.canvas; fresh.sign = sign.canvas; Object.assign(fresh, picked); } key.forEach(([a, b], n) => hands(n, a, b, lean)); fresh.hands = over.canvas; sheetKey = now; }
  const wet = soft((t - s.from - (s.says[0] ? .15 : .5)) / 1.5), dry = s === LAST ? 1 : 1 - soft((t - s.to + .15) / .55), wk = [i, Math.round(wet * 400)].join(); if (wordKey !== wk) { letter(s, wet); fresh.words = words.canvas; wordKey = wk; }
  let seen = 0; stage.says(s.says.join(" ").trim(), () => { seen = 1; });
  const swing = wound > 1.6 ? .20 * Math.sin((wound - 1.6) * 5.2) * soft((wound - 1.6) / .6) : 0;
  picture({ ...fresh, under: s.x === undefined ? 1 : 0, clk: CLOCKS.flatMap((c) => c.slice(1, 5)), hue: CLOCKS.flatMap((c) => c[7] ? [...c[7], 1] : [0, 0, 0, 0]), kinds: CLOCKS.map((c) => KINDS.indexOf(c[0])), cel: of.flatMap((c) => c.slice(0, 4)), rings: of.map((c) => c[4]), lot: of.flatMap((c) => c.slice(5)), rect: s.rect, eye: A.eye, ahead: A.ahead, eye2: B.eye, ahead2: B.ahead, sun, sunny, sky, lampy: [1.25, .62, .20].map((v) => v * lamp), car, cary: [1.5, 1.6, 1.7].map((v) => v * carOn), inside: light, seed: f % 977, fade: soft((t - .1) / 1.2) * soft((END - t) / .9), night: clamp(lamp) * (h > 18 ? soft((24.6 - h) / 2) : 0), swing, said: dry * seen, h });
  film({ scene, seed: f % 977 });
});
