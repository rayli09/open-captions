// ---------------------------------------------------------------- what is heard

// A trailer's orchestra, which goes into a small loudspeaker as we step back, and is switched off with the light.
const HITS = [[0, 1], [.42, .4], [SEA, 1], [SEA + .42, .4], [PLANET, 1], [PLANET + .42, .4], [AGAIN, 1.15], [LUNCH, 1.1]];
const CHORDS = [[0, SEA, [73.42, 110, 146.83, 220, 293.66, 349.23]], [SEA, PLANET, [58.27, 116.54, 174.61, 233.08, 293.66, 349.23]], [PLANET, AGAIN, [65.41, 98, 130.81, 196, 329.63, 392]], [AGAIN, LIGHT, [73.42, 110, 146.83, 220, 293.66, 369.99, 440]], [LUNCH, LUNCH + 1.5, [73.42, 110, 146.83, 220, 293.66, 369.99]]];
stage.score((audio) => {
  const PER = audio.sampleRate, any = dice(5), end = stage.duration;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], 0); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, at); return g; };
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const all = gain(.9, audio.destination);
  // Near: the whole width. Far: a loudspeaker the size of a coin.
  const near = line([[0, 1], [BACK, 1], [THERE - .6, .0], [LUNCH - .02, 0], [LUNCH, 1], [end, 1]], all), far = filter("highpass", 520, .8, filter("lowpass", 2300, 1.2, line([[0, 0], [BACK, 0], [THERE - .6, .9], [LIGHT - .01, .9], [LIGHT, 0], [end, 0]], all)));
  const band = gain(1), hall = audio.createConvolver(), long = audio.createBuffer(2, PER * 3, PER); band.connect(near); band.connect(far);
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * (.5 * Math.exp(-i / PER * 1.2) + .04); d[i] = low * Math.exp(-i / PER * 2.3) * .35 * Math.min(1, i / PER / .02); } }
  hall.buffer = long; hall.connect(gain(.55, band)); const both = (v) => { const g = gain(v, band); g.connect(gain(.6, hall)); return g; };
  const hiss = audio.createBuffer(1, PER * 5, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(to); };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const hit = (at, peak, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .004); g.gain.setTargetAtTime(0, at + .004, fall); return g; };
  const drum = (at, v, into) => { const o = tone("sine", 95, at, at + 1.6, hit(at, .55 * v, .26, into)); o.frequency.setValueAtTime(95, at); o.frequency.exponentialRampToValueAtTime(41, at + .22); noise(at, at + .4, filter("lowpass", 700, .5, hit(at, .5 * v, .035, into))); };
  HITS.forEach(([at, v]) => drum(at, v, both(.9)));
  // Low brass that opens as it swells, and strings above it.
  for (const [from, to, notes] of CHORDS) notes.forEach((f, i) => {
    const low = i < 3, open = filter("lowpass", 200, .8, both(1)), g = gain(0, open), v = low ? .085 : .032; open.frequency.setValueAtTime(low ? 160 : 500, from); open.frequency.linearRampToValueAtTime(low ? 900 : 2400, Math.min(to - .3, from + (low ? .5 : 1.6))); open.frequency.linearRampToValueAtTime(low ? 420 : 1500, to);
    g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(v, from + (low ? .06 : .7)); g.gain.setValueAtTime(v, Math.max(from + .8, to - .35)); g.gain.linearRampToValueAtTime(0, to + .15);
    for (const cents of [-7, 0, 8]) tone("sawtooth", f, from, to + .2, g).detune.value = cents + (any() - .5) * 3;
  });
  // The wind in the mountains; the sea, which rustles, because it is a bag.
  noise(0, SEA, filter("bandpass", 480, 1.4, line([[0, .05], [1.5, .11], [SEA, .04]], both(1)))); noise(SEA, PLANET, filter("lowpass", 900, .4, line([[SEA, .04], [SEA + 1, .16], [SEA + 1.7, .06], [SEA + 2.5, .15], [PLANET, .02]], both(1))));
  for (let i = 0; i < 150; i++) { const at = SEA + .05 + any() * (PLANET - SEA - .15); noise(at, at + .03, filter("bandpass", 2500 + any() * 5000, 2.5, hit(at, .10 * any() ** 2, .004, both(.8)))); }
  for (let i = 0; i < 6; i++) tone("sine", [1174.66, 1567.98, 1760, 2349.32][i % 4], PLANET + i * .43, PLANET + i * .43 + 2, hit(PLANET + i * .43, .012, .4, both(1)));
  // The room: a switch, a tube that catches at the second try, and its hum.
  const click = (at, v, f = 2100) => { noise(at, at + .06, filter("bandpass", f, 1.4, hit(at, v, .006, all))); tone("sine", 190, at, at + .1, hit(at, v * .3, .012, all)); };
  click(LIGHT - .06, .5, 1500); for (const [at, v, f] of [[LIGHT, .10, 3400], [LIGHT + .3, .14, 2900], [LIGHT + .42, .05, 3700]]) for (const k of [1, 2.71]) tone("sine", f * k, at, at + .5, hit(at, v / k, .05, all));
  const on = line([[0, 0], [LIGHT + .3, 0], [LIGHT + .34, 1], [LUNCH - .01, 1], [LUNCH, 0], [end, 0]], all); for (const [f, v] of [[100, .022], [200, .013], [300, .011], [500, .004], [700, .003]]) tone("sine", f, LIGHT, LUNCH, gain(v, on)); noise(LIGHT, LUNCH, filter("lowpass", 500, .3, gain(.03, on)));
  // The bill is laid down. Only the servers get a drum.
  noise(BILL, BILL + .3, filter("bandpass", 3200, .7, hit(BILL + .01, .16, .05, all))); noise(ROLL, STOP + .1, filter("bandpass", 4200, .6, line([[ROLL, 0], [ROLL + .7, .035], [STOP + .05, 0]], all)));
  drum(STOP + .1, .75, all);
  // Lunch: the great chord, and then one pip on a plate, on which the name comes.
  for (const [at, v] of [[LUNCH + 1.7, .10], [LUNCH + 1.83, .045], [LUNCH + 1.9, .02]]) for (const [k, a] of [[1, 1], [2.32, .5], [4.25, .25]]) tone("sine", 1980 * k, at, at + 1.6, hit(at, v * a, .22 / k, all));
});
