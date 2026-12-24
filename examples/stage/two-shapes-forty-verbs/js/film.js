// ---- Change first ----
const NAME = "Trundle", FONT = "Helvetica Neue", BEAT = 26 / 60;                 // one beat, in seconds: everything keeps to it
const DISC = "#EB4A1E", SQUARE = "#86B4FF", GROUND = ["#D2D83C", "#E4B9EC"], LIGHT = ["#DCE258", "#EDCCF3"];      // two inks and two papers, each a little lighter in every other cell; the third ink is the first two on top of each other

// ---- The grammar ----
// A verb is a function of b, its own time in beats. It says where the disc (d) and the square (s) are, as what has changed since the mark:
// x, to the right; y, how high its lowest point is above the ground; turn, in quarters; k, how tall it is squashed or stretched (it gets as much narrower,
// so it keeps its area); half, only that half is there. One unit is a side of the square. {} is the mark itself.
// cover: 0 to 1, how far the disc ("d") or the square ("s") hides the other instead of printing on it. it: how the word "it" moves, in letters' heights.
// letters: the same for letter i of n. Every verb begins and ends as the mark, so any can follow any, and all can go round for ever.
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const both = (p) => p * p * p * (p * (6 * p - 15) + 10), soft = (p) => p * p * (3 - 2 * p), into = (p) => p * p * p, out = (p) => 1 - (1 - p) ** 3, even = (p) => p;
const over = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;                   // goes a little too far and comes back
const go = (b, from, to, how = both) => how(clamp((b - from) / (to - from)));
const hump = (b, from, to) => Math.sin(Math.PI * clamp((b - from) / (to - from))) ** 2;
const away = (b, from, to, back, home, how = both, how2 = both) => go(b, from, to, how) - go(b, back, home, how2);   // there and back
const shake = (b, from, fast = 3, loss = 4) => b <= from ? 0 : Math.exp(-loss * (b - from)) * Math.sin(TAU * fast * (b - from));
const hit = (b, at, deep = .2, long = .22) => b < at - .001 ? 0 : deep * Math.min(1, (b - at) / .05 + .4) * Math.exp(-(b - at) / long * 2.2) * Math.cos((b - at) / long * 3.6);   // the give of a landing
// A jump: it crouches, is long in the air where it is fast, and gives when it lands.
const leap = (b, from, to, high, deep = .2) => { const q = clamp((b - from) / (to - from)), air = q > 0 && q < 1;
  return { y: high * 4 * q * (1 - q), k: 1 - deep * hump(b, from - .22, from + .02) + (air ? Math.min(.22, high * .22) * Math.abs(1 - 2 * q) * Math.min(1, q * 9, (1 - q) * 9) : 0) - hit(b, to, deep) }; };
// A square goes over its corners: q quarters to the right (or, below nought, to the left). A small q is a tilt.
const roll = (q) => { const m = Math.sign(q), a = Math.abs(q), n = Math.floor(a), r = (a - n) * Math.PI / 2; return { x: m * (n + .5 - .5 * Math.cos(r) + .5 * Math.sin(r)), turn: q }; };
const add = (...all) => all.reduce((sum, a) => ({ ...sum, ...a, x: (sum.x || 0) + (a.x || 0), y: (sum.y || 0) + (a.y || 0), turn: (sum.turn || 0) + (a.turn || 0), k: (sum.k || 1) * (a.k || 1) }), {});
// The mark, in units: a disc a ninth larger than the square, or it would look smaller, set into its side by a quarter.
const R = .545, DX = -.37, SX = .415, TOP = 2 * R, WIDE = 3.6, ONTO = DX - SX;      // WIDE: a cell. ONTO: how far the square goes to stand on the disc.
const leave = (b, from, mid, to, far = 3.1) => b < mid ? far * go(b, from, mid, into) : -far * (1 - go(b, mid, to, out));   // out on the right, in on the left

