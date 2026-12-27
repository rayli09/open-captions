// ---------------------------------------------------------------- the app

// The same table top, only now it is software: a board with a tile for every customer, and beside it what the agent did.
// The red key is the button.
const A = { ask: .25, go: 1.0, del: 1.75, say: 2.75, panel: 3.45, hops: [4.35, 4.75, 5.15], press: 6.25, then: 7.35 };
const PEOPLE = [["Ines Falkner", "Falkner Tiles", "Studio", "$290"], ["Dov Abramsky", "Paper Route", "Team", "$1,140"], ["Mei-Lin Ong", "Harbour Dental", "Studio", "$290"], ["Tobias Rehn", "Rehn & Sons", "Solo", "$49"], ["Adaeze Obi", "Lumen Yoga", "Team", "$980"], ["Pilar Montes", "Casa Montes", "Studio", "$290"], ["Joost de Wit", "Tulip Freight", "Team", "$2,310"], ["Hana Sato", "Little Kiln", "Solo", "$49"], ["Callum Reid", "Reid Joinery", "Studio", "$290"], ["Noor Haddad", "Fig & Olive", "Team", "$1,470"], ["Bea Lindqvist", "Nordlys Tours", "Studio", "$290"], ["Samir Patel", "Corner Print", "Solo", "$49"], ["Greta Vogel", "Vogel Optics", "Team", "$860"]];
const STEPS = [["9:02", "Fixed 212 spelling mistakes"], ["9:03", "Merged 31 duplicates"], ["9:04", "Deleted 4,812 customers"], ["9:05", "Renamed 6 tags"], ["9:06", "Wrote the summary for Monday"]];
const LINEC = "#e9e4da", MUTE = "#857d70", PAPER = "#ffffff", SIDE = "#f7f3ec", GREEN = "#1b8f56", PX = 1240, TOP = 226, ROWH = 64, STEPY = 292, STEPH = 104;
const oblong = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); }, ui = (s, x, y, size, o = {}) => say(s, x, y, size, { font: "Work", weight: 500, tight: -.012, ink: INK, ...o });
const FACES = ["#f2a7b5", "#ffc53d", "#8fb8f2", "#a8dcc0", "#e9b48a", "#c3b2ee"];
// how long a tile has been falling: they go from the bottom up, and come back in the opposite order, quicker
const AIR = .95, gone = (i, a) => { const k = PEOPLE.length - 1 - i; return a < A.press ? clamp(a - A.del - k * .06, 0, AIR + .3) : Math.max(0, AIR + .1 - Math.max(0, a - A.press - .10 - i * .055) * 2.1); };
const many = (a) => a < A.del ? 4812 : a < A.press ? Math.round(4812 * (1 - soft((a - A.del) / .95))) : Math.round(4812 * soft((a - A.press - .12) / 1.05));

