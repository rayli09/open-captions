const W = 1920, H = 1080, TAU = Math.PI * 2, FPS = stage.fps;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (t, a, b) => clamp((t - a) / (b - a));
const soft = (p) => p * p * (3 - 2 * p), out = (p, n = 3) => 1 - (1 - p) ** n, away = (p, n = 3) => p ** n;
const dice = (n, k = 0) => { let x = Math.imul((n + 1) * 7919 + k * 104729, 0x9e3779b1); x = Math.imul(x ^ (x >>> 15), 0x85ebca6b); x ^= x >>> 13; return (x >>> 0) / 4294967296; };
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d", { willReadFrequently: true });

// ---- When. Every time in the film, picture and sound. ----
const AT = {
  hum: [-1.5, 1.9], go1: 3.1,
  belt: 3.4, stop: 4.15, rec1: 4.6, vinegar: [5.0, 6.75], go2: 7.05,
  night: 7.4, turn: 8.35, rec2: 9.25, rec3: 12.55, customs: 9.91, strike: [10.25, 10.45], one: [10.5, 11.05], mark: [11.15, 11.75], go3: 12.1,
  rain: 12.3, slip: 13.0, foot: [13.4, 15.0], go4: 15.2,
  mat: 15.4, land: 15.85, also: 16.75,
  table: 18.1, slide: 18.5, inside: 19.4, fold: 19.6, shut: 20.05, over: 20.75,
  pass: [21.05, 21.85, 22.65, 23.45], what: 23.5,
  last: 24.6, there: 25.0, we: 25.85, name: 26.55,
};

// ---- Five hands. A letter is the way of the pen: "x,y x,y ..." with y upwards and a small letter 10 high. "|" lifts the pen, "!" is a
// corner, "^" is a stroke that waits until the word is done, as dots and crosses do. No lift at the start: the pen comes on from the letter before. ----
const SENDER = {   // half joined, leaning, with loops; a fountain pen
  a: [12, "|8.2,8.6 5,10 1.4,7 .8,3 3,.2 6.4,2.4 8.6,9.4 8.4,3.2 9.6,.3 12,2.4"], b: [11, "3,10 5,19 4,22 2.4,19 1.8,8 2,1.2 4.6,-.2 8,3 8,7.6 6,9 8,8 11,8.6"], c: [9, "|7.6,8 5.4,10 2,8 .8,4 2.6,.2 6,.6 9,3"],
  d: [12.4, "|8.2,8.4 5,10 1.2,6.6 1,2.2 3.4,0 6.8,3 9.6,14 10.4,22 9.4,12 9,3 10.2,.2 12.6,2.6"], e: [10, "1,3 5.4,5 7.4,8 5.4,10.2 2.4,8 1.6,3.4 3.8,0 7,.8 10,3.4"], f: [8.4, "2,5 6.5,15 7.6,21 5.4,22 3.6,16 3,4 2.4,-6 .6,-10 .4,-6 4.4,0 7.4,2.4 ^.2,9 8,10.2"],
  g: [12, "|8.2,8.6 5,10 1.4,7 .8,3 3,.4 6.4,2.6 8.6,9.4 8.4,0 7.4,-8 4,-10.6 1.4,-8 4.6,-3.6 12.4,2.6"], h: [12, "3,9 5.6,18 5.2,22 3.4,20 2.4,10 1.8,0! 2.4,5 5.6,9.8 8.4,8.6 8.2,3 9.4,.2 12,2.6"], i: [5.8, "1.6,6 2.6,9.6 2.2,3 3.4,.2 6,2.6 ^3.6,14.6 4.2,15.4"],
  k: [10.4, "3,9 5.6,18 5.2,22 3.4,20 2.4,10 1.8,0! 2.4,5 6,9.6 7.6,8 5.4,5.4 3.2,5! 5.6,4.2 7.6,.4 10.4,2"], l: [6, "2.6,9 5,18 4.6,22 2.8,19.6 1.8,8 2,1.4 3.6,0 6.4,2.6"], m: [16.2, "1.4,7 2.6,9.6 2.6,5 2.2,0! 3,6 5.6,9.8 7.4,8 7.2,0! 8,6 10.8,9.8 12.8,8 12.6,2.6 13.8,.2 16.4,2.6"],
  n: [11.6, "1.4,7 2.6,9.6 2.6,5 2.2,0! 3,6 6,9.8 8.2,8.2 8,2.8 9.2,.2 11.8,2.6"], o: [10, "|5.8,10 2,8.4 .8,4 3,.2 6.6,1.6 8,6 6,9.8 5,9 7.6,8.4 10.6,8.8"], p: [10, "1.6,6 3,9.6 2.4,0 1.4,-10! 2.2,-2 3,6 6,9.8 8.8,7.4 8.2,2.4 5,0 2.8,1.4"],
  q: [11.4, "|8.2,8.6 5,10 1.4,7 .8,3 3,.4 6.4,2.6 8.6,9.4 8.2,0 7.4,-10.4! 10.6,-6"], r: [8.2, "1.4,7 2.6,9.6 2.4,0! 3,5.6 5.4,9.4 8,9"], s: [8.4, "|6.8,8.6 4.4,10 2,8.4 3,5.8 6.2,3.8 5.4,.6 2.4,-.2 .4,1.4"], t: [7.2, "2,6 4.4,16! 3.6,8 3,2 4.4,.1 7.2,2.4 ^-.4,11.4 7.6,12.6"],
  u: [11.4, "1.4,6 2.4,9.6 1.8,3.4 3.6,.2 6.6,3 8.4,9.6 8,2.8 9.2,.2 11.6,2.6"], x: [9.6, "|1,8.6 2.8,9.4 6,1.2 8.6,.8 ^8.4,10 .8,-.2"], y: [11, "1,6 2,9.6 2,3.6 4.2,.6 7.4,4 8.8,9.6 8,-1 6.2,-8.6 3,-10.4 .8,-7.6 5,-3 11,1.6"],
  D: [16.5, "|4,19.6 3,8 2,.4 |-.6,18.6 6,21.6 13,18 14.6,9 9.4,.8 .4,-.4"], I: [7.4, "|1.4,20.6 7.4,21 |4.6,20.6 3,0 |-.4,-.2 6,.2"], N: [16, "|1.4,-.6 3.4,20.4! 11,.4! 13.6,21.6"], O: [17, "|9,20.6 3,17 .8,8 4.6,.2 11,3 13.6,13 10,20.4 6.6,18.6"],
  ",": [6, "|2,1.2 2.2,-.8 .4,-4"], ".": [6, "|1.6,.2 2.2,.6"], "@": [18.5, "|10.4,8.6 7.6,9.8 5,6.4 6.2,3 9,4.4 10.8,9.8 10.4,4.4 13.2,4 14.8,9 12,14.6 6,15.6 1,10 1.2,3 5.6,-2 12,-1.4"],
};
const SORTER = {   // round, upright, wide apart, never joined, a ring for a dot; a ballpoint
  M: [16, "|0,0 .8,17.4! 6.2,5! 11.8,17.6! 12.8,0"], T: [13, "|0,17.6 12.4,18.2 |6.2,17.8 6,0"], i: [4.6, "|1.6,11 1.4,0 |1.6,17 .2,16 1.4,14.6 3,15.8 1.8,17.2"], n: [12, "|.6,11.4 .8,0! 1,7 4,11.4 8,10 8.6,0"], e: [12, "|1,5.6 8.8,6.4 8,10.6 4.8,12 1.2,8.6 .8,3 4,-.2 8.6,1.6"],
  d: [12.6, "|8.2,9.4 4.4,11.8 .8,8 1,2.4 4.6,0 8.4,3.8 |8.8,19 9,0"], t: [10, "|3.6,17 3.4,2.6 5,0 7.6,.8 |0,11.6 7.6,12.2"], h: [12, "|.6,19 .6,0! .8,7 4.4,11.6 8.2,9.6 8.4,0"], a: [12.4, "|8.2,9.8 4.4,11.8 .8,7.6 1.2,1.8 4.6,0 8.2,3.6 |8.6,11.6 8.6,2 10.4,0"],
  r: [9, "|.6,11.4 .8,0! 1,7 3.6,11 7.4,10.6"], y: [11.4, "|.4,11.4 4.6,1.4 |9.4,11.6 5,1.4 1.6,-6.6"], v: [11, "|.2,11.4 4.4,.2! 9,11.8"], g: [12.4, "|8.2,9.6 4.4,11.8 .8,7.8 1.2,2.2 4.6,.4 8.4,4 |8.8,11.6 8.8,-3 6.4,-7.6 1.2,-6.2"], ".": [6, "|1.4,.2 1.8,.8"],
};
const PORTER = {   // steep, narrow, pointed, correct; a red pencil
  O: [13, "|8.4,21 3,17 .8,8 3.6,.2 8,3 10.6,13 8.8,20.4 6.4,21.6"], n: [13, "0,2 3,10 2.8,0! 4,6 8,10 9.6,8 9.4,1.6 10.8,0 13,3.6"], e: [10, "0,2 6,5.6 6.6,9.4 4.2,10 2,5 3.4,0 6.6,.6 10,4"], m: [23, "0,2 3,10 2.8,0! 4,6 8.6,10 10.6,8 10.4,0! 11.6,6 16,10 18.2,8 18,1.6 19.4,0 22,3.4"], ".": [5, "|1,.2 1.4,.6"],
  7: [11, "|.6,17.4 1.2,19.6! 9.6,20! 5.6,10 3.8,0 |2.4,10.6 8.6,11"], "/": [11, "|9.6,23 0,-3"], 1: [7, "|.4,15.4 4,20! 3,0"], 0: [11, "|6.6,20 2.4,16 1,7 3.6,.2 7.6,3.4 9.4,13 7,20.2"],
};
const DEPOT = {    // capitals that hop, fat and friendly; a green felt pen
  G: [18, "|14,16 8.4,19.6 2,15 .8,7 5,.2 11,.6 14.4,5 14,9! 8.6,9"], E: [14, "|11,18.6 1.4,18 1,.4 11.4,.6 |1.2,9.8 9,10.2"], T: [15, "|0,18 13,18.8 |6.6,18 6.4,0"], W: [22, "|0,18.4 4.6,.4! 9.4,13! 14.4,.2! 19,19"], L: [13, "|1.4,19 1,.6! 10.6,.8"], S: [14, "|11,16 6,19 1.6,15 4,10.6 9.6,8 10.6,3.4 6,0 .6,2.6"], O: [18, "|8.4,19 1.6,14 1.4,5 7.4,0 14,4.6 14.4,14 8,19.2"], N: [16, "|.8,0 1.4,18.6! 11.6,.6! 12.4,19.4"],
};

