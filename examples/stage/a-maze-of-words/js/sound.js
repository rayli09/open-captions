// A garden: birds, gravel underfoot, a snip for each word that grows, and a small waltz for lost people.
stage.score(async (audio, voice) => {
  const main = audio.createGain(); main.connect(audio.destination); voice.connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), d = noise.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
  const hiss = (at, long, freq, loud, q = 1) => { const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(.0001, at + long); s.connect(f).connect(g).connect(main); s.start(at, (at * 7) % .5, long); };
  const note = (at, hz, long, loud, type = "triangle") => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = hz; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g).connect(main); o.start(at); o.stop(at + long); return o; };
  for (const w of stage.words) { hiss(w.start, .05, 3800, .05, 2); hiss(w.start + .06, .04, 5200, .035, 3); }
  for (let t = .1; t < stage.duration - 1; t += .31) hiss(t, .07, 900 + (t * 37 % 1) * 500, .014);
  for (let i = 0, t = .3; t < stage.duration - .5; i++, t += 1.7 + (i * .73 % 1) * 1.9) for (let k = 0; k < 2 + i % 3; k++) { const at = t + k * .13, o = note(at, 2600 + i % 4 * 300, .1, .012, "sine"); o.frequency.exponentialRampToValueAtTime(3500 + k * 200, at + .08); }
  // Plucked strings: the same eight bars always come back to where they began.
  const hz = (m) => 440 * 2 ** ((m - 69) / 12), bass = [48, 43, 48, 43, 45, 50, 43, 48], chord = [[64, 67], [65, 71], [64, 67], [65, 71], [64, 69], [66, 69], [65, 71], [64, 67]], tune = [[72, 76, 79], [77, 74, 71], [72, 76, 79], [81, 79, 77], [76, 72, 69], [74, 78, 81], [79, 77, 74], [72, 0, 0]];
  for (let n = 0, t = 0; t < stage.duration - 1.2; n++, t += .42) { const b = Math.floor(n / 3) % 8, k = n % 3; if (k === 0) note(t, hz(bass[b]), .5, .05); else chord[b].forEach((m) => note(t, hz(m), .22, .016)); if (tune[b][k]) note(t, hz(tune[b][k] + 12), .3, .018); }
});
