// ---- The page of the book, as it stands and as it stands in the morning. Marks are taken out of it one for one. ----
const PAGE = ["\u201cMore soup?\u201d", "asked Ada; she held the spoon.", "\u201cThank you, Ada\u2026", "no more soup!\u201d"];
const MORNING = ["\u201cMore soup?\u201d", "asked Ada; she held the spoon.", "\u201cThank you Ada\u2026", "no, more soup!\u201d"];
// ---- The plates: which mark, its names, its note, the numbered parts ([x, y] on the picture, then the name of the part). ----
const PLATES = [
  { mark: ",", name: "The Comma", latin: "Virgula vulgaris", note: "Settles wherever a reader breathes.", parts: [[1186, 430, 1010, 226, "head, goes first"], [1236, 650, 1300, 900, "tail"], [1588, 400, 1540, 94, "scales, all of them commas"]] },
  { mark: "?", name: "The Question Mark", latin: "Quaestio erecta", note: "Flies upward at the end?", parts: [[700, 380, 1010, 160, "hook"], [600, 780, 640, 1016, "the point, kept apart"]] },
  { mark: ";", name: "The Semicolon", latin: "Semivirgula timida", note: "Shy; seldom seen since school.", parts: [[1330, 300, 1060, 190, "one thought"], [1330, 700, 1120, 910, "another"]] },
  { mark: "!", name: "The Exclamation Mark", latin: "Clamator solitarius", note: "Harmless, except in swarms!", parts: [] },
  { mark: "\u201c", name: "Quotation Marks", latin: "Gemini repetentes", note: "\u201cAlways in pairs. Repeat what others have said.\u201d", parts: [] },
  { mark: "\u2026", name: "The Ellipsis", latin: "Tres tacentes", note: "Nobody knows where they\u2026", parts: [] },
  { mark: ".", name: "The Full Stop", latin: "Punctum", note: "Does not fly.", parts: [] },
];
// ---- Times, in bars of a second and a half. ----
const AT = { stir: 1.5, leave: 3, bare: 7.5, plates: [9, 13.5, 18, 22.5, 25.5, 30, 34.5], whole: 37.5, morning: 43.5, land: 45, last: 48, end: 54 };

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, part = (t, a, b, ease = soft) => ease((t - a) / (b - a)), step = (a, b, x) => soft((x - a) / (b - a)), out = (x) => 1 - (1 - clamp(x)) ** 3;
const dice = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const canvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const tint = (a, b, k) => a.map((v, i) => v + (b[i] - v) * clamp(k)), css = (c, a = 1) => `rgba(${c.map((v) => clamp(v, 0, 255) | 0).join()},${a})`;

// ---- The kinds. A wing is an outline from its root, one long: out along x, forward is up. Its colours are asked for
// ---- with `r`, 0 at the root to 1 at the edge, and `q`, 0 at the front to 1 at the back; `h` is 1 on the hind wing. ----
const ring = (r, at, wide) => 1 - step(0, wide, Math.abs(r - at)), moon = (r, q, n, at, wide, deep) => ring(r + deep * Math.abs(Math.sin(q * n * Math.PI)) ** 1.5, at, wide);
const KINDS = {
  ",": { long: .66, root: [0, .02], hind: .92, fur: [[120, 66, 30], [214, 148, 76]], head: [0, -.16], feelers: [.34, .9],
    fore: [[0, 0], [.18, -.12], [.5, -.33], [.8, -.5], [.98, -.52], [1, -.42], [.9, -.3], [.93, -.17], [.8, -.06], [.84, .06], [.66, .12], [.4, .1], [.12, .07]],
    back: [[0, 0], [.24, -.06], [.5, 0], [.66, .06], [.8, .16], [.74, .26], [.84, .36], [.7, .44], [.68, .56], [.5, .56], [.42, .68], [.28, .6], [.14, .4], [.04, .16]],
    spots: [[.52, .32, .05, 0], [.55, .62, .042, 0], [.34, .3, .036, 0], [.3, .5, .06, 1]],
    colour: (r, q, h) => { let c = tint([112, 56, 22], [226, 134, 48], step(.05, .4, r)); c = tint(c, [246, 178, 84], ring(r, .6, .16) * .7); c = tint(c, [74, 34, 20], step(.74, .86, r + .03 * Math.sin(q * 19))); c = tint(c, [250, 214, 140], moon(r, q, 7, .9, .035, .05)); return tint(c, [52, 24, 16], step(.955, .985, r)); } },
  "?": { long: .74, root: [.02, -.12], hind: .9, fur: [[150, 160, 130], [240, 240, 214]], head: [-.03, -.36], feelers: [.3, 1.25],
    fore: [[0, 0], [.2, -.16], [.5, -.34], [.78, -.42], [.98, -.36], [1, -.27], [.9, -.12], [.84, .06], [.72, .16], [.4, .12], [.12, .08]],
    back: [[0, 0], [.26, -.04], [.52, .02], [.66, .16], [.64, .34], [.52, .5], [.48, .7], [.56, .92], [.5, 1.0], [.38, .92], [.33, .7], [.24, .5], [.1, .3], [.02, .12]],
    spots: [[.56, .42, .06, 1], [.42, .4, .06, 1]],
    colour: (r, q, h) => { let c = tint([236, 236, 206], [150, 202, 158], step(.02, .5, r)); c = tint(c, [198, 226, 176], step(.55, .95, r)); c = tint(c, [110, 150, 116], moon(r, q, 1, .76, .012, 0) * .8); c = tint(c, [240, 226, 170], step(.95, .975, r)); return h ? c : tint(c, [176, 84, 104], step(.09, .02, q)); } },
  ";": { long: .56, root: [0, -.02], hind: .9, fur: [[84, 82, 96], [184, 178, 190]], head: [0, -.3], feelers: [.26, .7],
    fore: [[0, 0], [.2, -.08], [.55, -.2], [.86, -.26], [1, -.2], [.97, -.06], [.88, .1], [.74, .19], [.4, .16], [.1, .1]],
    back: [[0, 0], [.3, -.04], [.6, .02], [.78, .18], [.76, .38], [.6, .52], [.38, .54], [.18, .4], [.04, .18]],
    spots: [[.5, .36, .032, 2], [.62, .4, .032, 2]],
    colour: (r, q, h) => { let c = tint([96, 92, 112], [156, 152, 172], step(.05, .7, r)); if (h) c = tint(c, [186, 126, 136], step(.1, .5, r) * .75); for (const at of [.3, .72]) c = tint(c, [226, 222, 228], moon(r, q, 5, at, .022, .03)); c = tint(c, [66, 62, 80], ring(r, .78, .035) * .8); return tint(c, [210, 204, 210], step(.95, .975, r) * (Math.sin(q * 60) > 0 ? 1 : .2)); } },
  "!": { long: .8, root: [0, -.12], hind: .56, fur: [[40, 30, 30], [226, 74, 44]], head: [0, -.36], feelers: [.2, .55],
    fore: [[0, 0], [.2, -.1], [.55, -.22], [.86, -.36], [1, -.44], [.99, -.38], [.86, -.18], [.66, .0], [.42, .1], [.12, .1]],
    back: [[0, 0], [.35, -.1], [.75, -.06], [1, .1], [.9, .3], [.6, .46], [.3, .42], [.06, .2]],
    spots: [],
    colour: (r, q, h) => { if (h) { let c = tint([120, 22, 18], [232, 66, 34], step(.05, .4, r)); c = tint(c, [34, 20, 22], ring(r, .62, .06)); return tint(c, [30, 18, 22], step(.84, .9, r)); } let c = tint([40, 32, 38], [84, 72, 80], step(.1, .8, r)); const ray = Math.sin(q * 13 + r * 3); c = tint(c, [238, 226, 204], step(.8, .96, ray) * .9); c = tint(c, [214, 62, 34], ring(r, .3, .05)); return tint(c, [230, 214, 190], step(.965, .985, r)); } },
  "\u201d": { long: .62, root: [0, .05], hind: .94, fur: [[150, 112, 52], [250, 234, 194]], heads: [[-.125, -.075], [.115, -.075]], feelers: [.2, .75],
    fore: [[0, 0], [.2, -.16], [.46, -.38], [.74, -.52], [.94, -.5], [1, -.36], [.96, -.16], [.86, .02], [.68, .12], [.4, .12], [.1, .08]],
    back: [[0, 0], [.3, -.06], [.62, 0], [.82, .16], [.86, .38], [.74, .58], [.5, .66], [.26, .54], [.08, .24]],
    spots: [[.66, -.22, .085, 3], [.52, .3, .1, 3]],
    colour: (r, q, h) => { let c = tint([206, 158, 72], [246, 232, 196], step(.05, .55, r)); c = tint(c, [198, 146, 62], moon(r, q, 6, .8, .03, .05)); c = tint(c, [150, 98, 40], ring(r, .38, .025) * .8); c = tint(c, [214, 166, 84], step(.86, .9, r)); return tint(c, [252, 244, 220], step(.955, .975, r)); } },
  ".": { long: .3, root: [0, 0], hind: .86, fur: [[84, 104, 122], [206, 224, 232]], head: [0, -.05], feelers: [.13, .8],
    fore: [[0, 0], [.2, -.2], [.5, -.42], [.8, -.5], [.98, -.4], [1, -.2], [.9, .0], [.7, .12], [.4, .12], [.1, .08]],
    back: [[0, 0], [.3, -.04], [.66, .04], [.84, .24], [.8, .48], [.58, .64], [.32, .58], [.1, .28]],
    spots: [[.5, -.16, .05, 2]],
    colour: (r, q, h) => { let c = tint([196, 214, 224], [98, 136, 164], step(.05, .75, r)); c = tint(c, [224, 236, 240], moon(r, q, 6, .84, .03, .04)); return tint(c, [226, 236, 240], step(.94, .97, r)); } },
};

