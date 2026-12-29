// Everything is worked out from the time alone.
const film = document.getElementById("film"), c = film.getContext("2d"), TALL = innerHeight > innerWidth, pick = (wide, tall) => (TALL ? tall : wide), W = pick(1920, 1080), H = pick(1080, 1920); film.width = W; film.height = H; // a tall picture has the desk above and the words below
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x, n = 3) => 1 - (1 - clamp(x)) ** n;
const back = (x) => { x = clamp(x); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }, PIC = {};
const NAMES = [...DESKS.flatMap((d) => [`${d.who.toLowerCase()}-w`, ...d.look.map((l) => l[0])]), "gnome-w"].filter((n, i, a) => a.indexOf(n) === i);
const logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
const ready = Promise.all([LOGO && logo.decode(), ...NAMES.map(async (n) => { const i = new Image(); i.src = `assets/desks/${n}.webp`; await i.decode(); PIC[n] = i; }), document.fonts.load("700 80px Print"), document.fonts.load("80px Hand")]);

function text(s, x, y, size, o = {}) {
  c.font = `${o.weight ?? 700} ${size}px ${o.font ?? "Print"}`; c.letterSpacing = `${(o.track ?? -.03) * size}px`; c.textAlign = o.align ?? "left"; c.textBaseline = "alphabetic"; c.fillStyle = o.ink ?? "#fff"; c.fillText(s, x, y);
}
const wide = (s, size, o = {}) => { c.font = `${o.weight ?? 700} ${size}px Print`; c.letterSpacing = `${(o.track ?? -.03) * size}px`; return c.measureText(s).width; };
const fit = (s, size, room, o = {}) => Math.min(size, size * room / wide(s, size, o)); // no wider than `room`
const box = (x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } };
// A picture fills the frame, a little larger than it needs to be, and comes nearer while one looks.
let VIEW = [1, 0, 0], ZONE = pick([0, 1080], [0, 1330]); // where the picture is on the page: from, how high
const zone = (y, h, fn) => { const old = ZONE; ZONE = [y, h]; c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip(); fn(); c.restore(); ZONE = old; };
function photo(name, z, fx = 960, fy = 540) { if (TALL) { const [top, high] = ZONE; z *= high / 1080; const x = clamp(W / 2 - fx * z, W - 1920 * z, 0), y = top + clamp(high / 2 - fy * z, high - 1080 * z, 0); VIEW = [z, x, y]; c.drawImage(PIC[name], x, y, 1920 * z, 1080 * z); return; } const x = clamp(960 - fx * z, 1920 - 1920 * z, 0), y = clamp(540 - fy * z, 1080 - 1080 * z, 0); VIEW = [z, x, y]; c.drawImage(PIC[name], x, y, 1920 * z, 1080 * z); }
const seen = (x, y) => [x * VIEW[0] + VIEW[1], y * VIEW[0] + VIEW[2]];

