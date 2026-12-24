// When each world starts. The first and the last are one place, by day and by night.
const CUTS = [
  [0, "dawn"], [2.6, "snow"], [4.5, "eclipse"], [6, "iris"], [6.9, "scan"], [7.6, "ember"], [8.3, "pond"], [9.1, "gills"], [9.9, "record"],
  [10.6, "pencil"], [11.5, "moon"], [12.2, "bubble"], [12.9, "dial"], [13.6, "city"], [14.4, "dawn"],
];
// Words, from and to when. They stand still, in one place, only once we are home.
const HOME = CUTS.at(-1)[0], lines = [["Words can be\nanything", HOME, HOME + 2.2], ["open captions", HOME + 2.2, HOME + 4.4]], FADE = .5, DAY = [HOME + 2.7, HOME + 5];
const APEX = 548, RADIUS = 3100;
// The edge of the mushroom wanders by these waves (how far, how fast, from where), and whoever walks there has to know.
const LIP = [[12, .0061, 1], [6, .017, 4], [2.6, .049, 0]], lip = (s) => LIP.reduce((sum, [far, fast, from]) => sum + far * Math.sin(s * fast + from), 0);

const WORLDS = {
  dawn: { flat: true, soft: [0, 0], grain: 1.1, moves: true, life: train, code: `
      float k = mix(.34, 1., day), h = (-d + 7. * (fbm(vec2(s * .0035, 3.)) - .5)) / k;
      base = air(h, s + time * 9.) * mix(.8, 1., day); base *= 1. + .05 * (fbm(vec2(s * .003, d * .02)) - .5);
      if (d > 0.) {                                                                // rows of hills, mist lying between them, and towns that are awake
        float n = 0., under = d, rough = (noise(vec2(s, d) * .2) + .6 * noise(vec2(s, d) * .47)) * (.2 + 1.5 * noise(vec2(s * .013, d * .01)));
        for (int i = 1; i < 7; i++) { float k = float(i), tall_ = (16. + 21. * k) * (.6 + .8 * hash(vec2(k, 77.))); vec2 a = vec2(s * (.0026 + .0034 * hash(vec2(k, 78.))) + k * 7.3, k * 3.1); float top = 14. * k + 13. * k * k - tall_ * 1.7 * (fbm(a) - .36) * (.5 + noise(vec2(s * .0016 + k, k))); if (d + (1. + .7 * k) * rough > top) { n = k; under = d - top; } }
        float near_ = n / 6., foot = smoothstep(0., 26. + 27. * n, under + (n < 1. ? 9. : 0.)), drift_ = fbm(vec2(s * .0022 + since * .01, d * .009) + n * 3.), wood = fbm(vec2(s, d) * .05 + n * 9.);
        vec3 slope = mix(vec3(.2, .105, .085), vec3(.012, .014, .02), pow(near_, .45)) * (.6 + .8 * wood), mist = mix(vec3(.62, .35, .25), vec3(.15, .15, .185), pow(near_, .6));
        base = mix(base, mix(slope, mist, clamp(pow(foot, 1.3) * smoothstep(.2, .62, drift_) * .95, 0., 1.)) * mix(.42, 1., day), smoothstep(0., 7., d));
        float town = smoothstep(.55, .85, noise(vec2(s * .0065 + n * 5.7, n * 2.))) * smoothstep(.1, .45, foot) * smoothstep(.62, .3, drift_);
        for (int i = 0; i < 2; i++) { float size = (4. + n) * (i == 0 ? 1. : 2.3); vec2 g_ = vec2(s, d * 1.6) / size + float(i) * 31., c = floor(g_); float who = hash(c + 5.); base += mix(vec3(1., .5, .18), vec3(1., .86, .66), hash(c + 8.)) * step(1. - .3 * town - .0004, who) * (.12 + 1.1 * pow(hash(c + 2.), 4.)) * smoothstep(.45, .05, length(fract(g_) - .3 - .4 * hash2(c + 3.))) * mix(1., .75, day); }
      }
      float star = hash(floor(p / 2.)); base += .6 * hash(floor(p / 2.) + 40.) * vec3(.8, .8, .75) * step(mix(.9997, .99996, day), star) * step(380. * k, -d);` },
  snow: { sun: [-.9, -.3, .3], lamp: [1.2, .95, .7], shade: [.17, .26, .45], soft: [6, 5], grain: 1, light: 1.1, life: fox, code: `
      float in_ = d + 14. * (fbm(vec2(s * .0022, 4.)) - .5) + 3. * (noise(vec2(s * .02, 1.)) - .5), h = -in_;
      if (in_ < 0.) {
        glow_ = 1.; base = mix(vec3(.93, .74, .64), vec3(.62, .68, .78), smoothstep(-20., 330., h)); base = mix(base, vec3(.36, .47, .66), smoothstep(240., 640., h)); base += .12 * (fbm(p * vec2(.0013, .006) + 3.) - .5) * smoothstep(100., 300., h);
        float hills = 46. + 150. * (fbm(vec2(p.x * .0011 + 2., 5.)) - .3); base = mix(base, mix(vec3(.8, .68, .66), vec3(.92, .76, .68), smoothstep(hills, 0., h)), .42 * smoothstep(-16., 22., hills - h));   // a far range, nearly lost in the haze
      } else {
        vec2 q = ground(s, in_, 240.); float swell = .62 * noise(q * vec2(.0022, .0062) + 2.) + .27 * noise(q * vec2(.006, .015) + 7.) + .05 * noise(q * vec2(.017, .05)), crust = ridge(bend(q * vec2(.006, .04), 1.)), blown = smoothstep(.5, .68, fbm(q * vec2(.0035, .008) + 30.)), fine = fbm(q * vec2(.12, .34)), near = smoothstep(0., 220., in_);
        base = vec3(.84, .86, .9) * (.95 + .08 * fine); base += .5 * step(.9985, hash(floor(p / 2.))) * near; high = 20. + (185. * swell + 9. * blown * smoothstep(.5, .9, crust) + 2.4 * fine) * mix(.2, 1., near);
      }` },
  eclipse: { flat: true, soft: [1, 1], grain: 1.7, moves: true, code: `
      float e = d + 2.5 * (fbm(vec2(s * .01, 2.)) - .5); vec2 sun = vec2(s + 500. - since * 60., d - 4.); float near = exp(-abs(sun.x) / 420.), l = length(sun), a = atan(sun.y, sun.x);
      base = vec3(.004); base += vec3(.1, .13, .75) * exp(-pow((e + 19.) / 18., 2.)) * (.45 + .8 * near); base += vec3(.72, .78, 1.) * exp(-pow((e + 1.) / 13., 2.)) * (.55 + near); base += vec3(.7, .22, .06) * exp(-pow((e - 17.) / 9., 2.)) * (.3 + near); base += vec3(.05, .06, .2) * exp(-max(-e, 0.) / 60.) * step(e, 0.) * near;
      float spokes = pow(.5 + .5 * cos(a * 8. + .5), 7.) * .8 + .5 * pow(.5 + .5 * cos(a * 13. + 1.7), 9.) + .35 * noise(vec2(a * 9., 2. + since)); base += (1. + .25 * since) * (vec3(1., .5, .26) * (spokes * exp(-pow(l / (46. + 78. * noise(vec2(cos(a), sin(a)) * 2.6 + 5.)), 1.5)) * 1.3 + 1. * exp(-l / 44.)) + vec3(1., .95, .88) * 2.4 * exp(-pow(l / 26., 2.)) + vec3(.5, .1, .03) * exp(-l / 150.) * .55);
      vec2 ghost = p + .7 * vec2(-500. + since * 60., 60.) ; base += vec3(.1, .035, .02) * smoothstep(60., 50., length(ghost)) * .5; base += .8 * step(.99994, hash(floor(p / 2.))) * step(d, -60.);` },
  iris: { glow: .2, sun: [-.5, -.7, .5], lamp: [1.15, 1.02, .9], shade: [.2, .23, .27], shine: .6, soft: [9, 3], grain: 1, light: 1.4, moves: true, code: `
      // So near that the coloured part fills the frame: ropes of tissue that part and meet, finer threads over them, and pits between.
      float wide = 70. * exp(-since * 4.5) + 4. * sin(since * 7.) - 14., u = (-d - wide) * 900. / (900. - wide);
      float x = s + 120. * (fbm(vec2(s * .0021, u * .0024)) - .5) + 34. * (fbm(vec2(s * .009, u * .0062)) - .5), ropes = 0., threads = 0., sum = 0.;
      for (int i = 0; i < 3; i++) { float n = float(i), f = .0125 * pow(1.9, n), amp = pow(.62, n), lean = (n - 1.) * .16; float w = noise(vec2((x + lean * u) * f + n * 17., u * .0016 * (1. + n) + n * 5.)); ropes += amp * pow(1. - abs(2. * w - 1.), 1.7); sum += amp; } ropes /= sum;
      for (int i = 0; i < 3; i++) { float n = float(i), f = .075 * pow(1.9, n), amp = pow(.75, n), lean = (n - .8) * .1; threads += amp * (1. - abs(2. * noise(vec2((x + lean * u) * f + n * 23., u * .0032 * (1. + n))) - 1.)); } threads /= 2.31;
      float knot = 215. + 90. * (fbm(vec2(s * .0042, 6.)) - .5) + 26. * (noise(vec2(s * .021, 2.)) - .5), out_ = smoothstep(-70., 80., u - knot), pit = smoothstep(.36, .2, noise(vec2(x * .0135 + 40., u * .0058 + 3.))) * smoothstep(-20., 60., u - knot) * smoothstep(.62, .3, ropes);
      float tone = clamp(.15 + .75 * ropes + .5 * (threads - .45), 0., 1.) * (1. - .8 * pit); vec3 blue = mix(vec3(.05, .12, .15), vec3(.4, .58, .6), smoothstep(.12, .62, tone)); blue = mix(blue, vec3(.8, .86, .78), smoothstep(.55, .95, tone)); vec3 amber = mix(vec3(.17, .07, .03), vec3(.72, .42, .17), smoothstep(.12, .62, tone)); amber = mix(amber, vec3(.93, .72, .42), smoothstep(.55, .95, tone));
      base = mix(amber, blue, clamp(out_ * (1.25 - .9 * smoothstep(.5, .72, fbm(vec2(x * .005, u * .0045) + 20.))), 0., 1.)); base *= .6 + .8 * fbm(vec2(s * .0021, u * .0026 + 60.));
      float rope = exp(-pow((u - knot) / 30., 2.)); base = mix(base, vec3(.86, .74, .5), .5 * rope * (.3 + tone)); high = 30. + 92. * ropes + 13. * threads - 40. * pit + 34. * rope; gloss = .5 * smoothstep(20., 70., u) * tone;
      // The pupil has no edge one could cut out: dark beads of its own lining, and then nothing.
      float ruff = 16. + 13. * noise(vec2(s * .022, 4.)) + 5. * noise(vec2(s * .09, 9.)), dark = smoothstep(ruff + 15., ruff - 15., u); base = mix(base * mix(.35, 1., smoothstep(0., 90., u - ruff)), vec3(.02, .012, .011), dark); high = mix(high, 10., dark); gloss *= 1. - dark;
      // On the wet of it stands the room one is in: a tall window, roofs and a tree outside, and a second, fainter one.
      for (int i = 0; i < 2; i++) {
        vec2 w = p - (i == 0 ? vec2(330., 150.) : vec2(-560., 260.)); w.x += (i == 0 ? .1 : -.16) * w.y + .0005 * w.y * w.y; w.x /= 1. - .0007 * w.y; vec2 half_ = i == 0 ? vec2(112., 236.) : vec2(62., 210.); w.y -= .0011 * w.x * w.x;
        float pane = smoothstep(16., -16., max(abs(w.x) - half_.x, abs(w.y) - half_.y) + 5. * noise(w * .06)) * smoothstep(0., 11., abs(w.x)) * smoothstep(0., 10., abs(every(w.y + half_.y / 3., half_.y / 1.5) )), roof = half_.y * (.17 + .3 * (fbm(vec2(w.x * .02, 3.)) - .5)); vec3 day_ = mix(vec3(1., .96, .88), vec3(.72, .82, .92), smoothstep(half_.y * .3, -half_.y, w.y)); day_ = mix(day_, vec3(.2, .19, .17), smoothstep(roof - 7., roof + 7., w.y) * .85); day_ *= .82 + .3 * fbm(w * .02);
        float much = pane * (i == 0 ? .6 : .1) * (.65 + .5 * fbm(p * .006)); base = mix(base, day_, much); glow_ = max(glow_, much);
      }` },
  pencil: { glow: .35, sun: [-.75, -.5, .42], soft: [9, 7], grain: .9, light: 1.12, moves: true, life: pencil, code: `
      vec2 q = p * .8; float tooth = .5 * fbm(p * .3) + .5 * noise(p * .42), pulp = fibres(q * 1.3); base = card(q, vec3(.93, .905, .86)); base *= .93 + .13 * fbm(p * .003 + 2.); high = 20. + 3.6 * tooth + 6. * pulp + 26. * fbm(p * .0022);
      float grid = max(line(every(p.x + p.y * .02 - 40., 176.) + 1.5 * noise(p * .05), 3.), line(every(p.y - p.x * .02 + 30., 176.) + 1.5 * noise(p * .05 + 8.), 3.)); base = mix(base, vec3(.45, .66, .74), .5 * grid * smoothstep(.3, .5, tooth + .06) * (.5 + .7 * noise(p * .01)));
      // Lead stays only on the tops of the paper, more of it where the hand presses.
      float tip = -300. + 560. * since, press = .25 + .75 * noise(vec2(s * .0095, 1.)) , grip = smoothstep(.62 - .34 * press, .74 - .2 * press, tooth + .1 * noise(p * .9)), wide = 5.2 + 5. * press + 2.4 * (noise(vec2(s * .09, 3.)) - .5);
      float mark = smoothstep(wide, wide - 5., abs(d + 1.6 * sin(s * .013)) + 3. * noise(p * .3)) * step(s, tip); base = mix(base, vec3(.2, .2, .215), clamp(mark * (.16 + .85 * grip) * (.55 + .5 * press), 0., .92));
      float ghost = smoothstep(5., 1., abs(d - 118. + 7. * noise(vec2(s * .004, 7.)))) + .7 * smoothstep(4., 1., abs(d - 131. + 11. * noise(vec2(s * .006, 9.)))); base = mix(base, vec3(.34, .34, .36), .4 * min(ghost, 1.) * grip); base = mix(base, vec3(.3, .3, .32), .5 * smoothstep(4., 1., min(abs(s + 330. + d * .02), abs(s - 210.))) * grip * step(abs(d), 46.));
      base = mix(base, vec3(.42, .42, .44), .2 * smoothstep(80., 0., abs(d - 36.)) * step(s, tip - 30.) * fbm(p * vec2(.006, .03))); vec2 c = floor(p / 46.); base = mix(base, vec3(.17), .85 * step(.55, hash(c + 3.)) * smoothstep(.6 + 2.4 * pow(hash(c + 9.), 3.), 0., length((fract(p / 46.) - .15 - .7 * hash2(c)) * 46.) - .5) * smoothstep(90., 10., abs(d - 16.)) * step(s, tip));` },
  pond: { flat: true, soft: [7, 5], grain: .9, moves: true, code: `
      vec2 w = p + 6. * (vec2(fbm(p * .012 + since * .2), fbm(p * .012 + 9.)) - .5); base = mix(vec3(.75, .77, .6), vec3(.9, .9, .76), fbm(p * .0016 + 4.)); base *= 1. - .3 * pow(length(p - vec2(-160., 40.)) / 1200., 2.);
      base *= .9 + .14 * fbm(p * .03); vec3 field = base;
      // Whoever lives there. It rolls as it swims, and rows with its edge.
      vec2 me = p - vec2(-330. + 330. * since, 170. - 40. * since + 14. * sin(since * 5.)); float a = -.2 + .12 * sin(since * 4.); me = mat2(cos(a), sin(a), -sin(a), cos(a)) * me; me.y += .0009 * me.x * me.x * sin(since * 3.);
      me *= 1.5; float fat = 62. * (1. - .24 * smoothstep(-60., 170., me.x)), body = length(me / vec2(176., fat)) - 1. + .1 * smoothstep(20., 110., me.x) * smoothstep(-10., 30., me.y), th = atan(me.y / fat, me.x / 176.);
      float hair = smoothstep(.2, .0, body * 1.05) * step(0., body) * (.35 + .65 * pow(.5 + .5 * sin(th * 120. + 6. * sin(th * 6. - since * 26.) + body * 9.), 2.)); base = mix(base, vec3(.36, .4, .27), .5 * hair);
      if (body < 0.) {
        vec3 skin = mix(vec3(.72, .74, .55), vec3(.42, .47, .28), .75 * fbm(me * .035 + 2.) + .35 * noise(me * .2)); skin = mix(vec3(.86, .87, .7), skin, smoothstep(0., -.18, body)); skin *= .95 + .07 * sin(me.y * .7 + me.x * .16 + 2. * noise(me * .04)); skin = mix(skin, vec3(.3, .37, .15), .5 * smoothstep(.55, .75, fbm(me * .05 + 8.)));
        for (int i = 0; i < 9; i++) { float n = float(i); vec2 c = vec2(-120. + 28. * n, 30. * (hash(vec2(n, 3.)) - .5) + 8. * sin(since * 3. + n)); float r = 7. + 11. * hash(vec2(n, 8.)); if (i == 2) r = 20. * abs(cos(since * 3.)) + 2.; float l = length(me - c); skin = mix(skin, i % 3 == 1 ? vec3(.34, .42, .16) : vec3(.88, .88, .7), .8 * smoothstep(r, r - 4., l)); skin = mix(skin, vec3(.28, .32, .18), .6 * smoothstep(3., 1., abs(l - r))); }
        float gullet = length((me - vec2(20., 18.)) * mat2(.9, .4, -.4, .9) / vec2(60., 13.)); skin = mix(skin, vec3(.32, .35, .2), .55 * smoothstep(1., .7, gullet)); base = mix(mix(base, vec3(.3, .35, .19), .6), skin, smoothstep(.0, -.09, body)); base = mix(base, vec3(.97, .97, .84), .4 * exp(-pow((body + .16) / .07, 2.)) * (.5 + .5 * noise(me * .05)));
      }
      // The rim of the drop bends the light: black, then white, and only dry glass above it.
      float e = d + 9. * (fbm(vec2(s * .004, 2.)) - .5) + 2. * noise(vec2(s * .05, 1.)); if (e < 0.) base = mix(vec3(.9, .89, .8), vec3(.74, .75, .68), smoothstep(0., 620., -e)) * (.94 + .1 * fbm(p * .005)) * (1. - .12 * fbm(vec2(p.x * .002 + p.y * .02, p.y * .001))), field = base * (.96 + .05 * fbm(p * .02));
      base = mix(base, vec3(.5, .42, .27), (.35 + .6 * noise(vec2(s * .006, 3.))) * smoothstep(12., 2., abs(e - 9. - 3. * noise(vec2(s * .02, 5.))))); base = mix(base, vec3(1., 1., .92), .85 * smoothstep(7., 1., abs(e - 31.))); base = mix(base, vec3(.33, .36, .26), .5 * smoothstep(9., 0., abs(e - 47.))); base = mix(base, vec3(1., .99, .93), .6 * smoothstep(9., 1., abs(e + 17.)));
      // Lit from the side, as for jewels: what was dark on light now shines on black.
      float was = dot(field, vec3(.33)), shift = abs(was - dot(base, vec3(.33))); vec3 hue = base / max(max(base.r, base.g), max(base.b, .02)); base = vec3(.012, .02, .024) + mix(vec3(.8, .95, .95), hue, .8) * mix(1., .55, smoothstep(.0, .3, hue.g - hue.r)) * pow(shift * 1.8, 1.3) * (.75 + .5 * noise(p * .006)); base += vec3(.1, .2, .2) * exp(-abs(e) / 70.) * .5;
      // Globes of green cells, hollow, each with its daughters inside; they turn, and only one of them is in focus.
      if (d > 0.) for (int i = 0; i < 6; i++) {
        float n = float(i), r = i == 0 ? 262. : i == 1 ? 176. : i == 2 ? 118. : i == 3 ? 205. : i == 4 ? 60. : 84., blur = i == 0 ? .05 : i == 1 ? .55 : i == 2 ? .85 : i == 3 ? 1. : i == 4 ? .25 : .6; vec2 mid = i == 0 ? vec2(405., 372.) : i == 1 ? vec2(-742., 396.) : i == 2 ? vec2(846., 262.) : i == 3 ? vec2(-250., 560.) : i == 4 ? vec2(86., 96.) : vec2(-540., 170.);
        vec2 o = (p - mid - since * vec2(10. - 5. * n, -6.) - 5. * sin(since * 1.4 + n)) / r; float l = length(o), edge = .015 + .2 * blur; if (l > 1.4) continue; float disc = smoothstep(1. + edge, 1. - edge, l), z = sqrt(max(0., 1. - l * l)), turn = since * (.5 + .1 * n) + n * 2.; vec3 sum = vec3(.1, .2, .07) * disc * (.25 + 1.5 * pow(min(l, 1.), 5.)) * (.8 + .5 * noise(o * 3. + n));
        for (int k = 0; k < 2; k++) {
          vec3 v = vec3(o, k == 0 ? z : -z); v.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * v.xz; v.xy = mat2(.8, .6, -.6, .8) * v.xy; v /= abs(v.x) + abs(v.y) + abs(v.z); vec2 m = (v.z >= 0. ? v.xy : (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.)) * (i == 0 ? 19. : 12.), c = floor(m); float far_ = length(m - c - .28 - .44 * hash2(c + n * 40.)), size = .1 + .08 * hash(c + 9.);
          sum += vec3(.62, .95, .3) * disc * smoothstep(size + .07 + .3 * blur, size - .05, far_) * (k == 0 ? .95 : .4) * (.45 + .8 * hash(c + 4.)) * (1. - .55 * blur);
        }
        for (int k = 0; k < 5; k++) { float m = float(k); vec3 at_ = vec3(hash2(vec2(m, n + 3.)), hash(vec2(m, n + 6.))) * 1.1 - .55; at_.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at_.xz; float own = .15 + .13 * hash(vec2(m, n + 9.)), l2 = length(o - at_.xy) / own; if (l2 > 1.6) continue; float ball = smoothstep(1.06 + edge * 2., .94 - edge * 2., l2); sum = mix(sum, vec3(.17, .4, .08) * (.35 + .5 * fbm(o * 26. + m) + .75 * pow(min(l2, 1.), 3.)), ball * .85); }
        base = base * (1. - .5 * disc) + sum * (1. - .35 * blur);
      }
      for (int i = 0; i < 3; i++) { float n = float(i), size = 34. + 60. * n; vec2 g_ = p / size + n * 9. + since * vec2(.12, .05) * (n + .5), c = floor(g_), o = (fract(g_) - .25 - .5 * hash2(c)) * size; float r = .7 + (4. + 9. * n) * pow(hash(c + 2.), 5.), soft_ = 1. + 5. * hash(c + 8.) * step(.6, hash(c + 9.)); if (hash(c + 6.) > .5 && d > 0.) base += mix(vec3(.75, .6, .35), vec3(.8, .95, .9), hash(c + 3.)) * .5 * smoothstep(r + soft_, r - soft_, length(o * vec2(1., 1. + hash(c + 12.))) + 3. * (noise(o * .5 + c) - .5)) / soft_; }
      for (int i = 0; i < 16; i++) { float n = float(i), r = 14. + 40. * hash(vec2(n, 3.)); vec2 o = p - (hash2(vec2(n, 9.)) - .5) * vec2(2100., 1200.) - since * vec2(14., 6.) * (hash(vec2(n, 4.)) + .3); base += vec3(.34, .5, .42) * (.1 + .4 * pow(hash(vec2(n, 7.)), 3.)) * smoothstep(r + 9., r - 9., length(o)) * (.55 + .45 * smoothstep(r * .4, r, length(o))); }` },
  record: { flat: true, soft: [22, 6], grain: 1.1, moves: true, life: needle, code: `
      float turn = s + 210. * since, warp_ = 26. * sin(turn * .0016 + 1.), in_ = d + 2.5 * sin(turn * .003);
      if (in_ < 0.) {                                                              // the platter's strobe dots, far out of focus, in an orange lamp
        float h = -in_; base = mix(vec3(.05, .04, .038), vec3(.012), smoothstep(30., 420., h)); float row = floor((h - 70.) / 62.), x = every(turn * (1. + .03 * row) + 40. * row, 74.); base += vec3(.95, .33, .1) * .85 * smoothstep(22., 16., length(vec2(x, h - 101. - 62. * row))) * step(0., row) * step(row, 3.) * (.55 + .6 * hash(vec2(floor((turn * (1. + .03 * row) + 40. * row) / 74. + .5), row + 50.))) * exp(-pow((s - 330.) / 520., 2.));
        base += vec3(.9, .28, .07) * .2 * exp(-pow(length(vec2(s - 420., h - 300.)) / 420., 2.));
      } else {
        float loud = fbm(vec2(in_ * .017, turn * .0004)), gap = smoothstep(13., 9., abs(in_ - 356.)) + smoothstep(76., 60., in_), n = floor(in_ / 4.6), f = fract(in_ / 4.6) - .5;
        float sway = noise(vec2(turn * (.05 + .1 * hash(vec2(n, 2.))), n)) - .5, cut = 1. - gap; float shine_ = 0.;
        for (int i = 0; i < 3; i++) { float at_ = i == 0 ? -330. : i == 1 ? 150. : 760., broad = i == 1 ? 60. : 150., power_ = i == 0 ? 1. : i == 1 ? .4 : .55; float x = s - at_ - in_ * (i == 0 ? -.34 : .12) - warp_ - cut * (190. * loud * sway + 60. * (hash(vec2(n, 7.)) - .5)); shine_ += power_ * (exp(-x * x / (broad * broad)) + .28 * exp(-abs(x) / (broad * 3.2))); }
        float ridge_ = mix(1., .35 + .9 * smoothstep(.5, .05, abs(f + .3 * sway)), cut); base = vec3(.018, .018, .02) + vec3(.98, .86, .74) * shine_ * ridge_ * mix(.62, .55 + .75 * hash(vec2(n, 4.)), cut) * .95; base += vec3(.6, .2, .06) * .35 * exp(-pow((s - 430.) / 380., 2.)) * ridge_ * exp(-in_ / 240.);
        base += vec3(1., .85, .7) * exp(-pow((in_ - 12.) / 5., 2.)) * (.2 + shine_); base *= .4 + .6 * smoothstep(0., 9., in_); 
        vec2 g_ = vec2(turn, in_) / 46., c = floor(g_), o = (fract(g_) - .2 - .6 * hash2(c)) * 46.; float bit = hash(c + 5.), an = 6.3 * hash(c + 8.); o = mat2(cos(an), sin(an), -sin(an), cos(an)) * o; o.y += .02 * o.x * o.x; base += vec3(.9, .85, .8) * (bit > .9 ? smoothstep(1.7, .5, abs(o.y)) * smoothstep(16., 9., abs(o.x)) : bit > .62 ? smoothstep(2.6, .8, length(o)) : 0.) * (.12 + .8 * shine_);
        float scratch = turn * .7 + in_ * 1.4 - 300.; base += .3 * line(scratch + 6. * noise(vec2(in_ * .02, 1.)), 2.) * shine_ * step(in_, 330.);
      }` },
  ember: { glow: .3, sun: [-.6, -.65, .45], soft: [3, 9], grain: 1.1, light: 1.2, moves: true, life: sparks, code: `
      vec2 q = vec2(s, d); float in_ = d + 78. * (fbm(vec2(s * .0075, 2.)) - .5) + 26. * (fbm(q * .035) - .5) + 16. * (since - .3);
      if (in_ < 0.) {
        float h = -in_; base = card(p, vec3(.9, .85, .74)) * (.94 + .1 * fbm(p * .004)); high = 60. + 6. * fibres(p) + 50. * fbm(vec2(s * .006, d * .004)) - 26. * smoothstep(120., 0., h);
        base = mix(base, vec3(.17, .16, .2), .85 * texture(page, uv).a * smoothstep(.16, .42, fbm(p * .2) + .06));
        float scorch = h + 40. * (fbm(q * .02) - .5); base = mix(base, base * vec3(.72, .46, .24), smoothstep(150., 40., scorch)); base = mix(base, vec3(.11, .06, .035), smoothstep(52., 14., scorch)); base += vec3(.9, .28, .04) * .22 * exp(-h / 90.);
      } else {
        float flick = .75 + .5 * noise(vec2(s * .02, since * 9.)), crack = ridge(bend(q * .012, 1.1)), web = smoothstep(.71, .86, crack + .1 * noise(q * .1)), life_ = exp(-in_ / 70.), ash = fbm(q * vec2(.012, .02) + 5.);
        base = mix(vec3(.05, .045, .045), vec3(.33, .32, .32), smoothstep(.45, .75, ash) * smoothstep(20., 160., in_)) * (.7 + .6 * fbm(q * .09)); high = 34. + 60. * fbm(q * .009 + 3.) + 16. * crack - 60. * smoothstep(260., 620., in_); base *= 1. - .6 * smoothstep(300., 620., d);
        float heat = clamp((exp(-in_ / 9.) * 1.5 + life_ * (.25 + 1.3 * web) + .5 * web * exp(-in_ / 210.) * smoothstep(.4, .7, fbm(q * .006 + since * .4))) * flick, 0., 1.5); vec3 fire = mix(vec3(.75, .09, .01), vec3(1., .5, .09), smoothstep(.2, .75, heat)); fire = mix(fire, vec3(1., .9, .55), smoothstep(.8, 1.35, heat)); base = mix(base, fire, smoothstep(.06, .4, heat)); glow_ = smoothstep(.06, .4, heat);
      }` },
  scan: { flat: true, soft: [1, 2], grain: 1.2, moves: true, life: readings, code: `
      base = vec3(.012, .014, .016); float in_ = d + 3. * (noise(vec2(s * .01, 2.)) - .5);
      if (in_ > 0.) {
        float beat = fract(time * 1.35), squeeze = exp(-pow((beat - .22) / .13, 2.)), deep = in_ / 620.; vec2 q = vec2(s * (1. - .12 * deep), in_), m = q; m += 80. * (vec2(fbm(q * .0045 + .1 * since), fbm(q * .0045 + 9.)) - .5) + 12. * (vec2(noise(q * .03), noise(q * .03 + 5.)) - .5);
        float wet = .5 * noise(vec2(q.x * .05, q.y * .24 + time * .7)) + .32 * noise(vec2(q.x * .11, q.y * .4 - time * .5)) + .18 * noise(vec2(q.x * .021 + 3., q.y * .16)); wet = pow(wet, 1.8) * 2.4;
        float flesh = .1 + .46 * fbm(m * vec2(.004, .024)) + .3 * fbm(m * .013), sheet_ = 0.; for (int i = 0; i < 6; i++) { float n = float(i); sheet_ += (.95 - .1 * n) * exp(-pow((m.y - 20. - 31. * n - 44. * fbm(vec2(m.x * .0032, n * 5.)) - 2. * squeeze * n) / (2.5 + 4. * hash(vec2(n, 2.))), 2.)) * smoothstep(.25, .75, noise(vec2(m.x * .0085 + n * 4., n * 3.))); }
        // Two rooms of a heart, thick walls round them, and the door between.
        vec2 a = m - vec2(-250., 418.), b = m - vec2(250., 392.); a = mat2(.94, .34, -.34, .94) * a; b = mat2(.9, -.43, .43, .9) * b; vec2 ae = a / (vec2(345., 132.) * (1. - .2 * squeeze)), be = b / (vec2(205., 112.) * (1. + .13 * squeeze)); float left = length(ae) - 1. + .5 * (fbm(a * .008) - .5), right = length(be) - 1. + .5 * (fbm(b * .01 + 4.) - .5), room = min(left, right), level = abs(normalize(left < right ? ae : be).y);
        float muscle = smoothstep(.55, .3, room), hollow_ = smoothstep(.07, -.12, room + .16 * (wet - .5)), skin = exp(-pow((room - .03) / .07, 2.)) * mix(.12, .8, level * level) * smoothstep(.25, .6, noise(m * .018)); float grey = mix(flesh * .75 + 1.05 * sheet_ * smoothstep(230., 150., in_), .34 + .26 * fbm(m * vec2(.02, .05)), muscle * .8); grey = mix(grey, .035 + .13 * fbm(m * .012 + since) * smoothstep(.0, -.5, room) + .12 * smoothstep(330., 260., in_), hollow_) + .6 * skin + .8 * exp(-pow((left - .62) / .05, 2.)) * step(0., a.y) * level;
        float open_ = mix(-.5, .75, smoothstep(.36, .6, beat) * smoothstep(1.05, .8, beat)); for (int i = 0; i < 2; i++) { float up = i == 0 ? 1. : -1.; vec2 v = m - vec2(44., 398. - up * 78.); float t_ = clamp(v.y * up / 84., 0., 1.); v.x -= -62. * open_ * t_ * t_ - 16. * t_; grey += .8 * exp(-pow(v.x / (9. - 4. * t_), 2.)) * smoothstep(-10., 6., v.y * up) * smoothstep(90., 78., v.y * up); }
        grey *= .36 + 1.05 * wet; grey *= mix(1., .35 + .95 * smoothstep(.2, .7, noise(vec2(s * .009, 3.))), smoothstep(60., 260., in_)); grey *= 1.3 - .8 * deep; grey += .75 * exp(-in_ / 6.) + .25 * exp(-in_ / 26.) * wet; base += vec3(.93, .97, 1.) * clamp(grey, 0., 1.);
      }
      base *= .84 + .22 * sin(p.y * PI / 2.6);` },
  gills: { sun: [-.7, -.6, .42], lamp: [1.2, 1.04, .82], shade: [.13, .15, .17], shine: .3, soft: [2, 17, 10], grain: 1, light: 1.45, life: ant, code: `
      vec2 q = vec2(s, d); float in_ = d + ${LIP.map(([far, fast, from]) => `${far.toFixed(1)} * sin(s * ${fast.toFixed(4)} + ${from.toFixed(1)})`).join(" + ")} + 3. * (noise(vec2(s * .11, 1.)) - .5) + 7. * smoothstep(.74, .95, noise(vec2(s * .052, 8.))); glow_ = in_ < 0. ? 1. : 0.;
      base = garden(p, vec3(.66, .72, .5), vec3(.42, .54, .24), vec3(.95, .93, .74)); base = mix(base, vec3(.93, .94, .84), .5 * smoothstep(100., -560., p.y + .2 * p.x));
      if (in_ > 0.) {
        float x = (s + 90. * (fbm(vec2(s * .003, d * .0035)) - .5) + 26. * (fbm(vec2(s * .012, d * .006)) - .5) - s * d * .00016) / 38., split = smoothstep(150., 210., d + 120. * hash(vec2(floor(x), 2.))), a = abs(fract(x) - .5) * 2., b = abs(fract(x * 2.) - .5) * 2.; float blade = pow(clamp(mix(1. - b, 1. - a, split), 0., 1.), .75), own = hash(vec2(floor(x * 2.), 5.));
        float wax = fbm(q * vec2(.05, .012)), age = fbm(q * vec2(.004, .003) + 4.); vec3 skin = mix(vec3(.9, .7, .54), vec3(.74, .36, .24), smoothstep(.3, .62, age + .12 * own)); skin = mix(skin, vec3(.5, .24, .2), .7 * smoothstep(.52, .7, fbm(q * vec2(.011, .006) + 30.)));
        base = mix(vec3(.1, .028, .026), skin * (.78 + .4 * wax), smoothstep(.08, .7, blade)); base = mix(base, vec3(.97, .83, .68), .55 * smoothstep(.86, 1., blade) * smoothstep(.35, .6, wax)); high = 20. + 50. * sqrt(blade) * mix(.55, 1., split) + 3. * wax + 40. * fbm(q * .006); gloss = .5 * smoothstep(.5, .9, blade);
        float rim = smoothstep(34., 20., in_ + 14. * (fbm(q * vec2(.03, .05)) - .5)); float fibre = fbm(vec2(s * .2, in_ * .045)); base = mix(base, mix(vec3(.8, .69, .52), vec3(.4, .22, .13), smoothstep(3., 27., in_ + 9. * (fibre - .5))) * (.55 + .8 * fibre) * (.8 + .4 * fbm(q * .011)), rim); high = mix(high, 118. * dome(in_, 24.) + 9. * fibre, rim); base += vec3(.2, .13, .06) * exp(-in_ / 5.); base *= 1. - .7 * smoothstep(120., 640., d);
      }` },
  bubble: { flat: true, soft: [0, 4, 5], grain: .9, moves: true, code: `
      // A garden far behind it, seen through the film as well.
      vec2 far_ = p + vec2(since * 14., 0.); base = garden(far_ + 300., vec3(.56, .68, .6), vec3(.32, .46, .2), vec3(.93, .93, .8)); base = mix(base, vec3(.84, .91, .93), .65 * smoothstep(-60., -560., p.y - .15 * p.x));
      vec3 behind = base;
      if (d > 0.) {
        vec2 q = vec2(s, d) * vec2(.0021, .0052) + vec2(since * .16, -since * .05); vec2 flow = q + .75 * (vec2(noise(q * 1.7 + since * .3), noise(q * 1.7 + 31.)) - .5); flow += .42 * (vec2(noise(flow * 3.6 + 7.), noise(flow * 3.6 + 17. - since * .3)) - .5); flow += .16 * (vec2(noise(flow * 9. + 3.), noise(flow * 9. + 13.)) - .5);
        float thick = max(0., .1 + 1.02 * pow(d / 600., .72) + .62 * (noise(flow * 1.6) - .42) * smoothstep(0., 160., d) + .16 * (noise(flow * vec2(2., 7.)) - .5)); vec3 wave = sin(PI * 2. * 1.33 * thick / vec3(.65, .53, .45)); wave *= wave; float skin = .1 + .9 * exp(-d / 150.);
        wave = mix(vec3(dot(wave, vec3(.33))), wave, .72); base = base * (.34 - .12 * skin) * vec3(.8, .92, .95) + wave * vec3(1., .93, 1.) * (.2 + .62 * skin) * (.75 + .5 * noise(q * 2. + 50.)); base += vec3(.85, .9, 1.) * .75 * smoothstep(5., 0., abs(d - 4.)) + vec3(.5, .55, .6) * .3 * exp(-d / 16.);
        // The sky stands on it as a bent strip, with the trees along its lower edge.
        float x = s + 330., tree = 168. + 92. * (fbm(vec2(x * .0062, 2.)) - .5) - .00026 * x * x, strip = smoothstep(46., 78., d - .00016 * x * x) * smoothstep(tree + 17., tree - 17., d) * smoothstep(470., 190., abs(x)); base = mix(base, vec3(.88, .94, .97) * (.62 + .2 * smoothstep(tree, 60., d)) + .14 * wave, strip * .62);
        base = mix(behind, base, smoothstep(0., 4., d));
      }` },
  moon: { sun: [-.93, .1, .2], soft: [0, 1], grain: 1.3, light: 1.15, life: craft, code: `
      float in_ = d + 30. * (fbm(vec2(s * .0045, 5.)) - .5) + 7. * (fbm(vec2(s * .03, 2.)) - .5); base = vec3(.004);
      if (in_ > 0.) {
        vec2 q = vec2(s, 1.15 * sqrt(max(d, 0.) * 760.)); float land = 0., bright = .0, squash = smoothstep(0., 210., in_);
        for (int i = 0; i < 6; i++) {                                              // craters of six sizes, old ones worn down by the new
          float n = float(i), size = 470. * pow(.56, n); vec2 g_ = q / size + n * 13.7, c0 = floor(g_);
          for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = c0 + vec2(x, y); if (hash(c + 3.) < .34) continue; float r = .16 + .3 * pow(hash(c + 5.), 2.), l = length(g_ - c - .15 - .7 * hash2(c)) * (1. + .16 * (noise(g_ * 5. + n) - .5)) / r, worn = .35 + .65 * hash(c + 9.); if (l > 2.2) continue;
            float bowl = l < 1. ? -.85 + 1.15 * l * l : .3 * exp(-(l - 1.) * 4.2); if (r > .33) bowl = max(bowl, -.62) + .22 * exp(-l * l * 30.); land += bowl * r * size * (i == 0 ? .2 : .42) * worn; bright += .16 * step(.86, hash(c + 11.)) * exp(-l * 1.4) * (.5 + noise(vec2(atan(g_.y - c.y - .5, g_.x - c.x - .5) * 6., n))); }
        }
        float dust = fbm(q * .02); land += 34. * (fbm(q * .006) - .5) + 7. * dust; high = clamp(128. + .8 * land * mix(.3, 1., squash), 4., 246.); base = vec3(.62, .6, .57) * (.72 + .5 * dust) * (1. - .34 * smoothstep(.45, .62, fbm(q * .0022 + 8.))) + bright; 
        base *= smoothstep(900., 260., s + .35 * d);
      }` },
  dial: { flat: true, soft: [6, 9], grain: 1.2, moves: true, life: stations, code: `
      // A wireless in a dark room: painted glass above, celluloid lit by two small bulbs below.
      float warm = exp(-pow(length(vec2(s + 430., (d - 190.) * 1.5)) / 520., 2.)) + .8 * exp(-pow(length(vec2(s - 560., (d - 250.) * 1.5)) / 470., 2.)); warm *= .97 + .03 * noise(vec2(time * 24., 1.));
      vec3 lit_ = mix(vec3(.36, .13, .03), vec3(.93, .6, .2), smoothstep(.0, .75, warm)); lit_ = mix(lit_, vec3(1., .87, .55), smoothstep(.65, 1.25, warm)); lit_ *= .9 + .16 * fbm(p * .004 + 3.); lit_ *= .96 + .07 * fbm(p * .3);
      vec3 dark_ = mix(vec3(.05, .044, .036), vec3(.115, .125, .115), smoothstep(-100., -560., p.y - .22 * p.x) * (.6 + .5 * fbm(p * .0022 + 6.))) + vec3(.35, .13, .035) * exp(-max(-d, 0.) / 60.) * (.2 + .8 * warm); dark_ += vec3(.055, .065, .07) * smoothstep(.45, .8, fbm(vec2(p.x * .0012 + p.y * .003, 4.))); base = mix(dark_, lit_, smoothstep(-5., 5., d + 2. * noise(vec2(s * .05, 1.))));
      base += vec3(.8, .6, .35) * line(d + 3., 3.) * .5; for (int i = 0; i < 9; i++) { float n = float(i), a = 6.3 * hash(vec2(n, 4.)); vec2 o = p - (hash2(vec2(n, 2.)) - .5) * vec2(1900., 1000.); o = mat2(cos(a), sin(a), -sin(a), cos(a)) * o; o.y += .0009 * o.x * o.x; base += vec3(.5, .42, .3) * .24 * line(o.y, 1.6) * smoothstep(90. + 150. * hash(vec2(n, 8.)), 30., abs(o.x)) * (.3 + warm); }
      vec2 g_ = p / 38., c = floor(g_), o = (fract(g_) - .15 - .7 * hash2(c)) * 38.; float r = .8 + 4.6 * pow(hash(c + 4.), 5.); base = mix(base, d > 0. ? base * .45 : base + .16, step(.55, hash(c + 9.)) * smoothstep(r + .8, r - .6, length(o)));` },
  city: { flat: true, soft: [0, 1], grain: 1.3, moves: true, code: `
      vec2 q = vec2(s + since * 26., 1.25 * sqrt(max(d, 0.) * 1100.)); base = vec3(.006, .007, .011); float h = -d;
      if (d < 0.) { vec2 k = p + vec2(since * 12., 0.), c = floor(k / 3.); float star = hash(c); base += step(.9983, star) * vec3(.8, .85, 1.) * pow(hash(c + 7.), 3.) * smoothstep(2.2, .6, length(k - (c + .5) * 3.)); base += vec3(.3, .46, .2) * .5 * exp(-pow((h - 40. - 8. * noise(vec2(s * .004, 1.))) / (h < 40. ? 15. : 32.), 2.)) + vec3(.32, .1, .12) * .34 * exp(-h / 120.) * (.6 + .8 * fbm(vec2(s * .004, h * .002))) + vec3(.16, .3, .62) * .75 * exp(-h / 13.); }
      else {
        float land = smoothstep(.4, .47, fbm(q * .0015 + 11.)), town = pow(smoothstep(.36, .8, fbm(q * .0052 + 3.)), 1.6), core = pow(smoothstep(.55, .85, fbm(q * .0052 + 3.)), 1.4); base = mix(base, vec3(.02, .021, .027), land) * (.6 + .8 * fbm(q * .01));
        vec2 r_ = bend(q * .009, 1.1); float road = smoothstep(.93, .995, 1. - abs(2. * noise(r_) - 1.)) + .7 * smoothstep(.93, .995, 1. - abs(2. * noise(r_ * 2.3 + 8.) - 1.)); road *= smoothstep(.02, .3, town); float points = 0.;
        for (int i = 0; i < 4; i++) { float n = float(i), size = 3.4 * pow(1.62, n); vec2 g_ = mat2(cos(n), sin(n), -sin(n), cos(n)) * q / size, c = floor(g_); float on_ = hash(c + 3.), need = 1. - clamp(.75 * town + .55 * road, 0., .9) * pow(.62, n); points += step(need, on_) * (.35 + .9 * hash(c + 5.)) * (1. + .5 * n) * smoothstep(.42, .1, length(fract(g_) - .25 - .5 * hash2(c + 20.))); }
        vec3 lamp_ = mix(vec3(1., .5, .16), vec3(1., .84, .6), clamp(core * 1.3 + .4 * hash(floor(q / 40.)) - .1, 0., 1.)); base += land * lamp_ * (points * (.55 + .8 * core) + .22 * town + .3 * road * town + .5 * core * core) * mix(.45, 1., smoothstep(0., 60., d));
        float cloud = smoothstep(.5, .74, fbm(bend(q * vec2(.0026, .0034) + 30., 1.2))); base = mix(base, vec3(.05, .055, .07) + base * .3, .85 * cloud);
        for (int i = 0; i < 3; i++) { float n = float(i), when = since - .1 - .27 * n; vec2 o = q - vec2(n < 1. ? 430. : n < 2. ? -520. : 60., n < 1. ? 430. : n < 2. ? 330. : 640.); float bolt = when > 0. ? exp(-when * 5.) * (.65 + .35 * sin(when * 60.)) : 0.; base += vec3(.62, .7, 1.) * bolt * (.16 + 1.9 * smoothstep(.3, .75, fbm(q * .012 + n))) * exp(-pow(length(o * vec2(1., 1.2)) / 150., 2.)); }
        base += vec3(.12, .24, .5) * .4 * exp(-d / 13.);
      }` },
};
const KINDS = Object.keys(WORLDS);

