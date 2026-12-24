// ---- The film: change this first ----
// Each card, and what is pasted over it the second time: [old words, new words]. / breaks a line.
const CARDS = [
  { says: "THE LADDER/a romance", then: ["romance", "robbery"], big: true },
  { says: "Every night at ten/he came to her window.", then: ["her", "a"] },
  { says: "He had brought everything/but the words.", then: ["words", "key"] },
  { says: "“How late you are!”", then: ["How late", "Who"] },
  { says: "“It was my mother’s.”" },
  { says: "The law/did not understand.", then: ["did not understand", "understood"] },
  { says: "He ran like a man/who is loved.", then: ["loved", "wanted"] },
  { says: "And she sat up/and counted the hours.", then: ["hours", "spoons"] },
];
// How long a card and its picture stand, the first time and the second.
const FIRST = [[2.9, 0], [2.1, 3.5], [2.1, 3.1], [1.6, 2.7], [1.6, 3.1], [1.9, 2.9], [2.0, 3.2], [2.1, 3.3]];
const AGAIN = [[2.6, 0], [1.9, 2.4], [1.9, 2.3], [1.6, 2.2], [1.5, 2.5], [2.0, 2.3], [1.9, 2.6], [1.9, 2.8]];
const BEGIN = 1.2, BETWEEN = 2.6, LAST = ["Only the cards were changed,", "and the organist was told."];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); };
const hash = (a, b = 0) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// The running order: what, which, from, to, first or second time.
const REEL = []; { let t = BEGIN; [FIRST, AGAIN].forEach((times, pass) => { times.forEach(([card, shot], i) => { REEL.push({ card: i, pass, from: t, to: t += card }); if (shot) REEL.push({ shot: i, pass, from: t, to: t += shot }); }); REEL.push({ end: pass, pass, from: t, to: t += pass ? 7.2 : BETWEEN }); }); }
const END = REEL.at(-1).to;

// ---- Scissors: everything is a black shape on a lit table, 1440 by 1080 ----
const W = 1440, H = 1080, table = () => { const g = document.createElement("canvas").getContext("2d"); g.canvas.width = W; g.canvas.height = H; g.lineCap = g.lineJoin = "round"; return g; };
const back = table(), front = table(), card = table();
// A smooth outline through points; a point with a third number is a corner.
function shape(g, pts, fill = true) {
  const n = pts.length; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) { const a = pts[(i - 1 + n) % n], b = pts[i], c = pts[(i + 1) % n], d = pts[(i + 2) % n], k = .17, u = b[2] ? 0 : k, v = c[2] ? 0 : k; g.bezierCurveTo(b[0] + (c[0] - a[0]) * u, b[1] + (c[1] - a[1]) * u, c[0] - (d[0] - b[0]) * v, c[1] - (d[1] - b[1]) * v, c[0], c[1]); }
  g.closePath(); if (fill) g.fill();
}
const cut = (g, draw) => { g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = g.strokeStyle = "#000"; draw(); g.restore(); };
// A limb hangs from a pin and turns about it: 0 is down, forward is more. Returns its other end.
function limb(g, x, y, a, long, w0, w1, belly = .1) {
  g.save(); g.translate(x, y); g.rotate(-a); shape(g, [[-w0, 0], [-w0 * .86 - long * belly * .3, long * .35], [-w1, long], [0, long + w1 * .9], [w1, long], [w0 * .9 + long * belly * .4, long * .32], [w0, 0], [0, -w0 * .95]]); g.restore(); return [x + Math.sin(a) * long, y + Math.cos(a) * long];
}
const at = (g, x, y, a, s, draw) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, Math.abs(s)); draw(); g.restore(); };

