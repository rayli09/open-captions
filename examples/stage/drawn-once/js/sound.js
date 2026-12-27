// ---------------------------------------------------------------- the sound

// The drums are a real record, "Electronic G Percussive Party" by Frank Nora, who gave it to everybody (public domain), brought to 120 beats
// a minute and cut to the film: a bare drum while the button is only lines, everything from the first click on, a break while the second
// wish is typed, and the record's own last bars under the last words. On top of it, every step of the work makes the noise of its tool.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, sum = audio.createGain(), glue = audio.createDynamicsCompressor(), full = audio.createGain(), top = audio.createDynamicsCompressor(), OUT = 1.42;
  sum.gain.value = .36; glue.threshold.value = -15; glue.ratio.value = 2.5; glue.attack.value = .008; glue.release.value = .12; full.gain.value = OUT; top.threshold.value = -7; top.knee.value = 2; top.ratio.value = 20; top.attack.value = .001; top.release.value = .06; sum.connect(glue).connect(full).connect(top).connect(audio.destination);
  let seed = 41; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grain = audio.createBuffer(1, RATE * 2, RATE); { const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = chance() * 2 - 1; }
  const hall = audio.createConvolver(); { const b = audio.createBuffer(2, RATE * .9, RATE); for (const c of [0, 1]) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (chance() * 2 - 1 - v) * .6; d[i] = v * Math.exp(-i / RATE / .16) * .11; } } hall.buffer = b; hall.connect(sum); }
  const pass = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  // one short noise: a source, how long, how loud, and where
  function hit(source, t, long, loud, { by, pan = 0, wet = .15, rise = .002 } = {}) { const v = audio.createGain(), p = audio.createStereoPanner(), w = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + rise); v.gain.exponentialRampToValueAtTime(.0004, t + rise + long); p.pan.value = pan; w.gain.value = wet; (by ? source.connect(by) : source).connect(v).connect(p); p.connect(sum); p.connect(w).connect(hall); source.start(t); source.stop(t + rise + long + .02); }
  const tone = (type, t, a, b = a, over = .1) => { const o = audio.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + over); return o; }, rush = () => { const n = audio.createBufferSource(); n.buffer = grain; n.loop = true; return n; };
  const sweep = (t, long, loud, a, b, { peak = .6, q = .9, from = 0, to = 0 } = {}) => { const n = rush(), f = pass("bandpass", a, q), v = audio.createGain(), p = audio.createStereoPanner(); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + long); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * peak); v.gain.linearRampToValueAtTime(0, t + long); p.pan.setValueAtTime(from, t); p.pan.linearRampToValueAtTime(to, t + long); n.connect(f).connect(v).connect(p).connect(sum); n.start(t); n.stop(t + long + .02); };

  const mouse = (t, l = .8) => { l *= 1.9; for (const [d, f, a] of [[0, 3100, 1], [.075, 4300, .55]]) { hit(rush(), t + d, .016, l * a, { by: pass("bandpass", f, 1.6) }); hit(tone("sine", t + d, f / 6, f / 11, .02), t + d, .03, l * a * .4); } };
  const letter = (t, l, pan = 0) => { l *= 1.5; hit(rush(), t, .02, l, { by: pass("bandpass", 1900 + 900 * chance(), 1.1), pan }); hit(tone("sine", t, 310, 150, .03), t, .04, l * .7, { pan }); };
  const point = (t, f, l = .16, pan = 0) => { l *= 1.7; hit(tone("sine", t, f), t, .09, l, { pan, wet: .4 }); hit(tone("triangle", t, f * 2), t, .03, l * .5, { pan }); };
  const slam = (t, l = 1) => { hit(tone("sine", t, 150, 38, .13), t, .5, l); hit(rush(), t, .22, l * .55, { by: pass("lowpass", 1500), wet: .5 }); };
  const flap = (t, l = .5) => { hit(rush(), t, .07, l, { by: pass("bandpass", 900, .6), wet: .3 }); hit(tone("sine", t, 210, 90, .05), t, .1, l * .9); };
  const ping = (t, f, l = .2, long = .7, parts = [[1, 1], [2.01, .4], [3.9, .18]]) => { for (const [k, a] of parts) hit(tone("sine", t, f * k), t, long / k ** .6, l * a, { wet: .45 }); };

  // the record; under the second wish it moves behind a wall
  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), wall = pass("lowpass", 19000, .5), level = audio.createGain(); { const s = audio.createBufferSource(); s.buffer = band; s.connect(wall).connect(level).connect(sum); s.start(0); }
  level.gain.setValueAtTime(.56, 0); level.gain.setValueAtTime(.56, CLOSE - .02); level.gain.linearRampToValueAtTime(.72, CLOSE); level.gain.setValueAtTime(.72, FILL - .02); level.gain.linearRampToValueAtTime(.86, FILL); wall.frequency.setValueAtTime(19000, 0);
  wall.frequency.setValueAtTime(19000, ASK - .03); wall.frequency.exponentialRampToValueAtTime(420, ASK + .05); wall.frequency.setValueAtTime(420, 20.2); wall.frequency.exponentialRampToValueAtTime(19000, BLACK); level.gain.setValueAtTime(.86, ASK - .03); level.gain.linearRampToValueAtTime(.48, ASK + .05); level.gain.setValueAtTime(.48, 20.2); level.gain.linearRampToValueAtTime(.86, BLACK);
  // it makes room for every big hit
  for (const t of [BIG, CARDS, SIGN]) { level.gain.setValueAtTime(.86, t - .01); level.gain.linearRampToValueAtTime(.5, t + .01); level.gain.linearRampToValueAtTime(.86, t + .22); }

  // the pencil, still at it; then the picture jumps back and a line is drawn round the drawing
  for (let i = 0; i < 4; i++) sweep(.01 + i * .085, .08, .5, i % 2 ? 2600 : 3400, i % 2 ? 3600 : 2500, { q: 2.5 }); sweep(.0, .42, .34, 2600, 500, { peak: .15 }); for (let i = 0; i < 9; i++) point(.32 + i * .062, 880 * 2 ** (i / 12), .10, i / 9 - .5);
  for (let i = 0; i < 46; i++) letter(.62 + i * .0285, .26 * (1 - Math.abs(i / 23 - 1) * .5), chance() * 1.4 - .7); sweep(.6, 1.35, .26, 700, 5200, { peak: .85, from: .7, to: -.7 });
  // light, then ink, then the ruler
  hit(tone("sawtooth", LIGHT, 98, 101, .9), LIGHT, .95, .16, { by: pass("bandpass", 1500, 3), rise: .03, wet: .5 }); sweep(LIGHT, .8, .34, 1200, 7800, { peak: .2, q: 2, from: -.8, to: .8 }); ping(LIGHT, 1244, .10, .9);
  flap(THIN, .8); mouse(THIN, .5); for (let i = 0; i < 10; i++) point(THIN + .07 + i * .028, 1568, .05, i / 10 - .5); for (let i = 0; i < 8; i++) point(THIN + .30 + i * .034, 1976, .05, .5); point(THIN + .5, 1568, .2); 
  // very near: every corner gets its point, and the last one is pulled round
  sweep(CLOSE - .06, .5, .5, 500, 3600, { peak: .3 }); slam(CLOSE, .5); [0, 1, 2, 3].forEach((i) => point(CLOSE + .3 + i * .02, 988, .14, i * .3 - .4)); for (let i = 0; i < 12; i++) point(CLOSE + .42 + i * .024, 1319 + 60 * i, .09, i / 8 - .7);
  mouse(CLOSE + .9, .5); for (let i = 0; i < 21; i++) { const u = i / 20, t = CLOSE + .97 + .68 * (.5 - Math.asin(1 - 2 * u) / Math.PI * 0 + u - .5); hit(rush(), t, .012, .42, { by: pass("bandpass", 1500 + 130 * i, 3) }); point(t, 300 * 2 ** (i / 14), .08); }
  // colour goes in, and the stripes
  mouse(TAPS[0], 1); hit(tone("sine", TAPS[0], 190, 560, .16), TAPS[0], .24, .34); for (let i = 0; i < 16; i++) hit(rush(), 6.56 + i * .028, .018, .40, { by: pass("bandpass", 1700 + 170 * i, 2.5), pan: .6 - i * .075 });
  // through all the hues on a slide whistle
  mouse(HUE, .6); { const o = tone("triangle", HUE + .1, 330, 990, .72), wob = audio.createOscillator(), much = audio.createGain(); wob.frequency.value = 11; much.gain.value = 9; wob.connect(much).connect(o.frequency); wob.start(HUE); wob.stop(BIG); hit(o, HUE + .1, 1.5, .15, { rise: .05, wet: .4 }); } mouse(HUE + .86, .4);
  sweep(BIG - .32, .36, .55, 400, 6500, { peak: .92 }); slam(BIG, 1.0); ping(BIG, 523, .15, 1.1); ping(BIG, 784, .12, 1.1); sweep(BIG + .02, .7, .22, 900, 3000, { peak: .2 });
  // folded up small
  sweep(CHIP - .03, .3, .55, 4200, 420, { peak: .5 }); hit(tone("sine", CHIP + .24, 900, 260, .06), CHIP + .24, .12, .5);
  for (let i = 0; i < TYPED.length; i++) if (TYPED[i] !== " ") letter(mix(KEYS[0], KEYS[1], i / TYPED.length), .5 + .12 * chance(), i / 60 - .25); hit(tone("sine", SEND, 330, 740, .06), SEND, .14, .42); sweep(SEND + .1, .7, .15, 900, 2400);
  mouse(TAPS[1], 1); hit(tone("sine", 13.02, 420, 120, .4), 13.02, .55, .28); sweep(13.42, .36, .6, 500, 7000, { peak: .7 });
  // the cards
  slam(CARDS + .02, .8); ping(CARDS + .02, 392, .14); [[14.5, 494], [14.85, 587], [15.18, 784]].forEach(([t, f]) => { sweep(t - .2, .24, .5, 1500, 500, { peak: .7 }); flap(t, 1); ping(t, f, .15, .6); }); for (let i = 0; i < 5; i++) hit(rush(), 14.55 + i * .06, .012, .2, { by: pass("bandpass", 3200, 3) });
  mouse(PULL + .08, .8); hit(tone("sine", 15.72, 160, 480, .3), 15.72, .36, .22, { rise: .05 }); sweep(16.08, .34, .55, 2200, 260, { peak: .4 }); flap(16.42, .7); sweep(16.72, .3, .45, 500, 5500, { peak: .9 });

  // the same button in the world, and what it sounds like there
  const THERE = {
    lift: (t) => { ping(t, 1319, .30, .8); }, doorbell: (t) => { ping(t, 880, .30, .5); ping(t + .1, 698, .30, .5); }, arcade: (t) => [0, 1, 2, 3].forEach((i) => hit(tone("square", t + i * .045, 523 * 2 ** (i * 5 / 12)), t + i * .045, .05, .12)), crossing: (t) => [0, .07, .14].forEach((d) => hit(tone("square", t + d, 1050, 700, .03), t + d, .035, .17)),
    oven: (t) => hit(tone("square", t, 2050), t, .16, .10, { rise: .004 }), keyboard: (t) => { letter(t, 1.0); letter(t + .09, .7, .3); }, rocket: (t) => { hit(rush(), t, .3, 1.0, { by: pass("lowpass", 420), rise: .03 }); hit(tone("sawtooth", t, 55, 80, .2), t, .25, .25, { by: pass("lowpass", 500) }); }, roof: (t) => { hit(tone("sawtooth", t, 100), t, .55, .17, { by: pass("bandpass", 1700, 2), rise: .02 }); [0, .05, .13].forEach((d) => hit(rush(), t + d, .012, .5, { by: pass("highpass", 3500) })); },
  };
  PLACES.forEach((name, i) => { const t = SHOTS + i * LOOK; hit(rush(), t, .035, .55, { by: pass("bandpass", 2300, .7) }); hit(tone("sine", t, 170, 60, .05), t, .1, .55); THERE[name](t + .012); });

  // the second wish
  sweep(ASK - .12, .42, .5, 700, 2600, { peak: .45, from: .5 }); flap(ASK + .12, .55); hit(tone("sine", ASK + .2, 400, 760, .06), ASK + .2, .12, .3); for (let i = 0; i < ASKED.length; i++) if (ASKED[i] !== " ") letter(mix(ASKING[0], ASKING[1], i / ASKED.length), .62, .15); mouse(TAPS[2], 1.1); sweep(BLACK - .04, .4, .6, 600, 6500, { peak: .7 });
  for (let i = 0; i < 16; i++) point(BLACK + .16 + i * .036, 392 * 2 ** ([0, 2, 5, 7, 9][i % 5] / 12 + Math.floor(i / 5)) , .09, Math.sin(i)); sweep(21.55, .45, .4, 500, 7000, { peak: .95 });
  // ten languages, ten notes up
  TONGUES.forEach((_, i) => { const t = WORDS + i * .1; hit(rush(), t, .025, .6, { by: pass("bandpass", 1300 + 180 * i, .9), pan: i % 2 ? .35 : -.35 }); hit(tone("triangle", t, 294 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i] / 12)), t, .13, .34, { pan: i % 2 ? .35 : -.35 }); });
  // the name
  slam(SIGN, 1.1); for (const f of [294, 440, 740]) ping(SIGN, f, .17, 1.6); sweep(SIGN + .02, .5, .3, 3500, 800, { peak: .1 }); mouse(SHUT - .02, .8); sweep(SHUT, .2, .45, 3000, 600); flap(SHUT + .19, 1.0); sweep(SAY - .1, .45, .3, 600, 1900); 
  slam(26, .8); ping(26, 440, .2, 1.0); slam(26.5, .8); ping(26.5, 587, .2, 1.8); ping(26.5, 880, .12, 1.8); mouse(27, .35); full.gain.setValueAtTime(OUT, 28.2); full.gain.linearRampToValueAtTime(0, 28.95);
});
