// ---------------------------------------------------------------- the times
// The words and the colours are in `words.js`. Two beats a second. Every shot starts and every joke lands on a beat.
const BEAT = .5, CUT = { title: 5.5, app: 8.5, count: 12.5, snow: 16.5, end: 21 }, SNOW = FILM.saying, FOUND = 3, COLOUR = FILM.colours;

// ---------------------------------------------------------------- tools
const { paper: PAPER, ink: INK, mark: MARK, night: NIGHT } = COLOUR, [SOFT, PALE, LABEL, PRINT, GONE] = COLOUR.greys, WHITE = "#ffffff";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => (p = clamp(p), p * p * (3 - 2 * p));
const out = (p) => 1 - (1 - clamp(p)) ** 3, spring = (p) => p <= 0 ? 0 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p), hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const c = Object.assign(document.getElementById("film"), { width: SW, height: SH }).getContext("2d"), CX = SW / 2, CY = SH / 2, logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
const ready = Promise.all([LOGO && logo.decode(), ...["100px Big", "500 40px Small", "700 40px Small"].map((f) => document.fonts.load(f))]);
const blend = (a, b, p) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], clamp(p)))).join()})`; };
const paint = (k) => { c.fillStyle = k; c.fillRect(-10, -10, SW + 20, SH + 20); };
// As large as fits, and on a tall page on two lines, cut where both are about as long as each other.
const fitted = (words, size, most, font = "Small", weight = 600) => Math.min(size, size * most / say(words, 0, 0, size, INK, { font, weight, a: 0 }));
const halves = (words) => { const w = words.split(" "); let k = 1; for (let i = 2; i < w.length; i++) if (Math.abs(w.slice(0, i).join(" ").length * 2 - words.length) < Math.abs(w.slice(0, k).join(" ").length * 2 - words.length)) k = i; return TALL && w.length > 1 ? [w.slice(0, k).join(" "), w.slice(k).join(" ")] : [words]; };
const under = (words, y, size, color, a, one) => { const rows = one ? [words] : halves(words), z = Math.min(...rows.map((r) => fitted(r, size, pick(1700, 940)))); rows.forEach((r, i) => say(r, CX, y + i * size * 1.3, z, color, { align: "center", font: "Small", weight: 600, a })); };

function say(words, x, y, size, color, { align = "left", font = "Big", weight = 400, a = 1, tight = font === "Big" ? -.025 : -.01 } = {}) {
  c.font = `${weight} ${size}px ${font}`; c.letterSpacing = `${size * tight}px`; c.textAlign = "left";
  const wide = c.measureText(words).width; if (a <= 0) return wide;
  c.globalAlpha = clamp(a); c.fillStyle = color; c.fillText(words, x - (align === "center" ? wide / 2 : align === "right" ? wide : 0), y); c.globalAlpha = 1; return wide;
}
// The whole film is this one shape. Each is about 1 in radius around its middle; `into` is where the camera flies in, and `spin` says whether it may turn all the way round,
// and with a `foot` it stands on the line of the words, like a full stop, instead of above them.
const petal = (i) => { const q = i * Math.PI / 3, s = Math.sin(q), k = Math.cos(q), at = (u, v) => [u * k - v * s, u * s + v * k]; c.moveTo(...at(0, -.09)); c.lineTo(...at(.76, -.22)); c.bezierCurveTo(...at(1.07, -.24), ...at(1.07, .24), ...at(.76, .22)); c.lineTo(...at(0, .09)); };
const MARKS = {
  asterisk: { spin: true, into: [Math.PI / 3, 29 / 47], draw() { for (let i = 0; i < 6; i++) petal(i); c.fill(); c.beginPath(); c.arc(0, 0, .17, 0, 7); c.fill(); } },
  dot: { foot: .8, into: [0, 0], draw() { c.arc(0, 0, .8, 0, 7); c.fill(); } },
  comma: { foot: .2, into: [-Math.PI / 2, .3], draw() { c.arc(0, -.3, .5, 0, Math.PI * 2); c.bezierCurveTo(.5, .32, .12, .82, -.42, 1); c.bezierCurveTo(-.16, .74, -.02, .48, -.04, .19); c.lineTo(0, -.3); c.closePath(); c.fill(); } },
  cross: { into: [0, 0], draw() { c.rotate(Math.PI / 4); c.roundRect(-.95, -.24, 1.9, .48, .2); c.roundRect(-.24, -.95, .48, 1.9, .2); c.fill(); } },
  plus: { into: [0, 0], draw() { c.roundRect(-.95, -.24, 1.9, .48, .2); c.roundRect(-.24, -.95, .48, 1.9, .2); c.fill(); } },
  bang: { foot: 1, into: [-Math.PI / 2, .45], draw() { c.moveTo(-.27, -.8); c.bezierCurveTo(-.27, -1.05, .27, -1.05, .27, -.8); c.lineTo(.15, .3); c.bezierCurveTo(.13, .42, -.13, .42, -.15, .3); c.closePath(); c.fill(); c.beginPath(); c.arc(0, .76, .24, 0, 7); c.fill(); } },
  bug: { into: [0, 0], draw() { // from above: a body, a head, six legs, two feelers
    c.lineWidth = .15; c.lineCap = c.lineJoin = "round";
    for (const k of [-1, 1]) for (const [a, b, d, e, g, h] of [[.3, -.2, .72, -.34, .86, -.74], [.4, .14, .84, .14, 1, .3], [.3, .46, .7, .58, .8, .98], [.12, -.72, .2, -.94, .42, -1.02]]) { c.moveTo(a * k, b); c.lineTo(d * k, e); c.lineTo(g * k, h); }
    c.stroke(); c.beginPath(); c.ellipse(0, .2, .5, .66, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(0, -.55, .32, .27, 0, 0, 7); c.fill(); } },
  bell: { into: [0, 0], draw() { c.moveTo(-.85, .5); c.bezierCurveTo(-.5, .2, -.62, -.25, -.5, -.5); c.bezierCurveTo(-.35, -.95, .35, -.95, .5, -.5); c.bezierCurveTo(.62, -.25, .5, .2, .85, .5); c.closePath(); c.fill(); c.beginPath(); c.arc(0, .62, .25, 0, 7); c.fill(); } },
};
const SHAPE = MARKS[FILM.mark];
function star(x, y, r, turn = 0, color = MARK, a = 1) {
  if (r <= 0 || a <= 0) return; c.save(); c.translate(x, y); c.rotate(SHAPE.spin ? turn : .22 * Math.sin(turn * 3)); c.scale(r, r); c.globalAlpha = clamp(a); c.fillStyle = c.strokeStyle = color; c.beginPath(); SHAPE.draw(); c.restore();
}
// Behind a word that ends at x on the line y: right of it by dx and above the line by dy, or standing on the line.
const behind = (x, y, dx, dy, r) => SHAPE.foot === undefined ? [x + dx, y - dy, r] : [x + r * .7, y - r * 1.1 * SHAPE.foot, r * 1.1];
// Turns a notch on every beat, like something wound up.
const notch = (t) => (Math.floor(t / BEAT) + spring((t % BEAT) / BEAT)) * Math.PI / 6;
function field(t, color, grow, hole) { // a wall of asterisks, except where the words are
  for (let j = -1; j < pick(8, 14); j++) for (let i = -1; i < pick(13, 8); i++) { const x = i * 170 + (j % 2 ? 85 : 0) + 10, y = j * 152 + 15, d = Math.hypot((x - CX) / pick(2.35, 1.3), y - CY), s = clamp((d - hole) / 150) * out(grow * 2.4 - d / 900); star(x, y, 74 * s, notch(t) * ((i + j) % 2 ? 1 : -1), color); }
}
function pointer(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(3 * s, 3 * s); c.beginPath(); for (const [a, b] of [[0, 0], [0, 23], [5.4, 18], [9, 26], [12.6, 24.4], [9.2, 16.6], [16.4, 16.2]]) c.lineTo(a, b); c.closePath(); c.fillStyle = NIGHT; c.strokeStyle = WHITE; c.lineWidth = 1.7; c.lineJoin = "round"; c.stroke(); c.fill(); c.restore(); }
function card(x, y, w, h, r, color) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// ---------------------------------------------------------------- the shots
function opening(t) {
  paint(PAPER); const two = out((t - 1) / .3), size = FIT.open, x = pick(mix(400, 190, two), 90), y = pick(mix(590, 505, two), mix(960, 780, two)), rise = (at) => 30 * (1 - out((t - at) / .3));
  c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const [a, , b, d] = FILM.opening.map((w) => c.measureText(w).width), LINE = pick(190, size * 1.2), [x1, x2] = pick([x + a, x + b], [x - c.measureText(" ").width, x]), [y1, y2, y3] = pick([y, y + LINE, y + LINE], [y + LINE, y + LINE, y + 2 * LINE]), x0 = pick(x, x + c.measureText(FILM.opening[1].trim() + " ").width), [sx, sy, rad] = behind(x2 + d, y3, 48, 104, 47), turn = notch(Math.min(t, 4.45)), still = Math.round(4.45 / BEAT) * Math.PI / 6, tip = SHAPE.into[0] + (SHAPE.spin ? still : .22 * Math.sin(still * 3)), deep = rad * SHAPE.into[1]; // into a petal, not the middle: once it is orange it stays orange
  const p = clamp((t - 4.5) / 1), z = Math.exp(5.9 * p ** 2.1) * (1 + .035 * clamp((t - 2.5) / 2)), pull = ease(p * 1.6), gone = 1 - clamp((p - .02) / .3);
  c.save(); c.translate(CX, CY); c.scale(z, z); c.translate(-mix(CX, sx + deep * Math.cos(tip), pull), -mix(CY, sy + deep * Math.sin(tip), pull));
  say(FILM.opening[0], x, y, size, INK, { a: gone }); say(FILM.opening[1], x1, y1 + pick(0, rise(1)), size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(FILM.opening[2], x0, y2 + rise(1), size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(FILM.opening[3], x2, y3 + rise(2), size, INK, { a: Math.min(gone, (t - 2) / .12) });
  if (t > 3) star(sx, sy, rad * spring((t - 3) * 1.6), turn, MARK); c.restore();
}
function title(t) {
  paint(MARK); const s = t - CUT.title; field(t, COLOUR.wall[0], s / .8 + .1, 330);
  const g = mix(.94, 1, out(s / .3)) + .012 * s; c.save(); c.translate(CX, pick(560, 920)); c.scale(g, g); const k = FIT.name / 262, w = say(FILM.name, -30 * k, 36, FIT.name, INK, { align: "center" }); const [mx, my, rad] = behind(w / 2 - 30 * k, 36, 38 * k, 154 * k, 56 * k); star(mx, my, rad, notch(t), PAPER); c.restore();
  under(FILM.tagline, pick(745, 1060), 60, INK, (s - .5) / .15);
}
function app(t) {
  const s = t - CUT.app, open = FILM.card.lines.map((_, i) => out((s - 1.5 - i * .5) / .22)), near = ease((s - .9) / .5) - .55 * ease((s - 3) / .4); paint(NIGHT);
  const X = pick(420, 140), [BX, BY] = pick([1375, 186], [540, 985]); c.save(); c.translate(CX, CY); const z = 1 + pick(.13, .07) * near; c.scale(z, z); c.translate(-CX, -CY + 10 * near); c.translate(0, 60 * (1 - out(s / .3)) + pick(0, 370));
  card(pick(330, 60), 96, pick(1260, 960), pick(860, 1000), 44, WHITE); say(FILM.card.title, X, 200, fitted(FILM.card.title, pick(40, 48), pick(740, 800)), SOFT, { font: "Small", weight: 600 });
  FILM.card.lines.forEach(([big, small], i) => { const y = 345 + i * 218, o = open[i]; const w = say(big, X, y, fitted(big, pick(100, 112), pick(1050, 720), "Big", 400), blend(INK, PALE, o));
    const [mx, my, rad] = behind(X + w, y, 34, 62, 27); star(mx, my, rad * (1 + .9 * Math.max(0, Math.sin(clamp((s - 1.5 - i * .5) / .35) * Math.PI))), o * Math.PI + (s < 1.5 ? 0 : notch(t)), o > 0 || s > 1.4 ? MARK : SOFT);
    if (o > 0) { c.save(); c.beginPath(); c.rect(X - 20, y + 4, 1150, 86 * o); c.clip(); const f = fitted(small, 54, pick(1060, 740), "Small", 700); c.font = `700 ${f}px Small`; c.letterSpacing = "-.5px"; const q = c.measureText(small).width; card(X, y + 18, q + 56, 72, 16, MARK); say(small, X + 28, y + 72, f, NIGHT, { font: "Small", weight: 700, tight: -.01 }); c.restore(); } });
  const press = Math.max(0, 1 - Math.abs(s - 1.38) / .12), gone = clamp((s - 1.5) / .2); c.save(); c.translate(BX, BY); c.scale(1 - .08 * press, 1 - .08 * press); card(-165, -48, 330, 96, 48, s > 1.4 ? MARK : INK); say(FILM.card.button[s > 2.95 ? 2 : s > 1.4 ? 1 : 0], 0, 16, 46, s > 1.4 ? NIGHT : WHITE, { align: "center", font: "Small", weight: 700 }); c.restore();
  const m = ease((s - .25) / .85); if (gone < 1) { c.globalAlpha = 1 - gone; pointer(mix(pick(900, 300), BX + 25, m), mix(pick(820, 1500), BY + 14, m) - 60 * Math.sin(m * Math.PI), 1 - .1 * press); c.globalAlpha = 1; } c.restore();
  if (s > 3) under(FILM.card.verdict, pick(1034, 1570), pick(46, 56), WHITE, (s - 3) / .12, true);
}
const lines = []; function legal() { if (lines.length) return; const LEGAL = FILM.pile.text.trim() + " ", many = Math.ceil(17000 / LEGAL.length);  c.font = `500 ${pick(21, 26)}px Small`; c.letterSpacing = "0px"; let line = ""; if (LEGAL.includes("\n")) { const own = FILM.pile.text.split("\n"); while (lines.length < 130) lines.push(...own); return; } for (const w of LEGAL.repeat(many).split(" ")) { if (c.measureText(line + w).width > pick(660, 820)) { lines.push(line); line = ""; } line += w + " "; } }
function count(t) {
  const s = t - CUT.count; if (s >= 2.5) return closer(s - 2.5); paint(PAPER); legal();
  const pay = ease((s - .5) / 1.05), roll = 1900 * out((s - .5) / 1.7) + 60 * Math.max(0, s - 2), rush = (1 - clamp((s - .5) / 1.7)) ** 2; // the small print, pouring past; paler while it is fast, or it flickers
  const [px, py, pw, ph, step] = pick([1090, -20, 740, 1140, 31], [90, 1090, 900, 850, 39]), L = pick(120, 90), D = pick(0, 50); if (s > .5) { c.save(); card(px, py, pw, mix(0, ph, out((s - .5) / .35)), 0, WHITE); c.beginPath(); c.rect(px, py, pw, mix(0, ph, out((s - .5) / .35))); c.clip(); c.font = `500 ${pick(21, 26)}px Small`; c.letterSpacing = "0px"; c.textAlign = "left"; c.fillStyle = blend(PRINT, WHITE, .75 * rush); lines.forEach((l, i) => { const y = py + 80 + i * step - roll * .5; if (y > py - 10 && y < py + ph + 30) c.fillText(l, px + 40, y); }); c.restore(); }
  const own = (w, size, font, weight) => fitted(w, size, pick(930, 900), font, weight); say(FILM.pile.title, L, 190 + D, own(FILM.pile.title, 62), INK, { font: "Small", weight: 600 });
  say(FILM.pile.shown[0], L, 350 + D, 48, LABEL, { font: "Small", weight: 600, a: s / .1 }); say(FILM.pile.shown[1], L, 510 + D, own(FILM.pile.shown[1], 170, "Big", 400), INK, { a: s / .1 });
  if (s > .5) { const n = pay >= 1 ? FILM.pile.hidden[1] : Math.floor(Math.ceil(pay * 14 + .01) / 14 * FILM.pile.hidden[1]); say(FILM.pile.hidden[0], L, 670 + D, 48, LABEL, { font: "Small", weight: 600 }); const w = say(n.toLocaleString("en-US"), L, 850 + D, 200, MARK); if (s > 1.5 && SHAPE.foot === undefined) { const [mx, my, rad] = behind(L + w, 850 + D, 56, 108, 46); star(mx, my, rad * spring((s - 1.5) * 1.6), notch(t), INK); } }
  const nz = own(FILM.pile.note.join(" "), 46); say(FILM.pile.note[0], L, 965 + D, nz, INK, { font: "Small", weight: 600, a: (s - 1.5) / .1 }); const w = c.measureText(FILM.pile.note[0]).width; say(" " + FILM.pile.note[1], L + w, 965 + D, nz, INK, { font: "Small", weight: 600, a: (s - 2) / .1 });
}
function closer(s) { // and one line of it, found
  paint(WHITE); c.save(); c.translate(CX, CY); const z = mix(1.12, 1, out(s / .25)) * (1 + .03 * s); c.scale(z, z); c.translate(-CX, -CY);
  if (TALL) { // every line on two, and the found one lights up one after the other
    const rows = FILM.pile.near.flatMap((l, i) => halves(l).map((r) => [r, i])), k = Math.min(...rows.map(([r]) => fitted(r, 92, 900))), first = rows.findIndex((r) => r[1] === FOUND), size = k * 1.6; rows.forEach(([r, i], j) => { const y = CY + (j - first - .5) * size + k * .33; if (i === FOUND) { c.font = `600 ${k}px Small`; c.letterSpacing = `${-.01 * k}px`; const w = c.measureText(r).width, p = out((s - .5 - .25 * (j - first)) / .3); card(64, y - k * .98, (w + 52) * p, k * 1.4, 18, MARK); } say(r, 90, y, k, i === FOUND ? NIGHT : blend(PRINT, GONE, (s - .5) / .3), { font: "Small", weight: 600 }); }); c.restore(); return;
  }
  c.font = "600 78px Small"; c.letterSpacing = "-.78px"; const w = c.measureText(FILM.pile.near[FOUND]).width, x = 905 - w / 2;
  card(x - 26, 540 - 62, (w + 52) * out((s - .5) / .4), 118, 18, MARK); FILM.pile.near.forEach((l, i) => say(l, x, 565 + (i - FOUND) * 142, 78, i === FOUND ? NIGHT : blend(PRINT, GONE, (s - .5) / .3), { font: "Small", weight: 600 })); c.restore();
}
const FLAKES = Array.from({ length: 900 }, (_, i) => ({ x: hash(i + 1), born: hash(i + 900) ** .8 * 3.4, size: 9 + 24 * hash(i + 1800) ** 2, spin: hash(i + 2700) - .5, far: hash(i + 3600), sway: hash(i + 4500) * 6.3 }));
const ground = (x, k) => SH - 150 + [0, 40, 95][k] - 46 * Math.sin(x / [520, 390, 460][k] + [1.1, 3.4, .2][k]) - 18 * Math.sin(x / [210, 170, 240][k] + k);
function hill(k, lift, color) { c.fillStyle = color; c.beginPath(); c.moveTo(-20, SH + 20); for (let x = -20; x <= SW + 20; x += 20) c.lineTo(x, ground(x, k) - lift - 40 * lift / 260 * Math.sin(x / 300 + 2 + k)); c.lineTo(SW + 20, SH + 20); c.fill(); }
function house(x, y, t, fire = true) { c.save(); c.translate(x, y);
  if (fire) for (let i = 0; i < 4; i++) { const q = (t * .55 + i / 4) % 1; c.globalAlpha = .55 * (1 - q); c.fillStyle = WHITE; c.beginPath(); c.arc(72 + 30 * Math.sin(q * 4 + i) * q, -262 - q * 120, 10 + 22 * q, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = INK; c.fillRect(52, -245, 38, 110); c.fillStyle = "#f7efe2"; c.fillRect(-110, -130, 220, 170); c.fillStyle = MARK; c.beginPath(); c.moveTo(-145, -122); c.lineTo(0, -228); c.lineTo(145, -122); c.fill();
  c.fillStyle = INK; c.fillRect(-74, -70, 50, 110); c.fillStyle = "#ffc24a"; c.fillRect(14, -88, 62, 54); c.fillStyle = "#f7efe2"; c.fillRect(42, -88, 6, 54); c.fillRect(14, -64, 62, 6); c.restore(); }
function bed(x, y, t, sleeps) { c.save(); c.translate(x, y); c.scale(1.2, 1.2);
  if (sleeps) for (let i = 0; i < 3; i++) { const q = (t * .4 + i / 3) % 1; say("z", 92 + 26 * Math.sin(q * 4 + i) * q + 20 * q, -118 - q * 105, 30 + 34 * q, WHITE, { a: Math.min(1, q * 8) * (1 - q) }); }
  c.fillStyle = INK; for (const [a, b, w, h] of [[118, -120, 18, 150], [-146, -78, 18, 108], [-140, -22, 270, 18]]) { c.beginPath(); c.roundRect(a, b, w, h, 6); c.fill(); }
  card(-128, -48, 246, 28, 8, "#f7efe2"); card(50, -72, 66, 30, 14, WHITE);
  c.fillStyle = "#f0b48c"; c.beginPath(); c.arc(74, -82, 23, 0, 7); c.fill(); c.fillStyle = INK; c.beginPath(); c.arc(74, -84, 25, Math.PI * .98, Math.PI * 2.12); c.fill(); // somebody, asleep
  c.fillStyle = "#ffc24a"; c.beginPath(); c.moveTo(-130, -26); c.lineTo(-130, -58); c.bezierCurveTo(-120, -92, -84, -84, -60, -76); c.bezierCurveTo(-20, -98, 26, -92, 52, -66); c.lineTo(56, -26); c.closePath(); c.fill(); c.restore(); }
const PLACES = { house, bed };
// Instead of snow it can pour: the water comes up over the house, and a paper boat floats.
const FALL = COLOUR.falling, FLOOD = FILM.weather === "flood", DEEP = [blend(COLOUR.sky, NIGHT, .35), blend(COLOUR.sky, NIGHT, .55)];
function water(k, t, high) { const line = (x) => SH + 50 + 30 * k - high + 13 * Math.sin(x / [150, 190][k] + t * [2.1, -2.6][k]) + 6 * Math.sin(x / 67 - t * 3 + k); return [line, () => { c.fillStyle = DEEP[k]; c.beginPath(); c.moveTo(-20, SH + 520); for (let x = -20; x <= SW + 20; x += 20) c.lineTo(x, line(x)); c.lineTo(SW + 20, SH + 520); c.fill(); }]; }
function boat(x, y, tilt) { c.save(); c.translate(x, y); c.rotate(tilt); for (const [color, ...p] of [[WHITE, -62, -58, 0, -168, 62, -58], [PALE, 0, -168, 62, -58, 0, -58], [WHITE, -150, -84, 150, -84, 88, 10, -88, 10], [GONE, -150, -84, 0, -52, 150, -84, 88, 10, -88, 10]]) { c.fillStyle = color; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); } c.restore(); }
function snow(t) {
  const s = t - CUT.snow, g = s - 1, dark = ease(g / 1.6); paint(blend(PAPER, COLOUR.sky, dark)); const size = mix(196, 168, ease(g / .7)) * FIT.saying, y = mix(pick(600, 1000), pick(330, 640), ease(g / .8)), AWAY = pick(1330, 720);
  const lift = FLOOD ? 0 : 172 * ease((g - .5) / 2.7), high = 450 * ease((g - .5) / 2.7), up = 420 * (1 - out((g - .1) / .6));
  if (g > .1) { c.save(); c.translate(0, up); hill(0, lift * .8, COLOUR.hills[0]); PLACES[FILM.place](AWAY, ground(AWAY, 1) + 8, t, !FLOOD || high < 330); hill(1, lift, COLOUR.hills[1]); hill(2, lift * .75, COLOUR.hills[2]); c.restore(); }
  const [far, back] = water(0, t, high - up), [near, front] = water(1, t, high - up); if (FLOOD && g > .1) { back(); const bx = pick(620, 300) + 60 * ease((g - 1) / 2.5); boat(bx, Math.min(ground(bx, 2) + up, far(bx) + 34), .06 * Math.sin(t * 2.6) * clamp((g - 1.4) / .5)); front(); }
  const typed = clamp(Math.floor((s - .75) / .083), 0, SNOW[1].length); c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const told = SNOW[1].slice(0, typed), stands = SHAPE.foot !== undefined, room = stands ? 50 * 1.4 * size / 196 : 0, [above, line] = TALL ? halves(SNOW[0]) : ["", SNOW[0]], first = c.measureText(line).width, whole = (stands ? first + room + c.measureText(told).width : c.measureText(line + told).width), x = CX - whole / 2;
  const [sx, sy, rad] = behind(x + (stands ? first : whole), y, 62, size * .66, 50); if (typed < 1 || stands) star(sx, sy, rad, notch(t)); // it stands here until the word pushes it off, or stays, as the comma of the saying
  FLAKES.forEach((f, i) => { const u = g + .15 - f.born * (i < 60 ? .35 : 1); if (u < 0) return; const first = i < 60, deep = mix(.55, 1, f.far), x0 = first ? sx - 40 + (f.x - .5) * 120 : f.x * (SW + 80) - 40, y0 = first ? sy : -50;
    const px = x0 + (first ? (f.x - .5) * pick(1500, 900) * out(u / 1.6) : 0) + 34 * Math.sin(u * 1.7 + f.sway), py = y0 + (first ? -170 * Math.sin(clamp(u / .7) * Math.PI) : 0) + (FLOOD ? 460 * u + 130 * u * u : 330 * u + 60 * u * u) * deep * pick(1, 1.5); if (py > ground(px, f.far > .5 ? 2 : 0) - lift * .8 + up + 20 || FLOOD && py > far(px)) return;
    star(px, py, first ? f.size + 10 : f.size * deep, FLOOD ? .3 * Math.sin(f.sway) : u * f.spin * 5 + f.sway, first ? blend(MARK, FALL, (u - .35) / .8) : FALL, first ? 1 : pick(.95, .5)); });
  if (above) say(above, CX, y - size * 1.12, size, INK, { align: "center" }); if (stands) { say(line, x, y, size, INK); say(told, x + first + room, y, size, INK); } else say(line + told, x, y, size, INK);
  if (s < 1.4 && (typed || Math.floor(s * 4) % 2 === 0)) { c.fillStyle = INK; c.fillRect(x + whole + 6, y - size * .72, 8, size * .9); }
}
function end(t) {
  paint(NIGHT); const s = t - CUT.end; field(t, COLOUR.wall[1], s / .8 + .1, pick(360, 380)); const g = mix(.85, 1, spring(s * 2)) + .012 * s; c.save(); c.translate(CX, pick(545, 920)); c.scale(g, g); if (LOGO) { const z = Math.min(pick(1000, 760) / logo.width, pick(230, 260) / logo.height); c.drawImage(logo, -logo.width * z / 2, 60 - logo.height * z, logo.width * z, logo.height * z); } else { const k = FIT.name / 262, w = say(FILM.name, -30 * k, 36, FIT.name, PAPER, { align: "center" }); const [mx, my, rad] = behind(w / 2 - 30 * k, 36, 38 * k, 154 * k, 56 * k); star(mx, my, rad * (1 + .5 * Math.max(0, Math.sin(clamp((s - 2) / .3) * Math.PI))), notch(t), MARK); } c.restore();
  under(FILM.short, pick(735, 1060), 60, PAPER, (s - .5) / .12, true); under(FILM.last, pick(815, 1145), 46, MARK, (s - 2) / .08, true);
}
// Large words are set as large as fits, the others have a longest length: too long stops the film and says which.
const FIT = {};
function tooWide() {
  const long = [], width = (w, size, font = "Small", weight = 600) => say(w, 0, 0, size, INK, { font, weight, a: 0 }), fits = (what, w, size, most, font, weight) => { const is = width(w, size, font, weight); if (is > most) long.push(`${what}: ${Math.round(is)} wide, ${most} fit`); };
  const { opening: o, card: k, pile: p } = FILM, shrink = (what, size, least, most, is) => { const got = Math.min(size, Math.floor(size * most / is)); if (got < least) long.push(`${what}: ${Math.round(is)} wide, ${Math.round(most * size / least)} fit`); return got; };
  if (!["snow", "flood"].includes(FILM.weather)) long.push("weather: snow or flood"); if (!PLACES[FILM.place]) long.push("place: house or bed");
  if (!SHAPE) long.push(`mark: one of ${Object.keys(MARKS).join(", ")}`);
  if (TALL) { // here everything that is too long gets smaller by itself
    const w = (s, size) => width(s, size, "Big", 400), a = halves(FILM.saying[0]); FIT.open = Math.min(150, 150 * 900 / Math.max(w(o[0], 150), w((o[1] + o[2]).trim(), 150), w(o[3], 150) + 110)); FIT.name = Math.min(262, 262 * 860 / (w(FILM.name, 262) + 90)); FIT.saying = Math.min(1, 890 / Math.max(w(a[0], 196), w(a.at(-1), 196) + 110, w(a.at(-1) + FILM.saying[1], 168)));
  } else { FIT.open = shrink("opening", 158, 120, 1610, Math.max(width(o[0] + o[1], 158, "Big", 400), width(o[2] + o[3], 158, "Big", 400) + 100));
  FIT.name = shrink("name", 262, 150, 1560, width(FILM.name, 262, "Big", 400)); FIT.saying = shrink("saying", 196, 140, 1740, Math.max(width(FILM.saying[0], 196, "Big", 400) + 110, width(FILM.saying.join(""), 168, "Big", 400))) / 196;
  fits("tagline", FILM.tagline, 60, 1640); fits("short", FILM.short, 60, 1400); fits("last", FILM.last, 46, 1400);
  if (k.lines.length !== 3) long.push("card.lines: there are three"); k.lines.forEach(([a, b], i) => { fits(`card line ${i + 1}`, a, 100, 1050, "Big", 400); fits(`card line ${i + 1}, small`, b, 54, 1060, "Small", 700); }); fits("card.title", k.title, 40, 740); k.button.forEach((b) => fits(`card.button "${b}"`, b, 46, 270, "Small", 700)); fits("card.verdict", k.verdict, 46, 1700);
  fits("pile.title", p.title, 62, 930); fits("pile.shown", p.shown[0], 48, 930); fits("pile.shown", p.shown[1], 170, 930, "Big", 400); fits("pile.hidden", p.hidden[0], 48, 930); fits("pile.hidden", p.hidden[1].toLocaleString("en-US"), 200, 830, "Big", 400); fits("pile.note", p.note.join(" "), 46, 930);
  }
  if (p.near.length !== 7) long.push("pile.near: seven lines, the fourth is the find"); if (!TALL) fits("pile.near, line 4", p.near[FOUND], 78, 1560); const left = 905 - width(p.near[FOUND], 78) / 2; p.near.forEach((l, i) => { if (!TALL && i !== FOUND) fits(`pile.near, line ${i + 1}`, l, 78, Math.round(1960 - left)); });
  if (long.length) throw new Error(`words.js: ${long.join("; ")}`);
}
stage.draw(async (t) => { await ready; if (!FIT.open) tooWide(); c.setTransform(1, 0, 0, 1, 0, 0); t += 1e-4; (t < CUT.title ? opening : t < CUT.app ? title : t < CUT.count ? app : t < CUT.snow ? count : t < CUT.end ? snow : end)(t); });
