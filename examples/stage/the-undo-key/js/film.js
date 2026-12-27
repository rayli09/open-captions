// ---------------------------------------------------------------- the film

// On a keyboard every mistake can be taken back. So the undo key gets up and helps where there is no undo: an ice cream,
// a mug, a day's worth of dominoes, and then the customers an AI agent has just deleted.
const T = { up: 3.55, ice: 4.55, mug: 8.5, line: 12.35, app: 17.25, name: 26.4, end: 31.7 };
const INK = "#1f1a17", GRAVITY = 15, LIFT = .30;

// ---------------------------------------------------------------- the words

// Painted on the wall behind the things. They are typed, and taken back the way they came.
function say(text, x, y, size, { ink = INK, weight = 800, align = "left", tight = -.035, alpha = 1, font = "Say" } = {}) { g.save(); g.globalAlpha *= alpha; g.font = `${weight} ${size}px ${font}`; g.letterSpacing = `${tight * size}px`; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = ink; g.fillText(text, x, y); const w = g.measureText(text).width; g.restore(); return w; }
function typed(lines, n, x, y, size, o = {}) { let left = Math.floor(n); lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, left)); if (s) say(s, x, y + i * size * 1.02, size, o); left -= l.length; }); }
// "You drop it." is typed, stays, goes back letter by letter while time does, and "You didn't." takes its place.
function verdict(act, t, x, y, size, ink) { const a = act.lines, n = a.join("").length, b = act.after, m = b.join("").length, p = t < act.press ? (t - act.say) * 34 : n - (t - act.press) * n / .42; typed(a, Math.min(n, p), x, y, size, { ink }); if (t > act.then) typed(b, Math.min(m, (t - act.then) * 34), x, y, size, { ink }); }

// ---------------------------------------------------------------- the key

// It gets about by hopping. Each stop says when it lands, where, how high the hop into it was and how long it took.
function hop(t, stops, size = 1) {
  let k = stops.findLastIndex((s) => t >= s.t - s.d); if (k < 0) return null; const s = stops[k], from = stops[k - 1] ?? { p: s.from, yaw: s.yaw0 ?? 0 }, next = stops[k + 1]; const f = (t - s.t + s.d) / s.d; let p, y = 1, tip = [0, 0], yaw;
  if (f < 1) { p = between(from.p, s.p, f); p[1] = mix(from.p[1], s.p[1], f) + s.h * 4 * f * (1 - f); const v = Math.abs(1 - 2 * f); y = 1 + .22 * v * Math.min(1, s.h) * (f < .5 ? 1 : 1); yaw = mix(from.yaw ?? 0, s.yaw ?? 0, soft(f)); const lean = Math.sin(f * TAU) * .28 * (s.lean ?? 1), d = sub(s.p, from.p), l = Math.hypot(d[0], d[2]) || 1; tip = [d[2] / l * -lean, d[0] / l * lean]; if (s.spin) tip = [tip[0] + s.spin * soft(f) * TAU, tip[1]]; }
  else { p = s.p.slice(); yaw = s.yaw ?? 0; const q = t - s.t, hard = s.hard ?? .32; y = 1 - hard * Math.exp(-9 * q) * Math.cos(q * 26); if (next) { const c = clamp(1 - (next.t - next.d - t) / .13); y *= 1 - .26 * soft(c); } }
  const wide = 1 / Math.sqrt(Math.max(.3, y)); return { p, y, air: f < 1, m: all(move(...p), turn([0, 1, 0], yaw), move(0, KEYH * size / 2, 0), turn([1, 0, 0], -tip[0]), turn([0, 0, 1], -tip[1]), move(0, -KEYH * size / 2, 0), grow(size * wide, size * y, size * wide)) };
}
const hero = (h, more) => [HERO, h ? [{ m: h.m, c: RED, dark: false, gloss: .75, mark: markOf("undo"), rough: .4, ...more }] : []];

// ---------------------------------------------------------------- one: the keyboard

