// ---- The sound: a tick for every line, water, and one bell ----
stage.score((audio) => {
  const rate = audio.sampleRate, out = audio.createGain(), press = audio.createDynamicsCompressor(), hall = audio.createConvolver(), wet = audio.createGain();
  press.threshold.value = -14; press.ratio.value = 3; out.gain.value = .9; out.connect(press).connect(audio.destination); wet.gain.value = .5; hall.connect(wet).connect(out);
  const noise = (seconds, shape = () => 1, seed = 1) => { const b = audio.createBuffer(2, seconds * rate, rate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let x = seed * 7919 + ch * 104729 + 1; for (let i = 0; i < d.length; i++) { x = Math.imul(x ^ x >>> 15, 2246822519) + 12345 | 0; d[i] = (x >>> 0) / 2147483648 - 1; d[i] *= shape(i / rate); } } return b; };
  hall.buffer = noise(4.5, (t) => Math.exp(-t * 1.5) * Math.min(1, t * 60), 3);
  const tone = (at, hz, loud, long, { kind = "sine", pan = 0, send = .2, attack = .002 } = {}) => {
    const o = audio.createOscillator(), a = audio.createGain(), p = audio.createStereoPanner(), w = audio.createGain(); o.type = kind; o.frequency.value = hz; p.pan.value = pan; w.gain.value = send;
    a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(loud, at + attack); a.gain.setTargetAtTime(0, at + attack, long / 4); o.connect(a).connect(p); p.connect(out); p.connect(w).connect(hall); o.start(at); o.stop(at + long * 2 + .1);
  };
  const NOTES = [784, 880, 988, 1175, 1319, 1568, 1760, 1976, 2349, 2637];
  // Each server has its side of the room, and each line its note. Then the lines go on inside the water.
  for (const pane of [0, 1, 2]) for (let k = 1; k < 170; k++) { const at = .4 + pane * .23 + (k / 5 / (1 + pane * .07)) ** (1 / 2.1); if (at < 5) tone(at, NOTES[Math.floor(hash(k, pane) * 10)], .13 + .13 * hash(k, 4) - .11 * ramp(at, 2, 5), .07, { pan: pane * .7 - .7, send: .12, kind: "triangle" }); }
  for (let k = 0; k < 110; k++) { const at = 5 + 6.8 * (k + hash(k, 8)) / 110; tone(at, NOTES[Math.floor(hash(k, 5) * 10)], .034 * (1 - .8 * ramp(at, 9, 11.8)), .06, { pan: hash(k, 6) * 1.6 - .8, send: .5, kind: "triangle" }); }
  // Water: noise that opens and closes as the waves come, thrown quiet when the light finds its line.
  const water = (from, to, loud, wave) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(); n.buffer = noise(6, undefined, 5); n.loop = true; f.type = "lowpass"; f.Q.value = .4; a.gain.setValueAtTime(0, from);
    for (let t = from; t <= to; t += .1) { const s = Math.min(1, (t - from) / 1.2, (to - t) / .7), w = .5 - .5 * Math.cos((t - from) * 2 * Math.PI / wave); a.gain.linearRampToValueAtTime(Math.max(0, loud * s * (.35 + .65 * w)), t); f.frequency.linearRampToValueAtTime(260 + 900 * w ** 1.5, t); }
    n.connect(f).connect(a).connect(out); n.start(from); n.stop(to + .1); };
  water(4.6, 12.2, .42, 2.6); water(18.6, 28.9, .3, 4.6);
  // The lamp turns: a low hum that goes round the room and stops with it.
  { const o = audio.createOscillator(), a = audio.createGain(), p = audio.createStereoPanner(); o.type = "triangle"; o.frequency.value = 98; a.gain.setValueAtTime(0, 6.2); a.gain.linearRampToValueAtTime(.16, 7); a.gain.setValueAtTime(.16, 11); a.gain.linearRampToValueAtTime(0, 12); for (let t = 6.2; t < 12; t += .05) p.pan.setValueAtTime(.7 * Math.sin(TARGET - 2 * Math.PI * (1 - soft(t, 6.4, 11.6)) * 1.6), t); o.connect(a).connect(p).connect(out); o.start(6.2); o.stop(12); }
  // The line that matters: two low, dry notes nobody else has.
  for (const at of [12, 12.25]) { tone(at, 196, .3, .3, { send: .3 }); tone(at, 392, .1, .2, { send: .3 }); } tone(13, 98, .3, .9, { send: .4 });
  // The bell goes through the air twice, and then it rings.
  for (const [at, loud] of [[15.5, .14], [16.5, .26]]) { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(); n.buffer = noise(1, undefined, 9); f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(180, at - .4); f.frequency.linearRampToValueAtTime(520, at); f.frequency.linearRampToValueAtTime(160, at + .4); a.gain.setValueAtTime(0, at - .4); a.gain.linearRampToValueAtTime(loud, at); a.gain.linearRampToValueAtTime(0, at + .4); n.connect(f).connect(a).connect(out); n.start(at - .4); n.stop(at + .45); }
  [[.5, .2, 11], [1, .3, 8], [1.19, .2, 6], [1.5, .1, 5], [2, .26, 5], [2.51, .1, 3], [2.66, .08, 2.6], [3.01, .1, 2.2], [4.17, .09, 1.4], [5.43, .07, .9], [6.8, .05, .6], [8.2, .04, .4]].forEach(([k, loud, long], i) => { tone(STRIKE, 196 * k, loud * .8, long, { send: .35, pan: i % 2 * .3 - .15 }); if (i < 5) tone(STRIKE, 196 * k * 1.0023, loud * .5, long, { send: .3, pan: .15 - i % 2 * .3 }); });
  { const n = audio.createBufferSource(), a = audio.createGain(), f = audio.createBiquadFilter(); n.buffer = noise(.1, (t) => Math.exp(-t * 90), 11); f.type = "bandpass"; f.frequency.value = 2400; a.gain.value = .5; n.connect(f).connect(a).connect(out); n.start(STRIKE); }
  // Large letters are typed: a dry tick each.
  for (const [text, at] of TITLES) [...text].forEach((c, i) => { if (c !== " ") tone(at + i / 30, 2093 - 140 * (i % 3), .09, .025, { kind: "square", send: .1 }); });
});
