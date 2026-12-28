// ---------------------------------------------------------------- the sound

// "Busybody" by Bryan Teoh (public domain), 135 beats a minute, cut to 16 bars. Everything small is made here: chewing, wings, stamps, taps and one burp.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, out0 = audio.createDynamicsCompressor(); out0.threshold.value = -7; out0.knee.value = 4; out0.ratio.value = 18; out0.attack.value = .002; out0.release.value = .09; out0.connect(audio.destination);
  const tune = audio.createBufferSource(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/busybody.mp3")).arrayBuffer()); const loud = audio.createGain(); loud.gain.value = 1.2; tune.connect(loud).connect(out0); tune.start(0);
  let seed = 404; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp((x - 960) / 1100, -.8, .8); p.connect(out0); return p; };
  function rasp(t, long, f, q, vol, x = 960, to = f) { const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function thud(t, f, to, long, vol, x = 960, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  // a bite is a handful of tiny cracks, never twice the same
  const bite = (t, vol = 1, x = moth(t).x) => { for (let i = 0; i < 7; i++) rasp(t + i * .009 + toss() * .008, .018 + toss() * .03, 1500 + toss() * 3600, 1.1, vol * (.75 - i * .07), x); thud(t, 210, 90, .07, vol * .4, x); };
  const pop = (t, f, vol = .22, x = 960) => thud(t, f * .6, f, .09, vol, x), swish = (t, vol = .3) => rasp(t, .3, 500, .8, vol, 960, 2600), ping = (t, f, vol = .1) => { thud(t, f, f, .32, vol, 1300, "triangle"); thud(t, f * 2.01, f * 2, .18, vol * .4, 1300); };

  for (let i = 0; i < 8; i++) pop(b(i), 420 + i * 45, .2, 500);
  for (const [at, how] of SCENES.slice(1)) { if (how === "scroll") swish(b(at) - .13, .26); else for (let i = 0; i < 4; i++) bite(b(at) - .14 + i * .075, 1.1, 960); }
  for (let i = 0; i < 60; i++) { const t = b(8) + i * .03; rasp(t, .05, 3000 + toss() * 3000, 2, .05 * toss(), toss() * 1920); }
  [0, 1, 2, 3].forEach((i) => { const t = b(12 + i) + BEAT / 2; [[150, 70], [900, 500], [700, 380], [1500, 1300]][i].forEach((f, j, a) => { if (!j) thud(t, f, a[1], .16, .5, 600 + i * 260, i === 3 ? "triangle" : "sine"); }); rasp(t, .05, 1200 + i * 700, 1, .3, 600 + i * 260); });
  for (const t of [b(17), b(18), b(19)]) { thud(t, 170, 48, .2, 1); rasp(t, .06, 700, .7, .8); }
  for (let i = 1; i <= 7; i++) bite(b(20) + i * BEAT / 2, 1.15);
  for (let i = 0; i < 12; i++) bite(b(25) + i * BEAT / 2, .5, 960);
  for (let i = 31; i < 38; i++) { bite(b(i), .9); bite(b(i) + .11, .6); }
  for (let i = 0; i < 8; i++) { ping(b(39) + i * BEAT / 2, [784, 880, 988, 1175][i % 4], .085); } for (let i = 0; i < 10; i++) bite(b(39) + i * BEAT / 2.4, .5, 400);
  thud(b(44.5), 260, 90, .1, .5, 560); for (let i = 0; i < 22; i++) bite(b(44.6) + i * .058, .2 + toss() * .25); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) thud(b(44.2) + i * .19 + j * .022, 4300, 4250, .016, .03, 300);
  rasp(b(50) - .01, .03, 2400, 1.4, .5, 1455); ping(b(50) + .02, 1175, .14); ping(b(50) + .11, 1568, .14);
  for (let i = 0; i < 12; i++) bite(b(52) + (i < 6 ? i * BEAT * 1.5 / 5 : BEAT * 2 + (i - 6) * BEAT * 1.5 / 5), .85, 330 + (i < 6 ? i : 11 - i) * 252);
  for (let i = 0; i < 8; i++) pop(b(56) + i * BEAT / 4 + .05, 300 + i * 50, .2, 200 + i * 210);
  thud(LAND, 120, 34, .42, 1.1); thud(LAND, 300, 120, .12, .4); rasp(LAND, .12, 380, .6, .6); for (const t of [b(61.5), b(62)]) { thud(t, 150, 60, .14, .5); bite(t, 1.2, 1010); }
  // the burp: a low buzz whose mouth opens and closes
  { const t = 28.62, o = audio.createOscillator(), v = audio.createGain(), m = audio.createBiquadFilter(), w = audio.createOscillator(), d = audio.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(118, t); o.frequency.linearRampToValueAtTime(152, t + .07); o.frequency.exponentialRampToValueAtTime(84, t + .3); w.frequency.value = 31; d.gain.value = 26; w.connect(d).connect(o.frequency); m.type = "bandpass"; m.Q.value = 2.4; m.frequency.setValueAtTime(420, t); m.frequency.linearRampToValueAtTime(980, t + .09); m.frequency.exponentialRampToValueAtTime(380, t + .3); v.gain.setValueAtTime(.0005, t); v.gain.exponentialRampToValueAtTime(.95, t + .03); v.gain.setValueAtTime(.8, t + .18); v.gain.exponentialRampToValueAtTime(.0005, t + .34); o.connect(m).connect(v).connect(pan(1010)); for (const q of [o, w]) { q.start(t); q.stop(t + .36); } }
  pop(28.8, 700, .16, 1420);
  // wings: soft air that beats, louder when it flies fast
  { const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(), a = audio.createGain(), w = audio.createOscillator(), d = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.frequency.value = 520; k.Q.value = .8; w.frequency.value = .5 / BEAT; d.gain.value = .45; a.gain.value = .5; w.connect(d).connect(a.gain); for (let t = 0; t <= LAND; t += .05) { const m = moth(t), n = moth(t + .03); v.gain.linearRampToValueAtTime(clamp(Math.hypot(n.x - m.x, n.y - m.y) / .03 / 9000, .012, .13), t + .001); } v.gain.linearRampToValueAtTime(0, LAND + .03); s.connect(k).connect(a).connect(v).connect(out0); s.start(0); w.start(0); s.stop(LAND + .1); w.stop(LAND + .1); }
});
