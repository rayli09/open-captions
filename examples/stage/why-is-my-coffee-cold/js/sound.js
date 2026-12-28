// ---------------------------------------------------------------- the sound

// Two pieces by Edvard Grieg from 1875, "In the Hall of the Mountain King", faster with each round, and "Morning Mood". They were written out note by note for this film
// (tune/make.py) and are played by the free FluidR3 orchestra. Every note of the first one brings a picture. Keys, glass, slides, clocks and coffee are made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, desk = audio.createGain(), roof = audio.createDynamicsCompressor(); desk.gain.value = 1; roof.threshold.value = -4; roof.knee.value = 3; roof.ratio.value = 16; roof.attack.value = .001; roof.release.value = .08; desk.connect(roof).connect(audio.destination);
  let dice = 21; const toss = () => (dice = dice * 48271 % 2147483647) / 2147483647, hiss = audio.createBuffer(1, RATE * 2, RATE); hiss.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const hall = audio.createConvolver(); { const ir = audio.createBuffer(2, RATE * .9, RATE); for (const c of [0, 1]) { const d = ir.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (toss() * 2 - 1) * Math.exp(-6 * i / d.length); } hall.buffer = ir; const w = audio.createGain(); w.gain.value = .22; hall.connect(w).connect(desk); }
  const send = (node, wet) => { node.connect(desk); const w = audio.createGain(); w.gain.value = wet; node.connect(w).connect(hall); };
  function tone(t, from, to, long, vol, { kind = "sine", side = 0, wet = .2, ease = .003 } = {}) { const o = audio.createOscillator(), v = audio.createGain(), p = audio.createStereoPanner(); o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + ease); v.gain.exponentialRampToValueAtTime(.0005, t + long); p.pan.value = side; o.connect(v).connect(p); send(p, wet); o.start(t); o.stop(t + long + .02); }
  function air(t, from, to, long, vol, { q = .9, side = 0, wet = .15, ease = .002, kind = "bandpass" } = {}) { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain(), p = audio.createStereoPanner(); n.buffer = hiss; n.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + ease); v.gain.exponentialRampToValueAtTime(.0005, t + long); p.pan.value = side; n.connect(f).connect(v).connect(p); send(p, wet); n.start(t, toss()); n.stop(t + long + .02); }
  const key = (t) => { air(t, 2300 + 1500 * toss(), 1700, .02, .5, { q: 1.6, side: toss() * .3 - .15 }); tone(t, 400, 290, .025, .12); };
  // a glass slide dropped into its holder
  const slide = (t, v, side) => { air(t, 5200, 3000, .022, v, { q: 2.5, side }); air(t + .012, 1500, 900, .03, v * .8, { q: 2, side }); };
  const china = (t, v, f, side = 0) => { for (const [k, a, l] of [[1, 1, .22], [2.42, .5, .14], [4.1, .28, .08]]) tone(t, f * k, f * k * .998, l, v * a, { side, wet: .5 }); };
  const tick = (t, v = .3, low = 1) => { air(t, 3600 * low, 2600 * low, .014, v * 1.6, { q: 5, wet: .5 }); tone(t, 1900 * low, 1500 * low, .02, v * .5, { wet: .5 }); };

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/grieg.mp3")).arrayBuffer()); level.gain.value = 1; tune.connect(level).connect(desk); tune.start(0);
  air(0, 700, 900, 1.8, .05, { kind: "lowpass", ease: .3 }); for (let i = 0; i < QUESTION.length; i++) key(.12 + .98 * (i + 1) / QUESTION.length); tone(1.32, 320, 160, .07, .45); air(1.32, 1800, 1200, .03, .4);
  air(1.46, 260, 1500, .44, .55, { ease: .3, q: .8 }); tone(1.88, 95, 46, .24, .8); air(1.88, 900, 300, .09, .6, { kind: "lowpass" });
  CUTS.slice(0, 76).forEach((t, k) => { slide(t, k < 39 ? .20 : .13, k % 2 ? .25 : -.25); if (k < 13) china(t, .085, 1500 + 90 * ((k * 5) % 9), k % 2 ? .3 : -.3); if (k >= 39 && k < 63) tick(t, .34, k % 2 ? 1 : .8); if (k >= 63) air(t, 1500, 4200, .07, .18, { q: .8, ease: .03 }); });
  air(CUTS[19], 700, 1500, CUTS[26] - CUTS[19], .20, { q: 2.4, ease: .1, side: -.3 }); air(CUTS[26], 420, 620, CUTS[39] - CUTS[26], .13, { q: 1.6, ease: .25 });
  for (let i = 0; i < 3; i++) tick(OH + .35 + i * .5, .3, i % 2 ? .8 : 1);
  air(LIFT, 300, 1700, .36, .5, { ease: .22, q: .8 }); FOUND.forEach((_, i) => china(SKY + G * (6 + i), .10, i > 2 ? 1180 : 1760, -.4 + .2 * i));
  china(HOT, .2, 1320); air(SKY + 3.95, 500, 1500, .45, .3, { ease: .25, q: .8 }); air(SKY + 4.4, 420, 700, 2, .07, { ease: .8, kind: "lowpass" });
});