// ---- The three puppets, each looks to the right ----
function shoe(g, x, y, a) { at(g, x, y, a, 1, () => shape(g, [[-9, -12], [-13, 6], [-12, 17, 1], [-3, 17, 1], [0, 12], [12, 14], [20, 17, 1], [44, 17, 1], [47, 10], [34, 3], [16, -2], [9, -12]])); }
// Him: thin, tails, a hat, a long nose.
function him(g, x, y, s, p) {
  at(g, x, y, 0, s, () => {
    const lean = p.lean ?? 0, neck = [Math.sin(lean) * 128, -Math.cos(lean) * 128], sh = [Math.sin(lean) * 112, -Math.cos(lean) * 112];
    const arm = ([a, b], hold) => { const e = limb(g, sh[0], sh[1], a, 66, 13, 9), h = limb(g, e[0], e[1], b, 60, 9.5, 6.5, .06); at(g, h[0], h[1], -b, 1, () => { shape(g, [[-10, -9, 1], [-11, 3, 1], [11, 3, 1], [10, -9, 1]]); for (const [u, l, w] of [[-.34, 21, 3], [-.10, 25, 3.2], [.12, 24, 3], [.42, 19, 2.8]]) limb(g, 0, 6, u * (hold ? .35 : 1), l, 5, w * .75, 0); limb(g, 4, 4, .95, 15, 4, 2.6, 0); }); return h; };
    const leg = ([a, b, f]) => { const k = limb(g, 0, 0, a, 88, 18, 11), h = limb(g, k[0], k[1], b, 88, 11.5, 8.5, .05); at(g, h[0], h[1], -b, 1, () => shape(g, [[-10, -22, 1], [-14, 3, 1], [14, 3, 1], [10, -22, 1]])); shoe(g, h[0], h[1] + 4, f ?? 0); return h; };
    const out = {}; out.hand2 = arm(p.arm2, p.hold); leg(p.leg2);
    // Tails swing behind.
    const tail = p.tail ?? .3; at(g, 0, 0, lean, 1, () => { shape(g, [[-22, -118], [-30, -70], [-24, -20], [-20 - 62 * Math.sin(tail), 92 * Math.cos(tail) + 20, 1], [-8 - 50 * Math.sin(tail), 104 * Math.cos(tail) + 12, 1], [6, 24], [22, 10], [26, -40], [30, -82], [20, -120], [0, -128]]); shape(g, [[-20, -30], [-30 - 92 * Math.sin(tail + .12), 80 * Math.cos(tail + .12) + 22, 1], [-16 - 82 * Math.sin(tail + .1), 100 * Math.cos(tail + .1) + 8, 1], [4, 10]]); });
    leg(p.leg1);
    cut(g, () => { at(g, 0, 0, lean, 1, () => { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(17 + i * -1, -84 + i * 25, 3.1, 0, 7); g.fill(); } shape(g, [[9, -120, 1], [22, -96, 1], [15, -92, 1], [2, -116, 1]]); }); });
    // Head: nose first.
    at(g, neck[0], neck[1], lean * .5 + (p.nod ?? 0), 1, () => {
      shape(g, [[-9, 8, 1], [-10, -16], [-24, -34], [-24, -58], [-6, -74], [16, -72], [25, -58], [25, -49, 1], [54, -36], [56, -31], [31, -31, 1], [33, -25], [29, -21, 1], [32, -16], [27, -13], [28, -3], [18, 1], [8, -6], [10, 10, 1]]);
      shape(g, [[-13, 12, 1], [-15, -8, 1], [6, -4], [15, -9, 1], [12, 14, 1]]);  // collar
      shape(g, [[-23, -34], [-30, -22], [-22, -16, 1], [-15, -30]]);
      cut(g, () => { shape(g, [[14, -50], [21, -53], [24, -49], [18, -46]]); });
      if (!p.bare) at(g, 0, -62, p.hat ?? 0, 1, () => { shape(g, [[-46, 0], [-30, 7], [28, 7], [48, -2], [28, -4, 1], [31, -34], [14, -50], [-12, -50], [-28, -34], [-26, -3, 1]]); cut(g, () => shape(g, [[-25, -13, 1], [28, -13, 1], [28.5, -8, 1], [-25, -8, 1]])); });
    });
    out.hand1 = arm(p.arm1, p.hold); out.neck = neck; if (p.bare) at(g, out.hand1[0] + Math.sin(p.arm1[1]) * 22, out.hand1[1] + Math.cos(p.arm1[1]) * 22, p.hatAt ?? 2.6, 1, () => { shape(g, [[-46, 0], [-30, 7], [28, 7], [48, -2], [28, -4, 1], [31, -34], [14, -50], [-12, -50], [-28, -34], [-26, -3, 1]]); }); p.out?.(out);
  });
}
// Lace: rows of small holes along a line.
const lace = (g, x0, y0, x1, y1, n, r) => { for (let i = 0; i < n; i++) { const p = (i + .5) / n, x = mix(x0, x1, p), y = mix(y0, y1, p); g.beginPath(); g.ellipse(x, y, r * .62, r, Math.atan2(y1 - y0, x1 - x0), 0, 7); g.fill(); } };
// Her: hair up, a comb, a gown of lace. Origin at the waist.
function her(g, x, y, s, p) {
  at(g, x, y, 0, s, () => {
    const lean = p.lean ?? 0, sh = [Math.sin(lean) * 92, -Math.cos(lean) * 92], neck = [Math.sin(lean) * 106 + 4, -Math.cos(lean) * 106];
    const arm = ([a, b, c], fingers) => { const e = limb(g, sh[0], sh[1], a, 62, 14, 8.5), h = limb(g, e[0], e[1], b, 58, 9, 5); at(g, (sh[0] + e[0]) / 2, (sh[1] + e[1]) / 2, -a, 1, () => shape(g, [[-15, -26], [-25, 6], [-18, 26, 1], [18, 26, 1], [24, 4], [15, -26]])); at(g, h[0], h[1], -(c ?? b), 1, () => { shape(g, [[-6, -4], [-7, 11], [7, 11], [6, -4]]); (fingers ?? [1, 1, 1, 1]).forEach((f, i) => f > .02 && limb(g, -5.4 + i * 3.6, 9, (i - 1.5) * .15, 4 + 19 * f, 2.6, 1.7, 0)); limb(g, 5, 2, .9, 14, 3, 2, 0); }); return h; };
    const h2 = arm(p.arm2, p.count2);
    at(g, 0, 0, lean, 1, () => { shape(g, [[-17, 0], [-23, -44], [-19, -84], [-6, -100], [9, -100], [21, -82], [33, -58], [24, -34], [17, 0]]); });
    shape(g, [[-17, -8], [-40, 60], [-92, 150], [-150, 330, 1], [150, 330, 1], [94, 150], [42, 60], [17, -8]]);
    cut(g, () => { for (let r = 0; r < 7; r++) { const yy = 38 + r * 36, w = 26 + yy * .40; for (let i = 0; i < 5 + r; i++) { const u = (i + .5) / (5 + r) * 2 - 1; at(g, u * w, yy + 9 * Math.abs(u), u * .4, 1, () => { g.beginPath(); g.ellipse(0, 0, 3.4, 8.5, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, 15, 1.9, 0, 7); g.fill(); }); } } at(g, 0, 0, lean, 1, () => { lace(g, -16, -8, 16, -8, 7, 2.6); lace(g, 6, -92, 24, -64, 6, 2.4); }); });
    at(g, neck[0], neck[1], lean * .4 + (p.nod ?? 0), 1, () => {
      shape(g, [[-7, 12, 1], [-6, -10], [-13, -24], [-18, -44], [-8, -62], [12, -64], [22, -52], [23, -43], [33, -33], [32, -30], [25, -28, 1], [28, -23], [24, -20, 1], [26, -16], [20, -7], [10, -6], [7, 12, 1]]);
      shape(g, [[20, -58], [6, -70], [-10, -76], [-20, -92], [-38, -92], [-46, -76], [-38, -62], [-34, -44], [-22, -32], [-12, -36], [-4, -50], [14, -54]]);
      shape(g, [[-28, -86], [-46, -128], [-22, -122], [-8, -128], [-14, -82]]); cut(g, () => { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(-38 + i * 6.2, -114 + Math.abs(i - 2) * -1.4, 1.7, 5.5, (i - 2) * .16, 0, 7); g.fill(); } g.lineWidth = 2.2; for (const [r, a] of [[9, 0], [16, .5]]) { g.beginPath(); g.arc(-28, -75, r, 1.1 + a, 5 + a); g.stroke(); } shape(g, [[12, -45], [18, -48], [21, -44], [16, -42]]); });
      limb(g, -8, -26, 0, 9, 1.2, 1, 0); shape(g, [[-8, -16], [-13, -7], [-8, 2], [-3, -7]]); limb(g, -16, -50, -.25 + (p.curl ?? 0), 34, 3.6, 1.4, 0);
    });
    const h1 = arm(p.arm1, p.count); p.out?.({ h1, h2, neck });
  });
}
// The law: a spike, a moustache, a stomach.
function law(g, x, y, s, p) {
  at(g, x, y, 0, s, () => {
    const arm = ([a, b], hold) => { const e = limb(g, 0, -106, a, 54, 17, 12), h = limb(g, e[0], e[1], b, 46, 12, 9); at(g, h[0], h[1], -b, 1, () => { shape(g, [[-14, -10, 1], [-15, 4, 1], [15, 4, 1], [14, -10, 1]]); shape(g, [[-9, 2], [-11, 18], [0, 25], [11, 18], [9, 2]]); limb(g, 6, 6, .8, 15, 4.5, 3, 0); }); return h; };
    const leg = ([a, b, f]) => { const k = limb(g, 0, 0, a, 58, 22, 14), h = limb(g, k[0], k[1], b, 58, 14, 11); at(g, h[0], h[1], -b, 1, () => shape(g, [[-14, -34, 1], [-13, 6, 1], [13, 6, 1], [16, -34, 1]])); shoe(g, h[0], h[1] + 4, f); };
    arm(p.arm2); leg(p.leg2);
    at(g, -16, -10, .9 + (p.sabre ?? 0), 1, () => { shape(g, [[-4, -14, 1], [4, -14, 1], [8, 60], [1, 150, 1], [-3, 148, 1], [-4, 60]]); shape(g, [[-14, -12], [14, -12], [12, -6], [-14, -6]]); g.lineWidth = 4; g.beginPath(); g.arc(8, -24, 11, -1.4, 1.6); g.stroke(); });
    leg(p.leg1);
    at(g, 0, 0, p.lean ?? .1, 1, () => { shape(g, [[-26, 18, 1], [-32, -40], [-26, -104], [-6, -124], [16, -116], [38, -92], [62, -46], [52, -4], [30, 18, 1]]); cut(g, () => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(30 + 17 * Math.sin(.5 + i * .62), -94 + i * 22, 3.4, 0, 7); g.fill(); } shape(g, [[-31, -22, 1], [59, -26, 1], [58, -17, 1], [-31, -13, 1]]); });
      at(g, 4, -120, p.nod ?? 0, 1, () => { shape(g, [[-20, 8, 1], [-22, -30], [-16, -50], [20, -50], [28, -42], [40, -32], [38, -25], [27, -26, 1], [27, -8], [18, 8, 1]]); shape(g, [[22, -26], [44, -24], [62, -36], [56, -18], [34, -12], [18, -16]]); shape(g, [[20, -27], [2, -20], [-14, -30], [-10, -14], [8, -10], [24, -16]]); shape(g, [[-34, -34], [-26, -44, 1], [-26, -62], [-8, -82], [12, -80], [28, -60], [30, -46, 1], [46, -38], [28, -40], [-24, -40]]); shape(g, [[-6, -78, 1], [-3, -92], [1, -114, 1], [5, -92], [8, -78, 1]]); cut(g, () => { at(g, 12, -60, 0, 1, () => { g.beginPath(); for (let i = 0; i < 16; i++) { const r = i % 2 ? 4 : 10, a = i / 16 * 6.283; g[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); } g.closePath(); g.fill(); }); }); if (p.whistle) { shape(g, [[34, -15, 1], [56, -17, 1], [58, -4], [48, 1], [42, -6], [34, -8, 1]]); } });
    });
    arm(p.arm1);
  });
}
function dog(g, x, y, s, run, bark) {
  at(g, x, y, 0, s, () => {
    const legs = [[-74, 0], [-62, .5], [58, .25], [70, .75]]; legs.forEach(([u, o], i) => { const a = Math.sin((run + o) * 6.2832) * .75, k = limb(g, u, 8, a, 18, 9, 6), h = limb(g, k[0], k[1], a - (i < 2 ? -.4 : .3) * (1 + Math.cos((run + o) * 6.2832)) * .7, 16, 5.5, 4); shape(g, [[h[0] - 5, h[1] - 3], [h[0] - 4, h[1] + 5], [h[0] + 12, h[1] + 5], [h[0] + 6, h[1] - 4]]); });
    shape(g, [[-96, -8], [-84, -24], [-20, -20], [50, -28], [84, -22], [90, 0], [70, 18], [10, 12], [-70, 18], [-92, 8]]); limb(g, -90, -10, -2.3 + Math.sin(run * 12.6) * .3, 56, 6, 2, 0);
    at(g, 84, -20, bark ? -.35 : 0, 1, () => { shape(g, [[-14, 12], [-4, -18], [14, -38], [32, -38], [44, -28], [74, -20], [78, -12], [70, -8], [40, -8, 1], [66, bark ? 8 : -4], [62, bark ? 14 : 1], [34, 4], [14, 20]]); shape(g, [[14, -36], [2, -28], [-8 - (bark ? 12 : 0), 2], [4 - (bark ? 8 : 0), 12], [18, -6], [24, -28]]); cut(g, () => { g.beginPath(); g.arc(34, -27, 2.6, 0, 7); g.fill(); }); }); cut(g, () => shape(g, [[74, -28, 1], [80, -27, 1], [84, 6, 1], [78, 8, 1]]));
  });
}

