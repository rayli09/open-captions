const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], p)) : a + (b - a) * p;
const ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p), slow = (p) => p * p * p * (p * (6 * p - 15) + 10);
const dice = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- the times

const DIVE = 2.3, DOWN = 4.8, CALL = 5.7, BENCH = 7.9, PAUSE = 10.2, NEARLY = 11.4, BITES = [12.3, 12.8, 13.3], ABOVE = 13.8, LIFT = 16.5, UP = 20.1, CLICK = 20.5, GATE = 21.3, LUNCH = 23.3, WHOLE = 26.3;
const FALL = [14.0, 0, BITES[2], 14.6, 15.25, 15.9, 16.5, 17.05, 17.55, 18.0, 18.4, 18.75, 19.1, 19.4, 19.7];      // when each hedge in the way goes, from the button to the gate

// ---------------------------------------------------------------- the maze: 30 by 17 lanes of 2.4 m, grown from a number

const C = 30, R = 17, P = 2.4, HIGH = 2.5, THICK = .9, ZC = 8.5 * P, SEED = 3498;
const BUTTON = [6, 7, 15, 10], ROOM = [20, 5, 23, 8], within = ([a, b, c, d], x, y) => x >= a && y >= b && x < c && y < d;
const id = (c, r) => r * C + c, pair = (a, b) => a < b ? a + "," + b : b + "," + a, open = new Set(), is = (c, r, d, e) => open.has(pair(id(c, r), id(d, e)));
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
{
  // Every lane is reached in exactly one way. The row between button and gate is shut at every step.
  const any = dice(SEED), seen = new Set([id(29, 8)]), trail = [[29, 8]];
  const shut = (c, r, d, e) => {
    if (within(BUTTON, c, r) || within(BUTTON, d, e)) return true; if (r === 8 && e === 8 && c >= 15 && d >= 15 && Math.min(c, d) !== 15) return true;
    const a = within(ROOM, c, r), b = within(ROOM, d, e); return a !== b && !["21,7|21,8", "19,5|20,5"].includes([[c, r], [d, e]].map(String).sort().join("|"));
  };
  while (trail.length) {
    const [c, r] = trail[trail.length - 1], ways = NEXT.map(([x, y]) => [c + x, r + y]).filter(([d, e]) => d >= 0 && e >= 0 && d < C && e < R && !seen.has(id(d, e)) && !shut(c, r, d, e));
    if (!ways.length) { trail.pop(); continue; }
    let pick = ways[Math.floor(any() * ways.length)]; if (within(ROOM, c, r)) pick = ways.find((w) => within(ROOM, ...w)) ?? pick;
    open.add(pair(id(c, r), id(...pick))); seen.add(id(...pick)); trail.push(pick);
  }
  for (const box of [BUTTON, ROOM]) for (let r = box[1]; r < box[3]; r++) for (let c = box[0]; c < box[2]; c++) { if (c + 1 < box[2]) open.add(pair(id(c, r), id(c + 1, r))); if (r + 1 < box[3]) open.add(pair(id(c, r), id(c, r + 1))); }
  open.add(pair(id(5, 8), id(6, 8)));      // the only way in to the button, on the far side
}
function way(a, b) {
  const from = new Map([[id(...a), -1]]), todo = [a]; for (const [c, r] of todo) for (const [x, y] of NEXT) { const d = c + x, e = r + y; if (d < 0 || e < 0 || d >= C || e >= R || from.has(id(d, e)) || !is(c, r, d, e)) continue; from.set(id(d, e), id(c, r)); todo.push([d, e]); }
  const out = []; for (let k = id(...b); k >= 0; k = from.get(k)) out.push([(k % C + .5) * P, (Math.floor(k / C) + .5) * P]); return out.reverse();
}
const WALK = [...way([29, 8], [21, 6]), ...way([21, 6], [15, 8]).slice(1)], REAL = (way([29, 8], [5, 8]).length - 1) * P, STRAIGHT = 36;
if (Math.round(REAL) !== 710) throw new Error("another maze: " + REAL);

// ---------------------------------------------------------------- the plan: how far each point of the garden is from the hedges

const ORG = [-10, -9], SIZE = [115, 60], PER = 20, NX = SIZE[0] * PER, NZ = SIZE[1] * PER, plan = new Float32Array(NX * NZ * 4);
const INK = "'Gill Sans'";
{
  const tile = (n, seed) => { const any = dice(seed), v = Array.from({ length: n * n }, any); return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = soft(x - i), g = soft(y - j), at = (a, b) => v[((b % n + n) % n) * n + (a % n + n) % n]; return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g) - .5; }; };
  const wob = tile(61, 7), lift = tile(53, 21);
  // Hedges stand on the lines between lanes that do not meet; [x0, z0, x1, z1].
  const across = (c, r) => r === 0 || r === R || !is(c, r - 1, c, r), along = (c, r) => c === 0 ? true : c === C ? r !== 8 : !is(c - 1, r, c, r), h = THICK / 2;
  const near = Array.from({ length: (C + 1) * (R + 1) }, () => []), low = Array.from({ length: (C + 1) * (R + 1) }, () => []);
  const put = (x0, z0, x1, z1, edge) => { for (let r = Math.max(0, Math.floor(z0 / P) - 1); r <= Math.min(R, Math.floor(z1 / P) + 1); r++) for (let c = Math.max(0, Math.floor(x0 / P) - 1); c <= Math.min(C, Math.floor(x1 / P) + 1); c++) (edge ? low : near)[r * (C + 1) + c].push([x0, z0, x1, z1]); };
  for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) {
    if (c < C && across(c, r)) { const edge = (r === 7 || r === 10) && c >= 6 && c < 15; put(c * P, r * P, c * P + P, r * P, edge); }
    if (r < R && along(c, r)) { const edge = (c === 6 || c === 15) && r >= 7 && r < 10; put(c * P, r * P, c * P, r * P + P, edge); }
  }
  const off = (list, x, z, h) => { let d = 2; for (const [a, b, c, e] of list) { const u = Math.max(a - x, x - c, 0), v = Math.max(b - z, z - e, 0); const inside = u === 0 && v === 0; d = Math.min(d, (inside ? 0 : Math.max(u, v) < h ? Math.max(u, v) : Math.hypot(Math.max(u - h, 0), Math.max(v - h, 0)) + h) - h); } return d; };
  // Letters: printed large, then the distance to their edge (Felzenszwalb and Huttenlocher, 2012).
  const page = new OffscreenCanvas(NX, NZ), pen = page.getContext("2d", { willReadFrequently: true }); pen.scale(PER, PER); pen.translate(-ORG[0], -ORG[1]); pen.fillStyle = "#fff"; pen.textAlign = "center";
  pen.font = `700 5.1px ${INK}`; pen.letterSpacing = ".42px"; pen.fillText("Cancel", 24.75, ZC + 1.72); pen.font = `700 2.8px ${INK}`; pen.letterSpacing = ".18px"; pen.fillText("By Your Leave", 89.1, 16.4);
  const img = pen.getImageData(0, 0, NX, NZ).data, BIG = 1e6;
  const line = (f, n, get, set) => { const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n); for (let i = 0; i < n; i++) g[i] = get(i); let k = 0; z[0] = -BIG; z[1] = BIG; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = BIG; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) ** 2 + g[v[k]]); } };
  const edt = (test) => { const f = new Float64Array(NX * NZ); for (let i = 0; i < f.length; i++) f[i] = test(img[i * 4 + 3] / 255); for (let y = 0; y < NZ; y++) line(f, NX, (i) => f[y * NX + i], (i, d) => f[y * NX + i] = d); for (let x = 0; x < NX; x++) line(f, NZ, (i) => f[i * NX + x], (i, d) => f[i * NX + x] = d); return f; };
  const out = edt((a) => a >= .5 ? 0 : BIG), into = edt((a) => a >= .5 ? BIG : 0);
  for (let j = 0, k = 0; j < NZ; j++) for (let i = 0; i < NX; i++, k++) {
    const x = ORG[0] + (i + .5) / PER, z = ORG[1] + (j + .5) / PER, c = clamp(Math.floor(x / P + .5), 0, C), r = clamp(Math.floor(z / P + .5), 0, R), n = r * (C + 1) + c, w = wob(x * .9, z * .9) * .07 + wob(x * 3.1, z * 3.1) * .035;
    const yard = Math.max(6 * P - x, x - 15 * P, 7 * P - z, z - 10 * P);      // no tall hedge comes into the button's yard
    plan[k * 4] = Math.max(off(near[n], x, z, THICK / 2), .30 - yard) + w; plan[k * 4 + 1] = clamp((Math.sqrt(out[k]) - Math.sqrt(into[k])) / PER, -2, 2) + w * .3; const u = Math.abs(x - 89) - 12.1, v = Math.abs(z - 15.5) - 2.75, bed = Math.abs(Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)) - .22;
    plan[k * 4 + 2] = Math.min(off(low[n], x, z, .28), bed) + w * .4; plan[k * 4 + 3] = lift(x * .55, z * .55) * .12 + lift(x * 2.3, z * 2.3) * .05;
  }
}

// ---------------------------------------------------------------- leaves and stones: two small tiles, laid piece by piece

const LEAF = 1.2, GRIT = 1.3, TN = 1024;
function tile(lay) {
  const deep = new Float32Array(TN * TN).fill(-9), data = new Uint8Array(TN * TN * 4);
  // One piece: an oval at x, y, turned, leaning; the highest thing at a point is what one sees.
  const piece = (x, y, a, long, wide, z, tx, ty, tone, bulge, rib) => {
    const ca = Math.cos(a), sa = Math.sin(a), r = Math.ceil(long + 1);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const u = (i * ca + j * sa) / long, v = (j * ca - i * sa) / wide, w = u * u + v * v * (1 + .5 * u); if (w > 1) continue;
      const h = z + (tx * i + ty * j) / TN * 12 + bulge * (1 - w) - (rib ? .05 * Math.exp(-v * v * 40) : 0), k = (((Math.round(y) + j) % TN + TN) % TN) * TN + ((Math.round(x) + i) % TN + TN) % TN; if (h <= deep[k]) continue; deep[k] = h;
      const s = rib ? Math.sign(v) * .28 : 0, nu = u * bulge * 1.4 - 0, nv = v * bulge * 1.4 + s, nx = -tx + nu * ca - nv * sa, ny = -ty + nu * sa + nv * ca;
      data[k * 4] = clamp(nx * .5 + .5) * 255; data[k * 4 + 1] = clamp(ny * .5 + .5) * 255; data[k * 4 + 2] = clamp(h) * 255; data[k * 4 + 3] = clamp(tone + (rib ? .12 * Math.exp(-v * v * 60) : 0)) * 255;
    }
  };
  lay(piece); return data;
}
const leaves = tile((piece) => {
  const any = dice(11); for (let i = 0; i < 9000; i++) piece(any() * TN, any() * TN, any() * 6.3, 7 + any() * 4, 3.5 + any() * 2, any() * .3, any() - .5, any() - .5, any() * .4, .06, true);
  // Shoots: leaves in pairs along a short stem, the tip highest and youngest.
  for (let s = 0; s < 3000; s++) {
    const x = any() * TN, y = any() * TN, a = any() * 6.3, z = .2 + .55 * any(), tone = .15 + .55 * any(), n = 4 + Math.floor(any() * 4), size = .75 + .5 * any(), old = any() > .994;
    for (let i = 0; i < n; i++) for (const side of [-1, 1]) { const u = i / n, l = (10.5 - 4 * u) * size, b = a + side * (1.15 - .75 * u) + (any() - .5) * .4, d = i * 5.5 * size; piece(x + Math.cos(a) * d + Math.cos(b) * l * .8, y + Math.sin(a) * d + Math.sin(b) * l * .8, b, l, l * .47, z + u * .2, Math.cos(b) * (.45 - .5 * any()) + (any() - .5) * .3, Math.sin(b) * (.45 - .5 * any()) + (any() - .5) * .3, old ? 1 : tone + u * .28, .07, true); }
  }
});
const stones = tile((piece) => { const any = dice(5); for (let i = 0; i < 16000; i++) { const r = 3 + 6.5 * any() ** 2.2; piece(any() * TN, any() * TN, any() * 6.3, r * (1 + .4 * any()), r * .85, any() * .45, (any() - .5) * .3, (any() - .5) * .3, any(), .12 + r * .035, false); } });

// ---------------------------------------------------------------- words: enamel, brass, slate and chalk

