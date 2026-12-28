// ---------------------------------------------------------------- the sound

// Mozart's Turkish March (tune/make.py writes it out). Everything that lands, beeps, pops or pulls a plug is made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, b = (x) => x * B, main = audio.createDynamicsCompressor(); main.threshold.value = -7; main.knee.value = 4; main.ratio.value = 14; main.attack.value = .002; main.release.value = .1; const last = audio.createGain(); last.gain.value = .66; main.connect(last).connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/march.mp3")).arrayBuffer()); loud.gain.value = .8; tune.connect(loud).connect(main); tune.start(0);
  let seed = 73; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp(x, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 0, to = f) { t = Math.max(0, t); const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 0, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const thud = (t, vol = .6, f = 130, x = 0) => { tone(t, f, f * .36, .2, vol, x); rasp(t, .09, 500, .7, vol * .8, x, 160); };
  const blip = (t, x = -.2) => { tone(t, 520, 780, .09, .2, x); rasp(t, .03, 2600, 2, .16, x); }, flip = (t) => { rasp(t, .16, 900, .8, .26, 0, 3200); tone(t + .07, 880, 1320, .16, .2); }, whip = (t) => rasp(t - .12, .3, 420, .7, .36, 0, 2600), click = (t, vol = .5) => { rasp(t, .02, 3200, 3, vol); rasp(t + .012, .03, 1300, 3, vol * .8); };
  for (const [i, p] of PLACES.entries()) { blip(b(p.from + (i ? .12 : 1.75))); if (i) whip(b(p.from)); }
  for (const [i] of ORDER.entries()) { const t = LIT + i * VISIT; if (i) whip(b(t)); click(b(t + .7), .4); flip(b(t + .64)); } whip(b(ALL)); whip(b(ALL + .4));
  tone(b(3.2), 1500, 260, b(.8), .16, 0, "triangle"); thud(b(4), 1.1, 90); rasp(b(4), .35, 1800, .7, .5, 0, 300); for (let i = 0; i < 9; i++) rasp(b(4.6 + i * .15), .03, 700, 2, .5, i * .08);
  for (let i = 0; i < 6; i++) { tone(b(7.25 + i * .5), 1020, 1018, b(.24), .16, .3 * Math.sin(i * 2), "square"); }
  tone(b(11.9), 300, 900, .1, .2, -.3); tone(b(13.35), 240, 620, b(.4), .24, 0, "triangle"); rasp(b(14), .05, 2400, .5, 1.6, .3); thud(b(14), 1.2, 170, .3); rasp(b(14), .4, 5200, .6, .4, .3, 1500); thud(b(14.55), .5, 120, .3);
  for (const [i, t] of [18, 19, 20].entries()) { rasp(b(t - .4), .12, 500, 1, .2, -.4 + i * .3, 1200); tone(b(t), 300 + 120 * i, 180 + 80 * i, .25, .4, -.3 + i * .3, "triangle"); thud(b(t + .42), .4, 120); } thud(b(20.82), .9, 210, .2); tone(b(20.82), 660, 330, .3, .3, .2, "triangle");
  for (const t of [21.5, 21.9, 22.5]) rasp(b(t), .07, 900, 1.5, .4, -.2); tone(b(23), 230, 560, b(.4), .24, 0, "triangle"); thud(b(23.5), .6, 120, .4); tone(b(23.8), 700, 900, .08, .16, .2); tone(b(24.1), 900, 1200, .1, .18, .2);
  for (let i = 0; i < 26; i++) tone(b(26 + i * .15) + toss() * .03, 260 + 300 * toss(), 700 + 500 * toss(), .06, .14, .1 + toss() * .5); tone(b(28.5), 260, 170, .22, .28, -.5, "triangle");
  tone(b(31.9), 220, 1300, b(1.6), .2, .3, "triangle"); for (let i = 0; i < 5; i++) rasp(b(33.6 + i * .28), .09, 600, 1, .26, .5, 1100);
  for (const t of [36.5, 37.25, 38, 38.55]) rasp(b(t), .14, 340, 4, .7, -.3, 700); click(b(39), 1.4); thud(b(39), .9, 80); tone(b(39), 120, 40, .5, .3, 0, "sawtooth");
  for (const t of [.95, 1.3, 2.9]) click(b(DARK + t), .1); for (const t of [1.55, 1.85, 2.15]) thud(b(DARK + t), .35, 150); tone(b(42.25), 440, 880, .12, .1); tone(b(43.1), 260, 640, b(.7), .2, 0, "triangle"); click(b(43.88), 1.2); thud(b(44), .8, 90);
  for (let i = 0; i < 6; i++) tone(b(CARD - .25 + i * .07), 300 + 60 * i, 200 + 40 * i, .1, .16, -.4 + i * .16, "triangle"); tone(b(CARD + 1.05), 1500, 420, b(.8), .12, 0, "triangle"); thud(b(CARD + 1.9), .8, 160); tone(b(CARD + 1.92), 520, 780, .16, .2); for (const t of [2.4, 3]) blip(b(CARD + t));
  for (let i = 0; i < 17; i++) if (i !== 3 && i !== 6 && i !== 11) click(b(LAST + .05 + i * .048), .22); click(b(LAST + 1.55), .1); rasp(b(LAST + 2.5), .4, 700, .5, .9, 0, 2600); thud(b(LAST + 2.5), 1.1, 80); tone(b(LAST + 3.2), 420, 300, .14, .16, .4, "triangle");
});
