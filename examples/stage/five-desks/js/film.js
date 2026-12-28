// Everything is worked out from the time alone.
const film = document.getElementById("film"), c = film.getContext("2d"), INK = "#17131f", HOT = "#ff4b33", SAFE = "#12a866";
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const back = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }, PIC = {};
const NAMES = [...DESKS.flatMap((d) => [`${d.who.toLowerCase()}-w`, ...d.look.map((l) => l[0])]), "gnome-w"].filter((n, i, a) => a.indexOf(n) === i);
const ready = Promise.all([...NAMES.map(async (n) => { const i = new Image(); i.src = `assets/desks/${n}.webp`; await i.decode(); PIC[n] = i; }), document.fonts.load("700 80px Print"), document.fonts.load("80px Hand")]);

function text(s, x, y, size, o = {}) {
  c.font = `${o.weight ?? 700} ${size}px ${o.font ?? "Print"}`; c.letterSpacing = `${(o.track ?? -.03) * size}px`; c.textAlign = o.align ?? "left"; c.textBaseline = "alphabetic"; c.fillStyle = o.ink ?? "#fff"; c.fillText(s, x, y);
}
const wide = (s, size, o = {}) => { c.font = `${o.weight ?? 700} ${size}px Print`; c.letterSpacing = `${(o.track ?? -.03) * size}px`; return c.measureText(s).width; };
const box = (x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } };
// A picture fills the frame, a little larger than it needs to be, and comes nearer while one looks.
let VIEW = [1, 0, 0];
function photo(name, z, fx = 960, fy = 540) { const x = clamp(960 - fx * z, 1920 - 1920 * z, 0), y = clamp(540 - fy * z, 1080 - 1080 * z, 0); VIEW = [z, x, y]; c.drawImage(PIC[name], x, y, 1920 * z, 1080 * z); }
const seen = (x, y) => [x * VIEW[0] + VIEW[1], y * VIEW[0] + VIEW[2]];

