// The band is a piano boogie. It runs down like a tape when the train brakes, sticks on one half beat while Payments is stuck,
// and comes back with the green light. Everything else (rails, whoosh, relay, bell) is made here.
const TAU = Math.PI * 2;
stage.score(async (audio) => {
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer());
  const RATE = audio.sampleRate, long = Math.ceil(CUT.end * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1);
  let last = 41; const noise = () => (last = last * 16807 % 2147483647) / 1073741823.5 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const click = (t, loud, pan = 0) => add(t, .03, pan, (s) => noise() * loud * Math.exp(-s * 300));
  const whoosh = (t, seconds, loud, up = 1) => { let y = 0; add(t, seconds, 0, (s) => { const p = s / seconds; y += (noise() - y) * (.02 + .16 * (up > 0 ? p : 1 - p)); return y * loud * Math.sin(Math.PI * p) ** 2; }); };
  const joint = (t, loud, pan) => { for (const [d, f] of [[0, 210], [.075, 175]]) add(t + d, .09, pan, (s) => (Math.sin(TAU * f * s) * .7 + noise() * .4) * loud * Math.exp(-s * 55)); }; // wheels over a gap in the rails
  const bell = (t, f, loud) => add(t, 1.4, 0, (s) => (Math.sin(TAU * f * s) + .5 * Math.sin(TAU * f * 2.76 * s) * Math.exp(-s * 6) + .25 * Math.sin(TAU * f * 5.4 * s) * Math.exp(-s * 14)) * loud * Math.exp(-s * 4));
  for (let t = .1, from = -1; t < CUT.out; t += 1 / 60) { const n = Math.floor(queued(HERO, t) / 2.5); if (from >= 0 && n !== from) joint(t, .2, .2); from = n; }
  for (let k = 0; k < 16; k++) joint(CUT.go + .5 + Math.sqrt(k) * .42, .24, -.3 + k * .04);
  let hiss = 0; add(at(11), at(2.2), .1, (s) => { hiss += (noise() - hiss) * .5; return hiss * .12 * Math.sin(Math.PI * s / at(2.2)); }); // brakes
  whoosh(CUT.out - .15, 1.2, 1.1); whoosh(CUT.fly - .1, 1.2, .7); whoosh(CUT.dive - .15, .8, 1.1, -1); whoosh(CUT.name - .2, 1.1, .9);
  for (const [a] of SAY) click(at(a), .25, -.4); for (let i = 0; i < 3; i++) click(CUT.dive + 1 + i * .22, .3, .4);
  click(CUT.go - .1, .8, .3); click(CUT.go, .5, -.4); bell(CUT.go, 1318.5, .2); bell(CUT.go + .14, 1760, .2); // the button, the relay in the signal, the bell
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -10; lid.ratio.value = 4; lid.attack.value = .003; lid.release.value = .1; lid.connect(audio.destination);
  for (const [buffer, loud] of [[band, .72], [made, .8]]) { const s = audio.createBufferSource(), v = audio.createGain(); s.buffer = buffer; v.gain.value = loud; s.connect(v).connect(lid); s.start(0); }
});
