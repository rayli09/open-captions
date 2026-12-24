// ---------------------------------------------------------------- what is heard

stage.score((audio) => {
  const PER = audio.sampleRate, any = dice(5);
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // Sharp blades are all peak: the bus bends what is above .5 and lets nothing over .67.
  const bend = audio.createWaveShaper(); bend.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 3, a = Math.abs(x); return Math.sign(x) * (a < .5 ? a : .5 + .17 * Math.tanh((a - .5) / .17)); }); { const air = audio.createBiquadFilter(); air.type = "lowpass"; air.frequency.value = 10000; bend.connect(air); air.connect(audio.destination); }
  const all = gain(2.2 / 3, bend), garden = audio.createConvolver(), long = audio.createBuffer(2, PER * 1.1, PER);
  // Hedges swallow nearly everything: a short, dull room, and a few leaves.
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .22; d[i] = low * Math.exp(-i / PER * 7.5) * .6; } }
  garden.buffer = long; garden.connect(gain(.5, all));
  const hiss = audio.createBuffer(1, PER * 6, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(Math.max(0, from), any() * 5); n.stop(to); };
  const both = (v, side = 0) => { const g = gain(v), p = audio.createStereoPanner(); p.pan.value = side; g.connect(p); p.connect(all); p.connect(gain(.7, garden)); return g; };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const hit = (at, peak, rise, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], 0); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, at); return g; };

  // Morning air, near to nothing between the hedges; the fountain at lunch.
  noise(0, stage.duration, filter("lowpass", 700, .3, line([[0, .09], [DIVE, .09], [DOWN, .03], [NEARLY, .022], [BITES[0], .016], [LIFT, .03], [UP, .08], [stage.duration - .5, .08], [stage.duration, 0]], all)));
  noise(LUNCH, stage.duration, filter("bandpass", 2600, .5, line([[LUNCH, .08], [LUNCH + 1.5, .06], [stage.duration - .5, .06], [stage.duration, 0]], both(1, -.3))));
  for (let t = LUNCH; t < stage.duration - .3; t += .035 + .06 * any()) tone("sine", 900 + 1500 * any(), t, t + .05, hit(t, .010 * any(), .002, .010, both(1, -.3)));
  // The way down and the way up.
  const rush = (from, top, to, v) => { const f = filter("bandpass", 300, .7, line([[from, 0], [top, v], [to, 0]], all)); f.frequency.setValueAtTime(220, from); f.frequency.exponentialRampToValueAtTime(900, top); f.frequency.exponentialRampToValueAtTime(240, to); noise(from, to, f); };
  rush(DIVE, DOWN - .75, DOWN + .15, .17); rush(LIFT, LIFT + 1.8, UP + .2, .07);
  // Birds that sing until one is in the lanes, and again when it is light.
  const sing = (at, v, side) => { let t = at; const f0 = 2500 + 1400 * any(); for (let i = 0; i < 2 + 4 * any(); i++) { const l = .05 + .08 * any(), f = f0 * (.85 + .4 * any()), o = audio.createOscillator(), g = gain(0, both(.7, side)); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (.8 + .5 * any()), t + l); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(2 * v, t + l * .3); g.gain.linearRampToValueAtTime(0, t + l); o.connect(g); o.start(t); o.stop(t + l + .02); t += l + .03 + .05 * any(); } };
  for (const [at, v, side] of [[.2, .02, .5], [.95, .026, -.6], [1.5, .016, .2], [CALL + .3, .006, .8], [GATE + .5, .02, .6], [GATE + 1.6, .016, -.4], [LUNCH + .6, .018, .7], [LUNCH + 2.1, .014, -.7]]) sing(at, v, side);
  // Gravel under his shoes, in every shot in which somebody walks.
  const step = (at, v, side = 0) => { for (let i = 0; i < 9; i++) { const t = at + .11 * any() ** 1.5; noise(t, t + .06, filter("bandpass", 1400 + 2600 * any(), 1.4, hit(t, v * (.25 + .75 * any()), .001, .009, both(1, side)))); } tone("sine", 90, at, at + .2, hit(at, v * .5, .004, .03, both(1, side))); };
  const walk = (from, to, v, side) => { for (let t = from, i = 0; t < to; t += .53, i++) step(t, 1.9 * v * (i % 2 ? 1 : .85), side); };
  walk(.25, DIVE, .035, .7); walk(DOWN + .15, BENCH - .1, .16); walk(BENCH + .1, BENCH + .3, .1); walk(NEARLY + .05, NEARLY + .5, .13); walk(GATE + .05, GATE + 1.6, .12, -.4); walk(GATE + 2.1, LUNCH - .1, .1, -.3); walk(LUNCH + .3, stage.duration - .5, .03, .6);

  // A harpsichord, as the garden would have one. Every sign asks the same small question, a tone higher; the cut is the way home, a step to a hedge.
  const string = (f) => { const n = Math.round(PER / f), out = audio.createBuffer(1, PER * 1.6, PER), d = out.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { const w = any() * 2 - 1; d[i] = w - low * .35; low = w; } for (let i = n; i < d.length; i++) d[i] = .4985 * d[i - n] + .4985 * d[i - n + (i > n ? -1 : 0)]; for (let i = 0; i < 600; i++) d[d.length - 1 - i] *= i / 600; return [out, PER / (n + .5) / f]; };
  const strings = new Map(), pluck = (at, f, v, side = 0) => { if (!strings.has(f)) strings.set(f, string(f)); const [b, off] = strings.get(f), s = audio.createBufferSource(); s.buffer = b; s.playbackRate.value = 1 / off; s.connect(filter("highpass", 140, .4, both(v, side))); s.start(at); noise(at, at + .02, filter("bandpass", 3800, 1, hit(at, v * .12, .001, .004, both(1, side)))); };
  const N = (n) => 440 * 2 ** ((n - 69) / 12);
  [[DOWN - .1, 62], [CALL + .1, 64], [BENCH + .1, 65], [PAUSE + .1, 67]].forEach(([at, n]) => { pluck(at, N(n - 12), .34); pluck(at + .02, N(n), .40); pluck(at + .17, N(n + 3), .34, .1); pluck(at + .34, N(n + 6), .40, -.1); });      // up and never home
  // Then nothing at all, and the shears: two blades that slide along each other, and meet.
  const snip = (at, v, side = 0) => {
    const g = both(1, side), len = .16; for (const [f, q, a] of [[5200, 3, .5], [3300, 5, .6], [7400, 4, .3]]) { const b = filter("bandpass", f * .7, q, line([[at - len, 0], [at - len * .4, v * a * .5], [at - .004, v * a], [at + .012, 0]], g)); b.frequency.setValueAtTime(f * .62, at - len); b.frequency.linearRampToValueAtTime(f * 1.12, at); noise(at - len, at + .03, b); }
    for (const [f, a, d] of [[2310, .30, .05], [3790, .22, .035], [6120, .14, .02], [1180, .16, .03]]) tone("sine", f, at, at + .5, hit(at, v * a, .001, d, g)); noise(at, at + .05, filter("lowpass", 1700, .8, hit(at, v * 1.3, .001, .008, g))); tone("sine", 74, at, at + .4, hit(at, v * .9, .003, .05, g));
    for (let i = 0; i < 26; i++) { const t = at + .04 + .55 * any() ** 1.4; noise(t, t + .03, filter("bandpass", 2600 + 4200 * any(), 1.2, hit(t, v * .16 * any(), .001, .006, both(1, side + (any() - .5) * .5)))); }      // and what comes down
  };
  BITES.forEach((at) => snip(at, .24)); FALL.forEach((at, i) => { if (i > 2) snip(at, .18, (i - 8) / 9); });
  BITES.forEach((at, i) => pluck(at + .01, N([50, 57, 62][i]), .26));
  const SCALE = [66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85]; FALL.slice(3).forEach((at, i) => { pluck(at + .01, N(SCALE[i]), .26, (i - 5) / 8); if (i % 4 === 0) pluck(at + .01, N([50, 55, 57][i / 4]), .15); });
  // Pigeons: wings that clap at first and then only whistle.
  for (let b = 0; b < 9; b++) for (let i = 0; i < 14; i++) { const t = FALL[7] - .08 + b * .06 + i * (.085 + .004 * b); noise(t, t + .07, filter("bandpass", 700 + 500 * any(), .9, hit(t, .075 * Math.exp(-i / 5), .008, .016, both(1, (b - 4) / 6)))); }
  // The button: down, home, up.
  const click = CLICK; noise(click, click + .1, filter("lowpass", 900, .8, hit(click, .45, .002, .016, both(1, -.3)))); tone("sine", 58, click, click + .8, hit(click, .24, .004, .08, both(1, -.3))); noise(click + .24, click + .33, filter("bandpass", 1500, 1, hit(click + .24, .28, .002, .010, both(1, -.3))));
  [38, 50, 57, 62, 66, 69, 74, 86].forEach((n, i) => pluck(click + .02 + i * .022, N(n), .15, (i - 3) / 8));
  // The name gets the question once more, answered. At lunch, only the end of it.
  [[.25, 74], [.42, 78], [.59, 81], [.93, 79], [1.10, 76], [1.27, 73], [1.61, 74], [1.61, 62], [1.61, 50]].forEach(([d, n]) => pluck(GATE + d, N(n), d > 1.6 ? .22 : .32)); [[.9, 69], [1.07, 73], [1.24, 74], [1.24, 66], [1.24, 50]].forEach(([d, n]) => pluck(LUNCH + d + .9, N(n), .30));
});
