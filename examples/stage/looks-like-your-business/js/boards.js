// ---------------------------------------------------------------- the boards. Each is 1600 x 860 and knows only the beat it is drawn at.

const BW = 1600, BH = 860;

// ------------------------------------------------ 1: a building and its lifts

const FLOOR = 74, GROUND_Y = 836, ROOMS = ["#f0b9a0", "#f7d58b", "#b9dcc0", "#f3c4d2", "#bfd4f2", "#f8dfa6", "#cfc3ec", "#f2ab9b", "#aee0dc", "#ffd7a1", "#c9e2a8"], floorY = (n) => GROUND_Y - n * FLOOR;
const SHAFTS = [1090, 1190, 1290], TRIPS = [[0, 6, 3, 10, 1, 7, 2, 10, 0, 5, 9.6, 2, 10, 4, 0, 7, 2, 10, 1], [7, 2, 10, 4, 0, 8, 1, 6, 10, 3, 0, 8, 5, 1, 10, 2, 6, 0, 8], [3, 10, 0, 5, 8, 0, 10, 2, 7, 0, 10, 1, 8, 3, 0, 10, 4, 7, 0]];
const LANDED = 36, RUN = 37, LEAVES = 40.6;   // the fourth lift: it stands, they run, it goes
function lift(x, y, id, b, full, open, glass = false) {
  within(() => {
    block(x, y - 68, 84, 68, glass ? "#eafcff" : "#fff3cf", 5); box(x, y - 68, 84, 68, 5); g.clip(); for (let i = 0; i < full; i++) person(x + 12 + (i % 5) * 15, y - 2 - (i > 4 ? 6 : 0), i > 4 ? 56 : 48, id * 40 + i, 0, b);
    const w = 42 * (1 - open), c = glass ? "rgba(255,207,38,.55)" : "#94a1ad"; block(x, y - 68, w, 68, c); block(x + 84 - w, y - 68, w, 68, c); if (w > 2) { block(x + w - 1.5, y - 68, 1.5, 68, "#6f7c88"); block(x + 84 - w, y - 68, 1.5, 68, "#6f7c88"); }
  }); box(x, y - 68, 84, 68, 5); line(glass ? "#e0a800" : "#59646f", 3);
}
function furniture(n, b) {
  const y = floorY(n) - 6, x = 592;
  if (n === 0) { block(x, y - 26, 70, 26, "#8a5a3c", 4); person(x + 35, y - 14, 46, 501, 0, b); block(x, y - 26, 70, 26, "#8a5a3c", 4); }
  else if (n === 1) { block(x, y - 58, 74, 58, "#7a4b30", 3); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) block(x + 5 + i * 7.3, y - 54 + j * 18, 5.6, 14, SHIRTS[(i * 3 + j) % 8]); }
  else if (n === 2) { block(x + 4, y - 7, 76, 7, "#2f6fed", 3); moved(x + 42, y - 10, 1, () => { stroke([[-30, 0], [0, -30 - 6 * Math.abs(Math.sin(b * 1.57))], [26, 0]], "#1fa971", 9); dot(-22, -8, 8, SKIN[0]); }); }
  else if (n === 3) { block(x, y - 44, 60, 32, "#1d1f28", 4); block(x - 4, y - 28, 70, 6, "#fff"); stroke([[x + 6, y - 12], [x + 6, y]], "#1d1f28", 5); stroke([[x + 54, y - 12], [x + 54, y]], "#1d1f28", 5); person(x + 88, y, 48, 512, 2, b); }
  else if (n === 4) { for (let i = 0; i < 4; i++) { block(x + i * 21, y - 12, 15, 12, "#c96a43", 2); for (let k = -1; k < 2; k++) oval(x + 7.5 + i * 21 + k * 5, y - 24 - (k ? 0 : 7), 4, 11, "#2f8d55", k * .5 + .12 * Math.sin(b + i)); } }
  else if (n === 5) { block(x, y - 30, 80, 6, "#8a5a3c"); block(x + 6, y - 24, 5, 24, "#8a5a3c"); block(x + 70, y - 24, 5, 24, "#8a5a3c"); block(x + 20, y - 54, 34, 22, "#262d3a", 3); block(x + 23, y - 51, 28, 16, "#7fe0c0"); }
  else if (n === 6) { block(x, y - 24, 86, 18, "#8a55d7", 7); block(x, y - 42, 86, 22, "#9d6be4", 8); oval(x + 40, y - 28, 20, 9, "#d98b3a"); dot(x + 60, y - 33, 8, "#d98b3a"); path([[x + 54, y - 38], [x + 56, y - 47], [x + 61, y - 40]], "#d98b3a"); path([[x + 61, y - 40], [x + 66, y - 46], [x + 67, y - 36]], "#d98b3a"); }
  else if (n === 7) { block(x + 6, y - 50, 40, 50, "#e8f1f5", 5); block(x + 52, y - 36, 28, 36, "#50586b", 4); block(x + 12, y - 42, 28, 14, "#aee0dc"); }
  else if (n === 8) { stroke([[x + 40, y], [x + 40, y - 44]], "#50586b", 4); path([[x + 22, y - 42], [x + 58, y - 42], [x + 50, y - 60], [x + 30, y - 60]], "#ef5b4c"); block(x + 64, y - 22, 26, 22, "#8a5a3c", 3); }
  else if (n === 9) { for (let i = 0; i < 3; i++) block(x + i * 28, y - 54, 22, 16, "#ffffff", 2); block(x, y - 22, 80, 22, "#d9836d", 4); }
  else for (let i = 0; i < 7; i++) path([[x - 6 + i * 15, y - 62], [x + 7 + i * 15, y - 62], [x + .5 + i * 15, y - 48]], SHIRTS[i]);
}
function building(b, whole = true) {
  const sky = g.createLinearGradient(0, 0, 0, BH); sky.addColorStop(0, "#8fd0ee"); sky.addColorStop(1, "#d8f0f4"); g.fillStyle = sky; g.fillRect(0, 0, BW, BH);
  for (let i = 0; i < 4; i++) { const x = (i * 470 + b * 9) % 1900 - 160, y = 90 + (i * 137) % 300; for (const [a, c, r] of [[0, 0, 34], [38, -12, 44], [82, 0, 32]]) dot(x + a, y + c, r, "rgba(255,255,255,.75)"); }
  block(0, GROUND_Y, BW, 30, "#7bbf83"); dot(1506, 800, 40, "#4da364"); block(1500, 800, 12, 40, "#7a4b30");
  // the house
  block(556, floorY(11) - 14, 848, 18, "#59646f", 4); block(620, floorY(11) - 50, 60, 38, "#8593a0", 3); stroke([[1300, floorY(11) - 14], [1300, floorY(11) - 32]], "#59646f", 4);
  for (let n = 0; n < 11; n++) { const y = floorY(n); block(560, y - FLOOR, 840, FLOOR, ROOMS[n]); for (let i = 0; i < 4; i++) { block(735 + i * 86, y - 62, 44, 32, "rgba(255,255,255,.5)", 3); } block(560, y - 6, 840, 6, "#59646f"); furniture(n, b); say(String(n), 1058, y - 40, 22, { c: "rgba(21,24,29,.55)", w: 800, align: "center" }); }
  for (const x of SHAFTS) { block(x, floorY(11), 84, FLOOR * 11 - 0, "rgba(38,44,56,.86)"); for (let n = 0; n < 11; n++) block(x, floorY(n) - 2, 84, 2, "rgba(255,255,255,.12)"); }
  TRIPS.forEach((stops, k) => { const q = (b + k * 1.1) / 3.4, i = clamp(Math.floor(q), 0, stops.length - 2), f = q - i, p = soft(f / .74), past = k === 1 && b > 19 && b < 21.5, n = past ? mix(9.3, 5.4, (b - 19) / 2.2) : mix(stops[i], stops[i + 1], p), y = floorY(n) - 6; stroke([[SHAFTS[k] + 42, floorY(11)], [SHAFTS[k] + 42, y - 68]], "#c8d0d8", 2); lift(SHAFTS[k], y, k, b, 9, past ? .94 : .72 * (f > .74 ? Math.sin((f - .74) / .26 * Math.PI) : 0) + .22); });
  // who waits
  for (let n = 0; n < 11; n++) if (n !== 9) for (let i = 0; i < 1 + (n * 7) % 3; i++) person(1026 - i * 30, floorY(n) - 6, 50, n * 10 + i, 0, b);
  const drop = b - (LANDED - 1.3);
  if (drop > 0) {   // the fourth lift comes out of the sky
    const y = mix(-1100, 0, out(drop / 1.3, 2)) + (b > LANDED ? 10 * Math.sin((b - LANDED) * 14) * Math.exp(-(b - LANDED) * 4) : 0); within(() => { g.translate(0, y); block(1404, floorY(11), 92, FLOOR * 11, "rgba(190,240,250,.62)"); for (let n = 0; n < 12; n++) block(1404, floorY(n) - 5, 92, 5, "#e0a800"); block(1404, floorY(11) - 14, 5, FLOOR * 11 + 14, "#e0a800"); block(1491, floorY(11) - 14, 5, FLOOR * 11 + 14, "#e0a800"); block(1398, floorY(11) - 30, 104, 20, YELLOW, 5); });
    const away = b < LEAVES ? 9 : 9 - 9 * soft((b - LEAVES) / 1.6) + (b > LEAVES + 3 ? 9 * soft((b - LEAVES - 3) / 1.8) : 0), inside = clamp(Math.floor((b - RUN - 1.24) / .1), 0, 10); lift(1408, floorY(away) - 6 + y, 9, b, inside, b < LEAVES - .2 && b > LANDED + .3 ? 1 : .3, true);
  }
  for (let i = 0; i < 15; i++) { const from = 1030 - i * 21, go = b - RUN - i * .03, x = go > 0 ? from + go * 330 : from; if (x < 1440) person(x, floorY(9) - 6, i % 3 ? 52 : 57, 300 + i, b > LANDED + .2 ? 2 : 1, b, go > 0 ? go * 1.6 : null); else if (b < LEAVES && x < 1450) person(1444, floorY(9) - 6, 52, 300 + i, 2, b); }
  // the words
  const fixed = b > 39.45, wait = Math.round(mix(252, 48, soft((b - 38.9) / .8)));
  say("Floor 9", 56, 150, 92, { w: 800, tight: -.03 }); say(fixed ? "is happy now." : "waits longest.", 56, 236, 78, { w: 800, tight: -.03 });
  block(56, 300, 400, 250, "#fff", 26); say("Longest wait", 88, 352, 30, { c: GREY }); say(`${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, "0")}`, 84, 484, 148, { w: 800, c: fixed ? "#159a5f" : "#e0402c", tight: -.04 }); say("minutes", 88, 526, 26, { c: GREY });
  block(56, 572, 192, 126, "#fff", 22); say("Lifts", 80, 614, 25, { c: GREY }); say(b > LANDED ? "4" : "3", 78, 678, 60, { w: 800 }); block(264, 572, 192, 126, "#fff", 22); say("Rides today", 288, 614, 25, { c: GREY }); say((1386 + Math.floor(Math.max(0, b) / 2)).toLocaleString("en"), 286, 678, 56, { w: 800 });
}