const PW = 4096, PH = 1536, print = new OffscreenCanvas(PW, PH), brush = print.getContext("2d", { willReadFrequently: true });
const center = (x, y, size, weight, rows, gap) => { brush.font = `${weight} ${size}px ${INK}`; brush.textAlign = "center"; rows.forEach((row, i) => brush.fillText(row, x, y + i * gap)); };
const PLATES = [
  { box: [0, 0, 1024, 400], rows: ["Are you sure?"], size: 138, y: 247, when: [DOWN - .8, CALL] },
  { box: [2048, 0, 1024, 560], rows: ["Call us", "Tuesdays, 10 to 11"], sizes: [160, 98], y: 255, gap: 150, when: [CALL, BENCH] },
  { box: [3072, 0, 1024, 400], rows: ["Pause instead"], size: 132, y: 246, when: [PAUSE, NEARLY] },
  { box: [0, 576, 1024, 400], rows: ["Nearly there"], size: 148, y: 250, when: [NEARLY, ABOVE] },
  { box: [1024, 576, 1024, 300], rows: ["In loving memory", "of a free trial"], size: 104, y: 128, gap: 112, brass: true, when: [BENCH, PAUSE] },
];
// Chalk on the lawn: x, z of the first letter's foot in metres, and how many points of the picture make a metre.
const FIRST = { text: "By Your Leave: billing with a way out.", x: 21.5, z: 44.35, size: 170, per: 68 }, LAST = { text: "One line, one click, gone.", x: 77, z: 24.6, size: 150, per: 100 };
const SLATE = { text: ["He stayed till lunch.", "Nobody asked him to."], at: [0, 1230, 4096, 300], size: 195 }, chalkAt = (t) => t >= GATE && t < LUNCH ? LAST : FIRST;
function letter(t) {
  brush.fillStyle = "#000"; brush.fillRect(0, 0, PW, PH); brush.fillStyle = "#fff"; brush.strokeStyle = "#fff";
  PLATES.forEach(({ box: [x, y, w, h], rows, size, sizes, y: base, gap = 0, brass, when }) => {
    brush.lineWidth = brass ? 5 : 11; brush.beginPath(); const e = brass ? 20 : 26; brush.roundRect(x + e, y + e, w - 2 * e, h - 2 * e, brass ? 6 : 34); brush.stroke();
    rows.forEach((row, i) => { const draw = () => center(x + w / 2, y + base + i * gap, sizes ? sizes[i] : size, brass ? 400 : 600, [row], 0); if (t >= when[0] && t < when[1]) stage.says(row, draw); else draw(); });
  });
  brush.textAlign = "left"; const c = chalkAt(t), draw = () => { brush.font = `600 ${c.size}px ${INK}`; brush.fillText(c.text, 10, 1160); }; if (t < DIVE + .3 || t > UP - .6 && t < LUNCH) stage.says(c.text, draw); else draw();
  if (t >= LUNCH) { let x = 10; for (const row of SLATE.text) { brush.font = `600 ${SLATE.size}px ${INK}`; stage.says(row, () => brush.fillText(row, x, SLATE.at[1] + 205)); x += brush.measureText(row + " ").width; } }
}

// Footprints, and the strip of gravel the walk has disturbed: red and green of one picture of the whole garden.
const marks = new OffscreenCanvas(NX, NZ);
{
  const pen = marks.getContext("2d"), any = dice(77); pen.fillStyle = "#000"; pen.fillRect(0, 0, NX, NZ); pen.scale(PER, PER); pen.translate(-ORG[0], -ORG[1]); pen.globalCompositeOperation = "lighter";
  // Corners are cut a little, as people do.
  const pts = [[80, ZC], [73, ZC], ...WALK], path = pts.map((p, i) => i && i < pts.length - 1 ? [p[0] * .7 + (pts[i - 1][0] + pts[i + 1][0]) * .15, p[1] * .7 + (pts[i - 1][1] + pts[i + 1][1]) * .15] : p);
  pen.strokeStyle = "#003000"; pen.lineJoin = "round"; for (const w of [.95, .7, .45]) { pen.lineWidth = w; pen.beginPath(); path.forEach((p) => pen.lineTo(...p)); pen.stroke(); }
  let left = 0, side = 1; for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; while (left < l) { const x = a[0] + u[0] * left - u[1] * .11 * side, y = a[1] + u[1] * left + u[0] * .11 * side; pen.save(); pen.translate(x, y); pen.rotate(Math.atan2(u[1], u[0]) + side * .12 + (any() - .5) * .1); pen.fillStyle = "#e00000"; pen.beginPath(); pen.ellipse(.06, 0, .10, .055, 0, 0, 7); pen.ellipse(-.10, 0, .055, .042, 0, 0, 7); pen.fill(); pen.restore(); side = -side; left += .68 + any() * .06; } left -= l; }
}
// ---------------------------------------------------------------- the garden

