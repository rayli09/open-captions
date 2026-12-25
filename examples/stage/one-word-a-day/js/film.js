const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a)), soft = (p) => p * p * (3 - 2 * p);
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the times

const SHUT = 1458;       // how far down the blind comes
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
const THINGS = [null, "umbrella", "scarf", "soup", "hat"];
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

// ---------------------------------------------------------------- the pictures

// Generated, see assets/credits.json: the harbour in four weathers, the window shut and open, the things on the sill, a water bus, a sail. All are taken from one place, so they lie on each other exactly.
const load = async (name) => { const p = new Image(); p.src = `assets/pictures/${name}`; await p.decode(); return p; };
const NAMES = ["dusk.jpg", "snow.jpg", "fog.jpg", "sun.jpg", "lights.webp", "bus.webp", "sail.webp", "room.webp", "open.webp", "blind.jpg", "umbrella.webp", "scarf.webp", "soup.webp", "hat.webp"];

// The tree by the window, whose shadow falls on the blind in July: wood in red, leaves in green.
function tree() {
  const c = new OffscreenCanvas(900, 1100), b = c.getContext("2d"), any = dice(42), tips = []; b.fillStyle = "#000"; b.fillRect(0, 0, 900, 1100); b.lineCap = "round"; b.strokeStyle = "#f00";
  const limb = (x, y, turn, long, w, deep) => { if (deep < 5 && Math.hypot((x - 450) / 415, (y - 420) / 400) > .84) return; for (let i = 0; i < 6; i++) { const x1 = x + Math.cos(turn) * long / 6, y1 = y + Math.sin(turn) * long / 6; b.lineWidth = Math.max(1.6, w * (1 - i / 6 * .35)); b.beginPath(); b.moveTo(x, y); b.lineTo(x1, y1); b.stroke(); x = x1; y = y1; turn += (any() - .5) * .22; if (deep < 3) tips.push([x, y]); } if (deep) for (let k = 0, n = deep > 4 ? 3 : 2 + (any() < .4); k < n; k++) limb(x, y, (turn + (k - (n - 1) / 2) * (.60 + .25 * any()) + (any() - .5) * .2 + Math.PI / 2) * .86 - Math.PI / 2, long * (.72 + .14 * any()), w * .62, deep - 1); };
  limb(450, 1102, -Math.PI / 2 - .03, 246, 34, 6);
  const leaves = []; for (let i = 0; i < 15000; i++) { const [x, y] = tips[Math.floor(any() * tips.length)]; const lx = x + (any() + any() - 1) * 42, ly = y + (any() + any() - 1) * 38; if (Math.hypot((lx - 450) / 415, (ly - 400) / 390) < .98 - .10 * any() + .09 * Math.sin(lx * .021 + 1) * Math.cos(ly * .027)) leaves.push([lx, ly, any(), Math.sin(x * .031) * Math.sin(y * .037 + 1) * .5 + .5]); } leaves.sort((a, z) => z[2] - a[2]);
  for (const [x, y, o, clump] of leaves) { b.fillStyle = `rgb(0,${Math.round(20 + o * 235)},${Math.round(20 + 225 * clamp(any() * .35 + .40 * clump + .30 * (1 - y / 800)))})`; b.beginPath(); b.ellipse(x, y, 5.5 + any() * 4, 3 + any() * 2.4, any() * 3.1, 0, 7); b.fill(); }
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
function texture(w, h, inside, format, kind, data, mips) { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); if (data instanceof OffscreenCanvas || data instanceof Image) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, data instanceof Image); gl.texImage2D(gl.TEXTURE_2D, 0, inside, format, kind, data); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); } else gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, kind, data); if (mips) gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; }
const art = (c, mips = true) => texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c, mips), target = (w, h) => { const t = texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null), f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
function use(prog, to, set) {
  gl.useProgram(prog.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : 1080, to ? to.h : 1920); let unit = 0; if (prog.u.flip) gl.uniform1f(prog.u.flip[0], to ? 1 : -1);
  for (const k in prog.u) { if (k === "flip") continue; const [where, kind] = prog.u[k], v = set[k]; if (v === undefined) throw new Error("missing " + k); if (kind === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(where, unit++); } else if (kind === gl.FLOAT) gl.uniform1f(where, v); else gl[`uniform${v.length}fv`](where, v); }
}
// Every full picture is drawn in strips, with a pause after each, so that the card is never held for long.
function paint(prog, to, set, strips = 1) { use(prog, to, set); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const h = to ? to.h : 1920, w = to ? to.w : 1080; if (strips > 1) gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < strips; i++) { if (strips > 1) gl.scissor(0, Math.floor(h * i / strips), w, Math.ceil(h / strips) + 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (strips > 1) gl.finish(); } gl.disable(gl.SCISSOR_TEST); }

