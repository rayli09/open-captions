// ---------------------------------------------------------------- numbers

const W = 1920, H = 1080, TAU = Math.PI * 2, FPS = 24;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, p) => a + (b - a) * p, soft = (p) => { p = clamp(p); return p * p * (3 - 2 * p); }, out = (p) => 1 - (1 - clamp(p)) ** 3;
const spring = (s, stiff = 14, damp = 9) => s <= 0 ? 0 : 1 - Math.exp(-damp * s) * (Math.cos(stiff * s) + damp / stiff * Math.sin(stiff * s));

// ---------------------------------------------------------------- the order

// Everything stands on the bars of the tune: 172 beats a minute, four to a bar, two bars to a picture.
const BEAT = 60 / 172, BAR = 4 * BEAT, bar = (n) => n * BAR;
// A picture: which one, how many frames it has, what is typed and where, and which lines are drawn first, and when (in frames).
// Lines come from js/lines.js, which Blender wrote: they are the picture's own edges, so they fit.
const SHOTS = [
  { at: 2, show: "branch", frames: 69, late: 11, say: "git branch", hash: "a41f09c", x: 250, y: 236, draw: [["limb", 3, 14]], dots: ["nodes"] },
  { at: 4, show: "fork", say: "git fork", hash: "7be20d1", x: 250, y: 200, draw: [["stem", 3, 7], ["left", 6, 13], ["right", 6, 13]], dots: ["node"] },
  { at: 6, show: "merge", say: "git merge", hash: "c09a7f3", x: 110, y: 720, draw: [["left", 3, 11, -1], ["right", 3, 11, -1], ["one", 9, 13]], dots: ["node"] },
  { at: 8, show: "cherry", say: "git cherry-pick", hash: "e5d1144", x: 200, y: 250, draw: [["rope", 3, 9], ["one", 7, 13]], dots: ["others"] },
  { at: 10, show: "stash", say: "git stash", hash: "02c8b6e", x: 1330, y: 700, back: 1, draw: [["floor", 3, 13]], dots: ["node"] },
  { at: 12, show: "conflict", say: "CONFLICT", hash: "both modified", x: 960, y: 210, mid: 1, draw: [["left", 3, 12], ["right", 3, 12]], dots: ["node"] },
  { at: 14, show: "rebase", say: "git rebase", hash: "91fd3a8", x: 230, y: 330, draw: [["line", 3, 11]], dots: ["nodes"] },
  { at: 16, show: "head", say: "detached HEAD", hash: "f7e6025", x: 1190, y: 250, draw: [["low", 3, 9], ["mid", 5, 11], ["head", 8, 13]], dots: [] },
  { at: 18, show: "force", say: "git push --force", hash: "0000000", x: 1215, y: 190, draw: [["house", 3, 12], ["arc", 7, 13]], dots: ["node"] },
], APP = 20, END = 24, LAST = 26;

const canvas = document.getElementById("film"), main = canvas.getContext("2d"); let g = main;
// The scenes: js/rooms.js draws each from its folder in assets, at any of its moments. i counts in pictures, 24 a second.
const sets = new Map(), small = new Map();
async function scene(name, i) {
  if (!sets.has(name)) { const c = Object.assign(document.createElement("canvas"), { width: W, height: H }); sets.set(name, rooms(c, { from: `assets/${name}/` }).then((draw) => ({ c, draw, now: -1 }))); }
  const s = await sets.get(name); if (s.now !== i) s.draw(i / FPS); s.now = i; return s.c;
}
// one moment of a scene, kept small
async function still(name, i) { if (!small.has(name)) { const c = Object.assign(document.createElement("canvas"), { width: 456, height: 256 }), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(await scene(name, i), 0, 0, 456, 256); small.set(name, c); } return small.get(name); }
const say = (text, x, y, size, { ink = "#fff", weight = 400, align = "left", tight = 0, alpha = 1, font = "Mono" } = {}) => { g.save(); g.globalAlpha *= clamp(alpha); g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${tight * size}px`; g.textAlign = align; g.fillStyle = ink; g.fillText(text, x, y); const w = g.measureText(text).width; g.restore(); return w; };
const wide = (text, size, { weight = 400, tight = 0, font = "Mono" } = {}) => { g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${tight * size}px`; const w = g.measureText(text).width; g.letterSpacing = "0px"; return w; };
// the first part p of a line
function trace(points, p, size = 2.6, ink = "#fff") {
  if (p <= 0) return; let all = 0; const q = points.map(([x, y]) => [x * W, y * H]), step = q.slice(1).map((b, i) => { const l = Math.hypot(b[0] - q[i][0], b[1] - q[i][1]); all += l; return l; }); let left = all * clamp(p); g.beginPath(); g.moveTo(...q[0]);
  for (let i = 0; i < step.length && left > 0; i++) { const u = Math.min(1, left / (step[i] || 1)); g.lineTo(mix(q[i][0], q[i + 1][0], u), mix(q[i][1], q[i + 1][1], u)); left -= step[i]; } g.strokeStyle = ink; g.lineWidth = size; g.lineCap = "round"; g.lineJoin = "round"; g.stroke();
}
function ring(x, y, p, r = 11) { if (p <= 0) return; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p)); g.strokeStyle = "#fff"; g.lineWidth = 2.6; g.stroke(); }

