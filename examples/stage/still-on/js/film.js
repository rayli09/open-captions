// ---------------------------------------------------------------- the film. 25 frames a second.
const FPS = 25, BEAT = 4.970 / 8;          // first half: 96.6 beats a minute
const GRAB = 373, SPIN = 55, DROP = 513;   // frames: a hand on the record, it has run back, the second song lands
const LAND = 26, BAR = .6857, STOP = 30.80, AGAIN = 31.49, HOME = 43.20, WHOLE = HOME + 1, LABEL = WHOLE + 1.5, END = HOME + 4.8;   // second half, on its own clock: 87.5 beats a minute
const fr = (b) => Math.ceil(b * BEAT * FPS - 1e-6);
// from, to (in beats), middle of the picture, how near at the start and the end, and its film
const WARM = { low: [1.0, .86, .78], high: [1.03, .98, .90] }, COOL = { low: [.80, .95, 1.12], high: [.98, 1, 1.0] }, OLD = { coarse: 1, grain: 2.1, soft: .9, bleed: 1.5, vig: .2 };
const SHOTS = [
  [0, 2, .46, .90, 2.0, 2.3, { ...WARM, sat: 1, gain: 1.15, soft: 1, bleed: 1.1, grain: 1.2 }],
  [2, 2.75, .49, .5, 1.30, 1.10, { led: 9, vig: .25, gain: .8 }],
  [2.75, 3.45, .5, .5, 1.05, 1.14, { ...OLD, mono: 1, gain: 1.3, gamma: .9 }],
  [3.45, 3.95, .5, .5, 1.0, 1.08, { ...COOL, sat: 1, gain: 1.2, grain: 1.2 }],
  [3.95, 5.5, .5, .55, 1.03, 1.15, { ...WARM, sat: .95, gain: 1.2, vig: .2, bleed: 1.3 }],
  [5.5, 6.5, .5, .4, 1.1, 1.2, { ...WARM, sat: .9, gain: .82 }],
  [6.5, 7.25, .5, .75, 1.3, 1.45, { ...OLD, mono: 1, gain: 1.0, gamma: .95 }],
  [7.25, 8.5, .45, .45, 1.15, 1.3, { low: [1.05, .95, .85], high: [1.07, 1.02, .92], sat: .8, gain: .85, vig: .12, grain: .8 }],
  [8.5, 9.1, .5, .5, 1.05, 1.12, { ...COOL, sat: .9, gain: .8 }],
  [9.1, 10, .45, .45, 1.18, 1.08, { ...WARM, sat: .75, gain: .62, bleed: 1.2 }],
  [10, 10.75, .5, .5, 1.5, 1.7, { ...OLD, low: [.72, .95, 1.15], high: [1.05, 1, .92], sat: .8, gain: 1.25 }],
  [10.75, 12.5, .5, .5, 1.02, 1.1, { ...OLD, low: [1.02, .92, .86], high: [1.05, .98, .86], sat: .85, gain: .98 }],
  [12.5, 14, .5, .42, 1.02, 1.12, { ...OLD, low: [1.0, .9, .95], high: [1.08, .97, .85], sat: 1.0, gain: .86, box: [716, 540, 36] }],
  [14, 15, .5, .5, 1.02, 1.12, { ...OLD, low: [1.0, .86, .95], high: [1.08, .97, .84], sat: .9, gain: .8, box: [716, 540, 36] }],
  [15, 16.5, .5, .3, 1.02, 1.12, { ...OLD, low: [.8, .92, 1.15], high: [.95, 1, 1.04], sat: .6, gain: .72 }],
  [16.5, 17.5, .5, .4, 1.1, 1.24, { ...OLD, low: [1.1, .8, .75], high: [1.08, .90, .80], sat: .6, gain: .72 }],
  [17.5, 18.2, .5, .5, 1.1, 1.2, { ...OLD, mono: 1, gain: .6 }],
  [18.2, 19.5, .5, .5, 1.05, 1.16, { ...COOL, sat: .7, gain: .9 }],
  [19.5, 20.75, .45, .5, 1.06, 1.14, { ...WARM, sat: .6, gain: .72, box: [960, 402, 0] }],
  [20.75, 99, .5, .5, 1.03, 1.16, { ...COOL, low: [.7, .95, 1.12], mono: 1, gain: .75, vig: .22, grain: 1.5 }],
].map(([a, b, x, y, near, to, look], n) => ({ a: a * BEAT, b: b * BEAT, x, y, near, to, look, n }));
const SAID = [
  [0, 2, "Will the", { s: 1.25, x: -.25 }], [2, 2.75, "light"], [2.75, 3.45, "stay"], [3.45, 5.5, "on?", { m: "huge", hit: fr(.5), glass: fr(2.05) - 7 }],
  [5.5, 6.5, "Will", { x: -.08, y: .12, s: 1.15 }], [6.5, 7.25, "he", { x: .2, y: .12, s: 1.15 }], [7.25, 8.5, "stay", { m: "walk", ink: 1, x: .16, y: -.05 }], [8.5, 10, "standing?", { m: "scatter", snap: 10, rate: .45, s: 1.1 }],
  [10, 12.5, "Will", { x: -.27, y: -.24, s: 1.08 }], [10.45, 12.5, "they", { x: -.20, y: -.02, s: 1.08 }], [10.95, 12.5, "make it", { m: "missing", lost: 4, back: fr(.62), x: .04, y: .22, s: 1.16 }], [12.75, 15, "home?", { m: "grow", s: 1.16, y: .17 }],
  [15, 15.75, "Will", { x: .24, y: .17, s: 1.15 }], [15.75, 16.5, "it", { x: .24, y: .17, s: 1.15 }], [16.5, 17.5, "all", { x: .16, y: .27, s: 1.15 }], [17.5, 19.5, "come down?", { m: "echo", s: 1.3 }],
  [19.5, 20.75, "Or you could", { m: "type" }], [20.75, 24, "keep refreshing.", { m: "feed", n: 9, stop: fr(2), y: .06 }],
].map(([a, b, text, how = {}]) => ({ a: a * BEAT, b: b * BEAT, text, ...how }));

