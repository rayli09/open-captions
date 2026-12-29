let N = 0;
const MID = X / 2, low = (y) => TALL ? y + 480 : y, high = (y) => TALL ? y + 190 : y;     // where a line of the wide picture stands in the tall one
const font = (size, weight = 700, face = "Caps", space = .04) => { W.font = face === "Quill" ? `italic ${weight} ${size}px Quill` : `${weight} ${size}px Caps`; W.letterSpacing = size * space + "px"; };
const settle = (s, beats) => Math.round(out(s / beats, 3) * 4000) / 4000;      // a camera that arrives early and then stands still: lines stay crisp and small files stay small
function say(t, x, y, size, a, { ink = CREAM, weight = 700, face = "Caps", align = "center", rise = 26, wide = align === "left" ? X - x - 50 : X - 90 } = {}) {   // a: beats since it should be there
  if (a <= 0) return; const k = out(a / .8); font(size, weight, face, face === "Quill" ? -.01 : .04); const full = W.measureText(t).width; if (full > wide) font(size * wide / full, weight, face, face === "Quill" ? -.01 : .04); W.globalAlpha = clamp(a * 3); W.fillStyle = ink; W.textAlign = align; if (ink !== INK) { W.shadowColor = "#000c"; W.shadowBlur = 30; } W.fillText(t, x, y + rise * (1 - k)); W.shadowColor = "transparent"; W.shadowBlur = 0; W.globalAlpha = 1;
}
const go = (a, b, p) => a.map((x, i) => mix(x, b[i], p));
const lit = (k, sweep) => LIGHTS.map(([d, c, p], i) => [i === 0 && sweep ? sweep : d, c.map((x) => x * (Array.isArray(k) ? k[i] : k)), p]);
function sparks(s, seed, x = MID, y = Y / 2, size = 1) {           // gold dust from under the die
  if (s < 0 || s > 2.4) return; const t = s * BEAT; W.globalCompositeOperation = "lighter"; W.lineCap = "round";
  for (let i = 0; i < 90; i++) { const a = luck(i + seed) * 6.283, v = (500 + 1500 * luck(i + seed + .3) ** 2) * size, l = .25 + .6 * luck(i + seed + .7); if (t > l) continue; const at = (t) => { const d = v * (1 - Math.exp(-3.2 * t)) / 3.2; return [x + Math.cos(a) * (430 * size + d), y + Math.sin(a) * (430 * size + d) + 900 * t * t]; }; const [x1, y1] = at(t), [x0, y0] = at(Math.max(0, t - .035)); W.globalAlpha = (1 - t / l) ** 1.2; W.strokeStyle = i % 3 ? "#ffb64a" : "#fff0c0"; W.lineWidth = 2 + 3 * luck(i + .5); W.beginPath(); W.moveTo(x0, y0); W.lineTo(x1, y1); W.stroke(); }
  W.globalCompositeOperation = "source-over"; W.globalAlpha = 1;
}
function struck(id, s, { turn = .35, tip = 0, near = 3.9, seed = id * 13 } = {}) {   // the blow falls at 0
  const hit = Math.max(0, s), kick = Math.exp(-hit * 4), blow = s < 0 ? 0 : 1, j = kick * .035; const way = id % 2 ? 1 : -1;
  gold([coin([Math.sin(N * 2.1) * j, Math.cos(N * 2.7) * j, 0], 1.02, id, { turn: way * turn * (1 - 1.7 * out(hit / 3.4, 1.6)), tip: tip - .16 * kick, struck: blow })], { eye: [0, 0, near + .55 * kick - .10 * hit], fov: 34, seed: N, lights: lit(s < 0 ? [.42 * mix(1, .2, ease(1 + s)), .8, .5, .7] : [1 + 1.1 * kick, 1, 1 + 2 * kick, 1], [-.75 + .34 * hit, .62, .5]), glow: 1 + 2.2 * kick }); sparks(s, seed);
}
function card(t, a) {                                             // the app speaks up
  if (a <= 0) return; const k = out(a / .6), y = mix(-150, TALL ? 250 : 54, k), w = 880, x = MID - w / 2; W.save(); W.shadowColor = "#122a9955"; W.shadowBlur = 40; W.shadowOffsetY = 14; W.fillStyle = "#fffdf6"; W.beginPath(); W.roundRect(x, y, w, 132, 34); W.fill(); W.restore(); W.strokeStyle = INK; W.lineWidth = 3; W.beginPath(); W.roundRect(x, y, w, 132, 34); W.stroke();
  W.fillStyle = "#e8b44a"; W.beginPath(); W.arc(x + 74, y + 66, 40, 0, 7); W.fill(); W.lineWidth = 3; W.strokeStyle = "#fffdf6"; W.beginPath(); W.arc(x + 74, y + 66, 32, 0, 7); W.stroke(); font(44, 800, "Caps", 0); W.fillStyle = "#fffdf6"; W.textAlign = "center"; LOGO ? W.drawImage(BADGE, x + 74 - 28, y + 38, 56, 56 * BADGE.height / BADGE.width) : W.fillText(NAME[0], x + 74, y + 82); W.textAlign = "left"; font(30, 800); W.fillStyle = INK; W.fillText(NAME, x + 138, y + 52); font(44, 500, "Quill", -.01); W.fillStyle = "#0b1a55"; { const q = Math.min(1, 710 / W.measureText(t).width); font(44 * q, 500, "Quill", -.01); } W.fillText(t, x + 138, y + 102);
}
function label(t, a) {                                            // a paper label, as under a statue
  if (a <= 0) return; const k = out(a / .6), y = mix(Y + 150, TALL ? 1500 : 945, k), x = MID - 480; W.fillStyle = "#fffaf0"; W.strokeStyle = INK; W.fillRect(x, y, 960, 104); W.lineWidth = 3; W.strokeRect(x, y, 960, 104); W.lineWidth = 1.5; W.strokeRect(x + 10, y + 10, 940, 84); font(66, 500, "Quill", -.01); W.fillStyle = INK; W.textAlign = "center"; { const q = Math.min(1, 890 / W.measureText(t).width); font(66 * q, 500, "Quill", -.01); } W.fillText(t, MID, y + 72);
}
const dusk = () => { const g = W.createLinearGradient(0, TALL ? 1100 : 700, 0, Y); g.addColorStop(0, "#0a050200"); g.addColorStop(TALL ? .42 : .6, TALL ? "#0a0502f2" : "#0a0502b0"); g.addColorStop(1, TALL ? "#0a0502" : "#0a0502d8"); W.fillStyle = g; W.fillRect(0, TALL ? 1100 : 700, X, Y); };   // so that words can be read on gold
const GRID = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], ACROSS = TALL ? 3 : 6, spot = (i) => [(i % ACROSS - (ACROSS - 1) / 2) * .98, ((GRID.length / ACROSS - 1) / 2 - Math.floor(i / ACROSS)) * 1.02 + (TALL ? .55 : .24)];
function list(s) {
  const every = 1.5, coins = [], X0 = TALL ? -.60 : .40, H = (i) => (TALL ? .55 : .81) - i * .54; LIST.forEach(([id], i) => { const a = s - i * every - .4; if (a < -.5) return; const h = a < 0 ? (-a * 2) ** 2 * 1.2 : .10 * Math.exp(-a * 3) * Math.abs(Math.sin(a * 7)); coins.push(coin([X0 - .16, H(i), h], .24, id, { turn: .8 * Math.exp(-Math.max(0, a) * 1.6) * Math.cos(a * 4) + .10 * Math.sin(1 + i), tip: -.05 })); });
  gold(coins, { eye: [0, 0, 4], fov: 32, seed: N, lights: lit([1, 1, 1.6, 1], [-.6 + .16 * ease(s / 7), .66, .5]) }); const px = (x, y) => [MID + x / (4 * Math.tan(rad(16))) * 540, Y / 2 - y / (4 * Math.tan(rad(16))) * 540];
  LIST.forEach(([, t, u], i) => { const a = s - i * every - .4, [x, y] = px(X0 + .17, H(i)); say(t, x, y + 2, 48, a, { align: "left", ink: GILT, rise: 0 }); say(u, x, y + 54, 42, a - .25, { align: "left", face: "Quill", weight: 400, rise: 0 }); });
  HEADLINE.forEach((t, i) => say(t, TALL ? 70 : 110, (TALL ? 210 : 420) + 110 * i, 92, s - .1 - .4 * i, { align: "left", wide: TALL ? 940 : 830 }));
}
const turnBy = (v, a, t) => { const c = Math.cos(t), s = Math.sin(t), d = v[0] * a[0] + v[1] * a[1] + v[2] * a[2], x = cross(a, v); return v.map((q, i) => q * c + x[i] * s + a[i] * d * (1 - c)); };
// The last coin: it falls, spins on its edge, wobbles faster and faster and lies down with its head up. While it stands its picture turns with it; while it wobbles only its edge runs round.
const REST = 8.6, UP = 2.2, lean = (s) => s >= REST ? 0 : 1.547 * (1 - clamp((s - UP) / (REST - UP))) ** .62, ROLL = [[0, 0]], STEP = .01; for (let s = 0; s < REST; s += STEP) { const [f, q] = ROLL[ROLL.length - 1], d = STEP * (1.7 + 2.6 * clamp((s - UP) / (REST - UP)) ** 4); ROLL.push([f + d, q + d * (1 - Math.cos(lean(s)))]); }
function spin(s) {
  const r = .5, th = lean(s), [f0, q0] = ROLL[Math.min(ROLL.length - 1, Math.round(s / STEP))], q = q0 - ROLL[ROLL.length - 1][1], f = f0 - ROLL[ROLL.length - 1][1] - Math.PI / 2, a = [-Math.sin(f), 0, Math.cos(f)]; const drop = s < .8 ? 2.4 * (1 - (s / .8) ** 2) : .34 * Math.abs(Math.sin((s - .8) * 2.6)) * Math.exp(-(s - .8) * 1.7);
  const flat = (v) => turnBy(turnBy(v, [0, 1, 0], -q), a, th), u = flat([1, 0, 0]), v = flat([0, 0, -1]), y = r * Math.sin(th) + .038 * Math.cos(th) + drop, up = ease((s - 3.8) / 4.6), calm = ease((s - 6.8) / 2);
  gold([coin([0, y, 0], r, 15, { axes: [u, v] })], { floor: 0, eye: go([.25, .75, 2.6], [0, 2.35, .62], up), at: go([0, .48, 0], [0, 0, .02], up), fov: mix(34, 32 - .12 * Math.max(0, s - REST), up), seed: N, lights: lit([mix(.38, .9, calm), .7, mix(1.9, .55, calm), .7], go([-.6, .7, .5], [-.98 + .06 * Math.max(0, s - 8), .55, .05], up)).map(([d, c, p], i) => [d, c, mix(i === 0 ? 2.5 : 3, p, calm)]) });
}
//             beats, what is seen (s: beats since the shot began, k: 0 to 1)
const T0 = { fov: 38 }, SHOTS = [
  [4, (s, k) => { gold([coin([0, 0, 0], 1.6, 16, { turn: .32 - .1 * k, tip: .1 })], { eye: go([-.55, .75, 2.3], [-.15, .35, 2.05], k), at: go([-.5, .55, 0], [-.2, .2, 0], k), fov: 34, seed: N, lights: lit([1.25, .7, .15, .4], go([-1, .05, .30], [.35, .8, .42], ease(k))) }); dusk(); say(OLD[0], MID, low(940), 96, s - .4); }],
  [3, (s, k) => { gold([coin([0, 0, 0], 1.6, 17, { turn: -.3 + .1 * k, tip: -.08 })], { eye: go([.45, .1, 2.0], [.2, .1, 2.4], k), at: go([.2, .15, 0], [.05, .05, 0], k), fov: 34, seed: N, lights: lit([1.25, .7, .15, .4], go([1, .1, .3], [-.3, .8, .4], ease(k))) }); dusk(); say(OLD[1], MID, low(940), 96, s - .1); }],
  [3, (s, k) => { gold([coin([0, 0, 0], 1.02, 2, { turn: -.9 + 1.0 * out(k, 2), tip: .05 })], { eye: [0, -.2, 3.8 + .4 * k], at: [0, -.2, 0], fov: 34, seed: N, lights: lit(1, [-.8 + .5 * k, .6, .45]) }); say(OLD[2], MID, low(1030), 110, s - .1, { ink: GILT }); }],
  [5, (s, k) => { temple({ of: "chair", eye: go([1.0, 1.7, 13], [.35, 1.75, 6.9], settle(s, 2.6)), at: go([0, 3.4, 0], [0, 2.75, 0], settle(s, 2.6)), fov: 40, draw: .02 + s * .66, seed: N }); say(NOW[0], MID, high(150), 92, s - .5, { ink: INK, wide: TALL ? 700 : 1500 }); say(NOW[1], MID, high(262), 92, s - 2.2, { ink: INK, wide: TALL ? 740 : 1500 }); }],
  [4, (s, k) => { temple({ of: "chair", eye: go([-1.5, 1.5, 4.6], [-1.0, 1.7, 4.2], settle(s, 1.6)), at: [.0, 2.32, 0], fov: 39.5, seed: N }); card(CARDS[0], s - 1); }],
  [3, (s) => struck(3, s - 1)],
  [3, (s, k) => { temple({ of: "clock", size: 2.1, eye: go([1.5, 1.0, 4.4], [1.1, 1.1, 4.1], settle(s, 1.4)), at: [0, 2.45, 0], fov: 41, sun: [-.7, .6, .7], seed: N }); card(CARDS[1], s - .4); }],
  [3, (s) => struck(4, s - 1)],
  [3, (s, k) => { temple({ of: "plant", size: 2.1, eye: go([-.4, 2.3, 4.4], [-.2, 2.4, 3.9], settle(s, 1.4)), at: [0, 2.62, 0], fov: 40, sun: [.7, .7, .6], seed: N }); card(CARDS[2], s - .4); }],
  [3, (s) => struck(5, s - 1)],
  ...[6, 7, 8, 9, 10, 11, 12, 13].map((id, i) => [2, (s) => struck(id, s, { turn: .3 + .06 * (i % 3), tip: [.12, -.12, 0][i % 3], near: 3.75 })]),
  [6, (s, k) => { const c = GRID.map((id, i) => { const [x, y] = spot(i), t = clamp((s - .8 - (i % ACROSS) * .22 - Math.floor(i / ACROSS) * .3) / 1.6), h = clamp(s * 3 - i * .18); return coin([x, y, (1 - out(h)) * 3], .44, id, { turn: ease(t) * Math.PI * 2 + .12 * Math.sin(s + i) }); }); gold(c, { eye: [0, 0, (TALL ? 5.5 : 6.4) - .3 * k], fov: 34, seed: N, lights: lit(1, [-.9 + 1.2 * k, .66, .5]) }); const n = Math.round(TOTAL * out(s / 3.4, 2)); say(SUM(n), MID, TALL ? 1590 : 960, 100, s - .4, { ink: GILT, ...(TALL ? { wide: 780 } : {}) }); }],
  [3, (s) => { const c = GRID.map((id, i) => coin([...spot(i), 0], .44, id, { turn: .12 * Math.sin(6 + s + i) })); gold(c, { eye: [0, 0, TALL ? 5.2 : 6.1], fov: 34, seed: N, lights: lit([.10, .10, .25, .08]), glow: .5 }); say(HUSH, MID, TALL ? 1590 : 960, 100, s - .1, TALL ? { wide: 780 } : {}); }],
  [4, (s) => { struck(3, s, { turn: .5, near: 5.4 }); say(BUT, MID, low(1000), 120, s - .1, { ink: GILT }); }],
  [8, list],
  [6, (s, k) => { temple({ of: "bust", size: 1.9, eye: go([.0, 1.6, 9.5], [0, 1.8, 7.6], settle(s, 2.4)), at: [0, 2.6, 0], fov: 44, draw: .1 + s * 1.2, seed: N }); if (!LOGO) say(NAME, MID, TALL ? 480 : 300, 330, s - .3, { ink: INK, weight: 800 }); else { const f = Math.min((X - 160) / BADGE.width, 250 / BADGE.height) * (.94 + .06 * out((s - .3) / .8)); W.globalAlpha = clamp((s - .3) * 3); W.drawImage(BADGE, MID - BADGE.width * f / 2, (TALL ? 370 : 190) - BADGE.height * f / 2, BADGE.width * f, BADGE.height * f); W.globalAlpha = 1; } label(TAGLINE, s - 1.6); }],
  [14, spin],
];
const STARTS = SHOTS.map((_, i) => SHOTS.slice(0, i).reduce((a, x) => a + x[0], 0)), END = STARTS[STARTS.length - 1] + SHOTS[SHOTS.length - 1][0];
let BADGE; const ready = Promise.all([...(LOGO ? [load(`assets/${LOGO}`).then((i) => { BADGE = i; })] : []), document.fonts.load("800 90px Caps"), document.fonts.load("italic 400 60px Quill"), ...[...new Set(COINS.map((c) => c.of))].map(async (n) => { RELIEF[n] = await load(`assets/reliefs/${n}.webp`); })]).then(press);
stage.draw(async (t) => { await ready; N = Math.round(t * FPS); const b = N / FPS / BEAT; let q = 0; while (q + 1 < SHOTS.length && b >= STARTS[q + 1] - 1e-6) q++; const s = b - STARTS[q]; W.setTransform(1, 0, 0, 1, 0, 0); W.clearRect(0, 0, X, Y); SHOTS[q][1](s, s / SHOTS[q][0]); });
