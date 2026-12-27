// ---------------------------------------------------------------- the sound

// A hum that is the light. Every odd one out has its own small noise.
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

  // A street at night. A switch, a tube that catches, and its hum for as long as the light is on.
  wind(0, 3.7, .05, 180, 320); const hum = (from, long) => { for (const [f, a] of [[100, .035], [200, .02], [300, .008]]) voice(wave("sine", from, f), from, long, a, { attack: .02, send: .1 }); };
  press(T.on - .02); bell(T.on, 2500, .025); bell(T.on + .14, 2500, .03); hum(T.on + .14, 2.3); key(1.8, 64, .08, 1.8); key(2.2, 67, .06, 1.6); bass(1.8, 40, 1.6, .15);

  const under = [40, 40, 36, 36, 43, 43, 38, 38, 40, 40, 36, 36], over = [64, 71, 67, 74, 71, 76, 74, 79, 76, 71, 67, 74];
  for (let t = 3.6, i = 0; t < 8.35; t += .4, i++) { bass(t, under[i], .42, .16); i % 2 ? hat(t, .05) : kick(t, .42); hat(t + .2, .035); pluck(t, over[i], .1, i % 2 ? .3 : -.3, .3); pluck(t + .2, over[(i + 3) % 12] - 12, .035, 0, .2); }
  for (const [i, [t]] of CUTS.slice(1, 9).entries()) touch(t, [1100, 700, 380, 900, 2600, 3300, 1900, 460][i], .34, i % 2 ? .3 : -.3); for (let i = 0; i < 14; i++) touch(5.62 + i * .027, 2400 + 1700 * random(), .05, random() * 1.6 - .8, .02);
  // The last one is the answer to all the others, and stands still.
  kick(8.4, .5); bass(8.4, 40, 1.5, .17); pad(8.4, [52, 59, 64, 71], 1.7, .034); bell(8.4, 1319, .05); bell(8.6, 1976, .03, .3);

  touch(T.files, 1700, .2); wind(T.out, .9, .09, 1600, 420); for (let i = 0; i < 26; i++) touch(T.out + .1 + i * .03, 1500 + 1500 * random(), .035, random() * 1.8 - .9, .02);
  for (let i = 0; i < QUESTION.length; i++) if (QUESTION[i] !== " ") voice(air(), T.ask + (T.asked - T.ask) * i / QUESTION.length, .012, .06 + .04 * random(), { pan: -.2 + .4 * random(), send: .06, through: filter("bandpass", 1700 + random() * 1000, 1.8) });
  bass(T.ask, 36, 1.6, .1); pad(T.ask, [48, 55, 60], 1.9, .024);
  // Everything else goes dark from the outside in; then the one opens.
  press(T.send); wind(T.send, .7, .13, 2600, 300); kick(T.open, .45); bass(T.open, 40, 2, .17); [64, 68, 71, 76, 80].forEach((n, i) => key(T.open + i * .1, n, .075, 2)); pad(T.open, [52, 59, 64, 68], 3.6, .034);
  // Somebody speaks, far away in a telephone: no words, only the tune of them.
  for (let i = 0; i < 19; i++) { if (i === 9) continue; const t = T.quote + .1 + i * .108, f = 215 + 45 * Math.sin(i * 1.3) - i * 2; for (const k of [2, 3, 5]) voice(wave("sawtooth", t, f * k * 1.03, f * k, .08), t, .09, .012, { attack: .02, send: .15, pan: .1, through: filter("bandpass", 1300, 1.2) }); } key(16.6, 71, .06, 1.4);

  wind(T.back, 6.2, .05, 180, 300); hum(T.back, .8); press(T.off - .02); voice(wave("sine", T.off, 120, 50, .1), T.off, .16, .2);
  bass(T.name, 40, 2.8, .18); pad(T.name, [52, 59, 64, 68, 75], 3.4, .03); [64, 71, 76, 80, 87].forEach((n, i) => key(T.name + i * .09, n, .08, 2.6)); key(T.name + .8, 83, .07, 2.4); key(T.name + 1.6, 88, .05, 2.2);
  full.gain.setValueAtTime(1.7, T.end - .7); full.gain.linearRampToValueAtTime(0, T.end);
});
