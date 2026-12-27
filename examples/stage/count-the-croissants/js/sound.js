// ---------------------------------------------------------------- the sound

// Office music that wants you to feel at ease, at two and a half beats a second: plucked bass, vibraphone, brushes. Each
// room adds its own noise. When the question comes it stops, and only the clock goes on.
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
  // A felt key: a soft body, a little wood, and overtones that die first.
  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };

  const spread = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };
  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  // A cat, out of one buzz and two mouths.
  const meow = (t, long, high = 1, loud = .2) => { const o = audio.createOscillator(); o.type = "sawtooth"; const f = o.frequency; f.setValueAtTime(430 * high, t); f.linearRampToValueAtTime(640 * high, t + long * .28); f.linearRampToValueAtTime(560 * high, t + long * .6); f.linearRampToValueAtTime(350 * high, t + long);
    const v = audio.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .16); v.gain.setValueAtTime(loud, t + long * .55); v.gain.linearRampToValueAtTime(0, t + long); for (const [a, b, c, q, l] of [[420, 1050, 520, 5, 1], [1900, 1750, 1000, 7, .7], [2900, 2800, 2500, 8, .25]]) { const m = filter("bandpass", a, q), w = audio.createGain(); w.gain.value = l * 2; m.frequency.setValueAtTime(a, t); m.frequency.linearRampToValueAtTime(b, t + long * .4); m.frequency.linearRampToValueAtTime(c, t + long); o.connect(m).connect(w).connect(v); } v.connect(out); const e = audio.createGain(); e.gain.value = .35; v.connect(e).connect(room); o.start(t); o.stop(t + long + .02); };

  const slide = (t, up = 1) => { wind(t - .2, .42, .075, 500, 2600 * up); };
  // A felt pen on glass, twice round.
  const pen = (t, n = 1) => { for (let i = 0; i < 2; i++) voice(wave("sine", t + i * .11, 1500 * n + i * 190, 2100 * n + i * 220, .1), t + i * .11, .09, .022, { attack: .02, send: .2 }); voice(air(), t, .22, .13, { attack: .02, send: .15, through: filter("bandpass", 3400, 1.1) }); };
  const slap = (t, d = 1) => { voice(air(), t, .035, .26, { send: .2, through: filter("lowpass", 2600 * d) }); voice(wave("sine", t, 190 * d, 90 * d, .05), t, .10, .26, { send: .1 }); };
  const B = .4;
  // One finished track (assets/sounds/music.mp3): a small vintage dance band for as long as all is well. It stops for the question, comes back dragging
  // while the password is found seven times, runs again when the app does the work, and has the last word.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  slap(.12, .9);
  // what each room says
  bell(1.2, 2093, .06, -.1); bell(1.36, 2093, .05, -.1);
  wind(2.9, 1.3, .035, 3200, 5200); for (const t of [3.05, 4.02]) { voice(wave("sine", t, 420, 880, .05), t, .08, .12, { pan: .25, send: .2 }); land(t, 1.6); }
  for (const f of [100, 150, 200]) voice(wave("sawtooth", 4.45, f), 4.45, 1.4, .016, { attack: .1, through: filter("lowpass", 700) }); spread(11, (i) => voice(wave("sine", 4.5 + i * .13, [1318, 1760, 1568, 2093][i % 4]), 4.5 + i * .13, .03, .028, { pan: i % 2 ? .4 : -.4, send: .1 }));
  for (const t of [6.2, 7.0]) { voice(air(), t, .5, .085, { attack: .2, pan: -.3, through: filter("bandpass", 420, 3) }); voice(wave("sine", t + .42, 900, 1500, .22), t + .42, .2, .016, { attack: .05, pan: -.3 }); } spread(3, (i) => voice(wave("sine", 6.5 + i * .17, 260, 200, .06), 6.5 + i * .17, .07, .05, { pan: .5 }));
  spread(24, (i) => tick(7.75 + i * .058, .6)); meow(8.5, .42, 1.15, .09);
  spread(7, (i) => voice(wave("sine", 9.45 + i * .07, 420 + i * 60, 470 + i * 68, .06), 9.45 + i * .07, .06, .05, { pan: i * .08, send: .2 })); land(9.95, 1.4);
  { const o = wave("sawtooth", 10.7, 92, 70, 2.6), v = audio.createGain(), p = audio.createStereoPanner(), w = audio.createOscillator(), d = audio.createGain(); w.frequency.value = 23; d.gain.value = .035; w.connect(d).connect(v.gain); v.gain.setValueAtTime(0, 10.7); v.gain.linearRampToValueAtTime(.055, 11.8); v.gain.setValueAtTime(.055, T.stop - .05); v.gain.linearRampToValueAtTime(0, T.stop + .02); p.pan.setValueAtTime(-.8, 10.7); p.pan.linearRampToValueAtTime(.8, 13.3); o.connect(filter("lowpass", 900)).connect(v).connect(p).connect(out); o.start(10.7); o.stop(13.3); w.start(10.7); w.stop(13.25); d.gain.setValueAtTime(0, T.stop); }
  for (const t of [...T.rooms.slice(1), T.roof]) slide(t);
  // well done
  slap(T.stop + .15);
  // and
  slap(T.ask, .7); for (let i = 0; i < 4; i++) tick(T.ask + .4 + i * B, 1.5);
  // it was here, and here
  for (let k = 0; k < 7; k++) { const t = T.look + k * T.snap; slide(t + .1, 1.3); slap(t + .16, 1.1); pen(t + .16, 1 + k * .05); }
  slap(T.look + 6 * T.snap + .32, .7);
  wind(T.all, 1.1, .1, 2400, 300);
  // the app
  wind(T.app, .6, .06, 500, 1800); SPOTS.forEach((_, i) => { tick(T.app + .52 + i * .085, 1.2); });
  click(T.press - .02);
  wind(T.press + .14, .6, .10, 400, 2200); SPOTS.forEach((_, k) => { const t = T.press + .65 + k * .12; voice(wave("sine", t + .14, 900 + k * 90, 300 + k * 40, .06), t + .14, .07, .10, { pan: k / 6 - .5, send: .25 }); slap(t + .14, 1.2); });
  slap(T.press + 1.85);
  // night
  wind(T.name - .1, .8, .05, 1600, 400); spread(16, (i) => voice(wave("sine", T.name + .6 + i * .16, 4300), T.name + .6 + i * .16, .03, i % 4 < 2 ? .010 : 0, { pan: -.6 }));
  for (const [d, n] of [[0, 84], [.08, 88], [.16, 91]]) bell(T.ten - .5 + d, hz(n), .04, .3);
  full.gain.setValueAtTime(1.7, T.end - .35); full.gain.linearRampToValueAtTime(0, T.end);
});
