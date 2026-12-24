// ---------------------------------------------------------------- what is heard

// Every thought is four notes on a small tin comb, a note for a syllable, and they stop on the fifth: nothing is
// settled, so it can only begin again. The assistant's hello is the same four notes. With a memory the tune goes on, and gets home.
const OH = [[0, 76], [.34, 72], [.52, 74], [.76, 67]];
const TUNE = [
  ...SAYS.slice(0, 3).map((s) => ({ at: s.at, notes: OH })), ...DAYS.map((d) => ({ at: d.at, notes: OH, screen: true })),
  { at: SAYS[3].at, notes: [[0, 76], [.2, 72], [.4, 74], [.85, 67], [1.05, 72]] },
  { at: SAYS[4].at, notes: [[0, 72], [.2, 74], [.4, 76], [.62, 79], [.85, 76], [1.2, 74], [1.4, 72], [1.64, 69]] },
  { at: SAYS[5].at, notes: [[0, 76], [.17, 72], [.36, 74], [.85, 72], [1.05, 74], [1.25, 76], [1.47, 79], [1.67, 81], [1.9, 86]] },
  { at: NAMED + .5, notes: [[0, 76], [.28, 72], [.56, 74], [.84, 67], [1.4, 72]], last: true },
];
stage.score((audio) => {
  const RATE = audio.sampleRate; let seed = 11; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const all = gain(.76, audio.destination), room = audio.createConvolver(), tail_ = audio.createBuffer(2, RATE * 1.8, RATE);
  for (let c = 0; c < 2; c++) { const d = tail_.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .30; d[i] = low * Math.exp(-i / RATE * 4.2); } }
  room.buffer = tail_; room.connect(gain(.55, all));
  const hiss = audio.createBuffer(1, RATE * 4, RATE), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (kind, f, q, to) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 3); n.stop(to); };
  const wet = (dry, far) => { const g = gain(dry, all); g.connect(gain(far, room)); return g; }, near = wet(1, .7), flat = wet(1, .08);
  const hit = (at, peak, fall, into, rise = .003) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const tone = (f, from, to, into, kind = "sine") => { const o = audio.createOscillator(); o.type = kind; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const pitch = (n) => 440 * 2 ** ((n - 69) / 12);
  const comb = (at, n, loud, into) => { const f = pitch(n); for (const [k, a, d] of [[1, 1, .42], [2.0, .16, .2], [5.4, .10, .045], [.5, .22, .5]]) tone(f * k, at, at + 3, hit(at, loud * a, d, into)); noise(at, at + .04, filter("bandpass", 3200, 1, hit(at, loud * .22, .005, into))); };
  for (const { at, notes, screen, last } of TUNE) {
    notes.forEach(([d, n], i) => screen ? (tone(pitch(n), at + d, at + d + .5, hit(at + d, .15, .07, flat), "triangle"), tone(pitch(n) * 2, at + d, at + d + .3, hit(at + d, .02, .03, flat))) : comb(at + d, n, last ? .22 : .26, near));
    if (!screen) tone(pitch(last ? 36 : 43), at, at + 2.5, hit(at, .16, .5, near, .02));
  }
  for (const [n, a] of [[48, .10], [55, .06], [64, .045], [72, .025]]) { const g = gain(0, near); g.gain.setValueAtTime(0, NAMED); g.gain.linearRampToValueAtTime(a, NAMED + .9); g.gain.setTargetAtTime(0, stage.duration - 1.1, .35); tone(pitch(n), NAMED, stage.duration, g); tone(pitch(n) * 1.003, NAMED, stage.duration, g); }
  // Water: a hush you only miss when it stops, bubbles, and the fish going by.
  for (const [from, to] of [[0, CHAT], [BACK_AT, stage.duration]]) { const g = gain(0, all); g.gain.setValueAtTime(.05, from); g.gain.setValueAtTime(.05, to - .5); if (to === stage.duration) g.gain.linearRampToValueAtTime(0, to - .02); else g.gain.setValueAtTime(0, to); noise(from, to, filter("lowpass", 340, .6, g)); }
  const drop = (at, f, loud) => { const o = tone(f, at, at + .2, hit(at, loud, .026, near, .006)); o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(f * 1.9, at + .07); };
  for (const s of SAYS.slice(0, 6)) [[.0, 520], [.16, 760], [.5, 640]].forEach(([d, f]) => drop(s.at + d + .02, f, .10));
  const by = (at, long, loud) => { const g = gain(0, near); g.gain.setValueAtTime(0, at - long); g.gain.linearRampToValueAtTime(loud, at); g.gain.linearRampToValueAtTime(0, at + long); const b = filter("bandpass", 420, .9, g); b.frequency.setValueAtTime(300, at - long); b.frequency.linearRampToValueAtTime(620, at); b.frequency.linearRampToValueAtTime(260, at + long); noise(at - long, at + long, b); };
  by(.8, .7, .16); by(3.85, .8, .16); by(5.75, .7, .24); by(14.2, .7, .16); by(FACE_ON + .55, .5, .22);
  // The screen: an answer is a tap, a new day a soft slide, the switch a real one.
  const tap = (at, f, loud) => { noise(at, at + .06, filter("bandpass", f, 1.6, hit(at, loud, .007, flat))); tone(f / 9, at, at + .1, hit(at, loud * .5, .014, flat)); };
  for (const d of DAYS) { tap(d.at + d.after, 1500, .20); if (d.at > CHAT) { const g = hit(d.at - .3, .05, .07, flat, .1); noise(d.at - .3, d.at + .2, filter("bandpass", 900, .7, g)); } }
  tap(CLICK, 2300, .55); tap(CLICK + .06, 1250, .5); KEPT.forEach((_, i) => { tap(CLICK + .16 + i * .16, 1700, .14); tone(pitch([72, 76, 79][i]), CLICK + .16 + i * .16, CLICK + 2, hit(CLICK + .16 + i * .16, .10, .14, near)); });
});