// ---- The verbs: what is written, how many beats (1, 2 or 4), what one hears and at which beats, what the two do. ----
// A new one is one line. The disc jumps for joy and the square leans away:
//   verb("cheers", 2, { rubber: [.8] }, (b) => ({ d: leap(b, .3, .8, .5), s: roll(.1 * hump(b, .4, 1.2)) })),
const verb = (word, beats, sound, act) => ({ word, beats, sound, act });
const VERBS = [
  verb("collects", 2, { paper: [.1, .85], box: [1.14] }, (b) => ({
    d: { x: -2.4 * go(b, .05, .6, into) + 2.4 * go(b, .8, 1.2, out) + .12 * shake(b, 1.2, 1.4, 5), k: 1 + .12 * hump(b, .1, .6) + .16 * hump(b, .8, 1.2) - hit(b, 1.12, .12) },
    s: add(roll(.16 * hump(b, 1.08, 1.6)), { x: .1 * hump(b, 1.08, 1.7) }),
  })),
  verb("carries", 4, { rubber: [.32], wood: [.8], paper: [1.2, 2.2], box: [3.68] }, (b) => {
    const up = go(b, .3, .75),
      down = go(b, 3.2, 3.63),
      on = up - down,
      x = leave(b, 1, 2.05, 3.15),
      lag = -.1 * hump(b, 1, 2.05) + .13 * hump(b, 2.1, 3.2) + .03 * shake(b, 3.1, 1.2, 3),
      a = leap(b, .3, .8, .55),
      z = leap(b, 3.2, 3.68, .3);
    return {
      d: { x: x - .12 * hump(b, .75, 1.15), k: 1 - hit(b, .8, .16) - .1 * hump(b, 3.1, 3.4) },
      s: { x: x - .12 * hump(b, .75, 1.15) + ONTO * on + lag * .6, y: TOP * on + a.y + z.y - (b > .8 && b < 3.1 ? TOP * hit(b, .8, .16) : 0), turn: lag, k: (b < 2 ? a : z).k },
    };
  }),
  verb("meets a dog", 4, { rubber: [1.3], paper: [1.65], tap: [1.62, 1.72, 1.8] }, (b) => {
    const bark = 1.3, a = leap(b, bark, bark + .3, .42, 0), c = leap(b, bark + .06, bark + .4, .34, 0), stiff = .05 * hump(b, .2, 1.6);
    return {
      d: { x: -.35 * go(b, .3, 1.2, soft) - 3 * go(b, bark + .42, bark + .95, into) + 3.35 * go(b, 2.9, 3.8), y: c.y, k: 1 + stiff + .12 * hump(b, bark, bark + .3) - .12 * hump(b, bark + .42, bark + 1) },
      s: { x: -.35 * go(b, .3, 1.2, soft) - 3.6 * go(b, bark + .3, bark + .8, into) + 3.95 * go(b, 2.8, 3.7), y: a.y, k: 1 + stiff, turn: -.1 * hump(b, bark + .25, bark + .9) },
      letters: (i) => ({ y: .22 * Math.sin(Math.PI * clamp((b - bark - .012 * i) / .3)) }),
    };
  }),
  verb("loses it", 4, { paper: [.3], breath: [1.95], box: [3.75] }, (b) => {
    const x = 3 * go(b, .25, .95, into) - 3 * go(b, 3.25, 3.8, out);
    return {
      d: { x: -.75 * go(b, .1, .7, soft) + .95 * go(b, 1.15, 1.45) - .2 * go(b, 3, 3.6), k: 1 + .07 * go(b, 1.5, 1.6) - .16 * go(b, 1.9, 2.6, soft) + .09 * go(b, 3.2, 3.5) },
      s: { x },
      it: { x: x * 2.6 },
    };
  }),
  verb("looks for it", 4, { wood: [.9, 1.7, 2.4] }, (b) => {
    const hid = away(b, .05, .3, 3.6, 3.95),
      x = -.55 * go(b, .5, .9) + 1.1 * go(b, 1.15, 1.7) - .55 * go(b, 2.05, 2.5) + .3 * hump(b, 2.7, 3.1);
    return {
      d: { x: x + .2 * hid, k: 1 - .07 * hump(b, .85, 1.15) - .07 * hump(b, 1.65, 2) },
      s: { x: x + (ONTO + .2) * hid, y: .045 * hid },
      cover: hid > 0 ? { d: go(b, .14, .2, even) - go(b, 3.72, 3.78, even) } : null,
    };
  }),
  verb("finds it", 2, { paper: [.3], box: [1.1], wood: [1.66, 1.72] }, (b) => {
    const x = 2.6 * go(b, 0, .3, out) - 2.6 * go(b, .72, 1.12), j = leap(b, 1.28, 1.72, .5), q = leap(b, 1.22, 1.66, .5);
    return {
      d: { x: -.15 * hump(b, 0, .4) + .75 * go(b, .28, .7) - .75 * go(b, .72, 1.12), ...q },
      s: { x, ...j, turn: -.12 * hump(b, .74, 1.16) },
      it: { x: x * 2.6, y: j.y * .5 },
    };
  }),
  verb("apologises", 4, { box: [.6], tap: [1.15, 1.5], breath: [1.6], wood: [3.3] }, (b) => {
    const q = go(b, .15, .6) - go(b, 2.75, 3.3);
    return {
      s: add(roll(q), { x: -.3 * q, k: 1 - (b < 2 ? hit(b, .6, .08) : hit(b, 3.3, .08)) }),
      d: { x: .55 * go(b, .75, 1.15) + .3 * go(b, 1.25, 1.5) - .85 * go(b, 2.7, 3.25) - .3 * q, k: 1 - .3 * away(b, 1.5, 1.8, 2.45, 2.8) },
    };
  }),
  verb("knocks", 2, { wood: [.45, .75, 1.05] }, (b) => {
    const at = [.45, .75, 1.05];
    let x = -.42 * away(b, .05, .33, .33, .45, both, into), s = 0;
    for (const h of at) s += .06 * shake(b, h, 2.6, 7);
    for (const h of at.slice(1)) x -= .3 * Math.sin(Math.PI * clamp((b - h + .3) / .3)) ** .8;
    return {
      d: { x, k: 1 + at.reduce((k, h) => k + hit(b, h, .1, .14), 0) },
      s: { x: s, turn: s * .3 },
      letters: () => ({ y: -at.reduce((y, h) => y + hit(b, h, .06, .12), 0) }),
    };
  }),
  verb("waits", 4, { tap: [1.5, 1.9], breath: [2.05] }, (b) => ({
    s: roll(.075 * (hump(b, 1.2, 1.5) + hump(b, 1.6, 1.9)) + .075 * hump(b, 2.9, 3.2)),
    d: { k: 1 - .11 * away(b, 2, 2.7, 3.3, 3.8, soft, soft) },
  })),
  verb("tries next door", 4, { paper: [.4], box: [1.1] }, (b) => {
    const x = WIDE * away(b, .35, 1.15, 2.85, 3.65);
    return {
      s: { x },
      d: { x: -.25 * hump(b, 0, .42) + .4 * hump(b, .3, .9), k: 1 - .1 * hump(b, 0, .4) - .12 * away(b, 1.4, 1.9, 2.5, 3, soft, soft) },
    };
  }),
  verb("takes one in", 4, { rubber: [.25], box: [1.12] }, (b) => {
    const up = away(b, .3, .7, 3.35, 3.75),
      x = -WIDE * (1 - away(b, .35, 1.15, 2.85, 3.65)),
      j = leap(b, .2, .75, .5),
      z = leap(b, 3.3, 3.75, .12);
    return {
      s: { x: .16 * up, y: up * 1.012 + j.y + z.y, k: (b < 2 ? j : z).k, turn: .05 * up + .04 * shake(b, 1.15, 1.6, 2.5) },
      more: [{ s: true, x: SX + x }],
      d: { x: -.12 * hump(b, .5, 1.6), k: 1 + .1 * hump(b, .5, 1.3) },
    };
  }),
  verb("queues", 2, { tap: [.35, .75, 1.35, 1.75] }, (b) => {
    const p = b % 1, step = (f) => go(p, f, f + .3) - p;
    return {
      d: { x: .42 * step(.42), k: 1 + .1 * hump(p, .42, .75) },
      s: { x: .42 * step(.05), k: 1 + .1 * hump(p, .05, .4) },
      letters: (i, m) => ({ x: .16 * (go(p, .05 + .5 * (1 - i / m), .3 + .5 * (1 - i / m)) - p) }),
    };
  }),
  verb("sleeps", 4, { breath: [.3, 2.3] }, (b) => {
    const lie = away(b, 0, .6, 3.6, 3.95), air = .035 * Math.sin(TAU * b / 2 - 1) * lie;
    return {
      s: add(roll(-.17 * lie), { x: .13 * lie, k: 1 + air * .5 }),
      d: { k: 1 - .13 * lie + air },
      letters: (i, n) => ({ y: .05 * lie * Math.sin(TAU * (b / 2 - i / n * .6)) }),
    };
  }),
  verb("bounces", 1, { rubber: [.74] }, (b) => {
    const j = leap(b, .21, .74, .9, .26);
    return {
      d: j,
      s: { k: 1 - hit(b, .74, .08, .2) },
      letters: (i, n) => ({ y: .2 * Math.sin(Math.PI * clamp((b - .2 - i * .05) / .4)) }),
    };
  }),
  verb("stacks", 2, { rubber: [.2], wood: [.68, 1.7] }, (b) => {
    const up = away(b, .25, .62, 1.35, 1.66), a = leap(b, .2, .68, .4), z = leap(b, 1.32, 1.7, .3);
    return {
      d: { x: -ONTO * up, y: up + a.y + z.y - (b < 1.4 ? hit(b, .68, .12) : 0), k: (b < 1.05 ? a : z).k },
      s: { k: 1 - hit(b, .68, .12) },
    };
  }),
  verb("drops it", 2, { rubber: [.12], box: [1.15, 1.5] }, (b) => {
    const up = go(b, .2, .52), off = go(b, .8, 1.15, into), a = leap(b, .22, .56, .35, .12), back = leap(b, 1.15, 1.5, .16, .16);
    return {
      s: { x: ONTO * (up - go(b, .72, 1.15, soft)), y: TOP * (up - off) + a.y + back.y, turn: go(b, .78, 1.15), k: b < 1 ? a.k : back.k },
      d: { x: -.12 * hump(b, .6, 1.1), k: 1 + .1 * hump(b, 1.1, 1.5) },
      it: { y: -.2 * go(b, .8, 1.15, into) + .2 * go(b, 1.6, 1.95), turn: .3 * go(b, .8, 1.15, into) - .3 * go(b, 1.6, 1.95) },
    };
  }),
  verb("turns it over", 2, { paper: [.4], box: [1.15] }, (b) => {
    const j = leap(b, .35, 1.15, .75), q = 2 * go(b, .35, 1.12);
    return {
      s: { ...j, turn: q },
      d: { x: -.1 * hump(b, .3, 1.2), k: 1 - .14 * hump(b, .3, 1.2) },
      it: { turn: 2 * go(b, .35, 1.12) + 2 * go(b, 1.45, 1.9) },
    };
  }),
  verb("opens it", 2, { paper: [.2], box: [1.75] }, (b) => {
    const up = away(b, .15, .5, 1.45, 1.8, over);
    return up === 0 ? {} : {
      s: { half: "bottom" },
      more: [{ s: true, half: "top", x: SX + .3 * up, y: .5 * up, turn: .22 * up }],
      d: { x: .32 * away(b, .5, .85, 1.2, 1.5), k: 1 + .12 * hump(b, .5, 1.5) },
    };
  }),
  verb("shares", 2, { paper: [.15], tap: [.12], wood: [.62, 1.9] }, (b) => {
    const p = away(b, .1, .62, 1.38, 1.9);
    if (p === 0) return {};
    const A = -.7,
      B = .7,
      d1 = { x: (A - DX) * p, half: "left" },
      d2 = { d: true, x: mix(DX, B, p), half: "right" },
      s1 = { x: (A - SX) * p, half: "right" },
      s2 = { s: true, x: mix(SX, B, p), half: "left" };
    return { d: d1, s: s1, more: [d2, s2] };
  }),
  verb("hides", 2, { paper: [.15], tap: [1] }, (b) => {
    const hid = away(b, .1, .4, 1.6, 1.92), x = -.62 * hump(b, .75, 1.3);
    return {
      d: { x: (-ONTO) * hid + x * hid, k: 1 - .09 * hid },
      cover: { s: go(b, .22, .28, even) - go(b, 1.74, 1.8, even) },
    };
  }),
  verb("swaps", 2, { paper: [.2], wood: [.6, 1.6] }, (b) => {
    const p = away(b, .15, .6, 1.15, 1.6, over, over);
    return { d: { x: -2 * DX * p }, s: { x: -2 * SX * p } };
  }),
  verb("weighs it", 4, { wood: [.5, 1.5, 2.5] }, (b) => {
    const w = away(b, .1, .6, 3.4, 3.9), q = .34 * Math.cos(TAU * .5 * (b - .4)) * Math.exp(-(b - .4) * .75) * w;
    return { d: { x: -.16 * w, y: .42 * w - q }, s: { x: .2 * w, y: .42 * w + q }, it: { y: q * .5 } };
  }),
  verb("posts it", 2, { paper: [.4], rubber: [.82], box: [1.45] }, (b) => {
    const flat = away(b, .1, .4, 1.55, 1.9), x = leave(b, .45, .9, 1.45, 3.6), j = leap(b, .82, 1.4, .7);
    return {
      s: { x, k: 1 - .6 * flat },
      d: { x: -.12 * hump(b, .3, .8), ...j },
      it: { x: 6 * away(b, .45, .9, 1.45, 1.8, into, out) },
    };
  }),
  verb("trips", 2, { box: [.42], rubber: [.86], wood: [1.7] }, (b) => {
    const f = leap(b, .42, .86, .95, 0), z = leap(b, 1.28, 1.7, .85);
    return {
      d: { x: -.5 * away(b, 0, .25, .25, .42, both, into) + 1.62 * go(b, .42, .86, even) - 1.62 * go(b, 1.28, 1.7, even), y: f.y + z.y, k: 1 - .27 * away(b, .86, .9, 1.05, 1.3, even) + (b > 1.05 ? z.k - 1 : f.k - 1) },
      s: roll(.09 * hump(b, .38, .75)),
      letters: (i, n) => ({ turn: .22 * away(b, .42 + .03 * i, .62 + .03 * i, 1.5, 1.8), y: -.03 * i * away(b, .42, .8, 1.5, 1.8) }),
    };
  }),
  verb("climbs stairs", 4, { tap: [.5, 1, 1.5, 2], wood: [3.45] }, (b) => {
    const step = (f) => { let x = 0, y = 0, k = 1; for (let n = 0; n < 4; n++) { const at = f + n * .55, j = leap(b, at, at + .32, .14, .12); x += .3 * go(b, at, at + .32, soft); y += .3 * go(b, at, at + .22, out) + j.y; k *= j.k; } return { x: x - .75 * go(b, 0, .3), y, k }; };
    const f = go(b, 3, 3.45, into),
      back = (a, l) => ({ x: a.x - .45 * go(b, 3, 3.45), y: a.y * (1 - go(b, 3 + l, 3.42 + l, into)), k: a.k - hit(b, 3.42 + l, .2) });
    return {
      s: back(step(.25), .12),
      d: back(step(.5), 0),
      letters: (i, n) => ({ y: .05 * i * away(b, .3 + i * .15, .5 + i * .15, 3, 3.4) }),
    };
  }),
  verb("goes round", 2, { paper: [.3], wood: [1.8] }, (b) => {
    const a = TAU * go(b, .05, 1.8, soft), up = .42 * away(b, .05, .5, 1.35, 1.8), r = (SX - DX) / 2, m = (SX + DX) / 2;
    return {
      d: { x: m - r * Math.cos(a) - DX, y: up + r * Math.sin(a) },
      s: { x: m + r * Math.cos(a) - SX, y: up - r * Math.sin(a) },
    };
  }),
  verb("reverses", 2, { chime: [.2, .6, 1] }, (b) => {
    let x = 0;
    for (const f of [.1, .5, .9]) x -= .3 * go(b, f, f + .25);
    x += .9 * go(b, 1.4, 1.85);
    const t = -.05 * hump(b, 1.4, 1.75);
    return { d: { x }, s: add({ x }, roll(t)) };
  }),
  verb("returns it", 4, { paper: [.5, 2.2], box: [3] }, (b) => {
    const p = clamp((b - .4) / 2.6),
      a = TAU * p,
      x = 1.7 * (1 - Math.cos(a)) * (p > 0 && p < 1 ? 1 : 0),
      y = .75 * Math.sin(a / 2) ** 2 + .25 * Math.sin(a);
    return {
      s: { x, y: Math.max(0, y), turn: 4 * go(b, .4, 3, soft), k: 1 - hit(b, 3, .14) },
      d: { x: -.3 * hump(b, .05, .6) - .1 * hump(b, 2.9, 3.4), k: 1 + .1 * hump(b, .3, .8) },
      it: { x: x * 1.6 },
    };
  }),
  verb("shivers", 1, { tap: [.25, .4, .55, .7] }, (b) => {
    const q = .028 * Math.sin(TAU * 7 * b) * hump(b, 0, 1) ** .5;
    return {
      d: { x: q + .05 * hump(b, 0, 1), k: 1 - .06 * hump(b, 0, 1) },
      s: { x: -q - .05 * hump(b, 0, 1), k: 1 - .06 * hump(b, 0, 1) },
      letters: (i) => ({ x: q * (i % 2 ? .8 : -.8) }),
    };
  }),
  verb("counts", 2, { wood: [.5, 1.3], box: [.9, 1.7] }, (b) => ({
    d: add(leap(b, .22, .5, .3, .14), leap(b, 1.02, 1.3, .3, .14)),
    s: add(leap(b, .62, .9, .3, .14), leap(b, 1.42, 1.7, .3, .14)),
    letters: (i, n) => ({ y: .16 * Math.sin(Math.PI * clamp((b - .3 - i / n * 1.2) / .24)) }),
  })),
  verb("balances", 4, { rubber: [.2], wood: [.7, 3.75] }, (b) => {
    const up = away(b, .15, .65, 3.2, 3.75),
      w = (.07 * Math.sin(TAU * .7 * b) + .05 * Math.sin(TAU * 1.13 * b)) * away(b, .7, 1, 2.9, 3.2),
      a = leap(b, .24, .72, .4),
      z = leap(b, 3.2, 3.72, .2);
    return {
      s: { x: ONTO * up + w * 1.4, y: TOP * up + a.y + z.y, turn: .5 * up + w, k: (b < 1 ? a : b > 3 ? z : { k: 1 }).k },
      d: { x: -w * 1.2 + .1 * up, k: 1 - .04 * up },
    };
  }),
  verb("nods", 2, { wood: [.45, 1.05] }, (b) => {
    const n = hump(b, .15, .65) + hump(b, .75, 1.25);
    return {
      s: roll(-.11 * n),
      d: { k: 1 - .16 * (hump(b, .25, .75) + hump(b, .85, 1.35)) },
      letters: () => ({ turn: -.03 * n }),
    };
  }),
  verb("parks", 4, { tap: [.6, 1.35, 2.05], wood: [3] }, (b) => {
    const x = .75 * go(b, .1, .6) - 1.2 * go(b, .85, 1.35) + .75 * go(b, 1.6, 2.05) - .4 * go(b, 2.25, 2.6) + .1 * go(b, 2.75, 3),
      t = -.05 * hump(b, .5, .85) + .06 * hump(b, 1.25, 1.65) - .05 * hump(b, 1.95, 2.3);
    return { d: { x }, s: add({ x }, roll(t)) };
  }),
  verb("rolls", 2, { box: [.5, .9, 1.2, 1.7] }, (b) => {
    const q = 4 * go(b, 0, 1.9, soft),
      gone = q > 2 ? 4 : 0,
      r = roll(q),
      at = (x) => ({ d: { x: q - x }, s: { ...r, x: r.x - x } }),
      a = at(gone),
      c = at(4 - gone);
    return { ...a, more: [{ d: true, x: DX + c.d.x }, { ...c.s, s: true, x: SX + c.s.x }] };
  }),
  verb("leans", 2, { rubber: [.8], wood: [1.75] }, (b) => {
    const p = away(b, .15, .8, 1.3, 1.75, over);
    return { s: add(roll(-.16 * p), { x: .1 * p }), d: { x: -.12 * p, k: 1 + .1 * p } };
  }),
  verb("insists", 4, { box: [.7, 1.6], wood: [3.4] }, (b) => {
    const push = (f) => away(b, f, f + .2, f + .2, f + .5, into, soft);
    return {
      d: { x: -.3 * hump(b, .05, .5) + .1 * hump(b, .4, .8) - .55 * hump(b, .9, 1.55) + .62 * go(b, 1.5, 1.75, out) - .62 * go(b, 2.7, 3.4), k: 1 + .1 * hump(b, .4, .8) + .16 * hump(b, 1.45, 1.9) },
      s: add({ x: .62 * go(b, 1.55, 1.95, out) - .62 * go(b, 2.7, 3.4) }, roll(.1 * hump(b, 1.52, 2))),
    };
  }),
  verb("rings", 1, { chime: [.05, .48] }, (b) => {
    const e = hump(b, .02, .42) + hump(b, .46, .86), q = Math.sin(TAU * 6 * b) * e;
    return { d: { x: .07 * q, y: .1 * e }, s: { x: -.03 * q, y: .05 * e }, letters: () => ({ turn: .02 * q }) };
  }),
  verb("stamps", 2, { box: [.64], wood: [1.75] }, (b) => {
    const on = away(b, .2, .56, 1.25, 1.75), a = leap(b, .22, .64, .85, .16);
    return {
      d: { x: -ONTO * on, y: b < .64 ? a.y : .7 * Math.sin(Math.PI * go(b, 1.15, 1.75, soft)), k: a.k },
      s: { k: 1 - hit(b, .64, .2) },
      letters: () => ({ y: -hit(b, .64, .1, .2) }),
    };
  }),
  verb("hurries", 2, { tap: [.2, .4, .6], paper: [.7] }, (b) => {
    const x = leave(b, .62, .95, 1.4, 3.3),
      h = (l) => { let y = 0; for (const f of [.05, .25, .45]) y += .13 * Math.sin(Math.PI * clamp((b - f - l) / .18)); return y; };
    return {
      d: { x, y: h(0), k: 1 - .2 * hump(b, .62, 1.2) },
      s: { x: x * 1.02, y: h(.09), turn: .09 * hump(b, .6, .95) - .1 * hump(b, .95, 1.6), k: 1 - .2 * hump(b, .62, 1.2) },
    };
  }),
  verb("sends it", 2, { box: [.42], paper: [.5, 1.5] }, (b) => {
    const x = 3.3 * go(b, .4, .85, into) - 3.3 * go(b, 1.5, 1.9, out);
    return {
      d: { x: -.45 * away(b, .02, .3, .3, .44, both, into) + .18 * hump(b, .42, .8), k: 1 + .12 * hump(b, .42, .7) },
      s: { x, y: .5 * hump(b, .42, 1.1), turn: go(b, .42, .9) + go(b, 1.45, 1.9) },
      it: { x: x * 2.2, y: .2 * hump(b, .42, 1.1) },
    };
  }),
];
if (VERBS.length !== 40) throw Error(`${VERBS.length} verbs: seven rows of seven cells, less three rows of three, are forty`);
for (const { word, beats, act } of VERBS) for (const b of [0, beats]) { const p = act(b); for (const a of [p.d || {}, p.s || {}]) if (Math.hypot(a.x || 0, a.y || 0, (a.turn || 0) % 1, (a.k || 1) - 1) > .025) throw Error(`"${word}" is not the mark at beat ${b}: ${JSON.stringify(a)}`); }
const by = Object.fromEntries(VERBS.map((v) => [v.word, v]));
// Three more, for the middle of the sheet.
const MARK = { word: "is a courier", beats: 1, act: () => ({}), sound: {} };
const ALONE = { word: "does forty things", beats: 1, act: (b) => ({ d: leap(b % 2, .22, .54, .14, .1), s: null }) };
const LANDS = 2.7, ALSO = 3.9, BACK = 7.35, LAST = "between 8 and 6";                   // beats from its start: the square is there, the second line comes, all goes back
const coming = (b) => { const three = [[1, 1.55], [1.62, 2.12], [2.2, LANDS]].map(([f, t]) => go(b, f, t, soft)), q = three.reduce((n, p) => n + p) / 3; return [3 * (1 - q), q, three.reduce((n, p) => n + 4 * p * (1 - p), 0)]; };   // over three corners
const ARRIVES = { word: "arrives", beats: 8, sound: { box: [1.55, 2.12], wood: [LANDS + .5, ALSO + .62] }, act: (b) => { const r = roll(coming(b)[0]), j = leap(b, LANDS + .06, LANDS + .5, .3);
  return { s: b < .95 ? null : { x: r.x, turn: r.turn, k: 1 - hit(b, LANDS, .07) }, d: { ...j, x: -.07 * hump(b, LANDS - .04, LANDS + .5) } }; } };

