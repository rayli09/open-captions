// ---------------------------------------------------------------- the sound

// The orchestra is "Dawn of the Apocalypse" by Rafael Krux, from FreePD (public domain), played 2% faster so that its beat is .4205 s and its
// strongest bar opens at .29 s, on the first cut. It drops out at 9.55 s to a thin, high rest of itself, stops dead at 12.2 s, and one hit
// closes the eyes. The way back is the same record backwards. Everything else is made here.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, full = audio.createGain(), press = audio.createDynamicsCompressor(), lid = audio.createDynamicsCompressor(), OUT = .8, at = (f) => f / FPS;
  press.threshold.value = -15; press.ratio.value = 3; press.attack.value = .004; press.release.value = .12; full.gain.value = OUT; lid.threshold.value = -5; lid.knee.value = 1; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .06; press.connect(full).connect(lid).connect(audio.destination);
  const random = dice(7), hiss = audio.createBuffer(1, RATE * 2, RATE); { const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; }
  const tail = audio.createBuffer(2, RATE * 2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (random() * 2 - 1) * Math.exp(-i / RATE / .42) * .05; }
  const room = audio.createConvolver(); room.normalize = false; room.buffer = tail; room.connect(press);
  const filter = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const air = () => { const s = audio.createBufferSource(); s.buffer = hiss; s.loop = true; s.loopStart = random() * .9; return s; };
  const wave = (type, t, from, till = from, long = .1) => { const o = audio.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (till !== from) o.frequency.exponentialRampToValueAtTime(till, t + long); return o; };
  function voice(source, t, long, loud, { attack = .002, send = .2, pan = 0, through } = {}) { const v = audio.createGain(), p = audio.createStereoPanner(), e = audio.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(loud, t + attack); v.gain.exponentialRampToValueAtTime(.0004, t + attack + long); p.pan.value = pan; e.gain.value = send; let x = source; if (through) x = x.connect(through); x.connect(v).connect(p).connect(press); p.connect(e).connect(room); source.start(t); source.stop(t + attack + long + .05); }
  const boom = (t, l = 1) => { voice(wave("sine", t, 118, 33, .2), t, 1.1, l, { attack: .001, send: .3 }); voice(air(), t, .5, l * .5, { attack: .001, send: .5, through: filter("lowpass", 700) }); };
  const hit = (t, l = .5) => { voice(wave("sine", t, 150, 52, .07), t, .2, l, { attack: .001 }); voice(air(), t, .07, l * .6, { attack: .001, through: filter("bandpass", 1900, .7) }); };
  const whip = (t, long, l, from = 700, till = 5200) => { const q = filter("bandpass", from, .9), v = audio.createGain(), s = air(); q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(till, t + long); v.gain.setValueAtTime(.0004, t); v.gain.exponentialRampToValueAtTime(l, t + long * .9); v.gain.linearRampToValueAtTime(0, t + long); s.connect(q).connect(v).connect(press); v.connect(room); s.start(t); s.stop(t + long + .02); };
  const click = (t, l = .5) => { voice(air(), t, .012, l, { attack: .0005, send: .1, through: filter("bandpass", 2600, 1.4) }); voice(wave("sine", t, 320, 160, .02), t, .04, l * .7, { send: .1 }); };
  const alert = (t, l = .1, pan = 0) => { for (const [d, f] of [[0, 1175], [.055, 880]]) voice(wave("triangle", t + d, f), t + d, .07, l, { pan, send: .3 }); };

  // the record, and then only its top
  const record = await audio.decodeAudioData(await (await fetch("assets/sounds/band.mp3")).arrayBuffer()), thin = filter("highpass", 20, .7), loud = audio.createGain();
  { const s = audio.createBufferSource(); s.buffer = record; s.connect(thin).connect(loud).connect(press); s.start(.29); }
  thin.frequency.setValueAtTime(20, 0); thin.frequency.setValueAtTime(20, 9.54); thin.frequency.linearRampToValueAtTime(1500, 9.56); loud.gain.setValueAtTime(.85, 0); loud.gain.setValueAtTime(.85, 9.55); loud.gain.linearRampToValueAtTime(1.5, 9.6); loud.gain.setValueAtTime(1.5, 12.15); loud.gain.linearRampToValueAtTime(0, 12.2);

  // before it: an office, a clock and a click
  whip(0, .29, .16, 300, 1800); hit(.29, .5); click(at(20), .9); whip(at(21), .22, .5); boom(at(26), .8);
  // a whip into every change of place, a hit where the picture stands
  for (const f of [34, 48, 62, 74, 88, 102, 128, 135, 145, 155, 183]) whip(at(f) - .13, .13, .30); for (const f of [41, 67, 81, 95, 108, 121, 149, 168, 179]) hit(at(f), .42);
  whip(8.0, .5, .5, 300, 6000); boom(at(204), 1.1); [135, 142, 145, 149, 150, 151, 152].forEach((f, i) => alert(at(f), .10, (i % 3 - 1) * .5));
  // errors come in faster and faster
  for (let f = 206, k = 0; f < 289; f += Math.max(1.6, 7 - k * .22), k++) alert(at(f), .05 + k * .0014, k % 2 ? .6 : -.6);
  for (const f of [242, 246, 249, 252, 254]) hit(at(f), .4); whip(at(256), .55, .4); hit(at(263), .6); whip(11.4, .78, .55, 500, 7000);
  boom(12.56, 1.25); hit(12.56, .7);

  // backwards, until somebody stands on the button again
  { const n = record.length, back = audio.createBuffer(2, n, RATE); for (const c of [0, 1]) back.getChannelData(c).set(Float32Array.from(record.getChannelData(Math.min(c, record.numberOfChannels - 1))).reverse()); const s = audio.createBufferSource(), v = audio.createGain(), q = filter("lowpass", 1200, .7), a = at(BACK), b = at(LAND); s.buffer = back; s.playbackRate.setValueAtTime(.7, a); s.playbackRate.linearRampToValueAtTime(1.7, b); q.frequency.setValueAtTime(900, a); q.frequency.exponentialRampToValueAtTime(12000, b); v.gain.setValueAtTime(.2, a); v.gain.linearRampToValueAtTime(.8, b - .06); v.gain.linearRampToValueAtTime(0, b); s.connect(q).connect(v).connect(press); s.start(a, 4.2); s.stop(b + .02); }
  whip(at(BACK), at(LAND - BACK), .45, 250, 6500);
  // The minor chord turns into a major one, and it is quiet.
  const l = at(LAND); hit(l, .5); click(l + .02, .7);
  const chord = (t, notes, long, loud) => notes.forEach((f, i) => { for (const d of [-1.5, 1.5]) { const o = wave("triangle", t, f); o.detune.value = d * 4; voice(o, t, long, loud / (1 + i * .25), { attack: .05, send: .9, pan: (i - 2) * .22 }); } voice(wave("sine", t + i * .07, f * 2), t + i * .07, long * .5, loud * .5, { send: .9, pan: (i - 2) * .3 }); });
  chord(l, [110, 220, 277.18, 329.63, 440], 2.6, .15); chord(at(NAME), [73.42, 146.83, 277.18, 369.99, 440], 1.2, .09); chord(at(NAME) + .841, [110, 220, 277.18, 329.63, 554.37], 2.2, .15);
  for (const [f, k] of [[10, 554.37], [22, 659.26]]) voice(wave("sine", l + at(f), k), l + at(f), .5, .13, { send: .7 });
});
