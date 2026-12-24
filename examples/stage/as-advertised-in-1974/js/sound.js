// SOUND: a room in the afternoon. A clock, paper, a pair of scissors, dots like dry rain, and an electric piano.
stage.score(async (audio) => {
  const any = dice(1974), end = stage.duration, sum = audio.createGain(), press = audio.createDynamicsCompressor(), hall = audio.createConvolver(), wet = audio.createGain(); sum.gain.value = 1.75;
  press.threshold.value = -14; press.ratio.value = 3; press.attack.value = .004; press.release.value = .2; sum.connect(press).connect(audio.destination);
  const R = audio.sampleRate, buffer = (sec, f, ch = 1) => { const b = audio.createBuffer(ch, Math.ceil(sec * R), R); for (let c = 0; c < ch; c++) f(b.getChannelData(c), c); return b; };
  hall.buffer = buffer(1.1, (d) => { for (let i = 0, y = 0; i < d.length; i++) { y += ((any() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / R * 6.5); } }, 2); wet.gain.value = .16; hall.connect(wet).connect(sum);
  const hiss = buffer(4, (d) => { for (let i = 0; i < d.length; i++) d[i] = any() * 2 - 1; });
  const curve = (p, at, points) => { p.setValueAtTime(points[0][1], Math.max(0, at)); for (const [d, v] of points.slice(1)) p.linearRampToValueAtTime(v, at + d); };
  const to = (node, level = 1, pan = 0) => { const g = audio.createGain(), p = audio.createStereoPanner(); g.gain.value = level; p.pan.value = pan; node.connect(g).connect(p); p.connect(sum); p.connect(hall); return g; };
  // Air: noise through a band, with a shape in time.
  const air = (at, sec, f0, f1, q, level, shape, pan = 0) => { const n = audio.createBufferSource(), b = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = hiss; n.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(f0, at); b.frequency.exponentialRampToValueAtTime(f1, at + sec); curve(g.gain, at, shape.map(([d, v]) => [d * sec, v])); n.connect(b).connect(g); to(g, level, pan); n.start(at, any() * 3); n.stop(at + sec + .02); };
  const ping = (at, f, level, sec, pan = 0) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + .001); g.gain.exponentialRampToValueAtTime(.0004, at + sec); o.connect(g); to(g, level, pan); o.start(at); o.stop(at + sec); };
  // The room, and a clock on its wall.
  { const n = audio.createBufferSource(), l = audio.createBiquadFilter(), g = audio.createGain(); n.buffer = hiss; n.loop = true; l.type = "lowpass"; l.frequency.value = 260; curve(g.gain, 0, [[0, .05], [end - 1, .05], [end, 0]]); n.connect(l).connect(g); g.connect(sum); n.start(0); }
  for (let i = 0; i < end - .3; i++) { const at = i + .02, tock = i % 2; ping(at, tock ? 1240 : 1510, .05, .05, .4); ping(at, tock ? 412 : 470, .07, .09, .4); air(at, .012, 2600, 2200, 1, .16, [[0, 1], [1, 0]], .4); }
  // Electric piano: a tine is one wave that bends another, more the harder it is struck.
  const note = (at, midi, hard = .6, sec = 2.6, pan = 0) => {
    const f = 440 * 2 ** ((midi - 69) / 12), c = audio.createOscillator(), m = audio.createOscillator(), i = audio.createGain(), g = audio.createGain(), bell = audio.createOscillator(), b = audio.createGain(), w = audio.createOscillator(), wg = audio.createGain();
    c.frequency.value = f; m.frequency.value = f; bell.frequency.value = f * 7.02; i.gain.setValueAtTime(f * 1.7 * hard, at); i.gain.exponentialRampToValueAtTime(f * .12, at + .7); m.connect(i).connect(c.frequency);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(hard, at + .006); g.gain.exponentialRampToValueAtTime(hard * .34, at + sec * .4); g.gain.exponentialRampToValueAtTime(.001, at + sec); b.gain.setValueAtTime(.09 * hard, at); b.gain.exponentialRampToValueAtTime(.0005, at + .28); w.frequency.value = 4.6; wg.gain.value = hard * .07; w.connect(wg).connect(g.gain);
    c.connect(g); bell.connect(b); to(g, .17, pan); to(b, .17, pan); for (const o of [c, m, bell, w]) { o.start(at); o.stop(at + sec); }
  };
  const chord = (at, notes, hard = .42, sec = 3) => notes.forEach((n, i) => note(at + i * .028, n, hard, sec, -.3 + i * .12));
  // The figure: three steps up and a small step back; every time the page puts itself right it is played again, higher.
  const figure = (at, notes, gap = .25) => notes.forEach((n, i) => note(at + i * gap, n, i === notes.length - 1 ? .62 : .5, i === notes.length - 1 ? 2.2 : 1.1, .15));
  chord(.02, [41, 57, 60, 64], .5, 3.2); figure(.5, [67, 69, 72, 76, 74]);
  chord(LOOK + .1, [38, 57, 60, 65], .42, 3.2); figure(LOOK + 1.1, [69, 67, 65]);
  chord(BURST + .1, [43, 58, 62, 65], .55, 1.1); note(BURST + .6, 70, .5, .5); note(BURST + .85, 69, .5, .9);
  chord(WINDOW + .15, [36, 58, 62, 64], .3, 2.4);
  figure(MOVED + .25, [65, 67, 69, 72], .22); chord(MOVED + 1.25, [41, 57, 60, 67], .4, 2.4);
  chord(COPY + .1, [46, 57, 62, 65], .34, 2.6); figure(RIGHT + .25, [67, 69, 70, 74], .22); chord(RIGHT + 1.25, [43, 58, 62, 69], .38, 2.4);
  chord(WHOLE + .15, [36, 58, 62, 65, 69], .46, 2.2);
  chord(FREE + .5, [41, 57, 60, 64, 67], .42, 2.8); figure(SOON + .2, [69, 70, 72, 76], .2); chord(SOON + 1.05, [38, 57, 60, 65], .36, 2);
  figure(GRAN + .2, [70, 72, 74, 77], .2); chord(GRAN + 1.1, [43, 58, 62, 65], .32, 1.2);
  chord(LUNCH + .45, [36, 58, 62, 64], .34, .9); figure(LUNCH + .62, [76, 74], .2); chord(LUNCH + 1.1, [29, 41, 57, 60, 64, 69], .5, end - LUNCH - 1.26);
  // The eye jumps: a fingertip on paper.
  for (const at of [LOOK, BURST, WINDOW, COPY, WHOLE]) { air(at - .1, .3, 1500, 4200, .8, .3, [[0, 0], [.4, 1], [.6, .4], [1, 0]]); ping(at + .16, 150, .1, .08); }
  // Dots: each one that turns is a grain of dry rain.
  const rain = buffer(end, (d, c) => { for (const [at, n] of [[MOVED, 420], [RIGHT, 520], [PHONE, 420], [SOON, 170], [GRAN, 200], [LUNCH, 260]]) for (let i = 0; i < n; i++) { const t = at + .1 + (any() + any()) / 2 * 1.2, f = 2400 + any() * 4200, a = (.03 + any() ** 3 * .16) * (c ? any() : 1), k = Math.floor(t * R); for (let j = 0; j < R * .006 && k + j < d.length; j++) d[k + j] += a * Math.sin(j / R * 6.283 * f) * Math.exp(-j / R * 900); } }, 2);
  { const n = audio.createBufferSource(); n.buffer = rain; to(n, .8); n.start(0); }
  // Scissors: steel along steel as they shut, a knock when they have, a lighter one when they open.
  CUTS.forEach(([from, , list], k) => list.forEach(([a, b]) => { if (a < from - .02) { if (b < from + .1) return; a = from; } const shut = (b - a) * .62, pan = [.05, 0, .25, .1][k]; air(a, shut, 2600, 6800, 1.1, .6, [[0, 0], [.15, .5], [.8, 1], [1, 0]], pan); [2140, 3370, 5230, 7900].forEach((f, i) => ping(a + shut, f, .1 / (i + 1), .07 + .03 * i, pan)); ping(a + shut, 330, .16, .05, pan); air(a + shut + .03, .1, 3800, 2600, 1, .22, [[0, 0], [.3, 1], [1, 0]], pan); }));
  // Paper: it comes free, and is lifted.
  air(FREE - .02, .16, 900, 2600, .7, .7, [[0, 1], [.2, .4], [1, 0]]); for (let i = 0; i < 9; i++) air(FREE + .12 + i * .1 + any() * .05, .09 + any() * .08, 1200 + any() * 2600, 2400 + any() * 2600, .9, .16 + any() * .22, [[0, 0], [.2, 1], [1, 0]], any() * .6 - .3);
});
