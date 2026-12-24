// The clip runs on under the last line; whoever speaks next is not heard yet.
stage.score((audio, voice) => { const level = audio.createGain(); level.gain.setValueAtTime(1, 9.4); level.gain.linearRampToValueAtTime(0, 9.45); voice.connect(level).connect(audio.destination); });
