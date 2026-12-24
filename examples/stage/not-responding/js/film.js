// ---- The story: change this first ----
// What the message says, from when on, how it looks at you, and its buttons.
const SAYS = [
  { from: 4.5, look: "flat", text: ["Report is not responding.", "Nothing you type is being kept."], buttons: ["Wait", "Close"] },
  { from: 6.5, look: "flat", text: ["Report is still not responding.", "Nor is anything else."], buttons: ["Wait", "Close"] },
  { from: 8.4, look: "flat", text: ["Report cannot be closed.", "It is thinking."], buttons: ["Wait", "Wait"] },
  { from: 14.6, look: "cross", text: ["Please do not do that.", "It leaves marks."], buttons: ["Sorry"] },
  { from: 19.0, look: "cross", text: ["That was your desktop."], buttons: ["Sorry"] },
  { from: 22.0, look: "aside", text: ["That was your desktop.", "It makes a better sky."], buttons: ["OK"] },
  { from: 26.6, look: "up", text: ["Calendar is not responding either.", "It is up, though."], buttons: ["OK"] },
  { from: 31.9, look: "aside", text: ["Is that a hill?"], buttons: ["Yes"] },
  { from: 36.6, look: "aside", text: ["Now it needs a way out."], buttons: ["OK"] },
  { from: 42.0, look: "smile", text: ["So that is what the report was for."], buttons: ["OK"] },
  { from: 45.8, look: "flat", text: ["Report is responding again.", "Do you want to go back to it?"], buttons: ["Later", "Later"] },
];
const TYPED = "To everyone,\n\nAs asked, here is the final version of the\nfinal report. It has the changes from\nMonday, the changes to those changes, and", ALREADY = 104, STUCK = 2.7, KEYS = 4.1;
const GONE = 49.2, LEAVES = 50.6, AWAY = 54.2;
const CLOCK = [[0, "4:52"], [6, "4:53"], [13, "4:54"], [19, "4:55"], [25, "4:56"], [31, "4:57"], [37, "4:58"], [43, "4:59"], [GONE + .4, "5:00"]];

// ---- The machine: 640 by 360 dots, no colour but these ----
const W = 640, H = 360, INK = "#17171f", PAPER = "#fbf8ee", STONE = "#dcd7c8", SHADE = "#a8a392", DESK = "#c9c3b2", DESK2 = "#bdb7a5";
const screen = document.getElementById("screen").getContext("2d");
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true }); g.imageSmoothingEnabled = false; return g; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, smooth = (p) => p * p * (3 - 2 * p);
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const frame = (g, x, y, w, h, c = INK) => { box(g, x, y, w, 1, c); box(g, x, y + h - 1, w, 1, c); box(g, x, y, 1, h, c); box(g, x + w - 1, y, 1, h, c); };
// Letters without grey edges: each set by the browser on whole dots, and then every dot is ink or nothing.
const BIG = "12px Krungthep", SMALL = "9px Geneva", kept = new Map(), steps = new Map(), pen = sheet(8, 8);
const step = (letter, font) => { const key = letter + font; if (!steps.has(key)) { pen.font = font; steps.set(key, Math.round(pen.measureText(letter).width)); } return steps.get(key); };
const wide = (text, font = BIG) => [...text].reduce((w, c) => w + step(c, font), 0);
function print(g, text, x, y, font = BIG, colour = INK) {
  const key = text + font + colour;
  if (!kept.has(key)) {
    const w = wide(text, font) + 6, s = sheet(w, 20); s.font = font; s.fillStyle = colour; let at = 1; for (const c of text) { s.fillText(c, at, 14); at += step(c, font); }
    const d = s.getImageData(0, 0, w, 20); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 118 ? 255 : 0; s.putImageData(d, 0, 0); kept.set(key, s.canvas);
  }
  g.drawImage(kept.get(key), Math.round(x) - 1, Math.round(y) - 14);
}
const picture = (rows, key) => { const g = sheet(Math.max(...rows.map((r) => r.length)), rows.length); rows.forEach((r, y) => [...r].forEach((c, x) => key[c] && box(g, x, y, 1, 1, key[c]))); return g.canvas; };

