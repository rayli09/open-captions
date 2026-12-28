// The whole soundtrack is one finished file, cut to this film: see `assets/credits.json` for the two records in it. The first runs at 96.6 beats
// a minute, is played backwards from 14.92 s along the same curve as the pictures (`back` in film.js), and stops. The second, at 87.5, lands at
// 20.52 s, is dead for one beat at 25.32 s and ends at 37.72 s. When the cuts move, the sound has to be cut again.
stage.score(async (audio) => {
  const s = audio.createBufferSource(); s.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/score.mp3")).arrayBuffer()); s.connect(audio.destination); s.start(0);
});