// ---- The town: tissue paper behind, black paper in front ----
const grey = (v) => { const k = Math.round(255 * v); return `rgb(${k},${k},${k})`; };
function glow(g, x, y, r, inner, outer) { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, grey(inner)); f.addColorStop(1, grey(outer)); g.fillStyle = f; g.fillRect(0, 0, W, H); }
function roofs(g, seed, base, tall, v, x0 = -60, x1 = W + 60) {
  g.fillStyle = grey(v); let x = x0, i = 0; while (x < x1) { const w = 70 + 120 * hash(seed, i), h = tall * (.45 + .55 * hash(seed + 1, i)), y = base - h, kind = Math.floor(hash(seed + 2, i) * 4); g.beginPath(); g.moveTo(x, H); g.lineTo(x, y); if (kind === 0) { g.lineTo(x + w / 2, y - w * .75); } else if (kind === 1) { for (let k = 0; k < 4; k++) { g.lineTo(x + w * k / 8, y - k * 20); g.lineTo(x + w * (k + 1) / 8, y - k * 20); } for (let k = 3; k >= 0; k--) { g.lineTo(x + w - w * (k + 1) / 8, y - k * 20); g.lineTo(x + w - w * k / 8, y - k * 20); } } else if (kind === 2) { g.lineTo(x + w * .3, y - 20); g.quadraticCurveTo(x + w * .2, y - 78, x + w * .5, y - 100); g.lineTo(x + w * .5, y - 150); g.lineTo(x + w * .52, y - 100); g.quadraticCurveTo(x + w * .8, y - 78, x + w * .7, y - 20); } else { g.lineTo(x + w * .2, y - w * .5); g.lineTo(x + w * .8, y - w * .5); } g.lineTo(x + w, y); g.lineTo(x + w, H); g.fill(); if (kind !== 2) g.fillRect(x + w * .68, y - w * .55, 13, 44); x += w * .96; i++; }
}
const lamplit = (g, x, y, r) => { const f = g.createRadialGradient(x, y, r * .3, x, y, r); f.addColorStop(0, "#fff"); f.addColorStop(.7, "#fff"); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
// A tree of scissors work: every twig ends in leaves.
function tree(g, x, y, a, long, thick, depth, seed, sway) {
  const n = 8; let px = x, py = y, b = a; for (let i = 0; i < n; i++) { b += (hash(seed, i) - .5) * .30; const nx = px + Math.sin(b) * long / n, ny = py - Math.cos(b) * long / n; g.lineWidth = thick * (1 - i / n * .45); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (depth < 3 && i > 1 && hash(seed + 9, i) < (depth === 0 ? .85 : .7)) tree(g, px, py, b + (i % 2 ? 1 : -1) * (.55 + .5 * hash(seed + 3, i)) + sway, long * (.52 + .2 * hash(seed + 4, i)), thick * .48, depth + 1, seed * 7 + i * 13 + depth, sway); }
  if (depth >= 1) for (let i = 0; i < (depth === 3 ? 9 : 5); i++) { const u = i / 9, lx = mix(px, x, u * .9), ly = mix(py, y, u * .9); at(g, lx, ly, b + (i % 2 ? 1 : -1) * (.8 + .4 * hash(seed, i + 40)) + sway * 2, .8 + .6 * hash(seed, i + 20), () => { shape(g, [[0, 2, 1], [-7, -13], [0, -34, 1], [7, -13]]); }); }
}
const stars = (g, n, seed, v) => { g.fillStyle = grey(v); for (let i = 0; i < n; i++) at(g, hash(seed, i) * W, hash(seed + 1, i) * 520, hash(seed + 2, i), .5 + hash(seed + 3, i) * .8, () => { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 3 : 9; g[k ? "lineTo" : "moveTo"](Math.sin(k * .6283) * r, Math.cos(k * .6283) * r); } g.closePath(); g.fill(); }); };
function moon(g, x, y, r, v = 1) { const f = g.createRadialGradient(x, y, r * .9, x, y, r * 2.6); f.addColorStop(0, `rgba(255,255,255,${.40 * v})`); f.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H); g.fillStyle = grey(v); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
// The house she lives in: timber, tiles, a window to climb to. Black paper; light shines through what is cut out.
function house(g, x, w, top, win, lit) {
  g.fillStyle = "#000"; shape(g, [[x, H + 20, 1], [x, top, 1], [x - 46, top, 1], [x + 40, top - 150, 1], [x + w + 40, top - 150, 1], [x + w + 80, top, 1], [x + w + 40, H + 20, 1]]); g.fillRect(x + w * .55, top - 240, 46, 120); g.fillRect(x + w * .55 - 8, top - 250, 62, 16);
  cut(g, () => { for (let r = 0; r < 6; r++) for (let i = 0; i < Math.ceil(w / 30) + 4; i++) { const yy = top - 14 - r * 23, xx = x - 30 + r * 13 + i * 30 + (r % 2) * 15; if (xx > x + w + 60) continue; g.lineWidth = 1.8; g.globalAlpha = .55; g.beginPath(); g.arc(xx, yy - 6, 13, .3, Math.PI - .3); g.stroke(); } g.globalAlpha = .42; g.lineWidth = 3; for (const [a, b, c, d] of [[20, 40, w - 10, 40], [20, 330, w - 10, 330], [22, 40, 22, 330], [22, 330, 96, 190], [w - 24, 330, w - 90, 200]]) { g.beginPath(); g.moveTo(x + a, top + b); g.lineTo(x + c, top + d); g.stroke(); } g.globalAlpha = 1; const [wx, wy, ww, wh] = win; g.globalAlpha = lit; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx, wy + ww / 2); g.arc(wx + ww / 2, wy + ww / 2, ww / 2, Math.PI, 0); g.lineTo(wx + ww, wy + wh); g.closePath(); g.fill(); });
  const [wx, wy, ww, wh] = win; g.fillStyle = "#000"; g.fillRect(wx - 16, wy + wh, ww + 32, 13); for (let i = 0; i < 7; i++) { const bx = wx - 4 + i * (ww + 8) / 6; at(g, bx, wy + wh, (hash(i, 77) - .5) * .7, .75 + .3 * hash(i, 78), () => { limb(g, 0, 2, Math.PI, 26, 1.6, 1.2, 0); for (let k = 0; k < 5; k++) at(g, 0, -30, k * 1.2566, .42, () => shape(g, [[0, 0, 1], [-10, -16], [0, -30], [10, -16]])); }); }
}
function ladder(g, x0, y0, x1, y1, wide, n) { const l = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x1 - x0, y0 - y1); at(g, x0, y0, a, 1, () => { g.lineWidth = 8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * wide / 2, 0); g.lineTo(s * wide / 2 * .8, -l); g.stroke(); } g.lineWidth = 5.5; for (let i = 0; i < n; i++) { const p = (i + .6) / n; g.beginPath(); g.moveTo(-wide / 2, -l * p); g.lineTo(wide / 2, -l * p); g.stroke(); } }); }
const frame = (g, seed) => { g.fillStyle = "#000"; for (const [x, y, a, s] of [[-10, H + 10, .5, 1.1], [W + 10, H + 10, -.5, 1.1]]) for (let i = 0; i < 9; i++) at(g, x + (x < 100 ? 1 : -1) * i * 26, y + 6, (x < 100 ? 1 : -1) * (.15 + .5 * hash(seed, i)) * .8, s, () => { const l = 70 + 120 * hash(seed + 5, i); shape(g, [[-4, 0, 1], [-3, -l * .5], [12, -l, 1], [6, -l * .5], [5, 0, 1]]); }); };

