const clamp = (x) => Math.min(1, Math.max(0, x)), chance = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const soft = (x) => (x = clamp(x), x * x * (3 - 2 * x)), late = (x) => 1 - (1 - clamp(x)) ** 4;
const between = (keys, t) => { const n = Math.max(0, keys.findLastIndex(([at]) => at <= t)), [at, v] = keys[n], next = keys[n + 1]; return next ? v + (next[1] - v) * soft((t - at) / (next[0] - at)) : v; };

// What lies under the glass, from when, and the side of the mirrors as it comes and as it goes.
// The number after them is how long the strip of glass takes to push it in; 0 is a cut.
const PLACES = [
  [0, "orange", 640, 600, 0], [.6, "feather", 700, 660, .5], [2.05, "leaf", 640, 620, .5], [2.95, "wing", 560, 640, .55],
  [9.3, "diatoms", 820, 1180, .75], [13.4, "kiwi", 660, 640, 0], [13.6, "agate", 760, 740, .45], [14.7, "seeds", 700, 690, 0], [15.1, "berry", 640, 630, 0], [15.5, "dahlia", 700, 1040, 0],
];
const OPEN = [6.65, 7.75], CLOSE = 17.6, END = 19.6;                             // when the mirrors move apart and the half butterfly is whole; when the eyepiece closes
const TURNS = [[0, 0], [.6, .03], [1.15, .5], [2.05, .53], [2.6, 1], [2.95, 1.02], [3.5, 1.3], [6.65, 1.34], [7.75, Math.PI / 2], [9.2, Math.PI / 2 + .012], [10.1, 2.7], [13.4, 3.02], [15.5, 3.24], [19.6, 3.5]];
// Words, from when to when, their size, and how they come: folded small between mirrors, plainly, or broken by the facets.
const lines = [
  { text: ["Turn it until"], from: 3.75, to: 6.75, size: 98, how: "folded" },
  { text: ["it makes sense"], from: 6.95, to: 9.45, size: 98, how: "folded" },
  { text: ["OPEN", "CAPTIONS"], from: 10.1, to: 13.4, size: 64, grows: 100, how: "plain" },
  { text: ["Same words,", "another view"], from: 13.4, to: 16.5, size: 108, how: "broken" },
  { text: ["open captions"], from: 16.9, to: 19, size: 84, how: "plain" },
];

