// ---------------------------------------------------------------- what is heard: plucked strings, wool, and two needles

stage.score((audio) => {
  const PER = audio.sampleRate, r = dice(77), gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; };
  const all = gain(2.35, audio.destination), room = audio.createConvolver(), tail = audio.createBuffer(2, PER * .9, PER);
  for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (r() * 2 - 1 - low) * .22; d[i] = low * Math.exp(-i / PER * 8) * .7; } }
  room.buffer = tail; room.connect(gain(.35, all));
  const hiss = audio.createBuffer(1, PER * 4, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = r() * 2 - 1;
  const side = (x) => { const p = audio.createStereoPanner(); p.pan.value = x; p.connect(all); p.connect(room); return p; };
  const curve = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], points[0][0]); for (const [at, v] of points.slice(1)) g.gain.linearRampToValueAtTime(v, at); return g; };
  const noise = (from, to, type, f0, f1, q, into) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(); n.buffer = hiss; n.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, from); b.frequency.exponentialRampToValueAtTime(f1, to); n.connect(b).connect(into); n.start(from, r() * 3); n.stop(to); };
  // A string plucked with the thumb: worked out sample by sample, a short noise that goes round and loses its edge.
  const strings = {}; const pluck = (at, f, v, pan = 0, dull = .5) => { const key = f.toFixed(1) + dull; if (!strings[key]) { const n = Math.round(PER * 1.6), b = audio.createBuffer(1, n, PER), d = b.getChannelData(0), long = PER / f - .5, L = Math.floor(long), part = long - L, ring = new Float32Array(L + 2); let low = 0; for (let i = 0; i < L; i++) ring[i] = low += (r() * 2 - 1 - low) * dull; let mean = 0; for (let i = 0; i < L; i++) mean += ring[i] / L; for (let i = 0; i < L; i++) ring[i] -= mean; for (let i = 0; i < n; i++) { const x = i < L ? ring[i] : .996 * ((1 - part) * (d[i - L] * .5 + d[i - L - 1 < 0 ? 0 : i - L - 1] * .5) + part * (d[i - L - 1 < 0 ? 0 : i - L - 1] * .5 + d[i - L - 2 < 0 ? 0 : i - L - 2] * .5)); d[i] = x; } let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / 60) * Math.min(1, (n - i) / 4000) / top; strings[key] = b; } const o = audio.createBufferSource(); o.buffer = strings[key]; o.connect(gain(v, side(pan))); o.start(at); };
  // Needles: two short hard notes, not quite one. Wool: a dull pat and its rustle.
  const click = (at, v, pan = 0, f = 2300) => { for (const [d, k, a] of [[0, 1, 1], [.004, 1.52, .5]]) { const o = audio.createOscillator(), g = curve([[at + d, 0], [at + d + .001, v * a], [at + d + .012, v * a * .25], [at + d + .05, 0]], side(pan)); o.frequency.value = f * k; o.connect(g); o.start(at + d); o.stop(at + d + .06); } };
  const pat = (at, v, pan = 0) => { const o = audio.createOscillator(), g = curve([[at, 0], [at + .006, v], [at + .05, v * .4], [at + .16, 0]], side(pan)); o.frequency.setValueAtTime(120, at); o.frequency.exponentialRampToValueAtTime(62, at + .14); o.connect(g); o.start(at); o.stop(at + .17); noise(at, at + .12, "bandpass", 900, 420, .8, curve([[at, 0], [at + .008, v * .7], [at + .12, 0]], side(pan))); };
  const brush = (from, to, v, f0, f1, pan = 0) => noise(from, to, "bandpass", f0, f1, .7, curve([[from, 0], [mix(from, to, .55), v], [to, 0]], side(pan)));
  noise(0, stage.duration, "lowpass", 300, 300, .3, curve([[0, .035], [stage.duration - .4, .035], [stage.duration, 0]], all));
  // Somebody is still knitting: in, round, through, off.
  for (const at of [.12, .42, .66, .96]) click(at, .10, at > .5 ? .15 : -.15, at > .5 ? 2100 : 2450);
  const D = [146.83, 164.81, 196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26, 783.99, 880, 1046.5];
  pluck(.02, 220, .30, -.1); brush(UP + .1, WIDE, .16, 260, 1500); pluck(WIDE - .05, 146.83, .34); pluck(WIDE + .13, 220, .26, .1); pluck(WIDE + .31, 293.66, .26, -.1);
  pluck(TWICE, 220, .30, -.3); pluck(TWICE + .22, 220, .22, .4, .2);
  for (let k = 0; k < ROWS; k++) { const at = TWICE + .4 + 1.45 * k / ROWS; click(at, .022 + .012 * r(), -.6 + 1.2 * r(), 1500 + 500 * r()); brush(at, at + .12, .035, 700, 1300, r() - .5); }
  // The wind, and a string for each column that comes to rest, from left to right and up the scale.
  brush(SORT, DOWN + .2, .20, 380, 1500); for (let c = 0; c < COLS; c++) { const at = SORT + .15 + c / COLS * 1.2 + 1.35, x = c / COLS; if (c % 2 === 0) pluck(at, D[Math.floor(x * D.length)], .10 + .04 * r(), x * 1.4 - .7, .4); pat(at + .02 * r(), .07, x * 1.4 - .7); }
  pluck(THERE, 293.66, .26, -.2); pluck(THERE + .2, 440, .26, .2); brush(DOWN + .1, PAIR, .15, 1500, 300);
  // The same note twice, the second one washed. Then they are one.
  pluck(PAIR, 220, .36, -.45); pluck(PAIR + .32, 220, .26, .35, .12); pluck(SAME, 220, .30, -.2); pluck(SAME + .01, 110, .26);
  brush(UNDER - .15, UNDER + .9, .20, 520, 900, .2); pat(UNDER + 1.06, .30, -.35); brush(FOLD, FOLD + .45, .17, 700, 1500, -.35); pat(FOLD + .44, .20, -.35); pluck(FOLD + .52, 220, .27, -.35); pluck(FOLD + .56, 329.63, .17, -.3);
  // Two notes that lie close together rub; each at home, they are a chord.
  pluck(SON, 196, .28, -.4); pluck(SON + .25, 196, .26, .3); brush(TRY, TRY + .5, .10, 500, 800); pat(HEEL - .04, .12); pluck(HEEL, 196, .24, -.2); pluck(HEEL + .03, 220, .24, .2); brush(BACK, BACK + .55, .10, 800, 450); pluck(BACK + .1, 146.83, .32, -.4); pluck(BACK + .3, 220, .28, .3); pluck(BACK + .3, 293.66, .2, .3);
  pluck(WHOLE, 146.83, .34);
  for (let k = 0; k < ROWS - AT.jon[1] - 1; k++) click(CLOSE + k * .055 + .15, .085, -.25, 1500 + 60 * k); pluck(CLOSE + .5, 220, .30, -.2); pluck(CLOSE + .62, 293.66, .26);
  pluck(END, 146.83, .32, -.3); pluck(END + .16, 220, .24, -.1); click(END + .55, .11, -.3, 2100); click(END + .72, .11, -.2, 2450); pluck(END + .95, 246.94, .26, .2, .2);
});