// ---- The seven pictures. p runs from 0 to 1, however long the picture stands; k counts the puppets' moves ----
const step = (q, wide = .5) => { const s = Math.sin(q * 6.2832), c = Math.cos(q * 6.2832), up = Math.max(0, c); return [s * wide + .12, s * wide - .16 - up * .85, -up * .25 + (s < -.6 ? .5 : 0)]; };
const SCENES = {
  1: { tint: 0, back(g) { glow(g, 420, 330, 1050, .92, .30); stars(g, 26, 5, 1); moon(g, 380, 300, 118); roofs(g, 11, 760, 270, .46); roofs(g, 23, 870, 210, .24); g.fillStyle = grey(.13); g.fillRect(0, 930, W, 200); lamplit(g, 1180, 610, 165); },
    front(g, p) { house(g, 1010, 420, 400, [1105, 520, 150, 190], .95); g.fillStyle = g.strokeStyle = "#000"; tree(g, -70, 60, 1.62, 430, 26, 0, 4, 0); g.fillRect(0, 985, W, 100); for (let i = 0; i < 15; i++) { cut(g, () => { g.globalAlpha = .22; g.lineWidth = 2.5; g.beginPath(); g.arc(i * 104 + 30, 1040, 44, 3.5, 5.9); g.stroke(); }); }
      dog(g, 890, 953, .62, 0, false); const q = p * 2.6, x = mix(-120, 640, p), bob = Math.abs(Math.sin(q * 6.2832)) * 7; ladder(g, x - 330, 690 - bob + 9 * Math.sin(q * 6.28), x + 330, 664 - bob - 9 * Math.sin(q * 6.28), 58, 13); him(g, x, 792 - bob, 1.08, { lean: .20, tail: .35 + .12 * Math.sin(q * 6.28), leg1: step(q), leg2: step(q + .5), arm1: [.35, 2.75], arm2: [.9, 2.5], hold: true, nod: -.06 }); } },
  2: { tint: 0, back(g) { glow(g, 300, 420, 1050, .92, .28); stars(g, 18, 9, 1); moon(g, 250, 330, 150); roofs(g, 31, 960, 300, .40); roofs(g, 37, 1050, 200, .22); lamplit(g, 1125, 470, 235); },
    front(g, p) { house(g, 860, 700, 60, [1010, 330, 230, 290], .95); g.fillStyle = g.strokeStyle = "#000"; const wob = Math.sin(p * 21) * 9 * (1 - p); ladder(g, 560, 1090, 980 + wob * .3, 380, 78, 13); const c = p * 3.4, k = c % 1, up = mix(0, 1, p), X = mix(640, 842, up) + wob * .5, Y = mix(900, 560, up) - Math.abs(Math.sin(c * 3.1416)) * 10, a = Math.sin(c * 3.1416 * 2 / 2) ; const s = Math.sin(c * Math.PI); him(g, X - 40, Y, 1.02, { lean: .34, tail: -.12 + .12 * Math.sin(c * 6.28), leg1: [1.05 + .45 * s, -.10 + .15 * s, -.1], leg2: [1.05 - .45 * s, -.1 - .15 * s, -.1], arm1: [2.05 + .35 * s, 2.35], arm2: [2.05 - .35 * s, 2.35], hold: true, nod: -.35 }); tree(g, -30, 1130, .20, 330, 30, 0, 8, 0); frame(g, 3); } },
  3: { tint: 1, back(g) { glow(g, 900, 420, 900, .86, .40); g.fillStyle = grey(.55); for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) at(g, i * 170 + (j % 2) * 85, j * 140 + 60, 0, .9, () => { for (let k = 0; k < 6; k++) at(g, 0, 0, k * 1.0472, .5, () => shape(g, [[0, -6, 1], [-12, -30], [0, -56, 1], [12, -30]])); }); arch(g, () => { g.fillStyle = grey(.46); g.fillRect(0, 0, W, H); stars(g, 40, 61, .9); g.fillStyle = grey(1); g.beginPath(); g.arc(470, 400, 62, 0, 7); g.fill(); }); },
    front(g, p) { g.lineWidth = 26; g.strokeStyle = "#000"; arch(g); g.stroke(); g.lineWidth = 8; g.beginPath(); g.arc(400, 480, 212, Math.PI, 0); g.stroke(); curtains(g); g.fillStyle = g.strokeStyle = "#000"; const seen = soft(p / .16), wave = Math.sin(p * 26) * .12 * soft((p - .3) / .1);
      her(g, 1010, 700, -1.55, { lean: -.04 - .05 * seen, arm1: [mix(.3, .95, seen), mix(.6, 1.55, seen), 1.7 + wave], arm2: [mix(.4, 2.3, seen), mix(.8, 2.75, seen) + wave, 2.8 + wave * 2], nod: .04, curl: .1 * Math.sin(p * 9) });
      const rise = soft((p - .12) / .2), tip = soft((p - .42) / .10); ladder(g, 470, 1130, 545, 560, 92, 9); him(g, 400, mix(1300, 1020, rise), 1.55, { lean: .10 - .06 * tip, leg1: [0, 0, 0], leg2: [0, 0, 0], arm1: tip > .02 ? [mix(1.1, 2.0, tip), mix(1.6, 2.95, tip)] : [1.1, 1.5], arm2: [1.15, 1.5], bare: tip > .02, hatAt: mix(3.0, 2.4, tip), hold: true, nod: -.08 }); sill(g); } },
  4: { tint: 2, back(g) { glow(g, 720, 480, 860, 1, .34); }, front(g, p) { hands(g, p); } },
  5: { tint: 0, back(g) { glow(g, 900, 380, 1000, .80, .30); stars(g, 20, 14, .95); }, run: [[41, 800, 300, .42, 300], [47, 910, 240, .22, 620]],
    front(g, p, k) { g.fillStyle = "#000"; g.fillRect(0, 960, W, 130); for (let i = 0; i < 4; i++) { const x = ((i * 560 - p * 1500) % 2240 + 2240) % 2240 - 300; lamp(g, x, 965); } const q = p * 6.2, b = Math.abs(Math.sin(q * 6.2832)) * 16; law(g, 640, 800 - b, 1.32, { lean: .22, leg1: big(q), leg2: big(q + .5), arm1: [2.3 + .25 * Math.sin(q * 6.28), 2.8 + .3 * Math.sin(q * 6.28 + 1)], arm2: [-.7 + .6 * Math.sin(q * 6.28), .5 + .6 * Math.sin(q * 6.28)], sabre: .3 * Math.sin(q * 6.28), whistle: true, nod: -.10 }); dog(g, 1060, 905 - Math.abs(Math.sin(q * 6.28 + 1)) * 14, 1.0, q * 1.0, Math.sin(q * 12.6) > .2); } },
  6: { tint: 0, back(g) { glow(g, 760, 400, 950, .86, .26); stars(g, 22, 21, 1); moon(g, 800, 420, 285); }, run: [[53, 1010, 260, .34, 160]],
    front(g, p) { const J = [0, .32, .66, 1], n = Math.min(2, Math.floor(p * 3)), f = p * 3 - n, x = p * 2100; g.fillStyle = "#000"; g.save(); g.translate(-x, 0); for (let i = -1; i < 6; i++) ridge(g, i * 700 - 310, 830 + 34 * ((i + 6) % 2), i); g.restore(); const jump = clamp((f - .20) / .66), air = jump > 0 && jump < 1, y0 = 830 + 34 * ((n + 1) % 2), y1 = 830 + 34 * (n % 2), ground = mix(y0, y1, soft(jump)), y = ground - 190 - (air ? Math.sin(jump * Math.PI) * 190 : 0) , q = p * 9; const legs = air ? [[1.15, .75, -.2], [-.75, -1.15, .5]] : [big(q), big(q + .5)]; him(g, 620, y, 1.05, { lean: .28, tail: 1.15 + .25 * Math.sin(p * 40), leg1: legs[0], leg2: legs[1], arm1: air ? [2.2, 2.5] : [.9 + .5 * Math.sin(q * 6.28), 1.8], arm2: air ? [-1.2, -1.5] : [-.5 - .5 * Math.sin(q * 6.28), .5], hold: false, nod: -.12, hat: air ? -.35 * Math.sin(jump * 3.14) : 0, out: (o) => pearls(g, o.hand2[0], o.hand2[1], p) }); } },
  7: { tint: 1, back(g) { glow(g, 620, 430, 980, 1, .30); g.fillStyle = grey(.62); }, front(g, p) { room(g, p); } },
};
const big = (q) => { const s = Math.sin(q * 6.2832), c = Math.cos(q * 6.2832); return [s * .95 + .25, s * .75 - .55 - Math.max(0, c) * 1.0, s < 0 ? .5 : -.2]; };
function lamp(g, x, y) { g.fillStyle = "#000"; g.fillRect(x - 6, y - 430, 12, 430); shape(g, [[x - 24, y, 1], [x - 10, y - 60], [x + 10, y - 60], [x + 24, y, 1]]); shape(g, [[x - 14, y - 430, 1], [x - 34, y - 510, 1], [x + 34, y - 510, 1], [x + 14, y - 430, 1]]); shape(g, [[x - 42, y - 510, 1], [x - 10, y - 548], [x, y - 570, 1], [x + 10, y - 548], [x + 42, y - 510, 1]]); cut(g, () => { shape(g, [[x - 9, y - 438, 1], [x - 24, y - 502, 1], [x - 4, y - 502, 1], [x - 3, y - 438, 1]]); shape(g, [[x + 9, y - 438, 1], [x + 24, y - 502, 1], [x + 4, y - 502, 1], [x + 3, y - 438, 1]]); }); g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 26, y - 400, 22, 0, 7); g.stroke(); g.beginPath(); g.arc(x + s * 26, y - 400, 9, 0, 7); g.stroke(); } }
function ridge(g, x, y, i) { shape(g, [[x, H + 20, 1], [x, y + 120, 1], [x + 40, y, 1], [x + 560, y, 1], [x + 600, y + 120, 1], [x + 600, H + 20, 1]]); g.fillRect(x + 430, y - 84, 44, 90); g.fillRect(x + 422, y - 92, 60, 14); if (i % 2) at(g, x + 526, y - 6, 0, .9, () => { shape(g, [[-20, 6, 1], [-24, -20], [-12, -44], [-14, -62], [-16, -80, 1], [-6, -72], [4, -72], [14, -80, 1], [14, -58], [18, -36], [26, 6, 1]]); limb(g, 22, 2, 2.1, 46, 5, 2.5, 0); }); cut(g, () => { g.globalAlpha = .34; g.lineWidth = 2.4; for (let r = 0; r < 9; r++) for (let k = 0; k < 19; k++) { const xx = x + 36 + k * 31 + (r % 2) * 15, yy = y + 14 + r * 25; if (xx > x + 575) continue; g.beginPath(); g.arc(xx, yy - 5, 14, .3, Math.PI - .3); g.stroke(); } }); }
function curtains(g) { g.fillStyle = "#000"; g.fillRect(0, 0, W, 74); for (const s of [0, 1]) { g.save(); if (s) { g.translate(W, 0); g.scale(-1, 1); } shape(g, [[-20, -20, 1], [430, -20, 1], [400, 120], [280, 330], [150, 470], [96, 560], [130, 700], [150, 1100, 1], [-20, 1100, 1]]); shape(g, [[60, 540], [160, 520], [150, 585], [60, 590]]); cut(g, () => { g.globalAlpha = .9; for (let i = 0; i < 17; i++) { const p = i / 17, x = mix(388, 104, p ** .8), y = mix(100, 540, p); at(g, x - 24, y, -.75, 1, () => { g.beginPath(); g.ellipse(0, 0, 5, 13, 0, 0, 7); g.fill(); g.beginPath(); g.arc(-24, 0, 3.4, 0, 7); g.fill(); }); } g.globalAlpha = .5; g.lineWidth = 3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(30 + i * 52, 80); g.quadraticCurveTo(20 + i * 46, 360, 40 + i * 16, 520); g.stroke(); g.beginPath(); g.moveTo(40 + i * 16, 610); g.quadraticCurveTo(30 + i * 22, 760, 14 + i * 24, 1080); g.stroke(); } }); g.restore(); } g.fillStyle = "#000"; for (let i = 0; i < 19; i++) at(g, i * 80, 70, 0, 1, () => { shape(g, [[-44, -8, 1], [-34, 34], [0, 58], [34, 34], [44, -8, 1]]); cut(g, () => { g.beginPath(); g.arc(0, 26, 8, 0, 7); g.fill(); for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(k * 20, 8, 3.6, 0, 7); g.fill(); } }); limb(g, 0, 58, 0, 14, 3, 5, 0); }); }
function arch(g, inside) { g.save(); g.beginPath(); g.moveTo(190, 1000); g.lineTo(190, 480); g.arc(400, 480, 210, Math.PI, 0); g.lineTo(610, 1000); if (inside) { g.clip(); inside(); } g.restore(); }
function sill(g) { g.fillStyle = "#000"; g.fillRect(0, 985, W, 100); cut(g, () => { lace(g, 160, 1022, W - 160, 1022, 46, 7); }); }
function pearls(g, x, y, p) { g.fillStyle = "#000"; for (let i = 0; i < 26; i++) { const u = i / 25; g.beginPath(); g.arc(x - 12 - u * 150, y + 4 + Math.sin(u * 5 - p * 40) * 18 * u + u * 14, 6.4, 0, 7); g.fill(); } }
// Two hands and a string of pearls. Who gives it to whom, nobody can say.
function hands(g, p) {
  const pull = Math.sin(p * 6.2) * 16, L = [470 + pull, 420 + Math.sin(p * 5) * 8], R = [970 + pull * .7, 390 + Math.sin(p * 4 + 1) * 8]; g.fillStyle = "#000";
  const hand = (x, y, flip, draw) => { g.save(); g.translate(x, y); g.scale(flip, 1); draw(); g.restore(); };
  // His: from the left, with a cuff and a button.
  hand(L[0], L[1], 1, () => { shape(g, [[-520, -50, 1], [-230, -78, 1], [-222, 96, 1], [-520, 150, 1]]); shape(g, [[-236, -62, 1], [-168, -58, 1], [-164, 74, 1], [-230, 82, 1]]); cut(g, () => { g.lineWidth = 5; g.beginPath(); g.moveTo(-226, -70); g.lineTo(-218, 88); g.stroke(); for (const y of [-26, 14, 54]) { g.beginPath(); g.arc(-252, y, 8, 0, 7); g.fill(); } }); shape(g, [[-176, -38], [-120, -56], [-56, -50], [-16, -24], [-10, 14], [-40, 48], [-110, 58], [-176, 46]]); const w = Math.sin(p * 7) * .06; for (const [x, y, a, l1, b, l2, w0] of [[-34, -34, 1.35, 74, .55, 58, 17], [-24, -14, 1.12, 78, .35, 60, 17], [-26, 10, .95, 70, .15, 54, 16], [-42, 30, .75, 56, .0, 42, 14]]) { const k = limb(g, x, y, a + w, l1, w0, w0 * .82, .03); limb(g, k[0], k[1], b + w * 2, l2, w0 * .82, w0 * .50, .02); } const t = limb(g, -110, -34, 2.02, 72, 21, 15); limb(g, t[0], t[1], 1.35, 56, 15, 9); });
  // Hers: lace, and longer nails.
  hand(R[0], R[1], -1, () => { shape(g, [[-520, -20, 1], [-250, -60, 1], [-206, -92], [-186, -70], [-196, -44], [-172, -26], [-190, 0], [-168, 20], [-188, 44], [-172, 66], [-198, 84], [-250, 60, 1], [-520, 120, 1]]); cut(g, () => { for (let r = 0; r < 4; r++) lace(g, -216 - r * 26, -58 + r * 4, -214 - r * 26, 66 - r * 3, 7, 7 - r); }); shape(g, [[-196, -26], [-130, -40], [-70, -38], [-26, -20], [-18, 10], [-46, 36], [-120, 38], [-196, 30]]); const w = Math.sin(p * 6 + 2) * .06; for (const [x, y, a, l1, b, l2, w0] of [[-40, -26, 1.62, 72, .95, 62, 12.5], [-30, -8, 1.32, 76, .62, 64, 12.5], [-32, 8, 1.08, 70, .40, 58, 12], [-46, 22, .84, 56, .20, 48, 10.5]]) { const k = limb(g, x, y, a + w, l1, w0, w0 * .8, .02), e = limb(g, k[0], k[1], b + w * 2, l2, w0 * .8, w0 * .42, .02); shape(g, [[e[0] - 5, e[1] - 4], [e[0] + Math.sin(b) * 22, e[1] + Math.cos(b) * 22, 1], [e[0] + 5, e[1] - 4]]); } const t = limb(g, -124, -24, 1.92, 62, 15, 11); limb(g, t[0], t[1], 1.25, 52, 11, 6); });
  const A = [L[0] + 92, L[1] + 84], B = [R[0] - 96, R[1] + 92], sag = 250 + Math.sin(p * 8) * 12, sw = Math.sin(p * 5.2) * 34; for (let i = 0; i <= 44; i++) { const u = i / 44, x = mix(A[0], B[0], u) + Math.sin(u * Math.PI) * sw, y = mix(A[1], B[1], u) + Math.sin(u * Math.PI) ** .8 * sag, r = 8 + 9 * Math.sin(u * Math.PI); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); cut(g, () => { g.beginPath(); g.arc(x - r * .28, y - r * .3, r * .30, 0, 7); g.fill(); }); }
  { const x = mix(A[0], B[0], .5) + sw, y = mix(A[1], B[1], .5) + sag + 46; at(g, x, y, -sw * .004, 1, () => { shape(g, [[0, -34], [-30, 0], [0, 46], [30, 0]]); cut(g, () => { shape(g, [[0, -16, 1], [-13, 2, 1], [0, 26, 1], [13, 2, 1]]); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 17, 0, 3.4, 0, 7); g.fill(); } }); }); }
  // An iris of lace round it.
  g.save(); g.beginPath(); g.rect(0, 0, W, H); g.moveTo(1220, 500); g.arc(720, 500, 500, 0, Math.PI * 2, true); g.fill("evenodd"); g.restore(); for (let i = 0; i < 48; i++) at(g, 720 + Math.sin(i * .1309) * 500, 500 + Math.cos(i * .1309) * 500, -i * .1309 + Math.PI, 1, () => { shape(g, [[-34, 8, 1], [-24, -22], [0, -40], [24, -22], [34, 8, 1]]); cut(g, () => { g.beginPath(); g.arc(0, -14, 7, 0, 7); g.fill(); }); });
}
// She sits by the clock with a lamp and something in front of her, and counts.
function room(g, p) {
  g.fillStyle = "#000"; const n = Math.min(4, Math.floor(p * 5.6)), f = (i) => i < n ? 1 : i === n ? soft((p * 5.6 - n) / .4) : 0;
  // A tall clock.
  at(g, 1010, 150, 0, .9, () => { shape(g, [[-120, 1100, 1], [-120, 960, 1], [-84, 930, 1], [-84, 430, 1], [-130, 410, 1], [-124, 180], [-70, 130], [0, 60, 1], [70, 130], [124, 180], [130, 410, 1], [84, 430, 1], [84, 930, 1], [120, 960, 1], [120, 1100, 1]]); cut(g, () => { g.beginPath(); g.arc(0, 280, 92, 0, 7); g.fill(); shape(g, [[-48, 480, 1], [48, 480, 1], [48, 890, 1], [-48, 890, 1]]); }); for (let i = 0; i < 12; i++) at(g, 0, 280, i * .5236, 1, () => g.fillRect(-3, -84, 6, i % 3 ? 11 : 20)); at(g, 0, 280, -1.047 + p * .1, 1, () => shape(g, [[-6, 8, 1], [0, -52, 1], [6, 8, 1]])); at(g, 0, 280, p * 1.2, 1, () => shape(g, [[-4, 10, 1], [0, -80, 1], [4, 10, 1]])); at(g, 0, 470, .16 * Math.sin(p * 18), 1, () => { g.fillRect(-3, 0, 6, 330); g.beginPath(); g.arc(0, 340, 34, 0, 7); g.fill(); }); });
  curtains(g); g.fillStyle = "#000"; g.fillRect(0, 960, W, 130); shape(g, [[150, 960, 1], [150, 905, 1], [850, 905, 1], [850, 960, 1]]); cut(g, () => lace(g, 190, 934, 815, 934, 29, 7));
  her(g, 430, 800, 1.6, { lean: .06, nod: .10 + .05 * Math.sin(p * 5.6 * 6.28), arm1: [.75, 2.55, 2.75], arm2: [.5, 1.35, 1.2], count: [f(0), f(1), f(2), f(3)], curl: .06 * Math.sin(p * 11) }); g.fillStyle = "#000"; g.fillRect(150, 905, 700, 190); cut(g, () => lace(g, 190, 934, 815, 934, 29, 7));
  // The lamp.
  at(g, 740, 905, 0, 1, () => { shape(g, [[-52, 0, 1], [-40, -18], [-10, -30], [-8, -80], [-34, -110], [-30, -140], [30, -140], [34, -110], [8, -80], [10, -30], [40, -18], [52, 0, 1]]); shape(g, [[-24, -140, 1], [-34, -190], [-16, -250], [-14, -290, 1], [14, -290, 1], [16, -250], [34, -190], [24, -140, 1]]); cut(g, () => { shape(g, [[-20, -146, 1], [-27, -190], [-11, -246], [11, -246], [27, -190], [20, -146, 1]]); }); at(g, 0, -150, .05 * Math.sin(p * 30), 1 + .05 * Math.sin(p * 41), () => shape(g, [[-9, 0], [-10, -22], [0, -62, 1], [10, -22], [9, 0]])); });
}