// ---------------------------------------------------------------- a picture

function typed(s, f, gone) {
  const a = 1 - clamp((f - gone) / 6); if (a <= 0) return; const n = Math.floor(clamp((f - 2) / 8) * s.say.length + .01), size = 54, w = wide(s.say, size, { weight: 500, tight: -.04 }), x = s.mid ? s.x - w / 2 : s.x; g.save(); g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 22;
  say(s.say.slice(0, n), x, s.y, size, { weight: 500, tight: -.04, alpha: a }); say(s.hash, s.mid ? s.x : x + 2, s.y - 70, 24, { alpha: a * .72 * clamp((f - 9) / 4), align: s.mid ? "center" : "left" }); g.restore();
  if (f > 1 && f < 15 && Math.floor(f / 2) % 2 === 0 || f > 1 && f < 11) { g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(x + wide(s.say.slice(0, n), size, { weight: 500, tight: -.04 }) + 6, s.y - 43, 26, 52); }
}
async function shot(s, f, long) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); const seen = clamp((f - 13) / 11), n = (s.frames ?? 57) - 1, i = clamp(f - 13, 0, n); if (seen > 0) { g.globalAlpha = seen; g.drawImage(await scene(s.show, i), 0, 0, W, H); g.globalAlpha = 1; }
  const L = LINES[s.show], gone = 1 - clamp((f - 36) / 9); if (gone > 0) { g.save(); g.globalAlpha = gone; for (const [name, a, b, back] of s.draw) if (L[name]) trace(back ? [...L[name]].reverse() : L[name], 1 - (1 - clamp((f - a) / (b - a))) ** 1.7); for (const d of s.dots) (L[d] ?? []).forEach(([x, y], k) => ring(x * W, y * H, (f - 9 - k * .8) / 4)); g.restore(); }
  typed(s, f, long - 13);
}

// ---------------------------------------------------------------- the first and the last picture

