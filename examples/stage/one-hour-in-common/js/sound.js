// ---------------------------------------------------------------- sound: she is on the left, he on the right, and both are heard only while both are there
stage.score(async (audio) => {
  const out = audio.createGain(), squeeze = audio.createDynamicsCompressor(), r = dice(77), rate = audio.sampleRate; out.gain.value = 3.1; squeeze.threshold.value = -16; squeeze.ratio.value = 3; out.connect(squeeze).connect(audio.destination);
  const hiss = audio.createBuffer(1, rate * 4, rate), deep = audio.createBuffer(1, rate * 4, rate); { const a = hiss.getChannelData(0), b = deep.getChannelData(0); let k = 0; for (let i = 0; i < a.length; i++) { a[i] = r() * 2 - 1; k = (k + .02 * a[i]) / 1.02; b[i] = k * 3.5; } }
  // Two small rooms: early echoes on their own side.
  const side = (pan) => { const g = audio.createGain(), p = audio.createStereoPanner(), late = audio.createConvolver(), wet = audio.createGain(), b = audio.createBuffer(2, rate * .9, rate); for (const c of [0, 1]) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (r() * 2 - 1) * Math.exp(-i / rate * 7) * (i < 400 ? 0 : 1); } late.buffer = b; wet.gain.value = .16; p.pan.value = pan; g.connect(p).connect(out); g.connect(late).connect(wet).connect(out); return g; };
  const hers = side(-.55), his = side(.55), middle = side(0), room = (who) => who === "blue" ? hers : his;
  const puff = (to, t, long, freq, q, level, kind = "bandpass", from = hiss) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = from; f.type = kind; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(1e-4, t + long); n.connect(f).connect(g).connect(to); n.start(t, r() * 3, long + .02); return f; };
  const tone = (to, t, long, freq, level, { wave = "sine", rise = .003, end = freq } = {}) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = wave; o.frequency.setValueAtTime(freq, t); if (end !== freq) o.frequency.exponentialRampToValueAtTime(end, t + long); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + rise); g.gain.exponentialRampToValueAtTime(1e-4, t + long); o.connect(g).connect(to); o.start(t); o.stop(t + long + .02); };
  // Hers: flat keys, light and quick. His: an old board with deep keys, each with a way back up.
  for (const { t, who, c } of KEYS) {
    const v = .8 + .4 * r(), big = c === " " || c === "\n" || c === "back";
    if (who === "blue") { puff(hers, t, .022, big ? 2300 : 3600 + 900 * r(), 1.4, .20 * v); tone(hers, t, .03, big ? 420 : 620 + 90 * r(), .035 * v); }
    else { puff(his, t, .034, big ? 900 : 1500 + 350 * r(), 1.1, .30 * v); tone(his, t, .06, big ? 135 : 185 + 26 * r(), .15 * v, { end: 90 }); puff(his, t + .062 + .015 * r(), .016, 2600, 1.6, .07 * v); }
  }
  // The two streets, each as loud as there is light in that window: sparrows and a scooter there, cicadas by day and crickets in the evening here.
  const bed = (to, freq, level, loud) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = deep; n.loop = true; f.type = "lowpass"; f.frequency.value = freq; g.gain.setValueAtTime(1e-4, 0); for (let t = 0; t < stage.duration; t += .1) g.gain.linearRampToValueAtTime(level * loud(t) + 1e-4, t + .1); n.connect(f).connect(g).connect(to); n.start(0); };
  const there = (t) => light(t).left, day = (t) => light(t).sunny, dusk = (t) => light(t).lamp;
  bed(hers, 620, .06, there); bed(his, 330, .07, (t) => Math.max(day(t), dusk(t)));
  for (let t = .2; t < stage.duration; t += .16 + .5 * r()) { const v = there(t); if (v > .4 && r() < .62) for (let k = 0, n = 1 + Math.floor(r() * 3); k < n; k++) { const f = 3300 + 1300 * r(); tone(hers, t + k * .085, .05, f, .017 * v, { end: f * (.75 + .5 * r()), rise: .012 }); } }
  for (let t = .05; t < stage.duration - .1; t += .034) { const v = day(t); if (v > .05) puff(his, t, .03, 5200 + 500 * r(), 7, .030 * v * (.65 + .35 * Math.sin(t * 5.1))); }
  for (let t = .1; t < stage.duration; t += .43) { const v = dusk(t) * (1 - day(t)); if (v > .3) for (let k = 0; k < 3; k++) tone(his, t + k * .036, .03, 4150, .015 * v, { rise: .008 }); }
  // While the hours run, each whole hour is one tick.
  for (let i = 1, last = Math.floor(world(0) / 36e5); i < stage.duration * 240; i++) { const t = i / 240, h = Math.floor(world(t) / 36e5); if (h !== last && HOURS.every(([c]) => Math.abs(c - t) > .012)) { puff(middle, t, .03, 2100 + (h % 2) * 500, 5, .20); tone(middle, t, .03, 950 + (h % 2) * 130, .035); } last = h; }
  // Paper: laid down, drawn across the page, laid down.
  const lay = (to, t) => { puff(to, t, .09, 850, .8, .22); puff(to, t + .012, .05, 3000, .8, .07); };
  lay(his, NOTED + .28); for (let k = 0; k < 26; k++) puff(k < 13 ? his : hers, WIDE + .2 + k * .026, .07, 1700 + 60 * k, .8, .085 * Math.sin(Math.PI * (k + .5) / 26)); lay(hers, WIDE + .93); lay(hers, REPLY - .04); lay(middle, LAST + .14);
  tone(hers, MORNING - .32, .09, 190, .10, { end: 120 }); puff(hers, MORNING - .32, .04, 1200, 1, .10);
  // The tune: his voice is low and wooden, hers is glass. Each has half of a phrase, and leaves it open where the other comes in.
  const N = { D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, F4: 369.99, G4: 392, A4: 440, B4: 493.88, D5: 587.33, E5: 659.26, F5: 739.99, A5: 880, B5: 987.77 };
  const wood = (t, n, v = 1, long = 1.7) => { const f = N[n]; tone(his, t, long, f, .11 * v, { rise: .012 }); tone(his, t, long * .35, f * 3.99, .018 * v); tone(his, t, long * .6, f * 2, .026 * v, { rise: .01 }); };
  const glass = (t, n, v = 1, long = 2) => { const f = N[n]; tone(hers, t, long, f, .068 * v, { rise: .004 }); tone(hers, t, long * .5, f * 2.76, .012 * v); tone(hers, t, long * .8, f * 1.003, .03 * v); };
  wood(.1, "D4"); glass(.1, "A5", .7); wood(1.2, "E4", .8); glass(1.75, "F5", .8); wood(2.3, "G4", .8); glass(2.85, "E5", .8); wood(3.4, "A4", .8); glass(3.4, "D5", .8);
  wood(NOTED + .3, "D4", .9); wood(NOTED + 1.1, "E4", .8); wood(NOTED + 1.9, "G4", .8); wood(NOTED + 2.7, "A4", .9, 1.2);
  glass(MORNING - .3, "A5", .9); glass(WIDE + .95, "F5", .9); glass(REPLY + .2, "E5", .8); glass(REPLY + 1, "D5", .7); glass(REPLY + 1.7, "A5", .55, 1);
  wood(LINE + .1, "D4"); wood(LINE + .7, "E4", .8); wood(LINE + 1.2, "G4", .8); glass(LINE + 1.75, "A5", .9); glass(LINE + 2.2, "F5", .9); glass(LINE + 2.7, "E5", .9); wood(LINE + 3.1, "D4", .9); glass(LINE + 3.1, "D5", .9);
  wood(MONDAY[0], "A4", .9, .9); glass(MONDAY[1], "F5", .9, .9); wood(MONDAY[2], "A4", .9, .9); glass(MONDAY[3], "F5", .8, 1); wood(MONDAY[3], "D4", .8, 1);
  wood(AWAY + .1, "D4", .8); wood(AWAY + .85, "E4", .7, 1.1);
  for (const n of ["D3", "A3", "F4"]) tone(middle, HERE - .1, 5.8, N[n], .035, { rise: 1.1 });
  wood(TWO, "D4"); glass(TWO, "F5"); wood(TWO + .8, "G4", .9); glass(TWO + .8, "B5", .8); wood(TWO + 1.6, "A4", .9); glass(TWO + 1.6, "A5", .8); wood(TWO + 2.4, "E4", .8); glass(TWO + 2.4, "E5", .8); wood(LAST + 1.24, "D4", 1, 1.7); glass(LAST + 1.24, "D5", 1, 1.7);
  out.gain.setValueAtTime(3.1, 29.4); out.gain.linearRampToValueAtTime(1e-3, 29.98);
});