// What moves of its own accord is drawn over the picture before the lens and the film, so it is as soft and as grainy.
const WIDE = 2400, TALL = 1350, OVER = 1.1;
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
const clamp = (x) => Math.min(1, Math.max(0, x)), chance = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const alive = canvas(1920 * OVER, 1080 * OVER), L = alive.getContext("2d");
// At s along the curve and so far above it, turned to it.
function put(s, up, draw) { L.save(); L.translate(0, APEX - 540 + RADIUS); L.rotate(s / RADIUS); L.translate(0, -RADIUS - up); draw(); L.restore(); }
function shape(fill, ...points) { L.fillStyle = fill; L.beginPath(); points.forEach((p, i) => p.length === 2 ? L[i ? "lineTo" : "moveTo"](...p) : p.length === 4 ? L.quadraticCurveTo(...p) : L.bezierCurveTo(...p)); L.closePath(); L.fill(); }
function stroke(colour, width, ...points) { Object.assign(L, { strokeStyle: colour, lineWidth: width, lineCap: "round", lineJoin: "round" }); L.beginPath(); points.forEach((p, i) => p.length === 2 ? L[i ? "lineTo" : "moveTo"](...p) : L.quadraticCurveTo(...p)); L.stroke(); }
function blend(x, y, x2, y2, ...colours) { const g = L.createLinearGradient(x, y, x2, y2); colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c)); return g; }
function halo(x, y, r, colour) { const g = L.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i <= 24; i++) { const f = i / 24; g.addColorStop(f, `rgb(${colour} / ${.95 * Math.exp(-((f / .13) ** 2)) + .035 * (1 - f) ** 5})`); } L.fillStyle = g; L.fillRect(x - r, y - r, 2 * r, 2 * r); }

