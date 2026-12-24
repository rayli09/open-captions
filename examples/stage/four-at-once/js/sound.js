// The sound: four instruments that speak in the rhythm of the words, and when they are taken
// apart they were playing one piece in F all along. No voices are made. [note, when, how long].
stage.score((audio) => {
  const out = audio.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 3; out.release.value = .2;
  const last = audio.createGain(); last.gain.value = .85; last.gain.setValueAtTime(.85, stage.duration - .4); last.gain.linearRampToValueAtTime(0, stage.duration); out.connect(last).connect(audio.destination);
  const chance = ((n) => () => (n = (n * 16807) % 2147483647) / 2147483647)(41), hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = chance() * 2 - 1; }
  const room = audio.createConvolver(), tail = audio.createBuffer(2, audio.sampleRate * .9, audio.sampleRate);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (chance() * 2 - 1) * Math.exp(-i / audio.sampleRate * 7) * .5; }
  room.buffer = tail; const wet = audio.createGain(); wet.gain.value = .22; room.connect(wet).connect(out);
  const seat = (x, loud = 1) => { const p = audio.createStereoPanner(), g = audio.createGain(); p.pan.value = x; g.gain.value = loud; g.connect(p); p.connect(out); p.connect(room); return g; };
  const osc = (type, f, at, till, to) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(Math.max(0, at)); o.stop(till); return o; };
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const swell = (at, long, loud, up, down, to) => { const g = audio.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + up); g.gain.setTargetAtTime(loud * .7, at + up, .12); g.gain.setTargetAtTime(0, at + Math.max(long, up), down); g.connect(to); return g; };
  const bend = (o, f, at, long, from, by = .006) => { o.frequency.setValueAtTime(f * from, at); o.frequency.exponentialRampToValueAtTime(f, at + .06); for (let k = 0; at + .25 + k * .09 < at + long; k++) o.frequency.linearRampToValueAtTime(f * (1 + (k % 2 ? -by : by)), at + .25 + k * .09); };
  const cello = ([m, at, long], loud, to) => { if (at < 0) return; const f = hz(m), g = swell(at, long, .155 * loud, .05, .07, to), body = filter("peaking", 230, 1.2, filter("lowpass", 1500, .6, g)); body.gain.value = 7; for (const d of [.9985, 1.0015]) bend(osc("sawtooth", f, at, at + long + .6, body), f * d, at, long, .97);
    const bow = audio.createBufferSource(), b = swell(at, .05, .05 * loud, .01, .03, to); bow.buffer = hiss; bow.connect(filter("bandpass", 2100, 1, b)); bow.start(at, chance()); bow.stop(at + .3); };
  const clarinet = ([m, at, long], loud, to) => { if (at < 0) return; const f = hz(m), g = swell(at, long, .17 * loud, .025, .035, to), wood = filter("lowpass", Math.min(4200, f * 4.5), .8, g); bend(osc("square", f, at, at + long + .4, wood), f, at, long, .985, .002); };
  const trumpet = ([m, at, long], loud, to) => { if (at < 0) return; const f = hz(m), g = swell(at, long, .34 * loud, .02, .045, to), mute = filter("bandpass", 900, 1.6, g), top = filter("peaking", 1500, 2, mute); top.gain.value = 9; mute.frequency.setValueAtTime(650, at); mute.frequency.linearRampToValueAtTime(1700, at + Math.min(.16, long * .6)); mute.frequency.linearRampToValueAtTime(800, at + long + .05); bend(osc("sawtooth", f, at, at + long + .4, top), f, at, long, .96); };
  const toy = ([m, at], loud, to) => { const f = hz(m); [[1, .30, .55], [2.76, .10, .25], [5.4, .05, .10], [1.004, .16, 1.1]].forEach(([k, a, fall]) => { const g = audio.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(a * loud, at + .003); g.gain.setTargetAtTime(0, at + .003, fall * .6); g.connect(to); osc("sine", f * k, at, at + 5, g); });
    const tick = audio.createBufferSource(), g = swell(at, .004, .10 * loud, .001, .006, to); tick.buffer = hiss; tick.connect(filter("bandpass", 2900, 2, g)); tick.start(at, chance()); tick.stop(at + .08); };
  const noise = (at, long, f, q, loud, to, up = .01) => { const n = audio.createBufferSource(), g = swell(at, long, loud, up, .04, to); n.buffer = hiss; n.loop = true; n.connect(filter("bandpass", f, q, g)); n.start(at, chance()); n.stop(at + long + .5); };
  const knock = (at, loud) => { const g = swell(at, .02, .5 * loud, .002, .05, out), o = osc("sine", 120, at, at + .5, g); o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(52, at + .09); noise(at, .008, 2400, .8, .5 * loud, seat(0), .001); };
  const fork = (at, f, loud, x) => { const to = seat(x); [1, 2.32, 4.25, 6.1].forEach((k, i) => { const g = audio.createGain(); g.gain.setValueAtTime(loud * [.05, .07, .04, .02][i], at); g.gain.setTargetAtTime(0, at, .16 / (i + 1)); g.connect(to); osc("sine", f * k, at, at + 1.2, g); }); noise(at, .004, 5200, 1, .07 * loud, to, .001); };
  const G = seat(-.35), M = seat(.3), D = seat(-.05), K = seat(.12);
  // What each one says, in notes.
  const story = [[50, 0, .1], [53, .125, .22], [57, .375, .2], [55, .625, .1], [46, .75, .16], [50, .95, .14], [53, 1.125, .16], [50, 1.32, .14], [46, 1.5, .2], [48, 1.75, .1], [50, 1.875, .2], [46, 2.1, .35], [48, 2.875, .2], [52, 3.125, .1], [55, 3.25, .16], [52, 3.45, .14], [48, 3.625, .35], [55, 4.125, .2], [52, 4.35, .2], [55, 4.625, .2], [60, 4.875, .16], [58, 5.06, .16], [53, 5.25, .4], [57, 5.75, .07], [55, 5.9, .07], [53, 6.05, .09]];
  const news = [[74, .02, .28], [76, .375, .1], [74, .5, .2], [72, .75, .1], [81, .875, .34], [82, 1.75, .1], [70, 1.9, .16], [72, 2.625, .1], [74, 2.75, .2], [76, 3, .1], [79, 3.125, .16], [76, 3.32, .14], [84, 3.5, .34], [77, 4.5, .1], [76, 4.625, .14], [74, 4.8, .16], [77, 5, .2], [81, 5.25, .3]];
  const more = [[69, .02, .1], [74, .2, .4], [70, 1.5, .16], [70, 1.7, .16], [77, 1.9, .42], [72, 4, .16], [72, 4.2, .16], [79, 4.4, .45]];
  story.forEach((n) => cello(n, 1, G)); news.forEach((n) => clarinet(n, .9, M)); more.forEach((n) => trumpet(n, 1, D));
  [[77, 3.75], [79, 4], [81, 4.375], [84, 4.875]].forEach((n) => toy(n, .16, K));
  for (const at of [.02, 1.5, 4]) noise(at, .6, 1500, .5, .035, D, .15);
  [[6.55, 1900, .5, -.5], [6.86, 2300, .8, .4], [7.05, 1750, .4, .1], [7.42, 2500, .7, -.2]].forEach((n) => fork(...n));
  // The lamps, and each alone.
  knock(LAMPS, .8); [[53, 8, 1.5], [48, 8, 1.5]].forEach((n) => cello(n, .35, G)); clarinet([69, 8.35, 1.15], .3, M); trumpet([72, 8.7, .8], .25, D);
  knock(GREEN, .5); [[69, .1, .16], [69, .34, .16], [72, .58, .18], [74, .82, .13], [72, .97, .13], [77, 1.12, .2]].forEach(([m, a, l]) => trumpet([m, GREEN + .1 + a, l], 1.6, D));
  knock(BLUE, .6); [[53, .1, .1], [55, .24, .12], [57, .4, .3], [60, .74, .1], [58, .9, .12], [55, 1.05, .1], [53, 1.2, .5]].forEach(([m, a, l]) => cello([m, BLUE + a, l], 1.1, G));
  [[55, .05, .13], [52, .2, .16], [55, .45, .14], [60, .62, .13], [58, .77, .13], [53, .93, .28], [57, 1.24, .05], [55, 1.36, .05], [53, 1.48, .06]].forEach(([m, a, l]) => cello([m, SAYS + a, l], 1.1, G));
  knock(RED, .6); [[69, .1, .08], [74, .2, .16], [77, .4, .26], [76, .72, .1], [74, .84, .14], [72, 1.02, .1], [81, 1.14, .26], [82, 1.52, .07], [70, 1.62, .12]].forEach(([m, a, l]) => clarinet([m, RED + a, l], 1.05, M));
  [[72, .05, .1], [74, .18, .16], [76, .38, .1], [79, .52, .13], [76, .67, .11], [84, .82, .34]].forEach(([m, a, l]) => clarinet([m, CAN + a, l], 1.05, M));
  knock(DARK, .35);
  [[77, 0], [79, .3], [81, .7], [84, 1.2]].forEach(([m, a]) => toy([m, DARK + 1 + a], .95, K));
  // Together, and quietly, under a beginner.
  const chord = (at, long, loud, [a, b, c, d]) => { cello([a, at, long], loud, G); cello([b, at + .03, long], loud * .8, G); trumpet([c, at + .05, long], loud * .45, D); clarinet([d, at + .08, long], loud * .7, M); };
  chord(HEARD, .28, .5, [41, 53, 60, 69]); chord(HEARD + .3, .28, .5, [43, 55, 62, 70]); chord(HEARD + .6, 1.1, .55, [45, 57, 65, 72]);
  [[69, 0], [69, .45], [72, .95], [74, 1.4], [72, 1.7], [77, 2]].forEach(([m, a]) => toy([m, READS + a], .8, K));
  chord(READS, .85, .34, [46, 53, 62, 65]); chord(READS + .95, .95, .36, [48, 55, 58, 64]); chord(READS + 2, 1.05, .42, [41, 53, 60, 69]);
});
