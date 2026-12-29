// ---------------------------------------------------------------- the print: everything on one long strip, 1024 pixels wide
import { INK } from "./words.js";
export const HALF = .058, PXM = 1024 / (HALF * 2), LH = .0112; const X = 1024, M = 48, IN = X - 2 * M, px = (m) => m * PXM;
const font = (g, z, w = 600) => { g.font = `${w} ${z}px Plex`; g.letterSpacing = -.03 * z + "px"; return z; }, wide = (g, t, z, w) => { font(g, z, w); return g.measureText(t).width; }, fit = (g, t, z, room, w) => { const q = wide(g, t, z, w); return font(g, q > room ? z * room / q : z, w); };
const wrap = (g, t, z, room, w) => { const rows = [""]; for (const q of t.split(" ")) { const n = rows.at(-1) ? rows.at(-1) + " " + q : q; if (wide(g, n, z, w) > room && rows.at(-1)) rows.push(q); else rows[rows.length - 1] = n; } return rows; };
// two lines of about the same length look better than a long one and a word
const even = (g, t, z, room, w) => { const n = wrap(g, t, z, room, w).length; let r = room; while (r > room * .4 && wrap(g, t, z, r - 20, w).length === n) r -= 20; return wrap(g, t, z, r, w); };
const Z = 67, line = px(LH);
export async function strip(plan, W, logo) {
  const c = document.createElement("canvas"); c.width = X; const g = c.getContext("2d"); let y = px(.010), pen = null; const rows = [], jobs = [];
  const put = (t, z, w, align, dy) => jobs.push(() => { font(g, z, w); g.textAlign = align; g.fillText(t, align === "left" ? M : align === "right" ? X - M : X / 2, dy); });
  for (const p of plan) {
    const steps = [], step = (h) => { y += h; steps.push(y / PXM); };
    if (p.is === "line" || p.is === "then") {
      const pw = p.price ? wide(g, p.price, Z, 700) + 40 : 0, R = wrap(g, p.text, Z, IN, 600), last = R.at(-1), own = p.price && wide(g, last, Z, 600) + pw > IN; step(line * .22);  steps.pop();
      R.forEach((t, i) => { step(line); put(t, fit(g, t, Z, IN, 600), 600, "left", y - line * .24); if (i === R.length - 1 && p.price && !own) put(p.price, Z, 700, "right", y - line * .24); }); if (own) { step(line * .98); put(p.price, Z, 700, "right", y - line * .24); }
    } else if (p.is === "small") { step(line * .9); put(p.text.split("").join(" "), fit(g, p.text.split("").join(" "), 46, IN, 600), 600, "center", y - line * .25); }
    else if (p.is === "title") { const z0 = 124, one = wide(g, p.text, z0, 700); const R = one > IN * 1.45 ? wrap(g, p.text, 104, IN, 700) : [p.text]; for (const t of R) { const z = fit(g, t, z0, IN, 700); step(z * 1.12); put(t, z, 700, "center", y - z * .22); } }
    else if (p.is === "note") { step(line * .85); put(p.text, fit(g, p.text, 56, IN, 600), 600, "center", y - line * .22); }
    else if (p.is === "rule") { step(line * .62); const q = y - line * .26; jobs.push(() => { g.save(); g.setLineDash([20, 15]); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(M, q); g.lineTo(X - M, q); g.stroke(); g.restore(); }); }
    else if (p.is === "gap") step(px(p.h));
    else if (p.is === "total") { step(line * 1.2); put(p.text, fit(g, p.text, 88, IN, 700), 700, "left", y - line * .26); const z = fit(g, p.price, 230, IN, 700); y += 38; step(z * .92); put(p.price, z, 700, "right", y - z * .16); }
    else if (p.is === "zero") { const z = fit(g, p.text, 230, IN, 700); y += 18; step(z * .92); put(p.text, z, 700, "right", y - z * .16); }
    else if (p.is === "name") { if (logo) { const k = Math.min(IN * .8 / logo.width, 220 / logo.height), w = logo.width * k, h = logo.height * k; step(h + 50); const q = y - h - 16; jobs.push(() => g.drawImage(logo, X / 2 - w / 2, q, w, h)); } else { const z = fit(g, p.text, 236, IN * .96, 700); y += 24; step(z * 1.08); put(p.text, z, 700, "center", y - z * .27); } }
    else if (p.is === "slogan" || p.is === "ask" || p.is === "last") { const z = p.is === "slogan" ? 66 : p.is === "ask" ? 76 : 92, w = p.is === "slogan" ? 600 : 700; y += line * .12; for (const t of wide(g, p.text, z, w) < IN * 1.22 ? [p.text] : even(g, p.text, z, IN, w)) { step(z * 1.28); put(t, fit(g, t, z, IN, w), w, "center", y - z * .36); } }
    else if (p.is === "yes") { const z = 118, h = 150; step(h); const w = wide(g, p.text, z, 700) + 130, x = X / 2 - w / 2, q = y; jobs.push(() => { g.lineWidth = 9; g.strokeStyle = INK; g.strokeRect(x, q - 122, 92, 92); font(g, z, 700); g.textAlign = "left"; g.fillText(p.text, x + 130, q - 34); }); pen = [x - 40, q - 200, x + 180, q + 0].map((v) => v / PXM); }
    rows.push({ ...p, steps });
  }
  c.height = Math.ceil(Math.min(8192, y + px(.03))); g.fillStyle = "#fff"; g.fillRect(0, 0, X, c.height); g.fillStyle = INK; g.textBaseline = "alphabetic"; jobs.forEach((j) => j());
  return { canvas: c, rows, pen };
}
// the lines that never end, as a piece that repeats
export function tile({ says, price }) {
  const c = document.createElement("canvas"); c.width = X; const g = c.getContext("2d"), n = says.length, h = 128; c.height = h * n; g.fillStyle = "#fff"; g.fillRect(0, 0, X, c.height); g.fillStyle = INK; const pw = wide(g, price, 86, 700);
  says.forEach((t, i) => { font(g, 86, 700); g.textAlign = "right"; g.fillText(price, X - M, h * i + 92); fit(g, t, 86, IN - pw - 36, 600); g.textAlign = "left"; g.fillText(t, M, h * i + 92); }); return c;
}
// the name on the machine, white on nothing
export function badge(name, logo) { const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d"); if (logo) { const k = Math.min(960 / logo.width, 220 / logo.height); g.drawImage(logo, 512 - logo.width * k / 2, 128 - logo.height * k / 2, logo.width * k, logo.height * k); return c; } g.fillStyle = "#fff"; g.textAlign = "center"; const z = fit(g, name, 190, 960, 700); g.fillText(name, 512, 128 + z * .3); return c; }
// a pen ticks the box
const pc = document.createElement("canvas"); pc.width = pc.height = 256; const pg = pc.getContext("2d");
export function tick(p) { pg.clearRect(0, 0, 256, 256); if (p <= 0) return pc; pg.strokeStyle = "#fff"; pg.lineCap = pg.lineJoin = "round"; pg.lineWidth = 17; const P = [[62, 138], [80, 156], [100, 190], [122, 150], [156, 96], [214, 34]], n = p * (P.length - 1), i = Math.min(P.length - 2, Math.floor(n)); pg.beginPath(); pg.moveTo(...P[0]); for (let k = 1; k <= i; k++) pg.lineTo(...P[k]); const f = n - i; pg.lineTo(P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f); pg.stroke(); return pc; }
