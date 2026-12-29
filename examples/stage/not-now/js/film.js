// ---------------------------------------------------------------- the page, the crowd and the one who keeps the door

// What is said and shown, and the colours, are in `words.js`.
const { paper: PAPER, ink: INK, them: THEM, keeper: DARK } = FILM.colours, { RED, ASLEEP, NAVY } = FILM.colours.balls, GAPS = RED.map((v, k) => [112, 22, 20][k] * v / [1, .315, .185][k]).map((v) => clamp(v, 8, 150));
// What shows between the sleepers is nearly as light as they are, and the page blushes as the flood begins: red dots tearing past a white page flash nine times a second,
// and more than three can cause seizures.
const GAPS_ASLEEP = [225, 186, 176], BLUSH = RED.map((v, k) => clamp([225, 110, 85][k] * v / [1, .315, .185][k], 70, 235));
const [page, over] = ["page", "over"].map((id) => Object.assign(document.getElementById(id), { width: dotsCanvas.width, height: dotsCanvas.height }).getContext("2d")), logo = new Image(); if (LOGO) logo.src = `assets/${LOGO}`;
let SIZE = pick(116, 140); const LEFT = pick(236, 90);
const letter = (g, s, x, y, size, color = INK) => { g.font = `${size}px Letter`; g.fillStyle = color; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };
const label = (g, s, x, y, size, weight, color, align = "left") => { g.font = `${weight} ${size}px Label`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(s, x, y); };
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const lift = (g, blur, y, color) => { g.shadowBlur = blur; g.shadowOffsetY = y; g.shadowColor = color; }, flat = (g) => { g.shadowBlur = 0; g.shadowOffsetY = 0; g.shadowColor = "transparent"; };

// ---------------------------------------------------------------- the letter being written

