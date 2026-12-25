const FPS = 24;
// Sixteen round things, each a picture in assets/pictures. Every one has the same black pupil, and `rim` is how far out it goes:
// 1 is half the height of the frame.
const WORLDS = [
  ["iris", 1.02], ["turbine", 1.24], ["rose", 1.03], ["eclipse", .95], ["dahlia", 1.2], ["city", .97], ["coil", 1], ["wood", 1.06],
  ["dial", 1.1], ["weave", 1.08], ["sunflower", 1.25], ["sparks", 1.1], ["dawn", 1.05], ["dome", 1.58], ["lens", 1.09], ["hole", .9],
].map(([name, rim], n) => ({ name, rim, n }));
const world = (name) => WORLDS.find((one) => one.name === name);
// Frame, what is seen from then, and how it comes: "cut", or a ring that closes ("in") or opens ("out").
const CUTS = [
  [0, "lens", "cut"], [32, "iris", "cut"], [43, "turbine", "in"], [52, "rose", "in"],
  [64, "dawn", "out"], [76, "dome", "in"], [84, "coil", "in"], [92, "eclipse", "cut"], [100, "sunflower", "in"], [108, "wood", "in"], [116, "city", "cut"], [122, "dial", "in"],
  [132, "dahlia", "cut"], [136, "lens", "cut"], [140, "eclipse", "cut"], [144, "dawn", "cut"], [148, "city", "cut"], [152, "weave", "cut"], [156, "sunflower", "cut"],
  [160, "wood", "cut"], [162, "dial", "cut"], [164, "dome", "cut"], [166, "rose", "cut"], [168, "turbine", "cut"], [170, "iris", "cut"], [172, "sparks", "cut"], [174, "coil", "cut"],
  [176, "dahlia", "cut"],
  [320, "hole", "cut"], [344, "iris", "cut"], [376, "turbine", "in"], [388, "lens", "in"],
].map(([at, name, how]) => ({ at, how, ...world(name) }));
// The quiet line, from and to which frame.
const LINES = [
  ["The eye is the first circle;", 6, 58], ["the horizon which it forms is the second;", 62, 126],
  ["and throughout nature this primary figure is repeated without end.", 130, 191],
  ["Around every circle another can be drawn.", 196, 270], ["Every end is a beginning.", 326, 416],
];
// Words as big as the frame, windows on to the circles.
const LOUD = [["THERE", 272, 280, ["dawn", "coil", "sparks", "city"]], ["IS", 280, 288, ["iris", "lens", "rose", "weave"]], ["NO", 288, 296, ["rose", "weave", "wood", "turbine"]], ["END", 296, 320, ["dial", "dome", "sunflower", "dahlia", "dawn", "coil"]]];
// From which frame a new circle is drawn round the last, until when, and how many. Every bright ring that runs past is a flash:
// where it goes fastest stand the circles that have fewest of them. The last name is what stands in the pupil of the first.
const ZOOM = { from: 186, to: 272, circles: 5.8, order: ["dahlia", "dawn", "sparks", "coil", "iris", "lens", "dahlia", "rose", "wood", "sunflower"] };
// Frames of white, and what is ringed in red pen.
const HITS = [[32, 1], [64, .3], [132, .35], [272, .2], [344, 1], [376, .3]];
const PEN = [{ from: 78, to: 92, x: 960, y: 540, r: 262 }, { from: 146, to: 160, x: 960, y: 540, r: 330 }, { from: 177, to: 192, x: 960, y: 540, r: 215 }];
const MOSAIC = [344, 366];