// ---- A wing, covered from its edge to its root in rows of scales, and every scale is the mark itself. ----
const NW = 1700, SPAN = 1.32, LEFT = .1, TOP = [.7, .22];
const curve = (pts, many = 24) => { const n = pts.length, all = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [-1, 0, 1, 2].map((k) => pts[(i + k + n) % n]); for (let j = 0; j < many; j++) { const s = j / many, f = (x) => .5 * (2 * b[x] + (c[x] - a[x]) * s + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * s * s + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * s ** 3); all.push(i === 0 || i === n - 1 ? [b[0] + (c[0] - b[0]) * s, b[1] + (c[1] - b[1]) * s] : [f(0), f(1)]); } } return all; };
const wing = (sign, h) => {
  const kind = KINDS[sign], line = curve(h ? kind.back : kind.fore), c = canvas(NW, NW), g = c.getContext("2d"), k = NW / SPAN, rnd = dice(sign.charCodeAt(0) * 7 + h);
  g.setTransform(k, 0, 0, k, LEFT * k, TOP[h] * k);
  const path = new Path2D(); line.forEach(([x, y], i) => i ? path.lineTo(x, y) : path.moveTo(x, y)); path.closePath();
  // How far the edge is from the root, in every direction.
  const bins = 720, reach = new Float32Array(bins), bin = (a) => Math.round((a / TAU + .5) * bins) % bins; let from = 9, to = -9;
  line.forEach(([x, y], i) => { const [u, v] = line[(i + 1) % line.length]; for (let s = 0; s < 12; s++) { const X = mix(x, u, s / 12), Y = mix(y, v, s / 12), r = Math.hypot(X, Y); if (r < .12) continue; const a = Math.atan2(Y, X), b = bin(a); if (r > reach[b]) reach[b] = r; from = Math.min(from, a); to = Math.max(to, a); } });
  const edge = (a) => reach[bin(a)] || 0;
  g.fillStyle = css(tint(kind.colour(.985, .5, h), [20, 14, 12], .5)); g.fill(path); g.save(); g.clip(path); const deep = g.createRadialGradient(0, 0, .1, 0, 0, .95); deep.addColorStop(0, css(kind.colour(.3, .5, h).map((v) => v * .3))); deep.addColorStop(.8, css(kind.colour(.3, .5, h).map((v) => v * .3))); deep.addColorStop(1, css(kind.colour(.3, .5, h).map((v) => v * .3), 0)); g.fillStyle = deep; g.fillRect(-1, -1, 3, 3); g.restore(); g.save(); g.clip(path);
  const tall = sign === "." ? .021 : .034; g.font = `700 100px Baskerville`; const m = g.measureText(sign), up = m.actualBoundingBoxAscent, low = m.actualBoundingBoxDescent, ink = up + low, broad = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, size = tall / ink, wide = broad * size, mid = [(m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, (low - up) / 2];
  const spots = kind.spots.filter((s) => (s[1] > 0 && h) || !h).map(([x, y, s, type]) => ({ x, y: h ? y : y - .3, s, type }));
  for (let r = 1.03, row = 0; r > .03; r -= tall * .52, row++) for (let a = from - .02 + (row % 2) * wide * .5 / r; a < to + .02; a += wide * .98 / r) {
    const e = edge(a); if (!e || r > e + .03) continue;
    const x = Math.cos(a) * r, y = Math.sin(a) * r, R = clamp(r / e), q = (a - from) / (to - from);
    let col = kind.colour(R + (rnd() - .5) * .016, q, h);
    for (const s of spots) { const d = Math.hypot(x - s.x, y - s.y) / s.s; if (d > 1.05) continue;
      if (s.type === 0) col = tint(col, [44, 20, 14], step(1.05, .8, d));
      if (s.type === 1) col = d < .3 ? [250, 246, 226] : d < .62 ? [40, 30, 34] : tint([246, 206, 130], col, step(.8, 1.05, d));
      if (s.type === 2) col = d < .55 ? [40, 38, 52] : [224, 222, 232];
      if (s.type === 3) col = Math.hypot(x - s.x - .02, y - s.y + .024) < s.s * .2 ? [255, 252, 240] : d < .5 ? [46, 30, 34] : d < .66 ? [104, 128, 168] : d < .84 ? [34, 22, 22] : [226, 164, 70]; }
    const lit = .74 + rnd() * .42; g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2 + (rnd() - .5) * .22); g.scale(size, size); g.translate(-mid[0], -mid[1]);
    g.fillStyle = css(col.map((v) => v * .22), .8); g.fillText(sign, 1.6, 5); g.fillStyle = css(col.map((v) => v * lit)); g.fillText(sign, 0, 0); g.restore();
  }
  // Veins, a stiff front edge, and down near the body.
  const veins = 9; for (let i = 0; i <= veins; i++) { const a = mix(from, to, .03 + .94 * i / veins), e = edge(a); if (!e) continue; g.beginPath(); g.moveTo(0, 0); const b = mix(from, to, .3 + .4 * i / veins); g.bezierCurveTo(Math.cos(b) * e * .3, Math.sin(b) * e * .3, Math.cos(a) * e * .55, Math.sin(a) * e * .55, Math.cos(a) * e, Math.sin(a) * e); g.strokeStyle = css(tint(kind.colour(.5, .5, h), [18, 10, 8], .8), .55); g.lineWidth = .007; g.stroke(); g.strokeStyle = css(tint(kind.colour(.5, .5, h), [255, 246, 226], .45), .75); g.lineWidth = .0032; g.stroke(); }
  g.restore();
  // The fringe: short hairs, light and dark in turn.
  const outer = line.filter(([x, y]) => Math.hypot(x, y) > .3); outer.forEach(([x, y], i) => { if (!i) return; const [u, v] = outer[i - 1]; if (Math.hypot(x - u, y - v) > .1) return; const front = !h && y < 0 && x < .9 && v - y > 0; if (front) return; for (let j = 0; j < 5; j++) { const s = rnd(), X = mix(u, x, s), Y = mix(v, y, s), a = Math.atan2(Y, X) + (rnd() - .5) * .5, long = .022 * (.6 + rnd() * .7); g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * long, Y + Math.sin(a) * long); g.strokeStyle = css(tint([0, 0, 0], kind.colour((i / 7 | 0) % 2 ? .99 : .9, .5, h), .6 + rnd() * .4), .8); g.lineWidth = .002; g.stroke(); } });
  for (let i = 0; i < 700; i++) { const a = mix(from, to, rnd()), r = .2 * rnd() ** 1.4 * edge(a), l = .05 + .05 * rnd(); g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + l), Math.sin(a) * (r + l)); g.strokeStyle = css(tint(kind.fur[0], kind.fur[1], rnd() * .8), .5 * (1 - r)); g.lineWidth = .0026; g.stroke(); }
  return { c, path };
};

