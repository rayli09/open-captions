// --- Change first ---------------------------------------------------------------------
const NAME = "Lookalike", TELLS = "finds pictures that rhyme", FACE = "Iowan Old Style";
// Three pictures at a time, left, middle, right, and when they change.
const SETS = [["paint", "sea", "fern"], ["petal", "section", "moon"], ["xray", "cloud", "record"], ["dune", "ice", "stamp"]];
const CUTS = [[0, 0], [14, 1], [30, 2], [45, 3], [61, 0], [76, 1], [92, 2], [108, 3], [125, null], [272, 0], [286, 1], [302, 2], [317, 3]].map(([frame, set]) => [frame / 30, set]);
// The line is drawn, the name stands, the line runs out to the right.
const DRAWN = [1.05, 2.65], NAMED = [142 / 30, 236 / 30], GONE = [6.6, 9.02];
const GROUND = "#f9f8f5", INK = "#191816";
// The line: how high it stands in the middle, how round it is, how far it goes to each side.
const APEX = 599, RADIUS = 2700, REACH = 898;
const SIDE = 356, TOP = 360, LEFT = [183, 782, 1381];

// Each sets the colour of its stuff (base), how high it stands in pixels (high) and how wet it
// is (gloss), from p, the place in the window from its middle, s, the way along the line, and
// d, how deep under it. sun: where the lamp is (right, down, up). glow: 1 is light by itself.
const STUFF = {
  paint: { sun: [-.7, -.5, .6], light: 1.2, shine: .25, bump: .55, size: .8, code: `
      float edge = d + 13. * (fbm(vec2(s * .02, 3.)) - .5) + 6. * (noise(vec2(s * .13, 1.)) - .5) + 3. * (noise(vec2(s * .4, 7.)) - .5), wild = 34. * (fbm(p * .045 + 6.3) - .5) + 4. * (noise(p * .24) - .5);
      float flake = max(36. - length((p - vec2(118., 12.)) * vec2(.8, 1.15)) + .75 * wild, 11. - length(p - vec2(66., 68.)) + .4 * wild), in_ = -max(edge, flake), mottle = fbm(p * .035 + 2.);
      if (in_ > 0.) {
        vec3 k = cells(bend(p * .0088 + 2.7, 1.3)); float crack = smoothstep(.011, .001, k.y) * smoothstep(.5, .62, noise(p * .012 + 4.3)) * smoothstep(.15, .4, noise(p * .09));
        base = mix(vec3(.94, .7, .13), vec3(.97, .77, .2), fbm(p * .009 + 2.)); base *= .95 + .1 * mottle + .05 * fbm(vec2(p.x * .3, p.y * .02)); base = mix(base, vec3(.78, .52, .16), .3 * smoothstep(.5, .75, fbm(vec2(p.x * .045, p.y * .007) + 12.)));
        base = mix(base, vec3(.4, .23, .09), .75 * crack); base = mix(base, vec3(.66, .38, .12), .55 * exp(-in_ / 5.) * smoothstep(.35, .7, noise(p * .06 + 5.))); base = mix(base, vec3(.5, .32, .14), .4 * grit(p, 9., .02)); base = mix(base, vec3(.99, .88, .5), .35 * smoothstep(.93, .97, noise(vec2(p.x * .9 + p.y * .1, p.y * .014 + 9.))));
        high = 5. + 2. * exp(-in_ / 6.) * noise(p * .05 + 3.) + 3. * fbm(p * .012); gloss = .3;
      } else {
        float down = -in_, lip = 7. * smoothstep(.45, .7, noise(p * .038 + 11.)); base = mix(vec3(.3, .19, .15), vec3(.46, .29, .2), fbm(p * .05)); base = mix(base, vec3(.47, .43, .4), .8 * smoothstep(.45, .6, fbm(p * .022 + 20.))); base *= .8 + .4 * fbm(p * .3 + 9.);
        base = mix(base, vec3(.2, .13, .11), .6 * max(smoothstep(.62, .7, fbm(p * .1 + 3.)), max(smoothstep(.56, .6, fbm(p * .028 + 13.)), smoothstep(.66, .72, fbm(p * .27 + 23.))))); base = mix(base, vec3(.8, .75, .66), smoothstep(lip, lip - 1.5, down)); high = 1. + 1.6 * fbm(p * .2) + 1.5 * step(down, lip);
      }` },
  sea: { glow: 1, grain: 1.05, code: `
      float up = -d, h = d + 2.4; vec3 sky = mix(vec3(.72, .69, .71), vec3(.37, .35, .43), smoothstep(-10., 230., up)); sky *= .93 + .16 * fbm(vec2(s * .006, up * .03) + 3.) ; sky = mix(sky, vec3(.8, .77, .77), .28 * smoothstep(.45, .75, fbm(vec2(s * .009 + 5., up * .045 + 2.))));
      vec2 w = vec2(s / h * 7., log(h) * 21.); float swell = fbm(w * vec2(.55, .6)), chop = fbm(w * vec2(1.9, 1.7) + 9.), calm = smoothstep(1., 26., d);
      float face = mix(.5, .62 * swell + .5 * chop, calm); float path = exp(-sq((s + 30.) / (34. + d * .9)));
      vec3 sea = mix(vec3(.035, .034, .055), vec3(.3, .29, .35), smoothstep(.34, .78, face)); sea = mix(sea, vec3(.33, .32, .37), .75 * exp(-d / 7.)); sea += vec3(.9, .86, .82) * path * (.16 * exp(-d / 26.) + .95 * sq(smoothstep(.52, .8, face))); sea *= 1. - .4 * smoothstep(40., 110., d);
      base = mix(sky, sea, smoothstep(-.6, .7, d + .5 * (noise(vec2(s * .2, 1.)) - .5)));` },
  fern: { glow: .82, sun: [-.6, -.6, .5], grain: 1.2, code: `
      float sweep = 9. * sin(s * .012) + 22. * (noise(vec2(s * .011, d * .22)) - .5) + 8. * (noise(vec2(s * .05, d * .6 + 7.)) - .5), wash = smoothstep(2.5, -2.5, d + sweep - 3.); wash *= 1. - .75 * smoothstep(-34., 4., d) * smoothstep(.5, .68, noise(vec2(s * .02 + 3., d * .5)));
      vec3 blue = mix(vec3(.035, .15, .33), vec3(.09, .29, .52), fbm(p * .012 + 5.)); blue *= .86 + .24 * fbm(vec2(s * .01, d * .2)); 
      vec2 o = turned(p - vec2(-128., 96.), -.78); o.y += .0011 * (o.x - 60.) * (o.x - 60.) - 4.; float all = 330., a = o.x, b = abs(o.y), side = sign(o.y), white = 0., thick = 0.;
      float c = a - b * .5 + 6. * step(0., o.y);
      for (int i = -1; i <= 1; i++) {
        float n = floor(c / 15.5) + float(i), at_ = (n + .5) * 15.5, r = at_ / all; if (r < 0. || r > 1.) continue; float long_ = 104. * pow(sin(PI * pow(mix(.16, 1., r), .72)), .85) * (.86 + .24 * hash(vec2(n, side))) + 5., y = c - at_ + 3. * sin(b * .05 + n), t = b / long_; if (t > 1.) continue;
        y += b * .13 * (hash(vec2(n, side + 4.)) - .5); float own = hash(vec2(n, side + 8.)), tooth = abs(fract(b / (5. + 2.4 * own) + .35 * sign(y) + own + 1.7 * noise(vec2(b * .055, n))) - .5) * 2., half_ = (4.9 + 2.9 * own) * pow(1. - t, .5 + .25 * own) * (.5 + .5 * sqrt(tooth)) * (.85 + .3 * noise(vec2(b * .12, n + side * 9.))), lies = mix(1., .52 + .5 * noise(vec2(b * .035 + own * 9., n)), step(.35, own)); white = max(white, smoothstep(.7, -.5 - 2. * step(.7, own), abs(y) - half_) * lies); thick = max(thick, smoothstep(1.1, .2, abs(y)));
      }
      float stalk = smoothstep(.6, -.5, b - 2.6 * (1. - a / all) - .4) * step(-60., a) * step(a, all); white = max(white, stalk); thick = max(thick, stalk);
      float print_ = white * (.8 + .2 * thick) * (.84 + .3 * fbm(p * .06 + 8.)); vec3 bare = card(p, vec3(.95, .93, .86)); base = mix(bare, blue * (.82 + .3 * fibres(p)), clamp(wash - .97 * print_, .05 * wash, 1.));
      base = mix(base, vec3(.2, .42, .6), .4 * exp(-sq((d + sweep - 1.) / 2.2))); base = mix(base, vec3(.42, .55, .62), .22 * smoothstep(.55, .7, fbm(p * .02 + 31.)) * step(0., d + sweep)); high = 3.4 * fibres(p);` },
  petal: { glow: 1, size: .75, grain: .8, soft: [5, 9, .8], code: `
      float rim = d + 9. * sin(s * .016 + .8) * .7 + 5. * (noise(vec2(s * .045, 3.)) - .5) + 1.5 * (noise(vec2(s * .2, 5.)) - .5) - 2., up = -rim; vec2 q = vec2(s + 610., d);
      float fold = noise(vec2(q.x * .0075 + up * .0024, up * .0036 + 2.)), hollow = smoothstep(.2, .85, fold); vec3 pink = mix(vec3(.72, .09, .2), vec3(.97, .55, .6), hollow); pink = mix(pink, vec3(.99, .8, .79), .8 * smoothstep(.55, .95, hollow) * smoothstep(300., 60., up)); 
      float fan = q.x / (1. + up * .0011) + 26. * (noise(vec2(q.x * .012, up * .009)) - .5), t = abs(fract(fan / 21.) - .5) * 2., fine = abs(fract(fan / 6.7 + .3 * noise(q * .03)) - .5) * 2.; pink = mix(pink, vec3(.62, .05, .17), .34 * smoothstep(.3, 0., 1. - t) * noise(vec2(floor(fan / 21.) * 3., up * .012)) + .1 * smoothstep(.5, 0., 1. - fine) * noise(q * vec2(.05, .01)));
      pink *= .94 + .12 * fbm(vec2(fan * .4, up * .05)); pink = mix(pink, vec3(1., .86, .84), .75 * exp(-max(up, 0.) / 5.) + .25 * exp(-max(up, 0.) / 26.)); 
      vec3 behind = mix(vec3(.2, .02, .06), vec3(.42, .05, .12), smoothstep(-90., 60., q.x - 60.)) * (.7 + .6 * noise(vec2(s * .02, d * .02))); behind *= mix(.45, 1., smoothstep(0., 34., rim)); base = mix(pink, behind, smoothstep(-.8, 1., rim));` },
  section: { glow: .78, sun: [-.7, -.5, .5], grain: 1.2, code: `
      base = card(p, vec3(.965, .935, .87)); base = mix(base, vec3(.82, .7, .5), .3 * smoothstep(.52, .8, fbm(p * .011 + 7.))); base = mix(base, vec3(.62, .42, .24), .38 * grit(p, 17., .09)); vec3 pen = vec3(.17, .13, .11);
      vec2 q = vec2(s, d) + 1.6 * (vec2(fbm(p * .05), fbm(p * .05 + 9.)) - .5); float land = q.y + 2.4 * sin(s * .045) + 7. * (noise(vec2(s * .024, 6.)) - .5) - 1.;
      if (land > 0.) {
        float fold = 26. * sin(s * .0155 + .6) + 8. * sin(s * .041), a = q.y - 16. - .25 * fold, b = q.y - 42. - .62 * fold, c = q.y - 68. - fold; float wet = .72 + .5 * fbm(p * .03 + 2.);
        vec3 tint = a < 0. ? vec3(.93, .8, .55) : b < 0. ? vec3(.93, .63, .56) : c < 0. ? vec3(.62, .74, .72) : vec3(.83, .52, .4); float rim = exp(-abs(a) / 2.) + exp(-abs(b) / 2.) + exp(-abs(c) / 2.); base *= mix(vec3(1), tint, clamp(.85 * wet + .3 * rim, 0., 1.));
        float ink = 0.; if (a < 0.) ink = grit(q, 5., .5) * step(.3, hash(floor(q / 5.) + 2.)); else if (b < 0.) ink = drawn(every(b, 5.2), .9, q); else if (c < 0.) { float row = floor(c / 9.); ink = max(drawn(every(c, 9.), 1.1, q), drawn(every(s + 9. * mod(row, 2.), 18.), 1., q) * step(-26., c)); } else { ink = drawn(every(s * .8 + q.y, 6.), 1., q); ink = max(ink, .8 * drawn(every(s * .8 - q.y, 11.), .9, q)); }
        ink = max(ink, drawn(a, 1.7, q)); ink = max(ink, drawn(b, 1.9, q)); ink = max(ink, drawn(c, 1.9, q)); float slip = s - 66. - .45 * d; ink = max(ink, drawn(slip, 2.2, q)); base = mix(base, pen, .88 * ink);
      }
      float ink = drawn(land, 2.6, q); ink = max(ink, drawn(every(s + land * .5, 7.5), 1., q) * step(land, 0.) * step(-3.6 - 3. * hash(vec2(floor(s / 7.5), 2.)), land));
      for (int i = 0; i < 5; i++) { float n = float(i); vec2 o = vec2(s - (-122. + 9. * n * (1. + .4 * n)), land); float tall = 25. - 3. * n - 5. * hash(vec2(n, 3.)); if (o.y > 0. || o.y < -tall) continue; float t = -o.y / tall, half_ = 6.4 * (1. - t) * (.45 + .55 * fract(-o.y / 4.6)); ink = max(ink, step(.12, t) * step(abs(o.x), half_) * (.55 + .45 * step(0., o.x + .3 * half_)) * step(.25, noise(o * 1.3))); ink = max(ink, line(o.x, 1.3)); }
      float bore = s - 104.; ink = max(ink, drawn(bore, 1.3, p) * step(-176., d) * step(d, 84.)); ink = max(ink, drawn(d + 176., 1.4, p) * step(abs(bore), 11.)); ink = max(ink, line(every(d, 22.), 1.3) * step(abs(bore), 4.) * step(-172., d) * step(d, 84.)); base = mix(base, pen, .9 * clamp(ink, 0., 1.));
      base *= 1. - .1 * exp(-sq((p.x + 71. + 1.5 * noise(vec2(p.y * .02, 1.))) / 2.2)); high = 3.2 * fibres(p) + 2.2 * exp(-sq((p.x + 71.) / 5.));` },
  moon: { glow: 1, grain: 1.1, code: `
      float in_ = d + 3.2 * (fbm(vec2(s * .03, 2.)) - .5) + 1.6 * (noise(vec2(s * .16, 6.)) - .5); base = vec3(.006) + .5 * step(.99985, hash(floor(p)));
      if (in_ > 0.) {
        // Seen along the ground: rings are flat near the edge and rounder as they come nearer.
        #define GROUND(q) ground(vec2((q).x, 15.5 * sqrt(max((q).y, 0.) + .2)))
        vec2 e = vec2(.8, 0); vec2 q = vec2(s, in_); float rise = GROUND(q + e.yx) - GROUND(q - e.yx), run = GROUND(q + e) - GROUND(q - e), h = GROUND(q); float lit = .3 + .36 * run + .16 * rise; lit = max(lit, 0.);
        float sea = smoothstep(.42, .6, fbm(vec2(s * .008, sqrt(in_) * .13) + 3.)); base = vec3(1., .985, .955) * mix(.95, .6, sea) * lit * (1.05 + .5 * smoothstep(26., 0., in_)) * smoothstep(-.2, 1.4, in_); base += .012; base *= mix(1., .3, smoothstep(40., 190., s - 420.));
      }` },
  xray: { glow: 1, size: 1.05, grain: 1.5, soft: [.5, .5, .75], code: `
      // A fish on the light box, its spine along the line, its tail to the left. Bones add up; bone and flesh hold the rays back.
      float x = s + 800., thick = 0., back = 14. + .3 * x + 9. * sin(x * .012) + 2. * (noise(vec2(x * .05, 3.)) - .5), belly = 12. + .26 * x, y = d < 0. ? d / back : d / belly, body = sqrt(max(0., 1. - y * y));
      thick += .3 * body * (.75 + .5 * fbm(p * .02 + 3.)) + .05 * smoothstep(1.1, .7, abs(y)) * noise(vec2(s * .5 + d * .9, 4.)); thick -= .2 * body * smoothstep(1., .75, length((vec2(s, d) - vec2(-478., 34.)) / vec2(96., 17.)));
      float size_ = 10. * (1. + .0019 * x), at_ = log(1. + .0019 * x) / .0019 / 10., one = floor(at_), f = at_ - one - .5, waist = size_ * (.2 + .95 * f * f + .03 * hash(vec2(one, 2.))), ends = smoothstep(.5, .44, abs(f));
      thick += ends * smoothstep(waist + .8, waist - .8, abs(d)) * (.55 + .5 * smoothstep(waist * .3, waist, abs(d)) + .75 * smoothstep(.3, .43, abs(f)) + .2 * noise(p * .5));
      for (int j = -1; j <= 12; j++) for (int side = 0; side < 3; side++) {                        // one spine up, one down, and the rib of the far side
        float n = one + float(j), root = (exp((n + .5) * 10. * .0019) - 1.) / .0019 - 800., w = 10. * (1. + .0019 * (root + 800.)), own = hash(vec2(n, float(side) + 4.)), long_ = (side == 0 ? .8 : .86) * (side == 0 ? 14. + .3 * (root + 800.) : 12. + .26 * (root + 800.)) * (.74 + .3 * own); if (side == 2 && root < -640.) continue;
        float h = (side == 0 ? -d : d) - w * .3, lean = (side == 0 ? .72 : .98) + .2 * own + (side == 2 ? .16 : 0.), t = h / long_; if (t < 0. || t > 1.) continue;
        float off = s - (root - w * .1 - lean * h + (side == 0 ? .16 : .3) * h * t + (side == 2 ? 3. : 0.)), fat = mix(1.5, .5, t) * w / 13.; thick += (side == 2 ? .34 : .4 + .3 * hash(vec2(n, float(side) + 9.))) * mix(1., .45, t) * smoothstep(fat + .7, fat - .5, abs(off) / sqrt(1. + lean * lean)) * (.8 + .3 * noise(vec2(h * .3, n)));
      }
      float out_ = -d - back, fin = 46. * smoothstep(-650., -560., s) * smoothstep(-405., -470., s) * (.93 + .1 * noise(vec2(s * .2, 1.))), ray = (s + .62 * out_ + .003 * out_ * out_) / 8.3, up = out_ / max(fin, 1.);
      if (out_ > -13. && up < 1. && fin > 4.) { float r = abs(fract(ray) - .5) * 8.3; thick += .44 * smoothstep(1.5 - up, .2, r) * smoothstep(1., .8, up) * smoothstep(-13., -9., out_) * (.75 + .4 * smoothstep(.2, .5, abs(fract(out_ / 5.5 + hash(vec2(floor(ray), 3.))) - .5))) + .07 * step(0., out_) * smoothstep(1., .85, up); }
      float light_ = 1. - exp(-1.25 * max(thick, 0.)); light_ += .02 + .02 * fbm(p * .008 + 1.) + .035 * exp(-max(out_, 0.) / 40.); base = mix(vec3(.018, .024, .034), vec3(.85, .92, .95), light_); base += .22 * grit(p + 40., 23., .035) + .1 * smoothstep(.8, .3, abs(p.x * .97 - p.y * .24 - 118. + 5. * noise(vec2(p.y * .02, 2.)))) * smoothstep(.45, .7, noise(vec2(p.y * .05, 8.)));` },
  cloud: { glow: 1, size: .8, grain: .7, soft: [0, 0, .5], code: `
      // Newsprint from near: a cloud in one ink, and a second plate laid a little beside the first.
      vec3 sheet = card(p, vec3(.835, .81, .745)); sheet = mix(sheet, vec3(.74, .69, .6), .35 * smoothstep(.45, .75, fbm(p * .012 + 3.))); vec2 q = p + 1.2 * (vec2(noise(p * .02), noise(p * .02 + 9.)) - .5);
      vec2 r = turned(q, .39) / 6.1, c = floor(r) + .5, m = turned(c * 6.1, -.39); float puff = fbm(bend(m * vec2(.0085, .0115) + vec2(5.2, 1.4), 1.)), tone = .46 + .1 * m.y / 178.; tone = mix(tone, .1, smoothstep(.47, .6, puff + .0009 * (m.y + 40.))); tone = mix(tone, .36, .8 * smoothstep(.55, .75, fbm(m * .017 + vec2(5., 2.6))) * smoothstep(.5, .62, puff));
      float dot_ = length((r - c) * vec2(1., 1.04)) - sqrt(clamp(tone, .015, .95) / PI) * (.93 + .16 * hash(c)) - .1 * (noise(q * .9) - .5), black = smoothstep(.07, -.07, dot_) * smoothstep(.16, .36, fbm(q * .5 + 7.)) * (.8 + .25 * noise(q * .3)); 
      float cut = d + 1.4 * (noise(vec2(s * .1, 3.)) - .5) + .8 * (noise(vec2(s * .5, 5.)) - .5), bare = smoothstep(.27, .36, fbm(q * .42 + 21.)), mint = smoothstep(-.6, .6, cut) * (.35 + .65 * bare) * (.9 + .16 * fbm(q * .02 + 4.));
      black *= smoothstep(3.4, 2.4, d); base = sheet * mix(vec3(1), vec3(.2, .205, .23), black * .93); base = mix(base, base * vec3(.42, .76, .62), clamp(mint, 0., 1.)); base *= 1. - .13 * line(p.y + 96. + 2. * noise(vec2(p.x * .02, 1.)), 1.6) + .05 * exp(-sq((p.y + 93.) / 4.));` },
  record: { glow: .88, sun: [-.6, -.7, .4], grain: 1.2, code: `
      float r = -d + .5 * sin(s * .006), way = s - 470.;
      if (r > 0.) {
        float gap = max(smoothstep(4.6, 3.6, abs(r - 118.)), smoothstep(4., 3., abs(r - 236.))), end_ = smoothstep(27., 25., r), cut = 1. - max(gap, end_); float loud = noise(vec2(r * .11, 4.)) * .6 + .4 * noise(vec2(r * .5, 9.)), wave = .5 + .5 * sin(r * 2. * PI / 3.1 + 1.1 * loud * sin(s * .5 + r));
        float ring = .45 + .75 * noise(vec2(r * .9, 1.)) * (.6 + .5 * loud); float beam = exp(-sq((way + .12 * r + 6.) / (36. + 9. * noise(vec2(r * .3, 2.))))), side = exp(-sq((way - 118. + .1 * r) / 20.)) * .35, broad = exp(-sq((way + 60.) / 170.));
        base = vec3(.022, .021, .023) + cut * ring * (.45 + .75 * wave) * (beam * vec3(.72, .7, .69) + side * vec3(.5, .47, .5) + broad * vec3(.09, .085, .085)); base += cut * beam * .028 * vec3(sin(way * .06 + r * .01), sin(way * .06 + 2.1 + r * .01), sin(way * .06 + 4.2 + r * .01)); base += (gap + end_) * (exp(-sq((way + 34.) / 60.)) * vec3(.13, .125, .13) + .02);
        base += line(r - 118., .9) * .3 * broad + line(r - 13. - .02 * way, .9) * .4 * broad; base += .16 * smoothstep(.5, .4, abs(way * .9 + r * .33 - 40. + 16. * (noise(vec2(r * .012, 3.)) - .5) + 2. * noise(vec2(r * .09, 8.)))) * step(70., r) * step(r, 190.) * step(.35, noise(vec2(r * .07, 5.))); base += vec3(.55, .53, .5) * (grit(p, 5.5, .035)); high = 0.;
      } else {
        float in_ = -r; base = card(p, vec3(.86, .36, .16)); base = mix(base, card(p + 90., vec3(.95, .87, .72)), clamp(smoothstep(13., 13.8, in_) - smoothstep(17., 17.8, in_) + smoothstep(22., 22.8, in_) - smoothstep(23.6, 24.4, in_), 0., 1.) * smoothstep(.12, .3, fbm(p * .3))); base = mix(base, vec3(.98, .72, .5), .5 * exp(-in_ / 1.2)); base *= .9 + .16 * fbm(p * .02); base *= 1. - .2 * exp(-sq((in_ - 34.) / 2.2)); high = 3. * fibres(p);
      }` },
  dune: { glow: 1, size: 1, grain: .9, soft: [11, 9, 1.2], code: `
      float crest = d + 5. * sin(s * .013 + 1.) + 2.5 * (fbm(vec2(s * .02, 2.)) - .5) + 1.2 * (noise(vec2(s * .3, 4.)) - .5), far = -crest; float lay = noise(vec2(s * .006 + d * .002, d * .008) + 3.);
      vec3 sand = mix(vec3(.74, .33, .12), vec3(.86, .46, .19), smoothstep(.2, .8, lay)); sand = mix(sand, vec3(.93, .58, .28), .7 * exp(-max(far, 0.) / 46.)); sand = mix(sand, vec3(.6, .25, .11), .6 * smoothstep(90., 300., far + 60. * lay)); sand *= 1. + .11 * sin((p.x * .4 + p.y * .92 + 46. * lay + 20. * noise(p * .01)) / 5.2) * smoothstep(14., 60., far) * smoothstep(.35, .7, noise(p * .012 + 21.));
      vec3 dark = mix(vec3(.4, .1, .1), vec3(.2, .035, .07), smoothstep(0., 60., crest)) * (.86 + .3 * noise(vec2(s * .03 + d * .012, d * .01))); base = mix(sand, dark, smoothstep(-.7, .9, crest)); base *= .9 + .2 * mix(.5, hash(floor(p * 2.)), exp(-abs(crest) / 26.));
      base += vec3(.95, .6, .35) * .3 * smoothstep(.55, .85, fbm(vec2(s * .02 - d * .06, d * .12) + 8.)) * exp(-abs(far - 9.) / 9.);` },
  ice: { glow: 1, size: .65, grain: .9, soft: [0, 2, .4], code: `
      // A floe at night with a lamp behind it.
      float in_ = d + 17. * (fbm(vec2(s * .017, 4.)) - .5) + 7. * abs(noise(vec2(s * .06, 2.)) - .5) + 3. * (noise(vec2(s * .24, 6.)) - .5) - 1.; base = vec3(.012, .015, .019) + vec3(.03, .06, .07) * exp(-max(-in_, 0.) / 34.);
      if (in_ > -1.) {
        vec2 q = bend(vec2(s, in_) * .02, 1.2); float body = fbm(q * vec2(.7, .5) + 3.), hang = fbm(vec2(s * .075 + .02 * in_ + 1.4 * noise(p * .02), in_ * .012)), deep = smoothstep(0., 105., in_), fine = fbm(p * .55 + 30.);
        vec3 k = cells(vec2(s * .021 + in_ * .012, in_ * .017) + .3 * vec2(noise(p * .012), noise(p * .012 + 5.))); float split = smoothstep(.016, .003, k.y);
        vec3 c = mix(vec3(.13, .42, .46), vec3(.012, .1, .16), deep * .85 + .5 * (body - .5)); c = mix(c, vec3(.5, .76, .76), .75 * smoothstep(.52, .74, hang) * (1. - .6 * deep)); c *= .6 + .75 * body; c *= 1. - .5 * smoothstep(.55, .3, hang);
        c = mix(c, vec3(.62, .82, .82), .35 * split * smoothstep(.3, .6, noise(p * .06 + 5.)));
        c = mix(c, vec3(.8, .92, .91), .8 * grit(vec2(s, in_ * .42), 5.2, .16 * smoothstep(.45, .65, noise(p * .025 + 14.)))); c *= .9 + .2 * fine; c *= mix(.1, 1., exp(-max(in_ - 6., 0.) / 26.));
        float lies = smoothstep(.1, .2, noise(vec2(s * .021 + 3.4, 3.))), depth = lies * (3. + 19. * noise(vec2(s * .034, 8.)) * (.55 + .8 * noise(vec2(s * .17, 5.)))), snow = in_ - depth + 7. * (fbm(p * .24) - .5), tone = .5 * fbm(p * .13 + 2.) + .5 * fine + .22 * smoothstep(5., 0., in_) - .1; 
        vec3 rim = mix(vec3(.2, .34, .37), vec3(.47, .62, .64), smoothstep(.22, .42, tone)); rim = mix(rim, vec3(.8, .87, .86), smoothstep(.42, .56, tone)); rim = mix(rim, vec3(1., .99, .95), smoothstep(.6, .68, tone));
        c *= 1. - .6 * lies * exp(-sq((snow - 3.) / 3.)); c = mix(c, rim, smoothstep(1.2, -.8, snow) * lies); c += vec3(.42, .66, .66) * (.5 + .5 * hang) * (1. - .5 * lies) * exp(-max(in_, 0.) / 2.2) * smoothstep(.25, .6, noise(vec2(s * .09, 12.)));
        base = mix(base, c, smoothstep(-.8, .8, in_));
      }` },
  stamp: { glow: .3, bump: .8, sun: [-.65, -.55, .45], light: 1.3, grain: 1.2, code: `
      float hole = length(vec2(every(s, 17.), d + .5)) - 5.4 + .9 * (noise(p * .5) - .5), in_ = min(-(d + 1.2 * (noise(vec2(s * .4, 3.)) - .5)), hole); vec3 kraft = card(p + 50., vec3(.79, .62, .43)); kraft *= .92 + .16 * line(every(d + s * .02, 6.), 2.8) * .5; base = kraft; high = 2.4 * fibres(p + 50.);
      if (in_ > 0.) {
        vec2 q = vec2(s - 470., d) + 1.1 * (vec2(fbm(p * .06), fbm(p * .06 + 5.)) - .5); base = card(p, vec3(.95, .92, .84)); high = 4.4 + 2.2 * fibres(p); base = mix(base, vec3(.99, .97, .92), .6 * smoothstep(1.6, 0., in_)); vec3 green = vec3(.16, .3, .17); float ink = 0.;
        if (q.y < -25.) {
          float e = -q.y - 25.; vec2 sun = q - vec2(-36., -150.); float l = length(sun), hill = q.y + 74. + 24. * sin(q.x * .021 + .5) + 7. * sin(q.x * .06), near = q.y + 50. - 16. * sin(q.x * .017 + 2.2);
          if (e < 3.) ink = 1.; else if (e < 6.5) ink = 0.; else if (e < 8.) ink = 1.;
          else if (near > 0.) { float t = every(q.y + 7. * sin(q.x * .05) + 3. * sin(q.x * .13), 4.2); ink = line(t, 1.4 + 1.8 * noise(vec2(q.x * .03, 3.))); ink = max(ink, line(every(q.x * .9 + q.y * .5, 5.), 1.4) * step(.5, noise(q * .04 + 3.))); }
          else if (hill > 0.) { ink = line(every(hill * .9 + 3. * noise(q * .05), 3.7), 1.2 + 1.7 * smoothstep(-.4, .9, sin(q.x * .021 + 2.4))); ink = max(ink, line(every(q.x + hill, 4.4), 1.2) * smoothstep(.0, .2, sin(q.x * .021 + 2.2))); }
          else if (l < 41.) ink = line(l - 40., 2.) + line(every(sun.y, 4.6), 1.1) * step(0., sun.x + .5 * sun.y);
          else { float a = atan(sun.y, sun.x), ray = step(.5, fract(a * 20. / (2. * PI))); ink = line(every(q.y, 3.9), mix(.9, 2.5, ray) * (1. - .25 * smoothstep(60., 260., l))); }
          ink = clamp(ink, 0., 1.); ink = max(ink, line(hill, 2.) * step(near, 0.)); ink = max(ink, line(near, 2.2)); ink *= .72 + .36 * smoothstep(.2, .5, fbm(p * .3 + 3.)); base = mix(base, base * vec3(.7, .8, .62), .4); base = mix(base, green, .95 * ink);
        }
      }
      // The postmark goes over stamp and paper alike, and takes badly on the edge.
      float black = texture(mark, uv + .0016 * (vec2(noise(p * .5), noise(p * .5 + 9.)) - .5)).a; black *= smoothstep(.3, .5, fbm(p * .13 + 14.) + .13) * (.6 + .4 * noise(p * .8)) * (.7 + .3 * smoothstep(.3, .6, noise(p * .018 + 2.))); black *= mix(.35, 1., smoothstep(0., 2.5, abs(in_))); base = mix(base, vec3(.1, .09, .12), .9 * black);` },
};
const KINDS = Object.keys(STUFF);

