// ---------------------------------------------------------------- the pictures on the signs, about 200 x 200, the middle at 0, 0, all in one ink

const man = (x, y, h, c = INK) => moved(x, y, h / 100, () => { dot(0, -84, 14, c); block(-17, -66, 34, 40, c, 14); block(-13, -40, 11, 40, c, 5); block(2, -40, 11, 40, c, 5); });
const PICTURES = {
  clock(b = 0) { const m = b * 2.2; dot(0, 0, 62); line(INK, 15); stroke([[0, 0], [40 * Math.sin(m), -40 * Math.cos(m)]], INK, 13); stroke([[0, 0], [30 * Math.sin(m / 12 + 2), -30 * Math.cos(m / 12 + 2)]], INK, 13); for (let i = 0; i < 12; i += 3) dot(Math.sin(i * TAU / 12) * 46, Math.cos(i * TAU / 12) * 46, 4.5, INK); },
  round(b = 0) { for (let i = 0; i < 3; i++) within(() => { g.rotate(i * TAU / 3 + b * .5); g.beginPath(); g.arc(0, 0, 60, -.2, 1.25); g.lineCap = "butt"; line(WHITE, 24); path([[74 * Math.cos(1.95), 74 * Math.sin(1.95) - 4], [94 * Math.cos(1.2), 94 * Math.sin(1.2)], [28 * Math.cos(1.2), 28 * Math.sin(1.2)]], WHITE); }); },
  mail(b = 0) { g.rotate(.09 * Math.sin(b * 7)); block(-72, -46, 144, 96, INK, 10); stroke([[-62, -34], [0, 14], [62, -34]], YELLOW, 11); },
  slides(b = 0) { path([[-96, 74], [-96, -40], [-70, -62], [-52, -20], [-34, 6], [-22, 74]], INK); [[0, -56, .5], [34, -14, -.4], [2, 22, .2], [52, 42, .7], [18, 62, -.2]].forEach(([x, y, r], i) => moved(x, -84 + ((y + 84 + b * 95) % 168), .82, () => { block(-29, -20, 58, 40, INK, 5); block(-20, -11, 24, 5, YELLOW); block(-20, 0, 16, 5, YELLOW); block(9, -6, 10, 16, YELLOW); }, r + b * (i % 2 ? .8 : -.8))); },
  crowd(b = 0) { for (let i = 0; i < 5; i++) man(-74 + i * 37, 14, 74); for (let i = 0; i < 4; i++) man(-64 + i * 42, 70, 92); if (b % 1 < .6) path([[62, -76], [104, -76], [104, -46], [82, -46], [70, -32], [72, -46], [62, -46]], INK); },
  elk(b = 0) {
    g.translate(14 * Math.sin(b * 5), -10 * Math.abs(Math.sin(b * 5))); g.rotate(.1 * Math.cos(b * 5));
    g.beginPath(); g.moveTo(-78, 4); g.bezierCurveTo(-60, -24, 0, -14, 22, -22); g.lineTo(46, -62); g.lineTo(80, -52); g.lineTo(92, -36); g.lineTo(66, -28); g.bezierCurveTo(58, 6, 52, 22, 34, 28); g.lineTo(76, 44); g.lineTo(66, 54); g.lineTo(14, 38); g.lineTo(-34, 32); g.lineTo(-56, 56); g.lineTo(-92, 82); g.lineTo(-98, 72); g.lineTo(-72, 46); g.closePath(); fill(INK);
    for (const [x, d] of [[52, -1], [64, 1]]) { stroke([[x, -60], [x + d * 16, -84], [x + d * 40, -90], [x + d * 50, -104]], INK, 7); stroke([[x + d * 16, -84], [x + d * 14, -108]], INK, 7); stroke([[x + d * 32, -88], [x + d * 32, -108]], INK, 7); }
    path([[42, -24], [54, -20], [50, 4], [40, 24], [32, 4]], RED);
  },
  nothing(b = 0) { g.scale(Math.cos(b * 3), 1); say("?", 0, 66, 190, { w: 900, align: "center" }); },
  slip(b = 0) { const q = .16 * Math.sin(b * 8); g.transform(1, 0, 0, 1, 80 * q, 0); g.rotate(q); block(-34, -66, 68, 34, INK, 12); block(-48, -40, 96, 42, INK, 10); block(-42, -4, 20, 18, INK, 4); block(22, -4, 20, 18, INK, 4); dot(-30, -20, 8, YELLOW); dot(30, -20, 8, YELLOW); for (const x of [-34, 26]) { g.beginPath(); g.moveTo(x + 8, 24); g.bezierCurveTo(x - 36, 42, x + 50, 54, x + 2, 80); g.lineCap = "round"; line(INK, 11); } },
  dead() { block(-22, -34, 44, 126, WHITE); block(-74, -74, 148, 44, RED); },
  loop(b = 0) { const u = (b * 1.2) % 1; let k = .66 ** (1 - u); { moved(0, 6, 1, () => { path([[0, -104], [96, 62], [-96, 62]]); g.clip(); }); } path([[0, -98], [96, 68], [-96, 68]], INK); g.lineJoin = "round"; line(INK, 16); for (let i = Math.floor(b * 1.2) % 2 ? 0 : 1, n = i + 6; i < n; i++) { moved(0, 22 * (1 - k) + 6, k, () => { path([[0, -104], [96, 62], [-96, 62]], i % 2 ? YELLOW : INK); g.lineJoin = "round"; line(i % 2 ? YELLOW : INK, 16); }); k *= .66; } },
  mute(b = 0) { const v = Math.abs(Math.sin(b * 9)); block(-24, -78, 48, 92, INK, 24); block(-13, 2 - 62 * v, 26, 62 * v, "#6b5410", 13); g.beginPath(); g.arc(0, -8, 46, 0, Math.PI); line(INK, 12); stroke([[0, 40], [0, 66]], INK, 12); stroke([[-28, 70], [28, 70]], INK, 12); stroke([[-74, -66], [70, 72]], YELLOW, 26); stroke([[-74, -66], [70, 72]], RED, 13); },
  frozen(b = 0) { g.rotate(Math.floor(b * 4) * .26); for (let i = 0; i < 6; i++) within(() => { g.rotate(i * TAU / 6); stroke([[0, 0], [0, -76]], INK, 11); stroke([[-20, -66], [0, -46], [20, -66]], INK, 10); stroke([[-15, -40], [0, -25], [15, -40]], INK, 10); }); },
};
// what the invitation says, who sent it, when; what it is
const KINDS = {
  clock: ["Quick sync", "Marcus", "9:00 – 9:15", "55 MINUTES"], round: ["Brainstorm", "Dana", "10:00 – 11:00", "GOES IN CIRCLES"], mail: ["Weekly status", "Priya", "11:00 – 12:00", "WAS AN EMAIL"], slides: ["Short update", "Tom", "12:00 – 13:00", "64 SLIDES"],
  crowd: ["Touch base", "Ines", "13:00 – 14:00", "2 OF 12 TALK"], elk: ["Team chat", "Marcus", "14:00 – 14:30", "BOSS DROPS IN"], nothing: ["Catch-up", "Leo", "14:30 – 15:00", "NO AGENDA"], slip: ["Focus group", "Dana", "15:00 – 16:00", "OFF TOPIC"], dead: ["Decision call", "Tom", "16:00 – 16:30", "NO DECISION"],
  loop: ["Pre-meeting", "Priya", "16:30 – 17:00", "MEETING AHEAD"], mute: ["Hop on a call", "Leo", "17:00 – 17:30", "YOU’RE ON MUTE"], frozen: ["Demo", "Ines", "17:30 – 18:00", "SCREEN FROZE"],
};
const BANDS = ["#7a6cf0", "#1f9d6b", "#e0567a", "#2f80d8", "#ef8a2b"];

