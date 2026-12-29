// A world of 180 by 320 squares. Everything is drawn from whole squares, so nothing is ever soft.
const game = document.getElementById("game"), G = game.getContext("2d", { willReadFrequently: true }), W = 180, H = 320;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), I = Math.floor, rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - I(x); };
const box = (x, y, w, h, c) => { G.fillStyle = c; G.fillRect(I(x), I(y), I(w), I(h)); };
const oval = (x, y, rx, ry, c) => { G.fillStyle = c; for (let j = -I(ry); j <= ry; j++) { const w = I(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2)) + .5); if (w > 0) G.fillRect(I(x) - w, I(y) + j, w * 2, 1); } };
/** A picture from rows of letters, each a colour of `pal`; a dot is nothing. */
const sprite = (rows, pal, x, y, { flip = false, k = 1 } = {}) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) box(x + (flip ? r.length - 1 - i : i) * k, y + j * k, k, k, pal[c]); }));
const pad = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); pad.canvas.width = 180; pad.canvas.height = 40;
/** Letters with hard edges: eight squares high, or 16 with k = 2. */
function text(s, x, y, c, k = 1) {
  const w = s.length * 8 + 2; pad.clearRect(0, 0, 180, 40); pad.font = "8px Press"; pad.textBaseline = "top"; pad.fillStyle = "#fff"; pad.fillText(s, 0, 2);
  const d = pad.getImageData(0, 0, Math.min(180, w), 14).data, m = Math.min(180, w); G.fillStyle = c;
  for (let j = 0; j < 14; j++) for (let i = 0; i < m; i++) if (d[(j * m + i) * 4 + 3] > 120) G.fillRect(I(x) + i * k, I(y) + (j - 2) * k, k, k);
}
const middle = (s, y, c, k = 1) => text(s, 90 - s.length * 4 * k, y, c, k);
function frame(x, y, w, h, fill = "#14102e", line = "#f4f1de") { box(x + 1, y, w - 2, h, line); box(x, y + 1, w, h - 2, line); box(x + 2, y + 2, w - 4, h - 4, "#5b4b8a"); box(x + 3, y + 3, w - 6, h - 6, fill); }

const GIRL = { k: "#2b1a2f", h: "#7a2e1d", r: "#ff5a5f", s: "#ffd6b0", e: "#1b1330", y: "#ffd23f", d: "#e0a020", w: "#f4f1de", b: "#3a5fd0" };
const HEAD = ["....rr..rr......", "....rrrrrr......", "...hhrrrrhhh....", "..hhhhhhhhhhh...", ".hhhhhhhhhhhhh..", ".hhhhsssssshhh..", ".hhhsssssssshh..", ".hhhsesssseshh..", ".hhhsesssseshh..", ".hhhssssssssh...", "..hhhssrrsshh...", "...hhhsssshh....", "....yyyyyyy....."];
const BODY = ["...yyyyyyyyy....", "..yyyydyyyyyy...", "..syyydyyyyys...", "..syyydyyyyys...", "...yyydyyyyy....", "..yyyyyyyyyyy...", "..yyyyyyyyyyy..."];
const LEGS = [["....ww...ww.....", "....bb...bb.....", "....bbb..bbb...."], ["...ww.....ww....", "..bb.......bb...", "..bbb......bbb.."], [".....ww.ww......", ".....bb.bb......", ".....bbbbbb....."]];
const girl = (x, y, step = 0, flip = false) => { const up = step % 2; oval(x + 8, y + 24, 8, 2, "#0b082066"); sprite([...HEAD, ...BODY], GIRL, x, y - up, { flip }); sprite(LEGS[step % 4 === 0 || step % 4 === 2 ? 0 : step % 4 === 1 ? 1 : 2], GIRL, x, y + 20, { flip }); };

