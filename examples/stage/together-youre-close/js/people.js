// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 9, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
// The same people come every time: each number starts its own row of chance.
const chance = (n) => { let a = Math.imul(n + 11, 0x9e3779b1) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ a >>> 15, a | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
const bell = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());

// ---------------------------------------------------------------- the pens they brought

const INK = "#1d1b2c";
const PENS = [
  { ink: "#2348cf", wide: 4.5, thick: .9 }, { ink: "#e5402f", wide: 9, thick: .85 }, { ink: "#17905f", wide: 5, thick: .9 }, { ink: "#f48a1d", wide: 13, thick: .8 }, { ink: "#7c49d0", wide: 6, thick: .85 },
  { ink: "#ee5c9c", wide: 11, thick: .8 }, { ink: "#1b9fb0", wide: 7, thick: .85 }, { ink: "#6b6862", wide: 3.5, thick: .8 }, { ink: "#f2bd1f", wide: 14, thick: .85 }, { ink: "#b0472a", wide: 6, thick: .85 },
];

// ---------------------------------------------------------------- drawings

// A drawing is a list of strokes, a stroke a list of points, and everybody makes the same strokes in the same order. That
// is what makes a true average possible: point by point, over all of them.
const average = (all) => all[0].map((stroke, s) => stroke.map((_, k) => { let x = 0, y = 0; for (const d of all) { x += d[s][k][0]; y += d[s][k][1]; } return [x / all.length, y / all.length]; }));
const between = (a, b, q) => q <= 0 ? a : a.map((stroke, s) => stroke.map(([x, y], k) => [mix(x, b[s][k][0], q), mix(y, b[s][k][1], q)]));

// Round, more or less: a few slow waves in how far out the pen is, and the end misses the beginning.
function round(r, { x = 0, y = 0, size = 1, wild = 1, steps = 72, lean = [bell(r), bell(r)] }) {
  const waves = [2, 3, 4, 5].map((h) => [h, bell(r) * .095 * wild / (h - 1) ** 1.05, r() * TAU]), drift = lean[0] * .075 * wild, miss = lean[1] * .075 * wild, tilt = r() * TAU, flat = bell(r) * .10 * wild;
  return Array.from({ length: steps + 1 }, (_, k) => { const p = k / steps, a = -TAU / 4 + p * (TAU + miss); let far = 1 + drift * (p - .5) * 2 + flat * Math.cos(2 * (a - tilt)); for (const [h, w, f] of waves) far += w * Math.cos(h * a + f); return [x + Math.cos(a) * far * size, y + Math.sin(a) * far * size]; });
}
// For everybody who ends too far out there is one who ends too far in.
const CIRCLES = Array.from({ length: 412 }, (_, i) => { const r = chance(i), two = chance(9000 + (i >> 1)), way = i % 2 ? -1 : 1, wild = i < 3 ? [.55, .8, 1.05][i] : .8 + two() * .9; return [round(r, { x: bell(r) * .07, y: bell(r) * .07, size: 1 + bell(r) * .1, wild, lean: [way * bell(two), way * bell(two)] })]; });

// A bicycle, as well as anybody remembers one.
const PARTS = { rear: [-.98, .42], front: [1.0, .42], crank: [-.16, .46], seat: [-.40, -.36], head: [.66, -.40], neck: [.72, -.18], saddle: [-.45, -.56], bars: [.60, -.62] };
function bicycle(i) {
  const r = chance(5000 + i), off = i < 3 ? .10 : .13 + r() * .15, at = Object.fromEntries(Object.entries(PARTS).map(([k, [x, y]]) => [k, [x + bell(r) * off, y + bell(r) * off]]));
  let big = .56 * Math.exp(bell(r) * .22), small = .56 * Math.exp(bell(r) * .22);
  // The first three are remembered for their mistakes.
  if (i === 0) { small = .27; big = .68; at.crank = [.38, .30]; at.saddle = [-.70, -.62]; }
  if (i === 1) { at.head = [.05, -.52]; at.bars = [-.05, -.95]; at.neck = [.12, -.30]; big = .36; small = .44; at.front = [.8, .55]; }
  if (i === 2) { at.seat = [.22, -.62]; at.saddle = [.30, -.92]; at.crank = [-.7, .1]; small = .8; }
  const line = (...p) => { const pts = []; for (let k = 0; k < p.length - 1; k++) for (let j = 0; j < 12; j++) { const q = j / 12; pts.push([mix(p[k][0], p[k + 1][0], q), mix(p[k][1], p[k + 1][1], q)]); } pts.push(p.at(-1)); const f = r() * TAU, w = bell(r) * .022, g = bell(r) * .016; return pts.map(([x, y], k) => [x + Math.sin(k * .3 + f) * w, y + Math.cos(k * .23 + f) * g]); };
  const add = (p, x, y) => [p[0] + x, p[1] + y];
  return [
    round(r, { x: at.rear[0], y: at.rear[1], size: big, wild: .8, steps: 48 }), round(r, { x: at.front[0], y: at.front[1], size: small, wild: .8, steps: 48 }),
    line(at.rear, at.crank, at.seat, at.rear), line(at.seat, at.head, at.neck, at.crank), line(at.neck, add(at.neck, .06, .22), at.front), line(at.seat, at.saddle),
    line(add(at.saddle, -.17, -.01), at.saddle, add(at.saddle, .17, .0)), line(at.head, at.bars, add(at.bars, .20, -.02), add(at.bars, .27, .10)),
    round(r, { x: at.crank[0], y: at.crank[1], size: .12, wild: .8, steps: 24 }), line(add(at.crank, -.03, -.20), add(at.crank, .03, .20)),
  ];
}
const BICYCLES = Array.from({ length: 306 }, (_, i) => bicycle(i));

// ---------------------------------------------------------------- how many sweets

const THERE_ARE = 619;
const GUESSES = (() => {
  const said = [90, 1200, 340, 450, 2000, 800, 500, 612, 150, 1000, 725, 300, 1500, 555], all = said.map((n) => n); const r = chance(77);
  while (all.length < 118) { const n = Math.round(570 * Math.exp(bell(r) * .42)); if (n > 60 && n < 1650) all.push(n); }
  return all;
})();
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;

// ---------------------------------------------------------------- when it will be ready (days of 2027)

const TEAM = [
  { name: "Ines", said: "3 March, easily", day: 62 }, { name: "Tom", said: "Friday", day: 22 }, { name: "Bea", said: "Easter", day: 87 }, { name: "Kofi", said: "12 April", day: 102 },
  { name: "Noor", said: "mid March", day: 75 }, { name: "Lars", said: "the 14th. of March", day: 73 }, { name: "Mei", said: "May. Trust me.", day: 130 }, { name: "Ravi", said: "23 April-ish", day: 113 },
];
const READY = mean(TEAM.map((p) => p.day)), GIVE = Math.sqrt(TEAM.reduce((a, p) => a + (p.day - READY) ** 2, 0) / (TEAM.length - 1) / TEAM.length);
const dated = (day) => { const d = new Date(Date.UTC(2027, 0, Math.round(day))); return `${d.getUTCDate()} ${["January", "February", "March", "April", "May"][d.getUTCMonth()]}`; };
