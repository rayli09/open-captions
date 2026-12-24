// The sound: strips of glass pushed in, and a small tune on glass that comes back mirrored.
stage.score(async (audio) => {
  const out = audio.createDynamicsCompressor(); Object.entries({ threshold: -18, ratio: 4, attack: .005, release: .2, knee: 8 }).forEach(([k, v]) => { out[k].value = v; }); out.connect(audio.destination);
  const hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = 2 * chance(i * .37 + 5) - 1;
  const shape = (param, points) => points.forEach(([at, v], i) => i ? param.linearRampToValueAtTime(v, at) : param.setValueAtTime(v, at));
  const wire = (from, points, side = 0) => { const a = audio.createGain(), where = audio.createStereoPanner(); where.pan.value = side; shape(a.gain, points); from.connect(a).connect(where).connect(out); return points; };
  function noise(points, hz, q = 1, type = "bandpass") { const n = audio.createBufferSource(), f = audio.createBiquadFilter(); Object.assign(n, { buffer: hiss, loop: true }); f.type = type; f.Q.value = q; Array.isArray(hz) ? shape(f.frequency, hz) : f.frequency.value = hz; n.connect(f); wire(f, points); n.start(points[0][0], chance(points[0][0]) * 1.5); n.stop(points.at(-1)[0] + .02); }
  function tone(points, hz, side) { const o = audio.createOscillator(); o.frequency.value = hz; wire(o, points, side); o.start(points[0][0]); o.stop(points.at(-1)[0] + .02); }
  const glass = (at, hz, level, side = 0, long = 1.7) => [[1, 1], [2.76, .32], [5.4, .1]].forEach(([k, part]) => tone([[at, 0], [at + .004, level * part], [at + long / k * .3, level * part * .3], [at + long / k, 0]], hz * k, side));
  const click = (at, level) => { noise([[at, 0], [at + .002, level], [at + .03, 0]], 3400, 2.5); noise([[at, 0], [at + .003, level * .8], [at + .07, 0]], 620, 3); };

  // Pushed in: a scrape that ends in a click. Cut: only the click.
  PLACES.forEach(([at, , , , long], i) => { if (!i) return; if (long) noise([[at, 0], [at + long * .35, .16], [at + long * .9, .02], [at + long, 0]], [[at, 900], [at + long * .4, 2600], [at + long, 1500]], 1.3); click(at + long * .92, long ? .3 : .42); });
  // The mirrors move apart: a low breath, and wings.
  noise([[OPEN[0], 0], [OPEN[0] + .5, .2], [OPEN[1] + .3, 0]], [[OPEN[0], 180], [OPEN[1], 900]], .8); [8.22, 9.06, 9.14].forEach((at, i) => noise([[at, 0], [at + .03, .1 + .06 * i], [at + .12, 0]], 420, .9));
  // Six notes to the middle of the bar, and the same six back.
  const NOTES = [293.7, 370, 440, 554.4, 659.3, 880], there = (from, step, notes, level) => [...notes, ...notes.toReversed()].forEach((hz, i, all) => glass(from + i * step, hz, level * (.75 + .25 * chance(i + from)), 1.2 * (i / (all.length - 1) - .5)));
  there(.12, .26, NOTES, .1); there(3.75, .235, NOTES.map((hz) => hz * .75), .085); there(6.95, .19, NOTES, .1); there(10.1, .27, NOTES.map((hz) => hz * 2 / 3), .09);
  PLACES.slice(5).forEach(([at], i) => { glass(at, NOTES[i], .12, -.4 + .2 * i); glass(at, NOTES[5 - i], .07, .4 - .2 * i); });
  there(16.9, .15, [440, 587.3, 740], .1); glass(17.9, 293.7, .12, 0, 1.6);
  [[0, 6.7, [73.4, 110]], [6.6, 10, [98, 146.8, 185]], [9.7, 13.45, [61.7, 92.5, 146.8]], [13.4, END, [73.4, 110, 185]]].forEach(([a, b, notes]) => notes.forEach((hz, i) => tone([[Math.max(0, a - .3), 0], [a + .3, .06 / (1 + .5 * i)], [b - .3, .06 / (1 + .5 * i)], [Math.min(END, b + .3), 0]], hz)));
});
