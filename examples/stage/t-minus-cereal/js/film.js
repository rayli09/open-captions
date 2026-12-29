// A post goes out from five phones, and the picture treats it as a space launch: countdown, lift-off, a lost phone, splashdown in the cereal.
const CUTS = [0, 1.458, 3.125, 4.083, 4.875, 6.208, 8.417, 11.125, 13.708, 15.167, 99];
const FIRE = "#ff4a12", ICE = "#ffffff", INK = "#0b0d12";
const g = document.querySelector("#air").getContext("2d");
const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, mix = (a, b, k) => a + (b - a) * k;
const rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const along = (keys, t) => { if (t <= keys[0][0]) return keys[0].slice(1); for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = (t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); return keys[i].slice(1).map((v, j) => mix(keys[i - 1][j + 1], v, k)); } return keys.at(-1).slice(1); };

// Letters of any width and height: the word fills [x, y, w, h], where h is the height of the capitals.
const CAP = .72;
function giant(text, x, y, w, h, fill, line) {
  g.save(); g.font = "900 200px Un"; g.textBaseline = "alphabetic"; const m = g.measureText(text), l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight;
  g.translate(x, y + h); g.scale(w / (l + r), h / (200 * CAP)); g.fillStyle = fill; g.fillText(text, l, 0);
  if (line) { g.lineWidth = 3; g.strokeStyle = line; g.strokeText(text, l, 0); }
  g.restore();
}
function mono(text, x, y, size, fill = ICE, align = "left", weight = 600) { g.font = `${weight} ${size}px Mono`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = fill; g.fillText(text, x, y); g.textAlign = "left"; }

