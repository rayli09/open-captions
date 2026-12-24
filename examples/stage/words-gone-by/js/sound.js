// ---- The sound: two voices kept level, a road under them, and a counter that clicks ----
stage.score((audio, voice) => {
  const RATE = audio.sampleRate, node = (kind, set = {}) => { const n = audio[`create${kind}`](); for (const k in set) n[k]?.value !== undefined ? n[k].value = set[k] : n[k] = set[k]; return n; };
  const limit = node("DynamicsCompressor", { threshold: -5, knee: 3, ratio: 16, attack: .002, release: .08 }), out = node("Gain", { gain: .76 }); limit.connect(out).connect(audio.destination);
  const bed = node("Gain", { gain: 1 }), top = node("Gain", { gain: 1 }); bed.connect(limit); top.connect(limit);
  const noise = audio.createBuffer(1, RATE * 4, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
  const air = (a, b, offset = 0) => { const n = node("BufferSource", { loop: true }); n.buffer = noise; n.start(a, offset); n.stop(b); return n; };
  const wave = (type, f, a, b) => { const o = node("Oscillator", { frequency: f }); o.type = type; o.start(a); o.stop(b); return o; };
  const pass = (type, f, q = .7, gain = 0) => { const b = node("BiquadFilter", { frequency: f, Q: q, gain }); b.type = type; return b; };

  // The voices: rumble out, a little more of what a phone can play, loud and soft brought together.
  const level = node("DynamicsCompressor", { threshold: -30, knee: 12, ratio: 4, attack: .004, release: .14 }), up = node("Gain", { gain: 1.5 });
  voice.connect(pass("highpass", 95)).connect(pass("peaking", 3000, .9, 3.5)).connect(level).connect(up).connect(limit);

  // The bed makes room whenever somebody speaks, and comes back in the gaps.
  for (const [i, w] of words.entries()) { const gap = (words[i + 1]?.start ?? 99) - w.end; bed.gain.setTargetAtTime(.5, Math.max(0, w.start - .06), .03); if (gap > .16) bed.gain.setTargetAtTime(1, w.end, .07); }

  const END = stage.duration, STOP = DARK + .5;
  // Tyres on asphalt, louder when the car moves on to the next line.
  const tyres = node("Gain", { gain: .0 }), tone = pass("lowpass", 520, .5), curve = new Float32Array(Math.round(END * 30)); let slow = 0;
  for (let i = 0; i < curve.length; i++) { const t = i / 30; slow += (Math.min(1.4, (drive(t + .03) - drive(t - .03)) / .06 / 6) - slow) * .5; curve[i] = (.035 + .10 * slow) * (t > STOP ? Math.max(0, 1 - (t - STOP) / .9) : 1); }
  tyres.gain.setValueCurveAtTime(curve, 0, END - .01); air(0, END).connect(tone).connect(tyres).connect(bed); air(0, END, 2).connect(pass("bandpass", 1500, .6)).connect(node("Gain", { gain: .3 })).connect(tyres);

  // A line of paint under both axles: two soft knocks for every new line.
  const knock = (at, loud, f = 92) => { const g = node("Gain", { gain: 0 }), o = wave("sine", f, at, at + .2); o.frequency.exponentialRampToValueAtTime(f * .45, at + .09); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .004); g.gain.setTargetAtTime(0, at + .012, .035); o.connect(g).connect(bed); };
  ROWS.forEach((row, i) => { if (row.from > .1) { knock(row.from - .07, .30); knock(row.from + .0, .22, 84); } });

  // The counter: a small click for a word, a deeper one for every tenth.
  words.forEach((w, i) => {
    const ten = (i + 1) % 10 === 0, at = Math.max(.002, w.start), g = node("Gain", { gain: 0 }), side = node("StereoPanner", { pan: .25 });
    g.gain.setValueAtTime(ten ? .30 : .16, at); g.gain.exponentialRampToValueAtTime(.0004, at + .022); air(at, at + .03, (i % 30) / 9).connect(pass("bandpass", ten ? 1900 : 3400, 3)).connect(g).connect(side).connect(top);
    if (ten) { const b = node("Gain", { gain: 0 }); b.gain.setValueAtTime(.05, at); b.gain.exponentialRampToValueAtTime(.0003, at + .16); wave("triangle", 1180, at, at + .17).connect(b).connect(top); }
  });

  // Music: one bass note at a time, eight to the bar, felt more than heard, until the picture goes out.
  const BEAT = 60 / 108, hz = (n) => 440 * 2 ** ((n - 69) / 12), bass = node("Gain", { gain: .16 }), lid = pass("lowpass", 420, 3);
  lid.connect(bass).connect(bed);
  lid.frequency.setValueAtTime(300, 0); lid.frequency.linearRampToValueAtTime(520, 14.8); lid.frequency.setValueAtTime(260, 14.81); lid.frequency.linearRampToValueAtTime(380, 17); lid.frequency.linearRampToValueAtTime(1100, DARK);
  for (let n = 0; n * BEAT / 2 < DARK - .05; n++) {
    const at = n * BEAT / 2, root = [38, 38, 34, 36][Math.floor(n / 16) % 4], hush = at > 14.8 && at < 17.1;   // the question is asked over next to nothing
    if (hush && n % 8) continue;
    const g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(n % 4 === 2 ? 1 : .75, at + .006); g.gain.setTargetAtTime(0, at + .05, .06); g.connect(lid);
    for (const off of [-6, 7]) { const o = wave("sawtooth", hz(root + (n % 8 === 7 ? 12 : 0)), at, at + .4); o.detune.value = off; o.connect(g); }
    if (n % 2 === 0 && !hush) knock(at, .26, 118);
    if (n % 2 === 1 && at > 17.1) { const h = node("Gain", { gain: 0 }); h.gain.setValueAtTime(.045, at); h.gain.exponentialRampToValueAtTime(.0003, at + .05); air(at, at + .06, n % 3).connect(pass("highpass", 7500)).connect(h).connect(bed); }
  }
  // Four held notes come in with "why don't we", and grow.
  const pad = node("Gain", { gain: 0 }), veil = pass("lowpass", 700, .5); veil.connect(pad).connect(bed); pad.gain.setValueAtTime(.0005, 17.05); pad.gain.exponentialRampToValueAtTime(.035, 19.7); pad.gain.linearRampToValueAtTime(.075, DARK); pad.gain.linearRampToValueAtTime(0, DARK + .02); veil.frequency.setValueAtTime(700, 17); veil.frequency.linearRampToValueAtTime(2600, DARK);
  for (const note of [50, 57, 60, 65, 69]) for (const off of [-8, 8]) { const o = wave("sawtooth", hz(note), 17, DARK + .1); o.detune.value = off; o.connect(node("Gain", { gain: .3 })).connect(veil); }

  // Whoever drives past: from the right to the left, higher as he comes and lower as he goes.
  for (const { at, long } of PASSES) {
    const a = Math.max(.001, at - .35), b = at + long + .7, mid = at + long * .5, g = node("Gain", { gain: 0 }), side = node("StereoPanner", { pan: .9 }), f = pass("bandpass", 1500, .5);
    side.pan.setValueAtTime(.9, a); side.pan.linearRampToValueAtTime(-.9, b - .3); g.gain.setValueAtTime(.004, a); g.gain.exponentialRampToValueAtTime(.42, mid); g.gain.exponentialRampToValueAtTime(.0008, b);
    f.frequency.setValueAtTime(1900, a); f.frequency.setValueAtTime(1700, mid - .08); f.frequency.exponentialRampToValueAtTime(420, mid + .16); air(a, b, at % 3).connect(f).connect(g).connect(side).connect(top);
    const h = node("Gain", { gain: .22 }), o = wave("sawtooth", 210, a, b); o.frequency.setValueAtTime(214, mid - .1); o.frequency.exponentialRampToValueAtTime(158, mid + .14); o.connect(pass("lowpass", 900)).connect(h).connect(g);
  }

  // The picture goes out with a switch; the last figure on the sign is a bell.
  knock(DARK, .6, 70); { const g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(.4, DARK); g.gain.exponentialRampToValueAtTime(.0004, DARK + .05); air(DARK, DARK + .06, 1).connect(pass("bandpass", 1400, 1)).connect(g).connect(top); }
  for (const [note, loud] of [[74, .16], [81, .08], [86, .06], [98, .02]]) { const g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(0, STOP); g.gain.linearRampToValueAtTime(loud, STOP + .003); g.gain.setTargetAtTime(0, STOP + .004, .38 - note / 500); wave("sine", hz(note), STOP, END).connect(g).connect(top); }
});
