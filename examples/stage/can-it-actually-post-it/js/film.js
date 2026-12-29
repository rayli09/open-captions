// Where a card stands. The box with the small line is always below it, in the same place.
const CARDS = {
  agent: { from: .8, till: 3.12, pool: [128, 1050, 836, 340] },
  pubnio: { from: 6.05, till: 9.16, pool: [135, 1062, 810, 320] },
  live: { from: 11.5, till: 13.1, pool: [150, 1062, 780, 320] },
  free: { from: 13.4, till: 15.5, pool: [140, 1062, 800, 310] },
};
// The small line: from, till, words. Each word turns black as it is said.
const BOX = [[.12, .8, "Okay, so"], [5.42, 6.06, "So this is"], [9.18, 10.1, "all of it goes out at once"], [10.14, 11.5, "And you only pay for"], [14.18, 15.5, "so yeah, go set it up"]];
// Two lines without a card, for a question and for the end.
const PLAIN = [
  [3.34, 4.24, "But can it", 1120, 112], [4.04, 5.25, "actually", 1236, 112, 3.34],
  [15.5, 17.4, "before your", 1112, 104], [15.86, 17.4, "launch.", 1220, 170, 0, 1],
];
const ASK = [4.26, 5.25, "post it?"];
const CUTS = [[0, 1.02], [3.3, 1.12], [5.25, 1.02], [9.18, 1.1], [11.5, 1.02], [13.125, 1.1], [15.5, 1.02]];

const parts = [];                      // everything on a card: { card, el, draw(t) }
const on = (card, el, draw) => (parts.push({ card, el, draw }), el);
const pools = Object.entries(CARDS).map(([card, { from, pool: [x, y, w, h] }]) =>
  on(card, put("pool", "", `left:${x}px;top:${y}px;width:${w}px;height:${h}px`), (t) => ({ scale: out((t - from) / .4) })));

// Capitals that come one by one, wide apart and thin, and close up into a line.
function caps(card, text, x, y, size, from, step = .06) {
  const row = [...text].map((c) => put("caps", c, `top:${y}px;font-size:${size}px`));
  row.x = x;
  row.forEach((el, n) => on(card, el, (t) => {
    const at = from + n * step, wide = 1 - out((t - from) / 1, 2.4);
    return { left: x + el.x + n * 24 * wide, sx: lerp(.35, 1, out((t - at) / .3)), alpha: (t - at) / .12 };
  }));
  rows.push(row);
}
const rows = [];
// Words that swing up from under the line, each when it is said.
function rise(card, words, x, y, size) {
  const row = words.map(([at, text]) => put("serif", text, `top:${y}px;font-size:${size}px`));
  row.x = x; row.space = size * .26;
  row.forEach((el, n) => on(card, el, (t) => {
    const p = out((t - words[n][0]) / .36);
    return { left: x + el.x, y: 92 * (1 - p), turn: 9 * (1 - p), alpha: (t - words[n][0]) / .08, down: 9 * (1 - p) };
  }));
  rows.push(row);
}
const big = (card, text, x, y, size, from) =>
  on(card, put("big", text, `left:${x}px;top:${y}px;font-size:${size}px`), (t) => ({ sx: lerp(.3, 1, out((t - from) / .32)), alpha: (t - from) / .1 }));
// A four-pointed spark, drawn, so that it looks the same on every machine.
const SPARK = '<svg viewBox="-10 -10 20 20" style="width:100%;display:block;overflow:visible"><path d="M0-10Q1.4-1.4 10 0Q1.4 1.4 0 10Q-1.4 1.4-10 0Q-1.4-1.4 0-10" fill="#ffd45e"/></svg>';
const spark = (card, x, y, size, from) =>
  on(card, put("", SPARK, `left:${x}px;top:${y}px;width:${size}px`), (t) => ({ scale: out((t - from) / .3), turn: Math.sin(t * 2.6 + x) * 9 }));

big("agent", "AI", 178, 1062, 270, 1.0);
caps("agent", "AGENT", 520, 1096, 98, 1.36);
rise("agent", [[1.8, "can"], [1.96, "write"], [2.08, "the"]], 522, 1204, 62);
rise("agent", [[2.26, "launch"], [2.42, "post"]], 522, 1274, 62);
spark("agent", 138, 1196, 54, 1.6); spark("agent", 118, 1262, 28, 1.72); spark("agent", 880, 1060, 44, 1.9);

