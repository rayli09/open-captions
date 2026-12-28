// One finished file: `tune/make.py` plays the tune and puts every click and stamp where it is seen. When a beat moves in js/story.js, move it there too.
stage.score(async (audio) => { const s = audio.createBufferSource(); s.buffer = await audio.decodeAudioData(await (await fetch("assets/sounds/score.mp3")).arrayBuffer()); s.connect(audio.destination); s.start(0); });
