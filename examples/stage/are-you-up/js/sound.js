// ---------------------------------------------------------------- the sound: a voice under a blanket, the room, a thumb
stage.score((audio, voice) => {
  const PER = audio.sampleRate, END = stage.duration, all = audio.createGain(); all.gain.value = 1.25; const hold = audio.createDynamicsCompressor(); hold.threshold.value = -8; hold.ratio.value = 8; hold.attack.value = .003; all.connect(hold).connect(audio.destination);
  const gain = (v = 0) => { const g = audio.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const hiss = audio.createBuffer(1, PER * 5, PER), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  const noise = (from, to) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(from, rnd() * 4); n.stop(to); return n; };
  // Close, and low: the top is taken off, as by a pillow. His comes out of the phone, thin and small.
  const near = gain(1), small = gain(0); near.gain.setValueAtTime(1, 0); near.gain.setValueAtTime(0, 40); small.gain.setValueAtTime(0, 0); small.gain.setValueAtTime(1.1, 40);
  voice.connect(filter("highpass", 90)).connect(filter("lowpass", 3400, .5)).connect(near).connect(all); voice.connect(filter("highpass", 420)).connect(filter("lowpass", 4200)).connect(small).connect(all);
  // The room, which is never quite silent.
  const air = gain(.012); noise(0, END).connect(filter("lowpass", 260)).connect(air).connect(all); air.gain.setValueAtTime(.05, 0); air.gain.setValueAtTime(.05, END - .6); air.gain.linearRampToValueAtTime(0, END);
  const tup = (t, f, loud) => { const o = audio.createOscillator(), g = gain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .004); g.gain.setTargetAtTime(0, t + .008, .022); o.connect(g).connect(all); o.start(t); o.stop(t + .3); };
  const note = (t, f, loud, fall) => { const o = audio.createOscillator(), g = gain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + .012); g.gain.setTargetAtTime(0, t + .02, fall); o.connect(g).connect(all); o.start(t); o.stop(t + 2.5); };
  for (const k of TAKES) { if (k.his) continue; tup(k.from, 150, .30); tup(k.till, 105, .24);
    if (k.sent) { note(k.till + .05, 392, .10, .10); note(k.till + .15, 587, .10, .18); continue; }
    // thrown away: cloth, brushed once
    const long = k.slow ?? 1, at = k.till + (k.slow ? long * .5 : .05), g = gain(), f = filter("bandpass", 700, .8); f.frequency.setValueAtTime(500, at); f.frequency.linearRampToValueAtTime(1500, at + .18); f.frequency.linearRampToValueAtTime(420, at + .75); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.16, at + .12); g.gain.setTargetAtTime(0, at + .2, .16); noise(at, at + 1.4).connect(f).connect(g).connect(all); }
  tup(SLEEP[0], 80, .12); for (const [a, b] of BEGUN) { note(a, 440, .05, .12); tup(b, 120, .10); }
  note(40.78, 587, .11, .14); note(40.9, 440, .11, .3);
});
