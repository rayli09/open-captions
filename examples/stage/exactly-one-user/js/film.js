// ---------------------------------------------------------------- the film

// Ingrid asks for an app for her bees. It's made, it moves out into a window of its own, and then that window becomes sixty
// other people's apps, one after the other and faster and faster, while the camera goes in.
// F counts thirtieths of a second, and so do all the numbers below.
const INK = "#34101f", GROUND = "#ee93a7", PALE = "#fff4ec", RED = "#e5322d";
const canvas = document.getElementById("set"), main = canvas.getContext("2d");

// A path through numbers: [frame, a, b, c]. It goes through every one and never overshoots.
function path(rows) {
  const n = rows[0].length - 1, X = rows.map((r) => r[0]), S = [];
  for (let k = 1; k <= n; k++) { const Y = rows.map((r) => r[k]), d = Y.slice(1).map((y, i) => (y - Y[i]) / (X[i + 1] - X[i])), m = Y.map((_, i) => !i || i === Y.length - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])); S.push([Y, m]); }
  return (f) => { if (f <= X[0]) return S.map(([Y]) => Y[0]); if (f >= X.at(-1)) return S.map(([Y]) => Y.at(-1)); const i = X.findLastIndex((x) => x <= f), h = X[i + 1] - X[i], u = (f - X[i]) / h; return S.map(([Y, m]) => Y[i] * (1 + 2 * u) * (1 - u) ** 2 + m[i] * h * u * (1 - u) ** 2 + Y[i + 1] * u * u * (3 - 2 * u) + m[i + 1] * h * u * u * (u - 1)); };
}
// the camera over the first window: how near, and where the picture's corner is
const CAMERA = path([[0, 1, 0, 0], [10, 1, 0, 0], [30, 1.045, -61, 2], [45, 1.238, -323, -11], [62, 1.62, -800, -30], [75, 1.625, -832, -31], [111, 1.625, -834, -33], [126, 1.89, -858, -472], [139, 1.89, -858, -472], [145, 1.447, -465, -240], [155, .978, -51, 14], [170, .948, -26, 30], [183, .945, -22, 31], [206, .945, -22, 31]]);
const CHAT = path([[206, 124, 40, 1524, 1002], [210, 116, 92, 1392, 912], [216, 108, 116, 1208, 792], [224, 100, 152, 1068, 700], [232, 96, 154, 1061, 696]]);
const LIFT = path([[206, 784, 124, 864, 918], [210, 736, 160, 772, 816], [216, 872, 336, 492, 520], [224, 1140, 576, 136, 144], [232, 1212, 626, 72, 72]]);
const OWN = path([[336, 677, 336, 1147], [345, 668, 336, 1156], [400, 520, 260, 1324], [480, 92, 48, 1816], [528, 0, 0, 1920]]);
const CUTS = [322, 333, 342, 350, 357, 363, 368, 373]; for (let f = 377; f <= 429; f += 4) CUTS.push(f); for (let f = 432; f <= 543; f += 3) CUTS.push(f);
const ORDER = ["washer3", "cake3", "dough", "pizza", "orange2", "wheel2", "darts", "gear2", "coin", "petri2", "cake", "cactus2", "bug", "record", "cup2", "trunk", "button2", "washer2", "cake2", "clock3", "gear3", "cactus3", "cup3", "petri3", "drum", "drum3", "orange3", "snail", "gear", "button", "coin3", "record2", "cup", "flower", "flower2", "bug3", "wheel3", "nest", "wool3", "trunk2", "planet", "moon", "record3", "wool2", "snail2", "coin2", "clock", "moon3", "cheese", "bells", "planet2", "egg", "cactus", "button3", "wool", "orange", "drum2", "petri", "nest2", "goose"];

const WIN = { w: 1612, h: 1060, pane: 698, top: 92 };
const lights = (x, y, r = 6.5) => ["#ff5f57", "#febc2e", "#28c840"].forEach((c, i) => spot(x + i * 21, y, r, c));
const drop = (deep) => { g.shadowColor = `rgba(90,16,40,${deep})`; g.shadowBlur = 70; g.shadowOffsetY = 30; };

// ---------------------------------------------------------------- the first window