// 1. What lies on the strip of glass. Each is a piece of code that says, at "q", a place in pixels from its
// middle, the colour "c", how high it stands ("high", pixels), how wet it is ("gloss") and how much
// light comes through it from behind ("clear"). "focus" is the height that is sharp; the rest goes soft.
const SPECIMENS = {
  orange: { focus: 26, code: `
      c = vec3(.2, .012, .02) * (.5 + fine); high = 2.; clear = .5;
      for (int i = 0; i < 5; i++) {
        float n = float(i); vec2 mid = i == 0 ? vec2(330, 250) : i == 1 ? vec2(-380, 200) : i == 2 ? vec2(40, -400) : i == 3 ? vec2(-250, -250) : vec2(70, 10);
        vec2 o = spin(n * 1.7) * (q - mid); float r = length(o), a = atan(o.y, o.x), R = 236. + 26. * hash(vec2(n, 3.)) + 20. * (noise(o / max(r, 1.) * 1.7 + n * 7.) - .5) + 5. * (noise(o / max(r, 1.) * 9. + n) - .5);
        c *= 1. - .72 * smoothstep(R + 40., R - 2., r); if (r > R) continue;
        float part = (a / PI * .5 + .5) * 10. + .5 * (noise(o / max(r, 1.) * 2.3 + n * 5.) - .5), k = mod(floor(part), 10.), f = fract(part) - .5, wide = .6283 * r, inner = R - 21. - 5. * noise(o * .03);
        float d = min((.5 - abs(f)) * wide - 1. - 4.2 * hash(vec2(k, n)) * noise(vec2(r * .03, k)), inner - r - 17. * pow(abs(f) * 2., 7.)); d = min(d, r - 21. - 9. * noise(vec2(k, n) * 3.7)); d += 1.6 * (noise(o * .14) - .5);
        vec4 v = net(vec2(f * wide / 21. + .5 * noise(o * .03), r / 74. + 1.1 * f * f + hash(vec2(k, 7.)) * 9.) + k * 31., .95); float along = noise(vec2(f * wide * .42, r * .025 + k)), core = smoothstep(.0, .3, v.x);
        float blood = smoothstep(.28, .8, fbm(o * .011 + n * 9. + k * .8) + .12 * (v.y - .5) + .1 * (hash(vec2(k, n + 4.)) - .5));
        vec3 flesh = mix(vec3(1., .34, .02), vec3(.6, .015, .035), blood); flesh *= .78 + .34 * core * (.3 + v.z) + .06 * along; flesh = mix(flesh, flesh * 1.15 + vec3(.14, .07, .035), .5 * smoothstep(.07, .0, v.x)); flesh += vec3(.34, .16, .05) * smoothstep(.25, .45, v.x);
        flesh = mix(flesh, vec3(1., .55, .25), .4 * smoothstep(9., 0., d));
        vec3 pith = vec3(1., .86, .68) * (.56 + .34 * fbm(o * .12)); pith = mix(pith, vec3(1., .62, .36), .5 * smoothstep(5., 0., -d)); float zest = smoothstep(R - 11., R - 7., r + 3. * noise(o * .2)); pith = mix(pith, vec3(.96, .4, .03) * (.7 + .5 * noise(o * .25)), zest);
        float in_ = smoothstep(-1.5, 2.5, d); c = mix(pith, flesh, in_) * mix(.86, 1., smoothstep(R, R - 30., r)); high = 10. + 4. * n + mix(7., 2. + 7. * sqrt(core) * (.6 + .6 * v.y) + .5 * along, in_) + 1.2 * tooth; clear = mix(.35, .72, in_); gloss = 1. * in_;
      }` },

  feather: { focus: 26, code: `
      c = vec3(.012, .02, .018); high = 0.;
      for (int i = 0; i < 4; i++) {
        float n = float(i); vec2 mid = i == 0 ? vec2(-330, 150) : i == 1 ? vec2(300, 330) : i == 2 ? vec2(210, -250) : vec2(-60, 40); vec2 o = spin(i == 0 ? .7 : i == 1 ? -.5 : i == 2 ? 2.6 : -.12) * (q - mid); float x = abs(o.x), side = sign(o.x);
        float s = o.y + .62 * x + .0011 * x * x * smoothstep(-300., 200., o.y) + 8. * (noise(vec2(x * .006, o.y * .012 + n * 9.)) - .5), row = floor(s / 7.6), f = fract(s / 7.6) - .5, m = hash(vec2(row, side + n * 5.)), m2 = hash(vec2(row, side + 40. + n));
        vec2 e = vec2(o.x, o.y + 16. + (m - .5) * 15.); float far = length(e * vec2(1., .84)) * (1. + .06 * (m2 - .5)), tall = 246. + 80. * m + 30. * m2;
        float loose = smoothstep(150., 330., far), body = smoothstep(.5, .5 - mix(.06, .3, loose) * smoothstep(.3, .8, m2 + .6 * loose), abs(f + .16 * loose * sin(x * .03 + m * 9.)) + .22 * loose), on = body * smoothstep(tall, tall - 30., far) * smoothstep(-330., -290., -s);
        float barbs = sin((x + abs(f) * 9.) * (1. + .5 * m2) + m * 6.), heart = length(vec2(o.x, o.y + 4. - 26. * exp(-x * x * .0016) * smoothstep(20., -60., o.y))) + (m - .5) * 8.;
        vec3 dye = mix(vec3(.07, .035, .42), vec3(.02, .05, .22), m2); dye = mix(dye, vec3(.0, .52, .62), smoothstep(50., 60., heart)); dye = mix(dye, vec3(.02, .72, .6), smoothstep(66., 90., far)); dye = mix(dye, vec3(.62, .3, .06), smoothstep(97., 107., far)); dye = mix(dye, vec3(.78, .46, .12), smoothstep(120., 150., far) * (.6 + .4 * m)); dye = mix(dye, vec3(.86, .74, .2), smoothstep(158., 165., far)); dye = mix(dye, vec3(.1, .46, .16), smoothstep(170., 180., far)); dye = mix(dye, vec3(.56, .52, .08), smoothstep(192., 204., far)); dye = mix(dye, vec3(.16, .3, .07), smoothstep(214., 250., far)); dye = mix(dye, vec3(.24, .13, .06), smoothstep(270., 330., far));
        float sheen = smoothstep(.3, .72, fbm(vec2(x * .006, s * .03) + n * 5.) + .16 * (m - .5) + .12 * sin(x * .021 + m * 4.)); dye *= .34 + 1.25 * sheen * (.75 + .5 * m2); dye += dye * dye * 1.2 * smoothstep(.35, .0, abs(f - .08)) * sheen; dye *= .8 + .22 * barbs; dye = mix(dye, dye.bgr * .7 + vec3(.0, .12, .16), .16 * smoothstep(.6, 1., sheen));
        float shaft = smoothstep(2.6 + .008 * o.y, 1.4 + .004 * o.y, x) * smoothstep(40., 90., o.y); c = mix(mix(c * (1. - .4 * smoothstep(tall + 26., tall - 20., far)), dye * .42, smoothstep(.75, .3, loose) * smoothstep(tall, tall - 40., far) * smoothstep(-330., -290., -s)), dye, on); high = mix(high, 8. + 6. * n + 1.5 * dome(f * 2.) + .7 * barbs, on); c = mix(c, vec3(.4, .27, .13) * (.7 + .5 * fine), shaft); high = mix(high, 16. + 6. * n, shaft); gloss = mix(gloss, .16, on);
      }` },

  leaf: { focus: 20, code: `
      vec2 o = spin(.5) * (q - vec2(-30, 20)); o.y += .00042 * o.x * o.x; float up = abs(o.y), side = sign(o.y), s = (o.x - up * .72 - .0006 * up * up) / 118. + .5 * step(0., o.y) + .14 * (fbm(o * .008) - .5), f = (.5 - abs(fract(s) - .5)) * 94., k = floor(s);
      float mid = up - 6.5 + .004 * o.x, second = f - 1. - 3.2 * smoothstep(420., 0., up);
      vec4 third = net(vec2((o.x - up * .7) / 34., up / 46.) + 5. * vec2(k, side) + .5 * (fbm(o * .02) - .5), .85), fourth = net(o / 10.5 + .8 * noise(o * .05), .9), fifth = net(o / 4.1, .9);
      float vein = max(smoothstep(1.5, -1.5, mid), smoothstep(1.2, -1.2, second)), small = smoothstep(.085, .03, third.x), tiny = smoothstep(.12, .03, fourth.x);
      vec3 green = mix(vec3(.1, .27, .01), vec3(.36, .53, .03), smoothstep(.3, .7, soft + .3 * (third.y - .5) + .18 * (fourth.y - .5))); green *= .66 + .22 * fourth.z + .3 * smoothstep(0., .3, fifth.x) + .16 * third.z; green = mix(green, vec3(.6, .72, .16), .34 * tiny); green = mix(green, vec3(.7, .8, .24), .62 * small); green = mix(green, vec3(.76, .82, .36), vein);
      green = mix(green, vec3(.6, .36, .06), .85 * smoothstep(.63, .7, fbm(o * .013 + 40.) + .05 * fourth.y)); green = mix(green, vec3(.2, .1, .02), smoothstep(.7, .74, fbm(o * .013 + 40.)));
      c = green * (.7 + .6 * smoothstep(.25, .8, fbm(q * .0036 + 7.)));
      vec2 e = q - vec2(330, -330); float turn_ = atan(e.y, e.x) * 17., over = length(e) - 425. - 16. * fract(turn_) * (.6 + .8 * hash(vec2(floor(turn_), 2.))) + 22. * noise(q * .012); c *= mix(vec3(.2, .36, .16), vec3(1), smoothstep(-1.5, 2.5, over)); c *= 1. - .3 * smoothstep(16., 0., over) * step(0., over);   // another leaf lies behind it
      high = 16. - 2. * tiny - 3. * small + 2.4 * smoothstep(.0, .5, third.x) + 9. * smoothstep(5., -6., mid) + 5. * smoothstep(3., -2., second) + .7 * tooth; clear = .74; gloss = .25;
      dew(c, q, 132., .42);` },

  wing: { focus: 40, paint: butterfly, extent: 780, code: `
      vec3 far = mix(vec3(.004, .01, .032), vec3(.008, .035, .1), smoothstep(.25, .7, fbm(q * .0026 + 3.)));
      for (int i = 0; i < 16; i++) { float n = float(i); vec2 h = hash2(vec2(n, 5.)), o = spin(3. * h.x) * (q - (hash2(vec2(n, 9.)) - .5) * vec2(2100., 2000.)) * vec2(1., .55 + .5 * h.y); float R = 90. + 130. * h.x; far = mix(far, n < 11. ? mix(vec3(.006, .05, .07), vec3(.012, .03, .13), h.y) : mix(vec3(.2, .06, .3), vec3(.1, .1, .42), h.y), (n < 11. ? .6 : .5) * smoothstep(R * 1.25, R * .1, length(o))); }
      for (int i = 0; i < 5; i++) { float n = float(i); vec2 o = spin(.5 * n - 1.1) * q - vec2(300. * (hash(vec2(n, 77.)) - .5) + 170. * n - 340., 0.); o.x += .0004 * o.y * o.y * (hash(vec2(n, 78.)) - .5); float w = 16. + 26. * hash(vec2(n, 79.)); far = mix(far, mix(vec3(.01, .07, .08), vec3(.02, .04, .16), hash(vec2(n, 80.))), .7 * smoothstep(w * 1.6, w * .3, abs(o.x))); }   // stems, far out of focus
      far += vec3(.12, .17, .24) * grit(q, 58., .3);
      vec2 o = vec2(abs(q.x), q.y) / 1.7; vec4 here = drawn(o); float low = smoothstep(-40., 20., o.y - .02 * o.x), fur = smoothstep(96., 50., o.x + .1 * abs(o.y + 40.)) + step(o.y, -150.) * smoothstep(125., 90., o.x);
      vec2 g = spin(mix(.55, -.62, low)) * o + 5. * vec2(noise(o * .021), noise(o * .021 + 9.)); float row = floor(g.x / 5.4), col = floor(g.y / 3.7 + .5 * mod(row, 2.)); vec2 id = vec2(row, col + 500. * low), m = hash2(id), in_ = vec2(fract(g.x / 5.4), fract(g.y / 3.7 + .5 * mod(row, 2.)) - .5);
      vec2 mid = o + spin(-mix(.55, -.62, low)) * ((vec2(.5, 0) - in_) * vec2(5.4, 3.7)); vec4 tile = drawn(mid + 3. * (m - .5)); if (m.x > .988) tile = drawn(mid + 34. * (m.yx - .5));
      float tip = smoothstep(.0, .2, in_.x) * smoothstep(.5, .3, abs(in_.y) + .16 * in_.x * in_.x), rib = sin(in_.y * 32. + m.x * 6.); vec3 scale = pow(tile.rgb / max(tile.a, .02), vec3(2.2)); scale *= (.72 + .5 * m.y) * (.6 + .42 * tip + .14 * in_.x) * (1. + .07 * rib) * (.85 + .3 * soft); scale += .06 * vec3(.5, .6, 1.) * smoothstep(.6, 1., m.x) * tip;
      vec3 near = pow(here.rgb / max(here.a, .02), vec3(2.2)); fur = clamp(fur, 0., 1.); vec3 it = mix(scale, near, fur); float on = here.a; c = mix(far, it, on); high = mix(0., 38. + .8 * in_.x * tip * (1. - fur) + 12. * smoothstep(.0, 1., fur) * dome(min(o.x / 60., 1.)) + 5. * fur * dot(near, vec3(.6)) + 4. * (fbm(o * .01) - .5), on); clear = mix(.9, .1, on); gloss = .1 * on;` },

  diatoms: { focus: 24, code: `
      c = vec3(.002, .005, .012) + vec3(.004, .014, .036) * smoothstep(.35, .8, fbm(q * .0035)) + vec3(.1, .13, .16) * grit(q, 21., .1) * .5; clear = 1.; high = 24.;
      for (int i = 0; i < 2; i++) {
        float wide = i == 0 ? 280. : 560.; vec4 k = cells(q / wide + float(i) * 7.3, .5); vec2 id = who; float kind = id.x, size = wide * (i == 0 ? .15 : .33 + .08 * id.y); vec2 o = spin(6.28 * id.y) * k.zw * wide; o *= 1. + .05 * (noise(o * 5. / size + id * 50.) - .5); float r = length(o), a = atan(o.y, o.x), on, light, rim, thick;
        vec3 tint = id.y < .42 ? vec3(.03, .66, .74) : id.y < .7 ? vec3(1., .55, .14) : vec3(.26, .24, 1.);
        if (kind < .6) {                                                              // a round one: a sieve with ribs, a rosette and a rim
          float x = r / size, n = floor(20. + 16. * id.y), ring = floor(x * 9.); vec4 h = net(vec2(a * floor(ring * 6. + 4.) / 6.2832, x * 9.), .4); vec4 g = net(o / (size * .062), .35);
          float hole = smoothstep(.16, .3, g.x), rib = pow(abs(cos(a * n * .5)), 14.); thick = x; light = (1. - .86 * hole) * (.26 + .5 * smoothstep(.2, .9, x)) + .28 * rib * smoothstep(.25, .5, x); light += .7 * smoothstep(.12, .1, abs(x - .13)) * (1. - .7 * hole); light *= 1. - .6 * smoothstep(.05, .0, abs(x - .58));
          rim = smoothstep(.035, .0, abs(x - .97)) + .6 * smoothstep(.02, .0, abs(x - .86)) + .5 * step(.86, x) * pow(abs(cos(a * n * 1.5)), 3.); on = smoothstep(1.01, .985, x); }
        else if (kind < .84) {                                                        // a boat: fine lines across, a slit along the middle
          vec2 z = o / size / vec2(.36, 1.22); float edge = 1. - z.y * z.y - abs(z.x) * (1. + .12 * z.y * z.y); thick = 1. - edge; float line = .5 + .5 * sin(o.y * 1.05 + abs(o.x) * .22 * sign(o.y)); light = (.16 + .6 * line * smoothstep(.1, .22, abs(z.x))) * (.5 + .6 * smoothstep(.9, .1, edge)); light += .8 * smoothstep(.09, .03, abs(abs(z.x) - .07)) * smoothstep(1., .8, abs(z.y)); light *= 1. - .7 * smoothstep(.16, .05, length(z * vec2(1., 3.)));
          rim = smoothstep(.09, .02, abs(edge - .05)); on = smoothstep(.0, .03, edge); }
        else {                                                                       // three corners, with a honeycomb
          float R = size * (.84 + .11 * cos(3. * a) - .022 * cos(6. * a)), x = r / R; vec4 g = net(o / (size * .1), .25); float hole = smoothstep(.12, .3, g.x); thick = x; light = (1. - .85 * hole) * (.3 + .6 * x * x) + .1; rim = smoothstep(.045, .0, abs(x - .95)); on = smoothstep(1.01, .98, x); }
        vec3 glass = mix(tint, tint.gbr * .8 + .15, .35 * smoothstep(.2, .9, thick)) * (light + .16) * (.35 + 1.3 * fbm(o * 3.4 / size + id * 40.)) + mix(tint, vec3(1), .4) * rim * (.15 + 1.1 * smoothstep(.25, .6, noise(o * 5. / size + id * 9.)));
        glass *= 1. - .75 * smoothstep(.62, .7, fbm(o * 7. / size + id * 70.)); glass += tint * .5 * smoothstep(.9, .0, r / size) * fbm(o * 5. / size + id * 20.);   // dirt, and light caught inside
        c = c * (1. - .55 * on) + glass * on * (i == 0 ? .4 : 1.7) + tint * .05 * pow(smoothstep(size * 2.1, size * .7, r), 2.); if (on > .02) high = i == 0 ? 24. + 20. : 24. + 16. * (hash(id * 999.) - .5) * step(.55, hash(id * 777.));
      }` },

  kiwi: { focus: 24, code: `
      c = vec3(.012, .022, .006); high = 2.;
      for (int i = 0; i < 6; i++) {
        float n = float(i - 2); vec2 mid = i == 0 ? vec2(400, -250) : i == 1 ? vec2(-450, -150) : i == 2 ? vec2(330, 200) : i == 3 ? vec2(-330, 260) : i == 4 ? vec2(150, -330) : vec2(-90, -40); vec2 o = spin(n * 2.1) * (q - mid) * vec2(1., 1.13); float r = length(o), a = atan(o.y, o.x); vec2 way = o / max(r, 1.); float R = 262. + 24. * (noise(way * 1.4 + n * 9.) - .5);
        c *= 1. - .75 * smoothstep(R + 34., R, r); if (r > R) continue;
        float x = r / R, core = 58. + 20. * noise(way * 2.2 + n) + 7. * noise(way * 9.), ray = noise(vec2((a + PI) * 24., r * .009 + n)), fineray = noise(vec2((a + PI) * 70., r * .02)), rib = pow(abs(cos((a + .1 * noise(way * 3.)) * 15.)), 6.);
        vec3 flesh = mix(vec3(.5, .69, .07), vec3(.24, .46, .015), smoothstep(.35, .95, x + .25 * (soft - .5))); flesh *= .66 + .45 * ray + .16 * fineray; flesh = mix(flesh, vec3(.8, .88, .4), .5 * rib * smoothstep(core, core + 20., r) * smoothstep(.8, .45, x)); flesh = mix(flesh, vec3(.12, .26, .01), .45 * smoothstep(.12, .0, abs(x - .5)) * (1. - rib));
        flesh = mix(vec3(.4, .45, .17) * (.85 + .25 * fbm(o * .06)), flesh, smoothstep(core - 6., core + 26., r + 14. * (ray - .5))); flesh = mix(flesh, vec3(.62, .78, .2), smoothstep(.9, .96, x)); flesh = mix(flesh, vec3(.3, .19, .06) * (.6 + .8 * noise(o * .4)), smoothstep(R - 5., R - 3., r)); high = 9. + 4. * n + 3. * ray + 1.2 * fineray; clear = .7; gloss = .8; c = flesh * mix(.8, 1., smoothstep(R, R - 26., r));
        for (int j = 0; j < 3; j++) {                                                 // seeds, each in its own little chamber
          float m = float(j), N = 15., p = (a + PI) / (2. * PI) * N + m / 3., s = mod(floor(p), N), h = hash(vec2(s, m + n * 7.)), at_ = core + 32. + 24. * m + 13. * (h - .5), bend = (fract(p) - .5 + .3 * (hash(vec2(s, m + 30.)) - .5)) * 2. * PI / N * r; vec2 z = vec2(bend, r - at_); if (h < .1) continue;
          z.x /= mix(5., 9.5, smoothstep(-15., 9., z.y)); z.y /= 15.; float e = length(z); c = mix(c, vec3(.66, .82, .3), .6 * smoothstep(1.75, 1.2, e)); float seed = smoothstep(1.03, .93, e); c = mix(c, vec3(.035, .018, .012), seed); c += seed * .5 * smoothstep(.4, .1, length(z + vec2(.3, .3))); high = mix(high, 13. + 4. * n + 6. * dome(e), seed); clear *= 1. - seed;
        }
      }` },

  agate: { focus: 20, code: `
      vec2 o = q - vec2(110, -60); float d = length(o * vec2(1., .72)) + 210. * (fbm(q * .0042 + 6.4) - .5) + 30. * (fbm(q * .021) - .5) + 3. * (noise(q * .2) - .5);
      float wide = noise(vec2(d * .021, 1.)), mid = noise(vec2(d * .068, 5.)), thin = noise(vec2(d * .27, 9.)), hair = noise(vec2(d * .8, 14.)), v = .5 * wide + .34 * mid + .2 * thin + .08 * hair; float cloud = fbm(q * .017 + 30.);
      c = mix(vec3(.01, .05, .2), vec3(.02, .28, .55), smoothstep(.3, .5, v)); c = mix(c, vec3(.12, .46, .62), smoothstep(.52, .62, v)); c = mix(c, vec3(.52, .62, .64), smoothstep(.68, .76, v)); c = mix(c, vec3(.5, .2, .05), .85 * smoothstep(.6, .72, thin) * smoothstep(.45, .65, wide)); c *= .76 + .3 * cloud + .16 * hair; c = mix(c, c * vec3(.7, .84, 1.), .5 * smoothstep(.45, .7, cloud));
      vec4 k = net(q / 25. + .4 * noise(q * .04), .95), k2 = net(q / 11., .95); float in_ = smoothstep(96., 90., d); vec3 quartz = mix(vec3(.16, .24, .4), vec3(.7, .76, .82), .7 * k.y * k.z + .3 * k2.y) * (.45 + .6 * k.z); quartz = mix(quartz, vec3(.12, .16, .3), .6 * smoothstep(.07, .0, k.x)); quartz += .6 * step(.86, k2.y) * k2.z; c = mix(c, quartz, in_); c = mix(c, vec3(1.), .6 * smoothstep(6., 0., abs(d - 97.)));
      high = mix(20. + .5 * hair, 9. + 9. * k.y * smoothstep(0., .4, k.x) + 5. * k2.y, in_); clear = mix(.62, .35, in_); gloss = mix(.12, .8, in_); float crack = smoothstep(1.4, .2, abs(o.y * .8 + o.x * .35 + 60. * (fbm(q * .01 + 70.) - .5) - 130.)); c = mix(c, vec3(.95, .9, .8), .35 * crack);` },

  seeds: { focus: 26, code: `
      c = mix(vec3(.012, .014, .06), vec3(.05, .03, .13), fbm(q * .004)); c += vec3(.1, .035, .02) * smoothstep(420., 40., length(q - vec2(130, 90))); clear = 1.; high = 26.;
      for (int i = 0; i < 4; i++) for (int j = 0; j < 9; j++) {                          // a dandelion's parachutes, four deep; a head may be wider than its cell
        float n = float(i), wide = i == 3 ? 520. : 210. + 40. * n; vec2 cell = floor(q / wide + n * 5.1) + vec2(j % 3, j / 3) - 1., id = hash2(cell + 57. + n * 31.), o = q - (cell + .5 + .6 * (hash2(cell + n * 13.) - .5) - n * 5.1) * wide; if (id.x > (i == 3 ? .45 : .8)) continue;
        float R = (i == 3 ? 190. : wide * .56) * (.8 + .3 * id.y); if (length(o) > R * 1.5) continue; o += 9. * (vec2(noise(o * .02 + id * 40.), noise(o * .02 + id * 70.)) - .5); float r = length(o), a = atan(o.y, o.x), many = floor(34. + 16. * id.y), bright = i == 0 ? .13 : i == 1 ? .3 : i == 2 ? 1. : .55;
        float part = (a / PI * .5 + .5) * many + .5 * (noise(vec2(r * .03, id.x * 60.)) - .5), k = mod(floor(part), many), h = hash(vec2(k, id.x * 900.)), h2 = hash(vec2(k, id.y * 700.)), tall = R * (.62 + .4 * h), up = r / tall, off = (fract(part + .5 * (h - .5)) - .5) * 6.2832 * r / many;
        off = min(abs(off), abs(abs(off) - 5. * smoothstep(.55, 1., up) * h2)); float thick = mix(1.9, .45, up) * (.5 + .8 * h2), ray = smoothstep(thick + .9, thick - .5, off) * smoothstep(1., .93, up) * (.25 + 1.1 * h * h2 + .5 * smoothstep(.5, 0., up)), down = smoothstep(9. * up, .5, off) * smoothstep(.35, .8, noise(vec2(r * .6, k * 9. + id.x * 90.))) * smoothstep(.15, .6, up) * smoothstep(1.02, .9, up);
        vec3 warm = mix(vec3(1., .72, .42), vec3(.56, .58, 1.), smoothstep(.1, .95, up + .4 * (id.y - .5))), veil = warm * (.2 * pow(max(1. - r / R, 0.), 1.5) + .1 * smoothstep(R, R * .7, r) * fbm(o * .03 + id * 9.));
        c = c * (1. - .55 * bright * smoothstep(R, R * .2, r)) + .72 * bright * (veil * 2. + warm * (1.1 * ray + .5 * down)); c += bright * vec3(1., .85, .6) * smoothstep(12., 0., r) * .8;
        if (r < R && bright > .4) high = i == 3 ? 26. + 60. : 26. + 26. * pow(r / R, 2.);
      }` },

  berry: { focus: 32, code: `
      vec4 k = cells(vec2(q.x / 86. + .16 * sin(q.y * .01), q.y / 78.), .42); vec2 o = k.zw * vec2(86., 78.), id = who; o = spin(.5 * (id.x - .5)) * o; float r = length(o * vec2(1.15, .9));
      float pit = smoothstep(40., 13., r); c = mix(vec3(.86, .035, .03), vec3(.58, .005, .02), smoothstep(.3, .7, soft)); c = mix(c, vec3(.95, .09, .05), .35 * smoothstep(.55, .8, fbm(q * .007 + 8.))); c *= .72 + .34 * fine + .2 * tooth; c *= 1. - .6 * pit; c += vec3(.12, .02, .01) * smoothstep(.55, .75, noise(q * .16));
      vec2 z = o / vec2(mix(10.5, 6.5, smoothstep(-10., 17., o.y)), 17.5); float e = length(z), seed = smoothstep(1.04, .92, e); vec3 gold = mix(vec3(.96, .7, .16), vec3(.62, .3, .04), smoothstep(.2, 1., e + .5 * (id.y - .5))) * (.75 + .4 * noise(o * .5)); if (id.x > .8) gold = mix(gold, vec3(.5, .55, .1), .6); c = mix(c * (1. - .5 * smoothstep(1.6, 1., e)), gold, seed);
      high = 40. - 20. * pit * pit + 2. * fine + .4 * tooth; high = mix(high, 22. + 7. * dome(e), seed); gloss = mix(.8, .5, seed); clear = .16 * (1. - seed);` },

  dahlia: { focus: 62, code: `
      c = vec3(.1, .006, .012); high = 0.; vec2 o = q - vec2(-120, -70); float r = length(o), a = atan(o.y, o.x);
      for (int i = 0; i < 13; i++) {
        float k = float(i), R = 900. * pow(.79, k), n = i < 3 ? 21. : i < 6 ? 18. : i < 9 ? 14. : 10., part = (a / PI * .5 + .5) * n + .5 * mod(k, 2.) + .13 * k, id = mod(floor(part), n), h = hash(vec2(id, k)), h2 = hash(vec2(id, k + 50.));
        float tip = R * (1. + .13 * (h - .5)), base = R * .3, y = (r - base) / (tip - base), x = (fract(part) - .5) * 2.1 + .3 * (h2 - .5) + .1 * sin(y * 4. + h * 6.), wide = 1.02 * pow(max(1. - pow(clamp(y, 0., 1.), 4.5), 0.), .62) * (.62 + .42 * sin(clamp(y, 0., 1.) * 2.5));
        float edge = (wide - abs(x)) * r * PI / n, on = smoothstep(-.8, 1.2, edge) * step(0., y) * step(y, 1.); c *= mix(1., .46 + .54 * smoothstep(0., 40. + .06 * R, max(-edge, (y - 1.) * (tip - base))), step(r, tip * 1.25)); if (on <= 0.) continue;
        float v = clamp(abs(x) / max(wide, .02), 0., 1.), line = noise(vec2(x * 13. + h * 40., y * 2.2)), thin = noise(vec2(x * 46. + h * 90., y * 5.)), mottle = fbm(vec2(x * 3., y * 5.) + h * 30.);
        vec3 p = mix(vec3(.42, .006, .03), vec3(.88, .1, .035), smoothstep(.1, .9, y + .35 * (mottle - .5))); p = mix(p, vec3(1., .5, .11), .85 * smoothstep(.72, 1.06, y + .22 * (line - .5) + .1 * v)); p *= .7 + .34 * line + .15 * thin; p = mix(p, vec3(1., .62, .34), .4 * smoothstep(.86, 1., v) * smoothstep(.2, .7, y)); p *= mix(.42, 1., smoothstep(.02, .55, y)) * (.84 + .3 * h2);
        c = mix(c, p, on); high = mix(high, 5. + 8.5 * k + 5. * v * v * smoothstep(1., .3, y) + 9. * y + 2. * line - 6. * smoothstep(.9, 1., y), on); clear = mix(clear, .5, on); gloss = .1;
      }` },
};

