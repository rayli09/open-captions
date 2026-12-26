// ---------- sound: her voice, the machine, one forest under all of it, and music
stage.score(async (audio, voice) => {
  // A file that isn't there is a second of silence.
  const load = async (n) => { const r = await fetch("assets/sounds/" + n).catch(() => 0); return r && r.ok ? audio.decodeAudioData(await r.arrayBuffer()) : audio.createBuffer(1, audio.sampleRate, audio.sampleRate); };
  const D = audio.destination, play = (b, at, from, len, vol, fade = .02) => { const s = audio.createBufferSource(), g = audio.createGain(); s.buffer = b; s.connect(g).connect(D); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + fade); g.gain.setValueAtTime(vol, at + len - fade * 2); g.gain.linearRampToValueAtTime(0, at + len); s.start(at, from, len + .05); return g; };
  voice.connect(D);
  const [music, chip, wide, bed] = await Promise.all(["music.mp3", "chipper.mp3", "wide.mp3", "bed.mp3"].map(load));
  // music under a voice: out of the way where consonants are
  const m = audio.createBufferSource(), g = audio.createGain(), dip = audio.createBiquadFilter(), top = audio.createBiquadFilter();
  dip.type = "peaking"; dip.frequency.value = 2600; dip.Q.value = .8; top.type = "highshelf"; top.frequency.value = 5000;
  m.buffer = music; m.connect(dip).connect(top).connect(g).connect(D); m.start(0, 6.42);
  const V = (at, gain, d, h) => { g.gain.linearRampToValueAtTime(gain, at); dip.gain.linearRampToValueAtTime(d, at); top.gain.linearRampToValueAtTime(h, at); };
  g.gain.setValueAtTime(.14, 0); dip.gain.setValueAtTime(-9, 0); top.gain.setValueAtTime(-7, 0);
  V(2.3, .14, -9, -7); V(2.56, .6, 0, 0); V(4.1, .6, 0, 0); V(4.58, .14, -9, -7); V(48.4, .15, -8, -6); V(48.62, .3, -3, 0);
  // the machine: low under the words, loud when it bites
  const c = play(chip, f(28), 2.375, f(34), .16); c.gain.cancelScheduledValues(f(28) + .1); c.gain.setValueAtTime(.16, 2.0); c.gain.linearRampToValueAtTime(.6, 2.12); c.gain.linearRampToValueAtTime(0, f(63));
  const w = play(wide, f(61), 2.42, f(49), .32, .1); w.gain.cancelScheduledValues(3.6); w.gain.setValueAtTime(.32, 3.6); w.gain.linearRampToValueAtTime(0, 4.6);
  play(chip, 48.72, 2.6, 1.2, .5, .03);
  // one forest under all of it
  const b = audio.createBufferSource(), bg = audio.createGain(); b.buffer = bed; b.loop = true; b.connect(bg).connect(D); bg.gain.setValueAtTime(1, 0); bg.gain.setValueAtTime(1, f(1330)); bg.gain.linearRampToValueAtTime(0, f(1350)); b.start(0);
  play(music, f(1340), 54.55, 2.2, .45);
});
