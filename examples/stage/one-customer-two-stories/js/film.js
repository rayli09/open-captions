// ---------------------------------------------------------------- the film

// Everything sits on beats of a third of a second (180 a minute), and every number here is a beat. Each half has its own cuts, and
// they take turns. All discs are 940 pixels across, in the middle. After the click the right half gives in, half a beat after each cut.
const BEAT = 1 / 3, beats = (list) => list.map(([at, ...rest]) => [at * BEAT, ...rest]), span = (list) => list.map(([a, b, text]) => [a * BEAT, b * BEAT, text]);
const LEFT = beats([[0, "moon"], [1.5, "orange"], [3, "record"], [5, "clock"], [7, "plate"], [9, "tree"], [11, "dandelion"], [13, "sunflower"], [15, "iris"], [17, "pie"], [33, "pie-hand"], [35, "orange"], [36, "record"], [37, "sunflower"], [38, "plate"], [41, "moon"]]);
const RIGHT = beats([[0, "moon"], [2, "wheel"], [4, "sunflower"], [6, "iris"], [8, "pool"], [10, "drum"], [12, "plate"], [14, "iris"], [17, "pie-wrong"], [33, "pie-hand"], [35, "wheel"], [35.5, "orange"], [36, "clock"], [36.5, "record"], [37, "iris"], [37.5, "sunflower"], [38, "drum"], [38.5, "plate"], [41, "moon"]]);
const SAID = { left: span([[2, 7, "One customer,"], [11, 13, "What if"], [13, 17, "just"], [17, 19.6, "Ordered"], [36, 41, "One customer,"]]), right: span([[4, 9, "two stories."], [12, 14, "your tools"], [14, 17, "agreed?"], [18, 19.6, "Delivered"], [37.5, 41, "one story."]]) };
const T = Object.fromEntries(Object.entries({ first: 1.5, shut: 15, pie: 17, part: 19.6, screen: 21, button: 22, move: 26.6, click: 29.5, both: 29.6, back: 33, moon: 41, name: 42, end: 50 }).map(([k, v]) => [k, v * BEAT]));
const TURNS = { wheel: 1.5, record: 2.2, orange: .32, sunflower: -.3, iris: 0, plate: .16, moon: .012, jelly: .05, dandelion: 0 };
const PAPER = [.918, .894, .847], GROUND = "#e6dccb", DARK = "#1c1a17", SOFT = "#7a705f", WRONG = "#cf3f1c", RIGHTLY = "#1f8055";
const SHOTS = [
  { at: 21, x: 960, y: 580, near: 1, to: 1.05, lean: [0, 0], soft: 1.1 },
  { at: 24, x: 1330, y: 600, near: 2.1, to: 2.25, lean: [-.08, -.07], soft: 1.2 },
  { at: 26.5, x: 1140, y: 690, near: 1.36, to: 1.45, lean: [.05, -.1], soft: 1.1 },
  { at: 31, x: 960, y: 580, near: 1.07, to: 1, lean: [-.05, .04], soft: 1.1 },
].map((s) => ({ ...s, at: s.at * BEAT }));

// Two tools, one customer, and the one line they don't agree on.
const ROWS = [["Customer", "Edie Marlow", "Edie Marlow"], ["Friday lunch", "20 Margherita", "20 Hawaii"], ["Deliver to", "4 Harbour Row", "4 Harbour Row"]];
const closer = (s, t) => mix(s.near, s.to, out3(ramp(t, s.at, 1.4)));

