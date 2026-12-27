// ---------------------------------------------------------------- the sound

// A small band on real strings, and what one would hear in the pictures.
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
  // Real strings: an upright piano, plucked violas and a plucked double bass, a note every few steps, bent to the ones between.
  const NOTES = { piano: [33, 41, 49, 57, 65, 73, 81, 89], pizz: [55, 62, 69, 76, 83], bass: [28, 36, 40, 45] }, played = {};
  await Promise.all(Object.entries(NOTES).flatMap(([who, all]) => all.map(async (n) => { played[who + n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${who}-${n}.mp3`)).arrayBuffer()); })));
  const play = (who, t, n, long, loud, { pan = 0, send = .3, dark = 20000 } = {}) => { const from = NOTES[who].reduce((x, y) => (Math.abs(y - n) < Math.abs(x - n) ? y : x)), s = audio.createBufferSource(); s.buffer = played[who + from]; s.playbackRate.value = 2 ** ((n - from) / 12); voice(s, t, long, loud, { pan, send, attack: .001, through: filter("lowpass", dark, .5) }); };
  const key = (t, n, loud = .1, long = 1.5, pan = (n - 66) / 40) => play("piano", t, n, long * 2.6, loud * 2.6, { pan: pan * .6, send: .45, dark: 2600 });
  const bass = (t, n, long, loud = .15) => { play("bass", t, n, long * 2, loud * 2.2, { send: .12, dark: 1800 }); voice(wave("sine", t, hz(n)), t, long, loud * .45, { attack: .012, send: .05 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from * .6, .5), g = filter("lowpass", 1500, .4), v = audio.createGain(), top = loud * .5; f.frequency.setValueAtTime(from * .6, t); f.frequency.exponentialRampToValueAtTime(till * .6, t + long); v.gain.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => top * Math.sin(Math.PI * (i / 47) ** .8) ** 2), t, long); n.connect(f).connect(g).connect(v).connect(out); v.connect(room); n.start(t); n.stop(t + long + .05); };
  // A cut one can touch: a small thing struck, each time another one.
  const touch = (t, f, loud = .3, pan = 0, long = .07) => { voice(air(), t, .02, loud, { pan, send: .16, through: filter("bandpass", f, 2.2) }); voice(wave("sine", t, f * .32, f * .2, .05), t, long, loud * .55, { pan, send: .2, attack: .002 }); };
  const pluck = (t, n, loud = .16, pan = 0, long = .34) => play("pizz", t, n, .5 + long, loud * 2.4, { pan, send: .4, dark: 5200 });
  const kick = (t, loud = .5) => { voice(wave("sine", t, 150, 42, .1), t, .3, loud, { send: .06, attack: .002 }); voice(air(), t, .012, loud * .3, { through: filter("lowpass", 1800) }); };
  const hat = (t, loud = .05, long = .04) => voice(air(), t, long, loud * .5, { pan: .25, send: .1, through: filter("highpass", 7000) });

  const pad = (t, notes, long, loud = .03) => { for (const n of notes) for (const d of [-.06, .06]) voice(wave("triangle", t, hz(n + d)), t, long, loud, { attack: Math.min(.5, long * .2), send: .5, pan: d * 9, through: filter("lowpass", 700) }); };
  const press = (t, pan = 0) => { voice(air(), t, .010, .26, { pan, send: .06, through: filter("bandpass", 2400, 1.6) }); voice(air(), t + .07, .008, .13, { pan, send: .06, through: filter("bandpass", 3300, 1.6) }); };

  // The band, on the beat of the cuts (180 a minute). It plays from the first cuts through the screen, stops for a breath at the
  // click and opens up in the major with the answer. A finished track of your own goes on the same times.
  const PARTS = { start: 4 * BEAT, stop: T.send, open: T.open, home: T.back };
  const LOW = [33, 33, 29, 31], GLAD = [36, 36, 41, 43], CHORDS = [[57, 60, 64, 69], [57, 60, 64, 72], [53, 57, 60, 69], [55, 59, 62, 71]], BRIGHT = [[60, 64, 67, 72], [60, 64, 67, 76], [60, 65, 69, 77], [59, 62, 67, 74]], ORDER = [0, 2, 1, 3, 2, 1, 3, 2];
  const tune = (from, till, chords, low) => { for (let i = 0, t = from; t < till - .01; t = from + ++i * BEAT / 2) {
    const bar = Math.floor(i / 8) % 4, step = i % 8, n = chords[bar][ORDER[step]]; key(t, n, low ? .055 : .045, .8); if (step === 3 || step === 6) pluck(t, n + 12, .06, step === 3 ? -.5 : .5, .3);
    if (!low) continue; if (step % 2 === 0) bass(t, low[bar], .4, .15); if (step === 0 || step === 3 || step === 5) kick(t, .42); if (step === 4) voice(air(), t, .1, .18, { send: .3, through: filter("bandpass", 1900, .6) }); hat(t, step % 2 ? .05 : .03);
  } };
  tune(PARTS.start, PARTS.stop, CHORDS, LOW); wind(PARTS.open - .5, .5, .06, 300, 2600); tune(PARTS.open, PARTS.home, BRIGHT, GLAD); pad(PARTS.open, [48, 55, 60, 64], 4, .026);
  bass(PARTS.home, 36, 3, .16); pad(PARTS.home, [48, 55, 60, 64, 67], 3, .03); [60, 64, 67, 72, 76, 79].forEach((n, i) => key(PARTS.home + i * BEAT / 2, n, .07, 2.4));

  // The town at night, a tube lamp that catches, and then every cut a small thing struck, each time another one.
  wind(0, 1.4, .05, 180, 320); for (const [k, l] of [[0, .3], [.07, .12], [.14, .4]]) voice(air(), T.on + k, .014, l, { send: .4, through: filter("bandpass", 2600, 2) }); voice(wave("sine", T.on + .14, 100), T.on + .14, .7, .05, { attack: .02 });
  CUTS.slice(1, 15).forEach(([t], i) => touch(t, [2600, 1500, 620, 900, 3000, 1300, 2200, 480, 3600, 700, 1500, 900, 2600, 1300][i], .2, i % 2 ? .3 : -.3));
  // Wooden drawers, one after the other, and paper.
  const drawer = (t, pan = 0) => { voice(air(), t, .16, .13, { pan, send: .2, attack: .05, through: filter("bandpass", 620, .8) }); voice(wave("sine", t + .13, 170, 80, .06), t + .13, .12, .3, { pan, send: .25 }); };
  for (let i = 0; i < 4; i++) drawer(T.labels - .1 + i * .11, -.6 + i * .4); touch(18 * BEAT, 900, .2); wind(18.4 * BEAT, .4, .05, 1800, 2600);
  SHOTS.slice(1).forEach((s, i) => touch(s.at, [1500, 620, 2600, 900][i], .14));
  // The question, letter by letter, and one press.
  for (let i = 0; i < QUESTION.length; i++) if (QUESTION[i] !== " ") voice(air(), T.ask + (T.asked - T.ask) * i / QUESTION.length, .012, .1 + .05 * random(), { pan: -.2 + .4 * random(), send: .06, through: filter("bandpass", 1700 + random() * 1000, 1.8) });
  press(T.send); wind(T.fade, .5, .07, 2600, 300);
  drawer(32 * BEAT - .1); wind(33.5 * BEAT, .5, .05, 1800, 2600); CUTS.filter((c) => c[2]?.alone && !c[2].near).forEach(([t], i) => press(t + .05, i % 2 ? .3 : -.3));
  wind(T.back, 2.7, .05, 180, 300); press(T.off - .02);
  full.gain.setValueAtTime(1.7, T.end - .4); full.gain.linearRampToValueAtTime(0, T.end);
});
