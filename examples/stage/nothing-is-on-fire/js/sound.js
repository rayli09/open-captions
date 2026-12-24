const dice = (seed) => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------------------------------------------------------------- what is heard

stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(31), END = stage.duration;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(1.45, audio.destination); all.gain.setValueAtTime(1.45, END - .5); all.gain.linearRampToValueAtTime(0, END - .02); // the last breath is let go
  const flat = audio.createConvolver(), long = audio.createBuffer(2, RATE * 2.4, RATE); for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .42; d[i] = low * Math.exp(-i / RATE * 3.4) * Math.min(1, i / 300); } } flat.buffer = long; flat.connect(gain(.5, all));
  const hiss = audio.createBuffer(2, RATE * 7, RATE); for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; }
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const air = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(Math.max(0, from), any() * 5); n.stop(to); };
  const tone = (f, from, to, into, type = "sine") => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(Math.max(0, from)); o.stop(to); return o; };
  const both = (dry, wet, pan = 0) => { const p = audio.createStereoPanner(); p.pan.value = pan; p.connect(gain(dry, all)); p.connect(gain(wet, flat)); return p; };
  const curve = (g, points) => { g.gain.setValueAtTime(points[0][1], 0); for (const [t, v] of points) if (t > 0) g.gain.linearRampToValueAtTime(v, t); return g; };
  const hit = (at, peak, fall, into, rise = .004) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  // The breath: a low bowl that swells with the light and is let go with it. Each time it is rubbed, two of its tones beat.
  const swell = gain(0, both(.9, .5)); swell.gain.setValueCurveAtTime(Float32Array.from({ length: 1400 }, (_, i) => breath(i / 1399 * END) ** 1.2 * .30), 0, END - .01);
  for (const [f, a] of [[110, 1], [110.7, .8], [220.4, .55], [329.6, .34], [330.5, .22], [554.4, .10], [885, .035]]) tone(f, 0, END, gain(a * .5, swell));
  const breathing = gain(0, all); breathing.gain.setValueCurveAtTime(Float32Array.from({ length: 1400 }, (_, i) => { const t = i / 1399 * END; return Math.abs(breath(t + .1) - breath(t - .1)) * .10; }), 0, END - .01); air(0, END, filter("bandpass", 620, .6, breathing));
  for (const b of BREATHS) if (b > 0) for (const [f, a, fall] of [[220.4, .09, 1.5], [596, .035, .9], [1130, .012, .5]]) tone(f, b, b + 6, hit(b, a, fall, both(.8, .6), .03));
  // The room, and the canal below the window until the sun is gone.
  air(0, END, filter("lowpass", 210, .4, gain(.045, all)));
  const canal = curve(gain(0, all), [[0, .030], [10, .024], [15.5, .006], [END, .004]]); air(0, END, filter("bandpass", 480, 1.1, canal));
  for (let t = .4; t < 15; t += .5 + any() * 1.1) { const f = 340 + any() * 420, d = tone(f, t, t + .5, hit(t, (.012 + any() * .022) * (1 - t / 20), .05, both(.8, .7, any() * 1.2 - .9), .02)); d.frequency.setValueAtTime(f, t); d.frequency.linearRampToValueAtTime(f * (1.25 + any() * .4), t + .12); }
  // Two hundred and fourteen squares come to rest, each with a small sound.
  for (let k = 0; k < 214; k++) { const t = 4.95 + 1.75 * (k / 214) ** .8 + any() * .12, c = k % 16; tone(880 * 2 ** ([0, 4, 7, 12, 16][Math.floor(any() * 5)] / 12), t, t + .3, hit(t, .0065, .035, both(.7, .8, c / 8 - .9), .003)); }
  // One goes, and comes back.
  for (const [t, fs] of [[10.7, [440, 415]], [12.4, [415, 440]]]) fs.forEach((f, i) => tone(f, t + i * .22, t + 2, hit(t + i * .22, .040, .22, both(.7, .7, -.3), .02)));
  // The car, from left to right.
  { const p = audio.createStereoPanner(); p.pan.setValueAtTime(-.9, 15); p.pan.linearRampToValueAtTime(-.2, 18.4); p.pan.linearRampToValueAtTime(.95, 20.4); p.connect(all); const g = curve(gain(0, p), [[0, 0], [15, 0], [16.6, .045], [18.6, .085], [19.6, .17], [20.4, .06], [22, 0], [END, 0]]); air(14.9, 22.2, filter("lowpass", 520, .5, g)); air(14.9, 22.2, filter("bandpass", 1700, .5, gain(.16, g))); const o = tone(58, 14.9, 22.2, gain(.5, g), "triangle"); o.frequency.setValueAtTime(62, 19); o.frequency.linearRampToValueAtTime(53, 20.6); }
  // Then the breath that does not come. And this.
  { const g = gain(0, both(.75, .55, .15)); g.gain.setValueAtTime(0, BEEP); g.gain.linearRampToValueAtTime(.30, BEEP + .002); g.gain.setValueAtTime(.30, BEEP + .075); g.gain.linearRampToValueAtTime(0, BEEP + .080); tone(3150, BEEP, BEEP + .1, g); tone(6300, BEEP, BEEP + .1, gain(.18, g)); tone(9450, BEEP, BEEP + .1, gain(.10, g)); }
  // Only the fly is startled.
  { const t = BEEP + .10, p = audio.createStereoPanner(); p.pan.setValueAtTime(.2, t); p.pan.linearRampToValueAtTime(-.5, t + 1); p.connect(all); const g = gain(0, p); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.10, t + .03); g.gain.setTargetAtTime(0, t + .25, .22); const o = tone(205, t, t + 1.6, filter("bandpass", 900, .5, g), "sawtooth"); o.frequency.linearRampToValueAtTime(232, t + .3); o.frequency.linearRampToValueAtTime(190, t + 1.4); }
});
