// ---------------------------------------------------------------- the sound

// A plain little tune. Every version adds something to it that nobody needed, as on the carton;
// going back takes it all away again. Everything hangs on the times in `SAID` and `T`.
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

  const saw = (t, from, till, long) => wave("sawtooth", t, from, till, long), [bigger, biggest, warm, pops, cowAt, small, round] = MADE.map(([, at]) => at);
  const pluck = (t, n, loud = .16, pan = 0) => { const f = hz(n); voice(wave("triangle", t, f * 1.01, f, .02), t, .34, loud, { pan, send: .22, attack: .002 }); voice(wave("sine", t, f * 2), t, .14, loud * .35, { pan, attack: .002 }); voice(air(), t, .012, loud * .5, { pan, send: .1, through: filter("bandpass", 1500, 1.5) }); };
  const thump = (t, loud) => { voice(wave("sine", t, 130, 44, .09), t, .26, loud, { send: .1, attack: .002 }); voice(air(), t, .02, loud * .3, { through: filter("lowpass", 900) }); };
  const horn = (t, n, long, loud) => { for (const d of [-.06, .06]) voice(saw(t, hz(n + d)), t, long, loud, { attack: .02, send: .2, through: filter("lowpass", 1300, 1.5) }); };
  const boing = (t, loud = .16) => { const o = wave("triangle", t, 170), wob = audio.createOscillator(), deep = audio.createGain(); wob.frequency.value = 17; deep.gain.setValueAtTime(80, t); deep.gain.exponentialRampToValueAtTime(2, t + .8); wob.connect(deep).connect(o.frequency); o.frequency.linearRampToValueAtTime(330, t + .7); wob.start(t); wob.stop(t + 1.6); voice(o, t, .8, loud, { attack: .003 }); };
  const cowbell = (t, loud) => { for (const f of [562, 845]) voice(wave("square", t, f), t, .13, loud, { pan: .25, attack: .001, through: filter("bandpass", 900, 1.2) }); };
  // Mm, then oo: a saw through a throat that opens and closes.
  const moo = (t, loud, long = 1.05) => { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(128, t); o.frequency.linearRampToValueAtTime(172, t + long * .35); o.frequency.linearRampToValueAtTime(116, t + long); const f = filter("lowpass", 240, 5); f.frequency.setValueAtTime(240, t); f.frequency.linearRampToValueAtTime(760, t + long * .4); f.frequency.linearRampToValueAtTime(260, t + long); voice(o, t, long, loud, { attack: .12, send: .35, through: f }); };

  // The tune, two beats a second, eight bars that come round again.
  const beat = .25, notes = [67, , 71, 74, , 71, 67, , 69, , 72, 76, , 72, 69, , 66, , 69, 74, , 69, 66, , 67, 71, 74, 79, , 74, 71, ], low = [43, 45, 38, 43];
  const tune = (from, till, all) => { for (let t = from, n = 0; t < till - .01; t += beat, n++) {
    const at = n % 32, bar = Math.floor(at / 8), on = n % 8, has = (when) => all && t >= when - .01; if (notes[at]) { pluck(t, notes[at], .17, -.1); if (has(round)) horn(t, notes[at] + 12, .16, .035); }
    if (on % 4 === 0) pluck(t, low[bar] + (on ? 7 : 0) + (all ? 0 : 12), .13);
    if (has(bigger) && on % 4 === 0) bass(t, low[bar], .5, .15);
    if (has(biggest)) { if (on % 4 === 0) thump(t, .34); if (on === 0) horn(t, low[bar] + 12, .4, .07); }
    if (has(warm)) voice(air(), t, .04, on % 2 ? .07 : .035, { pan: -.3, through: filter("highpass", 6000) });
    if (has(pops) && on === 6) { voice(wave("sine", t, 320, 980, .07), t, .1, .13, { pan: .3 }); }
    if (has(cowAt) && [0, 3, 6].includes(on)) cowbell(t, .05);
    if (has(small)) for (const d of [0, .06, .125, .19]) voice(air(), t + d, .008, .055 * (.5 + random()), { pan: random() - .5, through: filter("bandpass", 2600 + random() * 1800, 3) });
    if (has(round) && on % 4 === 2) for (const n2 of [0, 4, 7]) horn(t, low[bar] + 24 + (bar === 1 && n2 === 4 ? 3 : n2), .14, .03);
  } };
  tune(0, 22.5, true);                                                                        // it stops dead at his "Hm."
  tune(T.first + .1, T.all + .4, false);

  // A message is a small pop; hers is lower, and Legal's is a stamp.
  for (const s of SAID) { const f = s.who === "Ida" ? 420 : 640; voice(wave("sine", s.at, f, f * 1.5, .05), s.at, .11, .2, { pan: .35, attack: .002 }); if (s.who === "Legal") thump(s.at + .03, .3); }
  // What each change does to the carton: it lands after the hop, and then its own noise.
  for (const [n, at] of MADE) { wind(at - .06, .24, .1, 700, 1900); thump(at + .32, .36); }
  boing(pops); moo(cowAt + .05, .34); for (let i = 0; i < 22; i++) voice(air(), small + i * .045, .012, .13, { pan: -.3, through: filter("bandpass", 2100 + (i % 5) * 220, 2.5) }); voice(wave("sine", round, 210, 640, .4), round, .5, .2, { attack: .03 }); boing(round + .1, .08);

  // Back through all of them: tape on a wheel, a click for each.
  wind(T.back - .02, T.first - T.back + .1, .3, 500, 3400); for (let v = 7; v >= 1; v--) { const p = ((8 - v) / 7) ** 1.25, t = T.back + p * (T.first - T.back); click(t - .01, .8 + .07 * v); pluck(t, 67 + v * 2, .09, .2); } thump(T.first + .1, .3);

  // All eight side by side, the tick, and the name.
  for (let i = 0; i < 8; i++) voice(wave("sine", T.all + .32 + i * .05, 300 + i * 40, 210), T.all + .32 + i * .05, .06, .09, { send: .25, pan: -.6 + i * .17 });
  click(T.tick); key(T.tick + .03, 79, .13, 1); key(T.tick + .14, 83, .13, 1.6);
  [67, 71, 74, 79].forEach((n, i) => { pluck(T.name + .12 + i * .09, n, .17); key(T.name + .12 + i * .09, n, .08, 2.4); }); bass(T.name + .39, 43, 2.2, .18); key(T.name + .75, 83, .09, 2.4);
  for (let i = 0; i < 3; i++) voice(air(), T.types + .1 + i * .19, .01, .07, { pan: .1, through: filter("bandpass", 2600, 2) });
  voice(wave("sine", T.tiny, 640, 960, .05), T.tiny, .12, .24, { attack: .002 }); moo(T.tiny + .32, .13, .6);
  full.gain.setValueAtTime(1.7, 33.6); full.gain.linearRampToValueAtTime(0, 34);
});
