// ---------------------------------------------------------------- the sound: a pool heard from a towel, cicadas, plastic, one splash, and a tune in no hurry

stage.score((audio) => {
  const PER = audio.sampleRate, any = dice(9), END = stage.duration;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(1.5, audio.destination); all.gain.setValueAtTime(1.5, END - .6); all.gain.linearRampToValueAtTime(0, END);
  const hall = audio.createConvolver(), tail = audio.createBuffer(2, PER * .9, PER); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * exp(-i / PER * 7) * .35; } } hall.buffer = tail; hall.connect(gain(.22, all));
  const hiss = audio.createBuffer(1, PER * 4, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const both = (v) => { const g = gain(v, all); g.connect(gain(.6, hall)); return g; }, filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], max(0, points[0][0])); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, max(0, at)); return g; };
  const hit = (at, peak, fall, to) => { const g = gain(0, to); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .002); g.gain.setTargetAtTime(0, at + .002, fall); return g; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(max(0, from), any() * 3); n.stop(to); };
  const tone = (f, at, long, into, to = f) => { const o = audio.createOscillator(); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + long); o.connect(into); o.start(at); o.stop(at + long * 3 + .05); };
  // The place. "It is very quiet here": and so it is, cicadas and all, until it is not.
  const HUSH = EDGE + 1.05, place = (v) => line([[0, v * .6], [.4, v], [HUSH, v], [HUSH + .25, v * .10], [SPLASH, v * .10], [SPLASH + 1.2, v * .8], [TOWEL + .5, v], [END - .8, v], [END, 0]], all);
  { const g = place(.040), a = audio.createGain(), o = audio.createOscillator(), p = audio.createGain(); a.gain.value = .5; o.type = "triangle"; o.frequency.value = 21; p.gain.value = .5; o.connect(p).connect(a.gain); o.start(0); o.stop(END); a.connect(g); noise(0, END, filter("bandpass", 5400, 9, a)); noise(0, END, filter("bandpass", 6900, 12, a)); }
  { const g = place(.055); noise(0, END, filter("lowpass", 420, .4, g)); for (let at = .2; at < END - .6; at += .35 + any() * .7) { const f = 380 + any() * 700; noise(at, at + .4, filter("bandpass", f, 3, line([[at, 0], [at + .06 + any() * .08, .8 + any()], [at + .34, 0]], g))); } }
  // A key put down: two plates of plastic, and a little air.
  const clack = (at, v = 1, low = 1) => { for (const [f, a, d] of [[1180, .5, .012], [2130, .34, .008], [3470, .18, .005], [420, .5, .016]]) tone(f * low * (.97 + .06 * any()), at, .05, hit(at, .17 * v * a, d, both(1))); noise(at, at + .05, filter("bandpass", 2600 * low, .9, hit(at, .22 * v, .005, both(1)))); };
  const pat = (at, v = 1) => { noise(at, at + .12, filter("lowpass", 900, .5, hit(at, .20 * v, .02, both(1)))); tone(190, at, .08, hit(at, .11 * v, .025, both(1)), 120); };      // on a towel
  // A string, plucked near the middle with a thumb.
  const strings = {}, pluck = (at, n, v = .5) => { const f = 440 * 2 ** ((n - 69) / 12), b = strings[n] ??= (() => { const len = floor(PER * 2.2), out = audio.createBuffer(1, len, PER), d = out.getChannelData(0), N = PER / f - .5, k = floor(N), part = N - k; let low = 0; for (let i = 0; i < k + 2; i++) { low += (any() * 2 - 1 - low) * .32; d[i] = low; } for (let i = k + 2; i < len; i++) { const a = d[i - k] * (1 - part) + d[i - k - 1] * part, c = d[i - k - 1] * (1 - part) + d[max(0, i - k - 2)] * part; d[i] = (a + c) * .5 * .9965; } let top = 0; for (const x of d) top = max(top, abs(x)); for (let i = 0; i < len; i++) d[i] *= min(1, i / 60) * min(1, (len - i) / 4000) / top; return out; })(); const s = audio.createBufferSource(); s.buffer = b; s.connect(gain(v * .30, both(1))); s.start(at); };
  const tune = (at, notes, v = .8) => notes.forEach(([d, n, k = 1]) => pluck(at + d, n, v * k)), bass = (at, notes) => notes.forEach(([d, n]) => pluck(at + d, n, .9));
  bass(.1, [[0, 41], [1.2, 48], [2.4, 41]]); tune(.1, [[.02, 65, .4], [.04, 69, .5], [.6, 72], [.98, 74], [1.24, 72, .7], [1.8, 69], [2.4, 67, .8], [2.78, 69]]);
  // Tuesday is the wrong note; Wednesday is the right one.
  bass(POOL + .1, [[0, 43], [1.2, 50], [2.4, 48]]); tune(POOL + .1, [[.02, 67, .4], [.04, 70, .5], [.3, 74], [.86, 75], [1.42, 75, .5], [1.80, 76, 1.1], [2.4, 74, .7], [2.62, 72], [3.1, 70, .7]]);
  noise(6.3, 6.55, filter("bandpass", 1900, 1.2, line([[6.3, 0], [6.36, .07], [6.5, 0]], both(1)))); clack(6.74, .35, 1.3);
  tune(EDGE + .1, [[0, 69, .8], [.38, 72, .7], [.92, 77, .5]]);
  clack(1.60, .3); clack(2.06, .5); clack(2.42, .9, .9); clack(8.43, .5, .85); clack(8.80, .55, .85); clack(8.92, .30, 1.7); clack(JUMP - .02, .7, .8);
  // The splash.
  tone(150, SPLASH, .16, hit(SPLASH, .34, .07, both(1)), 48); for (const [f, v, up, down] of [[700, .56, .03, .6], [2300, .34, .06, .85], [5200, .16, .10, 1.1]]) noise(SPLASH, SPLASH + down + .1, filter("bandpass", f, .6, line([[SPLASH, 0], [SPLASH + up, v], [SPLASH + up + .16, v * .45], [SPLASH + down, 0]], both(1))));
  for (let i = 0; i < 46; i++) { const at = SPLASH + .25 + 1.1 * any() ** 1.3, f = 700 + 1500 * any(); tone(f, at, .035, hit(at, .05 * (1 - (at - SPLASH) / 1.7) * (.4 + any()), .016, both(1)), f * 1.6); }
  clack(SPLASH + .37, .55); clack(SPLASH + .43, .5, 1.1);
  // On the towel.
  bass(TOWEL + .1, [[0, 41], [.8, 48], [1.6, 46], [2.4, 48]]); tune(TOWEL + .1, [[.4, 69, .6], [.8, 72, .8], [1.06, 74, .6], [1.6, 77], [2.0, 74, .6], [2.4, 72, .8], [2.8, 70, .6], [3.06, 67, .6]]);
  pat(ROOM + .09, .8); pat(ROOM + .30, .8); for (const at of QU) for (const d of [.28, .62, .96]) pat(at + d, d > .9 ? 1.3 : .9); for (let n = 1; TOWEL + (n - .15) * .8 < DESK - .1; n++) { const at = TOWEL + (n - .15) * .8; tone(620, at, .05, hit(at, .10, .014, both(1)), 520); pat(at + .67, .5); }
  // To the office and back: a sigh, three hops, one stroke, and off it goes.
  noise(15.2, 16.0, filter("bandpass", 620, .8, line([[15.25, 0], [15.55, .10], [15.95, 0]], both(1)))); bass(DESK + .3, [[0, 38], [1.3, 36]]); for (const at of [16.41, 16.86]) clack(at, .8, .85); clack(17.31, .8, .75);
  clack(PRESS, 1.5, .62); tone(170, PRESS, .06, hit(PRESS, .30, .03, both(1)), 90); clack(PRESS + .15, .7, .95); tune(PRESS + .04, [[0, 60, .5], [.05, 65, .6], [.10, 69, .6], [.15, 72, .7], [.20, 77, .8]]); noise(PRESS, PRESS + .4, filter("highpass", 1800, .5, line([[PRESS, 0], [PRESS + .14, .06], [PRESS + .34, 0]], both(1))));
  for (const at of [BACK + .42, BACK + .78]) clack(at, .6, .85); clack(BACK + 1.34, .5, .8); clack(BACK + 1.56, 1.0, .75);
  bass(BACK + .1, [[0, 43], [.75, 48], [1.55, 41]]); tune(BACK + .1, [[.0, 70, .5], [.4, 74, .6], [.75, 72, .6], [1.55, 60, .5], [1.60, 65, .55], [1.65, 69, .6], [1.70, 74, .8]]);
});
