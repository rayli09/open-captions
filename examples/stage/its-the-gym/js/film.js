const clamp = (x) => Math.min(1, Math.max(0, x)), chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), late = (x) => 1 - (1 - clamp(x)) ** 4;
const between = (keys, t) => { const n = Math.max(0, keys.findLastIndex(([at]) => at <= t)), [at, v] = keys[n], next = keys[n + 1]; return next ? v + (next[1] - v) * soft((t - at) / (next[0] - at)) : v; };

// What lies under the glass, a picture of that name, from when, and the side of the mirrors as it comes and as it goes.
// The number after them is how long the strip of glass takes to push it in; 0 is a cut.
const PLACES = [
  [0, "coffee", 640, 600, 0], [.72, "popcorn", 700, 670, .5], [1.44, "flowers", 690, 640, 0], [2.16, "pills", 640, 600, 0], [2.88, "gym", 560, 640, .55],
  [9.36, "coins", 820, 1180, .7], [13.68, "kibble", 660, 640, 0], [14.04, "flowers", 760, 740, .36], [14.76, "eggs", 700, 690, 0], [15.12, "popcorn", 640, 630, 0], [15.48, "coffee", 660, 620, 0], [16.56, "candy", 700, 1040, 0],
];
const OPEN = [6.48, 7.56], CLOSE = 18.72, END = 20.16;                             // when the mirrors move apart and the half dumbbell is whole; when the eyepiece closes
const TURNS = [[0, 0], [.72, .03], [1.22, .4], [2.88, .52], [3.43, .9], [6.48, 1.34], [7.56, Math.PI / 2], [9.3, Math.PI / 2 + .012], [10.08, 2.7], [13.68, 3.02], [16.56, 3.24], [20.16, 3.5]];
// Words, from when to when, their size, and how they come: folded small between mirrors, plainly, or broken by the facets.
const lines = [
  { text: ["What a lovely pattern"], from: 3.6, to: 6.6, size: 108, how: "folded" },
  { text: ["It’s the gym. Again."], from: 6.84, to: 9.46, size: 118, low: 330, how: "folded" },
  { text: ["Repeatedly"], from: 10.08, to: 13.68, size: 84, grows: 128, how: "plain" },
  { text: ["Finds what you forgot", "to cancel"], from: 13.68, to: 16.6, size: 108, how: "broken" },
  { text: ["Repeatedly"], from: 17.28, to: 19.7, size: 140, how: "plain" },
];

// A cut in the middle of a picture would blend both sides into it, so every start and end falls on one.
const whole = (t) => Math.round(t * 30) / 30; PLACES.forEach((p) => { p[0] = whole(p[0]); }); lines.forEach((l) => { l.from = whole(l.from); l.to = whole(l.to); });

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// 1. The pictures, see assets/credits.json. Each fills a square of `reach` pixels each way from the middle of its place.
const load = (name) => { const p = new Image(); p.src = `assets/pictures/${name}.webp`; return p; };
const WING = 1150, STEPS = 6, slides = Object.fromEntries([...new Set(PLACES.map(([, kind]) => kind))].map((n) => [n, load(n)])), walks = Array.from({ length: STEPS }, (_, i) => load(`spider${i}`));
const ready = Promise.all([document.fonts.load("98px Young"), ...[...Object.values(slides), ...walks].map((p) => p.decode())]);

// 2. The tube: mirrors, lens and film.
const look = stage.shader(document.getElementById("glass"), LOOK);

// The spider, head up: six pictures of its walk; `gone` is how far it has walked.
const guest = canvas(384, 384), b = guest.getContext("2d");
function spider(gone) { b.reset(); b.drawImage(walks[Math.floor(gone * STEPS) % STEPS], 0, 0, 384, 384); }

const sheet = canvas(1920, 1080), g = sheet.getContext("2d");
const reaches = PLACES.map(([, kind, from, to]) => kind === "coins" ? 1010 : Math.ceil(Math.max(from, to) * .578 + 210));