// When each character is there: [text, line, from when, seconds a letter].
const BROKEN = (() => { const s = FILM.letter[1], w = s.split(" "); let k = 1; for (let i = 2; i < w.length; i++) if (Math.abs(w.slice(0, i).join(" ").length * 2 - s.length) < Math.abs(w.slice(0, k).join(" ").length * 2 - s.length)) k = i; return [w.slice(0, k).join(" "), w.slice(k).join(" ")]; })(); // its second line, for a tall page
const TYPED = [[FILM.letter[0], LINE1, -2, .05], ...(TALL ? BROKEN.map((s, i) => [s, i ? LINE2 : HALFWAY, -.62 + (i ? BROKEN[0].length * .045 : 0), .045]) : [[FILM.letter[1], LINE2, -.62, .045]]), [FILM.rest[0], LINE3, 14.95, .52 / FILM.rest[0].length], [FILM.rest[1], LINE3, 16.15, .51 / FILM.rest[1].length], [FILM.rest[2], LINE3, 18.5, .1]];
const ANSWER = [FILM.answer, LINE2, T.fresh, Math.min(.085, 1.7 / FILM.answer.length)];
const KEYS = []; for (const [s, , from, each] of [...TYPED, ANSWER]) [...s].forEach((c, i) => { const at = from + i * each + (i % 3) * .012; if (at >= 0) KEYS.push({ at, space: c === " " }); });
const GONE = (t) => ramp(t, T.reply, T.reply + .55);
function writing(t) {
  const a = [], g = page; g.font = `${SIZE}px Letter`; let caret = [LEFT, LINE1];
  const add = (s, x0, y, n) => { let x = x0; for (let i = 0; i < n; i++) { const w = g.measureText(s.slice(0, i + 1)).width; a.push({ c: s[i], x: x0 + w - g.measureText(s[i]).width, w: g.measureText(s[i]).width, y }); x = x0 + w; } caret = [x, y]; };
  if (t < T.fresh - .05) {
    const ends = {}, runs = []; let total = 0; for (const [s, y, from, each] of TYPED) { const n = clamp(Math.floor((t - from) / each) + 1, 0, s.length); if (n > 0) { runs.push([s, y, n]); total += n; } }
    let left = Math.ceil(total * (1 - GONE(t))); for (const [s, y, n] of runs) { const m = Math.min(n, left); if (m <= 0) break; add(s, ends[y] || LEFT, y, m); ends[y] = caret[0]; left -= m; }
    if (!a.length) caret = [LEFT, LINE2];
  } else { const [s, y, from, each] = ANSWER; add(s, LEFT, y, clamp(Math.floor((t - from) / each) + 1, 0, s.length)); if (!a.length) caret = [LEFT, y]; }
  return { a, caret };
}
const SHOVES = PATH.hits.filter((h) => h.i < FIRST.length && h.t < T.flood + .8 && h.force > .2);
const recent = (t) => KEYS.some((k) => t >= k.at && t - k.at < .35) || t < .5;
function drawWriting(t) {
  const { a, caret } = writing(t), g = page, fade = 1 - soft((t - T.clear) / .35); if (fade <= 0) return; g.save(); g.globalAlpha = fade * (TALL && t < T.sink ? 1 - .7 * soft((t - 6) / .9) : 1); // tall: balls crossing dark letters would flicker
  a.forEach((l, i) => {
    let dy = 0, turn = 0; const cx = l.x + l.w / 2; for (const h of SHOVES) { const s = t - h.t; if (s < 0 || s > 1.2) continue; const d = cx - h.x, near = Math.exp(-Math.abs(d) / 170) * (Math.abs(FIRST[h.i].floor - l.y) < 100 ? 1 : .25), late = s - Math.abs(d) / 2600; if (late > 0) { const e = Math.exp(-6.5 * late); dy -= Math.sin(late * 17) * e * 46 * near * h.force; turn += Math.sin(late * 15) * e * .16 * near * h.force * Math.sign(d); } }
    const r = Math.sin(i * 12.9898 + l.y) * 43758.5453, u = r - Math.floor(r), mess = soft((t - 4.4 - (LINE3 - l.y) / 500) / 1.1) * (1 - spring((t - 13.95 - (l.y - LINE1) / 700 - u * .15) * 1.5, 8, 6));
    dy += mess * (u - .3) * 40; turn += mess * (u - .5) * .75; g.save(); g.translate(cx + mess * (u - .5) * 30, l.y - 34 + dy); g.rotate(turn); letter(g, l.c, -l.w / 2, 34, SIZE); g.restore();
  });
  if (t < 5 || t > 14.2) if (recent(t) || (t * 1.9) % 1 < .55) { g.fillStyle = THEM; g.fillRect(caret[0] + 7, caret[1] - 90, 6, 114); }
  g.restore();
}

// Late sun through a window moves across the page while nobody interrupts.
const DUSK = (t) => soft((t - 14.6) / 5.2) * (1 - soft((t - T.clear) / .9));
function drawPaper(t) {
  const g = page, d = DUSK(t); g.setTransform(Z, 0, 0, Z, 0, 0); g.globalAlpha = 1; flat(g); const at = (a, b) => a.map((v, i) => Math.round(mix(v, b[i], d))).join(); g.fillStyle = PAPER; g.fillRect(0, 0, W, H);
  const blush = soft((t - T.flood) / .9) * (t < T.sink ? 1 : 0); if (blush > 0) { g.globalAlpha = blush; g.fillStyle = `rgb(${BLUSH.map(Math.round).join()})`; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  if (d > 0) { const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, `rgb(${at([246, 242, 234], [226, 211, 206])})`); l.addColorStop(1, `rgb(${at([246, 242, 234], [203, 187, 199])})`); g.fillStyle = l; g.fillRect(0, 0, W, H); }
  const sun = soft((t - 13.9) / 1.6) * (1 - soft((t - T.clear) / .8)); if (sun <= 0) return;
  g.save(); g.filter = "blur(9px)"; g.globalAlpha = sun; const go = (t - 14) * 92; g.transform(pick(1, 1.4), pick(.10, .14), pick(-.42, -.6), pick(1, 1.4), pick(330, 260) + go, pick(-120, 100)); g.fillStyle = `rgba(255,${Math.round(mix(252, 226, d))},${Math.round(mix(240, 186, d))},${mix(.85, .72, d)})`;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.fillRect(i * 268, j * 372, 246, 348); g.restore();
}

