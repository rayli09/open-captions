const W = 1080, H = 1920, fps = stage.fps, words = stage.words;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p;
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? 0;

// ---- The conversation: who says what. The words must be those of the recording, in order. ----
const PEOPLE = {
  adish: { yarn: [.88, .85, .76], side: 0, slant: .06, wide: 1.0, size: 58, thick: 6.1 },
  kyle: { yarn: [1.0, .66, .20], side: 1, slant: .30, wide: .90, size: 60, thick: 6.5 },
};
const TALK = [
  ["adish", "Hey everyone, my name is Adish."],
  ["kyle", "My name's Kyle, and we are the founders of Frame AI."],
  ["adish", "So we actually both used to work at Tesla and we always thought the Cybertruck was a pretty cool car."],
  ["adish", "we wanted to actually make a video where we recorded the number of Cybertrucks going by in Palo Alto."],
  ["adish", "And we were just like, why can't AI help us do this?"],
  ["kyle", "Yeah, so software engineers, we both use Cursor to speed up our coding workflow. And we thought, why don't we make Cursor for video editing?"],
  ["kyle", "So immediately I flew out from San Diego to Palo Alto. For the last two weeks, Adish and I have been full-time grinding making this product happen."],
  ["adish", "Yeah."],
  ["adish", "hope you enjoy it. Hell yeah."],
];
// Sound that is no word: a laugh, by both. It becomes loops, each as big as it is loud.
const LAUGH = { who: ["kyle", "adish"], from: 35.86, to: 36.95 };
// Where the recording was cut, the cloth is sewn: a seam, and another colour from there on.
const CUTS = [9.1, 14.1, 33.8];
const CLOTH = [[.011, .040, .165], [.006, .064, .050], [.092, .009, .060], [.011, .040, .165]];

// ---- What the listener's yarn makes of it: SVG paths, drawn without lifting ----
// after: the word it hangs on. Others, by the same yarn, follow the first path.
const TRUCK = ["M46,206 L18,84 L306,4 L600,106 L616,178 L588,206 L578,206 A58,58 0 0 0 462,206 A58,58 0 0 0 578,206 A58,58 0 0 0 462,206 L212,206 A58,58 0 0 0 96,206 A58,58 0 0 0 212,206 A58,58 0 0 0 96,206 L46,206", "M136,88 L306,38 L470,92 L136,88", "M66,176 L92,122 L214,122 L240,176", "M434,176 L460,122 L582,122"];
const PICTURES = [
  { after: "founders", size: [500, 400], paths: ["M430,96 L430,392 L70,392 L70,96 L430,96 L262,34 C246,4 282,4 262,34 L238,34 L70,96", "M112,350 C112,300 150,296 164,284 C132,256 140,196 182,196 C224,196 232,256 200,284 C222,294 246,300 250,346 C254,300 278,294 300,284 C268,256 276,196 318,196 C360,196 368,256 336,284 C350,296 388,300 388,350"], over: 1.5 },
  { after: "Cybertruck", size: [470, 276], scale: .72, tilt: -12, paths: TRUCK, over: 1.1 },
  { after: "recorded", size: [900, 130], paths: [], over: 1, trucks: 3 },
  { after: "why", size: [460, 330], paths: ["TANGLE"], over: 1.3 },
  { after: "use", size: [420, 300], paths: ["M20,290 C70,290 120,262 132,226 L132,20 L132,232 L182,186 L218,272 L262,252 L224,170 L296,166 L132,20", "M330,120 L398,96", "M338,182 L410,182", "M326,240 L392,268"], over: 1 },
  { after: "Cursor", from: 20, size: [620, 370], paths: ["M40,340 L40,40 C40,20 50,12 70,12 L540,12 C560,12 572,22 572,40 L572,250 C572,268 562,278 540,278 L70,278 C50,278 40,268 40,250", "M250,78 L250,214 L372,146 L250,78 L250,120", "M40,340 L572,340"], over: 1.5, pointer: true },
  { after: "flew", size: [680, 330], paths: ["M10,316 C150,322 250,270 296,196 C340,120 262,70 214,122 C166,180 262,250 404,186 L470,150 L396,112 L654,20 L548,226 L470,150 L654,20"], over: 1.9 },
  { after: "weeks,", size: [880, 170], both: true, over: 2.2 },
  { after: "Hell", size: [290, 240], scale: .8, beside: true, paths: ["M112,136 L112,262 L40,262 L40,132 L112,132 C160,118 186,84 190,34 C192,2 240,2 242,42 C244,74 234,98 226,118 L322,118 C358,118 358,164 326,166 C356,168 354,208 322,210 C346,214 340,248 310,250 C328,256 320,284 294,284 L180,284 C152,284 136,268 112,258"], over: .6 },
];

