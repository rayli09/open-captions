const W = 1920, H = 1080, BEAT = 10 / 24;
const MUSTARD = "#e2a11c", SHADE = "#c98a12", TEAL = "#1c6f70", LIGHT = "#f1e8d5", BLACK = "#15120f";
const g = document.getElementById("table").getContext("2d");

// ---- Scissors ----
// Every shape is a list of corners. Cutting it again with another seed moves each corner a
// little and bows each edge a little, as a hand does, so no two copies are the same.
const chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
function cut(outlines, seed = 1, rough = .012) {
  const path = new Path2D(); let n = seed * 97;
  for (const corners of outlines) {
    const at = corners.map(([x, y]) => [x + (chance(n++) - .5) * 2 * rough, y + (chance(n++) - .5) * 2 * rough]);
    path.moveTo(...at[0]);
    at.forEach(([x, y], i) => { const [u, v] = at[(i + 1) % at.length], bow = (chance(n++) - .5) * .022; path.quadraticCurveTo((x + u) / 2 + (v - y) * bow, (y + v) / 2 - (u - x) * bow, u, v); });
    path.closePath();
  }
  return path;
}
// The grain of poster paper: fine tooth, and paint that did not dry evenly.
const GRAIN = (() => {
  const N = 1024, c = document.createElement("canvas"); c.width = c.height = N;
  const k = c.getContext("2d"), d = k.createImageData(N, N), field = (size, seed) => (x, y) => {
    const m = N / size, i = Math.floor(x / size), j = Math.floor(y / size), f = (x / size) % 1, h = (y / size) % 1, s = (t) => t * t * (3 - 2 * t), v = (a, b) => chance((a % m) * 57 + (b % m) * 131 + seed);
    return mix(mix(v(i, j), v(i + 1, j), s(f)), mix(v(i, j + 1), v(i + 1, j + 1), s(f)), s(h));
  };
  const broad = field(256, 5), mid = field(64, 9), fine = field(4, 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = (broad(x, y) - .5) * .32 + (mid(x, y) - .5) * .16 + (fine(x, y) - .5) * .28 + (chance(x * 3.1 + y * 977.3) - .5) * .5, i = 4 * (y * N + x);
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v > 0 ? 255 : 0; d.data[i + 3] = Math.abs(v) * 62;
  }
  k.putImageData(d, 0, 0); return c;
})();
const grain = g.createPattern(GRAIN, "repeat");
// Lay a cut piece on the table: its shadow, its colour, its grain and the pale edge of the card.
function lay(path, colour, { x = 0, y = 0, size = 1, wide = size, turn = 0, seed = 1, lift = 5 } = {}) {
  g.save(); g.translate(x, y); g.rotate(turn * Math.PI / 180); g.scale(wide, size);
  g.fillStyle = colour;
  if (lift) { g.shadowColor = "rgba(24,12,0,.42)"; g.shadowBlur = lift * 1.5; g.shadowOffsetX = lift * .45; g.shadowOffsetY = lift * .8; }
  g.fill(path, "evenodd"); g.shadowColor = "transparent";
  grain.setTransform(new DOMMatrix([1 / wide, 0, 0, 1 / size, chance(seed) * 1024 / wide, chance(seed + .5) * 1024 / size]));
  g.fillStyle = grain; g.globalAlpha = colour === BLACK ? .55 : 1; g.fill(path, "evenodd");
  if (lift) { g.globalAlpha = colour === BLACK ? .2 : .3; g.strokeStyle = LIGHT; g.lineWidth = 1.6 / size; g.stroke(path); }
  g.restore();
}
// A hole: what lies behind, with the shadow of the edge falling in.
function hole(path, colour, { x, y, size, seed = 1, lift = 7 }) {
  lay(path, colour, { x, y, size, seed, lift: 0 });
  g.save(); g.translate(x, y); g.scale(size, size); g.clip(path, "evenodd");
  const round = new Path2D(); round.rect(-9, -9, 18, 18); round.addPath(path);
  g.shadowColor = "rgba(24,12,0,.6)"; g.shadowBlur = lift * 1.6; g.shadowOffsetX = lift * .6; g.shadowOffsetY = lift; g.fillStyle = "#000"; g.fill(round, "evenodd");
  g.restore();
}