// Half a butterfly, wing and body to the right of x = 0. The mirror makes the other half.
function butterfly(g) {
  const edges = ["M12,-78 C150,-330 400,-474 660,-474 C736,-476 762,-430 738,-376 C694,-290 676,-196 632,-84 C616,-40 574,-20 520,-20 C360,-26 160,-8 14,14 Z", "M8,-34 C180,-70 430,-66 548,-22 C604,22 590,160 520,250 C486,296 440,300 408,340 C372,392 320,424 262,392 C160,322 50,190 10,96 Z"], [fore, hind] = edges.map((d) => new Path2D(d));
  const blur = (px) => { g.filter = px ? `blur(${px * g.getTransform().a}px)` : "none"; };
  const dot = (x, y, rx, ry, turn, colour) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); g.fillStyle = colour; g.fill(); };
  const eye = (x, y, s, turn) => { blur(2.5); [[1.34, "#1a0c08"], [1.12, "#e8b45a"], [.9, "#160a0c"], [.62, "#3c4fb4"], [.36, "#0d0a18"]].forEach(([k, colour]) => dot(x, y, s * k, s * k * .84, turn, colour)); blur(2); dot(x - s * .22, y - s * .16, s * .15, s * .12, turn, "#f3f1ff"); };
  function sheet(path, at, tints, veins, far) {
    g.save(); g.clip(path); blur(0);
    const tint = g.createRadialGradient(...at, 20, ...at, far); tints.forEach(([k, colour]) => tint.addColorStop(k, colour)); g.fillStyle = tint; g.fillRect(-40, -560, 900, 1100);
    blur(12); g.strokeStyle = "#1d0e0a"; g.lineWidth = 74; g.stroke(path); blur(3);
    veins.forEach(([x, y], i) => {
      g.strokeStyle = "rgba(38,16,8,.82)"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(...at); g.quadraticCurveTo(at[0] + (x - at[0]) * .5, at[1] + (y - at[1]) * .5 - 26 + 7 * i, x, y); g.stroke();
      const next = veins[i + 1]; if (!next) return; const mx = (x + next[0]) / 2, my = (y + next[1]) / 2, back = Math.hypot(mx - at[0], my - at[1]), ux = (at[0] - mx) / back, uy = (at[1] - my) / back, turn = Math.atan2(uy, ux) + 1.57;
      dot(mx + ux * 15, my + uy * 15, 15, 6.5, turn, "#ecd9b0"); dot(mx + ux * 42, my + uy * 42, 12, 8, turn, "#4a66c8"); dot(mx + ux * 74, my + uy * 74, 17, 21, turn, "rgba(30,12,8,.75)");
    });
    g.restore();
  }
  sheet(hind, [16, 20], [[0, "#4a2413"], [.24, "#8c3d16"], [.5, "#c8601d"], [.8, "#d9812c"], [1, "#a84c18"]], [[560, 4], [590, 74], [574, 160], [520, 250], [440, 306], [356, 392], [262, 392], [150, 312]], 640);
  g.save(); g.clip(hind); eye(420, 172, 58, .6); g.restore();
  g.save(); blur(16); g.globalAlpha = .55; g.fillStyle = "#0c0504"; g.translate(4, 16); g.clip(hind); g.fill(fore); g.restore();
  sheet(fore, [14, -40], [[0, "#4d2412"], [.2, "#9a4114"], [.45, "#d2631a"], [.72, "#e08a30"], [1, "#c06a22"]], [[700, -472], [748, -410], [716, -330], [694, -252], [668, -176], [638, -98], [590, -36], [430, -22]], 800);
  g.save(); g.clip(fore); blur(7);
  [[250, -236, 42, 30, -.75], [372, -330, 46, 34, -.6], [500, -392, 60, 34, -.4], [330, -180, 26, 34, .3], [420, -96, 26, 30, .4], [470, -238, 24, 26, .2]].forEach(([x, y, rx, ry, turn]) => dot(x, y, rx, ry, turn, "#1a0c09"));
  blur(4); [[312, -290, 14, 27, .5], [438, -372, 13, 24, .6], [560, -424, 12, 20, .7]].forEach(([x, y, rx, ry, turn]) => dot(x, y, rx, ry, turn, "#efdcae")); eye(588, -318, 40, -.4); g.restore();
  // The fringe: short hairs of unequal length that stand out from the edge.
  blur(0); g.lineCap = "round";
  edges.forEach((d, which) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "path"); line.setAttribute("d", d); const all = line.getTotalLength();
    for (let s = 120, i = 0; s < all - 90; s += 1.7 + 1.3 * chance(i + .2), i++) {
      const { x, y } = line.getPointAtLength(s), next = line.getPointAtLength(s + 2), away = Math.atan2(next.y - y, next.x - x) - 1.57 + .7 * (chance(i + which * 900) - .5), long = 3 + 7 * chance(i + .4) ** 2, pale = Math.sin(s * .05) * .5 + chance(i + .7) > .55;
      g.strokeStyle = pale ? `rgba(206,180,140,${.2 + .4 * chance(i + .9)})` : `rgba(44,22,14,${.5 + .4 * chance(i + .9)})`; g.lineWidth = .7 + .9 * chance(i + .1); g.beginPath(); g.moveTo(x - 3 * Math.cos(away), y - 3 * Math.sin(away)); g.lineTo(x + long * Math.cos(away), y + long * Math.sin(away)); g.stroke();
    }
  });
  // The body, then its fur: tufts, dark at the root, that lie over each other from the tail up.
  g.strokeStyle = "#24130c"; g.lineWidth = 3; g.beginPath(); g.moveTo(8, -178); g.bezierCurveTo(24, -250, 60, -330, 104, -396); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(98, -386); g.lineTo(108, -404); g.stroke();
  const belly = g.createLinearGradient(0, 0, 40, 0); [[0, "#5a3620"], [.45, "#321a10"], [1, "#120906"]].forEach(([k, colour]) => belly.addColorStop(k, colour)); g.fillStyle = belly;
  blur(1.5); g.beginPath(); g.moveTo(-6, 0); g.bezierCurveTo(46, 40, 40, 200, 8, 292); g.lineTo(-6, 296); g.fill(); dot(0, -56, 44, 88, 0, "#26140c"); dot(0, -158, 27, 26, 0, "#1c0f09"); blur(0);
  const hair = (x, y, way, long, light, wide) => { g.strokeStyle = `hsla(${20 + 16 * light},${30 + 22 * light}%,${7 + 50 * light * light}%,.8)`; g.lineWidth = wide; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + long * .55 * Math.cos(way), y + long * .55 * Math.sin(way), x + long * Math.cos(way + .25), y + long * Math.sin(way + .25)); g.stroke(); };
  for (let i = 0; i < 3400; i++) {                                                  // the belly: rings, each a fringe over the next
    const row = i / 3400, y = 284 - 270 * row, k = chance(i), at = 36 * Math.sin(clamp((292 - y) / 292) ** .8 * 2.5), ring = (y / 27) % 1;
    hair(at * k, y, 1.5 - .55 * k + .5 * (chance(i + .6) - .5), 6 + 9 * chance(i + .8), clamp(.25 + .5 * ring + .35 * (chance(i + .9) - .5) - .35 * k), .5 + .5 * chance(i + .3));
  }
  for (let i = 0; i < 5200; i++) {                                                  // the back: from below, and out over the wings' roots
    const row = i / 5200, y0 = 44 - 224 * row, k = chance(i), at = 46 * Math.sqrt(Math.max(0, 1 - ((y0 + 66) / 122) ** 2)), tuft = chance(Math.floor(y0 / 13) * 7 + Math.floor(k * 5)), way = 1.45 - (1.15 + .5 * tuft) * k * (y0 > -20 ? .7 : 1.1) + .7 * (tuft - .5) + .3 * (chance(i + .6) - .5);
    hair(at * k ** .8, y0, way, 13 + 26 * tuft * chance(i + .8) + 10 * k, clamp(.2 + .6 * tuft * chance(i + .9) + .22 * (1 - k) + (chance(i + .15) > .97 ? .3 : 0)), .5 + .6 * chance(i + .3));
  }
  blur(1); dot(17, -168, 10, 14, .3, "#0c0706"); dot(21, -174, 2.4, 3.4, .3, "#6d7284"); blur(0);
}

