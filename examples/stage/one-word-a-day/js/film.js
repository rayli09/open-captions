const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the times

const WINTER = 5.0, FOG = 9.1, DOWN = 12.45, SUMMER = 12.95, UP = 15.9, AGAIN = 18.5, NAME = 21.05, END = 25;
// One day each: from when, what the phone says, when the thing on the sill is taken, and the word on the pane:
// how it is made, where it stands (left, baseline, size of a small x), when it is begun and how fast it is written.
const DAYS = [
  { from: 0, day: "Tue 4 Nov", clock: "17:10", early: 0, word: "Umbrella.", thing: 1, taken: 2.75, x: 146, to: 948, y: 480, narrow: .80, thick: 16.5, begin: -1.0, fast: 1650 },
  { from: WINTER, day: "Wed 14 Jan", clock: "08:20", early: 0.25, word: "Scarf.", thing: 2, taken: 7.0, x: 150, to: 940, y: 610, narrow: .86, thick: 18, begin: 5.25, fast: 2300 },
  { from: FOG, day: "Thu 5 Mar", clock: "12:40", early: 0.4, word: "Soup.", thing: 3, taken: 99, x: 152, to: 940, y: 740, narrow: .86, thick: 26, begin: 9.75, fast: 2500 },
  { from: SUMMER, day: "Sat 11 Jul", clock: "13:05", early: 0.3, word: "Hat.", thing: 4, taken: 15.2, x: 200, to: 900, y: 800, narrow: .88, thick: 23, begin: 13.2, fast: 99999 },
  { from: UP + .1, day: "Sun 6 Sep", clock: "10:30", early: 0, word: "Out.", thing: 0, taken: 99 },
  { from: AGAIN, day: "Tue 3 Nov", clock: "17:10", early: 0, word: "Told you.", thing: 1, taken: 99, x: 146, to: 948, y: 1000, narrow: .84, thick: 16.5, begin: 19.1, fast: 2100 },
];
const today = (t) => DAYS.findLast((d) => t >= d.from) ?? DAYS[0];

// ---------------------------------------------------------------- a finger's alphabet: strokes, in heights of a small x, upward

const HAND = {
  U: [1.45, [[.04, 2], [0, 1.3], [.05, .5], [.4, .0], [.85, .16], [1.05, .8], [1.1, 1.5], [1.13, 2.02]]],
  m: [1.4, [[0, 1.02], [.04, .5], [.03, 0]], [[.03, 0], [.08, .55], [.3, .98], [.52, .86], [.57, .42], [.56, .0]], [[.56, 0], [.62, .55], [.84, .99], [1.06, .84], [1.1, .4], [1.13, .06], [1.28, .02]]],
  b: [1.02, [[.02, 2.12], [0, 1.1], [.0, .06]], [[0, .06], [.05, .62], [.32, 1], [.66, .88], [.76, .46], [.56, .06], [.26, -.02], [.03, .16]]],
  r: [.78, [[0, 1.02], [.04, .5], [.03, 0]], [[.03, .3], [.16, .82], [.4, 1.03], [.62, .93]]],
  e: [.98, [[.05, .5], [.38, .54], [.72, .64], [.64, .95], [.36, 1.04], [.09, .8], [.01, .42], [.18, .06], [.5, -.03], [.84, .2]]],
  l: [.5, [[.03, 2.12], [0, 1.2], [.0, .36], [.1, .03], [.3, .07]]],
  a: [1.14, [[.78, .86], [.5, 1.03], [.2, .9], [.02, .5], [.12, .1], [.4, -.02], [.68, .24], [.8, .7], [.82, .98]], [[.82, .98], [.8, .5], [.85, .13], [1.05, .03]]],
  S: [1.25, [[1.0, 1.72], [.76, 2.04], [.36, 2.02], [.08, 1.7], [.2, 1.3], [.58, 1.06], [.96, .76], [1.02, .32], [.7, -.01], [.28, .02], [-.02, .34]]],
  c: [.93, [[.76, .84], [.5, 1.03], [.18, .88], [.02, .5], [.12, .11], [.42, -.03], [.8, .2]]],
  f: [.72, [[.78, 1.92], [.55, 2.12], [.3, 1.9], [.25, 1.2], [.26, .5], [.24, 0]], [[-.06, 1.02], [.28, 1.05], [.64, 1.06]]],
  o: [1.08, [[.5, 1.03], [.18, .9], [.02, .5], [.16, .08], [.5, -.03], [.82, .2], [.88, .62], [.7, .95], [.4, 1.03]]],
  u: [1.1, [[0, 1.02], [.0, .42], [.16, .04], [.44, 0], [.7, .28], [.78, 1.02]], [[.78, 1.02], [.77, .45], [.83, .1], [1.02, .03]]],
  p: [1.02, [[.02, 1.02], [.03, .2], [0, -.95]], [[.01, .55], [.2, .94], [.54, 1.02], [.79, .6], [.65, .1], [.32, -.02], [.03, .2]]],
  H: [1.5, [[.03, 2.05], [0, 1], [.03, 0]], [[1.13, 2.08], [1.1, 1], [1.13, .02]], [[0, 1.0], [.5, 1.07], [1.12, 1.05]]],
  t: [.8, [[.27, 1.75], [.24, .9], [.27, .26], [.42, .02], [.68, .1]], [[-.08, 1.09], [.25, 1.12], [.6, 1.14]]],
  T: [1.12, [[-.02, 1.92], [.6, 2.02], [1.3, 1.99]], [[.64, 2], [.62, 1], [.64, 0]]],
  d: [1.16, [[.78, .82], [.5, 1.03], [.18, .9], [.02, .5], [.14, .08], [.42, -.02], [.7, .25], [.82, .7]], [[.86, 2.12], [.83, 1], [.86, .16], [1.04, .03]]],
  y: [.98, [[0, 1.02], [.06, .5], [.32, .2], [.62, .44], [.78, 1.02]], [[.78, 1.02], [.71, .2], [.52, -.6], [.2, -.94], [-.14, -.68]]],
  ".": [.52, [[.26, .06], [.29, .06]]], " ": [.55],
};
const smooth = (q) => { const out = []; for (let i = 0; i < q.length - 1; i++) { const [a, b, c, d] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(q.length - 1, i + 2)]]; for (let k = 0; k < 10; k++) { const p = k / 10; out.push([0, 1].map((n) => .5 * (2 * b[n] + (c[n] - a[n]) * p + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * p * p + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * p * p * p))); } } out.push(q.at(-1)); return out; };
// The word as pieces: from, to, half width, and when the finger is there. No letter is the same twice.
function write({ word, x, to, y, narrow, thick, begin, fast }, seed) {
  const GAP = .13, size = (to - x) / [...word].reduce((s, c) => s + HAND[c][0] * narrow + GAP, 0), any = dice(seed), pieces = []; let pen = x, t = begin, last = null;
  for (const c of word) {
    const [wide, ...strokes] = HAND[c], tilt = (any() - .5) * .07 + .05, big = 1 + (any() - .5) * .08, lift = (any() - .5) * .07;
    for (const stroke of strokes) {
      const dot = c === ".", q = smooth(stroke).map(([u, v]) => [pen + (u + v * tilt) * size * narrow * big, y - (v * big + lift) * size - (pen - x) * .025]), from = q[0];
      if (last) t += Math.hypot(from[0] - last[0], from[1] - last[1]) > 12 ? .035 + Math.hypot(from[0] - last[0], from[1] - last[1]) / fast / 2.6 : 0;
      const long = q.reduce((s, p, i) => i ? s + Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]) : 0, 0); let gone = 0;
      for (let i = 1; i < q.length; i++) {
        const step = Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]), at = (g) => { const p = g / Math.max(long, 1); return thick * (dot ? 1.35 : 1.06 - .2 * Math.sin(Math.PI * p) ** 2 + .1 * Math.sin(p * 9 + seed + pen)); };
        const speed = fast * (.55 + .75 * Math.sin(Math.PI * clamp((gone + step / 2) / Math.max(long, 1), .06, .94)));
        pieces.push({ a: q[i - 1], b: q[i], w0: at(gone), w1: at(gone + step), t0: t, t1: t + step / speed, along: gone }); gone += step; t += step / speed;
      }
      if (dot) t += .05; last = q.at(-1);
    }
    pen += (wide * narrow + GAP) * size;
  }
  return { pieces, done: t, right: pen };
}

// ---------------------------------------------------------------- the word as a picture of numbers: how far to the stroke's edge, when, across, along

const PX = 0, PY = 60, PW = 1080, PH = 1440, HALF = 2;
function field({ pieces }) {
  const w = PW / HALF, h = PH / HALF, out = new Float32Array(w * h * 4), near = new Float32Array(w * h).fill(9e9); for (let i = 0; i < w * h; i++) { out[i * 4] = 60; out[i * 4 + 1] = 999; }
  const R = 60;
  for (const s of pieces) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1], l2 = dx * dx + dy * dy || 1e-6, l = Math.sqrt(l2);
    const x0 = Math.max(0, Math.floor((Math.min(s.a[0], s.b[0]) - R - PX) / HALF)), x1 = Math.min(w - 1, Math.ceil((Math.max(s.a[0], s.b[0]) + R - PX) / HALF)), y0 = Math.max(0, Math.floor((Math.min(s.a[1], s.b[1]) - R - PY) / HALF)), y1 = Math.min(h - 1, Math.ceil((Math.max(s.a[1], s.b[1]) + R - PY) / HALF));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const px = (i + .5) * HALF + PX - s.a[0], py = (j + .5) * HALF + PY - s.a[1], p = clamp((px * dx + py * dy) / l2), d = Math.hypot(px - dx * p, py - dy * p), half = mix(s.w0, s.w1, p), e = d - half, n = j * w + i, u = clamp(d / half), time = mix(s.t0, s.t1, p) + (1 - Math.sqrt(1 - u * u)) * half / 2600;
      if (e < near[n]) { near[n] = e; out[n * 4 + 2] = (px * dy - py * dx) / l / half; out[n * 4 + 3] = s.along + l * p; if (e > 0) out[n * 4 + 1] = time; }
      if (e <= 0) out[n * 4 + 1] = Math.min(out[n * 4 + 1] > 900 || out[n * 4] > 0 ? 1e3 : out[n * 4 + 1], time);
      out[n * 4] = Math.min(out[n * 4], e);
    }
  }
  return { data: out, w, h };
}
DAYS.forEach((d, i) => { if (d.to) { d.ink = write(d, 11 + i * 7); d.field = field(d.ink); } });

// ---------------------------------------------------------------- water: every drop has its life written down beforehand

// Rain on the outer side: drops that sit, and drops that run in fits and take the others with them.
function rain(seed, from, to) {
  const any = dice(seed), sit = [], run = [];
  for (let i = 0; i < 1500; i++) sit.push({ x: any() * PW, y: PY + any() * PH, r: 2 + 7 * any() ** 3.2, born: from - 5 + any() * (to - from + 5) * .9, die: 1e3, squash: .75 + any() * .35 });
  for (let i = 0; i < 38; i++) {
    let x = any() * PW, y = PY - 20 + any() * 700, v = 0, want = 0, side = 0; const r = 7 + any() * 6, start = from - 5 + any() * (to - from + 4), way = []; let bead = 20;
    for (let t = start; t < to && y < PY + PH + 40; t += 1 / 30) {
      if (any() < .09) want = any() < .42 ? 0 : 120 + any() ** 2 * 900; if (any() < .1) side = (any() - .5) * .5; v += (want - v) * .22; y += v / 30; x += v / 30 * side; way.push([t, x, y]); bead -= v / 30;
      if (bead < 0) { bead = 16 + any() * 60; sit.push({ x: x + (any() - .5) * 5, y: y - r, r: 1.8 + any() * 2.6, born: t, die: 1e3, squash: 1 }); }
      if (v > 60) for (const s of sit) if (s.die > t && s.born < t && Math.abs(s.x - x) < r + s.r * .6 && Math.abs(s.y - y) < r + s.r + v / 30 && s.y > y - r) s.die = t;
    }
    run.push({ way, r });
  }
  return { sit, run };
}
// Water that gathers under the letters, grows heavy and runs. The word's own shape says where.
function drips({ field: f }, seed, many, from, reach = 1) {
  const any = dice(seed), at = (x, y) => f.data[(Math.round((y - PY) / HALF) * f.w + Math.round((x - PX) / HALF)) * 4], found = [];
  for (let x = 110; x < 980; x += 6) for (let y = PY + 60; y < PY + PH - 180; y += HALF) if (at(x, y) < 0 && at(x, y + HALF) >= 0) { const lower = Math.min(at(x - 14, y + 5), at(x + 14, y + 5)); if (lower > .5) found.push([x, y, f.data[(Math.round((y - PY) / HALF) * f.w + Math.round((x - PX) / HALF)) * 4 + 1]]); }
  const out = []; for (let k = 0; k < 400 && out.length < many && found.length; k++) { const [x, y, t] = found[Math.floor(any() * found.length)]; if (out.some((o) => Math.abs(o.x - x) < 42)) continue;
    const start = (from ?? t) + .35 + any() * 1.5, long = (90 + any() ** 1.4 * 520) * reach, r = 6.5 + any() * 4.5, way = []; let yy = y, xx = x, v = 0; for (let s = start; s < start + 6 && yy < y + long; s += 1 / 30) { const p = (yy - y) / long, w = 60 + 460 * (1 - p) * (any() < .2 ? .15 : 1) * (.5 + any() * .7); v += (w - v) * .15; yy += v / 30; xx += (any() - .5) * v / 30 * .18; way.push([s, xx, Math.min(yy, y + long)]); }
    out.push({ x, y, t: from ?? t, start, r, way }); }
  return out;
}
// Beads packed into the letters, the big ones first.
function beads({ field: f }, seed, reach) {
  const any = dice(seed), out = [], cell = 24, grid = new Map(), key = (x, y) => Math.floor(x / cell) * 1000 + Math.floor(y / cell);
  for (const [r, tries] of [[15, 1500], [11, 5000], [7.5, 14000], [5, 26000], [3, 30000]]) for (let i = 0; i < tries; i++) {
    const x = 90 + any() * 900, y = PY + 100 + any() * 1000, q = (Math.round((y - PY) / HALF) * f.w + Math.round((x - PX) / HALF)) * 4, e = f.data[q], rr = r * (.75 + any() * .4); if (e > -rr * .62 + (r < 5 ? reach * any() ** 3 : 0)) continue;
    let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (const o of grid.get(key(x + a * cell, y + b * cell)) ?? []) if (Math.hypot(o.x - x, o.y - y) < (o.r + rr) * .98) { ok = false; break; }
    if (!ok) continue; const o = { x, y, r: rr, late: any(), t: f.data[q + 1] }; out.push(o); const k = key(x, y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o);
  }
  return out;
}
const RAINS = [rain(3, 0, 5.2), rain(8, AGAIN, END)], MELT = FOG - .75;
const RUNS = [drips(DAYS[0], 5, 11), drips(DAYS[1], 6, 13, MELT + .1), drips(DAYS[2], 9, 7, 11.2), drips(DAYS[5], 4, 9, undefined, .13)];
const MELTED = beads(DAYS[1], 21, 6), SOUP = beads(DAYS[2], 22, 16);