// ---- A body: the printed mark, and the same mark round and furry, with feelers. One em is 900 across. ----
const NB = 1080, EM = 900;
const body = (sign) => {
  const kind = KINDS[sign], rnd = dice(sign.charCodeAt(0)), plain = canvas(NB, NB), p = plain.getContext("2d", { willReadFrequently: true }); p.font = `700 ${EM}px Baskerville`;
  const m = p.measureText(sign), cx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; p.fillStyle = "#fff"; p.fillText(sign, NB / 2 - cx, NB / 2 - cy);
  const bits = p.getImageData(0, 0, NB, NB).data, far = new Float32Array(NB * NB); for (let i = 0; i < far.length; i++) far[i] = bits[i * 4 + 3] > 127 ? 1e4 : 0;
  for (let y = 1; y < NB; y++) for (let x = 1; x < NB - 1; x++) { const i = y * NB + x; far[i] = Math.min(far[i], far[i - 1] + 1, far[i - NB] + 1, far[i - NB - 1] + 1.414, far[i - NB + 1] + 1.414); } for (let y = NB - 2; y >= 0; y--) for (let x = NB - 2; x > 0; x--) { const i = y * NB + x; far[i] = Math.min(far[i], far[i + 1] + 1, far[i + NB] + 1, far[i + NB + 1] + 1.414, far[i + NB - 1] + 1.414); }
  // Round it off, so that the fur has no seam along the middle.
  for (let turn = 0; turn < 2; turn++) for (const [one, lines] of [[1, NB], [NB, 1]]) for (let k = 0; k < NB; k++) { let sum = 0; const w = 9, start = k * lines, from = Float32Array.from({ length: NB }, (_, j) => far[start + j * one]); for (let j = 0; j < w; j++) sum += from[j]; for (let j = 0; j < NB; j++) { if (j + w < NB) sum += from[j + w]; if (j - w - 1 >= 0) sum -= from[j - w - 1]; if (from[j]) far[start + j * one] = sum / (2 * w + 1); } }
  const c = canvas(NB, NB), g = c.getContext("2d"), inside = []; for (let i = 0; i < far.length; i += 7) if (far[i] > 1) inside.push(i); inside.sort(() => rnd() - .5);
  // The chest that carries the wings, dim, under the mark.
  { const x = NB / 2 + kind.root[0] * EM, y = NB / 2 + (kind.root[1] + .03) * EM, w = kind.long * 78; for (let i = 0; i < 1500; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()), X = x + Math.cos(a) * d * w, Y = y + Math.sin(a) * d * w * 1.7, b = Math.atan2(Y - y + w, X - x), l = 26 * rnd() + 8; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(b) * l, Y + Math.sin(b) * l); g.strokeStyle = css(tint([0, 0, 0], kind.fur[0], .3 + .5 * rnd())); g.lineWidth = 2; g.stroke(); } }
  // Feelers first, under the head: a bent line with a comb on each side.
  const heads = (kind.heads ?? [kind.head]).map(([x, y]) => [NB / 2 + x * EM, NB / 2 + y * EM]), [long, spread] = kind.feelers; g.lineCap = "round";
  for (const [hx, hy] of heads) for (const side of [-1, 1]) { const pts = []; for (let i = 0; i <= 60; i++) { const s = i / 60, a = -Math.PI / 2 + side * (.25 + spread * s * s); const q = pts.at(-1) ?? [hx + side * .02 * EM, hy]; pts.push([q[0] + Math.cos(a) * long * EM / 60, q[1] + Math.sin(a) * long * EM / 60]); }
    pts.forEach(([x, y], i) => { if (i < 5) return; const [u, v] = pts[i - 1], a = Math.atan2(y - v, x - u), l = 34 * Math.sin(Math.PI * clamp(i / 62) ** .8) * (sign === "!" ? .25 : 1) * (sign === "." ? .45 : 1); g.strokeStyle = css(tint(kind.fur[0], kind.fur[1], .5), .8); g.lineWidth = 1.5; for (const w of [-1, 1]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a + w * 1.05) * l, y + Math.sin(a + w * 1.05) * l); g.stroke(); } });
    g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = css(kind.fur[1]); g.lineWidth = sign === "." ? 3 : 5; g.stroke(); }
  const at = (x, y) => far[clamp(y | 0, 0, NB - 1) * NB + clamp(x | 0, 0, NB - 1)], shade = (x, y) => { const e = 5, d = at(x, y), w = 1 / Math.sqrt(1 + d * .5), nx = (at(x - e, y) - at(x + e, y)) / (2 * e), ny = (at(x, y - e) - at(x, y + e)) / (2 * e); return clamp(.52 + (-nx * .5 - ny * .62) * (.35 + w) + Math.min(d, 40) / 40 * .16, .08, 1.15); };
  g.drawImage(plain, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = css(kind.fur[0].map((v) => v * .5)); g.globalCompositeOperation = "source-over";
  const under = canvas(NB, NB), u = under.getContext("2d"); u.drawImage(plain, 0, 0); u.globalCompositeOperation = "source-in"; u.fillStyle = css(kind.fur[0].map((v) => v * .5)); u.fillRect(0, 0, NB, NB); g.drawImage(under, 0, 0);
  inside.slice(0, 26000).sort((a, b) => far[a] - far[b]).forEach((i) => { const x = i % NB, y = i / NB | 0, e = 6, nx = at(x - e, y) - at(x + e, y), ny = at(x, y - e) - at(x, y + e), n = Math.hypot(nx, ny) || 1, a = Math.atan2(ny / n + 1.5, nx / n) + (rnd() - .5) * .7, l = (10 + 24 * rnd()) * (sign === "." ? .6 : 1), band = .5 + .5 * Math.sin((y - NB / 2) / EM * 62), s = shade(x, y); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.strokeStyle = css(tint(kind.fur[0], kind.fur[1], s * .9 - .12 + band * .22 + (rnd() - .5) * .3).map((v) => v * (.45 + s * .75)), .75); g.lineWidth = 1.6; g.stroke(); });
  for (const [hx, hy] of heads) for (const side of [-1, 1]) { const ex = hx + side * .042 * EM * (sign === "." || kind.heads ? .7 : 1), ey = hy + 4; const r = sign === "." || kind.heads ? 9 : 15; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fillStyle = "#0a0708"; g.fill(); g.beginPath(); g.arc(ex - r * .3, ey - r * .35, r * .26, 0, TAU); g.fillStyle = "rgba(255,250,235,.9)"; g.fill(); }
  return { c, plain, off: [cx / EM, cy / EM], high: (m.actualBoundingBoxDescent + m.actualBoundingBoxAscent) / EM };
};