// ---- The film: which verb, from which of its beats to which. ----
const SHOTS = [[MARK, 0, 3, 0], [by["collects"], 0, 2, 0], [by["carries"], 0, 3.5, 0], [by["meets a dog"], 0, 2.5, 0], [by["loses it"], 0, 2.5, 1], [by["looks for it"], 0, 2.5, 1], [by["finds it"], .25, 1.75, 1], [by["apologises"], 0, 2.5, 1],
  [by["knocks"], 0, 1.5, 0], [by["waits"], 0, 2.5, 0], [by["tries next door"], 0, 1, 0], [by["takes one in"], .5, 1.5, 1], [by["shares"], 0, 1.5, 1], [by["drops it"], .5, 1.25, 0], [by["trips"], 0, 1, 0], [by["rings"], 0, .75, 0], [by["sends it"], 0, 1, 0]];
let sum = 0; const CUTS = SHOTS.map(([verb, a, z, paper]) => { const from = sum; sum += z - a; return { verb, a, from, to: sum, paper }; });
const PULL = sum, SECOND = PULL + 2, HOME = SECOND + 5.25, IN = SECOND + 7;   // the first ring, the second, all are the mark again, the way in
const WAVE = 2.4;                                                                       // beats between the corners and the middle

// ---- The sheet ----
const W = 1080, canvas = document.getElementById("sheet"), g = canvas.getContext("2d"), inks = new OffscreenCanvas(W, W), q = inks.getContext("2d");
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const INK = `rgb(${hex(DISC).map((v, i) => Math.round(v * hex(SQUARE)[i] / 255))})`;    // both inks on top of each other: the overlap, and all the type
// The layout of a frame, a cell and the middle, in parts of its side.
const UNIT = 1 / WIDE, FLOOR = .725, LINE = .93, LEFT = .058, SIZE = .118, SMALL = .129, HIGH = .14;

