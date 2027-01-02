// small helpers, and letters made of rubber
export const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
export const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - clamp(k)) ** 3, back = (k) => { k = clamp(k) - 1; return 1 + 2.2 * k * k * k + 1.2 * k * k; };
export const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
let FONT; export const loadLetters = async (url) => { FONT = await (await fetch(url)).json(); };
const glyph = (c) => FONT[c] || FONT[c.normalize("NFD")[0]] || FONT["?"];
export const advance = (c) => (c === " " ? 300 : glyph(c)[0]);
// A row of letters that fills the room between two lines. top(x) and low(x) are the two lines, grow[i] says how much wider letter i is now. Returns the middle of each letter.
export function rubber(text, x0, x1, top, low, grow = []) {
  const P = new Path2D(), w = [...text].map((c, i) => advance(c) * (1 + (grow[i] || 0))), all = w.reduce((a, b) => a + b, 0) || 1, k = (x1 - x0) / all, mid = []; let x = x0;
  [...text].forEach((c, i) => {
    const adv = advance(c), s = w[i] * k / adv; mid.push(x + w[i] * k / 2);
    if (c !== " ") for (const q of glyph(c)[1]) { for (let j = 0; j < q.length; j += 2) { const X = x + q[j] * s, v = q[j + 1] / 1000, a = top(X), b = low(X), Y = b + (a - b) * v; j ? P.lineTo(X, Y) : P.moveTo(X, Y); } P.closePath(); }
    x += w[i] * k;
  });
  return { path: P, mid };
}
