const S = 1080, TAU = Math.PI * 2, { sin, cos, min, max, abs, exp, floor, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, p) => a + (b - a) * p, ramp = (x, a, b) => clamp((x - a) / (b - a));
const soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
const board = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d");

// ---------------------------------------------------------------- the library: p goes from 0 to 1 in time, the answer is how far the door is shut
const ease = {
  linear: (p) => p,
  easeOut: (p) => 1 - (1 - p) ** 3,
  easeIn: (p) => p ** 4,
  spring: (p) => p === 1 ? 1 : 1 - exp(-4.6 * p) * (cos(12 * p) + 4.6 / 12 * sin(12 * p)),
  anticipate: (p) => p * p * (3 - 2 * p) - 12.5 * p * p * (1 - p) ** 4,
  steps: (p) => floor(p * 6 + 1e-9) / 6,
  easeInOut: (p) => p * p * p * (p * (6 * p - 15) + 10),
  ajar: (p) => .9 * (1 - (1 - p) ** 3),
};

for (const [name, f] of Object.entries(ease)) if (abs(f(0)) > 1e-9 || abs(f(1) - (name === "ajar" ? .9 : 1)) > 1e-9) throw new Error(name + " does not end where it says");

// ---------------------------------------------------------------- the film: when each room is cut to, when its door begins to move, and for how long
const D = 1.2;
const TITLE = 2.2;                       // until here the first room carries the title
const SHOTS = [
  { curve: "linear", from: 0, go: 2.8, line: ["Nobody closes", "a door like that."] },
  { curve: "easeOut", from: 4.9, go: 5.4, line: ["Somebody", "who lives here."] },
  { curve: "easeIn", from: 7.4, go: 7.8, line: ["Somebody", "who used to."] },
  { curve: "spring", from: 10.4, go: 10.8, line: ["Somebody", "with two soups."] },
  { curve: "anticipate", from: 12.9, go: 13.4, line: ["Somebody with one", "more thing to say."] },
  { curve: "steps", from: 15.7, go: 16.1, line: ["Somebody who thinks", "we can’t hear."] },
  { curve: "easeInOut", from: 18.3, go: 18.7, takes: 3.6, line: ["Somebody who just", "got her to sleep."] },
  { curve: "ajar", from: 23.1, go: 23.6, line: ["Somebody", "who knows you."] },
];
const MORE = 25.9, WIDER = 26.4;         // “Bit more.”, and the door gives a bit more
if (SHOTS.filter((s) => s.takes).length !== 1) throw new Error("all but one take the same time");
for (const [i, s] of SHOTS.entries()) { s.takes ??= D; s.to = SHOTS[i + 1]?.from ?? 99; s.shut = s.go + s.takes; }
const shotAt = (t) => SHOTS.findLast((s) => t >= s.from - 1e-6);
const SLAM = SHOTS[2].shut;
// The one number: 0 is open, 1 is shut, below 0 further open, above 1 through the frame and out on our side.
const shutness = (s, t) => s.curve === "ajar" && t > WIDER ? mix(.9, .74, ease.easeOut(ramp(t, WIDER, WIDER + D))) : ease[s.curve](ramp(t, s.go, s.shut));

// The light of the other room, by the second.
const PARTY = [[1, .10, .55], [1, .42, .05], [.05, .62, 1], [.62, .16, 1]];
const party = (t) => { const k = t / .52, i = floor(k), p = soft((k - i - .5) * 3 + .5), a = PARTY[i % 4], b = PARTY[(i + 1) % 4]; return a.map((v, n) => mix(v, b[n], p)); };
const GLOW = {
  linear: () => [.60, .86, 1], easeOut: () => [1, .52, .13], easeIn: () => [1, .20, .06], spring: () => [.80, 1, .36], anticipate: (t) => party(t - SHOTS[4].from),
  steps: () => [.36, 1, .78], easeInOut: () => [.80, .26, .36], ajar: () => [1, .60, .15],
};

// ---------------------------------------------------------------- the room, in metres: the wall is z = 0, the floor y = 0, we stand at z = 5.2
const EYE = [0, 1.5, 5.2], FAR = 1664, TOP = 188;      // a lens with shift: the wall is flat to the picture, 320 pixels to the metre
const HINGE = .21875, WIDE = .88, TALL = 1.95, OPEN = 72 * PI / 180;
const BOARD = .2, BOARDS = 12, GAP = .8, LEAN = .215;    // twelve boards, one for each twelfth of the time; how wide the light is; how far it leans per metre
const see = (x, y, z) => { const k = FAR / (EYE[2] - z); return [540 + x * k, TOP + (EYE[1] - y) * k, k]; };

