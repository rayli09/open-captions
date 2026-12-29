const { width: W, height: H } = stage;
const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const land = (x, p = 3) => 1 - (1 - clamp(x)) ** p, ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-7.5 * x) * Math.cos(15 * x);        // up, too far, back
const sheet = (w = W, h = H) => new OffscreenCanvas(w, h).getContext("2d");
const back = sheet(), front = sheet(), CREAM = "#efe3c8", INK = "#17130f", RED = "#c5301c";
scene.width = W; scene.height = H;
const paint = stage.shader(scene, LIGHT);
const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

// ---- The flags of an old cash register: what is on them, where they stand, when they jump up and drop.
const flags = [
  { text: "$", x: 262, red: 1, on: [[1.42, 3.3], [3.84, 8.2], [8.5, 11.2]] },
  { text: "5", x: 760, on: [[1.46, 3.3], [3.84, 8.2], [8.52, 11.2]] },
  { text: "0", x: 946, on: [[4.28, 8.2], [8.86, 11.2]] }, { text: "0", x: 1132, on: [[4.38, 8.2], [8.96, 11.2]] },
  { text: "0", x: 1362, on: [[4.78, 8.2], [9.42, 11.2]] }, { text: "0", x: 1548, on: [[4.88, 8.2], [9.52, 11.2]] }, { text: "0", x: 1734, on: [[4.98, 8.2], [9.62, 11.2]] },
];
const CROWN = 520;
function flag(ink, text, x, y, tilt, { w = 172, h = 392, size = 392, red, font = "Rozha", flat = 1 } = {}) {
  ink.save(); ink.translate(x, y + 40); ink.rotate(tilt); ink.translate(0, -40);
  ink.fillStyle = "#7d7a70"; ink.fillRect(-9, -4, 18, 260); ink.fillStyle = "#d8d4c6"; ink.fillRect(-5, -4, 4, 260);
  ink.shadowColor = "rgb(0 0 0 / .5)"; ink.shadowBlur = 26; ink.shadowOffsetX = 12; ink.shadowOffsetY = 12;
  const g = ink.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, "#fff8e6"); g.addColorStop(.55, CREAM); g.addColorStop(1, "#d3c3a0");
  ink.fillStyle = g; ink.beginPath(); ink.roundRect(-w / 2, -h, w, h, [26, 26, 8, 8]); ink.fill(); ink.shadowColor = "transparent";
  ink.strokeStyle = "rgb(60 40 20 / .35)"; ink.lineWidth = 3; ink.beginPath(); ink.roundRect(-w / 2 + 9, -h + 9, w - 18, h - 18, [18, 18, 4, 4]); ink.stroke();
  ink.fillStyle = red ? RED : INK; ink.font = `${size}px ${font}`; ink.textAlign = "center"; ink.textBaseline = "alphabetic";
  const m = ink.measureText(text), up = m.actualBoundingBoxAscent, k = Math.min(1, (w - 26) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight));
  ink.translate(0, -h / 2 + up / 2 * flat); ink.scale(k, flat); ink.fillText(text, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, 0);
  ink.restore();
}
function drawFlags(ink, t) {
  for (const f of flags) for (const [on, end] of f.on) {
    if (t < on - .06 || t > end + .3) continue;
    const up = spring((t - on + .06) / 1), down = clamp((t - end) / .16) ** 2, wag = Math.exp(-(t - on) * 3.2) * Math.sin((t - on) * 23 + f.x) * .055 + (t > 9.98 ? Math.exp(-(t - 9.98) * 3) * Math.sin((t - 9.98) * 22 + f.x * .01) * .05 : 0);
    stage.says(f.text, () => flag(ink, f.text, f.x, CROWN + 24 + 470 * (1 - up) + 470 * down, wag, f));
  }
  const two = flags[4].on.some(([on, end]) => t > on && t < end);
  if (two) { ink.fillStyle = CREAM; ink.font = "230px Rozha"; ink.textAlign = "center"; ink.fillText(",", 1246, CROWN - 28); }
}
// ---- The register itself, as big as the room.
function register(ink, t) {
  const wall = ink.createLinearGradient(0, 0, 0, CROWN); wall.addColorStop(0, "#0f3a30"); wall.addColorStop(1, "#1f5a49"); ink.fillStyle = wall; ink.fillRect(0, 0, W, H);
  ink.fillStyle = "rgb(255 240 200 / .045)"; for (let x = -20; x < W; x += 96) ink.fillRect(x, 0, 48, CROWN);
  drawFlags(ink, t);
  let g = ink.createLinearGradient(0, CROWN, 0, H); g.addColorStop(0, "#f3e8cd"); g.addColorStop(.35, "#dccba4"); g.addColorStop(1, "#8f7c58"); ink.fillStyle = g; ink.fillRect(0, CROWN, W, H);
  g = ink.createLinearGradient(0, CROWN - 8, 0, CROWN + 46); for (const [s, c] of [[0, "#3b3a36"], [.12, "#fdfcf5"], [.4, "#a9a698"], [.62, "#54524a"], [.8, "#dedac9"], [1, "#6d6a5e"]]) g.addColorStop(s, c);
  ink.fillStyle = g; ink.fillRect(0, CROWN - 8, W, 54); ink.fillStyle = "rgb(40 25 10 / .35)"; ink.fillRect(0, CROWN + 46, W, 10);
  // Keys that go down with the voice.
  const hits = [[1.44, "5"], [3.84, "5"], [4.28, "0"], [4.78, "00"], [8.52, "5"], [8.86, "0"], [9.42, "00"]];
  const keys = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "0", "00", "$"];
  keys.forEach((k, i) => {
    const x = 1010 + (i % 3) * 122, y = 640 + Math.floor(i / 3) * 116, hit = hits.reduce((v, [at, w]) => w === k && t > at - .05 ? Math.max(v, 1 - land((t - at - .03) / .3)) : v, 0), dy = hit * 13;
    ink.fillStyle = "rgb(40 25 10 / .5)"; ink.beginPath(); ink.ellipse(x + 5, y + 17, 50, 49, 0, 0, 7); ink.fill();
    const c = ink.createRadialGradient(x - 14, y - 18 + dy, 4, x, y + dy, 50); const red = k === "$"; c.addColorStop(0, red ? "#ff7a5e" : "#5b564c"); c.addColorStop(1, red ? "#9c1f10" : "#141210");
    ink.fillStyle = "#cfc9b8"; ink.beginPath(); ink.arc(x, y + dy, 50, 0, 7); ink.fill(); ink.fillStyle = c; ink.beginPath(); ink.arc(x, y + dy, 43, 0, 7); ink.fill();
    ink.fillStyle = "#fff3d6"; ink.font = "46px Rozha"; ink.textAlign = "center"; ink.fillText(k, x, y + 16 + dy);
  });
}
// ---- The receipt: a line is fed as its first word is said, and each word is struck when it is heard.
const slips = [
  { from: .2, tear: 8.16, lines: [["even|.24 if|.32 we|.52 had|.68 paid|.86"], ["only|1.12 five|1.44 dollars|1.88"], ["for|2.28 it,|2.62", "5.00", 2.64], ["instead|3.38 of|3.66 five|3.84"], ["hundred|4.28 thousand,|4.78", 0], ["", "500,000.00", 5.1], ["we’d|6.06 have|6.44 been|6.56"], ["CHEATED.|6.78"]] },
  { from: 8.44, lines: [["five|8.52 hundred|8.86"], ["thousand|9.42 dollars|9.98"], ["for|10.58"], ["1|11.38 plant|11.48", "500,000.00", 11.6], ["that|11.72 was|11.88"], ["practically|12.02"], ["bankrupt.|12.42"]] },
];
for (const s of slips) for (const l of s.lines) { l.words = l[0] ? l[0].split(" ").map((w) => { const [text, at] = w.split("|"); return { text: text.toUpperCase(), at: +at }; }) : []; l.at = l.words[0]?.at ?? l[2]; }
let paper;
const WIDE = 560, LINE = 66, LEFT = 1312;
function receipt(ink, t) {
  for (const s of slips) {
    if (t < s.from || t > (s.tear ?? 99) + .7) continue;
    let fed = 0; for (const l of s.lines) fed += ease((t - l.at + .12) / .13);
    const gone = s.tear ? clamp((t - s.tear) / .6) : 0, top = H - 26 - LINE * fed - 58 * ease((t - s.from) / .25);
    ink.save(); ink.translate(LEFT + WIDE / 2 + gone * 240, 1080 - gone * gone * 700 + gone * 60); ink.rotate(.016 + gone * .9); ink.translate(-WIDE / 2, -1080);
    ink.globalAlpha = 1 - clamp((gone - .75) * 4);
    ink.shadowColor = "rgb(0 0 0 / .5)"; ink.shadowBlur = 34; ink.shadowOffsetX = 14; ink.shadowOffsetY = 12;
    ink.beginPath(); ink.moveTo(0, H + 90); ink.lineTo(0, top); for (let x = 0; x <= WIDE; x += 14) ink.lineTo(x, top + (x / 14 % 2 ? 9 : 0)); ink.lineTo(WIDE, H + 90); ink.closePath(); ink.fillStyle = "#f7f1e2"; ink.fill(); ink.shadowColor = "transparent";
    ink.save(); ink.clip(); ink.globalAlpha *= .5; ink.globalCompositeOperation = "multiply"; ink.drawImage(paper, 0, top, WIDE, 900); ink.globalCompositeOperation = "source-over";
    const g = ink.createLinearGradient(0, 0, WIDE, 0); g.addColorStop(0, "rgb(120 95 50 / .35)"); g.addColorStop(.18, "rgb(255 255 255 / .15)"); g.addColorStop(.8, "rgb(255 255 255 / 0)"); g.addColorStop(1, "rgb(90 70 40 / .4)"); ink.fillStyle = g; ink.fillRect(0, top, WIDE, 1400); ink.restore();
    ink.textBaseline = "alphabetic";
    s.lines.forEach((l, i) => {
      const y = top + 58 + LINE * (i + .72); let x = 30;
      const loud = /CHEATED|BANKRUPT/.test(l.words[0]?.text ?? "");
      ink.font = `700 ${loud ? 66 : 44}px Prime`; ink.textAlign = "left";
      l.words.forEach(({ text, at }, k) => { if (t >= at - .02) stage.says(text, () => { ink.fillStyle = loud ? RED : INK; const j = Math.sin(i * 7 + k * 3) * 1.6; ink.globalAlpha = (1 - gone) * (.86 + .14 * Math.sin(k * 5 + i)); ink.fillText(text, x, y + j); ink.globalAlpha = .25 * (1 - gone); ink.fillText(text, x + 1.4, y + j + .7); }); ink.globalAlpha = 1 - clamp((gone - .75) * 4); x += ink.measureText(text + " ").width; });
      if (l[1] && t >= l[2]) { ink.fillStyle = INK; ink.textAlign = "right"; ink.font = "700 45px Prime"; ink.fillText(l[1], WIDE - 34, y); }
    });
    ink.restore();
  }
}
// ---- CHEATED: a rubber stamp the size of the picture.
let stampInk;
function stamp(ink, t) {
  const at = 6.8, since = t - at; if (since < -.08 || t > 8.42) return;
  if (!stampInk) {
    stampInk = sheet(1500, 460); const s = stampInk; s.fillStyle = s.strokeStyle = RED; s.lineWidth = 20; s.beginPath(); s.roundRect(20, 20, 1460, 420, 34); s.stroke(); s.lineWidth = 6; s.beginPath(); s.roundRect(46, 46, 1408, 368, 20); s.stroke();
    s.font = "330px Anton"; s.textAlign = "center"; s.setTransform(1.18, 0, 0, 1, 750, 0); s.fillText("CHEATED", 0, 372); s.resetTransform();
    s.globalCompositeOperation = "destination-out"; let n = 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { s.globalAlpha = .25 + .75 * r(); s.beginPath(); const x = r() * 1500; s.arc(x, r() * 460, (r() ** 5) * 9 + .6, 0, 7); s.fill(); }
  }
  const k = .88 * (since < 0 ? 1.7 - .7 * clamp((since + .08) / .08) : 1 + .04 * Math.exp(-since * 14)), out = clamp((t - 8.16) / .2);
  ink.save(); ink.translate(742, 820); ink.rotate(-.1); ink.scale(k, k); ink.globalAlpha = (since < 0 ? .55 : .96) * (1 - out); stage.says("CHEATED", () => ink.drawImage(stampInk.canvas, -750, -230)); ink.restore();
}
// ---- The plant, alone in the light.
let plant;
function onlyThePlant(ink, t) {
  ink.fillStyle = "#050b09"; ink.fillRect(0, 0, W, H);
  const on = land((t - 11.3) / .16), sway = Math.sin(t * 2) * 6;
  let g = ink.createRadialGradient(840, 420, 20, 840, 520, 780); g.addColorStop(0, "#2d7a62"); g.addColorStop(.5, "#174436"); g.addColorStop(1, "#050b09"); ink.globalAlpha = on; ink.fillStyle = g; ink.fillRect(0, 0, W, H);
  const pop = spring((t - 13.32) / 1);
  if (t > 13.3) stage.says("NO SALE", () => flag(ink, "NO SALE", 840, 486 + 760 * (1 - pop), Math.exp(-(t - 13.3) * 3) * Math.sin((t - 13.3) * 21) * .03, { w: 940, h: 330, size: 214, red: 1 }));
  g = ink.createLinearGradient(0, 850, 0, H); g.addColorStop(0, "#f3e8cd"); g.addColorStop(.2, "#cdb98d"); g.addColorStop(1, "#4c3f28"); ink.fillStyle = g; ink.fillRect(0, 850, W, 300);
  g = ink.createLinearGradient(0, 842, 0, 872); g.addColorStop(0, "#fffdf2"); g.addColorStop(.5, "#8d897b"); g.addColorStop(1, "#dcd7c6"); ink.fillStyle = g; ink.fillRect(0, 842, W, 26);
  const dark = ink.createRadialGradient(840, 900, 100, 840, 900, 1000); dark.addColorStop(0, "rgb(5 11 9 / 0)"); dark.addColorStop(1, "rgb(5 11 9 / .96)"); ink.fillStyle = dark; ink.fillRect(0, 840, W, 300);
  ink.fillStyle = "rgb(20 12 5 / .5)"; ink.filter = "blur(14px)"; ink.beginPath(); ink.ellipse(872, 934, 190, 26, 0, 0, 7); ink.fill(); ink.filter = "none";
  // It hangs its head: every row above the rim bends over and sinks.
  const ill = ease((t - 12.0) / 1.15), S = 1.06, RIM = 365, h = plant.height, w = plant.width, left = 840 - w * S * .55, foot = 950;
  ink.filter = ill > .01 ? `sepia(${.75 * ill}) saturate(${1 - .45 * ill}) brightness(${1 - .16 * ill})` : "none";
  ink.drawImage(plant, 0, RIM, w, h - RIM, left, foot - (h - RIM) * S, w * S, (h - RIM) * S);
  let y = foot - (h - RIM) * S, bend = 0;
  for (let row = RIM - 3; row >= 0; row -= 3) { const u = (RIM - row) / RIM; y -= 3 * S * (1 - ill * (.25 + .5 * u)); bend = ill * 120 * u * u + sway * u * (1 - ill); ink.drawImage(plant, 0, row, w, 3.6, left + bend, y, w * S, 3.8 * S); }
  ink.filter = "none";
  for (const [at, x, y0, turn, src] of [[12.5, 700, 560, 1.2, [62, 82, 170, 180]], [12.8, 1010, 600, -1.6, [345, 155, 135, 130]], [13.05, 780, 520, 2.2, [130, 320, 70, 130]]]) {
    const u = (t - at) / 1; if (u < 0) continue; const fall = Math.min(1, u * 1.15), yy = lerp(y0, 975, fall ** 1.6), a = fall < 1 ? Math.sin(u * 7) * .7 + turn * u : turn * .8;
    ink.save(); ink.filter = "sepia(.7) brightness(.85)"; ink.translate(x + Math.sin(u * 6) * 60 * (1 - fall * .5), yy); ink.rotate(a); ink.scale(1, .55 + .45 * Math.abs(Math.cos(Math.min(u, .87) * 5))); ink.beginPath(); ink.ellipse(0, 0, 58, 26, -.6, 0, 7); ink.fillStyle = "#8a9a4a"; ink.fill(); ink.strokeStyle = "#d3d38c"; ink.lineWidth = 3; ink.beginPath(); ink.moveTo(-46, 32); ink.lineTo(46, -32); ink.stroke(); ink.restore();
  }
  // Its price, on a string.
  const swing = Math.sin((t - 11.4) * 6.5) * .22 * Math.exp(-(t - 11.4) * .9) + .1, tx = 1010, ty = 742;
  ink.save(); ink.translate(tx, ty); ink.rotate(swing); ink.strokeStyle = "#e8dcc0"; ink.lineWidth = 4; ink.beginPath(); ink.moveTo(0, 0); ink.lineTo(0, 46); ink.stroke();
  ink.shadowColor = "rgb(0 0 0 / .5)"; ink.shadowBlur = 20; ink.shadowOffsetY = 10; ink.fillStyle = "#fff6df"; ink.beginPath(); ink.moveTo(-34, 42); ink.lineTo(34, 42); ink.lineTo(172, 96); ink.lineTo(172, 214); ink.lineTo(-172, 214); ink.lineTo(-172, 96); ink.closePath(); ink.fill(); ink.shadowColor = "transparent";
  ink.fillStyle = "#17443a"; ink.beginPath(); ink.arc(0, 62, 9, 0, 7); ink.fill(); ink.fillStyle = RED; ink.font = "72px Rozha"; ink.textAlign = "center"; ink.fillText("$500,000", 0, 182); ink.restore();
  ink.globalAlpha = 1;
}
stage.draw(async (t) => {
  await Promise.all(["100px Rozha", "100px Anton", "700 40px Prime"].map((f) => document.fonts.load(f)));
  plant ??= await picture("assets/pictures/potted-plant-other.webp"); paper ??= await picture("assets/pictures/old-paper.webp");
  for (const ink of [back, front]) { ink.resetTransform(); ink.globalAlpha = 1; ink.clearRect(0, 0, W, H); }
  const hush = t >= 11.24;
  if (hush) onlyThePlant(back, t); else register(back, t);
  receipt(front, t); stamp(front, t);
  const hit = Math.exp(-Math.max(0, t - 6.8) * 9) * (t > 6.8 ? 1 : 0), push = hush ? .05 * land((t - 11.24) / 3) : t > 8.4 ? .10 * ease((t - 8.4) / 2.6) : .03 * t / 8;
  paint({ plate: stage.image("plate"), subject: stage.image("subject"), back: back.canvas, front: front.canvas, frame: stage.frame, zoom: 1 + push + hit * .03, hush: +hush, eye: hush ? [840, 640] : [620, 420], off: [-380, 0], jolt: [hit * 16 * Math.sin(t * 70), hit * 12 * Math.cos(t * 83)] });
});
