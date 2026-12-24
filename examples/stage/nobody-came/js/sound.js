// ---------------------------------------------------------------- the sound: six voices without a word

// Each speaks its own notes, one for each syllable, on its own instrument; the vowel is a filter that moves.
const VOICE = { bell: [330, "triangle", 1500, .70], tape: [165, "sawtooth", 900, .95], felt: [98, "triangle", 420, .60], pen: [659, "sine", 2600, .52], phone: [262, "square", 500, .1], mic: [1047, "triangle", 4200, .42] };
stage.score(async (audio) => {
  const end = audio.createDynamicsCompressor(), all = audio.createGain(), wet = audio.createConvolver(), room = audio.createGain(), T = stage.duration, R = audio.sampleRate; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  end.threshold.value = -9; end.ratio.value = 12; end.attack.value = .002; end.release.value = .12; all.gain.value = 1.0; const last_ = audio.createGain(); last_.gain.value = .85; all.connect(end).connect(last_).connect(audio.destination);
  const noise = (sec, f = () => 1) => { const b = audio.createBuffer(1, R * sec | 0, R), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * f(i / R); return b; };
  wet.buffer = noise(.7, (s) => exp(-s * 9)); room.gain.value = .10; room.connect(wet).connect(all);
  const hush = noise(4), out = (pan = 0, echo = 1) => { const g = audio.createGain(), p = audio.createStereoPanner(); p.pan.value = clamp(pan, -.8, .8); g.connect(p).connect(all); if (echo) p.connect(room); return g; };
  const air = (from, to, type, f, q, v, pan = 0, fade = .3) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(), g = out(pan, 0); n.buffer = hush; n.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(v, from + fade); g.gain.setValueAtTime(v, max(from + fade, to - .05)); g.gain.linearRampToValueAtTime(0, to); n.connect(b).connect(g); n.start(from); n.stop(to + .02); return b; };
  const tap = (at, f, v, long = .05, pan = 0, type = "bandpass", q = 3) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(), g = out(pan); n.buffer = hush; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + long); n.connect(b).connect(g); n.start(at, rnd() * 3); n.stop(at + long); };
  const tone = (at, f, v, long, { type = "sine", to = f, pan = 0, rise = .006 } = {}) => { const o = audio.createOscillator(), g = out(pan); o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(to, at + long * .8); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + rise); g.gain.exponentialRampToValueAtTime(.0001, at + long); o.connect(g); o.start(at); o.stop(at + long + .01); };
  function speak(who, at, long, n, last, vowel, pan, soft) {
    const [f0, wave, bright, loud] = VOICE[who], v = loud * soft, f = f0 * 2 ** (n / 12), was = f0 * 2 ** (last / 12), g = out(pan), b = audio.createBiquadFilter(), hold = who === "mic" ? .30 : long * .92;
    b.type = who === "felt" || who === "mic" ? "lowpass" : "bandpass"; b.Q.value = who === "tape" ? 2.2 : .8; b.frequency.setValueAtTime(bright * (.6 + .5 * vowel), at); b.frequency.linearRampToValueAtTime(bright * (.8 + .6 * vowel), at + long * .4); b.connect(g);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + (who === "mic" ? .003 : .02)); if (who !== "mic") g.gain.setTargetAtTime(v * .7, at + .03, .06); g.gain.setTargetAtTime(0, at + (who === "mic" ? .01 : hold * .7), who === "mic" ? .07 : .025);
    for (const [k, a] of who === "mic" ? [[1, 1], [2.76, .35]] : who === "bell" ? [[1, 1], [2, .5], [4, .18]] : who === "felt" ? [[1, 1], [2, .55], [3, .25]] : who === "pen" ? [[1, 1], [2, .12]] : [[1, 1], [1.006, .5]]) { const o = audio.createOscillator(), m = audio.createGain(); o.type = wave; m.gain.value = a; o.frequency.setValueAtTime(was * k, at); o.frequency.exponentialRampToValueAtTime(f * k, at + min(.05, long * .3)); if (who === "tape") { const w = audio.createOscillator(), d = audio.createGain(); w.frequency.value = 7; d.gain.value = 3; w.connect(d).connect(o.frequency); w.start(at); w.stop(at + hold + .3); } o.connect(m).connect(b); o.start(at); o.stop(at + hold + .35); }
    if (who === "pen") tap(at, 3200, .05, long, pan, "bandpass", 1.5); if (who === "felt") tap(at, 260, .10, .04, pan, "lowpass", 1);
  }
  for (const s of SAYS) s.beats.forEach((at, i) => { const k = shot(at), pan = (onFilm(k, poleOf(s.who, at))[0] / W - .5) * 1.4; if (s.how) { for (let j = 0; j < 4; j++) tone(at + j * .022, 118, .05, .03, { type: "square", pan }); return; } speak(s.who, at, s.notes.length === 1 ? .3 : s.pace, s.notes[i], s.notes[max(0, i - 1)], (i * 37 % 10) / 10, pan, s.notes.length === 1 ? .42 : 1); });
  // The room: air conditioning and the hum of the lamps, until the sensor has seen nothing move for long enough.
  air(0, DARK + .02, "lowpass", 210, .4, .22, 0, .05); air(0, DARK + .02, "bandpass", 900, .5, .012, .2, .05); for (const [f, v] of [[100, .010], [200, .007], [300, .003]]) { const o = audio.createOscillator(), g = out(0, 0); o.frequency.value = f; g.gain.setValueAtTime(v, 0); g.gain.setValueAtTime(v, DARK); g.gain.linearRampToValueAtTime(0, DARK + .02); o.connect(g); o.start(0); o.stop(DARK + .05); }
  // The silence that is being recorded: reels, and one chair.
  air(TAPE, HERE, "highpass", 5200, .5, .010, -.1); for (let t = TAPE + .1; t < HERE - .1; t += .19) tap(t, 2100, .035 + .015 * rnd(), .018, -.15); for (let i = 0; i < 9; i++) tone(TAPE + .45 + i * .028 + .01 * rnd(), 310 + 22 * i, .018, .035, { type: "sawtooth", pan: .5 });
  for (const [w, at] of LOOKS_) tap(at, 2600 + 300 * NAMES.indexOf(w), .06, .02, (NAMES.indexOf(w) - 2.5) * .25);
  // Cancelled: a line is drawn, two notes; six lights out; the relay in the ceiling.
  tap(CUT, 1500, .20, .06, .3); tone(CUT, 392, .13, .5, { pan: .25 }); tone(CUT + .13, 587.3, .13, .9, { pan: .25 });
  NAMES.forEach((w, i) => tone(OFF + i * .05, VOICE[w][0] * (w === "felt" ? 2 : 1), .07, .22, { to: VOICE[w][0] * .6, pan: (i - 2.5) * .25 }));
  tap(DARK, 1900, .55, .018, .1, "bandpass", 1.2); tap(DARK + .012, 420, .5, .06, .1, "lowpass", 1); tone(DARK + .01, 86, .30, .14);
  // Outside.
  air(OUT, T, "bandpass", 520, .35, .075, 0, .25); air(OUT, T, "highpass", 3800, .3, .010, .3, .25);
  const bird = (at, f, n, pan, v) => { for (let i = 0; i < n; i++) tone(at + i * .105, f * (1 + .05 * (i % 2)), v, .07, { to: f * (i % 3 === 1 ? .78 : 1.28), pan, rise: .012 }); }; bird(OUT + .2, 3300, 3, .5, .07); bird(OUT + 1.55, 4100, 5, -.2, .05); bird(OUT + 3.0, 3000, 4, .6, .068);
  tone(BALL, 150, .8, .13, { to: 62, pan: -.2 }); tap(BALL, 900, .16, .03, -.2); for (const [d, v] of [[1.05, .36], [1.49, .2], [1.80, .11]]) { tone(BALL + d, 190, v, .09, { to: 95, pan: .7 }); tap(BALL + d, 1200, v * .4, .02, .7); }
  tone(T - .75, 2480, .035, .5, { pan: .3 }); tone(T - .75, 3950, .02, .3, { pan: .3 });
});
