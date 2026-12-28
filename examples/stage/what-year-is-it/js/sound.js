// Daisy Bell, the first song a computer ever sang, played by three floppy disk drives and a small band (tune/make.py). It is silent after "No.".
// The switch, the keys, the disks and the error are made here, at the beats at which blender/main.py lets them happen.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/daisy.mp3")).arrayBuffer()); level.gain.value = .92; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, beep = (b, f, long = .07, v = .12) => tone(on(b), f, f, long, v, { kind: "square" });
  const type = (a, z) => { for (let b = a; b < z; b += .19) { clack(on(b), 1.3 + toss() * .7, toss() * .8 - .4); thud(on(b), .28, 0); if (toss() > .5) beep(b, 1320, .02, .05); } };
  const drop = (b, big = 1.3) => { rush(on(b - .16), .14, .35); thud(on(b), big); clack(on(b) + .01, .5); }, disks = (b, n) => { clack(on(b), .6, .2); thud(on(b), .6, .2); for (let i = 0; i < n; i++) air(on(b + .08 + i * .07), 700 + toss() * 500, 2600, .05, .32, { soft: .04, side: toss() * 1.6 - .8 }); };
  clack(on(.58), .5, -.2); thud(on(.6), 1.1, -.2); clack(on(.72), 1.1, -.2); tone(on(.7), 42, 120, .9, .4, { soft: .3 }); tone(on(1.1), 9000, 15000, .3, .05, { soft: .05 }); air(on(1.1), 300, 5000, .1, .5, { soft: .05 }); beep(1.45, 1046, .16, .16); // switched on
  for (const [a, z] of [[1.7, 3.2], [5.7, 7.5], [9.8, 11], [14.3, 17], [19.4, 21.4], [26.6, 27.8], [31.2, 32.4], [84.1, 85.8], [88.6, 91.4]]) type(a, z);
  for (const b of [4, 8, 12.5, 17.5, 22, 23, 24, 25, 28, 28.75, 29.5, 57, 58, 59, 60, 64, 66, 86.5]) drop(b + .16, b === 17.5 || b === 8 ? 2 : 1.3);
  for (const b of [33, 37, 41, 45, 49, 53]) { drop(b + .16, 1.2); disks(b + .1, 4); }
  for (let i = 0; i < 6; i++) clack(on(34.4 + i * .28), 1.6 + toss() * .4); for (let i = 0; i < 8; i++) air(on(46 + i * .25), 1800 + 200 * (i % 2), 900, .05, .25, { side: .3 }); for (let i = 0; i < 4; i++) beep(54 + i * .45, 660 + 160 * i, .06, .1);
  for (let i = 0; i < 4; i++) { beep(57.05 + i, 196, .2, .2); beep(57.05 + i, 207, .2, .2); } tone(on(61.5), 520, 60, 1.1, .3, { kind: "triangle", soft: .01 });       // too old
  { let b = 68; for (const [f, l] of [[1300, .25], [2100, .25], [980, .3], [1650, .3]]) { tone(on(b), f, f * 1.03, l * .36, .09, { kind: "square" }); tone(on(b), f * 1.5, f * 1.4, l * .36, .06, { kind: "square" }); b += l; } air(on(69.1), 1200, 3600, .3, .5, { soft: .08, q: .5 }); } // it dials
  thud(on(70), 2.2); disks(70, 24); for (let i = 0; i < 6; i++) pop(on(70.1 + i * .12), 420 + 90 * i); for (let i = 0; i < 8; i++) pop(on(76.05 + i * .06), 520 + 50 * i);
  tone(on(92.5), 9000, 200, .3, .12, { soft: .01 }); air(on(92.5), 5000, 300, .16, .5); clack(on(92.52), .6); tone(on(92.6), 130, 38, .7, .35, { soft: .02 });
});
