// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const soft = (x) => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10); }, out = (x) => 1 - (1 - clamp(x)) ** 3;
const spring = (x, wild = 11, calm = 7) => x <= 0 ? 0 : 1 - Math.exp(-calm * x) * Math.cos(wild * x);
const chance = (n) => { let a = Math.imul(n + 11, 0x9e3779b1) >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let x = Math.imul(a ^ a >>> 15, a | 1); x ^= x + Math.imul(x ^ x >>> 7, x | 61); return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------- six inks

const C = { ink: "#1c2447", deep: "#121832", cream: "#fdf1dc", white: "#fffaf0", tomato: "#e4523b", brick: "#b93a2b", teal: "#4fa396", pine: "#25685f", pink: "#f5c4b4", rose: "#e99a8b", sky: "#a8d3df", blue: "#5f94bd", sage: "#a9c6a0", moss: "#5f8a5c", gold: "#eaa02f", crust: "#b55f1c", grey: "#8b93ad", wood: "#c98a5a", bark: "#8a5237" };

const house = document.getElementById("house").getContext("2d");
let g = house;

// Shade is sprayed on, not mixed: grains, thick on one side and none on the other.
const SPRAY = {};
function spray(ink, S) {
  const name = ink + S; if (SPRAY[name]) return SPRAY[name];
  const c = Object.assign(document.createElement("canvas"), { width: S, height: S }), p = c.getContext("2d"), d = p.createImageData(S, S), r = chance(7);
  const [R, G, B] = [1, 3, 5].map((i) => parseInt(ink.slice(i, i + 2), 16));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4; d.data[i] = R; d.data[i + 1] = G; d.data[i + 2] = B; d.data[i + 3] = r() < (x / S) ** 2.1 * .92 ? 235 : 0; }
  p.putImageData(d, 0, 0); return SPRAY[name] = c;
}