const part = (kind, a, box) => { if (!a) return; const [X, Y, size] = box, u = size * UNIT, k = a.k || 1, r = (a.turn || 0) * Math.PI / 2, hw = (kind === "d" ? R : .5) / k, hh = (kind === "d" ? R : .5) * k;
  const low = kind === "d" ? Math.hypot(hw * Math.sin(r), hh * Math.cos(r)) : hw * Math.abs(Math.sin(r)) + hh * Math.abs(Math.cos(r));
  q.save(); q.translate(X + size / 2 + a.x * u, Y + size * FLOOR - ((a.y || 0) + low) * u); q.rotate(r); q.scale(u, u); q.beginPath();
  if (a.half) { const h = a.half; if (kind === "d") q.ellipse(0, 0, hw, hh, 0, h === "left" ? Math.PI / 2 : -Math.PI / 2, h === "left" ? Math.PI * 1.5 : Math.PI / 2); else q.rect(h === "right" ? 0 : -hw, h === "bottom" ? 0 : -hh, h === "left" || h === "right" ? hw : 2 * hw, h === "top" || h === "bottom" ? hh : 2 * hh); }
  else if (kind === "d") q.ellipse(0, 0, hw, hh, 0, 0, TAU); else q.rect(-hw, -hh, 2 * hw, 2 * hh);
  q.fillStyle = kind === "d" ? DISC : SQUARE; q.fill(); q.restore(); };

