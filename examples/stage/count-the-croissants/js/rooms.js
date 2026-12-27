// ---------------------------------------------------------------- the house: three rooms, three rooms, and the roof

const SECRET = "marzipan88";
// Where it stands in each room, for the camera and the marker pen: middle, and half its size.
const SPOTS = [
  { room: [0, 1], x: 1262, y: 408, w: 190, h: 44, say: "On the welcome board.", row: "Welcome board", where: "a public page" },
  { room: [1, 1], x: 1070, y: 262, w: 96, h: 40, say: "On the jam.", row: "Kitchen", where: "a test file" },
  { room: [2, 1], x: 1010, y: 520, w: 170, h: 50, say: "On the server.", row: "Server room", where: "a log" },
  { room: [2, 0], x: 792, y: 268, w: 190, h: 62, say: "Granny knew.", row: "Lounge", where: "a chat" },
  { room: [1, 0], x: 1392, y: 402, w: 92, h: 66, say: "Well, of course.", row: "Desks", where: "a commit" },
  { room: [0, 0], x: 1200, y: 560, w: 200, h: 60, say: "Underlined.", row: "Meeting room", where: "a slide" },
  { room: [1, -1], x: 1010, y: 330, w: 480, h: 120, say: "", row: "Sky", where: "all of the internet" },
];
let gone = SPOTS.map(() => 0);
const word = (k) => gone[k] > .5 ? "••••••••••" : SECRET;
// The moment it changes it flinches.
const flinch = (k) => { const q = gone[k]; return q > 0 && q < 1 ? 1 + Math.sin(q * Math.PI) * .22 : 1; };

function walls(wall, floor, floorDark, skirt) {
  box(0, 0, W, H, 0, wall, { dark: C.ink, from: Math.PI / 2 + .25, by: .26 });
  box(0, 962, W, 58, 0, floor, { dark: floorDark, from: Math.PI / 2, by: .6 }); if (skirt) box(0, 936, W, 28, 0, skirt); box(0, 1020, W, 60, 0, C.ink);
}
const lamp = (x, y, ink, dark) => { line([[x, 0], [x, y - 60]], 6, C.ink); g.save(); g.globalAlpha *= .20; cut([[x - 84, y + 26], [x + 84, y + 26], [x + 300, 962], [x - 300, 962]], C.white); g.restore(); oval(x, y + 24, 30, 18, C.white); curve(`M${x - 92} ${y + 28} q4 -92 92 -94 q88 2 92 94z`, ink, [x - 92, y - 66, 184, 94], { dark, from: .3, by: .9 }); };

// ---- somebody is expected
function reception(t) {
  walls(C.teal, C.wood, C.bark, C.pine);
  for (let i = 0; i < 9; i++) line([[i * 240 + 100, 0], [i * 240 + 100, 936]], 5, "#25685f55");
  // a door with a round window, and the street behind
  box(90, 250, 300, 712, 20, C.pine, { dark: C.deep, from: .4, by: .5 }); box(112, 274, 256, 688, 12, C.tomato, { dark: C.brick, from: .5, by: .7 }); oval(240, 440, 84, 84, C.pine); oval(240, 440, 68, 68, C.sky, { dark: C.white, from: 2.6, by: .8 }); oval(334, 660, 13, 13, C.gold);
  lamp(700, 190, C.gold, C.crust);
  // the board with the letters one pushes in
  box(1000, 60, 524, 432, 14, C.bark, { dark: C.deep, from: .6, by: .5 }); box(1022, 82, 480, 388, 4, C.ink, { dark: C.deep, from: 1, by: .8 }); for (let i = 0; i < 16; i++) line([[1026, 96 + i * 24], [1498, 96 + i * 24]], 2, "#ffffff10");
  const rows = [["Welcome", 168, 68], ["Ms Okafor", 252, 68], ["Wi-Fi for guests:", 336, 42]]; for (const [w, y, s] of rows) say(w, 1262, y, s, { ink: C.cream, align: "center", weight: 600, tight: .03 }); at(1262, 408, () => say(word(0), 0, 20, 60, { ink: C.cream, align: "center", weight: 600, tight: .03 }), 0, flinch(0));
  // who comes, and who is there
  plant(1750, 962, 1.15, Math.sin(t * 1.3) * .03, C.cream, C.rose);
  person({ hip: [1150, 816], lean: -.03, look: -1, nod: Math.sin(t * 5) * .05, skin: "#8a5238", hair: C.deep, style: "bun", top: C.gold, topDark: C.crust, hands: [[1030, 700, -1], [1240, 760, -1]] });
  curve("M860 640 h700 q34 0 34 34 v288 h-660 q-92 -10 -100 -120 v-168 q0 -34 26 -34z", C.cream, [834, 640, 760, 322], { dark: C.rose, from: .9, by: .8 }); box(818, 622, 800, 40, 20, C.bark, { dark: C.deep, from: 1.2, by: .6 }); for (let i = 0; i < 13; i++) line([[930 + i * 50, 700], [930 + i * 50, 940]], 6, "#e99a8b88");
  oval(940, 620, 34, 9, C.ink); curve("M908 616 q4 -46 32 -46 q28 0 32 46z", C.gold, [908, 570, 64, 46], { dark: C.crust, from: .5, by: .9 }); oval(940, 566, 8, 8, C.gold);
  oval(1450, 618, 92, 12, C.white, { dark: C.grey, by: .6 }); croissant(1450, 574, .86, .06);
  const bob = Math.abs(Math.sin(t * 6)) * 8; person({ hip: [560, 640 - bob], lean: .05, look: 1, skin: "#6f4130", hair: "#2a1a1c", style: "curly", top: C.tomato, topDark: C.brick, legs: C.ink, shoes: C.cream, hands: [[716, 484 - bob + Math.sin(t * 13) * 16, 1], [470, 792, 1]], feet: [[600, 946], [500, 946]] });
  box(396, 806, 150, 140, 16, C.gold, { dark: C.crust, from: .7, by: .9 }); line([[430, 806], [430, 946]], 9, C.crust); line([[512, 806], [512, 946]], 9, C.crust); oval(420, 950, 12, 12, C.deep); oval(522, 950, 12, 12, C.deep);
}

