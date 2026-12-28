// ---------------------------------------------------------------- the film

// 150 beats a minute. The band stops dead on b(30), when the box lands, and comes back on b(38).
const BEAT = .4, b = (k) => k * BEAT, END = 31.2;
const film = document.getElementById("film"), g = film.getContext("2d"), TAU = Math.PI * 2, INK = "#17130f", PAPER = "#f6f0e4", ORANGE = "#ff5a2c", AMBER = "#ffb03a";

/** The order on its way: from which beat, through which system, how it looks there, what is left of the words, their colour. */
const RUN = [
  [8, "The shop", "shop", "1 ostrich", "#fff"],
  [12, "The spreadsheet", "sheet", "1 ostrich", "#0b3f24"],
  [14, "The other spreadsheet", "other", "1 ostrch", "#3b1366"],
  [16, "A PDF of the spreadsheet", "pdf", "1 ostr ch", "#7a0c14"],
  [18, "The fax", "fax", "1 os#r#ch", "#26262b"],
  [20, "The system from 1994", "old", "1 OSTR_BRD", AMBER],
  [22, "Gary", "gary", "1 big bird", "#1c1208"],
  [24, "Stock levels", "stock", "1 bird", "#fff"],
  [26, "The label printer", "label", "1 BIRD, WATER", "#0a0a0a"],
  [28, "The hand scanner", "scan", "1 duck", "#e6f56a"],
];
/** The second time, one entry for half a beat: from bright to dark and back once, so that nothing flashes. */
const AGAIN = ["sheet", "sheet", "pdf", "pdf", "paper", "paper", "shop", "shop", "chrome", "gary", "plan", "scan", "stock", "xray", "chrome", "shop"];
const PUSH = [b(-.9), b(6)], ENTER = b(7), DROP1 = b(31), OPEN1 = b(32.5), CHAIN = b(38), SIDE = b(45), BACK = b(54), DROP2 = b(63), OPEN2 = b(64.5), TURN = b(67.6), CARD = b(70);
const SCREEN = { x: 327, y: 380, w: 257.5, h: 195 }; // the glass of the old set, in the picture of the room
const BOXAT = 1018, FALLS = 10;

