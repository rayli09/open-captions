// ---------------------------------------------------------------- what things look like

const NIGHT = "#191632", CREAM = "#fff6e3", INK = "#221b3a", PINK = "#f4436c", YELLOW = "#ffc83d", MINT = "#bfe9d3", SKY = "#bcdcff", PAPER = "#fffdf7";
const film = document.getElementById("film"), g = film.getContext("2d"), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (t, a, b) => clamp((t - a) / (b - a)), soft = (x) => x * x * (3 - 2 * x), out = (x) => 1 - (1 - x) ** 4, mix = (a, b, k) => a + (b - a) * k;
const spring = (x, w = 13, d = 7) => x <= 0 ? 0 : 1 - Math.exp(-d * x) * Math.cos(w * x);
const dice = (seed) => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const sheet = (w, h, draw) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); draw(c.getContext("2d"), c); return c; };
const say = (c, words, x, y, size, colour, { font = "Bagel", align = "left", alpha = 1, weight = 400 } = {}) => { c.save(); c.globalAlpha *= alpha; c.font = `${weight} ${size}px ${font}`; c.textAlign = align; c.fillStyle = colour; c.fillText(words, x, y); c.restore(); };
const wide = (words, size, font = "Bagel", weight = 400) => { g.save(); g.font = `${weight} ${size}px ${font}`; const w = g.measureText(words).width; g.restore(); return w; };
const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

// A bite: a round hole with the marks of small teeth along its edge.
const bitten = (c, x, y, r, turn = 0, teeth = 11) => { c.beginPath(); for (let i = 0; i <= teeth * 8; i++) { const a = turn + i / (teeth * 8) * TAU, s = r * (.93 + .1 * Math.abs(Math.sin(a * teeth / 2 - turn * teeth / 2))); c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); } c.closePath(); };

// Shops that don't exist, and what somebody bought there.
const SHOPS = [
  ["AIRPORT TAXI", [["The long way", "41.20"], ["Tip", "6.00"]], "47.20", YELLOW], ["CAFE CLEMENTINE", [["Flat white x 6", "25.80"], ["Oat milk, sorry", "3.00"]], "28.80", "#ff9d5c"],
  ["BIG LEAF PLANTS", [["Fern, for morale", "38.00"], ["Pot for fern", "19.50"]], "57.50", "#59c08a"], ["HOTEL MIMOSA", [["2 nights", "212.00"], ["1 tiny water", "7.50"]], "219.50", "#b48cff"],
  ["INK & SONS", [["Cyan", "31.90"], ["Cyan again", "31.90"]], "63.80", "#4fb7f5"], ["THE CAKE DESK", [["Cake, says SORRY", "34.00"], ["Candle", "1.20"]], "35.20", PINK],
  ["NOODLE HOUR", [["Ramen x 4", "56.00"], ["Extra egg", "2.50"]], "58.50", "#ff7a4d"], ["DUCKS, ONLY DUCKS", [["Rubber duck", "4.90"], ["Bigger duck", "9.90"]], "14.80", YELLOW],
  ["SLOW TRAINS LTD", [["Seat, backwards", "72.00"], ["Seat, better", "9.00"]], "81.00", "#59c08a"], ["CABLE & CABLE", [["The right cable", "18.00"], ["The wrong one", "18.00"]], "36.00", "#8a93ff"],
];
const code = (c, x, y, w, h, seed) => { const d = dice(seed); c.fillStyle = INK; for (let i = x; i < x + w;) { const k = 1.5 + d() * 4.5; c.fillRect(i, y, k, h); i += k + 1.5 + d() * 4; } };
/** A receipt, 300 wide. */
function receipt(n, tall = 470) {
  const [shop, lines, total, tint] = SHOPS[n % SHOPS.length];
  return sheet(340, tall + 40, (c) => {
    c.translate(20, 14); c.shadowColor = "rgba(34,27,58,.28)"; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = PAPER; c.beginPath(); c.moveTo(0, 0); for (let i = 0; i <= 20; i++) c.lineTo(i * 15, i % 2 ? 9 : 0); c.lineTo(300, tall); for (let i = 20; i >= 0; i--) c.lineTo(i * 15, tall - (i % 2 ? 9 : 0)); c.closePath(); c.fill(); c.shadowColor = "transparent";
    const s = c.createLinearGradient(0, 0, 300, 0); s.addColorStop(0, "rgba(90,70,120,.10)"); s.addColorStop(.12, "rgba(90,70,120,0)"); s.addColorStop(.75, "rgba(90,70,120,0)"); s.addColorStop(1, "rgba(90,70,120,.13)"); c.fillStyle = s; c.fill();
    c.fillStyle = tint; c.beginPath(); c.arc(150, 56, 25, 0, TAU); c.fill(); say(c, shop[0], 150, 68, 34, PAPER, { align: "center" });
    say(c, shop, 150, 116, shop.length > 14 ? 21 : 24, INK, { align: "center" });
    const m = { font: "Martian", weight: 500 }; let y = 160; const rule = (at) => { c.strokeStyle = "rgba(34,27,58,.45)"; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(22, at); c.lineTo(278, at); c.stroke(); c.setLineDash([]); };
    rule(y - 24); for (const [what, cost] of lines) { say(c, what, 22, y + 8, 14, INK, m); say(c, cost, 278, y + 8, 14, INK, { ...m, align: "right" }); y += 32; } rule(y);
    say(c, "TOTAL", 22, y + 42, 23, INK, { ...m, weight: 700 }); say(c, total, 278, y + 42, 23, INK, { ...m, align: "right", weight: 700 }); say(c, "THANK YOU, KEEP THIS", 150, y + 78, 12, INK, { ...m, align: "center" });
    if (y + 160 < tall) code(c, 45, y + 98, 210, Math.min(70, tall - y - 130), 77 + n * 31);
  });
}
const blurred = (from, by) => sheet(from.width + by * 4, from.height + by * 4, (c) => { c.filter = `blur(${by}px)`; c.drawImage(from, by * 2, by * 2); });

