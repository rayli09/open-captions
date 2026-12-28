// The sound: her voice, a sneaking tune under it, and the pen on the glass.
stage.score(async (audio, voice) => {
  voice.connect(audio.destination);
  const load = async (name) => audio.decodeAudioData(await (await fetch(`assets/${name}`)).arrayBuffer());
  const [tune, chipper] = await Promise.all([load("sounds/tune.mp3"), load("sounds/chipper.mp3")]);
  const play = (buffer, at, level, { from = 0, long = 99, out = .3 } = {}) => {
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buffer; source.connect(gain).connect(audio.destination);
    gain.gain.setValueAtTime(level, at); gain.gain.setValueAtTime(level, Math.max(at, at + long - out)); gain.gain.linearRampToValueAtTime(0, at + long);
    source.start(at, from, long); return gain;
  };
  const music = play(tune, 0, .5, { long: stage.duration, out: 1 });
  for (const line of lines) { music.gain.setTargetAtTime(.2, Math.max(0, line[0].start - .12), .06); music.gain.setTargetAtTime(.5, line.at(-1).end + .12, .16); }
  const hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), grain = hiss.getChannelData(0);
  for (let i = 0; i < grain.length; i++) grain[i] = (chance(i % 48611) - .5) * (.6 + .4 * Math.sin(i / 260));
  for (const g of glass) {
    const long = Math.max(.05, g.to - g.from), source = audio.createBufferSource(), band = audio.createBiquadFilter(), gain = audio.createGain();
    source.buffer = hiss; band.type = "bandpass"; band.Q.value = 2.2;
    band.frequency.setValueAtTime(g.nib > 20 ? 1500 : 2600, g.from); band.frequency.linearRampToValueAtTime(g.nib > 20 ? 2300 : 3600, g.from + long);
    gain.gain.setValueAtTime(0, g.from); gain.gain.linearRampToValueAtTime(g.nib > 20 ? .16 : .08, g.from + .015); gain.gain.linearRampToValueAtTime(0, g.from + long);
    source.connect(band).connect(gain).connect(audio.destination); source.start(g.from, chance(g.seed), long + .02);
  }
  play(chipper, CUTS[7] + 1.35, .55, { long: 1.5, out: .7 });
});
