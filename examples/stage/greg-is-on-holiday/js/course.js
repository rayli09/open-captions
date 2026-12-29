// ---------------------------------------------------------------- a road that turns and falls, and things that stand beside it. Everything is measured along the road: how far (s), how far to the right (x), how high (y)
import * as T from "./three.js"; import { Kit, vinyl, clamp, mix, rnd } from "./kit.js";
export const PAINT = vinyl({ side: T.DoubleSide, roughness: .72, clearcoat: .12, envMapIntensity: .35 });
export class Road {
  constructor(len, turn = () => 0, slope = () => 0, H = 0) { this.len = len; this.P = []; let x = 0, y = 0, z = 0, h = H; const d = .25; for (let s = -12; s <= len + 60; s += d) { this.P.push([x, y, z, h, slope(s)]); h += turn(s) * d; x -= Math.sin(h) * d; z -= Math.cos(h) * d; y += slope(s) * d; } const [X, Y, Z] = this.P[48]; for (const p of this.P) { p[0] -= X; p[1] -= Y; p[2] -= Z; } }
  at(s, x = 0, y = 0) { const f = clamp((s + 12) / .25, 0, this.P.length - 1.001), i = Math.floor(f), u = f - i, a = this.P[i], b = this.P[i + 1], h = mix(a[3], b[3], u); return { x: mix(a[0], b[0], u) + Math.cos(h) * x, y: mix(a[1], b[1], u) + y, z: mix(a[2], b[2], u) - Math.sin(h) * x, h, p: mix(a[4], b[4], u) }; }
  v(s, x, y) { const q = this.at(s, x, y); return new T.Vector3(q.x, q.y, q.z); }
}
// a long strip along the road, from one edge [x, y] to the other; `on` and `off` make it a dashed one
export function strip(k, r, [x0, y0], [x1, y1], c, { from = -8, to = r.len + 40, on = 0, off = 0, step = 1, glow = 0 } = {}) {
  const p = [], n = [], quad = (a, b) => { const A = r.v(a, x0, y0), B = r.v(a, x1, y1), C = r.v(b, x1, y1), D = r.v(b, x0, y0), N = B.clone().sub(A).cross(D.clone().sub(A)).normalize(); for (const q of [A, B, C, A, C, D]) { p.push(q.x, q.y, q.z); n.push(N.x, N.y, N.z); } };
  if (on) for (let s = from; s < to; s += on + off) quad(s, s + on); else for (let s = from; s < to; s += step) quad(s, Math.min(to, s + step)); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); k.add(g, c, 0, 0, 0, { glow });
}
const BOX = new T.BoxGeometry(1, 1, 1);
export const bx = (k, w, h, d, c, x, y, z, o = {}) => k.add(BOX, c, x, y + h / 2, z, { ...o, sx: w, sy: h, sz: d });
export const by = (k, r, s, x, draw, { y = 0, turn = 0, size = 1 } = {}) => { const q = r.at(s, x, y); k.at(q.x, q.y, q.z, q.h + turn, draw, size); };     // draw something beside the road, its front to the rider
// people who stand or sit there: one mould, many colours. `up`: arms in the air
const SKIN = ["#f0b48c", "#8d5638", "#c98a5e", "#f3c9a8", "#6f4630", "#e9b996"], HAIR = ["#3b2418", "#17100f", "#c4642a", "#e2b55a", "#d9d4ca", "#5c3a28"], TOP = ["#e8604c", "#67b99a", "#f0a63a", "#7fb2e5", "#ff9fb2", "#8f7bd6", "#f3efe6", "#3f8f8c"];
export function folk(k, i, { up = 0, sit = 0, wig = 0, top, glad = 1 } = {}) {
  const a = (n) => Math.floor(rnd(i * 7 + n) * 97), sk = SKIN[a(1) % 6], ha = wig ? "#f4efe2" : HAIR[a(2) % 6], tp = top || TOP[a(3) % 8], y = sit ? -.32 : 0, B = (r, c, x, h, z, o) => k.ball(r, c, x, h + y, z, { n: 2, ...o });
  if (!sit) for (const s of [-1, 1]) { bx(k, .15, .5, .17, "#3a3d5c", s * .11, .02, 0); bx(k, .17, .1, .27, "#231a2b", s * .11, 0, .04); }
  k.add(new T.CapsuleGeometry(.2, .34, 4, 10), tp, 0, .82 + y, 0, { sz: .8 }); B(.25, sk, 0, 1.42, 0); B(.27, ha, 0, 1.49, -.05, { sy: .92 }); if (rnd(i + 40) > .5 || wig) for (const s of [-1, 1]) for (let j = 0; j < 3; j++) B(.1, ha, s * .25, 1.42 - j * .13, -.03); B(.03, sk, 0, 1.38, .25);
  for (const s of [-1, 1]) { B(.034, "#231a2b", s * .09, 1.44, .222, { sy: 1.4, sz: .5 }); const p = new T.Vector3(s * .22, .98 + y, 0), q = up ? new T.Vector3(s * (.36 + .06 * rnd(i + s)), 1.55 + y, .06) : new T.Vector3(s * .27, .62 + y, .2), d = q.clone().sub(p), l = d.length(); k.add(new T.CapsuleGeometry(.07, l, 3, 8), tp, (p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2, { rz: -Math.atan2(d.x, d.y) , rx: up ? .1 : .5 }); k.ball(.085, sk, q.x, q.y, q.z, { n: 2 }); }
  if (glad) k.add(new T.TorusGeometry(.07, .015, 5, 10, Math.PI), "#6e1f2a", 0, 1.35 + y, .235, { rz: Math.PI }); else bx(k, .1, .02, .02, "#6e1f2a", 0, 1.29 + y, .235);
}
// words on a board, painted once
export function board(text, w, h, { bg = "#fff4df", fg = "#231a2b", line = 0, size = 1, lines } = {}) { const c = document.createElement("canvas"), g = c.getContext("2d"), S = 512 / Math.max(w, h); c.width = Math.round(w * S); c.height = Math.round(h * S); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); if (line) { g.strokeStyle = fg; g.lineWidth = line * c.height; g.strokeRect(line * c.height, line * c.height, c.width - 2 * line * c.height, c.height - 2 * line * c.height); } const L = lines || [text]; let z = c.height * .62 * size / L.length * (L.length > 1 ? 1.2 : 1); g.font = `${z}px Film`; const m = Math.max(...L.map((l) => g.measureText(l).width)); if (m > c.width * .84) z *= c.width * .84 / m; g.font = `${z}px Film`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = fg; L.forEach((l, i) => g.fillText(l, c.width / 2, c.height / 2 + (i - (L.length - 1) / 2) * z * 1.05 + z * .05));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m2 = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: .8 })); m2.receiveShadow = true; return m2; }
export const set = (o, r, s, x = 0, y = 0, turn = 0) => { const q = r.at(s, x, y); o.position.set(q.x, q.y, q.z); o.rotation.set(0, q.h + turn, 0, "YXZ"); return o; };
