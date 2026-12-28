// Danse macabre by Saint-Saens, written out in tune/make.py: twelve strokes, a fiddle out of tune, and they dance until the cock crows. It stops dead
// when somebody is at the door. Steps, bites, letters and the light are made here, at the bars at which blender/main.py lets them happen.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, desk = audio.createGain(), roof = audio.createDynamicsCompressor(); for (const [k, v] of [["threshold", -7], ["knee", 2], ["ratio", 18], ["attack", .001], ["release", .09]]) roof[k].value = v; desk.gain.value = .56; desk.connect(roof).connect(audio.destination);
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/danse-macabre.mp3")).arrayBuffer()); level.gain.value = .92; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BAR, wood = (b, f = 1, v = 1, side = 0) => { tone(on(b), 420 * f, 300 * f, .05, .34 * v, { side, kind: "triangle" }); air(on(b), 1800 * f, 700, .03, .4 * v, { side }); };
  const squeak = (b, f, side = 0, v = .16) => tone(on(b), f, f * 1.35, .07, v, { kind: "triangle", soft: .02, side }), bite = (b, side = 0, big = 1) => { air(on(b), 4200, 1500, .025, .6 * big, { side }); tone(on(b) + .012, 1250, 700, .03, .3 * big, { side, kind: "square" }); thud(on(b) + .015, .5, side); };
  const check = (b) => { air(on(b), 2600, 4200, .05, .5, { soft: .02, q: 1.6 }); air(on(b + .09), 3000, 5600, .07, .55, { soft: .03, q: 1.6 }); }, quack = (b, f = 1, side = .2) => { for (const [k, h] of [[0, 1], [.004, 2.02]]) tone(on(b) + k, 520 * f * h, 330 * f * h, .11, .2 / h, { kind: "sawtooth", soft: .014, side }); };
  const switch_ = (b) => { clack(on(b), .8); clack(on(b) + .05, 1.25); thud(on(b), .5); };
  for (let i = 0; i < 7; i++) clack(on(.12 + i / 3), i % 2 ? .75 : .95, .5);                                      // the clock
  switch_(2.5); for (let i = 0; i < 12; i++) pop(on(3.03 + i / 3), 500 + 45 * (i * 5 % 12));                      // the light goes out, twelve pairs of eyes
  clack(on(7.12), 1.5, -.5); switch_(7.33); for (let i = 0; i < 5; i++) wood(7.68 + i * .02, .7 + i * .13, .6, -.6 + i * .3); // the lamp pulls its cord, all land
  for (let i = 0; i < 4; i++) { bite(9.33 + i / 3, -.4 + i * .2, .8); squeak(9.2 + i / 3, 900 + 60 * i, 0, .1); } bite(10.44, .3, 1.5); thud(on(10.45), 1.5, .3); // after the invoice
  for (let i = 0; i < 5; i++) { clack(on(11.07 + i / 6), 1.5 + i * .12); tone(on(11.07 + i / 6), 1180, 1180, .07, .12, { kind: "square" }); } rush(on(11.96), .3, .5); thud(on(12.33), 1.2); squeak(12.45, 700, -.4); squeak(12.7, 820, .4);
  for (let i = 0; i < 8; i++) air(on(13.27 + i * .13), i % 2 ? 1300 : 1900, i % 2 ? 2000 : 1200, .07, .5, { soft: .03, side: .5 - i * .12 }); wood(14.7, .7); // rub, rub
  for (let i = 0; i < 5; i++) { for (let j = 0; j < 3; j++) clack(on(15 + i / 2.4) + j * .012, 1.1 + toss() * .5, i % 2 ? .3 : -.1); if (i) quack(15.03 + i / 2.4, 1 + .08 * (i % 3)); } tone(on(16.66), 900, 1700, .1, .24, { soft: .02 });
  for (let i = 0; i < 2; i++) { air(on(17.02 + i / 2), 700, 2600, .06, .4, { soft: .05, side: -.4 }); bite(17.27 + i / 2, 0, 1.1); pop(on(17.31 + i / 2), 700 + 160 * i); } // eats three drafts
  for (const [i, b] of [18.18, 18.5, 18.64].entries()) tone(on(b), i ? 1500 : 2300, i ? 1420 : 2200, .3, .2, { kind: "triangle" }); air(on(18.38), 1800, 5200, .05, .7, { soft: .08, q: 2 }); // the link
  for (let i = 0; i < 6; i++) { wood(19.05 + i * .16, i % 2 ? 1.2 : .9, .6, .6 - i * .16); air(on(19.1 + i * .16), 5200, 3800, .02, .4, { side: .6 - i * .16 }); } air(on(19.98), 6200, 2600, .05, 1); clack(on(20.02), 2.2); rush(on(20.1), .3, .45, .3); thud(on(20.42), 2, .3);
  for (let i = 0; i < 9; i++) tone(on(21.32 + i * .062), 420 + 60 * (i * 7 % 5), 900 + 60 * (i * 3 % 5), .05, .16, { side: .2, soft: .01 }); squeak(21.8, 900, .3, .3);           // coffee, and what the cactus thinks of it
  for (let i = 0; i < 12; i++) for (const s of [-.6, 0, .6]) wood(22 + i / 6 + s * .02, .7 + toss() * .6, .5, s);  // feet
  for (let i = 0; i < 6; i++) { rush(on(24.02 + i * .17), .16, .3, i % 2 ? .5 : -.5); wood(24.3 + i * .17, .7 + i * .16, 1.2); } for (let i = 0; i < 4; i++) squeak(25.3 + i * .17, 500 + 60 * i, 0, .1);
  thud(on(26.0), .8, .8); for (let i = 0; i < 26; i++) tone(on(26.12) + i * .017, 150 + 9 * i + 20 * toss(), 170 + 9 * i, .012, .15, { kind: "sawtooth", side: .8 }); pop(on(26.55), 420); // a door
  for (let i = 0; i < 4; i++) squeak(26.4 + i * .55, 330 - 20 * i, -.2, .08); pop(on(27.55), 900); pop(on(28.12), 380); for (let i = 0; i < 12; i++) tone(on(28.5) + i * .014, 330 - 9 * i, 320 - 9 * i, .012, .13, { kind: "sawtooth", side: .8 }); clack(on(28.72), .6, .8);
  check(28.98); for (let i = 0; i < 20; i++) wood(29.8 + i * .055, .7 + toss() * .7, .7, toss() * 1.6 - .8); for (let i = 0; i < 12; i++) wood(30.52 + i * .02, .6 + i * .07, .9, -.8 + i * .14); switch_(30.88);
  for (const [i, f] of [2600, 3100, 2800, 3300, 2900].entries()) tone(on(31.1) + i * .13, f, f * 1.25, .05, .07, { soft: .01, side: -.6 }); pop(on(31.3), 420); pop(on(32.4), 480); pop(on(32.92), 700); for (let i = 0; i < 11; i++) pop(on(33.04 + i * .02), 520 + 40 * i);
  thud(on(34.05), 1.2); for (let i = 0; i < 11; i++) wood(34.15 + i * .05, .8 + i * .05, .5, -.7 + i * .13); pop(on(37.25), 460); for (let i = 0; i < 24; i++) clack(on(37.1 + i * .075), 2.2 + toss() * .5, .1); squeak(38.5, 600, 0, .2);
  for (const [, , done] of JOBS) check(done);
});
