// When each note sounds. Those just before nought ring over from the end, so that the film can loop.
const NOTES_AT = JOBS.flatMap((j, i) => { const a = [], t1 = (j.h - START) * HOUR; if (t1 > -1 && j.h < STOP && i !== NEW) a.push(t1); for (const h of [j.h, j.h + WEEK]) { const t2 = AGAIN + (h - FROM) * HOUR; if (t2 > AGAIN && t2 < END) a.push(t2); } return a.map((at) => ({ at, ...j })); }).sort((a, b) => a.at - b.at);

// ---------------------------------------------------------------- the sound: plucked steel, a brass bed, and the air brake

stage.score(async (audio) => {
  const PER = audio.sampleRate, LAST = stage.duration; let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gain = (v, to) => { const g = audio.createGain(); g.gain.value = v; g.connect(to); return g; }, all = gain(1, audio.destination);
  const filter = (type, f, q, to) => { const b = audio.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const made = (long, f) => { const b = audio.createBuffer(1, PER * long, PER), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / PER); return b; };
  const play = (buffer, at, to, v = 1) => { const n = audio.createBufferSource(); n.buffer = buffer; n.connect(gain(v, to)); n.start(max(0, at), max(0, -at)); return n; };
  // The body the comb is screwed to: a few low tones that die at once; and a small light room.
  const body = audio.createConvolver(); body.buffer = made(.25, (s) => [[212, 40], [347, 46], [561, 60], [905, 80]].reduce((a, [f, d]) => a + sin(TAU * f * s) * exp(-s * d), 0) * .05); body.connect(gain(.5, all));
  const hall = audio.createConvolver(), tail = audio.createBuffer(2, PER * 1.3, PER); for (let c = 0; c < 2; c++) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .45; d[i] = low * exp(-i / PER * 5.5) * .10; } } hall.buffer = tail; hall.connect(gain(.55, all));
  const both = (to = gain(1, all)) => { to.connect(body); to.connect(hall); return to; }, box = both();
  // A tooth is a bar held at one end: its overtones lie at 6.27 and 17.5 times the note, short and glassy. The real thing sounds an octave above the written note.
  const tooth = (f) => made(2.6, (s) => { const on = min(1, s / .0012), slow_ = 1.1 + f / 900; return on * (sin(TAU * f * s) * exp(-s * slow_ * 1.6) + .30 * sin(TAU * f * 1.0016 * s) * exp(-s * slow_) + .16 * sin(TAU * 2 * f * s) * exp(-s * 4) + (f * 6.27 < 15000 ? .20 * sin(TAU * 6.27 * f * s) * exp(-s * (9 + f / 200)) : 0) + (f * 17.5 < 16000 ? .05 * sin(TAU * 17.5 * f * s) * exp(-s * 34) : 0)); });
  const steel = Object.fromEntries(NOTES.map((n) => [n, tooth(2 * hertz(n))])), tick = made(.05, (s) => (any() * 2 - 1) * exp(-s * 420)), scrape = made(.3, (s) => (any() * 2 - 1) * s / .3);
  const ringing = {};
  for (const { at, note, hour, h } of NOTES_AT) {
    if (ringing[note]) ringing[note].gain.setTargetAtTime(0, at - .10, .012);                                 // the damper touches the tooth just before the pin does
    const deep = .80 - (midi(note) < 60 ? .16 : 0), g = ringing[note] = gain(at < 0 ? 0 : .21 * deep * (hour === 11 || hour === 8 ? 1.12 : hour % 1 ? .8 : 1) * (h === JOBS[NEW].h ? 1.25 : 1), box); if (at < 0) g.gain.linearRampToValueAtTime(.18 * deep, .004); play(steel[note], at, g);
    if (at > 0) play(tick, at, filter("bandpass", 3600, .8, gain(.10, box)));
  }
  // The brake: air, chopped by two vanes, thirteen turns a second; near when one stands beside it.
  const turns = 252 / WEEK / HOUR, air = made(4 / turns * 8, (s) => (any() * 2 - 1) * (.55 + .45 * sin(TAU * 2 * turns * s))), near = gain(0, all), whir = audio.createBufferSource(); whir.buffer = air; whir.loop = true; whir.connect(filter("bandpass", 1150, .7, near)); whir.start(0);
  const level = [[0, .020], [12.75, .020], [13.4, 0], [AGAIN - .02, 0], [AGAIN, .020], [CUT[3] - .1, .020], [CUT[3], .085], [CUT[4] - .01, .085], [CUT[4] + .03, .034], [LAST, .020]]; near.gain.setValueAtTime(level[0][1], 0); for (const [at, v] of level.slice(1)) near.gain.linearRampToValueAtTime(v, at);
  for (let at = 0, i = 0; at < LAST; at += HOUR, i++) if (at < 13 || at > AGAIN) play(tick, at + .06, filter("bandpass", 2100, 2, gain(at > CUT[3] && at < CUT[4] ? .10 : .025, box)));
  // The sheet opens, the graver writes, the pin is pushed home: it sounds the note it is going to be.
  const sheetSound = filter("bandpass", 700, 1.2, gain(.05, box)); sheetSound.frequency.setValueAtTime(500, SHEET); sheetSound.frequency.linearRampToValueAtTime(2600, SHEET + 1.1); const n = play(made(1.3, (s) => (any() * 2 - 1) * sin(PI * min(1, s / 1.2)) ** 2), SHEET, sheetSound);
  for (const [i, sign] of [...`${JOBS[NEW].clock}  ${JOBS[NEW].job}`].entries()) if (sign !== " ") play(tick, TYPE + .8 * (i + 1) / (JOBS[NEW].stops.length - 1), filter("bandpass", 2600 + 900 * any(), 1.4, gain(.16, box)));
  play(tick, SET, filter("lowpass", 1500, .7, gain(.9, box))); play(steel[JOBS[NEW].note], SET, gain(.035, box));
});
