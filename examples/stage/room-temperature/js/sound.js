// ---------------------------------------------------------------- the sound
// A fridge, somebody who mumbles, and then a country band at 131 beats a minute, with every cut on a beat.
// All but the band is written straight into two arrays, sample by sample, and then played in a small room.
stage.score(async (audio) => {
  const [band, radio] = await Promise.all(["band", "radio"].map(async (n) => audio.decodeAudioData(await (await fetch(`assets/sounds/${n}.mp3`)).arrayBuffer())));
  const RATE = audio.sampleRate, long = Math.ceil(END * RATE), sound = audio.createBuffer(2, long, RATE), L = sound.getChannelData(0), R = sound.getChannelData(1), TAU = Math.PI * 2;
  let last = 5; const random = () => (last = last * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // add(start, seconds, pan, f): f(seconds since the start) gives the sound.
  function add(t, seconds, pan, f) { const a = Math.max(0, Math.floor(t * RATE)), b = Math.min(long, Math.floor((t + seconds) * RATE)), l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let i = a; i < b; i++) { const v = f(i / RATE - t); L[i] += v * l; R[i] += v * r; } }
  const beep = (t, n, loud, pan = 0, seconds = .09) => { const f = hz(n) * TAU, tail = seconds * 1.6; add(t, tail, pan, (s) => 1.55 * loud * Math.min(1, s * 500) * (s < seconds ? 1 : Math.max(0, 1 - (s - seconds) / (tail - seconds))) * (Math.sin(f * s) + .16 * Math.sin(3 * f * s)) * Math.exp(-s * 9)); };
  const grain = (t, loud, pan, bright = .5) => { let low = 0; add(t, .006 + random() * .012, pan, (s) => { low += (random() * 2 - 1 - low) * bright; return low * loud * Math.exp(-s * 420); }); };
  // Moving air: noise under a curve, darker or brighter over time.
  const air = (t, seconds, loud, bright, pan = 0) => { let a = 0, b = 0; add(t, seconds, pan, (s) => { const p = s / seconds, k = bright(p); a += (random() * 2 - 1 - a) * k; b += (a - b) * k; return (b - .0) * loud(p) / Math.sqrt(k); }); };
  const hum = (t, seconds, n, loud, wide = .06) => { for (const [d, pan] of [[-wide, -.5], [wide, .5]]) { const f = hz(n + d) * TAU; add(t, seconds, pan, (s) => { const p = s / seconds; return .5 * loud(p) * (Math.sin(f * s) + .5 * Math.sin(2 * f * s + 1) + .16 * Math.sin(3 * f * s)); }); } };
  const thump = (t, loud, from = 120, to = 34, seconds = 1.1) => { let turn = 0; add(t, seconds, 0, (s) => { turn += TAU * (to + (from - to) * Math.exp(-s * 16)) / RATE; return Math.sin(turn) * loud * Math.exp(-s * 4.2) * Math.min(1, s * 900); }); };
  const S = BEAT / 4, at = (beat) => DROP + beat * BEAT; // beats are counted from the first fast shot
  const kick = (t, loud = .62) => { thump(t, loud, 210, 47, .34); grain(t, loud * .7, 0, .7); };
  const hat = (t, loud, seconds = .03, pan = .2) => { let a = 0; add(t, seconds * 3, pan, (s) => { const n = random() * 2 - 1; a += (n - a) * .55; return (n - a) * loud * Math.exp(-s / seconds); }); };
  const clap = (t, loud) => { let a = 0, b = 0; add(t, .22, -.05, (s) => { const n = random() * 2 - 1; a += (n - a) * .42; b += (a - b) * .08; return (a - b) * loud * (Math.exp(-s * 22) + .8 * Math.exp(-((s % .011) * 260)) * (s < .033 ? 1 : 0)); }); add(t, .09, 0, (s) => Math.sin(TAU * 190 * s) * loud * .35 * Math.exp(-s * 45)); };
  // The voice: a buzz through two throats that move, one vowel to a syllable. Nobody can say what it says, and everybody knows.
  const VOWEL = { a: [800, 1250], e: [480, 1900], i: [320, 2400], o: [480, 850], u: [340, 700] };
  const say = (t, sounds, { high = 215, loud = .55, pace = .15, down = .75 } = {}) => { const n = sounds.length, seconds = n * pace; let turn = 0, a1 = 0, a2 = 0, b1 = 0, b2 = 0, high_ = 0; const pole = (f, wide) => [2 * Math.exp(-Math.PI * wide / RATE) * Math.cos(TAU * f / RATE), -Math.exp(-2 * Math.PI * wide / RATE)]; add(t, seconds + .05, 0, (s) => { const k = Math.max(0, Math.min(n - 1, Math.floor(s / pace))), q = s / pace - k, from = VOWEL[sounds[Math.max(0, k - 1)]], to = VOWEL[sounds[k]], m = Math.min(1, q * 4), f1 = mix(from[0], to[0], m), f2 = mix(from[1], to[1], m); turn += high * mix(1.12, down, s / seconds) * (1 + .06 * Math.sin(k * 2.3) + .012 * Math.sin(s * 38)) / RATE; const x = Math.exp(-(turn % 1) * 7) - .14 + (random() - .5) * .05, open = Math.sin(Math.PI * clamp(q)) ** .5 * (s < seconds ? 1 : 0); const [p, r] = pole(f1, 90), [u, v] = pole(f2, 130), y = x * .05 + p * a1 + r * a2, z = x * .035 + u * b1 + v * b2; a2 = a1; a1 = y; b2 = b1; b1 = z; const v_ = y + z * .8; high_ = Math.max(high_ * .9996, Math.abs(v_), 1e-4); return v_ / high_ * open * loud * .62; }); };
  const stab = (t, notes, loud, seconds = .16) => notes.forEach((n, i) => { const f = hz(n); let low = 0; add(t, seconds * 1.8, (i % 3) * .5 - .5, (s) => { const x = ((f * s) % 1) + ((f * 1.007 * s + .4) % 1) - 1; low += (x - low) * (.10 + .35 * Math.exp(-s * 18)); return low * loud * Math.min(1, s * 300) * (s < seconds ? 1 : Math.max(0, 1 - (s - seconds) / (seconds * .8))); }); });
  const plop = (t, loud = .3, from = 300, to = 900, pan = 0) => { let turn = 0; add(t, .09, pan, (s) => { turn += TAU * mix(from, to, (s / .09) ** 2) / RATE; return Math.sin(turn) * loud * Math.sin(Math.PI * s / .09); }); };
  const swish = (t, seconds, loud, pan = 0) => air(t, seconds, (p) => loud * Math.sin(Math.PI * p) ** 2, (p) => .15 + .5 * p, pan);

  // The fridge: it hums, the door sticks, and then there is light.
  hum(0, 11.55, 35, (p) => .035 * Math.min(1, p * 20)); hum(0, 11.55, 47.1, (p) => .012); air(0, 11.55, () => .018, () => .06); grain(.22, 1, 0, .4); thump(.24, .5, 130, 55, .25); swish(.24, .5, .35, .3); for (const [t, n] of [[1.05, 1], [1.35, .8], [1.65, .6]]) { thump(t, .22 * n, 150, 90, .09); plop(t, .10 * n, 240, 180); }
  say(2.25, "aiuo", { pace: .19 }); plop(2.25, .12, 500, 1100); say(4.15, "aiuueu", { pace: .16, down: .62 }); say(7.05, "ouai", { pace: .16, down: 1.35 });
  // BUTTER. The knife, the slice, and what he thinks of it.
  const cut = SLICE; say(cut, "ue", { high: 330, loud: .95, pace: .22, down: 1.2 }); kick(cut, .8); stab(cut, [53, 57, 60, 65, 72], .13, .3); swish(cut + .38, .26, .7, -.3); { let a = 0; add(cut + .62, .5, -.2, (s) => { const n = random() * 2 - 1; a += (n - a) * .7; return (n - a) * .20 * Math.exp(-s * 14) + .09 * Math.sin(TAU * 3150 * s) * Math.exp(-s * 9) + .06 * Math.sin(TAU * 4710 * s) * Math.exp(-s * 12); }); } thump(cut + .64, .6, 200, 60, .3); thump(cut + 1.42, .8, 110, 38, .5); plop(cut + 1.44, .2, 200, 120); say(10.4, "u", { high: 190, pace: .34, down: .6, loud: .7 });
  // The lamp goes out, he runs a little, and up it goes.
  grain(11.53, 1.2, .2, .9); thump(11.55, .4, 90, 40, .6); for (let i = 0; i < 3; i++) plop(11.8 + i * .22, .10, 420 - i * 60, 700); plop(12.57, .35, 200, 800);

  // The band is a country fiddle tune, already cut to the film in `assets`: 80 beats, two of silence, 14 more, and its own ending.
  const LAST = 107, starts = []; { let n = 0; for (const [long] of SHOTS) { starts.push(n); n += long; } }
  // Every cut has its own small noise, so that eye and ear are told at once.
  starts.forEach((b, i) => { const t = at(b); if (i % 3 === 0) plop(t, .22, 260, 1000, .3); else if (i % 3 === 1) swish(t - .09, .2, .4, -.4); else plop(t, .22, 900, 240, -.3); });
  thump(DROP, .7, 150, 36, .9); air(DROP, 1.2, (p) => .5 * Math.exp(-p * 4), (p) => .5 * Math.exp(-p * 3) + .02);
  plop(at(5) + .30, .4, 700, 160); thump(at(5) + .30, .4, 160, 60, .2); for (let i = 0; i < 40; i++) plop(at(10) + i * .032, .05 + i * .002, 300 + i * 22, 500 + i * 30, (i % 9) / 4.5 - 1); for (let i = 0; i < 11; i++) thump(at(13) + (1.45 + i * .22) * BEAT, .14, 260, 90, .1); for (let i = 0; i < 28; i++) plop(at(28) + (.6 + i * .093) * BEAT, .08, 500, 1300, (i % 7) / 3.5 - 1);
  grain(at(36) + .02, 1, .5, .9); grain(at(38), 1.4, 0, .9); for (let i = 0; i < 16; i++) grain(at(69) + i / 26, .35, (i % 3) * .2, .8); for (let i = 0; i < 4; i++) beep(at(69) + (1.6 + i * .5) * BEAT, 77 + i * 3 - (i === 3 ? 1 : 0), .12, 0, .06);
  // Hold on: one tick, one breath, and the answer is a word in butter.
  hat(at(80), .3, .03); hat(at(81), .3, .03); say(at(80) + .02, "oo", { high: 170, pace: .26, loud: .7 }); swish(at(81), BEAT, .5); say(at(82), "ee", { high: 250, pace: .2, loud: .9, down: 1.3 }); thump(at(82), .7, 150, 36, .9);
  // The knife on the toast, and the name.
  for (const [b, n] of [[96, 1], [97, 1.1], [98, 1]]) { let a = 0; add(at(b), .26, b - 97, (s) => { const x = random() * 2 - 1; a += (x - a) * .4; return (x - a) * .16 * n * Math.sin(Math.PI * s / .26); }); }
  thump(at(101), .5, 130, 36, 1.2); plop(at(104), .25, 300, 900); say(at(105.5), "u", { high: 200, pace: .3, loud: .4, down: .7 });

  const soft = audio.createWaveShaper(), trim = audio.createGain(), source = audio.createBufferSource(), out = audio.createGain(), room = audio.createConvolver(), wet = audio.createGain(), dry = audio.createGain(), lid = audio.createDynamicsCompressor(), tail = audio.createBuffer(2, RATE * 2, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (random() * 2 - 1 - v) * (.5 * Math.exp(-i / RATE * 2) + .05); d[i] = v * Math.exp(-i / RATE * 3.2) * .10; } }
  room.buffer = tail; source.buffer = sound; out.gain.value = .95; wet.gain.value = .55; dry.gain.value = .9; lid.threshold.value = -11; lid.ratio.value = 16; lid.attack.value = .002; lid.release.value = .14;
  source.connect(dry).connect(out); source.connect(room).connect(wet).connect(out); soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, y = Math.abs(x) * 2; return Math.sign(x) * (y < .6 ? y : .6 + .24 * Math.tanh((y - .6) / .24)); }); trim.gain.value = .56; out.connect(lid).connect(trim).connect(soft).connect(audio.destination); source.start(0);
  // The tune first comes out of a radio somewhere behind the door, and stops with the knife.
  const play = (buffer, t, loud, end) => { const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = buffer; g.gain.value = loud; if (end) { g.gain.setValueAtTime(loud, end); g.gain.linearRampToValueAtTime(0, end + .03); } s.connect(g).connect(lid); s.start(t); }; play(radio, .30, .30, SLICE + .62); play(band, DROP - .2393, 1.15);
});
