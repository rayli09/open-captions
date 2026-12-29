// ---------------------------------------------------------------- a printer from 1870: shapes filled with one of five inks, an ink line round each, and engraved shade on the side away from the light
import { INK, PAPER, RED, OCHRE, TEAL, NIGHT } from "./words.js";
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const SKIN = "#f0c79a", WHITE = "#f7ecd2", GREY = "#9c8f78", HAIR = "#5e3320", FELT = "#7d6f8c"; export const inks = { HAIR, FELT, INK, PAPER, RED, OCHRE, TEAL, NIGHT, SKIN, WHITE, GREY };
let G, W0 = 3.4; export const use = (g) => (G = g);
const spline = (p, closed) => { const m = p.length, at = (i) => (closed ? p[(i + m) % m] : p[clamp(i, 0, m - 1)]), o = []; for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < 7; j++) { const t = j / 7, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; if (b[2]) { o.push([mix(b[0], c[0], t), mix(b[1], c[1], t)]); continue; } o.push([0, 1].map((k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t))); } if (!closed) o.push(p[m - 1]); return o; };
const trace = (q) => { const p = new Path2D(); q.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
// one shape. `shade` is how wide the engraved edge is, `line` how strong the ink line
export function shape(pts, fill, { shade = 9, line = W0, raw = false, dark = .8 } = {}) {
  const q = raw ? pts : spline(pts, true), p = trace(q); G.fillStyle = fill; G.fill(p);
  if (shade) { G.save(); G.clip(p); const m = G.getTransform(), r = new Path2D(); r.rect(-3000, -3000, 6000, 6000); q.forEach(([x, y], i) => (i ? r.lineTo(x - shade, y - shade * .7) : r.moveTo(x - shade, y - shade * .7))); r.closePath(); G.clip(r, "evenodd"); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    G.strokeStyle = INK; G.globalAlpha *= dark; G.lineWidth = 1.5; G.beginPath(); const h = y1 - y0; for (let x = x0 - h; x < x1 + h; x += 5) { G.moveTo(x, y1); G.lineTo(x + h * .8, y0); } G.stroke(); G.restore(); }
  if (line) { G.strokeStyle = INK; G.lineWidth = line; G.lineJoin = "round"; G.stroke(p); }
}
export const limb = (pts, radii, fill, o) => { const c = spline(pts, false), n = c.length, a = [], b = []; c.forEach(([x, y], i) => { const [x0, y0] = c[Math.max(0, i - 1)], [x1, y1] = c[Math.min(n - 1, i + 1)], l = Math.hypot(x1 - x0, y1 - y0) || 1, k = (i / (n - 1)) * (radii.length - 1), j = Math.min(radii.length - 2, Math.floor(k)), r = mix(radii[j], radii[j + 1], k - j); a.push([x - (y1 - y0) / l * r, y + (x1 - x0) / l * r]); b.unshift([x + (y1 - y0) / l * r, y - (x1 - x0) / l * r]); }); shape([...a, ...b], fill, { raw: true, ...o }); };
export const line = (pts, w = W0, c = INK) => { G.strokeStyle = c; G.lineWidth = w; G.lineCap = "round"; G.lineJoin = "round"; G.beginPath(); spline(pts, false).forEach(([x, y], i) => (i ? G.lineTo(x, y) : G.moveTo(x, y))); G.stroke(); };
export const oval = (x, y, rx, ry, fill, o = {}) => { const p = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; p.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]); } shape(p, fill, { raw: true, shade: Math.min(9, rx * .4), ...o }); };
export const box = (x, y, w, h, fill, o) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, { raw: true, ...o });
export const at = (x, y, rot, s, f) => { G.save(); G.translate(x, y); G.rotate(rot); if (Array.isArray(s)) G.scale(...s); else G.scale(s, s); f(); G.restore(); };
// two bones from a to b
export const bend = (a, b, l1, l2, side) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 1), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side, ux = dx / Math.hypot(dx, dy), uy = dy / Math.hypot(dx, dy); return [[...a], [a[0] + ux * k - uy * h, a[1] + uy * k + ux * h], [a[0] + ux * d, a[1] + uy * d]]; };
// the paper wears: small spots where no ink took, and specks
export function wear(g, x, y, s, seed) { g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); for (let i = 0; i < 420; i++) { const r = rnd(i + seed) ** 5 * 2.4 + .4; g.globalAlpha = .12 + .3 * rnd(i * 3 + seed); g.fillStyle = i % 3 ? PAPER : INK; g.beginPath(); g.arc(x + rnd(i * 7 + seed) * s, y + rnd(i * 11 + seed) * s, r * s / 512, 0, TAU); g.fill(); } g.restore(); }