// ---------------------------------------------------------------- outside

// The harbour is a photograph, mixed from the weathers of the moment. What a photograph cannot do is added: water that moves, lamps brighter than white,
// a boat, somebody walking, rain. lights.webp says where a lamp burns behind a window (red), where the street lamp is (green) and where the tree stands (blue).
const STREET = program(`
    uniform sampler2D dusk, snow, fog, sun, lights, busPic, sailPic, folk; uniform vec4 plate; uniform vec3 skyL, amb, tint; uniform float expo, lamp, lit, mist, time, bus, ahead, sail, man, face, pour;
    vec3 place(vec2 u) { vec3 c = vec3(0); if (plate.x > 0.) c += plate.x * lin(texture(dusk, u).rgb); if (plate.y > 0.) c += plate.y * lin(texture(snow, u).rgb); if (plate.z > 0.) c += plate.z * lin(texture(fog, u).rgb); if (plate.w > 0.) c += plate.w * lin(texture(sun, u).rgb); return c * expo * tint; }
    vec4 cut(sampler2D s, vec2 u) { if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0); vec4 c = texture(s, u); c.rgb = lin(c.rgb / max(c.a, .01)); return c; }
    vec4 bus_(vec2 p) { vec2 u = (p - vec2(bus, 912. - 136.)) / vec2(450, 136); if (ahead < 0.) u.x = 1. - u.x; vec4 c = cut(busPic, u); float on = smoothstep(.12, .42, c.r - c.b) * step(.28, u.y) * step(u.y, .68); return vec4(c.rgb * amb * 1.6 + vec3(1., .47, .13) * on * (.25 + 1.6 * c.r) * lit * 3.6, c.a); }
    vec4 sail_(vec2 p) { vec4 c = cut(sailPic, (p - vec2(sail, 1075. - 764.)) / vec2(560, 764)); return vec4(c.rgb * vec3(1.30, 1.04, .75), c.a); }
    void main() {
      vec2 p = vec2(at.x * 1080., 60. + at.y * 1440.), u = at; const vec2 LAMP = vec2(.301, .606);
      // Water lies between the far wall and our own quay; lamp and tree stand in front of it and keep still.
      float shore = .737 + .090 * u.x, water = smoothstep(.499, .508, u.y) * smoothstep(-.002, .012, shore - u.y), post = smoothstep(.022, .010, abs(u.x - LAMP.x)) * step(.55, u.y), still_ = max(post, smoothstep(.70, .78, u.x) * .85);
      vec2 w = vec2(u.x * 26., 13. / (u.y - .40)); float t = time * .8; vec2 g = vec2(noise(w * 1.6 + vec2(t * .5, t)) - .5, noise(w * 1.3 + vec2(9. - t * .3, t * 1.1)) - .5) + .6 * vec2(noise(w * 4.3 + vec2(-t, t * 1.7)) - .5, noise(w * 4.7 + vec2(3. + t, t * 1.3)) - .5);
      vec2 v = u + g * vec2(.010, .020) * water * (1. - still_); vec3 c = place(v);
      // Fog takes what is far; lamp, tree and stones are near.
      if (mist > 0.) { float near = max(smoothstep(-.03, .02, u.y - shore), smoothstep(.22, .06, luma(place(u)) / expo) * smoothstep(.40, .52, u.y)); c = mix(c, vec3(.50, .54, .555), mist * mix(mix(.74, .50, smoothstep(.50, .66, u.y)), .22, near)); }
      vec3 warm_ = vec3(1., .44, .115); vec4 L = texture(lights, u); c += warm_ * L.r * lit * 3.4 * (1. - .8 * L.b);
      // Each lit window once more in the water, drawn out by the waves.
      if (water > 0.) { float s = 0.; for (float i = 0.; i < 9.; i++) s += texture(lights, vec2(u.x + g.x * .016, .982 - u.y + g.y * .05 + (i - 4.) * .012)).r; c += warm_ * s / 9. * lit * 1.5 * water * (1. - still_); }
      vec2 q = (u - LAMP) * vec2(1080, 1440); q.x *= 1.; float dl = length(q); c += vec3(1., .50, .17) * lamp * (L.g * 5.5 + .11 * exp(-dl / 60.) + .035 * exp(-dl / 190.));
      if (u.y > shore) { vec2 f = vec2(q.x, (q.y - 330.) * 2.2); c += place(u) * vec3(1., .55, .22) * lamp * 9. * exp(-length(f) / 170.); }
      // The water bus, and what the water gives back of it.
      vec4 e; float hid = max(post * step(.578, u.y), smoothstep(.72, .74, u.x) * smoothstep(.05, .02, luma(place(u)) / expo)); if (water > 0.) { vec2 b = p + g * vec2(26, 34); b.y = 1824. - b.y + 10.; e = bus_(b); c = mix(c, mix(e.rgb * .55, vec3(.50, .54, .555), mist * .75), e.a * .6 * water * (1. - hid)); } e = bus_(p); c = mix(c, mix(e.rgb, vec3(.50, .54, .555), mist * .62), e.a * (1. - hid));
      hid = max(post, L.b); if (water > 0.) { vec2 b = p + g * vec2(40, 50); b.y = 2150. - b.y; e = sail_(b); c = mix(c, e.rgb * .6, e.a * .55 * water * (1. - hid)); } e = sail_(p); c = mix(c, e.rgb, e.a * (1. - hid));
      // Somebody on the quay, which falls away a little to the right.
      if (face > -.5) { float foot = 1224. + .108 * man; vec2 m = (p - vec2(man, foot)) / .82, k = m + vec2(150, 298); c *= 1. - .5 * smoothstep(1.4, .3, length((m - vec2(4, 0)) / vec2(46, 8))); if (k.x > 0. && k.y > 0. && k.x < 300. && k.y < 320.) { vec4 h = texture(folk, k / vec2(300, 320)); float far = length(p - vec2(325, 1000)); c = mix(c, mix(lin(h.rgb) * (amb * 1.3 + vec3(1., .74, .40) * lamp * .6 * exp(-far / 330.) + .012), vec3(.50, .54, .555), mist * .35), h.a); } }
      // Rain in the air, thin and slanted.
      if (pour > 0.) { float r = 0.; for (int i = 0; i < 3; i++) { float k = float(i), s = 26. - 7. * k; vec2 q = vec2((p.x + p.y * .07) / s + k * 31., p.y / (330. - 60. * k) + time * (5.5 + k)); float id = hash(vec2(floor(q.x), k)); q.y += id * 9.; float on = step(.72, hash(vec2(floor(q.x), floor(q.y)))); r += on * smoothstep(.5, .1, abs(fract(q.x) - .5) * s / 2.) * smoothstep(0., .3, fract(q.y)) * smoothstep(.75, .4, fract(q.y)); } c += r * pour * (skyL * .5 + amb * .3 + vec3(1., .55, .2) * lamp * .5 * exp(-dl / 90.)); }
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
const GLINTS = (() => { const any = dice(909), out = []; for (let i = 0; i < 190; i++) { const y = 800 + 310 * any() ** 1.2; out.push({ x: 520 + (any() + any() + any() - 1.5) * (330 + (y - 800) * 1.1), y, w: 2.2 + 4.5 * any(), p: any() * 6.3, k: .5 + 1.3 * any() ** 3, c: [1, .90, .70], on: 7, water: 1 }); }
  for (let i = 0; i < 46; i++) { const a = any() * 6.3, l = Math.sqrt(any()); out.push({ x: 965 + Math.cos(a) * l * 170, y: 835 + Math.sin(a) * l * 240, w: .6 + 1.6 * any(), p: any() * 6.3, k: .12 + .34 * any() ** 2, c: i % 3 ? [.80, 1, .42] : [1, 1, .86], on: 2 }); } return out; })();
function glints(t, sail, man) {
  const all = new Float32Array(GLINTS.length * 7); let n = 0;
  for (const g of GLINTS) { let k = g.k * Math.max(0, Math.sin(t * g.w + g.p)) ** g.on; if (g.water) k *= 1 - soft(ramp(g.x, sail - 10, sail + 60)) * soft(ramp(g.x, sail + 570, sail + 490)); if (Math.abs(g.x - man) < 60 && g.y > 1060) k *= .2; if (k > .01) all.set([g.x + 3 * Math.sin(t * 2 + g.p), g.y, 35, k * 1.5, ...g.c], n++ * 7); }
  spots(DISCS, view, all, n);
}

// ---------------------------------------------------------------- the pane, its frame, the blind, the sill and what lies on it

const PANE = program(`
    uniform sampler2D view, mild, drops, ink, old, needles; uniform vec3 win, room, warm; uniform float steam, inkT, inkOn, how, refog, ghost, cold, melt, frostOn, open, blind, sunny, time, seed, vapour, thing; uniform sampler2D wood, frame, cloth_, on_;
    vec3 street(vec2 P) { return texture(view, out_(P)).rgb; }  vec3 milk(vec2 P) { return texture(mild, out_(P)).rgb; }
    vec4 word(vec2 P) { return texture(ink, out_(P)); }
    // A drop is a small lens: it shows the street upside down, and is dark at its rim.
    vec3 lens(vec3 under, float f, vec2 grad, vec2 P, float k, float body) { float in_ = smoothstep(.17, .30, f); if (in_ <= 0.) return under; float n = clamp(sqrt((1. - sqrt(clamp(f, 0., 1.))) * 2.), 0., 1.); vec2 dir = length(grad) > 1e-5 ? -normalize(grad) : vec2(0); vec3 c = mix(milk(P - dir * n * n * vec2(170, 330) * k), street(P - dir * n * n * vec2(110, 210) * k), .55); c *= 1.12 - .85 * pow(n, 5.); c *= mix(1., .42 + 1.15 * smoothstep(-.75, .75, dir.y * n + (dir.x * n) * .18), .85 * body); c += (win * .5 + warm * .25) * smoothstep(.45, .1, length(dir * n - vec2(-.38, -.5))) * .8 * body; return mix(under, c, in_); }
    float ridge(vec2 q) { float a = 1. - abs(noise(q) * 2. - 1.), b = 1. - abs(noise(q * 1.7 + 13.) * 2. - 1.); return pow(a, 7.) + .7 * pow(b, 8.); }
    // The photographs of the room were taken against an even white sky. So they are lit again by one number for the window and one for the room.
    vec3 relit(vec3 c) { return lin(c) * (win * .74 + room * 1.9); }
    void main() {
      vec2 P = at * vec2(1080, 1920); vec3 c = vec3(0); vec4 wall = texture(frame, at);
      if (open > .5) {
        c = street(P); c = max(mix(vec3(luma(c)), c, 1.12), c * .5) * 1.6;      // no glass
      } else if (wall.a < .999) {
        vec2 u = out_(P), E = vec2(1. / 1080., 1. / 1440.); vec4 w = texture(drops, u), wx = texture(drops, u + vec2(E.x, 0)) - texture(drops, u - vec2(E.x, 0)), wy = texture(drops, u + vec2(0, E.y)) - texture(drops, u - vec2(0, E.y));
        vec4 k = word(P); float grit = noise(P * .9) * .5 + hash(floor(P)) * .5, broad = fbm(P * vec2(.0042, .0030) + 3.), wide = smoothstep(1.2, -1.2, k.x + (noise(P * .13) - .5) * 3.4);
        c = street(P); float smear = fbm(vec2(P.x * .004 + P.y * .002, P.y * .03)); c = mix(c, milk(P), .05 + .08 * smear); c += (win * .008 + warm * .006) * (.4 + 1.2 * smear);
        if (how > .5 && how < 1.5) c *= 1. - .38 * inkOn * smoothstep(46., -6., k.x) * smoothstep(0., .5, inkT - k.y);      // and behind frost, or white lies on white houses
        c = lens(c, w.r, vec2(wx.r, wy.r), P, 1., .45);
        if (how < .5) c *= 1. - .76 * inkOn * smoothstep(3., -2., k.x) * smoothstep(0., .03, inkT - k.y) * (1. - clamp(refog, 0., 1.));      // it is darker behind the letters than it would be, for the eye's sake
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
      // The frame, old paint against the light. On the open day the sun reaches its inner edge.
      vec3 wood_ = relit(wall.rgb / max(wall.a, .01)); wood_ *= 1. + open * vec3(1.0, .72, .35) * smoothstep(1000., 120., P.x) * step(P.y, 1500.); c = mix(c, wood_, wall.a);
      // The blind, and its roll at the top.
      if (P.x > 90. && P.x < 986.) {
        float ly = blind + open * ((P.x - 540.) * (.016 * sin(time * 1.9) + .010 * sin(time * 3.1 + 1.)) + 10. * sin(time * 2.4 + 1.) + 5. * sin(time * 4.3)); vec3 before = c; if (P.y < ly + .5 && P.y > 50.) {
          vec2 q = vec2((P.x - 90.) / 896., abs(1. - (ly - P.y) / 1364.)); vec3 cloth = lin(texture(cloth_, vec2(q.x, min(q.y, .966))).rgb) * 1.35;
          // Sun through leaves: the spots are round, because the sun is.
          vec2 sway = vec2(sin(time * .8), cos(time * .63)) * 7.; float lv = 0.; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + .5) / 12.) * 11.; vec2 u = (vec2(P.x * .95 - 330., P.y * .80 + 90.) + sway + vec2(cos(a), sin(a)) * r) / vec2(900, 1100); if (u.x > 0. && u.x < 1. && u.y > 0. && u.y < 1.) lv += smoothstep(.05, .1, texture(wood, u).g + texture(wood, u).r); } lv /= 12.;
          float bars = smoothstep(-6., 10., P.x - 112.) * smoothstep(-6., 10., 964. - P.x) * smoothstep(-6., 10., P.y - 112.), shade = (1. - .74 * lv) * mix(.34, 1., bars); vec3 sunC = vec3(1.0, .84, .62) * 1.22;
          // What wet letters on the glass do to it: they gather the light in lines and take it from beside them.
          vec3 net = vec3(0); float dark = 0.; if (how > 2.5) { vec2 wob = vec2(noise(P * .012 + time * .5) - .5, noise(P * .012 + 30. - time * .45) - .5) * 9.; for (int i = 0; i < 3; i++) { vec4 k = word(P + wob + vec2(1.2, -2.6) * (float(i) - 1.)); float x = k.z, in_ = smoothstep(2.5, -2.5, k.x); vec2 f = vec2(k.w * .020, x * 1.1) + wob * .05; float n = ridge(f + vec2(time * .25, 0)) + .6 * ridge(f * 1.9 - vec2(time * .3, 3.)); net[i] = in_ * (.20 + .55 * exp(-x * x * 5.) + 1.7 * exp(-pow((abs(x) - .84) / .11, 2.)) + 1.25 * n); if (i == 1) dark = (1. - in_) * exp(-max(k.x, 0.) / 15.); } net *= inkOn; dark *= inkOn; }
          vec3 l = win * .12 + sunny * sunC * (shade * (1. - .74 * dark) * .20 + net * mix(1., shade, .25) * 1.05); l *= 1. + open * vec3(1.5, 1.3, 1.) * (.9 + .22 * sin(P.x * .013 + time * 2.6 + sin(P.y * .02)) + .10 * sin(P.x * .031 - time * 3.4)); c = cloth * l * mix(1., .9, fbm(P * .004)); c += cloth * room * .6;
          c *= 1. - .35 * smoothstep(60., 0., P.y - 40.); c *= 1. - .30 * smoothstep(14., 0., min(P.x - 90., 986. - P.x)); float b = ly - P.y; if (b < 40.) c = lin(texture(cloth_, vec2(q.x, 1. - b / 1364.)).rgb) * (win * .9 + room * 2.6 + sunny * .10);
          c = mix(before, c, clamp(ly - P.y + .5, 0., 1.));
        } else if (P.y >= ly && P.y < ly + 26. && ly > 60.) c *= 1. - .35 * smoothstep(26., 0., P.y - ly);
        if (P.y < 54.) c = mix(c, wood_, wall.a);
      }
      // Its cord. It hangs still all year, and moves on the one day when the window is open.
      { vec2 q = P - vec2(996, 50); float L = 610., s = clamp(q.y / L, 0., 1.), w = open * (-.085 + .075 * sin(time * 2.1) + .03 * sin(time * 3.7 + 2.)); float x = w * L * pow(s, 1.35), d = abs(q.x - x) - 1.7; vec3 l = win * .16 + room * 1.2; if (q.y > 0. && q.y < L) { c *= 1. - .22 * smoothstep(6., 0., abs(q.x - x - 7.)) * (1. - open); c = mix(c, vec3(.62, .58, .50) * l * (.8 + .3 * sin((q.y + q.x * 3.) * 1.1)), smoothstep(.8, -.4, d)); }
        vec2 e = q - vec2(w * L, L + 16.); float k = length(e / vec2(9.5, 17.)); c = mix(c, vec3(.60, .36, .15) * (l * (.75 + .9 * exp(-pow((e.x / 9.5 + .35) / .3, 2.))) + win * .35 * smoothstep(.6, 1., k) * open), smoothstep(1.06, .94, k)); }
      // The thing of the day, with the shadow it had when it was photographed on this sill.
      if (thing > .5 && P.y > 1300. && P.x < 760.) { vec4 k = texture(on_, vec2(P.x / 760., (P.y - 1300.) / 620.)); vec3 a = lin(k.rgb / max(k.a, .01)); float top = max(a.r, max(a.g, a.b)), hue = smoothstep(.25, .6, (top - min(a.r, min(a.g, a.b))) / max(top, .001)); a *= mix(vec3(1), vec3(1.30, 1.42, .75), hue); c = c * (1. - k.a) + a * k.a * (win * 1.35 + room * 3.2); }
      o = vec4(c, 1);
    }`);

// ---------------------------------------------------------------- the phone: marched through, in centimetres, by the same eye. On the photographed sill it leaves its shadow, its reflection and the sun

const SILL = program(`
    uniform sampler2D mild, screen, frame; uniform vec3 win, room, warm; uniform float beam, blindOn, time, glow; uniform vec3 blindC;
    const vec3 E = vec3(0, 33.9, 0);
    mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    const float LEAN = .42; const vec3 STAND = vec3(10.6, .15, 72.6);
    vec3 toPhone(vec3 p) { p -= STAND; p.xz = rot(.10) * p.xz; p.yz = rot(LEAN) * p.yz; return p - vec3(0, 8., 0); }
    float phone(vec3 p) { p = toPhone(p); vec2 q = abs(p.xy) - vec2(3.9, 8.) + 1.0; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - 1.0; vec2 w = vec2(d + .22, abs(p.z) - .40 + .22); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - .22; }
    float shadow(vec3 p, vec3 l, float far, float k) { float r = 1., t = .25; for (int i = 0; i < 22; i++) { float d = phone(p + l * t); r = min(r, k * d / t); t += clamp(d, .18, 2.); if (r < .01 || t > far || p.y + l.y * t > 18.) break; } r = clamp(r, 0., 1.); return r * r * (3. - 2. * r); }
    float hollow(vec3 p, vec3 n) { float a = 0., k = 1.; for (float i = 1.; i < 5.; i++) { float d = i * .55; vec3 q = p + n * d; a += (d - min(phone(q), max(q.y, 0.))) * k; k *= .62; } return clamp(1. - .42 * a, .12, 1.); }
    vec3 back(vec3 p, vec3 r) { if (r.z <= .01) return room * .55; vec3 q = p + r * (80. - p.z) / r.z; vec2 s = vec2(540. + q.x / 80. * F, HOR - (q.y - 33.9) / 80. * F); vec2 in_ = smoothstep(PANE.xy - 14., PANE.xy + 14., s) * smoothstep(PANE.zw + 14., PANE.zw - 14., s); return mix(room * .8 + win * .03, mix(texture(mild, out_(s)).rgb * .9 + warm * .6, blindC, blindOn), in_.x * in_.y); }
    // What the window gives: four patches of it, and how much of that the phone lets through.
    vec2 window(vec3 p, vec3 n) { vec2 l = vec2(0); for (int i = 0; i < 4; i++) { vec3 q = vec3(i % 2 == 0 ? -9. : 8., i < 2 ? 12. : 36., 80.) - p; float r2 = dot(q, q); q /= sqrt(r2); float cs = max(dot(n, q), 0.) * .85 + .15 * max(0., .6 + .4 * dot(n, q)), k = max(cs * q.z, 0.) * 330. / r2; l += k * vec2(shadow(p + n * .05, q, sqrt(r2), i < 2 ? 5. : 6.), 1); } return l; }
    // The sun itself, on the one day it may come in, through the leaves of the tree.
    vec3 sun(vec3 p, vec3 n) { if (beam <= 0.) return vec3(0); const vec3 S = normalize(vec3(.40, .62, .70)); float cs = max(dot(n, S), 0.); if (cs <= 0.) return vec3(0); vec2 q = (p + S * (80. - p.z) / S.z).xy, w = vec2(sin(time * .9), cos(time * .7)) * .5; float leaves = smoothstep(.40, .54, fbm(q * vec2(.16, .15) + w * .22 + 3.) + .10 * (noise(q * .75 + w) - .5)); return vec3(1., .80, .52) * beam * cs * leaves * shadow(p + n * .06, S, 30., 16.) * smoothstep(-20.5, -19., q.x) * smoothstep(20.5, 19., q.x); }
    // Glass in front, a dark edge all round.
    vec3 face(vec3 p, out vec3 a, out float gloss) { vec3 q = toPhone(p); vec2 s = q.xy; float edge = length(max(abs(s) - vec2(3.68, 7.78) + .8, 0.)) - .8; if (q.z < -.36 && edge < 0.) { a = vec3(.004); gloss = .045; return length(s - vec2(0, 7.15)) < .17 ? vec3(0) : lin(texture(screen, vec2(s.x / 7.36 + .5, .5 - s.y / 15.56)).rgb) * glow; } a = edge < .03 ? vec3(.01) : vec3(.05, .055, .06); gloss = .35; return vec3(0); }
    void main() {
      vec4 sum = vec4(0); vec2 base = vec2(at.x * 1080., 1080. + at.y * 840.);
      for (int aa = 0; aa < 3; aa++) {
        vec2 P = base + vec2(aa == 1 ? .33 : aa == 2 ? -.33 : 0., aa == 1 ? -.17 : aa == 2 ? .17 : 0.); vec3 d = normalize(vec3((P.x - 540.) / F, -(P.y - HOR) / F, 1)), p; float t = 60. / d.z, far = 84. / d.z; bool hit = false; vec3 a, c; float gloss;
        for (int i = 0; i < 80 && t < far; i++) { p = E + d * t; float h = phone(p); if (h < .015) { hit = true; break; } t += h; }
        if (hit) {
          const vec2 e = vec2(1, -1) * .012; vec3 n = normalize(e.xyy * phone(p + e.xyy) + e.yyx * phone(p + e.yyx) + e.yxy * phone(p + e.yxy) + e.xxx * phone(p + e.xxx)); c = face(p, a, gloss); float ao = hollow(p, n);
          vec3 l = win * window(p, n).x * .85 + sun(p, n) + win * .10 * ao + room * ao * (.55 + .45 * max(0., dot(n, normalize(vec3(-.35, .75, -.55))))), v = reflect(d, n); float fr = gloss + (1. - gloss) * pow(1. - max(dot(n, -d), 0.), 5.) * .8; sum += vec4(c + a * l + back(p, v) * fr * ao, 1);
        } else if (P.y > 1550.) {
          p = E + d * (-33.9 / d.y); vec3 up = vec3(0, 1, 0); vec2 l = window(p, up); float lost = 1. - (.30 + .70 * l.x / l.y) * mix(1., hollow(p, up), .8); c = vec3(0);
          // The old paint mirrors a little: the phone stands on its head in it, soft, and hides the window there.
          float seen_ = 0.; vec3 glint = vec3(0); for (int k = 0; k < 4; k++) { vec3 v = reflect(d, normalize(up + vec3(hash(P + float(k)) - .5, 0, hash(P.yx + float(k) * 3.) - .5) * .05)); float s = .1; for (int i = 0; i < 24; i++) { float h = phone(p + v * s); if (h < .03) { vec3 A; float G; seen_ += .25 * exp(-s * .10); glint += face(p + v * s, A, G) * .25; break; } s += h; if (s > 30.) break; } }
          lost = 1. - (1. - lost) * (1. - .38 * seen_); c += glint * .10; vec3 q = p - STAND; vec3 paint_ = vec3(.74, .735, .70) * (.45 + .8 * luma(lin(texture(frame, P / vec2(1080, 1920)).rgb))); c += paint_ * vec3(.10, .22, .28) * glow * .10 * exp(-length(q.xz * vec2(.22, .3))) + paint_ * sun(p, up) * smoothstep(1550., 1580., P.y); sum += vec4(c, lost);
        }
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

const PIC = { wood: art(tree()), folk: art(folk, false), screen: art(glass, true), card: art(card, false), air: art(air, false) };
const ready = Promise.all(NAMES.map(async (n) => { PIC[n.split(".")[0]] = art(await load(n)); }));
const fields = DAYS.map((d) => d.field && texture(d.field.w, d.field.h, gl.RGBA16F, gl.RGBA, gl.FLOAT, d.field.data)), needles = texture(PW, PH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, frost(DAYS[1].ink));
const seen = target(810, 1080), view = target(810, 1080), quarter = target(270, 360), mild = target(270, 360), wet = target(1080, 1440), whole = target(1080, 1920), over = target(1080, 840), sum = target(1080, 1920), small = target(270, 480), bloom = target(270, 480);

// ---------------------------------------------------------------- the light of each day

// plate: how much of dusk, snow, fog and sun; expo: how long the film saw it. win, room and warm light the room; the rest says what burns and falls outside.
const DUSK = { plate: [1, 0, 0, 0], expo: .16, tint: [.86, 1, 1.22], mist: 0, skyL: [.010, .020, .044], amb: [.020, .034, .062], lamp: 1, lit: .50, pour: 1, steam: 1, win: [.080, .135, .245], room: [.070, .064, .058], warm: [.062, .084, .120], gain: 1.5, soft: 4.5 };
const NIGHT = { ...DUSK, expo: .085, amb: [.022, .034, .062], pour: .2, win: [.05, .08, .14], room: [.03, .026, .022], warm: [.03, .03, .032], steam: .8 };
const DAWN = { plate: [0, 1, 0, 0], expo: .30, tint: [1, .93, 1.08], mist: 0, skyL: [.29, .160, .158], amb: [.085, .135, .25], lamp: .55, lit: .26, pour: 0, steam: 0, win: [.50, .47, .58], room: [.095, .088, .090], warm: [0, 0, 0], gain: 1.2, soft: 8 };
const MIST = { plate: [0, 0, 1, 0], expo: .56, tint: [.97, 1, 1.01], mist: 1, skyL: [.52, .56, .575], amb: [.25, .285, .30], lamp: .10, lit: .12, pour: 0, steam: 0, win: [.56, .60, .62], room: [.125, .122, .118], warm: [0, 0, 0], gain: 1.14, soft: 6 };
const HIGH = { plate: [0, 0, 0, 1], expo: 1, tint: [1, 1, 1], mist: 0, skyL: [.50, .68, .88], amb: [.36, .42, .50], lamp: 0, lit: 0, pour: 0, steam: 0, win: [.80, .80, .78], room: [.20, .18, .15], warm: [0, 0, 0], gain: 1.0, soft: 4.2 };
const MILD = { ...HIGH, expo: 1.05, tint: [1.08, 1, .92], amb: [.75, .72, .68], win: [.60, .61, .62], room: [.055, .050, .042], gain: .92 }, GLARE = { ...MILD, gain: 1.9 }, FIRST = { ...DUSK, lit: .40, gain: 1.28 };
const AFTER = { ...DUSK, lit: .42, lamp: .13 }, LATE = { ...AFTER, gain: .95 };      // the street lamp is low on the last day: it stands behind the o of "Told"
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
  const time = t + 20, out = t < 5.2, bus = out ? mix(1090, -460, ramp(t, -2.5, 5.2)) : t < 12 ? mix(-460, 1000, ramp(t, 5.2, 12)) : -900, sail = mix(620, -20, ramp(t, UP, AGAIN));
  paint(STREET, seen, { ...PIC, ...L, busPic: PIC.bus, sailPic: PIC.sail, time, bus, ahead: out ? -1 : 1, sail: t > UP - .1 && t < AGAIN ? sail : -900, man, face }, 3);
  paint(LENS, quarter, { img: seen.t, size: [810, 1080], reach: 2.2, turns: 16, halo: 0 }); paint(LENS, mild, { img: quarter.t, size: [270, 360], reach: 8.5, turns: 110, halo: .22 });
  const open = t >= UP && t < AGAIN ? 1 : 0; if (open) { paint(LENS, view, { img: quarter.t, size: [270, 360], reach: 9, turns: 118, halo: 0 }, 4); glints(t, sail, man); } else paint(LENS, view, { img: seen.t, size: [810, 1080], reach: L.soft, turns: 100, halo: 0 }, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, wet.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); spots(DROPS, wet, store, count);
  const blind = t < DOWN || t >= AGAIN ? 0 : t < UP ? SHUT * (1 - (1 - ramp(t, DOWN, DOWN + .42)) ** 2.2) : mix(SHUT, 176, 1 - (1 - ramp(t, UP, UP + .16)) ** 1.6), sunny = t < DOWN ? 0 : .10 + .90 * soft(ramp(t, 13.15, 13.75));
  const blindC = [.55, .48, .36].map((x) => x * (.35 + sunny * .75)), covered = open ? 0 : clamp(blind / SHUT), win = L.win.map((x, i) => mix(x, blindC[i], covered));
  const next = DAYS.find((d) => t >= d.from - d.early && t < d.from) ?? day, thing = t < next.taken ? next.thing : 0;      // tomorrow's thing is put down a little before the day begins
  paint(PANE, whole, { ...PIC, view: view.t, mild: mild.t, drops: wet.t, ink: fields[k], old: fields[0], needles, win, room: L.room, warm: L.warm.map((x) => x * L.steam), steam: L.steam, inkT: t, inkOn, how: k === 5 ? 0 : k, refog: k === 0 ? ramp(t, 4.15, 4.75) : 0, ghost: k === 5 ? 1 : 0, cold: (t - COLD) / (WARM - COLD), melt: ramp(t, MELT, MELT + .95), frostOn: t > COLD && t < FOG + .6 ? 1 : 0, open, blind, sunny, time, seed, vapour: t > 9.2 && t < DOWN + .5 ? ramp(t, 9.2, 9.8) : 0, frame: open ? PIC.open : PIC.room, cloth_: PIC.blind, thing, on_: PIC[THINGS[thing]] ?? PIC.hat }, 6);
  paint(SILL, over, { mild: mild.t, screen: PIC.screen, frame: open ? PIC.open : PIC.room, win, room: L.room.map((x) => x * (1 + .7 * L.steam)), warm: L.warm, beam: open * 3.4, blindOn: covered, blindC, time, glow: lightUp * mix(.30, 1.0, clamp(L.win[1] * 1.3)) + .001 }, 10);
  if (open) { blown(t); put(PIC.air, air); } paint(MORE, sum, { img: whole.t, over: over.t, blown: PIC.air, leaves: open }); paint(LENS, small, { img: sum.t, size: [1080, 1920], reach: 3, turns: 16, halo: 0 }); paint(LENS, bloom, { img: small.t, size: [270, 480], reach: 14, turns: 80, halo: .5 });
  paint(CAMERA, null, { img: sum.t, bloom: bloom.t, card: PIC.card, gain: L.gain, seed, words, spill: open, veil: Math.max(1 - soft(ramp(t, DAYS[0].taken, 3.5)), soft(ramp(t, NAME - .8, NAME))), tint: [1, 1, 1] }); gl.finish();
}
stage.draw(async (t) => {
  await ready;
  const dot = new Uint8Array(4); for (let i = 0; i < 6; i++) { draw(t); if (gl.isContextLost()) throw new Error("the graphics card went away"); gl.readPixels(540, 200, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (dot[0] + dot[1] + dot[2] > 9) return; }
  throw new Error("a frame came out black");
});
