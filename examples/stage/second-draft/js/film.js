const W = stage.width, H = stage.height, BEAT = .5, FACE = '"STIX Two Text"';
const canvas = document.getElementById("sheet"); canvas.width = W; canvas.height = H;
const c = canvas.getContext("2d");
const PINK = "#f6bfd4", INK = "#0e2a23", BLUE = "#2433f5", LIME = "#d6f23c";

// ---- The words, once ----
// Every setting: the large words in reading order, and the small print. A word keeps its
// name from one setting to the next, which is how it knows where to go; "say/2" is the
// second "say". After the bar: words the pencil has changed.
const SCRIPT = {
  first:    { big: "first draft", small: ["One day on rewriting", "Proof 1"] },
  second:   { big: "second draft", new: "second", small: ["One day on rewriting", "Proof 2"] },
  making:   { big: "a day for making up your mind", small: ["second draft", "Proof 1"] },
  changing: { big: "a day for changing your mind", new: "changing", small: ["second draft", "Proof 2"] },
  long:     { big: "how to say what you have to/2 say/2 in a way that says less", small: ["second draft", "10:00 Cutting", "Proof 1"] },
  short:    { big: "say less", new: "", small: ["second draft", "10:00 Cutting", "Proof 2"] },
  think:    { big: "think first, write later", small: ["second draft", "11:00 Swapping", "Proof 1"] },
  write:    { big: "write first, think later", new: "write think", small: ["second draft", "11:00 Swapping", "Proof 2"] },
  leave:    { big: "leave room", small: ["second draft", "12:00 Spacing", "Proof 1"] },
  room:     { big: "leave room", small: ["second draft", "12:00 Spacing", "Proof 2"], inside: "lunch" },
  friday:   { big: "Friday 24 April", small: ["second draft", "The old print works, Ghent", "Proof 1"] },
  saturday: { big: "Saturday 24 April", new: "Saturday", small: ["second draft", "The old print works, Ghent", "Bring a pencil", "Proof 2"] },
  last:     { big: "second draft", small: ["Saturday 24 April", "The old print works, Ghent", "Proof 3"] },
  stet:     { big: "second draft", small: ["Saturday 24 April", "The old print works, Ghent", "stet: let it stand"] },
};

// ---- The times, once, in beats ----
// A page has its colours and its settings, each with the beat it is there. `set` is the
// beat of the first word and the time from word to word. `strike`: when the bar is
// through these words. The page itself is struck out and gone at the next page's `from`.
const PAGES = [
  { from: 0, ground: PINK, ink: INK, pencil: BLUE, set: [1, 1], settings: [[0, "first"], [6, "second"], [9, "making"], [15, "changing"]],
    again: [9.5, .25], strike: [[5, "first"], [14, "making up"]], write: [[6, "second"], [15, "changing"]] },
  { from: 20, ground: INK, ink: PINK, pencil: LIME, set: [20, .25], settings: [[20, "long"], [28.5, "short"]],
    strike: [[26, "how to"], [26.75, "what you have to/2"], [27.5, "say/2 in a way that says"]] },
  { from: 32, ground: LIME, ink: INK, pencil: BLUE, set: [32, .5], settings: [[32, "think"], [37, "write"]], swap: [35.5, "think write"] },
  { from: 41, ground: PINK, ink: INK, pencil: BLUE, set: [41, .5], settings: [[41, "leave"], [45, "room"]], open: [44, 45, 46] },
  { from: 50, ground: BLUE, ink: PINK, pencil: LIME, set: [50, .5], settings: [[50, "friday"], [54, "saturday"]], strike: [[53, "Friday"]], write: [[54, "Saturday"]] },
  { from: 58, ground: PINK, ink: INK, pencil: BLUE, set: [58, 1], settings: [[58, "last"], [64, "stet"]], strike: [[61, "second"]], stet: [63, 64, "second"], clear: 68.5 },
];

