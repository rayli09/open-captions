// ---------------------------------------------------------------- the sound

// Bach's Badinerie, resized (tune/make.py writes it out). Everything that opens, folds, lands or rings is made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, main = audio.createDynamicsCompressor(); main.threshold.value = -7; main.knee.value = 4; main.ratio.value = 14; main.attack.value = .002; main.release.value = .1; const last = audio.createGain(); last.gain.value = .63; main.connect(last).connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/badinerie.mp3")).arrayBuffer()); loud.gain.value = .86; tune.connect(loud).connect(main); tune.start(0);
  let seed = 41; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp((x - 960) / 1100, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 960, to = f) { t = Math.max(0, t); const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 960, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const thud = (t, x = 960, f = 130, vol = .6) => { tone(t, f, f * .36, .2, vol, x); rasp(t, .09, 500, .7, vol * .8, x, 160); };
  /** An accordion of paper: a row of quick clicks that rises. */
  const zip = (t, vol = .2, x = 960, up = 1) => { for (let i = 0; i < 9; i++) rasp(t + .06 + i * .013, .03, (900 + 330 * i) * up, 3, vol * (.6 + i * .06), x); };
  const stretch = (t, vol = .12, x = 960) => tone(t, 170, 420, .2, vol, x, "triangle"), bell = (t, f, vol = .2, x = 960) => { tone(t, f, f, .5, vol, x); tone(t, f * 2.76, f * 2.76, .22, vol * .35, x); };
  zip(0, .34); thud(.3, 960, 110, .7); zip(b(1), .16, 300); zip(b(2), .16, 1600); rasp(BLANKS, .3, 500, .8, .3, 960, 3200); zip(BLANKS, .3);
  for (const A of ASKS) { zip(b(A.at), .16); A.shows.forEach((_, i) => { const t = b(A.at + 2 + i * 1.5); thud(t, 960, 120, .4); stretch(t + .02); }); }
  const at = (n, i, u = 0) => b(ASKS[n].at + 2 + 1.5 * i + u);
  tone(at(0, 0, .5), 420, 415, .16, .12, 700, "square"); tone(at(0, 0, .5), 530, 524, .16, .1, 700, "square"); // the car
  for (let i = 0; i < 12; i++) tone(at(0, 1) + i * .045, 92, 88, .05, .14, 500 + 30 * i, "sawtooth"); rasp(at(0, 3), .55, 1100, .5, .3, 960, 1500); thud(at(0, 3, .45), 900, 220, .5);
  bell(at(1, 3, .82), 1175, .3); bell(at(1, 3, .82) + .12, 880, .22); thud(at(2, 0, .75), 1000, 90, .9); rasp(at(2, 1), .3, 4200, 1.4, .3, 1200, 1800); bell(at(2, 2, .3), 1760, .2); for (const u of [.9, .98]) rasp(at(2, 3, u), .02, 2600, 2, .7, 800);
  bell(at(3, 0, .5), 2093, .22, 1500); rasp(at(3, 1, .1), .05, 3400, 3, .6); rasp(at(3, 2), .45, 260, .6, .7, 960, 500); thud(at(3, 3), 960, 88, 1); thud(at(3, 3, .5), 960, 88, .9); thud(at(3, 3, 1), 960, 88, .9);
  rasp(at(4, 0), .55, 900, .5, .34, 1500, 420); for (let i = 0; i < 22; i++) rasp(at(4, 1) + toss() * .55, .02, 2600 + 3000 * toss(), 4, .3, 300 + 1300 * toss()); rasp(at(4, 3), .5, 700, 1.6, .3, 700, 1500);
  rasp(ALL - .05, .35, 400, .8, .4, 960, 3600); zip(ALL, .26); for (let i = 0; i < 41; i++) tone(WALL + i * .021, 300 + 22 * i, 420 + 26 * i, .05, .09, 200 + (i * 631) % 1500, "triangle"); zip(WALL + b(2), .26);
  zip(STOP + b(.3), .3, 1200); for (const u of [2, 2.5, 3]) zip(STOP + b(u), .22, 1200); tone(STOP + b(4.6), 240, 190, .16, .1, 500, "triangle"); // the flamingo says nothing
  thud(YES - .02, 960, 84, 1); zip(YES - .05, .3); zip(CARD, .3); thud(CARD + b(1.2), 1000, 170, .4); zip(CARD + b(2), .16); tone(CARD + b(7.2), 130, 390, .5, .22, 1400, "triangle"); rasp(CARD + b(8.4), .6, 900, 1.2, .2, 500, 420);
});