const shapes = (verb, b, box) => { const pose = verb.act(b), d = pose.d === null ? null : { ...pose.d, x: DX + (pose.d?.x || 0) }, s = pose.s === null ? null : { ...pose.s, x: SX + (pose.s?.x || 0) }, more = pose.more || [];
  q.save(); q.beginPath(); q.rect(...box.slice(0, 2), box[2], box[2]); q.clip();
  part("s", s, box); for (const m of more) if (m.s) part("s", m, box);
  q.globalCompositeOperation = "multiply"; part("d", d, box); for (const m of more) if (m.d) part("d", m, box); q.globalCompositeOperation = "source-over";
  if (pose.cover) for (const c of ["d", "s"]) if (pose.cover[c] > 0) { q.globalAlpha = pose.cover[c]; part(c, c === "d" ? d : s, box); }
  q.restore(); return pose; };

const widths = new Map(), font = (c, px) => { c.font = `700 ${px}px "${FONT}"`; c.letterSpacing = `${-.035 * px}px`; };
const places = (text) => { if (!widths.has(text)) { g.save(); font(g, 200); widths.set(text, [...text].map((c, i) => (g.measureText(text.slice(0, i + 1)).width - g.measureText(c).width) / 200)); g.restore(); } return widths.get(text); };
const ends = (text) => { places(text); g.save(); font(g, 200); const w = g.measureText(text).width / 200; g.restore(); return w; };
const write = (text, x, y, px, pose = {}, cell) => stage.says(text, () => { g.save(); if (cell) { g.beginPath(); g.rect(...cell, cell[2]); g.clip(); } set(text, x, y, px, pose); g.restore(); });
const set = (text, x, y, px, pose) => { font(g, px); g.fillStyle = INK; const { it, letters } = pose, cut = it && text.includes(" it") ? text.indexOf(" it") + 1 : -1;
  if (!letters && cut < 0) return void g.fillText(text, x, y);
  const at = places(text), n = text.length, put = (piece, i, m) => { const w = g.measureText(piece).width / 2, h = .26 * px; g.save(); g.translate(x + at[i] * px + w + (m.x || 0) * px, y - h - (m.y || 0) * px); g.rotate((m.turn || 0) * Math.PI / 2); g.fillText(piece, -w, h); g.restore(); };
  if (letters) return void [...text].forEach((c, i) => c === " " || put(c, i, letters(i, n)));
  g.fillText(text.slice(0, cut), x, y); put("it", cut, it); if (cut + 2 < n) g.fillText(text.slice(cut + 2), x + at[cut + 2] * px, y); };