// ---------------------------------------------------------------- a sign on its post. 100 units are a metre, the ground is at 0, 0

const TOP = -470;   // the middle of the sign
function post(x, from) { block(x - 7, from, 14, -from + 6, slope(x - 7, 0, x + 7, 0, "#7d848c", "#e2e6e9", "#8b929a")); }
const bolt = (x, y) => { dot(x, y, 5, "#aab0b5"); dot(x - 1, y - 1, 2.4, "#eef0f1"); };
function invitation(kind) {
  const [title, who, when] = KINDS[kind], band = BANDS[(title.length + who.length) % 5]; shade(() => block(-190, TOP - 135, 380, 270, "#fdfdfc", 26), .3, 18, 8); within(() => { box(-190, TOP - 135, 380, 270, 26); g.clip(); block(-190, TOP - 135, 22, 270, band); });
  say(title, -140, TOP - 58, 54, { w: 800, most: 310 }); say(when, -140, TOP - 8, 33, { c: "#6d747c", w: 600 }); dot(-122, TOP + 78, 21, band); say(who[0], -122, TOP + 88, 27, { c: "#fff", w: 800, align: "center" }); say(who, -90, TOP + 88, 31, { c: "#3c4249", w: 700 }); block(60, TOP + 52, 100, 52, "#dfe9f8", 26); say("Yes?", 110, TOP + 88, 28, { c: BLUE, w: 800, align: "center" });
}
function truth(kind, b) {
  const blue = kind === "round" || kind === "dead";
  shade(() => {
    if (kind === "round") { dot(0, TOP - 40, 158, WHITE); dot(0, TOP - 40, 148, BLUE); }
    else if (kind === "dead") { block(-150, TOP - 190, 300, 300, WHITE, 26); block(-140, TOP - 180, 280, 280, BLUE, 18); }
    else { g.lineJoin = "round"; path([[0, TOP - 182], [172, TOP + 112], [-172, TOP + 112]], WHITE); line(WHITE, 46); path([[0, TOP - 182], [172, TOP + 112], [-172, TOP + 112]], RED); line(RED, 34); path([[0, TOP - 124], [122, TOP + 84], [-122, TOP + 84]], YELLOW); line(YELLOW, 18); }
  }, .3, 18, 8);
  if (blue) moved(0, TOP - 40, 1.16, () => PICTURES[kind](b)); else moved(0, TOP + 22, kind === "loop" ? .86 : .92, () => PICTURES[kind](b)); bolt(0, TOP - (blue ? 172 : 176)); bolt(0, TOP + (blue ? 90 : 116));
  shade(() => { block(-196, TOP + 150, 392, 92, INK, 16); block(-190, TOP + 156, 380, 80, WHITE, 12); }, .3, 14, 6); say(KINDS[kind][3], 0, TOP + 215, 47, { w: 800, align: "center", most: 350 });
}
// turn: 0 shows the invitation, 1 what it is. fall: 0 stands, 1 lies on its back
function sign(kind, turn, b, fall = 0) {
  if (fall >= 1) return; const lie = 1 - fall; within(() => { g.scale(1, Math.max(.001, lie)); post(-46, TOP + 40); post(46, TOP + 40); const a = turn * Math.PI, w = Math.cos(a); within(() => { g.scale(Math.max(.02, Math.abs(w)), 1); if (w > 0) invitation(kind); else truth(kind, b); const dark = 1 - Math.abs(w); if (w > 0 && dark > .05) { g.globalAlpha = dark * .35; g.fillStyle = INK; g.beginPath(); g.roundRect(-190, TOP - 135, 380, 270, 26); g.fill(); } }); });
}

