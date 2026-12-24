// ---------------------------------------------------------------- what is heard

// One low stroke for every line, solemn to the last, tomatoes included. Under it the fans, which come nearer as one
// walks round; then water, one drop at a time, off the glass.
stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(12), END = stage.duration;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(1.55, audio.destination); all.gain.setValueAtTime(1.55, END - .7); all.gain.linearRampToValueAtTime(0, END);
  const hall = audio.createConvolver(), long = audio.createBuffer(2, RATE * 3.2, RATE); for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .30; d[i] = low * Math.exp(-i / RATE * 2.3) * Math.min(1, i / 400); } } hall.buffer = long; hall.connect(gain(.42, all));
  const hiss = audio.createBuffer(2, RATE * 6, RATE); for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; }
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const air = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(to); };
  const tone = (f, from, to, into, type = "sine") => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const both = (dry, wet) => { const g = gain(1, all); g.gain.value = dry; g.connect(gain(wet / Math.max(dry, .001), hall)); return g; };
  const hit = (at, peak, fall, into, rise = .006) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const curve = (g, points) => { g.gain.setValueAtTime(points[0][1], 0); for (const [t, v] of points) g.gain.linearRampToValueAtTime(v, Math.max(t, .001)); };
  // The stroke: a skin that sinks in pitch, and strings under it with enough overtones for a small speaker.
  const stroke = (at, f, loud, also = []) => { const o = both(.8, .5), d = tone(f * 1.9, at, at + 1.2, hit(at, .32 * loud, .16, o)); d.frequency.setValueAtTime(f * 1.9, at); d.frequency.exponentialRampToValueAtTime(f, at + .11); air(at, at + .3, filter("lowpass", 240, .7, hit(at, .30 * loud, .035, o)));
    for (const n of [f, f * 2, f * 3, ...also]) for (const [k, a] of [[1, 1], [2, .34], [3, .16], [4, .07]]) tone(n * k * (1 + (any() - .5) * .003), at, at + 5, hit(at, .125 * a * loud / Math.max(1, n / 110), 1.05, o, .05)); };
  const A = 55; stroke(.03, A, 1); stroke(SAYS[1].from, A, .9); stroke(SAYS[2].from, A * 2 ** (-2 / 12), .95); stroke(SAYS[3].from, A * 2 ** (-4 / 12), .95, [A * 2 ** (24 / 12)]); stroke(SAYS[4].from, A * 2 ** (-2 / 12), .95, [A * 2 ** (26 / 12)]); stroke(SAYS[5].from, A * 2 ** (-2 / 12), .55, [A * 2 ** (22 / 12)]); stroke(SAYS[6].from, A, .9, [A * 4, A * 2 ** (28 / 12)]);
  // The line of light, a wet finger on glass, very far away; it stops when the walk begins.
  const thin = both(.5, .5), g1 = gain(0, thin); curve(g1, [[0, .010], [2.6, .020], [8.4, .014], [9.6, 0]]); for (const [f, a] of [[880, 1], [882.6, .8], [1318.5, .5], [2640, .12]]) tone(f, 0, 9.8, gain(a, g1));
  // Fans: air through a punched door, and the hum of what turns it. Behind the machine it is all around.
  const near = [[0, .012], [WAKE, .014], [WAKE + 2, .05], [9, .055], [12.6, .150], [17.4, .135], [20, .115], [22.4, .085], [END - .6, .075], [END, .05]], fans = gain(0, all); curve(fans, near.map(([t, v]) => [t, v * 1.7])); air(0, END, filter("lowpass", 420, .5, fans)); air(0, END, filter("bandpass", 1050, .8, gain(.22, fans)));
  const hum = gain(0, all); curve(hum, near.map(([t, v]) => [t, v * .24])); for (const [f, a] of [[117, 1], [234.4, .6], [351, .25], [819, .07]]) tone(f, 0, END, gain(a, hum));
  // Thinking: dry, tiny, uneven.
  for (let t = WAKE; t < 9.4; t += .045 + any() * .17) air(t, t + .03, filter("bandpass", 3200 + any() * 2600, 6, hit(t, .05 + any() * .07, .0035, both(.9, .15), .001)));
  // Leaves.
  const leaf = gain(0, all); curve(leaf, [[0, 0], [11, 0], [13, .010], [16, .005], [18.8, .016], [21, .008], [23, .012], [END, .006]]); air(10.8, END, filter("highpass", 3800, .5, leaf));
  // Drops.
  for (const [t, f, v] of [[10.3, 1250, .10], [11.35, 980, .08], [14.55, 1120, .12], [18.05, 1400, .12], [21.55, 1050, .10], [24.6, 1250, .15]]) { const o = both(.8, .7), d = tone(f, t, t + .3, hit(t, v, .028, o, .002)); d.frequency.setValueAtTime(f, t); d.frequency.exponentialRampToValueAtTime(f * 1.75, t + .06); air(t, t + .03, filter("bandpass", 2400, 2, hit(t, v * .5, .004, o, .001))); }
});
