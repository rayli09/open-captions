// ---- The sound: four chords, slow, one beat to four held pictures ----
stage.score((sound, voice) => {
  const TICK = BEAT / stage.fps, RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12);
  const out = sound.createDynamicsCompressor(), band = sound.createGain(), room = sound.createConvolver(), full = sound.createGain();
  out.threshold.value = -14; out.ratio.value = 3; full.gain.value = .9; band.connect(out).connect(full).connect(sound.destination); room.connect(band); voice.connect(sound.destination);
  let last = 7; const chance = () => (last = last * 16807 % 2147483647) / 2147483647;
  const fill = (long, by) => { const b = sound.createBuffer(2, RATE * long, RATE); for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (chance() * 2 - 1) * by(i / RATE); } return b; };
  const hiss = fill(2, () => 1), dust = fill(5, () => chance() > .99985 ? 1 : 0); room.buffer = fill(2.6, (t) => Math.exp(-t / .5) * .035);
  const play = (source, at, long, loud, { attack = .003, wet = .3, pan = 0, low = 0, high = 0 } = {}) => {
    let end = source; for (const [type, f] of [["lowpass", low], ["highpass", high]]) if (f) { const filter = sound.createBiquadFilter(); filter.type = type; filter.frequency.value = f; end = end.connect(filter); }
    const gain = sound.createGain(), side = sound.createStereoPanner(), echo = sound.createGain(); side.pan.value = pan; echo.gain.value = wet;
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + attack); gain.gain.setTargetAtTime(0, at + attack, long / 4);
    end.connect(gain).connect(side); side.connect(band); side.connect(echo).connect(room); source.start(at); source.stop(at + long * 2);
  };
  const wave = (f, type = "sine") => { const w = sound.createOscillator(); w.type = type; w.frequency.value = f; return w; };
  const noise = (buffer = hiss) => { const n = sound.createBufferSource(); n.buffer = buffer; n.loop = true; return n; };
  const drum = (at, loud, from = 105, to = 42) => { const w = wave(from); w.frequency.setValueAtTime(from, at); w.frequency.exponentialRampToValueAtTime(to, at + .09); play(w, at, .3, loud, { wet: .1 }); };
  // An electric piano: a tine that rings on its string, both sinking.
  const key = (note, at, long, loud, pan) => { const w = wave(hz(note)), tine = wave(hz(note) * 2.003), depth = sound.createGain(); depth.gain.setValueAtTime(hz(note) * 1.6, at); depth.gain.setTargetAtTime(hz(note) * .12, at, .16); tine.connect(depth).connect(w.frequency); tine.start(at); tine.stop(at + long * 2); play(w, at, long, loud, { wet: .7, pan }); };
  const DAWN = SHOTS.find((s) => s.dawn).from, CHORDS = [[38, 53, 57, 60, 64], [34, 53, 57, 58, 62], [31, 53, 58, 62, 65], [41, 57, 60, 64, 67]];
  play(noise(dust), 0, 60, .10, { high: 900, wet: .1 }); play(noise(), 0, 60, .010, { attack: 1, low: 1400, wet: 0 });
  CHORDS.forEach(([low, ...notes], i) => {
    const at = i * 32 * TICK;
    for (const [k, note] of notes.entries()) { key(note, at + .02 + k * .021, 3.6, .075, k * .3 - .45); if (at < DAWN - .1) key(note, at + 19 * TICK + k * .012, 1.6, .04, .45 - k * .3); }
    for (const [step, up] of i < 3 ? [[0, 0], [10, 0], [16, 0], [27, 7]] : [[0, 0]]) play(wave(hz(low + up), "triangle"), at + step * TICK, 1.1, .26, { low: 320, wet: .05, attack: .012 });
  });
  for (let n = 0; n * TICK < DAWN - .1; n++) {
    const at = n * TICK, s = n % 16; if (n < 12) continue;
    if (s === 0 || s === 10) drum(at, .5); if (s === 8) { play(noise(), at, .16, .10, { high: 1500, low: 5200, wet: .8 }); drum(at, .16, 230, 170); }
    if (s % 2 === 0) play(noise(), at + (s % 4 ? .018 : 0), s % 4 ? .07 : .035, s % 4 ? .028 : .018, { high: 7000, wet: .2, pan: .25 });
  }
  // A coloured card lands with weight.
  for (const s of SHOTS) if (s.card) { drum(s.from, .75, 82, 31); play(noise(), s.from, .5, .06, { low: 900, wet: 1 }); }
});