// All water of a moment, as pieces to draw: x0 y0 x1 y1, reach, strength, layer (0 outside, 1 inside, 2 steam taken away)
const store = new Float32Array(9000 * 7); let count = 0;
const lay = (x0, y0, x1, y1, r, k, layer) => { if (count < 9000 && r > .2) store.set([x0, y0, x1, y1, r * 1.414, k, layer], count++ * 7); };
const on = (way, t) => { if (t <= way[0][0]) return way[0]; if (t >= way.at(-1)[0]) return way.at(-1); const i = Math.min(way.length - 2, Math.floor((t - way[0][0]) * 30)), a = way[i], b = way[i + 1], p = clamp((t - a[0]) * 30); return [t, mix(a[1], b[1], p), mix(a[2], b[2], p)]; };
function water(t) {
  count = 0; const wet = t < 6 ? RAINS[0] : t > AGAIN - .1 ? RAINS[1] : null, dry = t < 6 ? 1 - soft(ramp(t, 4.7, 5.6)) : 1;
  if (wet) { for (const s of wet.sit) if (t > s.born && t < s.die) { const r = s.r * Math.min(1, .5 + (t - s.born) * 2) * dry; lay(s.x, s.y - r * .15, s.x, s.y + r * .15 * s.squash, r, 1, 0); } for (const { way, r } of wet.run) if (way.length && t > way[0][0] && t < way.at(-1)[0]) { const [, x, y] = on(way, t), [, , y1] = on(way, t - .05); lay(x, Math.max(y1, y - 40) - r * .5, x, y, r * .8 * dry, 1, 0); } }
  RUNS.forEach((run, n) => {
    const gone = n === 0 ? soft(ramp(t, 4.3, 4.9)) : n === 1 ? soft(ramp(t, 9.7, 10.6)) : n === 2 ? 0 : 0; if (n === 0 && t > 5 || n === 1 && (t < MELT || t > 10.8) || n === 2 && (t < 11 || t > DOWN + .6) || n === 3 && t < AGAIN) return;
    for (const d of run) { if (t < d.t) continue; const grow = soft(ramp(t, d.t, d.start)); if (t < d.start) { lay(d.x, d.y - 3, d.x, d.y + 3 * grow, d.r * grow * (1 - gone), 1, 1); continue; }
      const [, x, y] = on(d.way, t); lay(x, y - d.r * .7, x, y, d.r * (1 - gone), 1, 1); let px = d.x, py = d.y - 6, left = 0; for (const [s, qx, qy] of d.way) { if (s > t) break; if (qy - py < 9) continue; lay(px, py, qx, qy, d.r * .92, 1 - gone, 2); left++; if (left % 4 === 1 && (qx * 7 % 1) < .75) lay(qx + (qx * 13 % 1 - .5) * 6, qy, qx, qy + 1, (1.6 + (qx * 31 % 1) * 2.4) * (1 - gone), 1, 1); px = qx; py = qy; } }
  });
  if (t > MELT && t < 10.4) for (const b of MELTED) { const gone = ramp(t, MELT + .55 + b.late * .9, MELT + .85 + b.late * .9), here = ramp(t, MELT + b.late * .3, MELT + .35 + b.late * .3); if (gone < 1 && here > 0) lay(b.x, b.y, b.x, b.y + gone * gone * 60, b.r * here * (1 - gone * .8), 1, 1); }
  if (t > 9.5 && t < DOWN + .7) for (const b of SOUP) { const p = ramp(t, b.t + b.late * .35, b.t + b.late * .35 + .3 + b.r * .07); if (p > 0) lay(b.x, b.y - b.r * .1, b.x, b.y + b.r * .15, b.r * Math.sqrt(p), 1, 1); }
}

// ---------------------------------------------------------------- frost: needles that branch at sixty degrees, each with the moment it grew

const COLD = 5.2, WARM = 8.4;                                       // the times that 0 to 250 stand for
function frost(ink) {
  const make = () => { const c = new OffscreenCanvas(PW, PH), b = c.getContext("2d", { willReadFrequently: true }); b.lineCap = "round"; b.translate(-PX, -PY); return [c, b]; }, [, high] = make(), [, when] = make(), any = dice(77);
  when.fillStyle = "#fff"; when.fillRect(PX, PY, PW, PH); when.globalCompositeOperation = "darken"; high.globalCompositeOperation = "lighter";
  const needle = (x, y, turn, long, t, thick, deep, bend, speed) => {
    const n = Math.max(2, Math.ceil(long / 6)), gap = 7 + thick * 1.6; let next = gap * (.6 + any()), side = any() < .5 ? 1 : -1, gone = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n, step = long / n, x1 = x + Math.cos(turn) * step, y1 = y + Math.sin(turn) * step, w = thick * (1 - p * .8), v = Math.round(clamp((t - COLD) / (WARM - COLD)) * 250);
      high.strokeStyle = `rgba(255,255,255,${.34 + .3 * any()})`; high.lineWidth = w; high.beginPath(); high.moveTo(x, y); high.lineTo(x1, y1); high.stroke();
      when.strokeStyle = `rgb(${v},${v},${v})`; when.lineWidth = w + 5; when.beginPath(); when.moveTo(x, y); when.lineTo(x1, y1); when.stroke();
      x = x1; y = y1; turn += bend * step; t += step / speed; gone += step;
      if (deep > 0 && gone > next) { for (const s of [side, -side]) if (any() < .86) needle(x, y, turn + s * Math.PI / 3, long * (1 - p) * (.34 + .22 * any()) + 4, t + .01, thick * .62, deep - 1, bend * s * .4, speed * .8); next = gone + gap * (.7 + .6 * any()); side = -side; }
    }
  };
  // The word: from the scratch to both sides, short needles close together, so the letters stay narrow enough to read.
  let far = 0; for (const s of ink.pieces) { const l = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]), turn = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]); far += l; const k = s.along === 0 && ink.pieces.at(-1).along - s.along < 1 && s.w0 > 22 ? 60 : Math.max(1, Math.round(l / 2.6)); for (let i = 0; i < k; i++) { const p = any(), sd = any() < .5 ? 1 : -1; needle(mix(s.a[0], s.b[0], p) + (any() - .5) * 10, mix(s.a[1], s.b[1], p) + (any() - .5) * 10, turn + sd * Math.PI / 3 * (.85 + .3 * any()), 9 + 13 * any(), mix(s.t0, s.t1, p) + .08 * any(), 2.0 + any() * 1.2, any() < .5 ? 2 : 1, (any() - .5) * .012, 75 + 60 * any()); }
    // Every now and then a whole feather, leaning the way the finger went, now to the one side and now to the other.
    if (Math.floor(far / 19) > Math.floor((far - l) / 19)) { const sd = Math.floor(far / 19) % 2 ? 1 : -1; needle(s.b[0], s.b[1], turn + sd * Math.PI / 3 * (.8 + .3 * any()), 32 + 34 * any() ** 1.5, s.t1 + .12, 3.4, 2, sd * -.006, 95 + 40 * any()); } }
  // The pane: large feathers from corners and edges, inward and upward.
  const edge = (x, y, turn, long, late) => needle(x, y, turn, long, COLD + late, 4.2, 3, (any() - .5) * .006, 150 + 70 * any());
  for (let i = 0; i < 24; i++) edge(84 + any() * 912, 1444, -Math.PI / 2 + (any() - .5) * 1.1, 90 + 190 * any() ** 2, any() * .7);
  for (let i = 0; i < 11; i++) { edge(82, 1444 - any() ** 1.6 * 700, -.6 + (any() - .5) * .9, 60 + 110 * any() ** 2, any() * .8); edge(998, 1444 - any() ** 1.6 * 700, Math.PI + .6 + (any() - .5) * .9, 60 + 110 * any() ** 2, any() * .8); }
  for (let i = 0; i < 7; i++) edge(84 + (i % 2 ? any() * 200 : 912 - any() * 200), 94, Math.PI / 2 + (any() - .5) * 1.2, 50 + 90 * any(), any() * .8);
  const a = high.getImageData(0, 0, PW, PH).data, b = when.getImageData(0, 0, PW, PH).data, out = new Uint8Array(PW * PH * 4); for (let i = 0; i < PW * PH; i++) { out[i * 4] = a[i * 4 + 3] ? a[i * 4] * a[i * 4 + 3] / 255 : 0; out[i * 4 + 1] = b[i * 4]; }
  return out;
}

// ---------------------------------------------------------------- the place: a row of houses over the water, drawn once, 40 dots to the metre

