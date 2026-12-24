// ---- Every dot is a note. One doubling is three semitones, whatever the ruler does. ----
stage.score((audio) => {
  const RATE = audio.sampleRate, all = audio.createDynamicsCompressor(), full = audio.createGain(); all.threshold.value = -16; all.ratio.value = 3; full.gain.value = .92; all.connect(full).connect(audio.destination);
  const room = audio.createConvolver(), wet = audio.createGain(), tail = audio.createBuffer(2, RATE * 1.8, RATE); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1;
  for (const ch of [0, 1]) { const d = tail.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = rnd() * Math.exp(-i / RATE * 4.2); } room.buffer = tail; wet.gain.value = .16; room.connect(wet).connect(all);
  const note = (v) => 41 + 3 * Math.log2(v / DATA[0].value), hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // A bar of wood: the tone, and one much higher that is gone at once.
  const bar = (t, n, loud, ring = 1) => [[1, 1, ring], [3.93, .28, .16], [9.2, .10, .05]].forEach(([k, a, len]) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * a, t + .003); g.gain.setTargetAtTime(0, t + .003, len / 3.5); o.connect(g); g.connect(all); g.connect(room); o.start(t); o.stop(t + len * 2 + .1); });
  const hiss = audio.createBuffer(1, RATE * 2, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd(); }
  const rush = (t, len, from, to, loud, q = 1.5) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = hiss; n.loop = true; f.type = "bandpass"; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + len * .35); g.gain.linearRampToValueAtTime(0, t + len); n.connect(f).connect(g).connect(all); n.start(t, t % 1.6); n.stop(t + len); };
  // A clock, one tick a second, for a chart about time.
  for (let t = 0; t < AT.end - 1; t++) rush(t, .03, t % 2 ? 3400 : 4300, 3000, .16, 4);
  // Long low chords, one for each unit.
  const pad = (from, to, notes, loud) => notes.forEach((n, i) => { const o = audio.createOscillator(), f = audio.createBiquadFilter(), g = audio.createGain(); o.type = "triangle"; o.frequency.value = hz(n); o.detune.value = i % 2 ? 5 : -5; f.type = "lowpass"; f.frequency.value = 700; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(loud, from + 1.2); g.gain.setValueAtTime(loud, to - .8); g.gain.linearRampToValueAtTime(0, to + .6); o.connect(f).connect(g); g.connect(all); g.connect(room); o.start(from); o.stop(to + .7); });
  pad(0, 14.4, [41, 48, 53], .05); pad(14.4, 24, [38, 45, 53], .055); pad(24, 31.4, [34, 41, 50, 53], .06); pad(AT.bend, AT.line, [36, 43, 52, 55], .06); pad(AT.line, AT.doubt, [41, 48, 57, 60], .065); pad(AT.doubt, AT.half, [38, 45, 53, 56], .06); pad(AT.half, AT.late, [34, 41, 50, 53], .06); pad(AT.late, AT.end - 1.2, [41, 48, 57, 60], .06);
  DATA.forEach((d, i) => { bar(LANDS[i], note(d.value), .5, 1.6); });
  // The chart stretches: the lower the tone falls, the more fits in.
  for (const list of [[11.35, 12.3], [14.35, 15.3], [17.5, 20.2], [22.2, 25.6], [27.75, 29.2]]) { rush(list[0], list[1] - list[0] + .15, 1500, 240, .34, 1.1); }
  rush(.9, 1.8, 260, 1400, .22, 1.1);
  // It bends: every dot sounds as it leaves the floor, the early ones last.
  for (let i = 0; i < DATA.length; i++) bar(AT.bend + .5 + i * .2, note(DATA[DATA.length - 1 - i].value) + 12, .16, 1.2); rush(AT.bend, 4.4, 200, 1300, .2, .9);
  for (let k = 0; k < 14; k++) bar(AT.stairs + (k * 2 + 1) * 3 / 28, note(FIT.at(2019.12 + k * FIT.days / 365.25)) + 12, .15, .5);
  // The straight line, played from end to end.
  for (let k = 0; k <= 28; k++) { const p = k / 28, v = FIT.at(mix(DATA[0].year, DATA[LAST].year, p)); bar(AT.line + .6 + p * 3.6, note(v), .3, .9); bar(AT.line + .6 + p * 3.6, note(v) + 12, .07, .4); }
  rush(AT.doubt + .9, 1.1, 500, 2600, .16, 1);
  for (const [k, v] of [[0, DATA[LAST].low], [.8, DATA[LAST].high]]) bar(AT.doubt + 1.9 + k, note(v), .42, 1.4);
  // Down to eight in ten: one long slide, two and a half doublings.
  { const o = audio.createOscillator(), g = audio.createGain(), a = AT.fall, b = AT.fall + 1.3; o.type = "triangle"; o.frequency.setValueAtTime(hz(note(DATA[LAST].value)), a); o.frequency.exponentialRampToValueAtTime(hz(note(DATA[LAST].sure)), b); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.13, a + .1); g.gain.setValueAtTime(.13, b - .1); g.gain.linearRampToValueAtTime(0, b + .2); o.connect(g); g.connect(all); g.connect(room); o.start(a); o.stop(b + .3); }
  bar(AT.fall + 1.3, note(DATA[LAST].sure), .5, 1.8); bar(AT.late + .5, note(DATA[LAST].sure), .4, 1.2); bar(AT.late + 1.3, note(DATA[LAST].sure) + 12, .3, 2.2);
});