// 1. The stuff, twice as fine as it will be seen: colour in the upper half, heights in the lower.
const FINE = (SIDE + 2) * 2, canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const stuff = canvas(FINE, FINE * 2), pile = stage.shader(stuff, `
    ${TOOLS}
    // The moon's ground: rings of every size, the big ones few.
    float ground(vec2 q) {
      float h = 5. * fbm(q * .03) + 1.6 * fbm(q * .16); float size = 64.;
      for (int i = 0; i < 5; i++) { vec2 c0 = floor(q / size); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = c0 + vec2(x, y); if (hash(c + size) > .52) continue; vec2 o = q - (c + .15 + .7 * hash2(c + size + 2.)) * size; float r = size * (.16 + .24 * hash(c + size + 5.)), l = length(o) / r; h += r * .22 * (l < 1. ? 1.9 * l * l - 1.5 : .4 * exp(-(l - 1.) * 4.)); } size *= .52; }
      return h;
    }
    void main() {
      vec2 uv = vec2(at.x, fract(at.y * 2.)), p = (uv - .5) * ${SIDE + 2}., v = p + corner + ${SIDE / 2}. - vec2(960, ${APEX + RADIUS}); float s = atan(v.x, -v.y) * ${RADIUS}., d = ${RADIUS}. - length(v); int kind = int(which + .5);
      vec3 base = vec3(0); float high = 0., gloss = 0.;
      ${KINDS.map((k, i) => `if (kind == ${i}) { ${STUFF[k].code} }`).join("\n else ")}
      float h = clamp(high * 2. + 8., 0., 255.); colour = at.y < .5 ? vec4(clamp(base, 0., 1.), 1) : vec4(floor(h) / 255., fract(h), clamp(gloss, 0., 1.), 1);
    }`);

