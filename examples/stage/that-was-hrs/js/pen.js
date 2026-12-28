const WHITE = 0, YELLOW = 255; // the two pots, as the red of the paint map

// [width, centre lines]. Each M is one stroke, in the order a hand makes them.
const ALPHABET = {
  A: [60, "M1 103C11 72 22 32 31 -2C39 32 49 70 61 104M9 68C24 63 42 61 57 62"],
  B: [54, "M7 0C5 34 6 68 5 101M4 3C32 -7 53 4 48 24C45 38 26 45 9 47C36 43 59 54 55 77C52 98 24 105 3 98"],
  C: [56, "M55 15C44 -6 16 -4 6 27C-4 60 5 98 28 101C42 102 52 93 58 82"],
  D: [58, "M7 1C5 34 7 68 5 100M2 3C38 -5 61 16 59 48C57 82 32 103 2 99"],
  E: [48, "M7 1C5 35 7 68 6 98C20 101 35 99 50 95M6 2C20 2 34 0 48 -3M7 48C19 48 30 46 41 44"],
  F: [46, "M7 1C5 36 7 70 5 104M5 3C20 3 35 0 51 -4M7 49C19 49 31 47 42 45"],
  G: [60, "M55 14C42 -6 15 -4 5 28C-4 62 6 99 30 101C48 102 58 82 57 57C49 55 41 56 33 58"],
  H: [58, "M7 0C5 34 7 68 5 102M55 -3C53 32 55 68 54 104M6 53C22 49 38 48 55 49"],
  I: [14, "M8 0C6 34 8 68 6 102"],
  K: [56, "M7 0C5 34 7 68 5 102M53 -4C39 20 24 39 8 53C26 62 43 82 62 106"],
  L: [46, "M7 0C5 34 7 68 6 98C20 101 34 99 50 94"],
  M: [74, "M3 103C6 68 10 34 13 0C22 28 30 50 38 70C46 48 55 26 63 -3C67 32 70 68 74 104"],
  N: [60, "M5 103C6 68 6 34 7 -1C22 32 38 66 54 101C54 66 55 32 57 -5"],
  O: [60, "M34 -1C10 -4 -2 28 2 58C6 92 24 104 39 99C60 91 65 50 56 24C50 6 38 -4 24 3"],
  P: [52, "M7 1C5 36 7 70 5 104M3 4C33 -8 57 4 52 28C48 49 26 56 7 56"],
  R: [56, "M7 1C5 35 7 69 5 102M3 4C33 -8 55 4 50 26C46 44 26 51 8 52C26 60 44 80 60 106"],
  S: [50, "M50 12C38 -6 8 -4 6 20C4 44 48 48 47 74C46 104 12 107 1 86"],
  T: [54, "M-2 4C18 4 38 1 58 -3M28 2C26 36 28 70 26 104"],
  U: [58, "M6 0C2 40 2 98 27 101C52 102 56 48 55 -3M55 -3C54 34 55 70 58 101"],
  V: [56, "M1 -1C10 34 18 68 26 102C36 66 46 32 58 -6"],
  W: [82, "M1 0C7 36 13 70 20 102C27 74 34 48 41 24C47 50 54 76 61 102C69 66 76 32 84 -5"],
  X: [58, "M4 -1C22 34 40 68 60 104M57 -4C38 34 20 68 -1 103"],
  Y: [56, "M2 -1C10 18 18 36 29 50M59 -5C46 34 30 70 14 106"],
  J: [44, "M40 -2C39 30 42 62 36 84C30 104 8 106 0 82"],
  Z: [56, "M3 2C20 4 38 2 54 -2C38 32 18 66 1 99C20 96 40 97 60 100"],
  "?": [48, "M4 18C12 -8 48 -6 46 22C44 42 24 46 24 72M24 96C25 98 25 100 24 103"],
  "!": [14, "M8 -4C7 24 7 48 7 74M7 96C8 98 8 100 7 103"],
  $: [50, "M48 18C36 2 8 4 6 24C4 46 46 46 46 72C46 100 12 102 2 84M26 -14C25 28 27 74 25 116"],
  3: [50, "M4 8C18 -8 46 0 44 24C42 42 28 47 18 48C36 48 52 58 48 78C42 104 12 104 0 88"],
  6: [52, "M44 0C22 10 4 42 4 72C4 96 26 106 42 94C58 80 48 54 30 54C18 54 8 62 5 74"],
  9: [52, "M48 26C44 4 18 -6 8 12C-2 34 12 52 30 48C42 44 48 34 48 22C50 50 46 78 36 104"],
  " ": [32, ""],
  0: [54, "M31 0C10 -4 -1 28 2 58C5 92 22 104 35 99C55 91 58 50 51 24C46 6 34 -2 22 5"],
  1: [40, "M4 22C14 16 22 8 29 -2C27 34 29 68 27 102"],
  2: [54, "M5 20C14 -8 50 -8 49 22C48 48 22 72 3 99C20 95 38 95 57 97"],
};

