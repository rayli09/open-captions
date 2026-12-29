// Frère Jacques is written in tune/make.py. Made here: a pen that draws, bubbles, keys, windows that fill, a pop for each shop and what its seller has to say.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/round.mp3")).arrayBuffer()); level.gain.value = .95; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, pen = (a, z, vol = .1) => { for (let b = a; b < z; b += .13 + toss() * .1) air(on(b), 3800 + toss() * 2600, 3000 + toss() * 2000, .035, vol * (.5 + toss()), { soft: .012, q: 1.6, side: toss() * 1.2 - .6 }); };
  const bubble = (b, mine) => { pop(on(b), mine ? 520 : 390); }, keys = (b, z) => { for (let q = b; q < z; q += .24) clack(on(q), 1.5 + toss() * .5, .3); }, leap = (b, big = 1) => { rush(on(b) - .12, .14, .42); tone(on(b), 210, 640, .09, .42 * big, { soft: .004 }); thud(on(b) + .03, 1.05 * big); };
  pen(0, 2.6, .16); rush(on(2.2), .7, .4); thud(on(ICON - .4), 1); pop(on(ICON - .35), 480); rush(on(ICON + .4), .3, .3); rush(on(CHAT - .5), .3, .25);
  FIRST.forEach((b, i) => { bubble(b, i % 2); if (i % 2) keys(b + .15, b + .85); }); pen(ZOOM + .5, 20, .15); for (let i = 0; i < 9; i++) { pop(on(20.3 + i * .32), 420 + 60 * i); thud(on(20.3 + i * .32), .45, i % 2 ? .4 : -.4); } rush(on(27.1), .3, .5);
  SHOPS.forEach(({ at }, i) => leap(at + (i ? 0 : .25), i === 2 ? .35 : 1)); rush(on(ANY), .28, .5); pen(ANY + .3, ANY + 2.4, .13); [0, 1, 2, 3].forEach((i) => pop(on(LINE + i * .28), 440 + 70 * i));
  SECOND.forEach(([, b], i) => bubble(b - (i === 2 ? .9 : 0), i % 2)); keys(SECOND[1][1] + .15, SECOND[1][1] + .8);
  const woof = (b) => { tone(on(b), 420, 190, .1, .5, { kind: "sawtooth", soft: .008 }); air(on(b), 900, 500, .09, .5, { q: 1.2, soft: .006 }); }; woof(41.4); woof(42.1); const coo = (b, f) => { for (let i = 0; i < 6; i++) tone(on(b) + i * .034, f, f * 1.07, .03, .2, { soft: .008 }); }; coo(49.3, 420); coo(50.2, 380);
  tone(on(45.6), 260, 120, .42, .22, { kind: "triangle", soft: .06 }); air(on(45.6), 900, 380, .42, .22, { soft: .08 }); air(on(36.8), 5200, 6000, .5, .16, { soft: .12, q: .6 }); // a sigh, and shh
  tone(on(ALONE + .4), 330, 190, .4, .16, { kind: "triangle", soft: .06 }); for (let i = 0; i < 5; i++) thud(on(COMES + .3 + i * .62), .8, .8 - i * .15); pop(on(MEETS), 700); pop(on(MEETS + .3), 900); rush(on(CLOSE), .22, .3); thud(on(CLOSE + .6), 1); thud(on(SOLD), 1.6); air(on(SOLD), 3800, 900, .07, .8); leap(NAMED + .1, .8);
});
