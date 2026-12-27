// ---------------------------------------------------------------- the sound

// A piano, as in the days of silent films, until something goes wrong, and then it is quiet. When the red key lands, the piano and
// the noises are heard the wrong way round.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, out = audio.createDynamicsCompressor(), full = audio.createGain();
  out.threshold.value = -14; out.ratio.value = 3; out.attack.value = .006; out.release.value = .18; full.gain.value = 1.72; const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.knee.value = 3; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .09; out.connect(full).connect(lid).connect(audio.destination);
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
  const spread = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };

  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };

  // the same noise, the wrong way round: it swells and is cut off
  const suck = (t, long, loud, from = 400, till = 3200) => { const n = air(), f = filter("bandpass", from, .7), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(loud, t + long * .97); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .02); };
  const slap = (t, d = 1) => { voice(air(), t, .035, .26, { send: .2, through: filter("lowpass", 2600 * d) }); voice(wave("sine", t, 190 * d, 90 * d, .05), t, .10, .26, { send: .1 }); };
  const type = (t, i = 0) => { voice(air(), t, .012, .26, { pan: (i % 7) / 12 - .25, send: .08, through: filter("bandpass", 1500 + (i * 37 % 5) * 170, 1.3) }); voice(wave("sine", t, 190 + (i * 53 % 7) * 9, 95, .03), t, .06, .22, { send: .06 }); voice(air(), t + .07, .008, .06, { through: filter("bandpass", 2900, 1.5) }); };
  const boing = (t, up = 1, long = .22) => { voice(wave("triangle", t, 170 * up, 430 * up, long), t, long, .13, { attack: .01, send: .2 }); voice(wave("sine", t, 340 * up, 860 * up, long), t, long * .8, .05, { attack: .01, send: .2 }); };
  const slam = (t, l = 1) => { voice(wave("sine", t, 180, 46, .09), t, .26, .55 * l, { attack: .001, send: .12 }); voice(air(), t, .03, .34 * l, { send: .15, through: filter("lowpass", 1900) }); voice(air(), t, .010, .30 * l, { send: .1, through: filter("bandpass", 2400, 1.2) }); voice(wave("triangle", t, 392), t, .3, .08 * l, { send: .4 }); };

  // the letter
  LETTER.forEach(([t], i) => type(t, i)); BACKS.forEach((t, i) => { slam(t, .55); suck(t + .02, .16, .10, 500, 2600); }); THANKS.forEach(([t], i) => type(t, i + 3));
  boing(T.up, .9, .24); click(T.up, .8); land(T.up + .30, 1.2); boing(T.up + .63, 1.2, .5); wind(T.up + .63, .5, .14, 400, 2600);
  const comes = (p, first) => { boing(p - first, .95, .3); };

  // the ice cream
  { const t = ICE.from, splat = t + 1.20, P = ICE.press; voice(wave("sine", t + .34, 900, 300, .42), t + .34, .4, .07, { attack: .08, send: .3 }); voice(wave("sine", t + .78, 1300, 260, .40), t + .78, .36, .07, { attack: .02, send: .3 });
    voice(air(), splat, .10, .55, { send: .2, through: filter("lowpass", 900) }); voice(wave("sine", splat, 210, 60, .10), splat, .16, .45, { send: .1 }); for (const d of [.05, .11, .19]) voice(wave("sine", splat + d, 300 + d * 900, 700 + d * 900, .04), splat + d, .05, .10);
    comes(P, 1.10); land(P - .62, 1); boing(P - .36, 1.15); slam(P); suck(P + .03, .52, .30); voice(wave("sine", P + .15, 260, 1300, .36), P + .15, .36, .06, { attack: .2 }); }
  // the mug
  { const t = CUP.from, hit = t + BREAK, P = CUP.press; { const n = air(), f = filter("lowpass", 260), v = audio.createGain(); v.gain.setValueAtTime(.45, t); v.gain.setValueAtTime(.45, t + TOUCH); v.gain.linearRampToValueAtTime(0, t + TOUCH + .25); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + 1); } bell(t + TOUCH, 1850, .10); voice(wave("sine", t + OVER, 1100, 380, .5), t + OVER, .42, .06, { attack: .03, send: .3 });
    voice(air(), hit, .16, .60, { send: .35, through: filter("highpass", 1500) }); voice(wave("sine", hit, 240, 70, .06), hit, .14, .45, { send: .1 }); spread(26, (i, p) => { const d = p * p * .75 + random() * .03; bell(hit + d, 1500 + random() * 3600, .062 * (1 - p * .75), random() * 1.4 - .6); }); voice(air(), hit + .03, .35, .14, { send: .2, through: filter("bandpass", 1100, .8) });
    comes(P, 1.10); land(P - .60, 1); boing(P - .36, 1.15); slam(P); suck(P + .03, .60, .34, 900, 5200); spread(22, (i, p) => bell(P + .10 + Math.sqrt(p) * .46, 1500 + random() * 3600, .02 + .045 * p, random() * 1.4 - .6)); bell(P + .66, 1850, .07); }
  // the dominoes
  { const t = ROW.from, P = ROW.press; boing(t + THUD - .6, .9, .35); slam(t + THUD, 1.0); const n = PATH.length;
    for (let i = 0; i < n; i += 2) { const p = i / n, a = t + THUD + .10 + p * WAVE; tick(a, .8); } slap(t + THUD + WAVE + .34, .9); land(P - .85, 1.1); boing(P - .42, 1.1, .3); slam(P); suck(P + .03, .62, .22, 700, 4200);
    const quickest = (u) => { let lo = 0, hi = 1.6; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; inside(ROW, P + m, 3.0, 3.6) > u ? lo = m : hi = m; } return lo; }; for (let i = 0; i < n; i += 3) { const p = i / n, a = P + quickest(THUD + .14 + p * WAVE); tick(a, .6); } }
  // the customers
  { const t = T.app, P = t + A.press, n = PEOPLE.length; for (let i = 0; i < n; i++) { const a = t + A.del + i * .06; tick(a, 1.2); if (i % 2 === 0) slap(a + .62, .8 + .03 * i); } wind(t + A.del, .9, .10, 2600, 300);
    for (let i = 0; i < 20; i++) tick(t + A.say + i / 34, .7); wind(t + A.panel - .24, .46, .22, 500, 2400); slap(t + A.panel + .22, .8); A.hops.forEach((d, i) => { boing(t + d - (i ? .26 : .44), .9 + i * .12, i ? .2 : .34); land(t + d, 1 + i * .15); }); boing(P - .46, 1.1, .32); slam(P, 1.1); suck(P + .03, .9, .30, 400, 3600);
    for (let i = 0; i < n; i++) { const a = P + .10 + i * .055 + .46; click(a, 1.2); } }
  // the name
  { const t = T.name, S = t + 1.62; for (let i = 0; i < 9; i++) type(t + .08 + (i + 1) / 15, i); boing(S - 1.05, .95, .3); land(S - .55, 1); boing(S - .34, 1.15); slam(S, 1.1); suck(S + .02, .28, .2); for (let i = 0; i < 3; i++) { type(S + .08 * (i + 1), i); type(S + .40 + (i + .9) * .10, i + 4); }
    const E = t + 2.35; for (let i = 0; i < 34; i++) if (i % 2) tick(E + i / 40, .5); const Z = t + 3.55; land(Z, 1.2); boing(Z - .3, 1.2, .24); }

  // One finished track (assets/sounds/music.mp3): what the piano played before each accident is heard backwards while it is undone.
  const music = audio.createBufferSource(), loud = audio.createGain(); music.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/music.mp3")).arrayBuffer()); loud.gain.value = .9; music.connect(loud).connect(out); music.start(0);
  full.gain.setValueAtTime(1.72, T.end - .4); full.gain.linearRampToValueAtTime(0, T.end - .02);
});
