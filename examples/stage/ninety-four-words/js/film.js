// ---- Change first ----
const NAME = "Brusque", DOES = "An editor that cuts.", GROUND = "#00A562", INK = "#052012", GOES = "#FBFFF2";      // INK: words in the mail. GOES: words that have been cut and are on their way out
// The groups: when the first word is cut, how long until the next phrase is, and how they go (the manners stand below).
const GROUPS = {
  hedges:    { at: 1.9,  step: .06,  go: "shuffle" },
  greetings: { at: 3.9,  step: .05,  go: "bow", each: true },
  circle:    { at: 5.05,  step: 0,    go: "roll" },
  apology:   { at: 6.9,  step: 1.1,  go: "apologise" },
  busy:      { at: 7.45, step: .1,   go: "dart", each: true },
  jargon:    { at: 9.76,  step: .14,   go: "carry" },
  ahead:     { at: 9.8, step: 0,    go: "march" },
  rest:      { at: 13.52, step: .1,   go: "snip", each: true },
  rush:      { at: 13.47, step: 0,    go: "stroll" },
};
// The mail, phrase by phrase: [the words, the group they leave with, what they are in it]. The five without a group stay. "line" begins a new line.
const MAIL = [
  ["Hi Tom,", "greetings"], ["Hope this finds you well!", "greetings", "line"], ["I"], ["just", "hedges"], ["wanted to", "rest"], ["quickly", "hedges"], ["circle back", "circle"], ["in case you happened to", "rest"], ["miss"], ["my previous mail.", "rest"],
  ["Sorry to chase,", "apology"], ["I know things are", "busy"], ["probably", "hedges"], ["a bit", "hedges"], ["crazy right now.", "busy"], ["Everyone is", "rest"], ["working"], ["through", "rest"], ["the", "jargon", "man"], ["key deliverables", "jargon", "load"], ["and", "jargon", "man"],
  ["it might", "rest"], ["perhaps", "hedges"], ["be worth", "rest"], ["our", "jargon", "man"], ["touching base", "jargon", "load"], ["at some point,", "hedges"], ["maybe", "hedges"], ["over", "jargon", "man"], ["a", "rest"], ["quick", "hedges"], ["coffee", "rest"], ["to align", "rest"], ["with"], ["the wider team on", "rest"],
  ["any", "jargon", "man"], ["potential synergies", "jargon", "load"], ["etc.", "jargon", "man"], ["going forward.", "ahead", "end"], ["No worries if not,", "rest"], ["no rush", "rush"], ["at all,", "hedges"], ["whenever suits", "rest"], ["you."], ["Sorry again!", "apology"],
  ["Many thanks in advance and kind regards,", "greetings", "line"], ["Anna", "greetings"],
];
// The settings: when the rest closes up, and what has gone by then. Each is set as large as the page allows.
const SETTINGS = [
  { from: 0, gone: [], block: true },
  { from: 2.98, gone: ["hedges"] },
  { from: 5.98, gone: ["greetings", "circle"] },
  { from: 8.75, gone: ["apology", "busy"] },
  { from: 12.45, gone: ["jargon", "ahead"] },
];
const WALK = 15.75, PEEK = 18.65, LAST = [["I", "miss"], ["working"], ["with", "you."]];                               // when the five walk together, when somebody looks in once more, and the lines they stand in

// ---- Small helpers ----
const W = 1080, LEFT = 60, WIDE = W - 2 * LEFT, TOP = 152, HIGH = 892, LEAD = 1.17, g = document.getElementById("sheet").getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, frame = (t) => Math.round(t * 60) / 60;
const both = (p) => p * p * p * (p * (6 * p - 15) + 10), soft = (p) => p * p * (3 - 2 * p), into = (p) => p * p * p, out = (p) => 1 - (1 - p) ** 3, even = (p) => p;
const over = (q, from, to, how = both) => how(clamp((q - from) / (to - from))), hump = (q, from, to) => Math.sin(Math.PI * clamp((q - from) / (to - from))) ** 2;
// One face at every size, set closer the larger it gets, as a sign painter would.
const font = (px, bold) => { g.font = `${bold ? 700 : 400} ${px}px "Iowan Old Style"`; g.letterSpacing = `${-.032 * clamp((px - 52) / 150) * px}px`; };
const wide = (text, px) => { font(px); return g.measureText(text).width; }, hangs = (text, px) => { font(px); return g.measureText(text).actualBoundingBoxLeft; };