// what is typed when; the red key takes a word away each time
const LETTER = [..."you absolute"].map((c, i) => [.05 + i * .098 + (hash(i, 9) - .5) * .03, c]), BACKS = [1.62, 1.94], THANKS = [..."thank you!"].map((c, i) => [2.32 + i * .088 + (hash(i, 4) - .5) * .02, c]);
const PRESSES = [...LETTER, ...THANKS.map(([a, c]) => [a, c === "!" ? "1" : c])].map(([a, c]) => [a, c]).concat(BACKS.map((a) => [a, "undo"]));
const pressed = (c, t) => { let d = 0; for (const [a, k] of PRESSES) if (k === c) { const s = t - a; if (s > -.05 && s < .2) d = Math.max(d, s < 0 ? soft((s + .05) / .05) : 1 - soft((s - .04) / .11)); } return d; };
const HOME = [SPOT.undo.x, LIFT, SPOT.undo.z];
function keyboard(t, { gone = false, tune = 0 } = {}) {
  const keys = {}; for (const k of BOARD) { if (k.c === "undo") continue; const d = pressed(k.c, t), special = k.c.length > 1 && !/^f\d/.test(k.c); (keys[k.w] ??= []).push({ m: move(k.x, LIFT - .15 * d, k.z), c: hex(special ? "#cfc4b2" : "#f4ede1"), dark: true, gloss: .35, mark: markOf(k.c), rough: .6 }); }
  return [...Object.entries(keys).map(([w, l]) => [KEYS[w], l]), [CASE, [{ m: move(7.5, -.42, 3.12), c: hex("#e6dccb"), gloss: .4, rough: .6 }]], [PLATE, [{ m: move(7.5, .14, 3.12), c: hex("#4a4038"), gloss: .2 }]], [STEM, [{ m: move(HOME[0], .20, 0), c: hex("#8d2417"), gloss: .5 }]]];
}
function first(t) {
  const stops = [{ t: T.up + .30, d: .30, from: HOME, p: HOME, h: .55, lean: 0, hard: .3 }, { t: T.up + 1.35, d: .72, p: [-.6, 1.2, 5.6], h: 2.6, yaw: .3, spin: 1 }], d = pressed("undo", t), h = t > T.up - .15 ? hop(Math.max(t, T.up), stops) : { m: move(HOME[0], LIFT - .17 * d, HOME[2]) };
  if (t <= T.up && t > T.up - .15) h.m = all(move(...HOME), grow(1, 1 - .2 * soft((t - T.up + .15) / .15), 1));
  const p = t / 4.6, cam = seen([mix(-2.3, -2.0, p), mix(3.7, 3.25, p), mix(6.9, 6.3, p)], [2.0, .15, .55], 2050, 800, 800);
  g.clearRect(0, 0, W, H); let line = "Dear Kevin, "; const n1 = LETTER.filter(([a]) => t > a).length, n2 = THANKS.filter(([a]) => t > a).length; let tail = "you absolute".slice(0, n1); if (t > BACKS[0]) tail = "you "; if (t > BACKS[1]) tail = ""; if (n2) tail = "thank you!".slice(0, n2);
  if (t < T.up + .05) { say("Dear Kevin,", 120, 210, 138); const w = say(tail, 120, 352, 138); if (t % .8 < .5 || n1 < 12 || n2) { g.fillStyle = "#e8402a"; g.fillRect(120 + (tail ? w + 8 : 0), 244, 9, 124); } }
  else typed(["Undo should", "work everywhere."], (t - T.up - .05) * 46, 120, 210, 138);
  show([...keyboard(t), hero(h)], cam, { ground: hex("#d8cdbb"), mid: [4, .3, 3], half: 7, deep: 9, reach: .9, wide: .010, soften: 210, sharp: Math.hypot(3.6, 3.1, 6.2), beyond: 9.2, dim: .84, back: 5, seed: t * 60 });
}

// ---------------------------------------------------------------- two: an ice cream