const sent = {};
stage.draw(async (t) => {
  await ready;
  const n = PLACES.findLastIndex(([at]) => at <= t + 1e-6), [start, kind, from, to, long] = PLACES[n], end = PLACES[n + 1]?.[0] ?? END, since = t - start;
  const size = (i, t) => { const [at, kind, from, to] = PLACES[i], end = PLACES[i + 1]?.[0] ?? END; return kind === "gym" ? from + (to - from) * clamp((t - at) / (OPEN[0] - at)) + (2140 - to) * soft((t - OPEN[0]) / (OPEN[1] - OPEN[0])) : from + (to - from) * late((t - at) / (end - at) / 1.5); };
  const place = (i, t) => { if (PLACES[i][1] !== "gym") return [46 * Math.sin(t * .5 + i * 2), 40 * Math.cos(t * .37 + i * 3)]; const k = soft((t - OPEN[0] + .1) / 1.05), s = t - PLACES[i][0]; return [(385 + 8 * s) * (1 - k), (-553 - 14 * s) * (1 - k) - 96 * k]; };
  // Between closed mirrors the dumbbell lies nearer: nobody sees yet that it is one.
  const reach = (i, t) => PLACES[i][1] === "gym" ? WING * (1.35 - .35 * soft((t - OPEN[0] + .1) / 1.05)) : reaches[i];
  const p = long ? clamp(since / long) : 1, moving = p < 1 && n > 0, last = Math.max(0, n - 1), k = 1 - soft(p) ** .8, angle = kind === "gym" ? 1.7 : n * 2.1 + .4, way = [Math.cos(angle), Math.sin(angle)];
  const side = moving ? size(last, start) + (size(n, start + long) - size(last, start)) * soft(p * 1.6) : size(n, t), wide = moving ? 2 * side * .578 + 130 : 0;
  const below = moving ? slides[PLACES[last][1]] : sent.before, above = slides[kind], old = place(last, start), gym = kind === "gym";
  const slip = side * .288675 * between([[OPEN[0], 0], [OPEN[1], 1], [9.36, 1], [10.06, 0]], t);

  const said = lines.find((line) => t >= line.from && t < line.to); g.clearRect(0, 0, 1920, 1080);
  let pane = 2600, tilt = 0, ink = 0, broken = 0;
  if (said) {
    const since = t - said.from, size = said.size + ((said.grows ?? said.size) - said.size) * since / (said.to - said.from), q = clamp((t - said.to + .2) / .2);
    if (said.how === "folded") { const p = late(since / 1.15); tilt = 1.3 * (1 - p) + .4 * q ** 2; pane = 560 * (said.low ? 8 : 4.7) ** (p - .8 * q ** 2); ink = clamp(since * 3) * (1 - q ** 3); }
    if (said.how === "plain") ink = soft(since / .35) * (said.grows ? 1 : 1 - soft((t - said.to + .35) / .35));
    if (said.how === "broken") { broken = (1 - clamp(since / .85)) ** 2.4; broken = broken < .002 ? 0 : broken; ink = 1 - soft((t - said.to + .3) / .3); tilt = -.045 * soft((t - said.to + .75) / .75); }
    Object.assign(g, { fillStyle: "#fff", textAlign: "center", textBaseline: "alphabetic", font: `${size}px Young`, letterSpacing: `${size * (said.grows ? .03 : -.02)}px` });
    stage.says(said.text.join(" "), () => said.text.forEach((line, i) => g.fillText(line, 960, 540 + (said.low ?? 0) + size * (.32 + (i - (said.text.length - 1) / 2) * 1.08))));
  }
  // The spider sits on the seam between the two halves, so its own half is made whole too; later it walks over the sweets, in every mirror at once.
  const walk = t - 16.56, home = gym && t > 6.5, there = kind === "candy", down = soft((t - 7.7) / 1.2); if (there) spider(walk * 1.6); if (home) spider(down * 3.2);
  const bug = home ? [0, -269 - 210 + 170 * down, Math.PI, 135] : there ? [place(n, t)[0] - 45 + 40 * walk, place(n, t)[1] - 300 - 34 * walk, .86 + .12 * Math.sin(walk * 1.3), 70] : [0, 0, 0, 0];
  look({
    words: sheet, ...((there || home) && { guest }), bug,
    ...(sent.now !== above && { now: above }), ...(sent.before !== below && { before: below }), reach: [reach(last, start), reach(n, t)], frame: Math.floor(t * stage.fps + .01), side, turn: between(TURNS, t), slip, half_: +gym, wasHalf: +(moving && PLACES[last][1] === "gym"), beat: 1, edge: kind === "coins" ? 150 : 0,
    slide: place(n, t), was: old, wide, way, behind: k, pane, tilt, ink, broken,
    lit: 1 - .4 * Math.exp(-(((t - 7) / .4) ** 2)),                               // less light while the mirrors move apart: the spots that race past blink less
    iris: 820 + 900 * (soft((t - 3.2) / .9) - soft((t - CLOSE) / (END - CLOSE))),
    hollow: kind === "coins" ? soft((t - 9.86) / .5) : .6 * soft((t - 16.7) / .5),
  });
  Object.assign(sent, { now: above, before: below });
});
