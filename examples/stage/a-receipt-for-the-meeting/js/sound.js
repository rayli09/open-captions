// One finished file: `tune/make.py` plays the tune and puts every whoosh, click and stamp where it is seen. When a shot gets longer, change it there too.
stage.score(async (audio) => { const s = audio.createBufferSource(); s.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/score.mp3")).arrayBuffer()); s.connect(audio.destination); s.start(0); });