const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const SIDE = 2400, form = canvas(1800, 1800), stuff = canvas(SIDE, SIDE * 2), lit = canvas(SIDE, SIDE), lens = canvas(SIDE, SIDE), makers = {};
const maker = (kind) => makers[kind] ??= stage.shader(stuff, `
    uniform sampler2D form; uniform float reach, extent; ${TOOLS}
    float high = 0., gloss = 0., clear = 0.; vec2 who;
    vec4 drawn(vec2 q) { return textureLod(form, q / extent * .5 + .5, 0.); }
    // Cells: how far the nearest middle and the next are, and the way from it. "who" is two chances of its own.
    vec4 cells(vec2 p, float loose) { vec2 i = floor(p), f = fract(p), best = vec2(9), to = vec2(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + .5 + loose * (hash2(i + g) - .5) - f; float far = length(o); if (far < best.x) { best = vec2(far, best.x); to = -o; who = hash2(i + g + 57.); } else best.y = min(best.y, far); } return vec4(best, to); }
    // A net: how far the nearest wall is, two chances of the cell's own, and how far its middle.
    vec4 net(vec2 p, float loose) {
      vec2 i = floor(p), f = fract(p), m = vec2(0), to = vec2(0); float best = 9., wall = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), o = g + .5 + loose * (hash2(i + g) - .5) - f; if (dot(o, o) < best) { best = dot(o, o); to = o; m = g; } }
      for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 g = m + vec2(x, y), o = g + .5 + loose * (hash2(i + g) - .5) - f, d = o - to; if (dot(d, d) > 1e-4) wall = min(wall, dot(.5 * (o + to), normalize(d))); }
      return vec4(wall, hash2(i + m + 91.), sqrt(best));
    }
    float grit(vec2 p, float step_, float much) { vec2 c = floor(p / step_), o = (fract(p / step_) - .25 - .5 * hash2(c)) * step_; return step(1. - much, hash(c + 3.)) * smoothstep(.8, -.8, length(o) - step_ * .2 * hash(c + 5.)) * (.4 + .6 * hash(c + 8.)); }
    // Dew: a drop is bright on the side away from the lamp, and what lies under it is larger.
    void dew(inout vec3 c, vec2 q, float step_, float much) {
      vec2 i = floor(q / step_), o = (fract(q / step_) - .3 - .4 * hash2(i)) * step_; if (hash(i + 9.) > much) return; float big = step_ * (.05 + .15 * pow(hash(i + 4.), 2.)), l = length(o) / big + .14 * (noise(o * .08 + i) - .5); if (l > 1.) { c *= 1. - .3 * smoothstep(1.3, 1., l); return; }
      c *= mix(.7, 1.45, smoothstep(-.8, .9, dot(o / big, vec2(.7)))) * (1. - .35 * smoothstep(.72, 1., l)); high += big * .7 * dome(l); gloss = 1.;
    }
    vec3 look(vec2 q) { float fine = fbm(q * .06), soft = fbm(q * .011), tooth = noise(q * .9); vec3 c = vec3(0); ${SPECIMENS[kind].code} return c; }
    void main() {
      vec2 uv = vec2(at.x, fract(at.y * 2.)); vec3 c = look((uv - .5) * 2. * reach); float h = clamp(high * ${SIDE / 2}. / reach + 8., 0., 255.);
      colour = at.y < .5 ? vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1) : vec4(floor(h) / 255., fract(h), (floor(clamp(gloss, 0., 1.) * 15.) * 16. + floor(clamp(clear, 0., 1.) * 15.)) / 255., 1);
    }`);

