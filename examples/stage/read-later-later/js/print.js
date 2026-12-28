// The printing press: museum pictures as two inks on coloured paper, and the browser window they come in.
const W = innerWidth, H = innerHeight, WIDE = W > H, INK = '#231a4d', PAGE = '#f7ecd4', RED = '#ff5a36';
// Papers of nearly the same brightness: the colour can change fifteen times a second without the screen flashing.
const PAPER = { sun: '#e0a92a', rose: '#ff8fb0', mint: '#4cc7a0', sky: '#74b4ff', lilac: '#c79dff', coral: '#ff926b', page: PAGE };
const canvas = Object.assign(document.getElementById('film'), { width: W, height: H }), g = canvas.getContext('2d');
const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ramp = (n, a, b) => clamp((n - a) / (b - a)), lerp = (a, b, p) => a + (b - a) * p;
const out = p => 1 - (1 - p) ** 3;
const rnd = s => { let a = s * 7919 + 13 >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// Each picture: its tab's title, whether it is a cut-out thing (1) or fills the window (0), where to look when it is cropped, its second ink.
const TABS = {
  bread: ['sourdough, day one', 0, .55, .5, 'coral'], cat: ['is my cat mad at me', 0, .5, .36, 'sun'], chair: ['does this chair fit', 1, .5, .5, 'coral'],
  guitar: ['guitar in 10 days', 1, .5, .5, 'rose'], umbrella: ['will it rain saturday', 1, .5, .5, 'sky'], octopus: ['do octopuses dream', 1, .5, .5, 'lilac'],
  mushrooms: ['is this one edible', 1, .5, .5, 'sun'], lobster: ['is a lobster a bug', 0, .72, .5, 'coral'], moon: ['moon tonight', 0, .5, .5, 'lilac'],
  shoes: ['running shoes, sale', 1, .5, .5, 'mint'], sofa: ['sofa under 400', 1, .5, .5, 'sky'], dog: ['calm dog breeds', 1, .5, .5, 'coral'],
  tub: ['small bathtub ideas', 1, .5, .5, 'mint'], ship: ['flights to lisbon', 0, .5, .5, 'mint'], watch: ['what day is it', 1, .5, .5, 'sun'],
  telescope: ['telescope for beginners', 0, .55, .55, 'rose'], rocker: ['rocking chair, used', 1, .5, .5, 'sun'], slippers: ['slippers, wide', 1, .5, .5, 'rose'],
  face: ['', 1, .5, .5, 'sun'],
};
const NAMES = Object.keys(TABS), P = {}, prints = {};
let ink = INK;                                                                  // a lighter ink while the pictures race, or their darks would flash

/** Picture `name` printed w by h on paper: dark dots of ink at one angle, dots of a second colour at another. Small ones print without dots. */
function print(name, w, h, paper) {
  w = Math.round(w); h = Math.round(h); const key = [name, w, h, paper, ink].join(); if (prints[key]) return prints[key];
  const [, thing, px, py, two] = TABS[name], im = P[name], a = canvasOf(w, h), G = a.getContext('2d', { willReadFrequently: true });
  G.fillStyle = '#000'; G.fillRect(0, 0, w, h); G.imageSmoothingQuality = 'high';
  const s = thing ? Math.min(w * .9 / im.width, h * .9 / im.height) : Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
  G.drawImage(im, thing ? (w - iw) / 2 : clamp(w / 2 - px * iw, w - iw, 0), thing ? (h - ih) / 2 : clamp(h / 2 - py * ih, h - ih, 0), iw, ih);
  const d = G.getImageData(0, 0, w, h), D = d.data, S = new Uint8Array(D), pa = rgb(PAPER[paper]), dark = rgb(ink), sec = rgb(PAPER[two] === PAPER[paper] ? PAPER[two === 'sky' ? 'rose' : 'sky'] : PAPER[two]).map(x => x * .92);
  const cell = w < 200 ? 0 : clamp(w / 105, 4, 9), soft = 1.15 / Math.max(cell, 1);
  const dots = (x, y, t, c, n) => { const u = (x * c + y * n) / cell, v = (y * c - x * n) / cell, k = (Math.cos(u * 6.2832) + Math.cos(v * 6.2832)) / 4 + .5; return t < .03 ? 0 : clamp((t * 1.08 - k * .96 - .02) / soft / 1.6 + .5); };
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const t1 = S[i] / 255, t2 = S[i + 1] / 255; let k1 = t1, k2 = t2;
    if (cell) { k1 = dots(x, y, t1, .7071, .7071); k2 = dots(x, y, t2, .9659, .2588); }
    for (let j = 0; j < 3; j++) { const v = lerp(pa[j], sec[j], k2); D[i + j] = lerp(v, dark[j], k1 * .94); } D[i + 3] = 255;
  }
  G.putImageData(d, 0, 0); return prints[key] = a;
}

