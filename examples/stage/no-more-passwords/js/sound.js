// Pachelbel's Canon, politely, then as punk (tune/make.py). Paper is made here: typing, scissors' pieces and torn ones that are slapped on, the page that tears, fists, the cat.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/canon.mp3")).arrayBuffer()); level.gain.value = .95; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, slapped = (b, big = 1, side = 0) => { air(on(b) - .05 < 0 ? 0 : on(b) - .05, 900, 2600, .03, .25 * big, { soft: .04, side }); air(on(b) + .03, 3800 / big, 700, .045 * big, .8 * big, { side, q: .7 }); tone(on(b) + .03, 170 / big, 70 / big, .06 * big, .5 * big, { side }); };
  const strip = (b, side) => { slapped(b, .8, side); for (let i = 0; i < 3; i++) air(on(b) + .06 + i * .03, 5200 + toss() * 2000, 3000, .018, .22, { side }); };
  [...FIRST].forEach((_, i) => clack(on(.9 + i * .3), 1.5 + toss() * .5, -.4 + i * .12)); RULES.forEach(([a], i) => strip(a, i % 2 ? .4 : -.4)); PATCH.forEach(([a, i]) => slapped(a, .9, -.6 + i * .15)); slapped(CAT, 1.3);
  for (const [w, a] of [SECOND, MORE]) [...w].forEach((_, i) => slapped(a + i * .14, .65, -.6 + i * .15)); COUNT.forEach((a) => slapped(a, 1.1));
  for (let i = 0; i < 26; i++) air(on(RIP - .1) + i * .014, 1500 + toss() * 4200, 900 + toss() * 1500, .02, .55, { side: toss() - .5, q: .6 }); air(on(RIP), 700, 2600, .3, .6, { soft: .05 }); // the page
  STUCK.forEach(([a], i) => slapped(a, 1.5, i % 2 ? .3 : -.3)); for (let b = 50; b < 57; b++) { thud(on(b + .85), .7, b % 2 ? .4 : -.4); air(on(b + .35), 620, 480, .09, .5, { q: 3, soft: .02, side: b % 2 ? .5 : -.5 }); air(on(b + .35), 1650, 1300, .08, .3, { q: 5, soft: .02, side: b % 2 ? .5 : -.5 }); } // fists, and a crowd that says hey
  slapped(THUMB, .9); slapped(TITLE, 1.4); slapped(LINE, .9, .2); rush(on(PAW), .14, .35); thud(on(PAW + .4), 1.1); tone(on(PAW + 1.1), 880, 885, .09, .2); tone(on(PAW + 1.4), 1320, 1325, .16, .2); slapped(HELLO, 1.3, .4); [...WAY.who].forEach((_, i) => slapped(HELLO + .4 + i * .14, .65, -.6 + i * .12));
  const mew = (b, f, long, vol) => { tone(on(b), f, f * 1.45, long * .4, vol, { kind: "sawtooth", soft: long * .3, side: .3 }); tone(on(b) + long * .55, f * 1.45, f * .8, long * .6, vol * .85, { kind: "sawtooth", soft: .04, side: .3 }); }; mew(CAT + .4, 330, .36, .16); mew(HELLO + 2.2, 560, .3, .13);
});
