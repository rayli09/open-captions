// The caprice is written in tune/make.py. Made here: a key for every letter, a pop for every thing, its own noise for some, a hob, and a crowd.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/caprice.mp3")).arrayBuffer()); level.gain.value = .95; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, key = (b, long = 0) => { const f = .85 + toss() * .35; clack(on(b), f * 1.5, toss() * .5 - .25); air(on(b), 1500 * f, 700, .03, .45); if (long) thud(on(b), .5); };
  let was = "", before = ""; for (const [b, text, what] of TYPED) {
    if (text.length < before.length - 1) { rush(on(b) - .03, .12, .35); clack(on(b), .7); } else if (b > 0) key(b); before = text;
    if (what && what !== was) { const f = { pea: 900, pin: 1100, pearl: 760, ham: 260, pine: 300, sign: 240 }[what] ?? 380 + toss() * 200; if (what !== "after") { pop(on(b) + .02, f); tone(on(b) + .02, f / 2, f, .1, .34, { soft: .004 }); thud(on(b) + .05, ["ham", "beet", "butter", "pan", "sign"].includes(what) ? 1.3 : .8); } }
    was = what || was;
  }
  tone(on(7), 90, 150, .5, .22, { kind: "sawtooth", soft: .05 }); tone(on(8.1), 420, 415, .09, .16, { kind: "square" }); tone(on(8.45), 420, 415, .16, .16, { kind: "square" }); // the car
  for (let i = 0; i < 6; i++) tone(on(9.1) + i * .07, 300 + 90 * (i % 3), 760, .05, .13, { side: toss() - .5 }); rush(on(11), .5, .4); // bubbles, a carpet that flies
  for (let i = 0; i < 14; i++) tone(on(19.8) + i * .034, 205 + 18 * (i % 2), 214, .03, .11, { kind: "sawtooth", soft: .008 }); for (let i = 0; i < 9; i++) tone(on(28.6) + i * .035, 1400 + 190 * i, 1500 + 190 * i, .16, .11, { side: i / 5 - .9 }); // bee, magic
  tone(on(43.3), 1500, 2300, .07, .2, { soft: .01 }); tone(on(43.8), 1700, 2500, .07, .18, { soft: .01 }); tone(on(48.1), 1900, 900, .16, .16, { soft: .01 }); // the hamster
  thud(on(PAN), 2); tone(on(PAN) + .01, 523, 517, .9, .3, { kind: "triangle" }); tone(on(PAN) + .01, 1310, 1300, .6, .16); air(on(PAN) + .35, 500, 2600, .3, .6, { soft: .12 }); // iron, gas
  for (let q = on(PAN) + .6; q < on(SUIT) - .1; q += .05) air(q, 5200 + 2600 * toss(), 4600, .05, .035 + .09 * toss() * clamp((q - on(PAN)) / 3, .3, 1), { soft: .012, q: .8, side: toss() * .8 - .4 });
  tone(on(51.5), 1100, 800, .13, .16, { soft: .02 }); tone(on(53.9), 1300, 2400, .15, .2, { soft: .01 }); for (let i = 0; i < 6; i++) tone(on(55.1 + i * .3), 1700, 2500, .06, .16, { soft: .008 }); tone(on(58), 1500, 2700, .3, .2, { soft: .02 });
  thud(on(SUIT), 1.8); air(on(SUIT), 4200, 900, .1, .8); for (const [b, n] of [[SUIT, 3], [63.2, 10], [64.4, 22], [65.8, 40]]) for (let i = 0; i < n; i++) tone(on(b) + .05 + toss() * .5, 1300 + 900 * toss(), 2100 + 700 * toss(), .06, .3 / Math.sqrt(n + 6), { soft: .01, side: toss() * 1.6 - .8 });
  rush(on(BACK) - .05, .16, .4); thud(on(BACK + .5), .9); tone(on(BACK + 1), 1500, 2600, .1, .22, { soft: .01 }); tone(on(BACK + 1.6), 1600, 2700, .1, .2, { soft: .01 });
  for (let i = 0; i < TAG.length; i++) if (TAG[i] !== " ") clack(on(SAY + i * .075), 1.4 + toss() * .5, i / 14 - .8); for (let i = 0; i < NAME.length; i++) clack(on(LOGO + i * .07), 1.4 + toss() * .5, i / 6 - .8); thud(on(LOGO + .85), 1.2); pop(on(LOGO + .85), 620);
});