const canvas = document.querySelector("#film");
const MEN = 4, DROPS = 120;
const film = stage.rays(canvas, `
    uniform sampler2D plan, leaf, grit, print, marks, fly;
    uniform vec3 eye0, right0, up0, ahead0, eye1, right1, up1, ahead1, sun, sunny, zenith, haze; uniform vec4 men[${MEN}], coat[${MEN}], drop[${DROPS}], shear, plateAt[3], plateOf[3];
    uniform float cut[16], tan2, lens, focus, press, mist, seed, worn, tidy, noon, glare, gold, lane; uniform vec2 sunAt; uniform vec3 chalk; uniform int has;
    const float PI = 3.14159265, P = 2.4, ZC = 20.4, HW = 1.05, H = 2.5, X0 = 36., X1 = 72.; const vec3 ROOM = vec3(51.6, 0, 15.75);
    float rnd() { return chance(); }
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .27 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .08; }

    struct Hit { float far; vec3 n; int is; vec2 uv; };
    vec4 lies(vec2 q) { return textureLod(plan, (q - vec2(${ORG})) / vec2(${SIZE}), 0.); }
    float brick(float d, float y) { vec2 q = vec2(d, y) + .07; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .07; }
    bool name(vec2 q) { return abs(q.x - 89.) < 12.1 && abs(q.y - 15.5) < 2.75; }      // the bed with the name in it
    bool button(vec2 q) { return q.x > 14.4 && q.x < 36. && q.y > 16.8 && q.y < 24.; }
    float sunk(vec2 q) { return button(q) ? press : 0.; }
    // The hedges. What is cut is taken out of the plan, hedge by hedge, down to what is left of it.
    float green(vec3 p) {
      vec4 m = lies(p.xz); float y = p.y - m.a, s = max(abs(p.z - ZC) - HW, max(X0 - .5 - p.x, p.x - X1 - .1)), d = brick(max(m.r, -s), y - H);
      if (m.b < 1.9) d = min(d, brick(max(m.b, -s), y - (p.x > 72. ? .45 : 1.)));
      if (m.g < 1.9) d = min(d, brick(m.g, y + sunk(p.xz) - (p.x > 72. ? .50 : .60)));
      if (s < .6) { int i = clamp(int(floor((p.x - X0) / P + .5)), 0, 15); if (cut[i] > .01) d = min(d, brick(max(i == 0 ? m.b : m.r, s), p.y - cut[i])); }
      if (p.x > 72.8 && p.x < 76.) { vec3 q = vec3(p.x - 74.4, p.y, abs(p.z - ZC) - 2.6); d = min(d, max(length(q.xz) - .85 + q.y * .27, q.y - 3.)); }      // two clipped cones at the gate
      return d;
    }
    vec2 around_(vec3 p, bool top, vec2 n) { return top ? p.xz : vec2(abs(n.x) > abs(n.y) ? p.z : p.x, p.y); }      // where on the tile of leaves, for a face that looks towards n
    bool hedges(vec3 o, vec3 d, inout Hit hit, int how, float grow) {
      float lid = o.x > 71. || d.x > 0. && how == 0 ? 3.15 : H + .15, t = 0., end = hit.far; if (o.y > lid) { if (d.y >= 0.) return false; t = (lid - o.y) / d.y; } else if (d.y > 0.) end = min(end, (lid - o.y) / d.y);
      int most = how == 0 ? 160 : how == 1 ? 60 : 34; float reach = how == 0 ? 1e4 : 14.; end = min(end, reach);
      vec2 n = vec2(0); for (int k = 0; k < most; k++) {
        if (t >= end) return false; vec3 p = o + d * t; float h = green(p);
        if (how == 0 && h < .10) {
          float y = p.y - lies(p.xz).a; bool top = y > (p.x > 72.8 && p.x < 76. ? 9. : cut[clamp(int(floor((p.x - X0) / P + .5)), 0, 15)]) - .05 && abs(p.z - ZC) < HW || y > H - .06 || y < 1.03 && y > .97 && lies(p.xz).b < .02 || p.x > 76. && y > .42 && y < .48 || lies(p.xz).g < .02 && y > .40;
          if (n == vec2(0) && !top) { const vec3 E = vec3(.12, 0, 0); n = vec2(green(p + E.xyy) - green(p - E.xyy), green(p + E.yyx) - green(p - E.yyx)); }
          float s = textureLod(leaf, around_(p, top, n) / ${LEAF.toFixed(2)}, max(0., log2(t * grow * 850.))).b, lean = top ? abs(d.y) : abs(dot(normalize(n), d.xz)), amp = .085 * clamp(2.6 * lean, .18, 1.); h += amp * (.5 - s);
          if (h < .0012 + t * grow * .5) { hit.far = t; hit.is = 2; return true; } t += max(h * .6, .0025 / clamp(lean, .05, 1.));
        } else { n = vec2(0); if (h < .012) { hit.far = t; hit.is = 2; return true; } t += how == 0 ? h - .05 : max(h, .01); }      // the leaves stand out by so much
      }
      if (how == 0) { hit.far = t; hit.is = 2; return true; } return false;
    }
    vec3 leaning(vec3 p) { const vec2 E = vec2(1, -1) * .06; return normalize(E.xyy * green(p + E.xyy) + E.yyx * green(p + E.yyx) + E.yxy * green(p + E.yxy) + E.xxx * green(p + E.xxx)); }

    // ---- built things
    void box(vec3 o, vec3 d, vec3 lo, vec3 hi, int is, inout Hit hit) { vec3 m = 1. / d, a = (lo - o) * m, b = (hi - o) * m, s = min(a, b), e = max(a, b); float f = max(max(s.x, s.y), s.z), g = min(min(e.x, e.y), e.z); if (f > g || f < 1e-3 || f > hit.far) return; hit = Hit(f, -sign(d) * step(s.yzx, s.xyz) * step(s.zxy, s.xyz), is, vec2(0)); }
    void ball(vec3 o, vec3 d, vec3 c, float r, int is, inout Hit hit) { vec3 v = o - c; float b = dot(v, d), q = b * b - dot(v, v) + r * r; if (q < 0.) return; float f = -b - sqrt(q); if (f > 1e-3 && f < hit.far) hit = Hit(f, (v + d * f) / r, is, vec2(0)); }
    void caps(vec3 o, vec3 d, vec3 a, vec3 b, float r, int is, float k, inout Hit hit) {
      vec3 ba = b - a, oa = o - a; float bb = dot(ba, ba), bd = dot(ba, d), bo = dot(ba, oa), od = dot(d, oa), oo = dot(oa, oa), A = bb - bd * bd, B = bb * od - bo * bd, D = bb * oo - bo * bo - r * r * bb, h = B * B - A * D; if (h < 0.) return;
      float t = (-B - sqrt(h)) / A, y = bo + t * bd; if (y <= 0. || y >= bb) { vec3 oc = y <= 0. ? oa : o - b; float e = dot(d, oc), c = dot(oc, oc) - r * r; h = e * e - c; if (h < 0.) return; t = -e - sqrt(h); y = y <= 0. ? 0. : bb; }
      if (t > 1e-3 && t < hit.far) { vec3 q = oa + d * t; hit = Hit(t, (q - ba * clamp(y / bb, 0., 1.)) / r, is, vec2(k, 0)); }
    }
    void disc(vec3 o, vec3 d, vec3 c, float r, int is, float k, inout Hit hit) { float t = (c.y - o.y) / d.y; if (t < 1e-3 || t > hit.far) return; if (length((o + d * t).xz - c.xz) < r) hit = Hit(t, vec3(0, -sign(d.y), 0), is, vec2(k, 1)); }
    // An umbrella is a cap of a ball in eight cloths, scalloped between its ribs.
    void umbrella(vec3 o, vec3 d, vec3 c, float turn, int who, inout Hit hit) {
      const float S = .86; vec3 v = o - c + vec3(0, S - .32, 0); float b = dot(v, d), q = b * b - dot(v, v) + S * S; if (q < 0.) return; q = sqrt(q);
      for (int k = 0; k < 2; k++) { float t = k == 0 ? -b - q : -b + q; if (t < 1e-3 || t > hit.far) continue; vec3 w = v + d * t; float a = atan(w.z, w.x) + turn, rib = abs(fract(a * 4. / PI) - .5) * 2.; if (w.y < S - .30 + .055 * (1. - rib * rib)) continue; hit = Hit(t, w / S * (k == 0 ? 1. : -1.), 11, vec2(float(who), a * 4. / PI)); return; }
    }
    void person(vec3 o, vec3 d, int i, inout Hit hit) {
      vec4 m = men[i]; vec3 c = vec3(m.x, 1., m.y), v = o - c; float b = dot(v, d); if (b * b - dot(v, v) + 2.2 < 0.) return;
      vec2 f = vec2(cos(m.z), sin(m.z)), s = vec2(-f.y, f.x); float w = sin(m.w), k = float(i);
      #define AT(F, S, Y) vec3(m.x + f.x * (F) + s.x * (S), Y, m.y + f.y * (F) + s.y * (S))
      if (coat[i].a < 1.5) {
        caps(o, d, AT(0., .0, .80), AT(.03, 0., 1.38), .19, 12, k, hit); caps(o, d, AT(0., -.17, 1.36), AT(0., .17, 1.36), .09, 12, k, hit); ball(o, d, AT(.05, 0., 1.62), .115, 15, hit);
        caps(o, d, AT(0., .09, .8), AT(.26 * w, .10, .08), .07, 16, k, hit); caps(o, d, AT(0., -.09, .8), AT(-.26 * w, -.10, .08), .07, 16, k, hit); caps(o, d, AT(.26 * w, .10, .05), AT(.26 * w + .17, .11, .04), .045, 16, k, hit); caps(o, d, AT(-.26 * w, -.10, .05), AT(-.26 * w + .17, -.11, .04), .045, 16, k, hit);
        caps(o, d, AT(0., .2, 1.32), AT(.24, .12, 1.12), .055, 12, k, hit); caps(o, d, AT(.24, .12, 1.12), AT(.14, .06, 1.42), .045, 12, k, hit); umbrella(o, d, AT(.08, .02, 2.1), m.z + .2, i, hit);
      } else {      // sitting, with a straw hat
        caps(o, d, AT(0., 0., .55), AT(.05, 0., 1.0), .18, 12, k, hit); caps(o, d, AT(.03, -.17, .98), AT(.03, .17, .98), .085, 12, k, hit); disc(o, d, AT(.10, 0., 1.30), .215, 17, 0., hit); caps(o, d, AT(.10, 0., 1.30), AT(.10, 0., 1.33), .105, 17, 1., hit);
        for (float q = -1.; q < 2.; q += 2.) { caps(o, d, AT(.05, .10 * q, .52), AT(.48, .13 * q, .52), .075, 16, k, hit); caps(o, d, AT(.48, .13 * q, .50), AT(.55, .13 * q, .08), .06, 16, k, hit); caps(o, d, AT(.55, .13 * q, .05), AT(.72, .15 * q, .04), .045, 18, k, hit); caps(o, d, AT(.06, .20 * q, .95), AT(.22, .27 * q, .72), .055, 12, k, hit); caps(o, d, AT(.22, .27 * q, .72), AT(.42, .06 * q, .78 + .1 * m.w), .045, 12, k, hit); }
        box(o, d, AT(.47, 0., .80 + .1 * m.w) - vec3(.06, .02, .05), AT(.47, 0., .80 + .1 * m.w) + vec3(.06, .025, .05), 13, hit);
      }
    }
    const vec3 B0 = vec3(48.50, 0, 17.25);      // the bench, against the west hedge of the little room, facing the morning
    vec3 seat(vec3 p) { p -= B0; return vec3(-p.z, p.y, p.x); } vec3 facing_(vec3 n) { return vec3(n.z, n.y, -n.x); }
    // One piece of wood: a box whose edges are worn round. uv.x says which piece, and which way its grain runs (x, y or z).
    void slat(vec3 o, vec3 d, vec3 lo, vec3 hi, float id, float along, inout Hit hit) {
      float was = hit.far; box(o, d, lo, hi, 6, hit); if (hit.far == was) return; vec3 p = o + d * hit.far, m = (lo + hi) * .5, e = (hi - lo) * .5, v = p - m; float r = .0055 + .003 * noise(vec2(dot(p, vec3(9.)), id));
      vec3 w = max(abs(v) - e + r, 0.) / r; w *= w; hit.n = normalize(hit.n + sign(v) * w * (1. - abs(hit.n)) * 1.1); hit.uv = vec2(id + along * 100., 0);
    }
    void bench(vec3 o, vec3 d, bool any, inout Hit hit) {
      vec3 q = seat(o); d = vec3(-d.z, d.y, d.x); float was = hit.far; Hit all = Hit(hit.far, vec3(0), 0, vec2(0)); box(q, d, vec3(-.95, 0, -.1), vec3(.95, 1.15, .75), 1, all); if (all.is == 0 && !(abs(q.x) < .95 && q.z < .75 && q.z > -.1 && q.y < 1.15)) return;
      slat(q, d, vec3(-.78, .885, .02), vec3(.78, 1.035, .062), 1., 0., hit); slat(q, d, vec3(-.78, .52, .025), vec3(.78, .575, .062), 2., 0., hit); for (float i = 0.; i < 11.; i++) slat(q, d, vec3(-.735 + i * .139, .57, .034), vec3(-.665 + i * .139, .89, .052), 10. + i, 1., hit);
      for (float i = 0.; i < 6.; i++) slat(q, d, vec3(-.85, .425, .085 + i * .084), vec3(.85, .447, .158 + i * .084), 30. + i, 0., hit);
      for (float i = -1.; i < 2.; i += 2.) { slat(q, d, vec3(.82 * i - .04, 0, .01), vec3(.82 * i + .04, 1.06, .075), 50. + i, 1., hit); slat(q, d, vec3(.82 * i - .04, 0, .52), vec3(.82 * i + .04, .66, .59), 53. + i, 1., hit); slat(q, d, vec3(.82 * i - .05, .66, .06), vec3(.82 * i + .05, .695, .64), 56. + i, 2., hit); }
      if (d.z < 0.) { float t = (.0655 - q.z) / d.z; vec2 u = (q + d * t).xy - vec2(0, .960); if (t > 1e-3 && t < hit.far && abs(u.x) < .205 && abs(u.y) < .060) hit = Hit(t, vec3(0, 0, 1), 7, vec2(u.x / .41 + .5, .5 - u.y / .12)); }
      if (hit.far < was) hit.n = facing_(hit.n);
    }
    // Half a sandwich with one bite gone, on the paper it came in.
    const vec3 MEAL = vec3(-.21, .447, .27);
    float wild(vec3 p) { return noise(p.xy + p.z * 3.7) * .5 + noise(p.zy * 1.3 + p.x * 2.9 + 5.) * .5; }
    float bread(vec3 p, out float k) {
      float y = p.y; vec2 q = p.xz; float legs = max(dot(q - vec2(0, .078), vec2(.70711)), dot(q - vec2(0, .078), vec2(-.70711, .70711))), tri = max(legs, -q.y - .052), wav = .005 * sin(q.x * 95.) + .004 * sin(q.x * 47. + 2.) + .003 * sin(q.x * 210. + q.y * 130.);
      // A slice sags towards its cut, has a round crust on two sides and holes in its crumb; teeth leave small round steps.
      float sag = .003 * smoothstep(.02, -.05, q.y), pore = wild(p * 330.), fine = wild(p * 900.), torn = .0014 * smoothstep(.42, .20, pore) + .0004 * (fine - .5);
      vec2 u = vec2(legs + .004, abs(y - .012) - .008), v = vec2(legs + .005, abs(y - .060 + sag) - .008); float a = length(max(u, 0.)) + min(max(u.x, u.y), 0.) - .004, b = length(max(v, 0.)) + min(max(v.x, v.y), 0.) - .004; a = max(a, -q.y - .052); b = max(b, -q.y - .0515 - sag); float skin = smoothstep(-.001, -.003, max(legs, abs(y - (y < .035 ? .012 : .060 - sag)) - .012)); a += torn * skin; b += torn * skin;
      float ham = max(tri - .002 - .3 * wav, abs(y - .0275 - wav * .22) - .0022), cheese = max(tri - .004, abs(y - .0335) - .0022), leafy = max(tri - .009 - wav * 1.3, abs(y - .0415 - wav * .8 - .05 * max(0., tri + .01)) - .0011), h = min(min(a, b), min(ham, min(leafy, cheese)));
      k = h == a || h == b ? 0. : h == ham ? 1. : h == leafy ? 2. : 3.; vec2 c = q - vec2(-.093, -.052); float l = length(c), bite = min(l - .048, length(c - vec2(-.035, .004)) - .040) - .0032 * abs(sin(atan(c.y, c.x) * 9.)) - .002 * sin(y * 190.); return max(h, -bite + (k == 0. ? .0016 * (pore - .5) : 0.));
    }
    mat2 round_(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
    // Greaseproof paper: flat where it is held down, creased where it was folded, its far corner standing up.
    float sheet(vec2 u) { float a = abs(fract(u.x * 9.3 + .35) - .5), b = abs(fract(u.y * 11. + .2 + .15 * sin(u.x * 20.)) - .5), c = noise(u * 26.) * .6 + noise(u * 58. + 4.) * .4; vec2 f = abs(u) / vec2(.165, .125); float free = smoothstep(.45, 1., max(f.x, f.y)); return .0012 + (.0045 * c + .0022 * (a + b)) * (.25 + free) + .020 * smoothstep(.60, 1.1, dot(u, vec2(-3.4, -4.4))) + .010 * free * free * noise(u * 9. + 2.); }
    void lunch(vec3 o, vec3 d, inout Hit hit) {
      o = seat(o); d = vec3(-d.z, d.y, d.x); Hit all = Hit(hit.far, vec3(0), 0, vec2(0)); vec3 e = vec3(.21, 0, .20); box(o, d, MEAL - e, MEAL + e + vec3(0, .080, 0), 1, all); if (all.is == 0) return; const vec2 E = vec2(1, -1) * 5e-4; float k; mat2 r = round_(3.36), w = round_(.22);
      // The paper first, then what stands on it.
      { float t = all.far, step_ = 0.; for (int i = 0; i < 110; i++) { vec3 p = o + d * t - MEAL; vec2 u = w * p.xz; float h = p.y - sheet(u); if (h < 3e-4) { vec2 f = abs(u) - vec2(.165, .125) - .002 * sin(u.yx * 70.); if (max(f.x, f.y) < 0. && t < hit.far) { const vec2 G = vec2(1.2e-3, 0); vec2 g = vec2(sheet(u + G.xy) - sheet(u - G.xy), sheet(u + G.yx) - sheet(u - G.yx)) / (2. * G.x); vec3 n = vec3(-g.x, 1., -g.y); n.xz = n.xz * w; n = normalize(n); hit = Hit(t, facing_(dot(n, d) > 0. ? -n : n), 14, u); } if (max(f.x, f.y) < 0.) break; } t += max(h * .6, 4e-4); if (p.y < -.0005 || t > hit.far) break; } }
      float t = all.far; for (int i = 0; i < 90; i++) { vec3 p = o + d * t - MEAL - vec3(0, .003, 0); p.xz = r * p.xz; if (t > hit.far || max(abs(p.x), abs(p.z)) > .20 || p.y > .085 || p.y < -.002) break; float h = bread(p, k); if (h < 2e-4) { float z; vec3 n = E.xyy * bread(p + E.xyy, z) + E.yyx * bread(p + E.yyx, z) + E.yxy * bread(p + E.yxy, z) + E.xxx * bread(p + E.xxx, z); n.xz = n.xz * r; float legs = max(dot(p.xz - vec2(0, .078), vec2(.70711)), dot(p.xz - vec2(0, .078), vec2(-.70711, .70711))), mid = p.y < .035 ? .012 : .060; hit = Hit(t, facing_(normalize(n)), 13, vec2(k, legs)); break; } t += max(h * .7, 2e-4); }
      // Two ants, who have not been told that the trial is over; reckoned in millimetres, or they are lost in the rounding.
      for (float i = 0.; i < 2.; i++) {
        vec2 at_ = i < .5 ? vec2(.128, .070) : vec2(.070, .100); vec3 c = MEAL + vec3(at_.x, .0072 + sheet(w * at_), at_.y), f = i < .5 ? vec3(-.8, 0, -.6) : vec3(.3, 0, -.95), s = vec3(-f.z, 0, f.x), v = o - c, up_ = vec3(0, 1, 0); float b = -dot(v, d); if (dot(v, v) - b * b > 2e-4) continue; v = (v + d * b) * 1e3 - d * 30.; Hit bug = Hit(60., vec3(0), 0, vec2(0));
        caps(v, d, f * -5.6, f * -3.4, 2.1, 19, 0., bug); caps(v, d, f * -1.2, f * 1.2, 1.1, 19, 0., bug); ball(v, d, f * 3.9 + up_ * .4, 1.45, 19, bug); for (float g = -1.; g < 2.; g++) for (float z = -1.; z < 2.; z += 2.) { vec3 knee = s * z * 3.8 + f * g * 2.6 + up_ * 1.4, foot = s * z * 6.8 + f * g * 5. - up_ * 5.; caps(v, d, f * g * .6, knee, .36, 19, 0., bug); caps(v, d, knee, foot, .28, 19, 0., bug); }
        float t = b + (bug.far - 30.) * 1e-3; if (bug.is > 0 && t < hit.far) hit = Hit(t, facing_(bug.n), 19, vec2(0));
      }
    }
    float stone(vec3 p) { vec2 q = vec2(length(p.xz), p.y); vec2 a = abs(q - vec2(1.2, .25)) - vec2(.10, .25), b = abs(q - vec2(1.2, .50)) - vec2(.17, .035), e = abs(q - vec2(0, .5)) - vec2(.085 + .03 * cos(q.y * 9.), .5); float h = min(length(max(a, 0.)) + min(max(a.x, a.y), 0.), length(max(b, 0.)) + min(max(b.x, b.y), 0.) - .015); h = min(h, length(max(e, 0.)) + min(max(e.x, e.y), 0.)); float bowl = max(abs(length(q - vec2(0, 1.62)) - .62) - .025, q.y - 1.17); return min(h, min(bowl, length(q - vec2(0, 1.12)) - .07)); }
    void fountain(vec3 o, vec3 d, bool any, inout Hit hit) {
      vec3 v = o - ROOM; float b = dot(v.xz, d.xz), a = dot(d.xz, d.xz), q = b * b - a * (dot(v.xz, v.xz) - 2.1); if (q < 0.) return; q = sqrt(q); float t = max((-b - q) / a, 1e-3), end = min((-b + q) / a, hit.far); if (v.y > 1.25 && d.y < 0.) t = max(t, (1.25 - v.y) / d.y); if (d.y < 0.) end = min(end, -v.y / d.y);
      if (d.y < 0.) { float w = (.42 - v.y) / d.y; if (w > 1e-3 && w < hit.far && length(v.xz + d.xz * w) < 1.12) { hit = Hit(w, vec3(0, 1, 0), 9, vec2(0)); end = min(end, w); } }
      for (int i = 0; i < 60 && t < end; i++) { vec3 p = v + d * t; float h = stone(p); if (h < 1e-3) { const vec2 E = vec2(1, -1) * .002; hit = Hit(t, normalize(E.xyy * stone(p + E.xyy) + E.yyx * stone(p + E.yyx) + E.yxy * stone(p + E.yxy) + E.xxx * stone(p + E.xxx)), 8, vec2(0)); break; } t += max(h * .9, 1e-3); if (d.y > 0. && v.y + d.y * t > 1.3) break; }
      if (!any) for (int i = 0; i < ${DROPS}; i++) if (drop[i].w > 0.) ball(v, d, drop[i].xyz, drop[i].w, 10, hit);
    }
    void gate(vec3 o, vec3 d, inout Hit hit) {
      for (float s = -1.; s < 2.; s += 2.) {
        vec3 c = vec3(72., 0, ZC + s * 1.22); box(o, d, c - vec3(.33, 0, .33), c + vec3(.33, 2.75, .33), 3, hit); box(o, d, c + vec3(-.42, 2.75, -.42), c + vec3(.42, 2.90, .42), 3, hit); box(o, d, c + vec3(-.38, 0, -.38), c + vec3(.38, .3, .38), 3, hit); ball(o, d, c + vec3(0, 3.17, 0), .29, 3, hit);
        // The iron leaves stand open, outward.
        vec2 h = vec2(72.3, ZC + s * .92), u = normalize(vec2(1., s * .22)), n = vec2(-u.y, u.x); float t = dot(h - o.xz, n) / dot(d.xz, n); vec3 p = o + d * t; float a = dot(p.xz - h, u), y = p.y; if (t < 1e-3 || t > hit.far || a < 0. || a > .92 || y < .06) continue;
        float topy = 1.75 + .35 * sin(a / .92 * PI * .5); float bar = abs(fract(a / .115) - .5) * .115; bool iron = y < topy && (bar < .012 || abs(y - .2) < .018 || abs(y - 1.2) < .018 || topy - y < .03 || a < .03 || a > .89) || y < topy + .1 && bar < .014 * (topy + .1 - y) / .1; if (iron) hit = Hit(t, vec3(n.x, 0, n.y) * -sign(dot(d.xz, n)), 4, vec2(0));
      }
    }
    void plates(vec3 o, vec3 d, inout Hit hit) {
      for (int i = 0; i < 3; i++) {
        vec4 a = plateAt[i], b = plateOf[i]; if (b.w < 0.) continue; vec3 n = vec3(cos(a.w), 0, sin(a.w)), u = vec3(n.z, 0, -n.x); 
        float t = dot(a.xyz - o, n) / dot(d, n); vec3 q = o + d * t - a.xyz; vec2 e = vec2(dot(q, u), q.y), r = abs(e) - b.xy + .045; if (t > 1e-3 && t < hit.far && length(max(r, 0.)) < .045 && max(r.x, r.y) < .045) { hit = Hit(t, dot(d, n) < 0. ? n : -n, dot(d, n) < 0. ? 5 : 4, vec2(e.x / b.x * .5 + .5, .5 - e.y / b.y * .5) + vec2(float(i) * 2., 0)); }
        if (b.z > 0.) caps(o, d, vec3(a.x, -.1, a.z) - n * .03, vec3(a.x, a.y + b.y * .5, a.z) - n * .03, .018, 4, 0., hit);
      }
    }
    Hit meet(vec3 o, vec3 d, int how, float grow) {
      Hit hit = Hit(1e5, vec3(0), 0, vec2(0)); float f = -o.y / d.y; if (f > 1e-4) { vec2 q = (o + d * f).xz; if (press > 0. && button(q)) { f = (-press - o.y) / d.y; } hit = Hit(f, vec3(0, 1, 0), 1, vec2(0)); }
      bool any = how > 0; if ((has & 1) > 0) gate(o, d, hit); if ((has & 2) > 0) bench(o, d, any, hit); if ((has & 4) > 0) fountain(o, d, any, hit); if ((has & 8) > 0) plates(o, d, hit); if ((has & 16) > 0) lunch(o, d, hit);
      if ((has & 32) > 0) for (int i = 0; i < ${MEN}; i++) if (coat[i].a > 0.) person(o, d, i, hit); if ((has & 64) > 0) umbrella(o, d, vec3(49.3, .47, 15.35), .3, 0, hit);
      hedges(o, d, hit, how, grow); return hit;
    }

    // ---- light
    vec3 sky(vec3 d) {
      float up = max(d.y, 0.), s = max(dot(d, sun), 0.); vec3 c = mix(haze, zenith, 1. - exp(-up * 3.2)); c += sunny * (.035 * pow(s, 5.) + .10 * pow(s, 40.)) * (1. - noon); return c;
    }
    // The shadow of a pair of shears, whose owner is somewhere up there on the right.
    float blades(vec3 p) {
      if (shear.w < .01) return 0.; vec2 q = p.xz - sun.xz / sun.y * p.y * .15 - shear.xy; q.x = -q.x; float a = shear.z, m = 0.;
      for (float s = -1.; s < 2.; s += 2.) { vec2 u = vec2(cos(a), sin(a) * s), v = vec2(dot(q, u), dot(q, vec2(-u.y, u.x)) * s); float w = mix(1.05, .06, clamp(v.x / 7.5, 0., 1.)); m = max(m, smoothstep(.16, -.10, max(max(-v.x - .4, v.x - 7.5), max(-v.y - .10, v.y - w)))); vec2 g = vec2(-v.x, v.y); m = max(m, smoothstep(.16, -.10, max(max(-g.x, g.x - 6.), abs(g.y - .05 * g.x + .1) - .26))); }
      return m * shear.w;
    }
    vec3 shade(vec3 p, vec3 n, float jig) { vec3 l = normalize(sun + jig * (vec3(rnd(), rnd(), rnd()) + vec3(rnd(), rnd(), rnd()) - 1.)); // The golden letters are never in a hedge's shade: a half-lit l reads as an exclamation mark.
      Hit h = meet(p + n * .03 + (button(p.xz) && p.y > .3 ? l * 9. : vec3(0)), l, 1, 0.); return h.is == 0 || h.is == 10 ? sunny * (1. - .97 * blades(p)) : h.is == 11 ? sunny * .07 * coat[int(h.uv.x)].rgb : vec3(0); }
    vec3 around(vec3 n) { float a = rnd() * 2. * PI, z = rnd() * 2. - 1.; return normalize(n + vec3(sqrt(1. - z * z) * vec2(cos(a), sin(a)), z) * .999); }
    const vec3 CHIP = vec3(.74, .72, .66), SAND = vec3(.46, .40, .30), LAWN = vec3(.030, .054, .020), YEW = vec3(.036, .070, .020);
    vec3 plain(Hit h, vec3 p) { return h.is == 2 ? YEW * 1.25 : h.is == 1 ? button(p.xz) || name(p.xz) ? CHIP : (p.x > 72.6 && abs(p.z - ZC) > 1. || p.x < -.5 || p.z < -.5 || p.z > 41.3 ? LAWN : SAND) : h.is == 5 ? vec3(.7) : h.is == 11 ? coat[int(h.uv.x)].rgb : vec3(.3, .28, .24); }
    vec3 env(vec3 d) { return d.y > .22 ? sky(d) : mix(YEW * (sunny * .10 + zenith * .5), sky(vec3(d.x, .22, d.z)), smoothstep(.05, .30, d.y)); }

    // ---- stuff: colour, a normal, how much of the sky's light gets in
    float veil = 1.;
    void leafage(vec3 p, vec3 N, float lod, out vec3 tone, out vec3 n, out float in_, out float thin) {
      bool top = N.y > .72; vec4 m = lies(p.xz); vec3 T = top ? vec3(1, 0, 0) : abs(N.x) > abs(N.z) ? vec3(0, 0, 1) : vec3(1, 0, 0), B = top ? vec3(0, 0, 1) : vec3(0, 1, 0); vec2 uv = around_(p, top, N.xz);
      lod += .4; vec4 a = textureLod(leaf, uv / ${LEAF.toFixed(2)}, max(0., lod)), b = textureLod(leaf, uv / 9.7 + .37, max(0., lod - 2.6)), c = textureLod(leaf, uv.yx / 31. + .11, max(0., lod - 4.3)); float far_ = smoothstep(1.5, 4.5, lod);
      vec2 r = (a.rg * 2. - 1.) * 1.05 + (b.rg * 2. - 1.) * mix(.35, .95, far_) + (c.rg * 2. - 1.) * .35 * far_; n = normalize(N + T * r.x + B * r.y);
      float broad = fbm(uv * .35 + 5.), blot = fbm(uv * 1.7), hgt = mix(a.b, b.b, .55 * far_), age = mix(a.a, b.a, .5 * far_ + .1);
      tone = mix(vec3(.015, .036, .018), vec3(.044, .082, .026), age * 1.2); tone = mix(tone, vec3(.090, .132, .036), smoothstep(.60, .95, age + .3 * (blot - .5) + .25 * (hgt - .5)) * .70); tone = mix(tone, vec3(.026, .058, .038), .6 * smoothstep(.45, .72, broad)); tone = mix(tone, vec3(.070, .088, .028), .35 * smoothstep(.56, .8, fbm(uv * .8 + 40.))); if (m.g < .05 && p.y < 1.) tone = mix(tone * .75, vec3(.020, .046, .022), .5);
      if (m.g < .12 && p.x < 72. && p.y < 1. && p.x < 35.6 && p.x > 14.9) tone = mix(vec3(.090, .098, .018), vec3(.31, .25, .040), clamp(age * .9 + .35 * (hgt - .4) + .2 * (blot - .5), 0., 1.)) * gold + tone * (1. - gold);
      if (a.a > .985 && lod < 2.) tone = vec3(.105, .066, .034);
      { vec2 l = vec2(dot(sun, T), dot(sun, B)) / (abs(dot(sun, N)) + .35) * .016; float cover = 0.; for (float i = 1.; i < 4.; i++) cover = max(cover, textureLod(leaf, (uv + l * i) / ${LEAF.toFixed(2)}, max(0., lod)).b - a.b - .10 * i); veil = 1. - .80 * smoothstep(.02, .16, cover) * (1. - far_); }
      in_ = mix(.10, 1.10, smoothstep(.22, .85, hgt)) * (1. - .15 * smoothstep(.7, .3, blot)); thin = smoothstep(.45, .9, hgt); if (!top) in_ *= mix(.75, 1., smoothstep(0., .5, p.y));
      // Where it has just been cut one sees the inside: twigs, dry and brown, and pale ends of wood.
      float s = abs(p.z - ZC) - HW; int i = clamp(int(floor((p.x - X0) / P + .5)), 0, 15); float raw = cut[i] < (i == 0 ? .9 : 2.4) && p.x > X0 - .7 && p.x < X1 - 1. && (i == 0 ? m.b : m.r) < -.035 ? (abs(s) < .10 && !top ? 1. : s < 0. && top ? .85 : 0.) : 0.; raw *= 1. - .5 * tidy;
      if (raw > 0.) { float twig = pow(noise(vec2(uv.x * 60. + uv.y * 25., uv.y * 9.)), 3.) + .6 * a.b, end = step(.80, hash(floor(uv * 34.))) * smoothstep(.36, .2, length(fract(uv * 34.) - .5)); vec3 w = mix(vec3(.050, .030, .017), vec3(.24, .145, .075), clamp(twig, 0., 1.)); w = mix(w, vec3(.68, .53, .31), end); tone = mix(tone, w, raw * (1. - .35 * smoothstep(.5, .7, a.a))); thin *= 1. - raw; n = normalize(mix(n, N, .5 * raw)); in_ = mix(in_, .35 + .6 * twig, raw); }
    }
    void ground(vec3 p, float lod, out vec3 tone, out vec3 n, out float in_, out float mark) {
      vec2 q = p.xz; vec4 m = lies(q); float in_garden = step(-.45, q.x) * step(q.x, 72.45) * step(-.45, q.y) * step(q.y, 41.25), path = in_garden > .5 || name(q) ? 1. : q.x > 72. ? smoothstep(1.02, .98, abs(q.y - ZC) + .02 * (noise(q * 9.) - .5)) : 0.; in_ = 1.; mark = 0.; n = vec3(0, 1, 0);
      vec2 far_ = vec2(smoothstep(5., 2., lod), 0); float broad = fbm(q * .5 + 9.), blot = fbm(q * 2.6);
      if (path > .5) {
        vec4 a = textureLod(grit, q / ${GRIT.toFixed(2)}, max(0., lod - .3)), b = textureLod(grit, q / 7.9 + .2, max(0., lod - 2.8)); vec2 foot = texture(marks, (q - vec2(${ORG})) / vec2(${SIZE})).rg * worn;
        // Raked along the hedges, so the furrows run round every corner with them; feet have been through it.
        float dist = in_garden > .5 ? min(m.r, min(m.b, m.g)) : 1. - abs(q.y - ZC), f = dist / .115 + .5 * (noise(q * 1.3) - .5), calm = (1. - .85 * smoothstep(.05, .2, foot.g)) * smoothstep(0., .12, dist) * (dist < 1.95 ? 1. : 0.) * (1. - .6 * smoothstep(5., 6.4, lod)), rake = sin(f * 2. * PI) * calm; const vec2 E = vec2(.03, 0); vec2 g = vec2(lies(q + E.xy).r - lies(q - E.xy).r, lies(q + E.yx).r - lies(q - E.yx).r) / .06; if (in_garden < .5) g = vec2(0, -sign(q.y - ZC));
        vec3 STONES = button(q) || name(q) ? CHIP : SAND; bool yard = STONES.g > .6; tone = STONES * (button(q) ? 1. - .5 * press : 1.) * (yard ? .82 + .26 * a.a : .62 + .62 * a.a) * (1. + .22 * (broad - .5) + .20 * (blot - .5) + .16 * rake + (yard ? .10 : .25) * (b.a - .5)); tone = mix(tone, tone * vec3(1.08, .92, .78), .5 * step(.72, a.a)); n = normalize(vec3((a.rg * 2. - 1.) * .8 + (b.rg * 2. - 1.) * .25 - g * cos(f * 2. * PI) * .42 * calm, 1.).xzy); in_ = mix(.35, 1., smoothstep(.05, .5, a.b)); 
        tone *= 1. - .52 * smoothstep(.12, .6, foot.r); in_ *= 1. - .3 * smoothstep(.1, .5, foot.r);
        // Moss and dropped needles in the corners.
        if (in_garden > .5) { tone = mix(tone, vec3(.10, .115, .05), .62 * smoothstep(.20, .0, dist + .12 * (blot - .5))); tone = mix(tone, vec3(.075, .055, .03), .5 * step(.62, a.a) * smoothstep(.4, .05, dist)); }
        // Bare earth where a hedge stood, and what has fallen off it.
        float s = abs(q.y - ZC) - .74; if (s < .5 && q.x > X0 - 1.3 && q.x < X1) { float u = (q.x - X0) / P + .5; int i = clamp(int(floor(u)), 0, 15); float gone = i == 1 || i > 14 ? 0. : smoothstep(1.9, .2, cut[i]), x = abs(fract(u) - .5) * P; float side = smoothstep(.0, .03, s) * step(s, .31) * smoothstep(.04, -.02, m.r) * (i == 0 ? smoothstep(.9, .1, cut[i]) : smoothstep(1.9, .2, cut[i])) * (1. - tidy); float bed = max(smoothstep(.47, .40, x + .08 * (blot - .5)) * step(s, .31) * gone, side) * (1. - .62 * smoothstep(2.6, 5., lod)); if (i < 15) { tone = mix(tone, mix(vec3(.085, .055, .034) * (.6 + .8 * b.a), SAND, tidy), bed); float lot = max(.46 * gone * exp(-x * x / .32), .30 * side) * (1. - tidy) * (1. - .6 * smoothstep(2.6, 5., lod)) * smoothstep(.45, .1, s), pick = noise(q * 19. + 3.) * .5 + noise(q * 47.) * .5; vec4 c = textureLod(leaf, q / 1.1 + .5, max(0., lod)); float on = smoothstep(.62 - .42 * lot, .70 - .42 * lot, pick) * step(.02, lot); tone = mix(tone, mix(vec3(.050, .082, .028), vec3(.135, .175, .062), c.a), on); n = normalize(mix(n, normalize(vec3((c.rg * 2. - 1.), .8).xzy), on)); in_ = mix(in_, .4 + .7 * c.b, on); } }
        if (tidy > .5) { vec2 w = vec2((q.x - 46.05) * 205., (q.y - ZC + .82) * 205. + 25.); if (w.x > 0. && w.x < 4090. && w.y > 0. && w.y < 296. && abs(q.y - ZC) < .80) { mark = textureLod(print, (vec2(${SLATE.at.slice(0, 2)}) + w) / vec2(${PW}, ${PH}), max(0., lod - 2.0)).r; tone = mix(tone, vec3(.030, .034, .040) * (.6 + a.a), mark); } }
      } else {
        // Mown up and down; blades, dew, daisies.
        float s = sin(q.x * PI / 1.1 + .1 * sin(q.y)); vec4 a = textureLod(leaf, q * vec2(1.5, .6) + .3, max(0., lod + .8)), b = textureLod(leaf, q / 6.3, max(0., lod - 2.)); tone = LAWN * (1. + .30 * clamp(s * 3., -1., 1.)) * (.6 + .5 * a.b + .5 * b.a) * (1. + .5 * (broad - .5)); tone = mix(tone, vec3(.13, .15, .04), .30 * smoothstep(.5, .75, blot)); n = normalize(vec3((a.rg * 2. - 1.) * .7 + (b.rg * 2. - 1.) * .3, 1.).xzy); in_ = .5 + .6 * a.b;
        tone += vec3(.045, .060, .070) * (1. - noon) * (.4 + .9 * broad); vec2 c = floor(q / .23), u = fract(q / .23) - .5 - .5 * (vec2(hash(c), hash(c + 9.)) - .5); if (hash(c + 31.) > .90 && broad > .42) tone = mix(tone, vec3(.75, .73, .66), smoothstep(.13, .07, length(u)));
        vec2 w = vec2((q.x - chalk.x) * chalk.z + 10., (q.y - chalk.y) * chalk.z + 160.); tone *= 1. - .34 * smoothstep(.06, -.06, abs(q.y - chalk.y + 45. / chalk.z) - 105. / chalk.z); if (w.x > 0. && w.x < 4090. && w.y > 0. && w.y < 208.) { mark = textureLod(print, (vec2(0, 1000) + w) / vec2(${PW}, ${PH}), max(0., lod - 3.)).r * (.90 + .10 * a.a); tone = mix(tone, vec3(.92, .91, .85), mark); }
      }
    }
    vec3 spec; float graze(vec3 d, vec3 n) { return pow(clamp(1. - abs(dot(d, n)), 0., 1.), 5.); }
    void solid(inout Hit h, vec3 p, vec3 d, float lod, out vec3 tone, out vec3 n, out float in_, out float mark, out float thin) {
      n = h.n; in_ = 1.; mark = 0.; thin = 0.; spec = vec3(0); tone = vec3(.3);
      if (h.is == 3 || h.is == 8) { vec2 q = abs(n.y) > .7 ? p.xz : vec2(p.x + p.z, p.y); vec4 a = textureLod(grit, q * 1.7, max(0., lod)); float broad = fbm(q * 1.6 + 3.), run = noise(vec2(q.x * 9., q.y * .9)); tone = mix(vec3(.40, .36, .29), vec3(.26, .25, .22), broad) * (.85 + .3 * a.a); tone = mix(tone, vec3(.14, .15, .07), .7 * smoothstep(.55, .75, fbm(q * 5. + 11.)) * smoothstep(-.2, .8, n.y + .6 - p.y * .2)); tone *= 1. - .3 * smoothstep(.5, .8, run) * step(abs(n.y), .5); n = normalize(n + vec3(a.r - .5, 0., a.g - .5) * .5); if (h.is == 3 && abs(n.y) < .5) { float y = fract(p.y / .46); tone *= 1. - .5 * smoothstep(.02, .008, min(y, 1. - y)); } if (h.is == 8 && p.y < .50 && length(p.xz - ROOM.xz) < 1.12) tone *= .5; }
      else if (h.is == 4) { tone = vec3(.018, .022, .021) * (1. + .5 * noise(p.xy * 40.)); spec = .06 * env(reflect(d, n)); }
      else if (h.is == 5) {
        int i = int(floor(h.uv.x / 2.)); vec2 u = h.uv - vec2(float(i) * 2., 0); vec4 a = plateAt[i], b = plateOf[i]; float row = b.w; vec4 r = row < .5 ? vec4(0, 0, 1024, 400) : row < 1.5 ? vec4(2048, 0, 1024, 560) : row < 2.5 ? vec4(3072, 0, 1024, 400) : vec4(0, 576, 1024, 400);
        mark = textureLod(print, (r.xy + u * r.zw) / vec2(${PW}, ${PH}), max(0., lod + log2(1024. / (b.x * 2.) / 640.) - .5)).r; vec2 m = (u - .5) * b.xy * 2.; float wear = fbm(m * 9. + row * 7.); tone = mix(vec3(.66, .65, .60), vec3(.56, .53, .44), .5 * smoothstep(.45, .8, wear)); tone = mix(tone, vec3(.007, .018, .013), mark);
        // Four screws, a chip at each, and rust that has run down.
        vec2 s = abs(m) - b.xy + .036; vec2 z = vec2(abs(abs(m.x) - b.x + .036), m.y - (m.y > 0. ? 1. : -1.) * (b.y - .036)); float hole = length(s), chip = hole + .008 * (noise(m * 160.) - .5); tone = mix(tone, vec3(.030, .020, .016), smoothstep(.0145, .012, chip)); tone = mix(tone, vec3(.33, .30, .26), smoothstep(.0085, .0075, hole)); tone = mix(tone, vec3(.36, .17, .07), .55 * smoothstep(.010, .0, z.x + .002) * smoothstep(-.14, -.01, z.y) * step(z.y, -.008) * noise(vec2(m.x * 300., row)));
        vec2 w = vec2(noise(m * 26.), noise(m * 26. + 40.)) - .5; n = normalize(h.n + vec3(-h.n.z, 0, h.n.x) * w.x * .10 + vec3(0, 1, 0) * w.y * .10); spec = env(reflect(d, n)) * (.045 + .7 * graze(d, n)) * (1. - .7 * mark); }
      else if (h.is == 6) {      // teak, many winters old: silver, its soft years washed out between the hard ones
        vec3 b = seat(p); h.n = vec3(-h.n.z, h.n.y, h.n.x); float id = mod(h.uv.x, 100.), along = floor(h.uv.x / 100.); vec3 v = along < .5 ? b : along < 1.5 ? b.yzx : b.zxy; vec2 q = vec2(v.x + id * 3.71, v.y + v.z * .83 + id * .377);
        float warp = noise(vec2(q.x * 2.3, id)) * .016 + noise(vec2(q.x * 7., q.y * 9. + id)) * .005, year = q.y + warp, soft_ = 1. - smoothstep(0., 2.5, lod - 1.5);
        float ring = noise(vec2(q.x * .8, year * 210.)), hair = noise(vec2(q.x * 14., year * 950.)), fibre = noise(vec2(q.x * 45., year * 2600.)), stain = fbm(vec2(q.x * 3., year * 26.)); float grain = ring * .5 + hair * .32 + fibre * .18;
        float split = smoothstep(.79, .86, noise(vec2(q.x * 2.6 + 9., year * 330.))) * smoothstep(.35, .6, noise(vec2(q.x * 5., id + 3.)));
        tone = mix(vec3(.062, .072, .084), vec3(.200, .222, .252), smoothstep(.22, .80, grain)); tone *= mix(vec3(1.), vec3(1.14, 1.0, .86), .7 * hash(vec2(id, 7.))) * (.80 + .36 * hash(vec2(id, 2.))); tone = mix(tone, tone * vec3(.62, .58, .54), .75 * smoothstep(.48, .74, stain)); tone *= 1. - .88 * split;
        // Rain stands in the joints and under the rail; green lives there, and grey-green plates of lichen in the light.
        float wet = along < .5 && id > 29. ? smoothstep(.024, .0, abs(fract((b.z - .085) / .084 + .065) - .5) < .5 ? .042 - abs(mod(b.z - .0795, .084) - .042) : 1.) : id > 9.5 && id < 22. ? smoothstep(.09, .0, b.y - .575) + .8 * smoothstep(.05, 0., .885 - b.y) : id < 1.5 ? smoothstep(.022, .0, b.y - .885) : .3 * smoothstep(.2, 0., b.y); tone *= 1. - .50 * clamp(wet, 0., 1.) * (.6 + .6 * stain); tone = mix(tone, vec3(.075, .098, .040) * (.6 + .8 * hair), .55 * clamp(wet, 0., 1.) * smoothstep(.40, .70, fbm(q * vec2(11., 40.))));
        vec2 cell = q * vec2(17., 17.), o = floor(cell); float plate = 9.; for (float i = -1.; i < 2.; i++) for (float j = -1.; j < 2.; j++) { vec2 g = o + vec2(i, j); float z = hash(g + 17.); if (z < .86) continue; plate = min(plate, length(cell - g - .5 - .4 * (vec2(hash(g), hash(g + 5.)) - .5)) / (.05 + 2.4 * (z - .86)) + 1.1 * (noise(cell * 6.) - .5) + .7 * (noise(cell * 19.) - .5) + .4 * (noise(cell * 47.) - .5)); }
        float crusty = smoothstep(1.04, .80, plate); tone = mix(tone, mix(vec3(.150, .180, .125), vec3(.225, .250, .195), smoothstep(.45, .95, plate)) * (.55 + .8 * noise(cell * 24.)), .72 * crusty);
        // Plugs over the screws, their grain across.
        vec2 plug = vec2(9.); if (id > 9.5 && id < 22.) plug = vec2(9.); else if (id < 2.5) plug = vec2(mod(b.x + .735 - .035 + .0695, .139) - .0695, b.y - (id < 1.5 ? .905 : .548)); else if (id > 29. && id < 40.) plug = vec2(abs(b.x) - .60, mod(b.z - .0795, .084) - .042); float l = length(plug); if (l < .0085) { float g = noise(vec2(plug.y * 90. + id, plug.x * 900.)); tone = mix(vec3(.10, .088, .072), vec3(.25, .225, .185), g) * (1. - .75 * smoothstep(.0060, .0072, l) * smoothstep(.0085, .0078, l)); }
        // Where the paper lies, the wood gets no light.
        if (id > 29. && id < 40.) { vec2 f = abs(round_(.22) * (b.xz - MEAL.xz)) - vec2(.155, .115); in_ *= 1. - .70 * smoothstep(.022, -.006, length(max(f, 0.)) + min(max(f.x, f.y), 0.)); } if (id < 1.5) { vec2 f = abs(b.xy - vec2(0, .960)) - vec2(.205, .060); in_ *= 1. - .6 * smoothstep(.007, .0, length(max(f + vec2(0, .001), 0.))); }
        float relief = (grain - .5) * 1.0 - 1.6 * split; vec3 side = along < .5 ? vec3(0, abs(h.n.z), abs(h.n.y)) : along < 1.5 ? vec3(1, 0, 0) : vec3(1, 0, 0); n = normalize(h.n + side * relief * .55 * soft_ + vec3(0, crusty * .15 * (noise(cell * 24.) - .5), 0)); n = facing_(n); h.n = facing_(h.n); in_ *= mix(1., .55 + .7 * grain, soft_); }
      else if (h.is == 7) {      // brass, cut with a graver and polished by nobody
        vec2 px = vec2(1024, 300), u0 = vec2(1024, 576) + h.uv * px; float b = max(0., lod + log2(1024. / .41 / 640.) - .5); vec2 a = vec2(${PW}, ${PH}); mark = textureLod(print, u0 / a, b).r; vec2 g = vec2(textureLod(print, (u0 + vec2(2.2, 0)) / a, b).r - textureLod(print, (u0 - vec2(2.2, 0)) / a, b).r, textureLod(print, (u0 + vec2(0, 2.2)) / a, b).r - textureLod(print, (u0 - vec2(0, 2.2)) / a, b).r);
        vec2 m = h.uv * vec2(.41, .12), e = min(m, vec2(.41, .12) - m); float edge = min(e.x, e.y), brushd = noise(vec2(m.x * 40., m.y * 3200.)), cloud = fbm(m * 34. + 3.), spots = smoothstep(.60, .70, fbm(m * 120. + 9.)) * smoothstep(.40, .60, fbm(m * 18.)), s = length(e - .0105), old = clamp(.45 + 1.1 * (cloud - .42) + .55 * smoothstep(.022, .0, edge), 0., 1.);
        tone = mix(vec3(.185, .128, .062), vec3(.056, .040, .026), old) * (.86 + .28 * brushd); tone = mix(tone, vec3(.045, .032, .022), .7 * spots); tone = mix(tone, vec3(.050, .078, .060), .55 * smoothstep(.0065, .0015, edge + .004 * (cloud - .4)) + .5 * smoothstep(.0072, .0050, s) * smoothstep(.0035, .0048, s)); tone = mix(tone, vec3(.010, .008, .006), mark * .95);
        n = normalize(h.n + facing_(vec3(g.x, -g.y, 0)) * .8 + vec3(0, (brushd - .5) * .16, (cloud - .5) * .20)); if (s < .0046) { vec2 z = e - .0105; tone = vec3(.20, .135, .06) * (.7 + .5 * brushd); if (abs(z.x * .8 + z.y * .6) < .0007) tone *= .12; mark = 0.; n = normalize(h.n + facing_(vec3(z, 0)) * 90.); }
        vec3 l = reflect(d, normalize(h.n + facing_(vec3(g.x, -g.y, 0)) * .9 + vec3(0, (brushd - .5) * .10, (cloud - .5) * .12))); spec = vec3(1., .70, .34) * (env(l) * .24 + sunny * .06 * pow(max(dot(l, sun), 0.), 14.)) * (1. - .90 * mark) * mix(1., .18, old); in_ = 1. - .5 * smoothstep(.0022, .0, edge); }
      else if (h.is == 9) { vec2 q = p.xz - ROOM.xz; float r = length(q); vec2 w = vec2(0); for (float i = 0.; i < 5.; i++) { vec2 c = q - .75 * vec2(cos(i * 1.256 + .3), sin(i * 1.256 + .3)); float l = length(c); w += c / (l + .02) * cos(l * 42. - noon * seed * .9) * exp(-l * 3.) * .10; } w += (vec2(noise(q * 7.), noise(q * 7. + 9.)) - .5) * .06; n = normalize(vec3(w.x, 1., w.y)); vec3 l = reflect(d, n); float f = .02 + .98 * graze(d, n); tone = mix(vec3(.030, .052, .045), vec3(.075, .085, .06), noise(q * 4.)) ; spec = env(l) * f + sunny * pow(max(dot(l, sun), 0.), 700.) * 1.2; }
      else if (h.is == 10) { tone = vec3(0); vec3 l = refract(d, n, .75), r = reflect(d, n); float f = .03 + .97 * graze(d, n); l = refract(l, normalize(n + l * 1.2), 1.33) + l * .5; l = normalize(l); spec = mix(env(vec3(l.x, l.y, l.z)) * .55, env(r), f); float lit = step(.70, p.y); spec += lit * sunny * (pow(max(dot(r, sun), 0.), 90.) * 2. + .9 * pow(max(dot(l, sun), 0.), 24.)); }
      else if (h.is == 11) { int i = int(h.uv.x); float f = fract(h.uv.y), seam = min(f, 1. - f); tone = coat[i].rgb * (.9 + .16 * hash(vec2(floor(h.uv.y), 3.))) * (1. - .30 * smoothstep(.045, .02, seam)); n = normalize(n + vec3(sin((f - .5) * 2.) * .35 * cos(floor(h.uv.y) * PI / 4.), 0, sin((f - .5) * 2.) * .35 * sin(floor(h.uv.y) * PI / 4.))); spec = .03 * env(reflect(d, n)); thin = .35; }
      else if (h.is == 12) tone = vec3(.030, .036, .055) * (.8 + .4 * noise(p.xz * 60.)); else if (h.is == 15) tone = vec3(.05, .032, .02); else if (h.is == 16) tone = vec3(.085, .072, .055); else if (h.is == 18) tone = vec3(.05, .025, .012);
      else if (h.is == 17) { vec2 q = p.xz; float r = h.uv.y > .5 ? 1. : .9; tone = vec3(.62, .47, .24) * (.8 + .4 * noise(q * 90.)); if (h.uv.x > .5 && n.y < .55) tone = vec3(.42, .035, .025); }
      else if (h.is == 13) {
        float k = h.uv.x; vec3 b = seat(p); float pore = wild(b * 330.), fine = wild(b * 900.);
        if (k < .5) { float crust = smoothstep(-.0055, -.0020, h.uv.y + .0025 * (noise(b.xz * 170.) - .5)); tone = mix(vec3(.84, .64, .39), vec3(.96, .80, .55), fine) * (1. - .34 * smoothstep(.40, .22, pore)); tone *= mix(vec3(1.55, 1.30, 1.0), vec3(1.), smoothstep(.3, .8, n.y)); tone = mix(tone, vec3(.38, .24, .12), .5 * step(.80, noise(b.xy * 420. + b.z * 90.))); tone = mix(tone, mix(vec3(.30, .150, .055), vec3(.50, .30, .13), fbm(b.xz * 60. + b.y * 40.)) * (.75 + .5 * fine), crust); thin = .10; }
        else if (k < 1.5) tone = mix(vec3(.56, .24, .20), vec3(.68, .40, .34), smoothstep(.4, .7, noise(vec2(b.x * 120., b.y * 900.)))); else if (k < 2.5) { float vein = smoothstep(.10, .02, abs(fract(b.x * 60. + b.z * 40.) - .5)); tone = mix(vec3(.10, .20, .030), vec3(.27, .38, .095), noise(b.xz * 90.)); tone = mix(tone, vec3(.42, .50, .24), .5 * vein); thin = .5; spec = .05 * env(reflect(d, n)); } else tone = vec3(.66, .47, .13); }
      else if (h.is == 14) { float c = fbm(h.uv * 60.), oil = smoothstep(.50, .62, fbm(h.uv * 17. + 4.) + .25 * smoothstep(.10, .04, length(h.uv + vec2(-.03, -.02)))); tone = mix(vec3(.56, .53, .46), vec3(.62, .59, .52), c); tone *= 1. - .30 * oil; tone = mix(tone, vec3(.36, .34, .29), .35 * oil); thin = .45; spec = .06 * env(reflect(d, n)) * (1. + oil); vec2 f = round_(3.36 - .22) * h.uv; in_ = mix(.38, 1., smoothstep(-.004, .035, max(max(dot(f - vec2(0, .078), vec2(.70711)), dot(f - vec2(0, .078), vec2(-.70711, .70711))), -f.y - .052))); }
      else if (h.is == 19) { tone = vec3(.016, .009, .006); spec = .02 * env(reflect(d, n)); }
    }

    float turn = 0., dice = -1.;
    void ray() {
      if (dice < 0.) dice = rnd(); turn += 1.; vec4 e = fract(dice * vec4(1., 7.3, 3.1, 5.7) + turn * vec4(.6180340, .7548777, .5698403, .3247180));
      float m = e.x * .5 * (1. - .55 * lane * smoothstep(.17, .08, abs(at.y - .37))); vec3 eye = mix(eye0, eye1, m), ahead = mix(ahead0, ahead1, m), right = mix(right0, right1, m), up = mix(up0, up1, m);
      vec2 s = (at + (e.yz - .5) * 1.15 / vec2(1920, 1080)) * 2. - 1.; s.y = -s.y; vec3 d = ahead + right * s.x * tan2 * 16. / 9. + up * s.y * tan2;
      if (lens > 0.) { float a = e.w * 2. * PI, r = sqrt(rnd()) * lens; vec3 o = (right * cos(a) + up * sin(a)) * r; d = d * focus - o; eye += o; } d = normalize(d);
      float grow = tan2 * 2. / 1080.; Hit hit = meet(eye, d, 0, grow); vec3 p = eye + d * hit.far;
      float air = 1.; vec3 fog = vec3(0);
      if (mist > 0.) {      // mist lies in the lanes; the sun is asked for at one point of the way through it
        float a = eye.y > 5. ? (5. - eye.y) / min(d.y, -.001) : 0., z = min(hit.far, a + 60.), l = max(z - a, 0.), u = a + l * rnd(); vec3 q = eye + d * u; float thick = mist * exp(-max(q.y, 0.) * .75) * (.25 + 1.5 * smoothstep(.3, .75, fbm(q.xz * .16 + 3.))), sum = thick * l; air = exp(-min(sum, 3.)); float g = dot(d, sun), glow_ = .55 + 2.6 * pow(max(g, 0.), 6.) + 5. * pow(max(g, 0.), 40.); fog = (1. - air) * ((a > z ? vec3(0) : shade(q, vec3(0), .01) * .11 * glow_) + mix(haze, zenith, .5) * .34);
      }
      { float a = 1. - exp(-max(hit.far - 62., 0.) / 60.) ; if (eye.y < 34. && hit.is > 0 && noon < .5) { fog += air * a * mix(haze, zenith, .28) * .74; air *= 1. - a; } }
      if (hit.is == 0) { 
        // Beyond the garden: lines of trees, each paler than the one before it.
        vec3 c = sky(d); float az = atan(d.z, d.x) * 9.; for (float i = 0.; i < 3.; i++) { float top = .045 + .035 * i * .5 + (.055 - .012 * i) * fbm(vec2(az * (1.4 + i * .5) + i * 20., i)) + .012 * noise(vec2(az * 14., i)); if (i == 0.) c = mix(c, mix(haze, zenith, .3) * .72 + sunny * .03, smoothstep(.004, -.004, d.y - top - .03)); else if (i == 1.) c = mix(c, mix(haze, zenith, .5) * .46 + sunny * .012, smoothstep(.004, -.004, d.y - top - .005)); }
        glow = c * mix(1., air, .3) + fog; far = 1e3; return; }
      far = hit.far; vec3 N = hit.n, n, tone; float lod = log2(max(hit.far * grow * 640., 1e-3)), in_ = 1., mark = 0., thin = 0.;
      if (hit.is == 2) { N = leaning(p); leafage(p, N, lod, tone, n, in_, thin); spec = vec3(0); float shine = pow(max(dot(reflect(d, n), normalize(sun + vec3(0, .1, 0))), 0.), 18.); spec = zenith * .035 * in_ * max(n.y, 0.); hit.n = N; thin *= 1.; }
      else if (hit.is == 1) { ground(p, lod, tone, n, in_, mark); spec = vec3(0); } else solid(hit, p, d, lod, tone, n, in_, mark, thin);
      if (hit.is != 1 && hit.is != 2) N = hit.n; facing = N;
      vec3 S = hit.is == 10 ? vec3(0) : shade(p + N * .02, N, noon > .5 ? .012 : .010), l = around(N), A = vec3(0);
      if (hit.is != 10) { Hit next = meet(p + N * .06, l, 2, 0.); if (next.is == 0) A = sky(l); else { vec3 q = p + N * .06 + l * next.far, nn = next.is == 1 ? vec3(0, 1, 0) : next.is == 2 ? (abs(l.x) > abs(l.z) ? vec3(-sign(l.x), 0, 0) : vec3(0, 0, -sign(l.z))) : next.n; float c = max(dot(nn, sun), 0.); A = plain(next, q) * ((c > 0. ? shade(q, nn, .01) * c : vec3(0)) + mix(haze, zenith, .6) * .38); } }
      A *= 1. - .84 * blades(p);
      // Light is smoothed afterwards and paint is not, so what each leaf and pebble takes of it goes into the paint.
      float c = max(dot(n, sun), 0.), back = thin * max(-dot(n, sun), 0.) * .55; if (hit.is == 2) { c *= mix(.45, 1.15, in_) * veil; back *= veil; } vec3 base = mix(haze, zenith, .6) * .45, all = S + base; vec3 through = hit.is == 2 ? vec3(1.5, 1.25, .35) : vec3(1.2);
      light = S + A; paint = tone * (S * (c + back * through) + base * in_ * (.75 + .5 * n.y * step(.5, N.y) + .25 * n.y)) / all; hint = mark * 2. + .25 * dot(tone, vec3(1)) * (hit.is == 2 ? 0. : 1.);
      glow = spec * air + fog; paint *= air; light = min(max(light, 0.), 40.); paint = min(max(paint, 0.), 4.); glow = min(max(glow, 0.), 60.);
    }
    uniform float iris;
    vec3 finish(vec3 v) {
      vec2 px = at * vec2(1920, 1080), c = at - .5; vec2 g = (at - sunAt) * vec2(16. / 9., 1.); float r = length(g); v += glare * vec3(1., .74, .42) * (.55 * exp(-r * 3.2) + 1.6 * exp(-r * 11.) + 9. * exp(-r * 46.));
      v *= (1. - .55 * dot(c, c)) * iris; vec4 f = textureLod(fly, at, 0.); vec3 fc = pow(f.rgb, vec3(2.2)); v = v * (1. - f.a) + fc * 1.0;
      v = v * (2.51 * v + .03) / (v * (2.43 * v + .59) + .14); v = pow(clamp(v, 0., 1.), vec3(1. / 2.2)); v = mix(v, v * v * (3. - 2. * v), .22); float l = dot(v, vec3(.3, .6, .1)); v = mix(vec3(l), v, .88);
      float n = hash(px * .73 + seed * 91.7) + hash(floor(px / 2.) + seed * 37.1) - 1.; return .016 + .965 * (v + n * .036 * (.25 + 2. * l * (1. - l)));
    }`, { few: 6, many: 20 });