// ---- Cards: white letters in a border cut with scissors; the second time, strips of paper on them ----
const FACE = (size) => `700 ${size}px Cochin`;
function vine(g, x, y, a, long, seed) { at(g, x, y, a, 1, () => { g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60; g[i ? "lineTo" : "moveTo"](u * long, 13 * Math.sin(u * long / 34)); } g.stroke(); for (let i = 0; i < long / 27; i++) { const u = (i + .5) * 27, s = i % 2 ? 1 : -1; at(g, u, 13 * Math.sin(u / 34), s > 0 ? 2.5 : .65, .82 + .3 * hash(seed, i), () => shape(g, [[0, 0, 1], [-9, -16], [0, -40, 1], [9, -16]])); if (i % 4 === 1) { g.beginPath(); g.arc(u, 13 * Math.sin(u / 34) - s * 27, 5.5, 0, 7); g.fill(); } } }); }
// The words of a card, or none while `oc check` looks at what they cover.
const printed = (says, then) => { let seen = ""; stage.says((then ? says.replace(...then) : says).replaceAll("/", " "), () => { seen = says; }); return seen; };
function board(c, i, pass, strip, small) {
  const g = card; g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.fillStyle = g.strokeStyle = "#fff"; const m = 84; vine(g, m + 40, m, 0, W - 2 * m - 80, 3); vine(g, m + 40, H - m, 0, W - 2 * m - 80, 5); vine(g, m, m + 40, Math.PI / 2, H - 2 * m - 80, 7); vine(g, W - m, m + 40, Math.PI / 2, H - 2 * m - 80, 9);
  for (const [x, y, a] of [[m, m, 0], [W - m, m, 1.5708], [W - m, H - m, 3.1416], [m, H - m, 4.7124]]) at(g, x, y, a, 1, () => { for (let k = 0; k < 8; k++) at(g, 0, 0, k * .7854, .95, () => shape(g, [[0, -9, 1], [-11, -24], [0, -46, 1], [11, -24]])); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); });
  const lines = c.says.split("/"), size = (k) => c.big ? (k ? 78 : 150) : small ? 74 : 88, high = lines.reduce((s, _, k) => s + size(k) * 1.36, 0); let y = H / 2 - high / 2; g.textBaseline = "alphabetic"; g.fillStyle = "#f4f4f4";
  lines.forEach((line, k) => { const s = size(k); g.font = FACE(s); g.letterSpacing = `${s * (c.big && !k ? .06 : .012)}px`; y += s * 1.36; const w = g.measureText(line).width, x = W / 2 - w / 2; g.fillText(line, x, y - s * .38);
    if (strip > 0 && c.then && line.includes(c.then[0])) { const [old, fresh] = c.then, b = x + g.measureText(line.slice(0, line.indexOf(old))).width, ow = g.measureText(old).width, fw = g.measureText(fresh).width, wide = Math.max(ow, fw) + s * .30, cx = b + ow / 2, cy = y - s * .66; at(g, cx, cy, (hash(i, 61) - .5) * .05, 1, () => { g.fillStyle = "#e9e9e9"; const hw = wide / 2, hh = s * .56; g.beginPath(); for (let q = 0; q <= 12; q++) g[q ? "lineTo" : "moveTo"](mix(-hw, hw, q / 12), -hh + (hash(i, q) - .5) * 5); for (let q = 12; q >= 0; q--) g.lineTo(mix(-hw, hw, q / 12), hh + (hash(i + 5, q) - .5) * 5); g.closePath(); g.shadowColor = "rgba(0,0,0,.9)"; g.shadowBlur = 12; g.shadowOffsetY = 5; g.fill(); g.shadowColor = "transparent"; g.fillStyle = "#161616"; g.fillText(fresh, -fw / 2, s * .28); }); g.fillStyle = "#f4f4f4"; } });
  if (c.big) { g.fillRect(W / 2 - 130, H / 2 + 14, 260, 4); }
}

