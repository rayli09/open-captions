// ---------------------------------------------------------------- the film

// 144 beats a minute. The band stops dead on b(48), under twelve meetings, and comes back on b(50).
const BEAT = 60 / 144, b = (k) => k * BEAT, END = 37.5;
const film = document.getElementById("film"), g = film.getContext("2d"), TAU = Math.PI * 2, INK = "#1b1420", PAPER = "#fff6e6";

/** The week: file, name, colour round the square, colour in it, a darker one for the words, what is said, what is said after. */
const WEEK = [
  { id: "mon", name: "Monday", round: "#ff7350", inside: "#ffdf9e", says: ["Does what", "it can."], then: "Not before coffee." },
  { id: "tue", name: "Tuesday", round: "#ffd338", inside: "#2f9be0", says: ["Nobody", "remembers it."], then: "Hello?" },
  { id: "wed", name: "Wednesday", round: "#ffa9cd", inside: "#1f9d7c", says: ["Everyone", "gets over it."], then: "It is the hump." },
  { id: "thu", name: "Thursday", round: "#27c2ae", inside: "#ffd84a", says: ["Thinks", "it’s Friday."], then: "It isn’t." },
  { id: "fri", name: "Friday", round: "#ff5f93", inside: "#3a2472", says: ["Leaves", "at three."], then: "It is ten past." },
  { id: "sat", name: "Saturday", round: "#5b8cff", inside: "#ff9f45", says: ["Do not", "disturb."], then: "" },
  { id: "sun", name: "Sunday", round: "#a98bff", inside: "#c6f2c0", says: ["Lovely until", "about six."], then: "It is about six." },
];
/** What people put on Monday. */
const MEETINGS = ["Stand-up", "Kick-off", "Weekly sync", "Pre-sync", "All hands", "1:1", "Budget", "Retro", "Sync about syncs", "Planning", "Quick question", "Catch-up"];
const PAINT = ["#ff5d5d", "#ffb12e", "#3fb6ff", "#3ecb78", "#b983ff", "#ff8ac0"];
const DAYS = b(4), YEAR = b(32), PILE = b(36), STOP = b(48), ASK = b(50), SHARE = b(52), CALM = b(68), PARTY = b(72), CARD = b(82);
/** When each meeting lands: slowly, then in a hurry. */
const LANDS = [36.5, 38, 39.5, 40.5, 41.5, 42.5, 43.25, 44, 44.75, 45.5, 46.25, 47].map(b), LATE = b(49.25);

const clamp = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)), lerp = (a, z, u) => a + (z - a) * u, inout = (u) => { u = clamp(u); return u < .5 ? 4 * u * u * u : 1 - (2 - 2 * u) ** 3 / 2; }, out = (u) => 1 - (1 - clamp(u)) ** 3;
const back = (u, c = 1.9) => { u = clamp(u); return 1 + (c + 1) * (u - 1) ** 3 + c * (u - 1) ** 2; }, rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const PIC = {}, CELL = {};
const fat = (px, k = g) => { k.font = `${px}px Bagel`; }, plain = (px, w = 700, k = g) => { k.font = `${w} ${px}px Gabarito`; };
const shade = (hex, u) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), to = u < 0 ? 0 : 255; return `rgb(${c.map((v) => Math.round(lerp(v, to, Math.abs(u)))).join()})`; };

/** One day: `i` is its picture (0 to 15 its dance, from 16 on its acting), `x, y` where it stands, `m` how many pixels a metre is. */
function day(d, i, x, y, m, k = g, sx = 1) {
  const c = CELL[WEEK[d].id], [u, v, w, h, ox, oy, r] = c[i], z = m / r; k.save(); k.translate(x, y); k.scale(z * sx, z); k.drawImage(PIC[WEEK[d].id], u, v, w, h, ox, oy, w, h); k.restore();
}
const beatPic = (t) => Math.floor(t / BEAT * 4 + .001) % 16; // down on every second beat: faster, and the outlines would flicker
function shadow(x, y, w, a = .22, k = g) { k.save(); k.translate(x, y); k.scale(w, w * .13); const s = k.createRadialGradient(0, 0, .2, 0, 0, 1); s.addColorStop(0, `rgba(20,8,30,${a})`); s.addColorStop(1, "rgba(20,8,30,0)"); k.fillStyle = s; k.beginPath(); k.arc(0, 0, 1, 0, TAU); k.fill(); k.restore(); }
const rr = (k, x, y, w, h, r) => { k.beginPath(); k.roundRect(x, y, w, h, r); };