// ---------------------------------------------------------------- the other rooms, painted flat, only what the gap can show
const RX = 600, RY = 30, RW = 300, RH = 650, room = board(RW * 1.5, RH * 1.5);
const BACK = -2.4;
const shade = board(RW * 1.5, RH * 1.5);
// A shadow is one shape: drawn whole by itself, then laid over the wall, softer the further the body stands from it.
function shadow(g, tint, blur, paint) { const h = shade; h.setTransform(1, 0, 0, 1, 0, 0); h.clearRect(0, 0, h.canvas.width, h.canvas.height); h.setTransform(1.5, 0, 0, 1.5, -RX * 1.5, -RY * 1.5); h.fillStyle = h.strokeStyle = `rgb(${tint.slice(0, 3)})`; paint(h); g.save(); g.globalAlpha = tint[3]; g.filter = `blur(${blur * 1.5}px)`; g.drawImage(h.canvas, RX, RY, RW, RH); g.restore(); }
function figure(g, x, z, high, { lean = 0, arms = [.25, -.25], bend = [0, 0], fat = 1, step = 0, skirt = 0, head = 1 } = {}) {
  const [px, py, k] = see(x, 0, z), h = high * k; g.save(); g.translate(px, py); g.scale(h, h);
  const limb = (...p) => { for (let i = 0; i + 1 < p.length; i++) { const [a, b, r] = p[i], [c, d, q] = p[i + 1], n = Math.atan2(d - b, c - a); g.beginPath(); g.arc(a, b, r * fat, n + PI / 2, n - PI / 2); g.arc(c, d, q * fat, n - PI / 2, n + PI / 2); g.fill(); } };
  limb([-.045, -.50, .052], [-.052 - step, -.27, .036], [-.055 - step * .5, -.03, .021], [-.085 - step * .5, -.012, .013]); limb([.045, -.50, .052], [.052 + step, -.27, .036], [.055 + step * .3, -.03, .021], [.085 + step * .3, -.012, .013]);
  g.rotate(lean); g.beginPath(); g.moveTo(-.092 * fat, -.47); g.bezierCurveTo(-.085 * fat, -.60, -.06 * fat, -.62, -.108 * fat, -.795); g.quadraticCurveTo(-.03, -.845, 0, -.845); g.quadraticCurveTo(.03, -.845, .108 * fat, -.795); g.bezierCurveTo(.06 * fat, -.62, .085 * fat, -.60, .092 * fat, -.47); if (skirt) { g.lineTo(.17 * fat, -.30); g.quadraticCurveTo(0, -.27, -.17 * fat, -.30); } g.fill();
  for (const s of [0, 1]) { const m = s ? 1 : -1, a = arms[s], b = a + bend[s], ex = m * .098 * fat + sin(a) * .165, ey = -.775 + cos(a) * .165; limb([m * .098 * fat, -.775, .030], [ex, ey, .022], [ex + sin(b) * .15, ey + cos(b) * .15, .015], [ex + sin(b) * .185, ey + cos(b) * .185, .019]); }
  limb([0, -.80, .040], [0, -.87, .030]); g.beginPath(); g.ellipse(0, -.856 - .066 * head, .050 * head, .066 * head, 0, 0, TAU); g.fill(); if (skirt) { g.beginPath(); g.ellipse(-.012, -.935, .066, .075, .2, 0, TAU); g.fill(); limb([-.04, -.92, .035], [-.06, -.83, .02]); } g.restore();
}
const ROOMS = (() => {
  const wall = (g, a, b) => { const y = see(0, 0, BACK)[1], w = g.createLinearGradient(0, RY, 0, y); w.addColorStop(0, a); w.addColorStop(1, b); g.fillStyle = w; g.fillRect(RX, RY, RW, y - RY + 1); };
  const ground = (g, a, b) => { const y = see(0, 0, BACK)[1], w = g.createLinearGradient(0, y, 0, RY + RH); w.addColorStop(0, a); w.addColorStop(1, b); g.fillStyle = w; g.fillRect(RX, y, RW, RH); };
  const box = (g, x, y, w, h, z = BACK) => { const [a, b, k] = see(x, y + h, z); g.fillRect(a, b, w * k, h * k); };
  const lamp = (g, x, y, r, c, z = BACK) => { const [a, b, k] = see(x, y, z), f = g.createRadialGradient(a, b, 0, a, b, r * k); f.addColorStop(0, c); f.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = f; g.fillRect(RX, RY, RW, RH); };
  const skirting = (g, c) => { g.fillStyle = c; box(g, 0, 0, 3, .11); g.fillStyle = "rgba(0,0,0,.25)"; box(g, 0, .105, 3, .012); };
  return {
    // Lockers, all alike, and nobody.
    linear(g) {
      wall(g, "#d6eef5", "#9cc3cf"); ground(g, "#6f98a6", "#c2dde4");
      for (let i = 0; i < 6; i++) { const x = .5 + i * .3; g.fillStyle = i % 2 ? "#5f9db2" : "#69a8bc"; box(g, x, .1, .292, 1.75); g.fillStyle = "rgba(255,255,255,.55)"; box(g, x, .1, .012, 1.75); g.fillStyle = "rgba(20,60,72,.5)"; box(g, x + .286, .1, .01, 1.75); for (let k = 0; k < 4; k++) box(g, x + .08, 1.62 + k * .035, .13, .011); box(g, x + .235, 1, .018, .07); g.fillStyle = "#f5fbfc"; box(g, x + .1, 1.45, .09, .06); }
      g.fillStyle = "rgba(20,60,72,.45)"; box(g, .3, 1.85, 3, .02); g.fillStyle = "#23505f"; box(g, .3, 0, 3, .1);
    },
    // A lamp, two pictures, a plant.
    easeOut(g) {
      wall(g, "#e8923a", "#d9772a"); ground(g, "#8a4316", "#b5602a"); skirting(g, "#f0b06a"); lamp(g, 1.28, 1.2, 1.1, "rgba(255,236,170,.95)");
      g.fillStyle = "#6b2c12"; box(g, .96, .74, .66, .045); box(g, 1.0, 0, .035, .74); box(g, 1.54, 0, .035, .74);
      g.fillStyle = "#fff5cf"; { const [a, b, k] = see(1.28, 1.05, BACK); g.beginPath(); g.moveTo(a - .1 * k, b - .24 * k); g.lineTo(a + .1 * k, b - .24 * k); g.lineTo(a + .17 * k, b); g.lineTo(a - .17 * k, b); g.fill(); } g.fillStyle = "#1f5c57"; { const [a, b, k] = see(1.28, .9, BACK); g.beginPath(); g.ellipse(a, b, .06 * k, .115 * k, 0, 0, TAU); g.fill(); }
      for (const [x, y, w, h, c] of [[.78, 1.32, .26, .34, "#1c6f78"], [.80, 1.75, .22, .17, "#d8452e"], [1.5, 1.5, .2, .3, "#efe2c4"]]) { g.fillStyle = "#4b1d0c"; box(g, x, y, w, h); g.fillStyle = "#fbeed2"; box(g, x + .02, y + .02, w - .04, h - .04); g.fillStyle = c; box(g, x + .05, y + .05, w - .1, h - .1); }
      g.strokeStyle = "#27512c"; g.lineWidth = 5; for (let i = 0; i < 9; i++) { const [a, b, k] = see(.84, .42, -2.1), q = -1.9 + i * .42; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + cos(q - .5) * .2 * k, b - .42 * k, a + sin(q * .8) * .3 * k, b - (.36 + .1 * sin(i * 2.7)) * k); g.stroke(); } g.fillStyle = "#e9dcc6"; box(g, .73, 0, .22, .44, -2.1);
    },
    // One bulb, a suitcase, and a shadow that is not finished talking.
    easeIn(g, t) {
      wall(g, "#e23a14", "#b02208"); ground(g, "#5d0f04", "#932008"); skirting(g, "#7c1605"); lamp(g, 1.0, 1.9, 1.5, "rgba(255,170,90,.85)");
      const q = sin(t * 9) * .22; shadow(g, [60, 4, 0, .74], 4, (h) => figure(h, 1.22, BACK, 1.95, { arms: [-.85, 2.0 + q], bend: [1.75, .75 + q], fat: 1.12, lean: -.06 }));
      const Z = -1.35, x = .70; g.fillStyle = "rgba(30,2,0,.6)"; box(g, x - .04, -.03, .52, .07, Z); g.fillStyle = "#12343f"; box(g, x, .03, .44, .56, Z); g.fillStyle = "#1d5160"; box(g, x + .02, .05, .4, .52, Z); g.fillStyle = "#e6b04c"; for (const a of [.08, .32]) box(g, x + a, .03, .035, .56, Z); g.strokeStyle = "#12343f"; g.lineWidth = 6; const [a, b, k] = see(x + .22, .59, Z); g.strokeRect(a - .07 * k, b - .06 * k, .14 * k, .08 * k);
    },
    // Tiles, a rail of pans, and steam.
    spring(g, t) {
      wall(g, "#e6f3b4", "#b9cf86"); ground(g, "#56634a", "#8fa06f"); g.strokeStyle = "rgba(70,96,40,.6)"; g.lineWidth = 2; for (let i = 0; i < 24; i++) { const [a] = see(.4 + i * .1, 0, BACK), [, b] = see(0, i * .1, BACK); g.beginPath(); g.moveTo(a, RY); g.lineTo(a, 516); g.moveTo(RX, b); g.lineTo(RX + RW, b); g.stroke(); }
      g.fillStyle = "#c9d2c6"; box(g, .3, .84, 3, .06); g.fillStyle = "#4d5c54"; box(g, .3, .1, 3, .74); g.fillStyle = "#2c3833"; box(g, .78, .2, .42, .5); g.fillStyle = "#ff9d3c"; box(g, .84, .30, .30, .28); g.fillStyle = "#c9d2c6"; box(g, .80, .73, .38, .02); g.fillStyle = "#dfe7dc"; box(g, .3, .78, 3, .02); g.fillStyle = "#59645c"; box(g, .3, 1.86, 3, .025);
      for (const [i, [x, r, c]] of [[.80, .13, "#c4632c"], [1.12, .16, "#4c5752"], [1.44, .12, "#c4632c"]].entries()) { const [a, b, k] = see(x, 1.86, BACK), w = .05 * sin(t * 5 + i * 2); g.save(); g.translate(a, b); g.rotate(w); g.fillStyle = "#333c38"; g.fillRect(-.012 * k, 0, .024 * k, .22 * k); g.fillStyle = c; g.beginPath(); g.arc(0, (.2 + r) * k, r * k, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,230,.35)"; g.beginPath(); g.arc(-.03 * k, (.17 + r) * k, r * .6 * k, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = "#1f6f6a"; box(g, .82, .9, .34, .26); g.fillStyle = "#58aaa2"; box(g, .85, .9, .04, .26); g.fillStyle = "#184f4c"; box(g, .79, 1.14, .4, .03); for (const x of [1.3, 1.42, 1.54]) { g.fillStyle = "#fffdf0"; box(g, x, 1.5, .09, .17); }
      for (let i = 0; i < 26; i++) { const q = (t * .42 + i * .618) % 1, x = 1 + .18 * sin(i * 3.3) + .25 * q * sin(q * 4 + i), [a, b, k] = see(x, 1.12 + q * 1.1, -2), r = (.1 + .3 * q) * k, f = g.createRadialGradient(a, b, 0, a, b, r), v = .42 * sin(PI * q); f.addColorStop(0, `rgba(255,255,248,${v})`); f.addColorStop(1, "rgba(255,255,248,0)"); g.fillStyle = f; g.fillRect(a - r, b - r, 2 * r, 2 * r); }
    },
    // Three people dancing in coloured light, and bunting.
    anticipate(g, t) {
      const as = (c, k) => `rgb(${c.map((v) => Math.round(255 * min(1, k * v ** .45)))})`, c = party(t), d = party(t + 1.0); wall(g, as(c, .95), as(c, .8)); ground(g, as(c, .35), as(c, .7));
      for (const [x, y, r] of [[1.55 + .1 * sin(t * 2), 1.75, .8], [.72, .7, .7]]) lamp(g, x, y, r, as(d, 1).replace("rgb", "rgba").replace(")", ",.7)"));
      shadow(g, [38, 2, 52, .84], 3, (g) => { for (const [x, h, k, z, skirt] of [[.84, 1.56, 0, -2.3, 1], [1.36, 1.76, 1.7, -2.2, 0]]) { const b = t / .52 * PI + k, up = sin(b); g.save(); g.translate(0, -6 * abs(up)); figure(g, x + .03 * up, z, h, { skirt, lean: .10 * up, arms: skirt ? [-2.5 + .3 * up, 1.1 + .4 * up] : [-1.0 - .3 * up, 2.7 + .25 * up], bend: skirt ? [.5 + .3 * up, 1.3] : [-1.5, -.6 + .3 * up], step: .03 * abs(up) }); g.restore(); } });
      for (let i = 0; i < 9; i++) { const x = .5 + i * .16, [a, b, k] = see(x, 2.0 - .16 * sin(PI * i / 8), -1.7); g.fillStyle = ["#ffe04a", "#fff", "#ff5a4d"][i % 3]; g.beginPath(); g.moveTo(a - .06 * k, b); g.lineTo(a + .06 * k, b); g.lineTo(a, b + .15 * k); g.fill(); }
    },
    // A bathroom, tiled to the top, and somebody small who should not be up.
    steps(g, t) {
      wall(g, "#8fe9cc", "#5fcfae"); ground(g, "#2b7f6c", "#54ab94"); lamp(g, 1.3, 1.7, .9, "rgba(240,255,244,.9)"); g.strokeStyle = "rgba(235,255,248,.7)"; g.lineWidth = 1.6; for (let i = 0; i < 18; i++) { const [a] = see(.35 + i * .15, 0, BACK), [, b] = see(0, i * .15, BACK); g.beginPath(); g.moveTo(a, RY); g.lineTo(a, 516); g.moveTo(RX, b); g.lineTo(RX + RW, b); g.stroke(); }
      g.fillStyle = "#e8fff6"; box(g, 1.18, 1.28, .5, .56); g.fillStyle = "#a9efe0"; box(g, 1.21, 1.31, .44, .5); g.fillStyle = "#f6fffb"; box(g, 1.12, .76, .62, .16); box(g, 1.34, 0, .16, .76); g.fillStyle = "rgba(20,90,74,.35)"; box(g, 1.12, .74, .62, .03); g.fillStyle = "#ff6a4a"; box(g, 1.24, .92, .05, .1);
      shadow(g, [3, 62, 52, .82], 2.5, (g) => { const w = t * 5; figure(g, .94, -2.1, .92, { arms: [-.2, .35], bend: [0, 1.2], fat: 1.38, head: 1.75, step: .025 * sin(w) }); const [a, b, k] = see(.74, .34, -2.1); g.beginPath(); g.ellipse(a, b, .06 * k, .09 * k, .2, 0, TAU); g.ellipse(a - .02 * k, b - .12 * k, .045 * k, .045 * k, 0, 0, TAU); g.fill(); g.lineWidth = .03 * k; for (const m of [-.05, .015]) { g.beginPath(); g.moveTo(a + m * k, b - .14 * k); g.lineTo(a + (m * 1.6 - .01) * k, b - .27 * k); g.stroke(); } });
    },
    // A cot, and the shadow of a mobile that has nearly stopped.
    easeInOut(g, t) {
      wall(g, "#c65a68", "#a8404f"); ground(g, "#4d1520", "#7a2734"); skirting(g, "#d98691"); lamp(g, 1.5, .7, 1.5, "rgba(255,196,170,.8)");
      g.save(); g.filter = "blur(3px)"; g.fillStyle = g.strokeStyle = "rgba(80,10,28,.75)"; g.lineWidth = 2.4; const turn = 2.6 * (1 - exp(-t * .35)), [a, b, k] = see(1.12, 1.95, BACK); g.beginPath(); g.moveTo(a, RY); g.lineTo(a, b); g.stroke();
      for (let i = 0; i < 4; i++) { const q = turn + i * TAU / 4, x = a + cos(q) * .34 * k, y = b + (.3 + .07 * sin(i * 5)) * k; g.beginPath(); g.moveTo(a, b); g.lineTo(x, b + .03 * k); g.lineTo(x, y); g.stroke(); g.save(); g.translate(x, y + .06 * k); g.scale(.35 + .65 * abs(sin(q)), 1); g.beginPath(); if (i % 2) { g.arc(0, 0, .085 * k, .6, TAU - .6); g.arc(.05 * k, 0, .062 * k, TAU - .9, .9, true); } else for (let n = 0; n < 10; n++) g.lineTo(sin(n * PI / 5) * (n % 2 ? .04 : .09) * k, -cos(n * PI / 5) * (n % 2 ? .04 : .09) * k); g.fill(); g.restore(); } g.restore();
      g.fillStyle = "#f4c8c4"; const Z = -1.7; box(g, .7, .86, 1.3, .06, Z); box(g, .7, .3, 1.3, .05, Z); for (let i = 0; i < 9; i++) box(g, .72 + i * .115, .33, .028, .54, Z); box(g, .7, 0, .05, .92, Z); g.fillStyle = "rgba(255,238,226,.55)"; box(g, .74, .35, 1.2, .16, Z);
    },
    // The landing, striped paper, and whoever it is.
    ajar(g, t) {
      wall(g, "#f7c25a", "#e39d35"); ground(g, "#8d4f1a", "#c27a33"); g.fillStyle = "rgba(255,240,190,.45)"; for (let i = 0; i < 14; i++) box(g, .4 + i * .12, .1, .05, 2.4); skirting(g, "#fbe3ab"); lamp(g, 1.05, 1.5, 1.2, "rgba(255,248,206,.8)");
      const away = soft(ramp(t, WIDER + D + .25, WIDER + D + 1.2)); shadow(g, [84, 30, 8, .84], 3, (h) => figure(h, 1.28 + .55 * away, -1.7, 1.74, { arms: [-1.0, .16], bend: [-.75, .25], fat: 1.02, skirt: 1 }));
    },
  };
})();