function badge(i, d, s) {
  const k = out(s * 1.6), t = `${d.who}, ${d.job}`; c.save(); if (TALL) c.translate(0, 60); c.globalAlpha = k; box(64, 56, 142, 76, 38, INK); text(`${i + 1} / 5`, 135, 109, 42, { align: "center" }); const w = wide(t, 42) + 60; box(222, 56, w, 76, 38, "#fff"); text(t, 252, 109, 42, { ink: INK }); c.globalAlpha = 1; c.restore();
}
function chips(d, n, s, size = 92) {
  if (TALL) { size = 128; for (;; size -= 4) if (d.look.reduce((a, l) => a + Math.max(120, wide(l[6], size) + 64), 36) <= 940) break; }          // what it knows so far, lower right
  const ws = d.look.map((l) => Math.max(120, wide(l[6], size) + 64)), gap = 18, all = ws.reduce((a, b) => a + b, 0) + gap * 2; let x = pick(1840 - all, (W - all) / 2); const y = pick(1080 - 200, 1480);
  d.look.forEach((l, i) => { const on = i < n, now = i === n - 1, k = now ? back((s - .25) * 2.6) : 1; box(x, y, ws[i], 136, 26, "rgba(23,19,31,.82)"); if (!on || now) { c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 4; c.stroke(); }
    if (on && k > 0) { c.save(); c.translate(x + ws[i] / 2, y + 68); c.scale(k, k); if (now) box(-ws[i] / 2, -68, ws[i], 136, 26, l[7] ? "#8a8496" : HOT); text(l[6], 0, size * .33, size, { align: "center", ink: l[7] && !now ? "#a9a3b5" : "#fff" }); if (l[7]) { c.fillStyle = "#fff"; c.fillRect(-ws[i] / 2 + 22, 2, (ws[i] - 44) * out((s - .7) * 3 + (now ? 0 : 9)), 9); } c.restore(); } x += ws[i] + gap; });
}
function finder([, x, y, w, h, says], s) {    // corners close in on the thing, dots run along its edge
  const k = out(s * 2.2, 4), [ax, ay] = seen(x, y), [bx, by] = seen(x + w, y + h), o = (1 - k) * 130, l = Math.max(22, ax - o), t = Math.max(pick(150, 220), ay - o), r = Math.min(W - 22, bx + o), b = Math.min(by + o, pick(1062, ZONE[1] - 24)), m = Math.min(70, (r - l) / 3, (b - t) / 3);
  c.lineCap = c.lineJoin = "round"; c.globalAlpha = clamp(s * 5);
  for (const [line, ink] of [[19, INK], [9, "#fff"]]) for (const [px, py, sx, sy] of [[l, t, 1, 1], [r, t, -1, 1], [l, b, 1, -1], [r, b, -1, -1]]) { c.beginPath(); c.moveTo(px + m * sx, py); c.lineTo(px, py); c.lineTo(px, py + m * sy); c.strokeStyle = ink; c.lineWidth = line; c.stroke(); }
  const e = back((s - .12) * 3), long = wide(says, 58) + 56; if (e > 0 && !TALL) { const beside = r + 26 + long < W - 30, lx = beside ? r + 26 : l + 30, ly = clamp(t + (beside ? 4 : 30), pick(160, 230), pick(760, 1180)); c.save(); c.translate(lx, ly + 46); c.scale(e, e); box(0, -46, long, 92, 22, "#fff"); text(says, 28, 20, 58, { ink: INK }); c.restore(); } c.globalAlpha = 1;
}
/** The words in up to two lines, about equally long, none wider than `room`: [lines, size] */
function two(t, size, room, o) {
  const all = t.split(" "); let best = [t]; if (wide(t, size, o) > room) for (let i = 1; i < all.length; i++) { const l = [all.slice(0, i).join(" "), all.slice(i).join(" ")]; if (Math.max(...l.map((x) => wide(x, 100, o))) < Math.max(...best.map((x) => wide(x, 100, o)))) best = l; } return [best, Math.min(...best.map((l) => fit(l, size, room, o)))];
}
function tallGuesses(d, s, dark, found) { // the ten guesses above, the truth below them
  zone(0, H, () => photo(`${d.who.toLowerCase()}-w`, 1.02 + s * .006, 960, 480)); c.globalAlpha = .93 * dark; c.fillStyle = d.deep; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  d.list.forEach((g, i) => { const k = out((s - .1 - i * .16) * 5), y = 250 + i * 92, hit = found && i + 1 === d.at; if (k <= 0) return; c.save(); c.globalAlpha = k * (found && !hit ? .38 : 1); const p = hit ? 1 + .05 * Math.exp(-(s - 3) * 5) * Math.cos((s - 3) * 9) : 1; c.translate(W / 2 + (1 - k) * 90, y + 39); c.scale(p, p); c.translate(-W / 2, -y - 39);
    box(84, y, 912, 78, 18, hit ? HOT : "rgba(255,255,255,.10)"); text(String(i + 1), 146, y + 54, 42, { align: "center", ink: hit ? "#fff" : "rgba(255,255,255,.6)" }); text(g, 210, y + 55, fit(g, 50, 760), {}); c.restore(); });
  if (s < 2) return; const u = s - 2, safe = !d.at, twice = d.real.length > 1, size = Math.min(twice ? 128 : 190, ...d.real.map((r) => 912 / wide(r, 100) * 100)), kk = back(u * 2.8), Y = 1300 + size * .78; c.globalAlpha = clamp(u * 6); text(SAY.real, 84, 1270, 52, { weight: 500 });
  c.save(); c.translate(84, Y); c.scale(mix(.86, 1, kk), mix(.86, 1, kk)); d.real.forEach((r, i) => text(r, 0, i * size * 1.02, size, { ink: found ? (safe ? SAFELIT : HOTLIT) : "#fff" })); c.restore(); c.globalAlpha = 1;
  if (found) { const v = s - 3, y = Y + (twice ? size * 1.02 : 0) + 106, t = safe ? d.says : SAY.found(d.at), l = safe ? SAY.never : d.says; c.globalAlpha = clamp(v * 5); text(t, 84, y - 16 * (1 - out(v * 3)), fit(t, 76, 912)); const e = v - (safe ? 3 : .9); if (e > 0) { c.globalAlpha = clamp(e * 5); const o = { weight: safe ? 700 : 500 }, [r, z] = two(l, 58, 912, o); r.forEach((x, i) => text(x, 84, y + 84 + i * 66, z, { ...o, ink: safe ? SAFELIT : "#fff" })); } c.globalAlpha = 1; }
}
function tab(says, s) { // what it is, on the lower edge of the picture
  const e = back((s - .12) * 3), z = fit(says, 66, 800), w = wide(says, z) + 72; if (e <= 0) return; c.save(); c.translate(W / 2, 1330); c.scale(e, e); box(-w / 2, -54, w, 108, 26, "#fff"); text(says, 0, z * .34, z, { ink: INK, align: "center" }); c.restore();
}
function guesses(d, s) {                       // ten guesses, then the truth, then which one it was
  const dark = out(s * 3), found = s >= 3; if (TALL) return tallGuesses(d, s, dark, found); photo(`${d.who.toLowerCase()}-w`, 1.14 + s * .006, 960, 480); c.globalAlpha = .93 * dark; c.fillStyle = d.deep; c.fillRect(0, 0, 1920, 1080); c.globalAlpha = 1;
  d.list.forEach((g, i) => { const k = out((s - .1 - i * .16) * 5), y = 146 + i * 82, hit = found && i + 1 === d.at; if (k <= 0) return; c.save(); c.translate((1 - k) * 90, 0); c.globalAlpha = k * (found && !hit ? .38 : 1); const p = hit ? 1 + .06 * Math.exp(-(s - 3) * 5) * Math.cos((s - 3) * 9) : 1; c.translate(1490, y + 34); c.scale(p, p); c.translate(-1490, -y - 34);
    box(1150, y, 690, 70, 16, hit ? HOT : "rgba(255,255,255,.10)"); text(String(i + 1), 1200, y + 48, 38, { align: "center", ink: hit ? "#fff" : "rgba(255,255,255,.6)" }); text(g, 1250, y + 49, fit(g, 44, 570), {}); c.restore(); });
  if (s < 2) return; const u = s - 2, safe = !d.at, two = d.real.length > 1, size = Math.min(210, ...d.real.map((r) => 980 / wide(r, 100) * 100)), kk = back(u * 2.8), Y = two ? 360 : 420; c.globalAlpha = clamp(u * 6); text(SAY.real, 84, 250, 52, { weight: 500 });
  c.save(); c.translate(84, Y); c.scale(mix(.86, 1, kk), mix(.86, 1, kk)); d.real.forEach((r, i) => text(r, 0, i * size * 1.05, size, { ink: found ? (safe ? SAFELIT : HOTLIT) : "#fff" })); c.restore(); c.globalAlpha = 1;
  if (found) { const v = s - 3, y = Y + (two ? size * 1.05 : 0) + 130; c.globalAlpha = clamp(v * 5); const t = safe ? d.says : SAY.found(d.at); text(t, 84, y - 16 * (1 - out(v * 3)), fit(t, 76, 1020)); if (v > (safe ? 3 : .9)) { const e = v - (safe ? 3 : .9); c.globalAlpha = clamp(e * 5); const l = safe ? SAY.never : d.says; text(l, 84, y + 92, fit(l, 58, 1020), { weight: safe ? 700 : 500, ink: safe ? SAFELIT : "#fff" }); } c.globalAlpha = 1; }
}
function round(i, s) {
  const d = DESKS[i], me = `${d.who.toLowerCase()}-w`; if (TALL) { c.fillStyle = d.deep; c.fillRect(0, 0, W, H); }
  if (s < 4) { if (TALL) { zone(0, 1330, () => photo(me, 1 + out(s / 5, 2) * .03, mix(760, 1160, ease(s / 4)), 520)); badge(i, d, s); chips(d, 0, 9); return; } photo(me, 1 + out(s / 5, 2) * .05, 960, 520); badge(i, d, s); return; }
  if (s < 10) { const n = Math.floor((s - 4) / 2), t = (s - 4) % 2, l = d.look[n], z = (l[8] ?? 1) + .02 + t * .022; const see = () => photo(l[0], z, pick(l[9], undefined) ?? l[1] + l[3] / 2, l[10] ?? l[2] + l[4] / 2); if (TALL) { const h = Math.min(1330, 1080 * 1050 / l[3]); ZONE = [1330 - h, h]; zone(1330 - h, h, see);  } else see(); finder(l, t); if (TALL) tab(l[5], t); ZONE = pick([0, 1080], [0, 1330]); badge(i, d, 9); chips(d, n + 1, t); return; }
  guesses(d, s - 10); badge(i, d, 9);
}
function intro(s) {
  if (TALL) { const i = Math.min(4, Math.floor(s / .5)), d = DESKS[i], a = out(s * 2.2 + .55), b = back((s - 1.9) * 2.4); c.fillStyle = d.deep; c.fillRect(0, 0, W, H); zone(480, 1000, () => photo(`${d.who.toLowerCase()}-w`, 1.01 + (s - i * .5) * .008, 960, 540)); const [l, z] = two(SAY.open[0], 136, 920); l.forEach((x, j) => text(x, W / 2, 250 + j * z * 1.05 - (1 - a) * 30, z, { align: "center" }));
    if (b > 0) { const [q, y] = two(SAY.open[1], 92, 860); c.save(); c.translate(W / 2, 1590); c.scale(b, b); q.forEach((x, j) => text(x, 0, j * y * 1.12, y, { align: "center" })); c.restore(); } return; }
  const i = [0, 1, 2, 3, 4][Math.min(4, Math.floor(s / .5))]; photo(`${DESKS[i].who.toLowerCase()}-w`, 1.01 + (s - i * .5) * .008, 960, 540); const a = out(s * 2.2 + .55), b = back((s - 1.9) * 2.4);
  c.save(); c.translate(960, 178 - (1 - a) * 30); c.scale(mix(.9, 1, a), mix(.9, 1, a)); text(SAY.open[0], 0, 0, fit(SAY.open[0], 132, 1740), { align: "center", ink: i === 4 ? INK : "#fff" }); c.restore();
  if (b > 0) { const t = SAY.open[1], z = fit(t, 84, 1600), w = wide(t, z) + 90; c.save(); c.translate(960, 965); c.scale(b, b); box(-w / 2, -76, w, 132, 66, INK); text(t, 0, 18, z, { align: "center" }); c.restore(); }
}
function tallScore(s, n) {
  text(SAY.score(n), W / 2, 440, fit(SAY.score(n), 300, 920), { align: "center" }); c.globalAlpha = out((s - 2) * 3); text(SAY.under, W / 2, 545, fit(SAY.under, 64, 920, { weight: 500 }), { align: "center", weight: 500 }); c.globalAlpha = 1;
  DESKS.forEach((d, i) => { const k = back((s - i * .5) * 2.4), y = 740 + i * 222; if (k <= 0) return; c.save(); c.translate(84 + 170, y); c.scale(k, k); c.save(); box(-170, -98, 340, 196, 26); c.clip(); c.drawImage(PIC[`${d.who.toLowerCase()}-w`], -180, -102, 363, 204); c.restore(); text(d.who, 220, -6, 64); text(d.at ? SAY.guess(d.at) : SAY.none, 220, 68, 60, { ink: d.at ? HOTLIT : SAFELIT }); c.restore(); });
}
function score(s) {
  c.fillStyle = INK; c.fillRect(0, 0, W, H); const n = Math.min(4, Math.floor(s / .5 + 1)); if (TALL) return tallScore(s, n); text(SAY.score(n), 960, 420, 330, { align: "center" }); c.globalAlpha = out((s - 2) * 3); text(SAY.under, 960, 528, fit(SAY.under, 66, 1600), { align: "center", weight: 500 }); c.globalAlpha = 1;
  DESKS.forEach((d, i) => { const k = back((s - i * .5) * 2.4); if (k <= 0) return; const w = 328, h = 210, x = 90 + i * 353; c.save(); c.translate(x + w / 2, 710); c.scale(k, k); c.save(); box(-w / 2, -h / 2, w, h, 26); c.clip(); c.drawImage(PIC[`${d.who.toLowerCase()}-w`], -w / 2 - 22, -h / 2 - 8, 373, 210 + 16); c.restore(); text(d.at ? SAY.guess(d.at) : SAY.none, 0, h / 2 + 78, 60, { align: "center", ink: d.at ? HOTLIT : SAFELIT }); c.restore(); });
}
const TYPE = [6.6, 9];
function app(s) {                             // the product: everybody gets a quiet message, and Keith is Keith
  c.fillStyle = CARD; c.fillRect(0, 0, W, H); const a = out(s * 2), up = out(s * 1.5, 4); c.globalAlpha = a;
  const lead = Math.min(...SAY.pitch.map((l) => fit(l, pick(104, 124), pick(880, 912)))); SAY.pitch.forEach((t, i) => { const at = [0, .3, 3, 3.3][i]; c.globalAlpha = out((s - at) * 2.4); text(t, 84, 250 + i * pick(112, 128) + (i > 1 ? pick(40, 24) : 0) + 24 * (1 - out((s - at) * 2)), lead, { ink: i > 1 ? HOT : INK }); }); c.globalAlpha = 1;
  c.save(); c.translate(0, (1 - up) * pick(700, 1200)); if (TALL) { c.translate(84, 830); c.scale(912 / 826, 912 / 826); c.translate(-1010, -110); } c.shadowColor = "rgba(40,25,10,.22)"; c.shadowBlur = 60; c.shadowOffsetY = 26; box(1010, 110, 826, 860, 36, "#fff"); c.shadowColor = "transparent";
  text(PRODUCT, 1062, 200, fit(PRODUCT, 58, 460, { weight: 800 }), { ink: INK, weight: 800 }); text(SAY.when, 1784, 198, 36, { ink: "#857f8f", weight: 500, align: "right" });
  DESKS.forEach((d, i) => { const y = 240 + i * 140, k = out((s - .8 - i * .35) * 3), done = s > 4 + i * .5 && i !== 1, me = i === 1; if (k <= 0) return; c.globalAlpha = k; c.fillStyle = "#e9e4ec"; c.fillRect(1062, y, 722, 3); c.beginPath(); c.arc(1106, y + 72, 44, 0, 7); c.fillStyle = d.back; c.fill(); text(d.who[0], 1106, y + 90, 50, { align: "center", ink: INK }); text(d.who, 1176, y + 64, 46, { ink: INK });
    const typing = me && s > TYPE[0] - 1, caught = me && s > TYPE[1] + .7, line = !d.at ? SAY.none : caught ? SAY.again + SAY.guess(1) : typing ? `${SAY.again}${TYPED.slice(0, Math.floor(clamp((s - TYPE[0]) / (TYPE[1] - TYPE[0])) * TYPED.length))}${Math.floor(s * 2) % 2 && !caught ? "" : "|"}` : SAY.guess(d.at); text(line, 1176, y + 112, 38, { ink: !d.at ? SAFE : caught ? HOT : "#6d6678", weight: 500 });
    const t = !d.at ? SAY.keep : caught ? SAY.caught : done ? SAY.changed : SAY.told, col = !d.at || done ? SAFE : caught ? HOT : "#8d8798", pop = done ? back((s - 4 - i * .5) * 3) : caught ? back((s - TYPE[1] - .7) * 3) : 1, big = caught ? 1.35 : 1, w = wide(t, 38) + 48; c.save(); c.translate(1784 - w / 2 - (caught ? 14 : 0), y + 72); c.scale(mix(.7, 1, pop) * big, mix(.7, 1, pop) * big); box(-w / 2, -33, w, 66, 33, col); text(t, 0, 13, 38, { align: "center" }); c.restore(); c.globalAlpha = 1; });
  c.restore();
}
function name(s) {
  if (TALL) { zone(620, 1300, () => photo("gnome-w", 1 + out(s / 9, 1) * .03, 1450, 560)); c.drawImage(PIC["gnome-w"], -VIEW[1] / VIEW[0] * 1.1, 1, W / VIEW[0] * 1.1, 2, 0, 0, W, 622); } else photo("gnome-w", 1.0 + out(s / 9, 1) * .03, 1400, 560); const k = out(s * 1.6, 4); c.globalAlpha = clamp(s * 4); const o = { weight: 800 }; if (LOGO) { const z = Math.min(pick(860, 860) / logo.width, pick(260, 260) / logo.height); c.drawImage(logo, 84 - (1 - k) * 60, pick(430, 380) - logo.height * z, logo.width * z, logo.height * z); } else text(PRODUCT, 84 - (1 - k) * 60, pick(430, 350), fit(PRODUCT, 268, pick(1130, 920), o), { ink: INK, ...o }); c.globalAlpha = out((s - 1) * 2); { const q = { ink: INK, weight: 600 }; const [l, z] = two(TAGLINE, pick(74, 84), pick(960, 900), q); l.forEach((x, i) => text(x, pick(96, 88), pick(540, 480) + i * z * 1.1, z, q)); } c.globalAlpha = 1;
  const b = back((s - 4) * 2.4); if (b > 0) { const t = SAY.last; c.font = "76px Hand"; c.letterSpacing = "0px"; const w = c.measureText(t).width + 80; c.save(); if (TALL) { const [x, y] = seen(1330, 226); c.translate(Math.max(x, w - 20), y); } else c.translate(1330, 226); c.scale(b, b); box(-w + 60, -170, w, 128, 40, "#fff"); c.beginPath(); c.moveTo(-40, -46); c.lineTo(34, 10); c.lineTo(10, -60); c.fill(); text(t, -w + 100, -82, 76, { font: "Hand", weight: 400, ink: INK, track: 0 }); c.restore(); }
}
stage.draw(async (t) => {
  await ready; const b = t / BEAT + 1e-4; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = "high";
  if (b < INTRO) intro(b); else if (b < SCORE) { const i = Math.min(4, Math.floor((b - INTRO) / ROUND)); round(i, b - START[i]); } else if (b < APP) score(b - SCORE); else if (b < NAME) app(b - APP); else name(b - NAME);
});
