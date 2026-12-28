// The band is Offenbach's galop on steel drums (tune/make.py wrote it out); where nothing gets approved a tuba plays it very slowly.
// Everything that lands, ticks, slides or is refused is made here, at the moments that rooms/make.py lets it happen.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, desk = audio.createGain(), roof = audio.createDynamicsCompressor(); for (const [k, v] of [["threshold", -7], ["knee", 2], ["ratio", 18], ["attack", .001], ["release", .09]]) roof[k].value = v; desk.gain.value = .82; desk.connect(roof).connect(audio.destination);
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
  const stamp = (t) => { thud(t, 1.25); air(t, 900, 200, .09, .9); }, paper = (t, side) => { air(t, 2600, 5200, .16, .5, { soft: .1, side, q: .6 }); air(t + .4, 1800, 900, .04, .5, { side }); };
  const no = (t) => { for (const [d, l] of [[0, .13], [.2, .42]]) { tone(t + d, 158, 150, l, .34, { kind: "square" }); tone(t + d, 119, 112, l, .3, { kind: "sawtooth" }); } };

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/galop.mp3")).arrayBuffer()); level.gain.value = .9; tune.connect(level).connect(desk); tune.start(0);

  thud(.2, .8); thud(.5, .7, .3); thud(.8, .9, .2); thud(1.6, 2, .3); clack(1.62, .8, .4); rush(2.6, .5, .5, .3);
  [3.4, 3.6, 3.8].forEach((t, i) => pop(t, [660, 830, 990][i])); stamp(4.0); clack(4.03, .7, .2); tone(4.5, 300, 520, .1, .22, { soft: .01, kind: "triangle", side: .2 }); rush(4.7, .7, .3, .2);
  for (let t = 5.6; t < 7.1; t += .8) clack(t, 1.5, -.4); paper(6.15, -.3);
  for (let i = 1; i < 7; i++) { const t = 7.3 + (i < 6 ? i - 1 : 5.5) * .8; rush(t - .3, .3, .35); thud(t, 1.9); if (i < 6) { thud(t + .1, .9, .1); pop(t + .1, 700 + 60 * i); } }
  for (let i = 0; i < 9; i++) tone(9.02 + i * .022, 523 * 2 ** (i * 2 / 12), 523 * 2 ** (i * 2 / 12), .14, .13, { kind: "triangle" });
  for (let i = 0; i < 3; i++) { clack(10.1 + i * .4 - .2, 1.9, i % 2 ? .4 : -.4); clack(10.1 + i * .4, 1.5, 0); }
  thud(10.62, 2.1); for (let i = 0; i < 15; i++) clack(10.62 + .012 * i, .8 + toss() * .5, toss() - .5);
  for (let t = 12.8; t < 15.1; t += .8) clack(t, 1.5, -.4); [13.15, 13.95, 14.75].forEach((t) => paper(t, -.3));
  rush(15.3, .9, .6, .4); for (let i = 0; i < 4; i++) air(15.7 + i * .35, 500, 900, .2, .3, { soft: .12, q: 2, side: i % 2 ? .3 : -.3 });
  pop(16, 660); no(16.8); rush(17.1, 1, .5, .6);
  tone(18.4, 520, 210, 1.0, .1, { kind: "triangle", side: .3, soft: .05 }); [523, 659, 784, 1047].forEach((f, i) => tone(18.52 + i * .06, f, f, .35, .16, { side: .1 }));
  for (let i = 0; i < 3; i++) thud(20.01 + i * .4 - .02, .7, .1); tone(20.75, 210, 620, .8, .12, { kind: "triangle", side: .3, soft: .05 }); thud(21.15, .9, .1);
  for (let i = 0; i < 4; i++) { rush(22.02 + i * .8, .35, .55, .5); thud(22.4 + i * .8, 1.6, .15); clack(22.42 + i * .8, .7 + i * .1, .2); }
  thud(21.6, 1.6); rush(23.1, .4, .3, -.4); thud(23.55, .8, -.4);
});
