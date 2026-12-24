// ---------------------------------------------------------------- the sound: a breath for every move of the hand, one struck note for every figure that has come to rest,
// higher and softer each time, and under them a held chord that grows thinner. It stops when the bubble goes. Then wings, and the chord comes back.

stage.score((audio) => {
  const PER = audio.sampleRate, any = dice(9), [, EGG, BERRY, SOAP, MOTH] = SHOTS.map((s) => s.at), END = stage.duration;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(LOUD, audio.destination);
  all.gain.setValueAtTime(LOUD, END - .4); all.gain.linearRampToValueAtTime(0, END);
  const hall = audio.createConvolver(), tail = audio.createBuffer(2, PER * 2, PER); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .28; d[i] = low * exp(-i / PER * 3.4) * .35; } } hall.buffer = tail; hall.connect(gain(.5, all));
  const hiss = audio.createBuffer(1, PER * 4, PER), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = any() * 2 - 1;
  const both = (v = 1, room_ = .6, pan = .25) => { const g = audio.createStereoPanner(); g.pan.value = pan; g.connect(gain(v, all)); g.connect(gain(v * room_, hall)); return g; };
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const line = (points, to) => { const g = gain(0, to); g.gain.setValueAtTime(points[0][1], max(0, points[0][0])); for (const [at, v] of points) g.gain.linearRampToValueAtTime(v, max(0, at)); return g; };
  const hit = (at, peak, fall, to, rise = .003) => { const g = gain(0, to); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + rise); g.gain.setTargetAtTime(0, at + rise, fall); return g; };
  const tone = (f, from, to, into_) => { const o = audio.createOscillator(); o.frequency.value = f; o.connect(into_); o.start(max(0, from)); o.stop(to); return o; }, noise = (from, to, into_) => { const n = audio.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(into_); n.start(max(0, from), any() * 3); n.stop(to); };
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  // The hand moving: air more than motor, with a faint hum in it that follows the speed.
  const servo = (at, long, v, f = 520) => { const b = filter("bandpass", f, .8, line([[at, 0], [at + long * .4, v], [at + long, 0]], both(1, .4))); b.frequency.setValueAtTime(f * .7, at); b.frequency.linearRampToValueAtTime(f * 1.25, at + long * .45); b.frequency.linearRampToValueAtTime(f * .7, at + long); noise(at, at + long, b); const o = tone(96, at, at + long, line([[at, 0], [at + long * .4, v * .16], [at + long, 0]], both())); o.type = "triangle"; o.frequency.linearRampToValueAtTime(148, at + long * .45); o.frequency.linearRampToValueAtTime(92, at + long); };
  // A figure at rest: felt on wood, or glass where it is light.
  const note = (at, n, v, soft_ = 1) => { for (const [k, a, d] of [[1, 1, .9], [2, .32 * soft_, .42], [3.93, .13 * soft_, .16]]) tone(hz(n) * k, at, at + 5, hit(at, v * a, d, both(1, 1, -.2), .006)); noise(at, at + .06, filter("lowpass", 900, .5, hit(at, v * .35 * soft_, .010, both()))); };
  // The held chord, voice by voice: from, to, note, how loud.
  const voice = (from, to, n, v, fade = 1.2, out = .9) => { for (const [cents, pan] of [[-4, -.5], [4, .5]]) { const o = tone(hz(n) * 2 ** (cents / 1200), from, to + .1, filter("lowpass", 1400, .3, line([[from, 0], [from + fade, v], [to - min(out, (to - from) / 3), v * .85], [to, 0]], both(1, .8, pan)))); o.type = n < 60 ? "triangle" : "sine"; } };
  noise(0, END, filter("lowpass", 260, .3, line([[0, .02], [SOAP, .02], [SOAP + 2.4, .004], [POP + 1.2, .004], [MOTH + 1, .016], [END - .6, .016], [END, 0]], all)));
  voice(0, EGG + .8, 38, .070, .25); voice(0, BERRY + .5, 45, .050, .3); voice(EGG - .3, SOAP + .8, 57, .034); voice(BERRY - .3, SOAP + 2.4, 64, .024); voice(SOAP - .2, POP, 69, .016, 1.2, .03); voice(SOAP + 1.2, POP, 76, .009, 1.2, .03);
  // Brick: grit under the skin, the weight coming off the ground, dust.
  for (let i = 0; i < 130; i++) { const at = i < 46 ? .68 + any() * .34 : 1.0 + any() ** 1.7 * 2.6, v = (i < 46 ? .07 : .05) * (.25 + any()) * (at > 2 ? .5 : 1); noise(at, at + .06, filter("bandpass", 500 + any() * 3600, 1.2, hit(at, v, .004 + any() * .014, both(1, .3)))); }
  noise(.62, 1.1, filter("bandpass", 420, .9, line([[.62, 0], [.95, .12], [1.1, 0]], both(1, .3)))); noise(1.0, 2.0, filter("bandpass", 300, .7, line([[1.0, 0], [1.12, .12], [1.35, .06], [2.0, 0]], both(1, .3))));
  tone(58, 1.04, 1.9, hit(1.06, .17, .13, both())); servo(1.0, 1.2, .07, 380); note(.03, 38, .20);
  // Egg: a tick of a nail on shell, a slip, and the hand has understood.
  servo(EGG, 1.15, .085); for (const [at, v] of [[EGG + 1.66, .16], [EGG + 1.69, .05]]) { for (const [f, a, d] of [[2350, 1, .010], [3900, .5, .006], [1080, .7, .018]]) tone(f, at, at + .3, hit(at, v * a, d, both(1, .5), .001)); }
  noise(EGG + 2.05, EGG + 2.36, filter("bandpass", 2600, 1.4, line([[EGG + 2.05, 0], [EGG + 2.2, .045], [EGG + 2.33, 0]], both()))); servo(EGG + 2.36, .95, .055, 460); note(EGG + 2.44, 57, .13);
  // Raspberry: almost nothing. Hairs, skin.
  servo(BERRY, .85, .060, 600); noise(BERRY + 1.35, BERRY + 2.2, filter("bandpass", 1500, .9, line([[BERRY + 1.35, 0], [BERRY + 1.6, .020], [BERRY + 2.2, 0]], both()))); servo(BERRY + 2.3, 1.1, .036, 560); note(BERRY + 2.2, 64, .085, .8);
  // Bubble: a breath drawn in, and not let go until it is over.
  const kiss = SOAP + KISS; let READS = kiss; while (stretched(halfAt(READS - kiss)).pull < .0005) READS += 1 / stage.fps;               // when the pull has grown to 0.001
   noise(SOAP + .9, kiss, filter("bandpass", 900, .6, line([[SOAP + .9, 0], [kiss - .35, .055], [kiss - .06, 0]], both(1, .5, -.1))));
  const drip = tone(1250, kiss, kiss + .2, hit(kiss, .07, .018, both(1, 1), .002)); drip.frequency.setValueAtTime(1250, kiss); drip.frequency.exponentialRampToValueAtTime(2500, kiss + .05); servo(kiss + .25, 1.0, .014, 640); note(READS, 81, .030, .3);
  noise(POP, POP + .05, filter("highpass", 2600, .7, hit(POP, .17, .004, both(1, .7), .001))); tone(1900, POP, POP + .1, hit(POP, .05, .006, both(), .001));
  noise(POP + .35, POP + 1.35, filter("bandpass", 620, .6, line([[POP + .35, 0], [POP + .55, .060], [POP + 1.3, 0]], both(1, .5, -.1))));
  // Wings: every beat is heard twice, down and up; nearer and nearer; then they fold.
  const down_ = MOTH + LAND; for (let at = MOTH + .55, i = 0; at < down_ + .16; at += .5 / 11.3, i++) { const near = clamp((at - MOTH - .55) / (LAND - .55)), v = .020 + .15 * near ** 1.6; noise(at, at + .07, filter("bandpass", i % 2 ? 340 : 230, .9, hit(at, v, .014, both(1, .4, mix(-.7, .25, near)), .008))); }
  noise(down_, down_ + .8, filter("bandpass", 1100, .7, line([[down_, 0], [down_ + .25, .030], [down_ + .75, 0]], both())));
  const own = down_ + .75; for (const [d, n, v] of [[0, 62, .10], [.02, 50, .11], [.42, 66, .085], [.84, 69, .080], [1.35, 76, .060]]) note(own + d, n, v, .7);
  voice(own - .2, END, 38, .060, .9); voice(own, END, 50, .044, .9); voice(own + .3, END, 57, .036, .9); voice(own + .5, END, 66, .022, 1);
});
