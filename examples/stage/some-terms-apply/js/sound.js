// ---------------------------------------------------------------- the sound
// The tune is cut to the film already (assets/sounds/band.mp3): it stops for a beat before the title, and again
// while the last line is typed. What the picture does is made here, sample by sample, and stays below the tuba.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(24 * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1), TAU = Math.PI * 2;
  let last = 11; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), b = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < b; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const bell = (t, note, loud, pan = 0, tail = .5) => { const f = 440 * 2 ** ((note - 69) / 12) * TAU; add(t, tail, pan, (s) => loud * Math.min(1, s * 900) * Math.exp(-s * 5 / tail) * (Math.sin(f * s) + .35 * Math.sin(2.76 * f * s) * Math.exp(-s * 20) + .15 * Math.sin(5.4 * f * s) * Math.exp(-s * 40))); };
  const tap = (t, loud, bright, pan = 0) => { let a = 0; add(t, .05, pan, (s) => { a += (noise() - a) * bright; return a * loud * Math.exp(-s * 130); }); };
  const air = (t, seconds, loud, from, to) => { let a = 0, b = 0; add(t, seconds, 0, (s) => { const p = s / seconds, k = from * (to / from) ** p; a += (noise() - a) * k; b += (a - b) * k; return (a - b) * 2 * loud * p * p; }); };
  const thump = (t, loud) => { let q = 0; add(t, .5, 0, (s) => { q += TAU * (44 + 90 * Math.exp(-s * 28)) / RATE; return Math.sin(q) * loud * Math.exp(-s * 9); }); };
  bell(3, 88, .16, .5); bell(3.03, 95, .08, .5); // the asterisk arrives
  air(4.5, 1, .5, .01, .5); thump(CUT.title, .7); thump(CUT.app, .4); thump(CUT.count, .4); thump(CUT.end, .7);
  tap(CUT.app + 1.38, .7, .5, .5); tap(CUT.app + 1.46, .4, .7, .5); [0, 1, 2].forEach((i) => { bell(10 + i / 2, [83, 81, 76][i], .16, -.3); tap(10 + i / 2, .5, .3, -.3); });
  for (let i = 0; i < 20; i++) tap(13 + i * .05, .22, .8, .5); bell(14, 88, .13, -.4); thump(15, .4); air(15.3, .3, .12, .1, .5); bell(15.5, 83, .16, 0); // the small print pours out, and one line is found
  [...SNOW[1]].forEach((_, i) => tap(CUT.snow + .75 + i * .083, .6, .45, .2)); // typing
  for (let i = 0; i < 34; i++) bell(17.4 + i * .1, [88, 91, 95, 100, 103][Math.floor(FLAKES[i].x * 5)], .022 + .02 * FLAKES[i].far, FLAKES[i].x * 1.8 - .9, .7); // snow
  bell(23, 88, .16, .5); bell(23.03, 95, .09, .5);
  const play = (buffer, loud) => { const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = buffer; g.gain.value = loud; s.connect(g).connect(lid); s.start(0); }, lid = audio.createDynamicsCompressor(), up = audio.createGain(), soft = audio.createWaveShaper();
  Object.assign(lid.threshold, { value: -20 }); lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .12; up.gain.value = 1.15; soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, y = Math.abs(x); return Math.sign(x) * (y < .6 ? y : .6 + .25 * Math.tanh((y - .6) / .25)); }); lid.connect(up).connect(soft).connect(audio.destination); play(band, .8); play(made, .8);
});
