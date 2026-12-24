const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };

// ---------------------------------------------------------------- the plan, in millimetres, north is up

const SIZE = 11, ROAD = 5.5;
const CITY = {
  cores: [[.5, .5, 2.8, 2.78], [2.9, .5, 5.41, 2.78], [.5, 2.92, 2.8, 5.27], [2.9, 2.92, 5.41, 5.27], [5.59, .5, 8.1, 2.78], [8.2, .5, 10.5, 2.78], [5.59, 2.92, 8.1, 5.27], [8.2, 2.92, 10.5, 5.27]], dark: 6,
  memory: [[.5, 5.5, 5.40, 10.5], [5.60, 5.5, 10.5, 10.5]],
  roads: [[ROAD, .3, ROAD, 10.7, 1], [.3, 5.35, 10.7, 5.35, .8], [2.85, .3, 2.85, 5.35, .4], [8.15, .3, 8.15, 5.35, .4], [.3, 2.85, 10.7, 2.85, .4], [.42, .42, .42, 10.58, .35], [10.58, .42, 10.58, 10.58, .35]],
};
const WAKE = 20.7, HOUSES = [["ON", 29.9], ["OFF", 31.3]], LAND = 41.6, LAMP = 43.9;
// Seconds, then where (east, north, height), and which way we look: left or right, down, and how far we bank.
const FLIGHT = [
  [-2, 4.15, -3.7, 1.42, 2, 13, 0], [3, 4.35, -2.2, 1.36, 2, 16, 0], [7, 4.6, -1.05, 1.28, -10, 22, -5], [10, 4.75, -.2, 1.16, -24, 27, -9], [13, 4.8, .5, 1.05, -4, 26, 0], [16, 4.85, 1.1, 1.0, 26, 25, 9],
  [19.5, 5.0, 1.75, .98, 33, 26, 9], [23, 5.3, 2.6, 1.08, 18, 23, 4], [26, 5.5, 2.75, 1.7, 0, 24, 0], [30, 5.5, 3.3, 2.0, 0, 28, 0], [33, 5.5, 4.2, 1.6, 0, 25, 0], [36, 5.5, 5.75, .55, 0, 14, 0], [39, 5.5, 7.1, .2, 0, 8, 0], [42, 5.5, 8.5, .055, 0, 4, 0],
];