// ---- The page of the book: where every letter and every mark stands. ----
const TEXT = 118, LEAD = 172, INDENT = 178, FIRST = 318, SLEEPY = "\u201c\u201d,;?!\u2026.";
const pen = canvas(8, 8).getContext("2d"); pen.fontKerning = "normal";
const face = (mark) => `${mark ? 700 : 600} ${TEXT}px Baskerville`;
const layout = (lines) => { const letters = [], marks = []; lines.forEach((line, n) => { let x = INDENT, run = ""; const y = FIRST + n * LEAD, put = () => { if (!run) return; pen.font = face(0); letters.push({ s: run, x, y }); x += pen.measureText(run).width; run = ""; };
  for (const ch of line) { if (!SLEEPY.includes(ch)) { run += ch; continue; } put(); pen.font = face(1); for (const s of ch === "\u2026" ? [".", ".", "."] : [ch]) { const sign = s === "\u201c" ? "\u201d" : s, m = pen.measureText(sign), cx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, cy = (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; marks.push({ sign, ch: s, trail: ch === "\u2026", x: x + (s === "\u201c" ? m.width - cx : cx), y: y + cy, turned: s === "\u201c" ? Math.PI : 0 }); x += m.width * (ch === "\u2026" ? 1.25 : 1) + (s === "\u201c" ? 6 : 0); } } put(); }); return { letters, marks }; };
const NIGHT = layout(PAGE), DAWN = layout(MORNING);
const WIDE = 2300, HIGH = 1300, FINE = 1.6;                                     // the page is larger than the picture, with 190 and 110 to spare on each side
const printed = ({ letters }, still) => { const c = canvas(WIDE * FINE, HIGH * FINE), g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.setTransform(FINE, 0, 0, FINE, 190 * FINE, 110 * FINE); g.fillStyle = "#fff"; g.fontKerning = "normal"; if (still) { g.font = face(0); for (const l of letters) g.fillText(l.s, l.x, l.y); g.font = "italic 34px Baskerville"; g.textAlign = "center"; g.fillText("12", 960, 1010); } return c; };

// ---- Drawing. A small WebGL painter: the page or the dark ground first, then each moth as bent sheets. ----
const raw = canvas(1920, 1080), gl = raw.getContext("webgl2", { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: true, alpha: false });
const program = (vert, frag) => { const p = gl.createProgram(); for (const [type, code] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const sh = gl.createShader(type); gl.shaderSource(sh, "#version 300 es\nprecision highp float;\n" + code); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(sh)); gl.attachShader(p, sh); } gl.bindAttribLocation(p, 0, "uv"); gl.linkProgram(p); const at = {}; return { use: (values) => { gl.useProgram(p); let unit = 0; for (const [k, v] of Object.entries(values)) { at[k] ??= gl.getUniformLocation(p, k); if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at[k], unit++); } else if (Array.isArray(v)) gl[`uniform${v.length}f`](at[k], ...v); else gl.uniform1f(at[k], v); } } }; };
const picture = (c, old) => { const x = old ?? gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const sharp = gl.getExtension("EXT_texture_filter_anisotropic"); if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8); return x; };
const GRID = 20, corners = []; for (let y = 0; y < 4; y++) for (let x = 0; x < GRID; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) corners.push((x + a) / GRID, (y + b) / 4);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(corners), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const EYE = 1800;   // how high the camera stands over the page; one pixel there is one pixel here

