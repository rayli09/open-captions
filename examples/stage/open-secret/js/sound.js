// ---- The sound ----
// A small band that plays from the same beats as the picture.
stage.score((sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12);
  const out = sound.createDynamicsCompressor(), dry = sound.createGain(), room = sound.createConvolver(), wet = sound.createGain();
  out.threshold.value = -10; out.ratio.value = 3; out.attack.value = .004; out.release.value = .12;
  dry.connect(out); room.connect(wet).connect(out); wet.gain.value = .5; { const full = sound.createGain(); full.gain.value = .94; out.connect(full).connect(sound.destination); }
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

  const at = (beat) => beat * BEAT, swing = 2 / 3;
  // The band: a plucked bass, brushes, fingers, vibes and muted horns.
  const low = (t, note, loud = .34) => { voice(wave(t, "triangle", hz(note) * 1.02, hz(note), .03), t, .42, loud, { send: .06, attack: .006, filter: band("lowpass", 900) }); voice(air(), t, .012, .05, { send: 0, filter: band("bandpass", 900) }); };
  const brush = (t, loud = .05) => voice(air(), t, .07, loud, { send: .1, attack: .012, pan: .3, filter: band("highpass", 5200) });
  const snap = (t, loud = .32) => { voice(air(), t, .022, loud, { send: .7, pan: -.25, filter: band("bandpass", 2100, 2.5) }); voice(wave(t, "sine", 1500, 1100, .01), t, .02, loud * .3, { send: .5, pan: -.25 }); };
  const vibe = (t, note, loud = .12, pan = 0, long = 1) => { voice(wave(t, "sine", hz(note)), t, long, loud, { send: .5, pan }); voice(wave(t, "sine", hz(note) * 4), t, long * .25, loud * .25, { send: .4, pan }); };
  const horns = (t, notes, long = .3, loud = .1) => notes.forEach((note, i) => voice(wave(t, "sawtooth", hz(note) * .985, hz(note), .04), t, long, loud, { send: .35, attack: .015, pan: i * .3 - .4, filter: band("lowpass", 1700, 2) }));
  // The paper: a piece put down, a snip, and a whisper.
  const thud = (t, loud = .5) => { voice(wave(t, "sine", 170, 58, .05), t, .16, loud, { send: .08 }); voice(air(), t, .03, loud * .5, { send: .15, filter: band("lowpass", 1300) }); };
  const rustle = (t, long, loud = .07, pan = 0) => voice(air(), t, long, loud, { send: .1, attack: long * .6, pan, filter: band("bandpass", 3400, .6) });
  const snip = (t, loud = .16, pan = 0) => { voice(air(), t, .012, loud, { send: .15, pan, filter: band("highpass", 4200) }); voice(air(), t + .035, .02, loud * 1.3, { send: .2, pan, filter: band("bandpass", 3000, 1.5) }); };
  const psst = (t, loud = .2, pan = 0, f = 6000) => { voice(air(), t, .012, loud * .8, { send: .1, pan, filter: band("bandpass", 900) }); voice(air(), t + .02, .17, loud, { send: .25, attack: .03, pan, filter: band("bandpass", f, 1.2) }); voice(air(), t + .24, .014, loud, { send: .25, pan, filter: band("highpass", 3500) }); };
  const pop = (t, note = 64, pan = 0) => voice(wave(t, "sine", hz(note - 14), hz(note), .06), t, .1, .3, { send: .2, pan });
  const clank = (t, loud = .14) => [1, 2.76, 4.1, 5.43, 7.2].forEach((k, i) => voice(wave(t, "sine", 620 * k), t, .5 / (i + 1), loud / (1 + i * .5), { send: .4, pan: .1 }));

  // The bass walks as long as he does, or somebody is after him.
  const WALK = [38, 41, 43, 44, 45, 48, 45, 41, 43, 46, 45, 43, 40, 45, 37, 40];
  const time = (from, to, full = true) => { for (let n = from; n < to; n++) { low(at(n), WALK[n % 16]); brush(at(n)); if (n % 2) { snap(at(n)); if (full) brush(at(n + swing), .035); } } };
  rustle(at(.2), .3); thud(at(1), .6); thud(at(2), .35); pop(at(2), 55);
  for (let i = 0; i < 6; i++) snip(at(3 + i * .5), .2, i * .15 - .4);
  low(at(1), 38); low(at(2), 45); time(3, 7, false);
  // Up close there is only the bass, one note a beat, and the eye.
  for (const n of [7, 8, 9, 10, 11]) low(at(n), [38, 38, 39, 38, 37][n - 7], .28);
  rustle(at(7.4), .24, .08, .4); vibe(at(8), 74, .13, .3); vibe(at(9), 73, .12, -.4); vibe(at(10), 76, .12, .4); vibe(at(11), 77, .14); snip(at(11.8), .3);
  time(13, 20); thud(at(14), .25); thud(at(15), .25); pop(at(15.4), 67); thud(at(16), .6); vibe(at(16.5), 74, .08, -.4); vibe(at(17), 77, .08, .4);
  for (let n = 18; n < 20; n += .4) voice(air(), at(n), .02, .12, { pan: (n - 18) * .4, filter: band("bandpass", 1200, 2) });
  time(20, 28); STREET.forEach((_, i) => { const pan = i * .4 - .6; thud(at(REACH[i]), .2); psst(at(REACH[i] + .1), .34, pan); pop(at(REACH[i] + .75), 64 + 2 * i, pan); thud(at(REACH[i] + 1.2), .25); });
  // Then everybody tells everybody.
  MANY.forEach(([beat, many], i) => { thud(at(beat), .4 + .1 * i); low(at(beat), 38 + i, .4); horns(at(beat), [50 + i, 56 + i, 62 + i], .16, .05 + .012 * i); for (let k = 0; k < 2 + 3 * i; k++) psst(at(beat) + random() * .16, .13 + .02 * i, random() * 1.8 - .9, 4800 + random() * 3000); });
  thud(at(ALL), 1); snap(at(ALL), .4);
  [[32, 74, -.3], [33, 77, .4], [33.05, 80, .2], [34, 69, -.7], [34.06, 81, -.6], [34.12, 83, .7], [34.18, 86, 0]].forEach(([beat, note, pan]) => vibe(at(beat), note, .13, pan, .9));
  for (let i = 0; i < 9; i++) vibe(at(34.5) + i * .022, 74 + [0, 3, 6, 9, 12, 7, 10, 1, 4][i], .05, i * .2 - .8, .5);
  [62, 65, 68, 71].forEach((note, i) => voice(wave(at(35), "sine", hz(note), hz(note + 3), .2), at(35), .5, .08, { send: .5, pan: .2 * i })); snip(at(36), .35);
  // The key, the lock, the door, and nothing.
  rustle(at(37.3), .5, .1, .6); clank(at(38.5)); low(at(38.5), 33, .4); thud(at(39.5), .4); clank(at(39.5), .06);
  for (const [k, n] of [40.4, 40.55, 40.7, 40.85].entries()) voice(air(), at(n), .015, .25 + .06 * k, { send: .25, filter: band("bandpass", 1500 + 500 * k, 3) }); thud(at(40.85), .5);
  for (let i = 0; i < 9; i++) voice(wave(at(41.5) + i * .032, "sawtooth", 180 + 34 * i, 210 + 34 * i, .03), at(41.5) + i * .032, .035, .09, { send: .3, filter: band("bandpass", 1100, 3) });
  thud(at(42.1), .5); [50, 57, 62, 66, 69].forEach((note, i) => vibe(at(42.1) + i * .03, note, .09, i * .3 - .6, 2.2));
  // Four stabs for four letters.
  low(at(44), 38); thud(at(44), .4); brush(at(44));
  [[57, 62, 65], [58, 62, 67], [59, 65, 68], [57, 62, 66, 73]].forEach((notes, i) => { horns(at(45 + i * .5), notes, i === 3 ? .5 : .18, .13); thud(at(45 + i * .5), .45); snip(at(45 + i * .5), .2); });
  time(47, 50, false); for (let n = 47.5; n < 49; n += .4) voice(air(), at(n), .02, .1, { pan: .7 - (n - 47.5) * .3, filter: band("bandpass", 1200, 2) });
  thud(at(49), .3); psst(at(50), .3, .5); low(at(51), 45); low(at(51.5), 37); low(at(52), 38, .5); snap(at(52), .3); brush(at(52), .09); vibe(at(52), 78, .06, .3, 1.6);
});