// Smooth noise from -1 to 1: the hand is never quite steady.
const wobble = (seed, at) => Math.sin(at * 1.7 + seed * 12.9) * .6 + Math.sin(at * 3.9 + seed * 78.2) * .4;
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const chance = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
// Streaks, 0 to 1: neighbouring bristles run dry together.
const streak = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), at = (a, b) => chance(a * 7.31 + b * 3.17);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
};

let made = 0;
// Path data -> strokes, each a row of points with the ink's width there.
function strokes(data, { x = 0, y = 0, size = 100, nib = 10, ink = WHITE, shaky = 1, lean = 0 } = {}) {
  const seed = ++made, k = size / 100;
  return data.split(/(?=M)/).filter(Boolean).map((part, index) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
    line.setAttribute("d", part);
    const length = line.getTotalLength(), points = [];
    const count = Math.max(6, Math.ceil(length * k / 5));
    for (let i = 0; i <= count; i++) {
      const u = i / count, p = line.getPointAtLength(length * u), far = length * u * k / 90;
      points.push({
        x: x + (p.x + (100 - p.y) * lean) * k + wobble(seed + index, far) * nib * .16 * shaky,
        y: y + p.y * k + wobble(seed + index + .5, far) * nib * .16 * shaky,
        // Pressed at the start, lighter in the fast middle, lifted at the end.
        w: nib * (1.08 - .3 * smooth(u * 3) + .16 * smooth(u * 3 - 1.6) - .3 * smooth(u * 8 - 7)
          + wobble(seed + index + .2, far * 1.6) * .1),
      });
    }
    return { points, ink, nib, seed: seed * 17 + index * 5, length: length * k };
  });
}

// Drag the nib along a stroke, as far as `part` of it. This paints a map, not a picture:
// red is the pot, green how thick the paint lies, blue how wet it still is.
function pull(pen, { points, ink, nib, seed }, part, wet = 0) {
  const last = part * (points.length - 1), hairs = Math.min(38, Math.max(8, Math.round(nib * 1.2)));
  const paint = (thick) => `rgb(${ink} ${Math.round(Math.min(255, thick))} ${Math.round(255 * wet)})`;
  pen.lineCap = pen.lineJoin = "round";
  for (let hair = 0; hair < hairs; hair++) {
    const over = hair / (hairs - 1) - .5, own = chance(seed + hair), reach = last * (1 - .05 * own), step = 3;
    const spot = (i) => {
      const a = points[Math.min(i, points.length - 1)], b = points[Math.max(0, Math.min(i, points.length - 1) - 1)];
      const back = Math.max(0, i - reach), side = (over + wobble(hair + seed, i * .11) * .02) * a.w * 1.14;
      return [a.x + (b.x - a.x) * back + side * .82, a.y + (b.y - a.y) * back - side * .57];
    };
    for (let i = -Math.floor(own * step); i < reach; i += step) {
      // A wide brush carries too little for a long stroke: it leaves streaks bare.
      const dry = smooth((i * 5 / nib - 2) / 9) * smooth((nib - 8) / 16) * .45;
      if (streak(seed + hair * .42, i * .045) < dry) continue;
      const pool = Math.exp(-i * 5 / nib) + .7 * Math.exp((i - points.length + 1) * 5 / nib);
      pen.strokeStyle = paint(125 + 60 * own + 45 * pool + 30 * (Math.abs(over) > .42));
      pen.lineWidth = points[0].w * (1.6 + .8 * own) / hairs;
      pen.beginPath();
      for (let k = Math.max(0, i); k <= Math.min(i + step, reach + 1); k++) pen.lineTo(...spot(k));
      pen.stroke();
    }
  }
  // Where a loaded brush stops hard, it spits a little.
  if (part < 1 || nib < 15 || chance(seed + .5) > nib / 70) return;
  const end = points.at(-1), from = points.at(-4), turn = Math.atan2(end.y - from.y, end.x - from.x);
  for (let n = 0; n < 4; n++) {
    const far = nib * (.7 + 2 * chance(seed + n * 3)), off = turn + (chance(seed + n * 5) - .5) * 1.5;
    pen.fillStyle = paint(210);
    pen.beginPath();
    pen.ellipse(end.x + Math.cos(off) * far, end.y + Math.sin(off) * far, nib * (.03 + .1 * chance(seed + n * 7) ** 2) + .6, nib * (.03 + .06 * chance(seed + n * 7) ** 2) + .6, off, 0, 7);
    pen.fill();
  }
}

