// ---------------------------------------------------------------- when everything happens, in seconds

const T = { land: .42, second: 2.15, flood: 3.9, full: 8.4, blink: 9.15, push: 9.75, shh: 11.25, sink: 12.9, hop: 12.75, rosa: 19.2, card: 20.6, reply: 22.3, fresh: 23.0, clear: 25.55, name: 26.0, end: 31 };
const W = SW, H = SH, TAU = Math.PI * 2, FPS = 60, FRAMES = T.end * FPS;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); };
const out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 6) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- who falls when

// The first few land on the letter somebody is writing. `floor` is the line they stand on until `off`.
const LINE1 = pick(372, 470), LINE2 = pick(540, 810), LINE3 = pick(708, 980), HALFWAY = 640; // the line in between is there on a tall page only
const FIRST = pick([
  { at: 0, x: 1622, y: -40, r: 78, floor: LINE2 + 4, hold: 1.0 },
  { at: T.second - .55, x: 908, y: -90, r: 58, floor: LINE1 + 4 },
  { at: 2.35, x: 1236, y: -90, r: 62, floor: LINE2 - 62 },
  { at: 2.95, x: 420, y: -90, r: 52, floor: LINE1 - 62 },
  { at: 3.35, x: 700, y: -90, r: 50, floor: LINE2 - 62 },
  { at: 3.62, x: 1790, y: -90, r: 70, floor: LINE2 + 4 },
], [
  { at: 0, x: 890, y: -40, r: 78, floor: LINE2 + 4, hold: 1.0 },
  { at: T.second - .55, x: 830, y: -90, r: 58, floor: LINE1 + 4 },
  { at: 2.35, x: 560, y: -90, r: 62, floor: HALFWAY - 72 },
  { at: 2.95, x: 240, y: -90, r: 52, floor: LINE1 - 72 },
  { at: 3.35, x: 330, y: -90, r: 50, floor: LINE2 - 72 },
  { at: 3.62, x: 985, y: -90, r: 64, floor: HALFWAY + 4 },
]).map((d, i) => ({ ...d, app: FILM.first[i][0], say: FILM.first[i][1] }));
const MORE = FILM.more;
const LATE = [{ at: 15.75, x: pick(1010, 420) }, { at: 16.75, x: pick(1262, 620) }, { at: 17.75, x: pick(1085, 300) }].map((d, i) => ({ ...d, say: FILM.late[i] }));
const ROSA = 19.2, HOME = { x: pick(1490, 850), y: H - 208, r: 84 }, MID = { x: W / 2, y: H / 2 + 20 };

const balls = [];
{
  const r = dice(11);
  for (const f of FIRST) balls.push({ ...f, z: 0, off: 4.3, seed: r() });
  // The flood, two deep, so that no paper shows between them.
  const N = 540; for (let i = 0; i < N; i++) { const p = i / N, z = i % 9 < 5 ? 0 : 1; balls.push({ at: T.flood + (T.full - T.flood - .75) * Math.pow(p, .62), x: 40 + r() * (W - 80), y: -90 - r() * 260, r: 40 + 26 * r() * r() + (i % 23 === 0 ? 14 : 0), z, vy: 700 + 700 * p, seed: r(), say: i % 11 === 3 && i < 135 ? MORE[(i - 3) / 11 | 0] : undefined }); }
  for (const l of LATE) balls.push({ ...l, y: -90, r: 50 + 12 * r(), z: 0, seed: r(), late: true });
}

// The one in the dark coat: where he is and how large, apart from the crowd. He is stronger than all of them.
const parab = (p, a, b, up) => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p) - up * 4 * p * (1 - p) });
function keeper(t) {
  if (t < T.push) return null;
  const C = MID, grow = 190 * clamp(spring(t - T.push, 9, 7), 0, 1.2);
  if (t < T.hop) return { ...C, r: grow, solid: grow };
  const p = ramp(t, T.hop, T.hop + .95), q = parab(p, C, HOME, 170); return { ...q, r: mix(190, HOME.r, soft(p)), solid: p < 1 ? 0 : HOME.r };
}
const floorAt = (t) => H + 34 + pick(985, 1790) * soft((t - T.sink) / 1.75);

// ---------------------------------------------------------------- the crowd falls, once, before the film starts

