// ---------------------------------------------------------------- the sound

// Bach, because many voices make one thing. Every heap is heard as well: each thing makes its own small noise when it arrives, and
// when a letter stands it is struck.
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

  // Cards drop on a table, more and more of them.
  const card = (t, loud, pan) => { voice(air(), t, .05, loud, { pan, send: .12, through: filter("bandpass", 900 + random() * 700, .8) }); voice(wave("sine", t, 190, 80, .05), t, .07, loud * .9, { pan, send: .05 }); };
  for (const c of CARDS) if (c.at > 0) card(c.at + .17, .17, clamp((c.x - 960) / 1100, -.8, .8));

  wind(3.35, .65, .16, 300, 4200);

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
  const NOTES = [67, 71, 74, 79, 74, 79, 83, 86];
  HEAPS.forEach((h, k) => {
    const { wait, long, spread: far } = PACE(h), many = h.kind === "keys" ? 24 : 46, down = landing(h);
    // Flung apart, then arriving, thickest just before the end.
    wind(h.at, .2, .10, 2600, 500); spread(9, (i) => NOISE[h.kind](h.at + .01 + i * .016, random() * 1.4 - .7, .8));
    if (h.kind !== "daisies") spread(many, (i, p) => { const q = Math.pow(p, .8); NOISE[h.kind](h.at + wait + long * .55 + (long * .45 + far) * q + random() * .02, random() * 1.2 - .6, .75 + .75 * q); }); else spread(40, (i, p) => NOISE.daisies(h.at + .2 + p * .4 + random() * .02, random() * 1.2 - .6, .9));
    if (h.kind === "marbles") wind(h.at + .1, .6, .09, 260, 900);
    bell(down, hz(NOTES[k] + 12), .055);
  });
  // The eyes roll, look left, look right, look down.
  for (const [i, t] of [15.45, 15.75, 16.05].entries()) { voice(wave("triangle", t, [420, 560, 760][i], [560, 420, 300][i], .09), t, .11, .13, { attack: .006, send: .2, pan: [-.5, .5, 0][i] }); }

  // The screen is so white that it hums.
  const s = T.screen; voice(air(), s, .5, .13, { send: .5, through: filter("highpass", 5200) });
  for (const [f, l] of [[120, .017], [240, .011], [360, .008], [2960, .0035], [5920, .003]]) { const o = wave(f < 1000 ? "sawtooth" : "sine", s, f), v = audio.createGain(), lp = filter("lowpass", f < 1000 ? 900 : 9000); v.gain.setValueAtTime(0, s); v.gain.linearRampToValueAtTime(l, s + .25); v.gain.setValueAtTime(l * 1.15, T.click); v.gain.linearRampToValueAtTime(0, T.click + .012); o.connect(lp).connect(v).connect(out); o.start(s); o.stop(T.click + .05); }
  for (const i of [0, 1, 2]) card(s + .6 + i * .16, .12, .5);
  click(T.click); voice(wave("sine", T.click, 130, 34, .25), T.click, .5, .6, { send: .25 });

  // The dark: crickets, and eyes that open.
  for (let t = T.click + .55, i = 0; t < T.end - .5; t += .62 + .2 * random(), i++) for (let j = 0; j < 4; j++) voice(wave("sine", t + j * .034, 4300 + (i % 3) * 160), t + j * .034, .018, (t < T.name ? .022 : .011), { pan: i % 2 ? .7 : -.6, attack: .004, send: .4 });
  PAIRS.forEach((o, i) => { const f = 900 - o.r * 12, p = clamp((o.x - 960) / 1000, -.8, .8), t = T.click + .47 + o.late * .5; for (const d of [0, .03]) voice(wave("sine", t + d, f * .8, f * (1.3 + d * 4), .03), t + d, .035, .075, { pan: p, attack: .002, send: .3 }); });

  // One more message.
  bell(T.ping + .05, 1174.7, .07, .1); bell(T.ping + .17, 1760, .07, .1);

  // One finished track (assets/sounds/music.mp3): it stops for the question, goes behind the hum of the white screen, runs down like a tape when
  // the lights go out, and says good night with its own last chord.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.7, T.end - .7); full.gain.linearRampToValueAtTime(0, T.end);
});
