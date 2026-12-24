// ---------------------------------------------------------------- what is heard

// Three plucked notes go down as the letter goes in, one to a shove. When it comes out they come back the other way round: undone.
stage.score((audio) => {
  const RATE = audio.sampleRate, any = dice(19), END = stage.duration, W = WAIT;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  // Clacks are all peak: what is over a half is bent, and nothing gets past .78.
  const cap = audio.createWaveShaper(); cap.curve = Float32Array.from({ length: 4097 }, (_, i) => { const x = (i / 2048 - 1) * 3, a = abs(x); return Math.sign(x) * (a < .5 ? a : .5 + .28 * Math.tanh((a - .5) / .28)); }); cap.connect(audio.destination); const all = gain(1.9 / 3, cap);
  const hiss = audio.createBuffer(1, RATE * 5, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; }
  // The hollow of the box, short and dull with two tones of its own; and the street, which is only a trace.
  const room = (sec, make) => { const c = audio.createConvolver(), b = audio.createBuffer(2, RATE * sec, RATE); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = make(i / RATE, low); } } c.buffer = b; return c; };
  const box = room(.5, (t, n) => (n * .5 + .10 * sin(TAU * 172 * t) + .07 * sin(TAU * 291 * t)) * exp(-t * 15)), lane = room(1.2, (t, n) => n * exp(-t * 6) * min(1, t * 60) * .4); box.connect(gain(.5, all)); lane.connect(gain(.30, all));
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const air = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(max(0, from), any() * 4); n.stop(to); };
  const place = (v, side = 0, hollow = 0) => { const g = gain(v), p = audio.createStereoPanner(); p.pan.value = side; g.connect(p); p.connect(all); p.connect(lane); if (hollow) p.connect(gain(hollow, box)); return g; };
  const hit = (at, peak, rise, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const tone = (f, from, to, into, type = "sine") => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], 0); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, max(.001, at)); return g; };

  // Brass on iron: a click, a few tones that do not fit together, and the box behind it.
  const clack = (at, v) => { const to = place(v, -.05, .9); air(at, at + .05, filter("bandpass", 3100, .8, hit(at, .7, .0008, .006, to))); for (const [f, a, l] of [[214, .5, .05], [431, .32, .06], [1187, .22, .045], [1893, .16, .035], [2740, .10, .03], [4110, .05, .02]]) tone(f * (.99 + .02 * any()), at, at + .5, hit(at, a, .001, l, to)); };
  // Paper: many tiny crackles, thicker where it moves faster.
  const paper = (from, to, v, side = 0) => { const out = place(v, side, .25), n = (to - from) * 190; for (let i = 0; i < n; i++) { const u = any(), t = from + (to - from) * u, k = sin(Math.PI * u) ** .6; air(t, t + .03, filter("bandpass", 1900 + 4200 * any(), 1.2, hit(t, .5 * k * any() ** 2, .001, .004 + .006 * any(), out))); } air(from, to + .06, filter("bandpass", 3300, .5, line([[from, 0], [(from + to) / 2, .10], [to, .05], [to + .05, 0]], out))); };
  const string = (f) => { const n = Math.round(RATE / f), b = audio.createBuffer(1, RATE * 1.8, RATE), d = b.getChannelData(0); let low = 0; for (let i = 0; i < n; i++) { low += (any() * 2 - 1 - low) * .42; d[i] = low; } for (let i = n; i < d.length; i++) d[i] = .4965 * (d[i - n] + d[i - n + (i > n ? -1 : 0)]); for (let i = 0; i < 900; i++) d[d.length - 1 - i] *= i / 900; return [b, RATE / (n + .5) / f]; };
  const pluck = (at, note, v, side = 0) => { const f = 440 * 2 ** ((note - 69) / 12), [b, off] = string(f), s = audio.createBufferSource(); s.buffer = b; s.playbackRate.value = 1 / off; s.connect(place(v, side)); s.start(at); tone(f, at, at + .7, hit(at, v * .30, .004, .16, place(1, side))); };

  // The street: next to nothing, a sparrow, and a bus that has somewhere to be.
  air(0, END, filter("lowpass", 520, .4, line([[0, .030], [END - .3, .030], [END, 0]], all))); air(0, END, filter("bandpass", 2400, .4, line([[0, .0035], [END - .3, .0035], [END, 0]], all)));
  const bus = audio.createStereoPanner(); bus.pan.setValueAtTime(.8, 1.7 + W); bus.pan.linearRampToValueAtTime(-.8, 4.4 + W); bus.connect(all); const by = [[1.2 + W, 0], [2.7 + W, 1], [3.6 + W, .5], [5.3 + W, 0]];
  air(1.2 + W, 5.4 + W, filter("lowpass", 340, .6, line(by.map(([t, v]) => [t, v * .085]), bus))); for (const [f, a] of [[58, .05], [87, .045], [116.5, .035], [174, .018]]) { const o = tone(f * 1.03, 1.2 + W, 5.4 + W, line(by.map(([t, v]) => [t, v * a * .55]), bus), "triangle"); o.frequency.setValueAtTime(f * 1.03, 2.4 + W); o.frequency.linearRampToValueAtTime(f * .95, 3.4 + W); }
  const chirp = (at, v, side) => { for (let i = 0, t = at; i < 3; i++, t += .13 + .05 * any()) { const f = 3300 + 900 * any(), o = tone(f, t, t + .08, hit(t, v, .012, .018, place(1, side))); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .8, t + .06); } }; chirp(.12, .016, .7); chirp(6.9 + W, .012, -.6); chirp(9.35 + W, .014, .5);

  // The figure goes over, once a second.
  for (let n = 1; n <= 10; n++) { const at = DROP + n + W, to = place(.62, -.15, .3); air(at, at + .03, filter("bandpass", 2500, 2.5, hit(at, .8, .0006, .004, to))); tone(1320, at, at + .08, hit(at, .10, .001, .010, to)); air(at + .09, at + .13, filter("bandpass", 1500, 2.5, hit(at + .09, .55, .0006, .006, to))); tone(330, at + .09, at + .2, hit(at + .09, .13, .001, .018, to)); }

  // In: three shoves, a second thought in the middle, and gone.
  const IN = [.5, .92, 1.42]; IN.forEach((t, i) => { paper(t + W, t + W + [.17, .18, .2][i], [.5, .5, .6][i]); clack(t + W + .08, .10 + .03 * i); pluck(t + W + .04, [67, 64, 60][i], .50); });
  clack(1.72 + W, .52); clack(1.88 + W, .16); clack(1.97 + W, .06);
  { const at = 2.0 + W, to = place(.9, 0, .9); const o = tone(118, at, at + .4, hit(at, .42, .006, .055, to)); o.frequency.setValueAtTime(128, at); o.frequency.exponentialRampToValueAtTime(74, at + .12); air(at, at + .12, filter("lowpass", 700, .7, hit(at, .40, .004, .022, to))); }

  // The pigeon: claws on iron, and the one thing it ever says.
  const claws = (at, v = .13) => { for (const k of [0, .055, .13]) { const t = at + k; air(t, t + .02, filter("bandpass", 4200 + 900 * any(), 3, hit(t, v * (.6 + .6 * any()), .0005, .003, place(1, .3, .3)))); } };
  const coo = (at, long, f, v, up = 1) => { const to = place(v, .3), g = line([[at, 0], [at + .05, 1], [at + long * .75, .8], [at + long, 0]], to), beat = gain(.72, g), o = tone(f, at, at + long + .02, beat); o.frequency.setValueAtTime(f * .90, at); o.frequency.linearRampToValueAtTime(f, at + long * .3); o.frequency.linearRampToValueAtTime(f * up, at + long); tone(27, at, at + long, gain(.26, beat.gain)); const o2 = tone(f * 2.01, at, at + long, gain(.10, beat)); air(at, at + long, filter("bandpass", f * 1.6, 3, gain(.10, g))); };
  claws(2.45 + W); claws(2.98 + W, .07); coo(3.08 + W, .24, 392, .16); coo(3.36 + W, .40, 440, .20, .92); claws(3.44 + W, .06);

  // The cough: a breath in, and out through brass.
  air(3.74 + W, COUGH - .04 + W, filter("bandpass", 900, 1.2, line([[3.74 + W, 0], [COUGH - .08 + W, .10], [COUGH - .03 + W, 0]], place(1, 0, .8))));
  for (const [k, v] of [[0, 1], [.17, .5]]) { const at = COUGH + k + W, to = place(.85 * v, 0, .9); for (const [f, q, a] of [[420, 3, 1.1], [980, 4, .7], [2300, 2, .22]]) air(at, at + .3, filter("bandpass", f, q, hit(at, a, .008, .040, to))); const o = tone(150, at, at + .2, hit(at, .30, .006, .035, to), "triangle"); o.frequency.setValueAtTime(170, at); o.frequency.exponentialRampToValueAtTime(90, at + .12); }
  clack(COUGH + .02 + W, .20); clack(COUGH + .21 + W, .22); clack(COUGH + .33 + W, .07);
  // It has gone, faster than it came.
  const wings = (at, n, v, gap) => { for (let i = 0; i < n; i++) { const t = at + i * gap * (1 - .012 * i), k = v * (1 - i / n) ** 1.2; air(t, t + .09, filter("bandpass", 620 + 200 * any(), .8, hit(t, k, .010, .020, place(1, .3 + .04 * i)))); air(t, t + .05, filter("highpass", 2600, .7, hit(t, k * .22, .004, .010, place(1, .35)))); } };
  claws(COUGH + .10 + W, .16); wings(COUGH + .16 + W, 3, .22, .085);

  // Out: a corner first; it looks about; then the same three notes, the other way round.
  paper(4.68 + W, 4.98 + W, .32); clack(4.72 + W, .07); paper(5.02 + W, 5.1 + W, .2); paper(5.27 + W, 5.35 + W, .2);
  [[5.5, .12], [5.82, .14], [6.22, .2]].forEach(([t, l], i) => { paper(t + W, t + l + W, [.45, .5, .6][i]); clack(t + .06 + W, .10); pluck(t + .05 + W, [60, 64, 67][i], [.5, .5, .56][i]); });
  // Post, by air.
  claws(7.4 + W); coo(7.72 + W, .3, 440, .16, 1.06); claws(8.22 + W, .2); paper(8.45 + W, 8.8 + W, .6, .15); pluck(8.5 + W, 72, .5, .15); clack(8.63 + W, .34); clack(8.79 + W, .11); clack(8.88 + W, .05); wings(8.7 + W, 9, .34, .098);
  // And one more, in a hurry.
  paper(9.70 + W, 9.93 + W, .9); clack(9.80 + W, .42); [60, 64, 67].forEach((n, i) => pluck(9.76 + i * .065 + W, n, .46)); clack(9.98 + W, .10);
  claws(10.7 + W); claws(11.38 + W, .08); coo(12.12 + W, .20, 392, .15); 
});