// The desk lamp, the shoebox and what lies in it.
const lamp = () => sheet(520, 420, (c) => {
  c.strokeStyle = "#0e0c20"; c.lineWidth = 7; c.beginPath(); c.moveTo(260, 0); c.lineTo(260, 110); c.stroke(); const b = c.createLinearGradient(60, 0, 460, 0); b.addColorStop(0, "#a81f49"); b.addColorStop(.3, "#ff6488"); b.addColorStop(.42, "#ffb4c4"); b.addColorStop(.55, "#f4436c"); b.addColorStop(1, "#8d1a45");
  const bulb = c.createRadialGradient(260, 300, 10, 260, 300, 90); bulb.addColorStop(0, "#fffdf0"); bulb.addColorStop(.6, "#ffe9a0"); bulb.addColorStop(1, "rgba(255,220,120,0)"); c.fillStyle = bulb; c.fillRect(150, 220, 220, 190);
  c.fillStyle = "#5e1238"; c.beginPath(); c.ellipse(260, 292, 212, 34, 0, 0, TAU); c.fill(); c.fillStyle = "#fff3c4"; c.beginPath(); c.ellipse(260, 296, 176, 24, 0, 0, TAU); c.fill();
  c.fillStyle = b; c.beginPath(); c.moveTo(222, 100); c.bezierCurveTo(120, 118, 60, 190, 46, 290); c.bezierCurveTo(120, 262, 400, 262, 474, 290); c.bezierCurveTo(460, 190, 400, 118, 298, 100); c.closePath(); c.fill(); c.fillStyle = "#3a1030"; box(c, 218, 76, 84, 32, 12); c.fill();
});
const shoebox = () => sheet(760, 330, (c) => {
  const b = c.createLinearGradient(0, 60, 0, 330); b.addColorStop(0, "#e9a45f"); b.addColorStop(1, "#b8713a"); c.fillStyle = "#7c4524"; c.beginPath(); c.moveTo(60, 20); c.lineTo(700, 20); c.lineTo(740, 70); c.lineTo(20, 70); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(14, 60); c.lineTo(746, 60); c.lineTo(716, 326); c.lineTo(44, 326); c.fill();
  c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(14, 60, 732, 10); c.fillStyle = PAPER; c.save(); c.translate(380, 200); c.rotate(-.03); box(c, -190, -58, 380, 116, 10); c.fill(); say(c, "RECEIPTS", 0, 2, 58, INK, { align: "center" }); say(c, "(probably)", 0, 40, 30, PINK, { align: "center" }); c.restore();
});