// ---------------------------------------------------------------- the words. Every letter stands on its own.
const SIZE = 109, FACE = "440", TIGHT = -.022;
const font = (on, size, face = FACE, family = "Read") => { on.font = `${face} ${size}px ${family}`; };
function lay(text, size) { font(W, 400); const k = size / 400, wide = W.measureText(text).width * k + TIGHT * size * (text.length - 1); return [...text].map((c, i) => [c, (W.measureText(text.slice(0, i + 1)).width - W.measureText(c).width) * k + TIGHT * size * i - wide / 2]); }
function put(c, x, y, size, turn = 0, alpha = 1) { if (c === " " || alpha <= 0) return; W.save(); font(W, size); const half = W.measureText(c).width / 2; W.translate(x + half, y); W.rotate(turn); W.globalAlpha = alpha; W.fillStyle = "#fff"; W.textAlign = "left"; W.fillText(c, -half, 0); W.restore(); }
function word(i, k, w) {   // i: frame of the film, k: frames since the word came
  const m = w.m, two = k - k % 2, red = Math.floor(i / 4), j = (n) => chance(red * 31 + w.text.length * 7 + n) - .5; let s = SIZE * (w.s ?? 1) * (1 + j(1) * .008), x = 960 + (w.x ?? 0) * 1920 + j(2) * 2.6, y = 540 + (w.y ?? 0) * 1080 + s * .23 + j(3) * 3.6, turn = j(4) * .0044;
  if (m === "grow") { const q = [.7, .84, 1][Math.min(2, k >> 1)]; y -= s * .23 * (1 - q); s *= q; }
  let L = lay(w.text, s);
  if (m === "scatter") {
    const n = L.length, order = L.map((_, q) => q).sort((a, b) => chance(a * 3 + 6) - chance(b * 3 + 6)), cells = Array.from({ length: 12 }, (_, q) => q).sort((a, b) => chance(a * 7 + 2) - chance(b * 7 + 2)), st = two / 2;
    L.forEach(([c, dx], q) => { const age = st - order.indexOf(q) * w.rate; if (age < 0) return; const size = [.28, .66, 1][Math.min(2, Math.floor(age))], cell = cells[q % 12], sx = 1920 * (.10 + .79 * (cell % 4 + .15 + .7 * chance(q + 60)) / 4), sy = 1080 * (.15 + .72 * (Math.floor(cell / 4) + .15 + .7 * chance(q + 80)) / 3), late = q < n * .55 ? 0 : q < n * .74 ? 1 : q < n - 2 ? 2 : 3, e = st - w.snap / 2 - late, p = e < 0 ? .018 * Math.min(4, Math.max(0, age - 2)) : e < 2 ? [.86, .985][Math.floor(e)] : 1; put(c, mix(sx, x + dx, p), mix(sy, y, p), s * size); });
  } else if (m === "huge") {
    if (k < w.hit) { s *= [.72, .86, 1][Math.min(2, Math.floor(k / 3))]; y = 540 - .17 * 1080 + s * .23; L = lay(w.text, s); L.forEach(([c, dx]) => put(c, x + dx, y, s)); }
    else { const e = k - w.hit; s = 520 * (e < 4 ? [.42, .97][e >> 1] : 1 + .0035 * (two - w.hit)); y = 540 + s * .22 + j(5) * 9; x += j(6) * 7; turn = j(7) * .016; L = lay(w.text, s); L.forEach(([c, dx]) => put(c, x + dx, y + dx * Math.sin(turn), s, turn)); }
  } else if (m === "missing") {
    const order = L.map((_, q) => q).sort((a, b) => chance(a * 5 + 9) - chance(b * 5 + 9));
    L.forEach(([c, dx], q) => { const z = order.indexOf(q); if (z >= w.lost) return put(c, x + dx, y, s); const e = Math.floor((k - w.back) / 2) - (z >> 1); if (e < 0) return; const d = [.30, .05][e] ?? 0; put(c, x + dx + d * 672 * (z % 2 ? 1 : -1), y + d * 1080 * (z % 3 ? .5 : -.6), s); });
  } else if (m === "echo") {
    const u = clamp(two / 14), amp = 144 * (1 - u) ** 1.5; for (let q = 0; q < 3; q++) { const side = q - 1, ph = Math.sin(two * .55 + q * 2.1) * .35 * (1 - u); L.forEach(([c, dx]) => put(c, x + dx + amp * (side + ph), y + side * s * .05 * (1 - u), s, 0, q === 1 || u >= 1 ? 1 : .62 + .3 * u)); if (u >= 1) break; }
  } else if (m === "walk") L.forEach(([c, dx], q) => { const e = Math.floor((k - q * 2) / 2); if (e < 0) return; const p = [0, .55, .9, 1][Math.min(3, e)], up = [0, .2, .12, 0][Math.min(3, e)] + (((two >> 2) + q) % 2 ? .05 : 0); put(c, x + dx - (1 - p) * s * .55, y - up * s, s, (1 - p) * -.12); });
  else if (m === "type") L.slice(0, k + 1).forEach(([c, dx]) => put(c, x + dx, y, s));
  else if (m === "feed") {
    const row = s * 1.22, u = two / w.stop, off = row * w.n * (1 - out3(u, 2.6));
    for (let q = -3; q < w.n + 7; q++) { const Y = y + off - q * row, d = Math.abs(Y - y) / row; if (Y < -s || Y > 1080 + s) continue; let a = d < .5 ? 1 : Math.max(0, .62 - d * .085); if (d >= .5 && u > .7) a *= 1 - clamp((u - .7) / .3); L.forEach(([c, dx]) => put(c, x + dx, Y, s, 0, a)); }
  } else L.forEach(([c, dx]) => put(c, x + dx, y + dx * Math.sin(turn), s, turn));
}

