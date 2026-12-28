// The band is Boccherini's "Celebrated Minuet", played by Rafael Krux, from FreePD: its beginning, one dead stop where the buttons take over,
// and its real closing chord. The chimes, the pen, the paper, the switches and the seal are made here.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(48 * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let seed = 31; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(b, seconds, pan, f) { const t = timeAt(b), a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  // a drop of water that rises or falls
  const drop = (b, f, loud, up = 1, pan = 0) => { let p = 0; add(b, .16, pan, (s) => { p += TAU * f * (up > 0 ? 1 + 1.1 * Math.min(1, s / .07) : 2 - Math.min(1, s / .07)) / RATE; return Math.sin(p) * Math.exp(-s * 26) * Math.min(1, s * 400) * loud; }); };
  const tap = (b, loud = .5) => { add(b, .03, .2, (s) => (noise() * .7 + Math.sin(TAU * 1900 * s) * .5) * Math.exp(-s * 210) * loud); drop(b, 190, loud * .6, 1, .2); };
  const swish = (b, loud, len = .3) => { let a = 0, c = 0; add(b, len, 0, (s) => { const k = Math.sin(Math.PI * s / len); a += (noise() - a) * (.05 + .28 * k); c += (a - c) * .03; return (a - c) * k * k * loud; }); };
  const slide = (b, len, f0, f1, loud, wob = 0) => { let p = 0; add(b, len, 0, (s) => { const k = s / len; p += TAU * (f0 * (f1 / f0) ** k) * (1 + wob * Math.sin(s * 40)) / RATE; return (Math.sin(p) + .3 * Math.sin(2 * p)) * Math.sin(Math.PI * k) ** .7 * loud; }); };
  const bell = (b, f, loud, len = .7, pan = 0) => add(b, len, pan, (s) => (Math.sin(TAU * f * s) + .35 * Math.sin(TAU * f * 2.01 * s) * Math.exp(-s * 9)) * Math.exp(-s * 6 / len) * Math.min(1, s * 300) * loud);
  // somebody without words
  const mumble = (b, len, f, loud, rate = 7) => { let p = 0; add(b, len, 0, (s) => { const y = Math.abs(Math.sin(Math.PI * rate * s / 2 + .6)), pitch = f * (1 + .14 * Math.sin(s * 9) - .15 * s / len); p = (p + pitch / RATE) % 1; let v = 0; for (let h = 1; h < 14; h++) v += Math.sin(TAU * h * p) / h * Math.exp(-((((h * pitch) - 480 - 350 * y) / 300) ** 2)); return v * y * Math.min(1, s * 60, (len - s) * 30) * loud; }); };
  // the internet: a cheap chime that is always a little too loud, and gets higher each time
  const nag = (b, n, loud = .2, pan = 0) => [0, .12].forEach((d, i) => { const f = 660 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14][n % 9] / 12) * (i ? 1.5 : 1); add(b + d * 3.3, .22, pan, (s) => Math.sign(Math.sin(TAU * f * s)) * Math.exp(-s * 13) * loud * .55 + Math.sin(TAU * f * s) * Math.exp(-s * 9) * loud); });
  const thud = (b, loud) => { let p = 0; add(b, .3, 0, (s) => { p += TAU * (46 + 120 * Math.exp(-s * 40)) / RATE; return Math.sin(p) * Math.exp(-s * 13) * loud + noise() * Math.exp(-s * 120) * loud * .4; }); };
  const pen = (b, len, loud) => { let a = 0; const l = timeAt(b + len) - timeAt(b); add(b, l, 0, (s) => { a += (noise() - a) * .5; return (noise() - a) * Math.max(0, Math.sin(s * 23) * Math.sin(s * 7.3 + 1)) * Math.sin(Math.PI * s / l) * loud; }); };
  const paper = (b, loud) => swish(b, loud, .26);
  tap(2.7, .7); for (let i = 0; i < 13; i++) tap(3.2 + i * .162, .12); TILES.forEach((_, i) => nag(5.95 + i * 1.5, i * 2, .17, i * .4 - .4)); paper(11.5, 1); [17.85, 18.4, 18.95].forEach((b, i) => { thud(b, .5); });
  nag(23.4, 3, .14); TAPS.forEach((b, i) => { tap(b, .6); nag(b + .25, i, .15 + .012 * i, (i % 3 - 1) * .5); }); [32.1, 32.3, 32.5, 32.7].forEach((b, i) => { paper(b, .8); thud(b + 1, .22); });
  paper(37.2, 1); nag(38.4, 5, .16); for (let i = 0; i < 6; i++) tap(38.6 + i * .75, .28); PLEAS.forEach((_, i) => nag(45.7 + i * 1.45, i + 3, .18, i % 2 ? .4 : -.4)); swish(54.6, 1.3, .5); for (let i = 0; i < 5; i++) thud(57 + i * .22, .4);
  paper(60.3, 1); tap(63.1, .7); swish(63.4, .8, .5); pen(64.8, 2.6, .5); [1319, 1568, 2093].forEach((f, i) => bell(67.3 + i * .4, f, .09, 1.1, i * .4 - .4)); for (let i = 0; i < 3; i++) drop(78.8 + i * 1.1, 420 + 60 * i, .3);
  paper(83.4, 1); nag(84.7, 2, .2); tap(88.3, .8); swish(88.4, .8, .35); tap(91.6, 1); for (let i = 0; i < 150; i++) add(91.7 + 6.2 * (i / 150) ** .85, .012, Math.sin(i * 1.7) * .8, (s) => noise() * Math.exp(-s * 420) * .5); bell(97.6, 1047, .14, 1); bell(98, 1568, .12, 1.2);
  nag(101.8, 6, .2); nag(103.2, 8, .2); swish(105.2, .9, .3); thud(106.2, 1.2); slide(109, .9, 420, 110, .12); swish(110.8, .9, .45); swish(113.8, .5, .5); swish(116.4, .5, .5); mumble(119.6, .3, 190, .5, 3);
  for (let i = 0; i < 8; i++) { paper(125.5 + i * 1.5, .5); } swish(137.6, 1, .5); [0, 1, 2].forEach((i) => pen(139.4 + i * 1.15, .8, .25)); pen(145.4, 2.8, .5); thud(150.1, 1.3);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  const m = audio.createBufferSource(), v = audio.createGain(); m.buffer = band; v.gain.value = 1.15; m.connect(v).connect(lid); m.start(0);
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = made; g.gain.value = .42; s.connect(g).connect(lid); s.start(0);
});
