// ---------------------------------------------------------------- the sound

// A small kitchen tune on felt keys that gets up with the light, and the sounds of the shop on top.
// Everything hangs on the times in `T`.
stage.score((audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12), out = audio.createDynamicsCompressor(), full = audio.createGain();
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
  // A felt key: a soft body, a little wood, and overtones that die first.
  const key = (t, n, loud = .1, long = 1.5, pan = (n - 66) / 40) => { const f = hz(n); for (const [k, a, l] of [[1, 1, 1], [2.001, .32, .6], [3.004, .12, .35], [4.01, .05, .2]]) voice(wave("sine", t, f * k), t, long * l, loud * a, { pan, attack: .006, send: .4 }); voice(air(), t, .02, loud * .22, { pan, send: .1, through: filter("bandpass", 420, 1.2) }); };
  const bass = (t, n, long, loud = .15) => { voice(wave("sine", t, hz(n)), t, long, loud, { attack: .012, send: .08 }); voice(wave("triangle", t, hz(n)), t, long * .7, loud * .25, { attack: .012, send: .05 }); };
  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };

  // Night: the hum of the sign, and the time clicking back, a step for each ten minutes.
  { const o = wave("sawtooth", 0, 100), f = filter("lowpass", 260), v = audio.createGain(); v.gain.setValueAtTime(.022, 0); v.gain.setValueAtTime(.022, T.day); v.gain.linearRampToValueAtTime(0, T.day + .1); o.connect(f).connect(v).connect(out); o.start(0); o.stop(T.day + .2); click(T.day, .7); }
  click(T.drag, .8); for (let i = 0; i < 5; i++) { const u = (i + .5) / 5; let a = 0, b = 1; for (let k = 0; k < 20; k++) { const m = (a + b) / 2; m * m * m * (m * (6 * m - 15) + 10) < u ? a = m : b = m; } const t = T.drag + .1 + a * (T.drop - T.drag - .2); voice(air(), t, .012, .16, { send: .12, through: filter("bandpass", 1700 + i * 160, 2) }); key(t, [74, 73, 69, 66, 62][i], .07, .7); }
  // The oven: a tick, the gas catches, and it goes on burning low.
  voice(air(), T.oven - .09, .012, .2, { through: filter("highpass", 3000) }); voice(wave("sine", T.oven, 120, 38, .3), T.oven, .7, .5, { attack: .03 }); wind(T.oven, .9, .34, 900, 160, "lowpass"); wind(T.oven + .3, 3.6, .12, 240, 200, "lowpass");

  // The tune, 100 to the minute from the moment the sun comes in. D, then B minor, G, A.
  const beat = .6, from = T.second - beat * 3, bars = [[38, [66, 69, 74, 78]], [35, [66, 71, 74, 78]], [43, [67, 71, 74, 79]], [45, [64, 69, 73, 76]]];
  const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
  key(T.oven + .5, 62, .07, 2.6); key(T.oven + 1.1, 69, .06, 2.4);
  for (let t = from, n = 0; t < T.list + 2.7; t += beat / 2, n++) {
    const bar = Math.floor(n / 8), [low, chord] = bars[bar % 4], at = n % 8, loud = .062 * Math.min(1, .45 + n / 24) * (at % 2 ? .72 : 1), late = t > T.list + .9 ? .6 : 1;
    if (late === 1 || at % 2 === 0) key(t + (at % 2 ? .012 : 0), chord[pattern[at]], loud * late, 1.3);
    if (at === 0) bass(t, low, 1.9); if (at === 5 && late === 1) bass(t, low + 12, .6, .07);
    if (n > 6 && late === 1 && at % 4 === 2) voice(air(), t, .05, .045, { send: .15, pan: .2, through: filter("highpass", 5200) });
  }
  const tune = [[0, 81], [1.5, 78], [2, 79], [2.5, 81], [4, 83], [5.5, 81], [6.5, 78]]; for (const turn of [8, 16]) for (const [b, n] of tune) { const t = from + beat * (turn + b); if (t < T.list) key(t, n - (turn === 16 && b > 4 ? 2 : 0), .075, 1.8); }

  // The words come out of the wall: soft wood.
  for (const at of [T.second, T.third]) for (let i = 0; i < 5; i++) voice(wave("sine", at + .2 + i * .07, 330 + i * 24, 190), at + .2 + i * .07, .06, .07, { send: .25, pan: -.4 + i * .2 });
  click(T.pick); voice(air(), T.pick + .1, .1, .08, { through: filter("bandpass", 900, 1) });
  click(T.turn); wind(T.turn + .12, .55, .16, 500, 1500); voice(wave("triangle", T.turn + .62, 190, 120, .06), T.turn + .62, .12, .2, { pan: .5 }); voice(wave("triangle", T.turn + 1.02, 170, 110, .06), T.turn + 1.02, .1, .1, { pan: .5 }); bell(T.turn + .3, 1568, .055, .5); bell(T.turn + .52, 1319, .04, .5);
  click(T.ask); wind(T.sent - .05, .3, .1, 700, 2600); key(T.sent + .02, 81, .08, .7); for (let i = 0; i < 4; i++) voice(air(), T.types + .15 + i * .24, .01, .05, { pan: .3, through: filter("bandpass", 2600, 2) }); key(T.back, 78, .1, .9, .3); key(T.back + .11, 86, .11, 1.6, .3);

  // The page, and the lights going out like the breakers in the cellar.
  wind(T.list, .8, .14, 300, 1300); for (let i = 0; i < 4; i++) voice(wave("sine", T.last + i * .08, 420, 230), T.last + i * .08, .06, .06, { send: .2 });
  click(T.out); for (let i = 0; i < 5; i++) { const t = T.out + .3 + i * .22; voice(wave("sine", t, 150 - i * 12, 48, .06), t, .26, .42 + i * .03, { send: .7, pan: -.3 + i * .12 }); voice(air(), t, .018, .24, { send: .6, through: filter("bandpass", 1200 - i * 110, 1.2) }); }

  // The name.
  for (const [d, a] of [[0, .2], [.1, .12], [.19, .2]]) voice(air(), T.when + d, .014, a, { send: .5, through: filter("bandpass", 3400, 2) }); key(T.when + .19, 62, .12, 2.6); bass(T.when + .19, 38, 2);
  [66, 69, 71, 74, 78].forEach((n, i) => key(T.opens + .28 + i * .07, n, .075, 2.2)); bass(T.opens + .1, 43, 2.6, .17);
  key(T.say, 81, .1, 2.4); key(T.say + .3, 78, .085, 2.6); for (const n of [50, 57, 62, 66, 69]) key(T.say + .6, n, .075, 3.6); bass(T.say + .6, 38, 3.4, .19);
  full.gain.setValueAtTime(1.15, 29.2); full.gain.linearRampToValueAtTime(0, 30);
});
