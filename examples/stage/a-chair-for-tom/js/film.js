// What happens, drawn from the time alone.
const canvas = Object.assign(document.getElementById("film"), { width: innerWidth, height: innerHeight }), CX = 1000, CY = 312; // the calendar's upper left corner
let g = canvas.getContext("2d");
// Every sheet that ever turns: when, the day on it, the day under it, forwards or back.
const RUNS = []; { let at = RUN; for (let i = 0; at < OUT - 1; i++) { RUNS.push([at, 39 + Math.round(26 * i + 11 * (1.19 ** i - 1))]); at += Math.max(.115, 1.1 * .74 ** i); } }
const SHEETS = [...MOVES.flatMap(([at, a, z, n, gap]) => Array.from({ length: n }, (_, i) => { const d = (k) => Math.round(a + (z - a) * k / n); return z > a ? { at: at + i * gap, front: d(i), under: d(i + 1), on: true, long: n > 2 ? 1 : 1.25 } : { at: at + i * gap, front: d(i + 1), under: d(i), on: false, long: n > 2 ? 1 : 1.25 }; })), ...RUNS.map(([at, day], i) => ({ at, front: day, under: RUNS[i + 1]?.[1] ?? null, on: true, long: i < 3 ? 1.1 : .9 }))].sort((a, b) => a.at - b.at);
const scene = (b) => { let k = 0; while (k < ASKS.length - 1 && b >= ASKS[k + 1][0]) k++; return k; };
const INKS = ["#e8452c", "#0f8f62", "#d63a7d", "#c2301a", "#1672c4", "#6a48d8", "#2b3fe6"];
// How hard the calendar has just been hit.
const HITS = [[7, 1], [TOM, .5], [15.2, 1], [21, .5], [CHAIR + .4, .9], ...[0, 1, 2, 3, 4].map((i) => [BAND + .5 + i * .4, .35]), [31, 1.2], [37.6, .4], [38.6, .6], [45, .5], [OUT, 1.6], ...[0, 1, 2, 3, 4].map((i) => [CHAIRS + .35 + i * .5, .6])], jolt = (b) => HITS.reduce((s, [at, v]) => s + (b > at && b < at + 2 ? v * Math.exp(-(b - at) * 3.4) * Math.sin((b - at) * 15) : 0), 0);
const hopAt = (b, i = 0) => HITS.reduce((s, [at, v]) => { const x = b - at - i * .05; return s + (x > 0 && x < .9 ? v * 46 * 4 * (x / .9) * (1 - x / .9) : 0); }, 0);
function calendar(b, ink) {
  const x = CX, y = CY, now = SHEETS.filter((s) => b >= s.at && b < s.at + s.long), past = SHEETS.filter((s) => b >= s.at);
  let under = 0; for (const s of past) { if (s.on) under = s.under; else if (b >= s.at + s.long) under = s.front; } const back = now.filter((s) => !s.on); if (back.length) { const landed = past.filter((s) => !s.on && b >= s.at + s.long && s.at > back[0].at - 4); under = landed.length ? landed[landed.length - 1].front : back[0].under; }
  const p = (s) => { const q = (b - s.at) / s.long; return s.on ? q : 1 - q; }, busy = now.length;
  g.fillStyle = "rgba(20,15,40,.20)"; g.beginPath(); g.roundRect(x - 6, y + 22, PW + 34, PH + 22, 14); g.fill();
  for (const s of now) sheet(g, pageOf(s.front, ink), p(s), x, y, true);
  const thick = under === null ? 0 : 6; for (let k = thick; k > 0; k--) { g.fillStyle = k % 2 ? "#d9d3c2" : "#f5f0e2"; g.fillRect(x + k * 1.2, y + k * 2.4, PW, PH); }
  g.drawImage(under === null ? backBoard() : pageOf(under, ink), x, y, PW, PH);
  if (b > LIFT[0] && b < LIFT[1]) { const q = Math.sin(Math.PI * ramp(b, ...LIFT)) ** .8 * .30; g.drawImage(pageOf(40, ink), x, y, PW, PH); g.fillStyle = "rgba(60,45,30,.16)"; g.fillRect(x, y, PW, PH); sheet(g, pageOf(39, ink), q, x, y, false); }
  if (busy) { g.fillStyle = `rgba(60,45,30,${.14 * Math.min(1, busy)})`; g.fillRect(x, y, PW, PH); }
  for (const s of (now[0]?.on ? [...now].reverse() : now)) sheet(g, pageOf(s.front, ink), p(s), x, y, false);
  rings(g, x, y);
}
// Many pages in a second would flicker. So where they turn fast the calendar is the average of a fifth of a second, as if the shutter stood open.
const thick = (b) => SHEETS.reduce((s, x) => s + Math.max(0, 1 - Math.abs(b - x.at - .5) / 1.3), 0), openFor = (b) => (b > 57 ? 1 : .5) * ease(ramp(thick(b), 1.15, 2.5)), MIXED = 22, one = new OffscreenCanvas(canvas.width, canvas.height), sum = new OffscreenCanvas(canvas.width, canvas.height);
function turning(b, ink) {
  const wide = openFor(b); if (wide < .03) return calendar(b, ink); const m = g.getTransform(), q = one.getContext("2d"), a = sum.getContext("2d"), real = g;
  for (let i = 0; i < MIXED; i++) { q.setTransform(1, 0, 0, 1, 0, 0); q.drawImage(canvas, 0, 0); q.setTransform(m); g = q; calendar(clamp(b + ((i + .5) / MIXED - .5) * wide, 0, END), ink); g = real; a.globalAlpha = 1 / (i + 1); a.drawImage(one, 0, 0); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(sum, 0, 0); g.setTransform(m);
}
// Loose sheets, once there is no holding them.
const LOOSE = Array.from({ length: 8 }, (_, i) => { const r = (k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); }; return { at: 57.6 + 5.2 * (i / 8) ** .8, dx: (r(1) - .8) * 2300, up: 500 + 900 * r(2), turn: (r(3) - .5) * 7, size: .3 + .4 * r(4) ** 2, day: RUNS[Math.min(RUNS.length - 1, 8 + i * 4)][1], flap: r(5) * 6 }; });
function loose(b) { for (const s of LOOSE) { const x = (b - s.at) * .4; if (x < 0 || x > 2.2) continue; const X = CX + PW / 2 + s.dx * x, Y = CY + 200 - s.up * 2 * x + 900 * x * x, k = s.size * mix(.7, 1.25, x), f = Math.cos(s.flap + x * 6); g.save(); g.translate(X, Y); g.rotate(s.turn * x * .4); g.transform(1, 0, .25 * Math.sin(s.flap + x * 5), Math.abs(f) * .85 + .15, 0, 0); g.scale(k, k); if (f > 0) g.drawImage(pageOf(s.day, INKS[6]), -PW / 2, -PH / 2, PW, PH); else { g.fillStyle = "#e6e0d0"; g.fillRect(-PW / 2, -PH / 2, PW, PH); } g.restore(); } }
function crowd(b) {
  if (b < TOM) return; const party = b >= OUT, top = CY - 16, end = b >= NAME[0], says = (k) => b >= SAYS[k][0] && b < SAYS[k][1], blow = (b > 27.6 && b < 33.6) || (b > 57 && b < 71) || (b > 36.4 && b < 39.4) || b > 76.6 ? 1 : 0;
  if (b >= BAND && !(b >= TABLE && b < 49)) for (let i = 4; i >= 0; i--) { const x = CX + 282 + i * 118, come = ramp(b, BAND + i * .4, BAND + .6 + i * .4); if (come <= 0) continue; const sit = end && b >= CHAIRS + i * .5 ? spring((b - CHAIRS - i * .5) * 1.3) : 0; player(g, i, x, top - (1 - out3(come)) * 420, { walk: b * Math.PI / 2, going: come < 1 || blow ? 1 : 0, blow, hop: hopAt(b, i) + (party && !sit ? 14 * Math.abs(Math.sin(b * Math.PI)) : 0), throne: sit, look: b >= 49 && b < 57 ? -1 : 0 }); }
  if (b >= TABLE && b < 49) { const [at, price] = PRICES.filter((p) => b >= p[0]).pop(); pingpong(g, CX + 510, top + 2, price, at === 41 ? 1 : 1 + .5 * Math.exp(-(b - at) * 7)); }
  const drop = b < 14 ? out3((b - TOM) * 1.6) : 1, mood = says(0) ? { mouth: -1, brow: 1 } : says(1) ? { mouth: .1, brow: .6, eyes: .3 } : says(2) ? { mouth: -1, look: 1 } : b > 28 && b < 34 ? { look: 1, mouth: .6 } : b >= 49 && b < 56 ? { look: -1, mouth: 0, brow: .8 } : party ? { mouth: .9, eyes: 1, brow: 1 } : { mouth: 0, look: b > 24 && b < 28 ? 1 : 0 };
  const thr = b >= CHAIR ? spring((b - CHAIR) * 1.4) : 0; tom(g, CX + 122, top - (1 - drop) * 420, { hop: hopAt(b) + (party ? 18 * Math.abs(Math.sin(b * Math.PI)) : 0), kick: b * 1.7, throne: thr, mood, wave: b > TOM + .6 && b < 15 ? .7 + .3 * Math.sin(b * 9) : party && b < 72 ? .8 + .2 * Math.sin(b * 9) : 0 });
}
// ---------------------------------------------------------------- the app
function wrap(words, wide) { const lines = [""]; for (const w of words.split(" ")) { const s = lines[lines.length - 1], n = s ? `${s} ${w}` : w; if (g.measureText(n).width > wide && s) lines.push(w); else lines[lines.length - 1] = n; } return lines; }
const money = (n) => `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n / 100) * 100).toLocaleString("en-US")}`;
function difference(b, from, chip, x, y, size) { if (b < from) return; const s = spring((b - from) * 1.5) * size; g.save(); g.font = "900 expanded 92px Arc"; g.letterSpacing = "0px"; const wide = g.measureText(chip).width + 90; g.translate(x + wide * size / 2, y + 74); g.scale(s, s); g.rotate(-.025); g.fillStyle = INKY; g.beginPath(); g.roundRect(-wide / 2, -74, wide, 148, 74); g.fill(); g.fillStyle = chip[0] === "+" ? "#7dffb2" : "#ffd84a"; g.textAlign = "center"; stage.says(chip, () => g.fillText(chip, 0, 33)); g.restore(); }
function app(b, k) {
  const [at, done, words, ground, chip, from, out] = ASKS[k], dark = k === 6, ink = dark ? "#fff" : INKY, x = 104; g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillStyle = ink; g.font = "700 46px Arc"; stage.says(LASTS, () => g.fillText(LASTS, x, 150));
  g.font = "800 86px Arc"; g.letterSpacing = "-2px"; const lines = wrap(words, 660), high = lines.length * 92 + 76, y = 216, n = Math.ceil(words.length * ramp(b, at + .15, done)), pop = 1 + .04 * Math.exp(-(b - at) * 5);
  g.save(); g.translate(x + 380, y + high / 2); g.scale(pop, pop); g.translate(-x - 380, -y - high / 2); g.fillStyle = "rgba(20,15,40,.16)"; g.beginPath(); g.roundRect(x, y + 12, 800, high, 40); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(x, y, 800, high, 40); g.fill(); g.fillStyle = INKY;
  stage.says(words, () => { let left = n; lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); g.fillText(s, x + 48, y + 100 + i * 92); if (left > 0 && left <= l.length + 1 && b < done + 1.5) { g.fillStyle = "#2b3fe6"; g.fillRect(x + 56 + g.measureText(s).width, y + 34 + i * 92, 7, 80); g.fillStyle = INKY; } left -= l.length + 1; }); }); g.restore(); g.letterSpacing = "0px";
  if (chip && b >= from) difference(b, from, chip, x, y + high + 40, 1);
  if (k === 0 && b >= from) { const s = out3((b - from) * 1.6); g.save(); g.globalAlpha = s; g.font = "900 expanded 118px Arc"; g.fillStyle = INKY; const w = "March 14."; stage.says(w, () => g.fillText(w, x - 6, y + high + 150 + (1 - s) * 50)); g.restore(); }
  if (k === 6 && b >= RUN + .9) { const c = Math.floor(b), day = RUNS.filter((r) => r[0] <= c + .3).pop()[1], y0 = new Date(TODAY + day * 864e5).getUTCFullYear(), w = y0 < 2028 ? `${MONTHS[new Date(TODAY + day * 864e5).getUTCMonth()]}.` : `${y0}.`, s = 1 + .08 * Math.exp(-(b - c) * 6); g.save(); g.translate(x - 6, y + high + 170); g.scale(s, s); g.font = "900 expanded 128px Arc"; g.fillStyle = "#fff"; g.fillText(w, 0, 0); g.restore(); }
  const was = k ? ASKS[k - 1][6] : 85000, spend = b >= RUN && k === 6 ? mix(98000, -260000, ease(ramp(b, RUN, OUT - 1))) : mix(was, out, ease(ramp(b, from - 1, from))), have = k === 6 && b > RUN ? HAVE * 1.13 ** Math.max(0, (b - RUN) * 3) : HAVE;
  g.fillStyle = ink; g.globalAlpha = .7; g.font = "600 38px Arc"; g.fillText(BANK, x, 890); g.fillText(spend < 0 ? "Coming in each month" : OUTGO, x, 962); g.globalAlpha = 1; g.font = "800 44px Arc"; g.textAlign = "right"; g.fillText(money(have), x + 800, 890); g.fillText(money(Math.abs(spend)), x + 800, 962); g.globalAlpha = .25; g.fillRect(x, 910, 800, 3); g.globalAlpha = 1; g.textAlign = "left";
}
function bubble(b, from, until, words, x, y) { if (b < from || b >= until) return; const s = spring((b - from) * 1.7); g.save(); g.font = "800 58px Arc"; const w = g.measureText(words).width + 84; g.translate(x, y); g.scale(s, s); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(-46, -148, w, 112, 44); g.fill(); g.beginPath(); g.moveTo(4, -44); g.lineTo(-8, 2); g.lineTo(58, -40); g.fill(); g.fillStyle = INKY; g.textAlign = "left"; stage.says(words, () => g.fillText(words, -4, -72)); g.restore(); }
// Where the camera is: [from, x, y, zoom at the start, zoom at the end]. Cuts, and a slow way in between them.
const VIEWS = [[0, 960, 540, 1, 1.02], [10, 960, 540, 1.02, 1], [15.4, 1300, 322, 1.45, 1.5], [18, 960, 540, 1, 1.03], [21, 1330, 308, 1.45, 1.5], [24, 960, 540, 1, 1.01], [31.2, 1370, 385, 1.3, 1.38], [34, 960, 540, 1.02, 1], [41, 960, 540, 1, 1.03], [46, 1350, 316, 1.4, 1.46], [49, 960, 540, 1, 1.09], [RUN, 960, 540, 1.09, .9], [OUT, 1410, 525, 1, 1.05]];
stage.draw((t) => {
  const b = t / BEAT, k = scene(b), end = b >= NAME[0]; let v = VIEWS[0], next = END; VIEWS.forEach((w, i) => { if (b >= w[0]) { v = w; next = VIEWS[i + 1]?.[0] ?? NAME[0]; } });
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const ground = end ? "#4fd39c" : ASKS[k][3]; g.fillStyle = ground; g.fillRect(0, 0, W, H); const S = canvas.width / W, shake = jolt(b);
  if (!end) {
    const q = ramp(b, v[0], next), z = mix(v[3], v[4], v[0] === RUN ? ease(q) : q); g.setTransform(S * z, 0, 0, S * z, S * (W / 2 - v[1] * z), S * (H / 2 - v[2] * z + shake * 12));
    const close = v[3] >= 1.3; if (!close && b < OUT) app(b, k); if (k === 6) loose(b); turning(b, INKS[k]); crowd(b); if (close && k < 6) difference(b, v[0], ASKS[k][4], CX - 250, CY + 210, .62); 
    bubble(b, ...SAYS[0], CX + 190, CY - 190); bubble(b, ...SAYS[1], CX + 235, CY - 205); bubble(b, ...SAYS[2], CX + 190, CY - 200);
  } else {
    const z = 1.28; g.setTransform(S * z, 0, 0, S * z, S * (W / 2 - (CX + PW / 2) * z), S * (985 - CY * z + shake * 12)); calendar(b, INKS[6]); crowd(b); bubble(b, LAST[0], CHAIRS - .1, LAST[1], CX + 190, CY - 235);
    g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = INKY; g.textAlign = "left"; g.font = "900 expanded 236px Arc"; g.letterSpacing = "-9px"; const wide = g.measureText(NAME[1]).width; let x = W / 2 - wide / 2; stage.says(NAME[1], () => [...NAME[1]].forEach((c, i) => { const s = spring((b - NAME[0] - i * .06) * 1.8); g.fillText(c, x, 262 + (1 - s) * 130 - (b > NAME[0] + 2 ? 0 : 0)); x += g.measureText(c).width; })); g.letterSpacing = "0px";
    g.globalAlpha = out3((b - TAG[0]) * 2); g.font = "700 66px Arc"; g.textAlign = "center"; if (b > TAG[0]) stage.says(TAG[1], () => g.fillText(TAG[1], W / 2, 372)); g.globalAlpha = 1;
  }
});
Promise.all(["900 expanded 90px Arc", "500 40px Arc", "90px Pencil"].map((f) => document.fonts.load(f)));
