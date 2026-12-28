// ---------------------------------------------------------------- the film

// 160 beats a minute. The accordion stops dead on b(14) and comes back on b(16); the ukulele starts on b(44), where everything turns blue.
const BEAT = 60 / 160, b = (k) => k * BEAT, END = 30.4;
const film = document.getElementById("film"), g = film.getContext("2d"), INK = "#171411", PAPER = "#fffdf8", TAU = Math.PI * 2;

/** When the wall changes, from where, to which colour. The words are what the slider says. `same`: the things stay, only their colour goes. */
const TURNS = [
  { at: -9, colour: RED },
  { at: b(19.6), x: 420, colour: PLAIN },
  { at: b(28), x: 0, colour: ORANGE, says: "Today" },
  { at: b(31), x: 0, colour: YELLOW, says: "This week" },
  { at: b(34), x: 0, colour: GREEN, says: "Next month" },
  { at: b(37), x: 0, colour: TEAL, says: "When Ken asks again" },
  { at: b(40), x: 0, colour: VIOLET, says: "After the reorg" },
  { at: b(44), x: 0, colour: BLUE, says: "Never" },
];
/** What the bar says: from when, the words, and how fast they are typed. */
const LINES = [[-1.2, "Everything is urgent"], [b(14) + .06, "Is it, though?"], [b(20), "That one is."], [b(22.8), "And the rest?"], [b(45), ""], [b(49.4), "So, never."], [b(60), "4,812 things to do."], [b(64), "3 of them today."]];
/** Things that jump out of the wall: when, where, what, what somebody said about it. */
const PICKS = [
  { at: b(1.5), x: 420, y: 205, thing: "alarm_clock_01", says: "Needed this yesterday", c: RED, how: 0, turn: -.05 },
  { at: b(4), x: 1440, y: 830, thing: "Megaphone_01", says: "ANY UPDATE???", c: RED, how: 1, turn: .04 },
  { at: b(6), x: 1500, y: 205, thing: "rubber_duck_toy", says: "The duck. ASAP.", c: RED, how: 0, turn: .05 },
  { at: b(8), x: 480, y: 840, thing: "garden_gnome", says: "Please approve the gnome", c: RED, how: 4, turn: -.04 },
  { at: b(10), x: 760, y: 200, thing: "korean_public_payphone_01", says: "I also tried calling", c: RED, how: 0, turn: -.03 },
  { at: b(12), x: 1340, y: 835, thing: "fire_alarm", says: "It’s about the font", c: RED, how: 0, turn: .04 },
  { at: b(52), x: 420, y: 205, thing: "measuring_tape_01", says: "Make the logo bigger", c: BLUE, how: 0, turn: -.04, calm: 1 },
  { at: b(54), x: 1450, y: 835, thing: "SchoolChair_01", says: "A meeting about meetings", c: BLUE, how: 4, turn: .03, calm: 1 },
  { at: b(56), x: 1480, y: 205, thing: "marble_bust_01", says: "New photo of the CEO", c: BLUE, how: 1, turn: .04, calm: 1 },
  { at: b(58), x: 480, y: 835, thing: "garden_gnome", says: "The gnome, again", c: BLUE, how: 0, turn: -.03, calm: 1 },
];
/** The three that are left. */
const LEFT = [["korean_fire_extinguisher_01", "Fix the checkout", 0], ["CashRegister_01", "Refund Anna", 4], ["croissant", "Eat lunch", 0]];
const DONE = [b(74), b(75), b(76)], CLEAR = b(68), ZOOM = b(61), GLOW = [b(64), b(65), b(66)];

const name = (n) => Math.max(0, THINGS.findIndex(([k]) => k === n)), thing = Object.fromEntries(["shapes"].map((k) => [k, [[], [], []]]));
THINGS.forEach(([, r], i) => thing.shapes[r > 1.12 ? 0 : r > .74 ? 1 : 2].push(i));

