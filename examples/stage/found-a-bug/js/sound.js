// The band is Kevin MacLeod's "Phantom Foxtrot" from FreePD, 135 beats a minute. It stops dead when the vase is hit, comes back when the
// robot has cleaned up, and stops dead again at the second crash. Motor, bumps, porcelain and the robot's voice are made here.
stage.score(async (audio) => {
  const load = async (f) => audio.decodeAudioData(await (await fetch(`assets/sounds/${f}.mp3`)).arrayBuffer()), [one, two] = await Promise.all(["band-1", "band-2"].map(load));
  const RATE = audio.sampleRate, long = Math.ceil(18.5 * RATE), made = audio.createBuffer(2, long, RATE), L = made.getChannelData(0), R = made.getChannelData(1), TWO = Math.PI * 2;
  let seed = 71; const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647, noise = () => rand() * 2 - 1;
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), z = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < z; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const motor = (t, len, loud, pan, f = 112) => { let a = 0, p = 0; add(t, len, pan, (s) => { const k = Math.min(1, s * 6, (len - s) * 8); p += TWO * f * (.85 + .15 * k) / RATE; a += (noise() - a) * .16; return (.5 * Math.sin(p) + .22 * Math.sin(p * 3.01) + .14 * Math.sin(p * 6.02) + a * .7) * k * loud; }); };
  const thud = (t, loud, pan = 0) => { let p = 0; add(t, .22, pan, (s) => { p += TWO * 74 * (1 + 1.4 * Math.exp(-s * 60)) / RATE; return (Math.sin(p) * Math.exp(-s * 20) + noise() * .4 * Math.exp(-s * 160)) * loud; }); };
  const ping = (t, f, loud, pan = 0, len = .3) => { const q = rand() * 6; add(t, len, pan, (s) => (Math.sin(TWO * f * s + q) * Math.exp(-s * 15) + .6 * Math.sin(TWO * f * 2.32 * s) * Math.exp(-s * 26) + .35 * Math.sin(TWO * f * 4.1 * s) * Math.exp(-s * 45) + noise() * .3 * Math.exp(-s * 420)) * loud); };
  const beep = (t, f, loud, len = .11, to = f) => { let p = 0; add(t, len, 0, (s) => { p += TWO * (f + (to - f) * s / len) / RATE; return (Math.sin(p) + .25 * Math.sin(2 * p)) * Math.min(1, s * 200, (len - s) * 90) * loud; }); };
  function crash(t, loud, pan) { let a = 0; thud(t, 1.1 * loud, pan); add(t, .5, pan, (s) => { a += (noise() - a) * .7; return (noise() - a * .5) * Math.exp(-s * 13) * .8 * loud; }); for (let i = 0; i < 90; i++) { const late = rand() ** 2.4 * 1.25; ping(t + late, 900 + 4300 * rand(), loud * (.34 * Math.exp(-late * 2.2) + .03), Math.max(-1, Math.min(1, pan + noise() * .6)), .28); } }
  motor(.02, PLATE - .05, .11, 0); motor(NEAR, NUDGE - NEAR, .12, -.4, 118);
  thud(NUDGE, 1, -.1); for (let i = 0; i < 6; i++) ping(NUDGE + i * BEAT, 620 + (i % 2) * 90, .34 * Math.exp(-i * .42), i % 2 ? .1 : -.1, .4); beep(NUDGE + .5, 700, .1, .16, 1050);
  for (let i = 0; i < 3; i++) beep(WIDE + .05 + i * BEAT, 1318, .13, .16); motor(WIDE, 1.2, .1, -.3, 90); motor(HIT - .55, .57, .3, -.4, 165);
  thud(HIT, 1.5, -.1); ping(HIT, 560, .5, 0, .5); { let p = 0; add(HIT + .12, CRASH - HIT - .14, 0, (s) => { p += TWO * (240 + 70 * s * s + 9 * Math.sin(s * 41)) / RATE; return (Math.sin(p) > .93 ? 1 : 0) * .1 * Math.min(1, s * 4) * (1 - s * .5); }); }
  crash(CRASH, 1, -.15); beep(CRASH + 1, 520, .08, .09); beep(CRASH + 1.3, 520, .08, .09);
  motor(BUG, .7, .13, .1); beep(BUG + .5, 784, .14, .1); beep(BUG + .62, 988, .14, .1); beep(BUG + .74, 1319, .16, .22);
  motor(LEAVE, 2.4, .13, .2, 120); for (let i = 0; i < 26; i++) ping(LEAVE + .35 + i * .05 + rand() * .03, 1400 + 3000 * rand(), .09, -.4 + i * .03, .1);
  crash(CRASH2, .85, .75); beep(CRASH2 + .62, 784, .14, .1); beep(CRASH2 + .74, 988, .14, .1); beep(CRASH2 + .86, 1319, .16, .22);
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -8; lid.ratio.value = 5; lid.attack.value = .002; lid.release.value = .12; const down = audio.createGain(); down.gain.value = .78; lid.connect(down).connect(audio.destination);
  const play = (b, from, to, loud) => { const m = audio.createBufferSource(), v = audio.createGain(); m.buffer = b; v.gain.setValueAtTime(loud, 0); v.gain.setValueAtTime(loud, to - .012); v.gain.linearRampToValueAtTime(0, to + .012); m.connect(v).connect(lid); m.start(from); };
  play(one, 0, HIT, .8); play(two, LEAVE, CRASH2, .8);
  const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = made; g.gain.value = .62; s.connect(g).connect(lid); s.start(0);
});
