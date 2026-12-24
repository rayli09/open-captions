// ---------------------------------------------------------------- what is heard

stage.score((audio) => {
  const PER = audio.sampleRate; let s = 5; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, all = gain(1, audio.destination);
  const hall = audio.createConvolver(), long = audio.createBuffer(2, PER * 1.1, PER);
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .3; d[i] = low * Math.exp(-i / PER * 7); } } hall.buffer = long; hall.connect(gain(.35, all));
  const hiss = audio.createBuffer(1, PER * 5, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(to); }, tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const near = (v) => { const g = gain(v, all); g.connect(gain(.5, hall)); return g; }, hit = (at, peak, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .002); g.gain.setTargetAtTime(0, at + .002, fall); return g; };
  // A key: the finger on the cap, the stem on its plate, and the tray under it all.
  const key = (at, loud, low = 1) => { const to = near(loud); noise(at, at + .05, filter("bandpass", 3100 * low, .9, hit(at, .55, .004, to))); noise(at, at + .12, filter("bandpass", 950 * low, 2.2, hit(at + .004, .9, .012, to))); tone("sine", 172 * low, at, at + .4, hit(at + .004, .75, .045, to)); tone("sine", 391 * low, at, at + .3, hit(at + .004, .28, .022, to)); };
  for (const d of DOUBTS) { d.keys.forEach((at) => key(at, .13 + .05 * any(), 1.25 + .3 * any())); d.gone.filter((_, i) => i % 4 === 0).forEach((at) => key(at, .09, 1.5)); }
  key(PRESS + .07, .84, .82); key(PRESS + .36, .42, 1.3);
  // The room. It holds its breath after the key.
  const room = gain(0, all), bed = room.gain; for (const [at, v] of [[0, .0], [.5, .07], [PRESS, .07], [PRESS + .5, .014], [TOLD, .014], [TOLD + .8, .045], [HOME + 1.4, .04], [NIGHT, .016], [MONDAY - .05, .016], [MONDAY + .1, .055], [stage.duration - .5, .055], [stage.duration, 0]]) bed.linearRampToValueAtTime(v, at);
  noise(0, stage.duration, filter("lowpass", 420, .3, room)); tone("sine", 100, 0, stage.duration, gain(.12, room));
  // A clock in that silence, further off than the key.
  for (let at = PRESS + 1; at < BUZZ - .1; at++) noise(at, at + .03, filter("bandpass", 4200, 3, hit(at, .11, .005, near(1))));
  const buzz = (at) => { for (const from of [at, at + .42]) { const g = gain(0, near(.62)); g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(.4, from + .03); g.gain.setValueAtTime(.4, from + .25); g.gain.linearRampToValueAtTime(0, from + .3); tone("triangle", 158, from, from + .32, g); tone("square", 158, from, from + .32, filter("bandpass", 640, 1.2, gain(.5, g))); noise(from, from + .32, filter("bandpass", 1300, 2, gain(.12, g))); } }; buzz(BUZZ); buzz(ASKS);
  // Three soft notes for nothing happened, the same each time; the last one falls on the name.
  const bar = (at, f, v) => { const to = near(v); for (const [k, a, d] of [[1, .5, .55], [3.93, .10, .12], [9.2, .03, .04]]) tone("sine", f * k, at, at + 3, hit(at, a, d, to)); };
  [[0, 293.66], [.2, 440], [.4, 369.99]].forEach(([d, f]) => bar(TOLD + .15 + d, f, .5)); [[0, 146.83], [.2, 220], [.4, 185]].forEach(([d, f]) => bar(BACK + d, f, .5)); [[0, 146.83], [0, 293.66]].forEach(([d, f]) => bar(NAME + d, f, .34)); key(NAME, .6, .82);
  noise(BROKE, BROKE + .04, filter("bandpass", 2400, 3, hit(BROKE, .3, .006, near(1))));
  // Somebody goes home: steps that get smaller, and a door.
  [0, .5, .99, 1.5, 1.98].forEach((d, i) => { const at = HOME + .15 + d, v = .5 * .68 ** i; noise(at, at + .2, filter("lowpass", 520 - 60 * i, .8, hit(at, v, .028, near(1)))); tone("sine", 88, at, at + .3, hit(at, v * .5, .03, near(1))); });
  { const at = HOME + 2.35; noise(at, at + .4, filter("lowpass", 260, .8, hit(at, .55, .05, near(1)))); noise(at + .07, at + .2, filter("bandpass", 1500, 2, hit(at + .07, .09, .012, near(1)))); }
  // Monday puts a cup down.
  { const at = MONDAY + .12, to = near(.5); for (const [f, a, d] of [[2310, .12, .05], [3870, .07, .035], [5240, .04, .02]]) tone("sine", f, at, at + .5, hit(at, a, d, to)); noise(at, at + .1, filter("lowpass", 700, 1, hit(at, .7, .016, to))); tone("sine", 205, at, at + .3, hit(at, .35, .03, to)); }
  [[.9, 3200, 3900, .07], [1.02, 3600, 3000, .09], [1.2, 3300, 4100, .06], [2.9, 3100, 3700, .08], [3.05, 3500, 2900, .1]].forEach(([d, a, b, l]) => { const at = MONDAY + d, g = gain(0, near(.35)), o = tone("sine", a, at, at + l + .02, g); o.frequency.exponentialRampToValueAtTime(b, at + l); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.05, at + l * .4); g.gain.linearRampToValueAtTime(0, at + l); });
});
