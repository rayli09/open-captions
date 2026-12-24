// ---- The figure: a country, its capital, and where the paper's figure 2 has them. ----
const PAIRS = [
  ["China", -.67, 1.87, "Beijing", 1.12, 1.72], ["Russia", -.88, 1.47, "Moscow", 1.35, 1.09], ["Japan", -.88, 1.25, "Tokyo", 1.54, .90], ["Turkey", -.83, .82, "Ankara", 1.10, .87, 2],
  ["Poland", -1.08, .30, "Warsaw", 1.13, -.16], ["Germany", -1.16, .01, "Berlin", 1.25, -.37], ["France", -1.30, -.09, "Paris", 1.13, -.40, 1], ["Italy", -1.58, -.49, "Rome", .99, -.80, 2],
  ["Greece", -1.13, -.84, "Athens", 1.14, -.78], ["Spain", -1.60, -.97, "Madrid", 1.05, -1.43], ["Portugal", -1.71, -1.40, "Lisbon", .85, -1.58, 3],
];                                                                        // the last number: 1 both names under their crosses, 2 only the capital, 3 only the country
const STEP = 5, FROM = 6;                                                // the step that is lifted, and where it is put down
const QUOTE = ["we did not provide any supervised information", "about what a capital city means"];

// ---- When. ----
const AT = { cloud: 4.6, lamp: 8, order: 11.4, sides: 12.4, steps: 15.4, lift: 20, down: 22.6, told: 25.6, mark: 27, read: 30, off: 31.6, dark: 34.3, end: 35 };
const STORY = [
  [.4, 4.4, "2013. A program\nreads heaps of text\nand gives every word\n1,000 numbers."],
  [AT.cloud, 7.8, "A thousand directions.\nNobody can look\nat that."],
  [AT.lamp, 12.2, "But hold a lamp\nin the right place,\nand look at the shadow."],
  [AT.sides, 15.2, "Countries on the left.\nCapitals on the right."],
  [AT.steps, 19.8, "And from country\nto capital, nearly\nthe same step\nevery time."],
  [AT.lift, 25.3, "Take Germany\u2019s step.\nStart it in France.\nYou land on Paris."],
  [AT.told, 29.8, "Nobody had told it\nwhat a capital is."],
  [AT.read, 99, "It had only read.\nAnd meaning became\na direction."],
];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, part = (t, a, b) => soft((t - a) / (b - a)), out = (x) => 1 - (1 - clamp(x)) ** 4;
const sheet = (w = 1920, h = 1080) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");
let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---- Letters bent from one wire: capitals 100 high, small ones 64. ----
const o = (x, r) => `M${x} -32 A${r} 32 0 1 1 ${x + 2 * r} -32 A${r} 32 0 1 1 ${x} -32`;
const WIRE = {
  A: ["M2 0 L38 -100 L74 0 M15 -36 H61", 76], B: ["M8 0 V-100 H34 A24 24 0 0 1 34 -52 H8 M34 -52 A26 26 0 0 1 34 0 H8", 68], C: ["M72 -84 A40 50 0 1 0 72 -16", 80], F: ["M58 -100 H8 V0 M8 -52 H48", 58],
  G: ["M74 -84 A40 50 0 1 0 78 -22 V-46 H48", 88], I: ["M10 -100 V0", 22], J: ["M40 -100 V-22 A18 22 0 0 1 4 -18", 52], L: ["M8 -100 V0 H54", 58], M: ["M8 0 L14 -100 L48 -20 L82 -100 L88 0", 98], P: ["M8 0 V-100 H34 A26 27 0 0 1 34 -46 H8", 62],
  R: ["M8 0 V-100 H34 A25 25 0 0 1 34 -50 H8 M34 -50 L60 0", 66], S: ["M54 -86 A24 24 0 1 0 32 -52 A26 26 0 1 1 8 -14", 66], T: ["M2 -100 H66 M34 -100 V0", 60], W: ["M2 -100 L26 0 L50 -84 L74 0 L98 -100", 96],
  a: [o(8, 24) + "M56 -64 V0", 68], b: ["M8 -100 V0" + o(8, 24), 64], c: ["M52 -54 A25 32 0 1 0 52 -10", 58], d: [o(8, 24) + "M56 -100 V0", 68], e: ["M8 -34 H56 A24 32 0 1 0 50 -11", 64], g: [o(8, 24) + "M56 -64 V6 A24 24 0 0 1 10 14", 68],
  h: ["M8 -100 V0 M8 -38 A21 26 0 0 1 50 -38 V0", 60], i: ["M8 -64 V0 M8 -90 V-84", 20], j: ["M12 -64 V10 A14 16 0 0 1 -6 24 M12 -90 V-84", 24], k: ["M8 -100 V0 M46 -64 L8 -26 M20 -38 L50 0", 52], l: ["M8 -100 V0", 20],
  m: ["M8 -64 V0 M8 -42 A17 22 0 0 1 42 -42 V0 M42 -42 A17 22 0 0 1 76 -42 V0", 88], n: ["M8 -64 V0 M8 -38 A21 26 0 0 1 50 -38 V0", 62], o: [o(8, 25), 68], p: ["M8 -64 V30" + o(8, 24), 64], r: ["M8 -64 V0 M8 -38 A20 26 0 0 1 36 -60", 42],
  s: ["M42 -54 A17 17 0 1 0 26 -33 A17 17 0 1 1 7 -11", 52], t: ["M18 -92 V-14 A14 14 0 0 0 36 -2 M4 -64 H36", 42], u: ["M8 -64 V-26 A21 26 0 0 0 50 -26 M50 -64 V0", 62], w: ["M2 -64 L20 0 L37 -54 L54 0 L72 -64", 74], y: ["M4 -64 L28 0 M52 -64 L18 30", 54],
};
const bent = {}; for (const [k, [d]] of Object.entries(WIRE)) bent[k] = d.split(/(?=M)/).map((d) => { const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", d); const all = path.getTotalLength(), n = Math.max(2, Math.ceil(all / 9)); return Array.from({ length: n + 1 }, (_, i) => { const p = path.getPointAtLength(all * i / n); return [p.x, p.y]; }); });
const measure = (word) => [...word].reduce((x, l) => x + WIRE[l][1], 0);

// ---- The thing in the air. Every point of the figure is moved some way towards one lamp: from there, and
// ---- only from there, its shadow is the figure again. How far each is moved is chance. ----
const LAMP = [300, -1700, 1400], SX = 330, SY = 205, CAP = .365;
const toward = ([x, y], k) => [mix(x, LAMP[0], k), mix(y, LAMP[1], k), LAMP[2] * k];
const WIRES = [];                                                        // { points, r, red }
PAIRS.forEach(([a, ax, ay, b, bx, by, under], n) => {
  const A = [ax * SX, -ay * SY], B = [bx * SX, -by * SY], ka = .44 + .14 * rnd(), kb = .38 + .16 * rnd();
  const word = (text, at, right, low, k0) => { const wide = measure(text) * CAP; let x = right ? at[0] + 13 : at[0] - 13 - wide, y = at[1] + (low ? 40 : 14); if (low) x = right ? at[0] - 4 : at[0] - wide + (under === 3 ? 74 : 26); const tilt = (rnd() - .5) * .14, wave = rnd() * 6, amp = .006 + .014 * rnd();
    let u = 0; for (const l of text) { const own = (rnd() - .5) * .03, lean = (rnd() - .5) * .0004; for (const line of bent[l]) WIRES.push({ r: 3 * (1 - k0), points: line.map(([lx, ly]) => toward([x + (u + lx) * CAP, y + ly * CAP], clamp(k0 + own + tilt * (u / 400 - .4) + amp * Math.sin(wave + (u + lx) / 60) + lean * (ly + 50), .34, .64))) }); u += WIRE[l][1]; } };
  word(a, A, false, under === 1 || under === 3, ka); word(b, B, true, under === 1 || under === 2, kb);
  const bow = (rnd() - .5) * .34, twist = (rnd() - .5) * .16, line = Array.from({ length: 49 }, (_, i) => { const s = i / 48; return toward([mix(A[0], B[0], s), mix(A[1], B[1], s)], clamp(mix(ka, kb, s) + bow * Math.sin(Math.PI * s) + twist * Math.sin(2 * Math.PI * s), .32, .66)); });
  const along = Math.atan2(B[1] - A[1], B[0] - A[0]), barb = (s) => Array.from({ length: 4 }, (_, i) => toward([B[0] - i * 7 * Math.cos(along + s), B[1] - i * 7 * Math.sin(along + s)], clamp(kb + i * .004 * s, .32, .66)));
  const r = 3.4 * (1 - (ka + kb) / 2); WIRES.push({ r, red: n, points: line }, { r, red: n, points: barb(.5) }, { r, red: n, points: barb(-.5) });
});

// ---- The lamp's way, and the eye's. ----
const lampAt = (t) => { const [x, y, z] = stage.keys(t, [[0, [-700, -1900, 1500]], [4.4, [-900, -900, 1700], "ease-in-out"], [8, [1500, -1500, 1500], "ease-in-out"], [AT.order, LAMP, "cubic-bezier(.45, 0, .1, 1)"], [AT.off, LAMP], [AT.end + 1, [-900, -1500, 1500], "ease-in"]]); return [x, y, z]; };
const eyeAt = (t) => { const e = stage.keys(t, [[0, { x: 110, y: -720, zoom: .82 }], [AT.lamp, { x: 90, y: -640, zoom: .80 }, "ease-in-out"], [AT.order, { x: 0, y: -330, zoom: .72 }, "ease-in-out"], [AT.sides, { x: 0, y: -310, zoom: .72 }], [AT.steps - .6, { x: 0, y: -20, zoom: .94 }, "ease-in-out"], [AT.told - .3, { x: 0, y: -10, zoom: .96 }], [AT.mark - .2, { x: 0, y: 500, zoom: 1.0 }, "ease-in-out"], [AT.read, { x: 0, y: 510, zoom: 1.0 }], [AT.off + 1, { x: 0, y: -330, zoom: .72 }, "ease-in-out"]]); return { ...e, sway: 150 * Math.sin(t * .35 - .6), far: 2600 }; };
const MID = [1264, 540];
const seen = (e, [x, y, z]) => { const s = e.zoom * e.far / (e.far - z); return [MID[0] + (x - e.x - e.sway) * s + e.sway * e.zoom, MID[1] + (y - e.y) * s, s]; };
// How bright it is somewhere, from the lamp's distance and its beam. The shader has the same.
const beam = (l, [x, y, z]) => { const d = [x - l[0], y - l[1], z - l[2]], far = Math.hypot(...d), aim = [-l[0] * .85, -60 - l[1], -l[2]], n = Math.hypot(...aim), c = (d[0] * aim[0] + d[1] * aim[1] + d[2] * aim[2]) / far / n; return Math.min(1.15, (2250 / far) ** 1.7) * mix(.10, 1, soft((c - .80) / .16)); };

// ---- Printed on the paper, once. ----
const SHEET = { x: -712, y: -1700, w: 1424, h: 3200 }, print = sheet(SHEET.w, SHEET.h);
{ const c = print, X = -SHEET.x, Y = -SHEET.y; c.fillStyle = "#fff"; c.fillRect(0, 0, SHEET.w, SHEET.h); c.fillStyle = c.strokeStyle = "#23262a"; c.lineWidth = 2.5; c.strokeRect(X - 2 * SX, Y - 2 * SY, 4 * SX, 4 * SY); c.font = '26px "Times New Roman"';
  for (let k = -4; k <= 4; k++) { const v = String(k / 2); c.textAlign = "center"; c.fillText(v, X + k / 2 * SX, Y + 2 * SY + 32); c.textAlign = "right"; if (k > -4) c.fillText(v, X - 2 * SX - 8 + 0, Y - k / 2 * SY + 8); for (const [x, y, dx, dy] of [[k / 2 * SX, 2 * SY, 0, -12], [k / 2 * SX, -2 * SY, 0, 12], [-2 * SX, k / 2 * SY, 12, 0], [2 * SX, k / 2 * SY, -12, 0]]) { c.beginPath(); c.moveTo(X + x, Y + y); c.lineTo(X + x + dx, Y + y + dy); c.stroke(); } }
  // The rest of the page is only grey lines: one sentence is quoted, no more.
  const grey = (x, y, w, h = 13) => { c.fillStyle = "#c9ccce"; let at = x; while (at < x + w - 8) { const long = Math.min(18 + 74 * rnd(), x + w - at); c.fillRect(at, y - h, long, h); at += long + 11; } };
  const L = X - 2 * SX, W = 4 * SX, top = Y + 2 * SY + 100; c.fillStyle = "#23262a"; c.textAlign = "left"; c.font = '34px "Times New Roman"'; c.fillText("Figure 2:", L, top); grey(L + 150, top, W - 150); grey(L, top + 48, W); grey(L, top + 96, W); 
  c.fillStyle = "#17191c"; c.font = '56px "Times New Roman"'; QUOTE.forEach((line, i) => c.fillText(line, L + 60, top + 186 + i * 76));
  for (let i = 0; i < 12; i++) grey(L, top + 370 + i * 48, i % 6 === 5 ? W * .6 : W); for (let i = 0; i < 23; i++) if (i !== 9) grey(L, 90 + i * 48, i === 22 || i === 8 ? W * .5 : W);
  c.font = '56px "Times New Roman"'; QUOTE.wide = QUOTE.map((line) => c.measureText(line).width); QUOTE.at = [-2 * SX + 60, 2 * SY + 100 + 186]; }

const shade = sheet(), wires = sheet(), ink = sheet();
const paint = stage.shader(document.getElementById("film"), `
    uniform sampler2D shade, wires, ink, print; uniform vec3 lamp; uniform vec4 eye; uniform vec4 page; uniform float t;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fine(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 3.) * .2; }
    float beam(vec3 p) { vec3 d = p - lamp; float far = length(d); vec3 aim = normalize(vec3(-lamp.x * .85, -60. - lamp.y, -lamp.z)); float c = dot(d / far, aim), s = clamp((c - .80) / .16, 0., 1.); s = s * s * s * (s * (6. * s - 15.) + 10.); return min(1.15, pow(2250. / far, 1.7)) * mix(.10, 1., s) * (1. + .05 * sin(c * 160.) * smoothstep(.86, .97, c)); }
    void main() {
      vec2 px = at * vec2(1920., 1080.), w = (px - vec2(${MID}.)) / eye.z + eye.xy;        // where on the wall
      vec2 q = (w - page.xy) / page.zw; bool on = all(greaterThan(q, vec2(0))) && all(lessThan(q, vec2(1)));
      vec3 l = lamp - vec3(w, 0); float light = beam(vec3(w, 0)) * lamp.z / length(l);
      // The wall is rolled paint, the page has a fine tooth; both show in the slanting light.
      float bump = on ? .05 : .16, size = on ? .35 : .11; vec2 e = vec2(1.5, 0); float h = fine(w * size); vec2 slope = vec2(fine((w + e) * size) - h, fine((w + e.yx) * size) - h);
      light *= 1. + bump * 6. * dot(slope, normalize(l.xy + .001)) * min(2., length(l.xy) / l.z);
      vec3 albedo = on ? vec3(.93, .925, .90) : vec3(.17, .18, .195);
      if (on) albedo *= mix(vec3(1), texture(print, q).rgb, .95);
      // The page stands a little off the wall.
      vec2 off = w + l.xy / l.z * 9.; vec2 g = (off - page.xy) / page.zw; vec2 edge = min(g, 1. - g) * page.zw; if (!on) light *= 1. - .75 * smoothstep(-5., 5., min(edge.x, edge.y));
      vec4 mark = texture(ink, at); albedo = mix(albedo, albedo * mark.rgb / max(mark.a, .001), mark.a);
      vec4 s = texture(shade, at); vec3 lit = albedo * (light * (1. - s.a * .93) * vec3(1.03, 1., .95) + vec3(.045, .052, .062) * 1.3 + light * s.rgb * vec3(1., .10, .06) * .42);
      vec4 k = texture(wires, at); vec3 c = lit * 1.02; c = c * (1. + c * .10) / (1. + c * .62) * 1.42; c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      c = mix(c, k.rgb / max(k.a, .001), k.a); c += (hash(px + fract(t * 7.13) * 91.) - .5) * .022;
      colour = vec4(c, 1);
    }`);

const STEPS = (n) => AT.steps + .5 + n * .3;
function shadows(e, l, t) {
  const c = shade; c.globalCompositeOperation = "source-over"; c.filter = "none"; c.clearRect(0, 0, 1920, 1080); c.lineCap = "round"; c.lineJoin = "round";
  const fall = ([x, y, z]) => { const s = l[2] / (l[2] - z); return [MID[0] + (l[0] + (x - l[0]) * s - e.x) * e.zoom, MID[1] + (l[1] + (y - l[1]) * s - e.y) * e.zoom]; };
  // Wires at much the same height share one soft stroke; the red ones all share one, so that no joint shows.
  const bins = {}; for (const w of WIRES) { const z = w.points.reduce((sum, p) => sum + p[2], 0) / w.points.length, bin = bins[w.red !== undefined ? "red" : Math.floor(z / 60)] ??= { path: new Path2D(), z: 0, n: 0, r: 0 }; w.points.forEach((p, i) => i ? bin.path.lineTo(...fall(p)) : bin.path.moveTo(...fall(p))); bin.z += z; bin.r += w.r; bin.n++; }
  for (const [key, bin] of Object.entries(bins)) { const s = l[2] / (l[2] - bin.z / bin.n); c.filter = `blur(${(.3 + (s - 1) * e.zoom).toFixed(2)}px)`; c.lineWidth = bin.r / bin.n * 2 * s * e.zoom; c.strokeStyle = key === "red" ? "rgba(255, 0, 0, .80)" : "rgba(0, 0, 0, .92)"; c.stroke(bin.path); }
  // Each step in its turn, as it sounds.
  c.filter = "blur(1.5px)"; PAIRS.forEach((_, n) => { const k = clamp(1 - (t - STEPS(n)) / .9) * (t >= STEPS(n)); if (!k) return; c.beginPath(); for (const w of WIRES) if (w.red === n) w.points.forEach((p, i) => i ? c.lineTo(...fall(p)) : c.moveTo(...fall(p))); c.lineWidth = 9 * e.zoom; c.strokeStyle = `rgba(255, 0, 0, ${k})`; c.stroke(); });
  c.filter = "none";
}
// A wire is a dark round stroke with a band of light along the side that faces the lamp.
const PIECES = WIRES.flatMap((w) => { const long = w.red !== undefined ? 6 : 99, all = []; for (let i = 0; i < w.points.length - 1; i += long) all.push({ ...w, points: w.points.slice(i, i + long + 1), more: [i > 0, i + long < w.points.length - 1] }); return all; }).map((w) => ({ ...w, z: w.points.reduce((sum, p) => sum + p[2], 0) / w.points.length })).sort((a, b) => a.z - b.z);
function steel(e, l) {
  const c = wires; c.clearRect(0, 0, 1920, 1080); c.lineJoin = "round";
  const tone = (red, a) => red ? `rgb(${52 + 200 * a}, ${9 + 62 * a}, ${8 + 46 * a})` : `rgb(${22 + 205 * a}, ${24 + 208 * a}, ${29 + 210 * a})`;
  for (const { points, r, red, more } of PIECES) { const at = points.map((p) => seen(e, p)), wide = r * 3 * at[0][2], is = red !== undefined;
    c.lineCap = "round"; c.lineWidth = wide; c.strokeStyle = tone(is, .03); c.beginPath(); at.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.lineCap = "butt";
    for (let i = 1; i < at.length; i++) { const a = points[i - 1], b = points[i], p = at[i - 1], q = at[i], mid = a.map((v, k) => (v + b[k]) / 2), dir = a.map((v, k) => b[k] - v), n = Math.hypot(...dir) || 1, L = l.map((v, k) => v - mid[k]), m = Math.hypot(...L);
      const along = (dir[0] * L[0] + dir[1] * L[1] + dir[2] * L[2]) / n / m, light = Math.min(1.5, 1.7 * beam(l, mid)) * Math.sqrt(Math.max(0, 1 - along * along));
      const dx = q[0] - p[0], dy = q[1] - p[1], nn = Math.hypot(dx, dy) || 1, side = clamp((-dy * L[0] + dx * L[1]) / nn / 500, -1, 1), nx = -dy / nn * side, ny = dx / nn * side, from = i === 1 && more[0] ? wide * .6 : .4, to = i === at.length - 1 && more[1] ? wide * .6 : .4, ex = dx / nn, ey = dy / nn;
      for (const [off, w, a] of [[.12, .66, .20], [.20, .38, .38], [.25, .14, .75]]) { c.beginPath(); c.moveTo(p[0] + nx * off * wide - ex * from, p[1] + ny * off * wide - ey * from); c.lineTo(q[0] + nx * off * wide + ex * to, q[1] + ny * off * wide + ey * to); c.lineWidth = wide * w; c.strokeStyle = tone(is, clamp(a * light)); c.stroke(); } } }
}
// One step, bent flat from red wire: laid on its shadow, lifted, and put down in France.
function lifted(e, l, t) {
  if (t < AT.lift || t > AT.off) return; const [, ax, ay, , bx, by] = PAIRS[STEP], [, fx, fy] = PAIRS[FROM], go = part(t, AT.lift + 1.1, AT.down), up = 90 * Math.sin(Math.PI * go) + 16, on = out((t - AT.lift - .1) / .7);
  const x = mix(ax, fx, go) * SX, y = -mix(ay, fy, go) * SY, dx = (bx - ax) * SX * on, dy = -(by - ay) * SY * on, a = Math.atan2(dy, dx), tip = [x + dx, y + dy], lines = [[[x, y], tip], [tip, [tip[0] - 34 * Math.cos(a + .5), tip[1] - 34 * Math.sin(a + .5)]], [tip, [tip[0] - 34 * Math.cos(a - .5), tip[1] - 34 * Math.sin(a - .5)]]];
  shade.lineCap = wires.lineCap = "round"; const s = l[2] / (l[2] - up), fall = ([x, y]) => [MID[0] + (l[0] + (x - l[0]) * s - e.x) * e.zoom, MID[1] + (l[1] + (y - l[1]) * s - e.y) * e.zoom];
  shade.filter = `blur(${1 + up * .05}px)`; shade.strokeStyle = "rgba(0, 0, 0, .7)"; shade.lineWidth = 9; shade.beginPath(); for (const [p, q] of lines) { shade.moveTo(...fall(p)); shade.lineTo(...fall(q)); } shade.stroke(); shade.filter = "none";
  for (const [off, wide, tone] of [[0, 10, "#7d140d"], [-1.4, 7, "#d3281b"], [-2.6, 2.4, "#ff9a86"]]) { wires.strokeStyle = tone; wires.lineWidth = wide; wires.beginPath(); for (const [p, q] of lines) { const P = seen(e, [...p, up]), Q = seen(e, [...q, up]); wires.moveTo(P[0], P[1] + off); wires.lineTo(Q[0], Q[1] + off); } wires.stroke(); }
}
// A red pencil under the sentence.
function pencil(e, t) {
  const c = ink; c.clearRect(0, 0, 1920, 1080); const place = (x, y) => [MID[0] + (x - e.x) * e.zoom, MID[1] + (y - e.y) * e.zoom]; c.lineCap = "round";
  QUOTE.forEach((_, i) => { const p = clamp((t - AT.mark - i * .95) / .85); if (!p) return; const long = QUOTE.wide[i] + 16, n = 90; c.strokeStyle = "rgba(205, 30, 20, .85)"; for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n * soft(p); k++) { const f = (k) => place(QUOTE.at[0] - 8 + long * k / n, QUOTE.at[1] + i * 76 + 16 + pass * 2.5 + 3 * Math.sin(k * .07 + i * 2) + 1.2 * Math.sin(k * 1.7 + pass)); c.lineWidth = 5 + 1.6 * Math.sin(k * .9 + i); c.beginPath(); c.moveTo(...f(k)); c.lineTo(...f(k + 1)); c.stroke(); } });
}

// At the end the lamp is switched off, and the last words stay.
const film = document.getElementById("film"), box = document.getElementById("says"); STORY.forEach(([, , text]) => { const p = document.createElement("p"); p.textContent = text; box.append(p); });
stage.draw((t) => {
  const e = eyeAt(t), l = lampAt(t); shadows(e, l, t); steel(e, l); lifted(e, l, t); pencil(e, t);
  paint({ shade: shade.canvas, wires: wires.canvas, ink: ink.canvas, print: print.canvas, lamp: l, eye: [e.x, e.y, e.zoom, 0], page: [SHEET.x, SHEET.y, SHEET.w, SHEET.h], t });
  [...box.children].forEach((p, i) => { p.style.visibility = t >= STORY[i][0] && t < STORY[i][1] ? "visible" : "hidden"; });
  film.style.opacity = t < AT.dark ? 1 : .06 + .94 * Math.exp(-(t - AT.dark) / .06);
});