function badge(i, d, s) {
  const k = out(s * 1.6), t = `${d.who}, ${d.job}`; c.globalAlpha = k; box(64, 56, 142, 76, 38, INK); text(`${i + 1} / 5`, 135, 109, 42, { align: "center" }); const w = wide(t, 42) + 60; box(222, 56, w, 76, 38, "#fff"); text(t, 252, 109, 42, { ink: INK }); c.globalAlpha = 1;
}
function chips(d, n, s, size = 92) {          // what it knows so far, lower right
  const ws = d.look.map((l) => Math.max(120, wide(l[6], size) + 64)), gap = 18, all = ws.reduce((a, b) => a + b, 0) + gap * 2; let x = 1840 - all; const y = 1080 - 200;
  d.look.forEach((l, i) => { const on = i < n, now = i === n - 1, k = now ? back((s - .25) * 2.6) : 1; box(x, y, ws[i], 136, 26, "rgba(23,19,31,.82)"); if (!on || now) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 4; c.stroke(); }
    if (on && k > 0) { c.save(); c.translate(x + ws[i] / 2, y + 68); c.scale(k, k); if (now) box(-ws[i] / 2, -68, ws[i], 136, 26, l[7] ? "#8a8496" : HOT); text(l[6], 0, size * .33, size, { align: "center", ink: l[7] && !now ? "#a9a3b5" : "#fff" }); if (l[7]) { c.fillStyle = "#fff"; c.fillRect(-ws[i] / 2 + 22, 2, (ws[i] - 44) * out((s - .7) * 3 + (now ? 0 : 9)), 9); } c.restore(); } x += ws[i] + gap; });
}
function finder([, x, y, w, h, says], s) {    // corners close in on the thing, dots run along its edge
  const k = out(s * 2.2, 4), [ax, ay] = seen(x, y), [bx, by] = seen(x + w, y + h), o = (1 - k) * 130, l = Math.max(22, ax - o), t = Math.max(150, ay - o), r = Math.min(1898, bx + o), b = Math.min(by + o, 1062), m = Math.min(70, (r - l) / 3, (b - t) / 3);
  c.lineCap = c.lineJoin = "round"; c.globalAlpha = clamp(s * 5);
  for (const [line, ink] of [[19, INK], [9, "#fff"]]) for (const [px, py, sx, sy] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { c.beginPath(); c.moveTo(px + m * sx, py); c.lineTo(px, py); c.lineTo(px, py + m * sy); c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
  const e = back((s - .12) * 3), W = wide(says, 58) + 56; if (e > 0) { const beside = r + 26 + W < 1890, lx = beside ? r + 26 : l + 30, ly = clamp(t + (beside ? 4 : 30), 160, 760); c.save(); c.translate(lx, ly + 46); c.scale(e, e); box(0, -46, W, 92, 22, "#fff"); text(says, 28, 20, 58, { ink: INK }); c.restore(); } c.globalAlpha = 1;
}
function guesses(d, s) {                       // ten guesses, then the truth, then which one it was
  const dark = out(s * 3), found = s >= 3; photo(`${d.who.toLowerCase()}-w`, 1.14 + s * .006, 960, 480); c.globalAlpha = .93 * dark; c.fillStyle = d.deep; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 1;
  d.list.forEach((g, i) => { const k = out((s - .1 - i * .16) * 5), y = 146 + i * 82, hit = found && i + 1 === d.at; if (k <= 0) return; c.save(); c.translate((1 - k) * 90, 0); c.globalAlpha = k * (found && !hit ? .38 : 1); const p = hit ? 1 + .06 * Math.exp(-(s - 3) * 5) * Math.cos((s - 3) * 9) : 1; c.translate(1490, y + 34); c.scale(p, p); c.translate(-1490, -y - 34);
    box(1150, y, 690, 70, 16, hit ? HOT : "rgba(255,255,255,.10)"); text(String(i + 1), 1200, y + 48, 38, { align: "center", ink: hit ? "#fff" : "rgba(255,255,255,.6)" }); text(g, 1250, y + 49, 44, {}); c.restore(); });
  if (s < 2) return; const u = s - 2, safe = !d.at, two = d.real.length > 1, size = Math.min(210, ...d.real.map((r) => 980 / wide(r, 100) * 100)), kk = back(u * 2.8), Y = two ? 360 : 420; c.globalAlpha = clamp(u * 6); text("The real password", 84, 250, 52, { weight: 500 });
  c.save(); c.translate(84, Y); c.scale(mix(.86, 1, kk), mix(.86, 1, kk)); d.real.forEach((r, i) => text(r, 0, i * size * 1.05, size, { ink: found ? (safe ? "#4be39a" : "#ff8a70") : "#fff" })); c.restore(); c.globalAlpha = 1;
  if (found) { const v = s - 3, y = Y + (two ? size * 1.05 : 0) + 130; c.globalAlpha = clamp(v * 5); const t = safe ? d.says : `Found on guess ${d.at}.`; text(t, 84, y - 16 * (1 - out(v * 3)), 76); if (v > (safe ? 3 : .9)) { const e = v - (safe ? 3 : .9); c.globalAlpha = clamp(e * 5); text(safe ? "Not in ten billion." : d.says, 84, y + 92, 58, { weight: safe ? 700 : 500, ink: safe ? "#4be39a" : "#fff" }); } c.globalAlpha = 1; }
}
function round(i, s) {
  const d = DESKS[i], me = `${d.who.toLowerCase()}-w`; if (s < 4) { photo(me, 1 + out(s / 5, 2) * .05, 960, 520); badge(i, d, s); return; }
  if (s < 10) { const n = Math.floor((s - 4) / 2), t = (s - 4) % 2, l = d.look[n], z = (l[8] ?? 1) + .02 + t * .022; photo(l[0], z, l[9] ?? l[1] + l[3] / 2, l[10] ?? l[2] + l[4] / 2); finder(l, t); badge(i, d, 9); chips(d, n + 1, t); return; }
  guesses(d, s - 10); badge(i, d, 9);
}
function intro(s) {
  const i = [0, 1, 2, 3, 4][Math.min(4, Math.floor(s / .5))]; photo(`${DESKS[i].who.toLowerCase()}-w`, 1.01 + (s - i * .5) * .008, 960, 540); const a = out(s * 2.2 + .55), b = back((s - 1.9) * 2.4);
  c.save(); c.translate(960, 178 - (1 - a) * 30); c.scale(mix(.9, 1, a), mix(.9, 1, a)); text("We showed it five desks.", 0, 0, 132, { align: "center", ink: i === 4 ? INK : "#fff" }); c.restore();
  if (b > 0) { const t = "Can it guess the passwords?", w = wide(t, 84) + 90; c.save(); c.translate(960, 965); c.scale(b, b); box(-w / 2, -76, w, 132, 66, INK); text(t, 0, 18, 84, { align: "center" }); c.restore(); }
}
function score(s) {
  c.fillStyle = INK; c.fillRect(0, 0, 1920, 1080); const n = Math.min(4, Math.floor(s / .5 + 1)); text(`${n} of 5`, 960, 420, 330, { align: "center" }); c.globalAlpha = out((s - 2) * 3); text("guessed in ten tries or less", 960, 528, 66, { align: "center", weight: 500 }); c.globalAlpha = 1;
  DESKS.forEach((d, i) => { const k = back((s - i * .5) * 2.4); if (k <= 0) return; const w = 328, h = 210, x = 90 + i * 353; c.save(); c.translate(x + w / 2, 710); c.scale(k, k); c.save(); box(-w / 2, -h / 2, w, h, 26); c.clip(); c.drawImage(PIC[`${d.who.toLowerCase()}-w`], -w / 2 - 22, -h / 2 - 8, 373, 210 + 16); c.restore(); text(d.at ? `guess ${d.at}` : "no idea", 0, h / 2 + 78, 60, { align: "center", ink: d.at ? "#ff8a70" : "#4be39a" }); c.restore(); });
}
const TYPED = "Biscuit2020!", TYPE = [6.6, 9];
function app(s) {                             // the product: everybody gets a quiet message, and Keith is Keith
  c.fillStyle = "#ece7df"; c.fillRect(0, 0, 1920, 1080); const a = out(s * 2), up = out(s * 1.5, 4); c.globalAlpha = a;
  [["It guesses your", 0], ["team’s passwords.", .3], ["Before somebody", 3], ["else does.", 3.3]].forEach(([t, at], i) => { c.globalAlpha = out((s - at) * 2.4); text(t, 84, 250 + i * 112 + (i > 1 ? 40 : 0) + 24 * (1 - out((s - at) * 2)), 104, { ink: i > 1 ? HOT : INK }); }); c.globalAlpha = 1;
  c.save(); c.translate(0, (1 - up) * 700); c.shadowColor = "rgba(40,25,10,.22)"; c.shadowBlur = 60; c.shadowOffsetY = 26; box(1010, 110, 826, 860, 36, "#fff"); c.shadowColor = "transparent";
  text("Evidently", 1062, 200, 58, { ink: INK, weight: 800 }); text("Monday, 9:00", 1784, 198, 36, { ink: "#857f8f", weight: 500, align: "right" });
  DESKS.forEach((d, i) => { const y = 240 + i * 140, k = out((s - .8 - i * .35) * 3), done = s > 4 + i * .5 && i !== 1, me = i === 1; if (k <= 0) return; c.globalAlpha = k; c.fillStyle = "#e9e4ec"; c.fillRect(1062, y, 722, 3); c.beginPath(); c.arc(1106, y + 72, 44, 0, 7); c.fillStyle = d.back; c.fill(); text(d.who[0], 1106, y + 90, 50, { align: "center", ink: INK }); text(d.who, 1176, y + 64, 46, { ink: INK });
    const typing = me && s > TYPE[0] - 1, caught = me && s > TYPE[1] + .7, line = !d.at ? "no idea" : caught ? "new one: guess 1" : typing ? `new one: ${TYPED.slice(0, Math.floor(clamp((s - TYPE[0]) / (TYPE[1] - TYPE[0])) * TYPED.length))}${Math.floor(s * 2) % 2 && !caught ? "" : "|"}` : `guess ${d.at}`; text(line, 1176, y + 112, 38, { ink: !d.at ? SAFE : caught ? HOT : "#6d6678", weight: 500 });
    const t = !d.at ? "Keep it" : caught ? "Keith." : done ? "Changed" : "Told", col = !d.at || done ? SAFE : caught ? HOT : "#8d8798", pop = done ? back((s - 4 - i * .5) * 3) : caught ? back((s - TYPE[1] - .7) * 3) : 1, big = caught ? 1.35 : 1, w = wide(t, 38) + 48; c.save(); c.translate(1784 - w / 2 - (caught ? 14 : 0), y + 72); c.scale(mix(.7, 1, pop) * big, mix(.7, 1, pop) * big); box(-w / 2, -33, w, 66, 33, col); text(t, 0, 13, 38, { align: "center" }); c.restore(); c.globalAlpha = 1; });
  c.restore();
}
function name(s) {
  photo("gnome-w", 1.0 + out(s / 9, 1) * .03, 1400, 560); const k = out(s * 1.6, 4); c.globalAlpha = clamp(s * 4); text("Evidently", 84 - (1 - k) * 60, 430, 268, { ink: INK, weight: 800 }); c.globalAlpha = out((s - 1) * 2); text("Better us than them.", 96, 540, 74, { ink: INK, weight: 600 }); c.globalAlpha = 1;
  const b = back((s - 4) * 2.4); if (b > 0) { const t = "I do hate Mondays."; c.font = "76px Hand"; c.letterSpacing = "0px"; const w = c.measureText(t).width + 80; c.save(); c.translate(1330, 226); c.scale(b, b); box(-w + 60, -170, w, 128, 40, "#fff"); c.beginPath(); c.moveTo(-40, -46); c.lineTo(34, 10); c.lineTo(10, -60); c.fill(); text(t, -w + 100, -82, 76, { font: "Hand", weight: 400, ink: INK, track: 0 }); c.restore(); }
}
stage.draw(async (t) => {
  await ready; const b = t / BEAT + 1e-4; c.setTransform(film.width / 1920, 0, 0, film.height / 1080, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = "high";
  if (b < INTRO) intro(b); else if (b < SCORE) { const i = Math.min(4, Math.floor((b - INTRO) / ROUND)); round(i, b - START[i]); } else if (b < APP) score(b - SCORE); else if (b < NAME) app(b - APP); else name(b - NAME);
});