// The four letters of "file", each made of something from a desk.
const FILE = [
  () => sheet(330, 440, (c) => { c.fillStyle = "#e9a33c"; c.beginPath(); c.moveTo(20, 60); c.lineTo(20, 30); c.quadraticCurveTo(20, 12, 38, 12); c.lineTo(130, 12); c.quadraticCurveTo(146, 12, 154, 26); c.lineTo(172, 56); c.lineTo(292, 56); c.quadraticCurveTo(310, 56, 310, 74); c.lineTo(310, 420); c.lineTo(20, 420); c.fill(); c.fillStyle = PAPER; c.save(); c.rotate(-.03); c.fillRect(46, 74, 240, 90); c.restore(); const f = c.createLinearGradient(0, 100, 0, 430); f.addColorStop(0, "#ffd069"); f.addColorStop(1, "#f7b43a"); c.fillStyle = f; box(c, 12, 104, 306, 324, 20); c.fill(); say(c, "f", 165, 366, 300, INK, { align: "center" }); }),
  () => sheet(130, 520, (c) => { const p = c.createLinearGradient(20, 0, 110, 0); p.addColorStop(0, "#d92f5a"); p.addColorStop(.33, "#d92f5a"); p.addColorStop(.34, "#ff7492"); p.addColorStop(.66, "#ff7492"); p.addColorStop(.67, "#b7234c"); p.addColorStop(1, "#b7234c"); c.fillStyle = "#59c08a"; c.beginPath(); c.arc(65, 56, 46, 0, TAU); c.fill(); c.fillStyle = "rgba(255,255,255,.4)"; c.beginPath(); c.arc(50, 40, 13, 0, TAU); c.fill(); c.fillStyle = p; c.fillRect(20, 128, 90, 270); c.fillStyle = "#cfd3e6"; c.fillRect(20, 128, 90, 34); c.fillStyle = "#f2cf9a"; c.beginPath(); c.moveTo(20, 398); c.lineTo(110, 398); c.lineTo(65, 512); c.fill(); c.fillStyle = INK; c.beginPath(); c.moveTo(48, 470); c.lineTo(82, 470); c.lineTo(65, 512); c.fill(); }),
  () => sheet(130, 520, (c) => { c.fillStyle = "#7cc4ff"; box(c, 12, 8, 106, 504, 14); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; box(c, 12, 8, 26, 504, 14); c.fill(); c.fillStyle = INK; for (let i = 0; i < 24; i++) c.fillRect(118 - (i % 4 ? 26 : 50), 26 + i * 20.5, i % 4 ? 26 : 50, 4); }),
  () => sheet(440, 420, (c) => { c.lineCap = c.lineJoin = "round"; const p = new Path2D("M 70 220 L 330 220 C 345 130 280 50 200 50 C 105 50 50 125 50 212 C 50 310 118 372 210 372 C 270 372 318 350 350 305 M 118 268 L 372 268 C 398 268 398 172 380 140"); c.strokeStyle = "#3f4c86"; c.lineWidth = 40; c.stroke(p); c.strokeStyle = "#8fa0ea"; c.lineWidth = 28; c.stroke(p); c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 7; c.translate(-5, -6); c.stroke(p); }),
];

const stampTool = () => sheet(360, 420, (c) => { const w = c.createLinearGradient(100, 0, 260, 0); w.addColorStop(0, "#8a4a25"); w.addColorStop(.35, "#e6a066"); w.addColorStop(1, "#7a3e1f"); c.fillStyle = w; c.beginPath(); c.ellipse(180, 80, 74, 70, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(140, 130); c.bezierCurveTo(160, 210, 150, 260, 110, 320); c.lineTo(250, 320); c.bezierCurveTo(210, 260, 200, 210, 220, 130); c.fill(); c.fillStyle = "#2e2850"; box(c, 20, 312, 320, 62, 14); c.fill(); c.fillStyle = "#8d1a45"; c.fillRect(34, 372, 292, 24); });
const stamped = () => sheet(560, 220, (c) => { c.translate(280, 110); c.strokeStyle = PINK; c.lineWidth = 14; box(c, -262, -92, 524, 184, 26); c.stroke(); say(c, "SENT BACK", 0, 36, 98, PINK, { align: "center" }); const d = dice(9); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 260; i++) { c.globalAlpha = .5 * d(); c.beginPath(); c.arc(-280 + d() * 560, -110 + d() * 220, d() * 5, 0, TAU); c.fill(); } });