const sheet = program(`
    in vec2 uv; out vec2 cloth; out vec3 where; uniform vec4 box; uniform vec3 place, eye, turn; uniform vec2 root, blur; uniform float size, flap, bow, side, lift, zoom, focus;
    void main() {
      vec2 p = box.xy + uv * box.zw; float a = flap + bow * p.x; vec3 q = vec3(side * p.x * cos(a) + root.x, p.y + root.y, p.x * sin(a) + lift);
      float c = cos(turn.y), s = sin(turn.y); q = vec3(q.x, c * q.y - s * q.z, s * q.y + c * q.z); c = cos(turn.z); s = sin(turn.z); q = vec3(c * q.x + s * q.z, q.y, -s * q.x + c * q.z); c = cos(turn.x); s = sin(turn.x); q = vec3(c * q.x - s * q.y, s * q.x + c * q.y, q.z);
      where = place + q * size; cloth = uv; float w = (${EYE}. - where.z) / ${EYE}.; vec2 at = (where.xy - eye.xy + blur * (1. - w / (1. - focus / ${EYE}.))) * zoom / vec2(960., 540.);
      gl_Position = vec4(at.x, -at.y, 0., w); }`, `
    in vec2 cloth; in vec3 where; out vec4 colour; uniform sampler2D skin, plain; uniform vec3 lamp, warm, dark; uniform float alive, fade, sheen, flat_;
    void main() {
      vec4 c = texture(skin, cloth), k = texture(plain, cloth);
      vec3 n = normalize(cross(dFdx(where), dFdy(where))); if (n.z < 0.) n = -n; vec3 l = normalize(lamp - where), v = normalize(vec3(0., 0., ${EYE}.) - vec3(where.xy * .3, where.z));
      vec2 e = vec2(1.5) / vec2(textureSize(skin, 0)); float rise = dot(texture(skin, cloth + e).rgb - texture(skin, cloth - e).rgb, vec3(.5)); n = normalize(n + vec3(-rise, -rise, 0.) * .5);
      float d = max(dot(n, l), 0.), s = pow(max(dot(n, normalize(l + v)), 0.), 26.);
      vec3 lit = mix(c.rgb * (dark + warm * d) + c.rgb * warm * s * sheen, c.rgb * dot(warm + dark, vec3(.24)), flat_);
      vec4 moth = vec4(lit, c.a), ink = vec4(vec3(.105, .085, .075) * (dark + warm * .8), 1.) * k.a;
      colour = mix(ink, moth, alive) * fade; }`);
const page = program(WHOLE, NOISE + `
    in vec2 at; out vec4 colour; uniform sampler2D text, shade; uniform vec3 eye; uniform vec2 blur; uniform float zoom, focus, night, day;
    float fibre(vec2 p) { p += 26. * vec2(noise(p * .013), noise(p * .013 + 50.)); float s = 0.; for (int i = 0; i < 5; i++) { float a = float(i) * .628 + .3; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; s += noise(q * vec2(.045, .8) + float(i) * 31.); } return s / 5.; }
    void main() {
      vec2 p = (at - .5) * vec2(1920., 1080.) / zoom + eye.xy - blur * (1. - 1. / (1. - focus / ${EYE}.)), q = (p + vec2(190., 110.)) / vec2(${WIDE}., ${HIGH}.);
      float f = fibre(p), g = fibre(p + vec2(.8, .8)), c = cloud(p * .004), tooth = noise(p * .8) - .5;
      vec3 paper = vec3(.90, .845, .735) * (.93 + .10 * c + .12 * (f - .5)); paper *= 1. - .03 * smoothstep(.5, .8, cloud(p * .006 + 40.)); paper += (f - g) * .22 + tooth * .018;
      float ink = texture(text, q).r, back = texture(text, vec2(1. - q.x, q.y) + vec2(.02, .013), 3.).r; ink *= .94 + .1 * (f - .5) - .25 * smoothstep(.62, .75, noise(p * .55)) ; ink = smoothstep(.25, .75, ink + tooth * .12);
      paper *= 1. - .035 * back; paper = mix(paper, vec3(.105, .085, .075) * (.9 + .5 * f), ink);
      float gutter = exp(-max(p.x + 130., 0.) / 150.); paper *= 1. - .62 * gutter;
      vec2 o = p - vec2(1250., 330.); float pool = exp(-dot(o, o) / (2. * 900. * 900.)); vec3 light = vec3(1., .82, .58) * (.12 + .98 * pool) * night;
      vec2 w = mat2(.86, -.51, .51, .86) * (p - vec2(700., 500.)); float leaves = cloud(w * vec2(.0052, .0021) + vec2(day * .02, 3.)) - cloud(w * vec2(.011, .006) + 21.) * .35, sun = smoothstep(.20, .36, leaves) * smoothstep(-900., -560., w.x); light += (vec3(.78, .84, .92) * .86 + vec3(1., .93, .78) * .30 * sun) * (1.04 - .14 * smoothstep(300., 2000., p.x)) * day;
      float s = texture(shade, (p + vec2(190., 110.)) / vec2(${WIDE}., ${HIGH}.)).a; light *= 1. - s;
      colour = vec4(paper * light, 1.); }`);