// ---- Type ----
const words = (text) => text ? text.split(" ") : [], show = (word) => word.replace(/\/\d/, "");
function face(size, small) { c.font = `${small ? 600 : 700} ${size}px ${FACE}`; c.letterSpacing = `${size * (small ? -.005 : -.035)}px`; }
const ink = (text, size, small) => { face(size, small); const m = c.measureText(text); return { left: -m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent, wide: m.width }; };
// One line of words. `at` is its left edge, its right one or its middle, by the ink.
function line(text, at, y, size, side = "left", small = false) {
  const list = words(text), shown = list.map(show), all = ink(shown.join(" "), size, small);
  const x = side === "left" ? at - all.left : side === "right" ? at - all.right : at - (all.left + all.right) / 2;
  return list.map((word, i) => ({ word, small, size, y, x: x + (i ? ink(shown.slice(0, i).join(" ") + " ", size, small).wide : 0), wide: ink(shown[i], size, small).right }));
}
const fits = (text, wide) => { const m = ink(text.replace(/\/\d/g, ""), 400); return 400 * wide / (m.right - m.left); };

// ---- The three sheets ----
// Each has a law for large type, places for the small print, and one still per setting.
const M = H > W ? 100 : 70, IN = W - 2 * M, FOOT = 900;
// Wide: one line from edge to edge, with its feet at `y`.
const across = (y, text) => line(text, M, y, fits(text, IN));
// Tall: a stack. Every line fills the width, whatever size that makes it, with even gaps.
const stack = (top, ...lines) => lines.flatMap((text) => {
  const size = fits(text, IN), m = ink(text.replace(/\/\d/g, ""), size), y = top + m.up;
  top = y + Math.max(m.down, size * .02) + 26; return line(text, M, y, size);
});
// Square: a stair in one size, from the top left corner to the bottom right one.
const stair = (size, top, foot, ...lines) => lines.flatMap((text, i) => {
  const m = ink(text.replace(/\/\d/g, ""), size), p = lines.length > 1 ? i / (lines.length - 1) : 0, room = IN - (m.right - m.left), head = ink(lines[0], size).up;
  return line(text, M + room * p, top + head + (foot - top - head) * p, size);
});

const SHEETS = {
  wide: {
    strike: 0, bulge: 330, bar: [948, 330, 24, 420], opening: [640, 0, 640, H],
    small: (list) => list.flatMap((text, i) => line(text, i === list.length - 1 ? W - M : M + [0, 480, 1130][i], 104, 44, i === list.length - 1 ? "right" : "left", true)),
    first: () => across(FOOT, "first draft"), second: () => across(FOOT, "second draft"),
    making: () => across(FOOT, "a day for making up your mind"), changing: () => across(FOOT, "a day for changing your mind"),
    long: () => across(FOOT, "how to say what you have to/2 say/2 in a way that says less"), short: () => across(FOOT, "say less"),
    think: () => across(600, "think first, write later"), write: () => across(600, "write first, think later"),
    leave: () => [...line("leave", W / 2 - 42, 610, 250, "right"), ...line("room", W / 2 + 42, 610, 250)], room: () => [...line("leave", M, 610, 200), ...line("room", W - M, 610, 200, "right"), ...line("lunch", W / 2, 610, 200, "middle")],
    friday: () => across(FOOT, "Friday 24 April"), saturday: () => across(FOOT, "Saturday 24 April"),
    last: () => across(FOOT, "second draft"), stet: () => across(FOOT, "second draft"),
  },
  tall: {
    strike: 90, bulge: 340, bar: [M, 936, IN, 24], opening: [0, 560, W, 800],
    small: (list) => list.flatMap((text, i) => i === list.length - 1 ? line(text, W - M, 230, 50, "right", true) : line(text, M, 230 + 62 * i, 50, "left", true)),
    first: () => stack(780, "first", "draft"), second: () => stack(780, "second", "draft"),
    making: () => stack(380, "a day for", "making up", "your", "mind"), changing: () => stack(380, "a day for", "changing", "your", "mind"),
    long: () => stack(420, "how to say", "what you have", "to/2 say/2 in a way", "that says", "less"), short: () => stack(420, "say", "less"),
    think: () => stack(400, "think", "first,", "write", "later"), write: () => stack(400, "write", "first,", "think", "later"),
    leave: () => [...stack(610, "leave"), ...stack(990, "room")], room: () => [...line("leave", M, 520, fits("leave", IN) * .5), ...line("lunch", W / 2, 1010, 330, "middle"), ...line("room", W - M, 1560, fits("leave", IN) * .5, "right")],
    friday: () => stack(430, "Friday", "24", "April"), saturday: () => stack(430, "Saturday", "24", "April"),
    last: () => stack(780, "second", "draft"), stet: () => stack(780, "second", "draft"),
  },
  square: {
    strike: 45, bulge: 260, bar: [670, 470, 80, 80], opening: [290, 290, 500, 500],
    small: (list) => list.flatMap((text, i) => i === list.length - 1 ? line(text, M, H - M, 40, "left", true) : line(text, W - M, 100 + 50 * i, 40, "right", true)),
    first: () => stair(310, 370, 890, "first", "draft"), second: () => stair(310, 370, 890, "second", "draft"),
    making: () => stair(150, 300, 860, "a day for", "making up", "your mind"), changing: () => stair(150, 300, 860, "a day for", "changing", "your mind"),
    long: () => stair(104, 290, 880, "how to say", "what you have", "to/2 say/2 in", "a way that", "says less"), short: () => stair(440, 250, 880, "say", "less"),
    think: () => stair(210, 250, 900, "think", "first,", "write", "later"), write: () => stair(210, 250, 900, "write", "first,", "think", "later"),
    leave: () => stair(250, 390, 760, "leave", "room"), room: () => [...line("leave", M, 230, 200), ...line("lunch", W / 2, 590, 170, "middle"), ...line("room", W - M, 960, 200, "right")],
    friday: () => stair(230, 260, 890, "Friday", "24", "April"), saturday: () => stair(230, 260, 890, "Saturday", "24", "April"),
    last: () => stair(310, 370, 890, "second", "draft"), stet: () => stair(310, 370, 890, "second", "draft"),
  },
};
const SHEET = SHEETS[W > H * 1.2 ? "wide" : H > W * 1.2 ? "tall" : "square"];

