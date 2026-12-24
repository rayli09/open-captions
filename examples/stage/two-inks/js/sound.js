// ---- The sound ----
// Made here from the same beats as the picture.
stage.score((sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12);
  const out = sound.createDynamicsCompressor(), dry = sound.createGain(), room = sound.createConvolver(), wet = sound.createGain();
  out.threshold.value = -10; out.ratio.value = 3; out.attack.value = .004; out.release.value = .12;
  dry.connect(out); room.connect(wet).connect(out); wet.gain.value = .5; { const full = sound.createGain(); full.gain.value = .81; out.connect(full).connect(sound.destination); }
  let last = 1; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = sound.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = sound.createBuffer(2, RATE * 1.4, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * Math.exp(-i / RATE / .24) * Math.min(1, i / 400) * .06; }
  room.buffer = tail;

  // A source that swells in, dies away, and stands somewhere between the ears.
  function voice(source, at, long, loud, { send = .3, pan = 0, attack = .002, filter } = {}) {
    const gain = sound.createGain(), place = sound.createStereoPanner(), echo = sound.createGain();
    gain.gain.value = 0; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + attack); gain.gain.setTargetAtTime(0, at + attack, long / 4);
    place.pan.value = pan; echo.gain.value = send;
    (filter ? source.connect(filter) : source).connect(gain).connect(place); place.connect(dry); place.connect(echo).connect(room);
    source.start(at); source.stop(at + long * 2 + .05);
  }
  const wave = (at, type, from, to = from, long = .1) => { const o = sound.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + long); return o; };
  const air = () => { const n = sound.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const band = (type, f, q = .7) => { const b = sound.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  const at = frame;
  // The press: a plate comes down on the paper.
  const press = (t, loud = .6, low = 46) => { voice(wave(t, "sine", low * 3.6, low, .06), t, .3, loud, { send: .06 }); voice(air(), t, .012, loud * .3, { send: .1, filter: band("bandpass", 1500) }); voice(wave(t, "triangle", 1900, 900, .02), t, .03, loud * .1, { send: .2 }); };
  // The air it pushes away first, which stops when it lands.
  const push = (t, long = .45, loud = .1, pan = 0, top = 2600) => { const n = air(), f = band("bandpass", 250, 1), g = sound.createGain(), side = sound.createStereoPanner(), from = Math.max(0, t - long); f.frequency.setValueAtTime(250, from); f.frequency.exponentialRampToValueAtTime(top, t); g.gain.value = 0; g.gain.setValueAtTime(.0005, from); g.gain.exponentialRampToValueAtTime(loud, t - .012); g.gain.linearRampToValueAtTime(0, t); side.pan.value = pan; n.connect(f).connect(g).connect(side).connect(dry); n.start(from); n.stop(t + .02); };
  const pluck = (t, note, loud = .12, pan = 0, long = .5) => { voice(wave(t, "triangle", hz(note)), t, long, loud, { pan, send: .25 }); voice(wave(t, "sine", hz(note + 12)), t, long * .4, loud * .4, { pan, send: .25 }); };
  const chord = (t, notes, loud = .08, long = 1) => notes.forEach((note, i) => pluck(t, note, loud, (i / Math.max(1, notes.length - 1) - .5) * .8, long));
  const flap = (t, loud = .06, pan = 0, f = 3200) => voice(air(), t, .016, loud, { send: .08, pan, filter: band("bandpass", f, 1.6) });
  const hat = (t, loud = .03) => voice(air(), t, .03, loud, { send: .03, pan: .2, filter: band("highpass", 8500) });
  // Red has one pair of notes, blue another, and dark is both at once: as with the inks.
  const R = [57, 64], B = [50, 62], BOTH = [38, 50, 57, 62, 66];
  const land = (beat, notes, { hit = .55, loud = .1, long = .9, wind = .1, pan = 0 } = {}) => { if (wind) push(at(beat), .45, wind, pan); press(at(beat), hit); chord(at(beat), notes, loud, long); };

  // The clock: a tick on every half beat, and the drum on the beat, but not while it waits.
  for (let n = 0; n < 41; n += .5) { hat(at(n), n % 1 ? .045 : .02); if (n % 1 === 0 && n > 3 && !(n >= UNTIL && n < OPEN) && n < CLEAR - 1) press(at(n), .2); }
  chord(.02, R, .07, 1.2);
  land(HILL, B, { pan: -.4 }); land(HILL2, [50, 65], { pan: .3 }); land(PICTURE, BOTH, { hit: .75 });
  // The cut: sixteen columns, each as high as what stands in it.
  for (let col = 0; col < 16; col++) { let p = 0; while (p < 1 && curve(p) * 17 < col + 1) p += .005; const t = at(CUT - 1) + p * BEAT; let sum = 0; for (let row = 0; row < 8; row++) sum += ink(col, row, 0); pluck(t, [62, 64, 66, 69, 71, 74, 76, 78, 81][Math.min(8, Math.round(sum * 1.6))], .07, col / 8 - 1, .2); flap(t, .08, col / 8 - 1); }
  land(CUT, B, { wind: 0, hit: .4 }); land(ISA, [69], { hit: .25, wind: .05 });
  GRID.forEach((beat, i) => land(beat, [[57, 64], [57, 66], [57, 69], [57, 74]][i], { pan: i * .4 - .6, wind: .08 }));
  SETS.forEach((beat, i) => pluck(at(beat), [81, 78, 76, 74][i], .1, .5, .7));
  for (let row = 0; row < 8; row++) for (let k = 0; k < 4; k++) flap(at(COUNT - 1) + (row * .09 + .15) * BEAT + k * .009, .07, k * .4 - .6, 2400 + 260 * row);
  land(NUMBERS - .5, [64], { hit: .25, wind: .05 }); land(NUMBERS, [45, 57, 64, 69], { hit: .7 });
  push(at(SHUT), .6, .22, 0, 1400); press(at(SHUT), .95, 38); chord(at(SHUT), [38, 45], .13, 2);
  push(at(UNTIL), .5, .09, -.7); push(at(UNTIL), .5, .09, .7); press(at(UNTIL), .4); chord(at(UNTIL), [57, 64, 70], .07, 1.8);
  { const t = at(OPEN); voice(wave(t - .6, "triangle", hz(45), hz(57), .58), t - .6, 1.1, .1, { attack: .4 }); }
  land(OPEN, B, { hit: .5, long: 1.4 }); pluck(at(LOOK), 78, .14, -.5); land(LOOKS, [57, 62, 69], { hit: .5 });
  push(at(GLANCE), .4, .1, 0, 3600); pluck(at(GLANCE), 81, .14, .6); flap(at(BLINK) - .02, .3, 0, 1800); flap(at(BLINK) + .16, .22, 0, 2600);
  push(at(CLOSE), .6, .26, 0, 3000); press(at(CLOSE), .95, 36); chord(at(CLOSE), [38, 45, 53], .1, 1.6); land(BACK, [38, 50, 57, 65, 69], { hit: .95, loud: .1, long: 1.8 });
  push(at(SUN), .6, .1, .5, 1800); press(at(SUN), .45); chord(at(SUN), R, .09, 1.2);
  WHOLE.forEach((beat, i) => land(beat, [[50, 62, 66], [47, 62, 66], [43, 59, 62], BOTH][i], { hit: .5 + .1 * i, long: i === 3 ? 2.4 : .8 }));
  push(at(CLEAR), .5, .12, -.6); push(at(CLEAR), .5, .12, .6);
});