// ---------------------------------------------------------------- what everybody says

function chip(g, x, y, s, app, p, { faint = 0, side = 0, after = 0 } = {}) {
  if (p <= 0) return; g.save(); g.font = "600 31px Label"; const w = Math.max(g.measureText(s).width, 60) + 52, h = app ? 92 : 62; let left = clamp(Math.max(x - w / 2 + side, after), 30, W - 30 - w);
  g.globalAlpha = clamp(p * 2.2) * (1 - faint); g.translate(x, y); g.scale(.6 + .4 * p, .6 + .4 * p); g.translate(left - x, -h); lift(g, 34, 12, "rgba(60,20,20,.20)"); g.fillStyle = "#fffdf9"; round(g, 0, 0, w, h, 24); g.fill(); flat(g);
  if (app) { label(g, app, 26, 35, 21, 600, "#a08d86"); label(g, s, 26, 70, 31, 600, "#2b2126"); } else label(g, s, 26, 42, 31, 600, "#2b2126"); g.restore();
}

// ---------------------------------------------------------------- who looks where

const sleepAt = (b, i) => { if (b.late) return b.at + .78; if (b.sleep === undefined) { const p = where(i, T.shh + .3) || MID; b.sleep = T.shh + .32 + Math.hypot(p.x - MID.x, p.y - MID.y) / 980 + b.seed * .14; } return b.sleep; };
const blinkOf = (t, seed, every = 2.6) => { const s = (t + seed * 9) % (every + seed); return s < .16 ? Math.abs(s - .08) / .08 : 1; };
const toward = (p, x, y, far = .62) => { const dx = x - p.x, dy = p.y - y, d = Math.hypot(dx, dy) || 1, k = far * Math.min(1, d / 260); return [dx / d * k, dy / d * k]; };
const blend = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];

function crowd(t) {
  const list = [], hero = keeper(t);
  balls.forEach((b, i) => {
    const p = where(i, t); if (!p || (b.late && t > b.at + 6) || p.y > H + 160) return; const age = t - b.at, nap = sleepAt(b, i), down = soft((t - nap) / .3);
    let look = [(b.seed - .5) * .5, -.28], open = 1, mouth = 0, q = p.q, spin = (b.seed - .5) * .5;
    // On the way down they look down; then at the page, at each other, and at last, all of them, at you.
    const idle = Math.floor(t * .9 + b.seed * 7), a = dice(idle * 31 + i)(), c = dice(idle * 17 + i * 3)(), glance = [(a - .5) * .9, (c - .5) * .5]; look = blend(look, glance, soft((age - .5) / .3) * soft((t - 1) * 2)); if (t > 5.4) look = blend(look, [0, 0], soft((t - 7.2 - b.seed * 1.1) / .3));
    if (i === 0 && t < T.flood + .3) { const k = (at, v) => { look = blend(look, v, soft((t - at) / .14)); }; look = [0, -.2]; k(.75, [0, .04]); k(1.62, [-.6, .1]); k(2.25, [-.55, .4]); k(2.95, [0, .02]); k(3.6, [.5, .25]); open = soft((t - .62) / .12); spin = -.05; }
    else if (i < FIRST.length && age < 1) open = .4 + .6 * soft((age - .3) / .15);
    if (b.say && age > .45) mouth = .075 * Math.abs(Math.sin(age * 17)) * (1 - soft((age - 1.25) / .15)) * (t < T.blink ? 1 : 0);
    if (t > 5 && t < T.full + .3) q += Math.sin(t * 40 + i) * .012;
    open *= t > T.blink - .8 && t < T.shh ? 1 : blinkOf(t, b.seed); if (t > T.blink - .05 && t < T.blink + .2) open *= clamp(Math.abs(t - T.blink - .07) / .08);
    if (hero && !b.late && t < 16) { const d = Math.hypot(p.x - MID.x, p.y - MID.y), s = soft((t - T.push - .12 - d / 2400) / .2); look = blend(look, toward(p, hero.x, hero.y), s); open *= 1 + .5 * s * (1 - soft((t - T.push - 1) / .4)); }
    if (b.late) { look = toward(p, HOME.x, HOME.y, .5 * soft((age - .35) / .2)); mouth = .09 * soft(age / .2) * (1 - soft((t - nap) / .12)); }
    open *= 1 - down; look = blend(look, [(b.seed - .5) * .3, -.22], down); spin = mix(spin, (b.seed - .5) * 1.1, down);
    if (down > 0) q += Math.sin(Math.min(1, (t - nap) / .7) * Math.PI) * -.07 + down * (.045 + .02 * Math.sin((t - nap) * 1.9 + b.seed * 2));
    // Whoever tears past in the flood, or sinks with the heap, is seen as one colour: how fast, over a tenth of a second.
    const was = where(i, t - .05) || p, next = where(i, t + .05) || p, speed = Math.hypot(next.x - was.x, next.y - was.y) / .1, rush = t > T.flood && t < 15.4 && !b.late ? (t < T.sink ? pick(.7, .92) * soft((speed - pick(250, 120)) / pick(450, 380)) : .95 * soft((speed - 80) / 220)) : 0;
    list.push({ rush, x: p.x, y: p.y, r: b.r, q, look, open, mouth, spin, layer: b.z, coat: RED.map((v, k) => mix(mix(v, mix(ASLEEP[k], v, b.seed * .16), down), BLUSH[k] / 255, TALL && t < T.sink ? .38 * rush : 0)), b, i, age, down });
  });
  return list.sort((a, b) => b.layer - a.layer || a.i - b.i);
}