// 2. The photograph: a wide lamp from the upper left, light through the glass from behind, and a lens so
// near that only one height is sharp.
const photo = stage.shader(lit, `
    uniform sampler2D stuff;
    ivec2 on(vec2 q) { return ivec2(clamp(q, vec2(0), vec2(${SIDE - 1}))); }
    float tall(vec2 q) { vec2 h = texelFetch(stuff, on(q) + ivec2(0, ${SIDE}), 0).rg; return h.r * 255. + h.g; }
    float around(vec2 q, float lod) { return textureLod(stuff, vec2(q.x / ${SIDE}., clamp(q.y / ${SIDE}., .02, .98) * .5 + .5), lod).r * 255. + .5; }
    vec3 shot(vec2 q) {
      vec3 base = pow(texelFetch(stuff, on(q), 0).rgb, vec3(2.2)); float h = tall(q), both = texelFetch(stuff, on(q) + ivec2(0, ${SIDE}), 0).b * 255., gloss = floor(both / 16.) / 15., clear = mod(both, 16.) / 15.;
      vec2 slope = vec2(tall(q + vec2(1.5, 0)) - tall(q - vec2(1.5, 0)), tall(q + vec2(0, 1.5)) - tall(q - vec2(0, 1.5))) / 3.; slope /= 1. + .45 * length(slope);
      vec3 n = normalize(vec3(-slope, 1)), l = normalize(vec3(-.5, -.52, .78)); float open = 1., hollow = 1.;
      for (int i = 1; i <= 12; i++) { float t = float(i) * (1.6 + float(i) * .22); open = min(open, 1. - .7 * clamp((tall(q + l.xy / length(l.xy) * t) - h - t * l.z / length(l.xy) * .6 - .6) / (3. + t * .5), 0., 1.)); }
      for (int i = 2; i < 7; i++) hollow *= 1. - .42 * clamp((around(q, float(i)) - h) / (6. * exp2(float(i) * .8)), 0., 1.);
      vec3 lamp = vec3(1.08, 1., .9) * (.25 + .75 * max(dot(n, l), 0.) / l.z) * open * .86 + vec3(.26, .29, .34) * hollow;
      vec3 c = base * mix(lamp, vec3(1.16) * (.62 + .38 * hollow) * (.8 + .2 * max(dot(n, l), 0.) / l.z), clear); float shine = max(dot(n, normalize(l + vec3(0, 0, 1))), 0.); c += gloss * open * (pow(shine, 160.) * .55 + pow(shine, 24.) * .05) * vec3(.95, .96, 1.);
      return c / (1. + .16 * max(max(c.r, c.g), c.b)) * 1.12;
    }
    void main() { colour = vec4(pow(clamp(shot(at * ${SIDE}.), 0., 1.), vec3(1. / 2.2)), 1); }`);
