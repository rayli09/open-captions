// Cameras, and the words that lie over the table.
const film = document.getElementById("film"), W = pick(1920, 1080), H = pick(1080, 1920), ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const OPEN = (b) => (b > 7.4 && b < 9.2) ? 3.4 : (b >= 9.2 && b < 12.5) || (b > 23.8 && b < 30) ? 2.6 : 1.9; // the shutter, in pictures. So many small bright things in the air would flicker with a shorter one
const FAST = Object.values(PLAN).flatMap((p) => p.gone?.[0] ?? []), moments = (b) => FAST.some((at) => b > at - .1 && b < at + .7) ? 96 : 24; // a paper that is swept aside needs more, or its letters show in rows
const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; };
const SHOTS = TALL ? [ // the same views on a tall page: from further away, the papers above, the heap below
  [0, (b) => ({ to: [0, -.62], far: mix(11.3, 10.9, soft(b / 8)), tilt: .2, roll: -.02 })],
  [8, (b) => ({ to: [0, -.62 - 1.2 * into((b - 8) / 1.4)], far: 10.9 + .8 * soft((b - 8) / 1.25), tilt: .2, roll: -.02 })],
  [9.25, (b) => ({ to: [0, -1.75, .2], far: 13 - .18 * (b - 9.25), tilt: .62, roll: .03 })],
  [13, (b) => ({ to: [0, -.35], far: 13.2 - .09 * (b - 13), tilt: .36 })],
  [17.25, (b) => ({ to: [0, 1.3 - .06 * (b - 17.25)], far: 7.4 - .2 * (b - 17.25), tilt: .22, roll: .04 })],
  [19.5, (b) => ({ to: [0, -.35], far: 13 - .14 * (b - 19.5), tilt: .42, turn: .2 })],
  [22, (b) => ({ to: [0, 1.5], far: 9.6 - .2 * (b - 22), tilt: .2, roll: -.05 })],
  [24.5, (b) => ({ to: [0, .55], far: 11 - .16 * (b - 24.5), tilt: .28 + .02 * (b - 24.5), roll: .02 })],
  [30, (b) => ({ to: [0, -.35], far: 12.8 - .08 * (b - 30), tilt: .46, turn: -.2 })],
  [33, (b) => ({ to: [0, 1.35 + .4 * soft((b - 33) / 3)], far: 9.6 - .5 * soft((b - 33) / 3), tilt: .24 })],
  [36.75, (b) => ({ to: [0, 1.75], far: 8.9 - .12 * (b - 36.75), tilt: .2, roll: .03 })],
  [39.75, (b) => ({ to: [0, -.05], far: 12.4 - .3 * out((b - 39.75) / 3), tilt: .26 })],
  [43, () => ({ to: [0, -.05], far: 12.1, tilt: .26 })],
  [50, (b) => ({ to: [0, 30 - .35], far: 17.4 - .9 * out((b - 50) / 4), tilt: .24, roll: 0 })],
] : [ // [from beat, camera]
  [0, (b) => ({ to: [.52, .2], far: mix(4.35, 4.0, soft(b / 8)), tilt: .3, roll: -.03 })],
  [8, (b) => ({ to: [.52 - .5 * into((b - 8) / 1.4), .2], far: 4.0 + .5 * soft((b - 8) / 1.25), tilt: .3, roll: -.03 })],
  [9.25, (b) => ({ to: [-2.0, .75, .2], far: 7.4 - .12 * (b - 9.25), tilt: .72, roll: .04 })],
  [13, (b) => ({ to: [0, 0], far: 7.4 - .06 * (b - 13), tilt: .42 })],
  [17.25, (b) => ({ to: [1.72, -.28 - .06 * (b - 17.25)], far: 3.5 - .12 * (b - 17.25), tilt: .25, roll: .05 })],
  [19.5, (b) => ({ to: [.1, 0], far: 6.7 - .1 * (b - 19.5), tilt: .5, turn: .25 })],
  [22, (b) => ({ to: [1.75, .12], far: 3.9 - .12 * (b - 22), tilt: .22, roll: -.06 })],
  [24.5, (b) => ({ to: [.75, 0], far: 5.6 - .12 * (b - 24.5), tilt: .32 + .02 * (b - 24.5), roll: .02 })],
  [30, (b) => ({ to: [.2, 0], far: 6.6 - .05 * (b - 30), tilt: .55, turn: -.25 })],
  [33, (b) => ({ to: [1.75, -.1], far: 4.75 - .3 * soft((b - 33) / 3), tilt: .26 })],
  [36.75, (b) => ({ to: [1.7, -.17], far: 4.12 - .07 * (b - 36.75), tilt: .22, roll: .04 })],
  [39.75, (b) => { const k = out((b - 39.75) / 1.6); return { to: [mix(1.4, -.3, k), -.1], far: mix(4.2, 6.3, k), tilt: .3 }; }],
  [43, () => ({ to: [-.3, -.1], far: 6.2, tilt: .3 })],
  [50, (b) => ({ to: [0, 30 - .35], far: 6.7 - .75 * out((b - 50) / 4), tilt: .3, roll: 0 })],
];
const camera = (from) => { const shot = SHOTS.findLast(([a]) => from >= a - 1e-6); return (b) => shot[1](b); };
const ready = Promise.all([LOGO && logo.decode(), ...["700 60px Fam", "400 60px Fam", "60px Pen", "60px Typed"].map((f) => document.fonts.load(f))]), desk = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }); let scene;
const shade = (on) => { g.shadowColor = on ? "#7a143c40" : "transparent"; g.shadowBlur = on ? 40 * ALL : 0; g.shadowOffsetY = on ? 16 * ALL : 0; };
const fits = (words, size, room, weight = 700, tight = -.02) => { font(g, size, weight, "Fam", tight); return Math.min(size, size * room / g.measureText(words).width); };
/** Words in up to `most` lines of about the same length: [lines, size]. */
function laid(words, size, room, most) {
  const long = (l, s) => { font(g, s, 700, "Fam", -.035); return g.measureText(l).width; }, set = (s, r) => { const list = [""]; words.split(" ").forEach((w) => { const next = `${list.at(-1)} ${w}`.trim(); if (list.length < most && list.at(-1) && long(next, s) > r) list.push(w); else list[list.length - 1] = next; }); return list; };
  for (let s = size; ; s *= .97) { let list = set(s, room); if (list.some((l) => long(l, s) > room) && s > 12) continue; for (let r = room * .97; list.length > 1; r *= .97) { const next = set(s, r); if (next.length > list.length || next.some((l) => long(l, s) > r)) break; list = next; } return [list, s]; }
}
function bubble(words, x, y, size, k, color, ink, corner, room = 1700, right = 0) { if (k <= 0) return; const s = back(k); size = fits(words, size, room - size * 1.1); font(g, size, 700); if (right) x -= g.measureText(words).width + size * 1.1; const w = g.measureText(words).width + size * 1.1, h = size * 1.7; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(k * 4); shade(1); g.fillStyle = color; g.beginPath(); g.roundRect(0, -h / 2, w, h, corner ? [h / 2, h / 2, h / 2, 14] : [h / 2, h / 2, 14, h / 2]); g.fill(); shade(0); g.fillStyle = ink; g.textAlign = "left"; g.fillText(words, size * .55, size * .34); g.restore(); }
function row(words, x, y, size, b, color, align = "center") { font(g, size, 700, "Fam", -.035); g.textAlign = "left"; const all = words.split(" "), gap = size * .25, total = all.reduce((n, w) => n + g.measureText(w).width + gap, -gap); let at = align === "center" ? x - total / 2 : x; all.forEach((w, i) => { const k = (b - i * .22) / .45; if (k > 0) { g.save(); g.globalAlpha = clamp(k * 3); g.translate(at, y + 70 * (1 - back(k))); g.fillStyle = color; g.fillText(w, 0, 0); g.restore(); } font(g, size, 700, "Fam", -.035); at += g.measureText(w).width + gap; }); }
function rows(words, x, y, size, b, color, align, room, most) { const [list, s] = laid(words, size, room, most); let n = 0; list.forEach((l, i) => { row(l, x, y + i * s * 1.06, s, b - n * .22, color, align); n += l.split(" ").length; }); }
function search(b) { // the question stays in its field while the scraps look for the answer
  const k = back((b - 13) / .5) * (1 - into((b - 35.9) / .4)); if (k <= 0) return; const y = -90 + pick(170, 260) * k, w = 1000; g.save(); g.translate(W / 2, y); shade(1); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-w / 2, -52, w, 104, 52); g.fill(); shade(0); font(g, fits(ASK, 50, 630, 600), 600); g.fillStyle = INK; g.textAlign = "left"; g.fillText(ASK, -w / 2 + 112, 17);
  g.lineWidth = 11; g.lineCap = "round"; g.strokeStyle = "#1c173022"; g.beginPath(); g.arc(-w / 2 + 58, 0, 22, 0, 7); g.stroke(); g.strokeStyle = GREEN; const a = b * 2.2; g.beginPath(); if (b < 39) g.arc(-w / 2 + 58, 0, 22, a, a + 1.9); else g.arc(-w / 2 + 58, 0, 22, 0, 7); g.stroke();
  const n = SCRAPS.filter((s) => s.name !== "name" && s.name !== "site" && s.land <= b).length; font(g, 38, 500); g.fillStyle = "#1c173088"; g.textAlign = "right"; g.fillText(`${n} ${COUNT}`, w / 2 - 48, 13); g.restore();
}
function answer(b) { // the screen of the app
  const k = out((b - 43) / .7), end = into((b - 49.5) / .5); if (k <= 0 || end >= 1) return; g.save(); g.translate(W / 2, H / 2 + pick(1100, 1700) * (1 - k) + pick(1200, 1700) * end); shade(1); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(...pick([-760, -400, 1520, 800], [-500, -620, 1000, 1240]), 56); g.fill(); shade(0); if (TALL) return tallAnswer(b);
  g.beginPath(); g.arc(-668, -312, 20, 0, 7); g.fillStyle = GREEN; g.fill(); say(g, NAME, -634, -294, 52, INK, 700, "Fam", "left", 560); say(g, ASK, 690, -296, 46, "#1c173099", 500, "Fam", "right", 700); box(g, -690, -240, 1380, 4, 2, "#1c173014");
  const as = Math.min(...ANSWER.map((l) => fits(l, 148, 1340, 700, -.035))); row(ANSWER[0], -690, -70, as, b - 43.3, INK, "left"); row(ANSWER[1], -690, 84, as, b - 44.6, RED, "left");
  SOURCES.forEach((s, i) => { const t = back((b - 45.9 - i * .25) / .4); if (b < 45.9 + i * .25) return; g.save(); g.translate(-690 + i * 330, 260); g.scale(t, t); source(s, i); g.restore(); });
  const p = back((b - 46.8) / .4); if (b > 46.8) { g.save(); g.translate(500, 260); g.scale(p, p); go(); g.restore(); } g.restore();
}
function source(s, i) { box(g, 0, -74, 306, 148, 26, "#f5f1ee"); g.save(); g.beginPath(); g.roundRect(16, -58, 116, 116, 14); g.clip(); const p = PAGES[["napkin", "mail", "invite"][i]]; g.translate(16, -58); g.scale(116 / (Math.min(p.w, p.h) * 500), 116 / (Math.min(p.w, p.h) * 500)); p.draw(g, p.w * 500, p.h * 500); g.restore(); say(g, s, 154, 6, 42, INK, 700, "Fam", "left", 142); say(g, i ? "" : DATE, 154, 44, 24, "#1c173099", 500, "Fam", "left", 142); }
const go = () => { box(g, -190, -60, 380, 120, 60, GREEN); say(g, BUTTON, 0, 17, 54, "#fff", 700, "Fam", "center", 320); };
function tallAnswer(b) { // the same, one thing below the other
  g.beginPath(); g.arc(-418, -532, 20, 0, 7); g.fillStyle = GREEN; g.fill(); say(g, NAME, -384, -514, 56, INK, 700, "Fam", "left", 800); say(g, ASK, -440, -420, 50, "#1c173099", 500, "Fam", "left", 880); box(g, -440, -370, 880, 4, 2, "#1c173014");
  rows(ANSWER[0], -440, -220, 140, b - 43.3, INK, "left", 890, 2); rows(ANSWER[1], -440, 100, 140, b - 44.6, RED, "left", 890, 2);
  SOURCES.forEach((s, i) => { if (b < 45.9 + i * .25) return; const t = .94 * back((b - 45.9 - i * .25) / .4); g.save(); g.translate(-446 + i * 302, 370); g.scale(t, t); source(s, i); g.restore(); });
  const p = back((b - 46.8) / .4) * 1.15; if (b > 46.8) { g.save(); g.translate(0, 525); g.scale(p, p); go(); g.restore(); } g.restore();
}
stage.draw(async (t) => {
  await ready; scene ??= paper(desk); const n = Math.floor(t * 30 + 1e-3), b = n / 12; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1;
  const still = b < 7.9 || (b >= 43 && b < 49) || b > 54; scene(b, camera(b), still ? 1 : moments(b), OPEN(b) / 12); g.drawImage(desk, 0, 0, W, H);
  if (b < 8.4) { const up = 700 * into((b - 7.7) / .6); g.save(); g.translate(0, pick(-1, -2.2) * up); bubble(ASK, pick(120, 60), pick(170, 220), pick(118, 104), (b + .25) / .45, INK, "#fff", 1, pick(1700, 960)); REPLIES.forEach(([at, w], i) => bubble(w, pick([1130, 1010, 1190, 1120], [1000, 880, 1020, 930])[i], pick(380, 1170) + i * pick(172, 176), pick(88, 96), (b - at) / .4, "#fff", INK, 0, pick(720, 900), TALL)); g.restore(); }
  for (const [from, to, w] of LINES) if (b >= from && b < to) TALL ? rows(w, W / 2, 330, 150, b - from, INK, "center", 960, 2) : row(w, 960, 205, fits(w, 150, 1780, 700, -.035), b - from, INK);
  search(b); answer(b);
  if (b >= 53) { const tag = `${TAG[0]} ${TAG[1]}`; if (TALL) { TAG.forEach((l, i) => { const [list, s] = laid(l, 104, 940, 2); rows(l, W / 2, 1310 + i * 130, s, b - 53.2 - i * .5, INK, "center", 940, 2); }); } else row(tag, 960, 900, fits(tag, 92, 1760, 700, -.035), b - 53.2, INK); bubble(`${LAST[0]}: ${LAST[1]}`, pick(1010, 1000), pick(215, 560), pick(76, 84), (b - 56.5) / .4, "#fff", INK, 1, pick(860, 900), TALL); }
});
