// ---------------------------------------------------------------- sound: one runner near, then the height, then the word

stage.score((audio) => {
  const PER = audio.sampleRate; let s = 11; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const all = gain(2.1, audio.destination), town = audio.createConvolver(), long = audio.createBuffer(2, PER * 3.2, PER);
  // The town answers: first the house fronts of one street, then a long tail of many.
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * (.10 + .4 * Math.exp(-i / PER * 3)); d[i] = low * Math.exp(-i / PER * 1.9) * .55; } for (const [at, v] of [[.031, .5], [.047, -.4], [.083, .3]]) d[Math.floor((at + c * .006) * PER)] += v; }
  town.buffer = long; town.connect(gain(.55, all));
  const hiss = audio.createBuffer(1, PER * 6, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 5); n.stop(to); };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const both = (v, wet = .5, side = 0) => { const g = audio.createStereoPanner(), i = gain(v, g); g.pan.value = side; g.connect(all); g.connect(gain(wet, town)); return i; };
  const hit = (at, peak, fall, into, rise = .003) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], 0); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, at); return g; };
  const END = stage.duration;
  // Air: the street, then wind with the climb, which stops where the word is read.
  noise(0, END, filter("lowpass", 260, .3, line([[0, .11], [2.4, .11], [6, .16], [TOP, .13], [END - .5, .10], [END, 0]], all)));
  noise(0, END, filter("bandpass", 620, .5, line([[0, .010], [2.4, .012], [4.2, .085], [6.4, .04], [11, .035], [12.9, .075], [TOP + .2, .010], [END - .5, .010], [END, 0]], all)));
  // His feet, 2.84 a second as he is drawn; they are lost below us. The breath goes with every fourth step.
  for (let i = 0; ; i++) { const at = (i + .25) / 2.84; if (at > 6.6) break; const v = Math.pow(1 - ramp(at, 1.6, 6.6), 1.7) * (.85 + .3 * any()), f = i % 2 ? 1 : 1.1, o = both(1, .25 + .7 * ramp(at, 1.5, 5), i % 2 ? .10 : -.10); tone("sine", 74 * f, at, at + .3, hit(at, .34 * v, .030, o)); noise(at, at + .12, filter("bandpass", 1250 * f, .9, hit(at, .36 * v, .010, o))); noise(at + .05, at + .3, filter("bandpass", 3600, .7, hit(at + .055, .10 * v, .030, o))); if (i % 4 === 0 && at < 3.4) noise(at, at + .6, filter("bandpass", 1500, .8, hit(at + .02, .050 * v, .09, o, .10))); }
  // The app: one soft wooden note for whatever it has to say, always the same two, never pleased or cross.
  const bar = (at, f, v, wet = .6, side = 0) => { const o = both(1, wet, side); for (const [k, a, d] of [[1, 1, .34], [3.93, .20, .07], [9.2, .05, .025]]) tone("sine", f * k, at, at + 3, hit(at, v * a, d, o)); noise(at, at + .04, filter("bandpass", 1800, .8, hit(at, v * .35, .004, o))); };
  const A = 220, up = (n) => A * 2 ** (n / 12);
  const say = (at, v = .15) => { bar(at, up(7), v); bar(at + .11, up(12), v * .8); };
  say(.12, .11); for (const at of [6.2, 9.5, 11.4]) say(at);
  // The dog, a street away, and nothing of the two minutes.
  for (const [d, v] of [[.02, 1], [.24, .7], [.52, .9]]) { const at = 7.4 + d, o = both(v, 1.3, -.35), e = hit(at, .55, .035, filter("bandpass", 760, 1.1, o), .012), t = tone("sawtooth", 330, at, at + .3, e); t.frequency.setValueAtTime(300, at); t.frequency.linearRampToValueAtTime(430, at + .035); t.frequency.exponentialRampToValueAtTime(210, at + .16); noise(at, at + .2, filter("bandpass", 1500, .7, hit(at, .26, .03, o, .012))); }
  // Every part of the word has its note while it is run: they lie on top of one another only when it is whole.
  const held = (f, from, to, v, side) => { for (const [k, a, off] of [[1, 1, 0], [1, .7, 1.7], [2, .22, -1.1]]) tone("triangle", f * k * 2 ** (off / 1200 * 4), from, END, filter("lowpass", f * 4, .4, line([[0, 0], [from, 0], [to, v * a], [TOP + .2, v * a * 1.25], [AGAIN[0], v * a * .55], [AGAIN[3], v * a * .7], [ANSWER, v * a], [MEET, v * a * .8], [END - .5, v * a * .6], [END, 0]], both(1, .6, side)))); };
  held(up(-12), 4.6, 7.6, .042, 0); held(up(-5), 7.95, 9.5, .030, -.4); held(up(2), 10.2, 12.1, .024, .4); held(up(7), 12.2, TOP, .020, -.2);
  // Oh. The highest note that was missing, and a low one under it.
  bar(OH, up(-12), .26, .9); bar(OH + .02, up(16), .13, 1.1); 
  // Ines writes: two notes the same, as there are two of them. Then he runs them.
  const ines = (at, f) => bar(at, f, .15, .8, .35); ines(REPLY, up(19)); ines(REPLY + .17, up(19));
  for (let i = 0; i < 12; i++) { const at = AGAIN[0] + i * (AGAIN[3] - AGAIN[0]) / 12, o = both(1, .9, .15); tone("sine", 78, at, at + .2, hit(at, .085, .025, o)); noise(at, at + .1, filter("bandpass", 1300, .9, hit(at, .075, .010, o))); }
  bar(AGAIN[1], up(12), .12, .8, .15); bar(AGAIN[3], up(16), .16, .9, .15);
  // The second runner: her feet are a little quicker, from the other side, and come nearer. Where they meet both stop, and the two notes of the app are hers and his.
  ines(ANSWER, up(19)); ines(ANSWER + .16, up(24));
  for (let i = 0; ; i++) { const at = ANSWER + .45 + i / 3.05; if (at > MEET - .1) break; const p = ramp(at, ANSWER, MEET), v = (.25 + .75 * p) * (.85 + .3 * any()), o = both(1, .7 - .3 * p, mix(-.7, -.1, p)); tone("sine", (i % 2 ? 88 : 96), at, at + .25, hit(at, .20 * v, .026, o)); noise(at, at + .1, filter("bandpass", i % 2 ? 1500 : 1660, .9, hit(at, .20 * v, .009, o))); noise(at + .05, at + .25, filter("bandpass", 3900, .7, hit(at + .05, .06 * v, .026, o))); }
  say(MEET + .12, .15); bar(MEET + .62, up(16), .12, 1, -.1);
});