// ---------------------------------------------------------------- the picture
const film = document.getElementById("film"), gl = film.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
const program = (code) => {
  const make = (kind, text) => { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, make(gl.VERTEX_SHADER, "#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }"));
  gl.attachShader(p, make(gl.FRAGMENT_SHADER, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n" + code)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}; return { p, u: (n) => at[n] ??= gl.getUniformLocation(p, n) };
};
const texture = (unit, filter = gl.LINEAR) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };

const world = program(`
    uniform sampler2D curve, room; uniform float now, eNow, keep, angle, gain, swing, lift, sill, feet, feetX; uniform vec3 glow; uniform vec4 patchAt[8]; uniform vec3 patchGlow[8];
    out vec4 colour;
    const float X0 = ${HINGE}, W = ${WIDE}, H = ${TALL}, X1 = X0 + W, PI = 3.14159265;
    const vec3 PINK = vec3(.94, .185, .255), GREEN = vec3(.008, .175, .118), FLOOR = vec3(.62, .73, .79), COAT = vec3(1., .52, .010), DUSK = vec3(.66, .80, 1.);
    ${NOISE}
    float box(vec2 p, vec2 a, vec2 b) { vec2 c = (a + b) * .5, d = abs(p - c) - (b - a) * .5; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }

    // ------------------------------------------------ the light on the floor. Each row of the floor looks at the door once, when its own moment comes, and keeps what it saw.
    vec4 told(float p) { float f = clamp(p, 0., 1.) * 1023.; int i = int(f); return mix(texelFetch(curve, ivec2(i, 0), 0), texelFetch(curve, ivec2(min(i + 1, 1023), 0), 0), fract(f)); }
    float band(vec2 q, float e) { float base = X1 - .004 - q.y * ${LEAN}, edge = base - ${GAP} * (1. - e), lo = min(base, edge), hi = max(base, edge), s = .004 + .009 * q.y; return smoothstep(-s, s, q.x - lo) * smoothstep(-s, s, hi - q.x) * smoothstep(0., s * 1.4, hi - lo); }
    vec3 floorLight(vec2 q) {
      float row = max(q.y, 0.) / ${BOARD * BOARDS}, fall = 1. / (1. + .13 * q.y); vec3 c = glow * band(q, eNow);
      if (row <= now) { vec4 m = told(row); c = max(c, m.rgb * band(q, m.a) * keep); }
      return c * fall;
    }
    // What the lit floor and the open gap give to everything else.
    vec3 bounce(vec3 p, vec3 n) { vec3 c = vec3(0); for (int i = 0; i < 8; i++) { vec3 l = vec3(patchAt[i].x, 0., patchAt[i].y) - p; float r = dot(l, l); l /= sqrt(r); c += patchGlow[i] * patchAt[i].z * max(0., dot(n, l)) * max(0., -l.y + .02) / (PI * r + patchAt[i].z); } return c; }
    vec3 spill(vec3 p, vec3 n) { float g = ${GAP} * abs(1. - eNow), a = g * .62; vec3 c = vec3(0); for (int i = 0; i < 3; i++) { vec3 l = vec3(X1 - g * .5, .35 + float(i) * .6, -.02) - p; float r = dot(l, l); l /= sqrt(r); c += a * max(0., dot(n, l)) * max(0., -l.z) / (PI * r + a); } return c * glow; }

    // ------------------------------------------------ what shiny paint sees: the window behind us, the floor, the gap
    vec3 seen(vec3 p, vec3 r, float rough) {
      vec3 c = vec3(.010, .020, .024) * (1. + r.y);
      if (r.z > .02) { float k = (5.7 - p.z) / r.z; vec3 h = p + r * k; float s = .03 + rough * k; vec2 q = h.xy - vec2(1.38, 2.05), a = abs(q); float w = smoothstep(s, -s, a.x - .40) * smoothstep(s, -s, a.y - .74) * (1. - smoothstep(s, -s, a.x - .022)) * (1. - smoothstep(s, -s, abs(q.y - .12) - .022)); c += DUSK * w * 4.2; }
      if (r.y < -.01 && rough < .2) { float k = -p.y / r.y; vec3 h = p + r * k; if (h.z > 0. && h.z < 5.) c = FLOOR * (floorLight(h.xz) * .8 + .03); }
      if (r.z < -.02 && p.z > 0.) { float k = -p.z / r.z; vec3 h = p + r * k; float s = .01 + rough * k, lo = X1 - ${GAP} * abs(1. - eNow); float in_ = smoothstep(-s, s, h.x - X0) * smoothstep(s, -s, h.x - X1) * smoothstep(s, -s, h.y - H); c = mix(GREEN, PINK, in_) * .16; c += glow * 1.1 * smoothstep(-s, s, h.x - lo) * smoothstep(s, -s, h.x - X1) * smoothstep(s, -s, h.y - H) * smoothstep(0., s, X1 - lo); }
      if (r.z < .2 && p.z < -.02) c = glow * smoothstep(.02, .3, abs(1. - eNow)) * (.10 + .25 * smoothstep(-.2, .5, r.y) + .35 * smoothstep(.02, .0, abs(fract(r.z * 2.2 + .1) - .5) - .16));
      return c;
    }

    // ------------------------------------------------ heights, in metres
    float moulding(float s) { return -.012 * smoothstep(0., .005, s) + .007 * smoothstep(.004, .012, s) * (1. - smoothstep(.014, .026, s)) + .0085 * smoothstep(.048, .072, s); }
    float panel(vec2 q) { vec2 m = vec2(abs(q.x - W * .5), q.y); return min(box(m, vec2(.046, 1.03), vec2(.333, 1.825)), box(m, vec2(.046, .215), vec2(.333, .81))); }
    float leafHigh(vec2 q) { float d = panel(q); return moulding(-d) + .00035 * noise(q * vec2(11., 4.)) + .00010 * noise(q * vec2(70., 11.)) + .00006 * noise(q * 130.); }
    float frameAt(vec2 p) { return max(box(p, vec2(X0, -1.), vec2(X1, H)), -9.); }
    float wallHigh(vec2 p) {
      float a = frameAt(p), t = step(a, .085), h = .0007 * cloud(p * 3.) + mix(.00022 * noise(p * 55.) + .00015 * noise(p * 120.), .00005 * noise(p * vec2(20., 60.)), t);
      float trim = .018 * (smoothstep(.150, .146, p.y) * .45 + smoothstep(.146, .120, p.y) * .55);
      float arch = .010 * smoothstep(.004, .008, a) + .009 * smoothstep(.030, .040, a) + .006 * sin(clamp((a - .052) / .020, 0., 1.) * PI); arch *= smoothstep(.086, .083, a);
      return h + max(trim * step(.084, a), arch);
    }
    float seam(float z) { float k = z / ${BOARD}, d = abs(k - floor(k + .5)) * ${BOARD}; return d; }
    float floorHigh(vec2 q) { float b = floor(q.y / ${BOARD}), d = seam(q.y); return -.004 * smoothstep(.0035, .0008, d) - .0012 * smoothstep(.012, .002, d) + .0008 * noise(vec2(q.x * 2.2, b * 7.)) + .00035 * noise(vec2(q.x * 5., q.y * 60.)) + .0003 * cloud(q * vec2(14., 90.)) + .0016 * (hash(vec2(b, 5.)) - .5) * fract(q.y / ${BOARD}); }

    // ------------------------------------------------ brass
    float capsule(vec3 p, vec3 a, vec3 b, float r) { vec3 d = b - a, q = p - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)) - r; }
    float disc(vec3 p, float r, float h) { vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .002; }
    const vec3 GRIP = vec3(W - .062, .93, .025);
    float brass(vec3 q) { q -= GRIP; float d = disc(q, .030, .004); d = min(d, capsule(q, vec3(0), vec3(0, 0, .046), .010)); float l = capsule(q, vec3(0, 0, .046), vec3(-.115, 0, .046), .0105 - .02 * abs(q.x + .05) * .06); l = min(l, length(q - vec3(-.118, 0, .046)) - .0125); d = min(d, l); vec3 k = q - vec3(0, -.10, 0); d = min(d, disc(k, .021, .003)); d = max(d, -max(min(length(k.xy - vec2(0, .004)) - .0058, max(abs(k.x) - .0032, abs(k.y + .007) - .010)), -.02)); return d; }

    // ------------------------------------------------ the coat, hung from its loop
    const vec3 HOOK = vec3(1.418, 1.63, .045);
    vec3 hung(vec3 p) { p = (p - HOOK) * 1.10; p.z -= lift * max(0., -p.y); float c = cos(swing), s = sin(swing); p.xy = mat2(c, -s, s, c) * p.xy; return p; }
    float collar(vec3 q) { vec3 v = vec3(abs(q.x), q.yz); float d = capsule(v, vec3(.020, -.002, .008), vec3(.066, -.034, .030), .013); return min(d, capsule(v, vec3(.060, -.034, .036), vec3(.030, -.088, .052), .017 - .10 * abs(v.y + .055))); }
    float coat(vec3 q) {
      float s = -q.y, w = .035 + .115 * smoothstep(-.01, .15, s) + .075 * smoothstep(.10, .80, s), dd = .030 + .035 * smoothstep(.0, .3, s);
      float a = q.x / w, folds = (.010 * sin(q.x * 62. + 2.2 * sin(s * 5.) + 1.) + .007 * sin(q.x * 117. - s * 9. + 2.)) * smoothstep(.10, .55, s) + .006 * sin(s * 70. + 9. * abs(q.x)) * smoothstep(.30, .10, s) * smoothstep(.02, .1, s);
      float body = (length(vec2(a, (q.z - folds) / dd)) - 1.) * dd * .75; body = max(body, max(s - .80 - .012 * sin(q.x * 40.), -s - .005));
      float m = q.x > 0. ? 1. : -1.; vec3 v = vec3(abs(q.x), q.y, q.z); float cr = .0016 * sin(s * 61. + m * 2. + 26. * v.x + 3. * sin(s * 17.)) * smoothstep(.5, .3, abs(s - .33) * 1.6);
      float arm = capsule(v, vec3(.125, -.135, .0), vec3(.182 + .012 * m, -.52 - .02 * m, .022), .040 + .010 * smoothstep(.1, .5, s) + cr) * .85; arm = max(arm, s - .545 - .02 * m);
      return min(min(body, arm), collar(q));
    }
    float hookd(vec3 p) { p -= HOOK; return min(min(capsule(p, vec3(0, .018, -.045), vec3(0, .010, .02), .0075), capsule(p, vec3(0, .010, .02), vec3(0, .035, .03), .0075)), disc(p - vec3(0, .018, -.044), .021, .003)); }

    vec3 dusk(vec3 p, vec3 n) { vec3 l = normalize(vec3(-1.35, 1.75, 5.7) - p); float side = mix(1.15, .62, smoothstep(-1.7, 1.7, p.x)); return DUSK * (.200 * max(0., dot(n, l)) * side + .045 * (.6 + .4 * n.y)) ; }
    float fresnel(float c, float f) { return f + (1. - f) * pow(1. - clamp(c, 0., 1.), 5.); }

    vec3 shoot(vec2 px) {
      vec3 eye = vec3(${EYE}), d = normalize(vec3((px.x - 540.) / ${FAR}., (${TOP}. - px.y) / ${FAR}., -1.));
      float best = 1e5; int what = 0; vec3 n, p; vec2 q;
      // the wall, and the hole in it
      float k = -eye.z / d.z; vec3 h = eye + d * k; bool hole = h.x > X0 && h.x < X1 && h.y < H;
      if (h.y > 0. && !hole) { best = k; what = 1; }
      float kf = -eye.y / d.y; if (d.y < 0. && (h.y <= 0. || (hole && (eye + d * kf).z > -.14))) { best = kf; what = 2; }
      if (hole) { float kx = (X1 - eye.x) / d.x; vec3 r = eye + d * kx; if (r.z > -.14 && r.z < 0. && kx < best) { best = kx; what = 3; } float ky = (H - eye.y) / d.y; r = eye + d * ky; if (d.y > 0. && r.z > -.14 && r.z < 0. && ky < best) { best = ky; what = 4; }
        float ks = (-.066 - eye.z) / d.z; r = eye + d * ks; if (ks < best && what == 0 && (r.x > X1 - .014 || r.y > H - .014 || r.x < X0 + .014)) { best = ks; what = 5; } }
      // the leaf, turned about its hinge
      vec3 U = vec3(cos(angle), 0, -sin(angle)), N = vec3(sin(angle), 0, cos(angle)), o = eye - vec3(X0, 0, -.045); vec3 lo = vec3(dot(o, U), o.y, dot(o, N)), ld = vec3(dot(d, U), d.y, dot(d, N));
      vec3 a0 = (vec3(.003, .006, -.017) - lo) / ld, a1 = (vec3(W - .003, H - .004, .025) - lo) / ld, mn = min(a0, a1), mx = max(a0, a1); float t0 = max(max(mn.x, mn.y), mn.z), t1 = min(min(mx.x, mx.y), mx.z); int side = 0;
      if (t0 < t1 && t0 > 0. && t0 < best && (hole || angle < 0. || (eye + d * t0).z > 0.)) { best = t0; what = 6; side = t0 == mn.z ? 0 : t0 == mn.x ? 1 : 2; }
      { vec3 c = GRIP + vec3(-.05, -.04, .025) - lo; float b = dot(c, ld); if (dot(c, c) - b * b < .03) { float t = b - .17; for (int i = 0; i < 40; i++) { float e = brass(lo + ld * t); if (e < .0004) { if (t < best) { best = t; what = 7; } break; } t += e; if (t > b + .17) break; } } }
      bool near_ = abs(h.x - HOOK.x) < .42 && h.y < 1.80 && h.y > .62;
      if (near_) { float t = (.30 - eye.z) / d.z; for (int i = 0; i < 64; i++) { vec3 r = eye + d * t; float e = coat(hung(r)); float g = hookd(r); if (min(e, g) < .0008) { if (t < best) { best = t; what = e < g ? 8 : 9; } break; } t += min(e, g) * .8; if (t > k + .01) break; } }

      p = eye + d * best; vec3 view = -d, c;
      if (what == 0) { vec2 uv = (px - vec2(${RX}, ${RY})) / vec2(${RW}, ${RH}); c = pow(texture(room, uv).rgb, vec3(2.2)) * gain; return c * (1. - .3 * smoothstep(-.14, .0, p.z)); }
      const float E = .0014; vec3 base, light; float gloss = 0., rough = .02;
      if (what == 1) {
        float h0 = wallHigh(p.xy); n = normalize(vec3(h0 - wallHigh(p.xy + vec2(E, 0)), h0 - wallHigh(p.xy + vec2(0, E)), E));
        float a = frameAt(p.xy); bool trim = a < .085 || p.y < .149; base = GREEN * (trim ? 1.12 : 1. + .16 * (cloud(p.xy * 2.1) - .5) + .10 * (noise(p.xy * vec2(26., 9.)) - .5)); gloss = trim ? .05 : .012; rough = trim ? .03 : .3;
        light = dusk(p, n) + bounce(p, n);
        float ao = trim ? 1. : mix(.55, 1., smoothstep(.084, .13, a)) * mix(.6, 1., smoothstep(.149, .20, p.y)); ao *= mix(.72, 1., smoothstep(.0, .05, p.y)); light *= ao;
        // the coat keeps the window's light from the wall
        if (p.x > 1.0 && p.y > .5) { vec3 l = normalize(vec3(-1.35, 1.75, 5.7) - p); float t = .012, s = 1.; for (int i = 0; i < 10; i++) { float e = coat(hung(p + l * t)); s = min(s, .5 + .5 * e / (.05 * t + .004)); t += max(.012, e); if (t > .25) break; } s = clamp(s, 0., 1.); float o = clamp(coat(hung(p + vec3(0, 0, .02))) / .09, 0., 1.); light *= mix(.42, 1., s) * mix(.55, 1., o); }
      } else if (what == 2) {
        vec2 f = p.xz; float h0 = floorHigh(f); n = normalize(vec3(h0 - floorHigh(f + vec2(E, 0)), E, h0 - floorHigh(f + vec2(0, E)))); float b = floor(f.y / ${BOARD}), dd = seam(f.y);
        float grain = noise(vec2(f.x * 7. + b * 31., f.y * 130.)), wear = smoothstep(.66, .82, cloud(vec2(f.x * 3.4 + b * 3.7, f.y * 14.)) + .22 * grain - .03 + .16 * exp(-dot(f - vec2(.75, .25), f - vec2(.75, .25)) * 2.2) + .10 * smoothstep(.012, .003, dd));
        base = FLOOR * (.90 + .13 * hash(vec2(b, 2.)) + .12 * (cloud(f * vec2(3., 22.)) - .5)); base = mix(base, vec3(.20, .36, .44) * (.7 + .5 * grain), wear * .50); base = mix(base, vec3(.42, .27, .16), smoothstep(.55, 1., wear) * smoothstep(.62, .80, grain) * .55); base *= mix(.10, 1., smoothstep(.0012, .0042, dd));
        float nail = 1.; for (int i = 0; i < 2; i++) { vec2 g = vec2(mod(f.x + .31 * hash(vec2(b, 9.)), .62) - .31, f.y - (b + (i == 0 ? .2 : .8)) * ${BOARD}); nail = min(nail, smoothstep(.0028, .0050, length(g))); } base *= mix(.35, 1., nail);
        vec3 sun = normalize(vec3(.33, .52, -.80)); float rake = clamp(dot(n, sun) / sun.y, .3, 1.7);
        light = dusk(p, n) * .62 + bounce(p, n) * .4;
        if (f.y > 0.) { light += floorLight(f) * 1.28 * rake + spill(p, n) * 1.1; float in_ = smoothstep(-.02, .02, f.x - X0) * smoothstep(.02, -.02, f.x - X1); float leg = 1. - feet * (smoothstep(.055 + f.y * .2, .03, abs(f.x - feetX + .085)) + smoothstep(.055 + f.y * .2, .03, abs(f.x - feetX - .085))); light += glow * sill * in_ * leg * (1.5 * exp(-f.y / .012) + .32 * exp(-f.y / .075)); light *= mix(.55, 1., smoothstep(0., .07, f.y + (1. - in_) * .0) + in_ * .5 * (1. - smoothstep(0., .07, f.y))); }
        else light += glow * .55 * smoothstep(0., .06, abs(1. - eNow));
        gloss = .045 * (1. - .6 * wear); rough = .035 + .05 * wear; n = normalize(mix(vec3(0, 1, 0), n, .35));
      } else if (what == 3 || what == 4 || what == 5) {
        n = what == 3 ? vec3(-1, 0, 0) : what == 4 ? vec3(0, -1, 0) : vec3(0, 0, 1); base = GREEN * 1.1; float g = smoothstep(.01, .14, abs(1. - eNow)); light = dusk(p, n) * .35 + glow * g * (what == 3 ? 1.4 : what == 4 ? .8 : .12) * smoothstep(.03, -.10, p.z) + bounce(p, n) * .5; gloss = .05;
      } else if (what == 6) {
        vec3 l = lo + ld * best; q = l.xy; vec3 m = vec3(0, 0, 1); float ao = 1.;
        if (side == 0) { float h0 = leafHigh(q); m = normalize(vec3(h0 - leafHigh(q + vec2(E, 0)), h0 - leafHigh(q + vec2(0, E)), E)); float s = -panel(q); ao = 1. - .38 * smoothstep(.0, .005, s) * (1. - smoothstep(.006, .016, s)) - .16 * smoothstep(.02, .03, s) * (1. - smoothstep(.034, .06, s)); base = PINK * (.96 + .08 * cloud(q * vec2(6., 2.)));
          float hand = exp(-dot((q - GRIP.xy) / vec2(.05, .09), (q - GRIP.xy) / vec2(.05, .09)) * .5); base *= 1. - .16 * hand * noise(q * 40.);
          float scuff = smoothstep(.60, .74, noise(q * vec2(16., 70.) + 3.) * .6 + noise(q * vec2(50., 150.)) * .4 + .22 * smoothstep(.16, .0, q.y) - .08) * smoothstep(.17, .05, q.y); base = mix(base, vec3(.16, .055, .07), scuff * .38);
          float o = smoothstep(.0, .05, length((q - GRIP.xy + vec2(-.012, .018)) / vec2(1., 1.)) - .012) * smoothstep(-.004, .014, box(q + vec2(-.018, .026), GRIP.xy + vec2(-.12, -.008), GRIP.xy + vec2(0, .008))); ao *= mix(.55, 1., o); }
        else { m = side == 1 ? vec3(ld.x > 0. ? -1. : 1., 0, 0) : vec3(0, 1, 0); base = PINK; }
        n = normalize(U * m.x + vec3(0, 1, 0) * m.y + N * m.z);
        float shut = smoothstep(.0, .12, abs(angle)), far = max(0., dot(n, normalize(vec3(.8, .12, -.6))) + .22) / 1.22;
        light = dusk(p, n) * mix(1., .72, smoothstep(0., 1., angle)) + bounce(p, n) + glow * 1.15 * far * shut * mix(.35, 1.1, q.x / W) * step(0., angle);
        light *= ao * mix(.45, 1., smoothstep(0., .02, min(min(q.x, W - q.x), H - q.y) + smoothstep(.02, .10, abs(angle)))); gloss = .05; rough = .008;
      } else if (what == 7) {
        vec3 l = lo + ld * best; const vec2 e = vec2(.0006, 0); vec3 m = normalize(vec3(brass(l + e.xyy) - brass(l - e.xyy), brass(l + e.yxy) - brass(l - e.yxy), brass(l + e.yyx) - brass(l - e.yyx))); n = normalize(U * m.x + vec3(0, 1, 0) * m.y + N * m.z);
        float worn = smoothstep(-.02, -.10, l.x - GRIP.x); vec3 metal = mix(vec3(.62, .34, .10), vec3(1., .74, .34), .35 + .65 * worn); vec3 r = reflect(d, n);
        c = metal * (seen(p, r, mix(.12, .05, worn)) * 1.2 + .12 * smoothstep(-.5, .9, r.y) + (dusk(p, n) * 1.3 + bounce(p, n) * .8) + glow * .8 * max(0., dot(r, normalize(vec3(.8, .1, -.6)))) * smoothstep(0., .2, abs(angle))); return c;
      } else if (what == 8) {
        vec3 l = hung(p); const vec2 e = vec2(.0012, 0); n = normalize(vec3(coat(hung(p + e.xyy)) - coat(hung(p - e.xyy)), coat(hung(p + e.yxy)) - coat(hung(p - e.yxy)), coat(hung(p + e.yyx)) - coat(hung(p - e.yyx))));
        base = COAT; float s = -l.y; if (s > .2 && abs(l.x) < .012 && abs(l.x) > .009) base *= .55; float sn = 1.; for (int i = 0; i < 4; i++) sn = min(sn, length(l.xy - vec2(.022, -.27 - float(i) * .125))); base = mix(vec3(.9), base, smoothstep(.0075, .010, sn)); for (int i = 0; i < 2; i++) { float b = box(vec2(abs(l.x), s), vec2(.065, .50), vec2(.150, .545)); base *= mix(.72, 1., smoothstep(.0, .003, abs(b))); }
        if (collar(l) < .0025) base = vec3(.012, .035, .085); else if (s < .085 && abs(l.x) < .05 - s * .5) base = vec3(.30, .16, .01);
        light = dusk(p, n) * 1.5 + bounce(p, n); float o = clamp(coat(l + (n * .03)) / .03, 0., 1.); light *= mix(.45, 1., o); gloss = .05; rough = .10;
      } else { n = normalize(vec3(0, .3, 1)); base = vec3(.8, .5, .2); light = dusk(p, n) + bounce(p, n); gloss = .3; }
      c = base * light; float f = fresnel(dot(n, view), gloss); c = mix(c, seen(p, reflect(d, n), rough), min(f, .6));
      return c;
    }
    void main() { vec2 px = vec2(gl_FragCoord.x, ${S}. - gl_FragCoord.y); vec3 c = vec3(0); for (int i = 0; i < 4; i++) { vec2 j = vec2(i == 0 ? -.125 : i == 1 ? .375 : i == 2 ? .125 : -.375, i == 0 ? -.375 : i == 1 ? -.125 : i == 2 ? .375 : .125); vec3 s = max(shoot(px + j), 0.); c += s / (1. + max(s.r, max(s.g, s.b)) * .25); } c *= .25; c /= max(1. - max(c.r, max(c.g, c.b)) * .25, .05); colour = vec4(c, 1.); }`);

// The camera: the bright parts bleed, the words go in, then tone, then grain.
const camera = program(`
    uniform sampler2D scene, words, air; uniform float frame, lit; uniform vec2 shake; uniform vec3 ink; out vec4 colour; ${NOISE}
    vec3 film(vec3 c) { return c * (2.35 * c + .05) / (c * (2.25 * c + .62) + .14); }
    vec3 wide(vec2 uv, float l) { vec2 s = exp2(l) / vec2(${S}.) * .75; vec3 c = textureLod(scene, uv, l).rgb * 4.; for (int i = 0; i < 4; i++) { float a = float(i) * 1.5708; vec2 d = vec2(cos(a), sin(a)); c += textureLod(scene, uv + d * s, l).rgb * 2. + textureLod(scene, uv + vec2(d.x - d.y, d.x + d.y) * s, l).rgb; } return c / 16.; }
    void main() {
      vec2 px = vec2(gl_FragCoord.x, ${S}. - gl_FragCoord.y) + shake, uv = vec2(px.x, ${S}. - px.y) / ${S}.; vec3 c = textureLod(scene, uv, 0.).rgb;
      vec4 a = texture(air, px / ${S}.); c = c * (1. - a.a) + a.rgb * a.rgb;
      float w = texture(words, px / ${S}.).r; c = mix(c, ink * (.94 + .10 * noise(px * .35)), w);
      vec3 b = wide(uv, 2.) * .30 + wide(uv, 4.) * .30 + wide(uv, 5.5) * .25 + wide(uv, 7.) * .15; c += b * vec3(.15, .125, .115);
      vec2 v = px / ${S}. - .5; c *= 1. - .42 * smoothstep(.30, .80, length(v));
      c *= 1.55; float top = max(c.r, max(c.g, c.b)) + 1e-5; c = mix(film(c), c / top * film(vec3(top)), .55);     // half by channel, half by hue, so that coloured light stays coloured where it is bright
      c = pow(clamp(c, 0., 1.), vec3(1. / 2.2));
      float y = dot(c, vec3(.3, .59, .11)); c = mix(vec3(y), c, .95); c = .012 + c * .98;
      vec2 g = px + vec2(frame * 37., frame * 91.); float n = (hash(g) + noise(g * .55) * 1.4 - 1.2); c += n * .030 * (.35 + 1. * sqrt(y) * (1.15 - y)); c.r += (hash(g + 50.) - .5) * .008; c.b += (hash(g + 90.) - .5) * .010;
      colour = vec4(c, 1.);
    }`);

const [CURVE, ROOM, SCENE, WORDS, AIR] = [0, 1, 2, 3, 4], textures = [texture(CURVE, gl.NEAREST), texture(ROOM), texture(SCENE, gl.LINEAR_MIPMAP_LINEAR), texture(WORDS), texture(AIR)];
gl.activeTexture(gl.TEXTURE0 + SCENE); gl.texStorage2D(gl.TEXTURE_2D, 11, gl.RGBA16F, S, S); const target = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[SCENE], 0);
const send = (unit, picture) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === AIR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture); };