// ---- the kitchen
function kitchen(t) {
  walls("#f2bfae", C.cream, C.rose, C.rose);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 20; x++) if ((x + y) % 2) box(x * 100 - 40, 420 + y * 52, 100, 52, 0, "#fdf1dc77");
  const shelf = (x, y, w) => { box(x, y, w, 24, 6, C.bark, { dark: C.deep, from: 1.4, by: .6 }); for (const k of [x + 50, x + w - 60]) cut([[k, y + 24], [k + 18, y + 24], [k + 4, y + 70], [k, y + 70]], C.bark); };
  shelf(420, 326, 960);
  const jar = (x, w, h, ink, dark, label, size, k) => { box(x - w / 2 + 14, 326 - h - 20, w - 28, 30, 6, C.ink); box(x - w / 2, 326 - h, w, h, 22, ink, { dark, from: .3, by: .95 }); line([[x - w / 2 + 16, 326 - h + 28], [x - w / 2 + 16, 296]], 7, "#ffffff66"); box(x - w / 2 + 10, 262 - 32, w - 20, 64, 8, C.white); const f = k == null ? 1 : flinch(k); at(x, 262, () => say(label, 0, size * .32, size, { align: "center", font: "Hand", weight: 400, tight: 0 }), 0, f); };
  jar(520, 160, 176, C.cream, C.rose, "flour", 50); jar(700, 150, 150, C.white, C.grey, "sugar", 50); jar(1070, 210, 192, C.tomato, C.brick, word(1), 37, 1); jar(880, 136, 140, C.moss, C.pine, "tea", 50); jar(1268, 140, 160, C.gold, C.crust, "rice", 50);
  // window
  box(90, 130, 260, 330, 16, C.cream, { dark: C.rose, from: .6, by: .6 }); box(112, 152, 216, 286, 8, C.sky, { dark: C.white, from: 2.4, by: .9 }); line([[220, 152], [220, 438]], 14, C.cream); line([[112, 296], [328, 296]], 14, C.cream);
  // counter
  box(380, 690, 1130, 272, 0, C.teal, { dark: C.pine, from: 1.1, by: .8 }); for (let i = 0; i < 4; i++) { box(402 + i * 278, 722, 254, 214, 10, "#5db1a4", { dark: C.pine, from: .7, by: .6 }); oval(628 + i * 278 - (i % 2) * 200, 760, 10, 10, C.gold); }
  box(356, 660, 1180, 40, 10, C.bark, { dark: C.deep, from: 1.3, by: .6 });
  // kettle
  curve("M452 656 q-14 -130 74 -134 q88 4 76 134z", C.tomato, [440, 522, 170, 134], { dark: C.brick, from: .4, by: .95 }); oval(527, 516, 13, 13, C.ink); line([[598, 604], [640, 566]], 20, C.tomato); g.lineWidth = 13; g.strokeStyle = C.ink; g.beginPath(); g.arc(527, 548, 62, -2.7, -.45); g.stroke(); steam(652, 552, t, 1.1);
  // a plate, and a toaster that is pleased
  oval(860, 654, 160, 16, C.white, { dark: C.grey, by: .7 }); croissant(795, 604, .92, -.08); croissant(930, 606, .92, .14);
  const pop = Math.abs(Math.sin(t * 2.6)); croissant(1236, 512 - pop * 46, .9, -.1 + pop * .16); box(1122, 526, 230, 134, 34, C.sky, { dark: C.blue, from: .5, by: .95 }); box(1146, 520, 182, 14, 7, C.ink); line([[1352, 570], [1376, 570]], 14, C.ink); oval(1158, 658, 14, 8, C.ink); oval(1316, 658, 14, 8, C.ink);
  // fridge and somebody waiting for the toaster
  box(1590, 210, 300, 752, 36, C.cream, { dark: C.rose, from: .3, by: .95 }); line([[1590, 480], [1890, 480]], 8, C.rose); line([[1624, 300], [1624, 420]], 16, C.ink); line([[1624, 540], [1624, 700]], 16, C.ink); at(1770, 360, () => { box(-62, -46, 124, 92, 4, C.white); curve("M-46 30 l28 -44 l18 24 l16 -18 l28 38z", C.moss, null); oval(24, -22, 10, 10, C.gold); }, .08);
  person({ hip: [226, 634], lean: .03, look: 1, nod: pop * -.08, skin: "#f0c3a0", hair: C.tomato, style: "long", top: C.ink, topDark: C.deep, legs: C.blue, shoes: C.tomato, glasses: true, hands: [[360, 530, -1], [250, 670, 1]], feet: [[262, 946], [180, 946]], holds: (h) => { mug(h[0] + 14, h[1] + 30, C.gold, C.crust, .95); steam(h[0] + 12, h[1] - 52, t + 2, .7); } });
}

