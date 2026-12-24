// ---------------------------------------------------------------- the sound: a small clarinet, a plucked bass, and glass where something is touched

stage.score((audio) => {
  const PER = audio.sampleRate; let seed = 5; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(2.1, audio.destination);
  const hall = audio.createConvolver(), tail = audio.createBuffer(2, PER * 1.6, PER); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .3; d[i] = low * exp(-i / PER * 4.2) * .4; } } hall.buffer = tail; hall.connect(gain(.35, all));
  const hiss = audio.createBuffer(1, PER * 4, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const both = (v) => { const g = gain(v, all); g.connect(gain(.8, hall)); return g; }, filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], max(0, points[0][0])); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, max(0, at)); return g; };
  const hit = (at, peak, fall, to) => { const g = gain(0, to); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .004); g.gain.setTargetAtTime(0, at + .004, fall); return g; };
  const tone = (f, from, to, into) => { const o = audio.createOscillator(); o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; }, noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 3); n.stop(to); };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), pluck = (at, n, v = .16) => { for (const [k, a, d] of [[1, 1, .34], [2, .45, .16], [3, .16, .08]]) tone(hz(n) * k, at, at + 1.8, hit(at, v * a, d, both(1))); noise(at, at + .04, filter("lowpass", 700, .6, hit(at, v * .5, .006, both(1)))); };
  const reed = (at, long, n, v = .05) => { for (const [k, a] of [[1, 1], [2, .05], [3, .32], [5, .10], [7, .03]]) tone(hz(n) * k, at, at + long + .3, line([[at, 0], [at + .07, v * a], [at + long * .7, v * a * .8], [at + long + .12, 0]], both(1))); };
  const glass = (at, n, v = .09) => { for (const [k, a, d] of [[1, 1, .5], [2.71, .30, .14], [5.15, .10, .04]]) tone(hz(n) * k, at, at + 2.5, hit(at, v * a, d, both(1))); };
  noise(0, stage.duration, filter("lowpass", 380, .3, line([[0, 0], [.3, .035], [stage.duration - .5, .035], [stage.duration, 0]], all)));
  // The tune takes its time, and stops where the feeler is about to touch something.
  const tune = (at, notes) => notes.forEach(([d, long, n]) => reed(at + d, long, n)), walk = (at, notes) => notes.forEach((n, i) => pluck(at + i, n));
  walk(.5, [41, 48]); tune(.5, [[0, .45, 65], [.5, .22, 69], [.75, .9, 72]]);
  walk(SHELL + .3, [41, 48, 46]); tune(NEAR + .15, [[0, .45, 70], [.5, .22, 69], [.75, .5, 67], [1.4, .8, 65]]);
  walk(VISIT, [46, 48]); tune(VISIT + .9, [[0, .35, 74], [.4, .5, 72]]); tune(VISIT + 2.35, [[0, .3, 70], [.35, .3, 67], [.7, .8, 64]]);
  for (let k = 0; k < 4; k++) glass(HOP + 4 * k, [77, 79, 81, 82][k], k === 2 ? .10 : .06);
  // Below: the waves, one after the other, very soft.
  for (let at = BELOW + .1; at < TOUCH - .5; at += 1 / 1.18) noise(at, at + .9, filter("bandpass", 320, .8, line([[at, 0], [at + .3, .085], [at + .85, 0]], both(1))));
  for (const [at, f, v] of [[VISIT + .4, 900, .07], [VISIT + 2.0, 1300, .08]]) noise(at, at + .6, filter("bandpass", f, .7, line([[at, 0], [at + .22, v], [at + .55, 0]], both(1))));
  // Forthwith: one short breath of air, and the whole tune at once.
  noise(DONE, DONE + .3, filter("highpass", 1500, .5, line([[DONE, 0], [DONE + ZIP * .8, .06], [DONE + ZIP + .06, 0]], both(1)))); [41, 53, 60, 65, 69, 72, 77].forEach((n, i) => i < 2 ? pluck(DONE + ZIP, n, .11) : glass(DONE + ZIP + (i - 2) * .02, n, .026));
  walk(NAME + .4, [46, 48]); tune(NAME + .4, [[0, .45, 65], [.5, .22, 69], [.75, 1.1, 72]]);
  glass(THERE, 84, .09); pluck(THERE + .5, 41, .2); tune(THERE + .5, [[0, .3, 69], [.35, .3, 67], [.7, 1.2, 65]]);
});