// The product's own mark slides in, then each app as it is named.
on("pubnio", put("mark", '<img src="assets/logo-inverse.svg" style="width:520px;display:block">', "left:280px;top:1112px"), (t) => {
  const p = out((t - 6.05) / .42, 4);
  return { x: 760 * (1 - p), across: 60 * (1 - p), alpha: (t - 6.05) / .06 };
});
rise("pubnio", [[6.97, "X,"], [7.75, "LinkedIn,"], [8.41, "Threads"]], 256, 1276, 63);

big("live", "live", 588, 1086, 222, 12.42);
caps("live", "POSTS", 214, 1106, 96, 11.52, .05);
rise("live", [[11.9, "that"], [12.02, "actually"]], 216, 1212, 58);
rise("live", [[12.2, "go"]], 216, 1278, 58);
spark("live", 900, 1078, 50, 12.5); spark("live", 520, 1296, 32, 12.6);

big("free", "Free", 186, 1086, 206, 13.5);
rise("free", [[13.66, "to"], [13.84, "start"]], 612, 1170, 84);
spark("free", 850, 1084, 54, 13.95); spark("free", 184, 1262, 34, 14.05);

const plain = PLAIN.map(([from, till, words, top, size, since, hot]) =>
  ({ from, till, el: put(hot ? "big" : "serif", words, `left:50%;translate:-50% 0;top:${top}px;font-size:${size}px`) }));
const ask = put("big", ASK[2], "left:50%;translate:-50% 0;top:1326px;font-size:196px");
const boxes = BOX.map(([from, till, words]) => {
  const el = put("box", words.split(" ").map((w) => `<span>${w}</span>`).join(" "));
  let at = from - .15;
  return { from, till, el, at: words.split(" ").map((w) => {
    const said = stage.words.find((word) => word.start >= at && word.text.replace(/\W/g, "").toLowerCase() === w.replace(/\W/g, "").toLowerCase());
    return (at = said.start);
  }) };
});

let ready = false;
stage.draw(async (t) => {
  if (!ready) {
    await Promise.all(["700 40px Fraunces", "italic 800 40px Fraunces", "40px Poppins"].map((f) => document.fonts.load(f)));
    for (const row of rows) { let x = 0; for (const el of row) { el.x = x; x += el.offsetWidth + (row.space ?? 0); } }
    ready = true;
  }
  const [since, zoom] = CUTS.findLast(([at]) => at <= t + 1e-4);
  document.querySelector("#clip").style.transform = `scale(${zoom + (t - since) * .01})`;
  for (const { card, el, draw } of parts) {
    const { from, till } = CARDS[card], gone = clamp((t - till + .16) / .16);
    const show = t >= from - 1e-4 && gone < 1;
    el.style.display = show ? "" : "none";
    if (!show) continue;
    const { left, x = 0, y = 0, sx = 1, scale = 1, turn = 0, alpha = 1, down = 0, across = 0 } = draw(t);
    if (left !== undefined) el.style.left = `${left}px`;
    el.style.opacity = clamp(alpha);
    el.style.transform = `translate(${x - 460 * gone ** 2}px, ${y}px) rotate(${turn}deg) scale(${scale * sx}, ${scale})`;
    if (!el.classList.contains("pool")) smear(el, across + 46 * gone, down);
    else el.style.opacity = 1 - gone;
  }
  for (const { from, till, el } of plain) { el.style.display = t >= from && t < till ? "" : "none"; el.style.opacity = lerp(.3, 1, clamp((t - from) / .2)); }
  ask.style.display = t >= ASK[0] && t < ASK[1] ? "" : "none";
  ask.style.transform = `scale(${lerp(.8, 1, out((t - ASK[0]) / .3))})`;
  for (const { from, till, el, at } of boxes) {
    el.style.display = t >= from && t < till ? "" : "none";
    [...el.children].forEach((word, n) => { const k = clamp((t - at[n]) / .1); word.style.color = `rgb(${lerp(178, 24, k)} ${lerp(172, 22, k)} ${lerp(170, 26, k)})`; });
  }
});
