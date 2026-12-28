// ---------------------------------------------------------------- the wall: five windows across, four down

const PX = 1760, PY = 1080, WALL = [["bees", "cake", "cups", "letters", "balloons"], ["snails", "building", "trains", "laundry", "garden"], ["hot", "jar", "house", "ice", "cars"], ["cats", "pie", "rocket", "sea", "ducks"]];
const BIG = { building, laundry, sea, pie }, PLACE = {}; WALL.forEach((row, j) => row.forEach((n, i) => PLACE[n] = [i * PX, j * PY]));
const TITLES = { bees: "Honey", cake: "Launch", cups: "Coffee bar", letters: "Newsletter", balloons: "Sign-ups", snails: "Support", building: "14 Harbour Street", trains: "Line 6", laundry: "Suds & Co", garden: "Sales team", hot: "Server room", jar: "Savings", house: "Site 22", ice: "Runway", cars: "Garage", cats: "Shelter", pie: "Pie shop", rocket: "Road to 10,000", sea: "Customers", ducks: "Leads" };

// ---------------------------------------------------------------- where the camera is. [beat, board, x, y, how near, beats to get there (0 is a cut), how much nearer it creeps each beat]

const DROP = 14, END = 106;
const SHOTS = [
  [DROP, "building", 800, 405, 1.02, 0, .012], [16, "building", 980, 420, 1.62, 0, .03], [17.5, "building", 880, 140, 3.5, 0, .05], [18.5, "building", 1000, 140, 5.6, 0, .08], [19.5, "building", 1190, 300, 3.4, 0, .05], [21, "building", 330, 310, 1.8, 0, .03], [22.4, "building", 800, 405, 1.02, 0, .01],
  [24, "building", 800, 770, 2.4, .8, .02], [25.4, "building", 1130, 640, 2.05, .6, .012], [30, "building", 1130, 610, 2.5, .5, .03], [33, "building", 1160, 640, 3.1, 0, .03], [34.7, "building", 800, 405, 1.02, 0, .01], [36, "building", 1080, 320, 1.4, 0, .02], [38.8, "building", 330, 310, 1.8, 0, .03], [40.4, "building", 800, 405, 1.02, 0, .01],
  [42, "laundry", 800, 405, 1.02, 1.9, .012], [45, "laundry", 425, 330, 3.0, 0, .04], [46.4, "laundry", 800, 405, 1.12, 0, .02], [48.4, "laundry", 800, 770, 2.4, .7, .02], [49.7, "laundry", 640, 610, 2.05, .6, .012], [52.8, "laundry", 800, 405, 1.12, 0, .02], [54.2, "laundry", 175, 640, 3.1, 0, .05], [56.7, "laundry", 800, 405, 1.02, 0, .01],
  [57.5, "sea", 800, 405, 1.02, 1.9, .012], [60.4, "sea", 700, 420, 2.4, 0, .05], [61.6, "sea", 800, 620, 1.95, .6, .012], [65, "sea", 800, 405, 1.02, 0, .015], [66.6, "sea", 760, 430, 2.2, 0, .05], [68, "sea", 420, 200, 2.3, 0, .05], [69.4, "sea", 800, 405, 1.02, 0, .01],
  [71, "pie", 800, 405, 1.02, 1.9, .012], [74, "pie", 1010, 610, 1.95, .6, .012], [76.9, "pie", 1030, 430, 1.5, 0, .02], [79, "pie", 1140, 330, 3.0, 0, .05], [80.2, "pie", 930, 400, 1.6, 0, .02], [82, "pie", 800, 770, 2.4, .8, .02], [83.8, "pie", 800, 405, 1.02, 0, 0],
  [92, "pie", 800, 405, 1.02, 0, 0], [92.3, "wall", 2 * PX + 800, 1.5 * PY + 392, .212, 3.4, -.0008],
];
const spot = ([, n, x, y]) => n === "wall" ? [x, y] : [PLACE[n][0] + x, PLACE[n][1] + y];
function camera(b) {
  let i = 0; while (i + 1 < SHOTS.length && b >= SHOTS[i + 1][0]) i++; const s = SHOTS[i], [x, y] = spot(s), z = s[4] * (1 + s[6] * (b - s[0])), over = s[5]; if (!over || b > s[0] + over) return { x, y, z };
  const l = SHOTS[i - 1], [lx, ly] = spot(l), lz = l[4] * (1 + l[6] * (s[0] - l[0])), p = swift((b - s[0]) / over), far = Math.hypot(x - lx, y - ly) > 2000 && l[1] !== s[1] && s[1] !== "wall" ? 1 - .42 * Math.sin(p * Math.PI) : 1; return { x: mix(lx, x, p), y: mix(ly, y, p), z: lz * (z / lz) ** p * far };
}