const FUR = "#ff9a3c", STRIPE = "#c8501f", EYE = "#c9ff5e";
/** The cat's grin, on its own, so that it can stay when the cat has gone. */
function grin(x, y, w, open = 0) {
  for (let i = 0; i <= w; i++) { const u = i / w * 2 - 1, top = I(w * .2 * u * u * -1), h = Math.max(1, I(w * .24 * (1 - u * u)) + 2 + open); box(x + i, y + top, 1, h, "#2b0f22"); if (h > 3) { box(x + i, y + top + 1, 1, h - 2, "#fffbe8"); if (i % Math.max(3, I(w / 9)) === 0) box(x + i, y + top + 1, 1, h - 2, "#b9a7c9"); if (open) box(x + i, y + top + I(h / 2), 1, open, "#6b1730"); } }
}
/** Shown square by square: 0 is gone, 1 is all there. */
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function appear(k, x, y, w, h, draw) {
  if (k <= 0) return; if (k >= 1) return draw();
  const under = G.getImageData(x, y, w, h); draw(); const now = G.getImageData(x, y, w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((DITHER[(j % 4) * 4 + i % 4] + .5) / 16 > k) for (let c = 0; c < 4; c++) now.data[(j * w + i) * 4 + c] = under.data[(j * w + i) * 4 + c];
  G.putImageData(now, x, y);
}
function catOnBranch(x, y, t, k, talk) {
  const tail = I(Math.sin(t * 2.2) * 3);
  appear(k, x - 4, y - 24, 66, 60, () => {
    for (let i = 0; i < 24; i++) box(x + 46 + I(Math.sin(i / 5 + t * 2) * 2 + tail * i / 24), y + 6 + i, 4, 1, I(i / 4) % 2 ? STRIPE : FUR);
    oval(x + 34, y + 2, 20, 8, FUR); for (let i = 0; i < 5; i++) box(x + 24 + i * 6, y - 5, 2, 9, STRIPE); box(x + 22, y + 8, 5, 5, FUR); box(x + 40, y + 8, 5, 5, FUR);
    for (const s of [0, 1]) { for (let i = 0; i < 6; i++) box(s ? x + 23 - i : x + 1, y - 21 + i, i + 1, 1, STRIPE); }
    oval(x + 12, y - 5, 13, 11, FUR); box(x + 11, y - 16, 2, 5, STRIPE); box(x + 7, y - 15, 2, 3, STRIPE); box(x + 15, y - 15, 2, 3, STRIPE);
  });
  if (k > -1) { const blink = (t % 3.1) < .12; for (const s of [4, 15]) { box(x + s, y - 10, 5, blink ? 1 : 5, EYE); if (!blink) box(x + s + 2, y - 9, 1, 4, "#1b1330"); } if (k > .5) box(x + 11, y - 4, 2, 1, "#ff6f91"); grin(x + 2, y - 1, 20, talk); }
}
/** Faces for the box below: 40 by 40. */
function face(who, x, y, t, talk) {
  box(x, y, 40, 40, who === "cat" ? "#3b2a6b" : "#2f7a6b"); for (let j = 0; j < 40; j += 4) for (let i = (j / 4) % 2 * 4; i < 40; i += 8) box(x + i, y + j, 4, 4, who === "cat" ? "#46347d" : "#378877");
  const blink = (t % 2.7) < .12;
  if (who === "cat") {
    for (const s of [0, 1]) for (let i = 0; i < 10; i++) box(s ? x + 35 - i : x + 4, y + 1 + i, i + 1, 1, STRIPE);
    oval(x + 20, y + 23, 18, 15, FUR); for (const i of [14, 19, 24]) box(x + i, y + 8, 2, i === 19 ? 7 : 5, STRIPE); for (const s of [2, 34]) { box(x + s, y + 21, 4, 2, STRIPE); box(x + s, y + 26, 4, 2, STRIPE); }
    for (const s of [8, 24]) { oval(x + s + 4, y + 18, 4, blink ? 0 : 4, EYE); if (!blink) box(x + s + 3, y + 15, 2, 7, "#1b1330"); } box(x + 18, y + 23, 4, 2, "#ff6f91"); grin(x + 6, y + 27, 28, talk * 2);
  } else {
    oval(x + 20, y + 21, 17, 17, "#7a2e1d"); box(x + 3, y + 21, 34, 19, "#7a2e1d"); oval(x + 20, y + 23, 12, 12, "#ffd6b0"); box(x + 8, y + 10, 24, 6, "#7a2e1d"); for (let i = 0; i < 6; i++) box(x + 8 + i * 4, y + 15, 3, 2 - (i % 2), "#7a2e1d");
    box(x + 10, y + 2, 7, 7, "#ff5a5f"); box(x + 23, y + 2, 7, 7, "#ff5a5f"); box(x + 17, y + 4, 6, 4, "#c93a48");
    for (const s of [13, 24]) { box(x + s, y + 21, 3, blink ? 1 : 5, "#1b1330"); if (!blink) box(x + s, y + 21, 1, 2, "#fff"); box(x + s - 1, y + 28, 4, 2, "#ff9e9e"); } if (talk) { box(x + 17, y + 30, 6, 4, "#8c2434"); } else box(x + 18, y + 31, 4, 1, "#8c2434");
    box(x + 6, y + 36, 28, 4, "#ffd23f");
  }
}
function tree(x, y, h, c, d) { box(x - 3, y - h * .3, 6, h * .3, "#2a1c3a"); for (let i = 0; i < 3; i++) { oval(x, y - h * (.35 + i * .2), h * (.3 - i * .07), h * .16, i % 2 ? c : d); } }
/** The wood. `walk` moves it past, each row at its own speed; `hour` 0 night, 1 day. */
function wood(t, walk, hour, eyes) {
  const S = hour > .5 ? ["#5cc8d8", "#7ed9d4", "#b4ecc8", "#e8f7c0"] : ["#130d33", "#1d1550", "#2c1f6b", "#43308a"];
  S.forEach((c, i) => box(0, 14 + i * 34, W, 36, c)); for (let i = 1; i < 4; i++) for (let x = 0; x < W; x += 2) box(x + i % 2, 13 + i * 34, 1, 1, S[i]);
  if (hour <= .5) for (let i = 0; i < 46; i++) { if (rnd(i + 90) + Math.sin(t * 2 + i * 2) * .2 > .35) box(rnd(i) * W, 16 + rnd(i + 40) * 90, 1, 1, i % 5 ? "#cfc6ff" : "#ffe9a0"); }
  oval(34, 44, 12, 12, hour > .5 ? "#fff3a0" : "#f4f1de"); if (hour <= .5) { oval(39, 41, 10, 10, S[0]); }
  const D = hour > .5 ? ["#4fa58a", "#3d8f78", "#2f7a5b", "#256648"] : ["#2c2766", "#241f58", "#1f3b58", "#18304a"];
  for (let i = 0; i < 9; i++) tree(((i * 27 - walk * .25) % 243 + 243) % 243 - 24, 156, 74 + rnd(i) * 26, D[0], D[1]);
  for (let i = 0; i < 7; i++) tree(((i * 38 - walk * .55) % 266 + 266) % 266 - 38, 172, 84 + rnd(i + 9) * 40, D[2], D[3]);
  if (eyes > 0) for (let i = 0; i < 18; i++) { if (rnd(i + 3) > eyes) continue; const x = 6 + rnd(i * 3) * 164, y = 88 + rnd(i * 7 + 1) * 74, b = (t * .7 + rnd(i)) % 1 < .06; const c = ["#c9ff5e", "#ffe14d", "#ff8fb1", "#8ff0ff"][i % 4]; box(x, y, 4, b ? 1 : 4, c); box(x + 7, y, 4, b ? 1 : 4, c); if (!b) { box(x + 2, y + 1, 1, 2, "#0b0820"); box(x + 9, y + 1, 1, 2, "#0b0820"); } }
  const E = hour > .5 ? ["#79c95a", "#5fae48", "#e9cf8f", "#cfae6a"] : ["#2f6b4f", "#245540", "#8a6f8f", "#6b5478"];
  box(0, 170, W, 48, E[0]); for (let x = 0; x < W + 8; x += 4) { const X = ((x - walk) % 184 + 184) % 184 - 2; box(X, 168 + (I(x / 4) % 3 === 0 ? 0 : 1), 3, 3, E[0]); if (rnd(x) > .55) box(X, 176 + rnd(x + 5) * 6, 2, 2, E[1]); }
  box(0, 186, W, 22, E[2]); for (let i = 0; i < 26; i++) { const X = ((rnd(i) * 200 - walk) % 200 + 200) % 200 - 6; box(X, 187 + rnd(i + 70) * 19, 4, 1, E[3]); } box(0, 185, W, 1, E[1]); box(0, 208, W, 10, E[1]);
  for (let i = 0; i < 5; i++) { const X = ((i * 47 + 20 - walk) % 235 + 235) % 235 - 20; box(X + 3, 176, 4, 7, "#fff3dc"); oval(X + 5, 175, 7, 4, "#e8455a"); box(X + 2, 172, 2, 2, "#fff"); box(X + 7, 174, 2, 2, "#fff"); if (eyes > .3) { box(X + 3, 178, 1, 2, "#1b1330"); box(X + 6, 178, 1, 2, "#1b1330"); } }
}
function post(x, spin, labels, t) {
  box(x, 118, 4, 74, "#6b4226"); box(x + 1, 118, 1, 74, "#a0693c");
  labels.forEach((s, i) => { const q = spin ? Math.cos(t * (9 + i * 2) + i) : 1, w = Math.max(3, I((s.length * 8 + 12) * Math.abs(q))), right = (i % 2 === 0) === (q > 0), y = 122 + i * 15, X = right ? x - 3 : x + 7 - w; box(X, y, w, 12, "#e2b266"); box(X, y + 11, w, 1, "#a0693c"); for (let j = 0; j < 6; j++) { box(right ? X + w + j : X - 1 - j, y + j, 1, 12 - j * 2, "#e2b266"); } if (!spin) text(s, X + 6, y + 3, "#4a2a18"); });
}