// Lunch.
const plate = (c, tint) => { c.fillStyle = "rgba(34,27,58,.18)"; c.beginPath(); c.ellipse(200, 268, 178, 34, 0, 0, TAU); c.fill(); c.fillStyle = tint; c.beginPath(); c.ellipse(200, 232, 184, 50, 0, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(200, 224, 172, 43, 0, 0, TAU); c.fill(); c.fillStyle = "#eceaf6"; c.beginPath(); c.ellipse(200, 227, 126, 28, 0, 0, TAU); c.fill(); };
const DISHES = [
  (c) => { plate(c, PINK); for (const x of [104, 206]) { c.fillStyle = "#fffef8"; box(c, x, 172, 96, 56, 24); c.fill(); c.fillStyle = "#e9e4d6"; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(x + 14 + i * 9, 204 + (i % 3) * 7, 5, 3, .5, 0, TAU); c.fill(); } c.fillStyle = "#ff8252"; c.beginPath(); c.moveTo(x - 10, 186); c.quadraticCurveTo(x + 46, 118, x + 108, 178); c.quadraticCurveTo(x + 112, 198, x + 98, 198); c.quadraticCurveTo(x + 46, 160, x + 4, 204); c.quadraticCurveTo(x - 12, 202, x - 10, 186); c.fill(); c.strokeStyle = "#ffc3a6"; c.lineWidth = 6; for (const k of [18, 42, 66]) { c.beginPath(); c.moveTo(x + k, 158); c.lineTo(x + k + 13, 176); c.stroke(); } } },
  (c) => { plate(c, YELLOW); c.fillStyle = "#c7472f"; c.beginPath(); c.moveTo(72, 128); c.quadraticCurveTo(84, 236, 160, 246); c.lineTo(240, 246); c.quadraticCurveTo(316, 236, 328, 128); c.fill(); c.fillStyle = "#a43522"; c.beginPath(); c.ellipse(200, 128, 128, 34, 0, 0, TAU); c.fill(); c.fillStyle = "#f6b04c"; c.beginPath(); c.ellipse(200, 130, 114, 26, 0, 0, TAU); c.fill(); c.strokeStyle = "#ffe6a6"; c.lineWidth = 7; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(150 + i * 17, 144, 30, 3.4, 5.6); c.stroke(); } c.fillStyle = "#fff"; c.beginPath(); c.ellipse(246, 120, 32, 18, 0, 0, TAU); c.fill(); c.fillStyle = "#ff9d2e"; c.beginPath(); c.ellipse(246, 119, 15, 9, 0, 0, TAU); c.fill(); c.fillStyle = "#2f8f5b"; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(140 + i * 9, 116 + (i % 3) * 8, 6, 0, TAU); c.fill(); } c.strokeStyle = "#5b2c1c"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(100, 104); c.lineTo(330, 40); c.moveTo(108, 118); c.lineTo(342, 62); c.stroke(); },
  (c) => { plate(c, "#59c08a"); c.fillStyle = "#ffe2b0"; c.beginPath(); c.moveTo(92, 226); c.lineTo(306, 226); c.lineTo(306, 136); c.lineTo(92, 160); c.fill(); c.fillStyle = "#f98ba6"; c.fillRect(92, 182, 214, 15); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(92, 164); c.lineTo(306, 140); c.lineTo(276, 104); c.lineTo(92, 146); c.fill(); c.fillStyle = PINK; c.beginPath(); c.arc(252, 98, 24, 0, TAU); c.fill(); c.fillStyle = "#59c08a"; c.beginPath(); c.ellipse(258, 74, 15, 7, -.5, 0, TAU); c.fill(); },
  (c) => { plate(c, "#8a93ff"); c.fillStyle = "#f5c069"; c.beginPath(); c.moveTo(60, 226); c.arc(200, 226, 140, Math.PI, 0); c.fill(); c.fillStyle = "#58b368"; for (let i = 0; i < 13; i++) { const a = Math.PI + .25 + i * .22; c.beginPath(); c.arc(200 + Math.cos(a) * 118, 224 + Math.sin(a) * 118, 22, 0, TAU); c.fill(); } c.fillStyle = "#f2553d"; for (let i = 0; i < 7; i++) { const a = Math.PI + .4 + i * .4; c.beginPath(); c.arc(200 + Math.cos(a) * 108, 224 + Math.sin(a) * 108, 15, 0, TAU); c.fill(); } c.fillStyle = "#ffd98c"; c.beginPath(); c.moveTo(72, 238); c.arc(200, 238, 122, Math.PI, 0); c.fill(); },
].map((draw) => () => sheet(400, 310, draw));

const laptop = (c, open) => { c.fillStyle = "#cfd3e6"; box(c, -330, 0, 660, 26, 13); c.fill(); c.fillStyle = "#a9afcb"; box(c, -70, 0, 140, 9, 5); c.fill(); c.save(); c.scale(1, open); c.fillStyle = "#3b3560"; box(c, -290, -372, 580, 374, 22); c.fill(); c.fillStyle = "#8fd6b4"; box(c, -270, -352, 540, 332, 8); c.fill(); c.restore(); };
