// ---------------------------------------------------------------- the sound
// The tune is already cut to the film (assets/sounds/band.mp3): it lifts when the wall lights up, holds its breath in the
// dark, and comes back with the morning. Here are only the noises of the picture, made sample by sample.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(CUT.end * RATE) + RATE / 4, made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1), TAU = Math.PI * 2;
  let last = 23; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), b = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < b; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  // A car going by: noise and a low engine that drop in pitch as they pass, from one ear to the other.
  const pass = (t, seconds, loud, way) => { let a = 0, b = 0, q = 0; for (const [side, pan] of [[0, -way], [1, way]]) add(t, seconds, pan * .9, (s) => { const p = s / seconds, near = Math.exp(-(((p - .5) * 5) ** 2)), k = .05 + .3 * near * (p < .5 ? 1 : .55); a += (noise() - a) * k; b += (a - b) * .5; q += TAU * (p < .5 ? 92 : 74) / RATE; return (b * 2.2 + .12 * Math.sin(q) + .06 * Math.sin(2 * q)) * near * loud * (side ? p : 1 - p); }); };
  const ping = (t, up, loud, pan) => { for (const [d, f] of [[0, up ? 740 : 988], [.07, up ? 1109 : 1480]]) add(t + d, .22, pan, (s) => Math.sin(TAU * f * s) * loud * Math.min(1, s * 700) * Math.exp(-s * 24)); };
  const spark = (t, loud, pan) => add(t, .05, pan, (s) => noise() * loud * Math.exp(-s * 160) + Math.sin(TAU * 120 * s) * loud * Math.exp(-s * 60));
  const fall = (t, loud) => { let q = 0; add(t, 1.6, 0, (s) => { q += TAU * (34 + 80 * Math.exp(-s * 9)) / RATE; return Math.sin(q) * loud * Math.exp(-s * 2.6); }); };
  MAIL.forEach(([beat, side], i) => { ping(at(beat), false, .10, side * .7); ping(at(beat + 1), true, .10, side * .7); if (i % 2) pass(at(beat) - .3, .8, .5, side); });
  CUT.near.concat(CUT.front).forEach((t, i) => { spark(t, .32, (i % 2) - .5); pass(t - .12, .45, .8, i % 2 ? 1 : -1); });
  pass(CUT.through - .1, .9, 1.6, 1); pass(CUT.through, .8, 1.6, -1); fall(CUT.dark, .8);
  for (let i = 0; i < 60; i += 3) ping(at(23) + i / 40, true, .018, (i % 20) / 10 - 1); // the answers
  pass(CUT.whip - .15, .7, 1.1, 1); [30, 31, 32].forEach((n) => ping(at(n), false, .12, 0)); fall(CUT.name, .5);
  const lid = audio.createDynamicsCompressor(), soft = audio.createWaveShaper(); lid.threshold.value = -12; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, y = Math.abs(x); return Math.sign(x) * (y < .6 ? y : .6 + .25 * Math.tanh((y - .6) / .25)); }); lid.connect(soft).connect(audio.destination);
  for (const [buffer, loud] of [[band, .8], [made, .7]]) { const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = buffer; g.gain.value = loud; s.connect(g).connect(lid); s.start(0); }
});
