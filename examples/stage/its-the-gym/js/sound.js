// The band is Kevin MacLeod's "Improved Ice Cream Truck", from FreePD: its first bars, which run down when the mirrors move apart, and its last
// ones, with drums. In between nobody plays: only a spider walks. The strips of glass, the clicks and the coin are made here.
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
  // The mirrors move apart: a low breath. The spider's feet.
  noise([[OPEN[0], 0], [OPEN[0] + .5, .2], [OPEN[1] + .3, 0]], [[OPEN[0], 180], [OPEN[1], 900]], .8);
  for (let i = 0; i < 9; i++) { const at = 7.82 + i * .115; noise([[at, 0], [at + .002, .2 + .1 * (i % 2)], [at + .022, 0]], 2100 + 500 * (i % 3), 5); }
  // A coin, and the van drives on.
  glass(9.3, 2637, .1, -.2, .9); glass(9.36, 3520, .1, .2, 1.4);
  const band = audio.createBufferSource(); band.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()); band.connect(out); band.start(0);
});