function train(since, t) {
  const nose = t < HOME ? -1010 + 205 * t : 860 + 240 * (t - HOME);
  for (let i = 0; i < 8; i++) put(nose - 40 - i * 77, 0, () => {
    L.scale(1.35, 1.35);
    shape("#0b090b", [-27, 0], [-27, -12], ...(i ? [[27, -12], [27, 0]] : [[12, -12.5], [25, -11, 30, 0]]));
    for (let w = 0; w < 6; w++) if (chance(i * 9 + w) > .2 && (i || w < 4)) { L.fillStyle = chance(i * 5 + w * 3) > .3 ? "#ffd694" : "#e39a4c"; L.fillRect(-23.5 + w * 8, -9, 5.4, 4); }
    if (!i) { halo(29, -4, 60, "255 226 170"); L.fillStyle = "#fff3d8"; L.fillRect(26, -5.5, 4, 3.5); }
  });
}

// Where a foot is, seen from the body: it stays where it stands while the body passes over it, then it is thrown forward.
function gait(gone, stride, late) { const x = ((gone / stride + late) % 1 + 1) % 1, u = (x - .6) / .4; return x < .6 ? [stride * (.3 - x), 0] : [stride * (.6 * u * u * (3 - 2 * u) - .3), Math.sin(u * Math.PI)]; }