const M = 40, HW = 34, HUP = 17, HLOW = 1.2, HX = HW / 2;
function row() {
  const c = new OffscreenCanvas(HW * M, (HUP + HLOW) * M), b = c.getContext("2d"), d = new OffscreenCanvas(c.width, c.height), i = d.getContext("2d"), any = dice(1234), Y = (y) => (HUP - y) * M; i.fillStyle = "#000"; i.fillRect(0, 0, c.width, c.height);
  const box = (q, x, y, w, h, col) => { q.fillStyle = col; q.fillRect(x * M, Y(y + h), w * M, h * M); };
  // Behind the row: a spire, and other roofs, half there.
  b.globalAlpha = .5; b.fillStyle = "#7d8f93"; b.beginPath(); for (const [x, y] of [[8.6, 0], [8.6, 11.4], [9.1, 11.9], [9.3, 13.1], [9.62, 16.6], [9.94, 13.1], [10.15, 11.9], [10.7, 11.4], [10.7, 0]]) b.lineTo(x * M, Y(y)); b.fill(); b.globalAlpha = 1;
  const HOUSES = [["#c9b48c", 5.6, 8.6, "step"], ["#9c4a3a", 4.6, 9.9, "peak"], ["#dcd3c0", 5.4, 8.1, "flat"], ["#4d6f7c", 4.4, 9.5, "bell"], ["#c98a4c", 5.2, 8.7, "peak"], ["#e2dccf", 4.3, 10, "step"], ["#7e3f38", 5.4, 8.4, "flat"]]; let x = -.4;
  for (const [col, w, h, top] of HOUSES) {
    const mid = x + w / 2, peak = h + (top === "flat" ? .5 : 2.6); b.fillStyle = col; b.beginPath(); b.moveTo(x * M, Y(0)); b.lineTo(x * M, Y(h));
    if (top === "peak") b.lineTo(mid * M, Y(peak)); if (top === "step") for (let k = 0; k < 4; k++) { b.lineTo((x + k * w / 9) * M, Y(h + k * .68)); b.lineTo((x + k * w / 9) * M, Y(h + (k + 1) * .68)); } if (top === "step") for (let k = 3; k >= 0; k--) { b.lineTo((x + w - k * w / 9) * M, Y(h + (k + 1) * .68)); b.lineTo((x + w - k * w / 9) * M, Y(h + k * .68)); }
    if (top === "bell") { b.bezierCurveTo((x + w * .22) * M, Y(h + .1), (x + w * .16) * M, Y(peak), (mid - .5) * M, Y(peak)); b.lineTo((mid + .5) * M, Y(peak)); b.bezierCurveTo((x + w * .84) * M, Y(peak), (x + w * .78) * M, Y(h + .1), (x + w) * M, Y(h)); }
    if (top === "flat") { b.lineTo(x * M, Y(peak)); b.lineTo((x + w) * M, Y(peak)); } b.lineTo((x + w) * M, Y(h)); b.lineTo((x + w) * M, Y(0)); b.fill();
    // Weather on the plaster, and the shade where two houses meet.
    b.save(); b.clip(); for (let k = 0; k < 160; k++) { b.fillStyle = any() < .5 ? `rgba(255,250,235,${any() * .07})` : `rgba(20,25,30,${any() * .08})`; b.fillRect((x + any() * w) * M, Y(any() * peak), (.05 + any() * .5) * M, (.3 + any() * 2) * M); } b.restore();
    box(b, x + w - .1, 0, .1, h, "rgba(10,14,20,.4)"); if (top === "flat") { box(b, x, peak - .3, w, .3, "#e8e4da"); box(b, x, peak - .42, w, .12, "rgba(0,0,0,.35)"); box(i, x, peak - .08, w, .12, "#00f"); }
    if (any() < .8) { box(b, x + w * .72, h + (top === "flat" ? .5 : .4), .6, 1.7, "#6b4438"); box(b, x + w * .72 - .06, h + (top === "flat" ? 2.2 : 2.1), .72, .14, "#8b8580"); box(i, x + w * .72, h + (top === "flat" ? 2.3 : 2.2), .6, .1, "#00f"); }
    const n = w > 5 ? 3 : 2, W = 1.02, pitch = w / n;
    for (let f = 0; f < 3; f++) for (let k = 0; k < n; k++) {
      const wx = x + pitch * (k + .5) - W / 2, wy = f === 0 ? .85 : 3.35 + (f - 1) * 2.55, hh = f === 0 ? 1.75 : f === 1 ? 1.75 : 1.4, lit = any() < .5 ? .35 + any() * .65 : any() < .2 ? .12 : 0;
      if (f === 0 && k === Math.floor(n / 2)) { box(b, wx - .06, 0, W + .12, 2.75, "#ece7dc"); box(b, wx + .06, 0, W - .12, 2.2, ["#2f4b43", "#7c2f2c", "#2c4460", "#54606a"][Math.floor(any() * 4)]); box(b, wx + .06, 2.28, W - .12, .36, "#20262b"); i.fillStyle = `rgb(255,${lit ? 180 : 0},0)`; i.fillRect((wx + .06) * M, Y(2.64), (W - .12) * M, .36 * M); continue; }
      box(b, wx - .1, wy - .1, W + .2, hh + .2, "#ebe6da"); box(b, wx, wy, W, hh, "#262f35"); box(b, wx - .16, wy - .2, W + .32, .12, "#d8d2c4"); box(b, wx - .16, wy - .3, W + .32, .1, "rgba(0,0,0,.3)"); box(i, wx - .16, wy - .1, W + .32, .1, "#00f");
      i.fillStyle = `rgb(255,${Math.round(lit * 255)},0)`; i.fillRect(wx * M, Y(wy + hh), W * M, hh * M); if (any() < .55) { b.fillStyle = "rgba(225,220,205,.55)"; b.fillRect(wx * M, Y(wy + hh), W * .26 * M, hh * M); b.fillRect((wx + W * .74) * M, Y(wy + hh), W * .26 * M, hh * M); }
      for (const q of [b, i]) { q.fillStyle = q === b ? "#ebe6da" : "#000"; q.fillRect((wx + W / 2 - .035) * M, Y(wy + hh), .07 * M, hh * M); q.fillRect(wx * M, Y(wy + hh * .66 + .035), W * M, .07 * M); }
    }
    if (top !== "flat") { const wy = h + .2; box(b, mid - .42, wy - .08, .84, 1.16, "#ebe6da"); box(b, mid - .34, wy, .68, 1, "#262f35"); i.fillStyle = `rgb(255,${any() < .5 ? 210 : 0},0)`; i.fillRect((mid - .34) * M, Y(wy + 1), .68 * M, M); i.lineWidth = 5; i.strokeStyle = "#00f"; i.beginPath(); if (top === "peak") { i.moveTo(x * M, Y(h)); i.lineTo(mid * M, Y(peak)); i.lineTo((x + w) * M, Y(h)); } else if (top === "step") for (let k = 0; k < 4; k++) for (const s of [0, 1]) { const u = s ? x + w - (k + 1) * w / 9 : x + k * w / 9; i.moveTo(u * M, Y(h + (k + 1) * .68)); i.lineTo((u + w / 9) * M, Y(h + (k + 1) * .68)); } else { i.moveTo((mid - .5) * M, Y(peak)); i.lineTo((mid + .5) * M, Y(peak)); } i.stroke(); }
    x += w;
  }
  // Awnings, the quay wall, and boats that are tied up.
  for (const [ax, w, p] of [[11.0, 2.4, "#b9473c"], [21.2, 2.2, "#3f6f62"]]) for (let k = 0; k < 8; k++) { b.fillStyle = k % 2 ? "#ece5d6" : p; b.beginPath(); b.moveTo((ax + k * w / 8) * M, Y(2.9)); b.lineTo((ax + (k + 1) * w / 8) * M, Y(2.9)); b.lineTo((ax - .15 + (k + 1) * (w + .3) / 8) * M, Y(2.25)); b.lineTo((ax - .15 + k * (w + .3) / 8) * M, Y(2.25)); b.fill(); }
  box(b, 0, -HLOW, HW, HLOW, "#5d5a55"); for (let k = 0; k < 400; k++) box(b, any() * HW, -HLOW + any() * HLOW, .3 + any() * .5, .05 + any() * .2, `rgba(${any() < .5 ? "20,24,24" : "170,160,140"},${.1 + any() * .15})`); box(b, 0, -.14, HW, .16, "#a39c90"); box(i, 0, -.04, HW, .06, "#00f"); box(b, 0, -HLOW, HW, .35, "rgba(25,40,32,.6)");
  for (const [bx, w, col] of [[4.4, 5, "#26455a"], [15.8, 4.2, "#e4dfd3"], [25.4, 5.4, "#7a2f2a"]]) { b.fillStyle = col; b.beginPath(); b.moveTo(bx * M, Y(-.15)); b.lineTo((bx + w) * M, Y(-.0)); b.lineTo((bx + w * .93) * M, Y(-HLOW)); b.lineTo((bx + w * .1) * M, Y(-HLOW)); b.fill(); box(b, bx + w * .3, -.1, w * .36, .75, "#ded8ca"); box(b, bx + w * .34, .15, w * .28, .32, "#1f2a31"); i.fillStyle = "#f60"; i.fillRect((bx + w * .34) * M, Y(.47), w * .28 * M, .32 * M); box(b, bx + w * .2, 0, .09, 4.6, "#cfc8ba"); box(i, bx, -.12, w, .06, "#00f"); }
  return [c, d];
}
// The tree on our side: wood in red, leaves in green (by the order in which they fall) and blue (their tone).
function tree() {
  const c = new OffscreenCanvas(900, 1100), b = c.getContext("2d"), any = dice(42), tips = []; b.fillStyle = "#000"; b.fillRect(0, 0, 900, 1100); b.lineCap = "round"; b.strokeStyle = "#f00";
  const limb = (x, y, turn, long, w, deep) => { if (deep < 5 && Math.hypot((x - 450) / 415, (y - 420) / 400) > .84) return; for (let i = 0; i < 6; i++) { const x1 = x + Math.cos(turn) * long / 6, y1 = y + Math.sin(turn) * long / 6; b.lineWidth = Math.max(1.6, w * (1 - i / 6 * .35)); b.beginPath(); b.moveTo(x, y); b.lineTo(x1, y1); b.stroke(); x = x1; y = y1; turn += (any() - .5) * .22; if (deep < 3) tips.push([x, y]); } if (deep) for (let k = 0, n = deep > 4 ? 3 : 2 + (any() < .4); k < n; k++) limb(x, y, (turn + (k - (n - 1) / 2) * (.60 + .25 * any()) + (any() - .5) * .2 + Math.PI / 2) * .86 - Math.PI / 2, long * (.72 + .14 * any()), w * .62, deep - 1); };
  limb(450, 1102, -Math.PI / 2 - .03, 246, 34, 6);
  const leaves = []; for (let i = 0; i < 15000; i++) { const [x, y] = tips[Math.floor(any() * tips.length)]; const lx = x + (any() + any() - 1) * 42, ly = y + (any() + any() - 1) * 38; if (Math.hypot((lx - 450) / 415, (ly - 400) / 390) < .98 - .10 * any() + .09 * Math.sin(lx * .021 + 1) * Math.cos(ly * .027)) leaves.push([lx, ly, any(), Math.sin(x * .031) * Math.sin(y * .037 + 1) * .5 + .5]); } leaves.sort((a, z) => z[2] - a[2]);
  for (const [x, y, o, clump] of leaves) { b.fillStyle = `rgb(0,${Math.round(20 + o * 235)},${Math.round(20 + 225 * clamp(any() * .35 + .40 * clump + .30 * (1 - y / 800)))})`; b.beginPath(); b.ellipse(x, y, 5.5 + any() * 4, 3 + any() * 2.4, any() * 3.1, 0, 7); b.fill(); }
  return c;
}
// Things that move out there, in their own picture: lamp, water bus, small sail. What shines is painted 255, 230, 150.
function things() {
  const c = new OffscreenCanvas(1024, 768), b = c.getContext("2d"), box = (x, y, w, h, col, r = 0) => { b.fillStyle = col; b.beginPath(); b.roundRect(x, y, w, h, r); b.fill(); };
  box(58, 60, 12, 440, "#1d2a2a", 3); box(50, 440, 28, 66, "#1d2a2a", 4); box(54, 330, 20, 8, "#1d2a2a"); b.fillStyle = "#1d2a2a"; b.beginPath(); b.moveTo(38, 26); b.lineTo(64, 4); b.lineTo(90, 26); b.fill(); box(42, 26, 44, 46, "rgb(255,230,150)", 3); box(36, 24, 56, 6, "#1d2a2a"); box(44, 70, 40, 8, "#1d2a2a"); box(62, 26, 3, 46, "#1d2a2a");
  // water bus, 10.4 m at 50 dots
  b.save(); b.translate(140, 40); b.fillStyle = "#f0ebe0"; b.beginPath(); b.moveTo(4, 92); b.lineTo(520, 84); b.lineTo(496, 140); b.lineTo(24, 140); b.fill(); box(8, 118, 506, 22, "#27435a", 2); box(58, 34, 372, 58, "#f3efe4", 8); box(46, 26, 398, 11, "#27435a", 4); for (let k = 0; k < 7; k++) box(74 + k * 50, 46, 40, 30, "rgb(255,230,150)", 3); box(434, 48, 5, 40, "#55605f"); box(466, 40, 4, 48, "#55605f"); b.restore();
  // a sail
  b.save(); b.translate(700, 20); box(123, 0, 10, 335, "#a56c10"); { const q = b.createLinearGradient(130, 200, 270, 150); q.addColorStop(0, "#d3960f"); q.addColorStop(.45, "#f0bd2c"); q.addColorStop(1, "#dba01a"); b.fillStyle = q; }; b.beginPath(); b.moveTo(131, 10); b.quadraticCurveTo(262, 190, 270, 322); b.lineTo(131, 330); b.fill(); { const q = b.createLinearGradient(20, 0, 130, 60); q.addColorStop(0, "#d79a1c"); q.addColorStop(1, "#b87a10"); b.fillStyle = q; }; b.beginPath(); b.moveTo(125, 24); b.quadraticCurveTo(56, 200, 18, 330); b.lineTo(125, 326); b.fill(); b.strokeStyle = "rgba(90,60,0,.35)"; b.lineWidth = 2; for (const y of [90, 170, 250]) { b.beginPath(); b.moveTo(134, y); b.lineTo(150 + y * .42, y + 6); b.stroke(); } b.fillStyle = "#f2eee4"; b.beginPath(); b.moveTo(6, 352); b.lineTo(300, 346); b.lineTo(272, 392); b.lineTo(44, 392); b.fill(); box(200, 322, 20, 30, "#31424c", 8); box(203, 308, 15, 16, "#b98d6c", 8); b.restore();
  return c;
}
// Whoever lives here, from above, 110 dots to the metre: walks (or runs), and wears what the word said.
const folk = new OffscreenCanvas(300, 320), him = folk.getContext("2d");
function someone(step, wears, run) {
  const b = him; b.clearRect(0, 0, 300, 320); b.lineCap = "round"; b.lineJoin = "round"; const s = Math.sin(step), k = Math.cos(step), lean = run ? 14 : 3, up = Math.abs(k) * (run ? 9 : 4), hip = [150, 200 - up], neck = [150 + lean, 118 - up], line = (pts, w, col) => { b.strokeStyle = col; b.lineWidth = w; b.beginPath(); pts.forEach(([x, y], i) => i ? b.lineTo(x, y) : b.moveTo(x, y)); b.stroke(); };
  const leg = (q, lift, col) => { const foot = [hip[0] + q * (run ? 46 : 30) - (lift > 0 ? 6 : 0), 296 - Math.max(0, lift) * (run ? 34 : 12)], knee = [(hip[0] + foot[0]) / 2 + 9, (hip[1] + foot[1]) / 2]; line([hip, knee, foot], 17, col); line([foot, [foot[0] + 13, foot[1] + 2]], 11, "#171b1f"); };
  const hat = wears === 4, coat = hat ? "#8fa9bd" : run ? "#cfcabd" : "#2b3a4a", dark = hat ? "#7690a6" : run ? "#b9b4a8" : "#202c39"; leg(-s, k, hat ? "#36424f" : "#1c242d"); leg(s, -k, hat ? "#435161" : "#232d38");
  b.fillStyle = coat; b.beginPath(); b.moveTo(neck[0] - 20, neck[1] + 4); b.quadraticCurveTo(neck[0], neck[1] - 8, neck[0] + 20, neck[1] + 4); b.lineTo(hip[0] + 24, hip[1] + 26); b.lineTo(hip[0] - 25, hip[1] + 26); b.fill(); line([[neck[0], neck[1] + 14], [neck[0] - 12 * s - 6, neck[1] + 48], [neck[0] + 18 * -s + 4, neck[1] + 80]], 15, dark);
  b.fillStyle = "#4a3428"; b.beginPath(); b.ellipse(neck[0] + 2, neck[1] - 18, 15, 17, 0, 0, 7); b.fill();
  if (run) { line([[neck[0] + 6, neck[1] + 12], [neck[0] + 34, neck[1] - 6], [neck[0] + 14, neck[1] - 36]], 13, dark); b.fillStyle = "#f3efe4"; b.save(); b.translate(neck[0] + 4, neck[1] - 40); b.rotate(-.12); b.fillRect(-42, -10, 84, 18); b.restore(); }
  if (wears === 1) { line([[neck[0] + 16, neck[1] + 40], [neck[0] + 18, neck[1] - 60]], 4, "#222"); const x = neck[0] + 12, y = neck[1] - 40; b.fillStyle = "#c48a08"; b.beginPath(); b.ellipse(x, y, 82, 34, 0, 0, 7); b.fill(); b.fillStyle = "#f5c80f"; b.beginPath(); b.moveTo(x - 82, y); b.bezierCurveTo(x - 70, y - 66, x + 70, y - 66, x + 82, y); b.quadraticCurveTo(x + 62, y + 12, x + 42, y + 14); b.quadraticCurveTo(x, y + 36, x - 42, y + 14); b.quadraticCurveTo(x - 62, y + 12, x - 82, y); b.fill(); for (const u of [-42, 0, 42]) { b.strokeStyle = "rgba(120,80,0,.5)"; b.lineWidth = 2.5; b.beginPath(); b.moveTo(x, y - 48); b.quadraticCurveTo(x + u * .9, y - 34, x + u, y + (u ? 13 : 24)); b.stroke(); } }
  if (wears === 2) { line([[neck[0] - 16, neck[1] + 1], [neck[0], neck[1] + 6], [neck[0] + 18, neck[1]]], 16, "#e6ad12"); line([[neck[0] - 12, neck[1] + 4], [neck[0] - 40, neck[1] + 16 + 6 * s], [neck[0] - 66, neck[1] + 12 - 8 * k]], 13, "#dba20f"); }
  if (hat) { b.fillStyle = "#dca61d"; b.beginPath(); b.ellipse(neck[0] + 2, neck[1] - 24, 40, 17, 0, 0, 7); b.fill(); b.fillStyle = "#eab92f"; b.beginPath(); b.ellipse(neck[0] + 2, neck[1] - 33, 19, 13, 0, 0, 7); b.fill(); }
}

// ---------------------------------------------------------------- the phone: the app, exactly as it is

