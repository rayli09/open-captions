// ---- The sound: every step on the picture, and what kind of thing took it. ----
// Each thing has a note, sounded when it is copied and when it is put down. The last one has the note that is not in the chord.
const NOTE = { chip: 78, code: 76, plate: 74, supper: 71, table: 69, address: 66, url: 62, pill: 68 };
stage.score((audio) => {
  const RATE = audio.sampleRate; let seed = 7; const any = () => (seed = seed * 16807 % 2147483647) / 2147483647, hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const all = audio.createGain(), room = audio.createConvolver(), wet = audio.createGain(), limit = audio.createDynamicsCompressor(); all.gain.value = 1.55; wet.gain.value = .22; limit.threshold.value = -14; limit.ratio.value = 4; limit.attack.value = .003; limit.release.value = .12;
  const full = audio.createGain(); full.gain.value = .74; all.connect(limit); all.connect(room); room.connect(wet).connect(limit); limit.connect(full).connect(audio.destination);
  const tail = audio.createBuffer(2, RATE * .7, RATE); for (const c of [0, 1]) { const d = tail.getChannelData(c); let low = 0; for (let i = 0; i < d.length; i++) { low += (any() * 2 - 1 - low) * .4; d[i] = low * Math.exp(-i / RATE / .11) * .3; } } room.buffer = tail;
  const make = (long, wave) => { const b = audio.createBuffer(1, RATE * long, RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { const t = i / RATE; d[i] = wave(t) * Math.min(1, t / .0012) * Math.min(1, (long - t) / .004); } return b; };
  const tone = (f, t, fall) => Math.sin(TAU * f * t) * Math.exp(-t / fall), hiss = (soft) => { let low = 0; return () => low += (any() * 2 - 1 - low) * soft; };
  const wood = (f, fall = .03) => { const n = hiss(.5); return make(.2, (t) => tone(f, t, fall) + .45 * tone(f * 2.71, t, fall * .4) + n() * .5 * Math.exp(-t / .003)); };
  const clink = (f, fall) => make(.9, (t) => .5 * tone(f, t, fall) + .3 * tone(f * 2.32, t, fall * .6) + .2 * tone(f * 4.25, t, fall * .3));
  const tick = (soft, fall) => { const n = hiss(soft), m = hiss(soft * .3); return make(.08, (t) => (n() - m()) * 2 * Math.exp(-t / fall)); };
  const cloth = (long) => { const n = hiss(.35), m = hiss(.05); return make(long, (t) => (n() - m()) * 1.6 * Math.sin(Math.PI * Math.min(1, t / long)) ** 1.5); };
  const pluck = make(1.6, (t) => tone(1, 0, 1) * 0 + tone(440, t, .26) + .28 * tone(880, t, .12) + .08 * tone(1760, t, .05));
  const spring = make(.16, (t) => Math.sin(TAU * (250 * t + 900 * t * t)) * Math.exp(-t / .05));
  const film = (u) => ((u - BEGIN) % T + T) % T;
  const play = (buffer, u, loud, x = null, rate = 1) => { const t = ((u % T) + T) % T; let pan = 0; if (x !== null) { const c = cam(t), off = (((x - c.x) % L + L * 1.5) % L - L / 2) * c.z; if (Math.abs(off) > W * .8) return; loud *= 1 - .6 * ramp(Math.abs(off), W / 2, W * .8); pan = clamp(off / 800, -.8, .8); }
    const s = audio.createBufferSource(), g = audio.createGain(), side = audio.createStereoPanner(); s.buffer = buffer; s.playbackRate.value = rate; g.gain.value = loud; side.pan.value = pan; s.connect(g).connect(side).connect(all); s.start(film(u)); };
  const note = (n, u, loud, x) => play(pluck, u, loud, x, hz(n) / 440);
  const clop = wood(236), paws = [wood(147, .035), wood(175, .035)], heavy = [wood(98, .05), wood(87, .05)], stilt = [clink(1750, .035), clink(2140, .03)], key = tick(.9, .006), crawl = tick(.6, .004), toe = wood(620, .012);
  const at = gone, vary = () => .85 + .3 * any();
  for (const a of THINGS) a.steps.forEach(([t, l, far], i) => { const end = t + l, x = at(a, end), big = Math.min(1.2, .4 + far / a.stride * .6) * (t > CUT && t < CUT2 ? .6 : 1);
    if (a.id === "chip") play(clop, end, .34 * big * vary(), x, 1 + .02 * (i % 2)); if (a.id === "supper") play(paws[i % 2], end, .30 * big * vary(), x); if (a.id === "plate") play(stilt[i % 2], end, .085 * big * vary(), x);
    if (a.id === "table") { play(heavy[0], t + l * .5, .26 * big * vary(), x); play(heavy[1], end, .32 * big * vary(), x); } if (a.id === "code") play(key, end, .10 * vary(), x, .9 + .2 * any());
    if (a.id === "address") { play(spring, t, .13 * big, x, 1 + .1 * any()); play(toe, end, .13 * big, x, .7); } if (a.id === "url" && i % 2 === 0) play(crawl, end, .06 * vary(), x, .8 + .4 * any()); if (a.id === "pill") play(toe, end, .10 * vary(), x, i % 2 ? 1 : 1.12); });
  // Copied, put down.
  ORDER.forEach((a) => { play(key, a.from, .3); note(NOTE[a.id], a.from + .02, .17); play(key, a.to, .3, null, .8); note(NOTE[a.id] - 12, a.to + .36, .22); note(NOTE[a.id], a.to + .36, .10); });
  // Out of the window onto the ground, each by its weight.
  const LANDS = { url: [crawl, .3], address: [toe, .3], table: [heavy[1], .5], supper: [paws[0], .45], plate: [stilt[0], .2], code: [key, .3], chip: [clop, .45] }; for (const a of LINE) play(LANDS[a.id][0], a.from + LANDED, LANDS[a.id][1], a.home[0]);
  // The cloth, the hem, the plate, the word.
  for (let n = 0; n < 4; n++) play(cloth(.16 + .03 * n), by.chip.to + .34 + n * .13, .30 + .06 * n, null, 1 - .08 * n); play(heavy[0], by.chip.to + .3, .35);
  for (let n = 0; n < 17; n++) play(key, by.code.to + .22 + .62 * n / 16, .17 * (n % 2 ? .7 : 1), null, 1.3);
  play(clink(1180, .16), by.plate.to + .4, .16); play(stilt[0], by.plate.to + .43, .12); play(stilt[1], by.plate.to + .47, .11); [..."Supper"].forEach((_, k) => play(paws[k % 2], by.supper.to + .34 + .03 * k, .11, null, .8)); [0, .05, .1].forEach((d) => play(heavy[0], by.table.to + .34 + d, .15));
  play(toe, by.address.to + .36, .2, null, .8); for (let k = 0; k < 15; k++) play(crawl, by.url.to + .33 + k * .027, .1, null, .8 + .4 * any());
  // The one that is not asked: it lands, on the wrong note, and is sent off.
  play(toe, ASK + .36, .25, null, .7); note(NOTE.pill, ASK + .38, .2); play(cloth(.3), SHOO - .08, .3, null, 1.3); play(clop, SHOO + .34, .26, null, .8); play(clop, SHOO + .6, .14, null, .9); [68, 63].forEach((n, i) => note(n, SHOO + .04 + i * .1, .12));
  // The name: the chord. Then the wrong note, and now it belongs.
  [38, 50, 57, 66].forEach((n, i) => note(n, NAMED + .06 + .012 * i, [.3, .2, .16, .12][i])); for (let k = 0; k < 5; k++) play(paws[k % 2], NAMED + .12 + k * .05, .2, null, .7); note(80, EVEN + .02, .17); note(74, EVEN + .02, .12); note(50, EVEN + .02, .2);
});