function pane(q, X, Y, a) { // her app as it was made, beside the talk; out of focus while the camera looks at its name
  const w = WIN.w - WIN.pane, h = WIN.h - WIN.top, o = APPS.bees; where = { x: X + (WIN.pane + w / 2) * q, y: Y + (WIN.top + 452) * q, r: 322 * q, clip: cut(X + WIN.pane * q, Y + WIN.top * q, w * q, h * q) }; if (where.clip[2] < 1 || where.clip[3] < 1) return;
  g.save(); g.beginPath(); g.roundRect(WIN.pane, WIN.top, w, h, [0, 0, 16, 0]); g.clip(); o.thing(a); const f = (a - .4) * 30, far = soft((f - 14) / 14) * (1 - soft((f - 140) / 14)); g.filter = far > .01 ? `blur(${(8 * far).toFixed(1)}px)` : "none"; g.fillStyle = "#e9d22f"; if (far > .01) g.fillRect(WIN.pane, WIN.top, w, h); onto(); g.filter = "none"; g.translate(WIN.pane, WIN.top);
  oblong(0, 0, w, 86, 0, o.skin); say("Which hive is cross", 26, 54, 32, { font: "Hive", weight: 400, ink: o.ink }); [["Hives", 1], ["Honey"], ["Stings"]].forEach(([s, on], i) => { oblong(560 + i * 112, 24, 104, 40, 20, on ? o.ink : fade(o.ink, .12)); say(s, 612 + i * 112, 51, 18, { font: "Fam", weight: 700, align: "center", ink: on ? o.skin : o.ink }); });
  oblong(0, h - 190, w, 190, 0, o.skin); const bad = spring(a - .5, 16, 9); MOODS.forEach(([n, m], i) => { const x = 26 + i * 96, on = n === "7"; if (on) { g.save(); g.translate(x + 44, h - 105); g.scale(.8 + .2 * bad, .8 + .2 * bad); oblong(-46, -66, 92, 132, 16, o.hot); g.restore(); } else oblong(x + 2, h - 167, 84, 124, 14, fade(o.ink, .08)); say(n, x + 44, h - 104, 46, { font: "Hive", weight: 400, align: "center", ink: on ? "#fff" : o.ink }); say(m, x + 44, h - 66, 19, { font: "Fam", weight: 600, align: "center", ink: on ? "#fff" : o.ink, alpha: on ? 1 : .65 }); }); g.restore();
}
const cut = (x, y, w, h) => { const a = Math.max(0, x), b = Math.max(0, y); return [a, b, Math.min(W, x + w) - a, Math.min(H, y + h) - b]; };
const MOODS = [["1", "calm"], ["2", "calm"], ["3", "asleep"], ["4", "calm"], ["5", "busy"], ["6", "calm"], ["7", "cross"], ["8", "calm"], ["9", "calm"]];