// ---- Words and phrases ----
const words = [], phrases = MAIL.map(([text, group = null, is = ""], n) => { const p = { n, text, group, is, words: [] }; for (const w of text.split(" ")) { const word = { text: w, i: words.length, group, is, p, first: !p.words.length, flips: [] }; words.push(word); p.words.push(word); } return p; });
const five = words.filter((w) => !w.group);
if (words.length !== 94) throw Error(`${words.length} words: it is called ninety-four`);
if (five.map((w) => w.text).join(" ") !== LAST.flat().join(" ")) throw Error("the five do not stand in the mail in this order");
const goes = (w, k) => w.group && SETTINGS.slice(0, k + 1).some((s) => s.gone.includes(w.group));

// One setting: the line breaks that cost least. As a block, every line is full, and its last comma or stop hangs outside; if not, the right
// edge is as even as can be. What must stay together does. It gives each word its line, its place and its width.
const tied = (w, had) => !w.first && ["load", "apology", "circle", "ahead", "rush"].some((x) => x === w.is || x === w.group) || w.is === "load" || (w.is === "man" && had?.is === "load");       // a load stands between its two men
const lay = (k, px) => {
  const list = words.filter((w) => !goes(w, k)), n = list.length, block = SETTINGS[k].block, space = wide(" ", px), size = list.map((w) => wide(w.text, px)), hang = list.map((w) => /[,.!]$/.test(w.text) ? wide(w.text.at(-1), px) : 0), fresh = (i) => i === n || (list[i].is === "line" && list[i].first), best = [0], from = [0], air = [0];
  for (let e = 1; e <= n; e++) { best[e] = Infinity; for (let b = e - 1, ink = 0; b >= 0; b--) { ink += size[b]; const gaps = e - b - 1, rest = WIDE - ink - gaps * space + (block ? hang[e - 1] : 0), each = block && !fresh(e) ? rest / Math.max(1, gaps) : 0;
    if (rest < (block ? -.12 * space * gaps : 0)) break; if (tied(list[b], list[b - 1])) continue;
    const c = best[b] + (fresh(e) ? 0 : block ? (each / space) ** 2 * 9 : (rest / px) ** 2) + (e - b === 1 && !fresh(e) ? 40 : 0) + (!block && list.slice(b, e - 1).some((w) => w.is === "end" && w === w.p.words.at(-1)) ? 400 : 0); if (c < best[e]) { best[e] = c; from[e] = b; air[e] = Math.min(0, rest / Math.max(1, gaps)) || each; } if (fresh(b)) break; } }
  if (best[n] === Infinity) return null;
  const cuts = [], at = new Map(); for (let e = n; e > 0; e = from[e]) cuts.unshift([from[e], e]);
  cuts.forEach(([b, e], l) => { let x = LEFT + hangs(list[b].text, px); for (let i = b; i < e; i++) { at.set(list[i], { l, x, w: size[i] }); x += size[i] + space + air[e]; } });
  return { px, at, lines: cuts.length, cost: best[n] };
};
const settings = SETTINGS.map((s, k) => { let fit = null; for (let px = 110; px > 44 && (!fit || px > fit.px * .93); px -= .5) { const a = lay(k, px); if (a && a.lines * LEAD * px <= HIGH && (!fit || a.cost < fit.cost * .8)) fit = a; } const lead = Math.min(HIGH / fit.lines, 1.24 * fit.px); return { ...s, ...fit, lead, top: TOP + .86 * fit.px }; });
const end = (() => { let px = 400; const size = () => Math.max(...LAST.map((l) => wide(l.join(" "), px))); while (size() > WIDE) px -= 1; const at = new Map(), space = wide(" ", px) * .86; let i = 0; LAST.forEach((line, l) => { let x = LEFT + hangs(line[0], px); for (const text of line) { const w = wide(text, px); at.set(five[i++], { l, x, w }); x += w + space; } }); return { at, px, lead: px * .98, top: 404 }; })();

