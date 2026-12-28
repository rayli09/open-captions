// ---------------------------------------------------------------- one ad: a flamingo that fits

const TAU = Math.PI * 2, INK = "#12211f", AQUA = "#7fd6cd", SUN = "#ffdf6b", DEEP = "#1d8f94", CORAL = "#ff6f6a", PALE = "#ffb3a6", ROSE = "#e8475a", WINE = "#a92c4b", CREAM = "#fff5e4";
const clamp = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), lerp = (a, z, u) => a + (z - a) * u, out = (u) => 1 - (1 - clamp(u)) ** 3, inout = (u) => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2; };
const back = (u, c = 1.9) => { u = clamp(u); return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; }, rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** A soft line through points: [x, y, dx, dy] for each of `n` steps. */
function spline(P, n = 44) {
  const o = [], L = P.length - 1, p = (i) => i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i > L ? [2 * P[L][0] - P[L - 1][0], 2 * P[L][1] - P[L - 1][1]] : P[i];
  for (let q = 0; q <= n; q++) { const v = q / n * L, i = Math.min(L - 1, Math.floor(v)), t = v - i, a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2), f = (m) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3), e = (m) => .5 * ((c[m] - a[m]) + 2 * (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t + 3 * (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t); const h = Math.hypot(e(0), e(1)) || 1; o.push([f(0), f(1), e(0) / h, e(1) / h]); }
  return o;
}
function tube(k, S, wa, wz) { k.beginPath(); const n = S.length - 1, w = (i) => lerp(wa, wz, Math.pow(i / n, .55)) / 2; S.forEach(([x, y, a, b], i) => k[i ? "lineTo" : "moveTo"](x - b * w(i), y + a * w(i))); for (let i = n; i >= 0; i--) { const [x, y, a, b] = S[i]; k.lineTo(x + b * w(i), y - a * w(i)); } k.closePath(); }

/**
 * The flamingo. It looks left; `s` is half the length of its body. Everything else is a place:
 * body [x, y, turn], neck five points from the chest to the head, head [x, y, turn, size], legs twice [hip, knee, foot] and the turn of the foot.
 * lid 0 to 1 closes the eye, look moves the pupil.
 */
