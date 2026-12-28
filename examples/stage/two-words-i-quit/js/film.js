// The big words: from when, what, and the box it fills, [left, top, right, bottom] in pixels of the picture. The box
// starts above his head and ends behind it, so that he covers the feet of the middle letters and never a whole one.
const TOP = 150, WIDE = [44, 1036];
const BIG = [
  [.60, "QUIT", 800],
  [1.58, "BY", 370], [1.67, "ACCIDENT", 680, 392],
  [2.45, "LATER", 640],
  [3.83, "ONE DAY", 540],
  [4.45, "TWO", 300], [4.58, "WORDS", 552, 320],
  [4.96, "“I QUIT”", 580],
  [5.61, "BUTTON", 590],
  [6.38, "OUT", 640],
  [6.71, "ALL", 640],
  // One for each account, down both sides of him.
  ...[0, 1, 2, 3, 4].map((n) => [7.47 + n * .125, "FIVE", 150 + 262 * (n + 1) - 22, 150 + 262 * n]),
  [8.91, "BOSS", 590],
  [9.15, "LIKED IT", 540, , "hot"],
  [9.96, "SHE", 300, , "hot"], [10.06, "LIKED IT", 560, 322, "hot"],
].map(([at, text, bottom, top = TOP, tone = ""]) => ({ at, text, top, bottom, tone }));
// A row with a top of its own joins the one before it. Any other clears the wall.
BIG.forEach((word, n) => {
  const next = BIG.slice(n + 1).find((other) => other.top === TOP);
  word.till = next ? next.at : Infinity;
});

// The whole sentence, small, in the words' own times.
const SAID = [
  [.0, "I just quit my job."], [1.55, "By accident."], [2.2, "I was writing it for later."], [3.8, "For one day."], [4.44, "Two words. “I quit.”"],
  [5.2, "And I pressed the button"], [6.04, "and it went out"], [6.5, "on all of my accounts,"], [7.45, "all five, at the same time,"], [8.6, "and my boss liked it."],
  [9.94, "She liked it."],
];

const wall = document.querySelector("#words"), said = document.querySelector("#said");

for (const word of BIG) {
  word.el = wall.appendChild(Object.assign(document.createElement("b"), { textContent: word.text, className: word.tone }));
}
// Each word gets the width of letter that fills its box, and only the last few per cent are stretched.
let fitted = false;
function fit() {
  for (const word of BIG) {
    const { el, top, bottom } = word, high = bottom - top;
    let best;
    for (let wide = 50; wide <= 150; wide += 2) {
      el.style.fontStretch = `${wide}%`;
      const box = el.offsetWidth * (high / 400) * (400 / 292);   // capitals are 292 of 400 high
      const off = Math.abs(Math.log((WIDE[1] - WIDE[0]) / box));
      if (!best || off < best.off) best = { wide, off };
    }
    el.style.fontStretch = `${best.wide}%`;
    word.sx = (WIDE[1] - WIDE[0]) / el.offsetWidth;
    word.sy = high / 292;
  }
  fitted = true;
}
const out = (x) => 1 - (1 - Math.min(1, Math.max(0, x))) ** 3;

stage.draw(async (t) => {
  if (!fitted) { await document.fonts.load("900 40px Anybody"); await document.fonts.ready; fit(); }
  for (const { el, at, till, sx, sy, top, text } of BIG) {
    const on = t >= at && t < till;
    el.style.display = on ? "" : "none";
    if (!on) continue;
    const p = out((t - at) / .2);
    // The button goes down under the finger, and comes back.
    const press = text === "BUTTON" ? Math.sin(Math.min(1, (t - at) / .34) * Math.PI) * .16 : 0;
    const y = top - 54 * sy + (1 - p) * -70, k = (1.08 - .08 * p) * (1 - press);
    el.style.transform = `translate(${WIDE[0]}px, ${y + 292 * sy * (1 - k)}px) scale(${sx}, ${sy * k})`;
  }
  // The light in the cupboard goes down when she has liked it.
  document.querySelector("#room").style.setProperty("--room", stage.keys(t, [[9.1, .6], [9.3, .42], [9.94, .42], [10.1, .26]]));
  const line = SAID.findLast(([at]) => at <= t + 1e-6);
  if (said.textContent !== line[1]) said.textContent = line[1];
});
