// ---------------------------------------------------------------- the sound

// A café piano that gets up with the light, and the sounds of the shop on top. Everything hangs on the times in `T`.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, out = audio.createDynamicsCompressor(), full = audio.createGain();
  out.threshold.value = -14; out.ratio.value = 3; out.attack.value = .006; out.release.value = .18; full.gain.value = 1.15; out.connect(full).connect(audio.destination);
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

  // Night: the hum of the sign, and the time clicking back, a step for each ten minutes.
  { const o = wave("sawtooth", 0, 100), f = filter("lowpass", 260), v = audio.createGain(); v.gain.setValueAtTime(.022, 0); v.gain.setValueAtTime(.022, T.day); v.gain.linearRampToValueAtTime(0, T.day + .1); o.connect(f).connect(v).connect(out); o.start(0); o.stop(T.day + .2); click(T.day, .7); }
  click(T.drag, .8); for (let i = 0; i < 5; i++) { const u = (i + .5) / 5; let a = 0, b = 1; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; m * m * m * (m * (6 * m - 15) + 10) < u ? a = m : b = m; } const t = T.drag + .1 + a * (T.drop - T.drag - .2); voice(air(), t, .012, .16, { send: .12, through: filter("bandpass", 1700 + i * 160, 2) }); }
  // The oven: a tick, the gas catches, and it goes on burning low.
  voice(air(), T.oven - .09, .012, .2, { through: filter("highpass", 3000) }); voice(wave("sine", T.oven, 120, 38, .3), T.oven, .7, .5, { attack: .03 }); wind(T.oven, .9, .34, 900, 160, "lowpass"); wind(T.oven + .3, 3.6, .12, 240, 200, "lowpass");

  // The words come out of the wall: soft wood.
  for (const at of [T.second, T.third]) for (let i = 0; i < 5; i++) voice(wave("sine", at + .2 + i * .07, 330 + i * 24, 190), at + .2 + i * .07, .06, .07, { send: .25, pan: -.4 + i * .2 });
  click(T.pick); voice(air(), T.pick + .1, .1, .08, { through: filter("bandpass", 900, 1) });
  click(T.turn); wind(T.turn + .12, .55, .16, 500, 1500); voice(wave("triangle", T.turn + .62, 190, 120, .06), T.turn + .62, .12, .2, { pan: .5 }); voice(wave("triangle", T.turn + 1.02, 170, 110, .06), T.turn + 1.02, .1, .1, { pan: .5 }); bell(T.turn + .3, 1568, .055, .5); bell(T.turn + .52, 1319, .04, .5);
  click(T.ask); wind(T.sent - .05, .3, .1, 700, 2600); for (let i = 0; i < 4; i++) voice(air(), T.types + .15 + i * .24, .01, .05, { pan: .3, through: filter("bandpass", 2600, 2) });

  // The page, and the lights going out like the breakers in the cellar.
  wind(T.list, .8, .14, 300, 1300); for (let i = 0; i < 4; i++) voice(wave("sine", T.last + i * .08, 420, 230), T.last + i * .08, .06, .06, { send: .2 });
  click(T.out); for (let i = 0; i < 5; i++) { const t = T.out + .3 + i * .22; voice(wave("sine", t, 150 - i * 12, 48, .06), t, .26, .42 + i * .03, { send: .7, pan: -.3 + i * .12 }); voice(air(), t, .018, .24, { send: .6, through: filter("bandpass", 1200 - i * 110, 1.2) }); }

  // The name.
  for (const [d, a] of [[0, .2], [.1, .12], [.19, .2]]) voice(air(), T.when + d, .014, a, { send: .5, through: filter("bandpass", 3400, 2) });

  // One finished track (assets/sounds/music.mp3): in the next room while it is night, in here from the moment the sun comes in, until the lights go
  // out; its last chord comes with the last line.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.15, 29.2); full.gain.linearRampToValueAtTime(0, 30);
});
