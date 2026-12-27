// ---------------------------------------------------------------- the words
// Two beats a second. Every shot starts and every joke lands on a beat.
const NAME = "Supposedly", BEAT = .5;
const OPEN = ["We made an app", " that", "reads ", "the fine print."], TAGLINE = "Reads the fine print, so you don’t have to.";
const OFFER = [["Free forever", "until the 14th"], ["Unlimited data", "up to two photos"], ["Cancel any time", "in person, by fax"]];
const COUNT = 11206, SNOW = ["Don’t get snowed", " in."], LAST = "*Really.";
const CUT = { title: 5.5, app: 8.5, count: 12.5, snow: 16.5, end: 21 };
const LEGAL = "The word “forever” means a period chosen by us. “Unlimited” has limits, listed on page 61, which is missing. You may cancel on any day that ends in a full moon. By reading this you agree to have read it. By not reading this you agree as well. Our support team is a drawing of a phone. Prices may go up, and up. The first month is free, the second month is two months long. ";

const CLOSE = ["may be listed on page 61, which is missing.", "Prices may go up, and up. The first month is", "free, the second month is two months long.", "Our support team is a drawing of a phone.", "By reading this you agree to have read it. By", "not reading this you agree as well. You may", "cancel on any day that ends in a full moon."], FOUND = 3;

// ---------------------------------------------------------------- tools
const PAPER = "#d3e3f3", INK = "#13204a", MARK = "#ff5a1f", NIGHT = "#101a3c", WHITE = "#ffffff";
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
// The whole film is this one shape: six petals, narrow in the middle and round at the ends.
function star(x, y, r, turn = 0, color = MARK, a = 1) {
  if (r <= 0 || a <= 0) return; c.save(); c.translate(x, y); c.rotate(turn); c.scale(r, r); c.globalAlpha = clamp(a); c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3, s = Math.sin(q), k = Math.cos(q), at = (u, v) => [u * k - v * s, u * s + v * k]; c.moveTo(...at(0, -.09)); c.lineTo(...at(.76, -.22)); c.bezierCurveTo(...at(1.07, -.24), ...at(1.07, .24), ...at(.76, .22)); c.lineTo(...at(0, .09)); }
  c.fill(); c.beginPath(); c.arc(0, 0, .17, 0, 7); c.fill(); c.restore();
}
// Turns a notch on every beat, like something wound up.
const notch = (t) => (Math.floor(t / BEAT) + spring((t % BEAT) / BEAT)) * Math.PI / 6;
function field(t, color, grow, hole) { // a wall of asterisks, except where the words are
  for (let j = -1; j < 8; j++) for (let i = -1; i < 13; i++) { const x = i * 170 + (j % 2 ? 85 : 0) + 10, y = j * 152 + 15, d = Math.hypot((x - 960) / 2.35, y - 540), s = clamp((d - hole) / 150) * out(grow * 2.4 - d / 900); star(x, y, 74 * s, notch(t) * ((i + j) % 2 ? 1 : -1), color); }
}
function pointer(x, y, s = 1) { c.save(); c.translate(x, y); c.scale(3 * s, 3 * s); c.beginPath(); for (const [a, b] of [[0, 0], [0, 23], [5.4, 18], [9, 26], [12.6, 24.4], [9.2, 16.6], [16.4, 16.2]]) c.lineTo(a, b); c.closePath(); c.fillStyle = NIGHT; c.strokeStyle = WHITE; c.lineWidth = 1.7; c.lineJoin = "round"; c.stroke(); c.fill(); c.restore(); }
function card(x, y, w, h, r, color) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

