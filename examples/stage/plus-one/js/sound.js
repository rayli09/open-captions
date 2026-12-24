// ---------------------------------------------------------------- the sound: a click for each post that passes, a note for each +1

stage.score(async (audio, voice) => {
  if (!POSTS) lay();
  const all = audio.createGain(), room = audio.createConvolver(), wet = audio.createGain(), rate = audio.sampleRate; all.gain.value = LOUD; wet.gain.value = .22;
  let seed = 7; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, noise = audio.createBuffer(1, rate * 2, rate), hall = audio.createBuffer(2, rate * .9, rate);
  noise.getChannelData(0).forEach((_, i, d) => (d[i] = chance() * 2 - 1)); for (const c of [0, 1]) hall.getChannelData(c).forEach((_, i, d) => (d[i] = (chance() * 2 - 1) * Math.exp(-i / rate / .16) * .12));
  room.buffer = hall; all.connect(audio.destination); all.connect(room).connect(wet).connect(audio.destination); voice.connect(audio.destination); all.gain.setValueAtTime(LOUD, stage.duration - .5); all.gain.linearRampToValueAtTime(0, stage.duration - .05);
  const fall = (at, much, long, to = all, rise = .002) => { const a = audio.createGain(); a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(much, at + rise); a.gain.setTargetAtTime(0, at + rise, long); a.connect(to); return a; };
  // Wood: a bar that rings low and, for a moment, four times as high.
  const bar = (at, note, much = .3, long = .16) => [[1, 1, 1], [3.93, .28, .22], [9.2, .1, .07]].forEach(([times, part, last]) => { const o = audio.createOscillator(); o.frequency.value = 261.63 * 2 ** (note / 12) * times; o.connect(fall(at, much * part, long * last)); o.start(at); o.stop(at + long * 9); });
  const click = (at, high, much, long = .008) => { const n = audio.createBufferSource(), f = audio.createBiquadFilter(); n.buffer = noise; f.type = "bandpass"; f.frequency.value = high; f.Q.value = 1.6; n.connect(f).connect(fall(at, much * 3, long, all, .0008)); n.start(at, chance()); n.stop(at + .3); };
  const FIVE = [0, 2, 4, 7, 9], climb = (k) => FIVE[k % 5] + 12 * Math.floor(k / 5);
  // When each post passes the eye, looked up on the way the page really goes.
  let ups = 0; POSTS.slice(1, 5).forEach((p) => { click(p.comes, 2400, .5); if (p.text.startsWith("+1")) bar(p.comes, climb(ups++), .34); });
  let i = 5, before = 0; for (let t = 2.7; t < CAUGHT + .3; t += 1 / 480) { const y = scroll(t); while (i < POSTS.length - 2 && POSTS[i].y + 100 <= y + EYE + 420) { const speed = (y - before) * 480, much = mix(1, .5, ramp(speed, 1500, 6000)); click(t, 1700 + 900 * chance(), .55 * much); if (/\+1/.test(POSTS[i].text)) bar(t, climb(ups++ % 15), .3 * much); i++; } before = y; }
  // The page rushing: air, as loud as it is fast.
  const air = audio.createBufferSource(), tone = audio.createBiquadFilter(), gust = audio.createGain(); air.buffer = noise; air.loop = true; tone.type = "bandpass"; tone.Q.value = .5; gust.gain.value = 0; air.connect(tone).connect(gust).connect(all); air.start(0);
  for (let t = 0; t < stage.duration; t += .02) { const v = Math.abs(scroll(t + .01) - scroll(t - .01)) / .02; gust.gain.linearRampToValueAtTime(.24 * clamp(v / 6000) ** 1.4, t); tone.frequency.linearRampToValueAtTime(300 + clamp(v / 6000) * 900, t); }
  click(CAUGHT, 260, .8, .03); bar(CAUGHT, -24, .5, .1);                 // the thumb, and then nothing at all
  click(SWITCH - .1, 1500, .35, .006); click(SWITCH + .05, 2600, .6, .01); bar(SWITCH + .05, -12, .3, .06);
  // The week put right is a scale in its right order, one day a note. It ends a step short of home ...
  [0, 2, 4, 5, 7, 9, 11].forEach((note, k) => bar(SWITCH + .2 + k * .115, note, .36, .2));
  for (let k = 0; k < 7; k++) click(WRITES + .25 + k * .13 + .05 * chance(), 1300 + 500 * chance(), .22);
  // ... and Ingrid takes it there.
  bar(REPLY[0], 12, .36, .3); [-12, 0, 4, 7].forEach((note, k) => bar(REPLY[1] + k * .02, note, .3, .5));
  for (let k = 0; k < 7; k++) { click(CHEER + k * .1, 2200, .3); bar(CHEER + k * .1, climb(k), .22, .12); }
  [-12, -5, 4, 12].forEach((note, k) => bar(FOOT + .5 + k * .03, note, .32, .7));
});
