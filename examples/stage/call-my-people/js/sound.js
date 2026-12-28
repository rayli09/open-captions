// The Habanera from Bizet's Carmen: a bassoon talks for one side, a muted trumpet for the other (tune/make.py wrote it out). It stops dead when
// nobody has anything left to say. Steps, pages, stamps, hands and the phone are made here, at the beats at which blender/main.py lets them happen.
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

  const tune = audio.createBufferSource(), level = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/habanera.mp3")).arrayBuffer()); level.gain.value = .86; tune.connect(level).connect(desk); tune.start(0);
  const on = (b) => b * BEAT, slide = (b, long, side) => air(on(b), 900, 2600, long * .5, .3, { soft: long * .3, q: 1.4, side }), squeak = (b, f, side) => tone(on(b), f, f * 1.35, .07, .16, { kind: "triangle", soft: .02, side });

  for (let i = 0; i < 5; i++) { clack(on(.1 + i * .31), .55, -.6 + i * .1); clack(on(.25 + i * .31), .9, .6 - i * .1); } thud(on(1.72), .7);
  for (let i = 0; i < 3; i++) squeak(1.95 + i * .55, 520 + 60 * i, i % 2 ? .2 : -.2); pop(on(4.35), 420); pop(on(4.6), 560); rush(on(5.15), .42, .7); // they meet, shake, turn
  pop(on(6.95), 620); for (let i = 0; i < 9; i++) clack(on(9.3 + i * .083), 1.9 + toss() * .4, .1); tone(on(10.3), 420, 900, .1, .3, { soft: .02 }); rush(on(11.2), .4, .7); // the phone
  thud(on(12), 1.6);
  const push = (b) => { slide(b + .5, .4, 0); thud(on(b + .28), .6, -.4); }, stamp = (b) => { thud(on(b), 1.5, .3); air(on(b), 900, 200, .09, .9, { side: .3 }); clack(on(b) + .01, .5, .3); };
  push(15); stamp(17.02); slide(18.1, .5, .1); slide(18.35, .4, -.2); stamp(20.02); push(20.75); stamp(22.52);
  for (let i = 0; i < 13; i++) { const b = 23 + i * .25, side = i % 2 ? .4 : -.4; if (b < 27) { air(on(b), 700, 2200, .06, .24, { side, soft: .03 }); clack(on(Math.min(26.98, b + .7)), .6 + toss() * .4, side * .4); } }
  for (const b of [26.5]) for (const s of [-.5, .5]) thud(on(b + .5) - .01, 1.1, s); thud(on(27), 1.5);
  clack(on(27.35), .5, .1); clack(on(28.0), .8, -.1); clack(on(28.05), 1.2, 0); slide(28.1, .22, 0); clack(on(28.55), .55, 0); thud(on(28.56), .5); // one more page falls out
  squeak(30.15, 700, -.5); squeak(30.62, 900, .5); rush(on(30.8), .2, .5); thud(on(31.12), 1.7); for (let i = 0; i < 4; i++) clack(on(31.13 + i * .5), 1.1, i % 2 ? .2 : -.2);
  rush(on(33.85), .3, .5); pop(on(34.6), 520); [784, 1047].forEach((f, i) => tone(on(35.2) + i * .09, f, f, .3, .22)); pop(on(35.8), 620); pop(on(37), 760); rush(on(38), .3, .5);
  thud(on(38.5), 1.3); thud(on(39.5), 1.5); for (const b of [41.5, 42.5, 43.4]) for (const d of [0, .12, .24]) air(on(b + d), 2600, 1200, .035, .3, { side: b % 1 ? .3 : .5 }); // crunch
  pop(on(44.3), 480); thud(on(46), .9, .5);
});