// ---------------------------------------------------------------- the shots
function opening(t) {
  paint(PAPER); const two = out((t - 1) / .3), size = 158, x = mix(400, 190, two), y = mix(590, 505, two), rise = (at) => 30 * (1 - out((t - at) / .3));
  c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const [a, , b, d] = OPEN.map((w) => c.measureText(w).width), sx = x + b + d + 48, sy = y + 190 - 104, turn = notch(Math.min(t, 4.45)), tip = Math.round(4.45 / BEAT) * Math.PI / 6 + Math.PI / 3; // into a petal, not the middle: once it is orange it stays orange
  const p = clamp((t - 4.5) / 1), z = Math.exp(5.9 * p ** 2.1) * (1 + .035 * clamp((t - 2.5) / 2)), pull = ease(p * 1.6), gone = 1 - clamp((p - .02) / .3);
  c.save(); c.translate(960, 540); c.scale(z, z); c.translate(-mix(960, sx + 29 * Math.cos(tip), pull), -mix(540, sy + 29 * Math.sin(tip), pull));
  say(OPEN[0], x, y, size, INK, { a: gone }); say(OPEN[1], x + a, y, size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(OPEN[2], x, y + 190 + rise(1), size, INK, { a: Math.min(gone, (t - 1) / .12) }); say(OPEN[3], x + b, y + 190 + rise(2), size, INK, { a: Math.min(gone, (t - 2) / .12) });
  if (t > 3) star(sx, sy, 47 * spring((t - 3) * 1.6), turn, MARK); c.restore();
}
function title(t) {
  paint(MARK); const s = t - CUT.title; field(t, "#f2470b", s / .8 + .1, 330);
  const g = mix(.94, 1, out(s / .3)) + .012 * s; c.save(); c.translate(960, 560); c.scale(g, g); const w = say(NAME, -30, 36, 262, INK, { align: "center" }); star(w / 2 + 8, -118, 56, notch(t), PAPER); c.restore();
  say(TAGLINE, 960, 745, 60, INK, { align: "center", font: "Small", weight: 600, a: (s - .5) / .15 });
}
function app(t) {
  const s = t - CUT.app, open = OFFER.map((_, i) => out((s - 1.5 - i * .5) / .22)), near = ease((s - .9) / .5) - .55 * ease((s - 3) / .4); paint(NIGHT);
  c.save(); c.translate(960, 540); const z = 1 + .13 * near; c.scale(z, z); c.translate(-960, -540 + 10 * near); c.translate(0, 60 * (1 - out(s / .3)));
  card(330, 96, 1260, 860, 44, WHITE); say("Your new phone plan", 420, 200, 40, "#7a86a8", { font: "Small", weight: 600 });
  OFFER.forEach(([big, small], i) => { const y = 345 + i * 218, o = open[i]; const w = say(big, 420, y, 100, blend(INK, "#a9b4cd", o));
    star(420 + w + 34, y - 62, 27 * (1 + .9 * Math.max(0, Math.sin(clamp((s - 1.5 - i * .5) / .35) * Math.PI))), o * Math.PI + (s < 1.5 ? 0 : notch(t)), o > 0 || s > 1.4 ? MARK : "#7a86a8");
    if (o > 0) { c.save(); c.beginPath(); c.rect(400, y + 4, 1150, 86 * o); c.clip(); c.font = "700 54px Small"; c.letterSpacing = "-.5px"; const q = c.measureText(small).width; card(420, y + 18, q + 56, 72, 16, MARK); say(small, 448, y + 72, 54, NIGHT, { font: "Small", weight: 700, tight: -.01 }); c.restore(); } });
  const press = Math.max(0, 1 - Math.abs(s - 1.38) / .12), gone = clamp((s - 1.5) / .2); c.save(); c.translate(1375, 186); c.scale(1 - .08 * press, 1 - .08 * press); card(-165, -48, 330, 96, 48, s > 1.4 ? MARK : INK); say(s > 2.95 ? "Done" : s > 1.4 ? "Reading…" : "Read it", 0, 16, 46, s > 1.4 ? NIGHT : WHITE, { align: "center", font: "Small", weight: 700 }); c.restore();
  const m = ease((s - .25) / .85); if (gone < 1) { c.globalAlpha = 1 - gone; pointer(mix(900, 1400, m), mix(820, 200, m) - 60 * Math.sin(m * Math.PI), 1 - .1 * press); c.globalAlpha = 1; } c.restore();
  if (s > 3) say("So, a phone. For two weeks.", 960, 1034, 46, WHITE, { align: "center", font: "Small", weight: 600, a: (s - 3) / .12 });
}
const lines = []; function legal() { if (lines.length) return; c.font = "500 21px Small"; c.letterSpacing = "0px"; let line = ""; for (const w of LEGAL.repeat(26).split(" ")) { if (c.measureText(line + w).width > 660) { lines.push(line); line = ""; } line += w + " "; } }
function count(t) {
  const s = t - CUT.count; if (s >= 2.5) return closer(s - 2.5); paint(PAPER); legal();
  const pay = ease((s - .5) / 1.05), roll = 1900 * out((s - .5) / 1.7) + 60 * Math.max(0, s - 2); // the small print, pouring past
  if (s > .5) { c.save(); card(1090, -20, 740, mix(0, 1140, out((s - .5) / .35)), 0, WHITE); c.beginPath(); c.rect(1090, -20, 740, mix(0, 1140, out((s - .5) / .35))); c.clip(); c.font = "500 21px Small"; c.letterSpacing = "0px"; c.textAlign = "left"; c.fillStyle = "#8d9abb"; lines.forEach((l, i) => { const y = 60 + i * 31 - roll * .5; if (y > -30 && y < 1110) c.fillText(l, 1130, y); }); c.restore(); }
  say("One phone plan", 120, 190, 62, INK, { font: "Small", weight: 600 });
  say("Big print", 120, 350, 48, "#5a6a96", { font: "Small", weight: 600, a: s / .1 }); say("7 words", 120, 510, 170, INK, { a: s / .1 });
  if (s > .5) { const n = pay >= 1 ? COUNT : Math.floor(Math.ceil(pay * 14 + .01) / 14 * COUNT); say("Small print", 120, 670, 48, "#5a6a96", { font: "Small", weight: 600 }); const w = say(n.toLocaleString("en-US"), 120, 850, 200, MARK); if (s > 1.5) star(120 + w + 56, 742, 46 * spring((s - 1.5) * 1.6), notch(t), INK); }
  say("*We made this plan up.", 120, 965, 46, INK, { font: "Small", weight: 600, a: (s - 1.5) / .1 }); const w = c.measureText("*We made this plan up.").width; say(" Not by much.", 120 + w, 965, 46, INK, { font: "Small", weight: 600, a: (s - 2) / .1 });
}
function closer(s) { // and one line of it, found
  paint(WHITE); c.save(); c.translate(960, 540); const z = mix(1.12, 1, out(s / .25)) * (1 + .03 * s); c.scale(z, z); c.translate(-960, -540); c.font = "600 78px Small"; c.letterSpacing = "-.78px"; const w = c.measureText(CLOSE[FOUND]).width, x = 905 - w / 2;
  card(x - 26, 540 - 62, (w + 52) * out((s - .5) / .4), 118, 18, MARK); CLOSE.forEach((l, i) => say(l, x, 565 + (i - FOUND) * 142, 78, i === FOUND ? NIGHT : blend("#8d9abb", "#dde4f0", (s - .5) / .3), { font: "Small", weight: 600 })); c.restore();
}
const FLAKES = Array.from({ length: 900 }, (_, i) => ({ x: hash(i + 1), born: hash(i + 900) ** .8 * 3.4, size: 9 + 24 * hash(i + 1800) ** 2, spin: hash(i + 2700) - .5, far: hash(i + 3600), sway: hash(i + 4500) * 6.3 }));
const ground = (x, k) => 930 + [0, 40, 95][k] - 46 * Math.sin(x / [520, 390, 460][k] + [1.1, 3.4, .2][k]) - 18 * Math.sin(x / [210, 170, 240][k] + k);
function hill(k, lift, color) { c.fillStyle = color; c.beginPath(); c.moveTo(-20, 1100); for (let x = -20; x <= 1940; x += 20) c.lineTo(x, ground(x, k) - lift - 40 * lift / 260 * Math.sin(x / 300 + 2 + k)); c.lineTo(1940, 1100); c.fill(); }
function house(x, y, t) { c.save(); c.translate(x, y);
  for (let i = 0; i < 4; i++) { const q = (t * .55 + i / 4) % 1; c.globalAlpha = .55 * (1 - q); c.fillStyle = WHITE; c.beginPath(); c.arc(72 + 30 * Math.sin(q * 4 + i) * q, -262 - q * 120, 10 + 22 * q, 0, 7); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = INK; c.fillRect(52, -245, 38, 110); c.fillStyle = "#f7efe2"; c.fillRect(-110, -130, 220, 170); c.fillStyle = MARK; c.beginPath(); c.moveTo(-145, -122); c.lineTo(0, -228); c.lineTo(145, -122); c.fill();
  c.fillStyle = INK; c.fillRect(-74, -70, 50, 110); c.fillStyle = "#ffc24a"; c.fillRect(14, -88, 62, 54); c.fillStyle = "#f7efe2"; c.fillRect(42, -88, 6, 54); c.fillRect(14, -64, 62, 6); c.restore(); }
function snow(t) {
  const s = t - CUT.snow, g = s - 1, dark = ease(g / 1.6); paint(blend(PAPER, "#7ea6d8", dark)); const size = mix(196, 168, ease(g / .7)), y = mix(600, 330, ease(g / .8));
  const lift = 172 * ease((g - .5) / 2.7), up = 420 * (1 - out((g - .1) / .6));
  if (g > .1) { c.save(); c.translate(0, up); hill(0, lift * .8, "#c3d8ef"); house(1330, ground(1330, 1) + 8, t); hill(1, lift, "#e2edf8"); hill(2, lift * .75, WHITE); c.restore(); }
  const typed = clamp(Math.floor((s - .75) / .083), 0, SNOW[1].length); c.font = `400 ${size}px Big`; c.letterSpacing = `${-.025 * size}px`; const whole = c.measureText(SNOW[0] + SNOW[1].slice(0, typed)).width, x = 960 - whole / 2;
  const sx = x + whole + 62, sy = y - size * .66; if (typed < 1) star(sx, sy, 50, notch(t)); // the asterisk stands here until the word pushes it off
  FLAKES.forEach((f, i) => { const u = g + .15 - f.born * (i < 60 ? .35 : 1); if (u < 0) return; const first = i < 60, far = mix(.55, 1, f.far), x0 = first ? sx - 40 + (f.x - .5) * 120 : f.x * 2000 - 40, y0 = first ? sy : -50;
    const px = x0 + (first ? (f.x - .5) * 1500 * out(u / 1.6) : 0) + 34 * Math.sin(u * 1.7 + f.sway), py = y0 + (first ? -170 * Math.sin(clamp(u / .7) * Math.PI) : 0) + (330 * u + 60 * u * u) * far; if (py > ground(px, f.far > .5 ? 2 : 0) - lift * .8 + up + 20) return;
    star(px, py, first ? f.size + 10 : f.size * far, u * f.spin * 5 + f.sway, first ? blend(MARK, WHITE, (u - .35) / .8) : WHITE, first ? 1 : .95); });
  say(SNOW[0] + SNOW[1].slice(0, typed), x, y, size, INK); if (s < 1.4 && (typed || Math.floor(s * 4) % 2 === 0)) { c.fillStyle = INK; c.fillRect(x + whole + 6, y - size * .72, 8, size * .9); }
}
function end(t) {
  paint(NIGHT); const s = t - CUT.end; field(t, "#e24a12", s / .8 + .1, 360); const g = mix(.85, 1, spring(s * 2)) + .012 * s; c.save(); c.translate(960, 545); c.scale(g, g); const w = say(NAME, -30, 36, 262, PAPER, { align: "center" }); star(w / 2 + 8, -118, 56 * (1 + .5 * Math.max(0, Math.sin(clamp((s - 2) / .3) * Math.PI))), notch(t), MARK); c.restore();
  say("Reads the fine print.", 960, 735, 60, PAPER, { align: "center", font: "Small", weight: 600, a: (s - .5) / .12 }); say(LAST, 960, 815, 46, MARK, { align: "center", font: "Small", weight: 600, a: (s - 2) / .08 });
}
stage.draw(async (t) => { await ready; c.setTransform(1, 0, 0, 1, 0, 0); t += 1e-4; (t < CUT.title ? opening : t < CUT.app ? title : t < CUT.count ? app : t < CUT.snow ? count : t < CUT.end ? snow : end)(t); });
