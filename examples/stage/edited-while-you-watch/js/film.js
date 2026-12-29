const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x, stiff = 15, damp = 7.5) => x <= 0 ? 0 : 1 - Math.exp(-damp * x) * Math.cos(stiff * x);
const top2d = document.querySelector("#top"); top2d.width = W; top2d.height = H;
const ink = top2d.getContext("2d");
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
// ---- Somebody edits the captions while he speaks: a mouse pointer types, stretches, drags and fills in. In the end the list of everything it did opens: History.
const V = "#5b4bff", CUT = 9.22, WHITE = "#fff";
const at = (t, keys) => { // [time, x, y]: the pointer rests, then goes there in a soft arc
  let i = keys.findIndex((k) => k[0] > t); if (i < 0) return keys.at(-1).slice(1); if (i === 0) return keys[0].slice(1); const a = keys[i - 1], b = keys[i], d = Math.min(b[0] - a[0], Math.max(.22, Math.hypot(b[1] - a[1], b[2] - a[2]) / 3200 + .12)), k = ease((t - (b[0] - d)) / d); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k) - Math.sin(Math.PI * k) * 26]; };
const move = [[0, 420, 420], [1.2, 500, 514], [1.4, 506, 516], [2.12, 1846, 1046], [2.9, 1846, 1046], [3.5, 1400, 740], [3.86, 1010, 860], [4.1, 420, 330], [5.9, 560, 700], [6.1, 470, 742], [6.86, 1040, 792], [7.26, 1430, 420], [7.9, 1792, 716], [8.2, 1610, 560], [8.86, 1012, 150], [9.7, 700, 330], [11.4, 1690, 170], [11.62, 1700, 150], [12.5, 1090, 940], [14.4, 1090, 960]];
const clicks = [1.42, 2.12, 3.6, 4.1, 6.12, 6.86, 7.28, 7.9, 8.22, 8.86, 11.58, 13.6];
const font = (size, weight = 700) => `${weight} ${size}px Inter`;
const typedBy = (words, t) => words.map(([w, a, b]) => { const n = t < a - .01 ? 0 : Math.min(w.length, Math.ceil((t - a + .03) / Math.max(.025, Math.min(.05, (b - a) / w.length * .8)))); return w.slice(0, n); });
function handles(x, y, w, h, alpha = 1, corners = true) {
  ink.save(); ink.globalAlpha = alpha; ink.strokeStyle = V; ink.lineWidth = 4; ink.strokeRect(x, y, w, h);
  if (corners) for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { ink.fillStyle = WHITE; ink.fillRect(a - 10, b - 10, 20, 20); ink.strokeRect(a - 10, b - 10, 20, 20); }
  ink.restore();
}
function size(x, y, text) { ink.save(); ink.font = font(26, 600); const w = ink.measureText(text).width + 24; ink.fillStyle = V; ink.beginPath(); ink.roundRect(x - w / 2, y, w, 40, 8); ink.fill(); ink.fillStyle = WHITE; ink.textAlign = "center"; ink.fillText(text, x, y + 29); ink.restore(); }
function words(text, x, y, px, { weight = 700, colour = WHITE, align = "left", shade = true } = {}) { ink.save(); ink.font = font(px, weight); ink.letterSpacing = `${-px * .035}px`; ink.textAlign = align; if (shade) { ink.shadowColor = "rgb(40 5 0 / .45)"; ink.shadowBlur = 22; ink.shadowOffsetY = 4; } ink.fillStyle = colour; ink.fillText(text, x, y); const w = ink.measureText(text).width; ink.restore(); return w; }
const caret = (x, y, h, t) => { if (Math.floor(t * 3.2) % 2 === 0) { ink.fillStyle = V; ink.fillRect(x + 6, y - h * .78, 6, h); } };
function lines(rows, x, y, px, t, select = 0) { // rows of [word, from, to]; the last typed letter has the caret
  let cx = x, cy = y, any = 0; rows.forEach((row, i) => { const got = typedBy(row, t), text = got.filter(Boolean).join(" "); const yy = y + i * px * 1.12; if (!text) return; any = 1; ink.font = font(px); ink.letterSpacing = `${-px * .035}px`; const w = ink.measureText(text).width;
    if (select) { ink.fillStyle = "rgb(91 75 255 / .75)"; ink.fillRect(x - 6, yy - px * .86, w + 12, px * 1.12); } stage.says(row.map((r) => r[0]).join(" "), () => words(text, x, yy, px)); cx = x + w; cy = yy; }); ink.letterSpacing = "0px"; if (any && !select) caret(cx, cy, px, t); return [cx, cy]; }
