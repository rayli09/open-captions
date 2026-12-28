// One finished file: `tune/voice.py` says the words, `tune/make.py` plays Yankee Doodle, `tune/mix.py` adds the noises. When a cut moves, move it there too.
stage.score(async (audio) => { const s = audio.createBufferSource(); s.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/score.mp3")).arrayBuffer()); s.connect(audio.destination); s.start(0); });
