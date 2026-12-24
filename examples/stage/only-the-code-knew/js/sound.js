// ---------------------------------------------------------------- the sound

// A relay for every lamp that changes, a transformer that hums as loud as there are lamps on, and
// four slow chords under the voice.
stage.score((audio, voice) => {
  const RATE = audio.sampleRate, out = audio.createDynamicsCompressor(), full = audio.createGain(); out.threshold.value = -14; out.ratio.value = 2.5; full.gain.value = 1.02; out.connect(full).connect(audio.destination);
  { const v = audio.createGain(); v.gain.value = 1.15; voice.connect(v).connect(out); }
  let last = 11; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = audio.createBuffer(1, RATE * 2, RATE), hiss = noise.getChannelData(0); for (let n = 0; n < hiss.length; n++) hiss[n] = random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 2.6, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let n = 0; n < d.length; n++) d[n] = (random() * 2 - 1) * Math.exp(-n / RATE / .55) * Math.min(1, n / 700) * .05; }
  const room = audio.createConvolver(); room.buffer = tail; room.connect(out);
  function sound(source, t, long, loud, { pan = 0, send = .3, attack = .002, kind, f, q = 1 } = {}) {
    const gain = audio.createGain(), side = audio.createStereoPanner(), echo = audio.createGain(); gain.gain.setValueAtTime(0, 0); gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud, t + attack); gain.gain.setTargetAtTime(0, t + attack, long / 4); side.pan.value = pan; echo.gain.value = send;
    let from = source; if (kind) { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; source.connect(b); from = b; } from.connect(gain).connect(side); side.connect(out); side.connect(echo).connect(room); source.start(t); source.stop(t + long * 2 + .1);
  }
  const tone = (f, type = "sine") => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; return o; }, air = () => { const n = audio.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const relay = (t, pan, loud = 1) => { sound(air(), t, .012, .16 * loud, { pan, send: .12, kind: "bandpass", f: 2300 + 900 * random(), q: 2 }); sound(tone(190 + 60 * random(), "triangle"), t, .03, .07 * loud, { pan, send: .1 }); };
  // Which lamps change, and when, is read off the table the picture is drawn from.
  STEPS.forEach((steps, row) => { for (let n = 0; n < 32; n++) { let was = 0; for (const [at, to, apart] of steps) { const b = bitAt(to, n); if (b !== was) relay(at + (apart < 0 ? (31 - n) * -apart : n * apart) + random() * .012, n / 20 - .8, apart ? .8 : .45); was = b; } if (was) relay(OUT + ((n * 7 + row * 13) % 32) * .012, n / 20 - .8, .4); } });
  // The hum follows the light.
  const hum = audio.createGain(); hum.gain.value = 0; for (const [f, v] of [[50, .5], [100, 1], [150, .3], [200, .22]]) { const o = tone(f), a = audio.createGain(); a.gain.value = v; o.connect(a).connect(hum); o.start(0); o.stop(stage.duration); } hum.connect(out);
  for (let t = 0; t < stage.duration; t += .05) { let sum = 0; for (let r = 0; r < 4; r++) for (let n = 0; n < 32; n++) sum += lamp(r, n, t); hum.gain.linearRampToValueAtTime(.006 + .0007 * sum, t + .001); }
  // The counters answer, higher the nearer they are to a half.
  [[6.1, [440]], [13, [392]], [29, [587.3, 880]], [36.55, [659.3, 987.8, 1318.5]]].forEach(([t, notes]) => notes.forEach((f, k) => sound(tone(f), t + k * .07, 1.5, .05, { pan: .5, attack: .006, send: .8 })));
  [[0, [73.4, 110, 146.8, 220]], [11.3, [65.4, 98, 155.6, 233.1]], [19.6, [58.3, 87.3, 138.6, 207.7]], [24.4, [87.3, 130.8, 174.6, 220]], [33.1, [98, 146.8, 196, 246.9]], [OUT, [73.4, 110, 185, 220, 293.7]]].forEach(([t, notes], k, all) => { const until = (all[k + 1]?.[0] ?? stage.duration) - t; notes.forEach((f, m) => { const o = tone(f, "sawtooth"), b = audio.createBiquadFilter(), a = audio.createGain(); b.type = "lowpass"; b.frequency.value = 420; a.gain.setValueAtTime(0, 0); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.022, t + 1.2); a.gain.setValueAtTime(.022, t + until - .3); a.gain.linearRampToValueAtTime(0, t + until + (k === all.length - 1 ? 0 : .9)); o.detune.value = (m % 2 ? 5 : -5); o.connect(b).connect(a).connect(out); o.start(t); o.stop(t + until + 1); }); });
});