// What they say, as the voices of mission control: who, then the words as they come.
const LINES = [
  ["HER", 0, 1.42, 1130, [[0, "NOBODY"], [.54, "TALK"], [.82, "TO"], [1.05, "ME."]], "none"],
  ["CAPCOM", 3.16, 4.08, 1480, [[3.16, "What"], [3.3, "are"], [3.38, "you"], [3.46, "doing?"]]],
  ["HER", 6.54, 8.35, 1130, [[6.54, "That"], [6.9, "was"], [7.3, "LinkedIn."]]],
  ["CAPCOM", 8.54, 10.3, 1190, [[8.54, "You’re"], [8.88, "not"], [9, "doing"], [9.14, "the"], [9.26, "phones?"]]],
  ["HER", 12.5, 13.68, 1140, [[12.5, "That"], [12.76, "was"], [12.98, "LinkedIn."]]],
  ["CAPCOM", 13.78, 15.16, 1190, [[13.78, "So"], [13.9, "what"], [14.06, "are"], [14.16, "the"], [14.26, "phones"], [14.52, "for?"]]],
];
function spoken(t) {
  for (const [who, a, b, y, words, how] of LINES) {
    if (t < a - .001 || t >= b || how) continue;
    const now = words.filter(([s]) => t >= s - .02).map(([, w]) => w), all = words.map(([, w]) => w), size = 66;
    g.font = `800 ${size}px Un`; const rows = [[]]; let long = 0;
    for (const w of all) { const l = g.measureText(w + " ").width; if (long + l > 930) { rows.push([]); long = 0; } rows.at(-1).push(w); long += l; }
    let left = now.length, k = out((t - a) * 9), top = y;
    g.save(); g.globalAlpha = k; const tag = who === "HER" ? "LAUNCH DIRECTOR" : "CAPCOM", c = who === "HER" ? FIRE : ICE;
    g.font = "700 25px Mono"; const tw = g.measureText(tag).width; g.fillStyle = c; g.fillRect(56, top - 44, tw + 30, 42); mono(tag, 71, top - 14, 25, who === "HER" ? ICE : INK, "left", 700);
    for (const row of rows) {
      const say = row.slice(0, Math.max(0, left)); left -= row.length; if (!say.length) break;
      g.font = `800 ${size}px Un`; const s = say.join(" "), w = g.measureText(s).width; g.fillStyle = "#0b0d12e8"; g.fillRect(56, top, w + 44, 96); g.fillStyle = ICE; g.textBaseline = "alphabetic"; g.fillText(s, 78, top + 71); top += 96;
    }
    g.restore(); stage.says(all.join(" "));
  }
}
// A ring on a thing in the room, with a line to its name.
function mark(x, y, r, lx, ly, name, sub, k, colour = ICE) {
  if (k <= 0) return; const e = out(k); g.save(); g.lineWidth = 4; g.strokeStyle = colour; g.shadowColor = "#000a"; g.shadowBlur = 8;
  g.beginPath(); g.arc(x, y, r * (2 - e), 0, 7); g.stroke();
  const a = Math.atan2(ly - y, lx - x), x1 = x + Math.cos(a) * r, y1 = y + Math.sin(a) * r; g.beginPath(); g.moveTo(x1, y1); g.lineTo(mix(x1, lx, e), mix(y1, ly, e)); g.stroke();
  if (k > .5) { g.shadowBlur = 0; g.font = "700 30px Mono"; const w = Math.max(g.measureText(name).width, (g.font = "500 22px Mono", g.measureText(sub).width)) + 28, right = lx + w > 1050, bx = right ? lx - w : lx, by = ly - (ly < y ? 84 : 0); g.fillStyle = colour; g.fillRect(bx, by, w, 84); const c = colour === ICE ? INK : ICE; mono(name, bx + 14, by + 38, 30, c, "left", 700); mono(sub, bx + 14, by + 69, 22, c, "left", 500); }
  g.restore();
}
function dial(cx, cy, k, name, value, hot) {
  const r = 88, a0 = Math.PI * .78, a1 = Math.PI * 2.22; g.lineCap = "butt"; g.lineWidth = 9; g.strokeStyle = "#ffffff38"; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
  g.strokeStyle = hot ? FIRE : ICE; g.beginPath(); g.arc(cx, cy, r, a0, mix(a0, a1, clamp(k))); g.stroke();
  mono(name, cx, cy - 26, 20, "#ffffffcc", "center", 500); g.font = "700 46px Un"; g.textAlign = "center"; g.fillStyle = ICE; g.fillText(value, cx, cy + 24); g.textAlign = "left"; mono("%", cx, cy + 58, 20, "#ffffffcc", "center", 500);
}
const pad2 = (n) => String(n).padStart(2, "0");
function desk(t) {
  const shade = g.createLinearGradient(0, 1500, 0, 1920); shade.addColorStop(0, "#0b0d1200"); shade.addColorStop(.42, "#0b0d12b8"); shade.addColorStop(1, "#0b0d12f0"); g.fillStyle = shade; g.fillRect(0, 1500, 1080, 420);
  const second = t >= 8.417, zero = second ? 12.52 : 4.7, left = zero - t, s = left > 0 ? Math.ceil(left) : Math.floor(-left);
  g.font = "800 82px Un"; g.textAlign = "center"; g.fillStyle = ICE; g.fillText(`T${left > 0 ? "−" : "+"}00:${pad2(s)}`, 540, 1782); g.textAlign = "left";
  mono(second ? "LAUNCH 2 · ONE BUTTON" : "LAUNCH 1 · FIVE PHONES", 540, 1836, 25, second ? ICE : FIRE, "center", 700);
  // The way there: an arc with a stop for each thing that has to go well.
  const cx = 540, cy = 2690, r = 1060, stops = second ? ["TOAST", "CLICK", "LINKEDIN"] : ["HANDS", "CHIN", "TOE", "LINKEDIN"], a = (k) => -Math.PI / 2 + (k - .5) * .62;
  g.lineWidth = 4; g.strokeStyle = "#ffffff55"; g.beginPath(); g.arc(cx, cy, r, a(0), a(1)); g.stroke();
  const p = second ? clamp((t - 8.417) / 4.1) : clamp(t / 4.7); g.strokeStyle = second ? ICE : FIRE; g.beginPath(); g.arc(cx, cy, r, a(0), a(p)); g.stroke();
  stops.forEach((n, i) => { const k = (i + (second ? .6 : .5)) / (stops.length - (second ? .4 : .4)), x = cx + Math.cos(a(k)) * r, y = cy + Math.sin(a(k)) * r, ok = p >= k; g.fillStyle = ok ? ICE : INK; g.strokeStyle = ICE; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke(); mono(n, x, y - 24, 19, "#fffd", "center", 600); });
  const f = Math.floor(t * 8); if (second) { dial(148, 1772, .03, "STRESS", "3"); dial(932, 1772, clamp(1 - (t - 8.4) / 11), "TOAST", String(Math.round(100 * clamp(1 - (t - 8.4) / 11)))); }
  else { const st = Math.min(1, .84 + t * .026); dial(148, 1772, st - .02 * rnd(f), "STRESS", String(Math.round(100 * st)), true); dial(932, 1772, 1, "CEREAL", "100"); }
}
// The number, lying on the phone's screen under her finger.
function onPhone(n, e, s) {
  const TL = [524, 1424], TR = [838, 1446], BR = [738, 1884], BL = [226, 1846];
  g.save(); g.beginPath(); for (const [x, y] of [TL, TR, BR, BL]) g.lineTo(x, y); g.closePath(); g.clip();
  g.transform((TR[0] - TL[0]) / 100, (TR[1] - TL[1]) / 100, (BL[0] - TL[0]) / 150, (BL[1] - TL[1]) / 150, TL[0], TL[1]);
  g.fillStyle = FIRE; g.globalAlpha = .94; g.fillRect(-20, -5, 140, 165); g.globalAlpha = 1; g.translate(60, 88); g.scale(e, e); giant(n, -30, -42, 60, 84, ICE); g.restore();
  // Her finger stays on top of it.
  const f = stage.image("plate"); g.save(); g.beginPath(); g.moveTo(400, 1330); g.lineTo(480, 1330); g.lineTo(518, 1425); g.quadraticCurveTo(536, 1475, 520, 1494); g.quadraticCurveTo(500, 1506, 480, 1480); g.lineTo(440, 1440); g.closePath(); g.clip(); g.drawImage(f, 0, 0, 1080, 1920); g.restore();
}
// Fire and smoke under a letter that leaves.
function burn(x, y, w, k, t, seed) {
  g.save(); g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 3; i++) { const l = (130 + 220 * k) * (1 + .1 * Math.sin(t * 17 + seed + i * 9)) * (1 - i * .25), ww = w * (.62 - i * .17), f = g.createLinearGradient(0, y, 0, y + l); f.addColorStop(0, ["#ff5a10", "#ffb030", "#ffffff"][i] + "ee"); f.addColorStop(1, "#ff300000"); g.fillStyle = f; g.beginPath(); g.moveTo(x - ww / 2, y - 6); g.quadraticCurveTo(x - ww * .62, y + l * .4, x, y + l); g.quadraticCurveTo(x + ww * .62, y + l * .4, x + ww / 2, y - 6); g.fill(); }
  g.restore();
}
function smoke(t0, t, x, y, w, seed, far = 1) {
  const age = t - t0; if (age < 0) return;
  for (let i = 0; i < 26; i++) { const b = i * .035, a = age - b; if (a < 0 || a > 2.4) continue; const s = rnd(seed + i) < .5 ? -1 : 1, d = out(a / 1.6) * (120 + 330 * rnd(seed + i * 3)) * far, r = (34 + 120 * out(a / 1.3)) * (.6 + .6 * rnd(seed + i * 7)), px = x + (rnd(seed + i * 5) - .5) * w + s * d, py = y + (rnd(seed + i * 11) - .5) * 260 * out(a) - 90 * a * rnd(i) - r * .3; const c = g.createRadialGradient(px - r * .2, py - r * .3, 0, px, py, r); const o = .42 * (1 - a / 2.4); c.addColorStop(0, `rgba(255,250,244,${o})`); c.addColorStop(.6, `rgba(226,214,204,${o * .7})`); c.addColorStop(1, "rgba(200,190,184,0)"); g.fillStyle = c; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); }
}
const LAUNCH = [..."LAUNCHING"], liftY = (i, t) => { const s = t - 4.7 - [4, 2, 6, 0, 7, 3, 8, 1, 5][i] * .05; return s < 0 ? 0 : 520 * s + 520 * s * s; };
const DROP = [[4.083, 560, 1190], [4.5, 554, 1196], [4.75, 588, 1192], [4.874, 590, 1190], [4.875, 481, 1118], [5, 486, 1142], [5.125, 496, 1157], [5.25, 500, 1176], [5.375, 520, 1240], [5.5, 535, 1312], [5.625, 541, 1400], [5.75, 564, 1628], [5.875, 573, 1750], [6, 600, 1850], [6.125, 640, 1890]];
const NODES = [["X", 128, 470, 11.35], ["THREADS", 300, 270, 11.55], ["BLUESKY", 690, 160, 11.75], ["FACEBOOK", 930, 330, 11.95], ["LINKEDIN", 850, 560, 12.36]];
const UI = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 37, 38, 39, 39, 40, 40, 40, 41, 41, 42, 42, 43, 43, 43, 44, 44, 45, 45, 45, 46, 46, 46], ui = [];
let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([document.fonts.load("900 40px Un"), document.fonts.load("800 40px Un"), document.fonts.load("700 40px Mono"), document.fonts.load("500 40px Mono")]); for (let n = 0; n < 47; n++) { const i = new Image(); i.src = `assets/ui/${n}.jpg`; await i.decode(); ui.push(i); } ready = true; }
  const k = CUTS.findLastIndex((c) => t >= c - .001), into = t - CUTS[k], plate = stage.image("plate"), them = stage.image("subject");
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920);
  // Lift-off shakes the kitchen, and so does the splash.
  const quake = k === 3 || k === 4 ? clamp((t - 4.25) * 6) * clamp((6.2 - t) * 3) * 7 : k === 5 ? 16 * Math.exp(-into * 6) : 0, f = Math.round(t * 24);
  g.translate(Math.sin(t * 23) * quake * .5, Math.sin(t * 19 + 1) * quake * .5); if (quake) { g.translate(540, 960); g.scale(1.016, 1.016); g.translate(-540, -960); }
  g.drawImage(plate, 0, 0, 1080, 1920);
  // The room goes darker behind them when something big stands in it.
  const dim = (a) => { g.fillStyle = `rgba(11,13,18,${a})`; g.fillRect(-20, -20, 1120, 1960); };
  const people = () => g.drawImage(them, 0, 0, 1080, 1920);

  if (k === 0) {
    dim(.45); giant("NOBODY", 40, 90, 1000, 270, FIRE); if (t >= .52) giant("TALK", 40, 400, 1000, 330, ICE); people();
    if (t >= .8) { const e = out((t - .8) * 9); giant("TO ME.", 40, mix(1700, 1330, e), 1000, 250, FIRE); }
    stage.says("NOBODY TALK TO ME.");
  }
  if (k === 1) {
    const two = t >= 2.54, s = two ? t - 2.54 : t - 1.52, e = out(s * 8), z = 1 + .25 * (1 - e) + .02 * s;
    dim(.45); if (s >= 0) { g.save(); g.translate(540, 0); g.scale(z, z); g.translate(-540, 0); giant(two ? "TWO" : "THREE", 40, 84, 1000, 400, two ? ICE : FIRE); g.restore(); } people();
    if (s >= 0) onPhone(two ? "2" : "3", e, s);
    if (s >= 0) stage.says(two ? "two" : "three");
  }
  if (k === 2) {
    people();
    [["01", "HAND", 170, 1079, 60, 900], ["02", "OTHER HAND", 471, 1181, 200, 1340], ["03", "CHIN", 470, 1035, 420, 640], ["04", "ELBOW", 730, 1157, 700, 780], ["05", "BIG TOE", 972, 1395, 870, 1250]].forEach(([n, s, x, y, lx, ly], i) => mark(x, y, 52, lx, ly, "PHONE " + n, s, (into - .04 - i * .09) * 7, i === 3 ? FIRE : ICE));
  }
  if (k === 3 || k === 4) {
    const w = 1000 / 9, H = 420, ground = 540; dim(.35);
    LAUNCH.forEach((c, i) => { const up = liftY(i, t), x = 40 + i * w; if (t < 4.2) return; const y = ground - H - up; if (y > -H - 400) { if (t > 4.28) burn(x + w / 2, y + H, w, clamp(up / 600), t, i * 31); giant(c, x + 5 + (c === "I" ? 24 : 0), y, w - 10 - (c === "I" ? 48 : 0), H, i % 2 ? ICE : FIRE); } });
    if (t < 5.6) stage.says("LAUNCHING.");
    for (let i = 0; i < 9; i++) smoke(4.32 + rnd(i) * .1, t, 40 + i * w + w / 2, 640 + 60 * rnd(i * 5), 90, i * 17, .8);
    people();
    // The one phone that goes the other way.
    if (t > 4.45) {
      const [x, y] = along(DROP, t); g.setLineDash([16, 13]); g.lineWidth = 6; g.strokeStyle = ICE; g.shadowColor = "#000c"; g.shadowBlur = 8; g.beginPath(); let first = true;
      for (const [s, a, b] of DROP) if (s >= CUTS[k] && s <= t) { first ? g.moveTo(a, b) : g.lineTo(a, b); first = false; } g.lineTo(x, y); g.stroke(); g.setLineDash([]); g.shadowBlur = 0;
      if (y < 1800) mark(x, y, 92, x + 130, y - 150, "LINKEDIN", `ALT ${(Math.max(0, 1.55 - (y - 1100) / 700 * 1.4) * .5).toFixed(2)} m ${t > 5.2 ? "↓↓" : "↓"}`, (t - 4.45) * 7, FIRE);
    }
  }
  if (k === 5) {
    for (let i = 0; i < 2; i++) { const a = into - i * .3; if (a < 0 || a > 1.1) continue; g.strokeStyle = `rgba(255,255,255,${.95 * (1 - a / 1.1)})`; g.lineWidth = 6 * (1 - a / 1.1) + 2; g.beginPath(); g.ellipse(560, 1440, 120 + 620 * out(a / 1.1), 50 + 250 * out(a / 1.1), 0, 0, 7); g.stroke(); }
    // Milk: drops that fly up and fall back.
    for (let i = 0; i < 22; i++) { const a = into - rnd(i) * .06, vx = (rnd(i * 3) - .4) * 1500, vy = -500 - 1100 * rnd(i * 5), x = 600 + 220 * rnd(i * 13) + vx * a, y = 1410 + vy * a + 1900 * a * a, r = 4 + 11 * rnd(i * 7) ** 2; if (a < 0 || y > 1500 || a > 1.4) continue; g.fillStyle = "#fffdf6"; g.beginPath(); g.ellipse(x, y, r * .8, r * (1 + .3 * rnd(i)), Math.atan2(vy + 3800 * a, vx) + 1.57, 0, 7); g.fill(); g.fillStyle = "#d9d2c477"; g.beginPath(); g.arc(x + r * .25, y + r * .3, r * .45, 0, 7); g.fill(); }
    const e = out((into - .02) * 7), q = 1 + .1 * Math.exp(-into * 6); giant("SPLASHDOWN", 40, 1920 - 240 * e * q, 1000, 190 * q, ICE); if (into < .5) stage.says("SPLASHDOWN");
    mark(735, 1420, 120, 900, 1335, "LINKEDIN", "IN THE CEREAL", (t - 7.3) * 6, FIRE);
  }
  if (k === 6) { if (t >= 10.44) { const e = out((t - 10.44) * 9); dim(.45 * e); giant("NO.", 40, 70, 1000, 620 * (1.12 - .12 * e), ICE); stage.says("No."); } people(); }
  if (k === 7) {
    // One click, five ways up.
    dim(.45);
    for (const [n, x, y, at] of NODES) { const s = clamp((t - at + .3) / .42), last = n === "LINKEDIN", c = last ? FIRE : ICE; if (t < at - .3) continue; g.lineWidth = last ? 10 : 7; g.strokeStyle = c; g.shadowColor = "#0008"; g.shadowBlur = 10; g.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * out(s), a = 1 - q, bx = a * a * 400 + 2 * a * q * mix(400, x, .15) + q * q * x, by = a * a * 1480 + 2 * a * q * (y - 260) + q * q * y; i ? g.lineTo(bx, by) : g.moveTo(bx, by); } g.stroke(); g.shadowBlur = 0; }
    people();
    for (const [n, x, y, at] of NODES) { const e = out((t - at) * 8); if (t < at) continue; const last = n === "LINKEDIN"; g.lineWidth = 5; g.strokeStyle = `rgba(255,255,255,${1 - clamp((t - at) / .6)})`; g.beginPath(); g.arc(x, y, 30 + 160 * out((t - at) / .6), 0, 7); g.stroke(); g.font = `800 ${last ? 44 : 30}px Un`; const w = (g.measureText(n).width + 40) * e, h = last ? 78 : 58, bx = Math.min(1050 - w, Math.max(30, x - w / 2)); g.fillStyle = last ? FIRE : ICE; g.fillRect(bx, y - h / 2, w, h); if (e > .7) { g.fillStyle = last ? ICE : INK; g.textBaseline = "alphabetic"; g.fillText(n, bx + 20, y + (last ? 16 : 11)); } mono("IN ORBIT", bx + 4, y + h / 2 + 32, 22, ICE, "left", 700); }
    const e = out((into - .03) * 7), q = ui[UI[Math.min(59, Math.max(0, Math.round((into - .05) * 24)))]], w = 800, h = 340, y = 1230 + 60 * (1 - e); g.globalAlpha = e; g.save(); g.shadowColor = "#0009"; g.shadowBlur = 40; g.shadowOffsetY = 12; g.fillStyle = "#fff"; g.beginPath(); g.roundRect(140, y, w, h, 20); g.fill(); g.shadowColor = "transparent"; g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(q, 140, y, w, w * 408 / 960); g.restore(); g.globalAlpha = 1;
  }
  if (k === 8) { people(); mark(715, 1590, 105, 800, 1400, "PHONE 03", "PURPOSE: ?", (into - .3) * 6, FIRE); }
  if (k === 9) {
    const end = t >= 16.75; if (t >= 15.38) { const e = out((t - 15.38) * 9); dim(.4 * e); giant(end ? "PubNio" : "COASTERS", 290, 90, 750, (end ? 250 : 400) * (1.15 - .15 * e), end ? ICE : FIRE); stage.says(end ? "PubNio" : "Coasters."); }
    if (end) { g.fillStyle = FIRE; g.fillRect(290, 370, 750 * out((t - 16.75) * 5), 66); if (t > 16.9) { g.font = "800 35px Un"; g.fillStyle = ICE; g.fillText("One post, five networks.", 310, 416); } }
    people(); mark(739, 1745, 118, 560, 1530, "COASTER 1 OF 5", "ALL SYSTEMS NOMINAL", (t - 15.75) * 6, FIRE);
  }
  if ([6, 7].includes(k) || k === 2 || k === 3) desk(t);
  spoken(t);
  const real = k === 7; g.setTransform(1, 0, 0, 1, 0, 0); g.font = "500 21px Mono"; const lab = real ? "AI-generated people · Real PubNio screen, test accounts, sped up" : "AI-generated people", w = g.measureText(lab).width; g.fillStyle = "#000a"; g.fillRect(24, 22, w + 24, 40); mono(lab, 36, 50, 21, ICE, "left", 500);
});