// From letters to strokes: dots along a soft curve, each with its moment. A pen is slow in bends and quick on the straight, and so is this one.
const curve = (pts) => { const long = []; for (let i = 0; i < pts.length - 1; i++) { const p = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]], n = Math.max(2, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 2));
  const gap = (a, b) => Math.max(.001, Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1]))), t0 = -gap(p[0], p[1]), t2 = gap(p[1], p[2]), t3 = t2 + gap(p[2], p[3]);
  const slope = (k) => { const m1 = i ? ((p[1][k] - p[0][k]) / -t0 - (p[2][k] - p[0][k]) / (t2 - t0) + (p[2][k] - p[1][k]) / t2) * t2 : (p[2][k] - p[1][k]), m2 = i < pts.length - 2 ? ((p[2][k] - p[1][k]) / t2 - (p[3][k] - p[1][k]) / t3 + (p[3][k] - p[2][k]) / (t3 - t2)) * t2 : (p[2][k] - p[1][k]); return [m1, m2]; };
  const [ax, bx] = slope(0), [ay, by] = slope(1); for (let j = i ? 1 : 0; j <= n; j++) { const s = j / n, s2 = s * s, s3 = s2 * s, h = [2 * s3 - 3 * s2 + 1, s3 - 2 * s2 + s, 3 * s2 - 2 * s3, s3 - s2]; long.push([h[0] * p[1][0] + h[1] * ax + h[2] * p[2][0] + h[3] * bx, h[0] * p[1][1] + h[1] * ay + h[2] * p[2][1] + h[3] * by]); } } return long; };
const along = (way) => way.split("!").reduce((all, part, i, parts) => { const own = part.trim().split(/\s+/).filter(Boolean).map((p) => p.split(",").map(Number)); if (i) own.unshift(parts[i - 1].trim().split(/\s+/).at(-1).split(",").map(Number)); return [...all, own]; }, []);
// `spell` gives the strokes of a line of writing as lists of runs between corners; `hop` lets the letters jump, `loose` makes no two alike.
function spell(hand, text, x, y, k, { lean = 0, turn = 0, hop = 0, loose = .05, space = 8 } = {}) {
  const strokes = [], c = Math.cos(turn), s = Math.sin(turn); let at = 0, open = null, late = [];
  [...text].forEach((sign, n) => { if (sign === " ") { at += space; open = null; strokes.push(...late); late = []; return; }
    const [wide, way] = hand[sign], seed = n * 37 + Math.round(x + y), big = 1 + (dice(seed) - .5) * loose * 2, up = (dice(seed, 1) - .5) * hop, tilt = (dice(seed, 2) - .5) * loose * 1.6;
    const put = ([px, py]) => { const qx = (at + px * big + py * (lean + tilt)) * k, qy = -(py * big + up) * k; return [x + qx * c - qy * s, y + qx * s + qy * c]; };
    way.split(/(?=[|^])/).forEach((piece) => { const kind = piece[0], runs = along(piece.replace(/^[|^]/, "")).map((r) => r.map(put));
      if (kind === "^") late.push(runs); else if (kind === "|" || !open) { open = runs; strokes.push(open); } else { open.at(-1).push(...runs[0]); open.push(...runs.slice(1)); } });
    at += wide * big; if (/[.,A-Z]/.test(sign)) open = null; });
  return [...strokes, ...late];
}
const line = (d, x = 0, y = 0, k = 1) => d.split("|").filter(Boolean).map((way) => along(way).map((r) => r.map(([a, b]) => [x + a * k, y + b * k])));
function timed(strokes, [from, to], tool) {
  const all = strokes.map((runs) => { const pts = runs.flatMap((r, i) => { const c = curve(r); return i ? c.slice(1) : c; }); let t = 0; const own = pts.map((p, i) => { if (!i) return [...p, 0]; const a = pts[Math.max(0, i - 4)], b = pts[Math.min(pts.length - 1, i + 4)], step = Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); let bend = Math.abs(Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])); if (bend > Math.PI) bend = TAU - bend; t += step * (.55 + .9 * Math.min(1.6, bend)); return [...p, t]; }); return { own, took: t }; });
  let clock = 0; const starts = all.map(({ own, took }, i) => { if (i) { const last = all[i - 1].own.at(-1); clock += 6 + .35 * Math.hypot(own[0][0] - last[0], own[0][1] - last[1]); } const s = clock; clock += took; return s; });
  return all.map(({ own, took }, i) => ({ tool, took, seed: i, dots: own.map(([x, y, t]) => [x, y, from + (to - from) * (starts[i] + t) / clock, t / (took || 1)]), starts: from + (to - from) * starts[i] / clock }));
}

// ---- What is written on the card, in dots of the card: 1290 by 860. Below it, what is stamped, and the slip. ----
const CW = 1290, CH = 860, INK = { pen: 0, biro: 1, red: 2, pencil: 3, felt: 4, doctor: 5 }, OLD = [-9, -8];
const own = () => { const say = (text, x, y, k, when = OLD, more = {}) => timed(spell(SENDER, text, x, y, k, { lean: .26, hop: .7, loose: .045, space: 7.6, ...more }), when, INK.pen);
  return [say("Dear Doctor,", 62, 196, 3.35), say("about the thing on", 62, 296, 3.2, OLD, { turn: -.006 }), say("my foot. It has", 62, 398, 3.3, OLD, { turn: -.012 }), say("started to humm.", 62, 500, 3.3, AT.hum, { turn: -.01 }), say("Nell", 74, 604, 3.4),
    say("Dr. Oakes", 764, 452, 3.1), say("oakes@", 764, 548, 3.0), say("quay.example", 764, 644, 3.0)].flat(); };
const FOOT = "68,-12 70,28 62,70 44,102 36,132 48,160 80,166 118,156 152,158 190,171 222,180 252,176 265,158 252,140 226,136 206,142 |263,150 250,145 241,152 246,160 |238,136 246,124 236,112 222,116 218,126 |222,115 222,101 208,94 197,102 196,110 |196,102 178,88 |158,66 145,44 140,18 139,-12 |82,98 92,87 105,94 104,109 |178,88 188,72 180,52 162,50 154,60 158,68 |200,44 211,58 209,78 |216,32 231,54 228,84 |150,40 156,30 166,26 |66,-4 100,4 141,-4";
const others = () => [
  timed([...spell(SORTER, "Mine did that.", 58, 712, 2.72, { lean: -.07, turn: -.035, hop: 1.9, loose: .095 }), ...spell(SORTER, "Try vinegar.", 66, 794, 2.72, { lean: -.07, turn: -.05, hop: 1.9, loose: .095 })], AT.vinegar, INK.biro),
  timed(line("494,506! 578,456"), AT.strike, INK.red), timed(spell(PORTER, "One m.", 440, 592, 3.25, { lean: .30, loose: .02, space: 7 }), AT.one, INK.red),
  timed([...spell(PORTER, "7/10", 800, 346, 3.9, { lean: .3, loose: .02 }), ...line("806,366 880,360 980,364 |816,380 890,374 966,377")], AT.mark, INK.red),
  timed(line(FOOT, 412, 636, 1.1), AT.foot, INK.pencil),
  timed(spell(DEPOT, "GET WELL SOON", 60, 88, 2.5, { hop: 4, loose: .09, space: 10 }), [AT.mat - .02, AT.mat - .01], INK.felt)].flat();
const outside = () => [timed(spell(SENDER, "Dr. Oakes", 420, 470, 3.9, { lean: .26, hop: .7, loose: .045 }), OLD, INK.pen), timed(spell(SENDER, "oakes@quay.example", 420, 590, 3.6, { lean: .26, hop: .7, loose: .045 }), OLD, INK.pen), timed(spell(SENDER, "from Nell", 66, 104, 2.7, { lean: .26, hop: .7, loose: .045 }), OLD, INK.pen)].flat();
// The doctor. There are letters in it, somewhere.
const scrawl = (x, y, wide, tall, seed) => { let d = ""; const n = Math.round(wide / 17); for (let i = 0; i < n; i++) { const a = dice(seed, i), up = i === 0 ? 2.6 : a > .86 ? 2.3 : a > .4 ? .9 : .35, down = a < .1 ? -1.3 : .1 * dice(seed, i + 50); d += `${x + i * 17 + 9 + 8 * dice(seed, i + 90)},${y - tall * up * (1 - .45 * i / n)} ${x + i * 17 + 12},${y - tall * down} `; } return line(d + `${x + wide + 60},${y - tall * .3}`); };
const reply = () => [timed(scrawl(420, 440, 330, 34, 3), OLD, INK.doctor), timed(scrawl(440, 546, 520, 30, 12), OLD, INK.doctor), timed(scrawl(430, 648, 250, 32, 23), OLD, INK.doctor), timed(scrawl(70, 104, 190, 20, 31), OLD, INK.doctor)].flat();