let seed = 11; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const LIST = []; const add = (x, y, rgb, power, size = .0035, group = 0, late = 0) => { if (group < 2 && random() < .035) power *= 2 + 9 * random() ** 3; LIST.push(x, y, rgb[0] * power, rgb[1] * power, rgb[2] * power, size, group, late); };
// Colours as linear light: old street lamps, newer ones, windows, and the odd sign.
const SODIUM = [1, .46, .11], WARM = [1, .70, .38], WHITE = [1, .90, .74], COLD = [.72, .86, 1], SIGN = [[1, .12, .08], [.2, .5, 1], [.15, 1, .5], [1, .2, .7]];
const pick = () => { const v = random(); return v < .42 ? WARM : v < .66 ? SODIUM : v < .86 ? WHITE : v < .975 ? COLD : SIGN[Math.floor(random() * 4)]; };
// A street: lamps on both sides at even steps.
function street(x0, y0, x1, y1, step, wide, rgb, power, group = 0, late = 0) { const long = Math.hypot(x1 - x0, y1 - y0), n = Math.floor(long / step), ux = (x1 - x0) / long, uy = (y1 - y0) / long; for (let i = 0; i <= n; i++) for (const s of wide ? [-1, 1] : [0]) add(x0 + ux * i * step - uy * wide * s, y0 + uy * i * step + ux * wide * s, rgb, power * (.8 + random() * .4), .003, group, typeof late === "function" ? late(x0 + ux * i * step, y0 + uy * i * step) : late); }
// A district cut in two, and again, until the blocks are small. Each block is of one kind.
const blocks = [];
function district(x0, y0, x1, y1, deep, group, late) {
  const w = x1 - x0, h = y1 - y0; if (deep > 1 && (Math.max(w, h) < .42 || (Math.max(w, h) < .75 && random() < .35))) return block(x0, y0, x1, y1, group, late);
  const cut = .32 + random() * .36, on = deep < 2 ? .9 : deep < 4 ? .5 : .3, step = deep < 2 ? .026 : .04, gap = .012; if (w > h) { const x = mix(x0, x1, cut); street(x, y0, x, y1, step, deep < 3 ? .008 : 0, deep < 3 ? SODIUM : WARM, on, group, late); district(x0, y0, x - gap, y1, deep + 1, group, late); district(x + gap, y0, x1, y1, deep + 1, group, late); } else { const y = mix(y0, y1, cut); street(x0, y, x1, y, step, deep < 3 ? .008 : 0, deep < 3 ? SODIUM : WARM, on, group, late); district(x0, y0, x1, y - gap, deep + 1, group, late); district(x0, y + gap, x1, y1, deep + 1, group, late); }
}
function block(x0, y0, x1, y1, group, late) {
  const kind = random(), w = x1 - x0, h = y1 - y0, L = late ? (x, y) => late(x, y) + random() * .5 : () => 0; blocks.push([x0, y0, x1, y1, kind]);
  if (kind < .20) { for (let x = x0 + .012; x < x1 - .008; x += .0155) for (let y = y0 + .012; y < y1 - .008; y += .0155) if (random() < .86) add(x, y, COLD, .10 + random() * .07, .0028, group, L(x, y)); }
  else if (kind < .27) { for (let i = 0; i < 6; i++) { const x = mix(x0, x1, random()), y = mix(y0, y1, random()); add(x, y, pick(), .4, .004, group, L(x, y)); } }
  else { const busy = .22 + random() * .6, main = random() < .55 ? WARM : random() < .5 ? WHITE : SODIUM, bright = random() < .13 ? 2.2 : 1; for (let y = y0 + .01; y < y1 - .006; y += .021) for (let x = x0 + .008; x < x1; x += .010 + random() * .020) if (random() < busy) add(x, y + (random() - .5) * .004, random() < .6 ? main : pick(), (.10 + .75 * random() ** 4) * bright, .003, group, L(x, y)); }
}
// The memory: houses in rows, a wider lane every sixteen, and what they spell.
const signs = HOUSES.map(([text], i) => { const c = new OffscreenCanvas(230, 240), g = c.getContext("2d", { willReadFrequently: true }); g.font = "700 100px 'DIN Alternate'"; g.textAlign = "center"; return { c, g, text }; });
function memory([x0, y0, x1, y1], which) {
  const { g, text } = signs[which], nx = 230, ny = 240; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, nx, ny); g.fillStyle = "#fff"; g.save(); const wide = g.measureText(text).width, span = which ? 92 : 78; g.translate(which ? 14 + span / 2 : nx - 14 - span / 2, 176); g.scale(span / wide, 1.36); stage.says(text, () => g.fillText(text, 0, 0)); g.restore(); const mask = g.getImageData(0, 0, nx, ny).data;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const lane = Math.floor(i / 16) * .012, row = Math.floor(j / 24) * .016, x = x0 + .02 + i * .0204 + lane, y = y0 + .04 + j * .0188 + row; if (x > x1 || y > y1) continue; const inside = mask[((ny - 1 - j) * nx + i) * 4] > 110; add(x, y, random() < .85 ? [1, .86, .62] : COLD, .085 + random() * .05, .0034, (which ? 4 : 2) + (inside ? 1 : 0), random()); }
  for (let x = x0; x < x1; x += 16 * .0204 + .012) street(x + .004, y0, x + .004, y1, .06, 0, SODIUM, .22); street(x0, y0 - .03, x1, y0 - .03, .03, .008, SODIUM, .7); street(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, .045, 0, WHITE, .3);
}
function build() {
  CITY.cores.forEach(([x, y, x1, y1], i) => { const dark = i === CITY.dark, late = dark ? (px, py) => (Math.abs(px - x) + Math.abs(py - y1)) * .55 : 0; district(x, y, x1, y1, 0, dark ? 1 : 0, late); street(x, y, x1, y, .03, 0, WARM, .4); street(x1, y, x1, y1, .03, 0, WARM, .4); });
  CITY.memory.forEach((m, i) => memory(m, i));
  for (const [x0, y0, x1, y1, size] of CITY.roads) street(x0, y0, x1, y1, size > .7 ? .034 : .03, size > .7 ? .062 : .012, size > .7 ? SODIUM : WARM, size * 1.5);
  // The coast: pads, one harbour basin of light next to the other.
  for (let i = 0; i < 44; i++) { const p = .36 + i * (SIZE - .72) / 43; for (const [x, y] of [[p, .13], [p, SIZE - .13], [.13, p], [SIZE - .13, p]]) for (let k = 0; k < 26; k++) add(x + (random() - .5) * .15, y + (random() - .5) * .15, random() < .7 ? SODIUM : COLD, .35 + random() * .8, .0035); }
  // A few ships.
  for (let i = 0; i < 26; i++) add(random() * 14 - 1.5, -.4 - random() * 2.8, random() < .5 ? WARM : COLD, .6, .004);
}
// Cars, white towards us and red away, on the bus; they never stop.
const CARS = 1500, cars = Array.from({ length: CARS }, (_, i) => ({ up: i % 2, lane: Math.floor(i / 2) % 3, at: (i * .6180339) % 1, v: .55 + (Math.floor(i / 2) % 3) * .12, across: i % 5 > 3 }));