/** A square of the calendar, `s` wide, its middle at x, y. `fill(floor)` draws who lives there; what stands on the floor may look out over the top. */
function square(d, x, y, s, fill, { turn = 0, date = "", shut = 0, lift = 1, k = g } = {}) {
  const D = WEEK[d], r = s * .13, top = s * .17; k.save(); k.translate(x, y); k.rotate(turn);
  k.fillStyle = shade(D.round, -.26); rr(k, -s / 2, -s / 2 + s * .035 * lift, s, s, r); k.fill();
  k.fillStyle = D.inside; rr(k, -s / 2, -s / 2, s, s, r); k.fill(); k.save(); k.clip();
  const f = s * .335; k.fillStyle = shade(D.inside, -.09); k.fillRect(-s / 2, f, s, s); // the floor
  k.fillStyle = PAPER; k.fillRect(-s / 2, -s / 2, s, top); k.fillStyle = shade(D.inside, -.16); k.fillRect(-s / 2, -s / 2 + top, s, s * .012);
  k.fillStyle = INK; k.textBaseline = "middle"; k.textAlign = "center"; fat(s * .115, k); k.fillText(D.name.slice(0, 3).toUpperCase(), 0, -s / 2 + top * .53);
  k.fillStyle = shade(D.round, -.1); for (const q of [-1, 1]) { k.beginPath(); k.arc(q * s * .36, -s / 2 + top * .5, s * .03, 0, TAU); k.fill(); }
  k.restore();
  k.save(); k.beginPath(); k.rect(-s * 1.5, -s * 2, s * 3, s * 2.5 - r); k.roundRect(-s / 2, -s / 2, s, s, r); k.clip(); if (fill) fill(f + s * .085, s, k); k.restore();
  if (shut > 0) { // Friday's shutter
    k.save(); rr(k, -s / 2, -s / 2, s, s, r); k.clip(); const h = (s - top) * shut; k.fillStyle = "#d9d3e6"; k.fillRect(-s / 2, -s / 2 + top, s, h); k.fillStyle = "#b7aecb"; for (let q = h % (s * .075); q < h; q += s * .075) k.fillRect(-s / 2, -s / 2 + top + q - s * .012, s, s * .014); k.fillStyle = "#8f84a8"; k.fillRect(-s / 2, -s / 2 + top + h - s * .035, s, s * .035);
    if (shut >= .99) { k.fillStyle = INK; k.textAlign = "center"; k.textBaseline = "middle"; fat(s * .19, k); k.fillText("No.", 0, s * .1); } k.restore();
  }
  k.restore();
}
/** A meeting: a brick with its name on it. */
function brick(i, x, y, { turn = 0, z = 1, w = 0 } = {}) {
  const s = typeof i === "string" ? i : MEETINGS[i % MEETINGS.length], c = PAINT[(typeof i === "string" ? 1 : i) % PAINT.length]; g.save(); g.translate(x, y); g.rotate(turn); g.scale(z, z); const W = w || 292, H = 76;
  g.fillStyle = shade(c, -.32); rr(g, -W / 2, -H / 2 + 9, W, H, 18); g.fill(); g.fillStyle = c; rr(g, -W / 2, -H / 2, W, H, 18); g.fill(); g.fillStyle = shade(c, .28); rr(g, -W / 2 + 12, -H / 2 + 7, W - 24, 9, 5); g.fill();
  g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; plain(s.length > 13 ? 33 : 38, 800); g.fillText(s, 0, 5); g.restore();
}
/** Words on the left, each line rising in; the name is the big one. */
function words(lines, at, t, { x = 120, y = 0, name = "", ink = INK, big = 118 } = {}) {
  g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = ink; const h = big * 1.04, all = lines.length * h + (name ? 96 : 0), y0 = (y || 560) - all / 2 + h * .8;
  if (name) { g.save(); g.globalAlpha = clamp((t - at) / .08); plain(64, 800); g.fillText(name, x + 4, y0 - h * .8 + 30); g.restore(); }
  lines.forEach((s, i) => { const u = (t - at - .05 - i * .07) / .26; if (u <= 0) return; g.save(); g.beginPath(); g.rect(0, y0 + (name ? 96 : 0) + i * h - h * .95, 1920, h * 1.25); g.clip(); fat(big); g.fillText(s, x, y0 + (name ? 96 : 0) + i * h + h * 1.1 * (1 - back(u, 1.2))); g.restore(); });
}
const caption = (s, at, t, till = 1e9, y = 1000) => { if (t < at || t >= till) return; const u = back((t - at) / .22, 1.6); g.save(); g.translate(960, y); g.scale(u, u); fat(76); g.textAlign = "center"; g.textBaseline = "middle"; const w = g.measureText(s).width + 90; g.fillStyle = INK; rr(g, -w / 2, -62, w, 124, 62); g.fill(); g.fillStyle = PAPER; g.fillText(s, 0, 4); g.restore(); };
const bg = (c) => { g.fillStyle = c; g.fillRect(0, 0, 1920, 1080); };