const ICE = { from: T.ice, say: T.ice + .30, press: T.ice + 2.28, then: T.ice + 2.86, lines: ["You drop it."], after: ["You didn’t."] };
// Time inside the accident: it runs until the key comes down, then back to the start, quicker.
const inside = (act, t, quick = 2.0, long = 9) => { const top = Math.min(act.press - act.from, long); return t < act.press ? Math.min(t - act.from, long) : Math.max(0, top - (soft((t - act.press) / .25) * .25 + Math.max(0, t - act.press - .25)) * quick * (1 + (t - act.press) * .6)); };
const fall = (h) => Math.sqrt(2 * h / GRAVITY);
function iceAt(u) {
  const slip = .30, go = .78, top = [0, 2.23, 0]; const p = clamp((u - slip) / (go - slip)), e = p * p * (1.6 - .6 * p), at0 = [.46 * e, top[1] - .10 * e * e, .20 * e], lean = .75 * e; const v = [1.25, -.55, .75], s = u - go, land = (-.55 + Math.sqrt(.55 ** 2 + 2 * GRAVITY * (at0[1] - .55))) / GRAVITY; const free = (k) => [at0[0] + v[0] * k, at0[1] + v[1] * k - GRAVITY / 2 * k * k, at0[2] + v[2] * k];
  if (s < 0) return { p: at0, lean, flat: 0, tall: 1 - .03 * e, cherry: { p: add(at0, [Math.sin(lean) * .72, Math.cos(lean) * .72, .08], 1), a: lean } };
  const c0 = add(at0, [Math.sin(lean) * .72, Math.cos(lean) * .72, .08]), cv = [1.2, .4, 1.9]; const q = Math.min(s, land), hit = s - land, spot = free(land);
  let cp; { let k = s, p0 = c0, v0 = cv.slice(), r = .165; for (let b = 0; b < 4; b++) { const T1 = (v0[1] + Math.sqrt(v0[1] ** 2 + 2 * GRAVITY * Math.max(0, p0[1] - r))) / GRAVITY; if (k < T1) break; p0 = [p0[0] + v0[0] * T1, r, p0[2] + v0[2] * T1]; const w = v0[1] - GRAVITY * T1; v0 = [v0[0] * .62, -w * .42, v0[2] * .62]; k -= T1; if (b === 3) v0[1] = 0; } const roll = v0[1] === 0; cp = roll ? add(p0, v0, (1 - Math.exp(-k * 2.4)) / 2.4) : [p0[0] + v0[0] * k, Math.max(.165, p0[1] + v0[1] * k - GRAVITY / 2 * k * k), p0[2] + v0[2] * k]; }
  const m = free(q); if (hit < 0) return { p: m, lean: lean + s * 1.1, flat: 0, tall: 1 + .10 * s / land, cherry: { p: cp, a: lean + (cp[0] - c0[0]) / .17 } };
  return { p: [spot[0], mix(spot[1], .0, soft(hit / .07)), spot[2]], lean: (lean + land * 1.1) * (1 - soft(hit / .06)), flat: clamp(spring(hit + .02, 17, 11), 0, 1.12), tall: 1, cherry: { p: cp, a: lean + (cp[0] - c0[0]) / .17 } };
}
function ice(t) {
  const u = inside(ICE, t, 1.7, 2.2), s = iceAt(u), P = ICE.press, home = [3.15, 0, .35], stops = [{ t: P - .62, d: .50, from: [5.6, 0, 2.6], yaw0: -.6, p: home, yaw: -.35, h: 1.5 }, { t: P, d: .36, p: home, yaw: -.35, h: 1.15, hard: .55, lean: 0 }], h = hop(t, stops, 1.0);
  const q = (t - T.ice) / 4.45, cam = seen([mix(.4, 1.0, q), 2.7, mix(9.0, 8.5, q)], [1.0, 1.35, 0], 1960, 1190, 565);
  g.clearRect(0, 0, W, H); verdict(ICE, t, 118, 236, 150, "#4a2b10");
  show([[POST, [{ m: grow(1, .68, 1), c: hex("#fbf4e6"), gloss: .25, rough: .5 }]], [CONE, [{ m: move(0, .37, 0), c: CREAM, gloss: .15 }]], [scoop(s.flat, s.tall), [{ m: all(move(...s.p), turn([0, 0, 1], -s.lean)), c: CREAM, gloss: .30 }]], [CHERRY, [{ m: all(move(...s.cherry.p), turn([.3, 0, 1], -s.cherry.a)), c: hex("#a80f2c"), gloss: 1 }]], [STALK, [{ m: all(move(...s.cherry.p), turn([.3, 0, 1], -s.cherry.a), move(0, .07, 0)), c: hex("#5c6b2a"), gloss: .3 }]], hero(h)], cam, { ground: hex("#ffc53d"), mid: [1.2, 1, 0], half: 5, deep: 6, reach: .9, wide: .010, back: 4.4, seed: t * 60 });
}