// ---------------------------------------------------------------- a window, its dock, and the slip you write on

const DOCK = ["Ask", "Change", "Note", "Share"], dockX = (i) => 800 - 300 + i * 200, DOCK_Y = 826;
const PRESSED = { building: [[24.95, 25.6, 1]], laundry: [[49.05, 49.9, 2]], sea: [[61.3, 61.9, 2]], pie: [[73.7, 74.3, 2], [83.05, 84, 3]] };
function icon(i, c) { if (i === 0) { dot(0, 0, 8); line(c, 3.4); stroke([[6, 6], [11, 11]], c, 3.4); } if (i === 1) for (const [y, x] of [[-6, -4], [6, 4]]) { stroke([[-11, y], [11, y]], c, 3.2); dot(x, y, 4.6, c); } if (i === 2) { box(-10, -10, 20, 16, 5); line(c, 3.2); path([[-4, 5], [-4, 12], [3, 5]], c); } if (i === 3) { stroke([[0, 6], [0, -10], [-6, -4]], c, 3.4); stroke([[0, -10], [6, -4]], c, 3.4); stroke([[-9, 4], [-9, 10], [9, 10], [9, 4]], c, 3.4); } }
function dock(n, b) {
  const y = DOCK_Y, on = (PRESSED[n] || []).find(([a, z]) => b >= a && b < z + 1.2); shade(() => block(dockX(0) - 100, y - 37, 800, 74, "#fff", 37), .25, 22, 8);
  DOCK.forEach((t, i) => { const lit = on && on[2] === i, x = dockX(i); if (lit) block(x - 92, y - 30, 184, 60, YELLOW, 30); const w = wide(t, 27, 700) + 34; moved(x - w / 2 + 11, y, 1, () => icon(i, INK)); say(t, x - w / 2 + 34, y + 9, 27, { w: 700 }); });
}
function windowAt(n, b, detail) {
  const [x, y] = PLACE[n]; within(() => {
    g.translate(x, y); shade(() => block(-12, -76, BW + 24, BH + 88, "#fff", 30), .2, 50, 22); say(TITLES[n], 24, -24, 34, { w: 700 }); for (let i = 0; i < 3; i++) { dot(BW - 40 - i * 40, -36, 20, "#fff"); dot(BW - 40 - i * 40, -36, 17, SHIRTS[(n.length + i * 3) % 8]); }
    box(0, 0, BW, BH, 20); g.clip(); (BIG[n] || SMALL[n])(b); if (detail && BIG[n]) dock(n, b);
  });
}
// what is said to a board: where, the words, from when to when they are typed, when it is sent
const SLIPS = [["building", 930, 560, "What if we had a fourth lift?", 25.9, 28.9, 29.5, "Change"], ["laundry", 560, 600, "Which ones are nearly done?", 50.1, 52, 52.5, "Note"], ["sea", 640, 590, "And the 31 who left?", 62.1, 64.1, 64.6, "Note"], ["pie", 780, 590, "Make it an actual pie", 74.5, 76.2, 76.6, "Note"]];
function slip(b) {
  for (const [n, x, y, text, from, till, sent, kind] of SLIPS) {
    if (b < from - .5 || b > sent + .35) continue; const p = back((b - from + .5) / .5), gone = clamp((b - sent - .1) / .22), typed = Math.floor(text.length * clamp((b - from) / (till - from)) + .001);
    within(() => {
      g.translate(PLACE[n][0] + x + 230, PLACE[n][1] + y + 40 - gone * 60); g.scale(mix(.7, 1, p) * (1 - gone * .3), mix(.7, 1, p) * (1 - gone * .3)); g.globalAlpha = clamp(p) * (1 - gone); shade(() => block(-240, -88, 480, 180, "#fff", 26), .3, 40, 16);
      say(kind, -212, -48, 21, { c: GREY, w: 700 }); const w = say(text.slice(0, typed), -212, -4, 33, { w: 700 }); if (b % 1 < .6 && b < sent) block(-212 + w + 3, -32, 3.5, 36, INK); const press = clamp(1 - Math.abs(b - sent) / .16); moved(162, 52, 1 - .08 * press, () => { block(-52, -24, 104, 48, typed ? YELLOW : "#ecdfa8", 24); say("Send", 0, 8, 24, { w: 800, align: "center" }); });
    });
  }
}
// what the fourth lift takes, and how many lifts there are
function works(b) {
  const [px, py] = PLACE.building; if (b > 29.9 && b < 32.7) within(() => { const p = back((b - 29.9) / .5); g.translate(px + 1130, py + 610); g.scale(p, p); shade(() => block(-250, -130, 500, 260, "#fff", 28), .3, 40, 16); ["Find room for a shaft", "Hang the cable", "Tell floor 9"].forEach((t, i) => { const done = b > 30.7 + i * .7, y = -78 + i * 78; dot(-194, y, 30, done ? YELLOW : "#e6ebee"); say(String(i + 1), -194, y + 11, 32, { w: 800, align: "center", c: done ? INK : "#9aa3a9" }); say(t, -146, y + 11, 34, { w: 700, c: done ? INK : "#9aa3a9" }); }); });
  if (b >= 32.6 && b < 34.7) within(() => { g.translate(px + 1160, py + 640); shade(() => block(-230, -100, 460, 200, "#fff", 28), .3, 40, 16); const p = soft((b - 33.5) / .7), v = 3 + p; say("Lifts", -196, -38, 34, { w: 700 }); say(String(Math.round(v)), 196, -32, 58, { w: 800, align: "right" }); block(-196, 24, 392, 14, "#e6ebee", 7); block(-196, 24, 392 * (v - 1) / 4, 14, YELLOW, 7); for (let i = 0; i < 5; i++) dot(-196 + i * 98, 31, 5, "#aeb7bd"); dot(-196 + 392 * (v - 1) / 4, 31, 23, INK); dot(-196 + 392 * (v - 1) / 4, 31, 10, "#fff"); });
}

