// ---- SOUND: nothing recorded. Two voices, water, one low chord, all written into a ring as long as the film ----
// A call: when, how long, how loud, where, and its pitch in Hz along the way. The calf's is there from the first round.
const CALLS = [
  { at: .35, long: 2.9, loud: .50, pan: .1, pitch: [[0, 147], [.25, 196], [.7, 185], [1, 110]] },
  { at: 5.5, long: 2.2, loud: .42, pan: .15, pitch: [[0, 110], [.5, 131], [1, 220]] },
  { at: 7.9, long: 2.0, loud: .60, pan: 0, pitch: [[0, 98], [.3, 87], [1, 73]] },
  { at: 13.4, long: 2.8, loud: .46, pan: .1, pitch: [[0, 147], [.25, 196], [.7, 185], [1, 110]] },
  { at: 18.0, long: 1.5, loud: .30, pan: .2, pitch: [[0, 110], [.5, 147], [1, 165]] },
  { calf: true, at: 3.5, long: .8, loud: .10, pan: -.5, pitch: [[0, 392], [.4, 587], [1, 440]] },
  { calf: true, at: 11.45, long: .95, loud: .22, pan: -.4, pitch: [[0, 392], [.4, 587], [1, 440]] },
  { calf: true, at: 16.4, long: .8, loud: .17, pan: -.4, pitch: [[0, 392], [.4, 587], [1, 440]] },
  { calf: true, at: 18.95, long: .42, loud: .26, pan: -.35, pitch: [[0, 392], [.6, 523], [1, 494]] },
  { calf: true, at: 19.45, long: .95, loud: .28, pan: -.35, pitch: [[0, 440], [.45, 659], [1, 587]] },
];
stage.score((audio) => {
  const rate = audio.sampleRate, long = Math.round(ROUND * rate), dry = [new Float32Array(long), new Float32Array(long)], send = [new Float32Array(long), new Float32Array(long)];
  let seed = 9; const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 | 0) / 2147483648;
  const put = (from, seconds, pan, wave, far = .5) => { const start = Math.round(from * rate), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < seconds * rate; i++) { const v = wave(i / rate, i), k = (((start + i) % long) + long) % long; dry[0][k] += v * l * (1 - far); dry[1][k] += v * r * (1 - far); send[0][k] += v * l * far; send[1][k] += v * r * far; } };
  for (const c of CALLS) {
    // A throat: many overtones of one gliding pitch, those near two resonances loudest, with a little breath and a slow flutter.
    let ph = 0, hiss = 0; const form = c.calf ? [900, 1900] : [330, 860], n = c.calf ? 8 : 16;
    put(c.at, c.long, c.pan, (x) => {
      const u = x / c.long, hz = table(c.pitch, u)[0] * (1 + .008 * Math.sin(TAU * 5.3 * x) * soft(.2, .6, u)); ph += TAU * hz / rate; let v = 0;
      for (let k = 1; k <= n; k++) { const f = k * hz, a = (Math.exp(-(((f - form[0] * (1 + .3 * u)) / (form[0] * .55)) ** 2)) + .35 * Math.exp(-(((f - form[1]) / (form[1] * .3)) ** 2)) + (k === 1 ? .55 : 0)) / k ** .4; v += a * Math.sin(ph * k + k * k * .3); }
      hiss += (rnd() - hiss) * .12; v = Math.tanh(v * .8) + hiss * .25 * (1 - u);
      return v * c.loud * .95 * soft(0, .16, u) * (1 - soft(.62, 1, u)) * (.85 + .15 * Math.sin(TAU * (c.calf ? 23 : 11) * x));
    }, .62);
  }
  // Water: a hush that swells with each stroke of her tail and opens towards the surface, and once when she passes.
  for (const side of [-1, 1]) {
    let a = 0, b = 0; const over = 2; put(0, ROUND + over, side * .85, (x) => {
      const t = x % ROUND, st = .5 + .5 * Math.sin(TAU * BEATS * t / ROUND + 1.1 - TAU * .78 + side * .3), pass = Math.exp(-(((t - 8.4) / .9) ** 2)), k = .012 + .02 * st + .05 * depthAt(t) + .05 * pass; a += (rnd() - a) * k; b += (a - b) * k;
      return b * (.8 + 1.5 * st * st + 1.7 * pass) * .27 * Math.min(1, x / over, (ROUND + over - x) / over);
    }, .15);
  }
  // The chord: D and A, each part breathing in whole breaths a round.
  [[73.42, 3, .10], [110, 2, .075], [146.83, 5, .055], [220, 4, .034], [293.66, 3, .018], [440, 5, .008]].forEach(([hz, breaths, loud], i) => {
    const f = Math.round(hz * ROUND) / ROUND; for (const side of [-1, 1]) { const g = f + side * (1 + i % 3) / ROUND; put(0, ROUND, side * .7, (x) => loud * .7 * (.55 + .45 * Math.sin(TAU * breaths * x / ROUND + i * 1.9 + side)) * Math.sin(TAU * g * x), .35); }
  });
  // Two pins, as the two sightings are looked at.
  for (const [at, hz] of [[9.75, 1174.7], [11.4, 880]]) put(at, .9, .1, (x) => .07 * Math.sin(TAU * hz * x + .8 * Math.sin(TAU * hz * 2.76 * x) * Math.exp(-x * 30)) * Math.min(1, x * 300) * Math.exp(-x * 9), .5);
  // The sea answers late and for long: echoes that go round the ring until the start knows of the end.
  const out = audio.createBuffer(2, long, rate);
  send.forEach((d, side) => {
    const wet = new Float32Array(long);
    for (const ms of [61.3, 73.9, 89.7, 101.1, 127.3, 149.9]) { const size = Math.round((ms + side * 3.1) * rate / 1000), line = new Float32Array(size); let low = 0; for (let i = 0; i < long * 2; i++) { const at = i % size, v = line[at]; low += (v - low) * .30; line[at] = d[i % long] + low * .90; if (i >= long) wet[i % long] += v * .16; } }
    for (const ms of [13.7, 7.9, 3.1]) { const size = Math.round((ms + side * .4) * rate / 1000), line = new Float32Array(size); for (let i = 0; i < long * 2; i++) { const at = i % size, v = line[at], x = wet[i % long] + v * .62; line[at] = x; if (i >= long) wet[i % long] = v - x * .62; } }
    const o = out.getChannelData(side); for (let i = 0; i < long; i++) o[i] = Math.tanh((dry[side][i] + wet[i] * .8) * 1.95) * .8;
  });
  const play = audio.createBufferSource(); play.buffer = out; play.loop = true; play.connect(audio.destination); play.start(0);
});
