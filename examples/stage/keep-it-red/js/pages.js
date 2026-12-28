// The papers, drawn flat. Each is shredded into columns and rows of strips; sizes in decimetres, 500 units to a decimetre.
const INK = "#1c1730", GREEN = "#13a457", RED = "#e5383b", SHEET = "#fffdf8";
const font = (g, size, weight = 600, face = "Fam", tight = -.02) => { g.font = `${weight} ${size}px ${face}`; g.letterSpacing = `${tight * size}px`; };
const say = (g, words, x, y, size, color = INK, weight = 600, face = "Fam", align = "left") => { font(g, size, weight, face, face === "Fam" ? -.025 : 0); g.fillStyle = color; g.textAlign = align; g.fillText(words, x, y); };
const box = (g, x, y, w, h, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const PAGES = {
  site: { w: 3.6, h: 2.3, cols: 24, rows: 5, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, SHEET); say(g, SITE, 90, 150, 84, INK, 700); for (const [i, l] of [190, 150, 210].entries()) box(g, 1020 + i * 250, 108, l, 26, 13, "#1c173030");
    say(g, "Do more.", W / 2, 430, 210, INK, 700, "Fam", "center"); box(g, W / 2 - 330, 500, 660, 26, 13, "#1c173026"); box(g, W / 2 - 240, 550, 480, 26, 13, "#1c173026");
    box(g, W / 2 - 430, 680, 860, 270, 135, GREEN); say(g, BUTTON, W / 2, 855, 128, "#fff", 700, "Fam", "center"); } },
  mail: { w: 2.1, h: 2.7, cols: 14, rows: 6, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, SHEET); box(g, 0, 0, W, 70, 0, "#3d5afe"); for (const [i, [a, b]] of [["From", MAIL.from], ["To", MAIL.to]].entries()) { say(g, a, 80, 190 + i * 86, 54, "#1c173080", 400, "Typed"); say(g, b, 270, 190 + i * 86, 60, INK, 400, "Typed"); }
    say(g, MAIL.about, 80, 372, 52, INK, 400, "Typed"); box(g, 80, 415, W - 160, 6, 0, INK); const all = MAIL.text.join(" ").split(" "); font(g, 142, 700); let l = "", y = 590; for (const w of all) { if (g.measureText(`${l} ${w}`).width > W - 150) { say(g, l, 76, y, 142, INK, 700); y += 146; l = w; } else l = `${l} ${w}`.trim(); } say(g, l, 76, y, 142, INK, 700); } },
  invite: { w: 2.9, h: 2.1, cols: 18, rows: 5, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, "#fff3b8"); box(g, 0, 0, 60, H, 0, "#ff8a00"); say(g, INVITE.about, 140, 260, 210, INK, 700); say(g, INVITE.when, 146, 400, 96, INK, 500); say(g, INVITE.who, 146, 530, 96, INK, 500);
    for (let i = 0; i < 14; i++) { box(g, 146 + i * 88, 590, 104, 104, 52, "#fff3b8"); box(g, 152 + i * 88, 596, 92, 92, 46, ["#3d5afe", "#e5383b", "#13a457", "#ff8a00", "#8e44ec", "#1c1730", "#00a6c8"][i * 3 % 7]); } say(g, INVITE.ends, 140, 890, 150, "#c2410c", 700); } },
  menu: { w: 1.7, h: 2.5, cols: 10, rows: 4, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, "#d9f2e3"); say(g, "Canteen", W / 2, 200, 170, "#0b5d3b", 700, "Fam", "center"); for (const [i, d] of ["Mon", "Tue", "Wed", "Thu", "Fri"].entries()) { say(g, d, 80, 390 + i * 165, 100, "#0b5d3b", 700); say(g, i === 4 ? "Closed" : "Lasagne", 320, 390 + i * 165, 112, INK, 500); } } },
  budget: { w: 2.7, h: 2, cols: 15, rows: 3, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, SHEET); box(g, 0, 0, W, 190, 0, "#8e44ec"); say(g, "budget_FINAL_final_v7", 60, 130, 118, "#fff", 700); for (let i = 0; i < 5; i++) { if (i % 2 === 0) box(g, 0, 230 + i * 150, W, 150, 0, "#8e44ec1c"); say(g, ["Snacks", "Plants", "Cloud", "Cloud (other)", "Kevin"][i], 60, 340 + i * 150, 100, INK, 500); say(g, ["1,204", "310", "88,120", "91,400", "?"][i], W - 70, 340 + i * 150, 100, INK, 700, "Fam", "right"); } } },
  fine: { w: 1.5, h: 2.6, cols: 9, rows: 4, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, "#ffd23f"); box(g, 50, 50, W - 100, 330, 0, INK); say(g, "PARKING", W / 2, 180, 126, "#ffd23f", 700, "Fam", "center"); say(g, "FINE", W / 2, 330, 150, "#ffd23f", 700, "Fam", "center"); say(g, "Kevin", 70, 540, 140, INK, 700); say(g, "again", 70, 670, 110, INK, 500); g.fillStyle = INK; for (let x = 70, i = 0; x < W - 80; i++) { const w = 6 + (i * 7 % 5) * 5; g.fillRect(x, 860, w, 300); x += w + 6 + (i * 5 % 4) * 5; } } },
  card: { w: 2.3, h: 2.3, cols: 13, rows: 4, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, "#3d5afe"); say(g, "Bye,", W / 2, 420, 400, "#fff", 700, "Fam", "center"); say(g, "Kevin!", W / 2, 780, 400, "#fff", 700, "Fam", "center"); for (let i = 0; i < 7; i++) say(g, ["Marta", "good luck", "Jo", "who?", "Ben", "bye x", "Li"][i], 90 + [0, 290, 700, 890][i % 4], 930 + (i >> 2) * 130, 92, "#ffffffcc", 400, "Pen"); } },
  napkin: { w: 2.7, h: 2.7, cols: 18, rows: 6, draw(g, W, H) {
    box(g, 0, 0, W, H, 0, "#fdfbf6"); g.strokeStyle = "#1c17300f"; g.lineWidth = 5; for (let i = 0; i < 5; i++) for (const e of [22 + i * 15]) g.strokeRect(e, e, W - 2 * e, H - 2 * e); for (let i = 0; i < 46; i++) { box(g, 100 + i * 25.4, 100, 8, 8, 4, "#1c173016"); box(g, 100 + i * 25.4, H - 108, 8, 8, 4, "#1c173016"); }
    g.save(); g.translate(W / 2, 330); g.rotate(-.03); g.lineCap = g.lineJoin = "round"; g.strokeStyle = GREEN; g.lineWidth = 34; g.beginPath(); for (let i = 0; i <= 34; i++) { const x = -430 + i * 25.3, e = Math.sqrt(Math.max(0, 1 - (Math.max(0, Math.abs(x) - 300) / 150) ** 2)) * 112; g.lineTo(x, (i % 2 ? 1 : -1) * e + Math.sin(i * 5) * 7); } g.stroke(); g.strokeStyle = INK; g.lineWidth = 15; g.beginPath(); g.roundRect(-470, -135, 940, 270, 135); g.stroke(); g.restore();
    g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = "round"; g.stroke(new Path2D("M330 690C240 660 220 590 268 520M222 566L270 514 316 566")); say(g, NAPKIN[0], 370, 760, 250, INK, 400, "Pen"); font(g, 340, 400, "Pen", 0); for (const [i, c] of [...NAPKIN[1]].entries()) { g.fillStyle = INK; g.textAlign = "center"; g.save(); g.translate(338 + i * 300, 1120); g.scale(1.28, 1); g.fillText(c, 0, 0); g.restore(); } g.lineWidth = 17; g.stroke(new Path2D("M215 1172C500 1146 800 1196 1060 1156")); say(g, NAPKIN[2], W - 90, 1290, 120, INK, 400, "Pen", "right"); } },
  name: { w: 5.6, h: 1.7, cols: 36, rows: 4, draw(g, W, H) { box(g, 0, 0, W, H, 0, SHEET); font(g, 620, 700, "Fam", -.045); g.fillStyle = INK; g.textAlign = "center"; g.fillText(NAME, W / 2 - 14, 590); } },
};
const PX = 1400;
function print(page) { const c = Object.assign(document.createElement("canvas"), { width: PX, height: PX }), g = c.getContext("2d"), W = page.w * 500, H = page.h * 500; g.scale(PX / W, PX / H); page.draw(g, W, H); return c; }