const near = stage.shader(lens, `
    uniform sampler2D stuff, lit; uniform float focus, fine; ${TOOLS}
    void main() {
      vec2 q = at * ${SIDE}.; float h = textureLod(stuff, vec2(at.x, clamp(at.y, .02, .98) * .5 + .5), 3.).r * 255. + .5, off = min(abs(h - 8.5 - focus * fine) * .1 / sqrt(fine), 9.), turned = 6.28 * hash(q), all = 0.; vec3 c = vec3(0);
      for (int i = 0; i < 14; i++) { float a = float(i) * 2.39996 + turned; vec3 s = pow(textureLod(lit, (q + off * sqrt((float(i) + .5) / 14.) * vec2(cos(a), sin(a))) / ${SIDE}., 0.).rgb, vec3(2.2)); float w = 1. + 2. * dot(s, s); c += s * w; all += w; }
      colour = vec4(pow(c / all, vec3(1. / 2.2)), 1);
    }`);
// A picture is made once and kept until two others have been needed.
const slides = [canvas(SIDE, SIDE), canvas(SIDE, SIDE)].map((print) => ({ print, ink: print.getContext("2d") })), pen = form.getContext("2d");
function slide(kind, reach, other) {
  let it = slides.find((one) => one.kind === kind);
  if (!it) {
    it = slides.find((one) => one !== other); it.kind = kind;
    if (SPECIMENS[kind].paint) { pen.reset(); pen.setTransform(900 / SPECIMENS[kind].extent, 0, 0, 900 / SPECIMENS[kind].extent, 900, 900); SPECIMENS[kind].paint(pen); }
    maker(kind)(SPECIMENS[kind].paint ? { form, reach, extent: SPECIMENS[kind].extent } : { reach }); photo({ stuff }); near({ stuff, lit, focus: SPECIMENS[kind].focus, fine: SIDE / 2 / reach }); it.ink.drawImage(lens, 0, 0);
  }
  return it;
}

