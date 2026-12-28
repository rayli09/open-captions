// A form asks, the letters are stuck on, the page tears, the wall fills. Each piece of paper is drawn once (`P`) and slapped down on its beat.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, into = (x) => clamp(x) ** 2.4;
const boot = Promise.all([document.fonts.load("500 60px letter"), ...["alfa", "anton", "bowlby", "abril", "bungee", "chango", "fraktur", "rozha", "rubik", "type"].map((f) => document.fonts.load(`60px ${f}`))]); let P;
function slap(c, x, y, turn, t, big = 1, from = 1.32) { // it comes from the hand to the wall in a sixth of a beat
  if (t < 0) return; const k = clamp(t / .22), s = mix(from, 1, 1 - (1 - k) ** 2) * big * (1 + .02 * Math.sin(clamp(t / .7) * Math.PI) * (k >= 1)); g.save(); g.translate(x, y); g.rotate(turn + .05 * (1 - k) ** 2); g.scale(s / ALL, s / ALL); g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
}
function make() {
  const line = (text, i) => { g.font = "84px type"; const w = g.measureText(text).width + 100; return piece(w, 132, PINK, { seed: 40 + i, rough: 13, print: (q) => type(q, text, 50, 94, 84, "type", WHITE) }); };
  const poster = (w, h, bg, seed, print) => piece(w, h, bg, { seed, rough: 26, fringe: 13, print });
  const page = sheet(W * ALL, H * ALL), q = page.getContext("2d"); q.scale(ALL, ALL); q.fillStyle = CREAM; q.fillRect(0, 0, W, H); q.globalCompositeOperation = "multiply"; q.fillStyle = q.createPattern(GRAIN, "repeat"); q.fillRect(0, 0, W, H);
  const wall = sheet(W * ALL, H * ALL), v = wall.getContext("2d"); v.scale(ALL, ALL); v.fillStyle = "#c9b7a6"; v.fillRect(0, 0, W, H); const r = dice(9); for (let y = 0; y < 14; y++) for (let x = -1; x < 14; x++) { const s = 148 + r() * 26; v.fillStyle = `rgb(${s + 38},${s - 8},${s - 34})`; v.fillRect(x * 150 + (y % 2) * 75 + 4, y * 80 + 4, 142, 72); } v.globalCompositeOperation = "multiply"; v.fillStyle = v.createPattern(GRAIN, "repeat"); v.fillRect(0, 0, W, H);
  const catty = photo(520, 560, cat, BLACK, 9), trafficky = photo(420, 620, lights, BLACK, 9), fisty = photo(330, 560, fist, BLACK, 8), pinkdots = (a, w, h) => (x, y) => .75 - Math.hypot(x - w * a, y - h) / (h * 1.1);
  return { page, wall, rules: RULES.map(([, t], i) => line(t, i)), patch: PATCH.map(([, , c], i) => letter(c, [12, 4, 27, 9][i])), second: [...SECOND[0]].map((c, i) => letter(c, 60 + i * 7, 180)), more: [...MORE[0]].map((c, i) => letter(c, 160 + i * 5, 180)), count: ["3", "2", "1"].map((c, i) => letter(c, [12, 31, 4][i], 300)),
    cat: piece(520, 560, YELLOW, { seed: 70, rough: 18, print: catty }), shout: SHOUTS.map((w, i) => poster([620, 1010, 800, 960][i], [470, 470, 470, 470][i], [BLACK, PINK, YELLOW, BLACK][i], 80 + i, (g, a, b) => { if (i === 1) dots(g, a, b, 17, "#e01f6e", pinkdots(1, a, b)); if (i === 2) dots(g, a, b, 17, "#ffb52e", pinkdots(0, a, b)); fill(g, w, 46, 52, a - 92, b - 104, ["anton", "alfa", "bowlby", "anton"][i], [YELLOW, WHITE, BLACK, PINK][i]); })),
    letme: poster(1180, 760, PINK, 90, (g, a, b) => { dots(g, a, b, 20, "#d3155f", pinkdots(.5, a, b)); fill(g, "LET", 60, 60, 560, 300, "bowlby", BLACK); fill(g, "ME", 680, 60, 440, 300, "bowlby", WHITE); fill(g, "IN", 60, 420, 1060, 280, "bowlby", BLACK); }),
    own: poster(1240, 720, BLACK, 91, (g, a, b) => { dots(g, a, b, 20, "#40354c", pinkdots(1, a, b)); fill(g, "IT’S MY", 60, 60, 1120, 210, "anton", WHITE); fill(g, "OWN", 60, 310, 480, 350, "alfa", YELLOW); fill(g, "EMAIL", 590, 310, 590, 350, "anton", PINK); }),
    robot: poster(1420, 760, YELLOW, 92, (g, a, b) => { dots(g, a, b, 20, "#ffc02e", pinkdots(.8, a, b)); g.save(); g.translate(950, 90); trafficky(g); g.restore(); fill(g, "I AM NOT A", 60, 70, 830, 150, "anton", BLACK); fill(g, "TRAFFIC", 60, 262, 830, 190, "alfa", PINK); fill(g, "LIGHT", 60, 494, 830, 200, "alfa", BLACK); }),
    who: poster(1300, 760, BLUE, 93, (g, a, b) => { dots(g, a, b, 20, "#1a55c8", pinkdots(.1, a, b)); fill(g, "FREE", 60, 70, 600, 290, "bowlby", YELLOW); fill(g, "FLUFFY", 60, 420, 640, 260, "bowlby", WHITE); g.save(); g.translate(735, 130); photo(500, 540, cat, BLACK, 9)(g); g.restore(); }),
    stars: poster(1100, 520, PINK, 94, (g, a, b) => { fill(g, "DOWN WITH", 50, 50, 1000, 170, "anton", WHITE); g.fillStyle = BLACK; g.fillRect(50, 262, 1000, 200); type(g, "********", 550, 442, 236, "anton", YELLOW, "center"); }),
    fist: [PINK, YELLOW, CREAM].map((c, i) => piece(330, 560, c, { seed: 100 + i, rough: 18, print: fisty })), base: poster(1920, 260, BLACK, 110, (g, a, b) => dots(g, a, b, 20, "#4a3a55", (x, y) => .8 - y / b)),
    title: poster(1120, 420, PINK, 120, (g, a, b) => { fill(g, NAME, 70, 60, a - 140, b - 110, "bowlby", WHITE); }), tag: (() => { g.font = "86px type"; const w = g.measureText(TAG).width + 110; return piece(w, 140, YELLOW, { seed: 121, print: (q) => type(q, TAG, 55, 99, 86, "type", BLACK) }); })(),
    thumb: piece(430, 520, WHITE, { seed: 130, rough: 18, print: (g, a, b) => { g.save(); g.beginPath(); g.ellipse(a / 2, b / 2, 160, 212, 0, 0, 7); g.clip(); g.strokeStyle = BLACK; g.lineWidth = 11; const r = dice(4); for (let i = 0; i < 12; i++) { g.beginPath(); for (let k = 0; k <= 60; k++) { const w = k / 60 * Math.PI * 2, q = 12 + i * 22, x = a / 2 + 8 * Math.sin(i) + q * .84 * Math.cos(w), y = b / 2 + 26 + q * (w > Math.PI ? 1.15 : .9) * Math.sin(w) + 5 * Math.sin(w * 3 + i); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.setLineDash([60 + r() * 160, 10 + r() * 12]); g.lineDashOffset = r() * 300; g.stroke(); } g.restore(); } }),
    paw: piece(470, 900, "#ffb35c", { seed: 131, rough: 14, print: (g, a, b) => { dots(g, a, b, 18, "#ef8a2c", (x) => .1 + Math.abs(x / a - .5) * 1.1); g.fillStyle = "#6b2c12"; [[.5, .23, .24, .1], [.18, .06, .1, .055], [.39, .0, .1, .06], [.61, .0, .1, .06], [.82, .06, .1, .055]].forEach(([x, y, c, d]) => { g.beginPath(); g.ellipse(a * x, b * (y + .1), a * c, b * d, 0, 0, 7); g.fill(); }); } }),
    who2: [...WAY.who].map((c, i) => letter(c, [12, 87, 9, 88, 27, 33][i], 210)) };
}
const full = (c, x = 0, y = 0) => { g.save(); g.scale(1 / ALL, 1 / ALL); g.drawImage(c, x * ALL, y * ALL); g.restore(); }, near = (b, at, n) => { const t = b - at; return t > 0 && t < .8 ? n * Math.exp(-6 * t) * Math.sin(t * 34) : 0; };
const HOLD = { x: 330, y: 610, step: 158 };
function form(b) { // the polite page and what is stuck to it
  const [from, cx, cy, near0, tilt] = VIEW.findLast(([a]) => b >= a - 1e-6), hits = [...PATCH.map(([a]) => a), CAT], punch = hits.reduce((s, a) => s + (b >= a && b < a + 1 ? .035 * Math.exp(-5 * (b - a)) : 0), 0), zoom = near0 + punch + .012 * (b - from);
  g.save(); g.translate(960, 540); g.rotate(tilt); g.scale(zoom, zoom); g.translate(-cx, -cy); for (const [x, y] of [[-1920, -400], [0, -400], [1920, -400], [-1920, 680], [0, 680], [1920, 680]]) full(P.page, x, y);
  g.save(); g.fillStyle = BLACK; g.font = "500 92px letter"; g.textAlign = "left"; g.fillText(ASK, 210, 236); g.strokeStyle = BLACK; g.lineWidth = 5; g.beginPath(); g.roundRect(210, 440, 1500, 270, 26); g.stroke(); g.restore();
  const X = (i) => 330 + i * 160;
  if (b < CAT) { [...FIRST].forEach((c, i) => { const at = 0.9 + i * .3, p = PATCH.find(([a, place]) => place === i && b >= a + .28); if (b >= at && !p) { g.font = "500 190px letter"; g.textAlign = "center"; g.fillStyle = BLACK; g.fillText(c, X(i), 632); } });
    if (b < 3.5) { const n = clamp(Math.floor((b - .9) / .3) + 1, 0, 6); g.fillStyle = PINK; g.fillRect(X(n) - 74, 480, 7, 190); } PATCH.forEach(([a, place], i) => slap(P.patch[i], X(place), 572 + (i % 2) * 10, [-.07, .09, .06, -.1][i], b - a)); }
  if (b >= CAT && b < SECOND[1]) slap(P.cat, 960, 620, -.05, b - CAT, 1.18); // the cat is not amused
  if (b >= SECOND[1]) { P.second.forEach((c, i) => slap(c, 325 + i * 159, 572 + (i % 2) * 12, .11 * Math.sin(i * 2.3 + 1), b - SECOND[1] - i * .14)); P.more.forEach((c, i) => { slap(c, 325 + i * 159, 812 + (i % 2) * 12, .11 * Math.sin(i * 1.7 + 4), b - MORE[1] - i * .14); }); }
  RULES.forEach(([a], i) => { const next = RULES[i + 1]?.[0] ?? 99, t = b - a; if (t < 0) return; const c = P.rules[i], x = i % 2 ? 1660 - c.w / 2 : 260 + c.w / 2 + 60, y = i < 7 ? 350 + (i % 3) * 14 : 350, gone = i < 8 ? into((b - next + .15) / .4) : 0; if (gone < 1) slap(c, x + 60 * gone, y - 700 * gone, [-.035, .03, -.02, .035][i % 4] + .3 * gone, t); });
  COUNT.forEach((a, i) => { if (b >= a) slap(P.count[i], 1080 + i * 205, 350, [-.06, .07, -.04][i], b - a); }); g.restore();
}
function rip(b, draw) { // the page is pulled apart along a crooked line
  const t = b - RIP, k = into(t / .9); for (const s of [-1, 1]) { g.save(); g.translate(960 + s * (30 * soft(t / .15) + 1300 * k), 40 * k); g.rotate(s * .2 * k); g.translate(-960, 0); const r = dice(17), pts = Array.from({ length: 41 }, (_, i) => [960 + 70 * Math.sin(i * .5) + (r() - .5) * 34, i * 27]);
    const path = (e) => { g.beginPath(); g.moveTo(s < 0 ? -40 : 1960, 0); pts.forEach(([x, y]) => g.lineTo(x + e, y)); g.lineTo(s < 0 ? -40 : 1960, 1080); g.closePath(); }; path(s > 0 ? -16 : 16); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 40 * ALL; g.fillStyle = "#fffaf0"; g.fill(); g.shadowColor = "transparent"; path(0); g.clip(); draw(); g.restore(); }
}
// the wall: each paper with its beat, place, turn and size
const STUCK = [[33, "shout", 0, 440, 300, -.05, 1], [34, "shout", 1, 1290, 310, .03, 1], [35, "shout", 2, 520, 780, .035, 1], [36, "shout", 3, 1360, 790, -.03, 1], [38.5, "letme", 0, 900, 540, -.04, 1.12], [41, "own", 0, 1010, 550, .035, 1.12], [43.5, "robot", 0, 950, 545, -.025, 1.08], [46, "who", 0, 985, 540, .04, 1.14], [48.5, "stars", 0, 930, 420, -.04, 1.25]];
const MOB = Array.from({ length: 49 }, (_, i) => { const r = dice(300 + i), x = i % 7 - 3, y = Math.floor(i / 7) - 4; return [["letme", "own", "robot", "who", "stars"][(i * 3 + Math.floor(i / 7)) % 5], 960 + (x + (y % 2) * .4) * 1010 + r() * 160, 540 + y * 600 + r() * 120, (r() - .5) * .2, .84 + r() * .2]; }).sort((a, b) => a[1] * 7 % 13 - b[1] * 7 % 13);
const at = (n, i) => Array.isArray(P[n]) ? P[n][i] : P[n];
function street(b) {
  const far = b < WALL[0] ? 1 : b < WALL[1] ? .72 : b < WALL[2] ? .5 : .345, shake = STUCK.reduce((s, [a]) => s + near(b, a + .2, 9), 0); g.save(); g.translate(960, 540 + shake); g.scale(far, far); g.translate(-960, -540); for (let x = -2; x < 3; x++) for (let y = -2; y < 3; y++) if (far < 1 || (!x && !y)) { g.save(); g.translate(x * 1920 * 1, y * 1080); full(P.wall); g.restore(); }
  if (b >= WALL[0]) MOB.forEach(([n, x, y, r, s]) => slap(at(n, 0), x, y, r, 9, s)); // cuts on the beat: a camera that pulls back over all this flickers
  STUCK.forEach(([a, n, i, x, y, r, s]) => slap(at(n, i), x, y, r, b - a, s)); g.restore();
  if (b >= 48.5) { const hop = (i) => { const t = (b + i % 2 * .5) % 1; return 70 * Math.sin(clamp(t / .7) * Math.PI); }; for (let i = 0; i < 7; i++) { const up = out((b - 48.9 - i * .13) / .5), c = P.fist[i % 3]; slap(c, 130 + i * 277, 1500 - 640 * up - hop(i) * (b > 50), .06 * Math.sin(i * 2.1), 9, .95); } }
}
function clean(b) { // quiet: the name, then the cat finds out how easy it is
  full(P.page);
  if (b < DOOR) { slap(P.thumb, 960, 300, -.03, b - THUMB, .8); slap(P.title, 960, 650, -.025, b - TITLE, 1.0); slap(P.tag, 960, 925, .012, b - LINE, 1.); return; }
  g.fillStyle = BLACK; if (b < HELLO) { g.font = "500 92px letter"; g.textAlign = "center"; g.fillText(WAY.ask, 960, 250); g.lineWidth = 5; g.strokeStyle = BLACK; g.beginPath(); g.roundRect(700, 360, 520, 600, 40); g.stroke(); const down = out((b - PAW) / .45); if (b >= PAW) { g.save(); g.translate(960, mix(1700, 860, down)); g.scale(1 / ALL, 1 / ALL); g.drawImage(P.paw, -P.paw.width / 2, -P.paw.height / 2); g.restore(); } return; }
  g.font = "500 120px letter"; g.textAlign = "left"; g.fillText(WAY.hello, 170, 400); P.who2.forEach((c, i) => slap(c, 250 + i * 146, 620 + (i % 2) * 14, .1 * Math.sin(i * 2.3 + 1), b - HELLO - .4 - i * .14, .86)); slap(P.cat, 1520, 540, .045, b - HELLO, 1.25);
}
stage.draw(async (t) => {
  await boot; P ??= make(); const n = Math.floor(t * 30 + 1e-3), b = n / 10; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1;
  if (b < RIP) form(b); else if (b < QUIET) { street(b); if (b < RIP + 1.2) rip(b, () => form(RIP - .1)); } else clean(b);
});