const glass = new OffscreenCanvas(468, 960), ui = glass.getContext("2d"), FACE = "'Gill Sans'";
function phone(d, on) {
  ui.globalAlpha = 1; ui.fillStyle = "#04070a"; ui.fillRect(0, 0, 468, 960); if (on <= 0) return; ui.globalAlpha = on; const g = ui.createLinearGradient(0, 0, 0, 960); g.addColorStop(0, "#16323f"); g.addColorStop(1, "#0a1a24"); ui.fillStyle = g; ui.fillRect(0, 0, 468, 960);
  ui.textAlign = "center"; ui.fillStyle = "#e9efee"; ui.font = `400 50px ${FACE}`; ui.fillText(d.day, 234, 142); ui.font = `400 136px ${FACE}`; ui.fillText(d.clock, 234, 268);
  ui.fillStyle = "rgba(255,255,255,.10)"; ui.beginPath(); ui.roundRect(24, 384, 420, 236, 40); ui.fill(); ui.textAlign = "left"; ui.fillStyle = "#f4bd22"; ui.font = `500 42px ${FACE}`; ui.fillText("Mizzle", 56, 440); ui.fillStyle = "#fff"; let s = 128; do ui.font = `500 ${s -= 2}px ${FACE}`; while (ui.measureText(d.word).width > 360); ui.fillText(d.word, 54, 556);
  ui.fillStyle = "rgba(255,255,255,.8)"; ui.beginPath(); ui.roundRect(154, 930, 160, 8, 4); ui.fill(); ui.globalAlpha = 1;
}
// Leaves the wind brings in. They grow and get sharp on the way to the sill; one stays there, one passes close to the eye.
const air = new OffscreenCanvas(1080, 1920), wind = air.getContext("2d");
const LEAVES = [{ from: UP + .15, long: 1.15, a: [420, 860], b: [330, 1668], size: 62, turn: -.5, spin: 9, rest: 1 }, { from: UP + .55, long: 1.05, a: [600, 760], b: [-140, 1500], size: 120, turn: 1.2, spin: 7 }, { from: UP + 1.0, long: 1.3, a: [510, 900], b: [560, 1790], size: 52, turn: 2.5, spin: 11, rest: 1 }];
function blown(t) {
  const b = wind; b.clearRect(0, 0, 1080, 1920);
  for (const l of LEAVES) {
    const p = (t - l.from) / l.long; if (p <= 0 || p > 1 && !l.rest) continue; const q = Math.min(p, 1), after = Math.max(0, t - l.from - l.long), slide = l.rest ? 46 * (1 - Math.exp(-after * 3.2)) : 0, shiver = l.rest ? Math.exp(-((after - .75) ** 2) * 14) : 0;
    const x = mix(l.a[0], l.b[0], q ** 1.2) + Math.sin(q * 7 + l.turn) * 70 * q * (1 - q) * 2 - slide, y = mix(l.a[1], l.b[1], q ** 1.7) - Math.sin(q * Math.PI) * 40 + slide * .22, size = l.size * mix(.35, 1, q ** 1.4), turn = l.turn + q * 2.2 + slide * .012, flat = q < 1 ? mix(.95 * Math.cos(q * l.spin), .42, soft(ramp(q, .8, 1))) : .42 + .16 * shiver, haze = l.rest ? 9 * (1 - q) ** 1.2 : 4 + 13 * q;
    if (l.rest && q > .55) { const near = (1 - q) * 2.2; b.save(); b.filter = `blur(${(3 + near * 22).toFixed(1)}px)`; b.globalAlpha = .55 * (1 - near); b.fillStyle = "#2a241c"; b.translate(x - 9 - near * 150, mix(l.b[1] + 40, y, q) + 7 + near * 70); b.scale(1, .42); b.rotate(turn); b.beginPath(); b.ellipse(0, 0, size, size * .5, 0, 0, 7); b.fill(); b.restore(); }
    b.save(); b.filter = haze > .4 ? `blur(${haze.toFixed(1)}px)` : "none"; b.translate(x, y); b.scale(1, flat); b.rotate(turn); b.scale(size, size); const lit = b.createLinearGradient(-.6, -.6, .5, .6); if (flat > 0) { lit.addColorStop(0, "#a3a838"); lit.addColorStop(1, "#5a6d22"); } else { lit.addColorStop(0, "#e9ea86"); lit.addColorStop(1, "#b4c24c"); }
    b.fillStyle = lit; b.beginPath(); b.moveTo(1.05, -.02); b.bezierCurveTo(.66, -.16, .24, -.50, -.30, -.42); b.bezierCurveTo(-.66, -.36, -.82, -.16, -.86, .03); b.bezierCurveTo(-.80, .22, -.60, .38, -.28, .38); b.bezierCurveTo(.26, .40, .66, .12, 1.05, -.02); b.fill(); b.strokeStyle = "rgba(226,232,160,.5)"; b.lineCap = "round"; b.lineWidth = .035; b.beginPath(); b.moveTo(-1.15, .09); b.quadraticCurveTo(-.6, .0, .98, -.01); b.stroke(); b.strokeStyle = "rgba(226,232,160,.28)"; b.lineWidth = .022; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const u = -.62 + k * .28; b.beginPath(); b.moveTo(u, 0); b.quadraticCurveTo(u + .12, s * .16, u + .30, s * (.31 - k * .055)); b.stroke(); }
    b.restore();
  }
}
const card = new OffscreenCanvas(1080, 480), type = card.getContext("2d");

// ---------------------------------------------------------------- the graphics card

const canvas = document.querySelector("#film"), gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true }); if (!gl.getExtension("EXT_color_buffer_float")) throw new Error("needs float pictures"); gl.getExtension("OES_texture_float_linear");
const sh = (kind, code) => { const s = gl.createShader(kind); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
function program(fs, vs = `#version 300 es\nin vec2 p; out vec2 at; uniform float flip; void main() { at = p * .5 + .5; gl_Position = vec4(p.x, p.y * flip, 0, 1); }`, head = SHARED) {
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, head + fs)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u };
}
const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
function texture(w, h, inside, format, kind, data, mips) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (data instanceof OffscreenCanvas) gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, kind, data); else gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, kind, data); if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; }
const art = (c, mips = true) => texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c, mips), target = (w, h) => { const t = texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
function use(prog, to, set) {
  gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : 1080, to ? to.h : 1920); let unit = 0; if (prog.u.flip) gl.uniform1f(prog.u.flip[0], to ? 1 : -1);
  for (const k in prog.u) { if (k === "flip") continue; const [where, kind] = prog.u[k], v = set[k]; if (v === undefined) throw new Error("missing " + k); if (kind === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(where, unit++); } else if (kind === gl.FLOAT) gl.uniform1f(where, v); else gl[`uniform${v.length}fv`](where, v); }
}
// Every full picture is drawn in strips, with a pause after each, so that the card is never held for long.
function paint(prog, to, set, strips = 1) { use(prog, to, set); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const h = to ? to.h : 1920, w = to ? to.w : 1080; if (strips > 1) gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < strips; i++) { if (strips > 1) gl.scissor(0, Math.floor(h * i / strips), w, Math.ceil(h / strips) + 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (strips > 1) gl.finish(); } gl.disable(gl.SCISSOR_TEST); }

// ---------------------------------------------------------------- outside

const OUTSIDE = program(`
    uniform sampler2D row, rowInfo, wood, props, folk; uniform vec3 skyT, skyL, amb, sun, fogC, leafC, sea; uniform float streak, fogD, lamp, lit, wet, snow, leaf, time, bus, sail, man, face, pour, cloud;
    vec3 sky(vec2 p) { float h = clamp((640. - p.y) / 600., 0., 1.); vec3 c = mix(skyL, skyT, pow(h, .75)); vec2 q = vec2(p.x * .0016 + time * .006, p.y * .0052); float w = fbm(q * 2. + fbm(q * 3.) * 1.4); return mix(c, mix(skyL * 1.25, skyT * .8, w), cloud * smoothstep(.35, .7, w)); }
    vec3 mist(vec3 c, float z) { return mix(fogC, c, exp(-z * fogD)); }
    // The far side, in metres on the plane of the houses. q is where the sky would be seen.
    vec3 far(vec2 m, vec2 q) {
      vec3 s = mist(sky(q), 90.); vec2 u = vec2((m.x + ${HX}.) / ${HW}., (${HUP}. - m.y) / ${(HUP + HLOW).toFixed(1)}); if (u.y < 0.) return s;
      vec4 h = texture(row, u), i = texture(rowInfo, u); vec3 a = lin(h.rgb); a = mix(vec3(luma(a)), a, .62); float up = clamp(m.y / 11., 0., 1.);
      vec3 l = amb * (.62 + .5 * up) + sun * (.9 + .25 * fbm(m * .5)) ; vec3 c = a * l;
      float eave = texture(row, u - vec2(.0045, .016)).a, hole = texture(rowInfo, u - vec2(.0030, .0075)).r; c -= a * sun * (.55 * (1. - eave) + .5 * i.r * (1. - hole)); c = mix(c, amb * .92 + sun * .5, clamp(i.b * snow * 1.4, 0., 1.)); c += i.r * (sky(vec2(q.x, 200. + m.y * 20.)) * .28 * (1. - i.g * lit * .7) + vec3(1., .44, .115) * i.g * lit * 3.4);
      c += vec3(1., .5, .18) * lit * .10 * exp(-abs(m.y - 1.6) * .7) * (1. - i.r);
      c = mist(c, 62.); return mix(s, mix(mist(mix(s, c, .5), 60.), c, smoothstep(.55, .95, h.a)), smoothstep(.02, .45, h.a));
    }
    vec4 thing(vec2 u, vec2 lo, vec2 hi) { if (u.x < lo.x || u.y < lo.y || u.x > hi.x || u.y > hi.y) return vec4(0); vec4 c = texture(props, u / vec2(1024, 768)); return vec4(lin(c.rgb) * c.a, c.a); }
    vec3 shine(vec4 c, float on, vec3 l) { vec3 q = c.rgb / max(c.a, .01); float w = smoothstep(.72, .95, q.r) * smoothstep(.62, .5, q.b) * smoothstep(.5, .7, q.g); return mix(c.rgb, c.a * vec3(.34, .37, .38), w * (1. - min(on, 1.))) * l + c.a * w * vec3(1., .47, .13) * on * 3.6; }
    vec4 bus_(vec2 p) { return thing((p - vec2(bus, 1007)) / 1.09 + vec2(140, 178), vec2(141, 42), vec2(664, 178)); }
    vec4 sail_(vec2 p) { return thing((p - vec2(sail, 1168)) / 1.95 + vec2(700, 408), vec2(700, 10), vec2(1010, 408)); }
    void main() {
      vec2 p = vec2(at.x * 1080., 60. + at.y * 1440.), d = vec2(p.x - 540., p.y - HOR) / F; vec3 c; float edge = 1176.5;
      vec3 lightNear = amb + sun * .8;
      if (p.y < HOR + 8.2 / 62. * F) c = far(vec2(d.x * 62., EYE - d.y * 62.), p);
      else {
        // Water: it gives back what stands above it, broken by small waves.
        float z = 8.2 / d.y, X = d.x * z; vec2 w = vec2(X * .8, z * .42); float t = time * .8, calm = 1. + wet * .5;
        vec2 g = vec2(noise(w * 1.6 + vec2(t * .5, t)) - .5, noise(w * 1.3 + vec2(9. - t * .3, t * 1.1)) - .5) + .6 * vec2(noise(w * 4.3 + vec2(-t, t * 1.7)) - .5, noise(w * 4.7 + vec2(3. + t, t * 1.3)) - .5) + .35 * vec2(noise(w * 11. + t * 2.) - .5, noise(w * 12. - t * 2.4) - .5); g *= vec2(.030, .15) * calm;
        float rise = max(d.y + g.y * .55, .004) * (62. - z); vec3 r = vec3(0); for (int i = 0; i < 6; i++) { float k = (float(i) + hash(p + float(i))) / 6.; vec2 m = vec2((d.x + g.x * .5 + (k - .5) * .010) * 62., -1.2 + rise * (.72 + .75 * k)); r += min(far(m, vec2(540. + m.x / 62. * F, HOR - (m.y - EYE) / 62. * F - 30.)), 2.5); } r /= 6.;
        float fres = mix(.34, .82, smoothstep(.34, .13, d.y + g.y * .4)); c = r * fres * sea + (skyL * .05 + amb * vec3(.012, .035, .036)) ; c = mist(c, z);
        vec2 b = p + g * vec2(260, 200); b.y = 2014. - b.y; vec4 e = bus_(b); c = mix(c, vec3(0), e.a * .5) + shine(e, lit, lightNear) * .5; b = p + g * vec2(260, 200); b.y = 2336. - b.y; e = sail_(b); c = c * (1. - e.a * .7) + e.rgb * lightNear * .6;
      }
      vec4 e = bus_(p); e.rgb = shine(e, lit, lightNear); c = mix(c, mist(e.rgb / max(e.a, .01), 42.), e.a); e = sail_(p); c = mix(c, mist(e.rgb / max(e.a, .01) * lightNear, 38.), e.a);
      if (p.y > edge) {
        float z = EYE / d.y, X = d.x * z; vec2 s = vec2(X * 5.2, z * 8.4); s.x += .5 * mod(floor(s.y), 2.); vec2 f = abs(fract(s) - .5); float joint = .5 * smoothstep(.36, .48, max(f.x, f.y * .96)), id = hash(floor(s)), old = fbm(vec2(X, z) * .55);
        vec3 a = mix(vec3(.21, .20, .19), vec3(.30, .28, .25), id) * (.75 + .6 * old) * (1. - .4 * joint); if (z > 25.4) a = vec3(.42, .40, .37) * (.85 + .3 * hash(vec2(floor(X * .8), 1.)) ) * (1. - .5 * smoothstep(.03, .0, abs(fract(X * .8) - .5) * 0. + min(fract(X * .8), 1. - fract(X * .8)))); 
        float pud = smoothstep(.50, .60, fbm(vec2(X * .5, z * .8) + 4.)) * wet; a *= 1. - .5 * wet; vec3 l = amb + sun * (1. - .75 * leaf * smoothstep(.40, .56, fbm(vec2(X * 1.3, z * 1.6) + 20.)) * smoothstep(6., 2., abs(X - 3.8))); 
        float track = smoothstep(.5, .62, noise(vec2(X * 1.7, z * 3.4) + 8.)) * smoothstep(1.4, .5, abs(z - 21.6 + .6 * sin(X * .5))); a = mix(a, vec3(.86, .88, .92) * (.92 + .12 * old), snow * (1. - .45 * track)); if (z > 25.92) a *= .7;
        vec2 L = vec2((300. - 540.) / F * 24., 24.); float dl = length(vec2(X, z) - L); c = a * l + a * vec3(1., .52, .18) * lamp * 2.6 / (1. + dl * dl * .32);
        c = mix(c, sky(vec2(p.x, 300.)) * .9, (.10 * wet + .45 * pud) * (1. - snow)); float glow_ = exp(-pow((p.x - 300. + 26. * (noise(vec2(p.y * .12, time * 1.5)) - .5)) / 13., 2.)) * smoothstep(edge, 1300., p.y); c += vec3(1., .55, .2) * lamp * wet * streak * glow_ * (.5 + 1.4 * noise(vec2(p.x * .1, p.y * .3)));
        float ds = length((p - vec2(man + 4., 1306)) / vec2(46, 8)); if (face > -.5) c *= 1. - .5 * smoothstep(1.4, .3, ds); c = mist(c, z);
      }
      { vec4 e = thing((p - vec2(300, 1230)) / .83 + vec2(64, 505), vec2(36, 2), vec2(92, 505)); c = mix(c, mist(shine(e, lamp * 2.4, lightNear * .7) / max(e.a, .01), 24.), e.a); float dl = length(p - vec2(300, 852)); c += vec3(1., .5, .17) * lamp * (.10 * exp(-dl / 60.) + .035 * exp(-dl / 190.)); }
      { vec2 u = (p - vec2(905, 1246)) / 1.02 + vec2(450, 1100); u.x += sin(time * .9 + u.y * .006) * (1100. - u.y) * .006; if (u.x > 0. && u.x < 900. && u.y > 0. && u.y < 1100.) { vec4 w = texture(wood, u / vec2(900, 1100)), up = texture(wood, (u - vec2(0, 5)) / vec2(900, 1100)); float on = step(.06, w.g) * smoothstep(leaf + .01, leaf - .01, w.g) * smoothstep(.1, .3, w.g + .3 * leaf);
          vec3 k = mix(c, mist(vec3(.055, .047, .042) * lightNear * 1.1, 23.), smoothstep(.2, .6, w.r)); k = mix(k, mist(amb * .95 + sun * .5, 23.), snow * smoothstep(.3, .6, w.r) * smoothstep(.7, .3, up.r));
          vec3 lf = leafC * (.22 + 1.7 * w.b * w.b) * mix(vec3(1), vec3(1.25, 1.05, .6), w.b); k = mix(k, mist(lf * (amb * .9 + sun * (.35 + .9 * w.b)) + leafC * vec3(1., .5, .15) * lamp * .5 * exp(-length(p - vec2(300, 852)) / 420.), 23.), on); c = k; } }
      if (face > -.5) { vec2 u = (p - vec2(man, 1306)) + vec2(150, 298); if (u.x > 0. && u.y > 0. && u.x < 300. && u.y < 320.) { vec4 h = texture(folk, u / vec2(300, 320)); float dl = length(p - vec2(300, 1000)); vec3 k = lin(h.rgb) * (lightNear * 1.15 + vec3(1., .74, .40) * lamp * .75 * exp(-dl / 330.) + .012); c = mix(c, mist(k, 21.5), h.a); } }
      // Rain in the air, thin and slanted.
      if (pour > 0.) { float r = 0.; for (int i = 0; i < 3; i++) { float k = float(i), s = 26. - 7. * k; vec2 q = vec2((p.x + p.y * .07) / s + k * 31., p.y / (330. - 60. * k) + time * (5.5 + k)); float id = hash(vec2(floor(q.x), k)); q.y += id * 9.; float on = step(.72, hash(vec2(floor(q.x), floor(q.y)))); r += on * smoothstep(.5, .1, abs(fract(q.x) - .5) * s / 2.) * smoothstep(0., .3, fract(q.y)) * smoothstep(.75, .4, fract(q.y)); } c += r * pour * (skyL * .5 + amb * .3 + vec3(1., .55, .2) * lamp * .5 * exp(-length(p - vec2(300, 852)) / 90.)); }
      o = vec4(min(max(c, 0.), 40.), 1);
    }`);
