// ---------------------------------------------------------------- the sound

// The lake first, then a pulse under the cuts, then five notes for five mended places.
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

  // Wind over the ice, two blades, and then the sound a lake makes: a high ping that falls, again and again, further off each time.
  wind(0, 3.6, .07, 300, 620); wind(1.9, 1.8, .05, 500, 260); for (let i = 0; i < 4; i++) wind(.05 + i * .36, .3, .025, 1800, 2600);
  const ping = (t, loud, pan) => { for (let i = 0; i < 4; i++) voice(wave("sine", t + i * .13, 3400 - i * 300, 240, .16), t + i * .13, .2, loud * .55 ** i, { pan: pan * (i % 2 ? -1 : 1), send: .7, attack: .001 }); };
  voice(air(), T.crack, .04, .5, { send: .5, through: filter("bandpass", 1500, .5) }); voice(wave("sine", T.crack, 130, 38, .2), T.crack, .5, .5, { send: .3 }); ping(T.crack + .02, .2, .5); for (let i = 0; i < 9; i++) voice(air(), T.crack + .06 + i * .045, .012, .22 - i * .018, { pan: -.8 + i * .19, send: .3, through: filter("bandpass", 1800 + 500 * (i % 3), 2) });
  bass(2, 33, 1.6, .16); key(2, 57, .08, 1.6); key(2.4, 60, .06, 1.4);

  // One low string holds while the worlds change; every cut has its own thing.
  const under = [33, 33, 33, 36, 36, 29, 29, 29, 31, 31, 31, 28, 28, 28], over = [69, 72, 76, 74, 72, 69, 67, 71, 72, 76, 79, 76];
  for (let t = 3.6, i = 0; t < 10.35; t += .4, i++) { bass(t, under[Math.floor(i / 1.3) % 14], .42, .16); if (i % 2 === 0) kick(t, .42); else hat(t, .05); hat(t + .2, .035); key(t, over[i % 12] - 12, .06, .9); if (i % 4 === 3) pluck(t + .2, over[(i + 5) % 12], .05, .4); }
  for (const [i, [t]] of CUTS.slice(1, 12).entries()) touch(t, [2600, 1500, 480, 1900, 700, 3000, 420, 900, 620, 3600, 1300][i], .34, i % 2 ? .3 : -.3);
  voice(air(), 6.4, .9, .5, { send: .6, attack: .01, through: filter("lowpass", 260) }); wind(8.9, 1.5, .06, 700, 420); ping(8.8, .06, .6);

  // The nerve: a small current, then the line is pulled straight and every joint gets its note.
  rise(10.1, .35, .1); pad(10.4, [45, 52, 57], 2.2, .03); [69, 72, 76, 81].forEach((n, i) => key(10.4 + i * .2, n, .035, 1.4));
  wind(T.line, 1.1, .1, 500, 2400); [57, 60, 64, 67, 72].forEach((n, i) => key(T.line + .55 + i * .15, n, .06 + i * .008, 1.6)); kick(T.tree, .35); bass(T.tree, 33, 1.6, .15);
  for (let i = 0; i < 3; i++) touch(T.card + .1 + i * .12, 1500 + i * 200, .08, -.5); pad(T.card, [45, 52, 60], 2.4, .028); for (let i = 0; i < 6; i++) key(T.card + .1 + i * .4, [57, 64, 60, 64, 59, 62][i], .045, .7);
  press(T.click); [64, 67, 71, 74, 79].forEach((n, i) => { key(T.click + .3 + i * .13, n, .07, 1.6); }); kick(T.fixed, .3); pad(T.fixed, [48, 55, 64, 71], 1.5, .035); key(T.fixed, 72, .08, 1.4); key(T.fixed + .4, 76, .07, 1.4);

  // The crack goes home, and somebody skates on.
  wind(T.back, 6.2, .055, 300, 560); for (let i = 0; i < 9; i++) voice(air(), T.close + .1 + i * .085, .012, .06 + i * .012, { pan: .8 - i * .19, send: .3, through: filter("bandpass", 2600 - 160 * i, 2) }); kick(T.whole, .28);
  for (let i = 0; i < 9; i++) wind(T.whole + .2 + i * .42, .34, .018, 1800, 2600);
  bass(T.name, 36, 2.8, .18); pad(T.name, [48, 55, 60, 64, 71], 3.4, .03); [60, 67, 72, 76, 83].forEach((n, i) => key(T.name + i * .09, n, .08, 2.6)); key(T.name + .8, 79, .07, 2.4); key(T.name + 1.6, 84, .05, 2.2);
  full.gain.setValueAtTime(1.7, T.end - .7); full.gain.linearRampToValueAtTime(0, T.end);
});