// ---- where it hums
function servers(t) {
  walls("#26325f", C.grey, C.ink, C.deep);
  for (let i = 0; i < 12; i++) line([[i * 176, 0], [i * 176, 936]], 4, "#ffffff0c");
  box(0, 92, W, 40, 0, C.blue, { dark: C.ink, from: 1.4, by: .7 }); for (const [x, c, d] of [[470, C.tomato, 60], [540, C.gold, 90], [610, C.sky, 40], [1010, C.gold, 70], [1090, C.tomato, 50], [1480, C.sky, 90], [1540, C.tomato, 40]]) { g.lineWidth = 15; g.strokeStyle = c; g.beginPath(); g.moveTo(x, 120); g.bezierCurveTo(x - d, 170, x + d, 200, x, 262); g.stroke(); }
  const rack = (x, seed) => { box(x, 250, 400, 712, 16, C.deep, { dark: "#05070f", from: .3, by: .9 }); const r = chance(seed); for (let i = 0; i < 9; i++) { box(x + 24, 276 + i * 74, 352, 60, 8, "#34437a", { dark: C.deep, from: .9, by: .7 }); for (let k = 0; k < 7; k++) { const on = Math.sin(t * (3 + r() * 14) + r() * 9) > -.1; oval(x + 50 + k * 26, 306 + i * 74, 7, 7, on ? [C.gold, C.tomato, "#7fe0c0"][Math.floor(r() * 3)] : "#1a2347"); } for (let k = 0; k < 6; k++) line([[x + 262 + k * 17, 292 + i * 74], [x + 262 + k * 17, 320 + i * 74]], 6, C.deep); } };
  rack(360, 1); rack(810, 2); rack(1260, 3);
  // tape
  at(1010, 520, () => { cut([[-196, -52], [190, -58], [200, 48], [184, 56], [-190, 54], [-204, 40]], C.cream, { dark: C.rose, from: .8, by: .6 }); say("do not unplug!", 0, -10, 38, { font: "Hand", weight: 400, align: "center", tight: 0, ink: C.brick }); at(0, 18, () => say(word(2), 0, 24, 60, { font: "Hand", weight: 400, align: "center", tight: 0 }), 0, flinch(2)); }, -.035);
  // lunch, kept warm
  oval(1460, 248, 96, 11, C.white, { dark: C.grey, by: .6 }); croissant(1460, 202, .92, -.05); steam(1420, 150, t, .9); steam(1500, 152, t + 1.4, .9);
  // the one who must not unplug it
  line([[1762, 330], [1696, 962]], 18, C.gold); line([[1840, 330], [1892, 962]], 18, C.gold); for (let i = 0; i < 6; i++) line([[1752 - i * 10, 420 + i * 96], [1848 + i * 8, 420 + i * 96]], 14, C.gold);
  person({ hip: [218, 800], lean: .22, look: 1, nod: Math.sin(t * 9) * .02, skin: "#c98660", hair: "#2a1a1c", style: "bald", top: C.sage, topDark: C.moss, legs: C.gold, shoes: C.tomato, hands: [[402, 716, -1], [350, 800, -1]], feet: [[300, 946, -1], [90, 946, -1]] });
  g.save(); g.globalAlpha *= .25 + .1 * Math.sin(t * 7); oval(400, 700, 90, 90, C.gold); g.restore();
  g.lineWidth = 14; g.strokeStyle = C.tomato; g.beginPath(); g.moveTo(360, 900); g.bezierCurveTo(300, 1000, 180, 900, 60, 950); g.lineTo(0, 950); g.stroke();
}