// ---------------------------------------------------------------- first half
const shotAt = (t) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS.at(-1);
const hand = (i, n) => { const t = i / FPS, q = n * 1.7; return [Math.sin(t * 3.1 + q) + .6 * Math.sin(t * 7.3 + q * 2), Math.cos(t * 2.7 + q) + .6 * Math.sin(t * 6.1 + q), Math.sin(t * 2.2 + q)]; };
// Lays frame i of a shot on S. near, turn: more of both.
async function lens(i, s, near = 1, turn = 0, t = i / FPS + .0001) {
  const im = await picture(`shots/${String(i).padStart(3, "0")}`), u = clamp((t - s.a) / (Math.min(s.b, 23.99 * BEAT) - s.a)), [a, b, c] = hand(i, s.n), z = s.near * (s.to / s.near) ** (1 - (1 - u) ** 1.35) * 1.012 * near;
  const [w, h] = s.look.box?.[0] ? [s.look.box[0] * 2, s.look.box[1] * 2] : [1920, 1080], k = Math.max(w / im.width, h / im.height) * z, X = clamp((s.x + a * .0022) * im.width, w / 2 / k, im.width - w / 2 / k), Y = clamp((s.y + b * .0022) * im.height, h / 2 / k, im.height - h / 2 / k);
  S.setTransform(1, 0, 0, 1, 0, 0); S.fillStyle = "#0b0a0a"; S.fillRect(0, 0, 1920, 1080); S.translate(960, 540); S.rotate(.0032 * c + turn); S.imageSmoothingQuality = "high"; S.scale(k, k); S.drawImage(im, -X, -Y); S.setTransform(1, 0, 0, 1, 0, 0);
}
const wordsAt = (i, t) => { wipe(W); let ink = 1; for (const w of SAID) if (t >= w.a && t < w.b) { word(i, Math.round((t - w.a) * FPS), w); if (w.ink) ink = -1; } return ink; };
async function question(i) {
  const t = i / FPS + .0001, s = shotAt(t), since = (t - s.a) * FPS, left = (s.b - t) * FPS, how = { ...s.look }; how.ink = wordsAt(i, t);
  if (s.n === 0) {   // it turns, then goes into the flame
    const u = clamp((t - 1.18 * BEAT) / (.82 * BEAT)); await lens(i, s, Math.exp(u ** 2.4 * Math.log(6)), .16 * u * u); how.zoom = u > .15 ? .30 * u : 0; how.gain = mix(how.gain, .3, u);
    if (u > .02) { const z = Math.exp(u ** 2.2 * Math.log(9)); wipe(W); W.translate(960, 540); W.scale(z, z); W.translate(-960, -540); W.save(); word(i, i, SAID[0]); W.restore(); how.wordsoft = 1 + 4 * u * u; how.ink = 1 - clamp((u - .42) / .3); }
    return film(i, shotOn, how);
  }
  if (s.n === 1 && since < 9) { const v = 1 - (1 - since / 9) ** 2.5; await lens(i, s, 1.35 - .35 * v, -.10 * (1 - v)); how.zoom = .12 * (1 - v); } else await lens(i, s);
  if ([5, 14, 18].includes(s.n) && since < 3) how.smear = 150 / (1 + Math.floor(since) * 1.8);
  if ([4, 9].includes(s.n) && left < 3) how.smear = 52 * (4 - left);
  if (s.n === 12 && since < 3) how.gain *= 1.25 - .08 * since;
  const big = SAID[3]; if (s.n === 4) { const k = Math.round((t - big.a) * FPS); if (k >= big.glass) how.glass = 1 + Math.floor((k - big.glass) / 2) * .8; how.tooth = .3; }
  film(i, shotOn, how);
}