const gl = canvas.getContext("webgl2"), wide = gl.getExtension("EXT_texture_filter_anisotropic");
function texture(kind, format, type, w, h, data, wrap) {
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, kind, w, h, 0, format, type, data); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  if (wrap) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, wrap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
}
const maps = { plan: texture(gl.RGBA16F, gl.RGBA, gl.FLOAT, NX, NZ, plan), leaf: texture(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, TN, TN, leaves, true), grit: texture(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, TN, TN, stones, true), marks: texture(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, NX, NZ, marks) };

// ---------------------------------------------------------------- the camera

const DEG = Math.PI / 180, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// Yaw: 0 looks north, 90 east, -90 west; pitch: -90 is straight down, and then north is up on the screen.
const lensOf = (c) => { const y = c.yaw * DEG, p = c.pitch * DEG, h = [Math.sin(y), 0, -Math.cos(y)], ahead = [h[0] * Math.cos(p), Math.sin(p), h[2] * Math.cos(p)], right = [Math.cos(y), 0, Math.sin(y)]; return { ...c, ahead, right, up: cross(right, ahead) }; };
const seen = (l, p) => { const v = p.map((x, i) => x - l.eye[i]), z = dot(v, l.ahead); return z < .05 ? null : [960 + dot(v, l.right) / z / l.tan * 540, 540 - dot(v, l.up) / z / l.tan * 540, 540 / z / l.tan]; };
const bezier = (p, q) => { const a = 1 - q, w = [a * a * a, 3 * a * a * q, 3 * a * q * q, q * q * q]; return [0, 1, 2].map((i) => p.reduce((s, v, k) => s + v[i] * w[k], 0)); };
const TOP = { eye: [40, 58.5, 25.7], yaw: 0, pitch: -90, tan: .355, lens: 0, focus: 10 }, E1 = 1.45;
const calm = (p) => (soft(p) + slow(p)) / 2;
function place(t) {
  if (t < CALL) {      // down: over the wall, round, and in at the gate behind the umbrella
    const q = calm(ramp(t, DIVE, DOWN)), top = [40, 59.1 - .25 * Math.min(t, DOWN), 25.7]; if (q === 0) return { ...TOP, eye: top };
    return { eye: bezier([top, [70, 46, 23], [90, 1.5, ZC], [72.75 - .25 * ramp(t, DOWN, CALL), E1, ZC]], q), yaw: -90 * soft(ramp(q, .04, .94)), pitch: mix(-90, 1.5, slow(ramp(q, .12, .97))), tan: mix(.355, .40, q), lens: 0, focus: 3 };
  }
  if (t < BENCH) { const q = t - CALL; return { eye: [27.5 * P - q * .45, E1 + .015 * Math.sin(q * 11), 11.5 * P + .1], yaw: -90 + 2 - q, pitch: 1, tan: .40, lens: .012, focus: 2.6 }; }
  if (t < PAUSE) { const q = t - BENCH; return { eye: [49.37 - .02 * q, 1.12, 16.83 + .02 * q], yaw: -118, pitch: -25.5, tan: .42, lens: .025, focus: mix(.863, .975, soft(ramp(q, 1.2, 1.75))) }; }
  if (t < NEARLY) { const q = t - PAUSE; return { eye: [48.85 + .25 * q, 1.18, 16.55 - .30 * q], yaw: 104 - 3.5 * q, pitch: 2, tan: .42, lens: .010, focus: 2.2 }; }
  if (t < ABOVE) { const q = t - NEARLY; return { eye: [37.75 - .06 * q, E1, ZC + .05], yaw: 90, pitch: 4, tan: .42, lens: .008, focus: 2.6 }; }
  if (t < GATE) {
    // Above the lane, close and still, while the first hedges go; then straight up, and slowly, to the first picture.
    const q = calm(ramp(t, LIFT, UP)), y = 13 * (TOP.eye[1] / 13) ** q, k = (y - 13) / (TOP.eye[1] - 13), pitch = mix(-79, -90, soft(q)), z = mix(ZC, TOP.eye[2], k);
    return { eye: [mix(46.7 + .25 * (Math.min(t, LIFT) - ABOVE), TOP.eye[0], k), y, z + y * Math.tan((90 + pitch) * DEG)], yaw: 0, pitch, tan: .355, lens: .03 * (1 - q), focus: 11.5 };
  }
  if (t < LUNCH) { const q = t - GATE; return { eye: [86.2 + .12 * q, 36, ZC - 1.4], yaw: 0, pitch: -90, tan: .29, lens: 0, focus: 10 }; }
  const q = soft(ramp(t, LUNCH + .5, WHOLE)); return { eye: [mix(48.45, 54.4, q), 60, mix(18.2, 17.0, q)], yaw: 0, pitch: -90, tan: mix(.060, .094, q), lens: 0, focus: 10 };
}