// When each word is cut. An apology is also put back, and cut again.
const order = {}; for (const p of phrases) if (p.group) { const G = GROUPS[p.group], n = order[p.group] ??= { phrases: 0, words: 0, loads: 0 }; p.nth = G.go === "carry" ? Math.floor(n.phrases / 3) : n.phrases; n.phrases++;
  p.words.forEach((w, j) => { let at = G.at + p.nth * G.step + j * .035; if (G.go === "snip") at = G.at + 1.4 * (n.words / 31) ** .8; if (p.group === "greetings") at = G.at + n.words * .03; w.nth = n.words++; w.flips = [frame(at)]; if (p.group === "apology" && p.nth === 0) w.flips.push(frame(G.at + 1.24 + j * .035), frame(G.at + 1.85 + j * .035)); }); }
const inMail = (w, t) => w.flips.filter((f) => f <= t + 1e-6).length % 2 === 0;

// ---- How the rest closes up: along the line, and round the corner. ----
// A word that has to go up a line leaves the page on the left and comes back on the right, one line higher; or the other way round.
// The line is one long tape with a word's width more than the page to each turn, so a word is never seen twice.
const TAKES = .68;
// Neighbours with the same way to go start one after the other, the foremost first, like the wagons of a train.
settings.forEach((s, k) => { if (!k) return; const had = settings[k - 1], runs = []; s.lag = new Map();
  for (const w of words) if (s.at.has(w)) { const o = had.at.get(w), z = s.at.get(w), way = Math.sign((z.l - o.l) * W + z.x - o.x) || -1; if (runs.at(-1)?.way !== way) runs.push({ way, list: [] }); runs.at(-1).list.push(w); }
  for (const { way, list } of runs) (way < 0 ? list : list.reverse()).forEach((w, i) => s.lag.set(w, .28 * (1 - Math.exp(-i / 14)))); });
const place = (w, t) => {
  if (!w.group && t >= WALK) return walk(w, t);
  let k = settings.length - 1; while (k && (t < settings[k].from || !settings[k].at.has(w))) k--;
  const b = settings[k], z = b.at.get(w); if (!k) return { x: z.x, y: b.top + z.l * b.lead, px: b.px, l: z.l, w: z.w / b.px };
  const a = settings[k - 1], o = a.at.get(w), q = t - b.from - b.lag.get(w), p = both(clamp(q / TAKES)), all = over(t, b.from, b.from + TAKES + .1), P = W + mix(o.w, z.w, p), s = mix(o.l * P + o.x + (P - W), z.l * P + z.x + (P - W), p), l = Math.floor(s / P);
  const way = Math.sign((z.l - o.l) * W + z.x - o.x), u = (q - TAKES * .93) / .2, nudge = u > 0 && u < 1 ? -way * .07 * b.px * Math.sin(Math.PI * u) * (1 - u) : 0;      // it runs up against its neighbour and gives a little
  return { x: s - l * P - (P - W) - nudge, y: mix(a.top, b.top, all) + l * mix(a.lead, b.lead, all), px: mix(a.px, b.px, p), l, w: mix(o.w / a.px, z.w / b.px, p) };
};
// All that stay, at one moment. Nobody stands on anybody: who comes too near is pushed along.
const stand = (list, t) => { const at = new Map(), end = new Map(); for (const w of list) { const p = place(w, t); if (t < WALK) { const had = end.get(p.l), gap = .13 * p.px; if (had !== undefined && p.x < had + gap) p.x = had + gap; end.set(p.l, p.x + p.w * p.px); } at.set(w, p); } return at; };
// The five, once they are alone: straight across the empty page, on foot.
const GAIT = [[0, 1], [.12, 1.25], [.22, 1.65], [.5, 1.5], [1, 1.35]];                                // when each sets off and how long it takes; "working" slowly, as the strokes of large letters that sweep past would flicker
const walk = (w, t) => { const n = five.indexOf(w), b = settings.at(-1), o = b.at.get(w), z = end.at.get(w), [late, long] = GAIT[n], q = t - WALK - late, p = over(q, 0, long, soft), steps = 4, bob = q > 0 && q < long ? Math.abs(Math.sin(Math.PI * steps * q / long)) * .014 : 0, px = mix(b.px, end.px, p);
  return { x: mix(o.x, z.x, p), y: mix(b.top + o.l * b.lead, end.top + z.l * end.lead, p) - bob * px, px }; };

