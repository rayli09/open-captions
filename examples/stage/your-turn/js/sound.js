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
  // Every leaf is a tick of its own edge and a breath; quick ones run together into the sound of a thumb.
  full.gain.value = 1.45; GO.forEach((t, k) => { const slow = clamp((HOLD[k] - .125) / .6), pan = -.1 + .2 * rnd(); air(t, .011 + .02 * slow, .20 + .10 * rnd(), 2300 + 900 * rnd(), 1.4, { rise: .0005, pan: .3, send: .4 }); if (slow > .05) { air(t, HOLD[k], .16 * slow + .05, 700, .6, { to: 2200, rise: HOLD[k] * .5, pan }); air(t + HOLD[k] * .93, .05, .22, 900, .8, { rise: .002, pan: -.4 }); } else air(t + .01, .07, .07, 1300, .6, { rise: .02, pan }); if (k % 2 === 0) thud(t + .01, .035, 130); });
  // What happens in the corner is a small piano: a note where the letter lands, higher the higher it jumped.
  const when = (n) => GO[n + 2] ?? 0, key = (t, n, loud, pan = 0, long = .9) => { const f = hz(n); [[1, 1, 1], [2.001, .5, .6], [3.003, .22, .4], [4.02, .1, .25]].forEach(([m, a, l]) => ring(t, f * m, long * l, loud * a, pan, 1.2)); };
  HOPS.forEach(([a, b, , x], k) => { const n = [64, 67, 72, 71, 72, 79, 67, 64, 67, 71, 60, 64, 67, 79][k]; key(when(a) + .02, n - 5, .05, x - .5); key(when(b), n, .20, x - .5); key(when(b), n - 12, .10, x - .5); });
  key(when(HIT), 91, .20, .1, .5); [[.497, 88], [1.10, 86], [1.62, 84], [2.06, 83], [2.42, 81]].forEach(([s, n], k) => key(when(HIT) + s, n, .15 - .02 * k, .2 + .15 * k, .4));
  for (let k = 0; k < 9; k++) key(when(114) + k * .15, 74 + k, .05, -.5 + k * .04, .2); key(when(135), 84, .20, 0, 1.2);
  // The pen, for as long as it writes; and what it wrote.
  for (let i = 0; i < 40; i++) { const t = when(137) + i * (when(169) - when(137)) / 40; air(t, .05, .06 + .05 * rnd(), 3800 + 1600 * rnd(), 2.5, { rise: .012, pan: i / 60 }); }
  [60, 64, 67, 72, 76].forEach((n, k) => key(when(172) + k * .05, n, .12, (k - 2) * .2, 2.4));
  [[0, 67], [.28, 71], [.56, 74]].forEach(([d, n]) => { key(when(ASK[0]) + d, n, .17, .1, 2); }); [[0, 55], [0, 62]].forEach(([d, n]) => key(when(ASK[0]) + d, n, .10, -.2, 3));
  air(0, 30, .010, 240, .5, { rise: 1 });
});
