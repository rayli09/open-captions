// ---------------------------------------------------------------- the film

// The crack, as it was drawn on the map that every picture was ordered with. `SIDE` hangs on it.
const MAIN = [[-20,470],[27,484],[64,515],[120,517],[161,511],[204,511],[249,537],[299,540],[330,560],[362,552],[413,563],[431,551],[458,532],[498,505],[559,493],[591,455],[640,440],[685,452],[740,469],[791,497],[828,492],[864,514],[899,518],[927,524],[960,540],[1005,538],[1032,519],[1053,488],[1099,471],[1155,489],[1213,477],[1276,473],[1330,430]];
const SIDE = [[[330,560],[354,609],[391,631],[443,644],[493,688],[523,709],[547,758],[543,802],[560,860]],[[640,440],[646,398],[673,360],[691,334],[723,311],[750,267],[748,227],[775,190],[800,170]],[[960,540],[993,565],[1020,610],[1051,631],[1093,642],[1131,671],[1173,727],[1191,763],[1190,800]],[[1190,800],[1251,798],[1315,807],[1361,844],[1420,850]],[[800,170],[841,141],[908,127],[954,115],[980,90]]];

// Everything sits on beats of .4 s: from, picture. After the click every world mends: `whole` is the same photograph without its crack.
const CUTS = [[0, "ice"], [3.6, "glaze"], [4.4, "egg"], [4.8, "road"], [5.2, "leaf"], [5.6, "delta"], [6, "marble"], [6.4, "storm"], [7.2, "paint"], [8, "earth"], [8.4, "kintsugi"], [8.8, "glass"], [10.4, "till"], [12, "screen"],
  [17.2, "till", "whole"], [18.8, "egg", "whole"], [19.2, "road", "whole"], [19.6, "earth", "whole"], [20, "glass", "whole"], [21.6, "ice"]];
const SAID = [[2, 3.6, "It starts small."], [7.2, 8, "What if"], [8, 8.8, "you saw it"], [8.8, 10.4, "first?"], [20, 21.6, "Now you do."]];
const T = { crack: 1.4, tags: 10.8, line: 12, tree: 12.7, card: 12.8, move: 14.5, click: 15.6, mend: 15.7, fixed: 16, back: 21.6, close: 21.9, whole: 22.8, name: 23.2, end: 27.2 };

// The screen is shot like everything else, in cuts and from near: from, the middle of the shot, how near, how it leans, how soon it is out of focus.
const SHOTS = [
  { at: 12, x: 960, y: 540, near: 1, to: 1.04, lean: [0, 0], soft: 1.1 },
  { at: 14, x: 1330, y: 800, near: 1.7, to: 1.9, lean: [.13, -.1], soft: 1.2 },
  { at: 16, x: 960, y: 540, near: 1.05, to: 1, lean: [-.05, .04], soft: 1.1 },
];

// What the crack is once it is in the product. A corner for every joint, then a name.
const X = [170, 470, 770, 1070, 1370], Y = [352, 462, 572];
const NODES = [["Shop", X[0], Y[1]], ["Cart", X[1], Y[1]], ["Checkout", X[2], Y[1]], ["Card", X[3], Y[1]], ["Receipt", X[4], Y[1]], ["Offers", X[2], Y[2]], ["Delivery", X[3], Y[0]], ["Payment", X[4], Y[2]]];
const straight = (from, to) => (p) => [mix(from[0], to[0], p), mix(from[1], to[1], p)];
const LEGS = [   // `deep` counts from the root, so that joints stay joined while it straightens
 
  { deep: 0, from: MAIN.slice(0, 9), to: straight([X[0], Y[1]], [X[1], Y[1]]), bad: 0 }, { deep: 1, from: MAIN.slice(8, 17), to: straight([X[1], Y[1]], [X[2], Y[1]]), bad: 1 },
  { deep: 2, from: MAIN.slice(16, 25), to: straight([X[2], Y[1]], [X[3], Y[1]]), bad: 2 }, { deep: 3, from: MAIN.slice(24, 33), to: straight([X[3], Y[1]], [X[4], Y[1]]) },
  { deep: 3, from: SIDE[2], to: straight([X[3], Y[1]], [X[3], Y[2]]), bad: 3 }, { deep: 4, from: SIDE[3], to: straight([X[3], Y[2]], [X[4], Y[2]]), bad: 4 },
  { deep: 1, from: SIDE[0], to: (p) => (p < .5 ? [X[1], mix(Y[1], Y[2], p * 2)] : [mix(X[1], X[2], p * 2 - 1), Y[2]]) },
  { deep: 2, from: SIDE[1], to: straight([X[2], Y[1]], [X[2], Y[0]]) }, { deep: 3, from: SIDE[4], to: straight([X[2], Y[0]], [X[3], Y[0]]) },
];
const VIEW = 2112 / 1920 / 1.03, near = ([x, y]) => [960 + (x - 960) * 1.03, 540 + (y - 540) * 1.03];
const RED = "#d8401c", GREEN = "#1f8a55", QUIET = "#b3a690", PALE = "#241c15", SOFT = "#6f6252", GROUND = "#e6dccb", SHEET = "#f6f0e4";

