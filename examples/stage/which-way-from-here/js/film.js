// The talk is a scene in an old game: a box types what is said, and the world takes it at its word.
const WRAP = 14, lines = LINES.map(([who, say, cue, from]) => ({ who, say, at: stage.cue(cue, from) }));
lines.forEach((l, i) => { l.end = i + 1 < lines.length ? lines[i + 1].at : stage.duration; const W = stage.words.filter((w) => w.start >= l.at - .02 && w.start < l.end - .02); l.last = W.at(-1).end;
  // Each written word appears when it is said. Where the counts differ, they are spread.
  const said = l.say.split(" "); l.rows = [[]]; let n = 0; said.forEach((s, j) => { const len = l.rows.at(-1).reduce((a, w) => a + w.s.length + 1, 0); if (len + s.length > WRAP) l.rows.push([]); const w = W[Math.min(W.length - 1, Math.round(j * (W.length - 1) / Math.max(1, said.length - 1)))]; l.rows.at(-1).push({ s, at: said.length === W.length ? W[j].start : w.start }); }); });
const [ASK, WHERE, CARE, MATTER, LONG, SURE, SORT, ALL, BUT, HELP, WE, IM, YOU] = lines.map((l) => l.at), WALK = stage.cue("only walk", SURE);
function menu(x, y, rows, at) { const w = Math.max(...rows.map((r) => r.length)) * 8 + 24; frame(x, y, w, rows.length * 14 + 10); rows.forEach((r, i) => { text(r, x + 17, y + 8 + i * 14, i === at ? "#ffd23f" : "#f4f1de"); if (i === at) for (let j = 0; j < 4; j++) box(x + 8 + j, y + 8 + i * 14 + j, 1, 7 - j * 2, "#ffd23f"); }); }
function toast(t, at, a, b, end = 2.2) { const u = t - at; if (u < 0 || u > end) return; const y = I(-26 + 46 * Math.min(1, u * 5) - 46 * clamp((u - end + .2) * 5)); const w = Math.max(a.length, b.length) * 8 + 16; frame(90 - I(w / 2), y, w, 30, "#7a2348"); middle(a, y + 6, "#ffd23f"); middle(b, y + 17, "#fff"); }