// What is put in the place of a name and a product.
function chip(x, y, k, grab) { ink.save(); ink.translate(x, y); ink.scale(k, k); ink.font = font(64); ink.letterSpacing = "-2px"; const text = "your company name", w = ink.measureText(text).width + 64; if (grab) { ink.shadowColor = "rgb(20 0 40 / .5)"; ink.shadowBlur = 40; ink.shadowOffsetY = 22; } ink.fillStyle = "#e5e1ff"; ink.beginPath(); ink.roundRect(-w / 2, -58, w, 116, 18); ink.fill(); ink.shadowColor = "transparent"; ink.strokeStyle = V; ink.lineWidth = 5; ink.setLineDash([18, 12]); ink.stroke(); ink.setLineDash([]); ink.fillStyle = V; ink.textAlign = "center"; ink.fillText(text, 0, 22); ink.restore(); return w; }
function box(x, y, w, h, grab, label = 1) { ink.save(); if (grab) { ink.shadowColor = "rgb(20 0 40 / .5)"; ink.shadowBlur = 40; ink.shadowOffsetY = 22; } ink.fillStyle = "#e5e1ff"; ink.fillRect(x, y, w, h); ink.shadowColor = "transparent"; ink.strokeStyle = "rgb(91 75 255 / .45)"; ink.lineWidth = 4; ink.beginPath(); ink.moveTo(x, y); ink.lineTo(x + w, y + h); ink.moveTo(x + w, y); ink.lineTo(x, y + h); ink.stroke(); ink.strokeStyle = V; ink.setLineDash([18, 12]); ink.lineWidth = 5; ink.strokeRect(x, y, w, h); ink.setLineDash([]);
  if (label && w > 120) { ink.font = font(Math.min(64, w * .17)); ink.letterSpacing = "-2px"; ink.textAlign = "center"; const tw = ink.measureText("your product").width; ink.fillStyle = "#e5e1ff"; ink.fillRect(x + w / 2 - tw / 2 - 12, y + h / 2 - 40, tw + 24, 80); ink.fillStyle = V; ink.fillText("your product", x + w / 2, y + h / 2 + 20); } ink.restore(); }