// ---------------------------------------------------------------- the record is spun back, and the film with it
// How bright each frame of the first half is, so that running back over it doesn't flash.
let LUM = []; const lit = (n) => LUM[clamp(Math.round(n), 0, GRAB - 1)] ?? 60;
const back = (x) => (GRAB - 1) * (1 - (.11 * x + .89 * x ** 2.05));
async function rewind(i) {
  const j = i - GRAB; wipe(W);
  if (j < SPIN) {
    const a = back(j / SPIN), b = back(Math.max(0, j - 1.5) / SPIN), n = Math.min(6, Math.max(2, Math.floor(Math.abs(a - b)) + 2)), stack = rewind.on ??= sheet(), K = stack.getContext("2d"); let light = 0;
    for (let q = 0; q < n; q++) { const f = clamp(Math.floor(mix(a, b, q / n)), 0, GRAB - 1), t = f / FPS + .0001; light += lit(f) / n; await lens(f, shotAt(t)); wordsAt(f, t); K.globalAlpha = 1 / (q + 1); K.drawImage(shotOn, 0, 0); K.drawImage(wordsOn, 0, 0); }
    let slow = lit(back(0)); for (let q = 0; q <= j; q++) slow += (lit(back(q / SPIN)) - slow) * .3;
    const v = j / SPIN; wipe(W); return film(i, stack, { ...OLD, mono: 1, gain: mix(1.35, .58, ease(j / 18)) * clamp(slow / Math.max(light, 1), .35, 1.7), gamma: 1.1, zoom: v > .15 ? .045 * v : 0, sat: 0, vig: .25 });
  }
  const t = i / FPS, e = (j - SPIN) / (DROP - GRAB - SPIN), u = clamp((t - 17.9) / 1.6), z = Math.exp(-(u ** 2.3) * Math.log(150)), k = ease((u - .55) / .35) * (1 - ease((t - 20.3) / .16));
  await lens(Math.max(0, Math.round(11 * (1 - e * 1.6))), SHOTS[0], 1.02, 0, 0);
  const pulse = .55 * Math.exp(-Math.max(0, t - 19.0) * 5) * (t >= 19.0 ? 1 : 0);
  if (t >= 19.0 && t < 20.3) { const L = lay("Still on.", 62); L.forEach(([c, dx]) => put(c, 960 + dx, 690, 62)); }
  film(i, shotOn, { ...SHOTS[0].look, point: [mix(.5, .42, ease(u * 1.4)) * 1920, mix(540, 850, ease(u * 1.4)), u > 0 ? Math.min(z, .9999) : 1, 1.15 * u ** 1.5], dot_: k * (1 + pulse), hush: 1 - ease((t - 20.26) / .12), ink: ease((t - 19.0) / .12) * (1 - ease((t - 20.24) / .1)) * .9 });
}

