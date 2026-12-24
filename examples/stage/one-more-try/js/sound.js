// ---- The sound: a small sound chip, played by the same run of the game ----
stage.score((sound) => {
  const sec = (f) => f / 60, on = (beat) => sec(at(beat)), hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const out = sound.createDynamicsCompressor(), room = sound.createConvolver(), wet = sound.createGain(), full = sound.createGain();
  out.threshold.value = -24; out.ratio.value = 5; out.attack.value = .003; out.release.value = .15; full.gain.value = 1.3;
  const lid = sound.createDynamicsCompressor(), trim = sound.createGain(); lid.threshold.value = -14; lid.knee.value = 4; lid.ratio.value = 20; lid.attack.value = .001; lid.release.value = .09; trim.gain.value = 1.22;
  out.connect(full).connect(lid).connect(trim).connect(sound.destination); room.connect(wet).connect(out); wet.gain.value = .9;
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647, RATE = sound.sampleRate;
  // Noise as the old chips made it: one bit, held for a few samples.
  const crackle = (hold) => { const b = sound.createBuffer(1, RATE, RATE), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % hold === 0) v = random() > .5 ? 1 : -1; d[i] = v; } return b; };
  const FINE = crackle(5), COARSE = crackle(38);
  const tail = sound.createBuffer(2, RATE * 2.2, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += ((random() * 2 - 1) * Math.exp(-i / RATE / .55) - low) * .35; d[i] = low * .09; } } room.buffer = tail;
  const pulse = (duty) => { const re = new Float32Array(24), im = new Float32Array(24); for (let n = 1; n < 24; n++) re[n] = 2 / (n * Math.PI) * Math.sin(Math.PI * n * duty); return sound.createPeriodicWave(re, im); };
  const THIN = pulse(.125), REED = pulse(.25), ROUND = pulse(.5);
  function play(source, t, long, loud, { pan = 0, send = .12, attack = .003, hold = false, top } = {}) {
    const g = sound.createGain(), p = sound.createStereoPanner(), e = sound.createGain(); let into = g;
    if (top) { const f = sound.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = top; f.connect(g); into = f; }
    g.gain.setValueAtTime(0, Math.max(0, t)); g.gain.linearRampToValueAtTime(loud, t + attack);
    if (hold) { g.gain.setValueAtTime(loud, t + long); g.gain.linearRampToValueAtTime(0, t + long + .02); } else g.gain.setTargetAtTime(0, t + attack, long / 3);
    p.pan.value = clamp(pan, -1, 1); e.gain.value = send; source.connect(into); g.connect(p); p.connect(out); p.connect(e).connect(room);
    source.start(Math.max(0, t)); source.stop(t + long * (hold ? 1 : 2) + .06);
  }
  const tone = (t, wave, from, to = from, long = .1) => { const o = sound.createOscillator(); if (typeof wave === "string") o.type = wave; else o.setPeriodicWave(wave); o.frequency.setValueAtTime(from, Math.max(0, t)); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + long); return o; };
  const hiss = (kind) => { const n = sound.createBufferSource(); n.buffer = kind; n.loop = true; return n; };
  const note = (t, n, long, loud, wave = REED, more) => play(tone(t, wave, hz(n)), t, long, loud, { top: 5200, ...more });
  const chord = (t, notes, long, loud, wave = ROUND) => notes.forEach((n, i) => note(t + i * .012, n, long, loud, wave, { pan: (i / (notes.length - 1) - .5) * .9, send: .35, top: 3000 }));
  const kick = (t, loud = .5) => play(tone(t, "sine", 150, 46, .08), t, .16, loud, { send: .02 });
  const hat = (t, loud = .02) => play(hiss(FINE), t, .025, loud, { pan: .25, send: .02 });
  const where = (x, f) => (x - VIEW[f][0]) / 160;

  const walk = (path, start, loud) => { let was = null; path.forEach((s, k) => { const f = start + k; if (f > STOP) return; const step = Math.floor(Math.abs(s.x) / 15); if (!s.air && Math.abs(s.vx) > .3 && step !== was && was !== null) play(hiss(FINE), sec(f), .018, loud, { pan: where(s.x, f), send: .03, top: 2600 }); was = step; }); };
  // Fifths and fourths going up: the more rows there are, the higher the note.
  const LADDER = [0, 3, 5, 7, 10], rung = (n) => 38 + 12 * Math.floor(n / 5) + LADDER[n % 5];
  GAMES.forEach((g, n) => {
    const crowd = n >= 4 && n < 18, soft = crowd ? .4 : 1, end = g.path.length - 1;
    if (!crowd) walk(g.path, g.start, .06);
    if (n && !crowd) for (let i = 0; i < 3; i++) note(sec(g.start + i * 3), [62, 69, 74][i], .05, .05, THIN);
    if (g.marks.jump) play(tone(sec(g.start + g.marks.jump), REED, 190, 560, .13), sec(g.start + g.marks.jump), .17, .1 * soft, { pan: where(g.path[g.marks.jump].x, g.start + g.marks.jump) });
    // The whistle of a fall is as long as the fall, so it gets shorter with every try.
    const drop = g.marks.hang ? g.marks.hang + TRIES[n].hangs : g.path.findIndex((s) => s.y > 0), long = sec(end - drop);
    if (long > .06) play(tone(sec(g.start + drop), ROUND, 880, 880 * 2 ** (-long * 2.6), long), sec(g.start + drop), long, .05 * soft, { hold: true, send: .3, top: 2400 });
    if (g.marks.hang) for (let i = 0; i < 7; i++) note(sec(g.start + g.marks.hang + 4 + i * 8), 74 + (i % 2), .06, .05 + i * .004, THIN);
    const t = sec(g.land), big = TRIES[n].big;
    play(hiss(COARSE), t, big ? .2 : .1, crowd ? .1 : .2, { send: .3, top: 1800 }); kick(t, big ? .8 : crowd ? .45 : .62);
    note(t, rung(n), crowd ? .3 : .7, .15, REED, { send: .5 }); note(t, rung(n) + 7, crowd ? .25 : .6, .08, THIN, { send: .5 }); note(t, 38, .4, .13, "triangle");
  });
  // A pebble goes first, and says how deep it is.
  { const t = sec(GAMES[0].marks.look + 30); note(t, 86, .03, .06, THIN); note(t + .77, 79, .04, .05, THIN, { send: 1.2 }); note(t + .9, 77, .03, .025, THIN, { send: 1.2 }); }

  // The tune: a walking bass that stops whenever there is no ground.
  const bass = (from, to, roots, loud = .16) => { for (let b = from; b < to; b++) { const root = roots[Math.floor((b - from) / 4) % roots.length]; note(on(b), root, .16, loud, "triangle"); note(on(b + .5), root + 12, .09, loud * .6, "triangle"); hat(on(b + .5)); } };
  const line = (from, tune, loud = .06, wave = REED) => tune.forEach(([b, n, long = .4]) => note(on(from + b), n, long, loud, wave, { send: .3 }));
  for (const [b, n] of [[0, 62], [1, 65], [2, 69], [3, 74], [4, 72], [5, 69]]) note(on(b) + (b ? 0 : .02), n, .5, .05, ROUND, { send: .5, top: 1800 });
  play(tone(on(5.2), REED, 440, 880, .08), on(5.2), .12, .08);
  bass(6, 13, [38, 41]); line(6, [[0, 74], [1, 77], [1.5, 76], [2, 74], [3, 69], [4, 72], [5, 74], [5.5, 72], [6, 69]]);
  bass(20, 23, [38]); bass(31, 34, [38]); bass(40, 43, [36]); bass(48.0, 51, [34]);
  // Many tries, one beat each.
  for (let b = 60; b < 76; b++) { hat(on(b), .03); hat(on(b + .5), .045); const root = [38, 34, 36, 41][Math.floor((b - 60) / 4)]; for (let k = 0; k < 4; k++) note(on(b + k / 4), root + [12, 19, 24, 27][k], .09, .055, THIN, { pan: k / 2 - .75 }); note(on(b + .5), root, .14, .14, "triangle"); }
  line(76, [[0, 69], [1, 72], [2, 74], [5, 74], [6, 77], [7, 79], [10, 79], [11, 81], [12, 82]], .05);

  // The last time.
  walk(WALK, at(WALKS), .07);
  const stands = sec(WALK.on); chord(stands, [50, 57, 62, 66, 69], 1.6, .06); note(stands, 38, 1.2, .16, "triangle");
  for (let i = 1; i < WALK.length; i++) { const f = at(WALKS) + i; if (f > STOP) break; if (WALK[i - 1].y < 0 && WALK[i].y === 0) { kick(sec(f), .4); play(hiss(COARSE), sec(f), .05, .06, { top: 1200 }); } if (WALK[i - 1].y === 0 && WALK[i].y < 0 && f < WALK.leap) play(tone(sec(f), REED, 190, 330, .08), sec(f), .1, .07); }
  for (const [i, n] of [78, 81, 86].entries()) note(sec(WALK.on + 90 + i * 5), n, .3, .06, THIN, { send: .5 });
  // The camera steps back, a chord for each step, and the light runs through the old ground.
  [[110, [46, 53, 62, 65]], [111, [48, 55, 64, 67]], [112, [50, 57, 65, 69]], [113, [53, 60, 69, 72, 77]]].forEach(([b, notes]) => { kick(on(b), .55); chord(on(b), notes, b === 113 ? 3 : .5, .07); note(on(b), notes[0] - 12, .6, .16, "triangle"); });
  const TUNE = [[53, [69, 72, 77, 81]], [48, [67, 72, 76, 79]], [50, [65, 69, 74, 77]], [46, [65, 70, 74, 77]]];
  for (let b = 113; b < 128; b += .5) { const [root, notes] = TUNE[Math.floor((b - 113) / 4) % 4], k = Math.round((b - 113) * 2); note(on(b), notes[[0, 2, 1, 3, 2, 3, 1, 2][k % 8]], .35, .055, ROUND, { pan: Math.sin(k) * .6, send: .5, top: 2600 }); if ((b - 113) % 4 === 0) note(on(b), root - 12, 1.6, .17, "triangle"); if (b % 1) hat(on(b), .012); }
  PAST.forEach(([, width, rows], n) => { const t = on(RISE) + (60 + n * 108) / 5.2 / 60; for (let i = 0; i < 4; i++) play(hiss(COARSE), t + i * .05, .06, .03, { pan: -.15 - n * .16, send: .5, top: 900 }); });
  for (const b of [GOES + .5, GOES + 1, GOES + 1.5]) { kick(on(b), .45); chord(on(b), [50, 57, 62].map((n) => n + (b - GOES) * 4 - 2), .3, .06); }
  for (const i of [0, 5, 9]) play(tone(on(GOES + 3.4) + sec(i), "sine", 2300, 3100, .05), on(GOES + 3.4) + sec(i), .05, .05, { pan: .3, send: .5 });
  // Run up, and off. The picture stops where he is highest, and only the room goes on.
  const run = Math.round(WALK.leap / BEAT) - 4; bass(run, run + 4, [38], .18); for (let k = 0; k < 8; k++) note(on(run + k / 2), [62, 65, 69, 74, 69, 74, 77, 81][k], .1, .05 + k * .004, REED);
  play(tone(sec(WALK.leap), REED, 190, 760, .3), sec(WALK.leap), .36, .1);
  chord(sec(STOP), [50, 57, 66, 69, 74, 81], 2.2, .085); kick(sec(STOP), .6); note(sec(STOP), 38, 1.6, .2, "triangle");
});