function bird(k, { s, body, neck, head, legs, lid = .25, look = [0, 0], thick = 1 }) {
  const leg = (L, c, dark) => { if (!L) return; const [h, n, f, turn = 0] = L; k.strokeStyle = c; k.lineCap = "round"; k.lineJoin = "round"; k.lineWidth = s * .115 * thick; k.beginPath(); k.moveTo(...h); k.lineTo(...n); k.lineTo(...f); k.stroke(); k.fillStyle = dark; k.beginPath(); k.arc(n[0], n[1], s * .105 * thick, 0, TAU); k.fill();
    k.save(); k.translate(...f); k.rotate(turn); k.fillStyle = c; k.beginPath(); k.moveTo(s * .06, -s * .05); k.lineTo(-s * .42, s * .1); k.quadraticCurveTo(-s * .3, s * .04, -s * .25, s * .12); k.quadraticCurveTo(-s * .14, s * .05, -s * .08, s * .13); k.quadraticCurveTo(0, s * .06, s * .1, s * .1); k.closePath(); k.fill(); k.restore(); };
  leg(legs[1], WINE, "#7d1f3b");
  // the body: tail, belly, wing in three rows of feathers
  k.save(); k.translate(body[0], body[1]); k.rotate(body[2]); k.scale(s, s);
  const feather = (x, y, l, w, a, c) => { k.save(); k.translate(x, y); k.rotate(a); k.fillStyle = c; k.beginPath(); k.moveTo(0, -w); k.bezierCurveTo(l * .6, -w * 1.1, l, -w * .5, l, w * .25); k.bezierCurveTo(l * .8, w * .9, l * .4, w, 0, w); k.closePath(); k.fill(); k.restore(); };
  for (let i = 0; i < 4; i++) feather(.62, .02 + i * .09, .62 - i * .06, .13, .26 + i * .13, i % 2 ? "#3a1430" : "#54203c");
  k.fillStyle = CORAL; k.beginPath(); k.moveTo(-.98, -.16); k.bezierCurveTo(-.86, -.62, -.1, -.66, .42, -.4); k.bezierCurveTo(.8, -.2, 1.05, .1, 1.1, .3); k.bezierCurveTo(.7, .42, .35, .66, -.15, .6); k.bezierCurveTo(-.65, .54, -1.05, .28, -.98, -.16); k.fill();
  k.save(); k.clip(); k.fillStyle = ROSE; k.beginPath(); k.ellipse(-.1, .72, 1.15, .42, -.08, 0, TAU); k.fill(); k.restore();
  k.restore();
  leg(legs[0], ROSE, WINE);
  // neck, one tapering tube with a lighter edge
  const [hx, hy, turn, z = 1] = head, S = spline([[lerp(neck[0][0], body[0], .45), lerp(neck[0][1], body[1], .45)], ...neck, [hx, hy]]); tube(k, S, s * .62 * thick, s * .27 * z); k.fillStyle = CORAL; k.fill();
  k.save(); k.clip(); k.strokeStyle = PALE; k.lineWidth = s * .085 * thick; k.lineCap = "round"; k.beginPath(); S.forEach(([x, y, a, b], i) => { const w = lerp(s * .62 * thick, s * .27 * z, Math.pow(i / 44, .55)) * .34; k[i ? "lineTo" : "moveTo"](x + b * w, y - a * w); }); k.stroke(); k.restore();
  k.save(); k.translate(body[0], body[1]); k.rotate(body[2]); k.scale(s, s);
  for (let i = 0; i < 6; i++) feather(-.02 + i * .13, .14 - i * .012, .62, .13, .5 - i * .055, i % 2 ? WINE : "#c23a54");
  for (let i = 0; i < 6; i++) feather(-.2 + i * .135, -.02 - i * .008, .5, .125, .46 - i * .05, i % 2 ? ROSE : "#f45c62");
  for (let i = 0; i < 6; i++) feather(-.38 + i * .145, -.2 + i * .012, .42, .12, .38 - i * .035, i % 2 ? PALE : "#ff9a8f");
  k.restore();
  // head and the bent beak
  k.save(); k.translate(hx, hy); k.rotate(turn); k.scale(s * z, s * z * (Math.abs(turn) > 1.6 ? -1 : 1));
  k.fillStyle = CORAL; k.beginPath(); k.ellipse(-.06, 0, .3, .225, -.12, 0, TAU); k.fill();
  k.fillStyle = CREAM; k.beginPath(); k.moveTo(-.22, -.17); k.bezierCurveTo(-.42, -.16, -.62, -.08, -.7, .12); k.lineTo(-.5, .2); k.bezierCurveTo(-.42, .1, -.32, .16, -.2, .16); k.closePath(); k.fill();
  k.fillStyle = INK; k.beginPath(); k.moveTo(-.585, -.055); k.bezierCurveTo(-.76, .04, -.8, .3, -.7, .48); k.bezierCurveTo(-.6, .42, -.5, .3, -.44, .13); k.closePath(); k.fill();
  k.strokeStyle = WINE; k.lineWidth = .022; k.lineCap = "round"; k.beginPath(); k.moveTo(-.6, .13); k.bezierCurveTo(-.5, .03, -.38, .06, -.24, .06); k.stroke();
  k.fillStyle = SUN; k.beginPath(); k.arc(-.1, -.055, .095, 0, TAU); k.fill(); k.save(); k.clip(); k.fillStyle = INK; k.beginPath(); k.arc(-.115 + look[0] * .04, -.05 + look[1] * .04, .05, 0, TAU); k.fill(); k.fillStyle = "#fff"; k.beginPath(); k.arc(-.135 + look[0] * .04, -.075 + look[1] * .04, .016, 0, TAU); k.fill(); k.fillStyle = ROSE; k.fillRect(-.3, -.16, .4, .2 * lid); k.restore();
  k.restore();
}

