// ---------------------------------------------------------------- the sound

// La Cucaracha (tune/make.py writes it out). Everything that falls, lands, blinks or shuts is made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, main = audio.createDynamicsCompressor(); main.threshold.value = -7; main.knee.value = 4; main.ratio.value = 14; main.attack.value = .002; main.release.value = .1; const last = audio.createGain(); last.gain.value = .8; main.connect(last).connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/cucaracha.mp3")).arrayBuffer()); loud.gain.value = .76; tune.connect(loud).connect(main); tune.start(0);
  let seed = 733; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp((x - 960) / 1100, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 960, to = f) { const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 960, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const pop = (t, x, f = 520, vol = .26) => { tone(t, f * .55, f, .1, vol, x); rasp(t, .05, 1400, .8, vol * .5, x); }, whoosh = (t, x = 960, vol = .2) => rasp(t - .06, .22, 400, .8, vol, x, 2600), thud = (t, x, f = 130, vol = .7) => { tone(t, f, f * .36, .2, vol, x); rasp(t, .09, 500, .7, vol * .8, x, 160); };
  thud(.13, 960, 110, .9); pop(b(1.4), 960, 420);
  for (let d = 0; d < 7; d++) { whoosh(b(4 + 4 * d), 1300); pop(b(6 + 4 * d), 1200, 380 + 40 * d); }
  const slurp = (t, vol = .3) => rasp(t, .3, 700, 6, vol, 1300, 2600); slurp(b(7)); slurp(b(70)); slurp(b(86.6), .24);
  { const t = b(18), o = audio.createOscillator(), v = audio.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(420, t + .28); v.gain.setValueAtTime(.16, t); v.gain.linearRampToValueAtTime(.0004, t + .36); o.connect(v).connect(pan(1250)); o.start(t); o.stop(t + .4); } // a party horn, alone
  for (let i = 0; i < 3; i++) tone(b(22) + i * .22, 900 - 90 * i, 700, .14, .1, 1240, "triangle"); // the sign creaks
  for (let i = 0; i < 2; i++) { rasp(b(26) + i * .42, .3, 180, 3, .5, 1300, 90); } tone(b(31), 420, 250, .4, .2, 1300, "triangle");
  LANDS.forEach((t, i) => { thud(t, 1200 + 260 * (i % 2), 150 - 4 * i, .8); rasp(t - .18, .18, 2400, 1, .14, 1300, 900); }); pop(LATE, 1330, 1300, .3); tone(LATE + .13, 150, 88, .3, .5, 1330, "triangle");
  for (const [a, d] of STOPS) whoosh(a + .08, 1300, .26); for (let n = 0; n < 3; n++) pop(b(53 + n * .3), 960, 500 + 120 * n); for (let n = 0; n < 2; n++) pop(b(56 + n * .35), 1000, 400 + 90 * n); pop(b(58.9), 960, 620);
  rasp(b(61), .16, 900, 1.2, .5, 960, 500); thud(b(61.25), 960, 190, .9); for (let i = 0; i < 5; i++) tone(b(63.6) + i * .11, 700 + 40 * (i % 2), 760, .05, .12, 100 + i * 60, "triangle");
  whoosh(CALM); pop(b(68.35), 1330, 700, .3); for (let q = 0; q < 8; q++) whoosh(b(75 + q / 2), 960, .12); whoosh(b(79), 960, .3);
  thud(CARD, 960, 90, 1); thud(b(83) + .16, 1395, 170, .6);
});
