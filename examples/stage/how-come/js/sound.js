// ---------------------------------------------------------------- the sound

// The line is heard as well: while it is drawn, every tenth of a second is a note as high as it stands. A Saturday by the sea
// has a cumbia, and what is held has its own voice: birds, a ship's horn, a gull.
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

  // A gull: a cry that breaks upwards and falls.
  const cry = (t, loud, long = .34, high = 1) => { for (const [k, a] of [[1, 1], [2.02, .5]]) { const o = audio.createOscillator(); o.type = "sawtooth"; const f = 880 * high * k; o.frequency.setValueAtTime(f * .72, t); o.frequency.exponentialRampToValueAtTime(f * 1.32, t + long * .28); o.frequency.exponentialRampToValueAtTime(f * .84, t + long); voice(o, t, long, loud * a, { attack: .03, send: .55, pan: .2, through: filter("bandpass", 1900 * high, 1.6) }); } };
  const horn = (t, long, loud) => { for (const [n, a] of [[41, 1], [48, .7], [53, .4]]) voice(wave("sawtooth", t, hz(n)), t, long, loud * a, { attack: .09, send: .6, through: filter("lowpass", 520, 1) }); };
  const chirp = (t, f, pan) => { for (let i = 0; i < 3; i++) voice(wave("sine", t + i * .085, f, f * (i === 1 ? 1.35 : .8), .06), t + i * .085, .05, .055, { pan, send: .4, attack: .006 }); };

  // The line is drawn, note by note.
  const scale = [0, 2, 4, 7, 9], noteAt = (h) => { const k = Math.round(clamp(h / 640) * 14); return 55 + 12 * Math.floor(k / 5) + scale[k % 5]; };
  const trace = (t, h, pan) => { const f = hz(noteAt(h)); voice(wave("sine", t, f), t, .16, .13, { pan, send: .3 }); voice(wave("sine", t, f * 3), t, .04, .03, { pan, attack: .001 }); };
  for (let t = T.draw + .1; t < T.drawn; t += .1) trace(t, saturday(drawnTo(t) / W), -.6 + 1.2 * drawnTo(t) / W);

  click(T.ask); const keys = (from, words, long) => { for (let i = 0; i < words.length; i++) voice(air(), from + WAIT + i / words.length * long, .012, .11 + .05 * random(), { pan: -.35, send: .06, through: filter("bandpass", 1700 + random() * 900, 1.8) }); };
  keys(T.ask, ASK[0], TYPED[0]); keys(T.again, ASK[1], TYPED[1]); click(T.sent - .05); click(T.what - .05); click(T.again);

  // Three bursts, a cut on every beat.
  for (const b of BURSTS) {
    const held = b.at + b.cuts.length * BEAT; wind(b.at - .16, .2, .16, 400, 3000);

    if (b.hold === "sun") { bell(held + .05, 1568, .05); bell(held + .2, 2093, .045, .3); chirp(held + .4, 3100, -.5); chirp(held + .8, 3500, .5); chirp(held + 1.2, 2900, -.2); }
    if (b.hold === "ferry") { horn(held + .2, .8, .19); for (let i = 0; i < 16; i++) voice(wave("triangle", held + .6 + i * .06, 300 + (i * 5 % 7) * 30, 190), held + .6 + i * .06, .05, .07, { pan: .3 + i * .03 }); wind(held, 1.7, .05, 500, 900); }
    if (b.hold === "gull") { cry(held + .08, .17, .4); cry(held + 1.2, .12, .2, 1.08); cry(held + 1.4, .12, .2, 1.02); cry(held + 1.6, .10, .2, .97); }
  }

  // The line gives way for the first time, and one hears where to.
  wind(T.what + .05, .8, .12, 400, 1800); for (let i = 0; i < 12; i++) trace(T.what + .1 + i * .062, gullless(.68 + i * .022), .2 + i * .04); bell(T.what + .95, 2093, .04, .3);

  // What lands on the name.
  cry(T.gull - .1, .10, .3); for (let i = 0; i < 4; i++) voice(air(), T.gull + i * .1, .05, .1, { pan: .6, through: filter("bandpass", 700, 1) }); voice(wave("sine", T.gull + .47, 900, 170, .42), T.gull + .47, .5, .15, { attack: .02, pan: .4 }); cry(T.gull + 2, .12, .26, 1.05);

  // One finished track (assets/sounds/music.mp3), from the first picture to the last: it stops only for the gull. Under it a drum and a shaker on the beat, so that the cuts have
  // something to land on.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .85; music.connect(loud).connect(out); music.start(0);
  const quiet = (t) => t > T.three + 1.15 && t < T.three + 2.35, close = T.end - .8;
  for (let i = 0; i * .2 < close - .01; i++) { const t = i * .2; if (quiet(t)) continue;
    if (i % 2 === 0) voice(wave("sine", t, 120, 46, .08), t, .2, .42, { send: .02, attack: .002 }); if (i % 4 === 2) voice(air(), t, .07, .17, { send: .2, through: filter("bandpass", 1900, .8) }); voice(air(), t, .03, i % 2 ? .075 : .045, { send: .05, pan: .25, through: filter("highpass", 6500) }); }
  voice(wave("sine", close, 120, 46, .08), close, .3, .5, { attack: .002 }); bell(close, 1568, .05);
  full.gain.setValueAtTime(1.7, T.end - .3); full.gain.linearRampToValueAtTime(0, T.end);
});
