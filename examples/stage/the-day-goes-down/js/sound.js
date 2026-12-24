// ---- The sound goes down for ever too, and ends where it began ----
// Every note is the same note in eight octaves at once, the middle ones loudest (Roger Shepard's scale).
// An octave lower is then the same sound, and two phrases of eight notes each go down one octave.
stage.score((audio) => {
  const rate = audio.sampleRate, long = Math.round(N * BEAT * rate), dry = [new Float32Array(long), new Float32Array(long)];
  // All of it is written round and round into one ring, so that what rings on at the end is heard at the start.
  const add = (from, seconds, pan, wave) => { const start = Math.round(from * rate), left = Math.cos((pan + 1) * Math.PI / 4), right = Math.sin((pan + 1) * Math.PI / 4); for (let i = 0; i < seconds * rate; i++) { const v = wave(i / rate), at = (((start + i) % long) + long) % long; dry[0][at] += v * left; dry[1][at] += v * right; } };
  const DOWN = [12, 11, 9, 8, 7, 5, 4, 2, 12, 10, 8, 7, 5, 3, 2, 1], loud = (hz) => Math.exp(-((Math.log2(hz / 330) / 1.5) ** 2));
  DOWN.forEach((note, k) => {
    const [x, y] = middle(k), pan = clamp((y - x + 3) / 9, -.7, .7);
    for (let octave = 0; octave < 8; octave++) { const hz = 16.35 * 2 ** (octave + note / 12), v = loud(hz); if (v < .004) continue;
      add(k * BEAT, 2.2, pan, (t) => v * .17 * Math.min(1, t * 400) * (Math.exp(-t * (2.2 + hz / 500)) * Math.sin(2 * Math.PI * hz * t) + .22 * Math.exp(-t * (14 + hz / 150)) * Math.sin(2 * Math.PI * hz * 3.93 * t))); }
    let n = k * 977 + 1, low = 0; add(k * BEAT, .12, pan, (t) => { n = Math.imul(n, 1103515245) + 12345 | 0; low += (n / 2147483648 - low) * .16; return low * .5 * Math.exp(-t * 60) + .22 * Math.sin(2 * Math.PI * (95 - 260 * t) * t) * Math.exp(-t * 34); });
  });
  // Under it one long tone that slides down two octaves in a round. It joins itself during the first second.
  for (const side of [-.6, .6]) { const phase = new Float64Array(8); add(0, N * BEAT + 1, side, (t) => { let v = 0; for (let o = 0; o < 8; o++) { const hz = 16.35 * 2 ** (((o + 1 - t / BEAT / 8) % 8 + 8) % 8) * (1 + side * .003); phase[o] += hz / rate; v += loud(hz * 1.6) * Math.sin(2 * Math.PI * phase[o]); } return v * .028 * Math.sqrt(Math.min(1, t) * Math.min(1, N * BEAT + 1 - t)); }); }
  // Crickets while the sun is down.
  for (const [hz, pan, each] of [[4150, -.7, .42], [4630, .6, .53]]) for (let t = 5.2 * BEAT; t < 10.4 * BEAT; t += each) { const far = Math.sin(Math.PI * (t / BEAT - 5) / 5.6); for (let p = 0; p < 3; p++) add(t + p * .045, .035, pan, (s) => .013 * far * Math.sin(Math.PI * s / .035) * Math.sin(2 * Math.PI * hz * s)); }
  // A courtyard of plaster: echoes that go round the ring three times, until the start knows of the end.
  const out = audio.createBuffer(2, long, rate);
  dry.forEach((d, side) => {
    const wet = new Float32Array(long);
    for (const ms of [41.3, 47.9, 53.7, 61.1]) { const size = Math.round((ms + side * 1.7) * rate / 1000), line = new Float32Array(size); let soft = 0; for (let i = 0; i < long * 3; i++) { const at = i % size, v = line[at]; soft += (v - soft) * .42; line[at] = d[i % long] + soft * .83; if (i >= long * 2) wet[i % long] += v * .25; } }
    for (const ms of [5.3, 1.9]) { const size = Math.round(ms * rate / 1000), line = new Float32Array(size); for (let i = 0; i < long * 2; i++) { const at = i % size, v = line[at], x = wet[i % long] + v * .6; line[at] = x; if (i >= long) wet[i % long] = v - x * .6; } }
    const o = out.getChannelData(side); for (let i = 0; i < long; i++) o[i] = Math.tanh((d[i] + wet[i] * .34) * 1.15);
  });
  const play = audio.createBufferSource(); play.buffer = out; play.loop = true; play.connect(audio.destination); play.start(0);
});
