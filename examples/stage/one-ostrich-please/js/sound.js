// ---------------------------------------------------------------- the sound

// The gallop from William Tell, handed from system to system (tune/make.py writes it out). Keys, the box and the duck are made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, main = audio.createDynamicsCompressor(); main.threshold.value = -7; main.knee.value = 4; main.ratio.value = 14; main.attack.value = .002; main.release.value = .1; const last = audio.createGain(); last.gain.value = .8; main.connect(last).connect(audio.destination);
  const tune = audio.createBufferSource(), loud = audio.createGain(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/gallop.mp3")).arrayBuffer()); loud.gain.value = .62; tune.connect(loud).connect(main); tune.start(0);
  let seed = 907; const toss = () => (seed = seed * 48271 % 2147483647) / 2147483647, grit = audio.createBuffer(1, RATE, RATE); grit.getChannelData(0).forEach((_, i, d) => { d[i] = toss() * 2 - 1; });
  const pan = (x) => { const p = audio.createStereoPanner(); p.pan.value = clamp((x - 960) / 1100, -.85, .85); p.connect(main); return p; };
  function rasp(t, long, f, q, vol, x = 960, to = f) { const s = audio.createBufferSource(), k = audio.createBiquadFilter(), v = audio.createGain(); s.buffer = grit; s.loop = true; k.type = "bandpass"; k.Q.value = q; k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + long); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0004, t + long); s.connect(k).connect(v).connect(pan(x)); s.start(t, toss() * .8); s.stop(t + long + .02); }
  function tone(t, f, to, long, vol, x = 960, kind = "sine") { const o = audio.createOscillator(), v = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + long * .7); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(vol, t + .004); v.gain.exponentialRampToValueAtTime(.0004, t + long); o.connect(v).connect(pan(x)); o.start(t); o.stop(t + long + .02); }
  const key = (t, x, vol = .3) => { rasp(t, .03, 1900 + toss() * 1500, 1.4, vol, x); tone(t, 210 + toss() * 60, 130, .04, vol * .6, x); };
  const pop = (t, x, f = 520, vol = .3) => { tone(t, f * .55, f, .1, vol, x); rasp(t, .05, 1400, .8, vol * .5, x); };
  // typing the order, and Enter
  const n = "1 ostrich, please.".length; for (let i = 0; i < n; i++) key(b(1.4) + (b(6) - b(1.4)) * (i + .5) / n, 600 + i * 24); key(ENTER, 700, .7); tone(ENTER, 160, 50, .16, .7, 700); rasp(ENTER + .1, .32, 300, .8, .4, 960, 3600);
  // each system takes the order over
  for (const [k, , look] of RUN) { const t = b(k); rasp(t - .05, .09, 2600, 1, .2, 960, 700); if (look === "gary") for (let i = 0; i < 5; i++) rasp(t + i * .07, .05, 900 + i * 160, 1.2, .3, 700 + i * 160); if (look === "fax") rasp(t, .7, 1900, 5, .1, 1100, 2300); if (look === "scan") tone(t, 2300, 2300, .09, .22); if (look === "label") for (let i = 0; i < 26; i++) rasp(t + i * .029, .016, 3000, 3, .14, 700 + i * 20); }
  // the box: it falls in, lands, opens; then a duck, or an ostrich
  for (const [drop, open, big] of [[DROP1, OPEN1, 0], [DROP2, OPEN2, 1]]) { rasp(drop - .2, .2, 300, .7, .3, 1410, 900); tone(drop, 95, 30, .55, 1.1, 1410); rasp(drop, .22, 420, .6, 1, 1410, 120); rasp(drop + .02, .5, 1500, .6, .16, 1410, 400); rasp(open, .4, 240, 1, .3, 1410, 700); tone(open + .32, 120, 42, .3, .9, 1410); rasp(open + .32, .14, 700, .6, .8, 1410, 200); }
  const squeak = (t, x, vol) => { tone(t, 900, 1500, .09, vol, x, "triangle"); tone(t + .1, 1400, 760, .16, vol, x, "triangle"); rasp(t, .2, 2600, 4, vol * .3, x); };
  squeak(b(35.6), 1400, .5);
  for (let i = 0; i < 10; i++) pop(b(38.2) + i * .1, 300 + i * 140, 380 + i * 30, .14); rasp(SIDE, .8, 500, .8, .26, 300, 1900);
  for (let i = 0; i < 10; i++) { const t = SIDE + b(1.2) + b(5.4) * (i + .6) / 10.7; tone(t, 660 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i] / 12), 660 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][i] / 12), .3, .2, 120 + i * 185, "triangle"); }
  for (const i of [0, 2, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15]) rasp(BACK + b(.5) * i, .05, 1500 + toss() * 1500, 1.4, .16, 700 + toss() * 500);
  tone(TURN, 300, 520, .12, .2, 1500); tone(TURN + .16, 420, 300, .1, .16, 1500);
  // the ostrich crosses, the duck comes after it
  for (let i = 0; i < 9; i++) rasp(CARD + i * .267, .06, 260, 1, .5, -200 + i * 290); for (let i = 3; i < 8; i++) tone(CARD + i * BEAT, 900, 1250, .06, .16, -1130 + i * BEAT * 1250, "triangle"); squeak(b(75), 1500, .3);
});
