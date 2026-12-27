// ---------------------------------------------------------------- the film

// Each half has its own cuts, on beats of .4 s, and they take turns. All discs are 940 pixels across, in the middle.
const LEFT = [[0, "moon"], [1.2, "orange"], [2, "record"], [2.8, "clock"], [3.6, "plate"], [4.4, "tree"], [5.2, "jelly"], [6, "dandelion"], [7.6, "sunflower"], [8.4, "iris"], [17.2, "moon"]];
const RIGHT = [[0, "moon"], [1.6, "wheel"], [2.4, "sunflower"], [3.2, "iris"], [4, "pool"], [4.8, "drum"], [5.6, "orange"], [6.8, "plate"], [8, "iris"], [17.2, "moon"]];
const SAID = { left: [[2, 4.4, "One customer,"], [6, 7.6, "What if"], [7.6, 9.6, "just"]], right: [[2.4, 4.8, "two stories."], [6.8, 8, "your tools"], [8, 9.6, "agreed?"]] };
const T = { shut: 8.4, part: 9.6, cards: 10.8, meet: 12.2, edit: 15, both: 15.7, back: 17, shutAgain: 18.2, name: 19, end: 24 };
const TURNS = { wheel: 1.5, record: 2.2, orange: .32, sunflower: -.3, iris: 0, plate: .16, moon: .012, jelly: .05, dandelion: 0 };
const PAPER = [.918, .894, .847], DARK = "#1c1a17", SOFT = "#8b8275", WRONG = "#cf4a28", RIGHTLY = "#23704f";

// Two tools, one customer. What each says before they meet, and on which beat the right one gives in.
const ROWS = [["Contact", "Edie Marlow", "Edie Marlow"], ["Address", "4 Harbour Row", "19 Mill Lane", 12.8], ["Seats", "12", "9", 13.2], ["Plan", "Yearly", "Monthly", 13.6], ["Dog", "Biscuit", "", 14]];
const CARD = { w: 660, h: 640, top: 190 };

function tools(t) {
  const come = inOut(ramp(t, T.part, .9)), leave = inOut(ramp(t, T.back, .7)), k = inOut(ramp(t, T.part + .3, .75)) * (1 - leave), shown = ramp(t, T.part + .05, .3) * (1 - ramp(t, T.back + .75, .35));
  if (!shown) return;
  const join = inOut(ramp(t, T.meet - .35, .35)), gap = mix(mix(0, 90, come), 0, Math.max(join, leave)), w = mix(470, CARD.w, k), h = mix(940, CARD.h, k), y = mix(70, CARD.top, k), round = mix(470, 30, k), inner = mix(0, 30, k) * (1 - join), inked = ramp(t, T.cards - .25, .4) * (1 - ramp(t, T.back, .2));
  for (const side of [0, 1]) {
    const x = side ? 960 + gap : 960 - gap - w, radii = side ? [inner, round, round, inner] : [round, inner, inner, round], colour = side ? "#1f6f78" : "#d9642f";
    P.save(); P.globalAlpha = shown; P.shadowColor = "rgba(60,40,20,.28)"; P.shadowBlur = 60; P.shadowOffsetY = 24; box(P, x, y, w, h, radii, "#fffdf8"); P.restore();
    P.globalAlpha = shown * inked; const l = side ? x + 56 : x + 48, r = side ? x + w - 48 : x + w - 56;
    P.fillStyle = colour; P.beginPath(); P.arc(l + 11, y + 58, 11, 0, 7); P.fill(); say(side ? "Billing" : "Sales", l + 36, y + 68, { on: P, family: "Sans", face: "600", size: 29, align: "left", colour, space: 0 });
    say("Marlow & Daughters", l, y + 146, { on: P, size: 58, align: "left", colour: DARK });
    ROWS.forEach(([name, one, two, turns], i) => {
      const ry = y + 236 + i * 84, seats = i === 2, agreed = turns === undefined || t >= turns, p = ramp(t, turns ?? 0, .22);
      P.fillStyle = "#ebe4d8"; P.fillRect(l, ry - 52, r - l, 1.5); say(name, l, ry, { on: P, family: "Sans", size: 28, align: "left", colour: SOFT, space: 0 });
      let value = side && !agreed ? two : one, tone = side && !agreed ? WRONG : DARK, lift = side && turns && agreed ? (1 - out3(p)) * 22 : 0;
      if (seats) {   // the right one is changed by hand, and the left one follows
        const typing = side && t >= T.edit && t < T.both, after = t >= (side ? T.edit + .25 : T.both);
        if (side && t >= T.edit - .1 && t < T.both + .5) box(P, r - 110, ry - 40, 124, 58, 10, "#e3f0ea", RIGHTLY);
        if (typing && t < T.edit + .25) value = ""; if (after) { value = "14"; if (!side) lift = (1 - out3(ramp(t, T.both, .22))) * 22; tone = t < T.both + 1 ? RIGHTLY : DARK; }
      }
      if (side && turns && agreed && t < turns + .7 && t < T.edit) tone = RIGHTLY;
      if (!value && !(seats && side)) { P.fillStyle = WRONG; P.fillRect(r - 26, ry - 11, 26, 3.5); }
      P.save(); if (lift) P.globalAlpha *= clamp(1 - lift / 22 + .1); if (value) say(value, r, ry + lift, { on: P, family: "Sans", face: "600", size: 31, align: "right", colour: tone, space: 0 }); P.restore();
      // A stitch over the seam for every line they agree on.
      if (side && t >= T.meet) { const q = out3(ramp(t, Math.max(T.meet + i * .02, turns ?? 0), .25)); if (agreed && q) { P.fillStyle = "#1c1a17"; P.beginPath(); P.roundRect(960 - 24 * q, ry - 14, 48 * q, 8, 4); P.fill(); } }
    });
  }
  P.globalAlpha = shown * inked; if (join >= 1) { P.fillStyle = "#ded5c6"; P.fillRect(959, y, 2, h); ROWS.forEach(([, , , turns], i) => { const q = out3(ramp(t, turns ?? T.meet, .25)); if (q > 0) { P.fillStyle = DARK; P.beginPath(); P.roundRect(960 - 24 * q, y + 222 + i * 84 - 4, 48 * q, 8, 4); P.fill(); } }); }
  const note = (text, from, to) => { const a = ramp(t, from, .3) * (1 - ramp(t, to - .2, .2)); if (a) say(text, 960, 952 + (1 - out3(ramp(t, from, .3))) * 14, { on: P, size: 64, colour: DARK, alpha: a / Math.max(.001, P.globalAlpha) * shown }); }; P.globalAlpha = 1;
  note("Now they talk.", T.meet + .3, T.edit - .5); note("Change one. Both know.", T.edit - .2, T.back);
  P.globalAlpha = ramp(t, 14.2, .2) * (1 - ramp(t, T.back - .2, .2)); const go = inOut(ramp(t, 14.2, .7)); if (P.globalAlpha) pointer(P, mix(1810, 1590, go), mix(860, 602, go), ramp(t, T.edit - .12, .06) * (1 - ramp(t, T.edit, .15)));
}

