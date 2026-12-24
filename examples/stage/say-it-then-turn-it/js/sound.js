// ---------------------------------------------------------------- the sound: small things heard from close by, at the times of the picture
stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(4711), gain = (v, to) => { const n = audio.createGain(); n.gain.value = v; n.connect(to); return n; }, stop = audio.createDynamicsCompressor(); stop.threshold.value = -9; stop.ratio.value = 16; stop.attack.value = .002; stop.release.value = .12; stop.knee.value = 4; stop.connect(gain(.8, audio.destination)); const all = gain(1.5, stop);
  const room = audio.createConvolver(), long = audio.createBuffer(2, RATE * 1.9, RATE); for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / RATE * 4.2) * Math.min(1, i / 400); } } room.buffer = long; room.connect(gain(.42, all));
  const hiss = audio.createBuffer(1, RATE * 5, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; }
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; }, both = (dry, wet, pan = 0) => { const p = audio.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); p.connect(gain(dry, all)); p.connect(gain(wet, room)); return p; };
  const air = (a, b, to) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(to); n.start(Math.max(0, a), any() * 4); n.stop(b); }, hit = (at, peak, fall, to, rise = .002) => { const n = gain(0, to); n.gain.setValueAtTime(0, at); n.gain.linearRampToValueAtTime(peak, at + rise); n.gain.setTargetAtTime(0, at + rise, fall); return n; };
  const tone = (f, a, b, to, type = "sine") => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(a); o.stop(b); return o; }, along = (f, a, b, to) => { const n = gain(0, to), k = Math.ceil((b - a) * 40) + 1; n.gain.setValueCurveAtTime(Float32Array.from({ length: k }, (_, i) => f(a + (b - a) * i / (k - 1))), a, b - a); return n; };
  const note = (n) => 146.83 * 2 ** (n / 12), wood = (at, n, v, pan = 0, fall = .22) => { const to = both(.8, .5, pan); tone(note(n), at, at + 2, hit(at, v, fall, to)); tone(note(n) * 3.93, at, at + .4, hit(at, v * .22, .03, to)); air(at, at + .04, filter("bandpass", 1800, 1, hit(at, v * .35, .004, to))); };
  const glass = (at, n, v, pan = 0, fall = .7) => { const to = both(.5, .8, pan); for (const [k, a, d] of [[1, 1, 1], [2.76, .28, .35], [5.4, .08, .15]]) tone(note(n) * k, at, at + 4 * d + .3, hit(at, v * a, fall * d, to, .004)); };
  // a button: down, and a little higher up again
  const click = (at, v = 1, pan = 0) => { for (const [u, f, a] of [[at - .03, 1900, .16], [at + .07, 2700, .07]]) { const to = both(1, .22, pan); air(u, u + .06, filter("bandpass", f, 1.4, hit(u, a * v * 1.8, .005, to, .001))); tone(f / 11, u, u + .15, hit(u, a * v * .9, .016, to)); } };
  const tick = (at, v, f = 3200, pan = 0) => air(at, at + .03, filter("bandpass", f, 3, hit(at, v, .0035, both(1, .15, pan), .001)));
  const rustle = (at, v, len, pan = 0) => { const to = both(.9, .3, pan); air(at, at + len + .4, filter("highpass", 1700, .5, along((t) => v * Math.sin(Math.PI * clamp((t - at) / len)) ** .8 * (.35 + .65 * Math.abs(Math.sin(t * 61) * Math.sin(t * 23 + 1))), at, at + len, to))); };

  CLICKS.forEach((c) => click(c, c === T.press ? 1.35 : 1));
  // the box opens; the letters
  wood(T.box + .04, 0, .10, 0, .3); [...SAID].forEach((c, i) => { if (c !== " " && i % 2 === 0) tick(T.type + i / TYPED, .10 + .07 * any(), 1500 + 900 * any(), -.15 + any() * .3); }); [...FIT].forEach((c, i) => { if (i % 2 === 0) tick(T.ask + i / 46, .07 + .04 * any(), 1700 + 700 * any()); }); [..."Count it in beans."].forEach((c, i) => tick(T.remark + .57 + i / 34, .06 + .04 * any(), 1900)); glass(T.chip + .1, 24, .012);
  // night falls while one types: a low fifth, which stays until the dials have been turned
  { const g = along((t) => .042 * smooth((t - T.dark) / 2) * (1 - smooth((t - T.whole) / 1.4)) * (onPaper(t) ? .45 : 1), T.dark, T.whole + 1.5, both(.8, .4)); for (const [n, a] of [[-12, 1], [-11.96, .7], [-5, .6], [2, .25], [7.03, .16]]) tone(note(n), T.dark, T.whole + 1.6, gain(a, g)); }
  glass(T.words[0], 31, .045); { const scale = [24, 26, 28, 31, 33, 36, 38, 40]; for (let i = 0; i < 26; i++) glass(T.words[1] + .7 * (i / 26) ** .8 + any() * .03, scale[Math.floor(any() * 8)], .007 + .012 * any(), any() * 1.4 - .7, .35); } [12, 16, 19, 24].forEach((n, i) => glass(T.words[2] + i * .16, n, .028, i * .3 - .45, .8)); wood(T.gone, 12, .07); 
  // the dials: one tick for every ten minutes, every five in a hundred, every two points
  const ratchet = (f, step, [a, b], v, hz) => { let was = Math.floor(f(a) / step); for (let t = a; t < b; t += .004) { const n = Math.floor(f(t) / step + 1e-6); if (n !== was) { was = n; tick(t, v, hz, .3); } } };
  [0, 1, 2].forEach((i) => wood(T.list + .18 + i * .19, [7, 9, 12][i], .055, .2, .1)); ratchet(turned, 1 / 6, T.drag, .16, 2600); ratchet(big, .05, T.names, .12, 3000); ratchet(digitsAt, .05, T.digits, .12, 3000); ratchet(swellAt, .2, T.swell, .10, 2400); ratchet(sizeOf, 2, T.size, .13, 2800); rustle(T.paper, .10, .22, -.2); rustle(T.night, .06, .2, -.2);
  // the harbour, as rough as one makes it
  const calm = T.clock + .9; air(T.said, calm, filter("lowpass", 700, .4, along((t) => .032 * smooth((t - T.said) / 1.2) * (1 - smooth((t - T.clock) / .9)) * (.7 + .3 * Math.sin(t * 1.5)) * (.7 + .55 * swellAt(t)), T.said, calm, both(.9, .3)))); T.coats.forEach((c, i) => wood(c, [7, 9, 12, 14, 19][i], .10, .2)); wood(T.after, -5, .13, 0, .5); [0, 1, 2].forEach((i) => tick(T.said + .2 + i * .16, .06, 2200, -.2));
  // paper, and ink
  rustle(T.fold + .05, .13, .5, -.4); rustle(T.fold + .4, .12, .5, .4); wood(T.ink, 4, .09, .2);
  // three hundred and forty-one beans, more or less
  PACKETS.forEach(([year, n], i) => { for (let k = 0; k < n / 10; k++) { const at = T.beans + .3 + 1.1 * (i * .1 + .3 + .55 * (k / 85) + .1 * any()) / 1.9, f = 1500 + 1700 * any(); tick(at, .018 + .03 * any(), f, i / 7 - .6); if (k % 3 === 0) tone(f / 3.2, at, at + .08, hit(at, .010, .012, both(.9, .3, i / 7 - .6))); } });
  T.ways.forEach((c, i) => { tick(c, .08, 2400, .3); if (i < 3) glass(c, [12, 16, 19][i], .018, .2, .3); });
  // the metronome on the wall, whenever one is near enough: it strikes where its arm turns back
  [...T.walls.map((w) => [...w, .035]), [...T.far, .05]].forEach(([a, b, v]) => { for (let k = Math.ceil(a / .625); k * .625 < b + .2; k++) wood(k * .625, k % 2 ? 19 : 16, v, -.2, .05); });
  // the camera's own wind, by how fast it goes in or out
  const wind = (t) => { const a = view(t), b = view(t + .025); return Math.min(1, (Math.abs(Math.log(b[1] / a[1])) + .55 * Math.hypot(b[0][0] - a[0][0], b[0][1] - a[0][1]) / a[1]) / .025 / 5) ** 1.3; }; air(0, T.name + .6, filter("bandpass", 420, .5, along((t) => .11 * wind(t), 0, T.name + .6, both(.8, .4))));
  // It is put on the shelf. Then the name, and nothing.
  { const at = T.shelf[0] - .04, to = both(1, .6); tone(82, at, at + .7, hit(at, .24, .07, to)); tone(196, at, at + .4, hit(at, .10, .035, to)); air(at, at + .05, filter("lowpass", 900, .7, hit(at, .22, .012, to))); }
  [0, 7, 12, 16, 24].forEach((n, i) => { glass(T.name + .02 + i * .045, n, [.10, .07, .055, .04, .018][i], i * .2 - .4, 1.0); });
});
