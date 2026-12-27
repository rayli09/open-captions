// ---------------------------------------------------------------- the screens
// Drawn point for point, as they would be on a real panel: the lens comes so close that the points are seen.

const sheet = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
const glass = sheet(...PAGE), g = glass.getContext("2d");
const RED = "#a8342e", UI = "Ui, sans-serif", NAME = "Name, serif";

function say(text, x, y, size, colour, { weight = 500, face = UI, align = "left", space = 0, on = g } = {}) {
  on.font = `${face === NAME ? 400 : weight} ${size}px ${face}`; on.letterSpacing = `${space * size}px`; on.textAlign = align; on.textBaseline = "alphabetic"; on.fillStyle = colour;
  stage.says(text, () => on.fillText(text, x, y)); return on.measureText(text).width;
}
const box = (x, y, w, h, r, colour) => { g.fillStyle = colour; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const rule = (x, y, w, h, colour) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
const fill = (colour) => rule(0, 0, ...PAGE, colour);
const caret = (t, x, y, h, colour, steady) => { if (steady || t % 1 < .56) rule(Math.round(x), y, 3, h, colour); };
const typed = (text, t, from, rate = 17) => text.slice(0, Math.max(0, Math.floor((t - from) * rate)));

// The menu bar, with the time.
function clock(time, unread) {
  fill("#17353a"); const w = g.createLinearGradient(0, 0, 1280, 720); w.addColorStop(0, "#1d454b"); w.addColorStop(1, "#4b3a35"); g.fillStyle = w; g.fillRect(0, 0, 1280, 720);
  rule(0, 330, 1280, 60, "#0f1c1f"); g.strokeStyle = "#b9ccca"; g.lineWidth = 3;
  // charge, waves, magnifier
  g.beginPath(); g.roundRect(478, 349, 44, 22, 6); g.stroke(); box(482, 353, 9, 14, 2, "#e07a5f"); rule(525, 355, 4, 10, "#b9ccca");
  for (const r of [8, 15, 22]) { g.beginPath(); g.arc(566, 371, r, -Math.PI * .75, -Math.PI * .25); g.stroke(); }
  g.beginPath(); g.arc(612, 358, 9, 0, 7); g.moveTo(619, 365); g.lineTo(627, 373); g.stroke();
  say(`Fri 5 Jun  ${time} PM`, 652, 370, 28, "#dfe9e7", { weight: 550 });
}
const WHO = { Dennis: "#d98c3f", Priya: "#5aa39a", Tom: "#8a86c9", Anna: "#c96a6a" };
// A chat. The last message slides in at `from`.
function chat(t, list, { dark = true, from = -9 } = {}) {
  const [bg, card, ink, quiet] = dark ? ["#14292d", "#21403f", "#e6efec", "#8fb0ab"] : ["#cfdcd8", "#eef3f0", "#1c2f30", "#5f7774"]; fill(bg);
  const p = out3(ramp(t, from, .16)); let y = 372 + (1 - p) * 70;
  for (let i = list.length - 1; i >= 0; i--) { const [who, text] = list[i], last = i === list.length - 1; g.globalAlpha = last ? p : 1;
    g.fillStyle = WHO[who] ?? RED; g.beginPath(); g.arc(360, y - 6, 27, 0, 7); g.fill(); say(who[0], 360, y + 5, 30, "#10201f", { weight: 700, align: "center" });
    say(who, 404, y - 22, 22, quiet, { weight: 600 }); g.font = `500 32px ${UI}`; const w = g.measureText(text).width; box(402, y - 12, w + 40, 54, 14, who === "Meanwhile" ? RED : card); say(text, 422, y + 26, 32, who === "Meanwhile" ? "#fff" : ink); g.globalAlpha = 1; y -= 108; }
}
// A folder with one file being renamed. `parts`: [time, name]
function files(t, others, name, { editing = true } = {}) {
  fill("#12262a"); [...others.slice(-3), null].forEach((f, i) => { const y = 196 + i * 66, me = f === null; if (me) box(330, y - 6, 900, 58, 8, "#2b5a5c");
    box(356, y + 6, 30, 36, 5, me ? "#e0a05a" : "#6f8f8b"); rule(362, y + 16, 18, 3, "#12262a"); rule(362, y + 23, 18, 3, "#12262a"); rule(362, y + 30, 11, 3, "#12262a");
    if (me && editing) { g.font = `550 32px ${UI}`; const w = g.measureText(name + ".pptx").width, a = g.measureText(name).width; box(402, y + 1, w + 20, 45, 5, "#0b1719"); say(name, 412, y + 34, 32, "#f1f6f4", { weight: 550 }); say(".pptx", 412 + a, y + 34, 32, "#f1f6f4", { weight: 550 }); caret(0, 412 + a, y + 5, 37, "#e0a05a", true); }
    else say(me ? name + ".pptx" : f, 412, y + 34, 32, me ? "#f1f6f4" : "#93b3ae"); });
}
function numbers(t, rows, mark, value) {
  fill("#d3dfdb"); const X = [250, 470, 660, 850, 1040]; for (let i = 0; i < 12; i++) rule(0, 92 + i * 56, 1280, 2, "#aebfba"); for (const x of X) rule(x, 0, 2, 720, "#aebfba"); rule(0, 0, 1280, 92, "#bccdc8");
  ["2023", "2024", "2025", "2026"].forEach((h, i) => say(h, X[i + 1] - 16, 70, 28, "#38504f", { weight: 650, align: "right" }));
  rows.forEach((r, k) => r.forEach((v, i) => { const x = i ? X[i] - 16 : 24, y = 132 + k * 56, me = mark && mark[0] === k && mark[1] === i; if (me) { box(X[i - 1] + 3, y - 38, X[i] - X[i - 1] - 4, 53, 0, "#f2ded6"); g.strokeStyle = RED; g.lineWidth = 4; g.strokeRect(X[i - 1] + 2, y - 39, X[i] - X[i - 1] - 2, 55); }
    say(me ? value : v, x, y, 28, me ? RED : "#2a3f40", { weight: me ? 700 : 500, align: i ? "right" : "left" }); }));
}
const ROWS = [["New", "1,204", "1,911", "2,480", "3,107"], ["Expansion", "318", "544", "790", "1,122"], ["Churn", "-96", "-140", "-131", "-118"], ["Total", "1,426", "2,315", "3,139", "4,111"], ["Growth", "", "62%", "36%", "31%"], ["Cost", "980", "1,350", "1,610", "1,904"], ["Margin", "31%", "42%", "49%", "54%"], ["Heads", "14", "21", "26", "31"], ["Per head", "102", "110", "121", "133"]];
function chart(p) {
  fill("#132a2e"); for (let i = 0; i < 6; i++) rule(300, 170 + i * 80, 800, 2, "#27484a"); g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = "#e07a5f"; g.beginPath();
  const Y = [330, 300, 318, 262, 280, 236, 250, 214, 330, 452, 520]; Y.forEach((y, i) => { const x = 320 + i * 74; if (i / 10 <= p + .1) { const k = clamp((p - (i - 1) / 10) * 10); const py = i ? mix(Y[i - 1], y, k) : y, px = i ? mix(x - 74, x, k) : x; i ? g.lineTo(px, py) : g.moveTo(px, py); } }); g.stroke();
  say("Sign-ups, this week", 306, 130, 34, "#dfe9e7", { weight: 600 });
}
function inbox(n) {
  fill("#13282c"); box(420, 210, 440, 300, 40, "#1f4346"); g.strokeStyle = "#a9c4bf"; g.lineWidth = 12; g.lineJoin = "round"; g.beginPath(); g.moveTo(470, 270); g.lineTo(640, 390); g.lineTo(810, 270); g.stroke();
  g.font = `700 74px ${UI}`; const w = g.measureText(n).width + 56; box(850 - w / 2, 160, w, 104, 52, "#c9483d"); say(n, 850, 238, 74, "#fff", { weight: 700, align: "center" });
}

// ---------------------------------------------------------------- the quiet ones

const PAPER = "#f1eee8", INK = "#26231f";
const paper = sheet(1920, 1080), flat = paper.getContext("2d");
// The one message. "Meanwhile" turns out to be somebody's name as soon as its comma is there.
const SAID = [["Meanwhile", 0, .080], [",", .84, 0], [" finish the board deck.", 1.32, .070], [" And answer Dennis.", 3.22, .074]];
// Hands are not even: every letter has its own moment, for the eye and for the ear.
const STRUCK = SAID.flatMap(([words, from, each], k) => [...words].map((letter, i) => ({ letter, at: from + i * each + (i ? (Math.sin(i * 12.9 + k * 7) * .5) * each * .7 : 0) })));
function message(t) {
  const c = flat; c.fillStyle = PAPER; c.fillRect(0, 0, 1920, 1080); c.save(); const text = STRUCK.filter((k) => t >= k.at).map((k) => k.letter).join("");
  const size = 74, y = 560; c.font = `450 ${size}px ${UI}`; c.letterSpacing = `${-.015 * size}px`;
  const whole = SAID.map((s) => s[0]).join(""), x = 960 - c.measureText(whole).width / 2; const name = text.slice(0, 9), rest = text.slice(9), w = c.measureText("Meanwhile").width, known = ease(ramp(t, .86, .2));
  if (known > 0) { c.globalAlpha = known; c.fillStyle = "#f0d3cb"; c.beginPath(); c.roundRect(x - 14, y - 67, w + 26, 92, 20); c.fill(); c.globalAlpha = 1; }
  c.textBaseline = "alphabetic"; stage.says(text, () => { c.fillStyle = known > .5 ? RED : INK; c.fillText(name, x, y); c.fillStyle = INK; c.fillText(rest, x + w, y); });
  const typing = SAID.some(([words, from, each]) => t >= from && t < from + words.length * each + .12), end = x + c.measureText(name).width + (rest ? c.measureText(rest).width : 0); if (typing || (t + 10.54) % 1.06 < .56) { c.fillStyle = RED; c.fillRect(end + 5, y - 62, 5, 80); } c.restore(); return paper;
}
// What it did, one line after the other.
const DONE = [["Fixed 3 broken numbers", "4:59"], ["Redrew the sign-ups chart", "5:01"], ["Kept one file: board_deck", "5:02"], ["Sent the deck to the board", "5:04"]];
function work(t) {
  fill("#ece6dc"); say("Meanwhile", 300, 210, 34, RED, { weight: 650 }); say("Board deck", 480, 210, 34, "#8c8376", { weight: 500 });
  DONE.forEach(([what, when], i) => { const p = out3(ramp(t, .2 + i * .42, .3)), y = 288 + i * 76 + (1 - p) * 16; if (p <= 0) return; g.globalAlpha = p; g.fillStyle = "#4f7d5d"; g.beginPath(); g.arc(320, y - 11, 19, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(311, y - 11); g.lineTo(318, y - 4); g.lineTo(330, y - 18); g.stroke();
    say(what, 358, y, 34, "#2b2722"); say(when, 990, y, 28, "#978d7f", { align: "right" }); g.globalAlpha = 1; });
}
const pocket = sheet(390, 844), k = pocket.getContext("2d");
function phone(t) {
  const c = k, l = c.createLinearGradient(0, 0, 390, 844); l.addColorStop(0, "#3c5a63"); l.addColorStop(1, "#c98a66"); c.fillStyle = l; c.fillRect(0, 0, 390, 844);
  say("Friday 5 June", 195, 128, 20, "#fff", { align: "center", on: c, weight: 600 }); say("6:12", 195, 222, 96, "#fff", { align: "center", on: c, weight: 600, space: -.02 });
  const p = out3(ramp(t, .7, .35)); if (p > 0) { c.globalAlpha = p; c.fillStyle = "rgb(250 246 240 / .94)"; const y = 300 + (1 - p) * 40; c.beginPath(); c.roundRect(14, y, 362, 172, 26); c.fill(); c.fillStyle = RED; c.beginPath(); c.roundRect(30, y + 20, 42, 42, 11); c.fill(); say("M", 51, y + 51, 30, "#fff", { on: c, align: "center", face: NAME });
    say("Meanwhile", 84, y + 49, 24, "#2b2722", { on: c, weight: 650 }); say("Deck sent. Dennis is happy.", 30, y + 104, 24.5, "#2b2722", { on: c }); say("Nothing needs you.", 30, y + 142, 24.5, "#2b2722", { on: c, weight: 650 }); c.globalAlpha = 1; }
  return pocket;
}
