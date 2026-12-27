// ---------------------------------------------------------------- the sound

// A pen on paper and one plucked string while it is only a drawing, a ruler's ticks while it is a plan, and the whole band
// when it is real. The third time the band has to count to five, because of the legs.
stage.score((audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12), out = audio.createDynamicsCompressor(), full = audio.createGain();
  out.threshold.value = -14; out.ratio.value = 3; out.attack.value = .006; out.release.value = .18; full.gain.value = 2.05; const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.knee.value = 3; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .09; out.connect(full).connect(lid).connect(audio.destination);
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
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  // A cat, out of one buzz and two mouths.
  const meow = (t, long, high = 1, loud = .2) => { const o = audio.createOscillator(); o.type = "sawtooth"; const f = o.frequency; f.setValueAtTime(430 * high, t); f.linearRampToValueAtTime(640 * high, t + long * .28); f.linearRampToValueAtTime(560 * high, t + long * .6); f.linearRampToValueAtTime(350 * high, t + long);
    const v = audio.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .16); v.gain.setValueAtTime(loud, t + long * .55); v.gain.linearRampToValueAtTime(0, t + long); for (const [a, b, c, q, l] of [[420, 1050, 520, 5, 1], [1900, 1750, 1000, 7, .7], [2900, 2800, 2500, 8, .25]]) { const m = filter("bandpass", a, q), w = audio.createGain(); w.gain.value = l * 2; m.frequency.setValueAtTime(a, t); m.frequency.linearRampToValueAtTime(b, t + long * .4); m.frequency.linearRampToValueAtTime(c, t + long); o.connect(m).connect(w).connect(v); } v.connect(out); const e = audio.createGain(); e.gain.value = .35; v.connect(e).connect(room); o.start(t); o.stop(t + long + .02); };

  const slide = (t, up = 1) => { wind(t - .2, .42, .075, 500, 2600 * up); };
  // A felt pen on glass, twice round.
  const pen = (t, n = 1) => { for (let i = 0; i < 2; i++) voice(wave("sine", t + i * .11, 1500 * n + i * 190, 2100 * n + i * 220, .1), t + i * .11, .09, .022, { attack: .02, send: .2 }); voice(air(), t, .22, .13, { attack: .02, send: .15, through: filter("bandpass", 3400, 1.1) }); };
  const slap = (t, d = 1) => { voice(air(), t, .035, .26, { send: .2, through: filter("lowpass", 2600 * d) }); voice(wave("sine", t, 190 * d, 90 * d, .05), t, .10, .26, { send: .1 }); };
  // the pen: a scratch as long as the line, rougher in the middle
  const scratch = (t, long, high = 1) => { const n = air(), f = filter("bandpass", 2300 * high, .9), v = audio.createGain(); f.frequency.setValueAtTime(1700 * high, t); f.frequency.linearRampToValueAtTime(3300 * high, t + long * .6); f.frequency.linearRampToValueAtTime(2100 * high, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.12, t + .02); v.gain.linearRampToValueAtTime(.07, t + long * .7); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .02); voice(wave("sine", t, 240, 150, .03), t, .04, .10, { send: .05 }); };
  const bark = (t, high = 1) => { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(300 * high, t); o.frequency.exponentialRampToValueAtTime(560 * high, t + .04); o.frequency.exponentialRampToValueAtTime(230 * high, t + .15); voice(o, t, .13, .42, { attack: .006, send: .3, through: filter("bandpass", 950 * high, 1.6) }); voice(air(), t, .06, .10, { send: .2, through: filter("bandpass", 1500, 1) }); };
  const B = .4, rise = (t, long, n) => { wind(t, long, .11, 260, 3400); for (let i = 0; i < 10; i++) wood(t + long * i / 10, n + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i], .045 + i * .006, i / 10 - .4, .3); };
  const chord = (t, root, notes, loud = 1) => { kick(t, .55 * loud); snare(t, .10 * loud); bass(t, root, .9, .24 * loud); stab(t, notes, .05 * loud, .3); notes.forEach((n, i) => key(t + i * .012, n + 12, .05 * loud, 1.4)); };
  // a groove for a thing that exists
  const groove = (from, till, root, notes, five) => { const S = B / 2; for (let i = 0; from + i * S < till - .03; i++) { const t = from + i * S, bar = five ? 5 : 8, k = i % bar; if (five ? k === 0 || k === 3 : k === 0 || k === 5) kick(t, .5); if (five ? k === 2 : k === 4) snare(t, .24); hat(t, k % 2 ? .028 : .05); if (k === 0 || k === 3) bass(t, root + (k ? 7 : 0), .26, .22); if (five ? k === 2 || k === 4 : k === 2 || k === 6) stab(t, notes, .040, .11); wood(t, notes[(i * 2 + (i >> 2)) % notes.length] + 12, .055, (k / bar - .5) * .8, .25); } };
  const N = { chair: [48, [64, 67, 72, 74]], lamp: [45, [64, 67, 69, 72]], dog: [41, [65, 69, 72, 76]], app: [43, [65, 71, 74, 77]] };
  ACTS.forEach((act, k) => {
    const [root, notes] = N[act.thing], thing = THINGS[act.thing], n = thing.parts({}).filter((p) => p.pen !== "none").length, long = act.plan - act.from - .4;
    for (let i = 0; i < n; i++) { const t = act.from + .15 + i / n * .97 * long; scratch(t, long / n * .84, .85 + (i * 7 % 5) * .09); }
    for (let i = 0; act.from + .1 + i * B < act.plan - .1; i++) pluck(act.from + .1 + i * B, [root + 12, notes[1], notes[0], notes[2]][i % 4], .15, .1);
    slap(act.plan, .8); wind(act.plan + .05, 1.4, .05, 500, 1500); for (let i = 0; act.plan + i * B / 2 < act.real - .05; i++) { const t = act.plan + i * B / 2; tick(t, i % 2 ? .7 : 1.5); if (i % 4 === 0) bass(t, root, .3, .13); if (i % 2 === 0) wood(t, notes[i / 2 % 4], .06, .3, .2); }
    thing.notes.forEach((m, i) => { const t = act.plan + 1.0 + i * .17; wood(t, 84 + [0, 3, 7, 10, 12][i], .07, i * .15, .2); for (let j = 0; j < 5; j++) tick(t + .12 + j * .035, .4); });
    rise(act.real, RISE, root + 12); const on = act.real + RISE; chord(on, root, notes); groove(on + (act.thing === "dog" ? 0 : B), act.dive, root, notes, act.thing === "dog"); wind(act.dive + .02, .66, .20, 300, 3600);
  });
  { const t = ACTS[0].real + RISE + .26; slide(t - .1, .8); land(t, .7); land(t + .13, 1.1); land(t + .24, 1.4); }
  { const t = ACTS[1].on; click(t, 1.1); for (const d of [.07, .13]) tick(t + d, 1.6); for (const f of [120, 240, 360]) voice(wave("sine", t + .13, f), t + .13, 1.5, .014, { attack: .05 }); [76, 81, 84, 88, 93].forEach((n, i) => bell(t + .14 + i * .045, hz(n), .035, i * .2 - .4)); }
  { const t = ACTS[2].real + RISE; bark(t + .42); bark(t + .62, 1.12); for (let i = 0; i < 20; i++) { const p = t + .1 + i * .16; if (p < ACTS[2].dive - .2) voice(wave("sine", p, 330 + (i % 5) * 30, 190, .03), p, .05, .11, { pan: (i % 5) * .15 - .3, send: .15 }); } }
  // the app: drawn, found, asked, kept
  { const [root, notes] = N.app; for (const [a, l] of [[0, .45], [.24, .14], [.32, .14], [.40, .1], [.5, .14], [.58, .12], [.66, .12], [.74, .12], [.82, .2]]) scratch(T.app + a * 1.85, l, .9 + a * .3); for (let i = 0; T.app + .05 + i * B < T.plan - .1; i++) pluck(T.app + .05 + i * B, [root + 12, notes[1], notes[0], notes[2]][i % 4], .15, .1);
    slap(T.plan, .8); wind(T.plan + .05, .8, .08, 500, 2200); for (let i = 0; T.plan + i * B / 2 < T.real; i++) { tick(T.plan + i * B / 2, i % 2 ? .6 : 1.3); if (i % 4 === 0) bass(T.plan + i * B / 2, root, .3, .12); } FOUND.forEach((_, i) => wood(T.plan + .57 + i * .16, 79 + [0, 2, 4, 6][i], .09, .4, .3)); wood(T.ask, 74, .11, .3, .3); wood(T.ask + .13, 81, .11, .3, .5); click(T.keep);
    rise(T.real, RISE, root + 12); chord(T.real + RISE, root, notes); groove(T.real + RISE + B, T.press - .1, root, notes); click(T.press, .95); }
  { const t = T.press + .12; for (let i = 0; i < 9; i++) voice(wave("sine", t + .1 + i * .045, 900 + i * 70, 1700 + i * 60, .05), t + .1 + i * .045, .06, .05, { pan: random() - .5, send: .4 }); [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => wood(t + i * .05, n, .11, i * .12 - .4, .6)); chord(t + .36, 48, [64, 67, 72, 76]); groove(t + .36 + B, T.name - .1, 48, [64, 67, 72, 76]); }
  // the name
  { const t = T.name; scratch(t + .15, .2); scratch(t + .36, .16, 1.1); scratch(t + .54, .16, .95); scratch(t + .72, .18, 1.15); rise(t + .95, .95, 53); chord(t + 1.9, 41, [65, 69, 72, 76]); groove(t + 1.9, t + 2.9, 41, [65, 69, 72, 76], true); for (let i = 0; i < 9; i++) voice(wave("sine", t + 1.2 + i * .16, 330 + (i % 5) * 30, 190, .03), t + 1.2 + i * .16, .05, .10, { pan: .7 - i * .06, send: .15 }); chord(t + 2.9, 48, [64, 67, 72, 76], .9); bark(t + 3.35, 1.1); wood(t + 3.7, 84, .07, .1, .8); }
  full.gain.setValueAtTime(2.05, T.end - .3); full.gain.linearRampToValueAtTime(0, T.end);
});
