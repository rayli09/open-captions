// ---------------------------------------------------------------- the film

// Three things are drawn badly, measured as if it mattered, and come out real, mistakes and all. The fourth is an app.
const ACTS = [
  { thing: "chair", noun: "a chair", from: 0, plan: 1.95, real: 4.35, dive: 6.85, seed: 5 },
  { thing: "lamp", noun: "a lamp", from: 7.15, plan: 8.75, real: 10.55, dive: 12.95, seed: 22, on: 11.55 },
  { thing: "dog", noun: "a dog", from: 13.15, plan: 15.05, real: 16.95, dive: 20.35, seed: 41 },
];
const T = { app: 20.62, plan: 22.75, ask: 24.0, keep: 25.35, real: 25.75, press: 27.55, name: 29.75, end: 34 };
const RISE = 1.05, DIVE = .62;

const pose = (act, t) => {
  const s = t - act.from, r = t - act.real, turn = out((t - act.plan - .15) / 1.7) * .5 + soft((t - act.plan - .15) / 1.7) * .5;
  const base = act.thing === "chair" ? { yaw: .42, pitch: .24, far: 9.6, look: [0, 1.02, 0], lens: 2950, x: 1190, y: 560 } : act.thing === "lamp" ? { yaw: .12, pitch: .16, far: 9.6, look: [.1, 1.12, 0], lens: 3080, x: 1160, y: 560 } : { yaw: .16, pitch: .15, far: 9.8, look: [.0, 1.12, 0], lens: 3050, x: 1140, y: 580 };
  const c = { ...base, yaw: base.yaw + (act.thing === "lamp" ? -TAU : TAU) * turn + .05 * Math.max(0, r), far: base.far - .07 * Math.max(0, s) };
  const d = t - act.dive; if (d > 0) { const thing = THINGS[act.thing], q = clamp(d / DIVE), e = q * q * q, gap = thing.gap ? thing.gap.reduce((a, b) => add(a, b, .25), [0, 0, 0]) : add(thing.hood.at, thing.hood.ax, -.3); c.look = between(c.look, gap, soft(q * 1.7)); c.x = mix(c.x, 960, soft(q)); c.y = mix(c.y, 540, soft(q)); c.far = mix(c.far, thing.gap ? .13 : .30, 1 - (1 - q) ** 3 * (1 + 2 * q) * 1.0); if (!thing.gap) { c.yaw = mix(c.yaw, base.yaw - TAU + .9, soft(q)); c.pitch = mix(c.pitch, -.45, soft(q)); } else { c.yaw = mix(c.yaw, base.yaw + TAU - base.yaw * .8, soft(q)); c.pitch = mix(c.pitch, .03, soft(q)); } }
  return view(c);
};
const state = (act, t) => {
  const r = t - act.real - RISE; if (act.thing === "chair") { const b = clamp((r + .1) / .38), land = r - .28; return { book: r > -.1 ? out(b) : 0, tip: r < -.3 ? 0 : -.055 * (r < .16 ? soft((r + .3) / .2) : Math.exp(-5 * (r - .16)) * Math.cos((r - .16) * 24)) }; }
  if (act.thing === "lamp") return { on: t > act.on ? (t < act.on + .07 ? .7 : t < act.on + .13 ? .15 : 1) : 0 };
  const walk = soft((r + .15) / .4) * (1 - soft((t - act.dive + .45) / .35)); return { go: walk, step: Math.max(0, r) * 1.25, wag: Math.max(0, r) * 15, up: spring(r + .3, 9, 5) };
};
// How high the real thing has come: the paper above the line, the studio below it.
const level = (act, t) => { const p = clamp((t - act.real) / RISE); return mix(H + 10, -10, p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2); };

function title(act, t) {
  const a = t - act.from - .1, r = t - act.real - RISE * .62, off = soft((t - act.dive) / .25), X = 120, size = 124; if (a < 0 || off >= 1) return; g.save(); g.globalAlpha = 1 - off;
  const show = (say, y, p, ink) => { if (p <= 0) return; g.save(); g.beginPath(); g.rect(0, y - size, W, size * 1.32); g.clip(); words(say, X, y + (1 - out(p)) * size * 1.3, size, { ink }); g.restore(); };
  const dark = act.thing === "lamp" ? "#fdf3da" : INK; const ink = r > 0 ? dark : INK;
  if (r <= 0) { show("You drew", 235, a / .35, ink); show(act.noun + ".", 235 + size, (a - .14) / .35, ink); } else { show("It's", 235, r / .3, ink); show(act.noun + ".", 235 + size, 1, ink); }
  g.restore();
}