// The wall itself: columns of frames, wide, square or tall, that drift up and down past each other.
const CELL = 232, GAP = 16, TILES = [];
for (let c = -34; c <= 34; c++) { let y = -4700 - hash(c) * 260, last = -1; for (let r = 0; y < 4700; r++) { let s = Math.floor(hash(c * 57 + r) * 3); if (s === last) s = (s + 1) % 3; last = s; const h = [170, 216, 286][s]; TILES.push({ c, r, s, x: c * CELL, y: y + h / 2, h, n: TILES.length, luck: hash(c * 13.7 + r * 5.1), speed: (c % 2 ? 1 : -1) * (15 + hash(c * 3) * 12) }); y += h + GAP; } }
const seen = [0, 0, 0]; TILES.filter((q) => Math.abs(q.x) < 1100 && Math.abs(q.y) < 760).forEach((q) => { q.seq = seen[q.s]++; }); TILES.forEach((q) => { q.seq ??= Math.floor(hash(q.n * 1.7) * 97); });
const what = (q, turn, more = 0) => { const all = thing.shapes[q.s]; return all[(q.seq + turn * 9 + more * 5) % all.length]; };
/** While the colour stays, a frame here and there turns over by itself: how often it did, and how far this time is. */
const alone = (q, t, since) => { const u = (t - since - .9) / 1.9 - q.luck * 2.2; return u < 0 ? [0, 1] : [Math.floor(u) + 1, part(u - Math.floor(u), 0, .11)]; };
const dress = (q, turn) => DRESS(TURNS[turn].colour, [0, 1, 2, 4, 1, 3, 5, 0, 1, 2][Math.floor(hash(q.n * 2.3 + turn) * 10)]);

const camera = (t) => { const k = part(t, ZOOM, ZOOM + 1.3), z = mix(1, .148, k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2); return z * (1 + .012 * Math.exp(-((t % BEAT) / .12)) * (t < b(14) ? 1 : 0)); };
/** From the wall to the screen; it bends away a little at the edges. */
const place = (x, y, z) => { const X = x * z / 960, Y = y * z / 960, r = X * X + Y * Y, k = 1 - .055 * Math.min(r, 1.6); return [960 + X * 960 * k, 540 + Y * 960 * k, z * k * (1 - .035 * Math.min(r, 1.6)), 1 - .62 * soft(clamp((r - .32) / 1.05))]; };
const jolt = (t, q) => t < b(14) ? Math.sin(t * 74 + q.n) * .032 * Math.exp(-(t % BEAT) * 11) * (q.luck > .45 ? 1 : .25) : 0;

const three = GLOW.map((_, i) => TILES.reduce((m, q) => { const w = [[-2900, -2000], [-300, 2050], [2700, -1900]][i], d = Math.hypot(q.x - w[0], q.y - w[1]); return d < m[0] ? [d, q] : m; }, [1e9])[1]);