const BIG = { weight: 800, tight: -.05 };
function huge(text, x, y, size, ink, alpha = 1) { g.save(); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 50; say(text, x, y, size, { ...BIG, ink, alpha }); g.restore(); }
const RED = "#ff3b1f", CREAM = "#ffe9cf";
async function title(f) {
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.drawImage(await scene("title", clamp(f, 0, 60)), 0, 0, W, H); say("How it feels to use", 960, 112, 44, { weight: 500, tight: -.04, align: "center", ink: "#fff", alpha: soft((f - 5) / 5) });
  const size = 384, w = wide("GIT", size, BIG), p = clamp((f - 21) / 4); huge("GIT", 960 - w / 2, 468, size, CREAM, p);
}
async function last(s) {
  const f = s * FPS; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.drawImage(await scene("plate", clamp(f, 0, 60)), 0, 0, W, H); const size = 384, a = wide("G", size, BIG), one = wide("GIT", size, BIG), gap = 100, all = one + gap + wide("IT", size, BIG), k = out((s - 2 * BEAT) / .28), x = 960 - mix(one, all, k) / 2, turn = clamp((s - BEAT) / .2), adv = wide("GI", size, BIG) - a;
  say("Alongside".slice(0, Math.floor(clamp((s - .1) / .5) * 9)) + " has".slice(0, Math.floor(clamp((s - 2 * BEAT) / .2) * 4)), 960, 112, 44, { weight: 500, tight: -.04, align: "center" });
  huge("G", x, 468, size, CREAM); huge("T", x + a + adv, 468, size, CREAM); if (k > .3) huge("IT", x + one + gap, 468, size, CREAM, (k - .3) / .5);
  g.save(); g.beginPath(); g.rect(0, 140, W, 350); g.clip(); huge("I", x + a, 468 + 360 * soft(turn), size, CREAM, 1 - soft(turn * 1.2)); huge("O", x + a, 468 - 360 * (1 - out(turn)), size, RED, clamp(turn * 3)); g.restore();
  say("Every agent on its own branch. Every branch home by lunch.", 960, 546, 36, { font: "Work", weight: 500, align: "center", alpha: soft((s - 4 * BEAT) / .25) });
  const dark = clamp((s - 2 * BAR - .1) / .7); if (dark > 0) { g.fillStyle = `rgba(0,0,0,${dark})`; g.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- the app

// One row for each picture we have seen: its colour, what an agent did about it, and when it came home.
const ROWS = [["branch", "git branch", "Nine of them, one for each agent", "#2f6fb5", "9:02", 20], ["fork", "git fork", "Took the left one", "#d97b2b", "9:04", 40], ["merge", "git merge", "Closed on the first pull", "#5b6068", "9:07", 32], ["cherry", "git cherry-pick", "Took one. Only one", "#c3142c", "9:11", 34], ["stash", "git stash", "Found what was under the rug", "#2f7a50", "9:15", 34], ["conflict", "CONFLICT", "Both agents went home happy", "#a80f1c", "9:20", 8], ["rebase", "git rebase", "The egg is fine", "#4d8fbe", "9:26", 10], ["head", "detached HEAD", "Put back on", "#22366e", "9:31", 8], ["force", "git push --force", "No.", "#e0a400", "never", 8]];
const RY = (i) => 318 + i * 78, TX = 1700, LX = 1130, landing = (i) => (4 + i) * BEAT;
async function app(s) {
  const f = s * FPS, seen = clamp((f - 13) / 9), pages = []; for (const r of ROWS) pages.push(await still(r[0], r[5])); g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  // when the last one is told no, we go and look at it
  const go = soft((s - landing(8) - .22) / .5), near = 1 + .26 * go; g.save(); g.translate((960 - 835 * 1.26) * go, (700 - 942 * 1.26) * go); g.scale(near, near); const ink = "#1b1a17", soft_ = "#8b8475";
  if (seen > 0) { g.save(); g.globalAlpha = seen; g.fillStyle = "#f7f2e7"; g.fillRect(0, 0, W, 1500);
    g.fillStyle = RED; g.beginPath(); g.arc(128, 98, 13, 0, TAU); g.arc(160, 98, 13, 0, TAU); g.fill(); say("Alongside", 190, 114, 46, { font: "Work", weight: 700, ink, tight: -.02 }); say("While you were in the standup", 110, 226, 76, { font: "Work", weight: 700, ink, tight: -.035 });
    const home = ROWS.filter((_, i) => i < 8 && s >= landing(i)).length; let x = W - 110; for (const [n, t, hot] of [["0", "conflicts"], ["1", "repo"], [String(home), "home"]]) { x -= say(t, x, 110, 30, { font: "Work", weight: 500, ink: soft_, align: "right" }) + 12; x -= say(n, x, 110, 34, { font: "Work", weight: 700, ink, align: "right" }) + 44; }
    ROWS.forEach(([, cmd, did, color, time], i) => { const y = RY(i), t = s - landing(i), done = clamp(t / .12), e = spring(s - .5 - i * .05, 16, 11), im = pages[i]; g.save(); g.translate(0, (1 - e) * 40); g.globalAlpha *= clamp(e * 1.4);
      g.save(); g.beginPath(); g.roundRect(110, y - 32, 114, 64, 10); g.clip(); g.drawImage(im, 0, im.height * .0, im.width, im.height, 110, y - 32, 114, 64); g.restore(); say(cmd, 252, y + 9, 25, { weight: 500, tight: -.05, ink });
      const no = i === 8, by = no ? RED : ink; if (t > 0) say(did, 610 + (1 - out(t / .16)) * 24, y + 11, 34, { font: "Work", weight: no ? 700 : 600, ink: by, alpha: done, tight: -.01 }); else say("Working", 610, y + 11, 34, { font: "Work", weight: 500, ink: "#c4bba8" }); if (t > 0) say(time, TX + 46, y + 47, 24, { weight: 500, tight: -.05, ink: no ? RED : soft_, alpha: done }); g.restore();
      g.strokeStyle = "#e6decd"; g.lineWidth = 1.5; if (i) { g.beginPath(); g.moveTo(110, y - 39); g.lineTo(LX - 40, y - 39); g.stroke(); } }); g.restore(); }
  // the lanes: white on black at first, then each in its picture's colour, and one after the other they go into the trunk
  const tint = (c) => seen < .5 ? "#fff" : c, wid = mix(2.6, 7, seen); g.save(); trace([[TX / W, 270 / H], [TX / W, 1040 / H]], soft((f - 3) / 9), mix(2.6, 9, seen), tint(ink));
  ROWS.forEach(([, , , color], i) => { const y = RY(i), no = i === 8, t = s - landing(i) + .42, first = soft((f - 3 - i * .7) / 7) * .30, go = no ? .30 + .42 * soft(t / .34) - .10 * soft((t - .42) / .2) : .30 + .70 * soft(t / .42), p = Math.max(first, s > 1 ? go * clamp((f - 6) / 6) : first), pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40, v = clamp((u - .62) / .38); pts.push([mix(LX, TX, u) / W, (y + 38 * soft(v)) / H]); }
    trace(pts, p, wid, tint(color)); const at = (u) => { const k = Math.min(39.999, u * 40), a = Math.floor(k); return [mix(pts[a][0], pts[a + 1][0], k - a) * W, mix(pts[a][1], pts[a + 1][1], k - a) * H]; };
    for (const u of [0, .15, .30, .47]) if (p >= u) { const [x, y2] = at(u); if (seen < .5) ring(x, y2, (f - 9) / 3, 8); else { g.beginPath(); g.arc(x, y2, 10, 0, TAU); g.fillStyle = "#f7f2e7"; g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke(); } }
    if (!no && s > landing(i)) { const e = spring(s - landing(i), 20, 8), z = clamp((s - landing(i)) / .4); g.beginPath(); g.arc(TX, y + 38, 16 * e, 0, TAU); g.fillStyle = color; g.fill(); g.lineWidth = 5; g.strokeStyle = "#f7f2e7"; g.stroke(); if (z < 1) { g.beginPath(); g.arc(TX, y + 38, 16 + 46 * out(z), 0, TAU); g.lineWidth = 6 * (1 - z); g.strokeStyle = color; g.stroke(); } }
    if (no && s > landing(8)) { const [x, y2] = at(p), e = spring(s - landing(8), 20, 7); g.save(); g.translate(x + 34, y2); g.scale(e, e); g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.fillStyle = RED; g.fill(); g.fillStyle = "#fff"; g.fillRect(-13, -4.5, 26, 9); g.restore(); } }); g.restore();
  if (seen < 1) say("alongside".slice(0, Math.floor(clamp((f - 2) / 8) * 9)), 190, 114, 46, { weight: 500, tight: -.04, alpha: 1 - seen * 2 }); g.restore();
}

// ---------------------------------------------------------------- grain

const GRAIN = [...Array(6)].map((_, k) => { const c = document.createElement("canvas"); c.width = c.height = 480; const x = c.getContext("2d"), d = x.createImageData(480, 480); let r = 11 + k * 977; for (let i = 0; i < d.data.length; i += 4) { r = r * 16807 % 2147483647; const v = 128 + (r / 2147483647 - .5) * 74; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; });
function grain(t, a) { const f = Math.round(t * FPS), c = GRAIN[f % 6], ox = (f * 137) % 480, oy = (f * 211) % 480; g.save(); g.globalCompositeOperation = "soft-light"; g.globalAlpha = a; for (let y = -oy; y < H; y += 480) for (let x = -ox; x < W; x += 480) g.drawImage(c, x, y); g.restore(); }

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([["Mono", 400], ["Mono", 500], ["Mono", 800], ["Work", 500], ["Work", 600], ["Work", 700]].map(([f, w]) => document.fonts.load(`${w} 60px ${f}`))); ready = true; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const cut = bar(2) - BEAT;   // the first black comes a beat early, with the drum fill
  if (t < cut) { await title(t * FPS); return grain(t, .30); } if (t >= bar(END) - .001) { await last(t - bar(END)); return grain(t, .30); } if (t >= bar(APP) - .001) return app(t - bar(APP));
  const i = SHOTS.findLastIndex((s, k) => t >= (k ? bar(s.at) : cut) - .001), s = SHOTS[i], from = i ? bar(s.at) : cut, till = bar(SHOTS[i + 1]?.at ?? APP); await shot(s, (t - from) * FPS, (till - from) * FPS); grain(t, .30);
});
