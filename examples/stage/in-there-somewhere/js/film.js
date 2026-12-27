// ---------------------------------------------------------------- the film

// Everything sits on beats of a third of a second (180 a minute), and every number here is a beat. From, picture. The odd one is always
// at 960, 480. After the answer, all the others go dark (`alone`). `near` is a second, nearer shot of the same picture: its
// middle, how near, how near at the end of it.
const BEAT = 1 / 3, beats = (list) => list.map(([at, ...rest]) => [at * BEAT, ...rest]);
const CUTS = beats([[0, "tower"], [2.5, "tower", { near: [960, 560, 2.3, 2.6] }], [4, "eggs"], [5, "honey"], [6, "cars"], [7, "drawers"], [8, "umbrellas"], [9, "boxes"], [10, "tiles"], [11, "tiles", { near: [960, 560, 2, 2.1] }], [12, "seats"], [13, "seats", { near: [960, 580, 2.2, 2.3] }], [14, "wafer"],
  [16, "hunt"], [18, "hunt", { near: [1500, 660, 1.75, 1.9] }], [20, "screen"],
  [32, "found"], [33.5, "found", { near: [1010, 560, 2, 2.15] }], [35, "eggs", { alone: true }], [36, "cars", { alone: true }], [37, "umbrellas", { alone: true }], [38, "seats", { alone: true }], [39, "seats", { alone: true, near: [960, 580, 2.2, 2.3], since: 1 }], [40.5, "tower"]]);
const SAID = [[.4, 4, "It’s in there somewhere."], [10, 12, "What if"], [12, 14, "you just"], [14, 16, "asked?"], [35, 40.5, "There it is."]].map(([a, b, text]) => [a * BEAT, b * BEAT, text]);
const T = Object.fromEntries(Object.entries({ on: .4, labels: 16.2, ask: 20.3, asked: 23.2, send: 24, fade: 24.1, open: 26, back: 40.5, off: 41.2, name: 41.6, end: 49 }).map(([k, v]) => [k, v * BEAT]));
const SHOTS = [
  { at: 20, x: 860, y: 896, near: 1.55, to: 1.68, lean: [.1, -.1], soft: 1.2 },
  { at: 22, x: 975, y: 880, near: 1.62, to: 1.72, lean: [-.09, -.06], soft: 1.2 },
  { at: 24, x: 960, y: 540, near: 1, to: 1.06, lean: [-.04, .04], soft: 1.1 },
  { at: 26, x: 960, y: 440, near: 1.34, to: 1.42, lean: [.05, -.05], soft: 1.1 },
  { at: 30, x: 900, y: 610, near: 1.66, to: 1.76, lean: [-.05, -.05], soft: 1.1 },
].map((s) => ({ ...s, at: s.at * BEAT }));
const QUESTION = "Who asked for invoices in Finnish?";
const MID = [960, 480], TEAL = "#0c9a88", INKED = "#1d1a15", SOFT = "#6f6656", GROUND = "#dfe2da", SHEET = "#f7f5ec";
const chance = (n) => { let v = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); v ^= v >>> 15; v = Math.imul(v, 0x85ebca6b); return ((v ^ (v >>> 13)) >>> 0) / 4294967296; };
const KINDS = [["Email", "#d8a45c"], ["Call", "#7fb0d8"], ["Contract", "#b49be0"], ["Chat", "#8fc78a"], ["Notes", "#d98b7c"]];

// One thing somebody wrote down, small. `w` is the side of its square.
function file(i, j, x, y, w, light, odd) {
  const n = (i + 40) * 97 + j * 13, [kind, colour] = odd ? KINDS[1] : KINDS[Math.floor(chance(n) * 5)], k = w / 280;
  P.save(); P.translate(x - w / 2, y - w / 2); P.scale(k, k); P.globalAlpha *= light;
  P.save(); P.shadowColor = "rgba(50,55,45,.22)"; P.shadowBlur = 22 * k; P.shadowOffsetY = 8 * k; box(P, 0, 0, 280, 280, 16, odd ? TEAL : SHEET); P.restore();
  P.fillStyle = odd ? "#d8fff6" : colour; P.beginPath(); P.arc(38, 42, 12, 0, 7); P.fill();
  P.font = "600 26px Sans"; P.textBaseline = "alphabetic"; P.textAlign = "left"; P.fillStyle = odd ? "#effffb" : "#5d5546"; P.fillText(kind, 62, 51);
  P.fillStyle = odd ? "#8fe6d8" : "#cfcabb"; for (let l = 0; l < 5; l++) { const long = 90 + 120 * chance(n + l * 7 + 3); P.beginPath(); P.roundRect(28, 86 + l * 33, l === 0 ? long + 14 : long, l === 0 ? 16 : 11, 6); P.fill(); }
  P.restore();
}

