// ---------------------------------------------------------------- the first half, in beats of the drive: what the invitations say, and what they are

const CLEAR = 46, T2 = CLEAR * B, B2 = 60 / 170, LONG = 30.2;   // the road is clear at beat 46; from there on beats of the second tune
const LAST = 26;   // the car has stopped
// close up on one sign: [from beat, kind, turns at]
const CLOSE = [[6, "clock", 6.9], [8, "round", 8.9], [10, "mail", 10.9], [14, "slides", 14.5], [15.33, "elk", 15.8], [16.67, "crowd", 17.1], [20, "loop", 0], [20.75, "mute", 0], [21.5, "slip", 0], [22.25, "elk", 0]];
const turned = (b, at, long = .55) => clamp(1 + (back((b - at) / long) - 1) * 1, 0, 1.12);
function close(b) {
  let i = 0; while (i + 1 < CLOSE.length && b >= CLOSE[i + 1][0]) i++; const [from, kind, at] = CLOSE[i], s = b - from, quick = !at, k = (quick ? w_(2.75, 2.3) : w_(1.72, 1.9)) * (1 + .05 * s) + .12 * (1 - out(s / .3)), side = quick ? 0 : (i % 2 && i < 3 ? -1 : 1) * (26 - 18 * s);
  land(LANDS.grey, { s: 60 + i * 47 + s * 2.4, x: side * .02, up: 2.2, hor: 800, k: 1.3 }, b);
  const d = quick ? 0 : i % 2 && i < 3 ? -1 : 1, off = quick ? 0 : d * w_(330, 60), other = KIND[(KIND.indexOf(kind) + 5) % 12];
  if (!quick && !TALL) { const q = .98 * (1 + .03 * s); moved(CX - d * 520, CY + 100 - (TOP + 44) * q, q, () => sign(other, turned(b, at + .55), b)); }
  moved(CX + off + side, CY - (quick ? TOP - 26 : TOP + 44) * k, k, () => sign(kind, at ? turned(b, at) : 1, b), .012 * d);
}
const KIND = Object.keys(KINDS);
// signs along the road for a shot: they turn when they are this near
const along = (n, from, gap, seed, x = w_(6.6, 4.9)) => Array.from({ length: n }, (_, i) => ({ s: from + i * gap, x: (i % 2 ? -1 : 1) * (x + .8 * rand(i + seed)), kind: KIND[(i * 5 + seed) % 12] }));
const ROADS = [
  { from: 0, s0: 0, v: 9.5, up: 5.4, hor: 330, signs: along(3, 78, 16, 0), letters: [[15, "TUESDAY", 23]] },
  { from: 4, s0: 150, v: 11, up: 3.2, hor: 440, signs: [{ s: 183, x: w_(5.6, 4.6), kind: "clock", still: true }, ...along(5, 204, 13, 1)] },
  { from: 12, s0: 300, v: 14, up: 3, hor: 450, signs: along(8, 314, 12, 3, w_(7.4, 5.4)) },
  { from: 18, s0: 520, v: 21, up: 3.4, hor: 430, signs: along(16, 536, 8, 5, w_(8, 6)) },
  { from: 23, s0: 700, v: 22, up: 3.2, hor: 440, signs: along(26, 714, 5.4, 7, w_(11.5, 9)) },
];
function drive(b) {
  let i = 0; while (i + 1 < ROADS.length && b >= ROADS[i + 1].from) i++; const r = ROADS[i], q = b - r.from, eye = { s: r.s0 + r.v * q + (i === 4 ? 2 * q * q : 0), x: Math.sin(b * 1.7) * [.2, .3, 1.5, 1.9, 1.2][i], up: r.up, hor: r.hor };
  const things = r.signs.map((a) => { if (i === 4 && (a.kind === "round" || a.kind === "dead")) a.kind = "clock"; const z = a.s - eye.s, far = 13 + r.v * .9; return [a.s, a.x, () => sign(a.kind, a.still ? 0 : clamp(back((far - z) / (r.v * .5)), 0, 1.1), b), .92]; });
  const late = i ? 0 : 1 - out((b - .8) / 1.2); const at = land(LANDS.grey, eye, b, things, r.letters || []), lean = Math.cos(b * 1.7) * [.006, .01, .05, .07, .05][i], [x, y, k] = at((i ? 7.6 : 9.5) - late * 6.6, eye.x * .55 + (i ? 0 : 1.2)); if (late < .98) moved(x, y, k / 100, () => car(b, { lean, hop: Math.abs(Math.sin(b * Math.PI * 2)) * 5 }));
}

