// ---- The night's editions. `head`: the lines across the page; `small`: one line over three columns;
// ---- `moon`: how much of it the picture shows, 0 to 1, whatever the words say. ----
const EDITIONS = [
  { time: "6 o\u2019clock", head: ["MOON", "GONE"], deck: "Sky Over Town Found Empty at Six", moon: 0, note: "The sky over Owlbridge at six, without the moon.",
    lead: "The moon did not rise over Owlbridge this evening. It was last seen on Tuesday, in good health and nearly full. Nobody heard it go. The town clerk looked in the river, where it is often seen at night, and it was not there either. Residents are asked to check their sheds." },
  { time: "8 o\u2019clock", head: ["MOON STOLEN,", "BAKER ASKED"], deck: "He Owns the Longest Ladder in Town", moon: .16, note: "The sky at eight. The arrow shows where the moon is not.",
    lead: "The moon has been stolen. This is now certain, as it is not there. Constable Pim has asked the baker, who works at night, is often white from head to foot, and owns a ladder of thirty-one rungs. He was seen on Tuesday carrying something large and round, which he says was a loaf." },
  { time: "10 o\u2019clock", head: ["BAKER DENIES MOON"], deck: "Ladder Is Too Short, Police Find", moon: .4, note: "The sky at ten. The bright patch is thought to be a lamp.",
    lead: "The baker does not have the moon. Constable Pim looked in the oven, the flour bin and the cat\u2019s basket. The ladder was then put up in the square and climbed. From the top rung the moon could not be reached, nor seen. The loaf was found, and has been eaten as evidence." },
  { time: "Midnight", small: "Moon May Only Be Late", moon: .7, note: "The sky at midnight. Our photographer asks us to look at it.",
    lead: "It is possible that the moon is late. The schoolmistress, Miss Ottoline Finch, says that it rises some fifty minutes later every night, and that she has told this newspaper so before. She also asked whether anyone had thought of the cloud." },
  { time: "Morning", head: ["TURNIPS UP A PENNY"], deck: "Growers Blame the Dark", moon: 1, note: "The moon, last night.",
    lead: "Turnips rose by a penny this morning, the largest rise since the last one. Growers say that the night was unusually dark, and that turnips do not like it. Buyers say that turnips cannot tell. The price of a turnip is now a penny more than it was, and may stay there." },
];
const SORRY = ["CORRECTION", "The moon, which we reported gone, stolen and late, was behind a cloud."];
const PAPER = "The Owlbridge Lamp", MOTTO = "LIGHT ON EVERYTHING";
const STORIES = [
  ["Umbrella Returned", "The umbrella left on the bench by the mill in March has been returned to the bench. Its owner is asked to sit there until it rains."],
  ["Bridge to Stay", "The council has voted to keep the bridge where it is. Mr. Tolliver voted against, as he lives on the other side and has seen it only from there."],
  ["Band to Learn Second Tune", "The Owlbridge Silver Band will learn a second tune this winter. The first will still be played, at weddings, at funerals and at the end of the second."],
  ["Goat in Library", "A goat spent most of Thursday in the public library. It took out two volumes of a history of the county. They are not expected back."],
  ["Clock Agrees With Itself", "The four faces of the church clock showed the same time on Monday, at about ten past two. A crowd had gathered by quarter past, or by twenty to."],
  ["Lost Glove", "One left glove, brown. The finder may keep it if he will say where the right one is."],
  ["Mayor Opens Door", "The mayor yesterday opened the new door of the town hall. It opens inwards. There was tea, and the old door was given to Mrs. Abel, who has a wall that needs one."],
  ["Hen Counts to Four", "Mr. Dunnock of Mill Lane has a hen that counts to four. On Sunday it was asked for five and laid an egg, and those present were divided on what this meant."],
  ["Ferry Late Again", "The ferry was late on Friday by eleven minutes, and on Saturday by the same eleven. The ferryman says that it is therefore on time, and that it is the timetable that is early."],
  ["Snow Expected", "Snow is expected by the children of the lower school."],
  ["Fog Found", "Fog was found on Wednesday in the lower meadow, where it had been left. It has been put with the other fog."],
  ["Shop to Close", "The shop that sells doorbells will close, as nobody comes. The owner says that he may simply not have heard them."],
  ["Whistle Missing", "The stationmaster\u2019s whistle is missing. The 4.10 is still waiting, and asks those who hear anything to pass it on."],
  ["Chess Club", "The chess club met on Monday. Mr. Tolliver has been thinking since a quarter past eight."],
  ["Tallest Sunflower", "The tallest sunflower in the county stands behind the chapel. It is taller than the baker\u2019s ladder, as is now known."],
  ["Lecture on Sleep", "Dr. Quill spoke for two hours on the subject of sleep. The hall was full at the beginning, and quite silent at the end."],
  ["A Stone Moves", "The large stone in Mill Lane has moved by a hand\u2019s breadth since the summer. The council has written to it."],
  ["New Bench", "A bench has been placed on the hill, facing the wrong way, so that people may look at the bench."],
  ["School Counts Stars", "The lower school has counted the stars and makes it four hundred and six. The upper school will check this on the next clear night."],
  ["Bees Out", "Bees have been seen out of season by Mr. Dunnock, and Mr. Dunnock has been seen out of season by the bees."],
  ["Letters", "Sir, I write to say that I have nothing to say, and that others might do the same. Yours, A. Reader."],
  ["Small Fire", "There was a small fire at the candle works. It is what they make there, and no one was called."],
  ["Post Office Queue", "The queue at the post office reached the bridge on Tuesday. Those at the front were found to be waiting for those at the back."],
  ["Owl Heard", "An owl was heard on Bridge Street at eleven. It asked the same question as last year. It has still not been answered."],
  ["Cheese Rolled", "The yearly cheese was rolled down Chapel Hill on Saturday and has not yet been caught. It was last seen going well in the direction of the county line."],
  ["Theatre", "The players will give the tragedy again on Friday. By request of the audience, it will have a different ending."],
  ["Piano Moved", "The piano of the Misses Finch was carried upstairs by six men. It has been played once and is to be carried down."],
  ["Names Wanted", "The new road has no name. Suggestions may be left in the box, which has been stolen, and for which a name is not needed."],
  ["Two Agree", "Mr. Tolliver and the mayor agreed on Thursday. It was about the time, and both watches were wrong."],
  ["Swan Returns", "The swan is back, and has asked for nothing."],
  ["Pie Judged", "First prize for a pie went to Mrs. Abel. Second prize went to the same pie, as no other had been brought."],
];
const ADS = [["WANTED", "A LONGER LADDER", "Apply to the baker, by day."], ["LAMPS", "FOR WHEN IT IS DARK", "Wick & Daughter, Bridge Street"], ["TURNIPS", "STILL ONLY TURNIPS", "Hobb\u2019s, at the market"]];

