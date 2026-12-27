// The band is a jig from a tavern, a bar every 0.79 seconds. It stops dead where Anna turns back, and one frog is left.
// Pen, paper, steps, frog and hammer are made here.
const TAU = Math.PI * 2;
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(at(34) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let last = 41; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const scratch = (t, seconds, loud, pan = 0) => { let a = 0, b = 0; add(t, seconds, pan, (s) => { const n = noise(); a += (n - a) * .6; b += (a - b) * .12; return (a - b) * loud * Math.sin(Math.PI * s / seconds) * (.6 + .4 * Math.sin(s * 95)); }); }; // a quill
  const paper = (t, loud) => { let a = 0; add(t, .22, 0, (s) => { a += (noise() - a) * .35; return a * loud * Math.exp(-s * 16) * (1 + Math.sin(s * 160)); }); };
  const wood = (t, loud, pan, f = 420) => add(t, .12, pan, (s) => (Math.sin(TAU * f * s) * .6 + Math.sin(TAU * f * 2.7 * s) * .3 + noise() * .3 * Math.exp(-s * 300)) * loud * Math.exp(-s * 48));
  const frog = (t, low, loud, pan) => { for (const d of [0, .17]) add(t + d, .15, pan, (s) => { const q = (s * low) % 1; return Math.sin(TAU * s * 640) * Math.exp(-q * 7) * loud * Math.sin(Math.PI * s / .15); }); };
  const whoosh = (t, seconds, loud) => { let y = 0; add(t, seconds, 0, (s) => { const p = s / seconds; y += (noise() - y) * (.02 + .13 * p); return y * loud * Math.sin(Math.PI * p) ** 2; }); };
  for (const [a, , s] of SAY) { paper(at(a), .3); scratch(at(a) + .05, .1 + s.length * .012, .2, -.2); }
  wood(at(1.1), .6, .3); paper(at(1.15), .5); wood(at(2.9), .6, 0); for (const b of [3, 4.6]) whoosh(at(b) - .05, 1, .5); for (const b of [8, 12, 15.5, 21, 25]) paper(at(b), .9); whoosh(at(21), 1.4, 1); whoosh(at(29), 1.2, .8);
  for (const [a, b] of LEGS) for (let t = a; t < b; t += BAR / 3) wood(t, .13, .1, 230 + 60 * (Math.round(t / BAR * 3) % 3));
  POSTS.forEach((_, i) => wood(at(8 + i * .3), .3, i % 2 ? .4 : -.4, 330 + i * 22)); for (let i = 0; i < 3; i++) add(at(13.12 + i * .6), .22, .4, (s) => ((s * 104) % 1 - .5) * .35 * Math.min(1, s * 80) * Math.min(1, (.22 - s) * 40)); wood(at(14.8), .5, .4, 660); wood(at(14.95), .5, .4, 880);
  for (let i = 0; i < 5; i++) wood(at(16.6 + i * .6), .4, .4, 800); frog(at(17.4), 34, .3, -.6); frog(at(19.35), 30, .6, -.5); frog(at(20.35), 38, .5, .5);
  LOST.forEach((_, i) => { wood(at(22.6 + i * .45), .8, i / 2 - .7, 200 - i * 25); scratch(at(22.6 + i * .45), .16, .5); }); for (let i = 0; i < 25; i++) wood(at(26) + i / 25 * at(1.4), .3, -.5 + i / 25, 480 + 90 * hash(i)); for (let i = 0; i < 20; i++) wood(at(27.3 + i * .12), .12, -.4 + i / 25, 260 + 80 * hash(i));
  wood(at(29.6), .9, 0, 150); scratch(at(29.7), .5, .5); scratch(at(30.6), .5, .35);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, .6], [made, .8]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