// ---------------------------------------------------------------- the camera

function spline(keys, t) { let i = keys.findLastIndex((k) => k[0] <= t); i = clamp(i, 0, keys.length - 2); const a = keys[i], b = keys[i + 1], z = keys[Math.max(0, i - 1)], c = keys[Math.min(keys.length - 1, i + 2)], h = b[0] - a[0], p = clamp((t - a[0]) / h), p2 = p * p, p3 = p2 * p; return a.slice(1).map((v, k) => { const m0 = (b[k + 1] - z[k + 1]) / Math.max(.01, b[0] - z[0]) * h, m1 = (c[k + 1] - a[k + 1]) / Math.max(.01, c[0] - a[0]) * h; return (2 * p3 - 3 * p2 + 1) * v + (p3 - 2 * p2 + p) * m0 + (-2 * p3 + 3 * p2) * b[k + 1] + (p3 - p2) * m1; }); }
function camera(t) {
  let [x, y, h, yaw, down, roll] = spline(FLIGHT, Math.min(t, LAND)); const D = Math.PI / 180; h *= 1 + .004 * Math.sin(t * 1.3); roll += .35 * Math.sin(t * .9) + .2 * Math.sin(t * 2.3); down += .12 * Math.sin(t * 1.7); yaw *= D; down *= D; roll *= D;
  const f = [Math.sin(yaw) * Math.cos(down), Math.cos(yaw) * Math.cos(down), -Math.sin(down)], r0 = [Math.cos(yaw), -Math.sin(yaw), 0], u0 = [r0[1] * f[2] - r0[2] * f[1], r0[2] * f[0] - r0[0] * f[2], r0[0] * f[1] - r0[1] * f[0]], c = Math.cos(roll), s = Math.sin(roll);
  return { x, y, h, f, r: r0.map((v, i) => v * c - u0[i] * s), u: u0.map((v, i) => v * c + r0[i] * s) };
}
const FOCAL = 1500;

// ---------------------------------------------------------------- the lights: thrown one by one into a grid of numbers

