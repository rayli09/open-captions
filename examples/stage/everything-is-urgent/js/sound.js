// ---------------------------------------------------------------- the sound

// "Ragga K Hyperaccordion" by Frank Nora, then "Ukulele Song" by Rafael Krux (both FreePD, public domain), fitted to 160 beats a minute.
// Everything small is made here: keys, the flaps of the wall, pops, a bell that panics, and three ticks.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, main = audio.createDynamicsCompressor(); main.threshold.value = -6; main.knee.value = 4; main.ratio.value = 16; main.attack.value = .002; main.release.value = .1; main.connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/accordion-then-ukulele.mp3")).arrayBuffer()); loud.gain.value = 1.15; tune.connect(loud).connect(main); tune.start(0);
  let seed = 811; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp((x - 960) / 1100, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 960, to = f) { const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 960, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const key = (t, x, vol = .24) => { rasp(t, .022, 2300 + toss() * 1700, 1.6, vol, x); tone(t, 230 + toss() * 60, 150, .035, vol * .5, x); };
  const pop = (t, x, f = 520, vol = .34) => { tone(t, f * .55, f, .1, vol, x); rasp(t, .05, 1400, .8, vol * .5, x); };
  const bell = (t, f, vol = .13, x = 960, long = .5) => { tone(t, f, f, long, vol, x, "triangle"); tone(t, f * 2.76, f * 2.75, long * .5, vol * .35, x); };

  LINES.forEach(([at, words], i) => { if (!i) return; [...words].forEach((c, j) => { if (c !== " ") key(at + j * .034, 560 + j * 26); }); rasp(at - .2, .17, 3200, 1.2, .12, 700, 1500); });
  for (let i = 0; i < 7; i++) { key(b(i * 2), 1200, .4); tone(b(i * 2), 180, 60, .12, .5); }
  // the wall turns over like the flaps of an old departure board, from the knob outwards
  TURNS.slice(1).forEach((q, i) => { const x = q.x || knob(q.at), never = q.colour === BLUE; for (let n = 0; n < (never ? 90 : 56); n++) { const d = Math.sqrt(toss()) * (never ? 1500 : 1250), side = toss() < .5 ? -1 : 1; rasp(q.at + d / 3400 + toss() * .12, .014 + toss() * .016, 1500 + toss() * 2600, 2.2, .2 * (1 - d / 2600), x + side * d * .8); } if (i) bell(q.at, [523, 587, 659, 698, 784, 392][i - 1], .12, x); if (never) { tone(q.at, 150, 42, .5, 1); rasp(q.at, .7, 900, .6, .3, 1300, 220); } });
  for (const p of PICKS) { pop(p.at, p.x, p.calm ? 420 : 640, p.calm ? .3 : .42); if (!p.calm) rasp(p.at + b(3.4), .1, 900, 1, .12, p.x, 400); }
  for (let i = 0; i < 9; i++) { bell(b(1.5) + i * .052, i % 2 ? 1780 : 1510, .07, 420, .09); }
  for (const s of [0, .42]) for (let i = 0; i < 7; i++) bell(b(10) + s + i * .045, i % 2 ? 980 : 1230, .06, 760, .08);
  pop(PICKED, 1650, 360); tone(DROP + .1, 300, 120, .13, .7, 460); rasp(DROP + .1, .05, 1800, 1, .3, 460);
  for (const at of PRESS) { key(at, 1200, .5); key(at + .07, 1200, .3); }
  rasp(ZOOM + .1, 1.3, 260, .7, .34, 960, 2400); for (let i = 0; i < 60; i++) rasp(ZOOM + .45 + Math.sqrt(toss()) * .9, .012, 2500 + toss() * 3500, 2.5, .07, toss() * 1920);
  GLOW.forEach((at, i) => { bell(at, [659, 784, 988][i], .26, [560, 1370, 1130][i], .7); tone(at, 160, 60, .14, .5); });
  for (let i = 0; i < 80; i++) { const d = i / 80; tone(CLEAR + d * .42 + toss() * .03, 300 + d * 900 + toss() * 200, 700 + d * 1400, .035, .06, 960 + (toss() - .5) * 2200 * d); } tone(CLEAR, 130, 45, .3, .8);
  for (let i = 0; i < 8; i++) pop(b(70.4) + i * .026, 500 + i * 130, 300 + i * 40, .12); LEFT.forEach((_, i) => pop(b(71.4) + i * .07, 540 + i * 420, 380, .2));
  DONE.forEach((at, i) => { bell(at, [784, 988, 1175][i], .24, 540 + i * 420, .8); tone(at, 420, 640, .07, .3, 540 + i * 420); rasp(at, .05, 2600, 1, .22, 540 + i * 420); });
  tone(b(77.2), 200, 98, .22, .4);
});
