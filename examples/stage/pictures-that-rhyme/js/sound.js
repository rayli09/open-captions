// Three plucked notes to a set, left, middle, right: always the same tune, each time from another
// note, which is what a rhyme is. A bow follows the pen, louder where it is faster.
stage.score((audio) => {
  const out = audio.createGain(); out.gain.setValueAtTime(1.9, 0); out.gain.setValueAtTime(1.9, 10.95); out.gain.linearRampToValueAtTime(0, 11); out.connect(audio.destination);
  const hiss = audio.createBuffer(1, audio.sampleRate / 20, audio.sampleRate); hiss.getChannelData(0).forEach((_, i, all) => { all[i] = (dice(i) * 2 - 1) * Math.exp(-i / all.length * 9); });
  const at = (pan) => { const p = audio.createStereoPanner(); p.pan.value = pan; p.connect(out); return p; };
  function pluck(when, pitch, pan, loud, long) {
    for (const [times, much, type] of [[1, 1, "triangle"], [2.003, .22, "sine"], [4.01, .07, "sine"]]) {
      const tone = audio.createOscillator(), level = audio.createGain(); tone.type = type; tone.frequency.value = pitch * times;
      level.gain.setValueAtTime(0, when); level.gain.linearRampToValueAtTime(loud * much, when + .006); level.gain.setTargetAtTime(0, when + .006, long / (times + 1)); tone.connect(level).connect(at(pan)); tone.start(when); tone.stop(when + long * 5);
    }
  }
  const note = (n) => 146.83 * 2 ** (n / 12), ROOTS = [0, 5, 3, 7];
  for (const [when, set] of CUTS) if (set !== null) [0, 7, 14].forEach((n, i) => {
    pluck(when + i * .035, note(ROOTS[set] + n), (i - 1) * .55, .15, .34);
    const tick = audio.createBufferSource(), high = audio.createBiquadFilter(), level = audio.createGain(); tick.buffer = hiss; high.type = "bandpass"; high.frequency.value = 2400 + 500 * i; level.gain.value = .035; tick.connect(high).connect(level).connect(at((i - 1) * .55)); tick.start(when + i * .035);
  });
  function bow([from, to], fastest, low, high) {
    const body = audio.createBiquadFilter(), level = audio.createGain(), pan = audio.createStereoPanner(); body.type = "lowpass"; body.frequency.value = 900; pan.pan.setValueAtTime(-.7, from); pan.pan.linearRampToValueAtTime(.7, to);
    level.gain.setValueAtTime(0, from); level.gain.linearRampToValueAtTime(.075, fastest); level.gain.linearRampToValueAtTime(0, to); body.connect(level).connect(pan).connect(out);
    for (const off of [-4, 3]) { const tone = audio.createOscillator(); tone.type = "sawtooth"; tone.detune.value = off; tone.frequency.setValueAtTime(low, from); tone.frequency.exponentialRampToValueAtTime(high, to); tone.connect(body); tone.start(from); tone.stop(to); }
  }
  bow(DRAWN, 1.85, note(12), note(19)); bow(GONE, 8.34, note(19), note(12));
  [-12, 0, 7, 14, 16].forEach((n, i) => pluck(NAMED[0] + i * .03, note(n), (i - 2) * .25, .13, 1.15));
});
