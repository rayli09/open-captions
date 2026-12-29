// The label maker: a wheel that ticks and a trigger that bites, over a slow walking bass and a far typewriter.
stage.score(async (audio, voice) => {
  const main = audio.createGain(); main.connect(audio.destination); voice.connect(audio.destination);
  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate), d = noise.getChannelData(0); let seed = 7; for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1; }
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const hiss = (at, long, freq, loud, q = 1) => { const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = noise; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(.0001, at + long); s.connect(f).connect(g).connect(main); s.start(at, (at * 7) % .5, long); };
  const tone = (at, a, b, long, loud, type = "triangle") => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(a, at); o.frequency.exponentialRampToValueAtTime(b, at + long); g.gain.setValueAtTime(loud, at); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g).connect(main); o.start(at); o.stop(at + long); };
  for (const w of stage.words) { const n = w.text.length, long = Math.min(.22, w.end - w.start); for (let k = 0; k < n; k += 2) hiss(w.start - .03 + k / n * long, .02, 3100, .09, 4); hiss(w.start + long, .05, 1500, .13, 2); tone(w.start + long, 210, 90, .06, .07); }
  let from = 0; for (const [cue] of LABELS) { from = stage.cue(cue, from) + .01; }
  for (const [s] of SHOTS.slice(1)) { hiss(s, .09, 700, .16); tone(s, 120, 50, .16, .16); }
  const walk = [43, 46, 48, 49, 50, 53, 50, 48, 43, 41, 38, 41, 43, 50, 46, 45]; for (let n = 0, t = 0; t < 28.4; n++, t += .46) { const f = hz(walk[n % 16]); tone(t, f * 1.01, f, .42, .09); if (n % 2) hiss(t, .05, 6500, .022, 1); if (n % 4 === 3) hiss(t + .31, .04, 6500, .014, 1); }
  for (let i = 0, t = 4; t < 28; i++, t += .13 + (i * .37 % 1) * .16) if (i % 9 < 6) hiss(t, .025, 2300 + i % 3 * 300, .012, 3); for (const b of [6.05, 12.45, 18.05, 27.65]) tone(b, 2100, 2090, .9, .014, "sine");
  const [a, b] = DRAWERS; for (let i = 0; i < 12; i++) hiss(a + i * (b - a) / 13, .05, 1300 + i * 90, .09, 2); for (let i = 0; i < 9; i++) tone(24 + i * .17, 170, 70, .09, .12);
});