// ---------------------------------------------------------------- three: a mug

const CUP = { from: T.mug, say: T.mug + .85, press: T.mug + 2.30, then: T.mug + 2.90, lines: ["You break it."], after: ["You didn’t."] };
const DESK = 2.24, TOUCH = .42, OVER = .62;
const mugAt = (u) => { const x0 = .30, s = u - TOUCH; if (s < 0) return { m: move(x0, DESK, 0), s: -1 }; const slide = .34 * out(s / .24), tip = u < OVER ? .55 * late(s / (OVER - TOUCH)) : .55 + (u - OVER) * 3.9, k = Math.max(0, u - OVER), edge = [x0 + .34 + .30, DESK, 0]; if (k <= 0) return { m: all(move(x0 + slide + .30, DESK, 0), turn([0, 0, 1], -tip), move(-.30, 0, 0)), s: -1 }; return { m: all(move(edge[0] + 1.30 * k, DESK + .25 * k - GRAVITY / 2 * k * k, .55 * k), turn([.12, .1, 1], -tip), move(-.30, 0, 0)), s: -1, k }; };
const BREAK = (() => { let u = OVER; const low = (m) => Math.min(...SHARDS.map((s) => at(m, s.home)[1])); while (low(mugAt(u).m) > .06) u += .002; return u; })();
const PIECES = SHARDS.map((s, i) => { const m = mugAt(BREAK).m, turnNow = m.map((v, k) => k > 11 ? (k === 15 ? 1 : 0) : v), p = at(m, s.home), c = at(m, [0, MUG.h / 2, 0]), away = sub(p, c), r = (k) => hash(i, k), face = at(turnNow, s.face), up = face[1] > 0 ? 1 : -1, lie = all(turn([0, 1, 0], (r(1) - .5) * 5), onto(face, unit([(r(2) - .5) * .5, up, (r(3) - .5) * .5]))), a = unit([away[0], 0, away[2]]), push = .9 + 2.1 * r(4); const [axis, ang] = spinOf(lie); return { s, turnNow, p, v: [a[0] * push + .35, .9 + 3.0 * r(5) * (p[1] > .5 ? .5 : 1), a[2] * push + .35], axis, ang: ang + (r(6) > .55 ? TAU : 0) * (r(7) > .5 ? 1 : -1), long: .42 + .30 * r(8) }; });
function shards(u) {
  if (u < BREAK) { const { m } = mugAt(u); return WHOLE.map((s) => [s, [{ m, c: CREAM, gloss: .85 }]]); }
  const k = u - BREAK; return PIECES.map((q) => { const e = out(k / q.long), R = times(turn(q.axis, q.ang * e), q.turnNow), low = -lowest(q.s, R) + .004; let y = q.p[1], vy = q.v[1], left = k, x = 0; for (let b = 0; b < 3; b++) { const land = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * Math.max(0, y - .05))) / GRAVITY; if (left < land) break; left -= land; y = .05; vy = (GRAVITY * land - vy) * .28; if (b === 2) { vy = 0; left = 0; } } const h = y + vy * left - GRAVITY / 2 * left * left * (vy ? 1 : y > .06 ? 1 : 0), go = (1 - Math.exp(-3.6 * k)) / 3.6; return [q.s, [{ m: all(move(q.p[0] + q.v[0] * go, Math.max(h, low), q.p[2] + q.v[2] * go), R), c: CREAM, gloss: .85 }]]; });
}
const SPLASH = [...Array(26)].map((_, i) => { const a = hash(i, 11) * TAU, v = 1.4 + 3.2 * hash(i, 12); return { v: [Math.cos(a) * v + .4, 1.6 + 3.4 * hash(i, 13), Math.sin(a) * v + .3], r: .035 + .06 * hash(i, 14) }; });
function mug(t) {
  const u = inside(CUP, t, 1.75, 2.2), P = CUP.press, home = [4.0, 0, .75], stops = [{ t: P - .60, d: .50, from: [7, 0, 1.6], yaw0: -.6, p: home, yaw: -.35, h: 1.6 }, { t: P, d: .36, p: home, yaw: -.35, h: 1.15, hard: .55, lean: 0 }], h = hop(t, stops), brown = hex("#3a1c0c"), bits = [], k = u - BREAK, base = at(mugAt(BREAK).m, [0, MUG.h * .4, 0]);
  if (k > 0) { bits.push([PUDDLE, [{ m: all(move(base[0] + .12, .002, base[2] + .15), grow(1.28 * out(k / .45) + .02, .4 + .8 * out(k / .2), .98 * out(k / .45) + .02)), c: brown, gloss: 1 }]]); bits.push([DROP, SPLASH.map((d) => { const land = (d.v[1] + Math.sqrt(d.v[1] ** 2 + 2 * GRAVITY * .2)) / GRAVITY, q = Math.min(k, land), down = k > land; return { m: all(move(base[0] + d.v[0] * q, down ? .004 : .2 + d.v[1] * q - GRAVITY / 2 * q * q, base[2] + d.v[2] * q), grow(d.r * (down ? 1.7 : .9), down ? .012 : d.r * 1.1, d.r * (down ? 1.5 : .9))), c: brown, gloss: 1 }; })]); }
  else { const a = mugAt(u); if (!a.k || a.k < .5) bits.push([COFFEE, [{ m: all(a.m, move(0, MUG.h * .80, 0)), c: brown, gloss: 1 }]]); }
  const roll = u < TOUCH ? mix(-2.6, .30 - .56 - .40, 1 - (1 - u / TOUCH) ** 1.25) : -.66 + .22 * out((u - TOUCH) / .3) - .10 * soft((u - TOUCH - .3) / .8);
  const q = (t - T.mug) / 4.35, cam = seen([mix(1.9, 1.5, q), 3.35, mix(9.3, 8.8, q)], [1.15, 1.45, 0], 1880, 1070, 655);
  g.clearRect(0, 0, W, H); verdict(CUP, t, 118, 206, 150, "#f6f1e6");
  show([...shards(u), ...bits, [ORANGE, [{ m: all(move(roll, DESK + .40, .02), turn([0, 0, 1], -roll / .4 + .6), turn([1, 0, .4], .9)), c: CREAM, gloss: .35 }]], [TABLE, [{ m: move(-.75, DESK - .34, 0), c: hex("#f4e9d6"), gloss: .35, rough: .4 }]], [LEG, [{ m: move(-.95, 0, -.1), c: hex("#e9dcc5"), gloss: .2, rough: .4 }]], hero(h)], cam, { ground: hex("#3f7fd6"), mid: [1.4, 1.2, 0], half: 5.2, deep: 6, reach: .9, wide: .010, back: 4.4, seed: t * 60 });
}

