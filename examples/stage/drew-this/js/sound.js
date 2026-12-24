// ---- The sound ----
// One tune, made here and always running. A shot opens the door on it, a card shuts it, and
// what is left in the white room is the hand, the click and the hum of a machine.
stage.score((sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12), at = (beat) => beat * BEAT;
  const out = sound.createDynamicsCompressor(), full = sound.createGain(), door = sound.createGain(), hall = sound.createConvolver();
  out.threshold.value = -12; out.ratio.value = 3; full.gain.value = .74; out.connect(full).connect(sound.destination); door.connect(out); hall.connect(door);
  let last = 11; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = sound.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = sound.createBuffer(2, RATE * 1.5, RATE);
  for (const side of [0, 1]) { const d = tail.getChannelData(side); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * Math.exp(-i / RATE / .28) * .05; }
  hall.buffer = tail;
  function voice(source, t, long, loud, { to = door, send = .2, pan = 0, attack = .002, filter } = {}) {
    const gain = sound.createGain(), place = sound.createStereoPanner(), echo = sound.createGain();
    gain.gain.value = 0; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud, t + attack); gain.gain.setTargetAtTime(0, t + attack, long / 4);
    place.pan.value = pan; echo.gain.value = send;
    (filter ? source.connect(filter) : source).connect(gain).connect(place); place.connect(to); if (to === door) place.connect(echo).connect(hall);
    source.start(t); source.stop(t + attack + long * 2);
  }
  const wave = (t, type, from, to = from, long = .1) => { const o = sound.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + long); return o; };
  const air = () => { const n = sound.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const band = (type, f, q = .8) => { const b = sound.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  // The door: open for each shot, and for good from the last one on.
  door.gain.value = 0; door.gain.setValueAtTime(0, 0);
  const swing = (beat, open) => { const t = at(beat); door.gain.setValueAtTime(open ? 0 : 1, Math.max(0, t - .004)); door.gain.linearRampToValueAtTime(open ? 1 : 0, t + .004); };
  SHOTS.forEach(([, from, to], i) => { swing(from, true); if (i < SHOTS.length - 1) swing(to, false); });
  swing(AGAIN, false);

  // The click of a mouse is two: down, and up again under the shot.
  const click = (beat) => { for (const [t, loud, f] of [[at(beat) - .012, .5, 2600], [at(beat) + .07, .22, 3300]]) { voice(air(), t, .009, loud, { to: out, filter: band("bandpass", f, 1.8) }); voice(wave(t, "sine", 420, 190, .01), t, .018, loud * .5, { to: out }); } };
  [...SHOTS.map((s) => s[1]), AGAIN].forEach(click);
  const hum = sound.createGain(); hum.gain.value = 0; hum.gain.setValueAtTime(0, 0); hum.gain.linearRampToValueAtTime(.012, .3); hum.gain.setValueAtTime(.012, at(OVER) - .3); hum.gain.linearRampToValueAtTime(0, at(OVER) - .02); hum.connect(out);
  for (const f of [120, 240.6]) { const o = wave(0, "triangle", f); o.connect(hum); o.start(0); o.stop(at(OVER)); }

  // The tune: four chords of four beats, counted from the first click.
  const CHORDS = [[45, 60, 64, 67, 71], [41, 60, 64, 65, 69], [48, 59, 64, 67, 72], [43, 59, 62, 67, 74]], RUN = [1, 3, 2, 4, 3, 2, 4, 1];
  const kick = (t, loud = .75) => { voice(wave(t, "sine", 190, 46, .07), t, .3, loud, { send: .02 }); voice(air(), t, .008, loud * .25, { filter: band("lowpass", 3000) }); };
  const snap = (t, loud = .28) => { voice(air(), t, .11, loud, { send: .35, filter: band("bandpass", 1900, .7) }); voice(wave(t, "triangle", 230, 160, .05), t, .09, loud * .7, { send: .2 }); };
  const hat = (t, loud) => voice(air(), t, .028, loud, { pan: .25, send: .05, filter: band("highpass", 8200) });
  const pluck = (t, note, loud, pan = 0, long = .34) => { voice(wave(t, "sawtooth", hz(note)), t, long, loud * .5, { pan, send: .4, filter: band("lowpass", 900 + loud * 14000, 2) }); voice(wave(t, "triangle", hz(note)), t, long * 1.4, loud, { pan, send: .4 }); };
  const DROP = CARDS[2][0], ALONE = CARDS[3][0];
  for (let step = 0; step < (END + 6 - 4) * 4; step++) {
    const beat = 4 + step / 4, t = at(beat), chord = CHORDS[Math.floor(step / 16) % 4], drums = beat < DROP || (beat >= END && beat < AGAIN - 2), quick = beat >= 22 && beat < 37;
    if (drums) {
      if (step % 4 === 0) kick(t); if (quick && step % 8 === 6) kick(t, .5);
      if (step % 8 === 4) snap(t); if (step % 2 === 0) hat(t, step % 4 ? .09 : .04); else if (quick) hat(t, .035);
      if ([0, 3, 6, 10, 12, 14].includes(step % 16)) voice(wave(t, "triangle", hz(chord[0] - 12)), t, .3, .34, { send: .02 }), voice(wave(t, "sawtooth", hz(chord[0])), t, .2, .07, { send: .02, filter: band("lowpass", 500) });
    }
    // "No camera. No footage": the drums go. "A web page made the sound": one voice, alone.
    if (beat < ALONE ? step % 2 === 0 || quick : step % 4 === 0 || beat >= END && step % 2 === 0) pluck(t, chord[RUN[Math.floor(step / (quick ? 1 : 2)) % 8]] + 12, beat < ALONE ? .055 : .075, (step % 8) / 7 - .5);
  }
  for (const [beat, long] of [[37, 3], [40, 3], [43, 3], [46, 2.4]]) CHORDS[Math.floor((beat - 4) / 4) % 4].slice(1).forEach((note, i) => voice(wave(at(beat), "triangle", hz(note)), at(beat), long * BEAT * 1.4, .045, { attack: .01, pan: i / 1.5 - 1, send: .5 }));
  // Three hits for the shot in between, and a wide chord for the name.
  for (const beat of [40, 41, 42]) { kick(at(beat), .3); voice(air(), at(beat), .25, .2, { send: .6, filter: band("lowpass", 1400) }); }
  [33, 45, 57, 60, 64, 71].forEach((note, i) => voice(wave(at(END), "triangle", hz(note)), at(END), 3, .042, { attack: .008, pan: i / 2.5 - 1, send: .5 }));
});