// ---- When, in seconds. 120 beats a minute at 24 frames a second: a beat is 12 frames. ----
const AT = { inked: 4, over: 5, press: 5.75, peel: 6.25, down: 8, fold: 10.25, folded: 12.75, set2: 13, drop2: 15, set3: 18, drop3: 19.5, set4: 22.5, drop4: 24, drop5: 27.5, open: 30, opened: 32, close: 36.5, off: 41, cloud: 45.5, end: 49 };

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, x) => a + (b - a) * x, TAU = Math.PI * 2;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, gentle = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (t, a, b, ease = soft) => ease((t - a) / (b - a));
const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) }).getContext("2d", { willReadFrequently: false });
let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---- A page, as a list of what is on it. One unit is about a third of a millimetre; the page is 1000 by 1400. ----
const W = 1000, H = 1400, FOLD = 700, EDGE = 32, COLS = 6, GUT = 14, COL = (W - 2 * EDGE - GUT * (COLS - 1)) / COLS, colX = (c) => EDGE + c * (COL + GUT);
const ruler = sheet(8, 8), HEAD = "900 100px Superclarendon", TOP = 172;
const wide = (font, s) => { ruler.font = font; return ruler.measureText(s).width; };
const CAP = (() => { ruler.font = HEAD; return ruler.measureText("H").actualBoundingBoxAscent / 100; })();
function plan(ed, n) {
  const p = { text: [], rules: [], pics: [], sorts: [] }, put = (s, font, x, y, more) => p.text.push({ s, font, x, y, ...more }), mid = (s, font, x, y) => put(s, font, x - wide(font, s) / 2, y);
  const rule = (x, y, w, h) => p.rules.push([x, y, w, h]);
  // The top of the page, the same all night but for the hour.
  mid(PAPER, '400 77px "Big Caslon"', W / 2, 96); rule(EDGE, 122, W - 2 * EDGE, 3); rule(EDGE, 127, W - 2 * EDGE, 1); rule(EDGE, 149, W - 2 * EDGE, 1);
  put(MOTTO, '700 13px "Times New Roman"', EDGE, 143); { const f = '700 13px "Times New Roman"', s = "ONE PENNY"; put(s, f, W - EDGE - wide(f, s), 143); } mid(`${ed.time.toUpperCase()} EDITION`, '700 13px "Times New Roman"', W / 2, 143);
  { const s = ed.time.split(" "), f = '900 25px Superclarendon', g = '700 14px "Times New Roman"'; for (const x of [EDGE + 48, W - EDGE - 48]) { rule(x - 48, 40, 96, 1.5); rule(x - 48, 104, 96, 1.5); rule(x - 48, 40, 1.5, 65); rule(x + 46.5, 40, 1.5, 65); mid(s[0], s[1] ? f : '900 17px Superclarendon', x, s[1] ? 72 : 70); mid(s[1] ?? "edition", s[1] ? '900 15px Superclarendon' : g, x, 93); } }
  // The headline: every line fills the width, letter by letter.
  let y = TOP; for (const line of ed.head ?? []) { const s = (W - 2 * EDGE) / wide(HEAD, line) * 100, cap = CAP * s; let x = EDGE; const font = HEAD.replace("100px", `${s}px`); y += cap;
    [...line].forEach((l, i) => { const w = wide(font, line.slice(0, i + 1)) - wide(font, line.slice(0, i)); if (l !== " ") p.sorts.push({ s: l, font, x, y, w, cap, line }); x += w; }); y += Math.max(12, cap * .13); }
  if (ed.deck) { y += 26; mid(ed.deck, '700 35px "Bodoni 72"', W / 2, y); y += 14; rule(W / 2 - 60, y, 120, 1.5); y += 14; }
  p.headEnd = y; const blocks = [];                                      // [column, columns, y, height]
  const pic = (c, k, y, h) => { const x = colX(c), w = COL * k + GUT * (k - 1); p.pics.push({ x, y, w, h, moon: ed.moon, n }); put(ed.note, 'italic 14px "Times New Roman"', x, y + h + 16); blocks.push([c, k, y - 4, h + 32]); };
  pic(3, 3, y + 6, 330);
  if (ed.small) { const x = colX(0), w = COL * 3 + GUT * 2, s = w / wide(HEAD, ed.small) * 100, font = HEAD.replace("100px", `${s}px`); let u = x; [...ed.small].forEach((l, i) => { const v = wide(font, ed.small.slice(0, i + 1)) - wide(font, ed.small.slice(0, i)); if (l !== " ") p.sorts.push({ s: l, font, x: u, y: y + 6 + CAP * s, w: v, cap: CAP * s, line: ed.small }); u += v; }); blocks.push([0, 3, y - 4, CAP * s + 26]); }
  const ad = ([a, b, c], col, y) => { const x = colX(col), w = COL * 2 + GUT, h = 168; rule(x, y, w, 3); rule(x, y + h - 3, w, 3); rule(x, y, 3, h); rule(x + w - 3, y, 3, h); const f = "900 100px Superclarendon", s = Math.min(58, (w - 40) / wide(f, a) * 100); mid(a, `900 ${s}px Superclarendon`, x + w / 2, y + 66); mid(b, '700 21px "Bodoni 72"', x + w / 2, y + 102); mid(c, 'italic 17px "Times New Roman"', x + w / 2, y + 138); blocks.push([col, 2, y - 10, h + 20]); };
  ad(ADS[n % 3], 0, 1196); ad(ADS[(n + 1) % 3], 2, Math.max(1010, y + 420)); if (n < 4) ad(ADS[(n + 2) % 3], 4, 1196);
  if (n === 4) { const x = colX(5), y = 1262; rule(x, y, COL, 1.5); mid(SORRY[0], '700 14px "Times New Roman"', x + COL / 2, y + 18); p.sorry = [x, y - 6, COL, 100]; blocks.push([5, 1, y - 80, 200]); rule(x, y - 72, COL, 1); mid("Weather", '700 17px "Bodoni 72"', x + COL / 2, y - 50); set("Cloud, then more of it. Later, less.", x, y - 32, 9); set(SORRY[1], x, y + 35, 99); }
  // Text runs down the columns, round everything else.
  function set(body, x, y, most, font = '13.4px "Times New Roman"') { const words = body.split(" "), lines = []; let line = []; for (const w of words) { if (wide(font, [...line, w].join(" ")) > COL) { lines.push(line); line = []; } line.push(w); } lines.push(line);
    const done = lines.slice(0, most); set.rest = lines.slice(most).flat().join(" "); done.forEach((l, i) => put(l.join(" "), font, x, y + i * 14.6, { fit: i < lines.length - 1 && l.length > 1 ? (COL - wide(font, l.join(" "))) / (l.length - 1) : 0 })); return done.length; }
  const spans = []; for (let c = 0; c < COLS; c++) { let at = y + 6; for (const [, , b, h] of blocks.filter(([k, m]) => c >= k && c < k + m).sort((a, b) => a[2] - b[2])) { if (b - at > 40) spans.push([c, at, b]); at = Math.max(at, b + h); } if (H - EDGE - at > 40) spans.push([c, at, H - EDGE]); }
  for (let c = 1; c < COLS; c++) { const own = spans.filter(([k]) => k === c || k === c - 1); if (own.length) for (const [, a, b] of spans.filter(([k]) => k === c)) { const left = spans.find(([k, a2, b2]) => k === c - 1 && a2 < b && b2 > a); if (left) rule(colX(c) - GUT / 2 - .5, Math.max(a, left[1]) + 2, 1, Math.min(b, left[2]) - Math.max(a, left[1]) - 8); } }
  const items = [[null, ed.lead], ...STORIES.map((_, i) => STORIES[(i + n * 7) % STORIES.length])];
  for (const [c, a, b] of spans) { let at = a + 11; while (at < b - 16 && items.length) { const [title, body] = items[0], f = '700 17px "Bodoni 72"'; let two = [];
      if (title) { two = title.split(" ").reduce((ls, w) => { const l = ls.at(-1); if (wide(f, `${l} ${w}`.trim()) > COL) ls.push(w); else ls[ls.length - 1] = `${l} ${w}`.trim(); return ls; }, [""]); if (at + two.length * 17 + 40 > b) break; at += 6; for (const l of two) { mid(l, f, colX(c) + COL / 2, at); at += 17; } at += 1; }
      at += set(body, colX(c), at, Math.floor((b - at) / 14.6)) * 14.6 + 7; if (set.rest) { items[0] = [null, set.rest]; break; } items.shift(); if (at < b - 60) rule(colX(c) + COL / 2 - 20, at - 9, 40, 1); at += 10; } }
  return p;
}
const PAGES = EDITIONS.map(plan);