// The keeper's face, by the clock: [when, look, open].
const FACE = [[T.push, [0, -.1], .1], [T.push + .32, [0, 0], 1.05], [10.35, [-.62, .02], 1], [10.8, [.62, .02], 1], [11.12, [0, .0], .8], [12.45, [0, 0], 1], [T.hop + .1, [.5, -.1], 1], [13.8, [-.25, .06], 1], [15.0, [-.62, .2], 1], [15.95, [-.62, .42], 1.1], [16.2, [-.66, .1], .62], [16.6, [0, .02], .8], [16.95, [-.42, .45], 1.1], [17.2, [-.5, .05], .62], [17.6, [-.64, .2], .9], [17.95, [-.55, .42], 1], [18.2, [-.62, .02], .5], [18.8, [0, 0], .85], [ROSA + .12, [-.34, .42], 1.5], [ROSA + .75, [-.6, 0], 1.45], [20.2, [0, .02], 1.1], [T.card + .2, [-.55, .42], 1.1], [T.reply, [-.6, .25], 1], [24.7, [0, .02], 1], [T.name + .15, [-.4, .2], 1.1], [T.name + .95, [0, .0], 1.05], [29.2, [0, 0], 1]].map(([at, [x, y], open]) => [at, TALL && at > 13.5 && at < 24 && x < -.2 ? [x * .6, .5] : [x, y], open]); // on a tall page the letter is above him
// Where he lands: at the full stop in the name, else behind it.
const WORD = FILM.name.replace("•", ""), SPOT = FILM.name.includes("•") ? FILM.name.indexOf("•") : WORD.length, GAP = 116;
const NAME_Y = pick(572, 900); let NAME = 330, nameX = 0, nameW = 0;
function theKeeper(t) {
  const k = keeper(t); if (!k) return null; let { x, y, r } = k, q = 0, mouth = 0, i = FACE.findLastIndex((f) => t >= f[0]); const now = FACE[i], prev = FACE[Math.max(0, i - 1)], p = soft((t - now[0]) / .15); let look = blend(prev[1], now[1], p), open = mix(prev[2], now[2], p) * (t > 13 && t < 28.6 ? blinkOf(t, .37, 3.1) : 1);
  q -= .10 * Math.sin(clamp((t - T.push) / .5) * TAU) * (1 - ramp(t, T.push, T.push + .6));
  const s = t - T.shh; if (s > -.18 && s < 1.25) { mouth = .085 * soft((s + .1) / .12) * (1 - soft((s - 1) / .15)); q += -.05 * soft((s + .1) / .2) * (1 - soft((s - 1) / .25)); }
  const wobble = (at, by) => { const d = t - at; if (d > 0 && d < 1.4) q += by * Math.exp(-6 * d) * Math.cos(d * 21); }; q += .16 * soft((t - T.hop + .2) / .17) * (1 - soft((t - T.hop) / .1)); wobble(T.hop + .95, .26);
  // A small "shh" for each late one, a start for Rosa, a nod.
  for (const l of LATE) { const d = t - l.at - .7; if (d > -.05 && d < .55) mouth = .08 * soft((d + .05) / .08) * (1 - soft((d - .4) / .12)); }
  const j = t - ROSA - .3; if (j > 0 && j < .5) y -= 95 * 4 * (j / .5) * (1 - j / .5); wobble(ROSA + .8, .22); const nod = t - 20.18; if (nod > 0 && nod < .36) q += .13 * Math.sin(nod / .36 * Math.PI);
  // And at the end he is the full stop.
  const e = ramp(t, T.name - .02, T.name + .78); if (e > 0) { const to = { x: nameX + nameW + 58, y: NAME_Y - 50 }, g = parab(e, { x, y }, to, 330); q += e < 1 ? -.07 : 0; x = g.x; y = g.y; r = mix(r, 50, soft(e)); } wobble(T.name + .78, .28);
  if (t > 28.85) { const b = t - 28.85; if (b < .3) open *= Math.abs(b - .15) / .15; }
  return { x, y, r, q, look, open, mouth, hero: true, layer: 0, coat: NAVY };
}

