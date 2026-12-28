// The band is Frank Nora's "Hip Hop Driver" from FreePD at its own speed, 91 beats a minute, from its ninth beat. The shots change on its beats.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, at = CUTS.map((b) => b * BEAT), long = Math.ceil(28.2 * BEAT * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let seed = 53; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1, TWO = Math.PI * 2;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const swish = (t, loud, len = .35) => { let a = 0, c = 0; add(t, len, 0, (s) => { const k = Math.sin(Math.PI * s / len); a += (noise() - a) * (.05 + .3 * k); c += (a - c) * .03; return (a - c) * k * k * loud; }); };
  const thock = (t, f, loud, pan = 0) => { let p = 0; add(t, .12, pan, (s) => { p += TWO * f * (1 + Math.exp(-s * 80)) / RATE; return (Math.sin(p) * Math.exp(-s * 45) + noise() * .5 * Math.exp(-s * 260)) * loud; }); };
  const tick = (t, loud, pan = 0) => add(t, .02, pan, (s) => (noise() * .6 + Math.sin(TWO * 2600 * s)) * Math.exp(-s * 320) * loud);
  const bell = (t, f, loud, len = .8) => add(t, len, 0, (s) => (Math.sin(TWO * f * s) + .4 * Math.sin(TWO * f * 2.01 * s) * Math.exp(-s * 8)) * Math.exp(-s * 6 / len) * loud);
  const print = (t, len, loud) => { let a = 0; add(t, len, -.2, (s) => { const step = (s * 46) % 1, gate = step < .55 ? 1 : .25, edge = Math.min(1, s * 30, (len - s) * 30); a += (noise() - a) * .55; return (Math.sign(Math.sin(TWO * 410 * s)) * .16 + a * .5) * gate * edge * loud * (Math.floor(s * 5.75) % 2 ? 1 : .8); }); };
  swish(.05, .8, .9); for (let i = 0; i < 9; i++) add(.15 + i * .08, .07, Math.sin(i * 2), (s) => noise() * Math.sin(Math.PI * s / .07) * .09); // the notes fly up
  swish(at[1] - .1, 1, .7); for (let i = 0; i < 15; i++) tick(at[2] + .06 + .6 * (i / 15) ** 1.1, .3); swish(at[3] - .12, 1, .4); print(at[3] + .15, 1.6, .5); for (let i = 0; i < 7; i++) tick(at[3] + .55 + i * 1.35 / 7, .35, .4);
  for (const [i, s] of [.12, .24, .36, .48].entries()) thock(at[4] + s, 210 - i * 12, .55, i * .3 - .5); thock(at[4] + 1, 105, 1.1, -.2); bell(at[4] + 1.05, 1175, .13);
  for (let i = 0; i < 5; i++) { tick(at[5] + .3 + i * .26, .5, .3); bell(at[5] + .3 + i * .26, 660 + 110 * i, .07, .25); } thock(at[5] + 1.75, 60, 1.2); bell(at[5] + 1.85, 1568, .12, 1.4);
  swish(at[6], .7, 1); print(at[6] + .75, 1.4, .6); bell(at[6] + 2.2, 1319, .12); bell(at[6] + 2.3, 1760, .1); swish(at[6] + 1.8, .6, .8);
  swish(at[7] - .12, 1.1, .6); thock(at[7] + .06, 120, .8); swish(at[7] + .3, .6, 1); swish(at[7] + 1, .6, 1.1); swish(at[8] - .15, 1, .4); for (let i = 0; i < NAME.length; i++) thock(at[8] + i * .045, 180 + i * 12, .3, i * .2 - .6); bell(at[8] + .5, 1175, .12, 1.2);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -8; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  const m = audio.createBufferSource(), v = audio.createGain(); m.buffer = band; v.gain.setValueAtTime(.95, 0); v.gain.setValueAtTime(.95, 26.2 * BEAT); v.gain.linearRampToValueAtTime(0, 27.9 * BEAT); m.connect(v).connect(lid); m.start(0);
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = made; g.gain.value = .45; s.connect(g).connect(lid); s.start(0);
});
