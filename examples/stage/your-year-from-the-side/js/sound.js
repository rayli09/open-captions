// ---------------------------------------------------------------- the sound: the rows once more

const LOUD = 1.7;
stage.score(async (audio) => {
  const RATE = audio.sampleRate, N = round(T * RATE), dry = [new Float32Array(N), new Float32Array(N)], rnd = dice(5);
  // Everything goes into a ring as long as the film, so what still sounds at the end sounds on at the start.
  const put = (t, long, pan, f) => { const n0 = round(t * RATE), n = round(long * RATE), l = cos((pan + 1) * PI / 4), r = sin((pan + 1) * PI / 4); for (let i = 0; i < n; i++) { const v = f(i / RATE, i), k = ((n0 + i) % N + N) % N; dry[0][k] += v * l; dry[1][k] += v * r; } };
  const glass = (t, f, a, ring, pan = 0) => put(t, ring * 5, pan, (s) => a * min(1, s / .0012) * (exp(-s / ring) * sin(TAU * f * s) + .32 * exp(-s / ring * 2.3) * sin(TAU * f * 2.756 * s) + .10 * exp(-s / ring * 5) * sin(TAU * f * 5.404 * s)));
  const wood = (t, f, a, pan = 0) => put(t, .16, pan, (s) => a * min(1, s / .0006) * (exp(-s / .022) * sin(TAU * f * s) + .4 * exp(-s / .009) * sin(TAU * f * 2.57 * s) + .35 * exp(-s / .0022) * (rnd() * 2 - 1)));
  const SCALE = [0, 2, 4, 7, 9], note = (k) => 146.83 * 2 ** (floor(k / 5) + SCALE[(k % 5 + 5) % 5] / 12), tuned = (slept) => note(round((slept - 3) * 1.75) + 5);        // more sleep, higher
  // Every night at the moment its bead is up: dry ones are wood, wet ones glass, the fourteen ring on.
  for (const n of YEAR) { const t = come(n.day) + RISE + .16, pan = (n.day / 365 - .5) * 1.3, a = .034 + .010 * n.coffees; if (ODD.includes(n.day)) glass(t, tuned(n.slept) * 2, .05, .9, pan); else { const w = clamp(n.rain / 4); if (w < 1) wood(t, tuned(n.slept) * 1.5, a * 1.5 * (1 - w), pan); if (w > 0) glass(t, tuned(n.slept), a * .62 * w, .10 + .16 * n.rain / 10, pan); } }
  // While it turns: glass that is rubbed, out of tune by as much as the year is still askew to the lamp.
  const D = [146.83, 220, 329.63, 369.99], ph = D.map(() => [0, 0]);
  const from = 5.0, till = STOP + 1.6; put(from, till - from, 0, (s) => { const t = from + s, off = abs(sin(turned(t) - turned(STOP))), a = .020 * soft(s / 2.6) * soft((till - t) / 1.6) * (1 + .25 * sin(TAU * 4.3 * t) * off); let v = 0; D.forEach((f, i) => { ph[i][0] += f * (1 + .045 * off * (i % 2 ? 1 : -.7)) / RATE; ph[i][1] += f * (1 - .035 * off * (i % 2 ? .6 : -1)) / RATE; v += sin(TAU * ph[i][0]) + .7 * sin(TAU * ph[i][1]) + .16 * sin(TAU * 2 * ph[i][0]); }); return a * v; });
  [73.42, ...D, 440].forEach((f, i) => glass(STOP + .02 + i * .035, f, [.15, .12, .09, .075, .07, .05][i], 1.9 - i * .15, (i - 2.5) * .16));
  // The fourteen again, one by one, as slowly as one can count them.
  ODD.forEach((d, i) => glass(reds(i), tuned(YEAR[d].slept) * 2, .075, .75, -.35 + i * .04));
  // The wire is bent, and two notes that may be a name.
  let low = 0, last = 0; put(WRITE, BENT + .05, .4, (s) => { const n = rnd() * 2 - 1; low += (n - low) * .5; last += (low - last) * .22; return (low - last) * .055 * soft(s / .05) * soft((BENT - s) / .1) * (.35 + .65 * abs(sin(s * 8.6))) ** 2; });
  glass(WRITE + BENT - .06, 1479.98, .05, .35, .4);
  for (const [t, chord] of [[WRITE + .06, [493.88, 246.94]], [WRITE + .62, [369.99, 220, 146.83]]]) chord.forEach((f, i) => glass(t, f, .115 - .02 * i, 1.7, .1 - i * .1));
  wood(CUT, 392, .30); wood(CUT + .012, 196, .22);
  // A small room, run round the ring twice so that it closes.
  const wet = [0, 1].map((c) => { const src = dry[c], out = new Float32Array(N); for (const [d, g] of [[.0297, .80], [.0371, .78], [.0411, .77], [.0437, .75]]) { const n = round((d + c * .0011) * RATE), line = new Float32Array(n); let damp = 0; for (let i = 0; i < 2 * N; i++) { const k = i % n, v = line[k]; damp += (v - damp) * .45; line[k] = src[i % N] + damp * g; if (i >= N) out[i - N] += v * .25; } } return out; });
  const all = audio.createBuffer(2, N, RATE); for (const c of [0, 1]) { const o = all.getChannelData(c); for (let i = 0; i < N; i++) { const v = (dry[c][i] + wet[c][i] * .34) * LOUD; o[i] = .86 * Math.tanh(v / .86); } }
  const play = audio.createBufferSource(); play.buffer = all; play.connect(audio.destination); play.start(0);
});
