// The running line: from, till, words, size. It cuts, it never moves. A word that matters is a third larger, * is gold,
// and what follows a | is said in passing, so it is smaller.
const RUN = [
  [0, .54, "I just", 62], [.54, 1.46, "quit my job", 92],
  [1.46, 2.26, "*by accident", 104],
  [2.26, 2.76, "I was writing", 64], [2.76, 2.94, "it for", 64], [2.94, 3.78, "later", 96],
  [3.78, 4.42, "for one day", 64], [4.42, 4.94, "two words", 72],
  [5.38, 5.72, "and I pressed", 64], [5.72, 6.1, "the button", 96],
  [7.5, 7.88, "all five", 104], [7.88, 8.16, "at the", 62], [8.16, 8.58, "same time", 92],
  [9.92, 10.08, "she", 64], [10.08, 13, "*liked it", 118],
];
// The staircases: a sentence that keeps its words, each a step lower and to the right, out of a blur and back into one.
// Leaves at, then [from, words, left, width, line].
const STEPS = [
  [5.2, [4.94, "“I quit.”", 270, 540, 1372, "hot"]],
  [7.3, [6.08, "and it went out", 96, 470, 1250], [6.5, "on all of my", 236, 470, 1360], [6.92, "accounts", 330, 640, 1530, "hot"]],
  [9.6, [8.58, "and my", 150, 260, 1272], [8.82, "boss", 282, 300, 1398], [9.04, "liked it.", 330, 600, 1572, "hot"]],
];
const IN = .36, OUT = .34;
// The camera cuts in when a new sentence starts, as if there had been a second one.
const CUTS = [[0, 1.02], [2.26, 1.13], [3.78, 1], [5.26, 1.12], [7.44, 1], [8.58, 1.1], [9.92, 1.2]];

const title = put("title", "<span>Never keep this<br>in your drafts</span>");
const run = RUN.map(([from, till, words, size]) => {
  const hot = words.startsWith("*");
  return { from, till, el: put(`run${hot ? " hot" : ""}`, words.replace("*", ""), `font-size:${size}px`) };
});
const steps = STEPS.flatMap(([leave, ...rows]) => rows.map(([at, words, left, width, base, cls = ""]) => ({ leave, at, left, width, base, el: put(cls, words) })));

let ready = false;
stage.draw(async (t) => {
  if (!ready) {
    await document.fonts.load("640 40px Inter");
    steps.forEach(({ el, left, width, base }) => set(el, left, width, base, .865));
    ready = true;
  }
  const [since, zoom] = CUTS.findLast(([at]) => at <= t + 1e-4);
  document.querySelector("#clip").style.transform = `scale(${zoom + (t - since) * .012})`;
  title.style.opacity = 1 - clamp((t - 2.0) / .2);
  title.style.filter = t > 2 ? `blur(${clamp((t - 2) / .2) * 14}px)` : "";
  for (const { from, till, el } of run) el.style.display = t >= from - 1e-4 && t < till - 1e-4 ? "" : "none";
  for (const { leave, at, el } of steps) {
    const p = clamp((t - at + .04) / IN), q = clamp((t - leave) / OUT);
    el.style.display = t < at - .04 || q >= 1 ? "none" : "";
    el.style.opacity = lerp(.35, 1, out(p, 1.6)) * (1 - q) ** .8;
    const blur = 15 * (1 - p) ** 1.5 + 20 * q ** .75;
    el.style.filter = blur > .3 ? `blur(${blur}px)` : "";
  }
});