// ---- Windows ----
const BAR = 15;
function window_(w, h, title, bar, body, line, fill) {
  const g = sheet(w, h);
  box(g, 0, 0, w, h, line); box(g, 1, 1, w - 2, BAR - 2, bar); box(g, 1, BAR, w - 2, h - BAR - 1, body);
  print(g, title, 6, BAR - 4, BIG, PAPER);
  box(g, w - 12, 4, 7, 7, line); box(g, w - 11, 5, 5, 5, PAPER);
  fill?.(g); return g.canvas;
}
const mail = (name, bar, body, line, edge) => window_(196, 74, name, bar, body, edge, (g) => { for (let i = 0; i < 4; i++) { box(g, 8, BAR + 8 + i * 13, 6, 6, line); box(g, 20, BAR + 8 + i * 13, 40 + (i * 37) % 23, 2, line); box(g, 70, BAR + 8 + i * 13, 80 + (i * 53) % 37, 2, line); box(g, 70, BAR + 12 + i * 13, 60 + (i * 29) % 47, 1, line); } });
const table = (w, h, name, bar, body, line, edge) => window_(w, h, name, bar, body, edge, (g) => { for (let y = BAR + 11; y < h - 2; y += 11) box(g, 1, y, w - 2, 1, line); for (let x = 30; x < w; x += 34) box(g, x, BAR, 1, h - BAR - 1, line); });
const WIN = {
  inbox: mail("Inbox", "#2f56c8", "#5b8bea", "#2f56c8", "#1d357f"), sent: mail("Sent", "#4f86e6", "#86b4f3", "#4f86e6", "#2f56c8"),
  drafts: mail("Drafts", "#86b4f3", "#b6d3f5", "#86b4f3", "#4f86e6"), junk: mail("Junk", "#b6d3f5", "#dce9f0", "#b6d3f5", "#86a9d6"),
  calendar: window_(66, 62, "Friday", "#f0562e", "#ffc53a", "#b8321a", (g) => { for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) box(g, 7 + i * 9, BAR + 6 + j * 10, 6, 6, j === 2 && i === 4 ? "#f0562e" : "#ffe08a"); }),
  backup: window_(150, 240, "Backup", "#6b5fb8", "#9d92d6", "#40357f", (g) => { for (let y = BAR + 9; y < 240; y += 9) box(g, 6, y, 70 + (y * 31) % 60, 2, "#8478c6"); }),
  budget: table(170, 220, "Budget", "#3f9a4c", "#a6d86c", "#86c45a", "#256b38"),
  plan: table(170, 200, "Plan", "#1f7a48", "#4fae5a", "#3f9a4c", "#0f4a30"),
  log: window_(180, 190, "Log", "#0f3f38", "#1c6a4a", "#0a2622", (g) => { for (let y = BAR + 8; y < 188; y += 7) box(g, 6, y, 40 + (y * 47) % 110, 1, "#2f8a58"); }),
  poplar: window_(18, 20, "", "#0f3f38", "#1c5f44", "#0a2622"),
};
// The report can be made any size: a page with a title bar and lines of writing.
function report(g, x, y, w, h, live) {
  x = Math.round(x); y = Math.round(y); w = Math.max(3, Math.round(w)); h = Math.max(2, Math.round(h));
  const bar = Math.max(1, Math.round(BAR * w / 330)), line = live || w > 90 ? INK : w > 40 ? "#6d5f4c" : "#b8a98c", rim = w > 12 ? 1 : 0;
  box(g, x, y, w, h, line); box(g, x + rim, y + rim, w - 2 * rim, h - 2 * rim, PAPER); if (w > 24) { box(g, x + 1, y + 1, w - 2, bar, live ? "#3a3a48" : "#cbbfa9"); box(g, x + 1, y + 1 + bar, w - 2, 1, line); }
  if (!live && w > 60) for (let k = 0; k * 7 < h - bar - 8; k++) box(g, x + w * .06, y + h - 6 - k * 7, w * (.5 + .34 * ((k * 7 + w | 0) % 10) / 10), 1, "#cbbfa9");
}

