// ---- The sound, from the same table. ----
stage.score((audio) => {
  const RATE = audio.sampleRate, long = Math.ceil(RATE * stage.duration), mixed = audio.createBuffer(2, long, RATE), L = mixed.getChannelData(0), Q = mixed.getChannelData(1);
  let seed = 11; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1, hz = (n) => 440 * 2 ** ((n - 69) / 12), tone = (f, t, fall) => Math.sin(TAU * f * t) * Math.exp(-t / fall);
  // Each takes a pitch and gives [length in seconds, wave].
  const KIT = {
    wood: (f) => [.5, (t) => tone(f, t, .11) + .3 * tone(f * 3.93, t, .03) + .12 * tone(f * 9.2, t, .012)],                                            // the disc: a bar of a marimba
    box: (f) => { let low = 0; return [.3, (t) => { low += (any() - low) * .22; return .9 * tone(f * .5 * (1 + .5 * Math.exp(-t / .012)), t, .055) + 1.1 * low * Math.exp(-t / .022); }]; },   // the square: cardboard
    rubber: (f) => { let a = 0; return [.32, (t) => { a += TAU * f * .75 * (1 + 1.1 * Math.min(1, t / .16)) / RATE; return .75 * (Math.sin(a) + .25 * Math.sin(2 * a)) * Math.exp(-t / .075); }]; },
    paper: () => { let a = 0, c = 0; return [.26, (t) => { const n = any(); a += (n - a) * .55; c += (n - c) * .12; return .55 * (a - c) * Math.sin(Math.PI * Math.min(1, t / .26)) ** 1.4; }]; },
    breath: () => { let a = 0, c = 0; return [.8, (t) => { const n = any(), p = t / .8; a += (n - a) * (.16 - .09 * p); c += (n - c) * .02; return .9 * (a - c) * Math.sin(Math.PI * Math.min(1, p) ** .6) ** 1.5; }]; },
    tap: (f) => [.12, (t) => .55 * tone(f * 2, t, .02) + .25 * any() * Math.exp(-t / .003)],
    chime: (f) => [.7, (t) => .4 * tone(f * 2, t, .16) + .2 * tone(f * 5.4, t, .06)],
  };
  const play = (kind, beat, note, loud, side = 0) => { const [len, wave] = KIT[kind](hz(note)), from = Math.round(beat * BEAT * RATE), n = Math.floor(len * RATE); if (from < 0) return;
    for (let i = 0; i < n && from + i < long; i++) { const t = i / RATE, v = wave(t) * loud * Math.min(1, t / .0012) * Math.min(1, (len - t) / .01); L[from + i] += v * Math.min(1, 1 - side); Q[from + i] += v * Math.min(1, 1 + side); } };
  const FIVE = [0, 2, 4, 7, 9], step = (n) => 50 + 12 * Math.floor(n / 5) + FIVE[((n % 5) + 5) % 5];                                                    // five notes on D: whatever falls together, agrees
  // One verb at a time: each has its own place in a slow tune, and climbs from there with every sound.
  const TUNE = [5, 5, 7, 8, 6, 5, 7, 5, 8, 8, 7, 9, 6, 8, 9, 7, 10];
  CUTS.forEach(({ verb, a, from, to }, i) => { let n = 0; for (const [kind, times] of Object.entries(verb.sound)) for (const at of times) { const b = from + at - a; if (at >= a - .01 && b < to - .03) play(kind, b, step(TUNE[i] + (kind === "wood" ? n++ % 3 : 0)), kind === "breath" ? .5 : .62, .12 * (kind === "box" ? 1 : -1)); } });
  // Forty at once: each cell keeps to its own first sound, lower on the left and higher on the right, on the nearest quarter of a beat.
  CELLS.forEach(({ row, col, lag }, i) => { const v = VERBS[i], [kind, times] = Object.entries(v.sound).find(([k]) => !["paper", "breath"].includes(k)) || Object.entries(v.sound)[0], near = Math.max(Math.abs(row - 3), Math.abs(col - 3)) === 2, stop = HOME + lag;
    for (let start = stop - v.beats; start > PULL - 4; start -= v.beats) { const b = Math.round((start + times[0]) * 4) / 4; if (b < (near ? PULL : SECOND) + .25 || b > stop) continue; play(kind, b, step(col + (row < 3 ? 7 : 2)), near ? .28 : .22, (col - 3) / 4); } });
  // Under them the disc in the middle, waiting: one low note every other beat.
  for (let b = PULL + .54, n = 0; b < HOME; b += 2, n++) play("wood", b, [38, 45, 43, 45][n % 4], .4);
  // It arrives.
  for (const [kind, times] of Object.entries(ARRIVES.sound)) times.forEach((at, i) => play(kind, IN + at, step(5 + i * 2), .55, kind === "box" ? .5 - .3 * i : 0));
  [38, 50, 57, 62, 66].forEach((n, i) => play("wood", IN + LANDS + .008 * i, n, [.4, .32, .24, .21, .18][i])); play("box", IN + LANDS, 50, .34); play("tap", IN + LANDS + .02, 74, .3, -.2);
  play("paper", IN + ALSO, 0, .5); play("wood", IN + ALSO + .1, 45, .4); play("tap", IN + ALSO + .85, 81, .55, .5); play("chime", IN + ALSO + .85, 74, .16, .4); play("paper", IN + BACK + .05, 0, .28);
  const src = audio.createBufferSource(), room = audio.createConvolver(), wet = audio.createGain(), limit = audio.createDynamicsCompressor(), full = audio.createGain(), tail = audio.createBuffer(2, RATE * .5, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() - low) * .35; d[i] = low * Math.exp(-i / RATE / .08) * .3; } }
  room.buffer = tail; wet.gain.value = .3; limit.threshold.value = -20; limit.ratio.value = 5; limit.attack.value = .002; limit.release.value = .1; full.gain.value = .78;
  src.buffer = mixed; src.connect(limit); src.connect(room).connect(wet).connect(limit).connect(full).connect(audio.destination); src.start(0);
});
