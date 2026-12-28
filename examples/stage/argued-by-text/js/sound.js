// The song, when there is one. Until then a slow music box over held notes, so that the pace can be judged.
stage.score((audio, voice) => {
  if (stage.words.length) { voice.connect(audio.destination); return; }
  const END = stage.duration, all = audio.createGain(); all.gain.setValueAtTime(.5, 0); all.gain.setValueAtTime(.5, END - .35); all.gain.linearRampToValueAtTime(0, END); all.connect(audio.destination);
  const hum = (at, f, long, loud, kind) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = kind; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + long * .3); g.gain.linearRampToValueAtTime(0, at + long * 1.15); o.connect(g).connect(all); o.start(at); o.stop(at + long * 1.2); };
  const comb = (at, f, loud) => { for (const [k, much, fall] of [[1, 1, .9], [2.76, .28, .3], [5.4, .1, .12]]) { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * much, at + .004); g.gain.setTargetAtTime(0, at + .005, fall); o.connect(g).connect(all); o.start(at); o.stop(at + 4); } };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), BAR = 2.8, CHORDS = [[53, 69, 72, 76], [52, 67, 71, 74], [50, 65, 69, 72], [48, 64, 67, 72], [46, 65, 69, 74], [48, 64, 70, 72]];
  for (let bar = 0; bar * BAR < END; bar++) {
    const c = CHORDS[bar % CHORDS.length], at = bar * BAR;
    hum(at, hz(c[0]), BAR, .16, "triangle"); hum(at, hz(c[0] + 7), BAR, .07, "sine");
    [1, 2, 3, 2, 3, 1].forEach((k, i) => comb(at + i * BAR / 6 + .01 * (i % 2), hz(c[k] + (i === 4 ? 12 : 0)), .15 - .012 * i));
  }
});
