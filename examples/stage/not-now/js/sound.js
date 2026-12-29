// ---------------------------------------------------------------- the sound

// Everybody who lands is heard, from the same list the picture falls by. Small dots are high, large ones low, over drum and bass.
// Then one "shh", and every sound afterwards is let in on purpose: a guitar, for a letter.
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
  const at = (x) => clamp((x - W / 2) / 1100, -.8, .8), SCALE = [0, 2, 4, 7, 9];
  const plop = (t, r, l, pan) => { const k = Math.round(clamp((78 - r) / 38) * 11), n = 53 + 12 * Math.floor(k / 5) + SCALE[k % 5], f = hz(n); voice(wave("sine", t, f * .72, f, .035), t, .13, .17 * l, { pan, attack: .003, send: .16 }); voice(wave("sine", t, f * 2.01), t, .05, .04 * l, { pan, attack: .002 }); voice(air(), t, .014, .10 * l, { pan, send: .08, through: filter("bandpass", 700 + random() * 500, 1) }); };
  const tick = (t, space) => { voice(air(), t, .010, space ? .12 : .16, { pan: -.15 + random() * .3, send: .08, through: filter("bandpass", (space ? 1300 : 2300) + random() * 700, 1.3) }); voice(wave("sine", t, 260, 130, .02), t, .03, .07, { send: .05 }); };
  const hush = (t, long, loud, pan = 0) => { for (const [f, q, l] of [[2700, 1.1, 1], [5600, .9, .55]]) { const n = air(), b = filter("bandpass", f, q), v = audio.createGain(), s = audio.createStereoPanner(); s.pan.value = pan; b.frequency.setValueAtTime(f * .86, t); b.frequency.linearRampToValueAtTime(f, t + long * .3); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * l, t + Math.min(.07, long * .3)); v.gain.setValueAtTime(loud * l * .85, t + long * .55); v.gain.linearRampToValueAtTime(0, t + long); n.connect(b).connect(v).connect(s); s.connect(out); s.connect(room); n.start(t); n.stop(t + long + .05); } };

  for (const k of KEYS) tick(k.at, k.space); spread(14, (i) => tick(T.reply + i * .04));
  // The first ones each have a sound they are proud of, and none of them agree.
  const PROUD = [(t) => { bell(t, 1318, .10, .4); bell(t + .11, 1760, .10, .4); }, (t) => { for (const i of [0, 1, 2]) voice(wave("sine", t + i * .075, 1400 + i * 180), t + i * .075, .05, .12); }, (t) => { for (const i of [0, 1]) voice(wave("sawtooth", t + i * .13, 932), t + i * .13, .1, .06, { through: filter("lowpass", 2300, 1) }); }, (t) => { voice(wave("sine", t, 700, 1500, .14), t, .2, .14, { pan: -.5 }); }, (t) => { bell(t, 2093, .08, -.3); bell(t + .07, 1975, .08, -.3); }, (t) => { for (const i of [0, 1]) voice(wave("square", t + i * .12, 620 - i * 120), t + i * .12, .08, .05, { pan: .6, through: filter("lowpass", 2200) }); }];
  FIRST.forEach((f, i) => PROUD[i](f.at + (f.hold || .62) + .02));
  balls.forEach((b, i) => { if (i >= FIRST.length && b.say && !b.late) { const t = b.at + .64, n = [74, 81, 76, 83, 79, 86][i % 6]; bell(t, hz(n + 5 + (i % 3)), .06, at(b.x)); } });
  // Landings: all of the first, and of the flood as many as an ear can tell apart.
  let last_ = -1; for (const h of PATH.hits) { const b = balls[h.i], early = h.i < FIRST.length && h.t < 4.3; if (h.t > T.sink && !b.late) { if (h.t > 13.3 && h.t < 15.2 && h.force > .3 && h.t - last_ > .035) { last_ = h.t; plop(h.t, b.r + 12, .32 * h.force, at(h.x)); } continue; } if (early) { plop(h.t, b.r, 1.25 * h.force + .15, at(h.x)); continue; } if (b.late) { if (h.t > b.at + .5 && h.force > .25) plop(h.t, 82, .4 * h.force, at(h.x)); continue; } if (h.t - last_ < .013 || h.force < .16) continue; last_ = h.t; plop(h.t, b.r, .30 + .42 * h.force, at(h.x)); }

  wind(T.flood + 1.2, T.full - T.flood - 1, .07, 260, 1900);
  // They look at you. One blink, five hundred pairs of eyes.
  spread(12, (i) => voice(air(), T.blink + i * .004, .012, .10, { pan: i / 6 - 1, send: .3, through: filter("bandpass", 1700 + i * 160, 3) })); voice(wave("sine", T.blink, 520, 760, .03), T.blink, .05, .10, { send: .3 });
  // He pushes through: rubber on rubber.
  voice(wave("triangle", T.push, 62, 150, .34), T.push, .5, .30, { attack: .05, send: .2, through: filter("lowpass", 700) }); wind(T.push, .5, .10, 240, 900); spread(9, (i) => plop(T.push + .05 + i * .035, 74 - i * 4, .5, i % 2 ? .3 : -.3));
  for (const [t, n] of [[10.35, 62], [10.8, 57]]) voice(wave("sine", t, hz(n), hz(n - 3), .08), t, .14, .16, { pan: n > 60 ? -.35 : .35, send: .3, attack: .01 });
  hush(T.shh, 1.05, .21);
  // The wave of sleep, outwards: every sigh lower than the last.
  spread(26, (i, p) => { const t = T.shh + .5 + p * 1.05; voice(wave("sine", t, hz(77 - SCALE[i % 5] - 12 * Math.floor(p * 2.4)), hz(72 - SCALE[i % 5] - 12 * Math.floor(p * 2.4)), .16), t, .24, .045, { pan: (i % 2 ? 1 : -1) * p * .8, attack: .03, send: .5 }); });
  wind(T.hop - .02, .5, .07, 500, 1500); plop(T.hop + .95, 76, 1.1, .45); wind(T.sink, 1.6, .10, 700, 160, "lowpass");

  for (const l of LATE) { voice(wave("sine", l.at + .3, 1200, 1700, .05), l.at + .3, .1, .05, { pan: at(l.x), send: .3 }); hush(l.at + .68, .42, .075, .4); }
  // Rosa.
  bell(ROSA + .52, hz(77), .12, .15); bell(ROSA + .68, hz(84), .12, .15); plop(ROSA + .56, 66, 1, .2); plop(ROSA + .8, 80, .8, .45); voice(wave("sine", 20.18, 300, 220, .1), 20.18, .15, .12, { pan: .45, send: .2 });
  wind(T.card - .1, .4, .08, 500, 2200);
  click(T.reply - .28);
  // The name, and he is the full stop.
  wind(T.name - .05, .7, .07, 400, 1700); const n0 = T.name + .78; plop(n0, 70, 1.4, .5);
  voice(wave("sine", 28.98, 900, 1300, .04), 28.98, .07, .08, { pan: .45, send: .3 });

  // One finished track (assets/sounds/music.mp3): two tracks. Drum and bass from the flood until the screen is full, where it stops dead, and a
  // guitar once it is quiet.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .75; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.7, T.end - .8); full.gain.linearRampToValueAtTime(0, T.end);
});
