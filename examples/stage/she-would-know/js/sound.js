// ---------------------------------------------------------------- what is heard

// Two instruments for two voices: yours a low string that is plucked, the lamp's a glass that is
// rubbed. A question goes up, an answer comes down.
const TUNE = { you: [[-5, -7, -5, -9, -12, -10], [-12, -9, -10, -7, -5, -9, -12], [-9, -12, -17], [-5, -9, -12]], lamp: [[7, 9, 12, 14], [7, 5, 9, 12], [9, 7], [12, 9, 5, 4, 0]] };
stage.score((audio) => {
  const PER = audio.sampleRate; let s = 5; const any = () => (s = s * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const all = gain(1.5, audio.destination), room = audio.createConvolver(), long = audio.createBuffer(2, PER * 2.2, PER);
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-i / PER * 3.4); } }
  room.buffer = long; room.connect(gain(.5, all));
  const hiss = audio.createBuffer(1, PER * 5, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 4); n.stop(to); return n; };
  const both = (level) => { const g = gain(level, all); g.connect(gain(.8, room)); return g; };
  const tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const hit = (at, peak, fall, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + .004); g.gain.setTargetAtTime(0, at + .004, fall); return g; };
  const click = (at, loud) => { noise(at, at + .1, filter("bandpass", 2600, 1.4, hit(at, loud, .006, both(1)))); noise(at + .045, at + .15, filter("bandpass", 1500, 1.6, hit(at + .045, loud * .7, .008, both(1)))); tone("sine", 190, at, at + .2, hit(at, loud * .35, .02, both(1))); };
  // The room, and the lamp's hum, which is there whenever it is lit.
  const night = gain(.05, all); noise(0, MORNING, filter("lowpass", 180, .5, night));
  const hum = gain(0, all); hum.gain.setValueAtTime(0, LAMP_ON); hum.gain.linearRampToValueAtTime(.011, LAMP_ON + .5); hum.gain.setValueAtTime(.011, OUT - .001); hum.gain.setValueAtTime(0, OUT);
  for (const [f, a] of [[100, 1], [200, .5], [300, .22], [500, .08]]) tone("sine", f, LAMP_ON, OUT + .1, gain(a, hum));
  click(LAMP_ON, .5); click(OUT, .6);
  const turn = { you: 0, lamp: 0 };
  for (const line of PLAY) {
    const notes = TUNE[line.who][turn[line.who]++], last = line.words[line.words.length - 1].at + 1.1;
    line.words.forEach((w, i) => {
      const f = 196 * 2 ** (notes[i % notes.length] / 12);
      if (line.who === "you") { for (const [k, a, d] of [[1, .2, .5], [2.003, .1, .3], [3.01, .045, .18], [4.03, .02, .1]]) tone("sine", f * k, w.at, w.at + 2.5, hit(w.at, a, d, both(.8))); noise(w.at, w.at + .06, filter("lowpass", 900, .7, hit(w.at, .12, .01, both(.7)))); }
      else { const g = gain(0, both(.55)); g.gain.setValueAtTime(0, w.at); g.gain.linearRampToValueAtTime(.075, w.at + .16); g.gain.setTargetAtTime(.022, w.at + .2, .3); g.gain.setTargetAtTime(0, last, .22); for (const [k, a] of [[1, 1], [2.76, .12], [2, .16]]) { const o = tone("sine", f * k, w.at, last + 1.6, gain(a, g)), v = tone("sine", 4.6, w.at, last + 1.6, gain(f * k * .0025, o.frequency)); } }
    });
  }
  // The pen: louder the faster it goes, and lifted between two strokes.
  const scratch = gain(0, both(.9)); scratch.gain.setValueAtTime(0, 0); noise(WRITE - .1, WRITTEN + .2, filter("bandpass", 3400, .9, scratch)); noise(WRITE - .1, WRITTEN + .2, filter("bandpass", 950, 1.2, gain(.5, scratch)));
  TRACE.forEach((q, i) => { if (q.first) { scratch.gain.setTargetAtTime(0, Math.max(0, q.at - .03), .008); noise(q.at, q.at + .04, filter("lowpass", 700, .8, hit(q.at, .05, .008, both(1)))); } else if (i % 3 === 0) scratch.gain.setTargetAtTime(.035 + .055 * Math.abs(Math.sin(q.p * 7 + q.x)), q.at, .012); }); scratch.gain.setTargetAtTime(0, WRITTEN, .01);
  // The sheet is taken off the table.
  const slip = gain(0, both(.8)); slip.gain.setValueAtTime(0, TAKEN); slip.gain.linearRampToValueAtTime(.16, TAKEN + .2); slip.gain.linearRampToValueAtTime(0, TAKEN + .5); const air = filter("bandpass", 1800, .7, slip); air.frequency.setValueAtTime(900, TAKEN); air.frequency.linearRampToValueAtTime(3800, TAKEN + .45); noise(TAKEN, TAKEN + .6, air);
  // Morning: air from outside, and one blackbird that is not in a hurry.
  const day = gain(0, all); day.gain.setValueAtTime(.0, MORNING - .02); day.gain.linearRampToValueAtTime(.03, MORNING + .05); noise(MORNING - .02, stage.duration, filter("lowpass", 700, .4, day));
  const sing = (at, notes) => notes.forEach(([d, f, g, l], i) => { const o = audio.createOscillator(), v = gain(0, both(.7)), t = at + d; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(g, t + l); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.045, t + l * .3); v.gain.linearRampToValueAtTime(0, t + l); o.connect(v); o.start(t); o.stop(t + l + .02); });
  sing(MORNING + .5, [[0, 2100, 2350, .16], [.2, 2600, 2200, .2], [.46, 1900, 2500, .13], [.62, 3100, 2700, .1], [.75, 3900, 5200, .06], [.83, 5200, 4100, .06]]);
  sing(MORNING + 3.2, [[0, 2350, 2050, .2], [.26, 2050, 2700, .16], [.48, 2700, 2300, .22]]);
});