// A lens: light spread over a disc. The same for the slight softness of the street and for the steam.
const LENS = program(`uniform sampler2D img; uniform vec2 size; uniform float reach, turns, halo; void main() { vec4 s = vec4(0); for (float i = .5; i < 120.; i++) { if (i > turns) break; float a = i * 2.39996323, r = sqrt(i / turns) * reach; s += vec4(texture(img, at + vec2(cos(a), sin(a)) * r / size).rgb, 1); } vec3 c = s.rgb / s.a; if (halo > 0.) { s = vec4(0); for (float i = .5; i < 170.; i++) { float a = i * 2.39996323 + 1., r = sqrt(i / 170.) * reach * 3.6; s += vec4(texture(img, at + vec2(cos(a), sin(a)) * r / size).rgb, 1); } c = mix(c, s.rgb / s.a, halo); } o = vec4(c, 1); }`);
const DROPS = program(`in vec4 v; flat in vec3 k; void main() { float d = dot(v.xy, v.xy); vec2 q = v.xy; q.y = v.y - clamp(v.y, -v.z, v.z); d = dot(q, q); if (d > 1.) discard; float f = (1. - d) * (1. - d) * k.y; o = k.z < .5 ? vec4(f, 0, 0, 0) : k.z < 1.5 ? vec4(0, f, 0, 0) : vec4(0, 0, smoothstep(1., .55, sqrt(d)) * k.y, 0); }`,
  `#version 300 es\nin vec2 p; in vec4 line; in vec3 kind; out vec4 v; flat out vec3 k; void main() { vec2 a = line.xy, b = line.zw, m = (a + b) * .5, d = b - a; float l = length(d); vec2 y = l > .001 ? d / l : vec2(0, 1), x = vec2(y.y, -y.x); float h = l * .5 / kind.x; v = vec4(p.x, p.y * (1. + h), h, 0); k = kind; vec2 q = m + (x * v.x + y * v.y) * kind.x; q = vec2(q.x / 1080., (q.y - 60.) / 1440.); gl_Position = vec4(q * 2. - 1., 0, 1); }`, "#version 300 es\nprecision highp float; out vec4 o;\n");
DROPS.a = [gl.getAttribLocation(DROPS.p, "line"), gl.getAttribLocation(DROPS.p, "kind")]; const pool = gl.createBuffer();
function spots(prog, to, data, count) {
  use(prog, to, {}); if (!count) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, pool); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 7), gl.DYNAMIC_DRAW); prog.a.forEach((a, i) => { gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, i ? 3 : 4, gl.FLOAT, false, 28, i * 16); gl.vertexAttribDivisor(a, 1); }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count); prog.a.forEach((a) => { gl.vertexAttribDivisor(a, 0); gl.disableVertexAttribArray(a); }); gl.disable(gl.BLEND);
}

// The open window is seen as from a dim room: the eye stays with the phone, and each glint out there becomes a disc as wide as the blur.
// Towards the corners the discs lose a side, as the barrel of a lens cuts them.
const DISCS = program(`in vec2 v; flat in vec4 k; flat in vec2 cut; void main() { float d = max(length(v), length(v - cut)); o = vec4(k.rgb * k.a * smoothstep(1., .93, d) * (.78 + .34 * smoothstep(.55, .95, d)), 0); }`,
  `#version 300 es\nin vec2 p; in vec4 line; in vec3 kind; out vec2 v; flat out vec4 k; flat out vec2 cut; void main() { v = p; k = vec4(kind, line.w); cut = (vec2(540, 780) - line.xy) / 1500.; vec2 q = line.xy + p * line.z; gl_Position = vec4(vec2(q.x / 1080., (q.y - 60.) / 1440.) * 2. - 1., 0, 1); }`, "#version 300 es\nprecision highp float; out vec4 o;\n");
DISCS.a = [gl.getAttribLocation(DISCS.p, "line"), gl.getAttribLocation(DISCS.p, "kind")];
const GLINTS = (() => { const any = dice(909), out = []; for (let i = 0; i < 190; i++) { const y = 872 + 300 * any() ** 1.2; out.push({ x: 560 + (any() + any() + any() - 1.5) * (330 + (y - 872) * 1.1), y, w: 2.2 + 4.5 * any(), p: any() * 6.3, k: .5 + 1.3 * any() ** 3, c: [1, .90, .70], on: 7, water: 1 }); }
  for (let i = 0; i < 70; i++) { const a = any() * 6.3, l = Math.sqrt(any()); out.push({ x: 905 + Math.cos(a) * l * 400, y: 540 + Math.sin(a) * l * 370, w: .6 + 1.6 * any(), p: any() * 6.3, k: .12 + .34 * any() ** 2, c: i % 3 ? [.80, 1, .42] : [1, 1, .86], on: 2 }); } return out; })();
function glints(t, sail, man) {
  const all = new Float32Array(GLINTS.length * 7); let n = 0;
  for (const g of GLINTS) { let k = g.k * Math.max(0, Math.sin(t * g.w + g.p)) ** g.on; if (g.water) k *= 1 - soft(ramp(g.x, sail - 10, sail + 60)) * soft(ramp(g.x, sail + 580, sail + 500)); if (Math.abs(g.x - man) < 60 && g.y > 990) k *= .2; if (k > .01) all.set([g.x + 3 * Math.sin(t * 2 + g.p), g.y, 35, k * 1.5, ...g.c], n++ * 7); }
  spots(DISCS, view, all, n);
}

// ---------------------------------------------------------------- the pane, the sash and the blind