// ------------------------------------------------ 2: a launderette

const WASH = [["#ffd9e2", "#e8497c", "#ffffff"], ["#cfeee2", "#0f8f6c", "#ffffff"], ["#ffe6b0", "#e8761a", "#ffffff"], ["#23305c", "#7fb0ff", "#33427a"]], NEARLY = 53;
const theme = (b) => b < 46.4 ? 0 : b < 47 ? 1 : b < 47.6 ? 2 : 3;
function laundry(b) {
  const [wall, ink, card] = WASH[theme(b)], dark = theme(b) === 3; g.fillStyle = wall; g.fillRect(0, 0, BW, BH); for (let i = 0; i < 27; i++) block(i * 60, 800, 58, 60, i % 2 ? ink : card); g.globalAlpha = .12; for (let i = 0; i < 14; i++) block(i * 120, 0, 60, 800, ink); g.globalAlpha = 1;
  say("12 machines,", 60, 96, 66, { w: 800, c: dark ? "#fff" : INK, tight: -.03 }); say(b > 54.4 ? "9 spinning" : "10 spinning", 60 + wide("12 machines, ", 66, 800, -.03), 96, 66, { w: 800, c: ink, tight: -.03 });
  for (let i = 0; i < 12; i++) {
    const x = 60 + (i % 6) * 250, y = 150 + Math.floor(i / 6) * 330, idle = i === 3 || i === 10, left = [18, 4, 27, 0, 12, 33, 1, 22, 9, 15, 0, 6][i], shake = idle || (i === 6 && b > 54.4) ? 0 : Math.sin(b * 23 + i) * 1.6, cx = x + 115, cy = y + 178, lit = clamp((b - NEARLY - i * .09) / .3);
    within(() => {
      g.translate(shake, 0); shade(() => block(x, y, 230, 306, card, 22), .14, 18, 8); block(x + 18, y + 18, 90, 32, dark ? "#23305c" : "#eef1f3", 9); say(idle ? "free" : `${left} min`, x + 30, y + 42, 23, { w: 700, c: idle ? "#1fa971" : ink }); dot(x + 170, y + 34, 11, ink); dot(x + 200, y + 34, 11, dark ? "#8fa0d8" : "#c9d1d6"); say(String(i + 1), x + 126, y + 44, 28, { w: 800, c: dark ? "#fff" : INK });
      const done = i === 6 && b > 54.4, near = left < 10 && !idle; dot(cx, cy, 98, dark ? "#8fa0d8" : "#c3ccd2"); if (lit > 0 && !idle) { g.beginPath(); g.arc(cx, cy, 98, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - left / 36) * out(lit)); g.lineCap = "butt"; line(near ? YELLOW : ink, 15); }
      dot(cx, cy, 80, done ? "#7d8998" : "#e9f6fb"); within(() => { g.beginPath(); g.arc(cx, cy, 80, 0, TAU); g.clip(); if (!idle && !done) { g.fillStyle = "rgba(120,195,232,.7)"; g.beginPath(); g.moveTo(cx - 90, cy + 90); for (let k = 0; k <= 12; k++) g.lineTo(cx - 90 + k * 15, cy + 18 + 8 * Math.sin(k + b * 5 + i)); g.lineTo(cx + 90, cy + 90); g.fill(); for (let k = 0; k < 5; k++) { const a = b * (i % 2 ? 1 : -1) + k * TAU / 5, r = 38 + 16 * Math.sin(k * 5 + i); moved(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, () => block(-24, -16, 48, 32, SHIRTS[(k + i) % 8], 10), a * 1.7); } for (let k = 0; k < 9; k++) dot(cx - 66 + k * 16, cy + 12 + 6 * Math.sin(k * 2 + b * 6), 9, "rgba(255,255,255,.9)"); } });
      if (done) { const o = out((b - 54.4) / .5); within(() => { g.translate(cx - 80, cy); g.scale(mix(1, -.5, o), 1); g.beginPath(); g.arc(80, 0, 88, 0, TAU); line("#c3ccd2", 13); }); for (let k = 0; k < 7; k++) { const q = (b - 54.5 - k * .2) * .85; if (q < 0) continue; const px = cx + (k - 3.5) * 58 * Math.min(1.5, q), py = cy + 20 - 250 * q + 210 * q * q; if (py < y + 480) moved(px, py, 1.1, () => { path([[-9, -26], [9, -26], [9, 4], [28, 14], [24, 28], [2, 24], [-9, 12]], SHIRTS[k]); block(-9, -26, 18, 7, "#fff"); }, q * 3 + k); } }
      else if (!idle) { g.beginPath(); g.arc(cx, cy, 62, -2.6, -1.8); line("rgba(255,255,255,.8)", 7); }
      if (near && lit > .5) { const p = back((lit - .5) / .5); moved(cx, y + 292, p, () => { block(-64, -20, 128, 40, YELLOW, 20); say(done ? "socks!" : "nearly", 0, 9, 25, { w: 800, align: "center" }); }); }
    });
  }
}

