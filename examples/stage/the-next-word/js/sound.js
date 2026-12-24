// ---- The sound ----
// Made here from the same times as the picture. Nothing in it is a note played on an
// instrument: a mains hum, metal that is struck, and noise through a narrow gap.
stage.score((sound) => {
  const RATE = sound.sampleRate, out = sound.createDynamicsCompressor(), dry = sound.createGain(), room = sound.createConvolver(), wet = sound.createGain();
  out.threshold.value = -14; out.ratio.value = 3.5; out.attack.value = .003; out.release.value = .16; dry.connect(out); room.connect(wet).connect(out); wet.gain.value = .9; { const full = sound.createGain(); full.gain.value = .99; out.connect(full).connect(sound.destination); }
  let last = 7; const random = () => (last = last * 16807 % 2147483647) / 2147483647;
  const noise = sound.createBuffer(1, RATE * 3, RATE), hiss = noise.getChannelData(0); for (let i = 0; i < hiss.length; i++) hiss[i] = random() * 2 - 1;
  const tail = sound.createBuffer(2, RATE * 2.6, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (random() * 2 - 1 - low) * .22; d[i] = low * Math.exp(-i / RATE / .55) * .12; } } room.buffer = tail;
  const air = () => { const n = sound.createBufferSource(); n.buffer = noise; n.loop = true; return n; }, band = (type, f, q = .7) => { const b = sound.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const wave = (at, type, from, to = from, long = .1) => { const o = sound.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + long); return o; };
  function voice(source, at, long, loud, { send = .3, pan = 0, attack = .002, filter, hold = 0 } = {}) {
    const gain = sound.createGain(), place = sound.createStereoPanner(), echo = sound.createGain(); gain.gain.setValueAtTime(0, 0); gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + attack); gain.gain.setValueAtTime(loud, at + attack + hold); gain.gain.setTargetAtTime(0, at + attack + hold, long / 4);
    place.pan.value = pan; echo.gain.value = send; (filter ? source.connect(filter) : source).connect(gain).connect(place); place.connect(dry); place.connect(echo).connect(room); source.start(at); source.stop(at + attack + hold + long * 2 + .05);
  }
  const thud = (at, loud = .7, low = 38) => { voice(wave(at, "sine", low * 4, low, .06), at, .6, loud, { send: .2 }); voice(air(), at, .03, loud * .3, { filter: band("lowpass", 1800) }); };
  const metal = (at, loud = .1, f = 410, long = .8, pan = 0) => [1, 1.47, 2.09, 2.56, 3.91, 5.13].forEach((k, i) => voice(wave(at, "sine", f * k * (1 + .004 * i)), at, long / (1 + i * .5), loud / (1 + i * .6), { send: .7, pan }));
  const click = (at, loud = .16, f = 3200, pan = 0) => { voice(air(), at, .012, loud, { send: .15, pan, filter: band("bandpass", f, 1.6) }); voice(wave(at, "square", f * .31), at, .008, loud * .3, { send: 0, pan }); };
  const crackle = (at, long, loud) => { for (let i = 0; i < long * 90; i++) click(at + random() * long, loud * (.3 + random()), 1500 + random() * 5000, random() * 1.4 - .7); };
  const scrape = (at, long, loud, f, q = 3, pan = 0, attack = .08) => voice(air(), at, .12, loud, { send: .35, pan, attack, hold: Math.max(0, long - attack), filter: band("bandpass", f, q) });

  // The hum of the room, never quite in tune with itself, a pulse under it, and silence before the word.
  for (const [from, to, rise] of [[0, BIG, 3], [DROP + .2, OUT, .4]]) for (const [f, loud, pan] of [[41.2, .075, 0], [41.7, .06, .4], [61.9, .035, -.5], [98.3, .02, .6], [123.9, .014, -.6]]) voice(wave(from, "sawtooth", f), from, .5, loud, { attack: rise, hold: to - from - rise, pan, send: .4, filter: band("lowpass", 260) });
  scrape(0, OUT, .012, 5200, .5, 0, .4);
  for (let t = 4, n = 0; t < TITLE - .01; t += .5, n++) { thud(t, n % 4 ? .2 : .42, 36); if (t >= 7.75) click(t + .25, .07, 5200, n % 2 ? .5 : -.5); if (t >= 13 && n % 2) metal(t + .375, .022, 760, .2, -.4); if (t >= 17.5) for (const k of [.125, .375]) click(t + k, .045, 7400, .3); }
  // A cut is a thud, a name burns in, a slip of the film rattles.
  SHOTS.forEach(([from], n) => n < 7 && (thud(from, .62), metal(from, .05, [311, 277, 349, 233, 262, 392, 208][n], 1.6, n % 2 ? .4 : -.4)));
  CREDITS.forEach(([, , , , , , burn, pull]) => { scrape(burn, .09, .34, 2600, .8, 0, .004); crackle(burn, .4, .07); if (pull) { scrape(pull, .13, .3, 900, 1.2, .3, .004); for (let i = 0; i < 6; i++) click(pull + i * .022, .16, 1900); } });
  LEADER.forEach(([at]) => { click(at, .3, 1200); voice(wave(at, "square", 988), at, .05, .03, { hold: .06 }); });
  // What the tools do.
  scrape(4.35, 1.55, .13, 3900, 4, .2); scrape(4.35, 1.55, .09, 1150, 6, .1); crackle(4.35, 1.6, .02);
  [7.95, 8.2, 8.45, 8.95].forEach((at, i) => { click(at, .22, 2300, i * .3 - .5); metal(at, .03, 1300 + i * 170, .3, i * .3 - .5); });
  for (const f of [831, 837, 1245]) voice(wave(10.25, "sine", f), 10.25, .3, .02, { attack: .5, hold: 1.7, send: 1 });
  GUESSES.forEach(([word, from, struck]) => { const step = (struck - from - .2) / (word.length * 2); for (let i = 0; i < word.length * 2; i++) scrape(from + i * step, step * .55, .13, 2100 + 900 * (i % 2) + 300 * random(), 1.8, .2, .02); scrape(struck, .26, .32, 1900, 1.4, .2, .01); });
  [18.4, 19, 19.45].forEach((at, i) => { click(at, .3, 4200); metal(at, .06 - .012 * i, 1880 - i * 90, .5, .2); });
  for (let p = 0; p < 1; p += 1 / 70) click(20.25 + 2.45 * (p < .5 ? Math.sqrt(p / 2) : 1 - Math.sqrt((1 - p) / 2)), .11, 900 + 1400 * random(), random() - .5);
  scrape(20.3, 2.4, .1, 1300, 1, 0, 1.1);
  // The title: struck, struck harder, a silence, and a piece of paper.
  thud(TITLE, .9, 34); metal(TITLE, .13, 185, 3); crackle(TITLE, .35, .08); thud(BIG, 1, 30); metal(BIG, .16, 139, 4); scrape(BIG, .16, .4, 1500, .6, 0, .003);
  const land = DROP + .17; scrape(DROP, .15, .1, 700, 1, .4, .13); voice(air(), land, .05, .55, { send: .5, pan: .3, filter: band("bandpass", 950, .8) }); thud(land, .75, 44); click(land + .17, .12, 1600, .3); metal(land, .05, 208, 4.5, .2); click(OUT + .1, .3, 1400);
});