// ---- The picture: roofs, a cloud, and behind it the moon. ----
function sky(moon, w, h, k) {
  const g = sheet(w * k, h * k); g.scale(k * w / 480, k * w / 480); const hh = h * 480 / w, X = 318, Y = 100;
  const back = g.createLinearGradient(0, 0, 0, hh); back.addColorStop(0, "#2c2c2c"); back.addColorStop(1, "#6e6e6e"); g.fillStyle = back; g.fillRect(0, 0, 480, hh);
  if (moon) { const glow = g.createRadialGradient(X, Y, 30, X, Y, 170); glow.addColorStop(0, `rgb(255 255 255 / ${.55 * moon})`); glow.addColorStop(1, "transparent"); g.fillStyle = glow; g.fillRect(0, 0, 480, hh); }
  g.fillStyle = "#fff"; g.globalAlpha = clamp(moon * 1.4); g.beginPath(); g.arc(X, Y, 50, 0, TAU); g.fill(); g.fillStyle = "#b5b5b5"; for (const [x, y, r] of [[-14, -16, 12], [12, -8, 9], [-6, 12, 14], [20, 18, 8], [-28, 6, 6], [4, -32, 6]]) { g.filter = "blur(4px)"; g.beginPath(); g.arc(X + x, Y + y, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // The cloud moves off to the right, edition by edition.
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; const go = 150 * moon ** 2.2; for (let i = 0; i < 46; i++) { const x = X - 95 + 200 * r() + go, y = Y - 30 + 72 * r() + go * .1, q = 22 + 24 * r(); g.filter = `blur(${7 + 5 * r()}px)`; const v = 74 + 40 * r() + 55 * moon * clamp(1 - Math.abs(x - X) / 90); g.fillStyle = `rgb(${v} ${v} ${v} / .8)`; g.beginPath(); g.ellipse(x, y, q * 1.4, q * .8, 0, 0, TAU); g.fill(); }
  for (let i = 0; i < 16; i++) { g.filter = "blur(9px)"; g.fillStyle = "rgb(120 120 120 / .28)"; g.beginPath(); g.ellipse(480 * r(), 40 + 150 * r(), 60, 8, 0, 0, TAU); g.fill(); } g.filter = "none";
  // Roofs, a tower, the bakery with its ladder.
  const base = hh; g.fillStyle = "#050505"; const roof = (x, w, y, up) => { g.beginPath(); g.moveTo(x - 6, base - y); g.lineTo(x + w / 2, base - y - up); g.lineTo(x + w + 6, base - y); g.lineTo(x + w, base - y); g.lineTo(x + w, base); g.lineTo(x, base); g.lineTo(x, base - y); g.fill(); };
  for (const a of [[-20, 90, 52, 34], [62, 74, 70, 30], [128, 40, 128, 62], [160, 96, 48, 36], [250, 70, 62, 26], [312, 104, 44, 40], [408, 90, 66, 34]]) roof(...a); for (const [x, y] of [[20, 78], [96, 98], [196, 82], [340, 74], [386, 70], [446, 96]]) g.fillRect(x, base - y - 12, 11, 30);
  g.fillStyle = "#e8e8e8"; g.beginPath(); g.arc(148, base - 112, 9, 0, TAU); g.fill(); for (const [x, y] of [[14, 30], [86, 44], [196, 24], [276, 38], [346, 22], [362, 22], [440, 42]]) g.fillRect(x, base - y, 9, 12);
  g.strokeStyle = "#0a0a0a"; g.lineWidth = 2; g.save(); g.translate(424, base - 84); g.rotate(.14); for (const x of [0, 11]) { g.beginPath(); g.moveTo(x, 40); g.lineTo(x, -62); g.stroke(); } for (let y = 30; y > -60; y -= 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(11, y); g.stroke(); } g.restore();
  return g.canvas;
}
// As dots, at 45 degrees.
function dots(g, { x, y, w, h, moon, n }, k) {
  const q = .5, small = sheet(w * q, h * q); small.drawImage(sky(moon, w, h, 2), 0, 0, w * q, h * q); const d = small.getImageData(0, 0, small.canvas.width, small.canvas.height).data, C = 4.3, a = Math.SQRT1_2;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = "#000"; g.beginPath();
  for (let i = -220; i < 220; i++) for (let j = -220; j < 220; j++) { const px = (i * a - j * a) * C + w / 2, py = (i * a + j * a) * C + h / 2; if (px < -4 || py < -4 || px > w + 4 || py > h + 4) continue; const at = (Math.min(small.canvas.height - 1, Math.max(0, py * q | 0)) * small.canvas.width + Math.min(small.canvas.width - 1, Math.max(0, px * q | 0))) * 4, dark = 1 - (d[at] / 255) ** .8; const r = C * Math.sqrt(dark) * .74; g.moveTo(x + px + r, y + py); g.arc(x + px, y + py, r, 0, TAU); }
  g.fill(); if (n === 1) { g.fillStyle = "#fff"; g.translate(x + w * .52, y + h * .56); g.rotate(-.7); g.fillRect(0, -4, 62, 8); g.beginPath(); g.moveTo(58, -15); g.lineTo(88, 0); g.lineTo(58, 15); g.fill(); } g.restore();
}

// ---- Printed: black on white, two dots to a unit. ----
const INK = 2, prints = PAGES.map((p) => { const g = sheet(W * INK, H * INK); g.scale(INK, INK); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#000"; print(g, p); p.pics.forEach((q) => dots(g, q)); return g.canvas; });
function print(g, p) { for (const [x, y, w, h] of p.rules) g.fillRect(x, y, w, h); for (const { s, font, x, y, fit } of p.text) { g.font = font; g.wordSpacing = `${fit ?? 0}px`; g.fillText(s, x, y); } g.wordSpacing = "0px"; for (const { s, font, x, y } of p.sorts) { g.font = font; g.fillText(s, x, y); } }
// The few lines that are read from very near, once more and larger.
const FINE = [colX(4), 1180, 326, 220], fine = sheet(FINE[2] * 7, FINE[3] * 7); fine.scale(7, 7); fine.translate(-FINE[0], -FINE[1]); fine.fillStyle = "#fff"; fine.fillRect(FINE[0], FINE[1], 999, 999); fine.fillStyle = "#000"; print(fine, PAGES[4]);

// ---- The same page in metal: backwards, and as heights. Red is the height, green what takes ink, blue the material. ----
const PAD = 60, FW = W + 2 * PAD, FH = H + 2 * PAD, HIGH = 62, LOW = .80, shoulder = (size) => 1 - clamp(size * .0042, .035, .2), tone = (h, ink = 0, stuff = 0) => `rgb(${h * 255} ${ink * 255} ${stuff * 255})`, WOOD = .5, COPPER = 1, STEEL = .25;
// Letters rise from the shoulder with sloping sides.
const cast = (g, s, x, y, bevel, low, fit = 0) => { g.wordSpacing = `${fit}px`; g.lineJoin = "round"; const N = bevel > 3 ? 14 : 5; for (let i = N; i > 0; i--) { g.strokeStyle = tone(mix(1, low, i / (N + .5))); g.lineWidth = bevel * i / N * 2; g.strokeText(s, x, y); } g.fillStyle = tone(1, 1); g.fillText(s, x, y); g.wordSpacing = "0px"; };
const FORME = 2, bodies = PAGES.map(() => null);
function forme(n) {
  if (bodies[n]) return bodies[n]; const g = sheet(FW * FORME, FH * FORME), p = PAGES[n]; g.scale(FORME, FORME);
  g.fillStyle = tone(.93, 0, STEEL); g.fillRect(0, 0, FW, FH); g.fillStyle = tone(.3, 0, STEEL); g.fillRect(PAD - 26, PAD - 26, FW - 2 * PAD + 52, FH - 2 * PAD + 52); for (const [x, y, w, h] of [[PAD - 24, PAD - 24, FW - 2 * PAD + 48, 22], [PAD - 24, FH - PAD + 2, FW - 2 * PAD + 48, 22], [PAD - 24, PAD, 22, FH - 2 * PAD], [FW - PAD + 2, PAD, 22, FH - 2 * PAD]]) { g.fillStyle = tone(.62, 0, WOOD); g.fillRect(x, y, w, h); }
  g.translate(PAD + W, PAD); g.scale(-1, 1); g.fillStyle = tone(.60, 0, WOOD); g.fillRect(0, 0, W, H); g.fillStyle = tone(.72); g.fillRect(0, 0, W, H);
  for (const { s, font, x, y, fit } of p.text) { g.font = font; const size = +font.match(/([\d.]+)px/)[1], w = wide(font, s) + (fit ?? 0) * (s.split(" ").length - 1); g.fillStyle = tone(shoulder(size) - .012 * rnd()); g.fillRect(x - 1, y - size * .86, fit ? COL + 2 : w + 2, size * 1.06); }
  for (const { s, font, x, y, fit } of p.text) { g.font = font; const size = +font.match(/([\d.]+)px/)[1]; cast(g, s, x, y, clamp(size * .05, .5, 3), shoulder(size), fit); }
  for (const [x, y, w, h] of p.rules) {  g.fillStyle = tone(1, 1); g.fillRect(x, y, w, h); }
  for (const q of p.pics) { g.fillStyle = tone(.80, 0, COPPER); g.fillRect(q.x - 3, q.y - 3, q.w + 6, q.h + 6); g.fillStyle = tone(.97, 0, COPPER); g.fillRect(q.x, q.y, q.w, q.h); const k = sheet(q.w * 2, q.h * 2); k.scale(2, 2); dots(k, { ...q, x: 0, y: 0 }); k.globalCompositeOperation = "source-in"; k.fillStyle = tone(1, 1, COPPER); k.fillRect(0, 0, q.w, q.h); g.drawImage(k.canvas, q.x, q.y, q.w, q.h); }
  return bodies[n] = g.canvas;
}
// The headline is kept apart, sharper, because its letters move. `where` gives each one's way from its place.
const TALL = 480, BIG = 3.2, stick = sheet(W * BIG, TALL * BIG); let wasStick = "";
function headline(n, where) {
  const list = PAGES[n].sorts.map((s, i) => ({ ...s, ...(where ? where(s, i) : {}) })), key = n + list.map((s) => `${(s.dx ?? 0).toFixed(1)},${(s.dy ?? 0).toFixed(1)}`).join(); if (key === wasStick) return false; wasStick = key;
  const g = stick; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(forme(n), PAD * FORME, (PAD + TOP - 10) * FORME, W * FORME, TALL * FORME, 0, 0, W * BIG, TALL * BIG); g.scale(BIG, BIG); g.translate(W, 0); g.scale(-1, 1); g.translate(0, -(TOP - 10));
  for (const { s, font, x, y, w, cap, dx = 0, dy = 0 } of list) { if (dx > W * 1.2) continue; const X = x + dx, Y = y + dy; g.fillStyle = tone(.5); g.fillRect(X - .6, Y - cap * 1.06 - .6, w + 1.2, cap * 1.12 + 1.2); const low = shoulder(cap * 1.4); g.fillStyle = tone(low); g.fillRect(X + .4, Y - cap * 1.06, w - .8, cap * 1.12); g.font = font; cast(g, s, X, Y, clamp(cap * .05, .7, 6), low); }
  return true;
}

// ---- What is seen. Right is x, towards us is y, up is z. The metal lies at x 0 to 1120, the paper left of it. ----
const raw = Object.assign(document.createElement("canvas"), { width: 1920, height: 1080 });
const look = stage.shader(raw, `
    uniform vec3 eye, right, up, ahead; uniform float wide, focus, lens, t, lamp, moon, press, bare, frontier, frontierHead, rough; uniform vec4 roller;
    uniform sampler2D metal, stick, p0, p1, p2, p3, p4, fine; uniform vec2 curve[33]; uniform float has; uniform vec4 place; uniform vec2 turned; uniform float alongY, which; uniform vec4 papers[5]; uniform float lean[5]; uniform vec4 hide; uniform vec2 hideX;
    const float HIGH = ${HIGH}., W = ${W}., H = ${H}.;
    uniform vec2 lampAt;
    #define LAMP vec3(lampAt, 1700.)
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.03 + 9.) * .27 + noise(p * 4.1 + 3.) * .15 + noise(p * 8.3) * .08; }
    float pixel;                                                          // how wide a pixel is at distance one
    const vec4 STICK = vec4(${PAD}., ${TOP - 10}., W, ${TALL}.);
    vec4 stuff(vec2 p, float lod) {                                       // the metal, at a place on the table
      vec2 s = (p - STICK.xy) / STICK.zw; if (all(greaterThan(s, vec2(0))) && all(lessThan(s, vec2(1)))) return textureLod(stick, s, lod + .68);
      vec2 q = (p + vec2(0, ${PAD}.)) / vec2(${FW}., ${FH}.); if (any(lessThan(q, vec2(0))) || any(greaterThan(q, vec2(1)))) return vec4(0); return textureLod(metal, q, lod); }
    float high(vec2 p, float lod) { return stuff(p, lod).r * HIGH; }
    float hitMetal(vec3 o, vec3 d, float lod, float jog) {
      vec3 lo = vec3(0, -${PAD}., 0), hi = vec3(${FW}., ${H + PAD}., HIGH + .01); vec3 a = (lo - o) / d, b = (hi - o) / d, m = min(a, b), M = max(a, b); float from = max(max(m.x, m.y), max(m.z, 0.)), to = min(min(M.x, M.y), M.z); if (from >= to) return -1.;
      const int N = 30; float step = (to - from) / float(N), s = from, was = from; vec3 p = o + d * (from + .01); if (p.z < high(p.xy, lod)) return from + .01;
      s = from + step * jog; for (int i = 0; i <= N; i++) { p = o + d * min(s, to); if (p.z < high(p.xy, lod)) { for (int k = 0; k < 6; k++) { float mid = (was + s) * .5; p = o + d * mid; if (p.z < high(p.xy, lod)) s = mid; else was = mid; } return s; } was = s; s += step; } return -1.; }
    // The bent sheet: a line of points in x and z (or y and z), as deep as the page is high (or wide).
    vec3 toSheet(vec3 p) { p -= place.xyz; return vec3(p.x * turned.x + p.y * turned.y, -p.x * turned.y + p.y * turned.x, p.z); }
    vec3 dirSheet(vec3 d) { return vec3(d.x * turned.x + d.y * turned.y, -d.x * turned.y + d.y * turned.x, d.z); }
    float hitSheet(vec3 o, vec3 d, out vec2 uv, out vec3 n) {
      if (has < .5) return -1.; o = toSheet(o); d = dirSheet(d); if (alongY > .5) { o = o.yxz; d = d.yxz; } float best = 1e9, len = (alongY > .5 ? H : W) / 32., deep = alongY > .5 ? W : H;
      for (int i = 0; i < 32; i++) { vec2 a = curve[i], b = curve[i + 1] - a; float det = d.x * b.y - d.z * b.x; if (abs(det) < 1e-7) continue; vec2 q = a - o.xz; float s = (q.x * b.y - q.y * b.x) / det, k = (q.x * d.z - q.y * d.x) / det; if (s < .01 || s > best || k < 0. || k > 1.) continue; float v = o.y + d.y * s; if (v < 0. || v > deep) continue; best = s; uv = vec2((float(i) + k) * len, v);
        vec2 e = curve[min(i + 2, 32)] - curve[i + 1], c = a - curve[max(i - 1, 0)]; vec2 g = normalize(k < .5 ? mix(c + b, b, k + .5) : mix(b, b + e, k - .5)); n = vec3(-g.y, 0, g.x); }
      if (best > 1e8) return -1.; if (alongY > .5) { n = n.yxz; uv = uv.yx; } n = vec3(n.x * turned.x - n.y * turned.y, n.x * turned.y + n.y * turned.x, n.z); return best; }
    vec2 spin(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c + p.y * s, -p.x * s + p.y * c); }
    // A folded paper: six units thick, its front page up.
    float hitPaper(int i, vec3 o, vec3 d, out vec2 uv, out vec3 n) { vec4 q = papers[i]; if (q.w < 0.) return -1.; o -= vec3(q.xyz); o.xy = spin(o.xy, lean[i]); vec3 e = d; e.xy = spin(e.xy, lean[i]); vec3 a = -o / e, b = (vec3(W, ${FOLD}., 6.) - o) / e, m = min(a, b), M = max(a, b); float s = max(m.x, max(m.y, m.z)), to = min(M.x, min(M.y, M.z)); if (s > to || s < .01) return -1.; vec3 p = o + e * s; uv = p.xy; n = s == m.z ? vec3(0, 0, 1) : s == m.x ? vec3(-sign(e.x), 0, 0) : vec3(0, -sign(e.y), 0);
      if (n.z > .5) { float r = smoothstep(${FOLD}. - 16., ${FOLD}., p.y); n = normalize(vec3(.05 * (noise(p.xy * .012 + float(i) * 7.) - .5) - smoothstep(20., 0., p.x) * .3, r * r * 1.2 + .06 * (noise(p.xy * .010 + 40. + float(i)) - .5), 1)); } else uv = vec2(-1., p.z); n.xy = spin(n.xy, -lean[i]); return s; }
    float hitRoller(vec3 o, vec3 d, out vec3 n) { if (roller.w <= 0.) return -1.; vec2 q = vec2(o.x - roller.x, o.z - roller.z), e = d.xz; float a = dot(e, e), b = dot(q, e), c = dot(q, q) - roller.w * roller.w, k = b * b - a * c; if (k < 0.) return -1.; float s = (-b - sqrt(k)) / a; float y = o.y + d.y * s; if (s < .01 || y < -30. || y > ${H + 30}.) return -1.; n = vec3((q + e * s) / roller.w, 0).xzy; return s; }
    float ink(float i, vec2 p, float lod) { vec2 q = p / vec2(W, H); if (i == hide.w && p.y > hide.x && p.y < hide.y && p.x > hideX.x && p.x < hideX.y) return 0.; if (i > 3.5) { vec2 f = (p - vec2(${FINE[0]}, ${FINE[1]})) / vec2(${FINE[2]}, ${FINE[3]}); if (all(greaterThan(f, vec2(0))) && all(lessThan(f, vec2(1)))) return 1. - textureLod(fine, f, lod + 1.8).r; return 1. - textureLod(p4, q, lod).r; }
      return 1. - (i < .5 ? textureLod(p0, q, lod).r : i < 1.5 ? textureLod(p1, q, lod).r : i < 2.5 ? textureLod(p2, q, lod).r : textureLod(p3, q, lod).r); }
    // Is anything between a point and a light?
    float free(vec3 p, vec3 to, float jog) { vec3 d = to - p; float far = length(d); d /= far; vec2 uv; vec3 n; float s;
      s = hitSheet(p, d, uv, n); if (s > 0. && s < far) return .10; for (int i = 0; i < 5; i++) { s = hitPaper(i, p, d, uv, n); if (s > 0. && s < far) return 0.; } s = hitRoller(p, d, n); if (s > 0. && s < far) return 0.;
      vec3 lo = vec3(0, -${PAD}., 0), hi = vec3(${FW}., ${H + PAD}., HIGH); vec3 a = (lo - p) / d, b = (hi - p) / d, m = min(a, b), M = max(a, b); float from = max(max(m.x, m.y), max(m.z, 0.)), to2 = min(min(M.x, M.y), M.z); if (from < to2) { float step = (to2 - from) / 16.; for (int i = 0; i < 16; i++) { vec3 q = p + d * (from + step * (float(i) + jog)); if (q.z + .4 < high(q.xy, 1.)) return 0.; } } return 1.; }
    // What bright metal sees when it looks round the room.
    vec3 room(vec3 p, vec3 d) { vec3 c = vec3(.020, .024, .028) * (.6 + .8 * max(d.z, 0.)) * mix(.35, 1., lamp); vec3 l = LAMP - p; float k = dot(normalize(l), d); c += lamp * vec3(1., .80, .52) * (smoothstep(.955, .985, k) * 5. + .35 * smoothstep(.55, 1., k));
      if (d.z > 0.) { vec2 q = d.xy / d.z; c += lamp * vec3(.55, .72, .80) * (.55 * smoothstep(.16, .05, abs(q.y + 1.15)) + .4 * smoothstep(.12, .03, abs(q.y + 2.1))) * smoothstep(2.6, 1.2, abs(q.x)); vec2 w = abs(q - vec2(1.7, -1.2)); c += moon * vec3(.5, .7, 1.) * 1.6 * smoothstep(.62, .5, w.x) * smoothstep(.7, .58, w.y); } return c; }
    float ggx(vec3 n, vec3 h, float r) { float a = r * r, c = max(dot(n, h), 0.), k = c * c * (a * a - 1.) + 1.; return a * a / (3.1416 * k * k); }
    vec3 trace(vec3 o, vec3 d, vec4 jig) {
      float best = 1e9, s; int id = 0; vec2 uv, u; vec3 n = vec3(0, 0, 1), m; float sheetSide = 0.; float index = 0.;
      s = -o.z / d.z; if (s > 0.) best = s; float lod = max(0., log2(best * pixel * 2.) - .6);
      s = hitMetal(o, d, lod, jig.x); if (s > 0. && s < best) { best = s; id = 1; }
      s = hitSheet(o, d, u, m); if (s > 0. && s < best) { best = s; id = 2; uv = u; n = m; }
      for (int i = 0; i < 5; i++) { s = hitPaper(i, o, d, u, m); if (s > 0. && s < best) { best = s; id = 3; uv = u; n = m; index = float(i); } }
      s = hitRoller(o, d, m); if (s > 0. && s < best) { best = s; id = 4; n = m; }
      vec3 p = o + d * best; lod = max(0., log2(best * pixel * 2.) - .6);
      vec3 diff = vec3(0), f0 = vec3(.04); float r = .5, cavity = 1.;
      if (id == 0) { float w = fbm(p.xy * .0022), k = fbm(p.xy * .03 + 3.), scratch = smoothstep(.80, .97, noise(spin(p.xy, .3) * vec2(.35, .0035))) + smoothstep(.84, .97, noise(spin(p.xy, -1.1) * vec2(.30, .004) + 40.)) + .7 * smoothstep(.86, .97, noise(spin(p.xy, 1.9) * vec2(.4, .005) + 80.)); diff = vec3(.030, .034, .036) * (.7 + .6 * w); f0 = vec3(.085, .092, .098) * (.75 + .3 * k + .2 * w + .5 * scratch); r = .50 + .14 * w - .10 * scratch; n = normalize(vec3((noise(p.xy * .021) - .5) * .035, (noise(p.xy * .021 + 7.) - .5) * .035, 1)); float stain = smoothstep(.60, .80, fbm(p.xy * .0035 + 21.)); diff *= 1. - .35 * stain; f0 *= 1. - .35 * stain;
        vec2 e = max(max(-p.xy - vec2(0, ${PAD}.), p.xy - vec2(${FW}., ${H + PAD}.)), 0.); cavity = mix(.35, 1., smoothstep(0., 60., length(e))); }
      if (id == 1) { vec4 c = stuff(p.xy, lod); float e = max(.35, best * pixel * .8), l2 = max(lod - .3, 0.); vec2 g = vec2(high(p.xy - vec2(e, 0), l2) - high(p.xy + vec2(e, 0), l2), high(p.xy - vec2(0, e), l2) - high(p.xy + vec2(0, e), l2)) / (2. * e); float wear = fbm(p.xy * .07), fineN = fbm(p.xy * vec2(.5, .09));
        n = normalize(vec3(g + (vec2(noise(p.xy * vec2(.45, .05)), noise(p.xy * vec2(.05, .45) + 31.)) - .5) * .045 + (vec2(noise(p.xy * .02 + 3.), noise(p.xy * .02 + 17.)) - .5) * .05, 1.)); bool head = p.y > STICK.y && p.y < STICK.y + STICK.w && p.x > STICK.x && p.x < STICK.x + STICK.z; float face = smoothstep(.45, .8, c.g), front = head ? frontierHead : frontier, wet = smoothstep(front - 8., front + 8., p.x) ; cavity = smoothstep(.25, .9, c.r) * .9 + .1;
        if (c.b > .75) { f0 = vec3(.86, .47, .30) * mix(.10, 1., lamp); r = .32; diff = vec3(.05, .02, .012) * mix(.4, 1., lamp); } else if (c.b > .37) { f0 = vec3(.04); r = .7; diff = vec3(.16, .095, .05) * (.7 + .6 * noise(p.yx * vec2(.4, .03))); } else if (c.b > .12) { f0 = vec3(.42, .43, .44); r = .34 + .12 * wear; diff = vec3(.03); } else { f0 = vec3(.50, .51, .53) * (.5 + .7 * wear); r = .42 + .1 * fineN; diff = vec3(.05); }
        if (c.b < .12 || c.b > .75) { vec3 shine = c.b > .75 ? vec3(.62, .33, .21) : vec3(.88, .88, .86) * (.75 + .3 * fineN) * (head ? 1. : .42); f0 = mix(f0, shine, face * (1. - wet)); r = mix(r, .31 + .06 * fineN, face); float grime = smoothstep(.35, .7, wear) * (1. - face); f0 *= 1. - .5 * grime; f0 = mix(f0, vec3(.045), face * wet); diff = mix(diff, vec3(.006), face * wet); r = mix(r, .22, face * wet); } }
      if (id == 2 || id == 3) { vec2 q = uv; float side = 1., i = index; if (id == 2) { i = which; side = dot(n, d) < 0. ? 1. : -1.; if (alongY < .5) { side = -side; q.x = W - uv.x; } if (dot(n, d) > 0.) n = -n; }
        float fibre = fbm(q * .35 + i * 17.), big = fbm(q * .012 + i * 5.); vec3 stock = vec3(.70, .655, .55) * (.90 + .10 * fibre + .12 * (big - .5)); stock *= 1. - .05 * smoothstep(.55, .9, noise(q * vec2(.5, .8) + 8.)); f0 = vec3(.03); r = .7;
        if (uv.x < 0.) { diff = stock * (.45 + .5 * step(.5, fract(uv.y * .66))); } else { float k = id == 2 && bare > .5 ? 0. : ink(i, q, lod); k = 1. - pow(1. - k, 1.7); float dry = smoothstep(.10, .42, noise(q * 1.3) * .35 + fbm(q * .45 + 9.) * .4); vec3 black = vec3(.022, .021, .022) * (1. + .8 * (1. - dry)); float show = side > 0. ? k * mix(.92, 1., dry) : .0; if (side < 0.) stock *= 1. - .10 * ink(i, q, lod + 2.5) * press; diff = mix(stock, black, show); r = mix(r, .55, show); f0 *= .3;
          if (id == 2 && side < 0. && press > 0.) { float e = 1.6; vec2 w = p.xy; n = normalize(n + press * .045 * vec3(high(w - vec2(e, 0), 2.2) - high(w + vec2(e, 0), 2.2), high(w - vec2(0, e), 2.2) - high(w + vec2(0, e), 2.2), 0)); }
          n = normalize(n + .05 * vec3(noise(q * .5) - .5, noise(q * .5 + 9.) - .5, 0)); if (id == 2 && alongY > .5) { float f = abs(uv.y - ${FOLD}.); diff *= 1. - .16 * smoothstep(5., 0., f); } } }
      if (id == 4) { diff = vec3(.008); f0 = vec3(.05); r = .20 + .1 * noise(vec2(p.y * .2, atan(n.x, n.z) * 9.)); }
      vec3 v = -d, sum = vec3(0), q = p + n * .6 + vec3(0, 0, .3); vec3 fres = f0 + (1. - f0) * pow(1. - max(dot(n, v), 0.), 5.) * (1. - r);
      if (lamp > 0.) { vec3 at = LAMP + vec3((jig.y - .5) * 260., (jig.z - .5) * 260., 0.), l = at - p; float far = length(l); l /= far; float open = free(q, at, jig.w), c = max(dot(n, l), 0.), pool = mix(.16, 1., smoothstep(.45, .93, dot(-l, normalize(vec3(.06, .42, -1.))))); vec3 light = vec3(1., .80, .56) * 4.3 * pool * pow(1750. / far, 2.) * lamp; vec3 h = normalize(l + v); sum += open * light * c * (diff * .318 * 1.0 + fres * min(ggx(n, h, max(r, .16)), 9.) * .10); }
      if (lamp > 0. && id == 2) { vec3 l = normalize(LAMP - p); float back = -dot(n, l); if (back > 0.) sum += free(p - n * .9 + vec3(0, 0, .3), LAMP, jig.w) * back * diff * .318 * vec3(1., .74, .46) * 4.3 * .42 * lamp; }
      if (moon > 0.) { vec3 l = normalize(vec3(.62, -.52, .60)); vec2 w = p.xy + l.xy / l.z * -p.z; w = p.xy - l.xy / l.z * p.z; vec2 c = spin(w - rough * vec2(1) - vec2(-900., 1120.), .20); vec2 pane = vec2(3500., 1900.); vec2 a = abs(c) - pane * .5; float edge = smoothstep(26., -26., max(a.x, a.y)); vec2 g = abs(fract(c / vec2(pane.x / 3., pane.y / 4.) + vec2(.5, 0.)) - .5) * vec2(pane.x / 3., pane.y / 4.); edge *= smoothstep(12., 40., min(pane.x / 6. - g.x, pane.y / 8. - g.y) ); float open = edge > 0. ? free(q, q + (l + (jig.yzw - .5) * .03) * 3000., jig.x) : 0.; vec3 light = vec3(.42, .60, 1.) * 4.2 * moon * edge * open; vec3 h = normalize(l + v); sum += light * max(dot(n, l), 0.) * (diff * .318 + fres * min(ggx(n, h, max(r, .2)), 6.) * .10); sum += diff * vec3(.020, .030, .055) * moon; }
      sum += diff * vec3(.085, .10, .115) * (.35 + .65 * n.z) * cavity * mix(.12, 1., lamp); vec3 m2 = reflect(d, n); m2 = normalize(m2 + (vec3(hash(p.xy + jig.xy), hash(p.yx + jig.zw), hash(p.xy * 3. + jig.yz)) - .5) * r * r * 1.4); if (m2.z < 0.) m2.z = -m2.z; sum += fres * room(p, m2) * cavity * (id == 2 || id == 3 ? .3 : 1.);
      return sum; }
    void main() {
      vec2 px = at * vec2(1920., 1080.); pixel = 1. / (wide * 960.); vec3 sum = vec3(0); const int N = 5; float s0 = hash(px + fract(t * 13.37) * 57.), s1 = hash(px.yx + fract(t * 7.77) * 91.);
      for (int i = 0; i < N; i++) { float k = float(i); vec2 j = vec2(fract(s0 + k * .7549), fract(s1 + k * .5698)); vec2 q = (px + j - .5 - vec2(960., 540.)) / 960. / wide; vec3 d = ahead + right * q.x - up * q.y; float a = 6.2832 * fract(s1 + k * .618), r = sqrt((k + s0) / float(N)) * lens; vec3 from = right * cos(a) * r + up * sin(a) * r; d = normalize(d * focus - from); 
        sum += min(trace(eye + from, d, vec4(fract(s0 * 3.1 + k * .6180), fract(s1 * 5.3 + k * .7549), fract(s0 * 7.7 + k * .5698), fract(s1 * 11. + k * .3247))), vec3(6.)); }
      vec3 c = sum / float(N); colour = vec4(pow(c / (1. + c) , vec3(1. / 2.2)), 1); }`);
// The camera's film: glow round the lights, tone, grain, darker corners.
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D raw; uniform float t, cool; float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 lin(vec3 c) { c = pow(c, vec3(2.2)); return c / max(1. - c, .02); }
    float grain(vec2 p) { p += floor(t * 24. + .01) * vec2(37., 91.); return (hash(p) + hash(p + .5 + 7.) + hash(floor(p * .5)) * 1.2) / 3.2 - .5; }
    void main() { vec2 px = at * vec2(1920., 1080.); vec3 c = lin(texture(raw, at).rgb); vec3 g = vec3(0); for (int i = 3; i < 7; i++) g += lin(textureLod(raw, at, float(i)).rgb) * .25; c = mix(c, g, .07) + max(g - .5, 0.) * vec3(.16, .07, .03);
      vec2 v = (at - .5) * vec2(1.25, 1.); c *= 1. - .55 * smoothstep(.25, .9, length(v)); c *= 1.7; c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); float y = dot(c, vec3(.3, .6, .1)); c = mix(vec3(y), c, .92); c = c * .965 + vec3(.012, .013, .015); c += grain(px) * (.030 + .045 * y * (1. - y) * 4.) ; colour = vec4(c, 1); }`);

// ---- The sheet, bent: points along it, from the angle it has at each. ----
const bend = (angle, from = [0, 0], long = W, floor = null) => { const step = long / 32, pts = [from]; for (let i = 0; i < 32; i++) { const a = angle((i + .5) / 32), [x, z] = pts.at(-1); pts.push([x + Math.cos(a) * step, z + Math.sin(a) * step]); } if (floor !== null) { const low = Math.min(...pts.map((p) => p[1])); for (const p of pts) p[1] += floor - low; } return pts; };
// Turning over: `p` 0 lies on the metal, 1 on the table at the left. The free edge goes ahead.
const leaf = (p, ahead) => { const lag = .55, th = (s) => Math.PI * (ahead > 0 ? soft(p * (1 + lag) - lag * (1 - s)) : 1 - soft((1 - p) * (1 + lag) - lag * (1 - s))), a = th(0), pts = bend(th, [PAD * Math.cos(a), PAD * Math.sin(a)]); for (const q of pts) q[1] += mix(3, HIGH + 1.5, soft((q[0] + 40) / 100)); return pts; };
// Folding: the middle is picked up, the lower half swings under.
const fold = (q) => { const { a, b } = stage.keys(q, [[0, { a: 0, b: 0 }], [.3, { a: 48, b: -40 }, "ease-in"], [.55, { a: 72, b: -100 }, "linear"], [.8, { a: 40, b: -136 }, "linear"], [1, { a: 0, b: -180 }, "ease-out"]]), r = Math.PI / 180, w = mix(.05, .016, q); return bend((s) => mix(a, b, clamp((s - .5 + w) / (2 * w))) * r, [0, 0], H, 2); };

// ---- Where the papers come to lie: each lower than the last, so that every headline still shows. ----
const PILE = [[-1060, 0, 0], [-2110, 80, -.035], [-1570, 680, .028], [-2600, 770, .03], [-1085, 1150, -.022]];
const on = (n, x, y) => { const [X, Y, a] = PILE[n]; return { x: X + x * Math.cos(a) - y * Math.sin(a), y: Y + x * Math.sin(a) + y * Math.cos(a) }; };   // a place on one of them
const LAND = [AT.folded, AT.drop2, AT.drop3, AT.drop4, AT.drop5];
const lying = (t) => PILE.map(([x, y, a], n) => { const here = n === 0 ? t >= AT.folded : t >= LAND[n] - .3 && !(n === 4 && t >= AT.open); if (!here) return [0, 0, 0, -1, 0]; const f = n ? clamp((LAND[n] - t) / .3) : 0, z = 2 + n * 6 + 900 * f * f + 520 * f; return [x + 90 * f, y - 160 * f, z, n, a + .16 * f]; });

// ---- The camera. `at` is what it looks at, `turn` and `rise` are degrees, `far` the distance. ----
const over = (n, x, y, far, more) => ({ ...on(n, x, y), z: 0, turn: 0, rise: 71, far, lens: 5, ...more }), [SX, SY, SW, SH] = PAGES[4].sorry;
const VIEW = [
  [0, { x: 640, y: 390, z: 60, turn: -14, rise: 34, far: 1050, lens: 13 }], [AT.inked - .002, { x: 600, y: 410, z: 60, turn: -7, rise: 40, far: 1000, lens: 13 }, "linear"],
  [AT.inked - .001, { x: 30, y: 690, z: 0, turn: 0, rise: 66, far: 2750, lens: 5 }], [AT.peel, { x: 30, y: 680, z: 0, turn: 0, rise: 68, far: 2700, lens: 5 }, "linear"], [AT.down + .3, { x: -470, y: 580, z: 0, turn: 0, rise: 70, far: 2150, lens: 5 }, "ease-in-out"], [AT.fold - .3, { x: -520, y: 530, z: 0, turn: 0, rise: 72, far: 2050, lens: 5 }, "linear"], [AT.set2 - .002, { x: -545, y: 420, z: 0, turn: 0, rise: 64, far: 2000, lens: 6 }, "ease-in-out"],
  [AT.set2 - .001, { x: 580, y: 280, z: 60, turn: 14, rise: 38, far: 960, lens: 11 }], [AT.drop2 - .502, { x: 560, y: 290, z: 60, turn: 8, rise: 42, far: 930, lens: 11 }, "linear"],
  [AT.drop2 - .501, over(1, 530, 330, 1700)], [AT.set3 - .002, over(1, 520, 320, 1580), "linear"],
  [AT.set3 - .001, { x: 600, y: 300, z: 60, turn: -16, rise: 38, far: 900, lens: 11 }], [AT.drop3 - .502, { x: 570, y: 310, z: 60, turn: -10, rise: 42, far: 870, lens: 11 }, "linear"],
  [AT.drop3 - .501, over(2, 510, 330, 1700)], [AT.set4 - .002, over(2, 520, 320, 1580), "linear"],
  [AT.set4 - .001, { x: 830, y: 215, z: 60, turn: 12, rise: 42, far: 580, lens: 8 }], [AT.drop4 - .502, { x: 815, y: 215, z: 60, turn: 7, rise: 46, far: 560, lens: 8 }, "linear"],
  [AT.drop4 - .501, over(3, 520, 330, 1700)], [AT.drop5 - .502, over(3, 420, 290, 1350), "linear"],
  [AT.drop5 - .501, over(4, 500, 340, 1750)], [AT.open, over(4, 520, 330, 1620), "linear"], [AT.opened, over(4, 520, 760, 2050), "ease-in-out"], [AT.opened + 1.9, over(4, SX + SW / 2 - 60, SY - 190, 1250, { rise: 74, lens: 3 }), "ease-in-out"], [AT.close, over(4, SX + SW / 2 - 10, SY + 14, 300, { rise: 78, lens: 1.6 }), "ease-in-out"], [AT.off, over(4, SX + SW / 2 - 8, SY + 14 + 1, 282, { rise: 79, lens: 1.6 }), "linear"],
  [AT.off + 1.8, over(4, SX + SW / 2 - 8, SY + 14 + 1, 276, { rise: 79, lens: 1.6 }), "linear"], [AT.cloud + .4, { x: -735, y: 1080, z: 0, turn: 0, rise: 76, far: 3900, lens: 5 }, "ease-in-out"], [AT.end + 2, { x: -735, y: 1080, z: 0, turn: 0, rise: 76, far: 3860, lens: 5 }, "linear"],
];
const WIDE = 1.75;

// ---- What lies in the metal: which page, and its headline's letters on their way. ----
// `from` is when the first letter comes, one every `gap` seconds; they come along the line, the last stretch hard.
const SETTING = [{ n: 0, from: -.6, gap: .5 }, { n: 1, from: AT.set2 - .4, gap: .083 }, { n: 2, from: AT.set3 - .75, gap: .083 }, { n: 3, from: AT.set4 - .4, gap: .0625 }, { n: 4, from: AT.off - 3, gap: 0 }];
const arrives = (k, i) => SETTING[k].from + SETTING[k].gap * i + .3;
const setting = (t) => SETTING.findLast((s) => t >= (s.n ? [0, AT.set2, AT.set3, AT.set4, AT.drop5][s.n] : -9));

const READ = EDITIONS.map((ed, n) => { const all = PAGES[n].sorts; return { n, words: (ed.head ?? [ed.small]).join(" "), x: [EDGE - 6, Math.max(...all.map((s) => s.x + s.w)) + 6], y0: Math.min(...all.map((s) => s.y - s.cap)) - 4, y1: Math.max(...all.map((s) => s.y)) + 4, from: [AT.down, ...LAND.slice(1)][n], to: [AT.fold, AT.set3, AT.set4, AT.drop5 - .5, AT.open][n] }; });
READ.push({ n: 4, words: SORRY.join(" "), x: [PAGES[4].sorry[0] - 3, W], y0: PAGES[4].sorry[1] + 8, y1: PAGES[4].sorry[1] + 94, from: AT.close + .75, to: AT.off });
let wasMetal = -1, first = true;
stage.draw((t) => {
  const s = setting(t), n = s.n, fresh = {}, frame = Math.floor(t * 24 + .001) / 24;
  if (first) { prints.forEach((c, i) => { fresh[`p${i}`] = c; }); fresh.fine = fine.canvas; first = false; }
  if (n !== wasMetal) { fresh.metal = forme(n); wasMetal = n; wasStick = ""; }
  if (headline(n, (_, i) => { const left = arrives(n, i) - t; return left <= 0 ? {} : { dx: left > .3 ? 9e3 : 1100 * (left / .3) ** 1.6 }; })) fresh.stick = stick.canvas;
  // The view.
  const c = stage.keys(t, VIEW), a = c.turn * TAU / 360, e = c.rise * TAU / 360, off = [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
  const hits = [AT.press, ...LAND.slice(1)], shake = hits.reduce((sum, h) => sum + (t >= h && t < h + .3 ? Math.exp(-(t - h) * 16) * Math.cos((t - h) * 90) : 0), 0) * 5;
  // The sheet that bends: over the metal and back, folded, and at the end opened.
  let has = 0, curve = Array(33).fill([0, 0]), place = [0, 0, 0, 0], turned = [1, 0], alongY = 0, which = 0;
  if (t >= AT.inked && t < AT.fold) { has = 1; curve = t < AT.peel ? leaf(1 - part(t, AT.over, AT.press, (x) => clamp(x) ** 1.15), -1) : leaf(part(t, AT.peel, AT.down, (x) => clamp(x)), 1); }
  else if (t >= AT.fold && t < AT.folded) { has = 1; alongY = 1; place = [PILE[0][0], 0, 0, 0]; curve = fold(part(t, AT.fold, AT.folded, gentle)); }
  else if (t >= AT.open) { has = 1; alongY = 1; which = 4; place = [PILE[4][0], PILE[4][1], 4 * 6 + 2, 0]; turned = [Math.cos(PILE[4][2]), Math.sin(PILE[4][2])]; curve = fold(1 - part(t, AT.open, AT.opened, gentle)); }
  // On the way down to the small type the focus comes after the camera, as a hand does it. It also keeps lines of type that race past from flickering.
  const hunting = part(t, AT.close - 2.7, AT.close - 2.1) * part(t, AT.close + .5, AT.close - .1);
  const all = lying(t), roll = part(t, AT.inked - .15, AT.over - .05, (x) => clamp(x)), rolls = roll > 0 && roll < 1;
  const front = t < AT.over ? 1300 - 1700 * roll : -400;
  // What `check` measures: the headline that is being read, which it takes away to see what it changes.
  const read = READ.findLast((q) => t >= q.from && t < q.to); let hide = [0, 0, 0, -9]; const hideX = read?.x ?? [0, 0]; if (read) { hide = [read.y0, read.y1, 0, read.n]; stage.says(read.words, () => { hide = [0, 0, 0, -9]; }); }
  look({ ...fresh, eye: [c.x + off[0] * c.far, c.y + off[1] * c.far + shake, c.z + off[2] * c.far], right: [Math.cos(a), -Math.sin(a), 0], up: [-Math.sin(a) * Math.sin(e), -Math.cos(a) * Math.sin(e), Math.cos(e)], ahead: off.map((v) => -v), wide: WIDE, focus: hunting ? stage.keys(t - .42 * hunting, VIEW).far : c.far, lens: c.lens + 7 * hunting, t, lamp: t < AT.off ? 1 : .0 + Math.exp(-(t - AT.off) * 22), moon: .16 * part(t, AT.off + .3, AT.off + 1.8) + .84 * part(t, AT.cloud, AT.cloud + 1.8), lampAt: stage.keys(t, [[AT.drop3, [-620, -260]], [AT.drop4 - .55, [-1100, 100]], [AT.drop4 - .5, [-1100, 100]], [AT.drop5 - .55, [-1100, 100]], [AT.drop5 - .5, [-560, 620]], [AT.opened, [-560, 620]], [AT.opened + 2.6, [-300, 1300]]]), rough: 0,
    press: t >= AT.press && t < AT.fold ? 1 : 0, bare: t < AT.press ? 1 : 0, frontier: n ? -400 : front, frontierHead: n ? 9e3 : front, roller: [front, 0, HIGH + 74, rolls ? 74 : -1], curve, has, place, turned, alongY, which, papers: all.map((p) => p.slice(0, 4)), lean: all.map((p) => p[4]), hide, hideX });
  film({ raw, t, cool: 0 });
});