const ground = program(WHOLE, NOISE + `
    in vec2 at; out vec4 colour; uniform vec3 glow; uniform vec2 heart; uniform float wide;
    void main() { vec2 p = at * vec2(1920., 1080.), o = (p - heart) / wide; float g = exp(-dot(o, o)), n = cloud(p * .008) - .45, stone = noise(p * .9) * noise(p * .37 + 9.); colour = vec4(vec3(.030, .029, .034) + glow * g * (.8 + .7 * n) + (stone - .25) * .012, 1.); }`);
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D raw; uniform float t, soften; ${NOISE.replace(/float cloud.*$/, "")}
    float grain(vec2 p) { p += floor(t * 24. + .01) * vec2(37., 91.); return (hash(p) + hash(p + 7.5) + hash(floor(p * .5)) * 1.2) / 3.2 - .5; }
    void main() { vec3 c = texture(raw, at).rgb, g = vec3(0.); for (int i = 3; i < 7; i++) g += textureLod(raw, at, float(i)).rgb * .25; c += max(g - .10, 0.) * vec3(.13, .10, .075);
      vec2 v = (at - .5) * vec2(1.2, 1.); c *= 1. - .5 * smoothstep(.3, .95, length(v)); c = c * 1.04 / (1. + max(c - .75, 0.) * .6); float y = dot(c, vec3(.3, .6, .1)); c = mix(vec3(y), c, .92) * .985 + vec3(.012, .011, .013);
      c += grain(at * vec2(1920., 1080.)) * (.030 + .05 * sqrt(max(y, 0.)) * (1. - y)); colour = vec4(clamp(c, 0., 1.), 1.); }`);

// ---- Everything drawn once. ----
const SKIN = {}; for (const sign of Object.keys(KINDS)) { const w = [wing(sign, 0), wing(sign, 1)], b = body(sign); SKIN[sign] = { wings: w.map((x) => picture(x.c)), paths: w.map((x) => x.path), body: picture(b.c), plain: picture(b.plain) }; }
const LETTERS = [NIGHT, DAWN].map((l) => picture(printed(l, true))), BLANK = picture(printed(NIGHT, false));
const shadow = canvas(WIDE / 2, HIGH / 2), dim = shadow.getContext("2d"), SHADE = picture(shadow);

// ---- One moth. x, y, z in pixels, z towards us; `em` is the size of the type it is; `turn` its heading;
// ---- `open` 0 has the wings closed over its back, where from above only the mark is seen, and 1 has them flat. ----
const moth = (m, view) => {
  const k = KINDS[m.sign], skin = SKIN[m.sign], alive = m.alive ?? 1, common = { place: [m.x, m.y, m.z ?? 0], turn: [m.turn ?? 0, m.pitch ?? 0, m.roll ?? 0], size: m.em, eye: view.eye, zoom: view.zoom, focus: view.focus ?? 0, blur: (view.blur ?? [0, 0]).map((v) => v * (1 - .75 * step(300, 1200, m.z ?? 0))), lamp: view.lamp, warm: view.warm.map((v) => v * (m.dim ?? 1)), dark: view.dark.map((v) => v * (m.dim ?? 1)), fade: m.fade ?? 1, plain: skin.plain };
  const shut = m.flap ?? mix(1.52, .06, m.open ?? 1), grown = step(0, .45, alive);
  if (grown > 0) for (const h of [1, 0]) for (const side of [-1, 1]) { const long = k.long * (h ? k.hind : 1); sheet.use({ ...common, box: [-LEFT * long, -TOP[h] * long, SPAN * long, SPAN * long], root: [k.root[0], k.root[1] + (h ? .05 * k.long : 0)], side, flap: (shut + (side > 0 ? m.lag ?? 0 : 0)) * (h ? .92 : 1), bow: (m.bow ?? -.35) / k.long * .6, lift: .02 + (h ? 0 : .01), skin: skin.wings[h], alive: 1, sheen: 1.1, flat_: 0, fade: (m.fade ?? 1) * grown }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); }
  const b = NB / EM; sheet.use({ ...common, box: [-b / 2, -b / 2, b, b], root: [0, 0], side: 1, flap: 0, bow: 0, lift: .05 * alive, skin: skin.body, alive, sheen: 0, flat_: .35 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2);
};
const bareBody = (m, view) => { const b = NB / EM, skin = SKIN[m.sign]; sheet.use({ place: [m.x, m.y, 0], turn: [0, 0, 0], size: m.em, eye: view.eye, zoom: view.zoom, focus: 0, blur: [0, 0], lamp: view.lamp, warm: view.warm, dark: view.dark, fade: 1, plain: skin.plain, box: [-b / 2, -b / 2, b, b], root: [0, 0], side: 1, flap: 0, bow: 0, lift: 0, skin: skin.body, alive: 1, sheen: 0, flat_: .35 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); };
// Its shadow on the page, softer the higher it is.
const cast = (m, light) => { const z = m.z ?? 0; if (z < 3 || z > 700) return; const k = KINDS[m.sign], shut = m.flap ?? mix(1.52, .06, m.open ?? 1), a = Math.exp(-z / 260) * .62 * (m.fade ?? 1); dim.save(); dim.filter = `blur(${(2 + z * .055).toFixed(1)}px)`; dim.setTransform(.5, 0, 0, .5, 95, 55); dim.translate(m.x + light[0] * z, m.y + light[1] * z); dim.rotate(m.turn ?? 0); dim.fillStyle = `rgba(0,0,0,${a})`; dim.beginPath(); dim.ellipse(0, 0, m.em * .09, m.em * .2, 0, 0, TAU); dim.fill(); for (const h of [0, 1]) for (const side of [-1, 1]) { const long = k.long * (h ? k.hind : 1) * m.em; dim.save(); dim.translate(k.root[0] * m.em, k.root[1] * m.em); dim.scale(side * long * Math.max(.06, Math.cos(shut)), long); dim.fill(SKIN[m.sign].paths[h]); dim.restore(); } dim.restore(); };

// ---- Out of the page: each mark has a time to leave, the full stop none. The comma goes first and stays longest. ----
const spline = (keys, t) => { const n = keys.length; t = clamp(t, keys[0][0], keys[n - 1][0] - 1e-6); const i = keys.findIndex((k, j) => t < keys[j + 1][0]), [a, b, c, d] = [i - 1, i, i + 1, i + 2].map((j) => keys[clamp(j, 0, n - 1)]), s = (t - b[0]) / (c[0] - b[0]); return [1, 2, 3].map((x) => { const u = (c[x] - a[x]) / (c[0] - a[0] || 1) * (c[0] - b[0]) * (i ? 1 : 0), v = (d[x] - b[x]) / (d[0] - b[0] || 1) * (c[0] - b[0]) * (i < n - 2 ? 1 : 0); return (2 * s ** 3 - 3 * s * s + 1) * b[x] + (s ** 3 - 2 * s * s + s) * u + (3 * s * s - 2 * s ** 3) * c[x] + (s ** 3 - s * s) * v; }); };
const about = (a, b, k) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * k; };
const beat = (t, i) => .42 + .92 * Math.sin(TAU * (7.6 + (i % 5) * .23) * t + i * 1.7);
// A flight along keys [time, x, y, z]: heading and lean come from where it is going.
const flight = (m, i, keys, t, { up, down }) => {
  const [x, y, z] = spline(keys, t), [u, v] = spline(keys, t + .04), [p, q] = spline(keys, t - .04), vx = u - p, vy = v - q, fast = Math.hypot(vx, vy), air = step(up, up + .35, t) * (1 - step(down - .32, down, t));
  const wander = air * (14 + z * .04) * clamp(1 - z / 1100), X = x + wander * Math.sin(t * 9 + i * 2), Y = y + wander * Math.cos(t * 7.3 + i * 3), turn = about(m.turned, fast > .5 ? Math.atan2(vx, -vy) : m.turned, air * step(.5, 4, fast));
  return { sign: m.sign, em: TEXT, x: X, y: Y, z: z + air * 12 * Math.sin(t * 15 + i), turn, roll: air * .25 * Math.sin(t * 6 + i), flap: mix(1.52, mix(.12, beat(t, i), air), step(up - .75, up - .15, t) * (1 - step(down - .02, down + .4, t))), alive: step(up - .85, up - .35, t) * (1 - step(down + .1, down + .5, t)) };
};
const comma = NIGHT.marks.findIndex((m) => m.sign === ","), stays = (m) => m.sign === "." && !m.trail;
{ let k = 0; const rnd = dice(5); for (const [i, m] of NIGHT.marks.entries()) if (!stays(m) && i !== comma) { m.up = AT.leave + 1.1 + .24 * [4, 0, 7, 2, 9, 3, 5, 8, 1, 6][k++ % 10]; const s = rnd() < .5 ? 1 : -1; m.keys = [[m.up, m.x, m.y, 0], [m.up + .5, m.x + s * 40, m.y - 90, 90], [m.up + 1.1, mix(m.x, 1400, .4) + s * 120, mix(m.y, 200, .4) + 60, 200], [m.up + 1.7, mix(m.x, 1500, .8) - s * 60, mix(m.y, 0, .75), 330], [m.up + 2.3, 1720 + 160 * rnd(), -420, 560]]; } }
const going = [[AT.leave, NIGHT.marks[comma].x, NIGHT.marks[comma].y, 0], [3.6, 1010, 560, 90], [4.5, 1260, 760, 190], [5.4, 640, 800, 250], [6.3, 420, 470, 260], [7.2, 900, 250, 330], [8.0, 1130, 480, 620], [8.6, 968, 538, 1250], [9.05, 957, 541, 1705]];
{ let k = 0; const rnd = dice(8); for (const m of DAWN.marks) { if (stays(m)) continue; if (m.sign === ",") { const o = NIGHT.marks[comma]; m.down = AT.last + 2; m.keys = [[AT.last - 1, -260, 300, 520], [AT.last - .2, 420, 420, 300], [AT.last + .5, o.x + 10, o.y - 34, 90], [AT.last + 1, o.x - 6, o.y - 20, 60], [AT.last + 1.55, (o.x + m.x) / 2 + 60, (o.y + m.y) / 2 - 50, 120], [m.down, m.x, m.y, 0]]; continue; } m.down = AT.land + 1 + .22 * [3, 1, 6, 0, 8, 5, 7, 9, 2, 4][k++ % 10]; const s = rnd() * 2 - 1; m.keys = [[m.down - 1.9, -320, -100 + 500 * rnd(), 560], [m.down - 1.2, mix(m.x, 0, .55), mix(m.y, 200, .5) + 160 * s, 330], [m.down - .5, m.x - 60 * s - 40, m.y - 110, 130], [m.down, m.x, m.y, 0]]; } }

// ---- The plates, each with its own clock. ----
const PLAY = [
  (t) => { const k = part(t, 0, 2.7, (x) => { x = clamp(x); return 1 - (1 - x ** 2) ** 2; }), zoom = Math.exp(mix(Math.log(3.8), 0, k)), j = 1 - (1 - 1 / zoom) / (1 - 1 / 3.8); return { eye: [mix(1560, 960, j), mix(448, 540, j)], zoom, glow: [.075, .055, .035], heart: [1240, 520], moths: [{ sign: ",", x: 1240, y: 520, em: 830, fade: mix(.14, 1, part(t, 0, 1.2)), flap: .16 + .10 * Math.sin(t * 2.2 + 1) }] }; },
  (t) => { const fly = part(t, 3.85, 4.6, (x) => clamp(x) ** 2.4); return { glow: [.05, .066, .05], heart: [630, 540], moths: [{ sign: "?", x: 620, y: 535 - 1500 * fly, z: 0, em: 730, flap: mix(1.52, .12 + .08 * Math.sin(t * 2.1), part(t, .55, 1.35, out)) + 1.1 * step(3.7, 3.85, t) * (.5 + .5 * Math.sin((t - 3.7) * 30)) }] }; },
  (t) => { const near = part(t, .7, 1.7), shut = part(t, 3.55, 3.75); return { glow: [.05 * near, .048 * near, .062 * near], heart: [1330, 560], moths: [{ sign: ";", x: 1330 + 120 * (1 - near), y: 545 + 40 * (1 - near), em: 850, fade: mix(.10, 1, near), flap: mix(mix(1.52, .2 + .07 * Math.sin(t * 2.4), part(t, 1.3, 2.4)), 1.5, shut) }] }; },
  (t) => { const pop = part(t, .04, .2, out), more = []; const rnd = dice(77); for (let i = 0; i < 22; i++) { const a = rnd(), b = rnd(), c = rnd(), go = 1.25 + a * .9, u = (t - go) / 1.15; if (u < 0 || u > 1) continue; const x = -160 + 2240 * u, y = 640 - 560 * b - 160 * u + 60 * Math.sin(u * 6 + c * 6); more.push({ sign: "!", x, y, z: -100 - 700 * c, em: 230 + 130 * a, turn: 1.40 + .3 * Math.cos(u * 6 + c * 6), flap: beat(t, i), fade: .9 }); } return { glow: [.10, .038, .030], heart: [1230, 470], moths: [...more, { sign: "!", x: 1240, y: 520, em: 860 * (1 + .07 * Math.exp(-t * 7) * Math.cos(t * 30)), flap: mix(1.4, .10 + .05 * Math.sin(t * 9), pop) }] }; },
  (t) => ({ glow: [.06, .052, .036], heart: [960, 540], moths: [{ sign: "\u201d", turn: Math.PI, x: 276, y: 296, em: 640, flap: mix(1.52, .14 + .08 * Math.sin(t * 2.2), part(t, .15, .8, out)) + .9 * Math.exp(-(((t - 2.25) / .13) ** 2)) }, { sign: "\u201d", x: 1644, y: 780, em: 640, flap: mix(1.52, .14 + .08 * Math.sin((t - .5) * 2.2), part(t, .9, 1.55, out)) + .9 * Math.exp(-(((t - 3) / .13) ** 2)) }] }),
  (t) => ({ glow: [.03, .042, .055], heart: [800, 420], moths: [0, 1, 2].map((i) => { const go = .1 + i * .75, k = part(t, go, go + .9, out); return { sign: ".", x: 400 + i * 560 + 260 * (1 - k), y: 420 + 90 * (1 - k) + 8 * Math.sin(t * 1.7 + i), em: 960, fade: k, dim: [1, .40, .13][i], flap: k < 1 ? mix(beat(t, i), .15, k) : .15 + .08 * Math.sin(t * 2.3 + i) }; }) }),
  (t) => { const j = t - 1.9, hop = j > 0 && j < .34 ? 46 * 4 * (j / .34) * (1 - j / .34) : 0; return { glow: [.036, .036, .042], heart: [960, 470], moths: [{ sign: ".", x: 960, y: 470 - hop, em: 1150, bare: true }] }; },
  (t) => { const k = part(t, 0, 6, (x) => out(x)), wave = (i) => .14 + .09 * Math.sin(t * 2.1 - i * .5) + (1 - part(t, .1 + i * .11, .8 + i * .11, out)) * 1.38; return { zoom: mix(1.09, 1, k), glow: [.052, .05, .05], heart: [960, 470], moths: [
    { sign: "\u201d", turn: Math.PI, x: 372, y: 262, em: 420, flap: wave(2) }, { sign: "\u201d", x: 1548, y: 262, em: 420, flap: wave(2) }, { sign: ",", x: 960, y: 235, em: 450, flap: wave(1) },
    { sign: "?", x: 330, y: 690, em: 400, flap: wave(4) }, { sign: "!", x: 1590, y: 700, em: 400, flap: wave(4) }, { sign: ";", x: 960, y: 742, em: 470, flap: wave(3) },
    { sign: ".", x: 640, y: 470, em: 440, flap: wave(3) }, { sign: ".", x: 960, y: 470, em: 440, bare: true }, { sign: ".", x: 1280, y: 470, em: 440, flap: wave(3) }] }; },
];

// ---- The words beside them, printed in cream. ----
const NS = "http://www.w3.org/2000/svg", board = document.getElementById("notes"), lines = document.querySelector("svg"), put = (cls, text, style) => { const e = document.createElement("div"); e.className = cls; e.textContent = text; Object.assign(e.style, style); board.append(e); return e; };
const PLACES = [{ x: 130, y: 640 }, { x: 1220, y: 600 }, { x: 130, y: 420 }, { x: 130, y: 720 }, { x: 960, y: 462, middle: 1, wide: 520 }, { x: 960, y: 770, middle: 1, wide: 900 }, { x: 960, y: 700, middle: 1, wide: 700 }];
const FIGURES = PLATES.map((p, n) => {
  const { x, y, middle, wide = 560 } = PLACES[n], left = middle ? `${x - 600}px` : `${x}px`, more = middle ? { width: "1200px", textAlign: "center" } : {};
  const all = [[put("fig", `FIG. ${n + 1}`, { left, top: `${y - 62}px`, ...more }), .0], [put("name", p.name, { left, top: `${y}px`, ...more }), .1], [put("latin", p.latin, { left, top: `${y + 82}px`, ...more }), .3], [put("note", p.note, { left: middle ? `${x - wide / 2}px` : left, top: `${y + 144}px`, width: `${wide}px`, textAlign: middle ? "center" : "left" }), .75]];
  const from = [1.5, .5, .2, .15, .3, .3, .3][n], parts = p.parts.map(([X, Y, U, V, what], i) => { const l = document.createElementNS(NS, "line"); lines.append(l); const right = U > X; return { l, X, Y, U, V, no: put("key", what, { left: `${right ? U + 12 : U - 412}px`, top: `${V - 20}px`, width: "400px", textAlign: right ? "left" : "right" }), at: 1.9 + i * .22 }; });
  return { show: (t) => { for (const [e, d] of all) { const k = t < 0 ? 0 : part(t, from + d, from + d + .35); e.style.opacity = k; e.style.visibility = k ? "" : "hidden"; } for (const q of parts) { const k = t < 0 ? 0 : part(t, q.at, q.at + .4), j = t < 0 ? 0 : part(t, q.at + .3, q.at + .6); for (const [a, v] of [["x1", q.X], ["y1", q.Y], ["x2", mix(q.X, q.U, k)], ["y2", mix(q.Y, q.V, k)]]) q.l.setAttribute(a, v); q.l.style.visibility = k ? "" : "hidden"; q.no.style.opacity = j; q.no.style.visibility = j ? "" : "hidden"; } } };
});
const title = [put("name", "Moths of the Printed Page", { left: "360px", top: "946px", width: "1200px", textAlign: "center", fontSize: "62px" }), put("latin", "drawn by lamplight", { left: "360px", top: "1016px", width: "1200px", textAlign: "center", fontSize: "32px" })];
FIGURES.push({ show: (t) => title.forEach((e, i) => { const k = t < 0 ? 0 : part(t, 1 + i * .3, 1.5 + i * .3); e.style.opacity = k; e.style.visibility = k ? "" : "hidden"; }) });
const notes = (n, t) => FIGURES[n].show(t);

stage.draw((t) => {
  const tick = Math.round((t * stage.fps - Math.floor(t * stage.fps + .001)) * 24), a = tick * 2.39996, far = Math.sqrt((tick * 7 % 12 + .5) / 12) * 7, blur = [Math.cos(a) * far, Math.sin(a) * far];
  gl.viewport(0, 0, 1920, 1080); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const cut = t + .001, night = cut < AT.plates[0], morning = cut >= AT.morning; let plate = -1;
  if (night || morning) {
    const T = morning ? t - AT.morning : t, near = part(t, AT.last + 2.3, AT.last + 5), zoom = morning ? mix(1, 1.6, near) : mix(1.0, 1.05, t / 9), eye = morning ? [mix(960, 700, (1 - 1 / zoom) / (1 - 1 / 1.6)), mix(540, 852, (1 - 1 / zoom) / (1 - 1 / 1.6)), 0] : [960, 540, 0], book = morning ? DAWN : NIGHT, list = [];
    for (const [i, m] of book.marks.entries()) {
      if (stays(m)) { list.push({ sign: m.sign, em: TEXT, x: m.x, y: m.y, z: 0, flap: 1.52, alive: 0 }); continue; }
      if (morning) { if (t > m.keys[0][0]) list.push(flight(m, i, m.keys, t, { up: -9, down: m.down })); continue; }
      if (i !== comma) { if (t < m.up + 2.3) list.push(flight(m, i, m.keys, t, { up: m.up, down: 99 })); continue; }
      const twitch = Math.exp(-(((t - AT.stir - .3) / .16) ** 2)) + .75 * Math.exp(-(((t - AT.stir - .8) / .12) ** 2)), c = flight(m, i, going, t, { up: AT.leave, down: 99 }); if (t < AT.leave - .75) { c.flap = 1.52 - 1.15 * twitch; c.alive = clamp(twitch * 1.6); } const glide = step(8.1, 8.6, t); c.flap = mix(c.flap, .18, glide); c.turn = about(c.turn, .1, glide); list.push(c);
    }
    const light = morning ? [.55, .30] : [-.55, .50]; dim.setTransform(1, 0, 0, 1, 0, 0); dim.clearRect(0, 0, shadow.width, shadow.height); for (const m of list) if (m.alive > .02) cast(m, light); picture(shadow, SHADE);
    const view = { eye, zoom, focus: morning ? 0 : 0, blur, lamp: morning ? [-900, -300, 1500] : [1500, -60, 820], warm: morning ? [.98, .96, .92] : [1.3, 1.04, .74], dark: morning ? [.44, .46, .50] : [.20, .17, .15] };
    gl.disable(gl.BLEND); const show = (words) => { page.use({ text: words ? LETTERS[+morning] : BLANK, shade: SHADE, eye, zoom, blur, focus: 0, night: morning ? 0 : 1, day: morning ? 1 : 0 }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); };
    show(false); stage.says((morning ? MORNING : PAGE).join(" "), () => show(true)); gl.enable(gl.BLEND);
    for (const m of list.sort((p, q) => p.z - q.z)) moth(m, view);
  } else {
    plate = AT.plates.findLastIndex((x) => cut >= x); if (cut >= AT.whole) plate = 7; const T = Math.max(0, t - (plate === 7 ? AT.whole : AT.plates[plate])), p = PLAY[plate](T), eye = [...(p.eye ?? [960, 540]), 0], zoom = p.zoom ?? 1;
    const view = { eye, zoom, focus: 0, blur: [0, 0], lamp: [500 + 420 * T, -500, 1250], warm: [1.02, .98, .92], dark: [.36, .36, .40] };
    gl.disable(gl.BLEND); ground.use({ glow: p.glow, heart: p.heart.map((v, i) => (v - eye[i]) * zoom + [960, 540][i]), wide: 620 * zoom }); gl.drawArrays(gl.TRIANGLES, 0, corners.length / 2); gl.enable(gl.BLEND);
    for (const m of p.moths) m.bare ? bareBody(m, view) : moth(m, view);
    notes(plate, T);
  }
  for (const [i, el] of FIGURES.entries()) if (i !== plate) el.show(-1);
  film({ raw, t });
});