// 3. The tube: mirrors, lens and film.
const look = stage.shader(document.getElementById("glass"), `
    uniform sampler2D before, now, words, guest; uniform vec4 bug; uniform float side, turn, half_, wasHalf, beat, frame, pane, tilt, ink, broken, iris, hollow, wide, slip; uniform vec2 slide, was, reach, way; uniform float behind, edge; ${TOOLS}
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    // Three mirrors in a triangle: what is outside is what you see inside, turned over. Also how far
    // the nearest mirror is, and how many times light was turned. "slack" is how far each stands out of line.
    vec4 fold(vec2 p, float side, float slack) {
      float wall = side * .288675, turns = 0.; vec2 a = vec2(0, 1), b = vec2(.8660254, -.5), c = vec2(-.8660254, -.5);
      for (int i = 0; i < 12; i++) {
        float x = dot(p, a) - wall; if (x > 0.) { p -= 2. * x * a; p.x += slack; turns++; }
        float y = dot(p, b) - wall; if (y > 0.) { p -= 2. * y * b; p += slack * vec2(.4, .7); turns++; }
        float z = dot(p, c) - wall; if (z > 0.) { p -= 2. * z * c; p -= slack * vec2(.6, -.5); turns++; }
      }
      return vec4(p, wall - max(dot(p, a), max(dot(p, b), dot(p, c))), turns);
    }
    // Half a thing lies with its middle along a mirror; "beat" closes its wings a little.
    vec2 lie(vec2 p, float half_) { return half_ > .5 ? vec2((side * .288675 - p.y) / beat, -p.x) : p; }
    vec3 through(vec2 p, float lod) {
      vec2 at_ = p - way * wide * behind, q = lie(at_, half_) + slide;
      if (wide > 0.) {                                                               // two pieces lie end to end on one strip, and the strip is pushed
        float seam = dot(at_, way) + wide * .5 + 9. * (noise(q * .03) - .5);
        if (edge > 0.) return mix(light(textureLod(before, (lie(at_ + way * wide, wasHalf) + was) / reach.x * .5 + .5, lod).rgb), light(textureLod(now, q / reach.y * .5 + .5, lod).rgb), smoothstep(-edge, edge, seam + 2.2 * edge * (fbm(q * .006) - .5)));   // two waters mix
        if (seam < 0.) return light(textureLod(before, (lie(at_ + way * wide, wasHalf) + was) / reach.x * .5 + .5, lod).rgb) * (1. - .55 * exp(seam * .09));
        return light(textureLod(now, q / reach.y * .5 + .5, lod).rgb) * (1. - .4 * exp(-seam * .12));
      }
      vec3 c = light(textureLod(now, q / reach.y * .5 + .5, lod).rgb);
      if (bug.w > 0.) {                                                              // a beetle walks over it, and so all its pictures walk
        vec2 o = spin(-bug.z) * (q - bug.xy) / bug.w; if (max(abs(o.x), abs(o.y)) < 1.2) { c *= 1. - .6 * textureLod(guest, (o - spin(-bug.z) * vec2(.1, .14)) * .5 + .5, 4.2).a; vec4 b = textureLod(guest, o * .5 + .5, max(lod, 1.)); c = mix(c, light(b.rgb / max(b.a, .02)), b.a); }
      }
      return c;
    }
    vec3 seen(vec2 p, float lod) {
      vec4 f = fold(p, side, 1.1); vec3 c = through(f.xy, lod);
      if (f.w > 0.) c = mix(c, through(f.xy + vec2(4., -3.), lod + 1.4), .16);          // silver lies behind glass, and the glass has a face too
      return c * pow(vec3(.95, .965, .955), vec3(min(f.w, 5.))) * mix(.8, 1., smoothstep(0., 2.5 + 2. * noise(f.xy * .1), f.z));
    }
    float read_(vec2 w) { return textureLod(words, w / vec2(1920, 1080) + .5, .4).a; }

    void main() {
      vec2 weave = .8 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), px = at * vec2(1920, 1080), p = px - vec2(960, 540) + weave; float far = length(p / vec2(1.3, 1.)), rim = smoothstep(240., 780., far + 60. * dot(normalize(p + 1e-3), vec2(.8, -.5)));
      mat2 tube = spin(turn); vec2 mid = vec2(0, slip);
      // Sharp in the middle; toward the rim the lens goes soft and splits colours.
      float r = 1. + 7.5 * rim * rim, turned = 6.28 * hash(px); vec2 off = p * (.003 + .01 * rim) * rim * .5; vec3 c = vec3(0);
      for (int i = 0; i < 16; i++) { float k = (float(i) + .5) / 16., a = float(i) * 2.39996 + turned; vec2 o = r * sqrt(k) * vec2(cos(a), sin(a)); float split = float(i % 3) - 1.; c += seen(tube * (p + o - off * split) + mid, log2(max(r * .55, 1.)) + .3) * (split < 0. ? vec3(2.6667, 0, 0) : split > 0. ? vec3(0, 0, 3.2) : vec3(0, 3.2, 0)); }
      c /= 16.;
      vec4 f = fold(tube * p + mid, side, 0.); c += (through(f.xy, 5.) + through(f.xy, 6.6)) * vec3(.05, .034, .028);        // bright light spreads in the glass
      c = pow(c, vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .28) * (1.05 - .3 * rim);
      c *= mix(1., smoothstep(170., 560., length(p * vec2(.6, 1.1))), hollow);
      // The words go through mirrors of their own, or through loose facets that turn until they lie flat.
      vec2 w = fold(spin(tilt) * (p - vec2(0, -pane * .12)), pane, 0.).xy + vec2(0, -pane * .12); vec3 t;
      if (broken > 0.) { vec2 g = mat2(1., 0., -.57735, 1.1547) * (p + vec2(40., 25.)) / 175.; vec2 id = floor(g); id = id * 2. + vec2(step(1., fract(g.x) + fract(g.y)), 0.); vec2 to = (hash2(id + 31.) - .5) * vec2(230., 96.) * broken; t = vec3(read_(w + to), read_(w + to * 1.09), read_(w + to * 1.18)); }
      else { vec2 rag = .7 * vec2(noise(px * .4) - .5, noise(px * .4 + 50.) - .5); t = vec3(.25 * (read_(w + rag + vec2(.5)) + read_(w + rag - vec2(.5)) + read_(w + rag + vec2(.5, -.5)) + read_(w + rag + vec2(-.5, .5)))); }
      c *= 1. - .5 * min(1., 1.6 * textureLod(words, w / vec2(1920, 1080) + .5, 5.6).a) * ink; c = mix(c, vec3(.985, .98, .965), t * ink);
      c *= smoothstep(iris, iris - 260., far + 5. * noise(p * .02)); c = c * vec3(.965, .96, .95) + vec3(.016, .015, .018);
      float bright = dot(c, vec3(.3, .55, .15)), g = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) g += (hash(px + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22);
      c += (.01 + .06 * sqrt(clamp(bright, 0., 1.)) * (1.12 - bright)) * g; colour = vec4(clamp(c, 0., 1.), 1);
    }`);

