// ---------------------------------------------------------------- the sound

// The band is a real record, "Rap Bad Brass Groove" by Frank Nora, who gave it to everybody (FreePD, public domain), at its own 176 beats a
// minute. It stops when Dave meets the torch, and comes back when the torch goes on. Every picture is a shutter, Dave has six feet and a
// small voice.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, U = 60 / 176 / 2, sum = audio.createGain(), glue = audio.createDynamicsCompressor(), full = audio.createGain(), top = audio.createDynamicsCompressor(), OUT = 1.42;
  sum.gain.value = .40; glue.threshold.value = -15; glue.ratio.value = 2.5; glue.attack.value = .008; glue.release.value = .12; full.gain.value = OUT; top.threshold.value = -7; top.knee.value = 2; top.ratio.value = 20; top.attack.value = .001; top.release.value = .06; sum.connect(glue).connect(full).connect(top).connect(audio.destination);
  let seed = 41; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grain = audio.createBuffer(1, RATE * 2, RATE); { const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = chance() * 2 - 1; }
  const room = audio.createConvolver(); { const b = audio.createBuffer(2, RATE * .7, RATE); for (const c of [0, 1]) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (chance() * 2 - 1 - v) * .5; d[i] = v * Math.exp(-i / RATE / .13) * .12; } } room.buffer = b; room.connect(sum); }
  const pass = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  // one noise: a source, when, how long, how loud
  function noise(source, t, long, loud, { by, pan = 0, wet = .15, rise = .002 } = {}) { const v = audio.createGain(), p = audio.createStereoPanner(), w = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + rise); v.gain.exponentialRampToValueAtTime(.0004, t + rise + long); p.pan.value = pan; w.gain.value = wet; (by ? source.connect(by) : source).connect(v).connect(p); p.connect(sum); p.connect(w).connect(room); source.start(t); source.stop(t + rise + long + .02); }
  const wave = (type, t, a, b = a, over = .1) => { const o = audio.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + over); return o; }, air = () => { const n = audio.createBufferSource(); n.buffer = grain; n.loop = true; n.loopStart = chance(); return n; };
  const swish = (t, long, loud, a, b) => { const f = pass("bandpass", a, .9); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + long); noise(air(), t, long, loud, { by: f, rise: long * .5 }); };
  // a find: a short string
  const NOTES = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319]; const string = (t, n, l = .3, pan = 0) => { const f = NOTES[n % 10]; noise(wave("triangle", t, f * 1.02, f, .02), t, .16, l, { pan, wet: .4 }); noise(wave("square", t, f * 2), t, .02, l * .25, { pan, by: pass("lowpass", 4200) }); };
  // a picture: a shutter
  const shutter = (t, l = .5) => { for (const [d, f, a] of [[0, 2600, 1], [.034, 1700, .7]]) noise(air(), t + d, .02, l * a, { by: pass("bandpass", f, 1.2) }); noise(wave("sine", t, 150, 60, .04), t, .07, l * .8); };
  const stamp = (t, l = 1) => { noise(wave("sine", t, 140, 42, .12), t, .34, l); noise(air(), t, .1, l * .5, { by: pass("lowpass", 1900), wet: .4 }); };
  const touch = (t) => { noise(air(), t, .014, .5, { by: pass("bandpass", 3400, 1.6) }); noise(air(), t + .07, .014, .3, { by: pass("bandpass", 4600, 1.6) }); };
  // Dave: a squeak, up when he is pleased, down when he is not; and his feet
  const squeak = (t, f = 900, to = 1500, l = .3, long = .09) => { for (const [k, a] of [[1, 1], [2.02, .3]]) noise(wave("triangle", t, f * k, to * k, long * .7), t, long, l * a, { by: pass("bandpass", 1700, .8), rise: .008, wet: .3 }); };
  const feet = (t, n = 3, l = .3) => { for (let i = 0; i < n; i++) noise(air(), t + i * U / n, .012, l * (i % 2 ? .7 : 1), { by: pass("bandpass", 2100 + 500 * (i % 3), 3), pan: i % 2 ? .15 : -.15 }); };
  const click = (t, l = .8) => { noise(air(), t, .012, l, { by: pass("bandpass", 1900, 2) }); noise(wave("square", t, 420, 160, .02), t, .03, l * .5, { by: pass("lowpass", 2600) }); noise(air(), t + .05, .01, l * .6, { by: pass("bandpass", 3300, 2) }); };
  const typing = (t) => noise(air(), t, .014, .42, { by: pass("bandpass", 2500 + 900 * chance(), 1.5) });

  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), wall = pass("lowpass", 19000, .5), level = audio.createGain(); { const s = audio.createBufferSource(); s.buffer = band; s.connect(wall).connect(level).connect(sum); s.start(0); }
  const loud = (t, v, over = .02) => { level.gain.setValueAtTime(level.last ?? 1, Math.max(0, t - over)); level.gain.linearRampToValueAtTime(v, t); level.last = v; }, open = (t, f, over = .03) => { wall.frequency.setValueAtTime(wall.last ?? 19000, Math.max(0, t - over)); wall.frequency.exponentialRampToValueAtTime(f, t); wall.last = f; };
  level.gain.setValueAtTime(1, 0); wall.frequency.setValueAtTime(19000, 0);
  open(156 * U, 1500, .05); open(161 * U, 1500); open(167.4 * U, 19000, .5); open(172 * U, 19000);   // over the code the band plays next door

  // the name, the house, in through the door
  [0, 1.6].forEach((k) => touch(k * U + .01)); squeak(2.2 * U, 800, 1400, .22); swish(4 * U, .3, .5, 500, 2600); swish(8.6 * U, .42, .6, 700, 5200);
  // each word is put down; the button is pressed in three
  for (const k of [12, 15, 22, 25, 28, 32, 35, 90, 93, 96, 99, 188, 191, 194, 197, 200, 204]) { stamp(k * U, .62); shutter(k * U, .3); } [18, 19, 20].forEach((k) => click(k * U, .7)); noise(wave("sine", 20 * U, 660, 990, .06), 20 * U, .22, .4, { wet: .5 });
  noise(wave("square", 32.4 * U, 1250), 32.4 * U, .10, .16, { by: pass("bandpass", 1900, 2), wet: .5 }); noise(wave("square", 33.4 * U, 1050), 33.4 * U, .10, .16, { by: pass("bandpass", 1900, 2), wet: .5 }); squeak(29 * U, 900, 1500, .26); squeak(36.5 * U, 800, 1700, .36, .14);
  // he goes for a walk
  for (const k of [41, 42, 43, 44, 46, 48, 50, 58, 61, 64]) { feet(k * U, 4, .55); shutter(k * U, .34); } [52, 54, 55, 56].forEach((k, i) => { shutter(k * U, .4); string(k * U, i * 2, .3); }); squeak(56.6 * U, 1000, 1600, .3); swish(65 * U, .16, .5, 1200, 5200);
  // fourteen places, a scale, and a box of cereal in five languages
  for (let i = 0; i < 14; i++) { const f = 349 * 2 ** ([0, 3, 5, 7, 10][i % 5] / 12 + Math.floor(i / 5)); shutter((66 + i) * U, .42); noise(wave("triangle", (66 + i) * U, f), (66 + i) * U, .12, .26, { pan: .6 - i * .09, wet: .4 }); }
  for (let i = 0; i < 5; i++) { shutter((80 + i * 2) * U, .5); for (let j = 0; j < 5; j++) noise(air(), (80 + i * 2 + j * .22) * U, .016, .34 * (1 - j * .15), { by: pass("bandpass", 3000 + 700 * chance(), 2), pan: j / 5 - .4 }); }
  squeak(92 * U, 1100, 1500, .22); squeak(98 * U, 1100, 1700, .22); swish(100.6 * U, .3, .5, 500, 3000); for (let i = 0; i < 7; i++) { shutter((103 + i) * U, .3); string((103 + i) * U, i, .32, i / 5 - .6); }
  WALL.forEach((w, i) => { stamp((110 + i * .55) * U, .4); shutter((110 + i * .55) * U, .4); });
  // neon in the quiet, then the torch
  const hum = (a, b, l = .13) => noise(wave("sawtooth", a * U, 100), a * U, (b - a) * U, l, { by: pass("lowpass", 420), rise: .02 }); for (const a of [116, 130]) { [0, .5, 1, 1.4].forEach((k) => noise(air(), (a + k) * U, .02, .5, { by: pass("highpass", 3600), wet: .4 })); } hum(116, 121.6, .2); hum(130, 133); squeak(119.4 * U, 900, 1300, .24); feet(122.3 * U, 5, .3); click(123.96 * U, 1.1); stamp(124 * U, .9); squeak(125 * U, 1900, 800, .5, .2);
  // it finds him, everywhere
  for (const [a] of SEARCH) { swish(a * U, .3, .45, 700, 2600); const k = a === 135 ? 1.8 : .9; stamp((a + k) * U, .5); string((a + k) * U, 5 + (a / 2 | 0) % 5, .5); squeak((a + k + .2) * U, 1300 + 60 * (a - 135) / 2, 900, .24); }
  swish(156 * U, .5, .3, 500, 1700); swish(159 * U, .26, .4, 900, 2600); stamp(160.8 * U, .8); string(161 * U, 7, .6); string(161.5 * U, 9, .5); squeak(161 * U, 900, 1900, .5, .14); for (let i = 0; i < 6; i++) typing((165 + i * .4) * U); [[167.6, 5], [168, 7], [168.5, 9]].forEach(([k, n]) => string(k * U, n, .6)); feet(168 * U, 5, .5); feet(169 * U, 5, .4); feet(170 * U, 5, .3); squeak(168.6 * U, 1000, 1500, .3);
  // nearer, nearer; ten lives
  for (let i = 0; i < 6; i++) { shutter((172 + i) * U, .5); noise(wave("sine", (172 + i) * U, 110 * 1.2 ** i, 130 * 1.2 ** i, .1), (172 + i) * U, .14, .5); } for (let i = 0; i < 10; i++) { shutter((178 + i) * U, .45); squeak((178 + i) * U, 700 * 1.07 ** i, 1000 * 1.09 ** i, .24, .07); }
  noise(wave("sawtooth", 183 * U, 190, 230, .1), 183 * U, .15, .3, { by: pass("lowpass", 1500) }); squeak(205 * U, 900, 1900, .42, .16); [38, 127, 207, 210, 213].forEach((k) => shutter(k * U, .5)); squeak(212 * U, 1000, 1500, .3); swish(216 * U, .4, .5, 2600, 500); stamp(219.9 * U, 1.0); stamp(223.2 * U, .8); touch(223.2 * U); squeak(230.5 * U, 900, 1700, .3, .12);
  full.gain.setValueAtTime(OUT, 235 * U); full.gain.linearRampToValueAtTime(0, 236 * U);
});