// Rosa's falls like all the others, and is let in.
function rosa(t) {
  if (t < ROSA || t > T.card + .36) return null; const x = pick(1196, 470), base = H - 256, r = 66, land = .56, s = t - ROSA; let y, q = 0; if (s < land) { y = mix(-90, base, (s / land) ** 2); q = -.08; } else { const d = s - land; q = .24 * Math.exp(-6 * d) * Math.cos(d * 22); y = base; const u = s - 1.1; if (u > 0) y -= 0; }
  const up = ramp(t, T.card - .12, T.card + .3); const pos = up > 0 ? parab(up, { x, y }, CARD.from, 90) : { x, y }; if (up <= 0) q += .15 * soft((t - T.card + .3) / .14);
  const self = { x: pos.x, y: pos.y }; let look = s < .9 ? [0, -.25] : s < 1.25 ? toward(self, HOME.x, HOME.y, .6) : [.3 * (1 - soft((s - 1.25) / .15)), .05]; return { ...self, r, q, look, open: s < 1 ? 1.15 : blinkOf(t, .2), mouth: s > .7 && s < 1.15 ? .07 * Math.abs(Math.sin(s * 16)) : 0, layer: 0, coat: RED, a: 1 - soft((t - T.card - .32) / .04) };
}
const CARD = pick({ size: 1, x: 960, y: 486, from: { x: 420, y: 452 } }, { size: .88, x: 540, y: 720, from: { x: 65, y: 690 } });
function card(t) {
  const s = t - T.card - .28, leave = soft((t - T.reply - .02) / .3); if (s <= 0 || leave >= 1) return; const g = over, p = spring(s, 10, 9); g.save(); g.translate(CARD.x, CARD.y); g.scale(CARD.size, CARD.size); g.translate(-960, -486); const w = mix(132, 1130, p), h = mix(132, 316, p), cx = mix(420, 960, p), cy = mix(452, 486, p) - 40 * leave; g.save(); g.globalAlpha = clamp(s * 24) * (1 - leave); lift(g, 90, 34, "rgba(50,20,40,.34)"); const c = soft(s / .2); g.fillStyle = `rgb(${[mix(RED[0] * 240, 255, c), mix(RED[1] * 247.6, 253, c), mix(RED[2] * 259.5, 249, c)].map(Math.round).join()})`; round(g, cx - w / 2, cy - h / 2, w, h, mix(66, 52, p)); g.fill(); flat(g);
  g.save(); round(g, cx - w / 2, cy - h / 2, w, h, mix(66, 52, p)); g.clip(); g.globalAlpha *= soft((s - .16) / .2); const x = cx - 565, y = cy - 158; g.beginPath(); g.arc(x + 108, y + 110, 54, 0, TAU); g.fillStyle = THEM; g.fill(); letter(g, FILM.card.sign, x + Math.round(109 - SIGN / 2), y + 134, 68, "#fffdf9");
  label(g, FILM.card.from, x + 196, y + 84, 34, 600, "#8d7b78"); label(g, FILM.card.when, x + 1072, y + 84, 28, 500, "#b3a49f", "right"); label(g, FILM.card.say, x + 194, y + 148, 54, 600, "#241a22");
  const press = 1 - .06 * soft((t - T.reply + .32) / .08) * (1 - soft((t - T.reply + .16) / .1)); g.save(); g.translate(x + 316, y + 236); g.scale(press, press); g.fillStyle = press < .97 ? "#0f1430" : DARK; round(g, -122, -39, 244 + YES, 78, 39); g.fill(); label(g, FILM.card.yes, YES / 2, 12, 34, 600, "#fffdf9", "center"); g.restore(); label(g, FILM.card.no, x + 480 + YES, y + 248, 34, 600, "#a4938f"); g.restore(); g.restore(); g.restore();
}
// What the app itself shows: one line, and a number that goes up without a sound.
function status(t) {
  const p = soft((t - 14.75) / .4) * (1 - soft((t - T.clear + .1) / .3)); if (p <= 0) return; const g = over, n = FILM.app.count + LATE.filter((l) => t > l.at + .8).length; g.save(); g.globalAlpha = p; g.translate(0, -20 * (1 - p)); if (TALL) { const z = Math.min(1.35, 900 / (452 + STATE)); g.translate(LEFT, 190); g.scale(z, z); g.translate(-236, -96); } lift(g, 26, 8, "rgba(60,30,50,.16)"); g.fillStyle = DARK; round(g, 236, 96, 452 + STATE, 74, 37); g.fill(); flat(g); g.fillStyle = "#fffdf9"; for (const d of [-7, 7]) { g.beginPath(); g.ellipse(276 + d, 133, 3.8, 7.5, 0, 0, TAU); g.fill(); }
  label(g, FILM.app.state, 304, 144, 30, 600, "#fffdf9"); label(g, FILM.app.wait(n), 396 + MODE, 144, 30, 500, "#b9c0e4"); g.restore();
}
function shh(t) {
  const s = t - T.shh; if (s < 0 || s > 1.35) return; const g = over, go = soft((s - .85) / .4); g.save(); g.globalAlpha = clamp(s * 14) * (1 - go); const size = HUSH; g.font = `${size}px Letter`; [...FILM.hush].reduce((x, c, i) => { const p = spring((s - i * .055) * 1.4, 9, 7), w = g.measureText(c).width; if (p > 0) { g.save(); g.translate(x + go * 60, pick(646, 680) + (1 - p) * 60); lift(g, 40, 10, "rgba(90,10,10,.35)"); letter(g, c, 0, 0, size, "#fffaf2"); g.restore(); } return x + w; }, pick(1200, W / 2 - g.measureText(FILM.hush).width / 2)); g.restore();
}
function name(t) {
  const s = t - T.name; if (s < -.05) return; const g = over; if (LOGO) { const p = spring((s - .05) * 1.25, 7, 7); if (p > 0) { g.save(); g.globalAlpha = clamp((s - .05) * 9); g.drawImage(logo, nameX, NAME_Y + 20 - logo.height * LOGO_AT + (1 - p) * 90, logo.width * LOGO_AT, logo.height * LOGO_AT); g.restore(); } } else [...WORD].reduce((x, c, i) => { const p = spring((s - .05 - i * .045) * 1.25, 7, 7); g.font = `${NAME}px Letter`; const w = g.measureText(WORD.slice(0, i + 1)).width; if (p > 0) { g.save(); g.globalAlpha = clamp((s - .05 - i * .045) * 9); const d = s - .78, bump = d > 0 ? Math.sin(d * 18) * Math.exp(-7 * d) * -26 * Math.exp(-(i < SPOT ? SPOT - 1 - i : i - SPOT) * .7) : 0; letter(g, c, x + (i >= SPOT ? GAP : 0), NAME_Y + (1 - p) * 90 + bump, NAME); g.restore(); } return nameX + w; }, nameX);
  FILM.lines.forEach((l, i) => { const q = soft((s - 1.25 - i * .75) / .4); if (q <= 0) return; g.save(); g.globalAlpha = q; if (TALL) label(g, l, W / 2, 1060 + i * 90 + (1 - q) * 22, Math.min(60, 50 * 920 / LONGEST), 500, i ? FILM.colours.strong : "#5b5564", "center"); else label(g, l, (i ? 976 : 944) + TIP, 700 + (1 - q) * 22, 50, 500, i ? FILM.colours.strong : "#5b5564", i ? "left" : "right"); g.restore(); });
}