const sum = new Float32Array(W * H * 3), sheet = new OffscreenCanvas(W, H), sg = sheet.getContext("2d", { willReadFrequently: true }), picture = sg.createImageData(W, H), bytes = picture.data; let L, N;
function splat(x, y, r, g, b, wide) {
  if (wide > 1.1) { const R = Math.min(26, wide * 1.6), x0 = Math.max(0, Math.floor(x - R)), x1 = Math.min(W - 1, Math.ceil(x + R)), y0 = Math.max(0, Math.floor(y - R)), y1 = Math.min(H - 1, Math.ceil(y + R)), k = 1 / (wide * wide), n = .62 * k; for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = ((i - x) ** 2 + (j - y) ** 2) * k; if (d > 2.6) continue; const v = Math.exp(-d * 1.9) * n, o = (j * W + i) * 3; sum[o] += r * v; sum[o + 1] += g * v; sum[o + 2] += b * v; } return; }
  const i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return; const fx = x - i, fy = y - j; for (let q = 0; q < 4; q++) { const v = (q & 1 ? fx : 1 - fx) * (q & 2 ? fy : 1 - fy), o = ((j + (q >> 1)) * W + i + (q & 1)) * 3; sum[o] += r * v; sum[o + 1] += g * v; sum[o + 2] += b * v; }
}
// How bright a light of this group is now.
function lit(group, late, t) {
  if (group === 0) return 1; if (group === 1) { const p = (t - WAKE - late); return late > 1.8 && late < 1.81 ? 1 : p < 0 ? .012 : p < .12 ? .3 + 1.2 * ((p * 40 | 0) % 2) : 1 + 1.2 * Math.exp(-(p - .12) * 2.2); }
  // Memory: half of the houses are lit and a few change; when the captain says it, they spell it.
  const which = group > 3 ? 1 : 0, inside = group % 2, at = HOUSES[which][1], say = ramp(t, at + late * .55, at + late * .55 + .05), n = (late * 9973 % 1), base = (n + Math.floor(t * .8 + late * 7) * .381966 * (n < .12 ? 1 : 0)) % 1 < .5 ? 1 : .03; return mix(base, which ? (inside ? .012 : 1.15) : (inside ? 2.1 : .035), say);
}
function encode() { for (let i = 0, o = 0; i < bytes.length; i += 4, o += 3) { const r = sum[o], g = sum[o + 1], b = sum[o + 2]; bytes[i] = r > 0 ? 255 * Math.sqrt(r / (1 + r)) + .5 : 0; bytes[i + 1] = g > 0 ? 255 * Math.sqrt(g / (1 + g)) + .5 : 0; bytes[i + 2] = b > 0 ? 255 * Math.sqrt(b / (1 + b)) + .5 : 0; bytes[i + 3] = 255; } sg.putImageData(picture, 0, 0); }
function fly(t, cam) {
  sum.fill(0); const { x, y, h, f, r, u } = cam;
  const one = (px, py, pz, cr, cg, cb, size, gain) => { const dx = px - x, dy = py - y, dz = pz - h, z = dx * f[0] + dy * f[1] + dz * f[2]; if (z < .03) return; const k = FOCAL / z, sx = W / 2 + (dx * r[0] + dy * r[1] + dz * r[2]) * k, sy = H / 2 - (dx * u[0] + dy * u[1] + dz * u[2]) * k; if (sx < -30 || sy < -30 || sx > W + 30 || sy > H + 30) return; const wide = size * k * .5, d2 = z * z, air = Math.exp(-z * .075), v = gain * air * Math.min(wide > 1.1 ? wide * wide * 5 : 99, 210 / (d2 + .12) * (1 + .10 * z)); splat(sx, sy, cr * v, cg * v * (1 - .012 * z), cb * v * (1 - .028 * z), wide); };
  for (let i = 0; i < N; i++) { const o = i * 8, gain = lit(L[o + 6], L[o + 7], t); one(L[o], L[o + 1], .006, L[o + 2], L[o + 3], L[o + 4], L[o + 5], gain); }
  for (const c of cars) { const p = (c.at + (c.up ? 1 : -1) * t * c.v * .085 + 8) % 1, s = .3 + p * 10.4, o = (.014 + c.lane * .014) * (c.up ? 1 : -1); const [px, py] = c.across ? [s, 5.35 + -o] : [ROAD + o, s], away = c.up ? 1 : 0; for (const q of [-.0022, .0022]) one(px + (c.across ? 0 : q), py + (c.across ? q : 0), .002, 1, away ? .08 : .93, away ? .05 : .80, .0016, away ? .42 : .75); }
  encode();
}
// From straight above: the same lights again, small as they are.
const MM = 66, LEFT = 1010, TOP = 92;
function above(t) { sum.fill(0); const v = .20 * (1 - .92 * soft(ramp(t, LAMP, LAMP + .5))); for (let i = 0; i < N; i++) { const o = i * 8; if (L[o] < 0 || L[o + 1] < 0 || L[o] > SIZE) continue; const gain = v * (L[o + 6] === 1 ? 1 : lit(L[o + 6] > 1 ? 0 : L[o + 6], 0, 0)) * (L[o + 6] > 1 ? .7 : 1); splat(LEFT + L[o] * MM, TOP + (SIZE - L[o + 1]) * MM, L[o + 2] * gain, L[o + 3] * gain, L[o + 4] * gain, 0); }
  // And us, still on our way in.
  const s = 8.45 + (t - LAND) * .16, blink = (t - LAND + .9) % 1.1 < .07 ? 30 : .8; splat(LEFT + ROAD * MM, TOP + (SIZE - s) * MM, blink, blink, blink, 1.5); encode(); }

// ---------------------------------------------------------------- what the lamp shows: a chip and a ruler