function frames(t) {
  const z = camera(t), all = []; let now = 0; while (now < TURNS.length - 1 && t >= TURNS[now + 1].at) now++;
  const T = TURNS[now], from = now ? TURNS[now - 1] : null, sx = T.at > 0 ? (T.x || knob(T.at)) : 0;
  for (const q of TILES) {
    const drift = q.speed * Math.min(t, 25.5); let [x, y, s, light] = place(q.x, q.y + drift, z); const w = (CELL - GAP) * s, h = q.h * s; if (x + w < 0 || x - w > 1920 || y + h < 0 || y - h > 1080) continue;
    let k = 1, d = 0; if (from) { d = Math.hypot(x - sx, y - 540); k = part(t, T.at + d / 3400 + q.luck * .1, T.at + d / 3400 + q.luck * .1 + .2); k = soft(k); }
    const before = from ? alone(q, T.at - .01, from.at)[0] : 0;
    const f = { x, y, w, h, shape: (CELL - GAP) / q.h, turn: jolt(t, q), a: what(q, from ? now - 1 : now, before), b: what(q, now), k, dressA: dress(q, from ? now - 1 : now), dressB: dress(q, now), round: 15 * s, light: light * (1 + .5 * k * (1 - k) * 4 * (from ? .5 : 0)) };
    if (t > ZOOM) { const u = .8 * soft(part(t, ZOOM, ZOOM + .55)), quiet = COLOURS[BLUE].base.map((v) => v * .75); f.dressB = f.dressB.map((c, i) => c.map((v, j) => mix(v, quiet[j] * (i ? 1 : 1.5), u))); }  // small and many, bright ones would flicker
    if (t > GLOW[0]) f.light *= 1 - .5 * soft(part(t, GLOW[0], GLOW[0] + .5));
    const [turns, u] = alone(q, Math.min(t, ZOOM - .3), Math.max(0, T.at)); if (turns > 0) { f.a = what(q, now, turns - 1); f.b = what(q, now, turns); f.k = soft(u); f.dressA = f.dressB; }
    const i = three.indexOf(q); if (i >= 0 && t > ZOOM) {
      const u = spring(t - GLOW[i], 13, 5.5), v = soft(part(t, CLEAR + i * .07, CLEAR + .62 + i * .07)); f.b = name(LEFT[i][0]); f.dressB = u > 0 ? DRESS(RED, LEFT[i][2]) : f.dressB; f.light = u > 0 ? mix(light, 1, clamp(u)) : light;
      const W = w * (1 + u * 3.4), H = mix(h, w * 1.25, clamp(u)) * (1 + u * 3.4), hop = [0, 1, 2].reduce((m, j) => j === i ? Math.max(0, Math.sin(part(t, DONE[i], DONE[i] + .34) * Math.PI)) : m, 0);
      f.x = mix(x, 960 + (i - 1) * 420, v); f.y = mix(y, 700 - hop * 34, v) - Math.sin(v * Math.PI) * 90; f.w = mix(W, 344, v); f.h = mix(H, 430, v); f.shape = f.w / f.h; f.round = mix(6, 26, v); f.turn = Math.sin(v * Math.PI) * (i - 1) * .14; f.top = 1; if (t > DONE[i]) { f.a = f.b; f.dressA = f.dressB; f.dressB = [[[.88, .022, .016], [.88, .022, .016], [.92, .33, .05]][i], COLOURS[GREEN].pale]; f.k = part(t, DONE[i], DONE[i] + .18); f.blend = 1; }
    } else if (t > CLEAR) { const u = part(t, CLEAR + Math.hypot(x - 960, y - 540) / 3600, CLEAR + Math.hypot(x - 960, y - 540) / 3600 + .22); if (u >= 1) continue; f.w *= 1 - u; f.h *= 1 - u; f.round *= 1 - u; }
    all.push(f);
  }
  for (const p of PICKS) { const u = t - p.at, long = p.calm ? b(1.9) : p.at === b(12) ? b(14) - p.at : b(3.4); if (u < 0 || u > long + .16) continue; const s = spring(u, 15, 8) * (1 - soft(part(u, long, long + .16))), n = name(p.thing), r = THINGS[n][1], w = (r > 1.1 ? 400 : 330) * (.45 + .55 * s), h = (r > 1.1 ? 330 : 396) * (.45 + .55 * s); if (s <= .02) continue;
    all.push({ x: p.x, y: p.y, w, h, shape: (r > 1.1 ? 400 : 330) / (r > 1.1 ? 330 : 396), turn: p.turn * s + (p.calm ? 0 : Math.sin(t * 70) * .02 * Math.exp(-(t % BEAT) * 10)), a: n, dressA: DRESS(p.c, p.how), round: 24, alpha: clamp(s * 3), top: 1 }); }
  const drag = held(t); if (drag) all.push(drag);
  return all.sort((m, n) => (m.top ?? 0) - (n.top ?? 0));
}

// ---------------------------------------------------------------- the bar and the hand

