const { width, height, fps } = stage;
const at = (frame) => frame / fps;
const clamp = (x) => Math.min(1, Math.max(0, x));

// ---- The clock: two weeks in minutes, racing down, quick at first, and still
// two minutes a frame faster than anyone can read when it stops dead.
const shows = at(13), races = at(28), stops = at(114);
const RATE = 2, SIZE = 14 * 24 * 60 / (Math.exp(RATE * (stops - races)) - 1);
const minutesLeft = (t) => t >= stops ? 0 : SIZE * (Math.exp(RATE * (stops - Math.max(t, races))) - 1);
const minutesPerSecond = (t) => t < races || t >= stops ? 0 : SIZE * RATE * Math.exp(RATE * (stops - t));

const CAP = 340, TOP = 86, PITCH = CAP * 1.2, STEP = 268;
// The six wheels: how many minutes one step takes, and which digit shows after n steps.
const wheels = [[14400, (n) => n], [1440, (n) => n % 10], [60, (n) => n % 24 / 10 | 0], [60, (n) => n % 24 % 10],
  [10, (n) => n % 6], [1, (n) => n % 10]];
const names = ["days", "hours", "minutes"], LEFT = 92, PAIR = 600;
const wheelAt = (i) => LEFT + Math.floor(i / 2) * PAIR + (i % 2) * STEP;
const face = new OffscreenCanvas(width, height).getContext("2d");
const heap = new OffscreenCanvas(width, height).getContext("2d");
const LAYERS = 32, HEAPS = 4;      // 128 pictures in one blurred frame: in heaps, as 1/128 is too faint for 8 bits

// The ten digits as faint pictures: far quicker to pile up than text.
const glyphs = () => Array.from({ length: 10 }, (_, value) => {
  const ink = new OffscreenCanvas(STEP * 1.2, CAP * 1.1).getContext("2d");
  ink.font = `500 ${CAP / .727}px "Inter Display"`; ink.textAlign = "center";
  ink.fillStyle = `rgb(255 255 255 / ${1 / LAYERS})`;
  ink.fillText(value, STEP * .6, CAP * 1.05);
  return ink.canvas;
});
let pictures;
function drawDigits(ink, t) {
  wheels.forEach(([unit, digit], i) => {
    const left = minutesLeft(t) / unit, count = Math.floor(left);
    // A wheel turns while its number changes: all the time when fast, for 0.1 s when slow.
    const turning = Math.min(1, .1 * minutesPerSecond(t) / unit);
    const rolled = turning ? clamp((count + 1 - left) / turning) : 1;
    const now = digit(count), before = digit(count + 1), shift = now === before ? 0 : 1 - rolled;
    const drop = 1.4 * Math.exp(-(t - shows) * 22 + i % 2 * .5);          // falls in from above
    for (const [value, row] of shift ? [[now, -shift], [before, 1 - shift]] : [[now, 0]])
      ink.drawImage(pictures[value], wheelAt(i) - STEP * .1, TOP - CAP * .05 + (row - drop) * PITCH);
  });
}
// One frame of the clock, with its own motion blur over half a frame.
function drawClock(frame) {
  face.clearRect(0, 0, width, height);
  if (at(frame) < shows) return;
  face.globalCompositeOperation = heap.globalCompositeOperation = "lighter";
  pictures ??= glyphs();
  face.globalAlpha = 1 / HEAPS;
  for (let n = 0; n < HEAPS; n++) {
    heap.clearRect(0, 0, width, height);
    for (let i = 0; i < LAYERS; i++) drawDigits(heap, at(frame + .5 * (n + i / LAYERS) / HEAPS));
    face.drawImage(heap.canvas, 0, 0);
  }
  face.globalAlpha = 1;
  face.globalCompositeOperation = "destination-in";     // the wheels curve away into the dark
  const window = face.createLinearGradient(0, TOP - 60, 0, TOP + CAP + 60);
  for (const [stop, a] of [[0, 0], [.12, 1], [.88, 1], [1, 0]]) window.addColorStop(stop, `rgb(0 0 0 / ${a})`);
  face.fillStyle = window; face.fillRect(0, 0, width, height);
  face.globalCompositeOperation = "source-over";
  face.font = '600 38px "Inter Display"';
  names.forEach((name, i) => {
    const x = wheelAt(i * 2);
    face.fillStyle = "#00f"; face.fillText(name, x + 24, 50);      // blue alone: print, not light
    face.fillStyle = "#fff";
    for (const y of i ? [.3, .78] : []) { face.beginPath(); face.arc(x - 32, TOP + CAP * y, 23, 0, 7); face.fill(); }
  });
}

// ---- The light: the hour on the clock is the hour in the room.
const sky = [[0, [.05, .085, .18]], [.22, [.07, .08, .17]], [.31, [.3, .17, .13]], [.5, [.36, .35, .33]],
  [.7, [.4, .23, .1]], [.8, [.2, .075, .13]], [.9, [.06, .085, .19]], [1, [.05, .085, .18]]];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function skyAt(hour) {
  const i = sky.findLastIndex(([h]) => h <= hour), [h, c] = sky[i], [next, d] = sky[Math.min(i + 1, sky.length - 1)];
  return mix(c, d, next > h ? (hour - h) / (next - h) : 0);
}
const evening = [.2, .15, .12];
function daylight(t) {
  const hour = (1 - minutesLeft(t) / 1440 % 1) % 1;
  // Days that fly past faster than two a second blend into one dim light, not a flicker.
  const calm = t < races ? 0 : 1 / (1 + (minutesPerSecond(t) / 1440 / 2) ** 3);
  const high = Math.sin(Math.PI * clamp((hour - .25) / .5)) * calm;
  return { day: mix(evening, skyAt(hour), calm), sun: [1.5 * high, .95 * high, .5 * high, clamp((hour - .25) / .5)] };
}