function scene(act, t) {
  const thing = THINGS[act.thing], cam = pose(act, t), st = state(act, t), y = level(act, t), m = soft((t - act.plan) / .5);
  if (t > act.real) { g.drawImage(solid(thing, thing.parts(st), cam, { on: st.on || 0, seed: Math.round(t * 60), below: y - 4, skip: hidden(act, t) }), 0, 0); }
  if (y > 0) {
    g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); paper(clamp((t - act.plan) / .6)); const flat = thing.parts({}); drawing(flat, cam, (t - act.from - .15) / (act.plan - act.from - .4), m, act.seed);
    thing.notes.forEach((n, i) => note(n, cam, (t - act.plan - 1.0 - i * .17) / .4)); g.restore();
    if (t > act.real) { g.fillStyle = RED; g.fillRect(0, y - 3, W, 6); }
  }
  // the title changes colour where the line has passed
  title(act, t);
}
// The way through: a hole in the thing, with the next sheet behind it.
function opening(act, t) {
  const thing = THINGS[act.thing], cam = pose(act, t), q = clamp((t - act.dive) / DIVE), fade = soft((q - (act.thing === "dog" ? .46 : thing.gap ? .34 : .15)) / .34);
  return { q, fade, edge: thing.gap ? thing.gap.map((p) => cam.see(p)) : rim(cam, add(thing.hood.at, thing.hood.ax, -.06), thing.hood.ax, .50 * soft(q * 3), 160) };
}
// A circle that surely lies in the hole: nobody sees the thing there, so it needn't be worked out.
function hidden(act, t) {
  if (t < act.dive) return [0, 0, 0]; const { edge, fade } = opening(act, t); if (fade < 1) return [0, 0, 0]; const n = edge.length, x = edge.reduce((a, p) => a + p[0] / n, 0), y = edge.reduce((a, p) => a + p[1] / n, 0); let r = 1e9;
  edge.forEach((a, i) => { const b = edge[(i + 1) % n], w = [b[0] - a[0], b[1] - a[1]], p = clamp(((x - a[0]) * w[0] + (y - a[1]) * w[1]) / (w[0] ** 2 + w[1] ** 2 || 1)); r = Math.min(r, Math.hypot(a[0] + w[0] * p - x, a[1] + w[1] * p - y)); }); return [x, y, r * .97];
}
function hole(act, t, next) {
  if (t < act.dive) return; const { q, fade, edge } = opening(act, t); g.save(); g.beginPath(); edge.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  if (q >= 1) g.rect(0, 0, W, H); g.clip(); g.globalAlpha = fade; next(); g.restore();
}

// ---------------------------------------------------------------- the fourth drawing

const APP = { w: 1040, h: 800 }, GERALD = { yaw: 0, pitch: .10, far: 10, look: [0, 1.2, 0], lens: 2480 };
const shape = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const LABELS = [["Who waters", 62, 132, 88], ["Gerald?", 62, 226, 88], ["19 days dry", 66, 306, 40]], BUTTON = { x: 64, y: 560, w: 330, h: 128, turn: -.087 };
const loopOf = (x, y, w, h) => smooth([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], 60);
const turned = (f) => { g.save(); g.translate(BUTTON.x + BUTTON.w / 2, BUTTON.y + BUTTON.h / 2); g.rotate(BUTTON.turn); f(BUTTON.w, BUTTON.h); g.restore(); };
const gerald = (X, Y) => view({ ...GERALD, x: X + 725, y: Y + 452 });