// Set every still, small print and all, and make sure that no sheet has lost a word.
const STILLS = Object.fromEntries(Object.entries(SCRIPT).map(([name, script]) => {
  const big = SHEET[name](), want = [...words(script.big), ...words(script.inside)].sort().join(" "), got = big.map((w) => w.word).sort().join(" ");
  if (want !== got) console.error(`${name}: the sheet sets "${got}", the script says "${want}"`);
  // Small print is told apart by its line, except for the name, which is the title itself.
  const small = SHEET.small(script.small).map((w) => ({ ...w, word: words("second draft").includes(w.word) && !words(script.big).includes(w.word) ? w.word : `${w.word}|${script.small.findIndex((s) => words(s).includes(w.word))}` }));
  return [name, new Map([...big, ...small].map((w) => [w.word, w]))];
}));

// ---- How things move ----
const clamp = (x) => Math.min(1, Math.max(0, x)), mix = (a, b, p) => a + (b - a) * p;
const curve = (p) => p < .6 ? .5 * (p / .6) ** 3 : 1 - .5 * ((1 - p) / .4) ** 3;
let now = 0;
const lands = (beat, long = .8) => curve(clamp((now - beat) / long + 1));

// The bar through some words of a still: one piece for each line they stand on.
function through(still, list) {
  const bars = [];
  for (const word of words(list)) {
    const w = still.get(word), last = bars.at(-1), over = w.size * .035;
    if (last && last.foot === w.y) last.wide = w.x + w.wide + over - last.x;
    else bars.push({ foot: w.y, size: w.size, x: w.x - over + w.size * .02, wide: w.wide + over, y: w.y - w.size * .27, thick: Math.max(9, w.size * .095) });
  }
  return bars;
}
const rect = (x, y, w, h) => c.fillRect(x, y, w, h);
// Draw a row of bars as one stroke, from `a` to `b` of its length.
function pull(bars, a, b) {
  const total = bars.reduce((sum, bar) => sum + bar.wide, 0); let done = 0;
  for (const bar of bars) {
    const from = clamp((a * total - done) / bar.wide), to = clamp((b * total - done) / bar.wide); done += bar.wide;
    if (to > from) rect(bar.x + bar.wide * from, bar.y - bar.thick / 2, bar.wide * (to - from), bar.thick);
  }
}

