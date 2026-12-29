// Where each scrap is at a beat. A paper is shredded, its strips fall on a heap, and on a note they fly back to their place.
const HEAP = pick([-2.15, -.1], [0, -2.5]), DESK = pick([1.75, 0], [0, 1.45]); // on a tall page the papers come together above the heap
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 2.6;
let seed = 7; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647;
const quat = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const times = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const turn = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; const q = a.map((v, i) => v * (1 - k) + b[i] * s * k), l = Math.hypot(...q); return q.map((v) => v / l); };
const step = (n, per = .25) => Math.floor(n) * per;
// at: where the paper lies. land(c, r): on which beat a strip is in its place. gone: when the paper is pushed aside, and where to
const LETTER = (c) => c >= 3 && c <= 13, PLAN = {
  site: { at: [0, 0], turn: 0, again: { at: pick([-2.05, -.1], [0, -1.65]), turn: .05, land: (c, r) => 39.25 + step((c + r) / 4, .25) } },
  mail: { at: DESK, turn: -.03, land: (c) => 13.75 + step(c), gone: [19.3, 7.2, 1.6] },
  invite: { at: DESK, turn: .025, land: (c) => 19.75 + step(Math.min(c, 17 - c)), gone: [24.2, 7.4, -.6] },
  menu: { at: DESK, turn: -.05, land: () => 24.75 + step(toss() * 3), gone: [25.95, 7, 1.2] },
  budget: { at: DESK, turn: .03, land: () => 26 + step(toss() * 3), gone: [27.2, 7.3, -1.2] },
  fine: { at: DESK, turn: -.04, land: () => 27.25 + step(toss() * 3), gone: [28.45, 7, .8] },
  card: { at: DESK, turn: .05, land: () => 28.5 + step(toss() * 3), gone: [29.7, 7.3, -.3] },
  napkin: { at: DESK, turn: -.035, land: (c, r) => r === 4 && LETTER(c) ? (c <= 5 ? 37 : c <= 9 ? 38 : 39) : 30 + step(toss() * 20) },
  name: { at: [0, 30], turn: 0, land: (c) => 50.25 + step(c / 3) },
};
const NAMES = Object.keys(PLAN), SCRAPS = [];
for (const [layer, name] of NAMES.entries()) {
  const p = PAGES[name], plan = PLAN[name];
  for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) {
    const far = Math.sqrt(toss()) * 1.75, a = toss() * 6.283, high = toss(), s = { name, layer, c, r, w: p.w / p.cols, h: p.h / p.rows, x: ((c + .5) / p.cols - .5) * p.w, y: (.5 - (r + .5) / p.rows) * p.h, uv: [c / p.cols, r / p.rows, 1 / p.cols, 1 / p.rows],
      far, heap: [HEAP[0] + far * Math.cos(a) * 1.12, HEAP[1] + far * Math.sin(a) * .92, 0], lie: times(quat(Math.cos(a), Math.sin(a), 0, (toss() - .5) * (.3 + .9 * high)), quat(0, 0, 1, toss() * 6.283)),
      side: toss() - .5, spin: toss() < .5 ? -1 : 1, bend: (toss() - .5) * .16, crooked: (toss() - .5) * .024, off: [(toss() - .5) * .012, (toss() - .5) * .014], arc: .8 + toss() * 1.1, land: plan.land?.(c, r), again: plan.again?.land(c, r) };
    if (name === "site") s.fall = 8.05 + c * .035 + toss() * .5; if (name === "name") s.from = [(c / p.cols - .5) * 13 + (toss() - .5) * 3, (toss() < .5 ? -1 : 1) * (4.6 + toss() * 2)];
    SCRAPS.push(s);
  }
}
// What is needed first lies on top and fell last, so the heap wears away from above and nothing in it has to move
{ const all = SCRAPS.filter((s) => s.name !== "name"), when = (s) => (s.land ?? s.again) + (toss() - .5) * 5; const rank = all.map((s) => [when(s), s]).sort((a, b) => b[0] - a[0]); rank.forEach(([, s], i) => { const high = i / rank.length; s.heap[2] = .04 + high * .95 * (1 - (s.far / 1.9) ** 2); s.fall ??= high < .74 ? 9.25 : 9.5 + (high - .74) / .26 * 2.7 + toss() * .3; }); }
const HOPS = [...new Set(SCRAPS.filter((s) => s.land || s.again).flatMap((s) => [s.land, s.again].filter(Boolean)))].sort((a, b) => a - b); // the notes on which something lands
const uncut = (s, b) => s.name === "site" && b < 7.5 + s.c * .02; // a whole sheet, until it is shredded
const place = (s, at, tilt, b) => { const c = Math.cos(tilt), n = Math.sin(tilt); return [at[0] + s.x * c - s.y * n + s.off[0], at[1] + s.x * n + s.y * c + s.off[1], .012 + .006 * ((s.c + s.r) % 2)]; };
function where(s, b) { // [x, y, z, quaternion, bend]
  const plan = PLAN[s.name], heap = s.heap;
  const flat = (tilt) => quat(0, 0, 1, tilt + s.crooked);
  if (s.name === "name") { const k = clamp((b - s.land + 1.5) / 1.5), e = 1 - (1 - k) ** 2, to = place(s, plan.at, 0), from = [plan.at[0] + s.from[0], plan.at[1] + s.from[1]]; return [mix(from[0], to[0], e), mix(from[1], to[1], e), to[2] + s.arc * 1.3 * Math.sin(Math.PI * k), times(flat(0), quat(.3, .95, 0, s.spin * (1 - e) * 5)), s.bend * (1 - k) * 2 + .01]; }
  if (s.name === "site" && b < s.fall) return uncut(s, b) ? [s.x, s.y, .012, quat(0, 0, 1, 0), 0] : [...place(s, plan.at, plan.turn), flat(0), .004];
  const fly = (from, qa, to, qb, k, bend) => { const e = soft(k), up = Math.sin(Math.PI * Math.min(1, k * 1.02)); return [mix(from[0], to[0], e) , mix(from[1], to[1], e) + up * s.side * 2.6, mix(from[2], to[2], e) + up * s.arc, times(turn(qa, qb, soft(k * 1.15)), quat(0, 1, 0, s.spin * 6.2832 * soft(k / .9))), mix(s.bend, .012, k) + up * bend]; };
  const goal = b < 36 || !s.again ? { land: s.land, at: plan.at, tilt: plan.turn } : { land: s.again, at: plan.again.at, tilt: plan.again.turn };
  if (goal.land && b >= goal.land - 1.3) {
    const k = (b - goal.land + 1.3) / 1.3, to = place(s, goal.at, goal.tilt); if (k < 1) return fly(heap, s.lie, to, flat(goal.tilt), k, .1);
    const [at, x, y] = plan.gone ?? [1e9, 0, 0], g = into((b - at) / .55); if (g > 0) { to[0] += (x - goal.at[0]) * g; to[1] += y * g; } const dip = Math.exp(-(b - goal.land) * 9); to[2] += .05 * dip * Math.abs(Math.cos((b - goal.land) * 12)); return [...to, flat(goal.tilt), .012];
  }
  if (s.name === "site") { const k = (b - s.fall) / 1.15; if (k < 1) return fly(place(s, plan.at, 0), flat(0), heap, s.lie, k, .12); return [...heap, s.lie, s.bend]; }
  const k = clamp((b - s.fall) / 1.25 + 1); if (b < Math.max(9.25, s.fall - 1.25)) return null; // most of it lies there when the heap is first seen // poured in from behind
  const e = k ** 1.5; return [mix(HEAP[0] + 2.4 + s.side * 2.2, heap[0], k), mix(6.4, heap[1], k), mix(4.4, heap[2], e * k), times(s.lie, quat(s.side, .8, .2, s.spin * (1 - k) * 9)), s.bend + (1 - k) * .14 * s.spin];
}
