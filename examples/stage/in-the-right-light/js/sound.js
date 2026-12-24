// ---- The sound: wire that rings, out of tune until the lamp is right. Each country is a note and its capital
// ---- the note a fifth above it: the same step, eleven times over. ----
stage.score((audio) => {
  const RATE = audio.sampleRate, all = audio.createDynamicsCompressor(), full = audio.createGain(); all.threshold.value = -24; all.ratio.value = 5; full.gain.value = 1.02; all.connect(full).connect(audio.destination);
  let seed = 23; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, hall = audio.createConvolver(), wet = audio.createGain(), tail = audio.createBuffer(2, RATE * 3, RATE); for (const ch of [0, 1]) { const d = tail.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.exp(-i / RATE * 2.2); } hall.buffer = tail; wet.gain.value = .22; hall.connect(wet).connect(all);
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), hiss = audio.createBuffer(1, RATE * 2, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; }
  // A struck wire: its overtones are a little too high, as in real steel.
  const wire = (t, n, loud, ring = 2, side = 0) => { const pan = audio.createStereoPanner(); pan.pan.value = side; pan.connect(all); pan.connect(hall); [[1, 1], [2.01, .45], [3.03, .28], [4.1, .14], [5.43, .10], [8.2, .05]].forEach(([k, a], i) => { const o = audio.createOscillator(), g = audio.createGain(), len = ring / (1 + i * .7); o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * a, t + .003); g.gain.setTargetAtTime(0, t + .003, len / 3); o.connect(g).connect(pan); o.start(t); o.stop(t + len * 2); }); };
  const rush = (t, len, from, to, loud, q = 1.2) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = hiss; n.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + len * .5); g.gain.linearRampToValueAtTime(0, t + len); n.connect(f).connect(g).connect(all); n.start(t, t % 1.6); n.stop(t + len); };
  const pad = (from, to, notes, loud) => notes.forEach((n, i) => { const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = "sawtooth"; o.frequency.value = hz(n); o.detune.value = [4, -5, 7, -3][i % 4]; f.type = "lowpass"; f.frequency.value = 420; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 1.4); g.gain.setValueAtTime(loud, Math.max(from + 1.4, to - 1)); g.gain.linearRampToValueAtTime(0, to + .6); o.connect(f).connect(g); g.connect(all); g.connect(hall); o.start(from); o.stop(to + .7); });
  // In disorder: any note at all, and the quicker the lamp moves the more of them.
  for (let t = .15; t < AT.order - .5; t += .12 + .3 * rnd()) wire(t, 52 + 34 * rnd(), .11 + .11 * rnd(), .9, rnd() * 1.6 - .8);
  pad(0, AT.lamp, [38, 44.5, 51], .06); pad(AT.lamp, AT.order - .3, [37, 44, 50.5], .06);
  rush(AT.lamp + .3, AT.order - AT.lamp - .2, 300, 1700, .10); wire(AT.order - .1, 38, .34, 3); for (const [i, n] of [50, 57, 62, 66, 69].entries()) wire(AT.order - .1 + i * .035, n, .16, 3.5, i * .3 - .6);
  pad(AT.order, AT.lift, [38, 45, 54, 57], .07); pad(AT.lift, AT.told, [35, 42, 50, 54], .07); pad(AT.told, AT.read, [43, 50, 54, 59], .07); pad(AT.read, AT.dark - .4, [38, 45, 54, 57], .07);
  [0, .5, 1].forEach((d, i) => wire(AT.sides + d * .6, [50, 54, 57][i], .16, 1.6, -.7)); [0, .5, 1].forEach((d, i) => wire(AT.sides + 1.2 + d * .6, [57, 61, 64][i], .16, 1.6, .7));
  const NOTE = [74, 71, 69, 66, 64, 62, 61, 59, 57, 54, 50]; PAIRS.forEach((_, n) => { const t = STEPS(n); wire(t, NOTE[n], .24, 1.1, -.6); wire(t + .15, NOTE[n] + 7, .24, 1.6, .6); });
  wire(AT.lift + .1, NOTE[STEP], .3, 1.6, -.6); wire(AT.lift + .6, NOTE[STEP] + 7, .3, 1.8, .6); rush(AT.lift + 1.1, AT.down - AT.lift - 1.1, 500, 800, .07); wire(AT.down, NOTE[FROM], .34, 1.8, -.6); wire(AT.down + .5, NOTE[FROM] + 7, .38, 3, .6);
  // A pencil on paper.
  for (let i = 0; i < 2; i++) { rush(AT.mark + i * .95, .8, 2600, 3400, .22, .8); }
  for (let t = AT.off; t < AT.dark; t += .1 + .22 * rnd()) wire(t, 52 + 34 * rnd(), .04 + .12 * (t - AT.off) / 3, .8, rnd() * 1.6 - .8); wire(AT.read, 50, .2, 2.5); wire(AT.read + .5, 57, .2, 2.5); wire(AT.read + 1, 66, .2, 3);
  rush(AT.dark, .03, 2500, 1200, .8, .7); wire(AT.dark, 38, .3, .5);
});
