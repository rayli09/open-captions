// Cameras, and the words that lie over the table.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const OPEN = (b) => (b > 7.4 && b < 9.2) ? 3.4 : (b >= 9.2 && b < 12.5) || (b > 23.8 && b < 30) ? 2.6 : 1.9; // the shutter, in pictures. So many small bright things in the air would flicker with a shorter one
const FAST = Object.values(PLAN).flatMap((p) => p.gone?.[0] ?? []), moments = (b) => FAST.some((at) => b > at - .1 && b < at + .7) ? 96 : 24; // a paper that is swept aside needs more, or its letters show in rows
const back = (x) => { x = clamp(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; };
const SHOTS = [ // [from beat, camera]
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
const ready = Promise.all(["700 60px Fam", "400 60px Fam", "60px Pen", "60px Typed"].map((f) => document.fonts.load(f))), desk = Object.assign(document.createElement("canvas"), { width: film.width, height: film.height }); let scene;
const shade = (on) => { g.shadowColor = on ? "#7a143c40" : "transparent"; g.shadowBlur = on ? 40 * ALL : 0; g.shadowOffsetY = on ? 16 * ALL : 0; };
function bubble(words, x, y, size, k, color, ink, corner) { if (k <= 0) return; const s = back(k); font(g, size, 700); const w = g.measureText(words).width + size * 1.1, h = size * 1.7; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = clamp(k * 4); shade(1); g.fillStyle = color; g.beginPath(); g.roundRect(0, -h / 2, w, h, corner ? [h / 2, h / 2, h / 2, 14] : [h / 2, h / 2, 14, h / 2]); g.fill(); shade(0); g.fillStyle = ink; g.textAlign = "left"; g.fillText(words, size * .55, size * .34); g.restore(); }
function row(words, x, y, size, b, color, align = "center") { font(g, size, 700, "Fam", -.035); g.textAlign = "left"; const all = words.split(" "), gap = size * .25, total = all.reduce((n, w) => n + g.measureText(w).width + gap, -gap); let at = align === "center" ? x - total / 2 : x; all.forEach((w, i) => { const k = (b - i * .22) / .45; if (k > 0) { g.save(); g.globalAlpha = clamp(k * 3); g.translate(at, y + 70 * (1 - back(k))); g.fillStyle = color; g.fillText(w, 0, 0); g.restore(); } font(g, size, 700, "Fam", -.035); at += g.measureText(w).width + gap; }); }
function search(b) { // the question stays in its field while the scraps look for the answer
  const k = back((b - 13) / .5) * (1 - into((b - 35.9) / .4)); if (k <= 0) return; const y = -90 + 170 * k, w = 1000; g.save(); g.translate(W / 2, y); shade(1); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-w / 2, -52, w, 104, 52); g.fill(); shade(0); font(g, 50, 600); g.fillStyle = INK; g.textAlign = "left"; g.fillText(ASK, -w / 2 + 112, 17);
  g.lineWidth = 11; g.lineCap = "round"; g.strokeStyle = "#1c173022"; g.beginPath(); g.arc(-w / 2 + 58, 0, 22, 0, 7); g.stroke(); g.strokeStyle = GREEN; const a = b * 2.2; g.beginPath(); if (b < 39) g.arc(-w / 2 + 58, 0, 22, a, a + 1.9); else g.arc(-w / 2 + 58, 0, 22, 0, 7); g.stroke();
  const n = SCRAPS.filter((s) => s.name !== "name" && s.name !== "site" && s.land <= b).length; font(g, 38, 500); g.fillStyle = "#1c173088"; g.textAlign = "right"; g.fillText(`${n} scraps`, w / 2 - 48, 13); g.restore();
}
function answer(b) { // the screen of the app
  const k = out((b - 43) / .7), end = into((b - 49.5) / .5); if (k <= 0 || end >= 1) return; g.save(); g.translate(W / 2, H / 2 + 1100 * (1 - k) + 1200 * end); shade(1); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-760, -400, 1520, 800, 56); g.fill(); shade(0);
  g.beginPath(); g.arc(-668, -312, 20, 0, 7); g.fillStyle = GREEN; g.fill(); say(g, NAME, -634, -294, 52, INK, 700); say(g, ASK, 690, -296, 46, "#1c173099", 500, "Fam", "right"); box(g, -690, -240, 1380, 4, 2, "#1c173014");
  row(ANSWER[0], -690, -70, 148, b - 43.3, INK, "left"); row(ANSWER[1], -690, 84, 148, b - 44.6, RED, "left");
  SOURCES.forEach((s, i) => { const t = back((b - 45.9 - i * .25) / .4); if (b < 45.9 + i * .25) return; g.save(); g.translate(-690 + i * 330, 260); g.scale(t, t); box(g, 0, -74, 306, 148, 26, "#f5f1ee"); g.save(); g.beginPath(); g.roundRect(16, -58, 116, 116, 14); g.clip(); const p = PAGES[["napkin", "mail", "invite"][i]]; g.translate(16, -58); g.scale(116 / (Math.min(p.w, p.h) * 500), 116 / (Math.min(p.w, p.h) * 500)); p.draw(g, p.w * 500, p.h * 500); g.restore(); say(g, s, 154, 6, 42, INK, 700); say(g, i ? "" : DATE, 154, 44, 24, "#1c173099", 500); g.restore(); });
  const p = back((b - 46.8) / .4); if (b > 46.8) { g.save(); g.translate(500, 260); g.scale(p, p); box(g, -190, -60, 380, 120, 60, GREEN); say(g, BUTTON, 0, 17, 54, "#fff", 700, "Fam", "center"); g.restore(); } g.restore();
}
stage.draw(async (t) => {
  await ready; scene ??= paper(desk); const n = Math.floor(t * 30 + 1e-3), b = n / 12; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1;
  const still = b < 7.9 || (b >= 43 && b < 49) || b > 54; scene(b, camera(b), still ? 1 : moments(b), OPEN(b) / 12); g.drawImage(desk, 0, 0, W, H);
  if (b < 8.4) { const up = 700 * into((b - 7.7) / .6); g.save(); g.translate(0, -up); bubble(ASK, 120, 170, 118, (b + .25) / .45, INK, "#fff", 1); REPLIES.forEach(([at, w], i) => bubble(w, [1130, 1010, 1190, 1120][i], 380 + i * 172, 88, (b - at) / .4, "#fff", INK, 0)); g.restore(); }
  for (const [from, to, w] of LINES) if (b >= from && b < to) row(w, 960, 205, 150, b - from, INK);
  search(b); answer(b);
  if (b >= 53) { row(`${TAG[0]} ${TAG[1]}`, 960, 900, 92, b - 53.2, INK); bubble(`${LAST[0]}: ${LAST[1]}`, 1010, 215, 76, (b - 56.5) / .4, "#fff", INK, 1); }
});