const table = new OffscreenCanvas(W, H), tg = table.getContext("2d");
function lay() {
  const g = tg; g.fillStyle = "#14161a"; g.fillRect(0, 0, W, H); const px = (x) => LEFT + x * MM, py = (y) => TOP + (SIZE - y) * MM;
  // The carrier with its gold fingers, then the die.
  g.fillStyle = "#23342c"; g.beginPath(); g.roundRect(LEFT - 74, TOP - 74, SIZE * MM + 148, SIZE * MM + 148, 12); g.fill(); g.fillStyle = "#b98d3c"; for (let i = 0; i < 44; i++) { const p = .36 + i * (SIZE - .72) / 43; for (const s of [0, 1]) { g.fillRect(px(p) - 5, s ? TOP - 58 : TOP + SIZE * MM + 22, 10, 36); g.fillRect(s ? LEFT - 58 : LEFT + SIZE * MM + 22, py(p) - 5, 36, 10); } } g.strokeStyle = "rgb(236 196 110 / .75)"; g.lineWidth = 1.3; for (let i = 0; i < 44; i++) { const p = .36 + i * (SIZE - .72) / 43; g.beginPath(); for (const s of [0, 1]) { const y0 = s ? TOP - 34 : TOP + SIZE * MM + 34, y1 = s ? TOP + 9 : TOP + SIZE * MM - 9, x0 = s ? LEFT - 34 : LEFT + SIZE * MM + 34, x1 = s ? LEFT + 9 : LEFT + SIZE * MM - 9; g.moveTo(px(p), y0); g.lineTo(px(p), y1); g.moveTo(x0, py(p)); g.lineTo(x1, py(p)); } g.stroke(); }
  g.fillStyle = "#4d5a6c"; g.fillRect(LEFT, TOP, SIZE * MM, SIZE * MM); const TINT = ["#7c6a9c", "#4f86a0", "#a87f63", "#5b8f7d", "#97708c", "#6d7fae"];
  blocks.forEach(([x0, y0, x1, y1, kind], i) => { g.fillStyle = TINT[i * 7 % 6]; g.globalAlpha = .75; g.fillRect(px(x0) + .6, py(y1) + .6, (x1 - x0) * MM - 1.2, (y1 - y0) * MM - 1.2); g.globalAlpha = .28; g.fillStyle = kind < .2 ? "#fff" : "#000"; for (let y = py(y1) + 2; y < py(y0) - 1; y += kind < .2 ? 2 : 3) g.fillRect(px(x0) + 1, y, (x1 - x0) * MM - 2, 1); }); g.globalAlpha = 1;
  for (const [x0, y0, x1, y1] of CITY.memory) { const q = g.createLinearGradient(px(x0), py(y1), px(x1), py(y0)); q.addColorStop(0, "#6a9bb8"); q.addColorStop(.5, "#8d83c0"); q.addColorStop(1, "#c08aa0"); g.fillStyle = q; g.fillRect(px(x0), py(y1), (x1 - x0) * MM, (y1 - y0) * MM); g.fillStyle = "rgb(20 20 50 / .30)"; for (let x = px(x0); x < px(x1); x += 20.6) g.fillRect(x, py(y1), 2, (y1 - y0) * MM); for (let y = py(y1); y < py(y0); y += 31) g.fillRect(px(x0), y, (x1 - x0) * MM, 1.6); }
  g.fillStyle = "#d9c08a"; for (const [x0, y0, x1, y1, s] of CITY.roads) { const w = Math.max(1.6, s * 7); g.fillRect(px(x0) - w / 2, py(y1) - w / 2, px(x1) - px(x0) + w, py(y0) - py(y1) + w); } for (let i = 0; i < 44; i++) { const p = .36 + i * (SIZE - .72) / 43; g.fillStyle = "#e8dcc0"; for (const [x, y] of [[p, .13], [p, SIZE - .13], [.13, p], [SIZE - .13, p]]) g.fillRect(px(x) - 5, py(y) - 5, 10, 10); }
  // The ruler: steel, one line to the millimetre, nought at the edge of the die.
  const top = TOP + SIZE * MM + 92; g.fillStyle = "#a9adb0"; g.fillRect(0, top, W, H - top); for (let i = 0; i < 260; i++) { g.fillStyle = `rgb(${random() < .5 ? "255 255 255" : "0 0 0"} / ${random() * .05})`; g.fillRect(0, top + random() * (H - top), W, .5 + random()); }
  g.fillStyle = "#15171a"; g.textAlign = "center"; g.font = "700 34px 'DIN Alternate'"; for (let i = -12; i <= 26; i++) { const x = LEFT + i * MM; if (i < 0) continue; g.fillRect(x - 1.5, top, 3, i % 5 ? 30 : 46); for (let k = 1; k < 2; k++) g.fillRect(x + MM / 2 - 1, top, 2, 18); stage.says(String(i), () => g.fillText(String(i), x, top + 80)); } g.font = "700 22px 'DIN Alternate'"; stage.says("mm", () => g.fillText("mm", LEFT - 40, top + 78));
}