// ---- The pieces ----
// A keyhole, which is also somebody: one high, standing on 0,0.
const KEYHOLE = [[...Array(9).keys()].map((i) => { const a = (66 - i * 312 / 8) * Math.PI / 180, r = [.275, .29, .28, .3, .275, .29, .285, .295, .275][i]; return [Math.cos(a) * r, -.71 + Math.sin(a) * r]; }).concat([[-.24, 0], [.25, 0]])];
const BLOCK = [[[0, 0], [1, 0], [1, 1], [0, 1]]];
const KEY = [
  [[1, -.16], [1.13, -.2], [1.26, -.14], [1.32, .01], [1.25, .15], [1.12, .2], [1, .13], [.955, .045], [.3, .05], [.3, .17], [.215, .175], [.21, .11], [.17, .11], [.165, .2], [.06, .19], [.06, .05], [0, .035], [.01, -.045], [.955, -.045]],
  [[1.08, -.07], [1.19, -.06], [1.21, .05], [1.12, .09], [1.05, .03]],
];
const eyeball = (open) => [[[-.5, .02], [-.27, -.2 * open], [.03, -.27 * open], [.3, -.17 * open], [.5, 0], [.26, .19 * open], [-.04, .25 * open], [-.31, .16 * open]]];
const PUPIL = [[...Array(8).keys()].map((i) => [Math.cos(i * .785 + .3) * .5, Math.sin(i * .785 + .3) * .5])];
// Letters cut without a ruler, fourteen high. The O has a keyhole in it.
const LETTERS = {
  O: [[[2, .3], [6.6, 0], [9.6, 3], [10, 9.6], [7.6, 13.7], [2.6, 14], [0, 10.4], [.2, 3.6]], [[5, 2.9], [6.5, 3.6], [6.8, 5.3], [5.9, 6.7], [6.9, 11.1], [3.3, 11], [4.2, 6.7], [3.2, 5.2], [3.6, 3.5]]],
  P: [[[0, .2], [7, 0], [8.9, 2.6], [8.5, 6.6], [6.4, 8.7], [3.5, 8.9], [3.7, 14], [.4, 13.8]], [[3.3, 2.9], [5.5, 2.8], [5.6, 5.6], [3.4, 5.9]]],
  E: [[[0, 0], [7.6, .3], [7.4, 3.1], [3.4, 3.2], [3.4, 5.5], [6.6, 5.3], [6.7, 8.2], [3.5, 8.3], [3.5, 10.9], [7.8, 10.6], [7.6, 14], [.3, 13.7]]],
  N: [[[0, .3], [3, 0], [6.3, 7.4], [6.2, .2], [9.2, 0], [9, 14], [6.2, 13.7], [3, 6.9], [3.2, 14], [.2, 13.8]]],
  S: [[[8, 1.2], [7.4, 4.1], [3.7, 3.2], [3.4, 4.8], [7.6, 6.5], [8.5, 9.6], [7, 13.1], [3, 14], [0, 12.6], [.6, 9.5], [4.8, 10.8], [5.2, 9.4], [1, 7.9], [0, 4.6], [1.6, 1], [5, 0]]],
  C: [[[8.2, 1.6], [7.2, 4.5], [4.6, 3.3], [3.3, 5.6], [3.4, 8.8], [4.8, 10.8], [7.4, 9.5], [8.4, 12.2], [5.2, 14], [1.8, 12.8], [0, 8.6], [.4, 4], [2.4, .6], [5.4, 0]]],
  R: [[[0, 0], [6.8, .2], [8.7, 2.8], [8, 6.4], [6.2, 7.9], [9.2, 13.6], [5.9, 14], [3.6, 8.9], [3.5, 13.9], [.3, 14]], [[3.2, 2.8], [5.5, 3], [5.3, 5.4], [3.3, 5.6]]],
  T: [[[0, .2], [8.8, 0], [8.6, 3.2], [5.9, 3.1], [6.1, 14], [2.9, 13.8], [3.1, 3.3], [.2, 3.4]]],
};
// A word of them; `there` says for each letter how far it is above its place, or null.
function word(text, x, y, high, colour, { squeeze = 1, there = () => 0, lift = 5 } = {}) {
  const unit = high / 14;
  stage.says(text, () => [...text].forEach((letter, i) => {
    const drop = there(i), seed = text.length * 10 + i;
    if (drop !== null) lay(cut(LETTERS[letter], seed, .22), colour, { x, y: y - drop, size: unit, wide: unit * squeeze, turn: (chance(seed) - .5) * 5, seed, lift });
    x += (Math.max(...LETTERS[letter][0].map(([a]) => a)) + 1.3) * unit * squeeze;
  }));
}
const man = (x, y, high, turn = 0, seed = 1, lift = 5) => lay(cut(KEYHOLE, seed), BLACK, { x, y, size: high, turn, seed, lift });
const block = (x, y, w, h, colour, seed, lift = 6) => { const r = 7; lay(cut([[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]], seed, r), colour, { seed, lift }); };
function eye(x, y, wide, open, look, seed = 1, size = .4) {
  if (open <= 0) return;
  const ball = cut(eyeball(open), seed, .02);
  lay(ball, LIGHT, { x, y, size: wide, seed, lift: 3 });
  g.save(); g.translate(x, y); g.scale(wide, wide); g.clip(ball); g.scale(1 / wide, 1 / wide); g.translate(-x, -y);
  lay(cut(PUPIL, seed + 3, .03), BLACK, { x: x + look * wide * .17, y, size: wide * size, lift: 0 }); g.restore();
}
const ground = (colour, seed) => lay(cut(BLOCK, seed, 0), colour, { x: -60, y: -60, size: H + 120, wide: W + 120, seed, lift: 0 });

