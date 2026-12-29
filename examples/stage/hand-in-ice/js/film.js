// The small line, in capitals of one width: from, till, words.
const SAID = [
  [1.38, 1.9, "until our launch"], [1.9, 2.16, "is on"],
  [3.28, 4.3, "My idea."], [6.28, 6.68, "Okay,"], [8.28, 8.62, "what do you mean"],
  [9.06, 9.64, "I was just in"], [9.64, 10.44, "what’s my password?"], [11.16, 11.48, "I can’t feel"],
  [14.16, 14.46, "Write it"], [16.88, 17.98, "That’s it?"], [19.68, 20.22, "I bought"], [21.18, 21.68, "for this."],
];
// The big words. Two lines slide in from the two sides, or stand there at once. Each says when it leaves and how, then its
// lines: [from, words, width, tone]. Lines are set to a width, so they stack into a block.
const SAY = [
  { till: 1.36, how: "slide", lines: [[.5, "MY HAND", 760], [.82, "STAYS IN THIS", 760]] },
  { till: 3.22, how: "stand", lines: [[2.16, "FIVE", 430], [2.38, "APPS", 780, "ice"]] },
  { till: 5.95, how: "slide", lines: [[4.32, "REALLY", 640], [4.54, "STUPID IDEA", 800]] },
  { till: 7.7, how: "stand", lines: [[6.68, "LINKEDIN", 800]] },
  { till: 8.26, how: "stand", lines: [[7.8, "LOG IN", 620]] },
  { till: 9.04, how: "stand", lines: [[8.62, "LOG IN?", 800, "ice"]] },
  { till: 11.14, how: "slide", lines: [[10.44, "WHAT IS", 560], [10.64, "MY PASSWORD?", 830]] },
  { till: 12.0, how: "stand", lines: [[11.48, "MY THUMB", 800, "ice"]] },
  { till: 12.62, how: "stand", lines: [[12.06, "NOPE", 520], [12.38, "NOPE", 800]] },
  { till: 13.5, how: "slide", lines: [[12.66, "NEW", 430], [12.84, "PLAN", 760]] },
  { till: 14.12, how: "stand", lines: [[13.58, "PUBNIO", 760, "ice"]] },
  { till: 15.02, how: "stand", lines: [[14.46, "ONCE", 760]] },
  ...["ONE", "TWO", "THREE", "FOUR", "FIVE"].map((n, k) => ({ till: [15.31, 15.52, 15.74, 15.96, 16.14][k], how: "tick", lines: [[[15.12, 15.31, 15.52, 15.74, 15.96][k], n, [420, 440, 600, 520, 470][k]]] })),
  { till: 16.84, how: "stand", lines: [[16.16, "AND", 230], [16.3, "POST", 760, "ice"]] },
  { till: 19.5, how: "slide", lines: [[17.98, "THAT’S ALL", 740], [18.38, "FIVE?", 640, "ice"]] },
  { till: 21.16, how: "slide", lines: [[20.22, "THREE BAGS", 800], [20.86, "OF ICE", 620, "ice"]] },
];
const TICKS = [15.12, 15.31, 15.52, 15.74, 15.96];        // when an app is done
const IN_ICE = 1.55;                                       // when the hand goes in
const MIDDLE = 1012, GAP = 22, CAP = .686, TOP = .135;     // where the block stands; capitals of this face, in ems
const CUTS = [[0, 1.03], [3.28, 1.16], [6.28, 1.03], [9.06, 1.13], [12, 1.03], [13.58, 1.14], [16.75, 1.03], [19.68, 1.15], [21.7, 1.28]];

const said = SAID.map(([from, till, words]) => ({ from, till, el: put("said", words.toUpperCase()) }));
const say = SAY.map(({ till, how, lines }) => ({ till, how, lines: lines.map(([at, words, width, tone = ""], n) => ({ at, width, side: n % 2 ? 1 : -1, el: put(`wide ${tone}`, words) })) }));
const clock = put("clock", "HAND IN ICE\n<b></b>"), apps = put("apps", "<i></i>".repeat(5));

let ready = false;
stage.draw(async (t) => {
  if (!ready) {
    await Promise.all([document.fonts.load("900 40px Archivo"), document.fonts.load("500 40px Martian")]);
    for (const { lines } of say) {
      let high = -GAP;
      for (const line of lines) {
        line.el.style.fontSize = "100px";
        line.size = 100 * line.width / line.el.offsetWidth;
        high += line.size * CAP + GAP;
      }
      let y = MIDDLE - high / 2;
      for (const { el, width, size } of lines) {
        Object.assign(el.style, { fontSize: `${size}px`, left: `${540 - width / 2}px`, top: `${y - size * TOP}px` });
        y += size * CAP + GAP;
      }
    }
    ready = true;
  }
  const [since, zoom] = CUTS.findLast(([at]) => at <= t + 1e-4);
  document.querySelector("#clip").style.transform = `scale(${zoom + (t - since) * .012})`;
  for (const { from, till, el } of said) el.style.display = t >= from - 1e-4 && t < till - 1e-4 ? "" : "none";
  for (const { till, how, lines } of say) for (const { at, side, el } of lines) {
    const gone = how === "tick" ? +(t >= till - 1e-4) : clamp((t - till) / .3);
    el.style.display = t < at - 1e-4 || gone >= 1 ? "none" : "";
    const from = (time) => how === "slide" ? side * 1010 * (1 - out((time - at + 1 / 24) / .8, 4)) : 0;
    const x = from(t), fast = Math.abs(from(t + 1 / 24) - x);
    const big = how === "slide" ? 1 : lerp(how === "tick" ? 1.12 : .9, 1, out((t - at) / .22));
    el.style.opacity = (1 - gone) ** 1.3;
    el.style.transform = `translateX(${x}px) scale(${big})`;
    smear(el, fast * .3 + gone * 56, gone * 38);
  }
  const s = Math.max(0, t - IN_ICE);
  clock.lastChild.textContent = `00:${String(Math.floor(s)).padStart(2, "0")}.${Math.floor(s * 10 % 10)}`;
  [...apps.children].forEach((el, n) => { el.className = t >= TICKS[n] ? "on" : ""; el.style.transform = `scale(${1 + .5 * (t >= TICKS[n] ? 1 - out((t - TICKS[n]) / .35) : 0)})`; });
});