const SIDE = 2048, UNIT = 550, HALF = SIDE / 2 / UNIT;                          // a picture has 550 points to one unit, its pupil in its middle
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// 1. The photographs, see assets/credits.json, on one sheet of sixteen. What is written on two of them is set here.
const sheet = canvas(SIDE * 4, SIDE * 4), s = sheet.getContext("2d");
const photos = WORLDS.map(({ name }) => { const p = new Image(); p.src = `assets/pictures/${name}.webp`; return p; });
const SAYING = "THE EYE IS THE FIRST CIRCLE · THE HORIZON WHICH IT FORMS IS THE SECOND · ";
const NUMERALS = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
// Letters round a circle, their feet to the middle, so spaced that they close it.
function around(text, r, size) {
  s.font = `${size}px Hoefler Text`; const letters = [...text], wide = letters.map((c) => s.measureText(c).width), gap = (Math.PI * 2 * r - wide.reduce((a, b) => a + b)) / letters.length;
  let x = 0; letters.forEach((c, i) => { s.save(); s.rotate((x + wide[i] / 2) / r - Math.PI / 2); s.fillText(c, 0, -r); s.restore(); x += wide[i] + gap; });
}
function dial() {
  s.lineWidth = 2.2; [.33, .47, .5, .535, .7, .725, .845].forEach((r) => { s.beginPath(); s.arc(0, 0, r * UNIT, 0, 7); s.stroke(); });
  const ticks = (n, from, to, w) => { s.lineWidth = w; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; s.beginPath(); s.moveTo(from * UNIT * Math.cos(a), from * UNIT * Math.sin(a)); s.lineTo(to * UNIT * Math.cos(a), to * UNIT * Math.sin(a)); s.stroke(); } };
  ticks(12, .33, .47, 2.2); ticks(60, .5, .535, 2.2); ticks(180, .7, .725, 1.6); ticks(360, .945, .968, 1.4); ticks(72, .945, .985, 2);
  s.lineWidth = 2; s.beginPath(); for (let i = 0; i <= 720; i++) { const a = i / 360 * Math.PI, r = (.4 + .05 * Math.cos(a * 12)) * UNIT; s.lineTo(r * Math.cos(a), r * Math.sin(a)); } s.stroke();
  around(SAYING, .592 * UNIT, 38); s.font = "58px Hoefler Text"; NUMERALS.forEach((n, i) => { s.save(); s.rotate(i * Math.PI / 6); s.fillText(n, 0, -.755 * UNIT); s.restore(); });
}
const ready = Promise.all(photos.map((p) => p.decode())).then(() => {
  s.fillStyle = "#000"; s.fillRect(0, 0, SIDE * 4, SIDE * 4); s.textAlign = "center";
  const on = (name, paint) => { const { n } = world(name); s.save(); s.translate((n % 4 + .5) * SIDE, (Math.floor(n / 4) + .5) * SIDE); paint(); s.restore(); };
  WORLDS.forEach(({ name, n }) => on(name, () => s.drawImage(photos[n], -photos[n].width / 2, -photos[n].height / 2)));
  on("lens", () => { const paint = s.createLinearGradient(-500, -500, 500, 500); paint.addColorStop(0, "#cfccc0"); paint.addColorStop(1, "#77756e"); s.fillStyle = paint; around(SAYING, .765 * UNIT, 52); });
  // Cut into the brass: the lamp stands at the upper left, so the lower right wall of every cut is bright, and the cut itself lets the grain of the metal through.
  on("dial", () => [[1.8, "source-over", "rgba(255, 226, 150, .55)"], [-.8, "source-over", "rgba(40, 20, 4, .5)"], [0, "multiply", "rgba(46, 24, 8, .88)"]].forEach(([by, how, colour]) => { s.save(); s.translate(by, by); s.globalCompositeOperation = how; s.fillStyle = s.strokeStyle = colour; dial(); s.restore(); }));
});

// 2. The camera: which circles, how they meet, and the film it is shot on.
const film = stage.shader(document.getElementById("film"), FILM);

const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, both = (x) => (x = clamp(x), x * x * (3 - 2 * x));
const ink = canvas(1920, 1080), g = ink.getContext("2d"), loud = canvas(1920, 1080), l = loud.getContext("2d");

// Fills the frame with one word, whatever its length, measured from its ink.
function fill(word, grow) {
  l.save(); l.font = "600px Impact"; l.fillStyle = "#fff";
  const m = l.measureText(word), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  l.translate(960, 540); l.scale(1740 / wide * grow, 880 / high * grow); l.fillText(word, m.actualBoundingBoxLeft - wide / 2, m.actualBoundingBoxAscent - high / 2); l.restore();
}
// A ring in red pen: not quite round, and it overshoots where it began.
function pen({ from, to, x, y, r }, now) {
  if (now < from || now >= to) return;
  const done = out((now - from + 1) / 7) * 1.06;
  g.strokeStyle = "#e8201c"; g.lineCap = "round";
  for (let i = 0; i < 90 * done; i++) { const at = (k) => { const a = 2.3 + k / 90 * 6.283, q = r * (1 + .025 * Math.sin(a * 2 + r) + .02 * (k / 90)); return [x + q * 1.04 * Math.cos(a), y + q * Math.sin(a)]; }; g.lineWidth = 9 + 2 * Math.sin(i * .11 + r); g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(Math.min(i + 1, 90 * done))); g.stroke(); }
}
// Which circles are seen, and how big, once `z` more have been drawn round the first of `names`.
function nested(z, names) {
  const order = names.map(world), n = Math.floor(z), LN = [0]; order.forEach((one, i) => LN.push(LN[i] + Math.log(one.rim / .27)));
  const eye = LN[n] + (z - n) * (LN[n + 1] - LN[n]), kinds = [], sizes = [];
  for (let i = n + 2; i >= n - 3; i--) { sizes.push(Math.exp((LN[i] ?? (i < 0 ? i * 1.4 : LN.at(-1) + 9)) - eye)); kinds.push(order.at(i % order.length).n); }
  return { kinds, sizes };
}

