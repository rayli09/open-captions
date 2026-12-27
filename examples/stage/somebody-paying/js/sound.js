// ---------------------------------------------------------------- the sound

// Every speck that pays gives one short tone, as the machine on a counter does. They are the melody of a fast track, 144 beats a minute; one is wrong.
// Everything is written straight into two arrays, sample by sample, and then played in a room.
stage.score(async (audio) => {
  const RATE = audio.sampleRate, long = Math.ceil(T.end * RATE), sound = audio.createBuffer(2, long, RATE), L = sound.getChannelData(0), R = sound.getChannelData(1), TAU = Math.PI * 2;
  let last = 5; const random = () => (last = last * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // add(start, seconds, pan, f): f(seconds since the start) gives the sound.
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), b = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < b; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const beep = (t, n, loud, pan = 0, seconds = .09) => { const f = hz(n) * TAU, tail = seconds * 1.6; add(t, tail, pan, (s) => 1.55 * loud * Math.min(1, s * 500) * (s < seconds ? 1 : Math.max(0, 1 - (s - seconds) / (tail - seconds))) * (Math.sin(f * s) + .16 * Math.sin(3 * f * s)) * Math.exp(-s * 9)); };
  const grain = (t, loud, pan, bright = .5) => { let low = 0; add(t, .006 + random() * .012, pan, (s) => { low += (random() * 2 - 1 - low) * bright; return low * loud * Math.exp(-s * 420); }); };
  // Moving air: noise under a curve, darker or brighter over time.
  const air = (t, seconds, loud, bright, pan = 0) => { let a = 0, b = 0; add(t, seconds, pan, (s) => { const p = s / seconds, k = bright(p); a += (random() * 2 - 1 - a) * k; b += (a - b) * k; return (b - .0) * loud(p) / Math.sqrt(k); }); };
  const hum = (t, seconds, n, loud, wide = .06) => { for (const [d, pan] of [[-wide, -.5], [wide, .5]]) { const f = hz(n + d) * TAU; add(t, seconds, pan, (s) => { const p = s / seconds; return .5 * loud(p) * (Math.sin(f * s) + .5 * Math.sin(2 * f * s + 1) + .16 * Math.sin(3 * f * s)); }); } };
  const thump = (t, loud, from = 120, to = 34, seconds = 1.1) => { let turn = 0; add(t, seconds, 0, (s) => { turn += TAU * (to + (from - to) * Math.exp(-s * 16)) / RATE; return Math.sin(turn) * loud * Math.exp(-s * 4.2) * Math.min(1, s * 900); }); };
  const BEAT = 10 / 24, S = BEAT / 4, at = (beat) => beat * BEAT, DARK = [62, 65, 69, 72, 74, 77, 81, 84], LIGHT = [62, 66, 69, 73, 74, 78, 81, 85];
  const kick = (t, loud = .62) => { thump(t, loud, 210, 47, .34); grain(t, loud * .7, 0, .7); };
  const hat = (t, loud, seconds = .03, pan = .2) => { let a = 0; add(t, seconds * 3, pan, (s) => { const n = random() * 2 - 1; a += (n - a) * .55; return (n - a) * loud * Math.exp(-s / seconds); }); };
  const clap = (t, loud) => { let a = 0, b = 0; add(t, .22, -.05, (s) => { const n = random() * 2 - 1; a += (n - a) * .42; b += (a - b) * .08; return (a - b) * loud * (Math.exp(-s * 22) + .8 * Math.exp(-((s % .011) * 260)) * (s < .033 ? 1 : 0)); }); add(t, .09, 0, (s) => Math.sin(TAU * 190 * s) * loud * .35 * Math.exp(-s * 45)); };
  // The bass: two saws a little apart, pressed until they growl, and a lid that opens and shuts with the beat.
  const bass = (t, seconds, n, loud, open = .12) => { const f = hz(n); let a = 0, b = 0; add(t, seconds, 0, (s) => { const p = s / seconds, saw = ((f * s) % 1) + ((f * 1.012 * s + .3) % 1) - 1, k = open * (.25 + Math.exp(-s * 9)); a += (Math.tanh(saw * 2.4) - a) * k; b += (a - b) * k; return (b * .8 + .55 * Math.sin(TAU * f * s)) * loud * Math.min(1, s * 300) * Math.min(1, (1 - p) * 12); }); };
  const dusty = (from, till, many, loud, shape = (p) => p) => { for (let i = 0; i < many; i++) grain(from + shape(random()) * (till - from), loud * (.2 + random() ** 3), random() * 1.8 - .9, .2 + random() * .7); };
  // A bar and a half of tones that never quite repeats: sixteen steps, and where the accents fall.
  const RUN = [0, 4, 2, 5, 0, 6, 3, 4, 1, 4, 2, 7, 0, 5, 3, 6], tones = (from, till, notes, loud, up = 0) => { for (let i = Math.round(from * 4); i < till * 4; i++) if (RUN[i % 16] !== 3) beep(i * S, notes[RUN[i % 16]] + up, loud * (i % 4 === 2 ? 1.25 : i % 4 ? .7 : 1), (i % 5) / 2.5 - .8, .055); };
  const drums = (from, till, { four = false, claps = true, fine = .10 } = {}) => { for (let i = Math.round(from * 4); i < till * 4; i++) { const k = i % 16, t = i * S; if (four ? k % 4 === 0 : k === 0 || k === 6 || k === 10) kick(t); if (claps && k % 8 === 4) clap(t, .42); hat(t, fine * (k % 4 === 2 ? 1.5 : .65), k % 4 === 2 ? .05 : .018, k % 2 ? .35 : -.25); if (k === 7 || k === 15) clap(t, .09); } };

  // Beat 0, the cloud: it is on at once.
  kick(0, .8); air(0, 1.6, (p) => .42 * Math.exp(-p * 4), (p) => .35 * Math.exp(-p * 3) + .03); tones(0, 5, DARK, .10); drums(1, 5, { four: true, claps: false, fine: .07 }); for (let i = 0; i < 5; i++) bass(at(i) + S * 2, S * 1.7, 38, .30, .05); dusty(0, T.threads, 900, .11);
  // 5, the threads: the whole band.
  kick(T.threads, .8); tones(5, 9, DARK, .10); tones(5, 9, DARK, .035, 12); drums(5, 9, {}); for (const [b, n, long] of [[5, 38, .7], [5.75, 38, .4], [6.5, 41, .4], [7, 36, .7], [7.75, 36, .4], [8.5, 43, .4]]) bass(at(b), at(long), n, .34, .10);
  // 9, the plume: everything goes up and in, and the steps get shorter until there is nothing.
  const PULL = F(163) - T.plume; kick(T.plume, .8); for (let i = 0; i < 7; i++) { kick(at(9 + i), .5); bass(at(9 + i) + S * 2, S * 1.8, 38 + i, .26, .05 + i * .022); } for (let t = 0, i = 0; t < PULL; i++) { const p = t / PULL; clap(T.plume + t, .05 + .22 * p * p); beep(T.plume + t, DARK[i % 8] + Math.round(p * 14), .06 + .05 * p, Math.sin(i * 1.7) * (1 - p), .05); t += p < .35 ? S * 2 : p < .75 ? S : S / 2; }
  air(T.plume, PULL, (p) => .06 + .62 * p ** 2.2, (p) => .03 + .5 * p ** 2); { let turn = 0; add(T.plume, PULL, 0, (s) => { const p = s / PULL; turn += TAU * 55 * 2 ** (p * p * 3.4) / RATE; return (Math.sin(turn) + .3 * Math.sin(3 * turn)) * .17 * p; }); }
  // 16.5, the one. Its tone is almost right.
  for (const [f, loud] of [[165, .24], [170, .20]]) { beep(F(f), 74, loud, 0, .13); beep(F(f), 75.1, loud * .85, 0, .13); }
  // 18, the picture turns over; half a beat later the point goes off, and runs up to the cut.
  kick(T.turn, .8); kick(F(185), .9); air(F(185), 1.1, (p) => .7 * Math.exp(-p * 4), (p) => .5 * Math.exp(-p * 3) + .02); for (let i = 0; i < 6; i++) clap(F(185) + S * (i + .5), .08 + i * .035); air(F(190), F(10), (p) => .5 * p ** 2, (p) => .1 + .5 * p); dusty(F(185), T.streams, 900, .25);
  // 20, the thief: hard, four on the floor.
  air(T.streams, 1.6, (p) => .6 * Math.exp(-p * 5), (p) => .6 * Math.exp(-p * 2.5) + .02); thump(T.streams, .5, 120, 30, 1.2); drums(20, 32.5, { four: true, fine: .13 }); const LINE = [38, 38, 50, 38, 38, 41, 38, 50, 36, 36, 48, 36, 43, 43, 41, 36]; for (let i = 80; i < 130; i++) if (i % 4) bass(i * S, S * .92, LINE[(i >> 1) % 16], .36, .10 + .09 * Math.sin((i - 80) / 50 * Math.PI)); tones(20, 32.5, DARK, .075, 12); for (let i = 20; i < 32; i += 1) if (i % 4 === 3) { beep(at(i + .5), 86, .10, .5, .05); beep(at(i + .5), 87.1, .09, .5, .05); }
  kick(T.rivers, .85); air(T.rivers, 1, (p) => .4 * Math.exp(-p * 5), (p) => .5 * Math.exp(-p * 3) + .02); for (const f of [290, 310]) { kick(F(f), .85); clap(F(f), .3); } air(T.card - .35, .4, (p) => .4 * p ** 2, (p) => .1 + .4 * p);
  // 33, the press: the band is cut off, and sixty-one tones run up the scale.
  grain(T.press - .05, .9, .25, .8); thump(T.press, .8, 150, 36, 1.3); for (let i = 0; i < HELD; i++) beep(T.press + i / 48, LIGHT[i % 8] + 12 * Math.floor(i / 24), .045 + .001 * i, (i % 13) / 6.5 - 1, .035); air(T.press, 1.4, (p) => .4 * Math.exp(-p * 4), (p) => .3 * (1 - p) + .015);
  thump(F(352), .5, 120, 40, .8); clap(F(352), .3);
  // 35, everybody sleeps, and it still moves: the same tones, now in the light.
  const pad = (from, till, notes, loud) => { for (const n of notes) hum(at(from), at(till - from), n, (p) => loud * Math.min(1, p * 9) * Math.min(1, (1 - p) * 7)); }; pad(35, 38, [50, 57, 62, 66, 69], .045); tones(35, 38, LIGHT, .085); drums(35, 37.5, { claps: false, fine: .06 }); bass(at(35), at(1.4), 43, .28, .05); bass(at(36.5), at(1.4), 45, .28, .05); air(at(37), at(1), (p) => .45 * p ** 2, (p) => .05 + .5 * p);
  // 38, the name.
  kick(T.name, .9); thump(T.name, .4, 110, 37, 1.4); air(T.name, 1.5, (p) => .5 * Math.exp(-p * 4), (p) => .5 * Math.exp(-p * 3) + .02); pad(38, 44, [50, 57, 62, 66, 69, 74], .045); tones(38, 42.75, LIGHT, .09); tones(38, 42.75, LIGHT, .035, 12); drums(38, 42, { four: true, fine: .10 }); for (let i = 0; i < 16; i++) if (i % 4) bass(at(38) + i * S, S * .92, [38, 38, 43, 45][i >> 2], .32, .10); kick(at(42), .9); thump(at(42), .3, 90, 37, 1); beep(at(43), 81, .17, 0, .11); beep(at(43.25), 86, .13, .1, .11);

  const soft = audio.createWaveShaper(), trim = audio.createGain(), source = audio.createBufferSource(), out = audio.createGain(), room = audio.createConvolver(), wet = audio.createGain(), dry = audio.createGain(), lid = audio.createDynamicsCompressor(), tail = audio.createBuffer(2, RATE * 2, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (random() * 2 - 1 - v) * (.5 * Math.exp(-i / RATE * 2) + .05); d[i] = v * Math.exp(-i / RATE * 3.2) * .10; } }
  room.buffer = tail; source.buffer = sound; out.gain.value = .95; wet.gain.value = .55; dry.gain.value = .9; lid.threshold.value = -11; lid.ratio.value = 16; lid.attack.value = .002; lid.release.value = .14;
  // The room is gone while the one is alone on the page.
  wet.gain.setValueAtTime(.55, F(160)); wet.gain.linearRampToValueAtTime(.0, F(164)); wet.gain.setValueAtTime(0, T.turn - .05); wet.gain.linearRampToValueAtTime(.6, T.turn + .1);
  source.connect(dry).connect(out); source.connect(room).connect(wet).connect(out); soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, y = Math.abs(x) * 2; return Math.sign(x) * (y < .6 ? y : .6 + .24 * Math.tanh((y - .6) / .24)); }); trim.gain.value = .56; out.connect(lid).connect(trim).connect(soft).connect(audio.destination); source.start(0);
});