// alone: the pane has gone, and the talk stands in the middle
function first(f, alone) {
  const mid = alone ? 1 : 0, wide = alone ? WIN.w : WIN.pane; oblong(0, 0, WIN.w, WIN.h, 16, "#fffdfb"); lights(26, 29); say("Bees", 108, 36, 18, { weight: 700, ink: INK }); g.fillStyle = fade(INK, .5); [0, 6, 12].forEach((d) => g.fillRect(wide - 46, 23 + d, 18, 2));
  const L = mid ? 470 : 178, R = mid ? 1142 : 668; g.font = "550 23px Work"; oblong(L, 98, R - L, mid ? 62 : 92, 20, "#fbe3e4"); if (mid) say("An app that tells me which of my hives is cross, please.", L + 28, 137, 23, { weight: 550, ink: INK }); else { say("An app that tells me which of my", L + 28, 135, 23, { weight: 550, ink: INK }); say("hives is cross, please.", L + 28, 166, 23, { weight: 550, ink: INK }); }
  const l = mid ? 470 : 30, y = mid ? 226 : 250; say("Here it is. Hive 7.", l, y, 23, { weight: 550, ink: INK }); say("It has a market of one person.", l, y + 34, 23, { weight: 550, ink: INK }); spot(l + 9, y + 74, 9, RED);
  const w = mid ? 672 : 638; g.save(); g.shadowColor = "rgba(90,16,40,.14)"; g.shadowBlur = 20; g.shadowOffsetY = 5; oblong(l, 962, w, 52, 18, "#fff"); g.restore(); say("Ask for another", l + 22, 995, 20, { weight: 500, ink: INK, alpha: .45 }); oblong(l + w - 46, 970, 36, 36, 18, INK); g.strokeStyle = "#fff"; g.lineWidth = 3; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(l + w - 35, 987); g.lineTo(l + w - 28, 980); g.lineTo(l + w - 21, 987); g.moveTo(l + w - 28, 981); g.lineTo(l + w - 28, 997); g.stroke();
  if (alone) return; g.fillStyle = "#f6ebe8"; g.fillRect(WIN.pane, 0, 1.5, WIN.h); g.fillStyle = "#fbf3f0"; g.beginPath(); g.roundRect(WIN.pane, 0, WIN.w - WIN.pane, 48, [0, 16, 0, 0]); g.fill(); oblong(WIN.pane + 12, 7, 250, 41, [10, 10, 0, 0], "#fffdfb"); spot(WIN.pane + 34, 28, 7, "#ffb01f"); say("Which hive is cross", WIN.pane + 52, 34, 17, { weight: 600, ink: INK }); say("Notes", WIN.pane + 290, 34, 17, { weight: 500, ink: INK, alpha: .5 }); say("+", WIN.pane + 366, 35, 22, { weight: 500, ink: INK, alpha: .5 });
  const open = f >= 62 && f < 111; if (open || f > 54 && f < 111) oblong(WIN.pane + 14, 54, 206, 32, 8, fade(INK, .10)); say("Which hive is cross", WIN.pane + 26, 76, 17, { weight: 600, ink: INK }); g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(WIN.pane + 196, 68); g.lineTo(WIN.pane + 202, 74); g.lineTo(WIN.pane + 208, 68); g.stroke(); say("Send", WIN.w - 76, 76, 17, { weight: 600, ink: INK });
}
const MENU = [["Send to a friend"], ["Print it"], ["See how it’s made"], null, ["Rename"], ["Give it a window", "new"], ["Change something"], ["Make another"], ["Who can see this", "only you"], null, ["Go back a step"], ["Ask about it"], null, ["Throw away"]];
const spots = []; { let y = 86 + 12 + 34; for (const m of MENU) { spots.push(y); y += m ? 32 : 13; } }
function menu(f) {
  const x = WIN.pane + 14, h = spots.at(-1) + 32 + 10 - 90, over = f < 84 ? -1 : f < 90 ? 1 : f < 95 ? 2 : f < 101 ? 4 : 5; g.save(); drop(.28); oblong(x, 90, 268, h, 14, "#fff"); g.restore(); say("Made four minutes ago", x + 18, 118, 15, { weight: 500, ink: INK, alpha: .5 });
  MENU.forEach((m, i) => { const y = spots[i]; if (!m) { g.fillStyle = fade(INK, .10); g.fillRect(x + 14, y + 6, 240, 1.5); return; } if (i === over) oblong(x + 7, y, 254, 32, 8, i === 5 ? "#fbd3d6" : fade(INK, .08)); const ink = i === MENU.length - 1 ? RED : INK; g.strokeStyle = ink; g.lineWidth = 1.8; g.beginPath(); g.roundRect(x + 20, y + 9.5, 13, 13, i % 3 ? 6.5 : 3); g.stroke(); if (i % 2) spot(x + 26.5, y + 16, 2.4, ink); say(m[0], x + 46, y + 22, 17, { weight: 550, ink }); if (m[1]) say(m[1], x + 250, y + 21.5, 14, { weight: 600, ink: i === 5 ? RED : INK, alpha: i === 5 ? 1 : .5, align: "right" }); });
}
const ASKED = { x: 652, y: 446, w: 561, h: 196 };
function question(f) {
  const e = out((f - 113) / 11), gone = soft((f - 178) / 5), a = Math.min(1, (f - 113) / 6) * (1 - gone); if (a <= 0) return; const { x, y, w, h } = ASKED; g.save(); g.globalAlpha = a; g.translate(0, 34 * (1 - e)); g.save(); drop(.35); oblong(x, y, w, h, 14, "#fff"); g.restore(); say("Give “Which hive is cross” a window?", x + 22, y + 43, 23, { weight: 700, ink: INK, tight: -.025 });
  ["It gets a place in your dock and an icon of its own.", "Nobody else has to want it. That’s the point."].forEach((s, i) => say(s, x + 22, y + 79 + i * 24, 16.5, { weight: 500, ink: INK, alpha: .72 })); const press = f > 153 && f < 160 ? 1 : 0; oblong(x + 322, y + 137, 94, 40, 10, "#fff"); g.strokeStyle = fade(INK, .3); g.lineWidth = 1.5; g.stroke(); say("Not yet", x + 369, y + 163, 17, { weight: 600, align: "center", ink: INK }); g.save(); g.translate(x + 482, y + 157); g.scale(1 - .06 * press, 1 - .06 * press); oblong(-58, -20, 116, 40, 10, f > 153 ? "#b3211d" : RED); say("Move out", 0, 6, 17, { weight: 700, align: "center", ink: "#fff" }); g.restore(); g.restore();
}
// where the pointer is, on the picture
const over = (f, x, y, px = 154, py = 10) => { const [s, a, b] = CAMERA(f); return [(x + px) * s + a, (y + py) * s + b]; };
let HAND; const hand = () => HAND ??= path([[22, 1420, -40], [30, 1308, 24], [45, 996, 104], [58, ...over(62, WIN.pane + 168, 74)], [72, ...over(72, WIN.pane + 168, 74)], [88, ...over(88, WIN.pane + 176, spots[1] + 18)], [103, ...over(103, WIN.pane + 160, spots[5] + 18)], [111, ...over(111, WIN.pane + 160, spots[5] + 18)], [126, 1064, 140], [138, 1090, 170], [146, 1190, 520], [154, ...over(155, ASKED.x + 492, ASKED.y + 160, 0, 0)], [170, ...over(170, ASKED.x + 492, ASKED.y + 160, 0, 0)], [186, 1130, 640], [200, 1240, 760]]);