// ---------------------------------------------------------------- the hand. [beat, board, x, y, 1 for a hand, pressed at this beat]

const HAND = [
  [23.4, "building", 1500, 640, 0], [24.7, "building", dockX(1) + 10, DOCK_Y - 2, 1, 24.95], [25.7, "building", 1400, 760, 0], [29.2, "building", 1326, 656, 1, 29.5], [30.4, "building", 1480, 760, 0], [32.9, "building", 1230, 790, 0], [33.5, "building", 1160, 674, 1, 33.5], [34.2, "building", 1258, 674, 1], [34.7, "building", 1258, 674, 1],
  [44.6, "laundry", 1300, 640, 0], [48.8, "laundry", dockX(2) + 10, DOCK_Y - 2, 1, 49.05], [49.9, "laundry", 1080, 760, 0], [52.2, "laundry", 956, 696, 1, 52.5], [53, "laundry", 1010, 780, 0],
  [59.8, "sea", 1400, 500, 0], [61.1, "sea", dockX(2) + 10, DOCK_Y - 2, 1, 61.3], [62, "sea", 1180, 760, 0], [64.3, "sea", 1036, 686, 1, 64.6], [65, "sea", 1400, 800, 0],
  [72.8, "pie", 1500, 600, 0], [73.5, "pie", dockX(2) + 10, DOCK_Y - 2, 1, 73.7], [74.4, "pie", 1300, 790, 0], [76.3, "pie", 1176, 686, 1, 76.6], [77, "pie", 1500, 830, 0], [81.4, "pie", 1500, 700, 0], [82.8, "pie", dockX(3) + 10, DOCK_Y - 2, 1, 83.05], [83.7, "pie", dockX(3) + 10, DOCK_Y - 2, 1],
];
function hand(b, cam) {
  let i = 0; while (i + 1 < HAND.length && b >= HAND[i + 1][0]) i++; const a = HAND[i], z = HAND[i + 1]; if (b < HAND[0][0] || b > 83.75) return; const same = z && z[1] === a[1], long = same ? Math.min(z[0] - a[0], .9) : 1, p = same ? soft((b - z[0] + long) / long) : 0;
  if (!same && b > a[0] + .6) return; const wx = PLACE[a[1]][0] + mix(a[2], z ? z[2] : a[2], p), wy = PLACE[a[1]][1] + mix(a[3], z ? z[3] : a[3], p) + (z && a[4] && z[4] ? 0 : 40) * Math.sin(p * Math.PI), h = p > .85 ? z[4] : a[4], press = Math.max(...HAND.filter((q) => q[5]).map((q) => clamp(1 - Math.abs(b - q[5]) / .2))); pointer(CX + (wx - cam.x) * cam.z, CY + (wy - cam.y) * cam.z, h, press);
}
function wall(b) {
  const cam = camera(b), see = cam.z < .9; g.fillStyle = GROUND; g.fillRect(0, 0, W, H); within(() => {
    g.translate(CX, CY); g.scale(cam.z, cam.z); g.translate(-cam.x, -cam.y);
    for (const n in PLACE) { const [x, y] = PLACE[n]; if (Math.abs(x + 800 - cam.x) > CX / cam.z + 860 || Math.abs(y + 400 - cam.y) > CY / cam.z + 540) continue; windowAt(n, b, true); } works(b); slip(b);
  }); hand(b, cam);
}