// ---- Time ----
let now = 0;
// Pieces are pushed in at one speed and stop dead on the beat.
const slid = (beat, long = .8) => clamp((now - beat) / long + 1);
// A few poses, each held: the last that has begun.
const pose = (list) => list.findLast(([at]) => now >= at)?.[1];
// Walking is two poses in turn.
const waddle = (moving) => moving ? (Math.floor(now * 2.5) % 2 ? 8 : -8) : 0;

// ---- The story ----
// The door as it stands in the two middle shots, before he leaves it and after.
const DOOR = [300, -40, 720, 985], SLOT = [850, 735, 250], FLOOR = 945;
function room() { ground(MUSTARD, 3); block(-30, FLOOR, W + 60, 200, SHADE, 8, 0); }
const sign = (x, squeeze = 1) => word("SECRET", x, 90, 128, LIGHT, { squeeze });

// The street: each door's left edge, width, height and colour, and when he reaches it.
const STREET = [[90, 250, 560, TEAL], [530, 280, 660, LIGHT], [990, 240, 500, TEAL], [1390, 270, 700, LIGHT]], REACH = [21, 22.5, 24, 25.5], AWAY = 27, KERB = 900;
const stand = ([x, w]) => x + w + 125;
// Where the first of them is, and whether he is on his way.
function leader(beat) {
  let from = -150, to = from, p = 1;
  [...REACH.map((at, i) => [at, stand(STREET[i])]), [AWAY + 1.2, 2900]].forEach(([at, x], i) => { const start = i ? i < 4 ? at - .6 : AWAY : 20; if (beat >= start) { from = to; to = x; p = clamp((beat - start) / (at - start)); } });
  return { x: mix(from, to, p), moving: p < 1 };
}

