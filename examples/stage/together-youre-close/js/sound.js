// ---------------------------------------------------------------- the sound

// Everybody hums a note, and nobody hits it. When the drawings move together the voices do too, and where they meet is the
// chord. The pens scratch for as long as they draw.
stage.score((audio) => {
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
  const key = (t, n, loud = .1, long = 1.5, pan = (n - 66) / 40) => { const f = hz(n); for (const [k, a, l] of [[1, 1, 1], [2.001, .32, .6], [3.004, .12, .35], [4.01, .05, .2]]) voice(wave("sine", t, f * k), t, long * l, loud * a, { pan, attack: .006, send: .4 }); voice(air(), t, .02, loud * .22, { pan, send: .1, through: filter("bandpass", 420, 1.2) }); };
  const bass = (t, n, long, loud = .15) => { voice(wave("sine", t, hz(n)), t, long, loud, { attack: .012, send: .08 }); voice(wave("triangle", t, hz(n)), t, long * .7, loud * .25, { attack: .012, send: .05 }); };
  const click = (t, deep = 1) => { voice(air(), t, .012, .30, { send: .1, through: filter("bandpass", 2300 * deep, 1.4) }); voice(wave("sine", t, 210 * deep, 95 * deep, .05), t, .09, .30, { send: .08 }); voice(air(), t + .085, .009, .12, { send: .1, through: filter("bandpass", 3200 * deep, 1.6) }); };
  const bell = (t, f, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1.6], [2.76, .5, .8], [5.4, .25, .4]]) voice(wave("sine", t, f * k), t, l, loud * a, { pan, send: .5, attack: .001 }); };
  const wind = (t, long, loud, from, till, kind = "bandpass") => { const n = air(), f = filter(kind, from, .8), v = audio.createGain(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .35); v.gain.linearRampToValueAtTime(0, t + long); n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long + .05); };

  const pluck = (t, n, loud = .16, pan = 0, long = .34) => { const f = hz(n); voice(wave("triangle", t, f * 1.01, f, .02), t, long, loud, { pan, send: .24, attack: .002 }); voice(wave("sine", t, f * 4), t, .07, loud * .3, { pan, attack: .001 }); voice(air(), t, .012, loud * .4, { pan, send: .1, through: filter("bandpass", 1700, 1.5) }); };
  const kick = (t, loud = .5) => { voice(wave("sine", t, 150, 42, .1), t, .3, loud, { send: .06, attack: .002 }); voice(air(), t, .012, loud * .3, { through: filter("lowpass", 1800) }); };
  const snare = (t, loud = .3) => { voice(air(), t, .13, loud, { send: .3, through: filter("bandpass", 2100, .6) }); voice(wave("triangle", t, 230, 150, .05), t, .1, loud * .7, { send: .1 }); };
  const hat = (t, loud = .05, long = .04) => voice(air(), t, long, loud, { pan: .25, send: .1, through: filter("highpass", 7000) });
  const stab = (t, notes, loud = .055, long = .16) => { for (const n of notes) for (const d of [-.05, .05]) voice(wave("sawtooth", t, hz(n + d)), t, long, loud, { attack: .004, send: .3, pan: d * 8, through: filter("lowpass", 2300, 1) }); };
  const spread = (n, f) => { for (let i = 0; i < n; i++) f(i, i / n); };
  const wood = (t, n, loud = .13, pan = (n - 70) / 30, long = .42) => { const f = hz(n); voice(wave("sine", t, f), t, long, loud, { pan, attack: .002, send: .22 }); voice(wave("sine", t, f * 3.93), t, long * .28, loud * .34, { pan, attack: .001, send: .12 }); voice(air(), t, .010, loud * .45, { pan, send: .08, through: filter("bandpass", 1500, 1.4) }); };
  const brush = (t, loud = .07) => voice(air(), t, .09, loud, { pan: .2, send: .2, attack: .008, through: filter("bandpass", 4200, .7) });
  const tick = (t, l = 1) => { voice(air(), t, .010, .15 * l, { pan: random() * .3 - .15, send: .08, through: filter("bandpass", 2000 + random() * 900, 1.3) }); voice(wave("sine", t, 270, 140, .02), t, .03, .07 * l, { send: .05 }); };
  const land = (t, deep = 1) => { voice(wave("sine", t, 165 * deep, 62 * deep, .07), t, .16, .36, { attack: .002, send: .1 }); voice(air(), t, .02, .13, { send: .1, through: filter("lowpass", 1300) }); };
  const scratch = (t, long, loud = .10, pan = .3, high = 2600) => { const n = air(), f = filter("bandpass", high, 1.1), v = audio.createGain(), side = audio.createStereoPanner(); side.pan.value = pan; v.gain.setValueAtTime(0, t); for (let k = 0; k * .055 < long; k++) { const at = t + k * .055; v.gain.linearRampToValueAtTime(loud * (.45 + random() * .75), at + .027); f.frequency.linearRampToValueAtTime(high * (.8 + random() * .45), at + .027); } v.gain.linearRampToValueAtTime(0, t + long + .03); n.connect(f).connect(v).connect(side).connect(out); n.start(t); n.stop(t + long + .06); };
  // One person, humming: a reed behind a hand.
  const hum = (t, n, long, loud = .07, pan = 0) => { const f = hz(n), o = wave("sawtooth", t, f * .97, f, .06), w = audio.createOscillator(), d = audio.createGain(); w.frequency.value = 5.4 + random(); d.gain.value = f * .008; w.connect(d).connect(o.frequency); w.start(t); w.stop(t + long * 2 + .1); voice(o, t, long, loud, { pan, attack: .05, send: .35, through: filter("lowpass", 760, 1.2) }); };
  // The crowd: they come in anywhere, get louder, and slide until they agree.
  const choir = (from, till, notes, loud = .034, many = 26) => { for (let i = 0; i < many; i++) { const goal = notes[i % notes.length], t = from + (till - from) * .8 * (i / many) ** .7, o = audio.createOscillator(), low = filter("lowpass", 900, .8), v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); o.type = "sawtooth"; const f = o.frequency, wrong = goal + (random() - .5) * 11; f.setValueAtTime(hz(wrong), t); for (let k = 1; t + k * .3 < till; k++) f.linearRampToValueAtTime(hz(wrong + (random() - .5) * 1.6), t + k * .3); f.setValueAtTime(hz(wrong), till); f.exponentialRampToValueAtTime(hz(goal + (random() - .5) * .08), till + .48); low.frequency.setValueAtTime(700, t); low.frequency.linearRampToValueAtTime(1700, till + .45); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud * .7, t + .25); v.gain.linearRampToValueAtTime(loud, till + .4); v.gain.setTargetAtTime(0, till + .55, .28); side.pan.value = random() * 1.6 - .8; echo.gain.value = .4; o.connect(low).connect(v).connect(side); side.connect(out); side.connect(echo).connect(room); o.start(t); o.stop(till + 2.4); } };
  const meet = (t, root, notes, loud = .085) => { kick(t, .42); bass(t, root, 1.7, .2); notes.forEach((n, i) => { key(t + i * .012, n, loud, 2.2, (i / notes.length - .5) * .9); wood(t + i * .012, n + 12, loud * .5, (i / notes.length - .5) * .9, .7); }); voice(air(), t, .05, .16, { send: .25, through: filter("lowpass", 1500) }); };
  const turn = (t) => { wind(t - .02, .5, .13, 900, 3600); voice(air(), t + .44, .05, .06, { send: .2, through: filter("lowpass", 900) }); };
  // A small walk under what has been found.
  const stroll = (from, till, chords) => { const beat = .26; for (let i = 0; from + i * beat < till - .02; i++) { const t = from + i * beat, c = chords[Math.floor(i / 4) % chords.length]; if (i % 4 === 0) { bass(t, c[0], .34, .17); kick(t, .22); } else if (i % 4 === 2) { bass(t, c[0] + 7, .26, .12); voice(air(), t, .05, .09, { send: .2, through: filter("bandpass", 1900, .8) }); } wood(t, c[1 + (i * 2) % (c.length - 1)] + (i % 8 > 5 ? 12 : 0), .075, i % 2 ? .35 : -.35); brush(t + beat / 2, .035); } };
  const G = [43, 59, 62, 67, 71], C = [48, 60, 64, 67, 72], D = [50, 57, 62, 66, 69], E = [40, 59, 64, 67, 71];

  // A circle.
  scratch(.12, 1.2, .16, .35, 2300); hum(.35, 58.4, .8, .085, .3); scratch(1.3, .66, .17, .4, 1500); hum(1.35, 63.7, .5, .075, -.2); scratch(1.95, .56, .15, .3, 2800); hum(2.0, 60.6, .45, .075, .1);
  for (let i = 0; i < 60; i++) { const p = (i / 60) ** .52; scratch(T.pile + (T.avg - T.pile - .5) * p, .14, .030 + .02 * p, random() * 1.2 - .5, 1500 + random() * 2200); }
  choir(T.pile, T.avg, [55, 59, 62, 67, 71, 74]); wind(T.avg, .46, .09, 500, 2200); meet(T.avg + .46, 43, [55, 62, 67, 71, 74]); stroll(T.ever + .22, T.bike + .3, [G, C]);
  // A bicycle.
  turn(T.bike); scratch(T.bike + .4, 1.05, .15, .35, 2300); hum(T.bike + .55, 57.4, .7, .08, .3); scratch(T.bike + 1.2, .8, .16, .4, 1500); hum(T.bike + 1.3, 65.6, .5, .075, -.2); scratch(T.bike + 1.75, .7, .14, .3, 2800); hum(T.bike + 1.85, 61.5, .5, .075, .1);
  for (let i = 0; i < 54; i++) { const p = (i / 54) ** .52; scratch(T.bpile + (T.bavg - T.bpile - .5) * p, .14, .030 + .02 * p, random() * 1.2 - .5, 1500 + random() * 2200); }
  choir(T.bpile, T.bavg, [52, 55, 60, 64, 67, 72]); wind(T.bavg, .46, .09, 500, 2200); meet(T.bavg + .46, 48, [55, 60, 64, 67, 72]);
  for (const d of [0, .13]) for (const k of [0, .035, .07]) bell(T.ride - .38 + d * 2 + k, 2093, .05, .3); for (let i = 0; i < 16; i++) tick(T.ride + .1 + 1.0 * (i / 16) ** .6, .5 - i * .02); wind(T.ride + .1, .9, .08, 400, 1700);
  // A jar.
  turn(T.jar); voice(air(), T.jar + .36, .04, .2, { through: filter("lowpass", 700) }); for (let i = 0; i < 16; i++) tick(T.jar + .37 + random() * .3, .55); wind(T.jar + .7, .6, .03, 1200, 3000);
  GUESSES.slice(0, 14).forEach((n, i) => pluck(T.jar + .75 + i * .085, 55 + Math.round(Math.log2(n / 90) * 7), .12, i % 2 ? .4 : -.4, .22));
  GUESSES.forEach((n, i) => { const t = i < 14 ? T.rain - .15 + i * .02 + .42 : T.rain + (i - 14) / 104 + .42, note = 60 + [0, 2, 4, 7, 9][Math.abs(n) % 5] + 12 * Math.min(2, Math.floor(n / 500)); wood(t, note, .034, clamp(n / 900 - .8, -.8, .8), .2); });
  choir(T.rain + .3, T.javg, [50, 57, 62, 66, 69], .022, 14); wind(T.javg, .46, .08, 500, 2200); meet(T.javg + .46, 50, [57, 62, 66, 69, 74]); land(T.count + .03); bell(T.count + .06, 1568, .10, .4); stroll(T.count + .3, T.app, [D]);
  // The app.
  turn(T.app); stroll(T.app + .4, T.gather, [G, C]); TEAM.forEach((p, i) => pluck(T.app + .8 + i * .15, 62 + Math.round((p.day - 60) / 7), .10, i / 5 - .7, .3)); choir(T.gather - .5, T.gather, [57, 60, 62, 66, 69], .020, 12); wind(T.gather, .5, .08, 500, 2200); meet(T.gather + .55, 50, [57, 62, 66, 69, 72], .07); pluck(T.live, 74, .15, .3, .4); pluck(T.live + .11, 79, .15, .4, .6); stroll(T.live + .25, T.name, [D]);
  // The name.
  turn(T.name); for (let i = 0; i < 40; i++) scratch(T.name + .06 + .7 * (i / 40) ** .8, .12, .035, i / 20 - 1, 1500 + random() * 2200); choir(T.name, T.name + .66, [55, 59, 62, 66, 67, 71, 74, 79], .036, 30); meet(T.name + 1.13, 43, [55, 62, 66, 67, 71, 74, 79], .08); wood(T.name + 1.75, 79, .08); wood(T.name + 2.0, 83, .08); wood(T.name + 2.25, 86, .08);
  // One more question.
  turn(T.coda); "How long is this film".split(" ").forEach((_, i) => pluck(T.coda + .22 + i * .075, [62, 64, 67, 69, 74][i], .10, 0, .2)); SAID.forEach((_, i) => hum(T.coda + .55 + i * .085, 56 + [3, 8, 1, 11, 5, 14, 9, 2][i] + random(), .16, .07, i / 5 - .7)); wind(T.answer - .35, .36, .08, 500, 2200);
  meet(T.answer, 48, [60, 64, 67, 72], .07); "give or take one".split(" ").forEach((_, i) => { const t = T.answer + .42 + i * .2; if (i < 3) { pluck(t, [67, 69, 71][i], .15, 0, .2); tick(t, .6); } else meet(t, 43, [55, 62, 67, 71, 79], .085); });
  full.gain.setValueAtTime(1.7, T.end - .22); full.gain.linearRampToValueAtTime(0, T.end);
});