const closer = (s, t) => mix(s.near, s.to, out3(ramp(t, s.at, 2)));

// Names stand on the crack while it is still a crack, and go with their joints when it is pulled straight.
const TAGS = [["Cart", MAIN[8], 1], ["Checkout", MAIN[16], 2], ["Card", MAIN[24], 3], ["Payment", SIDE[2].at(-1), 4]];
function tags(t) {
  TAGS.forEach(([name, from, deep], i) => {
    const p = ramp(t, T.tags + i * .1, .16), [x, y] = near(from), last = deep === 4; if (!p) return;
    P.globalAlpha = p; P.fillStyle = "#14100d"; P.strokeStyle = last ? "#ff6a3d" : "#f4ede0"; P.lineWidth = 4; P.beginPath(); P.arc(x, y, (last ? 15 : 10) * (2 - out3(p)), 0, 7); P.fill(); P.stroke(); if (last) { P.fillStyle = "#ff6a3d"; P.beginPath(); P.arc(x, y, 6, 0, 7); P.fill(); }
    say(name, x + (last ? -32 : deep === 2 ? -16 : 0), y + (last ? 12 : -28), { on: P, family: "Sans", face: "600", size: 32, align: last || deep === 2 ? "right" : "center", colour: "#f4ede0", space: 0 });
  });
  P.globalAlpha = 1;
}

// What the card reader in the shop says.
function reader(text, colour = "#fff6ea") { P.save(); P.translate(1404, 712); P.rotate(-.13); say(text, 0, 9, { on: P, family: "Sans", face: "600", size: 27, colour, space: 0 }); P.restore(); }