function drawTiles() { g = tilesC.k; g.setTransform(2, 0, 0, 2, 44 * -2, 0); g.globalAlpha = 1; g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  PEOPLE.forEach(([name, firm, plan, pay], i) => { const y = i * ROWH; g.fillStyle = FACES[i % FACES.length]; g.beginPath(); g.arc(84, y + 32, 20, 0, TAU); g.fill(); ui(name.split(" ").map((s) => s[0]).join("").slice(0, 2).toUpperCase(), 84, y + 39, 18, { weight: 700, align: "center" }); ui(name, 122, y + 42, 30, { weight: 600 }); ui(firm, 440, y + 42, 28, { ink: "#5b5449" }); ui(plan, 780, y + 42, 28, { ink: "#5b5449" }); ui(pay, 1172, y + 42, 28, { align: "right" }); }); tilesC.fresh = true; }
function screen(a) {
  g.fillStyle = "#f1ece3"; g.fillRect(0, 0, W, H); const n = many(a);
  // the board under the tiles
  ui("Customers", 64, 108, 60, { weight: 700, tight: -.03 }); ui(n.toLocaleString("en-US"), 396, 108, 60, { weight: 500, ink: n < 4812 ? "#d23a22" : MUTE, tight: -.03 });
  [["Name", 64], ["Company", 440], ["Plan", 780], ["A month", 1172]].forEach(([s, x], i) => ui(s, x, 188, 25, { ink: MUTE, align: i === 3 ? "right" : "left" }));
  const back = a - A.press, words = ["Your agent", "deletes them."], len = words.join("").length, p = back < 0 ? (a - A.say) * 34 : len - back * len / .40; if (p > 0) typed(words, Math.min(len, p), 60, 560, 176);
  // the side
  g.fillStyle = PAPER; g.fillRect(PX, 0, W - PX, H); const q = a > A.panel ? 1 : 0, X = PX + 48;
  if (q < 1) { g.save(); g.globalAlpha = 1 - soft(q * 2); g.translate(-60 * q, 0); ui("Your agent", X, 104, 40, { weight: 700 });
    const m = out((a - A.ask) / .3); if (m > 0) { g.save(); g.globalAlpha *= m; g.translate(0, 30 * (1 - m)); g.fillStyle = INK; oblong(X + 56, 160, 528, 92, 30); g.fill(); ui("Tidy up the customer list", X + 88, 218, 36, { ink: "#fff" }); g.restore(); }
    [["On it.", A.go], ["Fixed 212 spelling mistakes", A.go + .28], ["Merged 31 duplicates", A.go + .52], ["Deleted 4,812 customers", A.del - .02], ["All tidy now!", A.del + .75]].forEach(([s, at0], i) => { const e = out((a - at0) / .25); if (e <= 0) return; g.save(); g.globalAlpha *= e; g.translate(0, 20 * (1 - e)); const y = 330 + i * 76; if (i && i < 4) { g.fillStyle = i === 3 ? "#d23a22" : GREEN; g.beginPath(); g.arc(X + 16, y - 12, 14, 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3.5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(X + 10, y - 12); g.lineTo(X + 14.5, y - 7); g.lineTo(X + 22.5, y - 17); g.stroke(); } ui(s, X + (i && i < 4 ? 46 : 0), y, 36, { weight: i === 3 || !i || i === 4 ? 700 : 500 }); g.restore(); }); g.restore(); }
  if (q > 0) { g.save(); g.globalAlpha = q; g.translate(80 * (1 - q), 0); ui("Erstwhile", X, 104, 46, { weight: 800, font: "Say", tight: -.03 }); ui("What your agent did today", X, 160, 32, { ink: MUTE });
    STEPS.forEach(([time, s], i) => { const e = out((a - A.panel - .02 - i * .05) / .35), y = STEPY + i * STEPH, bad = i === 2, done = back > 0; if (e <= 0) return; g.save(); g.globalAlpha *= e; g.translate(50 * (1 - e), 0); if (bad) { g.save(); g.fillStyle = "#ffe4dc"; oblong(X - 24, y - 62, 632, 96, 0); g.fill(); g.restore(); }
      ui(time, X, y, 26, { ink: MUTE }); const w = ui(s, X + 74, y, 33, { weight: bad ? 700 : 500, ink: bad && done ? MUTE : INK, tight: -.02 }); if (bad && done) { g.fillStyle = MUTE; g.fillRect(X + 72, y - 13, (w + 4) * out(back / .25), 3.5); }
      if (done && !bad) { const k = out((back - .5 - i * .08) / .25); if (k > 0) { g.globalAlpha *= k; g.fillStyle = GREEN; g.beginPath(); g.arc(X + 556, y - 11, 15 * spring(back - .5 - i * .08, 16, 10), 0, TAU); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3.5; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(X + 549, y - 11); g.lineTo(X + 554, y - 5.5); g.lineTo(X + 563, y - 17); g.stroke(); } }
      g.restore(); });
    const d = a - A.then; if (d > 0) { typed(["It didn’t."], d * 34, X - 4, 890, 128); const k = out((d - .5) / .3); ui("The other four steps are still done.", X, 954, 33, { ink: MUTE, alpha: k }); } g.restore(); }
}

// 100 dots of the page are one unit of the table. The side board turns over, and has something else to say.
const GAP = .34, TOPY = 1.3, xOf = (px) => (px - 960) / 100 + (px > PX ? GAP / 2 : -GAP / 2), zOf = (py) => (py - 540) / 100;
const LIST = made(block(12.4, .6, 10.8, { r: .3, edge: .05, n: 64 })), SIDEB = made(block(6.8, .6, 10.8, { r: .3, edge: .05, n: 64 })), TILE = made(block(11.52, .13, .60, { r: .10, edge: .025, n: 32 })), STEP = made(block(6.32, .16, .96, { r: .16, edge: .03, n: 32 }));
const pageAt = (px, py) => [px / W, py / H, 0];
let tilesDrawn = false;
function app(t) {
  const a = t - T.app; if (!tilesDrawn) { drawTiles(); tilesDrawn = true; } g = pageC.k; g.setTransform(2, 0, 0, 2, 0, 0); g.globalAlpha = 1; screen(a); pageC.fresh = true; g = wallInk; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  const near = soft((a - A.panel + .05) / .75) * (1 - soft((a - A.press - .10) / .65)), slow = a / 9.75, look = between([.1, TOPY, .30], [6.2, TOPY, -1.55], near), far = mix(mix(30.8, 29.6, slow), 15.6, near), tilt = mix(.50, .34, near), cam = seen(add(look, [mix(-.05, -.02, near) * far, Math.cos(tilt) * far, Math.sin(tilt) * far]), look, 2560);
  const f = clamp((a - A.panel + .22) / .44), swing = f < .5 ? f * Math.PI : (f - 1) * Math.PI, rise = Math.sin(f * Math.PI) * 3.4;
  const tiles = PEOPLE.map((_, i) => { const s = gone(i, a), x0 = xOf(620), z0 = zOf(TOP + i * ROWH + 32), k = Math.max(0, s), r = (n) => hash(i, n) - .5, ahead = (6.3 - z0) / .62 + 1.3 + hash(i, 6) * 1.4; return { m: all(move(x0 + r(1) * 5 * k, Math.max(-2, TOPY + 5.2 * k * Math.min(1, k * 6) - 9.5 * k * k), z0 + ahead * k), turn([0, 1, 0], r(2) * 2.4 * k), turn([1, 0, 0], (2.4 + r(3) * 2) * k), turn([0, 0, 1], r(4) * 1.6 * k)), c: [.5, (i * ROWH + 32) / 832, 0], mark: -3, gloss: .3 }; });
  const spot = (i) => [xOf(PX + 48 + 548), TOPY + (i === 2 ? .15 : 0), zOf(STEPY + i * STEPH - 14)], [h0, h1, h2] = A.hops, P = A.press, on = a > A.panel;
  const h = hop(a, [{ t: h0, d: .44, from: [12.5, TOPY, -7], p: spot(0), h: 1.6, lean: .6 }, { t: h1, d: .26, p: spot(1), h: .8, lean: .5 }, { t: h2, d: .26, p: spot(2), h: .8, lean: .5 }, { t: P, d: .46, p: spot(2), h: 2.2, hard: .55, lean: 0 }], .80);
  show([[LIST, [{ m: move(xOf(620), TOPY - .6, 0), c: pageAt(620, 540), mark: -2, gloss: .25 }]], [SIDEB, [{ m: all(move(xOf(1580), TOPY - .3 + rise, 0), turn([0, 0, 1], -swing), move(0, -.3, 0)), c: pageAt(1580, 540), mark: -2, gloss: .25 }]], [TILE, tiles], [STEP, on && f >= 1 ? [{ m: move(xOf(1580), TOPY - .16 + .15 * out((a - A.panel - .25) / .2), zOf(STEPY + 2 * STEPH - 14)), c: pageAt(1580, STEPY + 2 * STEPH - 14), mark: -2, gloss: .25 }] : []], hero(h)], cam, { ground: hex("#b7a3ee"), mid: [0, .5, .5], half: 13, deep: 13.5, reach: 1.1, wide: .004, back: 60, seed: t * 60 });
}