const closer = (s, t) => mix(s.near, s.to, out3(ramp(t, s.at, 1.4)));
function search(t) {
  P.fillStyle = GROUND; P.fillRect(0, 0, 1920, 1080);
  const s = SHOTS.findLast((q) => q.at <= t + 1e-6), z = closer(s, t) * .8; P.translate(960, 540); P.scale(z, z); P.translate(-s.x, -s.y);
  const pitch = 190, w = 172, gone = inOut(ramp(t, T.fade, .5)), open = out3(ramp(t, T.open - .1, .22));
  for (let j = -4; j <= 5; j++) for (let i = -8; i <= 8; i++) {
    if (!i && !j) continue;
    const far = Math.hypot(i, j), reached = inOut(clamp(gone * 2 - (9 - far) * .11)); if (reached < 1) file(i, j, MID[0] + i * pitch, MID[1] + j * pitch, w * (1 - .12 * reached), 1 - reached, false);
  }
  // The one it was opens where it stood.
  if (!open) file(0, 0, ...MID, w * (1 + .14 * Math.sin(ramp(t, T.fade + .15, .4) * 3.14)), 1, t >= T.send);
  else {
    const ww = mix(w, 1240, open), hh = mix(w, 520, open), x = 960 - ww / 2, y = mix(MID[1], 420, open) - hh / 2, read = ramp(t, T.open + .02, .1), l = 960 - 620 + 70, o = { on: P, align: "left" };
    P.save(); P.shadowColor = "rgba(50,55,45,.3)"; P.shadowBlur = 60; P.shadowOffsetY = 22; box(P, x, y, ww, hh, 28, open > .97 ? SHEET : blend(open)); P.restore(); P.globalAlpha = read;
    say("Sanna Harju", l, 292, { ...o, size: 104, colour: INKED }); say("on a call, 3 March", l, 352, { ...o, family: "Sans", size: 36, colour: SOFT, space: 0 });
    box(P, l - 14, 412, 1128, 216, 20, "#dff1ea");
    for (let i = 0; i < 82; i++) { const h = 6 + 34 * chance(i * 31 + 5) * (.35 + .65 * Math.abs(Math.sin(i * .21))), past = ramp(t, T.open + .2, 2.2) * 82 > i; P.fillStyle = past ? TEAL : "#a9c4bb"; P.beginPath(); P.roundRect(l + 26 + i * 12.8, 462 - h / 2, 6, h, 3); P.fill(); }
    say("“Could we have our invoices in Finnish?”", l + 24, 578, { ...o, size: 58, colour: INKED });
  }
  // The question, in a field at the foot.
  const typed = QUESTION.slice(0, Math.round(QUESTION.length * ramp(t, T.ask, T.asked - T.ask))), fy = 836; P.globalAlpha = 1;
  P.save(); P.shadowColor = "rgba(50,55,45,.42)"; P.shadowBlur = 60; P.shadowOffsetY = 18; box(P, 460, fy, 1000, 120, 60, "#fffef9"); P.restore();
  if (typed) say(typed, 520, fy + 75, { on: P, family: "Sans", size: 44, align: "left", colour: INKED, space: -.005 }); else say("Ask for anything", 520, fy + 75, { on: P, family: "Sans", size: 44, align: "left", colour: "#aaa392", space: -.005 });
  P.font = "500 44px Sans"; P.letterSpacing = "-0.22px"; const cx = 523 + (typed ? P.measureText(typed).width : -8); P.letterSpacing = "0px"; if (t < T.send && (t < T.ask || t > T.asked ? t % .8 < .45 : true)) { P.fillStyle = TEAL; P.fillRect(cx, fy + 36, 4, 50); }
  const press = ramp(t, T.send - .06, .06) * (1 - ramp(t, T.send + .06, .2)); P.save(); P.translate(1398, fy + 60); P.scale(1 - .12 * press, 1 - .12 * press); P.fillStyle = typed ? TEAL : "#cfcabb"; P.beginPath(); P.arc(0, 0, 41, 0, 7); P.fill(); P.strokeStyle = "#fff"; P.lineWidth = 6; P.lineCap = P.lineJoin = "round"; P.beginPath(); P.moveTo(0, 17); P.lineTo(0, -16); P.moveTo(-15, -1); P.lineTo(0, -16); P.lineTo(15, -1); P.stroke(); P.restore();
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), blend = (p) => { const a = hex(TEAL), b = hex(SHEET); return `rgb(${a.map((v, i) => Math.round(mix(v, b[i], p)))})`; };

