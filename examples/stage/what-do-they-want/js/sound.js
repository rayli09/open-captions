// ---------------------------------------------------------------- the sound

// Every heap is heard: each thing makes its own small noise when it arrives, and when a letter stands a note is struck.
// The notes climb, and four of them are spelt as they are played: D, A, and at the end D, E.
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

  // Cards drop on a table, more and more of them.
  const card = (t, loud, pan) => { voice(air(), t, .05, loud, { pan, send: .12, through: filter("bandpass", 900 + random() * 700, .8) }); voice(wave("sine", t, 190, 80, .05), t, .07, loud * .9, { pan, send: .05 }); };
  for (const c of CARDS) if (c.at > 0) card(c.at + .17, .17, clamp((c.x - 960) / 1100, -.8, .8)); spread(16, (i) => { const t = .75 + i * .1; pluck(t, [62, 65, 69, 74][i % 4] + 12 * (i >> 3), .035 + i * .003, i % 2 ? .4 : -.4, .2); });
  bass(.0, 38, .8, .16); key(.02, 74, .1, 1.4); for (const [i, t] of [1, 1.5, 2, 2.25].entries()) bass(t, [38, 38, 41, 43][i], .3, .15);
  kick(T.asks, .45); [62, 67, 69].forEach((n, i) => pluck(T.asks + i * .11, n + (i === 2 ? 3 : 0), .16, -.2 + i * .2, .5)); wind(3.35, .65, .16, 300, 4200);

  // What one of each kind sounds like when it lands.
  const NOISE = {
    dice: (t, p, l) => { voice(air(), t, .011, .20 * l, { pan: p, send: .12, through: filter("bandpass", 2500 + random() * 1500, 2.4) }); voice(wave("triangle", t, 1500 + random() * 900), t, .02, .07 * l, { pan: p, attack: .001 }); },
    acorns: (t, p, l) => { const f = 480 + random() * 420; voice(wave("sine", t, f * 1.2, f, .02), t, .05, .13 * l, { pan: p, attack: .001, send: .15 }); voice(air(), t, .009, .11 * l, { pan: p, through: filter("bandpass", f * 2.6, 2) }); },
    raspberries: (t, p, l) => voice(wave("sine", t, 330 + random() * 220, 130, .05), t, .06, .13 * l, { pan: p, attack: .003, send: .12 }),
    keys: (t, p, l) => { const f = 2600 + random() * 2600; for (const k of [1, 1.47, 2.09]) voice(wave("sine", t, f * k), t, .16, .028 * l / k, { pan: p, attack: .001, send: .3 }); voice(air(), t, .008, .07 * l, { pan: p, through: filter("highpass", 5000) }); },
    marbles: (t, p, l) => { const f = 1700 + random() * 1500; voice(wave("sine", t, f), t, .07, .075 * l, { pan: p, attack: .001, send: .28 }); voice(wave("sine", t, f * 2.7), t, .03, .03 * l, { pan: p, attack: .001 }); },
    oats: (t, p, l) => { const f = 700 + random() * 700; voice(wave("sine", t, f, f * 1.8, .05), t, .05, .07 * l, { pan: p, attack: .004, send: .3 }); },
    daisies: (t, p, l) => { const f = 500 + random() * 500; voice(wave("sine", t, f, f * 2.2, .04), t, .045, .08 * l, { pan: p, attack: .002, send: .2 }); },
    eyes: (t, p, l) => { const f = 230 + random() * 170; voice(wave("sine", t, f * 1.5, f, .04), t, .08, .12 * l, { pan: p, attack: .002, send: .16 }); },
  };
  const NOTES = [62, 69, 65, 67, 69, 72, 74, 76], LOW = [38, 38, 34, 36, 38, 41, 43, 45];
  HEAPS.forEach((h, k) => {
    const { wait, long, spread: far } = PACE(h), many = h.kind === "keys" ? 24 : 46, down = landing(h);
    // Flung apart, then arriving, thickest just before the end.
    wind(h.at, .2, .10, 2600, 500); spread(9, (i) => NOISE[h.kind](h.at + .01 + i * .016, random() * 1.4 - .7, .8));
    if (h.kind !== "daisies") spread(many, (i, p) => { const q = Math.pow(p, .8); NOISE[h.kind](h.at + wait + long * .55 + (long * .45 + far) * q + random() * .02, random() * 1.2 - .6, .75 + .75 * q); }); else spread(40, (i, p) => NOISE.daisies(h.at + .2 + p * .4 + random() * .02, random() * 1.2 - .6, .9));
    if (h.kind === "marbles") wind(h.at + .1, .6, .09, 260, 900);
    kick(down, .55); const n = NOTES[k]; stab(down, [n - 12, n, n + 7], .05, .5); bell(down, hz(n + 12), .055); pluck(down, n + 12, .15, 0, .9);
  });
  // A beat that gets fuller with each heap, until the word stands.
  for (let i = 0; i < 25; i++) { const t = 4 + i * .5, k = HEAPS.findLastIndex((h) => t >= h.at), low = LOW[k]; if (t > 15.4) break; kick(t, .42); bass(t, low, .24, .15); if (k > 0) bass(t + .25, low + 12, .12, .09); if (k > 1 && i % 2) snare(t, .2); if (k > 0) hat(t + .25, .05); if (k > 3) { hat(t + .125, .03); hat(t + .375, .03); } }
  // The eyes roll, look left, look right, look down.
  for (const [i, t] of [15.45, 15.75, 16.05].entries()) { voice(wave("triangle", t, [420, 560, 760][i], [560, 420, 300][i], .09), t, .11, .13, { attack: .006, send: .2, pan: [-.5, .5, 0][i] }); }

  // The screen is so white that it hums.
  const s = T.screen; kick(s, .4); voice(air(), s, .5, .13, { send: .5, through: filter("highpass", 5200) });
  for (const [f, l] of [[120, .017], [240, .011], [360, .008], [2960, .0035], [5920, .003]]) { const o = wave(f < 1000 ? "sawtooth" : "sine", s, f), v = audio.createGain(), lp = filter("lowpass", f < 1000 ? 900 : 9000); v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(l, s + .25); v.gain.setValueAtTime(l * 1.15, T.click); v.gain.linearRampToValueAtTime(0, T.click + .012); o.connect(lp).connect(v).connect(out); o.start(s); o.stop(T.click + .05); }
  spread(9, (i) => pluck(s + .2 + i * .07, 62 + [0, 3, 5, 7, 10, 12, 15, 17, 19][i], .06, i / 9 - .5, .25)); for (const i of [0, 1, 2]) card(s + .6 + i * .16, .12, .5);
  click(T.click); voice(wave("sine", T.click, 130, 34, .25), T.click, .5, .6, { send: .25 });

  [[.9, 69], [1.4, 72], [1.9, 74], [2.4, 72], [2.9, 69]].forEach(([d, n], i) => { pluck(s + d, n, .11, i % 2 ? .3 : -.3, .5); bass(s + d, [38, 38, 41, 43, 45][i], .4, .1); });
  // The dark: crickets, and eyes that open.
  for (let t = T.click + .55, i = 0; t < T.end - .5; t += .62 + .2 * random(), i++) for (let j = 0; j < 4; j++) voice(wave("sine", t + j * .034, 4300 + (i % 3) * 160), t + j * .034, .018, (t < T.name ? .022 : .011), { pan: i % 2 ? .7 : -.6, attack: .004, send: .4 });
  PAIRS.forEach((o, i) => { const f = 900 - o.r * 12, p = clamp((o.x - 960) / 1000, -.8, .8), t = T.click + .47 + o.late * .5; for (const d of [0, .03]) voice(wave("sine", t + d, f * .8, f * (1.3 + d * 4), .03), t + d, .035, .075, { pan: p, attack: .002, send: .3 }); });
  const pad = (t, notes, long, loud) => { for (const n of notes) for (const d of [-.06, .06]) voice(wave("triangle", t, hz(n + d)), t, long, loud, { attack: .5, send: .6, pan: d * 9, through: filter("lowpass", 900, .5) }); };
  pad(T.ui - .1, [50, 57, 60, 65], 3.2, .05); key(T.ui + .5, 69, .07, 2); key(T.ui + .75, 77, .06, 2); key(T.ui + 1.5, 72, .05, 2);

  // The name, quietly: nobody wants to be woken.
  spread(7, (i) => pluck(T.name + .12 + i * .045, [50, 57, 62, 65, 69, 72, 76][i], .10, i / 7 - .4, .8)); pad(T.name + .1, [46, 53, 57, 62], 3, .05); bass(T.name + .4, 34, 2.4, .16); key(T.name + .85, 74, .09, 2.2); key(T.name + 1.35, 69, .09, 2.4);
  bell(T.ping + .05, 1174.7, .07, .1); bell(T.ping + .17, 1760, .07, .1); pad(T.ping + .3, [50, 57, 62, 66], 2.4, .045); bass(T.ping + .3, 38, 2.2, .14); key(T.ping + 1.3, 74, .07, 2); key(T.ping + 1.3, 78, .06, 2);
  full.gain.setValueAtTime(1.7, T.end - .7); full.gain.linearRampToValueAtTime(0, T.end);
});
