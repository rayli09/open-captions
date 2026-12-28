// The music, the splashes, the film in the gate, the keys and the television are all in one file, written out in tune/make.py on the same frame numbers.
stage.score(async (audio) => {
  const tune = audio.createBufferSource(); tune.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/aloha.mp3")).arrayBuffer()); tune.connect(audio.destination); tune.start(0);
});