// ---- nobody is asleep here
const STITCH = {};
function stitched(words) { if (STITCH[words]) return STITCH[words]; const c = Object.assign(document.createElement("canvas"), { width: 132, height: 30 }), p = c.getContext("2d", { willReadFrequently: true }); p.font = "700 25px Say"; p.textAlign = "center"; p.fillText(words, 66, 22); const d = p.getImageData(0, 0, 132, 30).data, all = []; for (let y = 0; y < 30; y++) for (let x = 0; x < 132; x++) if (d[(y * 132 + x) * 4 + 3] > 120) all.push([x - 66, y - 15]); return STITCH[words] = all; }
function lounge(t) {
  walls("#8fb59a", C.wood, C.bark, C.moss);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) at(x * 156 + (y % 2) * 78 + 10, y * 108 + 40, () => curve("M0 -22 q18 18 0 44 q-18 -26 0 -44z", "#5f8a5c55", null));
  // what granny made
  box(540, 120, 504, 296, 12, C.gold, { dark: C.crust, from: .6, by: .95 }); box(566, 146, 452, 244, 4, C.white, { dark: C.rose, from: .9, by: .35 });
  const thread = (list, x, y, s, ink) => { g.lineWidth = s * .42; g.strokeStyle = ink; g.lineCap = "butt"; g.beginPath(); for (const [a, b] of list) { const px = x + a * s, py = y + b * s; g.moveTo(px, py); g.lineTo(px + s * .9, py + s * .9); g.moveTo(px + s * .9, py); g.lineTo(px, py + s * .9); } g.stroke(); };
  at(792, 268, () => thread(stitched(word(3)), 0, 0, 3.05, C.tomato), 0, flinch(3));
  const heart = [[0, 1], [1, 0], [2, 0], [3, 1], [4, 0], [5, 0], [6, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 4], [1, 3], [0, 2], [1, 1], [2, 1], [3, 2], [4, 1], [5, 1], [1, 2], [2, 2], [4, 2], [5, 2], [2, 3], [3, 3], [4, 3], [3, 4]]; for (const x of [620, 770, 920]) for (const y of [172, 330]) thread(heart, x, y, 6, C.teal);
  // lamp, sofa, sleeper
  line([[1560, 330], [1560, 940]], 14, C.ink); oval(1560, 950, 74, 16, C.ink); g.save(); g.globalAlpha *= .22; cut([[1450, 380], [1670, 380], [1880, 962], [1260, 962]], C.white); g.restore(); cut([[1490, 200], [1630, 200], [1690, 384], [1430, 384]], C.cream, { dark: C.gold, from: .7, by: .8 });
  oval(960, 976, 700, 26, C.tomato, { dark: C.brick, from: .2, by: .8 });
  box(300, 560, 960, 330, 60, C.blue, { dark: C.ink, from: 1.1, by: .75 }); box(340, 700, 880, 150, 30, "#74a6cc", { dark: C.ink, from: 1.3, by: .55 }); for (const x of [380, 1170]) line([[x, 880], [x, 950]], 24, C.bark);
  const air = Math.sin(t * 2) * 5; box(330, 612, 210, 110, 44, C.cream, { dark: C.rose, from: .9, by: .8 });
  limb([830, 700], [1010, 640], [1150, 706], 62, C.ink, C.ink); limb([830, 712], [1000, 706], [1196, 716], 62, C.deep, C.deep); at(1196, 700, () => { box(-10, -72, 52, 90, 24, C.tomato); oval(34, -48, 9, 9, "#f0c3a0"); }, .1); at(1150, 690, () => box(-10, -72, 52, 90, 24, C.gold, { dark: C.crust, by: .6 }), .1);
  { const p = hull([560, 672 + air * .3], 58, [820, 684], 62); piece(p, C.gold, [500, 610, 390, 150], { dark: C.crust, from: 1.2, by: .85 }); }
  at(462, 640, () => { oval(0, 0, 62, 54, "#f0c3a0", { dark: "#a4553a", from: 1.4, by: .5 }); curve("M-62 10 q-22 -70 50 -72 q30 0 26 22 q-40 8 -46 58z", C.bark, null); box(-26, -30, 82, 40, 14, C.tomato, { dark: C.brick, by: .7 }); bend([20, 34], [30, 42 + air * .5], [40, 32], 5, "#8a3b2c"); }, -.12);
  limb([600, 690], [690, 790], [640, 872], 44, C.gold, C.gold); oval(640, 880, 24, 23, "#f0c3a0");
  [0, 1, 2].forEach((i) => { const q = (t * .5 + i / 3) % 1; say("z", 440 - q * 110 + Math.sin(q * 7) * 14, 560 - q * 190, 40 + q * 50, { ink: C.white, alpha: Math.sin(q * Math.PI) }); });
  // the dog has found something
  const wag = Math.sin(t * 17) * .4; at(1690, 800, () => { at(120, 20, () => bend([0, 0], [56, -30], [70, -96], 26, C.bark), wag); for (const [x, c] of [[-70, C.bark], [82, C.bark], [-40, C.wood], [112, C.wood]]) line([[x, 60], [x, 146]], 32, c); piece(hull([-50, 30], 60, [90, 34], 54), C.wood, [-110, -30, 260, 120], { dark: C.bark, from: 1.2, by: .8 }); curve("M-10 -20 q60 -30 90 30 q-30 50 -80 30z", C.cream, null);
    at(-110, -40, () => { oval(0, 0, 62, 56, C.wood, { dark: C.bark, from: .9, by: .6 }); oval(-50, 20, 42, 30, C.cream); oval(-86, 6, 15, 12, C.deep); oval(-22, -14, 7, 9, C.deep); curve("M10 -46 q60 -10 56 60 q-6 36 -30 24 q-26 -30 -26 -84z", C.bark, null); croissant(-62, 40, .82, .1); }, Math.sin(t * 8) * .05); });
}

