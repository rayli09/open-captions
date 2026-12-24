// ---- The sound: type that knocks together, a roller, paper, a bell for the hour, and a bass that walks through the night.
// ---- Everything is timed from the same numbers as the picture. ----
stage.score((audio) => {
  const RATE = audio.sampleRate, all = audio.createDynamicsCompressor(), full = audio.createGain(); all.threshold.value = -20; all.ratio.value = 4; full.gain.value = 1.0; all.connect(full).connect(audio.destination);
  let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const hiss = audio.createBuffer(1, RATE * 2, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const hall = audio.createConvolver(), wet = audio.createGain(), tail = audio.createBuffer(2, RATE * 2.4, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.exp(-i / RATE * 3.2); } hall.buffer = tail; wet.gain.value = .16; hall.connect(wet).connect(all);
  const send = (node, side = 0) => { const pan = audio.createStereoPanner(); pan.pan.value = side; node.connect(pan); pan.connect(all); pan.connect(hall); };
  const ring = (t, f, loud, long, side, wave = "sine", up = .002) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = wave; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + up); g.gain.setTargetAtTime(0, t + up, long / 4); o.connect(g); send(g, side); o.start(t); o.stop(t + long * 2); };
  const rush = (t, long, from, to, loud, { q = 1, peak = .4, side = 0, kind = "bandpass" } = {}) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = hiss; n.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * peak); g.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(g); send(g, side); n.start(t, rnd() * 1.5); n.stop(t + long); };
  // Lead on lead: a knock, and a short dull ring that is lower for a larger letter.
  const clack = (t, size, side) => { const f = 2600 / (.6 + size), a = Math.min(1, .45 + size * .35); rush(t, .030, 5200, 2100, .55 * a, { q: .8, peak: .05, side }); ring(t, f, .16 * a, .10, side); ring(t, f * 1.63, .10 * a, .07, side); ring(t, 150, .30 * a * size, .09, side); };
  SETTING.forEach(({ n, gap }, k) => gap && PAGES[n].sorts.forEach((s, i) => { const t = arrives(k, i); if (t > 0) clack(t, s.cap / 100, 1 - 2 * (s.x / W) * .8 - .2); }));
  rush(AT.inked - .1, 1.0, 380, 700, .30, { q: .7, peak: .5, side: .4 }); rush(AT.inked - .1, 1.0, 2600, 3300, .10, { q: 1.5, peak: .6, side: .4 });
  const crackle = (from, long, many, loud, side = 0) => { for (let i = 0; i < many; i++) { const t = from + long * rnd(); rush(t, .012 + .03 * rnd(), 2500 + 4000 * rnd(), 1800 + 2500 * rnd(), loud * (.3 + .7 * rnd()), { q: 1.2, peak: .1, side: side + (rnd() - .5) * .5 }); } };
  const thump = (t, loud) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(46, t + .12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.setTargetAtTime(0, t + .01, .07); o.connect(g); send(g); o.start(t); o.stop(t + .7); rush(t, .09, 900, 300, loud * .7, { q: .6, peak: .06 }); };
  rush(AT.over, .7, 500, 1500, .16, { peak: .7 }); thump(AT.press, .95); rush(AT.peel, AT.down - AT.peel, 700, 1900, .13, { peak: .4 }); crackle(AT.peel, AT.down - AT.peel, 32, .22, .1); thump(AT.down, .22);
  for (const [from, to] of [[AT.fold, AT.folded], [AT.open, AT.opened]]) { rush(from, to - from, 600, 1300, .12, { side: -.3 }); crackle(from, to - from, 40, .26, -.3); thump(to - .02, .30); }
  for (const t of LAND.slice(1)) { rush(t - .22, .22, 500, 1600, .16, { peak: .95 }); thump(t, .55); rush(t, .06, 3200, 1500, .55, { q: .7, peak: .04 }); }
  // The hour, from the church.
  const bell = (t, loud, n = 57) => [[.5, .5, 5], [1, 1, 4], [1.19, .55, 3], [1.5, .35, 2.5], [2, .5, 2.2], [2.74, .22, 1.4], [3.76, .14, 1]].forEach(([k, a, long]) => ring(t, hz(n) * k, loud * a, long, -.5, "sine", .006));
  for (const t of [AT.down + .5, ...LAND.slice(1, 4).map((t) => t + .5)]) bell(t, .075); bell(LAND[4] + .5, .06, 64); bell(LAND[4] + 1, .05, 60);
  // The bass, a beat at a time, and a few high notes that ask a question. Both stop when the lamp goes out.
  const bass = (t, n, loud = .42) => { ring(t, hz(n), loud, .75, 0, "triangle", .006); ring(t, hz(n) * 2, loud * .22, .3, 0, "sine", .004); rush(t, .02, 900, 500, .10, { peak: .1 }); }, vibe = (t, n, loud = .10, long = 1.6, side = .25) => { ring(t, hz(n), loud, long, side, "sine", .004); ring(t, hz(n) * 4, loud * .16, long * .3, side); };
  const WALK = [33, 36, 38, 39, 40, 38, 36, 35, 29, 33, 36, 38, 28, 32, 35, 38]; let k = 0; for (let t = AT.down + .5; t < AT.opened + 2; t += .5, k++) bass(t, WALK[k % 16], k % 4 ? .34 : .44);
  const ASK = [[0, 76], [.75, 72], [1, 71], [4, 72], [4.75, 69], [5, 68]]; for (const from of [AT.down + 1, AT.drop2, AT.drop3, AT.drop4]) for (const [d, n] of ASK.slice(0, 3 + 3 * (from === AT.down + 1))) if (from + d < AT.fold || from > AT.fold) vibe(from + 1 + d, n - (from === AT.drop3 ? 2 : 0), .10);
  for (const [d, n] of [[.5, 69], [1.25, 65], [2, 64]]) vibe(AT.close - .5 + d, n, .09, 2.4);
  // The switch, and then the moon.
  rush(AT.off, .016, 4200, 2600, .7, { q: .8, peak: .05 }); ring(AT.off, 320, .2, .05, 0); for (const [d, n, a] of [[-3, 45, .10], [-2, 57, .08], [-1, 64, .08], [0, 48, .18], [.02, 60, .12], [.5, 67, .12], [1, 71, .12], [1.5, 74, .12], [2, 76, .11], [2.5, 79, .10], [3, 84, .07]]) vibe(AT.cloud + d, n, a, 4.5, (n - 64) / 30);
});