// ---- The hand: one line per letter, in heights of a small x, y up. ----
// A letter starts where the one before ends, low (.15) or, after b o r v w, high (.85).
// "x" first: a new end of yarn. Behind a "/": a short stitch of its own; "*": a knot.
const HAND = {
  a: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,0 .78,.3 .88,.95 .87,.4 1,.04 1.3,.15", b: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.4 .4,0 .74,.2 .78,.65 .55,.92 .75,.8 1.1,.85",
  c: ".12,.5 .42,.98 .74,.8 .42,1 .1,.5 .22,.08 .52,0 .95,.15", d: ".12,.5 .42,.98 .8,.75 .42,1 .1,.5 .2,.08 .5,0 .78,.35 .9,1.4 .92,2.05 .9,1.2 .88,.35 1.02,.03 1.3,.15",
  e: ".35,.35 .66,.72 .45,1 .15,.65 .18,.2 .48,0 .95,.15", f: ".3,.75 .5,1.6 .38,2.08 .22,1.7 .2,.5 .2,-.6 .3,-.98 .45,-.6 .4,-.1 .3,.1 .55,.1 .85,.15",
  g: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,.02 .78,.35 .88,.95 .86,-.4 .66,-.95 .42,-.75 .6,-.3 1.25,.15", h: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.02 .2,.5 .5,.95 .74,.75 .76,.3 .88,.03 1.2,.15",
  i: ".28,.55 .4,1 .38,.4 .5,.03 .85,.15 *.42,1.52", j: ".28,.55 .42,1 .42,-.4 .25,-.95 0,-.75 .2,-.3 .85,.15 *.44,1.52",
  k: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .17,.02 .22,.55 .55,.95 .72,.75 .52,.5 .3,.46 .55,.4 .7,.06 1.05,.15", l: ".3,.75 .5,1.6 .36,2.08 .2,1.6 .18,.3 .35,.02 .75,.15",
  m: ".16,.7 .24,.95 .26,.02 .3,.55 .55,.96 .7,.7 .7,.02 .75,.55 1,.96 1.15,.7 1.16,.25 1.28,.03 1.6,.15", n: ".16,.7 .24,.95 .26,.02 .3,.55 .58,.96 .75,.7 .76,.25 .88,.03 1.2,.15",
  o: ".12,.5 .42,.98 .42,1 .1,.5 .2,.08 .5,0 .82,.3 .8,.75 .5,.98 .75,.8 1.1,.88", p: ".18,.7 .28,1 .28,-.3 .28,-.95 .28,.3 .45,.9 .75,.9 .86,.5 .66,.05 .42,.1 .75,.02 1.15,.15",
  q: ".12,.5 .42,.98 .8,.8 .42,1 .1,.5 .2,.08 .5,.02 .78,.35 .88,.95 .86,-.4 .98,-.95 1.15,-.6 1,-.1 1.35,.15", r: ".16,.7 .22,.95 .25,.02 .28,.5 .5,.93 .74,.9 .95,.82",
  s: ".3,.72 .5,1.05 .55,.7 .72,.3 .55,.02 .22,.08 .5,.02 1,.15", t: ".25,.6 .4,1.65 .4,.5 .5,.04 .85,.15 /.1,1.08 .74,1.12",
  u: ".2,.6 .3,1 .28,.4 .42,.03 .7,.2 .86,1 .85,.4 .98,.03 1.3,.15", v: ".06,.85 .12,1.02 .32,.5 .50,.0 .74,.5 .94,1 1.24,.86",
  w: ".2,.7 .28,1 .26,.4 .42,.02 .66,.25 .74,.9 .74,.4 .9,.02 1.15,.3 1.2,.92 1.5,.85", x: ".2,.8 .3,.97 .5,.5 .7,.03 1.05,.15 /.72,.97 .18,.02",
  y: ".2,.6 .3,1 .28,.4 .44,.03 .7,.2 .86,1 .85,-.4 .66,-.95 .42,-.75 .6,-.3 1.2,.15", z: ".18,.85 .35,.97 .68,.92 .4,.45 .15,.04 .45,.1 .95,.12",
  A: ".12,.05 .35,.7 .8,2 1,1.2 1.15,.05 1.5,.12 /.4,.72 1.08,.72", B: ".22,.02 .22,2 .8,1.9 .82,1.3 .3,1.05 .95,.85 .98,.25 .6,0 .3,.05 .7,0 1.35,.12",
  C: "x .98,1.7 .55,2.02 .12,1 .42,.05 .85,.05 1.25,.15", D: ".22,.02 .22,1.98 .8,1.8 1.12,1 .8,.12 .3,.03 .8,.02 1.4,.12", E: "x .9,1.8 .5,2 .2,1.5 .55,1.08 .15,.55 .45,0 .9,.08 1.2,.15",
  F: "x .25,0 .25,1.96 1.02,1.98 x /.25,1.05 .82,1.05 >1.0", G: "x .95,1.7 .5,2.02 .1,1 .4,.05 .85,.2 .95,.9 .6,.88 .95,.9 .98,.2 1.3,.12", H: ".22,.02 .22,2 .22,1 1,1.05 1,2 1,.3 1.15,.03 1.4,.12",
  I: "x .32,0 .32,1.98 x /.06,1.98 .58,1.98 /.06,.02 .58,.02 >.8", J: "x .75,2 .75,.4 .45,0 .1,.3 x >1", K: ".22,.02 .22,2 .22,.95 .98,1.95 .32,1.05 .9,.12 1.3,.12", L: "x .3,2 .28,.05 .9,.03 1.2,.12",
  M: ".15,.02 .3,2 .75,.6 1.2,2 1.35,.3 1.5,.03 1.75,.12", N: ".2,.02 .22,2 1,.05 1.02,2 x >1.3", O: "x .55,2 .12,1 .55,0 1.08,1 .55,2 .3,1.75 x >1.3", P: "x .25,0 .25,2 .88,1.9 .92,1.2 .28,.95 x >1.02",
  Q: "x .55,2 .12,1 .55,0 1.08,1 .55,2 .3,1.75 x /.7,.5 1.15,-.1 >1.3", R: ".22,.02 .22,2 .85,1.9 .88,1.2 .3,1 .85,.2 1.2,.12", S: "x .95,1.7 .55,2.02 .2,1.6 .55,1.05 .92,.55 .5,0 .1,.3 x >1.15",
  T: "x .56,1.96 .55,.3 .7,.03 1,.12 /.05,1.96 1.1,1.98", U: "x .2,2 .2,.5 .55,0 .95,.4 1,2 1,.3 1.15,.03 1.4,.12", V: "x .1,2 .55,.02 1.05,2 x >1.15", W: "x .1,2 .45,.02 .8,1.6 1.15,.02 1.5,2 x >1.6",
  X: "x .15,2 .95,.1 1.25,.12 /1,2 .1,.02", Y: "x .12,2 .55,1.05 1.02,2 .55,1.05 .5,.02 x >1.05", Z: "x .12,1.95 1,1.98 .1,.05 1,.03 1.25,.12",
  0: "x .5,1.9 .1,1 .5,0 .9,1 .5,1.9 x >1.15", 1: "x .1,1.5 .45,1.9 .45,0 x >.8", 2: "x .1,1.5 .5,1.9 .85,1.4 .1,.02 .95,.02 x >1.15", 3: "x .1,1.75 .5,1.9 .8,1.5 .4,1.05 .85,.5 .45,0 .05,.2 x >1.1", 4: "x .65,1.9 .08,.65 .95,.65 x /.7,1.1 .7,-.05 >1.15",
  5: "x .85,1.9 .22,1.9 .15,1.1 .6,1.15 .85,.6 .5,0 .08,.15 x >1.1", 6: "x .8,1.85 .25,1.1 .15,.4 .5,0 .85,.45 .5,.95 .18,.55 x >1.1", 7: "x .08,1.88 .9,1.88 .35,0 x >1.05", 8: "x .5,1 .15,1.45 .5,1.9 .85,1.45 .5,1 .1,.5 .5,0 .9,.5 .5,1 x >1.1", 9: "x .85,1.3 .5,.95 .15,1.4 .5,1.9 .85,1.4 .7,0 x >1.1",
  ".": "x *.2,.04 >.5", ",": "x /.26,.08 .14,-.32 >.5", "'": "x /.14,2.02 .06,1.62 >.3", "’": "x /.14,2.02 .06,1.62 >.3", "?": "x .1,1.55 .45,2 .82,1.55 .45,.95 .42,.5 x *.42,.05 >1.05", "!": "x .25,2 .2,.5 x *.2,.05 >.6", "-": "x /.12,.6 .55,.6 >.7", "&": "x 1,.05 .3,1.5 .55,1.95 .75,1.5 .1,.5 .45,0 .95,.7 x >1.2",
};
const letter = Object.fromEntries(Object.entries(HAND).map(([key, code]) => {
  const parts = code.split(/ (?=[/*>])|(?<=^x) (?=[/*>])/), wide = parts.find((p) => p[0] === ">"), point = (p) => p.split(",").map(Number);
  let main = parts[0].split(" "); const fresh = main[0] === "x", ends = main.at(-1) === "x"; main = main.filter((p) => p !== "x" && /\d/.test(p) && !/^[/*>]/.test(p)).map(point);
  return [key, { main, fresh, ends: ends || !main.length, wide: wide ? +wide.slice(1) : main.at(-1)[0], extra: parts.filter((p) => /^[/*]/.test(p)).map((p) => ({ knot: p[0] === "*", at: p.slice(1).split(" ").map(point) })) }];
}));

// ---- Lines ----
// A smooth line through points (centripetal Catmull-Rom).
const through = (p, step = 2.5) => {
  if (p.length < 2) return p; const out = [], q = [p[0].map((v, i) => 2 * v - p[1][i]), ...p, p.at(-1).map((v, i) => 2 * v - p.at(-2)[i])], d = (a, b) => Math.max(1e-3, Math.hypot(a[0] - b[0], a[1] - b[1]) ** .5);
  for (let i = 1; i < q.length - 2; i++) {
    const [a, b, c, e] = q.slice(i - 1, i + 3), t1 = d(a, b), t2 = t1 + d(b, c), t3 = t2 + d(c, e), n = Math.max(2, Math.ceil(Math.hypot(b[0] - c[0], b[1] - c[1]) / step)), l = (A, B, ta, tb, t) => [0, 1].map((k) => (A[k] * (tb - t) + B[k] * (t - ta)) / (tb - ta));
    for (let j = 0; j < n; j++) { const t = t1 + (t2 - t1) * j / n, A1 = l(a, b, 0, t1, t), A2 = l(b, c, t1, t2, t), A3 = l(c, e, t2, t3, t); out.push(l(l(A1, A2, 0, t2, t), l(A2, A3, t1, t3, t), t1, t2, t)); }
  }
  out.push(p.at(-1)); return out;
};
// Yarn has no sharp corners: even steps, then rounded.
const soften = (p, round = 5, step = 3) => {
  const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const n = Math.max(2, Math.round(len.at(-1) / step)), even = []; for (let i = 0, k = 0; i <= n; i++) { const s = len.at(-1) * i / n; while (k < p.length - 2 && len[k + 1] < s) k++; const f = clamp((s - len[k]) / Math.max(1e-6, len[k + 1] - len[k])); even.push([mix(p[k][0], p[k + 1][0], f), mix(p[k][1], p[k + 1][1], f), ...(p[k].length > 2 ? [mix(p[k][2], p[k + 1][2], f)] : [])]); }
  const r = Math.ceil(round * 2 / step); if (!r) return even;
  return even.map((q, i) => { const m = Math.min(r, i, even.length - 1 - i); let x = 0, y = 0, g = 0; for (let j = -m; j <= m; j++) { const w = Math.exp(-((j * step / round) ** 2) / 2); x += even[i + j][0] * w; y += even[i + j][1] * w; g += w; } return [x / g, y / g, ...q.slice(2)]; });
};

// ---- Runs: visible stretches of yarn, from one hole in the cloth to the next ----
const verts = [], runs = [];
// points [x, y, half width]; times [[s 0 to 1, t], ...] says when the tip is where
const lay = (points, who, times, more = {}) => {
  const first = verts.length / 7; let s = 0, top = 1e9, foot = -1e9; const at = [];
  const of = [], way = (i) => { const a = points[clamp(i, 0, points.length - 2)], b = points[clamp(i, 0, points.length - 2) + 1]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  points.forEach((p, i) => { if (i) s += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); of.push(at.length);
    // Where the yarn turns back on itself the strip fans out, so that every bend is round.
    const from = way(i - 1), turn = Math.atan2(Math.sin(way(i) - from), Math.cos(way(i) - from)), n = Math.ceil(Math.abs(turn) / .35) || 1;
    for (let k = 0; k < n; k++) { const a = from + turn * (n === 1 ? .5 : k / (n - 1)); at.push(s); for (const side of [-1, 1]) verts.push(p[0], p[1], -Math.sin(a), Math.cos(a), side, s, p[2] ?? 8); } top = Math.min(top, p[1]); foot = Math.max(foot, p[1]); });
  const run = { first, len: s, at, of, who, times, top, foot, seed: runs.length * 37.7 % 100, ...more }; runs.push(run); return run;
};
const tip = (run, t) => { const k = run.times; if (t < k[0][1]) return -1; for (let i = 1; i < k.length; i++) if (t < k[i][1]) return mix(k[i - 1][0], k[i][0], (t - k[i - 1][1]) / Math.max(1e-4, k[i][1] - k[i - 1][1])); return k.at(-1)[0]; };

// ---- How each word was said ----
const over = (a, b, f) => { const list = []; for (let t = a; t <= b; t += .02) { const v = f(t); if (v) list.push(v); } return list; };
let next = 0; const turns = TALK.map(([who, text]) => ({ who, words: text.split(" ").map((said) => { const w = words[next++]; if (w?.text !== said) throw new Error(`"${said}" is written, but "${w?.text}" is heard at ${w?.start}`); w.who = who; w.start = Math.round(w.start * fps) / fps; return w; }) }));
if (next !== words.length) throw new Error(`${words.length - next} words belong to nobody`);
for (const [name, one] of Object.entries(PEOPLE)) {
  const own = words.filter((w) => w.who === name);
  for (const w of own) { w.loud = over(w.start, w.end, stage.loud).sort((a, b) => b - a).slice(0, 5).reduce((a, b, _, l) => a + b / l.length, 0); w.pace = (w.end - w.start) / Math.max(2, w.text.length); }
  one.loud = median(own.map((w) => w.loud)) || 1; one.pace = median(own.map((w) => w.pace)); one.pitch = median(own.flatMap((w) => over(w.start, w.end, stage.pitch))) || 120;
  for (const w of own) { w.stress = clamp((w.loud / one.loud - 1) * 2.2, -1, 1); w.size = one.size * (1 + .24 * w.stress); w.thick = one.thick * (1 + .25 * w.stress); w.wide = one.wide * clamp((w.pace / one.pace) ** .4, .86, 1.28); }
}
// Up where the voice goes up: its height against the speaker's own middle, as a smooth line.
const tune = (who, t) => { let sum = 0, g = 0; for (let k = -8; k <= 8; k++) { const p = stage.pitch(clamp(t + k * .03, 0, stage.duration)), w = Math.exp(-((k / 4) ** 2)); if (p > 60 && p < 330) { sum += w * clamp(Math.log2(p / PEOPLE[who].pitch), -.7, .8); g += w; } } return g > .3 ? sum / Math.max(1.2, g) : 0; };

const width = (w) => { let x = 0; for (const c of w.text) { if (!letter[c]) throw new Error(`no letter for "${c}"`); x += letter[c].wide; } return x * w.size * w.wide; };
const pause = (a, b) => Math.max(0, b.start - a.end);
const MARGIN = 70, ROOM = W - 2 * MARGIN;

// ---- Lay the talk out on the cloth, from the top down ----
const rows = [], units = [];   // units: what is drawn, in order: {words?, segs: [run, from, to]}
let y = 0, seams = [], cut = 0;
// Two balls of yarn lie at the top before anybody speaks.
Object.keys(PEOPLE).forEach((who, k) => { const p = [], R = 118, cx = k ? W - 250 : 250, turns = 17; for (let i = 0; i <= 1400; i++) { const a = i / 1400 * Math.PI * 2 * turns, turn = a * .137 + k, flat = i > 1310 ? 1 : .04 + .8 * Math.abs(Math.sin(a * .083 + k)), X = Math.cos(a) * R, Y = Math.sin(a) * R * flat; p.push([cx + X * Math.cos(turn) - Y * Math.sin(turn), -250 + X * Math.sin(turn) + Y * Math.cos(turn)]); }
  // Its loose end already lies where the first word will start.
  const [ex, ey] = p.at(-1); for (const q of through(k ? [[ex, ey], [cx - 146, -190], [cx - 110, -96], [cx, -84], [cx + 96, -96], [cx + 150, -40], [cx + 112, 14]] : [[ex, ey], [cx - 90, -160], [cx - 160, -90], [cx - 214, 20], [cx - 206, 128], [cx - 178, 172]])) p.push(q);
  units.push({ segs: [], from: -9 }); const run = lay([...soften(p, 3)].map((q) => [...q, 9]), who, [[0, -9], [1, -8]]); run.times[1][0] = run.len; units.at(-1).segs.push([run, 0, run.at.length - 1]); });
for (const turn of turns) {
  let used = 0; const lines = [];
  for (const [i, w] of turn.words.entries()) {
    const before = turn.words[i - 1], still = before ? pause(before, w) : 0;
    w.held = still > .1; w.space = w.size * .5 + (w.held ? 40 + Math.min(170, still * 320) : 0); w.total = width(w); w.rest = !before || /[.?!]$/.test(before.text) || still > .45;
    if (w.rest || used + w.space + w.total > ROOM) { lines.push([w]); used = w.total; } else { lines.at(-1).push(w); used += w.space + w.total; }
  }
  // Nobody stands alone at the end of a sentence.
  lines.forEach((line, i) => { const above = lines[i - 1]; if (line.length === 1 && !line[0].rest && above.length > 2) line.unshift(above.pop()); });
  for (const line of lines) line[0].space = line[0].held = 0;
  for (const line of lines) {
    while (cut < CUTS.length && line[0].start >= CUTS[cut] - .02) { seams.push(y + 118); y += 140; cut++; }
    const one = PEOPLE[turn.who], tall = Math.max(...line.map((w) => w.size)), full = line.reduce((a, w) => a + w.space + w.total, 0), fit = Math.min(1, ROOM / full);
    y += (rows.at(-1)?.who === turn.who || !rows.length ? 0 : 22) + (rows.length && /[gjpqyf]/.test(rows.at(-1).words.map((w) => w.text).join("")) && !rows.at(-1).picture ? 10 : 0) + tall * 1.62 + 60; const base = y; let x = one.side ? W - MARGIN - full * fit : MARGIN;
    const entry = { who: turn.who, y: base, from: line[0].start, to: line.at(-1).end, words: line }; rows.push(entry);
    const ups = []; for (const w of line) { w.x = x + w.space * fit; x = w.x + w.total * fit; }
    const lift = (X) => { let w = line[0]; for (const v of line) if (X >= v.x) w = v; return -34 * tune(turn.who, mix(w.start, w.end, clamp((X - w.x) / Math.max(1, w.total * fit)))); };
    const soft = (X) => { let s = 0; for (let k = -4; k <= 4; k++) s += lift(X + k * 14); return s / 9; };
    let line1 = [], marks = [], times = [];
    const close = () => { if (line1.length > 1) {
        const p = soften(through(line1), 4.5), run = lay(p.map(([X, Y]) => { let w = line[0]; for (const v of line) if (X >= v.x - 8) w = v; return [X, Y, w.thick]; }), turn.who, [[0, 0]], { voice: true });
        // Which stretch belongs to which word, found by length along the line.
        const near = (X, Y, from) => { let best = 1e9, at = from; for (let i = from; i < p.length; i++) { const d = Math.hypot(p[i][0] - X, p[i][1] - Y); if (d < best) { best = d; at = i; } if (best < 5 && d > best + 30) break; } return at; };
        let k = 0; run.times = []; for (const m of marks) { k = near(m.p[0], m.p[1], k); const i = run.of[k], s = run.at[i]; if (m.open) { run.times.push([s, m.t]); m.w.segs.push(m.seg = [run, i, i]); } else { run.times.push([s, m.t]); m.w.segs.at(-1)[2] = i; } }
        run.times[0][0] = 0; run.times.at(-1)[0] = run.len; const own = marks.filter((m) => m.open); own[0].seg[1] = 0; own.at(-1).seg[2] = run.at.length - 1;
        for (let i = 1; i < own.length; i++) own[i].seg[1] = own[i - 1].seg[2];
      } line1 = []; marks = []; };
    for (const [n, w] of line.entries()) {
      w.segs = []; const s = w.size, wide = s * w.wide * fit, quick = Math.max(.1, (w.end - w.start) * .86); let gx = 0, high = false;
      const put = ([px, py]) => { const X = w.x + (gx + px) * wide + py * s * one.slant; return [X, base - py * s + soft(X)]; };
      const when = () => w.start + quick * clamp(gx * wide / Math.max(1, w.total * fit));
      if (line1.length && w.held) line1.push([w.x - 14, base - 3 + soft(w.x)]); else if (line1.length) close();
      let open = false; const start = (p) => { marks.push({ open: true, w, p, t: when() }); open = true; }, stop = () => { if (open) marks.push({ w, p: line1.at(-1), t: when() }); open = false; };
      for (const c of w.text) {
        const g = letter[c];
        if (g.fresh && g.main.length) { stop(); close(); high = false; }
        let main = g.main; if (high && c !== "e") { const k = main.findIndex((q) => q[1] >= .7); main = main.slice(Math.max(0, k)); }
        if (!open && main.length && !g.fresh && !line1.length) { if (/[vw]/.test(c)) main = main.slice(1); else line1.push(put([-.12, .05])); }
        for (const q of main) { line1.push(put(q)); if (!open) start(line1.at(-1)); }
        const before = when();
        for (const e of g.extra) { const p = e.knot ? through([[0, 0], [.06, .05], [0, .1], [-.06, .05], [0, 0], [.06, .05]].map(([a, b]) => put([e.at[0][0] + a, e.at[0][1] + b]))) : through(e.at.map(put)), at = before + .06; const run = lay(soften(p, e.knot ? 1 : 3, 2).map((q) => [...q, w.thick * (e.knot ? 1.05 : .94)]), turn.who, [[0, at], [1e4, at]], {}); run.times = [[0, at], [run.len, at + .07]]; w.segs.push([run, 0, run.at.length - 1]); }
        high = g.main.length && !g.ends && g.main.at(-1)[1] > .6;
        gx += g.wide;
        if (g.ends && g.main.length) { stop(); close(); high = false; }
      }
      // Between two words the yarn runs on along the line, as long as the pause.
      if (line1.length) { stop(); const after = line[n + 1]; if (after?.held) line1.push([w.x + w.total * fit + 16, base - 3 + soft(w.x + w.total * fit)]); }
      units.push({ word: w, segs: w.segs, from: w.start });
    }
    if (line1.length) close();
    // The picture hangs under the line it belongs to, on the listener's side.
    for (const p of PICTURES) {
      const w = line.find((v) => v.text.replace(/[.,?!]/g, "") === p.after.replace(/[.,?!]/g, "") && v.start >= (p.from ?? 0)); if (!w || p.done) continue; p.done = true;
      const drop = line.some((v) => /[gjpqyf]/.test(v.text)) ? 60 : 26, other = Object.keys(PEOPLE).find((k) => k !== turn.who), side = PEOPLE[other].side; p.who = other; p.at = p.beside ? [side ? W - 50 - p.size[0] : 50, y - 128] : [p.size[0] > 800 ? (W - p.size[0]) / 2 : side ? W - 110 - p.size[0] : 110, y + drop + 14]; p.t = w.start; p.foot = p.at[1] + p.size[1]; hang(p); if (p.beside) continue; y = p.foot; entry.picture = p;
    }
  }
}
function trace(d, ox, oy, k = 1, thick = 7.5) {
  if (d === "TANGLE") { let r = 7; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647, p = [[0, 300], [60, 296], [120, 250]]; for (let i = 0; i < 30; i++) { const a = i * 2.17 + rand() * .9, q = 70 + 74 * rand(); p.push([240 + Math.cos(a) * q * 1.12, 160 + Math.sin(a) * q]); } p.push([330, 280], [400, 306], [456, 300]); return soften(through(p), 4).map(([x, v]) => [ox + x, oy + v, thick]); }
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", d); const n = Math.ceil(path.getTotalLength() / 3), p = [];
  for (let i = 0; i <= n; i++) { const q = path.getPointAtLength(path.getTotalLength() * i / n); p.push([ox + q.x * k, oy + q.y * k]); } return soften(p, 5).map((q) => [...q, thick]);
}
function hang(p) {
  const unit = { segs: [], from: p.t }, [ox, oy] = p.at, add = (points, from, to, more, who = p.who) => { const run = lay(points, who, [], more); run.times = [0, .25, .5, .75, 1].map((f) => [run.len * smooth(f) * .5 + run.len * f * .5, mix(from, to, f)]); unit.segs.push([run, 0, run.at.length - 1]); return run; };
  if (p.trucks) for (let i = 0; i < p.trucks; i++) { const t = p.t + .1 + i * .62, move = (now) => [-(1 - (1 - (1 - clamp((now - t) / 1.15)) ** 3)) * (1000 + i * 60), 0]; for (const d of TRUCK) add(trace(d, ox + (p.trucks - 1 - i) * 306, oy + 20, .44, 6.4), t - 1, t - .9, { move }); }
  else if (p.both) {
    const make = (sign) => { const q = []; for (let i = 0; i <= 440; i++) { const x = i * 2, a = clamp(x / 60) * clamp((880 - x) / 60); q.push([ox + x, oy + 80 + sign * Math.sin((x - 60) / 760 * Math.PI * 14) * 40 * a, 10]); } return soften(q, 3); };
    const a = add(make(1), p.t, p.t + p.over, {}, "adish"), b = add(make(-1), p.t, p.t + p.over, {}, "kyle"); unit.segs = [];
    // Over and under by turns.
    for (let i = 0; i < 16; i++) { const cutAt = (r, x) => { let k = 0; while (k < r.at.length - 1 && verts[(r.first + k * 2) * 7] < x) k++; return k; }, x0 = i ? ox + 60 + (i - 1.5) * 760 / 14 : ox - 9, x1 = i === 15 ? ox + 999 : ox + 60 + (i - .5) * 760 / 14, A = [a, cutAt(a, x0), cutAt(a, x1)], B = [b, cutAt(b, x0), cutAt(b, x1)]; unit.segs.push(...(i % 2 ? [A, B] : [B, A])); }
  } else { const all = p.paths.map((d) => trace(d, ox, oy, p.scale).map(([x, v, h]) => { const a = (p.tilt ?? 0) * Math.PI / 180, X = x - ox, Y = v - oy - p.size[1]; return a ? [ox + X * Math.cos(a) - Y * Math.sin(a), oy + p.size[1] + X * Math.sin(a) + Y * Math.cos(a), h] : [x, v, h]; })), sum = all.reduce((a, q) => a + q.length, 0); let t = p.t; for (const q of all) { const d = p.over * q.length / sum; add(q, t, t + d, {}); t += d + .03; }
    if (p.pointer) { const go = stage.cue("editing", p.t), move = (now) => { const f = smooth((now - go) / .5), hit = Math.exp(-(((now - go - .58) / .05) ** 2)); return [mix(420, 0, f), mix(330, 0, f) + 10 * hit]; }; add(trace("M0,0 L0,150 L36,118 L62,180 L94,166 L68,106 L120,104 L0,0", ox + 330, oy + 150, 1, 8.4), go - 9, go - 8.9, { move, since: go }); } }
  units.push(unit);
}
// The laugh: two yarns at once, in loops, big where it is loud.
if (LAUGH) {
  y += 385; const row = { who: "both", y, from: LAUGH.from - .3, to: LAUGH.to, words: [] }; rows.push(row); const unit = { segs: [], from: LAUGH.from - .4 }, made = [];
  LAUGH.who.forEach((who, k) => { const p = [], n = 700, turnsOf = 9; let x = 0; for (let i = 0; i <= n; i++) { const f = i / n, t = mix(LAUGH.from - .4, LAUGH.to + .2, f), r = 24 + 120 * clamp(([-3, -2, -1, 0, 1, 2, 3].reduce((q, j) => q + stage.loud(t + j * .03) / 7, 0) - .28) * 2), a = f * Math.PI * 2 * turnsOf + k * Math.PI; p.push([-30 + f * (W + 60) + Math.sin(a) * r * .9 * smooth(f * 9) * smooth((1 - f) * 9), y - 40 - (1 - Math.cos(a)) * r * smooth(f * 9) * smooth((1 - f) * 9) + k * 34, 9.4]); } const run = lay(soften(p, 4), who, [], { voice: true }); run.times = [0, .5, 1].map((f) => [run.len * f, mix(LAUGH.from - .4, LAUGH.to + .2, f)]); made.push(run); });
  const N = 28; for (let i = 0; i < N; i++) { const s = made.map((r) => [r, Math.floor((r.at.length - 1) * i / N), Math.floor((r.at.length - 1) * (i + 1) / N)]); unit.segs.push(...(i % 2 ? s : s.reverse())); }
  units.push(unit); y += 120;
}
// Seams: short stitches of plain thread across the join.
for (const [i, at] of seams.entries()) { const unit = { segs: [], from: -9 }; for (let x = 14; x < W; x += 46) { const run = lay(soften([[x, at - 24], [x + 9, at], [x + 16, at + 24]], 1, 2).map((q) => [...q, 4]), "seam", [[0, -9], [99, -8]], {}); unit.segs.push([run, 0, run.at.length - 1]); } units.unshift(unit); }

// ---- The camera follows the line being said ----
const stops = rows.map((r) => [r.from - .12, r.y + (r.picture ? Math.min(150, r.picture.size[1] * .42) : 0)]);
// Two at once: the later row waits for the one above it.
stops.forEach((s, i) => { if (i) s[0] = Math.max(s[0], stops[i - 1][0] + .05); });
const path = (t) => { if (t <= stops[0][0]) return stops[0][1]; for (let i = 1; i < stops.length; i++) if (t < stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };
const camera = (t) => { let s = 0, g = 0; for (let k = -14; k <= 14; k++) { const w = Math.exp(-((k / 7) ** 2)); s += w * path(t + k * .18); g += w; } return s / g - H * .74; };

// ---- Felt: forty thousand short fibres on a tile that repeats ----
const tile = document.createElement("canvas"); tile.width = tile.height = 1024;
{ const c = tile.getContext("2d"); c.fillStyle = "#808080"; c.fillRect(0, 0, 1024, 1024); let r = 11; const rand = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 60000; i++) { const x = rand() * 1024, v = rand() * 1024, a = rand() * 6.283, l = 12 + rand() * 34, b = (rand() - .5) * 16, light = rand() > .5; c.strokeStyle = light ? `rgba(255,255,255,${.03 + rand() * .13})` : `rgba(0,0,0,${.03 + rand() * .13})`; c.lineWidth = .7 + rand() * .9; const dx = Math.cos(a) * l, dy = Math.sin(a) * l;
    for (const ox of x < 50 ? [0, 1024] : x > 974 ? [0, -1024] : [0]) for (const oy of v < 50 ? [0, 1024] : v > 974 ? [0, -1024] : [0]) { c.beginPath(); c.moveTo(x + ox - dx / 2, v + oy - dy / 2); c.quadraticCurveTo(x + ox - dy / l * b, v + oy + dx / l * b, x + ox + dx / 2, v + oy + dy / 2); c.stroke(); } } }

// ---- Drawing: shadow of the yarn, cloth under it, then the yarn itself ----
const gl = document.getElementById("cloth").getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
const make = (vs, fs) => { const p = gl.createProgram(); for (const [k, code] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, "#version 300 es\nprecision highp float;\n" + code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "n"); gl.bindAttribLocation(p, 2, "e"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); } return { p, u }; };
const VERTEX = `
    in vec2 p, n; in vec3 e; uniform vec2 move; uniform float top, tip, shake, tone, spread, fall; out vec2 uv; out vec3 vn; out float half_; out vec2 world;
    void main() {
      float back = tip - e.y, near = exp(-max(back, 0.) / 260.);
      vec2 q = p + move + n * shake * near * sin(back * .055 - tone) * smoothstep(0., 40., back);
      float w = e.z * spread + fall * 6.; q += n * e.x * w;
      q += fall * vec2(7., 12.) * (1. + .8 * exp(-max(back, 0.) / 34.));
      uv = vec2(e.x * w / e.z, e.y); vn = vec3(n, 0.); half_ = e.z; world = q; gl_Position = vec4(q.x / ${W}. * 2. - 1., 1. - (q.y - top) / ${H}. * 2., 0, 1);
    }`;
const yarn = make(VERTEX, `${NOISE}
    in vec2 uv; in vec3 vn; in float half_; in vec2 world; uniform float tip, seed, top, len; uniform vec3 colour; out vec4 o;
    void main() {
      float s = uv.y, u = uv.x, past = max(max(0., half_ - s), max(0., s + half_ - min(tip, len))) / half_; if (s > tip) discard;
      float r = length(vec2(u, past)), lamp = mix(.58, 1., exp(-pow((world.y - top - ${H}. * .66) / 860., 2.)));
      float turn = s / (half_ * 6.4) + seed, best = -9., d = 0., side = 0., which = 0.;
      for (int i = 0; i < 3; i++) { float a = 6.2832 * (turn + float(i) / 3.), c = .45 * sin(a), z = .45 * cos(a), k = (u - c) / .56; if (abs(k) < 1.) { float h = z + .56 * sqrt(1. - k * k); if (h > best) { best = h; d = k; side = cos(a); which = float(i); } } }
      float bodyEdge = .45 * max(max(abs(sin(6.2832 * turn)), abs(sin(6.2832 * (turn + 1./3.)))), abs(sin(6.2832 * (turn + 2./3.)))) + .56;
      float wide = max(fwidth(u), .02), body = 1. - smoothstep(bodyEdge - wide, bodyEdge + wide * .3, r);
      // Fibres run along each ply, a little across it.
      float f = noise(vec2(d * 5. + s * .16 + which * 17., s * .05 + seed * 9.)) * .6 + noise(vec2(d * 11. - s * .30 + which * 31., s * .11 + seed)) * .4;
      vec2 across = vn.xy, along = vec2(vn.y, -vn.x);
      vec3 N = normalize(vec3(across * (d * .92 + (f - .5) * .5) + along * side * .42, sqrt(max(0., 1. - d * d * .8)) + .12));
      float lit = clamp(dot(N, normalize(vec3(-.52, -.66, .62))) * .62 + .42, 0., 1.2), hollow = smoothstep(-.1, .85, best);
      vec3 c = colour * (.30 + .86 * lit) * mix(.42, 1.06, hollow) * (.80 + .40 * f);
      c += colour * .16 * pow(1. - abs(N.z), 2.) ;
      // Loose hairs stand off the edge.
      float a1 = abs(noise(vec2(s * .10 + u * 1.3, u * 1.7 + seed * 5.)) - .5), a2 = abs(noise(vec2(s * .17 - u * 2.1 + 40., u * 1.1 + seed * 3.)) - .5);
      float hair = (1. - smoothstep(.0, .055, min(a1, a2))) * smoothstep(1.95, .95, r) * .55 * step(s, tip);
      float dark = .42 * exp(-max(0., r - .95) * 3.4) * (1. - smoothstep(1.5, 1.95, r));
      vec4 under = vec4(vec3(0.), dark); under = mix(under, vec4(colour * .74, 1.), hair);
      vec4 all = mix(vec4(under.rgb * under.a, under.a), vec4(c, 1.), body); all.rgb *= lamp; o = vec4(pow(all.rgb / max(all.a, 1e-4), vec3(1. / 2.2)) * all.a, all.a);
    }`);
const shade = make(VERTEX, `in vec2 uv; in vec3 vn; in float half_; in vec2 world; uniform float tip; out vec4 o; void main() { if (uv.y > tip + half_) discard; float r = abs(uv.x); o = vec4(1. - smoothstep(.55, 1.75, r)); }`);
const cloth = make(`in vec2 p; out vec2 at; void main() { at = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0, 1); }`, `${NOISE}
    in vec2 at; uniform sampler2D tile, shadow; uniform float top, seams[${CUTS.length + 1}]; uniform vec3 hues[${CUTS.length + 1}]; out vec4 o;
    void main() {
      vec2 w = vec2(at.x * ${W}., top + at.y * ${H}.); vec3 c = hues[0]; float join = 0.;
      for (int i = 0; i < ${CUTS.length}; i++) { float y = seams[i] + 3. * sin(w.x * .011 + float(i) * 2.) + 1.5 * sin(w.x * .037), d = w.y - y; c = mix(c, hues[i + 1], smoothstep(-.8, .8, d)); join += step(0., d) * exp(-d / 13.) * .62 + step(d, 0.) * exp(d / 3.) * -.35; }
      float t = texture(tile, w / 1024.).r, tx = texture(tile, (w + vec2(2.2, 0)) / 1024.).r, ty = texture(tile, (w + vec2(0, 2.2)) / 1024.).r, big = noise(w * .006) * .6 + noise(w * .021 + 7.) * .4;
      float relief = ((t - tx) * .52 + (t - ty) * .66) * 1.5;
      c *= (.90 + .20 * big) * (1. + relief * 1.1 + (t - .5) * .9); c *= 1. - clamp(join, -.4, .7);
      c *= 1. - .66 * texture(shadow, vec2(at.x, 1. - at.y)).r;
      float lamp = mix(.40, 1.12, exp(-pow((at.y - .64) * ${H}. / 760., 2.) - pow((at.x - .46) * 1.05, 2.)));
      c *= lamp; c += (rnd(gl_FragCoord.xy + floor(top * 3.)) - .5) * .004; o = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1);
    }`);
const buffer = gl.createBuffer(), mesh = gl.createVertexArray(), quad = gl.createVertexArray();
gl.bindVertexArray(mesh); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW); for (const [i, n, o] of [[0, 2, 0], [1, 2, 8], [2, 3, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); }
gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const felt = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, felt); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tile); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
const dark = gl.createTexture(), frame = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, dark); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W / 2, H / 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, dark, 0);
const HUES = { ...Object.fromEntries(Object.entries(PEOPLE).map(([k, v]) => [k, v.yarn.map((c) => c ** 2.2)])), seam: [.30, .29, .26] };

stage.draw((t) => {
  const top = camera(t), list = [];
  for (const unit of units) {
    if (t < unit.from) continue; const seen = unit.segs.filter(([r]) => r.foot > top - 80 && r.top < top + H + 80 && !(t < r.since)); if (!seen.length) continue;
    if (unit.word) stage.says(unit.word.text, () => { list.push(...seen); }); else list.push(...seen);
  }
  const loud = stage.loud(t), pass = (prog, spread, fall) => { gl.useProgram(prog.p); gl.bindVertexArray(mesh); const u = prog.u; gl.uniform1f(u.top, top); gl.uniform1f(u.spread, spread); gl.uniform1f(u.fall, fall);
    for (const [r, a, b] of list) { const s = tip(r, t); if (s < 0 || s < r.at[a]) continue; const live = r.voice && t < r.times.at(-1)[1] + .25; gl.uniform1f(u.tip, s >= r.len - .01 ? 1e5 : s); if (live) gl.uniform1f(u.tip, s); gl.uniform1f(u.shake, live ? 5 * loud ** 2 : 0); gl.uniform1f(u.tone, t * 6.283 * 11); gl.uniform2fv(u.move, r.move?.(t) ?? [0, 0]); if (u.seed) { gl.uniform1f(u.seed, r.seed); gl.uniform1f(u.len, r.len); } if (u.colour) gl.uniform3fv(u.colour, HUES[r.who]); gl.drawArrays(gl.TRIANGLE_STRIP, r.first + a * 2, Math.max(0, b - a + 1) * 2); } };
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, W / 2, H / 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); pass(shade, 1.2, 1);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(cloth.p); gl.bindVertexArray(quad); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, felt); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dark); gl.uniform1i(cloth.u.tile, 0); gl.uniform1i(cloth.u.shadow, 1); gl.uniform1f(cloth.u.top, top); gl.uniform1fv(cloth.u["seams[0]"], [...seams, 1e6]); gl.uniform3fv(cloth.u["hues[0]"], CLOTH.slice(0, CUTS.length + 1).flat()); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); pass(yarn, 2, 0);
});