// ---- work
const CODE = Array.from({ length: 15 }, (_, i) => { const r = chance(60 + i); return { in: [0, 1, 1, 2, 2, 1, 0, 0, 1, 2, 3, 2, 1, 0, 0][i], bits: Array.from({ length: 1 + Math.floor(r() * 3) }, () => [.08 + r() * .22, [C.sky, C.gold, C.rose, C.cream][Math.floor(r() * 4)]]) }; });
function desks(t) {
  walls("#c3dbe2", C.sage, C.moss, C.white);
  box(80, 110, 760, 470, 14, C.white, { dark: C.blue, from: .7, by: .35 }); box(104, 134, 712, 422, 6, C.sky, { dark: C.white, from: Math.PI / 2, by: .9 }); g.save(); g.beginPath(); g.rect(104, 134, 712, 422); g.clip(); for (const [x, w, h, c] of [[110, 120, 170, C.rose], [210, 90, 250, C.blue], [310, 150, 130, C.pink], [430, 80, 290, C.teal], [520, 130, 200, C.rose], [640, 90, 310, C.blue], [730, 120, 160, C.pink]]) { box(x, 556 - h, w, h, 0, c, { dark: C.ink, from: .3, by: .35 }); for (let y = 556 - h + 24; y < 540; y += 38) for (let k = x + 18; k < x + w - 20; k += 30) box(k, y, 13, 18, 1, "#fff5dcaa"); } g.restore(); line([[460, 134], [460, 556]], 14, C.white);
  lamp(980, 170, C.tomato, C.brick);
  // two desks
  box(120, 690, 1640, 34, 8, C.bark, { dark: C.deep, from: 1.3, by: .6 }); for (const x of [170, 850, 1010, 1700]) line([[x, 724], [x, 950]], 20, C.ink); box(1520, 724, 170, 200, 8, C.tomato, { dark: C.brick, from: .8, by: .9 }); line([[1580, 780], [1630, 780]], 10, C.ink); line([[1580, 860], [1630, 860]], 10, C.ink);
  // the screen that faces us
  cut([[1220, 620], [1320, 620], [1348, 690], [1192, 690]], C.grey, { dark: C.ink, by: .6 }); box(1030, 250, 480, 384, 20, C.ink, { dark: C.deep, by: .8 }); box(1052, 272, 436, 330, 6, "#232d58");
  CODE.forEach((l, i) => { let x = 1076 + l.in * 28; if (i > 4 + (t * 4) % 11) return; for (const [w, c] of l.bits) { line([[x, 296 + i * 20], [x + w * 260, 296 + i * 20]], 9, c); x += w * 260 + 22; } });
  at(1392, 402, () => { cut([[-100, -76], [98, -80], [104, 66], [78, 84], [-96, 80]], "#f9cf57", { dark: C.gold, from: .9, by: .9 }); cut([[104, 66], [78, 84], [72, 58]], C.gold); say("don't lose:", 0, -26, 34, { font: "Hand", weight: 400, align: "center", tight: 0 }); at(0, 18, () => say(word(4), 0, 14, 37, { font: "Hand", weight: 400, align: "center", tight: 0 }), 0, flinch(4)); }, .05);
  // the cat is typing
  box(1090, 672, 330, 20, 6, C.cream, { dark: C.grey, by: .6 }); const tail = Math.sin(t * 2.4) * 26; bend([1400, 660], [1500, 676], [1530, 586 + tail * .4], 24, C.ink); curve("M1130 676 q-10 -84 90 -92 q150 -20 196 50 q14 30 -10 42z", C.ink, [1120, 580, 300, 96], { dark: C.deep, by: .8 }); at(1150, 604, () => { cut([[-46, -26], [-40, -78], [-8, -48]], C.ink); cut([[46, -26], [40, -78], [8, -48]], C.ink); oval(0, 0, 54, 44, C.ink); for (const s of [-1, 1]) { oval(s * 20, -4, 10, Math.sin(t * 1.1) > .93 ? 2 : 11, C.gold); oval(s * 20, -4, 4, 9, C.deep); } oval(0, 14, 6, 4, C.rose); });
  const press = Math.sin(t * 19) > 0 ? 5 : 0; line([[1180, 672 - press], [1150, 680]], 24, C.ink);
  mug(1580, 690, C.teal, C.pine, 1); 
  // the one who works, and breakfast in the way
  box(560, 672, 210, 18, 6, C.grey); cut([[738, 676], [764, 676], [820, 520], [796, 514]], C.grey, { dark: C.ink, by: .7 });
  line([[300, 830], [300, 950]], 18, C.ink); line([[220, 950], [380, 950]], 18, C.ink); box(190, 786, 220, 50, 24, C.tomato, { dark: C.brick, by: .8 }); box(160, 520, 50, 270, 24, C.tomato, { dark: C.brick, by: .8 });
  person({ hip: [300, 740], lean: .1, look: 1, nod: Math.sin(t * 7.5) * .07, skin: "#d99a73", hair: C.bark, style: "short", phones: true, top: C.cream, topDark: C.rose, legs: C.pine, shoes: C.gold, hands: [[600, 650 - (Math.sin(t * 24) > 0 ? 10 : 0), -1], [650, 652 - (Math.sin(t * 24) < 0 ? 10 : 0), -1]], feet: [[520, 946, -1], [450, 946, -1]] });
  croissant(900, 640, .9, -.04);
}

