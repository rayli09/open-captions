// ---- The sound: stones on a block of wood that is hollowed out underneath to ring ----
stage.score((audio) => {
  const rate = audio.sampleRate, long = Math.round(29.5 * rate), dry = [new Float32Array(long), new Float32Array(long)], tau = 2 * Math.PI;
  const add = (from, seconds, pan, wave) => { const start = Math.round(from * rate), left = Math.cos((pan + 1) * Math.PI / 4), right = Math.sin((pan + 1) * Math.PI / 4), end = Math.min(long - start, seconds * rate); for (let i = Math.max(0, -start); i < end; i++) { const v = wave(i / rate); dry[0][start + i] += v * left; dry[1][start + i] += v * right; } };
  let n = 7; const hiss = () => (n = Math.imul(n, 1103515245) + 12345 | 0) / 2147483648;
  const ring = (hz, slow, loud) => (t) => loud * Math.exp(-t * slow) * Math.sin(tau * hz * t);
  const all = (parts) => (t) => parts.reduce((v, p) => v + p(t), 0);
  // Slate is lower than shell, and a stone in the middle of the board sounds fuller than one at the edge.
  stones.forEach((s, i) => {
    const x = s.at[0] / 9.6, y = s.at[1] / 10.3, full = 1 - .45 * Math.max(x * x, y * y), tone = (s.colour === 1 ? 1 : 1.17) * (.96 + .08 * chance(i * 7 + 5)), ends = s.i >= many, gap = i ? s.from - stones[i - 1].from : 1, loud = (ends ? 1.05 : .42 + .5 * Math.min(1, gap / .35)) * (.8 + .3 * chance(i * 5 + 1));
    add(s.from, .5, x * .65, all([ring(2350 * tone, 260, .20 * loud), ring(3920 * tone, 380, .15 * loud), ring(6100 * tone, 520, .08 * loud), ring(815 * (.98 + .04 * tone), 75, .26 * loud), ring(438, 34, .30 * loud * full), ring(212, 19, .34 * loud * full), ring(127, 13, .16 * loud * full), (t) => hiss() * .30 * loud * Math.exp(-t * 900)]));
    add(s.from + .036, .06, x * .65, ring(2900 * tone, 330, .035 * loud));       // it rocks once
    if (s.to < 99) { add(s.to, .05, x * .65, all([ring(3100 * tone, 260, .035), (t) => hiss() * .02 * Math.exp(-t * 200)]));       // picked up, and into the bowl, on the others
      const k = chance(i * 11 + 3), at = s.to + AWAY + .02 + .04 * k; for (const [late, v] of [[0, 1], [.05 + .03 * k, .45], [.11 + .05 * k, .2]]) add(at + late, .16, .82, all([ring(3350 * (1 + .22 * k), 120, .075 * v), ring(5230 * (1 + .15 * k), 170, .05 * v), ring(690 + 90 * k, 60, .07 * v)])); }
  });
  // A plucked string for each letter that is taken, and two for each line on the board.
  const pluck = (from, hz, loud, pan) => { const size = Math.round(rate / hz - .5), line = new Float32Array(size); let low = 0; for (let i = 0; i < size; i++) { low += (hiss() - low) * .55; line[i] = low; } let at = 0; add(from, 5.5, pan, (t) => { const v = line[at], next = line[(at + 1) % size]; line[at] = (v + next) * .4985; at = (at + 1) % size; return v * loud * Math.min(1, t * 900) * Math.min(1, (5.5 - t) * 2); }); };
  const D = 146.83, scale = (k) => D * 2 ** (k / 12);       // D, E flat, G, A, B flat
  [[ENDS[0], [0]], [ENDS[2], [7]], [17, [5, 12]], [19.3, [13]], [ENDS[4], [8]], [ENDS[6], [-5]], [25.4, [0, 7]], [26.1, [12]], [27.6, [19]]].forEach(([at, notes], i) => notes.forEach((k, j) => pluck(at + .02 + j * .16, scale(k), .34, (i % 2 ? .25 : -.25))));
  // A garden outside: hardly any wind, and one bird.
  for (const side of [0, 1]) { let a = 0, b = 0; for (let i = 0; i < long; i++) { a += (hiss() - a) * .035; b += (a - b) * .2; dry[side][i] += (a - b) * .035 * (1 + .5 * Math.sin(i / rate * .8 + side)); } }
  for (const at of [.25, 11.95, 12.35, 20.2, 20.55, 28.3]) add(at, .22, -.75, (t) => .016 * Math.sin(Math.PI * t / .22) ** 2 * Math.sin(tau * (3300 * t + 260 * Math.sin(tau * 5 * t) / 5 + 1500 * t * t)));
  // A small room of paper and straw.
  const out = audio.createBuffer(2, long, rate);
  dry.forEach((d, side) => {
    const wet = new Float32Array(long);
    for (const ms of [23.1, 29.3, 34.7, 41.9]) { const size = Math.round((ms + side * 1.3) * rate / 1000), line = new Float32Array(size); let soft_ = 0; for (let i = 0; i < long; i++) { const at = i % size, v = line[at]; soft_ += (v - soft_) * .30; line[at] = d[i] + soft_ * .70; wet[i] += v * .25; } }
    const o = out.getChannelData(side); for (let i = 0; i < long; i++) o[i] = Math.tanh((d[i] + wet[i] * .30) * 1.5) * Math.min(1, (long - i) / rate / .5);
  });
  const play = audio.createBufferSource(); play.buffer = out; play.connect(audio.destination); play.start(0);
});