// ---------------------------------------------------------------- second half: everything on one curve, one thing a beat
const WORLDS = ["moon", "putto", "gills", "sixth", "venus", "ladies", "snow", "boar", "sun", "vigeri", "record", /* the stop */
  "dragon", "iris", "tondo", "earth", "arms", "pucci", "bubble", "race", "io", "tray", "city", "actaeon", "paris", "ember", "putto2", "pluto", "ladies2", "jade", "dial", "vigeri2", "boar2", "moon", "tray2", "dragon2", "snow", "race2", "venus", "arms2", "gills", "sixth2", "iris", "actaeon2", "dawn"];
const LIT = new Set(["gills", "ladies_", "snow", "bubble", "ember", "tondo", "dawn"]);   // pale above the curve: the words are ink
const CUTS = (() => { const L = []; let t = LAND; for (let q = 0; q < 3; q++, t += BAR) L.push([t, t + BAR]); for (; t + BAR / 2 <= STOP + .05; t += BAR / 2) L.push([t, t + BAR / 2]); L.at(-1)[1] = AGAIN; t = AGAIN; for (let q = 0; q < 4; q++, t += BAR) L.push([t, t + BAR]); for (; t + BAR / 2 <= HOME + .05; t += BAR / 2) L.push([t, t + BAR / 2]); L.at(-1)[1] = HOME; return L; })();
const LINES = [[LAND + 2 * BAR, STOP, "Everything changes."], [STOP, AGAIN + 4 * BAR, "Something breaks."], [AGAIN + 4 * BAR, AGAIN + 11 * BAR, "We keep watch."], [AGAIN + 11 * BAR, HOME, "You sleep."]];
const RIM = 2150, TOP = 572;
function onRim(on, s, up, draw) { on.save(); on.translate(960, TOP + RIM); on.rotate(s / RIM); on.translate(0, -RIM - up); draw(); on.restore(); }
function alongRim(i, text, size, gap) { const L = lay(text, size), red = Math.floor(i / 4), r = RIM + gap; font(W, size); for (const [c, dx] of L) { if (c === " ") continue; const half = W.measureText(c).width / 2; onRim(W, (dx + half) * RIM / r + (chance(red) - .5) * 2, gap, () => { font(W, size); W.textAlign = "center"; W.fillStyle = "#fff"; W.fillText(c, 0, 0); }); } }