const PANE = program(`
    uniform sampler2D view, mild, drops, ink, old, needles; uniform vec3 win, room, warm; uniform float steam, inkT, inkOn, how, refog, ghost, cold, melt, frostOn, open, blind, sunny, time, seed, vapour; uniform sampler2D wood;
    vec3 street(vec2 P) { return texture(view, out_(P)).rgb; }  vec3 milk(vec2 P) { return texture(mild, out_(P)).rgb; }
    vec4 word(vec2 P) { return texture(ink, out_(P)); }
    // A drop is a small lens: it shows the street upside down, and is dark at its rim.
    vec3 lens(vec3 under, float f, vec2 grad, vec2 P, float k, float body) { float in_ = smoothstep(.17, .30, f); if (in_ <= 0.) return under; float n = clamp(sqrt((1. - sqrt(clamp(f, 0., 1.))) * 2.), 0., 1.); vec2 dir = length(grad) > 1e-5 ? -normalize(grad) : vec2(0); vec3 c = mix(milk(P - dir * n * n * vec2(170, 330) * k), street(P - dir * n * n * vec2(110, 210) * k), .55); c *= 1.12 - .85 * pow(n, 5.); c *= mix(1., .42 + 1.15 * smoothstep(-.75, .75, dir.y * n + (dir.x * n) * .18), .85 * body); c += (win * .5 + warm * .25) * smoothstep(.45, .1, length(dir * n - vec2(-.38, -.5))) * .8 * body; return mix(under, c, in_); }
    float ridge(vec2 q) { float a = 1. - abs(noise(q) * 2. - 1.), b = 1. - abs(noise(q * 1.7 + 13.) * 2. - 1.); return pow(a, 7.) + .7 * pow(b, 8.); }
    vec3 painted(vec2 P, vec2 n, float out_side) { float brush = noise(vec2(P.x * .02, P.y * .9) * (abs(n.x) > .5 ? vec2(45., .02) : vec2(1))), tone = .9 + .10 * fbm(P * .012) + .05 * (brush - .5) + .04 * (noise(P * .5) - .5); vec3 a = vec3(.74, .735, .70) * tone; return a * (win * out_side + room); }
    vec3 sash(vec2 P) {      // the wooden frame round the pane, seen from the room
      vec2 lo = PANE.xy - P, hi = P - PANE.zw, m = max(lo, hi); float e = max(m.x, m.y); bool side = m.x > m.y; vec2 n = side ? vec2(lo.x > hi.x ? 1. : -1., 0) : vec2(0, lo.y > hi.y ? 1. : -1.);
      float bevel = smoothstep(17., 13., e), into = side ? .30 : n.y > 0. ? .05 : .75; vec3 c = painted(P, side ? vec2(1, 0) : vec2(0, 1), mix(.035, into, bevel)); c *= 1. - .55 * smoothstep(2.5, 0., abs(e - 16.)); c *= 1. - .7 * smoothstep(5., 0., e) * (.4 + .6 * noise(P * .12));
      float gap = side ? 72. : n.y > 0. ? 40. : 400.; c *= 1. - .85 * smoothstep(3.2, 1.2, abs(e - gap)); if (e > gap) c *= .82; c *= 1. - .25 * smoothstep(12., 0., abs(e - gap)) * step(gap, e);
      float chip = smoothstep(.80, .84, noise(P * .021 + 5.) * .75 + noise(P * .3) * .25) * smoothstep(8., 0., abs(e - 17.)); c = mix(c, vec3(.16, .13, .10) * (win * .1 + room), chip);
      // The handle.
      vec2 q = P - vec2(40, 742); float s = length(vec2(q.x, q.y - clamp(q.y, 0., 118.))) - 11., r = length(vec2(q.x, q.y + 2.) / vec2(1., 1.35)) - 21.; float sh_ = min(length(vec2(q.x - 5., q.y - 8. - clamp(q.y - 8., 0., 118.))) - 11., 60.); c *= 1. - .45 * smoothstep(9., -5., sh_); for (int i = 0; i < 2; i++) { float k = i == 0 ? r : s; if (k < 1.) { float u = q.x / (i == 0 ? 21. : 11.), hi_ = exp(-pow((u - .62) / .16, 2.)) * 1.3 + .25 * exp(-pow((u + .3) / .35, 2.)); vec3 b = vec3(.30, .31, .31) * (win * (.10 + .8 * hi_) + room * (.9 + 1.4 * hi_ * .3)); b *= 1. - .5 * smoothstep(-3., 0., k); c = mix(c, b, smoothstep(1., 0., k)); } }
      return c;
    }
    void main() {
      vec2 P = at * vec2(1080, 1920), px = P; vec3 c;
      if (open > .5) {
        // Open: no glass, no sash; only the casing, and the sash seen from its edge on the left.
        vec4 hole = vec4(46, 52, 1034, 1506); vec2 m = max(hole.xy - P, P - hole.zw); float e = max(m.x, m.y); c = street(P); c = max(mix(vec3(luma(c)), c, 1.12), c * .5) * 1.6;
        float k = (P.x - 46.) / (112. + 7. * sin(time * 1.3) + 4. * sin(time * 2.9)), big = 1. / (1. + k * .22), top = 560. - 500. * big, bot = 560. + 930. * big; if (k > 0. && k < 1. && P.y > top && P.y < bot) { vec3 w = painted(P, vec2(1, 0), .55) * vec3(1.5, 1.22, .92); vec3 g = mix(street(vec2(P.x + 260., P.y)), milk(vec2(700., P.y)), .5) * 1.1 + win * .05; float in_ = smoothstep(.20, .23, k) * smoothstep(.84, .81, k) * smoothstep(top + 74. * big, top + 78. * big, P.y) * smoothstep(bot - 74. * big, bot - 78. * big, P.y); c = mix(w * (1. - .35 * smoothstep(.12, .0, abs(k - .2))), g, in_); }
        if (e > 0.) { bool side = m.x > m.y; float into = side ? (P.x < 540. ? .5 : .75) : P.y < 500. ? .10 : 1.; c = painted(P, side ? vec2(1, 0) : vec2(0, 1), mix(.05, into, smoothstep(26., 22., e))); c *= mix(vec3(1), vec3(1.9, 1.45, .95), side && P.x < 540. ? 1. : .35); c *= 1. - .5 * smoothstep(3., 0., abs(e - 24.)); }
      } else if (P.x < PANE.x || P.y < PANE.y || P.x > PANE.z || P.y > PANE.w) c = sash(P);
      else {
        vec2 u = out_(P), E = vec2(1. / 1080., 1. / 1440.); vec4 w = texture(drops, u), wx = texture(drops, u + vec2(E.x, 0)) - texture(drops, u - vec2(E.x, 0)), wy = texture(drops, u + vec2(0, E.y)) - texture(drops, u - vec2(0, E.y));
        vec4 k = word(P); float grit = noise(P * .9) * .5 + hash(floor(P)) * .5, broad = fbm(P * vec2(.0042, .0030) + 3.), wide = smoothstep(1.2, -1.2, k.x + (noise(P * .13) - .5) * 3.4);
        c = street(P); float smear = fbm(vec2(P.x * .004 + P.y * .002, P.y * .03)); c = mix(c, milk(P), .05 + .08 * smear); c += (win * .008 + warm * .006) * (.4 + 1.2 * smear);
        c = lens(c, w.r, vec2(wx.r, wy.r), P, 1., .45);
        if (how < .5) c *= 1. - .62 * inkOn * smoothstep(3., -2., k.x) * smoothstep(0., .03, inkT - k.y) * (1. - clamp(refog, 0., 1.));      // it is darker behind the letters than it would be, for the eye's sake
        // Steam: it holds the light of the street and of the room. A finger takes it away, runs take it away, breath and time bring it back.
        float edge_ = min(min(P.x - PANE.x, PANE.z - P.x), min(P.y - PANE.y, PANE.w - P.y)); float s = steam * (.955 + .16 * (broad - .5) + .10 * smoothstep(200., 0., PANE.w - P.y)); s = clamp(s * (1. + .10 * (grit - .5)), 0., 1.); s = mix(s, smoothstep(.0, .5, s - .55 + .5 * broad), 4. * steam * (1. - steam) * .6);
        float written = how < .5 ? inkOn * wide * smoothstep(0., .025, inkT - k.y) : 0., back = refog * (.75 + .5 * noise(P * .02)); float film = .015 + .10 * smoothstep(.35, .9, noise(vec2(k.z * 7., k.w * .012))) * abs(k.z); float took = written * (1. - film) * (1. - clamp(back, 0., 1.));
        vec4 g0 = texture(old, u); float gw = ghost * smoothstep(3., -4., g0.x + (noise(P * .11) - .5) * 9.) * (.55 + .5 * noise(P * .03 + 40.));
        s *= 1. - took; s *= 1. - .62 * gw; s *= 1. - clamp(w.b, 0., 1.) * .94;
        vec3 m = milk(P); float under = texture(drops, u, 0.).r; vec3 fogged = m * (.80 + .10 * broad) + (warm * .85 + win * .10) * (.80 + .45 * broad); fogged *= 1. + .13 * (grit - .5) + .05 * (noise(P * .33) - .5); fogged *= 1. - .10 * smoothstep(.1, .3, under);
        // The water a finger pushes aside stands along the edge of the stroke.
        float rim = how < .5 ? inkOn * smoothstep(0., .03, inkT - k.y) * smoothstep(5.5, 1.5, abs(k.x - 1.5 + (noise(P * .13) - .5) * 5.)) * smoothstep(.48, .75, noise(P * .10 + 7.) * .6 + .4 * noise(P * .031)) * (1. - clamp(refog, 0., 1.)) * steam : 0.;
        c = mix(c, fogged, s); c = mix(c, street(P + vec2(30, -90)) * .55 + warm * .10, rim * .40);
        // Frost.
        if (frostOn > 0.) { vec4 n = texture(needles, u); float now = cold * 250. / 255., h = n.r * smoothstep(now + .004, now - .012, n.g); float hx = texture(needles, u + vec2(E.x * 1.5, 0)).r - texture(needles, u - vec2(E.x * 1.5, 0)).r, hy = texture(needles, u + vec2(0, E.y * 1.5)).r - texture(needles, u - vec2(0, E.y * 1.5)).r;
          float in_word = inkOn * smoothstep(3., -7., k.x) * smoothstep(0., .5, inkT - k.y), film_ = smoothstep(4., -14., k.x + (noise(P * .11) - .5) * 26. + (noise(P * .4) - .5) * 14.) * inkOn * smoothstep(.25, 1.0, inkT - k.y) * (.30 + .5 * noise(P * .28) * noise(P * .06 + 2.)), left = 1. - clamp((melt * 1.7 - noise(P * .03) * .7) * 1.6, 0., 1.);
          float isW = step(k.x, 60.) * smoothstep(75., 30., k.x), a = clamp(max(smoothstep(.03, .5, h) * mix(.72, .96, isW), film_), 0., 1.) * left * mix(1., inkOn, isW); vec3 lit_ = m * .55 + win * mix(.55, 1.45, isW) * (.8 + .5 * h) + warm * .3; float side = dot(vec2(hx, hy), normalize(vec2(.55, -.8))); lit_ *= 1. + clamp(side * 1.8, -.28, 1.2) * smoothstep(.0, .2, h + .1); lit_ += win * vec3(1.25, .8, .62) * max(side, 0.) * mix(1.6, 2.6, isW); float spark = step(.9965, hash(floor(P / 2.) + 3.)) * h; lit_ += win * spark * 5.; c = mix(c, lit_, a); }
        float haze = how > 1.5 && how < 2.5 ? inkOn * smoothstep(14., -8., k.x) * smoothstep(0., .6, inkT - k.y) * .85 : 0.; c = mix(c, c * .12 + vec3(.006, .010, .013), haze);
        c = lens(c, w.g, vec2(wx.g, wy.g), P, 1., 1.);
        c *= 1. - .35 * smoothstep(26., 0., edge_);
        // Steam that rises from the bowl.
        if (vapour > 0.) { vec2 q = vec2((P.x - 425.) / 210., (1545. - P.y) / 900.); float up = q.y; q.x /= .55 + 1.1 * up; vec2 f = vec2(q.x * 1.3 + .5 * fbm(vec2(q.x, up * 2. - time * .45)), up * 2.3 - time * .55); float a = smoothstep(.36, .72, fbm(f + fbm(f * 1.8 + 5.) * .9)) * smoothstep(1., .15, abs(q.x)) * smoothstep(1., .25, up); c = mix(c, win * .95 + warm, a * .50 * vapour); }
      }
      // The blind, and its roll at the top.
      if (P.x > 46. && P.x < 1034.) {
        float ly = blind + open * ((P.x - 540.) * (.016 * sin(time * 1.9) + .010 * sin(time * 3.1 + 1.)) + 10. * sin(time * 2.4 + 1.) + 5. * sin(time * 4.3)); vec3 before = c; if (P.y < ly + .5 && P.y > 30.) {
          vec2 q = P + vec2(0, 1500. - ly); float thread = noise(vec2(q.x * .55, q.y * .06)) * .5 + noise(vec2(q.x * .05, q.y * .55 + 40.)) * .5, slub = smoothstep(.70, .9, noise(vec2(q.x * .035, q.y * .42))) + smoothstep(.72, .9, noise(vec2(q.x * .42, q.y * .03) + 9.));
          vec3 cloth = vec3(.90, .86, .79) * (.80 + .34 * (thread - .5) + .08 * sin(q.x * 1.9) * sin(q.y * 1.9) - .10 * slub);
          // Sun through leaves: the spots are round, because the sun is.
          vec2 sway = vec2(sin(time * .8), cos(time * .63)) * 7.; float lv = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + .5) / 12.) * 11.; vec2 u = (vec2(P.x * .95 - 330., P.y * .80 + 90.) + sway + vec2(cos(a), sin(a)) * r) / vec2(900, 1100); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) lv += smoothstep(.05, .1, texture(wood, u).g + texture(wood, u).r); } lv /= 12.;
          float bars = smoothstep(-6., 10., P.x - 100.) * smoothstep(-6., 10., 982. - P.x) * smoothstep(-6., 10., P.y - 120.), shade = (1. - .74 * lv) * mix(.34, 1., bars); vec3 sunC = vec3(1.0, .84, .62) * 1.22;
          // What wet letters on the glass do to it: they gather the light in lines and take it from beside them.
          vec3 net = vec3(0); float dark = 0.; if (how > 2.5) { vec2 wob = vec2(noise(P * .012 + time * .5) - .5, noise(P * .012 + 30. - time * .45) - .5) * 9.; for (int i = 0; i < 3; i++) { vec4 k = word(P + wob + vec2(1.2, -2.6) * (float(i) - 1.)); float x = k.z, in_ = smoothstep(2.5, -2.5, k.x); vec2 f = vec2(k.w * .020, x * 1.1) + wob * .05; float n = ridge(f + vec2(time * .25, 0)) + .6 * ridge(f * 1.9 - vec2(time * .3, 3.)); net[i] = in_ * (.20 + .55 * exp(-x * x * 5.) + 1.7 * exp(-pow((abs(x) - .84) / .11, 2.)) + 1.25 * n); if (i == 1) dark = (1. - in_) * exp(-max(k.x, 0.) / 15.); } net *= inkOn; dark *= inkOn; }
          vec3 l = win * .12 + sunny * sunC * (shade * (1. - .74 * dark) * .20 + net * mix(1., shade, .25) * 1.05); l *= 1. + open * vec3(1.5, 1.3, 1.) * (.9 + .22 * sin(P.x * .013 + time * 2.6 + sin(P.y * .02)) + .10 * sin(P.x * .031 - time * 3.4)); c = cloth * l * mix(1., .9, fbm(P * .004)); c += cloth * room * .6;
          c *= 1. - .35 * smoothstep(60., 0., P.y - 40.); c *= 1. - .30 * smoothstep(14., 0., min(P.x - 46., 1034. - P.x)); float b = ly - P.y; if (b < 34.) { c = vec3(.80, .77, .70) * (win * (.10 + .35 * smoothstep(34., 24., b) * smoothstep(20., 30., b)) + room * 1.1 + sunny * .04); c *= 1. - .4 * smoothstep(3., 0., abs(b - 33.)); }
          c = mix(before, c, clamp(ly - P.y + .5, 0., 1.));
        } else if (P.y >= ly && P.y < ly + 26. && ly > 60.) c *= 1. - .35 * smoothstep(26., 0., P.y - ly);
        if (P.y < 50.) { float u = (P.y - 12.) / 38.; vec3 r = vec3(.88, .83, .72) * (.85 + .1 * noise(P * vec2(.05, .8))); c = r * (win * .20 * smoothstep(.5, 1., u) + room * (1.15 - .7 * abs(u - .35))); if (P.y < 6.) c *= .4; }
      }
      // Its cord. It hangs still all year, and moves on the one day when the window is open.
      { vec2 q = P - vec2(1014, 50); float L = 610., s = clamp(q.y / L, 0., 1.), w = open * (-.085 + .075 * sin(time * 2.1) + .03 * sin(time * 3.7 + 2.)); float x = w * L * pow(s, 1.35), d = abs(q.x - x) - 1.7; vec3 l = win * .16 + room * 1.2; if (q.y > 0. && q.y < L) { c *= 1. - .22 * smoothstep(6., 0., abs(q.x - x - 7.)) * (1. - open); c = mix(c, vec3(.62, .58, .50) * l * (.8 + .3 * sin((q.y + q.x * 3.) * 1.1)), smoothstep(.8, -.4, d)); }
        vec2 e = q - vec2(w * L, L + 16.); float k = length(e / vec2(9.5, 17.)); c = mix(c, vec3(.60, .36, .15) * (l * (.75 + .9 * exp(-pow((e.x / 9.5 + .35) / .3, 2.))) + win * .35 * smoothstep(.6, 1., k) * open), smoothstep(1.06, .94, k)); }
      if (P.y >= 50. && P.y < 72. && blind < 60.) c *= 1. - .5 * smoothstep(72., 50., P.y);
      o = vec4(c, 1);
    }`);

// ---------------------------------------------------------------- the sill: marched through, in centimetres, by the same eye

