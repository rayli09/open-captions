// ---------------------------------------------------------------- the sound: birds that stop, an eclipse's worth of nothing, and what comes after
stage.score((audio) => {
  const PER = audio.sampleRate, END = stage.duration, any = dice(20477), hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; };
  const all = gain(0, audio.destination); all.gain.setValueAtTime(0, 0); all.gain.linearRampToValueAtTime(1.38, .15); all.gain.setValueAtTime(1.38, END - 1.3); all.gain.linearRampToValueAtTime(0, END - .03);
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const side = (x, to) => { const p = audio.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
  const hall = audio.createConvolver(), echo = audio.createBuffer(2, PER * 2.6, PER); for (let k = 0; k < 2; k++) { const d = echo.getChannelData(k); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / PER * 2.6); } } hall.buffer = echo; hall.connect(gain(.55, all));
  const hiss = audio.createBuffer(1, PER * 5, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(Math.min(to, END)); };
  const hit = (at, peak, fall, into, rise = .004) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  // A whistle that glides through its notes, [seconds, hertz], with a swell for each.
  const whistle = (at, notes, loud, into, kind = "sine") => { const o = audio.createOscillator(), g = gain(0, into); o.type = kind; o.connect(g); let t = at; o.frequency.setValueAtTime(notes[0][1], at); for (const [long, from, to = from] of notes) { o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + long * .25); g.gain.linearRampToValueAtTime(0, t + long * .95); t += long; } o.start(at); o.stop(t + .02); };
  const near = (x, wet) => { const p = side(x, all); p.connect(gain(wet, hall)); return p; };
  // Three kinds of birds. How many sing follows the light on the page, and the last one notices too late.
  const BIRDS = [
    (at, l, to) => { const a = 4300 + any() * 300; whistle(at, [0, 1, 2].flatMap(() => [[.13, a, a * .97], [.15, a * .76, a * .74], [.03, a * .76]]), l, to); },
    (at, l, to) => whistle(at, Array.from({ length: 3 + Math.floor(any() * 4) }, () => { const f = 3000 + any() * 1400; return [.07 + any() * .05, f, f * (.7 + any() * .5)]; }), l * .9, to),
    (at, l, to) => whistle(at, [[.24, 2050, 2300], [.18, 2600, 2450], [.30, 1850, 1980], [.05, 2400], [.10, 3300, 4100], [.08, 4000, 3000]], l, to),
  ];
  for (let t = .25; t < DARK - 1.6;) { const seen = opened(sun(apart(t)).light[1]) * sun(apart(t)).light[1]; BIRDS[Math.floor(any() * 3)](t, (.10 + any() * .20) * Math.min(1, seen + .25), near(any() * 1.6 - .8, .35)); t += (.16 + any() * .5) / Math.max(.10, seen ** 1.8); }
  BIRDS[2](DARK - 1.05, .10, near(-.5, .6));
  // The leaves, as much as there is wind.
  const leaves = gain(0, all); noise(0, END, filter("bandpass", 3100, .45, leaves)); noise(0, END, filter("lowpass", 420, .3, gain(.9, leaves)));
  for (let t = 0; t <= END; t += .2) leaves.gain.linearRampToValueAtTime((.046 + .020 * Math.sin(t * 1.13) + .012 * Math.sin(t * 2.3 + 1)) * mix(1, .05, soft((t - 7) / (DARK - 7))), t + .001);
  // The pointer: a click, and a small no.
  const click = (at, l) => { noise(at, at + .03, filter("bandpass", 2600, 1.2, hit(at, l, .004, all, .001))); whistle(at, [[.03, 900, 500]], l * .3, all); }; click(CLICK, .5); click(CLICK + .09, .3); whistle(CLICK + .16, [[.09, 262], [.03, 262], [.14, 208]], .10, near(-.6, .2), "triangle");
  // Hens talk through a nose: a saw through two filters, a little up and then down.
  const cluck = (at, l, x, f = 330, long = .11) => { const p = near(x, .12), body = gain(1, p), o = audio.createOscillator(), g = hit(at, l, long * .4, filter("bandpass", 950, 2.2, body), .012); o.type = "sawtooth"; o.connect(g); g.connect(filter("bandpass", 2300, 4, gain(.35, body))); o.frequency.setValueAtTime(f, at); o.frequency.linearRampToValueAtTime(f * 1.3, at + long * .35); o.frequency.linearRampToValueAtTime(f * .8, at + long); o.start(at); o.stop(at + long * 3); };
  for (const [at, l, x, f, long] of [[4.9, .34, -.4, 340], [5.12, .26, -.4, 330], [5.9, .30, .3, 300], [6.55, .34, -.1, 360], [6.72, .24, -.1, 350], [6.88, .40, -.1, 420, .22], [7.7, .26, .4, 310], [11.4, .16, .5, 310], [11.62, .13, .5, 300], [12.5, .12, .5, 330], [16.1, .16, .4, 330], [18.2, .13, .5, 300], [18.42, .11, .5, 290]]) cluck(at, l * 1.5, x, f, long);
  // The dark: first nothing. Then two low notes from a long way off.
  const swell = (at, to, notes, loud, rise) => notes.forEach((n, i) => { const g = gain(0, all); g.connect(gain(.7, hall)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud / (1 + i * .3), at + rise); g.gain.setTargetAtTime(0, to, .9); for (const [k, a] of [[1, 1], [2.003, .22], [2.996, .08]]) { const o = audio.createOscillator(); o.frequency.value = hz(n) * k; o.connect(gain(a, g)); o.start(at); o.stop(END); } });
  swell(DARK + .5, STAYS + .1, [38, 50, 57], .036, 2.2); swell(STAYS, HENS + .2, [43, 55, 62, 66], .034, .9); swell(HENS + .1, END - .6, [38, 50, 57, 61, 66], .034, .8);
  // Fifteen flowers, a note for each; and one for each new line.
  const bell = (at, n, l, x = 0) => { const p = near(x, .8); for (const [k, a, d] of [[1, 1, .5], [2.0, .25, .25], [4.02, .10, .08]]) { const o = audio.createOscillator(); o.frequency.value = hz(n) * k; o.connect(hit(at, l * a, d, p, .006)); o.start(at); o.stop(at + 3); } };
  const TUNE = [66, 69, 74, 73, 69, 66, 64, 69, 73, 76, 74, 69, 66, 69, 78]; TUNE.forEach((n, i) => bell(DARK + 1.3 + i * .165, n, .055 + .022 * (i % 3 === 0), .2 + i / 25));
  bell(STAYS, 62, .13, -.3); bell(STAYS + 1.1, 66, .07, -.3);
  // Crickets, who believe it.
  const crickets = gain(0, near(.55, .3)); crickets.gain.setValueAtTime(0, DARK + 2.2); crickets.gain.linearRampToValueAtTime(1, DARK + 5); for (let t = DARK + 2.3; t < END - .3; t += .62 + any() * .05) for (let k = 0; k < 3; k++) whistle(t + k * .045, [[.034, 4350, 4300]], .020, crickets);
  // The door of the hen house, the tick, and one word from inside.
  noise(HENS - .2, HENS - .1, filter("bandpass", 620, 2, hit(HENS - .17, .9, .018, near(.5, .3), .002))); whistle(HENS - .17, [[.07, 190, 140]], .25, near(.5, .3)); bell(HENS + .7, 69, .10, -.4); bell(HENS + .85, 74, .11, -.4); cluck(22.7, .15, .5, 270, .16); cluck(23.0, .11, .5, 235, .26);
});