// Forty cells round the middle, in the order of the table; far: 0 in the corners, 1 next to the middle.
const CELLS = []; for (let row = 0; row < 7; row++) for (let col = 0; col < 7; col++) if (Math.max(Math.abs(row - 3), Math.abs(col - 3)) > 1) CELLS.push({ row, col, lag: WAVE * (1 - Math.hypot(row - 3, col - 3) / Math.hypot(3, 3)) });
CELLS[10].lag = CELLS[9].lag;                                                          // what goes out at one door comes in at the next

const middle = (t) => { if (t < PULL) { const c = CUTS.find((c) => t < c.to - 1e-6); return { verb: c.verb, b: t - c.from + c.a, paper: c.paper }; } return t < IN ? { verb: ALONE, b: t - PULL, paper: 0 } : { verb: ARRIVES, b: t - IN, paper: 0 }; };

stage.draw((time) => {
  const t = (Math.round(time * 600) / 600 + 1e-6) / BEAT;
  q.clearRect(0, 0, W, W);
  // How many cells the frame is wide: 3, 5, 7, and 3 again.
  const wide = 3 + 2 * go(t, PULL, PULL + .7) + 2 * go(t, SECOND, SECOND + .7) - 4 * go(t, IN, IN + 1.2), cell = W / wide, x0 = W / 2 - 3.5 * cell, now = middle(t), box = [x0 + 2 * cell, x0 + 2 * cell, 3 * cell];
  g.fillStyle = GROUND[now.paper]; g.fillRect(0, 0, W, W);
  const words = [];                                                                      // set last, over the shapes: the type is printed too
  if (t > PULL) CELLS.forEach(({ row, col, ring, lag }, i) => { const x = x0 + col * cell, y = x0 + row * cell; if (x >= W || y >= W || x + cell <= 0 || y + cell <= 0) return;
    const v = VERBS[i], left = t - HOME - lag, b = left >= 0 ? 0 : ((left % v.beats) + v.beats) % v.beats, paper = Math.max(Math.abs(row - 3), Math.abs(col - 3)) % 2 ? 0 : 1;
    g.fillStyle = ((row + col) % 2 ? GROUND : LIGHT)[paper]; g.fillRect(x, y, cell + 1, cell + 1); words.push([v.word, x + LEFT * cell, y + LINE * cell, SMALL * cell, shapes(v, b, [x, y, cell]), [x, y, cell]]); });
  if (t > PULL) { g.fillStyle = GROUND[now.paper]; g.fillRect(...box, box[2]); }
  const [X, Y, S] = box, up = now.verb === ARRIVES ? .13 * (go(now.b, ALSO, ALSO + .3, out) - go(now.b, BACK, BACK + .6)) : 0, toss = now.verb === ARRIVES ? .06 * Math.sin(Math.PI * go(now.b, ALSO + .05, ALSO + .62, even)) : 0;
  const pose = shapes(now.verb, now.b, [X, Y - (up + toss) * S, S]);
  g.drawImage(inks, 0, 0); for (const w of words) write(...w);
  write(NAME, X + LEFT * S, Y + HIGH * S, SIZE * S); write(now.verb.word, X + LEFT * S, Y + (LINE - up) * S, SIZE * S, pose);
  if (now.verb === ARRIVES) { const b = now.b, px = SIZE * S, dot = .15 * px, end = (text) => X + LEFT * S + ends(text) * px + .03 * px, hop = go(b, ALSO + .35, ALSO + .85, soft);
    if (up > 0) write(LAST, X + LEFT * S, Y + (LINE + .13 - up) * S, px);
    if (b > .95) { const [, q, land] = coming(b), x = mix(end("arrives"), end(LAST), hop) + (1 - q) * .75 * S, y = Y + mix(LINE - up, LINE + .13 - up, hop) * S - (Math.sin(Math.PI * hop) * .1 + land * .05) * S; g.fillStyle = SQUARE; g.fillRect(x, y - dot, dot, dot); } }
});
