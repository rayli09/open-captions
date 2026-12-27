// ---------------------------------------------------------------- the sound

// It is Friday: a disco with an accordion. Every thing plays its own noise on the beat it lands on, and for the duck everybody
// stops.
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

  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };
  const spread = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };

  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const jump = (t, pan = 0) => { voice(wave("sine", t - UP, 170, 620, .30), t - UP, .26, .10, { attack: .04, send: .2, pan }); wind(t - UP - .02, .42, .085, 600, 2600); voice(wave("sine", t + .02, 900, 300, .10), t + .02, .10, .05, { attack: .01, send: .2, pan }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  const horn = (t, long) => { for (const n of [64, 68]) voice(wave("sawtooth", t, hz(n)), t, long, .055, { attack: .008, send: .2, pan: -.15, through: filter("lowpass", 1700, 1.4) }); };
  // A rubber duck, out of one buzz and a nose.
  const quack = (t, long, high = 1, loud = .2) => { const o = audio.createOscillator(); o.type = "sawtooth"; const f = o.frequency; f.setValueAtTime(300 * high, t); f.linearRampToValueAtTime(390 * high, t + long * .25); f.linearRampToValueAtTime(230 * high, t + long); const v = audio.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + .012); v.gain.setValueAtTime(loud, t + long * .5); v.gain.linearRampToValueAtTime(0, t + long); for (const [a, q, l] of [[980, 4, 1], [1750, 6, .8], [3000, 7, .3]]) { const m = filter("bandpass", a * high, q), w = audio.createGain(); w.gain.value = l * 2.2; m.frequency.setValueAtTime(a * high * .8, t); m.frequency.linearRampToValueAtTime(a * high * 1.15, t + long * .3); m.frequency.linearRampToValueAtTime(a * high * .8, t + long); o.connect(m).connect(w).connect(v); } v.connect(out); const e = audio.createGain(); e.gain.value = .3; v.connect(e).connect(room); o.start(t); o.stop(t + long + .02); };

  // Typing, and off it goes.
  KEYS.forEach((k) => tick(k));
  const NOISE = {
    bug: (t) => { for (const f of [178, 183]) voice(wave("sawtooth", t, f, f * 1.25, .3), t, .32, .05, { attack: .03, pan: .2, through: filter("bandpass", 900, 1) }); voice(wave("sine", t + .34, 700, 180, .05), t + .34, .07, .2, { send: .2 }); },
    card: (t) => { bell(t, 2093, .12, .1); bell(t + .09, 2794, .14, .2); spread(6, (i) => voice(air(), t + i * .018, .010, .10, { through: filter("bandpass", 3200, 2) })); },
    lock: (t) => { voice(air(), t, .02, .34, { through: filter("bandpass", 1300, 1.4) }); voice(wave("sine", t + .16, 240, 110, .04), t + .16, .1, .34); voice(air(), t + .16, .015, .30, { through: filter("bandpass", 2600, 1.6) }); },
    plug: (t) => { voice(air(), t, .02, .3, { send: .1, through: filter("bandpass", 1500, 1) }); for (const f of [100, 200, 300]) voice(wave("sawtooth", t + .06, f), t + .06, .38, .05, { attack: .02, through: filter("lowpass", 1400) }); spread(5, (i) => voice(air(), t + .08 + i * .06, .012, .16, { pan: .2, through: filter("highpass", 5200) })); },
    letter: (t) => { voice(air(), t - .05, .16, .13, { send: .15, attack: .04, through: filter("highpass", 3000) }); voice(wave("sine", t + .3, 130, 60, .05), t + .3, .12, .45, { send: .12 }); voice(air(), t + .3, .02, .22, { through: filter("lowpass", 2000) }); },
    camera: (t) => spread(14, (i) => voice(air(), t + i * .042, .010, .13, { pan: .1, through: filter("bandpass", i % 2 ? 2100 : 2900, 2) })),
    watch: (t) => spread(6, (i) => voice(air(), t + i * .1, .010, .20, { pan: -.1, through: filter("bandpass", i % 2 ? 3300 : 4100, 3) })),
    globe: (t) => { wind(t - .05, .45, .10, 500, 1500); },
    horn: (t) => { horn(t, .09); horn(t + .14, .26); },
    rocket: (t) => { wind(t - .1, 1.9, .30, 130, 420, "lowpass"); wind(t, 1.3, .08, 500, 3600); bell(t + .3, hz(79), .14, .1); },
  };
  for (const j of JOBS) if (j.say) { jump(j.at); land(j.at + DOWN - .02, j.thing === "bug" ? .8 : 1); if (NOISE[j.thing]) NOISE[j.thing](j.at + DOWN); }

  // The duck. Everybody stops. A clock.
  for (let i = 0; i < 5; i++) tick(11.5 + i * .4, i % 2 ? .45 : .6); quack(12.35, .20, .9, .22);

  // The app: one note for each thing that is done.
  wind(T.app - .02, .45, .08, 400, 2000); TILES.forEach((_, i) => { const t = T.app + .3 + i * .085, n = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88][i]; voice(wave("sine", t + .5, hz(n + 12)), t + .5, .06, .035, { send: .3, pan: i / 6 - .75 }); });
  click(T.open - .02); wind(T.open - .02, .4, .09, 500, 2200); for (let i = 0; i < 16; i++) tick(T.open + .46 + i * .026, .6); click(T.close - .02); wind(T.close, .3, .07, 2000, 500); click(T.press - .02);
  // Cake.
  wind(T.cake - .1, .5, .11, 500, 2600); land(T.cake + .22);
  // The name.
  wind(T.name - .15, .5, .09, 500, 2400); land(T.name + .38);
  // One more thing.
  jump(T.again); land(T.again + .12, 1.2); for (let i = 0; i < 24; i++) tick(T.again + .28 + i * .042, .85); jump(T.warn); land(T.warn + DOWN - .02); tick(T.warn + .75, .7); tick(T.warn + 1.05, .5); quack(T.warn + 1.25, .15, 1.25, .22); quack(T.warn + 1.45, .26, 1.4, .24);

  // One finished track (assets/sounds/music.mp3): while the sentence is typed the disco is still behind a door. It stops for the duck, goes quieter
  // for the app, and has the last word before one more thing.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.7, T.end - .3); full.gain.linearRampToValueAtTime(0, T.end);
});
