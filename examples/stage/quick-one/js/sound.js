// ---------------------------------------------------------------- the sound

// Two rooms. Before the message everything rings over a hard, fast band; then nothing but keys; then the sea.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, out = audio.createGain(), lid = audio.createDynamicsCompressor(); out.gain.value = 1.15;
  lid.threshold.value = -7; lid.knee.value = 4; lid.ratio.value = 14; lid.attack.value = .002; lid.release.value = .12; out.connect(lid).connect(audio.destination);
  let last = 11; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += ((random() * 2 - 1) - v) * .4; d[i] = v * Math.exp(-i / RATE / .22) * .09; } }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(out);
  const filter = (kind, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; return b; };
  function voice(source, t, long, loud, { send = .2, pan = 0, attack = .002, through } = {}) {
    const v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + attack); v.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send;
    (through ? source.connect(through) : source).connect(v).connect(side); side.connect(out); side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1);
  }
  const wave = (kind, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; };
  const air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };

  const sounds = {}; await Promise.all(["phone", "printer", "enter", "keys", "room", "door", "beach", "dog", "wall"].map(async (n) => { sounds[n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${n}.mp3`)).arrayBuffer()); }));
  function play(name, t, loud = 1, { from = 0, long = 99, rise = .01, fall = .05, pan = 0 } = {}) { const s = audio.createBufferSource(), v = audio.createGain(), p = audio.createStereoPanner(); s.buffer = sounds[name]; long = Math.min(long, s.buffer.duration - from); p.pan.value = pan;
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + rise); v.gain.setValueAtTime(loud, t + long - fall); v.gain.linearRampToValueAtTime(0, t + long); s.connect(v).connect(p).connect(out); s.start(t, from, long); }

  // What an office sounds like at ten to five.
  const glassy = (t, f, long, loud, pan = 0) => { for (const [k, a, l] of [[1, 1, 1], [2.76, .28, .4], [5.4, .10, .2]]) voice(wave("sine", t, f * k), t, long * l, loud * a, { pan, send: .35, attack: .001 }); };
  const ping = (t, loud = .3) => { glassy(t, 988, .22, loud, .2); glassy(t + .075, 1319, .4, loud, .2); voice(air(), t, .01, loud * .5, { through: filter("bandpass", 3400, 1.5) }); };
  // Real keys, cut from the filmed pair of hands: where each stroke starts in that recording.
  const STROKES = [.335, .645, .97, 1.565, 1.795, 1.92, 2.095, 3.025, 3.395, 3.8, 4.015]; let hand = 0;
  const key = (t, loud = .5, low = 0) => play("keys", t, loud * (.75 + random() * .4), { from: (low ? 4.235 : STROKES[hand = (hand + 1 + Math.floor(random() * 9)) % STROKES.length]) - .006, long: low ? .14 : .10, rise: .002, fall: .03, pan: random() * .3 - .15 });
  const wrong = (t) => { for (const f of [196, 208]) voice(wave("square", t, f), t, .22, .10, { through: filter("lowpass", 1300) }); };
  const cut = (t, loud) => voice(air(), t - .03, .07, loud, { attack: .03, send: .1, through: filter("bandpass", 900, .6) });
  const swell = (t, long, loud) => { const n = air(), f = filter("bandpass", 300, .9), v = audio.createGain(); f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(5200, t + long); v.gain.setValueAtTime(0, t); v.gain.exponentialRampToValueAtTime(loud, t + long - .005); v.gain.setValueAtTime(0, t + long); v.gain.value = 0; n.connect(f).connect(v).connect(out); n.start(t); n.stop(t + long); };

  // The band. A drum kit and two nervous strings, which stop dead with the last beat of the day.
  const hz = (n) => 440 * 2 ** ((n - 69) / 12), b = (n) => n * BEAT;
  const kick = (t, l = .5) => { voice(wave("sine", t, 150, 46, .08), t, .22, l, { send: .05 }); voice(air(), t, .01, l * .3, { through: filter("lowpass", 1600) }); };
  const snare = (t, l = .3) => { voice(air(), t, .12, l, { send: .25, through: filter("bandpass", 2000, .5) }); voice(wave("triangle", t, 235, 165, .05), t, .09, l * .7); };
  const hat = (t, l = .05) => voice(air(), t, .035, l, { pan: .3, send: .05, through: filter("highpass", 7200) });
  const bow = (t, n, long, l) => { for (const d of [-.06, .05]) voice(wave("sawtooth", t, hz(n + d)), t, long, l, { attack: .012, pan: d * 5, send: .35, through: filter("lowpass", 900 + l * 14000, 1.2) }); };
  const pluck = (t, n, l, pan = 0) => { const f = hz(n); voice(wave("triangle", t, f * 1.008, f, .02), t, .42, l, { pan, send: .4 }); voice(wave("sine", t, f * 2), t, .16, l * .35, { pan, send: .3 }); voice(air(), t, .01, l * .3, { pan, through: filter("bandpass", 1300, 1.5) }); };
  const RUN = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 13, 0, 12, 10], ROOT = [38, 38, 34, 33, 38, 38, 41, 45];
  for (let i = 0; i < 128; i++) { const t = i * BEAT / 4, bar = Math.floor(i / 16), k = i % 16, up = i / 128, r = ROOT[bar]; bow(t, r + 12 + RUN[k], .10, .030 + up * .035); if (k % 4 === 0) bow(t, r, .3, .05 + up * .03); if (i % 2 === 0 || i > 96) hat(t, .03 + up * .04 + (k % 4 === 2 ? .03 : 0));
    if ([0, 6, 10].includes(k) || i > 112 && k % 4 === 0) kick(t); if (k === 4 || k === 12) snare(t); else if ([7, 9, 15].includes(k)) snare(t, .08); if (i > 118) snare(t, .05 + (i - 118) * .025); }
  // The evening: a plucked walk under one long line.
  const SLOW = 60 / 76, CHORDS = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 62], [45, 52, 57, 61]], LINE = [[0, 78, 3], [3, 76, 1], [4, 74, 3], [7, 71, 1], [8, 74, 2], [10, 79, 2], [12, 78, 1.5], [13.5, 76, 2.5], [16, 81, 3], [19, 78, 1], [20, 79, 2], [22, 74, 2], [24, 74, 4]];
  for (let i = 0; i < 26; i++) { const c = CHORDS[Math.floor(i / 4) % 4], t = OUT + i * SLOW; if (t > 40) break; pluck(t, c[0], .17, -.2); pluck(t + SLOW / 2, c[1 + i % 3], .10, .25); if (i % 2) pluck(t, c[2] + 12, .06, .1); }
  for (const [at, n, long] of LINE) { const t = OUT + at * SLOW, d = long * SLOW; for (const x of [-.05, .05]) { const o = wave("sawtooth", t, hz(n + x)), v = audio.createGain(), w = audio.createOscillator(), a = audio.createGain(), l = filter("lowpass", 1900, .6); w.frequency.value = 5.2; a.gain.value = hz(n) * .006; w.connect(a).connect(o.frequency); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.030, t + .18); v.gain.setValueAtTime(.030, t + d * .8); v.gain.linearRampToValueAtTime(0, t + d + .12); o.connect(l).connect(v); v.connect(out); v.connect(room); for (const s of [o, w]) { s.start(t); s.stop(t + d + .2); } } }
  DAY.forEach((s, i) => { if (i) cut(s.at, .07); });
  for (const n of [2, 5, 23, 27]) ping(b(n) + .02); glassy(b(15) + .02, 740, .3, .2, -.3);
  play("phone", b(4) - .02, .28, { from: .4, long: .5 });
  play("printer", b(25), .5, { long: .22 }); play("printer", b(16), .16, { long: 1.2, rise: .3, fall: .4 });
  for (const [at, long, rate] of [[8.8, 1, 12], [17.2, 1.2, 26], [19, 1, 15], [28, .5, 19]]) for (let t = 0; t < b(long); t += 1 / Math.min(rate, 15)) key(b(at) + t + random() * .02, .5);
  for (let i = 0; i < 2; i++) voice(air(), b(14) + .05 + i * .18, .012, .3, { through: filter("bandpass", 2400 + i * 900, 3) }); // the pen
  voice(wave("triangle", b(12) + .1, 620, 150, .5), b(12) + .1, .5, .12, { send: .4 }); wrong(b(20) + .3); wrong(b(30.5));
  voice(wave("sine", b(0), 1500), b(0) + .42, .02, .1); for (const n of [0, 22, 31.5]) voice(air(), b(n) + (n ? 0 : .42), .02, .28, { through: filter("bandpass", 1900, 5) });
  for (let i = 0; i < 6; i++) ping(b(29) + i * .125 + i * i * .004, .07 + i * .014); // they pile up, and stop
  swell(b(28), HUSH - b(28), .16);

  // Nothing but her, and the air of the room.
  for (let at = HUSH + .02, i = 0; at < OUT - .2; at += 1.1, i++) play("room", at, 1.6, { long: Math.min(1.35, OUT + .1 - at), rise: i ? .25 : .02, fall: .25 });
  for (const k of STRUCK) key(TYPE + k.at, .42, k.letter === " " ? 1 : 0);
  play("enter", PRESS - .06, .95, { from: 1.45, long: .5, fall: .3 }); voice(wave("sine", PRESS, 120, 48, .08), PRESS, .22, .4, { send: .3 });

  // Out.
  play("door", OUT - .15, .34, { long: 3.2, rise: .3, fall: .9 });
  DONE.forEach((_, i) => { const at = OUT + 2.5 + .2 + i * .42; glassy(at, [587, 740, 880, 1175][i], .5, .10, -.15); });
  // One sea under the whole evening: far away while the list is ticked off, near on the sand.
  const sea = (t, long, loud, rise, fall) => play("beach", t, loud, { from: .1, long, rise, fall });
  sea(OUT + 2.0, 3.6, .08, 1.2, 1.0); sea(OUT + 4.6, 5.6, .20, .7, 1.0); sea(OUT + 9.2, 5.6, .15, 1.0, 1.0); sea(OUT + 13.8, 5.7, .14, 1.0, 1); sea(NAMED + 3.3, 2.25, .13, 1.0, 1.2);
  play("dog", OUT + 9.75, .24, { long: 2.0, rise: .15, fall: .4 }); play("wall", OUT + 11.6, .30, { long: 3.8, rise: .3, fall: .8 });
  ping(OUT + 7.92, .10); glassy(OUT + 8.65, 1175, .5, .12); glassy(OUT + 12.4, 1175, .6, .10);
  ping(NAMED + 3.02, .14); glassy(NAMED + 3.77, 1175, .7, .14);
});
