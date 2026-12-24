// ---- The sound, from the same table ----
stage.score((audio) => {
  const RATE = audio.sampleRate, long = Math.ceil(RATE * stage.duration), sheet = audio.createBuffer(2, long, RATE), L = sheet.getChannelData(0), R = sheet.getChannelData(1), TAU = Math.PI * 2;
  let seed = 94; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  const play = (at, len, loud, side, wave) => { const from = Math.round(at * RATE), n = Math.floor(len * RATE), l = Math.min(1, 1 - side) * loud, r = Math.min(1, 1 + side) * loud; for (let i = 0; i < n && from + i < long; i++) { const t = i / RATE, v = wave(t) * Math.min(1, t / .001) * Math.min(1, (len - t) / .006); L[from + i] += v * l; R[from + i] += v * r; } };
  // What there is to hear. hush: noise with everything above a point taken away; from low to high it is felt, cloth, paper, steel.
  const hush = (how, body) => { let a = 0, b = 0; return (t) => { const n = any(); a += (n - a) * how; b += (n - b) * body; return a - b; }; };
  const snip = (at, side, loud = 1) => { const a = hush(.9, .35), f = 2900 + 500 * any(); play(at, .05, .34 * loud, side, (t) => a(t) * (Math.exp(-t / .003) + .8 * (t > .019 ? Math.exp(-(t - .019) / .005) : 0)) + .22 * Math.sin(TAU * f * t) * Math.exp(-t / .008)); };
  const step = (at, side, loud, f = 150) => { const a = hush(.1, .01); play(at, .09, loud, side, (t) => 1.6 * a(t) * Math.exp(-t / .014) + .6 * Math.sin(TAU * f * t * (1 - t)) * Math.exp(-t / .022)); };
  const thud = (at, side, loud) => { const a = hush(.06, .004); play(at, .4, loud, side, (t) => Math.sin(TAU * (52 * t + 1.6 * (1 - Math.exp(-t / .03)))) * Math.exp(-t / .09) + 1.4 * a(t) * Math.exp(-t / .03)); };
  const cloth = (at, len, side, loud, high = .3) => { const a = hush(high, high / 6); play(at, len, loud, side, (t) => a(t) * Math.sin(Math.PI * t / len) ** 2); };
  const creak = (at, len, side, loud) => { let p = 0; const a = hush(.25, .05); play(at, len, loud, side, (t) => { p += (34 + 30 * t / len + 5 * Math.sin(t * 31)) / RATE; const x = p % 1; return (Math.exp(-x * 9) * Math.sin(TAU * 6.3 * x) + .2 * a(t)) * Math.sin(Math.PI * t / len); }); };
  const note = (at, f, len, loud, side = 0) => play(at, len, loud, side, (t) => (Math.sin(TAU * f * t) + .28 * Math.sin(TAU * 2 * f * t) * Math.exp(-t / .2) + .1 * Math.sin(TAU * 3.01 * f * t) * Math.exp(-t / .08)) * Math.exp(-t / (len / 5)) * Math.min(1, t / .006));
  const side = (x) => Math.max(-.7, Math.min(.7, (x / W - .5) * 1.4)), walks = (a, from, to, every, loud, f) => { for (let q = from; q < to; q += every) step(a.from + q, side(a.x + a.w / 2), loud * (1 + .15 * any()), f * (1 + .06 * any())); };

  // The cut itself: one snip for every word, as the count goes down. The one who comes back is not cut but put back.
  for (const w of words) w.flips.forEach((at, i) => { const x = side(settings[0].at.get(w).x); if (i % 2) step(at, x, .3, 210); else snip(at, x, w.group === "rest" ? 1.25 : .8); });
  // How they go.
  const GO = {
    shuffle: (a) => walks(a, .4, 1.5, .105, .1, 240),
    bow: (a) => { if (a.words[0].first) { cloth(a.from + .1, .3, side(a.x), .2, .16); note(a.from + .3, 196, .5, .1, side(a.x)); note(a.from + .52, 247, .5, .09, side(a.x)); cloth(a.from + .74, .5, side(a.x) - .2, .16, .22); } },
    roll: (a) => { for (let i = 0; i < 30; i++) { const p = i / 30, q = .2 + 1.1 * p ** .8; step(a.from + q, side(a.x + a.w / 2) - .5 * p, .16 + .1 * (i % 11 === 0), i % 11 === 0 ? 130 : 300 + 20 * (i % 3)); } const h = hush(.05, .008); play(a.from + .3, 1.05, .9, -.4, (t) => h(t) * Math.sin(Math.PI * t / 1.05) * (1 + .5 * Math.sin(TAU * 5 * t * (1 + t)))); },
    apologise: (a) => { walks(a, .2, a.nth ? .85 : .62, .09, .17, 200); if (!a.nth) { walks(a, .88, 1.22, .09, .17, 190); walks(a, 1.98, 2.44, .075, .17, 215); } },
    dart: (a) => { const s = a.nth % 2 ? .6 : -.6; cloth(a.from + .08 + .06 * (a.nth % 3), .34, s, .15, .5); },
    carry: (a) => { if (a.is !== "load") return; const s = side(a.x + a.w / 2), t = a.from; creak(t + .28, .32, s, .3); for (let q = .6; q < 1.12; q += .17) thud(t + q, s, .2); thud(t + 1.21, s, .5); step(t + 1.24, s, .3, 95); creak(t + 1.44, .3, s, .32); for (let q = 1.72; q < 2.5; q += .17) thud(t + q, s, .2); },
    march: (a) => { for (let i = 0; i < 7; i++) { const h = hush(.6, .1); play(a.from + .2 + i * .14, .07, .22 * (i % 2 ? .7 : 1), -.3 + i * .1, (t) => h(t) * Math.exp(-t / .012)); step(a.from + .2 + i * .14, -.3 + i * .1, .16, 170); } },
    snip: () => {},
    stroll: (a) => { walks(a, .25, 2.1, .34, .24, 165); [[.42, 659], [.76, 740], [.93, 659], [1.27, 494]].forEach(([q, f], i) => play(a.from + q, i === 3 ? .5 : .16, .05, .2 + .1 * i, (t) => Math.sin(TAU * f * t + 1.1 * Math.sin(TAU * 5.5 * t) * Math.min(1, t * 4)) * Math.sin(Math.PI * Math.min(1, t / (i === 3 ? .5 : .16))) ** .6)); },
  };
  for (const a of actors) GO[a.go](a);
  // Words that close up knock against each other, softly.
  settings.forEach((s, k) => { if (k) for (const [w, lag] of s.lag) step(s.from + lag + TAKES * .8 + .03 * any(), side(s.at.get(w).x), .045 + .02 * any(), 330 + 90 * any()); });
  // The five arrive, a note for each, and that is all.
  GAIT.forEach(([late, len], i) => { for (let n = 0; n < 4; n++) step(WALK + late + len * (n + .9) / 4, [-.4, 0, -.2, -.3, .3][i], .12, 140); note(WALK + late + len, [220, 164.8, 185, 146.8, 110][i], i === 4 ? 1 : .8, .17, [-.3, 0, -.1, -.2, .1][i]); });
  for (const [q, loud] of [[.08, .1], [.26, .08], [.88, .07], [1.02, .05]]) step(PEEK + q, .65, loud, 200);

  const master = audio.createGain(), limit = audio.createDynamicsCompressor(), src = audio.createBufferSource(), room = audio.createConvolver(), wet = audio.createGain(), tail = audio.createBuffer(2, RATE * .35, RATE);
  for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() - low) * .3; d[i] = low * Math.exp(-i / RATE / .055) * .3; } }
  room.buffer = tail; wet.gain.value = .3; limit.threshold.value = -16; limit.ratio.value = 4; limit.attack.value = .002; limit.release.value = .1; master.gain.value = 1;
  src.buffer = sheet; src.connect(limit); src.connect(room).connect(wet).connect(limit).connect(master).connect(audio.destination); src.start(0);
  // The room: as many people murmuring as there are words to spare. One after the other stops, and with five words left nobody talks.
  const wall = audio.createBiquadFilter(), crowd = audio.createGain(), VOICES = 16; wall.type = "lowpass"; wall.frequency.value = 900; crowd.gain.setValueAtTime(0, 0); crowd.gain.linearRampToValueAtTime(5, .5); wall.connect(crowd).connect(limit);
  for (let v = 0; v < VOICES; v++) { const buzz = audio.createOscillator(), mouth = audio.createBiquadFilter(), says = audio.createGain(), where = audio.createStereoPanner(), f = 92 + 150 * (v * .618 % 1); buzz.type = "sawtooth"; mouth.type = "bandpass"; mouth.Q.value = 3.5; where.pan.value = (v / (VOICES - 1) * 2 - 1) * .8; says.gain.value = 0;
    for (let t = .02 * v % .2; t < stage.duration; ) { const len = .13 + .07 * any(), left = (count(t) - 5) / 89, on = left > (v + .5) / VOICES && any() > -.55; buzz.frequency.setTargetAtTime(f * (1 + .1 * any()), t, .05); mouth.frequency.setTargetAtTime(480 + 280 * any(), t, .03); says.gain.setTargetAtTime(on ? .055 + .025 * any() : 0, t, .022); says.gain.setTargetAtTime(0, t + len * .7, .03); t += len; }
    buzz.connect(mouth).connect(says).connect(where).connect(wall); buzz.start(0); }
});