// A green beetle, head up, on a canvas of its own; "gone" is how far it has walked, in its own lengths.
const guest = canvas(384, 384), b = guest.getContext("2d");
function beetle(gone) {
  b.reset(); b.setTransform(1.92, 0, 0, 1.92, 192, 192); b.lineCap = b.lineJoin = "round";
  const oval = (x, y, rx, ry, colour) => { b.beginPath(); b.ellipse(x, y, rx, ry, 0, 0, 7); b.fillStyle = colour; b.fill(); };
  const shell = (x, y, r, stops) => { const it = b.createRadialGradient(x, y, 2, x, y, r); stops.forEach(([k, colour]) => it.addColorStop(k, colour)); return it; };
  const green = [[0, "#d8ffd0"], [.12, "#62c46a"], [.4, "#1c7a3c"], [.75, "#0b4526"], [1, "#04190f"]];
  for (const side of [-1, 1]) [[-24, -44, -62], [-4, 2, 14], [16, 44, 66]].forEach(([y0, y1, y2], i) => {
    const step = (gone * 3 + ((i + (side > 0)) % 2) * .5) % 1, swing = step < .6 ? 9 - 18 * step / .6 : -9 + 18 * soft((step - .6) / .4), up = step > .6 ? Math.sin((step - .6) / .4 * Math.PI) * 4 : 0;
    b.strokeStyle = "#0c2416"; b.lineWidth = 6; b.beginPath(); b.moveTo(side * 24, y0); b.lineTo(side * (46 - up), y1 - swing * .6); b.stroke(); b.lineWidth = 3.6; b.lineTo(side * (56 - up), y2 - swing); b.stroke(); b.lineWidth = 2; b.lineTo(side * (63 - up), y2 - swing + (i ? 8 : -8)); b.stroke();
  });
  b.strokeStyle = "#0c2416"; b.lineWidth = 2.6; for (const side of [-1, 1]) { b.beginPath(); b.moveTo(side * 7, -66); b.quadraticCurveTo(side * 18, -78, side * (22 + 2 * Math.sin(gone * 9)), -86); b.stroke(); oval(side * (23 + 2 * Math.sin(gone * 9)), -87, 4, 5, "#1a2a1a"); }
  oval(0, -60, 15, 13, shell(-5, -65, 22, green)); oval(0, -40, 29, 21, shell(-10, -48, 46, green)); oval(0, 14, 38, 52, shell(-14, -10, 82, green));
  b.strokeStyle = "rgba(2,16,8,.8)"; b.lineWidth = 1.6; b.beginPath(); b.moveTo(0, -30); b.lineTo(0, 64); b.moveTo(-9, -36); b.lineTo(0, -20); b.lineTo(9, -36); b.stroke();
  b.fillStyle = "rgba(220,235,205,.6)"; for (let i = 0; i < 16; i++) { b.beginPath(); b.ellipse((chance(i) - .5) * 58, 16 + 36 * chance(i + 40), .8 + 1.8 * chance(i + 70), .8, chance(i) * 3, 0, 7); b.fill(); }
  b.filter = "blur(3px)"; oval(-15, -4, 6, 15, "rgba(240,255,240,.75)"); oval(-11, -47, 6, 3, "rgba(240,255,240,.7)"); b.filter = "none";
}

const sheet = canvas(1920, 1080), g = sheet.getContext("2d");
const reaches = PLACES.map(([, kind, from, to]) => kind === "wing" ? 1330 : kind === "diatoms" ? 1010 : Math.ceil(Math.max(from, to) * .578 + 210));

stage.draw((t) => {
  const n = PLACES.findLastIndex(([at]) => at <= t + 1e-6), [start, kind, from, to, long] = PLACES[n], end = PLACES[n + 1]?.[0] ?? END, since = t - start;
  const size = (i, t) => { const [at, kind, from, to] = PLACES[i], end = PLACES[i + 1]?.[0] ?? END; return kind === "wing" ? from + (to - from) * clamp((t - at) / (OPEN[0] - at)) + (2140 - to) * soft((t - OPEN[0]) / (OPEN[1] - OPEN[0])) : from + (to - from) * late((t - at) / (end - at) / 1.5); };
  const place = (i, t) => { if (PLACES[i][1] !== "wing") return [46 * Math.sin(t * .5 + i * 2), 40 * Math.cos(t * .37 + i * 3)]; const k = soft((t - OPEN[0] + .1) / 1.05), s = t - PLACES[i][0]; return [(330 + 22 * s) * (1 - k), (-250 - 14 * s) * (1 - k) + 34 * k]; };
  const p = long ? clamp(since / long) : 1, moving = p < 1 && n > 0, last = Math.max(0, n - 1), k = 1 - soft(p) ** .8, angle = kind === "wing" ? 1.25 : n * 2.1 + .4, way = [Math.cos(angle), Math.sin(angle)];
  const side = moving ? size(last, start) + (size(n, start + long) - size(last, start)) * soft(p * 1.6) : size(n, t), wide = moving ? 2 * side * .578 + 130 : 0;
  const below = moving ? slide(PLACES[last][1], reaches[last]) : null, above = slide(kind, reaches[n], below), old = place(last, start), wing = kind === "wing";
  // The butterfly's wings move as it rests.
  const open = 1 - .05 * soft(Math.sin((t - 7.6) * 2.4) * .5 + .5) - .2 * Math.exp(-(((t - 9.12) / .09) ** 2)), slip = side * .288675 * between([[OPEN[0], 0], [OPEN[1], 1], [9.3, 1], [10.05, 0]], t);

  const said = lines.find((line) => t >= line.from && t < line.to); g.clearRect(0, 0, 1920, 1080);
  let pane = 2600, tilt = 0, ink = 0, broken = 0;
  if (said) {
    const since = t - said.from, size = said.size + ((said.grows ?? said.size) - said.size) * since / (said.to - said.from), q = clamp((t - said.to + .2) / .2);
    if (said.how === "folded") { const p = late(since / 1.15); tilt = 1.3 * (1 - p) + .4 * q ** 2; pane = 560 * 4.7 ** (p - .8 * q ** 2); ink = clamp(since * 3) * (1 - q ** 3); }
    if (said.how === "plain") ink = soft(since / .35) * (said.grows ? 1 : 1 - soft((t - said.to + .35) / .35));
    if (said.how === "broken") { broken = (1 - clamp(since / .85)) ** 2.4; broken = broken < .002 ? 0 : broken; ink = 1 - soft((t - said.to + .3) / .3); tilt = -.045 * soft((t - said.to + .75) / .75); }
    Object.assign(g, { fillStyle: "#fff", textAlign: "center", textBaseline: "alphabetic", font: `${size}px Charter`, letterSpacing: `${size * (said.grows ? .03 : -.02)}px` });
    stage.says(said.text.join(" "), () => said.text.forEach((line, i) => g.fillText(line, 960, 540 + size * (.32 + (i - (said.text.length - 1) / 2) * 1.08))));
  }
  const walk = t - 15.5, there = kind === "dahlia"; if (there) beetle(walk * .6);
  look({
    words: sheet, ...(there && { guest }), bug: there ? [place(n, t)[0] - 45 + 30 * walk, place(n, t)[1] - 300 - 26 * walk, .86 + .12 * Math.sin(walk * 1.3), 46] : [0, 0, 0, 0],
    now: above.print, ...(below && { before: below.print }), reach: [reaches[last], reaches[n]], frame: Math.floor(t * stage.fps + .01), side, turn: between(TURNS, t), slip, half_: +wing, wasHalf: +(moving && PLACES[last][1] === "wing"), beat: wing || PLACES[last][1] === "wing" ? open : 1, edge: kind === "diatoms" ? 150 : 0,
    slide: place(n, t), was: old, wide, way, behind: k, pane, tilt, ink, broken,
    iris: 820 + 900 * (soft((t - 3.3) / .9) - soft((t - CLOSE) / (END - CLOSE))),
    hollow: kind === "diatoms" ? soft((t - 9.9) / .5) : 0,
  });
});