// ---- it goes up and to the right
function meeting(t) {
  walls("#e06a50", C.bark, C.deep, C.brick);
  for (let i = 0; i < 24; i++) line([[i * 84, 0], [i * 84, 936]], 26, "#b93a2b2a", false);
  box(640, 110, 900, 540, 18, C.grey, { dark: C.ink, from: .8, by: .5 }); box(662, 132, 856, 496, 8, C.white, { dark: C.sky, from: .8, by: .55 }); box(900, 642, 300, 20, 6, C.ink); line([[930, 640], [1000, 640]], 13, C.tomato); line([[1030, 640], [1100, 640]], 13, C.pine);
  say("Q4: more", 706, 218, 74, { font: "Hand", weight: 400, tight: 0 });
  line([[720, 262], [720, 470], [1210, 470]], 7, C.ink); [[760, 50], [848, 74], [936, 66], [1024, 116], [1112, 176]].forEach(([x, h], i) => box(x, 466 - h, 56, h, 3, [C.sky, C.teal, C.sky, C.teal, C.tomato][i], { dark: C.ink, from: 1.2, by: .3 }));
  g.lineWidth = 9; g.strokeStyle = C.tomato; g.beginPath(); g.moveTo(736, 440); g.quadraticCurveTo(1020, 420, 1200, 226); g.stroke(); line([[1160, 232], [1202, 224], [1204, 268]], 9, C.tomato);
  at(1200, 560, () => { say("password:", -500, 16, 62, { font: "Hand", weight: 400, tight: 0, ink: C.pine }); at(6, 0, () => say(word(5), 0, 20, 84, { font: "Hand", weight: 400, tight: 0, align: "center" }), 0, flinch(5)); bend([-176, 42], [0, 28], [184, 40], 7, C.tomato); bend([-160, 54], [10, 42], [170, 53], 7, C.tomato); });
  // she points with what she has
  const beat = Math.sin(t * 6.5) * 14; person({ hip: [1660, 634], lean: -.05, look: -1, nod: Math.sin(t * 6.5) * .04, skin: "#f0c3a0", hair: "#2a1a1c", style: "long", top: C.gold, topDark: C.crust, legs: C.ink, shoes: C.cream, hands: [[1440, 392 + beat, 1], [1740, 720, -1]], feet: [[1620, 946], [1712, 946]], holds: (h) => croissant(h[0] - 40, h[1] - 30, .92, -.5) });
  // three heads that nod
  for (const x of [470, 226]) { line([[x, 890], [x, 950]], 18, C.deep); line([[x - 60, 950], [x + 60, 950]], 16, C.deep); box(x - 90, 868, 180, 34, 16, C.ink); }
  const table = () => { box(160, 792, 1240, 38, 16, C.cream, { dark: C.rose, from: 1.3, by: .8 }); cut([[420, 830], [560, 830], [590, 962], [390, 962]], C.ink); cut([[1000, 830], [1140, 830], [1170, 962], [970, 962]], C.ink); };
  person({ hip: [470, 830], lean: .06, look: 1, nod: Math.max(0, Math.sin(t * 6.5 - .5)) * .13, skin: "#8a5238", hair: C.deep, style: "curly", top: C.teal, topDark: C.pine, hands: [[620, 772, -1]], feet: [[600, 946, -1], [520, 946, -1]], shoes: C.gold, tall: 170 });
  person({ hip: [226, 840], lean: .04, look: 1, nod: Math.max(0, Math.sin(t * 6.5 - .9)) * .13, skin: "#f0c3a0", hair: C.cream, style: "bun", top: C.pink, topDark: C.rose, glasses: true, hands: [[380, 776, -1]], feet: [[350, 946, -1], [280, 946, -1]], legs: C.pine, tall: 170 });
  table(); mug(700, 792, C.tomato, C.brick, .9); mug(330, 792, C.sky, C.blue, .8); cut([[850, 790], [1080, 790], [1096, 780], [868, 780]], C.white, { dark: C.grey, by: .5 }); 
}

