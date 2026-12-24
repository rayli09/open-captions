// Every world is heard as closely as it is seen, over one low chord that never stops. A world sounds from its cut to the next, wherever it stands in CUTS.
stage.score(async (audio) => {
  const out = audio.createDynamicsCompressor(); Object.entries({ threshold: -16, ratio: 5, attack: .004, release: .16, knee: 8 }).forEach(([k, v]) => { out[k].value = v; }); const master = audio.createGain(); master.gain.value = 1.25; out.connect(master).connect(audio.destination);
  const END = lines.at(-1)[2] + .6, hiss = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = 2 * chance(i * .37 + 5) - 1;
  const shape = (param, points) => points.forEach(([at, v], i) => i ? param.linearRampToValueAtTime(v, at) : param.setValueAtTime(v, at));
  function noise(points, type, hz, q = 1, speed = 1) { const n = audio.createBufferSource(), f = audio.createBiquadFilter(), a = audio.createGain(); Object.assign(n, { buffer: hiss, loop: true }); n.playbackRate.value = speed; Object.assign(f, { type }); f.Q.value = q; Array.isArray(hz) ? shape(f.frequency, hz) : f.frequency.value = hz; shape(a.gain, points); n.connect(f).connect(a).connect(out); n.start(points[0][0]); n.stop(points.at(-1)[0] + .02); }
  function tone(points, hz, type = "sine") { const o = audio.createOscillator(), a = audio.createGain(); o.type = type; Array.isArray(hz) ? shape(o.frequency, hz) : o.frequency.value = hz; shape(a.gain, points); o.connect(a).connect(out); o.start(points[0][0]); o.stop(points.at(-1)[0] + .02); }
  const tick = (at, level, hz, q = 2, long = .03) => noise([[at, 0], [at + .002, level], [at + long, 0]], "bandpass", hz, q);
  const bell = (at, hz, level, long = 1.6) => [1, 2, 3.01].forEach((k, i) => tone([[at, 0], [at + .008, level / (1 + 2.4 * i)], [at + long / (1 + i), 0]], hz * k));
  const hold = (a, b, level, soft = .03) => [[a, 0], [a + soft, level], [b - soft, level], [b, 0]], some = (n, from, long, make) => { for (let i = 0; i < n; i++) make(from + long * chance(i * 3.7 + from), i); };
  const rails = (from, to, near) => { for (let at = from; at < to; at += .46) [0, .11].forEach((late) => { const v = .26 * near((at - from) / (to - from)); tick(at + late, v, 210, 3, .06); tick(at + late, v * .3, 1500, 3, .02); }); };
  const SOUNDS = {
    dawn: (a, b) => a < HOME ? rails(a + .5, b - .05, (x) => .25 + .75 * x) : rails(a + .1, a + 2.6, (x) => 1 - x),
    snow: (a, b) => { noise(hold(a, b, .09, .12), "bandpass", [[a, 420], [a + (b - a) / 2, 760], [b, 380]], 1.4); for (let at = a + .08; at < b - .05; at += 25 / 118) tick(at, .13, 2600, 1, .05); },
    eclipse: (a, b) => { noise(hold(a, b, .035, .2), "highpass", 5200); [659, 988, 1319].forEach((hz, i) => tone([[a, 0], [b - .5, .022 / (1 + i)], [b - .05, .03 / (1 + i)], [b, 0]], hz)); },
    iris: (a, b) => { tone([[a, 0], [a + .02, .3], [a + .3, 0]], [[a, 92], [a + .3, 48]]); noise(hold(a, b, .03), "lowpass", 900); },
    scan: (a, b) => { for (let beat = Math.floor(a * 1.35); beat < b * 1.35; beat++) for (const late of [.12, .5]) { const at = (beat + late) / 1.35; if (at > a && at + .2 < b) noise([[at, 0], [at + .06, .3], [at + .2, 0]], "bandpass", [[at, 260], [at + .06, 620], [at + .2, 240]], 2.2); } tone([[a + .42, 0], [a + .425, .05], [a + .48, .05], [a + .49, 0]], 1760); },
    ember: (a, b) => { noise(hold(a, b, .07), "lowpass", 420); some(26, a + .02, b - a - .06, (at, i) => tick(at, .1 + .4 * chance(i + 40) ** 3, 1200 + 3600 * chance(i + 80), 1.6, .012 + .02 * chance(i + 9))); },
    pond: (a, b) => { noise(hold(a, b, .05), "lowpass", 340); some(6, a + .05, b - a - .15, (at, i) => { const hz = 420 + 560 * chance(i + 12); tone([[at, 0], [at + .012, .07], [at + .08, 0]], [[at, hz], [at + .08, hz * 1.7]]); }); },
    gills: (a, b) => { noise(hold(a, b, .03, .08), "bandpass", 3300, .8); for (let at = a + .04; at < b - .03; at += 104 / 128 / 6) tick(at, .06, 6200, 3, .01); [2637, 3136].forEach((hz, i) => tone([[a + .3 + .12 * i, 0], [a + .33 + .12 * i, .012], [a + .4 + .12 * i, 0]], [[a + .3 + .12 * i, hz], [a + .4 + .12 * i, hz * 1.08]])); },
    record: (a, b) => { noise(hold(a, b, .022), "highpass", 2500); some(12, a, b - a - .02, (at, i) => tick(at, .05 + .1 * chance(i + 210), 3800, 1, .006)); [329.6, 392, 493.9].forEach((hz, i) => tone([[a + .06 + .2 * i, 0], [a + .08 + .2 * i, .07], [b - .01, .02], [b, 0]], hz, "triangle")); },
    pencil: (a, b) => { for (let at = a + .02; at < b - .05; at += .032) noise([[at, 0], [at + .01, .1 + .1 * chance(at * 31)], [at + .034, 0]], "bandpass", 2300 + 900 * chance(at * 57), 1.2); },
    bubble: (a, b) => { [880, 1318.5, 1760].forEach((hz, i) => tone(hold(a, b, .03 / (1 + i), .12), [[a, hz], [b, hz * 1.03]])); tick(b - .03, .2, 3000, .8, .02); },
    dial: (a, b) => { noise(hold(a, b, .035), "bandpass", 1900, .7); tone([[a, 0], [a + .02, .045], [a + .42, .012], [a + .5, 0]], [[a, 2300], [a + .22, 700], [a + .5, 330]]); [220, 277.2].forEach((hz) => tone([[a + .36, 0], [a + .46, .05], [b - .02, .05], [b, 0]], hz, "triangle")); },
    city: (a, b) => { for (const late of [.1, .37]) noise([[a + late, 0], [a + late + .05, .2], [b + .3, 0]], "lowpass", 130, .7, .6); },
  };                                                                             // the moon has none: there is no air
  CUTS.forEach(([at, kind], i) => SOUNDS[kind]?.(at, CUTS[i + 1]?.[0] ?? END));

  [55, 82.4, 110.3].forEach((hz, i) => tone([[0, 0], [1.6, .07 / (1 + i * .6)], [HOME - .4, .05 / (1 + i * .6)], [HOME + .3, .085 / (1 + i * .6)], [END - 1.6, .06 / (1 + i * .6)], [END, 0]], hz)); tone([[HOME, 0], [HOME + .6, .03], [END - 1.4, .022], [END, 0]], 164.8); tone([[HOME, 0], [HOME + 1, .02], [END - 1.4, .015], [END, 0]], 207.7);
  bell(HOME, 415.3, .07); bell(lines[1][1], 329.6, .1, 2.2); bell(lines[1][1] + .02, 493.9, .05, 2.2);
});
