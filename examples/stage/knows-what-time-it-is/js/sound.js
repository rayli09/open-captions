// ---------------------------------------------------------------- what is heard: a clock, a cat, a few notes, a switch
const TUNE = [0, 4, 7, 9, 12, 14, 12, 9, 7, 4, 0, 2];
stage.score((audio) => {
  const PER = audio.sampleRate; let seed = 5; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const all = gain(1.6, audio.destination), room = audio.createConvolver(), long = audio.createBuffer(2, PER * 1.6, PER);
  for (let c = 0; c < 2; c++) { const d = long.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .4; d[i] = low * Math.exp(-i / PER * 4.2); } }
  all.gain.setValueAtTime(1.6, stage.duration - .5); all.gain.linearRampToValueAtTime(0, stage.duration);
  room.buffer = long; room.connect(gain(.5, all)); const both = gain(1, all); both.connect(gain(.6, room));
  const hiss = audio.createBuffer(1, PER * 6, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const noise = (from, to, into) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into); n.start(from, any() * 5); n.stop(to); };
  const tone = (f, from, to, into) => { const o = audio.createOscillator(); o.frequency.value = f; o.connect(into); o.start(from); o.stop(to); return o; };
  const hit = (at, peak, fall, into, rise = .003) => { const g = gain(0, into); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  // The clock: one tick a second, and one for every twelve minutes when the day runs.
  let was = -1; const tick = (at, loud, odd) => { noise(at, at + .06, filter("bandpass", odd ? 3100 : 2500, 4, hit(at, loud, .006, both))); tone(odd ? 1150 : 900, at, at + .06, hit(at, loud * .12, .008, both)); };
  for (let f = 0; f < stage.frames; f++) { const at = f / stage.fps, runs = at > 3.8 && at < 11, n = runs ? 1000 + Math.floor(hourAt(at) * 5) : Math.floor(at); if (n !== was && (at < OFF - .3 || at > OFF + .3)) tick(at, runs ? .10 : at > OFF ? .26 : .17, n % 2); was = n; }
  // The cat, out and in: a low flutter of 25 a second. It goes on for a moment after the light has gone.
  const purr = gain(0, all); purr.gain.setValueAtTime(0, 4.4); purr.gain.linearRampToValueAtTime(.10, 7); purr.gain.setValueAtTime(.10, WINDOW); purr.gain.linearRampToValueAtTime(.16, CLOSE); purr.gain.setValueAtTime(.16, CLOSE + .01); purr.gain.linearRampToValueAtTime(.56, CLOSE + .5); purr.gain.setValueAtTime(.56, OFF + .28); purr.gain.linearRampToValueAtTime(0, OFF + .36);
  const swell = gain(.6, purr), beat = gain(.5, swell); for (let at = 0; at < OFF + 1; at += BREATH / 2) { swell.gain.setTargetAtTime(.25, at + BREATH / 2 - .22, .06); swell.gain.setTargetAtTime(Math.round(at / BREATH * 2) % 2 ? .75 : 1, at + BREATH / 2, .10); }
  const flutter = audio.createOscillator(); flutter.type = "sawtooth"; flutter.frequency.value = 25; flutter.connect(gain(.5, beat.gain)); flutter.start(4.4); flutter.stop(OFF + 1);
  noise(4.4, OFF + 1, filter("lowpass", 420, .8, filter("highpass", 70, .7, beat))); noise(4.4, OFF + 1, filter("bandpass", 900, .9, gain(.35, beat)));
  // A note each time the cat has moved, higher while the sun climbs.
  const felt = (at, step, loud, fall = .7) => { const f = 220 * 2 ** (step / 12); for (const [k, a, d] of [[1, 1, 1], [2.001, .32, .6], [3.003, .10, .35], [4.01, .04, .2]]) tone(f * k, at, at + fall * 7, hit(at, loud * a, fall * d, both, .006)); noise(at, at + .05, filter("lowpass", 700, .7, hit(at, loud * .5, .012, both))); };
  CATS.forEach(([at], i) => { if (at < CLOSE) felt(Math.max(at, .3), TUNE[i], .15); });
  felt(.3, -12, .14, 1.1); felt(WINDOW, -10, .12, 1.2); felt(WINDOW, 2, .07, 1.2); felt(WINDOW, 9, .06, 1.2);
  felt(CLOSE, -12, .15, 1.2); felt(CLOSE, 4, .08, 1.2);
  // The switch, and two eyes.
  for (const [d, f, a] of [[0, 1900, .36], [.05, 1200, .24]]) noise(OFF + d, OFF + d + .1, filter("bandpass", f, 1.4, hit(OFF + d, a, .008, both))); tone(150, OFF, OFF + .2, hit(OFF, .14, .025, both));
  felt(EYES, 24, .10, .35); felt(EYES + .09, 25, .10, .35); felt(TOLD, -12, .13, 1);
});
