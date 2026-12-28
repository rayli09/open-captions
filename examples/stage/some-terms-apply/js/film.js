// ---------------------------------------------------------------- the times
// The words and the colours are in `words.js`. Two beats a second. Every shot starts and every joke lands on a beat.
const BEAT = .5, CUT = { title: 5.5, app: 8.5, count: 12.5, snow: 16.5, end: 21 }, SNOW = FILM.saying, FOUND = 3, COLOUR = FILM.colours;

// ---------------------------------------------------------------- tools
const { paper: PAPER, ink: INK, mark: MARK, night: NIGHT } = COLOUR, [SOFT, PALE, LABEL, PRINT, GONE] = COLOUR.greys, WHITE = "#ffffff";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (p) => (p = clamp(p), p * p * (3 - 2 * p));
const out = (p) => 1 - (1 - clamp(p)) ** 3, spring = (p) => p <= 0 ? 0 : 1 - Math.exp(-6.5 * p) * Math.cos(11 * p), hash = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
const c = document.getElementById("film").getContext("2d");
const ready = Promise.all(["100px Big", "500 40px Small", "700 40px Small"].map((f) => document.fonts.load(f)));
const blend = (a, b, p) => { const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), A = n(a), B = n(b); return `rgb(${A.map((v, i) => Math.round(mix(v, B[i], clamp(p)))).join()})`; };
const paint = (k) => { c.fillStyle = k; c.fillRect(-10, -10, 1940, 1100); };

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
  for (let j = -1; j < 8; j++) for (let i = -1; i < 13; i++) { const x = i * 170 + (j % 2 ? 85 : 0) + 10, y = j * 152 + 15, d = Math.hypot((x - 960) / 2.35, y - 540), s = clamp((d - hole) / 150) * out(grow * 2.4 - d / 900); star(x, y, 74 * s, notch(t) * ((i + j) % 2 ? 1 : -1), color); }
}
function pointer(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(3 * s, 3 * s); c.beginPath(); for (const [a, b] of [[0, 0], [0, 23], [5.4, 18], [9, 26], [12.6, 24.4], [9.2, 16.6], [16.4, 16.2]]) c.lineTo(a, b); c.closePath(); c.fillStyle = NIGHT; c.strokeStyle = WHITE; c.lineWidth = 1.7; c.lineJoin = "round"; c.stroke(); c.fill(); c.restore(); }
function card(x, y, w, h, r, color) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// ---------------------------------------------------------------- the shots
function opening(t) {
  paint(PAPER); const two = out((t - 1) / .3), size = FIT.open, x = mix(400, 190, two), y = mix(590, 505, two), rise = (at) => 30 * (1 - out((t - at) / .3));
  c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const [a, , b, d] = FILM.opening.map((w) => c.measureText(w).width), [sx, sy, rad] = behind(x + b + d, y + 190, 48, 104, 47), turn = notch(Math.min(t, 4.45)), still = Math.round(4.45 / BEAT) * Math.PI / 6, tip = SHAPE.into[0] + (SHAPE.spin ? still : .22 * Math.sin(still * 3)), deep = rad * SHAPE.into[1]; // into a petal, not the middle: once it is orange it stays orange
  const p = clamp((t - 4.5) / 1), z = Math.exp(5.9 * p ** 2.1) * (1 + .035 * clamp((t - 2.5) / 2)), pull = ease(p * 1.6), gone = 1 - clamp((p - .02) / .3);
  c.save(); c.translate(960, 540); c.scale(z, z); c.translate(-mix(960, sx + deep * Math.cos(tip), pull), -mix(540, sy + deep * Math.sin(tip), pull));
  say(FILM.opening[0], x, y, size, INK, { a: gone }); say(FILM.opening[1], x + a, y, size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(FILM.opening[2], x, y + 190 + rise(1), size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(FILM.opening[3], x + b, y + 190 + rise(2), size, INK, { a: Math.min(gone, (t - 2) / .12) });
  if (t > 3) star(sx, sy, rad * spring((t - 3) * 1.6), turn, MARK); c.restore();
}
function title(t) {
  paint(MARK); const s = t - CUT.title; field(t, COLOUR.wall[0], s / .8 + .1, 330);
  const g = mix(.94, 1, out(s / .3)) + .012 * s; c.save(); c.translate(960, 560); c.scale(g, g); const w = say(FILM.name, -30, 36, FIT.name, INK, { align: "center" }); const [mx, my, rad] = behind(w / 2 - 30, 36, 38, 154, 56); star(mx, my, rad, notch(t), PAPER); c.restore();
  say(FILM.tagline, 960, 745, 60, INK, { align: "center", font: "Small", weight: 600, a: (s - .5) / .15 });
}
function app(t) {
  const s = t - CUT.app, open = FILM.card.lines.map((_, i) => out((s - 1.5 - i * .5) / .22)), near = ease((s - .9) / .5) - .55 * ease((s - 3) / .4); paint(NIGHT);
  c.save(); c.translate(960, 540); const z = 1 + .13 * near; c.scale(z, z); c.translate(-960, -540 + 10 * near); c.translate(0, 60 * (1 - out(s / .3)));
  card(330, 96, 1260, 860, 44, WHITE); say(FILM.card.title, 420, 200, 40, SOFT, { font: "Small", weight: 600 });
  FILM.card.lines.forEach(([big, small], i) => { const y = 345 + i * 218, o = open[i]; const w = say(big, 420, y, 100, blend(INK, PALE, o));
    const [mx, my, rad] = behind(420 + w, y, 34, 62, 27); star(mx, my, rad * (1 + .9 * Math.max(0, Math.sin(clamp((s - 1.5 - i * .5) / .35) * Math.PI))), o * Math.PI + (s < 1.5 ? 0 : notch(t)), o > 0 || s > 1.4 ? MARK : SOFT);
    if (o > 0) { c.save(); c.beginPath(); c.rect(400, y + 4, 1150, 86 * o); c.clip(); c.font = "700 54px Small"; c.letterSpacing = "-.5px"; const q = c.measureText(small).width; card(420, y + 18, q + 56, 72, 16, MARK); say(small, 448, y + 72, 54, NIGHT, { font: "Small", weight: 700, tight: -.01 }); c.restore(); } });
  const press = Math.max(0, 1 - Math.abs(s - 1.38) / .12), gone = clamp((s - 1.5) / .2); c.save(); c.translate(1375, 186); c.scale(1 - .08 * press, 1 - .08 * press); card(-165, -48, 330, 96, 48, s > 1.4 ? MARK : INK); say(FILM.card.button[s > 2.95 ? 2 : s > 1.4 ? 1 : 0], 0, 16, 46, s > 1.4 ? NIGHT : WHITE, { align: "center", font: "Small", weight: 700 }); c.restore();
  const m = ease((s - .25) / .85); if (gone < 1) { c.globalAlpha = 1 - gone; pointer(mix(900, 1400, m), mix(820, 200, m) - 60 * Math.sin(m * Math.PI), 1 - .1 * press); c.globalAlpha = 1; } c.restore();
  if (s > 3) say(FILM.card.verdict, 960, 1034, 46, WHITE, { align: "center", font: "Small", weight: 600, a: (s - 3) / .12 });
}
const lines = []; function legal() { if (lines.length) return; const LEGAL = FILM.pile.text.trim() + " ", many = Math.ceil(17000 / LEGAL.length);  c.font = "500 21px Small"; c.letterSpacing = "0px"; let line = ""; if (LEGAL.includes("\n")) { const own = FILM.pile.text.split("\n"); while (lines.length < 130) lines.push(...own); return; } for (const w of LEGAL.repeat(many).split(" ")) { if (c.measureText(line + w).width > 660) { lines.push(line); line = ""; } line += w + " "; } }
function count(t) {
  const s = t - CUT.count; if (s >= 2.5) return closer(s - 2.5); paint(PAPER); legal();
  const pay = ease((s - .5) / 1.05), roll = 1900 * out((s - .5) / 1.7) + 60 * Math.max(0, s - 2), rush = (1 - clamp((s - .5) / 1.7)) ** 2; // the small print, pouring past; paler while it is fast, or it flickers
  if (s > .5) { c.save(); card(1090, -20, 740, mix(0, 1140, out((s - .5) / .35)), 0, WHITE); c.beginPath(); c.rect(1090, -20, 740, mix(0, 1140, out((s - .5) / .35))); c.clip(); c.font = "500 21px Small"; c.letterSpacing = "0px"; c.textAlign = "left"; c.fillStyle = blend(PRINT, WHITE, .75 * rush); lines.forEach((l, i) => { const y = 60 + i * 31 - roll * .5; if (y > -30 && y < 1110) c.fillText(l, 1130, y); }); c.restore(); }
  say(FILM.pile.title, 120, 190, 62, INK, { font: "Small", weight: 600 });
  say(FILM.pile.shown[0], 120, 350, 48, LABEL, { font: "Small", weight: 600, a: s / .1 }); say(FILM.pile.shown[1], 120, 510, 170, INK, { a: s / .1 });
  if (s > .5) { const n = pay >= 1 ? FILM.pile.hidden[1] : Math.floor(Math.ceil(pay * 14 + .01) / 14 * FILM.pile.hidden[1]); say(FILM.pile.hidden[0], 120, 670, 48, LABEL, { font: "Small", weight: 600 }); const w = say(n.toLocaleString("en-US"), 120, 850, 200, MARK); if (s > 1.5 && SHAPE.foot === undefined) { const [mx, my, rad] = behind(120 + w, 850, 56, 108, 46); star(mx, my, rad * spring((s - 1.5) * 1.6), notch(t), INK); } }
  say(FILM.pile.note[0], 120, 965, 46, INK, { font: "Small", weight: 600, a: (s - 1.5) / .1 }); const w = c.measureText(FILM.pile.note[0]).width; say(" " + FILM.pile.note[1], 120 + w, 965, 46, INK, { font: "Small", weight: 600, a: (s - 2) / .1 });
}
function closer(s) { // and one line of it, found
  paint(WHITE); c.save(); c.translate(960, 540); const z = mix(1.12, 1, out(s / .25)) * (1 + .03 * s); c.scale(z, z); c.translate(-960, -540); c.font = "600 78px Small"; c.letterSpacing = "-.78px"; const w = c.measureText(FILM.pile.near[FOUND]).width, x = 905 - w / 2;
  card(x - 26, 540 - 62, (w + 52) * out((s - .5) / .4), 118, 18, MARK); FILM.pile.near.forEach((l, i) => say(l, x, 565 + (i - FOUND) * 142, 78, i === FOUND ? NIGHT : blend(PRINT, GONE, (s - .5) / .3), { font: "Small", weight: 600 })); c.restore();
}
const FLAKES = Array.from({ length: 900 }, (_, i) => ({ x: hash(i + 1), born: hash(i + 900) ** .8 * 3.4, size: 9 + 24 * hash(i + 1800) ** 2, spin: hash(i + 2700) - .5, far: hash(i + 3600), sway: hash(i + 4500) * 6.3 }));
const ground = (x, k) => 930 + [0, 40, 95][k] - 46 * Math.sin(x / [520, 390, 460][k] + [1.1, 3.4, .2][k]) - 18 * Math.sin(x / [210, 170, 240][k] + k);
function hill(k, lift, color) { c.fillStyle = color; c.beginPath(); c.moveTo(-20, 1100); for (let x = -20; x <= 1940; x += 20) c.lineTo(x, ground(x, k) - lift - 40 * lift / 260 * Math.sin(x / 300 + 2 + k)); c.lineTo(1940, 1100); c.fill(); }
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
function water(k, t, high) { const line = (x) => 1130 + 30 * k - high + 13 * Math.sin(x / [150, 190][k] + t * [2.1, -2.6][k]) + 6 * Math.sin(x / 67 - t * 3 + k); return [line, () => { c.fillStyle = DEEP[k]; c.beginPath(); c.moveTo(-20, 1600); for (let x = -20; x <= 1940; x += 20) c.lineTo(x, line(x)); c.lineTo(1940, 1600); c.fill(); }]; }
function boat(x, y, tilt) { c.save(); c.translate(x, y); c.rotate(tilt); for (const [color, ...p] of [[WHITE, -62, -58, 0, -168, 62, -58], [PALE, 0, -168, 62, -58, 0, -58], [WHITE, -150, -84, 150, -84, 88, 10, -88, 10], [GONE, -150, -84, 0, -52, 150, -84, 88, 10, -88, 10]]) { c.fillStyle = color; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); } c.restore(); }
function snow(t) {
  const s = t - CUT.snow, g = s - 1, dark = ease(g / 1.6); paint(blend(PAPER, COLOUR.sky, dark)); const size = mix(196, 168, ease(g / .7)) * FIT.saying, y = mix(600, 330, ease(g / .8));
  const lift = FLOOD ? 0 : 172 * ease((g - .5) / 2.7), high = 450 * ease((g - .5) / 2.7), up = 420 * (1 - out((g - .1) / .6));
  if (g > .1) { c.save(); c.translate(0, up); hill(0, lift * .8, COLOUR.hills[0]); PLACES[FILM.place](1330, ground(1330, 1) + 8, t, !FLOOD || high < 330); hill(1, lift, COLOUR.hills[1]); hill(2, lift * .75, COLOUR.hills[2]); c.restore(); }
  const [far, back] = water(0, t, high - up), [near, front] = water(1, t, high - up); if (FLOOD && g > .1) { back(); const bx = 620 + 60 * ease((g - 1) / 2.5); boat(bx, Math.min(ground(bx, 2) + up, far(bx) + 34), .06 * Math.sin(t * 2.6) * clamp((g - 1.4) / .5)); front(); }
  const typed = clamp(Math.floor((s - .75) / .083), 0, SNOW[1].length); c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const told = SNOW[1].slice(0, typed), stands = SHAPE.foot !== undefined, room = stands ? 50 * 1.4 * size / 196 : 0, first = c.measureText(SNOW[0]).width, whole = (stands ? first + room + c.measureText(told).width : c.measureText(SNOW[0] + told).width), x = 960 - whole / 2;
  const [sx, sy, rad] = behind(x + (stands ? first : whole), y, 62, size * .66, 50); if (typed < 1 || stands) star(sx, sy, rad, notch(t)); // it stands here until the word pushes it off, or stays, as the comma of the saying
  FLAKES.forEach((f, i) => { const u = g + .15 - f.born * (i < 60 ? .35 : 1); if (u < 0) return; const first = i < 60, deep = mix(.55, 1, f.far), x0 = first ? sx - 40 + (f.x - .5) * 120 : f.x * 2000 - 40, y0 = first ? sy : -50;
    const px = x0 + (first ? (f.x - .5) * 1500 * out(u / 1.6) : 0) + 34 * Math.sin(u * 1.7 + f.sway), py = y0 + (first ? -170 * Math.sin(clamp(u / .7) * Math.PI) : 0) + (FLOOD ? 460 * u + 130 * u * u : 330 * u + 60 * u * u) * deep; if (py > ground(px, f.far > .5 ? 2 : 0) - lift * .8 + up + 20 || FLOOD && py > far(px)) return;
    star(px, py, first ? f.size + 10 : f.size * deep, FLOOD ? .3 * Math.sin(f.sway) : u * f.spin * 5 + f.sway, first ? blend(MARK, FALL, (u - .35) / .8) : FALL, first ? 1 : .95); });
  if (stands) { say(SNOW[0], x, y, size, INK); say(told, x + first + room, y, size, INK); } else say(SNOW[0] + told, x, y, size, INK);
  if (s < 1.4 && (typed || Math.floor(s * 4) % 2 === 0)) { c.fillStyle = INK; c.fillRect(x + whole + 6, y - size * .72, 8, size * .9); }
}
function end(t) {
  paint(NIGHT); const s = t - CUT.end; field(t, COLOUR.wall[1], s / .8 + .1, 360); const g = mix(.85, 1, spring(s * 2)) + .012 * s; c.save(); c.translate(960, 545); c.scale(g, g); const w = say(FILM.name, -30, 36, FIT.name, PAPER, { align: "center" }); const [mx, my, rad] = behind(w / 2 - 30, 36, 38, 154, 56); star(mx, my, rad * (1 + .5 * Math.max(0, Math.sin(clamp((s - 2) / .3) * Math.PI))), notch(t), MARK); c.restore();
  say(FILM.short, 960, 735, 60, PAPER, { align: "center", font: "Small", weight: 600, a: (s - .5) / .12 }); say(FILM.last, 960, 815, 46, MARK, { align: "center", font: "Small", weight: 600, a: (s - 2) / .08 });
}
// Large words are set as large as fits, the others have a longest length: too long stops the film and says which.
const FIT = {};
function tooWide() {
  const long = [], width = (w, size, font = "Small", weight = 600) => say(w, 0, 0, size, INK, { font, weight, a: 0 }), fits = (what, w, size, most, font, weight) => { const is = width(w, size, font, weight); if (is > most) long.push(`${what}: ${Math.round(is)} wide, ${most} fit`); };
  const { opening: o, card: k, pile: p } = FILM, shrink = (what, size, least, most, is) => { const got = Math.min(size, Math.floor(size * most / is)); if (got < least) long.push(`${what}: ${Math.round(is)} wide, ${Math.round(most * size / least)} fit`); return got; };
  if (!["snow", "flood"].includes(FILM.weather)) long.push("weather: snow or flood"); if (!PLACES[FILM.place]) long.push("place: house or bed");
  if (!SHAPE) long.push(`mark: one of ${Object.keys(MARKS).join(", ")}`);
  FIT.open = shrink("opening", 158, 120, 1610, Math.max(width(o[0] + o[1], 158, "Big", 400), width(o[2] + o[3], 158, "Big", 400) + 100));
  FIT.name = shrink("name", 262, 150, 1560, width(FILM.name, 262, "Big", 400)); FIT.saying = shrink("saying", 196, 140, 1740, Math.max(width(FILM.saying[0], 196, "Big", 400) + 110, width(FILM.saying.join(""), 168, "Big", 400))) / 196;
  fits("tagline", FILM.tagline, 60, 1640); fits("short", FILM.short, 60, 1400); fits("last", FILM.last, 46, 1400);
  if (k.lines.length !== 3) long.push("card.lines: there are three"); k.lines.forEach(([a, b], i) => { fits(`card line ${i + 1}`, a, 100, 1050, "Big", 400); fits(`card line ${i + 1}, small`, b, 54, 1060, "Small", 700); }); fits("card.title", k.title, 40, 740); k.button.forEach((b) => fits(`card.button "${b}"`, b, 46, 270, "Small", 700)); fits("card.verdict", k.verdict, 46, 1700);
  fits("pile.title", p.title, 62, 930); fits("pile.shown", p.shown[0], 48, 930); fits("pile.shown", p.shown[1], 170, 930, "Big", 400); fits("pile.hidden", p.hidden[0], 48, 930); fits("pile.hidden", p.hidden[1].toLocaleString("en-US"), 200, 830, "Big", 400); fits("pile.note", p.note.join(" "), 46, 930);
  if (p.near.length !== 7) long.push("pile.near: seven lines, the fourth is the find"); fits("pile.near, line 4", p.near[FOUND], 78, 1560); const left = 905 - width(p.near[FOUND], 78) / 2; p.near.forEach((l, i) => { if (i !== FOUND) fits(`pile.near, line ${i + 1}`, l, 78, Math.round(1960 - left)); });
  if (long.length) throw new Error(`words.js: ${long.join("; ")}`);
}
stage.draw(async (t) => { await ready; if (!FIT.open) tooWide(); c.setTransform(1, 0, 0, 1, 0, 0); t += 1e-4; (t < CUT.title ? opening : t < CUT.app ? title : t < CUT.count ? app : t < CUT.snow ? count : t < CUT.end ? snow : end)(t); });