const PAGE = (page, next) => () => {
  now = stage.time / BEAT + 1e-4;
  c.globalAlpha = 1; c.fillStyle = page.ground; rect(0, 0, W, H);
  const at = page.settings.findLastIndex(([beat]) => now >= beat - .8), [beat, name] = page.settings[Math.max(0, at)], before = page.settings[at - 1]?.[1];
  const still = STILLS[name], old = before && STILLS[before], script = SCRIPT[name], p = old ? lands(beat) : 1;

  // The room opens under the words, which turn to the colour of the paper on it.
  let hole, quiet;
  if (page.open) {
    const [bar, open, lunch] = page.open, up = lands(bar, .5), wide = lands(open), a = SHEET.bar, b = SHEET.opening;
    const [x, y, w, h] = a.map((v, i) => mix(v, b[i], wide)), full = next ? lands(next.from) : 0;
    c.fillStyle = page.pencil;
    hole = [mix(x + w / 2 * (1 - up), 0, full), mix(y + h / 2 * (1 - up), 0, full), mix(w * up, W, full), mix(h * up, H, full)];
    rect(...hole); quiet = now < lunch || full > .02 ? "lunch" : "";
  }

  // Words that leave, words that stay and move, words that are new.
  const written = (page.write ?? []).find(([, word]) => word === script.new && !old?.has(word));
  const born = (word, i) => page.set[0] + i * page.set[1];
  const colour = (word) => word === "lunch" ? page.ground : words(script.new).includes(word) && !still.get(word)?.small ? page.pencil : page.ink;
  const put = (w, text, fill) => {
    face(w.size, w.small); c.fillStyle = fill; c.fillText(text, w.x, w.y);
    if (hole && fill !== page.ground) { c.save(); c.beginPath(); c.rect(...hole); c.clip(); c.fillStyle = page.ground; c.fillText(text, w.x, w.y); c.restore(); }
  };
  const draw = (word, w, text = show(word).replace(/\|\d/, ""), fill = colour(word)) => stage.says(text, () => put(w, text, fill));
  const swap = page.swap && words(page.swap[1]), struck = (page.strike ?? []).flatMap(([, list]) => words(list));
  const order = words(script.big);

  for (const [word, w] of still) {
    if (word === quiet) continue;
    const from = old?.get(word) ?? (old && [...old.values()].find((o) => o.word === word));
    if (from) {
      let x = mix(from.x, w.x, p), y = mix(from.y, w.y, p); const size = mix(from.size, w.size, p);
      // Two words that change places go round each other.
      if (swap?.includes(word)) { const s = Math.sin(Math.PI * p) * SHEET.bulge, dx = w.x - from.x, dy = w.y - from.y, d = Math.hypot(dx, dy) || 1; x += dy / d * s; y -= dx / d * s; }
      const small = p < .5 ? from.small : w.small;
      draw(word, { x, y, size, small }, undefined, p < .5 && words(SCRIPT[before].new).includes(word) ? page.pencil : undefined);
    } else if (written?.[1] === word) {
      // The new word is written behind the caret.
      const text = show(word), long = .09, n = Math.min(text.length, Math.floor((now - beat) / long + 1));
      if (n > 0) draw(word, w, text.slice(0, n));
    } else if (w.small) { if (old ? p >= .5 : now >= page.set[0]) draw(word, w); }
    else {
      const i = order.indexOf(word), [t0, step] = name === "making" ? page.again : page.set;
      if (now >= t0 + i * step) draw(word, w);
    }
  }
  if (old) for (const [word, w] of old) if (!still.has(word)) {
    if (w.small) { if (p < .5) draw(word, w, undefined, page.ink); continue; }
    // Struck words go with their bar: what it has let go of is gone.
    const bars = through(old, page.strike.find(([, list]) => words(list).includes(word))[1]), gone = lands(beat - .3, .5);
    const total = bars.reduce((s, b) => s + b.wide, 0); let done = 0;
    for (const bar of bars) { if (bar.foot === w.y) break; done += bar.wide; }
    const own = bars.find((b) => b.foot === w.y), edge = own.x + gone * total - done;
    if (edge < w.x + w.wide) { c.save(); c.beginPath(); c.rect(Math.max(edge, w.x - w.size), 0, W * 2, H); c.clip(); draw(word, w, undefined, page.ink); c.restore(); }
  }

  // The bar strikes words out, and goes with them.
  c.fillStyle = page.pencil;
  for (const [when, list] of page.strike ?? []) {
    if (now < when - .6) continue;
    const own = [...page.settings].reverse().find(([b, n]) => b <= when && words(list).every((w) => STILLS[n].has(w)))[1];
    const change = page.settings.find(([b]) => b > when), bars = through(STILLS[own], list);
    if (page.stet) pull(bars, 0, lands(when, .6) * (1 - lands(page.stet[1], .5)));
    else if (now < change[0] + .2) pull(bars, lands(change[0] - .3, .5), lands(when, .6));
  }
  // It stands up and writes the new word.
  if (written && now >= beat - .35) {
    const [when, word] = written, w = STILLS[name].get(word), text = show(word), n = Math.floor((now - when) / .09 + 1), end = when + text.length * .09;
    const up = lands(beat - .05, .3), shut = 1 - lands(end + .75, .3), thick = Math.max(9, w.size * .06), x = w.x + (n > 0 ? ink(text.slice(0, n), w.size).wide : 0) + w.size * .03;
    const tall = w.size * .86 * up * shut; c.fillStyle = page.pencil;
    if (tall > 0) rect(x, w.y - w.size * .27 - tall / 2, thick, tall);
  }
  // Two arcs, one for each way round.
  if (swap && now >= page.swap[0] - 1 && p < 1) {
    const first = STILLS[page.settings[0][1]], [a, b] = swap.map((word) => { const w = first.get(word); return [w.x + w.wide / 2, w.y - w.size * .27]; });
    const drawn = lands(page.swap[0], 1), rub = lands(beat, .8), dx = (b[0] - a[0]) / 2, dy = (b[1] - a[1]) / 2, d = Math.hypot(dx, dy);
    c.strokeStyle = page.pencil; c.lineWidth = Math.max(10, first.get(swap[0]).size * .095); c.lineCap = "butt";
    for (const way of [1, -1]) { c.beginPath(); for (let k = 0; k <= 60; k++) { const q = Math.PI * mix(rub, drawn, k / 60), s = Math.sin(q) * SHEET.bulge * way, o = -Math.cos(q) * way; c.lineTo(a[0] + dx + dx * o + dy / d * s, a[1] + dy + dy * o - dx / d * s); } if (drawn > rub) c.stroke(); }
  }
  // Dots under a struck word: let it stand.
  if (page.stet && now >= page.stet[0]) {
    const w = still.get(page.stet[2]), n = 9, r = w.size * .04; c.fillStyle = page.pencil;
    for (let i = 0; i < n; i++) if (now >= page.stet[0] + i * .1) { c.beginPath(); c.arc(w.x + w.size * .08 + (w.wide - w.size * .12) * i / (n - 1), w.y + w.size * .15, r, 0, 7); c.fill(); }
  }

  // The whole page is struck out, and the bar is the ground of the next one.
  const last = page.clear ?? next?.from, colourOf = next?.ground ?? PAGES[0].ground;
  if (last && !page.open && now >= last - 1.2) {
    const long = Math.hypot(W, H) * 1.05, drawn = lands(last - .5, .7), wide = lands(last, .6), a = SHEET.strike * Math.PI / 180;
    c.save(); const w = still.get(order[0]);
    c.translate(W / 2, SHEET.strike ? H / 2 : mix(w.y - w.size * .27, H / 2, wide)); c.rotate(a); c.fillStyle = colourOf === page.ground ? page.pencil : colourOf;
    const thick = mix(26, long * 1.1, wide); if (page.clear) c.fillStyle = page.ground; rect(-long / 2, -thick / 2, long * drawn, thick); c.restore();
  }
};

const frame = (beat) => Math.round(beat * BEAT * stage.fps) / stage.fps;
PAGES.forEach((page, i) => stage.scene(page.settings.at(-1)[1], frame(page.from), PAGES[i + 1] ? frame(PAGES[i + 1].from) : Infinity, PAGE(page, PAGES[i + 1])));
