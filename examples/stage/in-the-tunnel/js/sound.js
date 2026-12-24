// ---------------------------------------------------------------- what is heard

// One note to each line of the answer, a chord to each part; the last one is home, and there the tunnel ends.
const NOTES = [[69], [66, 67, 64], [66, 62, 64], [69, 71, 74]], CHORDS = [[38, 57, 66], [35, 54, 62], [43, 55, 59], [45, 52, 61]], HOME = [38, 50, 57, 66, 74];
stage.score((audio) => {
  const PER = audio.sampleRate, LAST = stage.duration; let s = 11; const any = () => (s = s * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const all = gain(0, audio.destination), LOUD = 1.4; all.gain.setValueAtTime(0, 0); all.gain.linearRampToValueAtTime(LOUD, .12); all.gain.setValueAtTime(LOUD, LAST - .9); all.gain.linearRampToValueAtTime(0, LAST - .02);
  const room = (long, fall, dull) => { const c = audio.createConvolver(), b = audio.createBuffer(2, PER * long, PER); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * dull; d[i] = low * Math.exp(-i / PER * fall); } } c.buffer = b; return c; };
  const hall = room(2.6, 2.4, .30), tube = room(1.5, 3.6, .12); hall.connect(gain(.55, all)); const bore = gain(0, all); tube.connect(bore);
  const hiss = audio.createBuffer(1, PER * 6, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 5); n.stop(to); };
  const hit = (at, peak, fall, into, rise = .004) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(Math.min(to, LAST)); return o; };
  // The train: as loud as it is fast, and closer in the tunnel, where every sound comes back.
  const train = gain(1, all); train.connect(gain(.8, tube)); bore.gain.setValueAtTime(0, IN - .1); bore.gain.linearRampToValueAtTime(1.1, IN + .5); bore.gain.setValueAtTime(1.1, OUT - .03); bore.gain.linearRampToValueAtTime(0, OUT + .16);
  const roll = gain(0, train), hum = gain(0, train), rush = gain(0, all); for (let t = 0; t <= LAST; t += .1) { const v = speed(t) / 25, under = clamp((t - IN) / .5) * (1 - clamp((t - OUT) / .15)); roll.gain.linearRampToValueAtTime(.30 * v + .24 * under, t + .001); hum.gain.linearRampToValueAtTime(.05 * v + .075 * under, t + .001); rush.gain.linearRampToValueAtTime(.020 * v * (1 - under * .6), t + .001); }
  noise(0, LAST, filter("lowpass", 150, .8, roll)); noise(0, LAST, filter("bandpass", 420, .9, hum)); noise(0, LAST, filter("highpass", 1500, .4, filter("lowpass", 5200, .4, rush)));
  // Rail joints, 18 metres apart; two wheels to each, and the glass on the table answers.
  for (let t = 0; t < LAST - .3; t += 1 / 200) { if (Math.floor(way(t) / 18) === Math.floor(way(t + 1 / 200) / 18)) continue; const v = speed(t); [0, 2.6 / v].forEach((late, i) => { const at = t + late, k = i ? .8 : 1; const o = tone("sine", 74, at, at + .4, hit(at, .20 * k, .045, train)); o.frequency.setValueAtTime(110, at); o.frequency.exponentialRampToValueAtTime(58, at + .09); noise(at, at + .12, filter("bandpass", 900, 1.1, hit(at, .16 * k, .014, train))); tone("sine", 2310 + 160 * i, at + .02, at + .7, hit(at + .02, .0045 * k, .10, all)); }); }
  // Into the mountain: air pushed against the pane. And each lamp a breath as it goes by.
  noise(IN - .25, IN + 1.4, filter("lowpass", 230, .7, hit(IN - .2, .75, .22, train, .24)));
  for (let i = 0; i < 40; i++) { const x = MOUTH + (i + .5) * LAMPS; if (x > END - 10) break; let t = IN; while (way(t) < x) t += .01; const g = gain(0, train); g.gain.setValueAtTime(0, t - .32); g.gain.linearRampToValueAtTime(.085, t); g.gain.linearRampToValueAtTime(0, t + .38); const f = filter("bandpass", 700, 1.2, g); f.frequency.setValueAtTime(820, t - .32); f.frequency.linearRampToValueAtTime(480, t + .38); noise(t - .32, t + .4, f); }
  // The answer: a soft tap for a word, a felt note for a line.
  const felt = (at, n, loud) => { const g = gain(1, all); g.connect(gain(.9, hall)); for (const [k, a, d] of [[1, 1, .62], [2.001, .30, .34], [3.004, .10, .2], [4.01, .04, .12]]) tone("sine", hz(n) * k, at, at + 4, hit(at, loud * a, d, g, .007)); noise(at, at + .1, filter("lowpass", 700, .7, hit(at, loud * .5, .012, g))); };
  let row = -1; for (const w of WORDS) { noise(w.at, w.at + .06, filter("bandpass", 1900 + 500 * any(), 2.2, hit(w.at, .085, .007, all))); if (w.row !== row) { row = w.row; const part = NOTES[w.part], line = row - WORDS.find((q) => q.part === w.part).row; if (w.text !== "talking.") felt(w.at, part[line], .12); } }
  const chord = (at, to, list, loud, rise) => list.forEach((n, i) => { const g = gain(0, all); g.connect(gain(.6, hall)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud / (1 + i * .35), at + rise); g.gain.setTargetAtTime(0, to, .5); for (const [k, a] of [[1, 1], [2, .22], [3, .06]]) tone("sine", hz(n) * k * (1 + (i - 1) * .0006), at, to + 3, gain(a, g)); });
  ANSWER.forEach(([at], i) => chord(at - .1, (ANSWER[i + 1]?.[0] ?? OUT) - .1, CHORDS[i], .042, .9));
  // Out: the mountain lets go, the last note is home, and there is the sea.
  const TALKING = WORDS.at(-1).at; felt(TALKING, 74, .17); felt(OUT, 62, .10); chord(OUT, LAST - 1.6, HOME, .040, .5);
  const surf = gain(0, all); noise(OUT - .1, LAST, filter("bandpass", 620, .35, surf)); surf.gain.setValueAtTime(0, OUT - .05); for (let t = OUT; t < LAST; t += .25) surf.gain.linearRampToValueAtTime(.045 + .040 * Math.sin((t - OUT) * 1.25) ** 2, t + .2);
  // And somebody writes: two small bells.
  for (const [late, n] of [[0, 81], [.13, 86]]) { const at = MESSAGE.at + late, g = gain(1, all); g.connect(gain(.5, hall)); for (const [k, a, d] of [[1, .10, .22], [2.76, .022, .09], [5.4, .006, .04]]) tone("sine", hz(n) * k, at, at + 1.8, hit(at, a, d, g, .002)); }
});
