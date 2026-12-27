// ---------------------------------------------------------------- the sound

// The band is a real record, "Wakka Wakka" by Bryan Teoh, who gave it to everybody (public domain). The film stands on its last seven bars, so
// the thumb lands on the record's own last chord. Until the door opens the band is only the phone buzzing on a table in the dark.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, mixd = audio.createDynamicsCompressor(), full = audio.createGain(), lid = audio.createDynamicsCompressor(), pre = audio.createGain(), OUT = 1.28;
  pre.gain.value = .34; mixd.threshold.value = -16; mixd.ratio.value = 3; mixd.attack.value = .005; mixd.release.value = .14; full.gain.value = OUT; lid.threshold.value = -7; lid.knee.value = 2; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .07; pre.connect(mixd).connect(full).connect(lid).connect(audio.destination);
  let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 1.2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += ((random() * 2 - 1) - v) * .5; d[i] = v * Math.exp(-i / RATE / .22) * Math.min(1, i / 200) * .10; } }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(pre);
  const filter = (kind, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; return b; };
  function voice(source, t, long, loud, { send = .2, pan = 0, attack = .003, through } = {}) { const v = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + attack); v.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send; (through ? source.connect(through) : source).connect(v).connect(side); side.connect(pre); side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1); }
  const wave = (kind, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; }, air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const wind = (t, long, loud, from, till, peak = .7) => { const n = air(), q = filter("bandpass", from, .8), v = audio.createGain(); q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, 0); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * peak); v.gain.linearRampToValueAtTime(0, t + long); n.connect(q).connect(v).connect(pre); n.start(t); n.stop(t + long + .05); };

  // small things
  const thud = (t, l = .62) => { voice(wave("sine", t, 140, 50, .07), t, .2, l, { send: .05, attack: .001 }); voice(air(), t, .014, l * .3, { through: filter("bandpass", 900, .8) }); };
  const boom = (t, l = 1) => { voice(wave("sine", t, 120, 34, .16), t, .7, l, { send: .1, attack: .001 }); voice(air(), t, .5, l * .7, { send: .4, through: filter("lowpass", 900) }); voice(air(), t, .16, l * .5, { send: .4, through: filter("bandpass", 2600, .6) }); };
  const crash = (t, l = .16) => { voice(air(), t, 1.0, l, { send: .3, attack: .001, through: filter("highpass", 4800) }); voice(air(), t, .5, l * .6, { through: filter("bandpass", 3300, .5) }); };
  const tick = (t, l = .3) => { voice(air(), t, .012, l * (.8 + .4 * random()), { through: filter("bandpass", 3000, 1.3) }); voice(wave("sine", t, 230, 110, .04), t, .05, l * .6); };
  const knock = (t, f, l = .5, pan = 0) => { for (const [k, a, d] of [[1, 1, .09], [2.4, .4, .05], [4.1, .2, .03]]) voice(wave("sine", t, f * k), t, d, l * a, { pan, attack: .001 }); voice(air(), t, .010, l * .5, { pan, through: filter("bandpass", 2300, .8) }); };
  const metal = (t, f, l = .3, long = .8) => { for (const [k, a] of [[1, 1], [1.51, .7], [2.33, .6], [3.17, .4], [4.42, .3]]) voice(wave("sine", t, f * k), t, long / k ** .5, l * a, { attack: .001, send: .4 }); };
  const chirp = (t, f, l = .16, pan = 0) => { for (const [d, a, b] of [[0, 1, 1.45], [.07, 1.25, .95]]) voice(wave("sine", t + d, f * a, f * b, .05), t + d, .08, l, { pan, send: .4 }); };
  const horn = (t, long, l = .2, notes = [392, 494]) => { for (const f of notes) { voice(wave("sawtooth", t, f), t, long * 3, l * .5, { attack: .01, through: filter("lowpass", 1700, 2) }); voice(wave("square", t, f * 1.004), t, long * 3, l * .25, { attack: .01, through: filter("lowpass", 2400) }); } };
  const toot = (t, long, l, notes, pan) => { for (const f of notes) voice(wave("triangle", t, f * .94, f, .07), t, long * 3, l, { attack: .03, pan, send: .5 }); voice(air(), t, long * 2, l * .5, { attack: .03, pan, through: filter("bandpass", notes[1] * 2, 3) }); };
  const pop = (t, f, l = .24, pan = 0) => voice(wave("sine", t, f, f * 2.1, .05), t, .09, l, { pan, send: .3 }), bell = (t, f, l = .2, pan = 0) => { voice(wave("sine", t, f), t, .5, l, { pan, attack: .002, send: .35 }); voice(wave("sine", t, f * 3.01), t, .16, l * .35, { pan, attack: .001 }); };

  const at = (f) => f / FPS;

  // The record: small and far away in the dark, all there when the door is open.
  const record = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), low = filter("highpass", 700, .8), door = filter("lowpass", 1500, .8), loud = audio.createGain(); low.connect(door).connect(loud).connect(pre);
  { const s = audio.createBufferSource(); s.buffer = record; s.connect(low); s.start(0); }
  low.frequency.setValueAtTime(700, 0); low.frequency.setValueAtTime(700, at(78)); low.frequency.exponentialRampToValueAtTime(20, at(96)); door.frequency.setValueAtTime(1500, 0); door.frequency.setValueAtTime(1500, at(78)); door.frequency.exponentialRampToValueAtTime(19000, at(96));
  loud.gain.setValueAtTime(.30, 0); loud.gain.linearRampToValueAtTime(.42, at(40)); loud.gain.setValueAtTime(.42, at(78)); loud.gain.linearRampToValueAtTime(.92, at(96)); loud.gain.setValueAtTime(.92, at(LAST - 1)); loud.gain.linearRampToValueAtTime(.66, at(LAST + 2)); loud.gain.setValueAtTime(.66, at(PRESS - 3)); loud.gain.linearRampToValueAtTime(1.05, at(PRESS));

  // the phone buzzes twice on the wood, a hand takes it, feet, the door
  for (const f of [0, 18]) for (let i = 0; i < 12; i++) { voice(wave("square", at(f) + i * .028, 148), at(f) + i * .028, .03, .20, { through: filter("lowpass", 620) }); voice(air(), at(f) + i * .028, .014, .16, { through: filter("bandpass", 380, 1.4) }); }
  for (const f of [1, 19]) { pop(at(f), 988, .13); pop(at(f + 3), 1319, .13); }
  wind(at(20), .4, .16, 700, 2200, .7); knock(at(31), 300, .30); wind(at(32), .42, .26, 500, 2600, .5); [50, 61, 72, 82].forEach((f, i) => { voice(wave("sine", at(f), 130, 60, .07), at(f), .12, .34, { pan: i % 2 ? .2 : -.2 }); voice(air(), at(f), .05, .2, { through: filter("lowpass", 900), pan: i % 2 ? .2 : -.2 }); });
  knock(at(82), 720, .34, .1); metal(at(82), 1900, .06, .2); voice(wave("sawtooth", at(85), 190, 330, .35), at(85), .5, .05, { attack: .05, through: filter("bandpass", 1300, 5) }); wind(at(86), .7, .34, 300, 3800, .5); [2300, 2750, 2500, 3000].forEach((f, i) => chirp(at(98 + i * 5), f, .13, i % 2 ? .5 : -.5));

  // every place has its own small noise, every change of hand a whip
  const HERE = {
    sofa: (t) => voice(air(), t, .16, .5, { through: filter("lowpass", 500) }), kitchen: (t, d) => voice(air(), t, d * 2, .20, { attack: .02, through: filter("highpass", 5200) }), sink: (t) => [0, .06, .13].forEach((k, i) => pop(t + k, [520, 760, 610][i], .26, i * .3 - .3)),
    slope: (t, d) => wind(t, d + .1, .30, 2600, 1100, .3), desert: (t, d) => wind(t, d + .1, .30, 380, 640, .5), deck: (t) => { bell(t, 1318, .26); bell(t + .09, 1318, .16); }, jungle: (t) => { toot(t, .07, .22, [240, 330], -.3); chirp(t + .08, 1700, .16, .5); }, reef: (t) => [0, .05, .09, .15].forEach((k, i) => pop(t + k, 260 + 90 * i, .28, .3 - i * .2)),
    factory: (t) => { metal(t, 420, .30, .4); metal(t + .12, 560, .18, .3); }, ring: (t) => { metal(t, 1180, .30, .9); }, yard: (t) => { voice(wave("sine", t, 420, 170, .2), t, .3, .26, { send: .5 }); knock(t, 820, .5); }, stadium: (t, d) => voice(air(), t, d * 4, .34, { attack: .04, send: .5, through: filter("bandpass", 1100, .5) }),
    moon: (t) => { pop(t, 1760, .18); pop(t + .12, 1320, .18); }, graves: (t) => toot(t, .14, .26, [294, 311], .4), camp: (t) => [0, .03, .07, .11, .16].forEach((k, i) => voice(air(), t + k, .010, .5, { pan: i * .2 - .4, through: filter("bandpass", 2600 + 500 * i, 1.5) })), city: (t) => horn(t, .10, .16),
  };
  { let f = CUTS, was = "", fist = ""; for (const [place, hand, n] of SHOTS) { const t = at(f); if (place !== was) { HERE[place](t, n * STEP / FPS); thud(t, .42); } else voice(air(), t, .02, .34, { through: filter("bandpass", 1500, .8) }); if (hand !== fist) wind(t - .07, .12, .20, 900, 5200, .6); f += n * STEP; was = place; fist = hand; } }

  // the city wakes up, a finger comes, and the answer is yes
  chirp(at(LAST + 8), 2400, .12, -.5); chirp(at(LAST + 19), 2800, .10, .4); wind(at(LAST + 14), 1.1, .16, 400, 2400, .9); for (let i = 0; i < 8; i++) knock(at(PRESS - 24 + i * 3), 330 * 2 ** (i / 12), .10 + .035 * i);
  tick(at(PRESS), .8); knock(at(PRESS), 660, .6); pop(at(PRESS), 988, .36); pop(at(PRESS + 2), 1319, .36); wind(at(PRESS + 1), .5, .55, 700, 8000, .75); boom(at(PRESS + 9), 1.1); crash(at(PRESS + 9), .26); for (let i = 0; i < 14; i++) bell(at(PRESS + 3 + i * 1.1), 1318 * 2 ** ([0, 2, 4, 7, 9][i % 5] / 12 + (i % 3 === 2)), .07, random() * 1.6 - .8);

  // the last words: the same two notes the phone began with
  voice(wave("sine", at(END), 90, 42, .2), at(END), .5, .5); [[BEAT, 330, 494], [2 * BEAT, 494, 988]].forEach(([d, a, b]) => { thud(at(END + d), .5); bell(at(END + d), a, .30); bell(at(END + d), b, .20); }); pop(at(END + 4 * BEAT), 988, .26); pop(at(END + 4 * BEAT + 3), 1319, .26); full.gain.setValueAtTime(OUT, at(END + 86)); full.gain.linearRampToValueAtTime(0, at(END + 99));
});
