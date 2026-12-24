// ---- The sound: a note for each word ----
// Note and chord of each frame. Any of them can go; the first and the last must be a good end.
const TUNE = [[67, [43, 55, 59, 65]], [69, [41, 57, 60, 65]], [71, [40, 55, 59, 64]], [67, [40, 55, 60, 64]], [76, [45, 57, 60, 64]], [74, [43, 57, 62, 65]], [72, [36, 55, 60, 64]]];
stage.score((sound) => {
  const RATE = sound.sampleRate, out = sound.createDynamicsCompressor(), full = sound.createGain(), hall = sound.createConvolver(), wet = sound.createGain(); out.threshold.value = -20; out.ratio.value = 3; out.attack.value = .004; out.release.value = .22; full.gain.value = 1.55; out.connect(full).connect(sound.destination); hall.connect(wet).connect(out); wet.gain.value = .8;
  let last = 77; const random = () => (last = last * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const noise = sound.createBuffer(1, RATE * 4, RATE); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; }
  const tail = sound.createBuffer(2, RATE * 2.2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((random() * 2 - 1) * Math.exp(-i / RATE / .5) - low) * .45; d[i] = low * .085; } } hall.buffer = tail;
  const air = (from, to, type, f, q, shape, { pan = 0, send = .15, into = out } = {}) => { const b = sound.createBufferSource(), h = sound.createBiquadFilter(), g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(); b.buffer = noise; b.loop = true; h.type = type; h.Q.value = q; h.frequency.value = f; g.gain.setValueAtTime(0, from); shape.forEach(([t, v]) => g.gain.linearRampToValueAtTime(v, t)); p.pan.value = pan; e.gain.value = send; b.connect(h).connect(g).connect(p); p.connect(into); p.connect(e).connect(hall); b.start(from, random() * 3); b.stop(to + .02); };
  // Two thousand short knocks, from the claw to the dirt: noise through a filter, reckoned here and laid on a few long
  // tracks, because a browser takes minutes over as many nodes.
  const tracks = new Map(), hit = (t, f, q, loud, long = .02, { pan = 0, send = .15, into = out } = {}) => {
    if (!tracks.has(into)) tracks.set(into, {}); const d = (tracks.get(into)[[pan, send]] ??= new Float32Array(Math.ceil(END * RATE)));
    const w = 2 * Math.PI * f / RATE, a = Math.sin(w) / (2 * q), b1 = -2 * Math.cos(w) / (1 + a), b2 = (1 - a) / (1 + a), a0 = a / (1 + a), from = Math.floor(t * RATE), rise = .001 * RATE, falls = long * RATE, ends = 3.6 * falls; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < ends && from + i < d.length; i++) { const x = random() * 2 - 1, y = a0 * (x - x2) - b1 * y1 - b2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; d[from + i] += y * loud * (i < rise ? i / rise : i < falls ? 1 - .75 * (i - rise) / (falls - rise) : .25 * (ends - i) / (ends - falls)); }
  };
  // The sound track of the print: narrow, and narrower as it gets old. `warp` bends its speed.
  const print = (age) => { const low = sound.createBiquadFilter(), high = sound.createBiquadFilter(), g = sound.createGain(), e = sound.createGain(); high.type = "highpass"; high.frequency.value = 70 + age * 130; low.type = "lowpass"; low.frequency.value = 6500 - age * 3700; e.gain.value = .5; high.connect(low).connect(g); g.connect(out); g.connect(e).connect(hall); return high; };
  const wobbles = {}, wobble = (age) => wobbles[age] ??= (() => { const wow = sound.createOscillator(), deep = sound.createGain(); wow.frequency.value = .9 + age; deep.gain.value = 5 + age * 22; wow.connect(deep); wow.start(0); return deep; })();
  function note(t, n, long, loud, into, { pad = false, warp, age = 0 } = {}) {
    const g = sound.createGain(); g.connect(into); g.gain.setValueAtTime(0, t); if (pad) { g.gain.linearRampToValueAtTime(loud, t + .14); g.gain.setValueAtTime(loud, t + long * .7); g.gain.linearRampToValueAtTime(0, t + long * 1.25); } else { g.gain.linearRampToValueAtTime(loud, t + .006); g.gain.setTargetAtTime(0, t + .01, long * .55); }
    const parts = pad ? [[1, .6, "sawtooth"], [1.004, .5, "sawtooth"]] : [[1, 1], [2.001, .42], [3.004, .2], [4.01, .1], [5.02, .05]]; const f = sound.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = pad ? 950 : 5200; f.connect(g);
    for (const [m, v, type = "sine"] of parts) { const o = sound.createOscillator(), w = sound.createGain(); o.type = type; o.frequency.value = hz(n) * m; w.gain.value = v; wobble(age).connect(o.detune); if (warp) { o.detune.setValueAtTime(0, warp[0]); o.detune.linearRampToValueAtTime(-3600, warp[1]); } o.connect(w).connect(f); o.start(t); o.stop(warp ? warp[1] + .05 : t + (pad ? long * 1.3 : long * 3)); }
  }
  const level = (into) => { const g = sound.createGain(); g.gain.value = .62; g.connect(into); return g; };
  const word = (t, k, long, into, more = {}) => { into = level(into); const [top, chord] = TUNE[k]; note(t, top, long * 1.3, .20, into, more); note(t, top - 12, long * 1.2, .07, into, more); chord.forEach((n, i) => { note(t + (i ? .012 * i : 0), n, long * 1.5, i ? .05 : .13, into, more); if (i) note(t, n, long, .016, into, { ...more, pad: true }); }); };
  // The projector: a claw, 24 times a second, a motor and a lamp fan; `slows` lets it run down.
  const runs = (from, to, loud = 1) => { for (let i = 0; from + i / 24 < to; i++) { const t = from + i / 24; hit(t, 1500 + (i % 2) * 420, 1.6, (.050 + (i % 4 ? 0 : .016)) * loud, .006, { pan: .1 }); hit(t + .017, 620, 2, .038 * loud, .008, { pan: .1 }); } air(from, to, "lowpass", 190, .8, [[from + .1, .16 * loud], [to - .05, .16 * loud], [to, 0]]); };
  const flap = (t, loud) => { hit(t, 1100, .8, .34 * loud, .018, { pan: .3, send: .35 }); hit(t + .02, 2700, 1, .16 * loud, .012, { pan: .3 }); };
  air(0, END, "lowpass", 300, .4, [[.5, .012], [END - .4, .012], [END, 0]]);
  hit(.12, 900, 2, .5, .012); hit(.16, 240, 2, .5, .03);

  for (const p of PLAN) {
    const { kind, from, to } = p, age = AGE[p.n ?? 0];
    if (kind === "count") { runs(from, to); if (p.number === 2) { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = 1000; g.gain.setValueAtTime(.16, from); g.gain.setValueAtTime(0, from + .05); o.connect(g).connect(print(age)); o.start(from); o.stop(from + .06); } else hit(from, 480, 5, .30, .02); }
    if (kind === "dark") runs(from, to);
    if (kind === "run") {
      const { show, order, stop } = p, s = show.stay, into = print(age), stops = from + stop * s, breaks = show.fault === "burns" ? stops + .5 : show.fault === "tears" ? stops + .4 : to; runs(from, breaks);
      order.slice(0, p.ends ? stop + 1 : order.length).forEach((k, i) => { const t = from + i * s, at = p.ends && i === stop; word(t, k, i === order.length - 1 ? s * 1.6 : s, into, { age: show.fault === "rots" ? 2.4 : age, warp: at ? [breaks - .12, breaks + (show.fault === "tears" ? .3 : .9)] : undefined }); });
      // Lines and dirt are heard as well.
      for (let i = 0; i < (to - from) * (6 + age * 34); i++) { const t = from + random() * (to - from - .05); hit(t, 1800 + random() * 3600, 1.5, (.02 + random() ** 3 * .16) * (.4 + age), .003, { into }); }
      if (show.fault === "burns") { hit(breaks, 300, 1.2, .8, .04); air(breaks + .1, to, "bandpass", 3600, .5, [[breaks + 1.1, .10], [to - .3, .06], [to, 0]]); for (let i = 0; i < 70; i++) { const t = breaks + .15 + random() ** .8 * 1.9; hit(t, 900 + random() * 2600, 3, .04 + random() * .16, .008); } }
      if (show.fault === "tears") { for (let i = 0; i < 9; i++) hit(stops - s + .16 + i * .125, 700, 2.4, .20 + i * .02, .02); hit(breaks, 2300, .6, .7, .10, { send: .4 }); for (let i = 0; i < 6; i++) flap(breaks + .2 + i * .125, .8); }
      if (show.fault === "rots") for (let i = 0; i < 50; i++) hit(stops + random() * (to - stops - .05), 300 + random() * 900, 2, .03 + random() * .10, .02, { into });
    }
    if (kind === "bench") {
      const stolen = p.show.fault === "stolen"; hit(from, 700, 2, .32, .012); hit(from + .03, 210, 2, .4, .03);
      { const o = sound.createOscillator(), g = sound.createGain(); o.type = "sawtooth"; o.frequency.value = 100; const f = sound.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 400; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(.010, from + .1); g.gain.setValueAtTime(.010, to - .05); g.gain.linearRampToValueAtTime(0, to); o.connect(f).connect(g).connect(out); o.start(from); o.stop(to); }
      if (!stolen) { for (const c of CUTS) { hit(from + c, 3400, 1.2, .55, .012, { send: .3 }); hit(from + c + .012, 420, 1.5, .8, .035, { send: .3 }); } hit(from + FALLS + .5, 900, 1, .22, .03); hit(from + FALLS + .56, 1700, 1, .10, .02); }
      const slide = from + (stolen ? 1 : SLIDES), tape = from + (stolen ? 1.7 : TAPES); air(slide, slide + .5, "bandpass", 2100, .7, [[slide + .2, .07], [slide + .44, .05], [slide + .5, 0]]); hit(slide + .48, 1300, 3, .34, .012); air(tape - .22, tape + .25, "bandpass", 3100, 1.4, [[tape - .02, .16], [tape, .02], [tape + .22, .05], [tape + .25, 0]]);
      // Somebody hums over the table what is left of the tune.
      const start = tape + .55, step = Math.min(.34, (to - start - .25) / p.next.length); if (p.n < 4) p.next.forEach((k, i) => note(start + i * step, TUNE[k][0], .5, .10, out)); else { note(start + .2, 67, .9, .11, out); note(start + 1.1, 72, 1.3, .11, out); }
    }
    if (kind === "last") { const into = print(.35); runs(from, to, .7); word(from + .15, 0, 1.5, into, { age: .5 }); word(from + 1.75, 6, 3.6, into, { age: .3 }); [79, 84, 88].forEach((n, i) => note(from + 2.6 + i * .42, n, 2.2, .055, into)); note(from + 4.6, 72, 2.2, .06, into); }
    if (kind === "tail") { runs(from, to, .6); }
    if (kind === "off") { hit(from, 800, 2, .5, .014); hit(from + .03, 230, 2, .5, .03); let t = from + .05, gap = .11; while (t < END - .35) { flap(t, .5); t += gap; gap *= 1.22; } }
  }
  for (const [into, by] of tracks) for (const [key, d] of Object.entries(by)) {
    const [pan, send] = key.split(",").map(Number), buffer = sound.createBuffer(1, d.length, RATE), b = sound.createBufferSource(), p = sound.createStereoPanner(), e = sound.createGain(); buffer.copyToChannel(d, 0); b.buffer = buffer; p.pan.value = pan; e.gain.value = send; b.connect(p); p.connect(into); p.connect(e).connect(hall); b.start(0);
  }
});
