// ---------------------------------------------------------------- what is heard

// Somebody walks round it: a step for every seventh of the way. Four notes for the one word, and five for the other, all on one chord.
const inverse = (from, to, p) => { let a = 0, b = 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (slow(m) < p) a = m; else b = m; } return mix(from, to, a); };
const STEPS = [...[.03, .16, .31, .47, .63, .79, .93].map((p) => [inverse(GO, THERE, p), 1]), ...[.06, .32, .62, .92].map((p) => [inverse(BACK, DUSK, p), .7])];
const FAST = [[0, 196], [.09, 293.66], [.18, 440], [.27, 587.33]], CHEAP = [[0, 523.25], [.16, 440], [.32, 329.63], [.48, 293.66], [.64, 130.81]];
stage.score((audio) => {
  const PER = audio.sampleRate; let s = 5; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const lid = audio.createDynamicsCompressor(); lid.threshold.value = -14; lid.knee.value = 4; lid.ratio.value = 14; lid.attack.value = .001; lid.release.value = .08; lid.connect(gain(.95, audio.destination));
  const all = gain(2.6, lid), court = audio.createConvolver(), long = audio.createBuffer(2, PER * 1.4, PER);
  // The court: a few hard answers from the two walls, then a short tail.
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .45; d[i] = low * Math.exp(-i / PER * 6) * .5; } for (const [at, v] of [[.021, .8], [.034, -.6], [.052, .5], [.071, .35]]) d[Math.floor((at + c * .004) * PER)] += v; }
  court.buffer = long; court.connect(gain(.42, all));
  const hiss = audio.createBuffer(1, PER * 5, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(to); };
  const both = (v) => { const g = gain(v, all); g.connect(gain(.8, court)); return g; };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); };
  const hit = (at, peak, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .003); g.gain.setTargetAtTime(0, at + .003, fall); return g; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], 0); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, at); return g; };
  // Air: open by day, closer by night, with one cricket.
  noise(0, stage.duration, filter("lowpass", 420, .3, line([[0, .06], [BACK, .06], [DUSK, .022], [ABOVE - .01, .022], [ABOVE, .07], [stage.duration - .3, .07], [stage.duration, 0]], all)));
  for (let at = DUSK - .9; at < ABOVE - .5; at += .78) for (let i = 0; i < 3; i++) tone("sine", 4150, at + i * .05, at + i * .05 + .04, hit(at + i * .05, .007 * ramp(at, DUSK - 1.2, DUSK), .012, both(1)));
  STEPS.forEach(([at, loud], i) => { const v = loud * (.85 + .3 * any()), f = i % 2 ? 1 : 1.12; tone("sine", 82 * f, at, at + .3, hit(at, .20 * v, .035, both(1))); noise(at, at + .1, filter("bandpass", 1500 * f, 1.1, hit(at, .24 * v, .009, both(1)))); noise(at + .07, at + .3, filter("bandpass", 3200, .8, hit(at + .075, .045 * v, .035, both(1)))); });
  // Struck stone: the tone, two that do not quite fit it, and the mallet.
  const ring = (at, f, v) => { for (const [k, a, d] of [[1, 1, .42], [2.76, .22, .13], [5.4, .08, .05]]) tone("sine", f * k, at, at + 2.4, hit(at, v * a, d, both(1))); noise(at, at + .05, filter("lowpass", 1400, .7, hit(at, v * .7, .006, both(1)))); };
  const play = (at, notes, v) => notes.forEach(([d, f]) => ring(at + d, f, v));
  play(.25, FAST, .13); play(THERE - .15, CHEAP, .13); play(LAMPS[0] + .06, FAST, .11); play(LAMPS[1] + .06, CHEAP, .11);
  const clack = (at, v) => { for (const [d, f, a] of [[0, 1900, 1], [.028, 900, .8]]) noise(at + d, at + d + .15, filter("bandpass", f, 1.2, hit(at + d, a * v, .012, both(1)))); tone("sine", 64, at, at + .5, hit(at, v * .9, .07, both(1))); };
  LAMPS.forEach((at, n) => { clack(at, .34); for (const [f, a] of [[100, 1], [200, .5], [300, .3]]) tone("sine", f * (1 + n * .003), at, ABOVE, hit(at, .009 * a, 99, all)); });
  // The projector: its fan, and a slide that falls into place.
  noise(SLIDES[0] - .05, ABOVE, filter("bandpass", 520, .6, hit(SLIDES[0] - .05, .022, 99, all)));
  for (const at of SLIDES) { noise(at - .11, at, filter("bandpass", 2600, 1.6, hit(at - .11, .13, .014, both(1)))); clack(at, .2); }
  // The pulse, two beats a second: a low stone, a clap of two boards, a tick, and a string that walks. It holds its breath for the lamps.
  const pulse = (from, to, full = 1) => { for (let i = 0; i < (to - from) * 4 - .01; i++) { const at = from + i / 4, beat = i % 2 === 0;
    if (beat) { const v = hit(at, .30 * full, .05, both(1)), o = audio.createOscillator(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(48, at + .09); o.connect(v); o.start(at); o.stop(at + .4); if (i % 4 === 2) for (const d of [0, .011]) noise(at + d, at + .2, filter("bandpass", 1700, .8, hit(at + d, .15 * full, .022, both(1)))); }
    noise(at, at + .06, filter("highpass", 6500, .7, hit(at, (beat ? .035 : .06) * full, .012, all)));
    const f = [98, 98, 146.83, 98, 110, 98, 146.83, 130.81][i % 8]; tone("triangle", f, at, at + .4, hit(at, .11 * full, .07, both(1))); tone("sine", f * 2, at, at + .3, hit(at, .04 * full, .05, both(1))); } };
  pulse(0, DUSK - .25, .9); pulse(LAMPS[1], ABOVE, 1); pulse(ANSWER, stage.duration - .5, .9);
  for (let at = LAMPS[1] + .5, i = 0; at < ABOVE - .1; at += .25, i++) ring(at, [392, 587.33, 440, 293.66][i % 4], .035);
  ring(stage.duration - .5, 196, .14); ring(stage.duration - .5, 587.33, .08); clack(stage.duration - .5, .26);
  // Morning. The answer costs one note.
  const sing = (at, notes) => notes.forEach(([d, f, g, l]) => { const o = audio.createOscillator(), v = gain(0, both(.8)), t = at + d; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + l); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.03, t + l * .3); v.gain.linearRampToValueAtTime(0, t + l); o.connect(v); o.start(t); o.stop(t + l + .02); });
  sing(ABOVE + .35, [[0, 2500, 3300, .09], [.13, 3300, 2700, .08], [.25, 2900, 3500, .11]]); ring(ANSWER, 523.25, .15); sing(ANSWER + 1.1, [[0, 2700, 3400, .08], [.12, 3400, 2600, .1]]);
});
