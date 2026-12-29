// Three square waves and a hiss, as in the old machines.
stage.score(async (audio, voice) => {
  const main = audio.createGain(); main.connect(audio.destination); voice.connect(audio.destination);
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const beep = (at, m, long, loud, to = m, type = "square") => { if (at < 0) return; const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(hz(m), at); if (to !== m) o.frequency.exponentialRampToValueAtTime(hz(to), at + long); g.gain.setValueAtTime(loud, at); g.gain.setValueAtTime(loud, at + long * .7); g.gain.linearRampToValueAtTime(0, at + long); o.connect(g).connect(main); o.start(at); o.stop(at + long); };
  // The tune: slow and minor in the wood, quick while walking, then upside down once everybody is mad.
  const A = [57, 64, 60, 64, 57, 64, 60, 64, 53, 60, 57, 60, 55, 62, 59, 62], B = [69, 0, 72, 71, 0, 69, 0, 64, 65, 0, 69, 67, 0, 71, 0, 74], at = (s, f) => stage.cue(s, f), walk = at("only walk", 16), sort = at("Please, will", 20), mad = at("All mad people", 23);
  for (let n = 0, t = 0; t < stage.duration - .8; n++) { const quick = t > walk && t < sort - .2, step = quick ? .11 : .2, i = n % 16; beep(t, A[i] - 12, step * .8, .018, A[i] - 12, "triangle"); beep(t, A[t > mad ? 15 - i : i], step * .5, .006); if (B[i] && Math.floor(n / 16) % 2) beep(t, (t > mad ? 141 - B[i] : B[i]) + (t > mad ? 0 : 0), step * .9, .0075); t += step; }
  for (const w of stage.words) for (let k = 0; k < Math.min(3, w.text.length / 3); k++) beep(w.start + k * .045, 88 + (k + w.text.length) % 3, .02, .007);
  const care = at("I don't much care", 8); for (let k = 0; k < 3; k++) beep(care + k * .31, 79 + k * 2, .06, .02);
  [72, 76, 79, 84].forEach((m, k) => beep(at("So long as", 14) + .75 + k * .07, m, .09, .022));
  beep(.1, 50, .35, .02, 74); for (let k = 0; k < 8; k++) beep(at("get to", 3) - 1.1 + k * .13, 70 + k % 2 * 5, .05, .014);
  [60, 59, 58, 57].forEach((m, k) => beep(mad + k * .09, m, .12, .02)); for (let k = 0; k < 6; k++) beep(at("But I", 25) + 1.2 + k * .2, 81, .04, .016);
  const you = at("you're mad", 31); [72, 76, 79, 76, 79, 84].forEach((m, k) => beep(you + .15 + k * .075, m, .08, .022)); beep(you + 1, 84, .7, .014, 48);
});
