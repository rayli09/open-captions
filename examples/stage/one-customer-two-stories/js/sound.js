// ---------------------------------------------------------------- the sound

// Two halves, two loudspeakers. What they agree on is in the middle.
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
  // Real strings: an upright piano, plucked violas and a plucked double bass, a note every few steps, bent to the ones between.
  const NOTES = { piano: [33, 41, 49, 57, 65, 73, 81, 89], pizz: [55, 62, 69, 76, 83], bass: [28, 36, 40, 45] }, played = {};
  await Promise.all(Object.entries(NOTES).flatMap(([who, all]) => all.map(async (n) => { played[who + n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${who}-${n}.mp3`)).arrayBuffer()); })));
  const play = (who, t, n, long, loud, { pan = 0, send = .3, dark = 20000 } = {}) => { const from = NOTES[who].reduce((x, y) => (Math.abs(y - n) < Math.abs(x - n) ? y : x)), s = audio.createBufferSource(); s.buffer = played[who + from]; s.playbackRate.value = 2 ** ((n - from) / 12); voice(s, t, long, loud, { pan, send, attack: .001, through: filter("lowpass", dark, .5) }); };
  const key = (t, n, loud = .1, long = 1.5, pan = (n - 66) / 40) => play("piano", t, n, long * 2.6, loud * 2.6, { pan: pan * .6, send: .45, dark: 2600 });
  const bass = (t, n, long, loud = .15) => { play("bass", t, n, long * 2, loud * 2.2, { send: .12, dark: 1800 }); voice(wave("sine", t, hz(n)), t, long, loud * .45, { attack: .012, send: .05 }); };
  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from * .6, .5), g = filter("lowpass", 1500, .4), v = audio.createGain(), top = loud * .5; f.frequency.setValueAtTime(from * .6, t); f.frequency.exponentialRampToValueAtTime(till * .6, t + long); v.gain.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => top * Math.sin(Math.PI * (i / 47) ** .8) ** 2), t, long); n.connect(f).connect(g).connect(v).connect(out); v.connect(room); n.start(t); n.stop(t + long + .05); };
  const pluck = (t, n, loud = .16, pan = 0, long = .34) => play("pizz", t, n, .5 + long, loud * 2.4, { pan, send: .4, dark: 5200 });
  const kick = (t, loud = .5) => { voice(wave("sine", t, 150, 42, .1), t, .3, loud, { send: .06, attack: .002 }); voice(air(), t, .012, loud * .3, { through: filter("lowpass", 1800) }); };
  const snare = (t, loud = .3) => { voice(air(), t, .13, loud, { send: .3, through: filter("bandpass", 2100, .6) }); voice(wave("triangle", t, 230, 150, .05), t, .1, loud * .7, { send: .1 }); };
  const hat = (t, loud = .05, long = .04) => voice(air(), t, long, loud * .5, { pan: .25, send: .1, through: filter("highpass", 7000) });

  // A cut one can touch: a small thing struck, each time another one.
  const touch = (t, f, loud = .3, pan = 0, long = .07) => { voice(air(), t, .02, loud, { pan, send: .16, through: filter("bandpass", f, 2.2) }); voice(wave("sine", t, f * .32, f * .2, .05), t, long, loud * .55, { pan, send: .2, attack: .002 }); };
  const pad = (t, notes, long, loud = .03) => { for (const n of notes) for (const d of [-.06, .06]) voice(wave("triangle", t, hz(n + d)), t, long, loud, { attack: Math.min(.5, long * .2), send: .5, pan: d * 9, through: filter("lowpass", 700) }); };
  const press = (t, pan = 0) => { voice(air(), t, .010, .26, { pan, send: .06, through: filter("bandpass", 2400, 1.6) }); voice(air(), t + .07, .008, .13, { pan, send: .06, through: filter("bandpass", 3300, 1.6) }); };
  const rise = (t, long, loud) => wind(t, long, loud, 300, 3600);

  // The left half is heard on the left and the right one on the right, and each has its own voice, until they shut.
  pad(0, [41, 48, 57], 1.4, .03); key(0, 65, .07, 1.4); key(.6, 60, .05, 1.2); rise(.95, .25, .1);
  const low = [41, 41, 44, 44, 39, 39, 36, 36, 41, 41], one = [65, 68, 72, 63, 67, 70, 72, 68, 65], two = [77, 75, 72, 80, 79, 75, 77, 84];
  for (let t = 1.2, i = 0; t < 8.35; t += .4, i++) { bass(t, low[(i >> 1) % 10], .4, .15); if (i % 2 === 0) kick(t, .4); else hat(t, .05); hat(t + .2, .03); }
  LEFT.slice(1, 10).forEach(([t], i) => { touch(t, [620, 1500, 2100, 2900, 480, 900, 3400, 760, 1200][i], .2, -.75); key(t, one[i], .1, 1.2, -.6); });
  RIGHT.slice(1, 9).forEach(([t], i) => { touch(t, [2600, 700, 1300, 1000, 380, 640, 2900, 1300][i], .2, .75); key(t, two[i], .075, 1.2, .6); });
  voice(air(), 4.8, .16, .3, { pan: .7, send: .3, through: filter("bandpass", 1900, .7) });
  const clack = (t, loud) => { voice(air(), t, .02, loud, { send: .3, through: filter("bandpass", 1500, 1) }); voice(wave("sine", t, 190, 70, .07), t, .2, loud, { send: .25 }); };
  clack(T.shut + .05, .6); kick(T.shut + .05, .5); pad(T.shut + .05, [41, 48, 56, 65], 1.3, .034); bass(T.shut + .05, 41, 1.2, .17); key(T.shut + .05, 77, .07, 1.2, 0);

  // Apart again, on paper: two records that do not agree, a second apart in pitch.
  wind(T.part, .8, .1, 600, 2000); touch(T.cards - .1, 1800, .16, -.6); touch(T.cards, 1800, .16, .6); key(T.cards - .1, 65, .09, 1.3, -.7); key(T.cards, 66, .09, 1.3, .7); key(T.cards + .7, 60, .07, 1, -.7); key(T.cards + .8, 61, .07, 1, .7);
  rise(T.meet - .3, .3, .1); clack(T.meet, .6); kick(T.meet, .5); bass(T.meet, 41, 2.4, .16); pad(T.meet, [53, 60, 65, 69], 2.8, .032);
  ROWS.filter((r) => r[3]).forEach(([, , , t], i) => { touch(t, 2200, .16); const n = [65, 69, 72, 77][i]; pluck(t, n, .13, .6, .5); pluck(t + .07, n, .11, -.6, .5); }); for (let t = T.meet; t < T.back - .1; t += .4) hat(t + .2, .025); bass(14.4, 46, 1.2, .13); bass(15.6, 41, 1.4, .15);
  press(T.edit, .5); for (const k of [0, .1]) voice(air(), T.edit + .2 + k, .012, .16, { pan: .5, send: .06, through: filter("bandpass", 2100, 1.8) }); pluck(T.edit + .28, 81, .14, .7, .5); pluck(T.both, 81, .14, -.7, .6); key(T.both, 72, .07, 1.4, 0); pad(T.both, [53, 58, 65, 70], 1.6, .028);

  wind(T.back, 1.2, .09, 1800, 400); clack(T.back + .7, .4); pad(T.back + .7, [41, 48, 57], 2, .03);
  key(T.name, 65, .13, 2.2, -.7); pluck(T.name, 53, .12, -.6, .7); key(T.name + .4, 72, .13, 2.2, .7); pluck(T.name + .4, 60, .12, .6, .7); bass(T.name + .4, 41, 3, .18); pad(T.name + .4, [53, 60, 65, 69, 76], 3.4, .03); key(T.name + .9, 77, .08, 2.4, 0); key(T.name + 1.4, 81, .06, 2.4, 0); key(T.name + 2.2, 84, .05, 2, 0);
  full.gain.setValueAtTime(1.7, T.end - .7); full.gain.linearRampToValueAtTime(0, T.end);
});