// Lines that would not fit stop the film, by name. The name gets smaller instead, and buttons and the pill wider.
let LAST = 0, HUSH = 250, SIGN = 0, YES = 0, STATE = 0, MODE = 0, TIP = 0, LONGEST = 0, LOGO_AT = 1;
function fit() {
  const g = over, long = [], wide = (s, f) => { g.font = f; return g.measureText(s).width; }, fits = (what, s, f, most) => { const w = wide(s, f); if (w > most) long.push(`${what} "${s}" is ${Math.round(w)} wide, ${most} fit`); return w; };
  if (TALL) SIZE = Math.min(140, ...[FILM.letter[0], ...BROKEN, FILM.rest.join(""), FILM.answer].map((s) => 140 * 880 / wide(s, "140px Letter"))); else for (const i of [0, 1]) fits(`letter ${i + 1}`, FILM.letter[i], `${SIZE}px Letter`, [860, 1330][i]); LAST = fits("rest", FILM.rest.join(""), `${SIZE}px Letter`, 860); fits("answer", FILM.answer, `${SIZE}px Letter`, 1400);
  FILM.first.forEach(([app, say], i) => { fits(`first ${i + 1}`, say, "600 31px Label", 520); fits(`first ${i + 1}, from`, app, "600 21px Label", 300); }); FILM.more.forEach((s) => fits("more", s, "600 31px Label", 440)); FILM.late.forEach((s) => fits("late", s, "600 31px Label", 440));
  if (FILM.first.length !== 6 || FILM.more.length !== 12 || FILM.late.length !== 3) long.push("first needs 6, more 12 and late 3"); HUSH = Math.min(250, 250 * 640 / wide(FILM.hush, "250px Letter"));
  fits("card.from", FILM.card.from, "600 34px Label", 560); fits("card.say", FILM.card.say, "600 54px Label", 880); YES = Math.max(0, fits("card.yes", FILM.card.yes, "600 34px Label", 420) + 70 - 244);
  MODE = Math.max(0, wide(FILM.app.state, "600 30px Label") - 87); const w = fits("app.wait", FILM.app.wait(FILM.app.count + 3), "500 30px Label", 620); STATE = Math.max(0, w + MODE - 268);
  const [a, b] = FILM.lines.map((s) => wide(s, "500 50px Label")); LONGEST = Math.max(a, b); if (!TALL && a + b > 1660) long.push(`lines: ${Math.round(a + b)} wide together, 1660 fit`); TIP = Math.max(0, a - 860) - Math.max(0, b - 860);
  SIGN = wide(FILM.card.sign, "68px Letter"); NAME = Math.min(330, 330 * pick(1480, 850) / wide(WORD, "330px Letter")); g.font = `${NAME}px Letter`; if (long.length) throw new Error(`words.js: ${long.join("; ")}`);
}

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([LOGO && logo.decode(), document.fonts.load("90px Letter"), document.fonts.load("500 30px Label"), document.fonts.load("600 30px Label")]); over.font = `${NAME}px Letter`; fit(); nameW = over.measureText(WORD.slice(0, SPOT)).width; nameX = W / 2 - (over.measureText(WORD).width + 108) / 2; if (LOGO) { LOGO_AT = Math.min(pick(1100, 800) / logo.width, pick(240, 260) / logo.height); nameW = logo.width * LOGO_AT; nameX = W / 2 - (nameW + 108) / 2; } ready = true; }
  over.setTransform(Z, 0, 0, Z, 0, 0); over.globalAlpha = 1; flat(over); over.clearRect(0, 0, W, H); drawPaper(t); drawWriting(t);
  const list = crowd(t), end = theKeeper(t), r = rosa(t);
  // Their words lie on the page, so whoever comes later buries them.
  if (t < 9) for (const o of list) if (o.b.say && !o.b.late) chip(page, o.x, o.y - o.r - 26, o.b.say, o.b.app, spring(o.age - (o.b.hold || .62), 11, 9) * (o.age > (o.b.hold || .62) ? 1 : 0), { faint: TALL ? Math.max(soft((o.y - 1050) / 260), o.b.app ? soft((t - T.flood - .35) / .5) : 0) : 0 }); // tall: gone before they flicker on the way down
  for (const o of list) if (o.b.late) chip(page, o.x, Math.min(o.y - o.r - 22, pick(700, 1560)), o.b.say, null, spring(o.age - .42, 11, 9) * (o.age > .42 ? 1 : 0), { faint: soft((o.age - 1.6) / .4), after: pick(LEFT + LAST + 60, 0) });
  if (r && t < T.card - .1) chip(page, r.x, r.y - r.r - 26, FILM.card.from, null, spring(t - ROSA - .5, 11, 9) * (t > ROSA + .5 ? 1 : 0));
  // Behind the crowd is more crowd: where somebody sits above, no paper shows between them.
  const packed = soft((t - 8.6) / .2) * (1 - soft((t - T.sink + .1) / .2)); if (packed > 0) { const pale = soft((t - T.shh - .5) / 1); page.globalAlpha = packed; page.fillStyle = `rgb(${GAPS.map((v, k) => Math.round(mix(v, GAPS_ASLEEP[k], pale))).join()})`; page.fillRect(0, 0, W, H); page.globalAlpha = 1; }
  if (t > 4.6 && t < 16) for (const o of list) if (!(TALL && t < T.sink && o.rush > .3) && ((t > 8.5 && t < 13 && o.y < 230) || list.filter((p) => p.y < o.y - 18 && Math.hypot(p.x - o.x, p.y - o.y) < (p.r + o.r) * 1.12).length > 1)) { page.fillStyle = `rgb(${GAPS.map((v, k) => Math.round(mix(v, GAPS_ASLEEP[k], o.down))).join()})`; page.beginPath(); page.arc(o.x, o.y, o.r * 1.16, 0, TAU); page.fill(); }
  if (end && t < T.hop + .5) { const pale = soft((t - T.shh - .3) / .4); page.fillStyle = `rgb(${GAPS.map((v, k) => Math.round(mix(v, GAPS_ASLEEP[k], pale))).join()})`; page.beginPath(); page.arc(MID.x, MID.y, Math.min(end.r, keeper(t).r) * 1.16 * (1 - soft((t - T.hop) / .5)), 0, TAU); page.fill(); }
  if (end) list.push(end); if (r) list.push(r); drawDots(list, DUSK(t) * .55);
  shh(t); status(t); card(t); name(t);
});
