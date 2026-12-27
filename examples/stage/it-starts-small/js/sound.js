// ---------------------------------------------------------------- the sound

// One track (assets/sounds/music.mp3, cut to the film at 180 beats a minute), and what one would hear in the pictures.
// It opens on the first cut, drives through the screen, stops for a breath at the click and lands on "Cards work again".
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
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from * .6, .5), g = filter("lowpass", 1500, .4), v = audio.createGain(), top = loud * .5; f.frequency.setValueAtTime(from * .6, t); f.frequency.exponentialRampToValueAtTime(till * .6, t + long); v.gain.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => top * Math.sin(Math.PI * (i / 47) ** .8) ** 2), t, long); n.connect(f).connect(g).connect(v).connect(out); v.connect(room); n.start(t); n.stop(t + long + .05); };
  // A cut one can touch: a small thing struck, each time another one.
  const touch = (t, f, loud = .3, pan = 0, long = .07) => { voice(air(), t, .02, loud, { pan, send: .16, through: filter("bandpass", f, 2.2) }); voice(wave("sine", t, f * .32, f * .2, .05), t, long, loud * .55, { pan, send: .2, attack: .002 }); };
  const press = (t, pan = 0) => { voice(air(), t, .010, .26, { pan, send: .06, through: filter("bandpass", 2400, 1.6) }); voice(air(), t + .07, .008, .13, { pan, send: .06, through: filter("bandpass", 3300, 1.6) }); };
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);

  // Two blades on the ice, and the sound a lake makes: a high ping that falls, again and again, further off each time.
  wind(0, 1.4, .06, 300, 620); wind(.02, .3, .03, 1800, 2600);
  const ping = (t, loud, pan) => { for (let i = 0; i < 4; i++) voice(wave("sine", t + i * .13, 3400 - i * 300, 240, .16), t + i * .13, .2, loud * .55 ** i, { pan: pan * (i % 2 ? -1 : 1), send: .7, attack: .001 }); };
  voice(air(), T.crack, .04, .5, { send: .5, through: filter("bandpass", 1500, .5) }); voice(wave("sine", T.crack, 130, 38, .2), T.crack, .5, .5, { send: .3 }); ping(T.crack + .02, .2, .5); for (let i = 0; i < 9; i++) voice(air(), T.crack + .06 + i * .045, .012, .22 - i * .018, { pan: -.8 + i * .19, send: .3, through: filter("bandpass", 1800 + 500 * (i % 3), 2) });

  // Every cut is a small thing struck, each time another one.
  CUTS.filter(([, kind, o]) => !o?.whole).slice(1, 15).forEach(([t], i) => touch(t, [1300, 2600, 1500, 480, 1900, 700, 420, 900, 3000, 620, 3600, 1300, 800, 1500][i], .2, i % 2 ? .3 : -.3));
  voice(air(), 9 * BEAT, .7, .36, { send: .6, attack: .01, through: filter("lowpass", 260) });
  // The reader in the shop says no, and later yes.
  const beep = (t, f, long = .11) => voice(wave("square", t, f), t, long, .06, { send: .25, attack: .002, pan: .35, through: filter("lowpass", 2600) });
  beep(18 * BEAT, 392); beep(18.6 * BEAT, 392, .2); wind(T.line, .5, .06, 500, 2400);
  SHOTS.slice(1).forEach((s, i) => touch(s.at, [900, 1500, 2600, 620][i], .14)); for (let i = 0; i < 3; i++) touch(T.list + i * BEAT * .75 + .02, 700 - 90 * i, .12, -.4);
  press(T.click); for (let k = 0; k < 9; k++) touch(T.mend + k * .035, 900 + 240 * k, .06, -.6 + k * .15, .02);
  CUTS.filter(([, , o]) => o?.whole).forEach(([t]) => { for (let k = 0; k < 7; k++) touch(t + .03 + k * .025, 900 + 260 * k, .035, .8 - k * .25, .02); }); beep(36.1 * BEAT, 988, .09); beep(36.45 * BEAT, 1319, .2);

  // The crack goes home, and somebody skates on.
  wind(T.back, 3.2, .05, 300, 560); for (let i = 0; i < 9; i++) voice(air(), T.close + .04 + i * .042, .012, .06 + i * .012, { pan: .8 - i * .19, send: .3, through: filter("bandpass", 2600 - 160 * i, 2) });
  for (let i = 0; i < 6; i++) wind(T.whole + .1 + i * .4, .34, .018, 1800, 2600);
  full.gain.setValueAtTime(1.7, T.end - .4); full.gain.linearRampToValueAtTime(0, T.end);
});