const SILL = program(`
    uniform sampler2D mild, screen; uniform vec3 win, room, warm; uniform float thing, beam, blindOn, time, seed, glow; uniform vec3 blindC;
    const vec3 E = vec3(0, 33.9, 0); const float PI = 3.14159265;
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
    float rod(vec3 p, vec3 a, vec3 b, float r) { vec3 u = p - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0., 1.)) - r; }
    float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
    const float LEAN = .42; const vec3 STAND = vec3(10.6, .15, 72.6);
    vec3 toPhone(vec3 p) { p -= STAND; p.xz = rot(.10) * p.xz; p.yz = rot(LEAN) * p.yz; return p - vec3(0, 8., 0); }
    float phone(vec3 p) { p = toPhone(p); vec2 q = abs(p.xy) - vec2(3.9, 8.) + 1.0; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 1.0; vec2 w = vec2(d + .22, abs(p.z) - .40 + .22); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .22; }
    vec3 along(vec3 p) { p -= vec3(-14.6, 1.95, 70.5); p.xz = rot(.19) * p.xz; return p; }      // the umbrella, along x
    vec2 umbrella(vec3 p) { p = along(p); float a = atan(p.z, p.y), r = length(p.yz), s = p.x; float w = a * 6. + s * .42 + .5 * sin(s * .7), fold = 1. - pow(abs(sin(w * .5)), 1.6), R = mix(.62, 1.62, smoothstep(-.4, 9., s)) + .16 * smoothstep(9., 14., s) + (.10 + .42 * fold + .06 * sin(a * 19. + s)) * smoothstep(-.3, 3., s) * (1. - .72 * exp(-pow((s - 9.6) / 1.1, 2.))); float cloth = max(r - R, max(-s, s - 14.1 - .5 * fold)) * .55; vec2 h = vec2(cloth, 2);
      float strap = max(abs(r - 1.74 - .12 * fold) - .14, abs(s - 9.6) - .62) * .7; if (strap < h.x) h = vec2(strap, 3); float shaft = max(r - .42, abs(s - 14.6) - 1.); if (shaft < h.x) h = vec2(shaft, 4); float grip = rod(p, vec3(15.4, 0, 0), vec3(18.6, 0, 0), 1.05 - .05 * cos(a * 10.)); if (grip < h.x) h = vec2(grip, 5); float tip = rod(p, vec3(-.9, 0, 0), vec3(.5, 0, 0), .55); return tip < h.x ? vec2(tip, 4) : h; }
    // One loose loop of knitting on another, and an end that hangs over, with its fringe.
    float loop(vec3 p, vec2 R, float r, float lift) { float an = atan(p.z / R.y, p.x / R.x), k = length(p.xz / R) - .030 * sin(an * 3. + lift * 9.) - .03 * sin(an * 5. + 2.); r *= 1. + .16 * sin(an * 4. + lift * 20.) + .06 * sin(an * 9.); vec2 q = vec2((k - 1.) * min(R.x, R.y) * 1.02, p.y - lift * sin(atan(p.z, p.x) * 2. + 1.)); q.y *= 1.25; float fold = .10 * sin(atan(q.y, q.x) * 3. + an * 2.); return (length(q) - r - fold) * .55; }
    vec2 scarf(vec3 p) { p -= vec3(-4.6, 0, 69.4); float a = atan(p.z / 3.6, p.x / 6.4); float d = loop(p - vec3(0, 1.75, 0), vec2(6.5, 3.7), 1.95 + .12 * sin(a * 3.), .22); vec3 q = p - vec3(.7, 4.35, .5); q.xz = rot(.25) * q.xz; d = smin(d, loop(q, vec2(5.5, 2.9), 1.75 + .15 * sin(a * 2. + 1.), .3), .5);
      vec3 e = p - vec3(-3.8, 0, -5.6); e.xz = rot(-.18) * e.xz; float y = .62 + 3.6 * smoothstep(-2.5, 3.6, e.z); float t = box(vec3(e.x, (e.y - y) * .8, e.z + .4), vec3(2.6, .55, 3.7), .5) * .7; d = smin(d, t, .6);
      vec3 f = e - vec3(0, .32, -4.6); f.x -= clamp(floor(f.x / .5 + .5), -5., 5.) * .5; f.x += .11 * sin(f.z * 2. + floor(e.x / .5 + .5) * 2.4); float g = rod(f, vec3(0, .1, .6), vec3(0, -.10, -2.1 - .3 * sin(floor(e.x / .5 + .5) * 3.)), .17) * .8; return g < d ? vec2(g, 7) : vec2(d, 6); }
    vec2 bowl(vec3 p) { p -= vec3(-3.6, .55, 68.8); float R = 6.5, h = -1.3, w = sqrt(R * R - h * h); vec3 c = p - vec3(0, R, 0); vec2 q = vec2(length(c.xz), c.y); float d = (h * q.x < w * q.y ? length(q - vec2(w, h)) : abs(length(q) - R)) - .24; vec2 k = vec2(length(p.xz) - 2.9, abs(p.y + .1) - .42); d = smin(d, min(max(k.x, k.y), 0.) + length(max(k, 0.)) - .05, .3); vec2 o = vec2(d, 8);
      float soup = max(length(p.xz) - 6.15, abs(p.y - 4.25 - .05 * sin(p.x * 1.3) * sin(p.z * 1.7)) - .06); if (soup < o.x) o = vec2(soup, 9); vec3 s0 = vec3(1.4, 4.1, .6), s1 = vec3(9.2, 8.3, 1.8); float sp = rod(p, s0, s1, .20 + .12 * smoothstep(5., 9.4, p.x)); if (sp < o.x) o = vec2(sp, 4); return o; }
    vec2 hat(vec3 p) { p -= vec3(-4., 0, 69.2); float a = atan(p.z, p.x), r = length(p.xz), y = .75 + .42 * sin(a * 2. + .6) * smoothstep(4., 9., r) - .35 * smoothstep(6., 9.6, r); vec2 q = vec2(r - 9.6, abs(p.y - y) - .14); float d = (min(max(q.x, q.y), 0.) + length(max(q, 0.)) - .10) * .75; float R = 4.95 - .10 * p.y; vec2 k = vec2(r / (1. + .06 * cos(a * 2.)) - R + 1.3, abs(p.y - 3.) - 3.2 + 1.3 - .35 * smoothstep(3., 0., abs(p.x)) * -.8); float cr = min(max(k.x, k.y), 0.) + length(max(k, 0.)) - 1.3; float s = smin(d, cr, 1.1); return vec2(s, cr < d + .3 && p.y > 1.15 && p.y < 2.75 ? 11. : 10.); }
    vec2 map(vec3 p) {
      vec2 h = vec2(box(p - vec3(0, -2.2, 70.), vec3(40, 2.2, 12.), .55), 1); float f = phone(p); if (f < h.x) h = vec2(f, 12);
      if (thing > .5) { float b = length((p - vec3(-3.8, 3., 68.5)) / vec3(14.5, 8., 9.)) ; if (b > 1.25) { float far = (b - 1.) * 7.; if (far < h.x) h = vec2(max(far, .3), 0); } else { vec2 t = thing < 1.5 ? umbrella(p) : thing < 2.5 ? scarf(p) : thing < 3.5 ? bowl(p) : hat(p); if (t.x < h.x) h = t; } }
      return h;
    }
    float shadow(vec3 p, vec3 l, float far, float k) { float r = 1., t = .25; for (int i = 0; i < 22; i++) { float d = map(p + l * t).x; r = min(r, k * d / t); t += clamp(d, .18, 2.); if (r < .01 || t > far || p.y + l.y * t > 16.) break; } r = clamp(r, 0., 1.); return r * r * (3. - 2. * r); }
    float hollow(vec3 p, vec3 n) { float a = 0., k = 1.; for (float i = 1.; i < 5.; i++) { float d = i * .55; a += (d - map(p + n * d).x) * k; k *= .62; } return clamp(1. - .42 * a, .12, 1.); }
    vec3 back(vec3 p, vec3 r) { if (r.z <= .01) return room * .55; vec3 q = p + r * (80. - p.z) / r.z; vec2 s = vec2(540. + q.x / 80. * F, HOR - (q.y - 33.9) / 80. * F); vec2 in_ = smoothstep(PANE.xy - 14., PANE.xy + 14., s) * smoothstep(PANE.zw + 14., PANE.zw - 14., s); return mix(room * .8 + win * .03, mix(texture(mild, out_(s)).rgb * .9 + warm * .6, blindC, blindOn), in_.x * in_.y); }
    void main() {
      vec4 sum = vec4(0); vec2 base = vec2(at.x * 1080., 1080. + at.y * 840.);
      for (int aa = 0; aa < 3; aa++) {
        vec2 P = base + vec2(aa == 1 ? .33 : aa == 2 ? -.33 : 0., aa == 1 ? -.17 : aa == 2 ? .17 : -.35 + .35); vec3 d = normalize(vec3((P.x - 540.) / F, -(P.y - HOR) / F, 1)), p; float t = 50. / d.z, far = 82.2 / d.z; vec2 h; bool hit = false;
        for (int i = 0; i < 110; i++) { p = E + d * t; h = map(p); if (h.x < .004 * t * .06) { hit = true; break; } t += h.x; if (t > far) break; }
        if (!hit || p.z > 80. && h.y < 1.5) { if (P.y > 1532.) sum += vec4(room * .12, 1); continue; }
        const vec2 e = vec2(1, -1) * .012; vec3 n = normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); int id = int(h.y + .5);
        vec3 a = vec3(.74, .735, .70), c = vec3(0), bump = vec3(0); float gloss = .05, rough = .5; vec3 YEL = vec3(.80, .43, .012);
        if (id == 1) { vec2 q = p.xz; float w = fbm(q * .35), s = noise(vec2(q.x * .5, q.y * 14.)); a *= .90 + .14 * w + .05 * (s - .5); a *= 1. - .25 * smoothstep(2.4, 0., 80. - p.z) * (.4 + noise(q * 2.)); float ring = abs(length((q - vec2(2.2, 62.)) * vec2(1., 1.0)) - 3.2 - .08 * noise(q * 3.)); a *= 1. - .10 * smoothstep(.16, .04, ring) * smoothstep(.35, .6, noise(q * .7 + 3.)); float chip = smoothstep(.80, .83, noise(q * 1.1 + 31.) * .7 + .3 * noise(q * 5.)) * smoothstep(1., .2, p.z - 58.); a = mix(a, vec3(.17, .14, .11), chip); gloss = .06; bump = vec3((noise(q * 9.) - .5) * .03, 0, (s - .5) * .06); }
        else if (id == 2) { vec3 q = along(p); a = YEL; float wv = sin(q.x * 38.) * sin(atan(q.z, q.y) * 90.); a *= .95 + .05 * wv; a *= .85 + .2 * fbm(q.xy * 1.2); gloss = .05; }
        else if (id == 3) { a = YEL * .86; gloss = .05; vec3 q = along(p); if (length(vec2(q.x - 9.6, q.y - 1.0)) < .30 && q.z < 0.) { a = vec3(.45); gloss = .5; } }
        else if (id == 4) { a = vec3(.30); gloss = .6; } else if (id == 5) { a = vec3(.018, .02, .022); gloss = .06; }
        else if (id == 6 || id == 7) { vec3 q = p - vec3(-4.6, 0, 69.4); float an = atan(q.z / 3.6, q.x / 6.4) * 9.3, cr = atan(q.y - (q.y > 3.2 ? 4.35 : 1.75), (length(q.xz / vec2(6.4, 3.5)) - 1.) * 3.6) * 2.4; vec2 k = rot(-.18) * (q.xz - vec2(-3.8, -5.6)); if (q.z < -3.2 && abs(k.x) < 2.75 && q.y < 4.2 - .3 * step(-3.6, q.z)) { an = k.y * 1.75; cr = k.x * 1.5; } vec2 g = vec2(cr, an + abs(fract(cr) - .5) * 1.3); vec2 f = fract(g) - .5; float st = smoothstep(.62, .10, length(f * vec2(1.05, 1.0))) * (1. - .35 * smoothstep(.10, .0, abs(f.x))); if (id == 7) st = .6 + .4 * sin(q.z * 9. + q.x * 20.); a = YEL * (.72 + .66 * st) * (.92 + .16 * noise(g * 3.)); bump = (vec3(f.x, 0, f.y)) * .8 * (id == 6 ? 1. : 0.); gloss = .015; }
        else if (id == 8) { vec3 q = p - vec3(-3.6, .55, 68.8); a = q.y > 4.98 ? vec3(.02, .035, .06) : YEL; if (length(q.xz) < 6.0 && q.y > .6 && dot(n.xz, q.xz) < 0.) a = q.y > 4.98 ? a : vec3(.80, .78, .72); gloss = .07; }
        else if (id == 9) { vec3 q = p - vec3(-3.6, .55, 68.8); float sw = length(q.xz - vec2(-1., .3)), an = atan(q.z - .3, q.x + 1.); a = mix(vec3(.23, .29, .045), vec3(.80, .78, .66), smoothstep(.10, .02, abs(fract(sw * .34 - an / 6.2832 + .06 * noise(q.xz * 1.5)) - .5) - .035 * noise(q.xz * 2.)) * smoothstep(3.6, 2.8, sw)); for (int i = 0; i < 6; i++) { vec2 k = vec2(cos(float(i) * 2.2 + 1.), sin(float(i) * 2.2 + 1.)) * (2.8 + .5 * float(i % 3)); vec2 u = rot(float(i)) * (q.xz - k); if (max(abs(u.x), abs(u.y)) < .42) { a = vec3(.50, .27, .08) * (.7 + .6 * noise(u * 9.)); } } gloss = .05; bump = vec3(noise(q.xz * 3.) - .5, 0, noise(q.xz * 3. + 9.) - .5) * .15; }
        else if (id == 10 || id == 11) { vec3 q = p - vec3(-4., 0, 69.2); float an = atan(q.z, q.x), r = length(q.xz); vec2 g = q.y > 1.4 && r < 5.4 ? vec2(an * 13., q.y * 3.4) : vec2(an * 24., r * 2.7); if (q.y > 5.4) g = vec2(an * 12., r * 2.7); vec2 f = fract(g + vec2(.5 * mod(floor(g.y), 2.), 0)) - .5; float st = smoothstep(.55, .1, length(f * vec2(.95, 1.))); a = YEL * vec3(1.03, 1.12, 5.) * (.48 + .62 * st) * (.85 + .3 * hash(floor(g))); if (id == 11) { a = vec3(.022, .05, .085) * (.8 + .3 * noise(vec2(an * 60., q.y * 2.))); f *= 0.; } bump = n.yzx * 0. + vec3(f.x, f.y, -f.x) * .5; gloss = .02; }
        if (id == 12) { vec3 q = toPhone(p); vec2 s = q.xy; float edge = length(max(abs(s) - vec2(3.68, 7.78) + .8, 0.)) - .8; if (q.z < -.36 && edge < 0.) { vec2 u = vec2(s.x / 7.36 + .5, .5 - s.y / 15.56); c = lin(texture(screen, u).rgb) * glow; a = vec3(.004); gloss = .045; if (length(s - vec2(0, 7.15)) < .17) c = vec3(0); } else { a = vec3(.05, .055, .06); gloss = .35; if (edge < .03) a = vec3(.01); } }
        n = normalize(n + bump); float ao = hollow(p, n); vec3 l = vec3(0), L = win;
        for (int i = 0; i < 4; i++) { vec3 q = vec3(i % 2 == 0 ? -9. : 8., i < 2 ? 12. : 36., 80.) - p; float r2 = dot(q, q); q /= sqrt(r2); float cs = max(dot(n, q), 0.) * .85 + .15 * max(0., .6 + .4 * dot(n, q)); if (cs > 0.) l += L * cs * q.z * 330. / r2 * shadow(p + n * .05, q, sqrt(r2), i < 2 ? 5. : 6.); }
        // The sun itself, on the one day it may come in, through the leaves of the tree.
        if (beam > 0.) { const vec3 S = normalize(vec3(.40, .62, .70)); float cs = max(dot(n, S), 0.); if (cs > 0.) { vec2 q = (p + S * (80. - p.z) / S.z).xy, w = vec2(sin(time * .9), cos(time * .7)) * .5; float leaves = smoothstep(.40, .54, fbm(q * vec2(.16, .15) + w * .22 + 3.) + .10 * (noise(q * .75 + w) - .5)); l += vec3(1., .80, .52) * beam * cs * leaves * shadow(p + n * .06, S, 30., 16.) * smoothstep(-20.5, -19., q.x) * smoothstep(20.5, 19., q.x); } }
        l = l * .85 + win * .10 * ao; l += room * ao * (.55 + .45 * max(0., dot(n, normalize(vec3(-.35, .75, -.55))))) * 1.0; vec3 v = reflect(d, n); float fr = gloss + (1. - gloss) * pow(1. - max(dot(n, -d), 0.), 5.) * (gloss > .03 ? .8 : .15); c += a * l; float sh2 = id == 1 ? shadow(p + n * .08, normalize(vec3(v.x, max(v.y, .02), v.z)), 20., 9.) : 1.; c += back(p, v) * fr * (id == 1 ? sh2 : ao); if (id == 1) { vec3 q = p - STAND; c += a * vec3(.10, .22, .28) * glow * .10 * exp(-length(q.xz * vec2(.22, .3))); }
        if (id == 1 && p.y < -.6) c *= .6; sum += vec4(c, 1);
      }
      o = sum / 3.;
    }`);