function fox(since) {
  const gone = 118 * since, bob = 1.4 * Math.abs(Math.sin(gone / 25 * Math.PI)), low = -22;
  const legs = (colour) => [[-19, .5, -1, .8], [15, 0, 1, .8], [-16, 0, -1, 1], [18, .5, 1, 1]].forEach(([x, late, way, near]) => { const [dx, up] = gait(gone, 50, late), foot = [x + dx * .8, -up * 6]; const knee = [x + dx * .3 + way * (way < 0 ? -1.5 : .5), low + 9]; shape(colour, [x - 4.5, low - 3], [x + 4.5, low - 3], [knee[0] + 1.6, knee[1]], [knee[0] - 1.6, knee[1]]); stroke(colour, 2.5 * near, knee, [x + dx * .5 - (way < 0 ? 5 : 0), -7 - up * 5, ...foot]); stroke(colour, 2, foot, [foot[0] + 2.6, foot[1]]); });
  const body = (fill, dy = 0) => shape(fill, [-22, -30 + dy], [-34, -33 + dy, -44, -27 + dy, -58, -19 + dy], [-68, -13, -74, -11], [-66, -8, -52, -9], [-38, -12, -25, -22], [-10, -19, 4, -20], [14, -17, 21, -21], [27, -26, 31, -29], [37, -28, 47, -29], [48, -30.5, 45, -32 + dy], [40, -36 + dy, 36, -37 + dy], [35.5, -44 + dy], [31.5, -38.5 + dy], [28, -44.5 + dy], [27, -36 + dy], [21, -33 + dy, 12, -32.5 + dy], [-6, -31 + dy, -22, -30 + dy]);
  const post = (i) => (wood) => { const lean = (chance(i) - .5) * 9; shape(wood, [-4, 6], [-4 + lean, -66 - 12 * chance(i + 4)], [4 + lean, -67 - 12 * chance(i + 4)], [5, 6]); };
  const BLUE = "rgb(66 88 138 / .6)", cast = (draw) => { L.save(); L.transform(1, 0, -2.3, -.42, 0, 0); draw(BLUE); L.restore(); };
  const posts = [-905, -742, -590, -432, -291, -128, 470, 640, 788, 961], at = 40 + gone;
  posts.forEach((s, i) => put(s, 0, () => cast(post(i)))); put(at, 0, () => { L.scale(1.15, 1.15); cast((blue) => { body(blue); legs(blue); }); });
  for (const y of [54, 30]) for (let i = 0; i < posts.length - 1; i++) if (i !== 5) { L.save(); L.translate(0, APEX - 540 + RADIUS); const on = (s, up) => [Math.sin(s / RADIUS) * (RADIUS + up), -Math.cos(s / RADIUS) * (RADIUS + up)]; stroke("rgb(60 52 60 / .7)", 1.4, on(posts[i], y), [...on((posts[i] + posts[i + 1]) / 2, y - 13 * chance(i + y)), ...on(posts[i + 1], y)]); L.restore(); }
  posts.forEach((s, i) => put(s, 0, () => { post(i)(blend(-5, 0, 6, 0, "#c08a68", "#4a3836", "#261f23")); const lean = (chance(i) - .5) * 9, top = -67 - 12 * chance(i + 4); shape("#eef0f6", [-6 + lean, top + 2], [-5 + lean, top - 7, 5 + lean, top - 7, 6 + lean, top + 2]); }));
  // Against the light: nearly black, a bright edge along the back, and fur that breaks it.
  put(at, bob, () => {
    L.scale(1.15, 1.15); legs("#1c110e"); body("#ffcb96", -1.3); body(blend(0, -44, 0, -10, "#5a2c17", "#2c1711", "#190f0d")); shape("rgb(214 196 184 / .55)", [-74, -11], [-70, -14, -64, -15], [-62, -11, -64, -8.5], [-70, -9, -74, -11]);
    const back = [[-72, -12], [-58, -19.5], [-42, -28], [-22, -30.5], [-5, -31.5], [12, -33], [26, -36]], belly = [[-70, -9], [-52, -9], [-38, -12.5], [-25, -21.5]];
    for (const [line, n, colours, side] of [[back, 210, ["rgb(255 203 150 / .8)", "#4a2414"], -1], [belly, 70, ["#190f0d", "#2c1711"], 1]]) for (let i = 0; i < n; i++) { const x = chance(i + 300 * side) * (line.length - 1), k = Math.floor(x), f = x - k, [a, b] = [line[k], line[k + 1]], px = a[0] + (b[0] - a[0]) * f, py = a[1] + (b[1] - a[1]) * f, long = (k < 2 ? .22 : .13) * (.5 + chance(i + 500)), wild = 1.3 * chance(i + 700); stroke(colours[i % 2], .5, [px, py], [px - (b[0] - a[0]) * long, py - (b[1] - a[1]) * long + side * wild]); }
  });
  for (let i = 0; i < 9; i++) put(-1000 + ((chance(i) * 2000 + since * (260 + 120 * chance(i + 3))) % 2000), 3 + 10 * chance(i + 7), () => { L.scale(1, .05); L.globalAlpha = .45; halo(0, 0, 130 + 90 * chance(i + 5), "255 240 236"); L.globalAlpha = 1; });
}

