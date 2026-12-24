// ---------------------------------------------------------------- the sound, from the same times, each from its own side of the room

stage.score((audio, voice) => {
  const PER = audio.sampleRate; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all = audio.createGain(); all.gain.value = .78; const hold = audio.createDynamicsCompressor(); hold.threshold.value = -9; hold.ratio.value = 6; hold.attack.value = .002; all.connect(hold).connect(audio.destination);
  // Two rooms: the kitchen, small and tiled, and the hall with its stairs.
  const room = (long, dark, wet) => { const b = audio.createBuffer(2, PER * long, PER); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((rnd() * 2 - 1) - low) * dark; d[i] = low * Math.exp(-i / PER / long * 6.5); } } const v = audio.createConvolver(), g = audio.createGain(); v.buffer = b; g.gain.value = wet; v.connect(g).connect(all); return v; };
  const kitchen = room(.7, .5, .5), hall = room(1.9, .22, .9);
  const hiss = audio.createBuffer(2, PER * 6, PER); for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  const gain = (v = 0) => { const g = audio.createGain(); g.gain.value = v; return g; }, side = (x, ...to) => { const p = audio.createStereoPanner(); p.pan.value = x; (to.length ? to : [all]).forEach((n) => p.connect(n)); return p; }, filter = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const noise = (from, to) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(from, rnd() * 5); n.stop(to); return n; };
  const tone = (type, f, from, to) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.start(from); o.stop(to); return o; };
  const hit = (t, peak, fall, to) => { const g = gain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .003); g.gain.setTargetAtTime(0, t + .003, fall); g.connect(to); return g; };

  // The fridge: mains hum with its overtones, slightly out of step, and a rattle when it stops.
  const left = side(-.65, all, kitchen), hum = (from, to, start) => { const g = gain(); g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(.12, from + (start ? .12 : .02)); g.gain.setValueAtTime(.12, to - .02); g.gain.linearRampToValueAtTime(0, to + .02); g.connect(left);
    for (const [f, a] of [[50, .5], [100.4, 1], [149.7, .35], [200.9, .42], [301, .12], [402, .07]]) tone("sine", f, from, to + .1).connect(gain(a)).connect(g); noise(from, to + .1).connect(filter("bandpass", 420, 1.2)).connect(gain(.12)).connect(g); };
  const knock = (t, loud) => { tone("sine", 74, t, t + .5).connect(hit(t, loud, .05, left)); noise(t, t + .2).connect(filter("bandpass", 900, 2)).connect(hit(t, loud * .8, .014, left)); };
  hum(0, HUM[1]); [.0, .07, .13, .2].forEach((d, i) => knock(HUM[1] - .2 + d, [.10, .14, .12, .3][i])); knock(AGAIN, .26); hum(AGAIN, END, true);

  // The tap: a drop closes over a bubble, whose note jumps up.
  const sink = side(-.25, all, kitchen); DRIPS.forEach((t, i) => { const loud = t > HUM[1] ? .34 : .17, f = 780 * (1 + .13 * ((i * 7) % 5) / 5), o = tone("sine", f, t, t + .4); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.3, t + .075); o.connect(hit(t, loud, .026, sink)); noise(t, t + .06).connect(filter("bandpass", 4200, 1)).connect(hit(t, loud * .35, .006, sink)); });

  // The piano, with a wall in between.
  const wall = filter("lowpass", 620, .4); wall.connect(side(.15, all, hall)); const SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
  for (const n of NOTES) { const f = 293.66 * 2 ** ((n.wrong ? 3 : SCALE[n.step]) / 12); [1, 2, 3, 4.02].forEach((k, i) => tone("sine", f * k * (1 + .0012 * (i % 2)), n.at, n.at + 2.5).connect(hit(n.at, [.26, .13, .07, .03][i], .42 / (1 + i * .5), wall))); tone("triangle", f / 2, n.at, n.at + 2).connect(hit(n.at, n.i % 3 ? 0 : .12, .5, wall)); }

  // The train goes by from right to left; its note falls as it passes.
  { const [a, b] = TRAIN, mid = (a + b) / 2, p = audio.createStereoPanner(); p.pan.setValueAtTime(.9, a); p.pan.linearRampToValueAtTime(-.9, b); p.connect(all); p.connect(hall);
    const g = gain(); g.gain.setValueAtTime(0, a - 1); g.gain.linearRampToValueAtTime(.09, a); g.gain.linearRampToValueAtTime(.62, mid); g.gain.linearRampToValueAtTime(.10, b); g.gain.linearRampToValueAtTime(0, b + 1.4); g.connect(p);
    const low = filter("lowpass", 240); low.frequency.setValueAtTime(200, a); low.frequency.linearRampToValueAtTime(900, mid); low.frequency.linearRampToValueAtTime(160, b + 1); noise(a - 1, b + 1.5).connect(low).connect(gain(.9)).connect(g);
    const whine = tone("sawtooth", 310, a, b + 1); whine.frequency.setValueAtTime(330, a); whine.frequency.setValueAtTime(330, mid - .5); whine.frequency.linearRampToValueAtTime(272, mid + .5); whine.connect(filter("bandpass", 640, 3)).connect(gain(.07)).connect(g);
    for (let t = a + .2; t < b; t += .62) for (const d of [0, .13]) { noise(t + d, t + d + .2).connect(filter("bandpass", 330, 1.4)).connect(hit(t + d, 1.5, .03, g)); } }

  // Mum is in the hall, and we are in the kitchen.
  const said = (from, to, loud, ...ways) => { const g = gain(); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(loud, from); g.gain.setValueAtTime(0, to); voice.connect(g); ways.forEach((w) => g.connect(w)); };
  const door = filter("lowpass", 2600, .5); door.connect(side(.6, all, hall, hall)); said(MUM[0][1] - .15, MUM[3][1] + 1, 0.85, door); said(NIGHT[0][1] - .15, NIGHT[2][1] + 1.2, .95, door);
  said(ME[0][1] - .15, ME[1][1] + .8, 1.5, side(0, all, kitchen));

  // Rain: every letter on the glass is one tick, and behind them all the drops nobody can count.
  const pane = side(-.2, all, kitchen); for (const d of DROPS) if (d.at < END) { const p = side(-.5 + d.x * .7, all, kitchen); noise(d.at, d.at + .1).connect(filter("bandpass", 1500 + 2600 * chance(d.at * 91), 5)).connect(hit(d.at, .16 + .5 * (d.size / 66) * (1 - .55 * raining(d.at)), .007, p)); }
  { const g = gain(); g.gain.setValueAtTime(0, RAIN); for (let t = RAIN; t <= END - .5; t += .25) g.gain.linearRampToValueAtTime(.30 * raining(t), t); g.gain.linearRampToValueAtTime(.24, END); g.connect(all); noise(RAIN, END).connect(filter("bandpass", 1900, .35)).connect(g); noise(RAIN, END).connect(filter("lowpass", 420)).connect(gain(.7)).connect(g); }
});
