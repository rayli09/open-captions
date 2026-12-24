// ---------------------------------------------------------------- the sound: water, a mutter, the little ball, and three notes on glass

stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(9), all = audio.createGain(); all.gain.value = 2.8; all.connect(audio.destination);
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; };
  // A tiled room: short, bright, and close.
  const room = audio.createConvolver(), tail = audio.createBuffer(2, RATE * 1.1, RATE); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .55; d[i] = low * exp(-i / RATE * 6.5); } } room.buffer = tail; room.connect(gain(.16, all));
  const both = (v) => { const g = gain(v, all); g.connect(room); return g; };
  const hiss = audio.createBuffer(1, RATE * 5, RATE), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], max(0, points[0][0])); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, max(0, at)); return g; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.loopEnd = 5; n.connect(into); n.start(from, any() * 4); n.stop(to); return n; };
  const hit = (at, peak, fall, to) => { const g = gain(0, to); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .002); g.gain.setTargetAtTime(0, at + .002, fall); return g; };
  const tone = (f, from, to, into, shape = "sine") => { const o = audio.createOscillator(); o.type = shape; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const ping = (at, v, pitch = 1, long = 1) => { for (const [f, a, d] of [[2140, 1, .10], [3870, .55, .07], [6020, .3, .04]]) tone(f * pitch, at, at + d * long * 9, hit(at, v * a, d * long, both(1))); };
  const drip = (at, v, f = 760) => { const o = tone(f, at, at + .3, hit(at, v, .035, both(1))); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 1.9, at + .07); };
  const glass = (at, n, v = .085) => { const f = 440 * 2 ** ((n - 69) / 12); for (const [k, a, d] of [[1, 1, .7], [2.76, .22, .22], [5.4, .07, .07]]) tone(f * k, at, at + 4, hit(at, v * a, d, both(1))); };

  noise(0, stage.duration, filter("lowpass", 420, .3, line([[0, .02], [stage.duration - .6, .02], [stage.duration, 0]], all)));
  drip(.55, .10); drip(3.35, .06, 900); drip(APRIL + 2.1, .07, 700); drip(JUNE + 1.9, .09, 640); drip(OTHER + 5.6, .08, 820);
  glass(.1, 74); glass(.6, 78, .07); glass(1.1, 81, .08); glass(.1, 50, .05);

  // Somebody mutters behind a hand: one breath for each syllable of "She knows about the boat".
  [[0, .09, 122, 480], [.12, .15, 131, 560], [.30, .06, 118, 620], [.38, .13, 126, 700], [.54, .06, 112, 560], [.62, .20, 101, 500]].forEach(([d, long, f, mouth]) => { const at = NEW + .1 + d, out = line([[at, 0], [at + .025, .30], [at + long * .7, .24], [at + long, 0]], filter("lowpass", 820, .5, both(1)));
    const o = tone(f, at, at + long + .02, filter("bandpass", mouth, 2.2, out), "sawtooth"); o.connect(filter("bandpass", mouth * 2.1, 4, gain(.4, out))); o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * .93, at + long); });

  // The ball: it rumbles as fast as it rolls, and scratches where it writes. Both are read off the picture's own path.
  { const from = ROLL, to = FLAT, g = gain(0, both(1)), b = filter("bandpass", 900, 1.4, g); noise(from, to + .05, b); for (let t = from; t <= to; t += 1 / 60) { const p = pen(t).bead, q = pen(t + 1 / 60).bead, v = hypot(p[0] - q[0], p[1] - q[1]) * 60; g.gain.linearRampToValueAtTime(min(.42, v * .010), t); b.frequency.linearRampToValueAtTime(500 + 24 * v, t); } g.gain.linearRampToValueAtTime(0, to + .04); ping(FLAT, .025, .8, .4); }
  { const n = CUT[1].letters.length, one = (DONE - .12 - WRITE) / n; CUT[1].path.forEach((way, i) => { if (!way.length) return; const at = WRITE + i * one, high = max(...way.map((p) => p[1])) - min(...way.map((p) => p[1]));
      noise(at, at + one, filter("bandpass", 2300 + 700 * high, 1.6, line([[at, 0], [at + .012, .19], [at + one * .45, .09], [at + one * .6, .16], [at + one * .96, 0]], both(1)))); tone(210 + 60 * high, at, at + .06, hit(at, .05, .012, both(1))); }); }
  ping(DONE, .10, 1.12, 1.5); glass(DONE + .02, 86, .035);

  // Put down on china: a ring runs round on its edge, and each time it comes by it taps.
  for (const at of [APRIL, JUNE]) { let turn = settle(0).a, last = turn; for (let p = 0; p < REST; p += 1 / 600) { const s = settle(p); if (s.a - last > 2.1 || p === 0) { last = s.a; ping(at + p, .018 + .30 * s.by, .94 + .10 * any(), .55); noise(at + p, at + p + .02, filter("highpass", 2600, .5, hit(at + p, .10 * s.by, .004, both(1)))); } } ping(at + REST, .03, .9, .4); }
  glass(APRIL + 1.0, 74, .07); glass(APRIL + 1.5, 78, .06); glass(APRIL + 2.0, 79, .07); glass(APRIL + 1.0, 47, .05);
  for (let i = 0; i <= SIZE; i++) { let a = 0, b = 1; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; if (soft(m) < i / SIZE) a = m; else b = m; } const at = PLAN + .35 + a; noise(at, at + .02, filter("bandpass", i % 10 ? 3800 : 2600, 2, hit(at, i % 10 ? .18 : .34, .004, both(1)))); }
  // The third time the last note does not come. It comes with the comma.
  glass(JUNE + 1.0, 74, .07); glass(JUNE + 1.5, 78, .06); glass(JUNE + 1.0, 43, .05);
  glass(OTHER + 2.0, 81, .08); glass(OTHER + 2.0, 50, .06); glass(OTHER + 3.7, 86, .05); glass(OTHER + 3.7, 62, .04);
});
