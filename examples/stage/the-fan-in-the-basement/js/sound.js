// ---------------------------------------------------------------- the sound: written dot by dot into one buffer, from the same times
// Under everything the fan: mains hum, air, and one tick for each turn. Every other tone is a multiple of its 50 Hz, so one
// takes the hum for the key of the music. It slows with the blades, and when they stand there is nothing at all.
const LOUD = 1.5;
stage.score((audio) => {
  const rate = audio.sampleRate, N = Math.ceil(AT.over * rate), out = audio.createBuffer(2, N, rate), L = out.getChannelData(0), Rr = out.getChannelData(1), TAU = Math.PI * 2;
  let s = 1234567; const hiss = () => (s = Math.imul(s, 1664525) + 1013904223 | 0) / 2147483648;
  const put = (at, length, pan, fn) => { const a = Math.max(0, Math.round(at * rate)), n = Math.min(N - a, Math.round(length * rate)), l = Math.cos((pan + 1) * Math.PI / 4) * 1.414, r = Math.sin((pan + 1) * Math.PI / 4) * 1.414; for (let i = 0; i < n; i++) { const v = fn(i / rate, i / n); L[a + i] += v * l; Rr[a + i] += v * r; } };
  // the fan
  let turn_ = 0, blade = 0, air = 0, air2 = 0, low = 0; for (let i = 0; i < N; i++) { const t = i / rate, k = speed(t); if (k <= 0) break; const was = Math.floor(turn_ / TAU); turn_ += TAU * TURNS * k / rate; const w = turn_ * 50 / TURNS, near = t < AT.taped || t > AT.stop ? 1 : t > AT.above && t < AT.card ? .62 : .78, e = Math.min(1, t / .02) * near * Math.min(1, k * 1.6) ** .6;
    const n = hiss(); air += (n - air) * .055; air2 += (air - air2) * .05; low += (n - low) * .006; const beat_ = 1 + .34 * Math.sin(turn_ * 5);
    const hum = (.075 * Math.sin(w) + .068 * Math.sin(2 * w + .4) + .03 * Math.sin(3 * w + 1) + .034 * Math.sin(4 * w + 2) + .014 * Math.sin(6 * w) + .01 * Math.sin(8 * w + 1.3)) * (t < CLICK ? 1 : Math.max(.0, 1 - (t - CLICK) / .9) * .5 + .5);
    const v = e * (hum + beat_ * (air - air2) * .2 + low * .5); L[i] += v * (1 + .1 * Math.sin(turn_ * .5)); Rr[i] += v * (1 - .1 * Math.sin(turn_ * .5));
    if (k < .35 && Math.floor(turn_ * 5 / TAU) !== blade) put(t, .06, -.15, (u) => .13 * (1 - k * 2.5) * Math.exp(-u * 85) * (Math.sin(TAU * 230 * u) + .4 * Math.sin(TAU * 610 * u))); blade = Math.floor(turn_ * 5 / TAU);      // each blade by itself, at the end
    if (Math.floor(turn_ / TAU) !== was) put(t, .05, .15, (u) => .05 * Math.min(1, .35 + (1 - k)) * near * Math.exp(-u * 160) * Math.sin(TAU * 1750 * u) + .03 * (1 - k) * Math.exp(-u * 60) * Math.sin(TAU * 420 * u)); }
  // a soft hammer on a string, always a multiple of 50 Hz
  const tone = (at, m, loud = .1, pan = 0, length = 2.4) => put(at, length, pan, (u, p) => loud * Math.min(1, u * 260) * (1 - p) * (Math.exp(-u * 1.7) * Math.sin(TAU * 50 * m * u) + .4 * Math.exp(-u * 3.4) * Math.sin(TAU * 100 * m * u + .3) + .13 * Math.exp(-u * 7) * Math.sin(TAU * 150 * m * u)));
  const thud = (at, loud = .2) => { let b = 0; put(at, .3, 0, (u) => { b += (hiss() - b) * .12; return loud * (Math.exp(-u * 20) * Math.sin(TAU * (62 + 50 * Math.exp(-u * 40)) * u) + .7 * b * Math.exp(-u * 55)); }); };
  const rub = (at, length, loud, dark, pan = 0) => { let a = 0, b = 0; put(at, length, pan, (u, p) => { a += (hiss() - a) * dark; b += (a - b) * dark * .3; return loud * (a - b) * Math.sin(Math.PI * p) ** .6 * (.75 + .25 * Math.sin(u * 190 + 3 * Math.sin(u * 31))); }); };
  const tick = (at, loud, high, pan = 0) => put(at, .03, pan, (u) => loud * Math.exp(-u * 260) * (Math.sin(TAU * high * u) + .5 * hiss()));
  // cuts
  [[AT.corridor, 2, .2], [AT.fan, 3, .15], [AT.wall, 4, .15], [AT.switch_, 5, .13], [AT.phone, 4, .13], [AT.office, 6, .12], [AT.date, 5, .12], [AT.mug, 3, .16], [AT.bill, 4, .13], [AT.sum, 6, .12], [AT.board, 2, .18], [AT.plan, 7, .1], [AT.all, 3, .16], [AT.above, 2, .2], [AT.above + .13, 6, .1], [AT.above + .5, 9, .06], [AT.list, 4, .12], [AT.card, 3, .13], [TYPES[3] + .1, 2, .2]].forEach(([at, m, loud], i) => tone(at, m, loud * 1.25, (i % 3 - 1) * .25));
  for (const at of [AT.fan, AT.wall, AT.switch_, AT.phone, AT.office, AT.date, AT.mug]) { tick(at, .16, 2400, .2); thud(at, .13); }
  thud(AT.still + .3667, .55); tone(AT.still + .3667, 1, .3); tone(AT.still + .3667, 2, .2);
  thud(AT.taped, .3); rub(AT.taped + .02, .12, 1.1, .5, -.4); thud(AT.taped + .73, .3); rub(AT.taped + .75, .12, 1.1, .5, .4);
  rub(AT.bill, .3, .5, .4, -.2); rub(AT.sum + .5, .4, 1.5, .28, .3); thud(AT.sum + .92, .16);
  for (const [, a, b] of MARKS()) if (a > AT.board) rub(a, b - a, .9, .42, a < AT.plan ? -.3 : .3);
  rub(AT.gap - .3, .34, 1.4, .12);
  for (let n = 0; n < COUNT; n++) tick(AT.above + 1.3 + .75 * rnd(n, 91), .016, 1000 + 50 * Math.floor(rnd(n, 92) * 30), rnd(n, 93) * 1.6 - .8); for (const u of [1.65, 1.8, 1.95, 2.15]) tick(AT.above + u, .14, 1600, 0);
  let row = 0; for (let t = ROLL[0]; t < ROLL[1]; t += .002) { const r = Math.floor(mix(-640, THREE * ROW - 640, late(ramp(t, ...ROLL), 3.2)) / ROW); if (r !== row) { row = r; tick(t, .1, 1900, .1); } }
  CARD.forEach(([, v], i) => { for (let k = 0; k < v.length; k++) if (v[k] !== " ") tick(TYPES[i] + .1 + (k + 1) / 30, .055, 2600 + 300 * rnd(k, i), rnd(k, i + 5) * .4 - .2); });
  tick(CLICK, .5, 1500, .2); thud(CLICK, .3); tick(CLICK + .13, .3, 1900, .2); thud(CLICK + .32, .3);
  // the telephone: two bells and a clapper, 25 times a second; it rings on after the picture has gone
  for (const [k, loud] of [[0, 1], [3, .32]]) for (const [a, b] of RINGS) { const n = Math.round((b - a) * 25); for (let i = 0; i < n; i++) { const f = i % 2 ? 1130 : 1410; put(a + k + i / 25, i === n - 1 ? 1.1 : .3, i % 2 ? -.25 : .1, (u, p) => loud * .085 * (1 - p) * Math.exp(-u * 6) * (Math.sin(TAU * f * u) + .6 * Math.sin(TAU * f * 2.41 * u + 1) + .3 * Math.sin(TAU * f * 4.1 * u) * Math.exp(-u * 20) + .5 * Math.exp(-u * 400) * hiss())); } }
  // a hair of tape and iron in the loud places, and never over the top
  for (const c of [L, Rr]) for (let i = 0; i < N; i++) c[i] = Math.tanh(c[i] * LOUD) * .76;
  const play = audio.createBufferSource(); play.buffer = out; play.connect(audio.destination); play.start();
});
