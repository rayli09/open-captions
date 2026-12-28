// ---------------------------------------------------------------- the sound

// The Entertainer (tune/make.py writes it out). Every note that is slapped on, peels off or falls is made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, b = (x) => x * B, main = audio.createDynamicsCompressor(); main.threshold.value = -7; main.knee.value = 4; main.ratio.value = 14; main.attack.value = .002; main.release.value = .1; const last = audio.createGain(); last.gain.value = .66; main.connect(last).connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/entertainer.mp3")).arrayBuffer()); loud.gain.value = .78; tune.connect(loud).connect(main); tune.start(0);
  let seed = 29; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp(x, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 0, to = f) { t = Math.max(0, t); const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 0, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const slap = (t, vol = 1, x = 0) => { tone(t, 190, 80, .12, .7 * vol, x); rasp(t, .05, 1500, .6, 1.1 * vol, x, 500); rasp(t + .05, .12, 3600, 1.4, .16 * vol, x, 2200); }, blip = (t, f = 880) => { tone(t, f, f * 1.5, .1, .24); tone(t + .07, f * 1.5, f * 1.5, .16, .2); };
  for (const [t, , , x] of TALK) slap(b(t) + .02, 1, x); SWARM.forEach((o, i) => { if (i < 8) slap(b(o.t) + .02, .9, o.x); else if (i % 3 === 0) slap(b(o.t), .3, o.x / 2); });
  rasp(b(FULL + .3), .25, 500, .7, .3, 0, 2200); rasp(b(38.6), .08, 2600, 1.2, .3, .1);
  for (let i = 0; i < 70; i++) rasp(b(FALL + .2 + 2.2 * toss()), .16, 1800 + 2600 * toss(), 1, .22, toss() * 1.6 - .8, 900); rasp(b(FALL + .3), b(2.6), 900, .5, .5, 0, 260); tone(b(42.2), 110, 52, .3, .7);
  rasp(b(APP), .2, 500, .7, .4, 0, 1800); tone(b(APP + .42), 240, 110, .16, .6); for (const r of ROWS) { rasp(b(r[4] - .45), .1, 1400, 1, .24, 0, 2600); blip(b(r[4] + .98)); }
  rasp(b(OPEN - .1), .3, 260, 1.6, .7, .3, 700); tone(b(OPEN), 120, 118, b(4), .06, 0, "triangle"); tone(b(53.25), 300, 150, .14, .5, .1); rasp(b(CARD - .1), .25, 420, .8, .3, 0, 1800);
  NAME.forEach((_, i) => slap(b(CARD + i * .5) + .02, .9, (i - 2.5) * .3)); rasp(b(CARD + 3.1), .14, 700, .8, .4, 0, 2400); tone(b(AGAIN - .1), 90, 50, .25, .8); slap(b(63.5) + .02, 1.1); rasp(b(66.4), .25, 420, .8, .26, 0, 1700); for (let i = 0; i < 3; i++) rasp(b(70.1 + i * .3), .07, 1500, 3, .3, .1, 2600);
});