// ---------------------------------------------------------------- before: a table nobody reads

const LOG = Array.from({ length: 60 }, (_, i) => [`${8 + Math.floor(i / 22)}:${String((i * 7) % 60).padStart(2, "0")}`, `Lift ${1 + (i * 2) % 3}`, i % 4 === 1 ? "Floor 9" : `Floor ${(i * 7) % 11}`, String(i % 4 === 1 ? 252 - (i * 5) % 23 : 21 + (i * 13) % 40), String(1 + (i * 5) % 9)]);
function sheet(b) {
  const near = b < 1 ? [2.75, 1120, 505] : b < 1.9 ? [8, 1215, 509] : b < 2.8 ? [1.7, 900, 560] : [1, 960, 540], k = near[0] * (1 + .03 * (b % 1)); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); within(() => {
    g.translate(CX, CY); g.scale(k, k); g.translate(-near[1], -near[2]); block(0, 0, W, 84, "#e9edef"); say("lift-waits.csv", 60, 54, 32, { w: 700, c: "#5c656c" }); ["Time", "Lift", "Where", "Seconds waited", "People"].forEach((t, i) => say(t, 110 + i * 350, 136, 27, { c: "#8b949a" }));
    LOG.forEach((r, j) => { const y = 200 + (j - (b < 2.8 ? 0 : (b - 2.8) * 5)) * 53; if (y < 150 || y > 1100) return; g.fillStyle = "#e3e8ea"; g.fillRect(60, y + 17, 1800, 2); const bad = +r[3] > 200 && b >= 1 && b < 2.8; r.forEach((t, i) => say(t, 110 + i * 350, y, 32, { w: bad ? 800 : 500, c: bad ? "#e0402c" : "#5c656c" })); });
  });
  const p = back((b - 3) / .5); if (b > 3) moved(CX, 560, p * (1 - .06 * clamp(1 - Math.abs(b - 4.4) / .2)), () => { shade(() => block(-300, -74, 600, 148, b > 4.4 ? "#ffdf6b" : YELLOW, 74), .3, 40, 16); say("What does it look like?", 0, 17, 51, { w: 800, align: "center" }); });
  if (b > 3.2) pointer(mix(1700, 1140, soft((b - 3.2) / 1)), mix(1000, 590, soft((b - 3.2) / 1)), b > 4, clamp(1 - Math.abs(b - 4.4) / .2));
}
const WISH = "Why does everyone hate our lifts?", TYPED = [5.4, 9.4], SENT = 10.2;
function ask(b) {
  const rise = clamp((b - 5.6) / 4), p = back((b - 4.6) / .6), typed = Math.floor(WISH.length * clamp((b - TYPED[0]) / (TYPED[1] - TYPED[0])) + .001); g.fillStyle = mixed("#ffffff", "#8fd0ee", soft(rise * 1.6)); g.fillRect(0, 0, W, H);
  within(() => { g.beginPath(); g.rect(0, 0, W, H); g.clip(); for (let n = 0; n < 11; n++) { const q = out((rise * 11 - n) / 1.2); if (q <= 0) continue; const h = 118, y = 1180 - n * h + (1 - q) * 160; block(250, y - h, 1420 * 1, h - 9, ROOMS[n], 4); for (let i = 0; i < 7; i++) block(300 + i * 116, y - h + 24, 70, 50, "rgba(255,255,255,.55)", 5); for (let i = 0; i < 3; i++) { block(1190 + i * 130, y - h, 104, h - 9, "rgba(38,44,56,.8)"); const at = (n * 3 + i * 4 + Math.floor(b)) % 11 < 3; if (at) block(1196 + i * 130, y - h + 8, 92, h - 18, "#fff3cf", 6); } } });
  const press = clamp(1 - Math.abs(b - SENT) / .2); moved(CX, 540, mix(.75, 1, p), () => { shade(() => block(-620, -130, 1240, 260, "#fff", 44), .35, 60, 24); const w = say(WISH.slice(0, typed), -560, -14, 72, { w: 800, tight: -.025 }); if (b % 1 < .6) block(-560 + w + 6, -72, 6, 74, INK); block(-560, 46, 250, 52, "#eef2f3", 26); say("lift-waits.csv", -532, 81, 27, { c: "#5c656c", w: 700 }); moved(480, 70, 1 - .08 * press, () => { block(-86, -38, 172, 76, typed ? YELLOW : "#ecdfa8", 38); say("Show me", 0, 11, 32, { w: 800, align: "center" }); }); });
  pointer(mix(1140, 1452, soft((b - 8.8) / 1)), mix(590, 622, soft((b - 8.8) / 1)) + 260 * Math.sin(clamp((b - 4.6) / 5.2) * Math.PI), b > 9.6, press);
}
const mixed = (a, b, p) => { const f = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = f(a), y = f(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], p)))})`; };

// ---------------------------------------------------------------- the doors of the lift: between the table and the board, and at the end

function doors(shut, words, b) {
  const w = CX * shut; for (const s of [-1, 1]) within(() => { g.translate(s < 0 ? w - CX : W - w, 0); const c = g.createLinearGradient(0, 0, CX, 0); c.addColorStop(0, "#f2bd12"); c.addColorStop(.5, "#ffd948"); c.addColorStop(1, "#f5c21a"); g.fillStyle = c; g.fillRect(0, 0, CX, H); for (let i = 1; i < 4; i++) { block(i * 240 - 2, 0, 4, H, "rgba(140,95,0,.16)"); } block(s < 0 ? CX - 10 : 0, 0, 10, H, "#b98a00"); });
  if (words && shut > .98) words(b);
}
const FLOORS = [[11.2, "1", "counting floors"], [11.9, "3", "hanging cables"], [12.6, "6", "letting people in"], [13.2, "9", "going up"]];
function status(b) { const f = [...FLOORS].reverse().find((x) => b >= x[0]); if (!f) return; const p = back((b - f[0]) / .3); shade(() => block(CX - 430, 330, 860, 420, INK, 60), .4, 60, 24); say(f[1], CX - 380, 640, 340, { w: 800, c: YELLOW, tight: -.05 }); path([[CX - 60, 470 + 14 * Math.sin(b * 6)], [CX - 20, 410 + 14 * Math.sin(b * 6)], [CX + 20, 470 + 14 * Math.sin(b * 6)]], YELLOW); say(f[2], CX - 60, 590 + (1 - p) * 26, 58, { w: 700, c: "#fff" }); }

// ---------------------------------------------------------------- where a board can hang

const GIVE = [[84, "On the lobby wall"], [85.6, "On your phone"], [87.2, "On your wrist"], [88.8, "Inside the lift"], [90.4, "Over the high street"]];
function screen(n, x, y, w, h, b, fx = 800, fy = 430, near = 1) { within(() => { box(x, y, w, h, Math.min(w, h) * .05); g.clip(); const k = Math.max(w / BW, h / BH) * near; g.translate(x + w / 2, y + h / 2); g.scale(k, k); g.translate(-fx, -fy); BIG[n](b); }); }
function give(b) {
  let i = 0; while (i + 1 < GIVE.length && b >= GIVE[i + 1][0]) i++; const s = b - GIVE[i][0], k = 1 + .03 * s + .06 * (1 - out(s / .35));
  within(() => {
    g.translate(CX, CY); g.scale(k, k); g.translate(-CX, -CY);
    if (i === 0) { ground2("#e9d8c4", "#c9a98a"); block(330, 90, 1260, 700, INK, 26); screen("pie", 350, 110, 1220, 660, b); person(500, 1010, 330, 7, 2, b); person(1640, 1020, 350, 12, 0, b); moved(1420, 1010, 1.15, () => { oval(0, -40, 90, 40, "#8a5a3c"); dot(82, -80, 36, "#8a5a3c"); oval(66, -78, 14, 30, "#5d3b28"); dot(94, -88, 5, INK); for (const x of [-60, -30, 40, 62]) block(x, -20, 16, 40, "#8a5a3c", 7); stroke([[-84, -54], [-116, -92 + 14 * Math.sin(b * 12)]], "#8a5a3c", 13); }); }
    if (i === 1) { ground2("#9fd8c4", "#79c0a8"); moved(CX, CY, 1, () => { g.beginPath(); g.moveTo(120, 620); g.bezierCurveTo(420, 560, 380, 260, 240, 60); g.lineTo(120, 60); g.closePath(); fill("#c98d62"); shade(() => block(-218, -440, 436, 900, INK, 66), .3, 50, 24); screen("laundry", -198, -420, 396, 860, 55.2 + s, 175, 512, 1.25); block(-60, -404, 120, 30, INK, 15); for (let j = 0; j < 4; j++) { block(-262, -120 + j * 112, 96, 84, "#c98d62", 42); } g.beginPath(); g.moveTo(180, 640); g.bezierCurveTo(320, 420, 250, 260, 190, 180); g.bezierCurveTo(140, 130, 110, 190, 130, 260); g.lineTo(60, 640); fill("#d59b70"); }, -.06); }
    if (i === 2) { ground2("#f7b6a4", "#ea8f7a"); moved(CX, CY, 1, () => { block(-1200, -210, 2400, 420, "#8a5a3c", 40); block(-250, -330, 500, 660, "#2b303b", 60); shade(() => block(-290, -290, 580, 580, INK, 150), .4, 50, 20); within(() => { box(-262, -262, 524, 524, 124); g.clip(); screen("sea", -262, -262, 524, 524, 66.2 + s, 436, 430, 1); }); block(290, -50, 26, 100, "#59646f", 10); }, -.12); }
    if (i === 3) { ground2("#aeb9c4", "#8593a0"); for (let x = 0; x < 9; x++) block(x * 240, 0, 4, H, "rgba(255,255,255,.35)"); block(590, 100, 740, 470, INK, 24); screen("building", 610, 120, 700, 430, 41 + s * .5, 1100, 430, 1.12); for (let j = 0; j < 7; j++) person(330 + j * 210, 1090, 440, 300 + j, j % 3 ? 0 : 2, b); }
    if (i === 4) { ground2("#2a3d7c", "#f0957a"); for (let j = 0; j < 12; j++) { block(j * 170 - 20, 420 + 260 * rand(j), 160, 900, "#1b2450"); for (let q = 0; q < 12; q++) if (rand(j * 20 + q) > .45) block(j * 170 + 4 + (q % 3) * 44, 700 + Math.floor(q / 3) * 80 - 0, 26, 38, "#ffd873"); } block(700, 640, 34, 500, "#0f1533"); block(1190, 640, 34, 500, "#0f1533"); block(360, 100, 1200, 580, "#0f1533", 14); screen("sea", 380, 120, 1160, 540, 62 + s, 800, 374); }
    }); say(GIVE[i][1], CX, 0, 0); const w = wide(GIVE[i][1], 62, 800) + 110, p = back(s / .3); moved(CX, 968, p, () => { shade(() => block(-w / 2, -58, w, 116, "#fff", 58), .35, 40, 14); say(GIVE[i][1], 0, 21, 62, { w: 800, align: "center" }); });
}
function ground2(a, c) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, a); q.addColorStop(1, c); g.fillStyle = q; g.fillRect(-100, -100, W + 200, H + 200); }

// ---------------------------------------------------------------- the end

const SHUT = 98;
function last(b) {
  const s = b - SHUT - 1; if (s < 0) return; "Presently".split("").reduce((x, c, i) => { const p = back((s - i * .07) / .5); if (s > i * .07) moved(x, 560 + (1 - p) * 90, 1, () => say(c, 0, 0, 250, { w: 800, tight: 0 })); return x + wide(c, 250, 800, 0) - 7; }, CX - (wide("Presently", 250, 800, 0) - 63) / 2);
  const p = out((s - 1.6) / .5); if (s > 1.6) { g.globalAlpha = p; say("Your numbers, looking like your business.", CX, 700 + (1 - p) * 30, 62, { w: 600, align: "center" }); g.globalAlpha = 1; }
  // floor 9 goes home
  for (let i = 0; i < 9; i++) { const q = s - .5 - Math.abs(i - 4) * .22; if (q > 0) person(CX + (i - 4) * 200, 1062 + 270 * (1 - back(q / .7)), 235, 300 + i, 2, b); }
}

// A camera that travels leaves its shutter open: 24 pictures of the last few frames in one, or everything it passes would flicker.
const film = document.createElement("canvas"), f = film.getContext("2d"); film.width = W; film.height = H;
const travels = (b) => SHOTS.some((s) => s[5] && b > s[0] + .03 && b < s[0] + s[5] + .1);
function exposed(b, n = 24) {
  if (!travels(b)) return wall(b); const open = (b > 92 ? .1 : .07) / B;
  for (let i = 0; i < n; i++) { g.globalAlpha = 1; wall(b - open * i / n); f.globalAlpha = 1 / (i + 1); f.drawImage(canvas, 0, 0); } g.drawImage(film, 0, 0);
}

let ready;
stage.draw(async (t) => {
  await (ready ??= Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 40px Gabarito`)))); g.globalAlpha = 1; g.textAlign = "left";
  const b = t / B + 1e-4;
  if (b < 4.6) sheet(b); else if (b < 11.1) ask(b); else if (b >= 84 && b < 92) give(b); else exposed(b);
  if (b > 10.4 && b < DROP + .7) doors(b < DROP ? out((b - 10.4) / .6, 2) : 1 - soft((b - DROP) / .7), status, b);
  if (b > SHUT) { doors(out((b - SHUT) / .6, 2), last, b); }
});