const picture = stage.shader(document.getElementById("view"), `
    uniform sampler2D back, front, card; uniform float t, seed, kind, tint, lens, fade, weave, splice; uniform vec2 eye;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; } return s; }
    vec3 dye(float v, float k) { vec3 hi, mid; if (k < .5) { mid = vec3(.035, .16, .62); hi = vec3(.42, .72, 1.); } else if (k < 1.5) { mid = vec3(.62, .33, .010); hi = vec3(1., .84, .28); } else if (k < 2.5) { mid = vec3(.58, .075, .045); hi = vec3(1., .47, .32); } else { mid = vec3(.36, .30, .22); hi = vec3(.96, .90, .78); } return v < .5 ? mix(vec3(.004, .003, .004), mid, v * 2.) : mix(mid, hi, v * 2. - 1.); }
    void main() {
      vec2 px = at * vec2(1920, 1080), q = (px - vec2(240, 0)) / vec2(1440, 1080); vec2 w = vec2(noise(vec2(t * 3., 1.)) - .5, noise(vec2(t * 2.7, 9.)) - .5) * weave / vec2(1440, 1080); vec2 u = q + w; u.y += splice;
      float r = length((u - .5) * vec2(1.333, 1.)); u += (u - .5) * r * r * .012;
      // Paper on glass over a lamp: far sheets are soft, the near one has a sharp edge and a halo.
      float paper = fbm(px * vec2(.013, .017)) * .5 + fbm(px * vec2(.11, .05)) * .22, v;
      if (kind < .5) { float b = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * 2.4; b += texture(back, u + vec2(cos(a), sin(a)) * sqrt((float(i) + .5) / 8.) * vec2(1.9, 2.5) / 1080.).r / 8.; } b *= .80 + .42 * paper; float f = 0., h = 0.; for (int i = 0; i < 4; i++) f += texture(front, u + vec2(float(i & 1) - .5, float(i >> 1) - .5) * vec2(.8, 1.07) / 1440.).a / 4.; h = textureLod(front, u + vec2(.0015, .002), 3.).a; v = b * mix(1., .80, h) * (1. - f) + f * .004 + textureLod(back, u, 5.).r * .010; }
      else { float c = texture(card, u).r, h = textureLod(card, u, 3.5).r; v = c * (.80 + .24 * paper) + h * .05 + .010 + .035 * fbm(px * .006 + 3.); }
      // The iris.
      float d = length((q - eye) * vec2(1440, 1080)); v *= mix(1., smoothstep(lens + 16., lens - 16., d), 1.); v *= 1. - .42 * smoothstep(.45, .95, r);
      vec3 c = dye(clamp(v, 0., 1.), kind > .5 ? 3. : tint);
      // Film: a lamp that breathes, dust, hairs, long scratches.
      c *= .955 + .045 * noise(vec2(t * 9., 4.)) + .025 * noise(vec2(q.x * 3., t * 6.)); float dirt = 0.; for (int i = 0; i < 6; i++) { float k = floor(t * 12.) * 7. + float(i); vec2 o = vec2(hash(vec2(k, 1.)), hash(vec2(k, 2.))); vec2 z = (q - o) * vec2(1440, 1080); z += 4. * vec2(noise(z * .1 + k), noise(z * .1 - k)); if (hash(vec2(k, 3.)) < .30) dirt += smoothstep(5.5 * hash(vec2(k, 4.)) + 1.5, 1., length(z * vec2(1., .55 + hash(vec2(k, 6.)))) ) * (hash(vec2(k, 5.)) < .55 ? 1. : -1.); } c = mix(c, dirt > 0. ? vec3(.92, .86, .74) : vec3(.01), min(abs(dirt), 1.) * .55);
      float sx = .5 + .47 * sin(floor(t * .7) * 5.1) + .002 * sin(t * 3.), line = smoothstep(1.4, .2, abs((q.x - sx) * 1440.)) * step(.55, hash(vec2(floor(t * .7), 8.))) * (.4 + .6 * noise(vec2(q.y * 9., t * 8.))); c += vec3(.30, .28, .24) * line * .45;
      vec2 e = abs(q - .5) * vec2(1440, 1080) - vec2(720, 540) + 26.; float gate = 1. - smoothstep(-1.5, 1.5, length(max(e, 0.)) - 26. + min(max(e.x, e.y), 0.)); c *= gate * fade;
      c = pow(max(c, 0.), vec3(1. / 2.2)); float g = hash(px + seed * 1.3) + hash(px * .7 + seed * 2.1) - 1. + .8 * (noise(px * .55 + seed * 7.) - .5); c += g * (.018 + .075 * c * (1. - c)) * gate; colour = vec4(c, 1);
    }`);