const MORE = program(`uniform sampler2D img, over, blown; uniform float leaves; void main() { vec4 r = at.y > .5625 ? texture(over, vec2(at.x, (at.y - .5625) / .4375)) : vec4(0); vec3 c = texture(img, at).rgb * (1. - r.a) + r.rgb; if (leaves > 0.) { vec4 b = texture(blown, at); c = mix(c, lin(b.rgb) * 1.25, b.a); } o = vec4(c, 1); }`);
// The camera: glow, words, tone, grain.
const CAMERA = program(`uniform sampler2D img, bloom, card; uniform float gain, seed, words, spill, veil; uniform vec3 tint;
    void main() { vec2 P = at * vec2(1080, 1920), c2 = at - .5; vec3 c = texture(img, at).rgb; vec3 b = texture(bloom, at).rgb; c = mix(c, b, .10) + b * mix(vec3(.05, .035, .025), vec3(.15, .125, .085), spill); c *= gain * tint * (1. - .42 * dot(c2, c2) * 1.4); c *= 1. - .42 * veil * smoothstep(960., 1200., P.y) * smoothstep(1530., 1430., P.y) * smoothstep(760., 640., P.x);      // dusk under the name
      c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .25); float g = dot(c, vec3(.3, .6, .1)); c = mix(vec3(g), c, .92);
      if (words > 0. && P.y > 1040. && P.y < 1520.) { float w = texture(card, vec2(at.x, (P.y - 1040.) / 480.)).a * words; c = mix(c, vec3(.955, .95, .925), w); }
      float n = hash(P * .73 + seed * 91.7) + hash(floor(P / 2.) + seed * 37.1) - 1.; g = dot(c, vec3(.333)); o = vec4(.016 + .968 * (c + n * .029 * (.3 + 2. * g * (1. - g))), 1); }`);

const [rowArt, rowInfo] = row(), PIC = { row: art(rowArt), rowInfo: art(rowInfo), wood: art(tree()), props: art(things()), folk: art(folk, false), screen: art(glass, true), card: art(card, false), air: art(air, false) };
const fields = DAYS.map((d) => d.field && texture(d.field.w, d.field.h, gl.RGBA16F, gl.RGBA, gl.FLOAT, d.field.data)), needles = texture(PW, PH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, frost(DAYS[1].ink));
const seen = target(810, 1080), view = target(810, 1080), quarter = target(270, 360), mild = target(270, 360), wet = target(1080, 1440), whole = target(1080, 1920), over = target(1080, 840), sum = target(1080, 1920), small = target(270, 480), bloom = target(270, 480);

// ---------------------------------------------------------------- the light of each day

const DUSK = { skyT: [.003, .008, .024], skyL: [.010, .020, .044], amb: [.020, .034, .062], sun: [0, 0, 0], fogC: [.05, .075, .12], fogD: .0025, lamp: 1, lit: .50, wet: 1, streak: 1, snow: 0, leaf: .10, leafC: [.55, .22, .03], pour: 1, cloud: .8, steam: 1, win: [.080, .135, .245], room: [.070, .064, .058], warm: [.062, .084, .120], sea: [1, 1, 1], gain: 1.5, soft: 4.5 };
const NIGHT = { ...DUSK, skyT: [.010, .024, .060], skyL: [.028, .045, .085], amb: [.022, .034, .062], fogC: [.02, .03, .05], pour: .2, leaf: .05, win: [.05, .08, .14], room: [.03, .026, .022], warm: [.03, .03, .032], steam: .8, snow: .3 };
const DAWN = { skyT: [.040, .082, .195], skyL: [.29, .160, .158], amb: [.085, .135, .25], sun: [.03, .012, .008], fogC: [.25, .22, .29], fogD: .0040, streak: 1, lamp: .55, lit: .26, wet: 0, snow: 1, leaf: 0, leafC: [.4, .2, .05], pour: 0, cloud: .5, steam: 0, win: [.50, .47, .58], room: [.095, .088, .090], warm: [0, 0, 0], sea: [1, 1, 1], gain: 1.2, soft: 8 };
const MIST = { skyT: [.40, .45, .475], skyL: [.52, .56, .575], amb: [.25, .285, .30], sun: [0, 0, 0], fogC: [.46, .505, .52], fogD: .024, streak: 1, lamp: .25, lit: .35, wet: .6, snow: 0, leaf: .02, leafC: [.2, .3, .05], pour: 0, cloud: .3, steam: .0, win: [.56, .60, .62], room: [.125, .122, .118], warm: [0, 0, 0], sea: [1, 1, 1], gain: 1.14, soft: 8 };
const HIGH = { skyT: [.14, .33, .72], skyL: [.50, .68, .88], amb: [.36, .42, .50], sun: [.55, .50, .40], fogC: [.6, .7, .82], fogD: .0015, streak: 1, lamp: 0, lit: 0, wet: 0, snow: 0, leaf: 1, leafC: [.085, .165, .040], pour: 0, cloud: .5, steam: 0, win: [.80, .80, .78], room: [.20, .18, .15], warm: [0, 0, 0], sea: [1, 1, 1], gain: 1.0, soft: 4.2 };
const MILD = { ...HIGH, skyT: [.12, .30, .66], skyL: [.56, .70, .84], amb: [.27, .33, .43], sun: [1.15, .92, .62], leafC: [.080, .125, .034], sea: [.30, .55, .84], win: [.60, .61, .62], room: [.055, .050, .042], gain: .92 }, GLARE = { ...MILD, gain: 1.9 }, FIRST = { ...DUSK, streak: .15, lit: .40, gain: 1.28 };
const AFTER = { ...DUSK, streak: .22, lit: .42 }, LATE = { ...AFTER, streak: .12, gain: .95 };
const LIGHT = [[0, FIRST], [2.7, FIRST], [3.3, DUSK, "ease-in-out"], [4.25, DUSK], [4.75, NIGHT, "ease-in-out"], [5.6, DAWN, "ease-in-out"], [8.35, DAWN], [9.3, MIST, "ease-in-out"], [12.3, MIST], [12.95, HIGH, "ease-in-out"], [UP - .001, HIGH], [UP, GLARE, "steps(1)"], [UP + .1, GLARE], [16.75, MILD, "ease-out"], [AGAIN - .001, MILD], [AGAIN, AFTER, "steps(1)"], [NAME - .9, AFTER], [NAME + .3, LATE, "ease-in-out"]];

// ---------------------------------------------------------------- one moment

function draw(t) {
  const L = stage.keys(t, LIGHT), day = today(t), n = DAYS.indexOf(day), seed = Math.floor(t * stage.fps + .01) % 89 + 1;
  // Which word is on the pane: the last one stays a little while the next weather comes.
  const k = t < 5.0 ? 0 : t < 9.55 ? 1 : t < SUMMER ? 2 : t < AGAIN ? 3 : 5, d = DAYS[k]; let inkOn = 0; if (k !== 3 || t < UP + .1) stage.says(d.word, () => { inkOn = 1; });
  let shown = 0, words = 0; stage.says(day.word, () => { shown = 1; }); const lightUp = day.from === 0 ? 1 : ramp(t, day.from + .05, day.from + .2); phone(shown ? day : { ...day, word: "" }, lightUp);
  type.clearRect(0, 0, 1080, 480); if (t < DAYS[0].taken) { type.fillStyle = "#fff"; stage.says("Mizzle", () => { type.font = `500 118px ${FACE}`; type.fillText("Mizzle", 128, 254); }); stage.says("The weather in one word.", () => { type.font = `500 50px ${FACE}`; type.fillText("The weather in one word.", 134, 336); }); words = 1; }
  if (t >= NAME) { type.fillStyle = "#fff"; stage.says("Mizzle", () => { type.font = `500 118px ${FACE}`; type.fillText("Mizzle", 128, 190); }); type.font = `500 50px ${FACE}`; if (t >= NAME + .5) stage.says("One word a day.", () => type.fillText("One word a day.", 134, 272)); if (t >= NAME + 1.05) stage.says("Two if it was right.", () => type.fillText("Two if it was right.", 134, 336)); words = 1; }
  water(t); if (!inkOn) { for (let i = 0; i < count; i++) if (store[i * 7 + 6] === 1 && k !== 0) store[i * 7 + 5] = 0; }
  // Down there: who has listened, and who has not.
  let man = 0, face = -1; const walk = (from, to, a, b, wears, run = 0) => { if (t < from || t > to) return; const p = (t - from) / (to - from); man = mix(a, b, p); face = 1; someone((man / (run ? 62 : 44)) * 1.0, wears, run); };
  walk(2.9, 4.9, 60, 560, 1); walk(7.2, 11.4, 20, 1081, 2); walk(UP - .3, AGAIN, 60, 520, 4); walk(18.7, 20.7, -120, 1180, 0, 1); if (face < 0) him.clearRect(0, 0, 300, 320);
  const put = (x, c, mips) => { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); if (mips) gl.generateMipmap(gl.TEXTURE_2D); }; put(PIC.folk, folk); put(PIC.screen, glass, true); put(PIC.card, card);
  const time = t + 20, bus = t < 5.2 ? mix(1090, -510, ramp(t, -2.5, 5.2)) : t < 12 ? mix(-510, 1000, ramp(t, 5.2, 12)) : -900, sail = mix(660, -20, ramp(t, UP, AGAIN));
  paint(OUTSIDE, seen, { ...PIC, ...L, time, bus, sail: t > UP - .1 && t < AGAIN ? sail : -900, man, face }, 3);
  paint(LENS, quarter, { img: seen.t, size: [810, 1080], reach: 2.2, turns: 16, halo: 0 }); paint(LENS, mild, { img: quarter.t, size: [270, 360], reach: 8.5, turns: 110, halo: .22 });
  const open = t >= UP && t < AGAIN ? 1 : 0; if (open) { paint(LENS, view, { img: quarter.t, size: [270, 360], reach: 9, turns: 118, halo: 0 }, 4); glints(t, sail, man); } else paint(LENS, view, { img: seen.t, size: [810, 1080], reach: L.soft, turns: 100, halo: 0 }, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, wet.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); spots(DROPS, wet, store, count);
  const blind = t < DOWN || t >= AGAIN ? 0 : t < UP ? 1478 * (1 - (1 - ramp(t, DOWN, DOWN + .42)) ** 2.2) : mix(1478, 176, 1 - (1 - ramp(t, UP, UP + .16)) ** 1.6), sunny = t < DOWN ? 0 : .10 + .90 * soft(ramp(t, 13.15, 13.75));
  const blindC = [.55, .48, .36].map((x) => x * (.35 + sunny * .75)), covered = open ? 0 : clamp(blind / 1478), win = L.win.map((x, i) => mix(x, blindC[i], covered));
  paint(PANE, whole, { ...PIC, view: view.t, mild: mild.t, drops: wet.t, ink: fields[k], old: fields[0], needles, win, room: L.room, warm: L.warm.map((x) => x * L.steam), steam: L.steam, inkT: t, inkOn, how: k === 5 ? 0 : k, refog: k === 0 ? ramp(t, 4.15, 4.75) : 0, ghost: k === 5 ? 1 : 0, cold: (t - COLD) / (WARM - COLD), melt: ramp(t, MELT, MELT + .95), frostOn: t > COLD && t < FOG + .6 ? 1 : 0, open, blind, sunny, time, seed, vapour: t > 9.2 && t < DOWN + .5 ? ramp(t, 9.2, 9.8) : 0 }, 6);
  const next = DAYS.find((d) => t >= d.from - d.early && t < d.from) ?? day, thing = t < next.taken ? next.thing : 0;      // tomorrow's thing is put down a little before the day begins
  paint(SILL, over, { mild: mild.t, screen: PIC.screen, win, room: L.room.map((x) => x * (1 + .7 * L.steam)), warm: L.warm, thing, beam: open * 3.4, blindOn: covered, blindC, time, seed, glow: lightUp * mix(.30, 1.0, clamp(L.win[1] * 1.3)) + .001 }, 10);
  if (open) { blown(t); put(PIC.air, air); } paint(MORE, sum, { img: whole.t, over: over.t, blown: PIC.air, leaves: open }); paint(LENS, small, { img: sum.t, size: [1080, 1920], reach: 3, turns: 16, halo: 0 }); paint(LENS, bloom, { img: small.t, size: [270, 480], reach: 14, turns: 80, halo: .5 });
  paint(CAMERA, null, { img: sum.t, bloom: bloom.t, card: PIC.card, gain: L.gain, seed, words, spill: open, veil: Math.max(1 - soft(ramp(t, DAYS[0].taken, 3.5)), soft(ramp(t, NAME - .8, NAME))), tint: [1, 1, 1] }); gl.finish();
}
stage.draw((t) => {
  const dot = new Uint8Array(4); for (let i = 0; i < 6; i++) { draw(t); if (gl.isContextLost()) throw new Error("the graphics card went away"); gl.readPixels(540, 200, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[0] + dot[1] + dot[2] > 9) return; }
  throw new Error("a frame came out black");
});
