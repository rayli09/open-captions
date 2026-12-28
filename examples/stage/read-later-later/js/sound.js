// The sound: a rag, cut to the film, and everything a browser would click, flick and stamp if it were made of paper.
stage.score(async audio => {
  const f = n => n / 30, sum = audio.createDynamicsCompressor(), top = audio.createGain(); sum.threshold.value = -8; sum.ratio.value = 10; sum.attack.value = .002; sum.release.value = .09; top.gain.value = .74; sum.connect(top).connect(audio.destination);
  const R = rnd(8), hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), D = hiss.getChannelData(0); for (let i = 0; i < D.length; i++) D[i] = R() * 2 - 1;
  const env = (at, pts) => { const e = audio.createGain(); e.gain.setValueAtTime(0, 0); e.gain.setValueAtTime(pts[0][1], at + pts[0][0]); for (const [t, v] of pts.slice(1)) e.gain.linearRampToValueAtTime(v, at + t); e.connect(sum); return e; };
  const tone = (at, pts, type, hz, to) => { const o = audio.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz, at); if (to) o.frequency.exponentialRampToValueAtTime(to[1], at + to[0]); o.connect(env(at, pts)); o.start(at); o.stop(at + pts.at(-1)[0]); };
  const noise = (at, pts, kind, hz, q = .7, to) => { const s = audio.createBufferSource(), b = audio.createBiquadFilter(); s.buffer = hiss; s.loop = true; b.type = kind; b.frequency.setValueAtTime(hz, at); if (to) b.frequency.exponentialRampToValueAtTime(to[1], at + to[0]); b.Q.value = q; s.connect(b).connect(env(at, pts)); s.start(at, R()); s.stop(at + pts.at(-1)[0]); };
  const click = (at, v = 1) => { noise(at, [[0, .5 * v], [.012, 0]], 'bandpass', 3400, 1.2); tone(at, [[0, .16 * v], [.02, 0]], 'triangle', 1900, [.02, 700]); noise(at + .055, [[0, .25 * v], [.01, 0]], 'bandpass', 4600, 1.2); };
  const flick = (at, v, hz = 1800) => noise(at, [[0, 0], [.006, v], [.05, 0]], 'bandpass', hz, .8, [.05, hz * 1.9]);
  const stamp = (at, v) => { tone(at, [[0, 0], [.003, v], [.16, 0]], 'sine', 170, [.12, 62]); noise(at, [[0, v * .7], [.045, 0]], 'lowpass', 1700); };
  const pop = (at, v, hz) => tone(at, [[0, 0], [.004, v], [.09, 0]], 'sine', hz, [.07, hz * 1.9]);

  const band = audio.createBufferSource(), level = audio.createGain(); band.buffer = await audio.decodeAudioData(await (await fetch('assets/sounds/band.mp3')).arrayBuffer()); level.gain.value = .92; band.connect(level).connect(sum); band.start(0);
  click(f(4)); pop(f(6), .3, 260); noise(f(6), [[0, 0], [.18, .16], [.26, 0]], 'bandpass', 700, .8, [.25, 3000]);
  for (const [at] of WORDS) stamp(f(at), .75);
  FLASH.forEach(([at], i) => flick(f(at), .3, 1300 + i % 6 * 260));
  PILE.forEach((_, i) => { flick(f(89 + 2 * i), .34, 900 + i * 170); pop(f(89 + 2 * i), .1, 300 * 1.09 ** i); });
  for (let i = 0; i < 6; i++) pop(f(107 + 3 * i), .16, 420 * 1.14 ** i);
  KEYS.forEach((k, i) => { tone(f(k), [[0, .11], [.028, 0]], 'square', 900 + i * 28); }); stamp(f(123), .7); stamp(f(175), .5);
  HUNT.forEach(([at, , name]) => { click(f(at), .9); if (name !== 'ship') tone(f(at) + .03, [[0, .1], [.07, .1], [.08, 0]], 'square', 196, [.08, 150]); });
  DENSE.forEach((at, i) => { flick(f(at), .4, 700 + i * 160); stamp(f(at), .3); });
  DAYS.forEach(([at], i) => { if (i) noise(f(at), [[0, .1], [.03, .5], [.15, 0]], 'bandpass', 1500, .6, [.14, 5200]); else stamp(f(at), .8); });
  stamp(f(303), .8); HITS.forEach((at, i) => { click(f(at), 1.2); stamp(f(at), .5); tone(f(at), [[0, .1], [.05, 0]], 'square', 330 * 2 ** (i / 9)); });
  // then nothing, and two notes
  tone(f(373), [[0, 0], [.006, .13], [1.1, 0]], 'triangle', 659.3); tone(f(410), [[0, 0], [.008, .14], [.7, 0]], 'triangle', 392); tone(f(410), [[0, 0], [.02, .16], [.7, 0]], 'sine', 196);
  pop(f(432), .3, 300); click(f(437)); noise(f(438), [[0, .02], [.14, .24], [.18, 0]], 'bandpass', 2600, .8, [.17, 420]); pop(f(443), .35, 520); pop(f(449), .2, 700);
  FOUND.forEach(([at], i) => { flick(f(at), .3, 900); pop(f(at) + .02, .24, 440 * [1, 1.26, 1.5][i]); }); pop(f(576), .16, 880);
  noise(f(621), [[0, 0], [.26, .22], [.3, 0]], 'bandpass', 500, .8, [.28, 2800]); pop(f(630), .3, 600); stamp(f(666), .3);
});
