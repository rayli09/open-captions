// ---------------------------------------------------------------- the sound, made from the same times

stage.score((audio, voice) => {
  const PER = audio.sampleRate, r = dice(8), all = audio.createGain(); all.gain.value = .9; const hold = audio.createDynamicsCompressor(); hold.threshold.value = -8; hold.ratio.value = 8; hold.attack.value = .002; hold.release.value = .12; all.connect(hold).connect(audio.destination);
  const gain = (v = 0) => { const g = audio.createGain(); g.gain.value = v; return g; }, filter = (type, f, q = .7) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, side = (x, to = all) => { const p = audio.createStereoPanner(); p.pan.value = x; p.connect(to); return p; };
  const hiss = audio.createBuffer(1, PER * 5, PER), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  const noise = (a, b) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(a, r() * 4); n.stop(b); return n; }, tone = (type, f, a, b) => { const o = audio.createOscillator(); o.type = type; o.frequency.value = f; o.start(a); o.stop(b); return o; };
  const hit = (t, peak, fall, to, rise = .002) => { const g = gain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + rise); g.gain.setTargetAtTime(0, t + rise, fall); g.connect(to); return g; };
  // The yard: one long wall throws everything back once.
  const back = audio.createDelay(1), worn = filter("lowpass", 1700), less = gain(.2); back.delayTime.value = .11; back.connect(worn).connect(less).connect(side(.4)); const yard = (x) => { const p = side(x); p.connect(back); return p; };

  const said = yard(-.05); { const child = gain(), grownup = gain(), left = side(-.3, said), right = side(.35, said); voice.connect(child).connect(left); voice.connect(grownup).connect(right); child.gain.setValueAtTime(0, 0); grownup.gain.setValueAtTime(0, 0);
    ASKED.forEach((q) => { child.gain.setValueAtTime(1.0, q.at[0] - .2); child.gain.setValueAtTime(0, q.at.at(-1) + 1.1); }); SAID.forEach((a) => { grownup.gain.setValueAtTime(1.15, a.from); grownup.gain.setValueAtTime(0, a.till - .2); }); }

  // A sheet meets the wall: the slap of a wet hand, then the brush.
  for (const p of SHEETS) { const x = (p.s[1] / WW - .5) * 1.3, big = clamp(p.s[3] * p.s[4] / 420000, .3, 1.5), loud = p.small ? .22 : .42 * Math.sqrt(big), to = yard(clamp(x, -.9, .9)), low = 150 - 34 * big + 20 * r(); const o = tone("sine", low, p.at, p.at + .3); o.frequency.exponentialRampToValueAtTime(low * .55, p.at + .12); o.connect(hit(p.at, loud, .035, to));
    noise(p.at, p.at + .2).connect(filter("bandpass", 1100 + 500 * r(), .8)).connect(hit(p.at, loud * 1.1, .016, to)); if (!p.small) noise(p.at + .05, p.at + .5).connect(filter("bandpass", 3600 + 900 * r(), .9)).connect(hit(p.at + .05, .035, .09, to, .05)); }

  // The swing: two notes of dry iron, one for each way, as loud as it swings high.
  for (let i = 0; i < END / SWING.period * 2 + 1; i++) { const start = i * SWING.period / 2; for (const [from, to] of [[0, SWING.still[1]], [SWING.again, END]]) { const t = (from ? SWING.again : SWING.first - SWING.period / 4) + start; if (t < from || t > to - .4) continue; const s = swing(t + .3), up = i % 2, a = .055 * s.a ** 1.5; if (a < .002) continue;
    const g = gain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .09); g.gain.linearRampToValueAtTime(a * .5, t + .2); g.gain.linearRampToValueAtTime(a * .9, t + .26); g.gain.linearRampToValueAtTime(0, t + .42); const o = tone("sawtooth", up ? 1010 : 820, t, t + .5); o.frequency.linearRampToValueAtTime(up ? 1130 : 760, t + .4); const rough = tone("square", 61, t, t + .5), depth = gain(90); rough.connect(depth).connect(o.frequency);
    o.connect(filter("bandpass", up ? 2300 : 1700, 5)).connect(g).connect(yard(-.25 + (up ? .2 : -.2))); } }

  // Swifts while there is sun, then one blackbird, then crickets.
  for (let i = 0, t = .4; t < SUNSET[1]; i++, t += .9 + 2.1 * r()) { const o = tone("sine", 5200, t, t + .7), g = gain(), a = .012 * (1 - .8 * ramp(t, 20, 31)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .1); g.gain.linearRampToValueAtTime(0, t + .6); o.frequency.setValueAtTime(5600, t); o.frequency.linearRampToValueAtTime(4300, t + .6); const w = tone("sine", 38, t, t + .7), k = gain(420); w.connect(k).connect(o.frequency); o.connect(g).connect(side(r() * 1.8 - .9)); }
  for (const t of [29.1, 30.9, 33.9]) { let at = t; for (let n = 0; n < 6; n++) { const f = [1850, 2200, 1650, 2470, 1980, 3100][Math.floor(r() * 6)], long = .07 + .13 * r(), o = tone("sine", f, at, at + .4); o.frequency.linearRampToValueAtTime(f * (.92 + .2 * r()), at + long); o.connect(hit(at, .028, long * .5, yard(.7), .015)); at += long + .05 + .05 * r(); } }
  { const g = gain(); g.gain.setValueAtTime(0, 28); g.gain.linearRampToValueAtTime(.011, 33); g.connect(side(-.6)); const o = tone("sine", 4350, 28, END), am = gain(.5); o.connect(am).connect(g); const beat = tone("square", 27, 28, END), k = gain(.5); beat.connect(k).connect(am.gain); }
  { const g = gain(.05); g.connect(side(0)); noise(0, END).connect(filter("lowpass", 330)).connect(g); const leaves = gain(.007); noise(0, END).connect(filter("bandpass", 3300, .4)).connect(leaves); const w = tone("sine", .21, 0, END), k = gain(.004); w.connect(k).connect(leaves.gain); leaves.connect(side(-.6)); }

  // The lamp: a switch far away, and the hum.
  noise(LAMP, LAMP + .1).connect(filter("bandpass", 2600, 2)).connect(hit(LAMP, .5, .006, yard(.45))); tone("sine", 190, LAMP, LAMP + .2).connect(hit(LAMP, .16, .02, yard(.45))); { const g = gain(); g.gain.setValueAtTime(0, LAMP); g.gain.linearRampToValueAtTime(.016, LAMP + .4); g.connect(side(.5)); tone("sine", 100, LAMP, END).connect(g); tone("sine", 200, LAMP, END).connect(gain(.6)).connect(g); tone("sawtooth", 100, LAMP, END).connect(filter("bandpass", 1500, 2)).connect(gain(.5)).connect(g); }
});
