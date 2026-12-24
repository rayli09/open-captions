const FPS = 24;
// Sixteen round things. Every one has the same black pupil, and `rim` is how far out it goes:
// 1 is half the height of the frame.
const WORLDS = [
  ["iris", 1.02], ["turbine", 1.25], ["rose", 1.03], ["eclipse", .95], ["dahlia", 1.2], ["city", 1], ["coil", 1], ["wood", 1.09],
  ["dial", 1.1], ["weave", 1.08], ["sunflower", 1.25], ["sparks", 1.15], ["dawn", 1.05], ["dome", 1.6], ["lens", 1.12], ["hole", .9],
].map(([name, rim], n) => ({ name, rim, n }));
const world = (name) => WORLDS.find((one) => one.name === name);
// Frame, what is seen from then, and how it comes: "cut", or a ring that closes ("in") or opens ("out").
const CUTS = [
  [0, "lens", "cut"], [32, "iris", "cut"], [43, "turbine", "in"], [52, "rose", "in"],
  [64, "dawn", "out"], [76, "dome", "in"], [84, "coil", "in"], [92, "eclipse", "cut"], [100, "sunflower", "in"], [108, "wood", "in"], [116, "city", "cut"], [122, "dial", "in"],
  [132, "dahlia", "cut"], [136, "lens", "cut"], [140, "eclipse", "cut"], [144, "dawn", "cut"], [148, "city", "cut"], [152, "weave", "cut"], [156, "sunflower", "cut"],
  [160, "wood", "cut"], [162, "dial", "cut"], [164, "dome", "cut"], [166, "rose", "cut"], [168, "turbine", "cut"], [170, "iris", "cut"], [172, "sparks", "cut"], [174, "coil", "cut"],
  [176, "dahlia", "cut"],
  [320, "hole", "cut"], [344, "iris", "cut"], [376, "turbine", "in"], [388, "lens", "in"],
].map(([at, name, how]) => ({ at, how, ...world(name) }));
// The quiet line, from and to which frame.
const LINES = [
  ["The eye is the first circle;", 6, 58], ["the horizon which it forms is the second;", 62, 126],
  ["and throughout nature this primary figure is repeated without end.", 130, 191],
  ["Around every circle another can be drawn.", 196, 270], ["Every end is a beginning.", 326, 416],
];
// Words as big as the frame, windows on to the circles.
const LOUD = [["THERE", 272, 280, 1], ["IS", 280, 288, 5], ["NO", 288, 296, 7], ["END", 296, 320, 11]];
// From which frame a new circle is drawn round the last, for how long, and how many.
const ZOOM = { from: 186, to: 320, order: ["dahlia", "dawn", "coil", "sparks", "city", "iris", "lens", "rose", "weave", "wood", "turbine", "dial", "dome", "sunflower"] };
// Frames of white, and what is ringed in red pen.
const HITS = [[32, 1], [64, .3], [132, .35], [272, .2], [344, 1], [376, .3]];
const PEN = [{ from: 78, to: 92, x: 960, y: 540, r: 262 }, { from: 146, to: 160, x: 960, y: 540, r: 330 }, { from: 177, to: 192, x: 960, y: 540, r: 215 }];
const MOSAIC = [344, 366];

const SIDE = 2048, HALF = 2.05;
const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });

