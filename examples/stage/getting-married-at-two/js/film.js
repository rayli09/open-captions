// What she says, a line for each breath: from when, till when it is said, and the words. `{` starts a new thought, which clears the sheet.
const LINES = [
  [0, 1.42, "{So I sold this dress,"], [1.45, 2.0, "this one,"], [2.0, 2.92, "the one I’m wearing."],
  [2.95, 3.92, "{I put it up this morning"], [3.92, 4.74, "for after the wedding."], [4.74, 5.36, "AFTER!"],
  [5.38, 5.95, "{And it went out on all"], [5.95, 6.62, "my accounts"], [6.62, 7.2, "at once"],
  [7.3, 7.86, "{and it sold in"], [7.86, 8.45, "four minutes"],
  [8.5, 9.22, "{and she’s here."], [9.3, 9.66, "That’s her."],
  [9.64, 10.46, "{She’s got cash"],
  [10.7, 11.5, "{and I’m getting married"], [11.44, 11.8, "at two."],
];
const LEFT = 48, RIGHT = 1032, TOP = 96, BOTTOM = 412;   // the roof of the car: dark, empty, and never her face
const page = document.querySelector("#type"), c = page.getContext("2d");
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3;
// How loud and how high the voice gets in this clip, from the bars `oc hear` prints.
const LOUD = [.32, .86], HIGH = [205, 330];
const loudness = (t) => clamp((stage.loud(t) - LOUD[0]) / (LOUD[1] - LOUD[0]));
// Pitch has holes where the voice is breath: carry the last height over them.
const heights = [];
for (let n = 0, last = 225; n <= stage.duration * 50; n++) { const hz = stage.pitch(n / 50); if (hz > 150 && hz < 420) last += (hz - last) * .3; heights.push(clamp((last - HIGH[0]) / (HIGH[1] - HIGH[0]))); }
const height = (t) => heights[Math.min(heights.length - 1, Math.max(0, Math.round(t * 50)))];
const mix = (a, b, x) => a + (b - a) * x;
const COLD = [255, 250, 240], WARM = [255, 196, 92], HOT = [255, 84, 92];
const colour = (x) => { const [a, b, p] = x < .5 ? [COLD, WARM, x * 2] : [WARM, HOT, x * 2 - 1]; return `rgb(${a.map((v, i) => mix(v, b[i], p) | 0)})`; };

// One family for each width of the same file: on a canvas, Chrome mixes up the widths of a single one.
const WIDTHS = [50, 60, 70, 80, 90, 100, 115, 130, 150];
const faces = WIDTHS.map((wide) => new FontFace(`Roof ${wide}`, "url(assets/fonts/anybody.woff2)", { stretch: `${wide}%`, weight: "100 900" }));
faces.forEach((face) => document.fonts.add(face));
const font = (weight, width) => `${weight} 200px "Roof ${width}"`;
const FLAT = 58, GAP = 26;
const roomOf = (n) => Math.min(250, BOTTOM - TOP - n * (FLAT + GAP));

let lines;
function build() {
  let place = 0;
  lines = LINES.map(([from, till, words]) => {
    const text = words.replace("{", ""), first = words[0] === "{";
    place = first ? 0 : place + 1;
    // Half of a letter's weight is its own moment and half its word's, so that a word stays one word.
    let n = 0;
    const letters = text.split(/(?<= )/).flatMap((word) => {
      const own = [...word].map((letter) => {
        const at = mix(from, till, n++ / text.length);
        return { letter, at, loud: Math.max(loudness(at), loudness(at + .06)), high: height(at + .04) };
      });
      const whole = own.reduce((sum, { loud }) => sum + loud, 0) / own.length;
      return own.map((l) => ({ ...l, loud: (l.loud + whole) / 2 }));
    });
    // The width of letter that fills the line with the least stretching.
    let best;
    for (const width of WIDTHS) {
      const set = letters.map((l) => {
        const weight = Math.round(mix(320, 900, l.loud) / 20) * 20;
        c.font = font(weight, width);
        return { ...l, weight, wide: c.measureText(l.letter).width + 4 };
      });
      const wide = set.reduce((sum, { wide }) => sum + wide, 0), off = Math.abs(Math.log((RIGHT - LEFT) / wide / (roomOf(place) / 146)));
      if (!best || off < best.off) best = { off, width, wide, letters: set };
    }
    return { ...best, from, till, first, text };
  });
}

// A line is as wide as the roof. `tall` is how many pixels its capitals get when the voice is loudest.
function line(t, { letters, wide, text, width }, top, tall) {
  const sx = (RIGHT - LEFT) / wide, sy = tall / 146, base = top + tall;
  let x = LEFT;
  stage.says(text, () => {
    for (const { letter, at, loud, high, weight, wide } of letters) {
      const said = out((t - at) / .13), w = Math.round(mix(100, weight, said) / 20) * 20;
      c.save();
      c.font = font(w, width);
      const own = c.measureText(letter).width;
      const up = mix(.62, mix(.6, 1, loud), said) + .1 * Math.sin(clamp((t - at) / .2) * Math.PI);
      c.translate(x + (wide - own) / 2 * sx, base - said * high * tall * .16);
      c.scale(sx, sy * up);
      c.globalAlpha = mix(.5, 1, said);
      c.fillStyle = colour(said * high);
      c.fillText(letter, 0, 0);
      c.restore();
      x += wide * sx;
    }
  });
}

stage.draw(async (t) => {
  if (!lines) { await Promise.all(faces.map((face) => face.load())); build(); }
  c.clearRect(0, 0, 1080, 1920);
  const now = lines.findLastIndex(({ from }) => from <= t + 1e-6), first = lines.findLastIndex((l, n) => n <= now && l.first);
  const stack = lines.slice(first, now + 1), fresh = stack.length > 1 ? out((t - lines[now].from) / .16) : 1;
  c.shadowColor = "rgb(0 0 0 / .45)"; c.shadowBlur = 18; c.shadowOffsetY = 4;
  // Those that were said are pressed flat, and the one being said gets the rest of the roof.
  let top = TOP;
  stack.forEach((l, n) => {
    const last = n === stack.length - 1, before = n === stack.length - 2;
    const tall = last ? roomOf(n) * (stack.length > 1 ? mix(.35, 1, fresh) : 1) : before ? mix(roomOf(n), FLAT, fresh) : FLAT;
    line(t, l, top, tall);
    top += tall + GAP;
  });
});