// How wide each tool writes, by its way (y is down), by how far the stroke has come, and by chance.
const WIDE = [(a, p, s) => 1.35 + 2.0 * Math.max(0, Math.sin(a + .35)) ** 1.4 + .3 * Math.sin(p * 7 + s) + .8 * Math.exp(-p * 14), () => 2.35, (a, p, s) => 2.2 + .7 * Math.max(0, Math.sin(a)) + .35 * Math.sin(p * 9 + s), (a, p, s) => 2.9 + .6 * Math.sin(p * 11 + s), () => 6, (a, p) => 2.5 + 1.2 * Math.max(0, Math.sin(a))];
const FINE = 1.3;
function trace(strokes) {   // for every dot of the sheet: how far from the edge of the line (minus is in it), how hard, which tool, and when
  const w = Math.round(CW * FINE), h = Math.round(CH * FINE), b = new Float32Array(w * h * 4); for (let i = 0; i < b.length; i += 4) { b[i] = 14; b[i + 3] = 99; }
  for (const { dots, tool, seed } of strokes) for (let i = 1; i < Math.max(2, dots.length); i++) { const a = dots[i - 1], c = dots[i] ?? a, ax = a[0] * FINE, ay = a[1] * FINE, dx = c[0] * FINE - ax, dy = c[1] * FINE - ay, len = Math.hypot(dx, dy) || .01, way = Math.atan2(dy, dx), r = WIDE[tool](way, a[3], seed) * FINE, M = r + 9;
    const press = clamp(.62 + .28 * Math.max(0, Math.sin(way)) + .25 * Math.exp(-a[3] * 9) + .16 * Math.sin(a[3] * 8 + seed) - (tool === 5 ? .2 * a[3] : 0)), x0 = Math.max(0, Math.floor(Math.min(ax, ax + dx) - M)), x1 = Math.min(w, Math.max(ax, ax + dx) + M), y1 = Math.min(h, Math.max(ay, ay + dy) + M);
    for (let y = Math.max(0, Math.floor(Math.min(ay, ay + dy) - M)); y < y1; y++) for (let x = x0; x < x1; x++) { const px = x + .5 - ax, py = y + .5 - ay, u = clamp((px * dx + py * dy) / (len * len)), d = (Math.hypot(px - u * dx, py - u * dy) - r) / FINE, o = (y * w + x) * 4; if (d < b[o]) { b[o] = d; b[o + 1] = press; b[o + 2] = tool; b[o + 3] = a[2]; } } }
  return { data: b, w, h };
}

// ---- What is printed: the lines and the postage stamp, the picture side, the slip. ----
const GILL = '"Gill Sans"';
function seal(g, x, y, k) {   // a postage stamp with a seal on it, 150 by 184
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "#f2f1ea"; g.fillRect(0, 0, 150, 184); g.fillStyle = "#e8452c"; g.fillRect(11, 11, 128, 162); g.save(); g.beginPath(); g.rect(11, 11, 128, 162); g.clip();
  // looks out of the water, straight at whoever holds the letter
  g.fillStyle = "#f7c63a"; g.beginPath(); g.arc(112, 44, 17, 0, TAU); g.fill(); g.fillStyle = "#15386b"; g.beginPath(); g.moveTo(28, 150); g.bezierCurveTo(30, 122, 40, 108, 42, 88); g.bezierCurveTo(44, 60, 58, 48, 75, 48); g.bezierCurveTo(92, 48, 106, 60, 108, 88); g.bezierCurveTo(110, 108, 120, 122, 122, 150); g.fill();
  g.fillStyle = "#f2f1ea"; for (const x of [59, 91]) { g.beginPath(); g.ellipse(x, 79, 8.5, 9.5, 0, 0, TAU); g.fill(); } g.fillStyle = "#0b1a33"; for (const x of [60, 90]) { g.beginPath(); g.ellipse(x, 80, 6.6, 7.6, 0, 0, TAU); g.fill(); } g.fillStyle = "#fff"; for (const x of [57.5, 87.5]) { g.beginPath(); g.arc(x, 76.5, 2.3, 0, TAU); g.fill(); }
  g.fillStyle = "#c9d3dd"; for (const x of [66, 84]) { g.beginPath(); g.ellipse(x, 103, 12, 9.5, 0, 0, TAU); g.fill(); } g.fillStyle = "#0b1a33"; g.beginPath(); g.moveTo(67, 91); g.quadraticCurveTo(75, 88, 83, 91); g.quadraticCurveTo(81, 99, 75, 100); g.quadraticCurveTo(69, 99, 67, 91); g.fill(); g.strokeStyle = "#f2f1ea"; g.lineWidth = 1.3; for (const m of [-1, 1]) for (const a of [-.28, .02, .32]) { g.beginPath(); g.moveTo(75 + m * 14, 102 + a * 14); g.quadraticCurveTo(75 + m * 34, 100 + a * 30, 75 + m * 46, 106 + a * 50); g.stroke(); }
  g.fillStyle = "#2f7fb5"; g.beginPath(); g.moveTo(11, 132); for (let u = 0; u <= 128; u += 4) g.lineTo(11 + u, 131 + 3.4 * Math.sin(u / 8)); g.lineTo(139, 173); g.lineTo(11, 173); g.fill(); g.strokeStyle = "#f2f1ea"; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); for (let u = 0; u <= 128; u += 4) g.lineTo(11 + u, 141 + i * 10 + 2.6 * Math.sin(u / 8 + i * 2)); g.stroke(); }
  g.restore(); g.fillStyle = "#f2f1ea"; g.font = `700 40px ${GILL}`; g.textAlign = "left"; g.fillText("1", 19, 46); g.restore();
}
const POST = [1096, 44, 150, 184];
function printed(card) { const g = sheet(CW, CH); if (card) { g.fillStyle = "#5d7f96"; g.globalAlpha = .9; g.fillRect(712, 262, 2.5, 536); for (const y of [476, 572, 668, 764]) g.fillRect(756, y, 476, 2); g.font = `600 30px ${GILL}`; g.letterSpacing = "9px"; g.fillText("POST CARD", 772, 78); g.save(); g.translate(702, 786); g.rotate(-Math.PI / 2); g.font = `400 15px ${GILL}`; g.letterSpacing = "3px"; g.fillText("No. 25   THE FRONT, LOOKING WEST", 0, 0); g.restore(); g.globalAlpha = 1; g.letterSpacing = "0px"; } seal(g, POST[0], POST[1], 1); return g.canvas; }
function seaside() { const g = sheet(CW, CH); const sky = g.createLinearGradient(0, 0, 0, 430); sky.addColorStop(0, "#1f86c9"); sky.addColorStop(1, "#bfe6ea"); g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, CW, CH); g.save(); g.beginPath(); g.rect(34, 34, CW - 68, CH - 68); g.clip(); g.fillStyle = sky; g.fillRect(0, 0, CW, 440);
  g.fillStyle = "#fff"; for (const [x, y, s] of [[270, 190, 1], [900, 130, 1.3], [1120, 250, .7]]) for (const [a, b, r] of [[-70, 8, 28], [-36, -12, 40], [10, -24, 50], [58, -4, 38], [92, 10, 24]]) { g.beginPath(); g.ellipse(x + a * s, y + b * s, r * s * 1.2, r * s * .75, 0, 0, TAU); g.fill(); }
  const sea = g.createLinearGradient(0, 400, 0, 640); sea.addColorStop(0, "#0c5f9e"); sea.addColorStop(1, "#38b6b8"); g.fillStyle = sea; g.fillRect(0, 400, CW, 260); g.strokeStyle = "rgb(255 255 255 / .75)"; g.lineCap = "round"; for (let i = 0; i < 70; i++) { const y = 412 + 200 * dice(i) ** 1.3, x = CW * dice(i, 1), w = 8 + (y - 400) * .3; g.lineWidth = 1 + (y - 400) / 70; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - w * .12, x + w, y); g.stroke(); }
  // the pier, with a hut at its end
  g.fillStyle = "#16324f"; g.fillRect(640, 392, 660, 13); for (let i = 0; i < 17; i++) g.fillRect(660 + i * 40, 400, 6, 62 + i * 3); g.fillStyle = "#e8452c"; g.beginPath(); g.moveTo(640, 340); g.lineTo(700, 296); g.lineTo(760, 340); g.fill(); g.fillStyle = "#fff"; g.fillRect(652, 340, 96, 53); g.fillStyle = "#16324f"; g.fillRect(690, 356, 20, 37); g.fillRect(698, 262, 3, 40); g.fillStyle = "#f7c63a"; g.fillRect(701, 262, 30, 17);
  for (const [x, y, s, c] of [[250, 430, 1, "#e8452c"], [470, 416, .6, "#fff"]]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 120 * s); g.quadraticCurveTo(x + 62 * s, y - 50 * s, x + 66 * s, y); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(x - 6 * s, y); g.lineTo(x - 6 * s, y - 96 * s); g.quadraticCurveTo(x - 40 * s, y - 36 * s, x - 42 * s, y); g.fill(); g.fillStyle = "#16324f"; g.beginPath(); g.moveTo(x - 58 * s, y + 6 * s); g.lineTo(x + 78 * s, y + 6 * s); g.lineTo(x + 54 * s, y + 26 * s); g.lineTo(x - 40 * s, y + 26 * s); g.fill(); }
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, 640); g.bezierCurveTo(300, 590, 700, 690, CW, 604); g.lineTo(CW, CH); g.lineTo(0, CH); g.fill(); g.fillStyle = "#f6d27a"; g.beginPath(); g.moveTo(0, 654); g.bezierCurveTo(300, 606, 700, 706, CW, 622); g.lineTo(CW, CH); g.lineTo(0, CH); g.fill();
  [["#e8452c", 90], ["#1f86c9", 214], ["#f7c63a", 338]].forEach(([c, x], i) => { const y = 616 - i * 4; g.fillStyle = "rgb(120 80 20 / .35)"; g.beginPath(); g.moveTo(x + 100, y + 130); g.lineTo(x + 180, y + 150); g.lineTo(x + 180, y + 170); g.lineTo(x, y + 150); g.fill(); g.fillStyle = "#fff"; g.fillRect(x, y, 100, 142); g.fillStyle = c; for (let k = 0; k < 5; k++) g.fillRect(x + k * 20, y, 10, 142); g.fillStyle = "#16324f"; g.fillRect(x + 32, y + 48, 36, 94); g.fillStyle = c === "#f7c63a" ? "#e8452c" : "#f7c63a"; g.beginPath(); g.moveTo(x - 12, y + 4); g.lineTo(x + 50, y - 52); g.lineTo(x + 112, y + 4); g.fill(); });
  for (const [x, y, r, c, a] of [[700, 720, 84, "#e8452c", .2], [980, 690, 70, "#0c5f9e", -.16]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = "rgb(120 80 20 / .35)"; g.beginPath(); g.ellipse(50, 88, r, 15, 0, 0, TAU); g.fill(); g.fillStyle = "#16324f"; g.fillRect(-2.5, -r, 5, r + 86); for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? "#fff" : c; g.beginPath(); g.moveTo(0, -r); const x0 = -r + k * r / 3, x1 = x0 + r / 3; g.quadraticCurveTo(x0, -r * .7, x0, 0); g.quadraticCurveTo((x0 + x1) / 2, -12, x1, 0); g.quadraticCurveTo(x1, -r * .7, 0, -r); g.fill(); } g.restore(); }
  g.restore(); g.font = `700 78px ${GILL}`; g.textAlign = "right"; g.fillStyle = "#16324f"; g.fillText("Wish you were here", CW - 60, CH - 58); g.fillStyle = "#fffdf4"; g.fillText("Wish you were here", CW - 65, CH - 63); return g.canvas; }
