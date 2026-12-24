// ---- The sound ----
// Made here from the same times as the picture, so the two cannot drift apart.
// Each thing that happens has a sound of its own, always the same one.
stage.score((sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12);
  const out = sound.createDynamicsCompressor(), dry = sound.createGain(), room = sound.createConvolver(), wet = sound.createGain();
  out.threshold.value = -10; out.ratio.value = 3; out.attack.value = .004; out.release.value = .12;
  dry.connect(out); room.connect(wet).connect(out); wet.gain.value = .5; { const full = sound.createGain(); full.gain.value = 1.3; out.connect(full).connect(sound.destination); }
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

  const tick = (at, pan = 0) => { voice(wave(at, "sine", hz(88)), at, .05, .21, { send: .12, pan }); voice(air(), at, .008, .05, { send: 0, pan, filter: band("highpass", 5000) }); };
  const tock = (at, note = 67) => voice(wave(at, "triangle", hz(note), hz(note - 5), .04), at, .05, .2, { send: .1 });
  // A wooden bar: one tone, a short one two octaves up, and the knock of the mallet.
  const bar = (at, note, loud = .2, pan = 0, long = .5) => { voice(wave(at, "sine", hz(note)), at, long, loud, { pan }); voice(wave(at, "sine", hz(note) * 3.93), at, long * .18, loud * .3, { pan }); voice(air(), at, .012, loud * .25, { pan, filter: band("bandpass", 1800) }); };
  const thump = (at, loud = .6, low = 44) => { voice(wave(at, "sine", low * 3.4, low, .07), at, .34, loud, { send: .05 }); voice(air(), at, .01, loud * .12, { send: 0, filter: band("lowpass", 3000) }); };
  const hat = (at, loud = .05) => voice(air(), at, .04, loud, { send: .05, pan: .25, filter: band("highpass", 8200) });
  const chord = (at, notes, loud = .06, long = .9) => notes.forEach((note, i) => voice(wave(at, "triangle", hz(note)), at, long, loud, { send: .6, attack: .01, pan: (i / (notes.length - 1) - .5) * .7 }));
  // Something like a mouth: a buzz that glides, through two hollows that move with the vowel.
  function mouth(at, [from, to], long, [a, b], loud = 1.15, pan = 0) {
    for (const k of [0, 1]) { const hollow = band("bandpass", a[k], 6); hollow.frequency.setValueAtTime(a[k], at); hollow.frequency.linearRampToValueAtTime(b[k], at + long * .8); voice(wave(at, "sawtooth", hz(from), hz(to), long * .8), at, long, loud * (k ? .5 : 1), { send: .25, attack: .012, pan, filter: hollow }); }
  }
  const OH = [450, 850], AH = [750, 1200], EE = [300, 2300], UH = [620, 1100], MM = [250, 900], EH = [550, 1850];

  // Dot, line, seven guesses, and the one that wins.
  bar(.02, 62, .3, 0, .9);
  first.forEach(({ letter, at }) => letter !== " " && tick(at));
  const HIGH = [81, 79, 76, 74, 71, 69, 67];
  GUESSES.forEach((word, i) => { bar(beat(SPLIT) + i * .012, HIGH[i], .09, (i - 3) * .12, .3); const from = beat(SPLIT) + .1 + .1 * [5, 3, 1, 0, 2, 4, 6][i]; [...word].forEach((_, k) => tick(from + k * 2 / stage.fps, (i - 3) * .12)); });
  SHARES.slice(1).forEach(([at, share]) => { const top = [...share.keys()].sort((a, b) => share[b] - share[a]).slice(0, 3); top.forEach((i, k) => bar(beat(at) + k * .05, HIGH[i], .07 + .16 * share[i], (i - 3) * .12, .35)); });
  bar(beat(PICK), 74, .22); bar(beat(PICK) + .1, 81, .2, 0, .8); thump(beat(PICK), .3);
  for (let i = 0; i < 12; i++) tock(beat(ERASE) + i / stage.fps, 76 - i);
  // One guess, then all the others: the drum comes in with the colour.
  thump(beat(GROW), .75, 40); chord(beat(GROW), [50, 57, 62, 66], .07, 1.2); CERTAIN.forEach(({ letter, at }) => letter !== " " && tick(at));
  const SCALE = [74, 76, 78, 81, 83, 86, 88, 90, 93];
  for (let i = 0; i < 46; i++) { const p = i / 46; bar(beat(CROWD) + 1.1 * p ** 1.5, SCALE[Math.floor(random() * 9)], .055 * (1 - .5 * p), random() * 1.6 - .8, .22); }
  thump(beat(CROWD), .5); OTHERS.flat().forEach(({ letter, at }) => letter !== " " && tick(at));
  const CHORDS = [[50, 57, 61, 66], [47, 54, 57, 62], [43, 50, 54, 59], [45, 52, 57, 61], [50, 57, 62, 66]];
  ARMS.forEach(([at], i) => { thump(beat(at)); chord(beat(at), CHORDS[i], .07 + .008 * i); for (let k = 0; k < 6; k++) bar(beat(at) + .03 + k * .045, CHORDS[i][k % 4] + 24 + 12 * (k > 3), .06, k * .16 - .4, .2); for (const k of [.5, ...(i > 1 ? [.25, .75] : [])]) hat(beat(at + k), k === .5 ? .06 : .03); });
  // Falling in: a breath that rises and is cut off by the hit.
  { const from = beat(FALL), to = from + .54, breath = air(), rise = band("bandpass", 300, 1.4), gain = sound.createGain(); rise.frequency.setValueAtTime(300, from); rise.frequency.exponentialRampToValueAtTime(5200, to); gain.gain.value = 0; gain.gain.setValueAtTime(.001, from); gain.gain.exponentialRampToValueAtTime(.4, to - .01); gain.gain.linearRampToValueAtTime(0, to); breath.connect(rise).connect(gain).connect(dry); breath.start(from); breath.stop(to);
    for (let i = 0; i < 26; i++) bar(from + .52 * Math.sqrt(i / 26), 62 + Math.round(i * .9), .05 + .002 * i, random() - .5, .08); thump(to, .85, 38); }
  // Each job says itself.
  const SAYS = {
    "hi": (at) => mouth(at, [55, 62], .3, [AH, EE]), "so?": (at) => mouth(at, [55, 65], .34, [OH, OH]), "um…": (at) => { mouth(at, [52, 50], .4, [UH, MM]); bar(at + .1333, 69, .12, .2); bar(at + .2667, 69, .12, .4); },
    "A.I.": (at) => { mouth(at, [57, 57], .16, [EH, EE]); mouth(at + .2, [57, 57], .24, [AH, EE]); }, "3.14159265": (at) => [74, 69, 78, 69, 81, 86, 78, 83, 81].forEach((note, i) => bar(at + (i < 3 ? .1 * i : .1 + .0667 * i), note, .13, i * .1, .18)),
    "9:41": (at) => { bar(at, 86, .16); bar(at + .1333, 86, .16, .3); bar(at + .3333, 93, .2, 0, .8); }, "Zoë": (at) => { mouth(at, [59, 57], .18, [OH, OH]); mouth(at + .16, [62, 57], .26, [EH, EE]); }, "no!": (at) => mouth(at, [60, 48], .3, [OH, OH], 1.4), "ok.": (at) => { mouth(at, [57, 59], .18, [OH, OH], .9); mouth(at + .2, [55, 48], .36, [EH, EE], .9); },
  };
  JOBS.forEach(([at, text], i) => {
    if (SAYS[text]) { SAYS[text](beat(at)); thump(beat(at), .5); if (at < 40) { hat(beat(at + .5), .07); if (i % 2) hat(beat(at + .75), .035); chord(beat(at), CHORDS[[0, 1, 2, 3, 0, 1, 2, 3][i % 8]], .05, .5); } }
    else { thump(beat(at), i % 2 ? .3 : .55); bar(beat(at), [74, 78, 81, 86, 83, 88, 90, 93][i - 8], .16, i % 2 ? .3 : -.3, .2); hat(beat(at + .125), .04); }
  });
  chord(beat(40), CHORDS[0], .07, 1.6);
  bar(beat(REST), 62, .26, 0, .9); closing.forEach(({ letter, at }) => letter !== " " && tick(at)); for (let i = 0; i < 7; i++) tock(beat(CLEAR) + i / stage.fps, 76 - i);
});