// ---- the roof, all three rooms wide. x runs from 0 to 3 * W
function roof(t, plane) {
  box(0, 0, 3 * W, H, 0, "#a9d6e2", { dark: C.cream, from: Math.PI / 2, by: .9 });
  oval(620, 300, 130, 130, C.gold, { dark: C.tomato, from: 1.2, by: .8 }); croissant(4500, 112, 1.15, -.5, { pale: true });
  for (const [x, y, s] of [[300, 520, 1.2], [1300, 170, 1], [2300, 620, 1.3], [3500, 200, 1.1], [4300, 560, 1.4], [5400, 420, 1.1]]) at(x + t * 9, y, () => curve("M-190 40 q-20 -64 52 -64 q16 -66 88 -58 q54 -50 108 6 q70 -14 74 50 q50 10 34 66z", C.white, [-200, -90, 400, 130], { dark: C.blue, from: Math.PI / 2, by: .45 }), 0, s);
  // the plane pulls it past, in letters as tall as a person
  if (plane != null) { const wave = (x) => Math.sin(x / 170 - t * 6) * 20, x0 = plane, y0 = 330, L = 1180;
    at(x0 + L / 2 + 330, y0 - 6 + Math.sin(t * 3) * 8, () => { line([[-190, 6], [-330, 4]], 5, C.ink); curve("M-190 0 q30 -60 150 -66 h130 q80 6 92 66 q-10 50 -100 54 h-150 q-90 -6 -122 -54z", C.tomato, [-190, -70, 380, 130], { dark: C.brick, from: 1.4, by: .9 }); cut([[-186, 4], [-226, -92], [-160, -92], [-110, -20]], C.tomato, { dark: C.brick }); box(-20, -118, 210, 28, 14, C.cream, { dark: C.rose, by: .7 }); line([[10, -92], [20, -50]], 9, C.ink); line([[150, -92], [140, -50]], 9, C.ink); box(-10, 34, 220, 30, 15, C.cream, { dark: C.rose, by: .7 }); oval(66, -72, 30, 32, "#d99a73"); curve("M34 -76 q6 -34 40 -30 q26 6 24 28z", C.bark, null); oval(84, -74, 11, 11, C.sky); line([[70, -52], [20, -44], [-24, -62]], 14, C.cream); oval(190, 0, 16, 18, C.gold); g.save(); g.globalAlpha *= .45; oval(204, 0, 9, 104, C.white); g.restore(); line([[40, 64], [28, 104]], 9, C.ink); line([[110, 64], [120, 104]], 9, C.ink); oval(28, 112, 22, 22, C.ink); oval(120, 112, 22, 22, C.ink); }, -.03 + Math.sin(t * 2.4) * .02);
    const top = [], low = []; for (let i = 0; i <= 40; i++) { const x = x0 - L / 2 + L * i / 40; top.push([x, y0 - 118 + wave(x)]); low.unshift([x, y0 + 118 + wave(x)]); } cut([...top, ...low, [x0 - L / 2 + 60, y0 + wave(x0 - L / 2)]], C.cream, { dark: C.rose, from: 1.1, by: .55 });
    line([[x0 + L / 2, y0 - 118 + wave(x0 + L / 2)], [x0 + L / 2, y0 + 118 + wave(x0 + L / 2)]], 12, C.bark); line([[x0 + L / 2, y0 - 110 + wave(x0 + L / 2)], [x0 + L / 2 + 90, y0]], 5, C.ink); line([[x0 + L / 2, y0 + 110 + wave(x0 + L / 2)], [x0 + L / 2 + 90, y0]], 5, C.ink);
    const text = word(6); g.font = "800 190px Say"; g.letterSpacing = "-4px"; const whole = g.measureText(text).width, k = Math.min(1, 1010 / whole); let x = x0 + 22 - whole * k / 2; for (const l of text) { g.font = "800 190px Say"; g.letterSpacing = "-4px"; const w = g.measureText(l).width * k; at(x + w / 2, y0 + wave(x + w / 2) + 58, () => say(l, 0, 0, 190, { weight: 800, align: "center", ink: C.ink }), Math.cos((x + w / 2) / 170 - t * 6) * .11, k * flinch(6)); x += w; } g.letterSpacing = "0px"; }
  // the roof itself
  box(0, 962, 3 * W, 118, 0, C.ink); box(-20, 930, 3 * W + 40, 46, 0, C.tomato, { dark: C.brick, from: Math.PI / 2, by: .6 }); for (let i = 0; i < 58; i++) box(i * 100 + 8, 900, 62, 34, [8, 8, 0, 0], C.cream, { dark: C.rose, from: .4, by: .6 });
  const chimney = (x, h, c, d) => { box(x, 906 - h, 130, h, 4, c, { dark: d, from: .2, by: .95 }); box(x - 14, 906 - h - 26, 158, 34, 6, C.ink); };
  chimney(330, 220, C.rose, C.brick); steam(395, 640, t, 2.2); chimney(4010, 260, C.rose, C.brick); steam(4075, 600, t + 1, 2.2);
  // a water tank on legs
  for (const x of [1120, 1330, 1220]) line([[x, 640], [x + (x - 1220) * .25, 904]], 16, C.ink); line([[1126, 760], [1330, 860]], 8, C.ink); line([[1330, 760], [1110, 860]], 8, C.ink); box(1080, 420, 290, 230, 14, C.wood, { dark: C.bark, from: .2, by: .95 }); for (let i = 1; i < 7; i++) line([[1080 + i * 41, 424], [1080 + i * 41, 646]], 4, "#8a523777"); cut([[1056, 424], [1394, 424], [1225, 320]], C.teal, { dark: C.pine, from: .3, by: .8 }); for (const y of [480, 590]) line([[1078, y], [1372, y]], 9, C.ink);
  line([[5100, 904], [5100, 470]], 12, C.ink); for (let i = 0; i < 4; i++) line([[5100 - 90 + i * 16, 500 + i * 60], [5100 + 90 - i * 16, 500 + i * 60]], 9, C.ink); plant(3260, 904, .9, Math.sin(t * 1.6) * .05); plant(5400, 904, 1, Math.sin(t * 1.4) * .05, C.gold, C.crust);
  // four pigeons, one breakfast
  const bird = (x, y, s, face, peck, c = C.grey) => at(x, y, () => { g.scale(face, 1); line([[-6, -8], [-10, 26]], 7, C.tomato); line([[16, -8], [16, 26]], 7, C.tomato); curve("M-104 -20 q60 -10 70 -44 q40 -40 86 -16 q34 34 6 66 q-30 24 -72 18 q-50 -4 -90 -24z", c, [-104, -90, 170, 100], { dark: C.ink, from: 1.2, by: .6 }); curve("M-70 -26 q30 -34 74 -30 q-10 36 -74 30z", C.ink, null); at(42, -70, () => { piece(hull([0, 14], 24, [6, -26], 25), C.teal, [-30, -60, 70, 110], { dark: C.pine, from: 1, by: .9 }); oval(12, -32, 6, 6, C.gold); oval(13, -32, 2.6, 2.6, C.deep); cut([[28, -36], [54, -24], [28, -20]], C.gold); }, peck); }, 0, s);
  bird(2010, 872, 1.15, 1, Math.max(0, Math.sin(t * 7)) * .3); bird(2560, 872, 1.15, -1, Math.max(0, Math.sin(t * 8 + 1)) * .3, C.sage); bird(2790, 872, 1.05, -1, Math.max(0, Math.sin(t * 6 + 2)) * .2); bird(1740, 872, 1, 1, .1, C.pink); croissant(2290, 846, 1.05, Math.sin(t * 8) * .05);
}

const ROOMS = [[0, 1, reception], [1, 1, kitchen], [2, 1, servers], [2, 0, lounge], [1, 0, desks], [0, 0, meeting]];