// ---- What the message window looks like, and its face ----
const DW = 304, DH = 92;
function face(g, x, y, look) {
  box(g, x + 2, y, 32, 36, INK); box(g, x, y + 2, 36, 32, INK); box(g, x + 2, y + 2, 32, 32, look === "smile" ? "#ffd552" : STONE); box(g, x + 2, y + 2, 32, 5, look === "smile" ? "#f0562e" : "#2f56c8");
  const eye = (ex, ey) => { if (look === "smile") { box(g, ex, ey + 1, 1, 2, INK); box(g, ex + 1, ey, 2, 1, INK); box(g, ex + 3, ey + 1, 1, 2, INK); } else { box(g, ex, ey, 4, 5, INK); const [a, b] = { flat: [1, 1], cross: [1, 2], aside: [0, 0], up: [2, 0] }[look]; box(g, ex + a, ey + b, 1, 1, PAPER); } };
  const up = look === "up" ? -2 : 0, side = look === "aside" ? -2 : look === "up" ? 2 : 0; eye(x + 9 + side, y + 13 + up); eye(x + 23 + side, y + 13 + up);
  if (look === "cross") { box(g, x + 8, y + 10, 3, 1, INK); box(g, x + 11, y + 11, 2, 1, INK); box(g, x + 25, y + 10, 3, 1, INK); box(g, x + 23, y + 11, 2, 1, INK); }
  if (look === "flat") box(g, x + 12, y + 26, 12, 1, INK);
  if (look === "cross") { box(g, x + 13, y + 25, 10, 1, INK); box(g, x + 11, y + 26, 2, 1, INK); box(g, x + 23, y + 26, 2, 1, INK); }
  if (look === "aside") { box(g, x + 11, y + 26, 8, 1, INK); box(g, x + 19, y + 25, 3, 1, INK); }
  if (look === "up") { box(g, x + 16, y + 24, 5, 1, INK); box(g, x + 15, y + 25, 1, 3, INK); box(g, x + 21, y + 25, 1, 3, INK); box(g, x + 16, y + 28, 5, 1, INK); }
  if (look === "smile") { box(g, x + 10, y + 23, 1, 2, INK); box(g, x + 11, y + 25, 2, 1, INK); box(g, x + 13, y + 26, 10, 1, INK); box(g, x + 23, y + 25, 2, 1, INK); box(g, x + 25, y + 23, 1, 2, INK); }
}
const spot = (n, count) => ({ x: DW - 12 - (count - n) * 66, y: DH - 27, w: 58, h: 19 });
function message(g, x, y, said, down, bare) {
  if (!bare) box(g, x + 2, y + 2, DW, DH, INK); box(g, x, y, DW, DH, INK); box(g, x + 1, y + 1, DW - 2, BAR - 2, "#2f56c8"); box(g, x + 1, y + BAR, DW - 2, DH - BAR - 1, STONE); box(g, x + 1, y + BAR, DW - 2, 1, PAPER);
  print(g, "Message", x + 6, y + BAR - 4, BIG, PAPER);
  if (!said) return;
  face(g, x + 13, y + 24, said.look);
  if (!bare) said.text.forEach((line, i) => stage.says(line, () => print(g, line, x + 62, y + 36 + i * 17)));
  else said.text.forEach((line, i) => print(g, line, x + 62, y + 36 + i * 17));
  said.buttons.forEach((name, i) => { const b = spot(i, said.buttons.length), on = down === i; box(g, x + b.x + 1, y + b.y, b.w - 2, b.h, INK); box(g, x + b.x, y + b.y + 1, b.w, b.h - 2, INK); box(g, x + b.x + 1, y + b.y + 1, b.w - 2, b.h - 2, on ? INK : PAPER); if (!on) { box(g, x + b.x + 2, y + b.y + b.h - 3, b.w - 4, 1, SHADE); } print(g, name, x + b.x + (b.w - wide(name)) / 2, y + b.y + 14, BIG, on ? PAPER : INK); });
}

