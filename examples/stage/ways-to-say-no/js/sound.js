// Beethoven's Fifth as a boogie, with a small choir that sings "no, no, no, no" (tune/make.py). It rests while somebody asks or thinks.
// Steps, falls, paper, cups and pops are made here, at the beats at which blender/main.py lets them happen.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/fifth.mp3")).arrayBuffer()); level.gain.value = .92; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, step = (b, side = 0) => { thud(on(b), .42, side); clack(on(b) + .01, .5, side); }, land = (b) => { pop(on(b + .05), 380); thud(on(b + .42), .6, .3); };
  for (const [a, , who, lines] of SAID) if (!(a >= 9.5 && a < 11) && !(a >= 3 && a < 5)) lines.forEach((_, i) => pop(on(a + .06 + i * .16), (who === "nina" ? 620 : 460) + 90 * i));
  for (const b of [.05, 17, 19, 21, 27, 29, 31, 37, 43, 61, 78, 85]) land(b);
  for (let i = 0; i < 5; i++) step(5.2 + i * .385, .3 + .2 * (i % 2)); for (let i = 0; i < 5; i++) step(15.2 + i * .385, .3 + .2 * (i % 2)); for (let i = 0; i < 12; i++) step(73.2 + i * .4, .3);
  for (let i = 0; i < 7; i++) pop(on(11.15 + i * .12), 330 + 45 * i); // they come up one after the other
  rush(on(17.5), .2, .4, .4); thud(on(17.98), 1, .5); for (let i = 0; i < 4; i++) step(21.8 + i * .42, .2); // Dave; and a friend who backs away
  tone(on(27.5), 2900, 2850, .2, .1, { side: .3 }); tone(on(28.3), 3300, 3250, .16, .08, { side: .3 }); for (let i = 0; i < 4; i++) step(30 + i * .3, .4 + i * .12);
  rush(on(37.35), .2, .5, .3); thud(on(37.85), 1.7, .3); thud(on(38.05), .6, .3); for (let i = 0; i < 6; i++) air(on(39.4 + i * .07), 2600 + toss() * 1500, 1500, .05, .3, { side: .3 }); for (let i = 0; i < 4; i++) air(on(41.1 + i * .5), 900, 2200, .06, .3, { soft: .1, side: .8 - i * .25 });
  air(on(49.5), 1200, 2600, .1, .5, { soft: .06, side: .4 }); rush(on(50), .15, .5, .5); air(on(50.65), 2400, 700, .12, .6, { side: .6 }); thud(on(51.1), .9, .3); tone(on(51.6), 620, 940, .16, .12, { kind: "sawtooth", soft: .06, side: .3 }); tone(on(52.05), 940, 520, .22, .1, { kind: "sawtooth", soft: .04, side: .3 });
  for (const a of [23, 33, 45, 53, 58, 63]) for (let i = 0; i < 9; i++) pop(on(a + .05 + i * .05), 300 + 38 * i); for (let i = 0; i < 6; i++) thud(on(66.42 + i * .16), .9, i % 3 * .5 - .5);
  rush(on(73), .2, .4, -.5); for (let i = 0; i < 3; i++) clack(on(73.5 + i * .75), 1.4, -.4); pop(on(75.05), 880); for (let i = 0; i < 8; i++) pop(on(78.05 + i * .05), 420 + 50 * i);
});
