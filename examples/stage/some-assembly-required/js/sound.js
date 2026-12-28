// The tune is a marimba piece at 125 beats a minute. It stops while the pieces rain out of the box and comes back with step 1.
// Boxes, wood, the bell and the cat are made here.
const TAU = Math.PI * 2;
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, at = (n) => n * BEAT, long = Math.ceil(at(46) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let last = 97; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1, rnd = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const box = (t, loud, f = 70) => { let y = 0; add(t, .3, 0, (s) => { y += (noise() - y) * .16; return (Math.sin(TAU * f * s * (1 + .6 * Math.exp(-s * 40))) * Math.exp(-s * 17) + y * 1.5 * Math.exp(-s * 28)) * loud; }); };
  const wood = (t, loud, f = 700, pan = 0) => { const d = 38 + f / 22; add(t, .16, pan, (s) => (Math.sin(TAU * f * s) * Math.exp(-s * d) + .5 * Math.sin(TAU * f * 2.76 * s) * Math.exp(-s * d * 1.7) + noise() * .5 * Math.exp(-s * 420)) * loud); };
  const rip = (t, seconds, loud) => { let a = 0; add(t, seconds, .2, (s) => { const n = noise(); a += (n - a) * .5; return (n - a) * loud * (.5 + .5 * Math.sign(Math.sin(s * 900 + 6 * Math.sin(s * 70)))) * Math.sin(Math.PI * clamp(s / seconds)) ** .5; }); };
  const slap = (t, loud) => { let a = 0; add(t, .22, 0, (s) => { a += (noise() - a) * .45; return a * loud * Math.exp(-s * 26); }); };
  const roll = (t, seconds, loud, f) => { let a = 0, b = 0; add(t, seconds, 0, (s) => { a += (noise() - a) * f; b += (a - b) * f * .3; return (a - b) * loud * (.75 + .25 * Math.sin(s * 95)) * clamp(s / .05) * clamp((seconds - s) / .05); }); };
  const bell = (t, loud) => add(t, 1.6, -.2, (s) => [1, 2.76, 5.4].reduce((v, m, i) => v + Math.sin(TAU * 1568 * m * s) / (i + 1) ** 1.4 * Math.exp(-s * (2.6 + i * 4)), 0) * loud);
  for (let i = 0; i < 10; i++) box(at(i * .5), .55 + .1 * rnd(i), 62 + 40 * rnd(i + 5)); box(at(5), 1, 52); rip(at(5.7), .2, .8); box(at(6.3), .35, 120); box(at(6.6), .35, 105);
  for (let i = 0; i < 110; i++) { const t = at(7.5 + 2.1 * rnd(i)); wood(t, .1 + .2 * rnd(i + .3), 380 + 1500 * rnd(i + .6), rnd(i + .9) * 1.6 - .8); if (i % 4 === 0) wood(t + .09, .07, 900 + 900 * rnd(i), 0); }
  for (let i = 0; i < 7; i++) wood(at(9.7) + .16 * i * (1 - i * .055), .12 * .82 ** i, 1250, .5); // the last bead takes its time
  slap(at(10), 1.1); slap(at(11.9), .5); box(at(11.95), .35, 150);
  for (let i = 0; i < 44; i++) wood(at(12.6 + 2.1 * i / 44), .13, [523, 587, 659, 784, 880, 1047][i % 6] * (1 + (i > 22)), i / 22 - 1);
  for (const [b, n] of [[16, 5], [17, 4], [18, 5], [19.5, 4], [21, 3]]) for (let i = 0; i < n; i++) { wood(at(b + .5 + .12 * i), .42, 300 + 90 * i, .3 * i - .5); box(at(b + .5 + .12 * i), .2, 110); }
  wood(at(22.4), .4, 1300); roll(at(23), at(1.35), .5, .3); roll(at(24.35), at(1.9), .8, .16); roll(at(26.25), at(1.6), .55, .3); bell(at(27.9), .32); wood(at(28.3), .4, 900);
  roll(at(28.4), at(5.6), .55, .2); for (let k = 1; k < 50; k++) { const b = FLOW + (k - 1) * .15; if (b < 34) wood(at(b), .1, 1500 + 300 * rnd(k), -.6); if (b + FAST < 34) { wood(at(b + FAST), .14, 1000 + 500 * rnd(k), .3); if (k % 4 === 0) bell(at(b + FAST), .07); } }
  { let y = 0; add(at(34.3), at(3.6), 0, (s) => { y += (noise() - y) * .05; const breath = s % .9 < .5 ? 1 : .55; return y * 3.2 * breath * (.5 + .5 * Math.sin(TAU * 26 * s)) ** 2 * clamp(s / .2) * clamp((at(3.6) - s) / .1); }); } // purring
  for (let i = 0; i < 8; i++) { wood(at(38.34 + i * .25), .5, [392, 440, 523, 587, 659, 784, 880, 1047][i], i * .2 - .7); box(at(38.34 + i * .25), .22, 95); } slap(at(41), .7);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, 1.1], [made, .6]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