// ---------------------------------------------------------------- four: dominoes

const ROW = { from: T.line, say: T.line + 1.0, press: T.line + 3.55, then: T.line + 4.18, lines: ["You set it off."], after: ["You didn’t."] };
const THUD = 1.02, WAVE = 1.75, SPAN = .30;
const leanAt = (i, u) => { const s = Math.min(SPAN, u - THUD - .04 - i / PATH.length * WAVE); if (s <= 0) return 0; const last = i === PATH.length - 1 ? Math.PI / 2 : REST; return last * Math.min(1, (s / SPAN) ** 2 * (1.25 - .25 * s / SPAN)); };
function line(t) {
  const u = inside(ROW, t, 3.0, 3.6), P = ROW.press, home = [7.05, 0, 1.5], stops = [{ t: T.line + THUD, d: .62, from: [10.5, 0, 4.5], yaw0: -.8, p: home, yaw: .5, h: 2.6, hard: .5 }, { t: P - .85, d: .26, p: home, yaw: .9, h: .3, lean: 0, hard: .15 }, { t: P, d: .42, p: home, yaw: .5, h: 1.7, hard: .55, lean: 0 }], h = hop(t, stops, 1.15);
  const q = clamp((t - T.line) / 5.1), cam = seen([mix(2.2, .6, q), mix(8.6, 9.6, q), mix(12.4, 11.6, q)], [.55, 0, -.45], 1590, 990, 575), hot = t > P;
  g.clearRect(0, 0, W, H); verdict(ROW, t, 100, 178, 138, "#123d33");
  const list = PATH.map(([x, z, a, dir], i) => { const l = leanAt(i, u); return { m: all(move(x, 0, z), turn([0, 1, 0], -dir), move(DOM.w / 2, 0, 0), turn([0, 0, 1], -l), move(-DOM.w / 2, 0, 0)), c: shadeOf(i / PATH.length), gloss: .55 }; });
  show([[DOMINO, list], hero(h)], cam, { ground: hex("#a8dcc0"), mid: [0, .5, 0], half: 9, deep: 9.5, reach: .8, wide: .005, back: 40, seed: t * 60 });
}

