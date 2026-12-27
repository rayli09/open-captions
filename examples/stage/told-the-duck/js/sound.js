// ---------------------------------------------------------------- the sound

// A small band that is pleased with itself: a plucked bass, a marimba, brushes. Every thing plays its own noise on the beat
// it lands on, and for the cat everybody stops.
stage.score((audio) => {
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
  // A felt key: a soft body, a little wood, and overtones that die first.
  const key = (t, n, loud = .1, long = 1.5, pan = (n - 66) / 40) => { const f = hz(n); for (const [k, a, l] of [[1, 1, 1], [2.001, .32, .6], [3.004, .12, .35], [4.01, .05, .2]]) voice(wave("sine", t, f * k), t, long * l, loud * a, { pan, attack: .006, send: .4 }); voice(air(), t, .02, loud * .22, { pan, send: .1, through: filter("bandpass", 420, 1.2) }); };
  const bass = (t, n, long, loud = .15) => { voice(wave("sine", t, hz(n)), t, long, loud, { attack: .012, send: .08 }); voice(wave("triangle", t, hz(n)), t, long * .7, loud * .25, { attack: .012, send: .05 }); };
  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };

  const pluck = (t, n, loud = .16, pan = 0, long = .34) => { const f = hz(n); voice(wave("triangle", t, f * 1.01, f, .02), t, long, loud, { pan, send: .24, attack: .002 }); voice(wave("sine", t, f * 4), t, .07, loud * .3, { pan, attack: .001 }); voice(air(), t, .012, loud * .4, { pan, send: .1, through: filter("bandpass", 1700, 1.5) }); };
  const kick = (t, loud = .5) => { voice(wave("sine", t, 150, 42, .1), t, .3, loud, { send: .06, attack: .002 }); voice(air(), t, .012, loud * .3, { through: filter("lowpass", 1800) }); };
  const snare = (t, loud = .3) => { voice(air(), t, .13, loud, { send: .3, through: filter("bandpass", 2100, .6) }); voice(wave("triangle", t, 230, 150, .05), t, .1, loud * .7, { send: .1 }); };
  const hat = (t, loud = .05, long = .04) => voice(air(), t, long, loud, { pan: .25, send: .1, through: filter("highpass", 7000) });
  const stab = (t, notes, loud = .055, long = .16) => { for (const n of notes) for (const d of [-.05, .05]) voice(wave("sawtooth", t, hz(n + d)), t, long, loud, { attack: .004, send: .3, pan: d * 8, through: filter("lowpass", 2300, 1) }); };
  const spread = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };
  const wood = (t, n, loud = .13, pan = (n - 70) / 30, long = .42) => { const f = hz(n); voice(wave("sine", t, f), t, long, loud, { pan, attack: .002, send: .22 }); voice(wave("sine", t, f * 3.93), t, long * .28, loud * .34, { pan, attack: .001, send: .12 }); voice(air(), t, .010, loud * .45, { pan, send: .08, through: filter("bandpass", 1500, 1.4) }); };
  const brush = (t, loud = .07) => voice(air(), t, .09, loud, { pan: .2, send: .2, attack: .008, through: filter("bandpass", 4200, .7) });
  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const jump = (t, pan = 0) => { voice(wave("sine", t - UP, 170, 620, .30), t - UP, .26, .10, { attack: .04, send: .2, pan }); wind(t - UP - .02, .42, .085, 600, 2600); voice(wave("sine", t + .02, 900, 300, .10), t + .02, .10, .05, { attack: .01, send: .2, pan }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  const horn = (t, long) => { for (const n of [64, 68]) voice(wave("sawtooth", t, hz(n)), t, long, .055, { attack: .008, send: .2, pan: -.15, through: filter("lowpass", 1700, 1.4) }); };
  // A rubber duck, out of one buzz and a nose.
  const quack = (t, long, high = 1, loud = .2) => { const o = audio.createOscillator(); o.type = "sawtooth"; const f = o.frequency; f.setValueAtTime(300 * high, t); f.linearRampToValueAtTime(390 * high, t + long * .25); f.linearRampToValueAtTime(230 * high, t + long); const v = audio.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + .012); v.gain.setValueAtTime(loud, t + long * .5); v.gain.linearRampToValueAtTime(0, t + long); for (const [a, q, l] of [[980, 4, 1], [1750, 6, .8], [3000, 7, .3]]) { const m = filter("bandpass", a * high, q), w = audio.createGain(); w.gain.value = l * 2.2; m.frequency.setValueAtTime(a * high * .8, t); m.frequency.linearRampToValueAtTime(a * high * 1.15, t + long * .3); m.frequency.linearRampToValueAtTime(a * high * .8, t + long); o.connect(m).connect(w).connect(v); } v.connect(out); const e = audio.createGain(); e.gain.value = .3; v.connect(e).connect(room); o.start(t); o.stop(t + long + .02); };

  // Typing, and off it goes.
  KEYS.forEach((k) => tick(k)); pluck(T.send - .05, 67, .16, -.1, .3); pluck(T.send + .05, 74, .16, .1, .4);
  const NOISE = {
    bug: (t) => { for (const f of [178, 183]) voice(wave("sawtooth", t, f, f * 1.25, .3), t, .32, .05, { attack: .03, pan: .2, through: filter("bandpass", 900, 1) }); voice(wave("sine", t + .34, 700, 180, .05), t + .34, .07, .2, { send: .2 }); },
    card: (t) => { bell(t, 2093, .12, .1); bell(t + .09, 2794, .14, .2); spread(6, (i) => voice(air(), t + i * .018, .010, .10, { through: filter("bandpass", 3200, 2) })); },
    lock: (t) => { voice(air(), t, .02, .34, { through: filter("bandpass", 1300, 1.4) }); voice(wave("sine", t + .16, 240, 110, .04), t + .16, .1, .34); voice(air(), t + .16, .015, .30, { through: filter("bandpass", 2600, 1.6) }); },
    plug: (t) => { voice(air(), t, .02, .3, { send: .1, through: filter("bandpass", 1500, 1) }); for (const f of [100, 200, 300]) voice(wave("sawtooth", t + .06, f), t + .06, .38, .05, { attack: .02, through: filter("lowpass", 1400) }); spread(5, (i) => voice(air(), t + .08 + i * .06, .012, .16, { pan: .2, through: filter("highpass", 5200) })); },
    letter: (t) => { voice(air(), t - .05, .16, .13, { send: .15, attack: .04, through: filter("highpass", 3000) }); voice(wave("sine", t + .3, 130, 60, .05), t + .3, .12, .45, { send: .12 }); voice(air(), t + .3, .02, .22, { through: filter("lowpass", 2000) }); },
    camera: (t) => spread(14, (i) => voice(air(), t + i * .042, .010, .13, { pan: .1, through: filter("bandpass", i % 2 ? 2100 : 2900, 2) })),
    watch: (t) => spread(6, (i) => voice(air(), t + i * .1, .010, .20, { pan: -.1, through: filter("bandpass", i % 2 ? 3300 : 4100, 3) })),
    globe: (t) => { wind(t - .05, .45, .10, 500, 1500); wood(t + .1, 67, .12); wood(t + .22, 74, .12); },
    horn: (t) => { horn(t, .09); horn(t + .14, .26); },
    rocket: (t) => { wind(t - .1, 1.9, .30, 130, 420, "lowpass"); wind(t, 1.3, .08, 500, 3600); bell(t + .3, hz(79), .14, .1); },
  };
  for (const j of JOBS) if (j.say) { jump(j.at); land(j.at + DOWN - .02, j.thing === "bug" ? .8 : 1); if (NOISE[j.thing]) NOISE[j.thing](j.at + DOWN); }

  // Two bars, over and over, in G; the tune moves up a step each time something else gets done.
  const ROOT = [43, 43, 48, 48, 45, 45, 50, 50], TUNE = [71, 74, 79, 76, 79, 83, 81, 78], groove = (from, till, k0) => { for (let i = 0; from + i * .25 < till - .01; i++) { const t = from + i * .25, b = Math.floor(i / 2) + k0, r = ROOT[b % 8]; if (i % 2 === 0) { bass(t, r - (i % 8 === 4 ? 5 : 0), .28, .19); pluck(t, r + 12, .07, -.1, .16); } else { for (const n of [r + 16, r + 19, r + 24]) wood(t, n + 12 > 80 ? n : n + 12, .045, .3, .16); brush(t, .06); } if (i % 4 === 2) voice(air(), t, .05, .10, { send: .2, through: filter("bandpass", 1900, .8) }); if (i % 4 !== 1) wood(t, TUNE[(i * 3 + k0) % 8] + (i % 16 > 11 ? 5 : 0), .085, i % 2 ? .35 : -.35); hat(t, i % 2 ? .035 : .02); } };
  groove(3, 11, 0); groove(13.5, 17.25, 2);
  // The duck. Everybody stops. A clock.
  for (let i = 0; i < 5; i++) tick(11.5 + i * .4, i % 2 ? .45 : .6); quack(12.35, .20, .9, .22);
  // Home.
  const chord = (t, notes, loud = .075, long = 2) => notes.forEach((n, i) => { wood(t + i * .035, n, loud, (i / notes.length - .5) * .9, long * .5); key(t + i * .035, n, loud * .6, long, (i / notes.length - .5) * .9); });
  bass(17.51, 43, 1.7, .2); chord(17.51, [55, 62, 67, 71, 74], .08, 2.4); wood(18.5, 79, .09, 0); wood(18.75, 78, .08, .1); wood(19, 74, .09, -.1);
  // The app: one note for each thing that is done.
  wind(T.app - .02, .45, .08, 400, 2000); TILES.forEach((_, i) => { const t = T.app + .3 + i * .085, n = [67, 69, 71, 74, 76, 79, 81, 83, 86, 88][i]; wood(t, n, .10, i / 6 - .75); voice(wave("sine", t + .5, hz(n + 12)), t + .5, .06, .035, { send: .3, pan: i / 6 - .75 }); });
  bass(T.app + .4, 48, 1.4, .15); bass(T.app + 1.65, 50, .8, .15); click(T.open - .02); wind(T.open - .02, .4, .09, 500, 2200); key(T.open + .1, 67, .10); for (let i = 0; i < 16; i++) tick(T.open + .46 + i * .026, .6); [0, 1, 2].forEach((i) => wood(T.open + .98 + i * .14, [74, 78, 83][i], .12)); bass(T.open + .1, 43, 1.0, .16); bass(T.open + 1.1, 48, 1.0, .15); click(T.close - .02); wind(T.close, .3, .07, 2000, 500); pluck(T.ask + .02, 74, .14, -.1, .4); pluck(T.ask + .14, 78, .14, .1, .5); click(T.press - .02);
  // Cake.
  wind(T.cake - .1, .5, .11, 500, 2600); land(T.cake + .22); chord(T.cake + .22, [55, 59, 62, 67, 71], .08, 1.4);  bass(T.cake + .22, 43, 1.2, .2); wood(T.cake + .8, 74, .08); wood(T.cake + 1.05, 76, .08); wood(T.cake + 1.3, 78, .08);
  // The name.
  wind(T.name - .15, .5, .09, 500, 2400); spread(9, (i) => wood(T.name + .05 + i * .035, [55, 59, 62, 66, 67, 71, 74, 78, 79][i], .09, i / 8 - .5)); land(T.name + .38); kick(T.name + .38, .35); bass(T.name + .38, 43, 1.7, .2); chord(T.name + .38, [55, 62, 66, 71, 74], .08, 2.4); wood(T.name + 1.25, 79, .09); wood(T.name + 1.5, 78, .08); wood(T.name + 1.75, 74, .09);
  // One more thing.
  jump(T.again); land(T.again + .12, 1.2); for (let i = 0; i < 24; i++) tick(T.again + .28 + i * .042, .85); jump(T.warn); land(T.warn + DOWN - .02); tick(T.warn + .75, .7); tick(T.warn + 1.05, .5); quack(T.warn + 1.25, .15, 1.25, .22); quack(T.warn + 1.45, .26, 1.4, .24);
  full.gain.setValueAtTime(1.7, T.end - .3); full.gain.linearRampToValueAtTime(0, T.end);
});