// Discs pushed apart, 120 steps a second. Every frame is written down, so any moment can be shown first.
const PATH = (() => {
  const n = balls.length, path = new Float32Array(FRAMES * n * 3), hits = [];
  const X = new Float64Array(n), Y = new Float64Array(n), PX = new Float64Array(n), PY = new Float64Array(n), Q = new Float64Array(n), QV = new Float64Array(n), on = new Uint8Array(n), hit = new Float64Array(n);
  const dt = 1 / 120, cell = 150, cols = 16;
  for (let s = 0; s < FRAMES * 2; s++) {
    const t = s * dt, floor = floorAt(t), k = keeper(t), live = [];
    for (let i = 0; i < n; i++) {
      const b = balls[i]; if (!on[i]) { if (t < b.at) continue; on[i] = 1; X[i] = b.x; Y[i] = b.y; const v = b.vy || (i === 0 ? 900 : 500); PX[i] = b.x - (b.seed - .5) * 60 * dt; PY[i] = b.y - v * dt; }
      if (b.late && t > b.at + 6) continue;
      const vx = (X[i] - PX[i]) * .996, vy = Math.min((Y[i] - PY[i]) * .998, 26); PX[i] = X[i]; PY[i] = Y[i]; X[i] += vx; Y[i] += vy + 3400 * dt * dt * (b.late ? .55 : 1); live.push(i);
    }
    const before = live.map((i) => Y[i] - PY[i]), grid = new Map();
    for (const i of live) { const c = (Math.floor(X[i] / cell) + 3) + cols * (Math.floor(Y[i] / cell) + 8) + 100000 * balls[i].z; let g = grid.get(c); if (!g) grid.set(c, g = []); g.push(i); }
    const pairs = []; for (const [c, g] of grid) for (const d of [0, 1, cols - 1, cols, cols + 1]) { const o = d ? grid.get(c + d) : g; if (o) for (let a = 0; a < g.length; a++) for (let b = d ? 0 : a + 1; b < o.length; b++) pairs.push(g[a], o[b]); }
    for (let it = 0; it < 8; it++) {
      for (let p = 0; p < pairs.length; p += 2) { const i = pairs[p], j = pairs[p + 1], dx = X[j] - X[i], dy = Y[j] - Y[i], m = (balls[i].r + balls[j].r) * .965, d2 = dx * dx + dy * dy; if (d2 >= m * m || d2 < 1e-6) continue; const d = Math.sqrt(d2), a = (m - d) / d * .46, wi = balls[j].r ** 2 / (balls[i].r ** 2 + balls[j].r ** 2) * 2; X[i] -= dx * a * wi * .5; Y[i] -= dy * a * wi * .5; X[j] += dx * a * (2 - wi) * .5; Y[j] += dy * a * (2 - wi) * .5; }
      for (const i of live) { const b = balls[i], stand = b.floor && t < b.off ? b.floor : floor; if (Y[i] > stand - b.r) { Y[i] = stand - b.r; PX[i] += (X[i] - PX[i]) * .12; } if (X[i] < -30 + b.r) X[i] = -30 + b.r; if (X[i] > W + 30 - b.r) X[i] = W + 30 - b.r;
        if (k && k.solid > 1) { const dx = X[i] - k.x, dy = Y[i] - k.y, m = k.solid + b.r * (b.z ? .55 : .97), d = Math.hypot(dx, dy) || 1; if (d < m) { X[i] = k.x + dx / d * m; Y[i] = k.y + dy / d * m; } } }
    }
    for (let a = 0; a < live.length; a++) {
      const i = live[a], vy = Y[i] - PY[i], drop = before[a] - vy; if (drop > 3.2) { QV[i] += Math.min(drop, 24) * .32; if (t - hit[i] > .25) hits.push({ t, i, x: X[i], force: Math.min(1, drop / 24) }); hit[i] = t; }
      // A bounce for whoever lands on something firm; tired discs don't bounce.
      const b = balls[i]; if (b.floor && t < b.off && drop > 5) PY[i] = Y[i] + drop * .27;
      const cap = 24, vx = X[i] - PX[i]; if (Math.abs(vx) > cap) PX[i] = X[i] - Math.sign(vx) * cap; if (vy < -cap) PY[i] = Y[i] + cap;
      QV[i] += (-Q[i] * 620 - QV[i] * 17) * dt; Q[i] += QV[i] * dt; 
    }
    if (s % 2 === 0) { const f = s / 2 * n * 3; for (let i = 0; i < n; i++) { path[f + i * 3] = on[i] ? X[i] : -9999; path[f + i * 3 + 1] = Y[i]; path[f + i * 3 + 2] = clamp(Q[i], -.22, .3); } }
  }
  return { n, path, hits };
})();
const where = (i, t) => { const f = clamp(t * FPS, 0, FRAMES - 1.001), a = Math.floor(f), p = f - a, A = (a * PATH.n + i) * 3, B = A + PATH.n * 3, P = PATH.path; if (P[A] < -9000) return null; return { x: mix(P[A], P[B], p), y: mix(P[A + 1], P[B + 1], p), q: mix(P[A + 2], P[B + 2], p) }; };