// The postmark on the stamp: drawn as type, then badly inked by the shader.
const mark = canvas(FINE, FINE);
{
  const m = mark.getContext("2d"), [x, y] = [SIDE / 2 - 127, SIDE / 2 + 65]; m.scale(2, 2); m.lineWidth = 3.4;
  m.beginPath(); m.arc(x, y, 112, 0, 7); m.stroke(); m.lineWidth = 1.8; m.beginPath(); m.arc(x, y, 76, 0, 7); m.stroke();
  m.font = "700 24px Helvetica Neue"; m.textAlign = "center"; [..."LOWER ALDERSEA"].forEach((c, i) => { m.save(); m.translate(x, y); m.rotate((i - 6.5) * .213 + .52); m.fillText(c, 0, -85); m.restore(); });
  [..."14 MR 61"].forEach((c, i) => { m.save(); m.translate(x, y); m.rotate(2.62 - i * .2); m.fillText(c, 0, 102); m.restore(); });
  m.lineWidth = 3.8; for (let i = 0; i < 4; i++) { m.beginPath(); for (let u = 104; u < 380; u += 4) m.lineTo(x + u, y - 34 + 22 * i + .1 * u - 6 * Math.sin(u * .075)); m.stroke(); }
}

// 2. A lamp beside it. bump: how strongly small unevenness shows; light by itself (glow 1) needs none.
const lit = canvas(FINE, FINE), lamp = stage.shader(lit, `
    uniform sampler2D stuff; uniform vec3 sun; uniform float glow, shine, light, bump;
    ivec2 on(vec2 q) { return ivec2(clamp(q, vec2(0), vec2(${FINE - 1}))); }
    float tall(vec2 q) { vec2 h = texelFetch(stuff, on(q) + ivec2(0, ${FINE}), 0).rg; return h.r * 255. + h.g; }
    float wide(vec2 q, float lod) { float edge = exp2(lod) / ${FINE}.; return textureLod(stuff, vec2(q.x / ${FINE}., clamp(q.y / ${FINE}., edge, 1. - edge) * .5 + .5), lod).r * 255. + .5; }
    void main() {
      vec2 q = floor(at * ${FINE}.) + .5; vec3 seen = pow(texelFetch(stuff, on(q), 0).rgb, vec3(2.2)); float h = tall(q), gloss = texelFetch(stuff, on(q) + ivec2(0, ${FINE}), 0).b;
      if (glow < 1.) {
        vec2 slope = .55 * vec2(tall(q + vec2(1, 0)) - tall(q - vec2(1, 0)), tall(q + vec2(0, 1)) - tall(q - vec2(0, 1))) * .5 + .45 * vec2(tall(q + vec2(3, 0)) - tall(q - vec2(3, 0)), tall(q + vec2(0, 3)) - tall(q - vec2(0, 3))) / 6.; slope *= bump / (1. + .25 * length(slope));
        vec3 n = normalize(vec3(-slope, 1.)), l = normalize(sun); float open = 1., hollow = 1.;
        for (int i = 1; i <= 32; i++) { float t = float(i) * (1. + float(i) * .06); open = min(open, 1. - clamp((tall(q + l.xy / length(l.xy) * t) - h - t * l.z / length(l.xy) - .6) / (1.5 + t * .16), 0., 1.)); }
        for (int i = 2; i < 6; i++) hollow *= 1. - .5 * clamp((wide(q, float(i)) - h) / (5. * exp2(float(i) * .8)), 0., 1.);
        float wet = pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 60.) * gloss * shine * open;
        vec3 falls = vec3(1.08, 1., .88) * light * max(dot(n, l), 0.) / max(l.z, .35) * open * .8 + vec3(.2, .225, .27) * hollow * (.75 + .25 * n.z);
        seen = seen * mix(falls, vec3(1), glow * (.55 + .45 * hollow)) + wet * vec3(1., .97, .9) * .85; seen = seen / (1. + .2 * max(max(seen.r, seen.g), seen.b)) * 1.1;
      }
      colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)), 1);
    }`);