const sent = {};
stage.draw(async (t) => {
  await ready;
  const now = t * FPS + 1e-4, whole = Math.floor(now);
  g.clearRect(0, 0, 1920, 1080);
  PEN.forEach((one) => pen(one, now));
  const line = LINES.find(([, from, to]) => now >= from && now < to);
  if (line) {
    const [text, from, to] = line;
    Object.assign(g, { fillStyle: "#fff", textAlign: "center", font: "52px Hoefler Text", letterSpacing: "0.4px", globalAlpha: Math.min(1, (now - from + 1) / 2, (to - now) / 3) });
    stage.says(text, () => g.fillText(text, 960, 968)); g.globalAlpha = 1;
  }
  const n = CUTS.findLastIndex(({ at }) => at <= now), cut = CUTS[n], before = CUTS[n - 1] ?? cut, since = now - cut.at, word = LOUD.find(([, from, to]) => now >= from && now < to);
  const turn = (c, k) => (k % 2 ? 1 : -1) * (now - c.at) * .006 * (c.name === "turbine" ? 4 : c.name === "iris" || c.name === "hole" ? 0 : 1);
  let mode = 0;
  if (word) mode = 2; else if (now >= ZOOM.from && now < ZOOM.to) mode = 1; else if (now >= MOSAIC[0] && now < MOSAIC[1] + 4) mode = 3;
  const flash = Math.max(0, ...HITS.map(([at, much]) => now < at ? 0 : much * [1, .42, .16, .05, 0][Math.min(4, Math.floor(now - at))]));
  const q = clamp((now - ZOOM.from) / (ZOOM.to - ZOOM.from)), stack = mode === 2 ? nested(1.2 + (now - word[1]) * .07 + (word[0] === "END" ? .5 : 0), word[3]) : nested(ZOOM.circles * (.7 * q + .3 * q * q), ZOOM.order);
  const m = clamp((now - MOSAIC[0]) / (MOSAIC[1] - MOSAIC[0]));
  if (word) { l.clearRect(0, 0, 1920, 1080); stage.says(word[0], () => fill(word[0], 1 + .022 * out((now - word[1]) / 24))); }
  film({
    ...(sent.sheet ? {} : { sheet }), ink, ...(word || !sent.sheet ? { loud } : {}), rims: WORLDS.map(({ rim }) => rim),
    mode, kind: cut.n, kindBefore: before.n, ways: since < 7 ? { cut: 0, in: 1, out: 2 }[cut.how] : 0, wipe: both((since + .5) / 6.5),
    turn: turn(cut, n), turnBefore: turn(before, n - 1), push: 1 + .16 * Math.exp(-since / 2.2) + since * .0022, frame: whole, flash,
    expose: now < 32 ? .03 + .3 * (now / 32) ** 2 : now >= 320 && now < 344 ? .75 * both((now - 322) / 6) * (1 - .8 * both((now - 334) / 9)) : now > 392 ? .03 + .97 * (1 - both((now - 392) / 30)) : mode === 1 ? 1 - .3 * both((now - 226) / 24) : mode === 3 ? .42 + .58 * both((now - 354) / 12) : 1,   // the zoom is a little darker where it is fastest, and the wall of tiles stands in the dark at first: bright ones flicker
    red: now < 32 ? .25 + .75 * now / 32 : now > 392 ? .25 * both((now - 396) / 20) : 0,
    ...stack, cell: .52 * 24 ** -(both(m) ** 1.15), tint: both((m - .15) / .5), far: both((now - MOSAIC[1] + 3) / 6), eye: 1 + .9 * (1 - out(m)),
  });
  sent.sheet = true;
});
