// The band is Komiku's "A Good Bass for Gambling" from FreePD, 120 beats a minute. It stops before the last card is turned, and its own ending is the film's.
// The brushes and snaps, the cards, the chips, the drum roll and the duck are made here.
const TAU = Math.PI * 2;
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, at = (n) => n * BEAT, long = Math.ceil(at(43) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let seed = 97; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1, rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  function add(b, seconds, pan, f) { const t = at(b), a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const flick = (b, loud, pan = 0) => { let a = 0; add(b, .05, pan, (s) => { const n = noise(); a += (n - a) * .35; return (n - a) * Math.exp(-s * 130) * loud; }); };
  const slap = (b, loud, f = 85) => { let a = 0; add(b, .3, 0, (s) => { a += (noise() - a) * .4; return (a * Math.exp(-s * 45) + Math.sin(TAU * f * s * (1 + Math.exp(-s * 40))) * Math.exp(-s * 16)) * loud; }); };
  const clack = (b, loud, pan = 0, f = 2600) => add(b, .09, pan, (s) => (Math.sin(TAU * f * s) + .7 * Math.sin(TAU * f * 1.63 * s) + noise() * .4 * Math.exp(-s * 400)) * Math.exp(-s * 75) * loud);
  const swish = (b, beats, loud) => { let a = 0, c = 0; const len = at(beats); add(b, len, 0, (s) => { const k = Math.sin(Math.PI * s / len); a += (noise() - a) * (.1 + .4 * k); c += (a - c) * .05; return (a - c) * k * loud; }); };
  const snap = (b, loud) => { let a = 0, c = 0; add(b, .12, .15, (s) => { const n = noise(); a += (n - a) * .45; c += (a - c) * .15; return (a - c) * Math.exp(-s * 55) * loud * (s < .012 ? .4 : 1); }); };
  const kick = (b, loud) => { let p = 0; add(b, .22, 0, (s) => { p += TAU * (48 + 90 * Math.exp(-s * 45)) / RATE; return Math.sin(p) * Math.exp(-s * 15) * loud; }); };
  const glide = (b, beats, from, to, loud) => { let p = 0; const len = at(beats); add(b, len, 0, (s) => { p += TAU * from * (to / from) ** (s / len) / RATE; return (Math.sin(p) + .25 * Math.sin(2 * p)) * Math.sin(Math.PI * clamp(s / len)) ** .4 * loud; }); };
  // the drummer: snaps on two and four, a kick, and quick brushes
  for (let i = 0; i < 41 * 4; i++) { const b = i / 4; if (b >= 31 && b < 33) continue; const q = i % 16; if (q === 4 || q === 12) snap(b, 1.05); if (q === 0 || q === 6 || q === 8 || (q === 14 && rnd(i) > .4)) kick(b, .7); flick(b, i % 2 ? .13 : .24, .35); }
  // the cards
  for (let j = 0; j < 44; j++) flick(.3 + j * .047, .75, j % 2 ? .4 : -.4); swish(2.45, .45, .9); slap(2.9, .4, 130); swish(3.05, .6, .9); slap(3.6, .45, 120); swish(3.8, .5, .8); slap(4.3, .6, 110); slap(4.8, .5, 130);
  swish(5, .8, 1.2); for (let j = 0; j < 40; j++) { flick(5 + j * .018, .35, j / 20 - 1); flick(5.95 + j * .021, .6, j / 20 - 1); } swish(7.1, .8, 1.2); flick(8.7, .9); swish(8.7, .5, .7);
  for (let i = 0; i < 3; i++) { swish(9.75 + i, .4, .8); slap(10.12 + i, .5, 120); }
  kick(13, 1); glide(14.1, .25, 420, 300, .08); for (const b of [15.05, 17, 19]) { swish(b, .5, .9); flick(b + .4, 1); }
  glide(21.9, .35, 620, 260, .16); clack(22.2, .15, 0, 3800); slap(23.28, 1.1, 70); for (let i = 0; i < 9; i++) clack(23.3 + rnd(i) * .25, .06, rnd(i + 4) * 2 - 1, 2400 + 900 * rnd(i));
  for (let i = 0; i < 46; i++) clack(24.5 + 1.7 * (i / 46) + rnd(i) * .05, .07 + .1 * rnd(i + 2), rnd(i + 9) * 1.4 - .7, 2100 + 1500 * rnd(i + 5)); swish(24.4, 1.8, .6);
  for (let i = 0; i < 22; i++) { clack(27 + i * .07, .22, 1 - i / 11, 2300 + 900 * rnd(i)); clack(27.3 + i * .06, .13, 1 - i / 11, 2700 + 900 * rnd(i + 3)); } for (let i = 0; i < 9; i++) clack(28.4 + .06 * i * (1 + i * .03), .12 * .85 ** i, 0, 2000);
  { let a = 0; add(31, at(1.95), 0, (s) => { const n = noise(); a += (n - a) * .3; const k = s / at(1.95); return (n - a) * (.05 + .34 * k * k) * (.6 + .4 * Math.sin(TAU * 27 * s)); }); } swish(32.35, .7, 1.4); slap(33.05, 1.4, 60); kick(33, 1.1);
  glide(35.35, .3, 300, 900, .14); glide(35.75, .22, 760, 520, .12); clack(36, .3, 0, 3300); clack(36.25, .15, .1, 3500); clack(36.4, .08, .1, 3600);
  swish(36.95, .7, 1); slap(37.6, .7, 95); slap(38.1, .7, 95); for (let i = 0; i < 4; i++) add(40 + i * .06, 1.2, .2, (s) => Math.sin(TAU * [1047, 1319, 1568, 2093][i] * s) * Math.exp(-s * 4) * .07);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -9; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, 1], [made, .44]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