// ---------------------------------------------------------------- the good ones: brown, as for castles and views

const GOOD = {
  lunch: ["LUNCH", "on a chair"], work: ["REAL WORK", "3 hours, in one piece"], swim: ["A SWIM", "it is Tuesday"], one: ["1 MEETING", "20 minutes, decided"], home: ["HOME", "at 5"],
};
const MARKS = {
  lunch(b = 0) { const q = .2 * Math.abs(Math.sin(b * Math.PI / 2)); within(() => { g.translate(-38, 70); g.rotate(q); g.translate(38, -70); for (const x of [-52, -38, -24]) block(x - 4, -72, 8, 50, WHITE, 4); block(-56, -30, 36, 22, WHITE, 10); block(-44, -14, 12, 90, WHITE, 6); }); g.translate(38, 70); g.rotate(-q); g.translate(-38, -70); g.beginPath(); g.moveTo(32, 76); g.lineTo(32, -72); g.bezierCurveTo(66, -52, 62, 0, 48, 14); g.lineTo(46, 76); g.closePath(); fill(WHITE); },
  work(b = 0) { block(-62, -56, 124, 84, WHITE, 10); block(-50, -44, 100, 60, "#7a3f1d", 4); block(-84, 38, 168, 16, WHITE, 8); stroke([[-32, -26], [-14, -13], [-32, 0]], WHITE, 9); if (b % 1 < .6) stroke([[2, 2], [30, 2]], WHITE, 9); },
  swim(b = 0) { const u = 7 * Math.sin(b * Math.PI); dot(44, -30 + u, 19, WHITE); stroke([[-66, 4], [-22 + u, -40 - u], [16, 0]], WHITE, 22); for (const y of [30, 60]) { g.beginPath(); for (let x = -84; x <= 84; x += 6) g.lineTo(x, y + 9 * Math.sin(x / 14 - b * 5)); g.lineCap = "round"; line(WHITE, 11); } },
  one(b = 0) { man(-52, 70, 128, WHITE); man(52, 70, 128, WHITE); const y = -4 + 12 * Math.sin(b * TAU); stroke([[-40, -8], [0, y], [40, -8]], WHITE, 14); },
  home(b = 0) { path([[0, -82], [88, -6], [62, -6], [62, 70], [-62, 70], [-62, -6], [-88, -6]], WHITE); block(-17, 14, 34, 56, b % 2 < 1 ? "#7a3f1d" : "#ffc814", 3); for (let i = 0; i < 3; i++) dot(56 + 6 * Math.sin(b * 3 + i), -62 - i * 17, 5 + i * 2, WHITE); },
};
function good(name, b = 0) { const [t, u] = GOOD[name]; post(-150, TOP + 60); post(150, TOP + 60); shade(() => { block(-330, TOP - 130, 660, 300, WHITE, 32); block(-318, TOP - 118, 636, 276, "#7a3f1d", 24); }, .3, 18, 8); moved(-206, TOP + 24, name === "swim" ? .98 : 1.08, () => MARKS[name](b)); say(t, -92, TOP + 18, 84, { c: WHITE, w: 800, most: 380 }); say(u, -90, TOP + 76, 40, { c: "#f3dcc4", w: 600, most: 380 }); }