// ------------------------------------------------ 3: customers are fish

const BITE = 66.6;
function fish(x, y, s, c, turn, b, i) { moved(x, y, s, () => { const w = Math.sin(b * 6 + i) * 6; path([[-20, 0], [-42, -16 + w], [-37, w * .5], [-42, 16 + w]], c); oval(0, 0, 26, 15, c); oval(-2, 4, 8, 4, "rgba(255,255,255,.35)", .5); dot(14, -3, 4.6, "#fff"); dot(15.4, -3, 2.3, INK); }, turn); }
function sea(b) {
  const c = g.createLinearGradient(0, 0, 0, BH); c.addColorStop(0, "#1fb4c6"); c.addColorStop(1, "#0a4c78"); g.fillStyle = c; g.fillRect(0, 0, BW, BH);
  for (let i = 0; i < 5; i++) { g.globalAlpha = .09; path([[200 + i * 300, 0], [320 + i * 300, 0], [160 + i * 300 + 40 * Math.sin(b * .4 + i), BH], [-60 + i * 300 + 40 * Math.sin(b * .4 + i), BH]], "#fff"); } g.globalAlpha = 1;
  g.beginPath(); g.moveTo(0, BH); for (let x = 0; x <= BW; x += 40) g.lineTo(x, 790 + 18 * Math.sin(x * .008)); g.lineTo(BW, BH); fill("#e8cf94");
  for (let i = 0; i < 16; i++) { const x = 40 + i * 101 + 30 * rand(i), h = 90 + 150 * rand(i + 5); g.beginPath(); g.moveTo(x, 812); g.bezierCurveTo(x - 30, 812 - h * .4, x + 30 + 14 * Math.sin(b + i), 812 - h * .6, x + 22 * Math.sin(b * .9 + i), 812 - h); g.lineCap = "round"; line(["#2aa574", "#1b8a63", "#e0577a"][i % 3], 13); }
  const eaten = b > 65, sx = mix(2050, -700, clamp((b - 65) / 3.7)), sy = 440 + 26 * Math.sin(b * 2);
  for (let i = 0; i < 74; i++) { const v = 26 + 40 * rand(i), dir = i % 3 ? 1 : -1, x0 = rand(i + 9) * 1900, x = ((dir * b * v + x0) % 1900 + 1900) % 1900 - 150, y0 = 170 + rand(i + 21) * 570, fear = Math.exp(-(((x - sx - 230) / 260) ** 2)) * (eaten ? 1 : 0), y = y0 + 9 * Math.sin(b * 2 + i) + (y0 < 440 ? -1 : 1) * fear * 150, gone = i % 9 === 4 && b > 65 && sx + 100 < x; if (!gone) fish(x, y, .62 + .75 * rand(i + 3), ["#ffb21e", "#ff7a4d", "#ffe27a", "#ff9ec2", "#c7f264", "#ffffff"][i % 6], dir > 0 ? 0 : Math.PI, b, i); }
  for (let i = 0; i < 26; i++) { const y = 860 - ((b * 60 * (.6 + rand(i)) + rand(i + 2) * 900) % 900); dot(80 + (i % 6) * 290 + 12 * Math.sin(b * 2 + i), y, 4 + 7 * rand(i + 4), "rgba(255,255,255,.35)"); }
  if (eaten && sx > -650) moved(sx, sy, 1.75, () => {   // the ones who left
    const open = .5 + .5 * Math.sin((b - 65) * TAU * .75 - 1.4), t = Math.sin(b * 7) * 16; path([[250, 0], [330, -78 + t], [306, t * .4], [330, 66 + t]], "#53667d"); path([[60, -58], [124, -132], [140, -50]], "#53667d"); path([[96, 46], [160, 116], [160, 36]], "#465870");
    g.beginPath(); g.moveTo(-16, -14 - 18 * open); g.bezierCurveTo(30, -84, 160, -80, 270, 0); g.bezierCurveTo(170, 66, 80, 74, 20, 34 + 24 * open); g.lineTo(62, 10); g.closePath(); fill("#5f748d"); g.beginPath(); g.moveTo(20, 34 + 24 * open); g.bezierCurveTo(80, 74, 170, 66, 270, 0); g.bezierCurveTo(180, 34, 110, 34, 62, 12); g.closePath(); fill("#e6eef4");
    for (let k = 0; k < 5; k++) { const p = k / 5, x = mix(-10, 56, p), y = mix(-12 - 18 * open, 8, p); path([[x, y - 2], [x + 12, y + 2], [x + 4, y + 13]], "#fff"); const x2 = mix(24, 58, p), y2 = mix(32 + 24 * open, 12, p); path([[x2, y2 + 1], [x2 + 9, y2 - 2], [x2 + 2, y2 - 12]], "#fff"); }
    dot(52, -34, 9, "#fff"); dot(49, -33, 4.6, INK); stroke([[38, -50], [64, -43]], INK, 5); for (let k = 0; k < 3; k++) stroke([[104 + k * 14, -16], [100 + k * 14, 14]], "#465870", 4);
  });
  const n = b < 66 ? 1204 : 1204 - Math.round(31 * clamp((b - 66) / 2.2)); say(n.toLocaleString("en"), 60, 128, 124, { w: 800, c: "#fff", tight: -.04 }); say("customers", 64, 180, 44, { c: "#d3f4f6" }); if (b > 66) { const l = 31 * clamp((b - 66) / 2.2); moved(500, 104, back((b - 66) / .5), () => { block(-90, -34, 236, 68, "#ef4a3c", 34); say(`${Math.round(l)} cancelled`, 28, 12, 34, { w: 800, c: "#fff", align: "center" }); }); }
}

