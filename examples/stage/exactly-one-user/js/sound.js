// ---------------------------------------------------------------- the sound

// The band is a real record, "Electronic I Crazy Fun" by Frank Nora, who gave it to everybody (public domain), a tenth faster than
// he made it: 150 beats a minute, so that a cut falls on every sixteenth when they come fastest. It plays from the first frame, holds
// its breath while the first app moves out, and on top of it every cut has a note, plucked, and the notes climb with the camera.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, at = (f) => f / 30, B = .4, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const mixd = audio.createDynamicsCompressor(), full = audio.createGain(), lid = audio.createDynamicsCompressor(), OUT = 1.15, pre = audio.createGain(); pre.gain.value = .30; pre.connect(mixd); mixd.threshold.value = -16; mixd.ratio.value = 3; mixd.attack.value = .005; mixd.release.value = .14; full.gain.value = OUT; lid.threshold.value = -7; lid.knee.value = 2; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .07; mixd.connect(full).connect(lid).connect(audio.destination);
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 1.2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += ((random() * 2 - 1) - v) * .5; d[i] = v * Math.exp(-i / RATE / .22) * Math.min(1, i / 200) * .10; } }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(pre);
  const filter = (kind, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; return b; };
  function voice(source, t, long, loud, { send = .2, pan = 0, attack = .003, through } = {}) { const v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + attack); v.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send; (through ? source.connect(through) : source).connect(v).connect(side); side.connect(pre); side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1); }
  const wave = (kind, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; }, air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };

  // the players: a few real notes each, the nearest one bent to where it is needed
  const HAVE = { pizz: [55, 62, 69, 76, 83], trumpet: [61, 64, 67, 70, 73, 76, 79, 82], clarinet: [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91] }, notes = {};
  await Promise.all(Object.entries(HAVE).flatMap(([who, all]) => all.map(async (n) => { notes[who + n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${who}-${n}.mp3`)).arrayBuffer()); })));
  const play = (who, t, n, loud, long = .5, { pan = 0, send = .22, bend = 0 } = {}) => { const near = HAVE[who].reduce((a, b) => Math.abs(b - n) < Math.abs(a - n) ? b : a), s = audio.createBufferSource(), v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(), r = 2 ** ((n + .68 - near) / 12); s.buffer = notes[who + near]; s.playbackRate.setValueAtTime(r, 0); if (bend) { s.playbackRate.setValueAtTime(r, t + long * .4); s.playbackRate.linearRampToValueAtTime(r * 2 ** (bend / 12), t + long); } v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(loud, t); v.gain.setValueAtTime(loud, t + long * .75); v.gain.linearRampToValueAtTime(0, t + long); side.pan.value = pan; echo.gain.value = send; s.connect(v).connect(side); side.connect(pre); side.connect(echo).connect(room); s.start(t); s.stop(t + long + .02); };
  const pizz = (t, n, l = .34, pan = 0) => play("pizz", t, n, l, .34, { pan }), horns = (t, chord, l = .2, long = .16) => chord.forEach((n, i) => play("trumpet", t + i * .003, n, l, long, { pan: i * .22 - .3, send: .35 }));
  const kick = (t, l = .62) => { voice(wave("sine", t, 165, 46, .085), t, .24, l, { send: .03, attack: .001 }); voice(air(), t, .010, l * .35, { through: filter("lowpass", 2600) }); }, snare = (t, l = .34) => { voice(air(), t, .12, l, { send: .25, attack: .001, through: filter("bandpass", 2300, .5) }); voice(air(), t, .05, l * .5, { through: filter("highpass", 5200) }); voice(wave("triangle", t, 250, 165, .04), t, .09, l * .9, { send: .1 }); };
  const crash = (t, l = .16) => { voice(air(), t, 1.0, l, { send: .3, attack: .001, through: filter("highpass", 4800) }); voice(air(), t, .5, l * .6, { through: filter("bandpass", 3300, .5) }); }, wind = (t, long, loud, from, till, peak = .7) => { const n = air(), q = filter("bandpass", from, .8), v = audio.createGain(); q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * peak); v.gain.linearRampToValueAtTime(0, t + long); n.connect(q).connect(v).connect(pre); n.start(t); n.stop(t + long + .05); };
  const click = (t, l = 1) => { voice(air(), t, .012, .5 * l, { through: filter("bandpass", 2500, 1.3) }); voice(wave("sine", t, 240, 105, .05), t, .08, .4 * l); voice(air(), t + .07, .009, .22 * l, { through: filter("bandpass", 3400, 1.5) }); }, tick = (t, l = 1) => voice(air(), t, .010, .22 * l, { through: filter("bandpass", 3000, 1.4) }), plop = (t, f, l = .2, pan = 0) => voice(wave("sine", t, f, f * 2.1, .05), t, .09, l, { pan, send: .3 });
  const honk = (t, long, loud) => { for (const [f, q, a] of [[720, 5, 1], [1450, 7, .7], [2700, 6, .3]]) { const o = wave("sawtooth", t, 215); o.frequency.linearRampToValueAtTime(305, t + .04); o.frequency.linearRampToValueAtTime(225, t + long); voice(o, t, long, loud * a, { attack: .012, send: .3, through: filter("bandpass", f, q) }); } voice(air(), t, long * .7, loud * .12, { through: filter("bandpass", 1300, 2) }); };

  // The record: seventeen bars of it, one after the other in the file. `bars` plays some of them from a moment on.
  const BAR = 1.6, record = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), tone = filter("highpass", 20), loud = audio.createGain(); loud.gain.value = .92; tone.connect(loud).connect(pre);
  const bars = (t, from, long, l = 1) => { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = record; v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(l, t); v.gain.setValueAtTime(l, t + long - .006); v.gain.linearRampToValueAtTime(0, t + long); s.connect(v).connect(tone); s.start(t, from * BAR, long); s.stop(t + long); };
  // B minor, five notes to the octave, as the record is
  const RUN = [59, 62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90];

  // the first window, and the menu
  bars(0, 0, 6.4); tick(at(30), .6); click(at(62), 1.2); [84, 90, 95, 101].forEach((f) => tick(at(f), 1.4)); click(at(108), 1.1); wind(at(106), .5, .18, 700, 4200, .3); plop(at(114), 330, .22); click(at(154), 1.4); pizz(at(157), 83, .3, .2); pizz(at(160), 90, .3, .3);
  // it lights up, lets go and flies
  bars(6.4, 4, 2.8, 1.5); wind(at(186), .75, .34, 300, 5200, .9); kick(at(208), .7); crash(at(208), .13); wind(at(208), .95, .36, 4600, 380, .15); [90, 88, 86, 83, 81, 78, 76, 74].forEach((n, i) => pizz(at(210) + i * .1, n, .26, i * .09)); plop(at(236), 520, .36); pizz(at(236), 83, .42); plop(at(248), 390, .30); pizz(at(248), 78, .36); wind(at(250), .84, .36, 260, 6200, .95);
  // its own window
  kick(at(276), .6); crash(at(276), .20); horns(at(276), [59, 66, 71, 74, 78], .16, .45); bars(9.2, 6, 1.6); for (let i = 0; i < 5; i++) snare(at(309) + i * .1, .10 + .05 * i); wind(at(306), .52, .26, 900, 7000, .95);
  // one cut, one note
  bars(at(324), 7, at(543) - at(324)); crash(at(324), .15); [372, 420, 468, 516].forEach((f) => crash(at(f), .10)); tone.frequency.setValueAtTime(20, at(500)); tone.frequency.exponentialRampToValueAtTime(420, at(541)); tone.frequency.setValueAtTime(20, at(545));
  CUTS.slice(0, -1).forEach((f, i) => { const t = at(f), u = i / 59, n = RUN[Math.min(13, Math.round(u * 11) + [0, 2, 1][i % 3])]; tick(t, 1.6); pizz(t, n, i < 9 ? .46 : .36, Math.sin(i * 1.7) * .5); if (i < 8) kick(t, .35); if (f >= 432) { play("clarinet", t, Math.max(61, n + 12), .05 + .08 * u, .1, { pan: -Math.sin(i * 1.7) * .5 }); snare(t, .06 + .20 * ((f - 432) / 111) ** 1.6); } }); wind(at(470), 2.42, .30, 400, 8000, .97);
  // Gerald
  kick(at(543), .7); plop(at(544), 300, .3); honk(at(549), .24, 1.0); honk(at(557), .16, .55); wind(at(562), .7, .16, 3000, 500, .4);
  // the words
  bars(at(583), 12, at(712) - at(583)); kick(at(583), .5); crash(at(583), .14); plop(at(605), 480, .16); wind(at(690), .74, .16, 900, 5000, .9);
  // the name
  plop(at(724), 260, .46); kick(at(724), .45); [71, 74, 76, 78, 81, 83, 86].forEach((n, i) => pizz(at(736) + i * .064, n, .36, i * .12 - .3)); const E = at(750); bars(E, 16, .8); crash(E, .20); horns(E, [62, 66, 71, 74, 78, 83], .16, .7); [71, 78, 83].forEach((n, i) => pizz(E + 1.2 + i * .1, n, .34, i * .2 - .2));
  full.gain.setValueAtTime(OUT, at(812)); full.gain.linearRampToValueAtTime(0, at(828));
});
