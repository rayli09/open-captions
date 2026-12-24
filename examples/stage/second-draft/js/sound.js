// ---- The sound ----
// Made from the same times, so all three sheets sound alike: a slug for a word that is set,
// graphite for the bar, keys for writing, a thud where a page or a line lands. The pulse
// runs all the way, except in the room that was left.
stage.score((sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12), at = frame;
  const out = sound.createDynamicsCompressor(), full = sound.createGain(), room = sound.createConvolver();
  out.threshold.value = -14; out.ratio.value = 3; full.gain.value = .9; out.connect(full).connect(sound.destination); room.connect(out);
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = sound.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = sound.createBuffer(2, RATE * 1.6, RATE);
  for (const side of [0, 1]) { const d = tail.getChannelData(side); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * Math.exp(-i / RATE / .3) * .05; }
  room.buffer = tail;
  function voice(source, t, long, loud, { send = .25, pan = 0, attack = .002, filter } = {}) {
    const gain = sound.createGain(), place = sound.createStereoPanner(), echo = sound.createGain();
    gain.gain.value = 0; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud, t + attack); gain.gain.setTargetAtTime(0, t + attack, long / 4);
    place.pan.value = pan; echo.gain.value = send;
    (filter ? source.connect(filter) : source).connect(gain).connect(place); place.connect(out); place.connect(echo).connect(room);
    source.start(t); source.stop(t + attack + long * 2);
  }
  const wave = (t, type, from, to = from, long = .1) => { const o = sound.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + long); return o; };
  const air = () => { const n = sound.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const band = (type, f, q = .8) => { const b = sound.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  const slug = (t, note, loud = .16, pan = 0) => { voice(air(), t, .02, loud * 1.4, { pan, send: .1, filter: band("bandpass", 2100, 1.4) }); voice(wave(t, "triangle", hz(note)), t, .45, loud, { pan }); voice(wave(t, "sine", hz(note - 12)), t, .3, loud * .7, { pan, send: .1 }); };
  const thud = (t, loud = .6) => { voice(wave(t, "sine", 170, 48, .07), t, .34, loud, { send: .05 }); voice(air(), t, .014, loud * .3, { send: .1, filter: band("lowpass", 1800) }); };
  const key = (t, pan) => { voice(air(), t, .012, .2, { pan, send: .08, filter: band("bandpass", 3400, 2) }); voice(wave(t, "sine", 240, 120, .03), t, .05, .14, { pan, send: 0 }); };
  // Graphite on paper: rough air that follows the bar and stops where it stops.
  const rub = (t, long, loud = .16, low = 1700, high = 3600) => { const n = air(), f = band("bandpass", low, 1.1), g = sound.createGain(), side = sound.createStereoPanner(), grit = wave(t - long, "sawtooth", 38), deep = sound.createGain(); f.frequency.setValueAtTime(low, t - long); f.frequency.linearRampToValueAtTime(high, t); deep.gain.value = loud * .35; g.gain.value = 0; g.gain.setValueAtTime(0, t - long); g.gain.linearRampToValueAtTime(loud, t - long * .4); g.gain.setValueAtTime(loud, t - .02); g.gain.linearRampToValueAtTime(0, t + .01); side.pan.setValueAtTime(-.5, t - long); side.pan.linearRampToValueAtTime(.5, t); grit.connect(deep).connect(g.gain); n.connect(f).connect(g).connect(side).connect(out); n.start(t - long); n.stop(t + .01); grit.start(t - long); grit.stop(t + .01); };
  const chord = (t, notes, loud = .07, long = 1.6) => notes.forEach((note, i) => { const pan = (i / Math.max(1, notes.length - 1) - .5) * .9; voice(wave(t, "triangle", hz(note)), t, long, loud, { pan, attack: .006, send: .4 }); voice(wave(t, "sine", hz(note) * 1.003), t, long, loud * .7, { pan: -pan, attack: .006, send: .4 }); });

  // Each page has its own chord; a proof that is right gets the note that was missing.
  const CHORDS = [[45, 57, 64], [41, 53, 60], [43, 55, 62], [45, 57, 64], [38, 50, 57], [45, 57, 64]], RIGHT = [[69, 73], [69, 76], [71, 74], [], [66, 74], [73, 76, 81]], TUNE = [69, 71, 73, 76, 78, 81, 83];
  PAGES.forEach((page, k) => {
    const first = page.settings[0][1], down = page.settings.at(-1)[0];
    thud(at(page.set[0]), k ? .85 : .6); chord(at(page.set[0]), CHORDS[k]);
    words(SCRIPT[first].big).forEach((_, i) => slug(at(page.set[0] + i * page.set[1]), TUNE[(k * 2 + i * 2) % 7] - 12, .15, i % 2 ? .25 : -.25));
    if (page.again) { thud(at(9), .5); chord(at(9), [42, 57, 61]); words(SCRIPT.making.big).forEach((_, i) => slug(at(page.again[0] + i * page.again[1]), TUNE[i % 7] - 12, .13, i / 4 - .8)); }
    for (const [when, list] of page.strike ?? []) { rub(at(when), .3 + .02 * list.length, .2); thud(at(when), .3); }
    for (const [when, word] of page.write ?? []) { thud(at(when), .5); for (let i = 0; i < word.length; i++) key(at(when) + i * .09 * BEAT, i / word.length - .5); chord(at(when + word.length * .09), when === 15 ? [57, 66, 69, 73] : RIGHT[k], .06, 2); }
    if (k === 1) { thud(at(28.5), .9); chord(at(28.5), RIGHT[1], .08, 2.4); }
    if (page.swap) { rub(at(35.5), .5, .12, 900, 2600); for (const [a, b] of [[62, 74], [74, 62]]) voice(wave(at(36.2), "triangle", hz(a), hz(b), .4), at(36.2), .5, .1, { attack: .1, pan: a > b ? .5 : -.5 }); thud(at(down), .6); chord(at(down), RIGHT[2], .08, 2); }
    if (page.open) { slug(at(44), 88, .06); rub(at(45), .4, .08, 300, 900); thud(at(45), .8); chord(at(46), [57, 64, 73], .045, 3.4); }
    if (page.stet) { for (let i = 0; i < 9; i++) key(at(63 + i * .1), i / 8 - .5); rub(at(64), .22, .12, 3200, 1500); thud(at(64), .6); chord(at(64), [33, 45, 57, 64, ...RIGHT[5]], .07, 4.5); }
    if (k && k !== 4) { rub(at(page.from - .5), .33, .22, 800, 2400); rub(at(page.from), .24, .2, 300, 1400); }
    if (k === 4) rub(at(50), .4, .2, 200, 1400);
  });
  for (let n = 1; n < 64; n += .5) if (n < 45 || n >= 50) { voice(air(), at(n), .03, n % 1 ? .035 : .018, { send: .03, pan: .15, filter: band("highpass", 8000) }); if (n % 1 === 0) voice(wave(at(n), "sine", 110, 52, .05), at(n), .16, .16, { send: 0 }); }
});
