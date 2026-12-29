// The chart is a place: four towers in a row, people come from the left, and where each of them is at beat b follows from a few rules, not from
// steps, so any picture can be drawn alone.
const SHAPE = [[, 10000, 10000], [, 6200, 6200], [, 240, 5930], [, 212, 5710]]; // how high the columns are drawn, whatever the numbers in STEPS: people, gate and camera are made for this
const WIDE = 1.55, DEEP = 1.7, AT = [-6, -2, 2, 6], TALL = 6 / 10000, R = .3, PULL = 15, PACE = 3.1; // half width, half depth, middles, height of a person, size, gravity, speed
const grown = (b, i) => { const [, was, is] = SHAPE[i], k = back((b - .15 - i * .32) / 1.1), more = b < RISE ? 0 : 1 - Math.exp(-3.4 * (b - RISE - i * .12)) * Math.cos(7 * (b - RISE - i * .12)), top = mix(was, is, b < RISE + i * .12 ? 0 : more) * TALL; return Math.max(.02, top * k) * (b > ENDS ? 1 - swing((b - ENDS) / .7) : 1); };
const CROWD = 1500, RATE = 15, START = -2.2, EDGE = 14; // people, how many come in a beat, when the first sets out, how far left
const born = (i) => START + i / RATE, lane = (i) => (hash(i, 1) - .5) * 2 * (DEEP - .45);
function hop(y0, y1, t, soft = .42) { // falls from y0 to y1 and bounces: [height, has it landed, seconds since it did]
  const f = Math.sqrt(2 * Math.max(0, y0 - y1) / PULL); if (t < f) return [y0 - PULL * t * t / 2, 0]; let v = PULL * f * soft, u = t - f; for (let i = 0; i < 4 && v > .4; i++) { const long = 2 * v / PULL; if (u < long) return [y1 + v * u - PULL * u * u / 2, 1]; u -= long; v *= soft; } return [y1, 2];
}
/** Where person i is at beat b, or null: [x, y, z, how it feels]. 1 smiles, 2 is unsure. */
function person(i, b) {
  const t = b - born(i); if (t < 0) return null; const quick = PACE * (.86 + .28 * hash(i, 2)), z = lane(i), h = [0, 1, 2, 3].map((k) => (b < RISE ? SHAPE[k][1] : grown(b, k) / TALL) * TALL), x = -EDGE + quick * t, bob = .05 * Math.abs(Math.sin(t * 5 + i));
  const e0 = AT[0] + WIDE, l1 = AT[1] - WIDE, t0 = (e0 + EDGE) / quick; if (t < t0) return [x, h[0] + R + bob, z, 1];
  const leaves = hash(i, 3) < .38; if (leaves) { const u = t - t0, [y, on] = hop(h[0], 0, u), run = u * .5; if (u > 7) return null; return [Math.min(x, e0 + .18 + .55 * Math.min(1, u * 1.4)) , y + R, z + (z > 0 ? 1 : -1) * Math.max(0, u - .8) * 1.9 * quick / 3, 2]; }
  const e1 = AT[1] + WIDE - .62, tg = (e1 + EDGE) / quick, stopped = born(i) + tg < FALLS; const u0 = t - (l1 - .35 + EDGE) / quick; const [ya] = u0 > 0 ? hop(h[0], h[1], u0, .3) : [h[0]];
  if (t < tg) return [x, ya + R + (u0 > 1.2 ? bob : 0), z, 1];
  if (stopped) { // a gate, and a question nobody can answer: they stand a while, and go over the front edge
    const u = t - tg, wait = .5 + 1.1 * hash(i, 4), side = (DEEP + .32 - z) / 2.6; if (u < wait) return [e1 - .15 * hash(i, 5), h[1] + R + bob * .4, z, 2]; if (u < wait + side) return [e1 - .15 * hash(i, 5), h[1] + R, z + (u - wait) * 2.6, 2];
    const f = u - wait - side, [y, on] = hop(h[1], 0, f, .5), roll = 1 - Math.exp(-f * .9), zz = DEEP + .32 + roll * (1 + 4.6 * hash(i, 6)), xx = e1 + (hash(i, 7) - .5) * 7.4 * roll, again = b - RISE - .5 - 3.4 * hash(i, 8);
    if (again > 0) { const k = clamp(again / 1.6), to = AT[2] - 1; if (k >= 1) return onwards(to + (again - 1.6) * quick, z, h, b, i); return [mix(xx, to, k), mix(R, h[2] + R, k) + 4.6 * 4 * k * (1 - k) * .55, mix(zz, z, k), 1]; }
    return [xx, y + R, zz, 2];
  }
  return onwards(x, z, h, b, i);
}
function onwards(x, z, h, b, i) { const bob = .06 * Math.abs(Math.sin(b * 5 + i)); if (x < AT[2] - WIDE - .2) return [x, h[1] + R + .12 * Math.sin(clamp((x - AT[1] - WIDE + .4) / 1.4) * 3.14), z, 1]; if (x < AT[3] - WIDE - .3) return [x, Math.max(h[2], .1) + R + bob, z, 1]; if (x < 16) return [x, Math.max(h[3], .1) + R + bob, z, 1]; return null; }
function towers(b, colors = [PINK, PINK, PINK, PINK]) { AT.forEach((x, i) => { const h = grown(b, i); if (h > .025) thing([x, h / 2, 0], [WIDE, h / 2, DEEP], Math.min(.16, h / 2), colors[i]); }); }
function crowd(b, near = null, settled = false) { const first = Math.max(0, Math.floor((b - START - 46) * RATE)), last = Math.min(CROWD, Math.ceil((b - START) * RATE)); for (let i = first; i < last; i++) { const p = person(i, b); if (!p || settled && (p[1] > R + .02 || p[2] < DEEP)) continue; const [x, y, z, mood] = p, q = V.sub(eye, p), shut = (b * .7 + hash(i, 9) * 9) % 3 < .12 ? .1 : 1; ball([x, y, z], R * (.92 + .16 * hash(i, 11)), mood > 1 ? "#ffc21a" : YELLOW, [near ? Math.atan2(q[0], q[2]) + .5 * Math.sin(b + i) * (mood > 1) : Math.atan2(q[0], q[2]) + .45, .25 + .3 * Math.atan2(q[1], Math.hypot(q[0], q[2])), shut, mood]); } }
