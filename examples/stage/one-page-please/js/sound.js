// The band is a tiki lounge at 120 beats a minute. It stops dead when the report bounces off for the second time.
// Paper, brass, thumps and clicks are made here.
const TAU = Math.PI * 2;
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(at(CUT.end) * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let last = 41; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const paper = (t, loud, pan = 0, seconds = .2) => { let a = 0, b = 0; const w = 60 + 90 * hash(t * 7); add(t, seconds, pan, (s) => { const n = noise(); a += (n - a) * .55; b += (a - b) * .1; return (a - b) * loud * Math.sin(Math.PI * clamp(s / seconds)) ** .7 * Math.exp(-s * 3 / seconds) * (1 + .6 * Math.sin(s * w)); }); };
  const thump = (t, loud) => { let y = 0; add(t, .4, 0, (s) => { y += (noise() - y) * .08; return (Math.sin(TAU * (48 * s + 1.6 * (1 - Math.exp(-s * 40)))) + y * 1.6 * Math.exp(-s * 30)) * loud * Math.exp(-s * 13); }); };
  const brass = (t, loud, f = 610, pan = .1) => add(t, 1.1, pan, (s) => [1, 2.32, 3.87, 5.21].reduce((v, m, i) => v + Math.sin(TAU * f * m * s) / (i + 1) * Math.exp(-s * (5 + i * 5)), 0) * loud * .4);
  const click = (t, loud, f = 1500, pan = 0) => add(t, .05, pan, (s) => (Math.sin(TAU * f * s) + noise() * .5) * loud * Math.exp(-s * 120));
  const pop = (t, loud, f = 420, pan = 0) => add(t, .1, pan, (s) => Math.sin(TAU * (f * s + f * 4 * s * s)) * loud * Math.exp(-s * 34));
  const whoosh = (t, seconds, loud) => { let y = 0; add(t, seconds, 0, (s) => { const p = s / seconds; y += (noise() - y) * (.02 + .13 * p); return y * loud * Math.sin(Math.PI * p) ** 2; }); };
  whoosh(.3, .75, 1.3); for (const [b, l] of [[2, 1], [5, 1.15]]) { thump(at(b), l); brass(at(b), .5); paper(at(b), .9, 0, .35); paper(at(b) + .42, .5, .2, .25); thump(at(b) + .42, .5); } brass(at(5) + .3, .16); whoosh(at(4.2), .42, 1.2);
  VOICE.forEach(([b], i) => pop(at(b) + .02, .5, 300 + i * 60, -.3)); for (const b of [2, 5]) pop(at(b) + .1, .3, 200, .4);
  whoosh(at(8.3), .45, 1); whoosh(at(9), .5, .9); thump(at(10), 1); paper(at(10), .8, .3, .3); paper(at(11.7), .5, .3); for (let i = 0; i < 3; i++) pop(at(11) + i * .05, .25, 500 + i * 120, -.4); click(at(11.75), .9);
  for (let n = 0; n < PAGES; n += 2) paper(leaves(n), .5 + .3 * hash(n), hash(n * 1.3) * 1.4 - .7, .16 + .14 * hash(n)); whoosh(at(12), 1.2, .8);
  thump(at(18.6), .7); brass(at(18.6), .25, 880, -.4); whoosh(at(19), .5, .7); GIST.forEach((_, i) => { paper(at(20.5 + i * 1.5), .4, .2, .14); click(at(20.5 + i * 1.5), .35, 700, .2); }); whoosh(at(24.3), .4, 1);
  whoosh(at(25), .8, .5); paper(at(26.5), .9, .1, .4); brass(at(27.45), .55, 720); click(at(27.47), .8, 380); TICKS.forEach((_, i) => { click(at(28.8 + i * .75), .5, 1300 + i * 220, .4); pop(at(28.8 + i * .75), .25, 520 + i * 90, .4); });
  thump(at(33), 1); whoosh(at(32.6), .3, 1); pop(at(35), .4, 380);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, .6], [made, .48]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
