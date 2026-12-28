// What is typed is what you get, letter by letter. `TYPED` in words.js holds the whole film; here a thing leaves when its word is over and the next one jumps in. All in beats.
const film = document.getElementById("film"), W = 1920, H = 1080, ALL = innerWidth / W, g = film.getContext("2d"); film.width = innerWidth; film.height = innerHeight;
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, out = (x) => 1 - (1 - clamp(x)) ** 3, into = (x) => clamp(x) ** 2.4, spring = (x) => x <= 0 ? 0 : 1 - Math.exp(-7 * x) * Math.cos(7 * x);
const INK = "#1d1b26", KEY = "#3d5afe", PAPER = "#ffffff", FLOOR = 770, G = {};
const boot = Promise.all([...["700", "500"].map((w) => document.fonts.load(`${w} 60px funnel`)), document.fonts.load("60px brush")]);
const pictures = Promise.all(Object.keys(CELLS).map(async (k) => { const i = new Image(); i.src = `assets/things/${k}.webp`; await i.decode(); G[k] = i; }));
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), tint = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], clamp(k)))).join()})`; };
// ---- what each thing is: its sheet, how large a metre is, how it moves (turned: 5 pictures there and back; alive: its own, so many a beat), how high it floats
const TURN = [0, 1, 2, 1, 0, 5, 6, 5], EVEN = [0, 2, 4, 6, 8, 10];
const THINGS = {
  pea: { m: 330, shade: 105 }, pear: { m: 278, shade: 260 }, pearl: { m: 385, shade: 420 }, car: { m: 385, shade: 480, drive: 1 }, carp: { m: 340, low: 30, own: EVEN, pace: 2, shade: 260, air: 1 }, carpet: { m: 375, own: EVEN, pace: 2, shade: 400, air: 1 },
  pin: { m: 370, shade: 90 }, pine: { m: 262, shade: 260 }, pineapple: { m: 262, shade: 210 }, bee: { m: 370, low: 95, own: [0, 1, 2, 3, 4, 5, 6, 7], pace: 4, shade: 200, air: 1 }, beet: { m: 268, shade: 170 }, beetle: { m: 420, own: [0, 1, 2, 3, 4, 5, 6, 7], pace: 4, shade: 520 },
  corn: { m: 272, shade: 230 }, unicorn: { m: 258, own: EVEN, pace: 3, shade: 330 }, sign: { m: 330, shade: 80 }, butter: { m: 440, shade: 560 }, butterfly: { m: 300, low: 40, own: EVEN, pace: 3, shade: 260, air: 1 }, ham: { m: 400, shade: 330 }, endive: { m: 270, shade: 130 } };
function cell(k, i, x, y, m, { turn = 0, wide = 1, tall = 1 } = {}) { const c = CELLS[k][i]; if (!c) return; const s = m / c[6]; g.save(); g.translate(x, y); g.rotate(turn); g.scale(s * wide, s * tall); g.drawImage(G[k], c[0], c[1], c[2], c[3], c[4], c[5], c[2], c[3]); g.restore(); }
function shade(x, y, w, a = .2) { g.fillStyle = `rgba(40,30,60,${a})`; g.save(); g.translate(x, y); g.scale(1, .11); const q = g.createRadialGradient(0, 0, w * .2, 0, 0, w); q.addColorStop(0, `rgba(40,30,60,${a * 1.5})`); q.addColorStop(.6, `rgba(40,30,60,${a * .8})`); q.addColorStop(1, "rgba(40,30,60,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); }
function act(k, b) { // the hamster's picture for a moment
  if (k === "hamster") return b % 4 > 3.55 ? 1 : b > 44.8 && b < 45.8 ? 2 : 0; if (k === "hat") return b < 46.5 ? 3 : b % 2 < 1.2 ? 3 : 4; if (k === "after") return 5;
  return b < 51.4 ? 6 : b < 52.6 ? 7 : b < 53.8 ? 8 : b < 55 ? 9 : b < 57 ? 10 : b < 58 ? 11 : 12;
}
function thing(k, b, t, x, y, size, more = {}) { // t: beats since it came
  if (k === "") return; const one = k === "hams" ? "ham" : k;
  if (["hamster", "hat", "after", "pan"].includes(k)) { const pan = k === "pan"; shade(x, y + 6, (pan ? 330 : 270) * size); const sh = pan && b > 53.8 && b < SUIT ? 3.5 * Math.sin(b * TAU * 2) : 0; cell("hamster", act(k, b), x + sh, y, (pan ? 262 : 280) * size, more); return; }
  if (k === "panda") { shade(x, y + 6, 290 * size); cell("panda", Math.floor(b * 4) % 16, x, y, 330 * size, more); return; }
  if (k === "hams") { for (const [q, dx, dy, s] of [[0, 60, -60, .72], [1, -330, 0, .8], [2, 380, 10, .8]]) { const u = spring((t - q * .12) / .9); if (u > 0) { shade(x + dx * size, y + dy + 6, 290 * s * size); cell("ham", TURN[Math.floor(b * 2 + q * 2) % 8], x + dx * size, y + dy, 400 * s * u * size, more); } } return; }
  const o = THINGS[one], n = o.own ? o.own[Math.floor(b * o.pace) % o.own.length] : TURN[Math.floor(b * 3) % 8], lift = o.air ? 30 - (o.low ?? 0) : 0; shade(x, y + 6, o.shade * size * (o.air ? .8 : 1), o.air ? .13 : .2); cell(one, n, x + (o.drive ? -900 * (1 - out(t / .9)) * (size > 0 ? 1 : 0) : 0), y - lift, o.m * size, more);
}
// ---- crowds: 1, 10, 100, 1000
function crowd(b, much, t) { // rows go back to the edge of the ground
  const rows = much === "ten" ? 1 : much === "hundred" ? 7 : 26, was = much === "hundred" ? 1 : much === "thousand" ? 7 : 0;
  for (let r = rows - 1; r >= 0; r--) { const z = 1 + r * .2, s = .56 / z, y = FLOOR + 40 - 770 * (1 - 1 / z), half = Math.ceil(980 / (184 * s / .56)) + 1, gap = 184 * s / .56;
    for (let q = much === "ten" ? -5 : -half; q <= (much === "ten" ? 4 : half); q++) { const c = q + (r % 2 ? .5 : 0) + (much === "ten" ? .5 : 0) * (r % 2 ? 0 : 1); const x = 960 + c * gap; if (x < -140 || x > W + 140) continue; const late = (r < was ? -1 : (r - was) * .035 + Math.abs(c) * .03), u = spring((t - late) / .7); if (u <= 0) continue;
      shade(x, y + 3, 215 * s, .2); cell("panda", Math.floor(b * 4 + (r % 2) * 8) % 16, x, y, 330 * s * u); } }
}
// ---- the box one types in

function box(b, now, i, move) {
  const text = now[1], at = now[3] ?? text.length; g.font = "700 100px funnel"; const w0 = g.measureText(text || " ").width / 100, size = Math.min(118, 1330 / w0), w = w0 * size; g.font = `700 ${size}px funnel`;
  const y = 925, h = 160, long = 1500, x0 = 960 - w / 2 - 6; g.save(); g.translate(0, move); g.save(); g.shadowColor = "rgba(40,30,60,.2)"; g.shadowBlur = 46 * ALL; g.shadowOffsetY = 14 * ALL; g.fillStyle = PAPER; g.beginPath(); g.roundRect(960 - long / 2, y - h / 2, long, h, h / 2); g.fill(); g.restore();
  // letters that came last are blue, then turn dark
  let born = [...text].map(() => -9); { let old = []; for (let j = 0; j <= i; j++) { const [bb, s] = TYPED[j], prev = j ? TYPED[j - 1][1] : ""; if (s === prev) continue; let a = 0; while (a < prev.length && a < s.length && prev[a] === s[a]) a++; let e = 0; while (e < prev.length - a && e < s.length - a && prev[prev.length - 1 - e] === s[s.length - 1 - e]) e++; const mid = s.length - a - e; old = [...old.slice(0, a), ...Array(Math.max(0, mid)).fill(j ? bb : -9), ...old.slice(prev.length - e, prev.length)]; } born = old; }
  g.textBaseline = "alphabetic"; g.textAlign = "left"; let cx = x0; const base = y + size * .33; [...text].forEach((c, j) => { const lx = x0 + g.measureText(text.slice(0, j)).width, age = b - born[j], k = out(age / .22), fresh = 1 - soft((age - 1.6) / 1); g.fillStyle = tint(INK, KEY, fresh); g.save(); g.translate(lx, base - 26 * (1 - k)); g.fillText(c, 0, 0); g.restore(); });
  cx = x0 + g.measureText(text.slice(0, at)).width + (at < text.length ? -2 : 5); const idle = b - now[0] > .6, on = !idle || Math.floor(b - now[0]) % 2 === 0; if (on) { g.fillStyle = KEY; g.beginPath(); g.roundRect(cx, y - 54, 8, 108, 4); g.fill(); } g.restore();
}
const EXTRA = ["ten", "hundred", "thousand"];
function typing(b) {
  let i = 0; while (i < TYPED.length - 1 && b >= TYPED[i + 1][0]) i++; const now = TYPED[i]; let k = i; while (k > 0 && TYPED[k - 1][2] === now[2]) k--; const came = TYPED[k][0], t = b - came, before = k ? TYPED[k - 1][2] : "", T = now[2];
  let c = GROUND[0], p = GROUND[0]; for (const q of GROUND) if (b >= q[0]) { p = c; c = q; } const warm = T === "pan" ? soft((b - 51) / 6) : 0; g.fillStyle = warm ? tint(c[1], "#ff9d7a", warm) : tint(p[1], c[1], (b - c[0]) / .8); g.fillRect(0, 0, W, H);
  // the camera: a small push at each change, a slow one towards the pan
  const punch = i ? .035 * Math.exp(-3.2 * t) : .0, slow = b > 51 && b < SUIT ? .16 * soft((b - 51) / 7) : 0, z = 1 + punch + slow + .02 * clamp((b - came) / 3); g.save(); const mid = T === "pan" ? 90 : 520; g.translate(960, mid); g.scale(z, z); g.translate(-960, -mid);
  const g0 = g.createLinearGradient(0, FLOOR - 170, 0, FLOOR + 160); g0.addColorStop(0, "rgba(255,255,255,0)"); g0.addColorStop(1, "rgba(255,255,255,.38)"); g.fillStyle = g0; g.fillRect(-400, FLOOR - 170, W + 800, H);
  if (EXTRA.includes(T)) crowd(b, T, t);
  else {
    if (before && t < .3 && !EXTRA.includes(before) && !(["hamster", "hat", "after", "pan"].includes(before) && ["hat", "after", "pan"].includes(T))) { const q = into(t / .3); if (q < 1) thing(before, b, 9, 960, FLOOR, 1 - q, { turn: .5 * q }); }
    const u = b < 1 && !i ? spring((b + .35) / .9) : spring((t - .06) / .85), st = Math.exp(-4 * t) * Math.sin(11 * t) * .12, same = ["hat", "after"].includes(T); if (u > 0 || same) thing(T, b, t, 960, FLOOR, same ? 1 : u, { wide: 1 - st, tall: 1 + st, turn: -.18 * Math.exp(-4.5 * t) * Math.cos(6 * t) * (same ? .3 : 1) });
    if (t < .9 && T && T !== "after" && t > .05) { const q = (t - .05) / .85; g.strokeStyle = INK; g.lineCap = "round"; g.lineWidth = 9 * (1 - q); for (let j = 0; j < 12; j++) { const a = TAU * (j + .5) / 12, r = 330 + 210 * out(q), l = 60 * (1 - q); g.beginPath(); g.moveTo(960 + r * Math.cos(a) * 1.25, 460 + r * Math.sin(a) * .86); g.lineTo(960 + (r + l) * Math.cos(a) * 1.25, 460 + (r + l) * Math.sin(a) * .86); g.stroke(); } }
    if (T === "endive" && b > BACK) { const q = spring((b - BACK) / 1.1); shade(1390, FLOOR + 6, 230); cell("hamster", b < BACK + .9 ? 13 : 15, 1390, FLOOR + 900 * (1 - clamp(q, 0, 1.2)) - 26 * Math.abs(Math.sin(Math.PI * b)) * (b > BACK + .9), 270, { turn: -.05 }); } // whoever it was for
    if (T === "pan" && b > 55) { const q = spring((b - 55) / .8) * (1 - soft((b - 57.6) / .4)); if (q > 0) { g.save(); g.translate(1310, 300); g.scale(q, q); g.rotate(.04); g.fillStyle = PAPER; g.beginPath(); g.roundRect(-40, -140, 430, 130, 46); g.fill(); g.beginPath(); g.moveTo(10, -40); g.lineTo(-62, 32); g.lineTo(80, -20); g.fill(); g.fillStyle = INK; g.font = "76px brush"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(HELP, 175, -50); g.restore(); } }
  }
  g.restore(); const leave = b < LAST ? 0 : 0; box(b, now, i, leave + 330 * (b < LAST ? 0 : 1 - out((b - LAST) / .5)));
}
function say(b) { // one sentence, typed word by word
  g.fillStyle = KEY; g.fillRect(0, 0, W, H); g.font = "700 140px funnel"; g.textAlign = "left"; g.textBaseline = "alphabetic"; const w = g.measureText(TAG).width, x = 960 - w / 2, n = Math.min(TAG.length, Math.floor((b - SAY) / .075)); g.fillStyle = PAPER; g.fillText(TAG.slice(0, n), x, 588); const cx = x + g.measureText(TAG.slice(0, n)).width + 8; if (n < TAG.length || Math.floor(b * 1) % 2) g.fillRect(cx, 474, 10, 140);
}
function finish(b) { g.fillStyle = KEY; g.fillRect(0, 0, W, H); const t = b - LOGO, k = out(t / .5); g.font = "700 210px funnel"; g.textAlign = "left"; g.textBaseline = "alphabetic"; const w = g.measureText(NAME).width, n = Math.min(NAME.length, Math.floor(t / .07) + 1), x = 960 - w / 2 - 10; g.fillStyle = PAPER; g.fillText(NAME.slice(0, n), x, 610); const cx = x + g.measureText(NAME.slice(0, n)).width + 14, up = spring((t - .8) / .8); g.fillStyle = "#ffe08a"; g.beginPath(); g.roundRect(cx, 610 - 158 * (1 + .12 * (up - 1) * (t > .8 ? 1 : 0)), 22, 172, 11); g.fill(); g.globalAlpha = k; }
stage.draw(async (t) => {
  await boot; await pictures; const b = Math.floor(t * 30 + 1e-3) / 30 / BEAT; g.setTransform(ALL, 0, 0, ALL, 0, 0); g.globalAlpha = 1;
  if (b < SAY || b >= LAST) typing(b); else if (b < LOGO) say(b); else finish(b); g.globalAlpha = 1;
});