// ---------------------------------------------------------------- the wall: forty-one signs and no road left

const ORDER = [["slides", "frozen"], ["mail", "mute"], ["loop", "crowd", "nothing"], ["clock", "elk"]], FALLS = [30.6, 33.6, 36.6, 39], REST = 40.6;
const CROWD = []; [[15.5, 7, 4.3, 1.04], [19, 8, 4.9, 1.36], [24, 11, 4.7, 1.9], [32, 15, 4.6, 2.75]].forEach(([z, n, gap, size], j) => { for (let i = 0; i < n; i++) CROWD.push({ z: z + rand(i + j * 20) * 1.6, x: (i - (n - 1) / 2) * gap + (rand(i * 3 + j) - .5) * .7, size, kind: KIND[(i * 7 + j * 5) % 12], n: CROWD.length }); });
CROWD.forEach((c) => { const i = ORDER.findIndex((o) => o.includes(c.kind)); c.falls = (i < 0 ? 43.4 : FALLS[i]) + rand(c.n + 9) * (i < 0 ? 1.1 : .8); if (c.n === 4) { c.kind = "round"; c.falls = 45; } });
const down = (b) => CROWD.filter((c) => b > c.falls + .2).length;
const toppled = (b, at) => { const p = clamp((b - at) / .55); return p < 1 ? p * p * (1.35 * p - .35) + 0 : 1; };
function wall(b, eye = {}, drives = true) {
  const s = 470, push = clamp((b - LAST) / 20), stop = b < LAST ? 3.4 * (1 - out((b - 25) / 1, 2)) : 0, shake = b < LAST + .6 ? Math.sin(b * 40) * 5 * clamp(1 - (b - 25.6) / .8) : 0;
  const e = { s: s - stop, x: 0, up: 2.7, hor: 590 + shake, flat: 1, k: 1 + .1 * push, ...eye }, things = CROWD.map((c) => [s + c.z, c.x, () => sign(c.kind, 1, b, toppled(b, c.falls)), b > c.falls + .55 ? 0 : c.size]);
  const at = land(LANDS.grey, e, b, things), [x, y, k] = at(7.4, 0); if (!drives) return [x, y, k]; const jump = FALLS.concat(43.4, 45).reduce((m, f) => m + Math.max(0, Math.sin(clamp((b - f - .5) / .5) * Math.PI)) * 9, 0); moved(x, y, k / 100, () => car(b, { brake: b < 45.4 ? 1 : 0, hop: jump + (b < LAST ? 6 * Math.abs(Math.sin(b * 9)) : 0), lean: b < LAST ? Math.sin(b * 12) * .02 : 0 }));
  if (b < LAST + 1) for (let i = 0; i < 26; i++) { const p = clamp((b - 25.1 - i * .03) / 1.6); if (p > 0 && p < 1) { g.globalAlpha = .2 * (1 - p); dot(x + (i % 2 ? 1 : -1) * (k * 1.1 + p * 260 * rand(i)), y - p * 90 * rand(i + 4), 30 + p * 80, "#e9e9e6"); g.globalAlpha = 1; } }
}
// what you ask for. [words, typed from, till]: it is sent when the signs fall
const SAID = [["slides", 28.9, 30], ["emails read out loud", 31.6, 33], ["meetings about meetings", 34.6, 36.1], ["Marcus", 37.8, 38.6]];
function card(b) {
  const p = back((b - 28) / .5), away = out((b - 40) / .4); if (b < 28 || away >= 1) return; const press = Math.max(...FALLS.map((f) => clamp(1 - Math.abs(b - f + .1) / .18)));
  within(() => {
    g.translate(CX, w_(196, 420) - w_(420, 640) * (1 - Math.min(1, p)) - away * w_(460, 700)); g.scale(w_(1, .66), w_(1, .66)); shade(() => block(-780, -148, 1560, 296, "#fff", 40), .35, 46, 20); box(-766, -134, 1532, 268, 28); line(INK, 5); for (const [x, y] of [[-738, -106], [738, -106], [-738, 106], [738, 106]]) bolt(x, y);
    { const l = say("Rarely,", -690, -52, 50, { w: 900, tight: -.03 }); say("keep me out of", -676 + l, -52, 50, { c: "#7b838b", w: 700 }); }
    let x = -690, y = 24; const lines = []; SAID.forEach(([t, a, z], i) => { if (b < a) return; const lead = i === 0 ? "" : i === 3 ? "and " : ""; lines.push([lead, t.slice(0, Math.floor(t.length * clamp((b - a) / (z - a)) + .001)), (i < 2 && b > SAID[i + 1][1] - .3) ? "," : ""]); });
    lines.forEach(([lead, t, end], i) => { if (i === 2) { x = -690; y = 98; } if (lead) x += say(lead, x, y, 64, { c: "#7b838b", w: 700 }); x += say(t + end, x, y, 64, { w: 800 }) + 16; }); if (b % 1 < .6) block(x - 10, y - 52, 6, 62, INK);
    const n = down(b), w = 250; moved(696 - w / 2, -68, 1 - .07 * press, () => { block(-w / 2, -40, w, 80, n ? RED : "#e6e9ec", 40); say(`${n} gone`, 0, 15, 42, { c: n ? "#fff" : "#8a9299", w: 800, align: "center" }); });
  });
}
// the one sign with the slides, near by, while its slides come off
function collapse(b) { const s = b - 30.6; land(LANDS.grey, { s: 420, x: 0, up: 2.2, hor: 800, k: 1.3 }, b); const k = 1.5; within(() => { g.translate(CX, (CY + 185) - (TOP + 44) * k); g.scale(k, k); sign("slides", 1, b, toppled(b, 31.15)); }); for (let i = 0; i < 9; i++) { const t = Math.max(0, s - i * .05), x = CX + (i - 4) * 90 + (i - 4) * 130 * t, y = CY + 140 - 420 * t + 1300 * t * t + 40 * rand(i); moved(x, y, 1.9, () => { shade(() => block(-60, -40, 120, 80, "#fff", 6), .3, 12, 6); block(-46, -26, 60, 10, BANDS[i % 5]); block(-46, -6, 44, 7, "#c5cbd1"); block(-46, 8, 44, 7, "#c5cbd1"); block(14, -6, 32, 32, BANDS[(i + 2) % 5]); }, (i - 4) * .2 + s * (i % 2 ? 3 : -3)); } }
// the emails leave by themselves, the meeting about a meeting falls into itself, and Marcus's three go down together
function leave(b) {
  const n = b >= 37.7 ? 3 : FALLS.filter((f) => b >= f).length - 1, i = n - 1, s = b - FALLS[n], k = 1.5, low = (CY + 185) - (TOP + 44) * k; land(LANDS.grey, { s: 420 + i * 60, x: 0, up: 2.2, hor: 800, k: 1.3 }, b);
  if (i === 0) for (const [x, q, at] of [[-w_(560, 330), 1.05, .3], [w_(540, 330), 1.15, .42], [0, 1.5, .14]]) { const p = Math.max(0, s - at), y = (CY + 185) - (TOP + 44) * q; within(() => { g.translate(CX + x, y); g.scale(q, q); post(-46, TOP + 90); post(46, TOP + 90); }); moved(CX + x + 500 * p * p, y - 2600 * p * p * p - 260 * p * p, q, () => { g.translate(0, TOP); g.rotate(p * .9); g.translate(0, -TOP); truth("mail", b * 2); }); }
  if (i === 1) { const p = clamp((s - .2) / .75), q = 1 - p * p * p; within(() => { g.translate(CX, low); g.scale(k, k); post(-46, TOP + 90); post(46, TOP + 90); }); { moved(CX, (CY + 185), k * q, () => { g.translate(0, -TOP - 30); truth("loop", b * 2.4); }, p * p * 3.4); } if (p >= 1) { const r = (s - .95) / .15; for (let j = 0; j < 8; j++) stroke([[CX + Math.cos(j * TAU / 8) * (30 + 60 * r), (CY + 185) + Math.sin(j * TAU / 8) * (30 + 60 * r)], [CX + Math.cos(j * TAU / 8) * (60 + 90 * r), (CY + 185) + Math.sin(j * TAU / 8) * (60 + 90 * r)]], WHITE, 12); } }
  if (i === 2) for (const [x, kind, at] of [[-w_(560, 250), "clock", .15], [w_(0, 250), "elk", .5], [w_(560, 0), "again", .85]]) { const p = clamp((s - at) / .6), y = 110 * (1 - back((b - 37.65 - at * .3) / .35)); moved(CX + x, low + y + 20, 1.5, () => sign(kind, 0, b), p * p * 1.75); }
}
// what Marcus gets instead
const TALK = [[40.6, 0, "Quick sync?"], [41.4, 1, "Could you send me two lines instead?"], [42.4, 0, "Friday. The blue one."]];
function talk(b) {
  g.fillStyle = slope(0, 0, 0, H, "#ffd23f", "#ffb91e"); g.fillRect(0, 0, W, H); const k = 1 + .02 * (b - 40.6); within(() => { g.translate(CX, CY); g.scale(k * w_(1, .59), k * w_(1, .59)); let y = -250; TALK.forEach(([at, me, t]) => { const p = back((b - at) / .4); if (b < at) return; const l = wide(t, 74, 800) + 100, x = me ? 720 - l : -600; moved(x + (me ? l : 0), y, p, () => { shade(() => block(me ? -l : 0, -70, l, 140, me ? INK : "#fff", 60), .22, 30, 14); say(t, (me ? -l : 0) + 50, 26, 74, { c: me ? "#fff" : INK, w: 800 }); }); if (!me) moved(-690, y, p, () => { dot(0, 0, 58, BANDS[4]); say("M", 0, 26, 70, { c: "#fff", w: 900, align: "center" }); }); else moved(790, y, p, () => { dot(0, 0, 58, WHITE); path([[0, -34], [36, 28], [-36, 28]], RED); g.lineJoin = "round"; line(RED, 14); }); y += 230; }); });
  const q = back((b - 42.95) / .35); if (b > 42.95) moved(w_(1235, 540), w_(760, 1240), q, () => { block(-10, -46, 480, 92, "#1f9d6b", 46); say("55 minutes saved", 230, 17, 48, { c: "#fff", w: 800, align: "center" }); }, -.04);
}