let kept = null, shown = null;
stage.draw((time) => {
  const f = Math.round(time * 24), t = f / 24 + 1e-4, now = REEL.find((r) => t < r.to) ?? REEL.at(-1), age = t - now.from, left = now.to - t, two = Math.floor(f / 2) * 2 / 24 + 1e-4;  // puppets move on every second frame
  let kind = 0, tint = 3, lens = 2000, eye = [.5, .5];
  if (now.shot) {
    const S = SCENES[now.shot], p = clamp((Math.max(two, now.from) - now.from) / (now.to - now.from)); tint = S.tint; const key = `s${now.shot}`; if (kept !== key || S.run) { const g = back; g.globalCompositeOperation = "source-over"; g.filter = "none"; S.back(g); for (const [seed, base, tall, v, by] of S.run ?? []) { g.save(); g.translate(-p * by, 0); roofs(g, seed, base, tall, v, -60, W + by + 60); g.restore(); } kept = key; }
    const g = front; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H); g.fillStyle = g.strokeStyle = "#000"; S.front(g, p);
    if (now.shot === 1) { eye = [.27, .60]; lens = mix(0, 1500, soft(age / .7) ** 1.4); } if (now.shot === 7) { eye = [.40, .60]; lens = mix(150, 1500, soft((left - .55) / .8)) * soft(left / .22); }
  } else if (now.end !== undefined) {
    kind = 1; const says = now.end ? age > 3.4 ? LAST.join("/") : LAST[0] : "The End", seen = printed(says), key = `e${says}${seen}`; if (shown !== key) { board({ says: seen }, 50, 0, 0, now.end); shown = key; }
  } else { kind = 1; const strip = now.pass, c = CARDS[now.card], seen = printed(c.says, strip && c.then), key = `c${now.card}${strip}${seen}`; if (shown !== key) { board({ ...c, says: seen }, now.card, now.pass, strip); shown = key; } }
  const cutIn = age < 1 / 24 && now.from > 2;
  picture({ back: back.canvas, front: front.canvas, card: card.canvas, t, seed: f % 991, kind, tint, lens: Math.max(lens, 0), eye, fade: soft((t - .3) / 1) * soft((END - t) / 1), weave: 3, splice: cutIn ? .006 : 0 });
});