// ---- The drawing: each stroke drags one dead window along a path ----
// from, to: seconds. path: where its top left corner is, for p from 0 to 1. A copy stays behind at every frame.
const curve = (list) => (p) => { const x = p * (list.length - 1), i = Math.min(list.length - 2, Math.floor(x)), f = x - i, at = (k) => list[clamp(k, 0, list.length - 1)]; return [0, 1].map((c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); }); };
const HOME = [168, 128], REST = [322, 254];
const SUN = [438, 60];
const crest = (list) => { const c = curve(list); return (p) => c(p); };
// The road: how wide it is and where, from under our feet to the horizon.
const ROAD = (p) => { const far = 1 - (1 - p) ** 2.1, w = mix(250, 5, far ** .82), y = mix(352, 176, far), x = 200 + Math.cos(far * 5) * 84 * (1 - far) ** .75 + far * 76; return { x: x - w / 2, y: y - w * .16, w, h: w * .32 + 2, mid: x, foot: y + w * .1 }; };
const STROKES = [
  { win: "message", from: 11.3, to: 11.75, path: curve([HOME, [248, 108], [318, 96]]), ease: smooth },
  { win: "message", from: 12.5, to: 14.3, path: curve([[318, 96], [330, 170], [230, 220], [90, 190], [40, 90], [140, 40], [260, 90], [300, 200], REST]), ease: smooth },
  { win: "inbox", from: 16.4, to: 17.5, path: curve([[430, 40], [470, 16], [300, 13], [100, 15], [-40, 14]]) },
  { win: "sent", from: 17.5, to: 18.6, path: curve([[-40, 50], [120, 54], [330, 50], [500, 53]]) },
  { win: "drafts", from: 18.6, to: 19.8, path: curve([[500, 92], [300, 90], [100, 94], [-40, 91]]) },
  { win: "junk", from: 19.8, to: 21.0, path: curve([[-40, 130], [120, 134], [330, 130], [500, 133]]) },
  { win: "calendar", from: 23.2, to: 26.2, path: (p) => { const r = 46 * (1 - p ** 3), a = p * 19 - 1.5; return [SUN[0] + Math.cos(a) * r, SUN[1] + Math.sin(a) * r]; } },
  { win: "backup", from: 28.0, to: 29.9, path: curve([[-90, 168], [-10, 150], [54, 112], [120, 150], [176, 138], [240, 98], [310, 152], [380, 160], [440, 128], [520, 164], [640, 172]]) },
  { win: "budget", from: 30.1, to: 31.7, path: curve([[640, 176], [520, 182], [380, 196], [260, 180], [140, 172], [0, 196], [-150, 206]]) },
  { win: "plan", from: 33.2, to: 34.8, path: curve([[-150, 186], [-20, 198], [120, 226], [280, 238], [420, 214], [560, 196], [660, 206]]) },
  { win: "poplar", from: 34.95, to: 35.15, path: (p) => [508, 216 - 52 * p] }, { win: "poplar", from: 35.2, to: 35.38, path: (p) => [530, 214 - 44 * p] }, { win: "poplar", from: 35.43, to: 35.65, path: (p) => [551, 212 - 60 * p] },
  { win: "log", from: 35.8, to: 36.5, path: curve([[660, 296], [500, 284], [330, 296], [120, 312], [-60, 288], [-170, 282]]) },
  { win: "report", from: 38.0, to: 41.3, every: 4, path: ROAD, ease: (p) => p },
];
const BIRDS = [[96, 74], [112, 66], [128, 60], [146, 66], [160, 76]], FLOCK = 43.6;
const FPS = 60, at = (s) => Math.round(s * FPS);