// ---------------------------------------------------------------- words on the wall
const FACE = "Gill Sans", LEFT = 60, type = board(S, S), air = board(S, S);
function words(t, s) {
  const g = type; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.fillStyle = "#fff"; g.textBaseline = "alphabetic"; g.letterSpacing = "0px";
  const put = (text, x, y, size, weight = 600) => { g.font = `${weight} ${size}px "${FACE}"`; g.fillText(text, x, y); };
  stage.says("Ajar", () => put("Ajar", LEFT, 94, 56, 700)); stage.says("easing curves for interfaces", () => { put("Easing curves for interfaces", LEFT, 138, 34, 400); });
  if (t < TITLE) { stage.says("Eight ways to close a door.", () => { put("Eight ways", LEFT - 4, 284, 104); put("to close", LEFT - 4, 386, 104); put("a door.", LEFT - 4, 488, 104); }); return; }
  // After the slam the name hangs from one nail.
  const a = s.curve === "easeIn" && t > SLAM ? .062 * (1 - exp(-3.2 * (t - SLAM)) * cos(13 * (t - SLAM))) : 0;
  stage.says(s.curve, () => { g.save(); g.translate(LEFT, 214); g.rotate(a); put(s.curve, -5, 74, 112, 600); g.restore(); });
  const more = s.curve === "ajar" && t >= MORE, line = more ? ["“Bit more.”"] : s.line;
  stage.says(line.join(" "), () => line.forEach((l, i) => put(l, LEFT + (more ? -20 : 0), (more ? 390 : 372) + i * 56, more ? 72 : 50, 400)));
  const time = s.curve === "ajar" ? "1.2 seconds. Stops at 0.9." : s.takes.toFixed(1) + " seconds"; if (!more) stage.says(time, () => put(time, LEFT, 372 + 56 * 2 + 22, 38, 400));
}
// What hangs in the air: what the slam shakes out of the frame.
const DUST = (() => { const r = dice(5); return Array.from({ length: 230 }, () => ({ x: r() ** .8 * (r() < .5 ? -1 : 1), y: r(), v: .25 + 1.7 * r() ** 2, d: .7 * r() ** 2.5, r: .6 + 1.5 * r() ** 2, w: r() * 9 })); })();
function float(t, s) {
  const g = air; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); if (s.curve !== "easeIn" || t < SLAM) return;
  const puffs = t - SLAM; for (let i = 0; i < 16; i++) { const x = 600 + i * 20 + 9 * sin(i * 4.1), y = 34 + 90 * (1 - exp(-1.3 * puffs)) * (.6 + .4 * sin(i * 2.3)), q = 26 + 60 * (1 - exp(-2 * puffs)), f = g.createRadialGradient(x, y, 0, x, y, q), a = .17 * min(1, puffs * 9) * exp(-1.3 * puffs); f.addColorStop(0, `rgba(196,214,206,${a})`); f.addColorStop(1, "rgba(196,214,206,0)"); g.fillStyle = f; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  for (const d of DUST) { const q = t - SLAM - d.d; if (q < 0) continue; const y = 24 + d.y * 16 + (190 + 210 * d.v) * (q - (1 - exp(-5 * q)) / 5), x = 751 + d.x * 160 + d.x * 22 * (1 - exp(-3 * q)) + 5 * sin(q * 3 + d.w) * q; if (y > 664) continue; g.fillStyle = `rgba(200,212,200,${.62 * min(1, q * 12)})`; g.beginPath(); g.ellipse(x, y, d.r * .62, d.r * .62 + 1.2 * min(1, q * 3), 0, 0, TAU); g.fill(); }
}