const BAR = { x: 350, w: 1220, y: 540, h: 178 };
const knobAt = [[b(24.6), 0], [b(27), 0], [b(28), .2], [b(30), .2], [b(31), .37], [b(33), .37], [b(34), .53], [b(36), .53], [b(37), .68], [b(39), .68], [b(40), .83], [b(42.8), .83], [b(44), 1]];
const along = (t) => { let i = 0; while (i < knobAt.length - 1 && t >= knobAt[i + 1][0]) i++; const [a, u] = knobAt[i], [c, v] = knobAt[i + 1] ?? [a + 1, u]; return mix(u, v, soft(part(t, a, c))); };
const TRACK = [BAR.x + 230, BAR.x + BAR.w - 92], knob = (t) => mix(...TRACK, along(t));
const SLIDE = [b(25), b(47.6)];

/** The thing the hand brings: it is carried into the bar and stays there, small. */
const PICKED = b(14.6), DROP = b(18.6);
const carry = (t) => { const k = soft(part(t, b(15.3), b(18))); return [mix(1640, 700, k), mix(900, 610, k) - Math.sin(k * Math.PI) * 70]; };
function held(t) {
  if (t < PICKED || t > b(60)) return null; const n = name("korean_fire_extinguisher_01"), s = spring(t - PICKED, 13, 8), k = 1 - (1 - part(t, DROP, DROP + .24)) ** 3, [x, y] = carry(t);
  const gone = part(t, b(59.6), b(59.9)); return { x: mix(x, BAR.x + 104, k), y: mix(y, BAR.y, k), w: mix(320 * s, 122, k) * (1 - gone), h: mix(384 * s, 122, k) * (1 - gone), shape: mix(320 / 384, 1, k), turn: mix(-.06, 0, k), a: n, dressA: DRESS(RED, 0), round: mix(24, 61, k), top: 2 };
}

/** Where the hand is: seconds, x, y, 1 when it presses. */
const HAND = [[b(14.3), 1990, 1130], [b(15.2), 1690, 960], [b(18.4), 750, 670, 1], [b(20.4), 980, 780], [b(22.6), 1240, 760], [b(24.1), 1478, 556], [b(24.6), 1478, 556, 1], [b(26.2), TRACK[0] + 10, 566, 1], ...knobAt.slice(1).map(([t, k]) => [t, mix(...TRACK, k) + 10, 566, 1]), [b(46), TRACK[1] + 10, 566, 1], [b(48), 1340, 780], [b(51), 700, 420], [b(52), 590, 250], [b(53.2), 600, 262], [b(54), 1630, 850], [b(55.2), 1640, 862], [b(56), 1640, 270], [b(57.2), 1650, 282], [b(58), 640, 850], [b(59.4), 650, 862], [b(62), 1300, 860], [b(66.6), 1010, 566], [b(68), 1000, 560, 1], [b(70), 2050, 1190]];
function hand(t) { if (t < HAND[0][0] || t > HAND.at(-1)[0]) return null; let i = 0; while (i < HAND.length - 2 && t >= HAND[i + 1][0]) i++; const [a, x, y] = HAND[i], [c, u, v] = HAND[i + 1], k = soft(part(t, a, c)); if (t > b(15.2) && t < b(18.4)) { const [X, Y] = carry(t); return [X + 50, Y + 60]; } return [mix(x, u, k), mix(y, v, k) - Math.sin(k * Math.PI) * Math.min(50, Math.abs(u - x) * .07)]; }
const PRESS = [b(24.6), b(68)];