// Where the crowd stands, nearest last, and how many of them at each cut.
const CROWD = [...Array(120).keys()].map((i) => ({ x: i < 5 ? [960, 620, 1330, 260, 1700][i] : chance(i * 3.7) * 2060 - 70, y: i < 5 ? 1010 + 30 * (i % 2) : 330 + chance(i * 5.3) * 1000, high: 560 + 160 * chance(i * 7.7), seed: i + 40 }));
const MANY = [[28, 5], [28.5, 11], [29, 24], [29.5, 52], [30, 120]], ALL = 30.5;
// Eyes in the dark: place, width, and when each opens.
const EYES = [[700, 470, 300, 32], [1330, 300, 210, 33], [1190, 770, 250, 33], [310, 760, 200, 34], [330, 220, 230, 34], [1640, 620, 250, 34], [860, 850, 170, 34], [1010, 160, 180, 34],
  ...[...Array(26).keys()].map((i) => [90 + (i % 9) * 218 + chance(i) * 70, 80 + Math.floor(i / 9) * 340 + chance(i + .3) * 210, 80 + chance(i + .6) * 60, 34.5])];
const free = ([x, y, w], i) => EYES.slice(0, i).every(([a, b, c]) => Math.abs(x - a) > (w + c) * .53 || Math.abs(y - b) > (w + c) * .3);

