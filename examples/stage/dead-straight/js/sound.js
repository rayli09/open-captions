// ---- The sound: ticks, a low string, paper, and a voice made of a buzz and three filters. ----
stage.score((sound) => {
  const PER = sound.sampleRate, all = sound.createDynamicsCompressor(); all.threshold.value = -14; all.ratio.value = 3; { const full = sound.createGain(); full.gain.value = 1.2; all.connect(full).connect(sound.destination); }
  const hiss = sound.createBuffer(1, PER * 2, PER); { const d = hiss.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; } }
  const level = (points) => { const g = sound.createGain(); g.gain.setValueAtTime(0, 0); points.forEach(([t, v], i) => i ? g.gain.linearRampToValueAtTime(v, t) : g.gain.setValueAtTime(v, t)); g.connect(all); return g; };
  const pluck = (t, note, loud, long, wave = "triangle") => { const o = sound.createOscillator(), g = sound.createGain(); o.type = wave; o.frequency.value = 440 * 2 ** ((note - 69) / 12); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.setTargetAtTime(0, t + .004, long / 4); o.connect(g).connect(all); o.start(t); o.stop(t + long * 2); };
  const rush = (t, long, from, to, loud, q = 1.2, shape = .5) => { const n = sound.createBufferSource(), f = sound.createBiquadFilter(); n.buffer = hiss; n.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); n.connect(f).connect(level([[t, 0], [t + long * shape, loud], [t + long, 0]])); n.start(t, t % 1.7); n.stop(t + long); };
  const tick = (t, loud = .10) => rush(t, .035, 6500, 5200, loud, 2, .04), knock = (t, loud = .5) => { rush(t, .05, 900, 320, loud * .8, 1.5, .05); pluck(t, 38, loud * .5, .12, "sine"); }, paper = (t, long) => rush(t, long, 2600, 4200, .07, .8);
  // "No": the mouth shut and humming, then open and round. The pitch is the curve on the screen.
  const no = (at, kind, loud = 1) => NOES[kind].says.forEach(([from, long, curve]) => { const t = at + from, o = sound.createOscillator(), end = t + long + .05, steps = 40, pitch = Float32Array.from({ length: steps }, (_, i) => 128 * 2 ** (curve(i / (steps - 1)) / 12)); o.type = "sawtooth"; o.frequency.setValueCurveAtTime(pitch, t, long); 
    const open = t + Math.min(.1, long * .28);
    for (const [shut, wide, round, a, b, q] of [[260, 520, 380, .9, 1, 5], [1100, 920, 720, .05, .62, 8], [2500, 2450, 2350, .02, .12, 10]]) { const f = sound.createBiquadFilter(); f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(shut, t); f.frequency.setValueAtTime(shut, open - .02); f.frequency.linearRampToValueAtTime(wide, open + .035); f.frequency.linearRampToValueAtTime(round, end);
      o.connect(f).connect(level([[t, 0], [t + .02, a * .55 * loud], [open - .02, a * .55 * loud], [open + .03, b * 1.1 * loud], [t + long * .7, b * .85 * loud], [end, 0]])); } o.start(t); o.stop(end); });
  SAID.forEach(({ at, kind }) => { knock(at - .03, .35); no(at, kind); });
  paper(.6, 1.1); paper(3, .9); SLIPS.forEach((at, i) => { const long = LASTS(i) / 4; paper(at, long - .01); paper(at + long + .01, long - .01); }); paper(AT.off + 1, .24); paper(AT.off + 1.26, .24);
  const low = [38, 0, 38, 41, 0, 45, 36, 0], bars = (from, to, loud, busy) => { for (let k = 0; from + k * .5 < to - .01; k++) { const t = from + k * .5; tick(t, k % 2 ? .10 * loud : .05 * loud); if (busy) tick(t + .25, .05 * loud); if (low[k % 8]) pluck(t, low[k % 8], .30 * loud, .5); if (busy && k % 2 === 0) knock(t, .28 * loud); } };
  bars(AT.card, AT.gaps, .9); bars(AT.gaps, AT.dial, .7); bars(AT.monday, AT.cards, 1, true); bars(AT.off, AT.night - .5, .6);
  for (const t of [...[0, 1, 2, 3, 4, 5].map(NEXT), ...SLIPS.slice(1, 5)]) { tick(t, .5); tick(t + .06, .35); tick(t + .12, .6); }
  for (const [t, note] of [[AT.card, 62], [AT.card + .5, 65], [AT.card + .75, 69], [AT.front + .5, 69], [AT.side + .5, 65], [AT.back + .5, 62], [AT.back + 1.25, 57], [AT.open + 1, 69], [AT.gaps + 1, 62], [AT.gaps + 2.25, 57], [AT.cards, 62], [AT.cards, 69], [AT.cards + .75, 57], [AT.cards + .75, 62]]) pluck(t, note, .13, 1.1);
  for (const t of [AT.side, AT.back, AT.again, AT.open, AT.shut, AT.shut + 1]) rush(t + .1, .8, 260, 420, .16, 1.4); knock(AT.shut + 1, .5); knock(AT.gaps, .4);
  // Each part has its note when it is named. Doubt has none.
  PARTS.forEach(([, many], i) => many && pluck(AT.open + 1 + Math.min(i, 7) * .125, [62, 65, 67, 69, 72, 74, 77, 0, 81][i], .10, .5)); EIGHTS.forEach(({ from }) => pluck(from, 86, .05, .16));
  knock(AT.night, .7);
});
