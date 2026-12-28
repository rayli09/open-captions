// The sheet: 16 columns and 9 rows of squares. Everything is measured in them.
const M = 120, W = 1920, H = 1080, BEAT = .6, LEFT = M;
const PAPER = "#f2eee5", RED = "#f0391f", BLUE = "#2a62dc";
const FACE = '"Helvetica Neue"';

// ---- The score, in beats: when each thing lands ----
const HILL = 1, HILL2 = 2, PICTURE = 3;
const CUT = 6, GRID = [7, 7.5, 8, 8.5], ISA = 6.5;
const COUNT = 12, NUMBERS = 13;
const SHUT = 17, UNTIL = 18;
const OPEN = 21, LOOK = 22, LOOKS = 23, GLANCE = 25, BLINK = 26.5;
const CLOSE = 28, BACK = 29;
const SUN = 32, WHOLE = [33, 34, 35, 36], CLEAR = 40.5;
// The sun goes down a square at a time, and the squares and figures work it out again.
const SETS = [9, 10, 14, 15];

// The small print: from when, and what stands at the first, fifth, ninth and thirteenth line.
const SMALL = [
  [3, CUT, ["Seven posters,\none line", "Two inks: red, blue.\nThe third is both.", "Sixteen columns,\nnine rows", "1"]],
  [CUT, COUNT, ["128 squares", "The more hill or sun,\nthe fuller the square.", "The sun goes down\nrow by row.", "2"]],
  [COUNT, SHUT, ["128 figures", "0 is sky, 6 is hill,\n9 is sun.", "This is all\na machine is given.", "3"]],
  [SHUT, OPEN, ["Red above,\nblue below", "", "", "4"]],
  [OPEN, CLOSE, ["Red over blue\nmakes an eye.", "", "", "5"]],
  [BACK, SUN, ["6", "", "", ""]],
  [WHOLE[3], CLEAR, ["", "", "", "7"]],
];

// ---- How things move ----
// A move ends on its beat and not after it: slow away, fast across, and there.
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
const curve = (p) => p < .62 ? .5 * (p / .62) ** 3.2 : 1 - .5 * ((1 - p) / .38) ** 2.6;
let now = 0;
const lands = (beat, long = 1) => curve(clamp((now - beat) / long + 1));

// ---- Two printing plates ----
// Red and blue are drawn on a sheet each, and only then laid over each other. So a
// shape may lie on its own colour and vanish, and on the other one it turns dark.
const sheet = document.getElementById("sheet").getContext("2d");
const plate = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d"); };
const red = plate(), blue = plate(), INK = new Map([[red, RED], [blue, BLUE]]);
const both = [red, blue];
const box = (p, x, y, w, h) => { p.fillRect(x, y, w, h); };
const disc = (p, x, y, r) => { if (r > 0) { p.beginPath(); p.arc(x, y, r, 0, 7); p.fill(); } };
const within = (p, x, y, w, h, draw) => { p.save(); p.beginPath(); p.rect(x, y, w, h); p.clip(); draw(p); p.restore(); };
// Bare paper: taken out of both plates.
const bare = (draw) => both.forEach((p) => { p.save(); p.globalCompositeOperation = "destination-out"; draw(p); p.restore(); });
function face(p, size, weight = 700, tight = -.045) { p.font = `${weight} ${size}px ${FACE}`; p.letterSpacing = `${size * tight}px`; p.textBaseline = "alphabetic"; }
  function set(p, text, x, y, size, weight, tight) { face(p, size, weight, tight); p.fillText(text, x - size * .06, y); }
// Up from behind the line it stands on.
const rise = (p, text, x, y, size, up, away = 0) => { if (up > 0 && away < 1) within(p, 0, y - size * .8, W, size * 1.02, () => set(p, text, x, y + (1 - up) * size * 1.02 - away * size * 1.02, size)); };
// The two plates come from both sides and meet: the word is dark when they are in register.
// Each is laid open from its own edge while it slides about one letter. Were it to cross the
// whole sheet, every place would see its strokes flash past, more than three in a second.
const fromRight = (p, away, size, draw) => within(p, away * W, 0, W, H, () => draw(away * size));
const fromLeft = (p, away, size, draw) => within(p, 0, 0, (1 - away) * W, H, () => draw(-away * size));
function register(text, x, y, size, near) {
  if (near <= 0) return;
  fromRight(red, 1 - near, size, (by) => set(red, text, x + by, y, size));
  fromLeft(blue, 1 - near, size, (by) => set(blue, text, x + by, y, size));
}