// ---- The manners ----
// Each gets q, the seconds since the phrase was cut, and a: where it stood (x, y, w, px, all in pixels), how far it is to either edge, its number.
// It gives x and y to be moved by, k for its size, turn, lean (how far the letters bend forward), or its own way of drawing; null when it has gone.
const foot = (q, long) => { const n = Math.max(0, q / long), i = Math.floor(n), f = n - i; return { n: i + soft(f), up: Math.sin(Math.PI * f), side: i % 2 ? 1 : -1 }; };
const MANNERS = {
  // Past the knees of a whole row: small, one line down, sideways, to the nearer end.
  shuffle(q, a) { const down = over(q, .1, .34), s = foot(q - .4, .105), dir = a.x + a.w / 2 < W / 2 ? -1 : 1, x = dir * a.px * (.4 * Math.min(2, s.n) + .95 * Math.max(0, s.n - 2)); return { x, y: a.px * (.5 * down - .05 * s.up), k: 1 - .34 * down, turn: q > .4 ? .035 * s.side * s.up : 0 }; },
  // Upright letters bend into italics, stay down, come up, and walk out backwards.
  bow(q, a) { const b = over(q, .08, .34) - over(q, .5, .74); return { lean: .62 * b - .12 * hump(q, .74, 1.2), low: 1 - .2 * b, x: -W * over(q, .74, 1.3, (p) => p * p) }; },
  // It is what it says: the line bends into a wheel, goes once round on the spot, and rolls off, back the way one reads.
  roll(q, a) { const c = over(q, .08, .42), r = a.w * 1.06 / Math.PI / 2, far = r + .72 * a.px, go = over(q, .55, 1.3, (p) => p * p), run = go * (a.x + a.w / 2 + far + 20), turn = -Math.PI * 2 * over(q, .2, .8) - run / far, y = a.y - over(q, .06, .4) * (far + .5 * a.px);
    return { draw() { letters(a.text, a.px, (m) => { const s = m - a.w / 2, h = c / r, v = s * h, px = h ? Math.sin(v) / h : s, py = h ? (1 - Math.cos(v)) / h - r * c : 0, co = Math.cos(turn * c), si = Math.sin(turn * c); return [a.x + a.w / 2 - run + px * co - py * si, y + px * si + py * co, v + turn * c]; }); } }; },
  // Out, back again after all, and out. Under the others, if there is somebody in the way.
  apologise(q, a) { const d = a.nth || a.x > W / 2 ? a.right + 20 : -(a.left + 20), away = a.nth ? over(q, .22, .85, soft) : over(q, .2, .66, soft) - over(q, .86, 1.24, soft) + over(q, 1.98, 2.44, (p) => p * p), s = foot(q, .09), duck = a.nth ? 0 : Math.min(1, Math.abs(away) * 12);
    return { x: d * away, y: a.px * (.46 * duck - .05 * s.up * (away > 0 && away < 1 ? 1 : 0)), k: 1 - .3 * duck, lean: .16 * hump(q, 1.3, 1.9) }; },
  dart(q, a) { const wait = .1 + .06 * (a.nth % 3), d = a.nth % 2 ? a.right + 20 : -(a.left + 20), shake = q < wait + .1 ? Math.sin(q * 90) * .05 * a.px : 0; return { x: shake + d * over(q, wait, wait + .34, (p) => p * p), lean: -Math.sign(d) * .3 * over(q, wait, wait + .2) * -1 }; },
  // Two short words take a long one by its ends. It is heavier than it looks, and they have to put it down once.
  carry(q, a) { const { load: L, first: A, last: Z } = a.team, em = a.px, s = foot(q, .17), up = over(q, .3, .56) - over(q, 1.12, 1.22, into) + over(q, 1.48, 1.72), strain = hump(q, .26, .7) + hump(q, 1.44, 1.84), dir = A.x < 100 ? -1 : 1, near = 1.5 * em, whole = dir < 0 ? Z.x + Z.w + 20 : W - A.x + 20, moves = (q > .6 && q < 1.12) || q > 1.72;
    const x = dir * (near * over(q, .58, 1.14, soft) + (whole - near) * over(q, 1.7, 2.5, (p) => p * p * (2 - p))), jolt = moves ? s.up : 0;
    if (a.is === "load") return { draw() { const sag = .13 * up + .09 * strain + .035 * jolt, give = q > 1.22 && q < 1.48 ? .07 * Math.exp(-(q - 1.22) * 13) * Math.cos((q - 1.22) * 42) : 0; letters(a.text, em, (m) => { const v = m / a.w * 2 - 1; return [a.x + m + x, a.y + em * (-.2 * up + sag * (1 - v * v) - give), -sag * 4 * v * em / a.w]; }); } };
    const mine = a === A ? 1 : -1, shut = over(q, .06, .3) * .15 * em * mine; return { x: x + shut, y: -em * (.07 * up + (moves ? .06 * (mine > 0 ? s.up : 1 - s.up) : 0)), lean: -mine * .3 * strain + (moves ? dir * .16 : 0), low: 1 - .08 * strain }; },
  march(q, a) { const s = foot(q - .2, .14); return { x: a.px * s.n * (.9 + s.n * .17), y: -a.px * .06 * s.up }; },
  snip(q) { return q < .05 ? {} : null; },                                                                          // no manner at all: cut
  stroll(q, a) { const s = foot(q - .25, .34); return { x: s.n * a.px * .92, y: -a.px * .06 * s.up, turn: .03 * s.side * s.up }; },
};

