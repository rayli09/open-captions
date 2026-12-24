stage.score((audio) => {
  const RATE = audio.sampleRate, all = audio.createDynamicsCompressor(), full = audio.createGain(); all.threshold.value = -20; all.ratio.value = 3.5; all.attack.value = .0005; full.gain.value = 1.08; all.connect(full).connect(audio.destination);
  let last = 11; const rnd = () => (last = last * 16807 % 2147483647) / 2147483647, buffer = (n, ch, f) => { const b = audio.createBuffer(ch, RATE * n, RATE); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / RATE); } return b; };
  const hiss = buffer(3, 1, () => rnd() * 2 - 1), hall = audio.createConvolver(), wet = audio.createGain(); hall.buffer = buffer(1.6, 2, (t) => (rnd() * 2 - 1) * Math.exp(-t * 4.2) * (t < .012 ? t / .012 : 1)); wet.gain.value = .16; hall.connect(wet).connect(all);
  const out = (pan = 0, send = 1) => { const p = audio.createStereoPanner(), s = audio.createGain(); p.pan.value = pan; s.gain.value = send; p.connect(all); p.connect(s).connect(hall); return p; };
  const env = (points) => { const g = audio.createGain(); g.gain.setValueAtTime(0, 0); points.forEach(([t, v], i) => i ? g.gain.linearRampToValueAtTime(v, t) : g.gain.setValueAtTime(v, t)); return g; };
  const air = (t, long, loud, f, q = 1, { to = f, type = "bandpass", pan = 0, rise = .01, send = .6 } = {}) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + long); n.connect(b).connect(env([[t, 0], [t + rise, loud], [t + long, 0]])).connect(out(pan, send)); n.start(t, rnd() * 2); n.stop(t + long + .02); };
  const ring = (t, f, long, loud, pan = 0, send = 1, type = "sine") => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .0015); g.gain.setTargetAtTime(0, t + .0015, long / 4); o.connect(g).connect(out(pan, send)); o.start(t); o.stop(t + long * 1.6); };
  const thud = (t, loud, f = 62) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); g.gain.setValueAtTime(loud, t); g.gain.setTargetAtTime(0, t + .01, .07); o.connect(g).connect(out(0, .5)); o.start(t); o.stop(t + .6); air(t, .05, loud * .5, 700, .7); };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // Every board is a bar of wood: the larger, the lower, a step down the same five notes; and behind it the floor.
  const NOTE = [100, 96, 93, 88, 84, 81, 76, 72, 67, 60, 48]; full.gain.value = .86;
  const wood = (t, n, loud, pan, big) => { const f = hz(n); [[1, 1, 1], [2.76, .42, .45], [5.4, .22, .22], [8.9, .10, .14]].forEach(([m, a, l]) => { if (f * m < 12000) ring(t, f * m, (.32 + .9 * big) * l, loud * a, pan, .8 + big); }); air(t, .012 + .03 * big, loud * 1.1, 3200 / (1 + 2.5 * big), .9, { rise: .0006, pan, send: .6 }); if (big > .25) thud(t, loud * 1.3 * big, 120 - 70 * big); };
  // It takes a breath, and then it says it.
  air(START - .7, .7, .05, 1900, 1.2, { to: 2600, rise: .5 }); ring(START, hz(100), .3, .05);
  HIT.slice(1).forEach((t, k) => { const i = k + 1, big = i / (N - 1), pan = (i % 2 ? .35 : -.35) * (1 - big * .6); air(HIT[k], t - HIT[k], .05 + .07 * big, 1500 / (1 + 3 * big), .8, { to: 2600 / (1 + 3 * big), rise: (t - HIT[k]) * .92, pan }); wood(t, NOTE[k], .34 + .16 * big, pan, big); wood(t + .055 + .05 * big, NOTE[i] , .13, -pan, big); });
  // "yes." makes up its mind: the board creaks, there is nothing else, and then it comes down.
  [.35, .62, 1.15, 1.9, 2.35].forEach((s, k) => { const o = HIT[N - 1] + s; for (let j = 0; j < 7 + k; j++) air(o + j * (.034 - .002 * k), .012, .10 + .02 * k, 520 + 40 * j + 60 * k, 9, { rise: .001, pan: .1 }); });
  air(DOWN - 1.1, 1.12, .55, 160, .7, { to: 620, rise: 1.05, send: 1 });
  [[62, 1.0], [41, 1.0], [88, .5]].forEach(([f, v], k) => thud(DOWN + k * .012, v, f)); [48, 55, 60, 64, 67].forEach((n, k) => { ring(DOWN + .01 + k * .004, hz(n), 5.5, .15, (k - 2) * .25, 2.2); ring(DOWN + .01, hz(n) * 2.76, .7, .05, (k - 2) * .25, 1.5); }); air(DOWN, .5, .8, 380, .5, { rise: .002, send: 1.5 }); air(DOWN + .1, 5.0, .10, 2600, .5, { to: 900, rise: .3, send: 1.2 });
  for (let j = 0; j < 40; j++) air(DOWN + .3 + 3.2 * rnd() ** 1.6, .01, .10 * rnd(), 3000 + 4000 * rnd(), 4, { rise: .0006, pan: rnd() * 1.6 - .8 });
  // And something very small rocks on its edge until it stands.
  for (let k = 0, before = 0; k < 900; k++) { const t = DOWN + .2 + k * .011, now = Math.sign(rocks(t)); if (now !== before && k) { const e = Math.exp(-(t - DOWN) * .22), near = clamp((t - LEAVE - 1) / 3); wood(t, now > 0 ? 103 : 100, (.05 + .16 * near) * e, .1 * now, 0); } before = now; }
  air(0, 31, .010, 260, .5, { rise: 2 });
});