// 1. Each round thing drawn once, on to one sheet of sixteen. `u` goes once round, 0 to 1.
const print = canvas(SIDE, SIDE), sheet = canvas(SIDE * 4, SIDE * 4), s = sheet.getContext("2d");
const engraved = canvas(4096, 256), e = engraved.getContext("2d");
Object.assign(e, { fillStyle: "#fff", textBaseline: "middle", textAlign: "center" });
function around(text, y, font, spacing) {
  Object.assign(e, { font, letterSpacing: "0px" });
  const letters = [...text], wide = letters.map((c) => e.measureText(c).width + spacing), all = wide.reduce((a, b) => a + b);
  let x = 0; letters.forEach((c, i) => { e.fillText(c, (x + wide[i] / 2) * 4096 / all, y); x += wide[i]; });
}
around("THE EYE IS THE FIRST CIRCLE · THE HORIZON WHICH IT FORMS IS THE SECOND · ", 64, "76px Hoefler Text", 12);
["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((n, i) => { e.font = "104px Hoefler Text"; e.fillText(n, (i + .5) * 4096 / 12, 194); });

const draw = stage.shader(print, `
    uniform sampler2D engraved; uniform int kind; ${TOOLS}
    float glow, gloss;
    // Noise that meets itself after n steps round.
    float ring(float u, float n, float y) { float x = fract(u) * n, i = floor(x), g = x - i, j = floor(y), h = y - j; g = g * g * (3. - 2. * g); h = h * h * (3. - 2. * h);
      return mix(mix(hash(vec2(i, j)), hash(vec2(mod(i + 1., n), j)), g), mix(hash(vec2(i, j + 1.)), hash(vec2(mod(i + 1., n), j + 1.)), g), h); }
    float rings(float u, float n, float y) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * ring(u, n, y + float(i) * 7.3); n *= 2.; y *= 2.; a *= .5; } return v / .97; }
    float band(float x, float a, float b, float soft) { return smoothstep(a - soft, a + soft, x) * smoothstep(b + soft, b - soft, x); }
    vec3 cells(vec2 p) { vec2 i = floor(p), o = fract(p); float d = 9., e = 9.; float id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); float l = length(g + .15 + .7 * hash2(i + g) - o); if (l < d) { e = d; d = l; id = hash(i + g + 40.); } else e = min(e, l); } return vec3(d, e - d, id); }

    // Colour in light, and height in hundredths.
    vec4 make(vec2 p) {
      float r = length(p), a = atan(p.y, p.x), u = a / TAU + .5, h = 0., across = cos(a + 2.5); vec3 c = vec3(0); glow = 0.; gloss = 0.;
      vec3 blue = vec3(.12, .38, 1.), warm = vec3(1., .42, .1), lamps = mix(warm, blue, smoothstep(-.45, .45, across));
      if (kind == 0) {                                          // iris
        float w = u + .01 * (rings(u, 14., r * 5.) - .5), thick = rings(w, 96., r * 1.6), thin = rings(w + .003 * (thick - .5), 260., r * 2.4), wisp = rings(w + .006 * (thick - .5), 150., r * 6. + 9.), strand = pow(1. - abs(2. * thick - 1.), 5.), deep = smoothstep(.3, .68, thick * .6 + wisp * .4);
        c = mix(vec3(0., .003, .03), vec3(.006, .07, .4), deep) + vec3(.05, .3, .95) * pow(smoothstep(.35, .85, thin), 2.2) * (.25 + .75 * deep) + vec3(.2, .52, 1.) * strand * pow(thin, 2.) * .55; c *= .3 + 1.35 * exp(-pow((r - .66) / .2, 2.));
        float frill = r + .2 * (rings(w, 34., 2.) - .5) + .16 * (rings(w, 130., 5.) - .5), gold = smoothstep(.56, .47, frill); vec3 amber = mix(vec3(.16, .018, 0.), vec3(1.2, .4, .02), smoothstep(.36, .72, thin * .6 + wisp * .4)) * (.4 + .9 * smoothstep(P, .4, r)) + vec3(1., .75, .3) * strand * thin * .8;
        c = c * (1. - gold) + amber * gold; c += vec3(1., .42, .05) * .5 * strand * smoothstep(.78, .5, frill) * (1. - gold);
        vec3 pit = cells(vec2(floor(u * 60.) * 0. + u * 60., r * 9.)); c *= 1. - .6 * smoothstep(.32, .12, pit.x) * step(.86, pit.z) * smoothstep(.4, .5, r);
        c *= smoothstep(P - .004, P + .05, r + .012 * (rings(u, 90., 1.) - .5)); c *= smoothstep(1.02, .84, r + .05 * (rings(u, 60., 3.) - .5));
        vec2 q = spin(.32) * (p - vec2(-.36, -.52)); float pane = band(q.x, -.15, .15, .006) * band(q.y, -.1 - .15 * q.x * q.x * 9. * .3, .1, .006) * (1. - band(q.x, -.008, .008, .003)) ; c = mix(c, vec3(.8, .92, 1.) * (.55 + .35 * noise(q * 9.) + .4 * smoothstep(.1, -.1, q.y)), .85 * pane);
        glow = .82; h = 5. * thick + 3. * thin; gloss = .2;
      } else if (kind == 1) {                                   // turbine
        float n = 26., b = u * n + 1.7 * (r - P) - .5 * r * r, i = floor(b), g = fract(b), wide = mix(.86, .66, smoothstep(.3, .95, r)), on = band(g, .03, wide, .02), x = g / wide, streak = .6 + .7 * rings(u, 300., r * 1.5) ;
        c = lamps * on * (.05 + 1.5 * exp(-pow((x - .22 - .1 * sin(r * 5.)) / .13, 2.)) + .35 * smoothstep(.95, .3, x)) * streak * (.55 + .7 * hash(vec2(mod(i, n), 3.)));
        c += vec3(1., .85, .65) * on * exp(-pow((x - .05) / .035, 2.)) * .55 * smoothstep(.35, .8, r); c *= smoothstep(P + .01, .52, r) * smoothstep(.955, .93, r);
        float lip = (r - .97) / .27, bend = sin(lip * PI); if (lip > 0. && lip < 1.) { float shine = pow(max(0., sin(lip * PI * 2.2 + .6)), 6.) * .9 + .16 * bend; c = lamps * vec3(1.05, 1.1, 1.05) * shine * (.45 + .8 * abs(across)) * (.7 + .5 * rings(u, 9., 2.)) + vec3(.9, .95, 1.) * pow(max(0., sin(lip * PI * 1.3 + .25)), 40.) * (.2 + .8 * smoothstep(.2, 1., abs(across))); c *= .7 + .5 * rings(u, 40., r * 60.); c *= 1. - .85 * step(.968, hash(vec2(u * 700., r * 260.))) * noise(p * 40.); }
        c += warm * .8 * exp(-pow((r - .962) / .006, 2.)) * (.4 + .6 * rings(u, 20., 1.)); c += vec3(.5, .55, .7) * exp(-pow((r - P - .012) / .006, 2.)) * (.15 + .6 * smoothstep(.3, 1., across)); glow = 1.;
      } else if (kind == 2) {                                   // rose window
        float n = 24., g = abs(fract(u * n) - .5), i = floor(u * n), arc = g / n * TAU * r; vec2 id; float glass = 0., lead = 1.; 
        if (r < .72) { float half_ = .5 / n * TAU * r - .009; float tip = smoothstep(0., .012, .705 - r - arc * arc * 16.), y = r * 30. + (step(.028, arc) * 2. - 1.) * 2.2 * g + .4 * hash(vec2(i, 2.)); glass = smoothstep(.0, .006, half_ - arc) * step(.335, r) * tip; id = vec2(i * 3. + step(.028, arc) * (1. + step(.5, fract(u * n))), floor(y)); lead = smoothstep(.0, .1, abs(fract(y) - .5) * -1. + .5) * smoothstep(.0015, .004, abs(arc - .028)); }
        else { float v = u * n + .5, k = floor(v); vec2 o = vec2((fract(v) - .5) / n * TAU * r, r - .795); float d = length(o); id = vec2(k + 200., floor(d * 34.) * 9. + floor((atan(o.y, o.x) / TAU + .5) * 6.)); glass = smoothstep(.078, .072, d); lead = smoothstep(.0, .12, abs(fract(d * 34.) - .5) * -1. + .5) * smoothstep(.0, .09, .5 - abs(fract((atan(o.y, o.x) / TAU + .5) * 6.) - .5));
          vec2 o2 = vec2((fract(u * n) - .5) / n * TAU * r, r - .925); float d2 = length(o2); if (d2 < .075) { id = vec2(i + 500., floor(d2 * 40.)); glass = smoothstep(.068, .063, d2); lead = smoothstep(0., .12, .5 - abs(fract(d2 * 40.) - .5)); } }
        float pick = hash(id + 7.); vec3 tint = pick < .46 ? vec3(.03, .07, .95) : pick < .76 ? vec3(.95, .015, .03) : pick < .87 ? vec3(.4, .03, .75) : pick < .95 ? vec3(1., .42, .04) : vec3(1., .85, .65);
        c = tint * glass * lead * (.1 + 1.5 * pow(hash(id + 31.), 2.)) * (.15 + 1.6 * smoothstep(.25, .75, fbm(p * 7.))) * (.5 + .9 * noise(p * 55.)) * smoothstep(.0, .5, fbm(p * 34. + 9.)); c += tint * glass * .5 * pow(noise(p * 90.), 6.); c += vec3(.5, .3, .15) * .035 * (1. - glass) * smoothstep(1.02, .98, r) * smoothstep(.29, .32, r) * fbm(p * 20.); 
        c += vec3(1., .6, .2) * (band(r, .3, .325, .004) * .5 * (.4 + step(.5, fract(u * 72.)))); glow = 1.;
      } else if (kind == 3) {                                   // eclipse
        float far = max(r - P, 0.) / (1. + .75 * pow(abs(cos(a)), 3.)), ray = smoothstep(.2, .8, rings(u, 16., .4 * r)), fine = rings(u + .01 * noise(p * 3.), 150., .8 * r); 
        float i = exp(-far * 17.) * 4. + exp(-far * 6.4) * .8 * (.35 + 1.3 * ray) * (.6 + .8 * fine) + exp(-far * 2.6) * .16 * pow(fine, 2.) * ray * 4.; c = mix(vec3(1., .72, .42), vec3(1., .95, .86), clamp(i, 0., 1.)) * i * smoothstep(P - .003, P + .006, r);
        c += vec3(3., .25, .3) * exp(-far * 60.) * smoothstep(.66, .8, ring(u, 26., 1.)); c *= smoothstep(1.25, .8, r); glow = 1.;
      } else if (kind == 4) {                                   // dahlia
        
        for (int k = 13; k >= 0; k--) { float q = float(k), n = floor(13. + .55 * q); float v = u * n + .5 * mod(q, 2.) + .13 * q, i = mod(floor(v), n), g = (fract(v) - .5) * 2., m = hash(vec2(i, q + 9.)), tip = P + .05 + q * .068 + .035 * (m - .5), edge = tip - .16 * pow(abs(g), 2.2) - .012 * (rings(u, 80., q) - .5), in_ = edge - r;
          if (in_ > 0.) { float vein = .75 + .5 * ring(u, 420., q), lip = exp(-in_ / .007), depth = smoothstep(.2, 0., in_), cup = .3 + .7 * smoothstep(.0, .8, abs(g + .12)); c = (vec3(.5, .004, .008) * pow(depth, 2.2) * cup * vein + vec3(1.35, .12, .05) * lip * (.1 + .8 * m * m)) * (.55 + .5 * smoothstep(.2, 1., r)); c *= 1. + .75 * across; h = 30. - q + 7. * depth * cup; } }
        c *= smoothstep(P - .04, P + .12, r); glow = .75; gloss = .1;
      } else if (kind == 5) {                                   // a city at night
        float land = smoothstep(1.02, .5, r + .3 * (fbm(p * 2.6) - .5)) * (.12 + 1.7 * pow(smoothstep(.3, .75, fbm(p * 4.5 + 7.)), 1.5)); 
        for (int k = 0; k < 3; k++) { float q = float(k), n = 90. * exp2(q * .7), y = r * (26. + 15. * q); vec2 id = vec2(floor(u * n), floor(y) + q * 100.), o = vec2((fract(u * n) - .5) / n * TAU * r, (fract(y) - .5) / (26. + 15. * q)) + .012 * (hash2(id) - .5); float m = hash(id + 5.); c += mix(vec3(1., .55, .2), vec3(.75, .88, 1.), step(.62, hash(id + 8.))) * exp(-dot(o, o) / mix(.000006, .00003, m * m)) * step(.38, m) * (.3 + 2.6 * pow(m, 5.)) * land; }
        float road = 0.; for (int k = 0; k < 7; k++) { float q = float(k), at_ = P + .03 + .105 * q + .004 * sin(a * 3. + q), big = q == 6. ? 1.5 : q == 0. ? 2. : 1.; road += big * exp(-pow((r - at_) / (.0028 * big), 2.)) * (.1 + 1.3 * pow(ring(u, 520., q), 2.)) * (.4 + 1.1 * ring(u, 17., q)); } 
        float n = 24., g = abs(fract(u * n + .5) - .5) / n * TAU * r, one = mod(floor(u * n + .5), 6.); float spoke = exp(-pow(g / (one == 0. ? .0045 : .002), 2.)) * smoothstep(P, P + .03, r) * smoothstep(one == 0. ? 1.5 : .95, .5, r) * (.3 + ring(.5, 3., r * 160. + one)); 
        c += vec3(1., .3, .03) * road * 1.2 + mix(vec3(1., .33, .05), vec3(1., .9, .8), step(one, .5)) * spoke * 1.3; c += vec3(.6, .15, .02) * .07 * land; c *= smoothstep(P - .002, P + .012, r); glow = 1.;
      } else if (kind == 6) {                                   // a ring of lamps
        float n = 84., g = abs(fract(u * n) - .5) * 2., bar = smoothstep(.75, .2, g), y = (r - .43) / .5; c = vec3(.0, .05, .95) * band(r, P + .008, .41, .004) * (.7 + .5 * smoothstep(P, .4, r)) * (.93 + .1 * noise(p * 60.));
        c += mix(vec3(.05, .75, 1.3), vec3(.01, .06, .9), smoothstep(0., .9, y)) * band(r, .43, .95, .006) * (.22 + 1.2 * bar) * (.25 + 1. * exp(-y * 2.4)) ; c += vec3(.75, 1.1, 1.5) * bar * smoothstep(.35, .0, g) * band(r, .5, .9, .02) * .55 * (.4 + .6 * step(.4, fract(r * 34.)));
        c += vec3(.1, .8, 1.4) * exp(-pow((r - .425) / .012, 2.)) * 1.3; c *= .85 + .3 * hash(vec2(floor(u * n), 1.)); c += vec3(.0, .06, .6) * exp(-abs(r - .93) * 9.) * .35; c *= smoothstep(P - .003, P + .004, r); glow = 1.;
      } else if (kind == 7) {                                   // wood
        float w = r + .045 * (fbm(p * 1.7 + 4.) - .5) + .012 * (fbm(p * 7.) - .5), y = pow(w, .85) * 33. + 1.5 * noise(vec2(w * 9., 2.)), g = fract(y), late = smoothstep(.35, .93, g) * smoothstep(1., .96, g), m = hash(vec2(floor(y), 4.)); 
        c = mix(vec3(.62, .33, .12), vec3(.2, .06, .015), late * (.5 + .5 * m)) * (.75 + .5 * fbm(p * vec2(4., 30.))); c = mix(c * vec3(.75, .55, .45), c, smoothstep(.45, .75, w)); h = -2.4 * late + 1.4 * noise(p * vec2(6., 160.)) + 1.2 * noise(spin(.5) * p * vec2(3., 90.)) + 1.5 * fbm(p * 60.);
        float n = 13., v = u * n + .5 * (fbm(vec2(r * 6., floor(u * n))) - .5), i = floor(v), cut = hash(vec2(mod(i, n), 6.)), open = abs(fract(v) - .5) / n * TAU * r; float crack = smoothstep(.013 * smoothstep(.95, .3, r) * cut + .004 * noise(p * 30.), 0., open) * step(.4, cut) * smoothstep(P + .75 * cut, P + .6 * cut, r); c *= 1. - .93 * crack; h -= 16. * crack;
        float bark = smoothstep(.985, .995, w); vec3 k = cells(vec2(u * 130., r * 14.)); c = mix(c, vec3(.13, .075, .045) * (.4 + .9 * k.x) * (.6 + .8 * fbm(p * 30.)), bark); h = mix(h, 14. * smoothstep(0., .35, k.y) + 6. * fbm(p * 40.), bark);
        float off = smoothstep(1.075, 1.085, w + .03 * (rings(u, 40., 3.) - .5)); c *= 1. - off; h = mix(h, -30., off); c *= smoothstep(P - .01, P + .01, r + .012 * (rings(u, 30., 9.) - .5)); gloss = .06;
      } else if (kind == 8) {                                   // an engraved dial
        c = mix(vec3(.4, .2, .055), vec3(.62, .37, .13), rings(u, 200., r * 90.)) * (.45 + .8 * fbm(p * 4.)); float ink = 0.; float n; 
        for (int k = 0; k < 9; k++) { float at_ = k == 0 ? .305 : k == 1 ? .33 : k == 2 ? .47 : k == 3 ? .5 : k == 4 ? .535 : k == 5 ? .72 : k == 6 ? .745 : k == 7 ? .93 : 1.045; ink = max(ink, smoothstep(.005, .0015, abs(r - at_))); }
        #define TICKS(N, A, B, W) ink = max(ink, smoothstep(W, W * .4, abs(fract(u * N) - .5) / N * TAU * r) * step(A, r) * step(r, B));
        TICKS(60., .5, .535, .0035) TICKS(12., .33, .47, .003) TICKS(360., .93, .962, .002) TICKS(72., .93, .985, .003) TICKS(36., .93, 1.045, .0035) TICKS(180., .72, .745, .0022)
        ink = max(ink, texture(engraved, vec2(fract(u * 1.), .5 - (r - .625) / .155 * .5 * .98 - .25)).a * band(r, .55, .71, .003)); 
        ink = max(ink, textureLod(engraved, vec2(fract(u), .76 - (r - .84) / .17 * .5), 0.).a * band(r, .755, .92, .003));
        float star = r - .4 - .05 * cos(a * 12. * 1.) ; ink = max(ink, .8 * smoothstep(.004, .001, abs(star)) * band(r, .33, .47, .002)); 
        float worn = smoothstep(.45, .75, fbm(p * 6. + 9.)); c = mix(c, vec3(.05, .022, .008), ink * (1. - .35 * worn)); c = mix(c, c * vec3(.45, .5, .42), .6 * smoothstep(.55, .72, fbm(p * 3.3 + 20.))); h = -5. * ink + 1.2 * rings(u, 500., r * 60.); 
        float step_ = band(r, .5, .745, .003); h += 9. * step_; float off = smoothstep(1.075, 1.08, r); h += 8. * smoothstep(.03, 0., abs(r - 1.06)); c *= 1. - off; h -= 40. * off; c *= smoothstep(P - .002, P + .002, r); gloss = .9;
      } else if (kind == 9) {                                   // basket
        float n = 34., y = 13. * log(r / P), v = u * n + y, w = u * n - y, fv = fract(v), fw = fract(w), over = step(.5, fract((floor(v) + floor(w)) * .5)); vec2 o = vec2(fv, fw) - .5; float dome_ = (1. - 3. * o.x * o.x) * (1. - 3. * o.y * o.y), stripe = over > .5 ? fv : fw; 
        vec3 straw = mix(vec3(.85, .62, .4), vec3(.95, .84, .7), hash(vec2(mod(floor(v), n), floor(w)))), dark = vec3(.075, .02, .01); c = mix(dark, straw, step(fv, 1. - fw) * .98 + .02) * (.7 + .45 * noise(vec2(stripe * 14., over > .5 ? w * 3. : v * 3.))); 
        h = 12. * dome_ + 2.5 * sin(stripe * 6. * TAU) ; float seam = min(min(fv, 1. - fv), min(fw, 1. - fw)); c *= .25 + .75 * smoothstep(0., .1, seam);
        float edge = smoothstep(1.0, 1.005, r), coil_ = fract(u * 150. + r * 8.); c = mix(c, vec3(.03, .2, .42) * (.5 + .8 * smoothstep(0., .4, coil_) * smoothstep(1., .6, coil_)), edge); h = mix(h, 16. * sqrt(max(0., 1. - pow((r - 1.035) / .036, 2.))) + 5. * sin(coil_ * PI), edge); float off = smoothstep(1.068, 1.072, r); c *= 1. - off; h -= 40. * off; c *= smoothstep(P, P + .02, r);
      } else if (kind == 10) {                                  // sunflower
        for (int k = 3; k >= 0; k--) { float q = float(k), n = 19. + mod(q, 2.) * 2., v = u * n + .27 * q, i = mod(floor(v), n), m = hash(vec2(i, q + 3.)), g = (fract(v) - .5) * 2. + .25 * (m - .5) + .22 * sin(r * 7. + m * 9.) * .6, tall = 1.06 + .16 * m - .05 * (3. - q) * .4, y = (r - .55) / (tall - .55), wide = .92 * pow(max(0., 1. - pow(clamp(y, 0., 1.), 2.6)), .7);
          if (y < 1. && abs(g) < wide) { float line = ring(u, 380., q * 3. + r * 1.2), s_ = abs(g) / max(wide, .01); c = mix(vec3(1., .5, .015), vec3(.8, .2, .003), smoothstep(.55, 0., y) * .8) * (.5 + .6 * line) * (1. - .45 * s_ * s_) * (.55 + .5 * m) * (.55 + .45 * (3. - q) / 3.); h = 10. * (3. - q) + 9. * (1. - s_ * s_) + 2. * line; } else if (abs(g) < wide + .16 && y < 1.) c *= .55; }
        if (r < .64) { float y = 21. * log(r / .1), v = u * 34. + y * .8, w = -u * 55. + y, d; vec2 o = fract(vec2(v, w)) - .5; d = length(o * vec2(1., 1.15)); float m = hash(vec2(mod(floor(v), 34.), mod(floor(w), 55.))), ripe = smoothstep(.36, .56, r); vec3 seed = mix(vec3(.12, .045, .012), vec3(.75, .33, .03), ripe * (.4 + .6 * m)); float on = smoothstep(.645, .6, r + .05 * (rings(u, 55., 1.) - .5)); c = mix(c, seed * (.25 + 1.1 * smoothstep(.55, .1, d)) + vec3(.8, .5, .1) * smoothstep(.14, .02, d) * ripe, on); h = mix(h, 44. + 12. * smoothstep(.55, .0, d) - 25. * r, on); }
        c *= smoothstep(P - .01, P + .05, r); gloss = .08; glow = .12;
      } else if (kind == 11) {                                  // sparks off a wheel
        for (int k = 0; k < 5; k++) { float q = float(k), n = 70. + 55. * q, tw = (.05 + .035 * q) * (r - P) * 6., v = u * n + tw * n / 6., i = mod(floor(v), n), m = hash(vec2(i, q + 60.)), g = fract(v) - .5 + .3 * (hash(vec2(i, q + 80.)) - .5), tall = P + .12 + (1.1) * pow(m, 2.2), start = P + .2 * hash(vec2(i, q + 90.)) * m, x = g / n * TAU * r; float on = exp(-pow(x / .0024, 2.)) * smoothstep(tall, start, r) * step(start, r); c += mix(vec3(1., .2, .015), vec3(1., .8, .45), smoothstep(tall, start, r)) * on * (.4 + 2.2 * m) * (.6 + .6 * ring(u, 90., r * 14.)); vec2 o = vec2(x, r - tall + .01); c += vec3(1., .6, .25) * exp(-dot(o, o) / .00001) * 1.6 * step(.4, m); }
        c += vec3(1., .33, .05) * (exp(-abs(r - P - .015) * 26.) * 1.9 + exp(-(r - P) * 6.) * .28) * (.6 + .7 * rings(u, 40., 2.)); c += vec3(1., .85, .6) * exp(-pow((r - P - .012) / .007, 2.)) * 2.; c *= smoothstep(P - .004, P + .004, r); glow = 1.;
      } else if (kind == 12) {                                  // dawn all round
        float y = (r - P) / .75, low = .55 + .45 * sin(a), cloud = rings(u, 10., r * 9.), thin = rings(u, 5., r * 46.), v = y + .07 * (cloud - .5); 
        vec3 sky = mix(vec3(1.7, .95, .35), vec3(1.25, .22, .03), smoothstep(0., .16, v)); sky = mix(sky, vec3(.75, .1, .12), smoothstep(.12, .3, v)); sky = mix(sky, vec3(.2, .16, .42), smoothstep(.26, .46, v)); sky = mix(sky, vec3(.01, .07, .3), smoothstep(.42, .62, v)); sky *= smoothstep(.95, .3, v) * (.8 + .4 * fbm(p * 6.)); 
        c = sky * (.45 + .75 * low) * (1. - .8 * smoothstep(.45, .62, thin * .6 + .4 * rings(u, 26., r * 60.)) * smoothstep(.6, .1, v) * smoothstep(.0, .05, v)); c += vec3(2., 1.5, .9) * exp(-(r - P) * 60.) * (.3 + low); vec2 id = floor(p * 60.); float m = hash(id); c += vec3(.8, .9, 1.) * step(.955, m) * exp(-dot(fract(p * 60.) - .5, fract(p * 60.) - .5) * 60.) * smoothstep(.55, 1., v) * (.3 + hash(id + 9.)) * smoothstep(1.7, 1.2, r); c *= smoothstep(P - .003, P + .003, r); glow = 1.;
      } else if (kind == 13) {                                  // a coffered dome
        float n = 28., y = 4.4 * log(r / .34), row = floor(y), d = 1e9; vec2 o = abs(vec2(fract(u * n), fract(y)) - .5) * 2.; float m = max(o.x, o.y); vec3 stone = mix(vec3(.62, .47, .33), vec3(.4, .3, .22), fbm(p * 5.)) * (.75 + .4 * fbm(p * 40.)); float in_ = step(.34, r) * step(r, 1.66); 
        h = -(8. * smoothstep(.76, .72, m) + 8. * smoothstep(.6, .56, m) + 8. * smoothstep(.44, .4, m)) * in_ * (1.1 + .5 * r) + 2.2 * fbm(p * 30.); c = stone * (1. - in_ * (.22 * smoothstep(.76, .7, m) + .25 * smoothstep(.6, .54, m) + .3 * smoothstep(.44, .36, m))); 
        float lip = band(r, P, .325, .003); h += 6. * lip; c = mix(c, vec3(.75, .6, .44), .5 * lip); c *= 1. - .6 * smoothstep(.62, .78, fbm(p * vec2(3.) + 40.)); c *= .25 + 1.5 * exp(-pow(length(p - vec2(.62, .42)) / .5, 2.)) + .55 * exp(-(r - P) * 1.6); c *= smoothstep(1.95, 1.2, r) * smoothstep(P - .002, P + .002, r); 
      } else if (kind == 14) {                                  // a lens
        float y = r; c = vec3(.008, .009, .012); float coat = 0.; for (int k = 0; k < 6; k++) { float q = float(k), at_ = .33 + .075 * q; vec3 tint = k % 3 == 0 ? vec3(.5, .1, .9) : k % 3 == 1 ? vec3(.05, .55, .5) : vec3(.9, .35, .08); float side = pow(max(0., cos(a - 2.3 - q * .35)), 5.) + .6 * pow(max(0., cos(a + .8 - q * .3)), 9.); c += tint * exp(-pow((r - at_) / (.006 + .012 * side), 2.)) * (.06 + 1.1 * side); c += tint * .07 * smoothstep(at_ + .07, at_, r) * smoothstep(at_ - .02, at_, r); }
        vec2 q = p - vec2(-.3, -.36); c += vec3(.7, .8, 1.) * .9 * band(length(p - vec2(.05, .06)), .545, .6, .012) * smoothstep(.55, .95, cos(a - atan(-.36, -.3))) * (.6 + .4 * noise(p * 7.)); 
        float in_ = smoothstep(.77, .78, r); float rib = abs(fract((r - .78) * 60.) - .5); c = mix(c, vec3(.022) * (.4 + 1.6 * rib) * (1. + 1.6 * pow(max(0., across), 3.)), in_); 
        float text_ = textureLod(engraved, vec2(fract(u), .25 - (r - .89) / .1 * .5 * .8), 1.).a * band(r, .83, .95, .003); c += in_ * band(r, .82, .96, .002) * (vec3(.012) - vec3(.022) * rib) ; c += vec3(.85, .82, .75) * text_ * (.35 + .5 * max(0., across)); float lip = (r - .97) / .13; if (lip > 0. && lip < 1.) c = vec3(.75, .82, 1.) * (.02 + .5 * pow(sin(lip * PI), 10.) * pow(max(0., across), 2.) + .1 * step(.5, fract(u * 180.)) * step(.5, lip)); c *= smoothstep(1.105, 1.095, r); c *= smoothstep(P - .02, P + .05, r); glow = 1.;
      } else {                                                  // black hole
        float bend = r - P; vec2 q = spin(-.12) * p; float left = .55 + .55 * smoothstep(.6, -.6, q.x), gas = rings(u, 9., r * 34.); c = vec3(1., .75, .5) * exp(-pow((bend - .018) / .009, 2.)) * 2.4 * left; c += mix(vec3(1., .75, .45), vec3(1., .32, .06), smoothstep(.02, .2, bend)) * exp(-max(bend - .05, 0.) * 15.) * step(.03, bend) * (.25 + 1.3 * gas) * left * 1.1;
        float y = q.y / (.018 + .05 * smoothstep(.95, .2, abs(q.x))), disk = exp(-y * y) * smoothstep(.98, .3, abs(q.x)) * smoothstep(.0, .06, r - .0); float turn_ = fbm(vec2(length(q * vec2(1., 6.)) * 26., 1.)); c = max(c, mix(vec3(1., .35, .08), vec3(1.6, 1.25, .85), exp(-abs(q.x) * 1.6)) * disk * (.45 + 1.3 * turn_) * left * 1.7 * step(P * .0, r)); c += vec3(.35, .5, 1.) * .25 * exp(-pow(q.y * 26., 2.)) * smoothstep(1.4, .5, abs(q.x)); glow = 1.;
      }
      return vec4(c, h);
    }
    void main() {
      vec2 p = (at * 2. - 1.) * ${HALF}; float d = ${(2 * HALF / SIDE).toFixed(6)}; vec4 here = vec4(0); float hs[13]; vec3 l = normalize(vec3(-.68, -.55, .48)); vec2 way = normalize(l.xy); vec4 one; float g = 0., s = 0.; vec3 c = vec3(0);
      // One place in the code asks for the thing: here, its slopes, and what stands in the lamp's way.
      for (int i = 0; i < 13; i++) { vec2 o = i == 1 ? vec2(d, 0) : i == 2 ? vec2(-d, 0) : i == 3 ? vec2(0, d) : i == 4 ? vec2(0, -d) : i > 4 ? way * d * float((i - 4) * (i - 3)) : vec2(0); one = make(p + o); hs[i] = one.a; if (i == 0) { c = one.rgb; g = glow; s = gloss; } }
      vec3 n = normalize(vec3(-vec2(hs[1] - hs[2], hs[3] - hs[4]) * .5, 1.6)); float open = 1., rise = l.z / length(l.xy); for (int i = 5; i < 13; i++) { float t = float((i - 4) * (i - 3)); open = min(open, 1. - clamp((hs[i] - hs[0] - t * rise * .6) / (3. + t * .25), 0., 1.)); }
      vec3 lit = c * (vec3(1.5, 1.32, 1.1) * max(dot(n, l), 0.) / l.z * mix(.12, 1., open) + vec3(.06, .08, .13)) + c * s * 3. * pow(max(dot(n, normalize(l + vec3(0, 0, 1))), 0.), 24.) * open;
      colour = vec4(pow(clamp(mix(lit, c, g), 0., 1.), vec3(1. / 2.2)), 1);
    }`);
WORLDS.forEach(({ n }) => { draw({ engraved, kind: n }); s.drawImage(print, (n % 4) * SIDE, Math.floor(n / 4) * SIDE); });

// 2. The camera: which circles, how they meet, and the film it is shot on.
const film = stage.shader(document.getElementById("film"), `
    uniform sampler2D sheet, ink, loud; uniform int mode, kind, kindBefore, ways, kinds[6]; uniform float wipe, turn, turnBefore, push, frame, flash, expose, rims[16], sizes[6], cell, tint, far, eye, red; ${TOOLS}
    vec3 lamp(vec3 c) { return c * c * (.8 * c + .2) ; }
    vec3 tex(int k, vec2 p, float lod) { lod = max(lod, 0.); float m = exp2(lod) * .6 / ${SIDE}.; vec2 q = clamp(p / ${HALF} * .5 + .5, m, 1. - m); return lamp(textureLod(sheet, (vec2(k % 4, k / 4) + q) / 4., lod).rgb); }
    float edge(float r, float at_, float px) { return smoothstep(at_ - px, at_ + px, r); }
    // The pupil holds still: only what lies outside it swells or turns.
    vec3 one(int k, vec2 p, float turn, float push, float lod) { float r = max(length(p), .0001), out_ = P + max(0., r - P) / push + min(0., r - P); return tex(k, spin(turn) * p * out_ / r, lod); }
    vec3 pair(vec2 p, float lod) {
      vec3 c = one(kind, p, turn, push, lod); if (ways == 0) return c;
      float r = length(p), soft = .004 + .01 * lod, at_ = ways == 1 ? mix(1.45, P * .98, wipe) : mix(P * .98, 1.6, wipe), m = edge(r, at_, soft); if (ways == 2) m = 1. - m;
      return mix(one(kindBefore, p, turnBefore, 1., lod), c, m);
    }
    // Every circle stands in the pupil of the next.
    vec3 nest(vec2 p, float lod) { vec3 c = vec3(0); for (int i = 0; i < 6; i++) { float z = sizes[i], r = length(p) / z; if (r > rims[kinds[i]] * 1.0) break; float k = max(0., -log2(z * 1.08)) + lod; vec3 now = tex(kinds[i], spin(frame * .01 * (kinds[i] % 2 == 0 ? 1. : -1.) + float(kinds[i])) * p / z, k); c = i == 0 ? now : mix(now, c, smoothstep(rims[kinds[i]] - .012, rims[kinds[i]], r)); } return c; }
    vec3 tiles(vec2 p, float lod) {
      vec2 id = floor(p / cell + .5), mid = id * cell, o = p / cell - id; vec3 want = lamp(textureLod(sheet, (clamp(mid / eye / ${HALF} * .5 + .5, .01, .99)) / 4., 4.).rgb); int best = 0; float near = 1e9; vec3 mean = vec3(0);
      for (int i = 0; i < 5; i++) { int k = int(hash(id + float(i) * 37.) * 15.99); vec3 m = lamp(texelFetch(sheet, ivec2(k % 4, k / 4), 11).rgb); float d = length(normalize(m + .001) - normalize(want + .001)) * tint + hash(id + float(i)) * .3; if (d < near) { near = d; best = k; mean = m; } }
      vec3 c = tex(best, o * 2.06 * vec2(1), log2(1050. / (cell * 540.)) + lod); vec3 painted = c * .25 * want / max(mean, vec3(.02)) + want * .75; c = mix(c, painted, tint); return c * (1. - .6 * smoothstep(.46, .5, max(abs(o.x), abs(o.y))) * smoothstep(.02, .08, cell));
    }
    vec3 seen(vec2 p, float lod) {
      if (mode == 0) return pair(p, lod); if (mode == 1 || mode == 2) return nest(p, lod);
      return mix(tiles(p, lod), tex(0, p / eye, lod), far);
    }
    vec3 soft(vec3 c) { return 1. - exp(-c * 1.35); }
    void main() {
      vec2 px = at * vec2(1920, 1080), p = (px - vec2(960, 540) + .7 * vec2(noise(vec2(frame * .37, 1.)) - .5, noise(vec2(frame * .31, 9.)) - .5)) / 540.; float r = length(p / vec2(1.35, 1.)); 
      float split = .0009 + .006 * smoothstep(.5, 1.3, r) + .02 * flash; vec3 c = vec3(seen(p * (1. + split), .0).r, seen(p, 0.).g, seen(p * (1. - split), 0.).b); 
      vec3 bloom = seen(p, 4.5) * .5 + seen(p, 6.) * .5; c = c * 1.25 + bloom * vec3(.34, .24, .25); 
      if (mode == 2) { float m = textureLod(loud, at, 0.).a; vec3 spill = bloom * textureLod(loud, at, 6.).a * .28; c = c * 1.15 * m + spill * (1. - m); } else c *= mix(1., smoothstep(P - .004, P + .02, length(p)), mode == 0 ? 1. : 0.);
      c += vec3(1., .02, .01) * red * (exp(-dot(p, p) / .0011) * 1.4 + exp(-length(p) * 16.) * .1);
      c *= expose * (1. - .45 * smoothstep(.75, 1.45, r)); c = c * (1. + 3. * flash) + flash * flash * 2.6; c = pow(soft(c), vec3(1. / 2.2)); 
      float g = dot(c, vec3(.3, .55, .15)); c = mix(vec3(g), c, 1.08); c = mix(c, c * c * (3. - 2. * c), .85);
      vec4 w = textureLod(ink, at, 0.) * .7 + textureLod(ink, at, 1.) * .3; float shade = textureLod(ink, at + vec2(0, .0015), 2.).b * .9 + textureLod(ink, at, 4.).b * 1.5 + textureLod(ink, at, 5.5).b * 1.1; shade *= 1. - flash; w *= 1. - flash; c *= 1. - min(.88, shade); c = c * (1. - w.a) + w.rgb * vec3(.975, .96, .925); 
      float grain = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) grain += (hash(px + vec2(x, y) + frame * 131.) - .5) * (x == 0 && y == 0 ? 1. : x == 0 || y == 0 ? .5 : .22); g = clamp(dot(c, vec3(.3, .55, .15)), 0., 1.);
      c += (.016 + .1 * sqrt(g) * (1.1 - g)) * (grain + .35 * (vec3(hash(px + frame * 17.), hash(px + frame * 19. + 300.), hash(px + frame * 23. + 600.)) - .5));
      colour = vec4(clamp(c, 0., 1.), 1);
    }`);

const clamp = (x) => Math.min(1, Math.max(0, x)), out = (x) => 1 - (1 - clamp(x)) ** 3, both = (x) => (x = clamp(x), x * x * (3 - 2 * x));
const ink = canvas(1920, 1080), g = ink.getContext("2d"), loud = canvas(1920, 1080), l = loud.getContext("2d");

// Fills the frame with one word, whatever its length, measured from its ink.
function fill(word, grow) {
  l.save(); l.font = "600px Impact"; l.fillStyle = "#fff";
  const m = l.measureText(word), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  l.translate(960, 540); l.scale(1740 / wide * grow, 880 / high * grow); l.fillText(word, m.actualBoundingBoxLeft - wide / 2, m.actualBoundingBoxAscent - high / 2); l.restore();
}
// A ring in red pen: not quite round, and it overshoots where it began.
function pen({ from, to, x, y, r }, now) {
  if (now < from || now >= to) return;
  const done = out((now - from + 1) / 7) * 1.06;
  g.strokeStyle = "#e8201c"; g.lineCap = "round";
  for (let i = 0; i < 90 * done; i++) { const at = (k) => { const a = 2.3 + k / 90 * 6.283, q = r * (1 + .025 * Math.sin(a * 2 + r) + .02 * (k / 90)); return [x + q * 1.04 * Math.cos(a), y + q * Math.sin(a)]; }; g.lineWidth = 9 + 2 * Math.sin(i * .11 + r); g.beginPath(); g.moveTo(...at(i)); g.lineTo(...at(Math.min(i + 1, 90 * done))); g.stroke(); }
}
// How big each circle is once `z` circles have been drawn round the first.
const ORDER = ZOOM.order.map(world), LN = [0]; ORDER.forEach((one, i) => LN.push(LN[i] + Math.log(one.rim / .27)));
function nested(z, from = 0) {
  const n = Math.floor(z), eye = LN[n] + (z - n) * (LN[n + 1] - LN[n]), kinds = [], sizes = [];
  for (let i = n + 2; i >= n - 3; i--) { const size = Math.exp((LN[i] ?? (i < 0 ? i * 1.4 : LN.at(-1) + 9)) - eye); kinds.push(ORDER[(i + ORDER.length * 9 + from) % ORDER.length].n); sizes.push(size); }
  return { kinds, sizes };
}

const sent = {};
stage.draw((t) => {
  const now = t * FPS + 1e-4, whole = Math.floor(now);
  g.clearRect(0, 0, 1920, 1080);
  PEN.forEach((one) => pen(one, now));
  const line = LINES.find(([, from, to]) => now >= from && now < to);
  if (line) {
    const [text, from, to] = line;
    Object.assign(g, { fillStyle: "#fff", textAlign: "center", font: "52px Hoefler Text", letterSpacing: "0.4px", globalAlpha: Math.min(1, (now - from + 1) / 2, (to - now) / 3) });
    stage.says(text, () => g.fillText(text, 960, 968)); g.globalAlpha = 1;
  }
  const n = CUTS.findLastIndex(({ at }) => at <= now), cut = CUTS[n], before = CUTS[n - 1] ?? cut, since = now - cut.at, word = LOUD.find(([, from, to]) => now >= from && now < to);
  const turn = (c, k) => (k % 2 ? 1 : -1) * (now - c.at) * .006 * (c.name === "turbine" ? 4 : c.name === "iris" || c.name === "hole" ? 0 : 1);
  let mode = 0;
  if (word) mode = 2; else if (now >= ZOOM.from && now < ZOOM.to) mode = 1; else if (now >= MOSAIC[0] && now < MOSAIC[1] + 4) mode = 3;
  const flash = Math.max(0, ...HITS.map(([at, much]) => now < at ? 0 : much * [1, .42, .16, .05, 0][Math.min(4, Math.floor(now - at))]));
  const q = clamp((now - ZOOM.from) / (272 - ZOOM.from)), stack = mode === 2 ? nested(1.2 + (now - word[1]) * .07 + (word[0] === "END" ? .5 : 0), word[3]) : nested(9.6 * (.35 * q + .65 * q ** 2.2));
  const m = clamp((now - MOSAIC[0]) / (MOSAIC[1] - MOSAIC[0]));
  if (word) { l.clearRect(0, 0, 1920, 1080); stage.says(word[0], () => fill(word[0], 1 + .022 * out((now - word[1]) / 24))); }
  film({
    ...(sent.sheet ? {} : { sheet }), ink, ...(word || !sent.sheet ? { loud } : {}), rims: WORLDS.map(({ rim }) => rim),
    mode, kind: cut.n, kindBefore: before.n, ways: since < 7 ? { cut: 0, in: 1, out: 2 }[cut.how] : 0, wipe: both((since + .5) / 6.5),
    turn: turn(cut, n), turnBefore: turn(before, n - 1), push: 1 + .16 * Math.exp(-since / 2.2) + since * .0022, frame: whole, flash,
    expose: now < 32 ? .03 + .3 * (now / 32) ** 2 : now >= 320 && now < 344 ? .75 * both((now - 322) / 6) * (1 - .8 * both((now - 334) / 9)) : now > 392 ? .03 + .97 * (1 - both((now - 392) / 30)) : 1,
    red: now < 32 ? .25 + .75 * now / 32 : now > 392 ? .25 * both((now - 396) / 20) : 0,
    ...stack, cell: .52 * 24 ** -(both(m) ** 1.15), tint: both((m - .15) / .5), far: both((now - MOSAIC[1] + 3) / 6), eye: 1 + .9 * (1 - out(m)),
  });
  sent.sheet = true;
});
