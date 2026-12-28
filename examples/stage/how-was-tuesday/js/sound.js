// The band is Frank Nora's "Latinish" from FreePD, played a little faster, so that a beat lasts half a second. Its last bar is the film's last bar.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, at = (n) => n * BEAT, long = Math.ceil(at(48) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let seed = 97; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(b, seconds, pan, f) { const t = at(b), a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const pop = (b, f, loud, pan = 0) => { let p = 0; add(b, .14, pan, (s) => { p += TAU * f * (1 + 1.2 * Math.exp(-s * 60)) / RATE; return Math.sin(p) * Math.exp(-s * 34) * loud; }); };
  const tick = (b, loud, pan = 0) => add(b, .03, pan, (s) => noise() * Math.exp(-s * 240) * loud);
  const swish = (b, loud, len = .32) => { let a = 0, c = 0; add(b, len, 0, (s) => { const k = Math.sin(Math.PI * s / len); a += (noise() - a) * (.05 + .3 * k); c += (a - c) * .03; return (a - c) * k * k * loud; }); };
  const bell = (b, f, loud, len = .5, pan = 0) => add(b, len, pan, (s) => (Math.sin(TAU * f * s) + .5 * Math.sin(TAU * f * 2.76 * s) * Math.exp(-s * 9)) * Math.exp(-s * 5 / len) * loud);
  const squeak = (b, f, loud, len = .16) => { let p = 0; add(b, len, .3, (s) => { const k = s / len; p += TAU * f * (1 + .35 * Math.sin(Math.PI * k)) / RATE; return (Math.sin(p) + .5 * Math.sin(2 * p) + .35 * Math.sin(3 * p)) * Math.sin(Math.PI * k) ** .6 * loud; }); };
  swish(.4, .9, .7); for (let i = 0; i < 9; i++) pop(1.85 + i * .07, 420 + i * 60, .22, i * .15 - .6); swish(3.7, .7);
  pop(4, 520, .5, .3); for (let i = 0; i < 3; i++) tick(5.95 + i * .17, .2, -.3); pop(6.5, 390, .5, -.3); swish(7.8, .8, 1); for (let i = 0; i < 14; i++) tick(8.4 + i * .17, .16, Math.sin(i * 2.3) * .7);
  PAGES.forEach((p, i) => { const b = FROM + i * EACH; swish(b - .3, .9); pop(b, 260, .5, .4); const html = document.createElement("div"); html.innerHTML = p.page; const seen = [...html.querySelectorAll(".p")].map((n) => +n.dataset.at); seen.forEach((s, j) => tick(b + s, seen.length > 20 ? .06 : .2, -.2 + .03 * (j % 20))); pop(b + .45, 600, .2, -.5); });
  for (const r of [0, 1.1]) for (let i = 0; i < 9; i++) bell(FROM + .1 + r + i * .07, i & 1 ? 1320 : 1660, .13, .25, .4); // the phone
  for (let i = 0; i < 3; i++) bell(FROM + 4.2 + i * .45, [784, 988, 1175][i], .2, .35, -.1); // three sorted
  bell(FROM + 9.7, 2093, .24, .7, .3); bell(FROM + 9.78, 2637, .2, .7, .3); // the coin
  squeak(FROM + 12.2, 620, .16); squeak(FROM + 12.62, 700, .16, .22); squeak(FROM + 14.5, 560, .14); // the duck
  for (let i = 0; i < 3; i++) bell(FROM + 16.9 + i * .4, 880 * 1.26 ** i, .16, .3); squeak(FROM + 16.1, 470, .12, .4); // day one
  for (const [i, x] of [0, .55, 1.0, 1.35].entries()) pop(FROM + 20.3 + x, 180 + 30 * i, .55 - .1 * i, .5); squeak(FROM + 22, 900, .13); squeak(FROM + 22.35, 1000, .13); // the ball, then the good dog
  for (let i = 0; i < 5; i++) { pop(REST + i / 1.25, 330 * 2 ** ([0, 3, 5, 7, 12][i] / 12), .4, i & 1 ? .4 : -.4); tick(REST + i / 1.25, .25); } swish(39.7, .9); pop(40.1, 330, .4); pop(41.1, 440, .4); swish(43.6, .9); for (let i = 0; i < 9; i++) pop(44 + i * .07, 420 + i * 60, .2, i * .15 - .6);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -8; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  const m = audio.createBufferSource(), v = audio.createGain(), low = audio.createBiquadFilter(); low.type = "lowpass"; low.frequency.setValueAtTime(18000, 0); low.frequency.setValueAtTime(18000, at(3.7)); low.frequency.exponentialRampToValueAtTime(700, at(4.1)); low.frequency.setValueAtTime(700, at(7.4)); low.frequency.exponentialRampToValueAtTime(18000, at(8)); // the band steps next door while they talk
  m.buffer = band; v.gain.setValueAtTime(.72, 0); v.gain.setValueAtTime(.72, at(46.5)); v.gain.linearRampToValueAtTime(0, at(48)); m.connect(low).connect(v).connect(lid); m.start(0);
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = made; g.gain.value = .5; s.connect(g).connect(lid); s.start(0);
});