// What it says on the drawers somebody has already tried.
const TRIED = [["Email", 586, 402], ["Calls", 1337, 426], ["Chat", 223, 767], ["Notes", 1694, 71]];
function labels(t) { TRIED.forEach(([name, x, y], i) => { const p = ramp(t, T.labels + i * .11, .06); if (!p) return; P.globalAlpha = p; box(P, x - 50, y - 24, 100, 46, 3, "#d9c9a4"); say(name, x, y + 10, { on: P, family: "Sans", face: "600", size: 32, colour: "#33230f", space: 0 }); }); P.globalAlpha = 1; }

const ALIVE = {
  hunt: (u) => ({ howA: [1.004 + .012 * u, 0, 1.25, 0] }), found: (u) => ({ howA: [1.004 + .02 * u, 0, 1.1, 0], lamp: [-10, -80, 330, .55] }),
  eggs: (u) => ({ sweepA: [-500 + 1100 * u, .18, 420, .4] }), honey: (u) => ({ lamp: [0, -60, 170, .5 + 1.6 * u] }), cars: () => ({ lamp: [0, -60, 200, .35] }), drawers: (u) => ({ lamp: [0, -70, 220, .5] }),
  umbrellas: (u) => ({ howA: [1.01 + .02 * u, 0, 1.25, 5], lamp: [0, -60, 200, .35] }), boxes: (u) => ({ lamp: [-20, -60, 170, .4 + 1.2 * u] }), tiles: (u) => ({ howA: [1.004 + .008 * u, 0, 1.2, 0], sweepA: [-900 + 1500 * u, .8, 240, .3] }),
  seats: (u) => ({ howA: [1.004 + .008 * u, 0, 1.1, 0], lamp: [0, -60, 260, .5] }), wafer: (u) => ({ sweepA: [-900 + 1200 * u, .8, 380, .4], lamp: [0, -60, 230, .12 + .2 * Math.sin(u * 8)] }),
};

stage.draw(async (t) => {
  await ready; wipe();
  const [start, kind, { alone, near: closeUp, since = 0 } = {}] = CUTS.findLast(([at]) => at <= t + 1e-6), u = t - start + since * BEAT, look = closeUp ? [closeUp[0] - 960, closeUp[1] - 540, mix(closeUp[2], closeUp[3], out3(ramp(t, start, .8)))] : [0, 0, 1], said = SAID.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6);
  if (closeUp) { P.translate(960, 540); P.scale(look[2], look[2]); P.translate(-closeUp[0], -closeUp[1]); }
  if (said) say(said[2], 960, 868, { size: 100, alpha: 1 });
  if (kind === "screen") {
    const s = SHOTS.findLast((q) => q.at <= t + 1e-6), hand = [.004 * Math.sin(t * 1.7), .004 * Math.sin(t * 2.3 + 1)]; P.save(); search(t); P.restore();
    return print(t, { a: "hunt", kind: 3, sweepA: [-900 + 420 * (t - T.ask), .5, 500, .3], tilt: [s.lean[0] + hand[0], s.lean[1] + hand[1], s.soft, 1.9 * closer(s, t)] });
  }
  if (kind === "hunt") labels(t);
  if (alone) {   // the lamps go out over all the others
    const p = out3(ramp(u, .02, .2)); return print(t, { look, a: kind, howA: [1.004 + .008 * u, 0, mix(1.1, .1, p), 0], lamp: [0, -60, kind === "umbrellas" ? 190 : 150, 11 * p] });
  }
  if (kind === "tower") {
    // A tube lamp: it catches, drops, and stays.
    const late = t > 5, k = t - T.on, much = late ? (t < T.off ? 1 : 0) : k < 0 ? 0 : k < .07 ? .7 : k < .14 ? .1 : 1, near = 1.012 + .0035 * (late ? t - T.back : t);
    say("Whereabouts", 960, 640, { size: 168, alpha: ramp(t, T.name, .2) }); say("Just ask where it is.", 960, 732, { size: 56, alpha: ramp(t, T.name + BEAT, .2) }); say("Search for everything your team has written down", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 2 * BEAT, .2), space: 0 });
    return print(t, { look, a: "dark", b: "tower", much, howA: [near, 0, 1.5, 0], howB: [near, 0, 1.5, 0], lamp: [0, -52, 210, .75 * much], shade: late ? .74 : .62 });
  }
  return print(t, { look, a: kind, howA: [1.004 + .01 * u, 0, 1.1, 0], ...ALIVE[kind]?.(u) });
});
