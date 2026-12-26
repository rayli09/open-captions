// ---------------------------------------------------------------- the sound

// The line is heard as well: while it is drawn, every tenth of a second is a note as high as it stands.
// Each cut of a burst is a beat, and what is held has its own voice: birds, a ship's horn, a gull.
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
  const scale = [0, 2, 4, 7, 9], noteAt = (h) => { const k = Math.round(clamp(h / 640) * 14); return 55 + 12 * Math.floor(k / 5) + scale[k % 5]; };
  // A gull: a cry that breaks upwards and falls.
  const cry = (t, loud, long = .34, high = 1) => { for (const [k, a] of [[1, 1], [2.02, .5]]) { const o = audio.createOscillator(); o.type = "sawtooth"; const f = 880 * high * k; o.frequency.setValueAtTime(f * .72, t); o.frequency.exponentialRampToValueAtTime(f * 1.32, t + long * .28); o.frequency.exponentialRampToValueAtTime(f * .84, t + long); voice(o, t, long, loud * a, { attack: .03, send: .55, pan: .2, through: filter("bandpass", 1900 * high, 1.6) }); } };
  const horn = (t, long, loud) => { for (const [n, a] of [[41, 1], [48, .7], [53, .4]]) voice(wave("sawtooth", t, hz(n)), t, long, loud * a, { attack: .09, send: .6, through: filter("lowpass", 520, 1) }); };
  const chirp = (t, f, pan) => { for (let i = 0; i < 3; i++) voice(wave("sine", t + i * .085, f, f * (i === 1 ? 1.35 : .8), .06), t + i * .085, .05, .055, { pan, send: .4, attack: .006 }); };

  // The line is drawn, note by note.
  for (let t = T.draw + .1, k = 0; t < T.drawn; t += .1, k++) pluck(t, noteAt(saturday(drawnTo(t) / W)), .15 + (k % 2 ? 0 : .04), -.6 + 1.2 * drawnTo(t) / W); kick(T.drawn + .02, .4); pluck(T.drawn + .02, 43, .2, 0, .8);
  click(T.ask); const keys = (from, words, long) => { for (let i = 0; i < words.length; i++) voice(air(), from + .45 + i / words.length * long, .012, .11 + .05 * random(), { pan: -.35, send: .06, through: filter("bandpass", 1700 + random() * 900, 1.8) }); };
  keys(T.ask, ASK[0], .85); keys(T.again, ASK[1], 1.25); click(T.sent - .05); click(T.what - .05); click(T.again);

  // Three bursts, a cut on every beat, and the tune that carries on underneath.
  const chords = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], low = [36, 33, 29, 31];
  let bar = 0; for (const b of BURSTS) {
    const held = b.at + b.cuts.length * BEAT; wind(b.at - .16, .2, .16, 400, 3000);
    b.cuts.forEach((_, i) => { const t = b.at + i * BEAT; i % 2 ? snare(t, .26 + i * .015) : kick(t, .5); hat(t + BEAT / 2, .05); stab(t, chords[(bar + (i >> 1)) % 4].map((n) => n + (i % 2 ? 12 : 0)), .05); bass(t, low[(bar + (i >> 1)) % 4] + (i % 2 ? 12 : 0), .3, .15); });
    kick(held, .6); snare(held, .16); stab(held, chords[bar % 4].map((n) => n + 12), .06, .9);
    for (let t = held, i = 0; t < b.until - .21; t += BEAT, i++) { if (b.hold === "gull" && i > 5 && i < 9) continue; const c = chords[(bar + (i >> 3)) % 4], l = low[(bar + (i >> 3)) % 4]; if (i % 4 === 0) { bass(t, l, .5, .15); if (i) kick(t, .32); } if (i % 4 === 2) hat(t, .05); if (i % 4 === 3) bass(t, l + 12, .18, .07); pluck(t, c[[0, 2, 1, 3, 2, 1, 3, 2][i % 8]] + 12, .062, i % 2 ? .3 : -.3); }
    if (b.hold === "sun") { bell(held + .05, 1568, .05); bell(held + .2, 2093, .045, .3); chirp(held + .75, 3100, -.5); chirp(held + 1.4, 3500, .5); chirp(held + 1.95, 2900, -.2); }
    if (b.hold === "ferry") { horn(held + .3, 1.1, .19); for (let i = 0; i < 16; i++) voice(wave("triangle", held + .95 + i * .085, 300 + (i * 5 % 7) * 30, 190), held + .95 + i * .085, .05, .07, { pan: .3 + i * .03 }); wind(held, 2.4, .05, 500, 900); }
    if (b.hold === "gull") { cry(held + .12, .17, .4); cry(held + 2.0, .12, .22, 1.08); cry(held + 2.26, .12, .22, 1.02); cry(held + 2.52, .10, .22, .97); pluck(held + 1.37, 48, .14); pluck(held + 1.5, 47, .14); }
    bar++;
  }

  // Back on the chart: two reasons up, one down.
  kick(T.back, .5); stab(T.back, chords[0].map((n) => n + 12), .05, .8); for (const [i, p] of POINTS.entries()) { pluck(p.at, [67, 72, 65][i], .2, -.4 + i * .4, .7); pluck(p.at + .09, [72, 79, 59][i], .2, -.4 + i * .4, .8); }
  // The line gives way for the first time, and one hears where to.
  wind(T.what + .1, 1.1, .12, 400, 1800); for (let i = 0; i < 12; i++) { const u = .68 + i * .022; pluck(T.what + .2 + i * .085, noteAt(gullless(u)), .15, .2 + i * .04); } stab(T.what + 1.3, [60, 67, 72, 76], .045, 1.4); bass(T.what + 1.3, 36, 1.4, .17); bell(T.what + 1.3, 2093, .04, .3);

  // The name, and what lands on it.
  kick(T.name + .22, .5); [60, 64, 67, 72, 76, 79, 84, 88, 91].forEach((n, i) => pluck(T.name + .22 + i * .035, n - 12, .11, -.5 + i * .12, .9)); bass(T.name + .22, 36, 2, .2); stab(T.name + .22, [60, 64, 67, 71], .045, 1.6); key(T.name + .85, 76, .1, 2); key(T.name + 1.15, 79, .1, 2.2);
  cry(T.gull - .1, .10, .3); for (let i = 0; i < 4; i++) voice(air(), T.gull + i * .1, .05, .1, { pan: .6, through: filter("bandpass", 700, 1) }); kick(T.gull + .45, .35); voice(wave("sine", T.gull + .47, 900, 170, .42), T.gull + .47, .5, .15, { attack: .02, pan: .4 }); pluck(T.gull + .98, 43, .22, .4, .6); cry(T.gull + 1.55, .12, .26, 1.05);
  full.gain.setValueAtTime(1.7, T.end - .5); full.gain.linearRampToValueAtTime(0, T.end);
});