// ---- The picture: two hills and a sun, on the lines of the sheet ----
const FOOT = 8 * M, HILLS = [[4 * M, 2 * M], [11 * M, 4 * M]], SUNR = 2 * M;
const sunset = (beat) => SETS.filter((s) => beat >= s).length;
const SUNX = 13 * M, SUNY = 3.5 * M;
const hill = (p, [x, y], up) => { const h = (FOOT - y) * up; p.beginPath(); p.moveTo(x - (FOOT - y), FOOT + (FOOT - y) - h); p.lineTo(x, y + (FOOT - y) - h); p.lineTo(x + (FOOT - y), FOOT + (FOOT - y) - h); p.fill(); };
// How much of a square is inked, 0 to 1, with the sun so many rows lower.
const memo = {};
function ink(col, row, low) {
  return memo[[col, row, low]] ??= (() => {
    let sum = 0;
    for (let i = 0; i < 12; i++) for (let k = 0; k < 12; k++) {
      const x = (col + (i + .5) / 12) * M, y = (row + (k + .5) / 12) * M;
      const land = HILLS.some(([a, b]) => y - b > Math.abs(x - a)), sun = Math.hypot(x - SUNX, y - SUNY - low * M) < SUNR;
      sum += sun && !land ? 1 : land ? .62 : 0;
    }
    return sum / 144;
  })();
}

const scene = {
  picture() {
    disc(red, SUNX, SUNY, SUNR);
    within(blue, 0, 0, W, FOOT, () => HILLS.forEach((h, i) => { const up = lands([HILL, HILL2][i]); if (up > 0) hill(blue, h, up); }));
    stage.says("a picture", () => register("a picture", LEFT, 7 * M, 420, lands(PICTURE)));
  },

  grid() {
    // The picture is cut from the left, column by column, and each square shrinks to its share.
    const front = lands(CUT, 1) * 17;
    within(red, front * M, 0, W, FOOT, () => disc(red, SUNX, SUNY, SUNR));
    within(blue, front * M, 0, W, FOOT, () => HILLS.forEach((h) => hill(blue, h, 1)));
    const gone = now >= COUNT - 1;
    for (let col = 0; col < 16; col++) for (let row = 0; row < 8; row++) {
      const born = clamp((front - col) / 2); if (!born) continue;
      const size = Math.round(M * mix(1, share(col, row), curve(born)) / 2) * 2, x = (col + .5) * M - size / 2, y = (row + .5) * M - size / 2;
      // Its figure turns up under it, row by row.
      const turn = clamp((now - (COUNT - 1) - row * .09) / .3);
      if (turn < .5) box(blue, x, y + size * turn, size, size * (1 - 2 * turn));
      else figure(col, row, (turn - .5) * 2);
    }
    stage.says("is a", () => rise(red, "is a", LEFT, 3 * M, 300, lands(ISA), lands(COUNT - .5)));
    stage.says("grid", () => [..."grid"].forEach((letter, i) => {
      const down = lands(GRID[i]), away = lands(COUNT - .6 + i * .2);
      if (down > 0 && away < 1) set(red, letter, LEFT + GRIDX[i], 7 * M + (away * 1.2 - (1 - down)) * H, 600);
    }));
  },

  numbers() {
    for (let col = 0; col < 16; col++) for (let row = 0; row < 8; row++) figure(col, row, 1);
    stage.says("of", () => rise(red, "of", LEFT, 3 * M, 300, lands(NUMBERS - .5)));
    stage.says("numbers", () => rise(red, "numbers", LEFT, 7 * M, 430, lands(NUMBERS)));
    const shut = lands(SHUT);
    if (shut > 0) lids(shut);
  },

  until() { lids(1); halves(lands(UNTIL), lands(OPEN)); },

  eye() {
    const h = 300 * lands(OPEN) * (1 - blink()), zoom = lands(CLOSE), turn = lands(GLANCE, .7);
    const a = mix(720, 2600, zoom), high = mix(h, 1500, zoom), cy = mix(SEAM, H / 2, zoom), R = (a * a + high * high) / (2 * Math.max(high, .02));
    disc(red, W / 2, cy + high - R, R); disc(blue, W / 2, cy - high + R, R);
    halves(1, lands(OPEN));
    const look = lands(LOOK), x = mix(mix(5, 11, turn), 8, now < BLINK ? 0 : 1) * M, iris = mix(190 * look, 800, zoom), pupil = mix(95 * look, 480, zoom);
    if (iris > 1) {
      // Only what lies between the lids is seen of it.
      const open = (p) => { p.beginPath(); p.arc(W / 2, cy + high - R, R, 0, 7); p.clip(); p.beginPath(); p.arc(W / 2, cy - high + R, R, 0, 7); p.clip(); };
      bare((p) => { open(p); disc(p, x, cy, iris); });
      red.save(); open(red); disc(red, x, cy, pupil); red.restore();
    }
    if (now < CLOSE) stage.says("it looks", () => rise(blue, "it looks", LEFT, 2 * M, 270, lands(LOOKS), lands(CLOSE - .4, .6)));
    stage.says("back", () => { const up = lands(BACK); if (up > 0) { blue.save(); blue.beginPath(); blue.arc(W / 2, cy, pupil, 0, 7); blue.clip(); set(blue, "back", BACKX, BACKY + (1 - up) * 800, 380); blue.restore(); } });
  },

  whole() {
    // The iris runs out over the sheet, and its pupil is the sun again.
    const p = lands(SUN);
    box(red, 0, 0, W, H); box(blue, 0, 0, W, H);
    bare((q) => disc(q, W / 2, H / 2, mix(800, 1130, clamp(p * 2))));
    const away = lands(CLEAR);
    disc(red, mix(W / 2, SUNX, p), mix(H / 2, SUNY, p), mix(480, SUNR, p));
    const last = clamp((now - SUN + 1) / .5);
    if (last < 1) stage.says("back", () => within(blue, 0, 0, W, 760, () => set(blue, "back", BACKX, BACKY + curve(last) * 500, 380)));
    if (away < 1) LINES.forEach((text, i) => stage.says(text, () => register(text, LEFT, (2 + 2 * i) * M, 210, lands(WHOLE[i]) - away)));
  },
};
const LINES = ["a picture is", "a grid of numbers", "until it", "looks back."];
const BACKX = W / 2 - 403, BACKY = 672, GRIDX = [0, 4 * M, 8 * M, 10 * M], SEAM = 5 * M;
const share = (col, row) => mix(.12, .94, ink(col, row, sunset(now)));

