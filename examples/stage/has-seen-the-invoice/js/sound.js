// The band is Frank Nora's "House H The Builder" from FreePD at its own speed, 124 beats a minute. Its quiet bars fall on the question, and it comes back when the pages fill.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, at = (n) => n * BEAT, long = Math.ceil(at(83) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let seed = 31; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(b, seconds, pan, f) { const t = at(b), a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const pop = (b, f, loud, pan = 0) => { let p = 0; add(b, .14, pan, (s) => { p += TAU * f * (1 + 1.2 * Math.exp(-s * 60)) / RATE; return Math.sin(p) * Math.exp(-s * 34) * loud; }); };
  const key = (b, loud, pan = 0) => { const f = 1700 + 500 * noise(); add(b, .035, pan, (s) => (noise() * .8 + Math.sin(TAU * f * s) * .5) * Math.exp(-s * 190) * loud); };
  const click = (b, loud = .6) => { key(b, loud); pop(b, 240, loud * .7); key(b + .16, loud * .5); };
  const swish = (b, loud, len = .35) => { let a = 0, c = 0; add(b, len, 0, (s) => { const k = Math.sin(Math.PI * s / len); a += (noise() - a) * (.05 + .3 * k); c += (a - c) * .03; return (a - c) * k * k * loud; }); };
  const bell = (b, f, loud, len = .6, pan = 0) => add(b, len, pan, (s) => (Math.sin(TAU * f * s) + .4 * Math.sin(TAU * f * 2 * s) * Math.exp(-s * 9)) * Math.exp(-s * 6 / len) * loud);
  const pull = (b, beats, f0, f1, loud) => { const len = at(beats); let p = 0; add(b, len, 0, (s) => { const k = s / len; p += TAU * mix(f0, f1, k) / RATE; return Math.sin(p) * Math.sin(Math.PI * k) * loud; }); };
  click(.9); swish(1.1, 1, .6); pull(2, 1.5, 300, 900, .07); for (let i = 0; i < 8; i++) pop(3.35 + i * .06, 500 + i * 70, .2, i * .2 - .7); click(4.4, .4); swish(5.6, 1, .5); swish(6.5, .7); click(7.2);
  for (let i = 0; i < BIG.length; i++) if (BIG[i] !== " ") { pop(7.5 + i / 5, 120, .55, i * .12 - .6); key(7.5 + i / 5, .5, i * .12 - .6); }
  click(10.25, .4); swish(10.9, .7); click(12, .8); for (let i = 0; i < 3; i++) pop(12.05 + i * .18, 420 + 90 * i, .3, .2 * i); swish(12.3, .7);
  for (let i = 0; i < 3; i++) { swish(13.45 + i * .75, .45, .2); pop(13.62 + i * .72, 300 + i * 80, .5); }
  const count = (parts) => parts.join("").length; for (let i = 0; i < count(ASK); i++) key(16.2 + i / 9.5, .42, .3 * noise()); swish(19, 1, .5); for (let i = 0; i < 4; i++) bell(19.4 + i * .25, [988, 1175, 1480, 1976][i], .07);
  FILL.forEach((b, i) => { swish(b, .8, .4); pop(b + .5, 260 + i * 40, .5); for (let j = 0; j < 14; j++) key(b + 1.35 + j / 17, .1); bell(b + .9, [784, 988, 1175, 1568][i], .1); });
  add(28.7, .16, .3, (s) => Math.sign(Math.sin(TAU * (330 - 700 * s) * s)) * Math.sin(Math.PI * s / .16) * .1 + noise() * .1 * Math.sin(Math.PI * s / .16)); add(29.2, .2, .3, (s) => Math.sign(Math.sin(TAU * (300 - 600 * s) * s)) * Math.sin(Math.PI * s / .2) * .1 + noise() * .1 * Math.sin(Math.PI * s / .2)); // Biscuit
  swish(32.7, 1, .6); for (let i = 0; i < 24; i++) key(33.4 + i * .066, .12, i / 14 - .8); click(37.2); pull(37.4, 1.1, 400, 1300, .06); pop(38.2, 520, .5); for (let i = 0; i < 4; i++) pop(37.75 + i * .12, 600 + 60 * i, .18, i * .4 - .6); click(39.1, .8); bell(39.2, 1568, .1); swish(39.8, 1, .5);
  swish(40.5, .7); FLIP.forEach((b, i) => { click(b, .9); swish(b, 1.1, .5); bell(b + .1, i ? 233 : 587, .16, .9); }); pop(51.4, 520, .5, -.3); for (let i = 0; i < 6; i++) pop(51.9 + i * .42, 700, .12, -.3); swish(54.6, 1, .5);
  swish(55.2, .8, .5); pop(55.6, 420, .4); for (let i = 0; i < count(MORE); i++) key(58.1 + i / 9.5, .42, .3 * noise()); click(62.8, .9); { const len = at(1.1); let a = 0; add(62.9, len, 0, (s) => { const k = s / len; a += (noise() - a) * (.02 + .5 * k * k); return a * k * k * .9; }); }
  for (let i = 0; i < 8; i++) { const b = AT + .15 + [0, 1, 2, 3, 1.5, 2.5, 3.5, 4][i] * .55; swish(b, .3, .2); pop(b + 1.65, 500 + i * 60, .3, i < 4 ? -.5 : .5); }
  pop(68.4, 90, 1); [784, 988, 1175, 1568].forEach((f, i) => bell(68.4 + i * .12, f, .16, .9, i * .3 - .4)); swish(70.6, 1.2, .6); for (let i = 0; i < 12; i++) pop(71.8 + i / 11, 180, .25); swish(75, 1.1, .5); pop(76, 200, .7); for (let i = 0; i < 8; i++) key(76.7 + i / 11, .35); bell(77.5, 1175, .12, 1.2); bell(77.5, 1568, .1, 1.4);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -8; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  const m = audio.createBufferSource(), v = audio.createGain(); m.buffer = band; v.gain.setValueAtTime(.62, 0); v.gain.setValueAtTime(.62, at(79.5)); v.gain.linearRampToValueAtTime(0, at(82.8)); m.connect(v).connect(lid); m.start(0);
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = made; g.gain.value = .5; s.connect(g).connect(lid); s.start(0);
});
