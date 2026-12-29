// Small tools: eases, type, boxes, the cursor, a tick, a switch, and people made of a few shapes.
const clamp = (x, a = 0, z = 1) => Math.min(z, Math.max(a, x)), mix = (a, z, k) => a + (z - a) * k, soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), out = (x) => 1 - (1 - clamp(x)) ** 4, into = (x) => clamp(x) ** 3;
const swing = (x) => (x = clamp(x), x < .5 ? 8 * x ** 4 : 1 - 8 * (1 - x) ** 4), back = (x) => (x = clamp(x) - 1, 1 + 2.7 * x ** 3 + 1.7 * x * x), spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-6 * x) * Math.cos(11 * x);
const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const blend = (a, z, k) => { const n = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), A = n(a), Z = n(z); return "#" + A.map((v, i) => Math.round(mix(v, Z[i], clamp(k))).toString(16).padStart(2, "0")).join(""); };
const path = (list, b) => { // [beat, value or values, how long the way there takes]
  let now = list[0][1]; for (const [at, to, long = .5] of list) if (b >= at) { const k = swing((b - at) / long); now = Array.isArray(to) ? to.map((v, i) => mix(now[i], v, k)) : mix(now, to, k); } return now;
};
function type(g, size, weight = 700, family = "Funnel", tight = -.03) { g.font = `${weight} ${size}px ${family}`; g.letterSpacing = `${size * tight}px`; g.fontKerning = "normal"; }
function say(g, words, x, y, size, color, { weight = 700, family = "Funnel", align = "left", tight = -.03 } = {}) { type(g, size, weight, family, tight); g.textAlign = align; g.fillStyle = color; g.fillText(words, x, y); }
/** The size at which the words are no wider than `room`: `size`, or less. */
function fit(g, words, size, room, weight = 700) { type(g, size, weight); return Math.min(size, size * room / g.measureText(words).width); }
function box(g, x, y, w, h, r, color) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); g.fillStyle = color; g.fill(); }
function dot(g, x, y, r, color) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.fillStyle = color; g.fill(); }
function lift(g, x, y, w, h, r, color, deep = 1) { box(g, x + 4 * deep, y + 26 * deep, w - 8 * deep, h, r, "#17122e14"); box(g, x + 1 * deep, y + 10 * deep, w - 2 * deep, h, r, "#17122e1c"); box(g, x, y, w, h, r, color); } // a soft shadow without a blur, which would be slow
const put = (g, x, y, s, turn, fn) => { g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.scale(s, s); fn(); g.restore(); };
function tick(g, x, y, r, k, color, on = null) { if (k <= 0) return; if (on) dot(g, x, y, r * back(k), on); const P = [[-.42, .02], [-.12, .32], [.44, -.3]], a = clamp(k * 2.4 - .5), z = clamp(k * 2.4 - 1.1); if (a <= 0) return; g.beginPath(); g.moveTo(x + P[0][0] * r, y + P[0][1] * r); g.lineTo(x + mix(P[0][0], P[1][0], a) * r, y + mix(P[0][1], P[1][1], a) * r); if (z > 0) g.lineTo(x + mix(P[1][0], P[2][0], z) * r, y + mix(P[1][1], P[2][1], z) * r); g.lineWidth = r * .2; g.lineCap = g.lineJoin = "round"; g.strokeStyle = color; g.stroke(); }
function cursor(g, x, y, s = 1, { turn = 0, name = "", color = INK, press = 0, tag = COBALT } = {}) {
  put(g, x, y, s * (1 - .14 * press), turn, () => { g.beginPath(); g.moveTo(0, 0); g.lineTo(23, 66); g.lineTo(33, 37); g.lineTo(62, 28); g.closePath(); g.lineJoin = "round"; g.lineWidth = 16; g.strokeStyle = PAPER; g.stroke(); g.lineWidth = 4; g.fillStyle = g.strokeStyle = color; g.stroke(); g.fill(); });
  if (name) put(g, x + 52 * s, y + 66 * s, s, 0, () => { type(g, 38, 600); const w = g.measureText(name).width + 44; box(g, 0, 0, w, 62, 18, tag); say(g, name, 22, 43, 38, PAPER, { weight: 600 }); });
}
function handles(g, w, h, thick = 5) { g.lineWidth = thick; g.strokeStyle = COBALT; g.strokeRect(-w / 2, -h / 2, w, h); for (const x of [-1, 1]) for (const y of [-1, 1]) { g.fillStyle = PAPER; g.beginPath(); g.rect(x * w / 2 - thick * 2.6, y * h / 2 - thick * 2.6, thick * 5.2, thick * 5.2); g.fill(); g.stroke(); } }
/** A switch as wide as you like. k goes from 0, off, to 1, on. knob(g, r) draws what sits on it. */
function toggle(g, x, y, w, h, k, { off = "#d9d5e8", on = COBALT, word = "", knob = null, ink = PAPER } = {}) {
  const size = word ? fit(g, word, h * .37, w - h * 1.25) : 0;
  box(g, x - w / 2, y - h / 2, w, h, h / 2, blend(off, on, k)); const r = h / 2 - h * .09, at = mix(x - w / 2 + h / 2, x + w / 2 - h / 2, k);
  if (word && k > .3) { g.save(); g.beginPath(); g.rect(x - w / 2, y - h / 2, at - r - (x - w / 2), h); g.clip(); say(g, word, x - w / 2 + h * .36, y + size * .338, size, ink); g.restore(); }
  g.save(); g.translate(at, y); if (knob) knob(g, r); else dot(g, 0, 0, r, PAPER); g.restore();
}
const SKINS = ["#ffd9bd", "#f3bd93", "#d9976a", "#a9683f", "#74452c", "#ffe3d0"], HAIRS = ["#2a1c1a", "#5b3420", "#b5652c", "#f0c25a", "#d9d4d6", "#17122e", "#c9402f"], COATS = [TOMATO, COBALT, "#12a472", "#ff9a3d", "#8a4bff", INK, PAPER, "#ff7fb4"], BACKS = [PINK, MINT, BUTTER, "#a9d4ff", "#ffc49b", "#d8c7ff"];
const KINDS = 30, one = (list, i, k) => list[Math.floor(hash(i, k) * list.length)];
/** A face in a circle, 1 wide from its middle. who: 0 is Gary, 1 to KINDS - 1 are other people. */
function person(g, who, { lit = 1, smile = 1, shut = 0, look = 0 } = {}) {
  const gary = who === 0, c = (x) => { if (lit) return x; const v = [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)), l = (v[0] * .3 + v[1] * .59 + v[2] * .11) / 255; return blend("#a7a2bd", "#dcd9e8", l); };
  const skin = c(gary ? "#ffd2b0" : one(SKINS, who, 1)), hair = c(gary ? "#c9c4cf" : one(HAIRS, who, 2)), coat = c(gary ? TOMATO : one(COATS, who, 3)), ground = c(gary ? BUTTER : one(BACKS, who, 4)), ink = c(INK), cut = gary ? 9 : who % 6, oval = (x, y, a, h, color) => { g.beginPath(); g.ellipse(x, y, a, h, 0, 0, 7); g.fillStyle = color; g.fill(); };
  g.save(); g.beginPath(); g.arc(0, 0, 1, 0, 7); g.clip(); g.fillStyle = ground; g.fillRect(-1, -1, 2, 2);
  if (cut === 1) { oval(0, .05, .56, .66, hair); g.fillStyle = hair; g.fillRect(-.56, .05, 1.12, .7); } if (cut === 4) oval(0, -.22, .68, .62, hair); if (cut === 2) oval(0, -.72, .24, .22, hair);
  oval(0, 1.08, .78, .56, coat); g.fillStyle = blend(skin.length === 7 ? skin : "#dddddd", "#8a4a3a", lit ? .14 : 0); g.fillRect(-.16, .3, .32, .36); oval(-.42, .02, .09, .13, skin); oval(.42, .02, .09, .13, skin); oval(0, 0, .41, .5, skin);
  g.save(); g.beginPath(); g.ellipse(0, 0, .43, .52, 0, 0, 7); g.clip(); g.fillStyle = hair;
  if (cut < 9 && cut !== 3) { g.beginPath(); if (cut === 5) g.rect(-1, -1, 2, .78); else g.ellipse(cut === 0 ? .1 : 0, -.56, .6, cut === 1 ? .34 : .36, cut === 0 ? .2 : 0, 0, 7); g.fill(); }
  if (gary) { oval(-.46, -.06, .13, .22, hair); oval(.46, -.06, .13, .22, hair); } else if (who % 5 === 2 && cut !== 1) { g.beginPath(); g.ellipse(0, .42, .5, .34, 0, 0, 7); g.fill(); oval(0, .2, .2, .09, skin); }
  g.restore();
  for (const s of [-1, 1]) if (shut) { g.beginPath(); g.moveTo(s * .17 - .08, -.03); g.lineTo(s * .17 + .08, -.03); g.lineWidth = .045; g.lineCap = "round"; g.strokeStyle = ink; g.stroke(); } else oval(s * .17 + look * .05, -.03, .048, .062, ink);
  if (gary || who % 7 === 3) { g.lineWidth = .04; g.strokeStyle = ink; for (const s of [-1, 1]) { g.beginPath(); g.arc(s * .18, -.03, .145, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(-.04, -.05); g.lineTo(.04, -.05); g.stroke(); }
  if (gary) { g.fillStyle = hair; g.beginPath(); g.moveTo(0, .14); g.bezierCurveTo(.12, .08, .28, .14, .32, .29); g.bezierCurveTo(.2, .27, .08, .27, 0, .24); g.bezierCurveTo(-.08, .27, -.2, .27, -.32, .29); g.bezierCurveTo(-.28, .14, -.12, .08, 0, .14); g.fill(); }
  g.beginPath(); g.lineWidth = .045; g.lineCap = "round"; g.strokeStyle = ink; if (smile > 0) g.arc(0, gary ? .22 : .13, .13, .35, Math.PI - .35); else { g.moveTo(-.09, gary ? .34 : .24); g.lineTo(.09, gary ? .34 : .24); } g.stroke(); g.restore();
}
const face = (g, who, x, y, r, o = {}) => put(g, x, y, r, o.turn || 0, () => person(g, who, o));
const album = {}; function stamp(who, lit) { return album[`${who}${lit}`] ??= (() => { const c = Object.assign(document.createElement("canvas"), { width: 168, height: 168 }), h = c.getContext("2d"); h.translate(84, 84); h.scale(82, 82); person(h, who, { lit }); return c; })(); }
// everybody else stands around Gary in rings of 6, 12, 18 and so on
const CROWD = (() => { const list = []; for (let q = -26; q <= 26; q++) for (let r = -26; r <= 26; r++) { const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (ring <= 26) list.push({ x: 104 * (q + r / 2), y: 90 * r, ring, who: ring ? 1 + Math.floor(hash(q * 53 + r, 9) * (KINDS - 1)) : 0, late: hash(q + r * 31, 3) }); } return list; })();