// ---------------------------------------------------------------- a frame
const table = new Float32Array(1024 * 4);
function draw(t) {
  if (gl.isContextLost()) throw new Error("the graphics card was taken away");
  const s = shotAt(t), f = ease[s.curve], e = shutness(s, t), p = ramp(t, s.go, s.shut), g = room, light = GLOW[s.curve], frame = floor(t * stage.fps + .01);
  for (let i = 0; i < 1024; i++) { const q = i / 1023; table.set([...light(s.go + q * s.takes), f(q)], i * 4); }
  gl.activeTexture(gl.TEXTURE0 + CURVE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1024, 1, 0, gl.RGBA, gl.FLOAT, table);
  g.setTransform(1.5, 0, 0, 1.5, -RX * 1.5, -RY * 1.5); g.filter = "none"; ROOMS[s.curve](g, s.curve === "ajar" ? t : t - s.from);
  { const [, y] = see(0, 0, BACK), w = g.createLinearGradient(0, y - 60, 0, y + 50); w.addColorStop(0, "rgba(0,0,0,0)"); w.addColorStop(.54, "rgba(0,0,0,.22)"); w.addColorStop(.56, "rgba(0,0,0,.30)"); w.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = w; g.fillRect(RX, y - 60, RW, 110); }
  shade.setTransform(1, 0, 0, 1, 0, 0); shade.filter = "blur(2.6px)"; shade.drawImage(g.canvas, 0, 0); shade.filter = "none"; send(ROOM, shade.canvas); words(t, s); send(WORDS, type.canvas); float(t, s); send(AIR, air.canvas);
  const keep = s.curve === "ajar" ? 1 - soft(ramp(t, WIDER - .2, WIDER + .9)) : 1 - .25 * soft(ramp(t, s.shut, s.shut + 1.6)), glow = light(t), patches = [], colours = []; let sum = 0;
  for (let i = 0; i < 8; i++) { const row = (i + .5) / 8, z = row * BOARD * BOARDS, old = row <= p, at = old ? f(row) : e, c = old && p >= row ? light(s.go + row * s.takes).map((v) => v * keep) : glow, w = GAP * abs(1 - at), now = GAP * abs(1 - e), m = old && w * keep > now ? w : now, k = m === w ? c : glow; patches.push(HINGE + WIDE - z * LEAN - (at > 1 ? -m : m) / 2, z, m * BOARD * BOARDS / 8, 0); colours.push(...k.map((v) => v * 1.15)); sum += m * (k[0] * .3 + k[1] * .59 + k[2] * .11); }
  const { p: P, u } = world; gl.useProgram(P); gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, S, S);
  const q = max(0, t - SLAM), kick = s.curve === "easeIn" && t > SLAM ? 1 : 0;
  for (const [n, v] of Object.entries({ now: p, eNow: e, keep, angle: OPEN * (1 - e), gain: { linear: .72, easeOut: .80, easeIn: 1.35, spring: .74, anticipate: 1.15, steps: .85, easeInOut: .85, ajar: .82 }[s.curve], swing: kick * -.17 * exp(-1.1 * q) * sin(6.3 * q) + .006 * sin(t * .9), lift: kick * .30 * exp(-2.4 * q) * abs(sin(4.6 * q)), sill: .9, feet: 0, feetX: .7, ...FEET(s, t) })) gl.uniform1f(u(n), v);
  gl.uniform3fv(u("glow"), glow); gl.uniform4fv(u("patchAt"), patches); gl.uniform3fv(u("patchGlow"), colours); gl.uniform1i(u("curve"), CURVE); gl.uniform1i(u("room"), ROOM);
  const pixel = new Uint8Array(4), half = new Float32Array(4); gl.enable(gl.SCISSOR_TEST); for (let i = 0; i < 6; i++) { gl.scissor(0, i * S / 6, S, S / 6); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.readPixels(5, i * S / 6 + 5, 1, 1, gl.RGBA, gl.FLOAT, half); } gl.disable(gl.SCISSOR_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0 + SCENE); gl.generateMipmap(gl.TEXTURE_2D);
  gl.useProgram(camera.p); for (const [n, k] of [["scene", SCENE], ["words", WORDS], ["air", AIR]]) gl.uniform1i(camera.u(n), k); gl.uniform1f(camera.u("frame"), frame % 811);
  gl.uniform2f(camera.u("shake"), kick * 3 * exp(-9 * q) * sin(70 * q), kick * 5 * exp(-9 * q) * cos(61 * q)); const bright = .62 + .16 * min(1, sum / 3); gl.uniform3f(camera.u("ink"), bright, bright * .985, bright * .93);
  gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); gl.readPixels(200, S - 240, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); if (pixel[0] + pixel[1] + pixel[2] < 6) throw new Error("a black frame");
}
// Who stands behind the closed door: two shadows in the light under it.
function FEET(s, t) { const q = t - s.shut; return { steps: { feet: soft(q * 5), feetX: .62 - .9 * soft(ramp(q, .35, 1.2)) }, easeInOut: { feet: soft((q + .4) * 3), feetX: .72 }, anticipate: { feet: soft(q * 5), feetX: .8 } }[s.curve] ?? {}; }
stage.draw(draw);
