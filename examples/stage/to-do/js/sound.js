const MUSIC = shot("strike").from + .333, MUSIC_ENDS = shot("strike").from + .6;  // the pen in the footage

// ---- The sound ----
// Three rooms, each with a door that is shut in two thousandths of a second. "Dead" means the
// echo too: everything, reverb included, goes through `all`, and `all` is what is cut.
stage.score((audio, voice) => {
  const RATE = audio.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12);
  const node = (kind, set = {}) => { const n = audio[`create${kind}`](); for (const k in set) n[k].value !== undefined ? n[k].value = set[k] : n[k] = set[k]; return n; };
  const all = node("Gain"), out = node("Gain", { gain: .62 }), pens = node("Gain"), room = node("Convolver"), wet = node("Gain", { gain: .55 });
  all.connect(out); pens.connect(out); room.connect(wet).connect(all); out.connect(audio.destination);
  const noise = audio.createBuffer(1, RATE * 4, RATE), hiss = noise.getChannelData(0);
  for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
  const tail = audio.createBuffer(2, RATE * 4, RATE);
  for (const side of [0, 1]) { const d = tail.getChannelData(side); let low = 0; for (let i = 0; i < d.length; i++) { const s = i / RATE; low += (Math.random() * 2 - 1 - low) * Math.max(.05, .6 * Math.exp(-s * 1.6)); d[i] = low * Math.exp(-s * 1.7) * Math.min(1, s / .012) * .09; } }
  room.buffer = tail;
  const air = (from, to, offset = 0) => { const n = node("BufferSource", { loop: true }); n.buffer = noise; n.start(from, offset); n.stop(to); return n; };
  const wave = (type, f, from, to) => { const o = node("Oscillator", { frequency: f }); o.type = type; o.start(from); o.stop(to); return o; };
  const pass = (type, f, q = .7) => { const b = node("BiquadFilter", { frequency: f, Q: q }); b.type = type; return b; };

  // The doors.
  const door = (g, at, open) => { g.gain.setValueAtTime(open ? 0 : 1, at - .002); g.gain.linearRampToValueAtTime(open ? 1 : 0, at); };
  const START = shot("again").from;
  all.gain.value = 1; door(all, AUDIO + PEN, false); door(all, START - .02, true); door(all, MUSIC_ENDS, false);

  // What she says, twice, from the footage. Nothing else of its sound is used.
  const said = node("Gain", { gain: 0 }), day = stage.words[0].start;
  voice.connect(said).connect(out);
  for (const [a, b, loud] of [[day - .05, stage.words[1].end + .15, 1.65], [wait - .07, wait + .58, 1.65]]) { said.gain.setValueAtTime(0, a); said.gain.linearRampToValueAtTime(loud, a + .015); said.gain.setValueAtTime(loud, b - .05); said.gain.linearRampToValueAtTime(0, b); }

  // The office at night: fans, mains hum, and somebody typing whom the black does not stop.
  const hush = node("Gain", { gain: 0 }), T0 = shot("room").from;
  hush.gain.setValueAtTime(0, T0); hush.gain.linearRampToValueAtTime(1, T0 + 1.6); hush.connect(all);
  for (const [type, f, q, loud] of [["lowpass", 190, .6, .30], ["bandpass", 480, .5, .035], ["highpass", 5200, .5, .004]]) { const g = node("Gain", { gain: loud }); air(T0, START, f % 3).connect(pass(type, f, q)).connect(g).connect(hush); }
  for (const [f, loud] of [[60, .016], [120, .012], [180, .005], [241, .003]]) { const g = node("Gain", { gain: loud }); wave("sine", f, T0, START).connect(g).connect(hush); }
  const key = (at, loud, pan = 0) => {
    const g = node("Gain", { gain: 0 }), side = node("StereoPanner", { pan }), send = node("Gain", { gain: .5 });
    for (const [from, k] of [[at, 1], [at + .055 + Math.random() * .03, .45]]) { g.gain.setValueAtTime(loud * k, from); g.gain.exponentialRampToValueAtTime(.0004, from + .028); g.gain.setValueAtTime(0, from + .03); }
    air(at, at + .13, Math.random() * 3).connect(pass("bandpass", 1500 + Math.random() * 1900, .9)).connect(g).connect(side); side.connect(all); side.connect(send).connect(room);
    const low = node("Gain", { gain: 0 }); low.gain.setValueAtTime(loud * .8, at); low.gain.exponentialRampToValueAtTime(.0004, at + .04); wave("sine", 170 + Math.random() * 60, at, at + .05).connect(low).connect(side);
  };
  const type = (from, to, loud, pan) => { for (let t = from; t < to;) { key(t, loud * (.6 + Math.random() * .6), pan); t += Math.random() < .12 ? .34 + Math.random() * .4 : .085 + Math.random() * .11; } };
  type(T0 + 1.7, EDIT - .15, .16, .3); type(EDIT + PEN + .45, shot("list").from - .5, .22, .2); type(shot("hands").from, shot("hands").to, .5, 0); type(shot("cup").from + .1, AUDIO, .15, -.4);

  // Under the second line something swells, so that there is something to stop.
  const swell = node("Gain", { gain: 0 }), open = pass("lowpass", 110, 1.1), S0 = shot("list").from, S1 = AUDIO + PEN;
  swell.gain.setValueAtTime(.0006, S0); swell.gain.exponentialRampToValueAtTime(.2, S1); open.frequency.setValueAtTime(110, S0); open.frequency.exponentialRampToValueAtTime(1500, S1);
  for (const [note, off] of [[26, 0], [26, 9], [33, -6], [38, 5], [45, -8], [50, 7], [51, -4]]) { const o = wave("sawtooth", hz(note), S0, S1 + .1); o.detune.value = off; o.connect(open); }
  open.connect(swell).connect(all); const deep = node("Gain", { gain: .35 }); swell.connect(deep).connect(room);

  // A piano made of its overtones: slightly sharp ones, each dying sooner than the one below.
  function piano(at, note, loud, long = 3.2, pan = 0) {
    const f = hz(note), side = node("StereoPanner", { pan }), send = node("Gain", { gain: .7 }); side.connect(all); side.connect(send).connect(room);
    for (let n = 1; n <= 11; n++) for (const off of n < 5 ? [-.7, .8] : [0]) {
      const over = n * f * Math.sqrt(1 + .0004 * n * n); if (over > 9000) break;
      const g = node("Gain", { gain: 0 }), o = wave("sine", over, at, at + long + .1); o.detune.value = off;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud * (off ? .5 : 1) / n ** 1.25 * (n % 7 ? 1 : .3), at + .003); g.gain.setTargetAtTime(0, at + .004, long / (2.6 + n * .9)); o.connect(g).connect(side);
    }
    const g = node("Gain", { gain: 0 }); g.gain.setValueAtTime(loud * .5, at); g.gain.exponentialRampToValueAtTime(.0003, at + .04); air(at, at + .05, note % 3).connect(pass("lowpass", 900)).connect(g).connect(side);
  }
  const BEAT = .8, beat = (n) => START + n * BEAT, END = 13.75;
  // Four notes round and round, a fifth that cannot decide; every time through there is more of it.
  [62, 69, 68, 62, 62, 69, 70, 62, 62, 69, 68, 62, 62, 69].forEach((note, n) => {
    piano(beat(n), note, .075 + n * .009, 3, -.15);
    if (n >= 4) piano(beat(n + .5), note + (n % 4 === 2 ? 13 : 12), .055 + n * .004, 1.6, .35);
    if (n % 4 === 0) piano(beat(n), 38, .08 + n * .014, 5, 0);
    if (n >= 8) { piano(beat(n), 26, .17, 3, 0); piano(beat(n + .25), 86, .022 + (n - 8) * .004, 1, .6); piano(beat(n + .75), 81, .022 + (n - 8) * .004, 1, -.6); }
  });
  // Bows, from the third time round, that lean in until the pen lifts.
  const bows = node("Gain", { gain: 0 }), lid = pass("lowpass", 300, .8), B0 = beat(3.5), B1 = beat(END);
  bows.gain.setValueAtTime(.0005, B0); bows.gain.exponentialRampToValueAtTime(.045, beat(8)); bows.gain.exponentialRampToValueAtTime(.17, B1); lid.frequency.setValueAtTime(300, B0); lid.frequency.exponentialRampToValueAtTime(3400, B1);
  for (const note of [38, 45, 50, 57, 62, 68, 69, 74]) for (const off of [-9, 2, 11]) { const o = wave("sawtooth", hz(note), B0, B1 + .1), shake = wave("sine", 4.6 + rough(note + off) * 1.4, B0, B1 + .1), much = node("Gain", { gain: 7 }); shake.connect(much).connect(o.detune); o.detune.value = off; const g = node("Gain", { gain: .3 }); o.connect(g).connect(lid); }
  lid.connect(bows).connect(all); const hall = node("Gain", { gain: .6 }); bows.connect(hall).connect(room);
  // A heart, twice a beat, for the last five.
  for (let n = 8; n < END - .3; n += .5) { const at = beat(n), g = node("Gain", { gain: 0 }), o = wave("sine", 88, at, at + .3); o.frequency.exponentialRampToValueAtTime(40, at + .07); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(n % 1 ? .16 : .3, at + .006); g.gain.setTargetAtTime(0, at + .03, .06); o.connect(g).connect(all); }

  // The pen: felt dragged over a board. It ends when the line ends, and so does everything else.
  function scratch(at, long, loud) {
    const g = node("Gain", { gain: 0 }), n = 60, curve = new Float32Array(n); for (let i = 0; i < n; i++) curve[i] = loud * (.55 + .45 * Math.random()) * Math.min(1, i / 4) * (i > n - 2 ? 0 : 1);
    g.gain.setValueCurveAtTime(curve, at, long); g.connect(pens);
    const wide = pass("bandpass", 2300, .8), tight = pass("bandpass", 5200, 1.4), low = pass("bandpass", 420, 1), l = node("Gain", { gain: .8 });
    wide.frequency.setValueAtTime(1700, at); wide.frequency.linearRampToValueAtTime(3300, at + long);
    const n1 = air(at, at + long, at % 3); n1.connect(wide).connect(g); n1.connect(tight).connect(g); n1.connect(low).connect(l).connect(g);
  }
  scratch(EDIT, PEN, .5); scratch(AUDIO, PEN, .55); scratch(MUSIC, MUSIC_ENDS - MUSIC, .8); scratch(LAST, wait - LAST, .4);
});