const scene = {
  // A door, a keyhole, and what it says on the door.
  door() {
    room();
    block(720, 150 + (1 - slid(1)) * H, 480, 800, TEAL, 11);
    if (now >= 2) man(1080, 700, 120, 0, 1);
    word("SECRET", 778, 230, 84, LIGHT, { there: (i) => now >= 3 + i * .5 ? 0 : null });
  },

  // Somebody is in there.
  peep() {
    ground(TEAL, 11);
    man(960, 1030, 980, 0, 1, 9);
    const shut = pose([[7, 1], [11.6, .55], [11.8, .12], [12, 0]]), look = pose([[7, -.9], [9, -.9], [10, .9], [11, 0]]);
    g.save(); g.translate(960, 1030); g.scale(980, 980); g.clip(cut(KEYHOLE, 1)); g.scale(1 / 980, 1 / 980); g.translate(-960, -1030);
    eye(960 + (1 - slid(8, .7)) * 560, 336, 440, shut, look, 4); g.restore();
  },

  // It was not a hole at all.
  leaves() {
    room(); block(...DOOR, TEAL, 11); sign(372);
    const [x, y, high] = SLOT, out = clamp((now - 15.4) / .6), walk = clamp((now - 18) / 1.8);
    if (out > 0) hole(cut(KEYHOLE, 1), LIGHT, { x, y, size: high });
    const up = Math.sin(out * Math.PI) * 190;
    const lean = now < 16 ? pose([[13, 0], [14, -9], [14.5, 0], [15, 10], [15.4, -14]]) : now < 18 ? pose([[16, 0], [16.5, -9], [17, 9], [17.5, 0]]) : waddle(true);
    man(mix(mix(x, 1290, out), 2250, walk), mix(y, 1000, out) - up, mix(high, 400, out), lean, 1, 5 + up * .1);
  },

  // He tells the next one, and that one the next.
  street() {
    ground(MUSTARD, 5); block(-30, KERB, W + 60, 260, SHADE, 9, 0);
    const first = leader(now);
    STREET.forEach(([x, w, h, colour], i) => {
      block(x, KERB - h, w, h, colour, 20 + i);
      const slot = [x + w * .72, KERB - h * .36, 118], out = clamp((now - REACH[i] - .75) / .45);
      if (out > 0) hole(cut(KEYHOLE, 30 + i), colour === LIGHT ? TEAL : LIGHT, { x: slot[0], y: slot[1], size: slot[2], lift: 4 });
    });
    STREET.forEach(([x, w, h], i) => {
      const out = clamp((now - REACH[i] - .75) / .45), late = leader(now - .12 * (i + 1)), here = x + w * .72, after = Math.max(here, late.x - 160 * (i + 1));
      const heard = now >= REACH[i] + .4 && out === 0 ? 10 : 0;
      man(after, mix(KERB - h * .36, KERB + 60, out) - Math.sin(out * Math.PI) * 110, mix(118, 230, out), out === 1 ? waddle(late.moving && after > here) : heard, 30 + i);
    });
    const telling = REACH.some((at) => now >= at && now < at + .75);
    man(first.x, KERB + 72, 300, first.moving ? waddle(true) : telling ? -15 : 0, 1);
  },

  crowd() {
    ground(MUSTARD, 6);
    if (now >= ALL) return ground(BLACK, 2);
    CROWD.slice(0, pose(MANY)).sort((a, b) => a.y - b.y).forEach(({ x, y, high, seed }) => man(x, y, high, (chance(seed) - .5) * 14, seed, 3));
  },

  // They all know.
  dark() {
    ground(BLACK, 2);
    const shut = pose([[31, 1], [36, .5], [36.2, .1], [36.4, 0]]);
    EYES.forEach((e, i) => { if (i > 7 && !free(e, i) || now < e[3]) return; eye(e[0], e[1], e[2], shut * pose([[e[3], .35], [e[3] + .2, 1]]), now >= 35 ? .95 : now >= 33 && i === 0 ? pose([[33, .8], [34, -.8]]) : (chance(i + 7) - .5) * 1.2, 60 + i); });
  },

  // Now comes the key.
  key() {
    room();
    const swing = pose([[37, 0], [41.5, .22], [41.7, .5], [41.9, .72], [42.1, .86]]), [x, y, w, h] = DOOR;
    if (swing) {
      // Nothing in there but light, which falls out over the floor.
      lay(cut([[[x, FLOOR], [x + w, FLOOR], [x + w + 420 * swing, H + 30], [x + 260 * swing, H + 30]]], 4, 5), LIGHT, { seed: 4, lift: 0 });
      lay(cut([[[x, y], [x + w, y], [x + w, FLOOR + 8], [x, FLOOR + 8]]], 5, 4), LIGHT, { seed: 5, lift: 0 });
      const edge = x + w * (1 - swing);
      lay(cut([[[x, y], [edge, y - 60], [edge, FLOOR + 95 * Math.sin(swing * 1.5)], [x, FLOOR]]], 11, 6), TEAL, { seed: 11, lift: 9 });
      if (swing < .8) sign(x + 72 * (1 - swing), 1 - swing);
      return;
    }
    block(...DOOR, TEAL, 11); sign(372);
    const [u, v, high] = SLOT; hole(cut(KEYHOLE, 1), LIGHT, { x: u, y: v, size: high });
    const near = slid(38.5, 1.2), push = slid(39.5, .3), turn = pose([[37, 1], [40.4, .45], [40.55, -.12], [40.7, -.6], [40.85, -1]]);
    // Its beard goes in behind the door, so it ends where the hole does.
    const tip = u + 1300 * (1 - near) + 60 - 150 * push;
    g.save(); g.beginPath(); g.rect(u - 8, 0, W, H); g.clip();
    lay(cut(KEY, 7, .006), BLACK, { x: tip, y: v - .71 * high, wide: 740, size: 740 * turn, seed: 7, lift: 8 }); g.restore();
  },

  title() {
    ground(LIGHT, 5);
    word("OPEN", 150, 105, 400, BLACK, { there: (i) => now >= 45 + i * .5 ? 0 : null });
    word("SECRET", 150, 570, 400, TEAL);
    const walk = clamp((now - 47.5) / 1.5);
    if (walk) man(mix(2100, 1560, walk), 508, 410, walk < 1 ? waddle(true) : pose([[49, 0], [50, -10], [51, 0]]), 1);
  },
};

const PLAN = [[0, "door"], [7, "peep"], [13, "leaves"], [20, "street"], [28, "crowd"], [31, "dark"], [37, "key"], [44, "title"]];
PLAN.forEach(([from, name], i) => stage.scene(name, from * BEAT, (PLAN[i + 1]?.[0] ?? Infinity) * BEAT, () => { now = stage.time / BEAT + 1e-4; scene[name](); }));