function pencil(since) {
  const tip = -300 + 560 * since, body = 105, lead = 74, cone = 268, bite = [30, 44, 25];              // how far the lacquer reaches down on each of the three sides one sees
  const across = (...c) => blend(0, -body, 0, body, ...c), lacquer = () => shape(across("#0b322d", "#1d6a5c", "#2f8f7c", "#175247", "#0f3f38", "#061d1a"), [cone + 4, -body], [1900, -body], [1900, body], [cone - 10, body], [cone + bite[0], body * .7, cone - 3, body / 3 + 3], [cone + bite[1], 4, cone + 7, -body / 3], [cone + bite[2], -body * .7, cone + 4, -body]);
  const draw = () => {
    lacquer(); L.save(); L.beginPath(); L.rect(cone - 20, -body, 1700, 2 * body); L.clip();
    // Printed in gilt once, and rubbed by a hand ever since; edges worn pale, small dents.
    Object.assign(L, { fillStyle: "rgb(214 190 128 / .85)", font: "500 38px Futura", letterSpacing: "7px", textAlign: "left", textBaseline: "middle" }); L.fillText("LONG WAY ROUND  2B", cone + 118, 1); Object.assign(L, { letterSpacing: "0px", textBaseline: "alphabetic" });
    for (let i = 0; i < 90; i++) { const x = cone + 100 + 560 * chance(i), y = -26 + 52 * chance(i + 100); stroke(`rgb(35 116 101 / ${.4 + .5 * chance(i + 9)})`, 1 + 3.5 * chance(i + 5) ** 3, [x, y], [x + 6 + 34 * chance(i + 7), y + 5 * (chance(i + 3) - .5)]); }
    for (const [y, light] of [[-body / 3 + 1, .55], [body / 3 + 1, .2]]) for (let i = 0; i < 46; i++) { const x = cone + 14 + 16 * i; stroke(`rgb(190 232 218 / ${light * chance(i + y) ** 1.5})`, 1.4 + 2.2 * chance(i + 60), [x, y], [x + 17, y + .8 * (chance(i + 80) - .5)]); }
    shape(blend(0, -body * .62, 0, -body * .36, "rgb(255 255 255 / 0)", "rgb(226 246 240 / .34)", "rgb(255 255 255 / 0)"), [cone, -body * .62], [1900, -body * .62], [1900, -body * .36], [cone, -body * .36]);
    for (let i = 0; i < 70; i++) { const x = cone + 30 + 700 * chance(i + 210), y = body * (1.9 * chance(i + 230) - .95), wide = 1 + 4 * chance(i + 250) ** 4; L.fillStyle = i % 4 ? `rgb(6 28 25 / ${.25 + .4 * chance(i)})` : `rgb(206 226 214 / ${.2 + .3 * chance(i)})`; L.beginPath(); L.ellipse(x, y, wide * (1 + 2 * chance(i + 270)), wide, chance(i) * 3, 0, 7); L.fill(); }
    L.restore();
    // Bare wood, cut by a sharpener that turns round it, and dirty from the lead.
    shape(across("#a0764a", "#dcb27e", "#eccb9c", "#c99a66", "#875a35", "#5b391e"), [lead, -29], [cone + 5, -body + 1], [cone + bite[2], -body * .7, cone + 8, -body / 3], [cone + bite[1], 4, cone - 2, body / 3 + 3], [cone + bite[0], body * .7, cone - 9, body - 1], [lead, 29], [lead - 9, 0, lead, -29]);
    L.save(); L.beginPath(); L.moveTo(lead, -29); L.lineTo(cone + 5, -body + 1); L.lineTo(cone + 24, 0); L.lineTo(cone - 9, body - 1); L.lineTo(lead, 29); L.clip();
    for (let i = 0; i < 60; i++) { const v = 1.96 * chance(i + 11) - .98, from = lead + 150 * chance(i + 4), to = from + 40 + 130 * chance(i + 70); stroke(`rgb(${i % 3 ? "96 56 26" : "250 222 178"} / ${.08 + .2 * chance(i + 9)})`, .8 + 1.4 * chance(i + 31), [from, v * (29 + (from - lead) * .39)], [to, v * (29 + (to - lead) * .39)]); }
    for (let i = 0; i < 26; i++) { const x = lead + 6 + 8.4 * i + 5 * chance(i + 21), h = 29 + (x - lead) * .39; stroke(`rgb(92 56 28 / ${.05 + .13 * chance(i + 33)})`, 1 + chance(i), [x + 7, -h], [x - 9 - .06 * x, 0, x + 5, h]); }
    L.fillStyle = blend(lead, 0, lead + 80, 0, "rgb(52 46 46 / .5)", "rgb(60 50 46 / 0)"); L.fillRect(lead - 10, -80, 100, 160); L.restore();
    // The cut edge of the lacquer, chipped.
    stroke("rgb(146 206 190 / .5)", 1.6, [cone + 7, -body + 3], [cone + bite[2] + 2, -body * .7, cone + 10, -body / 3], [cone + bite[1] + 2, 4, cone, body / 3 + 3], [cone + bite[0] + 2, body * .7, cone - 7, body - 3]);
    shape(across("#26262a", "#54555d", "#8f919c", "#46474e", "#26272b", "#121215"), [4, -6], [lead + 2, -30], [lead - 6, 0, lead + 2, 30], [4, 5], [-4, 1, 4, -6]); for (let i = 0; i < 16; i++) { const y = .9 * (2 * chance(i + 51) - 1); stroke(`rgb(${i % 2 ? "22 22 26" : "196 198 208"} / .3)`, 1, [8 + 20 * chance(i), y * 9], [lead - 6, y * 27]); }
  };
  // The canvas blurs nothing that is mirrored, so the shadow is the same outline, blurred and turned.
  put(tip, 0, () => { L.save(); L.rotate(-.36); L.filter = "blur(16px)"; shape("rgb(48 46 62 / .5)", [0, -4], [cone, -body], [1900, -body], [1900, body], [cone, body], [0, 4]); L.restore(); L.save(); L.rotate(-.92 + .02 * Math.sin(since * 9)); draw(); L.restore(); });
}