// Everything that stays: drawn copy by copy. Going on is quick, going back starts again.
const work = sheet(W, H); let done = -1;
function desktop(g) {
  box(g, 0, 0, W, H, DESK); g.fillStyle = DESK2; for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2 * 2; x < W; x += 4) g.fillRect(x, y, 1, 1);
  ["Final", "Final 2", "Final old", "New final"].forEach((name, i) => { const x = 582, y = 40 + i * 58; box(g, x, y + 4, 30, 20, INK); box(g, x, y, 13, 5, INK); box(g, x + 1, y + 5, 28, 18, "#ffd552"); box(g, x + 1, y + 1, 11, 4, "#ffd552"); box(g, x + 1, y + 5, 28, 1, PAPER); const w = wide(name, SMALL); box(g, x + 14 - w / 2, y + 27, w + 4, 11, DESK); print(g, name, x + 16 - w / 2, y + 36, SMALL); });
  g.drawImage(WIN.backup, 0, 0, 150, 90, 404, 238, 150, 90); box(g, 404, 327, 150, 1, "#40357f");
  g.drawImage(WIN.budget, 0, 0, 170, 110, 330, 200, 170, 110); box(g, 330, 309, 170, 1, "#256b38");
  g.drawImage(WIN.junk, 382, 82); g.drawImage(WIN.drafts, 370, 68); g.drawImage(WIN.sent, 358, 54); g.drawImage(WIN.inbox, 346, 40); g.drawImage(WIN.calendar, 484, 172);
  page(g, 0);
}
// The open report, with what had got into it.
function page(g, t) {
  report(g, 34, 46, 330, 226, true); print(g, "Report, final final 2", 40, 57, BIG, PAPER);
  box(g, 34 + 318, 50, 7, 7, INK); box(g, 34 + 319, 51, 5, 5, PAPER);
  const n = Math.min(TYPED.length, ALREADY + Math.floor(clamp(t / STUCK) * (TYPED.length - ALREADY + .99))), lines = TYPED.slice(0, n).split("\n");
  lines.forEach((line, i) => stage.says(line || " ", () => line && print(g, line, 52, 88 + i * 18)));
  if (t < STUCK || t < 3.6 && Math.floor(t * 2) % 2 || t >= 3.6) box(g, 53 + wide(lines.at(-1)), 77 + (lines.length - 1) * 18, 1, 14, INK);
}
function copy(g, stroke, f) {
  if (stroke.every && f % stroke.every && f < at(stroke.to)) return;
  const total = at(stroke.to) - at(stroke.from), p = (stroke.ease ?? ((x) => mix(x, smooth(x), .5)))(clamp((f - at(stroke.from)) / total));
  const where = stroke.path(p);
  if (stroke.win === "report") return report(g, where.x, where.y, where.w, where.h);
  if (stroke.win === "message") return message(g, Math.round(where[0]), Math.round(where[1]), null, -1, true);
  g.drawImage(WIN[stroke.win], Math.round(where[0]), Math.round(where[1]));
}
function upTo(f) {
  if (f < done || done < 0) { desktop(work); page(work, 9); done = 0; }
  for (let k = done + 1; k <= f; k++) {
    for (const s of STROKES) if (k >= at(s.from) && k <= at(s.to)) copy(work, s, k);
    BIRDS.forEach(([x, y], i) => { if (k === at(FLOCK + i * .14)) work.drawImage(ARROW, x, y); });
  }
  done = f;
}

// ---- The pointer ----
// An arrow of any height, cut on whole dots, with a pale line round it.
const arrows = new Map();
function arrow(high) {
  high = Math.max(2, Math.round(high)); if (arrows.has(high)) return arrows.get(high);
  const k = high / 17, shape = new Path2D(), pts = [[0, 0], [0, 15], [3.4, 11.9], [5.6, 17], [8.3, 15.8], [6.1, 10.8], [10.6, 10.8]]; pts.forEach(([x, y], i) => shape[i ? "lineTo" : "moveTo"](x * k, y * k)); shape.closePath();
  const w = Math.ceil(11 * k) + 2, h = high + 3, g = sheet(w, h), is = (x, y) => g.isPointInPath(shape, x - .5, y - .5);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (is(x, y)) box(g, x, y, 1, 1, INK); else if (is(x - 1, y) || is(x + 1, y) || is(x, y - 1) || is(x, y + 1) || high > 9 && (is(x - 1, y - 1) || is(x + 1, y + 1) || is(x + 1, y - 1) || is(x - 1, y + 1))) box(g, x, y, 1, 1, PAPER);
  arrows.set(high, g.canvas); return g.canvas;
}
const ARROW = arrow(17);
const KETTLE = [0, 1, 2].map((k) => picture([["....s....s..", ".....s...s..", "....s...s..."][k], ["...s....s...", "....s...s...", ".....s..s..."][k], "............", ".....XXXX...", "...XX....XX.", "..X..XXXX..X", "X.XXXooooXXX", "XXXooooooooX", ".XXooooooooX", "..XooooooooX", "..XooooooooX", "...XXXXXXXX."], { X: INK, o: "#f0562e", s: INK }));
const grab = { message: [90, 7], calendar: [30, 7], poplar: [8, 6], report: null };
const hold = (s, p) => { const w = s.path(p); return s.win === "report" ? [w.mid, w.y + 2] : [w[0] + (grab[s.win] ?? [80, 7])[0], w[1] + (grab[s.win] ?? [80, 7])[1]]; };
const button = (n, i, [x, y] = HOME) => { const b = spot(i, SAYS[n].buttons.length); return [x + b.x + b.w / 2 + 4, y + b.y + 9]; };
// Presses, in seconds: which button, or null where there is nothing to press.
const CLICKS = [[5.9, button(0, 0), 0], [7.8, button(1, 1), 1], [9.7, button(2, 0), 0], [10.3, button(2, 1), 1], [48.9, button(10, 0, REST), 0]];
const STOPS = [[0, [300, 190]], [4.7, [300, 190]], ...CLICKS.slice(0, 4).flatMap(([s, p]) => [[s - .15, p], [s + .2, p]]), ...STROKES.flatMap((s) => [[s.from, hold(s, 0)], [s.to, hold(s, 1)]]), ...BIRDS.flatMap(([x, y], i) => [[FLOCK + i * .14, [x, y]]]), [44.6, [230, 120]], [46.6, [230, 120]], [48.6, button(10, 0, REST)], [49.4, button(10, 0, REST)], [LEAVES, [ROAD(0).mid + 10, 340]]];
function pointer(t) {
  const s = STROKES.find((s) => t >= s.from && t <= s.to);
  if (s) return hold(s, (s.ease ?? ((x) => mix(x, smooth(x), .5)))((t - s.from) / (s.to - s.from)));
  const n = STOPS.findIndex(([a]) => a > t); if (n < 0) return STOPS.at(-1)[1];
  if (n === 0) return STOPS[0][1]; const [a, from] = STOPS[n - 1], [b, to] = STOPS[n], long = Math.min(b - a, .25 + Math.hypot(to[0] - from[0], to[1] - from[1]) / 620), p = clamp((t - (b - long)) / long), e = 1 - (1 - smooth(p)) ** 1.5;
  const bend = Math.sin(e * 3.1416) * Math.hypot(to[0] - from[0], to[1] - from[1]) * .07; return [mix(from[0], to[0], e) + bend * .4, mix(from[1], to[1], e) - bend];
}

