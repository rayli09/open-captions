const clamp = (x) => Math.min(1, Math.max(0, x)), chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), late = (x) => 1 - (1 - clamp(x)) ** 4;
const between = (keys, t) => { const n = Math.max(0, keys.findLastIndex(([at]) => at <= t)), [at, v] = keys[n], next = keys[n + 1]; return next ? v + (next[1] - v) * soft((t - at) / (next[0] - at)) : v; };

// What lies under the glass, a picture of that name, from when, and the side of the mirrors as it comes and as it goes.
// The number after them is how long the strip of glass takes to push it in; 0 is a cut.
const PLACES = [
  [0, "orange", 640, 600, 0], [.6, "feather", 700, 660, .5], [2.05, "leaf", 640, 620, .5], [2.95, "wing", 560, 640, .55],
  [9.3, "diatoms", 820, 1180, .75], [13.4, "kiwi", 660, 640, 0], [13.6, "agate", 760, 740, .45], [14.7, "seeds", 700, 690, 0], [15.1, "berry", 640, 630, 0], [15.5, "dahlia", 700, 1040, 0],
];
const OPEN = [6.65, 7.75], CLOSE = 17.6, END = 19.6;                             // when the mirrors move apart and the half butterfly is whole; when the eyepiece closes
const TURNS = [[0, 0], [.6, .03], [1.15, .5], [2.05, .53], [2.6, 1], [2.95, 1.02], [3.5, 1.3], [6.65, 1.34], [7.75, Math.PI / 2], [9.2, Math.PI / 2 + .012], [10.1, 2.7], [13.4, 3.02], [15.5, 3.24], [19.6, 3.5]];
// Words, from when to when, their size, and how they come: folded small between mirrors, plainly, or broken by the facets.
const lines = [
  { text: ["Turn it until"], from: 3.75, to: 6.75, size: 98, how: "folded" },
  { text: ["it makes sense"], from: 6.95, to: 9.45, size: 98, how: "folded" },
  { text: ["OPEN", "CAPTIONS"], from: 10.1, to: 13.4, size: 64, grows: 100, how: "plain" },
  { text: ["Same words,", "another view"], from: 13.4, to: 16.5, size: 108, how: "broken" },
  { text: ["open captions"], from: 16.9, to: 19, size: 84, how: "plain" },
];

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// 1. The pictures, see assets/credits.json. Each fills a square of `reach` pixels each way from the middle of its place.
const load = (name) => { const p = new Image(); p.src = `assets/pictures/${name}`; return p; };
const pictures = Object.fromEntries([...PLACES.map(([, kind]) => kind).filter((kind) => kind !== "wing"), "butterfly", "beetle", "pond"].map((n) => [n, load(n === "pond" ? "pond.jpg" : `${n}.webp`)]));
// Half a butterfly, its middle on the left edge of the picture, over a pond far out of focus. The other half is the same, turned over.
const WING = 1150, slides = { ...pictures, wing: canvas(2600, 2600) };
const ready = Promise.all(Object.values(pictures).map((p) => p.decode())).then(() => {
  const g = slides.wing.getContext("2d"), k = 1300 / WING; g.imageSmoothingQuality = "high"; g.drawImage(pictures.pond, 0, 0, 2600, 2600);
  for (const side of [1, -1]) { g.setTransform(side * k * .632, 0, 0, k * .632, 1300, 1300); g.drawImage(pictures.butterfly, -1, -1565); }
});

// 2. The tube: mirrors, lens and film.
const look = stage.shader(document.getElementById("glass"), LOOK);

// The beetle, head up, on a canvas of its own: one picture, of which each leg is cut out and swings about its hip; `gone` is how far it has walked, in its own lengths.
// Left legs in the picture, 512 wide: left, top, width, height, and the hip. The right ones are the same across from the middle.
const LEGS = [[60, 50, 130, 122, 188, 166], [30, 188, 147, 108, 176, 200], [90, 296, 81, 190, 170, 296]], MIDDLE = 257.5;
const guest = canvas(384, 384), b = guest.getContext("2d");
function beetle(gone) {
  b.reset(); b.setTransform(.74, 0, 0, .74, 192, 192); b.translate(-MIDDLE, -264); const rest = new Path2D(); rest.rect(0, 0, 512, 512);
  for (const side of [1, -1]) LEGS.forEach(([x, y, w, h, hx, hy], i) => {
    const across = (x, w = 0) => side > 0 ? x : 2 * MIDDLE - x - w, step = (gone * 3 + ((i + (side < 0)) % 2) * .5) % 1, swing = step < .6 ? 1 - 2 * step / .6 : -1 + 2 * soft((step - .6) / .4), leg = new Path2D();
    leg.rect(across(x, w), y, w, h); rest.rect(across(x, w), y, w, h); b.save(); b.translate(across(hx), hy); b.rotate(side * .17 * swing); b.translate(-across(hx), -hy); b.clip(leg); b.drawImage(pictures.beetle, 0, 0); b.restore();
  });
  b.save(); b.clip(rest, "evenodd"); b.drawImage(pictures.beetle, 0, 0); b.restore();
}

const sheet = canvas(1920, 1080), g = sheet.getContext("2d");
const reaches = PLACES.map(([, kind, from, to]) => kind === "diatoms" ? 1010 : Math.ceil(Math.max(from, to) * .578 + 210));

