const [okayW, letW, meW, postW, thisW] = stage.words;
const { width, height } = stage;
const frame = (t) => Math.round(t * stage.fps);
const okayIn = frame(okayW.start), cut = frame(letW.start);
const OKAY = okayW.text, OVER = letW.text + " " + meW.text;
const HERO = (postW.text + " " + thisW.text).replace(/\W+$/, "").toUpperCase();

// 3x3 helpers, rows first.
const mul = (a, b) => a.map((_, i) => { const r = i / 3 | 0, c = i % 3;
  return a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]; });
const sim = (s, x, y) => [s, 0, x, 0, s, y, 0, 0, 1];
const aff = ([a, b, c, d, e, f]) => [a, c, e, b, d, f, 0, 0, 1];
// The homography that takes four points to four others.
function plane(from, to) {
  const A = from.flatMap(([x, y], i) => { const [u, v] = to[i];
    return [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]; });
  for (let i = 0; i < 8; i++) {
    let p = i; for (let r = i; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i];
      for (let c = i; c < 9; c++) A[r][c] -= k * A[i][c]; }
  }
  return [...A.map((r, i) => r[8] / r[i]), 1];
}

const EM = 400;                       // hero font size in the plane, near its drawn size
const CAP = .7 * EM;
// Measured in the reference (its own pixels) with its own words in the same
// font: the left edges of B and E in SUBTITLES, x in ems of Bebas Neue.
const K = plane([[.800 * EM, -CAP], [.800 * EM, 0], [2.468 * EM, -CAP], [2.468 * EM, 0]],
                [[358.5, 819], [310, 1001.7], [756.5, 813.7], [804, 999]]);

// The moment the placements were measured at. From there they ride the wall.
const WALL = 69 / 30;

// Two placements: `grow` and `at` put the reference's picture into this one.
const GROW = 1.66, AT = [916 - 509 * GROW, 40 - 712 * GROW];
const lockupM = mul(sim(GROW, ...AT), K);
// The cut: the same shot, closer. Everything in the room gets it.
const NEAR = 1.14, near = sim(NEAR, 985 * (1 - NEAR), 0);
const okayM = sim(1, 104, 457);

// The words, flat, drawn once: each in its own channel, in the plane's own units.
const AREA = [-180, -680, 1800, 960], FINE = 1.25;
const sheet = () => Object.assign(new OffscreenCanvas(AREA[2] * FINE, AREA[3] * FINE).getContext("2d"), { globalCompositeOperation: "lighter" });
function set(ink, text, font, colour, x, y, { wide = 1, tight = "0px", space = "0px", fat = [0], stroke = 0 }) {
  ink.setTransform(FINE * wide, 0, 0, FINE, (x - AREA[0]) * FINE, (y - AREA[1]) * FINE);
  Object.assign(ink, { font, fillStyle: colour, strokeStyle: colour, letterSpacing: tight, wordSpacing: space, lineWidth: stroke, lineJoin: "round" });
  for (const dx of fat) ink.fillText(text, dx, 0);
  if (stroke) ink.strokeText(text, 0, 0);
}
function lettering() {
  const [flat, soft] = [sheet(), sheet()], italic = `italic ${.665 * EM}px "Times New Roman"`;
  // The reference's cut of the face is wider in the stems, not in the bars.
  const fat = Array.from({ length: 11 }, (_, i) => i * .92 - 4.6);
  for (const [ink, more] of [[flat, 0], [soft, 14]]) {
    if (more) ink.filter = `blur(${26 * FINE}px)`;
    set(ink, HERO, `${EM}px Hero`, "#f00", 0, 0, { space: ".08em", fat: more ? [0] : fat, stroke: more });
    set(ink, OVER, italic, "#0f0", .66 * EM, -.8 * EM, { wide: 1.1, space: "-.06em", stroke: 3 + more });
    set(ink, OKAY, "700 258px Helvetica", "#00f", 0, 0, { tight: "-5.7px", stroke: more });
  }
  return { flat_: flat.canvas, glow: soft.canvas };
}

picture.width = width; picture.height = height;
const paint = stage.shader(picture, light.textContent);
let sheets;
stage.draw(async (t) => {
  await document.fonts.load("100px Hero");
  sheets ??= lettering();
  const n = frame(t), shot = n >= cut ? near : sim(1, 0, 0), room = mul(shot, aff(stage.ride(WALL)));
  const on = [0, 0, 0];
  if (n >= cut) { stage.says(HERO, () => on[0] = 1); stage.says(OVER, () => on[1] = 1); }
  else if (n >= okayIn) stage.says(OKAY, () => on[2] = 1);
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), ...sheets, area: AREA, on, frame: stage.frame,
    shot, room, plane: mul(room, n >= cut ? lockupM : okayM) });
});
