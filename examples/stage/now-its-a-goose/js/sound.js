// ---------------------------------------------------------------- the sound
// The tune is already cut to the film (assets/sounds/band.mp3): 186 beats a minute, thin at first, full when the animals come.
// The honks, landings and clicks are made here, sample by sample.
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(at(CUT.end) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let last = 41; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(b, seconds, pan, f) { const t = at(b), a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  // A goose: a reedy buzz that breaks upwards and falls, through three throats (band-passes), with some breath.
  function honks(b, low, loud, pan, seconds = .3) { const F = [[820, 7, 1], [1380, 9, .8], [2700, 8, .4]].map(([f, q, v]) => { const w = TAU * f * (low / 330) ** .4 / RATE, k = Math.sin(w) / 2 / q; return { b: k / (1 + k), c: -2 * Math.cos(w) / (1 + k), d: (1 - k) / (1 + k), v, x1: 0, x2: 0, y1: 0, y2: 0 }; }); let q = 0;
    add(b, seconds, pan, (s) => { const p = s / seconds, f = low * (p < .16 ? mix(.72, 1.28, p / .16) : mix(1.28, .82, ((p - .16) / .84) ** .8)) * (1 + .02 * Math.sin(s * 190)); q = (q + f / RATE) % 1; const x = (q < .22 ? 1 - q * 5 : -.1) + noise() * .12; let y = 0; for (const h of F) { const o = h.b * (x - h.x2) - h.c * h.y1 - h.d * h.y2; h.x2 = h.x1; h.x1 = x; h.y2 = h.y1; h.y1 = o; y += o * h.v; } return Math.tanh(y * 3.2) * loud * Math.min(1, s * 90) * Math.min(1, (seconds - s) * 22); }); }
  const land = (b, big, pan = 0) => { let q = 0; add(b + .3, .2, pan, (s) => { q += TAU * (70 + 130 * Math.exp(-s * 38)) / RATE; return Math.sin(q) * .5 * big * Math.exp(-s * 20) + noise() * .12 * big * Math.exp(-s * 130); }); };
  const pop = (b, up, loud, pan = 0) => { let q = 0; add(b, .07, pan, (s) => { q += TAU * (up + s * 5200) / RATE; return Math.sin(q) * loud * Math.exp(-s * 45); }); };
  const click = (b, loud) => add(b, .03, 0, (s) => noise() * loud * Math.exp(-s * 300));
  land(CUT.goose + .5, 1, .3); honks(HONKS[0], 330, .5, -.1); honks(HONKS[1], 370, .42, .3, .22); for (let i = 0; i < 6; i++) click(CUT.run + i * .35, .3);
  for (let i = 0; i < 10; i++) pop(CUT.count + .2 + i * .19, 420 + i * 60, .2, (i % 5) / 2.5 - .8);
  ALONE.forEach(([b]) => land(b, 1)); GROUPS.forEach(([b, ...them]) => them.forEach((_, i) => land(b + i * (them.length === 3 ? .75 : 1), .9, i - (them.length - 1) / 2))); honks(49.3, 210, .6, .4, .5);
  for (let i = 0; i < 21; i++) pop(CUT.all + .2 + i * .07, 500 + (i % 7) * 70, .1, (i % 7) / 3.5 - .85);
  for (let i = 0; i < 5; i++) pop(CUT.inbox + .5 + i * .22, 380 + i * 40, .16); click(CUT.inbox + 2.05, .7); pop(CUT.inbox + 2.5, 300, .25, .5); for (let i = 0; i < 3; i++) click(CUT.inbox + 3.1 + i * .4, .3);
  for (let i = 0; i < 24; i++) click(CUT.many + i * .07, .25); land(CUT.many + 1.6, 1.2); honks(CUT.many + 2.6, 330, .45, 0, .24);
  for (let i = 0; i < 4; i++) honks(CUT.loud + i, 350 - i * 45, .5 + i * .08, -.2 + i * .1, .26 + i * .04);
  for (let i = 0; i < 7; i++) click(CUT.pull + i * .36, .25); honks(LAST, 330, .5, .4, .28);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, .62], [made, .75]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
