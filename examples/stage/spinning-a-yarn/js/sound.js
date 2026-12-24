// The recording and nothing else, only levelled: rumble out, soft and loud brought together.
stage.score((audio, voice) => {
  const low = new BiquadFilterNode(audio, { type: "highpass", frequency: 85 }), level = new DynamicsCompressorNode(audio, { threshold: -30, knee: 12, ratio: 3, attack: .004, release: .16 });
  const up = new GainNode(audio, { gain: 1.45 }), limit = new DynamicsCompressorNode(audio, { threshold: -6, knee: 2, ratio: 18, attack: .001, release: .07 }), out = new GainNode(audio, { gain: .8 });
  voice.connect(low).connect(level).connect(up).connect(limit).connect(out).connect(audio.destination);
});