// ---------------------------------------------------------------- who and what is there

const RED = [.62, .035, .022];
function there(t) {
  const men = [], coat = [], add = (x, z, a, step, col, how = 1) => { men.push([x, z, a, step]); coat.push([...col, how]); };
  let has = 0; const plates = []; const plate = (at, a, w, h, stake, n) => plates.push([[...at, a], [w, h, stake ? 1 : 0, n]]);
  if (t < CALL) { has |= 1 | 8 | 32; add(74.2 - .7 * t, ZC - .1, Math.PI, t * 5.5, RED, t < DIVE + 1.1 ? 1 : 0); plate([29 * P + .49, 1.5, ZC], 0, .48, .1875, false, 0); has |= t < DIVE + 1.4 ? 2 | 4 : 0; }
  else if (t < BENCH) { has |= 8; plate([26 * P + .49, 1.45, 11.5 * P], 0, .48, .2625, false, 1); }
  else if (t < PAUSE) has |= 2 | 16;
  else if (t < NEARLY) { has |= 4 | 8; plate([50.55, .95, 16.35], Math.PI + .1, .40, .156, true, 2); }
  else if (t < ABOVE) { has |= 8; plate([16.55 * P, 1.0, ZC], Math.PI, .44, .172, true, 3); }
  else if (t < GATE) { has |= 1 | 2 | 4 | 32; const u = ramp(t, LIFT, CLICK - .15); add(mix(37.9, 35.2, u), ZC - .1, Math.PI, u > 0 && u < 1 ? t * 6 : .5, RED); }
  else if (t < LUNCH) { const u = t - GATE; has |= 1 | 32; const out = ramp(u, 0, 1.55), back = ramp(u, 2.0, 2.8), round = soft(ramp(u, 1.8, 2.15)); add(72.2 + 4.3 * (1 - (1 - out) ** 1.6) - 1.5 * back * back, ZC + .05, Math.PI * round, out < 1 || back > 0 ? u * 6 : .4, RED); }
  else { const u = t - LUNCH; has |= 2 | 4 | 32 | 64; add(48.80, 17.05, 0, .6 * Math.sin(u * 1.3), RED, 2); add(25.5 * P, 15.3 + .54 * u, Math.PI / 2, u * 3.4, [.72, .50, .05]); }
  while (men.length < MEN) { men.push([0, 0, 0, 0]); coat.push([0, 0, 0, 0]); } while (plates.length < 3) plates.push([[0, 0, 0, 0], [0, 0, 0, -1]]);
  return { men, coat, has, plateAt: plates.map((p) => p[0]), plateOf: plates.map((p) => p[1]) };
}
const topOf = (i, t) => { const h = i === 0 ? 1 : HIGH; if (i === 1) return t < ABOVE ? h : 0; if (i === 15) i = 14; if (i === 2) { let y = HIGH; for (const [at, to] of [[BITES[0], 1.72], [BITES[1], .95], [BITES[2], 0]]) y = mix(y, to, soft(ramp(t, at, at + .10))); return y; } return h * (1 - soft(ramp(t, FALL[i], FALL[i] + .26))); };
// The fountain has been paused: its drops hang where they were. At lunch it runs.
function drops(t) { const any = dice(9), out = []; for (let i = 0; i < DROPS; i++) { const k = i / 10 | 0, a = (i % 10) / 10 * Math.PI * 2 + (any() - .5) * .10, u = t >= LUNCH ? (k / 12 + any() * .05 + (t - LUNCH) * 1.4) % 1 : (k + .3 + any() * .5) / 12, v = 1.05 + any() * .12, T = .62; const s = u * T; out.push([Math.cos(a) * (.12 + v * s * 1.25), 1.16 + 1.25 * s - 4.0 * s * s, Math.sin(a) * (.12 + v * s * 1.25), (.020 - .008 * u) * (.6 + .7 * any())]); if (out[i][1] < .43) out[i][3] = 0; } return out; }

