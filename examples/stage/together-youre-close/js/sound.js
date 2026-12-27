// ---------------------------------------------------------------- the sound

// Everybody hums a note, and nobody hits it. When the drawings move together the voices do too, and where they meet a village
// starts to dance. The pens scratch for as long as they draw.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12), out = audio.createDynamicsCompressor(), full = audio.createGain();
  out.threshold.value = -14; out.ratio.value = 3; out.attack.value = .006; out.release.value = .18; full.gain.value = 1.7; const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.knee.value = 3; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .09; out.connect(full).connect(lid).connect(audio.destination);
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += ((random() * 2 - 1) - v) * .45; d[i] = v * Math.exp(-i / RATE / .36) * Math.min(1, i / 300) * .09; } }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(out);
  const filter = (kind, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; return b; };
  function voice(source, t, long, loud, { send = .3, pan = 0, attack = .004, through } = {}) {
    const v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + attack); v.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send;
    (through ? source.connect(through) : source).connect(v).connect(side); side.connect(out); side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1);
  }
  const wave = (kind, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; };
  const air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };

  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };
  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  const scratch = (t, long, loud = .10, pan = .3, high = 2600) => { const n = air(), f = filter("bandpass", high, 1.1), v = audio.createGain(), side = audio.createStereoPanner(); side.pan.value = pan; v.gain.setValueAtTime(0, t); for (let k = 0; k * .055 < long; k++) { const at = t + k * .055; v.gain.linearRampToValueAtTime(loud * (.45 + random() * .75), at + .027); f.frequency.linearRampToValueAtTime(high * (.8 + random() * .45), at + .027); } v.gain.linearRampToValueAtTime(0, t + long + .03); n.connect(f).connect(v).connect(side).connect(out); n.start(t); n.stop(t + long + .06); };
  // One person, humming: a reed behind a hand.
  const hum = (t, n, long, loud = .07, pan = 0) => { const f = hz(n), o = wave("sawtooth", t, f * .97, f, .06), w = audio.createOscillator(), d = audio.createGain(); w.frequency.value = 5.4 + random(); d.gain.value = f * .008; w.connect(d).connect(o.frequency); w.start(t); w.stop(t + long * 2 + .1); voice(o, t, long, loud, { pan, attack: .05, send: .35, through: filter("lowpass", 760, 1.2) }); };
  // The crowd: they come in anywhere, get louder, and slide until they agree.
  const choir = (from, till, notes, loud = .034, many = 26) => { for (let i = 0; i < many; i++) { const goal = notes[i % notes.length], t = from + (till - from) * .8 * (i / many) ** .7, o = audio.createOscillator(), low = filter("lowpass", 900, .8), v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); o.type = "sawtooth"; const f = o.frequency, wrong = goal + (random() - .5) * 11; f.setValueAtTime(hz(wrong), t); for (let k = 1; t + k * .3 < till; k++) f.linearRampToValueAtTime(hz(wrong + (random() - .5) * 1.6), t + k * .3); f.setValueAtTime(hz(wrong), till); f.exponentialRampToValueAtTime(hz(goal + (random() - .5) * .08), till + .48); low.frequency.setValueAtTime(700, t); low.frequency.linearRampToValueAtTime(1700, till + .45); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * .7, t + .25); v.gain.linearRampToValueAtTime(loud, till + .4); v.gain.setTargetAtTime(0, till + .55, .28); side.pan.value = random() * 1.6 - .8; echo.gain.value = .4; o.connect(low).connect(v).connect(side); side.connect(out); side.connect(echo).connect(room); o.start(t); o.stop(till + 2.4); } };
  const turn = (t) => { wind(t - .02, .5, .13, 900, 3600); voice(air(), t + .44, .05, .06, { send: .2, through: filter("lowpass", 900) }); };

  // A circle.
  scratch(.12, 1.2, .16, .35, 2300); hum(.35, 58.4, .8, .085, .3); scratch(1.3, .66, .17, .4, 1500); hum(1.35, 63.7, .5, .075, -.2); scratch(1.95, .56, .15, .3, 2800); hum(2.0, 60.6, .45, .075, .1);
  for (let i = 0; i < 60; i++) { const p = (i / 60) ** .52; scratch(T.pile + (T.avg - T.pile - .5) * p, .14, .030 + .02 * p, random() * 1.2 - .5, 1500 + random() * 2200); }
  choir(T.pile, T.avg, [57, 61, 64, 69, 73, 76]); wind(T.avg, .46, .09, 500, 2200);
  // A bicycle.
  turn(T.bike); scratch(T.bike + .4, 1.05, .15, .35, 2300); hum(T.bike + .55, 57.4, .7, .08, .3); scratch(T.bike + 1.2, .8, .16, .4, 1500); hum(T.bike + 1.3, 65.6, .5, .075, -.2); scratch(T.bike + 1.75, .7, .14, .3, 2800); hum(T.bike + 1.85, 61.5, .5, .075, .1);
  for (let i = 0; i < 54; i++) { const p = (i / 54) ** .52; scratch(T.bpile + (T.bavg - T.bpile - .5) * p, .14, .030 + .02 * p, random() * 1.2 - .5, 1500 + random() * 2200); }
  choir(T.bpile, T.bavg, [52, 57, 61, 64, 69, 73]); wind(T.bavg, .46, .09, 500, 2200);
  for (const d of [0, .13]) for (const k of [0, .035, .07]) bell(T.ride - .38 + d * 2 + k, 2093, .05, .3); for (let i = 0; i < 16; i++) tick(T.ride + .1 + 1.0 * (i / 16) ** .6, .5 - i * .02); wind(T.ride + .1, .9, .08, 400, 1700);
  // A jar.
  turn(T.jar); voice(air(), T.jar + .36, .04, .2, { through: filter("lowpass", 700) }); for (let i = 0; i < 16; i++) tick(T.jar + .37 + random() * .3, .55); wind(T.jar + .7, .6, .03, 1200, 3000);

  GUESSES.forEach((n, i) => tick(i < 14 ? T.rain + .27 + i * .02 : T.rain + (i - 14) / 104 + .42, .3));
  choir(T.rain + .3, T.javg, [52, 57, 61, 64, 69], .022, 14); wind(T.javg, .46, .08, 500, 2200); land(T.count + .03); bell(T.count + .06, 1568, .10, .4);
  // The app.
  turn(T.app); choir(T.gather - .5, T.gather, [57, 61, 64, 69, 73], .020, 12); wind(T.gather, .5, .08, 500, 2200);
  // The name.
  turn(T.name); for (let i = 0; i < 40; i++) scratch(T.name + .06 + .7 * (i / 40) ** .8, .12, .035, i / 20 - 1, 1500 + random() * 2200); choir(T.name, T.name + .66, [57, 61, 64, 69, 73, 76, 81], .036, 30);
  // One more question.
  turn(T.coda); SAID.forEach((_, i) => hum(T.coda + .55 + i * .085, 56 + [3, 8, 1, 11, 5, 14, 9, 2][i] + random(), .16, .07, i / 5 - .7)); wind(T.answer - .35, .36, .08, 500, 2200);
  for (let i = 0; i < 3; i++) tick(T.answer + .42 + i * .2, .6);

  // One finished track (assets/sounds/music.mp3): a tarantella in A, which is where the voices meet. It goes on in the next room while the next
  // thing is drawn.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.7, T.end - .22); full.gain.linearRampToValueAtTime(0, T.end);
});