const sent = {};
stage.draw(async (t) => {
  await ready;
  const n = PLACES.findLastIndex(([at]) => at <= t + 1e-6), [start, kind, from, to, long] = PLACES[n], end = PLACES[n + 1]?.[0] ?? END, since = t - start;
  const size = (i, t) => { const [at, kind, from, to] = PLACES[i], end = PLACES[i + 1]?.[0] ?? END; return kind === "wing" ? from + (to - from) * clamp((t - at) / (OPEN[0] - at)) + (2140 - to) * soft((t - OPEN[0]) / (OPEN[1] - OPEN[0])) : from + (to - from) * late((t - at) / (end - at) / 1.5); };
  const place = (i, t) => { if (PLACES[i][1] !== "wing") return [46 * Math.sin(t * .5 + i * 2), 40 * Math.cos(t * .37 + i * 3)]; const k = soft((t - OPEN[0] + .1) / 1.05), s = t - PLACES[i][0]; return [(385 + 8 * s) * (1 - k), (-553 - 14 * s) * (1 - k) + 34 * k]; };
  // Between closed mirrors the wing lies nearer, so that they hold nothing but wing; the water round it comes with the butterfly.
  const reach = (i, t) => PLACES[i][1] === "wing" ? WING * (1.35 - .35 * soft((t - OPEN[0] + .1) / 1.05)) : reaches[i];
  const p = long ? clamp(since / long) : 1, moving = p < 1 && n > 0, last = Math.max(0, n - 1), k = 1 - soft(p) ** .8, angle = kind === "wing" ? 1.7 : n * 2.1 + .4, way = [Math.cos(angle), Math.sin(angle)];
  const side = moving ? size(last, start) + (size(n, start + long) - size(last, start)) * soft(p * 1.6) : size(n, t), wide = moving ? 2 * side * .578 + 130 : 0;
  const below = moving ? slides[PLACES[last][1]] : sent.before, above = slides[kind], old = place(last, start), wing = kind === "wing";
  // The butterfly's wings move as it rests.
  const open = 1 - .05 * soft(Math.sin((t - 7.6) * 2.4) * .5 + .5) - .12 * Math.exp(-(((t - 9.12) / .13) ** 2)), slip = side * .288675 * between([[OPEN[0], 0], [OPEN[1], 1], [9.3, 1], [10.05, 0]], t);

  const said = lines.find((line) => t >= line.from && t < line.to); g.clearRect(0, 0, 1920, 1080);
  let pane = 2600, tilt = 0, ink = 0, broken = 0;
  if (said) {
    const since = t - said.from, size = said.size + ((said.grows ?? said.size) - said.size) * since / (said.to - said.from), q = clamp((t - said.to + .2) / .2);
    if (said.how === "folded") { const p = late(since / 1.15); tilt = 1.3 * (1 - p) + .4 * q ** 2; pane = 560 * 4.7 ** (p - .8 * q ** 2); ink = clamp(since * 3) * (1 - q ** 3); }
    if (said.how === "plain") ink = soft(since / .35) * (said.grows ? 1 : 1 - soft((t - said.to + .35) / .35));
    if (said.how === "broken") { broken = (1 - clamp(since / .85)) ** 2.4; broken = broken < .002 ? 0 : broken; ink = 1 - soft((t - said.to + .3) / .3); tilt = -.045 * soft((t - said.to + .75) / .75); }
    Object.assign(g, { fillStyle: "#fff", textAlign: "center", textBaseline: "alphabetic", font: `${size}px Charter`, letterSpacing: `${size * (said.grows ? .03 : -.02)}px` });
    stage.says(said.text.join(" "), () => said.text.forEach((line, i) => g.fillText(line, 960, 540 + size * (.32 + (i - (said.text.length - 1) / 2) * 1.08))));
  }
  const walk = t - 15.5, there = kind === "dahlia"; if (there) beetle(walk * .6);
  look({
    words: sheet, ...(there && { guest }), bug: there ? [place(n, t)[0] - 45 + 30 * walk, place(n, t)[1] - 300 - 26 * walk, .86 + .12 * Math.sin(walk * 1.3), 46] : [0, 0, 0, 0],
    ...(sent.now !== above && { now: above }), ...(sent.before !== below && { before: below }), reach: [reach(last, start), reach(n, t)], frame: Math.floor(t * stage.fps + .01), side, turn: between(TURNS, t), slip, half_: +wing, wasHalf: +(moving && PLACES[last][1] === "wing"), beat: wing || PLACES[last][1] === "wing" ? open : 1, edge: kind === "diatoms" ? 150 : 0,
    slide: place(n, t), was: old, wide, way, behind: k, pane, tilt, ink, broken,
    lit: 1 - .32 * Math.exp(-(((t - 7.2) / .4) ** 2)),                               // less light while the mirrors move apart: the spots that race past blink less
    iris: 820 + 900 * (soft((t - 3.3) / .9) - soft((t - CLOSE) / (END - CLOSE))),
    hollow: kind === "diatoms" ? soft((t - 9.9) / .5) : 0,
  });
  Object.assign(sent, { now: above, before: below });
});
