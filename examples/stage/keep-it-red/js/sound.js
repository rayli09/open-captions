// The Bumblebee comes from tune/make.py. The paper is made here: a pat for each strip that lands, a flutter for what flies, and the shredder.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, desk = audio.createGain(), roof = audio.createDynamicsCompressor(); for (const [k, v] of [["threshold", -7], ["knee", 2], ["ratio", 18], ["attack", .001], ["release", .09]]) roof[k].value = v; desk.gain.value = .62; desk.connect(roof).connect(audio.destination);
  let dice = 11; const toss = () => (dice = dice * 48271 % 2147483647) / 2147483647, hiss = audio.createBuffer(1, RATE * 2, RATE); hiss.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const shape = (node, t, long, vol, soft, side) => {
    const v = audio.createGain(), p = audio.createStereoPanner(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + soft); v.gain.exponentialRampToValueAtTime(.0003, t + soft + long);
    p.pan.value = side; node.connect(v).connect(p).connect(desk);
  };
  function tone(t, from, to, long, vol, { kind = "sine", side = 0, soft = .003 } = {}) { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + soft + long); shape(o, t, long, vol, soft, side); o.start(t); o.stop(t + soft + long + .03); }
  function air(t, from, to, long, vol, { q = .9, side = 0, soft = .002, kind = "bandpass" } = {}) { const n = audio.createBufferSource(), f = audio.createBiquadFilter(); n.buffer = hiss; n.loop = true; f.type = kind; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + soft + long); n.connect(f); shape(f, t, long, vol, soft, side); n.start(t, toss()); n.stop(t + soft + long + .03); }
  const thud = (t, big = 1, side = 0) => { tone(t, 180 / big, 60 / big, .09 * big + .05, .6, { side }); air(t, 1500 / big, 260, .05 * big, .6, { side }); };
  const pat = (t, side, vol) => { air(t, 2600 + toss() * 1800, 1300, .022, vol, { side, q: .7 }); tone(t, 240 + toss() * 90, 150, .02, vol * .5, { side }); }, pop = (t, f) => tone(t, f, f * 1.6, .08, .3, { soft: .006 }), rush = (t, long, vol = .4, side = 0) => air(t, 400, 2100, long * .4, vol, { soft: long * .6, q: .7, side });
  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/bumblebee.mp3")).arrayBuffer()); level.gain.value = 1.25; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT;
  pop(on(.02), 330); REPLIES.forEach(([b], i) => pop(on(b), 520 - 50 * i));
  for (let i = 0; i < 26; i++) tone(on(7.35) + i * .02, 118 + (i % 2) * 14, 104, .03, .22 * Math.min(1, i / 5), { kind: "sawtooth" }); air(on(7.4), 1800, 3200, .5, .5, { soft: .12, q: .6 }); // the shredder
  for (let i = 0; i < 90; i++) { const b = 8.6 + 3.9 * toss(); pat(on(b), toss() * 1.2 - .8, .05 + .1 * toss()); } rush(on(12.7), .5, .4);
  for (const b of HOPS) { const many = SCRAPS.filter((s) => s.land === b || s.again === b).length, side = b >= 50 ? (b - 51.5) / 3 : .35; for (let i = 0; i < Math.min(4, many); i++) pat(on(b) + i * .009, side + toss() * .2 - .1, .2 + .02 * Math.min(8, many)); }
  for (const b of [19.3, 24.2, 25.95, 27.2, 28.45, 29.7]) rush(on(b), .2, .32, .5); for (const b of [37, 38, 39]) thud(on(b), 1.5); rush(on(42.8), .35, .4); rush(on(49.5), .25, .4); SOURCES.forEach((_, i) => pop(on(45.9 + i * .25), 480 + 90 * i)); pop(on(46.8), 760);
  thud(on(53), 1.5); [880, 1318].forEach((f, i) => tone(on(56.5) + i * .1, f, f, .3, .24));
});