// The ground as it is lit by its own lamps: all lights thrown on a map, and blurred.
const GROUND = 2048, map = new OffscreenCanvas(GROUND, GROUND);
function pools() { const v = new Float32Array(GROUND * GROUND * 3), k = GROUND / SIZE; for (let i = 0; i < N; i++) { const o = i * 8, x = Math.floor(L[o] * k), y = Math.floor(L[o + 1] * k); if (x < 0 || y < 0 || x >= GROUND || y >= GROUND) continue; const q = (y * GROUND + x) * 3, d = L[o + 6] ? .4 : 1; v[q] += L[o + 2] * d; v[q + 1] += L[o + 3] * d; v[q + 2] += L[o + 4] * d; } const g = map.getContext("2d"), image = g.createImageData(GROUND, GROUND); for (let i = 0; i < GROUND * GROUND; i++) { for (let c = 0; c < 3; c++) image.data[i * 4 + c] = 255 * Math.min(1, v[i * 3 + c] * .9); image.data[i * 4 + 3] = 255; } g.putImageData(image, 0, 0); }

const glass = new OffscreenCanvas(W, H), film = document.getElementById("film").getContext("2d");
const develop = stage.shader(glass, `
    uniform sampler2D lights, table, map; uniform float seed, top, lamp, close, haze; uniform vec3 eye, ahead, right, up;
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    vec3 open(vec4 v) { vec3 c = min(v.rgb * v.rgb, vec3(.996)); return c / (1. - c); }
    void main() {
      vec3 sharp = open(texture(lights, at)), c = vec3(0.), glow = vec3(0.); vec2 d = (at - .5) * vec2(1920., 1080.);
      for (int k = 1; k < 9; k++) { vec2 o = vec2(hash(at * 97. + float(k)), hash(at * 71. + float(k) + 3.)) - .5; glow += open(textureLod(lights, at + o * exp2(float(k)) * .5 / vec2(1920., 1080.), float(k))) * (k < 3 ? .9 : .62); }
      if (top < .5) {
        vec3 ray = normalize(ahead * 1500. + right * d.x - up * d.y); float rise = ray.z;
        // Air: the sky just above the last street takes up all the light below it.
        c = mix(vec3(.0006, .0009, .0020), vec3(.0095, .0060, .0032), exp(-max(rise, 0.) * 22.) * (rise > 0. ? 1. : .0)) * mix(1., haze, .7);
        if (rise < 0.) { float s = eye.z / -rise; vec2 g = eye.xy + ray.xy * s; float far = exp(-s * .11); c = mix(vec3(.0070, .0046, .0027) * haze, vec3(.0004, .0005, .0010), far);
          if (g.x > 0. && g.y > 0. && g.x < 11. && g.y < 11.) { vec2 uv = g / 11.; float lod = clamp(log2(s * 1.6) + 1.6, 1.2, 9.); vec3 p = textureLod(map, uv, lod).rgb * .5 + textureLod(map, uv, lod + 1.6).rgb * .5; float stuff = .35 + .9 * noise(g * 190.) * noise(g * 47. + 9.); c += p * p * stuff * .85 * far;
            // The bus from close up: tarmac, and paint on it.
            float x = abs(g.x - 5.5), near = close; if (x < .064) { float w = fwidth(g.x) + .0006; float lane = smoothstep(.0011 + w, .0004, abs(abs(x - .021) - 0.)) + smoothstep(.0011 + w, .0004, abs(x - .035)); lane *= step(.45, fract(g.y * 16.)); lane += smoothstep(.0014 + w, .0005, abs(x - .0065)) + smoothstep(.0014 + w, .0005, abs(x - .0525)); c += near * (vec3(.050, .034, .018) + lane * vec3(.30, .23, .14)) * exp(-s * 1.1) * (.8 + .4 * noise(g * vec2(900., 500.))); } } }
        c += sharp * .95 + glow * .24;
      } else {
        // On the table: first only its own lights, then one lamp from the upper left.
        vec3 t = texture(table, at).rgb; t *= t; vec2 q = at - vec2(.50, .20); float fall = exp(-dot(q, q) * 2.4), die = step(1010., at.x * 1920.) * step(at.x * 1920., 1736.) * step(92., at.y * 1080.) * step(at.y * 1080., 818.);
        float film2 = .5 + .5 * sin(at.x * 9. + at.y * 13. + 2. * noise(at * 5.)); vec3 oil = mix(vec3(1.15, .85, 1.1), vec3(.8, 1.12, 1.15), film2); t *= mix(vec3(1.), oil * 1.25, die); float steel = step(910., at.y * 1080.); t *= 1. + steel * .5 * exp(-pow((at.x - .62 - at.y * .1) * 5., 2.));
        c = t * lamp * fall * 1.25 * vec3(1., .95, .86) + sharp * .95 + glow * .05;
      }
      vec2 off = at - .5; c *= 1. - .55 * dot(off, off); c = c * (1. + c * .10) / (1. + c * .62); c = pow(max(c, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .16);
      vec2 px = floor(at * vec2(1920., 1080.)); float n = hash(px + seed) + hash(px + seed + 7.7) - 1.; c += n * .022 * (.6 + c.g * (1. - c.g)); colour = vec4(c, 1.);
    }`);