// ---------------------------------------------------------------- the second half: the same Tuesday, with room in it. Beats of the second tune

const TRIP = [[0, "wheat", "lunch"], [2.5, "wheat", "lunch", 1], [4, "wood", "work"], [6, "wood", "work", 1], [7, "wood", null], [9, "lake", "swim"], [11, "lake", "swim", 1], [12, "town", "one"], [14, "town", "one", 1], [15, "town", null], [17, "shore", "home"], [19, "shore", "home", 1]], SEA = 20.5;
const JOY = { up: 3, hor: 455 };
function trip(c, drives = true) {
  let i = 0; while (i + 1 < TRIP.length && c >= TRIP[i + 1][0]) i++; const [from, where, what, near] = TRIP[i], q = c - from, l = LANDS[where]; if (!what) return aside(c, q, l, i);
  if (near) { const k = w_(2.05, 1.38) * (1 + .05 * q) + .14 * (1 - out(q / .3)); land(l, { s: 1300 + i * 61 + q * 2, x: 0, up: 2.2, hor: 800, k: 1.3 }, c); return moved(CX, CY - (TOP + 20) * k, k, () => good(what, c), .01 * (i % 2 ? 1 : -1)); }
  const s0 = 900 + i * 137, eye = { s: s0 + q * 7.4, x: Math.sin(c * .8) * .3, ...JOY }, S = s0 + 25 + (i === 0 ? 4 : 0), at = land(l, eye, c, [[S, w_(7.6, 5.4), () => good(what, c), w_(1.36, 1.1)]]), [x, y, k] = at(7.6, 1.1 + eye.x * .5), how = { lean: Math.sin(c * Math.PI) * .012, hop: Math.abs(Math.sin(c * Math.PI)) * 13 };
  if (!drives) return [x, y, k]; moved(x, y, k / 100, () => car(c, how));
}
// from the side
function aside(c, q, l, seed) {
  g.save(); if (TALL) { g.fillStyle = l.sky[0]; g.fillRect(0, 0, W, 400); g.fillStyle = l.dark; g.fillRect(0, 1200, W, H); g.translate(0, 340); }
  g.fillStyle = slope(0, 0, 0, 640, ...l.sky); g.fillRect(0, 0, W, 1080); if (l.sun) dot(l.sun[0], 260, l.sun[2] * 1.4, l.sun[3]); const go = q * 260;
  for (const [col, y, h, v, m] of [[l.far, 560, 190, .15, 330], [l.mid, 660, 130, .35, 230]]) { g.beginPath(); g.moveTo(-10, 1080); for (let x = -10; x <= W + 20; x += 20) { const u = (x + go * v + seed * 200) / m; g.lineTo(x, y - h * (.5 + .3 * Math.sin(u) + .2 * Math.sin(u * 2.1))); } g.lineTo(W + 20, 1080); fill(col); }
  block(0, 700, W, 400, l.land); for (let i = -1; i < 9; i++) { const v = go * (l.kind === "house" ? .2 : .6), x = i * 340 - v % 340, n = i + Math.floor(v / 340); moved(x + 60 * rand(n), 800, .9 + .3 * rand(n), () => PLANTS[l.kind](l.kind === "house" ? "#ffcf9f" : l.tree, l, n + 9)); }
  block(0, 822, W, 190, l.road); block(0, 822, W, 10, l.edge); block(0, 1000, W, 12, l.edge); for (let i = -1; i < 8; i++) block(i * 300 - (go * 1.6) % 300, 908, 150, 13, l.edge, 3); block(0, 1012, W, 80, l.dark);
  const hop = Math.abs(Math.sin(c * Math.PI)) * 16; moved(mix(w_(620, 380), w_(1180, 700), q / 2), 930, 2.05, () => {
    oval(0, 6, 200, 14, "rgba(12,14,24,.35)"); within(() => { g.translate(0, -hop / 2); stroke([[-92, -170], [30, -170]], "#40444f", 6); block(-84, -214, 72, 44, "#f0a63a", 7); block(-6, -202, 44, 32, "#2f8f88", 6); g.beginPath(); g.moveTo(-150, -88); g.bezierCurveTo(-140, -150, -120, -168, -86, -168); g.lineTo(34, -168); g.bezierCurveTo(70, -168, 84, -120, 104, -92); g.closePath(); fill("#c92a1d"); path([[-126, -96], [-112, -152], [-46, -152], [-46, -96]], "#bfe3ee"); path([[-32, -96], [-32, -152], [32, -152], [74, -96]], "#bfe3ee"); dot(4, -122, 17, "#14202e"); stroke([[-20, -96], [-2, -104]], "#14202e", 16); stroke([[12, -100], [66, -96 - 30], [96, -130 + 6 * Math.sin(c * 5)]], "#f2a71b", 13); dot(98, -132, 9, "#c98d62"); g.beginPath(); g.moveTo(-178, -30); g.lineTo(-178, -76); g.quadraticCurveTo(-176, -98, -150, -98); g.lineTo(100, -98); g.bezierCurveTo(150, -94, 176, -84, 180, -30); g.closePath(); fill(slope(0, -98, 0, -30, "#f0503c", "#c9291c")); block(-186, -42, 372, 16, "#eceff1", 8); dot(172, -66, 11, "#fff3c4"); block(-180, -74, 12, 20, "#7d130c", 3); stroke([[-40, -92], [-40, -42]], "#a92015", 4); block(-26, -82, 24, 6, "#eceff1", 3); });
    for (const x of [-108, 108]) { dot(x, -28, 35, "#1c1e26"); dot(x, -28, 17, "#eceff1"); for (let j = 0; j < 4; j++) stroke([[x, -28], [x + 13 * Math.cos(c * 6 + j * TAU / 4), -28 + 13 * Math.sin(c * 6 + j * TAU / 4)]], "#8b929a", 4); }
  });
g.restore(); }
function finish(c) {
  const s = c - SEA, l = LANDS.shore, roll = 7 * (1 - out(s / 3, 2)), at = land(l, { s: 1700 - roll, x: 0, up: 2.6, hor: 640, flat: 1 }, c), p = back((s - .6) / .7);
  if (s > .6) within(() => { g.translate(CX, w_(380, 720) + w_(700, 900) * (1 - Math.min(p, 1.06))); g.scale(w_(1, .72), w_(1, .72)); for (const x of [-420, 420]) block(x - 13, 150, 26, w_(420, 620), slope(x - 13, 0, x + 13, 0, "#7d848c", "#e2e6e9", "#8b929a")); shade(() => block(-690, -270, 1380, 500, WHITE, 60), .3, 50, 24); box(-668, -248, 1336, 456, 44); line(INK, 9); for (const [x, y] of [[-626, -206], [626, -206], [-626, 166], [626, 166]]) moved(x, y, 1.9, () => bolt(0, 0)); say("Rarely", 0, 14, 290, { w: 900, align: "center", tight: -.045 }); say("The app that says no to meetings.", 0, 158, 66, { w: 700, align: "center" }); });
  const [x, y, k] = at(6.4, w_(-2.6, -1.2)); moved(x, y, k / 100, () => car(c, { hop: s < 3 ? Math.abs(Math.sin(c * Math.PI)) * 8 : 0, brake: s > 1.5 && s < 4 ? 1 : 0 }));
  // one more tries
  if (s > 6) { const up = back((s - 6) / .5), f = toppled(s, 8.6); within(() => { g.translate(w_(1690, 850), w_(1040, 1500)); g.scale(1.02, 1.02 * Math.max(.001, up) * (1 - f)); if (f < 1) { post(-46, TOP + 40); post(46, TOP + 40); invitation("late"); } }); }
}
KINDS.again = ["One last thing", "Marcus", "17:55 – 18:30", ""]; KINDS.late = ["Quick one?", "Marcus", "right now", ""];