// ---------------------------------------------------------------- the name

// It is typed too fast, of course.
function last(t) {
  const s = t - T.name, right = "Erstwhile", wrong = "Erstwhlie", slam = 1.62, n = s < slam ? Math.min(9, (s - .08) * 15) : s < slam + .34 ? 9 - (s - slam) / .08 : 6 + (s - slam - .40) / .10, word = s < slam + .34 ? wrong : right;
  const cam = seen([.6, 3.0, 9.4 - .06 * s], [.6, 1.3, 0], 2000, 960, 560), home = [3.35, 0, 1.2], h = hop(s, [{ t: slam - .55, d: .5, from: [6.4, 0, 2.2], yaw0: -.6, p: home, yaw: -.3, h: 1.5 }, { t: slam, d: .34, p: home, yaw: -.3, h: 1.0, hard: .55, lean: 0 }, { t: 3.55, d: .3, p: home, yaw: -.3, h: .4, lean: 0, hard: .25 }], 1.25);
  g.clearRect(0, 0, W, H); typed([word], clamp(n, 0, 9), 112, 440, 320); typed(["Undo for everything", "your AI agent does."], (s - 2.35) * 40, 122, 590, 84, { weight: 700, tight: -.025 });
  show([hero(h)], cam, { ground: hex("#e4d9c6"), mid: [2, .5, 0], half: 5, deep: 6, reach: .9, wide: .010, back: 4.4, seed: t * 60 });
}

let ready = false;
stage.draw(async (t) => {
  if (!ready) { await Promise.all([700, 800].map((w) => document.fonts.load(`${w} 60px Say`)).concat([400, 500, 600, 700].map((w) => document.fonts.load(`${w} 30px Work`)))); drawMarks(); ready = true; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (t < T.ice) first(t); else if (t < T.mug) ice(t); else if (t < T.line) mug(t); else if (t < T.app) line(t); else if (t < T.name) app(t); else last(t);
});
