// Messages arriving, a finger, a drop, and a launch film that takes a bucket seriously: low hits on every second, plucked fifths between them.
stage.score((audio) => {
  const all = audio.createGain(); all.gain.value = .55; all.connect(audio.destination);
  const tone = (at, f, to, long, loud, kind = "sine", into = all) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = kind; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + long * .4); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .004); g.gain.exponentialRampToValueAtTime(.0008, at + long); o.connect(g).connect(into); o.start(at); o.stop(at + long + .02); };
  for (const m of AD.chat) if (m.at > 0) tone(m.at, m.you ? 700 : 470, m.you ? 940 : 640, .16, .3);
  for (const [at] of AD.taps) tone(at, 1900, 900, .03, .12, "square");
  const film = audio.createGain(), A = AD.open, Z = AD.close; film.connect(all); film.gain.setValueAtTime(1, Z - .05); film.gain.linearRampToValueAtTime(0, Z + .2);
  tone(A + .48, 800, 1900, .2, .4, "sine", film);
  for (let s = .5; A + s < Z; s += 1) tone(A + s, 120, 46, .85, .9, "sine", film);
  const root = [98, 98, 116.5, 87.3, 98, 77.8, 87.3, 98];
  for (let i = 20; A + i / 8 < Z; i++) { const r = root[(i >> 3) % 8] * 2; tone(A + i / 8, r * [1, 1.5, 2, 1.5][i % 4], r * [1, 1.5, 2, 1.5][i % 4], .34, i % 4 ? .12 : .2, "triangle", film); }
  for (const s of [2.5, 7.5]) for (const f of [98, 196, 233.1, 293.7, 392]) tone(A + s, f, f, 2.4, .1, "sawtooth", film);
});
