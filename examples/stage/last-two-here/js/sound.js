// ---- The sound: a closing tune for two. There are as many beats between them as there are seats. ----
stage.score((sound) => {
  const RATE = sound.sampleRate, out = sound.createDynamicsCompressor(), full = sound.createGain(), hall = sound.createConvolver(), wet = sound.createGain(), house = sound.createBiquadFilter();
  out.threshold.value = -20; out.ratio.value = 3; out.attack.value = .01; out.release.value = .25; full.gain.value = 1.5; out.connect(full).connect(sound.destination); hall.connect(wet).connect(out); wet.gain.value = .55;
  house.type = "lowpass"; house.frequency.value = 5200; house.connect(out);                         // loudspeakers behind a screen
  let last = 23; const random = () => (last = last * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const noise = sound.createBuffer(1, RATE * 4, RATE); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; }
  const tail = sound.createBuffer(2, RATE * 2.6, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((random() * 2 - 1) * Math.exp(-i / RATE / .62) - low) * .32; d[i] = low * .11; } } hall.buffer = tail;
  const wave = (parts) => { const re = new Float32Array(parts.length + 1), im = new Float32Array(parts.length + 1); parts.forEach((p, i) => { im[i + 1] = p; }); return sound.createPeriodicWave(re, im); };
  const REED = wave([1, .04, .55, .05, .28, .04, .12, .02, .05]), FLUTE = wave([1, .34, .10, .05, .02]), STRING = wave([1, .5, .34, .22, .16, .1, .08, .05, .03]), KEY = wave([1, .45, .16, .10, .04, .02]);
  function voice(t, shape, n, long, loud, { pan = 0, attack = .06, release = .2, send = .5, sway = .004, into = house } = {}) {
    const o = sound.createOscillator(), g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(), w = sound.createOscillator(), wg = sound.createGain();
    o.setPeriodicWave(shape); o.frequency.value = hz(n); w.frequency.value = 5.1; wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(hz(n) * sway, t + Math.min(.6, long)); w.connect(wg).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + attack); g.gain.setTargetAtTime(loud * .72, t + attack, .25); g.gain.setTargetAtTime(0, t + long, release / 2.5); p.pan.value = pan; e.gain.value = send;
    o.connect(g).connect(p); p.connect(into); p.connect(e).connect(hall); for (const x of [o, w]) { x.start(t); x.stop(t + long + release * 3); }
  }
  const key = (t, n, loud, pan = 0) => { const o = sound.createOscillator(), g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(); o.setPeriodicWave(KEY); o.frequency.value = hz(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.setTargetAtTime(0, t + .01, .5); p.pan.value = pan; e.gain.value = .4; o.connect(g).connect(p); p.connect(house); p.connect(e).connect(hall); o.start(t); o.stop(t + 2.4); };
  const rub = (t, long, loud, f = 1800, pan = 0, q = .8, attack = .05) => { const b = sound.createBufferSource(), g = sound.createGain(), h = sound.createBiquadFilter(), p = sound.createStereoPanner(), e = sound.createGain(); b.buffer = noise; b.loop = true; h.type = "bandpass"; h.frequency.value = f; h.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + attack); g.gain.setTargetAtTime(0, t + attack, long / 3); p.pan.value = clamp(pan, -1, 1); e.gain.value = .35; b.connect(h).connect(g).connect(p); p.connect(out); p.connect(e).connect(hall); b.start(Math.max(0, t), random() * 3); b.stop(t + long * 2 + .1); };
  const thud = (t, loud, f = 95, pan = 0) => { const o = sound.createOscillator(), g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .09); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.setTargetAtTime(0, t + .01, .05); p.pan.value = clamp(pan, -1, 1); e.gain.value = .5; o.connect(g).connect(p); p.connect(out); p.connect(e).connect(hall); o.start(t); o.stop(t + .5); };

  // The room, all the way through.
  { const b = sound.createBufferSource(), h = sound.createBiquadFilter(), g = sound.createGain(); b.buffer = noise; b.loop = true; h.type = "lowpass"; h.frequency.value = 190; g.gain.value = .055; b.connect(h).connect(g).connect(out); b.start(0); b.stop(stage.duration); }

  // The tune: notes and lengths in beats, over four bars of four; five notes that never quarrel, however far apart.
  const BEAT = .5, START = BEGIN - .4, TUNE = [[72, 1.5], [74, .5], [77, 2], [76.99, 0], [79, 1], [77, 1], [74, 2], [72, 1.5], [69, .5], [72, 1], [74, 1], [67, 3], [69, 1], [65, 1.5], [67, .5], [69, 1], [72, 1], [74, 1], [77, 1], [79, 2], [81, 1.5], [79, .5], [77, 1], [74, 1], [77, 4]].filter(([, l]) => l);
  const notes = []; { let b = 0; for (let turn = 0; turn < 5; turn++) for (const [n, l] of TUNE) { notes.push([b, n, l]); b += l; } }
  const CHORDS = [[41, 57, 60, 65], [38, 57, 62, 65], [46, 58, 62, 65], [43, 58, 62, 67], [36, 55, 60, 67], [41, 57, 60, 65], [46, 58, 62, 65], [36, 58, 64, 67], [41, 57, 60, 65]];
  const counts = ROLL.filter((l) => l.left === "Seats between them").map(when), apartAt = (t) => 4 - counts.slice(1).filter((c) => t >= c - .3).length;
  const HOLD = when(asks) - .1, AGAIN = CUE.answers[0] - .15, LAST = OUT - 1.6;
  const tune = (from, to, start, his, hers) => notes.forEach(([b, n, l]) => { const t = start + b * BEAT; if (t >= from && t < to) his(t, n, Math.min(l * BEAT, to - t)); for (const d of [apartAt(t)]) { const u = t + d * BEAT; if (hers && u >= from && u < to) hers(u, n, Math.min(l * BEAT, to - u), d); } });
  const clarinet = (t, n, long) => voice(t, REED, n - 12, long * .92, .085, { pan: -.42, attack: .05 }), flute = (t, n, long, d) => voice(t, FLUTE, n + (d ? 0 : 0), long * .92, .085, { pan: .42, attack: .07, sway: .006 });
  const under = (from, to, start) => { for (let bar = 0; ; bar++) { const t = start + bar * 4 * BEAT; if (t >= to) break; if (t < from) continue; const [low, ...rest] = CHORDS[bar % 8]; key(t, low, .16, -.1); [1, 2, 3].forEach((k) => { if (t + k * BEAT < to) rest.forEach((n) => key(t + k * BEAT + (n - 60) * .0012, n, .036, .1)); }); rest.forEach((n, i) => voice(t, STRING, n, Math.min(4 * BEAT, to - t), .016, { attack: .5, release: .7, pan: (i - 1) * .5 })); } };
  key(.5, 41, .16); [57, 60, 65, 69].forEach((n, i) => { key(.5 + i * .05, n, .07); voice(.5, STRING, n, 1.9, .022, { attack: .2, release: .8 }); });
  under(START, HOLD, START); tune(START, HOLD, START, clarinet, flute);
  under(AGAIN, LAST, AGAIN); tune(AGAIN, LAST, AGAIN, clarinet, (t, n, long) => voice(t, FLUTE, n, long * .92, .10, { pan: .1, attack: .07, sway: .006 }));
  key(LAST, 41, .16); [53, 57, 60, 65, 72, 77].forEach((n, i) => { key(LAST + i * .07, n, .06); voice(LAST, STRING, n, 1.5, .016, { attack: .1, release: 1 }); });
  // Behind the credits, one more word.
  [[0, 72], [.25, 74], [.5, 77]].forEach(([d, n]) => key(CARD + 1.5 + d, n, .10, .1));

  // The seats: getting up, a seat that folds, steps, the door.
  OTHERS.forEach(([x, row, at, way], i) => { const pan = x / 3.2; rub(at, .5, .06, 1500, pan); thud(at + .55, .22, 120, pan); rub(at + .55, .05, .10, 700, pan, 1); for (let k = 0; k < 7; k++) thud(at + 1.0 + k * .46 + random() * .05, .07 * (1 - k / 9), 70 + random() * 20, pan + way * k * .16); });
  for (let i = 0; i < 26; i++) rub(c0 - .6 + random() * 3.6, .12 + random() * .2, .010 + random() * .012, 380 + random() * 500, random() * 1.6 - .8, 3, .04);   // people who say something quietly
  for (const t of [r0 + 2.4, r0 + 3.6]) { rub(t, .7, .07, 420, -.9, .7, .25); thud(t + .75, .34, 62, -.9); }
  const hopping = (t, a, b) => { rub(t, .45, .07, 1500, a); thud(t + .3, .16, 120, a); for (let k = 0; k < 2; k++) thud(t + .62 + k * .3, .09, 80, mix(a, b, .3 + k * .5)); rub(t + 1.35, .4, .07, 1100, b); thud(t + 1.5, .22, 78, b); };
  hopping(CUE["he moves"][0], -.6, -.4); hopping(CUE["she moves"][0], .6, .4); hopping(CUE["he moves"][1], -.4, -.15); rub(CUE.answers[0], .5, .09, 2200, .2); hopping(CUE.answers[0] + .5, .4, .15);
  for (const [from, n] of [[CUE.offers[0], 5], [CUE.shares[0] + .9, 13]]) for (let k = 0; k < n; k++) rub(from + k * .16 + random() * .1, .03, .05 + random() * .05, 3200 + random() * 2600, -.2 + random() * .2, 1.6, .004);
  // The house lights, one after the other.
  for (const [d, l] of [[0, .3], [.32, .2], [.7, .16]]) { thud(HOUSE + d, l, 170, d * 1.4 - .6); rub(HOUSE + d, .03, l * .5, 2600, d * 1.4 - .6, 1, .002); }
});