/** Which picture each day shows in its second, closer view. `u` counts the beats since it began. */
const CLOSE = [
  (u) => u < .5 ? 28 : u < 1 ? 29 : 30, (u) => u < .7 ? 16 : u < 1.4 ? 17 : 18, (u) => u < 1 ? 0 : 8, (u) => u < .9 ? 16 : u < 1.3 ? 17 : 18, () => -1, (u) => Math.floor(u * 3) % 16, (u) => u < .5 ? 16 : u < 1 ? 17 : u < 1.5 ? 18 : 19,
];
function days(t) {
  const k = (t - DAYS) / BEAT, d = Math.min(6, Math.floor(k / 4)), u = k - d * 4, D = WEEK[d]; bg(D.round);
  if (u < 2) {
    const a = DAYS + b(d * 4), s = back((t - a) / .3), hop = 1 + .02 * (t - a);
    square(d, 1330, 552, 800 * hop * (.86 + .14 * s), (f, s0, q) => { shadow(0, f - 6, d === 2 ? 300 : 250, .22, q); day(d, beatPic(t), 0, f, 300, q); }, { turn: .07 * Math.exp(-(t - a) * 9) });
    words(D.says, a, t, { name: D.name });
  } else {
    const a = DAYS + b(d * 4 + 2), v = u - 2, z = 1 + .035 * v, i = CLOSE[d](v), s = 1230 * z, cy = 560; // so close that the square is the room
    bg(D.inside); g.fillStyle = shade(D.inside, -.09); g.fillRect(0, 905, 1920, 200);
    if (d === 6 && v > 1) { bg("#8fa3d8"); g.fillStyle = shade("#8fa3d8", -.09); g.fillRect(0, 905, 1920, 200); }
    if (d === 5) { bg("#2a3a86"); g.fillStyle = shade("#2a3a86", -.12); g.fillRect(0, 905, 1920, 200); }
    if (i >= 0) { shadow(1290, 985, 410); day(d, i, 1290 + (d === 1 ? 14 * Math.sin(v * 9) : 0), 990, 455 * z); }
    else { // Friday has gone: a sign, still swinging
      const w = .12 * Math.cos(v * 3.1) * Math.exp(-v * 2); g.save(); g.translate(1240, 90); g.rotate(w); g.strokeStyle = PAPER; g.lineWidth = 9; g.beginPath(); g.moveTo(0, -20); g.lineTo(-190, 270); g.moveTo(0, -20); g.lineTo(190, 270); g.stroke(); g.fillStyle = shade(PAPER, -.25); rr(g, -330, 272, 660, 330, 40); g.fill(); g.fillStyle = PAPER; rr(g, -330, 258, 660, 330, 40); g.fill(); g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; fat(112); g.fillText("Back on", 0, 362); g.fillText("Monday", 0, 484); g.restore();
    }
    if (d === 5) for (let q = 0; q < 3; q++) { const h = (v * .8 + q * .45) % 1.35; g.save(); g.globalAlpha = clamp(h * 4) * clamp((1.35 - h) * 3); g.fillStyle = PAPER; fat(90 + 130 * h); g.textAlign = "center"; g.fillText("Z", 1500 + 190 * h + 26 * Math.sin(h * 7), 470 - 330 * h); g.restore(); }
    const ink = [1, 2, 4, 5].includes(d) ? PAPER : INK, late = d === 3 ? b(.9) : d === 6 ? b(.95) : 0; if (D.then && t > a + late) words(d === 4 ? ["It is", "ten past."] : d === 2 ? ["It is", "the hump."] : d === 0 ? ["Not before", "coffee."] : d === 6 ? ["It is", "about six."] : [D.then], a + late, t, { ink, big: d === 1 ? 190 : 116 });
    if (d === 3 && v < .9) for (let q = 0; q < 26; q++) { const r = v * 1.5, x = 1090 - 700 * r * (.3 + rnd(q)) , y = 560 + (rnd(q + 40) - .6) * 900 * r + 420 * r * r; g.save(); g.translate(x, y); g.rotate(q + r * 8); g.fillStyle = PAINT[q % 6]; g.fillRect(-12, -7, 24, 14); g.restore(); }
  }
}
/** Every day of a year at once, 28 to a row. */
function year(t) {
  const u = inout((t - YEAR) / b(3.2)), z = Math.exp(lerp(Math.log(6.6), 0, u)); bg(PAPER); g.save(); g.translate(960, 540); g.scale(z, z); g.translate(-lerp(68.57 * 3.5, 960, u), -lerp(83 * .5, 540, u)); wall(t, z); g.restore();
  caption("Fifty-two times a year.", YEAR + b(1.7), t, 1e9, 540);
}
function wall(t, z = 1, wave = 0) {
  const W = 1920 / 28, H = 1080 / 13;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 28; x++) {
    const d = x % 7, D = WEEK[d]; g.fillStyle = D.inside; g.fillRect(x * W, y * H, W + .5, H + .5); g.fillStyle = shade(D.inside, -.09); g.fillRect(x * W, y * H + H * .8, W + .5, H * .2 + .5);
    const hop = wave ? Math.max(0, Math.sin(t / BEAT * Math.PI - (x + y) * .45)) * 9 : 0; day(d, beatPic(t + (wave ? 0 : x * .05)), (x + .5) * W, (y + .92) * H - hop, 26);
  }
}
const flat = (t) => { let n = LANDS.filter((q) => q <= t).length; return n === 0 ? 16 : t >= LATE ? 23 : 16 + Math.min(6, Math.floor(n * .55)); };
const TALL = [1, .925, .85, .775, .7, .625, .55, .475]; // how high Monday still is
/** Where meeting n lies once it has landed: two to a row, on Monday's head. */
const slot = (n) => { const row = Math.floor(n / 2), odd = n % 2; return [(odd ? 1 : -1) * 149 + (row % 2 ? 34 : -26) + (rnd(n) - .5) * 26, 84 * row, (rnd(n + 9) - .5) * .09]; };
function pile(t) {
  bg(WEEK[0].round); const i = flat(t), last = Math.max(-9, ...LANDS.filter((q) => q <= t), t >= LATE ? LATE : -9), hit = Math.exp(-(t - last) * 14), shake = 13 * hit * Math.sin((t - last) * 70);
  const cx = 1330, cy = 600, s = 800, f = s * .42; square(0, cx, cy + shake, s, (q, s0, k) => { shadow(0, q - 6, 280, .25, k); day(0, i, 0, q, 300, k); });
  const head = cy + f - 300 * 1.7 * TALL[i - 16] + shake + 10;
  LANDS.forEach((q, n) => { if (t < q - .2) return; const [x, up, turn] = slot(n), fall = t < q ? (q - t) / .2 : 0; brick(n, cx + x, head - 34 - up - 900 * fall * fall, { turn: turn + fall * .5 * (n % 2 ? 1 : -1) }); });
  if (t > LATE - .3) { const fall = t < LATE ? (LATE - t) / .3 : 0; brick("Got a sec?", cx + 6, head - 34 - 84 * 6 - 500 * fall, { w: 240, turn: -.04 }); }
  if (t < STOP) words(["And everybody", "books Monday."], PILE, t, { big: 100 }); else if (t > LATE + .12) words(["“Mrf.”"], LATE + .12, t, { big: 170 });
}
/** The other days, side by side; the camera stops at each. */
const STOPS = [[52, 1], [55, 2], [58, 3], [60, 4], [63, 5], [66, 6]].map(([k, d]) => [b(k), d]);
const SAY = { 1: "Tuesday has room for three!", 2: "Wednesday can carry two.", 3: "Thursday takes one.", 4: "Friday says no.", 5: "Saturday is asleep.", 6: "Sunday stays Sunday." };
function share(t) {
  let i = STOPS.findLastIndex(([a]) => t >= a), [a, d] = STOPS[i], u = inout((t - a) / b(.8)), at = lerp(d - 1, d, u), c0 = WEEK[d - 1].round, u0 = clamp((t - a) / b(.55)); bg(c0);
  g.fillStyle = WEEK[d].round; const edge = lerp(1920 + 200, -200, inout((t - a) / b(.8))); g.beginPath(); g.moveTo(edge + 160, 0); g.lineTo(1920, 0); g.lineTo(1920, 1080); g.lineTo(edge - 160, 1080); g.fill();
  const STEP = 1500, S = 760, cy = 470, X = (q) => 960 + (q - at) * STEP, f = cy + S * .42;
  for (let q = 0; q < 7; q++) { const x = X(q); if (x < -900 || x > 2820) continue; const v = (t - (STOPS.find(([, z]) => z === q) || [0])[0]) / BEAT; // beats since we looked at it
    let pic = beatPic(t), hop = 0, shut = 0;
    if (q === 0) pic = 23;
    if (q === 1) pic = v < .9 ? 18 : v < 1.2 ? 21 : v < 1.5 ? 19 : 20 + (Math.floor(v * 2) % 2) * 1;
    if (q === 2) pic = v < 1 ? 16 : v < 1.35 ? 17 : v < 1.7 ? 18 : 18 + (Math.floor(v * 4) % 2 ? 1 : 2);
    if (q === 3) pic = v < .9 ? 17 : v < 1.2 ? 20 : 19;
    if (q === 4) { pic = v < .8 ? 16 : 17; shut = v < 1 ? 0 : out((v - 1) / .25) - .05 * Math.max(0, Math.sin((v - 1.25) * 12)) * Math.exp(-(v - 1.25) * 5); if (v > 1.7) shut = 1; }
    if (q === 5) pic = v < 1.05 ? 16 : v < 2 ? 17 : 16;
    if (q === 6) pic = 20;
    square(q, x, cy, S, (fl, s0, k) => { shadow(0, fl - 6, q === 2 ? 290 : 240, .22, k); day(q, pic, 0, fl - hop, 285, k); }, { shut });
  }
  const M = 285, fly = (n, name, from, land, x, y, turn = 0) => { const v = (t - from) / (land - from); if (v < 0) return; const w = clamp(v), arc = Math.sin(w * Math.PI) * 190; brick(name, lerp(x - 1500, x, w), lerp(y - 40, y, w) - arc, { turn: turn + (1 - w) * -2.2, z: 1 }); };
  const T = (k) => b(k), hold = (k) => 7 * Math.abs(Math.sin(k / BEAT * Math.PI)); // carried things bounce with the beat
  for (let n = 0; n < 3; n++) fly(n, n, T(52.2 + n * .22), T(53 + n * .3), X(1) + (n - 1) * 14, f - M * 2.3 - 80 * n - (t > T(54) ? hold(t) : 0), (n - 1) * .05);
  for (let n = 0; n < 2; n++) fly(n, n + 3, T(55.3 + n * .25), T(56 + n * .35), X(2) + 50 + n * 12, f - M * 1.78 - 38 - 80 * n, .03 - n * .08);
  fly(0, 9, T(58.2), T(58.9), X(3), f - M * 2.28, -.04);
  if (d === 4) { const v = (t - T(60.2)) / b(1.05), w = Math.max(0, v - 1) * .45; if (v > 0) for (let n = 0; n < 2; n++) brick(n + 6, v < 1 ? lerp(X(4) - 1500, X(4) - 120, v) - n * 60 : X(4) - 180 - n * 60 - 1500 * w, (v < 1 ? 470 - 210 * Math.sin(v * Math.PI) : 470 - 520 * w + 2300 * w * w) + n * 84, { turn: v < 1 ? .2 * v : -5 * w * (n + 1) }); }
  if (d === 5) { const v = (t - T(63.6)) / BEAT, x = v < .9 ? lerp(-900, -560, out(v / .9)) : v < 1.3 ? -560 : lerp(-560, -1250, inout((v - 1.3) / 1)), hopq = Math.abs(Math.sin(v * Math.PI * 3)) * 22 * (v < .9 || v > 1.3 ? 1 : 0); if (v > 0) brick(11, X(5) + x, f - 40 - hopq, { turn: v > .9 && v < 1.35 ? -.09 : .04 }); }
  caption(SAY[d], a + b(.75), t);
}
function calm(t) {
  const u = (t - CALM) / BEAT; bg(WEEK[0].round); const i = u < .35 ? 24 : u < .7 ? 25 : u < 1.1 ? 26 : u < 1.5 ? 27 : u < 2 ? 28 : u < 2.4 ? 29 : u < 3.1 ? 30 : 31;
  square(0, 1330, 552, 800, (f, s0, k) => { shadow(0, f - 6, 260, .25, k); day(0, i, 0, f, 300, k); }); if (u > .8) words(["Monday does", "what it can."], CALM + b(.8), t, { big: 124 });
}
/** Everybody dances: the row, then one after the other, then the whole year. */
const SOLO = [4, 1, 3, 6, 0, 2, 5, 4];
function party(t) {
  const u = (t - PARTY) / BEAT;
  if (u < 3) { const c = [3, 3, 1][Math.floor(u)]; bg(WEEK[c].round); for (const row of [-1, 0, 1]) for (let q = -1; q < 8; q++) { const d = (q + 7) % 7, s = back((t - PARTY - q * .03 - (row + 1) * .04) / .25), x = 960 + (q - 3) * 300 + row * 90; square(d, x, 540 + row * 356 + 26 * Math.sin(u * Math.PI + q * .9) + 1300 * (1 - s), 276, (f, s0, k) => { shadow(0, f - 2, 88, .2, k); day(d, beatPic(t + d * b(.25)), 0, f, 108, k); }, { turn: .05 * Math.sin(u * Math.PI + d) }); } }
  else if (u < 7) { const q = Math.floor((u - 3) * 2), d = SOLO[q], D = WEEK[d]; bg(D.round); const z = 1 + .06 * ((u * 2) % 1); for (const x of [-1, 1]) day(d, beatPic(t), 960 + x * 660, 960, 270 * z, g, x); day(d, beatPic(t), 960, 1010, 430 * z); }
  else { const z = lerp(2.1, 1, out((u - 7) / 2.4)); g.save(); g.translate(960, 540); g.scale(z, z); g.rotate(.10 * (1 - out((u - 7) / 2.4))); g.translate(-960, -540); bg(PAPER); wall(t, z, 1); g.restore(); }
}
function card(t) {
  const u = t - CARD, W = WEEK[0].round; bg(W); const s = back(u / .3); g.save(); g.translate(960, 700); g.scale(.8 + .2 * s, .8 + .2 * s); fat(430); g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillStyle = shade(W, -.26); g.fillText("Weekly", 0, 16); g.fillStyle = PAPER; g.fillText("Weekly", 0, 0); g.restore();
  const drop = back((u - b(1)) / .3, 1.2), k = (t - CARD) / BEAT; if (u > b(1)) { const i = k < 4 ? 28 : k < 4.6 ? 29 : k < 5.6 ? 30 : 31; day(0, i, 1395, 416 - 700 * (1 - drop), 168); }
  if (u > b(2)) { g.save(); g.globalAlpha = clamp((u - b(2)) / .12); g.fillStyle = INK; plain(82, 800); g.textAlign = "center"; g.fillText("The calendar that is nice to Monday.", 960, 862 + 24 * (1 - out((u - b(2)) / .3))); g.restore(); }
}
/** The first four beats: a page of the calendar drops in, and somebody is in it. */
function hello(t) {
  bg(WEEK[0].round); const s = back(t / .32, 1.5), up = back((t - b(1.4)) / .35, 1.3); square(0, 960, 600 + 1100 * (s - 1) * -1 * -1, 800, (f, s0, k) => { if (t > b(1.4)) { k.save(); k.beginPath(); k.rect(-400, -900, 800, 900 + f); k.clip(); shadow(0, f - 6, 260, .25, k); day(0, t < b(2.6) ? 12 : t < b(2.85) ? 3 : 0, 0, f + 560 * (1 - up), 300, k); k.restore(); } }, { turn: .06 * Math.sin(t * 9) * Math.exp(-t * 4) });
  caption("Meet your week.", b(2), t, 1e9, 118);
}
const picture = (src) => new Promise((yes, no) => { const i = new Image(); i.onload = () => i.decode().then(() => yes(i)); i.onerror = () => no(new Error(src)); i.src = src; });
let once;
async function ready() {
  await Promise.all(["50px Bagel", "800 50px Gabarito"].map((f) => document.fonts.load(f))); Object.assign(CELL, await (await fetch("assets/days/cells.json")).json());
  await Promise.all(WEEK.map(async ({ id }) => { PIC[id] = await picture(`assets/days/${id}.webp`); }));
}
const scene = (t) => (t < DAYS ? hello : t < YEAR ? days : t < PILE ? year : t < ASK ? pile : t < SHARE ? ask : t < CALM ? share : t < PARTY ? calm : t < CARD ? party : card)(t);
/** Where the camera races, from when to when, inside one scene, and how long the picture is exposed there: streaks don't flicker, sharp edges do. */
const RACES = [[YEAR, YEAR + b(3.2), .15], [PARTY, PARTY + b(1.2), .08], ...STOPS.map(([a]) => [a, a + b(.9), .07]), [b(79), b(81.4), .09]];
let layer;
stage.draw(async (t) => {
  await (once ||= ready()); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; t += 1e-4; const race = RACES.find(([a, z]) => t >= a && t < z);
  if (!race) return scene(t);
  if (!layer) { const c = document.createElement("canvas"); c.width = 1920; c.height = 1080; layer = [c, c.getContext("2d")]; }
  const [a, z, long] = race, N = 9, open = long * Math.min(1, (z - t) / .12); // the first instants, one over the other, each a little fainter
  for (let i = 0; i < N; i++) { scene(clamp(t + ((i + .5) / N - .5) * open, a + 1e-4, z)); layer[1].globalAlpha = 1 / (i + 1); layer[1].drawImage(film, 0, 0); }
  g.drawImage(layer[0], 0, 0);
});
function ask(t) { // two beats of quiet: one question
  bg(WEEK[1].round); words(["Weekly asks what", "a day can take."], ASK, t, { big: 190, x: 170, y: 540 });
}
