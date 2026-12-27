// ---------------------------------------------------------------- the sound

// One track (assets/sounds/music.mp3, cut to the film at 180 beats a minute), and what one would hear in the pictures.
// It starts with the first cut, thins out over the screen, stops at the click and opens up with the answer.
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
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from * .6, .5), g = filter("lowpass", 1500, .4), v = audio.createGain(), top = loud * .5; f.frequency.setValueAtTime(from * .6, t); f.frequency.exponentialRampToValueAtTime(till * .6, t + long); v.gain.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => top * Math.sin(Math.PI * (i / 47) ** .8) ** 2), t, long); n.connect(f).connect(g).connect(v).connect(out); v.connect(room); n.start(t); n.stop(t + long + .05); };
  // A cut one can touch: a small thing struck, each time another one.
  const touch = (t, f, loud = .3, pan = 0, long = .07) => { voice(air(), t, .02, loud, { pan, send: .16, through: filter("bandpass", f, 2.2) }); voice(wave("sine", t, f * .32, f * .2, .05), t, long, loud * .55, { pan, send: .2, attack: .002 }); };
  const press = (t, pan = 0) => { voice(air(), t, .010, .26, { pan, send: .06, through: filter("bandpass", 2400, 1.6) }); voice(air(), t + .07, .008, .13, { pan, send: .06, through: filter("bandpass", 3300, 1.6) }); };
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);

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
