// ---------------------------------------------------------------- the film

// Everything sits on beats of .4 s: from, picture. The odd one is always at 960, 480. After the answer, all the others go dark.
const CUTS = [[0, "tower"], [3.6, "eggs"], [4.4, "honey"], [4.8, "cars"], [5.2, "drawers"], [5.6, "umbrellas"], [6, "boxes"], [6.8, "tiles"], [7.6, "seats"], [8.4, "wafer"], [9.6, "hunt"], [11.2, "screen"],
  [16.8, "found"], [18, "eggs", "alone"], [18.4, "cars", "alone"], [18.8, "umbrellas", "alone"], [19.2, "seats", "alone"], [20.8, "tower"]];
const SAID = [[1.8, 3.6, "It’s in there somewhere."], [6.8, 7.6, "What if"], [7.6, 8.4, "you just"], [8.4, 9.6, "asked?"], [19.2, 20.8, "There it is."]];
const T = { on: 1, labels: 10, ask: 11.7, asked: 13, send: 13.6, fade: 13.8, open: 14.8, back: 20.8, off: 21.8, name: 22.2, end: 26 };
const SHOTS = [
  { at: 11.2, x: 960, y: 560, near: 1, to: 1.03, lean: [0, 0], soft: 1.1 },
  { at: 11.6, x: 960, y: 896, near: 1.5, to: 1.66, lean: [.1, -.1], soft: 1.2 },
  { at: 13.8, x: 960, y: 540, near: 1, to: 1.06, lean: [-.04, .04], soft: 1.1 },
];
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