const sky2 = new OffscreenCanvas(1920, 1080), air = sky2.getContext("2d");
// What flies: clippings, thrown up by each cut, and the pigeons that sat on the hedges.
const BITS = [], FLOCK = [];
{
  const any = dice(31);
  FALL.forEach((at, i) => { if (i === 1) return; const cuts = i === 2 ? BITES : [at]; cuts.forEach((c, k) => { for (let n = 0; n < (i === 2 ? 150 : i < 7 ? 260 : 130); n++) { const near = i === 2, high = i > 2 && i < 8 && any() < .4 ? 4 + 6 * any() : 0, top = near ? [2.5, 1.72, .95][k] : (i ? 2.5 : 1) * any(); BITS.push({ at: c + any() * .10, p: [X(i) + (any() - .5) * .9, near ? top - any() * .6 : top, ZC + (any() - .5) * 1.4], v: [(near ? -1.3 : 0) + (any() - .5) * (near ? 3.2 : 3.4), 1.2 + high + any() * (near ? 2.4 : 5.5), (any() - .5) * (near ? 2.6 : 5)], size: near ? .010 + .020 * any() ** 2 : i < 8 ? .022 + .045 * any() : .035 + .075 * any(), turn: any() * 6, spin: (any() - .5) * 14, tone: any(), drag: .8 + any() }); } }); });
  for (let i = 0; i < 15; i++) FLOCK.push({ at: FALL[7] - .1 + .055 * i + .25 * any(), p: [45 + any() * 11, 2.6, ZC - 7 + any() * 14], v: [-1.5 + (any() - .5) * 5, 3.6 + 1.6 * any(), (i % 3 ? -1 : 1) * (4 + 3 * any())], beat: 5 + any(), phase: any() * 6, white: any() });
}
function X(i) { return STRAIGHT + i * P; }
function flying(t, l) {
  air.clearRect(0, 0, 1920, 1080); if (t < BITES[0] || t > GATE) return;
  const sun = [Math.cos(18 * DEG) * Math.cos(-5 * DEG), Math.sin(18 * DEG), -Math.cos(18 * DEG) * Math.sin(-5 * DEG)], against = Math.max(0, dot(l.ahead, sun));
  for (const b of BITS) {
    const u = t - b.at; if (u < 0 || u > 2.2) continue; const slow_ = (1 - Math.exp(-b.drag * u)) / b.drag, y = b.p[1] + b.v[1] * slow_ - 2.4 * u * u; if (y < .02) continue;
    const q = seen(l, [b.p[0] + b.v[0] * slow_, y, b.p[2] + b.v[2] * slow_]); if (!q || q[0] < -90 || q[0] > 2010 || q[1] < -90 || q[1] > 1170) continue;
    const s = b.size * q[2], z = 540 / l.tan / q[2], blur = l.lens * Math.abs(z - l.focus) / z / l.focus * 540 / l.tan, w = Math.max(s, .8) + blur * .6, a = Math.min(1, (s / w) ** 1.3 * 1.1), c = b.tone > .86 ? [112, 82, 48] : mix([66, 92, 40], [150, 166, 80], b.tone), lit = c.map((x) => Math.min(255, x * (1 + .35 * against)));
    air.save(); air.translate(q[0], q[1]); air.rotate(b.turn + b.spin * u); air.scale(1, b.tone > .86 ? .16 : .25 + .4 * Math.abs(Math.cos(b.spin * u * 1.3 + b.turn)));
    if (blur > 2.5) { const g = air.createRadialGradient(0, 0, 0, 0, 0, w * 1.2); g.addColorStop(0, `rgba(${lit},${a})`); g.addColorStop(.6, `rgba(${lit},${a * .75})`); g.addColorStop(1, `rgba(${lit},0)`); air.fillStyle = g; air.beginPath(); air.arc(0, 0, w * 1.2, 0, 7); air.fill(); }
    else for (const side of w > 7 ? [-1, 1] : [0]) { air.fillStyle = `rgba(${side < 0 ? lit.map((x) => x * .74) : lit},${a})`; air.beginPath(); air.moveTo(-w, 0); air.quadraticCurveTo(-.1 * w, side ? side * w : -w, w, 0); if (!side) air.quadraticCurveTo(-.1 * w, w, -w, 0); air.fill(); }
    air.restore();
  }
  for (const b of FLOCK) {
    const u = t - b.at; if (u < 0) continue; const go = 1 - Math.exp(-u * 1.6), p = [b.p[0] + b.v[0] * (u - go / 1.6), b.p[1] + b.v[1] * u, b.p[2] + b.v[2] * (u - go / 1.6)], L = Math.hypot(b.v[0], b.v[2]), f = [b.v[0] / L, .25, b.v[2] / L], r = [-f[2], 0, f[0]], flap = .95 * Math.sin(2 * Math.PI * b.beat * u + b.phase) + .15;
    const at = (F, S, U) => [p[0] + f[0] * F + r[0] * S, p[1] + f[1] * F + U, p[2] + f[2] * F + r[2] * S];
    const tip = (s) => [Math.cos(flap) * .42 * s, Math.sin(flap) * .42], parts = [[at(.20, 0, 0), at(.185, .028, .01), at(.14, .03, .02), at(.08, .058, .02), at(-.04, .06, .01), at(-.12, .035, 0), at(-.25, .085, 0), at(-.275, 0, 0), at(-.25, -.085, 0), at(-.12, -.035, 0), at(-.04, -.06, .01), at(.08, -.058, .02), at(.14, -.03, .02), at(.185, -.028, .01)], ...[-1, 1].map((s) => { const [a, y] = tip(s); return [at(.09, .03 * s, .02), at(.14, a * .28, y * .22), at(.145, a * .48, y * .42), at(.08, a * .74, y * .72), at(-.03, a, y), at(-.055, a * .88, y * .88), at(-.03, a * .66, y * .62), at(-.075, a * .45, y * .4), at(-.09, .03 * s, .01)]; })];
    parts.forEach((shape, k) => {
      const lay = (points, style) => { const q = points.map((x) => seen(l, x)); if (q.some((x) => !x)) return; air.fillStyle = style; air.beginPath(); q.forEach((x) => air.lineTo(x[0], x[1])); air.closePath(); air.fill(); };
      if (l.eye[1] > 20) lay(shape.map((x) => x.map((c, i) => c - sun[i] / sun[1] * (x[1] - 1.2))), `rgba(8,14,16,${.45 * Math.max(0, 1 - p[1] / 26)})`);
      const g = k === 0 ? 226 : 206 + 40 * Math.sin(flap * (k === 1 ? 1 : -1)), w = mix([g, g - 4, g - 12], [92, 88, 92], clamp(against * 1.5 - .3)); lay(shape, `rgba(${w.map((x) => x * (.82 + .18 * b.white))},1)`);
    });
  }
}
// The shears go along with the cuts, points first and backwards: open on the way, shut when a hedge goes. Their owner stands towards the gate.
function shears(t) {
  const list = FALL.slice(3).map((at, i) => [at, X(i + 3) + 6.1]), last = list[list.length - 1]; if (t < list[0][0] - .75 || t > last[0] + .8) return [0, 0, 0, 0]; const k = list.findIndex(([at]) => at > t);
  if (k < 0) { const u = ramp(t, last[0], last[0] + .8); return [last[1] + 11 * u * u, ZC, .03 + .3 * soft(u), 1 - soft(ramp(u, .6, 1))]; }
  const [b, xb] = list[k], [a, xa] = k ? list[k - 1] : [b - .75, xb + 5], u = ramp(t, a, b); return [mix(xa, xb, soft(clamp((u - .12) * 2))), ZC, .03 + .40 * (u < .5 ? soft(ramp(u, .08, .5)) : 1 - ((u - .5) / .5) ** 3), k ? 1 : soft(ramp(u, 0, .4))];
}
// The shutter is open longer the faster the camera goes, four frames and more: hedges that rush past then smear instead of flickering.
// On the way up it stays short round the opened path (`lane`), as that is where one looks.
const shutter = (t, a, b) => 2 + 2.6 * Math.sin(Math.PI * ramp(t, a, b));
stage.draw((t) => {
  const a = lensOf(place(t)), CUT = [CALL, BENCH, PAUSE, NEARLY, ABOVE, GATE, LUNCH].find((x) => x > t) ?? 99, b = lensOf(place(Math.min(t + (t < CALL ? shutter(t, DIVE, DOWN) : t >= LIFT && t < CLICK ? 1 + 3.6 * Math.sin(Math.PI * ramp(t, LIFT, UP)) : t >= LUNCH ? 1.4 : 1) / stage.fps, CUT - .001))), who = there(t), noon = t >= LUNCH ? 1 : 0;
  // From the air the sun stands a little higher, so that it reaches the ground of an opened lane.
  const el = (noon ? 50 : t < DOWN ? mix(29, 18, ramp(t, DIVE, DOWN - .6)) : t < ABOVE ? 18 : 29) * DEG, az = (noon ? -7 : -5) * DEG, sun = [Math.cos(el) * Math.cos(az), Math.sin(el), -Math.cos(el) * Math.sin(az)];
  const open_ = t < CALL ? 1 + .7 * ramp(t, DIVE, DOWN) : t < PAUSE ? 1.7 : 1; letter(t); flying(t, a);
  const s = seen(a, a.eye.map((x, i) => x + sun[i] * 100)), glare = s && t >= NEARLY && t < ABOVE ? soft(ramp(t, BITES[0], BITES[0] + .25)) * (.75 + .25 * ramp(t, BITES[1], BITES[2])) : 0, c = chalkAt(t);
  film({ ...maps, print, fly: sky2, eye0: a.eye, right0: a.right, up0: a.up, ahead0: a.ahead, eye1: b.eye, right1: b.right, up1: b.up, ahead1: b.ahead, tan2: a.tan, lens: a.lens, focus: a.focus, sun, sunny: noon ? [4.4, 4.1, 3.5] : [4.9, 3.45, 1.85], zenith: noon ? [.34, .52, .86] : [.30, .44, .74].map((x) => x * open_), haze: noon ? [.70, .78, .88] : [.86, .72, .60].map((x) => x * open_),
    cut: Array.from({ length: 16 }, (_, i) => t < NEARLY ? (i === 0 ? 1 : HIGH) : topOf(i, t)), press: .40 * (soft(ramp(t, CLICK, CLICK + .08)) - soft(ramp(t, CLICK + .16, CLICK + .34))), mist: noon ? 0 : t >= NEARLY && t < ABOVE ? mix(.018, .05, ramp(t, BITES[0], BITES[1])) : t < CALL || t >= ABOVE ? .018 : t < PAUSE ? .03 : .014, chalk: [c.x, c.z, c.per], gold: 1, lane: t >= LIFT && t < UP ? 1 : 0, worn: t < CALL ? 0 : 1, tidy: noon, noon, glare, sunAt: s ? [s[0] / 1920, s[1] / 1080] : [0, 0], men: who.men, coat: who.coat, has: who.has, plateAt: who.plateAt, plateOf: who.plateOf, drop: drops(t), shear: shears(t), iris: noon ? .62 : t < CALL ? mix(1.0, .58, ramp(t, DIVE, DIVE + 1.6)) : t < BENCH ? .86 : t < PAUSE ? .74 : t < NEARLY ? 1.7 : t < ABOVE ? mix(1.7, 1.2, ramp(t, BITES[0], BITES[2])) : 1.02, seed: Math.floor(t * stage.fps + .01) % 97 + 1 });
  gl.finish(); if (gl.isContextLost()) throw new Error("the graphics card went away"); const px = new Uint8Array(4); gl.readPixels(960, 540, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (px[0] + px[1] + px[2] < 9) throw new Error("a frame came out black");
});