/** The formats: how wide, how high, how the flamingo folds into it, where the sun and the words are. Change these to teach it a new one. */
const FIT = {
  square: { w: 1000, h: 1000, s: 205, body: [610, 545, .06], neck: [[425, 530], [300, 500], [300, 380], [395, 300], [355, 195]], head: [285, 190, -.1, 1], legs: [[[600, 640], [610, 790], [590, 925]], [[660, 640], [740, 735], [625, 800], .5]], sun: [690, 470, 330], say: [["More", 470, 180, 470, 112], ["legroom.", 470, 325, 470, 112]], water: 860 },
  wide: { w: 1600, h: 400, s: 128, body: [1190, 215, .1], neck: [[1075, 200], [960, 262], [800, 150], [680, 236], [600, 150]], head: [520, 140, -.05, 1.15], legs: [[[1230, 255], [1390, 300], [1560, 270], -1.2], [[1250, 250], [1400, 215], [1545, 175], -1.3]], sun: [1010, 210, 175], say: [["More", 40, 170, 345, 112], ["legroom.", 40, 312, 345, 112]], water: 330 },
  ribbon: { w: 3000, h: 300, s: 108, body: [2450, 158, .05], neck: [[2340, 155], [2130, 215], [1850, 90], [1560, 212], [1330, 120]], head: [1230, 112, 0, 1.2], legs: [[[2490, 185], [2700, 225], [2940, 200], -1.4], [[2500, 180], [2700, 150], [2930, 105], -1.4]], sun: [2050, 150, 130], say: [["More legroom.", 60, 215, 1010, 135]], water: 250 },
  tall: { w: 400, h: 1600, s: 118, body: [225, 960, .08], neck: [[122, 948], [70, 860], [215, 740], [130, 610], [222, 500]], head: [178, 410, -.1, 1.15], legs: [[[215, 1010], [225, 1270], [200, 1535]], [[255, 1010], [275, 1240], [262, 1490], .3]], sun: [230, 760, 165], say: [["More", 30, 150, 340, 118], ["legroom.", 30, 300, 340, 118]], water: 1440 },
  tower: { w: 300, h: 2400, s: 92, body: [172, 1420, .08], neck: [[90, 1408], [60, 1260], [205, 1060], [100, 830], [190, 600]], head: [150, 455, -.1, 1.25], legs: [[[165, 1460], [178, 1880], [160, 2330]], [[195, 1460], [212, 1860], [205, 2280], .3]], sun: [170, 1000, 125], say: [["More", 22, 150, 256, 118], ["legroom.", 22, 300, 256, 118]], water: 2200 },
  phone: { w: 900, h: 1600, s: 215, body: [520, 860, .06], neck: [[330, 845], [200, 800], [215, 640], [370, 560], [330, 420]], head: [250, 415, -.1, 1.05], legs: [[[510, 960], [525, 1230], [500, 1490]], [[570, 960], [690, 1090], [540, 1200], .5]], sun: [560, 760, 330], say: [["More", 400, 190, 440, 120], ["legroom.", 400, 345, 440, 120]], water: 1400 },
  stamp: { w: 600, h: 740, s: 135, body: [340, 455, .1], neck: [[225, 445], [120, 480], [85, 330], [190, 300], [240, 232]], head: [195, 190, .05, 1.15], legs: [[[330, 520], [205, 590], [335, 660]], [[380, 520], [500, 585], [420, 664]]], sun: [350, 380, 200], say: [["More", 285, 120, 270, 62], ["legroom.", 285, 200, 270, 62]], water: 620 },
  round: { w: 1000, h: 1000, s: 170, body: [500, 560, .1], neck: [[350, 555], [165, 590], [130, 330], [330, 140], [590, 125]], head: [770, 250, -2.75, 1.15], legs: [[[480, 640], [340, 700], [520, 742], -.2], [[540, 640], [700, 690], [600, 745], .2]], sun: [540, 480, 285], say: [["More legroom.", 235, 880, 530, 66]], ink: CREAM, water: 760, lid: .5 },
  icon: { w: 500, h: 500, s: 270, body: [430, 760, 0], neck: [[380, 640], [430, 520], [330, 420], [400, 300], [385, 210]], head: [325, 190, -.05, 1.12], legs: [null, null], sun: [270, 260, 190], say: [], water: 440 },
  eye: { w: 160, h: 160, s: 270, body: [430, 760, 0], neck: [[300, 400], [280, 330], [230, 230], [190, 170], [160, 120]], head: [118, 88, -.05, .72], legs: [null, null], sun: [80, 80, 62], say: [], water: 180 },
};
const mixP = (a, b, u) => a.map((v, i) => typeof v === "number" ? lerp(v, b[i] ?? 0, u) : mixP(v, b[i], u));
/** The pose between two formats: the places travel with the frame, so it looks as if the bird folded itself. */
function between(A, B, u) {
  const px = (F) => ([x, y]) => [x / F.w * B.w, y / F.h * B.h], a = px(A), legs = B.legs.map((L, i) => L && A.legs[i] ? L.map((q, j) => typeof q === "number" ? lerp(A.legs[i][j] || 0, q, u) : mixP(a(A.legs[i][j]), q, u)) : L);
  return { s: lerp(Math.min(A.s / A.w * B.w, A.s / A.h * B.h), B.s, u), body: mixP([...a(A.body), A.body[2]], B.body, u), neck: B.neck.map((q, i) => mixP(a(A.neck[i]), q, u)), head: mixP([...a(A.head), A.head[2], A.head[3]], B.head, u), legs };
}
/** The ad in one format, in a box `w` wide at x, y (its corner). `u` folds the bird from the square into place, `shape` cuts it. */
function ad(k, name, x, y, w, { u = 1, shape, t = 0, tint = AQUA, lid, look, words = 1, from = "square" } = {}) {
  const F = FIT[name], z = w / F.w; k.save(); k.translate(x, y); k.scale(z, z); k.beginPath(); if (shape) shape(k, F.w, F.h); else k.rect(0, 0, F.w, F.h); k.clip();
  k.fillStyle = tint; k.fillRect(0, 0, F.w, F.h); const [sx, sy, r] = F.sun; k.fillStyle = SUN; k.beginPath(); k.arc(sx, sy, r, 0, TAU); k.fill();
  k.fillStyle = DEEP; k.fillRect(0, F.water, F.w, F.h); k.fillStyle = "#2aa7a6"; for (let i = 0; i < 7; i++) { const q = F.w * (.08 + .15 * i), l = F.w * .07; k.beginPath(); k.roundRect(q, F.water + (F.h - F.water) * (.25 + .5 * (i % 2)), l, F.s * .05, F.s * .025); k.fill(); }
  if (words) for (const [s, a, b, c, h] of F.say) if (h) fill(k, s, a, b, c, h, { ink: F.ink || INK });
  const P = u === 1 ? F : between(FIT[from], F, u), sway = Math.sin(t * 5) * F.s * .03; bird(k, { ...P, neck: P.neck.map(([a, b], i) => [a + sway * i / 4, b]), head: [P.head[0] + sway, ...P.head.slice(1)], lid: lid ?? F.lid ?? .25, look }); k.restore();
}
