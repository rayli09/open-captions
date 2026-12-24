// ---- The sound: metal, a sticky roller, paper, and seven notes. The second time there is a silence among them. ----
stage.score((audio) => {
  const RATE = audio.sampleRate, all = audio.createDynamicsCompressor(), full = audio.createGain(); all.threshold.value = -20; all.ratio.value = 3.5; all.attack.value = .0005; full.gain.value = 1.08; all.connect(full).connect(audio.destination);
  let last = 11; const rnd = () => (last = last * 16807 % 2147483647) / 2147483647, buffer = (n, ch, f) => { const b = audio.createBuffer(ch, RATE * n, RATE); for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = f(i / RATE); } return b; };
  const hiss = buffer(3, 1, () => rnd() * 2 - 1), hall = audio.createConvolver(), wet = audio.createGain(); hall.buffer = buffer(1.6, 2, (t) => (rnd() * 2 - 1) * Math.exp(-t * 4.2) * (t < .012 ? t / .012 : 1)); wet.gain.value = .16; hall.connect(wet).connect(all);
  const out = (pan = 0, send = 1) => { const p = audio.createStereoPanner(), s = audio.createGain(); p.pan.value = pan; s.gain.value = send; p.connect(all); p.connect(s).connect(hall); return p; };
  const env = (points) => { const g = audio.createGain(); g.gain.setValueAtTime(0, 0); points.forEach(([t, v], i) => i ? g.gain.linearRampToValueAtTime(v, t) : g.gain.setValueAtTime(v, t)); return g; };
  const air = (t, long, loud, f, q = 1, { to = f, type = "bandpass", pan = 0, rise = .01, send = .6 } = {}) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + long); n.connect(b).connect(env([[t, 0], [t + rise, loud], [t + long, 0]])).connect(out(pan, send)); n.start(t, rnd() * 2); n.stop(t + long + .02); };
  const ring = (t, f, long, loud, pan = 0, send = 1, type = "sine") => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .0015); g.gain.setTargetAtTime(0, t + .0015, long / 4); o.connect(g).connect(out(pan, send)); o.start(t); o.stop(t + long * 1.6); };
  const thud = (t, loud, f = 62) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.setValueAtTime(f * 2.4, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); g.gain.setValueAtTime(loud, t); g.gain.setTargetAtTime(0, t + .01, .07); o.connect(g).connect(out(0, .5)); o.start(t); o.stop(t + .6); air(t, .05, loud * .5, 700, .7); };
  // Lead alloy against lead alloy: dull, with a short bright edge.
  const clack = (t, loud, k = 1, pan = 0) => { air(t, .018, loud * .9, 4200 * k, .9, { pan, rise: .001 }); [1870, 2710, 3950, 5480].forEach((f, i) => ring(t, f * k * (1 + rnd() * .01), .07 + .05 / (i + 1), loud * .22 / (1 + i * .5), pan)); ring(t, 310 * k, .06, loud * .5, pan); };
  // A felt hammer on a string.
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), key = (t, n, loud = .2, long = 1.8, pan = 0) => { [[1, 1], [2, .32], [3.01, .13], [4.03, .05]].forEach(([k, a]) => ring(t, hz(n) * k, long / Math.sqrt(k), loud * a, pan, 1.6)); air(t, .03, loud * .16, 900, .8, { pan }); };
  const pad = (from, to, notes, loud) => notes.forEach((n, i) => { for (const off of [-5, 5]) { const o = audio.createOscillator(), f = audio.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = off + i; f.type = "lowpass"; f.frequency.value = 380; o.connect(f).connect(env([[from, 0], [from + 1.2, loud], [Math.max(from + 1.3, to - .8), loud], [to + .5, 0]])).connect(out(off / 12, 1)); o.start(from); o.stop(to + .6); } });

  const TUNE = [62, 65, 69, 70, 69, 65, 64], roll = (from, long, loud) => { air(from, long, .10 * loud, 1500, .7, { to: 2300, rise: .3 }); for (let t = from; t < from + long - .1; t += .008 + .016 * rnd()) air(t, .012, loud * (.05 + .13 * rnd() * Math.sin(Math.PI * (t - from) / long)), 1800 + 3800 * rnd(), 2, { rise: .001, pan: .9 - 1.8 * (t - from) / long }); };
  const paper = (from, long, loud) => { for (let t = from; t < from + long; t += .006 + .02 * rnd()) air(t, .016, loud * (.04 + .22 * rnd() * rnd()), 2600 + 4200 * rnd(), 1.4, { rise: .001, pan: 1.2 * (t - from) / long - .6 }); air(from, long, .09 * loud, 700, .8, { to: 1500, rise: long * .5 }); };
  pad(0, 7.4, [38, 45, 53], .030); pad(7.5, 11.3, [36, 43, 52], .030); pad(11.5, 15.8, [34, 41, 50], .028); pad(16, 22.8, [33, 40, 49], .028); pad(23, 26.8, [34, 41, 50, 57], .030); pad(27, 32.4, [38, 45, 54, 57], .036);
  TUNE.forEach((n, i) => { const t = AT.set + .5 + i * .5; clack(t, .55, 1 + .04 * (i % 3), .6 - i * .2); thud(t, .16, 95); key(t, n, .15, 1.4, .3 - i * .1); });
  roll(AT.ink, 2.2, 1); roll(AT.again, 1, 1.1); for (const [t, k] of [[AT.lay + .13, 1], [AT.press + .13, 1]]) { air(t - .12, .12, .16, 900, .7, { rise: .1 }); thud(t, .85 * k, 48); clack(t + .02, .22, .6); }
  paper(AT.peel, 1.05, 1); paper(AT.peel + 1.5, 1.1, 1); paper(AT.lift, 1, 1); paper(AT.lift + 1.5, 1, 1);
  // The line as it reads: seven notes on end; and then three, nothing, four.
  TUNE.forEach((n, i) => key(AT.peel + 2.25 + i * .15, n, .20, 1.3, .3 - i * .1));
  TUNE.forEach((n, i) => key(AT.lift + 2.0 + i * .15 + (i > 2 ? .45 : 0), i === 6 ? 62 : n, .22, 1.8, .3 - i * .1));
  SIGNS.forEach(([t, long], i) => { air(t, long, .34, 2900 + i * 160, 1.1, { rise: .02, send: .3 }); for (let u = t; u < t + long; u += .011) air(u, .008, .12 * rnd(), 5200, 2, { rise: .001 }); clack(t, .05, .5); }); thud(AT.mark, .15, 120); key(14.5, 57, .16, 2.4); key(14.5, 50, .16, 2.4);
  air(AT.slide, .5, .22, 1300, 2.2, { to: 2500, rise: .2 }); ring(AT.slide + .45, 1480, .2, .05); clack(AT.slide + .5, .30, .9, -.4);
  // The space: one dull knock, all by itself.
  clack(AT.drop, .46, .72); thud(AT.drop, .36, 74); clack(AT.drop + .2, .22, .74); key(AT.drop + .5, 45, .2, 3); key(20, 52, .14, 2.6); key(20.5, 57, .14, 2.6);
  key(AT.right, 38, .24, 5); key(AT.right, 50, .16, 4); TUNE.slice(0, 3).forEach((n, i) => key(29 + i * .25, n, .17, 3)); TUNE.slice(3).forEach((n, i) => key(30.25 + i * .25, i === 3 ? 62 : n, .17, 3.5));
});