// Everything it did, with the time it was done.
const did = [["Type", "“The first truly”", 0], ["Scale", "“all-purpose film.”", 1.3], ["Delete", "3 texts", 3.6], ["Type", "“When viewing…”", 4.1], ["Drag", "your company name", 6.1], ["Draw", "your product", 7.28], ["Place", "in mind", 8.86], ["Type", "“You are about to…”", 10.1], ["Open", "History", 11.58]];
const icons = { Type: "T", Scale: "⤡", Delete: "×", Drag: "✥", Draw: "▢", Place: "◎", Open: "↺" };
function history(t) {
  const k = land((t - 11.56) / .3), x = lerp(1960, 1188, k), y = 66, w = 672, row = 80; ink.save(); ink.shadowColor = "rgb(20 0 20 / .5)"; ink.shadowBlur = 60; ink.shadowOffsetY = 24; ink.fillStyle = "#fff"; ink.beginPath(); ink.roundRect(x, y, w, 948, 26); ink.fill(); ink.restore();
  stage.says("history", () => words("History", x + 40, y + 124, 116, { colour: "#15112b", shade: false }));
  ink.save(); ink.beginPath(); ink.rect(x, y + 164, w, 780); ink.clip(); ink.font = font(34, 600);
  const rows = [...did.map((d, i) => [...d, 11.72 + i * .075]), ["Type", "in the making.", 12.62, 12.62]], shown = rows.filter((r) => t >= r[3]).length, scroll = 112 * ease((t - 12.5) / .25);
  rows.forEach((r, i) => { if (t < r[3]) return; const yy = y + 172 + i * row - scroll, last = i === rows.length - 1, a = land((t - r[3]) / .16); ink.globalAlpha = a; if (last || (i === shown - 1 && !last)) { ink.fillStyle = "#ebe8ff"; ink.beginPath(); ink.roundRect(x + 20, yy, w - 40, last ? 132 : row - 6, 14); ink.fill(); }
    ink.fillStyle = last ? V : "#efedf8"; ink.beginPath(); ink.roundRect(x + 38, yy + 14, 54, 54, 12); ink.fill(); ink.fillStyle = last ? WHITE : "#4b4568"; ink.textAlign = "center"; ink.font = font(32, 700); if (r[0] === "Draw") { ink.lineWidth = 4; ink.strokeStyle = ink.fillStyle; ink.strokeRect(x + 53, yy + 30, 24, 22); } else if (r[0] === "Scale") { ink.lineWidth = 4; ink.strokeStyle = ink.fillStyle; ink.beginPath(); ink.moveTo(x + 53, yy + 53); ink.lineTo(x + 77, yy + 29); ink.moveTo(x + 62, yy + 29); ink.lineTo(x + 77, yy + 29); ink.lineTo(x + 77, yy + 44); ink.stroke(); } else ink.fillText({ Type: "T", Delete: "×", Drag: "+", Place: "•", Open: "H" }[r[0]], x + 65, yy + 53);
    ink.textAlign = "left"; if (last) { stage.says("in the making.", () => { const g = typedBy([["in", 12.62, 13], ["the", 13.3, 13.5], ["making.", 13.62, 14]], t).filter(Boolean).join(" "); const wide = words(g, x + 116, yy + 92, 76, { colour: V, shade: false }); caret(x + 116 + wide, yy + 92, 70, t); }); }
    else { ink.font = font(39, 700); ink.fillStyle = "#15112b"; ink.fillText(r[0], x + 116, yy + 53); ink.font = font(39, 500); ink.fillStyle = "#6d678a"; ink.fillText(r[1], x + 262, yy + 53); } ink.globalAlpha = 1; });
  ink.restore();
}
function pointer(t) {
  const [x, y] = at(t, move), press = clicks.reduce((v, c) => Math.max(v, t > c - .05 ? 1 - Math.abs(clamp((t - c + .05) / .2) * 2 - 1) : 0), 0);
  for (const c of clicks) { const u = (t - c) / .35; if (u > 0 && u < 1) { ink.strokeStyle = `rgb(255 255 255 / ${.8 * (1 - u)})`; ink.lineWidth = 5; ink.beginPath(); ink.arc(x, y, 14 + 46 * land(u), 0, 7); ink.stroke(); } }
  ink.save(); ink.translate(x, y); ink.scale(2.5 - press * .4, 2.5 - press * .4); ink.shadowColor = "rgb(0 0 0 / .45)"; ink.shadowBlur = 14; ink.shadowOffsetY = 7; const p = new Path2D("M0 0 L0 25 L6 19.6 L10.4 29.4 L15 27.4 L10.7 17.8 L18.6 17.8 Z"); ink.lineJoin = "round"; ink.strokeStyle = WHITE; ink.lineWidth = 4; ink.stroke(p); ink.shadowColor = "transparent"; ink.fillStyle = "#111"; ink.fill(p); ink.restore();
}
let ready;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([font(60), font(60, 500), font(60, 600)].map((f) => document.fonts.load(f))); ready = 1; }
  ink.clearRect(0, 0, W, H);
  if (t < 3.72) {
    const sel = t > 3.6 ? 1 : 0;
    lines([[["The", 0, .4], ["first", .4, .68]], [["truly", .68, 1.24]]], 84, 250, 130, t, sel);
    // Said small, then pulled by its corner until it goes across him.
    if (t >= 1.24) { const mx = at(t, move)[0], per = 4.98, px = t < 1.3 ? 74 : Math.max(74, (Math.min(mx, 1846) - 104 - 34) / per), k = clamp((px - 74) / 270), text = typedBy([["all-purpose", 1.24, 1.5]], t)[0], x = lerp(84, 118, k), y = lerp(492, 950, k); ink.font = font(px); ink.letterSpacing = `${-px * .035}px`; const full = ink.measureText("all-purpose").width; ink.letterSpacing = "0px";
      if (sel) { ink.fillStyle = "rgb(91 75 255 / .75)"; ink.fillRect(x, y - px * .8, full, px * 1.06); } stage.says("all-purpose", () => words(text, x, y, px)); if (!sel) { handles(x - 20, y - px * .84, full + 34, px * 1.12); if (t < 2.5 && t > 1.6) size(x + full / 2, y + px * .32, `${Math.round(px)} px`); } }
    if (t >= 2.56) stage.says("film.", () => { if (sel) { ink.fillStyle = "rgb(91 75 255 / .75)"; ink.fillRect(1444, 340, 300, 150); } words(typedBy([["film.", 2.56, 2.9]], t)[0], 1450, 460, 130); });
  }
  if (t >= 4.1 && t < CUT) {
    lines([[["When", 4.1, 4.2], ["viewing", 4.16, 4.44]], [["this", 4.44, 4.72], ["film,", 4.72, 5.1]], [["please", 5.2, 5.3], ["keep", 5.28, 5.58]]], 84, 250, 100, t);
    const [mx, my] = at(t, move);
    if (t >= 5.6) stage.says("your company name", () => { const grab = t > 6.1 && t < 6.86; let x = 440, y = 700; const k = land((t - 5.6) / .25); if (t >= 6.1) { x = mx - 30; y = my - 42; } if (t >= 6.86) { x = 1010; y = 750; } { const w = chip(x, y, .3 + .7 * k, grab); if (t < 7.1) handles(x - w / 2 - 14, y - 72, w + 28, 144); } });
    if (t >= 7.28) stage.says("your product", () => { const u = 1, grab = t > 8.22 && t < 8.86; let x = 1430, y = 420, w = t < 7.92 ? Math.max(0, mx - 1430) : 362, h = t < 7.92 ? Math.max(0, my - 420) : 296; if (t >= 8.22) { const k = ease((t - 8.22) / .64); w = lerp(362, 210, k); h = lerp(296, 172, k); x = mx - w * lerp(.5, .72, k); y = my - h * lerp(.47, .74, k); } if (w > 6) { box(x, y, w, h, grab, 1); handles(x, y, w, h); if (t < 8.2) size(x + w / 2, y + h + 22, `${Math.round(w)} × ${Math.round(h)}`); } });
    if (t >= 8.1) stage.says("in mind.", () => words(typedBy([["in", 8.1, 8.3], ["mind.", 8.5, 8.8]], t).filter(Boolean).join(" "), 1430, 910, 122));
  }
  if (t >= 9.9) lines([[["You", 10.16, 10.4], ["are", 10.4, 10.66]], [["about", 10.66, 10.96], ["to", 10.96, 11.2]], [["witness", 11.24, 11.56]]], 84, 250, 118, t);
  if (t >= 11.56) history(t);
  pointer(t);
});