// ---------------------------------------------------------------- moving out

// Light that comes off something: a line that glows, honey and pink.
function glow(x, y, w, h, r, a, k = 1) { if (a <= 0) return; g.save(); g.globalCompositeOperation = "lighter"; for (const [b, l, c] of [[70, 14, "255,120,90"], [34, 8, "255,176,80"], [12, 4, "255,226,170"]]) { g.shadowColor = `rgba(${c},${a})`; g.shadowBlur = b * k; g.strokeStyle = `rgba(${c},${a * .55})`; g.lineWidth = l * k; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke(); } g.restore(); }
// a cloud of it round the edge of a window that has just opened
const puffs = [...Array(46)].map((_, i) => ({ u: (i + hash(i)) / 46, d: hash(i, 1), s: 60 + 150 * hash(i, 2), c: hash(i, 3) }));
function cloud(x, y, w, h, p) { if (p <= 0 || p >= 1) return; g.save(); g.globalCompositeOperation = "lighter"; for (const q of puffs) { const at = q.u * 2 * (w + h), [u, v, nx, ny] = at < w ? [at, 0, 0, -1] : at < w + h ? [w, at - w, 1, 0] : at < 2 * w + h ? [2 * w + h - at, h, 0, 1] : [0, 2 * (w + h) - at, -1, 0], far = (30 + 150 * q.d) * out(p * 1.2), s = q.s * (.6 + .8 * p), X = x + u + nx * far + 40 * Math.sin(q.c * 9 + p * 3), Y = y + v + ny * far, a = .22 * Math.sin(Math.PI * Math.min(1, p * 1.15) ** .7); const G = g.createRadialGradient(X, Y, 0, X, Y, s), c = q.c < .5 ? "255,190,110" : "255,120,120"; G.addColorStop(0, `rgba(${c},${a})`); G.addColorStop(1, `rgba(${c},0)`); g.fillStyle = G; g.fillRect(X - s, Y - s, s * 2, s * 2); } g.restore(); }
// a jar of an icon: the comb and its queen, small
let small; function icon(x, y, s, a = 1) { g.save(); g.globalAlpha *= a; g.beginPath(); g.roundRect(x - s / 2, y - s / 2, s, s, s * .24); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(small, x - s / 2, y - s / 2, s, s); g.restore(); }
const DOCK = [["#ffffff", "B", RED, "Say"], ["#34101f", "“", "#ffc53d", "Hive"], ["#ffc53d", "S", "#34101f", "Tide"], ["#2f7f70", "~", "#eafff6", "Say"], ["#7fc0ff", "&", "#17325c", "Lob"], ["#e5322d", "!", "#ffffff", "Gal"]];
function dock(f) { const up = out((f - 215) / 16), room_ = soft((f - 246) / 7); if (up <= 0) return; const s = 54, d = 66, n = DOCK.length, w = (n + room_) * d + 22, x = W / 2 - w / 2, y = H - 92 + 110 * (1 - up); oblong(x, y, w, 76, 22, "rgba(255,244,236,.55)"); DOCK.forEach(([c, t, ink, font], i) => { const u = x + 11 + (i + (i > 3 ? room_ : 0)) * d + d / 2; oblong(u - s / 2, y + 11, s, s, 13, c); say(t, u, y + 51, 34, { font, weight: HEAVY[font], align: "center", ink }); }); const e = spring((f - 247) / 30, 15, 9); if (e > .01) icon(x + 11 + 4.5 * d, y + 38, s * e); }