function tree(t) {
  const straighten = ramp(t, T.line, T.tree - T.line), dark = ramp(t, T.line - .01, .01), named = ramp(t, T.tree - .25, .4), mend = ramp(t, T.mend, .55) * 5;
  P.globalAlpha = inOut(dark); P.fillStyle = GROUND; P.fillRect(0, 0, 1920, 1080);
  const s = SHOTS.findLast((q) => q.at <= t + 1e-6) ?? SHOTS[0], near_ = closer(s, t); P.translate(960, 540); P.scale(near_ * .8, near_ * .8); P.translate(-s.x, -s.y);
  P.globalAlpha = 1; P.lineCap = "round"; P.lineJoin = "round";
  const order = [...LEGS].sort((x, y) => (x.bad !== undefined) - (y.bad !== undefined));
  for (const leg of order) {
    const n = leg.from.length - 1, at = leg.from.map((q, i) => { const k = inOut(clamp(straighten * 1.5 - (leg.deep + i / n) * .1)), a = near(q), b = leg.to(i / n); return [mix(a[0], b[0], k), mix(a[1], b[1], k)]; });
    const line = (colour, wide, part = 1) => { P.strokeStyle = colour; P.lineWidth = wide; P.beginPath(); const last = part * n; at.forEach((q, i) => { if (i === 0) P.moveTo(...at[n]); const j = n - i; if (i && i <= Math.ceil(last)) { const f = clamp(last - i + 1), o = at[j + 1]; P.lineTo(mix(o[0], at[j][0], f), mix(o[1], at[j][1], f)); } }); P.stroke(); };
    if (leg.bad === undefined) { line(straighten < .5 ? RED : QUIET, mix(4, 3, straighten)); continue; }
    P.save(); P.shadowColor = RED; P.shadowBlur = 8; line(RED, 6); P.restore();
    const done = clamp(mend - (4 - leg.bad)); if (done > 0) { line(GREEN, 7, done); }
  }
  // Something is still running down it.
  if (t < T.click) { const way = LEGS.filter((l) => l.bad !== undefined), k = ((t * .9) % 1) * way.length, leg = way[Math.floor(k)], q = leg.to(k % 1); if (straighten >= 1) { P.save(); P.shadowColor = RED; P.shadowBlur = 8; P.fillStyle = "#8c1f08"; P.beginPath(); P.arc(q[0], q[1], 6.5, 0, 7); P.fill(); P.restore(); } }
  P.globalAlpha = named;
  NODES.forEach(([name, x, y], i) => {
    const bad = [0, 1, 2, 3, 7].indexOf(i), ok = bad >= 0 && mend > 4.6 - bad, c = bad < 0 ? QUIET : ok ? GREEN : RED, last = i === 7;
    P.fillStyle = SHEET; P.strokeStyle = c; P.lineWidth = last ? 5 : 3.5; P.beginPath(); P.arc(x, y, last ? 15 : 10, 0, 7); P.fill(); P.stroke();
    if (last) { P.fillStyle = c; P.beginPath(); P.arc(x, y, 6, 0, 7); P.fill(); }
    say(name, x + (last ? 32 : i === 2 ? -16 : i ? 0 : -10), y + (last ? 10 : -28), { on: P, family: "Sans", face: "600", size: 30, align: last || !i ? "left" : i === 2 ? "right" : "center", colour: bad < 0 ? SOFT : PALE, space: 0 });
    if (last) say(ok ? "paid" : "declined", x + 170, y + 10, { on: P, family: "Sans", face: "600", size: 30, align: "left", colour: c, space: 0 });
  });
  const up = (p) => (1 - out3(p)) * 18, swap = ramp(t, T.fixed, .35), head = ramp(t, T.tree - .15, .45);
  P.globalAlpha = head * (1 - ramp(t, T.fixed - .12, .12)); say("Cards are being declined", X[0], 176 + up(head), { on: P, size: 78, align: "left", colour: PALE }); say("3 customers in 4 minutes", X[0], 240 + up(head), { on: P, family: "Sans", size: 36, align: "left", colour: SOFT, space: 0 });
  P.globalAlpha = swap; if (swap) { say("Cards work again", X[0], 176 + up(swap), { on: P, size: 78, align: "left", colour: PALE }); say("Nobody else was turned away", X[0], 240 + up(swap), { on: P, family: "Sans", size: 36, align: "left", colour: SOFT, space: 0 }); }

  // Who met it, and what did it.
  [["Arna", "4.20"], ["Tómas", "11.50"], ["Birta", "7.80"]].forEach(([who, much], i) => {
    const p = ramp(t, T.card + i * .1, .3), y = 716 + i * 92, paid = t >= T.fixed + i * .12, c = paid ? GREEN : RED; P.globalAlpha = p; P.fillStyle = ["#c9835a", "#7d9a86", "#8f86a8"][i]; P.beginPath(); P.arc(X[0] + 26, y - 11 + up(p), 26, 0, 7); P.fill();
    say(who[0], X[0] + 26, y + up(p), { on: P, family: "Sans", face: "600", size: 28, colour: "#fff6ea", space: 0 }); say(who, X[0] + 76, y + up(p), { on: P, family: "Sans", face: "600", size: 34, align: "left", colour: PALE, space: 0 });
    say(`€${much}`, X[0] + 370, y + up(p), { on: P, family: "Sans", size: 34, align: "right", colour: SOFT, space: 0 }); say(paid ? "paid" : "declined", X[0] + 430, y + up(p), { on: P, family: "Sans", face: "600", size: 34, align: "left", colour: c, space: 0 });
  });
  const p = ramp(t, T.card, .3), x = 960, y = 660 + up(p), press = ramp(t, T.click - .08, .08) * (1 - ramp(t, T.click + .06, .16)), done = t >= T.click + .06;
  P.globalAlpha = p; P.save(); P.shadowColor = "rgba(70,45,20,.28)"; P.shadowBlur = 50; P.shadowOffsetY = 18; box(P, x, y, 790, 280, 22, SHEET); P.restore(); box(P, x, y, 790, 280, 22, null, "#d3c6b0");
  say("Broken by this change", x + 40, y + 60, { on: P, family: "Sans", size: 30, align: "left", colour: SOFT, space: 0 }); say("“New payment settings”", x + 40, y + 126, { on: P, size: 58, align: "left", colour: PALE });
  P.save(); P.translate(x + 170, y + 208); P.scale(1 - .05 * press, 1 - .05 * press); box(P, -130, -40, 260, 80, 40, done ? GREEN : PALE); say(done ? "Undone" : "Undo it", 0, 12, { on: P, family: "Sans", face: "600", size: 34, colour: "#fff6ea", space: 0 }); P.restore();
  const go = inOut(ramp(t, T.move, .95)); P.globalAlpha = ramp(t, T.move - .2, .2); pointer(P, mix(1640, x + 205, go), mix(960, y + 214, go) - Math.sin(go * 3.14) * 40, press);
}