// One cut piece: a path, its colour, and where the spray came from.
function piece(path, fill, at, { dark = null, from = .9, by = .5 } = {}) {
  g.fillStyle = fill; g.fill(path); if (!dark || !at) return;
  const [x, y, w, h] = at, long = Math.hypot(w, h);
  g.save(); g.clip(path); g.globalAlpha *= by; g.translate(x + w / 2, y + h / 2); g.rotate(from); g.drawImage(spray(dark, long > 900 ? 1700 : 640), -long / 2, -long / 2, long, long); g.restore();
}
const box = (x, y, w, h, r, fill, o) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); piece(p, fill, [x, y, w, h], o); };
const oval = (x, y, a, b, fill, o = {}) => { const p = new Path2D(); p.ellipse(x, y, a, b, o.turn || 0, 0, TAU); piece(p, fill, [x - a, y - b, 2 * a, 2 * b], o); };
const cut = (points, fill, o) => { const p = new Path2D(); points.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); const xs = points.map((q) => q[0]), ys = points.map((q) => q[1]), x = Math.min(...xs), y = Math.min(...ys); piece(p, fill, [x, y, Math.max(...xs) - x, Math.max(...ys) - y], o); };
const curve = (d, fill, at, o) => piece(new Path2D(d), fill, at, o);
const line = (points, wide, ink, round = true) => { g.lineWidth = wide; g.strokeStyle = ink; g.lineCap = g.lineJoin = round ? "round" : "butt"; g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const bend = (a, b, c, wide, ink) => { g.lineWidth = wide; g.strokeStyle = ink; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); };
const say = (words, x, y, size, { weight = 700, ink = C.ink, align = "left", font = "Say", tight = -.025, alpha = 1 } = {}) => { g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${size * tight}px`; g.textAlign = align; g.fillStyle = ink; g.fillText(words, x, y); const w = g.measureText(words).width; g.restore(); return w; };
const at = (x, y, f, turn = 0, size = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(size, size); f(); g.restore(); };

// ---------------------------------------------------------------- what is counted

function croissant(x, y, size = 1, turn = 0, { pale = false } = {}) {
  const skin = pale ? "#dcebe9" : C.gold, line2 = pale ? "#bcd8da" : C.crust, light = pale ? "#f1f7f3" : "#f7c564";
  at(x, y, () => {
    const parts = [[-1.18, .30], [1.18, .30], [-.86, .52], [.86, .52], [-.46, .74], [.46, .74], [0, .86]];
    for (const [a, fat] of parts) {
      const cx = Math.sin(a) * 74, cy = 58 - Math.cos(a) * 74, long = 47 * fat + 5, thick = 30 * (.55 + fat * .5);
      at(cx, cy, () => { const p = new Path2D(); p.ellipse(0, 0, thick, long, 0, 0, TAU); piece(p, skin, [-thick, -long, 2 * thick, 2 * long], { dark: line2, from: a > 0 ? 1.0 : 2.0, by: pale ? .5 : .95 }); g.lineWidth = 3.4; g.strokeStyle = line2; g.stroke(p); bend([-thick * .35, -long * .72], [-thick * .62, -long * .1], [-thick * .5, long * .35], 6, light); }, a);
    }
  }, turn, size);
}

// ---------------------------------------------------------------- people

const hull = (a, ra, b, rb) => { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), p = new Path2D(); p.arc(a[0], a[1], ra, d + Math.PI / 2, d - Math.PI / 2); p.arc(b[0], b[1], rb, d - Math.PI / 2, d + Math.PI / 2); p.closePath(); return p; };
// Where the elbow is, if the hand is there.
const joint = (a, b, up, low, side) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), (up + low) * .999), q = Math.atan2(dy, dx), k = Math.acos(clamp((up * up + d * d - low * low) / (2 * up * d), -1, 1)); return [a[0] + Math.cos(q + k * side) * up, a[1] + Math.sin(q + k * side) * up]; };
const limb = (a, m, b, wide, ink, low = ink) => { g.lineCap = g.lineJoin = "round"; g.lineWidth = wide; g.strokeStyle = low; g.beginPath(); g.moveTo(...m); g.lineTo(...b); g.stroke(); g.strokeStyle = ink; g.beginPath(); g.moveTo(...a); g.lineTo(...m); g.stroke(); };

/** hip and hands and feet are places; everything between is found. `look` is 1 to the right, -1 to the left. */
function person({ hip, lean = 0, look = 1, nod = 0, skin = "#d99a73", hair = C.deep, style = "short", top = C.tomato, topDark = C.brick, legs = C.ink, shoes = C.cream, hands = [], feet = [], tall = 190, blink = false, asleep = false, glasses = false, holds = null, phones = false }) {
  const neck = [hip[0] + Math.sin(lean) * tall, hip[1] - Math.cos(lean) * tall], arm = [neck[0], neck[1] + 34], hand = (i) => hands[i] && [hands[i][0], hands[i][1]];
  const reach = (i, ink) => { if (!hands[i]) return; const h = hand(i), e = joint(arm, h, 112, 108, hands[i][2] ?? 1); limb(arm, e, h, 46, ink); oval(h[0], h[1], 25, 24, skin); };
  const stand = (i, ink) => { if (!feet[i]) return; const f = feet[i], k = joint(hip, f, 165, 165, f[2] ?? -look); limb(hip, k, f, 60, ink); at(f[0], f[1], () => { curve("M-30 -14 q4 -22 30 -20 q34 2 58 28 q6 12 -8 12 h-72 q-14 0 -8 -20z", shoes, [-34, -34, 100, 42], { dark: C.ink, by: .25, from: 1.6 }); }, f[3] || 0, 1); };
  reach(1, topDark); stand(1, C.deep);
  const body = hull(hip, 62, [neck[0], neck[1] + 26], 60); piece(body, top, [Math.min(hip[0], neck[0]) - 70, neck[1] - 40, 140 + Math.abs(hip[0] - neck[0]), tall + 110], { dark: topDark, from: look > 0 ? 2.5 : .6, by: .85 });
  stand(0, legs);
  at(neck[0] + Math.sin(lean) * 74, neck[1] - Math.cos(lean) * 74, () => {
    line([[0, 30], [0, 78]], 40, skin); g.scale(look, 1);
    if (style === "long") curve("M-62 -20 q-26 120 -6 160 q50 24 78 -10 l10 -120z", hair, [-80, -40, 160, 190]);
    if (style === "bun") oval(-46, -66, 34, 32, hair);
    oval(0, 0, 55, 63, skin, { dark: "#a4553a", from: 2.6, by: .5 }); curve("M44 -8 q26 14 20 24 q-6 8 -24 4z", skin, null);
    oval(-14, 8, 12, 15, skin, { dark: "#a4553a", from: 2.6, by: .8 });
    if (style === "short") curve("M-58 6 q-14 -78 48 -80 q50 -4 56 38 q-34 -8 -52 -6 q-8 30 -24 30 l-4 22z", hair, [-70, -76, 130, 90]);
    if (style === "bun" || style === "long") curve("M-58 18 q-12 -92 50 -90 q56 0 58 50 q-44 -4 -66 -14 q-6 40 -42 54z", hair, [-70, -76, 130, 100]);
    if (style === "curly") { for (const [x, y, r] of [[-48, -8, 26], [-52, -36, 26], [-32, -60, 28], [-2, -68, 28], [28, -58, 24], [44, -40, 16], [-40, 16, 20]]) oval(x, y, r, r, hair); }
    if (style === "bald") { curve("M-55 20 q-14 -20 0 -44 q12 18 10 44z", hair, null); curve("M8 28 q26 -12 44 2 q-2 34 -26 34 q-22 0 -18 -36z", hair, null); }
    if (asleep || blink) bend([18, -4], [27, 4], [37, -4], 5, C.deep); else oval(28, -5, 5.5, 7.5, C.deep);
    if (style !== "bald") bend([22, 32], [32, 38], [40, 29], 5, "#8a3b2c");
    oval(14, 18, 11, 8, "#e4523b", {}); 
    if (glasses) { g.lineWidth = 5; g.strokeStyle = C.deep; g.beginPath(); g.arc(28, -5, 19, 0, TAU); g.moveTo(9, -5); g.lineTo(-20, -9); g.stroke(); }
    if (phones) { g.lineWidth = 12; g.strokeStyle = C.cream; g.beginPath(); g.arc(-8, -8, 62, -2.9, -.5); g.stroke(); oval(-14, 6, 20, 28, C.tomato, { dark: C.brick, from: 2.4, by: .8 }); }
  }, lean * .4 + nod);
  if (holds) holds(hand(0)); reach(0, top);
}

// ---------------------------------------------------------------- things found in every office

function plant(x, y, s = 1, sway = 0, pot = C.tomato, potDark = C.brick) { at(x, y, () => { for (const [a, l, c] of [[-.95, 200, C.moss], [.9, 210, C.moss], [-.5, 280, C.pine], [.45, 290, C.pine], [0, 330, C.moss], [-1.35, 140, C.pine], [1.3, 150, C.pine]]) at(0, -90, () => { const p = new Path2D(`M0 0 C-62 ${-l * .35} -46 ${-l * .8} 0 ${-l} C46 ${-l * .8} 62 ${-l * .35} 0 0z`); piece(p, c, [-50, -l, 100, l], { dark: C.deep, from: 1.2, by: .45 }); line([[0, -14], [0, -l * .86]], 4, "#a9c6a066"); }, a + sway * (l / 300)); cut([[-72, -112], [72, -112], [54, 0], [-54, 0]], pot, { dark: potDark, from: .3, by: .9 }); box(-80, -128, 160, 30, 6, pot, { dark: potDark, from: .3, by: .7 }); }, 0, s); }
const mug = (x, y, ink, dark, s = 1) => at(x, y, () => { g.lineWidth = 11; g.strokeStyle = ink; g.beginPath(); g.arc(36, -36, 19, -1.4, 1.4); g.stroke(); box(-34, -72, 70, 72, [4, 4, 16, 16], ink, { dark, from: .2, by: .8 }); }, 0, s);
const steam = (x, y, t, s = 1) => { for (let i = 0; i < 2; i++) { g.save(); g.globalAlpha *= .55; g.lineWidth = 8 * s; g.strokeStyle = C.white; g.lineCap = "round"; g.beginPath(); for (let k = 0; k <= 12; k++) { const h = k / 12; const px = x + (i * 26 - 13) * s + Math.sin(h * 5 + t * 3 + i) * 11 * s * h, py = y - h * 90 * s; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); } };
