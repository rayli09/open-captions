// ---------------------------------------------------------------- outside

const NOISE = `
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p) { return noise(p) * .5 + noise(p * 2.1 + 7.) * .25 + noise(p * 4.3 + 3.) * .15 + noise(p * 8.7) * .1; }`;
const LAND = `
    uniform float way, blur, time, mouth, end, lamps; uniform vec3 eye, right, up, ahead; uniform float tan2, wide;
    ${NOISE}
    const float RAIL = 2.7;                       // the table is this high above the ground
    const vec2 SUN = vec2(.235, .083);            // the evening sun: how far right, how high
    float inside(float x, float half_, float s) { return smoothstep(half_ + s, half_ - s, abs(x)); }
    vec3 sky(vec3 d, bool sea) {
      vec3 n = normalize(d); float e = max(n.y, 0.), a = atan(n.x, -n.z);
      vec3 low = sea ? vec3(1.12, .355, .085) : vec3(1.02, .40, .15), mid = sea ? vec3(.50, .215, .175) : vec3(.40, .215, .225), top = sea ? vec3(.085, .125, .22) : vec3(.075, .115, .20);
      float glow_ = exp(-pow((a - SUN.x) / (sea ? .55 : .8), 2.)); float far = sea ? .34 + .74 * glow_ : .62 + .42 * glow_; low *= far; mid *= mix(1., far, .85); top *= mix(1., far, .6);      // darker, the further from the sun
      vec3 c = mix(low, mid, smoothstep(.0, .11, e)); c = mix(c, top, smoothstep(.05, sea ? .27 : .42, e));
      float drift = time * .002, f = fbm(vec2(a * 2.6 + drift + 4., e * 30. + a * 2.)), g = fbm(vec2(a * 2.6 + drift + 4., (e - .010) * 30. + a * 2.)), m = smoothstep(.47, .70, f) * smoothstep(.015, .06, e) * smoothstep(.42, .2, e);
      vec3 under = (sea ? vec3(1.35, .46, .15) : vec3(1.0, .36, .17)) * (sea ? .10 + 1.0 * glow_ : .20 + .85 * glow_), body = c * .55 + vec3(.03, .02, .04);
      c = mix(c, mix(body, under, smoothstep(-.01, .075, f - g) * smoothstep(.30, .05, e)), m * mix(sea ? .15 : .5, .9, glow_));
      if (sea) { float r = length(vec2(a - SUN.x, asin(n.y) - SUN.y)); c += vec3(3.4, 1.55, .50) * smoothstep(.0215, .0185, r) + vec3(1.2, .42, .10) * exp(-r * 16.) + vec3(.32, .11, .03) * exp(-r * 4.); }
      return c;
    }
    // One layer at a depth: where the ray meets it, along the track and above the ground.
    vec3 o, d; vec2 at_(float deep, out float px) { float k = (deep + o.z) / -d.z; px = k * wide; return vec2(o.x + d.x * k + way, o.y + d.y * k + RAIL); }
    float ridge(float x, float s) { return noise(vec2(x, s)) * .6 + noise(vec2(x * 2.3, s + 3.)) * .27 + noise(vec2(x * 5.1, s + 8.)) * .13; }
    void tree(inout vec3 c, vec2 p, float cell, float s, float px, vec3 dark, float want) {
      float b = max(px, blur * .5);
      for (int j = -1; j <= 1; j++) {
        float i = floor(p.x / cell) + float(j), h = hash(vec2(i, s)); if (h > want) continue; float tall = 5. + 8. * hash(vec2(i, s + 1.)), x = p.x - (i + .5 + (hash(vec2(i, s + 2.)) - .5) * .6) * cell;
        float lx = x + (noise(vec2(p.y * .5, i * 3.)) - .5) * 2.6 + (noise(vec2(p.y * 1.4, i)) - .5) * 1.1; vec2 q = vec2(lx / (tall * (.30 + .14 * hash(vec2(i, s + 4.)))), (p.y - tall * .62) / (tall * .42)); if (dot(q, q) > 2.4) { if (p.y > tall) continue; }
        float fine = fbm(vec2(x, p.y) * 1.1 + i * 9.) - .5, twig = noise(vec2(x, p.y) * 5. + i) - .5;
        float m = -1.; for (int k = 0; k < 7; k++) { vec2 z = vec2(hash(vec2(i, s + 11. + float(k))), hash(vec2(i, s + 21. + float(k)))) - .5; m = max(m, 1. - length(q - z * vec2(1.35, 1.25)) / (.34 + .26 * hash(vec2(i, s + 31. + float(k))))); }
        float a = smoothstep(-.05 - b * .3, .40 + b * .3, m + fine * 1.7 + twig * .6) * .96;
        a = max(a, inside(x + p.y * .03 * (h - .4), .16 + .10 * smoothstep(1.5, 0., p.y), b) * step(p.y, tall * .55) * min(1., .3 / b)); c = mix(c, dark, a * step(0., p.y));
      }
    }
    void houses(inout vec3 c, vec2 p, float px, vec3 air) {
      float cell = 21., i = floor(p.x / cell), h = hash(vec2(i, 61.)), town = noise(vec2(i * .22, 4.)); if (h > .30 + .70 * smoothstep(.30, .5, town)) return;
      float x = p.x - (i + .5) * cell - (hash(vec2(i, 5.)) - .5) * 9., w = 4. + 3. * hash(vec2(i, 6.)), wall = 2.7 + 2.6 * step(.5, hash(vec2(i, 7.))), roof = 2.2 + 1.5 * hash(vec2(i, 8.)), b = max(px, blur * .5), y = p.y; bool gable = hash(vec2(i, 9.)) > .55;
      vec3 skin = mix(vec3(.060, .042, .042), vec3(.115, .082, .076), hash(vec2(i, 10.))), tile = vec3(.040, .030, .038);
      float slope = gable ? w / roof : w * .12, a = inside(x, w + .35 - max(0., y - wall) * slope, b) * step(wall, y) * smoothstep(wall + roof + px, wall + roof - px, y);
      float pot = inside(x - w * .55, .38, b) * step(wall, y) * smoothstep(wall + roof + .9 + px, wall + roof + .9 - px, y); c = mix(c, tile * 1.1, pot * .95);
      float f = inside(x, w, b) * smoothstep(wall + px, wall - px, y) * step(0., y); c = mix(c, skin, f); c = mix(c, tile, a);
      // Somebody is at home, here and there, and not in every room.
      float n = floor((x + w) / 2.3), wx = mod(x + w, 2.3) - 1.15 + .25 * (h - .5), fl = floor(y / 2.7), wy = mod(y, 2.7) - 1.55, lit = step(hash(vec2(n + i * 7., fl)), .34), kind = hash(vec2(n + i * 3., fl + 9.));
      float pane = inside(wx, .42, b) * smoothstep(.55 + px, .55 - px, abs(wy)) * step(abs(x), w - .4) * step(y, wall) * step(0., y), bar = 1. - .6 * inside(wx, .05, px + .03) * min(1., .1 / b);
      c = mix(c, lit > .5 ? mix(vec3(3.2, 1.15, .24), vec3(2.6, 1.40, .50), kind) * (.55 + .6 * kind) * bar : air * .35, pane);
    }
    void hedge(inout vec3 c, vec2 p, float px, float tall, float s, vec3 dark) {
      float b = max(px, blur * .5), gap = smoothstep(.40, .50, noise(vec2(p.x / 38., s))), h = tall * gap * (.55 + .6 * noise(vec2(p.x / 3.1, s + 1.)) + .35 * noise(vec2(p.x / (.8 + b * 2.), s + 2.)) / (1. + b)) + tall * .8 * pow(noise(vec2(p.x / 5.6, s + 4.)), 3.) * gap;
      h += (fbm(vec2(p.x * 1.1, p.y * 1.5) + s) - .45) * (1.5 + h * .7) + (noise(vec2(p.x * 3.7, p.y * 4.)) - .5) * .5; c = mix(c, dark, smoothstep(px + .16, -px - .16, p.y - max(h, .25)) * step(0., p.y) * gap);
    }
    vec3 country() {
      vec3 c = sky(d, false), air = vec3(.52, .27, .22); float px; vec2 p;
      p = at_(9000., px); c = mix(c, mix(vec3(.10, .10, .17), air, .62), smoothstep(px, -px, p.y - 190. - 560. * ridge(p.x / 5200., 1.)));
      p = at_(3600., px); c = mix(c, mix(vec3(.05, .055, .09), air, .38), smoothstep(px, -px, p.y - 30. - 270. * ridge(p.x / 1500., 7.)));
      p = at_(1500., px); { float h = 8. + 86. * ridge(p.x / 620., 15.) + 5. * noise(vec2(p.x / 14., 2.)) * smoothstep(.4, .6, noise(vec2(p.x / 170., 5.))); c = mix(c, mix(vec3(.032, .038, .047), air, .20), smoothstep(px, -px, p.y - h)); }
      if (d.y < 0.) {                              // fields
        float k = -(o.y + RAIL) / d.y, deep = -(o.z + d.z * k), x = o.x + d.x * k + way; px = k * wide;
        if (deep < 1500. && deep > 0.) {
          vec2 f = vec2(x / 130. + .2 * noise(vec2(deep / 40., 3.)), log(deep) * 2.1 + .5 * noise(vec2(x / 70., 5.))), id = floor(f); float kind = hash(id);
          vec3 g = kind < .4 ? vec3(.060, .040, .030) : kind < .75 ? vec3(.034, .043, .024) : vec3(.090, .062, .036);
          g *= .75 + .5 * noise(vec2(x / 9., deep / 5.)); if (deep < 34.) g *= mix(.55 + .9 * noise(vec2(x / 6., deep * 1.7)) * (.6 + .7 * noise(vec2(x / 2.5, deep * 5.))), 1., smoothstep(14., 34., deep)); float row = 3.2, fade = exp(-pow(max(blur, px * 2.) / row * 2.2, 2.)); g *= 1. + .45 * fade * sin(x / row * 6.283 + kind * 9.) * step(kind, .8);
          g += vec3(.10, .045, .025) * smoothstep(20., 400., deep);
          // Water standing in the low places has the sky in it.
          float wet = noise(vec2(x / 55. + 3., deep / 13. + 1.)) + .22 * (noise(vec2(x / 7., deep / 1.7)) - .5), pool = smoothstep(.72, .75, wet) * smoothstep(20., 27., deep) * smoothstep(150., 60., deep);
          vec3 m = d; m.y = -m.y; g = mix(g, sky(m, false) * .72, pool);
          float edge = min(fract(f.y), 1. - fract(f.y)); g = mix(g, vec3(.018, .020, .018), smoothstep(.07, .03, edge) * .8);
          c = mix(g, air * .9, smoothstep(90., 1300., deep) * .75);
        }
      }
      p = at_(420., px); { float h = (3. + 13. * noise(vec2(p.x / 26., 9.)) + 4. * noise(vec2(p.x / 4., 9.))) * smoothstep(.42, .55, noise(vec2(p.x / 210., 11.))); c = mix(c, mix(vec3(.020, .024, .028), air, .16), smoothstep(px, -px, p.y - h) * step(0., p.y)); }
      p = at_(240., px); { float x = mod(p.x, 640.) - 168., h = 11. + (abs(x) < 3. ? 5. : -1e3); float s = max(px, blur * .4), a = inside(x, 3., s) * step(p.y, 16.) + step(16., p.y) * inside(x, max(0., 3.2 - (p.y - 16.) * .17), s) * step(p.y, 34.5); a = max(a, inside(x + 9., 8., s) * step(p.y, 6. + 4.5 * (1. - clamp((p.y - 6.) / 4.5, 0., 1.)))); c = mix(c, mix(vec3(.022, .022, .028), air, .10), min(a, 1.) * step(0., p.y)); }
      p = at_(135., px); houses(c, p, px, air);
      p = at_(128., px); tree(c, p, 13., 33., px, vec3(.022, .022, .024), .45);
      p = at_(92., px); hedge(c, p, px, 2.0, 21., vec3(.020, .021, .022));
      p = at_(58., px); tree(c, p, 17., 40., px, vec3(.012, .013, .014), .34);
      p = at_(33., px); hedge(c, p, px, .75, 27., vec3(.012, .014, .012));
      return c;
    }
    vec3 near(vec3 c) {                            // what stands close to the line: wires, poles, hedge
      float px; vec2 p = at_(19., px); const float SPAN = 46.; float u = fract(p.x / SPAN), sag = 4. * u * (1. - u);
      if (p.x < mouth - 25.) {
        for (int i = 0; i < 4; i++) { float y = 7.0 - float(i / 2) * .62 - (1.15 + .1 * float(i)) * sag; c = mix(c, vec3(.012), inside(p.y - y, .014, px * .7) * min(1., .024 / px)); }
        float x = (u - step(.5, u)) * SPAN, b = blur * .5; float a = clamp((min(x + b, .13) - max(x - b, -.13)) / max(2. * b, .01), 0., 1.) * step(p.y, 7.5); float arm = clamp((min(x + b, 1.) - max(x - b, -1.)) / max(2. * b, .01), 0., 1.) * (inside(p.y - 7.05, .06, px) + inside(p.y - 6.43, .06, px)); c = mix(c, vec3(.010, .009, .010), max(a, min(arm, 1.)));
      }
      p = at_(7.5, px); { float w = 1. / (1. + blur * 6.), h = 1.05 + .75 * noise(vec2(p.x / 6., 1.)) + .35 * w * noise(vec2(p.x / .7, 2.)) + .05 * noise(vec2(p.x / 3., p.y * 9.)); h *= smoothstep(.22, .4, noise(vec2(p.x / 34., 6.))); float a = smoothstep(.10 + px, -.10 - px, p.y - h); c = mix(c, vec3(.018, .021, .015) * (.6 + .9 * noise(vec2(p.x / (1. + blur * 9.), p.y * 14.))), a); }
      return c;
    }
    vec3 sea() {
      vec3 c = sky(d, true); float px; vec2 p; const float LOW = 9.;
      if (d.y < 0.) {
        float k = -(o.y + RAIL + LOW) / d.y, deep = -(o.z + d.z * k), x = o.x + d.x * k + way; px = k * wide; vec3 n = vec3(0, 1, 0); float a = atan(d.x, -d.z);
        // Three sizes of wave; those that are smaller than a pixel only roughen the mirror.
        vec2 q = vec2(x, deep), s = vec2(0); float rough = .05;
        for (int i = 0; i < 4; i++) { float l = i == 0 ? 19. : i == 1 ? 6.5 : i == 2 ? 2.3 : .8, see = exp(-pow(px * 3. * (deep / 12.) / l * .12, 2.)); vec2 w = vec2(q.x * .55, q.y) / l + vec2(time * .12, time * .55 / sqrt(l)); float e = .11; s += see * vec2(noise(w + vec2(e, 0)) - noise(w - vec2(e, 0)), noise(w + vec2(0, e)) - noise(w - vec2(0, e))) * (.9 + .25 * float(i)) * .30; rough += (1. - see) * .03; }
        n = normalize(vec3(s.x, 1., s.y)); vec3 v = normalize(d), r = reflect(v, n); r.y = abs(r.y); float f = .03 + .97 * pow(1. - max(0., dot(-v, n)), 5.);
        vec3 deepc = vec3(.018, .050, .062); vec3 up_ = r; vec3 mir = sky(up_, false) * vec3(1.45, 1.4, 1.5); c = mix(deepc, mir, clamp(f * .85 + .04, 0., 1.));
        // The road of light under the sun.
        float da = a - SUN.x, el = asin(-v.y), road = exp(-pow(da / (.030 + .30 * el), 2.)); float cellx = floor(a * 260. + 3. * noise(vec2(el * 300., 1.))), g1 = noise(vec2(a * 190. + time * .7, deep / (1.2 + deep * .012) + time * 1.3)), g2 = noise(vec2(a * 420. - time, el * 900. + time * 2.));
        float glint = smoothstep(.52, .80, g1 * .62 + g2 * .38); c += vec3(3.2, 1.45, .48) * road * (.16 + 2.0 * glint) * smoothstep(0., .01, el);
        c = mix(c, vec3(1.0, .36, .13), exp(-el * 90.) * .5);
      }
      // A mole with a small light at its end, and far land.
      p = at_(6500., px); p.y += LOW; c = mix(c, vec3(.42, .24, .22), smoothstep(px, -px, p.y - (330. * ridge(p.x / 2600., 3.) * smoothstep(-900., -2600., p.x - way))) * step(0., p.y) * .9);
      p = at_(330., px); p.y += LOW; { float x = p.x - end - 40., a = step(0., p.y) * (step(x, 3.) * smoothstep(px, -px, p.y - 2.2 - 1.3 * noise(vec2(p.x / 2.2, 1.)) - .9 * noise(vec2(p.x / .8, 5.)) - .035 * max(0., -x - 20.)) + inside(x, 1.9 - p.y * .05, px) * step(p.y, 15.) + inside(x, 2.2, px) * inside(p.y - 15.4, .5, px) + inside(x, 1.1, px) * inside(p.y - 17., 1.3, px) + inside(x, 1.5, px) * inside(p.y - 18.9, .5, px)); c = mix(c, vec3(.045, .028, .032), min(a, 1.)); c = mix(c, vec3(3.6, 2.0, .7), inside(x, .8, px) * inside(p.y - 17., .8, px)); }
      p = at_(900., px); p.y += LOW; { float x = p.x - end - 330.; float a = step(1.4, p.y) * step(p.y, 13.) * step(0., x) * step(x, (13. - p.y) * .40) + step(2., p.y) * step(p.y, 11.) * step(x, -.4) * step(-(11. - p.y) * .26, x) + step(0., p.y) * step(p.y, 1.4) * inside(x + .4, 4.4 + p.y, px); c = mix(c, vec3(.13, .075, .070), min(a, 1.)); }
      // Marram grass on the edge of the line, and a fence that nobody mends.
      p = at_(9., px); { float b = blur * .5 + px, a = 0., shade = 0.;
        for (int l = 0; l < 4; l++) { float cell = .075 + .04 * float(l), tuft = noise(vec2(p.x / 1.7, float(l) + 4.)) * .7 + noise(vec2(p.x / 7., 9.)) * .6; for (int j = -2; j <= 2; j++) {
          float i = floor(p.x / cell) + float(j), h = hash(vec2(i, float(l) * 7. + 1.)), tall = .55 + 1.5 * tuft * (.35 + .65 * h), u = p.y / tall; if (u > 1.) continue; float x = p.x - (i + .5) * cell - (hash(vec2(i, float(l) + 30.)) - .30) * .42 * u * u, w = .020 * (1. - u) + .004; if (h > .78) w += .020 * smoothstep(.74, .80, u) * smoothstep(1., .92, u);
          float k = clamp((min(x + b * .5, w) - max(x - b * .5, -w)) / b, 0., 1.); if (k > 0.) { a = 1. - (1. - a) * (1. - k); shade = h; } } }
        a = max(a, smoothstep(.15, -.25, p.y - .45 - .5 * noise(vec2(p.x / 2.2, 2.)))); c = mix(c, mix(vec3(.030, .018, .014), vec3(.115, .055, .024), shade * clamp(p.y / 1.4, 0., 1.)), a);
        float x = mod(p.x, 3.4) - 1.7; a = clamp((min(x + b, .055) - max(x - b, -.055)) / (2. * b), 0., 1.) * step(p.y, 2.02 + .1 * hash(vec2(floor(p.x / 3.4), 2.))); a = max(a, .8 * inside(p.y - 1.75 + .05 * sin(p.x * 1.8), .012, px)); a = max(a, .8 * inside(p.y - 1.25 + .06 * sin(p.x * 1.8 + 1.), .012, px)); c = mix(c, vec3(.035, .022, .018), a); }
      return c;
    }
    // Brick, eighty years of soot, cables on brackets, and a lamp every few metres.
    vec3 tunnel(vec2 p, float px) {
      float b = blur; float s = noise(vec2(p.x * .23, p.y * 3.)) * .5 + noise(vec2(p.x * .9 / (1. + b * 3.), p.y * 11. + 4.)) * .3 + noise(vec2(p.x * 2. / (1. + b * 12.), p.y * 46.)) * .2;
      float course = smoothstep(.10, .02, abs(fract(p.y / .075) - .5) - .40) , run = smoothstep(.55, .8, noise(vec2(p.x * .8, p.y * .35 + 7.)));
      vec3 c = mix(vec3(.135, .085, .058), vec3(.055, .048, .044), smoothstep(.35, .62, s)) * (.62 + .38 * course); c = mix(c, vec3(.21, .19, .16), run * .35 * s);
      float x = mod(p.x - mouth, lamps) - lamps * .5, y = p.y - RAIL - .50, l = 0.;
      for (int j = -1; j <= 1; j++) { float u = x - float(j) * lamps; if (p.x - u > end - 10.) continue; l += .30 / (.09 + u * u * .55 + y * y * 1.1) * .34; }
      vec3 light = vec3(1., .56, .20) * (l + .012); 
      for (int i = 0; i < 4; i++) { float cy = RAIL - .02 - float(i) * .075 + .018 * sin(p.x * 2.1 + float(i)), e = (p.y - cy) / .020; if (abs(e) < 1.) { c = vec3(.028, .026, .025); light *= .35 + 1.3 * smoothstep(-.4, .9, e); } else if (e < 0. && e > -2.2) light *= .55; }
      float br = mod(p.x, 1.6) - .8; if (p.y < RAIL + .05 && p.y > RAIL - .30) c = mix(c, vec3(.07), clamp((min(br + b * .5, .02) - max(br - b * .5, -.02)) / max(b, .001), 0., 1.));
      c *= light; float a = p.x - x > end - 10. ? 0. : clamp((min(x + b * .5, .11) - max(x - b * .5, -.11)) / max(b, .001), 0., 1.) * smoothstep(.055 + px, .055 - px, abs(y)); return c + vec3(4., 2.5, 1.05) * a;
    }
    vec3 outside() {
      if (d.z > -1e-3) return vec3(0);
      bool there = way > (mouth + end) * .5; float px; vec2 p = at_(1.5, px), q = at_(1.5 + .5, px);
      if (p.x > mouth && p.x < end) return tunnel(p, px);
      vec3 c = there ? sea() : near(country());
      if (!there) {                                // the line goes into a cutting first
        p = at_(5.2, px); float h = 7. * smoothstep(mouth - 34., mouth - 3., p.x) + .5 * noise(vec2(p.x / 2., 3.)) + .12 * noise(vec2(p.x * 4., 1.)), rock = noise(vec2(p.x * .7, p.y * 1.6)) * .6 + noise(vec2(p.x * 2.6, p.y * 5.)) * .4;
        if (p.x > mouth - 34.) c = mix(c, mix(vec3(.022, .028, .018), vec3(.062, .048, .040), smoothstep(.45, .6, rock)) * (.4 + .9 * rock) * mix(1., .5, smoothstep(mouth - 14., mouth, p.x)), smoothstep(.05 + px, -.05 - px, p.y - h));
      }
      p = at_(1.5, px); float gate = there ? p.x - end : mouth - p.x; if (gate < .7) c = mix(vec3(.05, .036, .030) * (there ? 2.4 : .6), c, smoothstep(.62 - blur * .5, .62 + blur * .5, gate));
      return c;
    }
    void main() {
      vec3 c = vec3(0); const int N = 4;
      for (int i = 0; i < N; i++) {
        vec2 j = (vec2(i % 2, i / 2) + .25) / 2. - .25, s = at * 2. - 1.; o = eye;
        if (tan2 > 0.) { s += j * vec2(dFdx(at.x), -dFdy(at.y)) * 2.; d = ahead + right * s.x * tan2 * 1.7778 - up * s.y * tan2; } else d = vec3(s.x * 1.5, .5 - s.y, -1.);
        c += outside();
      }
      c /= float(N); colour = vec4(sqrt(clamp(c / 4., 0., 1.)) + (hash(gl_FragCoord.xy + fract(time) * 91.) - .5) / 255., 1);
    }`;