// ---------------------------------------------------------------- a window of its own

function own(f, name, a, alpha = 1) {
  const [x, y, w] = OWN(f), q = w / APP.w, h = APP.h * q, o = APPS[name], r = 22 * (1 - soft((f - 500) / 28)); g.save(); g.globalAlpha = alpha; if (f < 500) { g.save(); drop(.45); oblong(x, y, w, h, r * q, o.skin); g.restore(); } g.beginPath(); g.roundRect(x, y, w, h, r * q); g.clip();
  where = { x: x + DISC.x * q, y: y + (APP.bar + DISC.y) * q, r: DISC.r * q, clip: cut(x, y + APP.bar * q, w, BODY.h * q) }; g.translate(x, y); g.scale(q, q); g.fillStyle = o.skin; g.fillRect(0, 0, APP.w, APP.bar); bar(o); lights(28, 24, 7.5); g.fillStyle = fade(o.ink, .16); g.fillRect(0, APP.bar - 1.5, APP.w, 1.5); g.translate(0, APP.bar); g.beginPath(); g.rect(0, 0, BODY.w, BODY.h); g.clip(); app(name, a); g.restore();
}

// ---------------------------------------------------------------- the words and the name

function title(f) {
  const k = 1 + .12 * (1 - out((f - 583) / 18)), gone = (i) => 1 - clamp((f - 712 - i * 4) / 3), in_ = clamp((f - 581) / 4); g.save(); g.translate(W / 2, 466); g.scale(k, k); g.translate(-W / 2, -466); say("Every one of these", W / 2, 446, 92, { font: "Say", weight: 700, align: "center", ink: INK, tight: -.035, alpha: in_ * gone(0) }); say("has exactly one user.", W / 2, 548, 92, { font: "Say", weight: 700, align: "center", ink: INK, tight: -.035, alpha: in_ * gone(1) }); g.restore();
  const e = out((f - 604) / 12); say("Ask for yours in a sentence.", W / 2, 668 + 18 * (1 - e), 36, { weight: 550, align: "center", ink: INK, alpha: e * gone(2.5) });
}
function name(f) {
  const s = (f - 724) / 30; if (s < 0) return; const e = spring(s, 13, 9), go = 1 - (1 - clamp((f - 740) / 14)) ** 4, size = 168, w = 672, L = W / 2 - (w + 116) / 2, x = mix(W / 2, L + 42, go); g.save(); g.beginPath(); g.rect(x, 300, W, 500); g.clip(); say("Expressly", mix(L - 120, L + 116, go), 596, size, { font: "Say", weight: 800, ink: INK, tight: -.05, alpha: clamp((f - 740) / 3) }); g.restore(); spot(x, 546, 44 * e * (1 + .25 * Math.sin(Math.PI * clamp((f - 734) / 14))), RED);
}

