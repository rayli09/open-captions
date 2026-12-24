// ---- The sound ----
stage.score(async (sound) => {
  const RATE = sound.sampleRate, hz = (note) => 440 * 2 ** ((note - 69) / 12), out = sound.createDynamicsCompressor(), band = sound.createGain(), room = sound.createConvolver(), wet = sound.createGain(), full = sound.createGain();
  out.threshold.value = -16; out.ratio.value = 3; out.attack.value = .008; out.release.value = .16; full.gain.value = .8; const stop = sound.createDynamicsCompressor(); stop.threshold.value = -5; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = .001; stop.release.value = .08; band.connect(out).connect(full).connect(stop).connect(sound.destination); room.connect(wet).connect(out); wet.gain.value = .55;
  let last = 11; const chance = () => (last = last * 16807 % 2147483647) / 2147483647;
  const fill = (long, sides, by) => { const b = sound.createBuffer(sides, Math.ceil(RATE * long), RATE); for (let c = 0; c < sides; c++) { const d = b.getChannelData(c); by(d, c); } return b; };
  room.buffer = fill(1.9, 2, (d) => { let low = 0; for (let i = 0; i < d.length; i++) { low += ((chance() * 2 - 1) - low) * .35; d[i] = low * Math.exp(-i / RATE / .38) * Math.min(1, i / 300) * .09; } });
  const hiss = fill(1, 1, (d) => { for (let i = 0; i < d.length; i++) d[i] = chance() * 2 - 1; });
  const filter = (type, f, q = .7, gain = 0) => { const b = sound.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
  // The wooden box behind the strings: three places where it rings along.
  const box = filter("peaking", 196, 2.2, 4), two = filter("peaking", 430, 2.5, 4.5), three = filter("peaking", 2600, 1.2, 3); box.connect(two).connect(three).connect(band);
  const send = (node, pan, echo, to = box) => { const side = sound.createStereoPanner(), away = sound.createGain(); side.pan.value = pan; away.gain.value = echo; node.connect(side); side.connect(to); side.connect(away).connect(room); };

  // A plucked string: a burst of noise goes round and round a loop as long as one swing, and loses its edge on the way.
  const kept = new Map();
  function pluck(note, at, loud, { long = 2.4, dull = .5, pan = 0, echo = .35, where = .21 } = {}) {
    const id = [note, long, dull].join(); if (!kept.has(id)) kept.set(id, fill(long, 1, (d) => {
      const period = RATE / hz(note) - .5 * dull, loop = new Float32Array(Math.ceil(period)), part = loop.length - period; let soft = 0, mean = 0;
      for (let i = 0; i < loop.length; i++) { soft += ((chance() * 2 - 1) - soft) * (1 - dull * .8); loop[i] = soft; mean += soft / loop.length; } for (let i = 0; i < loop.length; i++) loop[i] -= mean;
      const comb = Float32Array.from(loop, (v, i) => v - loop[(i + Math.floor(loop.length * where)) % loop.length]); loop.set(comb);
      const lose = Math.pow(.001, 1 / (hz(note) * long * 1.05)); let head = 0, before = 0;
      for (let i = 0; i < d.length; i++) { const n = loop.length, a = loop[head], b = loop[(head + 1) % n], v = a * (1 - part) + b * part, mixed = (v * (1 - dull * .5) + before * dull * .5) * lose; before = v; loop[head] = mixed; d[i] = v; head = (head + 1) % n; }
      let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= Math.min(1, (d.length - i) / 2000) / top;
    }));
    const source = sound.createBufferSource(), gain = sound.createGain(); source.buffer = kept.get(id); gain.gain.value = loud; source.connect(gain); send(gain, pan, echo); source.start(at);
  }
  // The same string under a bow, for as long as the syllable is held.
  const teeth = sound.createPeriodicWave(new Float32Array(24), Float32Array.from({ length: 24 }, (_, n) => n ? 1 / n ** 1.15 * (n % 5 ? 1 : .4) : 0));
  function bow(notes, at, loud, pan) {
    const o = sound.createOscillator(), shake = sound.createOscillator(), deep = sound.createGain(), gain = sound.createGain(), tone = filter("lowpass", 1500, .6), end = notes.at(-1).at + notes.at(-1).long; o.setPeriodicWave(teeth);
    o.frequency.setValueAtTime(hz(notes[0].pitch), at); for (const n of notes.slice(1)) o.frequency.setTargetAtTime(hz(n.pitch), n.at - .015, .018);
    shake.frequency.value = 5.4; deep.gain.setValueAtTime(0, at); deep.gain.linearRampToValueAtTime(hz(notes[0].pitch) * .0065, at + .7); shake.connect(deep).connect(o.frequency);
    const held = end - at, curve = Float32Array.from({ length: 400 }, (_, i) => { const now = i / 399 * (held + .5), n = notes.findLast((n) => at + now >= n.at - 1e-6); return loud * 1.6 * Math.min(1, now / .06) * ring(at + now - n.at, end - n.at); }); gain.gain.setValueAtTime(0, 0); gain.gain.setValueCurveAtTime(curve, at, held + .5); gain.gain.setValueAtTime(0, at + held + .51);
    tone.frequency.setValueAtTime(900, at); tone.frequency.linearRampToValueAtTime(2300, at + Math.min(held * .6, .8)); o.connect(tone).connect(gain); send(gain, pan, .7); for (const n of [o, shake]) { n.start(at); n.stop(end + .8); }
  }
  const thud = (at, loud, from, to, long) => { const o = sound.createOscillator(), g = sound.createGain(); o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + .07); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .003); g.gain.setTargetAtTime(0, at + .01, long); o.connect(g); send(g, 0, .15, band); o.start(at); o.stop(at + 1); };
  const brush = (at, loud, low, high, long, pan) => { const s = sound.createBufferSource(), g = sound.createGain(), a = filter("highpass", low), b = filter("lowpass", high); s.buffer = hiss; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .004); g.gain.setTargetAtTime(0, at + .006, long); s.connect(a).connect(b).connect(g); send(g, pan, .5, band); s.start(at, .1 * (Math.round(at * 7) % 7)); s.stop(at + .6); };

  // The tune: every note is plucked, and bowed for as long as it is held.
  for (const part of SONG) for (const s of part.rows.flat()) {
    const slow = part.slip && s.beats > 9 ? 2.4 : 0;
    for (const n of s.notes) n.high.forEach((note, v) => pluck(note, n.at + v * .012, (v ? .36 : .62) * (part.view === "frame" ? 1.05 : .9), { long: Math.max(1.4, Math.min(3.4, n.long + 1)), dull: .42, pan: v ? .32 : -.08 }));
    for (let v = 0; v < Math.max(...s.notes.map((n) => n.high.length)); v++) { const line = s.notes.filter((n) => n.high.length > v).map((n) => ({ at: n.at, long: slow || n.long, pitch: n.high[v] })); bow(line, line[0].at, (s.beats < 3 ? .5 : 1) * (part.view === "frame" ? 1.15 : .85) * (v ? .08 : .13), v ? .35 : -.12); }
  }
  for (const hit of BAND) {
    if (hit.string === 0) { pluck(hit.high, hit.at, .34, { long: 1.8, dull: .8, echo: .1, where: .3 }); const o = sound.createOscillator(), g = sound.createGain(); o.frequency.value = hz(hit.high); g.gain.setValueAtTime(0, hit.at); g.gain.linearRampToValueAtTime(.12, hit.at + .012); g.gain.setTargetAtTime(0, hit.at + .1, .22); o.connect(g).connect(band); o.start(hit.at); o.stop(hit.at + 1.6); }
    else if (hit.string < 4) pluck(hit.high, hit.at, .17 * hit.loud, { long: 1.5, dull: .3, pan: [0, -.5, .15, .55][hit.string], echo: .5, where: .12 });
    else if (hit.string === 8) thud(hit.at, .42 * hit.loud, 118, 47, .10);
    else { brush(hit.at, .20, 900, 5200, .045, .1); brush(hit.at + .011, .10, 1800, 7000, .03, -.1); }
    if (hit.string === 8 || hit.string === 9) for (let b = 1; b < BAR; b++) brush(hit.at + b * BEAT, .035, 5500, 12000, .025, .3);
  }
  // At the end the thread leaves its pins, one after another.
  const end = SONG.at(-1).rows.flat().at(-1).at + 1.6; for (let i = 0; i < 26; i++) { const at = end + .1 + i * .05 + chance() * .03; brush(at, .02 + chance() * .03, 2500 + chance() * 3000, 11000, .008, chance() * 1.4 - .7); }
});
