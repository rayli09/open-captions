// ---------------------------------------------------------------- the sound

// A pen on paper while it is only a drawing, a ruler's ticks while it is a plan, and somebody who whistles at work: half as loud
// until the thing is real.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12), out = audio.createDynamicsCompressor(), full = audio.createGain();
  out.threshold.value = -14; out.ratio.value = 3; out.attack.value = .006; out.release.value = .18; full.gain.value = 2.05; const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.knee.value = 3; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .09; out.connect(full).connect(lid).connect(audio.destination);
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
  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  const slide = (t, up = 1) => { wind(t - .2, .42, .075, 500, 2600 * up); };

  const slap = (t, d = 1) => { voice(air(), t, .035, .26, { send: .2, through: filter("lowpass", 2600 * d) }); voice(wave("sine", t, 190 * d, 90 * d, .05), t, .10, .26, { send: .1 }); };
  // the pen: a scratch as long as the line, rougher in the middle
  const scratch = (t, long, high = 1) => { const n = air(), f = filter("bandpass", 2300 * high, .9), v = audio.createGain(); f.frequency.setValueAtTime(1700 * high, t); f.frequency.linearRampToValueAtTime(3300 * high, t + long * .6); f.frequency.linearRampToValueAtTime(2100 * high, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.12, t + .02); v.gain.linearRampToValueAtTime(.07, t + long * .7); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .02); voice(wave("sine", t, 240, 150, .03), t, .04, .10, { send: .05 }); };
  const bark = (t, high = 1) => { const o = audio.createOscillator(); o.type = "sawtooth"; o.frequency.setValueAtTime(300 * high, t); o.frequency.exponentialRampToValueAtTime(560 * high, t + .04); o.frequency.exponentialRampToValueAtTime(230 * high, t + .15); voice(o, t, .13, .42, { attack: .006, send: .3, through: filter("bandpass", 950 * high, 1.6) }); voice(air(), t, .06, .10, { send: .2, through: filter("bandpass", 1500, 1) }); };
  const B = .4, rise = (t, long) => wind(t, long, .11, 260, 3400);

  ACTS.forEach((act) => {
    const thing = THINGS[act.thing], n = thing.parts({}).filter((p) => p.pen !== "none").length, long = act.plan - act.from - .4;
    for (let i = 0; i < n; i++) { const t = act.from + .15 + i / n * .97 * long; scratch(t, long / n * .84, .85 + (i * 7 % 5) * .09); }

    slap(act.plan, .8); wind(act.plan + .05, 1.4, .05, 500, 1500); for (let i = 0; act.plan + i * B / 2 < act.real - .05; i++) { const t = act.plan + i * B / 2; tick(t, i % 2 ? .7 : 1.5); }
    thing.notes.forEach((_, i) => { const t = act.plan + 1.0 + i * .17; for (let j = 0; j < 5; j++) tick(t + .12 + j * .035, .4); });
    rise(act.real, RISE); wind(act.dive + .02, .66, .20, 300, 3600);
  });
  { const t = ACTS[0].real + RISE + .26; slide(t - .1, .8); land(t, .7); land(t + .13, 1.1); land(t + .24, 1.4); }
  { const t = ACTS[1].on; click(t, 1.1); for (const d of [.07, .13]) tick(t + d, 1.6); for (const f of [120, 240, 360]) voice(wave("sine", t + .13, f), t + .13, 1.5, .014, { attack: .05 }); [76, 81, 84, 88, 93].forEach((n, i) => bell(t + .14 + i * .045, hz(n), .035, i * .2 - .4)); }
  { const t = ACTS[2].real + RISE; bark(t + .42); bark(t + .62, 1.12); for (let i = 0; i < 20; i++) { const p = t + .1 + i * .16; if (p < ACTS[2].dive - .2) voice(wave("sine", p, 330 + (i % 5) * 30, 190, .03), p, .05, .11, { pan: (i % 5) * .15 - .3, send: .15 }); } }
  // the app: drawn, found, asked, kept
  { for (const [a, l] of [[0, .45], [.24, .14], [.32, .14], [.40, .1], [.5, .14], [.58, .12], [.66, .12], [.74, .12], [.82, .2]]) scratch(T.app + a * 1.85, l, .9 + a * .3);
    slap(T.plan, .8); wind(T.plan + .05, .8, .08, 500, 2200); for (let i = 0; T.plan + i * B / 2 < T.real; i++) { tick(T.plan + i * B / 2, i % 2 ? .6 : 1.3); } click(T.keep);
    rise(T.real, RISE); click(T.press, .95); }
  { const t = T.press + .12; for (let i = 0; i < 9; i++) voice(wave("sine", t + .1 + i * .045, 900 + i * 70, 1700 + i * 60, .05), t + .1 + i * .045, .06, .05, { pan: random() - .5, send: .4 }); }
  // the name
  { const t = T.name; scratch(t + .15, .2); scratch(t + .36, .16, 1.1); scratch(t + .54, .16, .95); scratch(t + .72, .18, 1.15); rise(t + .95, .95); for (let i = 0; i < 9; i++) voice(wave("sine", t + 1.2 + i * .16, 330 + (i % 5) * 30, 190, .03), t + 1.2 + i * .16, .05, .10, { pan: .7 - i * .06, send: .15 }); bark(t + 3.35, 1.1); }

  // One finished track (assets/sounds/music.mp3): it holds its breath as the line rises, and is there in full when the thing is.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .5; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(2.05, T.end - .3); full.gain.linearRampToValueAtTime(0, T.end);
});
