// ---------------------------------------------------------------- the sound

// Until the button everything comes out of a little tin horn. Then the horn is taken away.
stage.score(async (audio) => {
  const out = audio.createDynamicsCompressor(),
    full = audio.createGain();
  out.threshold.value = -10;
  out.ratio.value = 6;
  out.attack.value = 0.003;
  out.release.value = 0.15;
  full.gain.value = 0.36;
  full.connect(out).connect(audio.destination);
  const filter = (kind, f, q = 0.7) => {
    const b = audio.createBiquadFilter();
    b.type = kind;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  const horn = audio.createGain(),
    bend = audio.createWaveShaper();
  bend.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 1.8) / Math.tanh(1.8));
  {
    const a = filter("highpass", 230),
      b = filter("lowpass", 3900),
      c = filter("peaking", 1400, 0.8);
    c.gain.value = 4;
    horn.connect(a).connect(c).connect(bend).connect(b).connect(full);
  }
  const sounds = {};
  await Promise.all(
    ["voice-a", "voice-b", "voice-c", "walrus", "question", "coffee", "beard", "moon", "machine", "button", "stale", "cheer", "outside"].map(
      async (n) => {
        sounds[n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${n}.mp3`)).arrayBuffer());
      },
    ),
  );
  function play(name, t, loud, { from = 0, long = 99, rise = 0.01, fall = 0.04, speed = 1, to = t < T.press ? horn : full, duck } = {}) {
    const s = audio.createBufferSource(),
      v = audio.createGain();
    s.buffer = sounds[name];
    s.playbackRate.value = speed;
    long = Math.min(long, (s.buffer.duration - from) / speed);
    v.gain.setValueAtTime(0, 0);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(loud, t + rise);
    for (const [a, b] of duck ?? []) {
      if (a > t + long || b < t) continue;
      const low = loud * 0.42;
      v.gain.setValueAtTime(loud, a - 0.1);
      v.gain.linearRampToValueAtTime(low, a + 0.02);
      v.gain.setValueAtTime(low, b);
      v.gain.linearRampToValueAtTime(loud, b + 0.22);
    }
    v.gain.setValueAtTime(loud, t + long - fall);
    v.gain.linearRampToValueAtTime(0, t + long);
    s.connect(v).connect(to);
    s.start(t, from, long * speed);
  }
  let last = 9;
  const random = () => (last = (last * 16807) % 2147483647) / 2147483647,
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  {
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  }
  const air = () => {
    const n = audio.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    return n;
  };
  function hit(source, t, long, loud, through, to = t < T.press ? horn : full) {
    const v = audio.createGain();
    v.gain.setValueAtTime(0, 0);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(loud, t + 0.002);
    v.gain.setTargetAtTime(0, t + 0.002, long / 4);
    (through ? source.connect(through) : source).connect(v).connect(to);
    source.start(t);
    source.stop(t + long * 2);
  }
  const tone = (kind, t, a, b = a, long = 0.1) => {
    const o = audio.createOscillator();
    o.type = kind;
    o.frequency.setValueAtTime(a, t);
    if (a !== b) o.frequency.exponentialRampToValueAtTime(b, t + long);
    return o;
  };
  const wood = (t, f, loud = 0.3) => {
    hit(tone("sine", t, f, f * 0.94, 0.05), t, 0.09, loud);
    hit(tone("sine", t, f * 2.7), t, 0.04, loud * 0.3);
    hit(air(), t, 0.012, loud * 0.4, filter("bandpass", f * 2, 2));
  };
  const stamp = (t) => {
    hit(tone("sine", t, 170, 55, 0.09), t, 0.22, 0.7);
    hit(air(), t, 0.05, 0.5, filter("lowpass", 1500));
  };
  const pop = (t, a = 260, b = 1100) => hit(tone("sine", t, a, b, 0.07), t, 0.1, 0.5);

  // What he says: recording, from, to, when.
  const SAID = [
    ["a", 0.0, 1.964, 1.55],
    ["a", 2.973, 4.643, 3.65],
    ["a", 5.357, 6.696, 5.65],
    ["a", 7.071, 8.679, 7.05],
    ["a", 9.268, 10.107, 8.72],
    ["a", 10.518, 11.339, 9.75],
    ["b", 0.357, 2.455, 10.75],
    ["b", 3.339, 4.179, 12.95],
    ["b", 4.554, 5.759, 13.95],
    ["b", 5.982, 7.375, 15.25],
    ["b", 7.607, 9.777, 16.75],
    ["c", 0.223, 1.268, 19.3],
    ["c", 1.339, 2.5, 20.5],
    ["c", 3.232, 4.089, 22.6],
    ["c", 4.571, 6.384, 23.6],
    ["c", 6.857, 7.812, 25.5],
    ["c", 7.946, 8.589, 28.65],
    ["c", 8.857, 10.67, 29.45],
  ];
  const voice = audio.createGain();
  voice.gain.value = 1;
  {
    const a = filter("highpass", 190),
      c = filter("peaking", 2100, 0.8),
      b = filter("lowpass", 5200);
    c.gain.value = 4;
    voice.connect(a).connect(c).connect(b).connect(full);
  }
  for (const [k, from, to, at] of SAID) play("voice-" + k, at, 1.05, { from, long: to - from, rise: 0.015, fall: 0.05, to: voice });
  const duck = SAID.map(([, from, to, at]) => [at, at + to - from]);
  // The band: a small one in a small room, at first tired, then not. Every note was played by somebody, and is bent to the ones between.
  const NOTES = {
      piano: [33, 41, 49, 57, 65, 73, 81, 89],
      pizz: [55, 62, 69, 76, 83],
      bass: [36, 40, 45],
      tuba: [31, 34, 37, 40, 43, 46],
      trombone: [49, 52, 55, 58, 61, 64],
      trumpet: [61, 64, 67, 70, 73, 76, 79, 82],
      clarinet: [61, 64, 67, 70, 73, 76, 79, 82, 85, 88, 91],
    },
    played = {};
  await Promise.all(
    Object.entries(NOTES).flatMap(([who, all]) =>
      all.map(async (n) => {
        played[who + n] = await audio.decodeAudioData(await (await fetch(`assets/sounds/${who}-${n}.mp3`)).arrayBuffer());
      }),
    ),
  );
  const stand = audio.createGain(),
    hz = (n) => 440 * 2 ** ((n - 69) / 12); // the whole band steps back while he talks
  const level = (t, v, over) => stand.gain.setTargetAtTime(v, Math.max(0, t), over);
  stand.gain.setValueAtTime(1, 0);
  for (const [a, b] of duck) {
    level(a - 0.12, a < T.press ? 0.3 : 0.22, 0.04);
    level(b, 1, 0.08);
  }
  const grit = () => Object.assign(audio.createWaveShaper(), { curve: bend.curve });
  const tin = audio.createGain(),
    open = audio.createGain();
  stand.connect(tin).connect(horn);
  const low = filter("highpass", 140),
    high = filter("lowpass", 4600); // a better wireless set
  stand.connect(open).connect(low).connect(high).connect(grit()).connect(full);
  tin.gain.setValueAtTime(1, 0);
  tin.gain.setValueAtTime(0, T.press);
  open.gain.setValueAtTime(0, 0);
  open.gain.setValueAtTime(1, T.press);
  function blow(source, t, long, loud, { rise = 0.004, fall = 0.05, through = [] } = {}) {
    const v = audio.createGain();
    v.gain.setValueAtTime(0, 0);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(loud, t + rise);
    v.gain.setValueAtTime(loud * 0.85, Math.max(t + rise, t + long - fall));
    v.gain.linearRampToValueAtTime(0, t + long);
    through
      .reduce((a, b) => a.connect(b), source)
      .connect(v)
      .connect(stand);
    source.start(t);
    source.stop(t + long + 0.02);
  }
  const walls = audio.createConvolver(),
    tail = audio.createBuffer(2, audio.sampleRate * 0.7, audio.sampleRate);
  for (const c of [0, 1]) {
    const d = tail.getChannelData(c);
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      v += (random() * 2 - 1 - v) * 0.5;
      d[i] = v * Math.exp(-i / audio.sampleRate / 0.13) * 0.11;
    }
  }
  walls.buffer = tail;
  stand.connect(walls);
  walls.connect(tin);
  walls.connect(open);
  // One recorded note. `slide`: how many steps below it starts; `loose` players are never quite together.
  const struck = (who, t, n, long, loud, { slide = 0, fall = 0.05, rise = 0.001, through = [], loose = 0.012 } = {}) => {
    const near = NOTES[who].reduce((x, y) => (Math.abs(y - n) < Math.abs(x - n) ? y : x)),
      s = audio.createBufferSource(),
      speed = 2 ** ((n - near) / 12);
    s.buffer = played[who + near];
    t += random() * loose;
    s.playbackRate.setValueAtTime(speed * 2 ** (-slide / 12), t);
    if (slide) s.playbackRate.exponentialRampToValueAtTime(speed, t + Math.min(long * 0.4, 0.13));
    blow(s, t, Math.min(long, 1.8 / speed), loud * (0.88 + random() * 0.24), { rise, fall, through });
  };
  const clarinet = (t, n, long, loud, slide = 0) => struck("clarinet", t, n, long, loud * 2.6, { slide, fall: 0.06, rise: 0.012, loose: 0.02 });
  const trumpet = (t, n, long, loud, slide = 0) => {
    const mute = filter("highpass", 520),
      nose = filter("peaking", 1700, 1.6),
      wah = filter("lowpass", 1300, 2);
    nose.gain.value = 9;
    wah.frequency.setValueAtTime(1300, t);
    wah.frequency.exponentialRampToValueAtTime(5200, t + Math.min(0.14, long * 0.5));
    wah.frequency.exponentialRampToValueAtTime(2200, t + long);
    struck("trumpet", t, n, long, loud * 1.7, { slide, rise: 0.006, through: [mute, nose, wah] });
  };
  const trombone = (t, n, long, loud, slide = 0) => struck("trombone", t, n, long, loud * 2, { slide, rise: 0.01, fall: 0.07 });
  const tuba = (t, n, long, loud) => {
    struck("tuba", t, n, long, loud * 1.7, { rise: 0.006, fall: 0.08 });
    struck("bass", t, n, long * 1.4, loud * 0.8);
  };
  const brush = (t, loud) => blow(air(), t, 0.07, loud, { rise: 0.003, fall: 0.06, through: [filter("bandpass", 4200, 0.6)] }),
    thud = (t, loud) => blow(tone("sine", t, 110, 48, 0.08), t, 0.16, loud, { fall: 0.12 });
  const chord = (t, notes, long, loud) => {
    for (const n of notes) {
      struck("piano", t, n, long, loud);
      struck("pizz", t + 0.008, n, long * 0.8, loud * 1.1);
    }
  };
  // How a beat is told: low note, chord, low note a fifth below, chord. `tune` is [beat, note, length in beats, slide].
  const Q = {
    D: [38, 45, [62, 65, 69]],
    G: [43, 38, [62, 67, 70]],
    A: [45, 40, [61, 64, 67]],
    B: [46, 41, [62, 65, 68]],
    C: [36, 43, [60, 64, 67]],
    a: [45, 40, [61, 64, 67]],
    d: [38, 45, [60, 65, 69]],
    g: [43, 38, [59, 62, 65]],
    F: [41, 36, [60, 65, 69]],
    f: [42, 36, [60, 63, 69]],
    E: [40, 47, [59, 62, 68]],
  };
  function band(start, beat, bars, swing, loud) {
    [...bars].forEach((name, k) => {
      if (name === ".") return;
      const [low, fifth, notes] = Q[name];
      for (let i = 0; i < 4; i++) {
        const t = start + (k * 4 + i) * beat;
        if (i % 2) {
          chord(t, notes, beat * 0.55, 0.2 * loud);
          brush(t, 0.07 * loud);
          if (swing) brush(t + beat * 0.66, 0.035 * loud);
        } else {
          tuba(t, i ? fifth : low, beat * 0.8, 0.34 * loud);
          thud(t, 0.3 * loud);
        }
      }
    });
  }
  const sing = (who, start, beat, tune, loud) => {
    for (const [at, n, long, slide] of tune) who(start + at * beat, n, long * beat * 0.94, loud, slide);
  };
  const SLOW = T.room / 4,
    FAST = (T.again - T.press - 0.1) / 48;
  for (const [i, n] of [
    [0, 57],
    [0.5, 57],
    [0.75, 57],
    [1, 62],
    [2, 65],
    [3, 61],
  ]) {
    trumpet(i * SLOW, n + 12, (i < 1 ? 0.22 : 0.9) * SLOW, 0.22);
    trombone(i * SLOW, n, (i < 1 ? 0.22 : 0.9) * SLOW, 0.16);
  }
  tuba(0, 38, 0.5, 0.4);
  tuba(2 * SLOW, 33, 1.1, 0.4); // the title
  band(4 * SLOW, SLOW, "DDADGDEADGADA", 0, 1);
  sing(
    clarinet,
    4 * SLOW,
    SLOW,
    [
      [0, 62, 1],
      [1, 65, 0.5],
      [1.5, 64, 0.5],
      [2, 62, 1],
      [3, 57, 1],
      [4, 62, 0.5],
      [4.5, 65, 0.5],
      [5, 69, 1],
      [6, 68, 0.5],
      [6.5, 69, 1.4, 1],
      [8, 67, 1],
      [9, 64, 0.5],
      [9.5, 61, 0.5],
      [10, 64, 2],
      [12, 65, 0.5],
      [12.5, 64, 0.5],
      [13, 62, 1.5],
      [15, 57, 1],
      [16, 70, 1],
      [17, 69, 0.5],
      [17.5, 67, 0.5],
      [18, 62, 2],
      [20, 65, 1],
      [21, 64, 0.5],
      [21.5, 62, 0.5],
      [22, 69, 1.8, 2],
      [24, 68, 1],
      [25, 64, 0.5],
      [25.5, 62, 0.5],
      [26, 59, 2],
      [28, 61, 0.5],
      [28.5, 64, 0.5],
      [29, 67, 1],
      [30, 69, 1.8, 3],
      [32, 62, 0.5],
      [32.5, 65, 0.5],
      [33, 69, 1],
      [34, 74, 1.8, 2],
      [36, 70, 0.5],
      [36.5, 69, 0.5],
      [37, 67, 1],
      [38, 62, 1.8],
      [40, 61, 0.5],
      [40.5, 64, 0.5],
      [41, 67, 0.5],
      [41.5, 70, 0.5],
      [42, 69, 1.8, 2],
      [44, 62, 1],
      [45, 65, 0.5],
      [45.5, 64, 0.5],
      [46, 62, 1],
      [47, 57, 1],
      [48, 61, 0.5],
      [48.5, 64, 0.5],
      [49, 67, 0.5],
      [49.5, 70, 0.5],
      [50, 73, 2, 2],
    ],
    0.15,
  );
  sing(
    trombone,
    4 * SLOW,
    SLOW,
    [
      [2, 57, 1.8, 2],
      [6, 53, 1.8, 3],
      [10, 57, 1.8, 2],
      [14, 53, 1.8, 3],
      [18, 58, 1.8, 2],
      [22, 57, 1.8, 3],
      [26, 56, 1.8, 2],
      [30, 57, 1.8, 4],
      [34, 57, 1.8, 2],
      [38, 58, 1.8, 3],
      [42, 57, 1.8, 2],
      [46, 57, 1.8, 3],
    ],
    0.1,
  );
  band(T.press + 0.1, FAST, "CadgCadgCCFf", 1, 1.05);
  const RIFF = [
    [0, 76, 0.6],
    [0.66, 79, 0.9],
    [2, 76, 0.6],
    [2.66, 72, 1.2],
    [4, 73, 0.6],
    [4.66, 76, 0.9],
    [6, 79, 1.6, 2],
    [8, 77, 0.6],
    [8.66, 81, 0.9],
    [10, 77, 0.6],
    [10.66, 74, 1.2],
    [12, 71, 0.6],
    [12.66, 74, 0.6],
    [13.33, 77, 0.6],
    [14, 79, 1.6],
  ];
  sing(trumpet, T.press + 0.1, FAST, RIFF, 0.24);
  sing(
    clarinet,
    T.press + 0.1 + 16 * FAST,
    FAST,
    RIFF.map(([a, n, l, s]) => [a, n, l, s]),
    0.12,
  );
  sing(
    trumpet,
    T.press + 0.1 + 16 * FAST,
    FAST,
    RIFF.filter((_, i) => i % 4 > 1),
    0.16,
  );
  sing(
    trombone,
    T.press + 0.1,
    FAST,
    [
      [3, 60, 0.9, 3],
      [7, 61, 0.9, 3],
      [11, 62, 0.9, 3],
      [15, 59, 0.9, 3],
      [32, 60, 3.6, 2],
      [36, 58, 3.6, 1],
      [40, 57, 3.6, 1],
      [44, 57, 3.6, 2],
    ],
    0.12,
  );
  sing(
    trumpet,
    T.press + 0.1 + 32 * FAST,
    FAST,
    [
      [0, 72, 0.6],
      [0.66, 76, 0.6],
      [1.33, 79, 0.6],
      [2, 84, 1.8, 1],
      [4, 82, 0.6],
      [4.66, 79, 0.6],
      [5.33, 76, 0.6],
      [6, 82, 1.8],
      [8, 81, 0.6],
      [8.66, 77, 0.6],
      [9.33, 72, 0.6],
      [10, 81, 1.8],
      [12, 78, 0.6],
      [12.66, 81, 0.6],
      [13.33, 84, 0.6],
      [14, 87, 1.8, 2],
    ],
    0.22,
  );
  {
    const s = T.name,
      one = 0.24;
    [
      ["C", 0],
      ["C", 0.66],
      ["F", 2],
      ["f", 3],
      ["C", 4],
      ["a", 5],
      ["g", 6],
      ["C", 8],
    ].forEach(([k, at]) => {
      const t = s + at * one,
        long = at === 8 ? 1.5 : 0.22,
        [low, , notes] = Q[k];
      tuba(t, low, long, 0.4);
      chord(t, notes, long * 1.4, 0.26);
      trumpet(t, notes[2] + (at === 8 ? 17 : 12), long, 0.24);
      trombone(t, notes[0], long, 0.16);
      clarinet(t, notes[1] + (notes[1] > 66 ? 12 : 24), long, 0.1);
      brush(t, 0.1);
      thud(t, 0.4);
    });
  }
  // The drawings brought their own noises along.
  play("question", T.question, 0.5, { from: 0.5, long: 2, speed: 1.5 });
  play("moon", T.moon, 0.45, { from: 0.35, long: 1.4 });
  play("coffee", T.coffee, 0.5, { from: 0.42, long: 2.2, speed: 1.3 });
  play("beard", T.beard, 0.6, { long: 2.3, speed: 1.5 });
  play("stale", T.stale, 0.36, { long: 3.8 });
  play("machine", T.machine, 0.62, { from: 0.2, long: 1.5, speed: 2 });
  play("button", T.button, 0.8, { from: 1, long: 2, to: full });
  play("cheer", T.cheer, 0.4, { long: 1.8 });
  play("outside", T.outside, 0.45, { long: 3.1, fall: 0.6 });
  for (let i = 0; i < 9; i++) hit(air(), T.calendar + 0.1 + i * 0.2, 0.1, 0.3, filter("bandpass", 1500 + 160 * i, 0.8));
  wood(T.pad + 1.65, 520);
  wood(T.pad + 1.84, 390);
  for (const r of ROWS) stamp(r[0] + 0.12);
  hit(tone("sine", T.shut, 900, 170, 0.58), T.shut, 0.8, 0.1); // the eye closes on a slide whistle
  pop(T.again + 0.02);
  play("walrus", T.again + 0.02, 1.0, { from: 0.78, long: T.snap + 0.12 - T.again, fall: 0.03 });
  stamp(T.snap + 0.13);
  pop(T.snap + 0.1, 900, 200);
  pop(T.name, 300, 1300);
  // Shellac.
  for (let t = 0; t < T.press; t += 0.02 + random() * 0.16)
    hit(air(), t, 0.003, 0.05 + random() ** 6 * 0.45, filter("bandpass", 1800 + random() * 2500, 1));
  {
    const n = air(),
      v = audio.createGain();
    v.gain.setValueAtTime(0.01, 0);
    v.gain.linearRampToValueAtTime(0, T.press + 0.1);
    n.connect(filter("bandpass", 3000, 0.5))
      .connect(v)
      .connect(full);
    n.start(0);
    n.stop(T.press + 0.2);
  }
});