const SLIP = [430, 262]; function voucher() { const g = sheet(SLIP[0], SLIP[1]); g.fillStyle = "#ffd21f"; g.fillRect(0, 0, 430, 262); g.fillStyle = "#d3202a"; g.fillRect(0, 0, 430, 104); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `700 41px ${GILL}`; g.fillText("Read about your", 215, 45); g.fillText("foot. Sorry.", 215, 88); g.fillStyle = "#d3202a"; g.font = `800 92px ${GILL}`; g.fillText("SOCKS", 215, 186); g.fillStyle = "#17181c"; g.font = `700 44px ${GILL}`; g.fillText("20% off, each", 215, 237); return g.canvas; }
// Rubber stamps: only where the rubber is. The shader does the ink. Red channel: RECEIVED. Green: customs.
function received(g, x, y, turn, time, k = 1) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); g.strokeStyle = g.fillStyle = "#f00"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 60, Math.PI * 1.17, Math.PI * 1.83); g.stroke(); g.beginPath(); g.arc(0, 0, 60, Math.PI * .17, Math.PI * .83); g.stroke(); g.font = `700 25px ${GILL}`; g.textAlign = "center"; g.textBaseline = "middle";
  [..."RECEIVED"].forEach((c, i) => { g.save(); g.rotate((i - 3.5) * .31); g.fillText(c, 0, -76); g.restore(); }); [..."RELAY"].forEach((c, i) => { g.save(); g.rotate(-(i - 2) * .30); g.fillText(c, 0, 77); g.restore(); }); g.font = `700 57px ${GILL}`; g.fillText(time, 0, 4); g.restore(); }
function customs(g) { g.save(); g.translate(800, 160); g.rotate(-.10); g.strokeStyle = g.fillStyle = "#0f0"; g.lineWidth = 7; g.strokeRect(-184, -76, 368, 152); g.lineWidth = 2.5; g.strokeRect(-173, -65, 346, 130); g.textAlign = "center"; g.font = `700 50px ${GILL}`; g.fillText("NOTHING", 0, -9); g.font = `700 43px ${GILL}`; g.fillText("TO DECLARE?", 0, 43); g.restore(); }
const HOPS = ["08:14", "23:40", "02:55", "06:10"];
const ONCARD = [[1082, 222, -.2], [1190, 330, .24], [1130, 470, -.1]], ONMAIL = [[1010, 170, -.16], [840, 214, .12], [1130, 330, -.3], [1080, 700, .1]];

