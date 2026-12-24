// ---- Sound: every layer has a note and a stuff of its own, the lowest layer the lowest note. Taken off one by one they
// are a scale, put back a chord; the click is that chord in a tenth of a second, and then the same, slowly. ----
const NOTES = [38, 45, 54, 50, 62, 64, 69, 71, 74, 78, 81];
stage.score((audio) => {
  const RATE = audio.sampleRate, hz = (n) => 440 * 2 ** ((n - 69) / 12); let last = 11; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const out = audio.createDynamicsCompressor(), full = audio.createGain(), wet = audio.createGain(), room = audio.createConvolver(); out.threshold.value = -14; out.ratio.value = 4; out.attack.value = .002; full.gain.value = 1;
  const noise = audio.createBuffer(1, RATE * 2, RATE), tail = audio.createBuffer(2, RATE * 1.6, RATE);
  { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1; }
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { const t = i / RATE; low += (random() * 2 - 1 - low) * .35; d[i] = low * Math.exp(-t * 4.2) * Math.min(1, t * 60) * .22; } }
  room.buffer = tail; room.normalize = false; wet.gain.value = .5; full.connect(out); full.connect(wet).connect(room).connect(out); out.connect(audio.destination);
  const env = (g, t, rise, loud, long) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + rise); g.gain.exponentialRampToValueAtTime(loud * .001, t + rise + long); };
  const ring = (t, f, loud, long, parts, rise = .003) => { for (const [k, a, d] of parts) { if (f * k > 14000) continue; const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f * k; env(g, t, rise, loud * a, long * d); o.connect(g).connect(full); o.start(t); o.stop(t + rise + long * d + .05); } };
  const puff = (t, f, q, loud, long, rise = .001, type = "bandpass") => { const b = audio.createBufferSource(), h = audio.createBiquadFilter(), g = audio.createGain(); b.buffer = noise; b.loop = true; h.type = type; h.frequency.value = f; h.Q.value = q; env(g, t, rise, loud, long); b.connect(h).connect(g).connect(full); b.start(t, random()); b.stop(t + rise + long + .05); };
  const FELT = [[1, 1, 1], [2, .12, .5]], GLASS = [[1, 1, 1], [2.76, .28, .5], [5.4, .10, .25]], WIRE = [[1, 1, 1], [2, .5, .8], [3.01, .3, .6], [4.03, .16, .4]], WOOD = [[1, 1, 1], [3.9, .22, .3]];
  const STUFF = [FELT, FELT, WIRE, WOOD, GLASS, WIRE, GLASS, WIRE, WOOD, GLASS, GLASS], LOUD = [.36, .32, .17, .36, .19, .17, .19, .18, .30, .21, .20];
  const layer = (i, t, loud = 1, long = 1, up = 0) => { ring(t, hz(NOTES[i] + up), LOUD[i] * loud, (i < 4 ? 1.5 : 1.1) * long, STUFF[i]); if (i > 1) puff(t, i === 3 ? 420 : 1900 + 260 * i, 2.5, (i === 3 ? .7 : .16) * loud, i === 3 ? .07 : .025); };
  const click = (t, loud) => { puff(t, 2300, 1.4, .9 * loud, .012); puff(t, 420, 1.2, .9 * loud, .03); ring(t, 190, .35 * loud, .05, FELT); };
  // a low, still room, for as long as the lamp is on
  for (const [a, b, l] of [[.2, REAL - .9, 1], [SLOW, END, 1.2]]) for (const n of [38, 45, 50.04, 57]) { const o = audio.createOscillator(), g = audio.createGain(); o.type = "triangle"; o.frequency.value = hz(n); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(.030 * l, a + (l > 1 ? .5 : 2)); g.gain.setValueAtTime(.030 * l, b - .7); g.gain.linearRampToValueAtTime(0, b); o.connect(g).connect(full); o.start(a); o.stop(b); }
  for (let i = 0; i < N; i++) {
    layer(i, LIFT + (N - 1 - i) * EACH + .04, 1);                    // taken off
    layer(i, SHUT + .29 + i * .035, .62, .8);                        // put back
    layer(i, CLICK + .01 + i * .006, .28, .22);                      // the click
    ring(SLOW + .72 + i * .085, hz(NOTES[i] - 12 + (i < 2 ? 12 : 0)), LOUD[i] * 1.0, 1.9, STUFF[i], .16);  // the click, slowly
    layer(i, AGAIN + (N - 1 - i) * .07 + .03, .5, i === 0 ? 1.4 : .5, 12);
  }
  click(CLICK, .8); click(CLICK + .12, .4); click(TICK, .8); click(TICK + .11, .4);
  puff(SLOW + .62, 150, .8, .7, .7, .06, "lowpass"); puff(SLOW + 3.0, 260, .8, .5, .5, .1, "lowpass");
  for (const n of [50, 57, 62, 66]) ring(END + .02, hz(n), .10, 1.9, WOOD);
});
