const { width, height, fps } = stage, [okay, letW, me, post, last] = stage.words;
const WARM = [255, 166, 61], INK = [255, 245, 230], DISPLAY = '"Inter Display"';
const clamp = (x) => Math.min(1, Math.max(0, x));
const land = (x) => x >= 1 ? 1 : 1 - 2 ** (-10 * clamp(x));      // quick, then a long soft end
// Words start on a whole frame, so motion blur never shows one half there.
const snap = (t) => Math.round(t * fps) / fps - .001;
const cools = (x) => `rgb(${WARM.map((v, i) => v + (INK[i] - v) * (1 - (1 - clamp(x)) ** 2))})`;

const sheet = () => new OffscreenCanvas(width, height).getContext("2d");
const hero = sheet(), small = sheet();
// Sets parts of one line, each with its own start. `top` is the top of a line as high as its type.
function line(ink, { font, size, tight, left, top }, parts, draw) {
  Object.assign(ink, { font: font.replace("$", size + "px"), letterSpacing: tight * size + "px" });
  const m = ink.measureText("x"), base = top + (size + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
  left ??= (width - ink.measureText(parts.map(([text]) => text).join("")).width) / 2;
  for (const [text, at] of parts) { draw(text, left, base, at); left += ink.measureText(text).width; }
}
const HERO = { font: `900 $ ${DISPLAY}`, size: 552, tight: -.034, top: 92 };
const SERIF = { font: 'italic 400 $ "Bodoni 72"', size: 226, tight: -.035 }, SMALL = { font: `700 $ ${DISPLAY}`, size: 82, tight: -.03 };
// Each line: how it is set, its parts and when each is said, and when it goes.
const lines = [
  // "o-kay": the second syllable has its own beat in her voice.
  [{ ...SERIF, left: 196, top: 318 }, [["o", okay.start], ["kay,", okay.start + .23]], letW.start - .03],
  [{ ...SMALL, left: 254, top: 62 }, [["let ", letW.start], ["me", me.start]]],
  [{ ...SERIF, left: 1296, top: 676 }, [["this.", last.start]]],
];

picture.width = width; picture.height = height;
const paint = stage.shader(picture, light.textContent);
stage.draw(async (t) => {
  await Promise.all([document.fonts.load(`900 40px ${DISPLAY}`), document.fonts.load(`700 40px ${DISPLAY}`)]);
  for (const ink of [hero, small]) { ink.resetTransform(); ink.clearRect(0, 0, width, height); }

  // The room grows slowly from "let me" on. The hero grows less: it is further away.
  const push = 1 + .035 * land((t - 2.3) / 1.6), drift = 1 + .022 * clamp(t - 2.7);
  hero.setTransform(drift, 0, 0, drift, width / 2 * (1 - drift), 313 * (1 - drift));
  // It rises from her shoulders letter by letter, warm, and cools as it lands.
  const letters = [..."POST"].map((c, i) => [c, snap(post.start - .03 + i / fps)]);
  if (t >= letters[0][1]) stage.says("POST", () => line(hero, HERO, letters, (text, x, y, at) => {
    if (t < at) return;
    hero.fillStyle = cools((t - at - .08) / .5);
    hero.fillText(text, x, y + 300 * (1 - land((t - at) / .52)));
  }));
  for (const [how, parts, end] of lines) {
    if (t < snap(parts[0][1]) || end && t >= snap(end)) continue;
    stage.says(parts.map(([text]) => text).join(""), () => line(small, how, parts, (text, x, y, at) => {
      if (t < snap(at)) return;
      small.fillStyle = cools((t - snap(at) - .05) / .32);
      small.fillText(text, x, y + .16 * how.size * (1 - land((t - snap(at)) / .34)));
    }));
  }
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), hero: hero.canvas, small: small.canvas,
    // The room steps back when she starts talking.
    frame: stage.frame, push, dim: .36 * clamp((t - 1.1) / .5), on: clamp((t - post.start - .05) / .3) });
});