// The two tools side by side, as two halves of one sheet.
function tools(t) {
  P.fillStyle = GROUND; P.fillRect(0, 0, 1920, 1080);
  const s = SHOTS.findLast((q) => q.at <= t + 1e-6), z = closer(s, t) * .8; P.translate(960, 540); P.scale(z, z); P.translate(-s.x, -s.y);
  const same = t >= T.both, shut = inOut(ramp(t, T.both, .2)), gap = mix(34, 0, shut), w = 760, h = 520, y = 330, inner = mix(30, 0, shut), come = (1 - out3(ramp(t, T.screen, .22))) * 60;
  const head = ramp(t, T.screen, .1) * (1 - ramp(t, T.both, .1)), after = ramp(t, T.both + .1, .15); say("One customer, two orders", 960, 236, { on: P, size: 92, colour: DARK, alpha: head }); say("One customer, one order", 960, 236 + (1 - out3(after)) * 16, { on: P, size: 92, colour: DARK, alpha: after });
  for (const side of [0, 1]) {
    const x = side ? 960 + gap + come : 960 - gap - w - come, radii = side ? [inner, 30, 30, inner] : [30, inner, inner, 30], colour = side ? "#1f6f78" : "#c9541f", l = x + 56, r = x + w - 56;
    P.save(); P.shadowColor = "rgba(60,40,20,.25)"; P.shadowBlur = 60; P.shadowOffsetY = 24; box(P, x, y, w, h, radii, "#fbf6ea"); P.restore();
    P.fillStyle = colour; P.beginPath(); P.arc(l + 13, y + 63, 13, 0, 7); P.fill(); say(side ? "Kitchen" : "Sales", l + 42, y + 75, { on: P, family: "Sans", face: "600", size: 36, align: "left", colour, space: 0 });
    ROWS.forEach(([name, one, two], i) => {
      const ry = y + 180 + i * 124, odd = i === 1, now = side && !same ? two : one, p = ramp(t, T.both, .25);
      if (odd) box(P, l - 26, ry - 66, r - l + 52, 104, 18, same ? "#dcefe2" : side ? "#f9ddd0" : "#efe6d4"); else { P.fillStyle = "#e4dac8"; if (i !== 2) P.fillRect(l, ry + 50, r - l, 1.5); }
      say(name, l, ry, { on: P, family: "Sans", size: 34, align: "left", colour: SOFT, space: 0 });
      say(now, r, ry + (side && odd && same ? (1 - out3(p)) * 24 : 0), { on: P, family: "Sans", face: "600", size: odd ? 44 : 36, align: "right", colour: odd ? (same ? RIGHTLY : side ? WRONG : DARK) : DARK, space: 0, alpha: side && odd && same ? p : 1 });
    });
  }
  // The button sits on the seam.
  const press = ramp(t, T.click - .08, .08) * (1 - ramp(t, T.click + .06, .16)), come2 = out3(ramp(t, T.button, .12)), done = t >= T.click + .06;
  P.save(); P.globalAlpha = come2; P.translate(960, 916); P.scale(1 - .05 * press, 1 - .05 * press); box(P, -190, -46, 380, 92, 46, done ? RIGHTLY : DARK); say(done ? "They match" : "Make them match", 0, 13, { on: P, family: "Sans", face: "600", size: 38, colour: "#fff8ec", space: 0 }); P.restore();
  const go = inOut(ramp(t, T.move, .8)); P.globalAlpha = ramp(t, T.move - .2, .2); pointer(P, mix(1500, 1040, go), mix(1010, 922, go) - Math.sin(go * 3.14) * 30, press); P.globalAlpha = 1;
}

stage.draw(async (t) => {
  await ready; wipe();
  if (t >= T.screen - 1e-6 && t < T.back - 1e-6) {
    const s = SHOTS.findLast((q) => q.at <= t + 1e-6), hand = [.004 * Math.sin(t * 1.7), .004 * Math.sin(t * 2.3 + 1)]; P.save(); tools(t); P.restore();
    return print(t, { a: "pie", kind: 3, sweepA: [-900 + 420 * (t - T.screen), .5, 500, .3], tilt: [s.lean[0] + hand[0], s.lean[1] + hand[1], s.soft, 1.9 * closer(s, t)] });
  }
  const find = (list) => list.findLast(([at]) => at <= t + 1e-6), [la, a] = find(LEFT), [ra, b] = find(RIGHT), late = t > T.back;
  // What agrees also moves as one: the right half turns from where the left one started.
  const how = (name, from) => [1.004, (TURNS[name] ?? 0) * (name === "moon" ? t : t - from), t >= T.moon ? mix(1.15, .3, ramp(t, T.moon, .4)) : 1.12, name === "pool" ? 9 : name === "jelly" ? 7 : 0];
  for (const [side, x] of [["left", 236], ["right", 1684]]) { const s = SAID[side].find(([p, q]) => t >= p - 1e-6 && t < q - 1e-6); if (s) say(s[2], x, 564, { size: 68 }); }
  // A hair of dark between the halves, until they agree; and the order comes apart.
  let apart = t < T.first ? 0 : t < T.shut ? 7 : 7 * (1 - ramp(t, T.shut, .07)), bare = 0;
  if (t >= T.pie && t < T.screen) { const p = ramp(t, T.part, T.screen - T.part); apart = 7 + 760 * p ** 3; bare = ramp(t, T.part, .2); }
  if (late) apart = a === b ? 0 : 7;
  if (t >= T.name) { W.font = "500 190px Read"; W.letterSpacing = "-2.3px"; const full = W.measureText("Likewise").width, x = 960 - full / 2, half = W.measureText("Like").width; say("Like", x, 560, { size: 190, align: "left" }); if (t >= T.name + BEAT) say("wise", x + half, 560, { size: 190, align: "left" }); }
  say("Two tools. One story.", 960, 656, { size: 56, alpha: ramp(t, T.name + 2 * BEAT, .2) }); say("Keeps the tools your team uses in step", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 3 * BEAT, .2), space: 0 });
  return print(t, { a, b, kind: 2, howA: how(a, la), howB: how(b, late && a === b ? la : ra), apart, bare, paper: PAPER, shade: t >= T.moon ? .5 : .62 });
});
