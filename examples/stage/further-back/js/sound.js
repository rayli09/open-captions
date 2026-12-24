// ---- Sound: a note for every notch, lower the older; what each age was written with; a small fire from 1612 on. ----
stage.score((audio) => {
  const PER = audio.sampleRate; let n = 11; const any = () => (n = n * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(.86, audio.destination); all.gain.setValueAtTime(.86, stage.duration - .7); all.gain.linearRampToValueAtTime(0, stage.duration - .03);
  const hall = audio.createConvolver(), long = audio.createBuffer(2, PER * 1.8, PER); for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .25; d[i] = low * Math.exp(-i / PER * 4.2); } } hall.buffer = long; hall.connect(gain(.42, all));
  const hiss = audio.createBuffer(1, PER * 6, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const near = (v, wet = .4) => { const g = gain(v, all); g.connect(gain(wet, hall)); return g; }, filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const s = audio.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(into); s.start(from, any() * 5); s.stop(to); }, tone = (type, f, from, to, into) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const hit = (at, peak, fall, into, rise = .002) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const shape = (points, into) => { const g = gain(0, into); g.gain.setValueAtTime(points[0][1], Math.max(0, points[0][0])); for (const [at, v] of points.slice(1)) g.gain.linearRampToValueAtTime(v, at); return g; };
  const note = (at, f, v, last = 1) => { const to = near(v, .7); for (const [k, a, d] of [[1, .62, .5], [2, .16, .32], [3.98, .13, .11], [9.6, .03, .03]]) tone("sine", f * k, at, at + 5 * last, hit(at, a, d * last, to)); };
  const tick = (at, v = 1, low = 1) => { const to = near(.5 * v, .2); noise(at, at + .05, filter("bandpass", 3300 * low, 1.6, hit(at, .8, .004, to))); tone("sine", 620 * low, at, at + .1, hit(at, .3, .010, to)); };
  const NOTES = [587.33, 493.88, 440, 369.99, 329.63, 293.66, 246.94, 220, 146.83], ends = HAND.filter(([, v], i) => i && v !== HAND[i - 1][1] && Number.isInteger(v));
  // the hand: friction while it moves, a click in every notch, a knock at the end of the line, and then it gives
  HAND.forEach(([at, v], i) => { const next = HAND[i + 1]; if (!next || next[1] === v) return; const mid = (at + next[0]) / 2, far = Math.abs(next[1] - v); noise(at, next[0], filter("bandpass", 1500, .7, shape([[at, 0], [mid, .10 * Math.min(1, far * 1.3)], [next[0], 0]], near(1, .3)))); });
  ends.forEach(([at, v]) => { if (v === 2 && at > 3.6) return; tick(at - .03, v > 3 ? .8 : 1, v > 6 ? .7 : 1); if (!(v === 3 && at > 6)) note(at - .02, NOTES[v], v === 8 ? .36 : .50, v === 8 ? 3 : 1); });
  note(19.62, 73.42, .26, 3); tick(.55, .5, .8); { const to = near(.8, .3); tone("sine", 118, 3.48, 3.8, hit(3.48, .8, .04, to)); noise(3.48, 3.6, filter("lowpass", 700, .8, hit(3.48, .7, .012, to))); }
  { const to = near(.7, .4); noise(4.3, 4.36, filter("bandpass", 2100, 2, hit(4.3, .9, .006, to))); tone("sine", 210, 4.3, 4.6, hit(4.3, .6, .03, to)); }
  // 1998: the fan, and the disk looking for something
  { const to = near(.5, .2); noise(4.3, 8.5, filter("lowpass", 380, .7, shape([[4.3, 0], [4.9, .32], [7.8, .32], [8.4, 0]], to))); tone("sawtooth", 100, 4.3, 8.5, filter("lowpass", 300, .7, shape([[4.3, 0], [4.9, .05], [7.8, .05], [8.4, 0]], to))); [4.95, 5.02, 5.09, 5.24, 5.31, 5.52, 7.1, 7.17, 7.3].forEach((at, i) => { noise(at, at + .04, filter("bandpass", 1250 + 260 * (i % 3), 5, hit(at, 1.1, .008, to))); tone("sine", 240, at, at + .06, hit(at, .25, .008, to)); }); }
  // 1961: o, over i; i, over o
  [8.75, 8.98, 9.42, 9.62].forEach((at, i) => { const to = near(i > 1 ? .8 : .5, .35); noise(at, at + .06, filter("bandpass", 2500 + 300 * i, 1.1, hit(at, 1.1, .006, to))); noise(at, at + .12, filter("bandpass", 820, 1.8, hit(at + .002, .9, .016, to))); tone("sine", 150, at, at + .2, hit(at, .5, .03, to)); });
  // strokes of a point on something: when, how long, how high, how loud
  const stroke = (at, len, f, v) => { const g = shape([[at, 0], [at + len * .15, v], [at + len * .7, v * .8], [at + len, 0]], near(1, .25)); noise(at, at + len, filter("bandpass", f, 1.1, g)); noise(at, at + len, filter("bandpass", f * 2.3, 2, gain(.4, g))); };
  [[11.25, .30], [11.60, .26]].forEach(([at, l]) => stroke(at, l, 2300, .42));
  [[14.0, .11], [14.16, .08], [14.29, .14], [14.5, .09], [14.62, .20]].forEach(([at, l]) => stroke(at, l, 4100, .20));
  [[16.6, .20], [16.88, .16], [17.12, .24]].forEach(([at, l]) => stroke(at, l, 760, .42));
  // 3000 BC: ten and two, pressed into wet clay
  [[19.98, .62], [20.42, .42], [20.72, .45]].forEach(([at, v]) => { const to = near(v, .5); const o = tone("sine", 84, at, at + .5, hit(at, .8, .06, to, .012)); o.frequency.setValueAtTime(84, at); o.frequency.exponentialRampToValueAtTime(52, at + .2); noise(at, at + .25, filter("lowpass", 520, 1.2, hit(at, .8, .035, to, .010))); noise(at + .13, at + .22, filter("bandpass", 1500, 3, hit(at + .13, .14, .02, to, .01))); });
  // the room, and a small fire
  noise(0, stage.duration, filter("lowpass", 300, .4, shape([[0, .05], [4, .05], [8, .07], [14, .11], [22.4, .12], [23.2, .05], [stage.duration - .6, .05], [stage.duration, 0]], all)));
  for (let at = 13.7; at < 22.5; at += .05 + .30 * any() ** 2) { const v = ramp(at, 13.6, 15) * (.10 + .5 * any() ** 5); noise(at, at + .03, filter("bandpass", 1400 + 3600 * any(), 2.5, hit(at, v, .003 + .004 * any(), near(1, .3)))); }
  // yes; the way back up; today
  tick(AT.press, 1.1, .8); for (let k = 8; k >= 0; k--) { let at = AT.home; while (at < AT.there && 8 * (1 - heavy(ramp(at, AT.home, AT.there))) > k) at += .004; if (k < 8) { tick(at, .45); note(at, NOTES[k], k ? .14 : .36); } }
  noise(AT.wipe, AT.plain, filter("bandpass", 1500, .7, shape([[AT.wipe, 0], [AT.wipe + .3, .10], [AT.plain, 0]], near(1, .3)))); [24.35, 24.47, 24.52, 24.66].forEach((at, i) => noise(at, at + .03, filter("bandpass", 2600 + 700 * i, 3, hit(at, .30, .004, near(1, .3)))));
  stroke(AT.strike, .28, 3000, .16); tick(AT.shut + .34, .6);
  [[0, 146.83], [.0, 220], [.12, 293.66], [.24, 440]].forEach(([d, f]) => note(AT.name + d, f, .26, 2)); tick(AT.name, .7);
});
