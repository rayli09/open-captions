// ---- The sound: the number, made audible. ----
// One tone is as high as the line is wrong, and as loud as that is changing, so going down the
// bowl is heard as well.
stage.score((sound, voice) => {
  const PER = sound.sampleRate, out = sound.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 3; { const full = sound.createGain(); full.gain.value = 1.2; out.connect(full).connect(sound.destination); } voice.connect(out);
  const pitch = (w) => 130 * 2 ** (2.6 * Math.sqrt(w / TOP)), at = (t) => { const { m, b } = now(t); return wrong(m, b); };
  const times = range(0, stage.duration, Math.round(stage.duration * 120)), live = (t) => t > on.one && t < on.nobody;
  const loud = times.map((t) => live(t) ? Math.min(.05, .05 * Math.sqrt(Math.abs(at(t + .02) - at(t - .02)) / .04 / 25)) : 0).map((_, i, all) => range(-6, 6, 12).reduce((sum, k) => sum + (all[i + k] ?? 0), 0) / 13);
  for (const [times_, share] of [[1, 1], [2, .35], [3, .12]]) { const tone = sound.createOscillator(), gain = sound.createGain(); tone.frequency.setValueCurveAtTime(times.map((t) => pitch(at(t)) * times_), 0, stage.duration - .01); gain.gain.setValueCurveAtTime(loud.map((v) => v * share), 0, stage.duration - .01); tone.connect(gain).connect(out); tone.start(); }
  const pluck = (t, w, level = .1, long = .5) => [[1, 1], [2.76, .3], [5.4, .1]].forEach(([k, share]) => { const tone = sound.createOscillator(), gain = sound.createGain(); tone.frequency.value = pitch(w) * 2 * k; gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(level * share, t + .003); gain.gain.setTargetAtTime(0, t + .003, long / 4 / k); tone.connect(gain).connect(out); tone.start(t); tone.stop(t + long * 2); });
  X.forEach((x, i) => { const r = Y[i] - START.m * x - START.b; pluck(landing(i) + .05, 3 + 2 * i, .06); pluck(on.square - .1 + i * .08, r * r * 3.2, .05); pluck(POUR[i] + FLOW - .1, r * r * 3.2, .07); });
  pluck(on.one + .3, wrong(START.m, START.b), .12, .9); STEPS.forEach((t, i) => WALK[i + 1] && pluck(t + STRIDE(i) * .6, wrong(WALK[i + 1].m, WALK[i + 1].b), .1 * .92 ** i, .8)); DOWN.forEach((t, i) => pluck(t + .16, TOP * .6 * SHORTER ** (1.6 * i), .1 * .85 ** i, .9));
});