// ---- WebGL: one pass. ----
const gl = document.getElementById("film").getContext("webgl2", { preserveDrawingBuffer: true, antialias: false }); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear"); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
const texture = (from) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (from?.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, from.w, from.h, 0, gl.RGBA, gl.FLOAT, from.data); else if (from) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, from); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE); return t; };
const kept = new Map(), keep = (name, make) => { if (!kept.has(name)) kept.set(name, texture(make())); return kept.get(name); };
const CAMERA = 2600, SW = SLIP[0] * .98, SH = SLIP[1] * .98;
const CODE = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D;
    uniform sampler2D own, more, face, marks, front, slipArt, words; uniform float place, now, seed, mini, kind, roll, slit, age, wet, fold, packed; uniform vec3 cam, at, U, V, N, lamp, warm, fill, paint; uniform vec2 wordsAt, slipAt, env; uniform vec4 stampy, slip; out vec4 colour;
    const vec2 S = vec2(${CW}, ${CH}), HALF = S / 2.; const float EYE = ${CAMERA}.;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.3; a *= .5; } return s; }
    float box(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
    mat2 spin(float a) { return mat2(cos(a), sin(a), -sin(a), cos(a)); }
    struct Stuff { vec3 base, n; float gloss; };

    // ---- What the mail lies on. 0 a yellow table, 1 a sorting belt, 2 a night counter, 3 a bicycle basket in rain, 4 a doormat. ----
    float wire(float x) { x = abs(mod(x + 75., 150.) - 75.); return x; }
    float groundHigh(vec2 p) {
      if (place < .5) return (fbm(p / 70.) - .5) * 1.6 + (noise(p / 3.) - .5) * .10 + (noise(vec2(p.x / 300., p.y / 4.)) - .5) * .30;
      if (place < 1.5) { vec2 q = p - vec2(roll, 0.); if (p.y > 1012.) return 14. * smoothstep(1012., 1020., p.y) + (noise(p / 40.) - .5) * .8; vec2 c = mod(q, vec2(26., 13.)), id = floor(q / vec2(26., 13.)); c.x = mod(q.x + 13. * mod(id.y, 2.), 26.); return 2.2 * smoothstep(4.4, 2.6, length((c - vec2(13., 6.5)) * vec2(.45, 1.))) + (noise(q / 2.) - .5) * .5 + (fbm(q / 120.) - .5) * 2.; }
      if (place < 2.5) return (fbm(p / 160.) - .5) * 2.4 + (noise(p / 2.2) - .5) * .12;
      return 0.; }
    vec4 tuft(vec2 p, out vec2 root) { vec2 g = p / 4.8, i = floor(g); vec4 best = vec4(9., 0., 0., 0.); root = p; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = i + vec2(x, y), o = vec2(hash(c), hash(c + 31.7)); vec2 r = c + .15 + .7 * o; float up = hash(c + 7.7), d = length((g - r) * spin(o.x * 6.3) * vec2(1., 1.45)) / (.52 + .35 * up); float key = d - up * .55; if (key < best.x) { best = vec4(key, d, up, o.y); root = r * 4.8; } } return best; }
    Stuff ground(vec2 p, vec2 screen) {
      Stuff s; s.gloss = .1; s.n = vec3(0, 0, 1); float e = 1., h = groundHigh(p); if (place < 2.5) s.n = normalize(vec3(h - groundHigh(p + vec2(e, 0)), h - groundHigh(p + vec2(0, e)), 1.3));
      float word = texture(words, (screen - wordsAt) / vec2(${W}, ${H})).r;
      if (place < .5) { s.base = vec3(.90, .52, .012) * (.93 + .14 * fbm(p / 220. + 3.)); float cut = noise(spin(.5) * p / vec2(420., 1.3) + 40.); s.base = mix(s.base, vec3(.95, .74, .26), .5 * smoothstep(.93, .97, cut) * smoothstep(.55, .7, noise(p / 170.))); s.base *= 1. - .5 * smoothstep(.975, .99, noise(p / 3.1 + 9.)); s.gloss = .34; word *= 1. - .85 * smoothstep(.72, .80, noise(p / 3.4)) * smoothstep(.66, .80, fbm(p / 60. + 2.)); s.base = mix(s.base, paint, word * .98); s.gloss = mix(.34, .06, word); }
      else if (place < 1.5) { vec2 q = p - vec2(roll, 0.); s.base = vec3(.012, .070, .43) * (.82 + .36 * fbm(q / 90.)); float rub = smoothstep(.50, .78, fbm(q / vec2(190., 60.) + 5.)) * smoothstep(.1, 1.8, h); s.base = mix(s.base, vec3(.16, .25, .55), rub * .45); s.gloss = .30; word *= 1. - .9 * smoothstep(.62, .74, noise(q / 3.)) * smoothstep(.42, .7, fbm(q / 50. + 8.)); s.base = mix(s.base, paint, word * .95); s.gloss = mix(.30, .08, word);
        { vec2 a = spin(-.16) * (q - vec2(168., 74.)), hs = vec2(300., 190.); float d = box(a, hs, 6.); s.base *= 1. - .75 * smoothstep(9., -6., box(a - vec2(7., 9.), hs, 6.)) * step(0., d); if (d < 0.) { float e = min(hs.x - abs(a.x), hs.y - abs(a.y)), band = fract((a.x + a.y) / 92.); s.base = vec3(.80, .66, .68) * (.95 + .08 * noise(a / 2.)); if (e < 21.) s.base = mix(s.base, band < .33 ? vec3(.70, .03, .03) : band > .5 && band < .83 ? vec3(.02, .10, .42) : s.base, .94); s.n = normalize(vec3((noise(a / 1.6) - .5) * .25, 0., 1.)); s.gloss = .1; } }
        if (p.y > 1012.) { s.base = vec3(.86, .48, .01) * (.86 + .2 * fbm(vec2(p.x / 90., p.y / 30.))) * (1. - .5 * smoothstep(.93, .97, noise(p / 5.))); s.gloss = .45; float bolt = length(vec2(mod(p.x, 420.) - 210., p.y - 1052.)); s.base = mix(s.base, vec3(.30, .32, .34), smoothstep(13., 11.5, bolt)); s.base *= 1. - .6 * smoothstep(2.4, 0., abs(bolt - 14.)); s.base *= mix(.15, 1., smoothstep(1012., 1019., p.y)); } }
      else if (place < 2.5) {   // painted steel, worn by elbows, and the ink pad
        s.base = vec3(.004, .150, .078) * (.84 + .34 * fbm(p / 150.)); float rub = noise(spin(.7) * p / vec2(300., 1.5)) * smoothstep(.45, .7, fbm(p / 210. + 9.)); s.base = mix(s.base, vec3(.05, .30, .19), .5 * smoothstep(.55, .8, rub)); s.base *= 1. - .6 * smoothstep(.965, .985, noise(p / 4.)); s.gloss = .5; s.base = mix(s.base, paint, word * .95);
        vec2 a = spin(.12) * (p - vec2(120., 250.)), hs = vec2(136., 190.); float d = box(a, hs, 16.); s.base *= 1. - .8 * smoothstep(16., -10., box(a - vec2(-9., 12.), hs, 16.)) * step(0., d); if (d < 0.) { float in_ = box(a, hs - 20., 6.); s.base = vec3(.62, .64, .66); s.gloss = .8; s.n = normalize(vec3(a / hs * smoothstep(-8., 0., d) * 1.2, 1.)); if (in_ < 0.) { float cloth = sin(a.x * 1.5) * sin(a.y * 1.5); s.base = vec3(.10, .028, .36) * (.65 + .25 * cloth + .5 * fbm(a / 60.)) * mix(.35, 1., smoothstep(0., -14., in_)); s.n = normalize(vec3((fbm(a / 50.) - .5) * .5, (fbm(a / 50. + 9.) - .5) * .5, 1.)); s.gloss = .35; } } }
      else if (place < 3.5) {   // a wet road that runs under red wires
        vec2 q = vec2(p.x, p.y + roll); float far = noise(vec2(q.x / 5., q.y / 90.)) * .5 + noise(vec2(q.x / 2.2, q.y / 60.)) * .5, pud = smoothstep(.45, .62, fbm(vec2(q.x / 260., q.y / 900.) + 4.)); vec3 b = mix(vec3(.030, .042, .066), vec3(.10, .135, .19), pud) * (.55 + .9 * far); 
        b += vec3(.5, .55, .62) * pow(noise(vec2(q.x / 34., q.y / 420. + 3.)), 6.) * .7; s.base = b; s.gloss = .15;
        for (int k = 0; k < 2; k++) { float x = k == 0 ? wire(p.y - 34.) : wire(p.x - 20.), r = k == 0 ? 11. : 9.; vec2 along = k == 0 ? p.xy : p.yx; float sh = k == 0 ? wire(p.y - 34. - 14.) : wire(p.x - 20. - 12.); s.base *= 1. - .35 * smoothstep(r + 7., r - 4., sh); if (x < r) { float u = (mod((k == 0 ? p.y - 34. : p.x - 20.) + 75., 150.) - 75.) / r, bow = sqrt(max(0., 1. - u * u)); s.n = k == 0 ? vec3(0., u, bow) : vec3(u, 0., bow); s.base = vec3(.62, .022, .012) * (.8 + .3 * noise(along / vec2(50., 5.))); s.gloss = .85; float bead = noise(along / vec2(9., 7.)); s.n = normalize(s.n + .7 * vec3(dFdx(bead), dFdy(bead), 0.) * smoothstep(.55, .75, bead)); s.base *= smoothstep(r, r - 2., x) * .75 + .25; } }
        s.base = mix(s.base, paint, word); if (word > .5) { s.n = vec3(0, 0, 1); s.gloss = 0.; } }
      else { vec2 root; vec4 k = tuft(p, root); float w = texture(words, (mix(p, root, .6) * cam.z + (vec2(960., 540.) - cam.xy * cam.z) - wordsAt) / vec2(${W}, ${H})).r, rim = box(p - vec2(960., 540.), vec2(932., 512.), 26.); vec3 dye = mix(vec3(.56, .052, .010), vec3(1.12, 1.10, 1.02), smoothstep(.3, .55, w)); s.base = dye * (.74 + .34 * k.z) * (.86 + .28 * noise(root / 60.)) * mix(1., mix(.36, .72, w), smoothstep(.5, 1.4, k.y)); s.n = normalize(vec3((p - root) / 6. * .7 + (k.w - .5) * .35, 1.)); s.gloss = .05; s.base *= 1. - .35 * smoothstep(.55, .75, fbm(p / 130. + 7.)) * .5;
        if (rim > 26.) { vec2 k = p - 40., id = floor(k / 230.), f = mod(k, 230.); float joint = min(min(f.x, 230. - f.x), min(f.y, 230. - f.y)); s.base = mix(vec3(.66, .69, .70), vec3(.022, .028, .040), mod(id.x + id.y, 2.)) * (.9 + .2 * fbm(p / 60.)); s.base = mix(vec3(.10, .10, .10), s.base, smoothstep(1.5, 3., joint)); s.gloss = .6; s.n = vec3(0, 0, 1); s.base *= 1. - .6 * exp(-(rim - 26.) / 9.); }
        else if (rim > 0.) { s.base = vec3(.018, .020, .024) * (.8 + .5 * noise(p / 3.)); s.n = normalize(vec3(clamp((p - vec2(960., 540.)) / vec2(932., 512.), -1., 1.) * smoothstep(8., 0., rim) * .8, 1.)); s.gloss = .3; } }
      return s; }

    // ---- Light. How much of the lamp comes to a place on the table. ----
    float beam(vec2 p) {
      if (place < .5) { vec2 q = p; q.x += (q.y - 540.) * .42; float w = 46., a = smoothstep(180. - w, 180. + w, q.x) * smoothstep(1980. + w, 1980. - w, q.x), bar = smoothstep(14., 58., abs(q.x - 1080.)) * smoothstep(12., 50., abs(p.y + q.x * .06 - 700.)); return mix(.60, 1.06, a * bar); }
      if (place < 1.5) return .92 + .12 * sin(p.x / 420. + 1.);
      if (place < 2.5) return .05 + 1.17 * exp(-pow(length((p - vec2(1060., 470.)) / vec2(900., 660.)), 2.6) * 1.15);
      if (place < 3.5) return .98;
      vec2 q = p - vec2(980., 420.); q.x -= q.y * .5; return .66 + .30 * slit * smoothstep(40., -40., box(q, vec2(620., 60. + 130. * slit), 4.)); }
    vec3 lit(Stuff s, vec3 pos, float shade, float hollow) { vec3 L = normalize(lamp - pos), h = normalize(L + vec3(0, 0, 1)); float b = beam(pos.xy) * shade, m = mix(10., 130., s.gloss); vec3 l = warm * b * max(dot(s.n, L) * .72 + .28 * L.z, 0.) / max(L.z, .3) + fill * hollow * (.7 + .3 * s.n.z); return s.base * l + warm * b * s.gloss * s.gloss * pow(max(dot(s.n, h), 0.), m) * .55; }

    // ---- The card and the envelope. p runs from 0 to S. ----
    float post(vec2 p) { vec2 c = p - vec2(${POST[0] + POST[2] / 2}., ${POST[1] + POST[3] / 2}.), h = vec2(${POST[2] / 2}., ${POST[3] / 2}.); float d = box(c, h, 1.); vec2 k = vec2(12.5, 12.266), q = mod(c + h, k) - k / 2.; float side = min(length(vec2(q.x, abs(c.y) - h.y)), length(vec2(abs(c.x) - h.x, q.y))); return max(d, 4.1 - side); }
    vec2 slipped(vec2 p) { return spin(-.075) * (p - slipAt - slip.xy); }
    float creased(vec2 p) { return abs(dot(p - vec2(1290., 640.), normalize(vec2(.62, .78))) + 3. * (noise(p / 40.) - .5)); }
    float high(vec2 p) { float h = (noise(p / 1.6) - .5) * .34 + (noise(p / 4.3) - .5) * .26 + (fbm(p / 300. + kind * 7.) - .5) * 9.; vec4 k = texture(more, p / S); vec2 cell = p * ${FINE}; vec4 e = texelFetch(more, clamp(ivec2(cell), ivec2(0), textureSize(more, 0) - 1), 0); if (e.a < now && abs(e.b - 1.) < .1) h -= 1.5 * smoothstep(1.4, -1.8, k.r) * k.g - .35 * smoothstep(4.5, 1.8, k.r) * smoothstep(.2, 1.4, k.r);
      h += 1.5 * smoothstep(.7, -.7, post(p)); if (kind < .5) h -= age * 2.6 * exp(-creased(p) / 2.4); if (slip.w > .5) h += 2.6 * smoothstep(.7, -.7, box(slipped(p), vec2(${SW / 2}, ${SH / 2}), 1.)); vec4 m = texture(marks, p / S); h -= .35 * max(m.r, m.g); return h; }
    void written(inout vec3 b, inout float gloss, sampler2D map, vec2 p, float tooth) {
      vec4 k = texture(map, p / S), e = texelFetch(map, clamp(ivec2(p * ${FINE}), ivec2(0), textureSize(map, 0) - 1), 0); if (e.a > now || k.r > 12.) return; float fresh = smoothstep(.7, 0., now - e.a), d = k.r;
      if (e.b < .5) { d += (noise(p / vec2(5., 1.4)) + noise(p / vec2(1.4, 5.)) - 1.) * .55; float full = smoothstep(.65, -.45, d), thick = clamp(k.g * .95 + (noise(p / 9.) - .5) * .7, 0., 1.), rim = exp(-pow((d + 1.) / .9, 2.)); vec3 c = mix(vec3(.030, .085, .46), vec3(.002, .008, .10), clamp(thick + .3 * rim, 0., 1.)); if (wet > 0.) { float run = wet * smoothstep(.62, .76, fbm(p / 60. + 4.)); b = mix(b, vec3(.16, .26, .62), run * .55 * smoothstep(12., 0., k.r)); } b = mix(b, c, full * .95); gloss = mix(gloss, .75, full * fresh); }
      else if (e.b < 1.5) { float full = smoothstep(.6, -.5, d) * mix(1., smoothstep(.10, .34, noise(p / vec2(2.2, 1.6))), .55 * (1. - k.g)); b = mix(b, vec3(.004, .004, .010), full * .97); gloss = mix(gloss, .62, full); }
      else if (e.b < 3.5) { bool red = e.b < 2.5; float full = smoothstep(-.10, .26, k.g * 1.05 - tooth * .92 + (red ? .36 : .30) - smoothstep(-2.6, 1.3, d) * .85) * smoothstep(1.8, .2, d); b = mix(b, red ? vec3(.66, .022, .020) : vec3(.045, .050, .062), full * (red ? .93 : .90)); gloss = mix(gloss, red ? .12 : .40, full); }
      else if (e.b < 4.5) { d += (fbm(p / 4.) - .5) * 1.6; float full = smoothstep(.9, -.6, d); b = mix(b, vec3(.004, .30, .085) * (.78 + .5 * noise(p / vec2(30., 5.))) * (1. - .25 * exp(-pow((d + 1.) / 1.2, 2.))), full * .93); }
      else { float full = smoothstep(.7, -.6, d); b = mix(b, mix(vec3(.05, .07, .20), vec3(.010, .014, .055), k.g), full * .95); gloss = mix(gloss, .3, full); } }
    float rubber(float m, vec2 p, float n) { float t = (noise(p / 2.6 + n) - .5) * .8 + (noise(p / 7. + n) - .5) * .5 + (fbm(p / 70. + n) - .5) * 1.3; return smoothstep(.25, .75, m) * smoothstep(-.42, .12, t + .24 + .35 * (1. - m)); }
    vec3 tint(vec2 p) { vec2 q = p / 9.; float a = abs(fract(q.x + .28 * sin(q.y * 1.1)) - .5), b = abs(fract(q.y + .28 * sin(q.x * 1.1)) - .5); float l = smoothstep(.17, .10, min(a, b)); return mix(vec3(.80, .83, .86), vec3(.045, .145, .60), l * .92); }
    vec4 drops(vec2 p) { vec4 o = vec4(0, 0, 0, 0); for (int k = 0; k < 2; k++) { float g = k == 0 ? 92. : 47.; vec2 i = floor(p / g), f = p / g - i; float r = hash(i + 3.1 * float(k) + 1.), born = 12.1 + 3.6 * hash(i + 9.4 + float(k)); if (r < .70 || now < born) continue; vec2 c = .3 + .4 * vec2(hash(i + 1.7), hash(i + 5.3)); float big = (.10 + .15 * hash(i + 8.8)) * smoothstep(0., .07, now - born), d = length((f - c) * (1. + .16 * vec2(sin(r * 40.), -sin(r * 40.))) + .03 * (noise(p / 7.) - .5)) / big; if (d < 1.) o = vec4((f - c) / big, 1., d); else if (d < 1.6) o.w = max(o.w, 0.); float ring = (now - born) / .25; if (ring < 1.) o.w = max(o.w, (1. - ring) * smoothstep(.12, 0., abs(length(f - c) - .42 * ring))); } return o; }
    Stuff paper(vec2 p, bool back) { Stuff s; float tooth = noise(p / 1.5) * .6 + noise(p / 3.) * .4, d = box(p - HALF, HALF, 7.);
      s.base = (kind < .5 ? vec3(.70, .795, .865) : vec3(.765, .785, .79)) * (.965 + .05 * tooth) * (.965 + .07 * fbm(p / 130.)); s.gloss = .08; float h = high(p); s.n = normalize(vec3(h - high(p + vec2(1, 0)), h - high(p + vec2(0, 1)), 1.7));
      if (kind > .5) { s.base *= 1. - .035 * smoothstep(.2, .8, tint(p + 400.).b - tint(p + 400.).r); }
      if (kind < .5) { float r = length(p - vec2(596., 560.)) + 9. * (noise(p / 44.) - .5); s.base *= 1. - step(${"12.1"}, now) * vec3(.42, .60, .76) * (exp(-pow((r - 128.) / 3.4, 2.)) * smoothstep(.2, .6, noise(p / 40. + 3.)) + .16 * smoothstep(131., 122., r) * smoothstep(100., 126., r)); }
      vec4 f = texture(face, p / S); vec3 fc = f.a > 0. ? pow(f.rgb, vec3(2.2)) : vec3(0); s.base = mix(s.base, fc, f.a * (post(p) < 0. ? .96 : .86 * smoothstep(.05, .3, tooth))); float ps = post(p); if (ps > 0.) { s.base *= 1. - .42 * exp(-max(post(p - vec2(1.6, 2.)), 0.) / 1.8); if (ps < .8) s.base *= 1.; }
      written(s.base, s.gloss, own, p, tooth); written(s.base, s.gloss, more, p, tooth);
      vec4 m = texture(marks, p / S); s.base = mix(s.base, s.base * vec3(.20, .045, .50), rubber(m.r, p, 3.) * .97); s.base = mix(s.base, s.base * vec3(.80, .035, .10), rubber(m.g, p, 41.) * .97);
      if (kind < .5) { float c = creased(p); s.base = mix(s.base, vec3(.88, .90, .91), age * .8 * smoothstep(2.6, .6, c) * smoothstep(.3, .7, noise(p / 5.))); float worn = age * smoothstep(9., 0., -d + 7. * noise(p / 13.) - 10. * smoothstep(120., 0., HALF.x + HALF.y - abs(p.x - HALF.x) - abs(p.y - HALF.y))); s.base = mix(s.base, vec3(.84, .84, .82) * (.8 + .3 * noise(p / 2.)), worn * .75); s.base *= 1. - age * .16 * smoothstep(.55, .8, fbm(p / 80. + 50.)); }
      if (slip.w > .5) { vec2 q = slipped(p); vec2 hs = vec2(${SW / 2}, ${SH / 2}); float e = box(q, hs, 1.), far = 3. + slip.z * 60.; s.base *= 1. - .5 * smoothstep(far * .5 + 1., -far * .5 - 1., box(q - vec2(1., 1.2) * far * .6, hs, 2.)) * step(0., e); if (e < 0.) { s.base = pow(texture(slipArt, (q + hs) / (2. * hs)).rgb, vec3(2.2)) * (.9 + .12 * tooth); s.gloss = .22; } }
      if (wet > 0.) { vec4 w = drops(p); if (w.z > .5) { float low = dot(w.xy, vec2(.55, .80)); s.base *= (.62 + .62 * smoothstep(-.7, .9, low)) * mix(1., .55, smoothstep(.86, 1., w.w)); s.n = normalize(vec3(w.xy * .8 * w.w, .75)); s.gloss = .97; s.base += .55 * smoothstep(.16, .04, length(w.xy - vec2(-.38, -.46))); } s.base *= 1. - .25 * wet * smoothstep(.62, .76, fbm(p / 60. + 4.)); }
      return s; }
    Stuff picture(vec2 p) { Stuff s; p.x = S.x - p.x; vec2 q = spin(.26) * p / 5.2; float dot_ = length(fract(q) - .5); vec3 c = pow(texture(front, p / S).rgb, vec3(2.2)); float l = dot(c, vec3(.3, .6, .1)); c = mix(c, c * (dot_ < .62 * sqrt(1. - l) ? .72 : 1.10), .8); float h = noise(p / 5.) * .10 + 4. * fbm(p / 280.), h1 = noise((p + vec2(1, 0)) / 5.) * .10 + 4. * fbm((p + vec2(1, 0)) / 280.), h2 = noise((p + vec2(0, 1)) / 5.) * .10 + 4. * fbm((p + vec2(0, 1)) / 280.); s.base = c * vec3(.92, .90, .84); s.n = normalize(vec3(h - h1, h - h2, 1.6)); s.gloss = .62; return s; }
    // The back of the envelope: the pocket and its folds, and the flap that gives the product its name. y runs from the upper edge down.
    float flapEdge(vec2 p) { float r = p.y / 470.; return max(abs(p.x - HALF.x) - (HALF.x - 1.) * (1. - smoothstep(0., 1., r) * .12 - r * .88), p.y - 446.) / 1.25; }
    Stuff outside(vec2 p, bool shut) { Stuff s; float tooth = noise(p / 1.5) * .6 + noise(p / 3.) * .4; s.base = vec3(.765, .785, .79) * (.965 + .05 * tooth) * (.965 + .07 * fbm(p / 130.)); s.gloss = .08; vec2 c = vec2(abs(p.x - HALF.x), p.y); float side = (c.y - 60. - (HALF.x - c.x) * .80) / 1.28, low = (S.y - c.y - (HALF.x - c.x) * .74 - 6.) / 1.24; bool lower = low < 0. ; float e = lower ? -low : 99.; s.base *= lower ? 1. : .965; s.base *= 1. - .35 * exp(-max(low, 0.) / 2.5) * step(0., low); s.base += .06 * smoothstep(2., 0., abs(low + 1.2)); vec2 g = vec2(noise(p / 1.6) - noise((p + vec2(1, 0)) / 1.6), noise(p / 1.6) - noise((p + vec2(0, 1)) / 1.6)) * .34; s.n = normalize(vec3(g, 1.7));
      if (shut) { float d = flapEdge(p); s.base *= 1. - .42 * exp(-max(d, 0.) / 5.) * step(0., d); if (d < 0.) { s.base = vec3(.785, .805, .81) * (.965 + .05 * tooth); s.base += .07 * smoothstep(3., 0., -d); } }
      return s; }
    float seen(float d) { return clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.); }

    void main() {
      vec2 px = vec2(gl_FragCoord.x, ${H}. - gl_FragCoord.y), g = cam.xy + (px - vec2(960., 540.)) / cam.z; vec3 eye = vec3(cam.xy, EYE), pos = vec3(g, 0.), dir = pos - eye, c;
      Stuff s = ground(g, px); vec3 toLamp = lamp - pos;
      // shadow of the sheet on what it lies on
      float shade = 1., hollow = 1.; { float down = dot(toLamp, N), k = dot(at - pos, N) / down; if (at.z < 4. && abs(N.z) > .95) k = .004; vec3 q = pos + toLamp * k - at; vec2 l = vec2(dot(q, U), dot(q, V)); float z = max(at.z, k * lamp.z), pen = 2.5 + z * .22, curl = 9. * smoothstep(300., 0., HALF.x + HALF.y - abs(l.x) - abs(l.y)); if (k > 0. && k < 1.) shade = 1. - .92 * smoothstep(pen + curl, -pen - curl * .3, box(l - vec2(3., 4.) * step(z, 12.) - curl * .35, HALF, 8.)); float near = box(vec2(dot(pos - at, U), dot(pos - at, V)), HALF, 8.); hollow = 1. - .55 * exp(-max(near, 0.) / 13.) * exp(-at.z / 40.) * step(.95, abs(N.z)); }
      // the flap on its hinge, as the eye sees it: how far down it, and which of its sides
      float leaf = -cos(fold) * EYE + (g.y - cam.y) * sin(fold); vec2 hinge = vec2(0, (g.y - env.y) * EYE / leaf); hinge.x = cam.x + (g.x - cam.x) * (EYE - hinge.y * sin(fold)) / EYE - env.x;
      if (packed > .5) { vec2 e = g - env; float d = box(e - HALF, HALF, 8.); shade = min(shade, 1. - .9 * smoothstep(4., -4., d - 3.)); hollow = min(hollow, 1. - .5 * exp(-max(d, 0.) / 12.)); if (fold < 1.57) { vec2 f = vec2(e.x, -e.y / max(cos(fold), .05)); shade = min(shade, 1. - .8 * smoothstep(9., -5., max(flapEdge(f - vec2(5., -9.)), -f.y - 4.))); } }
      c = lit(s, pos, shade, hollow);
      if (packed > .5) {   // back wall, its lining, and the flap standing open
        vec2 e = g - env; Stuff in_; in_.base = tint(e); in_.n = vec3(0, 0, 1); in_.gloss = .08; float dc = box((g - at.xy) / mini, HALF, 7.), sh = 1. - .55 * smoothstep(7., -5., box((g - at.xy - vec2(5., 7.)) / mini, HALF, 7.)); c = mix(c, lit(in_, pos, sh, sh), seen(box(e - HALF, HALF, 8.)));
        if (leaf < 0.) { vec2 f = hinge; if (f.y > 0. && f.y < 460.) { float d = flapEdge(f); in_.base = tint(f + 3.) * mix(1., .72, sin(fold)); float gum = smoothstep(-60., -52., d) * smoothstep(-8., -14., d); in_.base = mix(in_.base, vec3(.74, .76, .72), gum * .86); in_.gloss = .1 + gum * .5; in_.n = normalize(vec3((noise(f / 9.) - .5) * .2 * gum, .0, 1.)); c = mix(c, lit(in_, pos, sh, 1.), clamp(.5 - d * cam.z, 0., 1.)); } } }
      { float k = dot(at - eye, N) / dot(dir, N); vec3 q = eye + dir * k; vec2 l = vec2(dot(q - at, U), dot(q - at, V)); float d = box(l, HALF, kind < .5 ? 7. : 9.); bool back = dot(N, dir) > 0.; float a = clamp(.5 - d * cam.z / k / max(abs(N.z), .15), 0., 1.); if (kind < .5) a *= smoothstep(-.8, .8, -d + 1.6 * age * (noise(l / 9.) - .75) * 2.);
        if (a > 0. && k > 0.) { vec2 p = l + HALF; Stuff o; if (back) { if (kind < .5) o = picture(p); else o = outside(vec2(S.x - p.x, p.y), true); } else o = paper(p, back); vec3 T = o.n; if (back) T.xz *= vec2(-1., 1.); o.n = normalize(U * T.x * (back ? -1. : 1.) + V * T.y + N * T.z * (back ? -1. : 1.)); 
          float under = 1.; if (stampy.w > 0.) { vec2 w = (q.xy - stampy.xy) + (q - lamp).xy / lamp.z * -stampy.z * 0. - vec2(.5, .6) * stampy.z * .5; float ds = stampy.w < 1.5 ? length(w) - 98. : box(w, vec2(196., 88.), 12.); under = 1. - .75 * smoothstep(6. + stampy.z * .35, -6. - stampy.z * .35, ds); }
          float rim = smoothstep(2.2, .2, -d); vec3 o1 = lit(o, q, under, 1.) * (1. + rim * .10); c = mix(c, o1, a); } }
      if (packed > .5) {   // the pocket goes over the card, and the flap over both
        vec2 e = g - env; float notch = (30. + (HALF.x - abs(e.x - HALF.x)) * .30) - e.y, d = max(box(e - HALF, HALF, 8.), notch * .95); float over = box((g - at.xy) / mini, HALF, 7.); if (d > 0.) c *= 1. - .30 * exp(-d / 7.) * step(over, 0.) * step(0., e.y + 30.);
        Stuff o = outside(e, false); vec2 bulge = smoothstep(26., 0., abs(vec2(box(e - HALF, HALF - 20., 7.)))); o.base += .05 * smoothstep(2.4, 0., -notch) * step(notch, 0.); c = mix(c, lit(o, pos, 1., 1.), seen(d));
        if (leaf >= 0.) { vec2 f = hinge; if (f.y > 0. && f.y < 900.) { float q = flapEdge(f), lift = sin(fold) * 40.; if (q > 0.) c *= 1. - .45 * exp(-q / (5. + lift)) * step(0., e.y); o = outside(vec2(2000., 300.), false); o.base = vec3(.785, .805, .81) * (.95 + .07 * noise(f / 1.6)) * mix(1., .82, sin(fold)); o.base += .07 * smoothstep(3., 0., -q); c = mix(c, lit(o, pos, 1., 1.), clamp(.5 - q * cam.z, 0., 1.)); } } }
      if (stampy.w > 0.) {   // the stamp from above: plate, wood, knob
        float big = EYE / (EYE - stampy.z); vec2 w = (g - stampy.xy) / big; bool round_ = stampy.w < 1.5; float d = round_ ? length(w) - 96. : box(w, vec2(194., 86.), 12.), blur = 1. + stampy.z * .012; float a = smoothstep(blur, -blur, d); float r = length(w); Stuff o; o.base = vec3(.022, .024, .030); o.gloss = .45; o.n = normalize(vec3(w / max(r, 1.) * smoothstep(-12., 0., d) * .9, 1.)); vec3 b = lit(o, vec3(g, 0.), 1., 1.); float sh = smoothstep(16., -10., length(w - vec2(9., 11.)) - 52.); b *= 1. - .6 * sh; float kn = length(w) - 52.; if (kn < 1.) { float u = clamp(r / 52., 0., 1.); o.base = vec3(.74, .045, .018); o.gloss = .9; o.n = normalize(vec3(w / 52. * (.25 + .9 * u * u), sqrt(max(.05, 1. - u * u * .9)))); b = mix(b, lit(o, vec3(g, 0.), 1., 1.) + vec3(.5) * smoothstep(12., 5., length((w + vec2(17., 20.)) * vec2(1., 1.5))) * .8, smoothstep(blur, -blur, kn)); } c = mix(c, b, a); }
      // the camera: corners, shoulder, black that is not quite black, a little less colour, grain
      vec2 v = (px - vec2(960., 540.)) / 1920.; c *= 1. - .55 * dot(v, v); c = mix(c, 1. - exp(-max(c - .62, 0.) / .38) * .38, step(.62, c)); c = mix(vec3(dot(c, vec3(.21, .72, .07))), c, .95) * .985 + .0022; c = pow(max(c, 0.), vec3(1. / 2.2)); float n = hash(floor(px / 1.7) + seed * 17.3) + hash(px + seed * 31.7) - 1.; c += n * .028 * (1. - .5 * c.g); colour = vec4(c, 1); }`;
const program = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1, 0, 1); }"], [gl.FRAGMENT_SHADER, CODE]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); gl.useProgram(program); const spot = {}, put = (n, v) => { const u = spot[n] ??= gl.getUniformLocation(program, n); if (Array.isArray(v)) gl[`uniform${v.length}f`](u, ...v); else gl.uniform1f(u, v); };
// ---- Where the mail is, moment by moment. ----
const pose = (x, y, z = 0, yaw = 0, flip = 0, nod = 0, mini = 1) => { const [cy, sy, cf, sf, cn, sn] = [Math.cos(yaw), Math.sin(yaw), Math.cos(flip), Math.sin(flip), Math.cos(nod), Math.sin(nod)], turn = ([a, b, c]) => [a * cy - b * sy, a * sy + b * cy, c];
  return { at: [x, y, z + (CW / 2) * Math.abs(sf) + (CH / 2) * Math.abs(sn)], U: turn([cf, 0, -sf]).map((v) => v / mini), V: turn([sf * sn, cn, cf * sn]).map((v) => v / mini), N: turn([sf * cn, -sn, cf * cn]), mini }; };
const jolt = (t, at, size = 1) => { const p = t - at; return p < 0 || p > .3 ? [0, 0] : [size * 5 * Math.sin(p * 70) * Math.exp(-p * 16), size * 7 * Math.cos(p * 62) * Math.exp(-p * 16)]; };
const PLACES = [
  { lamp: [-900, -900, 2100], warm: [1.02, .99, .93], fill: [.20, .22, .26], paint: [.004, .022, .105] },
  { lamp: [200, -1500, 1900], warm: [.80, .86, .90], fill: [.25, .28, .33], paint: [.86, .88, .88] },
  { lamp: [1650, -250, 1150], warm: [1.30, 1.16, .92], fill: [.04, .06, .085], paint: [2.0, 1.98, 1.86] },
  { lamp: [900, -1400, 2600], warm: [.50, .56, .64], fill: [.36, .41, .48], paint: [1.1, 1.1, 1.1] },
  { lamp: [1268, -3068, 3300], warm: [.90, .89, .88], fill: [.30, .33, .38], paint: [.8, .8, .8] }];
const JOG = (t) => { const k = (n) => Math.sin(t * n) ; return { x: 5 * k(9.1) + 3 * k(23.3), y: 6 * k(11.7 + .3) + 3 * k(27.1), a: .006 * k(8.3) + .003 * k(19.7), z: 6 + 6 * Math.abs(k(12.1)) }; };

function scene(t) {
  const s = { kind: 0, now: t, age: 0, wet: 0, slit: 0, roll: 0, words: [0, 0], cam: [960, 540, 1], packed: 0, fold: 0, env: [0, 0], slip: [0, 0, 0, 0], stamps: [], hits: [] };
  const mail = (p) => Object.assign(s, p), card = ONCARD.map((m, i) => [m, [AT.rec1, AT.rec2, AT.rec3][i], HOPS[i]]);
  if (t < AT.table) s.hits = [...card.map(([m, at, time], i) => ({ x: m[0], y: m[1], turn: m[2], at, time })), { x: 800, y: 160, at: AT.customs, customs: 1 }];
  if (t < AT.belt) { const p = away(ramp(t, AT.go1, AT.belt), 2.4); s.place = 0; mail(pose(1216 + 1500 * p, 556 - 60 * p, 90 * soft(ramp(p, 0, .3)), -.03 + .10 * p)); }
  else if (t < AT.night) { const x = -1950 * (1 - out(ramp(t, AT.belt, AT.stop), 2.6)) + 2100 * away(ramp(t, AT.go2, AT.night + .1), 2.3), k = t - AT.stop, rock = k > 0 && k < .5 ? 9 * Math.sin(k * 26) * Math.exp(-k * 9) : 0; s.place = 1; s.roll = x + rock; s.words = [x + rock, 0]; mail(pose(1222 + x + rock * 1.4, 528, 0, .032)); s.age = .25; }
  else if (t < AT.rain) { const p = ramp(t, AT.night, AT.night + .38), q = soft(ramp(t, AT.turn, AT.turn + .62)), g = away(ramp(t, AT.go3, AT.rain + .05), 2.4); s.place = 2; s.cam = [960, 540, 1.13 + .05 * soft(ramp(t, AT.turn, AT.go3))]; mail(pose(975 + 260 * (1 - out(p, 2)), 545 - 50 * g - 120 * (1 - out(p, 2)), 900 * (1 - p) ** 2 + 130 * g, .02 - .30 * (1 - out(p, 2)) - .03 * g - .03 * (1 - q), Math.PI * (1 - q))); s.age = .4; }
  else if (t < AT.mat) { const j = JOG(t), p = ramp(t, AT.rain, AT.rain + .3), g = away(ramp(t, AT.go4, AT.mat + .05), 2); s.place = 3; s.roll = -t * 2300; s.cam = [960 + j.x * .3, 540 + j.y * .3, 1.08]; mail(pose(985 + j.x, 548 + j.y - 60 * (1 - out(p)) - 20 * g, j.z + 170 * (1 - p) ** 2 + 260 * g, -.055 + j.a - .12 * g)); s.age = .7; s.wet = ramp(t, AT.rain + .4, AT.go4); }
  else if (t < AT.table) { const p = ramp(t, AT.mat, AT.land), k = t - AT.land; s.place = 4; s.age = 1; s.wet = .8; s.cam = [960, 540, .95]; mail(pose(1256 - 50 * (1 - p), 560 - 40 * (1 - p) ** 1.4, 400 * (1 - p * p), .045 - .15 * (1 - p), 0, .20 * (1 - p))); s.slit = 1 - soft(ramp(t, AT.land + .1, AT.land + .32)); }
  else if (t < AT.last && t < AT.pass[0]) { const y = 690; s.place = 0; s.now = 3; const up = heavy(ramp(t, AT.slide, AT.inside)), f = Math.PI * heavy(ramp(t, AT.fold, AT.shut)), pan = 120 * soft(ramp(t, AT.fold, AT.shut + .3)); s.cam = [960, 540 + pan, .86]; s.words = [0, -pan * .86]; const X = 1372;
    if (t < AT.over) { mail(pose(X, y + 10, 1, .0, 0, 0, .945)); s.packed = 1; s.env = [X - CW / 2, y - CH / 2 + 1250 * (1 - up)]; s.fold = f; }
    else { const q = ramp(t, AT.over, AT.pass[0]) ** 1.8; s.kind = 1; mail(pose(X - 330 * q, y - 30 * q, 0, 0, Math.PI * (1 - .5 * q))); } }
  else if (t < AT.last) { const i = AT.pass.findLastIndex((a) => t >= a), k = t - AT.pass[i], j = i === 2 ? JOG(t) : { x: 0, y: 0, a: 0, z: 0 }; s.place = i + 1; s.kind = 1; s.cam = [960, 540, .95]; if (i === 2) s.roll = -t * 2300; const q = i ? 1 : out(ramp(t, AT.pass[0], AT.pass[0] + .3), 2), hop = i ? 40 * Math.max(0, 1 - k / .16) ** 2 : 0;
    mail(pose(1236 + j.x - 220 * (1 - q), 556 + j.y, j.z + hop * 3, [-.02, .025, -.03, .015][i] + j.a, Math.PI * .5 * (1 - q))); s.wet = i > 1 ? .5 : 0; s.hits = ONMAIL.map((m, n) => ({ x: m[0], y: m[1], turn: m[2], at: AT.pass[n] + .42, time: HOPS[n] })); }
  else { const p = ramp(t, AT.last, AT.there); s.place = 0; s.kind = 2; s.now = 3; s.cam = [960, 540, .95]; mail(pose(1236 + 300 * (1 - out(p, 2)), 556 - 200 * (1 - p), 1100 * (1 - p) ** 2, -.025 + .5 * (1 - out(p, 2)))); s.hits = ONMAIL.map((m, n) => ({ x: 2040 - m[0] + (n - 2) * 20 - 60 * (n === 1), y: m[1] + 14 * (n % 2), turn: -m[2], at: 0, time: ["19:05", "19:31", "20:12", "20:40"][n] })); }
  if (s.kind === 0 && s.now >= AT.slip - .2 && t < AT.table) { const p = ramp(t, AT.slip - .2, AT.slip); s.slip = [120 * (1 - p), -620 * (1 - p), (1 - p) ** 1.2, 1]; }
  return s;
}
const heavy = (p) => p * p * p * (p * (6 * p - 15) + 10);

// ---- The film's own words. They are painted on whatever the mail lies on. ----
const w = sheet(W, H), wordsMap = texture(), LEFT = 84;
function words(t) {
  w.globalCompositeOperation = "source-over"; w.fillStyle = "#000"; w.fillRect(0, 0, W, H); w.fillStyle = "#fff"; w.textAlign = "left";
  const say = (lines, y, size, weight = 600, step = 1.08) => stage.says(lines.join(" "), () => lines.forEach((l, i) => { w.font = `${weight} ${size}px ${GILL}`; w.letterSpacing = `${-.012 * size}px`; w.fillText(l, LEFT, y + i * size * step); }));
  const tag = (what) => { say(["Flap"], 172, 128, 700); say([what], 244, 46); };
  if (t < AT.belt) { tag("Private e-mail"); say(["An ordinary", "e-mail is", "a postcard."], 806, 84); }
  else if (t < AT.night) say(["Every server", "on the way", "can read it."], 806, 84);
  else if (t >= AT.mat && t < AT.table) { if (t >= AT.land + .15) say(["Delivered."], 868, 84, 700); if (t >= AT.also) say(["Already read."], 960, 76, 700); }
  else if (t >= AT.table && t < AT.pass[0]) say(["Flap puts", "the same words", "in an envelope."], 806, 78);
  else if (t >= AT.pass[0] && t < AT.pass[3]) say(["They still see", "who, and when."], 862, 70);
  else if (t >= AT.what && t < AT.last) say(["Not what."], 938, 84, 700);
  else if (t >= AT.there) { if (t >= AT.name) tag("Private mail by default"); say(["The doctor", "has answered."], 690, 78); if (t >= AT.we) say(["We can’t read", "it either."], 890, 78); }
}

const blank = () => ({ data: new Float32Array([14, 0, 0, 99]), w: 1, h: 1 });
const maps = { own: [() => keep("own", () => trace(own())), () => keep("outside", () => trace(outside())), () => keep("reply", () => trace(reply()))], face: [() => keep("card", () => printed(true)), () => keep("mail", () => printed(false)), () => keep("mail", () => printed(false))] };
function stamped(s, t) { const on = s.hits.filter((h) => t >= h.at), key = "marks " + s.kind + on.map((h) => h.x).join(); return keep(key, () => { const g = sheet(CW, CH); g.globalCompositeOperation = "lighter"; on.forEach((h) => h.customs ? customs(g) : received(g, h.x, h.y, h.turn, h.time)); return g.canvas; }); }

stage.draw(async (t) => {
  await Promise.all([600, 700, 800].map((v) => document.fonts.load(`${v} 80px ${GILL}`)));
  const s = scene(t), place = PLACES[s.place], shake = [0, 0]; words(t); gl.bindTexture(gl.TEXTURE_2D, wordsMap); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, w.canvas);
  let block = [0, 0, 0, 0]; for (const h of s.hits) { const from = h.at - .24, to = h.at + .42; if (h.at > 0 && t >= from && t < to) { const p = t < h.at ? 1 - ramp(t, from, h.at) ** .8 : t < h.at + .1 ? 0 : ramp(t, h.at + .1, to), x = h.x - CW / 2, y = h.y - CH / 2; block = [s.at[0] + s.U[0] * x + s.V[0] * y + 260 * p, s.at[1] + s.U[1] * x + s.V[1] * y - 1150 * p ** 1.3, 520 * p + .5, h.customs ? 2 : 1]; } const j = jolt(t, h.at, h.at ? 1 : 0); shake[0] += j[0] * .5; shake[1] += j[1] * .5; }
  for (const at of [AT.land, AT.there, AT.slip]) { const j = jolt(t, at, .7); shake[0] += j[0] * .5; shake[1] += j[1] * .5; }
  const list = { own: maps.own[s.kind](), more: s.kind === 0 && t < AT.table ? keep("more", () => trace(others())) : keep("none", blank), face: maps.face[s.kind](), marks: stamped(s, t), front: s.place === 2 && s.kind === 0 ? keep("front", seaside) : keep("dot", () => sheet(1, 1).canvas), slipArt: keep("slip", voucher), words: wordsMap };
  Object.entries(list).forEach(([n, v], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(spot[n] ??= gl.getUniformLocation(program, n), i); }); gl.activeTexture(gl.TEXTURE0);
  const cam = [s.cam[0] - shake[0], s.cam[1] - shake[1], s.cam[2]];
  for (const [n, v] of Object.entries({ place: s.place, now: s.now, seed: Math.floor(t * FPS + .01) % 997, kind: Math.min(1, s.kind), roll: s.roll, slit: s.slit, age: s.age, wet: s.wet, fold: s.fold, packed: s.packed, cam, at: s.at, U: s.U, V: s.V, N: s.N, mini: s.mini, lamp: place.lamp, warm: place.warm, fill: place.fill, paint: place.paint, wordsAt: s.words, slipAt: [1012, 696], env: s.env, stampy: block, slip: s.slip })) put(n, v);
  gl.viewport(0, 0, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); const dot = new Uint8Array(4); gl.readPixels(960, 500, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); if (gl.isContextLost() || dot[3] < 255) throw new Error("the picture was lost");
});
