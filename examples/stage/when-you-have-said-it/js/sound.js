// ---------------------------------------------------------------- the one sentence, and the talk around it

const END = 30.5;
const dice = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return ((seed ^ (seed >>> 15)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------- the sound: a hall, type, paper, tape

stage.score((audio, voice) => {
  const PER = audio.sampleRate, r = dice(9), all = audio.createGain(); all.gain.value = 1.5; const hold = audio.createDynamicsCompressor(); hold.threshold.value = -9; hold.ratio.value = 8; hold.attack.value = .002; hold.release.value = .15; all.connect(hold).connect(audio.destination);
  const gain = (v = 0) => { const g = audio.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, side = (x, ...to) => { const p = audio.createStereoPanner(); p.pan.value = x; to.forEach((n) => p.connect(n)); return p; };
  const hiss = audio.createBuffer(1, PER * 5, PER), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; const noise = (a, b) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(a, r() * 4); n.stop(b); return n; };
  const hit = (t, peak, fall, to) => { const g = gain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .002); g.gain.setTargetAtTime(0, t + .002, fall); g.connect(to); return g; }, knock = (t, f, peak, fall, to) => { const o = audio.createOscillator(); o.frequency.value = f; o.start(t); o.stop(t + .5); o.connect(hit(t, peak, fall, to)); };
  const hall = (() => { const long = 1.3, b = audio.createBuffer(2, PER * long, PER); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); let low = 0; for (let i = 0; i < q.length; i++) { low += ((r() * 2 - 1) - low) * .35; q[i] = low * Math.exp(-i / PER / long * 6.4); } } const v = audio.createConvolver(); v.buffer = b; v.connect(gain(.5)).connect(all); return v; })();
  // She speaks into the hall; the evening that goes by is only heard from further back; the last line is close.
  const near = gain(), far = gain(); voice.connect(near).connect(all); voice.connect(gain(.22)).connect(hall); voice.connect(far).connect(filter("bandpass", 1200, .6)).connect(side(.2, all, hall)); for (const [t, a, b] of [[0, .82, 0], [8.8, .10, .55], [17.5, .95, 0], [29.5, .7, .0]]) { near.gain.setValueAtTime(a, t); far.gain.setValueAtTime(b, t); }
  words.forEach((w, i) => { noise(w.at, w.at + .03).connect(filter("bandpass", 2300 + 1800 * r(), 1.6)).connect(hit(w.at, (i < 27 ? .055 : .085) * (.6 + .4 * r()), .004, side((w.x - 100) / 130, all))); if (i < 27) knock(w.at, 180, .03, .01, all); });
  // The fold: it creaks while it closes, and shuts on the word.
  { const g = gain(), f = filter("bandpass", 900, .6); for (let t = FOLD[0]; t < FOLD[1]; t += .03) { const v = (shut(t + .03) - shut(t)) / .03; g.gain.linearRampToValueAtTime(.05 * v ** .8 * (.5 + .9 * r()), t); f.frequency.linearRampToValueAtTime(700 + 900 * r() + 500 * v, t); } g.gain.linearRampToValueAtTime(0, FOLD[1] + .03); noise(FOLD[0], FOLD[1] + .1).connect(f).connect(g); g.connect(all); g.connect(hall); for (let i = 0; i < 34; i++) { const t = mix(FOLD[0] + .1, FOLD[1] - .1, r()); noise(t, t + .04).connect(filter("bandpass", 1800 + 3600 * r(), 3)).connect(hit(t, .10 * r(), .004, side(r() - .5, all))); }
    const t = FOLD[1] - .02; noise(t, t + .2).connect(filter("bandpass", 1300, .5)).connect(hit(t, .42, .02, side(0, all, hall))); knock(t, 112, .5, .045, side(0, all, hall)); }
  // It goes to the wall, and the tape goes on.
  { const g = gain(); g.gain.setValueAtTime(0, HANG[0]); g.gain.linearRampToValueAtTime(.035, HANG[0] + .8); g.gain.linearRampToValueAtTime(0, HANG[1]); noise(HANG[0], HANG[1] + .1).connect(filter("bandpass", 1000, .5)).connect(g).connect(all); knock(HANG[1] - .22, 140, .16, .03, all); noise(HANG[1] - .22, HANG[1]).connect(filter("bandpass", 1500, .7)).connect(hit(HANG[1] - .22, .10, .014, all)); }
  for (let i = 0; i < 2; i++) { const a = mix(...TAPE, i / 2), b = mix(...TAPE, (i + 1) / 2) - .03, g = gain(), p = side(i ? .4 : -.4, all, hall); g.gain.setValueAtTime(0, a); for (let t = a; t < b; t += .008) g.gain.linearRampToValueAtTime(.20 * (.35 + .65 * r()), t); g.gain.linearRampToValueAtTime(0, b + .01); noise(a, b + .05).connect(filter("bandpass", 3100, .9)).connect(g).connect(p); knock(b + .03, 160, .2, .02, p); }
  { const g = gain(); g.gain.linearRampToValueAtTime(.05, .3); g.gain.setValueAtTime(.05, 19); g.gain.linearRampToValueAtTime(.02, 23); g.gain.setValueAtTime(.02, END); noise(0, END).connect(filter("lowpass", 280)).connect(g).connect(all); }
});