function appDrawn(X, Y, t) {
  const p = (t - T.app) / 1.85, m = soft((t - T.plan) / .5), plant = THINGS.plant.parts({}), step = (a, b) => clamp((p - a) / (b - a));
  drawing(plant, gerald(X, Y), step(.45, .9), m, 71);
  g.save(); g.translate(X, Y);
  g.globalAlpha = 1 - m; felt(shaky(loopOf(0, 0, APP.w, APP.h), 90, 1.6), step(0, .28), mix(16, 3, m)); turned((w, h) => { felt(shaky(loopOf(-w / 2, -h / 2, w, h), 93, 1.2), step(.82, .93), 14); if (p > .92) words("I do", 0, 26, 84, { font: "Pen", weight: 400, align: "center", tight: 0 }); });
  LABELS.forEach(([say, x, y, size], i) => { const q = step(.24 + i * .08, .34 + i * .08); if (q <= 0) return; g.save(); g.beginPath(); g.rect(x - 10, y - size * 1.1, q * 620, size * 1.5); g.clip(); words(say, x, y, size * 1.22, { font: "Pen", weight: 400, tight: 0 }); g.restore(); });
  if (m > 0) { g.globalAlpha = m; g.strokeStyle = RULE; g.lineWidth = 2.6; shape(0, 0, APP.w, APP.h, 28); g.stroke(); turned((w, h) => { shape(-w / 2, -h / 2, w, h, h / 2); g.stroke(); g.font = "700 60px Say"; g.letterSpacing = "-2px"; g.textAlign = "center"; g.lineWidth = 2; g.strokeText("I do", 0, 20); g.setLineDash([18, 8]); g.lineWidth = 1.3; g.beginPath(); g.moveTo(-w * .7, 0); g.lineTo(w * .7, 0); g.stroke(); g.setLineDash([]); }); g.textAlign = "left"; for (const [say, x, y, size] of LABELS) { g.font = `700 ${size}px Say`; g.letterSpacing = `${size * -.035}px`; g.lineWidth = 2; g.strokeText(say, x, y); g.lineWidth = 1; g.beginPath(); g.moveTo(x - 20, y + .5); g.lineTo(x + 560, y + .5); g.stroke(); } }
  g.restore();
}
function appReal(X, Y, t) {
  const done = t - T.press - .12, up = spring(done, 8, 5), cam = gerald(X, Y); g.save(); g.shadowColor = "rgba(30,30,60,.22)"; g.shadowBlur = 60; g.shadowOffsetY = 26; g.fillStyle = "#cfeec9"; shape(X, Y, APP.w, APP.h, 28); g.fill(); g.restore();
  g.save(); shape(X, Y, APP.w, APP.h, 28); g.clip(); g.drawImage(solid(THINGS.plant, THINGS.plant.parts({ up }), cam, { seed: Math.round(t * 60) }), 0, 0);
  if (done > 0) for (let i = 0; i < 9; i++) { const r = chance(i + 60), s = done - .02 - r() * .25, x = X + 640 + r() * 190, y = Y + 120 + s * s * 1500 + s * 300; if (s > 0 && y < Y + 520) { g.fillStyle = "#3b8cf0"; g.beginPath(); g.ellipse(x, y, 8, 17, 0, 0, TAU); g.fill(); } }
  g.translate(X, Y); for (const [say, x, y, size] of LABELS.slice(0, 2)) words(say, x, y, size, { ink: "#173a24" });
  const ok = soft(done / .25); g.save(); g.beginPath(); g.rect(40, 262, 620, 66); g.clip(); words("19 days dry", 66, 306 - 60 * ok, 40, { ink: "#3d6b4b", weight: 600 }); words("Watered just now", 66, 306 + 60 * (1 - ok), 40, { ink: "#3d6b4b", weight: 600 }); g.restore();
  const hit = Math.abs(t - T.press) < .09 ? .95 : 1; turned((w, h) => { g.scale(hit, hit); g.shadowColor = "rgba(20,60,30,.30)"; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = "#173a24"; shape(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.shadowColor = "transparent"; words(done > .05 ? "Thank you" : "I do", 0, 20, 58, { ink: "#f3ffe9", align: "center" }); });
  g.restore();
}
function hand(x, y, down) { g.save(); g.translate(x, y); g.scale(down ? 1.75 : 1.95, down ? 1.75 : 1.95); g.shadowColor = "rgba(0,0,0,.35)"; g.shadowBlur = 9; g.shadowOffsetY = 4; g.fillStyle = INK; g.strokeStyle = "#fff"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); [[0, 0], [0, 23], [5.6, 18], [9.4, 26.6], [13.4, 24.8], [9.7, 16.4], [17, 16.2]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.shadowColor = "transparent"; g.stroke(); g.restore(); }

// The app itself: the drawing on its sheet, and beside it what was found.
const FOUND = [["1 window", ""], ["2 lines of heading", ""], ["1 plant", "sad"], ["1 button", "5° crooked"]];
function product(t) {
  const q = soft((t - T.plan - .1) / .7), X = mix(790, 118, q), Y = mix(140, 186, q), P = 1310, lift = 1 - q; const p = clamp((t - T.real) / RISE), y = mix(Y + APP.h + 60, Y - 60, p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2);
  paper(clamp((t - T.plan) / .6));
  g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); appDrawn(X, Y, t); g.restore();
  if (t > T.real) { g.save(); g.beginPath(); g.rect(0, y, P - 30, H); g.clip(); appReal(X, Y, t); g.restore(); if (p < 1) { g.fillStyle = RED; g.fillRect(X - 60, y - 3, APP.w + 120, 6); } }
  if (q < 1) { g.save(); g.globalAlpha = 1 - soft((t - T.plan) / .25); const a = t - T.app - .05; g.beginPath(); g.rect(0, 111, W, 164); g.clip(); words("You drew", 120, 235 + (1 - out(a / .35)) * 160, 124); g.restore(); g.save(); g.globalAlpha = 1 - soft((t - T.plan) / .25); g.beginPath(); g.rect(0, 235, W, 164); g.clip(); words("an app.", 120, 359 + (1 - out((a - .14) / .35)) * 160, 124); g.restore(); }
  if (q > 0) {
    g.save(); g.fillStyle = "#fff"; g.shadowColor = "rgba(30,30,60,.10)"; g.shadowBlur = 30; g.fillRect(0, -96 * lift, W, 96); g.fillRect(P + 640 * lift, 96, W - P, H); g.shadowColor = "transparent"; g.fillStyle = "#e6e2d8"; g.fillRect(0, 95 - 96 * lift, W, 2); g.fillRect(P + 640 * lift, 96, 2, H);
    g.translate(0, -96 * lift); words("Somehow", 44, 64, 46, { weight: 800 }); words("gerald.jpg", 300, 62, 28, { weight: 500, font: "Note", ink: "#8a8578" }); g.restore();
    g.save(); g.translate(P + 56 + 640 * lift, 0); const made = t - T.real - RISE * .7;
    if (made < 0) { words("In your drawing", 0, 212, 50); FOUND.forEach(([a, b], i) => { const s = out((t - T.plan - .55 - i * .16) / .3), Y = 296 + i * 66; if (s <= 0) return; g.globalAlpha = s * (t > T.keep ? 1 - soft((t - T.real) / .4) : 1); words(a, 0, Y, 34, { weight: 600 }); words(b, 498, Y, 27, { weight: 500, font: "Note", ink: RED, align: "right" }); g.fillStyle = "#e6e2d8"; g.fillRect(0, Y + 20, 498, 2); }); g.globalAlpha = 1;
      const a = t - T.ask; if (a > 0) { const s = spring(a, 10, 9), press = t > T.keep - .02 && t < T.keep + .12; g.save(); g.globalAlpha = clamp(a / .12) * (1 - soft((t - T.keep - .35) / .3)); g.translate(249, 760); g.scale(mix(.9, 1, s), mix(.9, 1, s)); g.translate(-249, -760); g.fillStyle = "#f3f0e8"; shape(-24, 610, 546, 330, 30); g.fill(); words("The button is crooked.", 12, 688, 43); words("Keep it that way?", 12, 740, 43); g.fillStyle = t > T.keep ? "#1c9a53" : INK; shape(12, 796, 232, 92, 46); g.fill(); words(t > T.keep ? "Kept" : "Keep it", 128, 855, 38, { ink: "#fff", align: "center" }); g.strokeStyle = "#bdb7a8"; g.lineWidth = 2.5; shape(262, 796, 232, 92, 46); g.stroke(); words("Fix it", 378, 855, 38, { align: "center" }); g.restore(); } }
    else { const s = out(made / .35); g.save(); g.beginPath(); g.rect(-10, 110, 600, 300); g.clip(); words("It's", 0, 250 + (1 - s) * 150, 124); words("an app.", 0, 374 + (1 - out((made - .1) / .35)) * 150, 124); g.restore(); g.globalAlpha = clamp((made - .3) / .3); g.fillStyle = "#1c9a53"; g.beginPath(); g.arc(12, 466, 10, 0, TAU); g.fill(); words("Live, with a crooked button", 38, 477, 32, { weight: 600, ink: "#4c493f" }); g.save(); g.translate(0, 620 + 60 * (1 - out((made - .3) / .5))); g.scale(.36, .36); appDrawn(0, 0, T.plan); g.restore(); g.globalAlpha = 1; }
    g.restore();
  }
  // the pointer
  const at = [[T.ask + .2, 1500, 1150], [T.keep - .12, 1470, 858], [T.keep + .5, 1470, 858], [T.press - .22, 118 + 250, 186 + 640], [T.press + .5, 368, 826], [T.press + 1.3, 420, 1000]]; let k = at.findLastIndex((a) => t >= a[0]); if (k >= 0) { const a = at[k], b = at[Math.min(k + 1, at.length - 1)], e = soft((t - a[0]) / (b[0] - a[0] || 1)); hand(mix(a[1], b[1], e), mix(a[2], b[2], e) - 60 * Math.sin(Math.PI * e) * (k === 2 ? 1 : 0), Math.abs(t - T.keep) < .09 || Math.abs(t - T.press) < .09); }
}
// The name is drawn too, and the dog comes along.
function finale(t) {
  if (t < T.name) return product(t);
  const s = t - T.name, y = mix(H + 10, -10, soft((s - .95) / .95)), step = s * 1.25, walk = 1 - soft((s - 2.55) / .4), thing = THINGS.dog;
  if (y < H) { const x = mix(2480, 1500, out((s - .7) / 2.1) * .35 + soft((s - .5) / 2.3) * .65); g.save(); g.translate(W, 0); g.scale(-1, 1); g.drawImage(solid(thing, thing.parts({ go: walk, step, wag: s * 15, up: spring(s - 2.7, 9, 5) }).map((p) => ({ ...p })), view({ yaw: .22, pitch: .13, far: 11, look: [0, 1.0, 0], lens: 2250, x: W - x, y: 740 }), { seed: Math.round(t * 60), below: y - 4 }), 0, 0); g.restore(); }
  if (y > 0) { g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); paper(); g.save(); g.beginPath(); g.rect(0, 0, 110 + 1000 * clamp((s - .15) / .75), H); g.clip(); words("Somehow", 112, 450, 300, { font: "Pen", weight: 400, tight: 0 }); g.restore(); g.restore(); }
  if (y < H) { g.save(); g.beginPath(); g.rect(0, Math.max(0, y), W, H); g.clip(); words("Somehow", 106, 450, 236, { weight: 800, tight: -.045 }); g.restore(); if (y > 0) { g.fillStyle = RED; g.fillRect(0, y - 3, W, 6); } }
  [["Draw it badly.", 2.0], ["It still works.", 2.45]].forEach(([say, a], i) => { const p = (s - a) / .35; if (p > 0) { g.save(); g.beginPath(); g.rect(0, 500 + i * 82, W, 84); g.clip(); words(say, 120, 564 + i * 82 + (1 - out(p)) * 84, 70, { weight: 600 }); g.restore(); } });
}

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([500, 600, 700, 800].map((w) => document.fonts.load(`${w} 60px Say`)).concat(document.fonts.load("400 60px Pen"), [400, 500, 700].map((w) => document.fonts.load(`${w} 30px Note`)))); ready = true; }
  g = sheet; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.letterSpacing = "0px";
  for (let i = 0; i < 3; i++) { const act = ACTS[i], next = ACTS[i + 1]; if (t < act.dive + DIVE) { scene(act, t); hole(act, t, () => next ? scene(next, Math.max(t, next.from)) : product(Math.max(t, T.app))); return; } }
  finale(t);
});