const closer = (s, t) => mix(s.near, s.to, out3(ramp(t, s.at, 2.4)));
function search(t) {
  P.fillStyle = GROUND; P.fillRect(0, 0, 1920, 1080);
  const s = SHOTS.findLast((q) => q.at <= t + 1e-6), z = closer(s, t) * .8; P.translate(960, 540); P.scale(z, z); P.translate(-s.x, -s.y);
  const pitch = 190, w = 172, gone = inOut(ramp(t, T.fade, .8)), open = out3(ramp(t, T.open, .4));
  for (let j = -4; j <= 5; j++) for (let i = -8; i <= 8; i++) {
    if (!i && !j) continue;
    const far = Math.hypot(i, j), reached = inOut(clamp(gone * 2 - (9 - far) * .11)); if (reached < 1) file(i, j, MID[0] + i * pitch, MID[1] + j * pitch, w * (1 - .12 * reached), 1 - reached, false);
  }
  // The one it was opens where it stood.
  if (!open) file(0, 0, ...MID, w * (1 + .14 * Math.sin(ramp(t, T.fade + .3, .5) * 3.14)), 1, t >= T.send);
  else {
    const ww = mix(w, 1240, open), hh = mix(w, 520, open), x = 960 - ww / 2, y = mix(MID[1], 420, open) - hh / 2, read = ramp(t, T.open + .16, .2), l = 960 - 620 + 70, o = { on: P, align: "left" };
    P.save(); P.shadowColor = "rgba(50,55,45,.3)"; P.shadowBlur = 60; P.shadowOffsetY = 22; box(P, x, y, ww, hh, 28, open > .97 ? SHEET : blend(open)); P.restore(); P.globalAlpha = read;
    say("Sanna Harju", l, 292, { ...o, size: 104, colour: INKED }); say("on a call with Priya, 3 March, at 14:32", l, 352, { ...o, family: "Sans", size: 36, colour: SOFT, space: 0 });
    box(P, l - 14, 412, 1128, 216, 20, "#dff1ea");
    for (let i = 0; i < 82; i++) { const h = 6 + 34 * chance(i * 31 + 5) * (.35 + .65 * Math.abs(Math.sin(i * .21))), past = ramp(t, T.open + .3, 2) * 82 > i; P.fillStyle = past ? TEAL : "#a9c4bb"; P.beginPath(); P.roundRect(l + 26 + i * 12.8, 462 - h / 2, 6, h, 3); P.fill(); }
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
function labels(t) { TRIED.forEach(([name, x, y], i) => { const p = ramp(t, T.labels - .3 + i * .16, .1); if (!p) return; P.globalAlpha = p; box(P, x - 50, y - 24, 100, 46, 3, "#d9c9a4"); say(name, x, y + 10, { on: P, family: "Sans", face: "600", size: 32, colour: "#33230f", space: 0 }); }); P.globalAlpha = 1; }

const ALIVE = {
  hunt: (u) => ({ howA: [1.004 + .012 * u, 0, 1.25, 0] }), found: (u) => ({ howA: [1.004 + .02 * u, 0, 1.1, 0], lamp: [-10, -80, 330, .55] }),
  eggs: (u) => ({ sweepA: [-500 + 1100 * u, .18, 420, .4] }), honey: (u) => ({ lamp: [0, -60, 170, .5 + 1.6 * u] }), cars: () => ({ lamp: [0, -60, 200, .35] }), drawers: (u) => ({ lamp: [0, -70, 220, .5] }),
  umbrellas: (u) => ({ howA: [1.01 + .02 * u, 0, 1.25, 5], lamp: [0, -60, 200, .35] }), boxes: (u) => ({ lamp: [-20, -60, 170, .4 + 1.2 * u] }), tiles: (u) => ({ howA: [1.004 + .008 * u, 0, 1.2, 0], sweepA: [-900 + 1500 * u, .8, 240, .3] }),
  seats: (u) => ({ howA: [1.004 + .008 * u, 0, 1.1, 0], lamp: [0, -60, 260, .5] }), wafer: (u) => ({ sweepA: [-900 + 1200 * u, .8, 380, .4], lamp: [0, -60, 230, .12 + .2 * Math.sin(u * 8)] }),
};

stage.draw(async (t) => {
  await ready; wipe();
  const [start, kind, alone] = CUTS.findLast(([at]) => at <= t + 1e-6), u = t - start, said = SAID.find(([a, b]) => t >= a - 1e-6 && t < b - 1e-6);
  if (said) say(said[2], 960, 868, { size: 100, alpha: said[0] === 1.8 ? ramp(t, 1.8, .25) : 1 });
  if (kind === "screen") {
    const s = SHOTS.findLast((q) => q.at <= t + 1e-6), hand = [.004 * Math.sin(t * 1.7), .004 * Math.sin(t * 2.3 + 1)]; P.save(); search(t); P.restore();
    return print(t, { a: "hunt", kind: 3, sweepA: [-900 + 420 * (t - T.ask), .5, 500, .3], tilt: [s.lean[0] + hand[0], s.lean[1] + hand[1], s.soft, 1.9 * closer(s, t)] });
  }
  if (kind === "hunt") labels(t);
  if (alone) {   // the lamps go out over all the others
    const p = out3(ramp(u, .05, .3)); return print(t, { a: kind, howA: [1.004 + .008 * u, 0, mix(1.1, .1, p), 0], lamp: [0, -60, kind === "umbrellas" ? 190 : 150, 11 * p] });
  }
  if (kind === "tower") {
    // A tube lamp: it catches, drops, and stays.
    const late = t > 5, k = t - T.on, much = late ? (t < T.off ? 1 : 0) : k < 0 ? 0 : k < .07 ? .7 : k < .14 ? .1 : 1, near = 1.012 + .0035 * (late ? t - T.back : t);
    say("Whereabouts", 960, 640, { size: 168, alpha: ramp(t, T.name, .5) }); say("Just ask where it is.", 960, 732, { size: 56, alpha: ramp(t, T.name + .55, .5) }); say("Search for everything your team has written down", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 1.1, .5), space: 0 });
    return print(t, { a: "dark", b: "tower", much, howA: [near, 0, 1.5, 0], howB: [near, 0, 1.5, 0], lamp: [0, -52, 210, .75 * much], shade: late ? .74 : .62 });
  }
  return print(t, { a: kind, howA: [1.004 + .01 * u, 0, 1.1, 0], ...ALIVE[kind]?.(u) });
});
