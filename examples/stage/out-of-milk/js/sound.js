// "Twinkle, twinkle", one phrase for each voice, played as that voice would (tune/make.py). The liquid is made here: it falls, lands, gulps from one shape to the next
// and pops with each word; and the cow.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, desk = audio.createGain(), roof = audio.createDynamicsCompressor(); for (const [k, v] of [["threshold", -7], ["knee", 2], ["ratio", 18], ["attack", .001], ["release", .09]]) roof[k].value = v; desk.gain.value = .6; desk.connect(roof).connect(audio.destination);
  let dice = 11; const toss = () => (dice = dice * 48271 % 2147483647) / 2147483647, hiss = audio.createBuffer(1, RATE * 2, RATE); hiss.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const shape = (node, t, long, vol, soft, side) => {
    const v = audio.createGain(), p = audio.createStereoPanner(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + soft); v.gain.exponentialRampToValueAtTime(.0003, t + soft + long);
    p.pan.value = side; node.connect(v).connect(p).connect(desk);
  };
  function tone(t, from, to, long, vol, { kind = "sine", side = 0, soft = .003 } = {}) { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + soft + long); shape(o, t, long, vol, soft, side); o.start(t); o.stop(t + soft + long + .03); }
  function air(t, from, to, long, vol, { q = .9, side = 0, soft = .002, kind = "bandpass" } = {}) { const n = audio.createBufferSource(), f = audio.createBiquadFilter(); n.buffer = hiss; n.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + soft + long); n.connect(f); shape(f, t, long, vol, soft, side); n.start(t, toss()); n.stop(t + soft + long + .03); }
  const thud = (t, big = 1, side = 0) => { tone(t, 190 / big, 62 / big, .09 * big + .05, .75, { side }); air(t, 1500 / big, 260, .05 * big, .8, { side }); };
  const clack = (t, f = 1, side = 0) => { tone(t, 740 * f, 610 * f, .035, .3, { side, kind: "triangle" }); air(t, 3300 * f, 1900, .02, .5, { side }); };
  const pop = (t, f) => tone(t, f, f * 1.6, .08, .34, { soft: .006 }), rush = (t, long, vol = .5, side = 0) => air(t, 300, 1700, long * .4, vol, { soft: long * .6, q: .7, side });

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/voices.mp3")).arrayBuffer()); level.gain.value = .95; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, gulp = (b, side, vol = 1) => { tone(on(b), 140, 520, .1, .42 * vol, { soft: .03, side: -side * .4 }); tone(on(b + .3), 620, 210, .09, .34 * vol, { soft: .012, side: side * .4 }); air(on(b), 500, 1900, .14, .28 * vol, { soft: .05, q: 1.6 }); tone(on(b + .52), 260, 390, .05, .22 * vol, { side: side * .4 }); };
  tone(0, 1500, 320, .17, .16, { soft: .02, side: .3 }); thud(on(.55), 1.5, .3); tone(on(.6), 240, 620, .1, .4, { soft: .01, side: .3 }); tone(on(.95), 420, 760, .06, .2, { soft: .01, side: .3 }); // it falls and lands
  for (const [a, , , side, , , who, lines, face] of SAID) { if (a) gulp(a, side); if (who) pop(on(a + .16), 720); const step = face === "baby" ? .8 : a === 0 ? .3 : .24, first = a === 0 ? .75 : who ? .4 : .2; lines.forEach((_, i) => pop(on(a + first + .04 + i * step), 430 + 80 * i)); }
  REEL.forEach((_, i) => { tone(on(73 + i * STEP), 200 + 24 * i, 520 + 40 * i, .07, .34, { soft: .02, side: i % 2 ? .3 : -.3 }); }); pop(on(73.3), 520); pop(on(75.1), 620);
  gulp(79.5, 0, 1.2); thud(on(79.8), 1.1); pop(on(81.3), 520); pop(on(83.3), 700); gulp(88, 1); pop(on(88.35), 430); pop(on(88.6), 510); gulp(91.5, 1, 1.2); pop(on(91.95), 430); pop(on(92.2), 510);
  for (const [f, v] of [[1, .15], [1.5, .06], [2.01, .07]]) { tone(on(93.4), 118 * f, 176 * f, .3, v, { kind: "sawtooth", soft: .2, side: .4 }); tone(on(93.4) + .42, 176 * f, 104 * f, .62, v, { kind: "sawtooth", soft: .05, side: .4 }); } // moo
});