function draw(t) {
  const f = Math.round(t * FPS); t = f / FPS;
  const g = screen; upTo(f); g.imageSmoothingEnabled = false; g.drawImage(work.canvas, 0, 0);
  if (t < 4.5) page(g, t);
  // The live message is always on top; what is under it is already painted.
  const n = SAYS.findLastIndex((s) => t >= s.from), pressed = CLICKS.find(([s]) => t >= s && t < s + .13);
  if (n >= 0 && t < GONE) {
    const s = STROKES.slice(0, 2).findLast((s) => t >= s.from), place = !s ? HOME : t >= STROKES[1].to ? REST : s.path(s.ease(clamp((t - s.from) / (s.to - s.from))));
    // While it is dragged it stays blank, as hung windows do; letters that fly by would be flashes.
    message(g, Math.round(place[0]), Math.round(place[1]), s && t < s.to ? null : SAYS[n], pressed ? pressed[2] : -1);
  }
  // The menu bar never goes under.
  box(g, 0, 0, W, 14, PAPER); box(g, 0, 14, W, 1, INK); ["Desk", "File", "Edit", "View", "Help"].reduce((x, name, i) => { print(g, name, x, 11, BIG); return x + wide(name) + 16; }, 12);
  const time = CLOCK.findLast(([s]) => t >= s)[1]; stage.says(time, () => print(g, time, W - 10 - wide(time), 11, BIG));
  // The pointer; at the end it goes up the road, smaller and smaller, and is over the hill.
  if (t >= LEAVES) {
    const p = clamp((t - LEAVES) / (AWAY - LEAVES)); if (p >= 1) return;
    const r = ROAD(p), size = clamp((r.w / 210) ** .6, .28, 1.15), step = Math.abs(Math.sin(p * 40)) * 4 * size, a = arrow(17 * size);
    g.drawImage(a, Math.round(r.mid - a.width / 2), Math.round(r.foot - a.height - step)); return;
  }
  const [x, y] = pointer(t), waits = t > 3.4 && t < 4.9 || t > 6 && t < 6.5 || t > 7.95 && t < 8.4 || t > 9.85 && t < 10.15;
  if (waits) g.drawImage(KETTLE[Math.floor(t * 6) % 3], Math.round(x), Math.round(y)); else g.drawImage(ARROW, Math.round(x), Math.round(y));
}
stage.draw(draw);