await document.fonts.load("8px Press");
stage.draw((t) => {
  G.setTransform(1, 0, 0, 1, 0, 0); G.imageSmoothingEnabled = false; box(0, 0, W, H, "#0b0820");
  const line = lines.findLast((l) => t >= l.at - .001) ?? lines[0], loud = stage.words.some((w) => t >= w.start && t < w.end), talk = loud && I(t * 9) % 2 ? 1 : 0;
  const walking = t > WALK && t < SORT - .15, walk = clamp((t - WALK) / (SORT - .15 - WALK)) * 620, hour = walking && I((t - WALK) / .62) % 2 ? 1 : 0;
  const close = t >= HELP - .05 && t < IM - .05, eyes = t < ALL ? 0 : clamp((t - ALL) * 1.4);
  if (close) {                                                              // the cat fills the screen
    for (let j = 14; j < 218; j += 8) for (let i = 0; i < W; i += 8) box(i, j, 8, 8, ((i + j) / 8 + I(t * 4)) % 2 ? "#3b2a6b" : "#46347d");
    G.save(); const k = t < WE - .03 ? 3 : 4; G.translate(90 - 20 * k, t < WE - .03 ? 60 : 44); G.scale(k, k); const q = document.createElement("canvas"); face2(t, line.who === "cat" ? talk : 0); G.restore();
    if (t >= WE) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .8; const x = 90 + Math.cos(a) * 84, y = 116 + Math.sin(a) * 96; if (y > 18 && y < 208) { box(x, y, 6, 6, "#c9ff5e"); box(x + 2, y + 2, 2, 2, "#1b1330"); } }
  } else {
    wood(t, walk, hour, eyes);
    const goes = (x) => ((x - walk) % 310 + 310) % 310 - 60, treeX = goes(158 + 60), postX = goes(74 + 60);
    box(treeX - 9, 60, 20, 130, "#4a2c3f"); box(treeX - 6, 60, 3, 130, "#6b4256"); box(treeX - 62, 104, 60, 6, "#4a2c3f"); box(treeX - 62, 104, 60, 1, "#6b4256"); for (const [x, y, r] of [[-20, 52, 22], [6, 44, 26], [24, 60, 20], [-2, 64, 24]]) oval(treeX + x, y, r, r * .7, hour ? "#2f7a5b" : "#1f3b58"); for (const [x, y, r] of [[-14, 46, 13], [10, 38, 15]]) oval(treeX + x, y, r, r * .6, hour ? "#4fa58a" : "#2b5272");
    const all = t >= MATTER && t < SORT; post(postX, t >= WHERE + .5 && t < stage.cue("get to.", WHERE), all ? ["ANY", "ANY", "ANY"] : t >= SORT ? ["MAD", "MADDER", "ALSO MAD"] : t >= WHERE ? ["HERE", "THERE", "WHERE?"] : ["LEFT", "RIGHT", "UP?"], t);
    const there = t < .6 ? 0 : clamp((t - .6) * 1.1); catOnBranch(treeX - 60, 98, t, t >= YOU ? 1 - clamp((t - YOU - .9) * 1.3) : there, line.who === "cat" ? talk : 0);
    const gx = 26, hop = t >= ALL && t < ALL + .5 ? I(Math.sin((t - ALL) / .5 * 3.14) * 12) : 0; girl(gx, 172 - hop, walking ? I(t * 11) : 0);
    if (t >= CARE && t < MATTER) menu(18, 66, ["LEFT", "RIGHT", "DON'T CARE"], Math.min(2, I((t - CARE) * 3.2)));
    if (t >= BUT + 1.2 && t < HELP - .05) menu(26, 60, ["YES", "YES", "YES"], I((t - BUT) * 5) % 3);
    if (walking) { frame(8, 24, 100, 20); text("STEPS " + String(I(clamp((t - WALK) / (SORT - WALK)) ** 2 * 99999)).padStart(5, "0"), 14, 30, "#ffd23f"); }
    if (t >= LONG) toast(t, LONG + .75, "NEW QUEST", "GET SOMEWHERE", 1.35);
    if (t >= IM && t < YOU) { frame(94, 60, 72, 20, "#7a2348"); text("MAD: YES", 98, 66, "#ffd23f"); }
    if (t >= YOU) { const u = t - YOU; if (u > .15) { frame(8, 120, 72, 32, "#7a2348"); text("LEVEL UP", 12, 126, "#ffd23f"); text("MAD +1", 20, 138, "#fff"); for (let i = 0; i < 10; i++) { const a = i * .63, r = (u * 30) % 34; box(34 + Math.cos(a) * r, 184 + Math.sin(a) * r * .8, 2, 2, i % 2 ? "#ffd23f" : "#ff8fb1"); } } }
  }
  box(0, 0, W, 14, "#0b0820"); text(PLACE, 5, 4, "#8f82c9"); const hearts = t >= YOU ? 0 : t >= ALL ? 1 : t >= SORT ? 2 : 3; for (let i = 0; i < 3; i++) sprite([".a.a.", "aaaaa", "aaaaa", ".aaa.", "..a.."], { a: i < hearts ? "#ff5a5f" : "#3b2a6b" }, 150 + i * 8, 4);
  // The box that types.
  const y = 222, big = line.rows.length <= 2 && line.rows.every((r) => r.reduce((a, w) => a + w.s.length + 1, -1) <= 8); frame(3, y, 174, 74); face(line.who, 9, y + 8, t, line.who && loud ? talk : 0); box(8, y + 7, 42, 1, "#f4f1de"); box(8, y + 48, 42, 1, "#f4f1de"); box(8, y + 7, 1, 42, "#f4f1de"); box(49, y + 7, 1, 42, "#f4f1de");
  text(line.who === "cat" ? "CAT" : "ALICE", line.who === "cat" ? 17 : 9, y + 56, line.who === "cat" ? "#ffb35c" : "#7ff0c8");
  line.rows.forEach((r, j) => { let x = 55; r.forEach((w) => { if (t >= w.at - .02) { const n = Math.ceil(clamp((t - w.at + .06) / .14) * w.s.length); text(w.s.slice(0, n).replace("’", "'"), x, y + 8 + j * (line.rows.length > 5 ? 10 : 12), /^[A-Z]{3}/.test(w.s) || /mad/i.test(w.s) ? "#ffd23f" : "#fff"); } x += (w.s.length + 1) * 8; }); });
  if (t > line.last && I(t * 3) % 2) for (let i = 0; i < 4; i++) box(166 + i, y + 64 + i, 8 - i * 2, 1, "#f4f1de");
  middle(SHOW, 303, "#8f82c9");
});
// The same face as in the box, without its background, for the close-up.
function face2(t, talk) { const x = 0, y = 0, blink = (t % 2.7) < .12; const b = (a, c, w, h, k) => { G.fillStyle = k; G.fillRect(a, c, w, h); };
  for (const s of [0, 1]) for (let i = 0; i < 10; i++) b(s ? 35 - i : 4, 1 + i, i + 1, 1, STRIPE);
  oval(20, 23, 18, 15, FUR); for (const i of [14, 19, 24]) b(i, 8, 2, i === 19 ? 7 : 5, STRIPE); for (const s of [2, 34]) { b(s, 21, 4, 2, STRIPE); b(s, 26, 4, 2, STRIPE); }
  for (const s of [8, 24]) { oval(s + 4, 18, 4, blink ? 0 : 4, EYE); if (!blink) b(s + 3, 15, 2, 7, "#1b1330"); } b(18, 23, 4, 2, "#ff6f91"); grin(6, 27, 28, talk * 2); }