// ---------------------------------------------------------------- the whole film

function picture(t) {
  const b = t / B + 1e-4, c = (t - T2) / B2 + 1e-4; g.globalAlpha = 1;
  if (b < 6 || (b >= 12 && b < 14) || (b >= 18 && b < 20) || (b >= 23 && b < 25)) return drive(b);
  if (b < 23) return close(b); if (b >= 30.6 && b < 31.5) { collapse(b); return card(b); } if (b >= 37.7 && b < REST || FALLS.some((f, i) => i && b >= f && b < f + (i === 3 ? 1.6 : 1.1))) { leave(b); return card(b); } if (b >= 40.6 && b < 43.4) return talk(b);
  if (b < CLEAR - .5) { wall(b, b < 28 ? { up: 6 - 3.3 * clamp((b - 25) / 1) } : b > 31.4 && b < 34 ? { k: 1.45 + .02 * (b - 32), x: -1.6 } : b > 34 && b < 37 ? { k: 1.3 + .02 * (b - 35), x: 2.2, up: 3.6 } : b > 37 && b < 40 ? { k: 1.6 + .03 * (b - 38), x: -3.4 } : {}); return card(b); }
  // colour comes up the road
  if (c < 1.2) { const u = wall(Math.min(b, 47), {}, false), p = soft((c + 1.4) / 2.6); let v; within(() => { g.beginPath(); g.arc(CX, CY - 20, p * w_(1350, 1500), 0, TAU); g.clip(); v = trip(Math.max(0, c), false); }); const m = u.map((x, i) => mix(x, v[i], p)); return moved(m[0], m[1], m[2] / 100, () => car(c, { hop: Math.abs(Math.sin(Math.max(0, c) * Math.PI)) * 13, lean: Math.max(0, Math.sin(c * Math.PI)) * .012 })); }
  if (c < SEA) return trip(c); finish(c);
}
// Whatever is driven past is filmed with an open shutter: several pictures of one moment, one over the other, or it would flicker.
const film = document.createElement("canvas"), f = film.getContext("2d"); film.width = W; film.height = H;
const OPEN = [[0, 6, 6], [12, 14, 8], [18, 20, 14], [23, 26, 24]];
let ready;
stage.draw(async (t) => {
  await (ready ??= Promise.all([600, 700, 800, 900].map((w) => document.fonts.load(`${w} 40px Overpass`)))); const b = t / B, o = OPEN.find(([a, z]) => b >= a && b < z); if (!o) return picture(t); const cut = Math.max(b >= 25 ? 25 * B : 0, ROADS.filter((r) => b >= r.from).pop().from * B);
  for (let i = 0; i < o[2]; i++) { picture(Math.max(cut, t - i / o[2] * (o[2] > 16 ? .09 : o[2] > 10 ? .035 : .014))); f.globalAlpha = 1 / (i + 1); f.drawImage(canvas, 0, 0); } g.globalAlpha = 1; g.drawImage(film, 0, 0);
});