function needle(since) {
  const bob = 2.2 * Math.sin(since * 21) + 3 * Math.sin(since * 5);
  put(150 + 3 * Math.sin(since * 13), -262 + bob, () => {
    L.save(); L.scale(1, -.7); L.globalAlpha = .55; shape("#000", [-4, 0], [120, -60], [150, -130], [900, -420], [980, -180], [240, -14]); L.restore();
    stroke(blend(0, -4, 10, 14, "#fff3e2", "#a39a92", "#4c4744"), 9, [2, -12], [128, -58]); stroke("rgb(255 250 240 / .8)", 2, [4, -15], [126, -61]);
    shape("#efe6da", [-7, -14], [8, -18], [1, 1]); halo(0, -3, 16, "255 244 225");
    shape(blend(120, -190, 200, 10, "#3d2f2b", "#141215", "#08080a"), [106, -46], [122, -176], [150, -196, 190, -210], [1100, -560], [1100, -190], [250, -28], [140, -22, 106, -46]);
    stroke("rgb(255 176 112 / .75)", 3, [124, -174], [150, -194, 190, -209], [1100, -559]); stroke("rgb(255 225 200 / .35)", 2, [108, -48], [122, -174]);
    for (let i = 0; i < 40; i++) { const x = 170 + 620 * chance(i + 90), y = -40 - .33 * (x - 170) - 70 * chance(i + 60); stroke(`rgb(230 214 200 / ${.08 + .3 * chance(i) ** 3})`, 1 + 1.6 * chance(i + 7), [x, y], [x + 26 * chance(i + 33) ** 4 + .5, y - 3 * chance(i + 2)]); }
  });
}

function stations(since) {
  const names = [[540, -1010], [600, -742], [700, -446], [850, -118], [1000, 178], [1200, 520], [1400, 806], [1600, 1040]];
  for (let i = 0; i < names.length - 1; i++) for (let k = 0; k < 10; k++) put(names[i][1] + (names[i + 1][1] - names[i][1]) * k / 10, 0, () => { L.fillStyle = "#1d0d05"; L.fillRect(k ? -1.5 : -3.5, 14, k ? 3 : 7, k ? (k === 5 ? 44 : 27) : 66); });
  for (const [n, s] of names) put(s, 0, () => { Object.assign(L, { fillStyle: "#1d0d05", font: "500 96px Futura", textAlign: "center", letterSpacing: "-3px" }); L.fillText(n, 0, 172); });
  Object.assign(L, { letterSpacing: "3px" }); for (const [name, s] of [["Harbour", -590], ["North", -270], ["Ida", 40], ["Lower town", 360], ["Night mail", 690]]) put(s, 0, () => { Object.assign(L, { fillStyle: "rgb(130 28 14)", font: "500 34px Futura", textAlign: "center" }); L.fillText(name, 0, 262); }); L.letterSpacing = "0px";
  const at = 40 - 330 * Math.exp(-since * 5.5) * Math.cos(since * 7); put(at, 0, () => { L.save(); L.filter = "blur(9px)"; L.fillStyle = "rgb(40 10 0 / .5)"; L.fillRect(9, -44, 12, 760); L.restore(); L.fillStyle = blend(-5, 0, 5, 0, "#6e1208", "#f2522a", "#ff9a62", "#c22d14"); L.fillRect(-4.5, -52, 9, 760); });
}