// Somebody on the ice, seen from high up: a red coat, a long shadow, two thin lines behind.
function skater(t) {
  const PATH = (s) => [1990 - 300 * s + 26 * Math.sin(s * 3.1), 665 + 34 * s + 16 * Math.sin(s * 3.1 + 1)];
  const slow = (u) => (u < T.crack ? u * 1.05 : T.crack * 1.05 + .3 * (1 - Math.exp(-(u - T.crack) * 3.4)));   // brakes when it cracks
  const s = t < 5 ? slow(t) : slow(3.6) + Math.max(0, t - T.whole) ** 1.5 * .62 / (1 + .16 * Math.max(0, t - T.whole)), at = PATH(s);
  P.lineCap = "round"; P.lineWidth = 1.6;
  for (const side of [-4, 4]) for (let i = 0; i < 46; i++) { const u = s - i * .03, a = PATH(u), b = PATH(u - .03); if (a[0] > 1960) break; P.strokeStyle = `rgba(214,232,236,${.5 * (1 - i / 46)})`; P.beginPath(); P.moveTo(a[0], a[1] + side + 3 * Math.sin(u * 14)); P.lineTo(b[0], b[1] + side + 3 * Math.sin((u - .03) * 14)); P.stroke(); }
  const moving = t < T.crack + .5 || t > T.whole + .1, step = moving ? Math.sin(s * 14) : .25;
  P.save(); P.translate(...at); P.rotate(-.2);
  P.save(); P.filter = "blur(2.5px)"; P.fillStyle = "rgba(0,6,10,.72)"; P.beginPath(); P.ellipse(29, 24, 39, 8, .7, 0, 7); P.fill(); P.restore();
  P.strokeStyle = "#1b2126"; P.lineWidth = 5; P.beginPath(); P.moveTo(0, -3); P.lineTo(8 - step * 7, -8); P.moveTo(0, 3); P.lineTo(8 + step * 7, 8); P.stroke();
  P.strokeStyle = "#a82d22"; P.lineWidth = 5.5; P.beginPath(); P.moveTo(0, -8); P.lineTo(-7 * step - 3, -15); P.moveTo(0, 8); P.lineTo(7 * step - 3, 15); P.stroke();
  P.fillStyle = "#cf3a2a"; P.beginPath(); P.ellipse(0, 0, 8, 12, 0, 0, 7); P.fill(); P.fillStyle = "#e9d9b8"; P.beginPath(); P.arc(-2, 0, 5.6, 0, 7); P.fill(); P.restore();
}

