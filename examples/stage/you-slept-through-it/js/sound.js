// ---------------------------------------------------------------- what is heard

stage.score((audio) => {
  const RATE = audio.sampleRate, END = stage.duration; let seed = 11; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const all = gain(1.5, audio.destination), room = audio.createConvolver(), tail = audio.createBuffer(2, RATE * 1.1, RATE);
  for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .34; d[i] = low * Math.exp(-i / RATE * 7); } } room.buffer = tail; room.connect(gain(.45, all));
  all.gain.setValueAtTime(1.5, END - .15); all.gain.linearRampToValueAtTime(0, END);
  const hiss = audio.createBuffer(1, RATE * 4, RATE), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (kind, f, q, to) => { const b = audio.createBiquadFilter(); b.type = kind; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 3); n.stop(to); };
  const wet = (dry, far) => { const g = gain(dry, all); g.connect(gain(far, room)); return g; }, near = wet(1, .25), wide = wet(.5, 1);
  const swell = (at, up, hold, down, peak, into) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + up); g.gain.setValueAtTime(peak, at + up + hold); g.gain.linearRampToValueAtTime(0, at + up + hold + down); return g; };
  const tone = (f, from, to, into, kind = "sine") => { const o = audio.createOscillator(); o.type = kind; o.frequency.value = f; o.connect(into); o.start(Math.max(0, from)); o.stop(to); return o; };
  // The room, hardly there.
  noise(0, END, filter("lowpass", 260, .5, swell(0, .3, END - .8, .4, .035, all)));
  // Breathing. In, while the quilt rises: a mild snore, a slack buzz through a nose. Out: only air.
  for (let i = -1; i * PACE < END; i++) {
    const top = (i + .25) * PACE, a = top - 1.05; if (top < .5 || top > HELD[0] && top < HELD[1] + .3 || top > END - .5) continue; const day = top > 20 ? .5 : 1, from = Math.max(0.02, a), out = top < HELD[0] && top + .25 > HELD[0] ? HELD[1] + .05 : top + .25;     // (the breath that is held is let go at the end)
    const s = swell(from, .55, Math.max(0, top - .35 - from - .55), .35, .42 * day, near), o = tone(47, from, top + .1, gain(1, filter("bandpass", 210, 2.2, s)), "sawtooth"); o.frequency.setValueAtTime(43, from); o.frequency.linearRampToValueAtTime(56, top - .2); const o2 = tone(48, from, top + .1, gain(.5, filter("bandpass", 640, 3, s)), "sawtooth"); o2.frequency.setValueAtTime(43.5, from); o2.frequency.linearRampToValueAtTime(56.6, top - .2);
    noise(from, Math.max(top + .1, from + 1.25), filter("bandpass", 900, .8, swell(from, .7, .1, .4, .14 * day, near))); noise(out, out + 1.45, filter("bandpass", 520, .7, swell(out, .25, .1, 1, .26 * day, near)));
  }
  // The phone on the table, twice for each message; the glass takes it up and goes on a little.
  const buzz = (at, long, loud) => { const g = swell(at, .012, long - .04, .028, loud, near); tone(157, at, at + long, gain(.7, filter("lowpass", 760, .8, g)), "square"); tone(78.5, at, at + long, gain(.55, g), "triangle"); noise(at, at + long, filter("bandpass", 1900, 1.4, gain(.10, g))); };
  for (const [n, at] of BUZZ.entries()) { buzz(at, .20, .22); buzz(at + .30, .24, .22); for (const [f, a] of [[1874, 1], [1881, .8], [3127, .45], [4910, .2]]) { const g = gain(0, wide); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.022 * a, at + .5); g.gain.setTargetAtTime(0, at + .54, .42 / (1 + f / 4000)); tone(f, at, at + 3.2, g); } }
  // The sleeper turns over; at the alarm the quilt goes up.
  for (const [at, long, loud] of [[TURN - .05, 1.0, .20], [WAKE - .05, .8, .22]]) for (const [d, f, k] of [[0, 1500, 1], [.22, 2300, .6], [.45, 1100, .7]]) noise(at + d, at + d + long, filter("bandpass", f, .7, swell(at + d, long * .3, .02, long * .5, loud * k, near)));
  // An ordinary alarm.
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) { const at = SAYS[6].at + i * .62 + k * .15; tone(988, at, at + .1, swell(at, .008, .06, .03, .085, near), "triangle"); tone(1976, at, at + .1, swell(at, .008, .06, .03, .02, near)); }
  // Two birds, one of them further off.
  const sing = (at, notes, loud) => { for (const [d, f, to, long] of notes) { const o = tone(f, at + d, at + d + long + .02, swell(at + d, long * .25, long * .3, long * .45, loud, wide)); o.frequency.setValueAtTime(f, at + d); o.frequency.exponentialRampToValueAtTime(to, at + d + long); } };
  const A = [[0, 2500, 2900, .13], [.18, 3100, 2600, .16], [.40, 2350, 2400, .22], [.70, 3700, 4300, .06], [.79, 4200, 3500, .07]], B = [[0, 4100, 4700, .06], [.11, 4100, 4700, .06], [.22, 4100, 4700, .06], [.36, 3300, 3000, .18]];
  for (const [at, who, loud] of [[19.45, A, .035], [20.35, B, .016], [21.75, A, .05], [22.55, B, .028], [23.65, A, .055], [24.75, B, .03], [26.3, A, .055], [27.15, B, .03]]) sing(at, who, loud);
  // The last lines come with a small knock.
  for (const at of [SAYS[7].at, SAYS[7].at + 1.3, SAYS[7].at + 2.8]) { tone(392, at, at + .2, swell(at, .004, .01, .12, .10, near), "triangle"); noise(at, at + .03, filter("bandpass", 2400, 1.2, swell(at, .002, .004, .02, .08, near))); }
});