// A word is only cut once it stands still.
for (const w of words) for (const s of settings) if (w.flips.length && s.lag?.has(w) && w.flips[0] > s.from && w.flips[0] < s.from + s.lag.get(w) + TAKES * 1.05) throw Error(`"${w.text}" is cut at ${w.flips[0].toFixed(2)} s, and still on its way until ${(s.from + s.lag.get(w) + TAKES * 1.05).toFixed(2)}`);

// The actors: a phrase, or each word of it, on one line of the setting it is cut from.
const actors = []; for (const p of phrases) if (p.group) { const G = GROUPS[p.group], k = settings.findLastIndex((s) => s.from <= p.words[0].flips[0]), s = settings[k], parts = [];
  for (const w of p.words) { const o = s.at.get(w), had = parts.at(-1); if (had && had.l === o.l && !G.each) { had.words.push(w); had.w = o.x + o.w - had.x; } else parts.push({ words: [w], ...o }); }
  for (const a of parts) { a.text = a.words.map((w) => w.text).join(" "); Object.assign(a, { at: s.at, y: s.top + a.l * s.lead, px: s.px, lead: s.lead, left: a.x + a.w, right: W - a.x, nth: G.each ? a.words[0].nth : p.nth, is: p.is, go: G.go, from: a.words[0].flips[0], p }); actors.push(a); } }