// What lives in a picture, `u` seconds after its cut.
const ALIVE = {
  glaze: (u) => ({ sweepA: [-900 + 1500 * u, .35, 260, .4] }), egg: (u) => ({ sweepA: [-300 + 900 * u, .16, 380, .3] }), leaf: (u) => ({ sweepA: [-700 + 2600 * u, .7, 300, .5] }),
  marble: (u) => ({ sweepA: [-900 + 3600 * u, 1.9, 200, .5] }), kintsugi: (u) => ({ sweepA: [-800 + 3600 * u, .9, 220, .5] }), delta: (u) => ({ sweepA: [-600 + 1800 * u, -.45, 330, .6] }),
  storm: (u) => ({ howA: [1.004 + .01 * u, 0, u < .07 ? 1.5 : u < .2 ? .8 : 1.12 - .32 * u, 0] }), paint: (u) => ({ sweepA: [-500 + 900 * u, .22, 420, .4] }), earth: (u) => ({ sweepA: [300 - 600 * u, .2, 500, .3] }),
  glass: (u) => ({ howA: [1.004 + .006 * u, 0, 1.12, 0], lamp: [490, 205, 210, u < .5 ? .05 : .95] }), till: (u) => ({ howA: [1.002, 0, 1.2, 0], lamp: [446, 172, 190, .5 * Math.exp(-u * 5)] }),
};

stage.draw(async (t) => {
  await ready; wipe();
  const [start, kind, mends] = CUTS.findLast(([at]) => at <= t + 1e-6), u = t - start, said = SAID.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6);
  if (said) say(said[2], 960, 958, { size: 100, alpha: said[0] === 2 ? ramp(t, 2, .25) : 1 });
  if (kind === "screen") {
    const s = SHOTS.findLast((q) => q.at <= t + 1e-6), hand = [.004 * Math.sin(t * 1.7), .004 * Math.sin(t * 2.3 + 1)]; P.save(); tree(t); P.restore();
    return print(t, { a: "till", kind: 3, view: VIEW, sweepA: [-900 + 420 * (t - T.line), .5, 500, .3], tilt: [s.lean[0] + hand[0], s.lean[1] + hand[1], s.soft, 1.9 * closer(s, t)] });
  }
  if (kind === "till") { if (!mends) tags(t); if (mends && 1960 - 2100 * inOut(ramp(u, .04, .7)) < 1360) reader("Paid", "#0c2f18"); else reader("Declined"); }
  if (kind === "ice") {
    // It runs in from the left faster than one can look, and later goes back the same way.
    const run = t < 5 ? out3(ramp(t, T.crack, .55)) : 1 - inOut(ramp(t, T.close, T.whole - T.close)), much = run * 2150 - 90;
    skater(t);
    const name = ramp(t, T.name, .5), line = ramp(t, T.name + .55, .5);
    say("Beforehand", 960, 520, { size: 168, alpha: name }); say("Finds the crack while it’s small.", 960, 612, { size: 56, alpha: line }); say("Error tracking for software teams", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 1.1, .5), space: 0 });
    const shake = t > T.crack && t < T.crack + .5 ? 1 + .006 * Math.exp(-(t - T.crack) * 9) * Math.sin((t - T.crack) * 90) : 1, bright = 1.35;
    return print(t, { a: "still", b: "ice", kind: 1, much, view: VIEW, howA: [shake, 0, bright, 0], howB: [shake, 0, bright, 0] });
  }
  if (mends) {   // the front runs back along the crack, with a little light on it
    const much = 1960 - 2100 * inOut(ramp(u, .04, kind === "till" ? .7 : .3)), seam = [much - 960, much > -60 ? .9 : 0, 70, .1], how = [1.002 + .006 * u, 0, 1.12, 0];
    return print(t, { a: `${kind}-whole`, b: kind, kind: 1, much, view: VIEW, howA: how, howB: how, sweepA: seam, sweepB: seam });
  }
  return print(t, { a: kind, view: VIEW, howA: [1.002 + .006 * u, 0, 1.08, 0], ...ALIVE[kind]?.(u) });
});