const font = (size, weight = 800) => `${weight} ${size}px Gab`;
function type(text, x, y, size, { weight = 800, fill = INK, align = 'center', G = g, max = 0, base = 'alphabetic' } = {}) {
  G.font = font(size, weight); if (max) { const m = G.measureText(text).width; if (m > max) G.font = font(size *= max / m, weight); }
  G.textAlign = align; G.textBaseline = base; G.fillStyle = fill; G.fillText(text, x, y); return G.measureText(text).width;
}
function box(x, y, w, h, r, fill, line = 0, G = g, line_ = INK) { G.beginPath(); G.roundRect(x, y, w, h, r); if (fill) { G.fillStyle = fill; G.fill(); } if (line) { G.lineWidth = line; G.strokeStyle = line_; G.stroke(); } }
function cross(x, y, s, w, colour = INK, G = g) { G.strokeStyle = colour; G.lineWidth = w; G.lineCap = 'round'; G.beginPath(); G.moveTo(x - s, y - s); G.lineTo(x + s, y + s); G.moveTo(x + s, y - s); G.lineTo(x - s, y + s); G.stroke(); }

/** The outline of a tab that stands on the line y + h. */
function tab(x, y, w, h, r, fill, line, G = g) { const f = r * .8; G.beginPath(); G.moveTo(x - f, y + h); G.quadraticCurveTo(x, y + h, x, y + h - f); G.lineTo(x, y + r); G.quadraticCurveTo(x, y, x + r, y); G.lineTo(x + w - r, y); G.quadraticCurveTo(x + w, y, x + w, y + r); G.lineTo(x + w, y + h - f); G.quadraticCurveTo(x + w, y + h, x + w + f, y + h); G.fillStyle = fill; G.fill(); if (line) { G.lineWidth = line; G.strokeStyle = INK; G.stroke(); } }

const windows = {};
/** A browser window with its one tab, w by h, kept as a picture. */
function windowOf(name, w, h, paper, title = TABS[name][0]) {
  w = Math.round(w); h = Math.round(h); const key = [name, w, h, paper, title, ink].join(); if (windows[key]) return windows[key];
  const u = w / 100, m = Math.ceil(u * 3), a = canvasOf(w + 2 * m, h + 2 * m), G = a.getContext('2d'), ln = Math.max(1.5, u * .75), top = u * 10.5; G.translate(m, m);
  G.fillStyle = ink; G.beginPath(); G.roundRect(u * 1.6, u * 1.8, w, h, u * 3); G.fill();                       // a hard shadow
  box(0, 0, w, h, u * 3, PAPER[paper], 0, G); G.save(); G.beginPath(); G.roundRect(0, 0, w, h, u * 3); G.clip();
  G.fillStyle = INK; G.globalAlpha = .16; G.fillRect(0, 0, w, top); G.globalAlpha = 1; G.drawImage(print(name, w, h - top, paper), 0, top); G.restore();
  tab(u * 4, u * 2, u * 70, top - u * 2 + ln, u * 2.4, PAPER[paper], 0, G);
  if (w > 150) { G.fillStyle = RED; G.beginPath(); G.arc(u * 9, top * .6, u * 1.7, 0, 7); G.fill(); type(title, u * 13, top * .79, u * 5.6, { weight: 700, align: 'left', G, max: u * 52 }); cross(u * 69.5, top * .6, u * 1.15, u * .75, INK, G); }
  box(0, 0, w, h, u * 3, null, ln, G, ink); return windows[key] = Object.assign(a, { m });
}
/** Puts a window on the frame, its middle at x, y. */
function put(name, x, y, w, h, paper, { r = 0, z = 1, title, sy = 1 } = {}) { const a = windowOf(name, w, h, paper, title); g.save(); g.translate(x, y); g.rotate(r * Math.PI / 180); g.scale(z, z * sy); g.drawImage(a, -a.width / 2, -a.height / 2); g.restore(); }

/** The pointer, its tip at x, y. */
function pointer(x, y, s = 1, down = 0) { g.save(); g.translate(x, y); g.scale(s * (1 - down * .14), s * (1 - down * .14)); g.beginPath(); [[0, 0], [0, 92], [21, 73], [36, 106], [54, 98], [39, 66], [67, 64]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = INK; g.stroke(); g.fillStyle = PAGE; g.fill(); g.restore(); }