// ---------------------------------------------------------------- the words, and one drawing for each moment

const PHRASES = []; for (const word of stage.words) { const now = PHRASES.at(-1), long = now && now.text.length > 26 && /[,]$/.test(now.text); if (!now || /[.]$/.test(now.text) || long || word.start - now.end > .6) PHRASES.push({ text: word.text, from: word.start, end: word.end }); else { now.text += " " + word.text; now.end = word.end; } }
PHRASES.forEach((p, i) => { p.to = Math.min(p.end + .7, PHRASES[i + 1]?.from ?? 99); });
function caption(t) { const now = PHRASES.find((p) => t >= Math.round(p.from * stage.fps) / stage.fps - .001 && t < Math.round(p.to * stage.fps) / stage.fps - .001); if (!now) return; film.font = "700 47px 'DIN Alternate'"; film.letterSpacing = ".6px"; film.textAlign = "center"; const y = 990; if (t > LAND) { film.textAlign = "left"; film.font = "700 74px 'DIN Alternate'"; film.letterSpacing = "-1px"; film.fillStyle = `rgb(240 232 214 / ${ramp(t, LAMP, LAMP + .3)})`; const set = (most) => { const lines = [""]; for (const w of now.text.split(" ")) { if (lines.at(-1) && film.measureText(lines.at(-1) + " " + w).width > most) lines.push(""); lines[lines.length - 1] += (lines.at(-1) ? " " : "") + w; } return lines; }; let most = 850; while (most > 300 && set(most - 10).length === set(850).length) most -= 10; const lines = set(most); if (t >= LAMP) stage.says(now.text, () => lines.forEach((line, i) => film.fillText(line, 104, 470 + i * 84))); return; } film.shadowColor = "rgb(0 0 0 / .95)"; film.fillStyle = "#fff6e6"; stage.says(now.text, () => { film.shadowBlur = 30; film.fillText(now.text, W / 2, y); film.shadowBlur = 8; film.fillText(now.text, W / 2, y); }); film.shadowBlur = 0; }

let made; const ready = document.fonts.load("700 40px 'DIN Alternate'");
stage.draw(async (t) => {
  await ready; if (!made) { build(); L = new Float32Array(LIST); N = L.length / 8; lay(); pools(); made = true; console.log("lights", N); }
  const now = Math.floor(t * stage.fps + .01) / stage.fps, cut = now >= LAND, cam = camera(t);
  if (cut) above(t); else fly(t, cam);
  const flick = now < LAMP ? 0 : soft(ramp(t, LAMP, LAMP + .35)); develop({ lights: sheet, table, map, seed: Math.floor(t * stage.fps + .01) % 251 * .173, top: cut ? 1 : 0, lamp: flick, close: ramp(cam.h, .7, .16), haze: 1, eye: [cam.x, cam.y, cam.h], ahead: cam.f, right: cam.r, up: cam.u });
  film.drawImage(glass, 0, 0); if (now < 1) { film.fillStyle = `rgb(0 0 0 / ${1 - soft(t / 1)})`; film.fillRect(0, 0, W, H); } caption(now);
});