function sparks(since) {
  for (let i = 0; i < 22; i++) { const age = (since * (.9 + chance(i)) + chance(i + 30)) % 1, s = -950 + 1900 * chance(i + 60) + 46 * Math.sin(age * 5 + i) + age * 60, up = 8 + age * (130 + 260 * chance(i + 90)), left = 1 - age; put(s, up, () => { L.globalAlpha = left; halo(0, 0, 13, "255 120 30"); stroke("#ffd9a0", 2.6 * left + .8, [0, 0], [(chance(i + 7) - .5) * 9, 9 + 6 * chance(i)]); L.globalAlpha = 1; }); }
}

function readings(since) {
  Object.assign(L, { fillStyle: "rgb(214 224 230 / .85)", font: "500 25px 'Helvetica Neue'", textAlign: "left" });
  stage.says("Depth 14 cm Rate 81", () => { L.fillText("Depth  14 cm", -880, -432); L.fillText("Rate  81", -880, -396); L.fillStyle = "rgb(240 190 90 / .9)"; L.fillText("Gain  52", -880, -360); });
  for (let i = 0; i < 22; i++) { L.fillStyle = "rgb(214 224 230 / .75)"; L.fillRect(884 - (i % 5 ? 0 : 12), -420 + i * 42, i % 5 ? 9 : 21, 2.4); }
  // Somebody is measuring a wall.
  const k = Math.min(1, since * 2.4), x = 238 + 14 * k, y = 214 + 92 * k, cross = (x, y) => { stroke("#f1d35c", 2.6, [x - 11, y], [x + 11, y]); stroke("#f1d35c", 2.6, [x, y - 11], [x, y + 11]); }; cross(238, 214); cross(x, y); L.setLineDash([3, 9]); stroke("#f1d35c", 2.4, [238, 214], [x, y]); L.setLineDash([]);
}

function ant(since) {
  const gone = 128 * since, s = -330 + gone, up = lip(s), tilt = -Math.atan((lip(s + 60) - lip(s - 60)) / 120);
  put(s, up, () => {
    const floor = (x) => up - lip(s + x), breath = 1.2 * Math.sin(since * 9);
    const leg = (root, reach, late, near) => {
      const [dx, lift] = gait(gone, 104, late), x = reach + dx, y = floor(x) - 24 * lift, hip = [root, -46 + breath], knee = [root + (x - root) * .5 + Math.sign(reach - root) * 8, -98 - 10 * lift], ankle = [x - Math.sign(reach - root) * 15, y - 15], colour = near ? "#170b07" : "#3d291c";
      stroke(colour, near ? 7 : 5.5, hip, [(hip[0] + knee[0]) / 2 - 3, (hip[1] + knee[1]) / 2 - 5, ...knee]); stroke(colour, near ? 4.6 : 3.8, knee, ankle); stroke(colour, 2.8, ankle, [x, y]); stroke(colour, 2.4, [x, y], [x + 7, y - 1]); L.fillStyle = colour; L.beginPath(); L.arc(...knee, near ? 3.7 : 3, 0, 7); L.fill();
      if (near) { stroke("rgb(236 176 112 / .5)", 1.1, [hip[0] + (knee[0] - hip[0]) * .35 - 3, hip[1] + (knee[1] - hip[1]) * .35 - 2], [knee[0] - 4, knee[1] - 1]); for (let i = 0; i < 7; i++) { const f = i / 7, px = knee[0] + (ankle[0] - knee[0]) * f, py = knee[1] + (ankle[1] - knee[1]) * f; stroke("rgb(40 20 12 / .8)", 1, [px, py], [px + 7, py + 5]); } }
    };
    const reach = [[4, -74, 0], [20, 16, .5], [36, 104, 0]]; L.save(); L.scale(1, -.16); L.globalAlpha = .5; halo(-20, 0, 170, "40 16 10"); L.restore();
    L.filter = "blur(1.8px)"; for (const [root, far, late] of reach) leg(root, far + 12, late + .5, false); L.filter = "none";
    L.save(); L.rotate(tilt); L.translate(0, breath);
    // Light comes from behind: dark in the middle, amber where the shell is thin, one hard glint.
    const lit_ = (x, y, w, h, a, tail = 0) => {
      L.save(); L.translate(x, y); L.rotate(a); L.scale(w, h); const c = L.createRadialGradient(.08, .42, .3, .02, .1, 1.12); [[0, "#0a0403"], [.5, "#180b06"], [.76, "#38190c"], [.89, "#7d3f1a"], [.96, "#c98242"], [1, "#f6c48c"]].forEach(([k, v]) => c.addColorStop(k, v)); L.fillStyle = c;
      L.beginPath(); L.moveTo(1, .05); L.bezierCurveTo(.95, -.75, .4, -1.02, -.05, -1); L.bezierCurveTo(-.6, -.98, -.92 - tail * .3, -.5, -1 - tail, .12 + tail); L.bezierCurveTo(-.8, .75, -.4, .98, .05, .96); L.bezierCurveTo(.6, .92, 1, .6, 1, .05); L.fill(); L.restore();
    };
    const hair = (x, y, w, h, n, long) => { for (let i = 0; i < n; i++) { const a = -Math.PI * (.06 + .9 * chance(i + x)), px = x + w * Math.cos(a), py = y + h * Math.sin(a), far = long * (.4 + .9 * chance(i + 8)); stroke(`rgb(120 74 40 / ${.35 + .4 * chance(i)})`, .8, [px, py], [px + Math.cos(a) * far - 3, py + Math.sin(a) * far]); } };
    hair(-88, -60, 62, 36, 60, 9); lit_(-88, -60, 64, 37, .1, .1); for (const [x, k] of [[-117, .8], [-85, .95], [-56, .75]]) { const g_ = L.createLinearGradient(0, -98, 0, -34); g_.addColorStop(0, "rgb(236 176 112 / .75)"); g_.addColorStop(.5, "rgb(120 66 32 / .3)"); g_.addColorStop(1, "rgb(0 0 0 / 0)"); stroke(g_, 1.7, [x, -60 - 36 * k], [x + 15, -62, x + 2, -60 + 34 * k]); }
    lit_(-19, -52, 8, 13, -.25); lit_(-2, -50, 9, 9, 0); lit_(20, -54, 28, 15, .16); lit_(48, -62, 20, 16, -.3); hair(36, -60, 34, 15, 24, 6);
    shape("#120805", [98, -64], [116, -58, 122, -44], [112, -48, 98, -50]); lit_(86, -70, 33, 22, .5); hair(86, -70, 28, 21, 18, 5); L.save(); L.translate(92, -77); L.rotate(.5); L.fillStyle = blend(0, -8, 0, 8, "#6a4a38", "#070403"); L.beginPath(); L.ellipse(0, 0, 6.5, 4.6, 0, 0, 7); L.fill(); L.restore();
    for (const [x, y, w, a] of [[-104, -88, 19, -.2], [30, -68, 9, .1], [80, -86, 9, .3]]) { L.save(); L.translate(x, y); L.rotate(a); L.scale(1, .28); halo(0, 0, w * 2.4, "255 246 224"); L.restore(); }
    for (const k of [1, 0]) { const w = 9 * Math.sin(since * 13 + k * 2), colour = k ? "#4a3323" : "#1a0c07", elbow = [130 + k * 9, -128 + w * .4]; stroke(colour, 3.4, [102, -82], [118, -104, ...elbow]); for (let i = 0; i < 9; i++) stroke(colour, 2.4 + .16 * i, [elbow[0] + 5.4 * i, elbow[1] + .42 * i * i + w * .06 * i], [elbow[0] + 5.4 * i + 3.6, elbow[1] + .42 * (i + .7) ** 2 + w * .06 * i]); }
    L.restore(); for (const [root, far, late] of reach) leg(root, far, late, true);
  });
}

function craft(since) {
  L.save(); L.translate(300 + 46 * since, -206 - 7 * since); L.rotate(.1 + .05 * since); L.scale(.5, .5);
  for (const side of [-1, 1]) { shape(blend(0, -9, 0, 9, "#8a93a8", "#2d3448"), [side * 13, -8], [side * 48, -8], [side * 48, 8], [side * 13, 8]); for (let i = 1; i < 4; i++) stroke("#c7cede", 1, [side * (13 + i * 9), -8], [side * (13 + i * 9), 8]); }
  shape(blend(-10, 0, 10, 0, "#fff6e2", "#b98f4d", "#3a2a18"), [-10, -12], [10, -12], [10, 13], [-10, 13]); stroke("#d9d9dd", 2, [0, 13], [0, 24]); shape("#e9e9ee", [-11, 30], [0, 20, 11, 30]); L.restore();
  if (since > .3) { L.save(); L.translate(300 + 46 * since - 34, -210 - 7 * since); halo(0, 0, 44 * Math.max(0, 1 - Math.abs(since - .46) / .16), "255 250 240"); L.restore(); }
}

// A letter for the fire.
const page = canvas(alive.width, alive.height), P = page.getContext("2d"); P.translate(page.width / 2, page.height / 2); P.rotate(-.05); P.font = "29px 'American Typewriter'";
["had meant to say it at the station, and then the train was early, for once,", "and I stood there with my hat in my hand like a man selling hats.", "So here it is on paper, where I can cross things out.", "", "I have looked at the word for a week now. It is a small word. My sister", "says it fits in any sentence. I have tried it in several, and it falls out", "of all of them, or it stays in and the rest of the sentence leaves.", "You would laugh. You would say, then use another one, there are plenty,", "they cost nothing. But they do, Ida, and I have been careless with them,", "and now that I need one there is only this one left, and the post goes", "at six. I will put it at the end, where you cannot miss it, and then I", "will burn this and simply come."].forEach((row, i) => P.fillText(row, -640, -520 + i * 46));

