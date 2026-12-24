// ---- The sound: the drawing is its own score ----
stage.score((sound) => {
  const out = sound.createDynamicsCompressor(), room = sound.createConvolver(), wet = sound.createGain(), full = sound.createGain(), RATE = sound.sampleRate;
  out.threshold.value = -20; out.ratio.value = 3.5; out.attack.value = .003; out.release.value = .16; full.gain.value = 1.6; out.connect(full).connect(sound.destination); room.connect(wet).connect(out); wet.gain.value = .8;
  let last = 11; const random = () => (last = last * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const noise = sound.createBuffer(1, RATE * 3, RATE); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; }
  const tail = sound.createBuffer(2, RATE * 1.8, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((random() * 2 - 1) * Math.exp(-i / RATE / .4) - low) * .5; d[i] = low * .08; } } room.buffer = tail;
  function play(source, t, long, loud, { pan = 0, send = .1, attack = .002, filter, f = 1000, q = .7 } = {}) {
    const g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(); let into = g; if (filter) { into = sound.createBiquadFilter(); into.type = filter; into.frequency.value = f; into.Q.value = q; into.connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + attack); g.gain.setTargetAtTime(0, t + attack, long / 3); p.pan.value = clamp(pan, -1, 1); e.gain.value = send; source.connect(into); g.connect(p); p.connect(out); p.connect(e).connect(room); source.start(t); source.stop(t + attack + long * 2 + .05);
  }
  const tone = (t, type, a, b = a, long = .1) => { const o = sound.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + long); return o; };
  const hiss = () => { const n = sound.createBufferSource(); n.buffer = noise; n.loop = true; n.loopStart = random(); return n; };
  const key = (t, loud = .3) => { play(hiss(), t, .014, loud, { filter: "bandpass", f: 1500 + random() * 1300, q: 1.2, pan: -.25 + random() * .3, send: .12 }); play(tone(t, "sine", 210 + random() * 60, 120, .03), t, .03, loud * .35, { send: .05 }); };
  const click = (t) => { play(hiss(), t, .008, .4, { filter: "bandpass", f: 3200, q: 2 }); play(hiss(), t + .085, .006, .22, { filter: "bandpass", f: 4100, q: 2 }); };

  // The fan, which goes faster when it hangs and has stopped when the picture is done.
  { const fan = hiss(), low = sound.createBiquadFilter(), g = sound.createGain(); low.type = "bandpass"; low.Q.value = 1.2; low.frequency.setValueAtTime(150, 0); low.frequency.linearRampToValueAtTime(150, STUCK); low.frequency.linearRampToValueAtTime(330, 10); low.frequency.linearRampToValueAtTime(120, 24); g.gain.setValueAtTime(.05, 0); g.gain.linearRampToValueAtTime(.05, STUCK); g.gain.linearRampToValueAtTime(.11, 9); g.gain.linearRampToValueAtTime(.05, 17); g.gain.linearRampToValueAtTime(0, 26); fan.connect(low).connect(g).connect(out); fan.start(0); fan.stop(27); }
  // Outside, once it is five o'clock.
  { const air = hiss(), low = sound.createBiquadFilter(), g = sound.createGain(); low.type = "lowpass"; low.frequency.value = 520; g.gain.setValueAtTime(0, GONE); g.gain.linearRampToValueAtTime(.07, GONE + 2.5); g.gain.linearRampToValueAtTime(.045, stage.duration); air.connect(low).connect(g).connect(out); air.start(GONE); }

  const typed = TYPED.length - ALREADY + 1; for (let i = 0; i < typed; i++) key(Math.max(.02, i / typed * STUCK + (random() - .5) * .025), .26);
  // These keys do nothing. The last three are meant.
  for (const [t, loud] of [[2.78, .26], [2.88, .24], [2.99, .26], [3.1, .24], [3.42, .3], [3.75, .4], [3.93, .46], [4.1, .52]]) key(t, loud);
  CLICKS.forEach(([t]) => click(t));
  // Nothing happens when "Wait" is pressed.
  for (const t of [9.78, 10.38]) play(tone(t, "triangle", 130, 92, .06), t, .1, .3, { send: .2 });
  SAYS.forEach(({ from, look }, i) => { const notes = { flat: [64, 60], cross: [58, 57], aside: [62, 67], up: [69, 76], smile: [67, 72, 76] }[look]; notes.forEach((n, k) => { play(tone(from + k * .1, "square", hz(n)), from + k * .1, .16, .1, { filter: "lowpass", f: 2200, send: .25, pan: .1 }); play(tone(from + k * .1, "sine", hz(n)), from + k * .1, .2, .13, { send: .25 }); }); });

  // Every copy a window leaves is a note: how high it stands is how high it sounds.
  const SCALE = [0, 2, 4, 7, 9], pitch = (y, base) => { const n = Math.round((330 - y) / 330 * 17); return base + 12 * Math.floor(n / 5) + SCALE[((n % 5) + 5) % 5]; };
  const VOICE = { message: ["triangle", 38, .16, .08, 3], inbox: ["sine", 62, .11, .22, 4], sent: ["sine", 62, .11, .22, 4], drafts: ["sine", 62, .11, .22, 4], junk: ["sine", 62, .11, .25, 4], calendar: ["sine", 57, .13, .5, 5], backup: ["triangle", 38, .15, .3, 5], budget: ["triangle", 45, .15, .22, 5], plan: ["triangle", 45, .15, .22, 5], poplar: ["triangle", 50, .16, .2, 2], log: ["triangle", 33, .22, .3, 5], report: ["triangle", 50, .17, .35, 4] };
  for (const s of STROKES) {
    const [wave, base, loud, long, every] = VOICE[s.win]; play(hiss(), s.from, .02, .2, { filter: "bandpass", f: 900 });
    for (let f = at(s.from), k = 0; f <= at(s.to); f++, k++) { const [x, y] = hold(s, (s.ease ?? ((v) => mix(v, smooth(v), .5)))((f - at(s.from)) / (at(s.to) - at(s.from)))), t = f / FPS, pan = (x - W / 2) / W * 1.5;
      if (k % 2 === 0) play(hiss(), t, .006, .05, { filter: "bandpass", f: 2400 + (330 - y) * 8, q: 3, pan, send: .05 });
      if (k % every === 0) { play(tone(t, wave, hz(pitch(y, base))), t, long, loud, { pan, send: .35 }); if (s.win === "calendar") play(tone(t, "sine", hz(pitch(y, base) + 19)), t, .3, .035, { pan, send: .5 }); } }
    play(tone(s.to + .02, "sine", 120, 60, .05), s.to + .02, .09, .3, { send: .15 });
  }
  BIRDS.forEach((_, i) => { const t = FLOCK + i * .14; click(t); play(tone(t, "sine", hz([81, 83, 86, 88, 91][i])), t, .3, .1, { send: .6, pan: -.4 }); });
  // Under it a chord that has one more note for every part of the picture.
  const pad = (t, n, loud = .035) => { const long = stage.duration - t - .4, o = tone(t, "triangle", hz(n)), g = sound.createGain(), low = sound.createBiquadFilter(), e = sound.createGain(); low.type = "lowpass"; low.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 1.4); g.gain.setValueAtTime(loud, t + long - 2.2); g.gain.linearRampToValueAtTime(0, t + long); o.connect(low).connect(g).connect(out); g.connect(e).connect(room); e.gain.value = .6; o.start(t); o.stop(t + long + .1); };
  [[16.4, 50], [17.5, 57], [23.2, 66], [28, 38], [30.1, 62], [33.2, 69], [35.8, 45], [38, 73], [43.6, 76]].forEach(([t, n]) => pad(t, n, n < 50 ? .06 : .035));
  // Footsteps up the road, further and further off.
  for (let i = 0; i < 13; i++) { const t = LEAVES + (i + .5) * (AWAY - LEAVES) / 13; if (i < 12) play(hiss(), t, .03, .2 * (1 - i / 12) ** 1.4 + .006, { filter: "bandpass", f: 700, send: .1 + i * .06, pan: -.1 }); }
  [74, 78, 81, 86].forEach((n, i) => play(tone(AWAY + i * .13, "sine", hz(n)), AWAY + i * .13, .7, .09, { send: .7 }));
});