const say = (words, x, y, size, colour = INK, { align = "left", weight = 600, alpha = 1, space = "-0.02em" } = {}) => { g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px Schibsted`; g.letterSpacing = space; g.textAlign = align; g.fillStyle = colour; g.fillText(words, x, y); g.restore(); };
const wide = (words, size, weight = 600, space = "-0.02em") => { g.save(); g.font = `${weight} ${size}px Schibsted`; g.letterSpacing = space; const w = g.measureText(words).width; g.restore(); return w; };
const box = (x, y, w, h, r, colour) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (colour) { g.fillStyle = colour; g.fill(); } };

/** The line in the bar: it is typed, and wiped before the next one comes. */
function typed(t) {
  let i = 0; while (i < LINES.length - 1 && t >= LINES[i + 1][0] - .2) i++; const [at, words] = LINES[i], next = LINES[i + 1]?.[0] ?? 99;
  if (t < at) { const old = LINES[i - 1][1]; return [i === 1 ? old + shouts(b(13.9)) : old, 1 - part(t, at - .2, at - .02)]; }
  const line = i === 0 ? words + shouts(t) : words; return [line, i === 0 ? 1 : part(t, at, at + words.length * .034), t < at + words.length * .034 || (t - at) % .75 < .4, next];
}
const shouts = (t) => "!".repeat(clamp(Math.floor((t + .02) / b(2)) + 1, 0, 7));

function bar(t) {
  const end = part(t, CLEAR, CLEAR + .26); if (end >= 1) return;
  g.save(); g.translate(960, BAR.y); const thump = t < b(14) ? 1 + .022 * Math.exp(-(t % BEAT) * 12) : 1, press = 1 - .02 * Math.sin(part(t, CLEAR - .1, CLEAR + .05) * Math.PI); g.scale(thump * press * (1 - soft(end)), thump * press * (1 - soft(end))); g.translate(-960, -BAR.y);
  g.shadowColor = "rgba(0,0,0,.42)"; g.shadowBlur = 60; g.shadowOffsetY = 22; box(BAR.x, BAR.y - BAR.h / 2, BAR.w, BAR.h, BAR.h / 2, PAPER); g.shadowColor = "transparent";
  // a round hole on the left: a lens, or the thing that was dropped here
  const dropped = part(t, DROP, DROP + .2) * (1 - part(t, b(59.8), b(60))); if (dropped < 1) { g.save(); g.globalAlpha = 1 - dropped; g.strokeStyle = INK; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.arc(BAR.x + 98, BAR.y - 6, 23, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(BAR.x + 115, BAR.y + 11); g.lineTo(BAR.x + 131, BAR.y + 27); g.stroke(); g.restore(); }
  const open = soft(part(t, SLIDE[0], SLIDE[0] + .26)) * (1 - soft(part(t, SLIDE[1], SLIDE[1] + .26))), [words, k, cursor] = typed(t), left = BAR.x + mix(176, 208, dropped);
  if (open < 1) { g.save(); g.globalAlpha = 1 - open; const some = words.slice(0, Math.round(words.length * k)), size = 82; say(some, left, BAR.y + 28, size); if (cursor) { box(left + (some ? wide(some, size) : 0) + 8, BAR.y - 40, 6, 80, 3, now(t).css); } g.restore(); }
  // the round button on the right opens into the slider
  const R = BAR.x + BAR.w - 92, r = 35, x0 = mix(R - r, TRACK[0] - r, open), w = R + r - x0; g.save(); box(x0, BAR.y - r, w, r * 2, r);
  if (open > 0) { const p = g.createLinearGradient(TRACK[0], 0, TRACK[1], 0); STOPS.forEach(([s, c]) => p.addColorStop(s, COLOURS[c].css)); g.fillStyle = p; g.fill(); }
  if (open < 1) { g.globalAlpha = 1 - open; if (t < SLIDE[1]) { const p = g.createConicGradient(-1.2, R, BAR.y);[RED, ORANGE, YELLOW, GREEN, BLUE, VIOLET, RED].forEach((c, i) => p.addColorStop(i / 6, COLOURS[c].css)); g.fillStyle = p; } else g.fillStyle = t >= GLOW[0] ? COLOURS[RED].css : COLOURS[BLUE].css; g.fill(); }
  g.restore();
  if (open > 0) { const X = knob(t), s = open * (1 + .09 * Math.sin(part(t, b(44), b(45)) * Math.PI)); g.save(); g.translate(X, BAR.y); g.scale(s, s); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 18; g.shadowOffsetY = 6; g.beginPath(); g.arc(0, 0, 57, 0, TAU); g.fillStyle = PAPER; g.fill(); g.shadowColor = "transparent"; g.beginPath(); g.arc(0, 0, 41, 0, TAU); g.fillStyle = track(along(t)); g.fill(); g.restore(); }
  g.restore();
  if (open > 0) flag(t, open);
}
const STOPS = [[0, RED], [.2, ORANGE], [.37, YELLOW], [.53, GREEN], [.68, TEAL], [.83, VIOLET], [1, BLUE]];
const track = (k) => { let i = 0; while (i < STOPS.length - 2 && k > STOPS[i + 1][0]) i++; const hex = (c) => COLOURS[c].css.match(/\w\w/g).map((h) => parseInt(h, 16)), [p, m] = STOPS[i], [q, n] = STOPS[i + 1], u = part(k, p, q), M = hex(m), N = hex(n); return `rgb(${M.map((v, j) => Math.round(mix(v, N[j], u))).join()})`; };
const now = (t) => COLOURS[TURNS.findLast((q) => t >= q.at).colour];

/** The flag over the knob says what this colour means. */
function flag(t, open) {
  const turn = TURNS.findLast((q) => t >= q.at - .06), words = turn.says ?? "Now", at = turn.says ? turn.at - .06 : SLIDE[0] + .1, never = turn.colour === BLUE, size = never ? mix(92, 176, spring(t - b(44), 10, 7)) : 92, w = wide(words, size, 800, "-0.035em") + 92, h = size * 1.42, X = clamp(knob(t), 110 + w / 2, 1810 - w / 2), Y = BAR.y - BAR.h / 2 - 34, s = open * (.82 + .18 * spring(t - at, 17, 8));
  g.save(); g.translate(X, Y); g.scale(s, s); g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 40; g.shadowOffsetY = 14; box(-w / 2, -h, w, h, h * .3, PAPER); g.shadowColor = "transparent"; const p = clamp(knob(t) - X, -w / 2 + 60, w / 2 - 60); g.beginPath(); g.moveTo(p - 26, -2); g.lineTo(p, 26); g.lineTo(p + 26, -2); g.fill();
  say(words, 0, -h * .5 + size * .34, size, COLOURS[never ? BLUE : INK_ON(turn.colour)]?.css ?? INK, { align: "center", weight: 800, space: "-0.035em" }); g.restore();
}
const INK_ON = () => -1;

function pointer(t) {
  const p = hand(t); if (!p) return; const down = HAND.some(([a, , , d], i) => d && t >= a - .04 && t < (HAND[i + 1]?.[3] ? HAND[i + 1][0] : a + .1)) || (t > b(15.2) && t < b(18.4)), s = down ? .92 : 1;
  for (const at of PRESS) { const u = part(t, at, at + .35); if (u > 0 && u < 1) { g.save(); g.globalAlpha = 1 - u; g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.arc(p[0], p[1], 20 + 60 * out(u), 0, TAU); g.stroke(); g.restore(); } }
  g.save(); g.translate(...p); g.scale(s * 1.5, s * 1.5); g.shadowColor = "rgba(0,0,0,.4)"; g.shadowBlur = 14; g.shadowOffsetY = 6; g.beginPath(); for (const [x, y] of [[0, 0], [0, 47], [11.5, 36.5], [19, 53], [27.5, 49], [20, 33.5], [35.5, 33]]) g.lineTo(x, y); g.closePath(); g.lineJoin = "round"; g.lineWidth = 8; g.strokeStyle = "#fff"; g.stroke(); g.shadowColor = "transparent"; g.fillStyle = INK; g.fill(); g.restore();
}

/** What somebody said about a thing, on a strip at its foot. */
function strip(words, x, y, turn, k, size = 50, colour = PAPER, ink = INK) { if (k <= 0) return; const w = wide(words, size, 700) + size * 1.05, h = size * 1.62; g.save(); g.translate(x, y); g.rotate(turn); g.scale(k, k); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 24; g.shadowOffsetY = 9; box(-w / 2, -h / 2, w, h, h * .28, colour); g.shadowColor = "transparent"; say(words, 0, size * .35, size, ink, { align: "center", weight: 700 }); g.restore(); }

function words(t) {
  for (const p of PICKS) { const u = t - p.at, long = p.calm ? b(1.9) : p.at === b(12) ? b(14) - p.at : b(3.4); if (u < 0 || u > long + .16) continue; const r = THINGS[name(p.thing)][1], k = spring(u - .05, 15, 8) * (1 - soft(part(u, long, long + .13))); strip(p.says, clamp(p.x, 330, 1590), p.y + (r > 1.1 ? 330 : 396) * .5 - 14, -p.turn * .6, k); }
}
function note(t) {
  if (t > PICKED && t < DROP) { const [x, y] = carry(t); strip("The checkout is down", x, y + 184, .02, spring(t - PICKED - .1, 14, 8), 50, COLOURS[RED].css, "#fff"); }
}

function ending(t) {
  const k = t - b(70.4); if (k <= 0) return;
  { const word = "Urgently", size = 250; let x = 960 - wide(word, size, 800, "-0.045em") / 2; g.save(); g.font = `800 ${size}px Schibsted`; g.letterSpacing = "-0.045em"; [...word].forEach((c, i) => { const s = spring(k - i * .026, 13, 8); if (s > 0) { g.save(); g.globalAlpha = clamp(s * 2); g.fillStyle = INK; g.fillText(c, x + wide(word.slice(0, i), size, 800, "-0.045em"), 290 + (1 - s) * 120); g.restore(); } }); g.restore(); }
  const first = 1 - soft(part(t, b(76.8), b(77.1))), last = spring(t - b(77.2), 13, 8); if (first > 0) say("finds the three things that can’t wait.", 960, 396, 66, INK, { align: "center", weight: 500, alpha: clamp(spring(k - .3, 10, 8)) * first }); if (last > 0) say("Done. Go home.", 960, 398 + (1 - last) * 30, 66, COLOURS[GREEN].css, { align: "center", weight: 800, alpha: clamp(last) });
  LEFT.forEach(([, says], i) => { const s = spring(t - b(71.4) - i * .07, 13, 8), d = spring(t - DONE[i], 15, 8), x = 960 + (i - 1) * 420, hop = Math.max(0, Math.sin(part(t, DONE[i], DONE[i] + .34) * Math.PI)) * 34; if (s > 0) strip(says, x, 948, 0, s, 42, "#fff", INK);
    if (d > 0) { g.save(); g.translate(x + 150, 506 - hop); g.scale(d, d); g.rotate((1 - d) * .6); g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.fillStyle = PAPER; g.fill(); g.beginPath(); g.arc(0, 0, 47, 0, TAU); g.fillStyle = COLOURS[GREEN].css; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 12; g.lineCap = g.lineJoin = "round"; g.beginPath(); g.moveTo(-20, 2); g.lineTo(-6, 17); g.lineTo(22, -15); g.stroke(); g.restore(); } });
}

const rgb = (css) => css.match(/\w\w/g).map((h) => parseInt(h, 16) / 255);
let once; stage.draw(async (t) => {
  await (once ??= Promise.all([hang(), document.fonts.load("600 80px Schibsted"), document.fonts.load("800 80px Schibsted")]));
  const i = TURNS.findLastIndex((q) => t >= q.at), k = i ? part(t, TURNS[i].at, TURNS[i].at + .4) : 1, from = rgb(COLOURS[TURNS[Math.max(0, i - 1)].colour].night), to = rgb(COLOURS[TURNS[i].colour].night), c = part(t, CLEAR, CLEAR + .36), day = rgb("#f7f2e9");
  show(frames(t), from.map((v, j) => mix(mix(v, to[j], k), day[j], soft(c))));
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1920, 1080); words(t); bar(t); overlay(t); note(t); ending(t); pointer(t);
});
/** The dropped thing lies on the bar, but the wall's canvas lies under it: so it is drawn here once more. */
function overlay(t) { const h = held(t); if (!h) return; const r = Math.min(h.w, h.h) / 2; if (r < 2) return; g.save(); g.translate(h.x, h.y); g.rotate(h.turn); g.beginPath(); g.roundRect(-h.w / 2, -h.h / 2, h.w, h.h, h.round); g.rotate(-h.turn); g.translate(-h.x, -h.y); g.clip(); g.drawImage(wall, 0, 0); g.restore(); }
