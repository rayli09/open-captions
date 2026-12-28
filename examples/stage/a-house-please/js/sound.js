// Brahms's Hungarian Dance no. 5 for a small band (tune/make.py): it stops, runs and sighs as Derek does.
// Hammers, houses that pop up, wheels, balloons, the crash, the sign and the cat are made here, at the beats at which blender/main.py lets them happen.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/dance.mp3")).arrayBuffer()); level.gain.value = .92; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, up = (b, big = 1) => { tone(on(b), 170 / big, 620 / big, .13, .4, { side: .35, soft: .02 }); thud(on(b + .3), .8 * big, .35); air(on(b), 700, 2400, .12, .35, { side: .35, soft: .02 }); };
  const mew = (b, f, long, vol, side = .35) => { tone(on(b), f, f * 1.5, long * .4, vol, { kind: "sawtooth", soft: long * .3, side }); tone(on(b) + long * .55, f * 1.5, f * .85, long * .6, vol * .85, { kind: "sawtooth", soft: .04, side }); };
  for (const [a, , lines] of SAID) lines.forEach((_, i) => pop(on(a + .04 + i * .14), 470 + 90 * i));
  for (const b of [2.5, 6, 9, 10.5, 13, 14.6, 16.6, 38.85, 40.1, 41.35]) up(b); up(4.7, 1.35); up(7.5, .85); up(33.8, 1.2); up(48.4, .8); // each house
  for (const [a, z] of [[.8, 2.4], [4.9, 11.4], [13.2, 20], [26.2, 30.4], [32.6, 43]]) for (let b = a, i = 0; b < z; b += .75, i++) clack(on(b + toss() * .06), 1.25 + .25 * (i % 3), i % 2 ? .75 : -.1); // and the hammers
  thud(on(18.6), .8, .3); thud(on(18.75), .8, .4); rush(on(19), .3, .4, .4); tone(on(19.72), 1900, 1500, .1, .08, { kind: "sawtooth", side: .5 }); // on wheels
  for (let i = 0; i < 5; i++) tone(on(20.8 + i * .07), 500 + 60 * i, 900 + 80 * i, .05, .2, { side: .3 }); rush(on(21.2), .8, .32, .4); // balloons
  tone(on(24.0), 1900, 420, .3, .17, { side: .35, soft: .02 }); thud(on(24.8), 2, .35); air(on(24.8), 1800, 300, .3, .7, { side: .35 }); for (let i = 0; i < 5; i++) clack(on(24.98 + i * .13 + toss() * .05), .6 + toss() * .7, toss()); // and down
  for (const [b, k] of [[26.7, 1], [28.1, 1.4], [29.4, 2]]) { rush(on(b) - .12, .12, .3 * k, .3); thud(on(b + .2), k, .4); tone(on(b + .2), 1320 / k, 1300 / k, .35, .1 * k, { side: .4 }); } // DEREK
  for (let i = 0; i < 4; i++) tone(on(30.9 + i * .4), 1500 - 90 * i, 2300 - 90 * i, .035, .16, { side: i % 2 ? .6 : -.6 }); mew(34.4, 520, .34, .1); mew(36.75, 330, .3, .1); clack(on(36.5), 1.6, .3); // sweat, a cat, a serious one
  mew(41.8, 640, .2, .08); for (let i = 0; i < 7; i++) pop(on(41.45 + i * .06), 500 + 60 * i); air(on(45.4), 420, 300, 1.2, .1, { soft: .4, kind: "lowpass" }); // dots; then the wind blows
  for (let i = 0; i < 6; i++) { thud(on(51.0 + i * .12), .85, i % 3 * .5 - .4); clack(on(51.12 + i * .12), .8, i % 3 * .5 - .4); } tone(on(52.7), 1568, 1560, .4, .1); tone(on(52.95), 2093, 2085, .5, .1);
  thud(on(54.6), .7); for (let i = 0; i < 13; i++) pop(on(54.68 + i * .1), 330 + 38 * i); // all of them, in a row
  tone(on(63.4), 300, 760, .1, .22, { side: -.1, soft: .02 }); thud(on(64.85), 1, -.1); clack(on(65), .8, -.1);
});