// 3. A camera of its own for each. soft: how blurred far above the line, far below it, and everywhere,
// in pixels; size and grain: how coarse and how strong the film is.
const shot = canvas(FINE, FINE), lens = stage.shader(shot, `
    uniform sampler2D lit; uniform vec3 soft; uniform vec2 corner; uniform float grain, size, seed;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float film(vec2 p) { return noise(mat2(.8, .6, -.6, .8) * p) - .5 + .7 * (noise(mat2(.28, .96, -.96, .28) * p * 1.83 + 40.) - .5); }
    void main() {
      vec2 q = at * ${FINE}.; float d = ${RADIUS}. - length(at * ${SIDE + 2}. - 1. + corner - vec2(960, ${APEX + RADIUS})), r = 2. * (soft.z + soft.x * smoothstep(12., 190., -d) + soft.y * smoothstep(8., 110., d)); vec3 seen = vec3(0); float turn = 6.283 * hash(q);
      int looks = r < 2.4 ? 14 : 28; for (int i = 0; i < looks; i++) { float k = float(i) + .5, a = k * 2.39996 + turn; seen += pow(textureLod(lit, clamp(at + r * sqrt(k / float(looks)) * vec2(cos(a), sin(a)) / ${FINE}., .001, .999), max(0., log2(r * .4))).rgb, vec3(2.2)); } seen /= float(looks);
      seen += .05 * pow(textureLod(lit, at, 5.).rgb, vec3(3.)) * vec3(1., .6, .4); seen *= 1.03 - .2 * dot(at - .5, at - .5);
      seen = mix(vec3(dot(seen, vec3(.28, .6, .12))), seen, .92); vec3 c = pow(max(seen, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .25); c = c * vec3(.955, .95, .935) + vec3(.03, .029, .03);
      float bright = dot(c, vec3(.3, .55, .15)); vec2 g = q / size * .6 + seed * 97.; c += grain * (.012 + .11 * sqrt(clamp(bright, 0., 1.)) * (1.15 - bright)) * (film(g) + .3 * vec3(film(g * .8 + 300.), film(g * .8 + 600.), film(g * .8 + 900.)));
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

// Each picture is taken once, the first time it is wanted. `settled` waits for the card after every step.
const look = canvas(1, 1).getContext("2d", { willReadFrequently: true }), settled = (from) => { look.drawImage(from, 0, 0, 1, 1); return look.getImageData(0, 0, 1, 1).data[3]; };
const taken = {};
function picture(kind, place) {
  if (taken[kind]) return taken[kind];
  const { sun = [-.6, -.6, .5], glow = 0, shine = 0, light = 1.3, bump = 1, grain = 1, size = .8, soft = [0, 0, .5] } = STUFF[kind], which = KINDS.indexOf(kind), corner = [LEFT[place], TOP];
  pile({ which, corner, mark }); settled(stuff); lamp({ stuff, sun, glow, shine, light, bump }); settled(lit); lens({ lit, soft, corner, grain, size, seed: which + 1 });
  if (!settled(shot)) throw new Error(`${kind} came out empty`);
  const print = canvas(SIDE + 2, SIDE + 2), to = print.getContext("2d"); to.imageSmoothingQuality = "high"; to.drawImage(shot, 0, 0, SIDE + 2, SIDE + 2);
  return taken[kind] = print;
}

// --- The page -------------------------------------------------------------------------
const g = document.getElementById("page").getContext("2d"), dice = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Left and right are quarters of a disc, the middle is square: together they rise and fall like the
// line. Cut by hand, so an edge strays by half a pixel or so.
const SHAPES = LEFT.map((x, place) => {
  const foot = TOP + SIDE, end = x + SIDE, points = [[[end, foot], [x, foot]], [[x, TOP], [end, TOP], [end, foot], [x, foot]], [[end, foot], [x, foot], [x, TOP]]][place], path = new Path2D();
  for (let i = 1; i < 90; i++) { const a = Math.PI / 2 * i / 90; if (place === 0) points.push([end - SIDE * Math.cos(a), foot - SIDE * Math.sin(a)]); if (place === 2) points.push([x + SIDE * Math.sin(a), foot - SIDE * Math.cos(a)]); }
  if (place === 0) points.push([end, TOP]);
  points.forEach(([x0, y0], i) => {
    const [x1, y1] = points[(i + 1) % points.length], long = Math.hypot(x1 - x0, y1 - y0), steps = Math.max(1, Math.round(long / 5));
    for (let k = 0; k < steps; k++) { const n = i * 97 + k + place * 1000, off = (dice(n) - .5) * (k || i > 2 ? .9 : .3), at = (k ? k + .7 * dice(n + 7) : 0) / steps; path.lineTo(x0 + (x1 - x0) * at + (y1 - y0) / long * off, y0 + (y1 - y0) * at - (x1 - x0) / long * off); }
  });
  path.closePath(); return path;
});

// A fine pen on rough paper: the line swells and thins from one step to the next, and now and then the ink all but misses.
const STEPS = 760, angle = (p) => -Math.PI / 2 + Math.asin(REACH / RADIUS) * (2 * p - 1);
function hairline(from, to) {
  const wide = (k, side) => dice(k + 5000) > .965 ? .12 : .5 + .95 * dice(k + side * 900), on = [from];
  const edge = (p, side) => { const k = Math.floor(p * STEPS + 1e-6), f = p * STEPS - k, r = RADIUS + side * (wide(k, side) * (1 - f) + wide(k + 1, side) * f), a = angle(p); g.lineTo(960 + r * Math.cos(a), APEX + RADIUS + r * Math.sin(a)); };
  for (let k = Math.floor(from * STEPS) + 1; k < to * STEPS; k++) on.push(k / STEPS); on.push(to);
  g.fillStyle = INK; g.beginPath(); on.forEach((p) => edge(p, 1)); on.reverse().forEach((p) => edge(p, -1)); g.fill();
}

// Letters stand on the line one by one, each turned to it.
function curved(text, size, up) {
  g.font = `${size}px "${FACE}"`; g.fillStyle = INK; g.textAlign = "left"; g.textBaseline = "alphabetic";
  const all = g.measureText(text).width, r = RADIUS + up;
  [...text].forEach((letter, i) => {
    const wide = g.measureText(letter).width, x = g.measureText(text.slice(0, i + 1)).width - wide / 2 - all / 2;
    g.save(); g.translate(960, APEX + RADIUS); g.rotate(x / r); g.fillText(letter, -wide / 2, -r); g.restore();
  });
}

stage.draw((t) => {
  const set = SETS[CUTS.findLast(([at]) => at <= t + 1e-6)[1]];
  g.fillStyle = GROUND; g.fillRect(0, 0, 1920, 1080);
  set?.forEach((kind, place) => { g.save(); g.clip(SHAPES[place]); g.drawImage(picture(kind, place), LEFT[place] - 1, TOP - 1); g.restore(); });
  const to = stage.keys(t, [[DRAWN[0], 0], [DRAWN[1], 1, "cubic-bezier(.65, 0, .35, 1)"]]), from = stage.keys(t, [[GONE[0], 0], [GONE[1], 1, "cubic-bezier(.84, .06, .62, 1)"]]);
  if (to > from) hairline(from, to);
  if (t > NAMED[0] - 1e-6 && t < NAMED[1] - 1e-6) { stage.says(NAME, () => curved(NAME, 156, 42)); stage.says(TELLS, () => curved(TELLS, 42, -64)); }
});