stage.draw(async (t) => {
  await ready; wipe();
  const find = (list) => list.findLast(([at]) => at <= t + 1e-6), [la, a] = find(LEFT), [ra, b] = find(RIGHT), how = (name, from) => [1.004, (TURNS[name] ?? 0) * (name === "moon" ? t : t - from), t > T.back ? mix(1.15, .3, ramp(t, T.name - .4, .6)) : 1.12, name === "pool" ? 9 : name === "jelly" ? 7 : 0];
  for (const [side, x] of [["left", 236], ["right", 1684]]) { const s = SAID[side].find(([p, q]) => t >= p - 1e-6 && t < q - 1e-6); if (s) say(s[2], x, 564, { size: 68 }); }
  // A hair of dark between the halves, until they agree.
  let apart = t < 1.2 ? 0 : t < T.shut ? 7 : 7 * (1 - ramp(t, T.shut, .07)), bare = 0, veil = 0;
  if (t >= T.part && t < T.shutAgain) { apart = 90 * inOut(ramp(t, T.part, .9)) * (1 - inOut(ramp(t, T.back, .7))); bare = ramp(t, T.part, .35) * (1 - ramp(t, T.back + .8, .4)); veil = ramp(t, T.part + .35, .05) * (1 - ramp(t, T.back + .7, .04)); }
  tools(t);
  // The name comes in two halves as well.
  if (t >= T.name) { W.font = "500 190px Read"; W.letterSpacing = "-2.3px"; const full = W.measureText("Likewise").width, x = 960 - full / 2, half = W.measureText("Like").width; say("Like", x, 560, { size: 190, align: "left" }); if (t >= T.name + .4) say("wise", x + half, 560, { size: 190, align: "left" }); }
  say("Two tools. One story.", 960, 656, { size: 56, alpha: ramp(t, T.name + .9, .5) }); say("Sync for sales and billing teams", 960, 958, { family: "Sans", size: 30, alpha: ramp(t, T.name + 1.4, .5), space: 0 });
  return print(t, { a, b, kind: 2, howA: how(a, la), howB: how(b, ra), apart, bare, veil, paper: PAPER, shade: t > T.back ? .5 : .62 });
});