// The product: ninety days as ninety bars, right under the rim of whatever the world is made of. One of them had a bad minute.
const DAYS = 90, STEP = 20.4, BAD = 24, GREEN = "#7dffb4", RED = "#ff4b30";
const daysAt = (t) => { if (t >= HOME) return DAYS; const q = CUTS.findIndex(([a, b]) => t >= a - .001 && t < b - .001); return q < 11 ? Math.round((q + 1) * (BAD + 1) / 11) : BAD + 1 + Math.round((q - 10) * (DAYS - BAD - 1) / (CUTS.length - 11)); };
function days(t) {
  const n = daysAt(t), before = t < LAND + .001 ? 0 : daysAt(Math.max(LAND, (CUTS.findLast(([a]) => t >= a - .001)?.[0] ?? LAND) - .02)), since = t - (CUTS.findLast(([a]) => t >= a - .001)?.[0] ?? LAND);
  for (let i = 0; i < n; i++) onRim(P, (i - (DAYS - 1) / 2) * STEP, 0, () => {
    const bad = i === BAD, fresh = i >= before && t < HOME ? clamp(1 - since / .16) : 0, down = bad && t < AGAIN, h = (down ? 84 : bad ? 62 : 44) * (1 + .35 * fresh);
    P.shadowColor = "rgba(0,0,0,.55)"; P.shadowBlur = 10; P.shadowOffsetY = 2; P.fillStyle = bad ? RED : fresh ? "#eafff2" : GREEN; P.beginPath(); P.roundRect(-5.6, 13, 11.2, h, 4); P.fill();
  });
}
const text = (s, x, y, { size = 40, face = "600", family = "Sans", colour = "#1a1512", align = "left", alpha = 1 } = {}) => { P.save(); P.globalAlpha *= alpha; P.font = `${face} ${size}px ${family}`; P.textAlign = align; P.fillStyle = colour; stage.says(s, () => P.fillText(s, x, y)); P.restore(); };
function notice(t) {   // what it says when it happens
  if (t < STOP || t >= AGAIN + 7 * BAR) return; const back_ = t >= AGAIN + 2 * BAR, w = 860, h = 212, x = 960 - w / 2, y = 734, late = t - STOP, k = late < .08 ? .94 : 1;
  P.save(); P.translate(960, y + h / 2); P.scale(k, k); P.translate(-960, -y - h / 2); P.shadowColor = "rgba(0,0,0,.6)"; P.shadowBlur = 60; P.shadowOffsetY = 20; P.fillStyle = "#f5efe3"; P.beginPath(); P.roundRect(x, y, w, h, 30); P.fill(); P.shadowColor = "transparent";
  const c = back_ ? "#159a57" : "#e0391f", beat = back_ ? 0 : Math.exp(-((late % (BAR / 2)) * 7)); P.globalAlpha = .25 * beat; P.fillStyle = c; P.beginPath(); P.arc(x + 78, y + 84, 24 + 26 * (1 - beat), 0, 7); P.fill(); P.globalAlpha = 1; P.beginPath(); P.arc(x + 78, y + 84, 20, 0, 7); P.fill();
  if (back_) { P.strokeStyle = "#f5efe3"; P.lineWidth = 5; P.lineCap = P.lineJoin = "round"; P.beginPath(); P.moveTo(x + 69, y + 85); P.lineTo(x + 76, y + 92); P.lineTo(x + 88, y + 77); P.stroke(); }
  text(back_ ? "Checkout is back" : "Checkout is down", x + 126, y + 104, { size: 62, family: "Read", face: "500" });
  text(back_ ? "Down for 41 seconds" : t < AGAIN + BAR ? "3:12 at night" : "Restarting it", x + 126, y + 162, { size: 35, face: "500", colour: "#6d6052" }); text("Unmoved", x + w - 48, y + 162, { size: 35, colour: "#6d6052", align: "right" });
  P.restore();
}
function home(i, t) {   // the edge of the planet, and what it was all for
  wipe(W, P); const u = t - HOME, lift = 1080 * (.30 - .012 * u - .10 * ease((u - 1.8) / 2.4) ** 1.3), sky = sheet_.getContext("2d"); sky.fillStyle = "#0e0e12"; sky.fillRect(0, 0, 1920, 1080);
  const g = sky.createRadialGradient(960, TOP + lift + RIM, RIM - 430, 960, TOP + lift + RIM, RIM + 650), all = 1080; for (const [at, c] of [[-.4, "13,11,14"], [-.012, "16,12,17"], [-.004, "92,30,22"], [0, "232,96,40"], [.01, "246,142,58"], [.022, "232,178,150"], [.04, "150,166,176"], [.075, "66,112,140"], [.13, "26,52,74"], [.22, "15,22,30"], [.6, "14,14,17"]]) g.addColorStop((at * 1080 + 432) / 1082 > 1 ? 1 : (at * 1080 + 432) / 1082, `rgb(${c})`); sky.fillStyle = g; sky.fillRect(0, 0, 1920, 1080);
  const side = sky.createLinearGradient(0, 0, 1920, 0); side.addColorStop(0, "rgba(10,10,13,.55)"); side.addColorStop(.52, "rgba(10,10,13,0)"); side.addColorStop(1, "rgba(10,10,13,.5)"); sky.fillStyle = side; sky.fillRect(0, 0, 1920, 1080);
  P.save(); P.translate(0, lift); days(t); if (t >= LABEL) { const a = ease((t - LABEL) / .25); P.globalAlpha = a;
    onRim(P, (BAD - (DAYS - 1) / 2) * STEP, 0, () => { P.fillStyle = "#ffb9a8"; P.fillRect(-1, 66, 2, 30); text("41 seconds", 0, 138, { size: 38, colour: "#ffd3c6", align: "center", face: "500" }); });
    onRim(P, 0, 0, () => text("90 days", 0, 138, { size: 38, colour: "#e9e4da", align: "center", face: "500" })); onRim(P, (89 - (DAYS - 1) / 2) * STEP, 0, () => text("99.999% up", 0, 138, { size: 38, colour: "#a9ffcd", align: "right", face: "500" })); } P.restore();
  if (u > .22) { const s = 176, L = lay("Unmoved", s), red = Math.floor(i / 4); L.forEach(([c, dx], q) => put(c, 960 + dx + (chance(red + q) - .5) * 1.4, 1080 * .40, s)); }
  if (t >= WHOLE) { const s = 62, L = lay("Uptime monitoring for SaaS teams", s); L.forEach(([c, dx]) => put(c, 960 + dx, 1080 * .40 + 98, s)); }
  film(i, sheet_, { grain: 1.2, vig: .12, sat: 1, bleed: .7, soft: .3, hush: ease((END - t) / .5) ** (t > END - .5 ? 1 : 0) });
}
const sheet_ = sheet();
async function curve(i) {
  const t = LAND + (i - DROP) / FPS + .0001; if (t >= HOME) return home(i, t); wipe(W, P);
  const q = Math.max(0, CUTS.findIndex(([a, b]) => t >= a - .001 && t < b - .001)), hold = t > STOP - .4 && t < AGAIN ? Math.min(t, STOP) : t, name = WORLDS[q], line = LINES.find(([a, b]) => t >= a - .001 && t < b - .001), p = (t - LAND) / (HOME - LAND);
  days(t); notice(t); if (line) alongRim(i, line[2], 108 + 46 * p, 46 + 8 * p);
  film(i, await picture(`worlds/${name}`), { kind: 1, spin: (q % 2 ? -1 : 1) * (hold - CUTS[q][0]) * 130 - 40, sat: 1.02, soft: .35, vig: .14, grain: .95, bleed: .8, ink: LIT.has(name) ? -1 : 1 });
}

const ready = Promise.all([...["440 90px Read", "500 90px Read", "500 30px Sans", "600 30px Sans"].map((f) => document.fonts.load(f)), fetch("js/lum.json").then((r) => r.json()).then((l) => { LUM = l; })]);
stage.draw(async (t) => { await ready; const i = Math.round(t * FPS); wipe(W, P); return i < GRAB ? question(i) : i < DROP ? rewind(i) : curve(i); });
