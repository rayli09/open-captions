// ---------------------------------------------------------------- the sound

// The band is a real record, "Horns" by Kevin MacLeod, who gave it to everybody (FreePD, public domain), brought from 95 to 120 beats a minute.
// It starts with the name. In the white kitchen it plays behind a wall, and every thing that gets its colour lets a little more of it
// through; with the whole room in colour it is all there. On top: every box is plucked, every picture is a shutter, and the goose has a say.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, S = 1 / 6, sum = audio.createGain(), glue = audio.createDynamicsCompressor(), full = audio.createGain(), top = audio.createDynamicsCompressor(), OUT = 1.42;
  sum.gain.value = .40; glue.threshold.value = -15; glue.ratio.value = 2.5; glue.attack.value = .008; glue.release.value = .12; full.gain.value = OUT; top.threshold.value = -7; top.knee.value = 2; top.ratio.value = 20; top.attack.value = .001; top.release.value = .06; sum.connect(glue).connect(full).connect(top).connect(audio.destination);
  let seed = 23; const chance = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const grain = audio.createBuffer(1, RATE * 2, RATE); { const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = chance() * 2 - 1; }
  const room = audio.createConvolver(); { const b = audio.createBuffer(2, RATE * .7, RATE); for (const c of [0, 1]) { const d = b.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (chance() * 2 - 1 - v) * .5; d[i] = v * Math.exp(-i / RATE / .13) * .12; } } room.buffer = b; room.connect(sum); }
  const pass = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  // one noise: a source, when, how long, how loud
  function noise(source, t, long, loud, { by, pan = 0, wet = .15, rise = .002 } = {}) { const v = audio.createGain(), p = audio.createStereoPanner(), w = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + rise); v.gain.exponentialRampToValueAtTime(.0004, t + rise + long); p.pan.value = pan; w.gain.value = wet; (by ? source.connect(by) : source).connect(v).connect(p); p.connect(sum); p.connect(w).connect(room); source.start(t); source.stop(t + rise + long + .02); }
  const wave = (type, t, a, b = a, over = .1) => { const o = audio.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + over); return o; }, air = () => { const n = audio.createBufferSource(); n.buffer = grain; n.loop = true; n.loopStart = chance(); return n; };
  const swish = (t, long, loud, a, b) => { const f = pass("bandpass", a, .9); f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + long); noise(air(), t, long, loud, { by: f, rise: long * .5 }); };
  // a box: a short string, on the notes of the band's chord
  const NOTES = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319]; const string = (t, n, l = .3, pan = 0) => { const f = NOTES[n % 10]; noise(wave("triangle", t, f * 1.02, f, .02), t, .16, l, { pan, wet: .4 }); noise(wave("square", t, f * 2), t, .02, l * .25, { pan, by: pass("lowpass", 4200) }); };
  // a picture: a shutter
  const shutter = (t, l = .5) => { for (const [d, f, a] of [[0, 2600, 1], [.034, 1700, .7]]) noise(air(), t + d, .02, l * a, { by: pass("bandpass", f, 1.2) }); noise(wave("sine", t, 150, 60, .04), t, .07, l * .8); };
  const stamp = (t, l = 1) => { noise(wave("sine", t, 140, 42, .12), t, .34, l); noise(air(), t, .1, l * .5, { by: pass("lowpass", 1900), wet: .4 }); };
  const touch = (t) => { noise(air(), t, .014, .5, { by: pass("bandpass", 3400, 1.6) }); noise(air(), t + .07, .014, .3, { by: pass("bandpass", 4600, 1.6) }); };
  // the goose: a reed that breaks upwards, through a long neck
  const honk = (t, f = 300, l = .5, long = .2) => { const mouth = pass("bandpass", 1150, 1.6); mouth.frequency.setValueAtTime(820, t); mouth.frequency.linearRampToValueAtTime(1500, t + long * .35); mouth.frequency.linearRampToValueAtTime(760, t + long); for (const [k, a] of [[1, 1], [1.007, .7], [.5, .5]]) { const o = wave("sawtooth", t, f * .78 * k, f * k, .035); o.frequency.exponentialRampToValueAtTime(f * .72 * k, t + long + .05); noise(o, t, long, l * a, { by: k === 1 ? mouth : pass("bandpass", 1000, 1.2), rise: .014, wet: .35 }); } noise(air(), t, long * .5, l * .3, { by: pass("bandpass", 1900, 1.4), rise: .01 }); };

  const band = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), wall = pass("lowpass", 19000, .5), level = audio.createGain(); { const s = audio.createBufferSource(); s.buffer = band; s.connect(wall).connect(level).connect(sum); s.start(0); }
  const loud = (t, v, over = .02) => { level.gain.setValueAtTime(level.last ?? 1, Math.max(0, t - over)); level.gain.linearRampToValueAtTime(v, t); level.last = v; }, open = (t, f, over = .03) => { wall.frequency.setValueAtTime(wall.last ?? 19000, Math.max(0, t - over)); wall.frequency.exponentialRampToValueAtTime(f, t); wall.last = f; };
  level.gain.setValueAtTime(1, 0); wall.frequency.setValueAtTime(19000, 0);
  // it holds its breath while there are only boxes on the black
  loud(51 * S, .10); loud(58 * S, 1); loud(72 * S, .10); loud(75 * S, 1); loud(80 * S, .10, .3); loud(86 * S, 1); open(90 * S, 260); for (let i = 0; i < 15; i++) open((96 + i) * S, 300 * 1.17 ** (i + 1)); open(111 * S, 19000); loud(164 * S, .08); loud(167 * S, 1);

  // pieces, one string each, and the row they leave behind
  [1.4, 3.2, 4, 4.8, 5.2, 6.2, 7.2, 8.0, 8.6].forEach((k, i) => { string(k * S, i, .5, [-.4, -.1, .1, .4, -.6, -.3, 0, .3, .5][i]); shutter(k * S, .28); }); for (let i = 0; i < 6; i++) string((10.2 + i * .36) * S, i + 4, .4, i / 4 - .6);
  stamp(13 * S, 1.1); [20, 20.9, 21.5, 22, 23].forEach((k) => noise(air(), k * S, .03, .4, { by: pass("bandpass", 1500, .9) })); for (const [k, n] of [[29, 2], [31, 5], [55, 1], [56, 3], [57, 6], [72, 2], [72.7, 4], [73.4, 6], [82.6, 1], [83.2, 3], [83.8, 5], [84.6, 7]]) string(k * S, n, .46);
  // pictures
  for (const k of [33, 39, 40, 41, 42, 58, 62, 63, 64, 65, 66, 113, 114, 115, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 133, 134, 135, 136, 148, 151, 154, 155, 156, 158, 160, 161, 162]) shutter(k * S, .42);
  // what the finger touches: jelly, a cactus, a piano, a drum, paint, dough
  noise(wave("sine", 44 * S, 240, 520, .1), 44 * S, .16, .5); noise(wave("sine", 44.4 * S, 520, 230, .08), 44.4 * S, .1, .3); noise(air(), 45 * S, .02, .8, { by: pass("highpass", 4200) }); noise(wave("triangle", 45 * S, 1900, 1200, .04), 45 * S, .06, .3); for (const [k, a] of [[1, .5], [2, .22], [3, .12], [4.02, .06]]) noise(wave("sine", 46 * S, 523 * k), 46 * S, .5 / k, a); noise(wave("sine", 47 * S, 210, 92, .1), 47 * S, .22, .9); noise(air(), 47 * S, .09, .6, { by: pass("bandpass", 1600, .7) }); swish(48 * S, .16, .7, 700, 2100); noise(wave("sine", 49 * S, 130, 70, .1), 49 * S, .2, .8); swish(49 * S, .14, .4, 900, 380);
  stamp(43 * S, .4); stamp(51 * S, .7);
  honk(59 * S, 290, .42, .16); stamp(67 * S, 1); honk(67.6 * S, 262, .7, .24); honk(69.4 * S, 330, .55, .34);
  [75, 76, 77].forEach((k) => stamp(k * S, .55)); swish(80 * S, .36, .7, 400, 3800); stamp(86 * S, 1.1);
  // the white room: each colour is a drop, one note higher
  shutter(90 * S, .4); [92, 93, 94, 95].forEach((k, i) => { shutter(k * S, .5); string(k * S, i, .3); }); for (let i = 0; i < 15; i++) { const f = 262 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + Math.floor(i / 5)); noise(wave("sine", (96 + i) * S, f * .8, f, .04), (96 + i) * S, .15, .38, { pan: i % 2 ? .3 : -.3, wet: .5 }); touch((96 + i) * S); }
  swish(109.6 * S, .24, .7, 600, 7000); stamp(111 * S, 1.2);
  // the engine, one breath a place
  for (let i = 0; i < 9; i++) { const t = (138 + i) * S, f = 62 + i * 7; noise(wave("sawtooth", t, f, f * 1.5, .15), t, i === 8 ? .36 : .17, .5, { by: pass("lowpass", 760), rise: .01 }); shutter(t, .42); } honk(140 * S, 392, .4, .1); honk(140.8 * S, 392, .4, .12); noise(air(), 143 * S, .5, .8, { by: pass("lowpass", 520), rise: .005, wet: .6 }); swish(145 * S, .2, .5, 2400, 900);
  stamp(158 * S, .9); honk(162 * S, 350, .5, .22); stamp(164 * S, .8); [164.6, 165.1, 165.6, 166.1].forEach((k, i) => string(k * S, 7 - i * 2, .36));
  // seven penguins, seven notes; then the scarf goes along the same row
  const ROW = [523, 587, 659, 784, 880, 1047, 1175]; [167, 168, 169, 170, 171, 172, 174].forEach((k, i) => { noise(wave("triangle", k * S, ROW[i]), k * S, .2, .42, { pan: i / 4 - .75, wet: .4 }); stamp(k * S, .4); }); [176, 178, 179, 180, 182, 183, 184].forEach((k, i) => { noise(wave("sine", k * S, ROW[i] * 1.9, ROW[i] * 2, .03), k * S, .2, .42, { pan: i / 4 - .75, wet: .5 }); touch(k * S); });
  stamp(186 * S, .6); honk(186.3 * S, 370, .34, .12); shutter(188 * S, .4); honk(188.3 * S, 247, .36, .14); shutter(189 * S, .4); stamp(191 * S, .7); honk(191.5 * S, 392, .36, .10); honk(192.3 * S, 392, .36, .10); honk(193.1 * S, 494, .36, .2);
  // the last words
  [195, 196, 197].forEach((k) => stamp(k * S, .8)); [201, 201.75, 202.5].forEach((k) => stamp(k * S, .5)); string(202.2 * S, 5, .5); for (let i = 0; i < 4; i++) touch((203 + i) * S);
  stamp(207 * S, 1.3); string(207 * S, 7, .5); touch(207 * S + .3); honk(210.5 * S, 300, .5, .3); full.gain.setValueAtTime(OUT, 35.95); full.gain.linearRampToValueAtTime(0, 36.45);
});
