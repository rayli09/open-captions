// The choir: flat people in gowns and ruffs who really open their mouths. Everything is drawn in units of one head.
import { TAU, clamp, mix, rnd } from "./kit.js";
const SKIN = ["#f2c6a0", "#8a5232", "#d99a6c", "#5a3222", "#f7d7bb", "#b06f45", "#e7b287", "#6f4029"], HAIR = ["#2b1a22", "#7a3b1d", "#e0a13a", "#1d1420", "#c9c3c9", "#a8401f", "#4a2a1c", "#efe9e6"];
const INK = "#2a1426", MOUTH = "#4b1022";
const el = (g, x, y, a, b, r = 0) => { g.beginPath(); g.ellipse(x, y, Math.max(.001, a), Math.max(.001, b), r, 0, TAU); };
export const KINDS = 9;
// who: { skin, hair, style, glass, beard, moustache, cap, wide, freckles, gown }   m: { open 0..1, round 0..1, lids, look, brow, sway, arms, calm }
const MAN = (i) => ![2, 3, 6, 7].includes(Math.floor(rnd(i + 80) * KINDS));
export const person = (i, o = {}) => ({ skin: SKIN[Math.floor(rnd(i) * 8)], hair: HAIR[Math.floor(rnd(i + 40) * 8)], style: Math.floor(rnd(i + 80) * KINDS), glass: rnd(i + 120) > .76, beard: rnd(i + 160) > .74 && MAN(i), moustache: rnd(i + 170) > .8 && MAN(i), wide: .92 + rnd(i + 200) * .2, id: i, ...o });
function hairBack(g, p) {
  g.fillStyle = p.hair;
  if (p.style === 1) { el(g, 0, -.38, 1.42, 1.28); g.fill(); }
  if (p.style === 3) { g.beginPath(); g.roundRect(-1.16, -1.1, 2.32, 2.15, [1.1, 1.1, .35, .35]); g.fill(); }
  if (p.style === 6) { g.beginPath(); g.roundRect(-1.2, -1.1, 2.4, 3.1, [1.15, 1.15, .5, .5]); g.fill(); }
  if (p.style === 2) { el(g, 0, -1.38, .48, .45); g.fill(); }
  if (p.style === 7) { g.fillStyle = p.scarf || "#ffd25e"; el(g, 0, -.06, 1.24, 1.34); g.fill(); g.beginPath(); g.moveTo(-1.1, .3); g.quadraticCurveTo(-1.25, 1.5, -.9, 1.75); g.lineTo(.9, 1.75); g.quadraticCurveTo(1.25, 1.5, 1.1, .3); g.fill(); }
  if (p.style === 5) for (let i = 0; i < 13; i++) { const a = Math.PI * (.93 + i / 12 * 1.14); el(g, Math.cos(a) * 1.02, -.12 + Math.sin(a) * 1.06, .36, .36); g.fill(); }
}
function hairFront(g, p) {
  g.fillStyle = p.hair; const cap = (y, d) => { g.beginPath(); g.moveTo(-.97, y); g.bezierCurveTo(-1.06, -1.35, 1.06, -1.35, .97, y); g.quadraticCurveTo(.5, y - d, 0, y - d * .7); g.quadraticCurveTo(-.5, y - d * .4, -.97, y); g.fill(); };
  if (p.cap) return;
  if (p.style === 0) { el(g, -.96, -.12, .17, .36); g.fill(); el(g, .96, -.12, .17, .36); g.fill(); }
  if (p.style === 1) { g.beginPath(); g.moveTo(-.95, -.25); g.bezierCurveTo(-.9, -1.3, .9, -1.3, .95, -.25); g.quadraticCurveTo(0, -1.02, -.95, -.25); g.fill(); }
  if (p.style === 2 || p.style === 4) cap(-.28, .62); if (p.style === 3) { g.beginPath(); g.moveTo(-1.02, -.1); g.bezierCurveTo(-1.1, -1.34, 1.1, -1.34, 1.02, -.1); g.lineTo(.9, -.42); g.lineTo(-.9, -.42); g.closePath(); g.fill(); }
  if (p.style === 6) { g.beginPath(); g.moveTo(-1.02, .05); g.bezierCurveTo(-1.1, -1.34, 1.1, -1.34, 1.02, .05); g.quadraticCurveTo(.85, -.7, .1, -.86); g.quadraticCurveTo(-.8, -.7, -1.02, .05); g.fill(); }
  if (p.style === 5) for (let i = 0; i < 7; i++) { const a = Math.PI * (1.14 + i / 6 * .72); el(g, Math.cos(a) * .84, -.06 + Math.sin(a) * .92, .30, .28); g.fill(); }
  if (p.style === 8) { g.beginPath(); g.moveTo(-.95, -.3); g.bezierCurveTo(-1, -1.2, -.2, -1.2, .1, -1.05); g.bezierCurveTo(.3, -1.5, 1.15, -1.2, .96, -.3); g.quadraticCurveTo(.7, -.75, .1, -.7); g.quadraticCurveTo(-.6, -.8, -.95, -.3); g.fill(); }
}
function ruff(g, puff = 0) {   // a white collar with folds; it lifts a little when somebody sings
  const a = 1.34 + puff * .08, b = .40 + puff * .05; g.fillStyle = "#d9cbb4"; el(g, 0, 1.12, a, b); g.fill(); g.fillStyle = "#fffaf0"; const n = 17;
  for (let i = 0; i < n; i++) { const t = Math.PI * (i / (n - 1)), x = Math.cos(t) * a, y = 1.06 + Math.sin(t) * b * .86; el(g, x * .96, y, .185, .215); g.fill(); }
  el(g, 0, 1.0, a * .93, b * .82); g.fill(); g.strokeStyle = "#dccfb9"; g.lineWidth = .035; for (let i = 1; i < n - 1; i++) { const t = Math.PI * ((i + .5) / (n - 1)); g.beginPath(); g.moveTo(Math.cos(t) * a * .62, 1.0 + Math.sin(t) * b * .5); g.lineTo(Math.cos(t) * a * 1.0, 1.06 + Math.sin(t) * b * 1.05); g.stroke(); }
}
export function mouth(g, o, r) {   // o how far open, r how round
  const w = mix(.43, .25, r) * (1 + o * .18), h = .05 + o * mix(.46, .42, r);
  if (o < .06) { g.strokeStyle = INK; g.lineWidth = .065; g.lineCap = "round"; g.beginPath(); g.moveTo(-.26, .50); g.quadraticCurveTo(0, .62, .26, .50); g.stroke(); return; }
  g.save(); g.beginPath(); g.moveTo(-w, .46 - h * .25 * r); g.bezierCurveTo(-w * .8, .46 - h * mix(.12, .9, r), w * .8, .46 - h * mix(.12, .9, r), w, .46 - h * .25 * r); g.bezierCurveTo(w * 1.08, .46 + h * 1.45, -w * 1.08, .46 + h * 1.45, -w, .46 - h * .25 * r); g.closePath(); g.fillStyle = MOUTH; g.fill(); g.clip();
  g.fillStyle = "#e4596a"; el(g, 0, .46 + h * 1.22, w * .72, h * .55); g.fill(); g.fillStyle = "#fffaf0"; if (r < .7) { g.beginPath(); g.roundRect(-w * .68, .46 - h * .45, w * 1.36, h * .42 + .03, .05); g.fill(); } g.restore();
}
export function face(g, p, m) {
  const o = m.open || 0, r = m.round || 0; g.fillStyle = p.skin; el(g, -.97, .08, .17, .22); g.fill(); el(g, .97, .08, .17, .22); g.fill();
  g.beginPath(); g.moveTo(-.95, -.1); g.bezierCurveTo(-1, -1.3, 1, -1.3, .95, -.1); g.bezierCurveTo(.98, .5 + o * .1, .62, 1.06 + o * .2, 0, 1.06 + o * .2); g.bezierCurveTo(-.62, 1.06 + o * .2, -.98, .5 + o * .1, -.95, -.1); g.fill();
  if (p.beard) { g.fillStyle = p.hair; g.beginPath(); g.moveTo(-.96, .0); g.bezierCurveTo(-1.02, .95, -.6, 1.36 + o * .22, 0, 1.38 + o * .22); g.bezierCurveTo(.6, 1.36 + o * .22, 1.02, .95, .96, .0); g.quadraticCurveTo(.72, .30, .42, .22); g.quadraticCurveTo(0, .12, -.42, .22); g.quadraticCurveTo(-.72, .30, -.96, .0); g.fill(); }
  g.fillStyle = "#e8596a"; g.globalAlpha *= .30; el(g, -.60, .30, .20, .13); g.fill(); el(g, .60, .30, .20, .13); g.fill(); g.globalAlpha /= .30;
  if (p.freckles) { g.fillStyle = "#b5623a"; for (const [x, y] of [[-.5, .16], [-.36, .24], [-.64, .27], [.5, .16], [.36, .24], [.64, .27]]) { el(g, x, y, .035, .035); g.fill(); } }
  mouth(g, o, r);
  const br = (m.brow || 0) * .16, L = m.look || 0, lid = m.lids === undefined ? 0 : m.lids; g.strokeStyle = INK; g.lineCap = "round"; g.lineWidth = .075;
  for (const s of [-1, 1]) {
    if (lid >= 1) { g.beginPath(); g.arc(s * .38, -.02, .16, Math.PI * (m.calm ? .12 : 1.12), Math.PI * (m.calm ? .88 : 1.88)); g.stroke(); }
    else { if (m.wide) { g.fillStyle = "#fffaf0"; el(g, s * .38, -.08, .25, .27); g.fill(); } g.fillStyle = INK; el(g, s * .38 + L * .08, -.08 + (m.down || 0) * .1, .095, .12 * (1 - lid)); g.fill(); }
    g.strokeStyle = p.style === 7 || p.cap ? INK : p.hair === "#efe9e6" ? "#b9b0b4" : p.hair; g.beginPath(); g.moveTo(s * .22, -.38 - br * (m.sad ? 1.6 : .7)); g.quadraticCurveTo(s * .40, -.46 - br, s * .58, -.36 - br * (m.sad ? 0 : 1)); g.stroke(); g.strokeStyle = INK;
  }
  g.strokeStyle = "rgba(60,20,20,.35)"; g.lineWidth = .06; g.beginPath(); g.moveTo(-.05, .10); g.quadraticCurveTo(.04, .22, .10, .14); g.stroke();
  if (p.moustache) { g.fillStyle = p.hair; g.beginPath(); g.moveTo(0, .24); g.bezierCurveTo(.25, .14, .55, .26, .72, .46); g.bezierCurveTo(.5, .50, .2, .48, 0, .36); g.bezierCurveTo(-.2, .48, -.5, .50, -.72, .46); g.bezierCurveTo(-.55, .26, -.25, .14, 0, .24); g.fill(); }
  if (p.glass) { g.strokeStyle = p.frame || INK; g.lineWidth = .06; el(g, -.38, -.05, .30, .28); g.stroke(); el(g, .38, -.05, .30, .28); g.stroke(); g.beginPath(); g.moveTo(-.08, -.07); g.lineTo(.08, -.07); g.stroke(); }
}
function nightcap(g, p, m) { const s = (m.sway || 0) * .5; g.fillStyle = p.cap; g.beginPath(); g.moveTo(-1.02, -.38); g.bezierCurveTo(-.95, -1.5, .2, -2.0, 1.25 + s, -1.35); g.quadraticCurveTo(1.55 + s, -1.1, 1.5 + s, -.62); g.quadraticCurveTo(1.25 + s, -1.0, .98, -.98); g.lineTo(1.02, -.38); g.closePath(); g.fill(); g.fillStyle = "#f3dca8"; el(g, 1.5 + s, -.52, .2, .2); g.fill(); g.beginPath(); g.roundRect(-1.12, -.60, 2.24, .36, .18); g.fill(); }
const arm = (g, c, skin, s, x, y) => { g.strokeStyle = c; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = .62; g.beginPath(); g.moveTo(s * 1.1, 2.0); g.quadraticCurveTo(s * 1.75 + x * .2, mix(2.0, y, .45) + .3, x, y); g.stroke(); g.fillStyle = "#fffaf0"; el(g, x, y - .12, .36, .22); g.fill(); g.fillStyle = skin; el(g, x, y - .38, .27, .29); g.fill(); };
// draws one singer with the head at 0,0. Hands: [[x, y], [x, y]] in heads
export function singer(g, x, y, s, p, m = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const sw = m.sway || 0; g.rotate(sw * .07);
  const w = 1.72 * p.wide; g.fillStyle = m.gown; g.beginPath(); g.moveTo(-w, 9); g.lineTo(-w * 1.02, 2.3); g.quadraticCurveTo(-w * .98, 1.28, -.7, 1.16); g.lineTo(.7, 1.16); g.quadraticCurveTo(w * .98, 1.28, w * 1.02, 2.3); g.lineTo(w, 9); g.closePath(); g.fill();
  if (p.cardigan) { g.fillStyle = "#fffaf0"; g.beginPath(); g.moveTo(-.55, 1.1); g.lineTo(.55, 1.1); g.lineTo(0, 2.9); g.fill(); g.fillStyle = "#a3192f"; g.beginPath(); g.moveTo(0, 1.42); g.lineTo(-.42, 1.2); g.lineTo(-.42, 1.68); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, 1.42); g.lineTo(.42, 1.2); g.lineTo(.42, 1.68); g.closePath(); g.fill(); g.fillStyle = "#fff3da"; for (const q of [3.2, 3.9, 4.6]) { el(g, .12, q, .09, .09); g.fill(); } }
  else if (!m.plain) { g.fillStyle = "#fffaf0"; g.globalAlpha *= .92; g.beginPath(); g.moveTo(-.5, 1.3); g.lineTo(.5, 1.3); g.lineTo(.42, 4.4); g.lineTo(0, 4.75); g.lineTo(-.42, 4.4); g.closePath(); g.fill(); g.globalAlpha /= .92; }
  const t = sw * .10; g.save(); g.translate(t, -(m.open || 0) * .05 - (m.up || 0)); g.rotate(sw * .05 - (m.nod || 0)); hairBack(g, p); g.restore();
  if (!p.cardigan) ruff(g, m.open || 0);
  g.save(); g.translate(t, -(m.open || 0) * .05 - (m.up || 0)); g.rotate(sw * .05 - (m.nod || 0)); if (p.cap) { /* nothing over the forehead */ } face(g, p, m); hairFront(g, p); if (p.cap) nightcap(g, p, m);
  g.restore(); if (m.arms) { const [a, b] = m.arms; a && arm(g, m.gown2 || m.gown, p.skin, -1, a[0], a[1]); b && arm(g, m.gown2 || m.gown, p.skin, 1, b[0], b[1]); } g.restore();
}
// ---- things to hold up, each about one unit high with the hand at 0,0
export const THINGS = {
  spoon: (g) => { g.fillStyle = "#e9e4e0"; g.strokeStyle = "#a79fa6"; g.lineWidth = .05; g.beginPath(); g.roundRect(-.07, -1.5, .14, 1.7, .07); g.fill(); g.stroke(); el(g, 0, -1.95, .36, .52); g.fill(); g.stroke(); g.fillStyle = "#c9c2c6"; el(g, .03, -1.92, .24, .38); g.fill(); g.fillStyle = "#fff"; el(g, -.13, -2.12, .06, .16, .3); g.fill(); },
  kettle: (g) => { g.lineCap = "round"; g.strokeStyle = "#2a1426"; g.lineWidth = .15; g.beginPath(); g.arc(0, -.92, .58, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.fillStyle = "#1f7f79"; g.beginPath(); g.moveTo(.55, -.62); g.quadraticCurveTo(1.1, -.7, 1.22, -1.15); g.lineTo(1.42, -1.1); g.quadraticCurveTo(1.35, -.3, .62, -.12); g.fill(); g.beginPath(); g.moveTo(-.82, .18); g.bezierCurveTo(-1.0, -.55, -.55, -1.0, 0, -1.0); g.bezierCurveTo(.55, -1.0, 1.0, -.55, .82, .18); g.closePath(); g.fill(); g.fillStyle = "#16605c"; g.beginPath(); g.roundRect(-.86, .08, 1.72, .18, .09); g.fill(); g.fillStyle = "#ffc23d"; el(g, 0, -1.06, .13, .13); g.fill(); g.fillStyle = "rgba(255,255,255,.55)"; el(g, -.5, -.5, .09, .24, .4); g.fill(); },
  box: (g) => { g.fillStyle = "#d29a58"; g.beginPath(); g.roundRect(-.9, -1.2, 1.8, 1.35, .06); g.fill(); g.fillStyle = "#f4dcae"; g.fillRect(-.16, -1.2, .32, 1.35); g.fillStyle = "#b67c3c"; g.fillRect(-.9, -.94, 1.8, .07); },
  phone: (g) => { g.fillStyle = "#2a1426"; g.beginPath(); g.roundRect(-.5, -1.6, 1, 1.8, .16); g.fill(); g.fillStyle = "#bfe3ff"; g.beginPath(); g.roundRect(-.41, -1.45, .82, 1.45, .08); g.fill(); },
  heart: (g) => { g.fillStyle = "#e4344a"; g.beginPath(); g.moveTo(0, .1); g.bezierCurveTo(-1.5, -.9, -.8, -1.9, 0, -1.2); g.bezierCurveTo(.8, -1.9, 1.5, -.9, 0, .1); g.fill(); },
  cup: (g) => { g.strokeStyle = "#fff3da"; g.lineWidth = .16; g.beginPath(); g.arc(.62, -.55, .3, -1.3, 1.5); g.stroke(); g.fillStyle = "#fff3da"; g.beginPath(); g.moveTo(-.62, -1.05); g.lineTo(.62, -1.05); g.quadraticCurveTo(.6, .15, 0, .15); g.quadraticCurveTo(-.6, .15, -.62, -1.05); g.fill(); },
};
export const thing = (g, k, x, y, s, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); (THINGS[k] || THINGS.heart)(g); g.restore(); };