// ---- The words, on a ring around the two of them: in front of their chests, and
// far behind their heads.
const FRONT = { radius: 1000, y: 700, tilt: .17 }, BACK = { radius: -1400, y: 440, tilt: .1 };
const EYE = 2600;                  // how far the camera is from the middle of the ring
function onRing({ radius, y, tilt }, angle) {
  const scale = EYE / (EYE - radius * Math.cos(angle));
  return { scale, x: width / 2 + scale * Math.abs(radius) * Math.sin(angle), y: y + scale * tilt * radius * Math.cos(angle) };
}
const font = (size) => `900 ${size}px "Inter Display"`;
// Spoken words are hot at first and cool to white.
const heat = (since) => `color-mix(in oklab, #ff9d2e, #fff4e2 ${100 * clamp((since - .06) / .3)}%)`;
// Sets one word on the ring, its middle at `angle`, letter by letter.
function word(ink, ring, text, size, angle, since) {
  if (since < -.001) return;
  ink.font = font(size);
  const round = Math.abs(ring.radius), wide = ink.measureText(text).width;
  let here = 1;
  const letters = [];
  [...text].forEach((c, i) => {
    const end = ink.measureText(text.slice(0, i + 1)).width, w = ink.measureText(c).width;
    const a = angle + (end - w / 2 - wide / 2) / round;
    if (Math.abs(a) > 1.45) return;
    const { scale, x, y } = onRing(ring, a), l = onRing(ring, a - .01), r = onRing(ring, a + .01), run = .02 * round;
    // In front, a letter that turns away from the lens gets less of the clock's light.
    const colour = ring === FRONT ? `color-mix(in oklab, ${heat(since)}, #22160f ${20 * Math.min(1, Math.abs(a) / .9) ** 2}%)` : heat(since);
    letters.push(() => { ink.fillStyle = colour; ink.setTransform((r.x - l.x) / run, (r.y - l.y) / run, 0, scale, x, y); ink.fillText(c, 0, 0); });
    here = Math.min(here, Math.abs(a));
  });
  const draw = () => letters.forEach((letter) => letter());
  if (here < .7) stage.says(text, draw); else draw();
}

// The first three hang behind them, one in each gap between the heads, then slide off.
function drawOpening(ink, t) {
  const turn = -.5 * Math.exp(-(t - at(4)) * 16) + .1 * (t - at(4)) + (t < at(11) ? 0 : 22 * (t - at(11)) ** 2);
  for (const [text, start, angle] of [["FOR", 4, -.76], ["THE", 7, -.02], ["LAST", 10, .76]])
    word(ink, BACK, text, 290, angle + turn, t - at(start));
}

// Each phrase: the frame the ring brings it, its size, its words and when each is said.
const phrases = [
  { from: 13, size: 176, words: [["TWO", 13], ["WEEKS,", 18]] },
  { from: 30, size: 160, words: [["ADISH", 30], ["AND", 39]] },
  { from: 45, size: 98, words: [["I", 45], ["HAVE", 48], ["BEEN", 53], ["FULL-TIME", 59]] },
  { from: 67, size: 196, words: [["GRINDING,", 67]] },
  { from: 94, size: 76, words: [["MAKING", 94], ["THIS", 104], ["PRODUCT", 108], ["HAPPEN.", 114]] }];
const APART = 1.55;                // the angle between two phrases
function turned(t) {               // swings to each phrase, creeps on under it
  let turn = -APART;
  phrases.forEach(({ from }, i) => {
    const gone = clamp((t - at(from - 3)) / at(10)), to = i * APART - .07 + .13 * (t - at(from));
    turn += (to - turn) * (1 - (1 - gone ** 1.5) ** 3);
  });
  return turn;
}
function drawRing(ink, t) {
  t = Math.min(t, stops);          // it stops dead with the clock
  const turn = turned(t);
  phrases.forEach(({ size, words }, i) => {
    ink.font = font(size);
    const wides = words.map(([text]) => ink.measureText(text).width), gap = size * .24;
    let along = -(wides.reduce((a, b) => a + b) + gap * (words.length - 1)) / 2;
    words.forEach(([text, start], n) => {
      word(ink, FRONT, text, size, i * APART - turn + (along + wides[n] / 2) / FRONT.radius, t - at(start));
      along += wides[n] + gap;
    });
  });
}

// ---- Everything meets in one shader.
room.width = width; room.height = height;
const paint = stage.shader(room, light.textContent);

// Letters under a slant come out a hair different each run when the graphics card draws them.
const steady = { willReadFrequently: true };
const behind = new OffscreenCanvas(width, height).getContext("2d", steady), over = new OffscreenCanvas(width, height).getContext("2d", steady);
let last;
stage.draw(async (t) => {
  await Promise.all([document.fonts.load(font(40)), document.fonts.load('500 40px "Inter Display"')]);
  for (const ink of [behind, over]) { ink.resetTransform(); ink.clearRect(0, 0, width, height); ink.textAlign = "center"; }
  drawOpening(behind, t);
  drawRing(over, t);
  if (stage.frame !== last) drawClock(last = stage.frame);
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), words: behind.canvas, ring: over.canvas, clock: face.canvas,
    ...daylight(t), wheels: [LEFT, TOP, PAIR, STEP], glass: clamp((t - shows) / at(5)), time: t, frame: last });
});
