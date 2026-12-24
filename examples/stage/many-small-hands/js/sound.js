// ---------------------------------------------------------------- the sound: every foot that falls, every letter that lands, and one plucked string

stage.score((audio) => {
  const PER = audio.sampleRate, N = Math.ceil(stage.duration * PER), out = [new Float32Array(N), new Float32Array(N)], echo = [new Float32Array(N), new Float32Array(N)], any = dice(9);
  const put = (at, grain, v, pan = 0, wet = .3) => { const o = Math.round(at * PER); if (o < 0) return; const l = v * sqrt(.5 - pan * .4), r = v * sqrt(.5 + pan * .4); for (let i = 0; i < grain.length && o + i < N; i++) { const x = grain[i]; out[0][o + i] += x * l; out[1][o + i] += x * r; echo[0][o + i] += x * l * wet; echo[1][o + i] += x * r * wet; } };
  // A foot is a few thousandths of a second of noise, ringing a little: higher on paper, lower on the desk.
  const grain = (f, long, q) => { const g = new Float32Array(floor(long * PER * 5)); let a = 0, b = 0; const w = TAU * f / PER, k = exp(-w / q / 2); for (let i = 0; i < g.length; i++) { const x = (i < PER * .0012 ? any() * 2 - 1 : 0) + 2 * k * cos(w) * a - k * k * b; b = a; a = x; g[i] = x * exp(-i / PER / long); } const top = g.reduce((m, x) => max(m, abs(x)), 0); return g.map((x) => x / top); };
  const PAPER = Array.from({ length: 14 }, () => grain(2300 + 3200 * any(), .0035, 2.2)), WOOD = Array.from({ length: 10 }, () => grain(700 + 900 * any(), .006, 2.6));
  const from_ = SCENES.map((s) => max(0, s.at)), near_ = [1.8, .20, .5, 1.6, .20, 1.6], pull = [0, .45, .5, 0, .78, .2];   // how near we are, and how much the feet fall in with the beat
  SCENES.forEach((s, n) => { const till = from_[n + 1] ?? stage.duration; for (const w of s.ways) { if (w.body === 0) continue; for (let b = Math.ceil(w.read(w.w, from_[n]) / STRIDE * 2), e = w.read(w.w, till) / STRIDE * 2; b < e; b++) {
    let t = w.from + w.when(b * STRIDE / 2) / RATE; const beat = Math.round(t * 8) / 8; t += (beat - t) * pull[n] + .004 * any(); if (t < from_[n] || t > till) continue; const [x, z] = w.at(t), out_ = max(0, abs(x) - 11) + max(0, abs(z) - 9); const g = ground(x, z) > .01 ? PAPER : WOOD; put(t, g[floor(any() * g.length)], .085 * near_[n] * (.4 + .9 * any()) * exp(-out_ * .35) * (beat * 2 % 1 === 0 ? 1.35 : .85), clamp(x / 11, -1, 1), .15); } } });
  // Paper that comes off, and paper that is laid down.
  const flap = (f, long) => { const g = new Float32Array(floor(long * PER)); let l = 0; for (let i = 0; i < g.length; i++) { const u = i / g.length; l += (any() * 2 - 1 - l) * f; g[i] = l * sin(PI * Math.pow(u, .35)) * (1 - u); } return g; }, thud = (f, long) => { const g = new Float32Array(floor(long * PER * 4)); for (let i = 0; i < g.length; i++) { const u = i / PER; g[i] = sin(TAU * f * (u + .012 * (1 - exp(-u * 60)))) * exp(-u / long) * min(1, u * 900); } return g; };
  const OFF = flap(.45, .07), ON = flap(.22, .05);
  for (const l of wideScene.loads) put(l.at, OFF, .10, clamp(l.p.x / 11, -1, 1)); for (const l of mill.loads) put(l.at + .05 + .025 * any(), ON, l.p.when === "late" ? .5 : .20, clamp(l.p.x / 11, -1, 1));
  for (const l of [...wideScene.lifts, ...mill.lifts]) { put(l.stop + .06, thud(70 + 900 / l.b.n, .07), .13, .4); put(l.stop + .04, ON, .35, .4); }
  put(edited.G, OFF, .4, -.4); put(edited.SET + .1, ON, .8, -.4); put(edited.SET + .1, thud(150, .03), .10, -.4);

  // A gut string: a burst of noise that runs round a loop, a little duller each time.
  const strings = {}; const string = (n, bright = .5) => strings[n + "|" + bright] ??= (() => { const f = 440 * 2 ** ((n - 69) / 12), per = PER / f - .5, m = floor(per), frac = per - m, loop = new Float32Array(m + 1), g = new Float32Array(floor(PER * 1.5)); let l = 0; for (let i = 0; i <= m; i++) { l += (any() * 2 - 1 - l) * bright; loop[i] = l; } const mean = loop.reduce((a, b) => a + b, 0) / (m + 1); for (let i = 0; i <= m; i++) loop[i] -= mean; const pickAt = floor(m * .18), shape = loop.map((x, i) => x - .7 * loop[(i + pickAt) % (m + 1)]); let i0 = 0, low = 0, y1 = 0; const keep = Math.pow(.001, 1 / (f * (n < 55 ? 1.5 : .95)));
    for (let i = 0; i < g.length; i++) { const a = shape[i0], b = shape[(i0 + 1) % (m + 1)], v = a * (1 - frac) + b * frac; low = (v + y1) * .5; y1 = v; shape[i0] = low * keep; g[i] = a; i0 = (i0 + 1) % (m + 1); } const top = g.reduce((q, x) => max(q, abs(x)), 0); return g.map((x, i) => x / top * min(1, (g.length - i) / 2000)); })();
  const note = (at, n, v = .2, pan = 0) => put(at + .003 * any(), string(n, n < 55 ? .28 : .5), v, pan, .5), play = (at, list, v, pan) => { for (const [d, n, k = 1] of list) note(at + d, n, v * k, pan); };
  // The tune, in G. Where one looks at the word "Stolen" its third is flat (70, not 71).
  const TUNE = [[0, 67], [.25, 71], [.5, 74], [1, 72], [1.25, 71], [1.5, 69], [2, 71], [2.25, 67], [2.5, 64], [3, 62]], REST = [[0, 64], [.25, 67], [.5, 69], [1, 71], [1.5, 69], [1.75, 67], [2, 66]];
  play(.25, [[0, 55, .8], [1, 62], [1.25, 65], [1.5, 70], [2.25, 69, .8]], .17, -.2);
  const bass = (at, notes, v = .22) => notes.forEach((n, i) => n && note(at + i * .5, n, v, .15));
  bass(WIDE, [43, 50, 47, 50, 48, 52, 50, 45, 43]); play(WIDE + .5, TUNE, .17, -.25); play(WIDE + 4, [[0, 67], [.25, 69]], .15, -.25);
  bass(LIFT, [31, 38, 31, 38], .34); play(LIFT, [[.25, 59], [.75, 59], [1, 62], [1.25, 60], [1.5, 59], [1.75, 57]], .15, .2);
  for (let i = 0; i < 9; i++) note(TALK + .25 * i, i % 2 ? 70 : 71, .17 - .008 * i, i % 2 ? .7 : -.7); note(TALK + 2.25, 62, .16);
  // The mill: the tune, and the same tune two beats later from the other side.
  bass(SORT, [43, 50, 43, 50, 48, 52, 48, 52, 50, 45, 50, 45]); play(SORT + .5, [...TUNE, ...REST.map(([d, n]) => [d + 3.5, n])].filter(([d]) => d < 5.6), .15, -.6); play(SORT + 1.5, [...TUNE.map(([d, n]) => [d, n + 12])], .07, .6);
  bass(SORT + 6, [43, 47, 50, 38]); play(SORT + 5.5, [[0, 67], [.25, 71], [.5, 74], [1, 76], [1.25, 74], [1.5, 72], [1.75, 71], [2, 69, 1.1]], .18, -.2);
  // It stops one note short, and the full stop is that note.
  for (const [n, v] of [[43, .30], [55, .16], [67, .20], [79, .10]]) note(STOP, n, v);
  play(EDIT + .25, [[0, 67], [.25, 70], [.5, 74, .8]], .15, -.2); play(edited.SET, [[.06, 67], [.25, 71], [.5, 74]], .18, -.2); play(EDIT + 4.5, [[0, 72, .9], [.25, 69, .9], [.5, 67]], .16, .1); note(EDIT + 5, 43, .24, .1); note(EDIT + 5, 59, .10, .1);

  const go = (data, to) => { const b = audio.createBuffer(2, N, PER); data.forEach((d, c) => b.copyToChannel(d, c)); const s = audio.createBufferSource(); s.buffer = b; s.connect(to); s.start(0); };
  // Louder by three, and round where that would be too much.
  const all = audio.createGain(); all.gain.setValueAtTime(1, stage.duration - .15); all.gain.linearRampToValueAtTime(0, stage.duration - .01); const top = audio.createWaveShaper(); top.curve = Float32Array.from({ length: 8193 }, (_, i) => { const x = (i / 4096 - 1) * 3.2, a = abs(x); return Math.sign(x) * (a < .35 ? a : .35 + .3 * Math.tanh((a - .35) / .3)); }); all.connect(top).connect(audio.destination); const hall = audio.createConvolver(), tail = audio.createBuffer(2, floor(PER * .9), PER); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .35; d[i] = low * exp(-i / PER * 8); } } hall.buffer = tail; const back = audio.createGain(); back.gain.value = .5; hall.connect(back).connect(all); go(out, all); go(echo, hall);
});