// 1. The stuff itself, a little larger than the frame: colour in the upper half, bumps below.
let made = null;
function make(kind, values) {
  if (made?.kind !== kind) {
    // A browser keeps only a few of these alive, so hand the last one back.
    made?.print.getContext("webgl2").getExtension("WEBGL_lose_context").loseContext();
    const flat = WORLDS[kind].flat, print = canvas(WIDE, flat ? TALL : TALL * 2);
    made = { kind, print, fresh: true, draw: stage.shader(print, `
        #define SEED vec2(${KINDS.indexOf(kind) * 613}, ${KINDS.indexOf(kind) * 377})
        ${TOOLS}
        void main() {
          vec2 uv = vec2(at.x, ${flat ? "at.y" : "fract(at.y * 2.)"}), p = (uv - .5) * vec2(${1920 * OVER}, ${1080 * OVER}), v = p - vec2(0, ${APEX - 540}. + ${RADIUS}.);
          float s = atan(v.x, -v.y) * ${RADIUS}., d = ${RADIUS}. - length(v);
          { ${WORLDS[kind].code} }
          float h = clamp(high + 8., 0., 255.);
          colour = ${flat ? "" : "at.y >= .5 ? vec4(floor(h) / 255., fract(h), glow_ > 0. ? .5 + .5 * min(glow_, 1.) : .49 * clamp(gloss, 0., 1.), 1) : "}vec4(clamp(base, 0., 1.), 1);
        }`) };
  }
  if (made.fresh || WORLDS[kind].moves) { made.draw(values); made.fresh = false; return true; }
  return false;
}

// 2. A lamp beside it: light on the slopes, cast shadows, dark hollows, wet glints.
const lit = canvas(WIDE, TALL), photo = stage.shader(lit, `
    uniform sampler2D print; uniform vec3 sun, warm, shade; uniform float glow, shine, light;
    ivec2 on(vec2 q) { return ivec2(clamp(q, vec2(0), vec2(${WIDE - 1}, ${TALL - 1}))); }
    float tall(vec2 q) { vec2 h = texelFetch(print, on(q) + ivec2(0, ${TALL}), 0).rg; return h.r * 255. + h.g; }
    float smooth_(vec2 q, float lod) { return textureLod(print, vec2(q.x / ${WIDE}., clamp(q.y / ${TALL}., .02, .98) * .5 + .5), lod).r * 255. + .5; }
    void main() {
      vec2 q = vec2(at.x * ${WIDE}., at.y * ${TALL}.); vec3 base = texelFetch(print, on(q), 0).rgb; base = pow(base, vec3(2.2));
      float h = tall(q), kind = texelFetch(print, on(q) + ivec2(0, ${TALL}), 0).b, gloss = kind < .5 ? kind * 2. : 0., self = max(glow, kind * 2. - 1.);
      vec2 slope = vec2(tall(q + vec2(1, 0)) - tall(q - vec2(1, 0)), tall(q + vec2(0, 1)) - tall(q - vec2(0, 1))) * .5; slope = slope * .55 + .45 * vec2(tall(q + vec2(3, 0)) - tall(q - vec2(3, 0)), tall(q + vec2(0, 3)) - tall(q - vec2(0, 3))) / 6.;
      slope /= 1. + .25 * length(slope);
      vec3 n = normalize(vec3(-slope, 1.)), l = normalize(sun); float open = 1.;
      for (int i = 1; i <= 36; i++) { float t = float(i) * (1. + float(i) * .07); open = min(open, 1. - clamp((tall(q + l.xy / length(l.xy) * t) - h - t * l.z / length(l.xy) - .6) / (1.5 + t * .16), 0., 1.)); }
      float hollow = 1.; for (int i = 2; i < 7; i++) hollow *= 1. - .5 * clamp((smooth_(q, float(i)) - h) / (5. * exp2(float(i) * .8)), 0., 1.);
      vec3 half_ = normalize(l + vec3(0, 0, 1)); float wet = pow(max(dot(n, half_), 0.), 60.) * gloss * shine * open;
      vec3 lamp = warm * light * max(dot(n, l), 0.) / max(l.z, .35) * open * .8 + shade * hollow * (.75 + .25 * n.z);
      vec3 seen = base * mix(lamp, vec3(1), self * (self > glow ? 1. : .55 + .45 * hollow)) + wet * vec3(1., .97, .9) * .85;
      seen = seen / (1. + .22 * max(max(seen.r, seen.g), seen.b)) * 1.1;
      colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)), 1);
    }`);

// 3. The camera: a shallow lens, light that bleeds in the film, worn letters, grain and dust.
const film = stage.shader(document.getElementById("world"), `
    uniform sampler2D lit, words, alive; uniform float frame, cut, near, grain, living; uniform vec3 soft;
    uint mixed(uvec2 q) { q = q * 1664525u + 1013904223u; q.x += q.y * 1664525u; q.y += q.x * 1664525u; q ^= q >> 16u; q.x += q.y * 1664525u; return q.x ^ (q.x >> 16u); }
    float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p)) + 65536))) / 4294967295.; }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
    float clump(vec2 p, float seed) { float v = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) v += (hash(p + vec2(x, y) + seed) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); return v; }
    vec3 light(vec3 c) { return pow(c, vec3(2.2)); }
    vec2 on(vec2 p) { return p / vec2(${1920 * OVER}, ${1080 * OVER}) + .5; }
    void main() {
      vec2 px = at * vec2(1920, 1080), weave = .9 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5), p = px - vec2(960, 540) + weave, apex = vec2(0, ${APEX - 540});
      vec2 q = apex + (p - apex) / near; float d = ${RADIUS}. - length(p - apex - vec2(0, ${RADIUS}));
      float r = d < 0. ? soft.x * smoothstep(30., 520., -d) : soft.y * smoothstep(70., 560., d); r += soft.z * smoothstep(260., 1000., abs(p.x)); r += .75 + 1.6 * pow(length(p) / 1100., 3.);
      vec3 seen = vec3(0); float turn = 6.28 * hash(px); vec2 split = p * .00055 * (length(p) / 1100.);
      for (int i = 0; i < 22; i++) {
        float k = float(i) + .5, a = k * 2.39996 + turn; vec2 o = r * sqrt(k / 22.) * vec2(cos(a), sin(a)); float lod = max(0., log2(r * .5)); vec3 one = vec3(light(textureLod(lit, on(q + o + split), lod).rgb).r, light(textureLod(lit, on(q + o), lod).rgb).g, light(textureLod(lit, on(q + o - split), lod).rgb).b);
        vec4 over = living > .5 ? textureLod(alive, on(q + o), max(0., lod - .3)) : vec4(0); seen += over.a > .003 ? one * (1. - over.a) + light(over.rgb / over.a) * over.a : one;   // canvases arrive with their colour already multiplied
      }
      seen /= 22.;
      // The letters were printed with the picture: soft, a little eaten at the edges.
      vec2 rag = .8 * vec2(noise(px * .33 + cut * 9.) - .5, noise(px * .33 + cut * 9. + 50.) - .5); float ink = 0.; for (int i = 0; i < 5; i++) ink += texture(words, (px + weave + rag + .8 * vec2(i == 1 ? 1 : i == 2 ? -1 : 0, i == 3 ? 1 : i == 4 ? -1 : 0)) / vec2(1920, 1080)).a / 5.;
      ink *= .97 + .03 * noise(px * .5 + cut); seen = mix(seen, vec3(.93, .9, .83), ink * .99);
      // Bright light passes through the film and comes back red.
      vec3 bleed = vec3(0); for (int i = 3; i < 7; i++) bleed += pow(light(textureLod(lit, on(q), float(i)).rgb), vec3(1.6)) * .25; float spill = .5 * textureLod(words, at, 4.).a + .5 * textureLod(words, at, 5.5).a;
      seen += bleed * vec3(.12, .045, .022) + spill * vec3(.075, .04, .022);
      seen *= 1. - .34 * pow(length(p / vec2(1180, 860)), 2.6); seen *= 1. + .022 * (hash(vec2(frame, 3.)) - .5);
      // Paper white is never white, and black is never quite black.
      seen = mix(vec3(dot(seen, vec3(.28, .6, .12))), seen, .8); vec3 c = pow(max(seen, 0.), vec3(1. / 2.2)); c = mix(c, c * c * (3. - 2. * c), .3); c = c * vec3(.957, .95, .93) + vec3(.02, .021, .024);
      float bright = dot(c, vec3(.3, .55, .15)), much = .6 * grain * (.024 + .115 * sqrt(clamp(bright, 0., 1.)) * (1.15 - bright));
      float g = .62 * clump(px, frame * 131.) + .5 * clump(px * .52, frame * 71. + 900.); vec3 tint = vec3(clump(px * .7, frame * 37.), clump(px * .7, frame * 41. + 300.), clump(px * .7, frame * 43. + 600.));
      c += much * (g + .3 * tint);
      // A speck or a hair now and then, on one frame only.
      for (int i = 0; i < 3; i++) { float n = float(i) + frame * 7.; if (hash(vec2(n, 21.)) < .8) continue; vec2 o = px - vec2(1920. * hash(vec2(n, 22.)), 1080. * hash(vec2(n, 23.))); o += 5. * (vec2(noise(o * .12 + n), noise(o * .12 + n + 30.)) - .5); c = mix(c, vec3(.88, .87, .82), .6 * smoothstep(1., -1., length(o * vec2(1., .6)) - 1.5 - 2.6 * hash(vec2(n, 24.)))); }
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

const sheet = canvas(1920, 1080), g = sheet.getContext("2d");

// The words stand still on straight lines, just above the crest.
function written(text) {
  Object.assign(g, { fillStyle: "#fff", textAlign: "center", textBaseline: "alphabetic", font: "78px Charter", letterSpacing: "0px" });
  text.split("\n").forEach((row, i, rows) => g.fillText(row, 960, APEX - 30 - 86 * (rows.length - 1 - i)));
}

stage.draw((t) => {
  const n = CUTS.findLastIndex(([start]) => start <= t + 1e-6), [start, kind] = CUTS[n], world = WORLDS[kind], since = t - start, home = t >= HOME;
  // At home it is night, and at the very end the first dawn comes up again.
  const p = clamp((t - DAY[0]) / (DAY[1] - DAY[0])), day = home ? p * p * (3 - 2 * p) : 1;
  if (make(kind, { time: t, since, day, page }) && !world.flat) photo({ print: made.print, sun: world.sun, glow: world.glow ?? 0, shine: world.shine ?? 0, light: world.light, warm: world.lamp ?? [1.08, 1, .88], shade: world.shade ?? [.2, .235, .29] });
  L.reset(); L.translate(alive.width / 2, alive.height / 2); world.life?.(since, t);

  g.clearRect(0, 0, 1920, 1080);
  const said = lines.find(([, from, to]) => t >= from && t < to);
  if (said) { g.globalAlpha = said === lines.at(-1) ? clamp((said[2] - t) / FADE) : 1; stage.says(said[0], () => written(said[0])); g.globalAlpha = 1; }
  film({
    lit: world.flat ? made.print : lit, words: sheet, alive, living: world.life ? 1 : 0, frame: Math.floor(t * stage.fps + .01), cut: n, grain: world.grain, soft: [...world.soft, 0].slice(0, 3),
    // Every world but the first comes a little closer.
    near: kind === "dawn" ? 1 : 1.01 + .012 * since,
  });
});