let ready = false;
stage.draw(async (t) => {
  const f = t * 30; g = main; if (!ready) { await Promise.all([["Say", 700], ["Say", 800], ["Work", 500], ["Work", 550], ["Work", 600], ["Work", 700], ["Hive", 400], ["Rind", 400], ["Rope", 500], ["Rope", 600], ["Rope", 800], ["Goose", 400], ["Tide", 500], ["Dough", 500], ["Dough", 600], ["Dough", 800], ["Schib", 500], ["Schib", 800], ["Lob", 400], ["Gal", 400], ["Fam", 500], ["Fam", 700], ["Cov", 400], ["Ysa", 500], ["Ysa", 700], ["Inst", 500], ["Inst", 700]].map(([n, w]) => document.fonts.load(`${w} 60px ${n}`))); ready = true; }
  if (!small) { where = { x: 700, y: 440, r: 1500, clip: [400, 100, 900, 800] }; APPS.bees.thing(.4); small = document.createElement("canvas"); small.width = small.height = 288; const k = small.getContext("2d"); k.imageSmoothingQuality = "high"; k.drawImage(card, 625 * FINE, 265 * FINE, 470 * FINE, 470 * FINE, 0, 0, 288, 288); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = f < 540 ? GROUND : PALE; g.fillRect(0, 0, W, H); const dim = soft((f - 188) / 16) * (1 - soft((f - 268) / 14));
  const night = () => { if (dim > 0) { g.fillStyle = `rgba(40,8,24,${.52 * dim})`; g.fillRect(0, 0, W, H); } };
  if (f < 207) {
    const [s, x, y] = CAMERA(f); g.save(); g.translate(x, y); g.scale(s, s); g.save(); drop(.34); oblong(154, 10, WIN.w, WIN.h, 16, "#fff"); g.restore(); g.translate(154, 10); first(f, false); const dark = out((f - 112) / 10) * (1 - soft((f - 178) / 6)); g.restore(); night();
    g.save(); g.translate(x, y); g.scale(s, s); g.translate(154, 10); pane(s, x + 154 * s, y + 10 * s, .4 + t); if (dark > 0) { oblong(0, 0, WIN.w, WIN.h, 16, `rgba(120,84,96,${.56 * dark})`); } if (f >= 62 && f < 111) { menu(f); } g.restore(); if (f >= 113 && f < 184) { g.save(); g.translate(x, y); g.scale(s, s); question(f); g.restore(); }
    if (f < 200) { const [u, v] = hand()(f); g.save(); g.globalAlpha = 1 - soft((f - 186) / 8); pointer(u, v, .85); g.restore(); }
    if (f > 192) glow(x + (154 + WIN.pane) * s, y + (10 + WIN.top) * s, (WIN.w - WIN.pane) * s, (WIN.h - WIN.top) * s, 14, soft((f - 192) / 10));
  } else if (f < 578) {
    const [ox, oy, ow] = OWN(f), s = ow / 1147, view = () => { g.translate(ox - 677 * s, oy - 336 * s); g.scale(s, s); };
    if (f < 528) { g.save(); view(); const [x, y, w] = CHAT(f); g.save(); g.translate(x, y); g.scale(w / WIN.w, w / WIN.w); g.save(); drop(.34); oblong(0, 0, WIN.w, WIN.h, 16, "#fff"); g.restore(); first(f, true); g.restore(); dock(f); g.restore(); night(); }
    if (f < 283) {
      const [x, y, w, h] = LIFT(f), a = 1 - soft((f - 262) / 14), pic = soft((f - 231) / 7); if (f < 240) { g.save(); g.globalAlpha = .20 * (1 - pic); oblong(x, y, w, h, 14, "#ffd9c0"); g.restore(); glow(x, y, w, h, 14, 1 - .75 * soft((f - 214) / 18), Math.max(.3, Math.min(1, w / 500))); } if (pic > 0) { g.save(); g.shadowColor = "rgba(255,180,90,.7)"; g.shadowBlur = 24; oblong(1212, 626, 72, 72, 17, `rgba(255,200,120,${pic * a})`); g.restore(); icon(1248, 662, 72, pic * a); }
      if (f > 250) { const e = out((f - 250) / 14), X = mix(1212, 677, e), Y = mix(626, 336, e), Z = mix(72, 1147, e), z = mix(72, 645, e); const lit = soft((f - 254) / 14) * (1 - soft((f - 272) / 12)); cloud(677, 336, 1147, 645, (f - 264) / 34); if (f > 266) own(f, "bees", .4 + t, soft((f - 266) / 12)); glow(X, Y, Z, z, 16, lit); }
    } else {
      const i = CUTS.findLastIndex((c) => f >= c - .01); let fall = clamp((f - 556) / 22); if (f < 298) cloud(677, 336, 1147, 645, (f - 264) / 34);
      if (fall > 0) { const k = 1 - .08 * fall * fall; g.translate(W / 2 * (1 - k), H / 2 * (1 - k)); g.scale(k, k); } own(f, i < 0 ? "bees" : ORDER[i], i < 0 ? .4 + t : .9 + (f - CUTS[i]) / 30); if (fall > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = fade(PALE, soft((f - 566) / 11)); g.fillRect(0, 0, W, H); }
    }
  } else if (f < 724) title(f); else name(f);
});
