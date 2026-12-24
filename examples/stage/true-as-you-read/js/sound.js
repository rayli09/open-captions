// ---------------------------------------------------------------- the sound

// Everything hangs on the same times as the picture, and one thing happens to the music for each
// item: it begins with "Sound", goes dark with the sun, thin inside the phone, and is undone.
stage.score((audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12), END = LAST - UNDO + ON + 2.05;
  const out = audio.createDynamicsCompressor(), full = audio.createGain(); out.threshold.value = -12; out.ratio.value = 3; out.attack.value = .005; out.release.value = .14; full.gain.value = .86; out.connect(full).connect(audio.destination);
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 2.2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * Math.exp(-i / RATE / .42) * Math.min(1, i / 500) * .05; }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(out);
  const filter = (kind, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; return b; };
  // The music goes through two filters and a door; the effects do not.
  const music = audio.createGain(), top = filter("lowpass", 18000), low = filter("highpass", 20), door = audio.createGain(); music.connect(top).connect(low).connect(door); door.connect(out); { const s = audio.createGain(); s.gain.value = .5; door.connect(s).connect(room); }
  const slide = (param, list) => { param.setValueAtTime(list[0][1], 0); for (const [t, v] of list) param.exponentialRampToValueAtTime(v, Math.max(t, .001)); };
  slide(top.frequency, [[0, 18000], [SUNSET[0], 18000], [SUNSET[1] - .4, 420], [22.6, 420], [24, 5200], [PHONE[0], 5200], [PHONE[1], 2300], [PHONE[2], 2300], [PHONE[3], 12000]]);
  slide(low.frequency, [[0, 20], [PHONE[0], 20], [PHONE[1], 720], [PHONE[2], 720], [PHONE[3], 20]]);
  door.gain.setValueAtTime(1, 0); door.gain.setValueAtTime(1, UNDO); door.gain.linearRampToValueAtTime(0, UNDO + .05); door.gain.setValueAtTime(0, ON - .01); door.gain.linearRampToValueAtTime(1, ON); door.gain.setValueAtTime(1, END); door.gain.linearRampToValueAtTime(0, END + .012);
  // One sound: a source that swells in, dies away and stands somewhere between the ears.
  function voice(source, t, long, loud, { to = out, send = .25, pan = 0, attack = .003, through } = {}) {
    const gain = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); gain.gain.setValueAtTime(0, 0); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud, t + attack); gain.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send;
    (through ? source.connect(through) : source).connect(gain).connect(side); side.connect(to); if (to === out) side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1);
  }
  const wave = (kind, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = kind; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; };
  const air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const pluck = (t, n, loud = .1, pan = 0, long = .5, to = out) => { voice(wave("triangle", t, hz(n)), t, long, loud, { pan, to }); voice(wave("sine", t, hz(n + 12)), t, long * .45, loud * .45, { pan, to }); };
  const tick = (t, loud = .1, f = 2600, pan = 0) => voice(air(), t, .014, loud, { send: .08, pan, through: filter("bandpass", f, 1.6) });
  const thud = (t, loud = .6, f = 46, to = out) => { voice(wave("sine", t, f * 3.4, f, .06), t, .3, loud, { to, send: .05 }); voice(air(), t, .01, loud * .25, { to, send: .05, through: filter("bandpass", 1700) }); };
  const whoosh = (t, long, loud, from = 300, till = 3000, pan = 0) => { const n = air(), f = filter("bandpass", from, 1.1), v = audio.createGain(), side = audio.createStereoPanner(); f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + long * .7); v.gain.linearRampToValueAtTime(0, t + long); side.pan.value = pan; n.connect(f).connect(v).connect(side).connect(out); n.start(t); n.stop(t + long + .05); };

  // "Sound.": every word on the page is one note, in the order they are read.
  const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98];
  for (let i = 0; i < 14; i++) pluck(HOP + i * .125, SCALE[i], .15, i / 9 - .75, .5);
  pluck(HOP + 14 * .125, 86, .15, .3, 1.4); pluck(HOP + 14 * .125, 74, .12, -.3, 1.4);

  // The music: two bars of two seconds, bass, chord, plucks and a drum that comes with the headline.
  const CHORDS = [[38, 57, 62, 66, 69], [43, 59, 62, 66, 71], [47, 57, 62, 66, 71], [45, 57, 61, 64, 71]], play = { to: music };
  const beats = []; for (let t = 9; t < UNDO; t += .25) beats.push(t); for (let t = ON; t < END; t += .25) beats.push(t);
  for (const t of beats) {
    const n = Math.round((t < ON ? t - 9 : t - ON) * 4), bar = CHORDS[Math.floor(n / 8) % 4], q = n % 8, drums = t >= 12 && !(t > SUNSET[0] + .4 && t < 22.4);
    if (q === 0) bar.slice(1).forEach((note, i) => { voice(wave("sawtooth", t, hz(note)), t, 2.6, .026, { ...play, attack: .05, pan: i * .4 - .6, through: filter("lowpass", 1500) }); });
    if ([0, 3, 6].includes(q)) { voice(wave("triangle", t, hz(bar[0])), t, .5, .3, play); voice(wave("sine", t, hz(bar[0] + 12)), t, .3, .09, play); }
    if (q !== 0 && (n * 5) % 8 < 5) pluck(t, bar[1 + (n * 3) % 4] + 12 * (1 + (n % 3 === 0)), .055, Math.sin(n) * .6, .4, music);
    if (drums) { if (q % 2 === 0) thud(t, .5, 45, music); if (q % 2) voice(air(), t, .05, .055, { ...play, pan: .15, through: filter("highpass", 8000) }); if (q === 2 || q === 6) voice(air(), t, .12, .12, { ...play, pan: -.1, through: filter("bandpass", 1900, .8) }); }
    voice(air(), t + .125, .02, .02, { ...play, pan: -.3, through: filter("highpass", 9500) });
  }

  // What happens on the page, once at its own time and once more twenty times as fast.
  whoosh(11.75, .28, .1, 250, 1500); thud(12, .95, 38);
  [[16, 76], [16.12, 81]].forEach(([t, n]) => pluck(t, n, .12, .1));
  { const o = wave("sine", SUNSET[0], hz(74), hz(38), 3); voice(o, SUNSET[0], 5, .11, { attack: .6 }); }
  whoosh(FIND.from - .05, .3, .05); FIND.keys.forEach((t, i) => { tick(t, .3, 2200 + 200 * i, .4); pluck(t, [81, 83, 86, 90][i], .06, .4, .25); });
  [62, 66, 69, 74].forEach((n, i) => { tick(TONGUES[i], .16, 1500); [0, 7, 12].forEach((k) => pluck(TONGUES[i] + k * .012, n + k, .08, i === 2 ? .5 : -.3, .9)); });
  whoosh(PHONE[0], PHONE[1] - PHONE[0], .09, 2600, 500); whoosh(PHONE[2], PHONE[3] - PHONE[2], .09, 500, 2600); tick(PHONE[0] - .05, .22, 1800); tick(PHONE[3], .22, 1400);
  tick(DRAG[0], .24, 1800); whoosh(DRAG[1], DRAG[2] - DRAG[1], .06, 400, 1600, .3); thud(DRAG[2], .3, 70); tick(DRAG[2], .26, 1300, .4); pluck(DRAG[2], 78, .1, .4);
  // Undo: a key, and a short run backwards, lower each time.
  PRESS.forEach(([t], i) => { tick(t, .4, 1500, .5); thud(t, .16, 90); const o = wave("triangle", t, hz(86 - i * 3), hz(74 - i * 3), .1); voice(o, t, .16, .11, { pan: .2 - i * .05 }); });
  tick(FASTER, .12, 1500, -.4);
  // Again, twenty times as fast: the words, the items and the moves, in one run upwards.
  for (let i = 0; i < 43; i++) { const t = AGAIN + i / TIMES; pluck(t, SCALE[Math.floor(i / 43 * 15)] - 12 + (i % 2 ? 7 : 0), .055 + i * .0012, Math.sin(i * 1.3) * .7, .16); if (i % 2 === 0) tick(t, .08 + i * .002, 1500 + 60 * i); }
  whoosh(AGAIN, UNDO / TIMES, .16, 200, 5200); thud(ON, 1, 38); pluck(ON, 74, .12, -.3, 1.6); pluck(ON, 81, .12, .3, 1.6);
  // The mark lands five times, and rolls away.
  FALL.parts.slice(1).forEach(([from], i) => { const t = ON + MARK - UNDO + .2 + from; voice(wave("triangle", t, 1250 + 160 * i, 900, .05), t, .09, .26 * .72 ** i, { pan: i * .25 - .1 }); tick(t, .2 * .7 ** i, 2300, i * .25 - .1); });
  // And then everything stops in the middle of
});