// ------------------------------------------------ 4: a pie

const PIE = [["Apple", 44, "#f3b23c"], ["Cherry", 31, "#e23b4e"], ["Pumpkin", 17, "#ee7a22"], ["Lemon", 8, "#ffe45c"]], BAKE = 77, SLICE = 80.4;
function pie(b) {
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, BW, BH); const cloth = clamp((b - BAKE) / 1.4); if (cloth > 0) within(() => { g.beginPath(); g.arc(1010, 450, 1300 * out(cloth, 2), 0, TAU); g.clip(); for (let i = 0; i < 27; i++) for (let j = 0; j < 15; j++) if (i % 2 || j % 2) block(i * 62, j * 62, 62, 62, i % 2 && j % 2 ? "#e8685c" : "#f7bdb4"); });
  block(50, 60, 470, 740, "#fffaf0", 34); say("Pies sold", 90, 160, 78, { w: 800, tight: -.03 }); say("this week", 92, 210, 38, { c: GREY });
  PIE.forEach(([n, p, c], i) => { const y = 310 + i * 118; block(90, y - 34, 46, 46, c, 12); say(n, 156, y + 4, 44, { w: 700 }); say(`${p}%`, 480, y + 4, 44, { w: 800, align: "right" }); });
  const X = 1030, Y = 436, R = 330; let a = -Math.PI / 2; if (cloth > .2) { oval(X, Y + 20, R + 74, R + 70, "rgba(90,20,10,.25)"); dot(X, Y, R + 66, "#dfe6ea"); dot(X, Y, R + 48, "#f5f8fa"); }
  PIE.forEach(([n, p, c], i) => {
    const z = a + p / 100 * TAU, m = (a + z) / 2, real = clamp((b - BAKE - i * .5) / .35), gone = n === "Lemon" ? soft((b - SLICE) / 1.1) : 0, away = gone * 330 + (n !== "Lemon" && real > 0 && real < 1 ? 26 * Math.sin(real * Math.PI) : 0);
    within(() => {
      g.translate(X + Math.cos(m) * away - gone * 60, Y + Math.sin(m) * away * .4 - gone * 90); if (real > 0) { g.shadowColor = "rgba(80,30,10,.35)"; g.shadowBlur = 20 * gone; } const wedge = (r) => { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, a, z); g.closePath(); };
      if (real <= 0) { wedge(R); fill(c); line("#fffaf0", 8); return; }
      wedge(R + 22); fill("#c9853a"); g.shadowBlur = 0; within(() => {
        wedge(R + 26); g.clip(); for (let k = 0; k < 44; k++) { const t = k / 44 * TAU; oval(Math.cos(t) * (R + 4), Math.sin(t) * (R + 4), 24, 17, k % 2 ? "#e2a452" : "#d99743", t + .5); } wedge(R - 16); g.clip(); g.fillStyle = ["#e9a83c", "#b3182f", "#dd6a1c", "#fff3c4"][i]; g.fillRect(-R, -R, 2 * R, 2 * R);
        if (i === 0) { for (let k = 0; k < 60; k++) oval(-R + rand(k) * 2 * R, -R + rand(k + 60) * 2 * R, 38, 16, k % 2 ? "#f6cf73" : "#dd9330", rand(k + 7) * 3); for (const turn of [.5, .5 + Math.PI / 2]) within(() => { g.rotate(turn); for (let k = -5; k < 6; k++) { block(k * 74 - 20, -R, 40, 2 * R, "#b8752c"); block(k * 74 - 20, -R, 34, 2 * R, "#eab263"); } }); }
        if (i === 1) for (let k = 0; k < 190; k++) { const x = -R + rand(k + 200) * 2 * R, y = -R + rand(k + 400) * 2 * R; dot(x, y, 22, k % 3 ? "#d21f3c" : "#8f1026"); dot(x - 7, y - 7, 5, "rgba(255,255,255,.75)"); }
        if (i === 2) for (let k = 0; k < 3; k++) { const t = a + (k + .5) / 3 * (z - a), r = 150 + (k % 2) * 90; for (let j = 0; j < 7; j++) dot(Math.cos(t) * r + 20 * Math.cos(j * TAU / 7), Math.sin(t) * r + 20 * Math.sin(j * TAU / 7), 15, "#fff"); dot(Math.cos(t) * r, Math.sin(t) * r, 19, "#fffaf0"); dot(Math.cos(t) * r, Math.sin(t) * r, 6, "#b3531a"); }
        if (i === 3) for (let k = 0; k < 40; k++) { const t = mix(a, z, rand(k + 3)), r = 60 + rand(k + 90) * 250; dot(Math.cos(t) * r, Math.sin(t) * r, 25, "#e8b765"); dot(Math.cos(t) * r - 4, Math.sin(t) * r - 6, 21, "#fffdf2"); }
      }); if (real < 1) { wedge(R + 24); g.fillStyle = `rgba(255,255,255,${.8 * (1 - real)})`; g.fill(); }
    }); a = z;
  });
  if (cloth >= 1 && b < 84) for (let k = 0; k < 4; k++) { g.beginPath(); const y0 = Y - 60 - ((b * 90 + k * 90) % 260); g.moveTo(X - 170 + k * 110, y0); for (let j = 1; j < 8; j++) g.lineTo(X - 170 + k * 110 + 16 * Math.sin(j * .9 + b * 3 + k), y0 - j * 18); g.lineCap = "round"; line("rgba(255,255,255,.5)", 15); }
}
