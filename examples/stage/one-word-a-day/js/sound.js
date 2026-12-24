// ---------------------------------------------------------------- what is heard

// One word is one note. The last day says two words, and so it has two: a falling third, as children call it over a fence.
const NOTES = [392, 523.25, 440, 587.33, 783.99, 392];
stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(5), gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const out = gain(1.95, audio.destination), hall = audio.createConvolver(), tail = audio.createBuffer(2, RATE * 1.6, RATE); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / RATE * 4.6) * .5; } } hall.buffer = tail; hall.connect(gain(.35, out));
  const hiss = audio.createBuffer(2, RATE * 4, RATE); for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; }
  const filter = (kind, f, q, to) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(Math.max(0, from), any() * 3); n.stop(to); };
  const tone = (f, from, to, into, kind = "sine") => { const o = audio.createOscillator(); o.type = kind; o.frequency.value = f; o.connect(into); o.start(Math.max(0, from)); o.stop(to); return o; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(0, 0); for (const [at, v] of points) at <= 0 ? g.gain.setValueAtTime(v, 0) : g.gain.linearRampToValueAtTime(v, at); return g; };
  const hit = (at, v, fall, into) => { const g = gain(0, into); at = Math.max(0, at); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .003); g.gain.setTargetAtTime(0, at + .003, fall); return g; };
  const both = gain(1, out); both.connect(hall); const tick = (at, f, v, fall, q = 1.5) => noise(at, at + fall * 7 + .01, filter("bandpass", f, q, hit(at, v, fall, both)));
  const ring = (at, f, v, long = .5) => { for (const [k, a, d] of [[1, 1, long], [3.93, .16, long * .25], [9.2, .05, .04]]) tone(f * k, at, at + long * 6, hit(at, v * a, d, both)); };
  // Rain: a bed, a gutter, and single drops against the pane.
  for (const [a, b] of [[0, WINTER - .1], [AGAIN, END]]) {
    const shape = a ? [[a - .001, 0], [a + .06, 1], [NAME, .8], [b - .5, .55], [b, 0]] : [[0, 1], [4.2, .9], [b, 0]];
    noise(a, b, filter("bandpass", 2600, .35, line(shape.map(([t, v]) => [t, v * .115]), out))); noise(a, b, filter("lowpass", 380, .4, line(shape.map(([t, v]) => [t, v * .22]), out)));
    for (let t = a; t < b - .4; t += .012 + any() * .05) tick(t, 1500 + any() * 4200, (.022 + .10 * any() ** 4) * (a || t < 4.2 ? 1 : .4), .004 + any() * .006, 3);
  }
  DAYS.forEach((d, i) => { ring(i ? d.from + .08 : .12, NOTES[i], .13); if (i === 5) ring(d.from + .36, 329.63, .13, .8); });
  // The finger: skin on wet glass, faster is higher.
  for (const i of [0, 5]) { let from = 0; const p = DAYS[i].ink.pieces; for (let k = 1; k <= p.length; k++) if (k === p.length || p[k].along === 0) { const a = Math.max(0, p[from].t0), b = p[k - 1].t1; from = k; if (b < .05) continue; const l = Math.max(b - a, .05), v = .5 + .5 * any(), g = line([[a, 0], [a + l * .4, .10 * v], [a + l, 0]], both); noise(a, b, filter("bandpass", 1900 + 900 * any(), 2.2, g)); const o = tone(700, a, b, filter("bandpass", 1500, 1, line([[a, 0], [a + l * .5, .034 * v], [a + l, 0]], both)), "triangle"); o.frequency.setValueAtTime(760 + 200 * any(), a); o.frequency.linearRampToValueAtTime(1050 + 380 * any(), a + l * .5); o.frequency.linearRampToValueAtTime(820, a + l); } }
  // Things put down, things taken, and the front door each time somebody has listened.
  const knock = (at, f, v) => { tone(f, at, at + .4, hit(at, v, .035, both)); tick(at, f * 9, v * .4, .008); }; knock(WINTER - .25, 95, .07); knock(UP - .001 - 3.25, 150, .08);
  ring(FOG - .4, 1870, .05, .16); ring(FOG - .39, 2790, .025, .10); knock(FOG - .4, 210, .10);
  for (const d of DAYS) if (d.taken < 90) { tick(d.taken, 900, .10, .02); tick(d.taken + .26, 2400, .09, .006, 3); knock(d.taken + .30, 88, .20); }
  const steps = (from, to, count, wet, v) => { for (let i = 0; i < count; i++) { const at = mix(from, to, (i + .5) / count), k = v * Math.sin(Math.PI * (i + 1) / (count + 1)); tone(74, at, at + .2, hit(at, k * .8, .025, both)); tick(at, wet ? 1700 : 700, k * (wet ? .9 : .5), wet ? .035 : .02, .8); if (wet) tick(at + .05, 3900, k * .4, .04, .8); } };
  steps(3.0, 4.6, 4, 1, .035); steps(18.72, 20.7, 7, 1, .13);
  // Frost: hundreds of very small ticks, as many as needles grow.
  for (let t = COLD; t < 7.6; t += .004 + any() * (t > 6.9 ? .09 : .028)) tick(t, 4200 + any() * 5200, .018 + .10 * any() ** 3, .0025, 5);
  noise(4.9, 9.2, filter("bandpass", 640, 1.2, line([[4.9, 0], [5.8, .06], [8.4, .055], [9.2, 0]], both)));
  // It melts: drops, each a small falling tone that ends upwards.
  for (let t = MELT + .25; t < 10.6; t += .07 + any() * .16) { const f = 700 + any() * 1100, o = tone(f, t, t + .09, hit(t, .022 + .03 * any(), .018, both)); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .06); }
  // A horn in the fog, far out.
  for (const [f, v] of [[98, .055], [147, .030], [196, .026], [294, .009]]) tone(f, 9.95, 12.0, line([[9.95, 0], [10.25, v], [11.35, v * .9], [11.95, 0]], both)); noise(FOG, DOWN + .4, filter("lowpass", 300, .4, line([[FOG, 0], [9.6, .11], [DOWN, .11], [DOWN + .4, 0]], out)));
  // The blind comes down on its ratchet, and flies up.
  for (let t = DOWN, k = 0; t < DOWN + .38; t += .019 + k * .0012, k++) tick(t, 1500 + 40 * k, .07, .006, 2); noise(DOWN, DOWN + .42, filter("bandpass", 900, .8, line([[DOWN, 0], [DOWN + .08, .09], [DOWN + .42, 0]], both))); knock(DOWN + .42, 120, .16);
  noise(UP - .02, UP + .2, filter("bandpass", 2100, .7, line([[UP - .02, 0], [UP + .11, .28], [UP + .2, 0]], both))); knock(UP + .13, 170, .20); for (let k = 0; k < 5; k++) tick(UP + .17 + k * .055, 1300, .13 * .6 ** k, .010);
  // Summer behind cloth, then in the open: birds, water, one stroke of a clock for half past ten.
  noise(SUMMER, AGAIN, filter("lowpass", 520, .4, line([[SUMMER, 0], [13.5, .09], [UP, .09], [UP + .2, .15], [AGAIN - .02, .15], [AGAIN, 0]], out)));
  const bird = (at, f, v) => { for (let k = 0; k < 2 + any() * 3; k++) { const t = at + k * .11, o = tone(f, t, t + .08, line([[t, 0], [t + .02, v], [t + .08, 0]], both)); o.frequency.setValueAtTime(f * (.9 + .2 * any()), t); o.frequency.exponentialRampToValueAtTime(f * (1.1 + .25 * any()), t + .07); } };
  for (const [at, f, v] of [[13.9, 3100, .012], [14.9, 3500, .012], [16.25, 3200, .030], [17.05, 2700, .022], [17.6, 3500, .026], [18.05, 3000, .02]]) bird(at, f, v);
  for (const [k, v, d] of [[1, .05, 1.0], [2, .04, .7], [2.4, .03, .5], [3, .02, .4], [4.5, .012, .2]]) tone(233 * k, 16.75, AGAIN, hit(16.75, v, d, line([[16.7, 1], [AGAIN - .03, 1], [AGAIN, 0]], both)));
  for (let t = UP + .4; t < AGAIN - .3; t += .55 + any() * .4) noise(t, t + .5, filter("bandpass", 480 + 200 * any(), 1.2, line([[t, 0], [t + .16, .05], [t + .5, 0]], both)));
  // The bar of the blind knocks in the wind, and two leaves come down on the sill.
  for (const [at, v] of [[UP + .62, .05], [UP + .80, .025], [UP + 1.72, .04], [UP + 1.93, .02]]) { knock(at, 240, v); tick(at, 1500, v, .006); } for (const l of LEAVES) if (l.rest) { tick(l.from + l.long, 3400, .05, .012, 1); tick(l.from + l.long + .09, 4600, .03, .02, 1); }
  // The window is shut, and it thunders a little.
  knock(AGAIN, 70, .34); tick(AGAIN, 1200, .16, .012); noise(AGAIN + .1, AGAIN + 2.4, filter("lowpass", 110, .8, line([[AGAIN + .1, 0], [AGAIN + .35, .42], [AGAIN + .8, .2], [AGAIN + 1.05, .30], [AGAIN + 2.4, 0]], both)));
  ring(NAME, 196, .09, 1.1); ring(NAME, 329.63, .06, 1.1);
});