// The higher the figure, the heavier it is printed: so the picture still shows.
const HEFT = [100, 200, 300, 300, 300, 400, 400, 500, 700, 700];
function figure(col, row, open) {
  const n = Math.round(ink(col, row, sunset(now)) * 9);
  blue.save(); blue.translate((col + .5) * M, (row + .5) * M); blue.scale(1, open);
  face(blue, 118, HEFT[n], 0); blue.textAlign = "center"; blue.fillText(n, 0, 42); blue.textAlign = "left"; blue.restore();
}
// Red comes down, blue comes up, and each wipes out what the other has there.
function lids(p) {
  red.clearRect(0, H - (H - SEAM) * p, W, H); blue.clearRect(0, 0, W, SEAM * p);
  box(red, 0, 0, W, SEAM * p); box(blue, 0, H - (H - SEAM) * p, W, H);
}
// One word, cut along the seam: above it is printed in blue on red, below in red on blue.
function halves(near, away) {
  if (near <= 0 || away >= 1) return;
  const off = 1 - near + away, word = (p, by) => set(p, "until", LEFT + by, 7 * M, 780);
  stage.says("until", () => {
    within(blue, 0, 0, W, SEAM, () => fromRight(blue, off, 780, (by) => word(blue, by)));
    within(red, 0, SEAM, W, H, () => fromLeft(red, off, 780, (by) => word(red, by)));
  });
}
const blink = () => { const d = Math.abs(now - BLINK) / .3; return d < 1 ? 1 - d * d : 0; };

function small() {
  for (const [from, to, notes] of SMALL) if (now >= from && now < to - .75) notes.forEach((note, i) => note && stage.says(note.replaceAll("\n", " "), () => {
    const dark = from < SHUT || from > SUN, print = (p) => { face(p, 27, 700, -.005); note.split("\n").forEach((line, k) => p.fillText(line, (1 + 4 * i) * M, 8 * M + 36 + 31 * k)); };
    if (dark) both.forEach(print); else bare(print);
  }));
}

const PLAN = [[0, "picture"], [CUT - 1, "grid"], [COUNT, "numbers"], [SHUT, "until"], [OPEN - 1, "eye"], [SUN - 1, "whole"]];
const frame = (beat) => Math.round(beat * BEAT * stage.fps) / stage.fps;
PLAN.forEach(([from, name], i) => stage.scene(name, frame(from), PLAN[i + 1] ? frame(PLAN[i + 1][0]) : Infinity, () => {
  now = stage.time / BEAT + 1e-4;
  for (const p of both) { p.clearRect(0, 0, W, H); p.fillStyle = INK.get(p); }
  scene[name](); small();
  sheet.globalCompositeOperation = "source-over"; sheet.fillStyle = PAPER; sheet.fillRect(0, 0, W, H);
  sheet.globalCompositeOperation = "multiply"; for (const p of both) sheet.drawImage(p.canvas, 0, 0);
}));