const clamp = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), lerp = (a, z, u) => a + (z - a) * u, inout = (u) => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2; }, out = (u) => 1 - (1 - clamp(u)) ** 3, back = (u) => { u = clamp(u); const c = 1.9; return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const [tube, tv] = canvas(1920, 1440), PIC = {};
const wide = (k, px, w = 900, s = 112) => { k.font = `${w} ${px}px Archivo`; k.fontStretch = s > 110 ? "expanded" : s < 90 ? "condensed" : "normal"; };
const step = (t) => Math.floor(t / BEAT * 8 + .001); // a foot comes down on every beat

/** one look over the whole frame, with the name of the system and what it made of the order */
function system(k, look, t, y0, words, since) {
  const push = 1 + .05 * (since || 0); drawLook(LOOK[look], step(t), t, 1090, 720 + 44, 1.47 * push); k.drawImage(looks, 0, 180 - y0, 1920, 1440 - 2 * (180 - y0), 0, 0, 1920, 1440 - 2 * (180 - y0));
  if (words) label(k, words, y0, since);
}
function label(k, [, name, look, says, c], y0, since) {
  const pop = back(since / .16), x = 96, y = y0 + 150; k.save(); k.translate(x, y); k.scale(.9 + .1 * pop, .9 + .1 * pop); k.fillStyle = c; k.textBaseline = "alphabetic"; k.textAlign = "left";
  if (look === "old") { k.font = "76px Terminal"; k.fillText(name.toUpperCase(), 0, 0); k.font = "190px Terminal"; k.fillText(says, -6, 142); if (Math.floor(since / .2) % 2 === 0) k.fillRect(k.measureText(says).width + 4, 118, 66, 20); }
  else if (look === "gary") { k.save(); k.rotate(-.035); k.fillStyle = "rgba(20,8,0,.35)"; k.fillRect(-28, -78, 760, 262); k.fillStyle = "#ffe95a"; k.fillRect(-40, -92, 760, 262); k.fillStyle = c; k.font = "64px Marker"; k.fillText(name, 0, -12); k.font = "136px Marker"; k.fillText(says, 0, 122); k.restore(); }
  else {
    const f = look === "fax" ? ["Terminal", 74, 176, 400] : look === "label" ? ["Stencil", 54, 128, 400] : look === "scan" ? ["Terminal", 76, 190, 400] : null;
    if (look === "label") { k.fillStyle = "#fff"; k.fillRect(-40, -78, 1010, 236); k.fillStyle = c; }
    if (f) k.font = `${f[1]}px ${f[0]}`; else wide(k, 50, 700); k.fillText(name, 0, 0); if (f) k.font = `${f[2]}px ${f[0]}`; else wide(k, 132, 900); k.fillText(says, -6, f ? 138 : 128);
  }
  k.restore();
}

// What the old set shows. It is drawn four by three; the film's frame is its middle part.
function onTube(t) {
  const k = tv; k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1;
  const glass = () => { k.fillStyle = "#0a0703"; k.fillRect(0, 0, 1920, 1440); const r = k.createRadialGradient(960, 720, 100, 960, 720, 1200); r.addColorStop(0, "rgba(255,150,30,.16)"); r.addColorStop(1, "rgba(255,150,30,.02)"); k.fillStyle = r; k.fillRect(0, 0, 1920, 1440); k.fillStyle = AMBER; k.textBaseline = "alphabetic"; };
  if (t < BACK) {
    glass(); if (t < CHAIN && t < RUN[0][0] * BEAT) {
      k.textAlign = "left"; k.font = "130px Terminal"; k.fillText("NEW ORDER", 150, 400); k.fillRect(150, 440, 1620, 7); const s = "1 ostrich, please.", n = Math.floor(clamp((t - b(1.4)) / (b(6) - b(1.4))) * s.length + .001); k.font = "214px Terminal"; k.shadowColor = "#ff8a10"; k.shadowBlur = 34; k.fillText(s.slice(0, n), 140, 760);
      if (Math.floor(t / .2) % 2 === 0 || n < s.length && t > b(1.4)) k.fillRect(140 + k.measureText(s.slice(0, n)).width + 12, 636, 80, 128); k.shadowBlur = 0;
      const on = t > ENTER; k.font = "120px Terminal"; if (on) { k.fillRect(150, 920, 560, 150); k.fillStyle = "#0a0703"; } else { k.strokeStyle = AMBER; k.lineWidth = 6; k.strokeRect(153, 923, 554, 144); } k.fillText("ENTER \u21b5", 226, 1032);
    } else { k.textAlign = "center"; k.font = "230px Terminal"; k.fillText("DELIVERED", 960, 640); k.font = "330px Terminal"; k.fillText(t > OPEN1 + .5 ? "1 DUCK" : "1 ...", 960, 940); }
  } else if (t < DROP2 - .4) { const i = Math.min(AGAIN.length - 1, Math.floor((t - BACK) / b(.5))); system(k, AGAIN[i], BACK + Math.min(t - BACK, b(4)) / 2 + Math.max(0, t - BACK - b(4)), 180, null, 0); if (i > 0 || 1) { const dark = ["old", "xray", "stock", "plan", "scan"].includes(AGAIN[i]); k.fillStyle = dark || AGAIN[i] === "shop" || AGAIN[i] === "chrome" ? "#fff" : INK; k.textAlign = "left"; if (AGAIN[i] === "gary" || AGAIN[i] === "label") { k.fillStyle = "#fff"; k.fillRect(50, 230, 960, 200); k.fillStyle = INK; } wide(k, 150); k.fillText("1 ostrich", 92, 382); } }
  else { glass(); k.textAlign = "center"; k.font = "230px Terminal"; k.fillText("DELIVERED", 960, 640); k.font = "330px Terminal"; k.fillText(t > OPEN2 + .5 ? "1 OSTRICH" : "1 ...", 960, 940); }
  k.fillStyle = "rgba(0,0,0,.10)"; for (let y = 0; y < 1440; y += 8) k.fillRect(0, y, 1920, 3);
}

/** the warehouse: how near (0 the whole room, 1 the glass fills the frame), and which box stands there */
const FAR = { S: 1920 / SCREEN.w * 1.06 }; FAR.x = (960 - (SCREEN.x + SCREEN.w / 2) * FAR.S) / (1 - FAR.S); FAR.y = (540 - (SCREEN.y + SCREEN.h / 2) * FAR.S) / (1 - FAR.S);
function room(t, near, inside, drop, open, zoom = 0) {
  let S = Math.exp(Math.log(FAR.S) * near), fx = FAR.x, fy = FAR.y; g.save(); g.fillStyle = "#0c0f0e"; g.fillRect(0, 0, 1920, 1080);
  if (zoom) { const [zx, zy, zs] = zoom; S = zs; fx = zx; fy = zy; }
  const jolt = drop !== undefined && t > drop ? Math.exp(-(t - drop) * 13) * Math.sin((t - drop) * 75) * 15 : 0; g.translate(fx * (1 - S), fy * (1 - S) + jolt); g.scale(S, S);
  g.imageSmoothingQuality = "high"; g.drawImage(PIC.room, 0, 0, 1920, 1080);
  if (S > 1.02) g.drawImage(PIC.tv, 192, 291.6, 537.6, 442.8);
  if (inside && t > drop - .2) {
    const im = PIC[inside]; if (t < drop) { const u = 1 - (drop - t) / .2; for (let i = 0; i < 7; i++) { const v = Math.max(0, u - i * .012), dy = -1120 * (1 - v * v); g.save(); g.globalAlpha = 1 / (i + 1); g.translate(0, dy); boxOnly(im[0]); g.restore(); } }
    else { const fall = t < open ? 0 : clamp((t - open) / .32), i = Math.round(fall * (FALLS - 1)); g.drawImage(im[i], BOXAT, 0); if (inside === "duck" && S > 1.02) g.drawImage(PIC.duckclose, 685.06, 504.4, 960, 541.1); if (inside === "ostrich" && t > b(66.2)) g.drawImage(PIC.looks[t < TURN ? 0 : t < TURN + .067 ? 1 : 2], 1152, 140.4, 576, 464.4); }
  }
  // the glass
  const { x, y, w, h } = SCREEN; g.save(); g.beginPath(); const c = 9; g.moveTo(x + c, y + 2); g.quadraticCurveTo(x + w / 2, y - 3, x + w - c, y + 2); g.quadraticCurveTo(x + w, y + 2, x + w - 1, y + c); g.quadraticCurveTo(x + w + 3, y + h / 2, x + w - 1, y + h - c); g.quadraticCurveTo(x + w, y + h - 2, x + w - c, y + h - 2); g.quadraticCurveTo(x + w / 2, y + h + 3, x + c, y + h - 2); g.quadraticCurveTo(x, y + h - 2, x + 1, y + h - c); g.quadraticCurveTo(x - 3, y + h / 2, x + 1, y + c); g.quadraticCurveTo(x, y + 2, x + c, y + 2); g.clip();
  g.drawImage(tube, x - 3, y - 3, w + 6, h + 6); g.globalCompositeOperation = "screen"; g.globalAlpha = .55 * (1 - near); g.drawImage(PIC.tv, 192, 291.6, 537.6, 442.8); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; const v = g.createRadialGradient(x + w / 2, y + h / 2, w * .3, x + w / 2, y + h / 2, w * .68); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(0,0,0,${.55 * (1 - near * .8)})`); g.fillStyle = v; g.fillRect(x - 5, y - 5, w + 10, h + 10); g.restore();
  if (inside && t > drop && t < drop + .9) { const u = (t - drop) / .9; for (let i = 0; i < 26; i++) { const r = rnd(i), side = i % 2 ? 1 : -1, px = 1410 + side * (270 + (60 + r * 230) * out(u * 1.6)), py = 1022 - (10 + rnd(i + 40) * 70) * out(u) , q = 18 + 46 * rnd(i + 80) * (.4 + u); const d = g.createRadialGradient(px, py, 0, px, py, q); d.addColorStop(0, `rgba(205,190,165,${.24 * (1 - u)})`); d.addColorStop(1, "rgba(205,190,165,0)"); g.fillStyle = d; g.fillRect(px - q, py - q, q * 2, q * 2); } }
  g.restore();
}
const rnd = (i) => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
function boxOnly(im) { g.save(); g.beginPath(); [[1124, 190], [1148, 176], [1696, 176], [1696, 1030], [1148, 1030], [1124, 1000]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip(); g.drawImage(im, BOXAT, 0); g.restore(); }

// The ten systems side by side, first tangled up, then in one line.
const TW = 384, TH = 288;
let drawn; function tiles(t) { if (drawn === step(t)) return; drawn = step(t); t = drawn * BEAT / 8; RUN.forEach(([, , look], i) => { drawLook(LOOK[look], step(t) + i, t, 960 + 40, 720 + 10, 1.62, 2); PIC.tile[i][1].drawImage(looks, 0, 720, 960, 720, 0, 0, TW * 1.5, TH * 1.5); }); }
const spot = (i) => { const c = i % 5, r = i < 5 ? 0 : 1; return [-1500 + c * 750 + (rnd(i + 5) - .5) * 60, -560 + r * 1010 + (rnd(i + 9) - .5) * 70, (rnd(i + 2) - .5) * .09]; };
const ORDER = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
/** one instant of it, on canvas g */
function chainAt(t, g) {
  g.fillStyle = PAPER; g.fillRect(0, 0, 1920, 1080);
  const into = inout((t - CHAIN) / b(3)), side = inout((t - SIDE) / b(1.8)), run = clamp((t - SIDE - b(1.2)) / b(5.4)), S = lerp(lerp(3.4, .5, into), .58, side), [gx, gy] = spot(9), along = lerp(-500, 500, run * run * (3 - 2 * run)), cx = lerp(lerp(gx, 0, into), along, side), cy = lerp(lerp(gy, 0, into), -110, side);
  const P = ORDER.map((i) => { const [x, y, a] = spot(i); return [lerp(x, -1935 + i * 430, side), lerp(y, 90, side), a * (1 - side), lerp(1.72, 1.0, side)]; });
  g.save(); g.translate(960, 540); g.scale(S, S); g.translate(-cx, -cy); g.lineCap = "round"; g.lineJoin = "round";
  if (side < 1) { g.globalAlpha = 1 - clamp(side * 3); g.strokeStyle = "#c9bba2"; g.lineWidth = 11; for (let i = 0; i < 9; i++) { const [x, y] = P[i], [x2, y2] = P[i + 1], m = 380 * (rnd(i + 30) - .5); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 420, y + m + 300, x2 - 460, y2 - m - 260, x2, y2); g.stroke(); } g.globalAlpha = 1; }
  if (run > 0) { g.strokeStyle = ORANGE; g.lineWidth = 34; g.beginPath(); g.moveTo(-2900, 90); g.lineTo(-2180 + 4600 * run, 90); g.stroke(); }
  P.forEach(([x, y, a, s], i) => {
    const [, name, look, says] = RUN[i], ok = run > (i + .6) / 10.7, hop = ok ? Math.max(0, 1 - (run * 10.7 - i - .6) / 1.6) : 0; g.save(); g.translate(x, y - hop * 16); g.rotate(a); g.scale(s, s);
    g.drawImage(PIC.frame, -TW / 2 - 60, -TH / 2 - 60); g.drawImage(PIC.tile[i][0], -TW / 2, -TH / 2, TW, TH); if (ok) { g.strokeStyle = ORANGE; g.lineWidth = 10; g.strokeRect(-TW / 2 - 5, -TH / 2 - 5, TW + 10, TH + 10); }
    g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = "#7d6e58"; wide(g, 27, 600, 100); g.fillText(name, 0, TH / 2 + 50);
    g.fillStyle = ok ? ORANGE : INK; wide(g, 50, 800, 80); g.fillText(ok ? "1 ostrich" : says, 0, TH / 2 + 102); g.restore();
  });
  g.restore();
}
/** While the camera races past ten bright and dark pictures they would flash; a long exposure turns them into streaks. */
function chain(t) {
  tiles(t < CHAIN + b(2.6) ? CHAIN : t > SIDE && t < SIDE + b(1.9) ? SIDE : t); // nobody sees legs in a streak, they would only flicker
  const races = t < CHAIN + b(3.1) || t > SIDE - .05 && t < SIDE + b(6.8), N = races ? 12 : 1, open = t < CHAIN + b(3.1) ? lerp(.12, .04, clamp((t - CHAIN - b(2.2)) / b(.7))) : lerp(.12, .034, clamp((t - SIDE - b(1.2)) / b(.6)));
  if (N === 1) chainAt(t, g); else for (let i = 0; i < N; i++) { chainAt(Math.max(CHAIN, t + ((i + .5) / N - .5) * open), PIC.layer[1]); g.globalAlpha = 1 / (i + 1); g.drawImage(PIC.layer[0], 0, 0); } g.globalAlpha = 1;
  g.textAlign = "center"; g.textBaseline = "alphabetic";
  const say = (s, at, till, y, px, w = 900) => { if (t < at || t > till) return; g.save(); g.globalAlpha = clamp((t - at) / .1) * clamp((till - t) / .12); g.fillStyle = INK; wide(g, px, w); g.translate(960, y + 26 * (1 - out((t - at) / .3))); g.fillText(s, 0, 0); g.restore(); };
  say("Ten systems. Each one changed it a little.", b(40.4), SIDE + .1, 562, 60, 800);
  say("Directly keeps every system", b(46.6), 99, 296, 92); say("on the same ostrich.", b(48), 99, 406, 92);
}

function card(t) {
  const u = t - CARD; g.fillStyle = ORANGE; g.fillRect(0, 0, 1920, 1080); g.textAlign = "center"; g.textBaseline = "alphabetic";
  const s = back(u / .3); g.save(); g.translate(960, 560); g.scale(.8 + .2 * s, .8 + .2 * s); g.fillStyle = PAPER; wide(g, 330); g.fillText("Directly", 0, 0); g.restore();
  if (u > b(5)) { g.globalAlpha = clamp((u - b(5)) / .12); g.fillStyle = INK; wide(g, 66, 800); g.fillText("What you order is what arrives.", 960, 700); g.globalAlpha = 1; }
  const x = -420 + u * 1250, k = ((step(t) % 16) + 16) % 16, sh = (x, w) => { g.save(); g.translate(x, 1002); g.scale(w, 14); g.fillStyle = "rgba(90,15,0,.30)"; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  if (x < 2500) { sh(x, 230); g.drawImage(PIC.real, k % 4 * 720 + 1, (k >> 2) * 648 + 1, 718, 646, x - 472, 1012 - 850, 944, 850); }
  const d = -1130 + u * 1250; if (d < 2300) { const h = Math.abs(Math.sin(u / BEAT * Math.PI * 1)); sh(d, 70 - 20 * h); g.save(); g.translate(d, 1004 - 60 * h); g.rotate(.16 * Math.sin(u / BEAT * TAU * .5)); g.drawImage(PIC.duckling, -95, -170, 190, 190); g.restore(); }
}

const picture = (src) => new Promise((yes, no) => { const i = new Image(); i.onload = () => i.decode().then(() => yes(i)); i.onerror = () => no(new Error(src)); i.src = src; });
let once;
async function ready() {
  await Promise.all(["900 50px Archivo", "50px Terminal", "50px Stencil", "50px Marker"].map((f) => document.fonts.load(f)));
  for (const n of ["room", "tv", "real", "duckling"]) PIC[n] = await picture(`assets/${n}.webp`);
  for (const n of ["duck", "ostrich"]) PIC[n] = await Promise.all([...Array(FALLS)].map((_, i) => picture(`assets/box/${n}${i}.webp`)));
  PIC.duckclose = await picture("assets/box/duckclose.webp"); PIC.looks = await Promise.all([0, 1, 2].map((i) => picture(`assets/box/look${i}.webp`)));
  const [frame, k] = canvas(TW + 120, TH + 120); k.shadowColor = "rgba(70,45,15,.28)"; k.shadowBlur = 26; k.shadowOffsetY = 11; k.fillStyle = "#fff"; k.fillRect(52, 52, TW + 16, TH + 16); PIC.frame = frame; // a white card and its shadow, once
  PIC.layer = canvas(1920, 1080); PIC.tile = RUN.map(() => canvas(TW * 1.5, TH * 1.5)); await readyLooks();
}
stage.draw(async (t) => {
  await (once ||= ready()); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; const beat = t / BEAT;
  if (t < b(8)) { onTube(t); room(t, inout((t - PUSH[0]) / (PUSH[1] - PUSH[0]))); }
  else if (t < b(30)) { let i = RUN.length - 1; while (RUN[i][0] > beat + 1e-6) i--; system(g, RUN[i][2], t, 0, RUN[i], t - b(RUN[i][0])); }
  else if (t < CHAIN) { onTube(t); const z = inout((t - b(34.6)) / b(2.6)); room(t, 0, "duck", DROP1, OPEN1, z ? [1370, 1010, 1 + 1.0 * z] : 0); }
  else if (t < BACK) chain(t);
  else if (t < CARD) { onTube(t); const z = inout((t - b(66)) / b(2.4)); room(t, 1 - inout((t - BACK) / b(8)), t > DROP2 - .2 ? "ostrich" : 0, DROP2, OPEN2, z ? [1590, 205, 1 + 1.75 * z] : 0); }
  else card(t);
});