for (const a of actors) if (a.go === "carry") { const [first, load, last] = actors.filter((b) => b.go === "carry" && b.p.nth === a.p.nth); a.team = { first, load, last }; }

// ---- Drawing ----
const letters = (text, px, at) => { font(px); [...text].forEach((c, i) => { if (c === " ") return; const w = g.measureText(c).width, m = g.measureText(text.slice(0, i + 1)).width - w / 2, [x, y, turn] = at(m); g.save(); g.translate(x, y); g.rotate(turn); g.fillText(c, -w / 2, 0); g.restore(); }); };
const put = (text, x, y, px, { turn = 0, lean = 0, low = 1, k = 1, w = 0 } = {}) => { font(px); if (!turn && !lean && low === 1 && k === 1) return void g.fillText(text, x, y); g.save(); g.translate(x + w / 2, y); g.rotate(turn); g.transform(k, 0, -Math.tan(-lean) * -1, k * low, 0, 0); g.fillText(text, -w / 2, 0); g.restore(); };

const count = (t) => words.reduce((n, w) => n + inMail(w, t), 0);
if (count(0) !== 94 || count(stage.duration) !== 5) throw Error(`from ${count(0)} to ${count(stage.duration)}`);

stage.draw((time) => {
  const t = time + 1e-6, still = frame(Math.floor(t * 60) / 60), n = count(still);                                     // the count changes on whole frames, also between the samples of the shutter
  g.fillStyle = GROUND; g.fillRect(0, 0, W, W); g.fillStyle = INK; g.textBaseline = "alphabetic";
  stage.says(`${NAME} ${DOES}`, () => { font(40, true); g.fillText(NAME, LEFT - 1, 86); const x = LEFT + g.measureText(NAME).width + 14; font(40); g.fillText(DOES, x, 86); });
  stage.says(`${n} words`, () => { const x = W - LEFT - wide(" words", 40); g.fillText(" words", x, 86); font(40, true); g.fillText(String(n), x - g.measureText(String(n)).width, 86); });
  // Those that stay, in ink. A row gets up a little to let somebody past.
  const here = words.filter((w) => inMail(w, still)), leaving = actors.filter((a) => a.words.some((w) => !inMail(w, still))).map((a) => ({ a, q: t - a.from })), passing = leaving.filter(({ a }) => a.go === "shuffle").map(({ a, q }) => ({ a, pose: MANNERS.shuffle(q, a) }));
  let drawn = 0;
  stage.says(here.map((w) => w.text).join(" "), () => { const all = stand(here, t); for (const w of here) { const p = all.get(w); let rise = 0; for (const { a, pose } of passing) if (Math.abs(p.y - a.y) < 4) { const d = (p.x + 40 - (a.x + pose.x + a.w / 2)) / (a.w * .4 + 50); rise = Math.max(rise, Math.exp(-d * d) * Math.min(1, pose.y / a.px * 2)); } put(w.text, p.x, p.y - rise * .1 * p.px, p.px); drawn++; } });
  if (drawn && drawn !== n) throw Error(`${drawn} words stand there, and it says ${n}`);
  // Those that go.
  g.fillStyle = GOES;
  for (const { a, q } of leaving) { const cut = a.words.filter((w) => !inMail(w, still)), text = a.text, pose = MANNERS[a.go](q, a); if (!pose) continue; const x = a.x + (pose.x || 0);
    if (pose.draw) { stage.says(text, () => pose.draw()); continue; } if (x > W || x + a.w < 0) continue;
    stage.says(text, () => { if (cut.length === a.words.length) return void put(text, x, a.y + (pose.y || 0), a.px, { ...pose, w: a.w }); for (const w of cut) put(w.text, a.at.get(w).x, a.y, a.px); }); }
  if (t > PEEK && t < PEEK + 1.2) { const q = t - PEEK, w = wide("Sorry", 84), x = W - w * .62 * (over(q, 0, .4, out) - over(q, .82, 1.12)); stage.says("Sorry", () => put("Sorry", x, end.top, 84)); }
});
