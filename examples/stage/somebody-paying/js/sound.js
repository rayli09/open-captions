// ---------------------------------------------------------------- the sound

// Every speck that pays gives one short tone, as the machine on a counter does. Thousands of them are the music; one is wrong.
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
  const NICE = [62, 66, 69, 71, 74, 78, 81, 83, 86, 90]; // D, and nothing that rubs
  const some = (from, till, many, loud, notes = NICE, up = 0) => { for (let i = 0; i < many; i++) { const p = random(), t = from + p * (till - from); beep(t, notes[Math.floor(random() ** 1.2 * notes.length)] + up, loud * (.3 + random() ** 2), random() * 1.7 - .85, .05 + random() * .06); } };
  const dusty = (from, till, many, loud, shape = (p) => p) => { for (let i = 0; i < many; i++) grain(from + shape(random()) * (till - from), loud * (.2 + random() ** 3), random() * 1.8 - .9, .2 + random() * .7); };

  // A cloud: wind, and the first few who pay.
  air(0, T.tags + 1, (p) => .20 * Math.min(1, p * 4) * (1 - p) ** .4, (p) => .03 + .05 * p, -.2); dusty(.2, T.tags + .6, 1500, .16); some(1.3, T.tags, 9, .07); hum(0, T.threads + .4, 38, (p) => .075 * Math.min(1, p * 5) * Math.min(1, (1 - p) * 8)); hum(0, T.threads + .4, 45, (p) => .035 * p);
  // In among them.
  air(T.tags - .5, 1.6, (p) => .34 * Math.sin(Math.PI * p) ** 2, (p) => .05 + .20 * p); some(T.tags, T.threads, 150, .075); some(T.tags + 1.5, T.threads, 70, .05, NICE, 12); dusty(T.tags, T.threads, 700, .10);
  // Threads: they fall into step.
  thump(T.threads, .34, 90, 40, .9); for (let i = 0; i < 30; i++) { const t = T.threads + i * .125; beep(t, NICE[(i * 3) % 8], .085, (i % 5) / 2.5 - .8, .06); if (i % 4 === 0) { beep(t, 50, .10, 0, .10); thump(t, .10, 80, 50, .25); } if (i % 2) beep(t + .0625, NICE[(i * 5) % 9] + 12, .03, .6 - (i % 4) * .4, .04); } dusty(T.threads, T.plume + .3, 1400, .12); hum(T.threads, T.plume - T.threads + .3, 43, (p) => .07 * Math.sin(Math.PI * Math.min(1, p * 1.1) ** .7)); hum(T.threads, T.plume - T.threads + .3, 50, (p) => .04 * Math.sin(Math.PI * p));
  // All of it is drawn into one point, faster and higher, and then there is nothing.
  const PULL = T.point - T.plume - .35; for (let i = 0; i < 210; i++) { const p = 1 - (1 - i / 210) ** 2.1; beep(T.plume + p * PULL, 60 + p * 32 + (i % 3) * 4, .030 + .055 * p, Math.sin(i * 1.7) * (1 - p), .05 * (1 - p * .6)); } dusty(T.plume, T.plume + PULL, 3200, .16, (p) => 1 - (1 - p) ** 2.4);
  air(T.plume, PULL, (p) => .10 + .55 * p ** 2.4, (p) => .03 + .45 * p ** 2); hum(T.plume, PULL, 37, (p) => .06 + .13 * p); { let turn = 0; add(T.plume + .6, PULL - .6, 0, (s) => { const p = s / (PULL - .6); turn += TAU * 48 * 2 ** (p * p * 3) / RATE; return Math.sin(turn) * .16 * p * p; }); }
  // The one. Its tone is almost right.
  for (const [at, loud] of [[.5, .20], [1.25, .13]]) { beep(T.point + at, 74, loud, 0, .16); beep(T.point + at, 75.1, loud * .85, 0, .16); } hum(T.point + .6, T.flip - T.point - .6, 86.2, (p) => .006 * p); air(T.flip - .7, .7, (p) => .30 * p ** 4, (p) => .02 + .3 * p);
  // The picture turns over.
  thump(T.flip, .55, 150, 31, 1.4); thump(T.flip + .16, .55, 190, 29, 2); air(T.flip + .14, 2.4, (p) => .75 * Math.exp(-p * 5.5), (p) => .5 * Math.exp(-p * 3) + .02); dusty(T.flip + .16, T.flip + 2.6, 3200, .30, (p) => p ** 2.2); hum(T.flip + .1, T.press - T.flip, 26, (p) => .20 * Math.min(1, p * 6)); hum(T.flip + .1, T.press - T.flip - .1, 38.4, (p) => .055 * Math.min(1, p * 4), .3);
  for (let i = 0; i < 61; i++) { const p = i / 61, t = T.web - .35 + 2.0 * p ** .75; beep(t, 62 + (i * 5) % 24 + (i % 2) * 1.1, .055, random() * 1.8 - .9, .05); } for (let i = 0; i < 12; i++) thump(T.web + i * .43, .15, 60, 42, .3); dusty(T.web, T.press, 1500, .10);
  { const t = T.card; air(t, .45, (p) => .16 * Math.sin(Math.PI * p), (p) => .10 + .3 * p, .4); beep(t + .3, 78, .06, .3, .05); }
  // Held.
  grain(T.press - .06, .9, .25, .8); grain(T.press + .05, .5, .25, .6); thump(T.press, .7, 130, 36, 1.6); for (const [at, n] of [[.02, 74], [.12, 81]]) beep(T.press + at, n, .17, .1, .13); air(T.press + .05, 2.2, (p) => .36 * Math.exp(-p * 3.5), (p) => .28 * (1 - p) + .015); dusty(T.press, T.press + 2, 2600, .22, (p) => p ** 1.7);
  // Everybody else.
  hum(T.press + .5, T.end - T.press - .6, 38, (p) => .085 * Math.min(1, p * 5) * Math.min(1, (1 - p) * 4)); some(T.calm - .2, T.name + .4, 110, .075); some(T.calm, T.name, 40, .05, NICE, 12); dusty(T.calm, T.name, 500, .08);
  // The name gathers out of dust, and one last coffee is paid for.
  air(T.name - .1, 2.3, (p) => .32 * Math.sin(Math.PI * p ** 1.4) ** 2, (p) => .03 + .22 * p); dusty(T.name, T.name + 2.1, 3200, .20, (p) => p ** .8); for (const [i, n] of [50, 57, 62, 66, 69, 76].entries()) hum(T.name + .3 + i * .12, T.end - T.name - .4 - i * .12, n, (p) => .034 * Math.min(1, p * 3.2) * Math.min(1, (1 - p) * 2.6)); thump(T.name + 1.95, .42, 100, 37, 1.5); beep(T.name + 3.25, 81, .15, 0, .11);

  const soft = audio.createWaveShaper(), trim = audio.createGain(), source = audio.createBufferSource(), out = audio.createGain(), room = audio.createConvolver(), wet = audio.createGain(), dry = audio.createGain(), lid = audio.createDynamicsCompressor(), tail = audio.createBuffer(2, RATE * 2, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let v = 0; for (let i = 0; i < d.length; i++) { v += (random() * 2 - 1 - v) * (.5 * Math.exp(-i / RATE * 2) + .05); d[i] = v * Math.exp(-i / RATE * 3.2) * .10; } }
  room.buffer = tail; source.buffer = sound; out.gain.value = 1.8; wet.gain.value = .55; dry.gain.value = .9; lid.threshold.value = -11; lid.ratio.value = 16; lid.attack.value = .002; lid.release.value = .14;
  // The room is gone while the one is alone on the page.
  wet.gain.setValueAtTime(.55, T.point - .30); wet.gain.linearRampToValueAtTime(.0, T.point - .1); wet.gain.setValueAtTime(0, T.flip - .05); wet.gain.linearRampToValueAtTime(.6, T.flip + .1);
  source.connect(dry).connect(out); source.connect(room).connect(wet).connect(out); soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, y = Math.abs(x) * 2; return Math.sign(x) * (y < .6 ? y : .6 + .24 * Math.tanh((y - .6) / .24)); }); trim.gain.value = .5; out.connect(lid).connect(trim).connect(soft).connect(audio.destination); source.start(0);
});
